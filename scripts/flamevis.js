// Radio Map visualiser: XScreenSaver / Scott Draves Fractal Flame (IFS chaos game).
// Driven by freestanding C99 WebAssembly (bin/flamevis.wasm from core/vis/flamevis.c)
// and rendered at native resolution with WebGL additive Gaussian point sprites.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.FlameVis = (function () {
    const PCM_N = 512;
    const PARAMS_KEY = 'radiomap.flame.params.v1';

    const DEFAULT_PARAMS = {
        colorScheme: 4,     // 0=Iridescent, 1=Green-Red, 2=Red-Green, 3=Blue-Red, 4=Rainbow, 5=Auto Cycle, 6=Classic Fire
        variation: 0,       // 0=Auto Morph, 1=Swirl, 2=Spherical, 3=Horseshoe, 4=Spiral, 5=Julia
        srOverride: 0,      // 0=Auto (AudioContext sampleRate)
        sensitivity: 1.15,
        trailFade: 0.10,    // lower = longer silky trails
        glowSize: 3.6,      // CSS px point-sprite diameter
        brightness: 0.16,   // additive alpha per point
        morphSpeed: 0.35,
        zoom: 0.82,
        symmetry: 3,
        hueSpeed: 0.04
    };

    const params = (() => {
        try {
            const raw = localStorage.getItem(PARAMS_KEY);
            if (raw) return Object.assign({}, DEFAULT_PARAMS, JSON.parse(raw));
        } catch (e) {}
        return Object.assign({}, DEFAULT_PARAMS);
    })();

    function saveParams() {
        try {
            localStorage.setItem(PARAMS_KEY, JSON.stringify(params));
        } catch (e) {}
    }

    let glCanvas = null, gl = null, failed = false;
    let fadeProg = null, ptProg = null, quadBuf = null, ptBuf = null;
    let uFadeAlpha = null;
    let aPt = -1, uAspect = null, uPtSize = null, uTime = null, uEnergy = null, uBright = null, uPalA = null, uPalB = null, uPalMix = null, uHueSpeed = null;

    let wasmState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
    let wasmEx = null, wasmMem = null, wasmSr = 0;
    let wasmPcmPtr = 0, wasmPtsPtr = 0, wasmPtCount = 0;
    let timeFloatBuf = null, timeByteBuf = null;
    let startMs = performance.now(), lastFrameMs = startMs;
    let needsClear = true;

    function pushParamsToWasm() {
        if (!wasmEx || typeof wasmEx.fv_set_params !== 'function') return;
        wasmEx.fv_set_params(
            Number(params.srOverride) || 0,
            Number(params.sensitivity) || 1.15,
            Number(params.variation) | 0,
            Number(params.morphSpeed) || 0.35,
            Number(params.zoom) || 0.82,
            Number(params.symmetry) | 0
        );
    }

    function loadWasm() {
        if (wasmState !== 'idle') return;
        if (!window.WebAssembly || typeof fetch !== 'function') {
            wasmState = 'failed';
            return;
        }
        wasmState = 'loading';
        const ver = (window.RM_V ? '?v=' + encodeURIComponent(window.RM_V) : '');
        fetch('bin/flamevis.wasm' + ver)
            .then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.arrayBuffer();
            })
            .then(bytes => WebAssembly.instantiate(bytes, {}))
            .then(({ instance }) => {
                wasmEx = instance.exports;
                wasmMem = wasmEx.memory;
                wasmEx.fv_init(48000);
                wasmSr = 48000;
                wasmPcmPtr = wasmEx.fv_pcm();
                wasmPtsPtr = wasmEx.fv_points();
                wasmPtCount = wasmEx.fv_point_count();
                pushParamsToWasm();
                wasmState = 'ready';
            })
            .catch(e => {
                console.warn('radiomap: flamevis.wasm failed', e);
                wasmState = 'failed';
            });
    }

    const FADE_VS = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;
    const FADE_FS = `
precision mediump float;
uniform float uAlpha;
void main() { gl_FragColor = vec4(0.031, 0.031, 0.063, uAlpha); }
`;

    const PT_VS = `
attribute vec3 aPt;
uniform vec2 uAspect;
uniform float uPtSize;
varying float vCol;
void main() {
    vCol = aPt.z;
    gl_Position = vec4(aPt.xy * uAspect, 0.0, 1.0);
    gl_PointSize = uPtSize;
}
`;
    const PT_FS = `
precision mediump float;
varying float vCol;
uniform float uTime;
uniform float uEnergy;
uniform float uBright;
uniform float uPalA;
uniform float uPalB;
uniform float uPalMix;
uniform float uHueSpeed;

vec3 neonRainbow(float t) {
    t = clamp(t, 0.0, 1.0);
    if (t < 0.18) return mix(vec3(1.00, 0.00, 0.80), vec3(1.00, 0.00, 0.33), t / 0.18);
    if (t < 0.36) return mix(vec3(1.00, 0.00, 0.33), vec3(1.00, 0.33, 0.00), (t - 0.18) / 0.18);
    if (t < 0.52) return mix(vec3(1.00, 0.33, 0.00), vec3(1.00, 0.93, 0.00), (t - 0.36) / 0.16);
    if (t < 0.68) return mix(vec3(1.00, 0.93, 0.00), vec3(0.22, 1.00, 0.08), (t - 0.52) / 0.16);
    if (t < 0.84) return mix(vec3(0.22, 1.00, 0.08), vec3(0.00, 1.00, 1.00), (t - 0.68) / 0.16);
    return mix(vec3(0.00, 1.00, 1.00), vec3(0.62, 0.00, 1.00), (t - 0.84) / 0.16);
}

vec3 neonCyber(float t) {
    t = clamp(t, 0.0, 1.0);
    if (t < 0.35) return mix(vec3(0.00, 1.00, 0.96), vec3(0.00, 0.47, 1.00), t / 0.35);
    if (t < 0.70) return mix(vec3(0.00, 0.47, 1.00), vec3(0.71, 0.00, 1.00), (t - 0.35) / 0.35);
    return mix(vec3(0.71, 0.00, 1.00), vec3(1.00, 0.00, 0.78), (t - 0.70) / 0.30);
}

vec3 neonAcid(float t) {
    t = clamp(t, 0.0, 1.0);
    if (t < 0.38) return mix(vec3(0.22, 1.00, 0.08), vec3(0.00, 1.00, 0.66), t / 0.38);
    if (t < 0.72) return mix(vec3(0.00, 1.00, 0.66), vec3(0.00, 0.93, 1.00), (t - 0.38) / 0.34);
    return mix(vec3(0.00, 0.93, 1.00), vec3(0.18, 0.36, 1.00), (t - 0.72) / 0.28);
}

vec3 neonPlasma(float t) {
    t = clamp(t, 0.0, 1.0);
    if (t < 0.35) return mix(vec3(0.54, 0.00, 1.00), vec3(1.00, 0.00, 0.60), t / 0.35);
    if (t < 0.70) return mix(vec3(1.00, 0.00, 0.60), vec3(1.00, 0.30, 0.00), (t - 0.35) / 0.35);
    return mix(vec3(1.00, 0.30, 0.00), vec3(1.00, 0.90, 0.00), (t - 0.70) / 0.30);
}

vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

vec3 schemeColor(float phase, float pal) {
    if (pal < 0.5) return hsv2rgb(vec3(phase, 1.0, 1.0));
    if (pal < 1.5) return neonCyber(phase);
    if (pal < 2.5) return neonAcid(phase);
    if (pal < 3.5) return neonPlasma(phase);
    if (pal < 4.5) return neonRainbow(phase);
    // 6: Neon Fire (hot neon crimson -> electric yellow)
    return mix(vec3(1.00, 0.00, 0.35), vec3(1.00, 0.94, 0.12), clamp(phase, 0.0, 1.0));
}

void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r2 = dot(d, d) * 4.0;
    if (r2 > 1.0) discard;
    float glow = exp(-r2 * 4.2);
    float phase = fract(vCol + uTime * uHueSpeed);
    vec3 colA = schemeColor(phase, uPalA);
    vec3 colB = schemeColor(phase, uPalB);
    vec3 col = mix(colA, colB, uPalMix);
    float a = glow * uBright * (0.72 + 0.55 * uEnergy);
    gl_FragColor = vec4(col, a);
}
`;

    function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            console.warn('radiomap: flamevis shader error', gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    }

    function link(vsSrc, fsSrc) {
        const vs = compile(gl.VERTEX_SHADER, vsSrc);
        const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) return null;
        const p = gl.createProgram();
        gl.attachShader(p, vs);
        gl.attachShader(p, fs);
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            console.warn('radiomap: flamevis link error', gl.getProgramInfoLog(p));
            return null;
        }
        return p;
    }

    function dropGl() {
        gl = null;
        glCanvas = null;
        fadeProg = null;
        ptProg = null;
        quadBuf = null;
        ptBuf = null;
        needsClear = true;
    }

    function ensureGl() {
        if (gl && !gl.isContextLost()) return true;
        if (gl) dropGl();
        if (failed) return false;
        try {
            glCanvas = document.createElement('canvas');
            glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dropGl(); }, false);
            gl = glCanvas.getContext('webgl', {
                antialias: false,
                alpha: false,
                depth: false,
                preserveDrawingBuffer: true
            }) || glCanvas.getContext('experimental-webgl', { preserveDrawingBuffer: true });
            if (!gl) { failed = true; return false; }

            fadeProg = link(FADE_VS, FADE_FS);
            ptProg = link(PT_VS, PT_FS);
            if (!fadeProg || !ptProg) { failed = true; return false; }

            uFadeAlpha = gl.getUniformLocation(fadeProg, 'uAlpha');
            aPt = gl.getAttribLocation(ptProg, 'aPt');
            uAspect = gl.getUniformLocation(ptProg, 'uAspect');
            uPtSize = gl.getUniformLocation(ptProg, 'uPtSize');
            uTime = gl.getUniformLocation(ptProg, 'uTime');
            uEnergy = gl.getUniformLocation(ptProg, 'uEnergy');
            uBright = gl.getUniformLocation(ptProg, 'uBright');
            uPalA = gl.getUniformLocation(ptProg, 'uPalA');
            uPalB = gl.getUniformLocation(ptProg, 'uPalB');
            uPalMix = gl.getUniformLocation(ptProg, 'uPalMix');
            uHueSpeed = gl.getUniformLocation(ptProg, 'uHueSpeed');

            quadBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

            ptBuf = gl.createBuffer();
            loadWasm();
            needsClear = true;
            return true;
        } catch (e) {
            console.warn('radiomap: flamevis init failed', e);
            failed = true;
            return false;
        }
    }

    function frame(analyser, ctx2d, rect, dpr) {
        if (!ensureGl()) return 0;
        const pw = Math.max(64, Math.round(rect.w * dpr));
        const ph = Math.max(64, Math.round(rect.h * dpr));
        if (glCanvas.width !== pw || glCanvas.height !== ph) {
            glCanvas.width = pw;
            glCanvas.height = ph;
            needsClear = true;
        }
        if (wasmState !== 'ready' || !wasmEx) return 0;

        const nowMs = performance.now();
        const t = (nowMs - startMs) * 0.001;
        const dt = Math.max(0.001, Math.min(0.05, (nowMs - lastFrameMs) * 0.001));
        lastFrameMs = nowMs;

        const sr = (analyser && analyser.context && analyser.context.sampleRate) || 48000;
        if (sr !== wasmSr) {
            wasmEx.fv_set_rate(sr);
            wasmSr = sr;
        }
        const pcmView = new Float32Array(wasmMem.buffer, wasmPcmPtr, PCM_N);
        if (analyser) {
            if (typeof analyser.getFloatTimeDomainData === 'function') {
                const nTime = analyser.fftSize || PCM_N;
                if (nTime <= PCM_N) {
                    analyser.getFloatTimeDomainData(pcmView.subarray(0, nTime));
                    if (nTime < PCM_N) pcmView.fill(0, nTime);
                } else {
                    if (!timeFloatBuf || timeFloatBuf.length !== nTime) timeFloatBuf = new Float32Array(nTime);
                    analyser.getFloatTimeDomainData(timeFloatBuf);
                    pcmView.set(timeFloatBuf.subarray(nTime - PCM_N));
                }
            } else {
                const nTime = analyser.fftSize || PCM_N;
                if (!timeByteBuf || timeByteBuf.length !== nTime) timeByteBuf = new Uint8Array(nTime);
                analyser.getByteTimeDomainData(timeByteBuf);
                const off = Math.max(0, nTime - PCM_N);
                for (let i = 0; i < PCM_N; i++) {
                    pcmView[i] = i + off < nTime ? (timeByteBuf[i + off] - 128) / 128 : 0;
                }
            }
        } else {
            pcmView.fill(0);
        }

        const energy = wasmEx.fv_step(t, dt);
        const peak = wasmEx.fv_peak_byte();
        const ptView = new Float32Array(wasmMem.buffer, wasmPtsPtr, wasmPtCount * 3);

        gl.viewport(0, 0, pw, ph);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);

        if (needsClear) {
            gl.clearColor(0.031, 0.031, 0.063, 1.0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            needsClear = false;
        } else {
            /* GPU trail fade quad */
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(fadeProg);
            const aFadePos = gl.getAttribLocation(fadeProg, 'aPos');
            gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
            gl.enableVertexAttribArray(aFadePos);
            gl.vertexAttribPointer(aFadePos, 2, gl.FLOAT, false, 0, 0);
            const fadeA = Math.min(0.65, Math.max(0.02, (Number(params.trailFade) || 0.10) * (dt * 60.0)));
            gl.uniform1f(uFadeAlpha, fadeA);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        /* Additive glowing fractal points */
        let palA = Number(params.colorScheme) | 0;
        let palB = palA;
        let palMix = 0;
        if (palA === 5) {
            const RING_ORDER = [4, 1, 2, 3];
            const cycle = (t % 96) / 24;
            palA = RING_ORDER[Math.floor(cycle) & 3];
            palB = RING_ORDER[(Math.floor(cycle) + 1) & 3];
            const inSlot = t % 24;
            palMix = inSlot > 22 ? Math.min(1, (inSlot - 22) / 2) : 0;
        }

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(ptProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
        gl.bufferData(gl.ARRAY_BUFFER, ptView, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(aPt);
        gl.vertexAttribPointer(aPt, 3, gl.FLOAT, false, 0, 0);

        const aspect = pw / ph;
        const ax = aspect >= 1 ? 1.0 / aspect : 1.0;
        const ay = aspect >= 1 ? 1.0 : aspect;
        gl.uniform2f(uAspect, ax, ay);
        gl.uniform1f(uPtSize, Math.max(1.5, (Number(params.glowSize) || 3.6) * dpr));
        gl.uniform1f(uTime, t);
        gl.uniform1f(uEnergy, energy);
        gl.uniform1f(uBright, Number(params.brightness) || 0.16);
        gl.uniform1f(uPalA, palA);
        gl.uniform1f(uPalB, palB);
        gl.uniform1f(uPalMix, palMix);
        gl.uniform1f(uHueSpeed, Number(params.hueSpeed) || 0);

        gl.drawArrays(gl.POINTS, 0, wasmPtCount);

        ctx2d.drawImage(glCanvas, rect.x, rect.y, rect.w, rect.h);
        return peak;
    }

    function reset() {
        needsClear = true;
        if (wasmEx) wasmEx.fv_reset();
    }

    // ---- Live Flame Tuner Modal UI ----
    let uiBuilt = false, tuneBtn = null, modal = null;
    const SLIDERS = [
        { key: 'sensitivity', label: 'Sensitivity / Gain', min: 0.25, max: 3.00, step: 0.05, fmt: v => v.toFixed(2) + '×' },
        { key: 'trailFade', label: 'Trail Fade (lower = silkier)', min: 0.03, max: 0.35, step: 0.01, fmt: v => v.toFixed(2) },
        { key: 'glowSize', label: 'Glow Point Size', min: 1.5, max: 8.0, step: 0.2, fmt: v => v.toFixed(1) + ' px' },
        { key: 'brightness', label: 'Filament Brightness', min: 0.05, max: 0.40, step: 0.01, fmt: v => v.toFixed(2) },
        { key: 'morphSpeed', label: 'Morph Speed', min: 0.05, max: 1.20, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'zoom', label: 'Scale / Zoom', min: 0.40, max: 1.40, step: 0.02, fmt: v => v.toFixed(2) + '×' },
        { key: 'symmetry', label: 'Rotational Symmetry', min: 1, max: 6, step: 1, fmt: v => Math.round(v) + '-fold' },
        { key: 'hueSpeed', label: 'Hue Drift', min: 0.0, max: 0.15, step: 0.005, fmt: v => v.toFixed(3) }
    ];
    const PAL_NAMES = ['Neon Iridescent', 'RING · Neon Cyber', 'RING · Neon Acid', 'RING · Neon Plasma', 'RING · Neon Rainbow', 'RING · Auto Cycle (24s)', 'Neon Fire'];
    const VAR_NAMES = ['Auto Morph', 'Swirl', 'Spherical', 'Horseshoe', 'Spiral', 'Julia'];

    function syncControlsToParams() {
        if (!modal) return;
        const palSel = modal.querySelector('#ft-pal');
        const palLbl = modal.querySelector('#ftv-pal');
        if (palSel) palSel.value = String(params.colorScheme | 0);
        if (palLbl) palLbl.textContent = PAL_NAMES[params.colorScheme | 0] || 'RING · Neon Rainbow';
        const varSel = modal.querySelector('#ft-var');
        const varLbl = modal.querySelector('#ftv-var');
        if (varSel) varSel.value = String(params.variation | 0);
        if (varLbl) varLbl.textContent = VAR_NAMES[params.variation | 0] || 'Auto Morph';
        const srSel = modal.querySelector('#ft-sr');
        const srLbl = modal.querySelector('#ftv-sr');
        if (srSel) srSel.value = String(params.srOverride || 0);
        if (srLbl) srLbl.textContent = params.srOverride ? params.srOverride + ' Hz' : 'Auto';
        for (const s of SLIDERS) {
            const inp = modal.querySelector('#ft-' + s.key);
            const valEl = modal.querySelector('#ftv-' + s.key);
            if (inp) inp.value = String(params[s.key]);
            if (valEl) valEl.textContent = s.fmt(Number(params[s.key]));
        }
    }

    function ensureUi() {
        if (uiBuilt || typeof document === 'undefined' || !document.body) return;
        uiBuilt = true;

        const style = document.createElement('style');
        style.textContent =
            '#flame-tune-btn{position:fixed;right:12px;top:calc(env(safe-area-inset-top) + 114px);z-index:12;' +
            'display:none;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;' +
            'border:1px solid rgba(255,255,255,.16);background:rgba(22,26,34,.82);backdrop-filter:blur(8px);' +
            'color:#e8ebf1;font:600 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
            '#flame-tune-btn:active{transform:scale(.97)}' +
            '#flame-tuner{position:fixed;inset:0;z-index:30;display:none;align-items:flex-end;justify-content:center;' +
            'background:transparent;pointer-events:none;padding:12px 10px calc(env(safe-area-inset-bottom) + 12px)}' +
            '#flame-tuner.open{display:flex}' +
            '#flame-tuner-card{pointer-events:auto;width:min(440px,100%);max-height:44vh;display:flex;flex-direction:column;' +
            'background:rgba(12,15,22,.46);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.16);border-radius:16px;' +
            'color:#e8ebf1;box-shadow:0 12px 32px rgba(0,0,0,.35);overflow:hidden}' +
            '#flame-tuner-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #262d3b}' +
            '#flame-tuner-hd b{font-size:14px}' +
            '#flame-tuner-body{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 28px 10px 14px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(255,184,77,.7) rgba(255,255,255,.08)}' +
            '#flame-tuner-body::-webkit-scrollbar{width:8px}' +
            '#flame-tuner-body::-webkit-scrollbar-track{background:rgba(255,255,255,.06);border-radius:4px}' +
            '#flame-tuner-body::-webkit-scrollbar-thumb{background:rgba(255,184,77,.65);border-radius:4px}' +
            '#flame-tuner-body::-webkit-scrollbar-thumb:hover{background:rgba(255,184,77,.9)}' +
            '.ft-row{display:flex;flex-direction:column;gap:4px}' +
            '.ft-top{display:flex;justify-content:space-between;font-size:12px;color:#c8d0de}' +
            '.ft-top span:last-child{color:#ffb84d;font-variant-numeric:tabular-nums;font-weight:600}' +
            '.ft-row input[type=range]{width:100%;accent-color:#ffb84d;margin:0;touch-action:pan-y}' +
            '.ft-row select{background:#11151d;color:#e8ebf1;border:1px solid #2f3747;border-radius:8px;padding:7px 10px;font-size:13px}' +
            '#flame-tuner-ft{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #262d3b}' +
            '#flame-tuner-ft button{flex:1;padding:9px 10px;border-radius:10px;border:1px solid #313949;background:#1a202c;color:#e8ebf1;font:600 12px/1 system-ui;cursor:pointer}' +
            '#flame-tuner-ft button.pri{background:#ffb84d;color:#11141b;border-color:#ffb84d}';
        document.head.appendChild(style);

        tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.id = 'flame-tune-btn';
        tuneBtn.textContent = '⚙ Tune Flame';
        tuneBtn.addEventListener('click', () => {
            syncControlsToParams();
            modal.classList.add('open');
        });
        document.body.appendChild(tuneBtn);

        modal = document.createElement('div');
        modal.id = 'flame-tuner';
        modal.innerHTML =
            '<div id="flame-tuner-card" role="dialog" aria-label="Fractal Flame Settings">' +
            '  <div id="flame-tuner-hd"><b>Fractal Flame (IFS) Algorithm</b><span id="ft-wasm-badge" style="font-size:11px;color:#8a93a6">C99 WASM + GL</span></div>' +
            '  <div id="flame-tuner-body">' +
            '    <div class="ft-row">' +
            '      <div class="ft-top"><span>Colour Scheme</span><span id="ftv-pal">RING · Neon Rainbow</span></div>' +
            '      <select id="ft-pal">' +
            '        <option value="4">RING · Neon Rainbow</option>' +
            '        <option value="1">RING · Neon Cyber</option>' +
            '        <option value="2">RING · Neon Acid</option>' +
            '        <option value="3">RING · Neon Plasma</option>' +
            '        <option value="5">RING · Auto Cycle (24s)</option>' +
            '        <option value="6">Neon Fire</option>' +
            '        <option value="0">Neon Iridescent</option>' +
            '      </select>' +
            '    </div>' +
            '    <div class="ft-row">' +
            '      <div class="ft-top"><span>Fractal Variation</span><span id="ftv-var">Auto Morph</span></div>' +
            '      <select id="ft-var">' +
            '        <option value="0">Auto Morph</option>' +
            '        <option value="1">Swirl</option>' +
            '        <option value="2">Spherical</option>' +
            '        <option value="3">Horseshoe</option>' +
            '        <option value="4">Spiral</option>' +
            '        <option value="5">Julia</option>' +
            '      </select>' +
            '    </div>' +
            '    <div class="ft-row">' +
            '      <div class="ft-top"><span>Sample Rate</span><span id="ftv-sr">Auto</span></div>' +
            '      <select id="ft-sr">' +
            '        <option value="0">Auto (AudioContext)</option>' +
            '        <option value="22050">22050 Hz</option>' +
            '        <option value="44100">44100 Hz</option>' +
            '        <option value="48000">48000 Hz</option>' +
            '        <option value="96000">96000 Hz</option>' +
            '      </select>' +
            '    </div>' +
            SLIDERS.map(s =>
                '<div class="ft-row">' +
                '  <div class="ft-top"><span>' + s.label + '</span><span id="ftv-' + s.key + '"></span></div>' +
                '  <input id="ft-' + s.key + '" type="range" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '">' +
                '</div>'
            ).join('') +
            '  </div>' +
            '  <div id="flame-tuner-ft">' +
            '    <button type="button" id="ft-reset">Reset</button>' +
            '    <button type="button" id="ft-copy">Copy JSON</button>' +
            '    <button type="button" id="ft-close" class="pri">Done</button>' +
            '  </div>' +
            '</div>';

        modal.addEventListener('click', e => {
            if (e.target === modal) modal.classList.remove('open');
        });
        document.body.appendChild(modal);

        modal.querySelector('#ft-pal').addEventListener('change', e => {
            params.colorScheme = Number(e.target.value) | 0;
            const palLbl = modal.querySelector('#ftv-pal');
            if (palLbl) palLbl.textContent = PAL_NAMES[params.colorScheme] || 'RING · Rainbow';
            saveParams();
        });
        modal.querySelector('#ft-var').addEventListener('change', e => {
            params.variation = Number(e.target.value) | 0;
            const varLbl = modal.querySelector('#ftv-var');
            if (varLbl) varLbl.textContent = VAR_NAMES[params.variation] || 'Auto Morph';
            saveParams();
            pushParamsToWasm();
        });
        modal.querySelector('#ft-sr').addEventListener('change', e => {
            params.srOverride = Number(e.target.value) || 0;
            const srLbl = modal.querySelector('#ftv-sr');
            if (srLbl) srLbl.textContent = params.srOverride ? params.srOverride + ' Hz' : 'Auto';
            saveParams();
            pushParamsToWasm();
        });
        for (const s of SLIDERS) {
            const inp = modal.querySelector('#ft-' + s.key);
            const onSlider = () => {
                const v = Number(inp.value);
                params[s.key] = v;
                const valEl = modal.querySelector('#ftv-' + s.key);
                if (valEl) valEl.textContent = s.fmt(v);
                saveParams();
                pushParamsToWasm();
            };
            inp.addEventListener('input', onSlider);
            inp.addEventListener('change', onSlider);
        }
        modal.querySelector('#ft-reset').addEventListener('click', () => {
            Object.assign(params, DEFAULT_PARAMS);
            saveParams();
            pushParamsToWasm();
            syncControlsToParams();
        });
        modal.querySelector('#ft-copy').addEventListener('click', () => {
            const btn = modal.querySelector('#ft-copy');
            const out = JSON.stringify({ vis: 'flame', ...params }, null, 2);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(out).then(() => {
                    btn.textContent = 'Copied!';
                    setTimeout(() => { btn.textContent = 'Copy JSON'; }, 1200);
                }).catch(() => {});
            }
        });
        modal.querySelector('#ft-close').addEventListener('click', () => {
            modal.classList.remove('open');
        });
        syncControlsToParams();
    }

    function setUiVisible(vis) {
        ensureUi();
        if (tuneBtn) tuneBtn.style.display = vis ? 'inline-flex' : 'none';
        if (!vis && modal) modal.classList.remove('open');
        const badge = modal && modal.querySelector('#ft-wasm-badge');
        if (badge) badge.textContent = wasmState === 'ready' ? 'C99 WASM + GL' : wasmState;
    }

    return {
        ready: () => !failed,
        usingWasm: () => wasmState === 'ready',
        getParams: () => Object.assign({}, params),
        setUiVisible,
        frame,
        reset
    };
})();
