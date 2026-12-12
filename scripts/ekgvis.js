// Radio Map visualiser: Continuous Scrolling CRT / EKG Oscilloscope with Phosphor Burn,
// Electric Crackle, Beat Shockwave Rings, Star Flashes & Velocity-Stretched Sparks.
// Rendered at native resolution with WebGL 1.0 (GLSL ES 1.00).
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.EkgVis = (function () {
    const TRACE_N = 512;
    const HEAD_X = 0.88;
    const MAX_SPARKS = 56;
    const PARAMS_KEY = 'radiomap.ekg.params.v2';

    // Colour scheme order puts Rainbow (4) first, matching all Radio Map visualiser menus.
    const DEFAULT_PARAMS = {
        colorScheme: 4,     // 4=RING · Rainbow, 1=Phosphor Emerald, 2=Electric Cyan, 3=Molten Ember, 0=Amber Gold
        sensitivity: 1.25,
        scrollSpeed: 2.20,
        amplitude: 0.36,
        burnGlow: 0.10,
        crackleAmt: 2.00,
        burstAmt: 2.00,
        thickness: 0.85,
        crtGrid: 1.20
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
    let prog = null, quadBuf = null, traceTex = null, aPos = -1;
    let sparkProg = null, sparkBuf = null, sPos = -1, sUv = -1, sMeta = -1, sPal = null, sTime = null;
    const U = {};

    const traceWave = new Float32Array(TRACE_N);
    const traceSpark = new Float32Array(TRACE_N);
    const texBytes = new Uint8Array(TRACE_N * 4);

    // 3 simultaneous expanding shockwave rings: [x, y, age (0..1, -1 = inactive)]
    const rings = [
        [HEAD_X, 0.5, -1.0],
        [HEAD_X, 0.5, -1.0],
        [HEAD_X, 0.5, -1.0]
    ];
    let nextRing = 0;

    // Velocity-stretched flying sparks pool
    const sparks = [];
    for (let i = 0; i < MAX_SPARKS; i++) {
        sparks.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, hue: 0 });
    }
    let nextSpark = 0;
    const sparkVerts = new Float32Array(MAX_SPARKS * 6 * 6); // 6 verts/quad, 6 floats/vert (x,y,u,v,lifeFrac,hue)

    let timeFloatBuf = null, timeByteBuf = null;
    let startMs = performance.now(), lastFrameMs = startMs;
    let scrollAcc = 0.0, energyEnv = 0.0, headY = 0.5, qrsPhase = -1, slowRms = 0.0, beatCooldown = 0.0;

    function spawnBurst(originX, originY, strength, palTime) {
        const amt = Number(params.burstAmt);
        if (!(amt > 0.01)) return;
        rings[nextRing][0] = originX;
        rings[nextRing][1] = originY;
        rings[nextRing][2] = 0.0;
        nextRing = (nextRing + 1) % 3;

        const count = Math.min(16, Math.max(6, Math.round((8 + strength * 6) * Math.min(1.5, amt))));
        for (let i = 0; i < count; i++) {
            const sp = sparks[nextSpark];
            nextSpark = (nextSpark + 1) % MAX_SPARKS;
            const ang = Math.random() * Math.PI * 2;
            const speed = (0.28 + Math.random() * 0.72) * (0.75 + strength * 0.55);
            sp.x = originX;
            sp.y = originY;
            sp.vx = Math.cos(ang) * speed - 0.14;
            sp.vy = Math.sin(ang) * speed;
            sp.maxLife = 0.24 + Math.random() * 0.34;
            sp.life = sp.maxLife;
            sp.hue = (palTime * 0.12 + Math.random() * 0.25) % 1.0;
        }
    }

    const VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

    const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform float uAspect;
uniform float uTime;
uniform float uHeadX;
uniform float uHeadY;
uniform float uAmpScale;
uniform float uEnergy;
uniform float uBurn;
uniform float uCrackle;
uniform float uBurst;
uniform float uThick;
uniform float uGrid;
uniform float uPal;
uniform vec3 uRing0;
uniform vec3 uRing1;
uniform vec3 uRing2;
uniform sampler2D uTraceTex;

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

float noise1D(float x) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash12(vec2(i, 17.3)), hash12(vec2(i + 1.0, 17.3)), u);
}

float fbm1D(float x) {
    return noise1D(x) * 0.55 + noise1D(x * 2.13 + 7.1) * 0.30 + noise1D(x * 4.41 + 19.3) * 0.15;
}

vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

