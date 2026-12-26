// Service Worker: Ein kleiner Helfer zwischen Seite und Internet.
// Mit Internet holt er die neueste Version und legt eine Kopie ab.
// Ohne Internet zeigt er die abgelegte Kopie.
const CACHE = 'verskarten-v1';
const FILES = ['./', 'suren.js', 'player.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(file => new Request(file, {cache: 'reload'}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(newestOrSaved(request));
});

async function newestOrSaved(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, {ignoreSearch: true});
  try {
    // Bei sehr langsamem Internet nach 4 Sekunden die Kopie nehmen.
    const signal = saved ? AbortSignal.timeout(4000) : undefined;
    const response = await fetch(request.url, {cache: 'no-cache', signal});
    if (!response.ok) return saved || response;
    if (saved) await cache.put(request.url.split('?')[0], response.clone());
    return response;
  } catch {
    return saved || Response.error();
  }
}
