// Radio Map: "What's On?" AI Context Floating Bubble.
// Runs AI context analysis in the background without blocking live scrolling glosses,
// then pops up a sleek, non-blocking message bubble once the context is ready.
// Engine, Gemini API key, and 30s Auto-refresh live in the main Settings panel.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
window.ContextAI = (function () {
    const STORAGE_KEY = 'radiomap.ctx.cfg.v1';
    const BUFFER_MS = 75000;
    const MAX_UTTS = 40;

    const BACKEND_OPTIONS = [
        { value: 'auto', label: 'Auto (Nano → Local → Gemini → Heuristic)' },
        { value: 'nano', label: 'Chrome Built-in AI (Gemini Nano, 0 MB)' },
        { value: 'local', label: 'Local Lite — SmolLM2-135M (~137 MB)' },
        { value: 'local_qwen', label: 'Local Qwen2.5-0.5B (~390 MB, Multilingual)' },
        { value: 'gemini', label: 'Gemini 2.5 Flash-Lite API (BYOK, 0 MB, best)' },
        { value: 'heuristic', label: 'Heuristic only (instant, 0 MB)' }
    ];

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
    let bubble = null;
    let statusPill = null;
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
        if (bubble && bubble.classList.contains('open')) {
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
        onStatus('Running Gemini Nano…');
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
        return { parsed: parseJsonResult(out), engine: 'Gemini Nano' };
    }

    const LOCAL_MODELS = {
        local: {
            modelId: 'onnx-community/SmolLM2-135M-Instruct-ONNX-MHA',
            label: 'SmolLM2-135M',
            dtypeWasm: 'q8',
            dtypeGpu: 'q4f16',
            maxNewTokens: 56,
            compact: true
        },
        local_qwen: {
            modelId: 'onnx-community/Qwen2.5-0.5B-Instruct',
            label: 'Qwen2.5-0.5B',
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
                const msg = (ev && ev.message) ? ev.message : 'Local AI worker crashed (out of memory).';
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
            onStatus('Loading Qwen2.5-0.5B in worker…');
        }
        if (localPending) throw new Error('Local model is already running…');
        const needsWarmup = !localWorker || localWorkerModel !== spec.modelId;
        ensureLocalWorker(spec, onStatus);
        if (needsWarmup) {
            onStatus(`Starting ${spec.label}…`);
            await sendWorkerReq({
                type: 'warmup',
                modelId: spec.modelId,
                label: spec.label,
                preferWebGPU: hasWebGPU,
                dtypeWasm: spec.dtypeWasm,
                dtypeGpu: spec.dtypeGpu
            }, onStatus);
        }
        const fresh = getTranscriptBundle();
        if (!fresh.raw && !fresh.ctx.track) {
            return {
                parsed: {
                    format: inferFormat(fresh.ctx),
                    summary: `${spec.label} is ready. Waiting for live speech on ${fresh.ctx.name || 'this station'} — tap ✦ again in ~10s once words appear.`,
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
        if (!key) throw new Error('Add a Gemini API key in Settings → AI Context, or pick another engine.');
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
        return { parsed: parseJsonResult(text), engine: 'Gemini Flash-Lite' };
    }

    function runHeuristic({ ctx, raw, contentHints }) {
        const format = inferFormat(ctx);
        const hints = Array.isArray(contentHints) ? contentHints : [];
        let summary = '';
        if (raw && hints.length) {
            summary = `${ctx.langLabel || 'Foreign-language'} ${format.toLowerCase()} on ${ctx.name || 'this station'}. Topics coming through: ${hints.slice(0, 7).join(', ')}. Pick an AI engine in Settings for a full briefing.`;
        } else if (raw) {
            summary = `Capturing live ${ctx.langLabel || ''} speech on ${ctx.name || 'this station'} (${raw.length} chars buffered). Pick an AI engine in Settings to interpret the topic.`;
        } else if (ctx.track) {
            summary = `Playing "${ctx.track}" on ${ctx.name || 'this station'}${ctx.country ? ' (' + ctx.country + ')' : ''}.`;
        } else {
            summary = `${format} on ${ctx.name || 'this station'}${ctx.country ? ' (' + ctx.country + ')' : ''}. Turn on glosses to capture speech for topic analysis.`;
        }
        const keywords = hints.length ? hints.slice(0, 5) : (ctx.tags ? ctx.tags.split(/[·,]+/).map(s => s.trim()).filter(Boolean).slice(0, 4) : []);
        return { parsed: { format, summary, keywords }, engine: 'Heuristic' };
    }

    // ---------- Non-blocking Floating Message Bubble UI ----------
    function ensureUi() {
        if (bubble || typeof document === 'undefined' || !document.body) return;

        const style = document.createElement('style');
        style.textContent =
            '@keyframes ctxPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,184,77,.45);color:#ffd285}50%{box-shadow:0 0 0 6px rgba(255,184,77,0);color:#fff}}' +
            '#npctx.busy{animation:ctxPulse 1.3s ease-in-out infinite;border-color:rgba(255,184,77,.65)!important}' +
            '#ctx-pill{position:fixed;top:calc(env(safe-area-inset-top) + 56px);left:50%;transform:translate(-50%,-10px);z-index:39;' +
            'display:flex;align-items:center;gap:8px;max-width:min(360px,calc(100vw - 24px));padding:7px 12px;border-radius:999px;' +
            'background:rgba(13,16,24,.92);border:1px solid rgba(255,184,77,.35);color:#f2d7a4;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);' +
            'font:500 11.5px/1.25 ui-monospace,SFMono-Regular,Menlo,monospace;box-shadow:0 8px 24px rgba(0,0,0,.45);' +
            'opacity:0;pointer-events:none;transition:opacity .18s ease,transform .18s ease;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
            '#ctx-pill.show{opacity:1;transform:translate(-50%,0)}' +
            '#ctx-pill-dot{width:7px;height:7px;border-radius:50%;background:#ffb84d;flex-shrink:0;box-shadow:0 0 8px #ffb84d}' +
            '#ctx-bubble{position:fixed;top:calc(env(safe-area-inset-top) + 56px);left:50%;transform:translate(-50%,-12px);z-index:38;' +
            'width:min(420px,calc(100vw - 20px));background:rgba(13,16,24,.93);border:1px solid rgba(255,255,255,.15);border-radius:16px;' +
            'color:#e8ebf1;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 14px 38px rgba(0,0,0,.58);' +
            'font-family:system-ui,-apple-system,sans-serif;overflow:hidden;opacity:0;pointer-events:none;transition:opacity .2s ease,transform .2s ease}' +
            '#ctx-bubble.open{opacity:1;transform:translate(-50%,0);pointer-events:auto}' +
            '#ctx-b-hd{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 11px 7px;border-bottom:1px solid rgba(255,255,255,.07)}' +
            '#ctx-b-hdl{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden}' +
            '#ctx-fmt{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;background:rgba(57,255,156,.12);border:1px solid rgba(57,255,156,.32);color:#7dffbe;font:600 10px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}' +
            '#ctx-eng{font:600 10px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:#8fa1bf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
            '#ctx-b-acts{display:flex;align-items:center;gap:2px;flex-shrink:0}' +
            '#ctx-b-acts button{background:transparent;border:0;color:#9aa4b8;font-size:14px;cursor:pointer;padding:3px 6px;border-radius:7px;line-height:1}' +
            '#ctx-b-acts button:hover{background:rgba(255,255,255,.09);color:#fff}' +
            '#ctx-b-body{padding:10px 12px;display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow-y:auto}' +
            '#ctx-sum{font-size:14px;line-height:1.45;color:#f3f6fb}' +
            '#ctx-kws{display:flex;flex-wrap:wrap;gap:5px}' +
            '.ctx-kw{font:500 10.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;padding:3px 7px;border-radius:999px;background:rgba(255,184,77,.12);border:1px solid rgba(255,184,77,.28);color:#ffd285}' +
            '#ctx-b-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;font:500 10.5px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;color:#7e8ca6}' +
            '#ctx-raw-btn{background:transparent;border:0;color:#8fa1bf;font:inherit;cursor:pointer;padding:2px 4px;border-radius:5px;text-decoration:underline}' +
            '#ctx-raw{display:none;font:400 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:#99a5bb;background:rgba(7,9,14,.68);border:1px solid rgba(255,255,255,.07);border-radius:8px;padding:7px 9px;max-height:95px;overflow-y:auto;white-space:pre-wrap;word-break:break-word}' +
            '#ctx-raw.show{display:block}';
        document.head.appendChild(style);

        statusPill = document.createElement('div');
        statusPill.id = 'ctx-pill';
        statusPill.innerHTML = '<span id="ctx-pill-dot"></span><span id="ctx-pill-txt">Analysing…</span>';
        document.body.appendChild(statusPill);

        bubble = document.createElement('div');
        bubble.id = 'ctx-bubble';
        bubble.setAttribute('role', 'status');
        bubble.setAttribute('aria-live', 'polite');
        bubble.innerHTML =
            '<div id="ctx-b-hd">' +
            '  <div id="ctx-b-hdl"><span id="ctx-fmt">Live Broadcast</span><span id="ctx-eng">Ready</span></div>' +
            '  <div id="ctx-b-acts">' +
            '    <button type="button" id="ctx-ref" title="Refresh context" aria-label="Refresh">↻</button>' +
            '    <button type="button" id="ctx-close" title="Dismiss" aria-label="Dismiss">✕</button>' +
            '  </div>' +
            '</div>' +
            '<div id="ctx-b-body">' +
            '  <div id="ctx-sum"></div>' +
            '  <div id="ctx-kws"></div>' +
            '  <div id="ctx-b-ft"><span id="ctx-meta"></span><button type="button" id="ctx-raw-btn">Raw buffer</button></div>' +
            '  <div id="ctx-raw"></div>' +
            '</div>';

        bubble.querySelector('#ctx-close').addEventListener('click', close);
        bubble.querySelector('#ctx-ref').addEventListener('click', () => runContext(false));
        bubble.querySelector('#ctx-raw-btn').addEventListener('click', () => {
            const rawEl = bubble.querySelector('#ctx-raw');
            rawEl.classList.toggle('show');
            if (rawEl.classList.contains('show')) updateRawPreview();
        });
        document.body.appendChild(bubble);
    }

    function setBusyUi(on, statusMsg) {
        const btn = typeof document !== 'undefined' ? document.getElementById('npctx') : null;
        if (btn) btn.classList.toggle('busy', !!on);
        if (!statusPill) return;
        if (on && statusMsg) {
            statusPill.querySelector('#ctx-pill-txt').textContent = statusMsg;
            statusPill.classList.add('show');
        } else if (!on) {
            statusPill.classList.remove('show');
        }
    }

    function setStatus(msg) {
        if (!msg) return;
        if (busy) {
            setBusyUi(true, msg);
        } else if (bubble && bubble.classList.contains('open')) {
            bubble.querySelector('#ctx-meta').textContent = msg;
        }
    }

    function updateRawPreview() {
        if (!bubble) return;
        const { raw, glossHints, count } = getTranscriptBundle();
        const el = bubble.querySelector('#ctx-raw');
        el.textContent = raw
            ? `${raw}\n\n${glossHints ? '[hints] ' + glossHints : ''}`
            : `(no speech captured yet — ${count} chunks in last 75s)`;
    }

    function syncAutoTimer() {
        clearInterval(autoTimer);
        autoTimer = null;
        if (cfg.autoRefresh) {
            autoTimer = setInterval(() => {
                if (busy || document.hidden) return;
                if (hooks.isListening && hooks.isListening() && utts.length > 0) {
                    runContext(true);
                }
            }, 30000);
        }
    }

    async function runContext(silent) {
        ensureUi();
        if (busy) return;
        busy = true;
        if (!silent) {
            // Hide old bubble while running a fresh manual request so glossing stays clear
            bubble.classList.remove('open');
            setBusyUi(true, 'Analysing broadcast…');
        } else {
            setBusyUi(true, '');
        }

        const bundle = getTranscriptBundle();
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
            const usedCount = (result && result.bundle) ? result.bundle.count : bundle.count;
            const stName = (result && result.bundle ? result.bundle.ctx.name : bundle.ctx.name) || '';
            bubble.querySelector('#ctx-fmt').textContent = p.format || 'Live Broadcast';
            bubble.querySelector('#ctx-eng').textContent = (stName ? stName + ' · ' : '') + (result.engine || '');
            bubble.querySelector('#ctx-sum').textContent = p.summary || 'No summary returned.';
            bubble.querySelector('#ctx-kws').innerHTML = (p.keywords || [])
                .map(k => `<span class="ctx-kw">${esc(k)}</span>`).join('');
            bubble.querySelector('#ctx-meta').textContent =
                `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${usedCount} speech chunk${usedCount === 1 ? '' : 's'}`;
            updateRawPreview();
            setBusyUi(false);
            bubble.classList.add('open');
        } catch (err) {
            setBusyUi(false);
            bubble.querySelector('#ctx-fmt').textContent = 'AI Context';
            bubble.querySelector('#ctx-eng').textContent = 'Error';
            bubble.querySelector('#ctx-sum').textContent = String(err && err.message ? err.message : err);
            bubble.querySelector('#ctx-kws').innerHTML = '';
            bubble.querySelector('#ctx-meta').textContent = 'Check Settings → AI Context';
            bubble.classList.add('open');
        } finally {
            busy = false;
            setBusyUi(false);
        }
    }

    function open() {
        ensureUi();
        if (hooks.canListen() && !hooks.isListening()) {
            hooks.ensureListening();
        }
        runContext(false);
    }

    function close() {
        if (!bubble) return;
        bubble.classList.remove('open');
    }

    function getConfig() {
        return Object.assign({}, cfg);
    }

    function setConfig(patch) {
        if (!patch || typeof patch !== 'object') return;
        cfg = Object.assign(cfg, patch);
        saveCfg();
        if (cfg.backend !== 'local' && cfg.backend !== 'local_qwen') {
            unloadLocalWorker();
        }
        syncAutoTimer();
    }

    function init(h) {
        if (h && typeof h === 'object') hooks = Object.assign(hooks, h);
        syncAutoTimer();
    }

    return {
        init,
        pushUtt,
        open,
        trigger: open,
        close,
        refresh: () => runContext(false),
        getConfig,
        setConfig,
        BACKEND_OPTIONS
    };
})();
