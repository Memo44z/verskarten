// AUFGABEN: Alle Übungsarten. Jede ist eine Funktion (Schritt, fertig), die sich auf die Bühne zeichnet.
//
// Ein Schritt ist zum Beispiel {type: 'luecken', sura: 114, verse: 3}.
// Am Ende ruft die Übung fertig(Antworten) auf. Eine Antwort ist {verse, ok, grade, free}:
//   ok = beim ersten Versuch gewusst, grade = Bewertung 1 bis 3, free = aus dem Kopf aufgesagt
import {suras} from '../daten/suren.js';
import {canRecord, dropRecording, isRecording, startRecording, stopRecording} from './aufnahme.js';
import {describe, onPlayer, play, stop} from './anhoeren.js';
import {fillPage} from './buch.js';
import {follow} from './mitlaufen.js';
import {choiceKeys, praise, praiseThen, showStep, tell} from './buehne.js';
import {partsOf, wantsMeaning} from './lernen.js';
import {arabicOf, inArabic, meaningOf, verseLang, verseText} from './texte.js';
import {language} from './sprache.js';
import {prefs, setPref} from './vorlieben.js';
import {count, drawing, endOf, make, plain, shuffle, startOf} from './werkzeug.js';

// 1. LISTE DER METHODEN, von leicht nach schwer
export const stages = [
  {name: 'Erkennen', info: 'Leicht. Gut für neue Verse.', color: 'c2'},
  {name: 'Erinnern', info: 'Mittel. Du überlegst, bevor du tippst.', color: 'c3'},
  {name: 'Können', info: 'Schwer. Alles aus dem Kopf.', color: 'c1'},
];
export const methods = [
  {id: 'reihenfolge', stage: 0, name: 'Reihenfolge', info: 'Verskarten der Reihe nach antippen'},
  {id: 'paare', stage: 0, name: 'Paare', info: 'Versanfang und Versende verbinden'},
  {id: 'hoeren', stage: 0, name: 'Hören', info: 'Einen Vers am Klang erkennen, braucht Internet'},
  {id: 'bedeutung', stage: 0, name: 'Bedeutung', info: 'Vers und Bedeutung einander zuordnen'},
  {id: 'naechster', stage: 1, name: 'Nächster Vers', info: 'Wissen, wie es weitergeht'},
  {id: 'luecken', stage: 1, name: 'Lückentext', info: 'Das fehlende Wort finden'},
  {id: 'bauen', stage: 1, name: 'Vers bauen', info: 'Wörter in die richtige Reihenfolge bringen'},
  {id: 'aufsagen', stage: 2, name: 'Aufsagen', info: 'Vers für Vers frei aufsagen, mit Tipps'},
  {id: 'ganze', stage: 2, name: 'Ganze Sure', info: 'Alles am Stück aufsagen'},
];
export const methodById = id => methods.find(m => m.id === id);
export const colorOf = method => stages[method.stage].color;
// Welche Schritte hat eine Runde mit nur einer Methode?
export function methodSteps(method, s, verses) {
  const each = type => verses.map(verse => ({type, sura: s.number, verse}));
  const all = type => [{type, sura: s.number, verses}];
  if (method === 'reihenfolge') return verses.length > 1 ? all('reihenfolge') : each('bauen');
  if (method === 'paare' || method === 'ganze') return all(method);
  return method === 'aufsagen' || method === 'bauen' ? each(method) : shuffle(each(method));
}

// 2. HELFER
const suraOf = step => suras[step.sura - 1];
const text = (s, verse, className = 'verse') => make('p', {class: className, ...verseLang(s)}, verseText(s, verse));
const inLanguage = (s, content, className = 'verse') => make('p', {class: className, ...verseLang(s)}, content);
const action = (label, onclick, {key, kind = '', disabled = false, drawing: shape} = {}) =>
  make('button', {class: 'action ' + kind, onclick, disabled, data: key ? {key} : {}}, shape && drawing(shape), label);
// Antwortkarte mit Buchstaben für die Tastatur
const choice = (i, s, content, onclick, lang = verseLang(s)) => make('button', {class: 'card', onclick, data: {choice: choiceKeys[i]}},
  make('b', {}, choiceKeys[i].toUpperCase()), make('span', lang, content));
