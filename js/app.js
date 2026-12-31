// APP: Startet alles und zeigt zur Adresse die passende Seite.
import {loadLink, setupSync} from './abgleich.js';
import {forgetWatchers, playing, setupPlayer, stop} from './anhoeren.js';
import {handleKey, stageOpen} from './buehne.js';
import {closeWindow, toast} from './fenster.js';
import {watchInstall} from './geraet.js';
import {offerToPlay, setupBar} from './leiste.js';
import {exercisePage, leaveRun, setNavigation} from './runde.js';
import {todayPage} from './seiten/heute.js';
import {learnPage} from './seiten/lernen.js';
import {listenPage} from './seiten/hoeren.js';
import {statePage} from './seiten/stand.js';
import {statisticsPage} from './seiten/statistik.js';
import {namesPage} from './namen.js';
import {namesOverview} from './seiten/namen.js';
import {notesPage} from './seiten/notizen.js';
import {morePage, version} from './seiten/mehr.js';
import {duaPage} from './seiten/duas.js';
import {hadithPage} from './seiten/hadithe.js';
import {specialPage} from './seiten/besondere.js';
import {readingOverview} from './seiten/schrift.js';
import {readingPage} from './schrift.js';
import {setupPage} from './seiten/einrichten.js';
import {loadState, state, watchOtherWindows} from './speicher.js';
import {language, t} from './sprache.js';
import {loadPrefs} from './vorlieben.js';
import {isExercise, pageAbove, readAddress, translateOld} from './wege.js';
import {dayNumber, drawing, element, make} from './werkzeug.js';

// Jede Seite ist eine Funktion. Sie bekommt den Weg und gibt zurück:
// {title, sub, nodes, ready}   ready läuft, sobald die Seite zu sehen ist. bare = ohne Kopfzeile
const pages = {
  heute: todayPage, lernen: learnPage, hoeren: listenPage, stand: statePage, statistik: statisticsPage,
  notizen: notesPage, besondere: specialPage, hadithe: hadithPage, duas: duaPage, namen: namesOverview, schrift: readingOverview, mehr: morePage, einrichten: setupPage,
};
const sections = [ // Leiste unten (Handy) oder links (PC). wide = nur am PC, auf dem Handy über die Startseite
  {page: 'heute', hash: '#', name: 'Heute'}, {page: 'lernen', hash: '#lernen', name: 'Lernen'}, {page: 'hoeren', hash: '#hoeren', name: 'Anhören', wide: true},
  {page: 'stand', hash: '#stand', name: 'Stand'}, {page: 'statistik', hash: '#statistik', name: 'Statistik'}, {page: 'notizen', hash: '#notizen', name: 'Notizen'},
  {page: 'mehr', hash: '#mehr', name: 'Einstellungen', wide: true},
];

// 1. SEITE WECHSELN
const trail = [];     // die Seiten, über die du hierher gekommen bist
const positions = {}; // wie weit du auf jeder Seite gescrollt hattest
let replacing = false;
export function go(hash, replace = false) {
  if (replace && trail[trail.length - 2] === hash) return history.back();
  if ((location.hash || '#') === hash) return route();
  replacing = replace;
  if (replace) location.replace(hash);
  else location.hash = hash;
}
function back() {
  if (trail.length > 1) history.back();
  else go(pageAbove(location.hash), true);
}
function route() {
  const hash = location.hash || '#';
  const way = readAddress(hash);
  if (!way) return location.replace(translateOld(hash) || '#');
  if (hash === '#' && isBrandNew()) return location.replace('#einrichten');
  const old = trail[trail.length - 1];
  if (old !== undefined) positions[old] = window.scrollY;
  const returning = trail.length > 1 && trail[trail.length - 2] === hash;
  if (returning || replacing) trail.pop();
  if (trail[trail.length - 1] !== hash) trail.push(hash);
  replacing = false;
  leaveRun();
  if (!keepsPlaying(way)) stop();
  closeWindow();
  show(way, hash, old !== undefined);
  window.scrollTo(0, returning ? positions[hash] || 0 : 0);
}
// Beim Wechseln der Seite läuft die Rezitation weiter, außer du startest eine Übung oder öffnest eine andere Sure.
const keepsPlaying = way => playing && !playing.once && !isExercise(way) && way.page !== 'einrichten' && !(way.page === 'hoeren' && way.sura && way.sura !== playing.sura);
const isBrandNew = () => state.profile.t === undefined && !Object.keys(state.verses).length && !Object.keys(state.days).length;

