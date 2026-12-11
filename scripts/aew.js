// AudioWorkletProcessor running core/audio_engine (bin/audio_engine.wasm) off the main thread.
// Tap 1: pure stereo PCM -> AudioContext output (feeds playback, soundprof, and clockvis).
// Tap 3: anti-aliased 32-tap Q15 FIR 16 kHz mono PCM -> 0.25 s Float32Array(4000) batches for rugloss / sherpa-asr.
// Also demuxes ICY StreamTitle metadata inside WASM and reports it back to the main thread.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.

const PCM_CAP = 32768;       // stereo float frames (~0.68 s @ 48 kHz) jitter buffer
const PCM_MASK = PCM_CAP - 1;
const STT_BATCH = 4000;      // 0.25 s @ 16 kHz (matches glw.js / rugloss.js contract)
const PREBUFFER_FRAMES = 4096; // ~85 ms before unmuting initial playback

class AudioEngineProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.e = null;
        this.mem = null;
        this.running = false;
        this.started = false;
        this.buffering = true;
        this.gain = 1.0;

        // Stereo jitter ring (deinterleaved Float32 for fast AudioWorklet copy)
        this.ringL = new Float32Array(PCM_CAP);
        this.ringR = new Float32Array(PCM_CAP);
        this.rHead = 0;
        this.rTail = 0;
        this.rPos = 0.0;     // fractional read offset for linear src_rate -> sampleRate conversion
        this.srcRate = 0;
        this.srcCh = 2;

        // Tap 3 (16 kHz mono) batch accumulator for rugloss / sherpa-asr
        this.sttBuf = new Float32Array(STT_BATCH);
        this.sttPos = 0;
        this.sttE = 0.0;
        this.sttT0 = 0.0;

        // Telemetry & ICY tracking
        this.lastTitleUpdates = 0;
        this.playedFrames = 0;
        this.lastProgressTime = 0;
        this.decodeErrors = 0;
        this.inQueue = [];
        this.inQueueBytes = 0;

        this.port.onmessage = ev => this.onMsg(ev.data);
    }

    onMsg(m) {
        if (!m) return;
        if (m.type === 'module') {
            WebAssembly.instantiate(m.module, {}).then(inst => {
                this.e = inst.exports;
                this.mem = this.e.memory;
                this.port.postMessage({type: 'ready'});
            }).catch(err => {
                this.port.postMessage({type: 'error', msg: String(err)});
            });
            return;
        }
        if (m.type === 'start') {
            this.resetBuffers();
            this.running = true;
            this.started = false;
            this.buffering = true;
            this.decodeErrors = 0;
            this.lastTitleUpdates = 0;
            this.playedFrames = 0;
            this.lastProgressTime = currentTime;
            if (this.e) {
                const rc = this.e.ae_wasm_init(m.metaint | 0);
                if (rc !== 0) {
                    this.running = false;
                    this.port.postMessage({type: 'error', msg: 'ae_wasm_init failed: ' + rc});
                    return;
                }
                const gq = Math.max(0, Math.min(32768, Math.round(this.gain * 32768)));
                this.e.ae_wasm_set_gain(gq, gq);
            }
            return;
        }
        if (m.type === 'chunk') {
            if (!this.running || !m.buf) return;
            const u8 = new Uint8Array(m.buf);
            if (u8.length > 0) {
                // Cap pending queue at ~512 KB to avoid unbounded memory growth on stalled decode
                if (this.inQueueBytes + u8.length <= 524288) {
                    this.inQueue.push(u8);
                    this.inQueueBytes += u8.length;
                }
            }
            return;
        }
        if (m.type === 'volume') {
            this.gain = Math.max(0, Math.min(1, Number(m.v) || 0));
            if (this.e) {
                const gq = Math.round(this.gain * 32768);
                this.e.ae_wasm_set_gain(gq, gq);
            }
            return;
        }
        if (m.type === 'stop') {
            this.running = false;
            this.resetBuffers();
        }
    }

    resetBuffers() {
        this.rHead = 0;
        this.rTail = 0;
        this.rPos = 0.0;
        this.srcRate = 0;
        this.srcCh = 2;
        this.sttPos = 0;
        this.sttE = 0.0;
        this.sttT0 = currentTime;
        this.inQueue.length = 0;
        this.inQueueBytes = 0;
    }

    ringUsed() {
        return (this.rHead - this.rTail) >>> 0;
    }

    feedWasm() {
        if (!this.e || this.inQueue.length === 0) return;
        const inPtr = this.e.ae_wasm_in_ptr();
        const inCap = this.e.ae_wasm_in_cap();
        const memU8 = new Uint8Array(this.mem.buffer);

        while (this.inQueue.length > 0) {
            const head = this.inQueue[0];
            const n = Math.min(head.length, inCap);
            memU8.set(head.subarray(0, n), inPtr);
            const pushed = this.e.ae_wasm_push(n);
            if (pushed === 0) break;
            this.inQueueBytes -= pushed;
            if (pushed === head.length) {
                this.inQueue.shift();
            } else {
                this.inQueue[0] = head.subarray(pushed);
                break;
            }
        }
    }

    pumpDecode() {
        if (!this.e) return;
        const maxSteps = 4;
        const pbPtr = this.e.ae_wasm_pb_ptr();
        const sttPtr = this.e.ae_wasm_stt_ptr();

        for (let s = 0; s < maxSteps; s++) {
            // Stop decoding when our jitter buffer has plenty of headroom
            if (this.ringUsed() > PCM_CAP - 4096) break;
            this.feedWasm();
            const rc = this.e.ae_wasm_step();
            if (rc === 0) break; // AE_STEP_NEED_DATA
            if (rc < 0) {
                this.decodeErrors++;
                if (this.decodeErrors >= 16) {
                    this.running = false;
                    this.port.postMessage({type: 'error', msg: 'decode error ' + rc});
                    return;
                }
                break;
            }
            this.decodeErrors = 0;

            const frames = this.e.ae_wasm_pb_frames();
            const sr = this.e.ae_wasm_sample_rate();
            const ch = this.e.ae_wasm_channels() || 2;
            if (sr > 0) {
                this.srcRate = sr;
                this.srcCh = ch;
            }

            if (frames > 0 && sr > 0) {
                const pcm = new Int16Array(this.mem.buffer, pbPtr, frames * ch);
                const rL = this.ringL, rR = this.ringR;
                let head = this.rHead;
                const scale = 1.0 / 32768.0;
                if (ch === 1) {
                    for (let i = 0; i < frames; i++) {
                        const v = pcm[i] * scale;
                        const idx = head & PCM_MASK;
                        rL[idx] = v;
                        rR[idx] = v;
                        head++;
                    }
                } else {
                    for (let i = 0; i < frames; i++) {
                        const idx = head & PCM_MASK;
                        rL[idx] = pcm[i * 2] * scale;
                        rR[idx] = pcm[i * 2 + 1] * scale;
                        head++;
                    }
                }
                this.rHead = head;
                // Drop oldest frames if producer ever overtakes consumer
                if (this.ringUsed() >= PCM_CAP) {
                    this.rTail = this.rHead - (PCM_CAP - 1);
                }

                if (!this.started) {
                    this.started = true;
                    this.port.postMessage({type: 'playing', rate: sr, ch});
                }
            }

            // Drain Tap 3 (anti-aliased 32-tap Q15 FIR 16 kHz mono PCM) for rugloss / sherpa-asr
            const sttN = this.e.ae_wasm_pull_stt(4096);
            if (sttN > 0) {
                const sttI16 = new Int16Array(this.mem.buffer, sttPtr, sttN);
                const scale = 1.0 / 32768.0;
                for (let i = 0; i < sttN; i++) {
                    if (this.sttPos === 0) this.sttT0 = currentTime;
                    const v = sttI16[i] * scale;
                    this.sttBuf[this.sttPos++] = v;
                    this.sttE += v * v;
                    if (this.sttPos >= STT_BATCH) {
                        const out = this.sttBuf;
                        const rms = Math.sqrt(this.sttE / STT_BATCH);
                        this.port.postMessage({type: 'stt', pcm: out, t0: this.sttT0, rms}, [out.buffer]);
                        this.sttBuf = new Float32Array(STT_BATCH);
                        this.sttPos = 0;
                        this.sttE = 0.0;
                    }
                }
            }

            // Check ICY StreamTitle updates
            const tu = this.e.ae_wasm_title_updates();
            if (tu !== this.lastTitleUpdates) {
                this.lastTitleUpdates = tu;
                const tPtr = this.e.ae_wasm_title_ptr();
                const memU8 = new Uint8Array(this.mem.buffer);
                let end = tPtr;
                while (end < tPtr + 256 && memU8[end] !== 0) end++;
                if (end > tPtr) {
                    // Decode UTF-8 / Latin-1 without TextDecoder (not guaranteed in all AudioWorklet scopes)
                    let title = '';
                    for (let p = tPtr; p < end; p++) title += String.fromCharCode(memU8[p]);
                    try {
                        title = decodeURIComponent(escape(title));
                    } catch {
                    }
                    this.port.postMessage({type: 'meta', title});
                }
            }
        }
    }

    process(_inputs, outputs) {
        const out = outputs[0];
        if (!out || out.length === 0) return true;
        const outL = out[0];
        const outR = out[1] || out[0];
        const n = outL.length;

        if (!this.running || !this.e) {
            outL.fill(0);
            if (outR !== outL) outR.fill(0);
            return true;
        }

        this.pumpDecode();

        const avail = this.ringUsed();
        if (this.buffering) {
            if (avail < PREBUFFER_FRAMES) {
                outL.fill(0);
                if (outR !== outL) outR.fill(0);
                return true;
            }
            this.buffering = false;
        }

        if (avail < 2 || this.srcRate <= 0) {
            outL.fill(0);
            if (outR !== outL) outR.fill(0);
            this.buffering = true;
            return true;
        }

        const ratio = this.srcRate / sampleRate;
        const rL = this.ringL, rR = this.ringR;
        let tail = this.rTail;
        let pos = this.rPos;

        if (Math.abs(ratio - 1.0) < 1e-4) {
            // Fast 1:1 copy when stream rate matches AudioContext.sampleRate
            const count = Math.min(n, avail);
            for (let i = 0; i < count; i++) {
                const idx = (tail + i) & PCM_MASK;
                outL[i] = rL[idx];
                if (outR !== outL) outR[i] = rR[idx];
            }
            for (let i = count; i < n; i++) {
                outL[i] = 0;
                if (outR !== outL) outR[i] = 0;
            }
            this.rTail = tail + count;
            this.rPos = 0.0;
        } else {
            // Linear interpolation for 44.1 kHz <-> 48 kHz etc.
            let produced = 0;
            for (let i = 0; i < n; i++) {
                const ip = Math.floor(pos);
                const curAvail = (this.rHead - (tail + ip)) >>> 0;
                if (curAvail < 2) {
                    outL[i] = 0;
                    if (outR !== outL) outR[i] = 0;
                    continue;
                }
                const frac = pos - ip;
                const i0 = (tail + ip) & PCM_MASK;
                const i1 = (tail + ip + 1) & PCM_MASK;
                outL[i] = rL[i0] + (rL[i1] - rL[i0]) * frac;
                if (outR !== outL) outR[i] = rR[i0] + (rR[i1] - rR[i0]) * frac;
                pos += ratio;
                produced++;
            }
            const adv = Math.floor(pos);
            this.rTail = tail + adv;
            this.rPos = pos - adv;
            if (produced < n) this.buffering = true;
        }

        this.playedFrames += n;
        if (currentTime - this.lastProgressTime >= 0.5) {
            this.lastProgressTime = currentTime;
            this.port.postMessage({
                type: 'progress',
                secs: this.playedFrames / sampleRate
            });
        }
        return true;
    }
}

registerProcessor('audio-engine', AudioEngineProcessor);
