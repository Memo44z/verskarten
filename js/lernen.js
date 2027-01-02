// LERNLOGIK: Was kannst du, was ist heute dran, was kommt als Nächstes?
// Hier wird nur gerechnet, nichts angezeigt.
import {suras, juzStarts} from '../daten/suren.js';
import {courses} from '../daten/kurse.js';
import {treasures} from '../daten/besondere.js';
import {pageStarts} from '../daten/seiten.js';
import {chance, groupOf, longestPause, review, usualTarget} from './gedaechtnis.js';
import {device, markOf, markOrder, seconds, state, withMark} from './speicher.js';
import {dayNumber, shuffle, sum} from './werkzeug.js';

export {suras, juzStarts, courses};

// 1. ABSCHNITTE: höchstens fünf Verse und höchstens etwa 50 Wörter.
//    Kurze Suren haben also Fünfer-Abschnitte, lange Verse bekommen kleinere.
const mostVerses = 5;
const mostWords = 50;
const known = new Map(); // schon berechnete Einteilungen
export function sectionsOf(s, from = 1, to = s.verses.length) {
  const key = s.number + ':' + from + '-' + to;
  if (known.has(key)) return known.get(key);
  const sections = [];
  let start = from;
  let words = 0;
  for (let verse = from; verse <= to; verse++) {
    const length = s.verses[verse - 1].split(' ').length;
    if (verse > start && (verse - start === mostVerses || words + length > mostWords)) {
      sections.push({sura: s, from: start, to: verse - 1});
      start = verse;
      words = 0;
    }
    words += length;
  }
  sections.push({sura: s, from: start, to});
  known.set(key, sections);
  return sections;
}
export const versesOf = ({from, to}) => Array.from({length: to - from + 1}, (_, i) => from + i);
export const sectionTitle = ({from, to}) => from === to ? 'Vers ' + from : 'Verse ' + from + '–' + to;

// Ein Juz und eine Buchseite bestehen aus Teilen: {sura, from, to}. Sie enden dort, wo der oder die nächste beginnt.
const theEnd = [suras.length + 1, 1];
export const juzParts = juz => partsBetween(juzStarts[juz - 1], juzStarts[juz] || theEnd);
export const pageParts = page => partsBetween(pageStarts[page - 1], pageStarts[page] || theEnd);
function partsBetween([firstSura, firstVerse], [nextSura, nextVerse]) {
  const parts = [];
  for (const s of suras) {
    if (s.number < firstSura || s.number > nextSura) continue;
    const from = s.number === firstSura ? firstVerse : 1;
    const to = s.number === nextSura ? nextVerse - 1 : s.verses.length;
    if (from <= to) parts.push({sura: s, from, to});
  }
  return parts;
}

// BUCHSEITEN: Auf welcher der 604 Seiten steht ein Vers, und zu welchem Juz gehört die Seite?
export const isBefore = ([sura, verse], [otherSura, otherVerse]) => sura < otherSura || (sura === otherSura && verse < otherVerse);
export const pageOf = place => pageStarts.filter(start => !isBefore(place, start)).length;
export const juzOfPage = page => juzStarts.filter(start => !isBefore(pageStarts[page - 1], start)).length;
export const pageCount = pageStarts.length;
// Teilt eine Sure nach Buchseiten auf, so wie sectionsOf sie in Abschnitte teilt.
export function leavesOf(s, from = 1, to = s.verses.length) {
  const leaves = [];
  for (let page = pageOf([s.number, from]); page <= pageOf([s.number, to]); page++) {
    const part = pageParts(page).find(p => p.sura === s);
    leaves.push({sura: s, from: Math.max(from, part.from), to: Math.min(to, part.to), page});
  }
  return leaves;
}

// 2. STAND EINES VERSES, EINES ABSCHNITTS, EINER SURE
export const memoryOf = (s, verse) => state.verses[s.number + ':' + verse];
export function countGroups(part) { // [neu, angefangen, wird fest, sitzt]
  const counts = [0, 0, 0, 0];
  for (let verse = part.from; verse <= part.to; verse++) counts[groupOf(memoryOf(part.sura, verse))]++;
  return counts;
}
export const wholeSura = s => ({sura: s, from: 1, to: s.verses.length});
export const isLearned = part => countGroups(part)[0] === 0;
export const isFirm = part => countGroups(part)[3] === part.to - part.from + 1;

