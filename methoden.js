// LERNMETHODEN: Hier stehen alle Übungen. Jede übt denselben Abschnitt auf andere Art.
'use strict';

// 1. LISTE: free = aus dem Kopf aufsagen. Nur damit erreichst du die höchsten Stufen.
const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
const methods = [
  {id: 'reihenfolge', name: 'Reihenfolge', info: 'Karten der Reihe nach antippen', task: 'Tippe die Verse in der richtigen Reihenfolge an.',
    icon: icon('<path d="M4 6h10M4 12h10M4 18h10M19 5v14m-3-3 3 3 3-3"/>')},
  {id: 'naechster', name: 'Nächster Vers', info: 'Wie geht es weiter?', task: 'Welcher Vers folgt?',
    icon: icon('<path d="M4 7h7M4 12h5M4 17h7M13 12h8m-3-3 3 3-3 3"/>')},
  {id: 'luecken', name: 'Lücken', info: 'Das fehlende Wort finden', task: 'Welches Wort fehlt?',
    icon: icon('<path d="M3 8h18M3 16h4M17 16h4"/><rect x="9" y="13" width="6" height="6" rx="1.5" stroke-dasharray="2 2"/>')},
  {id: 'paare', name: 'Paare', info: 'Versanfang und Versende verbinden', task: 'Tippe einen Anfang an, dann das passende Ende.',
    icon: icon('<rect x="3" y="5" width="7" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/><path d="M10 12h4"/>')},
  {id: 'hoeren', name: 'Hören', info: 'Welcher Vers ist das?', task: 'Hör zu und erkenne den Vers. Dafür brauchst du Internet.',
    icon: icon('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>')},
  {id: 'aufsagen', name: 'Aufsagen', info: 'Frei aus dem Kopf', task: 'Sag den Vers laut auf. Deck ihn dann auf und sei ehrlich zu dir.', free: true,
    icon: icon('<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>')},
];
const methodById = id => methods.find(m => m.id === id);

// 2. KLEINE HELFER
// Baut ein HTML-Element: make('button', {class: 'card', onclick: …}, 'Text')
function make(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (key === 'class') node.className = value;
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
// Für Vergleiche: "An-Nās" wird zu "annas", ohne Sonderzeichen und Großbuchstaben.
function plain(text) {
  return text.normalize('NFD').toLowerCase().replace(/sch/g, 'sh').replace(/[^a-z0-9]/g, '');
}
const verseText = verse => sura.verses[verse - 1];
// Lange Verse kürzen: Anfang oder Ende mit höchstens so vielen Wörtern.
function startOf(text, count) {
  const words = text.split(' ');
  return words.length > count ? words.slice(0, count).join(' ') + ' …' : text;
}
function endOf(text, count) {
  const words = text.split(' ');
  return words.length > count ? '… ' + words.slice(-count).join(' ') : text;
}
// Verse in der Nähe, die nächsten zuerst. Bei kurzen Suren helfen die Nachbarsuren aus.
function nearbyTexts(verse) {
  const own = sura.verses.map((text, i) => ({text, distance: Math.abs(i + 1 - verse)}))
    .filter(v => v.distance > 0).sort((a, b) => a.distance - b.distance).map(v => v.text);
  const others = [suras[sura.number], suras[sura.number - 2]].filter(Boolean).flatMap(s => s.verses.slice(0, 6));
  return own.length >= 8 ? own : [...own, ...others];
}
// Nimmt drei falsche Antworten, die sich alle voneinander und von der richtigen unterscheiden.
function optionsFor(answer, candidates) {
  const used = new Set([plain(answer)]);
  const wrong = [];
  for (const text of candidates) {
    if (wrong.length === 6) break;
    if (!used.has(plain(text))) { used.add(plain(text)); wrong.push(text); }
  }
  return shuffle([answer, ...shuffle(wrong).slice(0, 3)]);
}

// 3. FRAGEN für die drei Quiz-Methoden: {verse, lead, text, options, answer}
const questions = {
  naechster(verse) {
    const answer = startOf(verseText(verse), 8);
    const before = verse > 1 ? verseText(verse - 1) : '';
    // Steht der Vers davor mehrmals in der Sure (wie der Refrain in Sure 55), dann noch einen Vers mehr zeigen.
    const repeated = verse > 2 && sura.verses.filter(text => text === before).length > 1;
    const near = nearbyTexts(verse).filter(text => text !== before).map(text => startOf(text, 8));
    return {
      verse, answer, options: optionsFor(answer, near),
      lead: before ? 'Was kommt nach Vers ' + (verse - 1) + '?' : 'Womit beginnt die Sure?',
      text: (repeated ? endOf(verseText(verse - 2), 10) + ' · ' : '') + endOf(before, 14),
    };
  },
  luecken(verse) {
    const words = verseText(verse).split(' ');
    // Am liebsten ein längeres Wort, denn "wa" oder "mā" zu erraten bringt wenig.
    const long = words.map((_, i) => i).filter(i => plain(words[i]).length > 3);
    const gap = shuffle(long.length ? long : words.map((_, i) => i))[0];
    const answer = words[gap];
    const pool = nearbyTexts(verse).slice(0, 12).concat(verseText(verse)).flatMap(text => text.split(' '))
      .filter(word => plain(word).length > 2)
      .sort((a, b) => Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length))
      // Großbuchstaben würden den Versanfang verraten, darum alle gleich schreiben.
      .map(word => sameCase(word, answer));
    const from = Math.max(0, gap - 7);
    const to = Math.min(words.length, gap + 8);
    const shown = words.slice(from, to).map((word, i) => i + from === gap ? '＿＿＿' : word).join(' ');
    return {verse, answer, options: optionsFor(answer, pool), lead: 'Vers ' + verse, text: (from ? '… ' : '') + shown + (to < words.length ? ' …' : '')};
  },
  hoeren(verse) {
    const answer = startOf(verseText(verse), 8);
    return {verse, answer, options: optionsFor(answer, nearbyTexts(verse).map(text => startOf(text, 8))), lead: 'Welchen Vers hörst du?', text: '', sound: true};
  },
};
function sameCase(word, model) {
  const at = word.search(/\p{L}/u);
  const big = /^\P{L}*\p{Lu}/u.test(model);
  return at < 0 ? word : word.slice(0, at) + (big ? word[at].toUpperCase() : word[at].toLowerCase()) + word.slice(at + 1);
}

