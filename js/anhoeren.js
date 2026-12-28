// ANHÖREN: Spielt Verse von berühmten Rezitatoren ab.
// Die Aufnahmen liegen bei mp3quran.net. Diese App speichert keine Kopien davon.
// Hier steckt nur die Technik. Der Player steht in leiste.js, das Markieren der Wörter in mitlaufen.js.
import {saveState} from './speicher.js';
import {addToDay} from './lernen.js';
import {report, reportHeard} from './plan.js';
import {t} from './sprache.js';
import {loadJson, readStore, writeStore} from './werkzeug.js';

// 1. REZITATOREN: id und folder sind die Kennungen bei mp3quran.net, alle in der Lesart Ḥafṣ.
//    words = Es gibt Zeiten für jedes Wort in zeiten/<id>/. Sonst wird beim Zuhören nur der ganze Vers hervorgehoben.
const melodic = 'Mudschawwad: langsam und melodisch';
export const reciters = [
  {id: 89, folder: 'yasser-dosari/r1', name: 'Yasser ad-Dossari', words: true},
  {id: 97, folder: 'maher-muaiqly/r1', name: 'Maher al-Muaiqly'},
  {id: 118, folder: 'mishary-alafasy/r1', name: 'Mishary Alafasy', words: true},
  {id: 52, folder: 'abdulrahman-sudais/r1', name: 'Abdurrahman as-Sudais', words: true},
  {id: 30, folder: 'saud-shuraim/r1', name: 'Saud asch-Schuraim', words: true},
  {id: 29, folder: 'saad-ghamdi/r1', name: 'Saad al-Ghamdi', words: true},
  {id: 83, folder: 'nasser-qatami/r1', name: 'Nasser al-Qatami', words: true},
  {id: 51, folder: 'abdulbasit-abdulsamad/r3', name: 'Abdulbasit Abdussamad', words: true},
  {id: 107, folder: 'muhammad-minshawi/r1', name: 'Muhammad al-Minschawi', words: true},
  {id: 113, folder: 'mahmoud-husary/r1', name: 'Mahmud al-Husary', words: true},
  {id: 125, folder: 'maher-muaiqly/r3', name: 'Maher al-Muaiqly', style: melodic, words: true},
  {id: 49, folder: 'abdulbasit-abdulsamad/r1', name: 'Abdulbasit Abdussamad', style: melodic, words: true},
  {id: 114, folder: 'mahmoud-husary/r2', name: 'Mahmud al-Husary', style: melodic, words: true},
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
    play(playing.sura, playing.verses.filter(v => v !== 0), {from: playing.verses[playing.index] || 1, once: playing.once, secret: playing.secret});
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

// 4. ZEITMARKEN: Pro Sure gibt es eine Audiodatei und eine Liste [Vers, Anfang, Ende] in Millisekunden.
//    Vers 0 ist die Basmala. Wiederholt der Rezitator einen Vers, steht er mehrmals in der Liste.
//    Sie entsteht aus den Zeiten der Wörter in zeiten/. Wo es die nicht gibt, kommt sie von mp3quran.net.
const timingCache = {};
async function loadTimings(reciter, number) {
  const key = reciter.id + '/' + number;
  if (!timingCache[key]) {
    const lines = reciter.words ? await loadJson('zeiten/' + reciter.id + '/' + String(number).padStart(3, '0') + '.json') : {};
    const words = Object.fromEntries(Object.entries(lines).map(([verse, line]) => [verse, readTimes(line)]));
    let list;
    if (words[1]) list = verseTimes(words);
    else {
      const response = await fetch('https://api.mp3quran.net/v4/recitations/' + reciter.id + '/surahs/' + number + '/ayah-timings');
      if (!response.ok) throw new Error('Keine Zeitmarken');
      list = (await response.json()).data.ayahs;
    }
    timingCache[key] = {list, words};
  }
  return timingCache[key];
}
// Vom ersten bis zum letzten Wort, mit einer Zehntelsekunde Luft davor und danach, damit kein Buchstabe abgeschnitten wird.
export function verseTimes(words) {
  const verses = Object.keys(words).map(Number).sort((a, b) => a - b);
  const [first, last] = [verse => words[verse][0].start, verse => words[verse][words[verse].length - 1].end];
  const middle = i => i > 0 && i < verses.length ? (last(verses[i - 1]) + first(verses[i])) / 2 : null; // zwischen zwei Versen
  return verses.map((verse, i) => [verse,
    1000 * Math.max(middle(i) ?? 0, first(verse) - 0.1),
    1000 * Math.min(middle(i + 1) ?? Infinity, last(verse) + 0.1)]);
}
// Eine Zeile wie "120 60 72 2:45 80" heißt: Wort 1 beginnt bei 1,20 s und dauert 0,60 s, Wort 2 dauert 0,72 s.
// "2:45" = der Rezitator geht zu Wort 2 zurück und braucht dafür 0,45 s. Danach folgt Wort 3 und so weiter.
// "0:500" = 5 Sekunden, für die kein Wort bekannt ist.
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
// Wo beginnt und endet ein Vers? Direkt wiederholte Verse gehören zusammen.
function findVerse(timings, verse) {
  const first = timings.findIndex(t => t[0] === verse);
  if (first < 0) return null;
  let last = first;
  while (timings[last + 1] && timings[last + 1][0] === verse) last++;
  const next = timings[last + 1];
  return {start: timings[first][1] / 1000, end: timings[last][2] / 1000, next: next ? next[0] : null};
}

// 5. ABSPIELEN
export const audio = typeof Audio === 'undefined' ? null : new Audio();
if (audio) audio.preload = 'none';
export let playing = null; // {verses, index, repeat, round, timings, part, status …}; null = nichts läuft
let timer;

// from = bei diesem Vers einsteigen, once = ohne Wiederholungen und Pausen, secret = nicht verraten, welcher Vers es ist
export async function play(s, verses, {from = verses[0], once = false, secret = false} = {}) {
  stop();
  const reciter = reciters.find(r => r.id === listen.reciter);
  const mine = playing = {verses, once, secret, index: verses.indexOf(from), repeat: 1, round: 1, status: 'loading', sura: s, reciter};
  const source = 'https://cdn.mp3quran.net/audio/' + reciter.folder + '/' + String(s.number).padStart(3, '0') + '.mp3';
  if (audio.src !== source || audio.error) audio.src = source; // nach einem Fehler neu laden
  // Das iPhone erlaubt Ton nur direkt beim Antippen. Darum starten wir sofort, aber stumm,
  // und schalten den Ton ein, sobald wir an der richtigen Stelle sind.
  audio.muted = true;
  const started = audio.play();
  changed();
  try {
    const [{list: timings, words}] = await Promise.all([loadTimings(reciter, s.number), started]);
    if (playing !== mine) return;
    Object.assign(mine, {timings, words});
    // Eine Sure beginnt mit der Basmala, wenn sie auf der Aufnahme einzeln vorkommt.
    if (verses[0] === 1 && verses.length > 1 && findVerse(timings, 0)) {
      mine.verses = [0, ...verses];
      if (from !== 1) mine.index++;
    }
    playPart(START);
  } catch (error) {
    if (playing !== mine) return;
    stop(error.name === 'NotAllowedError' ? 'Tippe noch einmal auf Abspielen.'
      : navigator.onLine ? 'Die Aufnahme lässt sich gerade nicht laden. Versuch es später oder mit einem anderen Rezitator.'
      : 'Zum Anhören brauchst du Internet. Alles andere geht auch offline.');
  }
}
// Spielt den aktuellen Vers. at = zu dieser Sekunde springen, START = zum Anfang des Verses.
// Ohne Angabe läuft die Aufnahme einfach weiter.
const START = -1;
function playPart(at) {
  playing.part = findVerse(playing.timings, playing.verses[playing.index]);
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
  const {part, verses, index} = playing;
  const length = part.end - part.start;
  const verse = verses[index];
  if (verse) countHeard(playing.sura, verse);
  if (!nextStep()) return stop();
  // Läuft die Aufnahme sowieso mit dem nächsten Vers weiter, müssen wir nicht springen.
  const flows = part.next === verses[playing.index] && playing.index === index + 1;
  if (!listen.gap || playing.once || verse === 0) return playPart(flows ? undefined : START);
  playing.status = 'gap';
  audio.pause();
  changed();
  timer = setTimeout(() => playPart(START), length * listen.gap * 1000 / listen.speed);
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
    const part = findVerse(playing.timings, playing.verses[playing.index]);
    return playPart(audio.currentTime < part.start || audio.currentTime >= part.end - 0.05 ? START : undefined);
  }
  pause();
}
export function skip(step) {
  if (!playing || !playing.timings) return;
  clearTimeout(timer);
  playing.index = Math.max(0, Math.min(playing.verses.length - 1, playing.index + step));
  playing.repeat = 1;
  playPart(START);
}
// Wo sind wir im gewählten Bereich? Für den Schieber im Player, in Sekunden.
export function progress() {
  if (!playing || !playing.timings) return null;
  const {timings, verses} = playing;
  const start = findVerse(timings, verses[0]).start;
  const length = findVerse(timings, verses[verses.length - 1]).end - start;
  return {start, length, now: Math.max(0, Math.min(length, audio.currentTime - start))};
}
// Springt zu einer Stelle im Bereich. War Pause, bleibt Pause.
export function seek(seconds) {
  const where = progress();
  if (!where) return;
  clearTimeout(timer);
  const time = where.start + Math.max(0, Math.min(where.length - 0.2, seconds));
  // der letzte Vers, der an dieser Stelle schon begonnen hat
  playing.index = Math.max(0, playing.verses.filter(verse => findVerse(playing.timings, verse).start <= time).length - 1);
  playing.repeat = 1;
  if (playing.status !== 'paused') return playPart(time);
  playing.part = findVerse(playing.timings, playing.verses[playing.index]);
  audio.currentTime = time;
  changed();
}
// Welches Wort des Verses ist gerade zu hören? 0 = keins oder unbekannt
export function wordNow() {
  if (!playing || !playing.words || playing.status === 'gap') return 0;
  const times = playing.words[playing.verses[playing.index]] || [];
  let word = 0;
  for (const t of times) {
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
