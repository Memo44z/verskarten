// HEUTE: Die Startseite mit Serie, Tagesplan, Kurs und allen Bereichen.
import {badge, gradeLevel} from '../belege.js';
import {duas} from '../../daten/duas.js';
import {hadiths} from '../../daten/hadithe.js';
import {quotes} from '../../daten/worte.js';
import {currentCourse, courseProgress, dayTotals, dueVerses, examPlaces, nextLesson, sectionTitle, streak, suras, totals} from '../lernen.js';
import {bonusTask, describeTask, isDone, mainTasks, nextTask, report, todaysPlan} from '../plan.js';
import {unfinishedRun} from '../runde.js';
import {methodById, methods} from '../aufgaben.js';
import {reciters} from '../anhoeren.js';
import {saveState, starred, state} from '../speicher.js';
import {language, locale} from '../sprache.js';
import {isLinked, lastSync, sync, syncNow, watchSync} from '../abgleich.js';
import {openWindow, toast} from '../fenster.js';
import {hasAccounts} from '../konto.js';
import {hideHint, isHidden, prefs} from '../vorlieben.js';
import {listenPath} from '../wege.js';
import {canInstall, install, isAppleMobile, isInstalled} from '../geraet.js';
import {count, dayName, dayNumber, drawing, hijriDate, icon, make, minutesText, shortDay, sum} from '../werkzeug.js';
import {dueNames, knownNames} from '../namen.js';
import {dueSigns, lessons, readingDone} from '../schrift.js';
import {noteList} from './notizen.js';
import {methodIcon, row, thin} from './bausteine.js';
import {accountForm} from './konto.js';
import {methodHome} from './lernen.js';

export function todayPage(way, go) {
  const today = dayNumber();
  // Sind alle Wiederholungen auf anderem Weg erledigt worden, gilt die Aufgabe als geschafft.
  if (!dueVerses().length && report('wiederholen', Infinity).length) saveState();
  const plan = todaysPlan();
  return {
    title: 'Heute', bare: true,
    nodes: [
      hero(today),
      make('div', {class: 'home'},
        make('div', {class: 'homeMain'}, setupHint(go) || accountHint(go) || deviceHint(go), resumeCard(), starCard(), planCard(plan), courseCard()),
        areas(today, plan)),
    ],
  };
}

