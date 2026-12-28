// BUCH: Lückentext im Modus „Realistisch“. Zu sehen ist eine leere Buchseite, auf der nur die Zeichen am Ende der
// Verse stehen. Vers für Vers erscheint der Text, und du füllst die Lücken.
//
// Ein falsches Wort kommt nie auf die Seite: Sie zeigt immer nur den unveränderten Text des Quran.
import {arabicNames} from '../daten/seiten.js';
import {choiceKeys, clearStage, praise, showStep} from './buehne.js';
import {isBefore, juzOfPage, pageOf, pageParts, suras, versesOf} from './lernen.js';
import {arabicOf, loadStarts, loadTexts, startsOf} from './texte.js';
import {prefs, setPref} from './vorlieben.js';
import {bring, element, make, shuffle} from './werkzeug.js';

let book = null; // die aufgeschlagene Seite: {page, desk, panel, verses}

// 1. HELFER
const arabicNumber = n => String(n).replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit]);
// Für die Karten: nur das Wort, ohne Pausenzeichen. Sie hängen mit einem festen Leerzeichen am Wort.
const bare = word => word.split('\u00A0').find(part => /[\u0621-\u064A\u0671]/.test(part)) || word;
// Nur die Buchstaben ohne Vokalzeichen. Zwei Karten sollen sich nicht bloß in der Endung unterscheiden.
const letters = word => bare(word).normalize('NFD').replace(/\u0671/g, '\u0627').replace(/[^\u0621-\u064A]/g, '');
const arabicWords = (s, verse) => arabicOf(s, verse).split(' ');
// Die Umschrift in denselben Stücken: „Qul huwallāhu aḥad“ → Qul, huwa, llāhu, aḥad
function latinWords(s, verse) {
  const text = s.verses[verse - 1];
  const starts = startsOf(s, verse);
  return starts.map((start, i) => text.slice(start, starts[i + 1]));
}
const lower = text => text.replace(/^[ -]+/, '').replace(/\p{Lu}/u, letter => letter.toLowerCase());

// Alle Wörter einer Seite. Daraus kommen die falschen Antworten.
export const wordsOn = page => pageParts(page).flatMap(part => versesOf(part).flatMap(verse => {
  const latin = latinWords(part.sura, verse);
  return arabicWords(part.sura, verse).map((arabic, i) => ({arabic, latin: latin[i] || ''}));
}));
// Welche Wörter fehlen? Etwa jedes siebte, am liebsten längere. Kurze Wörter wie „wa mā“ zu erraten bringt wenig.
export function gapsFor(words) {
  const all = words.map((_, i) => i);
  const long = all.filter(i => letters(words[i]).length > 3);
  const wanted = Math.min(6, Math.ceil(words.length / 7));
  const pool = [...shuffle(long), ...shuffle(all.filter(i => !long.includes(i)))];
  return pool.slice(0, wanted).sort((a, b) => a - b);
}
// Drei falsche Wörter von derselben Seite, ähnlich lang wie das richtige
export function wordOptions(answer, pool) {
  const used = new Set([letters(answer.arabic)]);
  const wrong = [];
  const size = letters(answer.arabic).length;
  for (const word of [...pool].sort((a, b) => Math.abs(letters(a.arabic).length - size) - Math.abs(letters(b.arabic).length - size))) {
    if (wrong.length === 7) break;
    if (used.has(letters(word.arabic)) || letters(word.arabic).length < 2) continue;
    used.add(letters(word.arabic));
    wrong.push(word);
  }
  return shuffle([answer, ...shuffle(wrong).slice(0, 3)]);
}

