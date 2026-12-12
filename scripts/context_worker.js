// Radio Map: Dedicated Web Worker for local Transformers.js inference.
// Runs off the main thread with single-threaded WASM (no nested proxy worker)
// to minimize peak RAM and prevent Android Chrome renderer OOM ("Aw, Snap!").
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.

let tf = null;
let pipe = null;
let loadedModelId = '';
let loadedDevice = '';

const post = msg => self.postMessage(msg);

async function ensureModel(modelId, preferWebGPU, dtypeWasm, dtypeGpu) {
    if (pipe && loadedModelId === modelId) return { pipe, device: loadedDevice };
    if (pipe) {
        try { if (typeof pipe.dispose === 'function') await pipe.dispose(); } catch {}
        pipe = null;
        loadedModelId = '';
        loadedDevice = '';
    }
    if (!tf) {
        post({ type: 'status', text: 'Loading Transformers.js runtime in worker…' });
        tf = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1');
        if (tf.env) {
            tf.env.allowLocalModels = false;
            tf.env.useBrowserCache = true;
            if (tf.env.backends && tf.env.backends.onnx && tf.env.backends.onnx.wasm) {
                tf.env.backends.onnx.wasm.numThreads = 1;
                tf.env.backends.onnx.wasm.proxy = false;
            }
        }
    }

    let hasWebGPU = false;
    if (preferWebGPU) {
        try {
            if (typeof navigator !== 'undefined' && navigator.gpu && typeof navigator.gpu.requestAdapter === 'function') {
                const adapter = await navigator.gpu.requestAdapter();
                hasWebGPU = !!adapter;
            }
        } catch {}
    }

    const shortName = modelId.split('/').pop() || modelId;
    const mkOpts = (dev, dtype) => ({
        dtype,
        device: dev,
        progress_callback: p => {
            if (!p) return;
            if (p.status === 'progress' && typeof p.progress === 'number') {
                post({ type: 'status', text: `Downloading ${p.file || shortName}: ${Math.round(p.progress)}%` });
            } else if (p.status === 'ready') {
                post({ type: 'status', text: 'Model ready…' });
            }
        }
    });

    const tryLoad = async (dev, dtype) => {
        post({ type: 'status', text: `Loading ${shortName} (${dev.toUpperCase()} · ${dtype})…` });
        return await tf.pipeline('text-generation', modelId, mkOpts(dev, dtype));
    };

    if (hasWebGPU) {
        try {
            pipe = await tryLoad('webgpu', dtypeGpu || 'q4f16');
            loadedDevice = 'webgpu';
        } catch {
            post({ type: 'status', text: 'WebGPU unavailable in worker, falling back to low-RAM WASM…' });
            pipe = await tryLoad('wasm', dtypeWasm || 'q8');
            loadedDevice = 'wasm';
        }
    } else {
        pipe = await tryLoad('wasm', dtypeWasm || 'q8');
        loadedDevice = 'wasm';
    }
    loadedModelId = modelId;
    return { pipe, device: loadedDevice };
}

self.addEventListener('message', async ev => {
    const msg = ev.data || {};
    const id = msg.id;
    if (msg.type === 'warmup') {
        try {
            const { device } = await ensureModel(msg.modelId, msg.preferWebGPU, msg.dtypeWasm, msg.dtypeGpu);
            post({ type: 'warmed', id, device });
        } catch (err) {
            post({ type: 'error', id, message: String(err && err.message ? err.message : err) });
        }
        return;
    }
    if (msg.type !== 'run') return;
    try {
        const { pipe: p, device } = await ensureModel(msg.modelId, msg.preferWebGPU, msg.dtypeWasm, msg.dtypeGpu);
        post({ type: 'status', text: `Analysing with ${msg.label || msg.modelId} (${device.toUpperCase()})…` });
        const messages = [
            { role: 'system', content: msg.systemPrompt || 'You summarize radio broadcasts in plain English.' },
            { role: 'user', content: msg.prompt }
        ];
        const res = await p(messages, {
            max_new_tokens: msg.maxNewTokens || 64,
            do_sample: false,
            repetition_penalty: 1.25,
            no_repeat_ngram_size: 3
        });
        const gen = res && res[0] && res[0].generated_text;
        const reply = Array.isArray(gen) ? (gen[gen.length - 1]?.content || '') : String(gen || '');
        post({ type: 'result', id, text: reply, engine: `${msg.label || 'Local AI'} (${device.toUpperCase()})` });
    } catch (err) {
        post({ type: 'error', id, message: String(err && err.message ? err.message : err) });
    }
});
