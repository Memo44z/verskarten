// TAGESPLAN: Drei Aufgaben und ein Bonus für jeden Tag.
//
// Vorbild ist die klassische Hifz-Schule: jeden Tag Altes wiederholen (Sabqi, Manzil), Neues lernen (Sabaq)
// und es festigen. Warten zu viele Wiederholungen, gibt es an dem Tag nichts Neues.
import {addToDay, courseById, currentCourse, dayTotals, dueVerses, examPlaces, hardVerses, isLearned, lessonSteps, nextLesson, sectionTitle, sectionsOf, suras, versesOf, wantsMeaning, wholeCandidates} from './lernen.js';
import {saveState, seconds, state} from './speicher.js';
import {count, dayNumber, sum} from './werkzeug.js';

export const usualMinutes = 10;
export const minutesPerDay = () => state.profile.minutes || usualMinutes;

// 1. ZEIT SCHÄTZEN: Nach ein paar Runden kennt die App dein eigenes Tempo.
export function secondsPerAnswer() {
  const today = dayNumber();
  const recent = Object.keys(state.days).map(Number).filter(day => today - day < 14).map(dayTotals).filter(d => d.time);
  const answers = sum(recent.map(d => d.answers));
  if (answers < 40) return 15;
  return Math.min(40, Math.max(6, sum(recent.map(d => d.time)) / answers));
}
export const lessonTime = lesson => lessonSteps(lesson).length * secondsPerAnswer(); // Lange Verse werden in Teilen geübt und dauern länger.
export const reviewTime = verses => verses * secondsPerAnswer() * 1.2;
export const reviewSize = 20; // So viele Verse hat eine Wiederholungsrunde höchstens.

// 2. PLAN ERSTELLEN
export function makePlan(today = dayNumber()) {
  const room = minutesPerDay() * 60;
  const due = dueVerses(today).length;
  // since = seit wann dein Lernplan so eingestellt ist. Daran erkennt der Abgleich, welcher Plan nach einem Kurswechsel gilt.
  const since = state.profile.t || 0;
  // Frei lernen: Nur die Wiederholungen sind vorgegeben, dazu eine Runde deiner Wahl.
  if (currentCourse().free) return {day: today, t: seconds(), since, tasks: [due && {id: 'wiederholen', goal: due, have: 0}, {id: 'frei', goal: 1, have: 0}, bonusFor(today)].filter(Boolean)};
  const lesson = nextLesson();
  const tasks = [];
  const place = l => ({sura: l.sura.number, from: l.from, to: l.to});
  if (due) tasks.push({id: 'wiederholen', goal: due, have: 0});
  else if (lesson) tasks.push({id: 'zuhoeren', goal: 3 * versesOf(lesson).length, have: 0, ...place(lesson)}); // dreimal anhören

  // Bremse für Neues: Erst wenn neben den Wiederholungen noch Zeit bleibt, kommt eine neue Lektion.
  const tooMuch = reviewTime(due) > room * 0.7;
  if (lesson && !tooMuch) tasks.push({id: 'neu', goal: minutesPerDay() >= 30 ? 3 : minutesPerDay() >= 20 ? 2 : 1, have: 0});

  const [whole] = wholeCandidates(today);
  const hard = hardVerses().length;
  const recent = recentSection(today);
  const choices = [
    whole && {id: 'ganze', goal: 1, have: 0, sura: whole.number},
    hard >= 3 && {id: 'schwer', goal: 1, have: 0},
    recent && {id: 'sortieren', goal: 1, have: 0, ...place(recent)},
    recent && wantsMeaning() && {id: 'sinn', goal: 1, have: 0, ...place(recent)},
    examPlaces().length >= 12 && {id: 'pruefung', goal: 1, have: 0},
  ].filter(Boolean);
  if (choices.length) tasks.push(choices[today % choices.length]);
  else if (lesson && !tooMuch) tasks.push({id: 'sortieren', goal: 1, have: 0, ...place(lesson)});
  // Kein Kurs mehr offen oder Bremse: Der Plan bleibt trotzdem abwechslungsreich.
  if (tasks.length < 3 && hard && !tasks.some(t => t.id === 'schwer')) tasks.push({id: 'schwer', goal: 1, have: 0});
  tasks.push(bonusFor(today));
  return {day: today, t: seconds(), since, tasks};
}
// Der zuletzt gelernte Abschnitt mit mehr als einem Vers
function recentSection(today) {
  const keys = Object.entries(state.verses).filter(([, m]) => today - m.last < 14).sort((a, b) => b[1].t - a[1].t);
  for (const [key] of keys.slice(0, 40)) {
    const [number, verse] = key.split(':').map(Number);
    const section = sectionsOf(suras[number - 1]).find(x => x.from <= verse && x.to >= verse);
    if (section.to > section.from && isLearned(section)) return section;
  }
  return null;
}