// 1. KOPF: Gruß, Datum, Serie, ein Vers oder Hadith und die Woche
function hero(today) {
  const {days, shields, saved} = streak();
  const monday = today - (new Date(today * 86400000).getUTCDay() + 6) % 7;
  const week = Array.from({length: 7}, (_, i) => monday + i).map(day => {
    const d = dayTotals(day);
    const kind = d.plan ? 'full' : d.rounds ? 'some' : saved.includes(day) ? 'saved' : '';
    const label = dayName(day, {weekday: 'long'}) + ': ' + (day > today ? 'kommt noch' : d.plan ? 'Tagesplan geschafft' : d.rounds ? 'geübt' : saved.includes(day) ? 'Schutztag' : 'nicht geübt');
    return make('li', {class: day === today ? 'today' : ''}, make('span', {class: 'star ' + kind, role: 'img', 'aria-label': label}), make('small', {'aria-hidden': 'true'}, shortDay(day)));
  });
  const hijri = prefs.hijri !== 'aus' && hijriDate(today, Number(prefs.hijri));
  return make('header', {class: 'hero' + (isLinked() ? ' linked' : '')},
    isLinked() && cloud(),
    make('a', {class: 'gear', href: '#mehr', 'aria-label': 'Einstellungen und Hilfe'}, drawing('mehr')),
    make('p', {class: 'date'}, make('span', {}, dayName(today, {weekday: 'long', day: 'numeric', month: 'long'})), ' ', hijri && make('span', {class: 'hijri'}, hijri)),
    make('h1', {}, 'As-salāmu ʿalaikum'),
    make('div', {class: 'streak'}, drawing('flamme'),
      make('p', {}, make('b', {}, days ? count(days, 'Tag', 'Tage') + ' in Folge' : 'Heute beginnt deine Serie'),
        make('span', {}, shields ? count(shields, 'Schutztag', 'Schutztage') + ' in Reserve' : 'Eine Runde am Tag genügt'))),
    prefs.quote === 'an' && quoteBox(today),
    make('ul', {class: 'week', 'aria-label': 'Diese Woche'}, ...week));
}
// Die Wolke oben: Ist alles in deinem Konto? Ein Tipp gleicht sofort ab.
function cloud() {
  const button = make('button', {class: 'gear cloud', onclick: async () => {
    await syncNow();
    toast(sync.status === 'bereit' ? 'Alles abgeglichen.' : sync.message || 'Der Abgleich hat nicht geklappt.');
  }}, drawing('wolke'), make('i', {}));
  const show = () => {
    button.dataset.status = sync.status;
    button.setAttribute('aria-label', 'Jetzt abgleichen');
    button.title = lastSync() ? new Date(lastSync()).toLocaleString(locale) : '';
  };
  watchSync(show);
  show();
  return button;
}
// Jeden Tag um 0:00 Uhr kommt der nächste. Mit dem Pfeil oder durch Wischen blätterst du selbst.
function quoteBox(today) {
  let at = today % quotes.length;
  const text = make('blockquote', {'aria-live': 'polite'});
  const source = make('span', {});
  const show = () => {
    const q = quotes[at];
    const s = suras[q.sura - 1];
    text.replaceChildren(make('p', {class: 'arabic', lang: 'ar', dir: 'rtl'}, q.ar), make('p', {lang: language, translate: false}, q.hadith ? (language === 'tr' ? '“' + q.tr + '”' : '„' + q.de + '“') : q[language]));
    source.replaceChildren(...(q.hadith && gradeLevel(q.grade)
      ? ['Hadith, ', make('a', {href: 'https://hadeethenc.com/' + language + '/browse/hadith/' + q.hadith}, q.source), q.excerpt ? ', Auszug' : '', ' ', badge(gradeLevel(q.grade))]
      : q.hadith
      ? ['Hadith, ', make('a', {href: 'https://hadeethenc.com/' + language + '/browse/hadith/' + q.hadith}, q.source), ' (' + q.grade + ')' + (q.excerpt ? ', Auszug' : '')]
      : ['Quran, ', make('a', {href: listenPath({sura: s, from: q.verse, to: q.verse})}, s.name + ' ' + q.sura + ':' + q.verse)]));
  };
  show();
  const turn = step => { at = (at + step + quotes.length) % quotes.length; show(); };
  const box = make('figure', {class: 'quote-day'}, text, make('figcaption', {}, source,
    make('button', {class: 'round', 'aria-label': 'Nächster Vers oder Hadith', onclick: () => turn(1)}, drawing('weiter'))));
  // Wischen: nach links der nächste, nach rechts der vorige. Fast senkrechte Bewegungen sind normales Scrollen.
  let from = null;
  box.addEventListener('touchstart', event => { from = event.touches.length === 1 ? event.touches[0] : null; }, {passive: true});
  box.addEventListener('touchend', event => {
    if (!from) return;
    const [across, down] = [event.changedTouches[0].clientX - from.clientX, event.changedTouches[0].clientY - from.clientY];
    from = null;
    if (Math.abs(across) > 45 && Math.abs(across) > 1.5 * Math.abs(down)) turn(across < 0 ? 1 : -1);
  }, {passive: true});
  return box;
}

