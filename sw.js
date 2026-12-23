// Keeps a copy of the app on the phone so it opens offline. Entries are never touched here.
const NAME = 'rupeecue-13', OCR = 'rupeecue-ocr-1', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'pdf.min.js', 'pdf.worker.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('rupeecue-') && n !== OCR && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Receipt reader: large and never changes, so it is downloaded once, the first time it is needed.
  if (/\/(ocr[\w.-]*\.js|eng\.traineddata\.gz)$/.test(new URL(e.request.url).pathname)) return e.respondWith((async () => {
    const box = await caches.open(OCR), had = await box.match(e.request);
    if (had) return had;
    const r = await fetch(e.request); if (r.ok) e.waitUntil(box.put(e.request, r.clone())); return r;
  })());
  // Newest version when online, saved copy when offline or slow.
  e.respondWith((async () => {
    const cache = await caches.open(NAME), saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh, new Promise(ok => setTimeout(() => ok(saved), 1500))]).catch(() => saved);
  })());
});