vec3 ekgNeon(float t) {
    t = fract(t);
    if (t < 0.18) return mix(vec3(1.00, 0.00, 0.80), vec3(1.00, 0.00, 0.33), t / 0.18);
    if (t < 0.36) return mix(vec3(1.00, 0.00, 0.33), vec3(1.00, 0.33, 0.00), (t - 0.18) / 0.18);
    if (t < 0.52) return mix(vec3(1.00, 0.33, 0.00), vec3(1.00, 0.93, 0.00), (t - 0.36) / 0.16);
    if (t < 0.68) return mix(vec3(1.00, 0.93, 0.00), vec3(0.22, 1.00, 0.08), (t - 0.52) / 0.16);
    if (t < 0.84) return mix(vec3(0.22, 1.00, 0.08), vec3(0.00, 1.00, 1.00), (t - 0.68) / 0.16);
    return mix(vec3(0.00, 1.00, 1.00), vec3(0.62, 0.00, 1.00), (t - 0.84) / 0.16);
}

vec3 getPalette(float x, float heat, float pal) {
    if (pal > 3.5) return ekgNeon(x * 0.85 - uTime * 0.12);
    if (pal < 0.5) return mix(vec3(1.00, 0.33, 0.00), vec3(1.00, 0.94, 0.12), heat);
    if (pal < 1.5) return mix(vec3(0.22, 1.00, 0.08), vec3(0.00, 1.00, 0.96), heat);
    if (pal < 2.5) return mix(vec3(0.00, 1.00, 0.96), vec3(1.00, 0.00, 0.80), heat);
    return mix(vec3(1.00, 0.00, 0.50), vec3(1.00, 0.93, 0.00), heat);
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-7), 0.0, 1.0);
    return length(pa - ba * h);
}

vec3 evalShockRing(vec2 uv, vec3 rg, vec3 basePal) {
    float age = rg.z;
    if (age < 0.0 || age >= 1.0) return vec3(0.0);
    vec2 d = uv - rg.xy;
    d.x *= uAspect;
    float dist = length(d);
    float ang = atan(d.y, d.x);
    /* Stylized expanding shockwave ring with angular FBM erosion */
    float rad = 0.014 + pow(age, 0.62) * 0.26;
    float n = fbm1D(ang * 4.5 + age * 7.5 + rg.y * 19.0);
    float radWob = rad + (n - 0.5) * 0.026 * age;
    float ringW = mix(0.018, 0.004, age);
    float dRing = abs(dist - radWob);
    float erode = smoothstep(age * 0.78, age * 0.78 + 0.18, n + 0.15);
    float ringCore = exp(-dRing / max(0.0025, ringW)) * (1.0 - age) * erode;
    float ringHalo = exp(-dRing * 28.0) * (1.0 - age) * 0.42;
    /* Snappy 4-point impact star flash in first 25% of lifetime */
    float flashLife = max(0.0, 1.0 - age * 4.2);
    float starSpike = exp(-abs(d.x) * 95.0) * exp(-abs(d.y) * 14.0)
                    + exp(-abs(d.y) * 95.0) * exp(-abs(d.x) * 14.0);
    float flashCore = exp(-dist * 34.0) * 1.15 + starSpike * 0.85;
    vec3 ringTint = mix(basePal, vec3(0.95, 0.35, 1.0), 0.38);
    return ringTint * (ringCore * 1.15 + ringHalo) + mix(basePal, vec3(1.0), 0.78) * flashCore * flashLife * flashLife;
}

