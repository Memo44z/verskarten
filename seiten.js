// SEITEN: Start, Lernen, Listen, Aktueller Stand, Ergebnis und Einstellungen.
// Jede Funktion füllt ihre Seite und gibt zurück: [id der Seite, Überschrift, Unterzeile]
'use strict';

// 1. START
function showStart() {
  const today = learned.days[dayNumber()] || {verses: 0};
  const due = dueSections().length;
  const days = streak();
  const practiced = suras.reduce((sum, s) => sum + s.verses.length - verseGroups(s)[0], 0);
  element('goalRing').style.setProperty('--part', Math.min(1, today.verses / settings.goal));
  element('goalNumber').textContent = today.verses;
  element('goalText').textContent = today.verses >= settings.goal ? 'Tagesziel geschafft' : 'von ' + settings.goal + ' Versen heute';
  element('streakText').textContent = days ? count(days, 'Tag', 'Tage') + ' in Folge' : 'Schön, dass du da bist';
  const tile = (href, name, color, heading, info) => make('a', {class: 'tile ' + color, href}, icon(name, color), make('b', {}, heading), make('small', {}, info));
  element('tiles').replaceChildren(
    tile('#lernen', 'lernen', 'c1', 'Lernen', methods.length + ' Lernmethoden für alle Suren und Juz'),
    tile('#stand', 'stand', 'c3', 'Aktueller Stand', due ? count(due, 'Wiederholung wartet', 'Wiederholungen warten') : practiced ? count(practiced, 'Vers', 'Verse') + ' geübt' : 'Wo du gerade stehst'),
    tile('#statistik', 'statistik', 'c2', 'Statistik', today.verses ? 'Heute ' + count(today.verses, 'Vers', 'Verse') : 'Tage, Treffer, Ziele'),
    tile('#notizen', 'notizen', 'c4', 'Notizen', notes.length ? count(notes.length, 'Notiz', 'Notizen') : 'Merkhilfen aufschreiben'),
    tile('#hoeren', 'hoeren', 'c5', 'Anhören', reciters.length + ' Rezitationen'));
  const task = nextTask(lastSura());
  element('next').hidden = !task;
  if (task) element('next').replaceChildren(taskRow(task, task.entry ? 'Jetzt wiederholen' : 'Als Nächstes neu'));
  return ['view-start', 'Verskarten'];
}
// Eine Zeile, die direkt eine Übung öffnet.
function taskRow(task, label) {
  const method = taskMethod(task);
  return make('button', {class: 'row', onclick: () => { session = Boolean(task.entry) && task.entry.due <= dayNumber(); openTask(task, method); }},
    icon(method.id, colorOf(method)), make('span', {}, task.sura.name + ' · ' + title(task.block, task.sura), make('small', {}, label + ' · ' + method.name)), make('em', {}, '›'));
}

// 2. LERNEN: erst die Methode, dann Sure oder Juz, dann der Abschnitt
function showLearn(way) {
  if (!way.method) return showMethods();
  if (settings.method !== way.method.id) { settings.method = way.method.id; writeStore(settingsKey, settings); }
  if (!way.sura) return showList(way);
  if (way.block === undefined) return showSections(way);
  const {method, sura: s, block} = way;
  try { localStorage.setItem(lastSuraKey, s.id); } catch {}
  element('exerciseName').textContent = method.name;
  element('exercisePlace').textContent = s.name + ' · ' + (method.id === 'ganze' ? 'ab Vers ' + (block * width + 1) : title(block, s));
  openRound(s, block, method);
  return ['view-exercise', method.name + ' · ' + s.name];
}
function showMethods() {
  element('methodGroups').replaceChildren(...stages.map((stage, i) => make('section', {}, make('h2', {}, stage.name), make('p', {class: 'note'}, stage.info),
    make('div', {class: 'list'}, ...methods.filter(m => m.stage === i).map(m => {
      const done = Object.keys(learned.marks[m.id] || {}).length;
      return make('a', {class: 'row', href: '#lernen/' + m.id}, icon(m.id, stage.color),
        make('span', {}, m.name, make('small', {}, m.info)), make('em', {}, done ? done + ' ✓' : '›'));
    })))));
  return ['view-methods', 'Lernen', 'Wähle eine Methode'];
}

