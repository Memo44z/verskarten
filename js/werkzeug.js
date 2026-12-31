// WERKZEUG: Kleine Helfer, die alle anderen Dateien benutzen.

import {language, locale} from './sprache.js';

export const element = id => document.getElementById(id);
export const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
export const sum = list => list.reduce((total, n) => total + n, 0);
export const isCount = value => Number.isInteger(value) && value >= 0;

// Baut ein HTML-Element: make('button', {class: 'card', onclick: …}, 'Text')
// Leere Kinder (null, false) werden übersprungen. So kann man schreiben: bedingung && make(…)
export function make(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (value === undefined || value === null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'data') Object.assign(node.dataset, value);
    else if (key in node && key !== 'role') node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
  return node;
}

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// TAGE: Jeder Tag bekommt eine laufende Nummer. So lässt sich leicht rechnen: morgen = heute + 1.
export function dayNumber(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
export const dayName = (day, options) => new Date(day * 86400000).toLocaleDateString(locale, {timeZone: 'UTC', ...options});
export const shortDay = day => dayName(day, {weekday: 'short'}).slice(0, language === 'tr' ? 3 : 2); // Mo, Di … oder Pzt, Sal …
// Islamisches Datum nach dem Kalender Umm al-Qura, den der Browser schon kennt.
// Der Monatsbeginn kann je nach Land abweichen, darum lässt sich das Datum um einen Tag verschieben.
const hijriMonths = language === 'tr' ? ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülahir', 'Cemaziyelevvel', 'Cemaziyelahir', 'Recep', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce']
  : ['Muharram', 'Safar', 'Rabīʿ al-awwal', 'Rabīʿ ath-thānī', 'Dschumādā l-ūlā', 'Dschumādā th-thāniya', 'Radschab', 'Schaʿbān', 'Ramadan', 'Schawwāl', 'Dhū l-Qaʿda', 'Dhū l-Hiddscha'];
export function hijriDate(day, shift = 0) {
  try {
    const format = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC'});
    if (!format.resolvedOptions().calendar.startsWith('islamic')) return ''; // sehr alter Browser: lieber nichts als etwas Falsches
    const part = Object.fromEntries(format.formatToParts(new Date((day + shift) * 86400000)).map(({type, value}) => [type, parseInt(value, 10)]));
    return part.day + (language === 'tr' ? ' ' : '. ') + hijriMonths[part.month - 1] + ' ' + part.year;
  } catch { return ''; }
}
export function whenText(day, today = dayNumber()) {
  const days = day - today;
  return days <= 0 ? 'heute' : days === 1 ? 'morgen' : 'in ' + days + ' Tagen';
}
export function minutesText(seconds) {
  const minutes = Math.round(seconds / 60);
  return minutes < 1 ? 'unter 1 Min.' : minutes < 90 ? minutes + ' Min.' : (minutes / 60).toLocaleString(locale, {maximumFractionDigits: 1}) + ' Std.';
}
// Gemessene Zeit, auf Sekunden genau: „45 Sek.“ oder „3:05 Min.“
export function timeText(seconds) {
  const whole = Math.round(seconds);
  return whole < 60 ? whole + ' Sek.' : Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0') + ' Min.';
}
// Wie auf einem Player: 0:07, 12:30, 1:52:03
export function clockText(seconds) {
  const whole = Math.floor(seconds);
  const [hours, minutes, rest] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, String(whole % 60).padStart(2, '0')];
  return hours ? hours + ':' + String(minutes).padStart(2, '0') + ':' + rest : minutes + ':' + rest;
}
// 100 % gibt es nur, wenn wirklich alles geschafft ist.
export function percent(share) {
  const text = share > 0 && share < 0.01 ? '<1' : String(share < 1 ? Math.min(99, Math.round(share * 100)) : 100);
  return language === 'tr' ? '%' + text : text + ' %';
}

// TEXT
// Für Vergleiche: "An-Nās" wird zu "annas", ohne Sonderzeichen und Großbuchstaben.
// Arabische Buchstaben bleiben stehen, nur ihre kleinen Zeichen fallen weg.
export function plain(text) {
  return text.normalize('NFD').toLowerCase().replace(/ı/g, 'i').replace(/sch/g, 'sh').replace(/[^a-z0-9ء-غف-يٱ]/g, '');
}
// Lange Verse kürzen: Anfang oder Ende mit höchstens so vielen Wörtern.
export function startOf(text, most) {
  const words = text.split(' ');
  return words.length > most ? words.slice(0, most).join(' ') + ' …' : text;
}
export function endOf(text, most) {
  const words = text.split(' ');
  return words.length > most ? '… ' + words.slice(-most).join(' ') : text;
}
export const rangeText = verses => verses.length === 1 ? 'Vers ' + verses[0] : 'Verse ' + verses[0] + '–' + verses[verses.length - 1];

