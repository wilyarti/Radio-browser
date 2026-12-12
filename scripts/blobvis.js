// Radio Map visualiser: Zero-G audio-reactive 3D WebGL Ferrofluid Blob (BLOB mode).
// Driven by freestanding C99 WebAssembly (bin/blobvis.wasm from core/vis/blobvis.c)
// with amplitude-mapped RING colour presets (Green-Red, Red-Green, Blue-Red, Rainbow, Auto)
// and a live-tunable settings modal.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.BlobVis = (function () {
    const LAT = 64, LON = 84;
    const NUM_VERTS = (LAT + 1) * (LON + 1);
    const NUM_INDICES = LAT * LON * 6;
    const FFT_N = 512;
    const BANDS = 32;
    const NUM_SPIKES = 36;
    const PARAMS_KEY = 'radiomap.blob.params.v2';

    const DEFAULT_PARAMS = {
        colorScheme: 4,      // 0=Iridescent, 1=Green-Red, 2=Red-Green, 3=Blue-Red, 4=Rainbow, 5=Auto Cycle
        srOverride: 44100,   // 0 = Auto (AudioContext sampleRate)
        sensitivity: 1.0,
        cuspBeta: 7.0,
        cuspGamma: 0.60,
        hOn: 0.65,
        hOff: 0.50,
        kSpring: 265,
        cDamp: 12,
        coreVolScale: 0.54,
        volConserve: 0.020,
        rippleAmp: 2.5,
        rotSpeed: 0.22,
        hueSpeed: 0.030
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

    // Ferrofluid cusp kernel LUT (used by JS fallback before WASM is ready)
    const CUSP_MIN_D = 0.55;
    const CUSP_INV_RANGE = 1.0 / (1.0 - CUSP_MIN_D);
    const CUSP_LUT_N = 512;
    const cuspLut = new Float32Array(CUSP_LUT_N + 1);

    function rebuildJsCuspLut() {
        const beta = Math.max(1.5, Math.min(20, Number(params.cuspBeta) || 7.2));
        const gamma = Math.max(0.45, Math.min(2.2, Number(params.cuspGamma) || 0.65));
        const edge = Math.exp(-beta * Math.pow(1.0 - CUSP_MIN_D, gamma));
        const invSpan = 1.0 / Math.max(1e-5, 1.0 - edge);
        for (let i = 0; i <= CUSP_LUT_N; i++) {
            const d = CUSP_MIN_D + (1.0 - CUSP_MIN_D) * (i / CUSP_LUT_N);
            const raw = Math.exp(-beta * Math.pow(Math.max(0, 1.0 - d), gamma));
            cuspLut[i] = Math.max(0, (raw - edge) * invSpan);
        }
    }
    rebuildJsCuspLut();

    let glCanvas = null, gl = null, prog = null;
    let aPos = -1, aNorm = -1;
    let uMVP = null, uModel = null, uTime = null, uEnergy = null, uCoreR = null, uPalA = null, uPalB = null, uPalMix = null, uHueSpeed = null;
    let posBuf = null, normBuf = null, idxBuf = null;
    let failed = false;

    // WASM module state (core/vis/blobvis.c -> bin/blobvis.wasm)
    let wasmState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
    let wasmEx = null, wasmMem = null, wasmSr = 0;
    let wasmPcmPtr = 0, wasmVertsPtr = 0, wasmNormsPtr = 0, wasmIdxUploaded = false;

    function pushParamsToWasm() {
        if (!wasmEx || typeof wasmEx.bv_set_params !== 'function') return;
        const hOn = Math.max(0.02, Math.min(0.80, Number(params.hOn) || 0.24));
        const hOff = Math.max(0.01, Math.min(hOn - 0.01, Number(params.hOff) || 0.11));
        wasmEx.bv_set_params(
            Number(params.srOverride) || 0,
            Number(params.sensitivity) || 1.0,
            Number(params.cuspBeta) || 7.2,
            Number(params.cuspGamma) || 0.65,
            hOn,
            hOff,
            Number(params.kSpring) || 105,
            Number(params.cDamp) || 19,
            Number(params.coreVolScale) || 0.24,
            Number(params.volConserve) || 0.008,
            Number(params.rippleAmp) || 0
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
        fetch('bin/blobvis.wasm' + ver)
            .then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.arrayBuffer();
            })
            .then(bytes => WebAssembly.instantiate(bytes, {}))
            .then(({ instance }) => {
                wasmEx = instance.exports;
                wasmMem = wasmEx.memory;
                wasmEx.bv_init(48000);
                wasmSr = 48000;
                wasmPcmPtr = wasmEx.bv_pcm();
                wasmVertsPtr = wasmEx.bv_verts();
                wasmNormsPtr = wasmEx.bv_norms();
                wasmIdxUploaded = false;
                pushParamsToWasm();
                wasmState = 'ready';
            })
            .catch(e => {
                console.warn('radiomap: blobvis.wasm unavailable, using JS fallback', e);
                wasmState = 'failed';
            });
    }

    const origX = new Float32Array(NUM_VERTS);
    const origY = new Float32Array(NUM_VERTS);
    const origZ = new Float32Array(NUM_VERTS);
    const verts = new Float32Array(NUM_VERTS * 3);
    const norms = new Float32Array(NUM_VERTS * 3);
    const indices = new Uint16Array(NUM_INDICES);

    const bandFast = new Float32Array(BANDS);
    const bandSlow = new Float32Array(BANDS);
    const bandFlux = new Float32Array(BANDS);
    let agcPeak = 0.35;
    let rmsAgcPeak = 0.18;
    let rmsFast = 0;
    let rmsSlow = 0;
    let rmsFlux = 0;
    let lastCoreR = 0.50;
    let freqBuf = null;
    let timeFloatBuf = null;
    let timeByteBuf = null;
    let startMs = performance.now();
    let lastFrameMs = startMs;

    const spikeX = new Float32Array(NUM_SPIKES);
    const spikeY = new Float32Array(NUM_SPIKES);
    const spikeZ = new Float32Array(NUM_SPIKES);
    const spikeBand = new Uint8Array(NUM_SPIKES);
    const spikeAmp = new Float32Array(NUM_SPIKES);

    (function buildSphere() {
        let v = 0;
        for (let lat = 0; lat <= LAT; lat++) {
            const theta = (lat * Math.PI) / LAT;
            const sinT = Math.sin(theta), cosT = Math.cos(theta);
            for (let lon = 0; lon <= LON; lon++) {
                const phi = lon === LON ? 0 : (lon * 2 * Math.PI) / LON;
                origX[v] = Math.cos(phi) * sinT;
                origY[v] = cosT;
                origZ[v] = Math.sin(phi) * sinT;
                v++;
            }
        }
        let k = 0;
        for (let lat = 0; lat < LAT; lat++) {
            for (let lon = 0; lon < LON; lon++) {
                const a = lat * (LON + 1) + lon;
                const b = a + (LON + 1);
                indices[k++] = a;
                indices[k++] = a + 1;
                indices[k++] = b;
                indices[k++] = b;
                indices[k++] = a + 1;
                indices[k++] = b + 1;
            }
        }
    })();

    (function buildSpikes() {
        const golden = Math.PI * (3 - Math.sqrt(5));
        const bandPerm = new Uint8Array(NUM_SPIKES);
        for (let i = 0; i < NUM_SPIKES; i++) bandPerm[i] = ((i * BANDS) / NUM_SPIKES) | 0;
        let rng = 0x9E3779B9 >>> 0;
        for (let i = NUM_SPIKES - 1; i > 0; i--) {
            rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
            const j = rng % (i + 1);
            const tmp = bandPerm[i]; bandPerm[i] = bandPerm[j]; bandPerm[j] = tmp;
        }
        for (let i = 0; i < NUM_SPIKES; i++) {
            rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
            const jy = (((rng & 0xFFFF) / 65535) - 0.5) * 0.08;
            rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
            const jth = (((rng & 0xFFFF) / 65535) - 0.5) * 0.45;
            const fy = Math.max(-0.98, Math.min(0.98, 1 - ((i + 0.5) / NUM_SPIKES) * 2 + jy));
            const rad = Math.sqrt(Math.max(0, 1 - fy * fy));
            const th = golden * i + jth;
            const fx = Math.cos(th) * rad, fz = Math.sin(th) * rad;
            let bestV = 0, bestD = -2;
            for (let u = 0; u < NUM_VERTS; u++) {
                const d = fx * origX[u] + fy * origY[u] + fz * origZ[u];
                if (d > bestD) { bestD = d; bestV = u; }
            }
            spikeX[i] = origX[bestV];
            spikeY[i] = origY[bestV];
            spikeZ[i] = origZ[bestV];
            spikeBand[i] = bandPerm[i];
        }
    })();

    const VS = `
attribute vec3 aPos;
attribute vec3 aNorm;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec3 vLocalPos;
varying vec3 vWorldNorm;
void main() {
    vLocalPos = aPos;
    vWorldNorm = normalize((uModel * vec4(aNorm, 0.0)).xyz);
    gl_Position = uMVP * vec4(aPos, 1.0);
}
`;

    const FS = `
precision mediump float;
varying vec3 vLocalPos;
varying vec3 vWorldNorm;
uniform float uTime;
uniform float uEnergy;
uniform float uCoreR;
uniform float uPalA;
uniform float uPalB;
uniform float uPalMix;
uniform float uHueSpeed;

// Exact match to clockvis.c rainbow_color(0..191)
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

vec3 schemeColor(float phase, float tipGlow, float pal) {
    if (pal < 0.5) {
        // 0: Neon Iridescent (frequency/spatial)
        float sat = mix(1.0, 0.85, tipGlow * 0.4);
        float val = 0.58 + 0.42 * tipGlow;
        return hsv2rgb(vec3(phase, sat, val));
    }
    if (pal < 1.5) return neonCyber(phase);    // 1: RING Neon Cyber
    if (pal < 2.5) return neonAcid(phase);     // 2: RING Neon Acid
    if (pal < 3.5) return neonPlasma(phase);   // 3: RING Neon Plasma
    return neonRainbow(phase);                 // 4: RING Neon Rainbow
}

void main() {
    vec3 N = normalize(vWorldNorm);
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L1 = normalize(vec3(0.55, 0.78, 0.82));
    vec3 L2 = normalize(vec3(-0.65, -0.35, 0.55));

    float r = length(vLocalPos);
    float tipGlow = smoothstep(max(0.55, uCoreR + 0.05), 1.45, r);
    float phase = fract(atan(vLocalPos.z, vLocalPos.x) / 6.2831853 + vLocalPos.y * 0.22 + uTime * uHueSpeed + tipGlow * 0.14);
    vec3 colA = schemeColor(phase, tipGlow, uPalA);
    vec3 colB = schemeColor(phase, tipGlow, uPalB);
    vec3 baseCol = mix(colA, colB, uPalMix);
    if (uPalA >= 0.5) baseCol *= (0.50 + 0.50 * tipGlow);

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0) * 0.38;
    vec3 col = baseCol * (0.32 + 0.76 * diff1 + diff2);

    vec3 H1 = normalize(L1 + V);
    float spec = pow(max(dot(N, H1), 0.0), 44.0);
    col += vec3(0.84, 0.92, 1.0) * spec * (0.65 + 0.45 * uEnergy);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.5);
    col += mix(vec3(0.28, 0.62, 0.95), baseCol * 1.35, 0.55) * fresnel * (0.45 + 0.50 * uEnergy);

    gl_FragColor = vec4(col, 1.0);
}
`;

    function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            console.warn('radiomap: blobvis shader error', gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    }

    function dropGl() {
        gl = null;
        glCanvas = null;
        prog = null;
        posBuf = null;
        normBuf = null;
        idxBuf = null;
        wasmIdxUploaded = false;
    }

    function ensureGl() {
        if (gl && !gl.isContextLost()) return true;
        if (gl) dropGl();
        if (failed) return false;
        try {
            glCanvas = document.createElement('canvas');
            glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dropGl(); }, false);
            gl = glCanvas.getContext('webgl', {
                antialias: true,
                alpha: true,
                depth: true,
                premultipliedAlpha: false,
                preserveDrawingBuffer: true
            }) || glCanvas.getContext('experimental-webgl');
            if (!gl) {
                failed = true;
                return false;
            }
            const vs = compile(gl.VERTEX_SHADER, VS);
            const fs = compile(gl.FRAGMENT_SHADER, FS);
            if (!vs || !fs) {
                failed = true;
                return false;
            }
            prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
                console.warn('radiomap: blobvis link error', gl.getProgramInfoLog(prog));
                failed = true;
                return false;
            }
            aPos = gl.getAttribLocation(prog, 'aPos');
            aNorm = gl.getAttribLocation(prog, 'aNorm');
            uMVP = gl.getUniformLocation(prog, 'uMVP');
            uModel = gl.getUniformLocation(prog, 'uModel');
            uTime = gl.getUniformLocation(prog, 'uTime');
            uEnergy = gl.getUniformLocation(prog, 'uEnergy');
            uCoreR = gl.getUniformLocation(prog, 'uCoreR');
            uPalA = gl.getUniformLocation(prog, 'uPalA');
            uPalB = gl.getUniformLocation(prog, 'uPalB');
            uPalMix = gl.getUniformLocation(prog, 'uPalMix');
            uHueSpeed = gl.getUniformLocation(prog, 'uHueSpeed');

            posBuf = gl.createBuffer();
            normBuf = gl.createBuffer();
            idxBuf = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
            loadWasm();
            return true;
        } catch (e) {
            console.warn('radiomap: blobvis init failed', e);
            failed = true;
            return false;
        }
    }

    function mat4Mul(a, b) {
        const r = new Float32Array(16);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                r[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
            }
        }
        return r;
    }

    function perspective(fov, aspect, near, far) {
        const f = 1.0 / Math.tan(fov * 0.5);
        const nf = 1.0 / (near - far);
        return new Float32Array([
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (far + near) * nf, -1,
            0, 0, 2 * far * near * nf, 0
        ]);
    }

    function rotateYX(ay, ax) {
        const cy = Math.cos(ay), sy = Math.sin(ay);
        const cx = Math.cos(ax), sx = Math.sin(ax);
        return new Float32Array([
            cy, sy * sx, sy * cx, 0,
            0, cx, -sx, 0,
            -sy, cy * sx, cy * cx, 0,
            0, 0, 0, 1
        ]);
    }

    function translate(x, y, z) {
        return new Float32Array([
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            x, y, z, 1
        ]);
    }

    function updateBandsFallback(analyser) {
        if (!analyser) return 0;
        const nTime = analyser.fftSize || 512;
        let sumSq = 0;
        if (typeof analyser.getFloatTimeDomainData === 'function') {
            if (!timeFloatBuf || timeFloatBuf.length !== nTime) timeFloatBuf = new Float32Array(nTime);
            analyser.getFloatTimeDomainData(timeFloatBuf);
            for (let i = 0; i < nTime; i++) {
                const s = timeFloatBuf[i];
                sumSq += s * s;
            }
        } else {
            if (!timeByteBuf || timeByteBuf.length !== nTime) timeByteBuf = new Uint8Array(nTime);
            analyser.getByteTimeDomainData(timeByteBuf);
            for (let i = 0; i < nTime; i++) {
                const s = (timeByteBuf[i] - 128) / 128;
                sumSq += s * s;
            }
        }
        const rmsRaw = Math.sqrt(sumSq / nTime);
        rmsAgcPeak = rmsRaw > rmsAgcPeak
            ? rmsAgcPeak + (rmsRaw - rmsAgcPeak) * 0.20
            : Math.max(0.06, rmsAgcPeak * 0.994);
        const rmsNorm = Math.min(1.50, (rmsRaw / rmsAgcPeak) * params.sensitivity);
        rmsFast = rmsNorm > rmsFast
            ? rmsFast + (rmsNorm - rmsFast) * 0.78
            : rmsFast + (rmsNorm - rmsFast) * 0.22;
        rmsSlow = rmsSlow * 0.90 + rmsNorm * 0.10;
        const rmsHit = Math.max(0, rmsNorm - rmsSlow * 0.88);
        rmsFlux = rmsHit > rmsFlux ? rmsFlux + (rmsHit - rmsFlux) * 0.85 : rmsFlux * 0.76;

        const bins = analyser.frequencyBinCount;
        if (!freqBuf || freqBuf.length !== bins) freqBuf = new Uint8Array(bins);
        analyser.getByteFrequencyData(freqBuf);

        const sr = params.srOverride >= 8000 ? params.srOverride : ((analyser.context && analyser.context.sampleRate) || 48000);
        const nyq = sr * 0.5;
        let peakByte = 0, frameMax = 0;
        const rawBands = new Float32Array(BANDS);
        for (let b = 0; b < BANDS; b++) {
            const f0 = 36 * Math.pow(13000 / 36, b / BANDS);
            const f1 = 36 * Math.pow(13000 / 36, (b + 1) / BANDS);
            const k0 = Math.min(bins - 1, Math.floor((f0 / nyq) * bins));
            const k1 = Math.max(k0 + 1, Math.min(bins, Math.ceil((f1 / nyq) * bins)));
            let sum = 0, mx = 0;
            for (let k = k0; k < k1; k++) {
                const v = freqBuf[k];
                sum += v;
                if (v > mx) mx = v;
                if (v > peakByte) peakByte = v;
            }
            const avg = sum / (k1 - k0);
            const val = ((mx * 0.65 + avg * 0.35) / 255) * (1.0 + (b / BANDS) * 0.45);
            rawBands[b] = val;
            if (val > frameMax) frameMax = val;
        }
        agcPeak = frameMax > agcPeak
            ? agcPeak + (frameMax - agcPeak) * 0.25
            : Math.max(0.22, agcPeak * 0.992);
        const gain = 1.0 / agcPeak;
        for (let b = 0; b < BANDS; b++) {
            const norm = Math.min(1.50, rawBands[b] * gain * params.sensitivity);
            const prevF = bandFast[b];
            bandFast[b] = norm > prevF ? prevF + (norm - prevF) * 0.82 : prevF + (norm - prevF) * 0.26;
            bandSlow[b] = bandSlow[b] * 0.90 + norm * 0.10;
            const hit = Math.max(0, norm - bandSlow[b] * 0.88);
            const prevX = bandFlux[b];
            bandFlux[b] = hit > prevX ? prevX + (hit - prevX) * 0.88 : prevX * 0.76;
        }
        return peakByte;
    }

    function updateMeshFallback(t) {
        const mid = (bandFast[8] + bandFast[10] + bandFast[12] + bandFast[14]) / 4;
        const high = (bandFast[20] + bandFast[23] + bandFast[26] + bandFast[29]) / 4;
        for (let s = 0; s < NUM_SPIKES; s++) {
            const b = spikeBand[s];
            spikeAmp[s] = Math.pow(bandFast[b], 1.70) * 0.78 + bandFlux[b] * 1.25;
        }
        const coreR = 0.50 + Math.cbrt(Math.max(0, rmsFast)) * params.coreVolScale + rmsFlux * 0.12;
        lastCoreR = coreR;
        const t1 = t * 0.65, t2 = t * 0.95;

        for (let v = 0; v < NUM_VERTS; v++) {
            const x = origX[v], y = origY[v], z = origZ[v];
            let spikeSum = 0;
            for (let s = 0; s < NUM_SPIKES; s++) {
                const amp = spikeAmp[s];
                if (amp < 0.015) continue;
                const d = x * spikeX[s] + y * spikeY[s] + z * spikeZ[s];
                if (d > CUSP_MIN_D) {
                    const idx = Math.min(CUSP_LUT_N, ((d - CUSP_MIN_D) * CUSP_INV_RANGE * CUSP_LUT_N) | 0);
                    spikeSum += cuspLut[idx] * amp;
                }
            }
            const ripple = params.rippleAmp * (
                Math.sin(x * 3.6 + t1) * Math.cos(y * 3.4 - t1 * 0.7) * Math.sin(z * 3.6 + t2 * 0.5) * (0.02 + mid * 0.045) +
                Math.cos((x * 5.8 - z * 5.2) + t2) * Math.sin(y * 5.4 - t1) * (0.01 + high * 0.03)
            );
            let r = coreR + ripple + spikeSum;
            if (r < 0.44) r = 0.44;
            else if (r > 1.85) r = 1.85;
            verts[v * 3] = x * r;
            verts[v * 3 + 1] = y * r;
            verts[v * 3 + 2] = z * r;
        }

        norms.fill(0);
        for (let k = 0; k < NUM_INDICES; k += 3) {
            const i0 = indices[k] * 3, i1 = indices[k + 1] * 3, i2 = indices[k + 2] * 3;
            const ax = verts[i1] - verts[i0], ay = verts[i1 + 1] - verts[i0 + 1], az = verts[i1 + 2] - verts[i0 + 2];
            const bx = verts[i2] - verts[i0], by = verts[i2 + 1] - verts[i0 + 1], bz = verts[i2 + 2] - verts[i0 + 2];
            const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
            norms[i0] += nx; norms[i0 + 1] += ny; norms[i0 + 2] += nz;
            norms[i1] += nx; norms[i1 + 1] += ny; norms[i1 + 2] += nz;
            norms[i2] += nx; norms[i2 + 1] += ny; norms[i2 + 2] += nz;
        }
        for (let lat = 0; lat <= LAT; lat++) {
            const a = (lat * (LON + 1)) * 3, b = (lat * (LON + 1) + LON) * 3;
            const nx = norms[a] + norms[b], ny = norms[a + 1] + norms[b + 1], nz = norms[a + 2] + norms[b + 2];
            norms[a] = norms[b] = nx;
            norms[a + 1] = norms[b + 1] = ny;
            norms[a + 2] = norms[b + 2] = nz;
        }
        for (let v = 0; v < NUM_VERTS; v++) {
            const o = v * 3;
            const len = Math.hypot(norms[o], norms[o + 1], norms[o + 2]) || 1;
            norms[o] /= len; norms[o + 1] /= len; norms[o + 2] /= len;
        }
        return Math.min(1, rmsFast * 0.55 + rmsFlux * 0.90 + mid * 0.20);
    }

    function frame(analyser, ctx2d, rect, dpr) {
        if (!ensureGl()) return 0;
        const pw = Math.max(64, Math.round(rect.w * dpr));
        const ph = Math.max(64, Math.round(rect.h * dpr));
        if (glCanvas.width !== pw || glCanvas.height !== ph) {
            glCanvas.width = pw;
            glCanvas.height = ph;
        }

        const nowMs = performance.now();
        const t = (nowMs - startMs) * 0.001;
        const dt = Math.max(0.001, Math.min(0.05, (nowMs - lastFrameMs) * 0.001));
        lastFrameMs = nowMs;

        let peak = 0;
        let energy = 0;
        let coreR = lastCoreR;
        let vertView = verts;
        let normView = norms;

        if (wasmState === 'ready' && wasmEx) {
            const sr = (analyser && analyser.context && analyser.context.sampleRate) || 48000;
            if (sr !== wasmSr) {
                wasmEx.bv_set_rate(sr);
                wasmSr = sr;
            }
            const pcmView = new Float32Array(wasmMem.buffer, wasmPcmPtr, FFT_N);
            if (analyser) {
                if (typeof analyser.getFloatTimeDomainData === 'function') {
                    const nTime = analyser.fftSize || FFT_N;
                    if (nTime <= FFT_N) {
                        analyser.getFloatTimeDomainData(pcmView.subarray(0, nTime));
                        if (nTime < FFT_N) pcmView.fill(0, nTime);
                    } else {
                        if (!timeFloatBuf || timeFloatBuf.length !== nTime) timeFloatBuf = new Float32Array(nTime);
                        analyser.getFloatTimeDomainData(timeFloatBuf);
                        pcmView.set(timeFloatBuf.subarray(nTime - FFT_N));
                    }
                } else {
                    const nTime = analyser.fftSize || FFT_N;
                    if (!timeByteBuf || timeByteBuf.length !== nTime) timeByteBuf = new Uint8Array(nTime);
                    analyser.getByteTimeDomainData(timeByteBuf);
                    const off = Math.max(0, nTime - FFT_N);
                    for (let i = 0; i < FFT_N; i++) {
                        pcmView[i] = i + off < nTime ? (timeByteBuf[i + off] - 128) / 128 : 0;
                    }
                }
            } else {
                pcmView.fill(0);
            }

            energy = wasmEx.bv_step(t, dt);
            peak = wasmEx.bv_peak_byte();
            coreR = typeof wasmEx.bv_core_r === 'function' ? wasmEx.bv_core_r() : 0.50;
            vertView = new Float32Array(wasmMem.buffer, wasmVertsPtr, NUM_VERTS * 3);
            normView = new Float32Array(wasmMem.buffer, wasmNormsPtr, NUM_VERTS * 3);

            if (!wasmIdxUploaded) {
                const idxView = new Uint16Array(wasmMem.buffer, wasmEx.bv_indices(), NUM_INDICES);
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxView, gl.STATIC_DRAW);
                wasmIdxUploaded = true;
            }
        } else {
            peak = updateBandsFallback(analyser);
            energy = updateMeshFallback(t);
            coreR = lastCoreR;
        }

        // Compute palette uniforms (0 = Iridescent, 1..4 = RING fixed, 5 = RING 24s cycle)
        let palA = Number(params.colorScheme) | 0;
        let palB = palA;
        let palMix = 0;
        if (palA === 5) {
            const cycle = (t % 96) / 24;
            palA = 1 + (Math.floor(cycle) & 3);
            palB = 1 + ((Math.floor(cycle) + 1) & 3);
            const inSlot = (t % 24);
            palMix = inSlot > 22 ? Math.min(1, (inSlot - 22) / 2) : 0;
        }

        gl.viewport(0, 0, pw, ph);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.frontFace(gl.CCW);
        gl.disable(gl.BLEND);

        gl.useProgram(prog);

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, vertView, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
        gl.bufferData(gl.ARRAY_BUFFER, normView, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(aNorm);
        gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);

        const aspect = pw / ph;
        const camZ = aspect < 1 ? -(5.3 / Math.max(0.58, aspect)) : -5.1;
        const proj = perspective(Math.PI / 4, aspect, 0.1, 100);
        const view = translate(0, 0, camZ);
        const rotSpd = Number(params.rotSpeed) || 0;
        const model = rotateYX(t * rotSpd, Math.sin(t * (rotSpd * 0.8)) * 0.32);
        const mvp = mat4Mul(mat4Mul(proj, view), model);

        gl.uniformMatrix4fv(uMVP, false, mvp);
        gl.uniformMatrix4fv(uModel, false, model);
        gl.uniform1f(uTime, t);
        gl.uniform1f(uEnergy, energy);
        gl.uniform1f(uCoreR, coreR);
        gl.uniform1f(uPalA, palA);
        gl.uniform1f(uPalB, palB);
        gl.uniform1f(uPalMix, palMix);
        gl.uniform1f(uHueSpeed, Number(params.hueSpeed) || 0);

        gl.drawElements(gl.TRIANGLES, NUM_INDICES, gl.UNSIGNED_SHORT, 0);

        ctx2d.drawImage(glCanvas, rect.x, rect.y, rect.w, rect.h);
        return peak;
    }

    function reset() {
        if (wasmEx) wasmEx.bv_reset();
        bandFast.fill(0);
        bandSlow.fill(0);
        bandFlux.fill(0);
        agcPeak = 0.35;
        rmsAgcPeak = 0.18;
        rmsFast = 0;
        rmsSlow = 0;
        rmsFlux = 0;
    }

    // ---- Live Blob Tuner Modal UI ----
    let uiBuilt = false, tuneBtn = null, modal = null;
    const SLIDERS = [
        { key: 'sensitivity', label: 'Sensitivity / Gain', min: 0.2, max: 3.5, step: 0.05, fmt: v => v.toFixed(2) + '×' },
        { key: 'cuspBeta', label: 'Cusp Sharpness (β)', min: 2.0, max: 16.0, step: 0.2, fmt: v => v.toFixed(1) },
        { key: 'cuspGamma', label: 'Tip Profile (γ: <1 needle, >1 cone)', min: 0.50, max: 2.00, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'hOn', label: 'Hysteresis On (H_on)', min: 0.04, max: 0.80, step: 0.01, fmt: v => v.toFixed(2) },
        { key: 'hOff', label: 'Hysteresis Off (H_off)', min: 0.01, max: 0.70, step: 0.01, fmt: v => v.toFixed(2) },
        { key: 'kSpring', label: 'Spring Stiffness (k)', min: 30, max: 350, step: 5, fmt: v => String(Math.round(v)) },
        { key: 'cDamp', label: 'Magnetoviscous Damping (c)', min: 4, max: 50, step: 1, fmt: v => String(Math.round(v)) },
        { key: 'coreVolScale', label: 'Core Volume Scale (V_RMS^1/3)', min: 0.0, max: 0.60, step: 0.02, fmt: v => v.toFixed(2) },
        { key: 'volConserve', label: 'Volume Conservation', min: 0.0, max: 0.030, step: 0.001, fmt: v => v.toFixed(3) },
        { key: 'rippleAmp', label: 'Surface Ripple', min: 0.0, max: 2.5, step: 0.1, fmt: v => v.toFixed(1) + '×' },
        { key: 'rotSpeed', label: 'Spin Speed', min: 0.0, max: 1.0, step: 0.02, fmt: v => v.toFixed(2) },
        { key: 'hueSpeed', label: 'Hue Drift', min: 0.0, max: 0.15, step: 0.005, fmt: v => v.toFixed(3) }
    ];

    const PAL_NAMES = ['Neon Iridescent', 'RING · Neon Cyber', 'RING · Neon Acid', 'RING · Neon Plasma', 'RING · Neon Rainbow', 'RING · Auto Cycle (24s)'];

    function syncControlsToParams() {
        if (!modal) return;
        const palSel = modal.querySelector('#bt-pal');
        const palLbl = modal.querySelector('#btv-pal');
        if (palSel) palSel.value = String(params.colorScheme | 0);
        if (palLbl) palLbl.textContent = PAL_NAMES[params.colorScheme | 0] || 'RING · Neon Rainbow';
        const srSel = modal.querySelector('#bt-sr');
        const srLbl = modal.querySelector('#btv-sr');
        if (srSel) srSel.value = String(params.srOverride || 0);
        if (srLbl) srLbl.textContent = params.srOverride ? params.srOverride + ' Hz' : 'Auto';
        for (const s of SLIDERS) {
            const inp = modal.querySelector('#bt-' + s.key);
            const valEl = modal.querySelector('#btv-' + s.key);
            if (inp) inp.value = String(params[s.key]);
            if (valEl) valEl.textContent = s.fmt(Number(params[s.key]));
        }
    }

    function ensureUi() {
        if (uiBuilt || typeof document === 'undefined' || !document.body) return;
        uiBuilt = true;

        const style = document.createElement('style');
        style.textContent =
            '#blob-tune-btn{position:fixed;right:12px;top:calc(env(safe-area-inset-top) + 114px);z-index:12;' +
            'display:none;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;' +
            'border:1px solid rgba(255,255,255,.16);background:rgba(22,26,34,.82);backdrop-filter:blur(8px);' +
            'color:#e8ebf1;font:600 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
            '#blob-tune-btn:active{transform:scale(.97)}' +
            '#blob-tuner{position:fixed;inset:0;z-index:30;display:none;align-items:flex-end;justify-content:center;' +
            'background:transparent;pointer-events:none;padding:12px 10px calc(env(safe-area-inset-bottom) + 12px)}' +
            '#blob-tuner.open{display:flex}' +
            '#blob-tuner-card{pointer-events:auto;width:min(440px,100%);max-height:44vh;display:flex;flex-direction:column;' +
            'background:rgba(12,15,22,.46);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.16);border-radius:16px;' +
            'color:#e8ebf1;box-shadow:0 12px 32px rgba(0,0,0,.35);overflow:hidden}' +
            '#blob-tuner-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #262d3b}' +
            '#blob-tuner-hd b{font-size:14px}' +
            '#blob-tuner-body{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 28px 10px 14px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(255,184,77,.7) rgba(255,255,255,.08)}' +
            '#blob-tuner-body::-webkit-scrollbar{width:8px}' +
            '#blob-tuner-body::-webkit-scrollbar-track{background:rgba(255,255,255,.06);border-radius:4px}' +
            '#blob-tuner-body::-webkit-scrollbar-thumb{background:rgba(255,184,77,.65);border-radius:4px}' +
            '#blob-tuner-body::-webkit-scrollbar-thumb:hover{background:rgba(255,184,77,.9)}' +
            '.bt-row{display:flex;flex-direction:column;gap:4px}' +
            '.bt-top{display:flex;justify-content:space-between;font-size:12px;color:#c8d0de}' +
            '.bt-top span:last-child{color:#ffb84d;font-variant-numeric:tabular-nums;font-weight:600}' +
            '.bt-row input[type=range]{width:100%;accent-color:#ffb84d;margin:0;touch-action:pan-y}' +
            '.bt-row select{background:#11151d;color:#e8ebf1;border:1px solid #2f3747;border-radius:8px;padding:7px 10px;font-size:13px}' +
            '#blob-tuner-ft{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #262d3b}' +
            '#blob-tuner-ft button{flex:1;padding:9px 10px;border-radius:10px;border:1px solid #313949;background:#1a202c;color:#e8ebf1;font:600 12px/1 system-ui;cursor:pointer}' +
            '#blob-tuner-ft button.pri{background:#ffb84d;color:#11141b;border-color:#ffb84d}';
        document.head.appendChild(style);

        tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.id = 'blob-tune-btn';
        tuneBtn.textContent = '⚙ Tune Blob';
        tuneBtn.addEventListener('click', () => {
            syncControlsToParams();
            modal.classList.add('open');
        });
        document.body.appendChild(tuneBtn);

        modal = document.createElement('div');
        modal.id = 'blob-tuner';
        modal.innerHTML =
            '<div id="blob-tuner-card" role="dialog" aria-label="Ferrofluid Blob Settings">' +
            '  <div id="blob-tuner-hd"><b>Ferrofluid Blob Algorithm</b><span id="bt-wasm-badge" style="font-size:11px;color:#8a93a6">C99 WASM</span></div>' +
            '  <div id="blob-tuner-body">' +
            '    <div class="bt-row">' +
            '      <div class="bt-top"><span>Colour Scheme</span><span id="btv-pal">RING · Neon Rainbow</span></div>' +
            '      <select id="bt-pal">' +
            '        <option value="4">RING · Neon Rainbow</option>' +
            '        <option value="1">RING · Neon Cyber</option>' +
            '        <option value="2">RING · Neon Acid</option>' +
            '        <option value="3">RING · Neon Plasma</option>' +
            '        <option value="5">RING · Auto Cycle (24s)</option>' +
            '        <option value="0">Neon Iridescent</option>' +
            '      </select>' +
            '    </div>' +
            '    <div class="bt-row">' +
            '      <div class="bt-top"><span>Sample Rate</span><span id="btv-sr">Auto</span></div>' +
            '      <select id="bt-sr">' +
            '        <option value="0">Auto (AudioContext)</option>' +
            '        <option value="22050">22050 Hz</option>' +
            '        <option value="44100">44100 Hz</option>' +
            '        <option value="48000">48000 Hz</option>' +
            '        <option value="96000">96000 Hz</option>' +
            '      </select>' +
            '    </div>' +
            SLIDERS.map(s =>
                '<div class="bt-row">' +
                '  <div class="bt-top"><span>' + s.label + '</span><span id="btv-' + s.key + '"></span></div>' +
                '  <input id="bt-' + s.key + '" type="range" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '">' +
                '</div>'
            ).join('') +
            '  </div>' +
            '  <div id="blob-tuner-ft">' +
            '    <button type="button" id="bt-reset">Reset</button>' +
            '    <button type="button" id="bt-copy">Copy JSON</button>' +
            '    <button type="button" id="bt-close" class="pri">Done</button>' +
            '  </div>' +
            '</div>';

        modal.addEventListener('click', e => {
            if (e.target === modal) modal.classList.remove('open');
        });
        document.body.appendChild(modal);

        modal.querySelector('#bt-pal').addEventListener('change', e => {
            params.colorScheme = Number(e.target.value) | 0;
            const palLbl = modal.querySelector('#btv-pal');
            if (palLbl) palLbl.textContent = PAL_NAMES[params.colorScheme] || 'Green → Red';
            saveParams();
        });

        modal.querySelector('#bt-sr').addEventListener('change', e => {
            params.srOverride = Number(e.target.value) || 0;
            const srLbl = modal.querySelector('#btv-sr');
            if (srLbl) srLbl.textContent = params.srOverride ? params.srOverride + ' Hz' : 'Auto';
            saveParams();
            pushParamsToWasm();
        });

        for (const s of SLIDERS) {
            const inp = modal.querySelector('#bt-' + s.key);
            const onSlider = () => {
                let v = Number(inp.value);
                if (s.key === 'hOn' && v <= params.hOff) {
                    params.hOff = Math.max(0.01, +(v - 0.01).toFixed(2));
                } else if (s.key === 'hOff' && v >= params.hOn) {
                    v = Math.max(0.01, +(params.hOn - 0.01).toFixed(2));
                    inp.value = String(v);
                }
                params[s.key] = v;
                const valEl = modal.querySelector('#btv-' + s.key);
                if (valEl) valEl.textContent = s.fmt(v);
                if (s.key === 'hOn') {
                    const offEl = modal.querySelector('#bt-hOff');
                    const offVal = modal.querySelector('#btv-hOff');
                    if (offEl) offEl.value = String(params.hOff);
                    if (offVal) offVal.textContent = Number(params.hOff).toFixed(2);
                }
                if (s.key === 'cuspBeta' || s.key === 'cuspGamma') rebuildJsCuspLut();
                saveParams();
                pushParamsToWasm();
            };
            inp.addEventListener('input', onSlider);
            inp.addEventListener('change', onSlider);
        }

        modal.querySelector('#bt-reset').addEventListener('click', () => {
            Object.assign(params, DEFAULT_PARAMS);
            rebuildJsCuspLut();
            saveParams();
            pushParamsToWasm();
            syncControlsToParams();
        });

        modal.querySelector('#bt-copy').addEventListener('click', () => {
            const btn = modal.querySelector('#bt-copy');
            const out = JSON.stringify(params, null, 2);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(out).then(() => {
                    btn.textContent = 'Copied!';
                    setTimeout(() => { btn.textContent = 'Copy JSON'; }, 1200);
                }).catch(() => {});
            }
        });

        modal.querySelector('#bt-close').addEventListener('click', () => {
            modal.classList.remove('open');
        });
        syncControlsToParams();
    }

    function setUiVisible(vis) {
        ensureUi();
        if (tuneBtn) tuneBtn.style.display = vis ? 'inline-flex' : 'none';
        if (!vis && modal) modal.classList.remove('open');
        const badge = modal && modal.querySelector('#bt-wasm-badge');
        if (badge) badge.textContent = wasmState === 'ready' ? 'C99 WASM' : 'JS fallback';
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