// 2. DIE SEITE ZEICHNEN: Rahmen, Kopf, Suren, Seitenzahl. Alle Wörter stehen schon an ihrem Platz, sind aber unsichtbar.
export function drawPage(page) {
  const verses = new Map();
  const text = make('div', {class: 'leafText', lang: 'ar', dir: 'rtl'});
  const parts = pageParts(page);
  for (const {sura: s, from, to} of parts) {
    if (from === 1) {
      text.append(make('p', {class: 'banner'}, 'سورة ' + arabicNames[s.number - 1]));
      if (s.number !== 1 && s.number !== 9) text.append(make('p', {class: 'leafBasmala'}, arabicOf(suras[0], 1)));
    }
    const flow = make('p', {class: 'flow'});
    for (const verse of versesOf({from, to})) {
      const slots = arabicWords(s, verse).map(word => make('span', {class: 'slot'}, make('span', {class: 'ink'}, word)));
      const node = make('span', {class: 'ayah'}, ...slots.flatMap((slot, i) => i ? [' ', slot] : [slot]), '\u00A0', make('span', {class: 'end'}, '\u06DD' + arabicNumber(verse)), ' ');
      verses.set(s.number + ':' + verse, {place: [s.number, verse], node, slots});
      flow.append(node);
    }
    text.append(flow);
  }
  const leaf = make('div', {class: 'leaf ' + (page % 2 ? 'odd' : 'even')}, // Ungerade Seiten liegen rechts, gerade links.
    make('div', {class: 'frame'}, ...[0, 1, 2, 3].map(() => make('i', {class: 'star'})),
      make('div', {class: 'leafHead', lang: 'ar', dir: 'rtl'}, make('span', {}, 'سورة ' + arabicNames[parts[0].sura.number - 1]), make('span', {}, 'الجزء ' + arabicNumber(juzOfPage(page)))),
      text, make('p', {class: 'leafFoot'}, make('span', {lang: 'ar'}, arabicNumber(page)), make('small', {}, 'Seite ' + page))));
  return {leaf, verses};
}

