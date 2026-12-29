// ARABISCH LESEN: baut die Lektionen des Buchstabenkurses und führt durch die Aufgaben.
// Die Buchstaben, Lektionen und Wörter stehen in daten/schrift.js, die Übersicht in seiten/schrift.js.
import {lessons, signs, words} from '../daten/schrift.js';
import {suras} from '../daten/suren.js';
import {forgetWatchers, onPlayer, play, playing, prepareWord, stop} from './anhoeren.js';
import {drawPage} from './buch.js';
import {choiceKeys, praise, praiseThen, setChain, showStep, stageFrame, star, tell} from './buehne.js';
import {review} from './gedaechtnis.js';
import {hushLetter, letters, loadLetters, sayLetter} from './laute.js';
import {addToDay, pageParts, versesOf} from './lernen.js';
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
// place = [Sure, Vers, Wort, Zahl der Wörter], wrong = falsche Lesarten, rule = die Regel aus Teil 2, die hier gilt
const readWord = line => {
  const [ar, tr, place, wrong = '', rule = ''] = line.split('|');
  return {ar, tr: spell(tr), place: place.split(':').map(Number), wrong: wrong ? wrong.split('/').map(spell) : [], rule};
};
export const wordsOf = id => (words[id] || []).map(readWord);
export const allWords = Object.keys(words).filter(id => !id.startsWith('m')).flatMap(wordsOf); // Teil 1: Sie lesen sich genau so, wie sie geschrieben sind.
export const specialWords = Object.keys(words).filter(id => id.startsWith('m')).flatMap(wordsOf);
const sameText = (a, b) => a.normalize('NFC') === b.normalize('NFC');
export const exampleOf = sign => sign.word && [...allWords, ...specialWords].find(word => sameText(word.ar, sign.word));