// 3. LISTE aller Suren und Juz, für jede Methode und fürs Anhören
let listWay;
function showList(way) {
  listWay = way;
  element('tabSuras').href = way.base;
  element('tabJuz').href = way.base + '/juz';
  element('tabSuras').setAttribute('aria-current', String(!way.juzTab));
  element('tabJuz').setAttribute('aria-current', String(Boolean(way.juzTab)));
  element('listTabs').hidden = Boolean(way.juz);
  element('search').hidden = Boolean(way.juzTab);
  element('empty').hidden = true;
  if (way.juz) {
    element('list').replaceChildren(...juzParts(way.juz).map(part =>
      suraRow(way.base + '/juz-' + way.juz + '/' + part.sura.number, part, 'Verse ' + part.from + '–' + part.to)));
  } else if (way.juzTab) {
    element('list').replaceChildren(...juzStarts.map((_, i) => {
      const parts = juzParts(i + 1);
      const info = count(parts.length, 'Sure', 'Suren') + ' · ab ' + parts[0].sura.name + ' ' + parts[0].from;
      return listRow(way.base + '/juz-' + (i + 1), i + 1, juzName(i + 1), info, parts);
    }));
  } else filterSuras(element('search').value);
  const name = way.method ? way.method.name : 'Anhören';
  return ['view-list', way.juz ? juzName(way.juz) : name, way.juz ? name : way.method ? way.method.info : 'Wähle eine Sure oder ein Juz'];
}
const juzName = juz => juz === 30 ? 'Juz ʿAmma (30)' : 'Juz ' + juz;
function suraRow(href, part, info) { return listRow(href, part.sura.number, part.sura.name, info, [part]); }
function listRow(href, number, name, info, parts) {
  const row = make('a', {class: 'row', href}, make('b', {}, String(number)), make('span', {}, name, make('small', {}, info)));
  if (!listWay.method) { row.append(make('em', {}, '›')); return row; }
  const marks = parts.flatMap(part => blocksOf(part).map(block => markOf(listWay.method.id, part.sura, block)));
  const done = marks.filter(Boolean).length;
  row.append(make('em', {}, !done ? '›' : done < marks.length ? done + '/' + marks.length : marks.every(m => m === 2) ? '★' : '✓'));
  if (done) row.append(make('i', {class: 'thin', style: '--part:' + done / marks.length}));
  return row;
}
function filterSuras(text) {
  const query = plain(text);
  const found = suras.filter(s => !query || String(s.number) === query || plain(s.name).includes(query));
  element('list').replaceChildren(...found.map(s => suraRow(listWay.base + '/' + s.number, {sura: s, from: 1, to: s.verses.length}, s.verses.length + ' Verse')));
  element('empty').hidden = found.length > 0;
}

