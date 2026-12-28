// ARABISCH LESEN: baut die Lektionen des Buchstabenkurses und führt durch die Aufgaben.
// Die Buchstaben, Lektionen und Wörter stehen in daten/schrift.js, die Übersicht in seiten/schrift.js.
import {lessons, signs, words} from '../daten/schrift.js';
import {suras} from '../daten/suren.js';
import {onPlayer, play, stop} from './anhoeren.js';
import {choiceKeys, praise, praiseThen, setChain, showStep, stageFrame, star, tell} from './buehne.js';
import {review} from './gedaechtnis.js';
import {addToDay} from './lernen.js';
import {report} from './plan.js';
import {saveState, state} from './speicher.js';
import {language, spell} from './sprache.js';
import {arabicOf, loadStarts, loadTexts, startsOf} from './texte.js';
import {count, dayNumber, drawing, element, make, percent, shuffle, sum, timeText} from './werkzeug.js';

export {lessons, signs};
export const signById = id => signs.find(s => s.id === id);
export const lessonById = id => lessons.find(l => l.id === id);
export const nameOf = sign => language === 'tr' ? sign.tr : sign.name;
export const shown = sign => sign.show || sign.ar;
const teacher = 283; // al-Ḥuṣarī liest hier langsam und deutlich, zum Nachsprechen

// 1. WÖRTER
const readWord = line => { const [ar, tr, place] = line.split('|'); return {ar, tr: spell(tr), place: place.split(':').map(Number)}; };
export const wordsOf = id => (words[id] || []).map(readWord);
export const allWords = Object.keys(words).flatMap(wordsOf);
const sameText = (a, b) => a.normalize('NFC') === b.normalize('NFC');
export const exampleOf = sign => allWords.find(word => sameText(word.ar, sign.word));

// Ein Wort zerfällt in Buchstaben, jeder mit seinen Zeichen: قَالَ → قَ, ا, لَ
export const lettersIn = ar => ar.match(/[\u0621-\u064A\u0671][^\u0621-\u064A\u0671]*/g) || [];
const carriers = {hamza: 'ءأإؤئ'};
const has = {
  fatha: x => x.includes('\u064E'), kasra: x => x.includes('\u0650'), damma: x => x.includes('\u064F'), sukun: x => x.includes('\u0652'),
  schadda: x => x.includes('\u0651'), madd: x => x.includes('\u0653'), tanwin: x => /[\u064B-\u064D]/.test(x),
};
const longVowel = {langa: ['\u064E', 'ا'], langi: ['\u0650', 'ي'], langu: ['\u064F', 'و']};
// Wo im Wort steht das Zeichen? [erster, letzter] Buchstabe, oder null
export function findSign(ar, sign) {
  const list = lettersIn(ar);
  if (sign.id === 'sonne') return list[0][0] === 'ٱ' && has.schadda(list[2] || '') ? [0, 2] : null;
  if (longVowel[sign.id]) {
    const [vowel, letter] = longVowel[sign.id];
    if (sign.id === 'langa' && list.some(x => x.includes('\u0670'))) { const at = list.findIndex(x => x.includes('\u0670')); return [at, at]; }
    const at = list.findIndex((x, i) => i > 0 && x[0] === letter && !/[\u064E-\u0651]/.test(x) && list[i - 1].includes(vowel));
    return at < 0 ? null : [at - 1, at];
  }
  const at = has[sign.id] ? list.findIndex(has[sign.id]) : list.findIndex(x => (carriers[sign.id] || sign.ar).includes(x[0]));
  return at < 0 ? null : [at, at];
}
// Das Wort als Text, der gesuchte Buchstabe farbig. Damit die Schrift trotzdem zusammenhängt, steht an den Nahtstellen
// ein unsichtbares Verbindungszeichen (U+200D).
const loose = 'اأإآٱدذرزوؤءة';
export function markIn(ar, sign) {
  const place = findSign(ar, sign);
  if (!place) return [ar];
  const list = lettersIn(ar);
  const seam = i => i > 0 && i < list.length && !loose.includes(list[i - 1][0]) && list[i][0] !== 'ء' ? '\u200D' : '';
  const [from, to] = [place[0], place[1] + 1];
  return [list.slice(0, from).join('') + seam(from), make('span', {class: 'lit'}, seam(from) + list.slice(from, to).join('') + seam(to)), seam(to) + list.slice(to).join('')];
}
// Ein Buchstabe am Anfang, in der Mitte und am Ende. Der Strich ـ zeigt, wo er sich verbindet.
export const formsOf = sign => sign.mark || sign.id === 'hamza' ? []
  : sign.alone ? [['allein', sign.ar], ['am Ende', 'ـ' + sign.ar]]
  : [['allein', sign.ar], ['Anfang', sign.ar + 'ـ'], ['Mitte', 'ـ' + sign.ar + 'ـ'], ['Ende', 'ـ' + sign.ar]];