void main() {
    vec2 screen = (vUv - 0.5) * 2.0;
    float vig = 1.0 - dot(screen * 0.60, screen * 0.60);

    vec2 crtUv = vUv;
    vec2 cOff = crtUv - 0.5;
    crtUv = 0.5 + cOff * (1.0 + 0.04 * dot(cOff, cOff));

    float tx = clamp(crtUv.x / uHeadX, 0.0, 1.0);
    float dxTex = 1.0 / 512.0;
    float dxUv = uHeadX * dxTex;

    float dLine = 10.0;
    float sparkHeat = 0.0;
    float yCenter = 0.5;

    if (crtUv.x <= uHeadX + dxUv * 0.5) {
        vec2 sM1 = texture2D(uTraceTex, vec2(max(0.0, tx - dxTex), 0.5)).rg;
        vec2 s0  = texture2D(uTraceTex, vec2(tx, 0.5)).rg;
        vec2 sP1 = texture2D(uTraceTex, vec2(min(1.0, tx + dxTex), 0.5)).rg;

        float yM1 = 0.5 + (sM1.r - 0.5) * 2.0 * uAmpScale;
        float y0  = 0.5 + (s0.r  - 0.5) * 2.0 * uAmpScale;
        float yP1 = 0.5 + (sP1.r - 0.5) * 2.0 * uAmpScale;
        yCenter = y0;
        sparkHeat = s0.g;

        vec2 pA = vec2(crtUv.x * uAspect, crtUv.y);
        vec2 pL = vec2((crtUv.x - dxUv) * uAspect, yM1);
        vec2 pC = vec2(crtUv.x * uAspect, y0);
        vec2 pR = vec2((crtUv.x + dxUv) * uAspect, yP1);

        dLine = min(sdSegment(pA, pL, pC), sdSegment(pA, pC, pR));
    } else {
        dLine = abs(crtUv.y - 0.5) * 1.4;
    }

    float tapeFade = crtUv.x <= uHeadX
        ? smoothstep(0.0, 0.28, tx) * (0.38 + 0.62 * pow(tx, 0.85))
        : 0.08 * exp(-(crtUv.x - uHeadX) * 18.0);

    vec2 gridCoord = vec2(crtUv.x * 14.0, (crtUv.y - 0.5) * 10.0 / max(0.45, uAspect * 0.55));
    vec2 gf = abs(fract(gridCoord - 0.5) - 0.5) / vec2(0.024);
    float gridLine = 1.0 - min(min(gf.x, gf.y), 1.0);
    float centerAxis = exp(-abs(crtUv.y - 0.5) * 260.0) * 0.42;
    float scanline = 0.93 + 0.07 * sin(crtUv.y * 520.0);

    float edgeX = smoothstep(0.0, 0.055, vUv.x) * smoothstep(1.0, 0.945, vUv.x);
    float edgeY = smoothstep(0.0, 0.085, vUv.y) * smoothstep(1.0, 0.915, vUv.y);
    float edgeMask = edgeX * edgeY;

    vec3 pal = getPalette(crtUv.x / max(0.01, uHeadX), sparkHeat, uPal);
    vec3 bgCol = pal * (gridLine * 0.065 + centerAxis * 0.14) * uGrid;

    float wScale = 1.0 / max(0.35, uThick);
    float core = exp(-dLine * 280.0 * wScale) * 1.55 + 0.0018 / (dLine * wScale + 0.0020);
    float tightBloom = exp(-dLine * 46.0 * wScale) * 0.55 * uBurn;
    float softBloom = exp(-dLine * 16.0 * wScale) * 0.18 * uBurn * (0.4 + 0.6 * sparkHeat);

    vec3 traceCol = pal * (core * 0.85 + tightBloom + softBloom) * tapeFade;
    traceCol += vec3(0.95, 0.99, 1.0) * smoothstep(0.75, 1.85, core * tapeFade) * 0.80;

    vec3 crackleCol = vec3(0.0);
    if (uCrackle > 0.01) {
        float arcMask = smoothstep(uHeadX + 0.015, uHeadX - 0.015, crtUv.x);
        if (arcMask > 0.001) {
            float arcN = (fbm1D(crtUv.x * 65.0 + floor(uTime * 34.0) * 11.3) - 0.5) * 0.045;
            float dArc = abs(crtUv.y - (yCenter + arcN * (0.25 + sparkHeat * 1.2)));
            float arcGlow = exp(-dArc * 220.0) * sparkHeat * tapeFade * arcMask * uCrackle;
            crackleCol += mix(pal, vec3(0.88, 0.97, 1.0), 0.55) * arcGlow * 0.95;
        }
        /* 360-degree radial crackle around the live write head (unclipped) */
        vec2 dp = crtUv - vec2(uHeadX, uHeadY);
        dp.x *= uAspect;
        float hDist = length(dp);
        float hAng = atan(dp.y, dp.x);
        float bolt = pow(fbm1D(hAng * 4.5 + floor(uTime * 30.0) * 7.1 + hDist * 22.0), 3.4);
        float sparkBurst = bolt * exp(-hDist * 14.0) * (0.35 + 1.4 * uEnergy) * uCrackle;
        crackleCol += mix(pal, vec3(1.0), 0.65) * sparkBurst * 1.25;
    }

    vec3 shockCol = vec3(0.0);
    if (uBurst > 0.01) {
        vec3 headPal = getPalette(1.0, 0.85, uPal);
        shockCol += evalShockRing(crtUv, uRing0, headPal);
        shockCol += evalShockRing(crtUv, uRing1, headPal);
        shockCol += evalShockRing(crtUv, uRing2, headPal);
        shockCol *= uBurst;
    }

    vec2 hd = crtUv - vec2(uHeadX, uHeadY);
    hd.x *= uAspect;
    float headR = length(hd);
    float headDot = exp(-headR * 68.0) * 1.65 + exp(-headR * 18.0) * 0.60 * uBurn;
    vec3 headCol = mix(pal, vec3(1.0, 0.99, 0.96), 0.68) * headDot;

    vec3 col = (bgCol + traceCol + crackleCol + shockCol + headCol) * scanline * clamp(vig, 0.25, 1.0);
    col = vec3(0.0313725, 0.0313725, 0.0627451) + (col / (col + vec3(0.70))) * 1.42 * edgeMask;
    gl_FragColor = vec4(col, 1.0);
}
`;

    const SPARK_VS = `
