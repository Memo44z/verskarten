// LERNEN: Der Kurs als Lernpfad, alle Methoden, Listen der Suren und Juz, Abschnitte einer Sure.
import {badgeNote} from '../belege.js';
import {juzLevels, juzNames, juzRanking} from '../../daten/juz.js';
import {methods, stages} from '../aufgaben.js';
import {closeWindow, openWindow, toast} from '../fenster.js';
import {groupOf} from '../gedaechtnis.js';
import {
  allCourses, countGroups, courseProgress, currentCourse, examPlaces, isFirm, isLearned, juzParts, juzStarts, lessonsOf, memoryOf, methodMark, mostNumbers,
  leavesOf, nextLesson, nextReview, pageParts, sealOf, sectionTitle, sectionsOf, suras, unitPart, versesOf, wholeSura,
} from '../lernen.js';
import {endCourse, endedCourse, lessonTime, setProfile} from '../plan.js';
import {hasStar, setStar, state} from '../speicher.js';
import {verseStart} from '../texte.js';
import {prefs, setPref} from '../vorlieben.js';
import {leafPath, lessonPath, listenPath, methodPath} from '../wege.js';
import {count, drawing, icon, make, minutesText, plain, whenText} from '../werkzeug.js';
import {methodIcon, partInfo, row, sealBox, sealMark, sealRule, strengthBar, thin} from './bausteine.js';
import {askForJuz, juzCard, juzLabel, juzLevel, juzName, juzTitle, knownBadge} from './juz.js';
import {noteList} from './notizen.js';

const tabs = active => make('nav', {class: 'switch', 'aria-label': 'Kurs oder Methoden'},
  make('a', {href: '#lernen', 'aria-current': String(active === 'kurs')}, 'Kurs'),
  make('a', {href: '#lernen/methoden', 'aria-current': String(active === 'methoden')}, 'Methoden'));

export function learnPage(way, go) {
  if (way.method) return !way.sura ? listPage(way) : sectionsPage(way);
  if (way.tab === 'methoden') return methodsPage();
  return coursePage(way.course || currentCourse(), go);
}