// 3. EIN SCHRITT: ein Vers mit seinen Lücken. Die Seite bleibt dabei liegen, nur ihr Inhalt ändert sich.
export async function fillPage(step, done) {
  const s = suras[step.sura - 1];
  const {verse} = step;
  const page = pageOf([step.sura, verse]);
  const stage = element('stageBody');
  if (!book || book.page !== page || !book.desk.isConnected) {
    const onPage = pageParts(page).map(part => part.sura);
    await Promise.all([loadTexts(suras[0], ...onPage), loadStarts(...onPage)]);
    if (!stage.isConnected) return; // Die Übung wurde inzwischen verlassen.
    if (!onPage.every(x => arabicOf(x, 1)) || !arabicOf(suras[0], 1)) {
      return showStep('Die Buchseite fehlt noch', make('p', {}, 'Für diese Seite braucht die App einmal Internet. Danach geht sie auch offline.'));
    }
    const {leaf, verses} = drawPage(page);
    const panel = make('div', {class: 'question bookPanel'});
    book = {page, verses, panel, pool: wordsOn(page), desk: make('div', {class: 'desk'}, leaf, panel)};
    showStep('Welches Wort fehlt?', book.desk);
    document.body.classList.add('bookOpen');
  } else clearStage();
  const {verses, panel, pool} = book;

  // Was steht schon da? Alles vor diesem Vers. Kommt ein Vers am Ende noch einmal, ist der Rest der Übung schon gefüllt.
  const now = [step.sura, verse];
  for (const {place, node, slots} of verses.values()) {
    const inside = !isBefore(place, step.first) && !isBefore(step.last, place);
    const current = place[0] === now[0] && place[1] === now[1];
    node.classList.toggle('open', current || (inside && (step.tries > 0 || isBefore(place, now))));
    node.classList.toggle('now', current);
    for (const slot of slots) slot.classList.remove('gap', 'here', 'filled');
  }
  const {slots} = verses.get(step.sura + ':' + verse);
  const arabic = arabicWords(s, verse);
  const latin = latinWords(s, verse);
  const gaps = gapsFor(arabic);
  for (const i of gaps) slots[i].classList.add('gap');

  let at = 0;
  let slips = 0;
  const heading = make('h2', {tabIndex: -1});
  const line = make('p', {class: 'verse', lang: 'ar-Latn'});
  const cards = make('div', {class: 'options'});
  const status = make('p', {class: 'note status', role: 'status'});
  const reading = make('button', {class: 'quiet', onclick: () => { setPref('reading', prefs.reading === 'an' ? 'aus' : 'an'); showReading(); }});
  panel.replaceChildren(make('div', {class: 'panelHead'}, heading, latin.length > 0 && reading), line, cards, status);
  const showReading = () => {
    const visible = prefs.reading === 'an' && latin.length > 0;
    panel.classList.toggle('withReading', visible);
    reading.textContent = visible ? 'Ohne Umschrift' : 'Mit Umschrift';
    line.hidden = !visible;
  };
  showReading();
  ask();

  function ask() {
    const gap = gaps[at];
    gaps.forEach((i, k) => slots[i].classList.toggle('here', k === at));
    heading.textContent = 'Vers ' + verse + (gaps.length > 1 ? ' · Lücke ' + (at + 1) + ' von ' + gaps.length : '');
    // Lange Verse: nur die Wörter rund um die Lücke
    const from = Math.max(0, gap - 7);
    const to = Math.min(arabic.length, gap + 8);
    const open = new Set(gaps.slice(at));
    line.replaceChildren(from ? '… ' : '', ...latin.slice(from, to).flatMap((piece, k) => {
      const [, space, word] = /^([ -]*)(.*)$/.exec(piece);
      const hidden = open.has(from + k);
      return [k > 0 && (hidden ? space.replace('-', '') : space), hidden ? make('span', {class: from + k === gap ? 'hole here' : 'hole', role: 'img', 'aria-label': 'Lücke'}) : word];
    }).filter(Boolean), to < arabic.length ? ' …' : '');
    cards.replaceChildren(...wordOptions({arabic: arabic[gap], latin: latin[gap] || ''}, pool).map((option, i) => {
      const card = make('button', {class: 'card', data: {choice: choiceKeys[i]}, onclick: () => pick(option, card)}, make('b', {}, choiceKeys[i].toUpperCase()),
        make('span', {}, make('span', {lang: 'ar', dir: 'rtl'}, bare(option.arabic)), option.latin && make('small', {lang: 'ar-Latn'}, lower(option.latin))));
      return card;
    }));
    heading.focus({preventScroll: true});
    showGap();
  }
  function showGap() {
    const {top} = panel.getBoundingClientRect();
    const beside = window.matchMedia('(min-width: 1000px)').matches; // Am PC liegt das Buch neben der Aufgabe.
    bring(slots[gaps[at]], 8, beside ? window.innerHeight - 8 : top - 8);
  }
  function pick(option, card) {
    if (letters(option.arabic) !== letters(arabic[gaps[at]])) {
      slips++;
      card.disabled = true;
      card.classList.add('wrong');
      status.textContent = 'Das passt hier nicht. Versuch ein anderes Wort.';
      return;
    }
    slots[gaps[at]].classList.remove('gap', 'here');
    slots[gaps[at]].classList.add('filled');
    at++;
    status.textContent = at < gaps.length ? 'Richtig. Noch eine Lücke.' : slips > 1 ? 'Jetzt stimmt der Vers. Er kommt am Ende noch einmal.' : slips ? 'Jetzt stimmt der Vers.' : praise();
    if (at < gaps.length) return ask();
    line.textContent = s.verses[verse - 1];
    card.classList.add('right');
    for (const other of cards.children) other.disabled = true;
    // Ein Patzer ist erlaubt. Bei mehreren kommt der Vers am Ende noch einmal.
    setTimeout(() => { if (panel.isConnected) done([{verse, ok: slips === 0, grade: slips === 0 ? 3 : slips === 1 ? 2 : 1}], {again: slips > 1, right: slips ? 0 : 1}); }, slips > 1 ? 2000 : 1000);
  }
}
