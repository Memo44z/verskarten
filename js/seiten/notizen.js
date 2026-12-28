// NOTIZEN: Eigene Merkhilfen, auf Wunsch zu einer Sure und einem Vers.
import {suras} from '../lernen.js';
import {report} from '../plan.js';
import {saveState, savingWorks, state} from '../speicher.js';
import {locale, t} from '../sprache.js';
import {count, drawing, make, plain} from '../werkzeug.js';

// Alle Notizen als Liste, neueste zuerst. Gelöschte sind nur noch als Vermerk gespeichert, damit sie auch
// auf deinem anderen Gerät verschwinden.
export const noteList = () => Object.entries(state.notes).filter(([, n]) => !n.gone).map(([id, n]) => ({id, ...n})).sort((a, b) => b.time - a.time);
const placeOf = n => n.sura ? suras[n.sura - 1].name + (n.verse ? ' · Vers ' + n.verse : '') : 'Allgemein';

// Adressen: #notizen, #notizen/sure-114 (nur diese Sure), #notizen/neu, #notizen/neu-114-5, #notizen/<id>
export function notesPage(way, go, back) {
  const [, filter] = way.note.match(/^sure-(\d+)$/) || [];
  if (way.note && !filter) return notePage(way.note, go, back);
  const s = suras[filter - 1];
  const all = noteList().filter(n => !s || n.sura === s.number);
  const list = make('div', {class: 'list wideList'});
  const empty = make('p', {class: 'panel'});
  const show = query => {
    const found = all.filter(n => !query || plain(n.text + t(placeOf(n))).includes(query));
    list.replaceChildren(...found.map(n => make('a', {class: 'noteCard', href: '#notizen/' + n.id},
      make('b', {}, placeOf(n)), make('span', {translate: false}, n.text), make('small', {}, new Date(n.time).toLocaleDateString(locale, {day: 'numeric', month: 'long', year: 'numeric'})))));
    empty.hidden = found.length > 0;
    empty.textContent = all.length ? 'Keine Notiz gefunden.' : 'Noch keine Notiz. Schreib dir zum Beispiel auf, womit du zwei ähnliche Verse auseinanderhältst.';
  };
  show('');
  return {title: s ? 'Notizen: ' + s.name : 'Notizen', sub: all.length ? count(all.length, 'Merkhilfe', 'Merkhilfen') : 'Deine Merkhilfen', nodes: [
    make('a', {class: 'action wide', href: '#notizen/neu' + (s ? '-' + s.number : '')}, drawing('neu'), 'Neue Notiz'),
    all.length > 4 && make('input', {type: 'search', 'aria-label': 'Notizen durchsuchen', placeholder: 'Notizen durchsuchen', oninput: event => show(plain(event.target.value))}),
    list, empty].filter(Boolean)};
}

// Eine Notiz schreiben. Gespeichert wird bei jedem Buchstaben, darum gibt es keinen Speichern-Knopf.
function notePage(name, go, back) {
  const [, number, verse] = name.match(/^neu(?:-(\d+))?(?:-(\d+))?$/) || [];
  const fresh = /^neu(-|$)/.test(name);
  const s = suras[number - 1];
  const id = fresh ? 'n' + Date.now().toString(36) : name;
  const note = fresh ? {text: '', sura: s ? s.number : 0, verse: s && s.verses[verse - 1] ? Number(verse) : 0, time: 0} : state.notes[id];
  if (!note || note.gone) return {title: 'Notizen', nodes: [], ready: () => go('#notizen', true)};
  let counted = !fresh;
  const text = make('textarea', {rows: 9, value: note.text, 'aria-label': 'Notiz', placeholder: 'Zum Beispiel: Vers 3 und 5 sind gleich, dazwischen steht „ʿabattum“.', oninput: () => change()});
  const status = make('p', {class: 'note', role: 'status'});
  const remove = make('button', {class: 'action secondary', hidden: fresh, onclick: () => {
    if (!confirm(t('Diese Notiz löschen?'))) return;
    state.notes[id] = {gone: true, time: Date.now()};
    saveState();
    back();
  }}, 'Notiz löschen');
  const change = () => {
    note.text = text.value;
    note.time = Date.now();
    const written = Boolean(note.text.trim());
    if (written) state.notes[id] = {...note};
    else if (state.notes[id]) state.notes[id] = {gone: true, time: note.time}; // Eine leere Notiz braucht niemand.
    if (written && !counted) { counted = true; report('merkhilfe'); }
    saveState();
    status.textContent = savingWorks() ? 'Gespeichert' : 'Dein Browser konnte die Notiz nicht speichern.';
    remove.hidden = !written;
  };
  const quote = make('p', {class: 'verse quote', lang: 'ar-Latn'});
  const verseSelect = make('select', {onchange: event => { note.verse = Number(event.target.value); showVerses(); change(); }});
  const verseBox = make('label', {}, 'Vers', verseSelect);
  const showVerses = () => {
    const chosen = suras[note.sura - 1];
    verseBox.hidden = !chosen;
    verseSelect.replaceChildren(new Option('ganze Sure', 0), ...(chosen ? chosen.verses.map((_, i) => new Option('Vers ' + (i + 1), i + 1)) : []));
    verseSelect.value = note.verse;
    quote.textContent = chosen && note.verse ? chosen.verses[note.verse - 1] : '';
  };
  const suraSelect = make('select', {onchange: event => { note.sura = Number(event.target.value); note.verse = 0; showVerses(); change(); }},
    new Option('Allgemein', 0), ...suras.map(x => new Option(x.number + ' · ' + x.name, x.number)));
  suraSelect.value = note.sura;
  showVerses();
  return {title: fresh ? 'Neue Notiz' : 'Notiz', sub: 'Wird beim Schreiben gespeichert', nodes: [
    make('div', {class: 'fields'}, make('label', {}, 'Sure', suraSelect), verseBox), quote, text, status,
    make('div', {class: 'stack'}, make('button', {class: 'action', onclick: back}, 'Fertig'), remove)]};
}
