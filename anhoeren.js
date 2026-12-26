// ANHÖREN: Spielt Verse von berühmten Rezitatoren ab.
// Die Aufnahmen liegen bei mp3quran.net. Diese Seite speichert keine Kopien davon.
// Erst wenn du auf „Anhören“ tippst, wird etwas von dort geladen.
'use strict';

// 1. REZITATOREN: id und folder sind die Kennungen bei mp3quran.net, alle in der Lesart Ḥafṣ.
const reciters = [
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
  {id: 125, folder: 'maher-muaiqly/r3', name: 'Maher al-Muaiqly', style: 'Mudschawwad: langsam und melodisch'},
  {id: 49, folder: 'abdulbasit-abdulsamad/r1', name: 'Abdulbasit Abdussamad', style: 'Mudschawwad: langsam und melodisch'},
  {id: 114, folder: 'mahmoud-husary/r2', name: 'Mahmud al-Husary', style: 'Mudschawwad: langsam und melodisch'},
  {id: 283, folder: 'mahmoud-husary/r6', name: 'Mahmud al-Husary', style: 'Muʿallim: mit Pausen zum Nachsprechen'},
];

// 2. EINSTELLUNGEN: Werden wie der Lernfortschritt nur auf deinem Gerät gespeichert.
const listenKey = 'verskarten.anhoeren';
const listen = {reciter: 89, repeat: 1, rounds: 1, gap: 0, speed: 1, aloud: false};
function loadListen() {
  const saved = readStore(listenKey);
  // Nur Werte übernehmen, die es in der Auswahl wirklich gibt.
  for (const key of ['reciter', 'repeat', 'rounds', 'gap', 'speed']) {
    if ([...element(key).options].some(o => Number(o.value) === saved[key])) listen[key] = saved[key];
  }
  listen.aloud = saved.aloud === true;
}
function saveListen() {
  writeStore(listenKey, listen);
}