// SILBEN: ein Buchstabe mit einem Vokalzeichen, zum Beispiel بُ = bu
const vowels = {
  fatha: [['\u064E', 'a']], kasra: [['\u0650', 'i']], damma: [['\u064F', 'u']], langa: [['\u064Eا', 'ā']], langi: [['\u0650ي', 'ī']], langu: [['\u064Fو', 'ū']],
  tanwin: [['\u064Bا', 'an'], ['\u064D', 'in'], ['\u064C', 'un']],
};
const syllables = (letter, mark) => (vowels[mark.id] || []).map(([ar, tr]) => ({ar: letter.ar + ar, tr: spell(letter.sign + tr), letter, mark}));

// 2. LEKTIONEN BAUEN. Ein Schritt ist zum Beispiel {type: 'laut', sign: 'ba'}.
const pick = (list, n) => shuffle([...list]).slice(0, n);
const learnedBefore = lesson => lessons.slice(0, lessons.indexOf(lesson)).flatMap(l => l.signs || []).map(signById);
const plainLetter = sign => !sign.mark && sign.id !== 'alif' && sign.id !== 'hamza'; // damit lassen sich Silben bilden
export function readingSteps(lesson) {
  const intro = {type: 'intro', text: lesson.intro};
  if (lesson.free) return [intro, ...pick(allWords, 12).map((word, i) => ({type: i % 3 === 2 ? 'wortFinden' : 'wort', word}))];
  if (lesson.sura) {
    const verses = suras[lesson.sura - 1].verses.map((_, i) => ({type: 'lesen', sura: lesson.sura, verse: i + 1}));
    return [intro, ...pick(wordsOf(lesson.id), 5).map(word => ({type: 'wort', word})), ...(lesson.sura === 1 ? [] : [{type: 'lesen', sura: 1, verse: 1}]), ...verses];
  }
  const fresh = lesson.signs.map(signById);
  const before = learnedBefore(lesson);
  const known = [...before, ...fresh];
  const steps = [intro];
  // Je zwei Neue zeigen, dann gleich abfragen
  fresh.forEach((sign, i) => {
    steps.push({type: 'zeigen', sign: sign.id});
    if (i % 2 === 1 || i === fresh.length - 1) steps.push(...shuffle(fresh.slice(i % 2 === 1 ? i - 1 : i, i + 1)).map(s => ({type: s.mark ? 'zeichen' : 'laut', sign: s.id})));
  });
  const letters = known.filter(plainLetter);
  const marks = known.filter(s => vowels[s.id]);
  const mixed = [];
  if (fresh[0].mark) {
    const soundMarks = fresh.filter(s => vowels[s.id]);
    for (const mark of soundMarks) mixed.push(...pick(letters, soundMarks.length === 1 ? 5 : 3).map((letter, i) => ({type: i % 3 === 2 ? 'silbeFinden' : 'silbe', letter: letter.id, mark: mark.id})));
    mixed.push(...fresh.filter(s => !vowels[s.id]).map(s => ({type: 'zeichen', sign: s.id})));
  } else {
    for (const s of fresh) mixed.push({type: 'finden', sign: s.id}, {type: 'form', sign: s.id});
    if (marks.length) mixed.push(...fresh.filter(plainLetter).map((s, i) => ({type: i % 2 ? 'silbeFinden' : 'silbe', letter: s.id, mark: pick(marks, 1)[0].id})));
  }
  // Zwei ältere Buchstaben, am liebsten die wackligen
  const shaky = before.filter(s => !s.mark).sort((a, b) => strengthOf(a) - strengthOf(b)).slice(0, 6);
  mixed.push(...pick(shaky, 2).map(s => ({type: 'form', sign: s.id})));
  return [...steps, ...shuffle(mixed), ...pick(wordsOf(lesson.id), fresh[0].mark ? 8 : 6).map((word, i) => ({type: i % 4 === 3 ? 'wortFinden' : 'wort', word}))];
}
const strengthOf = sign => (state.signs[sign.id] || {s: 0}).s;
// Wiederholen: was heute dran ist, höchstens zehn Zeichen, jedes auf zwei Arten
export const dueSigns = (today = dayNumber()) => signs.filter(s => state.signs[s.id] && state.signs[s.id].due <= today).sort((a, b) => state.signs[a.id].due - state.signs[b.id].due);
export function repeatSteps() {
  const learned = signs.filter(s => state.signs[s.id]);
  const letters = learned.filter(plainLetter);
  const steps = dueSigns().slice(0, 10).flatMap(s => !s.mark ? [{type: Math.random() < 0.5 ? 'laut' : 'finden', sign: s.id}, {type: 'form', sign: s.id}]
    : vowels[s.id] && letters.length ? pick(letters, 2).map((l, i) => ({type: i ? 'silbeFinden' : 'silbe', letter: l.id, mark: s.id})) : [{type: 'zeichen', sign: s.id}]);
  return shuffle(steps);
}