// DER HAKEN: Er kommt, wenn du jeden Vers zweimal fehlerfrei frei aufgesagt hast, an zwei verschiedenen Tagen.
// Am selben Tag zählt es nur einmal, denn da hilft noch das Kurzzeitgedächtnis. Weißt du einen Vers nicht, geht es einen Schritt zurück.
export function countRight(before, {clean, free, grade}, today) {
  const {right = 0, rightDay = 0} = before || {};
  if (free && grade === 1) return right === 2 ? {right: 1, rightDay: today} : {right: 0, rightDay: 0};
  if (clean && free && right < 2 && today > rightDay) return {right: right + 1, rightDay: today};
  return {right, rightDay};
}
// Wie weit sind diese Stellen? level: 0 = noch nicht, 1 = alles einmal fehlerfrei, 2 = Haken
export function sealOf(parts) {
  const all = parts.flatMap(part => versesOf(part).map(verse => (memoryOf(part.sura, verse) || {}).right || 0));
  return {level: Math.min(...all), once: all.filter(Boolean).length, twice: all.filter(right => right === 2).length, all: all.length};
}
// Der erste Abschnitt, in dem dich fehlerfreies Aufsagen heute dem Haken näher bringt
export const sealStep = (parts, today = dayNumber()) => parts.flatMap(part => sectionsOf(part.sura, part.from, part.to))
  .find(section => versesOf(section).some(verse => { const {right = 0, rightDay = 0} = memoryOf(section.sura, verse) || {}; return right < 2 && rightDay < today; }));

export function nextReview(part) { // der früheste Termin, oder null
  const days = versesOf(part).map(verse => memoryOf(part.sura, verse)).filter(Boolean).map(m => m.due);
  return days.length ? Math.min(...days) : null;
}
// Wie weit ist ein Abschnitt mit einer bestimmten Methode? 0 = offen, 1 = geübt, 2 = fehlerfrei
export function methodMark(part, method) {
  if (method === 'bedeutung') return Math.min(...versesOf(part).map(verse => state.sense[part.sura.number + ':' + verse] || 0));
  if (method === 'nummer') return Math.min(...versesOf(part).map(verse => state.place[part.sura.number + ':' + verse] || 0));
  // Verse mit nur einem Wort haben keinen Anfang und kein Ende. Bei „Paare“ zählen sie deshalb nicht mit.
  const verses = versesOf(part).filter(verse => method !== 'paare' || part.sura.verses[verse - 1].includes(' '));
  return verses.length ? Math.min(...verses.map(verse => {
    const m = memoryOf(part.sura, verse);
    return m ? markOf(m.marks, method) : 0;
  })) : 0;
}

