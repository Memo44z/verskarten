// STATISTIK: Wie oft, wie viel und wie sicher hast du geübt?
import {methodById, methods} from '../aufgaben.js';
import {groupOf} from '../gedaechtnis.js';
import {allTime, dayTotals, hardVerses, isFirm, streak, suras, totals, wholeSura} from '../lernen.js';
import {state} from '../speicher.js';
import {verseStart} from '../texte.js';
import {count, dayName, dayNumber, drawing, icon, make, minutesText, percent, sum} from '../werkzeug.js';
import {panel, row, thin} from './bausteine.js';

export function statisticsPage() {
  const today = dayNumber();
  const all = allTime();
  const page = {title: 'Statistik', sub: 'Dein Weg, Vers für Vers'};
  if (!all.rounds) return {...page, nodes: [panel('Noch leer', make('p', {}, 'Hier siehst du deine Zahlen, sobald du die erste Runde geschafft hast.'), make('a', {class: 'action wide', href: '#'}, 'Zum Tagesplan'))]};
  const {days, best, shields} = streak();
  const figure = (value, label) => make('div', {class: 'figure'}, make('b', {}, String(value)), make('span', {}, label));
  return {...page, nodes: [
    make('div', {class: 'figures'},
      figure(days, days === 1 ? 'Tag in Folge' : 'Tage in Folge'), figure(best, 'längste Serie'),
      figure(percent(all.right / all.answers), 'sofort richtig'), figure(all.time ? minutesText(all.time) : count(all.rounds, 'Runde', 'Runden'), all.time ? 'Lernzeit' : 'geübt')),
    make('div', {class: 'cards'},
      weekPanel(today), daysPanel(today), calendarPanel(today), milestonesPanel(all, best), methodsPanel(), hardPanel(),
      panel('Schutztage', make('div', {class: 'lead'}, icon('schild', 'c2'), make('p', {}, shields ? 'Du hast ' + count(shields, 'Schutztag', 'Schutztage') + ' in Reserve.' : 'Du hast gerade keinen Schutztag.')),
        make('p', {class: 'note'}, 'Für je sieben Tage in Folge bekommst du einen, höchstens zwei. Lässt du einen Tag aus, wird er von selbst eingesetzt, und deine Serie bleibt.')))]};
}

// 1. DIESE WOCHE gegen die letzte
function weekPanel(today) {
  const week = from => { const list = Array.from({length: 7}, (_, i) => dayTotals(from + i)); return {days: list.filter(d => d.rounds).length, answers: sum(list.map(d => d.answers)), right: sum(list.map(d => d.right)), time: sum(list.map(d => d.time))}; };
  const now = week(today - 6), before = week(today - 13);
  const line = (label, value, old) => make('tr', {}, make('th', {scope: 'row'}, label), make('td', {}, value), make('td', {}, old));
  const rate = w => w.answers ? percent(w.right / w.answers) : '–';
  return panel('Letzte 7 Tage', make('table', {}, make('thead', {}, make('tr', {}, make('td', {}), make('th', {scope: 'col'}, 'jetzt'), make('th', {scope: 'col'}, 'davor'))), make('tbody', {},
    line('Tage geübt', now.days + ' von 7', before.days + ' von 7'), line('Aufgaben', String(now.answers), String(before.answers)),
    line('Sofort richtig', rate(now), rate(before)), line('Lernzeit', now.time ? minutesText(now.time) : '–', before.time ? minutesText(before.time) : '–'))));
}

// 2. BALKEN: gelöste Aufgaben der letzten 14 Tage
function daysPanel(today) {
  const list = Array.from({length: 14}, (_, i) => dayTotals(today - 13 + i));
  const top = Math.max(10, ...list.map(d => d.answers));
  const text = make('p', {class: 'chartText', role: 'status'});
  const label = d => (d.day === today ? 'Heute' : dayName(d.day, {weekday: 'short', day: 'numeric', month: 'numeric'})) + ': ' + (d.answers ? count(d.answers, 'Aufgabe', 'Aufgaben') + ', ' + percent(d.right / d.answers) + ' sofort richtig' : 'nicht geübt');
  const show = d => { text.textContent = label(d); };
  show(list[13]);
  return panel('Letzte 14 Tage', text, make('div', {class: 'chart'}, ...list.map(d => {
    const bar = make('span', {class: 'column'});
    bar.style.height = d.answers / top * 100 + '%';
    return make('button', {class: 'day', 'aria-label': label(d), onclick: () => show(d), onfocus: () => show(d), onpointerenter: () => show(d)}, make('span', {class: 'plot'}, bar), make('small', {}, d.day === today ? 'heute' : dayName(d.day, {weekday: 'short'}).slice(0, 2)));
  })));
}

