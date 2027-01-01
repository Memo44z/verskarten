// ALLAHS 99 NAMEN: Übersicht mit Beleg, Lektionen und einer Tafel aller Namen zum Nachschlagen
import {badge, badgeLegend, nameLevel} from '../belege.js';
import {openWindow} from '../fenster.js';
import {dueNames, isKnown, knownNames, nameCard, nameLessons, nameMeaning, names, nameText, nextNames} from '../namen.js';
import {state} from '../speicher.js';
import {language} from '../sprache.js';
import {count, make, plain} from '../werkzeug.js';
import {row, thin} from './bausteine.js';

const own = {lang: language, translate: false};
const arabic = {lang: 'ar', dir: 'rtl', translate: false};
const link = (href, label) => make('a', {href, target: '_blank', rel: 'noopener'}, label);

export function namesOverview() {
  const known = knownNames().length;
  const due = dueNames().length;
  const next = nextNames();
  const tiles = names.map(n => {
    const m = state.names[n.id];
    return make('button', {class: 'nameTile ' + (m ? m.due - m.last >= 7 ? 'g2' : 'g1' : ''), onclick: () => openWindow('Name ' + n.id, nameCard(n))},
      make('small', {class: 'nth'}, String(n.id)), make('span', {class: 'arabic', ...arabic}, n.ar), make('b', {translate: false, lang: 'ar-Latn'}, nameText(n)), make('small', {...own}, nameMeaning(n)), badge(nameLevel(n)));
  });
  const empty = make('p', {class: 'note', hidden: true}, 'Kein Name gefunden.');
  const search = make('input', {type: 'search', 'aria-label': 'Name suchen', placeholder: 'Suchen, z. B. Rahman oder König', autocomplete: 'off', oninput: () => {
    const query = plain(search.value);
    names.forEach((n, i) => { tiles[i].hidden = Boolean(query) && String(n.id) !== query && !plain(nameText(n) + ' ' + nameMeaning(n)).includes(query); });
    empty.hidden = tiles.some(tile => !tile.hidden);
  }});
  const how = {name: 0, tat: 0, wort: 0, hadith: 0, hadithtat: 0, liste: 0};
  for (const n of names) how[n.proof]++;
  return {title: 'Allahs 99 Namen', sub: 'Mit Bedeutung, Beleg und Übungen', nodes: [
    make('section', {class: 'panel report'},
      make('p', {class: 'arabic', ...arabic}, 'إِنَّ لِلَّهِ تِسْعَةً وَتِسْعِينَ اسْمًا مِائَةً إِلَّا وَاحِدًا، مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ'),
      make('blockquote', {}, 'Allah hat neunundneunzig Namen, hundert weniger einen. Wer sie bewahrt, kommt ins Paradies.'),
      make('p', {class: 'note'}, link('https://sunnah.com/bukhari:7392', 'al-Bukhārī 7392'), ' · ', link('https://sunnah.com/muslim:2677b', 'Muslim 2677'), ' · ', make('span', {}, 'ṣaḥīḥ, in eigenen Worten')),
      make('div', {class: 'courseBar'}, thin(known / names.length), make('b', {}, known + ' von 99 Namen')),
      due > 0 && make('a', {class: 'action wide', href: '#namen/wiederholen'}, 'Wiederholen · ' + count(due, 'Name', 'Namen')),
      next && make('a', {class: 'action wide' + (due ? ' secondary' : ''), href: '#namen/' + next.number}, (known ? 'Weiter: ' : 'Starten: ') + 'Lektion ' + next.number),
      !next && !due && make('p', {class: 'success'}, make('span', {class: 'star full'}), 'Du hast alle 99 Namen gelernt. Die Wiederholungen kommen von selbst.')),
    make('details', {class: 'panel fold'}, make('summary', {}, 'Woher kommt die Liste?'),
      make('p', {}, 'Dass Allah 99 Namen hat, ist sicher belegt. Der Prophet ﷺ zählt sie in diesem Hadith aber nicht einzeln auf.'),
      make('p', {}, 'Die bekannte Liste steht bei ', link('https://sunnah.com/tirmidhi:3507', 'at-Tirmidhī 3507'), '. Er selbst nennt sie „gharīb“, also nur über einen einzigen Weg bekannt. Spätere Gelehrte wie al-Albānī stufen sie als schwach (ḍaʿīf) ein. Es gibt deshalb auch etwas andere Listen.'),
      make('p', {}, 'Darum steht bei jedem Namen ein eigener Beleg:'),
      make('ul', {},
        make('li', {}, make('b', {}, String(how.name)), ' ', make('span', {}, 'stehen als Name oder Eigenschaft Allahs im Quran')),
        make('li', {}, make('b', {}, String(how.tat)), ' ', make('span', {}, 'beschreiben eine Tat Allahs aus dem Quran')),
        make('li', {}, make('b', {}, String(how.wort)), ' ', make('span', {}, 'haben im Quran ein verwandtes Wort')),
        make('li', {}, make('b', {}, String(how.hadith)), ' ', make('span', {}, 'stehen als Name in einem authentischen Hadith')),
        make('li', {}, make('b', {}, String(how.hadithtat)), ' ', make('span', {}, 'beschreibt ein authentischer Hadith, ohne den Namen selbst zu nennen')),
        make('li', {}, make('b', {}, String(how.liste)), ' ', make('span', {}, how.liste === 1 ? 'ist hier nur aus der Liste belegt (Ar-Raschīd)' : 'sind hier nur aus der Liste belegt'))),
      make('p', {}, 'Geprüft wurden die Quranstellen mit sechs Übersetzungen, schwierige Namen zusätzlich mit den Tafsir-Werken von Ibn Kathīr und al-Muyassar und mit Auszügen der ', link('https://islamansiklopedisi.org.tr/esma-i-husna', 'TDV İslâm Ansiklopedisi'), '.'),
      make('p', {class: 'note'}, 'Die kurzen Bedeutungen sind in eigenen Worten geschrieben. Kein Wort einer anderen Sprache gibt einen Namen Allahs ganz wieder.')),
    make('h2', {class: 'below'}, 'Lektionen'),
    make('p', {class: 'note'}, 'Fünf Namen je Lektion, etwa vier Minuten.'),
    make('div', {class: 'list wideList'}, ...nameLessons.map(lesson => {
      const done = lesson.names.filter(isKnown).length;
      const item = row({href: '#namen/' + lesson.number, mark: make('b', {}, String(lesson.number)), name: lesson.names.map(nameText).slice(0, 3).join(', ') + ' …', info: 'Namen ' + lesson.names[0].id + '–' + lesson.names[lesson.names.length - 1].id, end: done === lesson.names.length ? '✓' : done ? done + '/' + lesson.names.length : '›'});
      return item;
    })),
    make('h2', {class: 'below'}, 'Alle Namen'),
    make('p', {class: 'note'}, 'Tippe einen an: Beleg, Vers und Ton.'),
    make('details', {class: 'panel fold'}, make('summary', {}, 'Was die Etiketten bedeuten'), badgeLegend(['abgeleitet', 'liste'])), search, empty, make('div', {class: 'nameBoard'}, ...tiles),
  ]};
}