// 3. AUFGABEN. Jede bekommt den Schritt und ruft am Ende done({ok, sign, again}) auf. Ohne ok zählt sie nicht als Antwort.
const latin = {lang: 'ar-Latn', dir: 'ltr', translate: false};
const arabic = {lang: 'ar', dir: 'rtl', translate: false};
const big = (content, className = '') => make('p', {class: 'arabic glyph ' + className, ...arabic}, ...[].concat(content));
let heard = false; // Hast du schon einmal auf Anhören getippt? Dann kommt der Ton nach einer Antwort von selbst.
const say = word => { const [sura, verse, at] = word.place; play(suras[sura - 1], [verse], {once: true, word: at, voice: teacher}); };
export function hearButton(word, label = 'Anhören', kind = 'secondary listen') {
  const button = make('button', {class: 'action ' + kind, data: {key: 'space'}, onclick: () => { heard = true; say(word); }}, drawing('spielen'), label);
  const status = make('p', {class: 'note status', role: 'status'});
  onPlayer((playing, message) => { status.textContent = message; });
  return [button, status];
}
// Ein Buchstabe im Überblick: für die Lektion und für das Fenster in der Übersicht
export function signCard(sign) {
  const word = exampleOf(sign);
  const forms = formsOf(sign);
  const [hear, status] = hearButton(word, '', 'secondary listen small');
  hear.setAttribute('aria-label', 'Wort anhören');
  return make('div', {class: 'learnCard signCard'},
    big(shown(sign)),
    make('p', {class: 'signName'}, make('b', {translate: false}, nameOf(sign)), language === 'de' && make('span', {class: 'note'}, 'türkisch: ' + sign.tr)),
    make('p', {class: 'sound'}, !sign.mark && make('b', {...latin}, spell(sign.sign)), make('span', {}, sign.sound)),
    make('p', {class: 'note'}, sign.look + (sign.alone && sign.id !== 'hamza' ? '. Verbindet sich nie mit dem nächsten.' : '')),
    forms.length > 0 && make('div', {class: 'forms'}, ...forms.map(([label, ar]) => make('div', {}, make('span', {class: 'arabic', ...arabic}, ar), make('small', {}, label)))),
    make('div', {class: 'example'}, make('span', {class: 'arabic', ...arabic}, ...markIn(word.ar, sign)), make('span', {class: 'verse', ...latin}, word.tr), hear), status);
}
// Vier Antworten, eine stimmt. sound = Wort, das nach der Antwort zu hören ist
function choose(task, question, options, done, {result, sound, right}) {
  const buttons = options.map((option, i) => make('button', {class: 'card', data: {choice: choiceKeys[i]}, onclick: event => answer(option, event.currentTarget)},
    make('b', {}, choiceKeys[i].toUpperCase()), make('span', option.lang || {}, ...[].concat(option.content))));
  const answer = (option, button) => {
    options.forEach((other, i) => { buttons[i].disabled = true; if (other.ok) buttons[i].classList.add('right'); });
    const ok = Boolean(option.ok);
    if (!ok) button.classList.add('wrong');
    const finish = () => { stop(); done({ok, ...result, again: !ok}); };
    if (sound) {
      question.append(make('div', {class: 'after'}, ...hearButton(sound, 'So klingt es')));
      if (heard && navigator.onLine !== false) say(sound);
    }
    if (!ok) return tell('Noch nicht. Richtig ist: ' + right + '. Das kommt am Ende noch einmal.', 'bad', finish);
    if (sound) tell(praise(), 'good', finish);
    else praiseThen(finish);
  };
  showStep(task, question, make('div', {class: 'options'}, ...buttons));
}
const box = (...nodes) => make('div', {class: 'question glyphBox'}, ...nodes);
// Drei falsche Buchstaben: zuerst die ähnlichen, dann andere, die schon dran waren
function otherLetters(sign, step) {
  const known = step.known.map(signById).filter(s => !s.mark && s !== sign);
  const alike = shuffle(known.filter(s => s.group === sign.group));
  return [...alike, ...shuffle(known.filter(s => !alike.includes(s))), ...shuffle(signs.filter(s => !s.mark && s !== sign && !known.includes(s)))].slice(0, 3);
}
const letterText = sign => nameOf(sign) + ' (' + spell(sign.sign) + ')';
const letterOption = right => s => ({ok: s === right, lang: latin, content: [make('b', {class: 'signSound'}, spell(s.sign)), ' ', make('small', {}, nameOf(s))]});
const glyphOption = right => s => ({ok: s === right, lang: arabic, content: make('span', {class: 'arabic glyphSmall'}, s.ar)});
export const distance = (a, b) => { // Wie viele Buchstaben muss man ändern, um von a nach b zu kommen?
  let row = [...b].map((_, i) => i + 1);
  [...a].forEach((x, i) => { let left = i + 1, corner = i; row = [...b].map((y, j) => { const up = row[j]; left = Math.min(up + 1, left + 1, corner + (x === y ? 0 : 1)); corner = up; return left; }); });
  return row.length ? row[row.length - 1] : a.length;
};
export function similarWords(word, random = shuffle) { // die drei Verwechsler, die ihm ähnlich sehen
  const used = new Set([word.tr]);
  const list = allWords.filter(w => !used.has(w.tr) && used.add(w.tr) && !sameText(w.ar, word.ar));
  return random(list.map(w => ({w, far: distance(w.tr, word.tr)})).sort((a, b) => a.far - b.far).slice(0, 7)).slice(0, 3).map(x => x.w);
}
const wordOptions = (word, show) => shuffle([word, ...similarWords(word)]).map(w => ({ok: w === word, ...show(w)}));
export function syllableOptions(step) {
  const [letter, mark] = [signById(step.letter), signById(step.mark)];
  const right = shuffle(syllables(letter, mark))[0];
  const known = step.known.map(signById);
  const others = [...shuffle(known.filter(m => vowels[m.id]).flatMap(m => syllables(letter, m))).slice(0, 3), ...shuffle(known.filter(l => plainLetter(l) && l !== letter)).flatMap(l => syllables(l, mark).slice(0, 1))];
  const used = new Set([right.tr]);
  return {right, options: shuffle([right, ...others.filter(x => !used.has(x.tr) && used.add(x.tr)).slice(0, 3)])};
}
const tasks = {
  intro(step, done) {
    showStep('Darum geht es', make('div', {class: 'question'}, make('p', {}, step.text)), make('div', {class: 'stack'}, make('button', {class: 'action', data: {key: 'enter'}, onclick: () => done({})}, 'Los geht’s')));
  },
  zeigen(step, done) {
    const sign = signById(step.sign);
    showStep(sign.mark ? 'Neues Zeichen' : 'Neuer Buchstabe', signCard(sign), make('div', {class: 'stack'}, make('button', {class: 'action', data: {key: 'enter'}, onclick: () => { stop(); done({}); }}, 'Weiter')));
  },
  laut(step, done) {
    const sign = signById(step.sign);
    choose('Wie klingt dieser Buchstabe?', box(big(sign.ar)), shuffle([sign, ...otherLetters(sign, step)]).map(letterOption(sign)), done, {result: {sign: sign.id}, right: letterText(sign)});
  },
  finden(step, done) {
    const sign = signById(step.sign);
    choose('Welcher Buchstabe ist das?', box(make('p', {class: 'signName'}, make('b', {...latin}, spell(sign.sign)), make('span', {translate: false}, nameOf(sign))), make('p', {class: 'note'}, sign.sound)),
      shuffle([sign, ...otherLetters(sign, step)]).map(glyphOption(sign)), done, {result: {sign: sign.id}, right: sign.ar});
  },
  form(step, done) {
    const sign = signById(step.sign);
    const word = shuffle(allWords.filter(w => findSign(w.ar, sign) && lettersIn(w.ar).length < 6))[0];
    choose('Welcher Buchstabe ist farbig?', box(big(markIn(word.ar, sign))), shuffle([sign, ...otherLetters(sign, step)]).map(letterOption(sign)), done, {result: {sign: sign.id}, right: letterText(sign), sound: word});
  },
  zeichen(step, done) {
    const sign = signById(step.sign);
    const known = step.known.map(signById).filter(s => s.mark && s !== sign);
    const others = [...shuffle(known), ...shuffle(signs.filter(s => s.mark && s !== sign && !known.includes(s)))].slice(0, 3);
    choose('Was sagt dieses Zeichen?', box(big(shown(sign))), shuffle([sign, ...others]).map(s => ({ok: s === sign, content: s.sound})), done, {result: {sign: sign.id}, right: nameOf(sign)});
  },
  silbe(step, done) {
    const {right, options} = syllableOptions(step);
    choose('Wie liest du das?', box(big(right.ar)), options.map(x => ({ok: x === right, lang: latin, content: make('b', {class: 'signSound'}, x.tr)})), done, {result: {sign: step.mark}, right: right.tr});
  },
  silbeFinden(step, done) {
    const {right, options} = syllableOptions(step);
    choose('Welche Silbe ist das?', box(make('p', {class: 'signName'}, make('b', {...latin}, right.tr))), options.map(x => ({ok: x === right, lang: arabic, content: make('span', {class: 'arabic glyphSmall'}, x.ar)})), done, {result: {sign: step.mark}, right: right.ar});
  },
  wort({word}, done) {
    choose('Lies das Wort', box(big(word.ar, 'wordGlyph')), wordOptions(word, w => ({lang: latin, content: w.tr})), done, {result: {}, right: word.tr, sound: word});
  },
  wortFinden({word}, done) {
    choose('Welches Wort ist das?', box(make('p', {class: 'signName'}, make('b', {...latin}, word.tr))), wordOptions(word, w => ({lang: arabic, content: make('span', {class: 'arabic glyphSmall'}, w.ar)})), done, {result: {}, right: word.ar, sound: word});
  },
  lesen(step, done) {
    const s = suras[step.sura - 1];
    const {verse} = step;
    const latinWords = startsOf(s, verse).map((at, i, all) => s.verses[verse - 1].slice(at, all[i + 1]).replace(/^[ -]+/, ''));
    let helped = 0;
    const help = make('p', {class: 'note wordHelp', 'aria-live': 'polite'}, 'Hängst du fest? Tippe auf ein Wort.');
    const line = make('p', {class: 'arabic readLine', ...arabic}, ...arabicOf(s, verse).split(' ').flatMap((ar, i) => [make('button', {class: 'readWord', onclick: () => {
      helped++;
      heard = true;
      help.replaceChildren(make('b', {...latin}, latinWords[i] || ''));
      say({place: [s.number, verse, i + 1]});
    }}, ar), ' ']));
    const text = make('p', {class: 'verse', hidden: true, ...latin}, s.verses[verse - 1]);
    const show = make('button', {class: 'action', data: {key: 'enter'}, onclick: () => {
      text.hidden = false;
      show.replaceWith(make('div', {class: 'rating two'},
        make('button', {class: 'rate bad', data: {choice: 'a'}, onclick: () => { stop(); done({ok: false, again: true}); }}, 'Noch nicht'),
        make('button', {class: 'rate good', data: {choice: 'b'}, onclick: () => { stop(); done({ok: !helped}); }}, 'Flüssig gelesen')));
    }}, 'Vergleichen');
    const listenAll = make('button', {class: 'action secondary listen', data: {key: 'space'}, onclick: () => { heard = true; play(s, [verse], {once: true, voice: teacher}); }}, drawing('spielen'), 'Ganzen Vers anhören');
    showStep('Lies den Vers laut', make('div', {class: 'question glyphBox'}, make('h2', {}, step.sura === 1 && verse === 1 ? 'Basmala' : s.name + ', Vers ' + verse), line, help, text), make('div', {class: 'stack'}, show, listenAll));
  },
};

