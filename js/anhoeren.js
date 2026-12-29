// ANHÖREN: Spielt Verse von berühmten Rezitatoren ab.
// Die Aufnahmen liegen bei mp3quran.net. Diese App speichert keine Kopien davon.
// Hier steckt nur die Technik. Der Player steht in leiste.js, das Markieren der Wörter in mitlaufen.js.
import {saveState} from './speicher.js';
import {addToDay} from './lernen.js';
import {report, reportHeard} from './plan.js';
import {t} from './sprache.js';
import {clip, fetchPiece, fileInfo, isLoaded, longestClip, longestSlice, silence, slice} from './ton.js';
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
  if (key === 'speed') { audio.defaultPlaybackRate = audio.playbackRate = value; watch(); }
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
//    Wörter, einzelne Verse und kürzere Bereiche schneidet ton.js genau zu. Sie spielen immer von Anfang an, ohne Sprung.
//    Nur lange Bereiche kommen als Strom direkt vom Server, damit das Hören auch bei gesperrtem Bildschirm weitergeht.
export const audio = typeof Audio === 'undefined' ? null : new Audio();
if (audio) audio.preload = 'none';
const shortRange = 120; // bis zu zwei Minuten am Stück
// range = die gewählten Verse, parts = der Weg durch die Aufnahme, verses = die Nummern der Verse auf diesem Weg,
// index = wo wir auf dem Weg sind, part = der Teil, der gerade läuft. playing = null heißt: Es läuft nichts.
// exact = zugeschnitten statt Strom, held = Hier geht es nach der Pause weiter (Schieber).
export let playing = null;
let timer;
let turn = 0;       // zählt die Sprünge. Nur der letzte gilt.
let base = 0;       // Welche Sekunde der Aufnahme ist der Anfang der Tondatei, die gerade geladen ist?
let until = Infinity; // und welche ihr Ende?
let cut = '';       // ihre Adresse, wenn sie nach dem Spielen weg kann
export const now = () => base + audio.currentTime; // Sekunde in der Aufnahme

// Das iPhone erlaubt Ton nur, wenn beim Antippen sofort etwas spielt. Darum gleich ein Augenblick Stille,
// danach darf dasselbe Element auch später starten, wenn das Stück geladen ist.
let allowed = false;
function askPermission() {
  if (allowed) return;
  audio.muted = false;
  audio.src = silence();
  audio.play().then(() => { allowed = true; }, () => {});
}

// from = bei diesem Vers einsteigen, once = ohne Wiederholungen und Pausen, secret = nicht verraten, welcher Vers es ist
// word = nur dieses Wort des Verses (words = so viele ab dort), voice = ein bestimmter Rezitator statt des eingestellten
// title = steht auf dem Sperrbildschirm statt des Surennamens
export async function play(s, verses, {from = verses[0], once = false, secret = false, word = 0, words = 1, seconds = 0, voice = listen.reciter, title = ''} = {}) {
  stop();
  const reciter = reciters.find(r => r.id === voice);
  const mine = playing = {range: verses, verses, once, secret, word, title, index: verses.indexOf(from), repeat: 1, round: 1, status: 'loading', sura: s, reciter};
  askPermission();
  changed();
  try {
    const [parts, info] = await Promise.all([loadParts(reciter, s.number), fileInfo(reciter, s.number)]);
    if (playing !== mine) return;
    if (!info) throw new Error('Das Verzeichnis der Aufnahme fehlt.');
    // Eine Sure beginnt mit der Basmala, wenn sie auf der Aufnahme zu hören ist.
    const basmala = verses[0] === 1 && verses.length > 1 && parts.some(part => part.verse === 0);
    mine.parts = word ? [wordPart(parts, verses[0], word, words, seconds)] : routeOf(parts, basmala ? [0, ...verses] : verses, listen.repeat > 1 || listen.gap > 0);
    mine.verses = mine.parts.map(part => part.verse);
    mine.index = from === verses[0] ? 0 : mine.parts.findIndex(part => part.main && part.verse === from);
    mine.info = info;
    mine.exact = once || info.jumpy || mine.parts.reduce((all, part) => all + part.end - part.start, 0) <= shortRange;
    await jump(mine.parts[mine.index].start);
  } catch (error) {
    if (playing === mine) stop(problemText(error));
  }
}
// Ein Wort schon bereitlegen, das gleich angetippt werden könnte
export async function prepareWord(s, verse, word, words, voice) {
  try {
    const reciter = reciters.find(r => r.id === voice);
    const [parts, info] = await Promise.all([loadParts(reciter, s.number), fileInfo(reciter, s.number)]);
    const part = wordPart(parts, verse, word, words);
    if (info && part.end - part.start <= longestClip) await clip(info, part.start, part.end);
  } catch {} // Dann wird es eben beim Antippen geholt.
}
const problemText = error => error.name === 'NotAllowedError' ? 'Tippe noch einmal auf Abspielen.'
  : navigator.onLine ? 'Die Aufnahme lässt sich gerade nicht laden. Versuch es später oder mit einem anderen Rezitator.'
  : 'Zum Anhören brauchst du Internet. Alles andere geht auch offline.';

