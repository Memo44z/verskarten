// LEISTE: Der Player am unteren Rand mit Schieber, Vor, Zurück, Pause und Stopp.
// Er bleibt stehen, wenn du die Seite wechselst. In den Übungen ist er weg, damit nichts ablenkt.
import {audio, describe, playing, progress, seek, skip, stop, toggle, watchAlways} from './anhoeren.js';
import {toast} from './fenster.js';
import {listenPath} from './wege.js';
import {clockText, drawing, element, make} from './werkzeug.js';

let offer = null; // Was der große Knopf startet, wenn noch nichts läuft: {name, info, start}
let sliding = false;
const parts = {};

// Die Seite „Anhören“ sagt hier, was sie zu bieten hat. Ohne Angebot ist die Leiste nur da, solange etwas läuft.
export function offerToPlay(next) {
  offer = next;
  show(playing, '');
}

export function setupBar() {
  const round = (shape, label, onclick) => make('button', {class: 'round', 'aria-label': label, onclick}, drawing(shape));
  parts.back = round('zurueckspulen', 'Vorheriger Vers', () => skip(-1));
  parts.next = round('vor', 'Nächster Vers', () => skip(1));
  parts.end = round('stopp', 'Stopp', () => stop());
  parts.main = make('button', {class: 'mainPlay', onclick: () => toggle(() => offer && offer.start())});
  parts.name = make('a', {class: 'playName'});
  parts.info = make('span', {class: 'playInfo'});
  parts.now = make('span', {});
  parts.length = make('span', {});
  parts.slider = make('input', {type: 'range', min: 0, step: 1, 'aria-label': 'Stelle in der Aufnahme',
    oninput: () => { sliding = true; showTime(); },
    onchange: () => { sliding = false; seek(Number(parts.slider.value)); },
    onpointerup: () => setTimeout(() => { sliding = false; }, 200)}); // falls sich nichts geändert hat
  element('player').append(
    make('div', {class: 'playText'}, parts.name, parts.info),
    make('div', {class: 'playButtons'}, parts.back, parts.main, parts.next, parts.end),
    make('div', {class: 'playTime'}, parts.now, parts.slider, parts.length));
  audio.addEventListener('timeupdate', showTime);
  audio.addEventListener('seeked', showTime);
  // Leertaste am PC: Pause und weiter, solange kein Knopf oder Feld ausgewählt ist
  document.addEventListener('keydown', event => {
    if (event.key !== ' ' || event.repeat || element('player').hidden || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('button, a, input, select, textarea, summary, dialog')) return;
    event.preventDefault();
    parts.main.click();
  });
  watchAlways(show);
}

function show(now, message) {
  // In den Übungen spielen einzelne Verse ohne die Leiste (once).
  const visible = now ? !now.once : Boolean(offer);
  element('player').hidden = !visible;
  document.body.classList.toggle('withPlayer', visible);
  if (message && !visible && !document.body.classList.contains('exercise')) toast(message);
  if (!visible) return;
  const active = now && now.status !== 'paused';
  if (parts.shape !== active) {
    parts.shape = active;
    parts.main.replaceChildren(drawing(active ? 'pause' : 'spielen'));
    parts.main.setAttribute('aria-label', active ? 'Pause' : 'Abspielen');
  }
  parts.back.disabled = parts.next.disabled = parts.slider.disabled = !now || !now.timings;
  parts.end.disabled = !now;
  parts.name.textContent = now ? now.sura.name : offer.name;
  if (now) {
    const verses = now.verses.filter(Boolean); // ohne die Basmala, sie zählt als 0
    parts.name.href = listenPath({sura: now.sura, from: verses[0], to: verses[verses.length - 1]});
  }
  else parts.name.removeAttribute('href');
  parts.info.textContent = message || (now ? describe(now) + (now.status === 'loading' ? '' : ' · ' + now.reciter.name) : offer.info);
  parts.info.classList.toggle('problem', Boolean(message));
  if (message) parts.info.setAttribute('role', 'alert'); else parts.info.removeAttribute('role');
  showTime();
}
function showTime() {
  const where = progress();
  if (where && !sliding) {
    parts.slider.max = Math.ceil(where.length);
    parts.slider.value = where.now;
  }
  if (!where) parts.slider.value = 0;
  const now = Number(parts.slider.value);
  parts.now.textContent = clockText(where ? now : 0);
  parts.length.textContent = where ? clockText(where.length) : '–:––';
  parts.slider.style.setProperty('--part', where ? now / parts.slider.max : 0);
  parts.slider.setAttribute('aria-valuetext', where ? clockText(now) + ' von ' + clockText(where.length) : 'Noch nichts abgespielt');
}
