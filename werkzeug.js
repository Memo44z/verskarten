// WERKZEUG: Kleine Helfer, die alle anderen Dateien benutzen.
'use strict';

const element = id => document.getElementById(id);
const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);

// Baut ein HTML-Element: make('button', {class: 'card', onclick: …}, 'Text')
function make(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (key === 'class') node.className = value;
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}
// Symbole: Jedes ist eine kleine Zeichnung aus Linien.
const shapes = {
  lernen: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v5c3 2 7 2 10 0v-5M21 9v5"/>',
  stand: '<path d="M5 21V4M5 5h12l-2.5 4L17 13H5"/>',
  statistik: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  notizen: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h5"/>',
  hoeren: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  reihenfolge: '<path d="M4 6h10M4 12h10M4 18h10M19 5v14m-3-3 3 3 3-3"/>',
  paare: '<rect x="3" y="5" width="7" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/><path d="M10 12h4"/>',
  naechster: '<path d="M4 7h7M4 12h5M4 17h7M13 12h8m-3-3 3 3-3 3"/>',
  luecken: '<path d="M3 8h18M3 16h4M17 16h4"/><rect x="9" y="13" width="6" height="6" rx="1.5" stroke-dasharray="2 2"/>',
  bauen: '<rect x="3" y="4" width="8" height="5" rx="1.5"/><rect x="14" y="4" width="7" height="5" rx="1.5"/><rect x="3" y="12" width="5" height="5" rx="1.5"/><rect x="11" y="12" width="10" height="5" rx="1.5"/><path d="M3 21h18"/>',
  aufsagen: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  ganze: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zm0 0v13"/>',
};
function icon(name, color = 'c1') {
  const mark = make('span', {class: 'icon ' + color, 'aria-hidden': 'true'});
  mark.innerHTML = '<svg viewBox="0 0 24 24">' + shapes[name] + '</svg>';
  return mark;
}
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
// Für Vergleiche: "An-Nās" wird zu "annas", ohne Sonderzeichen und Großbuchstaben.
function plain(text) {
  return text.normalize('NFD').toLowerCase().replace(/sch/g, 'sh').replace(/[^a-z0-9]/g, '');
}
// Lange Verse kürzen: Anfang oder Ende mit höchstens so vielen Wörtern.
function startOf(text, most) {
  const words = text.split(' ');
  return words.length > most ? words.slice(0, most).join(' ') + ' …' : text;
}
function endOf(text, most) {
  const words = text.split(' ');
  return words.length > most ? '… ' + words.slice(-most).join(' ') : text;
}
// 100 % gibt es nur, wenn wirklich alles geschafft ist.
function percent(share) {
  if (share > 0 && share < 0.01) return '<1 %';
  return (share < 1 ? Math.min(99, Math.round(share * 100)) : 100) + ' %';
}
function whenText(due) {
  const days = due - dayNumber();
  return days <= 0 ? 'heute' : days === 1 ? 'morgen' : 'in ' + days + ' Tagen';
}
