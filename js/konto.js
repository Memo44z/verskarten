// KONTO: Anmelden mit E-Mail und Passwort. Der Stand liegt dann in einer Datenbank bei Firebase, einem Dienst von Google.
//
// So bleibt ein Gerät angemeldet, ohne dass das Passwort gespeichert wird: Beim Anmelden gibt Firebase dem Gerät einen
// Ausweis (refresh). Damit holt es sich immer wieder eine Eintrittskarte (pass), die nur eine Stunde gilt.
// Mit der Eintrittskarte darf es an genau einen Eintrag der Datenbank: den eigenen. Das prüft Firebase, siehe firestore.rules.
import {firebase} from '../daten/konto.js';
import {send, SyncError} from './netz.js';
import {language} from './sprache.js';

const accounts = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const renewal = 'https://securetoken.googleapis.com/v1/token';
const documents = 'projects/' + firebase.projectId + '/databases/(default)/documents';
const database = 'https://firestore.googleapis.com/v1/' + documents;
export const hasAccounts = Boolean(firebase.apiKey && firebase.projectId);
export const shortestPassword = 8;

// 1. FEHLER VON FIREBASE in verständliche Sätze übersetzen
const wrongLogin = 'E-Mail oder Passwort stimmt nicht.';
const problems = {
  INVALID_LOGIN_CREDENTIALS: wrongLogin, EMAIL_NOT_FOUND: wrongLogin, INVALID_PASSWORD: wrongLogin,
  EMAIL_EXISTS: 'Für diese E-Mail gibt es schon ein Konto. Melde dich damit an.',
  INVALID_EMAIL: 'Das ist keine gültige E-Mail-Adresse.', MISSING_EMAIL: 'Das ist keine gültige E-Mail-Adresse.',
  WEAK_PASSWORD: 'Das Passwort ist zu einfach. Nimm ein längeres.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Das Passwort ist zu einfach. Nimm ein längeres.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Zu viele Versuche. Warte ein paar Minuten.',
  ADMIN_ONLY_OPERATION: 'Neue Konten sind gerade nicht möglich.', OPERATION_NOT_ALLOWED: 'Neue Konten sind gerade nicht möglich.',
  USER_DISABLED: 'Dieses Konto ist gesperrt.',
};
async function askAccounts(action, body, headers) {
  const response = await send(accounts + action + '?key=' + firebase.apiKey, {method: 'POST', body, headers});
  if (response.ok) return response.json();
  const {error} = await response.json().catch(() => ({}));
  const code = /^[A-Z_]*/.exec(error && error.message || '')[0]; // zum Beispiel „WEAK_PASSWORD : Password should be …“
  throw new SyncError('fehler', problems[code] || 'Die Anmeldung antwortet mit Fehler ' + response.status + '.');
}

// 2. ANMELDEN UND KONTO ANLEGEN: Antwort ist der Ausweis für dieses Gerät.
let pass = null; // {token, person, until}: die Eintrittskarte, nur im Arbeitsspeicher
function keepPass(token, person, seconds) {
  pass = {token, person, until: Date.now() + (seconds - 60) * 1000};
}
async function enter(action, mail, password) {
  const answer = await askAccounts(action, {email: mail.trim(), password, returnSecureToken: true});
  keepPass(answer.idToken, answer.localId, Number(answer.expiresIn));
  return {refresh: answer.refreshToken, person: answer.localId, mail: answer.email};
}
export const signIn = (mail, password) => enter('signInWithPassword', mail, password);
export function signUp(mail, password) {
  if (password.length < shortestPassword) throw new SyncError('fehler', 'Nimm mindestens ' + shortestPassword + ' Zeichen.');
  return enter('signUp', mail, password);
}
export async function sendNewPassword(mail) {
  await askAccounts('sendOobCode', {requestType: 'PASSWORD_RESET', email: mail.trim()}, {'X-Firebase-Locale': language}).catch(error => {
    if (error.message !== wrongLogin) throw error; // Ob es zu dieser E-Mail ein Konto gibt, verraten wir nicht.
  });
}
// Das Konto und alles, was dazu gespeichert ist, löschen. Das Passwort wird noch einmal gebraucht.
export async function removeAccount(link, password) {
  await signIn(link.mail, password);
  await askDatabase(link, entryOf(link), {method: 'DELETE'});
  await askAccounts('delete', {idToken: pass.token});
  pass = null;
}
export function forgetPass() { pass = null; }