// 3. BONUS: jeden Tag eine andere kleine Herausforderung
export const bonuses = [
  {id: 'fehlerfrei', goal: 1, text: 'Schaff eine Runde ohne Fehler'},
  {id: 'kette', goal: 10, text: 'Löse 10 Aufgaben hintereinander richtig'},
  {id: 'hoerzeit', goal: 15, text: 'Hör dir 15 Verse an'},
  {id: 'bauen', goal: 1, text: 'Übe eine Runde „Vers bauen“'},
  {id: 'merkhilfe', goal: 1, text: 'Schreib eine Merkhilfe auf'},
  {id: 'paare', goal: 1, text: 'Übe eine Runde „Paare“'},
  {id: 'extra', goal: 40, text: 'Löse heute 40 Aufgaben'},
];
const bonusFor = today => { const {id, goal} = bonuses[today % bonuses.length]; return {id, goal, have: 0, bonus: true}; };

// 4. PLAN VON HEUTE HOLEN. Er wird einmal am Tag erstellt und bleibt dann gleich.
const isPlace = task => suras[task.sura - 1] && task.from >= 1 && task.to >= task.from && task.to <= suras[task.sura - 1].verses.length;
const known = {
  wiederholen: () => true, neu: () => true, frei: () => true, schwer: () => true, pruefung: () => true,
  zuhoeren: isPlace, sortieren: isPlace, sinn: isPlace, ganze: task => Boolean(suras[task.sura - 1]),
};
const isTask = task => task.goal > 0 && (task.bonus ? bonuses.some(b => b.id === task.id) : Boolean(known[task.id]) && known[task.id](task));
export function todaysPlan(today = dayNumber()) {
  if (!state.plan || state.plan.day !== today || !state.plan.tasks.length || !state.plan.tasks.every(isTask)) {
    state.plan = makePlan(today);
    saveState({quiet: true});
  }
  return state.plan;
}
// Neuer Kurs oder andere Lernzeit: Offene Aufgaben neu planen, Geschafftes bleibt.
export function renewPlan(today = dayNumber()) {
  const done = state.plan && state.plan.day === today ? state.plan.tasks.filter(isDone) : [];
  const fresh = makePlan(today);
  fresh.tasks = fresh.tasks.map(task => done.find(d => d.id === task.id) || task);
  for (const task of done) if (!fresh.tasks.some(t => t.id === task.id)) fresh.tasks.unshift(task);
  state.plan = fresh;
}
// Etwas am Lernplan ändern, zum Beispiel {minutes: 15} oder {course: 'amma'}
export function setProfile(changes) {
  state.profile = {...state.profile, ...changes, t: seconds()};
  renewPlan();
  saveState();
}
// KURS BEENDEN: Ab jetzt suchst du alles selbst aus. Der Kurs wird gemerkt, damit du ihn später fortsetzen kannst.
export const endCourse = () => setProfile({course: 'frei', last: currentCourse().id});
export const endedCourse = () => currentCourse().free && courseById(state.profile.last) || null;
export const isDone = task => task.have >= task.goal;
export const mainTasks = plan => plan.tasks.filter(task => !task.bonus);
export const bonusTask = plan => plan.tasks.find(task => task.bonus);
export const nextTask = plan => mainTasks(plan).find(task => !isDone(task));

