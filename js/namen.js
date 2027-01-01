// ALLAHS NAMEN LERNEN: 20 kurze Lektionen mit je fünf Namen, danach Wiederholungen mit wachsenden Pausen.
// Die Namen stehen in daten/namen.js, die Übersicht in seiten/namen.js.
import {badgeNote, nameLevel} from './belege.js';
import {alike, names} from '../daten/namen.js';
import {suras} from '../daten/suren.js';
import {forgetWatchers, onPlayer, play, stop} from './anhoeren.js';
import {choiceKeys, praiseThen, setChain, showStep, stageFrame, star, tell} from './buehne.js';
import {review} from './gedaechtnis.js';
import {addToDay} from './lernen.js';
import {report} from './plan.js';
import {saveState, state} from './speicher.js';
import {language} from './sprache.js';
import {arabicOf, loadTexts, meaningOf} from './texte.js';
import {dayNumber, drawing, element, make, percent, shuffle, timeText} from './werkzeug.js';

export {names};
const latin = {lang: 'ar-Latn', translate: false};
const arabic = {lang: 'ar', dir: 'rtl', translate: false};
const own = {lang: language, translate: false};
export const nameById = id => names[id - 1];
export const nameText = n => language === 'tr' ? n.tr : n.name;
export const nameMeaning = n => language === 'tr' ? n.mean : n.de;
const size = 5;
export const nameLessons = Array.from({length: Math.ceil(names.length / size)}, (_, i) => ({number: i + 1, names: names.slice(i * size, (i + 1) * size)}));
export const isKnown = n => Boolean(state.names[n.id]);
export const knownNames = () => names.filter(isKnown);
export const dueNames = (today = dayNumber()) => knownNames().filter(n => state.names[n.id].due <= today).sort((a, b) => state.names[a.id].due - state.names[b.id].due);
export const nextNames = () => nameLessons.find(lesson => !lesson.names.every(isKnown));

// 1. SCHRITTE
export function nameSteps(lesson) {
  const steps = [];
  for (let i = 0; i < lesson.names.length; i += 2) {
    const pair = lesson.names.slice(i, i + 2);
    steps.push(...pair.map(n => ({type: 'zeigen', id: n.id})), ...shuffle(pair).map(n => ({type: 'bedeutung', id: n.id})));
  }
  return [...steps, ...shuffle(lesson.names).map(n => ({type: 'name', id: n.id})), ...shuffle(lesson.names).map(n => ({type: 'arabisch', id: n.id}))];
}
const mostRepeats = 12;
export const repeatNames = () => dueNames().slice(0, mostRepeats).map(n => ({type: ['bedeutung', 'name', 'arabisch'][state.names[n.id].reps % 3], id: n.id}));
// Drei falsche Antworten: zuerst Namen, die du schon kennst oder gerade lernst, aber nie einen mit fast gleicher Bedeutung
export function otherNames(n, fresh = []) {
  const near = new Set(alike.filter(group => group.includes(n.id)).flat());
  const free = names.filter(x => x !== n && !near.has(x.id));
  const familiar = shuffle(free.filter(x => fresh.includes(x.id) || isKnown(x)));
  const picked = [];
  for (const x of [...familiar, ...shuffle(free.filter(y => !familiar.includes(y)))]) {
    // Auch die falschen Antworten sollen sich klar voneinander unterscheiden.
    if (picked.length < 3 && !picked.some(p => alike.some(group => group.includes(p.id) && group.includes(x.id)))) picked.push(x);
  }
  return picked;
}

