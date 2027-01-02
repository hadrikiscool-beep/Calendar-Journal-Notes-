// Offline support.
// Online: every file comes fresh from the network (and the copy is kept for later), so an
// update can never mix old and new files. Offline: files come from the kept copies.
const VERSION = 'cozy-notes-v8';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/fonts.css',
  'js/app.js', 'js/editor.js', 'js/ink.js', 'js/backgrounds.js', 'js/stickers.js', 'js/fonts.js',
  'js/ui.js', 'js/store.js', 'js/db.js', 'js/util.js', 'js/calgrid.js', 'js/sync.js', 'js/config.js',
  'js/native.js', 'js/themes.js', 'js/drawer.js', 'js/emblems.js', 'js/lock.js', 'js/padlock.js', 'js/flavor.js',
  'js/monetize.js', 'js/textpos.js',
  'js/pixel/list.js', 'js/pixel/host.js', 'js/pixel/worker.js', 'js/pixel/runner.js', 'js/pixel/pix.js',
  'js/pixel/scenes-a.js', 'js/pixel/scenes-b.js',
  'icons/icon-192.png', 'icons/icon-512.png',
  ...['city', 'sunset', 'ocean', 'misty', 'synth', 'paper', 'roses', 'mono', 'desert', 'aurora', 'sakura', 'space',
    'lavender', 'beach', 'snowy', 'rain', 'reef', 'meadow'].map(n => `icons/pixel/px-${n}.png`),
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    // Fonts too, so every font works offline.
    try {
      const css = await (await fetch('fonts/fonts.css', { cache: 'reload' })).text();
      const files = [...new Set([...css.matchAll(/url\(([^)]+\.woff2)\)/g)].map(m => `fonts/${m[1]}`))];
      await cache.addAll(files);
    } catch { /* fonts are cached as they are used */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (url.pathname.endsWith('.woff2')) {   // font files never change: cache first
      const hit = await cache.match(req);
      if (hit) return hit;
    }
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true }) ||
        (req.mode === 'navigate' ? await cache.match('index.html') : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
