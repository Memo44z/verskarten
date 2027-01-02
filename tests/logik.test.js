// TESTS: Prüfen die Lernlogik. Starten mit: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {suras} from '../daten/suren.js';
import {courses} from '../daten/kurse.js';
import {groupOf, nextStrength, pauseFor, review, strengthFor} from '../js/gedaechtnis.js';
import {cleanState, eraseAll, exportText, fromOldVersion, importText, markOf, merge, pack, state, takeIn, withMark} from '../js/speicher.js';
import * as L from '../js/lernen.js';
import * as P from '../js/plan.js';
import {pageStarts} from '../daten/seiten.js';
import {gapsFor, wordOptions} from '../js/buch.js';
import {dayNumber} from '../js/werkzeug.js';

const today = dayNumber();
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-4, a + ' ≈ ' + b);
const reset = () => { eraseAll(); state.epoch = 0; };
const learn = (s, verse, options = {}) => {
  state.verses[s.number + ':' + verse] = {...review(null, 3, today - 1), marks: 0, t: 1, first: today - 1, ...options};
};

test('Gedächtnis: stimmt mit der FSRS-6-Vorlage überein', () => {
  // Vergleichswerte aus ts-fsrs 5.4.2 mit Standardwerten
  let m = nextStrength(null, 0, 3);
  near(m.s, 2.3065); near(m.d, 2.11810397);
  m = nextStrength(m, 3, 3);
  near(m.d, 2.11121424);
  const after = nextStrength({s: 178.86248265, d: 2.09058635}, 60, 1);
  near(after.d, 7.38545788);
});
test('Gedächtnis: Pausen wachsen, Patzer verkürzen, 60 Tage sind das Höchste', () => {
  let m, day = 0;
  const pauses = [];
  for (let i = 0; i < 7; i++) { m = review(m, 3, day); pauses.push(m.due - day); day = m.due; }
  assert.deepEqual(pauses, [1, 3, 8, 19, 43, 60, 60]);
  assert.equal(groupOf(m), 3);
  m = review(m, 1, day);
  assert.equal(m.due - day, 1);
  assert.equal(m.lapses, 1);
  assert.equal(groupOf(m), 1);
});
test('Gedächtnis: Wiedererkennen allein bringt höchstens 7 Tage', () => {
  let m, day = 0;
  for (let i = 0; i < 3; i++) { m = review(m, 3, day, {free: false}); day = m.due; }
  assert.equal(m.due - m.last, 7);
  assert.equal(m.free, 0);
  assert.deepEqual(review(m, 3, day, {free: false}), m, 'bleibt fällig, bis du ihn frei aufsagst');
  assert.ok(review(m, 3, day).due > day + 7);
  assert.equal(review({...m, due: day + 5}, 1, day, {free: false}).due, day + 1, 'verwechselt: morgen zur Kontrolle');
});
test('Gedächtnis: Stärke und Pause passen zusammen', () => {
  for (const pause of [1, 7, 30]) near(pauseFor(strengthFor(pause)), pause);
});

test('Abschnitte: decken jede Sure genau einmal ab und bleiben kurz', () => {
  for (const s of suras) {
    let next = 1;
    for (const part of L.sectionsOf(s)) {
      assert.equal(part.from, next);
      assert.ok(part.to - part.from < 5);
      next = part.to + 1;
    }
    assert.equal(next, s.verses.length + 1);
  }
  assert.deepEqual(L.sectionsOf(suras[113]).map(L.sectionTitle), ['Verse 1–5', 'Vers 6']);
});
test('Juz: 30 Teile ergeben 6236 Verse', () => {
  let all = 0;
  for (let juz = 1; juz <= 30; juz++) for (const part of L.juzParts(juz)) all += part.to - part.from + 1;
  assert.equal(all, 6236);
});
test('Kurse: jede Einheit gibt es, der große Kurs enthält alle Suren genau einmal', () => {
  for (const course of courses) for (const unit of course.units) {
    const part = L.unitPart(unit);
    assert.ok(part.sura && part.from >= 1 && part.to <= part.sura.verses.length && part.name, course.id);
  }
  assert.equal(new Set(L.courseById('quran').units).size, 114);
  assert.equal(new Set(courses.map(c => c.id)).size, courses.length);
});
test('Lektion: führt jeden Vers ein und fragt ihn am Ende frei ab', () => {
  for (const s of suras) for (const lesson of L.sectionsOf(s)) {
    const steps = L.lessonSteps(lesson);
    for (const verse of L.versesOf(lesson)) {
      const own = steps.filter(step => step.verse === verse).map(step => step.type);
      assert.equal(own[0], 'kennen');
      assert.equal(own[own.length - 1], 'aufsagen');
    }
    assert.ok(steps.length <= 32, s.number + ': ' + steps.length + ' Schritte');
  }
});

