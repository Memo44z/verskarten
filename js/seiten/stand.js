// AKTUELLER STAND: Was ist dran, was kommt, und wie fest sitzt es?
import {
  countGroups, currentCourse, courseProgress, dueVerses, forecast, hardVerses, isFirm, juzShare, juzStarts, lessonsOf,
  nextLesson, sealOf, sectionTitle, specialPlaces, suras, totals, wholeSura,
} from '../lernen.js';
import {lessonTime, reviewTime} from '../plan.js';
import {state} from '../speicher.js';
import {prefs} from '../vorlieben.js';
import {lessonPath} from '../wege.js';
import {count, dayName, dayNumber, icon, make, minutesText, percent, shortDay, sum} from '../werkzeug.js';
import {legend, panel, row, strengthBar, thin} from './bausteine.js';
import {examRow} from './lernen.js';

export function statePage() {
  const today = dayNumber();
  const due = dueVerses(today);
  const counts = totals();
  const known = 6236 - counts[0];
  const lesson = nextLesson();
  const names = [...new Set(due.map(x => x.sura.name))];
  const nodes = [
    panel(due.length ? count(due.length, 'Vers wartet', 'Verse warten') : 'Nichts zu wiederholen',
      make('p', {}, due.length ? names.slice(0, 4).join(', ') + (names.length > 4 ? ' und ' + (names.length - 4) + ' weitere' : '') : known ? 'Alles erledigt. Zeit für neue Verse!' : 'Sobald du etwas gelernt hast, steht hier, wann es wieder dran ist.'),
      due.length > 0 && make('a', {class: 'action wide', href: '#wiederholen'}, 'Jetzt wiederholen · ' + minutesText(reviewTime(due.length)))),
    lesson && panel('Als Nächstes neu', row({href: lessonPath(lesson), mark: icon('neu', 'c1'), name: lesson.sura.name + ', ' + sectionTitle(lesson), info: currentCourse().name + ' · ' + minutesText(lessonTime(lesson))})),
  ];
  if (known) nodes.push(
    sealPanel(),
    panel('Teste dich', make('p', {}, 'Kannst du es auch, wenn jemand mittendrin anfängt?'), examRow()),
    forecastPanel(today),
    panel('Wie fest sitzt es?', make('p', {}, count(known, 'Vers', 'Verse') + ' von 6236 gelernt (' + percent(known / 6236) + ')'), strengthBar(counts, [3, 2, 1]), legend(counts),
      Object.keys(state.sense).length > 0 && make('p', {class: 'note'}, 'Bedeutung geübt: ' + count(Object.keys(state.sense).length, 'Vers', 'Verse')),
      Object.keys(state.place).length > 0 && make('p', {class: 'note'}, 'Versnummer geübt: ' + count(Object.keys(state.place).length, 'Vers', 'Verse')),
      make('p', {class: 'note'}, '„Sitzt“ heißt: Du hast den Vers frei aufgesagt, und bis zur nächsten Wiederholung sind es mindestens 21 Tage.')),
    pacePanel(today),
    surasPanel(),
    panel('30 Juz', make('div', {class: 'juzGrid'}, ...juzStarts.map((_, i) => {
      const share = juzShare(i + 1);
      const step = share === 0 ? 0 : share < 0.34 ? 1 : share < 1 ? 2 : 3;
      return make('a', {class: 'cell g' + step, href: '#lernen/' + prefs.method + '/juz-' + (i + 1), 'aria-label': 'Juz ' + (i + 1) + ' ' + percent(share) + ' gelernt'}, make('b', {}, String(i + 1)), share > 0 && ' ', share > 0 && make('small', {}, percent(share)));
    }))));
  return {title: 'Aktueller Stand', sub: 'Was dran ist und wie fest es sitzt', nodes: [make('div', {class: 'cards'}, ...nodes.filter(Boolean))]};
}