function show(way, hash, moveFocus) {
  forgetWatchers();
  offerToPlay(null);
  const exercise = isExercise(way);
  const page = way.lesson ? readingPage(way, back, go) : way.names ? namesPage(way, back, go) : exercise ? exercisePage(way, back) : pages[way.page](way, go, back);
  document.body.classList.remove('loading');
  document.body.classList.toggle('exercise', exercise);
  document.body.classList.toggle('focus', way.page === 'einrichten'); // beim Einrichten lenkt keine Leiste ab
  element('bar').hidden = exercise || Boolean(page.bare);
  element('heading').textContent = page.title;
  element('sub').textContent = page.sub || '';
  element('back').hidden = sections.some(s => s.hash === hash);
  element('page').replaceChildren(...page.nodes);
  for (const link of element('tabs').querySelectorAll('a')) {
    if (link.dataset.page === way.page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = page.bare ? 'Verskarten' : t(page.title) + ' · Verskarten';
  if (moveFocus && !exercise) {
    const heading = page.bare ? element('page').querySelector('h1') : element('heading');
    if (heading) { heading.tabIndex = -1; heading.focus({preventScroll: true}); }
  }
  if (page.ready) page.ready();
}
// Dieselbe Seite neu zeichnen, zum Beispiel wenn vom anderen Gerät etwas Neues kam. Nie mitten in einer Übung oder beim Schreiben.
function refresh() {
  const active = document.activeElement;
  if (stageOpen() || element('window').open || /^#(notizen\/|einrichten|mehr|hoeren\/)/.test(location.hash) || (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return;
  const {scrollY} = window;
  show(readAddress(location.hash || '#'), location.hash || '#', false);
  window.scrollTo(0, scrollY);
}

// 2. START
loadPrefs();
loadState();
loadLink();
setupPlayer();
setupBar();
setNavigation(go);
element('back').onclick = back;
element('skip').onclick = event => { event.preventDefault(); element('page').tabIndex = -1; element('page').focus(); };
element('back').append(drawing('zurueck'));
element('tabs').append(make('a', {class: 'brand', href: '#'}, make('span', {class: 'star full'}), 'Verskarten'),
  ...sections.map(s => make('a', {href: s.hash, class: s.wide ? 'wideOnly' : '', data: {page: s.page}}, drawing(s.page), s.name)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && stageOpen() && !element('window').open) back();
  else handleKey(event);
});
history.scrollRestoration = 'manual';
window.addEventListener('hashchange', route);
watchInstall(refresh);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', loadPrefs);
// NEUER TAG: Um 0:00 Uhr wechseln Datum, Tagesplan und der Vers oder Hadith am Tag, auch wenn die App gerade offen ist.
// Schläft das Gerät um Mitternacht, schläft auch der Wecker. Dann passiert es beim nächsten Öffnen.
let shownDay = dayNumber();
function checkDay() {
  if (document.hidden || shownDay === dayNumber()) return;
  shownDay = dayNumber();
  refresh();
}
function waitForMidnight() {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  setTimeout(() => { checkDay(); waitForMidnight(); }, midnight - now + 500);
}
document.addEventListener('visibilitychange', checkDay);
waitForMidnight();
route();
watchOtherWindows(refresh);
setupSync(() => { refresh(); if (!stageOpen()) toast('Neues von deinem anderen Gerät ist da.'); }, message => toast(message, 'Anmelden', () => go('#mehr')));

// 3. OFFLINE UND NEUE VERSIONEN: Der Helfer in sw.js speichert die App auf dem Gerät.
//    Eine neue Version lädt er im Hintergrund und setzt sie ein. Danach lädt sich diese Seite neu, sobald es niemanden stört.
const versionKey = 'verskarten.version';
function sayVersion() {
  let last = null;
  try { last = localStorage.getItem(versionKey); localStorage.setItem(versionKey, version); } catch {}
  if (last && last !== version) toast('Verskarten ist jetzt auf Version ' + version + '.');
}
function isBusy() { // mitten in einer Übung, beim Anhören, Schreiben oder Einrichten
  const active = document.activeElement;
  return stageOpen() || Boolean(playing) || element('window').open || /^#(einrichten|notizen\/)/.test(location.hash) || Boolean(active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
}
if ('serviceWorker' in navigator) {
  sayVersion();
  let hadHelper = Boolean(navigator.serviceWorker.controller);
  let renewed = false; // Die neue Version ist eingesetzt, nur diese Seite ist noch alt.
  const renew = () => { if (renewed && !isBusy()) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadHelper) { hadHelper = true; return; } // der allererste Besuch
    renewed = true;
    if (isBusy()) toast('Eine neue Version ist da.', 'Laden', () => location.reload());
    renew();
  });
  window.addEventListener('hashchange', renew); // spätestens beim nächsten Seitenwechsel
  navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(registration => {
    // Wer die App lange offen lässt, bekommt neue Versionen beim Zurückkommen.
    document.addEventListener('visibilitychange', () => { renew(); if (!document.hidden) registration.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.ready.then(registration => registration.active.postMessage(language === 'de' ? 'texte' : 'texte/' + language));
}
