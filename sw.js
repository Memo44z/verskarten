// OFFLINE-HELFER (Service Worker): Er steht zwischen App und Internet und hat die ganze App als Kopie dabei.
//
// Die Kopie gehört immer zu einer Version. Beim Öffnen startet die App sofort aus der Kopie. Gibt es eine neue
// Version, wird sie im Hintergrund vollständig geladen und erst dann eingesetzt. So mischen sich nie alte und neue Dateien.
// WICHTIG: Bei jeder Änderung an der App die Version hochzählen, sonst kommt sie nicht auf den Geräten an.
const VERSION = '4.5.1';
const APP = 'verskarten-' + VERSION;
const TEXTS = 'verskarten-texte-2'; // arabischer Text, Bedeutung und die Wörter der Umschrift. Nach einer Änderung daran hier hochzählen.
const FILES = [
  './', 'stil.css', 'thema.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png',
  'daten/suren.js', 'daten/kurse.js', 'daten/seiten.js', 'daten/worte.js',
  'js/abgleich.js', 'js/anhoeren.js', 'js/app.js', 'js/aufgaben.js', 'js/aufnahme.js', 'js/buch.js', 'js/buehne.js', 'js/erinnerung.js', 'js/fenster.js',
  'js/gedaechtnis.js', 'js/geraet.js', 'js/leiste.js', 'js/lernen.js', 'js/mitlaufen.js', 'js/plan.js', 'js/runde.js', 'js/speicher.js', 'js/texte.js', 'js/vorlieben.js', 'js/wege.js', 'js/werkzeug.js',
  'js/seiten/bausteine.js', 'js/seiten/einrichten.js', 'js/seiten/heute.js', 'js/seiten/hoeren.js', 'js/seiten/lernen.js', 'js/seiten/mehr.js',
  'js/seiten/notizen.js', 'js/seiten/stand.js', 'js/seiten/statistik.js',
  'schrift/amiri-quran.woff2', 'schrift/gentium-latin.woff2', 'schrift/gentium-latin-ext.woff2',
];
const textFiles = ['texte/', 'zeiten/umschrift/'].flatMap(folder => Array.from({length: 114}, (_, i) => folder + String(i + 1).padStart(3, '0') + '.json'));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP);
    // ?v=… umgeht Zwischenspeicher unterwegs. Abgelegt wird unter der normalen Adresse.
    await Promise.all(FILES.map(async file => {
      const response = await fetch(file + '?v=' + VERSION, {cache: 'reload'});
      if (!response.ok) throw new Error(file + ' fehlt');
      await cache.put(file, response);
    }));
    // Beim Umstieg von den ersten Versionen gibt es noch keinen Knopf „Laden“. Dann gleich übernehmen.
    const names = await caches.keys();
    if (names.some(name => /^verskarten-v\d+$/.test(name))) await self.skipWaiting();
  })());
});
self.addEventListener('message', event => {
  if (event.data === 'aktualisieren') self.skipWaiting();
  if (event.data === 'texte') event.waitUntil(saveTexts()); // meldet die App bei jedem Start
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('verskarten-') && name !== APP && name !== TEXTS) await caches.delete(name);
    await self.clients.claim();
  })());
});
// Alle Texte nach und nach ablegen, damit auch neue Suren offline gehen.
// Bricht das ab, zum Beispiel ohne Internet, geht es beim nächsten Start an der gleichen Stelle weiter.
let saving = false;
async function saveTexts() {
  if (saving) return;
  saving = true;
  try {
    const cache = await caches.open(TEXTS);
    if ((await cache.keys()).length < textFiles.length) {
      const open = [...textFiles];
      // Sechs Dateien gleichzeitig: Jede Reihe nimmt sich die nächste, bis keine mehr da ist.
      const row = async () => { while (open.length) { const file = open.shift(); if (!await cache.match(file)) await cache.add(file); } };
      await Promise.all(Array.from({length: 6}, row));
    }
  } catch {} finally { saving = false; }
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request));
});
async function answer(request) {
  if (/\/(texte|umschrift)\//.test(request.url)) {
    const cache = await caches.open(TEXTS);
    const saved = await cache.match(request);
    if (saved) return saved;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  }
  const cache = await caches.open(APP);
  // Die Startseite heißt immer gleich, egal was hinter ? steht.
  const saved = await cache.match(request.mode === 'navigate' ? './' : request, {ignoreSearch: true});
  return saved || fetch(request);
}