// 3. KURS UND LEKTIONEN
// Ziel „lernen und verstehen“: Dann gehört zu jedem Vers auch seine Bedeutung.
export const wantsMeaning = () => state.profile.goal === 'verstehen';
export const courseById = id => id === 'juz' ? myJuz() : courses.find(c => c.id === id);
// Der eigene Kurs aus frei gewählten Juz. numbers = [30, 29] heißt: erst Juz 30, dann Juz 29.
const juzCourses = {};
export function juzCourse(numbers) {
  const key = numbers.join();
  if (!juzCourses[key]) {
    const parts = numbers.flatMap(juzParts);
    const [first, last] = [parts[0].sura.name, parts[parts.length - 1].sura.name];
    juzCourses[key] = {
      id: 'juz', name: numbers.length === 1 ? 'Juz ' + numbers[0] : 'Meine Juz',
      info: numbers.length > 1 ? [...numbers.slice(0, 6).map(n => 'Juz ' + n), ...(numbers.length > 6 ? ['und ' + (numbers.length - 6) + ' weitere'] : [])].join(' · ') : first === last ? first + ', ' + sectionTitle(parts[0]) : 'Von ' + first + ' bis ' + last + '.',
      // Eine Sure, die über die Grenze geht, kommt nur mit ihren Versen aus diesem Juz vor.
      units: parts.map(({sura: s, from, to}) => from === 1 && to === s.verses.length ? s.number : [s.number, from, to, s.name + ', ' + sectionTitle({from, to})]),
    };
  }
  return juzCourses[key];
}
const myJuz = () => state.profile.juz && state.profile.juz.length ? juzCourse(state.profile.juz) : undefined;
export const allCourses = () => [...courses, myJuz()].filter(Boolean);
export function unitPart(unit) {
  if (typeof unit === 'number') return {...wholeSura(suras[unit - 1]), name: suras[unit - 1].name};
  const [number, from, to, name] = unit;
  return {sura: suras[number - 1], from, to, name};
}
// Die besonderen Verse, die nur ein Teil einer Sure sind, zum Beispiel Āyat al-Kursī
export const specialPlaces = treasures.flatMap(t => t.units.filter(Array.isArray).map(unit => unitPart([...unit, t.name])));
export const lessonsOf = unit => { const {sura: s, from, to} = unitPart(unit); return sectionsOf(s, from, to); };
export function defaultCourse() {
  // Wer noch nichts gewählt hat, bekommt den Einstieg. Wer schon weiter ist, den passenden Kurs.
  const started = Object.keys(state.verses).map(key => Number(key.split(':')[0]));
  const [first, amma] = courses;
  if (started.every(n => first.units.includes(n))) return first;
  return started.every(n => n >= 78 || n === 1) ? amma : courseById('quran');
}
export const currentCourse = () => courseById(state.profile.course) || defaultCourse();
export function nextLesson(course = currentCourse()) {
  if (course.free) return nextFree();
  for (const unit of course.units) for (const lesson of lessonsOf(unit)) if (!isLearned(lesson)) return lesson;
  return null;
}
// Freies Lernen: Weiter geht es in der Sure, in der du zuletzt etwas Neues gelernt hast. Ist keine angefangen, suchst du dir eine aus (null).
function nextFree() {
  let latest = null;
  for (const [key, m] of Object.entries(state.verses)) {
    const s = suras[key.split(':')[0] - 1];
    const newer = !latest || m.first > latest.first || (m.first === latest.first && m.t > latest.t);
    if (newer && !isLearned(wholeSura(s))) latest = {s, first: m.first, t: m.t};
  }
  return latest ? sectionsOf(latest.s).find(lesson => !isLearned(lesson)) : null;
}
export function courseProgress(course) {
  let done = 0, all = 0;
  for (const unit of course.units) for (const lesson of lessonsOf(unit)) { all++; if (isLearned(lesson)) done++; }
  return {done, all};
}

// 4. WIEDERHOLEN: Welche Verse sind dran? Am längsten wartende Suren zuerst, innerhalb der Sure der Reihe nach.
export function dueVerses(today = dayNumber()) {
  const bySura = new Map();
  for (const [key, m] of Object.entries(state.verses)) {
    if (m.due > today) continue;
    const [number, verse] = key.split(':').map(Number);
    if (!bySura.has(number)) bySura.set(number, []);
    bySura.get(number).push({sura: suras[number - 1], verse, m});
  }
  const lists = [...bySura.values()].sort((a, b) => Math.min(...a.map(x => x.m.due)) - Math.min(...b.map(x => x.m.due)));
  return lists.flatMap(list => list.sort((a, b) => a.verse - b.verse));
}
// Schwierige Verse: oft vergessen oder von FSRS als schwer eingeschätzt
export function hardVerses(most = Infinity) {
  return Object.entries(state.verses)
    .filter(([, m]) => groupOf(m) < 3 && (m.lapses >= 1 || m.d >= 6.5))
    .sort(([, a], [, b]) => b.d + b.lapses - a.d - a.lapses)
    .slice(0, most)
    .map(([key, m]) => { const [number, verse] = key.split(':').map(Number); return {sura: suras[number - 1], verse, m}; });
}

