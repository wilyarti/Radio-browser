// Radio Map sound analysis engine: routes CORS-enabled streams through Web Audio -> AudioWorklet -> soundprof WASM.
// Safety rules: playback never waits on analysis; a stream is only routed through Web Audio after a CORS probe
// succeeded (or once known good); any failure on the CORS element falls straight back to the plain element; streams
// without CORS are never touched (a no-CORS MediaElementSource would be silent). BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.RadioSound = function (o) {
    const KEY = 'radiomap.cors.v1';
    let cache = {};
    try {
        cache = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    } catch {
    }
    const save = () => {
        try {
            localStorage.setItem(KEY, JSON.stringify(cache));
        } catch {
        }
    };
    const strike = key => (cache[key] === -1 || cache[key] === 0 ? 0 : -1);   // first failure -1 (retry next play), second 0
    const supported = !!(window.AudioContext && window.AudioWorkletNode && window.WebAssembly && window.fetch);
    let enabled = supported && localStorage.getItem('radiomap.sound') !== 'off';
    let ctx = null, mediaSrc = null, src = null, dly = null, ready = null, wl = null, mod = null, node = null, cur = null, lastSp = null;
    let aeOn = false, sttListeners = new Set();

    function ensure(force) {
        if (!enabled && !(force && supported)) return null;
        if (!ctx) {
            try {
                ctx = new AudioContext({latencyHint: 'playback'});
            } catch (e) {
                o.log('AudioContext failed', e);
                enabled = false;
                return null;
            }
            src = ctx.createGain();         // shared audio bus for CORS <audio> and audio_engine.wasm worklet
            mediaSrc = ctx.createMediaElementSource(o.cors);
            mediaSrc.connect(src);
            src.connect(ctx.destination);   // both CORS <audio> and WASM engine play through here
            ctx.onstatechange = () => o.onCtxState && o.onCtxState(ctx.state);
        }
        // worklet module + wasm; a failed load (flaky network at launch) is retried once after 3 s and again on the next play
        if (!ready) {
            const load = () => Promise.all([wl || (wl = ctx.audioWorklet.addModule(o.worklet).catch(e => {
                wl = null;
                throw e;
            })),
                mod || o.wasm().then(b => WebAssembly.compile(b)).then(m => {
                    mod = m;
                })]);
            ready = load().catch(() => new Promise(r => setTimeout(r, 3000)).then(load))
                .catch(e => {
                    o.log('sound analysis unavailable for now', e);
                    ready = null;
                });
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {
        });
        return ctx;
    }

    // http streams: Chrome auto-upgrades them to https on an https page; the CORS element is given the https URL explicitly
    // Android app (window.RMApp): its native proxy fetches http streams itself, so an https page may play and analyse them as is
    const pageHttps = location.protocol === 'https:' && !window.RMApp;
    const xurl = url => pageHttps && /^http:/i.test(url) ? 'https:' + url.slice(5) : url;
    const httpsOK = url => /^https:/i.test(xurl(url)) || !pageHttps;
    const api = {
        supported, cache, xurl,
        enabled: () => enabled,
        setEnabled(v) {
            enabled = !!v && supported;
            localStorage.setItem('radiomap.sound', enabled ? 'on' : 'off');
            if (!enabled) api.stop();
        },
        running: () => !!ctx && ctx.state === 'running',
        // element for this station. The CORS element only when the stream is known to allow CORS and audio can flow.
        choose(key, url, force) {   // force: RU gloss wants the CORS player even with sound analysis switched off
            if ((!enabled && !force) || !httpsOK(url)) return o.plain;
            ensure(force);
            return cache[key] === 1 && api.running() ? o.cors : o.plain;
        },
        unknown: (key, url, force) => (enabled || force) && httpsOK(url) && !(cache[key] >= 0),   // -1 = failed once: probe again (a busy or flaky server is not a verdict)
        // CORS probe: GET with mode cors, abort right after the headers (costs a few kB of the stream)
        async probe(key, url) {
            const ac = new AbortController(), to = setTimeout(() => ac.abort(), 5000);
            try {
                const r = await fetch(xurl(url), {
                    mode: 'cors',
                    cache: 'no-store',
                    signal: ac.signal,
                    credentials: 'omit'
                });
                ac.abort();
                const ct = (r.headers.get('content-type') || '').toLowerCase(), ok = r.ok && !/html/.test(ct);
                cache[key] = ok ? 1 : strike(key);
                save();
                return ok;
            } catch (e) {
                if (!ac.signal.aborted) {
                    cache[key] = strike(key);
                    save();
                }
                return false;
            }   // a timeout is not a verdict
            finally {
                clearTimeout(to);
            }
        },
        mark(key, v) {
            cache[key] = v;
            save();
        },
        fail(key) {
            cache[key] = strike(key);
            save();
        },   // two strikes before a station is treated as no-CORS
        // start analysing the CORS element (call on 'playing'); one fresh worklet node per session
        async start(key) {
            if (!enabled || !ensure()) return false;
            await ready;
            if (!mod || !wl || !api.running()) return false;
            api.stop();
            node = new AudioWorkletNode(ctx, 'soundprof', {
                numberOfInputs: 1,
                numberOfOutputs: 1,
                outputChannelCount: [1],
                channelCount: 2,
                channelCountMode: 'explicit'
            });
            node.port.onmessage = e => {
                const m = e.data;
                if (m.type === 'snap') {
                    lastSp = m.res[0];
                    o.onSnap(m.key, m.res, m.vec, m.kind);
                } else if (m.type === 'zeros') o.onZeros(m.key);
            };
            node.port.postMessage({type: 'module', module: mod});
            node.port.postMessage({type: 'start', key});
            src.connect(node);
            node.connect(ctx.destination);   // outputs silence; keeps the node in the render graph
            cur = key;
            return true;
        },
        stop() {
            if (!node) return;
            const n = node;
            node = null;
            cur = null;
            n.port.postMessage({type: 'stop'});
            setTimeout(() => {
                try {
                    src.disconnect(n);
                } catch {
                }
                try {
                    n.disconnect();
                } catch {
                }
            }, 300);
        },   // let the final snapshot through
        active: () => cur,
        // RU gloss: the graph (CORS element source) and a playback delay so words can be shown as they are heard.
        graph(force) {
            return ensure(force) ? {ctx, src, out: dly} : null;
        },
        setDelay(sec) {
            if (!ctx) return;
            if (sec > 0) {   // a fresh delay line: starts silent (no replay of the last seconds), then the delayed programme
                if (dly) {
                    try {
                        src.disconnect(dly);
                    } catch {
                    }
                    try {
                        dly.disconnect();
                    } catch {
                    }
                }
                dly = ctx.createDelay(Math.max(6, sec));
                dly.delayTime.value = sec;
                try {
                    src.disconnect(ctx.destination);
                } catch {
                }
                src.connect(dly);
                dly.connect(ctx.destination);
            } else if (dly) {   // back to live
                try {
                    src.disconnect(dly);
                } catch {
                }
                try {
                    dly.disconnect();
                } catch {
                }
                dly = null;
                src.connect(ctx.destination);
            }
        },
        delay: () => dly ? dly.delayTime.value : 0,
        lastSpeech: () => lastSp,
        httpsOK,
        // Portable C99 WASM audio engine (aew.js) hooks: attach Tap 1 PCM to the shared bus and fan out Tap 3 (16 kHz FIR STT)
        attachEngine(aeNode) {
            if (src && aeNode) try { aeNode.connect(src); } catch {}
        },
        detachEngine(aeNode) {
            if (src && aeNode) try { aeNode.disconnect(src); } catch {}
        },
        aeActive: () => aeOn,
        setAeActive(v) {
            aeOn = !!v;
        },
        onStt(fn) {
            sttListeners.add(fn);
            return () => sttListeners.delete(fn);
        },
        emitStt(msg) {
            for (const fn of sttListeners) {
                try { fn(msg); } catch {}
            }
        },
    };
    return api;
};
