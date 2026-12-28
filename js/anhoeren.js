// ANHÖREN: Spielt Verse von berühmten Rezitatoren ab.
// Die Aufnahmen liegen bei mp3quran.net. Diese App speichert keine Kopien davon.
// Hier steckt nur die Technik. Der Player steht in leiste.js, das Markieren der Wörter in mitlaufen.js.
import {saveState} from './speicher.js';
import {addToDay} from './lernen.js';
import {report, reportHeard} from './plan.js';
import {t} from './sprache.js';
import {loadJson, readStore, writeStore} from './werkzeug.js';

// 1. REZITATOREN: id und folder sind die Kennungen bei mp3quran.net, alle in der Lesart Ḥafṣ.
//    Wann welches Wort zu hören ist, steht in zeiten/<id>/.
const melodic = 'Mudschawwad: langsam und melodisch';
export const reciters = [
  {id: 89, folder: 'yasser-dosari/r1', name: 'Yasser ad-Dossari'},
  {id: 97, folder: 'maher-muaiqly/r1', name: 'Maher al-Muaiqly'},
  {id: 118, folder: 'mishary-alafasy/r1', name: 'Mishary Alafasy'},
  {id: 52, folder: 'abdulrahman-sudais/r1', name: 'Abdurrahman as-Sudais'},
  {id: 30, folder: 'saud-shuraim/r1', name: 'Saud asch-Schuraim'},
  {id: 29, folder: 'saad-ghamdi/r1', name: 'Saad al-Ghamdi'},
  {id: 83, folder: 'nasser-qatami/r1', name: 'Nasser al-Qatami'},
  {id: 51, folder: 'abdulbasit-abdulsamad/r3', name: 'Abdulbasit Abdussamad'},
  {id: 107, folder: 'muhammad-minshawi/r1', name: 'Muhammad al-Minschawi'},
  {id: 113, folder: 'mahmoud-husary/r1', name: 'Mahmud al-Husary'},
  {id: 125, folder: 'maher-muaiqly/r3', name: 'Maher al-Muaiqly', style: melodic},
  {id: 49, folder: 'abdulbasit-abdulsamad/r1', name: 'Abdulbasit Abdussamad', style: melodic},
  {id: 114, folder: 'mahmoud-husary/r2', name: 'Mahmud al-Husary', style: melodic},
  {id: 283, folder: 'mahmoud-husary/r6', name: 'Mahmud al-Husary', style: 'Muʿallim: mit Pausen zum Nachsprechen'},
];

// 2. EINSTELLUNGEN: nur auf diesem Gerät
const listenKey = 'verskarten.anhoeren';
export const listenChoices = {
  reciter: reciters.map(r => r.id),
  repeat: [1, 2, 3, 5, 10], // jeden Vers so oft
  rounds: [1, 3, 5, 0],     // den ganzen Bereich so oft, 0 = endlos
  gap: [0, 1, 1.5],         // Pause zum Nachsprechen, gemessen an der Länge des Verses
  speed: [0.75, 1, 1.25],
};
export const listen = {reciter: 89, repeat: 1, rounds: 1, gap: 0, speed: 1};
export function loadListen() {
  const saved = readStore(listenKey);
  for (const [key, values] of Object.entries(listenChoices)) if (values.includes(saved[key])) listen[key] = saved[key];
}
export function setListen(key, value) {
  listen[key] = value;
  writeStore(listenKey, listen);
  if (key === 'speed') { audio.playbackRate = value; watch(); }
  else if (key === 'reciter' && playing) {
    // gleich mit der neuen Stimme weiter, beim selben Vers
    play(playing.sura, playing.range, {from: playing.verses[playing.index] || 1, once: playing.once, secret: playing.secret});
  } else changed();
}

// 3. ZUHÖRER: Seiten melden sich an und zeichnen sich neu, wenn sich beim Abspielen etwas ändert.
//    Die Leiste unten (watchAlways) bleibt angemeldet, alle anderen nur, solange ihre Seite zu sehen ist.
const watchers = new Set();
const always = new Set();
export function watchAlways(watcher) { always.add(watcher); watcher(playing, ''); }
export function onPlayer(watcher) { watchers.add(watcher); watcher(playing, ''); }
export function forgetWatchers() { watchers.clear(); }
function changed(message = '') { for (const watcher of [...always, ...watchers]) watcher(playing, message); }

