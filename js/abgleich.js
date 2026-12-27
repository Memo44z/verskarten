// ABGLEICH: Hält deinen Stand auf Handy und PC gleich, ohne eigenen Server.
//
// Der Stand liegt als „geheimer Gist“ (eine nicht gelistete Textdatei) in deinem eigenen GitHub-Konto.
// Du verbindest jedes Gerät einmal mit einem Schlüssel, der nur Gists lesen und schreiben darf.
// Der Schlüssel bleibt auf dem Gerät. Er steht nie im Lernstand und nie in einer Sicherung.
import {cleanState, pack, takeIn, whenSaved} from './speicher.js';
import {readStore, writeStore} from './werkzeug.js';

const linkKey = 'verskarten.abgleich';
const api = 'https://api.github.com';
const fileName = 'verskarten-stand.json';
const description = 'Verskarten: Lernstand (wird automatisch gespeichert)';

let link = {}; // {token, gist, last}
export const sync = {status: 'aus', message: ''}; // status: aus, bereit, läuft, wartet, fehler
let watcher = () => {};
let arrived = () => {}; // Es kam etwas Neues vom anderen Gerät.
const show = (status, message = '') => { sync.status = status; sync.message = message; watcher(); };
export const isLinked = () => Boolean(link.token && link.gist);
export const lastSync = () => link.last || 0;
export const watchSync = listener => { watcher = listener; };

// 1. ANFRAGEN AN GITHUB
class SyncError extends Error { constructor(kind, message) { super(message); this.kind = kind; } }
async function ask(path, {method = 'GET', body, token = link.token, keepalive = false} = {}) {
  let response;
  try {
    response = await fetch(api + path, {
      method, cache: 'no-store', keepalive,
      headers: {Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, ...(body ? {'Content-Type': 'application/json'} : {})},
      body: body && JSON.stringify(body),
    });
  } catch { throw new SyncError('offline', 'Gerade keine Verbindung. Der Abgleich holt das später nach.'); }
  if (response.ok) return response.json();
  if (response.status === 401) throw new SyncError('token', 'Der Schlüssel gilt nicht (mehr). Bitte verbinde dich neu.');
  if (response.status === 404) throw new SyncError('weg', 'Der gespeicherte Stand wurde bei GitHub nicht gefunden.');
  if (response.status === 403 || response.status === 429) {
    throw new SyncError(response.headers.get('x-ratelimit-remaining') === '0' ? 'offline' : 'token', response.headers.get('x-ratelimit-remaining') === '0' ? 'GitHub macht gerade eine Pause. Der Abgleich holt das später nach.' : 'Der Schlüssel darf keine Gists schreiben. Erstelle ihn mit dem Link oben neu.');
  }
  throw new SyncError('fehler', 'GitHub antwortet mit Fehler ' + response.status + '.');
}
async function readGist(gist) {
  const file = gist.files && gist.files[fileName];
  if (!file) return null;
  const text = file.truncated ? await (await fetch(file.raw_url, {cache: 'no-store'})).text() : file.content;
  try { return cleanState(JSON.parse(text)); } catch { return null; } // unlesbar: wird beim nächsten Speichern ersetzt
}
// Gleicher Inhalt ergibt immer den gleichen Text, egal in welcher Reihenfolge die Einträge stehen.
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value);
}

// 2. VERBINDEN: Gibt es schon einen Stand in deinem Konto? Sonst einen neuen anlegen.
export async function connect(input) {
  const token = input.trim();
  if (!/^(ghp_|github_pat_)[A-Za-z0-9_]{20,}$/.test(token)) throw new SyncError('token', 'Das sieht nicht wie ein Schlüssel aus. Er beginnt mit „github_pat_“ oder „ghp_“.');
  const found = [];
  for (let page = 1; page <= 5; page++) {
    const list = await ask('/gists?per_page=100&page=' + page, {token});
    found.push(...list.filter(gist => gist.files && gist.files[fileName]));
    if (list.length < 100) break;
  }
  // Haben zwei Geräte gleichzeitig einen angelegt, gilt für alle der ältere.
  found.sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  const gist = found[0] || await ask('/gists', {method: 'POST', token, body: {description, public: false, files: {[fileName]: {content: JSON.stringify(pack())}}}});
  link = {token, gist: gist.id, last: 0};
  writeStore(linkKey, link);
  show('bereit');
  await syncNow();
  if (sync.status === 'fehler') throw new SyncError('fehler', sync.message);
}
export function disconnect() {
  link = {};
  try { localStorage.removeItem(linkKey); } catch {}
  show('aus');
}

// 3. ABGLEICHEN: holen, zusammenführen, zurückschreiben. Doppelt schadet nicht, siehe merge() in speicher.js.
let running = false;
let again = false;
export async function syncNow({leaving = false} = {}) {
  if (!isLinked()) return;
  if (running) { again = true; return; }
  running = true;
  show('läuft');
  try {
    const remote = await readGist(await ask('/gists/' + link.gist));
    if (remote && takeIn(remote, {quiet: true})) arrived();
    const mine = pack();
    if (!remote || canonical(mine) !== canonical(pack(remote))) {
      const content = JSON.stringify(mine);
      await ask('/gists/' + link.gist, {method: 'PATCH', body: {files: {[fileName]: {content}}}, keepalive: leaving && content.length < 50000});
    }
    link.last = Date.now();
    writeStore(linkKey, link);
    show('bereit');
  } catch (error) {
    if (error.kind === 'weg') {
      // Der Gist wurde gelöscht: Mit demselben Schlüssel einen neuen anlegen.
      running = false;
      const {token} = link;
      link = {};
      try { await connect(token); } catch (e) { show('fehler', e.message); }
      return;
    }
    show(error.kind === 'offline' ? 'wartet' : 'fehler', error.message || 'Der Abgleich hat nicht geklappt.');
  } finally {
    running = false;
    if (again) { again = false; setTimeout(syncNow, 500); }
  }
}

// 4. VON SELBST: beim Öffnen, kurz nach jeder Änderung, beim Zurückkommen und sobald wieder Internet da ist
let timer;
export function setupSync(whenArrived) {
  arrived = whenArrived;
  const saved = readStore(linkKey);
  if (typeof saved.token === 'string' && typeof saved.gist === 'string') { link = saved; sync.status = 'bereit'; }
  whenSaved(() => {
    if (!isLinked()) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, 4000);
  });
  window.addEventListener('online', () => syncNow());
  document.addEventListener('visibilitychange', () => {
    if (!isLinked()) return;
    if (document.hidden) { clearTimeout(timer); syncNow({leaving: true}); }
    else if (Date.now() - lastSync() > 30000) syncNow();
  });
  if (isLinked()) setTimeout(syncNow, 800);
}