// 1. KURS: Jede Sure ist eine Station, jeder Stern eine Lektion.
function coursePage(course, go) {
  const mine = course === currentCourse();
  const current = nextLesson(course);
  const intro = courseHead(course, mine, go);
  const units = course.units.map((unit, i) => unitBlock(unit, i, current, course));
  if (course.free) return {title: 'Lernen', sub: mine ? 'Du lernst frei' : 'Kurs: ' + course.name, nodes: [tabs('kurs'), make('div', {class: 'courseGrid'}, intro, freePath(units))]};
  // Stationen, die am Anfang schon hinter dir liegen, werden eingeklappt, damit die aktuelle gleich zu sehen ist.
  const first = course.units.findIndex(unit => !lessonsOf(unit).every(isLearned));
  const ready = first < 0 ? units.length : first;
  const path = ready > 2 ? [make('details', {class: 'finished', open: first < 0}, make('summary', {}, make('span', {class: 'star full'}), count(ready, 'frühere Station', 'frühere Stationen')), ...units.slice(0, ready)), ...units.slice(ready)] : units;
  return {title: 'Lernen', sub: mine ? 'Dein Kurs: ' + course.name : 'Kurs: ' + course.name, nodes: [tabs('kurs'), make('div', {class: 'courseGrid'}, intro, make('div', {class: 'path'}, ...path))]};
}
// Kurs beenden, aber erst nach einer Rückfrage
export function askToEndCourse(go) {
  openWindow('Kurs beenden?',
    make('p', {}, 'Danach lernst du frei: Du suchst dir Suren und Methoden selbst aus, und der Tagesplan schreibt dir nichts Neues mehr vor.'),
    make('p', {class: 'note'}, 'Dein Fortschritt bleibt, und die Wiederholungen kommen weiter, damit du nichts vergisst. Den Kurs kannst du jederzeit fortsetzen.'),
    make('div', {class: 'stack'},
      make('button', {class: 'action', onclick: () => { endCourse(); closeWindow(); go('#'); toast('Du lernst jetzt frei.'); }}, 'Kurs beenden'),
      make('button', {class: 'action secondary', onclick: closeWindow}, 'Im Kurs bleiben')));
}
function courseHead(course, mine, go) {
  const {done, all} = courseProgress(course);
  const current = nextLesson(course);
  const choose = () => { setProfile({course: course.id}); go('#lernen'); };
  const ended = mine && endedCourse(); // Du lernst frei und hattest vorher einen Kurs.
  return make('section', {class: 'panel courseHead'},
    make('h2', {}, course.name), make('p', {}, course.info),
    course.free ? done > 0 && make('p', {class: 'note'}, count(done, 'Lektion', 'Lektionen') + ' gelernt')
      : make('div', {class: 'courseBar'}, thin(done / all), make('b', {}, done + ' von ' + count(all, 'Lektion', 'Lektionen'))),
    mine ? current && make('a', {class: 'action wide', href: lessonPath(current)}, (done ? 'Weiter: ' : 'Starten: ') + current.sura.name + ', ' + sectionTitle(current))
      : make('button', {class: 'action wide', onclick: choose}, 'Diesen Kurs lernen'),
    ended && make('button', {class: 'action secondary wide', onclick: () => { setProfile({course: ended.id}); go('#lernen'); }}, 'Kurs fortsetzen: ' + ended.name),
    make('p', {class: 'note'}, sealRule),
    course.id === 'besondere' && make('p', {class: 'links'}, make('a', {href: '#besondere'}, 'Was die Hadithe berichten')),
    mine && !course.free && make('p', {class: 'links'}, make('button', {class: 'quiet', onclick: () => askToEndCourse(go)}, 'Kurs beenden und frei lernen')),
    make('details', {}, make('summary', {}, 'Anderer Kurs'), make('div', {class: 'list'}, ...allCourses().filter(c => c !== course).map(c => {
      const p = courseProgress(c);
      return row({href: '#lernen/kurs/' + c.id, mark: icon('lernen', 'c1'), name: c.name, info: c.info, end: p.done ? p.done + '/' + p.all : '›'});
    }), row({onclick: () => askForJuz(() => go('#lernen')), mark: icon('lernen', 'c2'), name: 'Juz auswählen', info: 'Lerne einen oder mehrere der 30 Teile des Quran.'}))));
}
// Freies Lernen: alle 114 Suren zum Aussuchen. Angefangene stehen oben, dazu gibt es eine Suche.
function freePath(units) {
  const begun = suras.map(wholeSura).map(part => { const [fresh] = countGroups(part); return fresh > 0 && fresh < part.to; });
  const chosen = units.filter((_, i) => begun[i]);
  const rest = units.filter((_, i) => !begun[i]);
  const heading = make('h2', {class: 'below'}, 'Alle Suren');
  const empty = make('p', {class: 'note', hidden: true}, 'Keine Sure gefunden. Probiere die Nummer oder einen Teil des Namens.');
  const search = make('input', {type: 'search', 'aria-label': 'Sure suchen', placeholder: 'Suchen, z. B. Nas oder 114', autocomplete: 'off', oninput: () => {
    const query = plain(search.value);
    units.forEach((unit, i) => { unit.hidden = Boolean(query) && String(i + 1) !== query && !plain(suras[i].name).includes(query); });
    empty.hidden = units.some(unit => !unit.hidden);
  }});
  return make('div', {class: 'path'}, search, chosen.length > 0 && make('h2', {class: 'below'}, 'Angefangen'), ...chosen, chosen.length > 0 && heading, ...rest, empty);
}
const shifts = [0, 1, 1.6, 1, 0, -1, -1.6, -1]; // Der Weg schlängelt sich.
function unitBlock(unit, index, current, course) {
  const part = unitPart(unit);
  const lessons = lessonsOf(unit);
  const done = lessons.filter(isLearned).length;
  const here = Boolean(current) && current.sura === part.sura && current.from >= part.from && current.to <= part.to;
  const nodes = make('ol', {class: 'nodes'});
  const fill = () => {
    if (nodes.children.length) return;
    lessons.forEach((lesson, i) => {
      const learned = isLearned(lesson);
      const now = here && lesson === current;
      const kind = isFirm(lesson) ? 'firm' : learned ? 'done' : now ? 'now' : countGroups(lesson)[0] < lesson.to - lesson.from + 1 ? 'part' : '';
      const about = kind === 'firm' ? 'sitzt' : learned ? 'geübt' : now ? 'als Nächstes' : kind === 'part' ? 'angefangen' : 'offen';
      nodes.append(make('li', {style: '--shift:' + shifts[i % shifts.length]},
        make('button', {class: 'node ' + kind, 'aria-label': 'Lektion ' + (i + 1) + ': ' + sectionTitle(lesson) + ', ' + about, onclick: () => showLesson(lesson)},
          make('span', {class: 'star'}), sealOf([lesson]).level === 2 ? drawing('haken') : make('b', {}, String(i + 1))),
        make('small', {'aria-hidden': 'true'}, now ? make('strong', {}, 'Los geht’s') : sectionTitle(lesson))));
    });
    // Zum Schluss die ganze Sure am Stück
    if (typeof unit === 'number' && lessons.length > 1) {
      const all = wholeSura(part.sura);
      const ready = methodMark(all, 'ganze') > 0;
      nodes.append(make('li', {style: '--shift:0'},
        make('a', {class: 'node goal ' + (ready ? 'done' : ''), href: methodPath('ganze', all), 'aria-label': 'Ganze Sure am Stück aufsagen' + (ready ? ', geschafft' : '')}, make('span', {class: 'star'}), drawing('ganze')),
        make('small', {'aria-hidden': 'true'}, 'Ganze Sure')));
    }
  };
  // Nur die aktuelle Station ist offen, bei kurzen Kursen auch die nächste.
  const open = here || (course.units.length < 15 && index === course.units.findIndex(u => u === unit && !lessonsOf(u).every(isLearned)));
  const {level} = sealOf([part]);
  const box = make('details', {class: 'unit' + (here ? ' here' : '') + (level === 2 ? ' complete' : ''), open: here || (open && lessons.length < 4)},
    make('summary', {}, make('b', {class: 'number'}, level === 2 ? drawing('haken') : String(index + 1)),
      make('span', {}, part.name, make('small', {}, level === 2 ? 'Haken verdient' : level === 1 ? 'Einmal fehlerfrei' : done + ' von ' + count(lessons.length, 'Lektion', 'Lektionen'))), level < 1 && (lessons.length > 1 || done > 0) && thin(done / lessons.length)),
    nodes);
  box.addEventListener('toggle', () => { if (box.open) fill(); });
  if (box.open) fill();
  return box;
}
function showLesson(lesson) {
  const {sura: s} = lesson;
  const due = nextReview(lesson);
  const learned = isLearned(lesson);
  openWindow(s.name + ', ' + sectionTitle(lesson),
    make('ul', {class: 'verseDots'}, ...versesOf(lesson).map(verse => make('li', {}, make('i', {class: 'dot g' + groupOf(memoryOf(s, verse))}), make('b', {}, String(verse)), make('span', {class: 'verse', lang: 'ar-Latn'}, verseStart(s, verse, 7))))),
    make('p', {class: 'note'}, due === null ? 'Neu. Dauert etwa ' + minutesText(lessonTime(lesson)) : 'Nächste Wiederholung: ' + whenText(due)),
    make('div', {class: 'stack'},
      make('a', {class: 'action', href: lessonPath(lesson), onclick: closeWindow}, learned ? 'Lektion wiederholen' : 'Lektion starten'),
      make('a', {class: 'action secondary', href: listenPath(lesson), onclick: closeWindow}, 'Anhören')),
    make('p', {class: 'chips'}, ...methods.map(m => make('a', {class: 'chip', href: methodPath(m.id, m.id === 'ganze' ? {sura: s, from: lesson.from, to: s.verses.length} : lesson), onclick: closeWindow}, m.name))));
}

