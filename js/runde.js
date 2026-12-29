// RUNDE: Führt durch die Schritte einer Lektion, einer Wiederholung oder einer Methode,
// sammelt die Antworten und zeigt am Ende das Ergebnis.
import {forgetWatchers, stop} from './anhoeren.js';
import {dropRecording} from './aufnahme.js';
import {methodById, methodSteps, methods, tasks} from './aufgaben.js';
import {clearStage, setChain, showStep, stageFrame, star} from './buehne.js';
import {groupOf, groups} from './gedaechtnis.js';
import {bookSteps, dayTotals, dueVerses, examSteps, hardVerses, isLearned, leavesOf, lessonSteps, numberSteps, pageCount, pageParts, recordRun, reviewSteps, sealOf, sectionTitle, sectionsOf, specialPlaces, streak, suras, versesOf, wholeSura} from './lernen.js';
import {describeTask, isDone, mainTasks, nextTask, report, reviewSize, todaysPlan} from './plan.js';
import {saveState, savingWorks, state} from './speicher.js';
import {loadTexts} from './texte.js';
import {prefs, setPref} from './vorlieben.js';
import {dayNumber, drawing, element, isCount, make, percent, readStore, timeText, whenText, writeStore} from './werkzeug.js';
import {bookPath, leafPath, listenPath, methodPath, numberPath} from './wege.js';

const runKey = 'verskarten.runde'; // die angefangene Runde, falls du mittendrin unterbrochen wirst
let run = null; // {hash, kind, method, title, steps, index, total, done, results, time, chain, best …}
let stepStarted = 0;
let go = () => {}; // wird von app.js gesetzt: wechselt zu einer Adresse
export const setNavigation = navigate => { go = navigate; };
export const currentRun = () => run;

// 1. RUNDE VORBEREITEN: Die Adresse sagt, was geübt wird.
function planRun(way) {
  if (way.page === 'lektion') {
    return {kind: 'lektion', title: way.section.sura.name + ' · ' + sectionTitle(way.section), steps: lessonSteps(way.section), fresh: !isLearned(way.section)};
  }
  if (way.page === 'wiederholen') return {kind: 'wiederholen', title: 'Wiederholen', steps: reviewSteps(dueVerses().slice(0, reviewSize))};
  if (way.page === 'schwer') {
    const list = hardVerses(8).sort((a, b) => a.sura.number - b.sura.number || a.verse - b.verse);
    return {kind: 'schwer', title: 'Schwierige Verse', steps: list.flatMap(({sura: s, verse}) => [{type: 'luecken', sura: s.number, verse}, {type: 'aufsagen', sura: s.number, verse}])};
  }
  if (way.page === 'pruefung') return {kind: 'pruefung', title: 'Prüfung', steps: examSteps()};
  if (way.leaf) return {kind: 'methode', method: way.method.id, title: 'Seite ' + way.leaf, steps: bookSteps(pageParts(way.leaf))};
  if (way.book) return {kind: 'methode', method: way.method.id, title: way.section.sura.name + ' · ' + sectionTitle(way.section), steps: bookSteps([way.section])};
  if (way.numbers) return {kind: 'methode', method: way.method.id, numbers: true, title: 'Versnummer · ' + way.section.sura.name + ' · ' + sectionTitle(way.section), steps: numberSteps(way.section)};
  const {method, section} = way;
  return {kind: 'methode', method: method.id, title: method.name + ' · ' + section.sura.name + ' · ' + (method.id === 'ganze' && section.from === 1 ? 'von Anfang an' : sectionTitle(section)), steps: methodSteps(method.id, section.sura, versesOf(section))};
}
const isStep = step => step && tasks[step.type] && suras[step.sura - 1] && (step.verses || [step.verse]).every(v => suras[step.sura - 1].verses[v - 1]);
function savedRun(hash) {
  const saved = readStore(runKey);
  const valid = saved.hash === hash && saved.day === dayNumber() && Array.isArray(saved.steps) && saved.steps.every(isStep) && isCount(saved.index) && saved.index > 0 && saved.index < saved.steps.length && saved.results;
  return valid ? saved : null;
}
// Für die Startseite: Gibt es eine angefangene Runde von heute?
export function unfinishedRun() {
  const saved = readStore(runKey);
  return saved.hash && savedRun(saved.hash) ? saved : null;
}

