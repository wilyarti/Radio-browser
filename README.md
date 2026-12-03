# Radio Map

![Similarity map of internet radio stations](media/1.png)

A map of ~47,000 internet radio stations, laid out by similarity (tags and artists heard on air), in the spirit of [Literature-Map](https://www.literature-map.com/).

![Geography mode showing stations on a world map](media/2.png)

Geography mode plots stations that have a real town or city coordinate on a world map (with country and state/province borders).

Tap a station to see and play its neighbours, or search by name, genre, country or language (e.g. `caprice`, `Argentina talk`, `German metal`, `ข่าว`, `разговорное`).

![Search results](media/search.png)

Search keywords are decoded. Raw streams can also be copied and pasted.

![Copy stream link](media/link.png)

Similarity search runs in the browser with WebAssembly (SIMD where supported).

![Listening history and For you recommendations](media/5.png)

Listening history and "For you" picks are stored only on your device.

### Features
- Similarity map (Literature-Map style) of ~47,000 stations
- Geography mode with real coordinates and borders
- On-device speech recognition + English gloss for Russian, Spanish, Korean and Chinese stations
- Clean-voice ranking (stations with clear, isolated speech)
- Offline-capable Android app (everything except streams)
- No account required; data stays on your device

**Open it:** https://wilyarti.github.io/Radio-browser/  
Or serve this folder locally with `python3 -m http.server` and open http://localhost:8000/.  
Opening `index.html` directly from disk will not work (the page needs to fetch its data files).

**Android app:** download the APK from [Releases](https://github.com/wilyarti/Radio-browser/releases/latest) (Android 7.0+).  
It bundles the whole page, the data and all speech models, so everything but the station streams works offline from first launch. The app fetches streams itself, so `http://` stations play and every station can be analysed.

![Android app screenshot](media/10.png)

**Google Play edition:** the Play Store build omits Spanish gloss (the Kroko Spanish model licence is not clear enough for store redistribution) and the Donate link. The website and direct-download APK are unchanged.

### RU / ES / KO / ZH gloss (optional, off by default)
On Russian, Spanish, Korean or Chinese stations (on phones, or anywhere via the legend setting), the **RU** / **ES** / **KO** / **ZH** button shows what is being said, with a short English gloss under each of the common words (rarer lemmas are dimmer; Korean particles and endings are stripped; Russian and Spanish inflected forms are looked up by their dictionary form).

Russian and Spanish are word-by-word (audio delayed 1.8 s). Korean and Mandarin show each sentence or ~4 s chunk as a line plus glosses, held until the next one (audio delayed 5 s).

It recognises speech on your device (nothing is sent anywhere), only while the page is on screen. It works only for stations whose stream allows audio analysis (CORS). The first time it downloads, per language:

- Russian: ~31 MB
- Spanish: ~128 MB
- Korean: ~64 MB
- Mandarin Chinese: ~65 MB

Then keeps the model on the device (IndexedDB, verified by hash). Turning gloss off can download a UTF-8 transcript of the recognised text for import into LingQ.

![Speech gloss example](media/speech.png)

**Clean voice:** the 🎙 chip ranks stations with clear, isolated speech (from the measured sound profile: speech share, signal-to-noise, low noise floor, no music bed, no hum, full bandwidth, pauses).

**Note:** some stations only stream over plain `http://`. Browsers block those on an `https://` page (the player will tell you). The Android app plays them.

## Data
Station data comes from [Radio Browser](https://www.radio-browser.info/), a community-maintained directory released as public domain (CC0). Stream availability changes over time. Stations that stream over HLS (for example ABC in Australia) are included and flagged; the web player uses native HLS where the browser supports it, and otherwise loads hls.js only for those stations.

Geography mode keeps a station only when it has a latitude and longitude (not just a country name), and drops any coordinate that is shared by five or more stations at ~100 m precision (usually a country/city centre or a streaming-host default rather than a real studio).

![World map view](media/world.png)

The world outline and state/province borders in `world.bin.gz` are derived from [Natural Earth](https://www.naturalearthdata.com/) 1:50m cultural data (admin-0 countries and admin-1 boundary lines), which is in the public domain.

## Files
- `index.html`, `app.js`: the page
- `search_simd.wasm`, `search_scalar.wasm`: similarity search core (SIMD and fallback builds)
- `stations.bin.gz`: precomputed station vectors, map positions and metadata
- `geo.bin.gz`, `world.bin.gz`: optional Geography-mode coordinates and the world basemap
- `hls.min.js`: [hls.js](https://github.com/video-dev/hls.js) (Apache-2.0), lazy-loaded only when needed
- `sound.js`, `spw.js`, `soundprof_*.wasm`, `sound_seed.bin.gz`: sound profile (including clean voice score)
- `rugloss.js`, `glw.js`: RU / ES / KO / ZH gloss (speech capture, timing, display)
- `gloss.wasm`, `gloss_ru.bin.gz`, `gloss_es.bin.gz`, `gloss_ko.bin.gz`, `gloss_zh.bin.gz`: word form → lemma → English gloss lookup
- `sherpa-onnx-wasm-combined.wasm.gz`, `sherpa-onnx-wasm-combined.js`, `sherpa-asr.js` and the language model tarballs: sherpa-onnx WASM runtime and Zipformer models
- `sw.js`, `manifest.webmanifest`: offline support / add to home screen
- `privacy.html`, `terms.html`, `warranty.html`, `licenses.html`, `licenses/`: About & Legal pages

## License
BSD 2-Clause, see [LICENSE](LICENSE), except the third-party files listed below.

## Third-party files and credits (RU / ES / KO / ZH gloss)

- `sherpa-onnx-wasm-combined.wasm.gz`, `sherpa-onnx-wasm-combined.js`, `sherpa-asr.js`: [sherpa-onnx](https://k2-fsa.github.io/sherpa/onnx/) WASM SIMD runtime (k2-fsa), Apache License 2.0
- `sherpa-ru-small-int8.tar.gz`: [sherpa-onnx streaming Zipformer small-ru int8 (2025-08-16)](https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-small-ru-vosk-int8-2025-08-16), from [Alpha Cephei vosk-model-small-streaming-ru](https://huggingface.co/alphacep/vosk-model-small-streaming-ru), Apache License 2.0
- `sherpa-es-kroko-int8.tar.part1.gz` + `.part2.gz`: [Kroko ASR](https://huggingface.co/Banafo/Kroko-ASR) Spanish community streaming Zipformer (Banafo, 2025-08-06), int8 as published by sherpa-onnx, unmodified apart from repacking, **CC BY-SA**
- `sherpa-ko-72m-c64.tar.gz`: [icefall Korean streaming Zipformer 72M](https://huggingface.co/kangkyu/icefall-asr-ko-streaming-zipformer-72m) (kangkyu, KsponSpeech), Apache License 2.0
- `sherpa-zh-multi-int8.tar.gz`: [sherpa-onnx streaming Zipformer multi-zh-hans int8 (2023-12-13)](https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html) (k2-fsa / icefall), Apache License 2.0
- `gloss_ru.bin.gz`: derived database, **CC BY-SA 4.0**, built from OpenRussian.org (via Badestrand/russian-dictionary), OpenCorpora (via pymorphy), and FrequencyWords
- `gloss_es.bin.gz`: derived database, **CC BY-SA 4.0**, built from Wiktionary (via kaikki.org) and FrequencyWords
- `gloss_ko.bin.gz`: derived database, **CC BY-SA 4.0**, built from Wiktionary (via kaikki.org) and FrequencyWords
- `gloss_zh.bin.gz`: derived database, **CC BY-SA 4.0**, built from [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) and FrequencyWords
- `world.bin.gz`: derived from [Natural Earth](https://www.naturalearthdata.com/) 1:50m cultural vector data, public domain
- `hls.min.js`: [hls.js](https://github.com/video-dev/hls.js) 1.6.13, Apache License 2.0