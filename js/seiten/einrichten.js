// EINRICHTEN: Fünf kurze Fragen, dann steht dein Plan. Wer schon ein Konto hat, meldet sich an und ist fertig.
import {isLinked} from '../abgleich.js';
import {hasAccounts} from '../konto.js';
import {addKnown, courseById, courseProgress, courses, currentCourse, isLearned, juzCourse, suras, wholeSura} from '../lernen.js';
import {minutesPerDay, renewPlan, setTick} from '../plan.js';
import {saveState, seconds, state} from '../speicher.js';
import {language, languages} from '../sprache.js';
import {setPref} from '../vorlieben.js';
import {count, drawing, icon, make} from '../werkzeug.js';
import {juzPicker} from './juz.js';
import {accountForm} from './konto.js';

export const goals = [
  ['auswendig', 'Ich will den Quran auswendig lernen', 'Vers für Vers lernen, wiederholen und frei aufsagen.', 'aufsagen'],
  ['verstehen', 'Ich will den Quran lernen und verstehen', 'Auswendig lernen, und zu jedem Vers gehört seine Bedeutung.', 'bedeutung'],
];
export const anchors = [['offen', 'ganz flexibel'], ['fadschr', 'nach dem Fadschr'], ['mittag', 'nach dem Ẓuhr'], ['nachmittag', 'nach dem ʿAṣr'], ['abend', 'nach dem Maghrib'], ['nacht', 'vor dem Schlafen']];
const oftenKnown = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105, 103];