// 2. SEITE: Rahmen mit Fortschrittsbalken
export function exercisePage(way, close) {
  const hash = location.hash;
  const voice = make('button', {class: 'round', onclick: () => { setPref('voice', prefs.voice === 'an' ? 'aus' : 'an'); showVoice(); if (prefs.voice === 'aus') stop(); }});
  const showVoice = () => {
    voice.replaceChildren(drawing(prefs.voice === 'an' ? 'ton' : 'stumm'));
    voice.setAttribute('aria-label', prefs.voice === 'an' ? 'Verse von selbst vorlesen: an' : 'Verse von selbst vorlesen: aus');
  };
  showVoice();
  voice.hidden = way.page !== 'lektion';
  return {title: 'Übung', nodes: [stageFrame(close, voice)], ready: () => begin(way, hash)};
}
async function begin(way, hash) {
  const saved = savedRun(hash);
  const planned = saved || planRun(way);
  run = null;
  const mine = run = saved || {...planned, hash, day: dayNumber(), index: 0, total: planned.steps.length, done: 0, results: {}, time: 0, chain: 0, best: 0};
  element('place').textContent = run.title;
  if (!run.steps.length) return showEmpty();
  // Arabischer Text und Bedeutung: kurz warten, aber nie lange. Ohne sie geht es auch.
  const numbers = [...new Set(run.steps.map(step => step.sura))];
  const near = numbers.flatMap(n => [suras[n - 1], suras[n], suras[n - 2]]).filter(Boolean);
  await Promise.race([loadTexts(...(prefs.script === 'arabisch' || run.steps.some(step => step.type === 'bedeutung') ? near : numbers.map(n => suras[n - 1]))), new Promise(resolve => setTimeout(resolve, 2500))]);
  if (run === mine) next();
}
export function leaveRun() {
  if (run && !run.finished) takeTime();
  run = null;
  clearStage();
  dropRecording();
}
function showEmpty() {
  element('done').value = 1;
  showStep('Nichts zu tun', make('p', {}, 'Hier ist gerade alles erledigt.'), make('div', {class: 'stack'}, make('button', {class: 'action', onclick: () => go('#')}, 'Zum Tagesplan')));
}

// 3. SCHRITT FÜR SCHRITT
function takeTime() { run.time += Math.min(90, (Date.now() - stepStarted) / 1000); }
function next() {
  const mine = run;
  const step = run.steps[run.index];
  if (!step) return finish();
  element('done').max = run.total;
  element('done').value = run.done;
  element('count').textContent = run.done + '/' + run.total;
  forgetWatchers();
  setChain(run.chain + 1); // So lang wäre die Kette, wenn du jetzt richtig antwortest.
  stepStarted = Date.now();
  let answered = false;
  tasks[step.type](step, (answers, outcome = {}) => {
    if (run !== mine || answered) return;
    answered = true;
    takeTime();
    for (const {verse, ok, grade, free = false, sense = false, number = false} of answers) {
      const key = step.sura + ':' + verse;
      (run.results[key] = run.results[key] || []).push({ok, grade, free, ...(sense && {sense}), ...(number && {number})});
    }
    if (outcome.right) run.chain++;
    else if (answers.length) run.chain = 0;
    run.best = Math.max(run.best, run.chain);
    if (outcome.complete) run.complete = step.sura;
    // Nicht gewusst? Dann kommt der Schritt am Ende noch einmal, höchstens zweimal.
    if (outcome.again && (step.tries || 0) < 2) run.steps.push({...step, tries: (step.tries || 0) + 1});
    else run.done++;
    run.index++;
    writeStore(runKey, run);
    next();
  });
}

