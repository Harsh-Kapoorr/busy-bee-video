const CACHE_VERSION = 'localcut-v2';
const APP_SHELL = [
  '/',
  '/boot.js',
  '/manifest.webmanifest',
  '/favicon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then(async (cache) => {
        await cache.addAll(APP_SHELL);
        try {
          const res = await fetch('/sw-precache.json');
          if (res.ok) {
            const extraUrls = await res.json();
            if (Array.isArray(extraUrls)) {
              await Promise.all(
                extraUrls.map((u) =>
                  typeof u === 'string' ? cache.add(u).catch(() => {}) : Promise.resolve()
                )
              );
            }
          }
        } catch {
          // sw-precache.json is optional during dev server runs
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
      .then(() =>
        self.clients.matchAll({ type: 'window' }).then((clients) =>
          caches.open(CACHE_VERSION).then((cache) =>
            Promise.all(
              clients.map((client) => {
                try {
                  const u = new URL(client.url);
                  if (u.origin === self.location.origin) {
                    return cache.add(u.href).catch(() => {});
                  }
                } catch {
                  // ignore
                }
                return Promise.resolve();
              })
            )
          )
        )
      )
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for immutable hashed assets, wasm, workers, and fonts
  if (
    url.pathname.startsWith('/_astro/') ||
    url.pathname.startsWith('/wasm/') ||
    url.pathname.startsWith('/workers/') ||
    url.pathname.startsWith('/fonts/')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first with offline cache fallback for HTML pages & everything else same-origin
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('/')))
  );
});
