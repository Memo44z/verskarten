// SPEICHER: Dein Lernstand. Laden, sichern, zusammenführen.
//
// Alles liegt auf deinem Gerät. Zwei Stände (Handy und PC) lassen sich mit merge() vereinen,
// ohne dass etwas verloren geht. Darum trägt jeder Vers die Uhrzeit seiner letzten Änderung,
// und jedes Gerät zählt seine Übungen für sich.
import {suras} from '../daten/suren.js';
import {strengthFor, usualTarget} from './gedaechtnis.js';
import {dayNumber, isCount, readStore, writeStore} from './werkzeug.js';

const stateKey = 'verskarten.stand.v2';
const copyKey = 'verskarten.stand.kopie'; // der Stand vom Vortag, falls der Speicher einmal kaputtgeht
const deviceKey = 'verskarten.geraet';

const emptyState = () => ({
  epoch: 0,    // zählt hoch, wenn du alles löschst. Der Stand mit der höheren Zahl gewinnt.
  verses: {},  // '114:1': {s, d, last, due, free, reps, lapses, marks, t, first, right, rightDay}   first = Tag, an dem du ihn gelernt hast
               // right = 0, 1 oder 2 Mal fehlerfrei aufgesagt, rightDay = der Tag des letzten Mals, siehe „Der Haken“ in lernen.js
  days: {},    // 20813: {geraet: [Aufgaben, richtig, Runden, Sekunden, gehörte Verse, Tagesplan, Bonus]}
  methods: {}, // luecken: {geraet: [Aufgaben, richtig, Runden]}
  whole: {},   // 114: 20813  Tag, an dem du die ganze Sure zuletzt aufgesagt hast
  sense: {},   // '114:1': 1 oder 2   Bedeutung geübt oder auf Anhieb gewusst, siehe Methode „Bedeutung“
  place: {},   // '114:5': 1 oder 2   Versnummer geübt oder auf Anhieb gewusst, siehe „Versnummer“ bei der Methode „Reihenfolge“
  signs: {},   // ba: {s, d, last, due, reps, lapses, t}   Buchstaben und Zeichen im Kurs „Arabisch lesen“, siehe schrift.js
  names: {},   // 1: wie bei signs, für Allahs 99 Namen, siehe namen.js
  reading: {}, // b1: {times, right, rightDay, t}   Lektionen dieses Kurses: wie oft geübt, wie oft fehlerfrei und wann zuletzt
  notes: {},   // id: {text, sura, verse, time} oder {gone: true, time}, wenn gelöscht
  stars: {},   // luecken: {on, t}   Methoden mit Stern, sie stehen auf der Startseite. h4560 = gemerkter Hadith
  profile: {}, // {goal, course, last, juz, minutes, anchor, target, t}   goal = auswendig oder verstehen, juz = [30, 29] beim Kurs „juz“,
               // last = der Kurs, den du beendet hast, um frei zu lernen
  plan: null,  // der Tagesplan von heute, siehe plan.js
});
export const state = emptyState();
export const seconds = () => Math.floor(Date.now() / 1000);

// 1. DIESES GERÄT bekommt einen zufälligen Namen, damit sich die Zähler nicht in die Quere kommen.
export const device = (() => {
  let name = null;
  try { name = localStorage.getItem(deviceKey); } catch {}
  if (!/^[a-z0-9]{6,12}$/.test(name || '')) {
    name = Math.random().toString(36).slice(2, 10).padEnd(6, '0');
    writeStore(deviceKey, name);
  }
  return name;
})();