// ZWEI MODI: Lückentext und Reihenfolge haben oben einen Schalter. part = Stück in der Adresse für den zweiten Modus
const modes = {
  luecken: {pref: 'gaps', part: 'buch', first: 'einfach', on: way => way.book, names: ['Einfach', 'Realistisch'], notes: [
    'Ein Vers mit einem fehlenden Wort, dazu vier Antworten.',
    'Eine leere Buchseite wie im Mushaf. Vers für Vers erscheint der Text, du füllst die Lücken.']},
  reihenfolge: {pref: 'order', part: 'nummer', first: 'karten', on: way => way.numbers, names: ['Karten sortieren', 'Versnummer'], notes: [
    'Die Verse liegen durcheinander, du tippst sie der Reihe nach an.',
    '„Welches ist Vers 5?“ Du suchst den richtigen Vers der Sure aus. Fehler verschlechtern deinen Lernstand nicht.']},
};
// rest = was in der Adresse danach kommt, zum Beispiel /114
function modeSwitch(way, rest = '') {
  const mode = way.method && modes[way.method.id];
  if (!mode) return null;
  const second = Boolean(mode.on(way));
  setPref(mode.pref, second ? mode.part : mode.first);
  const base = '#lernen/' + way.method.id;
  return make('div', {class: 'mode'}, make('nav', {class: 'switch', 'aria-label': 'Modus'},
    make('a', {href: base + rest, 'aria-current': String(!second)}, mode.names[0]),
    make('a', {href: base + '/' + mode.part + rest, 'aria-current': String(second)}, mode.names[1])),
  make('p', {class: 'note'}, mode.notes[second ? 1 : 0]));
}
// Unter welchem Namen steht im Lernstand, was hier schon geübt ist?
const markName = way => way.numbers ? 'nummer' : way.method.id;