// 2. HINWEISE: Jeder lässt sich wegtippen und kommt dann nicht wieder.
function hint(id, shape, heading, text, label, action) {
  return !isHidden(id) && make('section', {class: 'panel hintCard'}, icon(shape, 'c3'),
    make('div', {}, make('h2', {}, heading), make('p', {}, text), make('div', {class: 'inline'},
      make('button', {class: 'action small', onclick: action}, label),
      make('button', {class: 'quiet', onclick: event => { hideHint(id); event.currentTarget.closest('.hintCard').remove(); }}, 'Später'))));
}
const setupHint = go => state.profile.t === undefined && hint('einrichten', 'lernen', 'Dein Plan in einer Minute',
  'Wähle deinen Kurs und deine Lernzeit. Suren, die du schon kannst, überspringst du.', 'Einrichten', () => go('#einrichten'));
const accountHint = go => hasAccounts && !isLinked() && state.profile.t !== undefined && hint('konto', 'wolke', 'Überall derselbe Stand',
  'Melde dich auf Handy und PC mit demselben Konto an. Dann gleicht sich dein Stand von selbst ab, in der App und im Browser.', 'Anmelden',
  () => openWindow('Dein Konto', accountForm(() => go('#'))));
function deviceHint(go) {
  if (!Object.keys(state.verses).length) return null; // Es gibt noch nichts zu sichern.
  if (isAppleMobile() && !isInstalled()) return hint('ablegen', 'geraet', 'Sichere deinen Stand', 'Safari löscht Daten von Seiten, die du länger nicht besuchst. Als App auf dem Home-Bildschirm bleibt dein Stand erhalten.', 'So geht es', () => go('#mehr'));
  return canInstall() && hint('installieren', 'geraet', 'Als App installieren', 'Verskarten startet dann mit einem Klick und läuft auch offline.', 'Installieren', install);
}
function resumeCard() {
  const run = unfinishedRun();
  return run && row({href: run.hash, mark: icon('weiter', 'c1'), name: 'Weitermachen', info: run.title + ' · ' + run.done + ' von ' + run.total, className: 'resume'});
}

// DEINE METHODEN: alles, was du unter „Methoden“ mit einem Stern markiert hast
function starCard() {
  const chosen = starred().filter(id => methodById(id) || id === 'pruefung');
  const heading = make('h2', {}, drawing('favorit'), make('span', {}, 'Deine Methoden'));
  if (!chosen.length) {
    return currentCourse().free && make('section', {class: 'panel stars'}, heading, make('p', {class: 'note'}, 'Gib deinen liebsten Methoden einen Stern, dann stehen sie hier.'),
      make('a', {class: 'action secondary wide', href: '#lernen/methoden'}, 'Methoden aussuchen'));
  }
  return make('section', {class: 'panel stars'}, make('div', {class: 'planHead'}, heading, make('a', {href: '#lernen/methoden'}, 'Ändern')),
    make('div', {class: 'starGrid'}, ...chosen.map(id => id === 'pruefung'
      ? make('a', {class: 'starLink', href: examPlaces().length ? '#pruefung' : '#lernen'}, icon('pruefung', 'c1'), make('b', {}, 'Prüfung'))
      : make('a', {class: 'starLink', href: methodHome(id)}, methodIcon(id), make('b', {}, methodById(id).name)))));
}