// 2. EIN NAME IM ÜBERBLICK: für die Lektion und für das Fenster in der Übersicht
const teacher = 283; // al-Ḥuṣarī liest langsam und deutlich
const proofText = {
  name: 'Steht im Quran als Name oder Eigenschaft Allahs', tat: 'Im Quran steht die Tat dazu', wort: 'Im Quran steht ein verwandtes Wort',
  hadith: 'Steht als Name in einem authentischen Hadith', hadithtat: 'Ein authentischer Hadith beschreibt es', liste: 'Hier nur aus der bekannten Liste belegt',
};
const collections = {bukhari: 'al-Bukhārī', muslim: 'Muslim', abudawud: 'Abū Dāwūd'};
export function nameCard(n) {
  const {place, hadith} = n;
  const [collection, number] = (hadith || '').split(':');
  const box = make('div', {class: 'learnCard nameCard'}, make('p', {class: 'arabic glyph' + (n.ar.length > 18 ? ' long' : ''), ...arabic}, n.ar),
    make('p', {class: 'signName'}, make('b', {...latin}, nameText(n)), make('span', {class: 'note'}, 'Nr. ' + n.id)), make('p', {class: 'nameMeaning', ...own}, nameMeaning(n)), make('p', {class: 'note'}, 'Bedeutung in eigenen Worten'));
  const level = nameLevel(n);
  const proof = make('div', {class: 'nameProof'}, badgeNote(level), level !== 'liste' && make('p', {class: 'note'}, make('b', {}, proofText[n.proof])),
    hadith && make('p', {class: 'note'}, make('span', {}, place && n.proof !== 'hadith' ? 'Auch im Hadith:' : 'Hadith:'), ' ', make('a', {href: 'https://sunnah.com/' + hadith, target: '_blank', rel: 'noopener'}, collections[collection] + ' ' + parseInt(number, 10))));
  box.append(proof);
  if (!place) return box;
  const [sura, verse, at, length = 1] = place;
  const s = suras[sura - 1];
  const verseBox = make('div', {});
  proof.append(verseBox, make('p', {class: 'note'}, make('a', {href: '#hoeren/' + sura + '/' + verse + '-' + verse}, s.name + ' ' + sura + ':' + verse)));
  loadTexts(s).then(() => {
    const text = arabicOf(s, verse);
    if (!text) return;
    // Lange Verse werden gekürzt, das Wort steht immer dabei.
    const parts = text.split(' ');
    const from = parts.length > 16 ? Math.max(0, at - 8) : 0;
    const to = parts.length > 16 ? Math.min(parts.length, at + length + 6) : parts.length;
    verseBox.replaceChildren(make('p', {class: 'arabic', ...arabic}, (from ? '… ' : '') + parts.slice(from, at - 1).join(' ') + ' ', make('span', {class: 'lit'}, parts.slice(at - 1, at - 1 + length).join(' ')), ' ' + parts.slice(at - 1 + length, to).join(' ') + (to < parts.length ? ' …' : '')),
      make('details', {}, make('summary', {}, 'Vers auf Deutsch'), make('p', {class: 'meaning', ...own}, meaningOf(s, verse))));
  });
  const status = make('p', {class: 'note status', role: 'status'});
  const hear = make('button', {class: 'action secondary listen', data: {key: 'space'}, onclick: () => play(s, [verse], {once: true, word: at, words: length, seconds: n.seconds, voice: teacher, title: nameText(n)})}, drawing('spielen'), 'Das Wort im Quran hören');
  onPlayer((now, message) => { status.textContent = message || ''; });
  box.append(hear, status);
  return box;
}

// 3. AUFGABEN
const sayings = {
  bedeutung: {task: 'Was bedeutet dieser Name?', ask: n => [make('p', {class: 'arabic glyph' + (n.ar.length > 18 ? ' long' : ''), ...arabic}, n.ar), make('p', {class: 'signName'}, make('b', {...latin}, nameText(n)))], option: n => [own, nameMeaning(n)]},
  name: {task: 'Welcher Name ist das?', ask: n => [make('p', {class: 'nameMeaning', ...own}, nameMeaning(n))], option: n => [latin, nameText(n)]},
  arabisch: {task: 'Wie heißt dieser Name?', ask: n => [make('p', {class: 'arabic glyph' + (n.ar.length > 18 ? ' long' : ''), ...arabic}, n.ar)], option: n => [latin, nameText(n)]},
};
function ask(step, done) {
  const n = nameById(step.id);
  const kind = sayings[step.type];
  const options = shuffle([n, ...otherNames(n, step.fresh)]);
  const buttons = options.map((x, i) => { const [lang, content] = kind.option(x); return make('button', {class: 'card', data: {choice: choiceKeys[i]}, onclick: event => pick(x, event.currentTarget)}, make('b', {}, choiceKeys[i].toUpperCase()), make('span', lang, content)); });
  const pick = (x, button) => {
    options.forEach((other, i) => { buttons[i].disabled = true; if (other === n) buttons[i].classList.add('right'); });
    const ok = x === n;
    const finish = () => done({ok, id: n.id, again: !ok});
    if (ok) return praiseThen(finish);
    button.classList.add('wrong');
    tell('Noch nicht. Die richtige Antwort hat ein ✓. Die Frage kommt am Ende noch einmal.', 'bad', finish);
  };
  showStep(kind.task, make('div', {class: 'question glyphBox'}, ...kind.ask(n)), make('div', {class: 'options'}, ...buttons));
}
const tasks = {
  zeigen(step, done) { showStep('Neuer Name', nameCard(nameById(step.id)), make('div', {class: 'stack'}, make('button', {class: 'action', data: {key: 'enter'}, onclick: () => { stop(); done({}); }}, 'Weiter'))); },
  bedeutung: ask, name: ask, arabisch: ask,
};

