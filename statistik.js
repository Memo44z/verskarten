// STATISTIK: Wie oft, wie viel und wie sicher hast du geübt?
'use strict';

const dayName = (day, options) => new Date(day * 86400000).toLocaleDateString('de-DE', {timeZone: 'UTC', ...options});

function showStatistics() {
  const today = dayNumber();
  const all = Object.values(learned.methods).reduce((sum, m) => ({verses: sum.verses + m.verses, right: sum.right + m.right, rounds: sum.rounds + m.rounds}), {verses: 0, right: 0, rounds: 0});
  element('noStats').hidden = all.rounds > 0;
  element('statsBody').hidden = !all.rounds;
  if (all.rounds) {
    const figure = (value, label) => make('div', {class: 'figure'}, make('b', {}, String(value)), make('span', {}, label));
    element('figures').replaceChildren(
      figure(streak(), streak() === 1 ? 'Tag in Folge' : 'Tage in Folge'),
      figure(longestStreak(), 'längste Serie'),
      figure(all.rounds, all.rounds === 1 ? 'Runde geübt' : 'Runden geübt'),
      figure(percent(all.right / all.verses), 'sofort richtig'));
    showDays(today);
    showMilestones();
    const used = methods.filter(m => learned.methods[m.id]);
    element('methodRows').replaceChildren(...used.map(m => {
      const t = learned.methods[m.id];
      return make('tr', {}, make('th', {scope: 'row'}, m.name), make('td', {}, String(t.rounds)), make('td', {}, t.verses ? percent(t.right / t.verses) : '–'));
    }));
    const hard = Object.entries(learned.hard).sort((a, b) => b[1] - a[1]).slice(0, 5);
    element('hardBox').hidden = !hard.length;
    element('hardList').replaceChildren(...hard.map(([key]) => {
      const [number, verse] = key.split(':').map(Number);
      const s = suras[number - 1];
      return make('a', {class: 'row', href: exercisePath(methodById('luecken'), s, Math.floor((verse - 1) / width))},
        make('b', {}, String(verse)), make('span', {}, startOf(s.verses[verse - 1], 7), make('small', {}, s.name + ' · Vers ' + verse)), make('em', {}, 'Üben'));
    }));
  }
  return ['view-statistics', 'Statistik', 'Dein Weg, Vers für Vers'];
}

// Balken für die letzten 14 Tage. Ein Balken zeigt die geübten Verse eines Tages.
function showDays(today) {
  const list = Array.from({length: 14}, (_, i) => today - 13 + i).map(day => ({day, ...(learned.days[day] || {verses: 0, right: 0, rounds: 0})}));
  const top = Math.max(settings.goal, ...list.map(d => d.verses));
  const full = d => dayName(d.day, {weekday: 'short', day: 'numeric', month: 'numeric'}) + ': ' +
    (d.verses ? count(d.verses, 'Vers', 'Verse') + ', ' + percent(d.right / d.verses) + ' sofort richtig' : 'nicht geübt');
  const show = d => { element('dayText').textContent = full(d); };
  element('days').style.setProperty('--goal', settings.goal / top);
  element('days').replaceChildren(...list.map(d => {
    const bar = make('span', {class: 'column'});
    bar.style.height = d.verses / top * 100 + '%';
    return make('button', {class: 'day', 'aria-label': full(d), onclick: () => show(d), onfocus: () => show(d), onpointerenter: () => show(d)},
      make('span', {class: 'plot'}, bar), make('small', {}, d.day === today ? 'heute' : dayName(d.day, {weekday: 'short'}).slice(0, 2)));
  }));
  element('goalLine').textContent = 'Linie: Tagesziel von ' + settings.goal + ' Versen';
  show(list[13]);
}

// Etappenziele: [Name, geschafft, nötig]
function showMilestones() {
  const all = suras.map(s => ({s, c: verseGroups(s)}));
  const firm = all.reduce((sum, {c}) => sum + c[3], 0);
  const amma = all.filter(({s}) => s.number >= 78);
  const goals = [
    ['7 Tage in Folge', longestStreak(), 7],
    ['Erste ganze Sure sitzt', all.some(({s, c}) => c[3] === s.verses.length) ? 1 : 0, 1],
    ['100 Verse sitzen', firm, 100],
    ['30 Tage in Folge', longestStreak(), 30],
    ['Juz ʿAmma sitzt', amma.reduce((sum, {c}) => sum + c[3], 0), amma.reduce((sum, {s}) => sum + s.verses.length, 0)],
    ['Der ganze Quran sitzt', firm, 6236],
  ];
  element('milestones').replaceChildren(...goals.map(([name, have, need]) => make('li', {class: have >= need ? 'reached' : ''},
    make('span', {}, (have >= need ? '★ ' : '') + name), make('small', {}, Math.min(have, need) + ' von ' + need), make('i', {class: 'thin', style: '--part:' + Math.min(1, have / need)}))));
}