// 4. RUNDE: Schritt für Schritt, Falsches kommt am Ende noch einmal
let run = null;
export function readingPage(way, close, go) {
  const lesson = way.lesson === 'wiederholen' ? null : way.lesson;
  return {title: 'Übung', nodes: [stageFrame(close)], ready: () => begin(lesson, go)};
}
async function begin(lesson, go) {
  const steps = lesson ? readingSteps(lesson) : repeatSteps();
  const known = lesson && lesson.signs ? [...learnedBefore(lesson).map(s => s.id), ...lesson.signs] : lesson ? signs.map(s => s.id) : signs.filter(s => state.signs[s.id]).map(s => s.id);
  const mine = run = {lesson, go, steps: steps.map(step => ({...step, known})), index: 0, total: steps.length, done: 0, results: {}, answers: 0, right: 0, chain: 0, time: 0};
  element('place').textContent = lesson ? 'Arabisch lesen · ' + lesson.name : 'Arabisch lesen · Wiederholen';
  if (!steps.length) return showStep('Nichts zu tun', make('p', {}, 'Hier ist gerade alles erledigt.'), make('div', {class: 'stack'}, make('button', {class: 'action', onclick: () => go('#schrift', true)}, 'Zur Übersicht')));
  if (lesson && lesson.sura) await Promise.race([Promise.all([loadTexts(suras[0], suras[lesson.sura - 1]), loadStarts(suras[0], suras[lesson.sura - 1])]), new Promise(resolve => setTimeout(resolve, 4000))]);
  if (run !== mine || !element('stageBody')) return;
  if (lesson && lesson.sura && !arabicOf(suras[lesson.sura - 1], 1)) return showStep('Der Text fehlt noch', make('p', {}, 'Öffne die Lektion einmal mit Internet, danach geht sie auch offline.'));
  next();
}
export const currentReading = () => run;
function next() {
  const mine = run;
  const step = run.steps[run.index];
  if (!step) return finish();
  element('done').max = run.total;
  element('done').value = run.done;
  element('count').textContent = run.done + '/' + run.total;
  setChain(run.chain + 1);
  const started = Date.now();
  let answered = false;
  tasks[step.type](step, ({ok, sign, again = false}) => {
    if (run !== mine || answered) return;
    answered = true;
    run.time += Math.min(90, (Date.now() - started) / 1000);
    if (ok !== undefined) {
      run.answers++;
      if (ok) { run.right++; run.chain++; } else run.chain = 0;
      if (sign) (run.results[sign] = run.results[sign] || []).push(ok);
    }
    if (again && (step.tries || 0) < 2) run.steps.push({...step, tries: (step.tries || 0) + 1});
    else run.done++;
    run.index++;
    next();
  });
}
// Eintragen. Der Haken funktioniert wie bei den Suren: zweimal fehlerfrei, an zwei verschiedenen Tagen.
export function recordReading({lesson, results, answers, right, time}, today = dayNumber()) {
  for (const [id, list] of Object.entries(results)) {
    const {s, d, last, due, reps, lapses} = review(state.signs[id], list.every(Boolean) ? 3 : 1, today, {free: true});
    state.signs[id] = {s, d, last, due, reps, lapses, t: Date.now()};
  }
  const old = lesson && state.reading[lesson.id] || {times: 0, right: 0, rightDay: 0, t: 0};
  const clean = answers > 0 && right === answers;
  const step = clean && old.right < 2 && today > old.rightDay;
  if (lesson) state.reading[lesson.id] = {times: old.times + 1, right: old.right + (step ? 1 : 0), rightDay: step ? today : old.rightDay, t: Math.max(Date.now(), old.t + 1)};
  addToDay({answers, right, rounds: 1, time}, today);
  report('extra', answers);
  if (clean && answers >= 3) report('fehlerfrei');
  saveState();
  return {clean, level: lesson && step ? old.right + 1 : 0};
}
function finish() {
  const {lesson, go, answers, right, time} = run;
  const {clean, level} = recordReading(run);
  run = null;
  element('done').max = 1;
  element('done').value = 1;
  element('count').textContent = '';
  const figure = (value, label) => make('div', {}, make('b', {}, value), make('span', {}, label));
  const following = lesson && lessons[lessons.indexOf(lesson) + 1];
  const due = dueSigns().length;
  const target = (label, hash, kind = '') => make('button', {class: 'action ' + kind, data: kind ? {} : {key: 'enter'}, onclick: () => go(hash, true)}, label);
  showStep('', make('div', {class: 'result'},
    make('div', {class: 'burst' + (clean ? ' gold' : '')}, star('huge'), drawing('haken')),
    make('h2', {}, clean ? 'Fehlerfrei!' : lesson ? 'Lektion geschafft!' : 'Geschafft!'),
    answers > 0 && make('div', {class: 'numbers'}, figure(percent(right / answers), 'richtig'), figure(timeText(time), 'Zeit'), figure(String(answers), 'Aufgaben')),
    level > 0 && make('ul', {class: 'news'}, make('li', {}, drawing(level === 2 ? 'haken' : 'stern'), make('span', {}, level === 2 ? 'Haken verdient' : 'Einmal fehlerfrei', level === 1 && make('small', {}, 'An einem anderen Tag noch einmal, dann kommt der Haken.')))),
    make('div', {class: 'stack'},
      following ? target('Weiter: ' + following.name, '#schrift/' + following.id) : !lesson && due > 0 ? target('Weiter wiederholen (' + due + ')', '#schrift/wiederholen') : target('Zur Übersicht', '#schrift'),
      lesson && target('Noch einmal', '#schrift/' + lesson.id, 'secondary'),
      (following || (!lesson && due > 0)) && target('Zur Übersicht', '#schrift', 'secondary'))));
}

// 5. STAND DES KURSES
export const readingLevel = lesson => (state.reading[lesson.id] || {right: 0}).right;
export const wasRead = lesson => Boolean(state.reading[lesson.id]);
export const nextReading = () => lessons.find(lesson => !wasRead(lesson));
export const readingDone = () => sum(lessons.map(lesson => wasRead(lesson) ? 1 : 0));
