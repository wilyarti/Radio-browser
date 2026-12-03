// Radio Map sound-profile AudioWorklet: taps the playing stream (CORS streams only), runs the C core (soundprof WASM)
// off the main thread. BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
class SoundProf extends AudioWorkletProcessor {
    constructor() {
        super();
        this.ex = null;
        this.n = 0;
        this.zero = 0;
        this.secs = 0;
        this.next = 2;
        this.on = false;
        this.ch = 2;
        this.port.onmessage = e => {
            const m = e.data;
            if (m.type === 'module') {
                this.ex = new WebAssembly.Instance(m.module, {}).exports;
                this.cap = this.ex.pcm_frames();
            } else if (m.type === 'start') {
                if (!this.ex) return;
                this.ex.init(sampleRate, 2);
                this.n = 0;
                this.zero = 0;
                this.secs = 0;
                this.next = 2;
                this.on = true;
                this.key = m.key;
            } else if (m.type === 'stop') {
                if (this.on) this.snap('final');
                this.on = false;
                this.dead = true;
            }   // node is discarded after this
        };
    }

    snap(kind) {
        const ex = this.ex;
        if (this.n) {
            ex.push(this.n);
            this.n = 0;
        }
        ex.finish();
        const b = ex.memory.buffer;
        this.port.postMessage({
            type: 'snap',
            kind,
            key: this.key,
            res: new Float32Array(b, ex.result(), 33).slice(),
            vec: new Int8Array(b, ex.vec(), 32).slice()
        });
    }

    process(inputs) {
        if (this.dead) return false;
        if (!this.on || !this.ex) return true;
        const inp = inputs[0];
        if (!inp || !inp.length) return true;
        const L = inp[0], R = inp[1] || inp[0], len = L.length;
        const pcm = new Int16Array(this.ex.memory.buffer, this.ex.pcm(), this.cap * 2);
        let nz = false;
        for (let i = 0; i < len; i++) {
            const l = L[i], r = R[i];
            if (l !== 0 || r !== 0) nz = true;
            pcm[2 * this.n] = l >= 1 ? 32767 : l <= -1 ? -32768 : (l * 32767) | 0;
            pcm[2 * this.n + 1] = r >= 1 ? 32767 : r <= -1 ? -32768 : (r * 32767) | 0;
            if (++this.n === this.cap) {
                this.ex.push(this.n);
                this.n = 0;
            }
        }
        this.secs += len / sampleRate;
        // exact digital zeros for 4 s: a tainted (no-CORS) source or dead air. The main thread decides which.
        if (nz) this.zero = 0; else if ((this.zero += len / sampleRate) >= 4 && this.zero - len / sampleRate < 4) this.port.postMessage({
            type: 'zeros',
            key: this.key
        });
        if (this.secs >= this.next) {
            this.snap('tick');
            this.next = this.secs < 10 ? this.secs + 2 : this.secs + 5;
        }
        return true;
    }
}

registerProcessor('soundprof', SoundProf);
