// Radio Map visualiser: 3D WebGL Torus Knot (TORUS) and 3D Tilted Ring of Pillars (PILLARS).
// Driven by freestanding C99 WebAssembly (bin/meshvis.wasm from core/vis/meshvis.c)
// with Phong + Fresnel lighting, RING colour ramps, and independent per-visualiser settings.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.MeshVis = (function () {
    const FFT_N = 512;
    const PARAMS_KEY = 'radiomap.meshvis.params.v6';
    const DEFAULT_BY_MODE = {
        torus: {
            colorScheme: 4,     // 0=Iridescent, 1=Green-Red, 2=Red-Green, 3=Blue-Red, 4=Rainbow, 5=Auto Cycle
            knotType: 1,        // 0=Torus, 1=Trefoil(2,3), 2=Cinquefoil(2,5), 3=Star(3,5)
            srOverride: 0,
            sensitivity: 1.15,
            ampScale: 0.90,
            tubeRadius: 0.28,
            smoothMs: 55,
            decayRate: 1.25,
            twistAmt: 0.55,
            tiltDeg: 22,
            rotSpeed: 0.35,
            hueSpeed: 0.04
        },
        pillars: {
            colorScheme: 4,     // RING Rainbow by default
            knotType: 1,
            srOverride: 44100,
            sensitivity: 1.15,
            ampScale: 0.95,
            tubeRadius: 0.50,
            smoothMs: 15,
            decayRate: 1.35,
            twistAmt: 0.0,
            tiltDeg: 45,
            rotSpeed: 0.14,
            hueSpeed: 0.06
        },
        tunnel: {
            colorScheme: 4,     // RING Rainbow (thermal pond cooling)
            knotType: 1,
            srOverride: 0,
            sensitivity: 0.65,
            ampScale: 0.75,
            tubeRadius: 0.30,
            smoothMs: 28,
            decayRate: 1.40,
            twistAmt: 0.0,
            tiltDeg: 65,
            rotSpeed: 0.0,
            hueSpeed: 0.015,
            spawnHz: 30,
            freqBand: 3,
            sectorThresh: 0.88,
            peakPower: 1.60,
            holdDecay: 12.0,
            tension: 200,
            curlDrift: 0.09,
            camZoom: 3.60,
            lightFalloff: 2.80,
            glowDecay: 1.10
        },
        synth: {
            colorScheme: 4,     // Synthwave neon grid + striped retro sun
            knotType: 1,
            srOverride: 0,
            sensitivity: 1.20,
            ampScale: 1.15,
            tubeRadius: 0.28,
            smoothMs: 32,
            decayRate: 1.35,
            twistAmt: 0.0,
            tiltDeg: 8,
            rotSpeed: 0.35,
            hueSpeed: 0.03
        },
        pins: {
            colorScheme: 0,     // Iridescent center-lit Pinfield
            knotType: 1,
            srOverride: 0,
            sensitivity: 0.55,
            ampScale: 0.80,
            tubeRadius: 0.42,
            smoothMs: 28,
            decayRate: 1.80,
            twistAmt: 0.0,
            tiltDeg: 62,
            rotSpeed: 0.32,
            hueSpeed: 0.15,
            spawnHz: 44,
            freqBand: 1,
            sectorThresh: 0.48,
            peakPower: 4.00,
            holdDecay: 18.0,
            tension: 25,
            curlDrift: 0.06,
            camZoom: 5.05,
            lightFalloff: 0.50,
            glowDecay: 2.05
        }
    };

    const allParams = (() => {
        const out = {};
        let saved = null;
        try {
            const raw = localStorage.getItem(PARAMS_KEY);
            if (raw) saved = JSON.parse(raw);
        } catch (e) {}
        out.torus = Object.assign({}, DEFAULT_BY_MODE.torus, (saved && saved.torus) || {});
        out.pillars = Object.assign({}, DEFAULT_BY_MODE.pillars, (saved && saved.pillars) || {});
        out.tunnel = Object.assign({}, DEFAULT_BY_MODE.tunnel, (saved && saved.tunnel) || {});
        out.synth = Object.assign({}, DEFAULT_BY_MODE.synth, (saved && saved.synth) || {});
        out.pins = Object.assign({}, DEFAULT_BY_MODE.pins, (saved && saved.pins) || {});
        return out;
    })();

    const MODE_KEYS = ['torus', 'pillars', 'tunnel', 'synth', 'pins'];
    let mode = 0; // 0 = torus, 1 = pillars, 2 = tunnel, 3 = synth, 4 = pins
    function modeKey() { return MODE_KEYS[mode] || 'torus'; }
    function curParams() { return allParams[modeKey()]; }
    function saveParams() {
        try { localStorage.setItem(PARAMS_KEY, JSON.stringify(allParams)); } catch (e) {}
    }

    let glCanvas = null, gl = null, prog = null, sunProg = null, failed = false;
    let aPos = -1, aNorm = -1, aPhase = -1;
    let uMVP = null, uModel = null, uTime = null, uEnergy = null, uPalA = null, uPalB = null, uPalMix = null, uHueSpeed = null, uMode = null, uLightFalloff = null, uGlowDecay = null;
    let sunPos = -1, sunAspect = null, sunTime = null, sunEnergy = null, sunWaveTexU = null;
    let vbo = null, ibo = null, quadVbo = null, synthWaveTex = null;
    const SYNTH_WAVE_N = 256;
    const synthWaveBytes = new Uint8Array(SYNTH_WAVE_N * 4);
    let uploadedIdxMode = -1;

    let wasmState = 'idle', wasmEx = null, wasmMem = null, wasmSr = 0;
    let wasmPcmPtr = 0, wasmVertsPtr = 0, wasmIdxPtr = 0;
    let timeFloatBuf = null, timeByteBuf = null;
    let startMs = performance.now(), lastFrameMs = startMs;

    function pushParamsToWasm() {
        if (!wasmEx || typeof wasmEx.mv_set_params !== 'function') return;
        const p = curParams();
        wasmEx.mv_set_mode(mode);
        wasmEx.mv_set_params(
            Number(p.srOverride) || 0,
            Number(p.sensitivity) || 1.15,
            Number(p.knotType) | 0,
            Number(p.tubeRadius) || 0.28,
            Number(p.ampScale) || 0.90,
            Number(p.smoothMs) || 55,
            Number(p.decayRate) || 1.25,
            Number(p.twistAmt) || 0.0
        );
        if ((mode === 2 || mode === 4) && typeof wasmEx.mv_set_tunnel_params === 'function') {
            wasmEx.mv_set_tunnel_params(
                Number(p.spawnHz) || 30,
                Number(p.freqBand) | 0,
                p.sectorThresh !== undefined ? Number(p.sectorThresh) : 0.88,
                Number(p.peakPower) || 1.65,
                Number(p.holdDecay) || 4.2,
                p.tension !== undefined ? Number(p.tension) : 18,
                p.curlDrift !== undefined ? Number(p.curlDrift) : 0.14
            );
        }
    }

    function loadWasm() {
        if (wasmState !== 'idle') return;
        if (!window.WebAssembly || typeof fetch !== 'function') { wasmState = 'failed'; return; }
        wasmState = 'loading';
        const ver = (window.RM_V ? '?v=' + encodeURIComponent(window.RM_V) : '');
        fetch('bin/meshvis.wasm' + ver)
            .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
            .then(bytes => WebAssembly.instantiate(bytes, {}))
            .then(({ instance }) => {
                wasmEx = instance.exports;
                wasmMem = wasmEx.memory;
                wasmEx.mv_init(48000);
                wasmSr = 48000;
                wasmPcmPtr = wasmEx.mv_pcm();
                wasmVertsPtr = wasmEx.mv_verts();
                wasmIdxPtr = wasmEx.mv_indices();
                uploadedIdxMode = -1;
                pushParamsToWasm();
                wasmState = 'ready';
            })
            .catch(e => {
                console.warn('radiomap: meshvis.wasm failed', e);
                wasmState = 'failed';
            });
    }

    const SUN_VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
}
`;
    const SUN_FS = `
