// Service worker.
//  - Big static assets (wasm, station data, icons) carry a per-file content hash (?v=<hash>): served CACHE-FIRST
//    from 'radiomap-assets', keyed on the full versioned URL, so the 3.5 MB data is downloaded once per change.
//  - The shell (HTML, JS, manifest): NETWORK-FIRST with cache: 'no-store'; the cache is only used when offline.
//    The page is fetched with a cache-busting query so a CDN edge can't hand back an index.html from an older deploy,
//    and versioned scripts (?v=<build>, same build as the HTML that asked for them) are only ever answered offline by
//    that exact build's copy, so a stale shell is never paired with newer JS (or the reverse). The install step stores
//    one consistent set (page + scripts of this worker's build). app.js also checks its build against the page's.
//  - trending.json (hourly, from the GitHub Action): network first; the last copy lives in 'radiomap-assets' for offline.
//  - version.json is never cached. Radio streams (cross-origin, audio, Range requests) are never touched.
const V = new URL(self.location.href).searchParams.get('v') || 'dev';
const SHELL = 'radiomap-' + V, ASSETS = 'radiomap-assets';
// About & Legal pages and their licence texts: stored at install so they read offline (kept per build with the shell).
const LEGAL = ['privacy.html', 'terms.html', 'warranty.html', 'licenses.html'];
const LICENSE_TXT = ['BSD-2-Clause.txt', 'PROVENANCE.txt', 'abseil.LICENSE.txt', 'audiolab.LICENSE.txt', 'cc-by-sa-3.0.txt', 'cc-by-sa-4.0.txt', 'emscripten.LICENSE.txt', 'eventemitter3.LICENSE.txt', 'frequencywords.LICENSE.txt', 'gsl.LICENSE.txt', 'hlsjs.LICENSE.txt', 'kaldi-decoder.LICENSE.txt', 'kaldi-native-fbank.LICENSE.txt', 'kaldifst.LICENSE.txt', 'kroko-notice.txt', 'llvm-libcxx.LICENSE.TXT.txt', 'musl.COPYRIGHT.txt', 'nlohmann.LICENSE.txt', 'onnx.LICENSE.txt', 'onnxruntime.LICENSE.txt', 'onnxruntime.ThirdPartyNotices.txt', 'openfst.LICENSE.txt', 'protobuf.LICENSE.txt', 're2.LICENSE.txt', 'sentry.LICENSE.txt', 'sherpa-onnx.LICENSE.txt', 'simple-sentencepiece.LICENSE.txt', 'svta-cml.LICENSE.txt', 'url-toolkit.LICENSE.txt'].map(f => 'licenses/' + f);
const isLegal = u => LEGAL.some(f => u.pathname.endsWith('/' + f)) || /\/licenses\/[^/]+\.txt$/.test(u.pathname);
const STATIC_RE = /\.(wasm|gz|png)$|\/hls\.min\.js$|\/sentry\.min\.js$|\/flagged\.json$/,
    CODE = ['scripts/console_log.js', 'scripts/radiocore.js', 'scripts/sound.js', 'scripts/audio_engine.js', 'scripts/aew.js', 'scripts/clockvis.js', 'scripts/blobvis.js', 'scripts/flamevis.js', 'scripts/meshvis.js', 'scripts/ekgvis.js', 'scripts/rugloss.js', 'scripts/sherpa_worker.js', 'scripts/context_ai.js', 'scripts/context_worker.js', 'scripts/i18n.js', 'scripts/app.js', 'scripts/spw.js', 'scripts/glw.js', 'manifest.webmanifest'];
