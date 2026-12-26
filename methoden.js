// LERNMETHODEN: Hier stehen alle Übungen. Jede übt denselben Abschnitt auf andere Art.
'use strict';

// 1. LISTE, von leicht nach schwer.
//    free = aus dem Kopf aufsagen. Nur damit erreichst du die höchsten Stufen.
const stages = [
  {name: 'Erkennen', info: 'Leicht. Gut für neue Verse.', color: 'c2'},
  {name: 'Erinnern', info: 'Mittel. Du überlegst, bevor du tippst.', color: 'c3'},
  {name: 'Können', info: 'Schwer. Alles aus dem Kopf.', color: 'c1'},
];
const methods = [
  {id: 'reihenfolge', stage: 0, name: 'Reihenfolge', info: 'Verskarten der Reihe nach antippen', task: 'Welcher Vers kommt jetzt?', run: startSort},
  {id: 'paare', stage: 0, name: 'Paare', info: 'Versanfang und Versende verbinden', task: 'Tippe einen Anfang an, dann das passende Ende.', run: startPairs},
  {id: 'hoeren', stage: 0, name: 'Hören', info: 'Einen Vers am Klang erkennen, braucht Internet', task: 'Welchen Vers hörst du?', run: startQuestions},
  {id: 'naechster', stage: 1, name: 'Nächster Vers', info: 'Wissen, wie es weitergeht', task: 'Welcher Vers folgt?', run: startQuestions},
  {id: 'luecken', stage: 1, name: 'Lücken', info: 'Das fehlende Wort finden', task: 'Welches Wort fehlt?', run: startQuestions},
  {id: 'bauen', stage: 1, name: 'Vers bauen', info: 'Wörter in die richtige Reihenfolge bringen', task: 'Tippe die Wörter der Reihe nach an.', run: startBuild},
  {id: 'aufsagen', stage: 2, name: 'Aufsagen', info: 'Vers für Vers frei aufsagen, mit Tipps', task: 'Sag den Vers laut auf und deck ihn dann auf.', free: true, run: startRecite},
  {id: 'ganze', stage: 2, name: 'Ganze Sure', info: 'Alles am Stück aufsagen', task: 'Sag den nächsten Vers auf und deck ihn auf. Gestockt? Dann tippe den Vers an.', free: true, run: startWhole},
];
const methodById = id => methods.find(m => m.id === id);
const colorOf = method => stages[method.stage].color;

// 2. TEXTE UND FALSCHE ANTWORTEN
const textOf = (s, verse) => s.verses[verse - 1];
// Verse in der Nähe, die nächsten zuerst. Bei kurzen Suren helfen die Nachbarsuren aus.
function nearbyTexts(s, verse) {
  const own = s.verses.map((text, i) => ({text, distance: Math.abs(i + 1 - verse)}))
    .filter(v => v.distance > 0).sort((a, b) => a.distance - b.distance).map(v => v.text);
  const others = [suras[s.number], suras[s.number - 2]].filter(Boolean).flatMap(other => other.verses.slice(0, 6));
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
  naechster(s, verse) {
    const answer = startOf(textOf(s, verse), 8);
    const before = verse > 1 ? textOf(s, verse - 1) : '';
    // Steht der Vers davor mehrmals in der Sure (wie der Refrain in Sure 55), dann noch einen Vers mehr zeigen.
    const repeated = verse > 2 && s.verses.filter(text => text === before).length > 1;
    const near = nearbyTexts(s, verse).filter(text => text !== before).map(text => startOf(text, 8));
    return {
      verse, answer, options: optionsFor(answer, near),
      lead: before ? 'Was kommt nach Vers ' + (verse - 1) + '?' : 'Womit beginnt die Sure?',
      text: (repeated ? endOf(textOf(s, verse - 2), 10) + ' · ' : '') + endOf(before, 14),
    };
  },
  luecken(s, verse) {
    const words = textOf(s, verse).split(' ');
    // Am liebsten ein längeres Wort, denn "wa" oder "mā" zu erraten bringt wenig.
    const long = words.map((_, i) => i).filter(i => plain(words[i]).length > 3);
    const gap = shuffle(long.length ? long : words.map((_, i) => i))[0];
    const answer = words[gap];
    const pool = nearbyTexts(s, verse).slice(0, 12).concat(textOf(s, verse)).flatMap(text => text.split(' '))
      .filter(word => plain(word).length > 2)
      .sort((a, b) => Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length))
      // Großbuchstaben würden den Versanfang verraten, darum alle gleich schreiben.
      .map(word => sameCase(word, answer));
    const from = Math.max(0, gap - 7);
    const to = Math.min(words.length, gap + 8);
    const shown = words.slice(from, to).map((word, i) => i + from === gap ? '＿＿＿' : word).join(' ');
    return {verse, answer, options: optionsFor(answer, pool), lead: 'Vers ' + verse, text: (from ? '… ' : '') + shown + (to < words.length ? ' …' : '')};
  },
  hoeren(s, verse) {
    const answer = startOf(textOf(s, verse), 8);
    return {verse, answer, options: optionsFor(answer, nearbyTexts(s, verse).map(text => startOf(text, 8))), lead: 'Hör genau hin', text: '', sound: true};
  },
};
function sameCase(word, model) {
  const at = word.search(/\p{L}/u);
  const big = /^\P{L}*\p{Lu}/u.test(model);
  return at < 0 ? word : word.slice(0, at) + (big ? word[at].toUpperCase() : word[at].toLowerCase()) + word.slice(at + 1);
}