test('Bewertung: der erste freie Versuch zählt', () => {
  assert.deepEqual(L.gradeOf([{free: true, ok: false, grade: 1}, {free: true, ok: true, grade: 3}]), {free: true, grade: 1});
  assert.deepEqual(L.gradeOf([{ok: false, grade: 1}, {ok: false, grade: 1}, {free: true, ok: true, grade: 3}]), {free: true, grade: 2});
  assert.deepEqual(L.gradeOf([{ok: true, grade: 3}]), {free: false, grade: 3});
});
test('Runde eintragen: Verse, Tag, Methode und Abzeichen', () => {
  reset();
  const ok = {ok: true, grade: 3}, slip = {ok: false, grade: 1};
  const info = L.recordRun({results: {'114:1': [ok], '114:2': [slip, ok]}, method: 'luecken', time: 42});
  assert.equal(info.answers, 3);
  assert.equal(info.right, 2);
  assert.equal(L.methodMark({sura: suras[113], from: 1, to: 1}, 'luecken'), 2);
  assert.equal(L.methodMark({sura: suras[113], from: 1, to: 2}, 'luecken'), 1);
  assert.equal(L.methodMark({sura: suras[113], from: 1, to: 3}, 'luecken'), 0);
  assert.equal(L.dayTotals(today).time, 42);
  assert.equal(L.streak().days, 1);
});
test('Fällig: sortiert, und das Erledigte verschwindet', () => {
  reset();
  learn(suras[111], 2, {due: today}); learn(suras[111], 1, {due: today}); learn(suras[112], 1, {due: today - 3, last: today - 4}); learn(suras[113], 1, {due: today + 1});
  assert.deepEqual(L.dueVerses().map(x => x.sura.number + ':' + x.verse), ['113:1', '112:1', '112:2']);
  const info = L.recordRun({results: {'113:1': [{free: true, ok: true, grade: 3}]}});
  assert.equal(info.relieved, 1);
  assert.equal(L.dueVerses().length, 2);
  assert.ok(L.reviewSteps(L.dueVerses()).length >= 2);
});
test('Serie: ein Schutztag rettet einen verpassten Tag', () => {
  reset();
  const practice = days => { state.days = {}; for (const d of days) state.days[today - d] = {x: [1, 1, 1, 0, 0, 0, 0]}; };
  practice([1, 2, 3]);
  assert.equal(L.streak().days, 3, 'heute darf noch fehlen');
  practice([0, 1, 3]);
  assert.equal(L.streak().days, 2, 'ohne Schutztag beginnt die Serie neu');
  practice([0, 1, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual([L.streak().days, L.streak().shields, L.streak().saved], [9, 0, [today - 2]]);
  practice([...Array(30).keys()]);
  assert.deepEqual([L.streak().days, L.streak().shields, L.streak().best], [30, 2, 30]);
  practice([40, 41]);
  assert.deepEqual([L.streak().days, L.streak().best], [0, 2]);
});
test('Schon bekannte Suren kommen verteilt zur Kontrolle dran', () => {
  reset();
  L.addKnown([112, 113, 114]);
  assert.equal(Object.keys(state.verses).length, 15);
  assert.ok(Object.values(state.verses).every(m => m.due > today && m.due <= today + 5 && !m.free));
});

test('Tagesplan: neu, drei Aufgaben und ein Bonus, bleibt den Tag über gleich', () => {
  reset();
  const plan = P.todaysPlan();
  assert.deepEqual(P.mainTasks(plan).map(t => t.id), ['zuhoeren', 'neu', 'sortieren']);
  assert.ok(P.bonusTask(plan));
  assert.equal(P.todaysPlan(), plan);
  P.report('neu');
  assert.ok(P.isDone(P.mainTasks(plan)[1]));
  assert.equal(L.dayTotals(today).plan, 0);
  P.report('zuhoeren', 99); P.report('sortieren');
  assert.equal(L.dayTotals(today).plan, 1, 'Plan geschafft');
});
test('Freies Lernen: selbst aussuchen, danach in der angefangenen Sure weiter', () => {
  reset();
  P.setProfile({course: 'frei'});
  assert.equal(L.nextLesson(), null, 'noch nichts ausgesucht');
  assert.deepEqual(P.mainTasks(P.todaysPlan()).map(t => t.id), ['frei']);
  const free = P.describeTask({id: 'frei', goal: 1, have: 0});
  assert.deepEqual([free.info, free.hash], ['Such dir eine Sure aus', '#lernen']);
  const know = (number, verses, first, t) => { for (const v of verses) state.verses[number + ':' + v] = {s: 5, d: 5, last: today, due: today + 5, free: 1, reps: 1, lapses: 0, marks: 0, t, first}; };
  know(67, [1, 2, 3, 4], today - 3, 900); // vor drei Tagen angefangen, heute nur wiederholt
  know(36, [1, 2, 3, 4, 5, 6, 7], today, 500); // heute neu
  know(112, [1, 2, 3, 4], today, 999); // fertig
  assert.equal(L.nextLesson().sura.number, 36, 'die Sure, in der zuletzt Neues dazukam');
  assert.ok(!L.isLearned(L.nextLesson()));
  assert.equal(L.nextLesson(L.courseById('gebet')).sura.number, 1, 'andere Kurse bleiben, wie sie sind');
  reset();
});
test('Allahs Namen: jede Quranstelle stimmt, faire Antworten, Wiederholen, Abgleich', async () => {
  const N = await import('../js/namen.js');
  const {alike} = await import('../daten/namen.js');
  const {readParts, wordPart} = await import('../js/anhoeren.js');
  const {cleanState, merge, pack} = await import('../js/speicher.js');
  reset();
  const bare = text => text.normalize('NFD').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ص/g, 'س'); // 2:245 steht mit Ṣād und kleinem Sīn darüber
  const json = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  assert.equal(N.names.length, 99);
  for (const key of ['ar', 'name', 'tr', 'de', 'mean']) assert.equal(new Set(N.names.map(n => n[key])).size, 99, key);
  assert.ok(N.names.every((n, i) => n.id === i + 1 && ['name', 'tat', 'wort', 'hadith', 'hadithtat', 'liste'].includes(n.proof) && (!['name', 'tat', 'wort'].includes(n.proof) || n.place) && (!n.proof.startsWith('hadith') || /^(bukhari|muslim|abudawud):\d+[a-z]?$/.test(n.hadith)) && (n.proof !== 'liste' || !n.place && !n.hadith)));
  for (const n of N.names.filter(x => x.place)) {
    const [sura, verse, at, length = 1] = n.place;
    const words = json('texte/' + String(sura).padStart(3, '0') + '.json').ar[verse - 1].replace(/ (?=[\u06D6-\u06ED]+(?: |$))/g, '\u00A0').replace(/^\u06DE /, '').split(' ');
    const found = bare(words.slice(at - 1, at - 1 + length).join(' '));
    const clip = wordPart(readParts(json('zeiten/283/' + String(sura).padStart(3, '0') + '.json')), verse, at, length, n.seconds);
    assert.ok(clip && clip.words && clip.end - clip.start > 0.3 && clip.end - clip.start < 3.8, n.name + ' Ton');
    // Alle Wurzelbuchstaben des Namens kommen in derselben Reihenfolge vor.
    const root = [...bare(n.ar).replace(/^ال/, '').replace(/[اويءئؤ ]/g, '').replace(/^م(?=.{2})/, '')];
    let from = 0;
    for (const letter of root) { const next = found.indexOf(letter, from); if (next >= 0) from = next + 1; else assert.fail(n.name + ' ' + n.place + ' ' + found); }
  }
  for (let round = 0; round < 20; round++) for (const n of N.names) {
    const others = N.otherNames(n, [1, 2, 3, 4, 5]);
    assert.equal(others.length, 3);
    assert.ok([n, ...others].every((a, i, all) => all.every((b, k) => i === k || !alike.some(g => g.includes(a.id) && g.includes(b.id)))), n.name);
  }
  assert.deepEqual(N.nameLessons.map(l => l.names.length), [...Array(19).fill(5), 4]);
  for (const lesson of N.nameLessons) assert.equal(N.nameSteps(lesson).length, 4 * lesson.names.length);
  N.recordNames({results: {1: [true], 2: [false, true]}, answers: 3, right: 2, time: 30}, today);
  assert.deepEqual([N.knownNames().length, N.dueNames(today).length, state.names[2].due], [2, 0, today + 1]);
  const saved = cleanState(JSON.parse(JSON.stringify(pack())));
  assert.deepEqual(saved.names, state.names);
  assert.deepEqual(merge(saved, cleanState({names: {100: saved.names[1], x: saved.names[1], 3: saved.names[1]}})).names[3], saved.names[1]);
  assert.deepEqual(Object.keys(cleanState({names: {100: saved.names[1], x: saved.names[1]}}).names), []);
  reset();
});
test('Hadithe: nur mit vollständigem Beleg, Texte in beiden Sprachen, keiner doppelt', async () => {
  const {hadiths, topics, versions} = await import('../daten/hadithe.js');
  const read = name => JSON.parse(readFileSync(new URL('../hadithe/' + name + '.json', import.meta.url), 'utf8'));
  const [ar, de, tr] = ['ar', 'de', 'tr'].map(read);
  assert.equal(new Set(hadiths.map(h => h.id)).size, hadiths.length);
  assert.ok(topics.every(topic => topic.list.length >= 5) && Object.values(versions).every(v => /^\d+\.\d+\.\d+$/.test(v)));
  for (const h of hadiths) {
    assert.ok(h.bukhari || h.muslim, h.id + ' braucht eine Nummer');
    assert.ok((!h.bukhari || (h.bukhari >= 1 && h.bukhari <= 7563)) && (!h.muslim || (/^\d+[a-z]?$/.test(h.muslim) && parseInt(h.muslim, 10) <= 3033)), String(h.id));
    assert.ok(h.de && h.tr && ar[h.id].length === 2 && de[h.id].length === 3 && tr[h.id].length === 3, String(h.id));
    assert.ok([...ar[h.id], ...de[h.id], ...tr[h.id]].every(text => text.trim().length > 20), String(h.id));
    assert.match(ar[h.id][1].replace(/[\u064B-\u0652\u0670]/g, ''), /حدثن|أخبرن/, 'eine Überliefererkette: ' + h.id);
  }
  assert.deepEqual([ar, de, tr].map(x => Object.keys(x).length), [hadiths.length, hadiths.length, hadiths.length]);
});
test('Duas: jede mit Beleg, arabischer Wortlaut steht genau so in der Quelle', async () => {
  const {duas, duaTopics} = await import('../daten/duas.js');
  const json = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  const [ar, de, tr] = ['ar', 'de', 'tr'].map(name => json('duas/' + name + '.json'));
  const ids = duas.map(d => d.id);
  assert.equal(new Set([...ids, ...duaTopics.map(topic => topic.id)]).size, ids.length + duaTopics.length, 'Kennungen dürfen sich nicht überschneiden');
  assert.ok(ids.every(id => /^[a-z]{1,17}$/.test(id)), 'sonst lässt sich eine Dua nicht merken');
  for (const file of [ar, de, tr]) assert.deepEqual(Object.keys(file).sort(), [...ids].sort());
  const bare = text => text.normalize('NFD').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[^\u0621-\u064A ]/g, ' ').replace(/ +/g, ' ').trim();
  for (const d of duas) {
    const [text, latin, full] = ar[d.id];
    assert.ok(d.de && d.tr && text && latin && [de, tr].every(own => own[d.id].length >= 2 && own[d.id].every(part => part.length > 5)), d.id);
    assert.ok(!/\uFFFD/.test(text + (full || '')), 'beschädigtes Zeichen: ' + d.id);
    assert.ok(d.quran || d.src || d.id === 'nastainuka', d.id + ' braucht eine Quelle');
    if (d.quran) {
      const [sura, from, to, word, words] = d.quran;
      const verses = json('texte/' + String(sura).padStart(3, '0') + '.json').ar.slice(from - 1, to).join(' ').replace(/\u00A0/g, ' ');
      assert.ok(verses.includes(text.replace(/\u00A0/g, ' ')), d.id + ' steht nicht so im Quran');
      assert.ok(from <= to && (!word || (to === from && words > 1)), d.id);
    }
    if (!d.src) continue;
    assert.ok(d.src.every(src => /^(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):\d+[a-z]?$/.test(src)), d.id);
    if (d.id !== 'istikhara' && !d.quran) assert.ok(bare(full).includes(bare(text)), d.id + ' steht nicht so im Hadith'); // Dort ist die zweite Fassung des Überlieferers ausgelassen.
    const strongest = /^(bukhari|muslim):/.test(d.src[0]);
    assert.equal(Boolean(d.grade), !strongest, d.id);
    if (d.grade) { const [first] = Object.entries(d.grade); assert.ok(/^(ṣaḥīḥ|ḥasan)/.test(first[0]) && first[1][0] === 'al-Albānī', d.id); }
  }
  assert.ok(duas.length >= 50 && duaTopics.every(topic => topic.list.length >= 4));
});
test('Etiketten: Alles, was nicht aus dem Quran oder ṣaḥīḥ ist, bekommt eines', async () => {
  const {duaLevel, levels, nameLevel, treasureLevel} = await import('../js/belege.js');
  const {duas} = await import('../daten/duas.js'); const {names} = await import('../daten/namen.js'); const {treasures} = await import('../daten/besondere.js');
  const withLevel = (list, level, find) => list.filter(x => find(x) === level).map(x => x.id);
  assert.deepEqual(withLevel(duas, 'uneinig', duaLevel).sort(), ['nutzwissen', 'qadr', 'subhanaka']);
  assert.deepEqual(withLevel(duas, 'gefaehrten', duaLevel), ['nastainuka']);
  assert.deepEqual(withLevel(duas, 'hasan', duaLevel).sort(), ['essennach', 'hayy', 'hinaus', 'hochzeit', 'iftar', 'janaza', 'krankenbesuch', 'morgen', 'schulden']);
  for (const d of duas) if (!duaLevel(d)) assert.ok(d.quran || /^(bukhari|muslim):/.test(d.src[0]) || Object.keys(d.grade).every(grade => grade.includes('ṣaḥīḥ')), d.id + ' braucht ein Etikett');
  assert.deepEqual(withLevel(names, 'liste', nameLevel), [98]);
  assert.equal(withLevel(names, 'abgeleitet', nameLevel).length, names.filter(n => !['name', 'hadith', 'liste'].includes(n.proof)).length);
  assert.deepEqual(Object.fromEntries(treasures.map(x => [x.id, treasureLevel(x)]).filter(([, level]) => level)), {quls: 'teils', kafirun: 'hasan', kursi: 'teils', naml: 'inhalt', mulk: 'hasan'});
  const {texts} = await import('../sprachen/tr.js');
  for (const {label, text} of Object.values(levels)) for (const part of [...label.split(' · '), text]) assert.ok(texts[part], 'fehlt auf Türkisch: ' + part);
});
test('Versnummer: höchstens zehn Fragen, Unbekanntes zuerst, zählt getrennt vom Lernstand', async () => {
  const {merge, pack, cleanState} = await import('../js/speicher.js');
  reset();
  assert.deepEqual(L.numberSteps(L.wholeSura(suras[113])).map(x => x.verse).sort(), [1, 2, 3, 4, 5, 6]);
  for (let verse = 1; verse <= 30; verse++) state.place['78:' + verse] = 2;
  const steps = L.numberSteps(L.wholeSura(suras[77])).map(x => x.verse);
  assert.deepEqual(steps.sort((a, b) => a - b), [31, 32, 33, 34, 35, 36, 37, 38, 39, 40]);
  learn(suras[113], 1, {due: today});
  const before = JSON.stringify(state.verses);
  const info = L.recordRun({results: {'114:1': [{ok: false, grade: 1, number: true}, {ok: true, grade: 3, number: true}], '114:2': [{ok: true, grade: 3, number: true}]}, method: 'reihenfolge'}, today);
  assert.equal(JSON.stringify(state.verses), before);
  assert.deepEqual([info.answers, info.right, info.verses.length, state.place['114:1'], state.place['114:2']], [3, 2, 0, 1, 2]);
  const saved = cleanState(JSON.parse(JSON.stringify(pack())));
  assert.deepEqual(saved.place, state.place);
  assert.equal(merge(saved, cleanState({place: {'114:1': 2, '114:2': 1, '999:1': 2, '114:3': 7}})).place['114:1'], 2);
  assert.deepEqual(cleanState({place: {'999:1': 2, '114:3': 7}}).place, {});
  reset();
});
test('Kurs beenden: frei lernen, Stand bleibt, später fortsetzen, auch über zwei Geräte', async () => {
  const {merge, pack, cleanState, setStar, starred} = await import('../js/speicher.js');
  const copy = () => cleanState(JSON.parse(JSON.stringify(pack())));
  reset();
  P.setProfile({course: 'amma'});
  learn(suras[113], 1, {due: today});
  assert.equal(P.endedCourse(), null);
  P.renewPlan();
  const other = copy(); // das andere Gerät ist noch im Kurs
  other.profile.t -= 60; other.plan.since -= 60; other.plan.t -= 60;
  P.endCourse();
  assert.deepEqual([L.currentCourse().id, P.endedCourse().id, Object.keys(state.verses).length], ['frei', 'amma', 1]);
  assert.deepEqual(P.mainTasks(P.todaysPlan()).map(t => t.id), ['wiederholen', 'frei'], 'Wiederholungen bleiben');
  for (const both of [merge(copy(), other), merge(other, copy())]) assert.deepEqual([both.profile.course, both.profile.last, both.plan.tasks.some(t => t.id === 'frei')], ['frei', 'amma', true], 'der alte Plan kommt nicht zurück');
  P.setProfile({course: P.endedCourse().id});
  assert.deepEqual([L.currentCourse().id, P.endedCourse()], ['amma', null]);
  // Sterne: Reihenfolge wie angetippt, die letzte Änderung gewinnt
  setStar('paare', true); setStar('bauen', true); const before = copy(); setStar('paare', false); setStar('luecken', true);
  assert.deepEqual(starred(), ['bauen', 'luecken']);
  assert.deepEqual(merge(before, copy()).stars, copy().stars);
  assert.deepEqual(merge(copy(), before).stars, copy().stars);
  assert.deepEqual(cleanState({stars: {paare: 1, 'X!': {on: true, t: 1}, bauen: {on: 'ja', t: 5}, ganze: {on: true, t: 'x'}}}).stars, {bauen: {on: false, t: 5}});
  reset();
});
test('Tagesplan: bei zu vielen Wiederholungen nichts Neues', () => {
  reset();
  for (let verse = 1; verse <= 100; verse++) learn(suras[1], verse, {due: today});
  assert.ok(!P.mainTasks(P.todaysPlan()).some(t => t.id === 'neu'));
  assert.equal(P.mainTasks(P.todaysPlan())[0].goal, 100);
});
test('Tagesplan: ein kaputter Plan wird ersetzt', () => {
  reset();
  state.plan = {day: today, t: 1, tasks: [{id: 'sortieren', goal: 1, have: 0, sura: 999, from: 1, to: 2}]};
  assert.ok(P.todaysPlan().tasks.length >= 3);
});

