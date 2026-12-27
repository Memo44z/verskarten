// TEXTE: Arabischer Text und Bedeutung auf Deutsch.
// Sie liegen in texte/001.json bis texte/114.json und werden erst geladen, wenn du sie brauchst.
import {prefs} from './vorlieben.js';
import {startOf} from './werkzeug.js';

const loaded = new Map();
export async function loadTexts(...suras) {
  await Promise.all(suras.filter(s => s && !loaded.has(s.number)).map(async s => {
    try {
      const response = await fetch('texte/' + String(s.number).padStart(3, '0') + '.json');
      if (!response.ok) return;
      const {ar, de} = await response.json();
      if (ar.length !== s.verses.length) return;
      // Pausenzeichen stehen im Text als eigenes „Wort“. Für die Übungen gehören sie zum Wort davor.
      const joined = ar.map(text => text.replace(/ (?=[\u06D6-\u06ED]+(?: |$))/g, '\u00A0').replace(/^([\u06DE]) /, '$1\u00A0'));
      loaded.set(s.number, {ar: joined, de});
    } catch {} // Ohne Internet und ohne Kopie zeigen wir einfach nur die Umschrift.
  }));
}
export const arabicOf = (s, verse) => { const texts = loaded.get(s.number); return texts ? texts.ar[verse - 1] : ''; };
export const meaningOf = (s, verse) => { const texts = loaded.get(s.number); return texts && texts.de ? texts.de[verse - 1] : ''; };

// Der Text für die Übungen: Umschrift oder arabische Schrift, je nach Einstellung
export const inArabic = s => prefs.script === 'arabisch' && loaded.has(s.number);
export const verseText = (s, verse) => inArabic(s) ? arabicOf(s, verse) : s.verses[verse - 1];
export const verseLang = s => inArabic(s) ? {lang: 'ar', dir: 'rtl'} : {lang: 'ar-Latn', dir: 'ltr'};
export const verseStart = (s, verse, most = 5) => startOf(s.verses[verse - 1], most);