// 4. RUNDE: Die Übung, die gerade läuft. queue = Verse, die noch drankommen.
//    Was du nicht wusstest, kommt am Ende noch einmal, bis alles sitzt.
let round = null; // {sura, block, method, verses, queue, missed …}; null = keine Übung offen
let nextTimer;
function closeRound() { clearTimeout(nextTimer); round = null; tell(''); }
function openRound(s, block, method) {
  closeRound();
  const verses = blockVerses(block, s);
  round = {sura: s, block, method, verses, queue: [...verses], missed: new Set()};
  element('exerciseTask').textContent = method.task;
  method.run();
}
function showCount(done = round.verses.length - new Set(round.queue).size) {
  element('done').max = round.verses.length;
  element('done').value = done;
  element('count').textContent = done + '/' + round.verses.length;
}
// Zeigt einen neuen Schritt der Übung und setzt den Vorlese-Fokus auf die Frage.
function showStep(...nodes) {
  element('exercise').replaceChildren(...nodes);
  const heading = element('exercise').querySelector('h2');
  if (heading) { heading.tabIndex = -1; heading.focus({preventScroll: true}); }
  window.scrollTo(0, 0);
}
// Meldung am unteren Rand. kind: 'good', 'bad' oder leer. next = Knopf „Weiter“ mit dieser Aktion.
function tell(text, kind = '', next = null) {
  const sheet = element('sheet');
  sheet.className = kind;
  sheet.hidden = !text;
  element('sheetText').textContent = text;
  element('sheetNext').hidden = !next;
  element('sheetNext').onclick = next;
  if (next) element('sheetNext').focus({preventScroll: true});
}
const praise = () => shuffle(['Richtig!', 'Genau!', 'Stimmt!', 'Sehr gut!'])[0];
// Lob kurz zeigen, dann geht es von selbst weiter.
function praiseThen(action) {
  tell(praise(), 'good');
  const mine = round;
  nextTimer = setTimeout(() => { if (round === mine) action(); }, 900);
}
function finish() {
  tell('');
  round.finished = true;
  showCount(round.verses.length);
  showResult(round, recordRound(round.sura, round.method, round.verses, [...round.missed], round.method.id === 'ganze' ? undefined : round.block));
}

