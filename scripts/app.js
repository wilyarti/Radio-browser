// Radio Map: station similarity map. BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd. Station data: Radio Browser (CC0).
// build of this file, stamped on deploy (site-tools/stamp.py). index.html carries its own build in window.RM_V.
const JS_BUILD = '?v=v1.5.82'.slice(3);
// Shell repair, shared by the build check and the init-failure screen: drop the service worker and the cached shell
// (HTML/JS), keep the station data cache ('radiomap-assets'), speech models (IndexedDB 'radiomap-models'), the diagnostics log, and the listening history, reload fresh.
async function rmRepair(why) {
    try {
        sessionStorage.setItem('radiomap.repair', JSON.stringify({t: Date.now(), why}));
    } catch {
    }
    try {
        if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    } catch {
    }
    try {
        if ('caches' in window) for (const k of await caches.keys()) if (k.startsWith('radiomap-') && k !== 'radiomap-assets') await caches.delete(k);
    } catch {
    }
    location.replace(location.pathname + '?fresh=' + Date.now());   // the query also misses any CDN copy of a stale index.html
}

const rmRecentRepair = () => {
    try {
        const r = JSON.parse(sessionStorage.getItem('radiomap.repair') || 'null');
        return r && Date.now() - r.t < 120000;
    } catch {
        return false;
    }
};
if (/[?&]fresh=/.test(location.search)) try {
    history.replaceState(null, '', location.pathname + location.hash);
} catch {
}
(async function () {
    'use strict';
// HTML and JS from different deploys (a stale CDN/offline copy of index.html with a fresh app.js, or the reverse):
// one guarded repair + reload; if it is still mixed after that, carry on with the guards below rather than stopping.
    if (window.RM_V && JS_BUILD !== '0000000000' && window.RM_V !== JS_BUILD) {
        if (!rmRecentRepair()) {
            console.warn('radiomap: page', window.RM_V, 'vs script', JS_BUILD, '-> repair + reload');
            await rmRepair('build ' + window.RM_V + ' != ' + JS_BUILD);
            return;
        }
        console.warn('radiomap: still mixed builds after a reload (page', window.RM_V, 'script', JS_BUILD + '), continuing');
    }
    const $ = s => document.querySelector(s);
// static shell elements: never null. If index.html is from another build and lacks one, a detached stand-in keeps init
// going (audio elements are created for real, since playback needs them).
    const $$ = s => {
        const e = document.querySelector(s);
        if (e) return e;
        console.warn('radiomap: page has no', s);
        const id = s.slice(1), a = id === 'audio' || id === 'audiox', n = document.createElement(a ? 'audio' : 'div');
        n.id = id;
        if (a) {
            n.preload = 'none';
            if (id === 'audiox') n.crossOrigin = 'anonymous';
            document.body.appendChild(n);
        } else n.hidden = true;
        return n;
    };
    const tr = (k, p, fb) => (window.I18N ? window.I18N.t(k, p, fb) : (typeof p === 'string' ? p : (fb !== undefined ? fb : k)));

    function applyStaticI18n() {
        if (!window.I18N) return;
        const setTip = (id, key) => {
            const el = $(id);
            if (!el) return;
            const v = tr(key);
            el.title = v;
            el.setAttribute('aria-label', v);
        };
        const setAria = (id, key) => {
            const el = $(id);
            if (!el) return;
            el.setAttribute('aria-label', tr(key));
        };
        const q = $('#q');
        if (q) q.placeholder = tr('search_placeholder');
        const ssum = $('#ssum');
        if (ssum && !filCountSafe()) ssum.textContent = tr('search');
        setAria('#sbar', 'search');
        setTip('#mm-sim', 'similarity');
        setTip('#mm-geo', 'geography');
        setTip('#mm-vis', 'visualiser');
        setTip('#nfy', 'for_you');
        setTip('#nsnd', 'suggested');
        setTip('#nlk', 'likes');
        setTip('#nhist', 'history');
        setTip('#ntr', 'trending');
        setTip('#nset', 'settings');
        setTip('#peek', 'show_panel');
        setAria('#nprg', 'word_glosses');
        setAria('#npprev', 'previous_station');
        setAria('#nptog', 'play_pause');
        setAria('#npnext', 'next_station');
        const lgt = $('#lgt');
        if (lgt) {
            const leg = $('#legend');
            const open = leg ? !leg.classList.contains('hide') : lgt.textContent.includes('▴');
            lgt.textContent = tr('legend') + (open ? ' ▴' : ' ▾');
        }
        const lgOther = document.querySelector('#legend .lg[data-g="255"]');
        if (lgOther) {
            const dot = lgOther.querySelector('.dot');
            lgOther.textContent = '';
            if (dot) lgOther.appendChild(dot);
            lgOther.appendChild(document.createTextNode(tr('other')));
        }
        const loadDiv = $('#loading > div');
        if (loadDiv) loadDiv.textContent = tr('loading_stations');
        const pname = $('#pname');
        if (pname && (!window._rmPlaying)) {
            pname.textContent = tr('nothing_playing');
            const pmeta = $('#pmeta');
            if (pmeta) pmeta.textContent = tr('pick_station_hint');
        }
        const meta = $('#meta');
        if (meta && $$('#title').textContent === 'Radio Map') {
            meta.textContent = tr('map_intro');
        }
        if (typeof drawSearchBar === 'function') try { drawSearchBar(); } catch {}
    }
    let filCountSafe = () => 0;
    let onLangChangeExtra = null;
    applyStaticI18n();
    window.addEventListener('radiomap:langchange', () => {
        applyStaticI18n();
        if (typeof onLangChangeExtra === 'function') try { onLangChangeExtra(); } catch {}
    });
    const PAL = ['#ff7eb6', '#4da3ff', '#ff4d4d', '#ffcf3f', '#3fe0c5', '#9b8cff', '#ff9f43', '#c8d6e5', '#f368e0', '#7bed9f', '#2ed573', '#1dd1a1', '#a4b0be', '#e1b12c'];
    const GREY = '#4b5262';
    const DIM = 64, K = 20, CAND = 200, W_EXACT = 0.6;   // SIMD top-200 on SVD vectors, then exact tag TF-IDF rerank

// ---------- load ----------

// Diagnostics ring (in memory + IndexedDB), and the persistent store for the large speech-model archives.
// Shell updates and rmRepair never touch these databases. Models are verified by sha256 prefix (RM_H) and size.
    const DIAG_CAP = 2000;

    function makeDiag() {
        const DB = 'radiomap-diag', ST = 'log';
        let buf = [], saveT = 0, ready = null;
        const mem = () => {
            const m = performance.memory, o = {dev: navigator.deviceMemory || 0};
            if (m) {
                o.heap = m.usedJSHeapSize;
                o.heapLim = m.jsHeapSizeLimit;
            }
            return o;
        };
        const open = () => ready || (ready = new Promise((res, rej) => {
            const r = indexedDB.open(DB, 1);
            r.onupgradeneeded = () => r.result.createObjectStore(ST);
            r.onsuccess = () => res(r.result);
            r.onerror = () => rej(r.error);
        }));
        const load = async () => {
            try {
                const db = await open();
                const e = await new Promise((res, rej) => {
                    const q = db.transaction(ST, 'readonly').objectStore(ST).get('ring');
                    q.onsuccess = () => res(q.result);
                    q.onerror = () => rej(q.error);
                });
                if (Array.isArray(e)) buf = e.slice(-DIAG_CAP);
            } catch {
            }
        };
        const flush = async () => {
            try {
                const db = await open();
                await new Promise((res, rej) => {
                    const tx = db.transaction(ST, 'readwrite');
                    tx.oncomplete = res;
                    tx.onerror = () => rej(tx.error);
                    tx.onabort = () => rej(tx.error || new Error('aborted'));
                    tx.objectStore(ST).put(buf, 'ring');
                });
            } catch {
            }
        };
        const push = (typ, rec = {}) => {
            buf.push(Object.assign({t: Date.now(), typ, v: window.RM_V || '', mem: mem()}, rec));
            if (buf.length > DIAG_CAP) buf.splice(0, buf.length - DIAG_CAP);
            clearTimeout(saveT);
            saveT = setTimeout(flush, 600);
        };
        addEventListener('error', e => push('err', {
            msg: e.message || String(e),
            stack: (e.error && e.error.stack) || '',
            src: e.filename || '',
            line: e.lineno || 0
        }));
        addEventListener('unhandledrejection', e => push('rej', {
            msg: String((e.reason && e.reason.message) || e.reason),
            stack: (e.reason && e.reason.stack) || ''
        }));
        load();
        return {
            push,
            all: () => buf,
            flush,
            dump: () => JSON.stringify({
                v: 1,
                build: window.RM_V || '',
                t: new Date().toISOString(),
                ttfs: lastTtfs,
                listen: lastListen,
                entries: buf
            }, null, 1)
        };
    }

    const diag = makeDiag();
// ---------- Android app (window.RMApp): cross-origin requests go through the app's local proxy on 127.0.0.1 ----------
// The WebView's own path for streams does not work for live radio, so every absolute http(s) URL of another origin
// (media src, fetch, XHR for hls.js) is rewritten to RMApp.proxyBase() + the encoded URL. Same rule for every station.
// Downloads (<a download> with blob:/data:) are handed to RMApp.saveFile, since a WebView has no download manager.
// ---------- Support link: the one place to set it. Empty = no link anywhere. ----------
// Shown as a small dim text link at the bottom of Settings on the website and in the sideloaded/GitHub APK.
// Hidden in the Google Play build (the app reports RMApp.channel() === 'play'): Play's Payments policy.
    const DONATE_URL = 'https://dingbat.app/donate';   // single place to change; temporary URL
// Google Play edition (RMApp.channel() === 'play'): no Donate link (Play Payments policy) and no Spanish speech recognition
// (the Kroko Spanish model is not shipped in that build; it stays on the website and in the direct-download app).
    const PLAY = (() => {
        try {
            return !!(window.RMApp && RMApp.channel && String(RMApp.channel()) === 'play');
        } catch {
            return false;
        }
    })();
    const GL_CODES = PLAY ? 'RU/KO/ZH/JA' : 'RU/ES/KO/ZH/JA',
        GL_NAMES = PLAY ? 'Russian, Korean, Chinese and Japanese' : 'Russian, Spanish, Korean, Chinese and Japanese';
    const DONATE_SHOWN = (() => {
        try {
            return !!DONATE_URL && !(window.RMApp && RMApp.channel && String(RMApp.channel()) === 'play');
        } catch {
            return false;
        }
    })();
// Where the app got this page from (the app loads the site live): 'live', 'cached' (last-known-good copy) or 'bundled' (offline first run). '' on the web.
    const appSite = () => {
        try {
            return window.RMApp && RMApp.siteSource ? String(RMApp.siteSource() || '') : '';
        } catch {
            return '';
        }
    };
    const APPX = (() => {
        try {
            return window.RMApp && RMApp.proxyBase ? String(RMApp.proxyBase() || '') : '';
        } catch {
            return '';
        }
    })();
// Native may keep the WebView unpaused so audio can play in the background; document.hidden then stays
// false. The app calls __rmAppVisible(false) when the activity is no longer on screen so analysis stops.
    let appBg = false;
    let winFocused = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
    const pageHidden = () => document.hidden || appBg;
    const visInFocus = () => !pageHidden() && winFocused;
    window.pageHidden = pageHidden;
    window.__rmAppVisible = vis => {
        vis = !!vis;
        if (appBg === !vis) return;
        appBg = !vis;
        document.dispatchEvent(new Event('visibilitychange'));
    };

    if (window.RMApp) {
        window.__rmAppLog = o => diag.push('app', o && typeof o === 'object' ? o : {d: String(o)});
        try {
            for (const o of JSON.parse(RMApp.drainLog ? RMApp.drainLog() : '[]')) window.__rmAppLog(o);
        } catch {
        }
        diag.push('app', {
            ev: 'start',
            d: (RMApp.version ? RMApp.version() : '') + ' · site build ' + (window.RM_V || 'dev') + (appSite() ? ' (' + appSite() + ')' : '') + (APPX ? ' · local proxy on' : ' · no local proxy')
        });
    }
    if (APPX) {
        const px = u => {
            try {
                const s = String(u);
                if (s.startsWith(APPX)) return s;
                const x = new URL(s, location.href);
                return /^https?:$/.test(x.protocol) && x.origin !== location.origin ? APPX + encodeURIComponent(x.href) : s;
            } catch {
                return u;
            }
        };
        const fx = orig => r => {
            try {
                Object.defineProperty(r, 'url', {value: r.headers.get('x-rm-url') || orig});
            } catch {
            }
            return r;
        };   // r.url as without the proxy
        const of = window.fetch.bind(window);
        window.fetch = (input, init) => {
            if (typeof input === 'string' || input instanceof URL) {
                const n = px(input);
                return n === String(input) ? of(input, init) : of(n, init).then(fx(String(input)));
            }
            return of(input, init);
        };
        const xo = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function (m, u, ...a) {
            return xo.call(this, m, px(u), ...a);
        };
        const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
        Object.defineProperty(HTMLMediaElement.prototype, 'src', {
            configurable: true, enumerable: d.enumerable, get() {
                return d.get.call(this);
            }, set(v) {
                d.set.call(this, px(v));
            }
        });
    }
    if (window.RMApp && RMApp.saveFile) {
        const save = async (name, href) => {
            try {
                const b = await (await fetch(href)).blob(), u8 = new Uint8Array(await b.arrayBuffer());
                let s = '';
                for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
                RMApp.saveFile(name || 'download', b.type || 'application/octet-stream', btoa(s));
            } catch (e) {
                diag.push('app', {ev: 'save-fail', d: String(e)});
            }
        };
        const dl = a => a && a.hasAttribute('download') && /^(blob|data):/.test(a.href);
        const ac = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () {
            if (dl(this)) {
                save(this.getAttribute('download'), this.href);
                return;
            }
            return ac.call(this);
        };
        document.addEventListener('click', e => {
            const a = e.target && e.target.closest && e.target.closest('a[download]');
            if (dl(a)) {
                e.preventDefault();
                save(a.getAttribute('download'), a.href);
            }
        }, true);
    }
    const MODEL_FILES = {
        'translation/sherpa-ru-small-int8.tar.gz': 22821186,
        'translation/sherpa-ko-72m-c64.tar.gz': 58512826,
        'translation/sherpa-onnx-wasm-combined.wasm.gz': 4274186,
        'translation/sherpa-zh-multi-int8.tar.gz': 59178724,
        'translation/sherpa-es-kroko-int8.tar.part1.gz': 60458470,
        'translation/sherpa-es-kroko-int8.tar.part2.gz': 58953840,
        'translation/gloss_ru.bin.gz': 3252444,
        'translation/gloss_ko.bin.gz': 1609156,
        'translation/gloss_zh.bin.gz': 1701582,
        'translation/gloss_es.bin.gz': 3848163,
        'translation/sherpa-jp-moonshine.tar.gz': 47349099,
        'translation/gloss_jp.bin.gz': 754792
    };
    let modelDB = null;
    const openModelDB = () => modelDB || (modelDB = new Promise((res, rej) => {
        const r = indexedDB.open('radiomap-models', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('blobs');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
    }));

    async function sha10(u8) {
        const h = new Uint8Array(await crypto.subtle.digest('SHA-256', u8));
        return [...h].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
    }

    async function modelGet(name, hash) {
        try {
            const db = await openModelDB();
            const rec = await new Promise((res, rej) => {
                const q = db.transaction('blobs', 'readonly').objectStore('blobs').get(name);
                q.onsuccess = () => res(q.result);
                q.onerror = () => rej(q.error);
            });
            if (!rec || rec.hash !== hash || !rec.data) return null;
            const buf = rec.data instanceof Blob ? await rec.data.arrayBuffer() : rec.data;
            const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
            const expect = MODEL_FILES[name];
            if (u8.length !== rec.size || (expect && u8.length !== expect)) return null;
            if (await sha10(u8) !== hash) return null;
            return u8;
        } catch {
            return null;
        }
    }

    async function modelPut(name, hash, u8) {
        try {
            const db = await openModelDB();
            await new Promise((res, rej) => {
                const tx = db.transaction('blobs', 'readwrite');
                tx.oncomplete = res;
                tx.onerror = () => rej(tx.error);
                tx.onabort = () => rej(tx.error || new Error('aborted'));
                tx.objectStore('blobs').put({hash, size: u8.length, data: new Blob([u8])}, name);
            });
        } catch (e) {
            console.warn('radiomap: model store failed', e);
        }
    }

    async function bytesFrom(name, embedKey, onProgress) {
        if (window.RM_EMBED && RM_EMBED[embedKey]) return new Uint8Array(await (await fetch('data:application/octet-stream;base64,' + RM_EMBED[embedKey])).arrayBuffer());
        const v = (window.RM_H && RM_H[name]) || window.RM_V || Date.now();   // per-file content hash: SW / IDB until the file itself changes
        const url = new URL(name + '?v=' + v, location.href).href;
        const expect = MODEL_FILES[name], hash = window.RM_H && RM_H[name];
        if (expect && hash) {
            const hit = await modelGet(name, hash);
            if (hit) {
                if (onProgress) onProgress(hit.length, hit.length, 'idb');
                diag.push('cache', {name, src: 'idb', bytes: hit.length});
                return hit;
            }
        }
        const r = await fetch(url);
        if (!r.ok) throw new Error(name + ' ' + r.status);
        let u8;
        if (onProgress && r.body) {
            const tot = +r.headers.get('content-length') || expect || 0, rd = r.body.getReader(), parts = [];
            let n = 0;
            for (; ;) {
                const {done, value} = await rd.read();
                if (done) break;
                parts.push(value);
                n += value.length;
                onProgress(n, tot, 'net');
            }
            u8 = new Uint8Array(n);
            let at = 0;
            for (const p of parts) {
                u8.set(p, at);
                at += p.length;
            }
        } else u8 = new Uint8Array(await r.arrayBuffer());
        let src = 'net';
        try {
            const es = performance.getEntriesByName(url, 'resource');
            const last = es[es.length - 1];
            if (last && last.transferSize === 0 && last.decodedBodySize > 0) src = 'sw';
        } catch {
        }
        if (expect && hash) {
            const okSize = !expect || u8.length === expect, okHash = (await sha10(u8)) === hash;
            if (okSize && okHash) {
                await modelPut(name, hash, u8);
                askPersist('model');
            } else console.warn('radiomap: model verify failed', name, u8.length, expect, okHash);
            diag.push('cache', {name, src, bytes: u8.length, okSize, okHash});
        }
        if (window.RM_H && RM_H[name] && 'caches' in window) caches.open('radiomap-assets').then(async c => {
            if (await c.match(url, {ignoreVary: true})) return;
            const path = new URL(url).pathname;
            for (const k of await c.keys()) if (new URL(k.url).pathname === path) await c.delete(k);
            await c.put(url, new Response(u8, {headers: {'Content-Type': name.endsWith('.wasm') ? 'application/wasm' : 'application/gzip'}}));
        }).catch(() => {
        });
        return u8;
    }

    async function gunzip(u8) {
        if (u8[0] !== 0x1f || u8[1] !== 0x8b) return u8;   // server already decoded it
        const ds = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Uint8Array(await new Response(ds).arrayBuffer());
    }

    const bin = await gunzip(await bytesFrom('bin/stations.bin.gz', 'bin'));
    const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    const VER = dv.getUint32(4, true);
    if (String.fromCharCode(...bin.subarray(0, 4)) !== 'RMAP' || (VER !== 2 && VER !== 3)) throw new Error('bad data file');
    const N = dv.getUint32(8, true), T = dv.getUint32(12, true), G = dv.getUint32(20, true),
        A = VER >= 3 ? dv.getUint32(24, true) : 0;
    let o = VER >= 3 ? 28 : 24;
    const pad = x => (x + 3) & ~3;
    const vecOff = o;
    o += pad(N * DIM);
    const invOff = o;
    o += N * 4;
    const tvecOff = o;
    o += pad(T * DIM);
    const xy = new Uint16Array(bin.buffer, bin.byteOffset + o, N * 2);
    o += pad(N * 4);
    const grp = bin.subarray(o, o + N);
    o += pad(N);
    const clicks = new Uint32Array(bin.buffer, bin.byteOffset + o, N);
    o += N * 4;
    const bitrate = new Uint16Array(bin.buffer, bin.byteOffset + o, N);
    o += pad(N * 2);
    const codec = bin.subarray(o, o + N);
    o += pad(N);
    const tagoff = new Uint32Array(bin.buffer, bin.byteOffset + o, N + 1);
    o += (N + 1) * 4;
    const tagids = new Uint16Array(bin.buffer, bin.byteOffset + o, tagoff[N]);
    o += pad(tagoff[N] * 2);
    let artoff = null, artids = null, artcnt = null;
    if (VER >= 3) {   // v3: per-station artist ids + play counts from the ICY sampler
        artoff = new Uint32Array(bin.buffer, bin.byteOffset + o, N + 1);
        o += (N + 1) * 4;
        artids = new Uint16Array(bin.buffer, bin.byteOffset + o, artoff[N]);
        o += pad(artoff[N] * 2);
        artcnt = bin.subarray(o, o + artoff[N]);
        o += pad(artoff[N]);
    }
    const POPB = VER >= 3 ? bin.subarray(o, o + N) : null;
    if (VER >= 3) o += pad(N);   // popularity 0..255 (log clicks+votes, clamped)
    const mlen = dv.getUint32(o, true);
    o += 4;
    const meta = JSON.parse(new TextDecoder().decode(bin.subarray(o, o + mlen)));
    const names = meta.names, urls = meta.urls, cc = meta.cc, TAGS = meta.tags, GROUPS = meta.groups,
        ARTISTS = meta.artists || [];
    const NV = meta.nv ?? N, LANGV = meta.langv || [], LI = meta.li || [], LEX = meta.lex || {},
        TAGTERMS = meta.tagterms || {}, CNAME = meta.countries || {};
    const UUID = meta.uuid;
    const CODEC = ['MP3', 'AAC', 'AAC+', 'FLAC'];
    const HLS = new Uint8Array(N);
    for (const i of (meta.hls || [])) if (i >= 0 && i < N) HLS[i] = 1;
    const isHls = i => !!(HLS[i] || /\.m3u8(\?|#|$)/i.test(urls[i] || ''));
// text fold: NFKC + casefold, strip accents on Latin/Greek only (Thai/Devanagari marks matter)
    const fold = s => {
        let o = '';
        for (const c of s.normalize('NFKC').toLowerCase()) {
            const d = c.normalize('NFD'), b = d.codePointAt(0);
            o += (b < 0x250 || (b >= 0x370 && b <= 0x3ff)) ? d.replace(/\p{M}/gu, '') : c;
        }
        return o.replace(/ς/g, 'σ').replace(/ё/g, 'е').trim();
    };
    const fnames = names.map(fold);
    const tagdf = new Uint32Array(T);
    for (let i = 0; i < tagoff[N]; i++) tagdf[tagids[i]]++;
    const stationTags = i => i >= N ? [] : Array.from(tagids.subarray(tagoff[i], tagoff[i + 1]));
    const postings = Array.from({length: T}, () => []);
    for (let i = 0; i < N; i++) for (let p = tagoff[i]; p < tagoff[i + 1]; p++) postings[tagids[p]].push(i);
    const idf = new Float32Array(T);
    for (let t = 0; t < T; t++) idf[t] = Math.log((1 + N) / (1 + tagdf[t])) + 1;   // sklearn smooth idf
    function sparseVec(ids) {
        const m = new Map();
        let n = 0;
        for (const t of ids) {
            m.set(t, idf[t]);
            n += idf[t] * idf[t];
        }
        n = Math.sqrt(n) || 1;
        for (const [t, w] of m) m.set(t, w / n);
        return m;
    }

// artists: sublinear tf x idf, L2 — exact cosine on shared artists
    const artdf = new Uint32Array(A);
    if (A) for (let i = 0; i < artoff[N]; i++) artdf[artids[i]]++;
    const artidf = new Float32Array(A);
    for (let a = 0; a < A; a++) artidf[a] = Math.log((1 + N) / (1 + artdf[a])) + 1;
    const artPost = Array.from({length: A}, () => []);
    if (A) for (let i = 0; i < N; i++) for (let p = artoff[i]; p < artoff[i + 1]; p++) artPost[artids[p]].push(i);
    const stationArts = i => A && i < N ? Array.from(artids.subarray(artoff[i], artoff[i + 1])) : [];

    function artVec(i) {
        const m = new Map();
        let n = 0;
        if (!A) return m;
        for (let p = artoff[i]; p < artoff[i + 1]; p++) {
            const w = (1 + Math.log(artcnt[p])) * artidf[artids[p]];
            m.set(artids[p], w);
            n += w * w;
        }
        n = Math.sqrt(n) || 1;
        for (const [a, w] of m) m.set(a, w / n);
        return m;
    }

    const W_ART = 0.5;
    let stats = {v: 1, stations: {}};   // listening stats (filled from IndexedDB below)   // bonus weight for exact shared-artist cosine (on top of 0.6 tag + 0.4 SVD)
    const exactCos = (qm, i) => {
        let d = 0;
        const v = sparseVec(stationTags(i));
        for (const [t, w] of v) {
            const x = qm.get(t);
            if (x) d += w * x;
        }
        return d;
    };

// ---------- search engine (wasm SIMD128 -> wasm scalar -> JS) ----------
    const simdOK = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
    let eng = null, backendName = 'JS';
    try {
        const wasmBytes = await bytesFrom(simdOK ? 'bin/search_simd.wasm' : 'bin/search_scalar.wasm', simdOK ? 'simd' : 'scalar');
        const {instance} = await WebAssembly.instantiate(wasmBytes);
        const e = instance.exports;
        const A = e.arena();
        const mem = () => new Uint8Array(e.memory.buffer);
        mem().set(bin.subarray(vecOff, vecOff + N * DIM), A);
        mem().set(bin.subarray(invOff, invOff + N * 4), A + N * DIM);
        const qOff = (N * DIM + N * 4 + 15) & ~15;
        eng = (q, k, excl) => {
            mem().set(q, A + qOff);
            const m = e.topk(0, N * DIM, N, qOff, k, excl);
            const hv = new DataView(e.memory.buffer, e.hits(), m * 8), out = [];
            for (let i = 0; i < m; i++) out.push({s: hv.getFloat32(i * 8, true), i: hv.getUint32(i * 8 + 4, true)});
            return out;
        };
        backendName = e.backend() === 1 ? 'WASM SIMD128' : 'WASM scalar';
    } catch (err) {
        console.warn('wasm failed, JS fallback', err);
    }
    if (!eng) {
        const db = new Int8Array(bin.buffer, bin.byteOffset + vecOff, N * DIM),
            inv = new Float32Array(bin.slice(invOff, invOff + N * 4).buffer);
        eng = (q, k, excl) => {
            const res = [];
            for (let i = 0; i < N; i++) {
                if (i === excl) continue;
                let d = 0;
                const b = i * DIM;
                for (let j = 0; j < DIM; j++) d += db[b + j] * q[j];
                res.push({s: Math.fround(d * inv[i]), i});
            }
            res.sort((a, b) => b.s - a.s || a.i - b.i);
            return res.slice(0, k);
        };
    }
    const stationVec = i => new Int8Array(bin.buffer, bin.byteOffset + vecOff + i * DIM, DIM).slice();

    function tagQuery(ids) {
        const f = new Float32Array(DIM);
        for (const t of ids) {
            const v = new Int8Array(bin.buffer, bin.byteOffset + tvecOff + t * DIM, DIM);
            for (let j = 0; j < DIM; j++) f[j] += v[j];
        }
        let m = 1e-9;
        for (let j = 0; j < DIM; j++) m = Math.max(m, Math.abs(f[j]));
        const q = new Int8Array(DIM);
        for (let j = 0; j < DIM; j++) q[j] = Math.round(f[j] / m * 127);
        return q;
    }

// ---------- map ----------
    const cv = $$('#map'), ctx = cv.getContext('2d');
    let W = 0, H = 0, DPR = 1, sc = 1, ox = 0, oy = 0;
    const wx = new Float32Array(N), wy = new Float32Array(N);
    for (let i = 0; i < N; i++) {
        wx[i] = xy[2 * i] / 65535;
        wy[i] = xy[2 * i + 1] / 65535;
    }
    const simBox = (() => {   // similarity-map station bounds + a small margin, used to clamp pan
        let minx = 1, miny = 1, maxx = 0, maxy = 0, n = 0;
        for (let i = 0; i < NV; i++) {
            if (xy[2 * i] === 65535) continue;
            const x = wx[i], y = wy[i];
            if (x < minx) minx = x;
            if (y < miny) miny = y;
            if (x > maxx) maxx = x;
            if (y > maxy) maxy = y;
            n++;
        }
        if (!n) return {minx: -0.05, miny: -0.05, maxx: 1.05, maxy: 1.05};
        const mx = Math.max(0.03, (maxx - minx) * 0.05), my = Math.max(0.03, (maxy - miny) * 0.05);
        return {minx: minx - mx, miny: miny - my, maxx: maxx + mx, maxy: maxy + my};
    })();
    let mapMode = 'sim';   // 'sim' (star map, similarity layout) | 'geo' (earth map) | 'vis' (visualiser)
    let hasGeo = null, gx = null, gy = null, geoList = [], geoCount = 0, geoCountries = 0, geoReady = false,
        geoLoading = null, world = null;
    const cams = {sim: null, geo: null};
    const onmapSim = i => i < NV && xy[2 * i] !== 65535;
    const onmap = i => mapMode === 'geo' ? !!(hasGeo && hasGeo[i]) : onmapSim(i);
    const byClicks = Array.from({length: N}, (_, i) => i).filter(onmap).sort((a, b) => clicks[b] - clicks[a]);
// popularity: v3 ships a clamped log score; v2 derives one from clicks
    const POP = POPB || (() => {
        const l = Array.from(clicks, c => Math.log1p(c)), sorted = [...l].sort((a, b) => a - b);
        const lo = sorted[Math.floor(N * 0.05)], hi = sorted[Math.floor(N * 0.995)] || 1;
        return Uint8Array.from(l, v => Math.max(0, Math.min(255, Math.round((v - lo) / (hi - lo || 1) * 255))))
    })();
// draw buckets: LEVELS popularity bands x colour group, lowest band first so popular stars sit on top
    const LEVELS = 6, buckets = [];
    for (let L = 0; L < LEVELS; L++) {
        buckets.push(new Map());
    }
    {
        const ord = byClicks.slice().sort((a, b) => POP[a] - POP[b]);
        for (const i of ord) {
            const L = Math.min(LEVELS - 1, Math.floor(POP[i] / 256 * LEVELS)), g = grp[i];
            const m = buckets[L];
            if (!m.has(g)) m.set(g, []);
            m.get(g).push(i);
        }
        for (const m of buckets) for (const [g, a] of m) m.set(g, Int32Array.from(a));
    }
    const popThr = (() => {
        const v = byClicks.map(i => POP[i]).sort((a, b) => b - a);
        return v[Math.max(0, Math.floor(v.length * 0.01))] ?? 255;
    })();
    const glowers = Int32Array.from(byClicks.filter(i => POP[i] >= popThr));
    const glowSprite = new Map();

    function sprite(col) {   // pre-rendered radial glow per colour; drawImage is cheap on phones, shadowBlur is not
        if (glowSprite.has(col)) return glowSprite.get(col);
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, '#ffffffcc');
        gr.addColorStop(0.18, col + 'cc');
        gr.addColorStop(0.5, col + '33');
        gr.addColorStop(1, col + '00');
        g.fillStyle = gr;
        g.fillRect(0, 0, 64, 64);
        glowSprite.set(col, c);
        return c;
    }

    const color = i => i >= N || grp[i] === 255 ? GREY : PAL[grp[i] % PAL.length];
    const hidden = new Set();
    let sel = -1, hits = [], hitSet = new Set(), tagSel = [], playing = -1;

    function applyCanvas() {
        W = innerWidth;
        H = innerHeight;
        DPR = Math.min(devicePixelRatio || 1, 2.5);
        cv.width = W * DPR;
        cv.height = H * DPR;
    }

    function geoBand() {   // full viewport below the search bar: the bottom sheet overlays the lower part, it never rescales the map
        const search = $('#search');
        const top = (search ? Math.round(search.getBoundingClientRect().bottom) : 56) + 6;
        return {top, bot: Math.max(top + 160, Math.round(H - 40))};
    }

    function simBand() {
        return {top: 30, bot: 30 + H * 0.85};
    }   // same vertical band the default star-map camera uses
    function defaultCam(mode) {
        if (mode === 'geo') {   // fill the visible height; the 2:1 world is wider than a portrait phone, and pans sideways
            const {top, bot} = geoBand(), s = (bot - top) / 0.5;
            return {sc: s, ox: W / 2 - 0.5 * s, oy: top};
        }
        const {top, bot} = simBand(), s = Math.min(W, bot - top) * 0.92;
        return {sc: s, ox: (W - s) / 2, oy: top + (bot - top - s) / 2};
    }

// clamp one axis so [min,max] in world units stays inside [view0,view1] in CSS pixels; centre when the content is smaller
    function clampAxis(off, scale, min, max, view0, view1) {
        const size = (max - min) * scale, view = view1 - view0;
        if (size <= view) return view0 + (view - size) / 2 - min * scale;
        return Math.min(view0 - min * scale, Math.max(view1 - max * scale, off));
    }

    function clampCam() {
        if (mapMode === 'vis') return;
        if (mapMode === 'geo') {
            const {top, bot} = geoBand();
            oy = clampAxis(oy, sc, 0, 0.5, top, bot);   // poles / world bounds; horizontal wrapping is unchanged
        } else {
            const b = simBox, {top, bot} = simBand();
            ox = clampAxis(ox, sc, b.minx, b.maxx, 0, W);
            oy = clampAxis(oy, sc, b.miny, b.maxy, top, bot);
        }
    }

    function fit() {
        applyCanvas();
        if (!sc || sc === 1) {
            const c = defaultCam(mapMode);
            sc = c.sc;
            ox = c.ox;
            oy = c.oy;
        }
        draw();
    }

    const px = i => mapMode === 'geo' ? gx[i] : wx[i], py = i => mapMode === 'geo' ? gy[i] : wy[i];
    const sx = i => px(i) * sc + ox, sy = i => py(i) * sc + oy;
    let raf = 0, mapBlank = false, renders = 0, visRect = null;   // mapBlank: the bottom sheet is expanded -> map and visualiser canvases are hidden and nothing is drawn
    const sheetExpanded = () => {
        const sh = $('#sheet');
        return !!sh && !sh.classList.contains('min') && !sh.classList.contains('gone');
    };

    function syncMapBlank() {   // runs on every sheet class change (drag release, openSheet, hideSheet, Back, ...)
        const x = sheetExpanded();
        if (x === mapBlank) return;
        mapBlank = x;
        cv.style.display = x ? 'none' : '';
        if (x) {
            if (raf) {
                cancelAnimationFrame(raf);
                raf = 0;
            }
            visDetach();
        }   // loops stop; the analyser tap for the picture is released
        else draw();                                                              // collapsed or hidden: full size again
    }

    function draw() {
        if (mapBlank) return;
        if (mapMode !== 'vis') clampCam();
        if (pageHidden() || (mapMode === 'vis' && !winFocused)) return;
        if (!raf) raf = requestAnimationFrame(render);
    }   // clamp after every camera change; no map rendering while hidden; redrawn on visibilitychange
    let coreRef = null, pendingSrc = null, curSrc = [[], ''], lastView = null;

    function setSource(list, label, raw) {
        if (!raw && filtersActive()) list = list.filter(i => passQF(i) || i === sel);
        curSrc = [list, label];
        if (coreRef) {
            if (coreRef.state.id < 0) coreRef.setSource(list, label);
        } else pendingSrc = [list, label];
    }

    function render() {
        raf = 0;
        if (mapBlank) return;
        renders++;
        if (mapMode === 'vis' && visSkip()) return draw();   // wasm visualiser runs at the clock's 30 fps: skip this vsync without touching the canvas
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.fillStyle = '#0d0f14';
        ctx.fillRect(0, 0, W, H);
        const isMesh = visStyle === 'torus' || visStyle === 'pillars' || visStyle === 'tunnel' || visStyle === 'synth' || visStyle === 'pins';
        if (typeof BLOB !== 'undefined' && BLOB && typeof BLOB.setUiVisible === 'function') BLOB.setUiVisible(mapMode === 'vis' && visStyle === 'blob');
        if (typeof FLAME !== 'undefined' && FLAME && typeof FLAME.setUiVisible === 'function') FLAME.setUiVisible(mapMode === 'vis' && visStyle === 'flame');
        if (typeof MESH !== 'undefined' && MESH && typeof MESH.setUiVisible === 'function') MESH.setUiVisible(mapMode === 'vis' && isMesh, visStyle);
        if (typeof EKG !== 'undefined' && EKG && typeof EKG.setUiVisible === 'function') EKG.setUiVisible(mapMode === 'vis' && visStyle === 'ekg');
        if (typeof VIZ !== 'undefined' && VIZ && typeof VIZ.setUiVisible === 'function') VIZ.setUiVisible(mapMode === 'vis' && visStyle !== 'blob' && visStyle !== 'flame' && visStyle !== 'ekg' && !isMesh, visStyle);
        if (mapMode === 'vis') return renderVis();
        if (mapMode === 'geo') drawWorld();
        if (mapMode === 'geo' && !geoReady) {
            ctx.fillStyle = '#8a93a6';
            ctx.font = '14px system-ui,sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(geoLoading ? 'Loading map…' : 'Geography failed to load', W / 2, H * 0.42);
            ctx.textAlign = 'start';
            return;
        }
        const r0 = Math.max(1.6, Math.min(4, sc / 700)), focus = sel >= 0 || tagSel.length;
        if (PM) {
            ctx.fillStyle = GREY;
            ctx.globalAlpha = 0.12;
            const r = r0 * 0.8;   // filters active: non-matching stations as faint grey dust
            const lim = mapMode === 'geo' ? N : NV;
            for (let i = 0; i < lim; i++) {
                if (!onmap(i) || PM[i]) continue;
                const x = sx(i), y = sy(i);
                if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
                ctx.fillRect(x - r / 2, y - r / 2, r, r);
            }
        }
        for (let L = 0; L < LEVELS; L++) {          // radius and brightness grow with popularity band
            const f = L / (LEVELS - 1), r = r0 * (0.7 + 1.5 * f), a = (focus ? 0.25 : 0.45) + (focus ? 0.35 : 0.55) * f;
            for (const [gc, idx] of buckets[L]) {
                if (hidden.has(gc)) continue;
                ctx.fillStyle = gc === 255 ? GREY : PAL[gc % PAL.length];
                ctx.globalAlpha = a;
                for (let k = 0; k < idx.length; k++) {
                    const i = idx[k];
                    if (!onmap(i) || (PM && !PM[i])) continue;
                    const x = sx(i), y = sy(i);
                    if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
                    ctx.fillRect(x - r / 2, y - r / 2, r, r);
                }
            }
        }
        ctx.globalAlpha = focus ? 0.5 : 0.9;
        {
            const gs = r0 * 6;
            for (let k = 0; k < glowers.length; k++) {
                const i = glowers[k];
                if (!onmap(i) || hidden.has(grp[i]) || (PM && !PM[i])) continue;
                const x = sx(i), y = sy(i);
                if (x < -gs || y < -gs || x > W + gs || y > H + gs) continue;
                ctx.drawImage(sprite(color(i)), x - gs / 2, y - gs / 2, gs, gs);
            }
        }
        ctx.globalAlpha = 1;
        if (mapMode === 'geo' && geoList.length) {   // untagged (not in the similarity buckets) but with a real location
            const r = r0 * 1.1, a = focus ? 0.4 : 0.7;
            for (const i of geoList) {
                if (onmapSim(i) || hidden.has(grp[i]) || (PM && !PM[i])) continue;
                const x = sx(i), y = sy(i);
                if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
                ctx.fillStyle = color(i);
                ctx.globalAlpha = a;
                ctx.fillRect(x - r / 2, y - r / 2, r, r);
            }
            ctx.globalAlpha = 1;
        }
        // listened stations: ring sized by listen time
        ctx.strokeStyle = '#7fffd4';
        ctx.lineWidth = 1.2;
        for (const [i, rec] of listened()) {
            if (!onmap(i)) continue;
            const x = sx(i), y = sy(i);
            if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
            ctx.globalAlpha = rec.h ? 1 : 0.7;
            ctx.beginPath();
            ctx.arc(x, y, 4 + Math.min(14, 2.2 * Math.log1p(rec.s / 60)), 0, 7);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (sel >= 0 && onmap(sel)) {
            ctx.strokeStyle = '#ffffff30';
            ctx.lineWidth = 1;
            ctx.beginPath();
            const maxL = 0.3 * Math.min(W, H);
            let nl = 0;   // only short lines to the top neighbours: far ones just clutter
            for (const h of hits) {
                if (nl >= 10) break;
                if (!onmap(h.i)) continue;
                const dx = sx(h.i) - sx(sel), dy = sy(h.i) - sy(sel);
                if (dx * dx + dy * dy > maxL * maxL) continue;
                ctx.moveTo(sx(sel), sy(sel));
                ctx.lineTo(sx(h.i), sy(h.i));
                nl++;
            }
            ctx.stroke();
        }
        for (const h of hits) {
            if (!onmap(h.i)) continue;
            ctx.fillStyle = color(h.i);
            ctx.beginPath();
            ctx.arc(sx(h.i), sy(h.i), 4.5, 0, 7);
            ctx.fill();
        }
        if (sel >= 0 && onmap(sel)) {
            ctx.strokeStyle = '#ffb84d';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(sx(sel), sy(sel), 8, 0, 7);
            ctx.stroke();
        }
        if (playing >= 0 && onmap(playing)) {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(sx(playing), sy(playing), 12, 0, 7);
            ctx.stroke();
        }
        // labels: selection + hits first, then popular stations, greedy collision grid
        ctx.font = '12px system-ui,sans-serif';
        ctx.textBaseline = 'middle';
        const occ = new Set(), CW = 75, CH = 18;
        let n = 0;
        const LMAX = Math.round(Math.min(90, W * H / 9000));
        const lab = (i, strong) => {
            if (!onmap(i) || (PM && !PM[i] && !strong)) return;
            const x = sx(i), y = sy(i);
            if (x < 0 || y < 0 || x > W || y > H) return;
            const t = flagLabel(i, names[i], 22);
            const c0 = Math.floor(x / CW), r0 = Math.floor(y / CH),
                c1 = Math.floor((x + 7 + ctx.measureText(t).width) / CW), cells = [];   // reserve every cell the text covers
            for (let c = c0; c <= c1; c++) cells.push(c + ',' + r0);
            if (cells.some(k => occ.has(k)) && i !== sel) return;
            cells.forEach(k => occ.add(k));
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#0d0f14';
            ctx.strokeText(t, x + 7, y);
            ctx.fillStyle = strong ? '#fff' : '#c9cfdb';
            ctx.fillText(t, x + 7, y);
            if (strong && flagInfo(i)) {
                const tip = flagTip(i);
                ctx.font = '11px system-ui,sans-serif';
                const t1 = Math.floor((x + 7 + ctx.measureText(tip).width) / CW), r1 = Math.floor((y + 13) / CH);
                for (let c = Math.floor(x / CW); c <= t1; c++) occ.add(c + ',' + r1);
                ctx.strokeText(tip, x + 7, y + 13);
                ctx.fillStyle = '#e8c21a';
                ctx.fillText(tip, x + 7, y + 13);
                ctx.font = '12px system-ui,sans-serif';
            }
            n++;
        };
        if (sel >= 0) lab(sel, true);
        for (const h of hits) {
            if (n >= 15) break;
            lab(h.i, true);
        }
        if (!focus || sc > 2500) {
            const lim = Math.min(N, Math.floor(sc / 8));
            for (let j = 0; j < lim && n < LMAX; j++) if (!hidden.has(grp[byClicks[j]])) lab(byClicks[j], false);
        }
    }

// pan / pinch / wheel / tap
    const ptrs = new Map();
    let moved = false, pinch0 = null;
    cv.addEventListener('pointerdown', e => {
        try {
            cv.setPointerCapture(e.pointerId);
        } catch {
        }
        ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
        moved = false;
        pinch0 = null;
        $$('#sugg').style.display = 'none';
        $$('#q').blur();
        setSearchOpen(false);
    });
    cv.addEventListener('pointermove', e => {
        if (mapMode === 'vis' || !ptrs.has(e.pointerId)) return;
        const p = ptrs.get(e.pointerId);
        if (ptrs.size === 1) {
            const dx = e.clientX - p.x, dy = e.clientY - p.y;
            if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
            if (moved) {
                ox += dx;
                oy += dy;
                p.x = e.clientX;
                p.y = e.clientY;
                draw();
            }
        } else if (ptrs.size === 2) {
            p.x = e.clientX;
            p.y = e.clientY;
            const [a, b] = [...ptrs.values()];
            const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
            if (pinch0) {
                const f = d / pinch0.d;
                zoomAt(pinch0.cx, pinch0.cy, f);
                ox += cx - pinch0.cx;
                oy += cy - pinch0.cy;
                draw();
            }
            pinch0 = {d, cx, cy};
            moved = true;
        }
    });
    const up = e => {
        if (ptrs.size === 1 && !moved && mapMode !== 'vis') tap(e.clientX, e.clientY);
        ptrs.delete(e.pointerId);
        pinch0 = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', e => {
        ptrs.delete(e.pointerId);
        pinch0 = null;
    });
    cv.addEventListener('wheel', e => {
        e.preventDefault();
        if (mapMode === 'vis') return;
        zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    }, {passive: false});

    function zoomAt(x, y, f) {
        const ns = Math.max(150, Math.min(sc * f, 400000));
        f = ns / sc;
        ox = x - (x - ox) * f;
        oy = y - (y - oy) * f;
        sc = ns;
        draw();
    }

    function tap(x, y) {
        let best = -1, bd = 22 * 22;
        const pool = mapMode === 'geo' && geoList.length ? geoList : byClicks;
        for (const i of pool) {
            if (!onmap(i) || hidden.has(grp[i])) continue;
            const dx = sx(i) - x, dy = sy(i) - y, d = dx * dx + dy * dy;
            if (d < bd) {
                bd = d;
                best = i;
            }
        }
        if (best >= 0) {
            if (coreRef && coreRef.state.id >= 0 && coreRef.inQueue(best)) play(best); else {
                selectStation(best, false);
                playFromList(best);
            }
        }
    }

    function centerOn(i, zoom) {
        if (!onmap(i)) return;
        if (zoom && sc < zoom) {
            sc = zoom;
        }
        ox = W / 2 - px(i) * sc;
        oy = H * 0.32 - py(i) * sc;
        draw();
    }

// ---------- UI ----------
    const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

    function rowHTML(i, extra, shared, mix = true) {
        if (i >= N) mix = false;
        const lr = stats.stations[UUID[i]];
        const info = (extra || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();   // old badge text, now a quiet note in the subtitle
        let tg = stationTags(i).slice(0, 3).map(t => TAGS[t]).join(' · ');
        if (!tg && (LI[i] || []).length) tg = (LI[i] || []).slice(0, 2).map(l => LANGV[l]).join('/');
        if (!tg && A && artoff[i + 1] > artoff[i]) tg = 'played: ' + stationArts(i).slice(0, 3).map(a => ARTISTS[a]).join(', ');
        if (shared && shared.length) tg = `<span class="art">🎤 ${esc(shared.slice(0, 4).map(a => ARTISTS[a]).join(', '))}</span>` + (tg ? ' · ' + esc(tg) : '');
        else tg = esc(tg);
        if (i >= N) tg = esc(tr('custom_stream')) + ' · ' + esc((CUST.get(i) || {}).u || '');
        return `<div class="row${playing === i ? ' playing' : ''}" data-i="${i}"><span class="dot" style="background:${color(i)}"></span><div class="nm">${lr && lr.h ? '♥ ' : ''}${esc(names[i])}${flagMark(i)}<div class="sub">${tg}${cc[i] ? ' · ' + cc[i] : ''}${info ? ` <span class="note">· ${esc(info)}</span>` : ''}</div></div>`
            + (mix ? `<button class="mix" data-mix="${i}" aria-label="${esc(tr('start_mix'))}: ${esc(names[i])}">${esc(tr('start_mix'))}</button>` : (extra || '')) + `</div>`;
    }

    let lastMs = 0;

    function runQuery(q, excl, qtags, qstation = -1) {
        const qn = Math.hypot(...q) || 1, t0 = performance.now();
        let cand = eng(q, CAND, excl);
        const qm = sparseVec(qtags);
        if (excl === 0xffffffff) {   // tag query: also consider every station carrying one of the tags (posting lists)
            const seen = new Set(cand.map(h => h.i)), db = new Int8Array(bin.buffer, bin.byteOffset + vecOff, N * DIM),
                inv = new DataView(bin.buffer, bin.byteOffset + invOff, N * 4);
            for (const t of qtags) for (const i of postings[t]) if (!seen.has(i)) {
                seen.add(i);
                let d = 0;
                for (let j = 0, b = i * DIM; j < DIM; j++) d += db[b + j] * q[j];
                cand.push({s: Math.fround(d * inv.getFloat32(i * 4, true)), i});
            }
        }
        const qa = qstation >= 0 ? artVec(qstation) : null;
        if (qa && qa.size) {   // station query with artist data: also pull every station sharing one of its artists
            const seen = new Set(cand.map(h => h.i)), db = new Int8Array(bin.buffer, bin.byteOffset + vecOff, N * DIM),
                inv = new DataView(bin.buffer, bin.byteOffset + invOff, N * 4);
            for (const a of qa.keys()) for (const i of artPost[a]) if (i !== qstation && !seen.has(i)) {
                seen.add(i);
                let d = 0;
                for (let j = 0, b = i * DIM; j < DIM; j++) d += db[b + j] * q[j];
                cand.push({s: Math.fround(d * inv.getFloat32(i * 4, true)), i});
            }
        }
        if (filtersActive()) {   // filters on: keep only passing candidates, and scan the whole filtered set if the top-200 runs thin
            cand = cand.filter(h => passFilters(h.i));
            if (cand.length < CAND) {
                const seen = new Set(cand.map(h => h.i)),
                    db = new Int8Array(bin.buffer, bin.byteOffset + vecOff, N * DIM),
                    inv = new DataView(bin.buffer, bin.byteOffset + invOff, N * 4), extra = [];
                for (let i = 0; i < NV; i++) if (PM[i] && i !== excl && i !== qstation && !seen.has(i)) {
                    let d = 0;
                    for (let j = 0, b = i * DIM; j < DIM; j++) d += db[b + j] * q[j];
                    extra.push({s: Math.fround(d * inv.getFloat32(i * 4, true)), i});
                }
                extra.sort((a, b) => b.s - a.s || a.i - b.i);
                cand = cand.concat(extra.slice(0, CAND - cand.length));
            }
        }
        const multi = excl === 0xffffffff && qtags.length > 1;   // multi-tag: reward stations that carry all of them
        for (const h of cand) {
            h.svd = h.s / qn;
            let ex = exactCos(qm, h.i);
            if (multi) {
                const st = new Set(stationTags(h.i));
                ex *= 0.5 + 0.5 * qtags.filter(t => st.has(t)).length / qtags.length;
            }
            h.s = W_EXACT * ex + (1 - W_EXACT) * h.svd;
            if (qa && qa.size) {
                const cv = artVec(h.i);
                let d = 0;
                h.shared = [];
                for (const [a, w] of cv) {
                    const x = qa.get(a);
                    if (x) {
                        d += w * x;
                        h.shared.push(a);
                    }
                }
                // thin data: one shared artist is weak evidence, so the bonus ramps from half to full over 1..3 shared artists
                h.art = d;
                h.s += W_ART * d * Math.min(1, 0.5 + 0.25 * (h.shared.length - 1));
            }
        }
        cand.sort((a, b) => b.s - a.s || a.i - b.i);
        lastMs = performance.now() - t0;
        status();
        return cand.slice(0, K);
    }

    function status() {
        if (mapMode === 'vis') {
            $$('#status').textContent = tr('vis_status', {
                cur: visNiceLabel(visStyle),
                next: visNiceLabel(nextVisStyle(visStyle))
            });
            return;
        }
        if (mapMode === 'geo') {
            $$('#status').textContent = geoReady
                ? tr('geo_status', {n: geoCount.toLocaleString(), c: geoCountries}) + (lastMs ? ` · ${lastMs.toFixed(2)} ms` : '')
                : (geoLoading ? tr('loading_geo') : tr('geo_failed'));
            return;
        }
        $$('#status').textContent = `${tr('stations_count', {n: N.toLocaleString()})} · ${backendName}` + (lastMs ? ` · ${lastMs.toFixed(2)} ms` : '');
    }

    function showList(title) {
        $$('#tabs').innerHTML = '';
        tabState = null;
        setSource((sel >= 0 && !hitSet.has(sel) ? [sel] : []).concat(hits.map(h => h.i)), $$('#title').textContent);
        $$('#list').innerHTML = `<div class="sub" style="padding:8px 14px 2px">${title}</div>` + hits.map(h => rowHTML(h.i, `<span class="pill${h.art ? ' artp' : ''}">${h.art ? esc(tr('artist')) + ' ' : ''}${Math.min(100, Math.max(0, Math.round(h.s * 100)))}%</span>`, h.shared)).join('');
        openSheet();
    }

    function selectStation(i, center) {
        sel = i;
        tagSel = [];
        if (i < NV) hits = runQuery(stationVec(i), i, stationTags(i), i);
        else {   // untagged: no vector, so show popular stations from the same country/language with the same name-derived format
            const ftags = Object.keys(TAGTERMS).map(Number).filter(t => nameHit(i, [t]));
            const pq = {
                groups: [{cc: new Set(cc[i] ? [cc[i]] : []), langs: new Set(LI[i] || [])}],
                tags: ftags,
                words: [],
                boost: null
            };
            hits = facetSearch(pq, K + 1).hits.filter(h => h.i !== i).slice(0, K);
        }
        hitSet = new Set(hits.map(h => h.i));
        $$('#title').textContent = names[i];
        const na = A ? artoff[i + 1] - artoff[i] : 0;
        $$('#meta').textContent = [ccName(cc[i]) || CNAME[cc[i]] || cc[i], (LI[i] || []).map(l => LANGV[l]).join('/'), (CODEC[codec[i]] || 'AAC') + (isHls(i) ? ' HLS' : '') + ' ' + bitrate[i] + 'k', clicks[i] + ' clicks', grp[i] < 255 ? GROUPS[grp[i]] : '', A && na ? `🎤 ${na}` : ''].filter(Boolean).join(' · ');
        $$('#chips').innerHTML = stationTags(i).map(t => `<span class="chip" data-t="${t}">${esc(TAGS[t])}</span>`).join('')
            + stationArts(i).map(a => `<span class="chip achip" data-a="${a}">🎤 ${esc(ARTISTS[a])}</span>`).join('');
        const rr = stats.stations[UUID[i]];
        $$('#btns').innerHTML = `<button class="play" id="bplay">${playing === i ? '■ ' + esc(tr('stop')) : '▶ ' + esc(tr('play'))}</button><button id="bheart">${rr && rr.h ? '♥' : '♡'}</button>` + (onmap(i) ? `<button id="bcenter">${esc(tr('show_on_map'))}</button>` : `<span class="sub" style="align-self:center">${esc(tr('untagged_not_on_map'))}</span>`);
        $('#bplay').onclick = () => playing === i ? stop() : playFromList(i);
        $('#bheart').onclick = () => toggleHeart(i);
        if (onmap(i)) $('#bcenter').onclick = () => centerOn(i, 3000);
        showList(i < NV ? esc(tr('stations_like', {name: names[i]})) : esc(ccName(cc[i]) || CNAME[cc[i]] || cc[i] || tr('similar')));
        if (center) centerOn(i, Math.max(sc, 2000)); else draw();
    }

    function selectTags(ids) {
        lastView = () => selectTags(ids);
        if (CTX) {
            setCtx(null);
            drawQF();
        }
        sel = -1;
        tagSel = ids;
        hits = runQuery(tagQuery(ids), 0xffffffff, ids);
        hitSet = new Set(hits.map(h => h.i));
        $$('#title').textContent = ids.map(t => TAGS[t]).join(' + ');
        $$('#meta').textContent = `${ids.map(t => tagdf[t] + ' ' + TAGS[t]).join(', ')} · ${tr('tag_tap_hint')}`;
        const related = new Map();
        for (const h of hits) for (const t of stationTags(h.i)) if (!ids.includes(t)) related.set(t, (related.get(t) || 0) + 1);
        const rel = [...related].sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[0]);
        $$('#chips').innerHTML = ids.map(t => `<span class="chip on" data-t="${t}">${esc(TAGS[t])} ✕</span>`).join('') + rel.map(t => `<span class="chip" data-t="${t}">+ ${esc(TAGS[t])}</span>`).join('');
        $$('#btns').innerHTML = hits.length ? `<button class="play" id="bplay">▶ ${esc(tr('play_top_match'))}</button>` : '';
        if (hits.length) $('#bplay').onclick = () => playFromList(hits[0].i);
        showList(esc(tr('best_matches')));
        if (hits.length) centerOn(hits[0].i, Math.max(sc, 1500));
        draw();
    }

    function selectArtist(a) {   // stations that played this artist, most plays then most popular
        sel = -1;
        tagSel = [];
        hits = artPost[a].map(i => {
            let n = 0;
            for (let p = artoff[i]; p < artoff[i + 1]; p++) if (artids[p] === a) n = artcnt[p];
            return {i, s: n, shared: [a], art: 1};
        })
            .sort((x, y) => y.s - x.s || x.i - y.i).slice(0, K).map(h => ({...h, s: 1}));
        hitSet = new Set(hits.map(h => h.i));
        $$('#title').textContent = '🎤 ' + ARTISTS[a];
        $$('#meta').textContent = tr('heard_on_stations', {n: artdf[a]});
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = hits.length ? `<button class="play" id="bplay">▶ ${esc(tr('play_first'))}</button>` : '';
        if (hits.length) $('#bplay').onclick = () => playFromList(hits[0].i);
        showList(esc(tr('stations_that_played', {name: ARTISTS[a]})));
        if (hits.length) centerOn(hits[0].i, Math.max(sc, 1500));
        draw();
    }

    $$('#chips').addEventListener('click', e => {
        const c = e.target.closest('.chip');
        if (!c || c.dataset.win !== undefined) return;   // data-win: the Trending window chips (own handler)
        if (c.dataset.a !== undefined) {
            selectArtist(+c.dataset.a);
            return;
        }
        const t = +c.dataset.t;
        if (tagSel.includes(t)) {
            const r = tagSel.filter(x => x !== t);
            r.length ? selectTags(r) : selectTags([t]);
        } else selectTags(sel >= 0 ? [t] : [...tagSel, t]);
    });
// tapping a row: play it and move the queue position there (the queue = the list it was tapped in; never rebuilt).
// 'Start mix': the old behaviour - a new queue of related stations seeded from that station.
    $$('#list').addEventListener('click', e => {
        const m = e.target.closest('.mix');
        if (m) {
            e.stopPropagation();
            startMix(+m.dataset.mix);
            return;
        }
        const r = e.target.closest('.row');
        if (!r) return;
        playFromList(+r.dataset.i);
    });

    function playFromList(i) {
        if (curSrc[0].includes(i) && coreRef) coreRef.setSource(curSrc[0], curSrc[1]);
        play(i);
    }

    function startMix(i) {
        selectStation(i, true);
        if (coreRef) coreRef.setSource(curSrc[0], 'mix: ' + names[i]);
        play(i);
    }

    $$('#chips').addEventListener('click', e => {
        const c = e.target.closest('.chip[data-code]');
        if (!c) return;
        const k = c.dataset.code;
        NARROW[k] = (NARROW[k] || 'lang') === 'lang' ? 'cc' : 'lang';
        if (lastFacetText) runFacet(lastFacetText);
    });
    const sheetTopPx = () => {
        const s = $('#search');
        const searchBottom = s ? Math.round(s.getBoundingClientRect().bottom) : 56;
        const controlBottoms = ['#topbar', '#mmap', '#nav']
            .map(id => $(id))
            .filter(Boolean)
            .map(el => Math.round(el.getBoundingClientRect().bottom));
        return Math.max(searchBottom, ...controlBottoms) + 8;
    };

    function layoutChrome() {
        const el = $('#search');
        if (!el) return;
        const y = Math.round(el.getBoundingClientRect().bottom + 8);
        const lg = $('#legend'), st = $('#status'), tb = $('#topbar'), nv = $('#nav'), mm = $('#mmap');
        if (tb) tb.style.top = y + 'px';
        else {
            if (mm) mm.style.top = y + 'px';
            if (nv) nv.style.top = y + 'px';
        }

        // Set this after positioning the controls so their measured bottoms are current.
        document.documentElement.style.setProperty('--sheet-top', sheetTopPx() + 'px');

        const barEl = tb || mm;
        const mmH = barEl ? Math.round(barEl.getBoundingClientRect().height) + 6 : 0;
        if (lg) lg.style.top = (y + mmH) + 'px';
        const nvH = (tb || nv) ? Math.round((tb || nv).getBoundingClientRect().height) + 6 : 46;
        if (st) {
            st.style.top = (y + nvH) + 'px';
            st.style.maxWidth = innerWidth < 720 ? Math.max(120, innerWidth - 120) + 'px' : '';
        }
        if (W) draw();
    }

    let chromeRaf = 0, chromeUntil = 0;

    function layoutChromeSoon(ms = 240) {
        chromeUntil = performance.now() + ms;
        const tick = () => {
            layoutChrome();
            chromeRaf = performance.now() < chromeUntil ? requestAnimationFrame(tick) : 0;
        };
        if (!chromeRaf) chromeRaf = requestAnimationFrame(tick);
    }

    function setSearchOpen(on) {
        const el = $$('#search');
        el.classList.toggle('min', !on);
        const bar = $('#sbar');
        if (bar) bar.setAttribute('aria-expanded', on ? 'true' : 'false');
        if (!on) {
            const s = $('#sugg');
            if (s) s.style.display = 'none';
            const qel = $('#q');
            if (qel) qel.blur();
        }
        el.style.maxHeight = '';
        layoutChrome();
        layoutChromeSoon();
    }

    function searchOpen() {
        return !$$('#search').classList.contains('min');
    }

    function drawSearchBar() {
        const s = $('#ssum');
        if (!s) return;
        const n = typeof filCount === 'function' ? filCount() : 0;
        const qv = (($('#q') || {}).value || '').trim();
        s.textContent = (qv || tr('search')) + (n ? ' · ' + tr('filters') + ' (' + n + ')' : '');
    }

    function bindSheet(el, opts) {
        const top = !!opts.top, handles = opts.handles,
            ignore = opts.ignore || 'button,.chip,input,a,.qfc,.qfx,.row,.tab';
        let dragging = false, startY = 0, startH = 0, pid = 0, moved = false;
        const openH = () => top ? Math.round(innerHeight * 0.62) : Math.max(closeH() + 40, innerHeight - sheetTopPx());   // bottom sheet: all the way up to the search bar
        const closeH = () => {
            if (top) {
                const cs = getComputedStyle(el), bar = ($('#sbar') && $('#sbar').getBoundingClientRect().height) || 40;
                return Math.round((parseFloat(cs.paddingTop) || 0) + bar);
            }
            return ($('#gl') && $('#gl').innerHTML) ? 268 : 152;
        };
        // bottom sheet only: how far the drag has pulled it below its collapsed height (that part moves the whole sheet down)
        const pulled = dy => top ? 0 : Math.max(0, dy - (startH - closeH()));
        const finish = on => {
            el.style.transition = '';
            el.style.maxHeight = '';
            el.style.transform = '';
            if (top) setSearchOpen(on); else {
                el.classList.toggle('min', !on);
            }
            if (top) layoutChrome(); else draw();
        };
        const down = e => {
            if (e.button) return;
            if (e.target.closest && e.target.closest(ignore)) return;
            dragging = true;
            moved = false;
            pid = e.pointerId;
            startY = e.clientY;
            startH = el.getBoundingClientRect().height;
            el.style.transition = 'none';
            try {
                e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
            }
        };
        const move = e => {
            if (!dragging || e.pointerId !== pid) return;
            const dy = e.clientY - startY;
            if (Math.abs(dy) > 6) moved = true;
            const h = Math.max(closeH(), Math.min(openH(), startH + (top ? dy : -dy)));
            el.style.maxHeight = h + 'px';
            if (top) layoutChrome();
            else el.style.transform = pulled(dy) ? 'translateY(' + Math.round(pulled(dy)) + 'px)' : '';
        };
        const up = e => {
            if (!dragging || (e.pointerId !== pid && e.type !== 'pointercancel')) return;
            const dy = e.clientY - startY;
            dragging = false;
            if (!top && e.type !== 'pointercancel' && pulled(dy) >= 36) {
                el.style.transition = '';
                el.style.maxHeight = '';
                el.style.transform = '';
                return hideSheet();
            }   // swiped all the way down
            if (!moved) {
                const opening = el.classList.contains('min');
                finish(opening);
                if (top && opening) {
                    const qel = $('#q');
                    if (qel) qel.focus();
                }
            } else if (Math.abs(dy) >= 40) finish(top ? dy > 0 : dy < 0);
            else finish(!el.classList.contains('min'));
        };
        for (const h of handles) {
            h.addEventListener('pointerdown', down);
            h.addEventListener('pointermove', move);
            h.addEventListener('pointerup', up);
            h.addEventListener('pointercancel', up);
        }
        el.addEventListener('transitionend', e => {
            if (e.propertyName === 'max-height' && top) layoutChrome();
        });
    }

// the bottom sheet has a third state: swiped completely away ('gone'), with a small handle (#peek) at the bottom edge to bring it back
    function sheetGone() {
        return $$('#sheet').classList.contains('gone');
    }

    function setSheetGone(on) {
        const el = $$('#sheet');
        el.style.transform = '';
        el.classList.toggle('gone', on);
        document.body.classList.toggle('sgone', on);
        const pk = $('#peek');
        if (pk) pk.setAttribute('aria-expanded', on ? 'false' : 'true');
        if (on) {
            const o = document.activeElement;
            if (o && el.contains(o)) o.blur();
        }
        layoutChrome();
        layoutChromeSoon();
        draw();
    }

    function hideSheet() {
        $$('#sheet').classList.add('min');
        setSheetGone(true);
    }

    function openSheet() {
        $$('#sheet').classList.remove('min');
        if (sheetGone()) setSheetGone(false); else draw();
    }   // views that show a list open it fully
    function peekSheet() {
        if (sheetGone()) setSheetGone(false);
    }                                         // handle: back to the collapsed player
    {
        const pk = $('#peek');
        if (pk) {
            let y0 = null;
            pk.addEventListener('pointerdown', e => {
                y0 = e.clientY;
                try {
                    pk.setPointerCapture(e.pointerId);
                } catch {
                }
            });
            pk.addEventListener('pointerup', e => {
                const d = y0 == null ? 0 : e.clientY - y0;
                y0 = null;
                if (d < -14) peekSheet();
            });   // swipe up
            pk.addEventListener('pointercancel', () => {
                y0 = null;
            });
            pk.addEventListener('click', peekSheet);   // tap, Enter, Space
        }
    }
    bindSheet($$('#sheet'), {
        handles: [$$('#grab'), $$('#head')],
        ignore: 'button,.chip,input,a,.row,.tab,#gl,#chips,#btns,#snd'
    });
    bindSheet($$('#search'), {
        top: true,
        handles: [$$('#sbar')],
        ignore: 'button,.chip,input,a,.qfc,.qfx,.row,#q,#sugg,#qf,#qfa'
    });
    addEventListener('resize', layoutChrome);
    layoutChrome();

// ---------- exhaustive name search, paged lists, tabs ----------
// every station whose folded name (or one of its tags) contains the query, sorted: name-prefix, then popularity
    function nameMatches(text) {
        const s = fold(text.trim());
        if (!s) return [];
        const tagHit = new Set();
        for (let t = 0; t < T; t++) if (fold(TAGS[t]).includes(s)) tagHit.add(t);
        const out = [];
        for (let i = 0; i < N; i++) {
            if (FM && !FM[i]) continue;
            const p = fnames[i].indexOf(s);
            if (p >= 0) out.push([p === 0 || /[^\p{L}\p{N}]/u.test(fnames[i][p - 1]) ? 0 : 1, i]);
            else if (tagHit.size && stationTags(i).some(t => tagHit.has(t))) out.push([2, i]);
        }
        out.sort((a, b) => a[0] - b[0] || clicks[b[1]] - clicks[a[1]] || a[1] - b[1]);
        return out.map(x => x[1]);
    }

    function pagedList(title, items, rowFn, page = 100) {   // render `page` rows at a time with a "show more" button
        let shown = 0;
        const el = $$('#list');
        setSource(items.map(x => typeof x === 'number' ? x : x.i), $$('#title').textContent);
        el.innerHTML = `<div class="sub" style="padding:8px 14px 2px">${title}</div><div id="rows"></div>`;
        const more = () => {
            const rows = el.querySelector('#rows');
            const old = el.querySelector('.more');
            if (old) old.remove();
            rows.insertAdjacentHTML('beforeend', items.slice(shown, shown + page).map(rowFn).join(''));
            shown = Math.min(items.length, shown + page);
            if (shown < items.length) {
                el.insertAdjacentHTML('beforeend', `<button class="more">${esc(tr('show_more', {n: Math.min(page, items.length - shown), left: items.length - shown}))}</button>`);
                el.querySelector('.more').onclick = more;
            }
        };
        more();
        openSheet();
    }

    let tabState = null;

    function setTabs(tabs, active = 0) {   // tabs: [{label, show()}]
        tabState = tabs;
        $$('#tabs').innerHTML = tabs.length > 1 ? tabs.map((t, k) => `<span class="tab${k === active ? ' on' : ''}" data-k="${k}">${esc(t.label)}</span>`).join('') : '';
        if (tabs[active]) tabs[active].show();
    }

    $$('#tabs').addEventListener('click', e => {
        const t = e.target.closest('.tab');
        if (!t || !tabState) return;
        setTabs(tabState, +t.dataset.k);
    });

    function showAllNames(text) {
        lastView = () => showAllNames(text);
        if (CTX) {
            setCtx(null);
            drawQF();
        }
        const all = nameMatches(text);
        sel = -1;
        tagSel = [];
        hits = all.slice(0, 200).map(i => ({i, s: 1}));
        hitSet = new Set(hits.map(h => h.i));
        $$('#title').textContent = `“${text.trim()}”`;
        $$('#meta').textContent = tr('stations_count', {n: all.length});
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = all.length ? `<button class="play" id="bplay">▶ ${esc(tr('play_first'))}</button>` : '';
        if (all.length) $('#bplay').onclick = () => playFromList(all[0]);
        const tabs = [{
            label: tr('name_matches', {n: all.length}),
            show: () => pagedList(`“${esc(text.trim())}”`, all, i => rowHTML(i, onmap(i) ? '' : `<span class="pill">${esc(tr('off_map'))}</span>`))
        }];
        const seed = all.find(i => i < NV);
        if (seed !== undefined) tabs.push({
            label: tr('similar_to', {name: names[seed].slice(0, 18)}), show: () => {
                const sh = runQuery(stationVec(seed), seed, stationTags(seed), seed);
                pagedList(esc(tr('similar_to', {name: names[seed]})), sh, h => rowHTML(h.i, `<span class="pill${h.art ? ' artp' : ''}">${h.art ? esc(tr('artist')) + ' ' : ''}${Math.min(100, Math.max(0, Math.round(h.s * 100)))}%</span>`, h.shared));
            }
        });
        setTabs(tabs, 0);
        const f = all.find(i => onmap(i));
        if (f !== undefined) centerOn(f, Math.max(sc, 1500));
        draw();
    }

// search box
    const q = $$('#q'), sugg = $$('#sugg');
    let st = 0;
    q.addEventListener('input', () => {
        clearTimeout(st);
        st = setTimeout(suggest, 80);
        drawSearchBar();
    });
    q.addEventListener('focus', () => {
        setSearchOpen(true);
        suggest();
    });
    q.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            submitQuery();
        }
    });

    function submitQuery() {
        const text = q.value.trim();
        if (!text) return;
        sugg.style.display = 'none';
        q.blur();
        if (isUrlQuery(text)) {
            playCustomUrl(text);
            q.value = '';
            drawSearchBar();
            setSearchOpen(false);
            return;
        }
        const pq = parseQuery(text), facet = pq.groups.length || pq.boost || pq.tags.length;
        if (facet && !(pq.tags.length === 0 && pq.groups.length === 0)) runFacet(text); else showAllNames(text);
        setSearchOpen(false);
    }

    function suggest() {
        const s = fold(q.value.trim());
        if (!s) {
            sugg.style.display = 'none';
            return;
        }
        if (isUrlQuery(q.value)) {
            sugg.innerHTML = `<div class="row" data-url="1"><span class="pill artp">${esc(tr('play'))}</span><div class="nm">${esc(tr('play_this_address'))}<div class="sub">${esc(q.value.trim())}</div></div></div>`;
            sugg.style.display = 'block';
            return;
        }
        const tags = [];
        for (let t = 0; t < T; t++) {
            const n = fold(TAGS[t]);
            const p = n === s ? 0 : n.startsWith(s) ? 1 : n.includes(s) ? 2 : -1;
            if (p >= 0) tags.push([p, -tagdf[t], t]);
        }
        tags.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const arts = [];
        for (let a = 0; a < A; a++) {
            const n = fold(ARTISTS[a]);
            const p = n === s ? 0 : n.startsWith(s) ? 1 : n.includes(s) ? 2 : -1;
            if (p >= 0) arts.push([p, -artdf[a], a]);
        }
        arts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const all = nameMatches(q.value);
        const countRow = all.length ? `<div class="srow" data-all="1"><span><b style="color:var(--fg)">${esc(tr('stations_count', {n: all.length}))}</b> · “${esc(q.value.trim())}”</span><span class="pill artp">${esc(tr('show_all'))} ›</span></div>` : '';
        const pq = parseQuery(q.value),
            facetRow = (pq.groups.length || pq.boost || (pq.tags.length && pq.words.length) || pq.tags.length > 1)
                ? `<div class="row" data-f="1"><span class="pill artp">${esc(tr('search'))}</span><div class="nm">${esc(q.value.trim())}<div class="sub">${esc(pq.labels.map(l => l[1]).concat(pq.words.map(w => w)).join(' · '))}</div></div></div>` : '';
        sugg.innerHTML = facetRow + tags.slice(0, 6).map(([, , t]) => `<div class="row" data-t="${t}"><span class="pill">${esc(tr('genre'))}</span><div class="nm">${esc(TAGS[t])}</div><span class="sub">${tagdf[t]}</span></div>`).join('')
            + arts.slice(0, 4).map(([, , a]) => `<div class="row" data-a="${a}"><span class="pill artp">${esc(tr('artist'))}</span><div class="nm">${esc(ARTISTS[a])}</div><span class="sub">${artdf[a]}</span></div>`).join('')
            + countRow + all.slice(0, 40).map(i => rowHTML(i, onmap(i) ? '' : `<span class="pill">${esc(tr('off_map'))}</span>`, null, false)).join('')
            + (all.length > 40 ? `<div class="srow" data-all="1"><span>…+${all.length - 40}</span><span class="pill artp">${esc(tr('show_all'))} (${all.length}) ›</span></div>` : '') || `<div class="row sub">${esc(tr('no_match'))}</div>`;
        sugg.style.display = 'block';
    }

    sugg.addEventListener('click', e => {
        if (e.target.closest('[data-all]')) {
            sugg.style.display = 'none';
            q.blur();
            showAllNames(q.value);
            setSearchOpen(false);
            return;
        }
        const r = e.target.closest('.row');
        if (!r) return;
        sugg.style.display = 'none';
        q.blur();
        if (r.dataset.url !== undefined) {
            playCustomUrl(q.value);
            q.value = '';
            drawSearchBar();
            setSearchOpen(false);
            return;
        }
        if (r.dataset.f !== undefined) runFacet(q.value); else if (r.dataset.a !== undefined) selectArtist(+r.dataset.a); else if (r.dataset.t !== undefined) selectTags([+r.dataset.t]); else if (r.dataset.i !== undefined) selectStation(+r.dataset.i, true);
        setSearchOpen(false);
    });


// ---------- facet search: country / language / format+genre / name words, cross-lingual ----------
    const STOP = new Set(['radio', 'radios', 'rádio', 'rádios', 'radyo', 'радио', 'радіо', 'ραδιόφωνο', 'ραδιο', 'วิทยุ', '라디오', 'ラジオ', '电台', '電台', 'station', 'stations', 'music', 'musica', 'musique', 'musik', 'fm', 'am', 'from', 'in', 'the', 'of', 'and', 'de', 'en', 'la', 'el', 'le', 'du', 'des',
        'радио', 'радіо', 'музыка', 'วิทยุ', 'สถานี', '라디오', 'ラジオ', '电台', '广播', '電台', '廣播', 'راديو', 'رادیو', 'إذاعة', 'ραδιο', 'רדיו', 'रेडियो']);
    const TAGPRIO = new Set(['country', 'latin', 'world', 'indie', 'gospel', 'oldies', 'soul', 'folk']);
    const SCRIPT = [   // native script with no explicit country/language -> soft boost toward where that script is used
        [/[\u0E00-\u0E7F]/u, ['TH'], ['thai']], [/[\uAC00-\uD7AF]/u, ['KR'], ['korean']], [/[\u3040-\u30FF]/u, ['JP'], ['japanese']],
        [/[\u0400-\u04FF]/u, ['RU', 'UA', 'BY', 'BG', 'RS', 'KZ'], ['russian', 'ukrainian', 'bulgarian', 'serbian']], [/[\u0370-\u03FF]/u, ['GR', 'CY'], ['greek']],
        [/[\u0590-\u05FF]/u, ['IL'], ['hebrew']], [/[\u0600-\u06FF]/u, [], ['arabic', 'persian']], [/[\u0900-\u097F]/u, ['IN', 'NP'], ['hindi']], [/[\u4E00-\u9FFF]/u, ['CN', 'TW', 'HK'], ['chinese']]];
    const lid = new Map(LANGV.map((l, i) => [l, i]));
    const nonLatinTerms = Object.keys(LEX).filter(t => /[^\u0000-\u024F]/u.test(t)).sort((a, b) => b.length - a.length);
    const isLatin = t => !/[^\u0000-\u024F\s]/u.test(t);

    function pickFacet(term) {
        const fs = LEX[term];
        if (!fs) return null;
        const by = k => fs.find(f => f[0] === k);
        if (TAGPRIO.has(term) && by('t')) return by('t');
        return by('d') || by('c') || by('l') || by('t');
    }

// ---------- ISO codes as facets: country alpha-2 (in the data), language 639-1, and 639-2/3 (uppercase only) ----------
// a code that is both (es, de, it, pt...) means country OR language: ES = Spain + Spanish-language stations anywhere.
    const CODE_COMMON = new Set(['in', 'is', 'it', 'no', 'am', 'be', 'to', 'my', 'me', 'or', 'an', 'so', 'as', 'at', 'by', 'do', 'go', 'he', 'hi', 'if', 'of', 'on', 'up', 'us', 'we',
        'ok', 'oh', 'id', 'mi', 'ma', 'mo', 'na', 'ne', 'pa', 'pe', 're', 'si', 'te', 'ya', 'yo', 'la', 'le', 'lo', 'el', 'en', 'de', 'da', 'di', 'du', 'et', 'il', 'ja', 'se', 'tu', 'un', 'om', 'fm', 'tv', 'ai', 'dj']);
    const LANG3 = {
        eng: 'english',
        spa: 'spanish',
        deu: 'german',
        ger: 'german',
        fra: 'french',
        fre: 'french',
        rus: 'russian',
        por: 'portuguese',
        zho: 'chinese',
        chi: 'chinese',
        cmn: 'chinese',
        yue: 'chinese',
        ita: 'italian',
        ell: 'greek',
        gre: 'greek',
        nld: 'dutch',
        dut: 'dutch',
        pol: 'polish',
        ron: 'romanian',
        rum: 'romanian',
        ara: 'arabic',
        hin: 'hindi',
        srp: 'serbian',
        tur: 'turkish',
        hun: 'hungarian',
        ukr: 'ukrainian',
        hrv: 'croatian',
        tam: 'tamil',
        ces: 'czech',
        cze: 'czech',
        ind: 'indonesian',
        nep: 'nepali',
        bul: 'bulgarian',
        swe: 'swedish',
        cat: 'catalan',
        jpn: 'japanese',
        slk: 'slovak',
        slo: 'slovak',
        fil: 'filipino',
        tgl: 'filipino',
        sqi: 'albanian',
        alb: 'albanian',
        lav: 'latvian',
        bos: 'bosnian',
        slv: 'slovenian',
        dan: 'danish',
        fin: 'finnish',
        mal: 'malayalam',
        nor: 'norwegian',
        nob: 'norwegian',
        heb: 'hebrew',
        pan: 'punjabi',
        est: 'estonian',
        tha: 'thai',
        urd: 'urdu',
        lit: 'lithuanian',
        kor: 'korean',
        fas: 'persian',
        per: 'persian',
        msa: 'malay',
        may: 'malay',
        vie: 'vietnamese',
        ben: 'bengali',
        mkd: 'macedonian',
        afr: 'afrikaans',
        sin: 'sinhala',
        aze: 'azerbaijani',
        swa: 'swahili',
        kur: 'kurdish',
        kaz: 'kazakh',
        hye: 'armenian',
        arm: 'armenian',
        eus: 'basque',
        baq: 'basque',
        bel: 'belarusian',
        glg: 'galician',
        isl: 'icelandic',
        ice: 'icelandic',
        gle: 'irish',
        kat: 'georgian',
        geo: 'georgian',
        mon: 'mongolian',
        tel: 'telugu',
        kan: 'kannada',
        amh: 'amharic',
        yor: 'yoruba',
        hau: 'hausa',
        khm: 'khmer',
        uzb: 'uzbek'
    };
    const CC_ALIAS = {uk: 'GB'};   // common usage; 'uk' is not ISO 3166 (Ukrainian is reached by 'ukr' / 'ukrainian')
    let CODES = null;

    function codeFacet(raw, tok, allUpper) {
        if (!/^[a-z]{2,3}$/.test(tok)) return null;
        const up = raw === raw.toUpperCase() && raw !== raw.toLowerCase();
        if (tok.length === 3 && !up) return null;                                   // 3-letter codes only when typed as a code
        if (!up && (CODE_COMMON.has(tok) || STOP.has(tok))) return null;           // ordinary words stay words
        if (up && allUpper && CODE_COMMON.has(tok)) return null;                   // "NEWS IN THE UK": all caps, so not clearly a code
        if (!CODES) {
            CODES = {cc: new Set(), lang: new Map()};
            for (let i = 0; i < N; i++) if (/^[A-Z]{2}$/.test(cc[i] || '')) CODES.cc.add(cc[i]);
            for (const [g, c] of Object.entries(LCODE)) if (/^[a-z]{2}$/.test(c) && LGROUP.has(g)) CODES.lang.set(c, g);
            for (const [c, g] of Object.entries(LANG3)) if (LGROUP.has(g)) CODES.lang.set(c, g);
        }
        const C = tok.length === 2 ? (CC_ALIAS[tok] || tok.toUpperCase()) : null, hasC = C && CODES.cc.has(C);
        const g = tok === 'uk' ? null : CODES.lang.get(tok), ids = g ? LGROUP.get(g) : null;
        if (!hasC && !ids) return null;
        // dual codes default to the LANGUAGE (language learners): Spanish-tagged stations anywhere, plus stations in Spain
        // with no language tag at a lower rank; Catalan/Basque-tagged stations in Spain are not included. Tap -> country.
        const dual = !!(hasC && ids), mode = dual ? (NARROW[tok] || 'lang') : hasC ? 'cc' : 'lang';
        const L = g ? cap(g) : '', K = hasC ? ccName(C) : '';
        const label = mode === 'lang' ? (dual ? `${L} (any country)` : `language: ${L} (any country)`) : `country: ${K}${dual ? '' : ' (any language)'}`;
        return {
            cc: hasC && (mode === 'cc' || dual) ? [C] : [],
            langs: mode === 'lang' && ids ? ids : [],
            ccUntagged: dual && mode === 'lang',
            label,
            dual,
            mode
        };
    }

    const NARROW = {};   // per dual code: 'lang' (default) | 'cc' - tap the chip to switch
    function parseQuery(text) {
        const toks = fold(text).split(/[\s,]+/).filter(Boolean),
            out = {groups: [], tags: [], words: [], boost: null, labels: []};
        const raws = text.normalize('NFKC').split(/[\s,]+/).filter(Boolean), aligned = raws.length === toks.length;
        const allUpper = text === text.toUpperCase() && /\p{L}{3}/u.test(text);
        const take = (f, label) => {
            if (f[0] === 't') {
                for (const t of f[1]) if (!out.tags.includes(t)) out.tags.push(t);
                out.labels.push(['format/genre', label + ' → ' + f[1].map(t => TAGS[t]).join(', ')]);
            } else if (f[0] === 'c') {
                out.groups.push({cc: new Set(f[1]), langs: new Set()});
                out.labels.push(['country', label + ' → ' + f[1].map(c => CNAME[c] || c).join(', ')]);
            } else if (f[0] === 'l') {
                out.groups.push({cc: new Set(), langs: new Set(f[1])});
                out.labels.push(['language', label + ' → ' + f[1].map(l => LANGV[l]).join(', ')]);
            } else if (f[0] === 'd') {
                out.groups.push({cc: new Set(f[1]), langs: new Set(f[2])});
                out.labels.push(['country or language', label + ' → ' + [...f[1].map(c => CNAME[c] || c), ...f[2].map(l => LANGV[l])].join(' / ')]);
            }
        };
        for (let i = 0; i < toks.length;) {
            let used = 0;
            const cf = aligned && !(toks.length > i + 1 && pickFacet(toks[i] + ' ' + toks[i + 1])) ? codeFacet(raws[i], toks[i], allUpper) : null;
            if (cf) {
                const t = pickFacet(toks[i]), up = raws[i] === raws[i].toUpperCase();
                if (!(t && t[0] === 't' && !up)) {   // a lowercase token that is also a genre/format word stays the word
                    out.groups.push({cc: new Set(cf.cc), langs: new Set(cf.langs), ccUntagged: cf.ccUntagged});
                    out.labels.push([cf.mode === 'cc' ? 'country' : 'language', raws[i] + ' → ' + cf.label + (cf.dual ? ' ⇄' : ''), cf.dual ? toks[i] : null]);
                    i++;
                    continue;
                }
            }
            for (let n = Math.min(3, toks.length - i); n >= 1 && !used; n--) {
                const ph = toks.slice(i, i + n).join(' ');
                let f = pickFacet(ph);
                if (!f && n === 1 && ph.length > 3 && ph.endsWith('s')) f = pickFacet(ph.slice(0, -1));
                if (f) {
                    take(f, ph);
                    used = n;
                }
            }
            if (!used) {
                const tok = toks[i];
                if (!isLatin(tok)) {   // scripts without spaces (Thai, CJK): find lexicon terms inside the token
                    let rest = tok, hit = false;
                    for (const t of nonLatinTerms) if (t.length >= 2 && rest.includes(t)) {
                        const f = pickFacet(t);
                        if (f) {
                            take(f, t);
                            hit = true;
                            rest = rest.split(t).join(' ');
                        }
                    }
                    rest = rest.trim();
                    if (rest && !STOP.has(rest) && !hit) out.words.push(rest);
                } else if (!STOP.has(tok)) out.words.push(tok);
                used = 1;
            }
            i += used;
        }
        if (!out.groups.length) for (const [re, ccs, ls] of SCRIPT) if (re.test(text)) {
            out.boost = {cc: new Set(ccs), langs: new Set(ls.map(l => lid.get(l)).filter(x => x !== undefined))};
            out.labels.push(['script boost', ccs.join('/') || ls.join('/')]);
            break;
        }
        return out;
    }

    const inGroup = (g, i) => g.ccUntagged ? ((LI[i] && LI[i].some(l => g.langs.has(l))) || (g.cc.has(cc[i]) && !(LI[i] || []).length))
        : g.cc.has(cc[i]) || (LI[i] && LI[i].some(l => g.langs.has(l)));
    const langTagged = (pq, i) => pq.groups.some(g => g.ccUntagged) ? (pq.groups.every(g => !g.ccUntagged || (LI[i] && LI[i].some(l => g.langs.has(l)))) ? 1 : 0) : 1;
    const termRe = new Map();

    function nameHit(i, tags) {   // English or native-script keyword for the tag inside the station name
        const n = fnames[i];
        for (const t of tags) for (const term of (TAGTERMS[t] || [fold(TAGS[t])])) {
            if (isLatin(term)) {
                if (term.length <= 4) {
                    let re = termRe.get(term);
                    if (!re) termRe.set(term, re = new RegExp('(^|[^\\p{L}])' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'u'));
                    if (re.test(n)) return term;
                } else if (n.includes(term)) return term;
            } else if (n.includes(term)) return term;
        }
        return null;
    }

// ---------- talk purity: format tags (talk/news/sport/religious...) vs music-genre tags, plus name keywords ----------
    const FMT = {
        talk: ['talk', 'local talk', 'conservative talk', 'politics', 'education', 'educational', 'culture', 'literature', 'storytelling', 'old time radio', 'otr',
            'mystery', 'humor', 'economics', 'technology', 'lifestyle', 'weather', 'traffic', 'traffic radio broadcast', 'science', 'business', 'health', 'interview', 'debate'],
        news: ['news', 'news talk', 'information'],
        sport: ['sports', 'sport', 'football'],
        rel: ['religious', 'islamic', 'baptist', 'catholic', 'bible', 'sermons', 'preaching', 'quran']
    };
// neither talk nor music (station type / tech / place words)
    const NEUTRAL = new Set(['community', 'public radio', 'college', 'university', 'full service', 'local', 'livestream', 'dab', '128kbit', 'multicultural', 'indigenous',
        'grupo acir', 'acir online', 'christian', 'kids', 'children', 'student', 'regional', 'national', 'public', 'internet radio', 'webradio', 'non-commercial', 'ciudad mexico', 'geheimezender']);
    const NAME_TALK = /(^|[^\p{L}])(talk|news|noticias|nachrichten|notizie|nieuws|info|infos|parole|parlée?|radio nacional|radio national|abc rn|npr|bbc radio [45]|world service|эхо|вести|новости|радио россии|deportes|sport|sports|cbn|ici première|inforadio|deutschlandfunk|radio 4|radio 5 live)($|[^\p{L}])/u;
    const NAME_TALK_CJK = /谈话|談話|新闻|新聞|资讯|資訊|广播电台|廣播電台|广播|廣播|之声|之聲|财经|財經|交通台|ニュース|뉴스|시사|ข่าว|สนทนา/u;
    const NAME_MUSIC_CJK = /音乐|音樂|流行|金曲|摇滚|搖滾|爵士|ミュージック|음악|เพลง/u;
    const NAME_MUSIC = /(^|[^\p{L}])(music|musica|música|musique|musik|музыка|hits?|rock|pop|jazz|dance|oldies|gold|classics?|lounge|chill|mix|disco|country|metal|reggaeton|salsa|cumbia|schlager|techno|house|love songs)($|[^\p{L}])/u;
    let CLS = null;

    function cls() {   // per station: f = format evidence, m = music evidence, bits 1 talk, 2 news, 4 sport, 8 religious
        if (CLS) return CLS;
        const kind = new Int8Array(T).fill(-1), bit = new Uint8Array(T);   // -1 music, 0 neutral, 1 format
        const ti = new Map(TAGS.map((t, k) => [t, k]));
        for (let t = 0; t < T; t++) if (NEUTRAL.has(TAGS[t])) kind[t] = 0;
        [['talk', 1], ['news', 2], ['sport', 4], ['rel', 8]].forEach(([k, b]) => FMT[k].forEach(n => {
            const t = ti.get(n);
            if (t !== undefined) {
                kind[t] = 1;
                bit[t] |= b;
            }
        }));
        const f = new Uint8Array(N), m = new Uint8Array(N), bits = new Uint8Array(N);
        const tid = n => ti.get(n),
            kw = {1: [tid('talk')], 2: [tid('news')], 4: [tid('sports')], 8: [tid('religious'), tid('islamic')]};
        for (let i = 0; i < N; i++) {
            for (const t of stationTags(i)) {
                if (kind[t] > 0) {
                    f[i]++;
                    bits[i] |= bit[t];
                } else if (kind[t] < 0) m[i]++;
            }
            const n = fnames[i];
            for (const b of [1, 2, 4, 8]) if (kw[b][0] !== undefined && nameHit(i, kw[b].filter(x => x !== undefined))) {
                bits[i] |= b;
                f[i]++;
            }
            if (NAME_TALK.test(n)) {
                f[i]++;
                if (!bits[i]) bits[i] |= /news|noticias|nachrichten|notizie|nieuws|info|новости|вести/u.test(n) ? 2 : /sport|deportes/u.test(n) ? 4 : 1;
            }
            if (NAME_MUSIC.test(n)) m[i]++;
            if (!isLatin(n) || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/u.test(n)) {
                const mt = n.match(NAME_TALK_CJK);
                if (mt) {
                    f[i]++;
                    if (!bits[i]) bits[i] |= /新闻|新聞|资讯|資訊|ニュース|뉴스|ข่าว/u.test(mt[0]) ? 2 : 1;
                }
                if (NAME_MUSIC_CJK.test(n)) m[i]++;
            }
        }
        return CLS = {f, m, bits, kind, bit};
    }

    const purity = i => {
        const c = cls();
        return c.f[i] ? c.f[i] / (c.f[i] + c.m[i]) : 0;
    };
    const isPure = i => {
        const c = cls();
        return c.f[i] > 0 && c.m[i] === 0;
    };
// quick filter chips (persisted): '' | talk | news | sport | music
    let QF = '';
    try {
        QF = localStorage.getItem('radiomap.qf') || '';
    } catch {
    }
    let CV = false;   // 'Clean voice' chip (restored after the sound profiles are loaded, see cleanInit)
    let EZ = false;
    try {
        EZ = localStorage.getItem('radiomap.ez') === '1';
    } catch {
    }   // Easy speech chip
// country / language filters (multi-select, persisted). Language picker merges aliases into one option.
    const LANG_ALIAS = {
        deutch: 'german',
        gernan: 'german',
        rus: 'russian',
        ar: 'arabic',
        tr: 'turkish',
        turkisch: 'turkish',
        franch: 'french',
        spain: 'spanish',
        castilian: 'spanish',
        nederland: 'dutch',
        flammish: 'dutch',
        galego: 'galician',
        euskera: 'basque',
        kurdi: 'kurdish',
        'kurdish.': 'kurdish',
        kiswahili: 'swahili',
        cesky: 'czech',
        slovenski: 'slovenian',
        shqip: 'albanian',
        bangla: 'bengali',
        montenegro: 'montenegrin',
        estonia: 'estonian',
        croatia: 'croatian',
        mandarin: 'chinese',
        cantonese: 'chinese',
        zh: 'chinese',
        moldovian: 'romanian'
    };
    const NOT_LANG = new Set(['willemstad', 'sint maarten', 'asuncion', 'global', 'multiculti', 'indian']);
    const LCODE = {
        english: 'en',
        spanish: 'es',
        german: 'de',
        french: 'fr',
        russian: 'ru',
        portuguese: 'pt',
        chinese: 'zh',
        italian: 'it',
        greek: 'el',
        dutch: 'nl',
        polish: 'pl',
        romanian: 'ro',
        arabic: 'ar',
        hindi: 'hi',
        serbian: 'sr',
        turkish: 'tr',
        hungarian: 'hu',
        ukrainian: 'uk',
        croatian: 'hr',
        tamil: 'ta',
        czech: 'cs',
        indonesian: 'id',
        nepali: 'ne',
        bulgarian: 'bg',
        swedish: 'sv',
        catalan: 'ca',
        japanese: 'ja',
        slovak: 'sk',
        filipino: 'fil',
        albanian: 'sq',
        latvian: 'lv',
        bosnian: 'bs',
        slovenian: 'sl',
        danish: 'da',
        finnish: 'fi',
        malayalam: 'ml',
        norwegian: 'no',
        akan: 'ak',
        hebrew: 'he',
        punjabi: 'pa',
        estonian: 'et',
        thai: 'th',
        urdu: 'ur',
        lithuanian: 'lt',
        korean: 'ko',
        luganda: 'lg',
        chichewa: 'ny',
        macedonian: 'mk',
        afrikaans: 'af',
        sinhala: 'si',
        persian: 'fa',
        azerbaijani: 'az',
        swahili: 'sw',
        malay: 'ms',
        kurdish: 'ku',
        kazakh: 'kk',
        'haitian creole': 'ht',
        kannada: 'kn',
        armenian: 'hy',
        basque: 'eu',
        belarusian: 'be',
        amharic: 'am',
        galician: 'gl',
        mongolian: 'mn',
        montenegrin: 'cnr',
        bengali: 'bn',
        icelandic: 'is',
        dari: 'fa-AF',
        latin: 'la',
        telugu: 'te',
        irish: 'ga',
        pashto: 'ps',
        yoruba: 'yo',
        georgian: 'ka',
        faroese: 'fo',
        khmer: 'km',
        bambara: 'bm',
        javanese: 'jv',
        quechua: 'qu',
        uzbek: 'uz',
        maori: 'mi',
        luxembourgish: 'lb',
        hausa: 'ha',
        tatar: 'tt',
        uyghur: 'ug',
        yiddish: 'yi',
        vietnamese: 'vi',
        malagasy: 'mg',
        bashkir: 'ba',
        gaelic: 'gd',
        occitan: 'oc',
        samoan: 'sm',
        fijian: 'fj',
        sepedi: 'nso'
    };
    const LGROUP = new Map();   // canonical english name -> [language ids]
    LANGV.forEach((l, k) => {
        if (NOT_LANG.has(l)) return;
        const g = LANG_ALIAS[l] || l;
        if (!LGROUP.has(g)) LGROUP.set(g, []);
        LGROUP.get(g).push(k);
    });
    const cap = w => w.replace(/(^|[\s-])\p{L}/gu, x => x.toUpperCase());

    function langLabel(g) {
        const c = LCODE[g];
        let nat = '';
        try {
            if (c) nat = new Intl.DisplayNames([c], {type: 'language'}).of(c);
        } catch {
        }
        const en = cap(g);
        return nat && fold(nat) !== fold(en) ? `${nat} · ${en}` : en;
    }

    const flag = c => c && /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65)) : '🏳';
    let FIL = {cc: [], lang: []};
    try {
        const j = JSON.parse(localStorage.getItem('radiomap.fil') || 'null');
        if (j && Array.isArray(j.cc) && Array.isArray(j.lang)) FIL = j;
    } catch {
    }
    const GL_L = new Set(LANGV.map((l, k) => /^(russian|ru|русский|korean|ko|한국어|chinese|zh|zho|cmn|chi|mandarin|spanish|es|spa|español|espanol|castellano)$/i.test(l) ? k : -1).filter(k => k >= 0));
    const isGlossLang = i => i >= 0 && (LI[i] || []).some(l => GL_L.has(l));
    const isTalkSt = i => {
        const c = cls();
        return c.f[i] > 0 && c.m[i] === 0;
    };
    let FM = null;   // Uint8Array mask of stations passing every active filter (null = no filter)
    function rebuildMask() {
        if (!QF && !CV && !EZ && !FIL.cc.length && !FIL.lang.length) {
            FM = null;
            if (typeof rebuildPM === 'function') rebuildPM();
            return;
        }
        const ccs = new Set(FIL.cc), ls = new Set(FIL.lang.flatMap(g => LGROUP.get(g) || []));
        FM = new Uint8Array(N);
        for (let i = 0; i < N; i++) FM[i] = (!ccs.size || ccs.has(cc[i])) && (!ls.size || (LI[i] || []).some(l => ls.has(l))) && passFmt(i) && (!CV || cleanOK(i)) && (!EZ || (isTalkSt(i) && isGlossLang(i))) ? 1 : 0;
        if (typeof rebuildPM === 'function') rebuildPM();
    }

