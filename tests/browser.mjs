// BROWSER-TESTS: Bedienen die App wie ein Mensch, auf einem simulierten iPhone und am PC.
// Starten: node tests/browser.mjs            alle Teile
//          node tests/browser.mjs lektion,wege   nur diese Teile
// Braucht Playwright mit Chromium. Der Teil „ton“ spielt echte Aufnahmen und braucht Internet.
import assert from 'node:assert/strict';
import {execSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const {chromium, devices} = require('playwright');
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'verskarten-'));
const phone = {...devices['iPhone 13'], deviceScaleFactor: 1};
const desktop = {viewport: {width: 1360, height: 850}};

// Kleiner Server, der sich auch ausschalten lässt (kein Internet)
const types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'};
function serve(folder) {
  return new Promise(resolve => {
    const site = {on: true, folder};
    const server = http.createServer((request, response) => {
      if (!site.on) return request.socket.destroy();
      let file = path.join(site.folder, decodeURIComponent(request.url.split('?')[0]).replace('/verskarten/', '/'));
      if (file.endsWith('/')) file += 'index.html';
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
      response.writeHead(200, {'content-type': types[path.extname(file)] || 'text/plain', 'cache-control': 'max-age=600'});
      response.end(fs.readFileSync(file));
    }).listen(0, () => { site.url = 'http://localhost:' + server.address().port + '/verskarten/'; site.close = () => server.close(); resolve(site); });
  });
}
const copyApp = folder => { fs.rmSync(folder, {recursive: true, force: true}); fs.cpSync(root, folder, {recursive: true, filter: f => !/\/(\.git|tests)$/.test(f)}); };

// Helfer in der Seite: die Module der App, wie sie gerade laufen
const inPage = `window.app = async () => { const names = ['speicher','lernen','sprache','buch','plan','runde','aufgaben','anhoeren','mitlaufen','abgleich','vorlieben','texte','werkzeug','gedaechtnis','schrift','namen']; const m = {}; for (const n of names) Object.assign(m, await import('./js/' + n + '.js')); return m; };
// Löst einen Schritt im Kurs „Arabisch lesen“
window.solveLetter = async right => {
  const a = await app(); const run = a.currentReading(); if (!run) return 'fertig'; const step = run.steps[run.index]; const body = document.getElementById('stageBody');
  const sheetNext = document.getElementById('sheetNext'); if (!document.getElementById('sheet').hidden && !sheetNext.hidden) { sheetNext.click(); return step.type; }
  if (step.type === 'intro' || step.type === 'zeigen' || step.type === 'alphabet') { body.querySelector('.stack .action').click(); return step.type; }
  if (step.type === 'seite') { body.querySelector(right ? '.rate.good' : '.rate.bad').click(); return step.type; }
  if (step.type === 'lesen') { body.querySelector('.stack .action').click(); body.querySelector(right ? '.rate.good' : '.rate.bad').click(); return step.type; }
  const sign = step.sign && a.signById(step.sign); const cards = [...body.querySelectorAll('.options .card')]; const said = c => c.lastElementChild.textContent.trim(); const box = body.querySelector('.glyphBox');
  const letter = step.letter && a.signById(step.letter); const vowel = {'\\u064E': 'a', '\\u0650': 'i', '\\u064F': 'u', '\\u064Eا': 'ā', '\\u0650ي': 'ī', '\\u064Fو': 'ū', '\\u064Bا': 'an', '\\u064D': 'in', '\\u064C': 'un'};
  const rule = step.type === 'regel' && a.signById(step.word.rule);
  const fits = {regel: c => said(c) === a.t(rule ? rule.short : a.lessonById(step.lesson).other), zeichenFinden: c => said(c) === a.shown(sign), laut: c => said(c).endsWith(' ' + a.nameOf(sign)), form: c => said(c).endsWith(' ' + a.nameOf(sign)), finden: c => said(c) === sign.ar, gehoert: c => said(c) === sign.ar, zeichen: c => said(c) === a.t(sign.sound), wort: c => said(c) === step.word?.tr, wortFinden: c => said(c) === step.word?.ar,
    silbe: c => said(c) === a.spell(letter.sign + vowel[box.textContent.slice(letter.ar.length)]), silbeFinden: c => said(c).startsWith(letter.ar) && a.spell(letter.sign + vowel[said(c).slice(letter.ar.length)]) === box.textContent}[step.type];
  if (cards.length !== 4 || new Set(cards.map(said)).size !== 4 || cards.filter(fits).length !== 1) throw new Error('Aufgabe unklar: ' + step.type + ' ' + cards.map(said).join('|') + ' | ' + box.textContent);
  (right ? cards.find(fits) : cards.find(c => !fits(c))).click(); press('Enter'); return step.type;
};
window.solveName = async right => {
  const a = await app(); const run = a.currentNames(); if (!run) return 'fertig'; const step = run.steps[run.index]; const body = document.getElementById('stageBody');
  const sheetNext = document.getElementById('sheetNext'); if (!document.getElementById('sheet').hidden && !sheetNext.hidden) { sheetNext.click(); return 'weiter'; }
  if (step.type === 'zeigen') { body.querySelector('.stack .action').click(); return step.type; }
  const n = a.nameById(step.id); const want = step.type === 'bedeutung' ? a.nameMeaning(n) : a.nameText(n); const cards = [...body.querySelectorAll('.options .card')]; const said = c => c.lastElementChild.textContent;
  if (cards.length !== 4 || new Set(cards.map(said)).size !== 4 || cards.filter(c => said(c) === want).length !== 1) throw new Error('Aufgabe unklar ' + JSON.stringify(step) + cards.map(said));
  cards.find(c => (said(c) === want) === right).click(); press('Enter'); return step.type;
};
window.press = key => document.body.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true}));
// Löst den aktuellen Schritt. right = richtig oder (beim ersten Mal) falsch
window.solveStep = async right => {
  const a = await app(); const run = a.currentRun(); if (!run || run.finished) return 'fertig';
  const step = run.steps[run.index]; if (!step) return 'fertig';
  const body = document.getElementById('stageBody'); const q = s => [...body.querySelectorAll(s)]; const s = a.suras[step.sura - 1];
  const sheetNext = document.getElementById('sheetNext'); if (!document.getElementById('sheet').hidden && !sheetNext.hidden) { sheetNext.click(); return step.type; }
  if (step.type === 'kennen') { for (let i = 0; i < 3; i++) body.querySelector('.stack .action')?.click(); return step.type; }
  if (step.type === 'reihenfolge') { for (let k = 0; k < step.verses.length; k++) { const want = a.verseText(s, step.verses[k]); const cards = q('.card:not(:disabled)'); if (!right && k === 0) cards.find(c => c.querySelector('span').textContent !== want).click(); cards.find(c => c.querySelector('span').textContent === want).click(); } press('Enter'); return step.type; }
  if (step.type === 'bauen') { const words = a.verseText(s, step.verse).split(' '); const head = body.querySelector('h2').textContent.match(/(?:Teil|bölüm) (\\d+)/); const from = head ? (head[1] - 1) * 8 : 0; const want = words.slice(from, head ? from + 8 : words.length);
    const small = w => { const at = w.search(/\\p{L}/u); return at < 0 ? w : w.slice(0, at) + w[at].toLowerCase() + w.slice(at + 1); };
    if (!right) { const bad = q('.word').filter(b => b.dataset.word !== small(want[0])); if (bad.length) { bad[0].click(); bad[0].click(); } }
    for (const w of want) q('.word:not(:disabled)').find(b => b.dataset.word === small(w)).click(); press('Enter'); return step.type; }
  if (step.type === 'bedeutung') { const cards = q('.options .card'); const cut = (x, n) => { const u = x.split(' '); return u.length <= n ? x : u.slice(0, n).join(' ') + ' …'; }; const wanted = [cut(a.meaningOf(s, step.verse), 16), cut(a.verseText(s, step.verse), 8)]; const good = cards.find(c => wanted.includes(c.querySelector('span').textContent)); if (!good) throw new Error('keine richtige Bedeutung ' + JSON.stringify(step)); (right ? good : cards.find(c => c !== good)).click(); if (right) press('Enter'); return step.type; }
  if (['luecken', 'naechster', 'hoeren', 'nummer'].includes(step.type)) { const cards = q('.options .card'); const full = a.verseText(s, step.verse); const words = full.split(' ');
    const fits = step.type === 'luecken' ? (() => { const shown = body.querySelector('.question .verse').textContent.replace(/^… /, '').replace(/ …$/, '').split(' '); const gap = shown.indexOf('＿＿＿'); for (let i = 0; i + shown.length <= words.length; i++) if (shown.every((w, k) => k === gap || w === words[i + k])) return [words[i + gap]]; return []; })() : [words.length > 8 ? words.slice(0, 8).join(' ') + ' …' : full];
    const good = cards.find(c => fits.includes(c.querySelector('span').textContent)); if (!good) throw new Error('keine richtige Antwort ' + JSON.stringify(step)); (right ? good : cards.find(c => c !== good)).click(); if (right) press('Enter'); return step.type; }
  if (step.type === 'buch') { let first = !right; for (let guard = 0; document.querySelector('.gap.here') && guard++ < 12;) { const want = document.querySelector('.gap.here .ink').textContent.split('\u00a0').find(x => /[\u0621-\u064a\u0671]/.test(x)); const cards = q('.bookPanel .card'); const good = cards.find(c => c.querySelector('[lang=ar]').textContent === want); if (first) { first = false; for (const c of cards.filter(c => c !== good).slice(0, 2)) c.click(); } good.click(); }
    const at = run.index; for (let k = 0; k < 60 && a.currentRun() && a.currentRun().index === at && !run.finished; k++) await new Promise(r => setTimeout(r, 50)); return step.type; }
  if (step.type === 'aufsagen') { let guard = 0; while (!body.querySelector('.rating') && guard++ < 20) { body.querySelector('.stack .action').click(); await new Promise(r => setTimeout(r, 0)); } body.querySelector(right ? '.rate.good' : '.rate.bad').click(); return step.type; }
  if (step.type === 'ganze' || step.type === 'weiter') { const more = body.querySelector('.stack .action'); for (let i = 0; i < step.verses.length; i++) more.click(); if (!right) body.querySelector('.whole button').click(); more.click(); return step.type; }
  if (step.type === 'paare') { const [first, last] = q('.options'); let guard = 0; while (first.querySelector('button:not(:disabled)') && guard++ < 50) { for (const x of first.querySelectorAll('button:not(:disabled)')) { for (const y of last.querySelectorAll('button:not(:disabled)')) {
      const t = (x.dataset.text + ' ' + y.dataset.text).replace(/ … … /, ' '); const ok = s.verses.some((_, i) => { const w = a.verseText(s, i + 1).split(' '); const m = Math.ceil(w.length / 2); const h = [w.slice(0, m).join(' ') + ' …', '… ' + w.slice(m).join(' ')]; const cut = (z, n, end) => { const u = z.split(' '); return u.length <= n ? z : end ? '… ' + u.slice(-n).join(' ') : u.slice(0, n).join(' ') + ' …'; }; return cut(h[0], 6) === x.dataset.text && cut(h[1], 6, true) === y.dataset.text; });
      if (ok) { x.click(); y.click(); break; } } } } press('Enter'); return step.type; }
};`;
async function solve(page, {wrongAt = []} = {}) { // wrongAt = Nummern der Schritte, die falsch beantwortet werden
  // Auf langsamen Rechnern warten, bis die Übung da ist
  for (let i = 0; i < 60 && !(await page.evaluate(async () => { const run = (await app()).currentRun(); return Boolean(run && !run.finished && document.getElementById('stageBody').children.length); })); i++) await page.waitForTimeout(50);
  const seen = [];
  for (let i = 0; i < 400; i++) {
    const type = await page.evaluate(right => window.solveStep(right), !wrongAt.includes(i));
    if (type === 'fertig') return seen;
    seen.push(type);
    await page.waitForTimeout(8);
  }
  throw new Error('Runde wird nicht fertig');
}
async function readingStarts(page) { for (let i = 0; i < 200; i++) { if (await page.evaluate(async () => Boolean((await app()).currentReading()) && Boolean(document.querySelector('#stageTask')?.textContent))) return; await page.waitForTimeout(25); } throw new Error('Lektion startet nicht'); }
async function solveLetters(page, {wrongAt = []} = {}) {
  await readingStarts(page); let n = 0; const seen = [];
  for (let i = 0; i < 400; i++) { const waiting = await page.evaluate(() => !document.getElementById('sheet').hidden); const type = await page.evaluate(right => window.solveLetter(right), !(wrongAt.includes(n) && !waiting)); if (type === 'fertig') return seen; if (!waiting) { n++; seen.push(type); } await page.waitForTimeout(6); }
  throw new Error('Lektion wird nicht fertig');
}
const text = async (page, selector) => (await page.locator(selector).first().innerText()).replace(/\s+/g, ' ').trim();
const open = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(90); };
const skipSetup = page => page.evaluate(async () => { const a = await app(); a.state.profile = {course: 'gebet', minutes: 10, anchor: 'offen', t: 1}; a.saveState(); location.hash = '#'; });
const ready = page => page.waitForFunction(() => document.getElementById('page').children.length > 0);