// 5. REIHENFOLGE: Karten antippen. Eine angefangene Runde bleibt gespeichert.
function newCards(size) {
  const order = shuffle(Array.from({length: size}, (_, i) => i));
  if (order.every((value, i) => value === i)) order.reverse();
  return order;
}
function startSort() {
  const {sura: s, block, verses} = round;
  // Einen einzelnen Vers kann man nicht sortieren. Dann sortierst du seine Wörter.
  if (verses.length === 1) { element('exerciseTask').textContent = methodById('bauen').task; return startBuild(); }
  const saved = readRound(s);
  const resume = saved && saved.block === block && saved.solved > 0 && saved.solved < verses.length;
  round.cards = resume ? saved : {block, order: newCards(verses.length), solved: 0, missed: [], done: saved ? saved.done : []};
  round.missed = new Set(round.cards.missed.map(i => verses[i]));
  showStep(make('div', {class: 'options', id: 'cards'}));
  showCards();
}
function showCards() {
  const {sura: s, verses, cards} = round;
  showCount(cards.solved);
  element('cards').replaceChildren(...cards.order.map((value, i) => {
    const solved = value < cards.solved;
    return make('button', {class: 'card', disabled: solved, onclick: () => pickCard(i)},
      make('b', {}, solved ? String(verses[value]) : String.fromCharCode(65 + i)), make('span', {}, textOf(s, verses[value])));
  }));
}
function saveCards() {
  const {cards, verses} = round;
  cards.missed = [...round.missed].map(verse => verses.indexOf(verse));
  writeStore(storageKey(round.sura), cards);
}
function pickCard(position) {
  const {sura: s, verses, cards} = round;
  const expected = cards.solved;
  const text = textOf(s, verses[expected]);
  if (textOf(s, verses[cards.order[position]]) !== text) {
    const again = round.missed.has(verses[expected]);
    round.missed.add(verses[expected]);
    saveCards();
    return tell('Gesucht ist Vers ' + verses[expected] + '. ' + (again ? 'Er beginnt mit „' + text.split(' ')[0] + '“.' : 'Versuch eine andere Karte.'), 'bad');
  }
  // Manche Verse haben den gleichen Wortlaut (z. B. 109:3 und 109:5). Dann zählt jede der gleichen Karten.
  const other = cards.order.indexOf(expected);
  [cards.order[position], cards.order[other]] = [cards.order[other], cards.order[position]];
  cards.solved++;
  const finished = cards.solved === verses.length;
  if (finished && !cards.done.includes(round.block)) cards.done.push(round.block);
  saveCards();
  showCards();
  if (listen.aloud) play(s, [verses[expected]], {once: true});
  if (finished) praiseThen(finish);
  else tell(praise(), 'good');
}

// 6. QUIZ: Nächster Vers, Lücken, Hören
function startQuestions() {
  round.queue = shuffle(round.verses);
  nextQuestion();
}
function nextQuestion() {
  if (!round.queue.length) return finish();
  const question = round.question = questions[round.method.id](round.sura, round.queue[0]);
  showCount();
  tell('');
  const box = make('div', {class: 'question'}, make('h2', {}, question.lead));
  if (question.text) box.append(make('p', {}, question.text));
  if (question.sound) {
    const hear = () => play(round.sura, [question.verse], {once: true, secret: true});
    box.append(make('button', {class: 'action', onclick: hear}, '▶ Vers abspielen'), make('p', {class: 'note', id: 'hearState', role: 'status'}));
  }
  showStep(box, make('div', {class: 'options'}, ...question.options.map(option =>
    make('button', {class: 'card plain', onclick: event => answer(option, event.currentTarget)}, option))));
  // Ab der zweiten Frage startet der Ton von selbst. Beim ersten Mal will das iPhone angetippt werden.
  if (question.sound && round.heard) play(round.sura, [question.verse], {once: true, secret: true});
  round.heard = true;
}
function answer(option, button) {
  const {question} = round;
  for (const other of button.parentNode.children) {
    other.disabled = true;
    if (other.textContent === question.answer) other.classList.add('right');
  }
  if (question.sound) stop();
  round.queue.shift();
  if (option === question.answer) { showCount(); return praiseThen(nextQuestion); }
  button.classList.add('wrong');
  round.missed.add(question.verse);
  round.queue.push(question.verse);
  tell('Noch nicht. Die richtige Antwort hat ein ✓. Die Frage kommt am Ende noch einmal.', 'bad', nextQuestion);
}