// 3. ZEITMARKEN: Pro Sure gibt es eine Audiodatei und eine Liste [Vers, Anfang, Ende] in Millisekunden.
//    Vers 0 ist die Basmala. Wiederholt der Rezitator einen Vers, steht er mehrmals in der Liste.
const timingCache = {};
async function loadTimings(reciter, number) {
  const key = reciter.id + '/' + number;
  if (!timingCache[key]) {
    const response = await fetch('https://api.mp3quran.net/v4/recitations/' + reciter.id + '/surahs/' + number + '/ayah-timings');
    if (!response.ok) throw new Error('Keine Zeitmarken');
    timingCache[key] = (await response.json()).data.ayahs;
  }
  return timingCache[key];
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

// 4. ABSPIELEN
const audio = new Audio();
audio.preload = 'none';
let playing = null; // {verses, index, repeat, round, timings, part, status …}; null = nichts läuft
let timer;

// from = bei diesem Vers einsteigen, once = ohne Wiederholungen und Pausen, secret = nicht verraten, welcher Vers es ist
async function play(s, verses, {from = verses[0], once = false, secret = false} = {}) {
  stop();
  const reciter = reciters.find(r => r.id === listen.reciter);
  const mine = playing = {verses, once, secret, index: verses.indexOf(from), repeat: 1, round: 1, status: 'loading', sura: s, reciter};
  const source = 'https://cdn.mp3quran.net/audio/' + reciter.folder + '/' + String(s.number).padStart(3, '0') + '.mp3';
  if (audio.src !== source || audio.error) audio.src = source; // nach einem Fehler neu laden
  // Das iPhone erlaubt Ton nur direkt beim Antippen. Darum starten wir sofort, aber stumm,
  // und schalten den Ton ein, sobald wir an der richtigen Stelle sind.
  audio.muted = true;
  const started = audio.play();
  showPlayer();
  try {
    const [timings] = await Promise.all([loadTimings(reciter, s.number), started]);
    if (playing !== mine) return;
    mine.timings = timings;
    // Eine Sure beginnt mit der Basmala, wenn sie auf der Aufnahme einzeln vorkommt.
    if (verses[0] === 1 && verses.length > 1 && findVerse(timings, 0)) {
      mine.verses = [0, ...verses];
      if (from !== 1) mine.index++;
    }
    playPart(true);
  } catch (error) {
    if (playing !== mine) return;
    stop();
    say(error.name === 'NotAllowedError' ? 'Tippe noch einmal auf Abspielen.'
      : navigator.onLine ? 'Die Aufnahme lässt sich gerade nicht laden. Versuch es später oder mit einem anderen Rezitator.'
      : 'Dafür brauchst du Internet. Die anderen Methoden gehen auch offline.');
  }
}
// Spielt den aktuellen Vers. jump = an den Anfang springen, sonst läuft die Aufnahme einfach weiter.
function playPart(jump) {
  playing.part = findVerse(playing.timings, playing.verses[playing.index]);
  playing.status = 'playing';
  if (jump) audio.currentTime = playing.part.start;
  audio.playbackRate = listen.speed;
  audio.muted = false;
  if (audio.paused) audio.play().catch(() => pause());
  showPlayer();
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
  if (!nextStep()) return stop();
  // Läuft die Aufnahme sowieso mit dem nächsten Vers weiter, müssen wir nicht springen.
  const flows = part.next === verses[playing.index] && playing.index === index + 1;
  if (!listen.gap || playing.once || verse === 0) return playPart(!flows);
  playing.status = 'gap';
  audio.pause();
  showPlayer();
  timer = setTimeout(() => playPart(true), length * listen.gap * 1000 / listen.speed);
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
function pause() {
  clearTimeout(timer);
  audio.pause();
  if (playing) playing.status = 'paused';
  showPlayer();
}
function stop() {
  clearTimeout(timer);
  audio.pause();
  playing = null;
  showPlayer();
}
function toggle() {
  if (!playing) return play(listenTo.sura, listenRange());
  if (playing.status === 'loading') return stop();
  if (playing.status === 'paused') {
    // Mitten im Vers einfach weiterspielen. Nach einer Nachsprechpause neu ansetzen.
    const part = findVerse(playing.timings, playing.verses[playing.index]);
    return playPart(audio.currentTime < part.start || audio.currentTime >= part.end - 0.05);
  }
  pause();
}
function skip(step) {
  if (!playing || !playing.timings) return;
  clearTimeout(timer);
  playing.index = Math.max(0, Math.min(playing.verses.length - 1, playing.index + step));
  playing.repeat = 1;
  playPart(true);
}
// 5. ANZEIGE
// Meldungen erscheinen im Bereich „Anhören“ und in der Übung „Hören“.
function say(text) {
  for (const id of ['verseNow', 'hearState']) if (element(id)) element(id).textContent = text;
}
function showPlayer() {
  const status = playing ? playing.status : 'off';
  const active = status === 'playing' || status === 'gap' || status === 'loading';
  element('listen').classList.toggle('on', active);
  element('listen').setAttribute('aria-label', active ? 'Pause' : 'Abspielen');
  element('previousVerse').disabled = element('nextVerse').disabled = element('stop').disabled = !playing;
  for (const item of element('ordered').children) item.classList.remove('heard');
  if (!playing) return say('');
  if (status === 'loading') return say('Wird geladen …');
  const verse = playing.verses[playing.index];
  const label = playing.secret ? 'Welcher Vers ist das?' : verse === 0 ? 'Basmala' : 'Vers ' + verse;
  const extra = [];
  if (verse !== 0 && listen.repeat > 1 && !playing.once) extra.push(playing.repeat + '. von ' + listen.repeat + ' Mal');
  if (listen.rounds !== 1 && !playing.once) extra.push('Runde ' + playing.round);
  if (status === 'gap') extra.push('jetzt du');
  say([label, ...extra].join(' · '));
  const item = element('ordered').children[verse - 1];
  if (verse && item && !playing.secret) {
    item.classList.add('heard');
    if (playing.shown !== verse) item.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    playing.shown = verse;
  }
  // Titel und Tasten auf dem Sperrbildschirm
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    navigator.mediaSession.metadata = new MediaMetadata({title: playing.sura.name + ' · ' + label, artist: playing.reciter.name, album: 'Verskarten'});
  }
}

// 6. BEREICH „ANHÖREN“: Sure öffnen und Verse von … bis … wählen
let listenTo = {sura: suras[113], from: 1, to: 6};
function listenRange() { return Array.from({length: listenTo.to - listenTo.from + 1}, (_, i) => listenTo.from + i); }
function showListen(s, from = 1, to = s.verses.length) {
  listenTo = {sura: s, from, to};
  for (const key of ['from', 'to']) {
    const select = element('range-' + key);
    select.replaceChildren(...s.verses.map((_, i) => new Option('Vers ' + (i + 1), i + 1)));
    select.value = listenTo[key];
    select.onchange = () => {
      stop();
      listenTo[key] = Number(select.value);
      // „bis“ darf nicht vor „von“ liegen. Dann rückt die andere Grenze mit.
      if (listenTo.from > listenTo.to) listenTo[key === 'from' ? 'to' : 'from'] = listenTo[key];
      showRange();
    };
  }
  element('ordered').replaceChildren(...s.verses.map((text, i) => make('li', {}, make('button', {onclick: () => playFrom(i + 1)}, make('b', {}, String(i + 1)), make('span', {}, text)))));
  showRange();
  showPlayer();
}
function showRange() {
  element('range-from').value = listenTo.from;
  element('range-to').value = listenTo.to;
  [...element('ordered').children].forEach((item, i) => item.classList.toggle('outside', i + 1 < listenTo.from || i + 1 > listenTo.to));
}
// Tippst du einen Vers an, geht es dort los. Außerhalb des Bereichs wird nur dieser Vers gespielt.
function playFrom(verse) {
  const range = listenRange();
  if (range.includes(verse)) play(listenTo.sura, range, {from: verse});
  else play(listenTo.sura, [verse]);
}

// 7. VERBINDEN: Wird einmal beim Start der Seite aufgerufen.
function setupPlayer() {
  const styles = [...new Set(reciters.map(r => r.style))];
  for (const style of styles) {
    const group = make('optgroup', {label: style || 'Murattal: ruhig und gleichmäßig'});
    group.append(...reciters.filter(r => r.style === style).map(r => new Option(r.name, r.id)));
    element('reciter').append(group);
  }
  loadListen();
  for (const key of ['reciter', 'repeat', 'rounds', 'gap', 'speed']) {
    element(key).value = listen[key];
    element(key).onchange = event => {
      listen[key] = Number(event.target.value);
      saveListen();
      if (key === 'speed') { audio.playbackRate = listen.speed; watch(); }
      else if (key === 'reciter' && playing) {
        // gleich mit der neuen Stimme weiter, beim selben Vers
        play(playing.sura, playing.verses.filter(v => v !== 0), {from: playing.verses[playing.index] || 1, once: playing.once, secret: playing.secret});
      }
      else if (playing && playing.timings) showPlayer();
    };
  }
  element('aloud').checked = listen.aloud;
  element('aloud').onchange = event => { listen.aloud = event.target.checked; saveListen(); };
  element('listen').onclick = toggle;
  element('stop').onclick = stop;
  element('previousVerse').onclick = () => skip(-1);
  element('nextVerse').onclick = () => skip(1);
  for (const name of ['timeupdate', 'seeked', 'playing', 'ended']) audio.addEventListener(name, watch);
  audio.addEventListener('error', () => {
    if (!playing || playing.status === 'loading') return; // Beim Laden kümmert sich play() darum.
    stop();
    say('Die Verbindung ist abgebrochen. Tippe noch einmal auf Abspielen.');
  });
  // Pausiert das Gerät selbst (Anruf, Kopfhörer raus), soll der Knopf das auch zeigen.
  audio.addEventListener('pause', () => { if (playing && playing.status === 'playing' && audio.paused && !audio.ended) pause(); });
  if ('mediaSession' in navigator) {
    const keys = {play: () => playing && playing.status === 'paused' && toggle(), pause: () => playing && pause(), previoustrack: () => skip(-1), nexttrack: () => skip(1)};
    for (const [name, action] of Object.entries(keys)) try { navigator.mediaSession.setActionHandler(name, action); } catch {}
  }
}
