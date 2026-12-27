// ANHÖREN: Player mit freier Auswahl des Bereichs. Die Technik steckt in anhoeren.js.
import {describe, listen, onPlayer, play, reciters, setListen, skip, stop, toggle} from '../anhoeren.js';
import {arabicOf, loadTexts, meaningOf} from '../texte.js';
import {todaysPlan} from '../plan.js';
import {prefs, setPref} from '../vorlieben.js';
import {count, drawing, make} from '../werkzeug.js';
import {listPage} from './lernen.js';

export function listenPage(way) {
  if (!way.sura) return listPage(way);
  const s = way.sura;
  let {from, to} = way.section || way.part;
  // Kommt man aus dem Tagesplan, wird der Abschnitt gleich dreimal gespielt.
  const task = todaysPlan().tasks.find(t => t.id === 'zuhoeren' && t.sura === s.number && t.from === from && t.to === to && t.have < t.goal);
  if (task && listen.rounds === 1) setListen('rounds', 3);

  const range = () => Array.from({length: to - from + 1}, (_, i) => from + i);
  const start = () => play(s, range());
  const verseButtons = s.verses.map((text, i) => make('button', {onclick: () => { // Außerhalb des Bereichs wird nur dieser Vers gespielt.
    const verse = i + 1;
    if (verse >= from && verse <= to) play(s, range(), {from: verse}); else play(s, [verse]);
  }}, make('b', {}, String(i + 1)), make('span', {}, make('span', {class: 'verse', lang: 'ar-Latn'}, text))));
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
  };

  // Knöpfe
  const main = make('button', {class: 'mainPlay', onclick: () => toggle(start), data: {key: 'space'}});
  const round = (shape, label, onclick) => make('button', {class: 'round', 'aria-label': label, onclick}, drawing(shape));
  const [back, forward, end] = [round('zurueckspulen', 'Vorheriger Vers', () => skip(-1)), round('vor', 'Nächster Vers', () => skip(1)), round('stopp', 'Stopp', () => stop())];
  const status = make('p', {class: 'playing', role: 'status'});
  let shown = 0;
  const show = (now, message) => {
    const active = now && now.status !== 'paused';
    main.replaceChildren(drawing(active ? 'pause' : 'spielen'));
    main.setAttribute('aria-label', active ? 'Pause' : 'Abspielen');
    back.disabled = forward.disabled = end.disabled = !now;
    status.textContent = message || describe(now);
    const verse = now && now.sura === s && now.status !== 'loading' ? now.verses[now.index] : 0;
    [...list.children].forEach((item, i) => item.classList.toggle('heard', i + 1 === verse));
    if (verse && verse !== shown) list.children[verse - 1].scrollIntoView({block: 'nearest', behavior: 'smooth'});
    shown = verse;
  };

  // Stimme und Einstellungen
  const voices = make('select', {onchange: event => setListen('reciter', Number(event.target.value))});
  for (const style of [...new Set(reciters.map(r => r.style))]) {
    voices.append(make('optgroup', {label: style || 'Murattal: ruhig und gleichmäßig'}, ...reciters.filter(r => r.style === style).map(r => make('option', {value: r.id, selected: r.id === listen.reciter}, r.name))));
  }
  const setting = (key, label, options) => make('label', {}, label, make('select', {onchange: event => setListen(key, Number(event.target.value))}, ...options.map(([value, text]) => make('option', {value, selected: listen[key] === value}, text))));
  const times = n => [n, n + ' Mal'];

  // Arabischer Text und Bedeutung unter jedem Vers
  const showTexts = () => verseButtons.forEach((button, i) => {
    const box = button.lastChild;
    box.replaceChildren(...[
      prefs.arabic === 'an' && arabicOf(s, i + 1) && make('span', {class: 'arabic', lang: 'ar', dir: 'rtl'}, arabicOf(s, i + 1)),
      make('span', {class: 'verse', lang: 'ar-Latn'}, s.verses[i]),
      prefs.meaning === 'an' && meaningOf(s, i + 1) && make('span', {class: 'meaning', lang: 'de'}, meaningOf(s, i + 1)),
    ].filter(Boolean));
  });
  const switchFor = (name, label) => make('label', {class: 'check'}, make('input', {type: 'checkbox', checked: prefs[name] === 'an', onchange: event => { setPref(name, event.target.checked ? 'an' : 'aus'); showTexts(); }}), label);

  return {
    title: s.name, sub: 'Anhören · ' + count(s.verses.length, 'Vers', 'Verse'),
    nodes: [make('div', {class: 'listenGrid'},
      make('section', {class: 'panel player'},
        make('label', {}, 'Rezitator', voices),
        make('div', {class: 'controls'}, back, main, forward, end), status,
        make('div', {class: 'fields'}, make('label', {}, 'Von', fromSelect), make('label', {}, 'Bis', toSelect)),
        make('details', {}, make('summary', {}, 'Zum Auswendiglernen einstellen'), make('div', {class: 'fields'},
          setting('repeat', 'Jeden Vers', [1, 2, 3, 5, 10].map(times)), setting('rounds', 'Ganzer Bereich', [...[1, 3, 5].map(times), [0, 'endlos']]),
          setting('gap', 'Nachsprechen', [[0, 'ohne Pause'], [1, 'mit Pause'], [1.5, 'lange Pause']]), setting('speed', 'Tempo', [[0.75, 'langsam'], [1, 'normal'], [1.25, 'schneller']])),
        make('p', {class: 'note'}, 'Die Nachsprechpause ist so lang wie der Vers.')),
        make('details', {}, make('summary', {}, 'Anzeige'), switchFor('arabic', 'Arabischer Text'), switchFor('meaning', 'Bedeutung auf Deutsch'))),
      make('div', {}, make('p', {class: 'note'}, 'Tippe einen Vers an, um dort zu starten.'), list,
        make('p', {class: 'note'}, 'Der Ton kommt von ', make('a', {href: 'https://www.mp3quran.net/'}, 'mp3quran.net'), ' und braucht Internet. Erst beim Abspielen verbindet sich dein Gerät dorthin und überträgt wie bei jedem Seitenaufruf deine IP-Adresse. ',
          make('a', {href: 'https://quran.com/' + s.number}, 'Sure auf Quran.com nachlesen')))),
    ],
    ready: () => { showRange(true); onPlayer(show); loadTexts(s).then(showTexts); },
  };
}