// 3. KALENDER: jeder Tag ein Kästchen, je kräftiger, desto mehr geübt
function calendarPanel(today) {
  const weeks = 16;
  const monday = today - (new Date(today * 86400000).getUTCDay() + 6) % 7 - 7 * (weeks - 1);
  const {saved} = streak();
  const cells = Array.from({length: weeks * 7}, (_, i) => monday + i).map(day => {
    if (day > today) return make('i', {class: 'empty'});
    const {answers} = dayTotals(day);
    const step = !answers ? 0 : answers < 15 ? 1 : answers < 40 ? 2 : 3;
    return make('i', {class: 'g' + step + (saved.includes(day) ? ' saved' : ''), title: dayName(day, {day: 'numeric', month: 'long'}) + ': ' + (answers ? count(answers, 'Aufgabe', 'Aufgaben') : 'nicht geübt')});
  });
  const practiced = Array.from({length: weeks * 7}, (_, i) => monday + i).filter(day => day <= today && dayTotals(day).rounds).length;
  return panel('Kalender', make('p', {}, count(practiced, 'Tag', 'Tage') + ' geübt in den letzten 16 Wochen'), make('div', {class: 'calendar', role: 'img', 'aria-label': 'Kalender der letzten 16 Wochen: an ' + practiced + ' Tagen geübt'}, ...cells),
    make('p', {class: 'scale', 'aria-hidden': 'true'}, 'weniger', ...[0, 1, 2, 3].map(i => make('i', {class: 'g' + i})), 'mehr'));
}

// 4. ETAPPENZIELE
function milestonesPanel(all, best) {
  const firm = totals()[3];
  const known = 6236 - totals()[0];
  const amma = suras.filter(s => s.number >= 78);
  const firmIn = list => sum(list.map(s => s.verses.filter((_, i) => groupOf(state.verses[s.number + ':' + (i + 1)]) === 3).length));
  const goals = [
    ['Die ersten 10 Verse', known, 10], ['7 Tage in Folge', best, 7], ['Erste ganze Sure sitzt', suras.some(s => isFirm(wholeSura(s))) ? 1 : 0, 1],
    ['10 Tagespläne geschafft', all.plans, 10], ['100 Verse gelernt', known, 100], ['30 Tage in Folge', best, 30], ['100 Verse sitzen', firm, 100],
    ['Juz ʿAmma sitzt', firmIn(amma), sum(amma.map(s => s.verses.length))], ['Der ganze Quran sitzt', firm, 6236],
  ];
  return panel('Etappenziele', make('ul', {class: 'milestones'}, ...goals.map(([name, have, need]) => {
    const reached = have >= need;
    return make('li', {class: reached ? 'reached' : ''}, make('span', {class: 'star ' + (reached ? 'full' : ''), 'aria-hidden': 'true'}), make('span', {}, name), make('small', {}, reached ? 'erreicht' : have + ' von ' + need), thin(Math.min(1, have / need)));
  })));
}

// 5. METHODEN UND SCHWIERIGE VERSE
function methodsPanel() {
  const used = methods.filter(m => state.methods[m.id]);
  if (!used.length) return null;
  const total = id => Object.values(state.methods[id]).reduce(([a, b, c], [x, y, z]) => [a + x, b + y, c + z], [0, 0, 0]);
  return panel('Einzelne Methoden', make('table', {}, make('thead', {}, make('tr', {}, make('th', {scope: 'col'}, 'Methode'), make('th', {scope: 'col'}, 'Runden'), make('th', {scope: 'col'}, 'Sofort richtig'))),
    make('tbody', {}, ...used.map(m => { const [answers, right, rounds] = total(m.id); return make('tr', {}, make('th', {scope: 'row'}, methodById(m.id).name), make('td', {}, String(rounds)), make('td', {}, answers ? percent(right / answers) : '–')); }))));
}
function hardPanel() {
  const hard = hardVerses(5);
  if (!hard.length) return null;
  return panel('Schwierige Verse', make('div', {class: 'list'}, ...hard.map(({sura: s, verse, m}) => row({
    href: '#lernen/aufsagen/' + s.number + '/' + verse + '-' + verse, mark: make('b', {}, String(verse)), name: verseStart(s, verse, 6), info: s.name + (m.lapses ? ' · ' + m.lapses + '-mal vergessen' : ''),
  }))), make('a', {class: 'action secondary wide', href: '#schwer'}, drawing('schwer'), 'Alle zusammen üben'));
}
