// Offline cache for "Otto e l'isola delle bacche".
// The game and its 3D library are cached at install; the fonts (Google Fonts)
// are cached the first time they are used.
const CACHE = 'otto-v20';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'voce/cappuccio-briosce.mp3', 'voce/alla-grandissima.mp3', 'voce/bella-fresca.mp3',
  'lib/three.min.js', 'lib/CopyShader.js', 'lib/LuminosityHighPassShader.js', 'lib/EffectComposer.js',
  'lib/RenderPass.js', 'lib/ShaderPass.js', 'lib/UnrealBloomPass.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  // only the game's own files and the Google fonts are cached: leaderboard and visit counter always go to the network
  if (!own && !/fonts\.(googleapis|gstatic)\.com$/.test(new URL(e.request.url).hostname)) return;
  if (own) {
    // Own files: network first, skipping the HTTP cache (GitHub Pages keeps
    // files 10 minutes), so updates arrive; cache when offline.
    e.respondWith(
      fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then((r) => {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return r;
        })
        .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
    );
  } else {
    // Library and fonts: cache first.
    e.respondWith(
      caches.match(e.request).then(
        (hit) =>
          hit ||
          fetch(e.request).then((r) => {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
            return r;
          })
      )
    );
  }
});
