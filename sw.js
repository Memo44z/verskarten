// Service Worker: Ein kleiner Helfer zwischen Seite und Internet.
// Mit Internet holt er die neueste Version und legt eine Kopie ab.
// Ohne Internet zeigt er die abgelegte Kopie.
//
// ?v=3 ist die Versionsnummer. Bei größeren Umbauten hier und in index.html hochzählen,
// damit bei langsamem Internet nie alte und neue Dateien gemischt werden.
const CACHE = 'verskarten-v3';
const FILES = [
  './', 'style.css?v=3', 'suren.js?v=3', 'werkzeug.js?v=3', 'lernen.js?v=3', 'anhoeren.js?v=3',
  'methoden.js?v=3', 'notizen.js?v=3', 'statistik.js?v=3', 'seiten.js?v=3', 'app.js?v=3',
  'manifest.webmanifest', 'icon-180.png', 'icon-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(file => new Request(file, {cache: 'reload'}))))
      .then(() => self.skipWaiting())
  );
});

// Alte Kopien aufräumen. Dein Lernstand liegt woanders und bleibt erhalten.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('verskarten-') && name !== CACHE) await caches.delete(name);
    }
    const keep = FILES.map(file => new URL(file, self.registration.scope).href);
    const cache = await caches.open(CACHE);
    for (const request of await cache.keys()) if (!keep.includes(request.url)) await cache.delete(request);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(newestOrSaved(request));
});

async function newestOrSaved(request) {
  const cache = await caches.open(CACHE);
  // Die Startseite heißt immer gleich, egal was hinter ? steht.
  const address = request.mode === 'navigate' ? self.registration.scope : request.url;
  const saved = await cache.match(address);
  try {
    // Bei sehr langsamem Internet nach 4 Sekunden die Kopie nehmen.
    const signal = saved ? AbortSignal.timeout(4000) : undefined;
    const response = await fetch(address, {cache: 'no-cache', signal});
    if (!response.ok) return saved || response;
    await cache.put(address, response.clone());
    return response;
  } catch {
    return saved || Response.error();
  }
}
