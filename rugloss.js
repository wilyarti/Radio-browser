// Radio Map: RU / KO / ZH gloss (BSD-2). English glosses under the player for Russian, Korean or Mandarin speech.
// RU is word-by-word. KO and ZH are sentence mode: nothing until an utterance ends (final / silence / 4 s chunk),
// then the line with per-word glosses is held until the next sentence. Audio is delayed per language so the
// line appears as that sentence is heard (KO/ZH 5.0 s, cap 6 s; RU 1.8 s).
// Korean: sherpa-onnx 72M Zipformer, gloss_ko.bin.gz (kaikki.org Wiktionary, CC BY-SA; endings stripped in gloss.wasm).
// Chinese: sherpa-onnx multi-zh-hans int8 Zipformer, gloss_zh.bin.gz (CC-CEDICT, CC BY-SA; max-match + pinyin).
// Speech recognition: Vosk (Kaldi) WASM for Russian; sherpa-onnx WASM SIMD for Korean and Chinese.
// Lemma lookup: gloss.wasm over gloss_{ru,ko,zh}.bin.gz. Top ~2k words render bright; rarer lemmas are dimmer.
// Only runs while the page is visible, glosses are on, and the station is on the CORS player. Hidden / off ->
// recogniser stopped, audio back to live. Mode is per-language config, not per station.
window.RuGloss = function (o) {
  const C = { DELAY_S: 1.8, LAG_END_S: 0.45, WORD_S: 0.3, MAX_WORDS_LINE: 6, MAX_CHARS_LINE: 34, KEEP_S: 30, BACKLOG_S: 1.5 };
  const KEY = 'radiomap.rugloss';
  const LANGS = {
    ru: { code: 'RU', name: 'Russian', engine: 'vosk', model: 'vosk-model-small-ru-0.22.tar.gz', dict: 'gloss_ru.bin.gz', mode: 'word', delay: 1.8, lag: 0.45, chars: 34, chunk: 0, dl: KEY + '.dl',
      sizes: 'about 52 MB once (Russian speech model 46.2 MB, speech engine 2.4 MB, dictionary 3.3 MB)' },
    ko: { code: 'KO', name: 'Korean', engine: 'sherpa', model: 'sherpa-ko-72m-c64.tar.gz', wasm: 'sherpa-onnx-wasm-combined.wasm.gz', dict: 'gloss_ko.bin.gz', mode: 'sent', delay: 5.0, lag: 0.8, chars: 40, chunk: 4.0, dl: KEY + '.dl.ko', modelType: 'zipformer2',
      sizes: 'about 64 MB once (Korean speech model 58.5 MB, sherpa-onnx WASM 4.3 MB, dictionary 1.6 MB; about 190 MB of memory while on)' },
    zh: { code: 'ZH', name: 'Chinese', engine: 'sherpa', model: 'sherpa-zh-multi-int8.tar.gz', wasm: 'sherpa-onnx-wasm-combined.wasm.gz', dict: 'gloss_zh.bin.gz', mode: 'sent', delay: 5.0, lag: 0.8, chars: 40, chunk: 4.0, dl: KEY + '.dl.zh', modelType: 'zipformer2', seg: 'maxmatch',
      sizes: 'about 65 MB once (Chinese speech model 59.2 MB, sherpa-onnx WASM 4.3 MB, dictionary 1.7 MB; about 190 MB of memory while on)' },
  };
  let on = localStorage.getItem(KEY) === 'on', state = 'off', msg = '', loading = null, model = null, modelLang = '', vosk = false, lang = 'ru', L = LANGS.ru;
  const gls = {}; let gl = null;
  let rec = null, node = null, chunks = [], fed = 0, words = [], utt = [], sents = [], raf = 0, lastKey = '', session = 0;
  let sherpaMod = null, sherpaRec = null, sherpaStream = null, sherpaReady = false, sherpaLang = '', glWasm = null, dictLang = '';
  let utt0 = 0, forcing = false, lastAsr = 0, dropped = 0, recMs = 0, recAud = 0, skipAud = 0;
  let txLines = [], txMeta = { station: '', lang: '', t0: 0 }, txLast = null, txOffered = [];
  const sync = [];   // display time - heard time (s): per word (RU) or per sentence (KO)
  const el = o.el;
  const diag = (typ, rec) => { if (o.diag) o.diag.push(typ, rec); };
  const stInfo = () => { const s = o.station() || {}; return { uuid: s.uuid || '', codec: s.codec || '', lang, delay: L.delay }; };
  // Transcript: final utterances only (no glosses), auto-downloaded when the user taps the gloss button off.
  const txSlug = s => String(s || 'station').normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'station';
  const txWhen = (d = new Date()) => {
    const p = n => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
    const clock = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    let tz = '';
    try { tz = (new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(d).find(x => x.type === 'timeZoneName') || {}).value || ''; } catch {}
    return { stamp, clock: tz ? clock + ' ' + tz : clock };
  };
  function txPush(text, info) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return;
    if (!txLines.length) txMeta.t0 = Date.now();
    const st = o.station() || {};
    if (info && info.station) txMeta.station = info.station;
    else if (st.name) txMeta.station = st.name;
    if (info && info.lang) txMeta.lang = info.lang;
    else if (state === 'run' && L.code) txMeta.lang = L.code;
    else if (!txMeta.lang) txMeta.lang = L.code || 'RU';
    txLines.push(s);
  }
  function txFormat(d) {
    const lang = (txMeta.lang || L.code || 'RU').toUpperCase();
    const station = txMeta.station || (o.station() || {}).name || 'station';
    const w = txWhen(d);
    const filename = `${txSlug(station)}-${lang.toLowerCase()}-${w.stamp}.txt`;
    const header = `${station} · ${lang} · ${w.clock}`;
    const text = header + '\n\n' + txLines.join('\n') + (txLines.length ? '\n' : '');
    return { filename, text, header, lines: txLines.slice(), station, lang, t: (d || new Date()).toISOString() };
  }
  function txClear() { txLines = []; txMeta = { station: '', lang: '', t0: 0 }; }
  const txOpen = () => new Promise((res, rej) => {
    const r = indexedDB.open('radiomap-transcript', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  async function txSave(rec) {
    try {
      const db = await txOpen();
      await new Promise((res, rej) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('aborted'));
        tx.objectStore('kv').put(rec, 'last');
      });
    } catch (e) { console.warn('radiomap: transcript store failed', e); }
  }
  async function txLoad() {
    try {
      const db = await txOpen();
      return await new Promise((res, rej) => {
        const q = db.transaction('kv', 'readonly').objectStore('kv').get('last');
        q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error);
      });
    } catch { return null; }
  }
  txLoad().then(r => { if (r && !txLast) txLast = r; }).catch(() => {});
  function txDownload(filename, text, mode) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const rec = { filename, text, url, mode: mode || 'download', at: Date.now() };
    txOffered.push(rec);
    const openUrl = () => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
    const shareOrOpen = () => {
      try {
        const file = new File([blob], filename, { type: 'text/plain' });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          return Promise.resolve(navigator.share({ files: [file], title: filename })).catch(openUrl).finally(() => setTimeout(() => URL.revokeObjectURL(url), 4000));
        }
      } catch {}
      openUrl();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return false;
    };
    const useFallback = mode === 'fallback' || !('download' in document.createElement('a'));
    if (useFallback) return shareOrOpen();
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  }
  function txFinish() {
    if (!txLines.length) return null;
    const rec = txFormat();
    txLast = rec;
    txDownload(rec.filename, rec.text);
    txSave(rec);
    txClear();
    return rec;
  }
  async function txDownloadLast(mode) {
    if (!txLast) txLast = await txLoad();
    if (!txLast || !txLast.text) return false;
    return txDownload(txLast.filename, txLast.text, mode);
  }

  // ---------- assets (IDB + content-hash Cache Storage; fetched only when missing or hash/size mismatch) ----------
  async function loadAssets(progress, lg) {
    const X = LANGS[lg];
    if (X.engine !== 'sherpa' && !vosk) {
      const t0 = performance.now();
      const b = await o.gunzip(await o.fetchBig('vosk.js.gz', p => progress('speech engine', p)));
      await new Promise((res, rej) => { const s = document.createElement('script'); s.src = URL.createObjectURL(new Blob([b], { type: 'text/javascript' })); s.onload = res; s.onerror = () => rej(new Error('vosk.js')); document.head.appendChild(s); });
      vosk = true; diag('worker', { what: 'vosk.js', ms: Math.round(performance.now() - t0), bytes: b.length, ...stInfo() });
    }
    if (dictLang !== lg || !gls[lg]) {
      const tab = await o.gunzip(await o.fetchBig(X.dict, p => progress('dictionary', p)));
      if (!glWasm) {
        const wasm = await o.bytes('gloss.wasm');
        const { instance } = await WebAssembly.instantiate(wasm, {});
        glWasm = instance.exports;
      }
      const e = glWasm;
      if (tab.length > e.tab_cap()) throw new Error('gloss table too big');
      new Uint8Array(e.memory.buffer, e.tab(), tab.length).set(tab); if (e.init(tab.length) !== 0) throw new Error('gloss table');
      const te = new TextEncoder(), td = new TextDecoder(), cstr = p => { const m = new Uint8Array(e.memory.buffer); let q = p; while (m[q]) q++; return td.decode(m.subarray(p, q)); };
      for (const k of Object.keys(gls)) delete gls[k];
      gls[lg] = { n: e.count(), maxw: 12, find(w) { const b = te.encode(w); if (b.length > 250) return null; new Uint8Array(e.memory.buffer, e.word(), b.length).set(b); const id = e.lookup(b.length); return id < 0 ? null : { id, lemma: cstr(e.lemma(id)), gloss: cstr(e.gloss(id)), pinyin: e.pinyin ? cstr(e.pinyin(id)) : '' }; } };
      dictLang = lg;
    }
    if (X.engine === 'sherpa') {
      await loadSherpa(progress, lg); modelLang = lg;
    } else if (!model || modelLang !== lg) {   // one Vosk model in memory at a time
      if (model) { try { model.terminate(); } catch {} model = null; modelLang = ''; }
      const b = await o.fetchBig(X.model, p => progress(X.name + ' model', p));
      const t0 = performance.now();
      const url = URL.createObjectURL(new Blob([b], { type: 'application/gzip' }));
      try { model = await window.Vosk.createModel(url); modelLang = lg; } finally { URL.revokeObjectURL(url); }
      diag('unpack', { lang: lg, ms: Math.round(performance.now() - t0), bytes: b.length, ...stInfo() });
    }
  }

  const assetUrl = n => n + '?v=' + ((window.RM_H && RM_H[n]) || window.RM_V || 'dev');
  function untar(u8) {
    const dec = new TextDecoder(), files = {};
    let o = 0, longName = '';
    while (o + 512 <= u8.length) {
      if (u8[o] === 0) break;
      const type = String.fromCharCode(u8[o + 156] || 0);
      const size = parseInt(dec.decode(u8.subarray(o + 124, o + 136)).replace(/\0.*$/, '').trim() || '0', 8) || 0;
      const data = u8.subarray(o + 512, o + 512 + size);
      if (type === 'L') { longName = dec.decode(data).replace(/\0.*$/, ''); o += 512 + ((size + 511) & ~511); continue; }
      if (type === 'K' || type === 'x' || type === 'g') { o += 512 + ((size + 511) & ~511); continue; }
      const name = longName || dec.decode(u8.subarray(o, o + 100)).replace(/\0.*$/, ''); longName = '';
      if (name && !name.endsWith('/') && type !== '5') files[name.replace(/^.*\//, '')] = data.slice();
      o += 512 + ((size + 511) & ~511);
    }
    return files;
  }
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
  }
  function sherpaPick(files, re, preferInt8) {
    const hits = Object.keys(files).filter(n => re.test(n));
    if (!hits.length) return null;
    if (preferInt8) return hits.find(n => /\.int8\.onnx$/.test(n)) || hits[0];
    return hits.find(n => !/\.int8\.onnx$/.test(n)) || hits[0];
  }
  async function loadSherpa(progress, lg) {
    const X = LANGS[lg];
    if (!sherpaReady) {
      const t0 = performance.now();
      const wasm = await o.gunzip(await o.fetchBig(X.wasm, p => progress('speech engine', p)));
      await new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('sherpa wasm timeout')), 60000);
        window.Module = { wasmBinary: wasm, onRuntimeInitialized: () => { clearTimeout(t); res(); }, printErr: () => {} };
        loadScript(assetUrl('sherpa-onnx-wasm-combined.js')).catch(rej);
      });
      sherpaMod = window.Module;
      if (!window.createOnlineRecognizer) await loadScript(assetUrl('sherpa-asr.js'));
      sherpaReady = true;
      diag('worker', { what: 'sherpa-onnx-wasm', ms: Math.round(performance.now() - t0), bytes: wasm.length, ...stInfo() });
    }
    if (sherpaRec && sherpaLang === lg) return;
    if (sherpaRec) { try { sherpaRec.free(); } catch {} sherpaRec = null; sherpaLang = ''; }
    const t0 = performance.now();
    const tar = await o.gunzip(await o.fetchBig(X.model, p => progress(X.name + ' model', p)));
    const files = untar(tar);
    const enc = sherpaPick(files, /encoder.*\.onnx$/, true);
    const dec = sherpaPick(files, /decoder.*\.onnx$/, false);   // fp32 decoder if both exist
    const joi = sherpaPick(files, /joiner.*\.onnx$/, true);
    const tok = Object.keys(files).find(n => /tokens\.txt$/.test(n));
    if (!enc || !dec || !joi || !tok) throw new Error('sherpa model missing encoder/decoder/joiner/tokens');
    sherpaMod.FS.writeFile('/encoder.onnx', files[enc]);
    sherpaMod.FS.writeFile('/decoder.onnx', files[dec]);
    sherpaMod.FS.writeFile('/joiner.onnx', files[joi]);
    sherpaMod.FS.writeFile('/tokens.txt', files[tok]);
    sherpaRec = createOnlineRecognizer(sherpaMod, {
      featConfig: { sampleRate: 16000, featureDim: 80 },
      modelConfig: {
        transducer: { encoder: '/encoder.onnx', decoder: '/decoder.onnx', joiner: '/joiner.onnx' },
        paraformer: { encoder: '', decoder: '' }, zipformer2Ctc: { model: '' }, nemoCtc: { model: '' }, toneCtc: { model: '' },
        tokens: '/tokens.txt', numThreads: 1, provider: 'cpu', debug: 0, modelType: X.modelType || 'zipformer2', modelingUnit: 'cjkchar', bpeVocab: '',
      },
      decodingMethod: 'greedy_search', maxActivePaths: 4, enableEndpoint: 1,
      rule1MinTrailingSilence: 2.4, rule2MinTrailingSilence: 1.2, rule3MinUtteranceLength: 20,
      hotwordsFile: '', hotwordsScore: 1.5, ctcFstDecoderConfig: { graph: '', maxActive: 3000 }, ruleFsts: '', ruleFars: '',
    });
    if (!sherpaRec || !sherpaRec.handle) throw new Error('sherpa recogniser failed');
    sherpaLang = lg;
    diag('unpack', { lang: lg, ms: Math.round(performance.now() - t0), bytes: tar.length, ...stInfo() });
  }
  function sherpaFlush() {
    if (!sherpaRec || !sherpaStream || !gl) return;
    const r = sherpaRec.getResult(sherpaStream) || {};
    const text = String((r && r.text) || r || '').trim();
    const ts = Array.isArray(r.timestamps) ? r.timestamps : [];
    // Space-separated tokens (KO) or character-string max-match (ZH). Timestamps
    // restart after reset(), so map them onto the fed timeline starting at utt0.
    const parts = L.seg === 'maxmatch' ? segmentZh(text) : text.split(/\s+/).filter(Boolean);
    const tBase = utt0 || Math.max(0, fed - (L.chunk || 4));
    const dur = ts.length >= 2 ? Math.max(0.2, ts[ts.length - 1] - ts[0] + 0.16) : Math.max(0.4, parts.length * 0.2);
    const words = parts.map((w, i) => {
      const s = tBase + dur * i / parts.length, e = tBase + dur * (i + 1) / parts.length;
      return mkWord(w, s, e, ts.length > 0);
    });
    if (words.length) {
      txPush(text);
      if (o.onUtt) o.onUtt({ n: words.length, easy: words.filter(w => w.rank >= 0 && w.rank < 2000).length });
      const s0 = words[0].s, e0 = words[words.length - 1].e;
      sents.push({ words, s: s0, e: e0, shownAt: 0, id: Math.random() });
      const cut = fed - C.KEEP_S; while (sents.length && sents[0].e < cut) sents.shift();
      diag('utt', { n: words.length, s: +s0.toFixed(2), e: +e0.toFixed(2), dur: +(e0 - s0).toFixed(2), text, glossed: words.filter(w => w.g).length, engine: 'sherpa', ...stInfo() });
    }
    try { sherpaRec.reset(sherpaStream); } catch {}
    utt0 = 0; lastAsr = fed;
  }

  // ---------- recogniser session ----------
  const ctxTime = s => { let k = chunks.length - 1; while (k > 0 && chunks[k].fed > s) k--; return chunks.length ? chunks[k].t0 + (s - chunks[k].fed) : 0; };
  function segmentZh(text) {
    const maxw = (gl && gl.maxw) || 12, chars = [...text], out = [];
    for (let i = 0; i < chars.length; ) {
      if (/\s/.test(chars[i])) { i++; continue; }
      if (/[A-Za-z0-9]/.test(chars[i])) {
        let j = i; while (j < chars.length && /[A-Za-z0-9]/.test(chars[j])) j++;
        out.push(chars.slice(i, j).join('')); i = j; continue;
      }
      let hit = null;
      for (let L = Math.min(maxw, chars.length - i); L >= 1; L--) {
        const w = chars.slice(i, i + L).join('');
        if (gl.find(w)) { hit = w; break; }
      }
      out.push(hit || chars[i]); i += hit ? [...hit].length : 1;
    }
    return out;
  }
  function mkWord(w, s, e, exact) { const g = gl.find(w); return { w, s, e, exact, g: g ? g.gloss : '', py: g && g.pinyin || '', rank: g ? g.id : -1, shownAt: 0, id: Math.random() }; }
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
    if (out.length) {
      txPush(out.map(w => w.w).join(' '));
      if (o.onUtt) o.onUtt({ n: out.length, easy: out.filter(w => w.rank >= 0 && w.rank < 2000).length });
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
    if (!((L.engine === 'sherpa' ? sherpaRec : model) && modelLang === lg && gls[lg]) && localStorage.getItem(L.dl) !== '1') {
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
    const sherpa = L.engine === 'sherpa';
    if (!sherpa) {
      rec = new model.KaldiRecognizer(16000); rec.setWords(true);
      rec.on('partialresult', m => { if (my === session) onPartial(m.result.partial || ''); });
      rec.on('result', m => { if (my === session) onResult(m.result); });
    } else {
      if (sherpaStream) { try { sherpaStream.free(); } catch {} }
      sherpaStream = sherpaRec.createStream(); rec = { _sherpa: true };
    }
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
        if (overloaded && L.mode === 'sent' && utt0 && fed - utt0 >= 1) { if (sherpa) sherpaFlush(); else if (!forcing) { forcing = true; try { rec.retrieveFinalResult(); } catch {} } }
      } else if (sherpa) {
        if (!utt0) utt0 = fed;
        const t0 = performance.now();
        try {
          sherpaStream.acceptWaveform(16000, m.pcm);
          while (sherpaRec.isReady(sherpaStream)) sherpaRec.decode(sherpaStream);
        } catch (err) { diag('err', { msg: 'sherpa: ' + (err.message || err), stack: err.stack || '' }); }
        recMs += performance.now() - t0; recAud += sec; lastAsr = fed; fed += sec;
        if (sherpaRec.isEndpoint(sherpaStream) || (L.chunk && utt0 && fed - utt0 >= L.chunk)) sherpaFlush();
      } else {
        const t0 = performance.now();
        try { rec.acceptWaveformFloat(m.pcm, 16000); } catch (err) { diag('err', { msg: 'acceptWaveform: ' + (err.message || err), stack: err.stack || '' }); }
        recMs += performance.now() - t0; recAud += sec; fed += sec;
        if (L.mode === 'sent' && L.chunk && utt0 && !forcing && fed - utt0 >= L.chunk) { forcing = true; try { rec.retrieveFinalResult(); } catch {} }
      }
      if (recAud >= 2) {
        diag('rtf', { rtf: recAud ? recMs / 1000 / recAud : 0, postMs: +recMs.toFixed(1), aud: +recAud.toFixed(2), backlog: +Math.max(0, fed - lastAsr).toFixed(2), dropped, skip: +skipAud.toFixed(2), speech: sp, engine: L.engine, ...stInfo() });
        recMs = 0; recAud = 0;
      }
    };
    g.src.connect(node); node.connect(g.ctx.destination);
    o.snd.setDelay(L.delay); state = 'run'; msg = ''; o.log(L.code + ' gloss on (audio delayed ' + L.delay + ' s, ' + L.mode + ')');
    diag('start', { mode: L.mode, delay: L.delay, chunk: L.chunk || 0, ...stInfo() });
    loop();
  }
  function stop(why) {
    if (rec && !rec._sherpa) { try { rec.retrieveFinalResult(); } catch {} }
    session++; if (raf) cancelAnimationFrame(raf); raf = 0;
    if (node) { const n = node; node = null; try { n.port.postMessage('stop'); } catch {} try { n.disconnect(); } catch {} const g = o.snd.graph(true); if (g) try { g.src.disconnect(n); } catch {} }
    if (sherpaStream) { try { sherpaFlush(); sherpaStream.free(); } catch {} sherpaStream = null; }
    if (rec) { if (!rec._sherpa) { try { rec.remove(); } catch {} } rec = null; }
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
    el.innerHTML = `<div class="gll sent">${cur.words.map(w => `<span class="gw${w.g ? '' : ' unk'}${w.rank >= 2000 ? ' rare' : ''}"><b>${esc(w.w)}</b>${w.py ? `<i class="py">${esc(w.py)}</i>` : ''}<i>${w.g ? esc(w.g) : '&nbsp;'}</i></span>`).join('')}</div>`;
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
    el.innerHTML = last.length ? last.map(l => `<div class="gll">${l.map(w => `<span class="gw${w === cur && curOn ? ' cur' : ''}${w.g ? '' : ' unk'}${w.rank >= 2000 ? ' rare' : ''}"><b>${esc(w.w)}</b>${w.py ? `<i class="py">${esc(w.py)}</i>` : ''}<i>${w.g ? esc(w.g) : '&nbsp;'}</i></span>`).join('')}</div>`).join('')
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
    toggle(v) { const was = on; on = v === undefined ? !on : !!v; localStorage.setItem(KEY, on ? 'on' : 'off'); if (on) { txClear(); o.onEnable && o.onEnable(); } update(); o.onState && o.onState(); if (was && !on) txFinish(); },
    recordFinal: (text, info) => txPush(text, info),
    transcript: () => txLines.slice(), lastTranscript: () => txLast, offered: () => txOffered.slice(),
    downloadLast: mode => txDownloadLast(mode),
    lookup: (w, lg) => { const g = gls[lg || lang]; return g ? g.find(w) : null; }, ready: () => !!((model || sherpaRec) && gl), lang: () => lang, engine: () => L.engine,
    code: lg => (LANGS[lg] || LANGS[lang]).code, mode: () => L.mode, delay: () => (state === 'run' ? L.delay : 0),
    words: () => L.mode === 'sent' ? sents.flatMap(s => s.words) : words.concat(utt), sents: () => sents, fed: () => fed, dropped: () => dropped,
    terminate() { stop('terminated'); if (model) { try { model.terminate(); } catch {} model = null; } },
  };
  return api;
};
