const CACHE_PREFIX = 'nusakata-pwa-';
const STATIC_CACHE = `${CACHE_PREFIX}static-v1`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v1`;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const appRoot = new URL('./', self.registration.scope);
    const manifestResponse = await fetch(new URL('precache-manifest.json', appRoot), { cache: 'no-store' });
    if (!manifestResponse.ok) throw new Error('Unable to load the NusaKata offline asset list.');
    const manifest = await manifestResponse.json();
    const assets = Array.isArray(manifest.files) ? manifest.files : [];
    const requests = [appRoot.href, ...assets.map((file) => new URL(file, appRoot).href)];
    const cache = await caches.open(STATIC_CACHE);
    await cache.addAll([...new Set(requests)]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== STATIC_CACHE && name !== RUNTIME_CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const appRoot = new URL('./', self.registration.scope);
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(STATIC_CACHE);
          await cache.put(request, response.clone());
          await cache.put(appRoot.href, response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(request, { ignoreSearch: true })
          ?? await caches.match(appRoot.href);
        return cached ?? Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    const refresh = fetch(request).then(async (response) => {
      if (response.ok && response.type === 'basic') {
        const cache = await caches.open(RUNTIME_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    });
    if (cached) {
      event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
      return cached;
    }
    try {
      return await refresh;
    } catch {
      return Response.error();
    }
  })());
});