// search context: country/language facets and format words typed in the search box ('talk ES') keep applying to
// everything derived from those results (Start mix, similar stations, neighbour lines, map dimming) until cleared.
    let CTX = null, PM = null;   // PM = combined mask: user filters AND search context (null = nothing active)
    function setCtx(pq, text) {
        const C = cls();
        let qb = 0;
        for (const t of (pq ? pq.tags : [])) if (C.kind[t] > 0) qb |= C.bit[t] & 1 ? 3 : C.bit[t];
        CTX = pq && (pq.groups.length || qb) ? {groups: pq.groups, qb, text} : null;
        rebuildPM();
    }

    function rebuildPM() {
        if (!CTX) {
            PM = FM;
            return;
        }
        const C = cls();
        PM = new Uint8Array(N);
        for (let i = 0; i < N; i++) PM[i] = (!FM || FM[i]) && CTX.groups.every(g => inGroup(g, i)) && (!CTX.qb || (C.bits[i] & CTX.qb)) ? 1 : 0;
    }

    function passFilters(i) {
        return !PM || i >= N || PM[i] === 1;
    }   // custom streams (index >= N) are never filtered out
    const passQF = passFilters;   // one predicate everywhere
    const filtersActive = () => !!PM;

    function passFmt(i) {
        if (!QF) return true;
        const c = cls();
        if (QF === 'music') return c.m[i] > 0;
        if (c.m[i] > 0 || !c.f[i]) return false;   // talk filters: no music evidence at all
        return QF === 'talk' ? true : QF === 'news' ? !!(c.bits[i] & 2) : QF === 'sport' ? !!(c.bits[i] & 4) : true;
    }

    const FORMAT_Q = new Set();
    rebuildMask();   // tag ids that make a query a "format" (talk-family) query
    function facetSearch(pq, limit = 50) {
        const t0 = performance.now();
        let S = [];
        for (let i = 0; i < N; i++) {
            if (!pq.groups.every(g => inGroup(g, i))) continue;
            if (!pq.words.every(w => fnames[i].includes(w))) continue;
            if (FM && !FM[i]) continue;   // a new search applies the user's filters (picker + chips); its own facets come from pq
            S.push(i);
        }
        const total = S.length;
        let res;
        if (pq.tags.length) {
            const q = tagQuery(pq.tags), qn = Math.hypot(...q) || 1, qm = sparseVec(pq.tags);
            const db = new Int8Array(bin.buffer, bin.byteOffset + vecOff, N * DIM),
                inv = new DataView(bin.buffer, bin.byteOffset + invOff, N * 4);
            res = [];
            for (const i of S) {
                let ex = exactCos(qm, i);
                if (pq.tags.length > 1) {
                    const st = new Set(stationTags(i));
                    ex *= 0.5 + 0.5 * pq.tags.filter(t => st.has(t)).length / pq.tags.length;
                }
                let svd = 0;
                if (i < NV) {
                    let d = 0;
                    for (let j = 0, b = i * DIM; j < DIM; j++) d += db[b + j] * q[j];
                    svd = d * inv.getFloat32(i * 4, true) / qn;
                }
                const nh = nameHit(i, pq.tags);
                let sc_ = 0.6 * ex + 0.4 * Math.max(0, svd) + (nh ? 0.4 : 0);
                const C = cls(), fq = pq.tags.some(t => C.kind[t] > 0), pur = fq ? purity(i) : 0,
                    pure = fq && isPure(i) ? 1 : 0;
                if (fq) {
                    let qb = 0;
                    for (const t of pq.tags) qb |= C.bit[t] & 1 ? 3 : C.bit[t];   // a talk query accepts news-talk too
                    if (!nh && (C.bits[i] & qb)) sc_ += 0.35;   // format evidence from the name (e.g. 新闻, Эхо, Radio Nacional) or related format tags
                    sc_ *= 0.4 + 0.6 * pur;
                }   // talk-family query: combination stations sink by their share of music tags
                if (pq.groups.some(g => !g.ccUntagged && g.cc.has(cc[i]))) sc_ += 0.05;    // country match ranks a little above language-only match
                const bo = pq.boost && inGroup(pq.boost, i) ? 1 : 0;        // native-script query: that script's countries/languages first
                if (sc_ >= (fq ? 0.15 : 0.3)) res.push({
                    i,
                    s: sc_,
                    bo,
                    pure,
                    lt: langTagged(pq, i),
                    why: (fq ? (pure ? 'pure ' : Math.round(pur * 100) + '% talk · ') : '') + (nh && ex < 0.2 ? 'name: ' + nh : (ex >= 0.2 ? 'tag' : 'similar'))
                });
            }
            res.sort((a, b) => b.bo - a.bo || b.lt - a.lt || (b.pure || 0) - (a.pure || 0) || b.s - a.s || POP[b.i] - POP[a.i] || a.i - b.i);
            const strong = res.length;
            if (strong < 10 && pq.groups.length) {   // thin evidence: fill with the most popular stations in the country/language filter, labelled
                const have = new Set(res.map(h => h.i));
                S.filter(i => !have.has(i)).sort((a, b) => clicks[b] - clicks[a]).slice(0, 20 - strong).forEach(i => res.push({
                    i,
                    s: 0,
                    why: 'filter only'
                }));
            }
            res.strong = strong;
        } else {
            res = S.map(i => ({i, s: 1, why: pq.boost && inGroup(pq.boost, i) ? 'script' : ''}));
            res.sort((a, b) => (pq.boost ? (inGroup(pq.boost, b.i) - inGroup(pq.boost, a.i)) : 0) || clicks[b.i] - clicks[a.i] || a.i - b.i);
        }
        lastMs = performance.now() - t0;
        status();
        return {total, matched: res.strong ?? res.length, hits: res.slice(0, limit)};
    }

    let lastFacetText = '';

    function runFacet(text) {
        lastFacetText = text;
        const pq = parseQuery(text);
        if (!pq.groups.length && !pq.words.length && pq.tags.length && !pq.boost && !pq.tags.some(t => cls().kind[t] > 0)) {
            selectTags(pq.tags);
            return;
        }
        lastView = () => runFacet(text);
        setCtx(pq, text);
        drawQF();
        const r = facetSearch(pq, 1e9);
        sel = -1;
        tagSel = [];
        hits = r.hits;
        hitSet = new Set(hits.map(h => h.i));
        $$('#title').innerHTML = ICO_SEARCH + ' ' + esc(text);
        $$('#meta').textContent = tr('results', {n: r.matched});
        $$('#chips').innerHTML = pq.labels.map(([k, v, code]) => `<span class="chip${code ? ' tap' : ''}"${code ? ` data-code="${esc(code)}" title="tap: language only / country only / both"` : ''}><b>${esc(k)}</b> ${esc(v)}</span>`).join('') + pq.words.map(w => `<span class="chip"><b>${esc(tr('search'))}</b> ${esc(w)}</span>`).join('');
        $$('#btns').innerHTML = hits.length ? `<button class="play" id="bplay">▶ ${esc(tr('play_top_match'))}</button>` : '';
        if (hits.length) $('#bplay').onclick = () => playFromList(hits[0].i);
        const all = hits;
        hits = all.slice(0, 200);
        hitSet = new Set(hits.map(h => h.i));
        $$('#tabs').innerHTML = '';
        tabState = null;
        pagedList(esc(tr('results', {n: all.length})), all, h => rowHTML(h.i, `<span class="pill">${h.why ? esc(h.why) : ''}${onmap(h.i) ? '' : ' · ' + esc(tr('off_map'))}</span>`));
        const first = hits.find(h => onmap(h.i));
        if (first) centerOn(first.i, Math.max(sc, 1500));
        draw();
    }