// 2. PRÜFEN: Aus beliebigen Daten wird ein gültiger Stand. Alles Unbrauchbare fällt weg.
//    So kann ein kaputter Speicher oder eine fremde Datei die App nicht lahmlegen.
const isDay = value => Number.isInteger(value) && value > 0 && value < 100000;
const isTime = value => Number.isFinite(value) && value >= 0 && value < 1e14; // Sekunden oder (bei Notizen) Millisekunden
const isVerse = key => {
  const [, number, verse] = /^(\d{1,3}):(\d{1,3})$/.exec(key) || [];
  return Boolean(suras[number - 1] && suras[number - 1].verses[verse - 1]);
};
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const isRow = (row, length) => Array.isArray(row) && row.length <= length && row.length > 0 && row.every(isCount);
function cleanCounters(source, isKey, length) {
  const result = {};
  for (const [key, devices] of Object.entries(object(source))) {
    if (!isKey(key)) continue;
    for (const [name, row] of Object.entries(object(devices))) {
      if (!/^[a-z0-9]{1,12}$/.test(name) || !isRow(row, length)) continue;
      result[key] = result[key] || {};
      result[key][name] = Array.from({length}, (_, i) => row[i] || 0);
    }
  }
  return result;
}
export function cleanState(source) {
  const raw = object(source);
  const result = emptyState();
  if (isCount(raw.epoch)) result.epoch = raw.epoch;
  for (const [key, row] of Object.entries(object(raw.verses))) {
    if (!isVerse(key) || !Array.isArray(row)) continue;
    const [s, d, last, due, free, reps, lapses, marks, t, first = 0, right = 0, rightDay = 0] = row;
    if (!(s > 0 && s <= 36500 && d >= 1 && d <= 10 && isDay(last) && isDay(due) && due >= last && [free, reps, lapses, marks, first, right, rightDay].every(isCount) && isTime(t))) continue;
    result.verses[key] = {s, d, last, due, free: free ? 1 : 0, reps, lapses, marks, t, first, right: rightDay ? Math.min(right, 2) : 0, rightDay: right ? rightDay : 0};
  }
  result.days = cleanCounters(raw.days, key => isDay(Number(key)), 7);
  result.methods = cleanCounters(raw.methods, key => /^[a-z]{1,20}$/.test(key), 3);
  for (const [key, day] of Object.entries(object(raw.whole))) if (suras[key - 1] && isDay(day)) result.whole[key] = day;
  for (const [key, level] of Object.entries(object(raw.sense))) if (isVerse(key) && (level === 1 || level === 2)) result.sense[key] = level;
  for (const [key, level] of Object.entries(object(raw.place))) if (isVerse(key) && (level === 1 || level === 2)) result.place[key] = level;
  for (const [kind, rule] of [['signs', /^[a-z]{1,12}$/], ['names', /^[1-9]\d?$/]]) for (const [id, m] of Object.entries(object(raw[kind]))) {
    if (!rule.test(id) || !m || !(m.s > 0 && m.s <= 36500 && m.d >= 1 && m.d <= 10 && isDay(m.last) && isDay(m.due) && m.due >= m.last && isCount(m.reps) && isCount(m.lapses) && isTime(m.t))) continue;
    result[kind][id] = {s: m.s, d: m.d, last: m.last, due: m.due, reps: m.reps, lapses: m.lapses, t: m.t};
  }
  for (const [id, r] of Object.entries(object(raw.reading))) {
    if (!/^[a-z0-9]{1,12}$/.test(id) || !r || ![r.times, r.right, r.rightDay].every(isCount) || !isTime(r.t)) continue;
    result.reading[id] = {times: r.times, right: r.rightDay ? Math.min(r.right, 2) : 0, rightDay: r.right ? r.rightDay : 0, t: r.t};
  }
  for (const [id, note] of Object.entries(object(raw.notes))) {
    if (!/^[a-z0-9]{1,20}$/.test(id) || !note || !isTime(note.time)) continue;
    if (note.gone) { result.notes[id] = {gone: true, time: note.time}; continue; }
    if (typeof note.text !== 'string') continue;
    const s = suras[note.sura - 1];
    result.notes[id] = {text: note.text.slice(0, 20000), sura: s ? note.sura : 0, verse: s && s.verses[note.verse - 1] ? note.verse : 0, time: note.time};
  }
  for (const [id, star] of Object.entries(object(raw.stars))) if (/^([a-z]{1,20}|h\d{1,6})$/.test(id) && star && isTime(star.t)) result.stars[id] = {on: star.on === true, t: star.t};
  const p = object(raw.profile);
  if (isTime(p.t)) {
    result.profile = {t: p.t};
    if (['auswendig', 'verstehen'].includes(p.goal)) result.profile.goal = p.goal;
    if (/^[a-z]{1,20}$/.test(p.course)) result.profile.course = p.course;
    if (/^[a-z]{1,20}$/.test(p.last)) result.profile.last = p.last;
    if (Array.isArray(p.juz) && p.juz.length <= 30 && new Set(p.juz).size === p.juz.length && p.juz.every(n => isCount(n) && n >= 1 && n <= 30)) result.profile.juz = [...p.juz];
    if ([5, 10, 15, 20, 30].includes(p.minutes)) result.profile.minutes = p.minutes;
    if (/^[a-z]{1,20}$/.test(p.anchor)) result.profile.anchor = p.anchor;
    if ([0.9, 0.95, 0.97].includes(p.target)) result.profile.target = p.target;
  }
  const plan = object(raw.plan);
  if (isDay(plan.day) && Array.isArray(plan.tasks) && isTime(plan.t)) {
    const tasks = plan.tasks.filter(task => task && /^[a-z]{1,20}$/.test(task.id) && isCount(task.goal) && isCount(task.have));
    result.plan = {day: plan.day, t: plan.t, since: isTime(plan.since) ? plan.since : 0, tasks: tasks.map(task => ({...task}))};
  }
  return result;
}