export function setupPage(way, go) {
  const answers = {goal: state.profile.goal || 'auswendig', course: state.profile.course || currentCourse().id, minutes: minutesPerDay(), anchor: state.profile.anchor || 'offen', known: new Set(), juz: [...state.profile.juz || []]};
  let step = 0;
  const box = make('section', {class: 'setup'});
  const option = (chosen, onclick, name, info, mark) => make('button', {class: 'row choice', 'aria-pressed': String(chosen), onclick}, mark, make('span', {}, name, info && make('small', {}, info)), make('em', {}, chosen ? drawing('haken') : ''));
  const save = () => {
    if (answers.goal === 'verstehen') setPref('meaning', 'an');
    state.profile = {...state.profile, goal: answers.goal, course: answers.course, minutes: answers.minutes, anchor: answers.anchor, ...(answers.juz.length ? {juz: answers.juz} : {}), t: seconds()};
    if (answers.known.size) {
      addKnown([...answers.known]);
      setTick([...answers.known].map(n => wholeSura(suras[n - 1])), true); // „Kann ich schon“ ist dein eigener Haken.
    }
    renewPlan();
    saveState();
  };
  const steps = [
    () => ['Was ist dein Ziel?', 'Du kannst es jederzeit in den Einstellungen ändern.', make('div', {class: 'list'}, ...goals.map(([id, name, info, shape]) =>
      option(answers.goal === id, () => { answers.goal = id; draw(); }, name, info, icon(shape, 'c1'))))],
    () => ['Womit möchtest du anfangen?', 'Du kannst den Kurs jederzeit wechseln.', make('div', {class: 'list'}, ...courses.map(c =>
      option(answers.course === c.id, () => { answers.course = c.id; draw(); }, c.name, c.free ? c.info : c.info + ' ' + count(courseProgress(c).all, 'Lektion', 'Lektionen') + '.', icon('lernen', c.free ? 'c3' : 'c1'))),
      option(answers.course === 'juz', () => { answers.course = 'juz'; draw(); box.querySelector('.juzChoice').scrollIntoView({block: 'center'}); }, 'Bestimmte Juz', 'Such dir einen oder mehrere der 30 Teile des Qurans aus.', icon('lernen', 'c2')),
      answers.course === 'juz' && juzPicker(answers.juz, () => { box.querySelector('.setupButtons .action:last-child').disabled = !answers.juz.length; }))],
    () => ['Wie viel Zeit hast du am Tag?', 'Lieber wenig und jeden Tag als viel und selten.', make('div', {class: 'list'}, ...[[5, 'Kurz und knapp'], [10, 'Guter Rhythmus für den Anfang'], [15, 'Zügig'], [20, 'Ehrgeizig, bis zu zwei Lektionen am Tag'], [30, 'Intensiv, bis zu drei Lektionen am Tag']].map(([n, info]) =>
      option(answers.minutes === n, () => { answers.minutes = n; draw(); }, n + ' Minuten', info, icon('uhr', 'c2'))))],
    () => ['Wann passt es dir am besten?', 'Verknüpfe das Lernen mit etwas, das du sowieso jeden Tag tust. So wird es leichter zur Gewohnheit.', make('div', {class: 'list'}, ...anchors.map(([id, name]) =>
      option(answers.anchor === id, () => { answers.anchor = id; draw(); }, name, '', icon('uhr', 'c3'))))],
    () => ['Welche Suren kannst du schon?', 'Sie werden nicht neu gelernt, sondern kommen in den nächsten Tagen zur Kontrolle dran. Kannst du noch keine, tippe einfach auf Fertig.', make('div', {class: 'list wideList'}, ...[...new Set([...oftenKnown, ...(answers.course === 'juz' ? juzCourse(answers.juz) : courseById(answers.course)).units.filter(() => answers.course !== 'frei').filter(u => typeof u === 'number').slice(0, 37)])].map(n => suras[n - 1]).map(s => {
      const learned = isLearned(wholeSura(s));
      const chosen = learned || answers.known.has(s.number);
      const button = option(chosen, () => { if (!answers.known.delete(s.number)) answers.known.add(s.number); draw(); }, s.name, learned ? 'schon gelernt' : count(s.verses.length, 'Vers', 'Verse'), make('b', {}, String(s.number)));
      button.disabled = learned;
      return button;
    }))],
  ];
  const draw = () => {
    const [heading, text, content] = steps[step]();
    const last = step === steps.length - 1;
    box.replaceChildren(...[
      make('progress', {value: step + 1, max: steps.length, 'aria-label': 'Schritt ' + (step + 1) + ' von ' + steps.length}),
      step === 0 && make('nav', {class: 'switch', 'aria-label': 'Sprache'}, ...Object.entries(languages).map(([id, name]) =>
        make('a', {href: '#einrichten', lang: id, translate: false, 'aria-current': String(id === language), onclick: event => { event.preventDefault(); if (id !== language) { setPref('language', id); location.reload(); } }}, name))),
      make('h2', {tabIndex: -1}, heading), make('p', {class: 'note'}, text), content,
      make('div', {class: 'setupButtons'},
        step > 0 && make('button', {class: 'action secondary', onclick: () => { step--; draw(); window.scrollTo(0, 0); }}, 'Zurück'),
        make('button', {class: 'action', disabled: step === 1 && answers.course === 'juz' && !answers.juz.length, onclick: () => {
          if (last) { save(); go('#', true); return; }
          step++;
          draw();
          window.scrollTo(0, 0);
          box.querySelector('h2').focus({preventScroll: true});
        }}, last ? 'Fertig' : 'Weiter')),
    ].filter(Boolean));
  };
  draw();
  // Übersprungen zählt als ganz alte Angabe (t: 1). Kommt später dein Plan von einem anderen Gerät, gilt der.
  const skip = () => { state.profile = {...state.profile, t: state.profile.t || 1}; saveState(); go('#', true); };
  const links = make('p', {class: 'links'},
    hasAccounts && !isLinked() && make('button', {class: 'quiet', onclick: () => {
      box.replaceChildren(make('h2', {}, 'Anmelden'), make('p', {class: 'note'}, 'Dein Stand und dein Plan kommen dann aus deinem Konto.'),
        accountForm(() => { if (state.profile.t === undefined) { draw(); links.hidden = false; } else go('#', true); }),
        make('div', {class: 'setupButtons'}, make('button', {class: 'action secondary', onclick: () => { draw(); links.hidden = false; }}, 'Zurück')));
      links.hidden = true;
      window.scrollTo(0, 0);
    }}, 'Ich habe schon ein Konto'),
    make('button', {class: 'quiet', onclick: skip}, 'Überspringen'));
  return {title: 'Dein Plan', sub: 'In fünf kurzen Schritten', nodes: [box, links]};
}