// 4. RUNDE: Läuft gerade eine Übung? queue = Verse, die noch drankommen.
//    Was du nicht wusstest, kommt am Ende noch einmal, bis alles sitzt.
let quiz = null; // {method, verses, queue, missed, question, tip, open}
let quizTimer;
function clearQuiz() { clearTimeout(quizTimer); quiz = null; }
// Soll der Text des laufenden Verses im Player verborgen bleiben?
function textHidden() { return Boolean(quiz && !quiz.finished && quiz.method.id === 'aufsagen' && !quiz.open); }

function startQuiz(method) {
  clearQuiz();
  const verses = sectionVerses();
  quiz = {method, verses, queue: method.free ? [...verses] : shuffle(verses), missed: new Set(), tip: 0, open: false};
  if (method.id === 'paare') startPairs();
  else if (method.free) showRecite();
  else nextQuestion();
}
function nextVerseInQuiz() {
  quiz.queue.shift();
  quiz.tip = 0;
  quiz.open = false;
  if (!quiz.queue.length) finishQuiz();
  else if (quiz.method.free) showRecite();
  else nextQuestion();
}
function finishQuiz() {
  quiz.finished = true;
  element('exercise').replaceChildren();
  finishRound(quiz.method, quiz.verses, [...quiz.missed]);
}
function tell(text) { element('feedback').textContent = text; }
function showCount() {
  const left = new Set(quiz.queue).size;
  element('count').textContent = quiz.verses.length - left + ' von ' + quiz.verses.length;
}

// 5. QUIZ: Frage zeigen, Antwort prüfen
function nextQuestion() {
  const question = quiz.question = questions[quiz.method.id](quiz.queue[0]);
  showCount();
  tell('');
  const list = make('div', {class: 'options'});
  for (const option of question.options) {
    list.append(make('button', {class: 'card plain', onclick: event => answer(option, event.currentTarget)}, option));
  }
  const lead = make('h3', {tabIndex: -1}, question.lead);
  const box = make('div', {class: 'question'}, lead);
  if (question.text) box.append(make('p', {}, question.text));
  if (question.sound) {
    const hear = () => play([question.verse], {once: true, secret: true});
    box.append(make('button', {class: 'action', onclick: hear}, '▶ Vers hören'));
    if (quiz.heard) hear(); // Ab der zweiten Frage startet der Ton von selbst.
    quiz.heard = true;
  }
  element('exercise').replaceChildren(box, list);
  lead.focus({preventScroll: true});
}
function answer(option, button) {
  const {question} = quiz;
  const right = option === question.answer;
  for (const other of button.parentNode.children) {
    other.disabled = true;
    if (other.textContent === question.answer) other.classList.add('right');
  }
  if (question.sound) stop();
  if (right) {
    tell(shuffle(['Richtig!', 'Genau!', 'Stimmt!'])[0]);
    const mine = quiz;
    quizTimer = setTimeout(() => { if (quiz === mine) nextVerseInQuiz(); }, 900);
    return;
  }
  button.classList.add('wrong');
  quiz.missed.add(question.verse);
  quiz.queue.push(question.verse);
  tell('Noch nicht. Die richtige Antwort hat ein ✓. Die Frage kommt gleich noch einmal.');
  const next = make('button', {class: 'action', onclick: nextVerseInQuiz}, 'Weiter');
  element('exercise').append(next);
  next.focus({preventScroll: true});
  next.scrollIntoView({block: 'nearest'});
}