// 3. PACKEN: Verse werden als kurze Listen gespeichert, das spart viel Platz.
const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits;
export function pack(source = state) {
  const verses = {};
  for (const [key, m] of Object.entries(source.verses)) verses[key] = [Math.max(0.001, round(m.s, 3)), round(m.d, 3), m.last, m.due, m.free, m.reps, m.lapses, m.marks, m.t, m.first || 0, m.right || 0, m.rightDay || 0];
  return {app: 'verskarten', version: 2, ...source, verses};
}

// 4. ZUSAMMENFÜHREN: Zwei Stände werden einer.
//    Die Reihenfolge ist egal, und zweimal zusammenführen ändert nichts mehr.
const later = (a, b, timeOf) => {
  if (!a || !b) return a || b;
  if (timeOf(a) !== timeOf(b)) return timeOf(a) > timeOf(b) ? a : b;
  return JSON.stringify(a) > JSON.stringify(b) ? a : b; // gleiche Uhrzeit: feste Regel, damit beide Geräte gleich entscheiden
};
function mergeEach(a, b, join) {
  const result = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) result[key] = join(a[key], b[key], key);
  return result;
}
const mergeCounters = (a, b) => mergeEach(a, b, (x = {}, y = {}) => mergeEach(x, y, (m = [], n = []) =>
  Array.from({length: Math.max(m.length, n.length)}, (_, i) => Math.max(m[i] || 0, n[i] || 0))));
function mergePlans(a, b) {
  if (!a || !b) return a || b;
  if (a.day !== b.day) return a.day > b.day ? a : b;
  // Beide Geräte haben für heute einen Plan. Hast du zwischendurch den Kurs gewechselt, gilt der Plan danach, sonst der ältere.
  // Geschafft ist geschafft.
  const [x, y] = [a.since || 0, b.since || 0];
  const [first, second] = x !== y ? (x > y ? [a, b] : [b, a]) : a.t < b.t || (a.t === b.t && JSON.stringify(a.tasks.map(t => t.id)) <= JSON.stringify(b.tasks.map(t => t.id))) ? [a, b] : [b, a];
  return {...first, tasks: first.tasks.map(task => {
    const twin = second.tasks.find(t => t.id === task.id);
    return twin ? {...task, have: Math.max(task.have, Math.min(twin.have, task.goal))} : task;
  })};
}
export function merge(a, b) {
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  return {
    epoch: a.epoch,
    verses: mergeEach(a.verses, b.verses, (x, y) => {
      const winner = later(x, y, m => m.t);
      return x && y ? {...winner, marks: joinMarks(x.marks, y.marks), first: Math.min(x.first || Infinity, y.first || Infinity) % Infinity || 0} : winner;
    }),
    days: mergeCounters(a.days, b.days),
    methods: mergeCounters(a.methods, b.methods),
    whole: mergeEach(a.whole, b.whole, (x = 0, y = 0) => Math.max(x, y)),
    sense: mergeEach(a.sense, b.sense, (x = 0, y = 0) => Math.max(x, y)),
    place: mergeEach(a.place, b.place, (x = 0, y = 0) => Math.max(x, y)),
    signs: mergeEach(a.signs, b.signs, (x, y) => later(x, y, m => m.t)),
    names: mergeEach(a.names, b.names, (x, y) => later(x, y, m => m.t)),
    reading: mergeEach(a.reading, b.reading, (x, y) => later(x, y, r => r.t)),
    stars: mergeEach(a.stars, b.stars, (x, y) => later(x, y, star => star.t)),
    notes: mergeEach(a.notes, b.notes, (x, y) => later(x, y, n => n.time)),
    profile: later(a.profile.t === undefined ? null : a.profile, b.profile.t === undefined ? null : b.profile, p => p.t) || {},
    plan: mergePlans(a.plan, b.plan),
  };
}

