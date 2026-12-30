// Offline copy of the whole app. After changing any file in FILES run: python tools/set_version.py
const VERSION = '8192b55e8548';
const CACHE = `fish-academy-${VERSION}`;
const FILES = [
  './', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/routes.js','js/ui.js', 'js/chart.js', 'js/figures.js', 'js/calc.js', 'js/schema.js', 'js/db.js', 'js/farm.js', 'js/library.js', 'js/assistant.js', 'js/reports.js', 'js/views-learn.js', 'js/views-farm.js',
  'data/refs.js', 'data/species.js', 'data/feed.js', 'data/protocols.js', 'data/water.js', 'data/emergency.js', 'data/disease.js', 'data/livefood.js', 'data/safety.js', 'data/lessons-1.js', 'data/lessons-2.js', 'data/lessons-3.js',
];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's own cache, so one version never mixes old and new files
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('fish-academy-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), base = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(`${base}tests/`)) return;
  e.respondWith((async () => {
    // The test page must always see the files on disk, not the offline copy
    const page = e.clientId && await self.clients.get(e.clientId);
    if (page && new URL(page.url).pathname.startsWith(`${base}tests/`)) return fetch(e.request);
    const hit = await (await caches.open(CACHE)).match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit ?? fetch(e.request);
  })());
});