// Die Haken: ganze Suren und besondere Stellen, die du an zwei Tagen fehlerfrei aufgesagt hast
function sealPanel() {
  const places = [...suras.map(s => ({...wholeSura(s), name: s.name})), ...specialPlaces].map(place => ({name: place.name, level: sealOf([place]).level}));
  const names = level => places.filter(place => place.level === level).map(place => place.name).join(' · ');
  const [once, twice] = [names(1), names(2)];
  return panel('Deine Haken', twice ? make('p', {}, twice) : make('p', {}, 'Noch keiner. Sag dafür jeden Vers einer Sure an zwei verschiedenen Tagen fehlerfrei auf.'),
    once && make('p', {class: 'note'}, 'Einmal fehlerfrei, das zweite Mal fehlt noch:'), once && make('p', {}, once));
}

// Wie viele Verse kommen an den nächsten 14 Tagen dran?
function forecastPanel(today) {
  const list = forecast(14, today);
  const top = Math.max(5, ...list);
  const text = make('p', {class: 'chartText', role: 'status'});
  const label = i => (i === 0 ? 'Heute' : dayName(today + i, {weekday: 'short', day: 'numeric', month: 'numeric'})) + ': ' + count(list[i], 'Vers', 'Verse');
  const show = i => { text.textContent = label(i); };
  show(list[0] ? 0 : Math.max(0, list.findIndex(Boolean)));
  return panel('Die nächsten 14 Tage', text, make('div', {class: 'chart'}, ...list.map((n, i) => {
    const bar = make('span', {class: 'column'});
    bar.style.height = n / top * 100 + '%';
    return make('button', {class: 'day', 'aria-label': label(i), onclick: () => show(i), onfocus: () => show(i), onpointerenter: () => show(i)}, make('span', {class: 'plot'}, bar), make('small', {}, i === 0 ? 'heute' : shortDay(today + i)));
  })), make('p', {class: 'note'}, 'Verse, die du wiederholst. Neue Lektionen kommen dazu.'));
}

// Ehrliche Schätzung aus deinem eigenen Tempo der letzten vier Wochen
function pacePanel(today) {
  const course = currentCourse();
  const lessons = course.units.flatMap(lessonsOf);
  const {done, all} = courseProgress(course);
  if (course.free) return panel(course.name, make('p', {}, count(done, 'Lektion', 'Lektionen') + ' gelernt'), make('a', {class: 'action secondary wide', href: '#lernen'}, 'Sure aussuchen'));
  if (done === all) return panel(course.name, make('p', {}, 'Du hast alle Lektionen dieses Kurses gelernt. ' + lessons.filter(isFirm).length + ' davon sitzen fest.'));
  const learnedOn = Object.values(state.verses).map(m => m.first).filter(Boolean);
  const span = Math.max(7, Math.min(28, today - Math.min(...learnedOn) + 1));
  const recent = learnedOn.filter(day => today - day < 28).length;
  const missing = sum(lessons.map(l => countGroups(l)[0]));
  const days = recent ? Math.ceil(missing * span / recent) : 0;
  const duration = days > 700 ? 'etwa ' + Math.round(days / 365) + ' Jahre' : days > 60 ? 'etwa ' + Math.round(days / 30.4) + ' Monate' : 'etwa ' + count(Math.max(1, Math.round(days / 7)), 'Woche', 'Wochen');
  return panel('Dein Kurs: ' + course.name, make('p', {}, done + ' von ' + count(all, 'Lektion', 'Lektionen') + ' gelernt'), thin(done / all),
    make('p', {class: 'note'}, recent >= 10 ? 'In deinem jetzigen Tempo brauchst du noch ' + duration + '. Das ist nur eine Schätzung: Mit mehr Wiederholungen geht es langsamer.' : 'Nach ein paar Lektionen steht hier, wie lange du in deinem Tempo noch brauchst.'));
}

function surasPanel() {
  const open = suras.map(s => ({s, c: countGroups(wholeSura(s))})).filter(x => x.c[0] < x.s.verses.length);
  const hard = hardVerses().length;
  return panel('Deine Suren', make('div', {class: 'suraBars'}, ...open.map(({s, c}) => {
    const learned = s.verses.length - c[0];
    return make('a', {class: 'barRow', href: '#lernen/' + prefs.method + '/' + s.number},
      make('span', {}, s.name), ' ', make('span', {}, learned + ' von ' + s.verses.length), strengthBar(c));
  })), hard > 0 && row({href: '#schwer', mark: icon('schwer', 'c4'), name: 'Schwierige Verse', info: count(hard, 'Vers wackelt', 'Verse wackeln'), end: 'Üben'}));
}
