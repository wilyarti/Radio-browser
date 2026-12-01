# Radio Map

A map of ~47,000 internet radio stations, laid out by similarity (tags, and artists heard on air),
in the spirit of Literature-Map, with a Geography mode that plots stations that have a real town or
city coordinate on a world map (country and state or province borders). Tap a station to see and play
its neighbours, or search by name, genre, country or language, e.g. `caprice`, `Argentina talk`,
`German metal`, `ข่าว`, `разговорное`. Similarity search runs in the browser with WebAssembly
(SIMD where supported). Listening history and "For you" picks are stored only on your device.

**Open it:** https://wilyarti.github.io/Radio-browser/ , or serve this folder locally
(`python3 -m http.server`, then open http://localhost:8000/). Opening `index.html` straight from
disk will not work, because the page fetches its data files.

**RU / KO gloss (optional, off by default):** on Russian or Korean stations (on phones, or anywhere via the legend
setting), the **RU** / **KO** button shows what is being said, with a short English gloss under each
of the ~2000 most common Russian or Korean words (Korean particles and endings are stripped). Russian is
word by word (audio delayed 1.8 s). Korean shows each sentence or ~4 s chunk as a line of Hangul plus glosses,
held until the next one (audio delayed 5 s). It recognises speech on your device (nothing is
sent anywhere), only while the page is on screen. It works only for stations whose stream allows audio analysis (CORS). The first time
it downloads, per language, about 52 MB for Russian (Vosk speech model 46.2 MB, speech engine 2.4 MB, dictionary 3.3 MB),
about 64 MB for Korean (sherpa-onnx Zipformer 58.5 MB, WASM engine 4.3 MB, dictionary 1.6 MB), or
about 65 MB for Mandarin Chinese (sherpa-onnx Zipformer 59.2 MB, WASM engine 4.3 MB, dictionary 1.7 MB), then keeps the model on the device (IndexedDB,
verified by hash). Turning gloss off downloads a UTF-8 transcript of the recognised text (one utterance per line, no glosses) for import into LingQ; History has **Download text** if the browser blocked the automatic file, and an **Export log** button for a diagnostics trace if something is wrong.

**Clean voice:** the 🎙 chip ranks stations with clear, isolated speech (from the measured sound
profile: speech share, signal-to-noise, low noise floor, no music bed, no hum, full bandwidth, pauses).

Note: some stations only stream over plain `http://`; browsers block those on an `https://` page,
and the player says so when it happens.

## Data

Station data comes from [Radio Browser](https://www.radio-browser.info/), a community-maintained
directory released as public domain (CC0). Stream availability changes over time. Stations that
stream over HLS (for example ABC in Australia) are included and flagged in the data; the web
player uses native HLS where the browser supports it, and otherwise loads hls.js only for those
stations. Geography mode
keeps a station only when it has a latitude and longitude (not just a country name), and drops
any coordinate that is shared by five or more stations at ~100 m precision, which are almost
always a country or city centre or a streaming-host default rather than a real studio.

The world outline and state or province borders in `world.bin.gz` are derived from
[Natural Earth](https://www.naturalearthdata.com/) 1:50m cultural data (admin-0 countries and
admin-1 boundary lines), which is in the public domain.

## Files

- `index.html`, `app.js`: the page
- `search_simd.wasm`, `search_scalar.wasm`: similarity search core (SIMD and fallback builds)
- `stations.bin.gz`: precomputed station vectors, map positions and metadata
- `geo.bin.gz`, `world.bin.gz`: optional Geography-mode coordinates and the world basemap (loaded only when you open that mode)
- `hls.min.js`: [hls.js](https://github.com/video-dev/hls.js) (Apache-2.0), lazy-loaded only when you play an HLS station in a browser without native HLS
- `sound.js`, `spw.js`, `soundprof_*.wasm`, `sound_seed.bin.gz`: sound profile (incl. clean voice score)
- `rugloss.js`, `glw.js`: RU gloss (speech capture, timing, display)
- `gloss.wasm`, `gloss_ru.bin.gz`, `gloss_ko.bin.gz`: word form -> lemma -> English gloss lookup (Russian, Korean)
- `vosk.js.gz`, `vosk-model-small-ru-0.22.tar.gz`: Vosk speech recogniser and the Russian model (third party, see below)
- `sherpa-onnx-wasm-combined.wasm.gz`, `sherpa-onnx-wasm-combined.js`, `sherpa-asr.js`, `sherpa-ko-72m-c64.tar.gz`, `sherpa-zh-multi-int8.tar.gz`: sherpa-onnx WASM SIMD runtime and the Korean / Mandarin Zipformer models (third party, see below)
- `gloss_ru.bin.gz`, `gloss_ko.bin.gz`, `gloss_zh.bin.gz`: English gloss dictionaries (see credits below)
- `sw.js`, `manifest.webmanifest`: offline support / add to home screen

## License

BSD 2-Clause, see [LICENSE](LICENSE), except the third-party files below.

## Third-party files and credits (RU / KO gloss)

- `vosk.js.gz`: [vosk-browser](https://github.com/ccoreilly/vosk-browser) 0.0.8 (Kaldi / Vosk compiled to
  WebAssembly), Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0
- `vosk-model-small-ru-0.22.tar.gz`: [Vosk](https://alphacephei.com/vosk/models)
  small Russian model by Alpha Cephei, Apache License 2.0
- `sherpa-onnx-wasm-combined.wasm.gz`, `sherpa-onnx-wasm-combined.js`, `sherpa-asr.js`: [sherpa-onnx](https://k2-fsa.github.io/sherpa/onnx/)
  WASM SIMD runtime (k2-fsa), Apache License 2.0
- `sherpa-ko-72m-c64.tar.gz`: [icefall Korean streaming Zipformer 72M](https://huggingface.co/kangkyu/icefall-asr-ko-streaming-zipformer-72m)
  (kangkyu, KsponSpeech), Apache License 2.0
- `sherpa-zh-multi-int8.tar.gz`: [sherpa-onnx streaming Zipformer multi-zh-hans int8 (2023-12-13)](https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html)
  (k2-fsa / icefall), Apache License 2.0
- `gloss_ru.bin.gz` is a derived database, licensed **CC BY-SA 4.0**
  (https://creativecommons.org/licenses/by-sa/4.0/). It is built from:
  - English glosses from [OpenRussian.org](https://en.openrussian.org/) (via
    [Badestrand/russian-dictionary](https://github.com/Badestrand/russian-dictionary)), CC BY-SA 4.0
  - word forms and lemmas from the [OpenCorpora](https://opencorpora.org/) dictionary (via pymorphy),
    CC BY-SA 3.0
  - word frequencies from [FrequencyWords](https://github.com/hermitdave/FrequencyWords)
    (OpenSubtitles 2018), CC BY-SA 4.0
- `gloss_ko.bin.gz` is a derived database, licensed **CC BY-SA 4.0**, built from:
  - Korean entries, glosses and conjugations from [Wiktionary](https://en.wiktionary.org/) via
    [kaikki.org](https://kaikki.org/) (Wiktextract), CC BY-SA 4.0
  - word frequencies from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) ko_50k
    (OpenSubtitles 2018), CC BY-SA 4.0
- `gloss_zh.bin.gz` is a derived database, licensed **CC BY-SA 4.0**, built from:
  - [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) (MDBG), CC BY-SA 4.0
  - word frequencies from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) zh_cn_50k
    (OpenSubtitles 2018), CC BY-SA 4.0

- `world.bin.gz` is derived from [Natural Earth](https://www.naturalearthdata.com/) 1:50m
  cultural vector data (admin-0 countries and admin-1 states and provinces), public domain.
  https://www.naturalearthdata.com/about/terms-of-use/

- `hls.min.js`: [hls.js](https://github.com/video-dev/hls.js) 1.6.13, Apache License 2.0
  (https://www.apache.org/licenses/LICENSE-2.0)
