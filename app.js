// APP: Der Wegweiser. Er liest die Adresse und zeigt die passende Seite.
'use strict';

// 1. ADRESSEN: Alles nach dem # ist ein Weg, Stück für Stück durch / getrennt.
//    (leer)                         Start
//    #lernen                        alle Methoden
//    #lernen/luecken                Methode: alle Suren   (…/juz = alle Juz, …/juz-30 = ein Juz)
//    #lernen/luecken/114            Methode und Sure: alle Abschnitte
//    #lernen/luecken/114/1          Übung
//    #hoeren, #hoeren/114, #stand, #statistik, #notizen, #mehr
//    Eine Seite höher heißt: das letzte Stück weglassen. So funktioniert auch die Zurück-Geste.
function readAddress(hash) {
  const parts = hash.replace('#', '').split('/').filter(Boolean);
  const page = parts.shift() || 'start';
  const way = {page, base: '#' + page};
  if (page === 'lernen') {
    if (!parts.length) return way;
    way.method = methodById(parts.shift());
    if (!way.method) return null;
    way.base += '/' + way.method.id;
  }
  if (page === 'lernen' || page === 'hoeren') {
    if (/^juz/.test(parts[0])) {
      const text = parts.shift();
      way.juz = text === 'juz' ? 0 : Number(text.slice(4));
      if (text !== 'juz' && !juzStarts[way.juz - 1]) return null;
      way.juzTab = true;
    }
    if (parts.length) {
      way.sura = suras[parts.shift() - 1];
      if (!way.sura) return null;
      way.part = way.juz ? juzParts(way.juz).find(p => p.sura === way.sura) : {sura: way.sura, from: 1, to: way.sura.verses.length};
      if (!way.part) return null;
      way.suraPath = way.base + (way.juz ? '/juz-' + way.juz : '') + '/' + way.sura.number;
    }
    if (parts.length) {
      way.block = parts.shift() - 1;
      if (!(way.block >= 0 && way.block < blockCount(way.sura))) return null;
    }
  } else if (page === 'notizen') way.note = parts.splice(0).join('/');
  else if (!['start', 'stand', 'statistik', 'mehr'].includes(page)) return null;
  return parts.length ? null : way;
}
function pageAbove(hash) {
  const parts = hash.replace('#', '').split('/');
  const last = parts.pop();
  if (/^juz-/.test(last)) parts.push('juz');
  return '#' + parts.join('/');
}
// Alte Adressen aus früheren Versionen, z. B. aus Lesezeichen
function translateOld(hash) {
  const [, juz, number] = hash.match(/^#(?:juz-(\d+))?-?(?:sure-(\d+))?$/) || [];
  if (hash === '#suren') return '#lernen';
  if (hash === '#juz') return '#lernen/reihenfolge/juz';
  if (juz || number) return '#lernen/reihenfolge' + (juz ? '/juz-' + juz : '') + (number ? '/' + number : '');
  return '';
}

// 2. SEITE ZEIGEN
const trail = [];         // die Seiten, über die du hierher gekommen bist
const positions = {};     // wie weit du auf jeder Seite gescrollt hattest
let session = false;      // Gehst du gerade die fälligen Wiederholungen durch?
let replacing = false;
function route() {
  const hash = location.hash || '#';
  const way = readAddress(hash);
  if (!way) return location.replace(translateOld(hash) || '#');
  const old = trail[trail.length - 1];
  if (old !== undefined) positions[old] = window.scrollY;
  const back = trail.length > 1 && trail[trail.length - 2] === hash;
  if (back || replacing) trail.pop();
  if (trail[trail.length - 1] !== hash) trail.push(hash);
  replacing = false;
  stop();
  closeRound();
  const exercising = way.page === 'lernen' && way.block !== undefined;
  if (!exercising) session = false;
  show(way, hash, exercising);
  window.scrollTo(0, back ? positions[hash] || 0 : 0);
}
function show(way, hash, exercising) {
  const views = {start: showStart, stand: showState, statistik: showStatistics, mehr: () => ['view-mehr', 'Einstellungen und Hilfe'], notizen: showNotes, lernen: showLearn, hoeren: showListenPages};
  const [view, heading, sub = ''] = views[way.page](way);
  for (const section of document.querySelectorAll('main > section')) section.hidden = section.id !== view;
  element('bar').hidden = exercising || way.page === 'start';
  element('heading').textContent = heading;
  element('sub').textContent = sub;
  element('back').hidden = ['#lernen', '#stand', '#statistik', '#notizen'].includes(hash);
  element('tabs').hidden = exercising;
  for (const link of element('tabs').children) {
    if (link.dataset.page === way.page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = way.page === 'start' ? 'Verskarten' : heading + ' · Verskarten';
}
function goBack() {
  const above = session ? '#stand' : pageAbove(location.hash);
  if (trail[trail.length - 2] === above) history.back();
  else location.hash = above;
}
// Von Übung zu Übung ersetzen wir die Adresse. So führt „Zurück“ zur Liste und nicht durch jede Runde.
function goTo(hash, replace = false) {
  if (location.hash === hash) return route();
  replacing = replace;
  if (replace) location.replace(hash);
  else location.hash = hash;
}
function exercisePath(method, s, block) { return '#lernen/' + method.id + '/' + s.number + '/' + (block + 1); }
function openTask(task, method = taskMethod(task), replace = false) {
  goTo(exercisePath(method, task.sura, task.block), replace);
}
function taskMethod(task) {
  return methodById(recommend(task.entry ? task.entry.level : 0, blockSize(task.block, task.sura)));
}

// 3. START
loadSettings();
loadLearned();
takeOverOldProgress();
setupPlayer();
element('back').onclick = goBack;
element('close').onclick = goBack;
element('search').oninput = event => filterSuras(event.target.value);
element('export').onclick = exportBackup;
element('import').onchange = importBackup;
history.scrollRestoration = 'manual';
window.onhashchange = route;
// Liegt die App über Nacht offen, sollen die Seiten am nächsten Tag stimmen.
let shownDay = dayNumber();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || shownDay === dayNumber()) return;
  shownDay = dayNumber();
  if (!round && !playing && !element('noteText').offsetParent) route();
});
route();

// 4. OFFLINE: Den Helfer aus sw.js anmelden. Er speichert die Seite auf dem Gerät.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