// 3. EINTRITTSKARTE: Ist sie abgelaufen, mit dem Ausweis eine neue holen.
async function passFor(link) {
  if (pass && pass.person === link.person && pass.until > Date.now()) return pass.token;
  const response = await send(renewal + '?key=' + firebase.apiKey, {method: 'POST', body: {grant_type: 'refresh_token', refresh_token: link.refresh}});
  if (response.status === 400) throw new SyncError('token', 'Deine Anmeldung gilt nicht mehr. Bitte melde dich neu an.'); // Passwort geändert oder Konto gelöscht
  if (!response.ok) throw new SyncError('offline', 'Firebase macht gerade eine Pause. Der Abgleich holt das später nach.');
  const answer = await response.json();
  link.refresh = answer.refresh_token;
  keepPass(answer.id_token, answer.user_id, Number(answer.expires_in));
  return pass.token;
}

// 4. DATENBANK: Den Stand holen und ablegen. link = {refresh, person, mail}
const entryOf = link => '/stand/' + link.person;
async function askDatabase(link, path, options = {}) {
  const response = await send(database + path, {...options, headers: {Authorization: 'Bearer ' + await passFor(link)}});
  if (response.ok || response.status === 404) return response;
  const {error} = await response.json().catch(() => ({}));
  if (response.status === 409 || (error && error.status === 'FAILED_PRECONDITION')) throw new SyncError('neuer', '');
  if (response.status === 401) { pass = null; throw new SyncError('offline', 'Firebase macht gerade eine Pause. Der Abgleich holt das später nach.'); }
  if (response.status === 429 || response.status >= 500) throw new SyncError('offline', 'Firebase macht gerade eine Pause. Der Abgleich holt das später nach.');
  throw new SyncError('fehler', 'Die Datenbank antwortet mit Fehler ' + response.status + '.');
}
// version = Uhrzeit der letzten Änderung in der Datenbank. Damit merken wir beim Ablegen, ob inzwischen ein anderes Gerät da war.
export async function read(link) {
  const response = await askDatabase(link, entryOf(link));
  if (response.ok) {
    const entry = await response.json();
    return {text: entry.fields && entry.fields.stand ? entry.fields.stand.stringValue : '', version: entry.updateTime};
  }
  // Der Eintrag war schon einmal da und fehlt jetzt: Wurde das Konto auf einem anderen Gerät gelöscht? Eine neue Eintrittskarte klärt das.
  if (link.last) { pass = null; await passFor(link); }
  return null;
}
// Nur nachsehen, ob sich etwas geändert hat: Das Feld „neu“ gibt es nicht, darum kommt bloß die Uhrzeit und nicht der ganze Stand.
export async function peek(link) {
  const response = await askDatabase(link, entryOf(link) + '?mask.fieldPaths=neu');
  return response.ok ? (await response.json()).updateTime : null;
}
export async function write(link, text, {version, leaving}) {
  if (new Blob([text]).size > 990000) throw new SyncError('fehler', 'Dein Stand ist zu groß für das Konto. Kürze lange Notizen.');
  const response = await askDatabase(link, ':commit', {
    method: 'POST', keepalive: leaving && text.length < 50000,
    body: {writes: [{
      update: {name: documents + entryOf(link), fields: {stand: {stringValue: text}}},
      currentDocument: version ? {updateTime: version} : {exists: false}, // nur, wenn dort noch das liegt, was wir eben geholt haben
    }]},
  });
  const {writeResults, commitTime} = await response.json();
  return writeResults && writeResults[0].updateTime || commitTime; // die neue Uhrzeit
}
