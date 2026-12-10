const PREFIX = 'salarytracker-pwa-';
const SCOPE = self.registration.scope;
const CACHE = PREFIX + 'v36:' + SCOPE;
const INDEX = new URL('./index.html', SCOPE).href;
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './tariff_patch.js?v=36', './month_archive.js?v=36',
  './night_patch.js?v=36', './redesign.js?v=36', './redesign.css?v=36',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(ASSETS.map(path => new Request(new URL(path, SCOPE), {cache:'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    for (const key of await caches.keys()) {
      if (!key.startsWith(PREFIX) || key === CACHE) continue;
      if (key.endsWith(':' + SCOPE)) {
        await caches.delete(key);
      } else if (/^salarytracker-pwa-v\d+$/.test(key)) {
        // The legacy cache had no scope in its name. Leave it if it contains
        // entries for another installation on the same origin.
        const requests = await (await caches.open(key)).keys();
        const known = new Set(['', 'index.html', 'manifest.webmanifest', 'tariff_patch.js',
          'month_archive.js', 'night_patch.js']);
        const owned = request => {
          if (!request.url.startsWith(SCOPE)) return false;
          const relative = request.url.slice(SCOPE.length).split('?')[0];
          return known.has(relative) || relative.startsWith('icons/');
        };
        if (requests.length && requests.every(owned)) await caches.delete(key);
      }
    }
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // Serve this worker's shell together with its own versioned assets.
      const url = new URL(request.url);
      if (url.pathname === new URL(SCOPE).pathname || url.pathname === new URL(INDEX).pathname) {
        const shell = await cache.match(INDEX);
        if (shell) return shell;
      }
      return fetch(request);
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
    return response;
  })());
});