// Zufällige Stände, um das Zusammenführen gründlich zu prüfen
let seed = 7;
const random = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
function randomState() {
  const verses = {}, days = {}, notes = {}, methods = {}, whole = {};
  for (let i = 0; i < 6; i++) {
    const last = 20000 + random(20);
    verses['114:' + (1 + random(6))] = [1 + random(50), 1 + random(9), last, last + random(9), random(2), random(9), random(3), random(60000), random(30), random(3) ? 20000 + random(9) : 0];
    days[20000 + random(5)] = {['g' + random(3)]: [1, 2, 3, 4, 5, 6, 7].map(() => random(9))};
    notes['n' + random(4)] = random(3) ? {text: 'x' + random(9), sura: random(116), verse: random(9), time: random(9)} : {gone: true, time: random(9)};
    methods[['luecken', 'paare'][random(2)]] = {['g' + random(3)]: [random(9), random(9), random(9)]};
    whole[1 + random(114)] = 20000 + random(9);
  }
  const profile = random(3) ? {course: ['gebet', 'amma'][random(2)], minutes: [5, 10][random(2)], t: random(5)} : {};
  const plan = random(3) ? {day: 20000 + random(2), t: random(4), tasks: [{id: 'neu', goal: 2, have: random(3)}]} : null;
  return cleanState({epoch: random(8) ? 1 : 2, verses, days, notes, methods, whole, profile, plan});
}
// Die Reihenfolge der Schlüssel ist beim Vergleich egal.
const same = (a, b, text) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), text);
test('Zusammenführen: Reihenfolge egal, Wiederholung ändert nichts', () => {
  for (let i = 0; i < 1500; i++) {
    const [a, b, c] = [randomState(), randomState(), randomState()];
    same(merge(a, b), merge(b, a), 'a+b = b+a');
    same(merge(merge(a, b), b), merge(a, b), 'noch einmal b ändert nichts');
    same(merge(merge(a, b), c), merge(a, merge(b, c)), '(a+b)+c = a+(b+c)');
    same(merge(a, a), a, 'a+a = a');
  }
});
test('Zusammenführen: Übungen von zwei Geräten zählen zusammen', () => {
  const phone = cleanState({days: {20000: {handy: [5, 4, 1, 60, 0, 1, 0]}}}), pc = cleanState({days: {20000: {rechner: [7, 7, 2, 90, 3, 0, 1]}}});
  assert.deepEqual(merge(phone, pc).days[20000], {handy: [5, 4, 1, 60, 0, 1, 0], rechner: [7, 7, 2, 90, 3, 0, 1]});
});
test('Abzeichen: zwei Bits je Methode', () => {
  let marks = withMark(0, 'ganze', 2);
  marks = withMark(marks, 'reihenfolge', 1);
  assert.deepEqual([markOf(marks, 'ganze'), markOf(marks, 'reihenfolge'), markOf(marks, 'paare')], [2, 1, 0]);
  assert.equal(markOf(withMark(marks, 'ganze', 1), 'ganze'), 2, 'wird nie schlechter');
});