// Holt etwas ins Bild, wenn es zwischen upper und lower nicht ganz zu sehen ist. Es kommt dann ins obere Drittel.
export function bring(node, upper, lower) {
  const {top, bottom} = node.getBoundingClientRect();
  if (top >= upper && bottom <= lower) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({top: top - upper - Math.max(8, (lower - upper - (bottom - top)) / 3), behavior: calm ? 'auto' : 'smooth'});
}
// Holt eine Datei der App, zum Beispiel texte/112.json. Klappt das nicht, kommt ein leeres Objekt zurück.
export async function loadJson(file) {
  try {
    const response = await fetch(file);
    return response.ok ? await response.json() : {};
  } catch { return {}; }
}
// SPEICHER DES BROWSERS: lesen und schreiben, ohne dass ein Fehler die Seite anhält
export function readStore(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' ? value : {};
  } catch { return {}; }
}
export function writeStore(key, value) {
  try { localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)); return true; } catch { return false; }
}

// SYMBOLE: Jedes ist eine kleine Zeichnung aus Linien.
const shapes = {
  heute: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  lernen: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v5c3 2 7 2 10 0v-5M21 9v5"/>',
  stand: '<path d="M5 21V4M5 5h12l-2.5 4L17 13H5"/>',
  statistik: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  notizen: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h5"/>',
  hoeren: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  mehr: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  reihenfolge: '<path d="M4 6h10M4 12h10M4 18h10M19 5v14m-3-3 3 3 3-3"/>',
  paare: '<rect x="3" y="5" width="7" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/><path d="M10 12h4"/>',
  bedeutung: '<path d="M9 17h6M10 20.5h4"/><path d="M9 17c0-2.2-3-3.6-3-7.2a6 6 0 0 1 12 0c0 3.6-3 5-3 7.2"/>',
  naechster: '<path d="M4 7h7M4 12h5M4 17h7M13 12h8m-3-3 3 3-3 3"/>',
  luecken: '<path d="M3 8h18M3 16h4M17 16h4"/><rect x="9" y="13" width="6" height="6" rx="1.5" stroke-dasharray="2 2"/>',
  bauen: '<rect x="3" y="4" width="8" height="5" rx="1.5"/><rect x="14" y="4" width="7" height="5" rx="1.5"/><rect x="3" y="12" width="5" height="5" rx="1.5"/><rect x="11" y="12" width="10" height="5" rx="1.5"/><path d="M3 21h18"/>',
  aufsagen: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  ganze: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zm0 0v13"/>',
  wiederholen: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>',
  neu: '<path d="M12 5v14M5 12h14"/>',
  festigen: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  pruefung: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5M9.8 9.2l1.6 1.6 2.9-3.2"/>',
  schwer: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  schrift: '<path d="M4 10c0 4 3 5.5 8 5.5s8-1.5 8-5.5"/><path d="M12 19.5h.01M9.5 6h.01M14.5 6h.01" stroke-width="3"/>',
  favorit: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  stern: '<path d="M7 7h10v10H7z"/><path d="M12 4.9 19.1 12 12 19.1 4.9 12z"/>',
  hadith: '<path d="M7 4h11v13a3 3 0 0 1-3 3H6.5A2.5 2.5 0 0 0 9 17.500V6a2 2 0 0 0-4 0v2h4M12 8.500h3M12 12.500h3"/>',
  dua: '<path d="M11 20.500v-6L7 8.800a1.500 1.500 0 0 0-2.700 1.200L5.800 15 8.500 20.500M13 20.500v-6l4-5.700a1.500 1.500 0 0 1 2.700 1.200L18.200 15l-2.700 5.500M12 3v3M7.500 4l1 2M16.500 4l-1 2"/>',
  merken: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/>',
  menschen: '<circle cx="9" cy="8" r="3"/><path d="M3.500 19a5.500 5.500 0 0 1 11 0M16 5.300a3 3 0 0 1 0 5.400M17.500 14.200a5.500 5.500 0 0 1 3 4.800"/>',
  herz: '<path d="M12 20S4 15 4 9.500A4.200 4.200 0 0 1 12 7.700a4.200 4.200 0 0 1 8 1.800C20 15 12 20 12 20z"/>',
  schild: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  flamme: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z"/>',
  zurueck: '<path d="M15 5l-7 7 7 7"/>',
  zu: '<path d="M6 6l12 12M18 6 6 18"/>',
  weiter: '<path d="M9 5l7 7-7 7"/>',
  haken: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  spielen: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  stopp: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  vor: '<path d="M6 5v14l9-7zM18 5v14"/>',
  zurueckspulen: '<path d="M18 5v14l-9-7zM6 5v14"/>',
  ton: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  stumm: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
  mikrofon: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
  uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  geraet: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  wolke: '<path d="M7 18a4 4 0 0 1-.5-7.97 6 6 0 0 1 11.3 1.2A3.5 3.5 0 0 1 17.5 18z"/>',
};
export function drawing(name) {
  const box = make('span', {class: 'drawing', 'aria-hidden': 'true'});
  box.innerHTML = '<svg viewBox="0 0 24 24">' + shapes[name] + '</svg>';
  return box;
}
export function icon(name, color = 'c1') {
  const mark = drawing(name);
  mark.className = 'icon ' + color;
  return mark;
}