// 4. ZEITEN: Pro Sure gibt es eine Audiodatei. Wann welches Wort zu hören ist, steht in zwei Dateien:
//    zeiten/<id>/<Sure>.json hat für jeden Vers eine Zeile. Vers 0 ist die Basmala.
//    zeiten/<id>/wiederholt.json hat die Verse, zu denen der Rezitator später noch einmal zurückgeht.
//    Daraus werden die Teile der Aufnahme, der Reihe nach: {verse, words, main, at, start, end}.
//    main = Dieser Durchgang zählt, wenn nur der eine Vers gefragt ist. Die Wiederholungen haben main: false.
const partsCache = {};
async function loadParts(reciter, number) {
  const folder = 'zeiten/' + reciter.id + '/';
  if (!partsCache[folder + number]) {
    const [lines, again] = await Promise.all([loadJson(folder + String(number).padStart(3, '0') + '.json'), loadJson(folder + 'wiederholt.json')]);
    const parts = readParts(lines, again[number]);
    if (!parts.length) throw new Error('Keine Zeiten');
    partsCache[folder + number] = parts;
  }
  return partsCache[folder + number];
}
// lines = {"3": "816 72 256 …"}, again = ["3 1292 68 288 …"]: Dort steht die Nummer des Verses am Anfang der Zeile.
export function readParts(lines, again = []) {
  return inOrder([
    ...Object.entries(lines).map(([verse, line]) => ({verse: Number(verse), words: readTimes(line), main: true})),
    ...again.map(line => ({verse: parseInt(line), words: readTimes(line.slice(line.indexOf(' ') + 1)), main: false})),
  ]);
}
// Sortiert die Teile nach der Zeit. Jeder geht vom ersten bis zum letzten Wort, mit einer Zehntelsekunde Luft davor und danach,
// damit kein Buchstabe abgeschnitten wird. Folgt der nächste Teil noch dichter, liegt die Grenze in der Mitte.
function inOrder(parts) {
  const first = part => part.words[0].start;
  const last = part => part.words[part.words.length - 1].end;
  parts.sort((a, b) => first(a) - first(b));
  const border = i => i > 0 && i < parts.length ? (last(parts[i - 1]) + first(parts[i])) / 2 : null;
  return parts.map((part, i) => ({...part, at: i,
    start: Math.max(border(i) ?? 0, first(part) - 0.1),
    end: Math.min(border(i + 1) ?? Infinity, last(part) + 0.1)}));
}
// Eine Zeile wie "120 60 72 2:45 80" heißt: Wort 1 beginnt bei 1,20 s und dauert 0,60 s, Wort 2 dauert 0,72 s.
// "2:45" = der Rezitator geht zu Wort 2 zurück und braucht dafür 0,45 s. Danach folgt Wort 3 und so weiter.
export function readTimes(line) {
  const [first, ...parts] = line.split(' ');
  let time = Number(first);
  let word = 0;
  return parts.map(part => {
    const [length, jump] = part.split(':').reverse();
    word = jump ? Number(jump) : word + 1;
    const start = time;
    time += Number(length);
    return {word, start: start / 100, end: time / 100};
  });
}
// Der Weg durch die Aufnahme: welche Teile nacheinander laufen.
// Liest der Rezitator einen Abschnitt noch einmal, hören wir das mit, solange er im gewählten Bereich bleibt.
// Zum Üben (jeden Vers mehrmals oder mit Pause) kommt jeder Vers genau einmal dran.
export function routeOf(parts, verses, practice = false) {
  const main = verse => parts.find(part => part.main && part.verse === verse);
  if (practice) return verses.map(main);
  const missing = new Set(verses); // diese Verse waren noch nicht dran
  const route = [];
  let part = main(verses[0]);
  while (part) {
    route.push(part);
    if (part.main) missing.delete(part.verse);
    const next = parts[part.at + 1];
    part = next && verses.includes(next.verse) ? next : main([...missing][0]);
  }
  return route;
}

// 5. ABSPIELEN
export const audio = typeof Audio === 'undefined' ? null : new Audio();
if (audio) audio.preload = 'none';
// range = die gewählten Verse, parts = der Weg durch die Aufnahme, verses = die Nummern der Verse auf diesem Weg,
// index = wo wir auf dem Weg sind, part = der Teil, der gerade läuft. playing = null heißt: Es läuft nichts.
export let playing = null;
let timer;

