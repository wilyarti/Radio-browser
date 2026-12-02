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

**Android app:** download the APK from [Releases](https://github.com/wilyarti/Radio-browser/releases/latest)
(Android 7.0 or newer). It bundles the whole page, the data and all four speech models, so everything but the
station streams works offline from the first launch. The app fetches streams itself, so `http://` stations play
and every station can be analysed (visualiser, sound profile, gloss), not only those that allow CORS.

**RU / ES / KO / ZH gloss (optional, off by default):** on Russian, Spanish, Korean or Chinese stations (on phones, or anywhere via the legend
setting), the **RU** / **ES** / **KO** / **ZH** button shows what is being said, with a short English gloss under each
of the common words (rarer lemmas are dimmer; Korean particles and endings are stripped; Russian and Spanish
inflected forms are looked up by their dictionary form). Russian and Spanish are
word by word (audio delayed 1.8 s). Korean and Mandarin show each sentence or ~4 s chunk as a line plus glosses,
held until the next one (audio delayed 5 s). It recognises speech on your device (nothing is
sent anywhere), only while the page is on screen. It works only for stations whose stream allows audio analysis (CORS). The first time
it downloads, per language, about 31 MB for Russian (sherpa-onnx Zipformer 22.8 MB, WASM engine 4.3 MB, dictionary 3.3 MB),
about 128 MB for Spanish (Kroko Zipformer 119.4 MB in two parts, WASM engine 4.3 MB, dictionary 3.8 MB),
about 64 MB for Korean (sherpa-onnx Zipformer 58.5 MB, WASM engine 4.3 MB, dictionary 1.6 MB), or
about 65 MB for Mandarin Chinese (sherpa-onnx Zipformer 59.2 MB, WASM engine 4.3 MB, dictionary 1.7 MB), then keeps the model on the device (IndexedDB,
verified by hash). Turning gloss off downloads a UTF-8 transcript of the recognised text (one utterance per line, no glosses) for import into LingQ; History has **Download text** if the browser blocked the automatic file, and an **Export log** button for a diagnostics trace if something is wrong.

**Google Play edition:** the Play build of the Android app has no Spanish gloss (the Kroko Spanish model is not shipped there, because its licence is not clear enough for store redistribution) and no Donate link. The app tells the page with `RMApp.channel() === 'play'`; the website and the direct-download APK are unchanged.

**Clean voice:** the 🎙 chip ranks stations with clear, isolated speech (from the measured sound
profile: speech share, signal-to-noise, low noise floor, no music bed, no hum, full bandwidth, pauses).

Note: some stations only stream over plain `http://`; browsers block those on an `https://` page,
and the player says so when it happens. The Android app plays them.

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
- `rugloss.js`, `glw.js`: RU / ES / KO / ZH gloss (speech capture, timing, display)
- `gloss.wasm`, `gloss_ru.bin.gz`, `gloss_es.bin.gz`, `gloss_ko.bin.gz`, `gloss_zh.bin.gz`: word form -> lemma -> English gloss lookup (Russian, Spanish, Korean, Chinese)
- `sherpa-onnx-wasm-combined.wasm.gz`, `sherpa-onnx-wasm-combined.js`, `sherpa-asr.js`, `sherpa-ru-small-int8.tar.gz`, `sherpa-es-kroko-int8.tar.part1.gz` + `.part2.gz`, `sherpa-ko-72m-c64.tar.gz`, `sherpa-zh-multi-int8.tar.gz`: sherpa-onnx WASM SIMD runtime and the Russian / Spanish / Korean / Mandarin Zipformer models (third party, see below; the Spanish model is split in two gzip parts that join into one tar, to stay under the 100 MB per-file hosting limit)
- `gloss_ru.bin.gz`, `gloss_es.bin.gz`, `gloss_ko.bin.gz`, `gloss_zh.bin.gz`: English gloss dictionaries (see credits below)
- `sw.js`, `manifest.webmanifest`: offline support / add to home screen
- `privacy.html`, `terms.html`, `warranty.html`, `licenses.html`, `licenses/`: About & Legal (Settings): Privacy Policy, Terms of Use, warranty disclaimer, and the open-source inventory with every licence text (`licenses/PROVENANCE.txt` says where each text came from). Static pages, readable offline (also in the Android app)

## License

BSD 2-Clause, see [LICENSE](LICENSE), except the third-party files below.

## Third-party files and credits (RU / ES / KO / ZH gloss)

- `sherpa-onnx-wasm-combined.wasm.gz`, `sherpa-onnx-wasm-combined.js`, `sherpa-asr.js`: [sherpa-onnx](https://k2-fsa.github.io/sherpa/onnx/)
  WASM SIMD runtime (k2-fsa), Apache License 2.0
- `sherpa-ru-small-int8.tar.gz`: [sherpa-onnx streaming Zipformer small-ru int8 (2025-08-16)](https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-small-ru-vosk-int8-2025-08-16),
  from [Alpha Cephei vosk-model-small-streaming-ru](https://huggingface.co/alphacep/vosk-model-small-streaming-ru), Apache License 2.0
- `sherpa-es-kroko-int8.tar.part1.gz`, `sherpa-es-kroko-int8.tar.part2.gz`: [Kroko ASR](https://huggingface.co/Banafo/Kroko-ASR) Spanish community
  streaming Zipformer (Banafo, 2025-08-06), int8 as published by sherpa-onnx (`sherpa-onnx-streaming-zipformer-es-kroko-2025-08-06`),
  unmodified apart from repacking, **CC BY-SA** (Kroko community model licence; no version is stated by the publisher)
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
- `gloss_es.bin.gz` is a derived database, licensed **CC BY-SA 4.0**, built from:
  - Spanish entries, glosses, conjugations and plural / feminine forms from [Wiktionary](https://en.wiktionary.org/) via
    [kaikki.org](https://kaikki.org/) (Wiktextract), CC BY-SA 4.0
  - word frequency from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) es_50k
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
