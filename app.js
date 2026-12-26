// APP: Verbindet alles. Entscheidet, welche Seite zu sehen ist, und steuert das Üben.
'use strict';

const element = id => document.getElementById(id);

// 1. ZUSTAND
let sura;            // die gewählte Sure
let state;           // block = Abschnitt, order = Mischung, solved = richtige Karten, missed = Patzer, done = geschaffte Abschnitte
let wanted = null;   // Abschnitt, der gleich geöffnet werden soll
let session = false; // Gehst du gerade die fälligen Wiederholungen durch?

// 2. ABSCHNITTE: Alles wird aus der Verszahl berechnet, darum passt es für jede Sure.
function blockCount(s = sura) { return Math.ceil(s.verses.length / width); }
function blockSize(block, s = sura) { return Math.min(width, s.verses.length - block * width); }
function range(block, s = sura) {
  const first = block * width + 1;
  const last = block * width + blockSize(block, s);
  return first === last ? String(first) : first + '–' + last;
}
function title(block, s = sura) { return (blockSize(block, s) === 1 ? 'Vers ' : 'Verse ') + range(block, s); }

// Ein Juz besteht aus Teilen: {sura, from, to}. Er endet dort, wo der nächste beginnt.
function juzParts(juz) {
  const [firstSura, firstVerse] = juzStarts[juz - 1];
  const [nextSura, nextVerse] = juzStarts[juz] || [suras.length + 1, 1];
  const parts = [];
  for (const s of suras) {
    if (s.number < firstSura || s.number > nextSura) continue;
    const from = s.number === firstSura ? firstVerse : 1;
    const to = s.number === nextSura ? nextVerse - 1 : s.verses.length;
    if (from <= to) parts.push({sura: s, from, to});
  }
  return parts;
}

// 3. KARTENRUNDE SPEICHERN: Jede Sure hat ihren eigenen Schlüssel, z. B. "verskarten.an-nas.v1".
const lastSuraKey = 'verskarten.zuletzt';
function storageKey(s) { return 'verskarten.' + s.id + '.v1'; }
function newRound(block, done) {
  const order = shuffle(Array.from({length: blockSize(block)}, (_, i) => i));
  if (order.every((value, i) => value === i)) order.reverse();
  return {block, order, solved: 0, missed: [], done};
}
function save() {
  const saved = writeStore(storageKey(sura), state);
  try { localStorage.setItem(lastSuraKey, sura.id); } catch {}
  element('storage').hidden = saved;
}
// Liest den Stand einer Sure. Ohne gültigen Stand kommt null zurück.
function readRound(s) {
  const r = readStore(storageKey(s));
  if (!Number.isInteger(r.block) || r.block < 0 || r.block >= blockCount(s)) return null;
  const size = blockSize(r.block, s);
  const expected = Array.from({length: size}, (_, i) => i).join(',');
  if (!isCount(r.solved) || r.solved > size || !Array.isArray(r.order) || [...r.order].sort().join(',') !== expected) return null;
  const isBlock = b => isCount(b) && b < blockCount(s);
  // Ältere Speicherstände kennen "done" und "missed" noch nicht.
  const done = Array.isArray(r.done) ? r.done.filter(isBlock) : [];
  if (r.solved === size && !done.includes(r.block)) done.push(r.block);
  const missed = Array.isArray(r.missed) ? r.missed.filter(isCount) : [];
  return {block: r.block, order: r.order, solved: r.solved, missed, done};
}
function lastSura() {
  try {
    const id = localStorage.getItem(lastSuraKey);
    return suras.find(s => s.id === id);
  } catch { return undefined; }
}
// Was du vor der Statistik geschafft hast, startet auf Stufe 1 und wird heute aufgefrischt.
function takeOverOldProgress() {
  let changed = false;
  for (const s of suras) {
    const round = readRound(s);
    for (const block of round ? round.done : []) {
      if (sectionOf(s, block)) continue;
      learned.sections[sectionKey(s, block)] = {level: 1, due: dayNumber()};
      changed = true;
    }
  }
  if (changed) writeStore(learnKey, learned);
}