const meaningLang = {lang: language, dir: 'ltr', translate: false};
// Knopf zum Abspielen eines Verses, zeigt selbst an, was gerade passiert
function listenButton(s, verse, label, options = {}) {
  const button = action(label, () => play(s, [verse], {once: true, ...options}), {kind: 'secondary listen', key: options.key || 'space', drawing: 'spielen'});
  const status = make('p', {class: 'note status', role: 'status'});
  onPlayer((playing, message) => { status.textContent = message || (playing ? describe() : ''); });
  return [button, status];
}
// Verse in der Nähe, die nächsten zuerst. Bei kurzen Suren helfen die Nachbarsuren aus.
export function nearbyTexts(s, verse) {
  const own = s.verses.map((_, i) => i + 1).filter(v => v !== verse).sort((a, b) => Math.abs(a - verse) - Math.abs(b - verse)).map(v => verseText(s, v));
  if (own.length >= 8) return own;
  const others = [suras[s.number], suras[s.number - 2]].filter(other => other && inArabic(other) === inArabic(s));
  return [...own, ...others.flatMap(other => other.verses.slice(0, 6).map((_, i) => verseText(other, i + 1)))];
}
// Genauso für die Bedeutungen
function nearbyMeanings(s, verse) {
  const own = s.verses.map((_, i) => i + 1).filter(v => v !== verse).sort((a, b) => Math.abs(a - verse) - Math.abs(b - verse)).map(v => meaningOf(s, v));
  if (own.length >= 8) return own;
  return [...own, ...[suras[s.number], suras[s.number - 2]].filter(Boolean).flatMap(other => other.verses.slice(0, 6).map((_, i) => meaningOf(other, i + 1)))].filter(Boolean);
}
// Nimmt drei falsche Antworten, die sich alle voneinander und von der richtigen unterscheiden.
export function optionsFor(answer, candidates) {
  const used = new Set([plain(answer)]);
  const wrong = [];
  for (const candidate of candidates) {
    if (wrong.length === 6) break;
    if (!used.has(plain(candidate))) { used.add(plain(candidate)); wrong.push(candidate); }
  }
  return shuffle([answer, ...shuffle(wrong).slice(0, 3)]);
}
// Großbuchstaben würden den Versanfang verraten. model = Vorbild für Groß oder Klein
function sameCase(word, model) {
  const at = word.search(/\p{L}/u);
  const big = /^\P{L}*\p{Lu}/u.test(model);
  return at < 0 ? word : word.slice(0, at) + (big ? word[at].toUpperCase() : word[at].toLowerCase()) + word.slice(at + 1);
}
const small = word => sameCase(word, 'a');

// 3. KENNENLERNEN: hören, zweimal laut lesen, verdeckt aufsagen, prüfen
function meet(step, done) {
  const s = suraOf(step);
  const {verse} = step;
  const main = text(s, verse, 'verse big');
  const cover = make('div', {class: 'coverable'});
  const arabic = prefs.arabic === 'an' && !inArabic(s) && arabicOf(s, verse);
  if (arabic) cover.append(make('p', {class: 'arabic', lang: 'ar', dir: 'rtl'}, arabic));
  cover.append(main);
  const meaning = prefs.meaning === 'an' && meaningOf(s, verse);
  const card = make('div', {class: 'learnCard'}, make('h2', {}, 'Vers ' + verse), cover, meaning && make('p', {class: 'meaning', lang: language, translate: false}, meaning));
  const hint = make('p', {class: 'hint'});
  const button = action('', () => { phase++; phase > 2 ? leave() : show(); }, {key: 'enter'});
  let phase = 0;
  const leave = () => { stop(); done([]); };
  const show = () => {
    hint.textContent = ['Hör zu und lies den Vers zweimal laut mit.', 'Jetzt ohne Hinsehen: Sag ihn laut auf.', 'Hat es gepasst? Sonst lies ihn noch einmal.'][phase];
    button.textContent = ['Zweimal gelesen', 'Aufdecken', 'Weiter'][phase];
    cover.classList.toggle('covered', phase === 1);
    cover.setAttribute('aria-hidden', String(phase === 1));
  };
  const hear = listenButton(s, verse, 'Anhören');
  card.append(...hear);
  if (wantsMeaning()) card.append(make('p', {class: 'links'}, make('a', {href: 'https://quran.com/' + s.number + ':' + verse + '/tafsirs/en-tafsir-maarif-ul-quran', target: '_blank', rel: 'noopener'}, 'Erklärung lesen (Quran.com, englisch)')));
  // Wer einmal auf Anhören tippt, bekommt die nächsten Verse von selbst vorgelesen.
  hear[0].addEventListener('click', () => { if (prefs.voice !== 'an') setPref('voice', 'an'); });
  showStep('Lerne den Vers kennen', card, hint, make('div', {class: 'stack'}, button,
    make('button', {class: 'quiet', onclick: leave}, 'Den kann ich schon')));
  show();
  follow(s, card, () => [...cover.children]);
  if (prefs.voice === 'an' && navigator.onLine) play(s, [verse], {once: true});
}

