// Radio Map RU gloss capture worklet (BSD-2): mono mix of the CORS player, resampled to 16 kHz for the speech recogniser,
// posted in 0.25 s batches with the AudioContext time of their first sample (so word times map onto the playback clock).
class Capture extends AudioWorkletProcessor {
    constructor() {
        super();
        this.buf = new Float32Array(4000);
        this.n = 0;
        this.pos = 0;
        this.step = sampleRate / 16000;
        this.lp = 0;
        this.prev = 0;
        this.t0 = -1;
        this.dead = false;
        this.a = 1 - Math.exp(-2 * Math.PI * 7000 / sampleRate);   // one-pole lowpass before decimation
        this.port.onmessage = e => {
            if (e.data === 'stop') this.dead = true;
        };
    }

    process(inputs) {
        if (this.dead) return false;
        const inp = inputs[0];
        if (!inp || !inp.length) return true;
        const L = inp[0], R = inp[1] || inp[0], n = L.length;
        for (let i = 0; i < n; i++) {
            const x = 0.5 * (L[i] + R[i]);
            const y = this.lp += this.a * (x - this.lp);
            // output sample k sits at input position k * step: linear interpolation between the previous and this input sample
            while (this.pos <= 1) {
                if (this.n === 0) this.t0 = currentTime + (i - 1 + this.pos) / sampleRate;
                this.buf[this.n++] = this.prev + (y - this.prev) * this.pos;
                this.pos += this.step;
                if (this.n === this.buf.length) {
                    let e = 0;
                    for (let i = 0; i < this.n; i++) e += this.buf[i] * this.buf[i];
                    this.port.postMessage({pcm: this.buf, t0: this.t0, rms: Math.sqrt(e / this.n)}, [this.buf.buffer]);
                    this.buf = new Float32Array(4000);
                    this.n = 0;
                }
            }
            this.pos -= 1;
            this.prev = y;
        }
        return true;
    }
}

registerProcessor('rugloss-capture', Capture);