attribute vec2 aPos;
attribute vec2 aUv;
attribute vec2 aMeta;
varying vec2 vUv;
varying vec2 vMeta;
void main() {
    vUv = aUv;
    vMeta = aMeta;
    gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
}
`;

    const SPARK_FS = `
precision mediump float;
varying vec2 vUv;
varying vec2 vMeta;
uniform float uPal;
uniform float uTime;
vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
vec3 sparkPalette(float h, float pal) {
    if (pal > 3.5) return hsv2rgb(vec3(fract(h - uTime * 0.12), 1.0, 1.0));
    if (pal < 0.5) return vec3(1.00, 0.88, 0.08);
    if (pal < 1.5) return vec3(0.22, 1.00, 0.08);
    if (pal < 2.5) return vec3(0.00, 1.00, 0.96);
    return vec3(1.00, 0.00, 0.78);
}
void main() {
    float life = vMeta.x;
    vec2 p = vUv * 2.0 - 1.0;
    float diamond = abs(p.x) + abs(p.y);
    float core = exp(-diamond * 4.5);
    float glow = exp(-dot(p, p) * 3.2) * 0.65;
    float alpha = clamp((core + glow) * life, 0.0, 1.0);
    vec3 baseCol = sparkPalette(vMeta.y, uPal);
    vec3 col = mix(baseCol, vec3(1.0, 0.99, 0.96), clamp(core * 1.15, 0.0, 1.0));
    gl_FragColor = vec4(col * alpha, alpha);
}
`;

    function compile(type, src) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            console.warn('radiomap: ekg shader compile error:', gl.getShaderInfoLog(sh));
            return null;
        }
        return sh;
    }

    function dropGl() {
        gl = null;
        glCanvas = null;
        prog = null;
        sparkProg = null;
        quadBuf = null;
        sparkBuf = null;
        traceTex = null;
    }

    function ensureGl() {
        if (gl && !gl.isContextLost()) return true;
        if (gl) dropGl();
        if (failed) return false;
        glCanvas = document.createElement('canvas');
        glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dropGl(); }, false);
        gl = glCanvas.getContext('webgl', { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: true });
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
            console.warn('radiomap: ekg program link error:', gl.getProgramInfoLog(prog));
            failed = true;
            return false;
        }

        quadBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        aPos = gl.getAttribLocation(prog, 'aPos');

        traceTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, traceTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TRACE_N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, texBytes);

        ['uAspect', 'uTime', 'uHeadX', 'uHeadY', 'uAmpScale', 'uEnergy', 'uBurn', 'uCrackle', 'uBurst', 'uThick', 'uGrid', 'uPal', 'uRing0', 'uRing1', 'uRing2', 'uTraceTex']
            .forEach(n => { U[n] = gl.getUniformLocation(prog, n); });

        const svs = compile(gl.VERTEX_SHADER, SPARK_VS);
        const sfs = compile(gl.FRAGMENT_SHADER, SPARK_FS);
        if (svs && sfs) {
            sparkProg = gl.createProgram();
            gl.attachShader(sparkProg, svs);
            gl.attachShader(sparkProg, sfs);
            gl.linkProgram(sparkProg);
            sPos = gl.getAttribLocation(sparkProg, 'aPos');
            sUv = gl.getAttribLocation(sparkProg, 'aUv');
            sMeta = gl.getAttribLocation(sparkProg, 'aMeta');
            sPal = gl.getUniformLocation(sparkProg, 'uPal');
            sTime = gl.getUniformLocation(sparkProg, 'uTime');
            sparkBuf = gl.createBuffer();
        }
        return true;
    }

    function readPcm(analyser) {
        if (!analyser) return null;
        const nTime = analyser.fftSize || 512;
        if (typeof analyser.getFloatTimeDomainData === 'function') {
            if (!timeFloatBuf || timeFloatBuf.length !== nTime) timeFloatBuf = new Float32Array(nTime);
            analyser.getFloatTimeDomainData(timeFloatBuf);
            return timeFloatBuf;
        }
        if (!timeByteBuf || timeByteBuf.length !== nTime) timeByteBuf = new Uint8Array(nTime);
        if (!timeFloatBuf || timeFloatBuf.length !== nTime) timeFloatBuf = new Float32Array(nTime);
        analyser.getByteTimeDomainData(timeByteBuf);
        for (let i = 0; i < nTime; i++) timeFloatBuf[i] = (timeByteBuf[i] - 128) / 128;
        return timeFloatBuf;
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
        const dt = Math.max(0.001, Math.min(0.033, (nowMs - lastFrameMs) * 0.001));
        lastFrameMs = nowMs;

        const sens = Number(params.sensitivity) || 1.0;
        const spd = Number(params.scrollSpeed) || 0.48;
        const amp = Number(params.amplitude) || 0.28;
        const burstAmt = Number(params.burstAmt);
        const aspect = pw / ph;

        const pcm = readPcm(analyser);
        let rms = 0, flux = 0;
        if (pcm && pcm.length > 0) {
            let sSq = 0;
            for (let i = 0; i < pcm.length; i++) sSq += pcm[i] * pcm[i];
            rms = Math.sqrt(sSq / pcm.length);
            flux = Math.max(0, rms - slowRms * 1.18);
            slowRms = slowRms * 0.84 + rms * 0.16;
            if (flux > 0.06 / Math.max(0.25, sens) && qrsPhase < 0) {
                qrsPhase = 0;
            }
        }

        beatCooldown = Math.max(0, beatCooldown - dt);
        if (flux > 0.075 / Math.max(0.25, sens) && beatCooldown <= 0) {
            spawnBurst(HEAD_X, headY, Math.min(1.5, flux * 8.0 * sens), t);
            beatCooldown = 0.16;
        }

        scrollAcc += dt * 190 * spd;
        const shift = Math.min(32, Math.floor(scrollAcc));
        scrollAcc -= shift;

        if (shift > 0) {
            traceWave.copyWithin(0, shift);
            traceSpark.copyWithin(0, shift);

            for (let s = 0; s < shift; s++) {
                const writeIdx = TRACE_N - shift + s;
                let yVal = 0;
                if (pcm && pcm.length > 0) {
                    const pcmIdx = Math.floor(((s + 0.5) / shift) * (pcm.length - 1));
                    yVal = pcm[pcmIdx] * sens * 0.55;
                }
                if (qrsPhase >= 0 && qrsPhase < 1.0) {
                    const q = qrsPhase;
                    let qrs = 0;
                    if (q < 0.18) qrs = Math.sin((q / 0.18) * Math.PI) * 0.14;
                    else if (q < 0.28) qrs = -Math.sin(((q - 0.18) / 0.10) * Math.PI) * 0.20;
                    else if (q < 0.44) qrs = Math.sin(((q - 0.28) / 0.16) * Math.PI) * 0.92;
                    else if (q < 0.58) qrs = -Math.sin(((q - 0.44) / 0.14) * Math.PI) * 0.34;
                    else if (q > 0.70) qrs = Math.sin(((q - 0.70) / 0.30) * Math.PI) * 0.22;
                    yVal += qrs * 0.78;
                    qrsPhase += 1.0 / (48 * Math.max(0.35, spd));
                    if (qrsPhase >= 1.0) qrsPhase = -1;
                }
                yVal = Math.tanh(yVal * 1.15);
                traceWave[writeIdx] = yVal;
                traceSpark[writeIdx] = Math.min(1.0, Math.abs(yVal) * 1.1 + flux * 3.5);
                headY = 0.5 + yVal * amp;
            }
        }

        // Advance shockwave rings (drifting slightly left with the tape)
        for (let i = 0; i < 3; i++) {
            if (rings[i][2] >= 0.0) {
                rings[i][2] += dt * 1.75;
                rings[i][0] -= dt * 0.22 * spd;
                if (rings[i][2] >= 1.0) rings[i][2] = -1.0;
            }
        }

        // Advance velocity-stretched sparks & build quad vertices
        let sparkCount = 0;
        const drag = Math.exp(-dt * 3.8);
        if (burstAmt > 0.01) {
            for (let i = 0; i < MAX_SPARKS; i++) {
                const sp = sparks[i];
                if (sp.life <= 0) continue;
                sp.life -= dt;
                if (sp.life <= 0) continue;
                sp.vx *= drag;
                sp.vy = sp.vy * drag - 0.35 * dt;
                sp.x += (sp.vx / aspect) * dt;
                sp.y += sp.vy * dt;

                const lf = Math.max(0, sp.life / sp.maxLife);
                const spdLen = Math.hypot(sp.vx, sp.vy) + 1e-5;
                const dirX = sp.vx / spdLen;
                const dirY = sp.vy / spdLen;
                const perpX = -dirY;
                const perpY = dirX;
                const halfLen = (0.012 + spdLen * 0.045) * (0.45 + 0.55 * lf) * Math.min(1.5, burstAmt);
                const halfWid = 0.0055 * (0.35 + 0.65 * lf);

                const lx = (dirX * halfLen) / aspect, ly = dirY * halfLen;
                const wx = (perpX * halfWid) / aspect, wy = perpY * halfWid;

                const x0 = sp.x - lx - wx, y0 = sp.y - ly - wy;
                const x1 = sp.x + lx - wx, y1 = sp.y + ly - wy;
                const x2 = sp.x + lx + wx, y2 = sp.y + ly + wy;
                const x3 = sp.x - lx + wx, y3 = sp.y - ly + wy;

                const o = sparkCount * 36;
                sparkVerts[o] = x0; sparkVerts[o + 1] = y0; sparkVerts[o + 2] = 0; sparkVerts[o + 3] = 0; sparkVerts[o + 4] = lf; sparkVerts[o + 5] = sp.hue;
                sparkVerts[o + 6] = x1; sparkVerts[o + 7] = y1; sparkVerts[o + 8] = 1; sparkVerts[o + 9] = 0; sparkVerts[o + 10] = lf; sparkVerts[o + 11] = sp.hue;
                sparkVerts[o + 12] = x2; sparkVerts[o + 13] = y2; sparkVerts[o + 14] = 1; sparkVerts[o + 15] = 1; sparkVerts[o + 16] = lf; sparkVerts[o + 17] = sp.hue;
                sparkVerts[o + 18] = x0; sparkVerts[o + 19] = y0; sparkVerts[o + 20] = 0; sparkVerts[o + 21] = 0; sparkVerts[o + 22] = lf; sparkVerts[o + 23] = sp.hue;
                sparkVerts[o + 24] = x2; sparkVerts[o + 25] = y2; sparkVerts[o + 26] = 1; sparkVerts[o + 27] = 1; sparkVerts[o + 28] = lf; sparkVerts[o + 29] = sp.hue;
                sparkVerts[o + 30] = x3; sparkVerts[o + 31] = y3; sparkVerts[o + 32] = 0; sparkVerts[o + 33] = 1; sparkVerts[o + 34] = lf; sparkVerts[o + 35] = sp.hue;
                sparkCount++;
            }
        }

        const sparkDecay = Math.exp(-dt * 2.2);
        for (let i = 0; i < TRACE_N; i++) {
            traceSpark[i] *= sparkDecay;
            const o = i * 4;
            texBytes[o] = Math.max(0, Math.min(255, Math.round((traceWave[i] * 0.5 + 0.5) * 255)));
            texBytes[o + 1] = Math.max(0, Math.min(255, Math.round(traceSpark[i] * 255)));
            texBytes[o + 2] = 0;
            texBytes[o + 3] = 255;
        }

        const eTgt = Math.min(1.4, rms * sens * 2.0 + flux * 3.5);
        energyEnv += (eTgt - energyEnv) * (eTgt > energyEnv ? 0.55 : 0.18);

        gl.viewport(0, 0, pw, ph);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.useProgram(prog);

        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, traceTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TRACE_N, 1, gl.RGBA, gl.UNSIGNED_BYTE, texBytes);

        gl.uniform1i(U.uTraceTex, 0);
        gl.uniform1f(U.uAspect, aspect);
        gl.uniform1f(U.uTime, t);
        gl.uniform1f(U.uHeadX, HEAD_X);
        gl.uniform1f(U.uHeadY, headY);
        gl.uniform1f(U.uAmpScale, amp);
        gl.uniform1f(U.uEnergy, energyEnv);
        gl.uniform1f(U.uBurn, Number(params.burnGlow) || 0.85);
        gl.uniform1f(U.uCrackle, Number(params.crackleAmt) || 1.05);
        gl.uniform1f(U.uBurst, isNaN(burstAmt) ? 1.0 : burstAmt);
        gl.uniform1f(U.uThick, Number(params.thickness) || 0.95);
        gl.uniform1f(U.uGrid, Number(params.crtGrid) || 0.45);
        gl.uniform1f(U.uPal, Number(params.colorScheme) | 0);
        gl.uniform3f(U.uRing0, rings[0][0], rings[0][1], rings[0][2]);
        gl.uniform3f(U.uRing1, rings[1][0], rings[1][1], rings[1][2]);
        gl.uniform3f(U.uRing2, rings[2][0], rings[2][1], rings[2][2]);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disableVertexAttribArray(aPos);

        // Pass 2: additive velocity-stretched spark streaks
        if (sparkCount > 0 && sparkProg) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
            gl.useProgram(sparkProg);
            gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf);
            gl.bufferData(gl.ARRAY_BUFFER, sparkVerts.subarray(0, sparkCount * 36), gl.DYNAMIC_DRAW);
            const stride = 6 * 4;
            gl.enableVertexAttribArray(sPos);
            gl.vertexAttribPointer(sPos, 2, gl.FLOAT, false, stride, 0);
            gl.enableVertexAttribArray(sUv);
            gl.vertexAttribPointer(sUv, 2, gl.FLOAT, false, stride, 2 * 4);
            gl.enableVertexAttribArray(sMeta);
            gl.vertexAttribPointer(sMeta, 2, gl.FLOAT, false, stride, 4 * 4);
            gl.uniform1f(sPal, Number(params.colorScheme) | 0);
            gl.uniform1f(sTime, t);
            gl.drawArrays(gl.TRIANGLES, 0, sparkCount * 6);
            gl.disableVertexAttribArray(sPos);
            gl.disableVertexAttribArray(sUv);
            gl.disableVertexAttribArray(sMeta);
            gl.disable(gl.BLEND);
        }

        ctx2d.drawImage(glCanvas, rect.x, rect.y, rect.w, rect.h);
        return Math.min(255, Math.round(energyEnv * 180));
    }

    function reset() {
        traceWave.fill(0);
        traceSpark.fill(0);
        scrollAcc = 0.0;
        energyEnv = 0.0;
        headY = 0.5;
        qrsPhase = -1;
        slowRms = 0.0;
        beatCooldown = 0.0;
        for (let i = 0; i < 3; i++) rings[i][2] = -1.0;
        for (let i = 0; i < MAX_SPARKS; i++) sparks[i].life = 0;
    }

    // ---- Live EKG Tuner Modal UI ----
    let uiBuilt = false, tuneBtn = null, modal = null;
    const SLIDERS = [
        { key: 'sensitivity', label: 'Audio Sensitivity', min: 0.25, max: 3.00, step: 0.05, fmt: v => v.toFixed(2) + '×' },
        { key: 'scrollSpeed', label: 'Tape Scroll Speed', min: 0.30, max: 2.60, step: 0.02, fmt: v => v.toFixed(2) + '×' },
        { key: 'amplitude', label: 'Spike Amplitude', min: 0.12, max: 0.45, step: 0.01, fmt: v => v.toFixed(2) },
        { key: 'burnGlow', label: 'Phosphor Burn', min: 0.10, max: 1.50, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'crackleAmt', label: 'Electric Crackle', min: 0.00, max: 2.50, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'burstAmt', label: 'Beat Shockwave & Sparks', min: 0.00, max: 2.50, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'thickness', label: 'Beam Thickness', min: 0.40, max: 2.00, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'crtGrid', label: 'CRT Graticule Grid', min: 0.00, max: 1.50, step: 0.05, fmt: v => v.toFixed(2) }
    ];
    const PAL_NAMES = {
        4: 'RING · Neon Rainbow',
        1: 'EKG · Neon Acid',
        2: 'High-Voltage · Neon Cyber',
        3: 'Burn · Neon Plasma',
        0: 'CRT · Neon Sunset'
    };

    function syncControlsToParams() {
        if (!modal) return;
        const palSel = modal.querySelector('#et-pal');
        const palLbl = modal.querySelector('#etv-pal');
        if (palSel) palSel.value = String(params.colorScheme | 0);
        if (palLbl) palLbl.textContent = PAL_NAMES[params.colorScheme | 0] || 'RING · Neon Rainbow';
        for (const s of SLIDERS) {
            const inp = modal.querySelector('#et-' + s.key);
            const valEl = modal.querySelector('#etv-' + s.key);
            if (inp) inp.value = String(params[s.key]);
            if (valEl) valEl.textContent = s.fmt(Number(params[s.key]));
        }
    }

    function ensureUi() {
        if (uiBuilt || typeof document === 'undefined' || !document.body) return;
        uiBuilt = true;

        const style = document.createElement('style');
        style.textContent =
            '#ekg-tune-btn{position:fixed;right:12px;top:calc(env(safe-area-inset-top) + 114px);z-index:12;' +
            'display:none;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;' +
            'border:1px solid rgba(255,255,255,.16);background:rgba(22,26,34,.82);backdrop-filter:blur(8px);' +
            'color:#e8ebf1;font:600 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
            '#ekg-tune-btn:active{transform:scale(.97)}' +
            '#ekg-tuner{position:fixed;inset:0;z-index:30;display:none;align-items:flex-end;justify-content:center;' +
            'background:transparent;pointer-events:none;padding:12px 10px calc(env(safe-area-inset-bottom) + 12px)}' +
            '#ekg-tuner.open{display:flex}' +
            '#ekg-tuner-card{pointer-events:auto;width:min(440px,100%);max-height:44vh;display:flex;flex-direction:column;' +
            'background:rgba(12,15,22,.46);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.16);border-radius:16px;' +
            'color:#e8ebf1;box-shadow:0 12px 32px rgba(0,0,0,.35);overflow:hidden}' +
            '#ekg-tuner-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #262d3b}' +
            '#ekg-tuner-hd b{font-size:14px}' +
            '#ekg-tuner-body{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 28px 10px 14px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(16,245,154,.7) rgba(255,255,255,.08)}' +
            '#ekg-tuner-body::-webkit-scrollbar{width:8px}' +
            '#ekg-tuner-body::-webkit-scrollbar-track{background:rgba(255,255,255,.06);border-radius:4px}' +
            '#ekg-tuner-body::-webkit-scrollbar-thumb{background:rgba(16,245,154,.65);border-radius:4px}' +
            '.et-row{display:flex;flex-direction:column;gap:4px}' +
            '.et-top{display:flex;justify-content:space-between;font-size:12px;color:#c8d0de}' +
            '.et-top span:last-child{color:#10f59a;font-variant-numeric:tabular-nums;font-weight:600}' +
            '.et-row input[type=range]{width:100%;accent-color:#10f59a;margin:0;touch-action:pan-y}' +
            '.et-row select{background:#11151d;color:#e8ebf1;border:1px solid #2f3747;border-radius:8px;padding:7px 10px;font-size:13px}' +
            '#ekg-tuner-ft{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #262d3b}' +
            '#ekg-tuner-ft button{flex:1;padding:9px 10px;border-radius:10px;border:1px solid #313949;background:#1a202c;color:#e8ebf1;font:600 12px/1 system-ui;cursor:pointer}' +
            '#ekg-tuner-ft button.pri{background:#10f59a;color:#08120e;border-color:#10f59a}';
        document.head.appendChild(style);

        tuneBtn = document.createElement('button');
        tuneBtn.type = 'button';
        tuneBtn.id = 'ekg-tune-btn';
        tuneBtn.textContent = '⚙ Tune EKG';
        tuneBtn.addEventListener('click', () => {
            syncControlsToParams();
            modal.classList.add('open');
        });
        document.body.appendChild(tuneBtn);

        modal = document.createElement('div');
        modal.id = 'ekg-tuner';
        modal.innerHTML =
            '<div id="ekg-tuner-card" role="dialog" aria-label="EKG Oscilloscope Settings">' +
            '  <div id="ekg-tuner-hd"><b>EKG / CRT Oscilloscope</b><span style="font-size:11px;color:#8a93a6">WebGL SDF + Sparks</span></div>' +
            '  <div id="ekg-tuner-body">' +
            '    <div class="et-row">' +
            '      <div class="et-top"><span>Colour Scheme</span><span id="etv-pal">RING · Neon Rainbow</span></div>' +
            '      <select id="et-pal">' +
            '        <option value="4">RING · Neon Rainbow</option>' +
            '        <option value="1">EKG · Neon Acid</option>' +
            '        <option value="2">High-Voltage · Neon Cyber</option>' +
            '        <option value="3">Burn · Neon Plasma</option>' +
            '        <option value="0">CRT · Neon Sunset</option>' +
            '      </select>' +
            '    </div>' +
            SLIDERS.map(s =>
                '<div class="et-row">' +
                '  <div class="et-top"><span>' + s.label + '</span><span id="etv-' + s.key + '"></span></div>' +
                '  <input id="et-' + s.key + '" type="range" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '">' +
                '</div>'
            ).join('') +
            '  </div>' +
            '  <div id="ekg-tuner-ft">' +
            '    <button type="button" id="et-reset">Reset</button>' +
            '    <button type="button" id="et-copy">Copy JSON</button>' +
            '    <button type="button" id="et-close" class="pri">Done</button>' +
            '  </div>' +
            '</div>';

        modal.addEventListener('click', e => {
            if (e.target === modal) modal.classList.remove('open');
        });
        document.body.appendChild(modal);

        modal.querySelector('#et-pal').addEventListener('change', e => {
            params.colorScheme = Number(e.target.value) | 0;
            const palLbl = modal.querySelector('#etv-pal');
            if (palLbl) palLbl.textContent = PAL_NAMES[params.colorScheme] || 'RING · Rainbow';
            saveParams();
        });
        for (const s of SLIDERS) {
            const inp = modal.querySelector('#et-' + s.key);
            const onSlider = () => {
                const v = Number(inp.value);
                params[s.key] = v;
                const valEl = modal.querySelector('#etv-' + s.key);
                if (valEl) valEl.textContent = s.fmt(v);
                saveParams();
            };
            inp.addEventListener('input', onSlider);
            inp.addEventListener('change', onSlider);
        }
        modal.querySelector('#et-reset').addEventListener('click', () => {
            Object.assign(params, DEFAULT_PARAMS);
            saveParams();
            syncControlsToParams();
        });
        modal.querySelector('#et-copy').addEventListener('click', () => {
            const btn = modal.querySelector('#et-copy');
            const out = JSON.stringify({ vis: 'ekg', ...params }, null, 2);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(out).then(() => {
                    btn.textContent = 'Copied!';
                    setTimeout(() => { btn.textContent = 'Copy JSON'; }, 1200);
                }).catch(() => {});
            }
        });
        modal.querySelector('#et-close').addEventListener('click', () => {
            modal.classList.remove('open');
        });
        syncControlsToParams();
    }

    function setUiVisible(vis) {
        ensureUi();
        if (tuneBtn) tuneBtn.style.display = vis ? 'inline-flex' : 'none';
        if (!vis && modal) modal.classList.remove('open');
    }

    return {
        ready: () => !failed,
        getParams: () => Object.assign({}, params),
        setUiVisible,
        frame,
        reset
    };
})();
