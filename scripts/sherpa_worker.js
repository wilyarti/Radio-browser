// Radio Map: Dedicated Web Worker for sherpa-onnx WASM ASR.
// Streams .tar.gz model parts directly through DecompressionStream('gzip') into
// Emscripten MEMFS in 64 KB chunks (no full-tar JS copy), isolates ASR decode off
// the main thread, and allows worker.terminate() to reclaim WASM linear memory.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.

let sherpaMod = null;
let sherpaRec = null;
let sherpaStream = null;
let sherpaReady = false;
let sherpaLang = '';
let currentCfg = null;
let loadedWasmUrl = '';

const post = msg => self.postMessage(msg);
const dec = new TextDecoder();

function sherpaPick(names, re, preferInt8) {
    const hits = names.filter(n => re.test(n));
    if (!hits.length) return null;
    if (preferInt8) return hits.find(n => /\.int8\.onnx$/.test(n)) || hits[0];
    return hits.find(n => !/\.int8\.onnx$/.test(n)) || hits[0];
}

// Fetch a URL from Cache Storage ('radiomap-assets') if present, otherwise network
// (caching into 'radiomap-assets' via tee() without buffering the whole file in JS RAM).
async function openAssetStream(url, label, onProgress) {
    let resp = null;
    let src = 'net';
    if (typeof caches !== 'undefined') {
        try {
            const c = await caches.open('radiomap-assets');
            const hit = await c.match(url, { ignoreVary: true });
            if (hit && hit.ok) {
                resp = hit;
                src = 'cache';
            }
        } catch {}
    }
    if (!resp) {
        resp = await fetch(url);
        if (!resp.ok) throw new Error(`${label} HTTP ${resp.status}`);
        if (typeof caches !== 'undefined' && resp.body && typeof resp.body.tee === 'function') {
            try {
                const [forUse, forCache] = resp.body.tee();
                const contentType = url.includes('.wasm') ? 'application/wasm' : 'application/gzip';
                const totalHeader = resp.headers.get('content-length');
                caches.open('radiomap-assets').then(async c => {
                    const path = new URL(url).pathname;
                    for (const k of await c.keys()) {
                        if (new URL(k.url).pathname === path) await c.delete(k);
                    }
                    await c.put(url, new Response(forCache, { headers: { 'Content-Type': contentType } }));
                }).catch(() => {});
                return { stream: forUse, total: +(totalHeader || 0), src };
            } catch {}
        }
    }
    const total = +(resp.headers.get('content-length') || 0);
    if (!resp.body) {
        const buf = new Uint8Array(await resp.arrayBuffer());
        return {
            stream: new ReadableStream({
                start(ctrl) { ctrl.enqueue(buf); ctrl.close(); }
            }),
            total: buf.length,
            src
        };
    }
    return { stream: resp.body, total, src };
}

async function fetchGunzippedBytes(url, label, onProgress) {
    const { stream, total, src } = await openAssetStream(url, label, onProgress);
    let loaded = 0;
    const progressStream = new TransformStream({
        transform(chunk, ctrl) {
            loaded += chunk.byteLength;
            if (onProgress) {
                onProgress(
                    (loaded / 1e6).toFixed(1) + (total ? ' / ' + (total / 1e6).toFixed(1) : '') + ' MB' + (src !== 'net' ? ' (cached)' : '')
                );
            }
            ctrl.enqueue(chunk);
        }
    });
    const outStream = stream.pipeThrough(progressStream).pipeThrough(new DecompressionStream('gzip'));
    const reader = outStream.getReader();
    const parts = [];
    let len = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        len += value.byteLength;
    }
    const u8 = new Uint8Array(len);
    let at = 0;
    for (const p of parts) {
        u8.set(p, at);
        at += p.byteLength;
    }
    return u8;
}