// 4. QUIZ: Nächster Vers, Lückentext (einfach), Hören
export const questions = { // {lead, text, options, answer}
  naechster(s, verse) {
    const answer = startOf(verseText(s, verse), 8);
    const before = verse > 1 ? verseText(s, verse - 1) : '';
    // Steht der Vers davor mehrmals in der Sure (wie der Refrain in Sure 55), dann noch einen Vers mehr zeigen.
    const repeated = verse > 2 && s.verses.filter(t => t === s.verses[verse - 2]).length > 1;
    const near = nearbyTexts(s, verse).filter(t => t !== before).map(t => startOf(t, 8));
    return {
      answer, options: optionsFor(answer, near),
      lead: before ? 'Nach Vers ' + (verse - 1) : s.name + ', erster Vers',
      text: (repeated ? endOf(verseText(s, verse - 2), 10) + ' · ' : '') + endOf(before, 14),
      task: before ? 'Welcher Vers folgt?' : 'Womit beginnt die Sure?',
    };
  },
  luecken(s, verse) {
    const words = verseText(s, verse).split(' ');
    // Am liebsten ein längeres Wort, denn „wa“ oder „mā“ zu erraten bringt wenig.
    const long = words.map((_, i) => i).filter(i => plain(words[i]).length > 3);
    const gap = shuffle(long.length ? long : words.map((_, i) => i))[0];
    const answer = words[gap];
    const pool = nearbyTexts(s, verse).slice(0, 12).concat(verseText(s, verse)).flatMap(t => t.split(' '))
      .filter(word => plain(word).length > 2)
      .sort((a, b) => Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length))
      .map(word => sameCase(word, answer));
    const from = Math.max(0, gap - 7);
    const to = Math.min(words.length, gap + 8);
    const shown = words.slice(from, to).map((word, i) => i + from === gap ? '＿＿＿' : word).join(' ');
    return {answer, options: optionsFor(answer, pool), lead: s.name + ', Vers ' + verse, text: (from ? '… ' : '') + shown + (to < words.length ? ' …' : ''), task: 'Welches Wort fehlt?'};
  },
  // Abwechselnd in beide Richtungen: vom Vers zur Bedeutung und von der Bedeutung zum Vers. Lange Texte werden gekürzt.
  bedeutung(s, verse, turn = verse) {
    if (turn % 2) {
      const answer = startOf(meaningOf(s, verse), 16);
      return {answer, options: optionsFor(answer, nearbyMeanings(s, verse).map(t => startOf(t, 16))), optionLang: meaningLang, lead: s.name + ', Vers ' + verse, text: startOf(verseText(s, verse), 16),
        arabic: prefs.arabic === 'an' && !inArabic(s) && startOf(arabicOf(s, verse), 16), task: 'Was bedeutet dieser Vers?'};
    }
    const answer = startOf(verseText(s, verse), 8);
    return {answer, options: optionsFor(answer, nearbyTexts(s, verse).map(t => startOf(t, 8))), textLang: meaningLang, lead: s.name, text: startOf(meaningOf(s, verse), 24), task: 'Welcher Vers bedeutet das?'};
  },
  // Die Antworten kommen alle aus dieser Sure, am liebsten aus der Nähe. Eine Sure mit drei Versen hat nur drei Antworten.
  nummer(s, verse) {
    const start = v => startOf(verseText(s, v), 8);
    const others = s.verses.map((_, i) => i + 1).filter(v => v !== verse).sort((a, b) => Math.abs(a - verse) - Math.abs(b - verse));
    return {answer: start(verse), options: optionsFor(start(verse), others.map(start)), lead: s.name + ', Vers ' + verse, text: '', note: count(s.verses.length, 'Vers', 'Verse'), task: 'Welches ist Vers ' + verse + '?'};
  },
  hoeren(s, verse) {
    const answer = startOf(verseText(s, verse), 8);
    return {answer, options: optionsFor(answer, nearbyTexts(s, verse).map(t => startOf(t, 8))), lead: s.name, text: '', task: 'Welchen Vers hörst du?', sound: true};
  },
};
let heardBefore = false; // Ab dem zweiten Mal startet der Ton von selbst. Zuerst will das iPhone angetippt werden.
function quiz(step, done) {
  const s = suraOf(step);
  const {verse} = step;
  const sense = step.type === 'bedeutung' && Boolean(meaningOf(s, verse)); // Ohne die Übersetzung geht es mit dem nächsten Vers weiter.
  const question = sense ? questions.bedeutung(s, verse, verse + (step.tries || 0)) : questions[step.type === 'bedeutung' ? 'naechster' : step.type](s, verse);
  const box = make('div', {class: 'question'}, make('h2', {}, question.lead), question.note && make('p', {class: 'note'}, question.note), question.arabic && make('p', {class: 'arabic', lang: 'ar', dir: 'rtl'}, question.arabic),
    question.text && make('p', {class: question.textLang ? 'sense' : 'verse', ...(question.textLang || verseLang(s))}, question.text));
  if (question.sound) {
    const hear = listenButton(s, verse, 'Vers abspielen', {secret: true});
    hear[0].addEventListener('click', () => { heardBefore = true; });
    box.append(...hear);
  }
  const buttons = question.options.map((option, i) => choice(i, s, option, event => pick(option, event.currentTarget), question.optionLang));
  const pick = (option, button) => {
    const ok = option === question.answer;
    buttons.forEach((other, i) => {
      other.disabled = true;
      if (question.options[i] === question.answer) other.classList.add('right');
    });
    stop();
    const finish = () => done([{verse, ok, grade: ok ? 3 : 1, sense, number: step.type === 'nummer'}], {again: !ok, right: ok ? 1 : 0});
    if (ok) return praiseThen(finish);
    button.classList.add('wrong');
    tell('Noch nicht. Die richtige Antwort hat ein ✓. Die Frage kommt am Ende noch einmal.', 'bad', finish);
  };
  showStep(question.task, box, make('div', {class: 'options' + (question.optionLang ? ' sense' : '')}, ...buttons));
  if (question.sound && heardBefore) play(s, [verse], {once: true, secret: true});
}