// Ein Wort zerfällt in Buchstaben, jeder mit seinen Zeichen: قَالَ → قَ, ا, لَ
export const lettersIn = ar => ar.match(/[\u0621-\u064A\u0671][^\u0621-\u064A\u0671]*/g) || [];
const carriers = {hamza: 'ءأإؤئ'};
const has = {
  fatha: x => x.includes('\u064E'), kasra: x => x.includes('\u0650'), damma: x => x.includes('\u064F'), sukun: x => x.includes('\u0652'),
  schadda: x => x.includes('\u0651'), madd: x => x.includes('\u0653'), tanwin: x => /[\u064B-\u064D]/.test(x),
  stumm: x => x.includes('\u06DF'), ana: x => x.includes('\u06E0'), kleinwaw: x => x.includes('\u06E5'), kleinya: x => /[\u06E6\u06E7]/.test(x), hamzaoben: x => x.includes('\u0654'),
  ghunna: x => /^[نم].*\u0651/.test(x), qalqala: x => /^[قطبجد].*\u0652/.test(x),
};
// Die Regeln aus Teil 2 gelten nicht für ein einzelnes Zeichen, sondern für eine Stelle im Wort.
const lastOf = list => list.length - 1;
const places = {
  // Nūn oder Tanwīn am Ende des ersten Wortes und der erste Buchstabe des zweiten
  n(list) { const end = list.findIndex(x => x.includes(' ')); const from = has.tanwin(list[end - 1] || '') ? end - 1 : end; return end < 0 ? null : [from, end + 1]; },
  end: list => [has.tanwin(list[lastOf(list) - 1] || '') ? lastOf(list) - 1 : lastOf(list), lastOf(list)],
  wave(list) { const at = list.findIndex(has.madd); return at < 0 ? null : list[at].includes('\u0670') || at === 0 || !/[\u064E-\u0650]/.test(list[at - 1]) ? [at, at] : [at - 1, at]; },
  first: () => [0, 0],
  all: list => [0, lastOf(list)],
  dark(list) { // das l in Allāh, sonst r, sonst ein l mit Schadda, sonst der letzte Buchstabe
    const at = [list.findIndex((x, i) => x[0] === 'ل' && has.schadda(x) && (list[i + 1] || '')[0] === 'ه' && list[i - 1] && list[i - 1][0] === 'ل'), list.findIndex(x => x[0] === 'ر'), list.findIndex(x => x[0] === 'ل' && has.schadda(x)), lastOf(list)].find(i => i >= 0);
    return [at, at];
  },
};
const ruleOf = {nklar: 'n', nweg: 'n', nmim: 'n', nversteckt: 'n', endkurz: 'end', endan: 'end', endta: 'end', dehn4: 'wave', dehn6: 'wave', kurz: 'first', anfang: 'all', dunkel: 'dark', normal: 'dark'};
const longVowel = {langa: ['\u064E', 'ا'], langi: ['\u0650', 'ي'], langu: ['\u064F', 'و']};
// Wo im Wort steht das Zeichen? [erster, letzter] Buchstabe, oder null
export function findSign(ar, sign) {
  const list = lettersIn(ar);
  if (ruleOf[sign.id]) return places[ruleOf[sign.id]](list);
  if (sign.id === 'dehn2') return ['langa', 'langi', 'langu'].map(id => findSign(ar, {id})).find(Boolean) || null;
  if (sign.id === 'sonne') return list[0][0] === 'ٱ' && has.schadda(list[2] || '') ? [0, 2] : null;
  if (longVowel[sign.id]) {
    const [vowel, letter] = longVowel[sign.id];
    if (sign.id === 'langa' && list.some(x => x.includes('\u0670'))) { const at = list.findIndex(x => x.includes('\u0670')); return [at, at]; }
    const at = list.findIndex((x, i) => i > 0 && x[0] === letter && !/[\u064E-\u0651]/.test(x) && list[i - 1].includes(vowel));
    return at < 0 ? null : [at - 1, at];
  }
  if (!has[sign.id] && !sign.ar) return null;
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
  const seam = i => i > 0 && i < list.length && !list[i - 1].includes(' ') && !loose.includes(list[i - 1][0]) && list[i][0] !== 'ء' ? '\u200D' : '';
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
  const first = lesson === lessons[0] ? [intro, {type: 'alphabet'}] : [intro]; // Ganz am Anfang siehst und hörst du alle Buchstaben.
  if (lesson.free) return [intro, ...pick(allWords, 12).map((word, i) => ({type: i % 3 === 2 ? 'wortFinden' : 'wort', word}))];
  if (lesson.sura) {
    const verses = suras[lesson.sura - 1].verses.map((_, i) => ({type: 'lesen', sura: lesson.sura, verse: i + 1}));
    return [intro, ...pick(wordsOf(lesson.id), 5).map(word => ({type: 'wort', word})), ...(lesson.sura === 1 ? [] : [{type: 'lesen', sura: 1, verse: 1}]), ...verses];
  }
  const reading = (sura, verse) => ({type: 'lesen', sura, verse});
  if (lesson.page) return [intro, ...pageParts(lesson.page).flatMap(part => versesOf(part).map(verse => reading(part.sura.number, verse))), {type: 'seite', page: lesson.page}];
  if (lesson.verses) {
    const short = suras.flatMap((s, i) => s.verses.map((text, k) => [i + 1, k + 1, text.split(' ').length]).filter(([, , length]) => length > 3 && length < 10));
    return [intro, ...pick(short, lesson.verses).map(([sura, verse]) => reading(sura, verse))];
  }
  const fresh = lesson.signs.map(signById);
  const before = learnedBefore(lesson);
  const known = [...before, ...fresh];
  const steps = first;
  // Je zwei Neue zeigen, dann gleich abfragen
  fresh.forEach((sign, i) => {
    steps.push({type: 'zeigen', sign: sign.id});
    if (i % 2 === 1 || i === fresh.length - 1) steps.push(...shuffle(fresh.slice(i % 2 === 1 ? i - 1 : i, i + 1)).map(s => ({type: s.mark ? 'zeichen' : 'laut', sign: s.id})));
  });
  if (lesson.part === 2) {
    const list = wordsOf(lesson.id);
    const rules = [...new Set(list.map(word => word.rule).filter(Boolean))];
    const practice = lesson.ask ? rules.flatMap(rule => pick(list.filter(word => word.rule === rule), 2)).map(word => ({type: 'regel', word, lesson: lesson.id}))
      : fresh.flatMap(s => [{type: 'zeichen', sign: s.id}, {type: 'zeichenFinden', sign: s.id}]);
    return [...steps, ...shuffle(practice), ...pick(list.filter(word => word.wrong.length), 7).map(word => ({type: 'wort', word, task: lesson.read}))];
  }
  const letters = known.filter(plainLetter);
  const marks = known.filter(s => vowels[s.id]);
  const mixed = [];
  if (fresh[0].mark) {
    const soundMarks = fresh.filter(s => vowels[s.id]);
    for (const mark of soundMarks) mixed.push(...pick(letters, soundMarks.length === 1 ? 5 : 3).map((letter, i) => ({type: i % 3 === 2 ? 'silbeFinden' : 'silbe', letter: letter.id, mark: mark.id})));
    mixed.push(...fresh.filter(s => !vowels[s.id]).map(s => ({type: 'zeichen', sign: s.id})));
  } else {
    const byEar = pick(fresh.filter(s => letters.includes(s)), 2); // zwei erkennst du am Klang, die anderen an der Umschrift
    for (const s of fresh) mixed.push({type: byEar.includes(s) ? 'gehoert' : 'finden', sign: s.id}, {type: 'form', sign: s.id});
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
  const steps = dueSigns().slice(0, 10).flatMap(s => !s.mark ? [{type: pick(letters.includes(s) ? ['laut', 'finden', 'gehoert'] : ['laut', 'finden'], 1)[0], sign: s.id}, {type: 'form', sign: s.id}]
    : vowels[s.id] && letters.length ? pick(letters, 2).map((l, i) => ({type: i ? 'silbeFinden' : 'silbe', letter: l.id, mark: s.id})) : [{type: 'zeichen', sign: s.id}]);
  return shuffle(steps);
}

// 3. AUFGABEN. Jede bekommt den Schritt und ruft am Ende done({ok, sign, again}) auf. Ohne ok zählt sie nicht als Antwort.
const latin = {lang: 'ar-Latn', dir: 'ltr', translate: false};
const arabic = {lang: 'ar', dir: 'rtl', translate: false};
const big = (content, className = '') => make('p', {class: 'arabic glyph ' + className, ...arabic}, ...[].concat(content));
let heard = false; // Hast du schon einmal auf Anhören getippt? Dann kommt der Ton nach einer Antwort von selbst.
const say = word => { hushLetter(); const [sura, verse, at, words = 1] = word.place; play(suras[sura - 1], [verse], {once: true, word: at, words, voice: teacher, title: word.tr}); };
export function hearButton(word, label = 'Anhören', kind = 'secondary listen') {
  const button = make('button', {class: 'action ' + kind, data: {key: 'space'}, onclick: () => { heard = true; say(word); }}, drawing('spielen'), label);
  const status = make('p', {class: 'note status', role: 'status'});
  const mine = () => playing && playing.word && playing.sura.number === word.place[0] && playing.range[0] === word.place[1] && playing.word === word.place[2];
  onPlayer((now, message) => {
    button.classList.toggle('sounding', Boolean(mine()));
    status.textContent = message || (mine() && now.status === 'loading' ? 'Wird geladen …' : '');
  });
  // Wer schon zugehört hat, bekommt das nächste Wort ohne Wartezeit. Vorher verbindet sich die App nicht mit dem Server.
  if (heard && navigator.onLine !== false) { const [sura, verse, at, words = 1] = word.place; prepareWord(suras[sura - 1], verse, at, words, teacher); }
  return [button, status];
}
// BUCHSTABEN ANTIPPEN UND HÖREN: button leuchtet, solange der Laut klingt. status = Platz für eine Meldung
let tapped = false; // Hast du schon einmal einen Buchstaben angetippt? Dann kommt der Laut auch von selbst.
function ring(sign, button, status) {
  if (button) button.classList.add('sounding');
  if (status) status.textContent = '';
  sayLetter(sign.id, nameOf(sign), error => {
    if (button) button.classList.remove('sounding');
    // Ohne Antippen erlaubt das iPhone manchmal keinen Ton. Das ist kein Fehler.
    if (error && error.name !== 'NotAllowedError' && error.name !== 'AbortError' && status) status.textContent = 'Der Ton geht gerade nicht.';
  });
}
const ringOnTap = (sign, status) => event => { tapped = true; ring(sign, event.currentTarget, status); };
// Das ganze Alphabet auf einen Blick, ohne Vokalzeichen. onMore = was „Genauer ansehen“ öffnet
export function letterBoard(onMore = null) {
  loadLetters().catch(() => {}); // Sonst wird die Tondatei beim ersten Antippen geholt.
  const info = make('p', {class: 'letterInfo', 'aria-live': 'polite'}, 'Tippe einen Buchstaben an, dann hörst du ihn.');
  const status = make('p', {class: 'note status', role: 'status'});
  const show = sign => info.replaceChildren(make('b', {...latin}, spell(sign.sign)), make('span', {}, make('span', {translate: false}, nameOf(sign) + ': '), make('span', {}, sign.sound)),
    ...(onMore ? [make('button', {class: 'round', 'aria-label': 'Genauer ansehen', onclick: () => onMore(sign)}, drawing('weiter'))] : []));
  const grid = make('div', {class: 'letterBoard', dir: 'rtl'}, ...letters.map(sign => {
    const tap = ringOnTap(sign, status);
    return make('button', {class: 'letter', 'aria-label': nameOf(sign) + ', ' + spell(sign.sign), onclick: event => { tap(event); show(sign); }},
      make('span', {class: 'arabic', ...arabic}, sign.ar), make('b', {...latin}, spell(sign.sign)), make('small', {translate: false, dir: 'ltr'}, nameOf(sign)));
  }));
  return [info, status, grid];
}
// Ein Buchstabe im Überblick: für die Lektion und für das Fenster in der Übersicht
export function signCard(sign) {
  const word = exampleOf(sign);
  const forms = formsOf(sign);
  const [hear, status] = word ? hearButton(word, '', 'secondary listen small') : [];
  if (hear) hear.setAttribute('aria-label', 'Wort anhören');
  const spoken = letters.includes(sign);
  if (spoken) loadLetters().catch(() => {});
  const trouble = make('p', {class: 'note status', role: 'status'});
  return make('div', {class: 'learnCard signCard'},
    spoken ? make('button', {class: 'glyphTap', data: {key: 'space'}, 'aria-label': nameOf(sign) + ' anhören', onclick: ringOnTap(sign, trouble)}, make('span', {class: 'arabic glyph', ...arabic}, sign.ar), drawing('ton'))
      : big(shown(sign), shown(sign).length > 7 ? 'wordGlyph' : ''),
    spoken && trouble,
    make('p', {class: 'signName'}, make('b', {translate: false}, nameOf(sign)), language === 'de' && make('span', {class: 'note'}, 'türkisch: ' + sign.tr)),
    make('p', {class: 'sound' + (sign.mark ? ' alone' : '')}, !sign.mark && make('b', {...latin}, spell(sign.sign)), make('span', {}, sign.sound)),
    make('p', {class: 'note'}, sign.look + (sign.alone && sign.id !== 'hamza' ? '. Verbindet sich nie mit dem nächsten.' : '')),
    forms.length > 0 && make('div', {class: 'forms'}, ...forms.map(([label, ar]) => make('div', {}, make('span', {class: 'arabic', ...arabic}, ar), make('small', {}, label)))),
    word && make('p', {class: 'note exampleName'}, 'Beispielwort aus dem Quran'),
    word && make('div', {class: 'example'}, make('span', {class: 'arabic', ...arabic}, ...markIn(word.ar, sign)), make('span', {class: 'verse', ...latin}, word.tr), hear), status);
}
// Vier Antworten, eine stimmt. sound = Wort, das nach der Antwort zu hören ist
// reveal = Umschrift, die erst nach der Antwort erscheint, damit sie nichts verrät
// letter = Buchstabe, dessen Laut nach der Antwort klingt
function choose(task, question, options, done, {result, sound, right, reveal, letter}) {
  const buttons = options.map((option, i) => make('button', {class: 'card', data: {choice: choiceKeys[i]}, onclick: event => answer(option, event.currentTarget)},
    make('b', {}, choiceKeys[i].toUpperCase()), make('span', option.lang || {}, ...[].concat(option.content))));
  const answer = (option, button) => {
    options.forEach((other, i) => { buttons[i].disabled = true; if (other.ok) buttons[i].classList.add('right'); });
    const ok = Boolean(option.ok);
    if (!ok) button.classList.add('wrong');
    const finish = () => { stop(); hushLetter(); done({ok, ...result, again: !ok}); };
    if (letter && tapped && letters.includes(letter)) ring(letter);
    if (sound) {
      question.append(make('div', {class: 'after'}, reveal && make('p', {class: 'verse', ...latin}, reveal), ...hearButton(sound, 'So klingt es')));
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
// Vier Zeichen zur Auswahl: das richtige und drei andere, am liebsten aus derselben Lektion
function markOptions(sign) {
  const own = lessons.find(l => (l.signs || []).includes(sign.id));
  const others = signs.filter(s => s.mark && s !== sign && s.sound !== sign.sound);
  const near = shuffle(others.filter(s => own.signs.includes(s.id)));
  const part = shuffle(others.filter(s => !near.includes(s) && lessons.find(l => (l.signs || []).includes(s.id)).part === own.part));
  return shuffle([sign, ...[...near, ...part].slice(0, 3)]);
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
  alphabet(step, done) {
    showStep('Das ganze Alphabet', ...letterBoard(), make('div', {class: 'stack'}, make('button', {class: 'action', data: {key: 'enter'}, onclick: () => { hushLetter(); done({}); }}, 'Weiter')));
  },
  zeigen(step, done) {
    const sign = signById(step.sign);
    const card = signCard(sign);
    showStep(sign.mark ? 'Neues Zeichen' : 'Neuer Buchstabe', card, make('div', {class: 'stack'}, make('button', {class: 'action', data: {key: 'enter'}, onclick: () => { stop(); hushLetter(); done({}); }}, 'Weiter')));
    if (tapped && letters.includes(sign)) ring(sign, card.querySelector('.glyphTap'));
  },
  gehoert(step, done) {
    const sign = signById(step.sign);
    const status = make('p', {class: 'note status', role: 'status'});
    const hear = make('button', {class: 'action secondary listen', data: {key: 'space'}, onclick: ringOnTap(sign, status)}, drawing('ton'), 'Buchstaben anhören');
    choose('Welchen Buchstaben hörst du?', box(hear, status), shuffle([sign, ...otherLetters(sign, step)]).map(glyphOption(sign)), done, {result: {sign: sign.id}, right: sign.ar + ' (' + nameOf(sign) + ')'});
    if (tapped) ring(sign, hear);
  },
  laut(step, done) {
    const sign = signById(step.sign);
    choose('Wie klingt dieser Buchstabe?', box(big(sign.ar)), shuffle([sign, ...otherLetters(sign, step)]).map(letterOption(sign)), done, {result: {sign: sign.id}, right: letterText(sign), letter: sign});
  },
  finden(step, done) {
    const sign = signById(step.sign);
    choose('Welcher Buchstabe ist das?', box(make('p', {class: 'signName'}, make('b', {...latin}, spell(sign.sign)), make('span', {translate: false}, nameOf(sign))), make('p', {class: 'note'}, sign.sound)),
      shuffle([sign, ...otherLetters(sign, step)]).map(glyphOption(sign)), done, {result: {sign: sign.id}, right: sign.ar, letter: sign});
  },
  form(step, done) {
    const sign = signById(step.sign);
    const word = shuffle(allWords.filter(w => findSign(w.ar, sign) && lettersIn(w.ar).length < 6))[0];
    choose('Welcher Buchstabe ist farbig?', box(big(markIn(word.ar, sign))), shuffle([sign, ...otherLetters(sign, step)]).map(letterOption(sign)), done, {result: {sign: sign.id}, right: letterText(sign), sound: word, reveal: word.tr});
  },
  zeichen(step, done) {
    const sign = signById(step.sign);
    choose('Was sagt dieses Zeichen?', box(big(shown(sign), shown(sign).length > 7 ? 'wordGlyph' : '')), markOptions(sign).map(s => ({ok: s === sign, content: s.sound})), done, {result: {sign: sign.id}, right: nameOf(sign)});
  },
  zeichenFinden(step, done) {
    const sign = signById(step.sign);
    choose('Welches Zeichen sagt das?', box(make('p', {class: 'sense'}, sign.sound)), markOptions(sign).map(s => ({ok: s === sign, lang: arabic, content: make('span', {class: 'arabic glyphSmall glyphMark'}, shown(s))})), done, {result: {sign: sign.id}, right: nameOf(sign)});
  },
  // Welche Regel gilt an der farbigen Stelle?
  regel({word, lesson: id}, done) {
    const lesson = lessonById(id);
    const rules = [...lesson.signs.map(signById).map(s => ({ok: s.id === word.rule, content: s.short})), lesson.other && {ok: !signById(word.rule), content: lesson.other}].filter(Boolean);
    choose(lesson.ask, box(big(markIn(word.ar, {id: word.rule}), 'wordGlyph')), rules, done, {result: signById(word.rule) ? {sign: word.rule} : {}, right: rules.find(r => r.ok).content, sound: word, reveal: word.tr});
  },
  silbe(step, done) {
    const {right, options} = syllableOptions(step);
    choose('Wie liest du das?', box(big(right.ar)), options.map(x => ({ok: x === right, lang: latin, content: make('b', {class: 'signSound'}, x.tr)})), done, {result: {sign: step.mark}, right: right.tr});
  },
  silbeFinden(step, done) {
    const {right, options} = syllableOptions(step);
    choose('Welche Silbe ist das?', box(make('p', {class: 'signName'}, make('b', {...latin}, right.tr))), options.map(x => ({ok: x === right, lang: arabic, content: make('span', {class: 'arabic glyphSmall'}, x.ar)})), done, {result: {sign: step.mark}, right: right.ar});
  },
  wort({word, task = 'Lies das Wort'}, done) {
    const options = word.wrong.length ? shuffle([word.tr, ...word.wrong]).map(tr => ({ok: tr === word.tr, lang: latin, content: tr})) : wordOptions(word, w => ({lang: latin, content: w.tr}));
    choose(task, box(big(word.ar, 'wordGlyph')), options, done, {result: {}, right: word.tr, sound: word});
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

// Eine ganze Buchseite wie im Mushaf. Ein Tipp auf einen Vers liest ihn vor.
tasks.seite = (step, done) => {
  const {leaf, verses} = drawPage(step.page);
  for (const {place, node} of verses.values()) {
    node.classList.add('open');
    node.onclick = () => { heard = true; play(suras[place[0] - 1], [place[1]], {once: true, voice: teacher}); };
  }
  const rate = (label, kind, key, ok) => make('button', {class: 'rate ' + kind, data: {choice: key}, onclick: () => { stop(); done({ok, again: !ok}); }}, label);
  showStep('Lies die ganze Seite', make('div', {class: 'desk'}, leaf, make('div', {class: 'question'},
    make('p', {class: 'note'}, 'Hängst du fest? Tippe auf einen Vers, dann hörst du ihn.'), make('div', {class: 'rating two'}, rate('Noch nicht', 'bad', 'a', false), rate('Flüssig gelesen', 'good', 'b', true)))));
  document.body.classList.add('bookOpen'); // am PC mehr Platz für die Seite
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
  if (steps.some(step => step.sign && letters.includes(signById(step.sign)))) loadLetters().catch(() => {}); // damit der erste Laut sofort kommt
  if (!steps.length) return showStep('Nichts zu tun', make('p', {}, 'Hier ist gerade alles erledigt.'), make('div', {class: 'stack'}, make('button', {class: 'action', onclick: () => go('#schrift', true)}, 'Zur Übersicht')));
  const needed = [...new Set(steps.filter(step => step.sura).map(step => suras[step.sura - 1]))]; // Für ganze Verse braucht es den arabischen Text.
  if (needed.length) await Promise.race([Promise.all([loadTexts(suras[0], ...needed), loadStarts(suras[0], ...needed)]), new Promise(resolve => setTimeout(resolve, 4000))]);
  if (run !== mine || !element('stageBody')) return;
  if (needed.some(s => !arabicOf(s, 1))) return showStep('Der Text fehlt noch', make('p', {}, 'Öffne die Lektion einmal mit Internet, danach geht sie auch offline.'));
  next();
}
export const currentReading = () => run;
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
  if (answers) report('frei');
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