// 2. METHODEN: jede einzeln, von leicht nach schwer
// Lückentext und Reihenfolge öffnen gleich den Modus, den du zuletzt benutzt hast.
export const methodHome = id => '#lernen/' + id + (modes[id] && prefs[modes[id].pref] === modes[id].part ? '/' + modes[id].part : '');
// Eine Zeile mit Stern daneben. Alles mit Stern steht auf der Startseite.
function withStar(id, name, line) {
  const button = make('button', {class: 'starButton', 'aria-label': name + ' auf der Startseite zeigen', onclick: () => {
    setStar(id, !hasStar(id));
    show();
    toast(hasStar(id) ? name + ' steht jetzt auf der Startseite.' : name + ' steht nicht mehr auf der Startseite.');
  }}, drawing('favorit'));
  const show = () => button.setAttribute('aria-pressed', String(hasStar(id)));
  show();
  return make('div', {class: 'starRow'}, line, button);
}
function methodsPage() {
  const learnedWith = id => suras.reduce((sum, s) => sum + sectionsOf(s).filter(section => methodMark(section, id)).length, 0);
  return {
    title: 'Lernen', sub: 'Alle Methoden einzeln', nodes: [tabs('methoden'), make('p', {class: 'note starHint'}, drawing('favorit'), 'Tippe auf einen Stern, dann steht die Methode auf deiner Startseite.'), make('div', {class: 'stages'}, ...stages.map((stage, i) =>
      make('section', {}, make('h2', {}, stage.name), make('p', {class: 'note'}, stage.info), make('div', {class: 'list'}, ...methods.filter(m => m.stage === i).map(m => {
        const n = Object.keys(state.verses).length ? learnedWith(m.id) : 0;
        return withStar(m.id, m.name, row({href: methodHome(m.id), mark: methodIcon(m.id), name: m.name, info: m.info, end: n ? n + ' geübt' : '›'}));
      }), i === 2 && withStar('pruefung', 'Prüfung', examRow())))))],
  };
}

// Die Prüfung mischt alles, was du schon gelernt hast.
export function examRow() {
  const ready = examPlaces().length;
  return row({href: ready ? '#pruefung' : '#lernen', mark: icon('pruefung', 'c1'), name: 'Prüfung', info: ready ? 'Wie beim Lehrer: ab einer zufälligen Stelle weitersagen' : 'Sobald du zwei Verse hintereinander gelernt hast'});
}

// 3. LISTE aller Suren und Juz, für jede Methode und fürs Anhören
const lastSearch = {};
// Die Juz von leicht bis schwer, in fünf Stufen mit Begründung
const rankedJuz = juzLine => [badgeNote('eigen'), make('p', {class: 'note'}, 'Schwer macht einen Juz nicht seine Länge, sondern lange Verse und ähnliche Stellen. Was du oft hörst, ist für dich leichter. Hat deine Lehrkraft eine andere Reihenfolge, nimm ihre.'),
  ...juzLevels.flatMap(level => [make('h2', {class: 'below'}, level.name), make('p', {class: 'note'}, level.why), make('div', {class: 'list wideList'}, ...level.list.map(juz => juzLine(juz, {level: false})))])];
