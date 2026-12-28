// BÜHNE: Der Vollbild-Rahmen für alle Übungen. Zeigt Aufgaben, Rückmeldungen und hört auf die Tastatur.
import {drawing, element, make, shuffle} from './werkzeug.js';

let timer;
let hurry = null; // Damit kann die Eingabetaste das Lob abkürzen.
export const stageOpen = () => Boolean(element('stageBody'));

// Der Rahmen einer Übung: oben Schließen und Fortschritt, darunter Platz für die Aufgabe. extra = ein weiterer Knopf oben
export const stageFrame = (close, extra) => make('section', {id: 'stage'},
  make('div', {class: 'stageBar'},
    make('button', {class: 'round', 'aria-label': 'Übung beenden', onclick: close}, drawing('zu')),
    make('progress', {id: 'done', value: 0, max: 1, 'aria-label': 'Fortschritt'}), make('span', {id: 'count'}), extra),
  make('p', {class: 'note place', id: 'place'}),
  make('h1', {id: 'stageTask'}),
  make('div', {id: 'stageBody'}));

// Zeigt einen neuen Schritt: oben die Aufgabe, darunter der Inhalt. Der Vorlese-Fokus springt auf die Aufgabe.
export function showStep(task, ...nodes) {
  clearStage();
  document.body.classList.remove('bookOpen'); // setzt nur buch.js
  element('stageTask').textContent = task;
  element('stageTask').hidden = !task;
  element('stageBody').replaceChildren(...nodes);
  const heading = task ? element('stageTask') : element('stageBody').querySelector('h2');
  if (heading) { heading.tabIndex = -1; heading.focus({preventScroll: true}); }
  window.scrollTo(0, 0);
}
// Meldung am unteren Rand. kind: 'good', 'bad' oder leer. next = Knopf „Weiter“ mit dieser Aktion.
export function tell(text, kind = '', next = null) {
  const sheet = element('sheet');
  sheet.className = kind;
  sheet.hidden = !text;
  element('sheetText').textContent = text;
  element('sheetNext').hidden = !next;
  element('sheetNext').onclick = next;
  document.body.classList.toggle('sheetOpen', Boolean(text));
  if (next) element('sheetNext').focus({preventScroll: true});
}
export function clearStage() {
  clearTimeout(timer);
  hurry = null;
  tell('');
}
// Lob kurz zeigen, dann geht es von selbst weiter. Mit der Eingabetaste auch sofort.
let chain = 0; // richtige Antworten hintereinander
export const setChain = n => { chain = n; };
export function praise() {
  if (chain && chain % 5 === 0) return chain + ' in Folge richtig!';
  return shuffle(['Richtig!', 'Genau!', 'Stimmt!', 'Sehr gut!'])[0];
}
export function praiseThen(action) {
  tell(praise(), 'good');
  let waiting = true;
  const go = () => { if (!waiting) return; waiting = false; clearTimeout(timer); hurry = null; action(); };
  hurry = go;
  timer = setTimeout(go, 850);
}

// TASTATUR am PC: Buchstaben oder Zahlen wählen eine Antwort, Eingabe geht weiter, Leertaste spielt ab oder deckt auf.
// Die Knöpfe sagen selbst, auf welche Taste sie hören: data-choice="a" oder data-key="enter".
export function handleKey(event) {
  if (!stageOpen() || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (!event.target.closest || event.target.closest('input, select, textarea, dialog')) return;
  const typed = event.key === ' ' ? 'space' : event.key.toLowerCase();
  const key = /^[1-9]$/.test(typed) ? choiceKeys[typed - 1] : typed; // 1 bedeutet dasselbe wie A
  const onButton = event.target.closest('button, a');
  if ((key === 'enter' || key === 'space') && onButton) return; // Der Browser drückt den Knopf schon selbst.
  if (key === 'enter' && hurry) { event.preventDefault(); return hurry(); }
  const stage = element('stage');
  const usable = [...stage.querySelectorAll('[data-choice]')].filter(b => !b.disabled);
  const button = key === 'enter' && !element('sheet').hidden && !element('sheetNext').hidden ? element('sheetNext')
    : stage.querySelector('[data-key="' + (/^[a-z]+$/.test(key) ? key : '-') + '"]:not(:disabled)') || usable.find(b => b.dataset.choice === key);
  if (button) { event.preventDefault(); button.click(); }
}
export const choiceKeys = 'abcdefghijklmnopqrstuvwxyz';
export const star = (kind = '') => make('span', {class: 'star ' + kind, 'aria-hidden': 'true'});