// Stateful streaming tar extractor that writes matching model files directly into
// Emscripten MEMFS in chunks, seamlessly spanning multi-part .tar.partN.gz streams.
function createStreamingTarToFS(FS, dir, keepFn) {
    try { FS.mkdir(dir); } catch {}
    const hdrBuf = new Uint8Array(512);
    let hdrOff = 0;
    let state = 'header'; // 'header' | 'longname' | 'file' | 'skip' | 'pad' | 'eof'
    let rem = 0;
    let pad = 0;
    let longName = '';
    let longChunks = [];
    let fd = null;
    let totalBytes = 0;
    const extracted = [];

    function finishEntry() {
        if (fd !== null) {
            try { FS.close(fd); } catch {}
            fd = null;
        }
        if (pad > 0) state = 'pad';
        else state = 'header';
    }

    function parseHeader() {
        let allZero = true;
        for (let i = 0; i < 512; i++) {
            if (hdrBuf[i] !== 0) { allZero = false; break; }
        }
        if (allZero) {
            state = 'eof';
            return;
        }
        const type = String.fromCharCode(hdrBuf[156] || 0);
        const sizeStr = dec.decode(hdrBuf.subarray(124, 136)).replace(/\0.*$/, '').trim();
        const size = parseInt(sizeStr || '0', 8) || 0;
        pad = (512 - (size % 512)) % 512;
        rem = size;

        if (type === 'L') {
            longChunks = [];
            state = size > 0 ? 'longname' : 'header';
            return;
        }
        if (type === 'K' || type === 'x' || type === 'g') {
            state = size > 0 ? 'skip' : 'header';
            return;
        }
        const rawName = longName || dec.decode(hdrBuf.subarray(0, 100)).replace(/\0.*$/, '');
        longName = '';
        const isDir = !rawName || rawName.endsWith('/') || type === '5';
        const base = rawName.replace(/^.*\//, '');
        if (!isDir && base && keepFn(base)) {
            const fullPath = dir + '/' + base;
            try { FS.unlink(fullPath); } catch {}
            fd = FS.open(fullPath, 'w+');
            extracted.push(base);
            if (size === 0) finishEntry();
            else state = 'file';
        } else {
            state = size > 0 ? 'skip' : 'header';
        }
    }

    return {
        push(chunk) {
            totalBytes += chunk.byteLength;
            let pos = 0;
            const len = chunk.byteLength;
            while (pos < len && state !== 'eof') {
                if (state === 'header') {
                    const need = 512 - hdrOff;
                    const take = Math.min(need, len - pos);
                    hdrBuf.set(chunk.subarray(pos, pos + take), hdrOff);
                    hdrOff += take;
                    pos += take;
                    if (hdrOff === 512) {
                        hdrOff = 0;
                        parseHeader();
                    }
                } else if (state === 'longname') {
                    const take = Math.min(rem, len - pos);
                    longChunks.push(chunk.slice(pos, pos + take));
                    pos += take;
                    rem -= take;
                    if (rem === 0) {
                        const tot = longChunks.reduce((n, c) => n + c.byteLength, 0);
                        const b = new Uint8Array(tot);
                        let at = 0;
                        for (const c of longChunks) { b.set(c, at); at += c.byteLength; }
                        longName = dec.decode(b).replace(/\0.*$/, '');
                        longChunks = [];
                        finishEntry();
                    }
                } else if (state === 'file') {
                    const take = Math.min(rem, len - pos);
                    // Write directly from chunk into Emscripten MEMFS without extra copy
                    FS.write(fd, chunk, pos, take);
                    pos += take;
                    rem -= take;
                    if (rem === 0) finishEntry();
                } else if (state === 'skip') {
                    const take = Math.min(rem, len - pos);
                    pos += take;
                    rem -= take;
                    if (rem === 0) finishEntry();
                } else if (state === 'pad') {
                    const take = Math.min(pad, len - pos);
                    pos += take;
                    pad -= take;
                    if (pad === 0) state = 'header';
                }
            }
        },
        close() {
            if (fd !== null) {
                try { FS.close(fd); } catch {}
                fd = null;
            }
            return { extracted, totalBytes };
        }
    };
}

async function ensureWasmRuntime(wasmUrl, combinedJsUrl, asrJsUrl) {
    if (sherpaReady && sherpaMod) return;
    const t0 = performance.now();
    const wasm = await fetchGunzippedBytes(wasmUrl, 'speech engine', p => {
        post({ type: 'progress', what: 'speech engine', p });
    });
    await new Promise((res, rej) => {
        const timer = setTimeout(() => rej(new Error('sherpa wasm timeout')), 60000);
        self.Module = {
            wasmBinary: wasm,
            onRuntimeInitialized: () => {
                clearTimeout(timer);
                res();
            },
            printErr: () => {}
        };
        try {
            importScripts(combinedJsUrl);
        } catch (e) {
            clearTimeout(timer);
            rej(e);
        }
    });
    sherpaMod = self.Module;
    if (typeof createOnlineRecognizer === 'undefined') {
        importScripts(asrJsUrl);
    }
    sherpaReady = true;
    loadedWasmUrl = wasmUrl;
    post({
        type: 'diag',
        kind: 'worker',
        data: { what: 'bin/sherpa-onnx-wasm', ms: Math.round(performance.now() - t0), bytes: wasm.length }
    });
}

async function loadModel(cfg) {
    await ensureWasmRuntime(cfg.wasmUrl, cfg.combinedJsUrl, cfg.asrJsUrl);
    if (sherpaRec && sherpaLang === cfg.lang) {
        currentCfg = cfg;
        return;
    }
    if (sherpaStream) {
        try { sherpaStream.free(); } catch {}
        sherpaStream = null;
    }
    if (sherpaRec) {
        try { sherpaRec.free(); } catch {}
        sherpaRec = null;
        sherpaLang = '';
    }

    const t0 = performance.now();
    const FS = sherpaMod.FS;
    const DIR = '/m';
    const keepFn = base => /\.(onnx|ort)$/.test(base) || /tokens\.txt$/.test(base);
    const tar = createStreamingTarToFS(FS, DIR, keepFn);

    const parts = cfg.modelUrls;
    for (let k = 0; k < parts.length; k++) {
        const what = cfg.name + ' model' + (parts.length > 1 ? ` ${k + 1}/${parts.length}` : '');
        const { stream, total, src } = await openAssetStream(parts[k], what);
        let loaded = 0;
        let lastPost = 0;
        const progressStream = new TransformStream({
            transform(chunk, ctrl) {
                loaded += chunk.byteLength;
                const now = performance.now();
                if (now - lastPost >= 80 || loaded === total) {
                    lastPost = now;
                    post({
                        type: 'progress',
                        what,
                        p: (loaded / 1e6).toFixed(1) + (total ? ' / ' + (total / 1e6).toFixed(1) : '') + ' MB' + (src !== 'net' ? ' (cached)' : '')
                    });
                }
                ctrl.enqueue(chunk);
            }
        });
        const gunzipped = stream.pipeThrough(progressStream).pipeThrough(new DecompressionStream('gzip'));
        const reader = gunzipped.getReader();
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            tar.push(value);
        }
    }
    const { extracted, totalBytes } = tar.close();
    const unlinkAll = list => {
        for (const f of list) {
            try { FS.unlink(f); } catch {}
        }
    };

    try {
        if (cfg.offline) {
            const enc = extracted.find(n => /encoder.*\.(ort|onnx)$/.test(n));
            const decF = extracted.find(n => /decoder.*merged.*\.(ort|onnx)$/.test(n));
            const tok = extracted.find(n => /tokens\.txt$/.test(n));
            if (!enc || !decF || !tok) throw new Error('sherpa offline model missing encoder/decoder_merged/tokens');
            // Drop any unused extracted files BEFORE allocating the recognizer in WASM heap
            const keep = new Set([enc, decF, tok]);
            unlinkAll(extracted.filter(n => !keep.has(n)).map(n => DIR + '/' + n));
            sherpaRec = new OfflineRecognizer({
                featConfig: { sampleRate: 16000, featureDim: 80 },
                modelConfig: {
                    moonshine: {
                        preprocessor: '',
                        encoder: DIR + '/' + enc,
                        uncachedDecoder: '',
                        cachedDecoder: '',
                        mergedDecoder: DIR + '/' + decF,
                    },
                    tokens: DIR + '/' + tok,
                    numThreads: 1,
                    provider: 'cpu',
                    debug: 0,
                },
                decodingMethod: 'greedy_search',
            }, sherpaMod);
            unlinkAll([DIR + '/' + enc, DIR + '/' + decF, DIR + '/' + tok]);
        } else {
            const enc = sherpaPick(extracted, /encoder.*\.onnx$/, true);
            const decF = sherpaPick(extracted, /decoder.*\.onnx$/, false);
            const joi = sherpaPick(extracted, /joiner.*\.onnx$/, true);
            const tok = extracted.find(n => /tokens\.txt$/.test(n));
            if (!enc || !decF || !joi || !tok) throw new Error('sherpa model missing encoder/decoder/joiner/tokens');
            const keep = new Set([enc, decF, joi, tok]);
            unlinkAll(extracted.filter(n => !keep.has(n)).map(n => DIR + '/' + n));
            sherpaRec = createOnlineRecognizer(sherpaMod, {
                featConfig: { sampleRate: 16000, featureDim: 80 },
                modelConfig: {
                    transducer: {
                        encoder: DIR + '/' + enc,
                        decoder: DIR + '/' + decF,
                        joiner: DIR + '/' + joi
                    },
                    paraformer: { encoder: '', decoder: '' },
                    zipformer2Ctc: { model: '' },
                    nemoCtc: { model: '' },
                    toneCtc: { model: '' },
                    tokens: DIR + '/' + tok,
                    numThreads: 1,
                    provider: 'cpu',
                    debug: 0,
                    modelType: cfg.modelType || 'zipformer2',
                    modelingUnit: 'cjkchar',
                    bpeVocab: '',
                },
                decodingMethod: 'greedy_search',
                maxActivePaths: 4,
                enableEndpoint: 1,
                rule1MinTrailingSilence: 2.4,
                rule2MinTrailingSilence: 1.2,
                rule3MinUtteranceLength: 20,
                hotwordsFile: '',
                hotwordsScore: 1.5,
                ctcFstDecoderConfig: { graph: '', maxActive: 3000 },
                ruleFsts: '',
                ruleFars: '',
            });
            unlinkAll([DIR + '/' + enc, DIR + '/' + decF, DIR + '/' + joi, DIR + '/' + tok]);
        }
    } catch (e) {
        unlinkAll(extracted.map(n => DIR + '/' + n));
        throw e;
    }

    if (!sherpaRec || !sherpaRec.handle) throw new Error('sherpa recogniser failed');
    sherpaLang = cfg.lang;
    currentCfg = cfg;
    post({
        type: 'diag',
        kind: 'unpack',
        data: { lang: cfg.lang, ms: Math.round(performance.now() - t0), bytes: totalBytes }
    });
}

