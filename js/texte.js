// TEXTE: Arabischer Text und Bedeutung auf Deutsch.
// Sie liegen in texte/001.json bis texte/114.json und werden erst geladen, wenn du sie brauchst.
import {language, spell} from './sprache.js';
import {prefs} from './vorlieben.js';
import {loadJson, startOf} from './werkzeug.js';

const loaded = new Map();
export async function loadTexts(...suras) {
  await Promise.all(suras.filter(s => s && !loaded.has(s.number)).map(async s => {
    const file = String(s.number).padStart(3, '0') + '.json';
    const [{ar, de}, other] = await Promise.all([loadJson('texte/' + file), language === 'de' ? {} : loadJson('texte/' + language + '/' + file)]);
    if (!ar || ar.length !== s.verses.length) return; // Ohne Internet und ohne Kopie zeigen wir einfach nur die Umschrift.
    // Pausenzeichen stehen im Text als eigenes „Wort“. Für die Übungen gehören sie zum Wort davor.
    const joined = ar.map(text => text.replace(/ (?=[\u06D6-\u06ED]+(?: |$))/g, '\u00A0').replace(/^([\u06DE]) /, '$1\u00A0'));
    loaded.set(s.number, {ar: joined, meaning: language === 'de' ? de : other[language]});
  }));
}
export const arabicOf = (s, verse) => { const texts = loaded.get(s.number); return texts ? texts.ar[verse - 1] : ''; };
export const meaningOf = (s, verse) => { const texts = loaded.get(s.number); return texts && texts.meaning ? texts.meaning[verse - 1] : ''; };

// UMSCHRIFT WORT FÜR WORT: In der Umschrift wachsen Wörter zusammen, „huwallāhu“ sind auf Arabisch zwei. Darum steht in
// zeiten/umschrift/ für jeden Vers, bei welchem Buchstaben die arabischen Wörter beginnen.
const starts = new Map();
export async function loadStarts(...suras) {
  await Promise.all(suras.filter(s => !starts.has(s.number)).map(async s => {
    const list = await loadJson('zeiten/umschrift/' + String(s.number).padStart(3, '0') + '.json');
    if (Array.isArray(list)) starts.set(s.number, list);
  }));
}
export function startsOf(s, verse) {
  if (!starts.has(s.number)) return [];
  const list = starts.get(s.number)[verse - 1].split(' ').map(Number);
  // Auf Türkisch ist die Umschrift kürzer (ş statt sch), dann rücken die Wortanfänge nach vorn.
  return s.original ? list.map(at => spell(s.original[verse - 1].slice(0, at)).length) : list;
}

// Der Text für die Übungen: Umschrift oder arabische Schrift, je nach Einstellung
export const inArabic = s => prefs.script === 'arabisch' && loaded.has(s.number);
export const verseText = (s, verse) => inArabic(s) ? arabicOf(s, verse) : s.verses[verse - 1];
export const verseLang = s => inArabic(s) ? {lang: 'ar', dir: 'rtl'} : {lang: 'ar-Latn', dir: 'ltr'};
export const verseStart = (s, verse, most = 5) => startOf(s.verses[verse - 1], most);
