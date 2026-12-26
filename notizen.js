// NOTIZEN: Eigene Merkhilfen, auf Wunsch zu einer Sure und einem Vers.
'use strict';

const notesKey = 'verskarten.notizen.v1';
const notes = loadNotes(); // [{id, text, sura, verse, time}], neueste zuerst
function loadNotes() {
  const saved = readStore(notesKey).list;
  return (Array.isArray(saved) ? saved : [])
    .filter(n => n && typeof n.text === 'string' && typeof n.id === 'string' && Number.isFinite(n.time))
    .map(n => {
      const s = suras[n.sura - 1];
      return {id: n.id, text: n.text, time: n.time, sura: s ? n.sura : 0, verse: s && s.verses[n.verse - 1] ? n.verse : 0};
    });
}
function saveNotes() {
  notes.sort((a, b) => b.time - a.time);
  element('noteState').textContent = writeStore(notesKey, {list: notes}) ? 'Gespeichert' : 'Dein Browser konnte die Notiz nicht speichern.';
}
const placeOf = note => note.sura ? suras[note.sura - 1].name + (note.verse ? ' · Vers ' + note.verse : '') : 'Allgemein';

// Adressen: #notizen, #notizen/sure-114 (nur diese Sure), #notizen/neu, #notizen/neu-114-5, #notizen/<id>
function showNotes(way) {
  const [, filter] = way.note.match(/^sure-(\d+)$/) || [];
  if (way.note && !filter) return showNote(way.note);
  const s = suras[filter - 1];
  const shown = () => {
    const query = plain(element('noteSearch').value);
    const list = notes.filter(n => (!s || n.sura === s.number) && plain(n.text + placeOf(n)).includes(query));
    element('noteList').replaceChildren(...list.map(n => make('a', {class: 'note-card', href: '#notizen/' + n.id},
      make('b', {}, placeOf(n)), make('span', {}, n.text), make('small', {}, new Date(n.time).toLocaleDateString('de-DE', {day: 'numeric', month: 'long', year: 'numeric'})))));
    element('noNotes').hidden = list.length > 0;
    element('noNotes').textContent = notes.length && query ? 'Keine Notiz gefunden.' : 'Noch keine Notiz. Schreib dir zum Beispiel auf, womit du zwei ähnliche Verse auseinanderhältst.';
  };
  element('noteSearch').value = '';
  element('noteSearch').hidden = notes.length < 5;
  element('noteSearch').oninput = shown;
  element('newNote').href = '#notizen/neu' + (s ? '-' + s.number : '');
  shown();
  return ['view-notes', s ? 'Notizen: ' + s.name : 'Notizen', 'Deine Merkhilfen'];
}

// Eine Notiz schreiben. Gespeichert wird bei jedem Buchstaben, darum gibt es keinen Speichern-Knopf.
function showNote(name) {
  const [, number, verse] = name.match(/^neu(?:-(\d+))?(?:-(\d+))?$/) || [];
  const fresh = name.startsWith('neu');
  const s = suras[number - 1];
  const note = fresh ? {id: 'n' + Date.now().toString(36), text: '', time: 0, sura: s ? s.number : 0, verse: s && s.verses[verse - 1] ? Number(verse) : 0}
    : notes.find(n => n.id === name);
  if (!note) { queueMicrotask(() => location.replace('#notizen')); return ['view-notes', 'Notizen']; }
  const change = () => {
    note.text = element('noteText').value;
    note.time = Date.now();
    const at = notes.indexOf(note);
    if (note.text.trim() && at < 0) notes.push(note);
    if (!note.text.trim() && at >= 0) notes.splice(at, 1); // Eine leere Notiz braucht niemand.
    saveNotes();
    element('noteDelete').hidden = !notes.includes(note);
  };
  const verses = () => {
    const chosen = suras[note.sura - 1];
    element('noteVerseBox').hidden = !chosen;
    element('noteVerse').replaceChildren(new Option('ganze Sure', 0), ...(chosen ? chosen.verses.map((_, i) => new Option('Vers ' + (i + 1), i + 1)) : []));
    element('noteVerse').value = note.verse;
    element('noteQuote').textContent = chosen && note.verse ? chosen.verses[note.verse - 1] : '';
  };
  element('noteState').textContent = '';
  element('noteText').value = note.text;
  element('noteText').oninput = change;
  element('noteSura').value = note.sura;
  element('noteSura').onchange = event => { note.sura = Number(event.target.value); note.verse = 0; verses(); change(); };
  element('noteVerse').onchange = event => { note.verse = Number(event.target.value); verses(); change(); };
  element('noteDelete').hidden = fresh;
  element('noteDelete').onclick = () => {
    if (!confirm('Diese Notiz löschen?')) return;
    notes.splice(notes.indexOf(note), 1);
    saveNotes();
    goBack();
  };
  element('noteDone').onclick = goBack;
  verses();
  return ['view-note', fresh ? 'Neue Notiz' : 'Notiz', 'Wird beim Schreiben gespeichert'];
}
for (const s of suras) element('noteSura').append(new Option(s.number + ' · ' + s.name, s.number));
