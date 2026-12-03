// Radio Map visualiser: the ESP32-P4 radio alarm clock's RING and FFT (spectrum analyser) screens, running as WebAssembly (clockvis.wasm).
// The wasm module does the maths and the rasterising (Hann window, 2048-point FFT, 64 log bands, levels / peak caps, the clock's colour
// ramps, ring discs, bar pixels); this file feeds it the newest 2048 samples from a Web Audio AnalyserNode and paints the result with Canvas 2D.
// It only runs when asked for a frame: the caller drives it from requestAnimationFrame while the view is open and the page is visible.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.ClockVis = (function () {
    const NF = 2048, SPEC_W = 200, MARK = {
        30: '30',
        60: '60',
        125: '125',
        250: '250',
        500: '500',
        1000: '1k',
        2000: '2k',
        4000: '4k',
        8000: '8k',
        16000: '16k'
    };
    let state = 'idle', ex = null, mem = null, loading = null, rate = 0, lastT = 0, mode = 0, pcmPtr = 0, bandsPtr = 0,
        err = '';
    let rc = null, rctx = null, sc = null, sctx = null;
    const stats = {frames: 0, wasmMs: 0, paintMs: 0, lastMs: 0};
    const ema = (a, v) => (a ? a * 0.95 + v * 0.05 : v);
    const cvs = (w, h) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    };

    function load(getBytes) {
        if (loading) return loading;
        if (!window.WebAssembly) {
            state = 'failed';
            err = 'no WebAssembly';
            return Promise.resolve(false);
        }
        state = 'loading';
        loading = Promise.resolve().then(getBytes).then(b => WebAssembly.instantiate(b, {})).then(r => {
            ex = r.instance.exports;
            mem = ex.memory;
            pcmPtr = ex.pcm();
            bandsPtr = ex.bands();
            state = 'ready';
            return true;
        }).catch(e => {
            state = 'failed';
            err = String(e && e.message || e);
            console.warn('radiomap: clockvis.wasm failed, using the JS visualiser', e);
            loading = null;
            return false;
        });
        return loading;
    }

    function setMode(m) {
        mode = m ? 1 : 0;
        if (ex) ex.set_mode(mode);
    }

    // one frame: analyser -> wasm -> canvas. rect = {x, y, w, h} in CSS px of ctx; dpr = device pixels per CSS px. Returns the loudest bar, 0..255.
    function frame(an, ctx, rect, dpr) {
        const t0 = performance.now(), sr = an.context.sampleRate;
        if (!rate) {
            ex.init(sr);
            ex.set_mode(mode);
            rate = sr;
        } else if (sr !== rate) {
            ex.set_rate(sr);
            rate = sr;
        }
        const pcm = new Float32Array(mem.buffer, pcmPtr, NF);
        an.getFloatTimeDomainData(pcm);
        const dt = lastT ? (t0 - lastT) / 1000 : 0.033;
        lastT = t0;
        ex.analyse(t0 >>> 0, dt);
        let lvl = 0;
        {
            const b = new Float32Array(mem.buffer, bandsPtr, 64);
            for (let i = 0; i < 64; i++) if (b[i] > lvl) lvl = b[i];
        }
        let t1;
        if (mode === 0) {
            const side = Math.max(60, Math.min(rect.w, rect.h)),
                k = Math.max(1, Math.min(3, Math.round(side * dpr / 480)));
            const S = ex.ring_side(k), px = ex.ring_render(k, t0 >>> 0, dt);
            t1 = performance.now();
            if (!rc || rc.width !== S) {
                rc = cvs(S, S);
                rctx = rc.getContext('2d');
            }
            rctx.putImageData(new ImageData(new Uint8ClampedArray(mem.buffer, px, S * S * 4), S, S), 0, 0);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(rc, rect.x + (rect.w - side) / 2, rect.y + (rect.h - side) / 2, side, side);
        } else {
            // the clock's analyser is 800x480 (a 200x120 scratch scaled 4x); the scratch gets taller on a portrait screen so the bars use the space
            const h = Math.max(120, Math.min(300, Math.round(SPEC_W * rect.h / rect.w))),
                s = Math.min(rect.w / 800, rect.h / (4 * h)), px = ex.spec_render(h);
            const nl = ex.spec_labels();
            t1 = performance.now();
            if (!sc) {
                sc = cvs(SPEC_W, h);
                sctx = sc.getContext('2d');
            }
            if (sc.height !== h) sc.height = h;
            sctx.putImageData(new ImageData(new Uint8ClampedArray(mem.buffer, px, SPEC_W * h * 4), SPEC_W, h), 0, 0);
            ctx.save();
            ctx.translate(rect.x + (rect.w - 800 * s) / 2, rect.y + (rect.h - 4 * h * s) / 2);
            ctx.scale(s, s);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(sc, 0, 0, 800, 4 * h);
            const fs = Math.max(16, 10 / s), bottom = ex.spec_bottom(h) * 4;   // drawSpectrum(): ticks + labels under the baseline, caption top-left
            ctx.font = `${fs}px system-ui,sans-serif`;
            ctx.textAlign = 'center';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 3 / s * 0.6;
            ctx.strokeStyle = '#000';
            ctx.fillStyle = '#828ca5';
            ctx.strokeStyle = '#000';
            for (let i = 0; i < nl; i++) {
                const x = ex.label_x(i) * 4, t = MARK[Math.round(ex.label_hz(i))] || '';
                ctx.fillRect(x, bottom + 1, Math.max(1, 1 / s), 5);
                ctx.strokeText(t, x, bottom + 6 + fs);
                ctx.fillText(t, x, bottom + 6 + fs);
            }
            ctx.textAlign = 'left';
            const cap = `${ex.fft_points()}-pt FFT  clockvis.wasm (radix-2, scalar)`;
            ctx.strokeText(cap, 16, 8 + fs);
            ctx.fillText(cap, 16, 8 + fs);
            ctx.restore();
        }
        const t2 = performance.now();
        stats.frames++;
        stats.wasmMs = ema(stats.wasmMs, t1 - t0);
        stats.paintMs = ema(stats.paintMs, t2 - t1);
        stats.lastMs = t2 - t0;
        return Math.round(Math.min(1, lvl) * 255);
    }

    return {
        load,
        setMode,
        frame,
        state: () => state,
        error: () => err,
        mode: () => mode,
        stats,
        ready: () => state === 'ready',
        reset() {
            rate = 0;
            lastT = 0;
            if (ex) ex.init(44100);
        },
        wasmBytes: () => mem ? mem.buffer.byteLength : 0
    };
})();
