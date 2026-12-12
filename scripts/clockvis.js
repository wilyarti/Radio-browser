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
    const PARAMS_KEY = 'radiomap.clockvis.params.v2';
    const MODE_KEYS = ['ring', 'fft'];
    const DEFAULT_BY_MODE = {
        ring: { palette: -1, srOverride: 0, gainMul: 1.0, dbSpan: 54, smoothMs: 45, decayRate: 1.25, peakHoldMs: 350, trebleTilt: 3.0 },
        fft:  { palette: -1, srOverride: 0, gainMul: 1.0, dbSpan: 68, smoothMs: 45, decayRate: 1.25, peakHoldMs: 350, trebleTilt: 0.0 }
    };
    const allParams = (() => {
        const out = {};
        let saved = null;
        try {
            const raw = localStorage.getItem(PARAMS_KEY);
            if (raw) saved = JSON.parse(raw);
        } catch (e) {}
        for (const k of MODE_KEYS) {
            out[k] = Object.assign({}, DEFAULT_BY_MODE[k], (saved && saved[k]) || {});
        }
        return out;
    })();
    function modeKey() { return mode ? 'fft' : 'ring'; }
    function curParams() { return allParams[modeKey()]; }
    function saveParams() {
        try {
            localStorage.setItem(PARAMS_KEY, JSON.stringify(allParams));
        } catch (e) {}
    }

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

    function pushParamsToWasm() {
        if (!ex) return;
        const params = curParams();
        if (typeof ex.set_params === 'function') {
            ex.set_params(
                Number(params.srOverride) || 0,
                Number(params.gainMul) || 1.0,
                Number(params.dbSpan) || 54,
                Number(params.smoothMs) || 45,
                Number(params.decayRate) || 1.25,
                Number(params.peakHoldMs) || 0,
                Number(params.trebleTilt) || 0
            );
        }
        if (typeof ex.lock_palette === 'function') {
            const pal = Number(params.palette);
            if (pal >= 0) ex.lock_palette(1, pal | 0);
            else ex.lock_palette(0, 0);
        }
    }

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
            pushParamsToWasm();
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
        const next = m ? 1 : 0;
        const changed = next !== mode;
        mode = next;
        if (ex) { ex.set_mode(mode); pushParamsToWasm(); }
        if (changed && modal) syncControlsToParams();
    }

    // one frame: analyser -> wasm -> canvas. rect = {x, y, w, h} in CSS px of ctx; dpr = device pixels per CSS px. Returns the loudest bar, 0..255.
    function frame(an, ctx, rect, dpr) {
        const t0 = performance.now();
        const cp = curParams();
        const sr = (cp.srOverride >= 8000 ? cp.srOverride : an.context.sampleRate) || 48000;
        if (!rate) {
            ex.init(sr);
            ex.set_mode(mode);
            pushParamsToWasm();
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

    // ---- Live ClockVis Tuner Modal UI (RING & FFT) ----
    let uiBuilt = false, tuneBtn = null, modal = null, curStyle = 'ring';
    const SLIDERS = [
        { key: 'gainMul', label: 'Sensitivity / Gain', min: 0.25, max: 3.50, step: 0.05, fmt: v => v.toFixed(2) + '×' },
        { key: 'dbSpan', label: 'Dynamic Range', min: 24, max: 90, step: 1, fmt: v => Math.round(v) + ' dB' },
        { key: 'smoothMs', label: 'Smoothing (τ)', min: 10, max: 180, step: 5, fmt: v => Math.round(v) + ' ms' },
        { key: 'decayRate', label: 'Decay Rate', min: 0.20, max: 3.50, step: 0.05, fmt: v => v.toFixed(2) + ' /s' },
        { key: 'peakHoldMs', label: 'Peak Hold', min: 0, max: 1000, step: 25, fmt: v => Math.round(v) + ' ms' },
        { key: 'trebleTilt', label: 'Treble Tilt', min: -3.0, max: 6.0, step: 0.2, fmt: v => (v >= 0 ? '+' : '') + v.toFixed(1) + ' dB/oct' }
    ];
    const PAL_NAMES = {
        '-1': 'Auto Cycle (24s)',
        '0': 'Neon Rainbow',
        '1': 'Neon Cyber',
        '2': 'Neon Acid',
        '3': 'Neon Plasma',
        '4': 'Neon Sunset'
    };

    function syncControlsToParams() {
        if (!modal) return;
        const params = curParams();
        const palSel = modal.querySelector('#cv-pal');
        const palLbl = modal.querySelector('#cvv-pal');
        const pk = String(Number(params.palette));
        if (palSel) palSel.value = pk;
        if (palLbl) palLbl.textContent = PAL_NAMES[pk] || 'Auto Cycle (24s)';
        const srSel = modal.querySelector('#cv-sr');
        const srLbl = modal.querySelector('#cvv-sr');
        if (srSel) srSel.value = String(params.srOverride || 0);
        if (srLbl) srLbl.textContent = params.srOverride ? params.srOverride + ' Hz' : 'Auto';
        for (const s of SLIDERS) {
            const inp = modal.querySelector('#cv-' + s.key);
            const valEl = modal.querySelector('#cvv-' + s.key);
            if (inp) inp.value = String(params[s.key]);
            if (valEl) valEl.textContent = s.fmt(Number(params[s.key]));
        }
    }

    function ensureUi() {
        if (uiBuilt || typeof document === 'undefined' || !document.body) return;
        uiBuilt = true;

        const style = document.createElement('style');
        style.textContent =
            '#cv-tune-btn{position:fixed;right:12px;top:calc(env(safe-area-inset-top) + 114px);z-index:12;' +
            'display:none;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;' +
            'border:1px solid rgba(255,255,255,.16);background:rgba(22,26,34,.82);backdrop-filter:blur(8px);' +
            'color:#e8ebf1;font:600 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
            '#cv-tune-btn:active{transform:scale(.97)}' +
            '#cv-tuner{position:fixed;inset:0;z-index:30;display:none;align-items:flex-end;justify-content:center;' +
            'background:transparent;pointer-events:none;padding:12px 10px calc(env(safe-area-inset-bottom) + 12px)}' +
            '#cv-tuner.open{display:flex}' +
            '#cv-tuner-card{pointer-events:auto;width:min(440px,100%);max-height:44vh;display:flex;flex-direction:column;' +
            'background:rgba(12,15,22,.46);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.16);border-radius:16px;' +
            'color:#e8ebf1;box-shadow:0 12px 32px rgba(0,0,0,.35);overflow:hidden}' +
            '#cv-tuner-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #262d3b}' +
            '#cv-tuner-hd b{font-size:14px}' +
            '#cv-tuner-body{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 28px 10px 14px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(255,184,77,.7) rgba(255,255,255,.08)}' +
            '#cv-tuner-body::-webkit-scrollbar{width:8px}' +
            '#cv-tuner-body::-webkit-scrollbar-track{background:rgba(255,255,255,.06);border-radius:4px}' +
            '#cv-tuner-body::-webkit-scrollbar-thumb{background:rgba(255,184,77,.65);border-radius:4px}' +
            '#cv-tuner-body::-webkit-scrollbar-thumb:hover{background:rgba(255,184,77,.9)}' +
            '.cv-row{display:flex;flex-direction:column;gap:4px}' +
            '.cv-top{display:flex;justify-content:space-between;font-size:12px;color:#c8d0de}' +
            '.cv-top span:last-child{color:#ffb84d;font-variant-numeric:tabular-nums;font-weight:600}' +
            '.cv-row input[type=range]{width:100%;accent-color:#ffb84d;margin:0;touch-action:pan-y}' +
            '.cv-row select{background:#11151d;color:#e8ebf1;border:1px solid #2f3747;border-radius:8px;padding:7px 10px;font-size:13px}' +
            '#cv-tuner-ft{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #262d3b}' +
            '#cv-tuner-ft button{flex:1;padding:9px 10px;border-radius:10px;border:1px solid #313949;background:#1a202c;color:#e8ebf1;font:600 12px/1 system-ui;cursor:pointer}' +
            '#cv-tuner-ft button.pri{background:#ffb84d;color:#11141b;border-color:#ffb84d}';
        document.head.appendChild(style);

        tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.id = 'cv-tune-btn';
        tuneBtn.textContent = '⚙ Tune Ring';
        tuneBtn.addEventListener('click', () => {
            syncControlsToParams();
            modal.classList.add('open');
        });
        document.body.appendChild(tuneBtn);

        modal = document.createElement('div');
        modal.id = 'cv-tuner';
        modal.innerHTML =
            '<div id="cv-tuner-card" role="dialog" aria-label="Visualiser Algorithm Settings">' +
            '  <div id="cv-tuner-hd"><b id="cv-tuner-title">Ring Visualiser Algorithm</b><span id="cv-wasm-badge" style="font-size:11px;color:#8a93a6">C99 WASM</span></div>' +
            '  <div id="cv-tuner-body">' +
            '    <div class="cv-row">' +
            '      <div class="cv-top"><span>Ring Colour Palette</span><span id="cvv-pal">Auto Cycle (24s)</span></div>' +
            '      <select id="cv-pal">' +
            '        <option value="-1">Auto Cycle (24s)</option>' +
            '        <option value="0">Neon Rainbow</option>' +
            '        <option value="1">Neon Cyber</option>' +
            '        <option value="2">Neon Acid</option>' +
            '        <option value="3">Neon Plasma</option>' +
            '        <option value="4">Neon Sunset</option>' +
            '      </select>' +
            '    </div>' +
            '    <div class="cv-row">' +
            '      <div class="cv-top"><span>Sample Rate</span><span id="cvv-sr">Auto</span></div>' +
            '      <select id="cv-sr">' +
            '        <option value="0">Auto (AudioContext)</option>' +
            '        <option value="22050">22050 Hz</option>' +
            '        <option value="44100">44100 Hz</option>' +
            '        <option value="48000">48000 Hz</option>' +
            '        <option value="96000">96000 Hz</option>' +
            '      </select>' +
            '    </div>' +
            SLIDERS.map(s =>
                '<div class="cv-row">' +
                '  <div class="cv-top"><span>' + s.label + '</span><span id="cvv-' + s.key + '"></span></div>' +
                '  <input id="cv-' + s.key + '" type="range" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '">' +
                '</div>'
            ).join('') +
            '  </div>' +
            '  <div id="cv-tuner-ft">' +
            '    <button type="button" id="cv-reset">Reset</button>' +
            '    <button type="button" id="cv-copy">Copy JSON</button>' +
            '    <button type="button" id="cv-close" class="pri">Done</button>' +
            '  </div>' +
            '</div>';

        modal.addEventListener('click', e => {
            if (e.target === modal) modal.classList.remove('open');
        });
        document.body.appendChild(modal);

        modal.querySelector('#cv-pal').addEventListener('change', e => {
            const params = curParams();
            params.palette = Number(e.target.value) | 0;
            const pk = String(params.palette);
            const palLbl = modal.querySelector('#cvv-pal');
            if (palLbl) palLbl.textContent = PAL_NAMES[pk] || 'Auto Cycle (24s)';
            saveParams();
            pushParamsToWasm();
        });

        modal.querySelector('#cv-sr').addEventListener('change', e => {
            const params = curParams();
            params.srOverride = Number(e.target.value) || 0;
            const srLbl = modal.querySelector('#cvv-sr');
            if (srLbl) srLbl.textContent = params.srOverride ? params.srOverride + ' Hz' : 'Auto';
            saveParams();
            pushParamsToWasm();
        });

        for (const s of SLIDERS) {
            const inp = modal.querySelector('#cv-' + s.key);
            const onSlider = () => {
                const params = curParams();
                const v = Number(inp.value);
                params[s.key] = v;
                const valEl = modal.querySelector('#cvv-' + s.key);
                if (valEl) valEl.textContent = s.fmt(v);
                saveParams();
                pushParamsToWasm();
            };
            inp.addEventListener('input', onSlider);
            inp.addEventListener('change', onSlider);
        }

        modal.querySelector('#cv-reset').addEventListener('click', () => {
            Object.assign(curParams(), DEFAULT_BY_MODE[modeKey()]);
            saveParams();
            pushParamsToWasm();
            syncControlsToParams();
        });

        modal.querySelector('#cv-copy').addEventListener('click', () => {
            const btn = modal.querySelector('#cv-copy');
            const out = JSON.stringify({ vis: modeKey(), ...curParams() }, null, 2);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(out).then(() => {
                    btn.textContent = 'Copied!';
                    setTimeout(() => { btn.textContent = 'Copy JSON'; }, 1200);
                }).catch(() => {});
            }
        });

        modal.querySelector('#cv-close').addEventListener('click', () => {
            modal.classList.remove('open');
        });
        syncControlsToParams();
    }

    function setUiVisible(vis, styleName) {
        ensureUi();
        const changed = Boolean(styleName && styleName !== curStyle);
        if (styleName) curStyle = styleName;
        if (changed && modal) syncControlsToParams();
        if (tuneBtn) {
            tuneBtn.style.display = vis ? 'inline-flex' : 'none';
            tuneBtn.textContent = curStyle === 'fft' ? '⚙ Tune FFT' : '⚙ Tune Ring';
        }
        if (!vis && modal) modal.classList.remove('open');
        const title = modal && modal.querySelector('#cv-tuner-title');
        if (title) title.textContent = curStyle === 'fft' ? 'FFT Analyser Algorithm' : 'Ring Visualiser Algorithm';
        const badge = modal && modal.querySelector('#cv-wasm-badge');
        if (badge) badge.textContent = state === 'ready' ? 'C99 WASM' : state;
    }

    return {
        load,
        setMode,
        frame,
        setUiVisible,
        getParams: () => Object.assign({}, curParams()),
        state: () => state,
        error: () => err,
        mode: () => mode,
        stats,
        ready: () => state === 'ready',
        reset() {
            rate = 0;
            lastT = 0;
            if (ex) {
                const p = curParams();
                ex.init(p.srOverride >= 8000 ? p.srOverride : 44100);
                pushParamsToWasm();
            }
        },
        wasmBytes: () => mem ? mem.buffer.byteLength : 0
    };
})();