// 5. VERS BAUEN: Die Wörter liegen durcheinander. Lange Verse kommen in Teilen dran.
function build(step, done) {
  const s = suraOf(step);
  const {verse} = step;
  const words = verseText(s, verse).split(' ');
  const parts = partsOf(words.length);
  const size = parts === 1 ? words.length : 8;
  const part = Math.min(step.part ?? Math.floor(Math.random() * parts), parts - 1);
  const from = part * size;
  const wanted = words.slice(from, from + size);
  // Bei kurzen Versen kommen zwei fremde Wörter dazu, sonst wäre es zu leicht.
  const own = new Set(words.map(plain));
  const extra = [];
  for (const word of shuffle(nearbyTexts(s, verse).slice(0, 8).flatMap(t => t.split(' ')))) {
    if (wanted.length > 3 || extra.length === 2) break;
    if (plain(word) && !own.has(plain(word))) { own.add(plain(word)); extra.push(word); }
  }
  let next = 0;
  let slips = 0;
  const before = from ? '… ' + words.slice(Math.max(0, from - 4), from).join(' ') + ' ' : '';
  const after = from + size < words.length ? ' …' : '';
  const line = inLanguage(s, '', 'verse built');
  line.setAttribute('aria-live', 'polite');
  const showLine = () => { line.textContent = before + wanted.slice(0, next).join(' ') + (next < wanted.length ? ' ＿' : '') + after; };
  const tap = button => {
    if (button.dataset.word !== small(wanted[next])) {
      slips++;
      button.classList.remove('no');
      void button.offsetWidth; // startet die Wackel-Bewegung neu
      button.classList.add('no');
      return tell(slips > 1 ? 'Das nächste Wort ist „' + small(wanted[next]) + '“.' : 'Das Wort kommt noch nicht.', 'bad');
    }
    button.disabled = true;
    next++;
    showLine();
    if (next < wanted.length) return tell('');
    for (const rest of pool.children) rest.disabled = true;
    // Ein Patzer ist erlaubt. Bei mehreren kommt der Vers noch einmal.
    praiseThen(() => done([{verse, ok: slips === 0, grade: slips === 0 ? 3 : slips === 1 ? 2 : 1}], {again: slips > 1, right: slips ? 0 : 1}));
  };
  const pool = make('div', {class: 'words', dir: verseLang(s).dir}, ...shuffle([...wanted, ...extra]).map((word, i) =>
    make('button', {class: 'word', onclick: event => tap(event.currentTarget), data: {word: small(word), choice: choiceKeys[i]}, ...verseLang(s)}, small(word))));
  showLine();
  showStep('Tippe die Wörter der Reihe nach an', make('div', {class: 'question'}, make('h2', {}, s.name + ', Vers ' + verse + (parts > 1 ? ' · Teil ' + (part + 1) + ' von ' + parts : '')), line), pool);
}

