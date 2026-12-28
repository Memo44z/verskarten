// GITHUB: Der Stand liegt als „geheimer Gist“ (eine nicht gelistete Textdatei) in deinem eigenen GitHub-Konto.
// Du verbindest jedes Gerät einmal mit einem Schlüssel, der nur Gists lesen und schreiben darf.
import {send, SyncError} from './netz.js';

const api = 'https://api.github.com/gists';
const fileName = 'verskarten-stand.json';
const description = 'Verskarten: Lernstand (wird automatisch gespeichert)';

async function ask(path, token, options = {}) {
  const response = await send(api + path, {...options, headers: {Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token}});
  if (response.ok) return response.json();
  if (response.status === 404) return null;
  if (response.status === 401) throw new SyncError('token', 'Der Schlüssel gilt nicht (mehr). Bitte verbinde dich neu.');
  if (response.status === 403 || response.status === 429) {
    if (response.headers.get('x-ratelimit-remaining') === '0') throw new SyncError('offline', 'GitHub macht gerade eine Pause. Der Abgleich holt das später nach.');
    throw new SyncError('token', 'Der Schlüssel darf keine Gists schreiben. Erstelle ihn mit dem Link oben neu.');
  }
  throw new SyncError('fehler', 'GitHub antwortet mit Fehler ' + response.status + '.');
}
// Gibt es schon einen Stand in deinem Konto? Sonst einen neuen anlegen.
async function findGist(token) {
  const found = [];
  for (let page = 1; page <= 5; page++) {
    const list = await ask('?per_page=100&page=' + page, token) || [];
    found.push(...list.filter(gist => gist.files && gist.files[fileName]));
    if (list.length < 100) break;
  }
  // Haben zwei Geräte gleichzeitig einen angelegt, gilt für alle der ältere.
  found.sort((a, b) => a.created_at < b.created_at ? -1 : 1);
  const gist = found[0] || await ask('', token, {method: 'POST', body: {description, public: false, files: {[fileName]: {content: '{}'}}}});
  if (!gist) throw new SyncError('token', 'Der Schlüssel darf keine Gists schreiben. Erstelle ihn mit dem Link oben neu.');
  return gist.id;
}
export async function connect(input) {
  const token = input.trim();
  if (!/^(ghp_|github_pat_)[A-Za-z0-9_]{20,}$/.test(token)) throw new SyncError('token', 'Das sieht nicht wie ein Schlüssel aus. Er beginnt mit „github_pat_“ oder „ghp_“.');
  return {token, gist: await findGist(token)};
}

// Den Stand holen und ablegen. link = {token, gist}
export async function read(link) {
  let gist = await ask('/' + link.gist, link.token);
  if (!gist) { // Der Gist wurde gelöscht: Mit demselben Schlüssel einen neuen anlegen.
    link.gist = await findGist(link.token);
    gist = await ask('/' + link.gist, link.token);
  }
  const file = gist && gist.files && gist.files[fileName];
  if (!file) return null;
  return {text: file.truncated ? await (await send(file.raw_url)).text() : file.content};
}
export async function write(link, text, {leaving}) {
  await ask('/' + link.gist, link.token, {method: 'PATCH', body: {files: {[fileName]: {content: text}}}, keepalive: leaving && text.length < 50000});
}