// 4. FERTIG: Eintragen, Tagesplan melden, Ergebnis zeigen
function finish() {
  const {kind, method, results, time, best, complete, fresh} = run;
  run.finished = true;
  try { localStorage.removeItem(runKey); } catch {}
  forgetWatchers();
  const firstToday = dayTotals(dayNumber()).rounds === 0;
  const planBefore = todaysPlan();
  const wasComplete = mainTasks(planBefore).every(isDone);
  const seals = sealPlaces(results).map(place => ({place, before: sealOf([place]).level}));
  const info = recordRun({results, method, time});
  info.seals = seals.map(seal => ({...seal, after: sealOf([seal.place]).level})).filter(seal => seal.after > seal.before);
  if (complete) state.whole[complete] = dayNumber();
  const finished = [];
  const tell = (id, amount, options) => finished.push(...report(id, amount, options));
  if (info.relieved) tell('wiederholen', info.relieved);
  if (!dueVerses().length) tell('wiederholen', Infinity);
  if (kind === 'lektion' && fresh) tell('neu');
  if (info.answers && kind !== 'wiederholen') tell('frei');
  if (kind === 'schwer') tell('schwer');
  if (kind === 'pruefung') tell('pruefung');
  if (complete) tell('ganze');
  if (method === 'reihenfolge' && !run.numbers) tell('sortieren');
  if (method === 'bauen' || method === 'paare') tell(method);
  if (method === 'bedeutung') tell('sinn');
  if (info.answers >= 3 && info.answers === info.right) tell('fehlerfrei');
  if (best > 1) tell('kette', best, {set: true});
  tell('extra', info.answers);
  saveState();
  // Den Browser bitten, den Lernstand nicht von selbst zu löschen.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  showResult(info, finished, {firstToday, planComplete: !wasComplete && mainTasks(todaysPlan()).every(isDone)});
}