// 5. LEKTION BAUEN: Hören, verstehen, abfragen, verbinden, frei aufsagen.
//    Ein Schritt ist {type, sura, verse} oder {type, sura, verses}.
const longVerse = 12; // Ab so vielen Wörtern wird ein Vers in Teilen gebaut.
const words = (s, verse) => s.verses[verse - 1].split(' ').length;
export const partsOf = length => length <= longVerse ? 1 : Math.ceil(length / 8);
export function lessonSteps({sura: s, from, to}) {
  const verses = versesOf({from, to});
  const steps = [];
  const add = (type, verse, more) => steps.push({type, sura: s.number, verse, ...more});
  for (const verse of verses) {
    add('kennen', verse);
    const parts = partsOf(words(s, verse));
    if (parts > 1) for (let part = 0; part < parts; part++) add('bauen', verse, {part});
    else add(words(s, verse) > 2 ? 'bauen' : 'luecken', verse);
    if (verse > from) add('naechster', verse); // die Verbindung zum Vers davor
    if (wantsMeaning()) add('bedeutung', verse);
  }
  if (verses.length > 2) steps.push({type: 'reihenfolge', sura: s.number, verses});
  for (const verse of verses) add('aufsagen', verse);
  return steps;
}
// Lückentext im Buch: Vers für Vers. Jeder Schritt weiß, wo die Übung beginnt und endet, damit die Seite stimmt.
export function bookSteps(parts) {
  const places = parts.flatMap(part => versesOf(part).map(verse => [part.sura.number, verse]));
  return places.map(([sura, verse]) => ({type: 'buch', sura, verse, first: places[0], last: places[places.length - 1]}));
}
// Welches ist Vers 5? Höchstens zehn Fragen, durcheinander. Nummern, die du noch nicht auf Anhieb wusstest, kommen zuerst dran.
export const mostNumbers = 10;
export function numberSteps(part) {
  const known = verse => state.place[part.sura.number + ':' + verse] === 2 ? 1 : 0;
  const chosen = shuffle(versesOf(part)).sort((a, b) => known(a) - known(b)).slice(0, mostNumbers);
  return shuffle(chosen).map(verse => ({type: 'nummer', sura: part.sura.number, verse}));
}
// Für jeden fälligen Vers eine passende Aufgabe: Junge Verse abwechselnd, ältere nur noch aus dem Kopf.
export function reviewSteps(list) {
  const steps = [];
  let i = 0;
  while (i < list.length) {
    const {sura: s} = list[i];
    // Aufeinanderfolgende Verse derselben Sure gehören zusammen.
    const run = [list[i++]];
    while (i < list.length && list[i].sura === s && list[i].verse === run[run.length - 1].verse + 1 && run.length < mostVerses) run.push(list[i++]);
    const young = run.every(({m}) => m.due - m.last < 4);
    if (young && run.length > 2) steps.push({type: 'reihenfolge', sura: s.number, verses: run.map(x => x.verse)});
    if (wantsMeaning()) { const {verse, m} = run[run[0].m.reps % run.length]; if (m) steps.push({type: 'bedeutung', sura: s.number, verse}); } // je Gruppe ein Vers
    for (const {verse, m} of run) {
      const type = m.due - m.last < 4 && m.reps % 2 === 1 && run.length < 3 ? ['luecken', 'naechster', 'bauen'][m.reps % 3] : 'aufsagen';
      steps.push({type, sura: s.number, verse});
    }
  }
  return steps;
}