// ---------- on-device listening stats (IndexedDB, falls back to localStorage; never leaves the phone) ----------
// Portable format (docs/TASTE.md): { v:1, stations: { <radio-browser stationuuid>: { s: listen seconds, n: plays, k: skips(<10 s), t: last played unix s, h: 0|1 heart } } }
    const STORE_KEY = 'radiomap.stats.v1';
    let statsDbP = null;
    function openStatsDB(force) {
        if (force) statsDbP = null;
        if (statsDbP) return statsDbP;
        statsDbP = new Promise(res => {
            let req;
            try {
                req = indexedDB.open('radiomap', 1);
            } catch {
                statsDbP = null;
                return res(null);
            }
            req.onupgradeneeded = () => {
                if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv');
            };
            req.onsuccess = () => {
                const db = req.result;
                db.onclose = () => { statsDbP = null; };
                db.onversionchange = () => { try { db.close(); } catch {} statsDbP = null; };
                res(db);
            };
            req.onerror = () => { statsDbP = null; res(null); };
        });
        return statsDbP;
    }

    async function putStatsNow() {
        for (let attempt = 0; attempt < 2; attempt++) {
            const db = await openStatsDB(attempt > 0);
            if (!db) break;
            try {
                await new Promise(res => {
                    const tx = db.transaction('kv', 'readwrite');
                    tx.objectStore('kv').put(stats, STORE_KEY);
                    tx.oncomplete = res;
                    tx.onerror = res;
                    tx.onabort = res;
                });
                return;
            } catch {
                statsDbP = null;
            }
        }
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify(stats));
        } catch {
        }
    }

    async function loadStats() {
        let loaded = false;
        for (let attempt = 0; attempt < 2 && !loaded; attempt++) {
            const db = await openStatsDB(attempt > 0);
            if (!db) break;
            try {
                await new Promise(r => {
                    const g = db.transaction('kv').objectStore('kv').get(STORE_KEY);
                    g.onsuccess = () => {
                        if (g.result) stats = g.result;
                        loaded = true;
                        r();
                    };
                    g.onerror = r;
                });
            } catch {
                statsDbP = null;
            }
        }
        if (!loaded) try {
            const j = localStorage.getItem(STORE_KEY);
            if (j) stats = JSON.parse(j);
        } catch {
        }
        if (!stats.stations) stats = {v: 1, stations: {}};
    }

    let saveT = 0;

    function saveStats() {
        clearTimeout(saveT);
        saveT = setTimeout(() => { putStatsNow().catch(() => {}); }, 300);
    }

    const uidx = new Map(UUID.map((u, i) => [u, i]));

    function listened() {
        const out = [];
        for (const [u, r] of Object.entries(stats.stations)) {
            const i = uidx.get(u);
            if (i !== undefined && (r.s > 0 || r.h)) out.push([i, r]);
        }
        return out;
    }

    const rec = i => stats.stations[UUID[i]] || (stats.stations[UUID[i]] = {s: 0, n: 0, k: 0, t: 0, h: 0});

