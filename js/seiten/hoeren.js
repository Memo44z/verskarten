// ANHÖREN: Rezitator, Bereich und Einstellungen wählen, Verse mitlesen. Der Player selbst ist die Leiste unten (leiste.js).
import {listen, onPlayer, play, playing, reciters, setListen, stop} from '../anhoeren.js';
import {offerToPlay} from '../leiste.js';
import {specialPlaces, suras} from '../lernen.js';
import {follow} from '../mitlaufen.js';
import {arabicOf, loadTexts, meaningOf} from '../texte.js';
import {todaysPlan} from '../plan.js';
import {language} from '../sprache.js';
import {prefs, setPref} from '../vorlieben.js';
import {bring, count, element, make, rangeText} from '../werkzeug.js';
import {partName, tickButton} from './bausteine.js';
import {listPage} from './lernen.js';

export function listenPage(way) {
  if (!way.sura) return listPage(way);
  const s = way.sura;
  let {from, to} = way.section || way.part;
  // Kommt man aus dem Tagesplan, wird der Abschnitt gleich dreimal gespielt.
  const task = todaysPlan().tasks.find(t => t.id === 'zuhoeren' && t.sura === s.number && t.from === from && t.to === to && t.have < t.goal);
  if (task && listen.rounds === 1) setListen('rounds', 3);
  // Läuft diese Sure schon, übernimmt die Seite den Bereich. Will der Link einen anderen, hört das alte auf.
  if (playing) {
    const [first, last] = [playing.range[0], playing.range[playing.range.length - 1]];
    if (!way.section || (first === from && last === to)) [from, to] = [first, last];
    else stop();
  }

  // Der Haken gilt für die Sure. Kommst du von einer besonderen Stelle wie Āyat al-Kursī, gilt er für diese.
  const special = way.section && specialPlaces.find(p => p.sura === s && p.from === way.section.from && p.to === way.section.to);

  const range = () => Array.from({length: to - from + 1}, (_, i) => from + i);
  const start = () => play(s, range());
  const verseButtons = s.verses.map((text, i) => make('button', {onclick: () => { // Außerhalb des Bereichs wird nur dieser Vers gespielt.
    const verse = i + 1;
    if (verse >= from && verse <= to) play(s, range(), {from: verse}); else play(s, [verse]);
  }}, make('b', {}, String(i + 1)), make('span', {}, make('span', {class: 'verse', lang: 'ar-Latn'}, text))));
  const basmala = make('div', {class: 'basmala', hidden: s.number === 1 || s.number === 9}); // Sure 1 hat sie als Vers 1, Sure 9 hat keine.
  const list = make('ol', {class: 'verses'}, ...verseButtons.map(button => make('li', {}, button)));

  // Bereich
  const select = (value, onchange) => make('select', {onchange: event => onchange(Number(event.target.value))}, ...s.verses.map((_, i) => make('option', {value: i + 1, selected: i + 1 === value}, 'Vers ' + (i + 1))));
  const fromSelect = select(from, value => { from = value; if (to < from) to = from; showRange(); });
  const toSelect = select(to, value => { to = value; if (from > to) from = to; showRange(); });
  const showRange = (quiet = false) => {
    if (!quiet) stop();
    fromSelect.value = from;
    toSelect.value = to;
    [...list.children].forEach((item, i) => item.classList.toggle('outside', i + 1 < from || i + 1 > to));
    offerToPlay({name: s.name, info: rangeText(range()), start});
  };

  // Der Vers, der gerade läuft, wird hervorgehoben und ins Bild geholt.
  let shown = -1; // 0 ist die Basmala, -1 heißt: gerade keiner
  let looking = false; // Du hast selbst gescrollt. Dann bleibt die Seite bis zum nächsten Vers stehen.
  const space = () => { // der freie Platz zwischen Kopfzeile und Player
    return [Math.max(0, element('bar').getBoundingClientRect().bottom), element('player').getBoundingClientRect().top];
  };
  const verseNode = verse => verse ? list.children[verse - 1] : basmala;
  // Passt ein langer Vers nicht ins Bild, folgt die Seite dem Wort in der Schrift, mit der du lernst.
  const followWord = parts => {
    if (looking || shown < 0) return;
    const node = verseNode(shown);
    const [upper, lower] = space();
    if (node.offsetHeight <= lower - upper) return bring(node, upper, lower);
    bring(parts.find(part => (part.parentNode.lang === 'ar') === (prefs.script === 'arabisch')) || parts[0], upper, lower);
  };
  const show = now => {
    const verse = now && now.sura === s && now.status !== 'loading' ? now.verses[now.index] : -1;
    [...list.children].forEach((item, i) => item.classList.toggle('heard', i + 1 === verse));
    if (verse >= 0 && verse !== shown) { looking = false; bring(verseNode(verse), ...space()); }
    shown = verse;
  };
  const linesOf = verse => [...(verse ? verseButtons[verse - 1] : basmala).querySelectorAll('.arabic, .verse')];

  // Stimme und Einstellungen
  const voices = make('select', {onchange: event => setListen('reciter', Number(event.target.value))});
  for (const style of [...new Set(reciters.map(r => r.style))]) {
    voices.append(make('optgroup', {label: style || 'Murattal: ruhig und gleichmäßig'}, ...reciters.filter(r => r.style === style).map(r => make('option', {value: r.id, selected: r.id === listen.reciter}, r.name))));
  }
  const setting = (key, label, options) => make('label', {}, label, make('select', {onchange: event => setListen(key, Number(event.target.value))}, ...options.map(([value, text]) => make('option', {value, selected: listen[key] === value}, text))));
  const times = n => [n, n + ' Mal'];

  // Arabischer Text und Bedeutung unter jedem Vers
  const textOf = (sura, verse) => [
    prefs.arabic === 'an' && arabicOf(sura, verse) && make('span', {class: 'arabic', lang: 'ar', dir: 'rtl'}, arabicOf(sura, verse)),
    make('span', {class: 'verse', lang: 'ar-Latn'}, sura.verses[verse - 1]),
    prefs.meaning === 'an' && meaningOf(sura, verse) && make('span', {class: 'meaning', lang: language, translate: false}, meaningOf(sura, verse)),
  ].filter(Boolean);
  const showTexts = () => {
    verseButtons.forEach((button, i) => button.lastChild.replaceChildren(...textOf(s, i + 1)));
    basmala.replaceChildren(...textOf(suras[0], 1));
  };
  const switchFor = (name, label) => make('label', {class: 'check'}, make('input', {type: 'checkbox', checked: prefs[name] === 'an', onchange: event => { setPref(name, event.target.checked ? 'an' : 'aus'); showTexts(); }}), label);

  return {
    title: s.name, sub: 'Anhören · ' + count(s.verses.length, 'Vers', 'Verse'),
    nodes: [make('div', {class: 'listenGrid'},
      make('section', {class: 'panel player'},
        make('label', {}, 'Rezitator', voices),
        make('div', {class: 'fields'}, make('label', {}, 'Von', fromSelect), make('label', {}, 'Bis', toSelect)),
        make('details', {}, make('summary', {}, 'Zum Auswendiglernen einstellen'), make('div', {class: 'fields'},
          setting('repeat', 'Jeden Vers', [1, 2, 3, 5, 10].map(times)), setting('rounds', 'Ganzer Bereich', [...[1, 3, 5].map(times), [0, 'endlos']]),
          setting('gap', 'Nachsprechen', [[0, 'ohne Pause'], [1, 'mit Pause'], [1.5, 'lange Pause']]), setting('speed', 'Tempo', [[0.75, 'langsam'], [1, 'normal'], [1.25, 'schneller']])),
        make('p', {class: 'note'}, 'Die Nachsprechpause ist so lang wie der Vers.')),
        make('details', {}, make('summary', {}, 'Anzeige'), switchFor('arabic', 'Arabischer Text'), switchFor('meaning', 'Bedeutung auf Deutsch')),
        tickButton([special || way.part], special ? special.name : partName(way.part), {named: true})),
      make('div', {}, make('p', {class: 'note'}, 'Tippe einen Vers an, um dort zu starten.'), basmala, list,
        make('p', {class: 'note'}, 'Der Ton kommt von ', make('a', {href: 'https://www.mp3quran.net/'}, 'mp3quran.net'), ' und braucht Internet. Erst beim Abspielen verbindet sich dein Gerät dorthin und überträgt wie bei jedem Seitenaufruf deine IP-Adresse. ',
          make('a', {href: 'https://quran.com/' + s.number}, 'Sure auf Quran.com nachlesen')))),
    ],
    ready: () => {
      showRange(true);
      onPlayer(show);
      for (const name of ['wheel', 'touchmove']) list.addEventListener(name, () => { looking = true; }, {passive: true});
      loadTexts(s, suras[0]).then(() => { showTexts(); follow(s, list, linesOf, followWord); });
    },
  };
}
