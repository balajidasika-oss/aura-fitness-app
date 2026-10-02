const CACHE_PREFIX = 'lifesync-shell-';
const CACHE_NAME = `${CACHE_PREFIX}__LIFESYNC_CACHE_VERSION__`;
const BUILT_ASSETS = "__LIFESYNC_PRECACHE_ASSETS__";
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/pwa-icon.svg',
  '/asanas/tadasana.svg',
  '/asanas/warrior-ii.svg',
  ...BUILT_ASSETS,
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/api' || url.pathname.startsWith('/api/')) return;

  const currentCache = caches.open(CACHE_NAME);
  if (request.mode === 'navigate' || url.pathname === '/manifest.webmanifest' || url.pathname === '/pwa-icon.svg') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await currentCache;
      return await cache.match(request) ?? cache.match('/index.html');
    }));
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      currentCache.then((cache) => cache.match(request).then((cached) => cached || fetch(request).then((response) => {
        if (!response.ok) return response;
        const copy = response.clone();
        return cache.put(request, copy).then(() => response);
      }))),
    );
  }
});