// from = bei diesem Vers einsteigen, once = ohne Wiederholungen und Pausen, secret = nicht verraten, welcher Vers es ist
// word = nur dieses Wort des Verses (words = so viele ab dort), voice = ein bestimmter Rezitator statt des eingestellten
export async function play(s, verses, {from = verses[0], once = false, secret = false, word = 0, words = 1, voice = listen.reciter} = {}) {
  stop();
  const reciter = reciters.find(r => r.id === voice);
  const mine = playing = {range: verses, verses, once, secret, word, index: verses.indexOf(from), repeat: 1, round: 1, status: 'loading', sura: s, reciter};
  const source = 'https://cdn.mp3quran.net/audio/' + reciter.folder + '/' + String(s.number).padStart(3, '0') + '.mp3';
  if (audio.src !== source || audio.error) audio.src = source; // nach einem Fehler neu laden
  // Das iPhone erlaubt Ton nur direkt beim Antippen. Darum starten wir sofort, aber stumm,
  // und schalten den Ton ein, sobald wir an der richtigen Stelle sind.
  audio.muted = true;
  const started = audio.play();
  changed();
  try {
    const [parts] = await Promise.all([loadParts(reciter, s.number), started]);
    if (playing !== mine) return;
    // Eine Sure beginnt mit der Basmala, wenn sie auf der Aufnahme zu hören ist.
    const basmala = verses[0] === 1 && verses.length > 1 && parts.some(part => part.verse === 0);
    mine.parts = word ? [wordPart(parts, verses[0], word, words)] : routeOf(parts, basmala ? [0, ...verses] : verses, listen.repeat > 1 || listen.gap > 0);
    mine.verses = mine.parts.map(part => part.verse);
    mine.index = from === verses[0] ? 0 : mine.parts.findIndex(part => part.main && part.verse === from);
    playPart(START);
  } catch (error) {
    if (playing !== mine) return;
    stop(error.name === 'NotAllowedError' ? 'Tippe noch einmal auf Abspielen.'
      : navigator.onLine ? 'Die Aufnahme lässt sich gerade nicht laden. Versuch es später oder mit einem anderen Rezitator.'
      : 'Zum Anhören brauchst du Internet. Alles andere geht auch offline.');
  }
}
// Ein einzelnes Wort als eigener kleiner Teil, mit etwas Luft davor und danach
export function wordPart(parts, verse, word, words = 1) {
  const part = parts.find(p => p.main && p.verse === verse);
  const first = part.words.find(w => w.word === word);
  const last = part.words.findLast(w => w.word === word + words - 1);
  return first && last ? {...part, words: [first, last], start: Math.max(0, first.start - 0.05), end: last.end + 0.04} : part;
}
// Spielt den aktuellen Teil. at = zu dieser Sekunde springen, START = zu seinem Anfang.
// Ohne Angabe läuft die Aufnahme einfach weiter.
const START = -1;
function playPart(at) {
  playing.part = playing.parts[playing.index];
  playing.status = 'playing';
  if (at !== undefined) audio.currentTime = at === START ? playing.part.start : at;
  audio.playbackRate = listen.speed;
  audio.muted = false;
  if (audio.paused) audio.play().catch(() => pause());
  changed();
  watch();
}
// Prüft, ob der Vers zu Ende ist, und stellt sich sonst einen Wecker für das Ende.
function watch() {
  if (!playing || playing.status !== 'playing') return; // In der Nachsprechpause gehört der Wecker der Pause.
  clearTimeout(timer);
  if (audio.seeking || (audio.paused && !audio.ended)) return;
  const left = playing.part.end - audio.currentTime;
  if (left > 0.02 && !audio.ended) timer = setTimeout(watch, left * 1000 / audio.playbackRate);
  else verseFinished();
}
function verseFinished() {
  const {part, index} = playing;
  if (part.verse && part.main && !playing.word) countHeard(playing.sura, part.verse);
  if (!nextStep()) return stop();
  // Läuft die Aufnahme sowieso mit dem nächsten Teil weiter, müssen wir nicht springen.
  const flows = playing.index === index + 1 && playing.parts[playing.index].at === part.at + 1;
  if (!listen.gap || playing.once || part.verse === 0) return playPart(flows ? undefined : START);
  playing.status = 'gap';
  audio.pause();
  changed();
  timer = setTimeout(() => playPart(START), (part.end - part.start) * listen.gap * 1000 / listen.speed);
}
// Gehörte Verse zählen für den Tagesplan und die Statistik.
function countHeard(s, verse) {
  addToDay({heard: 1});
  reportHeard(s.number, verse);
  report('hoerzeit');
  saveState();
}
// Was kommt danach? Erst den Vers wiederholen, dann der nächste Vers, dann die nächste Runde.
function nextStep() {
  if (playing.once) return false;
  const verse = playing.verses[playing.index];
  if (verse !== 0 && playing.repeat < listen.repeat) { playing.repeat++; return true; }
  playing.repeat = 1;
  if (playing.index < playing.verses.length - 1) { playing.index++; return true; }
  if (listen.rounds && playing.round >= listen.rounds) return false; // rounds 0 = endlos
  playing.round++;
  playing.index = playing.verses[0] === 0 ? 1 : 0;
  return true;
}
export function pause() {
  clearTimeout(timer);
  audio.pause();
  if (playing) playing.status = 'paused';
  changed();
}
export function stop(message = '') {
  clearTimeout(timer);
  audio.pause();
  playing = null;
  changed(message);
}
// Der große Knopf: startet, hält an, spielt weiter. start() sagt, was gespielt wird, wenn noch nichts läuft.
export function toggle(start) {
  if (!playing) return start();
  if (playing.status === 'loading') return stop();
  if (playing.status === 'paused') {
    // Mitten im Vers einfach weiterspielen. Nach einer Nachsprechpause neu ansetzen.
    const part = playing.parts[playing.index];
    return playPart(audio.currentTime < part.start || audio.currentTime >= part.end - 0.05 ? START : undefined);
  }
  pause();
}
// Einen Vers vor (1) oder zurück (-1)
export function skip(step) {
  if (!playing || !playing.parts) return;
  clearTimeout(timer);
  const {verses, index} = playing;
  const wanted = verses[index] + step; // Kommt der Vers mehrmals vor, nehmen wir die nächste Stelle in dieser Richtung.
  const found = step > 0 ? verses.indexOf(wanted, index + 1) : verses.slice(0, index).lastIndexOf(wanted);
  playing.index = found >= 0 ? found : Math.max(0, Math.min(verses.length - 1, index + step));
  playing.repeat = 1;
  playPart(START);
}
// Wo sind wir im gewählten Bereich? Für den Schieber im Player, in Sekunden.
export function progress() {
  if (!playing || !playing.parts) return null;
  const {parts} = playing;
  const start = parts[0].start;
  const length = parts[parts.length - 1].end - start;
  return {start, length, now: Math.max(0, Math.min(length, audio.currentTime - start))};
}
// Springt zu einer Stelle im Bereich. War Pause, bleibt Pause.
export function seek(seconds) {
  const where = progress();
  if (!where) return;
  clearTimeout(timer);
  const time = where.start + Math.max(0, Math.min(where.length - 0.2, seconds));
  playing.index = Math.max(0, playing.parts.filter(part => part.start <= time).length - 1); // der letzte Teil, der dort schon begonnen hat
  playing.repeat = 1;
  if (playing.status !== 'paused') return playPart(time);
  playing.part = playing.parts[playing.index];
  audio.currentTime = time;
  changed();
}
// Welches Wort des Verses ist gerade zu hören? 0 = keins oder unbekannt
export function wordNow() {
  if (!playing || !playing.parts || playing.status === 'gap') return 0;
  let word = 0;
  for (const t of playing.parts[playing.index].words) {
    if (t.start > audio.currentTime) break;
    word = t.word;
  }
  return word;
}
// Text für die Anzeige, zum Beispiel: „Vers 3 · 2. von 3 Mal · jetzt du“
export function describe(p = playing) {
  if (!p) return '';
  if (p.status === 'loading') return 'Wird geladen …';
  const verse = p.verses[p.index];
  const parts = [p.secret ? 'Welcher Vers ist das?' : verse === 0 ? 'Basmala' : 'Vers ' + verse];
  if (p.parts && !p.parts[p.index].main) parts.push('noch einmal'); // Der Rezitator ist zu diesem Vers zurückgegangen.
  if (verse !== 0 && listen.repeat > 1 && !p.once) parts.push(p.repeat + '. von ' + listen.repeat + ' Mal');
  if (listen.rounds !== 1 && !p.once) parts.push('Durchgang ' + p.round);
  if (p.status === 'gap') parts.push('jetzt du');
  return parts.join(' · ');
}