// 4. ABSCHNITTE einer Sure, wie die Lektionen in einem Lernheft
function showSections(way) {
  const {method, sura: s, part, suraPath} = way;
  const blocks = blocksOf(part);
  const whole = method.id === 'ganze';
  const saved = method.id === 'reihenfolge' && readRound(s);
  const half = saved && saved.solved > 0 && saved.solved < blockSize(saved.block, s) && blocks.includes(saved.block) ? saved.block : null;
  // Womit weitermachen? Erst Angefangenes, dann der erste offene Abschnitt, sonst von vorn.
  const open = blocks.find(block => !markOf(method.id, s, block));
  const next = whole ? blocks[0] : half !== null ? half : open !== undefined ? open : blocks[0];
  const done = blocks.filter(block => markOf(method.id, s, block)).length;
  element('sectionsIcon').replaceChildren(icon(method.id, colorOf(method)));
  element('sectionsText').textContent = method.info + '.';
  element('sectionsDone').textContent = done + ' von ' + count(blocks.length, 'Abschnitt', 'Abschnitten') + ' geschafft';
  element('sectionsBar').style.setProperty('--part', done / blocks.length);
  element('sectionsStart').textContent = whole ? (next ? 'Ab Vers ' + (next * width + 1) + ' aufsagen' : 'Von Anfang an aufsagen')
    : (half !== null || (done && open !== undefined) ? 'Weiter: ' : 'Starten: ') + title(next, s);
  element('sectionsStart').href = suraPath + '/' + (next + 1);
  element('sectionsListen').href = '#hoeren/' + s.number;
  element('sectionsNotes').href = '#notizen/sure-' + s.number;
  const own = notes.filter(note => note.sura === s.number).length;
  element('sectionsNotes').textContent = own ? 'Notizen (' + own + ')' : 'Notizen';
  element('sectionsHint').hidden = !whole;
  element('sections').replaceChildren(...blocks.map(block => {
    const mark = markOf(method.id, s, block);
    const entry = sectionOf(s, block);
    return make('a', {class: 'row step' + (mark ? ' done' : ''), href: suraPath + '/' + (block + 1)},
      make('b', {'aria-label': ['offen', 'geschafft', 'fehlerfrei'][mark]}, ['·', '✓', '★'][mark]),
      make('span', {}, whole ? 'Ab Vers ' + (block * width + 1) : title(block, s),
        make('small', {class: 'verse'}, startOf(s.verses[block * width], 5)),
        make('small', {}, block === half ? 'Angefangene Runde' : entry ? 'Stufe ' + entry.level + ' · Wiederholung ' + whenText(entry.due) : 'Neu')),
      make('em', {}, '›'));
  }));
  return ['view-sections', s.name, method.name + ' · ' + (part.from > 1 || part.to < s.verses.length ? 'Verse ' + part.from + '–' + part.to : count(s.verses.length, 'Vers', 'Verse'))];
}

// 5. ERGEBNIS nach jeder Übung
function showResult(done, info) {
  const {sura: s, block, method} = done;
  const share = info.asked ? info.right / info.asked : 0;
  const whole = method.id === 'ganze';
  const [first] = info.results;
  const passed = info.results.length ? info.results.every(r => r.passed) : true;
  const lines = [];
  if (whole) {
    const good = info.results.filter(r => r.passed).length;
    lines.push(info.results.length ? good + ' von ' + count(info.results.length, 'Abschnitt', 'Abschnitten') + ' geschafft.' : 'Für die Wertung braucht es einen vollständigen Abschnitt.');
  } else {
    const {before, after} = first;
    const old = before ? before.level : 0;
    if (after.level > old) lines.push('Neue Stufe!');
    else if (after.level < old) lines.push('Zurück auf Stufe ' + after.level + '. Das ist normal, du festigst es jetzt neu.');
    else if (passed && first.early) lines.push('Die Stufe steigt erst am Wiederholungstag. So bleibt es länger im Kopf.');
    else if (passed && !method.free && after.level < pauses.length - 1) lines.push('Für die nächste Stufe sag den Abschnitt frei auf.');
    lines.push('Nächste Wiederholung: ' + whenText(after.due) + '.');
  }
  if (done.missed.size) lines.push('Unsicher: Vers ' + [...done.missed].sort((a, b) => a - b).join(', ') + '.');
  if (!info.saved) lines.push('Achtung: Dein Browser speichert den Fortschritt gerade nicht.');
  // Den Browser bitten, den Lernstand nicht von selbst zu löschen.
  else if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const buttons = [];
  const add = (text, action) => buttons.push(make('button', {class: 'action' + (buttons.length ? ' secondary' : ''), onclick: action}, text));
  const again = () => add('Noch einmal', route);
  const due = dueSections().filter(d => d.sura !== s || d.block !== block);
  const part = readAddress(location.hash).part;
  if (!passed) again();
  if (session && due.length) add('Nächste Wiederholung (noch ' + due.length + ')', () => openTask(due[0], undefined, true));
  else if (!session && !whole && blocksOf(part).includes(block + 1)) add('Weiter: ' + title(block + 1, s), () => goTo(pageAbove(location.hash) + '/' + (block + 2), true));
  const next = methods[methods.indexOf(method) + 1];
  if (passed && next) add('Danach: ' + next.name, () => { session = false; goTo(exercisePath(next, s, block), true); });
  if (passed) again();
  add('Fertig', goBack);

  const ring = make('div', {class: 'ring big', style: '--part:' + share}, make('span', {}, make('b', {}, percent(share))));
  const card = make('div', {class: 'result'}, ring,
    make('h2', {}, !done.missed.size ? 'Fehlerfrei!' : passed ? 'Geschafft!' : 'Übe das noch einmal'),
    make('p', {}, info.right + ' von ' + info.asked + ' sofort gewusst'));
  if (first && !whole) card.append(levelDots(first.after.level));
  card.append(make('p', {id: 'resultText'}, lines.join(' ')), make('div', {class: 'stack'}, ...buttons),
    make('p', {class: 'links'}, make('a', {href: '#hoeren/' + s.number + '/' + (block + 1)}, 'Abschnitt anhören'), make('a', {href: '#notizen/neu-' + s.number + '-' + ([...done.missed][0] || block * width + 1)}, 'Notiz schreiben')));
  element('exerciseTask').textContent = '';
  showStep(card);
}
function levelDots(level) {
  return make('p', {class: 'dots', role: 'img', 'aria-label': 'Stufe ' + level + ' von 6'},
    ...pauses.slice(1).map((_, i) => make('i', {class: i < level ? 'on' : ''})), make('span', {}, 'Stufe ' + level + ' von 6'));
}