export function listPage(way) {
  const {method} = way;
  const name = method ? method.name : 'Anhören';
  const line = (href, number, label, info, parts) => {
    const mark = make('b', {}, String(number));
    if (!method) return row({href, mark, name: label, info});
    const marks = parts.flatMap(part => sectionsOf(part.sura).filter(x => x.to >= part.from && x.from <= part.to).map(x => methodMark(x, markName(way))));
    const done = marks.filter(Boolean).length;
    const item = row({href, mark, name: label, info, end: !done ? '›' : done + '/' + marks.length + (marks.every(m => m === 2) ? ' ★' : '')});
    if (done) item.append(thin(done / marks.length));
    return item;
  };
  const suraLine = (part, info, base) => { const item = line(base + '/' + part.sura.number, part.sura.number, part.sura.name, info, [part]); item.append(sealMark([part])); return item; };
  const list = make('div', {class: 'list wideList'});
  if (way.juz) {
    list.append(...juzParts(way.juz).map(part => suraLine(part, 'Verse ' + part.from + '–' + part.to, way.base + '/juz-' + way.juz)));
    return {title: juzTitle(way.juz), sub: name, nodes: [modeSwitch(way, '/juz-' + way.juz), juzCard(way.juz), list].filter(Boolean)};
  }
  const juzLine = (juz, {level = true} = {}) => {
    const parts = juzParts(juz);
    const {known} = juzNames[juz - 1];
    const item = line(way.base + '/juz-' + juz, juz, known ? juzTitle(juz) : ['Juz ' + juz, ' · ', juzLabel(juz)], count(parts.length, 'Sure', 'Suren') + ' · ab ' + parts[0].sura.name + ' ' + parts[0].from, parts);
    item.children[1].append(make('span', {class: 'badges'}, known && knownBadge(), level && juzLevel(juz)));
    return item;
  };
  const switcher = make('nav', {class: 'switch', 'aria-label': 'Suren oder Juz'},
    make('a', {href: way.base, 'aria-current': String(!way.juzTab)}, 'Suren'), make('a', {href: way.base + '/juz', 'aria-current': String(Boolean(way.juzTab))}, 'Juz'));
  const page = {title: name, sub: method ? method.info : 'Wähle eine Sure oder ein Juz'};
  const switched = modeSwitch(way, way.juzTab ? '/juz' : '');
  if (way.juzTab) {
    const box = make('div', {});
    const buttons = [['nummer', 'Von 1 bis 30'], ['rang', 'Leicht bis schwer']].map(([id, label]) => make('button', {type: 'button', onclick: () => { setPref('juz', id); show(); }, data: {id}}, label));
    const show = () => {
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === prefs.juz)));
      box.replaceChildren(...(prefs.juz === 'rang' ? rankedJuz(juzLine) : [
        make('p', {class: 'note'}, 'Ein Juz heißt nach seinen ersten Wörtern. Die meisten sagen einfach die Nummer. Nur ein paar Namen kennt fast jeder.'),
        make('div', {class: 'list wideList'}, ...juzStarts.map((_, i) => juzLine(i + 1)))]));
    };
    show();
    return {...page, nodes: [switched, switcher, make('div', {class: 'switch', role: 'group', 'aria-label': 'Reihenfolge der Juz'}, ...buttons), box].filter(Boolean)};
  }
  const empty = make('p', {class: 'note'}, 'Keine Sure gefunden. Probiere die Nummer oder einen Teil des Namens.');
  const show = () => {
    const query = plain(search.value);
    lastSearch[way.base] = search.value;
    const found = suras.filter(s => !query || String(s.number) === query || plain(s.name).includes(query));
    // Auch „Amma“ oder „Juz 30“ findet etwas.
    const asJuz = query.length < 3 ? [] : juzRanking.filter(juz => ['juz ' + juzName(juz), juzName(juz) + ' cüzü', 'juz ' + juz].some(text => plain(text).startsWith(query))).sort((a, b) => a - b);
    list.replaceChildren(...asJuz.map(juz => juzLine(juz)), ...found.map(s => suraLine(wholeSura(s), count(s.verses.length, 'Vers', 'Verse'), way.base)));
    empty.hidden = found.length + asJuz.length > 0;
  };
  const search = make('input', {type: 'search', value: lastSearch[way.base] || '', 'aria-label': 'Sure suchen', placeholder: 'Suchen, z. B. Nas oder 114', autocomplete: 'off', oninput: () => show()});
  show();
  return {...page, nodes: [switched, switcher, search, list, empty].filter(Boolean)};
}