test('Alter Stand: Stufen werden zu Versen, nichts geht verloren', () => {
  const old = {
    'verskarten.lernstand.v1': {
      sections: {'114-0': {level: 3, due: today + 2}, '1-1': {level: 5, due: today}, '999-0': {level: 1, due: 1}, '114-1': {level: 99, due: 5}},
      days: {[today - 1]: {verses: 12, right: 10, rounds: 3}}, hard: {'114:4': 2}, methods: {luecken: {verses: 5, right: 5, rounds: 1}}, marks: {luecken: {'114-0': 2}},
    },
    'verskarten.al-ikhlas.v1': {block: 0, order: [0, 1, 2, 3], solved: 4, done: []},
    'verskarten.notizen.v1': {list: [{id: 'nabc', text: 'Merke', sura: 109, verse: 3, time: 5}, null, {id: 3}]},
  };
  const next = fromOldVersion(key => old[key]);
  assert.deepEqual(Object.keys(next.verses).sort(), ['1:6', '1:7', '112:1', '112:2', '112:3', '112:4', '114:1', '114:2', '114:3', '114:4', '114:5'].sort());
  assert.equal(next.verses['114:1'].due, today + 2);
  assert.equal(next.verses['114:1'].due - next.verses['114:1'].last, 7);
  assert.equal(groupOf(next.verses['1:6']), 3, 'Stufe 5 sitzt');
  assert.ok(next.verses['114:4'].d > next.verses['114:1'].d);
  assert.equal(markOf(next.verses['114:2'].marks, 'luecken'), 2);
  assert.equal(markOf(next.verses['112:1'].marks, 'reihenfolge'), 1);
  assert.deepEqual(next.days[today - 1], {alt: [12, 10, 3, 0, 0, 0, 0]});
  assert.deepEqual(next.notes, {nabc: {text: 'Merke', sura: 109, verse: 3, time: 5}});
});
test('Sicherung: hin und zurück, alt und neu, Unsinn wird abgelehnt', () => {
  reset();
  learn(suras[113], 1);
  state.notes.nabc = {text: 'Merkhilfe', sura: 109, verse: 3, time: Date.now()};
  const text = exportText();
  eraseAll();
  takeIn(importText(text));
  assert.equal(state.verses['114:1'], undefined, 'nach dem Löschen kommt der alte Stand nicht von selbst zurück');
  takeIn(importText(text), {always: true});
  assert.ok(state.verses['114:1'], 'aber eine Sicherung lässt sich laden');
  assert.equal(state.notes.nabc.text, 'Merkhilfe');
  assert.equal(takeIn(importText(text), {always: true}), false, 'zweimal laden ändert nichts');
  const old = JSON.stringify({app: 'verskarten', data: {'verskarten.lernstand.v1': JSON.stringify({sections: {'113-0': {level: 1, due: today}}})}});
  assert.equal(Object.keys(importText(old).verses).length, 5);
  for (const bad of ['', '{}', '[1]', '{"app":"x"}', 'null']) assert.throws(() => importText(bad));
});
test('Prüfen: beliebiger Müll ergibt einen leeren, gültigen Stand', () => {
  for (const junk of [null, 5, 'x', [], {verses: 5, days: [1], notes: {a: 1}, plan: {day: 'x'}, profile: 'y'}, {verses: {'114:1': [NaN, 2], '200:1': [1, 1, 1, 1, 1, 1, 1, 1, 1], '114:2': [1, 5, 9, 3, 0, 0, 0, 0, 0]}}]) {
    const clean = cleanState(junk);
    assert.equal(Object.keys(clean.verses).length, 0);
    same(cleanState(pack(clean)), clean);
  }
});
test('Paare: jeder Abschnitt lässt sich schaffen', () => {
  for (const s of suras) for (const part of L.sectionsOf(s)) assert.ok(L.versesOf(part).some(v => s.verses[v - 1].includes(' ')), s.number + ':' + part.from);
});
test('Zusammenführen: Nach dem Löschen bleibt Neues erhalten, wenn der alte Stand noch einmal ankommt', () => {
  reset();
  learn(suras[113], 1);
  const old = cleanState(pack());
  eraseAll();
  learn(suras[112], 1);
  assert.equal(takeIn(old), false);
  assert.deepEqual(Object.keys(state.verses), ['113:1']);
  assert.equal(state.epoch, 1);
});
test('Prüfung: fragt nur Gelerntes, nichts doppelt, und verteilt sich auf die Suren', () => {
  reset();
  assert.deepEqual(L.examSteps(), []);
  for (const n of [1, 2, 3, 4, 5, 6]) learn(suras[113], n);
  for (const n of [1, 2, 3]) learn(suras[107], n);
  learn(suras[1], 255);
  for (let i = 0; i < 200; i++) {
    const steps = L.examSteps(5);
    assert.ok(steps.length >= 2);
    assert.deepEqual([...new Set(steps.slice(0, 2).map(x => x.sura))].sort(), [108, 114]);
    const asked = steps.flatMap(x => x.verses.map(v => x.sura + ':' + v));
    assert.equal(new Set(asked).size, asked.length);
    assert.ok(asked.every(key => state.verses[key]));
    for (const step of steps) assert.equal(step.verses[0], step.verse + 1);
  }
});

test('Islamisches Datum: bekannte Tage, Verschiebung und Monatswechsel', async () => {
  const {hijriDate} = await import('../js/werkzeug.js');
  const day = text => Date.parse(text) / 86400000;
  assert.equal(hijriDate(day('2026-12-27')), '18. Radschab 1448');
  assert.equal(hijriDate(day('2027-02-08')), '1. Ramadan 1448');
  assert.equal(hijriDate(day('2027-02-08'), -1), hijriDate(day('2027-02-07')));
  for (let d = day('2026-01-01'); d < day('2060-01-01'); d++) assert.match(hijriDate(d), /^([1-9]|[12]\d|30)\. \D+ 1[45]\d\d$/);
});

test('Mitlaufen: Zeiten lesen und jedes arabische Wort in der Umschrift finden', async () => {
  const {readParts, readTimes, reciters} = await import('../js/anhoeren.js');
  assert.deepEqual(readTimes('120 60 72 2:45 80').map(t => [t.word, t.start, t.end]), [[1, 1.2, 1.8], [2, 1.8, 2.52], [2, 2.52, 2.97], [3, 2.97, 3.77]]);
  const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  const counts = {};
  for (const s of suras) {
    const file = String(s.number).padStart(3, '0') + '.json';
    const starts = read('zeiten/umschrift/' + file).map(line => line.split(' ').map(Number));
    const {ar} = read('texte/' + file);
    assert.equal(starts.length, s.verses.length);
    starts.forEach((list, i) => {
      // Pausenzeichen sind keine Wörter, und ۞ am Anfang gehört zum ersten Wort.
      const words = ar[i].split(' ').filter(word => /[\u0621-\u064A\u0671]/.test(word));
      assert.equal(list.length, words.length, s.number + ':' + (i + 1));
      counts[s.number + ':' + (i + 1)] = words.length;
      assert.ok(list.every((at, k) => !/[ -]$/.test(s.verses[i].slice(at, list[k + 1]))), 'Wortgrenze verschoben ' + s.number + ':' + (i + 1));
      assert.ok(list[0] === 0 && list.every((at, k) => (k === 0 || at > list[k - 1]) && at < s.verses[i].length), s.number + ':' + (i + 1));
    });
  }
  // Alle Aufnahmen: jeder Vers da, jedes Wort mindestens einmal, alles der Reihe nach
  assert.equal(reciters.length, 14);
  const unknownAllowed = 0; // Verse, deren Wörter noch nicht zugeordnet sind (in der Datei „0:Dauer“)
  let unknown = 0;
  for (const {id} of reciters) {
    const again = read('zeiten/' + id + '/wiederholt.json');
    for (const s of suras) {
      const parts = readParts(read('zeiten/' + id + '/' + String(s.number).padStart(3, '0') + '.json'), again[s.number]);
      const main = parts.filter(part => part.main);
      const first = main[0].verse; // 0 = mit Basmala
      assert.ok(first === 1 || (first === 0 && s.number !== 1 && s.number !== 9), id + ' ' + s.number);
      assert.deepEqual(main.map(part => part.verse), Array.from({length: s.verses.length + 1 - first}, (_, i) => first + i), id + ' ' + s.number + ': Verse der Reihe nach');
      parts.forEach((part, i) => {
        const place = id + ' ' + s.number + ':' + part.verse + (part.main ? '' : ' noch einmal');
        const heard = new Set(part.words.map(t => t.word));
        const all = part.verse ? counts[s.number + ':' + part.verse] : 4;
        if (heard.has(0)) { if (part.verse) unknown++; assert.equal(heard.size, 1, place); return; }
        if (part.main) assert.equal(heard.size, all, place);
        assert.ok(Math.min(...heard) >= 1 && Math.max(...heard) <= all, place);
        assert.ok(part.words.every(t => t.end > t.start), place);
        assert.ok(part.end > part.start && (i === 0 || part.start >= parts[i - 1].end - 0.001), place);
      });
    }
  }
  assert.ok(unknown <= unknownAllowed, unknown + ' Verse ohne Wörter');
});