// 4. RUNDE
let run = null;
export const currentNames = () => run;
export function namesPage(way, close, go) {
  return {title: 'Übung', nodes: [stageFrame(close)], ready: () => begin(way.names === 'wiederholen' ? null : way.names, go)};
}
function begin(lesson, go) {
  const steps = lesson ? nameSteps(lesson) : repeatNames();
  const fresh = lesson ? lesson.names.map(n => n.id) : [];
  run = {lesson, go, steps: steps.map(step => ({...step, fresh})), index: 0, total: steps.length, done: 0, results: {}, answers: 0, right: 0, chain: 0, time: 0};
  element('place').textContent = 'Allahs Namen · ' + (lesson ? 'Lektion ' + lesson.number : 'Wiederholen');
  if (!steps.length) return showStep('Nichts zu tun', make('p', {}, 'Hier ist gerade alles erledigt.'), make('div', {class: 'stack'}, make('button', {class: 'action', onclick: () => go('#namen', true)}, 'Zur Übersicht')));
  next();
}
function next() {
  forgetWatchers();
  const mine = run;
  const step = run.steps[run.index];
  if (!step) return finish();
  element('done').max = run.total;
  element('done').value = run.done;
  element('count').textContent = run.done + '/' + run.total;
  setChain(run.chain + 1);
  const started = Date.now();
  let answered = false;
  tasks[step.type](step, ({ok, id, again = false}) => {
    if (run !== mine || answered) return;
    answered = true;
    run.time += Math.min(90, (Date.now() - started) / 1000);
    if (ok !== undefined) {
      run.answers++;
      if (ok) { run.right++; run.chain++; } else run.chain = 0;
      (run.results[id] = run.results[id] || []).push(ok);
    }
    if (again && (step.tries || 0) < 2) run.steps.push({...step, tries: (step.tries || 0) + 1});
    else run.done++;
    run.index++;
    next();
  });
}
export function recordNames({results, answers, right, time}, today = dayNumber()) {
  for (const [id, list] of Object.entries(results)) {
    const {s, d, last, due, reps, lapses} = review(state.names[id], list.every(Boolean) ? 3 : 1, today, {free: true});
    state.names[id] = {s, d, last, due, reps, lapses, t: Date.now()};
  }
  addToDay({answers, right, rounds: 1, time}, today);
  report('extra', answers);
  if (answers) report('frei');
  if (answers >= 3 && right === answers) report('fehlerfrei');
  saveState();
}
function finish() {
  const {lesson, go, answers, right, time} = run;
  recordNames(run);
  run = null;
  element('done').max = 1;
  element('done').value = 1;
  element('count').textContent = '';
  const clean = right === answers;
  const figure = (value, label) => make('div', {}, make('b', {}, value), make('span', {}, label));
  const target = (label, hash, kind = '') => make('button', {class: 'action ' + kind, data: kind ? {} : {key: 'enter'}, onclick: () => go(hash, true)}, label);
  const following = lesson && nameLessons[lesson.number];
  const due = dueNames().length;
  showStep('', make('div', {class: 'result'},
    make('div', {class: 'burst' + (clean ? ' gold' : '')}, star('huge'), drawing('haken')),
    make('h2', {}, clean ? 'Fehlerfrei!' : lesson ? 'Lektion geschafft!' : 'Geschafft!'),
    make('div', {class: 'numbers'}, figure(percent(right / answers), 'richtig'), figure(timeText(time), 'Zeit'), figure(String(knownNames().length), 'von 99 Namen')),
    make('div', {class: 'stack'},
      following ? target('Weiter: Lektion ' + following.number, '#namen/' + following.number) : !lesson && due > 0 ? target('Weiter wiederholen (' + due + ')', '#namen/wiederholen') : target('Zur Übersicht', '#namen'),
      lesson && target('Noch einmal', '#namen/' + lesson.number, 'secondary'),
      (following || (!lesson && due > 0)) && target('Zur Übersicht', '#namen', 'secondary'))));
}
