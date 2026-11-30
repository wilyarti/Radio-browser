// Radio Map: RU gloss (BSD-2). Word-by-word English glosses under the player for Russian speech on the radio.
// Speech recognition: Vosk (Kaldi) small Russian model in WASM (vosk.js, Apache-2.0; runs in its own worker).
// Lemma lookup: gloss.wasm (C, radiomap/gloss) over gloss_ru.bin.gz: the 2000 most frequent lemmas and all their forms,
// English glosses from OpenRussian.org (CC BY-SA 4.0). Unknown (rarer) words are shown plain.
// Only runs while the page is visible, glosses are on, and the station is on the CORS player. While it runs, the audio
// is delayed by DELAY_S so each word is shown when it is heard; hidden / off -> recogniser stopped, audio back to live.
window.RuGloss = function (o) {
  const C = { DELAY_S: 1.8, LAG_END_S: 0.45, WORD_S: 0.3, MAX_WORDS_LINE: 6, MAX_CHARS_LINE: 34, KEEP_S: 30 };
  const KEY = 'radiomap.rugloss';
  let on = localStorage.getItem(KEY) === 'on', state = 'off', msg = '', loading = null, model = null, gl = null, vosk = false;
  let rec = null, node = null, chunks = [], fed = 0, words = [], utt = [], raf = 0, lastKey = '', session = 0;
  const sync = [];   // test hook: display time - heard time (s) per word once its exact time is known
  const el = o.el;
  // ---------- assets (downloaded on first use, content-hash cached by the service worker) ----------
  async function loadAssets(progress) {
    if (!vosk) {
      const b = await o.gunzip(await o.fetchBig('vosk.js.gz', p => progress('speech engine', p)));
      await new Promise((res, rej) => { const s = document.createElement('script'); s.src = URL.createObjectURL(new Blob([b], { type: 'text/javascript' })); s.onload = res; s.onerror = () => rej(new Error('vosk.js')); document.head.appendChild(s); });
      vosk = true;
    }
    if (!gl) {
      const [wasm, tab] = await Promise.all([o.bytes('gloss.wasm'), o.bytes('gloss_ru.bin.gz').then(o.gunzip)]);
      const { instance } = await WebAssembly.instantiate(wasm, {}); const e = instance.exports;
      if (tab.length > e.tab_cap()) throw new Error('gloss table too big');
      new Uint8Array(e.memory.buffer, e.tab(), tab.length).set(tab); if (e.init(tab.length) !== 0) throw new Error('gloss table');
      const te = new TextEncoder(), td = new TextDecoder(), cstr = p => { const m = new Uint8Array(e.memory.buffer); let q = p; while (m[q]) q++; return td.decode(m.subarray(p, q)); };
      gl = { n: e.count(), find(w) { const b = te.encode(w); if (b.length > 250) return null; new Uint8Array(e.memory.buffer, e.word(), b.length).set(b); const id = e.lookup(b.length); return id < 0 ? null : { id, lemma: cstr(e.lemma(id)), gloss: cstr(e.gloss(id)) }; } };
    }
    if (!model) {
      const b = await o.fetchBig('vosk-model-small-ru-0.22.tar.gz', p => progress('Russian model', p));
      const url = URL.createObjectURL(new Blob([b], { type: 'application/gzip' }));
      try { model = await window.Vosk.createModel(url); } finally { URL.revokeObjectURL(url); }
    }
  }
  // ---------- recogniser session ----------
  const ctxTime = s => { let k = chunks.length - 1; while (k > 0 && chunks[k].fed > s) k--; return chunks.length ? chunks[k].t0 + (s - chunks[k].fed) : 0; };
  function mkWord(w, s, e, exact) { const g = gl.find(w); return { w, s, e, exact, g: g ? g.gloss : '', shownAt: 0, id: Math.random() }; }
  function onPartial(text) {
    const p = text.split(/\s+/).filter(Boolean), now = fed;
    for (let k = 0; k < p.length; k++) {
      if (k < utt.length) { if (utt[k].w !== p[k]) { const g = gl.find(p[k]); utt[k].w = p[k]; utt[k].g = g ? g.gloss : ''; } continue; }
      // new word: it ended ~LAG_END_S before it showed up in a partial; spread several new words back from there
      const back = (p.length - 1 - k) * C.WORD_S, e = now - C.LAG_END_S - back, prevE = utt.length ? utt[utt.length - 1].e : (words.length ? words[words.length - 1].e : 0);
      const s = Math.max(prevE, e - C.WORD_S); utt.push(mkWord(p[k], s, Math.max(s + 0.1, e), false));
    }
    if (p.length < utt.length) utt.length = p.length;   // recogniser revised: fewer words
  }
  function onResult(r) {
    const res = r.result || [], out = [];
    for (let k = 0; k < res.length; k++) {
      const x = res[k], w = mkWord(x.word, x.start, x.end, true), old = utt[k];
      if (old && old.shownAt) { w.shownAt = old.shownAt; sync.push(old.shownAt - (ctxTime(x.start) + C.DELAY_S)); }
      out.push(w);
    }
    words.push(...out); utt = []; words.push({ brk: true, s: res.length ? res[res.length - 1].end : fed, e: 0 });
    const cut = fed - C.KEEP_S; while (words.length && words[0].e && words[0].e < cut) words.shift();
  }
  const SIZES = 'about 49 MB once (Russian speech model 46.2 MB, speech engine 2.4 MB, dictionary 0.14 MB)';
  async function start() {
    if (!(model && gl) && localStorage.getItem(KEY + '.dl') !== '1') {   // first use: ask before a big download
      state = 'ask'; msg = `RU gloss downloads ${SIZES}, then works from the cache. <button data-rg="yes">Download</button><button data-rg="no">Not now</button>`; draw(); return; }
    const my = ++session; state = 'loading'; msg = 'RU gloss: loading…'; draw();
    try { await (loading || (loading = loadAssets((what, p) => { msg = `Downloading ${what}… ${p}`; draw(); }).finally(() => { loading = null; }))); }
    catch (e) { o.log('RU gloss: load failed', e); state = 'error'; msg = 'RU gloss could not load (' + (e.message || e) + '). Tap RU to retry.'; draw(); return; }
    localStorage.setItem(KEY + '.dl', '1');
    if (my !== session || !want()) { state = 'off'; return; }
    const g = o.snd.graph(true); if (!g || g.ctx.state !== 'running') { state = 'na'; msg = 'RU gloss: audio engine not running'; draw(); return; }
    try { await g.ctx.audioWorklet.addModule(o.worklet); } catch (e) { state = 'error'; msg = 'RU gloss: capture failed'; draw(); return; }
    if (my !== session || !want()) return;
    rec = new model.KaldiRecognizer(16000); rec.setWords(true);
    rec.on('partialresult', m => { if (my === session) onPartial(m.result.partial || ''); });
    rec.on('result', m => { if (my === session) onResult(m.result); });
    chunks = []; fed = 0; words = []; utt = [];
    node = new AudioWorkletNode(g.ctx, 'rugloss-capture', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: 'explicit' });
    node.port.onmessage = e => { if (my !== session || !rec) return; const m = e.data; chunks.push({ fed, t0: m.t0 }); if (chunks.length > 400) chunks.splice(0, 200); rec.acceptWaveformFloat(m.pcm, 16000); fed += m.pcm.length / 16000; };
    g.src.connect(node); node.connect(g.ctx.destination);
    o.snd.setDelay(C.DELAY_S); state = 'run'; msg = ''; o.log('RU gloss on (audio delayed ' + C.DELAY_S + ' s)'); loop();
  }
  function stop(why) {
    session++; if (raf) cancelAnimationFrame(raf); raf = 0;
    if (node) { const n = node; node = null; try { n.port.postMessage('stop'); } catch {} try { n.disconnect(); } catch {} const g = o.snd.graph(true); if (g) try { g.src.disconnect(n); } catch {} }
    if (rec) { try { rec.remove(); } catch {} rec = null; }
    if (o.snd.delay()) { o.snd.setDelay(0); o.log('RU gloss off (' + why + '), audio live'); }
    if (state === 'run' || state === 'loading') state = 'off';
  }
  // ---------- display ----------
  function loop() { raf = 0; if (state !== 'run' || document.hidden) return; render(); raf = requestAnimationFrame(loop); }
  function render() {
    const g = o.snd.graph(true); if (!g) return;
    const now = g.ctx.currentTime - C.DELAY_S, all = words.concat(utt), shown = [];
    for (const w of all) { if (w.brk) { if (shown.length && !shown[shown.length - 1].brk) shown.push(w); continue; } if (ctxTime(w.s) <= now) { if (!w.shownAt) w.shownAt = g.ctx.currentTime; shown.push(w); } }
    const lines = []; let line = [], len = 0;
    for (const w of shown) {
      if (w.brk) { if (line.length) { lines.push(line); line = []; len = 0; } continue; }
      if (line.length >= C.MAX_WORDS_LINE || (line.length && len + w.w.length + 1 > C.MAX_CHARS_LINE)) { lines.push(line); line = []; len = 0; }
      line.push(w); len += w.w.length + 1;
    }
    if (line.length) lines.push(line);
    const last = lines.slice(-2), cur = shown.filter(w => !w.brk).pop(), curOn = cur && now < ctxTime(cur.e) + 0.25;
    const key = last.map(l => l.map(w => w.w + '|' + w.g).join(' ')).join('/') + (curOn ? cur.id : '');
    if (key === lastKey) return; lastKey = key;
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    el.innerHTML = last.length ? last.map(l => `<div class="gll">${l.map(w => `<span class="gw${w === cur && curOn ? ' cur' : ''}${w.g ? '' : ' unk'}"><b>${esc(w.w)}</b><i>${w.g ? esc(w.g) : '&nbsp;'}</i></span>`).join('')}</div>`).join('')
      : '<div class="glm">RU gloss: listening…</div>';
  }
  function draw() {
    if (state === 'run') { lastKey = ''; render(); return; }
    el.innerHTML = on && msg ? `<div class="glm">${msg}</div>` : ''; o.onState && o.onState();
  }
  // ---------- policy ----------
  let ctxOK = () => false;
  function want() { return on && !document.hidden && ctxOK(); }
  function update() {
    const st = o.station();   // { playing, cors: 'yes' | 'no' | 'unknown', name }
    ctxOK = () => !!st.playing && st.cors === 'yes';
    if (!on || !st.playing) { stop(!on ? 'toggled off' : 'not playing'); msg = ''; draw(); return; }
    if (document.hidden) { stop('hidden'); return; }
    if (st.cors === 'no') { stop('no CORS'); state = 'na'; msg = `RU gloss is not available for this station (${st.name}): its stream does not allow audio analysis.`; draw(); return; }
    if (st.cors === 'unknown') { stop('checking'); msg = 'RU gloss: checking whether this station can be analysed…'; draw(); return; }
    if (state !== 'run' && !loading) start();
  }
  document.addEventListener('visibilitychange', update);
  el.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rg]'); if (!b) return;
    if (b.dataset.rg === 'yes') { localStorage.setItem(KEY + '.dl', '1'); state = 'off'; update(); } else api.toggle(false); });
  const api = {
    C, sync, on: () => on, state: () => state, running: () => state === 'run' && !!rec, update,
    toggle(v) { on = v === undefined ? !on : !!v; localStorage.setItem(KEY, on ? 'on' : 'off'); if (on) o.onEnable && o.onEnable(); update(); o.onState && o.onState(); },
    lookup: w => gl ? gl.find(w) : null, ready: () => !!(model && gl), words: () => words.concat(utt), fed: () => fed,
    terminate() { stop('terminated'); if (model) { try { model.terminate(); } catch {} model = null; } },
  };
  return api;
};
