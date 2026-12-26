// SEITEN: Hauptmenü, Suren- und Juz-Listen, Statistik und Einstellungen.
'use strict';

const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);

// 1. HAUPTMENÜ
function showMenu() {
  const today = learned.days[dayNumber()] || {verses: 0};
  const due = dueSections().length;
  const days = streak();
  const task = nextTask(lastSura());
  element('goalRing').style.setProperty('--part', Math.min(1, today.verses / settings.goal));
  element('goalNumber').textContent = today.verses;
  element('goalText').textContent = 'von ' + settings.goal + ' Versen heute';
  element('dueText').textContent = due ? count(due, 'Abschnitt wartet', 'Abschnitte warten') + ' auf Wiederholung'
    : Object.keys(learned.sections).length ? 'Alles wiederholt. Zeit für neue Verse!' : 'Willkommen! Fang mit einem kurzen Abschnitt an.';
  element('streakText').textContent = days > 1 ? days + ' Tage in Folge geübt' : today.verses >= settings.goal ? 'Tagesziel geschafft' : '';
  element('begin').hidden = !task;
  if (task) {
    const method = methodById(taskMethod(task));
    element('begin').textContent = due ? 'Jetzt wiederholen' : 'Jetzt lernen';
    element('beginText').textContent = task.sura.name + ', ' + title(task.block, task.sura) + ' · ' + method.name;
    element('begin').onclick = () => openTask(task);
  } else element('beginText').textContent = '';
  const last = lastSura();
  element('methods').replaceChildren(...methods.map(method => {
    const mark = make('span', {class: 'icon'});
    mark.innerHTML = method.icon;
    return make('button', {class: 'tile', onclick: () => {
      chooseMethod(method.id);
      location.hash = last ? '#sure-' + last.number : '#suren';
    }}, mark, make('b', {}, method.name), make('small', {}, method.info));
  }));
  element('methodsText').textContent = last ? 'Startet mit ' + last.name + '. Die Sure kannst du oben wechseln.' : 'Such dir danach eine Sure aus.';
}
function taskMethod(task) {
  return recommend(task.entry ? task.entry.level : 0, blockSize(task.block, task.sura));
}

// 2. LISTEN für Suren und Juz
function row(target, number, name, info, progress) {
  const link = make('a', {class: 'row', href: target}, make('b', {}, String(number)), make('span', {}, name, make('small', {}, info)));
  if (progress) link.append(make('em', {}, progress));
  return link;
}
function progress(s) {
  const [fresh, , , firm] = verseGroups(s);
  const done = s.verses.length - fresh;
  if (!done) return '';
  if (firm === s.verses.length) return '★ sitzt';
  return done === s.verses.length ? '✓ geübt' : done + ' von ' + s.verses.length;
}
function place(part, side) { return part.sura.name + ' ' + part[side]; }
function showLists(juzTab, juz) {
  const parts = juz ? juzParts(juz) : [];
  element('tabSuras').setAttribute('aria-current', String(!juzTab));
  element('tabJuz').setAttribute('aria-current', String(Boolean(juzTab)));
  element('allJuz').hidden = !juz;
  element('search').hidden = Boolean(juzTab);
  element('empty').hidden = true;
  if (juz) {
    element('list').replaceChildren(...parts.map(p =>
      row('#juz-' + juz + '-sure-' + p.sura.number, p.sura.number, p.sura.name, 'Verse ' + p.from + '–' + p.to, progress(p.sura))));
  } else if (juzTab) {
    element('list').replaceChildren(...juzStarts.map((_, i) => {
      const all = juzParts(i + 1);
      const share = juzShare(i + 1);
      return row('#juz-' + (i + 1), i + 1, i === 29 ? 'Juz ʿAmma' : 'Juz ' + (i + 1), count(all.length, 'Sure', 'Suren') + ' · ab ' + place(all[0], 'from'), share ? percent(share) : '');
    }));
  } else showSuras();
  return parts;
}
function showSuras() {
  const query = plain(element('search').value);
  const found = suras.filter(s => !query || String(s.number) === query || plain(s.name).includes(query));
  element('list').replaceChildren(...found.map(s =>
    row('#sure-' + s.number, s.number, s.name, s.verses.length + ' Ayat', progress(s))));
  element('empty').hidden = found.length > 0;
}