// 4. WEGWEISER: Der Teil der Adresse nach # bestimmt, was du siehst.
//    (leer) = Hauptmenü, #suren, #juz, #juz-30, #statistik, #mehr, #sure-89 = üben, #juz-30-sure-89 = üben und zurück zum Juz
//    So funktioniert auch die Zurück-Geste auf dem Handy.
const listPosition = {};
function route() {
  const hash = location.hash;
  const [, juzText, suraText] = hash.match(/^#(?:juz-(\d+))?-?(?:sure-(\d+))?$/) || [];
  const juz = juzStarts[juzText - 1] ? Number(juzText) : 0;
  const selected = suras[suraText - 1];
  stop();
  clearQuiz();
  if (selected) openSura(selected, juz);
  else {
    session = false;
    if (juz || hash === '#juz' || hash === '#suren') {
      const parts = showLists(juz || hash === '#juz', juz);
      showPage('lists', juz ? 'Juz ' + juz : 'Suren', juz ? place(parts[0], 'from') + ' bis ' + place(parts[parts.length - 1], 'to') : '114 Suren · 30 Juz');
    } else if (hash === '#statistik') {
      showPage('statistics', 'Statistik', 'Dein Weg, Vers für Vers');
      showStatistics();
    } else if (hash === '#mehr') showPage('more', 'Mehr', 'Lernhilfen und Einstellungen');
    else {
      showPage('menu', 'Verskarten', 'Quran Vers für Vers auswendig lernen');
      showMenu();
    }
  }
  // Zurück in der Liste? Dann wieder an die Stelle, an der du sie verlassen hast.
  window.scrollTo(0, selected ? 0 : listPosition[hash] || 0);
}
function showPage(page, heading, summary) {
  for (const id of ['menu', 'lists', 'statistics', 'more', 'practice']) element(id).hidden = id !== page;
  element('header').className = page === 'menu' ? '' : 'small';
  element('name').textContent = heading;
  element('summary').textContent = summary;
  element('tabs').hidden = page === 'practice';
  for (const link of element('tabs').children) {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = page === 'menu' ? 'Verskarten' : heading + ' · Verskarten';
}

// 5. ÜBEN: Sure öffnen, Methode wählen, Abschnitt starten
function chooseMethod(id) {
  settings.method = id;
  writeStore(settingsKey, settings);
}
// Einen einzelnen Vers kann man nicht sortieren. Dann wird aufgesagt.
function activeMethod() {
  return methodById(settings.method === 'reihenfolge' && blockSize(state.block) === 1 ? 'aufsagen' : settings.method);
}
function openTask(task, method) {
  chooseMethod(method || taskMethod(task));
  session = !method;
  wanted = task.block;
  const target = '#sure-' + task.sura.number;
  if (location.hash === target) route();
  else location.hash = target;
}
function openSura(selected, juz) {
  sura = selected;
  showPage('practice', sura.name, 'Sure ' + sura.number + ' · ' + count(sura.verses.length, 'Vers', 'Verse'));
  element('back').href = juz ? '#juz-' + juz : session ? '#' : '#suren';
  element('back').textContent = juz ? '‹ Juz ' + juz : session ? '‹ Hauptmenü' : '‹ Suren';
  state = readRound(sura) || newRound(0, []);
  const part = juz && juzParts(juz).find(p => p.sura === sura);
  if (wanted !== null) {
    if (state.block !== wanted || state.solved === blockSize(wanted)) state = newRound(wanted, state.done);
    wanted = null;
  } else if (part) {
    // Aus einem Juz geöffnet: in den passenden Abschnitt springen, falls du gerade woanders bist.
    const firstBlock = Math.floor((part.from - 1) / width);
    const lastBlock = Math.floor((part.to - 1) / width);
    if (state.block < firstBlock || state.block > lastBlock) state = newRound(firstBlock, state.done);
  }
  save();
  element('sura').value = sura.id;
  element('blocks').className = blockCount() > 8 ? 'pills strip' : 'pills'; // Lange Suren: seitlich wischen.
  element('blocks').replaceChildren(...Array.from({length: blockCount()}, (_, i) =>
    make('button', {onclick: () => { if (state.block !== i) { session = false; start(i); } }})));
  showExercise();
}
function center(strip, index) {
  const button = strip.children[index];
  strip.scrollLeft = button.offsetLeft - strip.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
}
function start(block) {
  stop();
  state = newRound(block, state.done);
  save();
  showExercise();
}
// Zeichnet alles rund um die Übung und startet sie.
function showExercise() {
  clearQuiz();
  const method = activeMethod();
  const offset = state.block * width;
  element('heading').textContent = title(state.block);
  element('task').textContent = method.task;
  element('result').hidden = true;
  element('help').open = false;
  element('retry').hidden = method.id !== 'reihenfolge';
  element('reference').href = 'https://quran.com/' + sura.number + '/' + (offset + 1);
  tell('');
  showProgress();
  [...element('methodTabs').children].forEach((b, i) => b.setAttribute('aria-current', String(methods[i] === method)));
  center(element('blocks'), state.block);
  center(element('methodTabs'), methods.indexOf(method));
  // Beim Sortieren hörst du am besten vorher zu. Sonst steht das Anhören als Hilfe darunter.
  const first = ['reihenfolge', 'hoeren'].includes(method.id);
  if (first) element('exercise').before(element('listenBox'));
  else element('help').before(element('listenBox'));
  element('listenBox').classList.toggle('voiceOnly', method.id === 'hoeren');
  element('ordered').start = offset + 1;
  element('ordered').replaceChildren(...sectionVerses().map(verse => make('li', {},
    make('button', {class: 'hear', 'aria-label': 'Vers ' + verse + ' anhören', onclick: () => play([verse])}, '▶'), verseText(verse))));
  if (method.id !== 'reihenfolge') return startQuiz(method);
  showCards();
  if (state.solved === blockSize(state.block)) showResult(null);
}
function showProgress() {
  [...element('blocks').children].forEach((b, i) => {
    const entry = sectionOf(sura, i);
    b.textContent = range(i) + ['', '', ' ✓', ' ★'][groupOf(entry)] + (groupOf(entry) === 1 && entry.level ? ' ✓' : '');
    b.setAttribute('aria-label', title(i) + ', ' + groups[groupOf(entry)]);
    b.setAttribute('aria-current', String(i === state.block));
  });
  const entry = sectionOf(sura, state.block);
  element('level').textContent = entry ? 'Stufe ' + entry.level + ' von 6 · ' + groups[groupOf(entry)] + ' · Wiederholung ' + whenText(entry.due) : 'Neuer Abschnitt';
}
function whenText(due) {
  const days = due - dayNumber();
  return days <= 0 ? 'heute' : days === 1 ? 'morgen' : 'in ' + days + ' Tagen';
}

// 6. REIHENFOLGE: Karten antippen
function showCards() {
  const offset = state.block * width;
  element('count').textContent = state.solved + ' von ' + state.order.length;
  element('retry').hidden = state.solved === state.order.length;
  element('exercise').replaceChildren(make('div', {class: 'options'}, ...state.order.map((value, i) => {
    const solved = value < state.solved;
    return make('button', {class: 'card', disabled: solved, onclick: () => pick(i)},
      make('b', {}, solved ? String(offset + value + 1) : String.fromCharCode(65 + i)), make('span', {}, sura.verses[offset + value]));
  })));
}
function pick(position) {
  const offset = state.block * width;
  const expected = state.solved;
  const picked = state.order[position];
  if (sura.verses[offset + picked] !== sura.verses[offset + expected]) {
    const again = state.missed.includes(expected);
    if (!again) { state.missed.push(expected); save(); }
    tell('Vers ' + (offset + expected + 1) + ' kommt jetzt. ' + (again ? 'Er beginnt mit „' + sura.verses[offset + expected].split(' ')[0] + '“.' : 'Versuch eine andere Karte.'));
    return;
  }
  // Manche Verse haben den gleichen Wortlaut (z. B. 109:3 und 109:5). Dann zählt jede der gleichen Karten.
  const other = state.order.indexOf(expected);
  [state.order[position], state.order[other]] = [state.order[other], state.order[position]];
  state.solved++;
  const finished = state.solved === state.order.length;
  if (finished && !state.done.includes(state.block)) state.done.push(state.block);
  save();
  showCards();
  if (listen.aloud) play([offset + expected + 1], {once: true});
  if (finished) finishRound(methodById('reihenfolge'), sectionVerses(), state.missed.map(i => offset + i + 1));
  else tell('Richtig! Welcher Vers folgt?');
}

// 7. ERGEBNIS: Eintragen, zeigen und den nächsten Schritt anbieten
function finishRound(method, verses, missed) {
  const info = recordRound(sura, state.block, method, verses, missed);
  if (!info.saved) element('storage').hidden = false;
  // Den Browser bitten, den Lernstand nicht von selbst zu löschen.
  else if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  element('count').textContent = verses.length + ' von ' + verses.length;
  tell('');
  showProgress();
  showResult({...info, method, asked: verses.length, missed});
}
function showResult(info) {
  const entry = sectionOf(sura, state.block);
  const lines = [];
  let heading = 'Dieser Abschnitt ist sortiert';
  if (info) {
    heading = !info.missed.length ? 'Fehlerfrei!' : info.passed ? 'Geschafft!' : 'Übe das noch einmal';
    lines.push(info.right + ' von ' + info.asked + ' sofort gewusst.' + (info.missed.length ? ' Unsicher: Vers ' + [...info.missed].sort((a, b) => a - b).join(', ') + '.' : ''));
    const old = info.before ? info.before.level : 0;
    if (info.after.level > old) lines.push('Neue Stufe: ' + info.after.level + ' von 6.');
    else if (info.passed && info.early) lines.push('Die Stufe steigt erst wieder am Wiederholungstag. So bleibt es länger im Kopf.');
    else if (info.passed && !info.method.free && info.after.level < pauses.length - 1) lines.push('Für die nächste Stufe sag den Abschnitt frei auf.');
    else if (info.after.level < old) lines.push('Zurück auf Stufe ' + info.after.level + '. Das ist normal, du festigst es jetzt neu.');
  }
  if (entry) lines.push('Nächste Wiederholung: ' + whenText(entry.due) + '.');
  element('resultHeading').textContent = heading;
  element('resultText').textContent = lines.join(' ');

  const buttons = [];
  const add = (text, action) => buttons.push(make('button', {class: 'action' + (buttons.length ? ' secondary' : ''), onclick: action}, text));
  const move = block => { start(block); element('heading').scrollIntoView(); };
  const again = () => add('Noch einmal', () => move(state.block));
  const due = dueSections().filter(d => d.sura !== sura || d.block !== state.block);
  const failed = info && !info.passed;
  if (failed) again();
  if (session && due.length) add('Nächste Wiederholung (noch ' + due.length + ')', () => openTask(due[0]));
  else if (state.block < blockCount() - 1) add('Weiter: ' + title(state.block + 1), () => move(state.block + 1));
  const next = methods[methods.indexOf(activeMethod()) + 1];
  if (next && !failed) add('Jetzt: ' + next.name, () => changeMethod(next.id));
  if (!failed) again();
  add('Hauptmenü', () => { location.hash = ''; });
  element('resultButtons').replaceChildren(...buttons);
  element('result').hidden = false;
  if (info) {
    element('resultHeading').focus({preventScroll: true});
    element('result').scrollIntoView({block: 'nearest'});
  }
}
function changeMethod(id) {
  chooseMethod(id);
  start(state.block);
  element('heading').scrollIntoView();
}

// 8. START: Auswahl füllen, Knöpfe verbinden, passende Seite zeigen
for (const s of suras) element('sura').append(new Option(s.number + ' · ' + s.name, s.id));
element('sura').onchange = event => { session = false; location.hash = '#sure-' + suras.find(s => s.id === event.target.value).number; };
element('methodTabs').replaceChildren(...methods.map(m => make('button', {onclick: () => changeMethod(m.id)}, m.name)));
element('tabSuras').onclick = () => { location.hash = '#suren'; };
element('tabJuz').onclick = () => { location.hash = '#juz'; };
element('search').oninput = showSuras;
element('list').onclick = () => { listPosition[location.hash] = window.scrollY; };
element('retry').onclick = () => start(state.block);
element('export').onclick = exportBackup;
element('import').onchange = importBackup;
history.scrollRestoration = 'manual';
loadSettings();
loadLearned();
takeOverOldProgress();
setupPlayer();
window.onhashchange = route;
// Liegt die App über Nacht offen, soll das Hauptmenü am nächsten Tag stimmen.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !element('menu').hidden) showMenu(); });
route();

// 9. OFFLINE: Den Helfer aus sw.js anmelden. Er speichert die Seite auf dem Gerät.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