const parts = {
  // Neuer Nutzer: einrichten, Tagesplan, erste Lektion, Unterbrechung, nächster Tag
  async lektion({page, url}) {
    await page.clock.install({time: new Date('2027-01-04T07:00:00')});
    await page.goto(url); await ready(page);
    await page.waitForFunction(() => location.hash === '#einrichten');
    assert.equal(await text(page, '#heading'), 'Dein Plan');
    assert.equal(await page.locator('.choice[aria-pressed=true]').innerText().then(x => x.split('\n')[0]), 'Ich will den Quran auswendig lernen'); await page.click('text=lernen und verstehen'); await page.click('text=auswendig lernen >> nth=0'); await page.click('.setupButtons >> text=Weiter');
    await page.click('text=Kurze Suren'); await page.click('.setupButtons >> text=Weiter'); await page.click('text=10 Minuten'); await page.click('.setupButtons >> text=Weiter'); await page.click('text=nach dem Fadschr'); await page.click('.setupButtons >> text=Weiter');
    await page.click('.choice >> text=Al-Fātiḥa'); await page.click('.setupButtons >> text=Fertig'); await page.waitForTimeout(80);
    assert.match(await text(page, '.hero h1'), /salāmu/);
    assert.deepEqual(await page.locator('.plan > .tasks:not(.bonus) .task b').allInnerTexts(), ['Zuhören', 'Neu lernen', 'Am Stück aufsagen']);
    assert.match(await text(page, '.plan'), /An-Nās, Verse 1–5, dreimal/);
    assert.equal(await page.evaluate(async () => Object.keys((await app()).state.verses).length), 7, 'Al-Fātiḥa ist zur Kontrolle vorgemerkt');
    // Lektion beginnen, mittendrin neu laden, weitermachen
    await page.click('.plan .task >> text=Neu lernen'); await page.waitForSelector('.learnCard');
    assert.match(await text(page, '#place'), /An-Nās · Verse 1–5/);
    await page.waitForSelector('.learnCard .arabic'); assert.match(await text(page, '.learnCard'), /Menschen/);
    for (let i = 0; i < 6; i++) { await page.evaluate(() => solveStep(true)); await page.waitForTimeout(10); }
    const before = await text(page, '#count'); await page.reload(); await page.waitForFunction(() => document.getElementById('count')?.textContent); assert.equal(await text(page, '#count'), before, 'Fortschritt nach dem Neuladen');
    await page.goto(url); await ready(page); await page.waitForTimeout(80); assert.match(await text(page, '.resume'), /Weitermachen An-Nās · Verse 1–5 · 6 von 20/); await page.click('.resume'); await page.waitForTimeout(100);
    const types = await solve(page, {wrongAt: [2]});
    assert.ok(types.includes('reihenfolge') && types.includes('aufsagen'));
    assert.match(await text(page, '.result h2'), /Lektion geschafft!|Fehlerfrei!/); assert.match(await text(page, '.news'), /Tagesplan: Neu lernen.*Deine Serie beginnt/);
    assert.equal(await page.evaluate(async () => { const {state} = await app(); return [1, 2, 3, 4, 5].map(v => state.verses['114:' + v]).every(m => m.free && m.reps === 1); }), true);
    await page.click('text=Weiter: Zuhören'); await page.waitForTimeout(90); assert.equal(await page.evaluate(() => location.hash), '#hoeren/114/1-5');
    await open(page, '#'); assert.match(await text(page, '.plan'), /1 von 3/);
    await page.click('.plan .task >> text=Am Stück aufsagen'); await page.waitForTimeout(90); assert.match(await text(page, '#place'), /Al-Fātiḥa/); await solve(page); assert.match(await text(page, '.news'), /Tagesplan: Am Stück aufsagen/);
    // Zuhören ohne Ton nachstellen: 15 gehörte Verse
    await page.evaluate(async () => { const a = await app(); const {reportHeard} = await import('./js/plan.js'); for (let i = 0; i < 15; i++) reportHeard(114, 1 + i % 5); a.saveState(); });
    await open(page, '#stand'); await open(page, '#'); assert.match(await text(page, '.success'), /Alles geschafft/); assert.equal(await page.locator('.week .full').count(), 1);
    // Am nächsten Tag sind die Verse zur Wiederholung dran
    await page.clock.setFixedTime(new Date('2027-01-06T07:00:00')); await page.reload(); await page.waitForTimeout(150);
    assert.match(await text(page, '.plan'), /Wiederholen \d+ Verse/); await page.click('.plan .action.wide'); await page.waitForTimeout(100); const review = await solve(page); assert.ok(review.includes('aufsagen'));
    assert.match(await text(page, '.news'), /Tagesplan: Wiederholen/); await open(page, '#stand'); assert.match(await text(page, '.panel h2'), /Nichts zu wiederholen/);
  },
  // Jede Methode einmal richtig, einmal mit Fehlern
  async methoden({page, url}) {
    await page.goto(url); await skipSetup(page);
    for (const method of ['reihenfolge', 'paare', 'bedeutung', 'naechster', 'luecken', 'bauen', 'aufsagen', 'ganze', 'hoeren']) {
      await open(page, '#lernen/' + method + '/112/1-4'); await solve(page);
      assert.match(await text(page, '.result h2'), /Fehlerfrei|Tagesplan/, method);
      assert.equal(await page.evaluate(async m => { const a = await app(); return a.methodMark(a.wholeSura(a.suras[111]), m); }, method), 2, method);
    }
    const m = await page.evaluate(async () => (await app()).state.verses['112:1']); assert.equal(m.reps, 8); assert.ok(m.due - m.last <= 4, 'am selben Tag wächst die Pause kaum: ' + (m.due - m.last));
    for (const method of ['reihenfolge', 'naechster', 'luecken', 'bauen', 'aufsagen', 'ganze']) {
      await open(page, '#lernen/' + method + '/113/1-5'); await solve(page, {wrongAt: [0]});
      assert.doesNotMatch(await text(page, '.result h2'), /Fehlerfrei/, method); assert.ok(await page.locator('.result .numbers').isVisible());
    }
    assert.ok(await page.evaluate(async () => (await app()).hardVerses().length >= 0));
    // gleicher Wortlaut: 109:3 und 109:5, jede der beiden Karten zählt
    await open(page, '#lernen/reihenfolge/109/1-5');
    for (const v of [0, 1, 4, 3, 2]) await page.locator('.card:not(:disabled)').filter({hasText: await page.evaluate(async i => (await app()).suras[108].verses[i], v)}).last().click();
    await page.waitForSelector('.result'); assert.match(await text(page, '.result h2'), /Fehlerfrei|Tagesplan/);
    // einzelner Vers in „Reihenfolge“ wird zum Wörter-Sortieren
    await open(page, '#lernen/reihenfolge/114/6-6'); assert.equal(await page.locator('.words').count(), 1);
    // Reihenfolge nach Versnummern: Schalter, ganze Sure, Fehler ändern den Lernstand nicht, Fortschritt, Weiter, Zurück
    await open(page, '#lernen/reihenfolge/109'); const learned = () => page.evaluate(async () => JSON.stringify((await app()).state.verses)); const before = await learned(); await page.click('.mode >> text=Versnummer'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#lernen/reihenfolge/nummer/109'); assert.match(await text(page, '.panel'), /0 von 2 Abschnitten geübt/); await page.click('text=Starten: Ganze Sure'); await page.waitForSelector('.options .card');
    assert.match(await text(page, '#stageTask'), /^Welches ist Vers [1-6]\?$/); assert.match(await text(page, '.question'), /Al-Kāfirūn, Vers \d 6 Verse/); assert.deepEqual(await solve(page, {wrongAt: [0]}).then(types => [...new Set(types)]), ['nummer']); assert.doesNotMatch(await text(page, '.result h2'), /Fehlerfrei/); assert.equal(await learned(), before, 'der Lernstand bleibt'); assert.equal(await page.locator('.result .verseList').count(), 0);
    assert.deepEqual(await page.evaluate(async () => { const p = (await app()).state.place; return [Object.keys(p).length, Object.values(p).filter(x => x === 1).length]; }), [6, 1]); await page.click('.stageBar .round'); await page.waitForTimeout(120); assert.equal(await page.evaluate(() => location.hash), '#lernen/reihenfolge/nummer/109'); assert.match(await text(page, '.panel'), /2 von 2 Abschnitten geübt/);
    await open(page, '#lernen/reihenfolge/nummer/78'); await page.click('text=Starten: 10 zufällige Verse'); assert.equal((await solve(page)).length, 10); await open(page, '#lernen/reihenfolge/nummer/78/1-5'); await solve(page); await page.click('text=Weiter: Verse 6–10'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#lernen/reihenfolge/nummer/78/6-10');
    await open(page, '#lernen/reihenfolge/nummer/108/1-3'); await page.waitForSelector('.options .card'); assert.equal(await page.locator('.options .card').count(), 3, 'drei Verse, drei Antworten'); await open(page, '#lernen/reihenfolge/nummer/juz-30/114'); await open(page, '#lernen/methoden'); await page.click('text=Reihenfolge'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#lernen/reihenfolge/nummer', 'merkt sich den Modus'); await page.click('.mode >> text=Karten sortieren'); await page.waitForTimeout(80); await open(page, '#lernen/methoden'); await page.click('text=Reihenfolge'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#lernen/reihenfolge');
    // Tipps
    await open(page, '#lernen/aufsagen/114/1-5'); await page.click('text=Tipp'); assert.equal(await text(page, '.recite'), 'Qul …'); await page.click('text=Noch ein Tipp'); assert.match(await text(page, '.recite'), /^Q＿ a＿ b＿$/); await page.click('text=Aufdecken'); assert.match(await text(page, '.recite'), /^Qul aʿūdhu/); await page.click('text=Sicher');
    assert.equal(await page.evaluate(async () => (await app()).currentRun().results['114:1'][0].grade), 2, 'mit Tipp nur „mit Mühe“');
    // Ganze Sure: gestockt, früher aufgehört
    await open(page, '#lernen/ganze/78/1-40'); for (let i = 0; i < 7; i++) await page.click('.stack .action >> nth=0'); await page.locator('.whole button').nth(1).click(); await page.click('text=Hier aufhören'); assert.match(await text(page, '.numbers'), /86 % richtig .* 7 Verse/); assert.equal(await page.evaluate(async () => (await app()).state.whole[78]), undefined);
    // Weiter zum nächsten Abschnitt ersetzt die Adresse: Zurück führt zur Liste
    await open(page, '#lernen/luecken/78'); await page.click('.panel .action.wide'); await page.waitForTimeout(80); await solve(page); await page.click('text=Weiter: Verse 6–10'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#lernen/luecken/78/6-10'); await page.click('.stageBar .round'); await page.waitForTimeout(120); assert.equal(await page.evaluate(() => location.hash), '#lernen/luecken/78'); assert.match(await text(page, '.panel .action.wide'), /Weiter: Verse 6–10/);
    // Verlassen während des Lobs schadet nicht
    await open(page, '#lernen/naechster/114/1-5'); await page.evaluate(() => { const real = window.press; window.press = () => {}; return solveStep(true).then(() => { window.press = real; }); }); await page.click('.stageBar .round'); await page.waitForTimeout(1000); assert.ok(!(await page.locator('#sheet').isVisible())); assert.ok(await page.locator('#tabs').isVisible());
    // Prüfung
    await open(page, '#lernen/methoden'); await page.click('text=Prüfung'); await page.waitForTimeout(90); assert.match(await text(page, '#stageTask'), /weiter auf/); assert.ok(await page.locator('.prompt').isVisible()); await solve(page); assert.match(await text(page, '.result h2'), /Prüfung bestanden|Tagesplan/);
    // Schwierige Verse
    await page.evaluate(async () => { const a = await app(); a.state.verses['113:2'].lapses = 2; a.state.verses['113:2'].d = 8; a.saveState(); }); await open(page, '#schwer'); await solve(page); assert.ok(await page.locator('.result').isVisible());
  },
  // Alle Adressen, Zurück, Listen, Kurse
  async wege({page, url}) {
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80);
    assert.deepEqual(await page.locator('.tile b').allInnerTexts(), ['Lernmethoden', 'Besondere Verse', 'Arabisch lesen', 'Hadithe', 'Duas', 'Allahs 99 Namen', 'Aktueller Stand', 'Statistik', 'Notizen', 'Anhören']);
    // Vers oder Hadith am Tag: steht über den Wochentagen, der Pfeil blättert durch alle, abschalten geht
    const day = () => page.locator('.quote-day').innerText(); const first = await day(); const all = new Set([first]); assert.ok(await page.evaluate(() => document.querySelector('.quote-day').getBoundingClientRect().bottom <= document.querySelector('.week').getBoundingClientRect().top)); for (let i = 0; i < 23; i++) { await page.click('.quote-day button'); all.add(await day()); } assert.equal(all.size, 24); await page.click('.quote-day button'); assert.equal(await day(), first);
    while (!/^Quran, /m.test(await day())) await page.click('.quote-day button'); await page.click('.quote-day a'); await page.waitForTimeout(80); assert.match(await page.evaluate(() => location.hash), /^#hoeren\/\d+\/(\d+)-\1$/); await page.evaluate(async () => (await app()).setPref('quote', 'aus')); await open(page, '#'); assert.equal(await page.locator('.quote-day').count(), 0); await page.evaluate(async () => (await app()).setPref('quote', 'an')); await open(page, '#mehr'); await open(page, '#');
    await page.click('.tile >> nth=0'); await page.waitForTimeout(80); assert.equal(await page.locator('.stages .row[href^="#lernen/"]').count(), 9);
    for (const href of await page.locator('.stages .row[href^="#lernen/"]').evaluateAll(list => list.map(x => x.getAttribute('href')))) { await open(page, href); assert.equal(await page.locator('.wideList .row').count(), 114, href); await open(page, href + '/juz'); assert.equal(await page.locator('.wideList .row').count(), 30, href); }
    await open(page, '#lernen/luecken'); await page.fill('input[type=search]', 'nas'); assert.match(await text(page, '.wideList'), /An-Nās/); await page.fill('input[type=search]', 'xyz'); assert.equal(await page.locator('.wideList .row').count(), 0); await page.fill('input[type=search]', ''); await page.locator('.wideList .row').nth(100).click(); await page.waitForTimeout(80); assert.equal(await text(page, '#heading'), 'Al-Qāriʿa'); assert.equal(await page.evaluate(() => scrollY), 0); await page.click('#back'); await page.waitForTimeout(120); assert.ok(await page.evaluate(() => scrollY) > 3000, 'Scrollstelle gemerkt');
    await open(page, '#lernen/luecken/juz'); await page.locator('.wideList .row').nth(1).click(); await page.waitForTimeout(80); assert.equal(await text(page, '#heading'), 'Juz 2'); await page.locator('.wideList .row').first().click(); await page.waitForTimeout(80); assert.match(await text(page, '#sub'), /Verse 142–252/); await page.locator('.wideList .row').nth(1).click(); await page.waitForTimeout(120); assert.ok(!(await page.locator('#tabs').isVisible())); await page.click('.stageBar .round'); await page.waitForTimeout(120); assert.match(await text(page, '#sub'), /142–252/); await page.click('#back'); await page.waitForTimeout(100); assert.equal(await text(page, '#heading'), 'Juz 2');
    for (const [from, to] of [['#sure-89', '#lernen/reihenfolge/89'], ['#juz-30-sure-89', '#lernen/reihenfolge/juz-30/89'], ['#suren', '#lernen'], ['#foo', ''], ['#lernen/paare/115', ''], ['#lernen/paare/114/1', '#lernen/paare/114/1'], ['#stand/3', ''], ['#notizen/weg', '#notizen'], ['#lektion/114', ''], ['#besondere/xyz', ''], ['#schrift/xyz', '']]) { await page.goto(url + from); await page.waitForTimeout(130); assert.equal(await page.evaluate(() => location.hash), to, from); }
    // Kurse
    for (const id of ['gebet', 'amma', 'stellen', 'lang', 'quran']) { await open(page, '#lernen/kurs/' + id); assert.ok(await page.locator('.unit').count() >= 4, id); }
    await open(page, '#lernen/kurs/stellen'); await page.click('text=Diesen Kurs lernen'); await page.waitForTimeout(100); assert.match(await text(page, '.courseHead .action'), /Al-Baqara, Vers 255/); await page.locator('.node').first().click(); assert.ok(await page.locator('dialog[open]').isVisible()); assert.match(await text(page, 'dialog'), /Al-Baqara, Vers 255/); await page.click('dialog >> text=Lektion starten'); await page.waitForTimeout(120); assert.ok(!(await page.locator('dialog[open]').isVisible())); assert.match(await text(page, '#place'), /Al-Baqara · Vers 255/); const types = await solve(page); assert.equal(types.filter(t => t === 'bauen').length, 6, 'langer Vers in Teilen'); await open(page, '#lernen'); assert.equal(await page.locator('.unit.complete').count(), 0, 'eine Lektion bringt noch keinen Haken'); assert.match(await text(page, '.unit'), /Einmal fehlerfrei/);
    await open(page, '#'); assert.match(await text(page, '.course'), /Al-Baqara, Vers 285/);
  },
  // Jede Übung für jeden Abschnitt auf dem schmalsten Handy, in Umschrift und in arabischer Schrift
  async alles({page, url}) {
    await page.setViewportSize({width: 320, height: 640}); await page.goto(url); await skipSetup(page);
    const checked = await page.evaluate(async () => {
      const a = await app(); const {questions, optionsFor} = await import('./js/aufgaben.js'); const {plain, startOf} = await import('./js/werkzeug.js'); const bad = []; let n = 0;
      await a.loadTexts(...a.suras);
      for (const script of ['umschrift', 'arabisch']) { a.prefs.script = script; for (const s of a.suras) for (let v = 1; v <= s.verses.length; v++) for (const kind of ['naechster', 'luecken', 'hoeren', 'nummer']) { const q = questions[kind](s, v); n++; if (kind === 'nummer') { const own = new Set(s.verses.map((_, i) => plain(startOf(a.verseText(s, i + 1), 8)))); if (q.options.length !== Math.min(4, own.size) || q.options.length < 2 || q.options.some(o => !own.has(plain(o))) || new Set(q.options.map(plain)).size !== q.options.length || q.options.filter(o => o === q.answer).length !== 1) bad.push([script, kind, s.number, v, q.options]); continue; } if (q.options.length !== 4 || new Set(q.options.map(plain)).size !== 4 || q.options.filter(o => o === q.answer).length !== 1 || q.options.some(o => !o.trim())) bad.push([script, kind, s.number, v, q.options]); } }
      a.prefs.script = 'umschrift'; return [n, bad.length, bad.slice(0, 5)];
    });
    assert.equal(checked[1], 0, JSON.stringify(checked[2]));
    await open(page, '#lernen/luecken/112/1-4');
    const drawn = await page.evaluate(async () => {
      const a = await app(); const {tasks, methods, methodSteps} = await import('./js/aufgaben.js'); const bad = []; let n = 0; const wide = () => document.documentElement.scrollWidth > 320;
      for (const script of ['umschrift', 'arabisch']) { a.prefs.script = script; for (const s of a.suras) { const sections = a.sectionsOf(s); sections.forEach((x, i) => { if (sections.length > 12 && i % 5) return; const steps = [...a.lessonSteps(x), ...methods.flatMap(m => methodSteps(m.id, s, a.versesOf(x)))]; const seen = new Set(); for (const step of steps) { const key = step.type + (step.verse || '') + (step.part || ''); if (seen.has(key) || (step.type === 'aufsagen' && step.verse !== x.from)) continue; seen.add(key); a.forgetWatchers(); tasks[step.type](step, () => {}); n++; if (wide()) bad.push(['zu breit', script, step]); if (!document.querySelector('#stageBody button')) bad.push(['leer', script, step]); } }); } }
      a.prefs.script = 'umschrift'; return [n, bad.length, bad.slice(0, 5)];
    });
    assert.equal(drawn[1], 0, JSON.stringify(drawn[2]));
    // alle Seiten bei großer Schrift
    await page.evaluate(async () => { const a = await app(); const t = a.dayNumber(); for (let i = 0; i < 30; i++) a.state.days[t - i] = {x: [15 + i, 12, 2, 300, 5, i % 2, 0]}; for (const s of [a.suras[0], a.suras[1], a.suras[113], a.suras[108]]) for (let v = 1; v <= Math.min(20, s.verses.length); v++) a.state.verses[s.number + ':' + v] = {s: 20 + v, d: 7, last: t - 3, due: t + v % 5, free: 1, reps: 3, lapses: v % 3, marks: 1, t: 5, first: t - 9}; a.state.methods = {luecken: {x: [99, 80, 20]}}; a.state.notes.nx = {text: 'a'.repeat(90), sura: 2, verse: 3, time: 1}; a.saveState(); });
    const wide = [];
    for (const hash of ['#', '#lernen', '#lernen/kurs/quran', '#lernen/methoden', '#lernen/luecken', '#lernen/luecken/juz', '#lernen/luecken/2', '#lernen/reihenfolge/nummer', '#lernen/reihenfolge/nummer/2', '#lernen/reihenfolge/nummer/2/1-286', '#lernen/ganze/2', '#hoeren/2', '#stand', '#statistik', '#notizen', '#notizen/nx', '#notizen/neu-2-3', '#mehr', '#einrichten']) for (const size of ['1', '1.3']) {
      await open(page, hash); await page.evaluate(z => { document.documentElement.style.setProperty('--size', z); document.querySelectorAll('details').forEach(d => { d.open = true; }); }, size); await page.waitForTimeout(40);
      const over = await page.evaluate(() => document.documentElement.scrollWidth > 320 ? [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.getBoundingClientRect().right > 321).slice(0, 3).map(e => e.tagName + '.' + e.className) : null); if (over) wide.push([hash, size, over]);
    }
    assert.deepEqual(wide, []);
    return checked[0] + ' Fragen und ' + drawn[0] + ' Übungsschritte geprüft';
  },
  // Notizen, Statistik, Sicherung, Einstellungen, kaputter Speicher
  async daten({page, url, context}) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80);
    await open(page, '#notizen'); await page.click('text=Neue Notiz'); await page.waitForTimeout(80); await page.fill('textarea', 'Erste <b>Notiz</b>'); assert.equal(await text(page, '[role=status].note'), 'Gespeichert'); await page.click('text=Fertig'); await page.waitForTimeout(100); assert.match(await text(page, '.noteCard'), /Allgemein Erste <b>Notiz<\/b>/);
    await open(page, '#notizen/neu-109-3'); assert.match(await text(page, '.quote'), /ʿābidūna/); await page.fill('textarea', 'Wie Vers 5'); await page.reload(); await page.waitForTimeout(100); await open(page, '#notizen/sure-109'); assert.equal(await page.locator('.noteCard').count(), 1); await page.click('.noteCard'); await page.waitForTimeout(80); assert.equal(await page.inputValue('textarea'), 'Wie Vers 5'); page.once('dialog', d => d.accept()); await page.click('text=Notiz löschen'); await page.waitForTimeout(120); assert.equal(await page.locator('.noteCard').count(), 0);
    await open(page, '#statistik'); assert.match(await text(page, '#page'), /Noch leer/);
    await open(page, '#lernen/luecken/114/1-5'); await solve(page, {wrongAt: [1]}); await open(page, '#statistik'); assert.match(await text(page, '.figures'), /1 Tag in Folge/); assert.match(await text(page, '.chartText'), /6 Aufgaben, 83 %/); assert.equal(await page.locator('.calendar i:not(.empty)').count() > 100, true);
    // Sicherung als Datei, durch Kopieren, alt und kaputt
    await open(page, '#mehr'); const [download] = await Promise.all([page.waitForEvent('download'), page.click('text=Datei speichern')]); const file = path.join(temp, 'sicherung.json'); await download.saveAs(file); await page.click('button >> text=Stand kopieren'); await page.waitForTimeout(60); const copied = await page.evaluate(() => navigator.clipboard.readText()); assert.equal(JSON.parse(copied).app, 'verskarten'); assert.ok(!/token/i.test(copied));
    page.once('dialog', d => d.accept()); await page.click('summary >> text=Alles löschen'); await page.click('text=Lernstand löschen'); await page.waitForTimeout(150); assert.equal(await page.evaluate(async () => Object.keys((await app()).state.verses).length), 0);
    await open(page, '#mehr'); fs.writeFileSync(path.join(temp, 'kaputt.json'), '{"a":1}'); await page.setInputFiles('input[type=file]', path.join(temp, 'kaputt.json')); await page.waitForTimeout(60); assert.match(await text(page, '.panel [role=status]'), /keine gültige/);
    // Nach dem Löschen gilt der neue, leere Stand. Eine ältere Sicherung wird darum nur auf Wunsch übernommen.
    await page.setInputFiles('input[type=file]', file); await page.waitForTimeout(100); assert.equal(await page.evaluate(async () => Object.keys((await app()).state.verses).length), 5, 'Sicherung nach dem Löschen wiederhergestellt');
    const old = {app: 'verskarten', data: {'verskarten.lernstand.v1': JSON.stringify({sections: {'111-0': {level: 4, due: 20000}}, days: {}, hard: {}, methods: {}, marks: {}})}}; fs.writeFileSync(path.join(temp, 'alt.json'), JSON.stringify(old)); await page.setInputFiles('input[type=file]', path.join(temp, 'alt.json')); await page.waitForTimeout(100); assert.equal(await page.evaluate(async () => Object.keys((await app()).state.verses).length), 10);
    await page.evaluate(t => navigator.clipboard.writeText(t), copied); await page.click('button >> text=Stand einfügen'); await page.waitForTimeout(100); assert.match(await text(page, '.panel [role=status]'), /zusammengeführt|neuesten Stand/);
    // Einstellungen wirken und bleiben
    await page.locator('label', {hasText: 'Farben'}).locator('select').selectOption('nacht'); await page.locator('label', {hasText: 'Zeit am Tag'}).locator('select').selectOption('20'); await page.reload(); await page.waitForTimeout(100); assert.deepEqual(await page.evaluate(async () => [document.documentElement.dataset.theme, (await app()).state.profile.minutes]), ['nacht', 20]);
    // kaputter Speicher: Die App startet trotzdem, und die Kopie vom Vortag hilft.
    await page.evaluate(() => { localStorage.setItem('verskarten.stand.kopie', localStorage.getItem('verskarten.stand.v2')); localStorage.setItem('verskarten.stand.v2', '{kaputt'); localStorage.setItem('verskarten.einstellungen', '7'); localStorage.setItem('verskarten.runde', '{"hash":"#x","steps":[1]}'); }); await page.reload(); await page.waitForTimeout(120); assert.equal(await page.evaluate(async () => Object.keys((await app()).state.verses).length), 10); await open(page, '#'); assert.match(await text(page, '.hero h1'), /salāmu/);
  },
  // Handy und PC gleichen sich über ein nachgestelltes GitHub ab
  async abgleich({browser, url}) {
    const gists = {}; let online = true; const log = []; const token = 'ghp_' + 'a'.repeat(36);
    const github = async route => {
      const request = route.request(); const cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type', 'access-control-allow-methods': 'GET, POST, PATCH'};
      if (!online) return route.abort(); if (request.method() === 'OPTIONS') return route.fulfill({status: 204, headers: cors});
      log.push(request.method()); const send = (status, body) => route.fulfill({status, headers: {...cors, 'content-type': 'application/json'}, body: JSON.stringify(body)});
      if (request.headers().authorization !== 'Bearer ' + token) return send(401, {message: 'Bad credentials'});
      const id = new URL(request.url()).pathname.split('/')[2]; const body = request.postDataJSON();
      if (request.method() === 'GET' && !id) return send(200, Object.values(gists).map(g => ({...g, files: Object.fromEntries(Object.keys(g.files).map(k => [k, {filename: k}]))})));
      if (request.method() === 'POST') { assert.equal(body.public, false); const g = {id: 'g' + (Object.keys(gists).length + 1), created_at: new Date().toISOString(), files: body.files}; gists[g.id] = g; return send(201, g); }
      if (!gists[id]) return send(404, {}); if (request.method() === 'PATCH') Object.assign(gists[id].files, body.files); return send(200, gists[id]);
    };
    const device = async options => { const context = await browser.newContext({...options, serviceWorkers: 'block'}); await context.addInitScript(inPage); await context.route('https://api.github.com/**', github); const page = await context.newPage(); page.setDefaultTimeout(8000); await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); return page; };
    const [mobile, pc] = await Promise.all([device(phone), device(desktop)]);
    const connect = async page => { await open(page, '#mehr'); await page.click('text=Lieber über GitHub'); await page.fill('details input[type=password]', 'Unsinn'); await page.click('button >> text=Verbinden'); await page.waitForTimeout(60); assert.match(await page.locator('details [role=status]').allInnerTexts().then(l => l.join()), /sieht nicht wie ein Schlüssel aus/); await page.fill('details input[type=password]', 'ghp_' + 'b'.repeat(36)); await page.click('button >> text=Verbinden'); await page.waitForTimeout(100); assert.match(await page.locator('details [role=status]').allInnerTexts().then(l => l.join()), /gilt nicht/); await page.fill('details input[type=password]', ' ' + token + ' '); await page.click('button >> text=Verbinden'); await page.waitForSelector('text=Jetzt abgleichen'); };
    await open(mobile, '#lernen/luecken/114/1-5'); await solve(mobile); await connect(mobile); assert.equal(Object.keys(gists).length, 1); assert.ok(!JSON.stringify(gists).includes(token), 'Schlüssel nie im Stand');
    await open(pc, '#lernen/luecken/113/1-5'); await solve(pc); await connect(pc); await pc.waitForTimeout(150); assert.equal(Object.keys(gists).length, 1, 'gleicher Gist');
    const verses = page => page.evaluate(async () => Object.keys((await app()).state.verses).sort().join()); assert.equal((await verses(pc)).split(',').length, 10);
    const now = page => page.evaluate(async () => (await app()).syncNow()); await now(mobile); assert.equal(await verses(mobile), await verses(pc)); const totals = page => page.evaluate(async () => { const a = await app(); return JSON.stringify([a.allTime().answers, a.streak().days]); }); assert.equal(await totals(mobile), await totals(pc)); assert.equal(await totals(pc), '[10,1]');
    // Ruhe, wenn sich nichts geändert hat
    log.length = 0; await now(mobile); await now(pc); assert.deepEqual(log, ['GET', 'GET']);
    // Notiz am PC, gelöscht am Handy
    await open(pc, '#notizen/neu-114-2'); await pc.fill('textarea', 'vom PC'); await now(pc); await now(mobile); await open(mobile, '#notizen'); assert.match(await text(mobile, '.noteCard'), /vom PC/); await mobile.click('.noteCard'); await mobile.waitForTimeout(80); mobile.once('dialog', d => d.accept()); await mobile.click('text=Notiz löschen'); await mobile.waitForTimeout(100); await now(mobile); await now(pc); await open(pc, '#notizen'); assert.equal(await pc.locator('.noteCard').count(), 0);
    // ohne Internet weiterlernen, später von selbst nachholen
    online = false; await open(mobile, '#lernen/luecken/112/1-4'); await solve(mobile); await now(mobile); assert.equal(await mobile.evaluate(async () => (await app()).sync.status), 'wartet'); online = true; await mobile.evaluate(() => window.dispatchEvent(new Event('online'))); await mobile.waitForTimeout(250); await now(pc); assert.equal((await verses(pc)).split(',').length, 14);
    // Änderungen gehen nach wenigen Sekunden von selbst hinaus
    await open(pc, '#lernen/luecken/111/1-5'); await solve(pc); await pc.waitForTimeout(4600); assert.ok(gists.g1.files['verskarten-stand.json'].content.includes('111:1'));
    // alles löschen gilt für beide; gelöschter Gist wird neu angelegt; trennen
    await pc.evaluate(async () => (await app()).eraseAll()); await now(pc); await now(mobile); assert.equal(await verses(mobile), ''); delete gists.g1; await now(mobile); assert.equal(Object.keys(gists).length, 1); await mobile.waitForTimeout(700); await mobile.evaluate(() => { const old = JSON.parse(localStorage.getItem('verskarten.abgleich')); delete old.place; localStorage.setItem('verskarten.abgleich', JSON.stringify(old)); }); await open(mobile, '#mehr'); await mobile.reload(); await mobile.waitForSelector('text=Jetzt abgleichen'); assert.equal(await mobile.evaluate(async () => (await app()).isLinked()), true, 'Verbindung aus Version 5.2 gilt weiter'); await mobile.click('button >> text=Trennen'); assert.equal(await mobile.evaluate(() => localStorage.getItem('verskarten.abgleich')), null);
  },
  // Freies Lernen: beim Einrichten wählen, Sure suchen, Lektion lernen, danach geht es dort weiter
  async frei({page, url}) {
    await page.goto(url); await page.waitForSelector('.setup'); const next = page.locator('.setupButtons >> text=Weiter'); await next.click(); await page.click('text=Freies Lernen'); for (let i = 0; i < 3; i++) await next.click(); assert.equal(await page.locator('.wideList .choice').count(), 12); await page.click('.setupButtons >> text=Fertig'); await page.waitForSelector('.homeMain');
    assert.match(await text(page, '.plan'), /Such dir eine Sure aus/); assert.match(await text(page, '.course'), /Freies Lernen/); await page.click('.plan .action'); await page.waitForSelector('.path input[type=search]'); assert.equal(await page.locator('.unit').count(), 114); await page.fill('.path input[type=search]', 'mulk'); assert.equal(await page.locator('.unit:visible').count(), 1); await page.fill('.path input[type=search]', 'xyz'); assert.ok(await page.locator('text=Keine Sure gefunden').isVisible()); await page.fill('.path input[type=search]', '67');
    await page.click('.unit:visible summary'); await page.locator('.unit:visible .node').first().click(); await page.click('text=Lektion starten'); await page.waitForTimeout(100); assert.equal(await page.evaluate(() => location.hash), '#lektion/67/1-4'); await solve(page);
    await open(page, '#lernen'); assert.match(await text(page, '.courseHead'), /Weiter: Al-Mulk/); assert.match(await text(page, '.path'), /^\s*Angefangen\s+67/); assert.match(await text(page, '.courseHead'), /1 Lektion gelernt/); await open(page, '#'); assert.match(await text(page, '.course'), /Als Nächstes: Al-Mulk/); assert.match(await text(page, '.plan'), /Frei üben/); assert.equal(await page.locator('.plan .tasks:not(.bonus) .ready').count(), 1, 'eine Lektion zählt als freie Runde'); await open(page, '#stand'); assert.match(await text(page, '.cards'), /Freies Lernen/);
    // Kurs wählen, beenden (erst abbrechen, dann wirklich), Methoden mit Stern, Kurs fortsetzen
    await open(page, '#lernen/kurs/amma'); await page.click('text=Diesen Kurs lernen'); await page.waitForTimeout(80); await page.click('text=Kurs beenden und frei lernen'); await page.click('dialog >> text=Im Kurs bleiben'); assert.match(await text(page, '.courseHead h2'), /ʿAmma/); await page.click('text=Kurs beenden und frei lernen'); await page.click('dialog button.action:not(.secondary)'); await page.waitForSelector('.homeMain'); assert.ok(!(await page.locator('dialog[open]').count()));
    assert.match(await text(page, '.course'), /Ohne Kurs Freies Lernen/); assert.match(await text(page, '.stars'), /Gib deinen liebsten Methoden einen Stern/); await page.click('.stars .action'); await page.waitForSelector('.starButton'); assert.equal(await page.locator('.starButton').count(), 10);
    for (const name of ['Lückentext', 'Paare', 'Prüfung']) { await page.click(`[aria-label="${name} auf der Startseite zeigen"]`); assert.equal(await page.getAttribute(`[aria-label="${name} auf der Startseite zeigen"]`, 'aria-pressed'), 'true'); } assert.equal(await page.evaluate(() => location.hash), '#lernen/methoden', 'der Stern öffnet die Methode nicht');
    await open(page, '#'); assert.deepEqual(await page.locator('.starLink').allInnerTexts(), ['Lückentext', 'Paare', 'Prüfung']); await page.reload(); await page.waitForSelector('.starLink'); assert.equal(await page.locator('.starLink').count(), 3, 'bleibt gespeichert'); await page.click('.starLink >> nth=1'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#lernen/paare');
    await open(page, '#lernen/methoden'); for (const name of ['Lückentext', 'Paare', 'Prüfung']) await page.click(`[aria-label="${name} auf der Startseite zeigen"]`); await open(page, '#lernen'); await page.click('text=Kurs fortsetzen: Juz ʿAmma'); await page.waitForTimeout(80); assert.match(await text(page, '#sub'), /Dein Kurs: Juz ʿAmma/); await open(page, '#'); assert.equal(await page.locator('.stars').count(), 0); assert.match(await text(page, '.plan'), /Neu lernen/); await open(page, '#mehr'); await page.click('.links >> text=Kurs beenden'); assert.ok(await page.locator('dialog[open]').isVisible()); await page.keyboard.press('Escape');
  },
  // Besondere Verse: Übersicht, Einträge mit Hadith, lernen, zurück, als Kurs
  async besondere({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await page.click('.tile >> nth=1'); await page.waitForTimeout(80);
    assert.equal(await text(page, '#heading'), 'Besondere Verse'); assert.equal(await page.locator('.wideList .row').count(), 11);
    const links = await page.locator('.wideList .row').evaluateAll(list => list.map(x => x.getAttribute('href')));
    for (const href of links) { await open(page, href); assert.ok(await page.locator('.report').count() >= 1, href); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zu breit ' + href); for (const a of await page.locator('.report a').evaluateAll(l => l.map(x => x.href))) assert.match(a, /^https:\/\/(sunnah\.com\/\w+:\d+|hadeethenc\.com\/de\/browse\/hadith\/\d+)$/); await page.locator('.report summary').first().click(); assert.ok(await page.locator('.report .arabic').first().isVisible()); }
    await open(page, '#besondere'); await page.click('text=Die drei Quls'); await page.waitForTimeout(80); assert.match(await text(page, '#sub'), /Al-Ikhlāṣ · Al-Falaq · An-Nās/); await page.click('.panel .action'); await page.waitForTimeout(100); assert.equal(await page.evaluate(() => location.hash), '#lektion/112/1-4'); await solve(page); await page.goBack(); await page.waitForTimeout(150);
    assert.equal(await text(page, '#heading'), 'Die drei Quls'); assert.match(await text(page, '.panel .action'), /Weiter: Al-Falaq/); assert.equal(await page.locator('.row.done').count(), 1); await page.click('#back'); await page.waitForTimeout(100); assert.match(await text(page, 'a[href="#besondere/quls"]'), /1\/\d/);
    await page.click('text=Als Kurs lernen'); await page.waitForTimeout(100); assert.match(await text(page, '.course'), /Besondere Verse/); await open(page, '#lernen'); await page.click('text=Was die Hadithe berichten'); await page.waitForTimeout(80); assert.match(await text(page, '.panel .action'), /^Weiter: Al-Fātiḥa/); assert.match(await text(page, '.panel .note'), /Das ist dein Kurs/);
    assert.deepEqual(errors, []);
  },
  // Allahs Namen: Übersicht mit Belegen, Suche, Karte mit Vers, alle Lektionen, Fehler, Wiederholen
  async namen({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); const names = async (wrongAt = []) => { const seen = []; for (let i = 0; i < 80; i++) { const type = await page.evaluate(right => window.solveName(right), !wrongAt.includes(seen.length)); if (type === 'fertig') return seen; if (type !== 'weiter') seen.push(type); await page.waitForTimeout(6); } throw new Error('wird nicht fertig'); };
    await page.setViewportSize({width: 320, height: 640}); await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await page.click('text=Allahs 99 Namen'); await page.waitForTimeout(80); assert.equal(await page.locator('.nameTile').count(), 99); assert.equal(await page.locator('.wideList .row').count(), 20); assert.match(await text(page, '.panel.report'), /al-Bukhārī 7392 · Muslim 2677.*0 von 99 Namen.*Starten: Lektion 1/); const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= 320); assert.ok(await wide());
    await page.click('text=Woher kommt die Liste?'); assert.match(await text(page, '.fold'), /at-Tirmidhī 3507.*gharīb.*ḍaʿīf.*74 stehen als Name.*TDV/); await page.fill('input[type=search]', 'rahman'); assert.equal(await page.locator('.nameTile:visible').count(), 1); await page.click('.nameTile:visible'); await page.waitForSelector('dialog .lit'); assert.match(await text(page, 'dialog'), /Ar-Raḥmān Nr\. 2 Der Allerbarmer.*Steht im Quran als Name.*Al-Fātiḥa 1:3/); await page.keyboard.press('Escape');
    await page.fill('input[type=search]', ''); for (const at of [22, 70, 84]) { await page.locator('.nameTile').nth(at).click(); await page.waitForTimeout(60); assert.ok(await wide(), 'Karte ' + at); await page.keyboard.press('Escape'); }
    await page.click('text=Starten: Lektion 1'); await page.waitForSelector('.nameCard'); const first = await names([2]); assert.equal(first.length, 21, 'eine Frage kam noch einmal'); assert.match(await text(page, '.result'), /Lektion geschafft! 9\d %.*5 von 99 Namen.*Weiter: Lektion 2/);
    for (let i = 2; i <= 20; i++) { await open(page, '#namen/' + i); await page.waitForSelector('.nameCard'); await names(); assert.match(await text(page, '.result h2'), /Fehlerfrei/); assert.ok(await wide()); } await open(page, '#namen'); assert.match(await text(page, '.panel.report'), /99 von 99 Namen.*alle 99 Namen gelernt/); await open(page, '#namen/wiederholen'); assert.match(await text(page, '#stage'), /Nichts zu tun/);
    await page.evaluate(async () => { const a = await app(); for (const m of Object.values(a.state.names)) { m.last -= 9; m.due -= 9; } a.saveState(); }); await open(page, '#'); assert.match(await text(page, 'a[href="#namen"]'), /99 wiederholen/); await open(page, '#namen/wiederholen'); await page.waitForSelector('.options'); assert.equal((await names()).length, 12); await page.click('text=Weiter wiederholen (87)'); await page.waitForTimeout(60); assert.ok(await page.locator('.options').isVisible()); assert.deepEqual(errors, []);
  },
  // Hadithe: Übersicht, jeder Hadith mit Beleg, Suche, merken, offline
  async hadithe({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.setViewportSize({width: 320, height: 640}); await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await page.click('text=mit Beleg'); await page.waitForSelector('.hadithText');
    assert.equal(await text(page, '#heading'), 'Hadithe'); assert.equal(await page.locator('.wideList >> nth=0 >> .row').count(), 8);
    await page.fill('input[type=search]', '6114'); assert.equal(await page.locator('.row:visible').count(), 1); await page.fill('input[type=search]', 'geduld'); assert.ok(await page.locator('.row:visible').count() >= 2); await page.fill('input[type=search]', 'xyzxyz'); assert.ok(await page.locator('text=Nichts gefunden').isVisible()); await page.fill('input[type=search]', '6114'); await page.click('.row:visible'); await page.waitForSelector('.proof');
    assert.match(await text(page, '.hadithText'), /Der Starke ist nicht derjenige, der jemanden im Ringen besiegt/); assert.match(await text(page, '.proof'), /ṣaḥīḥ \(authentisch\).*al-Bukhārī 6114 und Muslim 2609.*muttafaq ʿalaih.*HadeethEnc\.com, Nr\. 5351, Version 1\.58\.0/); assert.deepEqual(await page.locator('.proof a').evaluateAll(l => l.map(a => a.href)), ['https://sunnah.com/bukhari:6114', 'https://sunnah.com/muslim:2609a', 'https://hadeethenc.com/de/browse/hadith/5351']);
    await page.click('text=Merken'); await page.click('text=Nächster Hadith'); await page.waitForTimeout(60); await page.waitForSelector('.proof'); assert.match(await text(page, '.proof'), /al-Bukhārī 6116/); await open(page, '#hadithe'); await page.click('text=Gemerkte Hadithe'); await page.waitForTimeout(60); assert.match(await text(page, '.wideList'), /Wer wirklich stark ist/); assert.equal(await page.locator('.wideList .row').count(), 1); await open(page, '#'); assert.equal(await page.locator('.stars').count(), 0, 'gemerkte Hadithe sind keine Methoden');
    const ids = await page.evaluate(async () => (await import('./daten/hadithe.js')).hadiths.map(h => h.id)); assert.equal(ids.length, 71); for (const id of ids) { await open(page, '#hadithe/' + id); await page.waitForSelector('.proof'); await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 320 && document.querySelector('.chain').textContent.length > 80 && document.querySelectorAll('.fold li').length > 0), 'Hadith ' + id); }
    await open(page, '#hadithe/quatsch'); assert.ok(await page.locator('.homeMain').isVisible()); assert.deepEqual(errors, []);
  },
  async duas({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.setViewportSize({width: 320, height: 640}); await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await page.click('text=mit Quelle'); await page.waitForSelector('.duaLatin');
    assert.equal(await text(page, '#heading'), 'Duas'); assert.equal(await page.locator('.wideList >> nth=0 >> .row').count(), 8);
    // Suche: Nummer, Thema und Umschrift
    const search = async query => { await page.fill('input[type=search]', query); return page.locator('.wideList .row:visible').allInnerTexts(); };
    assert.match((await search('1425')).join(), /Qunūt/); assert.ok((await search('reise')).length >= 1); assert.ok((await search('rabbana atina')).length >= 1); assert.equal((await search('xyzxyz')).length, 0); assert.ok(await page.locator('text=Nichts gefunden').isVisible());
    // Der Qunūt: ganzer Text und seine Belege
    await open(page, '#duas/nastainuka'); await page.waitForSelector('.proof'); assert.match(await text(page, '.duaLatin'), /^Allāhumma innā nastaʿīnuka wa nastahdīk/);
    assert.match(await text(page, '.proof'), /Muṣannaf 6893.*Āthār 1475.*Kubrā 2\/210.*ṣaḥīḥ.*Nūr al-Īḍāḥ, S\. 77/); assert.deepEqual(await page.locator('.proof a').evaluateAll(l => l.map(a => new URL(a.href).host)), ['shamela.ws', 'kurul.diyanet.gov.tr']);
    // Auswendig üben: Zeilen sind verdeckt, antippen deckt auf
    await page.click('text=Auswendig üben'); const lines = page.locator('.duaLine'); assert.ok(await lines.count() >= 6); assert.match(await lines.nth(0).innerText(), /^Allāhumma …$/); await lines.nth(0).click(); assert.match(await lines.nth(0).innerText(), /nastaʿīnuka/); await page.click('text=Alles verdecken'); assert.match(await lines.nth(0).innerText(), /…$/);
    // Merken
    await page.click('text=Merken'); await page.click('text=Nächste Dua'); await page.waitForTimeout(60); await page.waitForSelector('.proof'); assert.match(await text(page, '.proof'), /Abū Dāwūd 1425 · at-Tirmidhī 464 · an-Nasāʾī 1745.*ṣaḥīḥ \(al-Albānī, Zubair ʿAlī Zaʾī\).*Frühere Gelehrte.*ṣaḥīḥ \(an-Nawawī\) · ḥasan \(at-Tirmidhī\)/);
    await open(page, '#duas'); await page.click('text=Gemerkte Duas'); await page.waitForTimeout(60); assert.equal(await page.locator('.wideList .row').count(), 1); await open(page, '#'); assert.equal(await page.locator('.stars').count(), 0, 'gemerkte Duas sind keine Methoden');
    // Jede Dua passt auf ein schmales Handy. Verse öffnen ihren ganzen Text.
    const ids = await page.evaluate(async () => (await import('./daten/duas.js')).duas.map(d => [d.id, Boolean(d.quran)])); assert.equal(ids.length, 57);
    for (const [id, quran] of ids) { await open(page, '#duas/' + id); await page.waitForSelector('.proof'); await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); if (quran) await page.waitForSelector('.meaning'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 320 && document.querySelectorAll('.proof a').length > 0), 'Dua ' + id); assert.equal(await page.locator('.dua .listen').count(), quran ? 1 : 0); }
    for (const topic of ['qunut', 'quran', 'gebet', 'tag', 'alltag', 'sorge', 'leitung', 'anlass']) { await open(page, '#duas/' + topic); assert.ok(await page.locator('.wideList .row').count() >= 4 && await page.evaluate(() => document.documentElement.scrollWidth <= 320), topic); }
    await open(page, '#duas/quatsch'); assert.ok(await page.locator('.homeMain').isVisible()); assert.deepEqual(errors, []);
  },
  // Jeder Juz trägt seinen Namen, in der Liste, auf seiner Seite und bei der Auswahl
  async juznamen({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.setViewportSize({width: 320, height: 640}); await page.goto(url); await skipSetup(page); const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 320);
    await open(page, '#lernen/luecken/juz'); const rows = await page.locator('.wideList .row').allInnerTexts(); assert.equal(rows.length, 30); assert.match(rows[1], /Juz 2 · Sa-yaqūlu/); assert.match(rows[28], /Juz Tabāraka \(29\)/); assert.match(rows[29], /Juz ʿAmma \(30\)[\s\S]*Sehr leicht/); assert.match(rows[1], /Sehr schwer/); assert.deepEqual(rows.map((r, i) => /Bekannter Name/.test(r) ? i + 1 : 0).filter(Boolean), [28, 29, 30]); assert.ok(await fits());
    for (let juz = 1; juz <= 30; juz++) { await open(page, '#lernen/luecken/juz-' + juz); assert.ok((await text(page, '.juzCard h2')).length > 3 && await fits(), 'Juz ' + juz); }
    // Rangliste: fünf Stufen, die Wahl bleibt gespeichert
    await open(page, '#lernen/luecken/juz'); await page.click('text=Leicht bis schwer'); assert.deepEqual(await page.locator('#page h2.below').allInnerTexts(), ['Sehr leicht', 'Leicht', 'Mittel', 'Schwer', 'Sehr schwer']); const order = await page.locator('.wideList .row > b').allInnerTexts(); assert.equal(order.length, 30); assert.deepEqual([...order.slice(0, 3), order[29]], ['30', '29', '27', '2']); assert.match(await text(page, '.badgeNote'), /Eigene Arbeit/); assert.ok(await fits());
    await page.reload(); await page.waitForSelector('.wideList .row'); assert.equal(await page.locator('.wideList .row > b').first().innerText(), '30'); await page.click('text=Von 1 bis 30'); assert.equal(await page.locator('.wideList .row > b').first().innerText(), '1');
    // „Amma“ lässt sich suchen
    await open(page, '#lernen/luecken'); await page.fill('input[type=search]', 'amma'); assert.match(await page.locator('.wideList .row').first().innerText(), /Juz ʿAmma \(30\)/); await page.fill('input[type=search]', 'juz 2'); assert.ok(await page.locator('.wideList .row').count() >= 1); await page.fill('input[type=search]', '');
    await open(page, '#lernen/luecken/juz-30'); assert.equal(await text(page, '#heading'), 'Juz ʿAmma (30)'); assert.match(await text(page, '.levelLine'), /Sehr leicht.*Platz 1 von 30/);
    await open(page, '#lernen/ganze/juz-4'); assert.match(await text(page, '.juzCard'), /Kulluṭ-ṭaʿām.*Lan tanālū.*3:92/);
    await open(page, '#mehr'); await page.click('text=Juz auswählen'); assert.equal(await page.locator('.juzPick .juzName').count(), 30); assert.match(await page.locator('[aria-label="Juz 30"]').innerText(), /ʿAmma/); assert.ok(await page.evaluate(() => [...document.querySelectorAll('.juzPick')].every(b => b.scrollWidth <= b.clientWidth + 1)));
    await page.click('text=Alle 30, von leicht bis schwer'); assert.match(await page.locator('[aria-label="Juz 30"]').innerText(), /1\./); assert.match(await page.locator('[aria-label="Juz 2"]').innerText(), /30\./); await page.click('text=Diese Juz lernen'); await page.waitForTimeout(150); await open(page, '#'); assert.match(await text(page, '.course'), /Meine Juz.*An-Nabaʾ/);
    assert.deepEqual(errors, []);
  },
  // Etiketten: Was ḥasan, umstritten oder abgeleitet ist, steht lesbar in der Liste und auf der Seite
  async etiketten({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.setViewportSize({width: 320, height: 640}); await page.goto(url); await skipSetup(page);
    const labels = () => page.locator('#page .badge').allInnerTexts(); const rowOf = name => page.locator('.row', {hasText: name}).first().locator('.badge').allInnerTexts(); const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 320);
    await open(page, '#duas/alltag'); assert.deepEqual(await rowOf('Nach dem Essen'), ['ḥasan · gut belegt']); assert.deepEqual(await rowOf('Wenn es regnet'), []); assert.ok(await fits());
    for (const [id, label] of [['hayy', 'ḥasan · gut belegt'], ['qadr', 'Umstritten'], ['nastainuka', 'Von Prophetengefährten']]) { await open(page, '#duas/' + id); await page.waitForSelector('.proof'); assert.deepEqual(await labels(), [label], id); assert.ok((await text(page, '.badgeNote')).length > label.length + 20 && await fits(), id); }
    for (const id of ['welten', 'vier', 'sujud']) { await open(page, '#duas/' + id); await page.waitForSelector('.proof'); assert.deepEqual(await labels(), [], id + ' ist voll belegt'); }
    await open(page, '#besondere'); assert.deepEqual(await rowOf('Al-Mulk'), ['ḥasan · gut belegt']); assert.deepEqual(await rowOf('Die drei Quls'), ['Teils ḥasan']); assert.deepEqual(await rowOf('An-Naml'), ['Kein eigener Hadith']); assert.ok(await fits());
    await open(page, '#besondere/kursi'); assert.deepEqual(await page.locator('.report').evaluateAll(l => l.map(x => x.querySelectorAll('.badge').length)), [1, 0, 0]); assert.match(await text(page, '.report'), /Kubrā 9848 \(ḥasan\)/);
    await open(page, '#namen'); assert.equal(await page.locator('.nameTile .badge').count(), 21); assert.deepEqual(await page.locator('.nameTile .badge.liste').allInnerTexts(), ['Schwach belegt']); assert.ok(await fits()); await page.click('.nameTile:has(.badge.liste)'); await page.waitForSelector('dialog .badgeNote, .nameCard .badgeNote'); assert.match(await text(page, '.nameCard'), /Schwach belegt.*schwach überliefert/); await page.keyboard.press('Escape');
    await open(page, '#schrift'); assert.deepEqual(await labels(), ['Eigene Arbeit']); await open(page, '#hadithe'); assert.deepEqual(await labels(), []);
    // Startseite: Blättern, bis ein ḥasan-Hadith kommt
    await open(page, '#'); let seen = 0; for (let i = 0; i < 40; i++) { const line = await text(page, '.quote-day figcaption'); assert.ok(!/\(ḥasan\)/.test(line)); if (/ḥasan · gut belegt/.test(line)) { seen++; assert.ok(await fits()); } await page.click('.quote-day button'); } assert.ok(seen >= 2);
    assert.deepEqual(errors, []);
  },
  // Der Haken: nicht durch Reingehen oder eine Runde, sondern nach zwei fehlerfreien Tagen
  async haken({page, url}) {
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80);
    const lists = ['#lernen/kurs/gebet', '#lernen/kurs/frei', '#lernen/reihenfolge', '#lernen/reihenfolge/juz-30', '#lernen/luecken/buch', '#besondere', '#hoeren', '#hoeren/juz-30'];
    const count = async (hash, selector) => { await open(page, hash); return page.locator(selector).count(); };
    const none = async why => { for (const hash of lists) assert.equal(await count(hash, '.seal.full, .unit.complete'), 0, why + ' ' + hash); };
    const nextDay = () => page.evaluate(async () => { const a = await app(); for (const m of Object.values(a.state.verses)) if (m.rightDay) m.rightDay--; a.saveState(); });
    // Reingehen und wieder raus, dann Runden mit Fehlern und reines Wiedererkennen
    for (const hash of ['#lektion/112/1-4', '#lernen/reihenfolge/112/1-4', '#hoeren/112', '#besondere/quls']) { await open(page, hash); await page.waitForTimeout(120); await page.goBack(); await page.waitForTimeout(80); }
    await open(page, '#lernen/aufsagen/112/1-4'); await page.waitForTimeout(60); await solve(page, {wrongAt: [0, 1, 2, 3]}); for (const hash of ['#lernen/luecken/112/1-4', '#lernen/reihenfolge/112/1-4']) { await open(page, hash); await page.waitForTimeout(60); await solve(page); }
    await none('nach Fehlern'); assert.equal(await page.locator('.seal').count(), 0); assert.equal(await page.locator('button.tick').count(), 0, 'kein Haken von Hand mehr');
    // 1. Tag: alles fehlerfrei. Es kommt die 1, noch kein Haken, und noch einmal am selben Tag ändert nichts.
    await open(page, '#lernen/luecken/112'); assert.match(await text(page, '.sealBox'), /Fehlerfrei aufgesagt: 0 von 4 Versen.*an zwei verschiedenen Tagen.*Aufsagen: Verse 1–4/); await page.click('.sealBox .action'); await page.waitForTimeout(100); assert.equal(await page.evaluate(() => location.hash), '#lernen/aufsagen/112/1-4');
    await solve(page); assert.match(await text(page, '.result .news'), /Einmal fehlerfrei: Al-Ikhlāṣ An einem anderen Tag noch einmal/); await none('nach dem ersten Mal'); for (const hash of lists.slice(2).filter(h => h !== '#besondere')) assert.equal(await count(hash, '.seal'), 1, hash);
    await open(page, '#lernen/luecken/112'); assert.match(await text(page, '.sealBox'), /Das zweite Mal: 0 von 4 Versen Einmal hast du alles geschafft. Ab morgen/); assert.equal(await page.locator('.sealBox .action').count(), 0); await open(page, '#lernen/aufsagen/112/1-4'); await page.waitForTimeout(60); await solve(page); assert.ok(!/Haken verdient/.test(await text(page, '.result'))); await none('am selben Tag');
    // An einem anderen Tag: Haken, überall, auch nach dem Neuladen
    await nextDay(); await open(page, '#lernen/luecken/112'); await page.click('.sealBox .action'); await page.waitForTimeout(100); await solve(page); assert.match(await text(page, '.result .news'), /Haken verdient: Al-Ikhlāṣ/); await page.reload(); await page.waitForTimeout(200);
    for (const hash of lists) assert.equal(await count(hash, '.seal.full, .unit.complete'), hash === '#besondere' ? 0 : 1, hash); await open(page, '#lernen/luecken/112'); assert.match(await text(page, '.sealBox'), /^Haken verdient/); await open(page, '#stand'); assert.match(await text(page, '.cards'), /Deine Haken Al-Ikhlāṣ/);
    // Vergessen: Der Haken geht weg.
    await open(page, '#lernen/aufsagen/112/1-4'); await page.waitForTimeout(60); await solve(page, {wrongAt: [0]}); await none('nach dem Vergessen');
    // Eine besondere Stelle bekommt ihren eigenen Haken, die lange Sure dazu nicht.
    for (let i = 0; i < 2; i++) { await open(page, '#besondere/kursi'); await page.click('.sealBox .action'); await page.waitForTimeout(120); assert.equal(await page.evaluate(() => location.hash), '#lernen/aufsagen/2/255-255'); await solve(page); await nextDay(); }
    await open(page, '#besondere'); assert.equal(await page.locator('a[href="#besondere/kursi"] .seal.full').count(), 1); assert.equal(await count('#lernen/luecken', 'a[href="#lernen/luecken/2"] .seal'), 0); assert.equal(await count('#lernen/kurs/stellen', '.unit.complete'), 1);
    await page.setViewportSize({width: 320, height: 640}); for (const hash of [...lists, '#lernen/luecken/112', '#besondere/quls', '#besondere/kursi']) { await open(page, hash); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash); }
  },
  // Arabisch lesen: alle Lektionen auf dem schmalsten Handy, Tafel, Haken nach zwei Tagen, Wiederholen, Umstellen der Schrift
  async schrift({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.setViewportSize({width: 320, height: 640}); await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await page.click('text=Arabisch lesen'); await page.waitForTimeout(80);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth); assert.ok(await wide()); assert.equal(await page.locator('.wideList .row').count(), 29); assert.equal(await page.locator('.sign').count(), 43);
    // Das Alphabet: alle 28 auf einer Seite, jeder klingt beim Antippen sofort, auch mehrmals und ohne Internet
    const outside = []; page.on('request', r => { if (!/^(blob:)?http:\/\/localhost/.test(r.url())) outside.push(r.url()); }); await page.click('text=Das ganze Alphabet'); await page.waitForSelector('.letterBoard'); assert.ok(await wide()); assert.equal(await page.locator('.letter').count(), 28); assert.equal(await text(page, '.letter >> nth=9'), 'ر r Rāʾ');
    await page.evaluate(async () => { const {loadLetters} = await import('./js/laute.js'); await loadLetters(); window.rung = []; const real = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { rung.push([this.src, this.duration]); return real.call(this); }; });
    const top = () => page.evaluate(() => document.querySelector('.letterBoard').offsetTop); const still = await top();
    for (let i = 0; i < 28; i++) { await page.click('.letter >> nth=' + i); assert.equal(await page.locator('.letter.sounding').count(), 1, 'leuchtet sofort'); assert.equal(await top(), still, 'die Tafel springt nicht'); assert.ok(await page.evaluate(() => { const box = document.querySelector('.letterInfo'); return box.scrollHeight <= box.clientHeight; }), 'der Text passt hinein: ' + i); } for (let i = 0; i < 3; i++) await page.click('.letter >> nth=1');
    { const rung = await page.evaluate(() => rung); assert.equal(rung.length, 31); assert.equal(new Set(rung.map(r => r[0])).size, 28); assert.ok(rung.every(([src, length]) => src.startsWith('blob:') && length > 0.5 && length < 1.2), 'alle Laute sind kurz und verschieden'); } assert.equal(outside.length, 0, 'kein Internet nötig');
    await page.waitForFunction(() => !document.querySelector('.letter.sounding')); assert.match(await text(page, '.letterInfo'), /b Bāʾ: wie b in „Bett“/); await page.click('[aria-label="Genauer ansehen"]'); assert.match(await text(page, 'dialog'), /Bāʾ türkisch: Be b wie b in „Bett“.*allein.*Anfang.*Mitte.*Ende.*Beispielwort aus dem Quran.*baina/);
    await page.click('dialog .glyphTap'); assert.equal(await page.evaluate(() => rung.length), 32); await page.keyboard.press('Escape'); await open(page, '#schrift');
    await page.click('text=Starten: Ganzes Alif Ba'); await page.waitForTimeout(100); assert.equal(await page.evaluate(() => location.hash), '#schrift/b1'); assert.ok(!(await page.locator('#tabs').isVisible()));
    const first = await solveLetters(page, {wrongAt: [4]}); assert.ok(first.length > 17, 'Falsches kommt noch einmal'); assert.match(await text(page, '.result'), /Lektion geschafft!.*Weiter: Die kurzen Vokale/); assert.equal(await page.locator('.result .news').count(), 0);
    const all = await page.evaluate(async () => (await app()).lessons.map(l => l.id)); for (const id of all) { await open(page, '#schrift'); await open(page, '#schrift/' + id); await page.waitForTimeout(60); await solveLetters(page); { const said = await text(page, '.result'); assert.ok(/Fehlerfrei!.*Einmal fehlerfrei/.test(said), id + ' ' + said); } assert.ok(await wide(), 'zu breit ' + id); }
    // Jede Aufgabenart passt auf den Schirm
    for (const id of ['b1', 'b5', 'b11', 'b13', 's1', 'm1', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10']) { await open(page, '#schrift'); await open(page, '#schrift/' + id); await readingStarts(page); for (let i = 0; i < 60; i++) { assert.ok(await wide(), id); if (await page.evaluate(() => solveLetter(true)) === 'fertig') break; await page.waitForTimeout(5); } }
    await open(page, '#schrift'); assert.match(await text(page, '.courseBar'), /29 von 29/); assert.equal(await page.locator('.wideList .seal').count(), 29); assert.equal(await page.locator('.seal.full').count(), 0);
    await page.evaluate(async () => { const a = await app(); for (const r of Object.values(a.state.reading)) r.rightDay--; const t = a.dayNumber(); for (const id of ['ba', 'kasra', 'sukun']) { a.state.signs[id].last = t - 3; a.state.signs[id].due = t - 1; } a.saveState(); }); await open(page, '#schrift'); await open(page, '#schrift/b1'); await solveLetters(page); assert.match(await text(page, '.result .news'), /Haken verdient/);
    await open(page, '#'); assert.match(await text(page, 'a[href="#schrift"]'), /2 wiederholen/); await open(page, '#schrift'); assert.equal(await page.locator('.seal.full').count(), 1); await page.click('text=Wiederholen · 2 Zeichen'); await page.waitForTimeout(80); await solveLetters(page); assert.match(await text(page, '.result'), /Zur Übersicht/); await open(page, '#schrift'); assert.equal(await page.locator('text=Wiederholen ·').count(), 0);
    // Beim Lesen eines Verses hilft ein Tipp auf ein Wort, zählt dann aber nicht als fehlerfrei
    await open(page, '#schrift/s112'); await readingStarts(page); while (await page.evaluate(async () => { const r = (await app()).currentReading(); return r.steps[r.index].type; }) !== 'lesen') { await page.evaluate(() => solveLetter(true)); await page.waitForTimeout(10); } await page.click('.readWord >> nth=0'); assert.equal(await text(page, '.wordHelp'), 'Bismi'); await solveLetters(page); assert.ok(!/Fehlerfrei!/.test(await text(page, '.result')));
    // Die Mushaf-Seite zeigt alle fünf Verse, und ein Zeichen lässt sich nachschlagen
    await open(page, '#schrift'); await open(page, '#schrift/m9'); await readingStarts(page); while (await page.evaluate(async () => { const r = (await app()).currentReading(); return r.steps[r.index].type; }) !== 'seite') { await page.evaluate(() => solveLetter(true)); await page.waitForTimeout(10); } assert.equal(await page.locator('.leaf .ayah.open').count(), 5); assert.ok(await page.locator('.leaf .ink').first().isVisible()); assert.ok(await wide()); await solveLetters(page); assert.match(await text(page, '.result'), /Weiter: Zufällige Verse/);
    await open(page, '#schrift'); await page.click('[aria-label="Kleines Mīm"]'); assert.match(await text(page, 'dialog'), /musst du anhalten/); await page.keyboard.press('Escape');
    // Danach die Übungen auf arabische Schrift umstellen
    await open(page, '#schrift'); await page.click('text=Auf arabische Schrift umstellen'); await page.waitForTimeout(80); assert.equal(await page.locator('text=Auf arabische Schrift umstellen').count(), 0); await open(page, '#lernen/luecken/112/1-4'); await page.waitForTimeout(200); assert.equal(await page.locator('.options .card [lang=ar]').count(), 4);
    assert.deepEqual(errors, []);
  },
  // Beim Einrichten bestimmte Juz wählen, später in den Einstellungen ändern
  async juz({page, url}) {
    await page.goto(url); await page.waitForSelector('.setup'); const next = page.locator('.setupButtons >> text=Weiter'); await next.click(); assert.equal(await page.locator('.juzPick').count(), 0); await page.click('text=Bestimmte Juz'); assert.equal(await page.locator('.juzPick').count(), 30); assert.ok(await next.isDisabled(), 'erst etwas wählen');
    await page.click('[aria-label="Juz 30"]'); assert.match(await text(page, '.juzChoice .note'), /Von An-Nabaʾ bis An-Nās/); await page.click('[aria-label="Juz 1"]'); await page.click('[aria-label="Juz 29"]'); await page.click('[aria-label="Juz 1"]'); assert.equal(await text(page, '.juzChoice .note'), 'Juz 30 · Juz 29'); assert.equal(await text(page, '[aria-label="Juz 29"] em'), '2.'); assert.deepEqual(await page.locator('.juzPick[aria-pressed=true]').evaluateAll(l => l.map(n => n.getAttribute('aria-label'))), ['Juz 29', 'Juz 30']);
    for (let i = 0; i < 3; i++) await next.click(); await page.click('.setupButtons >> text=Fertig'); await page.waitForSelector('.homeMain'); assert.match(await text(page, '.course'), /Meine Juz/); assert.match(await text(page, '.course'), /An-Nabaʾ, Verse 1–/); await page.reload(); await page.waitForSelector('.homeMain'); assert.match(await text(page, '.course'), /Meine Juz/, 'gespeichert');
    await open(page, '#lernen/kurs/juz'); assert.equal(await page.locator('.unit').count(), 48); await page.click('summary >> text=Anderer Kurs'); await page.click('.row >> text=Juz auswählen'); for (const n of [29, 30]) await page.click('#window [aria-label="Juz ' + n + '"]'); assert.ok(await page.locator('text=Diese Juz lernen').isDisabled()); await page.click('#window [aria-label="Juz 2"]'); await page.click('text=Diese Juz lernen'); await page.waitForTimeout(80); assert.match(await text(page, '.courseHead'), /Juz 2/); assert.match(await text(page, '.courseHead'), /Al-Baqara, Verse 142–252/); assert.equal(await page.locator('.unit').count(), 1);
    await open(page, '#mehr'); assert.equal(await page.locator('select').nth(1).evaluate(n => n.selectedOptions[0].textContent), 'Juz 2'); await page.locator('select').nth(1).selectOption('amma'); await open(page, '#lernen'); assert.match(await text(page, '.courseHead'), /Juz ʿAmma/); await page.click('.courseHead .action'); await page.waitForTimeout(100); assert.match(await page.evaluate(() => location.hash), /114/);
  },
  // Konto bei Firebase: anmelden, abgleichen, abmelden, löschen. Hier antwortet ein kleiner Nachbau.
  // Mit EMULATOR=1 antwortet der Emulator von Google: npx firebase emulators:start --only auth,firestore --project demo-verskarten (Ports 9099 und 8085)
  async konto({browser, url}) {
    const people = {}; const docs = {}; let online = true; let clock = 0; let steal = null; const log = [];
    const cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*, Authorization, Content-Type, X-Firebase-Locale', 'access-control-allow-methods': 'GET, POST, PATCH, DELETE'};
    const login = p => ({idToken: 'pass.' + p.id, refreshToken: 'ausweis.' + p.id, expiresIn: '3600', localId: p.id, email: p.mail});
    const answer = (address, method, body, headers) => {
      const fail = (status, message, name) => [status, {error: {code: status, message, status: name}}]; const find = id => Object.values(people).find(p => p.id === id);
      if (address.host.startsWith('securetoken')) { const p = find(String(body.refresh_token).slice(8)); return p ? [200, {id_token: 'pass.' + p.id, refresh_token: 'ausweis.' + p.id, expires_in: '3600', user_id: p.id}] : fail(400, 'USER_NOT_FOUND'); }
      if (address.host.startsWith('identitytoolkit')) {
        const action = address.pathname.split(':')[1]; const p = people[body.email];
        if (action === 'signUp') { if (!/.@.+\./.test(body.email)) return fail(400, 'INVALID_EMAIL'); if (p) return fail(400, 'EMAIL_EXISTS'); people[body.email] = {id: 'person' + ++clock, mail: body.email, word: body.password}; return [200, login(people[body.email])]; }
        if (action === 'signInWithPassword') return p && p.word === body.password ? [200, login(p)] : fail(400, 'INVALID_LOGIN_CREDENTIALS');
        if (action === 'sendOobCode') return p ? [200, {email: p.mail}] : fail(400, 'EMAIL_NOT_FOUND');
        if (action === 'delete') { delete people[find(body.idToken.slice(5)).mail]; return [200, {}]; }
      }
      const change = address.pathname.endsWith('/documents:commit') && body.writes[0]; const id = (change ? change.update.name : address.pathname).split('/').pop(); const doc = docs[id];
      if (headers.authorization !== 'Bearer pass.' + id) return fail(403, 'nein', 'PERMISSION_DENIED');
      if (method === 'DELETE') { delete docs[id]; return [200, {}]; } if (method === 'GET') return doc ? [200, doc] : fail(404, 'fehlt', 'NOT_FOUND');
      if (method !== 'POST' || !change) return fail(400, 'unbekannte Anfrage', 'INVALID_ARGUMENT'); const {exists, updateTime} = change.currentDocument; if (exists === false && doc) return fail(409, 'gibt es schon', 'ALREADY_EXISTS'); if (updateTime && (!doc || doc.updateTime !== updateTime)) return fail(400, 'veraltet', 'FAILED_PRECONDITION');
      docs[id] = {fields: change.update.fields, updateTime: 'zeit' + ++clock}; return [200, {commitTime: docs[id].updateTime}];
    };
    const google = async route => {
      const request = route.request(); const address = new URL(request.url()); if (!online) return route.abort(); if (request.method() === 'OPTIONS') return route.fulfill({status: 204, headers: cors});
      if (address.host.startsWith('firestore')) { log.push(request.method()); if (request.method() === 'POST' && steal) { const run = steal; steal = null; await run(); } }
      if (process.env.EMULATOR) { const local = address.host.startsWith('firestore') ? 'http://127.0.0.1:8085' : 'http://127.0.0.1:9099/' + address.host; const response = await route.fetch({url: local + address.pathname + address.search}); return route.fulfill({response, headers: {...response.headers(), ...cors}}); }
      const [status, body] = answer(address, request.method(), request.postDataJSON(), request.headers()); return route.fulfill({status, headers: {...cors, 'content-type': 'application/json'}, body: JSON.stringify(body)});
    };
    const device = async options => { const context = await browser.newContext({...options, serviceWorkers: 'block'}); await context.addInitScript(inPage); await context.route('https://*.googleapis.com/**', google); await context.route('**/daten/konto.js', r => r.fulfill({contentType: 'text/javascript', body: "export const firebase = {apiKey: 'test', projectId: 'demo-verskarten'}; export const newAccounts = true;"})); const page = await context.newPage(); page.setDefaultTimeout(8000); await page.goto(url); await page.waitForTimeout(80); return page; };
    const [mobile, pc] = await Promise.all([device(phone), device(desktop)]); await skipSetup(mobile); await mobile.waitForTimeout(80);
    const mail = 'test' + Date.now() + '@example.org'; const status = page => page.locator('.account [role=status]').innerText(); const fill = async (page, m, w, button) => { await page.fill('input[type=email]', m); await page.fill('.account input[name=password]', w); await page.click('.account button[type=submit] >> text=' + button); };
    const verses = page => page.evaluate(async () => Object.keys((await app()).state.verses).sort().join()); const now = page => page.evaluate(async () => { const a = await app(); await a.syncNow(); await a.syncNow(); }); const said = (page, sentence) => page.waitForFunction(x => new RegExp(x).test(document.querySelector('.account [role=status]').textContent), sentence);
    // Fehler verständlich erklären, dann ein Konto anlegen
    await open(mobile, '#lernen/luecken/114/1-5'); await solve(mobile); await open(mobile, '#mehr'); await fill(mobile, mail, 'geheim123', 'Anmelden'); await said(mobile, 'stimmt nicht'); await mobile.click('text=Neues Konto anlegen'); assert.equal(await mobile.inputValue('input[type=email]'), mail, 'E-Mail bleibt stehen'); assert.match(await text(mobile, '.account'), /Firebase, einem Dienst von Google/);
    await fill(mobile, mail, 'kurz', 'Konto anlegen'); await said(mobile, 'mindestens 8 Zeichen'); await fill(mobile, 'quatsch', 'geheim123', 'Konto anlegen'); await said(mobile, 'keine gültige E-Mail'); await fill(mobile, mail, 'geheim123', 'Konto anlegen'); await mobile.waitForSelector('text=Jetzt abgleichen'); await mobile.waitForFunction(() => /Angemeldet/.test(document.querySelector('.panel .lead').textContent)); assert.ok((await text(mobile, '.lead')).includes(mail));
    assert.ok(!(await mobile.evaluate(() => JSON.stringify(localStorage))).includes('geheim123'), 'Passwort wird nie gespeichert'); assert.ok(!(await mobile.evaluate(async () => (await app()).exportText())).includes(mail), 'Zugang nie in der Sicherung');
    // Neues Gerät: gleich beim Einrichten anmelden, der Plan kommt mit
    await mobile.evaluate(async () => { const a = await app(); a.state.profile = {course: 'amma', minutes: 20, anchor: 'fadschr', goal: 'verstehen', t: a.seconds() + 5}; a.saveState(); }); await now(mobile);
    await pc.waitForSelector('.setup'); await pc.click('text=Ich habe schon ein Konto'); await fill(pc, mail, 'geheim123', 'Anmelden'); await pc.waitForSelector('.homeMain'); assert.equal(await verses(pc), await verses(mobile)); assert.equal((await verses(pc)).split(',').length, 5); assert.equal(await pc.evaluate(async () => (await app()).state.profile.minutes), 20);
    // Beide lernen; Ruhe, wenn sich nichts geändert hat
    await open(pc, '#lernen/luecken/113/1-5'); await solve(pc); await now(pc); await now(mobile); assert.equal((await verses(mobile)).split(',').length, 10); await mobile.waitForTimeout(700); log.length = 0; await now(mobile); await now(pc); assert.ok(log.length >= 4 && log.every(x => x === 'GET'), log.join());
    // Genau zwischen Holen und Ablegen war das andere Gerät schneller: Nichts geht verloren.
    await open(mobile, '#lernen/luecken/112/1-4'); await solve(mobile); await open(pc, '#lernen/luecken/111/1-5'); await solve(pc); steal = () => now(pc); await now(mobile); await mobile.waitForTimeout(1400); await now(mobile); await now(pc); assert.equal((await verses(pc)).split(',').length, 19); assert.equal(await verses(mobile), await verses(pc));
    // Neu geladen: angemeldet geblieben. Ohne Internet weiterlernen, später von selbst nachholen
    await open(mobile, '#'); await mobile.reload(); await mobile.waitForSelector('.homeMain'); await mobile.waitForTimeout(1200); assert.equal(await mobile.evaluate(async () => (await app()).sync.status), 'bereit'); online = false; await open(mobile, '#lernen/luecken/110/1-3'); await solve(mobile); await now(mobile); assert.equal(await mobile.evaluate(async () => (await app()).sync.status), 'wartet'); online = true; await mobile.evaluate(() => window.dispatchEvent(new Event('online'))); await mobile.waitForTimeout(400); await now(pc); assert.equal((await verses(pc)).split(',').length, 22);
    // Beide offen, niemand tippt etwas an: Der PC zieht von selbst nach. Nachsehen allein holt nicht den ganzen Stand.
    await open(pc, '#'); await pc.waitForSelector('.cloud[data-status=bereit]'); await open(mobile, '#lernen/luecken/109/1-6'); await solve(mobile); await pc.waitForFunction(() => /anderen Gerät/.test(document.getElementById('toast').textContent), null, {timeout: 24000}); assert.ok((await verses(pc)).includes('109:1')); await pc.click('.cloud'); await pc.waitForFunction(() => /Alles abgeglichen/.test(document.getElementById('toast').textContent));
    // App und Browser am selben PC teilen sich den Speicher: Keiner überschreibt den anderen, An- und Abmelden gilt für beide.
    { const second = await pc.context().newPage(); await second.goto(url); await second.waitForSelector('.cloud'); await open(second, '#lernen/luecken/108/1-3'); await solve(second); await pc.waitForTimeout(150); await open(pc, '#lernen/luecken/107/1-7'); await solve(pc); await second.waitForTimeout(150); const kept = await second.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('verskarten.stand.v2')).verses)); assert.ok(kept.includes('108:1') && kept.includes('107:1')); assert.equal(await verses(second), await verses(pc)); await now(pc); await second.close(); }
    await now(mobile); assert.equal((await verses(mobile)).split(',').length, 38);
    // Geteiltes Gerät: abmelden und hier alles entfernen. Der Stand bleibt im Konto. Passwort vergessen verrät nichts.
    await open(pc, '#mehr'); await pc.click('button >> text=Abmelden'); await pc.click('text=Geteiltes Gerät: Stand hier entfernen'); await pc.waitForSelector('.setup'); assert.equal(await verses(pc), ''); assert.ok(!(await pc.evaluate(() => JSON.stringify(localStorage))).includes('114:1')); await now(mobile); assert.equal((await verses(mobile)).split(',').length, 38);
    await pc.click('text=Ich habe schon ein Konto'); await pc.fill('input[type=email]', 'niemand@example.org'); await pc.click('text=Passwort vergessen?'); await said(pc, 'Gibt es ein Konto'); await fill(pc, mail, 'geheim123', 'Anmelden'); await pc.waitForSelector('.homeMain'); assert.equal((await verses(pc)).split(',').length, 38);
    // Konto löschen: am Handy mit Passwort, der PC merkt es und meldet sich ab. Der Stand bleibt auf den Geräten.
    await open(mobile, '#mehr'); await mobile.click('text=Konto löschen'); await mobile.fill('#window input', 'falsch12'); await mobile.click('text=Endgültig löschen'); await mobile.waitForFunction(() => /stimmt nicht/.test(document.querySelector('#window [role=status]').textContent)); await mobile.fill('#window input', 'geheim123'); await mobile.click('text=Endgültig löschen'); await mobile.waitForSelector('.account'); assert.equal((await verses(mobile)).split(',').length, 38);
    await now(pc); assert.equal(await pc.evaluate(async () => (await app()).isLinked()), false); assert.match(await text(pc, '#toast'), /gilt nicht mehr/); assert.equal((await verses(pc)).split(',').length, 38); if (!process.env.EMULATOR) assert.deepEqual([Object.keys(people), Object.keys(docs)], [[], []], 'nichts bleibt zurück');
    return process.env.EMULATOR ? 'mit dem Emulator von Google' : '';
  },
  // Lernen nur mit der Tastatur
  async tastatur({page, url}) {
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await open(page, '#lernen/aufsagen/112/1-4');
    for (let i = 0; i < 4; i++) { await page.waitForFunction(n => document.getElementById('count').textContent.startsWith(n + '/'), i); await page.keyboard.press('Space'); await page.waitForSelector('.rating'); await page.keyboard.press(i ? '3' : 'c'); }
    await page.waitForSelector('.result'); await open(page, '#lernen'); await open(page, '#lernen/luecken/112/1-4'); await page.keyboard.press('a'); await page.waitForTimeout(60); await page.keyboard.press('Enter'); await page.waitForTimeout(60); assert.equal(await page.evaluate(async () => (await app()).currentRun().index), 1); await page.keyboard.press('Escape'); await page.waitForTimeout(120); assert.ok(await page.locator('#tabs').isVisible());
    await page.keyboard.press('Tab'); assert.ok(await page.evaluate(() => document.activeElement !== document.body));
    // Eingaben in Feldern lösen keine Übungstasten aus
    await open(page, '#notizen/neu'); await page.fill('textarea', ''); await page.type('textarea', 'abc 123'); assert.equal(await page.inputValue('textarea'), 'abc 123');
  },
  // Umstieg von der bisherigen Live-Version, danach offline, danach auf eine noch neuere Version
  async update({browser}) {
    const folder = path.join(temp, 'seite'); fs.mkdirSync(folder); execSync('git -C "' + root + '" archive fd7abb6 | tar x -C "' + folder + '"'); const site = await serve(folder);
    const context = await browser.newContext(phone); const page = await context.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(10000);
    await page.goto(site.url + '#lernen/luecken/114/1'); await page.waitForFunction(() => navigator.serviceWorker.controller);
    for (let i = 0; i < 40 && await page.evaluate(() => round && !round.finished); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('.options .card')].find(x => x.textContent === round.question.answer); if (b && !b.disabled) b.click(); }); await page.waitForTimeout(120); }
    await page.evaluate(() => { location.hash = '#notizen/neu-114-2'; }); await page.waitForTimeout(100); await page.fill('#noteText', 'alte Notiz'); await page.evaluate(() => { learned.sections['1-0'] = {level: 4, due: dayNumber() + 9}; writeStore(learnKey, learned); settings.theme = 'sand'; writeStore(settingsKey, settings); }); const old = await page.evaluate(() => JSON.stringify([learned.sections['114-0'], learned.days[dayNumber()]])); assert.match(old, /"level":1/);
    copyApp(folder); await context.addInitScript(inPage); await page.goto(site.url); await page.reload(); await page.waitForFunction(() => window.app && document.querySelector('.hero'));
    // Beim Umstieg lädt sich die App einmal selbst neu. Trifft die Frage genau diesen Moment, noch einmal fragen.
    const ask = question => page.evaluate(question).catch(async error => { if (!/context was destroyed/.test(error.message)) throw error; await page.waitForFunction(() => window.app && document.querySelector('.hero')); return page.evaluate(question); });
    const state = await ask(async () => { const {state, dayNumber} = await app(); return [Object.keys(state.verses).length, state.verses['114:1'].due - dayNumber(), state.verses['1:1'].due - dayNumber(), state.verses['1:1'].free, Object.values(state.notes).map(n => n.text), Object.values(state.days)[0].alt.slice(0, 3), document.documentElement.dataset.theme]; });
    assert.deepEqual(state, [10, 1, 9, 1, ['alte Notiz'], [5, 5, 1], 'sand']); assert.match(await text(page, '.homeMain'), /Dein Plan in einer Minute/);
    const complete = () => page.evaluate(async () => { const names = await caches.keys(); return names.some(name => /^verskarten-\d+\.\d+\.\d+$/.test(name)) && !names.includes('verskarten-v3') && (await (await caches.open('verskarten-texte-2')).keys()).length >= 228; });
    for (let i = 0; i < 40 && !await complete().catch(() => false); i++) await page.waitForTimeout(200);
    // Manchmal hält der alte Helfer die neue Version noch kurz auf. Spätestens beim nächsten Öffnen muss sie da sein.
    let late = false; if (!await complete().catch(() => false)) { late = true; await page.reload(); await page.waitForFunction(() => window.app && document.querySelector('.hero')); for (let i = 0; i < 60 && !await complete().catch(() => false); i++) await page.waitForTimeout(200); }
    assert.ok(await complete(), 'alle Dateien und Texte liegen offline bereit');
    // unterbrochenes Laden geht beim nächsten Start weiter
    await page.evaluate(async () => { const c = await caches.open('verskarten-texte-2'); for (const k of (await c.keys()).slice(40)) await c.delete(k); }); await page.reload(); await page.waitForTimeout(300);
    for (let i = 0; i < 100 && !await complete(); i++) await page.waitForTimeout(200);
    assert.ok(await complete(), 'fehlende Texte werden nachgeladen');
    // offline: starten, lernen, Texte einer nie geöffneten Sure
    site.on = false; await page.goto(site.url + '#lektion/36/1-5'); await page.reload(); await page.waitForSelector('.learnCard .arabic'); assert.match(await text(page, '.learnCard'), /Yā Sīn/); await page.goto(site.url + '#lernen/luecken/buch/50/1-5'); await page.reload(); await page.waitForSelector('.leaf'); assert.ok(await page.locator('.bookPanel .verse').isVisible()); await page.goto(site.url + '?x=1#stand'); await page.waitForFunction(() => window.app && document.querySelector('.cards')); site.on = true;
    // neue Version: kommt von selbst, aber nicht mitten in einer Übung. Dort gibt es einen Hinweis, spätestens beim Verlassen ist sie da.
    const publish = number => { const file = path.join(folder, 'sw.js'); fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/VERSION = '[\d.]+'/, "VERSION = '" + number + "'")); const tool = path.join(folder, 'js/werkzeug.js'); fs.writeFileSync(tool, fs.readFileSync(tool, 'utf8').replace(/\nwindow\.neueVersion = .*\n/, '') + "\nwindow.neueVersion = '" + number + "';\n"); };
    const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.goto(site.url); await page.reload(); await page.waitForSelector('.homeMain');
    publish('9.0.1'); await comeBack(); await page.waitForFunction(() => window.neueVersion === '9.0.1');
    await open(page, '#lernen/luecken/114/1-5'); publish('9.0.2'); await comeBack(); await page.waitForSelector('#toast button'); assert.equal(await page.evaluate(() => window.neueVersion), '9.0.1', 'die Übung läuft ungestört weiter'); assert.match(await page.evaluate(() => location.hash), /luecken/); await page.evaluate(() => { location.hash = '#stand'; }); await page.waitForFunction(() => window.neueVersion === '9.0.2');
    assert.equal(await page.evaluate(async () => Object.keys((await app()).state.verses).length), 10); assert.deepEqual(errors, []); site.close(); await context.close(); return late ? 'Umstieg von Version 3 erst beim zweiten Öffnen' : '';
  },
  // Echter Ton von mp3quran.net
  async ton({page, url, context}) {
    const outside = []; page.on('request', r => { if (!r.url().startsWith('http://localhost')) outside.push(r.url()); });
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await open(page, '#hoeren/114/1-5'); assert.equal(outside.length, 0, 'keine Verbindung vor dem Antippen');
    await page.evaluate(async () => { window.player = await import('./js/anhoeren.js'); });
    const playingNow = () => page.waitForFunction(() => { const {playing, audio, now} = window.player; return playing && playing.status === 'playing' && !playing.moving && !audio.muted && !audio.paused && now() > playing.part.start + 0.05; }, null, {timeout: 20000});
    await page.evaluate(async () => { const a = await app(); a.listen.speed = 6; a.listen.rounds = 1; window.log = []; a.onPlayer(p => { const x = p ? p.status + ':' + p.verses[p.index] : 'aus'; if (log[log.length - 1] !== x) log.push(x); }); });
    await page.click('.mainPlay'); await page.waitForFunction(() => log.length > 3 && log[log.length - 1] === 'aus', null, {timeout: 30000}); assert.deepEqual((await page.evaluate(() => log)).filter(x => x.startsWith('playing')).map(x => x.split(':')[1]), ['1', '2', '3', '4', '5']); assert.equal(await page.evaluate(async () => { const a = await app(); return a.dayTotals(a.dayNumber()).heard; }), 5);
    // Wiederholen, Nachsprechpause, Bereich, Stimme wechseln, einzelner Vers
    await page.evaluate(async () => { const a = await app(); log.length = 0; a.listen.repeat = 2; a.listen.gap = 1; a.play(a.suras[113], [4, 5]); }); await page.waitForFunction(() => log[log.length - 1] === 'aus' && log.length > 6, null, {timeout: 30000}); assert.deepEqual((await page.evaluate(() => log)).filter(x => x !== 'aus'), ['loading:4', 'playing:4', 'gap:4', 'playing:4', 'gap:5', 'playing:5', 'gap:5', 'playing:5']);
    await page.evaluate(async () => { const a = await app(); a.listen.speed = 1; a.listen.repeat = 1; a.listen.gap = 0; }); await page.click('.mainPlay'); await playingNow(); await page.click('[aria-label="Nächster Vers"]'); await page.click('[aria-label="Nächster Vers"]'); await page.locator('.player select').first().selectOption('125'); await playingNow(); assert.equal(await page.evaluate(async () => { const {playing} = await import('./js/anhoeren.js'); return playing.verses[playing.index] + playing.reciter.name; }), '3Maher al-Muaiqly'); assert.equal(await page.locator('.verses .heard').count(), 1); await page.click('.mainPlay'); assert.equal(await page.getAttribute('.mainPlay', 'aria-label'), 'Abspielen');
    await page.locator('.fields select').first().selectOption('4'); await page.locator('.verses button').nth(1).click(); await playingNow(); assert.deepEqual(await page.evaluate(async () => (await import('./js/anhoeren.js')).playing.verses), [2]);
    // in der Lektion: einmal antippen, danach von selbst; Hör-Quiz; Seitenwechsel beendet den Ton
    await open(page, '#lektion/112/1-4'); await page.waitForSelector('.learnCard'); await page.click('.learnCard .listen'); await playingNow(); assert.equal(await page.evaluate(async () => (await app()).prefs.voice), 'an'); await open(page, '#lernen/hoeren/113/1-5'); assert.equal(await page.evaluate(async () => (await import('./js/anhoeren.js')).playing), null); await page.click('text=Vers abspielen'); await playingNow(); assert.equal(await text(page, '.question .status'), 'Welcher Vers ist das?'); await solve(page);
    // Buchstaben: So oft antippen, wie man will. Jedes Mal klingt dasselbe Wort von vorn, geholt wird es nur einmal.
    await open(page, '#schrift/alphabet'); await page.click('[aria-label="Jīm, j"]'); await page.click('[aria-label="Genauer ansehen"]'); outside.length = 0;
    await page.evaluate(() => { window.starts = []; const {audio} = window.player; audio.addEventListener('playing', () => { if (player.playing && player.playing.word) starts.push([audio.src, Math.round(player.playing.part.start * 100), audio.currentTime < 0.3]); }); });
    for (let i = 1; i <= 5; i++) { await page.click('dialog .listen'); await page.waitForFunction(i => starts.length >= i, i, {timeout: 15000}); await page.waitForTimeout(i % 2 ? 60 : 500); }
    { const starts = await page.evaluate(() => window.starts); assert.equal(starts.length, 5); assert.equal(new Set(starts.map(String)).size, 1, 'immer dasselbe Wort'); assert.ok(starts.every(x => x[0].startsWith('blob:') && x[2])); assert.equal(outside.filter(u => u.includes('mp3quran')).length, 1, 'nur einmal geladen'); }
    assert.equal(await page.evaluate(() => navigator.mediaSession.metadata.title), 'jaʿala', 'Auf dem Sperrbildschirm steht das Wort, nicht die Sure'); await page.waitForFunction(() => !player.playing); await page.keyboard.press('Escape');
    // Lehnt der Browser ein Stück ab, geht es anders weiter. Der Strom kommt nur bei Aufnahmen, in denen Browser genau springen.
    await page.evaluate(() => { window.refuse = kind => { const real = HTMLMediaElement.prototype.play; player.audio.play = function () { return kind.test(this.src) ? Promise.reject(new DOMException('Test', 'NotSupportedError')) : real.call(this); }; }; });
    const listenTo = (voice, sura, from) => page.evaluate(async ([voice, sura, from]) => { const a = await app(); a.stop(); a.listen.reciter = voice; a.play(a.suras[sura - 1], [from, from + 1]); }, [voice, sura, from]);
    await page.evaluate(() => refuse(/^blob:/)); await listenTo(118, 67, 3); await playingNow(); assert.match(await page.evaluate(() => player.audio.src), /mp3quran/); assert.ok(await page.evaluate(() => Math.abs(player.audio.currentTime - player.playing.part.start) < 3));
    await listenTo(283, 67, 3); await page.waitForFunction(() => !player.playing, null, {timeout: 15000}); assert.doesNotMatch(await page.evaluate(() => player.audio.src), /mp3quran/, 'lieber kein Ton als der falsche Vers');
    await page.evaluate(() => { delete player.audio.play; }); await listenTo(283, 67, 3); await playingNow();
    // alle 14 Aufnahmen
    await open(page, '#hoeren/108'); const names = []; for (const id of await page.evaluate(async () => (await app()).reciters.map(r => r.id))) { await page.evaluate(async id => { const a = await app(); a.stop(); a.listen.reciter = id; a.play(a.suras[107], [1, 2, 3]); }, id); await playingNow(); names.push(id); } assert.equal(names.length, 14);
    await page.evaluate(async () => (await app()).stop()); await context.setOffline(true); await open(page, '#hoeren/110'); await page.click('.mainPlay'); await page.waitForFunction(() => /brauchst du Internet/.test(document.querySelector('.playInfo').textContent)); await context.setOffline(false);
  },
  // Player unten und mitlaufende Wörter. Die Zeiten der Wörter sind hier ausgedacht, der Ton ist echt.
  async player({page, url, context}) {
    const lines = {0: '32 100 100 200 280', 1: '760 40 40 40 40', 2: '920 50 50', 3: '1020 40 40 1:30 40 40 40', 4: '1250 40 40 40 40 60'};
    let again = {}; // Verse, zu denen der Rezitator zurückgeht
    await context.route('**/zeiten/{29,118}/*.json', r => { const url = r.request().url(); return url.endsWith('/112.json') ? r.fulfill({json: lines}) : url.endsWith('/wiederholt.json') ? r.fulfill({json: again}) : r.continue(); });
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80);
    await page.evaluate(async () => { window.A = await import('./js/anhoeren.js'); A.setListen('reciter', 118); });
    assert.ok(await page.locator('#player').isHidden(), 'ohne Auswahl keine Leiste');
    await open(page, '#hoeren/112'); await page.waitForSelector('.verses .arabic'); assert.equal(await text(page, '.playInfo'), 'Verse 1–4'); assert.ok(await page.locator('.playTime input').isDisabled());
    const before = await page.locator('.verses').evaluate(n => [n.offsetHeight, n.textContent]);
    await page.evaluate(() => { window.heard = []; const look = () => { const now = [...document.querySelectorAll('.verses .spoken')].map(n => n.textContent).join('|'); if (now && heard[heard.length - 1] !== now) heard.push(now); requestAnimationFrame(look); }; look(); });
    await page.click('.mainPlay'); await page.waitForFunction(() => A.playing && A.playing.verses[A.playing.index] === 4, null, {timeout: 25000}); await page.waitForFunction(() => !A.playing, null, {timeout: 15000});
    assert.deepEqual(await page.evaluate(() => heard.map(x => x.normalize('NFC'))), ['قُلْ|Qul', 'هُوَ|huwa', 'ٱللَّهُ|llāhu', 'أَحَدٌ|aḥad', 'ٱللَّهُ|Allāhu', 'ٱلصَّمَدُ|ṣ-ṣamad', 'لَمْ|Lam', 'يَلِدْ|yalid', 'لَمْ|Lam', 'يَلِدْ|yalid', 'وَلَمْ|wa lam', 'يُولَدْ|yūlad', 'وَلَمْ|Wa lam', 'يَكُن|yakul', 'لَّهُۥ|lahū', 'كُفُوًا|kufuwan', 'أَحَدٌۢ|aḥad'].map(x => x.normalize('NFC')));
    assert.deepEqual(await page.locator('.verses').evaluate(n => [n.offsetHeight, n.textContent]), before, 'nichts verrutscht, Text unverändert'); assert.equal(await page.locator('.spoken').count(), 0);
    // Der Rezitator liest Vers 1 und 2 noch einmal: Die Markierung geht mit zurück, gezählt wird jeder Vers einmal. Zum Üben entfällt die Wiederholung.
    again = {112: ['1 1020 40 40 40 40', '2 1190 30 30']}; Object.assign(lines, {3: '1260 40 40 1:30 40 40 40', 4: '1500 40 40 40 40 60'});
    const run = () => page.evaluate(async () => { const a = await app(); window.log = []; const before = a.dayTotals(a.dayNumber()).heard; const look = () => { const p = A.playing; if (!p) return; const now = p.parts && p.verses[p.index] + '.' + A.wordNow() + (/noch einmal/.test(document.querySelector('.playInfo').textContent) ? 'w' : ''); if (now && !/\.0/.test(now) && log[log.length - 1] !== now) log.push(now); requestAnimationFrame(look); }; A.setListen('reciter', 29); A.play(a.suras[111], [1, 2, 3, 4]); look(); await new Promise(done => { const wait = setInterval(() => { if (!A.playing) { clearInterval(wait); done(); } }, 50); }); return {log: log.filter(x => !/^0/.test(x)).join(' '), heard: a.dayTotals(a.dayNumber()).heard - before}; });
    assert.deepEqual(await run(), {log: '1.1 1.2 1.3 1.4 2.1 2.2 1.1w 1.2w 1.3w 1.4w 2.1w 2.2w 3.1 3.2 3.1 3.2 3.3 3.4 4.1 4.2 4.3 4.4 4.5', heard: 4});
    await page.evaluate(() => { A.listen.gap = 1; A.listen.speed = 4; }); assert.doesNotMatch((await run()).log, /w/); await page.evaluate(() => { A.listen.gap = 0; A.listen.speed = 1; A.setListen('reciter', 118); });
    Object.assign(lines, {3: '1020 40 40 1:30 40 40 40', 4: '1250 40 40 40 40 60'});
    // Schieber: springt zur Stelle, auch in der Pause; Leertaste hält an
    await page.click('.mainPlay'); await page.waitForFunction(() => A.playing && A.playing.status === 'playing'); await page.evaluate(() => { document.activeElement.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', {key: ' ', bubbles: true})); }); assert.equal(await page.evaluate(() => A.playing.status), 'paused');
    await page.locator('.playTime input').evaluate(n => { n.value = 13; n.dispatchEvent(new Event('input')); n.dispatchEvent(new Event('change')); }); assert.deepEqual(await page.evaluate(() => { const where = A.progress(); return [A.playing.status, A.playing.verses[A.playing.index], Math.round(where.now)]; }), ['paused', 4, 13]); assert.equal(await page.getAttribute('.playTime input', 'aria-valuetext').then(t => t.slice(0, 8)), '0:13 von');
    // Seitenwechsel: läuft weiter, der Name führt zurück; eine andere Sure oder eine Übung beendet es
    await page.evaluate(() => { A.listen.rounds = 0; }); await page.click('.mainPlay'); await open(page, '#stand'); assert.ok(await page.evaluate(() => A.playing && A.playing.status === 'playing')); assert.ok(await page.locator('#player').isVisible()); await page.click('.playName'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#hoeren/112/1-4'); assert.equal(await page.locator('.verses .heard').count(), 1);
    await open(page, '#hoeren/113'); assert.equal(await page.evaluate(() => A.playing), null); await page.click('.mainPlay'); await page.waitForFunction(() => A.playing && A.playing.status === 'playing', null, {timeout: 20000}); await open(page, '#lernen/luecken/113/1-5'); assert.equal(await page.evaluate(() => A.playing), null); assert.ok(await page.locator('#player').isHidden());
    // Langer Vers: Das Wort in der Umschrift bleibt zwischen Kopfzeile und Player zu sehen.
    await open(page, '#hoeren/2/255-255'); await page.waitForSelector('.verses .arabic'); await page.click('.mainPlay'); await page.waitForFunction(() => A.playing && A.playing.status === 'playing', null, {timeout: 20000}); await page.locator('.playTime input').evaluate(n => { n.value = 30; n.dispatchEvent(new Event('input')); n.dispatchEvent(new Event('change')); });
    await page.waitForFunction(() => { const part = document.querySelector('.verses .verse .spoken'); if (!part) return false; const word = part.getBoundingClientRect(); return A.now() - A.playing.part.start > 30 && word.top >= document.getElementById('bar').getBoundingClientRect().bottom && word.bottom <= document.getElementById('player').getBoundingClientRect().top; }, null, {timeout: 8000});
    // Lektion: Auch dort laufen die Wörter mit.
    await open(page, '#lektion/112/1-4'); await page.waitForSelector('.learnCard .arabic'); await page.click('.learnCard .listen'); await page.waitForFunction(() => document.querySelectorAll('.learnCard .spoken').length === 2, null, {timeout: 20000}); assert.ok(await page.locator('#player').isHidden());
  },
  // Lückentext als Buchseite
  async buch({page, url}) {
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await open(page, '#lernen/methoden'); await page.click('text=Lückentext'); await page.click('.mode >> text=Realistisch'); await page.waitForTimeout(80); assert.equal(await page.evaluate(() => location.hash), '#lernen/luecken/buch');
    await page.fill('input[type=search]', '112'); await page.click('.wideList .row'); await page.waitForTimeout(80); await page.click('text=Starten: Seite 604'); await page.waitForSelector('.leaf');
    // Am Anfang ist das Buch leer: 15 Zeichen am Versende, sichtbar ist nur der erste Vers ohne die Lücke.
    const seen = () => page.evaluate(() => [...document.querySelectorAll('.ink')].filter(n => getComputedStyle(n).visibility === 'visible').map(n => n.textContent.normalize('NFC')));
    const nfc = list => list.map(w => w.normalize('NFC'));
    assert.equal(await page.locator('.end').count(), 15); assert.deepEqual(await seen(), nfc(['قُلْ', 'هُوَ', 'أَحَدٌ']));
    // Falsches Wort: Die Seite bleibt, wie sie ist. Richtiges Wort: Es erscheint an seiner Stelle.
    await page.locator('.bookPanel .card').evaluateAll(cards => cards.find(c => c.querySelector('[lang=ar]').textContent !== document.querySelector('.gap.here .ink').textContent).click()); assert.match(await text(page, '.bookPanel .status'), /passt hier nicht/); assert.equal((await seen()).length, 3);
    const sheet = await page.locator('.leafText').innerText(); assert.ok(sheet.length > 0); await page.locator('.bookPanel .card').evaluateAll(cards => cards.find(c => c.querySelector('[lang=ar]').textContent === document.querySelector('.gap.here .ink').textContent).click()); assert.equal((await seen()).length, 4); await page.waitForTimeout(1200); assert.equal(await text(page, '.bookPanel h2'), 'Vers 2');
    await page.click('text=Ohne Umschrift'); assert.ok(await page.locator('.bookPanel .verse').isHidden()); assert.equal(await page.evaluate(async () => (await app()).prefs.reading), 'aus'); await page.click('text=Mit Umschrift');
    // Unterbrechen und weitermachen, zweimal falsch bringt den Vers am Ende noch einmal
    await page.reload(); await page.waitForSelector('.leaf'); assert.equal(await text(page, '.bookPanel h2'), 'Vers 2'); await solve(page, {wrongAt: [0]}); assert.ok(await page.locator('.result').isVisible()); assert.equal(await page.evaluate(() => document.body.classList.contains('bookOpen')), false);
    assert.deepEqual(await page.evaluate(async () => { const a = await app(); return [Object.keys(a.state.verses).length, a.methodMark({sura: a.suras[111], from: 1, to: 1}, 'luecken'), a.methodMark({sura: a.suras[111], from: 3, to: 4}, 'luecken')]; }), [4, 1, 2]);
    // über eine Seitengrenze hinweg, ganze Seite, Tastatur
    await open(page, '#lernen/luecken/buch/2/145-146'); await page.waitForSelector('.leaf'); assert.match(await text(page, '.leafFoot'), /22/); await solve(page); await open(page, '#lernen'); await open(page, '#lernen/luecken/buch/2/145-146'); await page.waitForSelector('.leaf'); await page.evaluate(() => window.solveStep(true)); await page.waitForTimeout(150); assert.match(await text(page, '.leafFoot'), /23/);
    await open(page, '#lernen/luecken/buch/seite-604'); await page.waitForSelector('.leaf'); assert.equal(await text(page, '#count'), '0/15'); const key = await page.locator('.bookPanel .card').evaluateAll(cards => cards.find(c => c.querySelector('[lang=ar]').textContent === document.querySelector('.gap.here .ink').textContent).dataset.choice); await page.keyboard.press(key); assert.equal(await page.locator('.now .filled').count(), 1);
    // alle 604 Seiten: Text vollständig und unverändert, vier verschiedene Antworten, genau eine richtig
    const report = await page.evaluate(async () => { const a = await app(); const b = await import('./js/buch.js'); const bad = []; let n = 0; await a.loadTexts(...a.suras); await a.loadStarts(...a.suras); const plain = w => w.normalize('NFD').replace(/\u0671/g, '\u0627').replace(/\u00a0.*/, '').replace(/[^\u0621-\u064a]/g, '');
      for (let p = 1; p <= 604; p++) { const pool = b.wordsOn(p); const text = a.pageParts(p).flatMap(x => a.versesOf(x).map(v => a.arabicOf(x.sura, v))).join(' '); if (pool.map(w => w.arabic).join(' ') !== text) bad.push('Text ' + p); if (pool.some(w => !w.latin.trim())) bad.push('Umschrift ' + p);
        for (const part of a.pageParts(p)) for (const v of a.versesOf(part)) { const words = a.arabicOf(part.sura, v).split(' '); for (const gap of b.gapsFor(words)) { n++; const options = b.wordOptions({arabic: words[gap], latin: ''}, pool); if (options.length !== 4 || options.filter(o => o.arabic === words[gap]).length !== 1 || new Set(options.map(o => plain(o.arabic))).size !== 4) bad.push(part.sura.number + ':' + v + ' ' + words[gap] + ' ' + options.map(o => o.arabic).join(',')); } } }
      return {n, bad: bad.slice(0, 8), all: bad.length}; });
    assert.deepEqual(report.bad, [], 'Fehler: ' + report.all); return report.n + ' Lücken auf 604 Seiten geprüft';
  },
  // Ziel „lernen und verstehen“: Bedeutung in der Lektion, eigene Methode, eigener Zähler
  async verstehen({page, url}) {
    await page.goto(url); await page.waitForSelector('.setup'); await page.click('text=lernen und verstehen'); for (let i = 0; i < 4; i++) await page.click('.setupButtons >> text=Weiter'); await page.click('.setupButtons >> text=Fertig'); await page.waitForSelector('.hero'); assert.equal(await page.evaluate(async () => (await app()).state.profile.goal), 'verstehen');
    await open(page, '#lektion/112/1-4'); await page.waitForSelector('.learnCard .meaning'); assert.match(await page.getAttribute('.learnCard .links a', 'href'), /quran\.com\/112:1\/tafsirs/); const seen = await solve(page, {wrongAt: [2]}); assert.equal(seen.filter(x => x === 'bedeutung').length, 6, 'vier Verse, einer davon zweimal, dazu einmal „Weiter“'); assert.ok(await page.locator('.result').isVisible());
    const [sense, verses] = await page.evaluate(async () => { const {state} = await app(); return [state.sense, Object.values(state.verses).map(m => m.free)]; }); assert.deepEqual(sense, {'112:1': 1, '112:2': 2, '112:3': 2, '112:4': 2}); assert.deepEqual(verses, [1, 1, 1, 1]);
    // Falsche Bedeutung ändert nichts daran, wann der Vers wiederholt wird, und legt keine neuen Verse an.
    const due = () => page.evaluate(async () => JSON.stringify((await app()).state.verses)); const before = await due(); await open(page, '#lernen/bedeutung/112/1-4'); await solve(page, {wrongAt: [0, 1]}); assert.equal(await due(), before); assert.match(await text(page, '.numbers'), /4\s*Verse/); await open(page, '#lernen/bedeutung/103/1-3'); await solve(page); assert.equal(await due(), before); assert.equal(await page.evaluate(async () => { const a = await app(); return a.methodMark(a.wholeSura(a.suras[102]), 'bedeutung'); }), 2); assert.match(await page.locator('.result h2').innerText(), /Fehlerfrei|Tagesplan geschafft/);
    await open(page, '#stand'); assert.match(await text(page, '.cards'), /Bedeutung geübt: 7 Verse/); await page.reload(); await page.waitForSelector('.cards'); assert.equal(await page.evaluate(async () => Object.keys((await app()).state.sense).length), 7, 'gespeichert');
    // für alle Verse: genau eine richtige Antwort, in beiden Richtungen
    const report = await page.evaluate(async () => { const a = await app(); await a.loadTexts(...a.suras); const bad = []; let n = 0; for (const s of a.suras) for (let v = 1; v <= s.verses.length; v++) for (const turn of [0, 1]) { n++; const q = a.questions.bedeutung(s, v, turn); if (q.options.length !== 4 || q.options.filter(o => o === q.answer).length !== 1 || !q.text) bad.push(s.number + ':' + v + '/' + turn); } return {n, bad: bad.slice(0, 6), all: bad.length}; }); assert.deepEqual(report.bad, [], 'Fehler ' + report.all); return report.n + ' Fragen zur Bedeutung geprüft';
  },
  // Mitternacht: Um 0:00 Uhr wechseln Datum und Hadith von selbst. Dazu wischen.
  async mitternacht({page, url}) {
    await page.clock.install({time: new Date(2026, 11, 28, 23, 59, 0)}); await page.goto(url); await skipSetup(page); await page.waitForSelector('.quote-day');
    const seen = async () => [await page.innerText('.date span'), await page.innerText('.quote-day figcaption'), await page.innerText('.week .today')]; const before = await seen(); assert.match(before[1], /Muslim 2699/); assert.equal(before[2], 'Mo');
    await page.clock.runFor(30000); assert.deepEqual(await seen(), before); await page.clock.runFor(32000); const after = await seen(); assert.match(after[0], /^Dienstag, 29/); assert.equal(after[2], 'Di'); assert.notEqual(after[1], before[1]);
    await page.click('.quote-day button'); await page.clock.runFor(86400000); assert.match((await seen())[0], /^Mittwoch, 30/);
    // mitten in einer Übung stört nichts, danach stimmt der Tag
    await open(page, '#lernen/luecken/112/1-4'); await page.waitForSelector('.options .card'); const question = await text(page, '#stageBody'); await page.clock.runFor(86400000); assert.equal(await text(page, '#stageBody'), question); await open(page, '#'); assert.match((await seen())[0], /^Donnerstag, 31/);
    const swipe = (dx, dy) => page.locator('.quote-day').evaluate((box, [dx, dy]) => { const touch = (x, y) => new Touch({identifier: 1, target: box, clientX: x, clientY: y}); box.dispatchEvent(new TouchEvent('touchstart', {touches: [touch(200, 300)]})); box.dispatchEvent(new TouchEvent('touchend', {changedTouches: [touch(200 + dx, 300 + dy)]})); }, [dx, dy]);
    const start = (await seen())[1]; await swipe(-90, 10); const next = (await seen())[1]; assert.notEqual(next, start); await swipe(90, 5); assert.equal((await seen())[1], start); await swipe(-60, 120); await swipe(-20, 0); assert.equal((await seen())[1], start, 'Scrollen und kleine Bewegungen blättern nicht');
  },
  // Türkisch: umschalten, alle Seiten und Übungen ohne deutsche Reste, zurückschalten
  // Ein „Affe“ tippt wild auf alles, auch mit kaputten Adressen. Nichts darf abstürzen, zu breit werden oder „null“ anzeigen, und der Stand bleibt gültig.
  async affe({page, url}) {
    const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route('**/*mp3quran*/**', route => route.abort()); await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await page.setViewportSize({width: 340, height: 640});
    await page.evaluate(async () => { const a = await app(); a.addKnown([1, 112, 113, 114]); for (const m of Object.values(a.state.verses)) { m.last -= 3; m.due -= 3; } a.saveState(); }); let seed = 4711; const pick = list => { seed = (seed * 1103515245 + 12345) % 2147483648; return list[Math.floor(seed / 65536) % list.length]; };
    const many = Array.from({length: 1000}, (_, i) => i); const places = ['#', '#lernen', '#hoeren', '#stand', '#statistik', '#notizen', '#mehr', '#besondere', '#schrift', '#schrift/alphabet', '#schrift/b1', '#wiederholen', '#pruefung', '#juz', '#lernen/paare/109/1-6', '#lernen/luecken/seite-604', '#lernen/bedeutung/93/1-5', '#lernen/naechster/55/1-5', '#lektion/108/1-3', '#schrift/m5', '#hoeren/2/255-255', '#besondere/kursi', '#hoeren/999', '#lektion/2/300-400', '#lernen/quatsch/1/1-7', '#%E0%A4%A', '#lektion/114/5-1', '#notizen/neu-500-1'];
    for (let i = 0; i < 90; i++) { await open(page, pick(places)); for (let k = 0; k < 6; k++) {
      const seen = await page.evaluate(n => { const all = [...(document.querySelector('dialog[open]') || document).querySelectorAll('button, a[href^="#"], summary')].filter(e => e.getBoundingClientRect().width && !e.disabled && !/löschen|Türkçe/.test(e.textContent)); if (all.length) all[n % all.length].click(); return {wide: document.documentElement.scrollWidth > innerWidth + 1, odd: (/.{0,30}(?<!\p{L})(undefined|NaN|null|\[object)(?!\p{L}).{0,10}/u.exec(document.body.innerText.replace(/(\p{Ll}[.!?])(null|undefined)/gu, '$1 $2')) || [''])[0], hash: location.hash}; }, pick(many)).catch(() => ({}));
      assert.ok(!seen.wide, 'zu breit: ' + seen.hash); assert.ok(!seen.odd, seen.odd + ' ' + seen.hash); } }
    assert.deepEqual(errors, []); assert.ok(await page.evaluate(async () => { const a = await app(); const {cleanState, pack, state} = await import('./js/speicher.js'); const one = JSON.stringify(pack().verses); return one === JSON.stringify(pack(cleanState(JSON.parse(JSON.stringify(pack())))).verses) && Object.keys(state.verses).length > 20 && Boolean(a); }));
  },
  async tuerkisch({page, url}) {
    await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await open(page, '#mehr'); await Promise.all([page.waitForNavigation(), page.locator('select', {hasText: 'Türkçe'}).selectOption('tr')]); await page.waitForSelector('.about');
    assert.equal(await text(page, '#heading'), 'Ayarlar'); assert.equal(await page.evaluate(() => document.documentElement.lang + document.title), 'trAyarlar · Verskarten'); assert.equal((await page.locator('#tabs a:visible').allInnerTexts()).join(), 'Bugün,Öğren,Durum,İstatistik,Notlar');
    await page.evaluate(async () => { const a = await app(); a.addKnown([1, 108, 109, 110, 111]); a.state.notes.n1 = {text: 'Heute', sura: 109, verse: 4, time: Date.now()}; a.saveState(); });
    for (const hash of ['#', '#lernen', '#lernen/methoden', '#lernen/luecken', '#lernen/luecken/buch/112', '#lernen/reihenfolge/nummer', '#lernen/reihenfolge/nummer/78', '#lernen/reihenfolge/nummer/112', '#lernen/reihenfolge/nummer/112/1-4', '#lernen/reihenfolge/juz', '#lernen/reihenfolge/juz-1', '#lernen/reihenfolge/juz-4', '#lernen/reihenfolge/juz-29', '#lernen/ganze/78', '#hoeren', '#hoeren/112', '#stand', '#besondere', '#besondere/quls', '#besondere/naml', '#besondere/hasbunallah', '#besondere/baqara', '#lernen/kurs/besondere', '#schrift', '#schrift/alphabet', '#namen', '#namen/1', '#hadithe', '#hadithe/gebet', '#hadithe/gemerkt', '#hadithe/5351', '#hadithe/4563', '#duas', '#duas/qunut', '#duas/gemerkt', '#duas/nastainuka', '#duas/musa', '#duas/qadr', '#duas/istikhara', '#duas/reise', '#statistik', '#notizen', '#notizen/neu-109-3', '#mehr', '#einrichten']) await open(page, hash);
    await open(page, '#duas/quran'); assert.match(await text(page, '.wideList'), /Kur’an 2:201/); await open(page, '#hadithe/gebet'); assert.match(await text(page, '.wideList'), /Müslim 233/);
    await open(page, '#lernen/luecken/juz'); await page.click('text=Kolaydan zora'); await page.waitForTimeout(100); assert.match(await text(page, '#page'), /Çok kolay.*Amme cüzü \(30\)/); await page.click('text=1’den 30’a');
    // Kein deutscher Text aus der Tabelle darf stehen bleiben, auch nicht als Teil einer Zeile.
    for (const id of ['fatiha', 'quls', 'kafirun', 'kursi', 'baqara-ende', 'yunus', 'hasbunallah', 'naml', 'kahf', 'mulk', 'baqara']) { await open(page, '#besondere/' + id); assert.deepEqual(await page.evaluate(async () => { const {texts} = await import('./sprachen/tr.js'); const seen = document.getElementById('page').innerText; return Object.entries(texts).filter(([de, tr]) => de !== tr && de.length > 6 && !de.includes('{') && seen.includes(de)).map(([de]) => de); }), [], id); }
    await open(page, '#notizen'); assert.equal(await text(page, '.noteCard span'), 'Heute', 'eigene Notizen bleiben, wie sie sind');
    await open(page, '#hoeren/91'); await page.waitForSelector('.verses .meaning'); assert.match(await text(page, '.verses li >> nth=0'), /Waş-şamsi wa ḍuḥāhā/); assert.match(await text(page, '.verses .meaning >> nth=0'), /Güneş/);
    for (const [hash, wrongAt] of [['#lektion/112/1-4', [2]], ['#lernen/luecken/91/1-5', [0]], ['#lernen/bauen/91/1-5', [0]], ['#lernen/paare/112/1-4', []], ['#lernen/bedeutung/91/1-5', [0]], ['#lernen/luecken/buch/91/1-3', []], ['#lernen/ganze/112/1-4', [0]]]) { await open(page, hash); await solve(page, {wrongAt}); assert.ok(await page.locator('.result').isVisible(), hash); }
    for (const id of ['b1', 'b4', 'b12', 'b13', 's112', 'm1', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9']) { await open(page, '#schrift/' + id); await solveLetters(page, {wrongAt: [6]}); assert.ok(await page.locator('.result').isVisible(), id); } await open(page, '#schrift/alphabet'); await page.click('.letter >> nth=4'); assert.match(await text(page, '.letterInfo'), /c Cim: “cam”/); await page.click('[aria-label="Ayrıntılı bak"]'); assert.match(await text(page, 'dialog'), /Cim/); await page.keyboard.press('Escape');
    const rest = await page.evaluate(async () => [...(await app()).untranslated].filter(x => /\b(der|die|das|und|oder|nicht|ist|ein|eine|dein|deine|du|mit|von|für|auf|Vers|Verse|Sure|Suren|Lektion|Lektionen|Tag|Tage|Uhr|Seite|Weiter|Zurück|heute|gelernt|geübt)\b/.test(x))); assert.deepEqual(rest, []);
    await open(page, '#mehr'); await Promise.all([page.waitForNavigation(), page.locator('select', {hasText: 'Türkçe'}).selectOption('de')]); await page.waitForSelector('.about'); assert.equal(await text(page, '#heading'), 'Einstellungen'); assert.equal(await page.evaluate(async () => (await app()).suras[90].name), 'Asch-Schams');
  },
  // Eigene Aufnahme mit nachgestelltem Mikrofon
  async mikrofon({page, url, context}) {
    await context.grantPermissions(['microphone']); await page.goto(url); await skipSetup(page); await page.waitForTimeout(80); await open(page, '#lernen/aufsagen/114/1-5'); await page.click('text=Aufnehmen'); await page.waitForSelector('text=Aufnahme läuft'); await page.waitForTimeout(500); await page.click('text=Aufdecken'); await page.waitForSelector('audio'); assert.match(await page.getAttribute('audio', 'src'), /^blob:/); assert.ok(await page.evaluate(() => new Promise(r => { const a = document.querySelector('audio'); a.onloadedmetadata = () => r(true); a.onerror = () => r(false); a.load(); }))); await page.click('text=Sicher'); await page.waitForTimeout(60); assert.equal(await page.locator('audio').count(), 0);
  },
};

const wanted = process.argv[2] ? process.argv[2].split(',') : Object.keys(parts);
const site = await serve(root);
const browser = await chromium.launch({args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required']});
const results = await Promise.allSettled(wanted.map(async name => {
  const started = Date.now();
  if (['update', 'abgleich'].includes(name)) { const note = await parts[name]({browser, url: site.url}); return [name, note, started]; }
  const context = await browser.newContext({...(name === 'tastatur' ? desktop : phone), serviceWorkers: 'block', acceptDownloads: true});
  await context.addInitScript(inPage);
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(m.text())) errors.push(m.text()); });
  try {
    const note = await parts[name]({page, url: site.url, context, browser});
    assert.deepEqual(errors, []);
    return [name, note, started];
  } catch (error) {
    await page.screenshot({path: path.join(temp, name + '.png')}).catch(() => {});
    error.message = name + ' (' + await page.evaluate(() => location.hash).catch(() => '') + ', Bild: ' + path.join(temp, name + '.png') + '): ' + error.message + (errors.length ? '\nFehler der Seite: ' + errors.join(' | ').slice(0, 600) : '');
    throw error;
  }
}));
for (const [i, r] of results.entries()) console.log(r.status === 'fulfilled' ? '✓ ' + r.value[0] + (r.value[1] ? ': ' + r.value[1] : '') : '✗ ' + wanted[i] + '\n' + String(r.reason.stack).split('\n').slice(0, 9).join('\n'));
await browser.close();
site.close();
process.exit(results.every(r => r.status === 'fulfilled') ? 0 : 1);
