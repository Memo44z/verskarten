// BESONDERE VERSE: Verse und Suren, über die Hadithe etwas berichten. Eine Übersicht und zu jedem Eintrag eine eigene Seite.
import {treasures} from '../../daten/besondere.js';
import {badge, badgeLegend, badgeNote, gradeLevel, treasureLevel} from '../belege.js';
import {countGroups, courseById, courseProgress, currentCourse, isLearned, lessonsOf, nextLesson, nextReview, sectionTitle, unitPart, wholeSura} from '../lernen.js';
import {lessonTime, setProfile} from '../plan.js';
import {language} from '../sprache.js';
import {verseStart} from '../texte.js';
import {lessonPath, listenPath} from '../wege.js';
import {count, icon, make, minutesText, whenText} from '../werkzeug.js';
import {placeText, row, sealBox, sealMark, sealRule, strengthBar, thin} from './bausteine.js';

const partsOf = treasure => treasure.units.map(unitPart);
const lessonsIn = treasure => treasure.units.flatMap(lessonsOf);
const placeOf = part => part.to - part.from + 1 === part.sura.verses.length ? count(part.to, 'Vers', 'Verse') : placeText(part);

export const specialPage = (way, go) => way.treasure ? treasurePage(way.treasure) : overview(go);

// 1. ÜBERSICHT
function overview(go) {
  const course = courseById('besondere');
  const mine = currentCourse() === course;
  const {done, all} = courseProgress(course);
  const next = nextLesson(course);
  const line = treasure => {
    const lessons = lessonsIn(treasure);
    const learned = lessons.filter(isLearned).length;
    const item = row({
      href: '#besondere/' + treasure.id, mark: icon('stern', 'c5'),
      name: treasure.name, info: treasure.effect, badge: badge(treasureLevel(treasure)), end: learned ? learned + '/' + lessons.length : '›',
    });
    if (learned) item.append(thin(learned / lessons.length));
    item.append(sealMark(partsOf(treasure)));
    return item;
  };
  return {
    title: 'Besondere Verse', sub: 'Mit Hadithen und Quellen', nodes: [
      make('section', {class: 'panel'},
        make('p', {}, 'Über diese Verse und Suren berichten Hadithe Besonderes: Schutz, Heilung, Fürsprache. Alles davon kommt von Allah.'),
        make('div', {class: 'courseBar'}, thin(done / all), make('b', {}, done + ' von ' + count(all, 'Lektion', 'Lektionen'))),
        !mine ? make('button', {class: 'action wide', onclick: () => { setProfile({course: 'besondere'}); go('#'); }}, 'Als Kurs lernen')
          : next && make('a', {class: 'action wide', href: lessonPath(next)}, (done ? 'Weiter: ' : 'Starten: ') + placeText(next)),
        make('p', {class: 'note'}, mine ? 'Das ist dein Kurs. Jeden Tag kommt etwas davon in deinen Tagesplan.' : 'Als Kurs kommt jeden Tag etwas davon in deinen Tagesplan.'),
        make('p', {class: 'note'}, sealRule)),
      make('div', {class: 'list wideList'}, ...treasures.map(line)),
      make('details', {class: 'panel fold'}, make('summary', {}, 'Was die Etiketten bedeuten'), badgeLegend(['hasan', 'teils', 'inhalt'])),
      make('details', {class: 'panel fold'}, make('summary', {}, 'Warum fehlen Yā Sīn und Al-Ḥaschr?'),
        make('p', {}, 'Über sie gibt es sehr bekannte Hadithe: Yā Sīn als Herz des Quran (at-Tirmidhī 2887) und die letzten drei Verse von Al-Ḥaschr (at-Tirmidhī 2922). Fachleute stufen beide als schwach ein. Hier stehen nur Hadithe, die als authentisch (ṣaḥīḥ) oder gut (ḥasan) gelten.'),
        make('p', {}, 'Lernen lohnt sich natürlich trotzdem: Beide Suren findest du unter „Freies Lernen“.')),
    ],
  };
}

// 2. EIN EINTRAG: lernen, anhören, und was dazu berichtet wird
function treasurePage(treasure) {
  const parts = partsOf(treasure);
  const lessons = lessonsIn(treasure);
  const open = lessons.filter(lesson => !isLearned(lesson));
  const next = open[0] || lessons[0];
  const start = !open.length ? 'Noch einmal üben' : lessons.length === 1 ? 'Jetzt lernen' : (open.length < lessons.length ? 'Weiter: ' : 'Starten: ') + placeText(next);
  return {
    title: treasure.name, sub: parts.length === 1 ? placeOf(parts[0]) : parts.map(part => part.sura.name).join(' · '), nodes: [
      make('section', {class: 'panel'}, make('p', {}, treasure.effect),
        make('a', {class: 'action wide', href: lessonPath(next)}, start),
        make('p', {class: 'note'}, open.length ? (lessons.length > 1 ? count(open.length, 'Lektion', 'Lektionen') + ' offen · die nächste dauert etwa ' : 'Neu. Dauert etwa ') + minutesText(lessonTime(next)) : 'Alle Lektionen geübt. Die Wiederholungen kommen von selbst.'),
        make('p', {class: 'links'}, ...parts.map(part => make('a', {href: listenPath(part)}, parts.length === 1 ? 'Anhören und mitlesen' : part.sura.name + ' anhören'))),
        sealBox(parts)),
      make('h2', {class: 'below'}, treasure.related ? 'Ein Hadith dazu' : 'Was berichtet wird'),
      treasure.related && badgeNote('inhalt'),
      ...treasure.reports.map(reportBox),
      treasure.note && make('p', {class: 'note'}, treasure.note),
      lessons.length > 1 && make('details', {class: 'panel fold', open: lessons.length < 5}, make('summary', {}, count(lessons.length, 'Lektion', 'Lektionen')),
        make('div', {class: 'list'}, ...lessons.map(lessonRow))),
    ].filter(Boolean),
  };
}
function reportBox(report) {
  const {link, own = ''} = report;
  const quoted = !own.split(' ').includes(language); // wörtlich übersetzt oder in eigenen Worten?
  const text = report[language];
  const href = typeof link === 'number' ? 'https://hadeethenc.com/' + language + '/browse/hadith/' + link : 'https://sunnah.com/' + link;
  return make('figure', {class: 'panel report'}, make('h3', {}, report.when), badgeNote(gradeLevel(report.grade)),
    make('blockquote', {lang: language, translate: false}, !quoted ? text : language === 'tr' ? '“' + text + '”' : '„' + text + '“'),
    make('figcaption', {}, make('a', {href}, report.source), ' (' + report.grade + ')', !quoted && ' · ', !quoted && make('span', {}, 'in eigenen Worten')),
    make('details', {}, make('summary', {}, 'Arabischer Wortlaut'), make('p', {class: 'arabic', lang: 'ar', dir: 'rtl'}, report.ar)));
}
function lessonRow(lesson) {
  const due = nextReview(lesson);
  const learned = isLearned(lesson);
  const item = row({
    href: lessonPath(lesson), mark: make('b', {role: 'img', 'aria-label': learned ? 'geübt' : 'offen'}, learned ? '●' : '·'), className: 'step' + (learned ? ' done' : ''),
    name: lesson.sura.name + ', ' + sectionTitle(lesson), info: verseStart(lesson.sura, lesson.from),
  });
  Object.assign(item.children[1].children[0], {className: 'verse', lang: 'ar-Latn'});
  if (due !== null) { item.children[1].append(make('small', {}, 'Wiederholung ' + whenText(due))); item.append(strengthBar(countGroups(lesson))); }
  return item;
}