// ---------- custom streams: an http(s) address typed or pasted in the search box plays directly (no search) ----------
// Stream URL, .m3u/.pls/.m3u8 playlist, or a web page that links to a stream. It becomes an ad-hoc station with an index past the
// catalogue (>= N): same player, same queue, same error/auto-skip rules, and a history record (record.c = {u, n}) so it can be liked and replayed.
    const CUST = new Map();   // index -> { u: address as typed, res: resolved stream address (this session only) }
    const isUrlQuery = t => /^https?:\/\/[^\s]+$/i.test((t || '').trim());
    const hostOf = u => {
        try {
            return new URL(u).host;
        } catch {
            return u;
        }
    };

    function registerCustom(uuid, c) {
        let i = uidx.get(uuid);
        if (i !== undefined) return i;
        i = names.length;
        names.push(c.n);
        urls.push(c.u);
        UUID.push(uuid);
        fnames.push(fold(c.n));
        uidx.set(uuid, i);
        CUST.set(i, {u: c.u});
        return i;
    }

    function registerCustoms() {
        for (const [u, r] of Object.entries(stats.stations)) if (r && r.c && r.c.u && !uidx.has(u)) registerCustom(u, r.c);
    }

    function renameCustom(i, nm) {
        const name = 'Custom stream · ' + nm;
        names[i] = name;
        fnames[i] = fold(name);
        const r = stats.stations[UUID[i]];
        if (r && r.c) {
            r.c.n = name;
            saveStats();
        }
        if (coreRef && coreRef.state.id === i) drawPlayer(coreRef.state);
    }

