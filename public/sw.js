/*
 * Offline copy of the app. Pages come from the network first, so a new
 * release shows up on the next visit; the cache answers only when the network
 * does not. Files under /_astro/ carry a content hash in their name and never
 * change, so those come from the cache first. CVs are never here: they live
 * in localStorage and this file cannot read them.
 */
const CACHE = 'app-v1';
/* Many hosts send a Vary header. Our files do not depend on the request, so a
 * stored copy is the right answer whatever headers it was fetched with. */
const MATCH = { ignoreVary: true };

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

const isOurs = (url) => new URL(url).origin === self.location.origin;

/* The first visit loads its files before this worker exists. App.svelte sends
 * the list, which also tells us which hashed files are still in use. */
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'keep') return;
  const urls = [...new Set(event.data.urls)].filter(isOurs);
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.allSettled(urls.map(async (url) => (await cache.match(url, MATCH)) ?? cache.add(url)));
      const stale = (await cache.keys()).filter((r) => r.url.includes('/_astro/') && !urls.includes(r.url));
      await Promise.all(stale.map((request) => cache.delete(request)));
    }),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !isOurs(request.url)) return;
  const hashed = request.url.includes('/_astro/');
  event.respondWith(hashed ? cacheFirst(request) : networkFirst(request));
});

async function cacheFirst(request) {
  return (await caches.match(request, MATCH)) ?? store(request, await fetch(request));
}

async function networkFirst(request) {
  try {
    return await store(request, await fetch(request));
  } catch (error) {
    const cached = await caches.match(request, MATCH);
    if (cached) return cached;
    throw error;
  }
}

async function store(request, response) {
  if (response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}
