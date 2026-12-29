// ABGLEICH: Hält deinen Stand auf Handy und PC gleich.
//
// Der Stand liegt an einem Ort, den alle deine Geräte erreichen: in deinem Konto (konto.js) oder bei GitHub (github.js).
// Beide Orte können dasselbe: read() holt den Stand, write() legt ihn ab. Was dazwischen passiert, steht hier.
// Der Zugang (link) bleibt auf dem Gerät. Er steht nie im Lernstand und nie in einer Sicherung.
import * as github from './github.js';
import * as konto from './konto.js';
import {cleanState, forgetHere, pack, takeIn, whenSaved} from './speicher.js';
import {readStore, writeStore} from './werkzeug.js';

const places = {github, konto};
const linkKey = 'verskarten.abgleich';
let link = {}; // {place, last, version, …}   place = github oder konto, last = Uhrzeit des letzten Abgleichs, version = welcher Stand dort lag, dazu der Zugang
export const sync = {status: 'aus', message: ''}; // status: aus, bereit, läuft, wartet, fehler
let watcher = () => {};
let arrived = () => {}; // Es kam etwas Neues vom anderen Gerät.
let lost = () => {};    // Die Anmeldung gilt nicht mehr.
const show = (status, message = '') => { sync.status = status; sync.message = message; watcher(); };
export const isLinked = () => Boolean(link.place);
export const accountMail = () => link.place === 'konto' ? link.mail : '';
export const lastSync = () => link.last || 0;
export const watchSync = listener => { watcher = listener; };

// 1. VERBINDEN UND TRENNEN
async function start(place, access) {
  link = {...access, place, last: 0};
  writeStore(linkKey, link);
  show('bereit');
  await syncNow();
  if (sync.status === 'fehler') throw new Error(sync.message);
}
export const connectGithub = async input => start('github', await github.connect(input));
export const signIn = async (mail, password) => start('konto', await konto.signIn(mail, password));
export const signUp = async (mail, password) => start('konto', await konto.signUp(mail, password));
export function disconnect() {
  link = {};
  konto.forgetPass();
  try { localStorage.removeItem(linkKey); } catch {}
  show('aus');
}
// Abmelden an einem Gerät, das auch andere benutzen: Der Stand bleibt im Konto und verschwindet hier. Antwort: Hat es geklappt?
export async function leaveNoTrace() {
  await running;
  await syncNow();
  if (sync.status !== 'bereit') return false; // Erst muss alles im Konto sein, sonst ginge etwas verloren.
  disconnect();
  forgetHere();
  return true;
}
export async function removeAccount(password) {
  await konto.removeAccount(link, password);
  disconnect();
}

// 2. ABGLEICHEN: holen, zusammenführen, zurückschreiben. Doppelt schadet nicht, siehe merge() in speicher.js.
const parse = text => { try { return cleanState(JSON.parse(text)); } catch { return null; } }; // unlesbar: wird beim nächsten Speichern ersetzt
// Gleicher Inhalt ergibt immer den gleichen Text, egal in welcher Reihenfolge die Einträge stehen.
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value);
}
let running = null; // der Abgleich, der gerade läuft
let again = false;
let tooLate = 0; // so oft hintereinander war ein anderes Gerät schneller
export function syncNow(options = {}) {
  if (!isLinked()) return;
  if (running) { again = true; return running; }
  running = exchange(options).finally(() => {
    running = null;
    if (again) { again = false; setTimeout(syncNow, 500); }
  });
  return running;
}
async function exchange({leaving = false}) {
  tried = Date.now();
  const mine = link; // Meldest du dich währenddessen ab, gehört das Ergebnis nicht mehr hierher.
  const place = places[mine.place];
  show('läuft');
  try {
    const there = await place.read(mine);
    if (link !== mine) return;
    const remote = there && parse(there.text);
    if (remote && takeIn(remote, {quiet: true})) arrived();
    const all = pack();
    let version = there && there.version;
    if (!remote || canonical(all) !== canonical(pack(remote))) version = await place.write(mine, JSON.stringify(all), {version: there && there.version, leaving});
    if (link !== mine) return;
    tooLate = 0;
    mine.last = Date.now();
    mine.version = version;
    writeStore(linkKey, mine);
    show('bereit');
  } catch (error) {
    if (link !== mine) return;
    // Ein anderes Gerät war schneller: gleich noch einmal von vorn. Nach fünf Versuchen warten wir auf die nächste Gelegenheit.
    if (error.kind === 'neuer') { again = ++tooLate < 5; if (!again) tooLate = 0; return show(again ? 'bereit' : 'wartet'); }
    if (error.kind === 'token' && mine.place === 'konto') {
      disconnect();
      show('aus', error.message);
      return lost(error.message);
    }
    show(error.kind === 'offline' ? 'wartet' : 'fehler', error.message || 'Der Abgleich hat nicht geklappt.');
  }
}

// 3. VON SELBST: beim Öffnen, kurz nach jeder Änderung, beim Zurückkommen, sobald wieder Internet da ist,
//    und solange die App zu sehen ist alle paar Sekunden: Lernst du am Handy, zieht der offene PC von selbst nach.
const lookEvery = 8000;
const slowly = 60000; // bei GitHub und nach einem Fehler
async function look() {
  if (!isLinked() || running || document.hidden || navigator.onLine === false) return;
  const mine = link;
  const {peek} = places[mine.place];
  if (!peek || sync.status !== 'bereit') {
    if (Date.now() - tried >= slowly) syncNow();
    return;
  }
  try {
    const version = await peek(mine);
    if (link !== mine || running) return;
    if (version !== mine.version) syncNow();
    else mine.last = Date.now();
  } catch { if (link === mine) syncNow(); } // Der Abgleich sagt, was los ist.
}
let tried = 0;
const comeBack = () => { if (!document.hidden && isLinked() && Date.now() - tried > 2000) syncNow(); };
let timer;
// Zuerst laufen lassen, damit schon die erste Seite weiß, ob du angemeldet bist.
export function loadLink() {
  const saved = readStore(linkKey);
  if (saved.token && saved.gist && !saved.place) saved.place = 'github'; // so gespeichert bis Version 5.2
  if (places[saved.place]) { link = saved; sync.status = 'bereit'; }
}
export function setupSync(whenArrived, whenLost) {
  arrived = whenArrived;
  lost = whenLost;
  whenSaved(() => {
    if (!isLinked()) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, 1500);
  });
  window.addEventListener('online', () => syncNow());
  document.addEventListener('visibilitychange', () => {
    if (!isLinked()) return;
    if (document.hidden) { clearTimeout(timer); syncNow({leaving: true}); }
    else comeBack();
  });
  window.addEventListener('focus', comeBack);
  setInterval(look, lookEvery);
  // Im anderen Fenster an- oder abgemeldet: Das gilt auch hier.
  window.addEventListener('storage', event => {
    if (event.key !== linkKey) return;
    const other = readStore(linkKey);
    if (!places[other.place]) { link = {}; konto.forgetPass(); return show('aus'); }
    if (link.place === other.place && link.person === other.person && link.gist === other.gist) return Object.assign(link, other);
    link = other;
    show('bereit');
  });
  if (isLinked()) setTimeout(syncNow, 800);
}