// 6. VERBINDEN: Wird einmal beim Start aufgerufen.
export function setupPlayer() {
  loadListen();
  for (const name of ['timeupdate', 'seeked', 'playing', 'ended']) audio.addEventListener(name, watch);
  audio.addEventListener('error', () => {
    if (!playing || playing.status === 'loading') return; // Beim Laden kümmert sich play() darum.
    stop('Die Verbindung ist abgebrochen. Tippe noch einmal auf Abspielen.');
  });
  // Pausiert das Gerät selbst (Anruf, Kopfhörer raus), soll der Knopf das auch zeigen.
  audio.addEventListener('pause', () => { if (playing && playing.status === 'playing' && audio.paused && !audio.ended) pause(); });
  if ('mediaSession' in navigator) {
    // Tasten und Titel auf dem Sperrbildschirm
    const keys = {play: () => playing && playing.status === 'paused' && toggle(), pause: () => playing && pause(), previoustrack: () => skip(-1), nexttrack: () => skip(1)};
    for (const [name, action] of Object.entries(keys)) try { navigator.mediaSession.setActionHandler(name, action); } catch {}
    watchTitle();
  }
}
function watchTitle() {
  audio.addEventListener('playing', () => {
    if (!playing || !('MediaMetadata' in window)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: playing.secret ? t('Welcher Vers ist das?') : playing.sura.name, artist: t(playing.reciter.name), album: 'Verskarten',
    });
  });
}