// 5. FORTSCHRITT MELDEN: Andere Teile der App melden, was du getan hast. Antwort: Was wurde gerade geschafft?
//    set = auf diesen Wert setzen statt dazuzählen
export function report(id, amount = 1, {set = false} = {}) {
  const today = dayNumber();
  const plan = todaysPlan(today);
  const wasComplete = mainTasks(plan).every(isDone);
  const finished = [];
  for (const task of plan.tasks) {
    if (task.id !== id || isDone(task)) continue;
    task.have = Math.min(task.goal, set ? Math.max(task.have, amount) : task.have + amount);
    if (isDone(task)) finished.push(task);
  }
  if (!wasComplete && mainTasks(plan).every(isDone)) addToDay({plan: 1}, today);
  if (finished.some(task => task.bonus)) addToDay({bonus: 1}, today);
  return finished;
}
// Beim Zuhören zählt nur der Abschnitt, um den es in der Aufgabe geht.
export function reportHeard(sura, verse) {
  const task = todaysPlan().tasks.find(t => t.id === 'zuhoeren');
  if (task && task.sura === sura && verse >= task.from && verse <= task.to) report('zuhoeren');
}

// 6. TEXTE UND ZIELE der Aufgaben für die Anzeige: {name, info, hash, icon, color, time}
export function describeTask(task) {
  const s = suras[task.sura - 1];
  const part = s && {sura: s, from: task.from, to: task.to};
  const place = part && task.from ? s.name + ', ' + sectionTitle(part) : '';
  const left = Math.max(0, task.goal - task.have);
  if (task.id === 'wiederholen') return {name: 'Wiederholen', info: count(left || task.goal, 'Vers', 'Verse'), hash: '#wiederholen', icon: 'wiederholen', color: 'c3', time: reviewTime(left)};
  if (task.id === 'frei') {
    const begun = Object.keys(state.verses).length > 0;
    return {name: 'Frei üben', info: begun ? 'Eine Runde deiner Wahl' : 'Such dir eine Sure aus', hash: begun ? '#lernen/methoden' : '#lernen', icon: 'lernen', color: 'c1', time: 180};
  }
  if (task.id === 'neu') {
    const lesson = nextLesson();
    return {
      name: 'Neu lernen', info: isDone(task) || !lesson ? count(task.goal, 'Lektion', 'Lektionen') : lesson.sura.name + ', ' + sectionTitle(lesson) + (task.goal > 1 ? ' (' + (task.have + 1) + ' von ' + task.goal + ')' : ''),
      hash: lesson ? '#lektion/' + lesson.sura.number + '/' + lesson.from + '-' + lesson.to : '#lernen', icon: 'neu', color: 'c1', time: lesson ? lessonTime(lesson) * (left || 1) : 0,
    };
  }
  if (task.id === 'zuhoeren') return {name: 'Zuhören', info: place + ', dreimal', hash: '#hoeren/' + task.sura + '/' + task.from + '-' + task.to, icon: 'hoeren', color: 'c5', time: left * 7};
  if (task.id === 'sortieren') return {name: 'Festigen', info: place + ' sortieren', hash: '#lernen/reihenfolge/' + task.sura + '/' + task.from + '-' + task.to, icon: 'reihenfolge', color: 'c2', time: 45};
  if (task.id === 'sinn') return {name: 'Verstehen', info: 'Bedeutung von ' + place, hash: '#lernen/bedeutung/' + task.sura + '/' + task.from + '-' + task.to, icon: 'bedeutung', color: 'c2', time: 60};
  if (task.id === 'ganze') return {name: 'Am Stück aufsagen', info: s.name, hash: '#lernen/ganze/' + task.sura + '/1-' + s.verses.length, icon: 'ganze', color: 'c2', time: s.verses.length * 8};
  if (task.id === 'pruefung') return {name: 'Prüfung', info: 'Fünf zufällige Stellen', hash: '#pruefung', icon: 'pruefung', color: 'c2', time: 150};
  if (task.id === 'schwer') return {name: 'Schwierige Verse', info: 'Deine Wackelkandidaten', hash: '#schwer', icon: 'schwer', color: 'c4', time: 120};
  const bonus = bonuses.find(b => b.id === task.id);
  const targets = {hoerzeit: '#hoeren', bauen: '#lernen/bauen', paare: '#lernen/paare', merkhilfe: '#notizen/neu'};
  return {name: 'Bonus', info: bonus.text, hash: targets[task.id] || '', icon: 'stern', color: 'c3', time: 0};
}