// 6. REIHENFOLGE: Verskarten sortieren
function sort(step, done) {
  const s = suraOf(step);
  const {verses} = step;
  const order = shuffle(verses.map((_, i) => i));
  if (order.every((value, i) => value === i)) order.reverse();
  const slips = new Map();
  let solved = 0;
  const box = make('div', {class: 'options'});
  const show = () => box.replaceChildren(...order.map((value, i) => {
    const ready = value < solved;
    return make('button', {class: 'card' + (ready ? ' ready' : ''), disabled: ready, onclick: () => pick(i), data: ready ? {} : {choice: choiceKeys[i]}},
      make('b', {}, ready ? String(verses[value]) : choiceKeys[i].toUpperCase()), make('span', verseLang(s), verseText(s, verses[value])));
  }));
  const pick = position => {
    const wanted = verseText(s, verses[solved]);
    if (verseText(s, verses[order[position]]) !== wanted) {
      const again = slips.has(solved);
      slips.set(solved, (slips.get(solved) || 0) + 1);
      return tell('Gesucht ist Vers ' + verses[solved] + '. ' + (again ? 'Er beginnt mit „' + wanted.split(' ')[0] + '“.' : 'Versuch eine andere Karte.'), 'bad');
    }
    // Manche Verse haben den gleichen Wortlaut (z. B. 109:3 und 109:5). Dann zählt jede der gleichen Karten.
    const other = order.indexOf(solved);
    [order[position], order[other]] = [order[other], order[position]];
    solved++;
    show();
    if (solved < verses.length) return tell(slips.size ? 'Richtig. Weiter so!' : praise(), 'good');
    praiseThen(() => done(verses.map((verse, i) => ({verse, ok: !slips.has(i), grade: slips.has(i) ? 2 : 3})), {right: slips.size ? 0 : 1}));
  };
  show();
  showStep('Welcher Vers kommt jetzt?', make('p', {class: 'note'}, s.name + ', Verse ' + verses[0] + '–' + verses[verses.length - 1]), box);
}