// 4. ABSCHNITTE einer Sure, wie die Lektionen in einem Lernheft
function sectionsPage(way) {
  const {method, sura: s, part, suraPath} = way;
  if (prefs.method !== method.id) setPref('method', method.id);
  const whole = method.id === 'ganze';
  // Im Buch wird nach Seiten geübt, sonst nach Abschnitten.
  const sections = way.book ? leavesOf(s, part.from, part.to) : sectionsOf(s).filter(x => x.to >= part.from && x.from <= part.to);
  const title = x => way.book ? 'Seite ' + x.page : sectionTitle(x);
  const shared = way.book ? sections.filter(x => pageParts(x.page).length > 1) : []; // Seiten, auf denen noch andere Suren stehen
  const all = way.numbers && {sura: s, from: part.from, to: part.to}; // „Versnummer“ fragt am liebsten durch die ganze Sure.
  const open = sections.find(x => !methodMark(x, markName(way)));
  const next = all || (whole ? {sura: s, from: part.from, to: s.verses.length} : open || sections[0]);
  const done = sections.filter(x => methodMark(x, markName(way))).length;
  const notes = noteList().filter(note => note.sura === s.number).length;
  const range = x => '/' + x.from + '-' + (whole ? s.verses.length : x.to);
  return {
    title: s.name, sub: method.name + ' · ' + (part.from > 1 || part.to < s.verses.length ? 'Verse ' + part.from + '–' + part.to : count(s.verses.length, 'Vers', 'Verse')),
    nodes: [
      modeSwitch(way, suraPath.slice(way.base.length)),
      make('section', {class: 'panel'}, make('div', {class: 'lead'}, methodIcon(method.id), make('p', {}, (way.numbers ? 'Wissen, welcher Vers welche Nummer hat' : method.info) + '.', make('br'), make('b', {}, done + ' von ' + (way.book ? count(sections.length, 'Seite', 'Seiten') : count(sections.length, 'Abschnitt', 'Abschnitten')) + ' geübt'))),
        thin(done / sections.length),
        make('a', {class: 'action wide', href: suraPath + range(next)}, all ? 'Starten: ' + (all.to - all.from >= mostNumbers ? mostNumbers + ' zufällige Verse' : part.to - part.from + 1 < s.verses.length ? sectionTitle(all) : 'Ganze Sure') : whole ? (next.from === 1 ? 'Von Anfang an aufsagen' : 'Ab Vers ' + next.from + ' aufsagen') : (done && open ? 'Weiter: ' : 'Starten: ') + title(next)),
        make('p', {class: 'links'}, make('a', {href: '#hoeren/' + s.number}, 'Vorher anhören'), make('a', {href: '#notizen/sure-' + s.number}, notes ? 'Notizen (' + notes + ')' : 'Notizen')),
        sealBox([part])),
      whole && make('p', {class: 'note'}, 'Du sagst alles bis zum Ende der Sure am Stück auf. Wähle, wo du anfängst. Aufhören kannst du jederzeit.'),
      make('div', {class: 'list wideList'}, ...sections.map(x => {
        const mark = methodMark(x, markName(way));
        const due = nextReview(x);
        const item = row({
          href: suraPath + range(x), mark: make('b', {'aria-label': ['offen', 'geübt', 'fehlerfrei'][mark], role: 'img'}, ['·', '●', '★'][mark]), className: 'step' + (mark ? ' done' : ''),
          name: whole ? 'Ab Vers ' + x.from : way.book ? title(x) + ' · ' + sectionTitle(x) : sectionTitle(x), info: verseStart(s, x.from),
        });
        item.children[1].append(make('small', {}, due === null ? 'Neu' : partInfo(x) + ' gelernt · Wiederholung ' + whenText(due)));
        Object.assign(item.children[1].children[0], {className: 'verse', lang: 'ar-Latn'});
        if (due !== null) item.append(strengthBar(countGroups(x)));
        return item;
      })),
      shared.length > 0 && make('h2', {class: 'below'}, 'Ganze Seite mit allen Suren'),
      shared.length > 0 && make('div', {class: 'list wideList'}, ...shared.map(x => row({href: leafPath(x.page), mark: make('b', {}, String(x.page)), name: 'Seite ' + x.page, info: pageParts(x.page).map(p => p.sura.name).join(', ')}))),
    ].filter(Boolean),
  };
}