// PRÜFUNG wie beim Lehrer: Du bekommst eine zufällige Stelle und sagst ab dort die nächsten Verse auf.
//    Stellen, die du bald vergessen könntest, kommen eher dran, und jede Sure höchstens so oft wie nötig.
const follow = 3; // so viele Verse sagst du weiter auf
export function examPlaces() {
  const places = [];
  for (const [key, m] of Object.entries(state.verses)) {
    const [number, verse] = key.split(':').map(Number);
    const verses = [];
    while (verses.length < follow && state.verses[number + ':' + (verse + verses.length + 1)]) verses.push(verse + verses.length + 1);
    if (verses.length) places.push({sura: number, verse, verses, m});
  }
  return places;
}
export function examSteps(most = 5, today = dayNumber(), random = Math.random) {
  const chosen = [];
  let open = examPlaces().map(p => ({...p, order: random() * chance(Math.max(0, today - p.m.last), p.m.s) ** 4}));
  while (chosen.length < most && open.length) {
    const uses = sura => chosen.filter(c => c.sura === sura).length;
    const least = Math.min(...open.map(p => uses(p.sura)));
    const [best] = open.filter(p => uses(p.sura) === least).sort((a, b) => a.order - b.order);
    chosen.push(best);
    // Kein Vers soll zweimal gefragt werden.
    open = open.filter(p => p.sura !== best.sura || p.verses.every(v => !best.verses.includes(v)));
  }
  return chosen.map(({sura, verse, verses}) => ({type: 'weiter', sura, verse, verses}));
}

// 6. ERGEBNIS EINTRAGEN
//    results = {'114:1': [{free, ok, grade}, …]}  alle Antworten einer Runde, der Reihe nach
//    method  = wenn eine einzelne Methode geübt wurde
export function gradeOf(answers) {
  const free = answers.filter(a => a.free);
  if (free.length) {
    // Beim freien Aufsagen zählt der erste Versuch.
    const grade = free[0].grade;
    const slips = answers.filter(a => !a.free && !a.ok).length;
    return {free: true, grade: grade === 3 && slips > 1 ? 2 : grade};
  }
  return {free: false, grade: Math.min(...answers.map(a => a.ok ? 3 : a.grade))};
}
export function recordRun({results, method = null, time = 0}, today = dayNumber()) {
  const target = state.profile.target || usualTarget;
  const verses = [];
  let answers = 0, right = 0;
  const touched = Object.values(results).filter(list => list.length).length;
  let relieved = 0; // fällige Verse, die jetzt nicht mehr fällig sind
  for (const [key, list] of Object.entries(results)) {
    if (!list.length) continue;
    answers += list.length;
    right += list.filter(a => a.ok).length;
    // Die Bedeutung zählt für sich. Wer sie nicht weiß, hat den Vers ja nicht vergessen.
    const sense = list.filter(a => a.sense);
    if (sense.length) state.sense[key] = Math.max(state.sense[key] || 0, sense.every(a => a.ok) ? 2 : 1);
    // Genauso die Versnummer.
    const numbers = list.filter(a => a.number);
    if (numbers.length) state.place[key] = Math.max(state.place[key] || 0, numbers.every(a => a.ok) ? 2 : 1);
    const text = list.filter(a => !a.sense && !a.number);
    if (!text.length) continue;
    const {free, grade} = gradeOf(text);
    const before = state.verses[key];
    const after = {marks: 0, ...review(before, grade, today, {free, target}), t: seconds()};
    after.marks = before ? before.marks : 0;
    after.first = before ? before.first : today;
    if (method && markOrder.includes(method)) after.marks = withMark(after.marks, method, text.every(a => a.ok) ? 2 : 1);
    state.verses[key] = after;
    const clean = text.every(a => a.ok);
    Object.assign(after, countRight(before, {clean, free, grade}, today));
    verses.push({key, free, grade, before, after, clean});
    if (before && before.due <= today && after.due > today) relieved++;
  }
  addToDay({answers, right, rounds: 1, time}, today);
  if (method) {
    const rows = state.methods[method] = state.methods[method] || {};
    const old = rows[device] || [0, 0, 0];
    rows[device] = [old[0] + answers, old[1] + right, old[2] + 1];
  }
  return {verses, touched, answers, right, relieved, time};
}
// Spalten eines Tages: [Aufgaben, richtig, Runden, Sekunden, gehörte Verse, Tagesplan geschafft, Bonus geschafft]
export function addToDay({answers = 0, right = 0, rounds = 0, time = 0, heard = 0, plan = 0, bonus = 0}, today = dayNumber()) {
  const rows = state.days[today] = state.days[today] || {};
  const old = rows[device] || [0, 0, 0, 0, 0, 0, 0];
  rows[device] = [old[0] + answers, old[1] + right, old[2] + rounds, old[3] + Math.round(time), old[4] + heard, Math.max(old[5], plan), Math.max(old[6], bonus)];
}
export function dayTotals(day) {
  const rows = Object.values(state.days[day] || {});
  const column = i => sum(rows.map(row => row[i]));
  return {day, answers: column(0), right: column(1), rounds: column(2), time: column(3), heard: column(4), plan: Math.max(0, ...rows.map(r => r[5])), bonus: Math.max(0, ...rows.map(r => r[6]))};
}