test('Wiederholte Abschnitte: Der Weg folgt dem Rezitator, solange er im Bereich bleibt', async () => {
  const {readParts, routeOf} = await import('../js/anhoeren.js');
  // Sure mit 8 Versen: Der Rezitator liest 1 bis 5, geht zu 1 zurück, liest bis 8 und danach 7 und 8 noch einmal.
  const at = second => second * 100 + ' 50 50';
  const lines = {0: at(0), 1: at(5), 2: at(10), 3: at(15), 4: at(20), 5: at(25), 6: at(55), 7: at(60), 8: at(65)};
  const parts = readParts(lines, ['1 ' + at(30), '2 ' + at(35), '3 ' + at(40), '4 ' + at(45), '5 ' + at(50), '7 ' + at(70), '8 ' + at(75)]);
  const way = (verses, practice) => routeOf(parts, verses, practice).map(part => part.verse).join(' ');
  assert.equal(way([0, 1, 2, 3, 4, 5, 6, 7, 8]), '0 1 2 3 4 5 1 2 3 4 5 6 7 8 7 8');
  assert.equal(way([0, 1, 2, 3, 4, 5, 6, 7, 8], true), '0 1 2 3 4 5 6 7 8', 'zum Üben jeder Vers einmal');
  assert.equal(way([1, 2, 3, 4]), '1 2 3 4', 'Vers 5 liegt außerhalb, danach ist Schluss');
  assert.equal(way([4, 5, 6]), '4 5 6', 'springt über den zweiten Durchgang');
  assert.equal(way([3]), '3');
});

test('Ton: Die Verzeichnisse der Aufnahmen führen zur richtigen Stelle', async () => {
  const {fileInfo, frameLength, placeOf} = await import('../js/ton.js');
  const {reciters} = await import('../js/anhoeren.js');
  // Alle 14 × 114 Aufnahmen haben ein Verzeichnis, und spätere Sekunden liegen weiter hinten in der Datei.
  const real = globalThis.fetch;
  globalThis.fetch = async file => new Response(readFileSync(new URL('../' + file, import.meta.url)));
  const infos = {};
  for (const reciter of reciters) for (const s of suras) {
    const info = infos[reciter.id + '/' + s.number] = await fileInfo(reciter, s.number);
    assert.ok(info && info.seconds > 0.01, reciter.id + ' Sure ' + s.number);
    assert.match(info.address, /^https:\/\/cdn\.mp3quran\.net\/audio\/.+\/\d{3}\.mp3$/);
    let last = -1;
    for (const time of [0, 5, 30, 60]) { const {byte} = placeOf(info, time); assert.ok(byte > last, reciter.id + ' ' + s.number); last = byte; }
  }
  globalThis.fetch = real;
  // Bei 128 kbit/s sind es 16 000 Byte je Sekunde.
  near(Math.round((placeOf(infos['118/67'], 101).byte - placeOf(infos['118/67'], 1).byte) / 1000) / 1600, 1);
  // Aufnahmen, in denen Browser danebenspringen, sind gekennzeichnet: die Lehrstimme überall, Yasser ad-Dossari in Sure 4.
  assert.ok(suras.every(s => infos['283/' + s.number].jumpy));
  assert.deepEqual(['89/4', '97/76', '97/100', '49/6', '89/2', '118/67'].map(k => infos[k].jumpy), [true, true, true, true, false, false]);
  // Al-Insān wechselt nach 177 Rahmen von 128 auf 192 kbit/s.
  const change = infos['97/76'];
  assert.deepEqual([placeOf(change, 0), placeOf(change, 177 * change.seconds + 0.001)], [{frame: 0, byte: 25674}, {frame: 177, byte: 99652}]);
  // Ein Rahmen mit 128 kbit/s und 44 100 Hz ist 417 Byte lang, mit Füllbyte 418. Anderes ist kein Rahmen.
  assert.equal(frameLength([255, 0xFB, 0x90, 0x64], 0, 44100), 417);
  assert.equal(frameLength([255, 0xFB, 0x92, 0x64], 0, 44100), 418);
  assert.equal(frameLength([255, 0xFB, 0x92, 0x64], 0, 48000), 0);
  assert.equal(frameLength([73, 68, 51, 3], 0, 44100), 0);
});