// 7. PAARE: Anfang und Ende gehören zusammen, wenn sie denselben Vers ergeben.
function pairs(step, done) {
  const s = suraOf(step);
  const splits = verse => verseText(s, verse).includes(' ');
  const pool = step.verses.filter(splits);
  // Zu wenige Verse? Dann helfen die Nachbarverse aus.
  const near = s.verses.map((_, i) => i + 1).filter(v => splits(v) && !pool.includes(v))
    .sort((a, b) => Math.abs(a - step.verses[0]) - Math.abs(b - step.verses[0]));
  while (pool.length < 3 && near.length) pool.push(near.shift());
  let open = [...pool];
  const missed = new Set();
  const halves = new Map(pool.map(verse => {
    const words = verseText(s, verse).split(' ');
    const middle = Math.ceil(words.length / 2);
    return [verse, [startOf(words.slice(0, middle).join(' ') + ' …', 6), endOf('… ' + words.slice(middle).join(' '), 6)]];
  }));
  const chosen = [null, null]; // [Anfang, Ende]
  const choose = (side, button) => {
    if (chosen[side]) chosen[side].setAttribute('aria-pressed', 'false');
    chosen[side] = chosen[side] === button ? null : button;
    if (chosen[side]) button.setAttribute('aria-pressed', 'true');
    if (!chosen[0] || !chosen[1]) return tell('');
    const [first, last] = chosen.map(b => b.dataset.text);
    const match = open.find(v => halves.get(v)[0] === first && halves.get(v)[1] === last);
    if (match) {
      for (const b of chosen) {
        b.disabled = true;
        b.classList.add('right');
        b.querySelector('b').textContent = match;
      }
      open = open.filter(v => v !== match);
      tell('Vers ' + match + ' ist komplett.', 'good');
    } else {
      missed.add(open.find(v => halves.get(v)[0] === first));
      tell('Das passt nicht zusammen. Lies beide Teile laut und versuch es noch einmal.', 'bad');
    }
    for (const b of chosen) b.setAttribute('aria-pressed', 'false');
    chosen[0] = chosen[1] = null;
    // Nur die Verse des Abschnitts zählen, nicht die ausgeliehenen Nachbarn.
    if (!open.length) praiseThen(() => done(step.verses.filter(v => pool.includes(v)).map(verse => ({verse, ok: !missed.has(verse), grade: missed.has(verse) ? 2 : 3})), {right: missed.size ? 0 : 1}));
  };
  const column = (side, name) => make('div', {class: 'options', role: 'group', 'aria-label': name}, make('h2', {}, name),
    ...shuffle(pool).map((verse, i) => {
      const button = choice(side * pool.length + i, s, halves.get(verse)[side], event => choose(side, event.currentTarget));
      button.setAttribute('aria-pressed', 'false');
      button.dataset.text = halves.get(verse)[side];
      return button;
    }));
  showStep('Tippe einen Anfang an, dann das passende Ende', make('p', {class: 'note'}, s.name), make('div', {class: 'columns'}, column(0, 'Anfang'), column(1, 'Ende')));
}

// 8. AUFSAGEN: aus dem Kopf, mit Tipps und auf Wunsch mit eigener Aufnahme
export function tipText(content, tip) {
  const words = content.split(' ');
  if (tip === 1) return words[0] + (words.length > 1 ? ' …' : '');
  // Von jedem Wort nur den Anfang zeigen: "Qul aʿūdhu" wird zu "Q＿ a＿"
  return words.map(word => (/^\P{L}*\p{L}\p{M}*/u.exec(word) || [''])[0] + '＿').join(' ');
}
const pieceLength = 10; // Lange Verse werden Stück für Stück aufgedeckt.
function recite(step, done) {
  const s = suraOf(step);
  const {verse} = step;
  const content = verseText(s, verse);
  const words = content.split(' ');
  const pieces = words.length > pieceLength + 3 ? Math.ceil(words.length / pieceLength) : 1;
  let tip = 0;
  let open = 0; // so viele Stücke sind aufgedeckt
  let recording = null;
  const rate = grade => {
    stop();
    dropRecording();
    done([{verse, free: true, ok: grade === 3 && !tip, grade: grade === 3 && tip ? 2 : grade}], {again: grade === 1, right: grade === 3 && !tip ? 1 : 0});
  };
  const show = () => {
    const ready = open === pieces;
    const visible = ready ? content : open ? words.slice(0, open * pieceLength).join(' ') + ' …' : tip ? tipText(content, tip) : '· · ·';
    const box = make('div', {class: 'question'}, make('h2', {}, s.name + ', Vers ' + verse));
    if (verse > 1) box.append(make('p', {class: 'note', ...verseLang(s)}, make('span', {lang: 'de', dir: 'ltr'}, 'Davor: '), endOf(verseText(s, verse - 1), 8)));
    box.append(inLanguage(s, visible, 'verse recite'));
    if (ready && prefs.meaning === 'an' && meaningOf(s, verse)) box.append(make('p', {class: 'meaning', lang: language, translate: false}, meaningOf(s, verse)));
    const buttons = make('div', {class: 'stack'});
    if (!ready) {
      buttons.append(action(pieces > 1 ? (open ? 'Weiter aufdecken' : 'Anfang aufdecken') : 'Aufdecken', reveal, {key: 'space'}));
      const small = make('div', {class: 'pairOfButtons'});
      if (tip < 2 && !open) small.append(action(tip ? 'Noch ein Tipp' : 'Tipp', () => { tip++; show(); }, {kind: 'secondary', key: 't'}));
      if (canRecord() && !open) small.append(recordButton());
      if (small.children.length) buttons.append(small);
      if (tip) buttons.append(make('p', {class: 'note'}, 'Mit Tipp zählt der Vers noch als unsicher.'));
    } else {
      buttons.append(make('div', {class: 'rating', role: 'group', 'aria-label': 'Wie gut ging es?'},
        ...[[1, 'Noch nicht', 'bad'], [2, 'Mit Mühe', 'mid'], [3, 'Sicher', 'good']].map(([grade, label, kind], i) =>
          make('button', {class: 'rate ' + kind, onclick: () => rate(grade), data: {choice: choiceKeys[i]}}, label))));
      if (recording) buttons.append(make('audio', {controls: true, src: recording, 'aria-label': 'Deine Aufnahme'}));
      buttons.append(...listenButton(s, verse, recording ? 'Rezitator zum Vergleich' : 'Mit der Aufnahme vergleichen'));
    }
    showStep(ready ? 'Wie gut ging es?' : 'Sag den Vers laut auf', box, buttons);
  };
  const reveal = async () => {
    if (isRecording()) recording = await stopRecording();
    open = Math.min(pieces, open + 1);
    show();
  };
  const recordButton = () => {
    const button = action(isRecording() ? 'Aufnahme läuft …' : 'Aufnehmen', async () => {
      if (isRecording()) return;
      try { await startRecording(); } catch { return tell('Das Mikrofon ist nicht freigegeben. Du kannst auch ohne Aufnahme üben.', 'bad'); }
      button.classList.add('recording');
      button.lastChild.textContent = 'Aufnahme läuft …';
    }, {kind: 'secondary' + (isRecording() ? ' recording' : ''), key: 'm', drawing: 'mikrofon'});
    return button;
  };
  show();
}