// 7. SERIE: Tage in Folge. Eine einzige Runde am Tag genügt.
//    Alle sieben Tage verdienst du einen Schutztag (höchstens zwei). Er rettet die Serie, wenn du einmal aussetzt.
export function streak(today = dayNumber()) {
  const practiced = Object.keys(state.days).map(Number).filter(day => day <= today && dayTotals(day).rounds > 0).sort((a, b) => a - b);
  let days = 0, shields = 0, best = 0;
  const saved = [];
  if (practiced.length) {
    const known = new Set(practiced);
    for (let day = practiced[0]; day <= today; day++) {
      if (known.has(day)) {
        days++;
        best = Math.max(best, days);
        if (days % 7 === 0) shields = Math.min(2, shields + 1);
      } else if (day === today) break; // Heute darf noch fehlen, der Tag ist ja nicht vorbei.
      else if (shields) { shields--; saved.push(day); }
      else days = 0;
    }
  }
  return {days, shields, best, saved};
}

// 8. ZAHLEN FÜR STAND UND STATISTIK
export function totals() {
  const counts = [0, 0, 0, 0];
  for (const m of Object.values(state.verses)) counts[groupOf(m)]++;
  counts[0] = 6236 - counts[1] - counts[2] - counts[3];
  return counts;
}
export function forecast(days, today = dayNumber()) { // Verse je Tag, der erste Eintrag ist heute samt Überfälligem
  const list = Array(days).fill(0);
  for (const m of Object.values(state.verses)) {
    const i = Math.max(0, m.due - today);
    if (i < days) list[i]++;
  }
  return list;
}
export function allTime() {
  const days = Object.keys(state.days).map(dayTotals);
  return {
    answers: sum(days.map(d => d.answers)), right: sum(days.map(d => d.right)), rounds: sum(days.map(d => d.rounds)),
    time: sum(days.map(d => d.time)), days: days.filter(d => d.rounds).length, plans: sum(days.map(d => d.plan)), heard: sum(days.map(d => d.heard)),
  };
}
// Welcher Anteil eines Juz ist schon gelernt?
export function juzShare(juz) {
  let all = 0, done = 0;
  for (const part of juzParts(juz)) { const c = countGroups(part); all += part.to - part.from + 1; done += part.to - part.from + 1 - c[0]; }
  return done / all;
}
// Ganze Suren, die du kannst: die am längsten nicht am Stück aufgesagte zuerst
export function wholeCandidates(today = dayNumber()) {
  const numbers = [...new Set(Object.keys(state.verses).map(key => Number(key.split(':')[0])))];
  return numbers.map(n => suras[n - 1]).filter(s => isLearned(wholeSura(s)) && today - (state.whole[s.number] || 0) >= 7)
    .sort((a, b) => (state.whole[a.number] || 0) - (state.whole[b.number] || 0) || b.number - a.number);
}

// 9. DAS KANN ICH SCHON: Suren, die du schon auswendig kannst, kommen in den nächsten Tagen zur Kontrolle dran.
export function addKnown(numbers, today = dayNumber()) {
  numbers.forEach((number, i) => {
    for (let verse = 1; verse <= suras[number - 1].verses.length; verse++) {
      const key = number + ':' + verse;
      if (state.verses[key]) continue;
      const m = review(null, 4, today, {free: true});
      state.verses[key] = {...m, free: 0, due: today + 1 + i % 5, marks: 0, t: seconds(), first: 0}; // first 0 = konntest du schon vorher
    }
  });
}
export {longestPause};