// 6. PAARE: Anfang und Ende gehören zusammen, wenn sie denselben Vers ergeben.
function startPairs() {
  const splits = verse => verseText(verse).includes(' ');
  const pool = quiz.verses.filter(splits);
  // Zu wenige Verse? Dann helfen die Nachbarverse aus.
  const near = sura.verses.map((_, i) => i + 1).filter(v => splits(v) && !pool.includes(v))
    .sort((a, b) => Math.abs(a - quiz.verses[0]) - Math.abs(b - quiz.verses[0]));
  while (pool.length < 3 && near.length) pool.push(near.shift());
  quiz.verses = pool;
  quiz.queue = [...pool];
  const half = verse => {
    const words = verseText(verse).split(' ');
    const middle = Math.ceil(words.length / 2);
    return [startOf(words.slice(0, middle).join(' ') + ' …', 6), endOf('… ' + words.slice(middle).join(' '), 6)];
  };
  const halves = new Map(pool.map(verse => [verse, half(verse)]));
  const chosen = [null, null]; // [Anfang, Ende]
  const choose = (side, button) => {
    if (chosen[side]) chosen[side].setAttribute('aria-pressed', 'false');
    chosen[side] = chosen[side] === button ? null : button;
    if (chosen[side]) button.setAttribute('aria-pressed', 'true');
    if (!chosen[0] || !chosen[1]) return tell('');
    const [first, last] = chosen.map(b => b.dataset.text);
    const match = quiz.queue.find(v => halves.get(v)[0] === first && halves.get(v)[1] === last);
    if (match) {
      for (const b of chosen) {
        b.disabled = true;
        b.classList.add('right');
        b.prepend(make('b', {}, String(match)));
      }
      quiz.queue = quiz.queue.filter(v => v !== match);
      tell('Vers ' + match + ' ist komplett.');
    } else {
      quiz.missed.add(quiz.queue.find(v => halves.get(v)[0] === first));
      tell('Das passt nicht zusammen. Lies beide Teile laut und versuch es noch einmal.');
    }
    for (const b of chosen) b.setAttribute('aria-pressed', 'false');
    chosen[0] = chosen[1] = null;
    showCount();
    if (!quiz.queue.length) finishQuiz();
  };
  const column = (side, title) => make('div', {class: 'options', role: 'group', 'aria-label': title}, make('h3', {}, title),
    ...shuffle(pool).map(verse => {
      const text = halves.get(verse)[side];
      const button = make('button', {class: 'card plain', 'aria-pressed': 'false', onclick: event => choose(side, event.currentTarget)}, make('span', {}, text));
      button.dataset.text = text;
      return button;
    }));
  element('exercise').replaceChildren(column(0, 'Anfang'), column(1, 'Ende'));
  tell('');
  showCount();
}

// 7. AUFSAGEN: Tipps geben immer ein bisschen mehr preis.
function tipText(text, tip) {
  const words = text.split(' ');
  if (tip === 1) return words[0] + (words.length > 1 ? ' …' : '');
  // Von jedem Wort nur den Anfang zeigen: "Qul aʿūdhu" wird zu "Q__ a__"
  return words.map(word => word.slice(0, word.search(/\p{L}/u) + 1) + '＿').join(' ');
}
function showRecite() {
  const verse = quiz.queue[0];
  const text = verseText(verse);
  showCount();
  const title = make('h3', {tabIndex: -1}, 'Vers ' + verse);
  const box = make('div', {class: 'question'}, title);
  if (verse > 1) box.append(make('p', {class: 'note'}, 'Davor: ' + endOf(verseText(verse - 1), 8)));
  box.append(make('p', {class: 'recite'}, quiz.open ? text : quiz.tip ? tipText(text, quiz.tip) : '· · ·'));
  const buttons = make('div');
  if (quiz.open) {
    buttons.append(
      make('button', {class: 'action', onclick: () => rate(true)}, 'Gekonnt'),
      make('button', {class: 'action secondary', onclick: () => rate(false)}, 'Noch nicht'),
      make('button', {class: 'action secondary', onclick: () => play([verse], {once: true})}, '▶ Vergleichen'));
  } else {
    buttons.append(make('button', {class: 'action', onclick: () => { quiz.open = true; showRecite(); if (playing) showPlayer(); }}, 'Aufdecken'));
    if (quiz.tip < 2) buttons.append(make('button', {class: 'action secondary', onclick: () => { quiz.tip++; quiz.missed.add(verse); showRecite(); }}, quiz.tip ? 'Noch ein Tipp' : 'Tipp'));
  }
  element('exercise').replaceChildren(box, buttons);
  tell(quiz.tip && !quiz.open ? 'Mit Tipp zählt der Vers noch als unsicher.' : '');
  title.focus({preventScroll: true});
}
function rate(known) {
  stop();
  if (!known) { quiz.missed.add(quiz.queue[0]); quiz.queue.push(quiz.queue[0]); }
  nextVerseInQuiz();
}
