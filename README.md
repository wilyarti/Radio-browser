# Radio Map

A map of ~47,000 internet radio stations, laid out by similarity (tags, and artists heard on air),
in the spirit of Literature-Map. Tap a station to see and play its neighbours, or search by name,
genre, country or language, e.g. `caprice`, `Argentina talk`, `German metal`, `ข่าว`, `разговорное`.
Similarity search runs in the browser with WebAssembly (SIMD where supported). Listening history and
"For you" picks are stored only on your device.

**Open it:** https://wilyarti.github.io/Radio-browser/ , or serve this folder locally
(`python3 -m http.server`, then open http://localhost:8000/). Opening `index.html` straight from
disk will not work, because the page fetches its data files.

Note: some stations only stream over plain `http://`; browsers block those on an `https://` page,
and the player says so when it happens.

## Data

Station data comes from [Radio Browser](https://www.radio-browser.info/), a community-maintained
directory released as public domain (CC0). Stream availability changes over time.

## Files

- `index.html`, `app.js`: the page
- `search_simd.wasm`, `search_scalar.wasm`: similarity search core (SIMD and fallback builds)
- `stations.bin.gz`: precomputed station vectors, map positions and metadata
- `sw.js`, `manifest.webmanifest`: offline support / add to home screen

## License

BSD 2-Clause, see [LICENSE](LICENSE).
