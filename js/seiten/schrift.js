// ARABISCH LESEN: die Übersicht des Buchstabenkurses mit allen Lektionen und einer Tafel zum Nachschlagen.
import {badgeNote} from '../belege.js';
import {openWindow} from '../fenster.js';
import {dueSigns, lessons, letterBoard, nameOf, nextReading, readingDone, readingLevel, shown, signCard, signs, signById, wasRead} from '../schrift.js';
import {state} from '../speicher.js';
import {prefs, setPref} from '../vorlieben.js';
import {count, make} from '../werkzeug.js';
import {row, sealIcon, thin} from './bausteine.js';

// #schrift/alphabet: alle 28 Buchstaben auf einer Seite. Antippen, und du hörst sie.
const alphabetPage = () => ({title: 'Das Alphabet', sub: '28 Buchstaben zum Antippen', nodes: letterBoard(sign => openWindow(nameOf(sign), signCard(sign)))});

export function readingOverview(way, go) {
  if (way.alphabet) return alphabetPage();
  const next = nextReading();
  const done = readingDone();
  const due = dueSigns().length;
  const canRead = wasRead(lessons.find(l => l.id === 'b13')); // Ab hier waren alle Buchstaben und Zeichen dran.
  return {
    title: 'Arabisch lesen', sub: 'Vom Alif bis zum Mushaf', nodes: [
      make('section', {class: 'panel'},
        make('p', {}, done ? 'Jede Lektion dauert etwa fünf Minuten.' : 'Hier lernst du die arabische Schrift, Schritt für Schritt. Alle Wörter kommen aus dem Quran, und du kannst sie dir einzeln anhören.'),
        make('div', {class: 'courseBar'}, thin(done / lessons.length), make('b', {}, done + ' von ' + count(lessons.length, 'Lektion', 'Lektionen'))),
        due > 0 && make('a', {class: 'action wide', href: '#schrift/wiederholen'}, 'Wiederholen · ' + count(due, 'Zeichen', 'Zeichen')),
        make('a', {class: 'alphabetLink', href: '#schrift/alphabet'}, make('span', {class: 'arabic', lang: 'ar', dir: 'rtl', translate: false}, 'ا ب ت ث'), make('span', {}, make('b', {}, 'Das ganze Alphabet'), make('small', {}, 'Antippen und sofort hören')), '›'),
        next && make('a', {class: 'action wide' + (due ? ' secondary' : ''), href: '#schrift/' + next.id}, (done ? 'Weiter: ' : 'Starten: ') + next.name),
        make('p', {class: 'note'}, 'Den Haken bekommst du, wenn du eine Lektion an zwei verschiedenen Tagen fehlerfrei schaffst.'),
        badgeNote('eigen')),
      canRead && prefs.script !== 'arabisch' && make('section', {class: 'panel'}, make('h2', {}, 'Du kannst jetzt lesen'),
        make('p', {}, 'Stell deine Übungen auf arabische Schrift um. So lernst du die Suren gleich aus dem Original. Zurück geht es jederzeit in den Einstellungen.'),
        make('button', {class: 'action wide', onclick: () => { setPref('script', 'arabisch'); go('#schrift'); }}, 'Auf arabische Schrift umstellen')),
      make('h2', {class: 'below'}, 'Teil 1: Buchstaben und erste Suren'),
      make('div', {class: 'list wideList'}, ...lessons.filter(l => !l.part).map(lessonRow)),
      make('h2', {class: 'below'}, 'Teil 2: Lesen wie im Mushaf'),
      make('p', {class: 'note'}, 'Alle Zeichen, die im gedruckten Mushaf dazukommen, und die wichtigsten Regeln.'),
      make('div', {class: 'list wideList'}, ...lessons.filter(l => l.part === 2).map(lessonRow)),
      make('h2', {class: 'below'}, 'Alle Zeichen'),
      make('p', {class: 'note'}, 'Tippe eines an, um es nachzuschlagen.'),
      board(signs.filter(s => (s.mark || s.id === 'hamza') && !inPart2.includes(s.id))),
      make('h2', {class: 'below'}, 'Zeichen und Regeln im Mushaf'),
      board(signs.filter(s => inPart2.includes(s.id))),
      make('p', {class: 'note below'}, 'Die einzelnen Buchstaben spricht Ibraheem alex (Wikimedia Commons), das geht auch offline. Wörter und Verse liest Mahmud al-Husary. Dieser Ton kommt von mp3quran.net und braucht Internet. Manche Laute hörst und übst du am besten bei einer Lehrkraft.'),
    ].filter(Boolean),
  };
}
const inPart2 = lessons.filter(l => l.part === 2).flatMap(l => l.signs || []);
function lessonRow(lesson) {
  const glyphs = lesson === lessons[0] ? 'ا ب ت … ي' : lesson.signs && !lesson.part && lesson.signs.map(signById).map(shown).join(' '); // Die erste zeigt das ganze Alphabet.
  const saved = state.reading[lesson.id];
  const item = row({
    href: '#schrift/' + lesson.id, mark: make('b', {}, String(lessons.indexOf(lesson) + 1)), name: lesson.name,
    info: saved ? count(saved.times, 'Mal', 'Mal') + ' geübt' : lesson.sura ? 'Eine ganze Sure auf Arabisch' : lesson.free ? 'Zufällige Wörter aus dem Quran' : lesson.page ? 'Seite ' + lesson.page + ' am Stück lesen' : lesson.verses ? 'Aus dem ganzen Quran' : lesson.part ? lesson.signs.length + (lesson.ask ? ' Regeln' : ' neue Zeichen') : '', end: glyphs ? '' : '›',
  });
  if (glyphs) item.children[2].replaceWith(make('span', {class: 'arabic lessonGlyphs', lang: 'ar', dir: 'rtl', translate: false}, glyphs));
  item.append(sealIcon(readingLevel(lesson)));
  return item;
}
const board = list => make('div', {class: 'signBoard', dir: 'rtl'}, ...list.map(sign => {
  const m = state.signs[sign.id];
  return make('button', {class: 'sign ' + (m ? m.due - m.last >= 7 ? 'g2' : 'g1' : ''), 'aria-label': nameOf(sign), onclick: () => openWindow(nameOf(sign), signCard(sign))},
    make('span', {class: 'arabic' + (shown(sign).length > 7 ? ' long' : ''), lang: 'ar', dir: 'rtl', translate: false}, shown(sign)), make('small', {translate: false}, nameOf(sign)));
}));