// 7. PAARE: Anfang und Ende gehören zusammen, wenn sie denselben Vers ergeben.
function startPairs() {
  const {sura: s, verses} = round;
  const splits = verse => textOf(s, verse).includes(' ');
  const pool = verses.filter(splits);
  // Zu wenige Verse? Dann helfen die Nachbarverse aus.
  const near = s.verses.map((_, i) => i + 1).filter(v => splits(v) && !pool.includes(v))
    .sort((a, b) => Math.abs(a - verses[0]) - Math.abs(b - verses[0]));
  while (pool.length < 3 && near.length) pool.push(near.shift());
  round.verses = pool;
  round.queue = [...pool];
  const halves = new Map(pool.map(verse => {
    const words = textOf(s, verse).split(' ');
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
    const match = round.queue.find(v => halves.get(v)[0] === first && halves.get(v)[1] === last);
    if (match) {
      for (const b of chosen) {
        b.disabled = true;
        b.classList.add('right');
        b.prepend(make('b', {}, String(match)));
      }
      round.queue = round.queue.filter(v => v !== match);
      tell('Vers ' + match + ' ist komplett.', 'good');
    } else {
      round.missed.add(round.queue.find(v => halves.get(v)[0] === first));
      tell('Das passt nicht zusammen. Lies beide Teile laut und versuch es noch einmal.', 'bad');
    }
    for (const b of chosen) b.setAttribute('aria-pressed', 'false');
    chosen[0] = chosen[1] = null;
    showCount();
    if (!round.queue.length) praiseThen(finish);
  };
  const column = (side, name) => make('div', {class: 'options', role: 'group', 'aria-label': name}, make('h3', {}, name),
    ...shuffle(pool).map(verse => {
      const text = halves.get(verse)[side];
      const button = make('button', {class: 'card plain', 'aria-pressed': 'false', onclick: event => choose(side, event.currentTarget)}, make('span', {}, text));
      button.dataset.text = text;
      return button;
    }));
  showStep(column(0, 'Anfang'), column(1, 'Ende'));
  showCount();
}

// 8. VERS BAUEN: Die Wörter liegen durcheinander. Lange Verse werden auf acht Wörter gekürzt.
const small = word => sameCase(word, 'a');
function startBuild() {
  if (!round.queue.length) return finish();
  const {sura: s} = round;
  const verse = round.queue[0];
  const words = textOf(s, verse).split(' ');
  const from = Math.floor(Math.random() * (Math.max(0, words.length - 8) + 1));
  const wanted = words.slice(from, from + 8);
  // Bei kurzen Versen kommen zwei fremde Wörter dazu, sonst wäre es zu leicht.
  const own = new Set(words.map(plain));
  const extra = [];
  for (const word of shuffle(nearbyTexts(s, verse).slice(0, 8).flatMap(text => text.split(' ')))) {
    if (wanted.length > 3 || extra.length === 2) break;
    if (!own.has(plain(word))) { own.add(plain(word)); extra.push(word); }
  }
  let next = 0;
  let slips = 0;
  const before = from ? '… ' + words.slice(Math.max(0, from - 4), from).join(' ') + ' ' : '';
  const after = from + 8 < words.length ? ' …' : '';
  const line = make('p', {class: 'built', 'aria-live': 'polite'});
  const showLine = () => { line.textContent = before + wanted.slice(0, next).join(' ') + (next < wanted.length ? ' ＿' : '') + after; };
  const tap = button => {
    if (button.textContent !== small(wanted[next])) {
      slips++;
      round.missed.add(verse);
      return tell(slips > 1 ? 'Das nächste Wort ist „' + small(wanted[next]) + '“.' : 'Das Wort kommt noch nicht.', 'bad');
    }
    button.disabled = true;
    next++;
    showLine();
    if (next < wanted.length) return tell('');
    for (const rest of button.parentNode.children) rest.disabled = true;
    round.queue.shift();
    if (slips > 1) round.queue.push(verse); // Bei mehreren Patzern kommt der Vers noch einmal.
    showCount();
    praiseThen(startBuild);
  };
  showCount();
  tell('');
  showLine();
  showStep(make('div', {class: 'question'}, make('h2', {}, 'Vers ' + verse), line),
    make('div', {class: 'words'}, ...shuffle([...wanted, ...extra]).map(word => make('button', {class: 'word', onclick: event => tap(event.currentTarget)}, small(word)))));
}

// 9. AUFSAGEN: Tipps geben immer ein bisschen mehr preis.
function tipText(text, tip) {
  const words = text.split(' ');
  if (tip === 1) return words[0] + (words.length > 1 ? ' …' : '');
  // Von jedem Wort nur den Anfang zeigen: "Qul aʿūdhu" wird zu "Q＿ a＿"
  return words.map(word => word.slice(0, word.search(/\p{L}/u) + 1) + '＿').join(' ');
}
function startRecite(tip = 0, open = false) {
  if (!round.queue.length) return finish();
  const {sura: s, queue} = round;
  const verse = queue[0];
  const text = textOf(s, verse);
  showCount();
  const box = make('div', {class: 'question'}, make('h2', {}, 'Vers ' + verse));
  if (verse > 1) box.append(make('p', {class: 'note'}, 'Davor: ' + endOf(textOf(s, verse - 1), 8)));
  box.append(make('p', {class: 'recite'}, open ? text : tip ? tipText(text, tip) : '· · ·'));
  const buttons = make('div', {class: 'stack'});
  const rate = known => {
    stop();
    queue.shift();
    if (!known) { round.missed.add(verse); queue.push(verse); }
    startRecite();
  };
  if (open) {
    buttons.append(
      make('button', {class: 'action', onclick: () => rate(true)}, 'Gekonnt'),
      make('button', {class: 'action secondary', onclick: () => rate(false)}, 'Noch nicht'),
      make('button', {class: 'action secondary', onclick: () => play(s, [verse], {once: true})}, '▶ Mit der Aufnahme vergleichen'),
      make('p', {class: 'note', id: 'hearState', role: 'status'}));
  } else {
    buttons.append(make('button', {class: 'action', onclick: () => startRecite(tip, true)}, 'Aufdecken'));
    if (tip < 2) buttons.append(make('button', {class: 'action secondary', onclick: () => { round.missed.add(verse); startRecite(tip + 1); }}, tip ? 'Noch ein Tipp' : 'Tipp'));
    if (tip) buttons.append(make('p', {class: 'note'}, 'Mit Tipp zählt der Vers noch als unsicher.'));
  }
  showStep(box, buttons);
}

// 10. GANZE SURE: Vom gewählten Abschnitt bis zum Ende. Aufhören geht jederzeit.
function startWhole() {
  const {sura: s, block} = round;
  const first = block * width + 1;
  round.verses = Array.from({length: s.verses.length - first + 1}, (_, i) => first + i);
  let open = 0;
  const list = make('ol', {class: 'whole', start: first});
  const more = make('button', {class: 'action'});
  const end = make('button', {class: 'action secondary', onclick: () => {
    round.verses = round.verses.slice(0, open);
    finish();
  }}, 'Hier aufhören');
  const label = () => {
    showCount(open);
    more.textContent = 'Vers ' + round.verses[open] + ' aufdecken';
    end.hidden = !open;
  };
  more.onclick = () => {
    const verse = round.verses[open++];
    const text = textOf(s, verse);
    list.append(make('li', {}, make('button', {'aria-pressed': 'false', onclick: event => {
      const stuck = !round.missed.has(verse);
      if (stuck) round.missed.add(verse); else round.missed.delete(verse);
      event.currentTarget.setAttribute('aria-pressed', String(stuck));
    }}, text)));
    if (open === round.verses.length) {
      showCount(open);
      more.textContent = 'Fertig';
      more.onclick = finish;
      end.hidden = true;
    } else label();
    more.scrollIntoView({block: 'nearest'});
  };
  showStep(make('div', {class: 'question'}, make('h2', {}, s.name + (first > 1 ? ' ab Vers ' + first : '')), list), make('div', {class: 'stack'}, more, end));
  label();
}
