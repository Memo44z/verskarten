// FENSTER: Kleine Fenster über der Seite (auf dem Handy von unten) und kurze Meldungen.
import {drawing, element, make} from './werkzeug.js';

export function openWindow(heading, ...nodes) {
  const box = element('window');
  const close = make('button', {class: 'round', 'aria-label': 'Schließen', onclick: closeWindow}, drawing('zu'));
  box.replaceChildren(make('div', {class: 'windowHead'}, make('h2', {}, heading), close), ...nodes);
  box.onclick = event => { if (event.target === box) closeWindow(); }; // Ein Tipp daneben schließt das Fenster.
  if (!box.open) box.showModal();
}
export function closeWindow() { if (element('window').open) element('window').close(); }

let timer;
export function toast(text, label = '', action = null) {
  const box = element('toast');
  box.replaceChildren(make('span', {}, text), ...(action ? [make('button', {onclick: () => { box.hidden = true; action(); }}, label)] : []));
  box.hidden = false;
  clearTimeout(timer);
  if (!action) timer = setTimeout(() => { box.hidden = true; }, 3500);
}