// 5. ABZEICHEN JE METHODE: Für jede Methode zwei Bits in einer Zahl: 0 = offen, 1 = geübt, 2 = fehlerfrei.
//    Die Reihenfolge gehört zum gespeicherten Stand: nur hinten anfügen, nie umsortieren.
export const markOrder = ['reihenfolge', 'paare', 'hoeren', 'naechster', 'luecken', 'bauen', 'aufsagen', 'ganze'];
export function markOf(marks, method) { return Math.floor((marks || 0) / 4 ** markOrder.indexOf(method)) % 4; }
export function withMark(marks, method, value) {
  const old = markOf(marks, method);
  return (marks || 0) + Math.max(0, value - old) * 4 ** markOrder.indexOf(method);
}
function joinMarks(a, b) { return markOrder.reduce((all, method) => withMark(all, method, markOf(b, method)), a); }

// STERNE: Welche Methoden magst du? In der Reihenfolge, in der du sie angetippt hast.
export const hasStar = id => Boolean(state.stars[id] && state.stars[id].on);
export const starred = () => Object.keys(state.stars).filter(hasStar).sort((a, b) => state.stars[a].t - state.stars[b].t);
export function setStar(id, on) {
  state.stars[id] = {on, t: Math.max(Date.now(), state.stars[id] ? state.stars[id].t + 1 : 0)};
  saveState();
}

// 6. ÄLTERE VERSIONEN: Früher wurde pro Abschnitt gespeichert, jetzt pro Vers.
//    read = Funktion, die zu einem Schlüssel den alten Eintrag liefert.
export function fromOldVersion(read) {
  const old = object(read('verskarten.lernstand.v1'));
  const result = emptyState();
  const pauses = [0, 1, 3, 7, 14, 30, 60];
  const width = 5;
  const add = (number, block, {level, due}) => {
    const s = suras[number - 1];
    if (!s || !isCount(block) || !(level in pauses) || !isDay(due)) return;
    for (let verse = block * width + 1; verse <= Math.min((block + 1) * width, s.verses.length); verse++) {
      const pause = Math.max(1, pauses[level]);
      const hard = Number(object(old.hard)[number + ':' + verse]) || 0;
      result.verses[number + ':' + verse] = {
        s: strengthFor(pause, usualTarget), d: Math.min(9, hard ? 5 + hard : 3), last: due - pause, due,
        free: level > 3 ? 1 : 0, reps: Math.max(1, level), lapses: hard ? 1 : 0, marks: 0, t: (due - pause) * 86400, first: due - pause,
      };
    }
  };
  for (const [key, entry] of Object.entries(object(old.sections))) if (entry) add(...key.split('-').map(Number), entry);
  const mark = (number, block, method, value) => {
    for (let verse = block * width + 1; verse <= (block + 1) * width; verse++) {
      const m = result.verses[number + ':' + verse];
      if (m) m.marks = withMark(m.marks, method, value);
    }
  };
  // Noch ältere Versionen kannten nur erledigte Kartenrunden je Sure.
  for (const s of suras) {
    const round = object(read('verskarten.' + s.id + '.v1'));
    const size = Math.min(width, s.verses.length - round.block * width);
    const done = Array.isArray(round.done) ? [...round.done] : [];
    if (isCount(round.block) && round.solved === size) done.push(round.block);
    for (const block of done.filter(isCount)) {
      if (block * width >= s.verses.length) continue;
      if (!result.verses[s.number + ':' + (block * width + 1)]) add(s.number, block, {level: 1, due: dayNumber()});
      mark(s.number, block, 'reihenfolge', 1);
    }
  }
  for (const [method, sections] of Object.entries(object(old.marks))) {
    if (!markOrder.includes(method)) continue;
    for (const [key, value] of Object.entries(object(sections))) if (value === 1 || value === 2) mark(...key.split('-').map(Number), method, value);
  }
  // Übungen aus der Zeit vor der Geräte-Zählung laufen unter dem gemeinsamen Namen „alt“.
  for (const [day, d] of Object.entries(object(old.days))) if (isDay(Number(day)) && d) result.days[day] = {alt: [d.verses, d.right, d.rounds, 0, 0, 0, 0]};
  for (const [method, m] of Object.entries(object(old.methods))) if (m) result.methods[method] = {alt: [m.verses, m.right, m.rounds]};
  const notes = object(read('verskarten.notizen.v1')).list;
  for (const n of Array.isArray(notes) ? notes : []) if (n && typeof n.id === 'string') result.notes[n.id] = {text: n.text, sura: n.sura, verse: n.verse, time: n.time};
  return cleanState(pack(result));
}

