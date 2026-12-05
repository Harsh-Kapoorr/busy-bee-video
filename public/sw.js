const CACHE_VERSION = 'busybee-video-__BUILD_VERSION__';
const APP_SHELL = [
  '/busybee-video/',
  '/busybee-video/boot.js',
  '/busybee-video/manifest.webmanifest',
  '/busybee-video/favicon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const response = await fetch('/busybee-video/offline-assets.json', { cache: 'no-store' });
    const manifest = response.ok ? await response.json() : { assets: [] };
    // Cache the complete module graph, including workers and codec modules that
    // may have loaded before this service worker took control. Legacy FFmpeg
    // payloads remain lazy and are cached after their first use.
    await cache.addAll([...new Set([...APP_SHELL, ...manifest.assets])]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('busybee-video-') && k !== CACHE_VERSION).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (
    url.pathname.includes('/_astro/') ||
    url.pathname.includes('/wasm/') ||
    url.pathname.includes('/workers/') ||
    url.pathname.includes('/fonts/')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then(async (res) => {
          if (res.ok) await (await caches.open(CACHE_VERSION)).put(req, res.clone());
          return res;
        });
      })
    );
    return;
  }

  // Cache navigation under one canonical key, independent of slash and handoff/search params.
  const keyUrl = new URL(req.url);
  if (req.mode === 'navigate') {
    keyUrl.search = '';
    if (!keyUrl.pathname.endsWith('/') && !keyUrl.pathname.split('/').pop().includes('.')) keyUrl.pathname += '/';
  }
  const key = req.mode === 'navigate' ? keyUrl.href : req;
  event.respondWith(
    fetch(req)
      .then(async (res) => {
        if (res.ok) await (await caches.open(CACHE_VERSION)).put(key, res.clone());
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(key);
        if (cached) return cached;
        return new Response('This page is not ready offline. Reconnect once to make it available.', {status:503,headers:{'Content-Type':'text/plain'}});
      })
  );
});
