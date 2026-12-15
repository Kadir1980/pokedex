/* Pokédex offline cache.
   The page and files.json are fetched network-first (with a short timeout, so a weak
   signal never blocks the app); every other file is requested with ?v=<content hash>
   and served cache-first. */
const CACHE = 'pdx-files';
const SHELL = ['./', 'index.html', 'files.json', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png'];
const WAIT_MS = 3500;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Fresh copy when the network answers in time, otherwise the saved copy. An error page (a 404 or 5xx while
// GitHub Pages deploys) counts as no answer when a saved copy exists.
function networkFirst(e, key) {
  const url = new URL(key, self.location).href;
  const net = fetch(url, { cache: 'no-cache' });
  // saving the fresh copy may finish after the page got the saved one, so the event stays alive for it here
  e.waitUntil(net.then((r) => (r.ok ? caches.open(CACHE).then((c) => c.put(key, r.clone())) : null)).catch(() => {}));
  const saved = () => caches.match(key).then((hit) => hit || (key === 'index.html' ? caches.match('./') : undefined));
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (r) => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => saved().then(finish), WAIT_MS);
    net.then((r) => {
      clearTimeout(timer);
      if (r.ok) return finish(r);
      return saved().then((hit) => finish(hit || r));
    }).catch(() => {
      clearTimeout(timer);
      saved().then((hit) => (hit ? finish(hit) : done || reject(new Error('offline'))));
    });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (req.mode === 'navigate' || path.endsWith('/') || path.endsWith('/index.html')) {
    e.respondWith(networkFirst(e, 'index.html'));
    return;
  }
  if (path.endsWith('/files.json') || path.endsWith('/manifest.webmanifest')) {
    e.respondWith(networkFirst(e, path.endsWith('files.json') ? 'files.json' : 'manifest.webmanifest'));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok && url.searchParams.has('v')) {
      const cp = r.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(req, cp)));
    }
    return r;
  })));
});