// 6. AKTUELLER STAND: Was ist jetzt dran, und wo stehst du?
function showState() {
  const today = dayNumber();
  const due = dueSections(today);
  const totals = suras.map(verseGroups).reduce((sum, c) => sum.map((n, i) => n + c[i]), [0, 0, 0, 0]);
  const practiced = totals[1] + totals[2] + totals[3];
  element('dueHeading').textContent = due.length ? count(due.length, 'Wiederholung wartet', 'Wiederholungen warten') : 'Nichts zu wiederholen';
  element('dueText').textContent = due.length ? 'Erst wiederholen, dann Neues lernen.' : practiced ? 'Alles erledigt. Zeit für neue Verse!' : 'Sobald du etwas geübt hast, steht hier, wann es wieder dran ist.';
  element('dueStart').hidden = !due.length;
  element('dueStart').onclick = () => { session = true; openTask(due[0]); };
  element('dueList').replaceChildren(...due.slice(0, 5).map(task => taskRow(task, 'Stufe ' + task.entry.level)));
  const fresh = nextNew(lastSura());
  element('freshBox').hidden = !fresh;
  if (fresh) element('fresh').replaceChildren(taskRow(fresh, 'Neu'));

  // Die nächsten sieben Tage
  const coming = Array.from({length: 7}, (_, i) => today + 1 + i).map(day => [day, Object.values(learned.sections).filter(e => e.due === day).length]).filter(([, n]) => n);
  element('comingBox').hidden = !coming.length;
  element('coming').replaceChildren(...coming.map(([day, n]) => make('li', {}, make('span', {}, day === today + 1 ? 'Morgen' : dayName(day, {weekday: 'long'})), make('b', {}, count(n, 'Abschnitt', 'Abschnitte')))));

  element('stateBody').hidden = !practiced;
  if (practiced) {
    element('totalText').textContent = count(practiced, 'Vers', 'Verse') + ' von 6236 geübt (' + percent(practiced / 6236) + ')';
    element('firmness').replaceChildren(...bars([1, 2, 3], totals));
    element('firmnessText').replaceChildren(...[1, 2, 3].map(i => make('li', {}, make('i', {class: 'g' + i}), groups[i] + ': ' + totals[i])));
    const open = suras.map(s => ({s, c: verseGroups(s)})).filter(x => x.c[0] < x.s.verses.length);
    element('suraBars').replaceChildren(...open.map(({s, c}) => make('a', {class: 'barRow', href: '#lernen/' + settings.method + '/' + s.number, 'aria-label': s.name + ': ' + (s.verses.length - c[0]) + ' von ' + s.verses.length + ' Versen geübt, ' + c[3] + ' sitzen'},
      make('span', {}, s.name), make('span', {}, s.verses.length - c[0] + ' von ' + s.verses.length), make('span', {class: 'bar'}, ...bars([1, 2, 3, 0], c)))));
    element('juzGrid').replaceChildren(...juzStarts.map((_, i) => {
      const share = juzShare(i + 1);
      const step = share === 0 ? 0 : share < 0.34 ? 1 : share < 1 ? 2 : 3;
      return make('a', {class: 'cell g' + step, href: '#lernen/' + settings.method + '/juz-' + (i + 1), 'aria-label': 'Juz ' + (i + 1) + ': ' + percent(share) + ' geübt'}, make('b', {}, String(i + 1)), make('small', {}, share ? percent(share) : '–'));
    }));
  }
  return ['view-state', 'Aktueller Stand', 'Was dran ist und wie fest es sitzt'];
}
function bars(order, counts) {
  return order.filter(i => counts[i]).map(i => make('span', {class: 'part g' + i, style: 'flex-grow:' + counts[i]}));
}
// Welcher Anteil eines Juz ist schon geübt?
function juzShare(juz) {
  let all = 0, done = 0;
  for (const {sura: s, from, to} of juzParts(juz)) {
    for (let verse = from; verse <= to; verse++) {
      all++;
      if (sectionOf(s, Math.floor((verse - 1) / width))) done++;
    }
  }
  return done / all;
}