// 5. ERGEBNIS
function showResult(info, finished, {firstToday, planComplete}) {
  const {kind, method, hash} = run;
  element('done').max = 1;
  element('done').value = 1;
  element('count').textContent = '';
  const share = info.answers ? info.right / info.answers : 1;
  const heading = !info.touched ? 'Beendet' : planComplete ? 'Tagesplan geschafft!' : kind === 'pruefung' && share === 1 ? 'Prüfung bestanden!' : share === 1 ? 'Fehlerfrei!' : kind === 'lektion' ? 'Lektion geschafft!' : share >= 0.6 ? 'Geschafft!' : 'Dranbleiben lohnt sich!';
  const figure = (value, label) => make('div', {}, make('b', {}, value), make('span', {}, label));
  const {days} = streak();

  const news = make('ul', {class: 'news'});
  for (const task of finished) news.append(make('li', {}, drawing(task.bonus ? 'stern' : 'haken'), (task.bonus ? 'Bonus: ' : 'Tagesplan: ') + (task.bonus ? describeTask(task).info : describeTask(task).name)));
  for (const {place, after} of info.seals) news.append(make('li', {}, drawing(after === 2 ? 'haken' : 'stern'), make('span', {}, after === 2 ? 'Haken verdient: ' + place.name : 'Einmal fehlerfrei: ' + place.name, after === 1 && make('small', {}, 'An einem anderen Tag noch einmal, dann kommt der Haken.'))));
  if (firstToday && info.answers) news.append(make('li', {}, drawing('flamme'), days > 1 ? days + ' Tage in Folge' : 'Deine Serie beginnt'));

  const card = make('div', {class: 'result'},
    make('div', {class: 'burst' + (share === 1 || planComplete ? ' gold' : '')}, star('huge'), drawing(info.touched ? 'haken' : 'pause')),
    make('h2', {}, heading),
    info.answers > 0 && make('div', {class: 'numbers'}, figure(percent(share), 'richtig'), figure(timeText(info.time), 'Zeit'), figure(String(info.touched), info.touched === 1 ? 'Vers' : 'Verse')),
    news.children.length > 0 && news,
    !savingWorks() && make('p', {class: 'warning'}, 'Achtung: Dein Browser speichert den Fortschritt gerade nicht.'),
    make('div', {class: 'stack'}, ...nextButtons()),
    info.verses.length > 0 && verseList(info));
  showStep('', card);
  run = null;

  function nextButtons() {
    const buttons = [];
    const add = (label, target, kindOf = 'secondary') => buttons.push(make('button', {class: 'action ' + (buttons.length ? kindOf : ''), data: buttons.length ? {} : {key: 'enter'}, onclick: () => go(target, true)}, label));
    const task = nextTask(todaysPlan());
    const due = dueVerses().length;
    if (kind === 'wiederholen' && due) add('Weiter wiederholen (' + due + ')', '#wiederholen');
    else if (kind !== 'methode' && task) add('Weiter: ' + describeTask(task).name, describeTask(task).hash);
    if (kind === 'methode') methodButtons(add, hash, method, share);
    add('Noch einmal', hash);
    if (buttons.length < 3 || kind === 'methode') add('Zum Tagesplan', '#');
    return buttons;
  }
}
// Für welche Suren und besonderen Stellen könnte diese Runde den Haken bringen?
function sealPlaces(results) {
  const numbers = [...new Set(Object.keys(results).map(key => Number(key.split(':')[0])))];
  return numbers.flatMap(n => [{...wholeSura(suras[n - 1]), name: suras[n - 1].name}, ...specialPlaces.filter(p => p.sura === suras[n - 1])]);
}
function methodButtons(add, hash, method, share) {
  const [, leaf] = /\/seite-(\d+)$/.exec(hash) || [];
  if (leaf && leaf < pageCount && share >= 0.6) add('Weiter: Seite ' + (Number(leaf) + 1), leafPath(Number(leaf) + 1));
  const [, number, from, to] = /\/(\d+)\/(\d+)-(\d+)$/.exec(hash) || [];
  const s = suras[number - 1];
  if (!s) return;
  const book = /\/buch\//.test(hash);
  const sections = book ? leavesOf(s) : sectionsOf(s);
  const at = sections.findIndex(x => x.from === Number(from) && x.to === Number(to));
  const numbers = /\/nummer\//.test(hash);
  const following = method !== 'ganze' && sections[at + 1];
  if (following && share >= 0.6) add('Weiter: ' + sectionTitle(following), book ? bookPath(following) : numbers ? numberPath(following) : methodPath(method, following));
  const harder = methods[methods.indexOf(methodById(method)) + 1];
  if (harder && at >= 0 && share >= 0.6 && !book && !numbers) add('Danach: ' + harder.name, methodPath(harder.id, harder.id === 'ganze' ? {sura: s, from: Number(from), to: s.verses.length} : sections[at]));
}
// Ein Link, der die fertige Übung ersetzt. So startet „Zurück“ sie nicht noch einmal.
const leaveLink = (href, label) => make('a', {href, onclick: event => { event.preventDefault(); go(href, true); }}, label);

// Jeder geübte Vers mit seinem neuen Stand und dem nächsten Termin
function verseList(info) {
  const rows = info.verses.map(({key, after, before, grade}) => {
    const [number, verse] = key.split(':').map(Number);
    const s = suras[number - 1];
    const group = groupOf(after);
    const up = group > groupOf(before);
    return make('li', {}, make('i', {class: 'dot g' + group}), make('span', {}, s.name + ' ' + verse), make('small', {}, groups[group] + (up && before ? ' ↑' : '') + ' · ' + (grade === 1 ? 'morgen noch einmal' : whenText(after.due))));
  });
  const [first] = info.verses;
  const [number] = first.key.split(':').map(Number);
  const numbers = info.verses.map(v => Number(v.key.split(':')[1]));
  const oneSura = info.verses.every(v => v.key.startsWith(number + ':'));
  const part = {sura: suras[number - 1], from: Math.min(...numbers), to: Math.max(...numbers)};
  return make('details', {class: 'panel verseList', open: rows.length <= 6}, make('summary', {}, 'Nächste Wiederholungen'), make('ul', {}, ...rows),
    make('p', {class: 'links'}, oneSura && leaveLink(listenPath(part), 'Verse anhören'), leaveLink('#notizen/neu-' + number + '-' + part.from, 'Notiz schreiben')));
}