// Bis wohin läuft die Aufnahme auf unserem Weg durch, ohne Sprung? Höchstens most Sekunden, aber mindestens bis zum Ende des Verses.
function runEnd({parts, index}, time, most) {
  let k = index;
  while (parts[k + 1] && parts[k + 1].at === parts[k].at + 1 && parts[k + 1].end - time <= most) k++;
  return parts[k].end;
}
// Wie weit reicht das nächste Stück? Bis zu einem Versende oder, bei langen Versen, bis zu einer Atempause.
function pieceEnd(mine, time) {
  const most = longestSlice(mine.info);
  const end = runEnd(mine, time, most);
  if (end - time <= most) return end;
  // Das Wort vor einer Atempause dauert am längsten, denn die Pause zählt noch dazu.
  const choices = mine.part.words.filter(w => w.end > time + most * 0.4 && w.end < time + most);
  const longest = choices.sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];
  return longest ? longest.end - 0.04 : time + most;
}
// Spielt ab dieser Sekunde der Aufnahme. Bis die richtige Stelle da ist, bleibt es still.
async function jump(time) {
  const mine = playing;
  const my = ++turn;
  const gone = () => playing !== mine || my !== turn;
  clearTimeout(timer);
  mine.part = mine.parts[mine.index];
  const hurry = mine.moving; // Es wird schnell hintereinander getippt.
  mine.held = null;
  mine.goal = time;
  mine.moving = true;
  if (mine.exact) audio.pause();
  else audio.muted = true;
  const patience = setTimeout(() => { if (!gone() && mine.moving) { mine.status = 'loading'; changed(); } }, 200);
  try {
    if (hurry) await wait(150);
    if (gone()) return; // Nur der letzte Sprung zählt.
    for (const way of waysTo(mine, time)) {
      try {
        await way(mine, time, gone);
        if (gone()) return;
        audio.defaultPlaybackRate = audio.playbackRate = listen.speed;
        audio.muted = false;
        if (audio.paused) await begin();
        if (gone()) return;
        allowed = true;
        mine.moving = false;
        mine.status = 'playing';
        changed();
        watch();
        if (mine.exact) prepareNext(mine);
        return;
      } catch (error) {
        if (gone()) return; // Inzwischen wurde etwas anderes angetippt.
        if (error.name === 'AbortError') return pause();
        mine.problem = error;
        if (error.name === 'NotAllowedError') allowed = false; // Beim nächsten Antippen neu um Erlaubnis bitten
        if (error.name === 'NotAllowedError' || !navigator.onLine) break;
      }
    }
    stop(problemText(mine.problem));
  } finally { clearTimeout(patience); }
}
// Manchmal lehnt ein Browser eine Tondatei ab. Dann versuchen wir es noch einmal oder auf einem anderen Weg.
// Den Strom nehmen wir nur bei Aufnahmen, in denen Browser genau springen. Lieber gar kein Ton als der falsche Vers.
function waysTo(mine, time) {
  if (!mine.exact) return [openStream, openStream];
  const short = mine.once && mine.part.end - time <= longestClip;
  return [short ? openClip : openSlice, short ? openClip : openSlice, openSlice, ...(mine.info.jumpy ? [] : [openStream])];
}
async function openClip(mine, time, gone) {
  const piece = await clip(mine.info, time, mine.part.end);
  if (!gone()) load(piece, '');
}
async function openSlice(mine, time, gone) {
  const piece = await slice(mine.info, time, pieceEnd(mine, time));
  if (gone()) URL.revokeObjectURL(piece.address);
  else load(piece, piece.address);
}
function load(piece, disposable) {
  const old = cut;
  audio.src = piece.address;
  [base, until, cut] = [piece.from, piece.to, disposable];
  if (old) URL.revokeObjectURL(old);
}
// Startet den Ton. Manche Browser antworten nach schnellem Stopp und Start nie, darum warten wir höchstens eine Sekunde.
function begin() {
  const started = audio.play();
  started.catch(() => {});
  return Promise.race([started, wait(1000)]);
}
async function openStream(mine, time, gone) {
  audio.muted = true;
  if (audio.src !== streamOf(mine) || audio.error) load({address: streamOf(mine), from: 0, to: Infinity}, '');
  if (audio.paused) await begin();
  // Erst wenn der Sprung fertig ist, darf man etwas hören. Sonst klingt kurz der Anfang der Aufnahme.
  for (let i = 0, asked = false; i < 600; i++) {
    if (gone()) return;
    if (audio.readyState > 0 && !audio.seeking) {
      if (asked && audio.readyState > 1 && Math.abs(audio.currentTime - time) < 1) return;
      if (!asked || Math.abs(audio.currentTime - time) >= 1) { audio.currentTime = time; asked = true; }
    }
    if (audio.error) break;
    await wait(25);
  }
  throw new Error('Strom: Die Stelle war nicht zu erreichen.');
}
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const streamOf = ({reciter, sura}) => 'https://cdn.mp3quran.net/audio/' + reciter.folder + '/' + String(sura.number).padStart(3, '0') + '.mp3';
// Schon einmal holen, was als Nächstes kommt: die nächste Minute am selben Faden oder die nächste Stelle auf dem Weg
function prepareNext(mine) {
  const {parts, info, part} = mine;
  let k = mine.index;
  while (parts[k + 1] && parts[k + 1].at === parts[k].at + 1 && parts[k + 1].end <= until + 0.05) k++;
  const next = until < part.end - 0.1 ? part : parts[k + 1];
  if (!next) return;
  const from = next === part ? until : next.start;
  const end = Math.min(from + 60, runEnd({parts, index: next === part ? mine.index : k + 1}, from, 60));
  if (!isLoaded(info, from - 0.2, Math.min(end, from + longestSlice(info)))) fetchPiece(info, Math.max(0, from - 0.2), end).catch(() => {});
}
// Ein einzelnes Wort als eigener kleiner Teil, mit etwas Luft davor und danach
// seconds = höchstens so lange, falls nach dem Wort eine Pause zum Nachsprechen kommt
export function wordPart(parts, verse, word, words = 1, seconds = 0) {
  const part = parts.find(p => p.main && p.verse === verse);
  const first = part.words.find(w => w.word === word);
  const last = part.words.findLast(w => w.word === word + words - 1);
  return first && last ? {...part, words: [first, last], start: Math.max(0, first.start - 0.05), end: seconds ? Math.min(last.end + 0.04, first.start - 0.05 + seconds) : last.end + 0.04} : part;
}
// Prüft, ob der Vers zu Ende ist, und stellt sich sonst einen Wecker für das Ende.
function watch() {
  if (!playing || playing.status !== 'playing' || playing.moving) return; // In der Nachsprechpause gehört der Wecker der Pause.
  clearTimeout(timer);
  if (audio.seeking || (audio.paused && !audio.ended)) return;
  const left = playing.part.end - now();
  if (left <= 0.02) return verseFinished();
  if (!audio.ended) timer = setTimeout(watch, Math.max(10, left * 1000 / audio.playbackRate));
  else if (playing.exact && until < playing.part.end - 0.1) jump(until); // Das Stück war kürzer als der Vers.
  else verseFinished();
}
function verseFinished() {
  const {part, index} = playing;
  if (part.verse && part.main && !playing.word) countHeard(playing.sura, part.verse);
  if (!nextStep()) return stop();
  const next = playing.parts[playing.index];
  // Läuft die Aufnahme sowieso mit dem nächsten Teil weiter, müssen wir nicht springen.
  const flows = playing.index === index + 1 && next.at === part.at + 1 && next.end <= until + 0.1 && !audio.ended;
  if (!listen.gap || playing.once || part.verse === 0) {
    if (!flows) return jump(next.start);
    playing.part = next;
    changed();
    return watch();
  }
  playing.status = 'gap';
  audio.pause();
  changed();
  timer = setTimeout(() => jump(next.start), (part.end - part.start) * listen.gap * 1000 / listen.speed);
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
  turn++;
  if (playing && playing.moving) { playing.moving = false; playing.held = playing.goal; }
  audio.pause();
  if (playing) playing.status = 'paused';
  changed();
}
export function stop(message = '') {
  clearTimeout(timer);
  turn++;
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
    if (playing.held !== null) return jump(playing.held);
    if (now() < part.start - 0.2 || now() >= part.end - 0.05) return jump(part.start);
    playing.status = 'playing';
    changed();
    return audio.play().then(watch, () => pause());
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
  jump(playing.parts[playing.index].start);
}
// Wo sind wir im gewählten Bereich? Für den Schieber im Player, in Sekunden.
export function progress() {
  if (!playing || !playing.parts) return null;
  const {parts} = playing;
  const start = parts[0].start;
  const length = parts[parts.length - 1].end - start;
  const time = playing.held ?? (playing.moving ? playing.goal : now());
  return {start, length, now: Math.max(0, Math.min(length, time - start))};
}
// Springt zu einer Stelle im Bereich. War Pause, bleibt Pause.
export function seek(seconds) {
  const where = progress();
  if (!where) return;
  clearTimeout(timer);
  const time = where.start + Math.max(0, Math.min(where.length - 0.2, seconds));
  playing.index = Math.max(0, playing.parts.filter(part => part.start <= time).length - 1); // der letzte Teil, der dort schon begonnen hat
  playing.repeat = 1;
  if (playing.status !== 'paused') return jump(time);
  playing.part = playing.parts[playing.index];
  playing.held = time;
  changed();
}
// Welches Wort des Verses ist gerade zu hören? 0 = keins oder unbekannt
export function wordNow() {
  if (!playing || !playing.parts || playing.status === 'gap' || playing.moving) return 0;
  const time = playing.held ?? now();
  let word = 0;
  for (const t of playing.parts[playing.index].words) {
    if (t.start > time) break;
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
    if (!playing || playing.status === 'loading' || playing.moving) return; // Beim Laden kümmert sich jump() darum.
    stop('Die Verbindung ist abgebrochen. Tippe noch einmal auf Abspielen.');
  });
  // Pausiert das Gerät selbst (Anruf, Kopfhörer raus), soll der Knopf das auch zeigen.
  audio.addEventListener('pause', () => { if (playing && playing.status === 'playing' && !playing.moving && audio.paused && !audio.ended) pause(); });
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
      title: playing.secret ? t('Welcher Vers ist das?') : playing.title || playing.sura.name, artist: t(playing.reciter.name), album: 'Verskarten',
    });
  });
}