// 3. TAGESPLAN
function planCard(plan) {
  const tasks = mainTasks(plan);
  const bonus = bonusTask(plan);
  const next = nextTask(plan);
  const done = tasks.filter(isDone).length;
  const left = sum(tasks.filter(t => !isDone(t)).map(t => describeTask(t).time));
  const line = task => {
    const about = describeTask(task);
    const ready = isDone(task);
    const some = task.have > 0 && !ready && task.goal > 1 && task.id !== 'wiederholen';
    return make('li', {class: ready ? 'ready' : task === next ? 'next' : ''},
      make(about.hash ? 'a' : 'div', {class: 'task', href: about.hash || undefined},
        ready ? make('span', {class: 'icon done', 'aria-hidden': 'true'}, drawing('haken')) : icon(about.icon, about.color),
        make('span', {}, make('b', {}, about.name), make('small', {}, about.info + (some ? ' · ' + task.have + ' von ' + task.goal : ''))),
        make('em', {}, ready ? 'geschafft' : about.time ? minutesText(about.time) : '')));
  };
  return make('section', {class: 'panel plan'},
    make('div', {class: 'planHead'}, make('h2', {}, 'Dein Tagesplan'), make('span', {class: 'note'}, done + ' von ' + tasks.length)),
    thin(tasks.length ? done / tasks.length : 0),
    make('ol', {class: 'tasks'}, ...tasks.map(line)),
    next ? make('a', {class: 'action wide', href: describeTask(next).hash}, (done ? 'Weiter: ' : 'Los geht’s: ') + describeTask(next).name + ' · ' + minutesText(left))
      : make('p', {class: 'success'}, make('span', {class: 'star full'}), 'Alles geschafft für heute. Möge Allah es dir leicht machen!'),
    !next && !currentCourse().free && nextLesson() && make('a', {class: 'action secondary wide', href: describeTask({id: 'neu', goal: 1, have: 0}).hash}, 'Noch eine Lektion'),
    bonus && make('ol', {class: 'tasks bonus'}, line(bonus)));
}

// 4. KURS
function courseCard() {
  const course = currentCourse();
  const {done, all} = courseProgress(course);
  const lesson = nextLesson(course);
  return make('a', {class: 'panel course', href: '#lernen'}, icon('lernen', 'c1'),
    make('span', {}, make('small', {}, course.free ? 'Ohne Kurs' : 'Dein Kurs'), make('b', {}, course.name), make('small', {}, lesson ? 'Als Nächstes: ' + lesson.sura.name + ', ' + sectionTitle(lesson) : course.free ? 'Such dir eine Sure aus' : 'Kurs geschafft!'), !course.free && thin(done / all)),
    make('em', {}, course.free ? '›' : done + '/' + all));
}

// 5. BEREICHE
function areas(today) {
  const due = dueVerses().length;
  const known = 6236 - totals()[0];
  const d = dayTotals(today);
  const notes = noteList().length;
  const letters = dueSigns().length;
  const read = readingDone();
  const namesDue = dueNames().length;
  const namesKnown = knownNames().length;
  const tile = (href, shape, color, heading, info) => make('a', {class: 'tile ' + color, href}, icon(shape, color), make('b', {}, heading), make('small', {}, info));
  return make('nav', {class: 'tiles', 'aria-label': 'Bereiche'},
    tile('#lernen/methoden', 'lernen', 'c1', 'Lernmethoden', methods.length + ' Wege zu üben'),
    tile('#besondere', 'stern', 'c5', 'Besondere Verse', 'Mit Hadithen'),
    tile('#schrift', 'schrift', 'c3', 'Arabisch lesen', letters ? letters + ' wiederholen' : read ? read + ' von ' + lessons.length : 'Ab Alif'),
    tile('#hadithe', 'hadith', 'c4', 'Hadithe', hadiths.length + ' mit Beleg'),
    tile('#duas', 'dua', 'c1', 'Duas', duas.length + ' mit Quelle'),
    tile('#namen', 'favorit', 'c2', 'Allahs 99 Namen', namesDue ? namesDue + ' wiederholen' : namesKnown ? namesKnown + ' gelernt' : 'Mit Bedeutung'),
    tile('#stand', 'stand', 'c3', 'Aktueller Stand', due ? count(due, 'Vers wartet', 'Verse warten') : known ? count(known, 'Vers', 'Verse') + ' gelernt' : 'Wo du gerade stehst'),
    tile('#statistik', 'statistik', 'c2', 'Statistik', d.answers ? 'Heute ' + count(d.answers, 'Aufgabe', 'Aufgaben') : 'Tage, Treffer, Ziele'),
    tile('#notizen', 'notizen', 'c4', 'Notizen', notes ? count(notes, 'Notiz', 'Notizen') : 'Merkhilfen aufschreiben'),
    tile('#hoeren', 'hoeren', 'c5', 'Anhören', reciters.length + ' Rezitationen'));
}