function startStream() {
    if (sherpaStream) {
        try { sherpaStream.free(); } catch {}
        sherpaStream = null;
    }
    if (sherpaRec && currentCfg && !currentCfg.offline) {
        sherpaStream = sherpaRec.createStream();
    }
}

function flushStream(tBase, fed) {
    if (!sherpaRec || !sherpaStream) return;
    let r = {};
    try {
        r = sherpaRec.getResult(sherpaStream) || {};
    } catch {}
    try {
        sherpaRec.reset(sherpaStream);
    } catch {}
    post({ type: 'final', result: r, tBase, fed });
}

self.addEventListener('message', async ev => {
    const msg = ev.data || {};
    const id = msg.id;
    try {
        if (msg.type === 'load') {
            await loadModel(msg.cfg);
            post({ type: 'loaded', id, lang: sherpaLang });
        } else if (msg.type === 'start') {
            startStream();
            post({ type: 'started', id });
        } else if (msg.type === 'pcm') {
            if (!sherpaRec || !sherpaStream) return;
            const t0 = performance.now();
            sherpaStream.acceptWaveform(16000, msg.pcm);
            while (sherpaRec.isReady(sherpaStream)) sherpaRec.decode(sherpaStream);
            const ms = performance.now() - t0;
            const endpoint = !!sherpaRec.isEndpoint(sherpaStream);
            const chunkHit = !!(currentCfg && currentCfg.chunk && msg.utt0 && (msg.fed - msg.utt0) >= currentCfg.chunk);
            if (endpoint || chunkHit) {
                const r = sherpaRec.getResult(sherpaStream) || {};
                try { sherpaRec.reset(sherpaStream); } catch {}
                post({ type: 'final', result: r, tBase: msg.tBase, fed: msg.fed, ms, sec: msg.sec });
            } else if (currentCfg && currentCfg.mode === 'word') {
                const r = sherpaRec.getResult(sherpaStream) || {};
                post({ type: 'partial', result: r, tBase: msg.tBase, fed: msg.fed, ms, sec: msg.sec });
            } else {
                post({ type: 'tick', fed: msg.fed, ms, sec: msg.sec });
            }
        } else if (msg.type === 'flush') {
            flushStream(msg.tBase, msg.fed);
        } else if (msg.type === 'offline_decode') {
            if (!sherpaRec) return;
            const t0 = performance.now();
            let r = {};
            const s = sherpaRec.createStream();
            try {
                s.acceptWaveform(16000, msg.pcm);
                sherpaRec.decode(s);
                r = sherpaRec.getResult(s) || {};
            } finally {
                try { s.free(); } catch {}
            }
            const ms = performance.now() - t0;
            post({ type: 'final', result: r, tBase: msg.tBase, fed: msg.fed, ms, sec: msg.pcm.length / 16000, offline: true, session: msg.session });
        } else if (msg.type === 'stop') {
            if (sherpaStream) {
                if (msg.flush) flushStream(msg.tBase, msg.fed);
                try { sherpaStream.free(); } catch {}
                sherpaStream = null;
            }
        }
    } catch (err) {
        post({ type: 'error', id, msg: String(err && err.message ? err.message : err), stack: (err && err.stack) || '' });
    }
});