test('Laute: Für jeden der 28 Buchstaben gibt es einen Platz in der Tondatei', async () => {
  const {letters} = await import('../js/laute.js');
  assert.equal(letters.map(sign => sign.ar).join(''), 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي');
  const sound = readFileSync(new URL('../laute/buchstaben.mp3', import.meta.url));
  const seconds = sound.length * 8 / 96000; // 96 kbit/s
  assert.ok(seconds > 28 * 1.25 && seconds < 28 * 1.25 + 0.3, seconds + ' s');
  assert.match(readFileSync(new URL('../laute/QUELLE.txt', import.meta.url), 'utf8'), /Ibraheem alex[^]*GNU Free Documentation License/);
});

test('Namen der Juz: genau die ersten Wörter aus dem Quran', async () => {
  const {juzNames} = await import('../daten/juz.js');
  const verse = ([s, v]) => JSON.parse(readFileSync(new URL('../texte/' + String(s).padStart(3, '0') + '.json', import.meta.url), 'utf8')).ar[v - 1].replace(/^\u06DE[ \u00A0]*/, '');
  const plainLatin = text => text.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
  const check = ({name, ar, place}) => {
    assert.ok(verse(place) === ar || verse(place).startsWith(ar + ' '), name + ' steht nicht am Anfang von ' + place.join(':'));
    const [s, v] = place;
    assert.ok(plainLatin(suras[s - 1].verses[v - 1]).startsWith(plainLatin(name.replace(/ah$/, 'a'))), 'Umschrift passt nicht: ' + name);
  };
  assert.equal(juzNames.length, 30);
  juzNames.forEach((juz, i) => {
    check(juz);
    if (i) assert.deepEqual(juz.place, L.juzStarts[i], 'Juz ' + (i + 1)); else assert.deepEqual(juz.place, [2, 1]);
    if (juz.also) { check(juz.also); const [s, v] = juz.place; assert.ok(juz.also.place[0] === s && Math.abs(juz.also.place[1] - v) <= 6 && juz.also.place[1] !== v, juz.also.name); }
  });
  assert.deepEqual(juzNames.map((juz, i) => juz.known ? i + 1 : 0).filter(Boolean), [28, 29, 30]);
  assert.equal(juzNames.filter(juz => juz.also).length, 7);
  // Rangliste: jeder Juz genau einmal, Juz ʿAmma zuerst
  const {juzLevels, juzRanking, levelOfJuz} = await import('../daten/juz.js');
  assert.deepEqual([...juzRanking].sort((a, b) => a - b), Array.from({length: 30}, (_, i) => i + 1));
  assert.deepEqual([juzRanking[0], juzRanking[29], levelOfJuz(30), levelOfJuz(2), juzLevels.length], [30, 2, 0, 4, 5]);
  assert.match(L.juzCourse(juzRanking).info, /^Juz 30 · Juz 29 · .* · und 24 weitere$/);
});
test('Eigener Kurs: frei gewählte Juz in der gewählten Reihenfolge', () => {
  // Alle 30 zusammen: jeder Vers genau einmal
  const every = Array.from({length: 30}, (_, i) => i + 1);
  const verses = L.juzCourse(every).units.flatMap(unit => { const p = L.unitPart(unit); return L.versesOf(p).map(v => p.sura.number + ':' + v); });
  assert.equal(verses.length, 6236);
  assert.equal(new Set(verses).size, 6236);
  // Juz 30 allein: ganze Suren von vorn nach hinten, anders als der Kurs „Juz ʿAmma“
  const last = L.juzCourse([30]);
  assert.deepEqual(last.units, Array.from({length: 37}, (_, i) => 78 + i));
  assert.equal(last.name, 'Juz 30');
  assert.equal(L.juzCourse([2]).info, 'Al-Baqara, Verse 142–252');
  const two = L.juzCourse([30, 1]);
  assert.equal(two.info, 'Juz 30 · Juz 1');
  assert.equal(two.units[0], 78);
  assert.deepEqual(two.units[two.units.length - 1], [2, 1, 141, 'Al-Baqara, Verse 1–141']);
  assert.equal(L.juzCourse([30, 1]), two, 'immer dasselbe Objekt');
  // gespeichert wird nur eine gültige Auswahl
  const saved = juz => cleanState({profile: {t: 5, course: 'juz', juz}}).profile.juz;
  assert.deepEqual(saved([30, 29]), [30, 29]);
  for (const bad of [[31], [0], [1, 1], ['1'], 'x', [1.5]]) assert.equal(saved(bad), undefined);
});

test('Buchseiten: Jeder Vers steht auf genau einer der 604 Seiten', () => {
  assert.equal(pageStarts.length, 604);
  const seen = new Set();
  for (let page = 1; page <= 604; page++) for (const part of L.pageParts(page)) for (const verse of L.versesOf(part)) {
    const key = part.sura.number + ':' + verse;
    assert.ok(!seen.has(key), key);
    seen.add(key);
    assert.equal(L.pageOf([part.sura.number, verse]), page);
  }
  assert.equal(seen.size, 6236);
  assert.deepEqual(L.pageParts(604).map(p => [p.sura.number, p.from, p.to]), [[112, 1, 4], [113, 1, 5], [114, 1, 6]]);
  assert.deepEqual([L.pageOf([2, 255]), L.juzOfPage(42), L.juzOfPage(604), L.leavesOf(suras[1]).length], [42, 3, 30, 48]);
  assert.deepEqual(L.leavesOf(suras[1], 142, 160).map(x => [x.page, x.from, x.to]), [[22, 142, 145], [23, 146, 153], [24, 154, 160]]);
  const steps = L.bookSteps(L.pageParts(604));
  assert.equal(steps.length, 15);
  assert.deepEqual(steps[4], {type: 'buch', sura: 113, verse: 1, first: [112, 1], last: [114, 6]});
});
test('Lückentext im Buch: Zahl der Lücken und Antworten', () => {
  const words = 'قُلْ هُوَ ٱللَّهُ أَحَدٌ'.split(' ');
  assert.deepEqual(gapsFor(words), [2]); // das einzige Wort mit mehr als drei Buchstaben
  assert.equal(gapsFor(Array(20).fill('ٱلْعَٰلَمِينَ')).length, 3);
  assert.equal(gapsFor(Array(128).fill('ٱلْعَٰلَمِينَ')).length, 6);
  const word = arabic => ({arabic, latin: ''});
  const options = wordOptions(word('رَبِّ'), ['رَبَّ', 'مِن', 'مَا', 'ٱلْفَلَقِ', 'شَرِّ', 'وَ'].map(word)).map(o => o.arabic);
  assert.deepEqual([...options].sort(), ['رَبِّ', 'مِن', 'مَا', 'شَرِّ', 'ٱلْفَلَقِ'].filter(w => options.includes(w)).sort());
  assert.equal(options.length, 4);
  assert.ok(options.includes('رَبِّ') && !options.includes('رَبَّ'), 'nicht zweimal dieselben Buchstaben');
});
test('Vers oder Hadith am Tag: Verse stimmen wörtlich mit texte/ überein, Hadithe haben eine Quelle', async () => {
  const {quotes} = await import('../daten/worte.js');
  assert.equal(quotes.length, 24);
  assert.equal(new Set(quotes.map(q => q.ar)).size, 24);
  for (const q of quotes) {
    assert.ok(q.tr);
    assert.ok(q.ar.length < 200 && q.de.length < 200, q.de);
    if (q.hadith) { assert.match(q.source, /\d+$/); assert.ok(['ṣaḥīḥ', 'ḥasan'].includes(q.grade)); continue; }
    const {ar, de} = JSON.parse(readFileSync(new URL('../texte/' + String(q.sura).padStart(3, '0') + '.json', import.meta.url), 'utf8'));
    assert.equal(q.ar, ar[q.verse - 1]);
    assert.equal(q.de, de[q.verse - 1]);
    assert.equal(q.tr, JSON.parse(readFileSync(new URL('../texte/tr/' + String(q.sura).padStart(3, '0') + '.json', import.meta.url), 'utf8')).tr[q.verse - 1]);
  }
});
test('Haken: erst nach zwei fehlerfreien Tagen, Fehler gehen einen Schritt zurück', () => {
  eraseAll();
  const day = 20000;
  const place = L.wholeSura(suras[111]);
  const round = (today, answer, verses = [1, 2, 3, 4]) => { L.recordRun({results: Object.fromEntries(verses.map(v => ['112:' + v, [].concat(answer)]))}, today); return L.sealOf([place]); };
  const known = {ok: true, grade: 3, free: true}, unsure = {ok: false, grade: 2, free: true}, forgotten = {ok: false, grade: 1, free: true}, picked = {ok: true, grade: 3}, slip = {ok: false, grade: 1};
  // Wiedererkennen, Mühe oder ein Fehler unterwegs reichen nicht.
  for (const answers of [picked, unsure, forgotten, [slip, known], [forgotten, known]]) assert.equal(round(day, answers).once, 0, JSON.stringify(answers));
  assert.ok(L.isLearned(place), 'geübt ist es trotzdem');
  // Drei von vier Versen sind noch nicht alles.
  assert.deepEqual(round(day, known, [1, 2, 3]), {level: 0, once: 3, twice: 0, all: 4});
  assert.equal(L.sealStep([place], day).from, 1);
  assert.equal(round(day, [picked, known], [4]).level, 1);
  // Am selben Tag noch einmal zählt nicht, an einem anderen Tag schon.
  assert.equal(round(day, known).level, 1);
  assert.equal(L.sealStep([place], day), undefined, 'heute geht nichts mehr');
  assert.equal(L.sealStep([place], day + 1).to, 4);
  assert.equal(round(day + 3, known).level, 2);
  // Wiedererkennen nimmt den Haken nicht weg. Einen Vers nicht gewusst: einen Schritt zurück, und einmal richtig holt ihn wieder.
  assert.equal(round(day + 4, slip).level, 2);
  assert.deepEqual(round(day + 5, forgotten, [2]), {level: 1, once: 4, twice: 3, all: 4});
  assert.equal(round(day + 5, known, [2]).level, 1);
  assert.equal(round(day + 6, known, [2]).level, 2);
  assert.equal(L.sealOf([place, L.wholeSura(suras[112])]).level, 0, 'mehrere Suren: alle müssen sitzen');
  // Speichern, Laden und Zusammenführen behalten den Zähler. Ein Stand ohne ihn fängt bei null an.
  const saved = cleanState(JSON.parse(JSON.stringify(pack())));
  assert.deepEqual([saved.verses['112:2'].right, saved.verses['112:2'].rightDay], [2, day + 6]);
  assert.deepEqual(merge(saved, cleanState({})).verses['112:2'], merge(cleanState({}), saved).verses['112:2']);
  const old = pack();
  old.verses['112:2'] = old.verses['112:2'].slice(0, 10);
  assert.equal(cleanState(old).verses['112:2'].right, 0);
  old.verses['112:2'] = [...old.verses['112:2'], 9, 0];
  assert.equal(cleanState(old).verses['112:2'].right, 0);
  eraseAll();
});
test('Besondere Verse: Stellen gibt es, jeder Hadith hat Wortlaut, Quelle und eine gute Stufe', async () => {
  const {treasures} = await import('../daten/besondere.js');
  const {texts} = await import('../sprachen/tr.js');
  assert.equal(new Set(treasures.map(t => t.id)).size, treasures.length);
  for (const t of treasures) {
    for (const unit of t.units) { const part = L.unitPart(unit); assert.ok(part.from <= part.to && part.to <= part.sura.verses.length, t.id); }
    assert.ok(t.reports.length, t.id);
    for (const text of [t.name, t.effect, t.note, ...t.reports.map(r => r.when)].filter(Boolean)) assert.ok(texts[text], 'fehlt auf Türkisch: ' + text);
    for (const r of t.reports) {
      assert.ok(['ṣaḥīḥ', 'ḥasan'].includes(r.grade), r.source);
      assert.match(r.ar, /^[^A-Za-z]+$/);
      assert.ok(r.de && r.tr && r.source);
      // Ohne own ist der Text ein Zitat von HadeethEnc.com und hat dort eine Nummer.
      assert.ok(typeof r.link === 'number' ? !r.own : /^(bukhari|muslim|tirmidhi|abudawud):\d+$/.test(r.link) && r.own.includes('de'), r.source);
      const number = /\d+$/.exec(r.source);
      if (number && typeof r.link === 'string') assert.ok(r.link.endsWith(':' + number[0]), r.source);
    }
  }
  // Der Satz aus Vers 3:173 in der Notiz ist wörtlich.
  const {de} = JSON.parse(readFileSync(new URL('../texte/003.json', import.meta.url), 'utf8'));
  assert.ok(de[172].includes(/„(.+)“/.exec(treasures.find(t => t.id === 'hasbunallah').note)[1]));
  // Im Kurs steht alles außer der längsten Sure.
  const course = L.courseById('besondere');
  assert.equal(course.units.length, treasures.filter(t => !t.long).flatMap(t => t.units).length);
  assert.ok(course.units.flatMap(L.lessonsOf).length < 40);
});
test('Arabisch lesen: Wörter stimmen mit dem Quran überein und brauchen nur Gelerntes', async () => {
  const R = await import('../js/schrift.js');
  const {readTimes} = await import('../js/anhoeren.js');
  const {words} = await import('../daten/schrift.js');
  const {texts} = await import('../sprachen/tr.js');
  const file = (folder, n) => JSON.parse(readFileSync(new URL('../' + folder + String(n).padStart(3, '0') + '.json', import.meta.url), 'utf8'));
  const known = new Set(['alif']);
  const basics = R.lessons.filter(l => !l.part).flatMap(l => l.signs || []).map(R.signById);
  const letters = R.signs.filter(s => !s.mark);
  assert.equal(letters.length, 29, '28 Buchstaben und Hamza');
  for (const lesson of R.lessons.filter(l => !l.part)) {
    for (const id of lesson.signs || []) known.add(id);
    for (const word of R.wordsOf(lesson.id)) {
      const [n, verse, at] = word.place;
      const arabic = file('texte/', n).ar[verse - 1].replace(/^\u06DE /, '').split(/ (?![\u06D6-\u06ED]+(?: |$))/)[at - 1]; // Pausenzeichen sind keine Wörter
      assert.equal(word.ar.normalize('NFC'), arabic.normalize('NFC'), word.place.join(':'));
      // Die Umschrift ist dieselbe wie im Vers. Ein Bindestrich vor dem nächsten Wort zählt nicht mit.
      const starts = file('zeiten/umschrift/', n)[verse - 1].split(' ').map(Number);
      const plain = text => text.toLowerCase().replace(/[ ʾ-]/g, '');
      if (lesson.id !== 'b13') assert.equal(plain(suras[n - 1].verses[verse - 1].slice(starts[at - 1], starts[at])), plain(word.tr), word.place.join(':'));
      const times = readTimes(file('zeiten/283/', n)[verse]);
      assert.equal(times.filter(t => t.word === at).length, 1, 'eindeutige Stelle in der Aufnahme ' + word.place.join(':'));
      for (const sign of basics) if (R.findSign(word.ar, sign) && lesson.signs) assert.ok(known.has(sign.id) || (sign.id === 'alif' && known.has('langa')), word.ar + ' braucht ' + sign.id + ' in ' + lesson.id);
    }
  }
  assert.ok(R.allWords.length > 280);
  // Beispiele: Das Zeichen kommt im Wort wirklich vor, und der Text bleibt beim Einfärben gleich.
  for (const sign of R.signs) {
    assert.ok(!sign.word || R.findSign(R.exampleOf(sign).ar, sign), sign.id);
    assert.ok(texts[sign.sound] && texts[sign.look], 'Türkisch fehlt: ' + sign.id);
    assert.ok(sign.mark || R.allWords.filter(w => R.findSign(w.ar, sign) && R.lettersIn(w.ar).length < 6).length >= 3, 'zu wenige Wörter mit ' + sign.id);
  }
  for (const lesson of R.lessons) assert.ok(texts[lesson.name] && texts[lesson.intro], 'Türkisch fehlt: ' + lesson.id);
  assert.equal(new Set(R.lessons.flatMap(l => l.signs || [])).size, R.signs.length, 'jedes Zeichen kommt genau in einer Lektion dran');
  assert.ok(Object.keys(words).every(id => R.lessonById(id)));
});
test('Arabisch lesen: Lektionen, Antworten, Wiederholung und Haken', async () => {
  const R = await import('../js/schrift.js');
  eraseAll();
  const day = 20000;
  for (const lesson of R.lessons) for (let i = 0; i < 5; i++) {
    const steps = R.readingSteps(lesson);
    assert.ok(steps.length >= 5 && steps.length <= 30, lesson.id + ' ' + steps.length);
    for (const id of lesson.signs || []) assert.ok(steps.some(s => s.type === 'zeigen' && s.sign === id) && steps.filter(s => [s.sign, s.mark, s.word?.rule].includes(id) && s.type !== 'zeigen').length >= 2, id);
    const known = R.lessons.slice(0, R.lessons.indexOf(lesson) + 1).flatMap(l => l.signs || []);
    for (const step of steps.filter(s => /^silbe/.test(s.type))) {
      assert.ok(known.includes(step.letter) && known.includes(step.mark));
      const {right, options} = R.syllableOptions({...step, known});
      assert.ok(options.length === 4 && options.includes(right) && new Set(options.map(o => o.tr)).size === 4, lesson.id + ' ' + options.map(o => o.tr));
    }
  }
  for (const word of R.allWords) { const others = R.similarWords(word); assert.ok(others.length === 3 && new Set([word, ...others].map(w => w.tr)).size === 4, word.tr); }
  assert.deepEqual([R.distance('qāla', 'qīla'), R.distance('', 'abc'), R.distance('huwa', 'huwa')], [1, 3, 0]);
  // Ein Fehler: geübt, aber kein Schritt zum Haken. Der Buchstabe kommt morgen wieder.
  const lesson = R.lessons[0];
  const run = (results, right, answers) => ({lesson, results, right, answers, time: 60});
  R.recordReading(run({ba: [true, false], ta: [true]}, 2, 3), day);
  assert.ok(R.wasRead(lesson) && R.readingLevel(lesson) === 0);
  assert.equal(state.signs.ba.due, day + 1);
  assert.ok(state.signs.ta.s > 5 * state.signs.ba.s, 'Gewusstes hält länger');
  assert.deepEqual([R.dueSigns(day).length, R.dueSigns(day + 1).map(s => s.id).sort().join()], [0, 'ba,ta']);
  assert.equal(R.nextReading().id, 'b2');
  for (const [today, level] of [[day, 1], [day, 1], [day + 1, 2], [day + 2, 2]]) { R.recordReading(run({ba: [true]}, 1, 1), today); assert.equal(R.readingLevel(lesson), level); }
  // Speichern, prüfen, zusammenführen
  const saved = cleanState(JSON.parse(JSON.stringify(pack())));
  assert.deepEqual([saved.signs, saved.reading], [state.signs, state.reading]);
  const later = cleanState({epoch: saved.epoch, signs: {ba: {...saved.signs.ba, due: 30000, t: saved.signs.ba.t + 1}}, reading: {b1: {...saved.reading.b1, times: 99, t: saved.reading.b1.t + 1}}});
  assert.deepEqual(merge(saved, later).signs, merge(later, saved).signs);
  assert.deepEqual([merge(saved, later).signs.ba.due, merge(saved, later).reading.b1.times], [30000, 99]);
  assert.deepEqual(cleanState({signs: {ba: 1, 'X!': saved.signs.ba, ta: {...saved.signs.ba, s: -1}}, reading: {b1: {times: 'x'}, b2: null}}).signs, {});
  // Ein einzelnes Wort aus der Aufnahme
  const {wordPart} = await import('../js/anhoeren.js');
  const part = wordPart([{verse: 1, main: false, words: []}, {verse: 1, main: true, words: [{word: 1, start: 1, end: 2}, {word: 2, start: 2, end: 3}]}], 1, 2);
  assert.deepEqual([part.start, part.end], [1.95, 3.04]);
  assert.deepEqual([wordPart([{verse: 1, main: true, words: [{word: 1, start: 1, end: 2}, {word: 2, start: 2, end: 3}]}], 1, 1, 2)].map(p => [p.start, p.end])[0], [0.95, 3.04]);
  eraseAll();
});
test('Lesen wie im Mushaf: Der Kurs kennt jedes Zeichen im Quran, und seine Regeln stimmen überall', async () => {
  const R = await import('../js/schrift.js');
  const {texts} = await import('../sprachen/tr.js');
  const file = (folder, n) => JSON.parse(readFileSync(new URL('../' + folder + String(n).padStart(3, '0') + '.json', import.meta.url), 'utf8'));
  const quran = suras.map(s => ({s, ar: file('texte/', s.number).ar, starts: file('zeiten/umschrift/', s.number)}));
  // 1. Jedes Zeichen im Text kommt im Kurs vor. Nur fünf Stellen haben ein eigenes, und die nennt die letzte Lektion.
  const taught = new Set(R.signs.flatMap(sign => [...sign.ar, ...(sign.show || ''), ...sign.look.replace(/[^\u0600-\u06FF]/g, '')]).concat([...'أإؤئءآ\u064B\u064D \u0640']));
  const special = quran.flatMap(({s, ar}) => ar.flatMap((text, i) => [...text].some(c => !taught.has(c)) ? [s.number + ':' + (i + 1)] : []));
  assert.deepEqual(special, ['11:41', '12:11', '21:88', '41:44', '52:37']);
  for (const place of special) assert.ok(R.lessonById('m10').intro.includes(place));
  // 2. Die Regel für das n: Ein Sukūn steht nur vor den sechs Kehllauten, sonst nie.
  const pairs = quran.flatMap(({ar}) => ar.flatMap(text => [...text.matchAll(/ن(\u0652?) ([\u0621-\u064A])/g)].map(m => [Boolean(m[1]), m[2]])));
  assert.ok(pairs.length > 3500);
  for (const [clear, letter] of pairs) assert.equal(clear, 'ءأإهعحغخ'.includes(letter), letter);
  assert.ok(quran.every(({ar}) => ar.every(text => !/[نًٌٍ]ا?ى?\u0652? ?ب/.test(text.replace(/[\u06D6-\u06DC]/g, '')) || /[\u06E2\u06ED]/.test(text))), 'vor b steht das kleine Mīm');
  // 3. Wörter: Text, Umschrift und Ton stimmen, die falschen Antworten sind wirklich andere.
  const {readTimes} = await import('../js/anhoeren.js');
  const plain = text => text.toLowerCase().replace(/[ ʾ-]/g, '');
  for (const lesson of R.lessons.filter(l => l.part === 2)) {
    assert.ok(texts[lesson.name] && texts[lesson.intro], lesson.id);
    for (const word of R.wordsOf(lesson.id)) {
      const [n, verse, at, many = 1] = word.place;
      const {ar, starts, s} = quran[n - 1];
      const list = ar[verse - 1].replace(/^\u06DE /, '').split(/ (?![\u06D6-\u06ED]+(?: |$))/);
      assert.equal(word.ar.normalize('NFC'), list.slice(at - 1, at - 1 + many).map(w => w.replace(/ [\u06D6-\u06DC\u06E9 ]+$/, '')).join(' ').normalize('NFC'), word.place.join(':'));
      const from = starts[verse - 1].split(' ').map(Number);
      assert.equal(plain(s.verses[verse - 1].slice(from[at - 1], from[at - 1 + many])), plain(word.tr), word.place.join(':'));
      if (lesson.id === 'm3') assert.equal(at, list.length, 'am Versende');
      const times = readTimes(file('zeiten/283/', n)[verse]).map(t => t.word);
      for (let k = at; k < at + many; k++) assert.equal(times.filter(w => w === k).length, 1, word.place.join(':'));
      if (word.wrong.length) assert.ok(word.wrong.length === 3 && new Set([word.tr, ...word.wrong]).size === 4, word.tr);
      if (word.rule) assert.ok(R.findSign(word.ar, {id: word.rule}), word.tr);
    }
  }
  // 4. Bei der Regel zum n passt jedes Beispiel zum nächsten Buchstaben.
  const next = {nklar: 'ءأإهعحغخ', nweg: 'يرملون', nmim: 'ب', nversteckt: 'تثجدذزسشصضطظفقك'};
  for (const word of R.wordsOf('m5')) assert.ok(next[word.rule].includes(word.ar.split(' ')[1][0]), word.tr);
  for (const word of R.wordsOf('m7').filter(w => w.rule !== 'kurz')) assert.equal(word.ar.includes('\u0653'), word.rule !== 'dehn2', word.tr);
});
test('Türkisch: feste Texte, Muster und verschachtelte Texte', async () => {
  const {t, useTable} = await import('../js/sprache.js');
  const {suraNames, texts} = await import('../sprachen/tr.js');
  assert.equal(t('Heute'), 'Heute', 'ohne Tabelle bleibt alles deutsch');
  useTable(texts);
  const examples = {
    'Heute': 'Bugün', 'Vers 3': '3. ayet', 'Verse 1–5': '1–5. ayetler', '1 Vers': '1 ayet', 'Weiter: Verse 6–10': 'Devam: 6–10. ayetler', 'Los geht’s: Wiederholen · 9 Min.': 'Haydi: Tekrar · 9 dk.',
    'Vers 3 · 2. von 3 Mal · Durchgang 2 · jetzt du': '3. ayet · 2/3. kez · 2. tur · şimdi sen', 'Nâs, Verse 1–5, dreimal': 'Nâs, 1–5. ayetler, üç kez', '0:12 von 1:03': '0:12 / 1:03', ' von ': ' von ', 'Nâs · von Anfang an': 'Nâs · baştan',
    'Al-Fātiḥa und elf kurze Suren. Der beste Einstieg. 16 Lektionen.': 'Fâtiha ve on bir kısa sure. En iyi başlangıç. 16 ders.', ' und braucht Internet. Erst beim Abspielen verbindet sich dein Gerät dorthin und überträgt wie bei jedem Seitenaufruf deine IP-Adresse. ': '. İnternet gerekir. Cihazın oraya ancak çalmaya başlayınca bağlanır ve her site ziyaretinde olduğu gibi IP adresini iletir. ',
    'Gesucht ist Vers 2. Er beginnt mit „Allāhuṣ-ṣamad“.': 'Aranan 2. ayet. Şöyle başlıyor: “Allāhuṣ-ṣamad”.', '12:30': '12:30',
  };
  for (const [german, turkish] of Object.entries(examples)) assert.equal(t(german), turkish);
  // Jeder Platzhalter links kommt auch rechts vor und umgekehrt.
  for (const [german, turkish] of Object.entries(texts)) {
    const holes = text => [...text.matchAll(/\{(\w)\}/g)].map(m => m[1]).sort().join();
    assert.equal(holes(german), holes(turkish), german);
  }
  assert.equal(suraNames.length, 114);
  assert.equal(new Set(suraNames).size, 114);
  useTable({});
  for (const s of suras) {
    const {tr} = JSON.parse(readFileSync(new URL('../texte/tr/' + String(s.number).padStart(3, '0') + '.json', import.meta.url), 'utf8'));
    assert.equal(tr.length, s.verses.length);
    assert.ok(tr.every(text => text.trim()));
  }
});
test('Ziel „lernen und verstehen“: Schritte, Zähler und Zusammenführen', () => {
  const section = {sura: suras[111], from: 1, to: 4};
  const profile = state.profile;
  state.profile = {t: 1};
  assert.ok(!L.lessonSteps(section).some(step => step.type === 'bedeutung'));
  state.profile = {t: 1, goal: 'verstehen'};
  assert.equal(L.lessonSteps(section).filter(step => step.type === 'bedeutung').length, 4);
  state.profile = profile;
  const {goal, sense} = {goal: cleanState({profile: {t: 1, goal: 'verstehen'}}).profile.goal, sense: cleanState({sense: {'112:1': 2, '112:9': 1, '113:1': 7, x: 1}}).sense};
  assert.equal(goal, 'verstehen');
  assert.equal(cleanState({profile: {t: 1, goal: 'quatsch'}}).profile.goal, undefined);
  assert.deepEqual(sense, {'112:1': 2});
  const both = merge(cleanState({sense: {'112:1': 1, '112:2': 2}}), cleanState({sense: {'112:1': 2}}));
  assert.deepEqual(both.sense, {'112:1': 2, '112:2': 2});
  // Nur die Bedeutung geübt: Der Vers selbst bleibt, wie er war.
  eraseAll();
  const info = L.recordRun({results: {'112:1': [{ok: false, grade: 1, free: false, sense: true}], '112:2': [{ok: true, grade: 3, free: false, sense: true}]}, method: 'bedeutung'});
  assert.deepEqual([info.verses.length, info.touched, info.answers, info.right], [0, 2, 2, 1]);
  assert.deepEqual([Object.keys(state.verses).length, state.sense], [0, {'112:1': 1, '112:2': 2}]);
  eraseAll();
  assert.deepEqual(state.sense, {});
});

test('Version: in sw.js und in den Einstellungen steht dieselbe', () => {
  const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  assert.equal(/const VERSION = '([\d.]+)'/.exec(read('sw.js'))[1], /export const version = '([\d.]+)'/.exec(read('js/seiten/mehr.js'))[1]);
});
