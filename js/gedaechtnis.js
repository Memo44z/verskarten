// GEDÄCHTNIS: Schätzt für jeden Vers, wann du ihn vergisst, und legt danach die nächste Wiederholung fest.
//
// Die Rechnung heißt FSRS-6 (Free Spaced Repetition Scheduler) und steckt auch in der Lern-App Anki.
// Ein Vers hat zwei Werte:
//   s = Stärke: Nach so vielen Tagen weißt du ihn noch mit 90 % Wahrscheinlichkeit.
//   d = Schwierigkeit von 1 (leicht) bis 10 (schwer)
// Je knapper vor dem Vergessen du ihn wieder weißt, desto stärker wird er.
//
// Hier wird nur gerechnet. Nichts wird gespeichert oder angezeigt.

// Die 21 Standardwerte von FSRS-6, ermittelt aus vielen Millionen echten Wiederholungen.
const w = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
  1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const decay = -w[20];
const factor = 0.9 ** (1 / decay) - 1;

// Bewertungen: 1 = nicht gewusst, 2 = mit Mühe, 3 = gewusst, 4 = kann ich schon lange
export const longestPause = 60;    // Spätestens nach 60 Tagen kommt jeder Vers wieder dran.
export const recognizePause = 7;   // Wiedererkennen allein bringt höchstens 7 Tage Pause. Mehr gibt es nur fürs freie Aufsagen.
export const usualTarget = 0.95;   // Bei der Wiederholung sollst du den Vers noch mit 95 % Wahrscheinlichkeit können.

const between = (value, low, high) => Math.min(high, Math.max(low, value));

// Wie wahrscheinlich weißt du einen Vers nach so vielen Tagen noch? (0 bis 1)
export function chance(days, strength) { return (1 + factor * days / strength) ** decay; }
// Nach wie vielen Tagen sinkt die Wahrscheinlichkeit auf das Ziel?
export function pauseFor(strength, target = usualTarget) { return strength / factor * (target ** (1 / decay) - 1); }
// Umgekehrt: Welche Stärke gehört zu einer Pause?
export function strengthFor(pause, target = usualTarget) { return pause / pauseFor(1, target); }

const startDifficulty = grade => w[4] - Math.exp((grade - 1) * w[5]) + 1;
function nextDifficulty(d, grade) {
  const moved = d - w[6] * (grade - 3) * (10 - d) / 9;
  return between(w[7] * startDifficulty(4) + (1 - w[7]) * moved, 1, 10);
}
function strongerAfter(s, d, r, grade) {
  const bonus = grade === 2 ? w[15] : grade === 4 ? w[16] : 1;
  return s * (1 + Math.exp(w[8]) * (11 - d) * s ** -w[9] * (Math.exp((1 - r) * w[10]) - 1) * bonus);
}
function weakerAfter(s, d, r) {
  const left = w[11] * d ** -w[12] * ((s + 1) ** w[13] - 1) * Math.exp((1 - r) * w[14]);
  return Math.min(left, s / Math.exp(w[17] * w[18]));
}
function sameDay(s, grade) {
  const change = s ** -w[19] * Math.exp(w[17] * (grade - 3 + w[18]));
  return s * (grade > 1 ? Math.max(change, 1) : change);
}

// Neue Werte für Stärke und Schwierigkeit. Ohne alte Werte ist der Vers neu.
export function nextStrength(old, days, grade) {
  if (!old) return {s: w[grade - 1], d: between(startDifficulty(grade), 1, 10)};
  const {s, d} = old;
  const r = chance(days, s);
  const next = days < 1 ? sameDay(s, grade) : grade === 1 ? weakerAfter(s, d, r) : strongerAfter(s, d, r, grade);
  return {s: between(next, 0.001, 36500), d: nextDifficulty(d, grade)};
}

// EINE WIEDERHOLUNG EINTRAGEN
// old   = {s, d, last, due, free, reps, lapses} oder nichts, wenn der Vers neu ist
// grade = Bewertung von 1 bis 4
// today = Nummer des heutigen Tages
// free  = Hast du ihn frei aufgesagt (true) oder nur wiedererkannt (false)?
export function review(old, grade, today, {free = true, target = usualTarget} = {}) {
  const limit = strengthFor(recognizePause, target);
  if (old && !free && old.s >= limit) {
    // Ein starker Vers wurde nur wiedererkannt. Das beweist wenig, darum bleibt alles, wie es ist.
    // Hast du ihn verwechselt, kommt er zur Sicherheit morgen dran.
    return {...old, due: grade === 1 ? Math.min(old.due, today + 1) : old.due};
  }
  const {s, d} = nextStrength(old, old ? Math.max(0, today - old.last) : 0, grade);
  const strength = free || grade === 1 ? s : Math.min(s, limit);
  const pause = grade === 1 ? 1 : between(Math.round(pauseFor(strength, target)), 1, longestPause);
  return {
    s: strength, d, last: today, due: today + pause,
    free: grade > 1 && free ? 1 : old ? old.free : 0,
    reps: (old ? old.reps : 0) + 1,
    lapses: (old ? old.lapses : 0) + (old && grade === 1 ? 1 : 0),
  };
}

// Wie fest sitzt ein Vers? 0 = neu, 1 = angefangen, 2 = wird fest, 3 = sitzt
export const groups = ['neu', 'angefangen', 'wird fest', 'sitzt'];
export function groupOf(memory) {
  if (!memory) return 0;
  const pause = memory.due - memory.last;
  // Ab 21 Tagen Pause gilt ein Vers als fest, so rechnet auch Anki.
  return pause >= 21 && memory.free ? 3 : pause >= 7 ? 2 : 1;
}
