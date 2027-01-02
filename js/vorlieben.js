// VORLIEBEN: Aussehen und Anzeige auf diesem Gerät. Sie werden nicht mit anderen Geräten abgeglichen,
// denn auf dem Handy magst du vielleicht andere Farben als am PC.
import {language, languages} from './sprache.js';
import {readStore, writeStore} from './werkzeug.js';

const key = 'verskarten.einstellungen';
export const choices = {
  language: Object.keys(languages),
  theme: ['auto', 'hell', 'sand', 'nacht'],
  size: ['1', '1.15', '1.3'],
  script: ['umschrift', 'arabisch'], // Schrift in den Übungen
  arabic: ['an', 'aus'],             // arabischer Text beim Kennenlernen und Anhören
  meaning: ['an', 'aus'],            // Bedeutung auf Deutsch
  hijri: ['0', '-1', '1', 'aus'],    // islamisches Datum: um wie viele Tage verschoben?
  quote: ['an', 'aus'],              // Vers oder Hadith auf der Startseite
  gaps: ['einfach', 'buch'],         // Lückentext: einfach oder realistisch als Buchseite
  order: ['karten', 'nummer'],       // Reihenfolge: Karten sortieren oder nach der Versnummer fragen
  juz: ['nummer', 'rang'],           // Liste der Juz: nach der Nummer oder von leicht bis schwer
  reading: ['an', 'aus'],            // Umschrift neben der Buchseite
  voice: ['aus', 'an'],              // Verse in Lektionen von selbst vorlesen
};
export const prefs = {language, theme: 'auto', size: '1', script: 'umschrift', arabic: 'an', meaning: 'an', quote: 'an', gaps: 'einfach', order: 'karten', juz: 'nummer', reading: 'an', voice: 'aus', hijri: '0', method: 'reihenfolge', hints: []};

export function loadPrefs() {
  const saved = readStore(key);
  for (const [name, values] of Object.entries(choices)) if (values.includes(String(saved[name]))) prefs[name] = String(saved[name]);
  if (typeof saved.method === 'string') prefs.method = saved.method;
  if (Array.isArray(saved.hints)) prefs.hints = saved.hints.filter(x => typeof x === 'string');
  applyPrefs();
}
export function setPref(name, value) {
  prefs[name] = value;
  writeStore(key, prefs);
  applyPrefs();
}
function applyPrefs() {
  const root = document.documentElement;
  root.dataset.theme = prefs.theme;
  root.style.setProperty('--size', prefs.size);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bar').trim();
}
// Hinweise, die du weggetippt hast, kommen nicht wieder.
export const isHidden = hint => prefs.hints.includes(hint);
export const hideHint = hint => setPref('hints', [...new Set([...prefs.hints, hint])]);