// 7. LADEN UND SICHERN
let broken = false; // Konnte beim letzten Mal nicht gespeichert werden?
const listeners = [];
export const whenSaved = listener => listeners.push(listener);
export const savingWorks = () => !broken;
function replaceState(next) {
  const copy = {...next}; // zuerst kopieren, denn next kann state selbst sein
  Object.assign(state, emptyState(), copy);
}

let known = null; // So lag der Stand zuletzt im Speicher. Steht dort etwas anderes, war ein zweites Fenster da.
export function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(stateKey); } catch {}
  known = raw;
  if (raw) {
    try { return replaceState(cleanState(JSON.parse(raw))); } catch {}
    return replaceState(cleanState(readStore(copyKey)));
  }
  replaceState(fromOldVersion(readStore));
}
export function saveState({quiet = false} = {}) {
  joinOtherWindow();
  const text = JSON.stringify(pack());
  try {
    const old = localStorage.getItem(stateKey);
    const saved = readStore(copyKey);
    if (old && saved.copied !== dayNumber()) writeStore(copyKey, {...JSON.parse(old), copied: dayNumber()});
  } catch {}
  broken = !writeStore(stateKey, text);
  if (broken) {
    // Speicher voll? Dann auf die Kopie verzichten und es noch einmal versuchen.
    try { localStorage.removeItem(copyKey); } catch {}
    broken = !writeStore(stateKey, text);
  }
  if (!broken) known = text;
  if (!quiet) for (const listener of listeners) listener();
  return !broken;
}
// ZWEI FENSTER: App und Browser am selben PC teilen sich einen Speicher. Hat das andere Fenster inzwischen etwas gelernt,
// kommt es dazu, statt überschrieben zu werden.
function joinOtherWindow() {
  try {
    const stored = localStorage.getItem(stateKey);
    if (!stored || stored === known) return;
    known = stored;
    replaceState(merge(state, cleanState(JSON.parse(stored))));
  } catch {} // unlesbar: wird gleich ersetzt
}
// Der Browser meldet jedem Fenster, was die anderen speichern. changed läuft, wenn dadurch etwas Neues da ist.
export function watchOtherWindows(changed) {
  window.addEventListener('storage', event => {
    if (event.key !== stateKey) return;
    if (event.newValue === null) { replaceState(emptyState()); known = null; } // dort abgemeldet und alles entfernt
    else joinOtherWindow();
    changed();
  });
}
// Einen anderen Stand dazunehmen. Antwort: Hat sich hier etwas geändert?
// always = auch dann, wenn du inzwischen alles gelöscht hast. So lässt sich eine Sicherung zurückholen.
export function takeIn(other, {always = false, ...options} = {}) {
  const before = JSON.stringify(pack());
  const epoch = Math.max(state.epoch, other.epoch);
  replaceState(always ? merge({...state, epoch}, {...other, epoch}) : merge(state, other));
  const changed = JSON.stringify(pack()) !== before;
  if (changed) saveState(options);
  return changed;
}
// Alles löschen. Die höhere epoch sorgt dafür, dass der alte Stand nicht vom anderen Gerät zurückkommt.
export function eraseAll() {
  const epoch = state.epoch + 1;
  removeStored();
  replaceState({...emptyState(), epoch});
  saveState();
}
// Den Stand nur auf diesem Gerät vergessen, zum Beispiel beim Abmelden. Im Konto bleibt er, wie er ist.
export function forgetHere() {
  removeStored();
  replaceState(emptyState());
}
function removeStored() {
  try {
    for (const key of Object.keys(localStorage)) if (/^verskarten\.[a-z0-9-]+\.v1$/.test(key) || key === copyKey || key === stateKey) localStorage.removeItem(key);
  } catch {}
}

// 8. SICHERUNG ALS TEXT: für Dateien und zum Kopieren auf ein anderes Gerät
export const exportText = () => JSON.stringify({...pack(), saved: new Date().toISOString().slice(0, 10)});
export function importText(text) {
  const data = JSON.parse(text.trim());
  if (!data || data.app !== 'verskarten') throw new Error('Keine Sicherung von Verskarten');
  if (data.version === 2) return cleanState(data);
  // Sicherung aus einer älteren Version
  const old = object(data.data);
  return fromOldVersion(key => { try { return JSON.parse(old[key]); } catch { return {}; } });
}