// 9. GANZE SURE: Vers für Vers bis zum Ende. Aufhören geht jederzeit.
//    PRÜFUNG ('weiter'): genauso, aber nur ein paar Verse ab einer zufälligen Stelle.
function whole(step, done) {
  const s = suraOf(step);
  const {verses} = step;
  const exam = step.type === 'weiter';
  const missed = new Set();
  let open = 0;
  const list = make('ol', {class: 'whole', start: verses[0], ...verseLang(s)});
  const finish = () => done(verses.slice(0, open).map(verse => ({verse, free: true, ok: !missed.has(verse), grade: missed.has(verse) ? 1 : 3})),
    {complete: !exam && open === verses.length && verses[0] === 1 && verses.length === s.verses.length, right: missed.size ? 0 : 1});
  const more = action('', () => {
    if (open === verses.length) return finish();
    const verse = verses[open++];
    list.append(make('li', {}, make('button', {'aria-pressed': 'false', onclick: event => {
      const stuck = !missed.has(verse);
      if (stuck) missed.add(verse); else missed.delete(verse);
      event.currentTarget.setAttribute('aria-pressed', String(stuck));
    }}, verseText(s, verse))));
    label();
    more.scrollIntoView({block: 'nearest'});
  }, {key: 'space'});
  const end = action('Hier aufhören', finish, {kind: 'secondary'});
  const count = make('p', {class: 'note'});
  const label = () => {
    more.textContent = open === verses.length ? 'Fertig' : 'Vers ' + verses[open] + ' aufdecken';
    end.hidden = exam || !open || open === verses.length;
    count.textContent = open + ' von ' + verses.length + ' aufgedeckt';
  };
  label();
  showStep(exam ? 'Sag ab hier weiter auf' : 'Sag den nächsten Vers auf und deck ihn dann auf', make('p', {class: 'note'}, 'Gestockt? Dann tippe den aufgedeckten Vers an.'),
    make('div', {class: 'question'}, make('h2', {}, exam ? s.name + ', Vers ' + step.verse : s.name + (verses[0] > 1 ? ' ab Vers ' + verses[0] : '')),
      exam && text(s, step.verse, 'verse prompt'), list, count), make('div', {class: 'stack'}, more, end));
}

export const tasks = {
  kennen: meet, bedeutung: quiz, luecken: quiz, naechster: quiz, hoeren: quiz, nummer: quiz, bauen: build,
  buch: fillPage, reihenfolge: sort, paare: pairs, aufsagen: recite, ganze: whole, weiter: whole,
};