// 3. STATISTIK
// 100 % gibt es nur, wenn wirklich alles geschafft ist.
const percent = share => share > 0 && share < 0.01 ? '<1 %' : (share < 1 ? Math.min(99, Math.round(share * 100)) : 100) + ' %';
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
function showStatistics() {
  const today = dayNumber();
  const totals = suras.map(verseGroups).reduce((sum, c) => sum.map((n, i) => n + c[i]), [0, 0, 0, 0]);
  const practiced = totals[1] + totals[2] + totals[3];
  const month = Object.entries(learned.days).filter(([day]) => today - day < 30).map(([, d]) => d);
  const asked = month.reduce((n, d) => n + d.verses, 0);
  const right = month.reduce((n, d) => n + d.right, 0);
  const started = practiced > 0 || asked > 0;
  element('noStats').hidden = started;
  element('statsBody').hidden = !started;
  if (!started) return;

  const figure = (value, label) => make('div', {class: 'figure'}, make('b', {}, String(value)), make('span', {}, label));
  element('figures').replaceChildren(
    figure(streak(), streak() === 1 ? 'Tag in Folge' : 'Tage in Folge'),
    figure(practiced, practiced === 1 ? 'Vers geübt' : 'Verse geübt'),
    figure(totals[3], totals[3] === 1 ? 'Vers sitzt' : 'Verse sitzen'),
    figure(asked ? percent(right / asked) : '–', 'sofort richtig, 30 Tage'));

  showDays(today);

  // Wie fest sitzen die geübten Verse?
  const parts = [1, 2, 3].filter(i => totals[i]);
  element('firmness').replaceChildren(...parts.map(i => make('span', {class: 'part g' + i, style: 'flex-grow:' + totals[i]})));
  element('firmnessText').replaceChildren(...[1, 2, 3].map(i => make('li', {}, make('i', {class: 'g' + i}), groups[i] + ': ' + totals[i])));

  // Angefangene Suren
  const open = suras.map(s => ({s, c: verseGroups(s)})).filter(x => x.c[0] < x.s.verses.length);
  element('suraBars').replaceChildren(...open.map(({s, c}) => {
    const bar = make('span', {class: 'bar'}, ...[1, 2, 3, 0].filter(i => c[i]).map(i => make('span', {class: 'part g' + i, style: 'flex-grow:' + c[i]})));
    return make('a', {class: 'barRow', href: '#sure-' + s.number, 'aria-label': s.name + ': ' + (s.verses.length - c[0]) + ' von ' + s.verses.length + ' Versen geübt, ' + c[3] + ' sitzen'},
      make('span', {}, s.name), make('span', {}, s.verses.length - c[0] + ' von ' + s.verses.length), bar);
  }));

  element('juzGrid').replaceChildren(...juzStarts.map((_, i) => {
    const share = juzShare(i + 1);
    const step = share === 0 ? 0 : share < 0.34 ? 1 : share < 1 ? 2 : 3;
    return make('a', {class: 'cell g' + step, href: '#juz-' + (i + 1), 'aria-label': 'Juz ' + (i + 1) + ': ' + percent(share) + ' geübt'}, make('b', {}, String(i + 1)), make('small', {}, share ? percent(share) : '–'));
  }));

  const used = methods.filter(m => learned.methods[m.id]);
  element('methodRows').replaceChildren(...used.map(m => {
    const t = learned.methods[m.id];
    return make('tr', {}, make('th', {scope: 'row'}, m.name), make('td', {}, String(t.rounds)), make('td', {}, percent(t.right / t.verses)));
  }));
  element('methodStats').hidden = !used.length;

  const hard = Object.entries(learned.hard).sort((a, b) => b[1] - a[1]).slice(0, 5);
  element('hardBox').hidden = !hard.length;
  element('hardList').replaceChildren(...hard.map(([key]) => {
    const [number, verse] = key.split(':').map(Number);
    const s = suras[number - 1];
    const block = Math.floor((verse - 1) / width);
    return make('button', {class: 'row', onclick: () => openTask({sura: s, block}, 'luecken')},
      make('b', {}, String(verse)), make('span', {}, startOf(s.verses[verse - 1], 7), make('small', {}, s.name + ' · Vers ' + verse)), make('em', {}, 'Üben'));
  }));
}
// Balken für die letzten 14 Tage. Ein Balken zeigt die geübten Verse eines Tages.
function showDays(today) {
  const list = Array.from({length: 14}, (_, i) => today - 13 + i).map(day => ({day, ...(learned.days[day] || {verses: 0, right: 0, rounds: 0})}));
  const top = Math.max(settings.goal, ...list.map(d => d.verses));
  const name = (day, options) => new Date(day * 86400000).toLocaleDateString('de-DE', {timeZone: 'UTC', ...options});
  const full = d => name(d.day, {weekday: 'short', day: 'numeric', month: 'numeric'}) + ': ' +
    (d.verses ? count(d.verses, 'Vers', 'Verse') + ', ' + percent(d.right / d.verses) + ' sofort richtig' : 'nicht geübt');
  const show = d => { element('dayText').textContent = full(d); };
  element('days').style.setProperty('--goal', settings.goal / top);
  element('days').replaceChildren(...list.map(d => {
    const bar = make('span', {class: 'column'});
    bar.style.height = d.verses / top * 100 + '%';
    return make('button', {class: 'day', 'aria-label': full(d), onclick: () => show(d), onfocus: () => show(d), onpointerenter: () => show(d)},
      make('span', {class: 'plot'}, bar), make('small', {}, d.day === today ? 'heute' : name(d.day, {weekday: 'short'}).slice(0, 2)));
  }));
  element('goalLine').textContent = 'Linie: Tagesziel von ' + settings.goal + ' Versen';
  show(list[13]);
}

// 4. EINSTELLUNGEN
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

// 5. SICHERUNG: Der Lernstand als Datei, zum Beispiel für ein neues Handy.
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