// follow playlists and pages to a playable stream address. Anything that cannot be read (CORS, timeout, odd format) is played as typed and the
// normal player error rules decide what happens.
    async function resolveStream(u0, depth = 0) {
        const out = {url: u0, name: ''}, path = u0.split(/[?#]/)[0].toLowerCase();
        if (depth > 2 || /\.(m3u8|mp3|aac|aacp|ogg|oga|opus|flac|wav|m4a|webm)$/.test(path)) return out;
        const ac = new AbortController(), to = setTimeout(() => ac.abort(), 4000);
        try {
            const r = await fetch(u0, {signal: ac.signal, cache: 'no-store', credentials: 'omit'});
            const ct = (r.headers.get('content-type') || '').toLowerCase();
            const list = /mpegurl|scpls|x-pls|xspf|\/pls/.test(ct) || /\.(m3u|pls|asx|xspf)$/.test(path);
            if (!r.ok || (!list && (/^(audio|video)\//.test(ct) || /ogg|octet-stream/.test(ct)))) {
                ac.abort();
                return out;
            }   // a stream itself: headers were enough
            const txt = (await r.text()).slice(0, 300000);
            let first = '', name = '';
            if (/<(html|!doctype)/i.test(txt.slice(0, 2000)) || /html/.test(ct)) {
                const t = txt.replace(/\\\//g, '/');
                name = ((t.match(/<title[^>]*>([^<]{1,80})/i) || [])[1] || '').trim();
                const m = t.match(/<(?:audio|source)\b[^>]*?\bsrc\s*=\s*["']([^"'<>\s]+)["']/i) || t.match(/(?:src|href|data-src|data-url|data-stream|content|file|stream|url)\s*[=:]\s*["']([^"'<>\s]+\.(?:mp3|aac|aacp|ogg|opus|m3u8|pls|m3u)(?:\?[^"'<>\s]*)?)["']/i) || t.match(/(https?:\/\/[^\s"'<>\\]+\.(?:mp3|aac|aacp|ogg|opus|m3u8|pls|m3u)(?:\?[^\s"'<>\\]*)?)/i);
                first = m ? m[1] : '';
            } else if (/^\s*\[playlist\]/im.test(txt) || /\.pls$/.test(path)) {
                first = (txt.match(/^File\d*=(.+)$/im) || [])[1] || '';
                name = ((txt.match(/^Title\d*=(.+)$/im) || [])[1] || '').trim();
            } else if (/<(asx|playlist)\b/i.test(txt)) first = (txt.match(/<location>\s*([^<\s]+)/i) || txt.match(/href\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
            else {
                const lines = txt.split(/\r?\n/).map(x => x.trim());
                first = lines.find(x => x && x[0] !== '#') || '';
                const ex = lines.find(x => /^#EXTINF/i.test(x));
                if (ex && ex.includes(',')) name = ex.slice(ex.indexOf(',') + 1).trim();
            }
            first = first.trim();
            if (!first) return out;
            const abs = new URL(first, u0).href, inner = await resolveStream(abs, depth + 1);
            return {url: inner.url, name: (name || inner.name || '').slice(0, 60)};
        } catch {
            return out;
        } finally {
            clearTimeout(to);
        }
    }

    function customView(i) {
        lastView = null;
        sel = -1;
        tagSel = [];
        hits = [];
        hitSet = new Set();
        $$('#tabs').innerHTML = '';
        tabState = null;
        $$('#title').textContent = '🔗 ' + tr('custom_stream');
        $$('#meta').textContent = (CUST.get(i) || {}).u + ' · ' + tr('custom_stream_meta');
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        $$('#list').innerHTML = rowHTML(i, '', null, false);
        draw();
    }

    function playCustomUrl(text) {
        const u = text.trim(), uuid = 'custom:' + u, now = Math.floor(Date.now() / 1000);
        const r = stats.stations[uuid] || (stats.stations[uuid] = {s: 0, n: 0, k: 0, t: now, h: 0});
        if (!r.c) r.c = {u, n: 'Custom stream · ' + hostOf(u)};
        r.t = now;
        const i = registerCustom(uuid, r.c);
        const c = CUST.get(i);
        if (c) delete c.res;
        urls[i] = r.c.u;
        saveStats();
        customView(i);
        curSrc = [[i], 'Custom stream'];
        if (coreRef) coreRef.setSource([i], 'Custom stream');
        peekSheet();
        play(i);
        return i;
    }

// taste vector: sum of unit station vectors weighted by ln(1+seconds)*recency (30-day half-life) + heart bonus - skip penalty
    function tasteVector() {
        const f = new Float64Array(DIM), now = Date.now() / 1000;
        let any = false;
        for (const [i, r] of listened().concat(Object.entries(stats.stations).filter(([, r]) => r.k && !r.s).map(([u, r]) => [uidx.get(u), r]).filter(x => x[0] !== undefined))) {
            if (i >= NV) continue;
            const decay = Math.pow(0.5, Math.max(0, now - (r.t || now)) / 86400 / 30);
            const w = Math.log1p(r.s || 0) * decay + 1.5 * (r.h ? 1 : 0) - 0.7 * Math.min(r.k || 0, 3) * decay;
            if (!w) continue;
            any = true;
            const v = stationVec(i);
            let n = 0;
            for (let j = 0; j < DIM; j++) n += v[j] * v[j];
            n = Math.sqrt(n) || 1;
            for (let j = 0; j < DIM; j++) f[j] += w * v[j] / n;
        }
        if (!any) return null;
        let m = 1e-9;
        for (let j = 0; j < DIM; j++) m = Math.max(m, Math.abs(f[j]));
        return Int8Array.from(f, x => Math.round(x / m * 127));
    }

    const ib = (id, label, d) => `<button type="button" class="ib" id="${id}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg></button>`;
    const IB = {
        bexp: ib('bexp', 'Export backup', '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/>'),
        blog: ib('blog', 'Export log', '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M8 7h8M8 12h8M8 17h5"/><rect x="4" y="3" width="16" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>'),
        bimp: ib('bimp', 'Import backup', '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 15V3m0 0L8 7m4-4l4 4M5 21h14"/>'),
        brst: ib('brst', 'Reset', '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 1 0 2.2-5.5M4 4v5h5"/>'),
    };

    function forYou() {
        lastView = forYou;
        if (CTX) {
            setCtx(null);
            drawQF();
        }
        const q = tasteVector();
        sel = -1;
        tagSel = [];
        $$('#title').textContent = '✨ ' + tr('for_you');
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        if (!q) {
            hits = [];
            $$('#meta').textContent = tr('for_you_empty');
            $$('#list').innerHTML = '';
            openSheet();
            draw();
            return;
        }
        const t0 = performance.now(), qn = Math.hypot(...q) || 1;
        const cand = eng(q, CAND, 0xffffffff).filter(h => passQF(h.i));   // same SIMD core as every other query
        lastMs = performance.now() - t0;
        status();
        for (const h of cand) {
            const r = stats.stations[UUID[h.i]];
            h.s = h.s / qn;
            if (r && (r.s || r.k)) {
                h.s *= r.k > 1 && r.s < 30 ? 0.3 : 0.7;
                h.why = r.k > 1 && r.s < 30 ? 'skipped' : 'heard';
            } else h.why = 'new';
        }
        cand.sort((a, b) => b.s - a.s || a.i - b.i);
        hits = cand.slice(0, K);
        hitSet = new Set(hits.map(h => h.i));
        setSource(hits.map(h => h.i), 'For you');
        $$('#meta').textContent = tr('for_you_meta', {n: listened().length});
        $$('#list').innerHTML = `<div class="sub" style="padding:8px 14px 2px">${esc(tr('recommended'))}</div>` + hits.map(h => rowHTML(h.i, `<span class="pill">${h.why} ${Math.round(h.s * 100)}%</span>`)).join('');
        openSheet();
        const f = hits.find(h => onmap(h.i));
        if (f) centerOn(f.i, Math.max(sc, 1500));
        draw();
    }

    const fmtT = s => s >= 3600 ? (s / 3600).toFixed(1) + ' h' : s >= 60 ? Math.round(s / 60) + ' min' : Math.round(s) + ' s';

    function history() {
        lastView = history;
        if (CTX) {
            setCtx(null);
            drawQF();
        }
        sel = -1;
        tagSel = [];
        const L = Object.entries(stats.stations).map(([u, r]) => [uidx.get(u), r, u]).filter(x => x[0] !== undefined).sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
        hits = L.map(([i]) => ({i, s: 1}));
        hitSet = new Set(hits.map(h => h.i));
        setSource(hits.map(h => h.i), 'history');
        const tot = L.reduce((a, x) => a + (x[1].s || 0), 0);
        $$('#title').textContent = '🕘 ' + tr('history');
        $$('#meta').textContent = tr('history_meta', {n: L.length, t: fmtT(tot), h: L.filter(x => x[1].h).length});
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        $$('#list').innerHTML = L.length ? L.map(([i, r]) => rowHTML(i, `<span class="pill">${r.h ? '♥ ' : ''}${fmtT(r.s || 0)} · ${r.n}×${r.k ? ' · ' + r.k + ' skip' : ''}</span>`)).join('') : `<div class="sub" style="padding:14px">${esc(tr('history_empty'))}</div>`;
        openSheet();
        draw();
    }

// ---------- Trending: static trending.json, rebuilt hourly by a GitHub Action from Sentry's listen_s metric ----------
// Shape: { generated, since, windows: { '24h': [{uuid, name, language, country, listen_s, sessions}], '7d': [...] } }, best first.
// A missing, empty or malformed file just shows a friendly note. Rows play like any list; flagged stations keep their ⚠️.
    let TREND = null, trendWin = '24h';
    const TREND_WINS = [['24h', 'last_24h'], ['7d', 'last_7d']];
    const trendHours = s => s >= 360 ? (s / 3600).toFixed(1) + ' h' : Math.max(1, Math.round(s / 60)) + ' min';

    function trendRows(j, win) {   // -> [{i, s, n}] for stations this build knows; tolerant of any junk in the file
        const w = j && typeof j === 'object' && j.windows && Array.isArray(j.windows[win]) ? j.windows[win] : [],
            out = [], seen = new Set();
        for (const r of w) {
            const i = r && typeof r.uuid === 'string' ? uidx.get(r.uuid) : undefined, s = r ? +r.listen_s : 0;
            if (i === undefined || seen.has(i) || !(s > 0)) continue;
            seen.add(i);
            out.push({i, s, n: Math.max(0, Math.round(+r.sessions || 0))});
        }
        return out.sort((a, b) => b.s - a.s).slice(0, 50);
    }

    function setTrending(j) {
        TREND = j && typeof j === 'object' ? j : null;
        if (lastView === trending) trending(true);
    }

    function loadTrending() {
        const u = new URL('trending.json', location.href);
        u.searchParams.set('t', Math.floor(Date.now() / 600000));   // hourly file: a 10-minute cache bucket is plenty
        return fetch(u.href, {cache: 'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null);
    }

    function trending(again) {
        lastView = trending;
        if (CTX) {
            setCtx(null);
            drawQF();
        }
        sel = -1;
        tagSel = [];
        const paint = () => {
            const L = trendRows(TREND, trendWin);
            hits = L.map(x => ({i: x.i, s: 1}));
            hitSet = new Set(hits.map(h => h.i));
            setSource(hits.map(h => h.i), 'trending', true);
            $$('#title').textContent = '🔥 ' + tr('trending');
            $$('#chips').innerHTML = TREND_WINS.map(([k, key]) => `<span class="chip tap${k === trendWin ? ' on' : ''}" data-win="${k}">${esc(tr(key))}</span>`).join('');
            $$('#btns').innerHTML = '';
            const since = TREND && TREND.since ? ' · ' + String(TREND.since).slice(0, 10) : '';
            $$('#meta').textContent = L.length ? tr('trending_meta', {n: L.length}) + since : tr('trending_meta_empty');
            $$('#list').innerHTML = !TREND ? `<div class="sub" style="padding:14px">${esc(tr('trending_unavailable'))}</div>`
                : L.length ? L.map((x, k) => rowHTML(x.i, `<span class="pill">#${k + 1} · ${trendHours(x.s)}</span>`, null, false)).join('')
                    : `<div class="sub" style="padding:14px">${esc(tr('trending_empty'))}</div>`;
            for (const n of $$('#list').querySelectorAll('.row .note')) n.remove();   // rowHTML repeats the pill text as a subtitle note; the pill alone is cleaner
            openSheet();
            draw();
        };
        if (again) {
            paint();
            return;
        }
        if (TREND) paint();   // show the last copy at once, then refresh it (the file changes hourly)
        else {
            $$('#title').textContent = '🔥 ' + tr('trending');
            $$('#chips').innerHTML = '';
            $$('#btns').innerHTML = '';
            $$('#meta').textContent = tr('loading');
            $$('#list').innerHTML = '';
            openSheet();
        }
        loadTrending().then(j => {
            if (j && typeof j === 'object') TREND = j;
            if (lastView === trending && (j || !TREND)) paint();
        });
    }

    $$('#chips').addEventListener('click', e => {
        const c = e.target.closest('.chip[data-win]');
        if (!c || lastView !== trending) return;
        trendWin = c.dataset.win;
        trending(true);
    });
// ---------- backup / restore: one versioned JSON file with all user state (not the model caches) ----------
// Contents: the listening stats (history, likes, sound profiles: stats.stations), every 'radiomap.*' preference in
// localStorage (settings, filters, visualiser mode, gloss on/off, transcript auto-download, sound analysis...) and the
// last transcript. Left out on purpose: speech models and their 'downloaded' flags (radiomap-models IndexedDB,
// radiomap.rugloss.dl.*), the per-stream CORS cache (radiomap.cors.v1: it depends on browser vs app), the diagnostics
// log, and one-off repair state. Old history-only files ({v:1, stations}) still import.
    // Separate song/show history and hearted-songs stores (independent of radio station history & likes).
    // Persisted in localStorage under radiomap.songs.hearted and radiomap.songs.played with the exact same
    // JSON schema as Android SongStore so backups transfer losslessly between web and Android.
    const SONGS_HEARTED_KEY = 'radiomap.songs.hearted', SONGS_PLAYED_KEY = 'radiomap.songs.played', MAX_PLAYED_SONGS = 2000;
    let liveTrackTitle = '', liveTrackStation = -1;

    function loadSongStore(key) {
        try {
            const raw = localStorage.getItem(key);
            if (raw) {
                const j = JSON.parse(raw);
                if (j && Array.isArray(j.items)) return {v: 1, items: j.items};
            }
        } catch {
        }
        return {v: 1, items: []};
    }

    let songsHearted = loadSongStore(SONGS_HEARTED_KEY);
    let songsPlayed = loadSongStore(SONGS_PLAYED_KEY);

    function saveSongStore(key, store) {
        try {
            localStorage.setItem(key, JSON.stringify(store));
        } catch {
        }
    }

    function normSongTitle(t) {
        return typeof t === 'string' ? t.trim().toLowerCase() : '';
    }

    function recordPlayedSong(title, stationIdx) {
        const clean = typeof title === 'string' ? title.trim() : '';
        if (!clean) return;
        const su = stationIdx >= 0 && UUID[stationIdx] ? String(UUID[stationIdx]) : '';
        const sn = stationIdx >= 0 && names[stationIdx] ? String(names[stationIdx]) : '';
        const norm = clean.toLowerCase();
        const now = Date.now();
        const idx = songsPlayed.items.findIndex(x => x && normSongTitle(x.t) === norm && (x.su || '') === su);
        if (idx >= 0) {
            const item = songsPlayed.items.splice(idx, 1)[0];
            item.t = clean;
            item.sn = sn || item.sn || '';
            item.ts = Math.max(item.ts || 0, now);
            item.n = (item.n || 1) + 1;
            songsPlayed.items.unshift(item);
        } else {
            songsPlayed.items.unshift({t: clean, su, sn, ts: now, n: 1});
            if (songsPlayed.items.length > MAX_PLAYED_SONGS) songsPlayed.items.length = MAX_PLAYED_SONGS;
        }
        saveSongStore(SONGS_PLAYED_KEY, songsPlayed);
    }

    function isSongHearted(title) {
        const norm = normSongTitle(title);
        return !!norm && songsHearted.items.some(x => x && normSongTitle(x.t) === norm);
    }

    function toggleHeartSong(title, stationIdx) {
        const clean = typeof title === 'string' ? title.trim() : '';
        const norm = clean.toLowerCase();
        if (!norm) return false;
        const idx = songsHearted.items.findIndex(x => x && normSongTitle(x.t) === norm);
        if (idx >= 0) {
            songsHearted.items.splice(idx, 1);
            saveSongStore(SONGS_HEARTED_KEY, songsHearted);
            return false;
        }
        const su = stationIdx >= 0 && UUID[stationIdx] ? String(UUID[stationIdx]) : '';
        const sn = stationIdx >= 0 && names[stationIdx] ? String(names[stationIdx]) : '';
        songsHearted.items.unshift({t: clean, su, sn, ht: Date.now()});
        saveSongStore(SONGS_HEARTED_KEY, songsHearted);
        return true;
    }

    function mergeHeartedSongsJson(raw) {
        try {
            const j = typeof raw === 'string' ? JSON.parse(raw) : raw;
            if (!j || !Array.isArray(j.items)) return;
            const byKey = new Map();
            for (const x of songsHearted.items) if (x && x.t) byKey.set(normSongTitle(x.t), x);
            for (const x of j.items) {
                if (!x || typeof x.t !== 'string') continue;
                const clean = x.t.trim(), k = clean.toLowerCase();
                if (!k) continue;
                const ex = byKey.get(k);
                if (!ex) byKey.set(k, {t: clean, su: x.su || '', sn: x.sn || '', ht: +x.ht || 0});
                else if ((+x.ht || 0) > (ex.ht || 0)) ex.ht = +x.ht || 0;
            }
            songsHearted = {v: 1, items: Array.from(byKey.values()).sort((a, b) => (b.ht || 0) - (a.ht || 0))};
            saveSongStore(SONGS_HEARTED_KEY, songsHearted);
        } catch {
        }
    }

    function mergePlayedSongsJson(raw) {
        try {
            const j = typeof raw === 'string' ? JSON.parse(raw) : raw;
            if (!j || !Array.isArray(j.items)) return;
            const byKey = new Map();
            for (const x of songsPlayed.items) if (x && x.t) byKey.set(normSongTitle(x.t) + '\0' + (x.su || ''), x);
            for (const x of j.items) {
                if (!x || typeof x.t !== 'string') continue;
                const clean = x.t.trim();
                if (!clean) continue;
                const su = x.su || '', k = clean.toLowerCase() + '\0' + su;
                const ex = byKey.get(k);
                if (!ex) byKey.set(k, {t: clean, su, sn: x.sn || '', ts: +x.ts || 0, n: Math.max(1, +x.n || 1)});
                else {
                    ex.ts = Math.max(ex.ts || 0, +x.ts || 0);
                    ex.n = Math.max(ex.n || 1, +x.n || 1);
                }
            }
            songsPlayed = {v: 1, items: Array.from(byKey.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, MAX_PLAYED_SONGS)};
            saveSongStore(SONGS_PLAYED_KEY, songsPlayed);
        } catch {
        }
    }

    function drawNpSongBar(st) {
        const bar = $('#npsong');
        if (!bar) return;
        const show = !!(st && st.state === 'playing' && liveTrackTitle && st.id === liveTrackStation);
        bar.hidden = !show;
        if (!show) return;
        const txt = $('#npsong-text');
        const trk = $('#npsong-track');
        const btn = $('#npsong-heart');
        if (txt) {
            if (txt.textContent !== liveTrackTitle) {
                txt.classList.remove('marquee');
                txt.textContent = liveTrackTitle;
                requestAnimationFrame(() => {
                    if (!trk || !txt) return;
                    const overflow = txt.scrollWidth - trk.clientWidth;
                    if (overflow > 4) {
                        txt.style.setProperty('--marquee-shift', (-overflow - 24) + 'px');
                        txt.classList.add('marquee');
                    } else {
                        txt.classList.remove('marquee');
                    }
                });
            }
        }
        if (btn) {
            const liked = isSongHearted(liveTrackTitle);
            btn.textContent = liked ? '♥' : '♡';
            btn.classList.toggle('on', liked);
            btn.title = liked ? 'Remove song heart' : 'Heart this song';
            btn.setAttribute('aria-label', btn.title);
            btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
        }
    }

    const ICO_SEARCH = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    const ICO_MIC = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/></svg>';
    const ICO_NOTE = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
    const ICO_GLOBE = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
    const ICO_SPEECH = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H5l2.5-3.5A8 8 0 1 1 21 12Z"/></svg>';

    function drawNpStatus(st) {
        const el = $$('#np');
        if (!el || !st) return;
        const q = st.len > 1 && st.pos >= 0 ? ` · ${st.pos + 1}/${st.len}${st.label ? ' ' + st.label : ''}` : '';
        if (st.state === 'playing') {
            el.innerHTML = ICO_NOTE + ' ' + esc(tr('playing_status') + q);
        } else {
            el.textContent = st.state === 'stopped' ? ''
                : st.state === 'loading' ? '… ' + tr('connecting_status') + q : st.state === 'paused' ? '❚❚ ' + tr('paused_status') + q
                    : st.state === 'retrying' ? '⟳ ' + tr('retrying_in', {err: errTxt(st.err), s: Math.round(st.retryIn / 1000)})
                        : '⚠ ' + (RadioCore.SKIPPABLE.has(st.err) ? tr('skipping_suffix', {err: errTxt(st.err)}) : errTxt(st.err));
        }
        drawNpSongBar(st);
    }

    function heartedSongsView(keep) {
        lastView = heartedSongsView;
        if (CTX) {
            setCtx(null);
            drawQF();
        }
        sel = -1;
        tagSel = [];
        hits = [];
        hitSet = new Set();
        const items = songsHearted.items;
        $$('#title').innerHTML = '<span style="color:#F5B73B">♥</span>';
        $$('#meta').textContent = items.length ? `${items.length} liked songs & programs` : 'No hearted songs yet · tap ♡ next to a playing song';
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        $$('#tabs').innerHTML = '';
        const listEl = $$('#list');
        if (!items.length) {
            listEl.innerHTML = `<div class="sub" style="padding:14px">Tap the gold ♡ next to any playing song or program to save it here.</div>`;
        } else {
            listEl.innerHTML = items.map((x, idx) => {
                const when = x.ht ? new Date(x.ht).toLocaleString() : '';
                const sub = [x.sn, when].filter(Boolean).join(' · ');
                return `<div class="row song-row" data-sidx="${idx}"><span class="dot" style="background:#F5B73B"></span><div class="ri"><div class="rn">${esc(x.t)}</div><div class="rm">${esc(sub || 'Saved song')}</div></div><button type="button" class="song-heart-btn" data-unheart="${idx}" aria-label="Remove song heart" title="Remove song heart">♥</button></div>`;
            }).join('');
            listEl.querySelectorAll('.song-heart-btn').forEach(b => {
                b.onclick = e => {
                    e.stopPropagation();
                    const item = items[+b.dataset.unheart];
                    if (!item) return;
                    toggleHeartSong(item.t, -1);
                    if (coreRef && coreRef.state) drawNpSongBar(coreRef.state);
                    heartedSongsView(true);
                };
            });
            listEl.querySelectorAll('.song-row').forEach(r => {
                r.onclick = () => {
                    const item = items[+r.dataset.sidx];
                    if (!item || !item.su) return;
                    const stIdx = uidx.get(item.su);
                    if (stIdx !== undefined) playFromList(stIdx);
                };
            });
        }
        if (!keep) openSheet();
        draw();
    }

    window.RadioMapSongs = {
        getHearted: () => songsHearted.items.slice(),
        getPlayed: () => songsPlayed.items.slice(),
        isHearted: isSongHearted,
        toggleHeart: toggleHeartSong,
        recordPlayed: recordPlayedSong
    };

    const BACKUP_FORMAT = 'radiomap-backup', BACKUP_V = 2;
    const backupKey = k => k.startsWith('radiomap.') && k !== STORE_KEY && k !== 'radiomap.repair' && k !== 'radiomap.cors.v1' && !k.startsWith('radiomap.rugloss.dl.');

    function idbGetLast() {
        return new Promise(res => {
            try {
                const r = indexedDB.open('radiomap-transcript', 1);
                r.onupgradeneeded = () => r.result.createObjectStore('kv');
                r.onsuccess = () => {
                    try {
                        const q = r.result.transaction('kv', 'readonly').objectStore('kv').get('last');
                        q.onsuccess = () => res(q.result || null);
                        q.onerror = () => res(null);
                    } catch {
                        res(null);
                    }
                };
                r.onerror = () => res(null);
            } catch {
                res(null);
            }
        });
    }

    function idbPutLast(rec) {
        return new Promise(res => {
            try {
                const r = indexedDB.open('radiomap-transcript', 1);
                r.onupgradeneeded = () => r.result.createObjectStore('kv');
                r.onsuccess = () => {
                    try {
                        const tx = r.result.transaction('kv', 'readwrite');
                        tx.objectStore('kv').put(rec, 'last');
                        tx.oncomplete = () => res(true);
                        tx.onerror = () => res(false);
                    } catch {
                        res(false);
                    }
                };
                r.onerror = () => res(false);
            } catch {
                res(false);
            }
        });
    }

    async function makeBackup() {
        const settings = {};
        try {
            for (let k = 0; k < localStorage.length; k++) {
                const key = localStorage.key(k);
                if (key && backupKey(key)) settings[key] = localStorage.getItem(key);
            }
        } catch {
        }
        const tr = await idbGetLast();
        return {
            format: BACKUP_FORMAT,
            v: BACKUP_V,
            created: new Date().toISOString(),
            build: window.RM_V || '',
            app: !!window.RMApp,
            stats,
            settings,
            transcript: tr && typeof tr.text === 'string' ? {
                filename: tr.filename || '',
                text: tr.text,
                at: tr.at || 0
            } : null
        };
    }

    function mergeStations(src) {   // union; per station: the larger counters, likes from either side, the sound profile with more audio behind it
        let n = 0;
        for (const [u, r] of Object.entries(src || {})) {
            if (!r || typeof r !== 'object') continue;
            n++;
            const o = stats.stations[u];
            const m = o ? {
                s: Math.max(o.s, r.s || 0),
                n: Math.max(o.n, r.n || 0),
                k: Math.max(o.k, r.k || 0),
                t: Math.max(o.t, r.t || 0),
                h: o.h || r.h || 0
            } : {s: r.s || 0, n: r.n || 0, k: r.k || 0, t: r.t || 0, h: r.h || 0};
            const cst = (o && o.c) || r.c;
            if (cst && cst.u) m.c = cst;
            if (m.h) {
                const ht = Math.max((o && o.ht) || 0, r.ht || 0);
                if (ht) m.ht = ht;
            }
            const op = o && o.p ? o : null, rp = typeof r.p === 'string' && r.p.length === 44 ? r : null,
                best = !op ? rp : !rp ? op : (r.ps || 0) > (o.ps || 0) ? rp : op;
            if (best) {
                m.p = best.p;
                m.ps = best.ps || 0;
            }
            const f = (r.f && r.f.length === 44 ? r.f : null) || (o && o.f);
            if (f) m.f = f;
            const ez = [o && o.ez, r.ez].filter(x => Array.isArray(x) && x.length >= 4).sort((a, b) => (b[0] || 0) - (a[0] || 0))[0];
            if (ez) m.ez = ez.slice(0, 4);
            stats.stations[u] = m;
        }
        return n;
    }

// Restore: history merges with this device (nothing is lost on either side); settings in the backup replace the
// ones here (keys the backup does not have are left alone); the transcript only fills an empty slot. Returns a summary.
    async function restoreBackup(j) {
        if (!j || typeof j !== 'object') throw new Error('not a Radio Map file');
        const isNew = j.format === BACKUP_FORMAT, st = isNew ? j.stats : j;
        if (isNew && (+j.v || 0) > BACKUP_V) throw new Error('made by a newer version of Radio Map (format ' + j.v + ')');
        if (!st || typeof st.stations !== 'object') throw new Error('not a Radio Map backup or history file');
        const n = mergeStations(st.stations);
        let keys = 0, tr = false;
        if (isNew && j.settings && typeof j.settings === 'object') for (const [k, v] of Object.entries(j.settings)) if (backupKey(k) && typeof v === 'string') {
            try {
                if (k === SONGS_HEARTED_KEY) {
                    mergeHeartedSongsJson(v);
                } else if (k === SONGS_PLAYED_KEY) {
                    mergePlayedSongsJson(v);
                } else {
                    localStorage.setItem(k, v);
                }
                keys++;
            } catch {
            }
        }
        if (isNew && j.transcript && typeof j.transcript.text === 'string' && !(await idbGetLast())) tr = await idbPutLast({
            filename: j.transcript.filename || 'radiomap-transcript.txt',
            text: j.transcript.text,
            at: j.transcript.at || Date.now(),
            mode: 'restored'
        });
        clearTimeout(saveT);   // written before any reload
        await putStatsNow();
        registerCustoms();
        return {format: isNew ? 'backup v' + j.v : 'history (old format)', stations: n, settings: keys, transcript: tr};
    }

    function bindDataButtons() {   // Export / Import / Reset live in Settings
        $('#bexp').onclick = async () => {
            const b = await makeBackup();
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([JSON.stringify(b, null, 1)], {type: 'application/json'}));
            a.download = 'radiomap-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            a.click();
        };
        $('#blog').onclick = () => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([diag.dump()], {type: 'application/json'}));
            a.download = 'radiomap-log-' + new Date().toISOString().slice(0, 10) + '.json';
            a.click();
        };
        $('#bimp').onclick = () => {
            const f = document.createElement('input');
            f.type = 'file';
            f.accept = 'application/json,.json';
            // kept in the document while the picker is open: a detached input can be garbage-collected and then never fires 'change'
            f.style.display = 'none';
            document.body.appendChild(f);
            const done = () => f.remove();
            f.addEventListener('cancel', done);
            setTimeout(done, 600000);
            f.onchange = async () => {
                done();
                try {
                    if (!f.files || !f.files[0]) return;
                    const r = await restoreBackup(JSON.parse(await f.files[0].text()));
                    diag.push('backup', r);
                    if (r.settings) {
                        alert(tr('restored_ok', {fmt: r.format, n: r.stations, s: r.settings}));
                        await new Promise(res => setTimeout(res, 300));
                        location.reload();
                    } else {
                        settingsView();
                        draw();
                        alert(tr('imported_ok', {fmt: r.format, n: r.stations}));
                    }
                } catch (e) {
                    alert(tr('import_failed', {err: e.message}));
                }
            };
            f.click();
        };
        $('#brst').onclick = () => {
            if (confirm(tr('reset_confirm'))) {
                stats = {v: 1, stations: {}};
                saveStats();
                registerCustoms();
                settingsView();
                draw();
            }
        };
    }

    function toggleHeart(i) {
        if (i < 0) return;
        const r = rec(i);
        r.h = r.h ? 0 : 1;
        const now = Math.floor(Date.now() / 1000);
        if (!r.t) r.t = now;
        if (r.h) r.ht = now; else delete r.ht;
        saveStats();
        if (r.h) askPersist('favourite');
        const b = $('#bheart');
        if (b && sel === i) b.textContent = r.h ? '♥' : '♡';
        for (const nm of document.querySelectorAll(`#list .row[data-i="${i}"] .nm`)) {
            const t = nm.firstChild;
            if (t && t.nodeType === 3) t.nodeValue = (r.h ? '♥ ' : '') + names[i];
        }
        if (lastView === history) for (const p of document.querySelectorAll(`#list .row[data-i="${i}"] .pill`)) p.textContent = (r.h ? '♥ ' : '') + p.textContent.replace(/^♥ /, '');
        if (lastView === history) $$('#meta').textContent = $$('#meta').textContent.replace(/\d+ ♥/, Object.values(stats.stations).filter(x => x.h).length + ' ♥');
        if (lastView === liked) liked(true);
        drawNpHeart();
        if (core && core.state && core.state.id === i && window.RMApp && RMApp.setPlayback) {
            try {
                const st = core.state;
                RMApp.setPlayback(JSON.stringify({
                    state: st.state,
                    title: names[i] || '',
                    artist: '',
                    liked: !!r.h,
                    id: i,
                    pos: st.pos,
                    len: st.len
                }));
            } catch {
            }
        }
        draw();
    }

// media-player header: artwork tile (genre colour + flag), station, details; transport sits under it
    function drawPlayer(st) {
        const i = st.state === 'stopped' ? -1 : st.id, art = $$('#art');
        window._rmPlaying = i >= 0;
        if (i < 0) {
            setPname(tr('nothing_playing'), -1);
            $$('#pmeta').textContent = tr('pick_station_hint');
            art.style.background = '';
            art.innerHTML = '<b>♪</b>';
            return;
        }
        if (i >= N) {
            const c = CUST.get(i) || {};
            setPname(names[i], i);
            $$('#pmeta').textContent = tr('custom_stream') + ' · ' + (c.res || c.u || '');
            art.style.background = 'linear-gradient(135deg, #5b7cfa, #171b24 135%)';
            art.innerHTML = '<b>🔗</b>';
            return;
        }
        const ini = (names[i].match(/[\p{L}\p{N}]+/gu) || ['♪']).slice(0, 2).map(w => [...w][0]).join('').toUpperCase(),
            col = color(i);
        setPname(names[i], i);
        $$('#pmeta').textContent = [ccName(cc[i]) || CNAME[cc[i]] || cc[i], (LI[i] || []).slice(0, 2).map(l => LANGV[l]).join('/'), (CODEC[codec[i]] || 'AAC') + (isHls(i) ? ' HLS' : '') + ' ' + bitrate[i] + 'k', grp[i] < 255 ? GROUPS[grp[i]] : ''].filter(Boolean).join(' · ');
        art.style.background = `linear-gradient(135deg, ${col}, #171b24 135%)`;
        art.innerHTML = `<b>${esc(ini)}</b><i>${flag(cc[i])}</i>`;
    }

    function drawNpHeart() {
        const b = $$('#npheart');
        if (!b) return;
        const i = coreRef ? coreRef.state.id : -1, r = i >= 0 ? stats.stations[UUID[i]] : null, on = !!(r && r.h);
        b.textContent = on ? '♥' : '♡';
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
        b.setAttribute('aria-label', tr(on ? 'remove_favourite' : 'add_favourite'));
    }

    $$('#nlk').onclick = () => liked();
    $$('#nsnd').onclick = soundView;
    $$('#nfy').onclick = forYou;
    $$('#nhist').onclick = history;
    if ($('#nsongs')) $('#nsongs').onclick = () => heartedSongsView();
    const toggleCurrentSongBar = e => {
        if (e) e.stopPropagation();
        if (!coreRef || !coreRef.state || coreRef.state.state !== 'playing' || !liveTrackTitle) return;
        toggleHeartSong(liveTrackTitle, coreRef.state.id);
        drawNpSongBar(coreRef.state);
        if (lastView === heartedSongsView) heartedSongsView(true);
    };
    if ($('#npsong-heart')) $('#npsong-heart').onclick = toggleCurrentSongBar;
    if ($('#npsong')) $('#npsong').onclick = toggleCurrentSongBar;
    $$('#ntr') && ($$('#ntr').onclick = () => trending());
    $$('#nset').onclick = settingsView;   // $$: a stale cached page may lack these buttons
// the top-right panel buttons light up for the panel that is showing (the sheet title says which)
    {
        const NAVT = {nfy: /^✨/, nsnd: /^🎧/, nlk: /^♥/, nhist: /^🕘/, ntr: /^🔥/, nset: /^⚙/};
        const mark = () => {
            const t = $$('#title').textContent;
            for (const [id, re] of Object.entries(NAVT)) {
                const b = $('#' + id);
                if (!b) continue;
                const on = re.test(t);
                b.classList.toggle('on', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            }
        };
        new MutationObserver(mark).observe($$('#title'), {childList: true, characterData: true, subtree: true});
        mark();
    }
// Liked: only hearted stations, most recently liked first (ht = when hearted; older hearts fall back to last play).
// Ignores the filters on purpose (all likes, always), and so does its queue: next/prev/Bluetooth cycle through the likes.
    const LIKED = '♥ Liked';

    function likedList() {
        return Object.entries(stats.stations).filter(([u, r]) => r.h && uidx.has(u)).map(([u, r]) => [uidx.get(u), r]).sort((a, b) => (b[1].ht || b[1].t || 0) - (a[1].ht || a[1].t || 0));
    }

    function liked(keep) {
        lastView = liked;
        if (CTX && !keep) {
            setCtx(null);
            drawQF();
        }
        sel = -1;
        tagSel = [];
        const L = likedList();
        hits = L.map(([i]) => ({i, s: 1}));
        hitSet = new Set(hits.map(h => h.i));
        setSource(hits.map(h => h.i), LIKED, true);
        $$('#title').textContent = '♥ ' + tr('likes');
        $$('#meta').textContent = tr('liked_meta', {n: L.length}) + (filtersActive() ? ' · ' + tr('liked_no_filters') : '');
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        $$('#list').innerHTML = L.length ? L.map(([i, r]) => rowHTML(i, `<span class="pill">♥ ${r.ht ? new Date(r.ht * 1000).toLocaleDateString() : fmtT(r.s || 0)}</span>`)).join('')
            : `<div class="sub" style="padding:14px">${esc(tr('liked_empty'))}</div>`;
        if (!keep) openSheet();
        draw();
    }

    const QFS = [['talk', 'talk_only'], ['news', 'news'], ['sport', 'sport'], ['music', 'music']];
    let rgnLang = '', RGN = null;
    const getRgn = () => {
        const lg = window.I18N ? window.I18N.getLang() : 'en';
        if (lg !== rgnLang) {
            rgnLang = lg;
            try {
                RGN = new Intl.DisplayNames([lg], {type: 'region'});
            } catch {
                try { RGN = new Intl.DisplayNames(['en'], {type: 'region'}); } catch { RGN = null; }
            }
        }
        return RGN;
    };
    const ccName = c => {
        try {
            const rgn = getRgn();
            if (rgn && /^[A-Z]{2}$/.test(c)) {
                const n = rgn.of(c);
                if (n && n !== c) return n;
            }
        } catch {
        }
        return CNAME[c] || c || '?';
    };
    const filCount = () => FIL.cc.length + FIL.lang.length + (QF ? 1 : 0) + (CV ? 1 : 0) + (EZ ? 1 : 0) + (CTX ? 1 : 0);
    filCountSafe = filCount;

    function drawQF() {
        $$('#qf').innerHTML = `<div class="qfrow"><button class="qfc${FIL.cc.length ? ' on' : ''}" data-pick="cc">${ICO_GLOBE} ${esc(tr('country'))}${FIL.cc.length ? ' (' + FIL.cc.length + ')' : ''} ▾</button>`
            + `<button class="qfc${FIL.lang.length ? ' on' : ''}" data-pick="lang">${ICO_SPEECH} ${esc(tr('language_label'))}${FIL.lang.length ? ' (' + FIL.lang.length + ')' : ''} ▾</button>`
            + QFS.map(([k, key]) => `<button class="qfc${QF === k ? ' on' : ''}" data-k="${k}">${esc(tr(key))}</button>`).join('')
            + `<button class="qfc${CV ? ' on' : ''}" data-cv="1" title="${esc(tr('clean_voice'))}">${ICO_MIC} ${esc(tr('clean_voice'))}</button>`
            + `<button class="qfc${EZ ? ' on' : ''}" data-ez="1" title="${esc(tr('easy_speech'))}">${esc(tr('easy'))}</button></div>`;
        $$('#qfa').innerHTML = FIL.cc.map(c => `<button class="qfx" data-rc="${esc(c)}">${flag(c)} ${esc(ccName(c))} ✕</button>`).join('')
            + FIL.lang.map(g => `<button class="qfx" data-rl="${esc(g)}">${esc(langLabel(g))} ✕</button>`).join('')
            + (QF ? `<button class="qfx" data-rq="1">${esc(tr(QFS.find(x => x[0] === QF)[1]))} ✕</button>` : '')
            + (CV ? `<button class="qfx" data-rcv="1">${ICO_MIC} ${esc(tr('clean_voice'))} ✕</button>` : '')
            + (EZ ? `<button class="qfx" data-rez="1">${esc(tr('easy'))} ✕</button>` : '')
            + (CTX ? `<button class="qfx" data-rx="1">${ICO_SEARCH} ${esc(CTX.text)} ✕</button>` : '');
        drawSearchBar();
    }

    function applyFilters() {
        try {
            localStorage.setItem('radiomap.qf', QF);
            localStorage.setItem('radiomap.fil', JSON.stringify(FIL));
        } catch {
        }
        rebuildMask();
        drawQF();
        if (lastView) lastView(); else if (sel >= 0) selectStation(sel, false);
        if (coreRef) {
            const st = coreRef.state;
            if (st.label !== LIKED) coreRef.setSource(coreRef.list().filter(i => passQF(i) || i === st.id), st.label);
        }
        draw();
    }

    $$('#qf').addEventListener('click', e => {
        const b = e.target.closest('.qfc');
        if (!b) return;
        if (b.dataset.pick) {
            setSearchOpen(true);
            return openPicker(b.dataset.pick);
        }
        if (b.dataset.cv) return setCV(!CV);
        if (b.dataset.ez) return setEZ(!EZ);
        QF = QF === b.dataset.k ? '' : b.dataset.k;
        applyFilters();
    });
    $$('#qfa').addEventListener('click', e => {
        const b = e.target.closest('.qfx');
        if (!b) return;
        if (b.dataset.rc) FIL.cc = FIL.cc.filter(c => c !== b.dataset.rc);
        if (b.dataset.rl) FIL.lang = FIL.lang.filter(g => g !== b.dataset.rl);
        if (b.dataset.rq) QF = '';
        if (b.dataset.rcv) return setCV(false);
        if (b.dataset.rez) return setEZ(false);
        if (b.dataset.rx) {
            setCtx(null);
            lastView = null;
        }
        applyFilters();
    });
    let pickCounts = null;

    function openPicker(kind) {
        if (!pickCounts) {
            const cc_ = new Map(), lg = new Map(), l2g = new Map();
            for (const [g, ids] of LGROUP) for (const k of ids) l2g.set(k, g);
            for (let i = 0; i < N; i++) {
                if (cc[i]) cc_.set(cc[i], (cc_.get(cc[i]) || 0) + 1);
                const seen = new Set();
                for (const l of LI[i] || []) {
                    const g = l2g.get(l);
                    if (g && !seen.has(g)) {
                        seen.add(g);
                        lg.set(g, (lg.get(g) || 0) + 1);
                    }
                }
            }
            pickCounts = {
                cc: [...cc_].sort((a, b) => b[1] - a[1]).map(([c, n]) => ({
                    k: c,
                    n,
                    label: flag(c) + ' ' + ccName(c),
                    q: fold(ccName(c) + ' ' + (CNAME[c] || '') + ' ' + c)
                })),
                lang: [...lg].filter(x => x[1] >= 3).sort((a, b) => b[1] - a[1]).map(([g, n]) => {
                    const label = langLabel(g);
                    return {k: g, n, label, q: fold(label + ' ' + g)};
                })
            };
        }
        const opts = pickCounts[kind], chosen = new Set(FIL[kind]), P = $$('#picker');
        P.innerHTML = `<div class="pk"><div class="pkh"><b>${esc(tr(kind === 'cc' ? 'country' : 'language_label'))}</b><input id="pkq" type="search" placeholder="${esc(tr(kind === 'cc' ? 'search_countries' : 'search_languages', {n: opts.length}))}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button id="pkclr">${esc(tr('clear'))}</button><button id="pkok" class="play">${esc(tr('done'))}</button></div><div id="pkl"></div></div>`;
        const list = () => {
            const q = fold($('#pkq').value.trim());
            $('#pkl').innerHTML = opts.filter(o => !q || o.q.includes(q)).sort((a, b) => chosen.has(b.k) - chosen.has(a.k) || b.n - a.n).map(o => `<label class="pko"><input type="checkbox" data-k="${esc(o.k)}"${chosen.has(o.k) ? ' checked' : ''}><span>${esc(o.label)}</span><span class="pill">${o.n}</span></label>`).join('') || `<div class="sub" style="padding:12px">${esc(tr('no_match'))}</div>`;
        };
        list();
        P.style.display = 'flex';
        $('#pkq').oninput = list;
        $('#pkl').onchange = e => {
            const k = e.target.dataset.k;
            e.target.checked ? chosen.add(k) : chosen.delete(k);
        };
        $('#pkclr').onclick = () => {
            chosen.clear();
            list();
        };
        $('#pkok').onclick = () => {
            FIL[kind] = [...chosen];
            P.style.display = 'none';
            applyFilters();
        };
        P.onclick = e => {
            if (e.target === P) $('#pkok').click();
        };
    }

    drawQF();
    (function () {
        const tip = document.createElement('div');
        tip.id = 'bhint';
        document.body.appendChild(tip);
        let t = 0, hide = () => {
            clearTimeout(t);
            tip.style.display = 'none';
        };
        document.addEventListener('pointerdown', e => {
            const b = e.target.closest && e.target.closest('#btns button[title]');
            if (!b) return;
            hide();
            t = setTimeout(() => {
                const r = b.getBoundingClientRect();
                tip.textContent = b.getAttribute('title') || '';
                tip.style.display = 'block';
                tip.style.left = Math.min(innerWidth - 8, Math.max(8, r.left + r.width / 2)) + 'px';
                tip.style.top = Math.max(8, r.top - 6) + 'px';
            }, 480);
        }, {passive: true});
        for (const ev of ['pointerup', 'pointercancel', 'scroll']) addEventListener(ev, hide, {
            passive: true,
            capture: true
        });
    })();
    await loadStats();
    registerCustoms();
    if (EZ) {
        lastView = easyView;
    }


// ---------- playback: platform-neutral RadioCore (radiocore.js) + this web HAL (mirrors hal.h) ----------
    const elP = $$('#audio'), elX = $$('#audiox'), ERR = RadioCore.ERR;
    let audio = elP;   // the element currently playing: elP (plain, never touched by Web Audio) or elX (crossorigin, analysed)
    const onAudio = (ev, fn) => {
        for (const el of [elP, elX]) el.addEventListener(ev, e => {
            if (e.target === audio) fn(e);
        });
    };   // events of the idle element are ignored
    const ICON = new URL('icons/icon-512.png', location.href).href,
        ICON192 = new URL('icons/icon-192.png', location.href).href;
    let halStopping = false, playSeq = 0;

    function saveNow() {
        clearTimeout(saveT);
        putStatsNow().catch(() => {});
    }

// classify a media error: the <audio> element hides the HTTP status, so probe the URL ourselves.
    async function classify(url, mediaCode) {
        if (!navigator.onLine) return ERR.OFFLINE;
        if (location.protocol === 'https:' && !window.RMApp && url.startsWith('http:')) return ERR.INSECURE;   // mixed content: browser will never play it here (the Android app proxies it)
        const ac = new AbortController(), to = setTimeout(() => ac.abort(), 6000);
        try {
            const r = await fetch(url, {mode: 'cors', cache: 'no-store', signal: ac.signal});   // readable status only if the station sends CORS headers
            ac.abort();
            if (r.status === 404 || r.status === 410) return ERR.NOT_FOUND;
            if (r.status === 451) return ERR.GEO;
            if (r.status === 401 || r.status === 403) return ERR.DENIED;
            if (r.ok) return mediaCode === 3 || mediaCode === 4 ? ERR.UNSUPPORTED : ERR.UNKNOWN;   // reachable but undecodable while online
            return ERR.UNKNOWN;   // 5xx etc: maybe temporary
        } catch (e) {
            if (ac.signal.aborted) return ERR.TIMEOUT;
            try {
                await fetch(url, {mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(6000)});
                return ERR.UNKNOWN;
            }   // opaque = reachable: don't skip
            catch {
                return navigator.onLine ? ERR.NETWORK : ERR.OFFLINE;
            }
        } finally {
            clearTimeout(to);
        }
    }

    const ERRTXT = {
        [ERR.NOT_FOUND]: 'err_not_found',
        [ERR.DENIED]: 'err_denied',
        [ERR.GEO]: 'err_geo',
        [ERR.UNSUPPORTED]: 'err_unsupported',
        [ERR.NETWORK]: 'err_network',
        [ERR.TIMEOUT]: 'err_timeout',
        [ERR.OFFLINE]: 'err_offline',
        [ERR.INSECURE]: 'err_insecure',
        [ERR.UNKNOWN]: 'err_unknown'
    };
    const errTxt = code => tr(ERRTXT[code] || 'err_unknown');
// ---------- sound profiles (C core in soundprof_*.wasm, run in an AudioWorklet; docs/SOUNDPROF.md in the radiomap repo) ----------
// Stored per station in the same stats record: p = merged profile (base64 int8[32]), ps = seconds behind it, f = first-impression
// profile of the latest listen (first <= 6 s). Taste weights (evaluated offline against the listening history, harness/sp_eval.py):
    const SND = {
        LONG_S: 300, SKIP_S: 5, MED_MIN_S: 10, W_LONG: 1.0, W_MED: 0.25, W_SKIP: 0.25, W_HEART: 1.0, FI_ONLY: true,
        MAX_LISTEN_S: 120, MAX_STATION_S: 900, SAVE_EVERY_S: 15
    };
    const SNDF = ['speech', 'pace', 'centroid', 'tilt', 'low', 'mid', 'high', 'f0', 'f0range', 'floor', 'snr', 'hum', 'hiss', 'crest', 'lra', 'bw', 'sib', 'width',
        'silence', 'p_short', 'p_med', 'p_long', 'busy', 'flat', 'flux', 'loud'], SND_D = SNDF.length;
// quantiser centre/scale: must match QC/QS in core/audio/soundprof.c
    const SQC = [0.5, 3.24, 9.06, -4.87, -2.5, -6.92, -12.58, 12., 18., -35., 20., 1.5, -38.55, 12.3, 2.85, 16.25, -20.93, 0.08, 0.1, 6., 3., 2., 0.7, 0.044, 3.45, -17.9, 0.5],
        SQS = [0.45, 0.904, 0.452, 0.778, 1.16, 2.17, 2.88, 5.93, 8., 14., 11., 2.5, 9.27, 1.93, 1.93, 1.48, 3.92, 0.08, 0.12, 6., 4., 3., 0.3, 0.023, 0.443, 4.45, 0.25];
    const FIDIM = new Set(['centroid', 'tilt', 'low', 'mid', 'high', 'f0', 'f0range', 'floor', 'snr', 'hum', 'hiss', 'crest', 'lra', 'bw', 'sib', 'busy', 'flat', 'loud']);   // first-impression dims
    const FIM = Float32Array.from(SNDF, n => FIDIM.has(n) ? 1 : 0);
    const b64e = v => btoa(String.fromCharCode(...new Uint8Array(v.buffer, v.byteOffset, 32)));
    const b64d = s => {
        try {
            const b = atob(s);
            if (b.length !== 32) return null;
            const a = new Int8Array(32);
            for (let j = 0; j < 32; j++) a[j] = (b.charCodeAt(j) << 24) >> 24;
            return a;
        } catch {
            return null;
        }
    };
    const deq = (v, j) => SQC[j] + v[j] / 64 * SQS[j];
// 'Clean voice' 0..1 (clear, isolated speech): computed in the C core (sp_clean, vector slot 26). Profiles stored before it
// existed have slot 26 = 0; for those (and q = 0, i.e. exactly 0.5, where both agree) it is recomputed from the fields.
    const SND_CLEAN = 26,
        CLEAN = {MIN: 0.6, W_SNR: 0.20, W_FLOOR: 0.15, W_BED: 0.25, W_HUM: 0.10, W_BW: 0.15, W_SPACE: 0.15};   // = SP_CW_* in soundprof.h
    const c01 = x => x < 0 ? 0 : x > 1 ? 1 : x;

    function cleanFromFields(v) {
        const D = n => deq(v, SNDF.indexOf(n));
        return c01((D('speech') - 0.3) / 0.6) * (CLEAN.W_SNR * c01((D('snr') - 10) / 30) + CLEAN.W_FLOOR * c01((-D('floor') - 25) / 35) + CLEAN.W_BED * c01(1 - D('busy'))
            + CLEAN.W_HUM * c01(1 - D('hum') / 6) + CLEAN.W_BW * c01((D('bw') * 1000 - 7000) / 8000) + CLEAN.W_SPACE * (0.5 * c01(D('silence') / 0.25) + 0.5 * c01(D('p_long') / 6)));
    }

    const cleanOf = v => v[SND_CLEAN] ? c01(0.5 + v[SND_CLEAN] / 64 * 0.25) : cleanFromFields(v);

    function cleanOK(i) {
        const v = stationProfile(i);
        return !!v && cleanOf(v) >= CLEAN.MIN;
    }

    function profiledCount() {
        const s = new Set(seedP ? seedP.keys() : []);
        for (const [u, r] of Object.entries(stats.stations)) if (r.p) s.add(u);
        let n = 0;
        for (const u of s) if (uidx.has(u)) n++;
        return n;
    }

    const EASY = {MIN_W: 15, MIN_U: 3};

    function noteGlossUtt(i, n, easy) {
        if (!(i >= 0) || !(n > 0)) return;
        const r = rec(i), ez = r.ez || (r.ez = [0, 0, 0, 0]);
        ez[0] += n;
        ez[1] += easy;
        ez[2] += 1;
        ez[3] += n;
        saveStats();
    }

    function easyScore(i) {   // 0..1, or null if this device has not glossed enough
        const r = i >= 0 && stats.stations[UUID[i]], ez = r && r.ez;
        if (!ez || ez[0] < EASY.MIN_W || ez[2] < EASY.MIN_U) return null;
        const vocab = ez[1] / ez[0], len = c01((16 - ez[3] / ez[2]) / 12);
        const v = r.p ? b64d(r.p) : null;
        const pace = v ? c01((5 - deq(v, 1)) / 3) : null;   // syllables/s: slower is easier; only this device's profile
        return pace == null ? c01(0.62 * vocab + 0.38 * len) : c01(0.40 * vocab + 0.35 * pace + 0.25 * len);
    }

    function setEZ(on) {
        EZ = !!on;
        try {
            localStorage.setItem('radiomap.ez', EZ ? '1' : '');
        } catch {
        }
        if (EZ) lastView = easyView; else if (lastView === easyView) lastView = null;
        applyFilters();
    }

    function easyView() {
        lastView = easyView;
        sel = -1;
        tagSel = [];
        $$('#title').textContent = tr('easy_speech');
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        const scored = [], uns = [];
        const heard = new Set(listened().map(([i]) => i));
        for (let i = 0; i < N; i++) {
            if (!passFilters(i) || !isTalkSt(i) || !isGlossLang(i)) continue;
            const s = easyScore(i);
            if (s != null) scored.push({i, s});
            else if (heard.has(i)) uns.push({i, s: null});
        }
        scored.sort((a, b) => b.s - a.s);
        const rest = uns.slice(0, 30), rows = scored.concat(rest);
        hits = rows.map(h => ({i: h.i, s: h.s || 0}));
        hitSet = new Set(hits.map(h => h.i));
        setSource(hits.map(h => h.i), 'easy speech');
        $$('#meta').textContent = scored.length
            ? `${tr('stations_count', {n: scored.length})} · ${tr('stored_on_device')}`
            : tr('easy_empty');
        $$('#list').innerHTML = rows.map(h => rowHTML(h.i, h.s != null ? `<span class="pill">${esc(tr('easy'))} ${Math.round(h.s * 100)}%</span>` : '<span class="pill">—</span>')).join('')
            || `<div class="sub" style="padding:8px 14px">${esc(tr('easy_no_match'))}</div>`;
        openSheet();
        const f = hits.find(h => onmap(h.i));
        if (f) centerOn(f.i, Math.max(sc, 1500));
        draw();
    }

    async function setCV(on) {
        if (on) await loadSeed();
        CV = on;
        try {
            localStorage.setItem('radiomap.cv', on ? '1' : '');
        } catch {
        }
        if (on) {
            lastView = cleanView;
        } else if (lastView === cleanView) lastView = null;
        applyFilters();
    }

// ranked list: stations whose measured sound scores as clean voice, with all other filters applied
    async function cleanView() {
        lastView = cleanView;
        await loadSeed();
        sel = -1;
        tagSel = [];
        $$('#title').innerHTML = ICO_MIC + ' ' + esc(tr('clean_voice'));
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        const out = [];
        for (let i = 0; i < N; i++) {
            if (!passFilters(i)) continue;
            const v = stationProfile(i);
            if (v) out.push({i, c: cleanOf(v)});
        }
        out.sort((a, b) => b.c - a.c);
        hits = out.slice(0, 60);
        hitSet = new Set(hits.map(h => h.i));
        setSource(hits.map(h => h.i), 'clean voice');
        $$('#meta').textContent = tr('clean_voice_meta', {n: out.length, min: Math.round(CLEAN.MIN * 100), p: profiledCount()});
        $$('#list').innerHTML = hits.map(h => rowHTML(h.i, `<span class="pill">${esc(tr('clean_voice'))} ${Math.round(h.c * 100)}%</span>`)).join('') || `<div class="sub" style="padding:8px 14px">${esc(tr('clean_voice_empty'))}</div>`;
        openSheet();
        const f = hits.find(h => onmap(h.i));
        if (f) centerOn(f.i, Math.max(sc, 1500));
        draw();
    }

    let snd = null, ae = null, rg = null, sess = null, seedP = null, seedLoading = null;
    const nativeHLS = !!(elP.canPlayType && (elP.canPlayType('application/vnd.apple.mpegurl') || elP.canPlayType('audio/mpegurl')));
    let forceHlsJs = false;   // tests can force the hls.js path in a browser that also has native HLS
    let HlsLib = null, hlsInst = null, hlsLoading = null;

    function stopHls() {
        if (hlsInst) {
            try {
                hlsInst.destroy();
            } catch {
            }
            hlsInst = null;
        }
    }

    function loadHlsScript() {
        if (HlsLib || (HlsLib = window.Hls)) return Promise.resolve(HlsLib);
        if (hlsLoading) return hlsLoading;
        hlsLoading = new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = new URL('scripts/hls.min.js?v=' + ((window.RM_H && RM_H['scripts/hls.min.js']) || window.RM_V || 'dev'), location.href).href;
            s.onload = () => {
                HlsLib = window.Hls;
                res(HlsLib);
            };
            s.onerror = () => {
                hlsLoading = null;
                rej(new Error('hls.js failed to load'));
            };
            document.head.appendChild(s);
        });
        return hlsLoading;
    }

    function hlsFatal(data, Hls) {
        const status = data && data.response && (data.response.code || data.response.status);
        if (status === 404 || status === 410) return ERR.NOT_FOUND;
        if (status === 451) return ERR.GEO;
        if (status === 401 || status === 403) return ERR.DENIED;
        if (!navigator.onLine) return ERR.OFFLINE;
        if (data && Hls && data.type === Hls.ErrorTypes.NETWORK_ERROR) return ERR.NETWORK;   // drop / timeout / CORS: never skip
        if (data && Hls && data.type === Hls.ErrorTypes.MEDIA_ERROR) return ERR.UNSUPPORTED;
        return ERR.UNKNOWN;
    }

// Flagged streams: a static flagged.json (built from Sentry stream-health events) is shown
// with a yellow warning only. Flagged stations stay fully playable; auto-skip is unchanged.
    let FLAGGED = {};

    function flagInfo(i) {
        const u = i >= 0 && UUID[i];
        return (u && FLAGGED[u]) || null;
    }

    function flagTip(i) {
        const f = flagInfo(i);
        if (!f) return '';
        const n = f.fails || 0, last = f.last || '';
        return `${f.reason || 'stream failures'} · ${n} fail${n === 1 ? '' : 's'}${last ? ' · last seen ' + last : ''}`;
    }

    function flagMark(i) {
        const tip = flagTip(i);
        if (!tip) return '';
        return `<span class="flagwarn" title="${esc(tip)}" aria-label="${esc(tip)}">⚠️</span>`;
    }

    function flagLabel(i, name, max) {
        const n = name == null ? names[i] : name;
        const t = max && n.length > max ? n.slice(0, max - 1) + '…' : n;
        return flagInfo(i) ? '⚠️ ' + t : t;
    }

    function setPname(name, i) {
        const el = $$('#pname');
        if (!el) return;
        el.innerHTML = esc(name) + (i >= 0 ? flagMark(i) : '');
        const line = $('#pflag');
        if (line) {
            const tip = i >= 0 ? flagTip(i) : '';
            line.textContent = tip;
            line.hidden = !tip;
        }
    }

    function applyFlagged() {
        for (const row of document.querySelectorAll('#list .row[data-i]')) {
            const i = +row.dataset.i, nm = row.querySelector('.nm');
            if (!nm) continue;
            const sub = nm.querySelector('.sub');
            const w = nm.querySelector('.flagwarn'), html = flagMark(i);
            if (html) {
                const tmp = document.createElement('template');
                tmp.innerHTML = html;
                const el = tmp.content.firstChild;
                if (w) w.replaceWith(el); else if (sub) nm.insertBefore(el, sub); else nm.appendChild(el);
            } else if (w) w.remove();
        }
        if (coreRef) drawPlayer(coreRef.state);
        draw();
    }

    function setFlagged(map) {
        FLAGGED = (map && typeof map === 'object' && !Array.isArray(map)) ? (map.stations || map) : {};
        applyFlagged();
    }

    function loadFlagged() {
        const v = (window.RM_H && RM_H['flagged.json']) || window.RM_V || 'dev';
        return fetch(new URL('flagged.json?v=' + v, location.href).href).then(r => r.ok ? r.json() : null).then(j => {
            if (!j) return;
            FLAGGED = (j.stations && typeof j.stations === 'object') ? j.stations : (typeof j === 'object' && !Array.isArray(j) ? j : {});
            applyFlagged();
        }).catch(() => {
        });
    }

    function streamSession() {
        try {
            let s = sessionStorage.getItem('radiomap.ss');
            if (!s) {
                s = Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
                sessionStorage.setItem('radiomap.ss', s);
            }
            return s;
        } catch (e) {
            return streamSession._m || (streamSession._m = Math.random().toString(36).slice(2, 10));
        }
    }

    const streamSent = new Set();

    function streamNote(outcome, i, reason) {
        if (i == null || i < 0) return;
        const uuid = UUID[i];
        if (!uuid || String(uuid).indexOf('custom:') === 0) return;
        const key = playSeq + ':' + outcome + ':' + i;
        if (streamSent.has(key)) return;
        streamSent.add(key);
        if (!(window.Sentry && Sentry.captureMessage)) return;
        try {
            Sentry.captureMessage(outcome === 'success' ? 'stream_success' : 'stream_failure', {
                level: outcome === 'success' ? 'info' : 'warning',
                fingerprint: ['stream-health', outcome === 'success' ? 'success' : 'failure'],
                tags: {
                    stream_event: '1',
                    stream_outcome: outcome === 'success' ? 'success' : 'failure',
                    station_uuid: String(uuid),
                    stream_reason: String(reason || (outcome === 'success' ? 'sound' : 'failed')),
                    stream_session: streamSession(),
                    ...testAttr()
                }
            });
        } catch (e) {
        }
    }

// Usage listen time: audible seconds only (audio.currentTime advancing). No extra background
// timers — progress comes from the media timeupdate the player already runs, with a catch-up
// from currentTime on the existing flush points (tick / hide / pause / station change).
    let listenAcc = null, lastListen = null, listenSent = [];
    const LISTEN_BATCH_S = 30;

    function listenFg() {
        return !pageHidden();
    }

// Automated runs (headless Chrome, webdriver, loopback dev server, ?test=1) are tagged test=1 (index.html sets window.RM_TEST);
// the hourly trending job filters them out. Real visitors send no test attribute at all.
    const testAttr = () => (window.RM_TEST ? {test: '1'} : {});

    function listenTags(i, fg) {
        const custom = !(i >= 0) || !UUID[i] || String(UUID[i]).indexOf('custom:') === 0;
        const lang = (i >= 0 && i < N && LI[i] && LI[i].length) ? (LANGV[LI[i][0]] || '') : '';
        const country = (i >= 0 && i < N) ? (cc[i] || '') : '';
        const codecName = (typeof CODEC !== 'undefined' && typeof codec !== 'undefined' && i >= 0 && i < N && CODEC[codec[i]]) || '';
        const name = (i >= 0 && names[i] && !custom) ? String(names[i]).slice(0, 80) : '';
        return {
            station_uuid: custom ? '' : String(UUID[i]),
            station_name: name,
            language: lang,
            country: country,
            codec: codecName,
            env: window.RMApp ? 'android-app' : 'web',
            fgbg: fg ? 'fg' : 'bg'
        };
    }

    function listenCatchUp() {
        const a = listenAcc;
        if (!a || !audio || audio.paused) return;
        const t = audio.currentTime;
        if (!(t > 0)) return;
        if (a.tMedia >= 0) {
            const dt = t - a.tMedia;
            if (dt > 0 && dt < 3600) a.secs += dt;
        }
        a.tMedia = t;
    }

    function listenFlush(end) {
        const a = listenAcc;
        if (!a) return;
        listenCatchUp();
        const add = a.secs - a.flushed;
        a.flushed = a.secs;
        if (add >= 0.25 && a.id >= 0 && UUID[a.id] && String(UUID[a.id]).indexOf('custom:') !== 0) {
            const rec = Object.assign({ev: 'listen_s', s: Math.round(add * 10) / 10, id: a.id}, listenTags(a.id, a.fg));
            lastListen = rec;
            listenSent.push(rec);
            if (listenSent.length > 20) listenSent.splice(0, listenSent.length - 20);
            try {
                diag.push('listen', rec);
            } catch (e) {
            }
            try {
                if (window.Sentry && Sentry.metrics && Sentry.metrics.distribution)
                    Sentry.metrics.distribution('listen_s', rec.s, {
                        unit: 'second', attributes: Object.assign({
                            station_uuid: rec.station_uuid, station_name: rec.station_name, language: rec.language,
                            country: rec.country, codec: rec.codec, env: rec.env, fgbg: rec.fgbg
                        }, testAttr())
                    });
                else if (window.Sentry && Sentry.metrics && Sentry.metrics.count)
                    Sentry.metrics.count('listen_s', rec.s, {
                        attributes: Object.assign({
                            station_uuid: rec.station_uuid, station_name: rec.station_name, language: rec.language,
                            country: rec.country, codec: rec.codec, env: rec.env, fgbg: rec.fgbg
                        }, testAttr())
                    });
            } catch (e) {
            }
        }
        if (end) listenAcc = null;
    }

    function listenOnPlay(i) {
        if (listenAcc && listenAcc.id !== i) listenFlush(true);
        if (!listenAcc || listenAcc.id !== i)
            listenAcc = {id: i, tMedia: -1, secs: 0, flushed: 0, fg: listenFg()};
    }

    function listenNoteProgress() {
        const a = listenAcc;
        if (!a || !audio || audio.paused) return;
        const id = core && core.state ? core.state.id : -1;
        if (id >= 0 && a.id !== id) {
            listenFlush(true);
            listenOnPlay(id);
        }
        const cur = listenAcc;
        if (!cur || audio.paused) return;
        const t = audio.currentTime, fg = listenFg();
        if (cur.fg !== fg) {
            listenCatchUp();
            listenFlush(false);
            if (listenAcc) listenAcc.fg = fg;
        }
        const b = listenAcc;
        if (!b) return;
        if (b.tMedia >= 0) {
            const dt = t - b.tMedia;
            if (dt > 0.05 && dt < 5) b.secs += dt;
        }
        if (t > 0) b.tMedia = t;
        if (b.secs - b.flushed >= LISTEN_BATCH_S) listenFlush(false);
    }

    function listenOnHidden() {
        if (!listenAcc) return;
        listenCatchUp();
        listenFlush(false);
        if (listenAcc) listenAcc.fg = false;
    }

    function listenOnVisible() {
        if (!listenAcc) return;
        listenCatchUp();
        listenFlush(false);
        if (listenAcc) listenAcc.fg = true;
    }

// Time-to-first-sound: from the user tapping play/skip/next/prev/list-row (hal.play) to the first
// audible output. Same rule on every path (plain, CORS, hls.js, native HLS): currentTime has moved
// forward, or — when a Web Audio analyser is already attached — the first non-silent frame.
    let ttfs = null, lastTtfs = null;

    function ttfsTags(i) {
        const codecName = (typeof CODEC !== 'undefined' && typeof codec !== 'undefined' && i >= 0 && CODEC[codec[i]]) || 'unknown';
        return {
            env: window.RMApp ? 'app' : 'web',
            transport: (i >= 0 && isHls(i)) ? 'hls' : 'direct',
            proxied: APPX ? 'yes' : 'no',
            codec: codecName
        };
    }

    function ttfsNotePlay(i) {
        if (ttfs && !ttfs.done && ttfs.id === i) {
            ttfs.seq = playSeq;
            return;
        }   // playlist resolve / retry of the same tap
        if (ttfs && !ttfs.done) ttfsFinish('superseded');
        ttfs = {t0: performance.now(), seq: playSeq, id: i, done: false, tags: ttfsTags(i)};
    }

    function ttfsFinish(outcome) {
        if (!ttfs || ttfs.done) return;
        ttfs.done = true;
        const ms = Math.max(0, Math.round(performance.now() - ttfs.t0));
        const rec = Object.assign({ev: 'ttfs', ms, outcome, id: ttfs.id}, ttfs.tags);
        lastTtfs = rec;
        try {
            diag.push('ttfs', rec);
        } catch (e) {
        }
        try {
            const attrs = Object.assign({
                outcome,
                env: rec.env,
                transport: rec.transport,
                proxied: rec.proxied,
                codec: rec.codec
            }, testAttr());
            if (window.Sentry && Sentry.metrics && Sentry.metrics.distribution)
                Sentry.metrics.distribution('ttfs_ms', ms, {unit: 'millisecond', attributes: attrs});
            else if (window.Sentry && Sentry.captureEvent)
                Sentry.captureEvent({
                    message: 'ttfs_ms',
                    level: 'info',
                    tags: attrs,
                    measurements: {ttfs_ms: {value: ms, unit: 'millisecond'}}
                });
        } catch (e) {
        }
        try {
            if (outcome === 'sound') streamNote('success', ttfs.id, 'sound');
            else if (outcome === 'error') streamNote('failure', ttfs.id, (core && core.state && ERRTXT[core.state.err]) || 'failed');
        } catch (e) {
        }
    }

    function ttfsSilent() {
        const an = (typeof visAn !== 'undefined' && visAn) || (snd && snd.analyser && snd.analyser());
        if (!an || typeof an.getByteTimeDomainData !== 'function') return null;   // no analyser: fall back to currentTime
        const n = an.fftSize || 2048, buf = new Uint8Array(n);
        try {
            an.getByteTimeDomainData(buf);
        } catch (e) {
            return null;
        }
        let min = 255, max = 0;
        for (let i = 0; i < buf.length; i++) {
            const v = buf[i];
            if (v < min) min = v;
            if (v > max) max = v;
        }
        return (max - min) < 8;   // true = silence, false = audible, null = unknown
    }

    function ttfsPoll() {
        if (!ttfs || ttfs.done || ttfs.seq !== playSeq) return;
        const silent = ttfsSilent();
        if (silent === false) {
            ttfsFinish('sound');
            return;
        }
        const aePlaying = !!(typeof ae !== 'undefined' && ae && ae.playing());
        const t = aePlaying ? ae.currentTime() : (audio && !audio.paused ? audio.currentTime : 0);
        if (silent === null && (aePlaying || !audio.paused) && t > 0 && core && core.state && (core.state.state === 'playing' || core.state.state === 'loading')) ttfsFinish('sound');
    }

    function useEl(el, url, seq, i, noAe) {
        stopHls();
        if (typeof ae !== 'undefined' && ae) ae.stop();
        if (el !== audio) {
            const o = audio;
            audio = el;
            o.pause();
            o.removeAttribute('src');
            o.load();
        }
        const start = () => audio.play().catch(err => {
            if (seq !== playSeq) return;
            if (window.SysLog) window.SysLog.w('PLAY', '<audio>.play() rejected: ' + (err && err.name || err));
            if (err.name === 'NotAllowedError') {
                core.pause();
                $$('#np').textContent = '▶ ' + tr('tap_play_autoplay');
            }
            /* other rejections are followed by an 'error' event, classified there */
        });
        const wantHls = i >= 0 && isHls(i);
        if (wantHls && (!nativeHLS || forceHlsJs)) {
            audio.removeAttribute('src');
            loadHlsScript().then(Hls => {
                if (seq !== playSeq) return;
                if (!Hls || !Hls.isSupported()) {
                    audio.src = url;
                    start();
                    return;
                }   // last resort: the element itself
                const inst = new Hls({enableWorker: true, maxBufferLength: 30});
                inst.on(Hls.Events.ERROR, (_, data) => {
                    if (seq !== playSeq || inst !== hlsInst) return;
                    if (!data.fatal) return;
                    if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                        try {
                            inst.recoverMediaError();
                            return;
                        } catch {
                        }
                    }
                    if (core.state.id >= 0) core.onError(hlsFatal(data, Hls));
                });
                inst.on(Hls.Events.MANIFEST_PARSED, () => {
                    if (seq === playSeq) start();
                });
                inst.loadSource(url);
                inst.attachMedia(audio);
                hlsInst = inst;
            }).catch(() => {
                if (seq === playSeq && core.state.id >= 0) core.onError(ERR.UNSUPPORTED);
            });
            return;
        }
        if (!noAe && el === elX && typeof ae !== 'undefined' && ae && ae.enabled() && snd && snd.running()) {
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
            startFocusAnchor();
            ae.start(url, {
                onPlaying: info => {
                    if (seq !== playSeq) return;
                    console.debug('radiomap: audio_engine.wasm playing', info.rate + 'Hz', info.ch + 'ch');
                    core.onPlaying();
                    sndBegin();
                    ttfsPoll();
                },
                onProgress: () => {
                    if (seq !== playSeq) return;
                    if (core.state.id >= 0 && core.state.state === 'loading') core.onPlaying();
                    ttfsPoll();
                    listenNoteProgress();
                },
                onMeta: title => {
                    if (seq !== playSeq || !title) return;
                    const clean = String(title).trim();
                    if (!clean || clean === names[i]) return;
                    console.debug('radiomap: ICY StreamTitle:', clean);
                    if (clean !== liveTrackTitle || i !== liveTrackStation) {
                        liveTrackTitle = clean;
                        liveTrackStation = i;
                        recordPlayedSong(clean, i);
                        if (core && core.state) drawNpStatus(core.state);
                    }
                },
                onFallback: reason => {
                    if (seq !== playSeq || halStopping) return;
                    stopFocusAnchor();
                    console.debug('radiomap: audio_engine fallback -> <audio>', reason);
                    if (reason === 'fetch-cors') {
                        useEl(elP, hal.url(i), seq, i, true);
                    } else {
                        useEl(elX, url, seq, i, true);
                    }
                },
                onEnded: () => {
                    if (seq !== playSeq || halStopping) return;
                    stopFocusAnchor();
                    if (core.state.state === 'playing') core.onError(ERR.NETWORK);
                }
            });
            return;
        }
        audio.src = url;
        start();
    }

    // Silent-WAV <audio> anchor so Web Audio (audio_engine.wasm) claims OS Audio Focus
    // (pauses Spotify/YouTube/other apps on Android & iOS) and activates lock-screen MediaSession.
    let focusEl = null, focusUrl = null, focusStopping = false;
    function ensureFocusAnchor() {
        if (focusEl) return focusEl;
        const sr = 8000, secs = 2, samples = sr * secs, dataLen = samples * 2;
        const buf = new ArrayBuffer(44 + dataLen);
        const dv = new DataView(buf);
        const wStr = (off, s) => { for (let k = 0; k < s.length; k++) dv.setUint8(off + k, s.charCodeAt(k)); };
        wStr(0, 'RIFF'); dv.setUint32(4, 36 + dataLen, true); wStr(8, 'WAVE');
        wStr(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
        dv.setUint16(22, 1, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true);
        dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
        wStr(36, 'data'); dv.setUint32(40, dataLen, true);
        // 1-LSB sub-audible dither (-90 dBFS, played at volume=0.01 -> -130 dBFS) so Chromium's
        // AudioStreamMonitor treats the element as audible and requests AUDIOFOCUS_GAIN.
        for (let k = 0; k < samples; k++) dv.setInt16(44 + k * 2, (k & 1) ? 1 : -1, true);
        focusUrl = URL.createObjectURL(new Blob([buf], {type: 'audio/wav'}));
        focusEl = new Audio(focusUrl);
        focusEl.loop = true;
        focusEl.preload = 'auto';
        focusEl.volume = 0.01;
        focusEl.setAttribute('playsinline', '');
        focusEl.addEventListener('pause', () => {
            if (focusStopping || halStopping) return;
            if (typeof core !== 'undefined' && core && core.state &&
                (core.state.state === 'playing' || core.state.state === 'loading')) {
                core.pause();
            }
        });
        return focusEl;
    }
    function startFocusAnchor() {
        try {
            const el = ensureFocusAnchor();
            focusStopping = false;
            const p = el.play();
            if (p && p.catch) p.catch(() => {});
        } catch {}
    }
    function stopFocusAnchor() {
        if (!focusEl) return;
        focusStopping = true;
        try { focusEl.pause(); } catch {}
    }


    let lastInsecureModalSeq = -1;
    function closeInsecureAppModal() {
        const el = document.getElementById('insecure-modal-backdrop');
        if (el) el.remove();
    }
    function showInsecureAppModal(stationId) {
        if (lastInsecureModalSeq === playSeq) return;
        lastInsecureModalSeq = playSeq;
        closeInsecureAppModal();
        const stName = (stationId >= 0 && names[stationId]) ? names[stationId] : 'This station';
        const backdrop = document.createElement('div');
        backdrop.id = 'insecure-modal-backdrop';
        const card = document.createElement('div');
        card.id = 'insecure-modal';
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-modal', 'true');

        const closeBtn = document.createElement('button');
        closeBtn.className = 'im-close';
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Close');
        closeBtn.textContent = '✕';
        closeBtn.onclick = closeInsecureAppModal;

        const badge = document.createElement('div');
        badge.className = 'im-badge';
        badge.textContent = 'HTTP-only stream';

        const title = document.createElement('h3');
        title.className = 'im-title';
        title.textContent = stName;

        const body = document.createElement('p');
        body.className = 'im-body';
        body.textContent = 'This station streams over plain HTTP, which web browsers block on HTTPS sites. Install the Radio Map Android app to play HTTP-only stations.';

        const actions = document.createElement('div');
        actions.className = 'im-actions';

        const installLink = document.createElement('a');
        installLink.className = 'im-btn-primary';
        installLink.href = 'https://play.google.com/store/apps/details?id=io.zeroultra.radiomap';
        installLink.target = '_blank';
        installLink.rel = 'noopener';
        installLink.textContent = 'Get Android App';

        const nextBtn = document.createElement('button');
        nextBtn.className = 'im-btn-secondary';
        nextBtn.type = 'button';
        nextBtn.textContent = 'Next Station';
        nextBtn.onclick = () => {
            closeInsecureAppModal();
            if (typeof core !== 'undefined' && core) core.next();
        };

        actions.appendChild(installLink);
        actions.appendChild(nextBtn);
        card.appendChild(closeBtn);
        card.appendChild(badge);
        card.appendChild(title);
        card.appendChild(body);
        card.appendChild(actions);
        backdrop.appendChild(card);
        backdrop.addEventListener('click', e => { if (e.target === backdrop) closeInsecureAppModal(); });
        document.body.appendChild(backdrop);
    }

    const hal = {
        url: i => urls[i],
        nowMs: () => Date.now(),   // wall-clock timestamps: background time is counted even when timers are throttled
        setTimer: (ms, fn) => setTimeout(fn, ms), clearTimer: h => clearTimeout(h),
        play(i, url) {
            const seq = ++playSeq;
            liveTrackTitle = '';
            liveTrackStation = i;
            ttfsNotePlay(i);
            listenOnPlay(i);
            halStopping = false;
            sndEnd();
            const ci = i >= N ? CUST.get(i) : null;
            if (ci && !ci.res) {   // custom address: follow playlists/pages first (4 s at most); the previous station stops right away
                stopHls();
                elP.pause();
                elX.pause();
                resolveStream(ci.u).then(r => {
                    if (seq !== playSeq) return;
                    ci.res = r.url;
                    urls[i] = r.url;
                    if (r.name) renameCustom(i, r.name); else if (coreRef) drawPlayer(coreRef.state);
                    hal.play(i, r.url);
                });
                return;
            }
            const gf = !!(rg && rg.on()) || mapMode === 'vis', key = UUID[i], el = snd ? snd.choose(key, url, gf) : elP;
            useEl(el, el === elX ? snd.xurl(url) : url, seq, i);
            // unknown CORS: probe in the background; if it allows CORS and audio has not started yet, switch before the first sound
            if (snd && el === elP && snd.unknown(key, url, gf)) snd.probe(key, url).then(ok => {
                if (ok && seq === playSeq && audio === elP && (core.state.state === 'loading' || (rg && rg.on())) && snd.running()) {
                    console.debug('radiomap: CORS ok, analysing', names[i]);
                    useEl(elX, snd.xurl(url), seq, i);
                }
                if (!ok && gf) rgNo.add(key);
                if (rg) rg.update();
            });
        },
        stop() {
            playSeq++;
            halStopping = true;
            stopFocusAnchor();
            sndEnd();
            stopHls();
            if (typeof ae !== 'undefined' && ae) ae.stop();
            for (const el of [elP, elX]) {
                el.pause();
                el.removeAttribute('src');
                el.load();
            }
        },
        persist(i, d) {
            const r = rec(i);
            if (r.s < SND.LONG_S && r.s + d.secs >= SND.LONG_S) askPersist('long listen');
            r.s = Math.round((r.s + d.secs) * 10) / 10;
            r.n += d.plays;
            r.k += d.skips;
            r.t = d.t;
            if (pageHidden()) saveNow(); else saveStats();
        },
        nowPlaying(st) {
            if (st.state === 'failed') {
                ttfsFinish('error');
                streamNote('failure', st.id, ERRTXT[st.err] || 'failed');
                if (st.err === ERR.INSECURE && !window.RMApp) showInsecureAppModal(st.id);
            }
            if (st.state === 'paused' || st.state === 'stopped' || st.state === 'failed') listenFlush(true);
            playing = st.state === 'stopped' ? -1 : st.id;
            if (st.state === 'stopped') {
                liveTrackTitle = '';
                liveTrackStation = -1;
            }
            const i = st.id;
            drawNpStatus(st);
            drawPlayer(st);
            $$('#npc').style.display = st.state === 'stopped' ? 'none' : '';
            $$('#nptog').textContent = st.state === 'playing' || st.state === 'loading' || st.state === 'retrying' ? '❚❚' : '▶';
            drawNpHeart();
            drawSnd();
            drawRgBtn();
            if (rg) rg.update();
            const b = $('#bplay');
            if (b && sel >= 0 && $$('#title').textContent === names[sel]) b.textContent = playing === sel && st.state !== 'paused' ? '■ ' + tr('stop') : '▶ ' + tr('play');
            if ('mediaSession' in navigator) {
                const ms = navigator.mediaSession;
                if (st.state !== 'stopped' && (!ms.metadata || ms.metadata.title !== names[i])) ms.metadata = new MediaMetadata({
                    title: names[i],
                    artist: [CNAME[cc[i]] || cc[i], ...stationTags(i).slice(0, 2).map(t => TAGS[t])].filter(Boolean).join(' · '),
                    album: 'Radio Map' + (st.label ? ' · ' + st.label : ''),
                    artwork: [{src: ICON192, sizes: '192x192', type: 'image/png'}, {
                        src: ICON,
                        sizes: '512x512',
                        type: 'image/png'
                    }]
                });
                if (st.state === 'stopped') ms.metadata = null;
                ms.playbackState = st.state === 'playing' || st.state === 'loading' ? 'playing' : st.state === 'stopped' ? 'none' : 'paused';
            }
            if (window.RMApp && RMApp.setPlayback) {
                try {
                    const liked = i >= 0 && !!(stats.stations[UUID[i]] || {}).h;
                    const artist = i >= 0 ? [CNAME[cc[i]] || cc[i], ...stationTags(i).slice(0, 2).map(t => TAGS[t])].filter(Boolean).join(' · ') : '';
                    RMApp.setPlayback(JSON.stringify({
                        state: st.state,
                        title: i >= 0 ? (names[i] || '') : '',
                        artist,
                        liked,
                        id: i,
                        pos: st.pos,
                        len: st.len
                    }));
                } catch (e) {
                    try {
                        diag.push('app', {ev: 'playback-push-fail', d: String(e)});
                    } catch {
                    }
                }
            }
            document.querySelectorAll('#list .row.playing').forEach(r => r.classList.remove('playing'));
            if (playing >= 0) document.querySelectorAll(`#list .row[data-i="${playing}"]`).forEach(r => r.classList.add('playing'));
            draw();
        },
    };
    const core = RadioCore(hal);
    coreRef = core;
    if (pendingSrc) core.setSource(...pendingSrc);
// fallback queue when there is no list: hearted stations (most listened first), then the rest of history by listen time
    core.setFallback(() => {
        const L = Object.entries(stats.stations).map(([u, r]) => [uidx.get(u), r]).filter(x => x[0] !== undefined);
        const hearts = L.filter(x => x[1].h).sort((a, b) => b[1].s - a[1].s),
            rest = L.filter(x => !x[1].h && x[1].s > 0).sort((a, b) => b[1].s - a[1].s);
        return hearts.concat(rest).map(x => x[0]).filter(i => passQF(i));
    });

    function play(i) {
        core.playId(i);
    }

    function stop() {
        core.stop();
    }

    onAudio('playing', () => {
        core.onPlaying();
        sndBegin();
        ttfsPoll();
    });
    for (const ev of ['waiting', 'stalled']) onAudio(ev, () => core.onStalled());
// 'stalled' / 'waiting' can fire while audio keeps flowing (MSE / hls.js, slow segment fetches) and no new 'playing'
// follows, which left the player on '… Connecting'. So the playing state also follows real progress of the active
// element: currentTime moving forward while not paused = playing. Same rule for every path (plain, CORS, hls.js, native HLS).
    {
        let lastT = -1;
        onAudio('timeupdate', () => {
            const t = audio.currentTime;
            if (!audio.paused && lastT >= 0 && t > lastT && core.state.id >= 0 && core.state.state === 'loading') core.onPlaying();
            lastT = t;
            ttfsPoll();
            listenNoteProgress();
        });
        for (const ev of ['emptied', 'loadstart']) onAudio(ev, () => {
            lastT = -1;
            if (listenAcc) listenAcc.tMedia = -1;
        });
    }
    onAudio('pause', () => {
        if (!halStopping && core.state.state === 'playing') core.pause();
    });   // paused by the OS / another app
    onAudio('ended', () => {
        if (!halStopping && core.state.state === 'playing') core.onError(ERR.NETWORK);
    });   // a live stream ending = dropped connection
    onAudio('error', async () => {
        if (halStopping || !audio.getAttribute('src')) return;
        const seq = playSeq, id = core.state.id;
        if (audio === elX) {   // CORS element failed (e.g. CORS on the probe but not on the media request): never an error for the core,
            console.debug('radiomap: CORS playback failed, plain element', names[id]);
            snd.fail(UUID[id]);
            sndEnd();
            useEl(elP, hal.url(id), seq, id);
            return;
        }   // just play it plainly
        const code = await classify(hal.url(id), audio.error ? audio.error.code : 0);
        console.debug('radiomap: stream error', names[id], 'media', audio.error && audio.error.code, '->', Object.keys(ERR).find(k => ERR[k] === code), seq === playSeq ? '' : '(stale)');
        if (seq === playSeq && core.state.id === id) core.onError(code);
    });
    addEventListener('online', () => core.onOnline());
    document.addEventListener('visibilitychange', () => {
        if (pageHidden()) {
            core.onHidden();
            listenOnHidden();
            saveNow();
        } else {
            listenOnVisible();
            core.onVisible();
            draw();
        }
    });
    addEventListener('pagehide', () => {
        core.onHidden();
        listenOnHidden();
        saveNow();
    });
    setInterval(() => {
        core.tick();
        listenCatchUp();
        if (listenAcc && listenAcc.secs - listenAcc.flushed >= LISTEN_BATCH_S) listenFlush(false);
    }, 15000);
    if ('mediaSession' in navigator) {
        const H = {
            play: () => core.resume(),
            pause: () => core.pause(),
            stop: () => core.stop(),
            nexttrack: () => core.next(),
            previoustrack: () => core.prev()
        };
        for (const [a, f] of Object.entries(H)) try {
            navigator.mediaSession.setActionHandler(a, f);
        } catch {
        }
        for (const a of ['seekbackward', 'seekforward', 'seekto']) try {
            navigator.mediaSession.setActionHandler(a, null);
        } catch {
        }
    }

    window.__rmAppMedia = a => {
        try {
            if (a === 'play' || a === 'resume') core.resume();
            else if (a === 'pause') core.pause();
            else if (a === 'toggle') core.toggle();
            else if (a === 'next') core.next();
            else if (a === 'prev') core.prev();
            else if (a === 'like' || a === 'heart') toggleHeart(core.state.id);
            else if (a === 'stop') core.stop();
        } catch (e) {
            try {
                diag.push('app', {ev: 'media', d: String(e)});
            } catch {
            }
        }
    };
    window.__rmAppDuck = on => {
        try {
            const v = on ? 0.3 : 1;
            elP.volume = v;
            elX.volume = v;
            if (typeof ae !== 'undefined' && ae) ae.setVolume(v);
        } catch {
        }
    };


    function sndBegin() {
        if (!snd || audio !== elX || pageHidden()) return;
        const id = core.state.id;
        if (id < 0) return;
        const key = UUID[id];
        if (sess && sess.key === key && snd.active() === key) return;
        const r = rec(id);
        if ((r.ps || 0) >= SND.MAX_STATION_S) {
            sess = {i: id, key, done: true};
            drawSnd();
            return;
        }
        sess = {
            i: id,
            key,
            p0: r.p ? b64d(r.p) : null,
            ps0: Math.min(r.ps || 0, SND.MAX_STATION_S),
            vec: null,
            secs: 0,
            saved: 0
        };
        snd.start(key).then(ok => {
            if (!ok && sess && sess.key === key) sess.done = true;
            drawSnd();
        });
    }

    function sndEnd() {
        if (snd) snd.stop();
        if (sess && !sess.done) saveStats();
        sess = null;
    }

    function sndSnap(key, res, vec, kind) {
        if (!sess || sess.key !== key) return;
        const secs = res[0];
        if (secs < 2) return;
        const r = rec(sess.i), w0 = sess.p0 ? sess.ps0 : 0, m = new Int8Array(32);
        for (let j = 0; j <= SND_CLEAN; j++) m[j] = Math.round(((sess.p0 ? sess.p0[j] : 0) * w0 + vec[j] * secs) / (w0 + secs));
        m[31] = Math.min(127, Math.round((w0 + secs) / 2));
        r.p = b64e(m);
        r.ps = Math.round(w0 + secs);
        if (secs <= 6.5) r.f = b64e(vec);
        sess.vec = vec;
        sess.res = res;
        sess.secs = secs;
        if (kind === 'final' || secs - sess.saved >= SND.SAVE_EVERY_S) {
            sess.saved = secs;
            saveStats();
        }
        if (secs >= SND.MAX_LISTEN_S || w0 + secs >= SND.MAX_STATION_S) {
            snd.stop();
            sess.done = true;
        }   // battery budget: enough audio for this station
        drawSnd();
    }

    function stationProfile(i) {
        if (sess && sess.i === i && sess.vec) return sess.vec;
        const r = stats.stations[UUID[i]];
        if (r && r.p) {
            const v = b64d(r.p);
            if (v) return v;
        }
        return seedP ? seedP.get(UUID[i]) || null : null;
    }

    function loadSeed() {
        if (seedP || seedLoading) return seedLoading || Promise.resolve();
        return seedLoading = bytesFrom('bin/sound_seed.bin.gz', 'sseed').then(gunzip).then(b => {
            const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), m = new Map();
            if (String.fromCharCode(...b.subarray(0, 4)) !== 'RMSP') throw new Error('bad sound seed');
            const n = dv.getUint32(8, true);
            for (let k = 0; k < n; k++) {
                const o = 12 + k * 48,
                    h = [...b.subarray(o, o + 16)].map(x => x.toString(16).padStart(2, '0')).join('');
                m.set(`${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`, new Int8Array(b.buffer, b.byteOffset + o + 16, 32));
            }
            seedP = m;
            if (CV) rebuildMask();
        }).catch(e => {
            console.warn('radiomap: no sound seed', e);
            seedP = new Map();
        });
    }

// sound preference from listen time (z = q / 64 per dim); null until something long enough has been profiled
    function soundTaste() {
        const f = new Float32Array(SND_D), now = Date.now() / 1000;
        let any = false;
        for (const [u, r] of Object.entries(stats.stations)) {
            const p = (r.p ? b64d(r.p) : null) || (seedP && seedP.get(u)) || null, fi = r.f ? b64d(r.f) : null;
            if (!p && !fi) continue;   // offline seed profile until the device has measured its own
            const decay = Math.pow(0.5, Math.max(0, now - (r.t || now)) / 86400 / 30), s = r.s || 0,
                n = Math.max(1, r.n || 0);
            let w = 0, v = p, mask = null;
            if (s >= SND.LONG_S) w = SND.W_LONG * Math.log1p(s / 60);
            else if ((r.k || 0) >= 1 && s / n < SND.SKIP_S) {
                w = -SND.W_SKIP;
                v = fi || p;
                if (SND.FI_ONLY) mask = FIM;
            } else if (s >= SND.MED_MIN_S) w = SND.W_MED * Math.log1p(s / 60);
            if (r.h && p) {
                for (let j = 0; j < SND_D; j++) f[j] += SND.W_HEART * decay * p[j] / 64;
                any = true;
            }
            if (!w || !v) continue;
            any = true;
            for (let j = 0; j < SND_D; j++) f[j] += w * decay * v[j] / 64 * (mask ? mask[j] : 1);
        }
        return any ? f : null;
    }

    function soundScore(pref, v) {
        let d = 0, a = 0, b = 0;
        for (let j = 0; j < SND_D; j++) {
            const z = v[j] / 64;
            d += z * pref[j];
            a += z * z;
            b += pref[j] * pref[j];
        }
        return a && b ? d / Math.sqrt(a * b) : 0;
    }

    async function soundView() {
        lastView = soundView;
        if (CTX) {
            setCtx(null);
            drawQF();
        }
        sel = -1;
        tagSel = [];
        $$('#title').textContent = '🎧 ' + tr('suggested');
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        await loadSeed();
        const pref = soundTaste();
        const pool = new Map(seedP);
        for (const [u, r] of Object.entries(stats.stations)) if (r.p) {
            const v = b64d(r.p);
            if (v) pool.set(u, v);
        }
        if (!pref) {
            hits = [];
            $$('#meta').textContent = tr('suggested_empty', {n: pool.size});
            $$('#list').innerHTML = '';
            openSheet();
            draw();
            return;
        }
        const out = [];
        for (const [u, v] of pool) {
            const i = uidx.get(u);
            if (i === undefined || !passFilters(i)) continue;
            out.push({i, s: soundScore(pref, v), why: stats.stations[u] && stats.stations[u].s > 0 ? 'heard' : 'new'});
        }
        out.sort((a, b) => b.s - a.s);
        hits = out.slice(0, 40);
        hitSet = new Set(hits.map(h => h.i));
        setSource(hits.map(h => h.i), 'suggested');
        $$('#meta').textContent = tr('suggested_meta', {k: Object.values(stats.stations).filter(r => r.p).length, n: pool.size});
        $$('#list').innerHTML = hits.map(h => rowHTML(h.i, `<span class="pill">${h.why} · ${Math.round(Math.max(0, h.s) * 100)}%</span>`)).join('');
        openSheet();
        const f = hits.find(h => onmap(h.i));
        if (f) centerOn(f.i, Math.max(sc, 1500));
        draw();
    }

    const bar = (x, label, tip) => `<span class="sb" title="${esc(tip)}"><span class="sbl">${label}</span><span class="sbt"><i style="width:${Math.round(Math.max(0.04, Math.min(1, x)) * 100)}%"></i></span></span>`;

    function drawSnd() {
        const el = $$('#snd');
        if (!el) return;
        const i = coreRef ? coreRef.state.id : -1;
        const v = i >= 0 && coreRef.state.state !== 'stopped' ? stationProfile(i) : null;
        if (!v) {
            const why = i >= 0 && coreRef.state.state !== 'stopped' && snd && snd.enabled() ? (audio === elX ? tr('measuring_sound') : '') : '';
            el.innerHTML = why ? `<span class="sbn">${esc(why)}</span>` : '';
            return;
        }
        const z = n => v[SNDF.indexOf(n)] / 64, D = n => deq(v, SNDF.indexOf(n));
        const warm = 0.5 - 0.22 * (z('centroid') + z('tilt')),
            noise = 0.5 + 0.18 * (z('floor') + z('hiss') + Math.max(0, z('hum'))) - 0.18 * z('snr');
        const space = Math.min(1, D('silence') * 2.2 + D('p_long') / 12),
            live = sess && sess.i === i && snd.active() ? `<span class="sb-sep" aria-hidden="true"></span><span class="sbn-live"><i class="sbn-dot"></i>${esc(tr('live'))}</span>` : '';
        el.innerHTML = bar(warm, 'warm', `spectral tilt ${D('tilt').toFixed(1)} dB/oct, centroid ${Math.round(2 ** D('centroid'))} Hz`)
            + bar(noise, 'noise', `floor ${D('floor').toFixed(0)} dBFS, SNR ${D('snr').toFixed(0)} dB, hiss ${D('hiss').toFixed(0)} dBFS, hum ${D('hum').toFixed(1)} dB`)
            + bar(space, 'space', `silence ${Math.round(D('silence') * 100)}%, long pauses ${D('p_long').toFixed(1)}/min, music bed ${Math.round(D('busy') * 100)}%`)
            + `<span class="sb-sep" aria-hidden="true"></span>`
            + `<span class="sbn" title="${esc(tr('clean_voice'))}">${ICO_MIC}${Math.round(cleanOf(v) * 100)}%</span>`
            + `<span class="sbn">${Math.round(Math.max(0, Math.min(1, D('speech'))) * 100)}% · ${(D('bw')).toFixed(0)} kHz</span>` + live;
    }

// persistent storage: ask on launch, again after the first favourite / first long listen (Chrome grants on engagement)
    let stoState = 'unknown';

    async function askPersist(why) {
        if (window.RMApp) {
            stoState = 'app';
            return drawSettingsExtra();
        }   // a WebView never evicts it
        try {
            if (!navigator.storage || !navigator.storage.persisted) {
                stoState = 'unsupported';
                return drawSettingsExtra();
            }
            let p = await navigator.storage.persisted();
            if (!p && navigator.storage.persist) p = await navigator.storage.persist();
            stoState = p ? 'persistent' : 'best-effort';
            console.debug('radiomap: storage', stoState, '(' + why + ')');
        } catch {
            stoState = 'unknown';
        }
        drawSettingsExtra();
    }

// ---------- Settings: its own panel (top right ⚙). Every setting and every settings/data control lives here, nowhere else ----------
    const CREDITS_ALL = `RU/ES/KO/ZH/JA gloss credits: speech recognition <a href="https://k2-fsa.github.io/sherpa/onnx/" target="_blank" rel="noopener">sherpa-onnx</a> WASM SIMD for Russian, Spanish, Korean, Chinese and Japanese; Russian: <a href="https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-small-ru-vosk-int8-2025-08-16" target="_blank" rel="noopener">streaming Zipformer small-ru int8</a> from <a href="https://huggingface.co/alphacep/vosk-model-small-streaming-ru" target="_blank" rel="noopener">Alpha Cephei vosk-model-small-streaming-ru</a> (Apache-2.0); Spanish: <a href="https://huggingface.co/Banafo/Kroko-ASR" target="_blank" rel="noopener">Kroko ASR</a> Spanish community streaming Zipformer int8 (CC BY-SA); Korean: <a href="https://huggingface.co/kangkyu/icefall-asr-ko-streaming-zipformer-72m" target="_blank" rel="noopener">icefall Korean Zipformer 72M</a> (Apache-2.0); Chinese: sherpa-onnx streaming Zipformer multi-zh-hans int8 (Apache-2.0); Japanese: <a href="https://github.com/usefulsensors/moonshine" target="_blank" rel="noopener">Moonshine Tiny JA</a> quantized via sherpa-onnx (MIT); English glosses <a href="https://en.openrussian.org/" target="_blank" rel="noopener">OpenRussian.org</a> (CC BY-SA 4.0); word forms <a href="https://opencorpora.org/" target="_blank" rel="noopener">OpenCorpora</a> via pymorphy (CC BY-SA); word frequency <a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noopener">FrequencyWords</a> (CC BY-SA 4.0); Spanish and Korean glosses <a href="https://kaikki.org/" target="_blank" rel="noopener">kaikki.org</a> / Wiktionary (CC BY-SA 4.0); Chinese glosses and pinyin <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict" target="_blank" rel="noopener">CC-CEDICT</a> (CC BY-SA 4.0); Japanese glosses and readings <a href="https://www.edrdg.org/jmdict/j_jmdict.html" target="_blank" rel="noopener">JMdict</a> (CC BY-SA 4.0).`;
    const CREDITS = PLAY ? CREDITS_ALL.replace('RU/ES/KO/ZH/JA', 'RU/KO/ZH/JA').replace('Russian, Spanish, Korean, Chinese and Japanese', 'Russian, Korean, Chinese and Japanese').replace(/Spanish: <a [^>]*>Kroko ASR<\/a>[^;]*; /, '').replace('Spanish and Korean glosses', 'Korean glosses') : CREDITS_ALL;
    const dbtn = (id, label, key, cls = '') => `<button type="button" id="${id}" class="${cls}" aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 24 24" aria-hidden="true">${(IB[key].match(/<svg[^>]*>(.*)<\/svg>/) || [])[1] || ''}</svg>${esc(label)}</button>`;
// ---------- About & Legal: static pages shown over the page (an iframe), so playback never stops; they also work offline ----------
    const LEGAL_PAGES = [['privacy.html', 'privacy_policy'], ['terms.html', 'terms_of_use'], ['warranty.html', 'warranty_disclaimer'], ['licenses.html', 'open_source_licences']];

    function openLegal(page, title) {
        closeLegal();
        const o = document.createElement('div');
        o.id = 'legalov';
        o.setAttribute('role', 'dialog');
        o.setAttribute('aria-label', title);
        o.innerHTML = `<div class="lgbar"><button type="button" id="lgback" aria-label="${esc(tr('close'))}">&larr; ${esc(tr('back'))}</button><span>${esc(title)}</span></div><iframe title="${esc(title)}" src="${esc(page)}?embed=1"></iframe>`;
        document.body.appendChild(o);
        o.querySelector('#lgback').addEventListener('click', closeLegal);
    }

    function closeLegal() {
        const o = document.getElementById('legalov');
        if (o) o.remove();
    }

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeLegal();
    });
    document.addEventListener('click', e => {
        const a = e.target.closest && e.target.closest('a[data-legal]');
        if (!a) return;
        e.preventDefault();
        openLegal(a.dataset.legal, a.dataset.title || a.textContent);
    });

    function settingsView(keep) {
        lastView = settingsView;
        sel = -1;
        tagSel = [];
        hits = [];
        hitSet = new Set();
        $$('#tabs').innerHTML = '';
        tabState = null;
        $$('#title').textContent = '⚙ ' + tr('settings');
        $$('#meta').textContent = tr('settings_desc');
        $$('#chips').innerHTML = '';
        $$('#btns').innerHTML = '';
        const n = Object.keys(stats.stations).length, hearts = Object.values(stats.stations).filter(x => x.h).length;
        const langOpts = window.I18N ? window.I18N.availableLanguages.map(l => `<option value="${esc(l.code)}"${l.code === window.I18N.getLang() ? ' selected' : ''}>${esc(l.name)} (${esc(l.code.toUpperCase())})</option>`).join('') : '';
        const langSection = window.I18N ? `<div class="setsec"><h3>${esc(tr('language_label'))}</h3><div class="setrow"><div class="sl">${esc(tr('language_label'))}</div><select id="setlang" aria-label="${esc(tr('language_label'))}" style="background:#11141b;color:#e8ebf1;border:1px solid #2a303c;border-radius:8px;padding:6px 10px;font:inherit">${langOpts}</select></div></div>` : '';
        let ctxSection = '';
        if (window.ContextAI && ContextAI.getConfig) {
            const ccfg = ContextAI.getConfig();
            const copts = (ContextAI.BACKEND_OPTIONS || []).map(o => `<option value="${esc(o.value)}"${o.value === ccfg.backend ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
            ctxSection =
                `<div class="setsec"><h3>AI Context (What's On?)</h3>` +
                `<div class="setrow" style="flex-wrap:wrap;gap:6px"><div class="sl">Engine<small>Runs in background and pops up a non-blocking bubble</small></div><select id="setctxeng" aria-label="AI Context Engine" style="width:100%;background:#11141b;color:#e8ebf1;border:1px solid #2a303c;border-radius:8px;padding:6px 10px;font:inherit">${copts}</select></div>` +
                `<div class="setrow"><div class="sl">Auto-refresh every 30s<small id="setctxautodesc">${ccfg.autoRefresh ? 'Updates the bubble automatically while listening' : 'Only runs when you tap ✦'}</small></div><button type="button" class="sw${ccfg.autoRefresh ? ' on' : ''}" id="setctxauto" data-set="ctxauto" aria-pressed="${ccfg.autoRefresh ? 'true' : 'false'}">${esc(tr(ccfg.autoRefresh ? 'on' : 'off'))}</button></div>` +
                `<div class="setrow" style="flex-wrap:wrap;gap:6px"><div class="sl">Gemini API Key<small>Saved only in this browser (optional, for Flash-Lite)</small></div><input id="setctxkey" type="password" value="${esc(ccfg.geminiKey || '')}" placeholder="AIza..." autocomplete="off" spellcheck="false" style="width:100%;box-sizing:border-box;background:#11141b;color:#e8ebf1;border:1px solid #2a303c;border-radius:8px;padding:6px 10px;font:inherit"></div>` +
                `</div>`;
        }
        $$('#list').innerHTML =
            langSection
            + `<div class="setsec"><h3>${esc(tr('word_glosses'))}</h3><div class="setrow"><div class="sl">${esc(tr('gloss_shows_on'))}<small id="setrg"></small></div><button type="button" class="sw" id="setrgb" data-set="rgany"></button></div><div class="setrow"><div class="sl">${esc(tr('auto_download_tx'))}<small id="settx"></small></div><button type="button" class="sw" id="settxb" data-set="txauto" aria-label="${esc(tr('auto_download_tx'))}"></button></div></div>`
            + ctxSection
            + `<div class="setsec"><h3>${esc(tr('sound'))}</h3><div class="setrow"><div class="sl">${esc(tr('sound_analysis'))}<small id="setsnd"></small></div><button type="button" class="sw" id="setsndb" data-set="snd"></button></div></div>`
            + `<div class="setsec"><h3>${esc(tr('storage'))}</h3><div class="setrow"><div class="sl">${esc(tr('persistent_storage'))}<small id="setsto"></small></div><button type="button" id="setstob" data-set="persist">${esc(tr('request'))}</button></div></div>`
            + `<div class="setsec"><h3>${esc(tr('your_data'))}</h3><div class="sub" style="padding:0 0 4px">${esc(tr('your_data_meta', {n, h: hearts}))}${songsPlayed.items.length || songsHearted.items.length ? `<br>${songsPlayed.items.length} songs played · ${songsHearted.items.length} ♥ songs` : ''}</div><div class="setdata">`
            + dbtn('bexp', tr('export_backup'), 'bexp') + dbtn('bimp', tr('import_backup'), 'bimp') + dbtn('blog', tr('export_log'), 'blog') + dbtn('brst', tr('reset_history'), 'brst', 'danger') + `</div></div>`
            + `<div class="setsec"><h3>${esc(tr('about_legal'))}</h3><div class="sub" style="padding:0 0 8px">Radio Map · ${window.RMApp && RMApp.version ? 'app ' + esc(String(RMApp.version())) + ' · site build ' : 'build '}${esc(window.RM_V || 'dev')}${appSite() ? ' (' + esc(appSite()) + ')' : ''} · ${esc(tr('stations_count', {n: N.toLocaleString()}))} · ${esc(backendName)}<br>Made by Zero Ultra Pty Ltd (zeroultra.io) · BSD 2-Clause</div>`
            + `<div class="setlegal">${LEGAL_PAGES.map(p => `<a href="${p[0]}" data-legal="${p[0]}" data-title="${esc(tr(p[1]))}">${esc(tr(p[1]))}</a>`).join('')}</div></div>`
            + `<div class="setcred">${CREDITS}</div>`
            + (DONATE_SHOWN ? `<div class="setsupport"><a href="${esc(DONATE_URL)}" target="_blank" rel="noopener noreferrer">${esc(tr('support_project'))}</a></div>` : '');
        const sl = $('#setlang');
        if (sl && window.I18N) {
            sl.onchange = () => {
                window.I18N.setLang(sl.value);
            };
        }
        const ce = $('#setctxeng'), ck = $('#setctxkey');
        if (ce && window.ContextAI && ContextAI.setConfig) {
            ce.onchange = () => ContextAI.setConfig({ backend: ce.value });
        }
        if (ck && window.ContextAI && ContextAI.setConfig) {
            ck.onchange = () => ContextAI.setConfig({ geminiKey: ck.value.trim() });
        }
        bindDataButtons();
        drawSettingsExtra();
        if (!keep) openSheet();
        draw();
    }

    function drawSettingsExtra() {
        const a = $('#setsto'), b = $('#setsnd'), g = $('#setrg');
        if (!a && !b && !g) return;
        {
            const t = $('#settx'), tb = $('#settxb');
            if (t && tb) {
                const on = txAutoOn();
                t.textContent = tr(on ? 'tx_on_desc' : 'tx_off_desc');
                tb.textContent = tr(on ? 'on' : 'off');
                tb.classList.toggle('on', on);
                tb.setAttribute('aria-pressed', on ? 'true' : 'false');
                tb.disabled = !rg;
            }
        }
        if (g) {
            g.textContent = rg ? (rgAny() ? tr('every_station') : tr('lang_stations_only', {langs: GL_NAMES})) : tr('gloss_unsupported');
            const gb = $('#setrgb');
            gb.textContent = rg ? (rgAny() ? tr('all') : GL_CODES) : 'n/a';
            gb.disabled = !rg;
            gb.classList.toggle('on', !!rg && rgAny());
        }
        if (a) {
            a.textContent = stoState === 'persistent' ? tr('sto_persistent')
                : stoState === 'best-effort' ? tr('sto_best_effort')
                    : stoState === 'unsupported' ? tr('sto_unsupported')
                        : stoState === 'app' || stoState.startsWith('app') ? tr('sto_app')
                            : stoState;
            const pb = $('#setstob');
            pb.style.display = stoState === 'persistent' || stoState === 'unsupported' || stoState.startsWith('app') ? 'none' : '';
        }
        if (b) {
            const k = Object.values(stats.stations).filter(r => r.p).length, c = snd ? Object.values(snd.cache) : [],
                sb = $('#setsndb');
            b.textContent = snd && snd.supported ? tr('sound_analysis_desc', {k, ok: c.filter(x => x === 1).length, tot: c.length}) : tr('not_supported_browser');
            sb.textContent = tr(snd && snd.enabled() ? 'on' : 'off');
            sb.disabled = !(snd && snd.supported);
            sb.classList.toggle('on', !!(snd && snd.enabled()));
            sb.setAttribute('aria-pressed', snd && snd.enabled() ? 'true' : 'false');
        }
    }

    $$('#list').addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('[data-set]');
        if (!b || b.disabled) return;
        if (b.dataset.set === 'rgany' && rg) {
            localStorage.setItem('radiomap.rugloss.any', rgAny() ? '0' : '1');
            drawRgBtn();
        } else if (b.dataset.set === 'txauto') localStorage.setItem(TXAUTO_KEY, txAutoOn() ? 'off' : 'on');
        else if (b.dataset.set === 'ctxauto' && window.ContextAI && ContextAI.getConfig) {
            const next = !ContextAI.getConfig().autoRefresh;
            ContextAI.setConfig({ autoRefresh: next });
            b.classList.toggle('on', next);
            b.setAttribute('aria-pressed', next ? 'true' : 'false');
            b.textContent = tr(next ? 'on' : 'off');
            const d = $('#setctxautodesc');
            if (d) d.textContent = next ? 'Updates the bubble automatically while listening' : 'Only runs when you tap ✦';
        }
        else if (b.dataset.set === 'snd' && snd && snd.supported) snd.setEnabled(!snd.enabled());
        else if (b.dataset.set === 'persist') {
            askPersist('settings');
            return;
        }
        drawSettingsExtra();
    });
    snd = window.RadioSound ? RadioSound({
        plain: elP, cors: elX, worklet: 'scripts/spw.js?v=' + (window.RM_V || 'dev'),
        wasm: () => bytesFrom(simdOK ? 'bin/soundprof_simd.wasm' : 'bin/soundprof_scalar.wasm', 'sp'),
        onSnap: sndSnap, onZeros: key => {
            if (sess && sess.key === key && audio === elX && !snd.running()) {
                console.debug('radiomap: Web Audio not running -> plain element');
                sndEnd();
                useEl(elP, hal.url(core.state.id), playSeq);
            }
        },
        onCtxState: st => {
            if (st !== 'running' && audio === elX && core.state.state === 'playing') setTimeout(() => {
                if (audio === elX && !snd.running() && core.state.state === 'playing') {
                    sndEnd();
                    useEl(elP, hal.url(core.state.id), playSeq);
                }
            }, 1500);
        },
        log: (...a) => console.warn('radiomap:', ...a)
    }) : null;
    ae = snd && snd.supported && window.RadioAudioEngine ? RadioAudioEngine({
        snd,
        worklet: 'scripts/aew.js?v=' + (window.RM_V || 'dev'),
        wasm: () => bytesFrom('bin/audio_engine.wasm', 'ae'),
        log: (...a) => console.warn('radiomap:', ...a)
    }) : null;