precision mediump float;
varying vec2 vUv;
uniform float uAspect;
uniform float uTime;
uniform float uEnergy;
uniform sampler2D uWaveTex;
float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm2(vec2 p) {
    float v = 0.0;
    v += 0.54 * vnoise(p);
    v += 0.30 * vnoise(p * 2.13 + vec2(11.3, 4.7));
    v += 0.16 * vnoise(p * 4.37 + vec2(27.1, 13.2));
    return v;
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
}
void main() {
    vec2 uv = vUv;
    vec3 skyTop = vec3(0.031, 0.025, 0.095);
    vec3 skyMid = vec3(0.16, 0.04, 0.26);
    vec3 skyHor = vec3(0.45, 0.08, 0.38);
    float hy = clamp((uv.y - 0.36) / 0.64, 0.0, 1.0);
    vec3 col = mix(skyHor, mix(skyMid, skyTop, pow(max(hy, 0.001), 0.85)), smoothstep(0.0, 0.45, hy));
    /* Horizon glow band */
    float horGlow = exp(-abs(uv.y - 0.42) * 14.0);
    col += vec3(0.12, 0.65, 0.85) * horGlow * (0.28 + 0.35 * uEnergy);
    /* Pinpoint circular stars in upper sky */
    if (uv.y > 0.48) {
        vec2 suv = vec2(uv.x * uAspect, uv.y) * 42.0;
        vec2 gv = floor(suv);
        vec2 lv = fract(suv) - 0.5;
        float st = hash21(gv);
        if (st > 0.965) {
            float dStar = length(lv);
            float dotStar = 1.0 - smoothstep(0.06, 0.16, dStar);
            float tw = 0.55 + 0.45 * sin(uTime * 3.5 + st * 90.0);
            col += vec3(0.80, 0.90, 1.0) * dotStar * tw * smoothstep(0.48, 0.72, uv.y) * 0.95;
        }
    }
    /* Retro striped Synthwave sun */
    vec2 sc = vec2((uv.x - 0.5) * uAspect, uv.y - 0.64);
    float d = length(sc);
    float r = 0.23 + 0.025 * uEnergy;
    float sunHalo = exp(-max(0.0, d - r) * 8.5) * 0.55;
    col += vec3(1.0, 0.18, 0.58) * sunHalo;
    if (d < r) {
        float sy = clamp((sc.y + r) / (2.0 * r), 0.0, 1.0);
        vec3 sunCol = mix(vec3(1.0, 0.12, 0.48), vec3(1.0, 0.82, 0.22), pow(max(sy, 0.001), 1.25));
        float stripe = 1.0;
        if (sy < 0.62) {
            float band = fract(sy * 13.0 - uTime * 0.35);
            float cutW = mix(0.46, 0.08, sy / 0.62);
            stripe = smoothstep(cutW, cutW + 0.06, band);
        }
        col = mix(col, sunCol, stripe * smoothstep(r, r - 0.008, d));
    }
    /* Drifting multi-layered horizon mist */
    float mistBand = exp(-pow((uv.y - 0.43) / 0.15, 2.0));
    float m1 = fbm2(vec2(uv.x * 2.8 * uAspect - uTime * 0.07, uv.y * 5.2));
    float m2 = fbm2(vec2(uv.x * 5.5 * uAspect + uTime * 0.11, uv.y * 8.0 - 1.7));
    float mist = mistBand * smoothstep(0.32, 0.84, m1 * 0.62 + m2 * 0.38);
    vec3 mistTint = mix(vec3(0.42, 0.10, 0.52), vec3(0.10, 0.78, 0.98), m2);
    col += mistTint * mist * (0.48 + 0.36 * uEnergy);
    /* Live audio-reactive glowing oscilloscope across the horizon/sun */
    float dx = 1.0 / 256.0;
    float wM = texture2D(uWaveTex, vec2(max(0.0, uv.x - dx), 0.5)).r * 2.0 - 1.0;
    float w0 = texture2D(uWaveTex, vec2(uv.x, 0.5)).r * 2.0 - 1.0;
    float wP = texture2D(uWaveTex, vec2(min(1.0, uv.x + dx), 0.5)).r * 2.0 - 1.0;
    float env = sin(uv.x * 3.14159265);
    float oAmp = 0.095 * (0.75 + 0.45 * uEnergy) * env;
    float baseY = 0.71;
    vec2 pA = vec2(uv.x * uAspect, uv.y);
    vec2 pL = vec2((uv.x - dx) * uAspect, baseY + wM * oAmp);
    vec2 pC = vec2(uv.x * uAspect, baseY + w0 * oAmp);
    vec2 pR = vec2((uv.x + dx) * uAspect, baseY + wP * oAmp);
    float dOsc = min(sdSeg(pA, pL, pC), sdSeg(pA, pC, pR));
    float oscCore = exp(-dOsc * 240.0) * 1.45;
    float oscGlow = exp(-dOsc * 38.0) * (0.55 + 0.40 * uEnergy);
    vec3 oscTint = mix(vec3(0.08, 0.95, 1.0), vec3(1.0, 0.35, 0.88), abs(uv.x - 0.5) * 1.4);
    col += (oscTint * oscGlow + vec3(0.92, 0.99, 1.0) * oscCore) * smoothstep(0.02, 0.10, uv.x) * smoothstep(0.98, 0.90, uv.x);
    /* Seamless fade into app #080810 canvas edges */
    float edge = smoothstep(0.0, 0.04, uv.x) * smoothstep(1.0, 0.96, uv.x) * smoothstep(1.0, 0.93, uv.y);
    col = mix(vec3(0.0313725, 0.0313725, 0.0627451), col, edge);
    gl_FragColor = vec4(col, 1.0);
}
`;
    const VS = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute float aPhase;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec3 vWorldNorm;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying float vPhase;
void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vLocalPos = aPos;
    vWorldNorm = normalize((uModel * vec4(aNorm, 0.0)).xyz);
    vPhase = aPhase;
    gl_Position = uMVP * vec4(aPos, 1.0);
}
`;

    const FS = `
precision mediump float;
varying vec3 vWorldNorm;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying float vPhase;
uniform float uTime;
uniform float uEnergy;
uniform float uPalA;
uniform float uPalB;
uniform float uPalMix;
uniform float uHueSpeed;
uniform float uMode;
uniform float uLightFalloff;
uniform float uGlowDecay;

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
    return neonRainbow(phase);
}

void main() {
    float nRawLen = length(vWorldNorm);
    vec3 N = vWorldNorm / max(nRawLen, 0.0001);
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L1 = normalize(vec3(0.52, 0.80, 0.85));
    vec3 L2 = normalize(vec3(-0.65, -0.35, 0.55));

    float ph = fract(vPhase + uTime * uHueSpeed);
    vec3 colA = schemeColor(ph, uPalA);
    vec3 colB = schemeColor(ph, uPalB);
    vec3 baseCol = mix(colA, colB, uPalMix);

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0) * 0.42;
    vec3 col = baseCol * (0.36 + 0.72 * diff1 + diff2);

    vec3 H1 = normalize(L1 + V);
    float spec = pow(max(dot(N, H1), 0.0), 42.0);
    col += vec3(0.88, 0.94, 1.0) * spec * (0.60 + 0.40 * uEnergy);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.4);
    col += mix(vec3(0.28, 0.62, 0.95), baseCol * 1.35, 0.60) * fresnel * (0.42 + 0.45 * uEnergy);

    if (uMode > 1.5 && uMode < 2.5) {
        /* Mode 2: Concentric Pond Ripple Waves — illuminated radially from the blazing white inner ring */
        float ribbonDist = clamp(nRawLen, 0.0, 1.0);
        float radU = clamp(vPhase, 0.0, 1.0);
        float cordCore = 1.0 - smoothstep(0.06, 0.76, ribbonDist);
        float cordGlow = exp(-ribbonDist * 2.2) * 0.55;
        float cordMask = cordCore + cordGlow;
        /* Inverse-square light radiating outward from the hot-white inner ring */
        float dLight = radU * 1.95 + max(0.0, vWorldPos.y * 0.16);
        float innerLight = 1.0 / (1.0 + dLight * dLight * max(0.3, uLightFalloff));
        /* Thermal cooling ramp from inner ring (0) -> outer rim (1) */
        vec3 cHot = vec3(1.0, 0.98, 1.0);
        vec3 cMag = vec3(1.0, 0.24, 0.88);
        vec3 cVio = vec3(0.48, 0.14, 1.0);
        vec3 cBlu = vec3(0.08, 0.38, 1.0);
        vec3 cTeal = vec3(0.02, 0.72, 0.76);
        vec3 thermal = mix(cMag, cVio, smoothstep(0.06, 0.32, radU));
        thermal = mix(thermal, cBlu, smoothstep(0.30, 0.66, radU));
        thermal = mix(thermal, cTeal, smoothstep(0.66, 0.96, radU));
        vec3 pondCol = (uPalA > 3.5 && uPalA < 4.5 && uPalMix < 0.01) ? thermal : mix(baseCol, thermal, 0.22);
        /* Bass (uEnergy) pumps the inner-ring light source intensity & reach across the pond */
        float bassPulse = 0.55 + 0.95 * uEnergy;
        float ringEmit = exp(-radU * 46.0);
        float innerGlow = innerLight * bassPulse * (0.65 + 0.60 * smoothstep(-0.2, 1.1, vWorldPos.y));
        vec3 litCol = pondCol * (0.24 + 1.35 * innerGlow) + vec3(1.0, 0.40, 0.92) * (innerLight * innerLight * 0.48 * bassPulse) + cHot * (ringEmit * (1.25 + 0.85 * uEnergy));
        float rimFade = 1.0 - smoothstep(0.88, 1.0, radU);
        col = litCol * cordMask * rimFade;
    } else if (uMode > 2.5 && uMode < 3.5) {
        /* Mode 3: Synthwave Outrun Terrain — fine neon wireframe grid + drifting valley mist */
        float depth = max(0.0, -vWorldPos.z);
        float aa = clamp(0.014 + depth * 0.0025, 0.014, 0.055);
        float gx = abs(fract(vWorldPos.x * 4.4) - 0.5);
        float gz = abs(fract(vWorldPos.z * 2.8 - uTime * 5.2) - 0.5);
        float lineX = 1.0 - smoothstep(aa * 0.55, aa * 1.9, gx);
        float lineZ = 1.0 - smoothstep(aa * 0.55, aa * 1.9, gz);
        float grid = max(lineX, lineZ) * clamp(1.15 - depth * 0.045, 0.25, 1.0);
        float rail = (1.0 - smoothstep(0.025, 0.10, abs(vWorldPos.x))) * (0.75 + 0.55 * uEnergy);
        vec3 fillCol = vec3(0.035, 0.025, 0.09) + baseCol * 0.14 * diff1;
        vec3 neonCol = mix(vec3(0.10, 0.95, 1.0), baseCol * 1.35, 0.52);
        vec3 synCol = mix(fillCol, neonCol * (1.18 + 0.45 * uEnergy), grid);
        synCol += vec3(0.25, 0.98, 1.0) * rail * 0.85;
        /* Low-lying drifting ground/valley mist */
        float hAboveFloor = max(0.0, vWorldPos.y + 1.15);
        float wisp = 0.5 + 0.5 * sin(vWorldPos.x * 1.35 + uTime * 0.55 + sin(vWorldPos.z * 0.65 - uTime * 0.4));
        float valleyMist = exp(-hAboveFloor * 2.3) * (0.28 + 0.42 * wisp) * smoothstep(0.5, 6.5, depth);
        vec3 mistCol = mix(vec3(0.36, 0.08, 0.44), vec3(0.10, 0.62, 0.85), wisp);
        synCol = mix(synCol, mistCol * (0.95 + 0.35 * uEnergy), clamp(valleyMist, 0.0, 0.72));
        float horFog = clamp(exp(-max(0.0, depth - 2.2) * 0.145), 0.0, 1.0);
        vec3 horCol = mix(vec3(0.34, 0.08, 0.38), vec3(0.14, 0.52, 0.76), 0.30 + 0.25 * uEnergy);
        col = mix(horCol, synCol, horFog);
    } else if (uMode > 3.5) {
        /* Mode 4: 3D Radial Pinfield — traveling self-luminous rods with outward radial glow decay + center LOS boost */
        float radDist = length(vLocalPos.xz);
        float radU = clamp((radDist - 0.88) / 2.97, 0.0, 1.0);
        float rodH = clamp((vLocalPos.y + 0.48) * 0.68, 0.0, 1.6);
        if (vPhase > 5.0) {
            /* Inner ring rods: dark resting ring that ignites blazing hot white-magenta ONLY when activated */
            float act = clamp(vPhase - 10.0, 0.0, 2.0);
            float fire = smoothstep(0.06, 0.55, act);
            vec3 restCol = vec3(0.09, 0.05, 0.16);
            vec3 emitTint = (uPalA > 3.5 && uPalA < 4.5 && uPalMix < 0.01) ? vec3(1.0, 0.38, 0.92) : mix(baseCol, vec3(1.0), 0.35);
            vec3 hotCol = mix(emitTint, vec3(1.0, 0.99, 1.0), smoothstep(0.20, 1.0, act)) * (1.15 + 0.95 * act + 0.45 * uEnergy);
            col = mix(restCol, hotCol, fire);
        } else {
            float los = smoothstep(-0.04, 0.06, vPhase);
            vec3 Lc = normalize(-vWorldPos + vec3(0.0, 0.0001, 0.0));
            float faceLit = clamp(dot(N, Lc) * 0.72 + 0.32, 0.0, 1.0);
            float dLight = radU * 1.95;
            float atten = 1.0 / (1.0 + dLight * dLight * max(0.3, uLightFalloff));
            /* User-controlled outward radial glow decay: 0 = full brightness to rim, higher = faster fade */
            float radialDecay = exp(-radU * max(0.0, uGlowDecay));
            vec3 cHot = vec3(1.0, 0.98, 1.0);
            vec3 cMag = vec3(1.0, 0.24, 0.88);
            vec3 cVio = vec3(0.48, 0.14, 1.0);
            vec3 cBlu = vec3(0.08, 0.38, 1.0);
            vec3 cTeal = vec3(0.02, 0.72, 0.76);
            vec3 thermal = mix(cMag, cVio, smoothstep(0.06, 0.32, radU));
            thermal = mix(thermal, cBlu, smoothstep(0.30, 0.66, radU));
            thermal = mix(thermal, cTeal, smoothstep(0.66, 0.96, radU));
            float phRad = fract(radU + uTime * uHueSpeed);
            vec3 palCol = mix(schemeColor(phRad, uPalA), schemeColor(phRad, uPalB), uPalMix);
            vec3 pinCol = (uPalA > 3.5 && uPalA < 4.5 && uPalMix < 0.01) ? thermal : mix(palCol, thermal, 0.20);
            float bassPulse = 0.70 + 0.85 * uEnergy;
            /* Persistent wave-carried glow as rods travel outward, dimmed smoothly by radialDecay */
            float tipHot = smoothstep(0.18, 1.15, rodH);
            float waveGlow = (0.14 + 1.35 * rodH) * radialDecay * (0.78 + 0.42 * uEnergy);
            /* Direct center line-of-sight illumination adds crisp directional contrast on exposed rods */
            float losBoost = los * (0.35 + 1.15 * atten * faceLit * bassPulse);
            vec3 baseDark = vec3(0.022, 0.026, 0.052) + pinCol * 0.06 * radialDecay;
            vec3 rodLit = pinCol * (waveGlow * (0.68 + 0.42 * los) + losBoost * radialDecay)
                + cHot * (tipHot * radialDecay * (0.28 + 0.42 * los) + atten * atten * faceLit * los * 0.55 * bassPulse);
            float rimFade = 1.0 - smoothstep(0.92, 1.0, radU);
            col = (baseDark + rodLit) * (0.15 + 0.85 * rimFade);
        }
    }

    gl_FragColor = vec4(col, 1.0);
}
`;

    function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            console.warn('radiomap: meshvis shader error', gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    }

    function dropGl() {
        gl = null;
        glCanvas = null;
        prog = null;
        sunProg = null;
        vbo = null;
        ibo = null;
        quadVbo = null;
        synthWaveTex = null;
        uploadedIdxMode = -1;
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
            if (!gl) { failed = true; return false; }

            const vs = compile(gl.VERTEX_SHADER, VS);
            const fs = compile(gl.FRAGMENT_SHADER, FS);
            if (!vs || !fs) { failed = true; return false; }
            prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { failed = true; return false; }

            aPos = gl.getAttribLocation(prog, 'aPos');
            aNorm = gl.getAttribLocation(prog, 'aNorm');
            aPhase = gl.getAttribLocation(prog, 'aPhase');
            uMVP = gl.getUniformLocation(prog, 'uMVP');
            uModel = gl.getUniformLocation(prog, 'uModel');
            uTime = gl.getUniformLocation(prog, 'uTime');
            uEnergy = gl.getUniformLocation(prog, 'uEnergy');
            uPalA = gl.getUniformLocation(prog, 'uPalA');
            uPalB = gl.getUniformLocation(prog, 'uPalB');
            uPalMix = gl.getUniformLocation(prog, 'uPalMix');
            uHueSpeed = gl.getUniformLocation(prog, 'uHueSpeed');
            uMode = gl.getUniformLocation(prog, 'uMode');
            uLightFalloff = gl.getUniformLocation(prog, 'uLightFalloff');
            uGlowDecay = gl.getUniformLocation(prog, 'uGlowDecay');

            const svs = compile(gl.VERTEX_SHADER, SUN_VS);
            const sfs = compile(gl.FRAGMENT_SHADER, SUN_FS);
            if (svs && sfs) {
                sunProg = gl.createProgram();
                gl.attachShader(sunProg, svs);
                gl.attachShader(sunProg, sfs);
                gl.linkProgram(sunProg);
                sunPos = gl.getAttribLocation(sunProg, 'aPos');
                sunAspect = gl.getUniformLocation(sunProg, 'uAspect');
                sunTime = gl.getUniformLocation(sunProg, 'uTime');
                sunEnergy = gl.getUniformLocation(sunProg, 'uEnergy');
                sunWaveTexU = gl.getUniformLocation(sunProg, 'uWaveTex');
            }
            synthWaveTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, synthWaveTex);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SYNTH_WAVE_N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, synthWaveBytes);
            quadVbo = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

            vbo = gl.createBuffer();
            ibo = gl.createBuffer();
            loadWasm();
            return true;
        } catch (e) {
            console.warn('radiomap: meshvis init failed', e);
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
        const f = 1.0 / Math.tan(fov * 0.5), nf = 1.0 / (near - far);
        return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    }
    function rotateXY(ax, ay) {
        const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
        return new Float32Array([
            cy, sx * sy, -cx * sy, 0,
            0, cx, sx, 0,
            sy, -sx * cy, cx * cy, 0,
            0, 0, 0, 1
        ]);
    }
    function translate(x, y, z) {
        return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
    }

    function setMode(m) {
        const next = (m >= 0 && m <= 4) ? (m | 0) : 0;
        const changed = next !== mode;
        mode = next;
        if (changed) {
            uploadedIdxMode = -1;
            pushParamsToWasm();
            if (modal) syncControlsToParams();
        }
    }

    function frame(analyser, ctx2d, rect, dpr) {
        if (!ensureGl()) return 0;
        const pw = Math.max(64, Math.round(rect.w * dpr));
        const ph = Math.max(64, Math.round(rect.h * dpr));
        if (glCanvas.width !== pw || glCanvas.height !== ph) {
            glCanvas.width = pw;
            glCanvas.height = ph;
        }
        if (wasmState !== 'ready' || !wasmEx) return 0;

        const nowMs = performance.now();
        const t = (nowMs - startMs) * 0.001;
        const dt = Math.max(0.001, Math.min(0.05, (nowMs - lastFrameMs) * 0.001));
        lastFrameMs = nowMs;

        const sr = (analyser && analyser.context && analyser.context.sampleRate) || 48000;
        if (sr !== wasmSr) { wasmEx.mv_set_rate(sr); wasmSr = sr; }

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
                for (let i = 0; i < FFT_N; i++) pcmView[i] = i + off < nTime ? (timeByteBuf[i + off] - 128) / 128 : 0;
            }
        } else {
            pcmView.fill(0);
        }

        const energy = wasmEx.mv_step(t, dt);
        const peak = wasmEx.mv_peak_byte();
        const vCount = wasmEx.mv_vert_count();
        const iCount = wasmEx.mv_index_count();

        const vertView = new Float32Array(wasmMem.buffer, wasmVertsPtr, vCount * 7);
        if (uploadedIdxMode !== mode) {
            const idxView = new Uint16Array(wasmMem.buffer, wasmIdxPtr, iCount);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxView, gl.STATIC_DRAW);
            uploadedIdxMode = mode;
        }

        const p = curParams();
        let palA = Number(p.colorScheme) | 0;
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

        const aspect = pw / ph;
        gl.viewport(0, 0, pw, ph);
        gl.clearColor(0, 0, 0, (mode === 2 || mode === 4) ? 1 : 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);

        if (mode === 3 && sunProg) {
            const sens = Number(p.sensitivity) || 1.15;
            for (let wi = 0; wi < SYNTH_WAVE_N; wi++) {
                const sample = Math.tanh(pcmView[wi * 2] * sens * 1.45);
                const o = wi * 4;
                synthWaveBytes[o] = Math.max(0, Math.min(255, Math.round((sample * 0.5 + 0.5) * 255)));
                synthWaveBytes[o + 1] = 0;
                synthWaveBytes[o + 2] = 0;
                synthWaveBytes[o + 3] = 255;
            }
            gl.disable(gl.DEPTH_TEST);
            gl.useProgram(sunProg);
            gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
            gl.enableVertexAttribArray(sunPos);
            gl.vertexAttribPointer(sunPos, 2, gl.FLOAT, false, 0, 0);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, synthWaveTex);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SYNTH_WAVE_N, 1, gl.RGBA, gl.UNSIGNED_BYTE, synthWaveBytes);
            gl.uniform1i(sunWaveTexU, 0);
            gl.uniform1f(sunAspect, aspect);
            gl.uniform1f(sunTime, t);
            gl.uniform1f(sunEnergy, energy);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.disableVertexAttribArray(sunPos);
        }

        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, vertView, gl.DYNAMIC_DRAW);
        const stride = 7 * 4;
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(aNorm);
        gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, stride, 3 * 4);
        gl.enableVertexAttribArray(aPhase);
        gl.vertexAttribPointer(aPhase, 1, gl.FLOAT, false, stride, 6 * 4);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

        const proj = perspective((mode === 2 || mode === 4) ? Math.PI / 3.1 : Math.PI / 4, aspect, 0.1, 100);
        const tiltRad = ((Number(p.tiltDeg) || 0) * Math.PI) / 180;
        const rotSpd = Number(p.rotSpeed) || 0;
        let view, model;
        if (mode === 2 || mode === 4) {
            /* Close edge-to-edge angled pond camera (adjustable via Tilt slider) */
            const cz = Number(p.camZoom) || 2.95;
            const camZ = aspect < 1 ? -(cz / Math.max(0.68, aspect)) : -cz;
            view = translate(0, -0.14, camZ);
            model = rotateXY(tiltRad, t * rotSpd);
        } else if (mode === 3) {
            view = translate(0, -0.35, -2.85);
            model = rotateXY(tiltRad, Math.sin(t * rotSpd * 0.6) * 0.08);
        } else {
            const baseCam = mode === 0 ? 4.9 : 5.2;
            const camZ = aspect < 1 ? -(baseCam / Math.max(0.56, aspect)) : -baseCam;
            view = translate(0, mode === 1 ? -0.08 : 0, camZ);
            const ax = mode === 0 ? tiltRad + Math.sin(t * rotSpd * 0.7) * 0.35 : tiltRad;
            const ay = t * rotSpd;
            model = rotateXY(ax, ay);
        }
        const mvp = mat4Mul(mat4Mul(proj, view), model);

        gl.uniformMatrix4fv(uMVP, false, mvp);
        gl.uniformMatrix4fv(uModel, false, model);
        gl.uniform1f(uTime, t);
        gl.uniform1f(uEnergy, energy);
        gl.uniform1f(uPalA, palA);
        gl.uniform1f(uPalB, palB);
        gl.uniform1f(uPalMix, palMix);
        gl.uniform1f(uHueSpeed, Number(p.hueSpeed) || 0);
        gl.uniform1f(uMode, mode);
        gl.uniform1f(uLightFalloff, Number(p.lightFalloff) || 2.10);
        gl.uniform1f(uGlowDecay, p.glowDecay !== undefined ? Number(p.glowDecay) : 1.10);

        gl.drawElements(gl.TRIANGLES, iCount, gl.UNSIGNED_SHORT, 0);
        ctx2d.drawImage(glCanvas, rect.x, rect.y, rect.w, rect.h);
        return peak;
    }

    function reset() {
        if (wasmEx) wasmEx.mv_reset();
    }

    // ---- Live Per-Visualiser Tuner Modal UI ----
    let uiBuilt = false, tuneBtn = null, modal = null;
    const SLIDERS = [
        { key: 'sensitivity', label: 'Sensitivity / Gain', min: 0.25, max: 3.00, step: 0.05, fmt: v => v.toFixed(2) + '×' },
        { key: 'ampScale', label: 'Height / Displacement', min: 0.20, max: 1.80, step: 0.05, fmt: v => v.toFixed(2) + '×' },
        { key: 'tubeRadius', label: 'Tube / Pillar Thickness', min: 0.12, max: 0.50, step: 0.02, fmt: v => v.toFixed(2) },
        { key: 'smoothMs', label: 'Smoothing (τ)', min: 15, max: 160, step: 5, fmt: v => Math.round(v) + ' ms' },
        { key: 'decayRate', label: 'Decay Rate', min: 0.35, max: 3.00, step: 0.05, fmt: v => v.toFixed(2) + ' /s' },
        { key: 'twistAmt', label: 'Surface Twist', min: 0.0, max: 1.50, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'tiltDeg', label: 'Camera Tilt', min: 5, max: 80, step: 1, fmt: v => Math.round(v) + '°' },
        { key: 'rotSpeed', label: 'Spin Speed', min: 0.0, max: 1.00, step: 0.02, fmt: v => v.toFixed(2) },
        { key: 'hueSpeed', label: 'Hue Drift', min: 0.0, max: 0.15, step: 0.005, fmt: v => v.toFixed(3) }
    ];
    const TUNNEL_SLIDERS = [
        { key: 'spawnHz', label: 'Ring Spawn Rate', min: 6, max: 60, step: 1, fmt: v => Math.round(v) + ' Hz' },
        { key: 'sectorThresh', label: 'Ground Gate / Floor', min: 0.0, max: 1.60, step: 0.04, fmt: v => v.toFixed(2) },
        { key: 'peakPower', label: 'Peak Exaggeration', min: 0.50, max: 5.00, step: 0.05, fmt: v => v.toFixed(2) + '×' },
        { key: 'holdDecay', label: 'Curtain Release', min: 0.50, max: 18.0, step: 0.25, fmt: v => v.toFixed(2) + ' /s' },
        { key: 'tension', label: 'String Tension', min: 0, max: 350, step: 5, fmt: v => Math.round(v) },
        { key: 'curlDrift', label: 'Outer Liquid Drift', min: 0.0, max: 0.45, step: 0.01, fmt: v => v.toFixed(2) },
        { key: 'camZoom', label: 'Camera Distance', min: 1.60, max: 7.00, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'lightFalloff', label: 'Inner Light Falloff', min: 0.50, max: 5.00, step: 0.10, fmt: v => v.toFixed(2) },
        { key: 'glowDecay', label: 'Radial Glow Decay', min: 0.0, max: 5.00, step: 0.05, fmt: v => v.toFixed(2) }
    ];
    const FREQ_NAMES = ['Mid + Treble (8–55)', 'Full Spectrum (0–55)', 'Bass + Low-Mid (0–24)', 'High Treble (24–63)'];
    const PAL_NAMES = ['Neon Iridescent', 'RING · Neon Cyber', 'RING · Neon Acid', 'RING · Neon Plasma', 'RING · Neon Rainbow', 'RING · Auto Cycle (24s)'];
    const KNOT_NAMES = ['Classic Torus', 'Trefoil Knot (2,3)', 'Cinquefoil Knot (2,5)', 'Star Knot (3,5)'];

    function syncControlsToParams() {
        if (!modal) return;
        const p = curParams();
        const palSel = modal.querySelector('#mv-pal');
        const palLbl = modal.querySelector('#mvv-pal');
        if (palSel) palSel.value = String(p.colorScheme | 0);
        if (palLbl) palLbl.textContent = PAL_NAMES[p.colorScheme | 0] || 'RING · Neon Rainbow';
        const knotRow = modal.querySelector('#mv-knot-row');
        if (knotRow) knotRow.style.display = mode === 0 ? 'flex' : 'none';
        const knotSel = modal.querySelector('#mv-knot');
        const knotLbl = modal.querySelector('#mvv-knot');
        if (knotSel) knotSel.value = String(p.knotType | 0);
        if (knotLbl) knotLbl.textContent = KNOT_NAMES[p.knotType | 0] || 'Trefoil Knot (2,3)';
        const srSel = modal.querySelector('#mv-sr');
        const srLbl = modal.querySelector('#mvv-sr');
        if (srSel) srSel.value = String(p.srOverride || 0);
        if (srLbl) srLbl.textContent = p.srOverride ? p.srOverride + ' Hz' : 'Auto';
        for (const s of SLIDERS) {
            const inp = modal.querySelector('#mv-' + s.key);
            const valEl = modal.querySelector('#mvv-' + s.key);
            if (inp) inp.value = String(p[s.key]);
            if (valEl) valEl.textContent = s.fmt(Number(p[s.key]));
        }
        const tunGrp = modal.querySelector('#mv-tunnel-group');
        if (tunGrp) tunGrp.style.display = (mode === 2 || mode === 4) ? 'flex' : 'none';
        if (mode === 2 || mode === 4) {
            const fbSel = modal.querySelector('#mv-freqBand');
            const fbLbl = modal.querySelector('#mvv-freqBand');
            if (fbSel) fbSel.value = String(p.freqBand | 0);
            if (fbLbl) fbLbl.textContent = FREQ_NAMES[p.freqBand | 0] || FREQ_NAMES[0];
            for (const s of TUNNEL_SLIDERS) {
                const inp = modal.querySelector('#mv-' + s.key);
                const valEl = modal.querySelector('#mvv-' + s.key);
                if (inp) inp.value = String(p[s.key]);
                if (valEl) valEl.textContent = s.fmt(Number(p[s.key]));
            }
        }
    }

    function ensureUi() {
        if (uiBuilt || typeof document === 'undefined' || !document.body) return;
        uiBuilt = true;

        const style = document.createElement('style');
        style.textContent =
            '#mv-tune-btn{position:fixed;right:12px;top:calc(env(safe-area-inset-top) + 114px);z-index:12;' +
            'display:none;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;' +
            'border:1px solid rgba(255,255,255,.16);background:rgba(22,26,34,.82);backdrop-filter:blur(8px);' +
            'color:#e8ebf1;font:600 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
            '#mv-tune-btn:active{transform:scale(.97)}' +
            '#mv-tuner{position:fixed;inset:0;z-index:30;display:none;align-items:flex-end;justify-content:center;' +
            'background:transparent;pointer-events:none;padding:12px 10px calc(env(safe-area-inset-bottom) + 12px)}' +
            '#mv-tuner.open{display:flex}' +
            '#mv-tuner-card{pointer-events:auto;width:min(440px,100%);max-height:44vh;display:flex;flex-direction:column;' +
            'background:rgba(12,15,22,.46);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.16);border-radius:16px;' +
            'color:#e8ebf1;box-shadow:0 12px 32px rgba(0,0,0,.35);overflow:hidden}' +
            '#mv-tuner-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #262d3b}' +
            '#mv-tuner-hd b{font-size:14px}' +
            '#mv-tuner-body{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 28px 10px 14px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(255,184,77,.7) rgba(255,255,255,.08)}' +
            '#mv-tuner-body::-webkit-scrollbar{width:8px}' +
            '#mv-tuner-body::-webkit-scrollbar-track{background:rgba(255,255,255,.06);border-radius:4px}' +
            '#mv-tuner-body::-webkit-scrollbar-thumb{background:rgba(255,184,77,.65);border-radius:4px}' +
            '#mv-tuner-body::-webkit-scrollbar-thumb:hover{background:rgba(255,184,77,.9)}' +
            '.mv-row{display:flex;flex-direction:column;gap:4px}' +
            '.mv-top{display:flex;justify-content:space-between;font-size:12px;color:#c8d0de}' +
            '.mv-top span:last-child{color:#ffb84d;font-variant-numeric:tabular-nums;font-weight:600}' +
            '.mv-row input[type=range]{width:100%;accent-color:#ffb84d;margin:0;touch-action:pan-y}' +
            '.mv-row select{background:#11151d;color:#e8ebf1;border:1px solid #2f3747;border-radius:8px;padding:7px 10px;font-size:13px}' +
            '#mv-tuner-ft{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #262d3b}' +
            '#mv-tuner-ft button{flex:1;padding:9px 10px;border-radius:10px;border:1px solid #313949;background:#1a202c;color:#e8ebf1;font:600 12px/1 system-ui;cursor:pointer}' +
            '#mv-tuner-ft button.pri{background:#ffb84d;color:#11141b;border-color:#ffb84d}';
        document.head.appendChild(style);

        tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.id = 'mv-tune-btn';
        tuneBtn.textContent = '⚙ Tune Torus';
        tuneBtn.addEventListener('click', () => {
            syncControlsToParams();
            modal.classList.add('open');
        });
        document.body.appendChild(tuneBtn);

        modal = document.createElement('div');
        modal.id = 'mv-tuner';
        modal.innerHTML =
            '<div id="mv-tuner-card" role="dialog" aria-label="3D Mesh Visualiser Settings">' +
            '  <div id="mv-tuner-hd"><b id="mv-tuner-title">3D Torus Knot Algorithm</b><span id="mv-wasm-badge" style="font-size:11px;color:#8a93a6">C99 WASM + GL</span></div>' +
            '  <div id="mv-tuner-body">' +
            '    <div class="mv-row">' +
            '      <div class="mv-top"><span>Colour Scheme</span><span id="mvv-pal">RING · Neon Rainbow</span></div>' +
            '      <select id="mv-pal">' +
            '        <option value="4">RING · Neon Rainbow</option>' +
            '        <option value="1">RING · Neon Cyber</option>' +
            '        <option value="2">RING · Neon Acid</option>' +
            '        <option value="3">RING · Neon Plasma</option>' +
            '        <option value="5">RING · Auto Cycle (24s)</option>' +
            '        <option value="0">Neon Iridescent</option>' +
            '      </select>' +
            '    </div>' +
            '    <div class="mv-row" id="mv-knot-row">' +
            '      <div class="mv-top"><span>Knot Geometry</span><span id="mvv-knot">Trefoil Knot (2,3)</span></div>' +
            '      <select id="mv-knot">' +
            '        <option value="0">Classic Torus</option>' +
            '        <option value="1">Trefoil Knot (2,3)</option>' +
            '        <option value="2">Cinquefoil Knot (2,5)</option>' +
            '        <option value="3">Star Knot (3,5)</option>' +
            '      </select>' +
            '    </div>' +
            '    <div class="mv-row">' +
            '      <div class="mv-top"><span>Sample Rate</span><span id="mvv-sr">Auto</span></div>' +
            '      <select id="mv-sr">' +
            '        <option value="0">Auto (AudioContext)</option>' +
            '        <option value="22050">22050 Hz</option>' +
            '        <option value="44100">44100 Hz</option>' +
            '        <option value="48000">48000 Hz</option>' +
            '        <option value="96000">96000 Hz</option>' +
            '      </select>' +
            '    </div>' +
            SLIDERS.map(s =>
                '<div class="mv-row">' +
                '  <div class="mv-top"><span>' + s.label + '</span><span id="mvv-' + s.key + '"></span></div>' +
                '  <input id="mv-' + s.key + '" type="range" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '">' +
                '</div>'
            ).join('') +
            '    <div id="mv-tunnel-group" style="display:none;flex-direction:column;gap:10px;padding-top:6px;border-top:1px solid #262d3b">' +
            '      <div style="font-size:11px;font-weight:700;letter-spacing:.06em;color:#8a93a6;text-transform:uppercase">Pond Physics & Lighting</div>' +
            '      <div class="mv-row">' +
            '        <div class="mv-top"><span>Peak Frequency Band</span><span id="mvv-freqBand">Mid + Treble (8–55)</span></div>' +
            '        <select id="mv-freqBand">' +
            '          <option value="0">Mid + Treble (8–55)</option>' +
            '          <option value="1">Full Spectrum (0–55)</option>' +
            '          <option value="2">Bass + Low-Mid (0–24)</option>' +
            '          <option value="3">High Treble (24–63)</option>' +
            '        </select>' +
            '      </div>' +
            TUNNEL_SLIDERS.map(s =>
                '<div class="mv-row">' +
                '  <div class="mv-top"><span>' + s.label + '</span><span id="mvv-' + s.key + '"></span></div>' +
                '  <input id="mv-' + s.key + '" type="range" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '">' +
                '</div>'
            ).join('') +
            '    </div>' +
            '  </div>' +
            '  <div id="mv-tuner-ft">' +
            '    <button type="button" id="mv-reset">Reset</button>' +
            '    <button type="button" id="mv-copy">Copy JSON</button>' +
            '    <button type="button" id="mv-close" class="pri">Done</button>' +
            '  </div>' +
            '</div>';

        modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
        document.body.appendChild(modal);

        modal.querySelector('#mv-pal').addEventListener('change', e => {
            const p = curParams();
            p.colorScheme = Number(e.target.value) | 0;
            const palLbl = modal.querySelector('#mvv-pal');
            if (palLbl) palLbl.textContent = PAL_NAMES[p.colorScheme] || 'RING · Rainbow';
            saveParams();
        });
        modal.querySelector('#mv-knot').addEventListener('change', e => {
            const p = curParams();
            p.knotType = Number(e.target.value) | 0;
            const knotLbl = modal.querySelector('#mvv-knot');
            if (knotLbl) knotLbl.textContent = KNOT_NAMES[p.knotType] || 'Trefoil Knot (2,3)';
            saveParams();
            pushParamsToWasm();
        });
        modal.querySelector('#mv-sr').addEventListener('change', e => {
            const p = curParams();
            p.srOverride = Number(e.target.value) || 0;
            const srLbl = modal.querySelector('#mvv-sr');
            if (srLbl) srLbl.textContent = p.srOverride ? p.srOverride + ' Hz' : 'Auto';
            saveParams();
            pushParamsToWasm();
        });
        modal.querySelector('#mv-freqBand').addEventListener('change', e => {
            const p = curParams();
            p.freqBand = Number(e.target.value) | 0;
            const lbl = modal.querySelector('#mvv-freqBand');
            if (lbl) lbl.textContent = FREQ_NAMES[p.freqBand] || FREQ_NAMES[0];
            saveParams();
            pushParamsToWasm();
        });
        for (const s of SLIDERS.concat(TUNNEL_SLIDERS)) {
            const inp = modal.querySelector('#mv-' + s.key);
            const onSlider = () => {
                const p = curParams();
                const v = Number(inp.value);
                p[s.key] = v;
                const valEl = modal.querySelector('#mvv-' + s.key);
                if (valEl) valEl.textContent = s.fmt(v);
                saveParams();
                pushParamsToWasm();
            };
            inp.addEventListener('input', onSlider);
            inp.addEventListener('change', onSlider);
        }
        modal.querySelector('#mv-reset').addEventListener('click', () => {
            Object.assign(curParams(), DEFAULT_BY_MODE[modeKey()]);
            saveParams();
            pushParamsToWasm();
            syncControlsToParams();
        });
        modal.querySelector('#mv-copy').addEventListener('click', () => {
            const btn = modal.querySelector('#mv-copy');
            const out = JSON.stringify({ vis: modeKey(), ...curParams() }, null, 2);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(out).then(() => {
                    btn.textContent = 'Copied!';
                    setTimeout(() => { btn.textContent = 'Copy JSON'; }, 1200);
                }).catch(() => {});
            }
        });
        modal.querySelector('#mv-close').addEventListener('click', () => { modal.classList.remove('open'); });
        syncControlsToParams();
    }

    const BTN_LABELS = ['⚙ Tune Torus', '⚙ Tune Pillars', '⚙ Tune Tunnel', '⚙ Tune Synth', '⚙ Tune Pins'];
    const TITLE_LABELS = ['3D Torus Knot Algorithm', '3D Ring of Pillars Algorithm', '3D Audio Waveform Tunnel', 'Synthwave Outrun Terrain', '3D Radial Pinfield (Line-of-Sight)'];
    function setUiVisible(vis, styleName) {
        ensureUi();
        if (styleName) {
            const idx = MODE_KEYS.indexOf(styleName);
            if (idx >= 0) setMode(idx);
        }
        if (tuneBtn) {
            tuneBtn.style.display = vis ? 'inline-flex' : 'none';
            tuneBtn.textContent = BTN_LABELS[mode] || '⚙ Tune 3D';
        }
        if (!vis && modal) modal.classList.remove('open');
        const title = modal && modal.querySelector('#mv-tuner-title');
        if (title) title.textContent = TITLE_LABELS[mode] || '3D Visualiser';
        const badge = modal && modal.querySelector('#mv-wasm-badge');
        if (badge) badge.textContent = wasmState === 'ready' ? 'C99 WASM + GL' : wasmState;
    }

    return {
        ready: () => !failed,
        usingWasm: () => wasmState === 'ready',
        setMode,
        getParams: () => Object.assign({}, curParams()),
        setUiVisible,
        frame,
        reset
    };
})();