const bust = u => {
    const x = new URL(u);
    x.searchParams.set('sw', Date.now().toString(36));
    return x.href;
};
self.addEventListener('install', e => {
    self.skipWaiting();
    e.waitUntil(caches.open(SHELL).then(async c => {
        try {
            const page = await fetch(bust(new URL('./', self.location.href).href), {cache: 'no-store'});
            if (!page.ok) return;
            const html = await page.clone().text();
            if (V !== 'dev' && !html.includes(`window.RM_V = "${V}"`)) return;   // the page is from another deploy: don't store a mixed set
            await c.put('./', page);
            await Promise.all(CODE.map(f => fetch(`${f}?v=${V}`, {cache: 'no-store'}).then(r => r.ok && c.put(`${f}?v=${V}`, r))));
            fetch('trending.json', {cache: 'no-store'}).then(async r => {
                if (r.ok) (await caches.open(ASSETS)).put(new URL('trending.json', self.location.href).href, r);
            }).catch(() => {
            });   // so Trending opens offline too
            await Promise.all(LEGAL.concat(LICENSE_TXT).map(f => fetch(f, {cache: 'no-store'}).then(r => r.ok && c.put(new URL(f, self.location.href).href, r)).catch(() => {
            })));
        } catch {
        }
    }));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('radiomap-') && k !== SHELL && k !== ASSETS).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('message', e => {
    if (e.data === 'skipWaiting') self.skipWaiting();
});
self.addEventListener('fetch', e => {
    const req = e.request, u = new URL(req.url);
    if (u.origin !== self.location.origin || req.method !== 'GET' || req.headers.has('range') || req.destination === 'audio') return;
    if (u.pathname.endsWith('/version.json')) return;   // always straight to the network
    if (STATIC_RE.test(u.pathname) && u.searchParams.has('v')) {
        e.respondWith(caches.open(ASSETS).then(async c => {
            const hit = await c.match(req, {ignoreVary: true}) || await c.match(u.href, {ignoreVary: true});
            if (hit) return hit;
            const r = await fetch(req, {cache: 'no-store'});
            // Large model archives are stored in IndexedDB by the page. Do not tee them into
            // Cache Storage here (cloning a huge body can fail the page fetch). Smaller static files still cache.
            if (r.ok && !/sherpa-ru|sherpa-ko|sherpa-zh|sherpa-es|sherpa-jp/.test(u.pathname)) {
                const copy = r.clone();
                const old = (await c.keys()).filter(k => new URL(k.url).pathname === u.pathname);
                Promise.all(old.map(k => c.delete(k))).then(() => c.put(req, copy)).catch(() => {
                });
            }
            return r;
        }).catch(async () => (await caches.match(req, {
            ignoreSearch: true,
            ignoreVary: true
        })) || fetch(req, {cache: 'no-store'})));
        return;
    }
    if (u.pathname.endsWith('/trending.json')) {   // hourly Trending file: network first, the last copy (kept across deploys) when offline
        const key = new URL(u.pathname, u.origin).href;
        e.respondWith(fetch(req, {cache: 'no-store'}).then(r => {
            if (r.ok) {
                const c = r.clone();
                caches.open(ASSETS).then(k => k.put(key, c));
            }
            return r;
        }).catch(async () => (await caches.open(ASSETS).then(k => k.match(key))) || Response.error()));
        return;
    }
    if (isLegal(u)) {   // About & Legal pages and licence texts: network first, the stored copy when offline (never stored as './')
        const key = new URL(u.pathname, u.origin).href;
        e.respondWith(fetch(req.mode === 'navigate' ? bust(req.url) : req, {cache: 'no-store'}).then(r => {
            if (r.ok) {
                const c = r.clone();
                caches.open(SHELL).then(k => k.put(key, c));
            }
            return r;
        }).catch(async () => (await caches.match(key)) || Response.error()));
        return;
    }
    if (req.mode === 'navigate') {   // the page: fresh from the origin (past any CDN copy), cached page only offline
        e.respondWith(fetch(bust(req.url), {cache: 'no-store', credentials: 'same-origin'}).then(r => {
            if (r.ok) {
                const c = r.clone();
                caches.open(SHELL).then(k => k.put('./', c));
            }
            return r;
        }).catch(() => caches.match('./').then(r => r || Response.error())));
        return;
    }
    e.respondWith(fetch(req, {cache: 'no-store'}).then(r => {
        if (r.ok && u.searchParams.has('v')) {
            const c = r.clone();
            caches.open(SHELL).then(k => k.put(req, c));
        }
        return r;
    }).catch(async () => (await caches.match(req)) ||   // offline: this exact build's script or nothing
        (u.searchParams.has('v') ? Response.error() : (await caches.match(req, {ignoreSearch: true})) || Response.error())));
});
