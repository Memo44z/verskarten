// LERNLOGIK: Merkt sich, was du kannst, und entscheidet, was heute dran ist.
// Hier wird nur gerechnet und gespeichert, nichts angezeigt.
'use strict';

const width = 5; // So viele Verse hat ein Abschnitt höchstens.

// 1. STUFEN: Jeder Abschnitt hat eine Stufe von 0 bis 6.
//    Je höher die Stufe, desto länger ist die Pause bis zur nächsten Wiederholung (in Tagen).
const pauses = [0, 1, 3, 7, 14, 30, 60];
const recognizeLimit = 3; // Wiedererkennen bringt dich bis Stufe 3. Höher geht es nur mit freiem Aufsagen.
const groups = ['neu', 'angefangen', 'wird fest', 'sitzt'];
function groupOf(entry) {
  if (!entry) return 0;
  return entry.level < 2 ? 1 : entry.level < 4 ? 2 : 3;
}

// 2. TAGE: Jeder Tag bekommt eine laufende Nummer. So lässt sich leicht rechnen: morgen = heute + 1.
function dayNumber(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

// 3. BEWERTEN: Aus dem alten Stand und dem Ergebnis entsteht der neue Stand.
//    entry = {level, due}; due ist der Tag der nächsten Wiederholung.
function judge(entry, passed, free, today) {
  const {level, due} = entry || {level: 0, due: today};
  const isDue = due <= today;
  if (passed) {
    if (!isDue) return {level, due}; // Zu früh geübt: schön, aber die Stufe steigt erst am Wiederholungstag.
    const next = free || level < recognizeLimit ? Math.min(level + 1, pauses.length - 1) : level;
    return {level: next, due: today + pauses[next]};
  }
  if (!isDue) return {level, due: Math.min(due, today + 1)}; // Unsicher? Dann morgen noch einmal.
  const next = level ? Math.max(1, level - 2) : 0;
  return {level: next, due: next ? today + 1 : today};
}
// Ein Patzer ist erlaubt, aber nur bei vier oder mehr Versen.
function isPassed(asked, missed) { return missed <= (asked >= 4 ? 1 : 0); }

// Leichte Methoden zuerst, danach immer mehr aus dem Kopf.
function recommend(level, size) {
  if (size === 1) return level < recognizeLimit ? 'luecken' : 'aufsagen';
  return ['reihenfolge', 'naechster', 'luecken', 'aufsagen'][Math.min(level, 3)];
}

// 4. SPEICHER: Alles liegt nur auf deinem Gerät.
const learnKey = 'verskarten.lernstand.v1';
const learned = {
  sections: {}, // '114-0': {level, due}   Sure 114, Abschnitt 0
  days: {},     // 20813: {verses, right, rounds}
  hard: {},     // '114:4': 2              so oft verwechselt
  methods: {},  // reihenfolge: {verses, right, rounds}
};
const isCount = value => Number.isInteger(value) && value >= 0;
function readStore(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' ? value : {};
  } catch { return {}; }
}
function writeStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
function loadLearned() {
  const saved = readStore(learnKey);
  // Nur gültige Einträge übernehmen. So kann ein kaputter Speicher die Seite nicht lahmlegen.
  const copy = (name, valid) => {
    learned[name] = {};
    for (const [key, value] of Object.entries(saved[name] || {})) if (valid(value, key)) learned[name][key] = value;
  };
  const tally = v => v && isCount(v.verses) && isCount(v.right) && isCount(v.rounds);
  copy('sections', (v, key) => {
    const [number, block] = key.split('-').map(Number);
    return v && isCount(v.level) && v.level < pauses.length && Number.isInteger(v.due) && suras[number - 1] && block >= 0 && block * width < suras[number - 1].verses.length;
  });
  copy('days', tally);
  copy('methods', tally);
  copy('hard', (v, key) => {
    const [number, verse] = key.split(':').map(Number);
    return isCount(v) && v > 0 && suras[number - 1] && Boolean(suras[number - 1].verses[verse - 1]);
  });
}
const sectionKey = (s, block) => s.number + '-' + block;
const sectionOf = (s, block) => learned.sections[sectionKey(s, block)];

// 5. RUNDE EINTRAGEN: verses = geübte Versnummern, missed = davon nicht sofort gewusst.
function recordRound(s, block, method, verses, missed) {
  const today = dayNumber();
  const right = verses.length - missed.length;
  const passed = isPassed(verses.length, missed.length);
  const before = sectionOf(s, block);
  const after = judge(before, passed, method.free, today);
  learned.sections[sectionKey(s, block)] = after;
  for (const [table, key] of [[learned.days, today], [learned.methods, method.id]]) {
    const old = table[key] || {verses: 0, right: 0, rounds: 0};
    table[key] = {verses: old.verses + verses.length, right: old.right + right, rounds: old.rounds + 1};
  }
  // Schwierige Verse: Jeder Patzer zählt hoch, jedes sofortige Wissen wieder herunter.
  for (const verse of verses) {
    const key = s.number + ':' + verse;
    const count = (learned.hard[key] || 0) + (missed.includes(verse) ? 1 : -1);
    if (count > 0) learned.hard[key] = Math.min(count, 5);
    else delete learned.hard[key];
  }
  const saved = writeStore(learnKey, learned);
  return {right, passed, before, after, saved, early: Boolean(before) && before.due > today};
}

// 6. AUSWERTEN
// Fällige Abschnitte: die am längsten wartenden zuerst.
function dueSections(today = dayNumber()) {
  return Object.entries(learned.sections)
    .filter(([, entry]) => entry.due <= today)
    .sort(([, a], [, b]) => a.due - b.due || a.level - b.level)
    .map(([key, entry]) => {
      const [number, block] = key.split('-').map(Number);
      return {sura: suras[number - 1], block, entry};
    });
}
// Tage in Folge. Heute darf noch fehlen, der Tag ist ja nicht vorbei.
function streak(today = dayNumber()) {
  let day = learned.days[today] ? today : today - 1;
  let count = 0;
  while (learned.days[day]) { count++; day--; }
  return count;
}
// Wie viele Verse einer Sure sind neu, angefangen, werden fest, sitzen?
function verseGroups(s) {
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < s.verses.length; i++) counts[groupOf(sectionOf(s, Math.floor(i / width)))]++;
  return counts;
}
// Der nächste neue Abschnitt: erst die angefangene Sure zu Ende, dann die nächste.
// Im Juz ʿAmma geht es wie üblich von hinten nach vorn, sonst vorwärts.
function nextNew(start) {
  let s = start || suras[113];
  for (let tries = 0; tries < suras.length; tries++) {
    for (let block = 0; block * width < s.verses.length; block++) if (!sectionOf(s, block)) return {sura: s, block};
    s = s.number > 78 ? suras[s.number - 2] : s.number === 78 ? suras[0] : suras[s.number === 77 ? 113 : s.number];
  }
  return null;
}
function nextTask(start) {
  return dueSections()[0] || nextNew(start);
}
