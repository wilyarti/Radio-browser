// Radio Map: RU / KO gloss (BSD-2). English glosses under the player for Russian or Korean speech on the radio.
// RU is word-by-word. KO is sentence mode: nothing until an utterance ends (Vosk final, silence, or a 4 s chunk),
// then the Hangul line with per-word glosses is held until the next sentence. Audio is delayed per language so the
// line appears as that sentence is heard (KO 5.0 s, cap 6 s; RU 1.8 s).
// Korean: Vosk small-ko model, gloss_ko.bin.gz (kaikki.org Wiktionary, CC BY-SA; particles / endings stripped in gloss.wasm).
// Speech recognition: Vosk (Kaldi) in WASM (vosk.js, Apache-2.0; runs in its own worker).
// Lemma lookup: gloss.wasm (C, radiomap/gloss) over gloss_ru.bin.gz / gloss_ko.bin.gz.
// Only runs while the page is visible, glosses are on, and the station is on the CORS player. Hidden / off ->
// recogniser stopped, audio back to live. Mode is per-language config, not per station.
window.RuGloss = function (o) {
  const C = { DELAY_S: 1.8, LAG_END_S: 0.45, WORD_S: 0.3, MAX_WORDS_LINE: 6, MAX_CHARS_LINE: 34, KEEP_S: 30, BACKLOG_S: 1.5 };
  const KEY = 'radiomap.rugloss';
  const LANGS = {
    ru: { code: 'RU', name: 'Russian', model: 'vosk-model-small-ru-0.22.tar.gz', dict: 'gloss_ru.bin.gz', mode: 'word', delay: 1.8, lag: 0.45, chars: 34, chunk: 0, dl: KEY + '.dl',
      sizes: 'about 49 MB once (Russian speech model 46.2 MB, speech engine 2.4 MB, dictionary 0.14 MB)' },
    ko: { code: 'KO', name: 'Korean', model: 'vosk-model-small-ko-0.22.tar.gz', dict: 'gloss_ko.bin.gz', mode: 'sent', delay: 5.0, lag: 0.8, chars: 40, chunk: 4.0, dl: KEY + '.dl.ko',
      sizes: 'about 89 MB once (Korean speech model 86.9 MB, speech engine 2.4 MB, dictionary 0.22 MB; the model needs about 250 MB of memory while on)' },
  };
  let on = localStorage.getItem(KEY) === 'on', state = 'off', msg = '', loading = null, model = null, modelLang = '', vosk = false, lang = 'ru', L = LANGS.ru;
  const gls = {}; let gl = null;
  let rec = null, node = null, chunks = [], fed = 0, words = [], utt = [], sents = [], raf = 0, lastKey = '', session = 0;
  let utt0 = 0, forcing = false, lastAsr = 0, dropped = 0, recMs = 0, recAud = 0, skipAud = 0;
  const sync = [];   // display time - heard time (s): per word (RU) or per sentence (KO)
  const el = o.el;
  const diag = (typ, rec) => { if (o.diag) o.diag.push(typ, rec); };
  const stInfo = () => { const s = o.station() || {}; return { uuid: s.uuid || '', codec: s.codec || '', lang, delay: L.delay }; };
  // ---------- assets (IDB + content-hash Cache Storage; fetched only when missing or hash/size mismatch) ----------
  async function loadAssets(progress, lg) {
    const X = LANGS[lg];
    if (!vosk) {
      const t0 = performance.now();
      const b = await o.gunzip(await o.fetchBig('vosk.js.gz', p => progress('speech engine', p)));
      await new Promise((res, rej) => { const s = document.createElement('script'); s.src = URL.createObjectURL(new Blob([b], { type: 'text/javascript' })); s.onload = res; s.onerror = () => rej(new Error('vosk.js')); document.head.appendChild(s); });
      vosk = true; diag('worker', { what: 'vosk.js', ms: Math.round(performance.now() - t0), bytes: b.length, ...stInfo() });
    }
    if (!gls[lg]) {
      const [wasm, tab] = await Promise.all([o.bytes('gloss.wasm'), o.bytes(X.dict).then(o.gunzip)]);
      const { instance } = await WebAssembly.instantiate(wasm, {}); const e = instance.exports;
      if (tab.length > e.tab_cap()) throw new Error('gloss table too big');
      new Uint8Array(e.memory.buffer, e.tab(), tab.length).set(tab); if (e.init(tab.length) !== 0) throw new Error('gloss table');
      const te = new TextEncoder(), td = new TextDecoder(), cstr = p => { const m = new Uint8Array(e.memory.buffer); let q = p; while (m[q]) q++; return td.decode(m.subarray(p, q)); };
      gls[lg] = { n: e.count(), find(w) { const b = te.encode(w); if (b.length > 250) return null; new Uint8Array(e.memory.buffer, e.word(), b.length).set(b); const id = e.lookup(b.length); return id < 0 ? null : { id, lemma: cstr(e.lemma(id)), gloss: cstr(e.gloss(id)) }; } };
    }
    if (!model || modelLang !== lg) {   // one model in memory at a time
      if (model) { try { model.terminate(); } catch {} model = null; modelLang = ''; }
      const b = await o.fetchBig(X.model, p => progress(X.name + ' model', p));
      const t0 = performance.now();
      const url = URL.createObjectURL(new Blob([b], { type: 'application/gzip' }));
      try { model = await window.Vosk.createModel(url); modelLang = lg; } finally { URL.revokeObjectURL(url); }
      diag('unpack', { lang: lg, ms: Math.round(performance.now() - t0), bytes: b.length, ...stInfo() });
    }
  }
  // ---------- recogniser session ----------
  const ctxTime = s => { let k = chunks.length - 1; while (k > 0 && chunks[k].fed > s) k--; return chunks.length ? chunks[k].t0 + (s - chunks[k].fed) : 0; };
  function mkWord(w, s, e, exact) { const g = gl.find(w); return { w, s, e, exact, g: g ? g.gloss : '', shownAt: 0, id: Math.random() }; }
  function onPartial(text) {
    lastAsr = fed;
    if (L.mode === 'sent') { if (text && !utt0) utt0 = Math.max(0, fed - 0.25); return; }
    const p = text.split(/\s+/).filter(Boolean), now = fed;
    for (let k = 0; k < p.length; k++) {
      if (k < utt.length) { if (utt[k].w !== p[k]) { const g = gl.find(p[k]); utt[k].w = p[k]; utt[k].g = g ? g.gloss : ''; } continue; }
      const back = (p.length - 1 - k) * C.WORD_S, e = now - L.lag - back, prevE = utt.length ? utt[utt.length - 1].e : (words.length ? words[words.length - 1].e : 0);
      const s = Math.max(prevE, e - C.WORD_S); utt.push(mkWord(p[k], s, Math.max(s + 0.1, e), false));
    }
    if (p.length < utt.length) utt.length = p.length;
  }
  function onResult(r) {
    const res = r.result || [], tWall = performance.now();
    lastAsr = fed; forcing = false;
    const out = [];
    for (let k = 0; k < res.length; k++) {
      const x = res[k], w = mkWord(x.word, x.start, x.end, true), old = utt[k];
      if (old && old.shownAt) { w.shownAt = old.shownAt; sync.push(old.shownAt - (ctxTime(x.start) + L.delay)); }
      out.push(w);
    }
    if (L.mode === 'sent') {
      if (out.length) {
        const s0 = out[0].s, e0 = out[out.length - 1].e, dur = Math.max(0.01, e0 - s0);
        const sent = { words: out, s: s0, e: e0, shownAt: 0, id: Math.random() };
        sents.push(sent);
        const cut = fed - C.KEEP_S; while (sents.length && sents[0].e < cut) sents.shift();
        diag('utt', { n: out.length, s: +s0.toFixed(2), e: +e0.toFixed(2), dur: +dur.toFixed(2), text: out.map(w => w.w).join(' '), glossed: out.filter(w => w.g).length, ...stInfo() });
      }
      words = []; utt = []; utt0 = 0; return;
    }
    words.push(...out); utt = []; words.push({ brk: true, s: res.length ? res[res.length - 1].end : fed, e: 0 });
    const cut = fed - C.KEEP_S; while (words.length && words[0].e && words[0].e < cut) words.shift();
  }
  async function start(lg) {
    lang = lg; L = LANGS[lg];
    if (!(model && modelLang === lg && gls[lg]) && localStorage.getItem(L.dl) !== '1') {
      state = 'ask'; msg = `${L.code} gloss downloads ${L.sizes}, then works from the cache. <button data-rg="yes">Download</button><button data-rg="no">Not now</button>`; draw(); return; }
    const my = ++session; state = 'loading'; msg = L.code + ' gloss: loading…'; draw();
    try { await (loading || (loading = loadAssets((what, p) => { msg = `${/cached/.test(p) ? 'Loading' : 'Downloading'} ${what}… ${p}`; draw(); }, lg).finally(() => { loading = null; }))); }
    catch (e) { o.log(L.code + ' gloss: load failed', e); diag('err', { msg: 'load failed: ' + (e.message || e), stack: e.stack || '', ...stInfo() }); state = 'error'; msg = L.code + ' gloss could not load (' + (e.message || e) + '). Tap ' + L.code + ' to retry.'; draw(); return; }
    if (gls[lg] && modelLang === lg) localStorage.setItem(LANGS[lg].dl, '1');
    if (my !== session || !want() || lang !== lg || modelLang !== lg) { state = 'off'; setTimeout(update); return; }
    gl = gls[lg];
    const g = o.snd.graph(true); if (!g || g.ctx.state !== 'running') { state = 'na'; msg = L.code + ' gloss: audio engine not running'; draw(); return; }
    try { await g.ctx.audioWorklet.addModule(o.worklet); } catch (e) { state = 'error'; msg = L.code + ' gloss: capture failed'; draw(); return; }
    if (my !== session || !want()) return;
    rec = new model.KaldiRecognizer(16000); rec.setWords(true);
    rec.on('partialresult', m => { if (my === session) onPartial(m.result.partial || ''); });
    rec.on('result', m => { if (my === session) onResult(m.result); });
    chunks = []; fed = 0; words = []; utt = []; sents = []; utt0 = 0; forcing = false; lastAsr = 0; dropped = 0; recMs = 0; recAud = 0; skipAud = 0;
    node = new AudioWorkletNode(g.ctx, 'rugloss-capture', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: 'explicit' });
    node.port.onmessage = e => {
      if (my !== session || !rec) return;
      const m = e.data, sec = m.pcm.length / 16000;
      chunks.push({ fed, t0: m.t0 }); if (chunks.length > 400) chunks.splice(0, 200);
      const backlog = fed - lastAsr, sp = o.snd.lastSpeech ? o.snd.lastSpeech() : null;
      const music = sp != null && sp < 0.2 && (m.rms || 0) > 0.02;
      const overloaded = backlog > C.BACKLOG_S && lastAsr > 0;
      if (music || overloaded) {
        dropped++; skipAud += sec; fed += sec;
        if (overloaded && L.mode === 'sent' && !forcing && utt0 && fed - utt0 >= 1) { forcing = true; try { rec.retrieveFinalResult(); } catch {} }
      } else {
        const t0 = performance.now();
        try { rec.acceptWaveformFloat(m.pcm, 16000); } catch (err) { diag('err', { msg: 'acceptWaveform: ' + (err.message || err), stack: err.stack || '' }); }
        recMs += performance.now() - t0; recAud += sec; fed += sec;
        if (L.mode === 'sent' && L.chunk && utt0 && !forcing && fed - utt0 >= L.chunk) { forcing = true; try { rec.retrieveFinalResult(); } catch {} }
      }
      if (recAud >= 2) {   // RTF of the post-to-worker call (tiny) plus backlog; logged every ~2 s of fed speech
        diag('rtf', { rtf: recAud ? recMs / 1000 / recAud : 0, postMs: +recMs.toFixed(1), aud: +recAud.toFixed(2), backlog: +Math.max(0, fed - lastAsr).toFixed(2), dropped, skip: +skipAud.toFixed(2), speech: sp, ...stInfo() });
        recMs = 0; recAud = 0;
      }
    };
    g.src.connect(node); node.connect(g.ctx.destination);
    o.snd.setDelay(L.delay); state = 'run'; msg = ''; o.log(L.code + ' gloss on (audio delayed ' + L.delay + ' s, ' + L.mode + ')');
    diag('start', { mode: L.mode, delay: L.delay, chunk: L.chunk || 0, ...stInfo() });
    loop();
  }
  function stop(why) {
    session++; if (raf) cancelAnimationFrame(raf); raf = 0;
    if (node) { const n = node; node = null; try { n.port.postMessage('stop'); } catch {} try { n.disconnect(); } catch {} const g = o.snd.graph(true); if (g) try { g.src.disconnect(n); } catch {} }
    if (rec) { try { rec.remove(); } catch {} rec = null; }
    if (o.snd.delay()) { o.snd.setDelay(0); o.log(L.code + ' gloss off (' + why + '), audio live'); }
    if (state === 'run') diag('stop', { why, fed: +fed.toFixed(2), dropped, ...stInfo() });
    if (state === 'run' || state === 'loading') state = 'off';
  }
  // ---------- display ----------
  function loop() { raf = 0; if (state !== 'run' || document.hidden) return; render(); raf = requestAnimationFrame(loop); }
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderSent(g) {
    const now = g.ctx.currentTime - L.delay;
    let cur = null;
    for (const s of sents) { if (ctxTime(s.s) <= now) cur = s; }
    if (cur && !cur.shownAt) { cur.shownAt = g.ctx.currentTime; sync.push(cur.shownAt - (ctxTime(cur.s) + L.delay)); }
    const key = cur ? cur.id : '';
    if (key === lastKey) return; lastKey = key;
    if (!cur) { el.innerHTML = `<div class="glm">${L.code} gloss: listening…</div>`; return; }
    el.innerHTML = `<div class="gll sent">${cur.words.map(w => `<span class="gw${w.g ? '' : ' unk'}"><b>${esc(w.w)}</b><i>${w.g ? esc(w.g) : '&nbsp;'}</i></span>`).join('')}</div>`;
  }
  function render() {
    const g = o.snd.graph(true); if (!g) return;
    if (L.mode === 'sent') return renderSent(g);
    const now = g.ctx.currentTime - L.delay, all = words.concat(utt), shown = [];
    for (const w of all) { if (w.brk) { if (shown.length && !shown[shown.length - 1].brk) shown.push(w); continue; } if (ctxTime(w.s) <= now) { if (!w.shownAt) w.shownAt = g.ctx.currentTime; shown.push(w); } }
    const lines = []; let line = [], len = 0;
    for (const w of shown) {
      if (w.brk) { if (line.length) { lines.push(line); line = []; len = 0; } continue; }
      if (line.length >= C.MAX_WORDS_LINE || (line.length && len + w.w.length + 1 > L.chars)) { lines.push(line); line = []; len = 0; }
      line.push(w); len += w.w.length + 1;
    }
    if (line.length) lines.push(line);
    const last = lines.slice(-2), cur = shown.filter(w => !w.brk).pop(), curOn = cur && now < ctxTime(cur.e) + 0.25;
    const key = last.map(l => l.map(w => w.w + '|' + w.g).join(' ')).join('/') + (curOn ? cur.id : '');
    if (key === lastKey) return; lastKey = key;
    el.innerHTML = last.length ? last.map(l => `<div class="gll">${l.map(w => `<span class="gw${w === cur && curOn ? ' cur' : ''}${w.g ? '' : ' unk'}"><b>${esc(w.w)}</b><i>${w.g ? esc(w.g) : '&nbsp;'}</i></span>`).join('')}</div>`).join('')
      : `<div class="glm">${L.code} gloss: listening…</div>`;
  }
  function draw() {
    if (state === 'run') { lastKey = ''; render(); return; }
    el.innerHTML = on && msg ? `<div class="glm">${msg}</div>` : ''; o.onState && o.onState();
  }
  // ---------- policy ----------
  let ctxOK = () => false;
  function want() { return on && !document.hidden && ctxOK(); }
  function update() {
    const st = o.station();
    const lg = LANGS[st.lang] ? st.lang : 'ru';
    if (lg !== lang && (state === 'run' || state === 'ask' || state === 'error' || state === 'loading')) { stop('language'); state = 'off'; }
    lang = lg; L = LANGS[lg];
    ctxOK = () => !!st.playing && st.cors === 'yes';
    if (!on || !st.playing) { stop(!on ? 'toggled off' : 'not playing'); msg = ''; draw(); return; }
    if (document.hidden) { stop('hidden'); return; }
    if (st.cors === 'no') { stop('no CORS'); state = 'na'; msg = `${L.code} gloss is not available for this station (${st.name}): its stream does not allow audio analysis.`; draw(); return; }
    if (st.cors === 'unknown') { stop('checking'); msg = L.code + ' gloss: checking whether this station can be analysed…'; draw(); return; }
    if (state !== 'run' && !loading) start(lg);
  }
  document.addEventListener('visibilitychange', update);
  el.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rg]'); if (!b) return;
    if (b.dataset.rg === 'yes') { localStorage.setItem(L.dl, '1'); if (o.persist) o.persist('gloss model'); state = 'off'; update(); } else api.toggle(false); });
  const api = {
    C, sync, LANGS, on: () => on, state: () => state, running: () => state === 'run' && !!rec, update,
    toggle(v) { on = v === undefined ? !on : !!v; localStorage.setItem(KEY, on ? 'on' : 'off'); if (on) o.onEnable && o.onEnable(); update(); o.onState && o.onState(); },
    lookup: (w, lg) => { const g = gls[lg || lang]; return g ? g.find(w) : null; }, ready: () => !!(model && gl), lang: () => lang,
    code: lg => (LANGS[lg] || LANGS[lang]).code, mode: () => L.mode, delay: () => (state === 'run' ? L.delay : 0),
    words: () => L.mode === 'sent' ? sents.flatMap(s => s.words) : words.concat(utt), sents: () => sents, fed: () => fed, dropped: () => dropped,
    terminate() { stop('terminated'); if (model) { try { model.terminate(); } catch {} model = null; } },
  };
  return api;
};
