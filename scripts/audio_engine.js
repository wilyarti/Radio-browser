// Radio Map portable C99 WASM audio engine bridge (core/audio_engine -> web/bin/audio_engine.wasm).
// Streams CORS-enabled MP3/WAV radio streams via fetch() into the 'audio-engine' AudioWorklet,
// outputting Tap 1 pure PCM into RadioSound's Web Audio bus (playback + soundprof + clockvis)
// and Tap 3 anti-aliased 16 kHz mono PCM directly to rugloss / sherpa-asr.
// Automatically falls back to <audio> / hls.js for HLS, AAC, Ogg, or non-CORS streams.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.RadioAudioEngine = function (o) {
    const KEY = 'radiomap.ae';
    const supported = !!(window.AudioContext && window.AudioWorkletNode && window.WebAssembly && window.fetch && window.ReadableStream);
    let enabled = supported && localStorage.getItem(KEY) !== 'off';

    let wlPromise = null, modPromise = null, mod = null;
    let node = null, ac = null, session = 0, active = false, playing = false, curSecs = 0, vol = 1.0;

    // Content-Types that core/audio_engine.wasm currently decodes natively (MP3 + WAV).
    const isSupportedContentType = (ct, url) => {
        const c = (ct || '').toLowerCase();
        if (!c) return /\.(mp3|wav)(\?|$)/i.test(url || '');
        if (/audio\/(mpeg|mp3|wav|x-wav|wave|vnd\.wave)/i.test(c)) return true;
        if (/application\/octet-stream/i.test(c) && /\.(mp3|wav)(\?|$)/i.test(url || '')) return true;
        return false;
    };

    async function ensureLoaded(ctx) {
        if (!wlPromise) {
            wlPromise = ctx.audioWorklet.addModule(o.worklet).catch(err => {
                wlPromise = null;
                throw err;
            });
        }
        if (!modPromise) {
            modPromise = o.wasm().then(b => WebAssembly.compile(b)).then(m => {
                mod = m;
                return m;
            }).catch(err => {
                modPromise = null;
                throw err;
            });
        }
        await Promise.all([wlPromise, modPromise]);
        return mod;
    }

    function teardown() {
        active = false;
        playing = false;
        curSecs = 0;
        if (ac) {
            try { ac.abort(); } catch {}
            ac = null;
        }
        if (node) {
            const n = node;
            node = null;
            try { n.port.postMessage({type: 'stop'}); } catch {}
            if (o.snd && o.snd.detachEngine) o.snd.detachEngine(n);
            try { n.disconnect(); } catch {}
        }
        if (o.snd && o.snd.setAeActive) o.snd.setAeActive(false);
    }

    const api = {
        supported,
        enabled: () => enabled,
        setEnabled(v) {
            enabled = !!v && supported;
            localStorage.setItem(KEY, enabled ? 'on' : 'off');
            if (!enabled) api.stop();
        },
        active: () => active,
        playing: () => active && playing,
        currentTime: () => curSecs,
        setVolume(v) {
            vol = Math.max(0, Math.min(1, Number(v) || 0));
            if (node) {
                try { node.port.postMessage({type: 'volume', v: vol}); } catch {}
            }
        },
        stop() {
            session++;
            teardown();
        },
        async start(url, cb) {
            const my = ++session;
            teardown();
            if (!enabled || !o.snd) {
                cb && cb.onFallback && cb.onFallback('disabled');
                return false;
            }
            const g = o.snd.graph(true);
            if (!g || g.ctx.state !== 'running') {
                cb && cb.onFallback && cb.onFallback('ctx-not-running');
                return false;
            }
            const ctx = g.ctx;
            try {
                await ensureLoaded(ctx);
            } catch (err) {
                if (my !== session) return false;
                o.log && o.log('audio_engine load failed, falling back', err);
                cb && cb.onFallback && cb.onFallback('wasm-load');
                return false;
            }
            if (my !== session) return false;

            const ctrl = new AbortController();
            ac = ctrl;
            let resp;
            try {
                // Request ICY StreamTitle metadata just like ESP32 (Icy-MetaData: 1);
                // if the stream server rejects the CORS preflight for that header, retry cleanly without it.
                try {
                    resp = await fetch(url, {
                        mode: 'cors',
                        cache: 'no-store',
                        credentials: 'omit',
                        headers: {'Icy-MetaData': '1'},
                        signal: ctrl.signal
                    });
                } catch (icyErr) {
                    if (my !== session || ctrl.signal.aborted) throw icyErr;
                    resp = await fetch(url, {
                        mode: 'cors',
                        cache: 'no-store',
                        credentials: 'omit',
                        signal: ctrl.signal
                    });
                }
            } catch (err) {
                if (my !== session) return false;
                window.SysLog && window.SysLog.w('NET', 'WASM fetch CORS/network error -> <audio> fallback');
                cb && cb.onFallback && cb.onFallback('fetch-cors');
                return false;
            }
            if (my !== session) {
                try { ctrl.abort(); } catch {}
                return false;
            }
            if (!resp.ok || !resp.body) {
                try { ctrl.abort(); } catch {}
                window.SysLog && window.SysLog.w('NET', 'WASM HTTP ' + resp.status + ' -> <audio> fallback');
                cb && cb.onFallback && cb.onFallback('http-' + resp.status);
                return false;
            }
            const ct = resp.headers.get('content-type') || '';
            if (!isSupportedContentType(ct, url)) {
                try { ctrl.abort(); } catch {}
                window.SysLog && window.SysLog.d('DEC', 'WASM unsupported codec ' + (ct || 'unknown') + ' -> <audio> fallback');
                cb && cb.onFallback && cb.onFallback('codec:' + (ct || 'unknown'));
                return false;
            }

            const metaint = parseInt(resp.headers.get('icy-metaint') || '0', 10) || 0;
            const n = new AudioWorkletNode(ctx, 'audio-engine', {
                numberOfInputs: 0,
                numberOfOutputs: 1,
                outputChannelCount: [2]
            });
            node = n;
            active = true;
            if (o.snd.attachEngine) o.snd.attachEngine(n);
            if (o.snd.setAeActive) o.snd.setAeActive(true);

            // Startup watchdog: if no PCM frame decodes within 6 s, fall back cleanly to <audio>
            const startTimer = setTimeout(() => {
                if (my === session && active && !playing) {
                    o.log && o.log('audio_engine decode timeout, falling back');
                    teardown();
                    cb && cb.onFallback && cb.onFallback('decode-timeout');
                }
            }, 6000);

            n.port.onmessage = ev => {
                if (my !== session) return;
                const m = ev.data;
                if (!m) return;
                if (m.type === 'ready') {
                    n.port.postMessage({type: 'start', metaint});
                    n.port.postMessage({type: 'volume', v: vol});
                } else if (m.type === 'playing') {
                    clearTimeout(startTimer);
                    playing = true;
                    window.SysLog && window.SysLog.d('DEC', 'WASM playing ' + (m.rate || '?') + 'Hz ' + (m.ch || '?') + 'ch');
                    cb && cb.onPlaying && cb.onPlaying(m);
                } else if (m.type === 'progress') {
                    curSecs = m.secs || 0;
                    cb && cb.onProgress && cb.onProgress(curSecs);
                } else if (m.type === 'stt') {
                    if (o.snd && o.snd.emitStt) o.snd.emitStt(m);
                } else if (m.type === 'meta') {
                    cb && cb.onMeta && cb.onMeta(m.title);
                } else if (m.type === 'error') {
                    clearTimeout(startTimer);
                    const wasPlaying = playing;
                    teardown();
                    if (!wasPlaying) {
                        cb && cb.onFallback && cb.onFallback(m.msg || 'decode-error');
                    } else {
                        cb && cb.onEnded && cb.onEnded();
                    }
                }
            };
            n.port.postMessage({type: 'module', module: mod});

            // Pump HTTP response body chunks into AudioWorklet (zero-copy ArrayBuffer transfer)
            const reader = resp.body.getReader();
            (async () => {
                try {
                    while (my === session && active) {
                        const {done, value} = await reader.read();
                        if (done) {
                            clearTimeout(startTimer);
                            if (my === session && active) {
                                const wasPlaying = playing;
                                teardown();
                                if (!wasPlaying) cb && cb.onFallback && cb.onFallback('eof');
                                else cb && cb.onEnded && cb.onEnded();
                            }
                            break;
                        }
                        if (value && value.byteLength > 0 && node === n) {
                            const copy = value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
                            n.port.postMessage({type: 'chunk', buf: copy}, [copy]);
                        }
                    }
                } catch (err) {
                    clearTimeout(startTimer);
                    if (my === session && active) {
                        const wasPlaying = playing;
                        teardown();
                        if (!wasPlaying) cb && cb.onFallback && cb.onFallback('stream-err');
                        else cb && cb.onEnded && cb.onEnded();
                    }
                } finally {
                    try { reader.releaseLock(); } catch {}
                }
            })();

            return true;
        }
    };
    return api;
};