// 7. ANHÖREN
function showListenPages(way) {
  if (!way.sura) return showList(way);
  const verses = way.block === undefined ? null : blockVerses(way.block, way.sura);
  showListen(way.sura, verses ? verses[0] : way.part.from, verses ? verses[verses.length - 1] : way.part.to);
  element('reference').href = 'https://quran.com/' + way.sura.number;
  return ['view-listen', way.sura.name, 'Anhören · ' + count(way.sura.verses.length, 'Vers', 'Verse')];
}

// 8. EINSTELLUNGEN
const settingsKey = 'verskarten.einstellungen';
const settings = {theme: 'auto', size: '1', goal: 10, method: 'reihenfolge'};
function loadSettings() {
  const saved = readStore(settingsKey);
  if (methodById(saved.method)) settings.method = saved.method;
  for (const key of ['theme', 'size', 'goal']) {
    if ([...element('set-' + key).options].some(o => o.value === String(saved[key]))) settings[key] = saved[key];
    element('set-' + key).value = settings[key];
    element('set-' + key).onchange = event => {
      settings[key] = key === 'goal' ? Number(event.target.value) : event.target.value;
      writeStore(settingsKey, settings);
      applySettings();
    };
  }
  applySettings();
}
function applySettings() {
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.style.setProperty('--size', settings.size);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--head').trim();
}

// 9. SICHERUNG: Der Lernstand als Datei, zum Beispiel für ein neues Handy.
const ownKey = /^verskarten\.[a-z0-9.-]+$/;
async function exportBackup() {
  const data = {};
  for (const key of Object.keys(localStorage)) if (ownKey.test(key)) data[key] = localStorage.getItem(key);
  const file = new File([JSON.stringify({app: 'verskarten', data})], 'verskarten-sicherung.json', {type: 'application/json'});
  try {
    if (navigator.canShare && navigator.canShare({files: [file]})) return await navigator.share({files: [file]});
  } catch (error) { if (error.name === 'AbortError') return; }
  const link = make('a', {href: URL.createObjectURL(file), download: file.name});
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
async function importBackup(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const old = {};
  try {
    const backup = JSON.parse(await file.text());
    const entries = Object.entries(backup.data).filter(([key, value]) => ownKey.test(key) && typeof value === 'string');
    if (backup.app !== 'verskarten' || !entries.length) throw new Error('Keine Sicherung');
    if (!confirm('Der Lernstand auf diesem Gerät wird durch die Sicherung ersetzt. Fortfahren?')) return;
    for (const key of Object.keys(localStorage)) if (ownKey.test(key)) { old[key] = localStorage.getItem(key); localStorage.removeItem(key); }
    for (const [key, value] of entries) localStorage.setItem(key, value);
    location.reload();
  } catch {
    // Ging etwas schief, kommt der alte Stand zurück.
    for (const [key, value] of Object.entries(old)) localStorage.setItem(key, value);
    element('backupText').textContent = 'Das ist keine gültige Sicherung von Verskarten. Es wurde nichts geändert.';
  }
}
