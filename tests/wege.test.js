// TESTS: Prüfen die Adressen der Seiten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {isExercise, lessonPath, listenPath, methodPath, pageAbove, readAddress, translateOld} from '../js/wege.js';
import {juzParts, sectionsOf, suras} from '../js/lernen.js';
import {methods} from '../js/aufgaben.js';

test('Adressen: gültige Wege', () => {
  assert.equal(readAddress('#').page, 'heute');
  assert.equal(readAddress('').page, 'heute');
  assert.equal(readAddress('#lernen/methoden').tab, 'methoden');
  assert.equal(readAddress('#lernen/kurs/amma').course.id, 'amma');
  const way = readAddress('#lernen/luecken/juz-2/2/142-145');
  assert.deepEqual([way.method.id, way.juz, way.sura.number, way.part.from, way.section.from, way.section.to], ['luecken', 2, 2, 142, 142, 145]);
  assert.ok(isExercise(way));
  assert.ok(isExercise(readAddress('#wiederholen')));
  assert.ok(isExercise(readAddress('#pruefung')));
  assert.ok(!isExercise(readAddress('#hoeren/114/1-5')));
  assert.deepEqual([readAddress('#lernen/paare/114/1').section.to, readAddress('#lernen/paare/114/2').section.from], [5, 6], 'alte Abschnittsnummern');
});
test('Adressen: ungültige Wege werden erkannt', () => {
  for (const hash of ['#x', '#lernen/x', '#lernen/kurs', '#lernen/kurs/x', '#lernen/paare/115', '#lernen/paare/114/7-8', '#lernen/paare/114/3-1', '#lernen/paare/114/9', '#lernen/paare/114/1-5/2', '#lernen/paare/juz-31',
    '#lernen/paare/juz-2/114', '#hoeren/0', '#stand/3', '#lektion', '#lektion/114', '#lektion/114/a', '#wiederholen/1', '#lernen/methoden/x']) assert.equal(readAddress(hash), null, hash);
});
test('Adressen: jeder gebaute Weg lässt sich lesen und führt zurück', () => {
  for (const s of suras) for (const part of sectionsOf(s)) {
    for (const path of [lessonPath(part), listenPath(part), ...methods.map(m => methodPath(m.id, part))]) {
      const way = readAddress(path);
      assert.deepEqual([way.section.from, way.section.to], [part.from, part.to]);
      assert.ok(readAddress(pageAbove(path)), pageAbove(path));
    }
  }
  assert.equal(pageAbove('#lernen/paare'), '#lernen/methoden');
  assert.equal(pageAbove('#lernen/methoden'), '#lernen');
  assert.equal(pageAbove('#lernen/paare/juz-30'), '#lernen/paare/juz');
  assert.equal(pageAbove('#lernen/paare/juz-30/78/1-5'), '#lernen/paare/juz-30/78');
  assert.equal(pageAbove('#stand'), '#');
  assert.equal(juzParts(30).length, 37);
});
test('Adressen: alte Lesezeichen funktionieren weiter', () => {
  for (const [old, now] of [['#sure-89', '#lernen/reihenfolge/89'], ['#juz-30', '#lernen/reihenfolge/juz-30'], ['#juz-30-sure-89', '#lernen/reihenfolge/juz-30/89'], ['#suren', '#lernen'], ['#juz', '#lernen/reihenfolge/juz']]) {
    assert.equal(translateOld(old), now);
    assert.ok(readAddress(now));
  }
  assert.equal(translateOld('#foo'), '');
});
test('Adressen: Lückentext im Buch', () => {
  const list = readAddress('#lernen/luecken/buch');
  assert.ok(list.book && !isExercise(list));
  assert.equal(pageAbove('#lernen/luecken/buch'), '#lernen/methoden');
  const juz = readAddress('#lernen/luecken/buch/juz-30/112');
  assert.deepEqual([juz.book, juz.juz, juz.sura.number, juz.suraPath], [true, 30, 112, '#lernen/luecken/buch/juz-30/112']);
  assert.ok(isExercise(readAddress('#lernen/luecken/buch/112/1-4')));
  const leaf = readAddress('#lernen/luecken/buch/seite-604');
  assert.ok(leaf.leaf === 604 && isExercise(leaf));
  assert.equal(pageAbove('#lernen/luecken/buch/seite-604'), '#lernen/luecken/buch');
  for (const hash of ['#lernen/luecken/buch/seite-0', '#lernen/luecken/buch/seite-605', '#lernen/luecken/buch/seite-6/1', '#lernen/paare/buch']) assert.equal(readAddress(hash), null, hash);
});