// ---------- RU gloss (rugloss.js): Russian speech -> word-by-word English glosses, karaoke style under the player ----------
    const RU_L = new Set(LANGV.map((l, k) => /^(russian|ru|русский)$/i.test(l) ? k : -1).filter(k => k >= 0));
    const isRu = i => i >= 0 && (LI[i] || []).some(l => RU_L.has(l));
    const KO_L = new Set(LANGV.map((l, k) => /^(korean|ko|한국어)$/i.test(l) ? k : -1).filter(k => k >= 0));
    const isKo = i => i >= 0 && (LI[i] || []).some(l => KO_L.has(l));
    const ZH_L = new Set(LANGV.map((l, k) => /^(chinese|zh|zho|cmn|chi|mandarin)$/i.test(l) ? k : -1).filter(k => k >= 0));
    const isZh = i => i >= 0 && (LI[i] || []).some(l => ZH_L.has(l));
    const JA_L = new Set(LANGV.map((l, k) => /^(japanese|ja|jpn|日本語)$/i.test(l) ? k : -1).filter(k => k >= 0));
    const isJa = i => i >= 0 && (LI[i] || []).some(l => JA_L.has(l));
    const ES_L = new Set(LANGV.map((l, k) => /^(spanish|es|spa|español|espanol|castellano)$/i.test(l) ? k : -1).filter(k => k >= 0));
    if (PLAY) {
        const b = document.getElementById('nprg');
        if (b && b.title) b.title = b.title.replace('RU/ES/KO/ZH/JA', 'RU/KO/ZH/JA').replace('Russian or Spanish words', 'Russian words');
    }
    const isEs = i => !PLAY && i >= 0 && (LI[i] || []).some(l => ES_L.has(l));
    const glLang = i => isRu(i) ? 'ru' : isKo(i) ? 'ko' : isZh(i) ? 'zh' : isJa(i) ? 'ja' : isEs(i) ? 'es' : 'ru';
    const mobile = () => matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const rgAny = () => localStorage.getItem('radiomap.rugloss.any') === '1';
    const TXAUTO_KEY = 'radiomap.transcript.auto', txAutoOn = () => localStorage.getItem(TXAUTO_KEY) !== 'off';   // Settings > Auto-download transcripts (default on); rugloss.js reads the same key
    const rgNo = new Set();   // probe failed while glosses were wanted (this session): say 'not available' instead of 'checking'
    function rgCors() {
        const i = core.state.id;
        if (i < 0) return 'no';
        const url = urls[i], key = UUID[i];
        if (audio === elX) return 'yes';
        if (!snd.httpsOK(url) || snd.cache[key] === 0 || rgNo.has(key)) return 'no';
        return 'unknown';
    }

    function rgCorsPlayer() {   // glosses need the CORS player: switch this station over (or find out whether it allows CORS)
        const i = core.state.id;
        if (!rg || !rg.on() || i < 0 || audio === elX || core.state.state === 'stopped') return;
        const url = urls[i], key = UUID[i];
        if (!snd.httpsOK(url)) return rg.update();
        const go = () => {
            if (audio === elP && core.state.id === i && rg.on() && snd.running()) {
                console.debug('radiomap: RU gloss -> CORS player', names[i]);
                useEl(elX, snd.xurl(url), playSeq);
            }
            rg.update();
        };
        if (snd.cache[key] === 1) go(); else if (snd.unknown(key, url, true)) snd.probe(key, url).then(ok => {
            if (ok) go(); else {
                rgNo.add(key);
                rg.update();
            }
        }); else rg.update();
    }

    rg = snd && snd.supported && window.RuGloss ? RuGloss({
        snd, el: $$('#gl'), lines: () => sheetExpanded() ? 8 : 2,   // expanded sheet has room for more gloss history
        worklet: 'scripts/glw.js?v=' + (window.RM_V || 'dev'),
        bytes: n => bytesFrom(n), gunzip,
        fetchBig: (n, p) => bytesFrom(n, null, (a, t, src) => p((a / 1e6).toFixed(1) + (t ? ' / ' + (t / 1e6).toFixed(1) : '') + ' MB' + (src && src !== 'net' ? ' (cached)' : ''))),
        persist: why => askPersist(why), diag,
        onUtt: u => {
            if (core.state.id >= 0) noteGlossUtt(core.state.id, u.n, u.easy);
            if (window.ContextAI && u.text) ContextAI.pushUtt(u);
        },
        station: () => ({
            playing: core.state.state === 'playing',
            loading: core.state.state === 'loading',
            cors: rgCors(),
            name: core.state.id >= 0 ? names[core.state.id] : '',
            lang: glLang(core.state.id),
            uuid: core.state.id >= 0 ? UUID[core.state.id] : '',
            codec: core.state.id >= 0 ? (CODEC[codec[core.state.id]] || '') : ''
        }),
        onEnable: () => {
            const g = snd.graph(true);
            if (g && g.ctx.state === 'suspended') g.ctx.resume().catch(() => {
            });
            rgCorsPlayer();
        },
        onState: () => drawRgBtn(), log: (...a) => console.debug('radiomap:', ...a)
    }) : null;

    if (window.ContextAI) {
        ContextAI.init({
            getContext: () => {
                const i = core.state.id;
                if (i < 0) return {};
                const v = stationProfile(i);
                let speechPct = null, noisePct = null, audio = '';
                if (v) {
                    const z = n => v[SNDF.indexOf(n)] / 64, D = n => deq(v, SNDF.indexOf(n));
                    speechPct = Math.round(Math.max(0, Math.min(1, D('speech'))) * 100);
                    const noise = 0.5 + 0.18 * (z('floor') + z('hiss') + Math.max(0, z('hum'))) - 0.18 * z('snr');
                    noisePct = Math.round(Math.max(0, Math.min(1, noise)) * 100);
                    audio = `speech ${speechPct}%, clean voice ${Math.round(cleanOf(v) * 100)}%, noise ${noisePct}%, bw ${D('bw').toFixed(0)} kHz`;
                }
                const lg = glLang(i);
                const langMap = { ru: 'Russian', es: 'Spanish', ko: 'Korean', zh: 'Chinese', ja: 'Japanese' };
                return {
                    uuid: UUID[i] || '',
                    name: names[i] || '',
                    country: ccName(cc[i]) || '',
                    langLabel: langMap[lg] || (LANG[lang[i]] || ''),
                    tags: typeof tagsOf === 'function' ? tagsOf(i).join(', ') : '',
                    track: (liveTrackStation === i && liveTrackTitle) ? liveTrackTitle : '',
                    speechPct,
                    noisePct,
                    audio
                };
            },
            ensureListening: () => { if (rg && !rg.on()) rg.toggle(true); },
            isListening: () => !!(rg && rg.on()),
            canListen: () => {
                const i = core.state.id;
                return !!(rg && i >= 0 && (rg.on() || rgAny() || isRu(i) || isKo(i) || isZh(i) || isJa(i) || isEs(i)));
            }
        });
        const ctxBtn = $('#npctx');
        if (ctxBtn) ctxBtn.addEventListener('click', () => ContextAI.open());
    }

    function drawRgBtn() {
        const b = $('#nprg');
        if (!b) return;
        const i = core.state.id;
        b.style.display = rg && (rg.on() || rgAny() || isRu(i) || isKo(i) || isZh(i) || isJa(i) || isEs(i)) ? '' : 'none';
        if (rg) b.textContent = rg.code(glLang(i));
        b.classList.toggle('on', !!(rg && rg.on()));
        b.setAttribute('aria-pressed', rg && rg.on() ? 'true' : 'false');
    }

    $$('#nprg').addEventListener('click', () => {
        if (rg) {
            rg.toggle();
            if (!rg.on()) $$('#gl').innerHTML = '';
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (pageHidden()) sndEnd(); else if (audio === elX && core.state.state === 'playing') sndBegin();
    });
    askPersist('launch');
// ---------- update check (version.json): never reloads while audio is playing ----------
// Checked on launch, when the app becomes visible again (visibilitychange / pageshow), and right after the user
// stops or pauses if a check had to be deferred. A newer build -> registration.update() -> new SW takes over -> reload once.
    const BUILD = window.RM_V || 'dev';
    let verDeferred = false, verBusy = false, verReady = null;
    const audioBusy = () => ['playing', 'loading', 'retrying'].includes(core.state.state);

    async function checkVersion(why) {
        if (BUILD === 'dev' || verBusy || !location.protocol.startsWith('http')) return;
        if (audioBusy()) {
            verDeferred = true;
            return;
        }
        verBusy = true;
        try {
            if (!verReady) {
                const r = await fetch('version.json?t=' + Date.now(), {cache: 'no-store'});
                if (!r.ok) return;
                const j = await r.json();
                if (!j.v || j.v === BUILD) {
                    verDeferred = false;
                    return;
                }
                if (sessionStorage.getItem('radiomap.reloadedFor') === j.v) {
                    console.warn('radiomap: still on', BUILD, 'after reloading for', j.v);
                    return;
                }   // loop guard
                verReady = j.v;
            }
            if (audioBusy()) {
                verDeferred = true;
                return;
            }
            if (pageHidden()) {
                verDeferred = true;
                return;
            }   // e.g. paused from the lock screen: wait until the app is opened
            console.info('radiomap: update', BUILD, '->', verReady, '(' + why + ')');
            sessionStorage.setItem('radiomap.reloadedFor', verReady);
            const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
            if (reg) {
                try {
                    await reg.update();
                } catch {
                }
                const w = reg.installing || reg.waiting;
                if (w) {
                    w.postMessage('skipWaiting');
                    await new Promise(res => {
                        const t = setTimeout(res, 4000);
                        navigator.serviceWorker.addEventListener('controllerchange', () => {
                            clearTimeout(t);
                            res();
                        }, {once: true});
                    });
                }
            }
            core.onHidden();
            saveNow();
            location.reload();
        } catch (e) {
            console.warn('radiomap: version check failed', e);
        } finally {
            verBusy = false;
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (!pageHidden()) checkVersion('visible');
    });
    addEventListener('pageshow', e => {
        if (e.persisted) checkVersion('pageshow');
    });
    {
        const np = hal.nowPlaying;
        hal.nowPlaying = st => {
            np(st);
            if (verDeferred && !audioBusy()) setTimeout(() => checkVersion('stopped'), 300);
        };
    }
    setTimeout(() => checkVersion('launch'), 1500);
    $$('#npprev').onclick = () => core.prev();
    $$('#npnext').onclick = () => core.next();
    $$('#nptog').onclick = () => core.toggle();
    $$('#npheart').onclick = () => toggleHeart(core.state.id);


// ---------- geography mode (lazy: coords + world basemap load on first open) ----------
    function parseGeo(u8) {
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'RGEO' || u8[4] !== 1) throw new Error('bad geo.bin');
        const n = dv.getUint32(5, true);
        hasGeo = new Uint8Array(N);
        gx = new Float32Array(N);
        gy = new Float32Array(N);
        const ccs = new Set();
        for (let k = 0, o = 9; k < n; k++, o += 12) {
            const i = dv.getUint32(o, true);
            if (i >= N) continue;
            const lat = dv.getInt32(o + 4, true) / 1000, lon = dv.getInt32(o + 8, true) / 1000;
            hasGeo[i] = 1;
            gx[i] = (lon + 180) / 360;
            gy[i] = (90 - lat) / 360;
            if (cc[i]) ccs.add(cc[i]);
        }
        geoCount = n;
        geoCountries = ccs.size;
        geoList = [];
        for (let i = 0; i < N; i++) if (hasGeo[i]) geoList.push(i);
        geoList.sort((a, b) => clicks[b] - clicks[a]);
    }

    function parseWorld(u8) {
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'RWLD' || u8[4] !== 1) throw new Error('bad world.bin');
        let o = 5;
        const readRing = (closed) => {
            const npts = dv.getUint16(o, true);
            o += 2;
            const xy = new Float32Array(npts * 2 + (closed ? 2 : 0));
            let minx = 1, miny = 1, maxx = 0, maxy = 0;
            for (let i = 0; i < npts; i++) {
                const x = dv.getUint16(o, true) / 65535, y = dv.getUint16(o + 2, true) / 65535 * 0.5;
                o += 4;
                xy[i * 2] = x;
                xy[i * 2 + 1] = y;
                if (x < minx) minx = x;
                if (y < miny) miny = y;
                if (x > maxx) maxx = x;
                if (y > maxy) maxy = y;
            }
            if (closed && npts) {
                xy[npts * 2] = xy[0];
                xy[npts * 2 + 1] = xy[1];
            }
            return {xy, bbox: [minx, miny, maxx, maxy]};
        };
        const nC = dv.getUint32(o, true);
        o += 4;
        const countries = [];
        for (let c = 0; c < nC; c++) {
            const nr = dv.getUint16(o, true);
            o += 2;
            const rings = [];
            let minx = 1, miny = 1, maxx = 0, maxy = 0;
            for (let r = 0; r < nr; r++) {
                const ring = readRing(true);
                rings.push(ring);
                const b = ring.bbox;
                if (b[0] < minx) minx = b[0];
                if (b[1] < miny) miny = b[1];
                if (b[2] > maxx) maxx = b[2];
                if (b[3] > maxy) maxy = b[3];
            }
            if (rings.length) countries.push({rings, bbox: [minx, miny, maxx, maxy]});
        }
        const nA = dv.getUint32(o, true);
        o += 4;
        const admin = [];
        for (let i = 0; i < nA; i++) admin.push(readRing(false));
        world = {countries, admin};
    }

    function drawWorld() {
        if (!world) return;
        const vis = b => {
            const x0 = b[0] * sc + ox, y0 = b[1] * sc + oy, x1 = b[2] * sc + ox, y1 = b[3] * sc + oy;
            return x1 >= -4 && y1 >= -4 && x0 <= W + 4 && y0 <= H + 4;
        };
        const path = xy => {
            ctx.moveTo(xy[0] * sc + ox, xy[1] * sc + oy);
            for (let i = 2; i < xy.length; i += 2) ctx.lineTo(xy[i] * sc + ox, xy[i + 1] * sc + oy);
        };
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.fillStyle = '#151922';
        for (const c of world.countries) {
            if (!vis(c.bbox)) continue;
            ctx.beginPath();
            for (const r of c.rings) path(r.xy);
            ctx.fill('evenodd');
        }
        ctx.strokeStyle = '#3a4458';
        ctx.lineWidth = Math.max(0.4, Math.min(1.15, sc / 900));
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        for (const c of world.countries) {
            if (!vis(c.bbox)) continue;
            for (const r of c.rings) path(r.xy);
        }
        ctx.stroke();
        ctx.strokeStyle = '#4a566c';
        ctx.lineWidth = Math.max(0.35, Math.min(0.9, sc / 1200));
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        for (const r of world.admin) {
            if (!vis(r.bbox)) continue;
            path(r.xy);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    function drawMapToggle() {
        const a = $('#mm-sim'), b = $('#mm-geo'), v = $('#mm-vis');
        if (v) {
            v.classList.toggle('on', mapMode === 'vis');
            v.setAttribute('aria-pressed', mapMode === 'vis' ? 'true' : 'false');
        }
        document.body.classList.toggle('vis', mapMode === 'vis');
        if (a) {
            a.classList.toggle('on', mapMode === 'sim');
            a.setAttribute('aria-pressed', mapMode === 'sim' ? 'true' : 'false');
        }
        if (b) {
            b.classList.toggle('on', mapMode === 'geo');
            b.setAttribute('aria-pressed', mapMode === 'geo' ? 'true' : 'false');
            const loading = !!(geoLoading && !geoReady);
            b.disabled = loading;
            b.setAttribute('aria-busy', loading ? 'true' : 'false');
            b.title = loading ? 'Loading geography…' : 'Geography';
            b.setAttribute('aria-label', loading ? 'Loading geography' : 'Geography');
        }
        layoutChrome();
    }

    async function loadGeo() {
        if (geoReady) return;
        if (geoLoading) return geoLoading;
        const once = async () => {
            const [g8, w8] = await Promise.all([
                gunzip(await bytesFrom('bin/geo.bin.gz', 'geo')),
                gunzip(await bytesFrom('bin/world.bin.gz', 'world')),
            ]);
            parseGeo(g8);
            parseWorld(w8);
            geoReady = true;
        };
        const job = (async () => {
            try {
                await once();
            } catch (e) {
                console.warn('radiomap: geography load retry', e);
                await once();
            }
        })();
        geoLoading = job;
        drawMapToggle();
        status();
        draw();
        try {
            await job;
        } catch (e) {
            geoLoading = null;
            drawMapToggle();
            status();
            draw();
            throw e;
        }
        geoLoading = null;
        drawMapToggle();
        status();
    }

    async function setMapMode(mode) {
        if (mode !== 'sim' && mode !== 'geo' && mode !== 'vis') return;
        if (mode === 'geo' && !geoReady) {
            try {
                await loadGeo();
            } catch (e) {
                console.warn('radiomap: geography failed', e);
                return;
            }
        }
        if (mode === mapMode) {
            draw();
            return;
        }
        if (mapMode !== 'vis') cams[mapMode] = {sc, ox, oy};   // the visualiser has no camera; keep the map's
        const was = mapMode;
        mapMode = mode;
        if (mode === 'vis') {
            visTried = '';
            visFrames = 0;
            visEnter();
        } else {
            visDetach();
            if (was !== 'vis' || !cams[mode]) {
                const c = cams[mode] || defaultCam(mode);
                sc = c.sc;
                ox = c.ox;
                oy = c.oy;
            } else {
                sc = cams[mode].sc;
                ox = cams[mode].ox;
                oy = cams[mode].oy;
            }
        }
        drawMapToggle();
        status();
        draw();
    }

// ---------- Visualiser (third map mode): spectrum + waveform of the audio that is playing ----------
// Taps the Web Audio graph that sound analysis already uses (a CORS-enabled stream plays through it). Runs only while this view is
// open AND the page is visible: the analyser is disconnected as soon as you leave or the screen goes away, so nothing runs in the background.
    let visAn = null, visTap = null, visFreq = null, visTime = null, visPk = null, visFrames = 0, visLevel = 0,
        visTried = '', visWhy = '';
    const visNo = new Set();

    function visDetach() {
        if (visAn && visTap) {
            try {
                visTap.disconnect(visAn);
            } catch {
            }
        }
        visTap = null;
    }

    function visAttach() {
        if (!snd || audio !== elX) return false;
        const g = snd.graph();
        if (!g) return false;
        if (g.ctx && g.ctx.state === 'suspended') {
            try { g.ctx.resume().catch(() => {}); } catch {}
        }
        if (!snd.running()) return false;
        const tap = g.out || g.src;   // the delay line when glosses delay the audio, so the picture matches what you hear
        if (!visAn) {
            visAn = g.ctx.createAnalyser();
            visAn.fftSize = 2048;
            visAn.smoothingTimeConstant = 0.7;
            visFreq = new Uint8Array(visAn.frequencyBinCount);
            visTime = new Uint8Array(visAn.fftSize);
            visPk = new Float32Array(72);
        }
        if (tap !== visTap) {
            visDetach();
            tap.connect(visAn);
            visTap = tap;
        }
        return true;
    }

    function visCors() {   // playing on the plain element: switch this station to the CORS player so it can be analysed (or find out it cannot)
        const i = core.state.id;
        if (i < 0 || audio === elX || core.state.state === 'stopped' || !snd || !snd.supported) {
            visWhy = !snd || !snd.supported ? 'unsupported' : '';
            return;
        }
        const url = urls[i], key = UUID[i];
        if (!snd.httpsOK(url) || snd.cache[key] === 0 || visNo.has(key)) {
            visWhy = 'cors';
            return;
        }
        snd.graph(true);
        const go = n => {
            if (mapMode !== 'vis' || core.state.id !== i || audio === elX) return;
            if (snd.running()) useEl(elX, snd.xurl(url), playSeq); else if (n > 0) setTimeout(() => go(n - 1), 250); else visWhy = 'cors';
        };
        if (snd.cache[key] === 1) go(8); else if (snd.unknown(key, url, true)) snd.probe(key, url).then(ok => {
            if (ok) go(8); else {
                visNo.add(key);
                visWhy = 'cors';
                draw();
            }
        }); else {
            visNo.add(key);
            visWhy = 'cors';
        }
    }

// ---- the clock's RING / FFT visualiser (clockvis.wasm via clockvis.js). The old JS spectrum below stays only as the fallback if the wasm fails to load.
    const VIZ = window.ClockVis;
    const BLOB = window.BlobVis;
    const FLAME = window.FlameVis;
    const MESH = window.MeshVis;
    const EKG = window.EkgVis;
    let visLast = 0, visJs = false, visMsg = '', visFpsAt = 0, visFpsN = 0, visFpsVal = 0;
    const VIS_STYLE_KEY = 'radiomap.vis.style';   // 'ring' | 'fft' | 'blob' | 'flame' | 'torus' | 'pillars'
    const VIS_STYLES = ['ring', 'fft', 'blob', 'flame', 'torus', 'pillars', 'tunnel', 'synth', 'pins', 'ekg'];
    const nextVisStyle = st => VIS_STYLES[(VIS_STYLES.indexOf(st) + 1) % VIS_STYLES.length];
    const visTagLabel = st => ({ ring: 'RING', fft: 'FFT', blob: 'BLOB', flame: 'FLAME', torus: 'TORUS', pillars: 'PILLARS', tunnel: 'TUNNEL', synth: 'SYNTH', pins: 'PINS', ekg: 'EKG' }[st] || 'RING');
    const visNiceLabel = st => ({ ring: 'Ring', fft: 'FFT', blob: 'Blob', flame: 'Flame', torus: '3D Torus', pillars: '3D Pillars', tunnel: '3D Tunnel', synth: 'Synthwave', pins: '3D Pins', ekg: 'EKG' }[st] || 'Ring');
    let visStyle = (() => {
        try {
            const v = localStorage.getItem(VIS_STYLE_KEY);
            return VIS_STYLES.includes(v) ? v : 'ring';
        } catch {
            return 'ring';
        }
    })();

    function visSetStyle(st, save) {
        visStyle = VIS_STYLES.includes(st) ? st : 'ring';
        if (save) {
            try {
                localStorage.setItem(VIS_STYLE_KEY, visStyle);
            } catch {
            }
        }
        if (VIZ && (visStyle === 'ring' || visStyle === 'fft')) VIZ.setMode(visStyle === 'fft' ? 1 : 0);
        if (BLOB && visStyle === 'blob') BLOB.reset();
        if (FLAME && visStyle === 'flame') FLAME.reset();
        if (MESH && (visStyle === 'torus' || visStyle === 'pillars' || visStyle === 'tunnel' || visStyle === 'synth' || visStyle === 'pins')) { MESH.setMode({torus:0,pillars:1,tunnel:2,synth:3,pins:4}[visStyle]); MESH.reset(); }
        if (EKG && visStyle === 'ekg') EKG.reset();
        const tag = $('#vtag'), mv = $('#mm-vis');
        if (tag) tag.textContent = visTagLabel(visStyle);
        if (mv) mv.title = 'Visualiser · ' + visNiceLabel(visStyle) + ' (press again for ' + visNiceLabel(nextVisStyle(visStyle)) + ')';
        status();
        visLast = 0;
        if (mapMode === 'vis') draw();
    }

    {
        const t = $('#vtag');
        if (t) t.textContent = visTagLabel(visStyle);
    }
    let visBatchN = 0, visBatchMs = 0;

    function visBatch(ms) {
        visBatchN++;
        visBatchMs += ms;
        if (visBatchN < 60) return;
        const frames = visBatchN, total = visBatchMs;
        visBatchN = 0;
        visBatchMs = 0;
        try {
            if (window.Sentry && Sentry.startSpan) Sentry.startSpan({
                name: 'visualiser.frames',
                op: 'ui.render',
                attributes: {frames, ms: +total.toFixed(2)}
            }, () => {
            });
            if (window.Sentry && Sentry.metrics && Sentry.metrics.distribution)
                Sentry.metrics.distribution('visualiser.frame_batch_ms', total, {
                    unit: 'millisecond',
                    attributes: {frames: String(frames)}
                });
        } catch (e) {
        }
    }

    function visEnter() {
        visLast = 0;
        visFpsAt = performance.now(); visFpsN = 0; visFpsVal = 0;
        visJs = false;
        if (BLOB) BLOB.reset();
        if (FLAME) FLAME.reset();
        if (EKG) EKG.reset();
        if (MESH) {
            MESH.reset();
            if (visStyle === 'torus' || visStyle === 'pillars' || visStyle === 'tunnel' || visStyle === 'synth' || visStyle === 'pins') MESH.setMode({torus:0,pillars:1,tunnel:2,synth:3,pins:4}[visStyle]);
        }
        if (VIZ) {
            VIZ.reset();
            if (visStyle === 'ring' || visStyle === 'fft') VIZ.setMode(visStyle === 'fft' ? 1 : 0);
            if (VIZ.state() === 'idle') VIZ.load(() => bytesFrom('bin/clockvis.wasm', 'cv')).then(() => {
                if (mapMode === 'vis') draw();
            });
        }
        const sh = $('#sheet');
        if (sh && !sh.classList.contains('gone')) sh.classList.add('min');   // the picture needs room: collapse the player to its mini bar (pull it up again any time)
        visSetStyle(visStyle, false);
    }

    function visSkip() {
        if (visStyle === 'blob' || visStyle === 'flame' || visStyle === 'torus' || visStyle === 'pillars' || visStyle === 'tunnel' || visStyle === 'synth' || visStyle === 'pins' || visStyle === 'ekg') return false;
        return !!VIZ && VIZ.ready() && !visJs && !!visTap && performance.now() - visLast < 25;
    }   // true = keep the last picture this vsync
    function renderVis() {
        ctx.fillStyle = '#080810';
        ctx.fillRect(0, 0, W, H);   // the clock's own background (RGB565 8,10,18), so the ring/FFT image has no visible box
        const st = core.state, i = st.id, playingNow = st.state !== 'stopped' && i >= 0;
        const search = $('#search'), nav = $('#topbar') || $('#nav');
        const top = Math.max(search ? search.getBoundingClientRect().bottom + 56 : 112, nav ? nav.getBoundingClientRect().bottom + 22 : 0) + 18;
        const peekEl = $('#peek');
        const peekR = peekEl ? peekEl.getBoundingClientRect() : null;
        const peekClear = (peekR && peekR.height > 0 && peekR.top < H) ? Math.max(14, H - peekR.top + 10) : 54;
        const bot = H - peekClear;   // keep station/track title cleanly above the bottom #peek toggle
        const x0 = 16, x1 = W - 16, ah = Math.max(80, bot - top), base = top + ah;
        visRect = {x: 8, y: top, w: W - 16, h: Math.max(60, ah - 30), W, H};
        const key = playingNow ? UUID[i] + ':' + playSeq : '';
        if (playingNow && audio !== elX && key !== visTried) {
            visTried = key;
            visWhy = '';
            visCors();
        }
        const live = visInFocus() && playingNow && visAttach();
        const useWasm = !!VIZ && VIZ.ready() && !visJs, waiting = !!VIZ && VIZ.state() === 'loading';
        ctx.textAlign = 'center';
        if (live && visStyle === 'blob' && BLOB && BLOB.ready()) {
            visLast = performance.now();
            try {
                const t0 = performance.now();
                visLevel = BLOB.frame(visAn, ctx, {x: 8, y: top, w: W - 16, h: Math.max(60, ah - 30)}, DPR);
                visFrames++;
                visBatch(performance.now() - t0);
            } catch (e) {
                console.warn('radiomap: blobvis frame failed, falling back', e);
                visSetStyle('ring', false);
            }
        } else if (live && visStyle === 'flame' && FLAME && FLAME.ready()) {
            visLast = performance.now();
            try {
                const t0 = performance.now();
                visLevel = FLAME.frame(visAn, ctx, {x: 8, y: top, w: W - 16, h: Math.max(60, ah - 30)}, DPR);
                visFrames++;
                visBatch(performance.now() - t0);
            } catch (e) {
                console.warn('radiomap: flamevis frame failed, falling back', e);
                visSetStyle('ring', false);
            }
        } else if (live && (visStyle === 'torus' || visStyle === 'pillars' || visStyle === 'tunnel' || visStyle === 'synth' || visStyle === 'pins') && MESH && MESH.ready()) {
            visLast = performance.now();
            try {
                const t0 = performance.now();
                visLevel = MESH.frame(visAn, ctx, {x: 8, y: top, w: W - 16, h: Math.max(60, ah - 30)}, DPR);
                visFrames++;
                visBatch(performance.now() - t0);
            } catch (e) {
                console.warn('radiomap: meshvis frame failed, falling back', e);
                visSetStyle('ring', false);
            }
        } else if (live && visStyle === 'ekg' && EKG && EKG.ready()) {
            visLast = performance.now();
            try {
                const t0 = performance.now();
                visLevel = EKG.frame(visAn, ctx, {x: 8, y: top, w: W - 16, h: Math.max(60, ah - 30)}, DPR);
                visFrames++;
                visBatch(performance.now() - t0);
            } catch (e) {
                console.warn('radiomap: ekgvis frame failed, falling back', e);
                visSetStyle('ring', false);
            }
        } else if (live && waiting) {
            visLevel = 0;
            ctx.fillStyle = '#8a93a6';
            ctx.font = '15px system-ui,sans-serif';
            ctx.fillText('Loading the visualiser…', W / 2, top + ah * 0.45);
        } else if (live && useWasm) {
            visLast = performance.now();
            try {
                const t0 = performance.now();
                visLevel = VIZ.frame(visAn, ctx, {x: 8, y: top, w: W - 16, h: Math.max(60, ah - 30)}, DPR);
                visFrames++;
                visBatch(performance.now() - t0);
            } catch (e) {
                console.warn('radiomap: clockvis frame failed, using the JS visualiser', e);
                visJs = true;
                visMsg = String(e && e.message || e);
            }
        } else if (live) {
            visAn.getByteFrequencyData(visFreq);
            visAn.getByteTimeDomainData(visTime);
            const nb = Math.max(24, Math.min(72, Math.floor((x1 - x0) / 9))), bw = (x1 - x0) / nb,
                sr = visAn.context.sampleRate, nyq = sr / 2, bins = visFreq.length;
            let lvl = 0;
            for (let b = 0; b < nb; b++) {   // log-spaced bands, 50 Hz .. 16 kHz
                const f0 = 50 * Math.pow(16000 / 50, b / nb), f1 = 50 * Math.pow(16000 / 50, (b + 1) / nb);
                const k0 = Math.min(bins - 1, Math.floor(f0 / nyq * bins)),
                    k1 = Math.max(k0 + 1, Math.min(bins, Math.ceil(f1 / nyq * bins)));
                let m = 0;
                for (let k = k0; k < k1; k++) if (visFreq[k] > m) m = visFreq[k];
                const v = m / 255;
                if (m > lvl) lvl = m;
                visPk[b] = Math.max(v, visPk[b] - 0.012);
                const h = Math.max(2, v * ah * 0.92), x = x0 + b * bw, hue = 38 - 38 * (b / nb);
                const g = ctx.createLinearGradient(0, base, 0, base - h);
                g.addColorStop(0, `hsl(${hue + 300 * (b / nb) * 0.35} 85% 45%)`);
                g.addColorStop(1, `hsl(${hue} 95% 62%)`);
                ctx.fillStyle = g;
                ctx.fillRect(x + 1.5, base - h, bw - 3, h);
                ctx.fillStyle = '#ffffffcc';
                ctx.fillRect(x + 1.5, base - visPk[b] * ah * 0.92 - 4, bw - 3, 2);
                ctx.fillStyle = '#ffffff10';
                ctx.fillRect(x + 1.5, base + 3, bw - 3, Math.min(ah * 0.18, h * 0.3));   // faint reflection
            }
            ctx.strokeStyle = '#ffb84d99';
            ctx.lineWidth = 1.5;
            ctx.beginPath();   // waveform across the top third
            const wy = top + ah * 0.16, wa = ah * 0.14;
            for (let k = 0; k < visTime.length; k += 4) {
                const x = x0 + (k / visTime.length) * (x1 - x0), y = wy + ((visTime[k] - 128) / 128) * wa;
                k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.stroke();
            visLevel = lvl;
            visFrames++;
        } else {
            visDetach();
            if (visPk) visPk.fill(0);
            visLevel = 0;
            ctx.fillStyle = '#8a93a6';
            ctx.font = '15px system-ui,sans-serif';
            const msg = !playingNow ? 'Play a station to see its sound'
                : visWhy === 'cors' ? "This stream doesn't allow audio analysis (browser CORS), so it can't be drawn"
                    : visWhy === 'unsupported' ? 'The visualiser needs Web Audio, which this browser lacks' : 'Connecting the visualiser…';
            ctx.fillText(msg, W / 2, top + ah * 0.45);
        }
        {
            const nowFps = performance.now();
            if (!visFpsAt) visFpsAt = nowFps;
            visFpsN++;
            const el = nowFps - visFpsAt;
            if (el >= 450) {
                visFpsVal = Math.round((visFpsN * 1000) / el);
                visFpsN = 0;
                visFpsAt = nowFps;
            }
            if (visFpsVal > 0) {
                const fpsTxt = visFpsVal + ' fps';
                ctx.save();
                ctx.font = '600 11px ui-monospace,SFMono-Regular,Menlo,monospace';
                const tw = ctx.measureText(fpsTxt).width;
                const bx = W - tw - 24, by = top + 4;
                ctx.fillStyle = 'rgba(10,14,24,0.62)';
                ctx.beginPath();
                if (ctx.roundRect) ctx.roundRect(bx, by, tw + 14, 20, 6);
                else ctx.rect(bx, by, tw + 14, 20);
                ctx.fill();
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#94a3b8';
                ctx.fillText(fpsTxt, W - 17, by + 10.5);
                ctx.restore();
            }
        }
        if (playingNow) {
            const t = flagLabel(i, names[i]);
            ctx.font = '600 17px system-ui,sans-serif';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#000';
            ctx.strokeText(t, W / 2, bot - 6);
            ctx.fillStyle = '#3cdcff';
            ctx.fillText(t, W / 2, bot - 6);
            const tip = flagTip(i);
            if (tip) {
                ctx.font = '11px system-ui,sans-serif';
                ctx.strokeText(tip, W / 2, bot - 22);
                ctx.fillStyle = '#e8c21a';
                ctx.fillText(tip, W / 2, bot - 22);
            }
        }   // the clock's title line: cyan, outlined, along the bottom
        ctx.textAlign = 'start';
        if (visInFocus() && mapMode === 'vis') draw();   // next frame; stops by itself when the mode changes or focus is lost
    }

    function syncVisFocus() {
        if (!visInFocus()) {
            visDetach();
            if (raf) { cancelAnimationFrame(raf); raf = 0; }
        } else if (mapMode === 'vis') {
            visLast = 0;
            if (snd && audio === elX && core.state.state === 'playing') {
                const g = snd.graph();
                if (g && g.ctx && g.ctx.state === 'suspended') {
                    try { g.ctx.resume().catch(() => {}); } catch {}
                }
            }
            draw();
        }
    }
    document.addEventListener('visibilitychange', syncVisFocus);
    addEventListener('blur', () => { winFocused = false; syncVisFocus(); });
    addEventListener('focus', () => { winFocused = true; syncVisFocus(); });
    addEventListener('pageshow', () => { winFocused = typeof document.hasFocus === 'function' ? document.hasFocus() : true; syncVisFocus(); });
    {
        const mm = $('#mmap');
        if (mm) mm.addEventListener('click', e => {
            const b = e.target.closest('button');
            if (!b) return;
            if (b.id === 'mm-sim') setMapMode('sim');
            if (b.id === 'mm-geo') setMapMode('geo');
            if (b.id === 'mm-vis') {
                if (mapMode === 'vis') visSetStyle(nextVisStyle(visStyle), true); else setMapMode('vis');
            }
        });
    }

// legend
    $$('#legend').innerHTML = `<div id="lgt">${esc(tr('legend'))} ▾</div>` + GROUPS.map((g, k) => `<div class="lg" data-g="${k}"><span class="dot" style="background:${PAL[k % PAL.length]}"></span>${esc(g)}</div>`).join('') + `<div class="lg" data-g="255"><span class="dot" style="background:${GREY}"></span>${esc(tr('other'))}</div>`;
    $$('#legend').classList.add('hide');
    $$('#legend').addEventListener('click', e => {
        if (e.target.id === 'lgt') {
            $$('#legend').classList.toggle('hide');
            const open = !$$('#legend').classList.contains('hide');
            $$('#lgt').textContent = tr('legend') + (open ? ' ▴' : ' ▾');
            return;
        }
        const l = e.target.closest('.lg');
        if (!l || l.classList.contains('lgx')) return;
        const g = +l.dataset.g;
        hidden.has(g) ? hidden.delete(g) : hidden.add(g);
        l.classList.toggle('off');
        draw();
    });
    onLangChangeExtra = () => {
        pickCounts = null;
        drawQF();
        status();
        drawNpHeart();
        drawSnd();
        if (coreRef && coreRef.state) {
            const st = coreRef.state;
            drawPlayer(st);
            drawNpStatus(st);
        }
        if (typeof lastView === 'function' && lastView) lastView(true);
        else if (sel >= 0) selectStation(sel, false);
    };

    addEventListener('resize', fit);
    fit();
    status();
    {
        const sh = $('#sheet');
        if (sh) new MutationObserver(syncMapBlank).observe(sh, {attributes: true, attributeFilter: ['class']});
        syncMapBlank();
    }
    $$('#loading').remove();
    loadFlagged();
// service worker is registered from index.html (scope './')
    try {
        if (localStorage.getItem('radiomap.cv') === '1') setCV(true);
    } catch {
    }   // restore the Clean voice chip
    function fitMap() {
        const c = defaultCam(mapMode);
        sc = c.sc;
        ox = c.ox;
        oy = c.oy;
        cams[mapMode] = c;
        draw();
    }

    window.RM = {
        trending,
        trendRows,
        setTrending,
        loadTrending,
        trendHours,
        testAttr,
        ttfs: () => lastTtfs,
        listenS: () => lastListen,
        listenLog: () => listenSent.slice(),
        flagged: () => FLAGGED,
        setFlagged,
        flagTip,
        flagLabel,
        flagInfo,
        flagMark,
        loadFlagged,
        makeBackup,
        restoreBackup,
        backupKey,
        playCustomUrl,
        isUrlQuery,
        resolveStream,
        CUST,
        registerCustoms,
        urls,
        settings: settingsView,
        hideSheet,
        openSheet,
        peekSheet,
        sheetGone,
        clampCam,
        mapBlank: () => mapBlank,
        sheetExpanded,
        renders: () => renders,
        vis: () => ({
            rect: visRect,
            frames: visFrames,
            level: visLevel,
            attached: !!visTap,
            why: visWhy,
            engine: VIZ && VIZ.ready() && !visJs ? 'wasm' : 'js',
            wasm: VIZ ? VIZ.state() : 'absent',
            style: visStyle,
            mode: VIZ ? VIZ.mode() : -1,
            ms: VIZ ? VIZ.stats : null,
            err: visMsg || (VIZ ? VIZ.error() : ''),
            setStyle: st => visSetStyle(st, false),
            forceJs: v => {
                visJs = !!v;
            }
        }),
        setMapMode,
        fitMap,
        cam: () => ({
            sc,
            ox,
            oy,
            W,
            H,
            box: mapMode === 'geo' ? {minx: 0, miny: 0, maxx: 1, maxy: 0.5} : {...simBox},
            band: mapMode === 'geo' ? geoBand() : simBand()
        }),
        isHls,
        nativeHLS: () => nativeHLS,
        setForceHlsJs: v => {
            forceHlsJs = !!v;
        },
        hls: () => HlsLib,
        HLS,
        mapMode: () => mapMode,
        geoReady: () => geoReady,
        geoCount: () => geoCount,
        geoCountries: () => geoCountries,
        hasGeo: i => !!(hasGeo && hasGeo[i]),
        gxOf: i => gx && gx[i],
        gyOf: i => gy && gy[i],
        world: () => world,
        rg: () => rg,
        isRu,
        isKo,
        isZh,
        isJa,
        isEs,
        diag,
        bytesFrom,
        liked,
        likedList,
        LIKED,
        cleanOf,
        cleanView,
        setCV,
        getCV: () => CV,
        CLEAN,
        profiledCount,
        setEZ,
        getEZ: () => EZ,
        easyScore,
        noteGlossUtt,
        EASY,
        isTalkSt,
        isGlossLang,
        snd: () => snd,
        sess: () => sess,
        soundTaste,
        soundView,
        stationProfile,
        loadSeed,
        toggleHeart,
        askPersist,
        stoState: () => stoState,
        SND,
        b64d,
        elP,
        elX,
        curEl: () => audio,
        passFilters,
        setCtx,
        getCtx: () => CTX,
        playFromList,
        startMix,
        checkVersion,
        BUILD,
        FIL: () => FIL,
        setFIL: (f) => {
            FIL = {cc: f.cc || [], lang: f.lang || []};
            applyFilters();
        },
        LGROUP,
        openPicker,
        cls,
        purity,
        isPure,
        passQF,
        setQF: k => {
            const next = k || '';
            if (QF === next) return;
            QF = next;
            applyFilters();
        },
        getQF: () => QF,
        filtersOpen: () => searchOpen(),
        setFiltersOpen: v => {
            setSearchOpen(!!v);
        },
        setSearchOpen,
        searchOpen,
        core,
        hal,
        classify,
        ERR,
        nameMatches,
        showAllNames,
        submitQuery,
        render,
        parseQuery,
        facetSearch,
        runFacet,
        forYou,
        history,
        tasteVector,
        getStats: () => stats,
        setStats: x => {
            stats = x;
        },
        onmap,
        NV,
        cc,
        LI,
        LANGV,
        POP,
        play,
        stop,
        UUID,
        N,
        T,
        A,
        eng,
        runQuery,
        stationTags,
        stationArts,
        ARTISTS,
        selectArtist,
        VER,
        names,
        TAGS,
        stationVec,
        tagQuery,
        selectStation,
        selectTags,
        backend: () => backendName
    };
})().catch(err => {
    console.error(err);
    let el = document.getElementById('loading');
    if (!el) {
        el = document.createElement('div');
        el.id = 'loading';
        document.body.appendChild(el);
    }
    el.style.cssText += ';position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#0b0e14;color:#cdd6e4;font:15px system-ui,sans-serif;text-align:center;padding:20px';
    el.textContent = '';
    const m = document.createElement('div');
    m.style.color = '#f66';
    const trErr = (k, p, fb) => (window.I18N ? window.I18N.t(k, p, fb) : fb);
    m.textContent = trErr('failed_to_load', {err: err && err.message || err}, 'Failed to load: ' + (err && err.message || err));
    const b = document.createElement('button');
    b.textContent = trErr('reload', 'Reload');
    b.style.cssText = 'font:inherit;padding:10px 26px;border-radius:8px;border:0;background:#ffb84d;color:#000;cursor:pointer';
    b.onclick = () => rmRepair('init failed: ' + (err && err.message));
    const h = document.createElement('div');
    h.style.cssText = 'opacity:.7;font-size:13px';
    h.textContent = trErr('reload_hint', 'Reload fetches a fresh copy of the app. Your history and favourites stay on this device.');
    el.append(m, b, h);
});
