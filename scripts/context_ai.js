// Radio Map: "What's On?" AI Context Modal.
// Explains what a foreign-language radio broadcast is actually talking about
// from a rolling 75s buffer of raw ASR + gloss hints + station metadata + LiveSoundProfiler stats.
// Backends (100% client-side): Chrome Built-in AI (Gemini Nano), Local Qwen2.5-0.5B (WebGPU/WASM),
// optional BYOK Gemini Flash-Lite API, and an instant zero-download Heuristic fallback.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.ContextAI = (function () {
    const STORAGE_KEY = 'radiomap.ctx.cfg.v1';
    const BUFFER_MS = 75000;
    const MAX_UTTS = 40;

    let cfg = { backend: 'auto', geminiKey: '', autoRefresh: false };
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        if (saved && typeof saved === 'object') cfg = Object.assign(cfg, saved);
    } catch {}
    function saveCfg() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch {}
    }

    let hooks = {
        getContext: () => ({}),
        ensureListening: () => false,
        isListening: () => false,
        canListen: () => false
    };

    let activeUuid = '';
    let utts = []; // [{t, text, gloss, lang}]
    let modal = null;
    let busy = false;
    let autoTimer = null;
    let localWorker = null;
    let localWorkerModel = '';
    let localReqId = 0;
    let localPending = null;
    let nanoSession = null;
    const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function pruneUtts() {
        const cut = Date.now() - BUFFER_MS;
        while (utts.length && utts[0].t < cut) utts.shift();
        if (utts.length > MAX_UTTS) utts = utts.slice(-MAX_UTTS);
    }

    function pushUtt(u) {
        if (!u || !u.text) return;
        const uuid = u.uuid || '';
        if (uuid && activeUuid && uuid !== activeUuid) {
            utts = [];
        }
        if (uuid) activeUuid = uuid;
        const text = String(u.text).trim();
        if (!text) return;
        utts.push({
            t: Date.now(),
            text,
            gloss: u.gloss ? String(u.gloss).trim() : '',
            lang: u.lang || ''
        });
        pruneUtts();
        if (modal && modal.classList.contains('open')) {
            updateRawPreview();
        }
    }

    const STOP = new Set([
        'of','from','to','the','a','an','in','on','at','for','with','by','that','which','this','these','those',
        'because','you','your','him','her','his','it','its','itself','oneself','(oneself)','yes','no','and','or',
        'but','is','are','was','were','be','been','have','has','had','do','does','did','not','they','them','their',
        'we','us','our','he','she','my','me','i','as','so','if','all','one','about','into','out','up','there',
        'here','what','who','when','where','how','can','will','would','just','very','more','also','too','well',
        'then','already','now','although','though','while','still','only','even','much','many','some','any',
        'each','every','other','another','such','own','same','able','being','make','take','give','come','go',
        'say','said','see','know','get','like','thing','things','way','part','good','great','new','first','last',
        'to him','to her','to me','to be','to have','to do','to make','to go','to say','to able','to be able',
        'have (aux.)','be (aux.)','moment','forget','remember','thanks','thank','hello','hi','bye','goodbye',
        'speak','talk','look','look!','today','tomorrow','yesterday','word','use','a lot','lot','consist of',
        'certainly','evidently','obviously','after dark','arrive','anyone','whoever','someone','everyone',
        'something','anything','nothing','everything','people','person','time','year','day','night','very',
        'really','actually','basically','literally','okay','fine','please','sorry','welcome','listen',
        'a male given name','a female given name','given name','surname','feel','carry','pass','happen','want','tell'
    ]);

    function inferFormat(ctx) {
        const sp = ctx.speechPct != null ? ctx.speechPct : null;
        const noise = ctx.noisePct != null ? ctx.noisePct : null;
        const tags = (ctx.tags || '').toLowerCase();
        if (sp != null && sp >= 65) {
            return noise != null && noise >= 55 ? 'Call-in / Field Talk' : (tags.includes('news') ? 'News Broadcast' : 'Talk Show');
        }
        if (sp != null && sp <= 30) return 'Music Stream';
        if (tags.includes('news')) return 'News & Talk';
        if (tags.includes('sport')) return 'Sports Broadcast';
        return 'Live Radio';
    }

    function getTranscriptBundle() {
        const ctx = hooks.getContext() || {};
        if (ctx.uuid && activeUuid && ctx.uuid !== activeUuid) {
            utts = [];
            activeUuid = ctx.uuid;
        } else if (ctx.uuid && !activeUuid) {
            activeUuid = ctx.uuid;
        }
        pruneUtts();
        const raw = utts.map(u => u.text).join(' ').trim();
        const allHints = utts.map(u => u.gloss).join(', ').split(/[,;]+/).map(s => s.trim()).filter(s => s.length >= 2);
        const contentHints = [];
        const seen = new Set();
        for (const h of allHints) {
            const clean = h.replace(/\s*\([^)]*\)/g, '').replace(/^to\s+/i, '').replace(/[!?.]+$/g, '').trim();
            const low = clean.toLowerCase();
            if (clean.length < 4 || STOP.has(low) || STOP.has(h.toLowerCase()) || /given name/i.test(low) || seen.has(low)) continue;
            seen.add(low);
            contentHints.push(clean);
            if (contentHints.length >= 24) break;
        }
        const glossHints = contentHints.join(', ');
        return { ctx, raw, glossHints, contentHints, count: utts.length };
    }

    function buildPrompt({ ctx, raw, glossHints }) {
        const meta = [
            ctx.name ? `Station: ${ctx.name}` : '',
            ctx.country ? `Country: ${ctx.country}` : '',
            ctx.langLabel ? `Language: ${ctx.langLabel}` : '',
            ctx.tags ? `Tags: ${ctx.tags}` : '',
            ctx.track ? `Live ICY title: ${ctx.track}` : '',
            ctx.audio ? `Audio telemetry: ${ctx.audio}` : ''
        ].filter(Boolean).join('\n');

        const speech = raw
            ? `Recent speech-to-text (may be noisy/garbled):\n${raw.slice(-900)}`
            : 'Recent speech-to-text: (none captured yet)';
        const hints = glossHints ? `\nEnglish dictionary hints: ${glossHints.slice(0, 400)}` : '';

        return [
            'Explain in plain English what is actually happening or being discussed on this radio station right now. Do not translate word-for-word.',
            'Return ONLY valid JSON with exact keys: {"format":"2-4 words","summary":"1-2 blunt plain-English sentences describing the topic","keywords":["3-5 short English topic tags"]}.',
            '',
            meta,
            speech + hints
        ].join('\n');
    }

    function buildCompactPrompt({ ctx, raw, contentHints }) {
        if (contentHints && contentHints.length) {
            return `Keywords: ${contentHints.slice(0, 14).join(', ')}\nWrite one short factual sentence stating the topic using ONLY these keywords.`;
        }
        if (raw) {
            return `Transcript: ${raw.slice(-260)}\nWrite one short factual sentence in English stating what this is about.`;
        }
        return `Title: ${ctx.track || ctx.name || 'Broadcast'}\nWrite one short sentence describing this title.`;
    }

    function parseJsonResult(text) {
        if (!text) return null;
        const clean = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        const m = clean.match(/\{[\s\S]*\}/);
        if (m) {
            try {
                const j = JSON.parse(m[0]);
                return {
                    format: String(j.format || 'Live Broadcast').slice(0, 48),
                    summary: String(j.summary || '').trim(),
                    keywords: Array.isArray(j.keywords) ? j.keywords.map(k => String(k).trim()).filter(Boolean).slice(0, 6) : []
                };
            } catch {}
        }
        return {
            format: 'Live Broadcast',
            summary: clean.slice(0, 320),
            keywords: []
        };
    }

    // ---------- Backends ----------
    async function hasNano() {
        try {
            if (typeof window.LanguageModel !== 'undefined' && typeof window.LanguageModel.availability === 'function') {
                const a = await window.LanguageModel.availability();
                return a === 'available' || a === 'readily' || a === 'downloadable' || a === 'after-download';
            }
            if (window.ai && window.ai.languageModel && typeof window.ai.languageModel.capabilities === 'function') {
                const c = await window.ai.languageModel.capabilities();
                return c && c.available !== 'no';
            }
        } catch {}
        return false;
    }

    async function runNano(prompt, onStatus) {
        onStatus('Running Chrome Built-in AI (Gemini Nano)…');
        if (!nanoSession) {
            if (typeof window.LanguageModel !== 'undefined' && typeof window.LanguageModel.create === 'function') {
                nanoSession = await window.LanguageModel.create({
                    monitor(m) {
                        m.addEventListener('downloadprogress', e => {
                            if (e && typeof e.loaded === 'number') {
                                onStatus(`Downloading Gemini Nano (${Math.round(e.loaded * 100)}%)…`);
                            }
                        });
                    }
                });
            } else if (window.ai && window.ai.languageModel) {
                nanoSession = await window.ai.languageModel.create();
            } else {
                throw new Error('Chrome Built-in AI (Gemini Nano) is not available in this browser.');
            }
        }
        const out = await nanoSession.prompt(prompt);
        return { parsed: parseJsonResult(out), engine: 'Gemini Nano (on-device)' };
    }

    const LOCAL_MODELS = {
        local: {
            modelId: 'onnx-community/SmolLM2-135M-Instruct-ONNX-MHA',
            label: 'Local SmolLM2-135M',
            dtypeWasm: 'q8',
            dtypeGpu: 'q4f16',
            maxNewTokens: 56,
            compact: true
        },
        local_qwen: {
            modelId: 'onnx-community/Qwen2.5-0.5B-Instruct',
            label: 'Local Qwen2.5-0.5B',
            dtypeWasm: 'q4',
            dtypeGpu: 'q4',
            maxNewTokens: 110,
            compact: false
        }
    };

    function unloadLocalWorker() {
        if (localWorker) {
            try { localWorker.terminate(); } catch {}
            localWorker = null;
            localWorkerModel = '';
        }
        if (localPending) {
            const rej = localPending.reject;
            localPending = null;
            rej(new Error('Local AI worker unloaded.'));
        }
    }

    async function probeWebGPU() {
        try {
            if (typeof navigator !== 'undefined' && navigator.gpu && typeof navigator.gpu.requestAdapter === 'function') {
                return !!(await navigator.gpu.requestAdapter());
            }
        } catch {}
        return false;
    }

    function ensureLocalWorker(spec, onStatus) {
        if (localWorker && localWorkerModel && localWorkerModel !== spec.modelId) {
            unloadLocalWorker();
        }
        if (!localWorker) {
            const v = (typeof window !== 'undefined' && window.RM_V) ? ('?v=' + encodeURIComponent(window.RM_V)) : '';
            localWorker = new Worker('scripts/context_worker.js' + v, { type: 'module' });
            localWorkerModel = spec.modelId;
            localWorker.addEventListener('message', ev => {
                const msg = ev.data || {};
                if (msg.type === 'status') {
                    if (localPending && localPending.onStatus) localPending.onStatus(msg.text);
                } else if ((msg.type === 'result' || msg.type === 'warmed') && localPending && msg.id === localPending.id) {
                    const p = localPending;
                    localPending = null;
                    p.resolve(msg);
                } else if (msg.type === 'error' && localPending && msg.id === localPending.id) {
                    const p = localPending;
                    localPending = null;
                    p.reject(new Error(msg.message || 'Local model error'));
                }
            });
            localWorker.addEventListener('error', ev => {
                const msg = (ev && ev.message) ? ev.message : 'Local AI worker crashed (out of memory). Try Heuristic or Gemini API.';
                unloadLocalWorker();
                if (onStatus) onStatus(msg);
            });
        }
    }

    function sendWorkerReq(payload, onStatus) {
        const id = ++localReqId;
        return new Promise((resolve, reject) => {
            localPending = { id, resolve, reject, onStatus };
            localWorker.postMessage(Object.assign({ id }, payload));
        });
    }

    async function runLocalModel(presetKey, onStatus) {
        const spec = LOCAL_MODELS[presetKey] || LOCAL_MODELS.local;
        const hasWebGPU = await probeWebGPU();
        if (presetKey === 'local_qwen' && isMobile && !hasWebGPU) {
            onStatus('Loading Qwen2.5-0.5B in low-RAM WASM worker (may be slow on mobile)…');
        }
        if (localPending) throw new Error('Local model is already running…');
        const needsWarmup = !localWorker || localWorkerModel !== spec.modelId;
        ensureLocalWorker(spec, onStatus);
        if (needsWarmup) {
            onStatus(`Starting ${spec.label} in background worker…`);
            await sendWorkerReq({
                type: 'warmup',
                modelId: spec.modelId,
                label: spec.label,
                preferWebGPU: hasWebGPU,
                dtypeWasm: spec.dtypeWasm,
                dtypeGpu: spec.dtypeGpu
            }, onStatus);
        }
        // Snapshot the FRESHEST speech buffer AFTER model download/warmup completes!
        const fresh = getTranscriptBundle();
        updateRawPreview();
        if (!fresh.raw && !fresh.ctx.track) {
            return {
                parsed: {
                    format: inferFormat(fresh.ctx),
                    summary: `Model loaded and ready. Waiting for live speech on ${fresh.ctx.name || 'this station'} — tap Refresh in ~10s once words appear in the buffer.`,
                    keywords: fresh.ctx.tags ? fresh.ctx.tags.split(/[·,]+/).map(s => s.trim()).filter(Boolean).slice(0, 4) : []
                },
                engine: `${spec.label} (ready)`,
                bundle: fresh
            };
        }

        const promptText = spec.compact ? buildCompactPrompt(fresh) : buildPrompt(fresh);
        const sysPrompt = spec.compact
            ? 'Write one short factual sentence describing the topic from the given keywords. Do not invent music or unrelated topics.'
            : 'You summarize noisy foreign radio transcripts into strict JSON. Ground strictly in the transcript; never invent topics.';

        const msg = await sendWorkerReq({
            type: 'run',
            modelId: spec.modelId,
            label: spec.label,
            preferWebGPU: hasWebGPU,
            dtypeWasm: spec.dtypeWasm,
            dtypeGpu: spec.dtypeGpu,
            maxNewTokens: spec.maxNewTokens,
            systemPrompt: sysPrompt,
            prompt: promptText
        }, onStatus);

        if (spec.compact) {
            const cleanText = String(msg.text || '')
                .replace(/^["'\s]+|["'\s]+$/g, '')
                .replace(/^(?:summary|topic|answer)\s*:\s*/i, '')
                .trim();
            const kws = fresh.contentHints.length
                ? fresh.contentHints.slice(0, 5)
                : (fresh.ctx.tags ? fresh.ctx.tags.split(/[·,]+/).map(s => s.trim()).filter(Boolean).slice(0, 4) : []);
            return {
                parsed: {
                    format: inferFormat(fresh.ctx),
                    summary: cleanText || runHeuristic(fresh).parsed.summary,
                    keywords: kws
                },
                engine: msg.engine || spec.label,
                bundle: fresh
            };
        }
        return { parsed: parseJsonResult(msg.text), engine: msg.engine || spec.label, bundle: fresh };
    }

    async function runGeminiApi(prompt, onStatus) {
        const key = (cfg.geminiKey || '').trim();
        if (!key) throw new Error('Add a Gemini API key in Backend Settings below, or switch to Local / Heuristic.');
        onStatus('Analysing with Gemini Flash-Lite…');
        const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=' + encodeURIComponent(key);
        const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 160,
                    responseMimeType: 'application/json'
                }
            })
        });
        if (!resp.ok) {
            const txt = await resp.text().catch(() => '');
            throw new Error(`Gemini API ${resp.status}: ${txt.slice(0, 120)}`);
        }
        const data = await resp.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return { parsed: parseJsonResult(text), engine: 'Gemini 2.5 Flash-Lite' };
    }

    function runHeuristic({ ctx, raw, contentHints }) {
        const format = inferFormat(ctx);
        const hints = Array.isArray(contentHints) ? contentHints : [];
        let summary = '';
        if (raw && hints.length) {
            summary = `${ctx.langLabel || 'Foreign-language'} ${format.toLowerCase()} on ${ctx.name || 'this station'}. Live speech is picking up terms around: ${hints.slice(0, 8).join(', ')}. Switch backend to Local Qwen 0.5B, Chrome Nano, or Gemini API for a full plain-English topic briefing.`;
        } else if (raw) {
            summary = `Capturing live ${ctx.langLabel || ''} speech on ${ctx.name || 'this station'} (${raw.length} chars buffered). Select Local Qwen 0.5B, Chrome Nano, or Gemini API to interpret the topic from the raw transcript.`;
        } else if (ctx.track) {
            summary = `Currently playing "${ctx.track}" on ${ctx.name || 'this station'}${ctx.country ? ' (' + ctx.country + ')' : ''}.`;
        } else {
            summary = `${format} on ${ctx.name || 'this station'}${ctx.country ? ' (' + ctx.country + ')' : ''}${ctx.audio ? ' — ' + ctx.audio : ''}. Tap "Start listening" to capture speech for topic analysis.`;
        }
        const keywords = hints.length ? hints.slice(0, 5) : (ctx.tags ? ctx.tags.split(/[·,]+/).map(s => s.trim()).filter(Boolean).slice(0, 4) : []);
        return { parsed: { format, summary, keywords }, engine: 'Heuristic (instant)' };
    }

    // ---------- Modal UI ----------
    function ensureUi() {
        if (modal || typeof document === 'undefined' || !document.body) return;

        const style = document.createElement('style');
        style.textContent =
            '#ctx-modal{position:fixed;inset:0;z-index:40;display:none;align-items:flex-end;justify-content:center;' +
            'background:rgba(4,6,10,.58);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);padding:12px 10px calc(env(safe-area-inset-bottom) + 12px)}' +
            '#ctx-modal.open{display:flex}' +
            '#ctx-card{width:min(460px,100%);max-height:78vh;display:flex;flex-direction:column;background:rgba(13,16,24,.94);' +
            'border:1px solid rgba(255,255,255,.14);border-radius:18px;color:#e8ebf1;box-shadow:0 18px 48px rgba(0,0,0,.6);overflow:hidden;font-family:system-ui,-apple-system,sans-serif}' +
            '#ctx-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 15px;border-bottom:1px solid rgba(255,255,255,.08)}' +
            '#ctx-hd-l{display:flex;align-items:center;gap:8px;min-width:0}' +
            '#ctx-hd b{font-size:14px;letter-spacing:.01em}' +
            '#ctx-eng{font:600 10px/1 ui-monospace,SFMono-Regular,Menlo,monospace;padding:3px 7px;border-radius:999px;background:rgba(255,255,255,.08);color:#9fb0cc;white-space:nowrap}' +
            '#ctx-close{background:transparent;border:0;color:#9aa4b8;font-size:18px;cursor:pointer;padding:2px 6px;border-radius:8px}' +
            '#ctx-close:hover{background:rgba(255,255,255,.08);color:#fff}' +
            '#ctx-body{overflow-y:auto;padding:14px 15px;display:flex;flex-direction:column;gap:12px}' +
            '#ctx-body>*{flex-shrink:0}' +
            '#ctx-fmt-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}' +
            '#ctx-fmt{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(57,255,156,.12);border:1px solid rgba(57,255,156,.32);color:#7dffbe;font:600 11px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase}' +
            '#ctx-st{font-size:11px;color:#8c96ab}' +
            '#ctx-sum{font-size:15px;line-height:1.48;color:#f2f5fa;background:rgba(7,9,14,.72);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:12px 13px;box-shadow:inset 0 1px 4px rgba(0,0,0,.45)}' +
            '#ctx-kws{display:flex;flex-wrap:wrap;gap:6px}' +
            '.ctx-kw{font:500 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;padding:4px 8px;border-radius:999px;background:rgba(255,184,77,.12);border:1px solid rgba(255,184,77,.28);color:#ffd285}' +
            '#ctx-status{font:500 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:#8fa1bf;min-height:14px;word-break:break-word}' +
            '#ctx-listen-bar{display:none;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;background:rgba(255,184,77,.10);border:1px solid rgba(255,184,77,.28);font-size:12px;color:#f5d59c}' +
            '#ctx-listen-bar button{background:#ffb84d;color:#11141b;border:0;border-radius:8px;padding:6px 10px;font:600 11.5px/1 system-ui;cursor:pointer;white-space:nowrap}' +
            '.ctx-det{border-top:1px solid rgba(255,255,255,.08);padding-top:9px}' +
            '.ctx-det summary{cursor:pointer;font-size:12px;color:#8e99ae;user-select:none}' +
            '#ctx-raw{margin-top:7px;font:400 11.5px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;color:#99a5bb;background:rgba(7,9,14,.65);border:1px solid rgba(255,255,255,.06);border-radius:8px;padding:8px 10px;max-height:110px;overflow-y:auto;white-space:pre-wrap;word-break:break-word}' +
            '.ctx-cfg{margin-top:8px;display:flex;flex-direction:column;gap:8px}' +
            '.ctx-cfg label{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:#9aa4b8}' +
            '.ctx-cfg select,.ctx-cfg input{background:#0b0e15;color:#e8ebf1;border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:7px 10px;font-size:12.5px}' +
            '#ctx-ft{display:flex;gap:8px;padding:11px 15px;border-top:1px solid rgba(255,255,255,.08)}' +
            '#ctx-ft button{flex:1;padding:9px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:#181e2a;color:#e8ebf1;font:600 12.5px/1 system-ui;cursor:pointer}' +
            '#ctx-ft button.pri{background:#ffb84d;color:#11141b;border-color:#ffb84d}' +
            '#ctx-ft button.on{border-color:#39ff9c;color:#7dffbe;background:rgba(57,255,156,.12)}' +
            '#ctx-ft button:disabled{opacity:.5;cursor:default}';
        document.head.appendChild(style);

        modal = document.createElement('div');
        modal.id = 'ctx-modal';
        modal.innerHTML =
            '<div id="ctx-card" role="dialog" aria-label="What\'s On AI Context">' +
            '  <div id="ctx-hd">' +
            '    <div id="ctx-hd-l"><b>What\'s On?</b><span id="ctx-eng">Ready</span></div>' +
            '    <button type="button" id="ctx-close" aria-label="Close">✕</button>' +
            '  </div>' +
            '  <div id="ctx-body">' +
            '    <div id="ctx-listen-bar"><span>Speech capture is off — turn it on to read what they\'re saying.</span><button type="button" id="ctx-listen-btn">Start listening</button></div>' +
            '    <div id="ctx-fmt-row"><span id="ctx-fmt">Live Broadcast</span><span id="ctx-st"></span></div>' +
            '    <div id="ctx-sum">Tap Refresh to analyse what this station is talking about.</div>' +
            '    <div id="ctx-kws"></div>' +
            '    <div id="ctx-status"></div>' +
            '    <details class="ctx-det"><summary>Raw 75s speech buffer</summary><div id="ctx-raw">(empty)</div></details>' +
            '    <details class="ctx-det"><summary>AI Backend settings</summary>' +
            '      <div class="ctx-cfg">' +
            '        <label>Engine' +
            '          <select id="ctx-backend">' +
            '            <option value="auto">Auto (Chrome Nano → Local → Gemini → Heuristic)</option>' +
            '            <option value="nano">Chrome Built-in AI (Gemini Nano, 0 MB)</option>' +
            '            <option value="local">Local Lite — SmolLM2-135M (~137 MB, Mobile-safe)</option>' +
            '            <option value="local_qwen">Local Qwen2.5-0.5B (~390 MB, Multilingual)</option>' +
            '            <option value="gemini">Gemini 2.5 Flash-Lite API (BYOK, 0 MB, best)</option>' +
            '            <option value="heuristic">Heuristic only (instant, 0 MB)</option>' +
            '          </select>' +
            '        </label>' +
            '        <label id="ctx-key-wrap">Gemini API Key (saved only in your browser)' +
            '          <input id="ctx-key" type="password" placeholder="AIza..." autocomplete="off" spellcheck="false">' +
            '        </label>' +
            '      </div>' +
            '    </details>' +
            '  </div>' +
            '  <div id="ctx-ft">' +
            '    <button type="button" id="ctx-auto">Auto 30s: Off</button>' +
            '    <button type="button" id="ctx-refresh" class="pri">Refresh</button>' +
            '  </div>' +
            '</div>';

        modal.addEventListener('click', e => { if (e.target === modal) close(); });
        modal.querySelector('#ctx-close').addEventListener('click', close);
        modal.querySelector('#ctx-refresh').addEventListener('click', () => refresh());
        modal.querySelector('#ctx-listen-btn').addEventListener('click', () => {
            hooks.ensureListening();
            syncListenBanner();
            setStatus('Listening for speech… tap Refresh in ~10s once words appear.');
        });

        const autoBtn = modal.querySelector('#ctx-auto');
        const syncAutoBtn = () => {
            autoBtn.textContent = cfg.autoRefresh ? 'Auto 30s: On' : 'Auto 30s: Off';
            autoBtn.classList.toggle('on', !!cfg.autoRefresh);
            clearInterval(autoTimer);
            autoTimer = null;
            if (cfg.autoRefresh && modal.classList.contains('open')) {
                autoTimer = setInterval(() => { if (!busy && modal.classList.contains('open')) refresh(); }, 30000);
            }
        };
        autoBtn.addEventListener('click', () => {
            cfg.autoRefresh = !cfg.autoRefresh;
            saveCfg();
            syncAutoBtn();
        });

        const backSel = modal.querySelector('#ctx-backend');
        const keyInp = modal.querySelector('#ctx-key');
        backSel.value = cfg.backend || 'auto';
        keyInp.value = cfg.geminiKey || '';
        backSel.addEventListener('change', () => {
            cfg.backend = backSel.value;
            saveCfg();
            if (cfg.backend !== 'local' && cfg.backend !== 'local_qwen') {
                unloadLocalWorker();
            }
        });
        keyInp.addEventListener('change', () => {
            cfg.geminiKey = keyInp.value.trim();
            saveCfg();
        });

        modal._syncAutoBtn = syncAutoBtn;
        document.body.appendChild(modal);
    }

    function setStatus(msg) {
        if (!modal) return;
        modal.querySelector('#ctx-status').textContent = msg || '';
    }

    function syncListenBanner() {
        if (!modal) return;
        const bar = modal.querySelector('#ctx-listen-bar');
        const show = hooks.canListen() && !hooks.isListening();
        bar.style.display = show ? 'flex' : 'none';
    }

    function updateRawPreview() {
        if (!modal) return;
        const { raw, glossHints, count } = getTranscriptBundle();
        const el = modal.querySelector('#ctx-raw');
        el.textContent = raw
            ? `${raw}\n\n${glossHints ? '[hints] ' + glossHints : ''}`
            : `(no speech captured yet — ${count} utterances in last 75s)`;
    }

    async function refresh() {
        ensureUi();
        if (busy) return;
        busy = true;
        const refBtn = modal.querySelector('#ctx-refresh');
        refBtn.disabled = true;
        syncListenBanner();
        updateRawPreview();

        const bundle = getTranscriptBundle();
        modal.querySelector('#ctx-st').textContent = bundle.ctx.name || '';
        const prompt = buildPrompt(bundle);

        try {
            let result = null;
            const mode = cfg.backend || 'auto';

            if (mode === 'nano') {
                result = await runNano(prompt, setStatus);
            } else if (mode === 'local' || mode === 'local_qwen') {
                result = await runLocalModel(mode, setStatus);
            } else if (mode === 'gemini') {
                result = await runGeminiApi(prompt, setStatus);
            } else if (mode === 'heuristic') {
                result = runHeuristic(bundle);
            } else {
                // Auto priority: Chrome Built-in AI -> loaded Local Worker -> BYOK Gemini -> Heuristic
                if (await hasNano()) {
                    try { result = await runNano(prompt, setStatus); } catch {}
                }
                if (!result && localWorker) {
                    try { result = await runLocalModel(localWorkerModel === LOCAL_MODELS.local_qwen.modelId ? 'local_qwen' : 'local', setStatus); } catch {}
                }
                if (!result && (cfg.geminiKey || '').trim()) {
                    try { result = await runGeminiApi(prompt, setStatus); } catch (e) { setStatus(e.message); }
                }
                if (!result) {
                    result = runHeuristic(bundle);
                }
            }

            const p = result.parsed || { format: 'Live Broadcast', summary: 'No context available yet.', keywords: [] };
            modal.querySelector('#ctx-eng').textContent = result.engine;
            modal.querySelector('#ctx-fmt').textContent = p.format || 'Live Broadcast';
            modal.querySelector('#ctx-sum').textContent = p.summary || 'No summary returned.';
            modal.querySelector('#ctx-kws').innerHTML = (p.keywords || [])
                .map(k => `<span class="ctx-kw">${esc(k)}</span>`).join('');
            const usedCount = (result && result.bundle) ? result.bundle.count : bundle.count;
            setStatus(`Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · ${usedCount} speech chunks`);
        } catch (err) {
            setStatus(String(err && err.message ? err.message : err));
        } finally {
            busy = false;
            refBtn.disabled = false;
        }
    }

    function open() {
        ensureUi();
        modal.classList.add('open');
        syncListenBanner();
        updateRawPreview();
        modal._syncAutoBtn();
        refresh();
    }

    function close() {
        if (!modal) return;
        modal.classList.remove('open');
        clearInterval(autoTimer);
        autoTimer = null;
    }

    function init(h) {
        if (h && typeof h === 'object') hooks = Object.assign(hooks, h);
    }

    return { init, pushUtt, open, close, refresh };
})();
