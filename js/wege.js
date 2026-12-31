// WEGE: Jede Seite hat eine Adresse. Alles nach dem # ist ein Weg, Stück für Stück durch / getrennt.
//
//    (leer)                        Heute mit Tagesplan
//    #lernen                       dein Kurs           #lernen/methoden   alle Methoden
//    #lernen/kurs/amma             ein bestimmter Kurs
//    #lernen/luecken               Methode: alle Suren (…/juz = alle Juz, …/juz-30 = ein Juz)
//    #lernen/luecken/114           Methode und Sure: alle Abschnitte
//    #lernen/luecken/114/1-5       Übung mit den Versen 1 bis 5
//    #lernen/reihenfolge/nummer    „Welches ist Vers 5?“, dahinter alles wie oben
//    #lernen/luecken/buch          Lückentext als Buchseite, dahinter alles wie oben oder seite-604 für eine ganze Seite
//    #lektion/114/1-5              Lektion             #wiederholen, #schwer, #pruefung   gemischte Runden
//    #besondere, #besondere/kursi   Verse mit besonderen Hadithen
//    #namen, #namen/1, #namen/wiederholen   Allahs 99 Namen: Übersicht, Lektion, fällige Namen
//    #hadithe, #hadithe/gebet, #hadithe/4560, #hadithe/gemerkt   Hadithe: Übersicht, Thema, ein Hadith, gemerkte
//    #duas, #duas/alltag, #duas/reise, #duas/gemerkt   Duas: Übersicht, Thema, eine Dua, gemerkte
//    #schrift, #schrift/alphabet, #schrift/b1, #schrift/wiederholen   Arabisch lesen: Übersicht, alle Buchstaben zum Antippen, Lektion, fällige Buchstaben
//    #hoeren, #hoeren/114/1-5, #stand, #statistik, #notizen, #mehr, #einrichten
//
// Eine Seite höher heißt meistens: das letzte Stück weglassen. So funktioniert auch die Zurück-Geste.
import {treasures} from '../daten/besondere.js';
import {duas, duaTopics} from '../daten/duas.js';
import {hadiths, topics} from '../daten/hadithe.js';
import {lessons} from '../daten/schrift.js';
import {nameLessons} from './namen.js';
import {methodById} from './aufgaben.js';
import {courseById, juzParts, juzStarts, pageCount, sectionsOf, suras, wholeSura} from './lernen.js';

const mixedRounds = ['wiederholen', 'schwer', 'pruefung'];
const plainPages = ['heute', 'stand', 'statistik', 'mehr', 'einrichten', ...mixedRounds];

// Aus '1-5' werden die Verse 1 bis 5. Eine einzelne Zahl stammt aus älteren Versionen und meint den Abschnitt.
function readSection(s, text) {
  const [, from, to] = /^(\d+)(?:-(\d+))?$/.exec(text || '') || [];
  if (!from) return null;
  if (!to) return sectionsOf(s)[from - 1] || null;
  const section = {sura: s, from: Number(from), to: Number(to)};
  return section.from >= 1 && section.from <= section.to && section.to <= s.verses.length ? section : null;
}
export function readAddress(hash) {
  const parts = hash.replace('#', '').split('/').filter(Boolean);
  const page = parts.shift() || 'heute';
  const way = {page, base: '#' + page};
  if (plainPages.includes(page)) return parts.length ? null : way;
  if (page === 'notizen') return {...way, note: parts.join('/')};
  if (page === 'schrift') {
    if (!parts.length) return way;
    if (parts[0] === 'alphabet') return parts.length === 1 ? {...way, alphabet: true} : null;
    way.lesson = parts[0] === 'wiederholen' ? 'wiederholen' : lessons.find(l => l.id === parts[0]);
    return way.lesson && parts.length === 1 ? way : null;
  }
  if (page === 'hadithe') {
    if (!parts.length) return way;
    if (parts[0] === 'gemerkt') way.marked = true;
    way.topic = topics.find(t => t.id === parts[0]);
    way.hadith = hadiths.find(h => String(h.id) === parts[0]);
    return (way.marked || way.topic || way.hadith) && parts.length === 1 ? way : null;
  }
  if (page === 'duas') {
    if (!parts.length) return way;
    if (parts[0] === 'gemerkt') way.marked = true;
    way.topic = duaTopics.find(t => t.id === parts[0]);
    way.dua = duas.find(d => d.id === parts[0]);
    return (way.marked || way.topic || way.dua) && parts.length === 1 ? way : null;
  }
  if (page === 'namen') {
    if (!parts.length) return way;
    way.names = parts[0] === 'wiederholen' ? 'wiederholen' : /^\d+$/.test(parts[0]) && nameLessons[parts[0] - 1];
    return way.names && parts.length === 1 ? way : null;
  }
  if (page === 'besondere') {
    if (!parts.length) return way;
    way.treasure = treasures.find(t => t.id === parts[0]);
    return way.treasure && parts.length === 1 ? way : null;
  }
  if (page === 'lernen') {
    if (!parts.length) return way;
    const next = parts.shift();
    if (next === 'methoden') return parts.length ? null : {...way, tab: 'methoden'};
    if (next === 'kurs') {
      way.course = courseById(parts.shift());
      return way.course && !parts.length ? way : null;
    }
    way.method = methodById(next);
    if (!way.method) return null;
    way.base += '/' + way.method.id;
    if (next === 'reihenfolge' && parts[0] === 'nummer') {
      parts.shift();
      way.numbers = true;
      way.base += '/nummer';
    }
    if (next === 'luecken' && parts[0] === 'buch') {
      parts.shift();
      way.book = true;
      way.base += '/buch';
      const [, leaf] = /^seite-(\d+)$/.exec(parts[0] || '') || [];
      if (leaf) {
        way.leaf = Number(leaf);
        return parts.length === 1 && way.leaf >= 1 && way.leaf <= pageCount ? way : null;
      }
    }
  } else if (page !== 'hoeren' && page !== 'lektion') return null;

  if (page !== 'lektion' && /^juz/.test(parts[0])) {
    const text = parts.shift();
    way.juz = text === 'juz' ? 0 : Number(text.slice(4));
    if (text !== 'juz' && !juzStarts[way.juz - 1]) return null;
    way.juzTab = true;
  }
  if (parts.length) {
    way.sura = suras[parts.shift() - 1];
    if (!way.sura) return null;
    way.part = way.juz ? juzParts(way.juz).find(p => p.sura === way.sura) : wholeSura(way.sura);
    if (!way.part) return null;
    way.suraPath = way.base + (way.juz ? '/juz-' + way.juz : '') + '/' + way.sura.number;
  }
  if (parts.length) {
    way.section = readSection(way.sura, parts.shift());
    if (!way.section) return null;
  }
  if (page === 'lektion' && !way.section) return null;
  return parts.length ? null : way;
}
export function pageAbove(hash) {
  const parts = hash.replace('#', '').split('/');
  if (parts[0] === 'lektion') return '#lernen';
  if (parts[1] === 'kurs') return '#lernen';
  const last = parts.pop();
  if (/^juz-/.test(last)) parts.push('juz');
  if (last === 'buch' || last === 'nummer') parts.pop();
  if (parts.length === 1 && parts[0] === 'lernen' && last !== 'methoden') return '#lernen/methoden';
  return '#' + parts.join('/');
}
// Adressen aus früheren Versionen, zum Beispiel aus Lesezeichen
export function translateOld(hash) {
  const [, juz, number] = hash.match(/^#(?:juz-(\d+))?-?(?:sure-(\d+))?$/) || [];
  if (hash === '#suren') return '#lernen';
  if (hash === '#juz') return '#lernen/reihenfolge/juz';
  if (juz || number) return '#lernen/reihenfolge' + (juz ? '/juz-' + juz : '') + (number ? '/' + number : '');
  return '';
}

const range = ({from, to}) => from + '-' + to;
export const lessonPath = part => '#lektion/' + part.sura.number + '/' + range(part);
export const methodPath = (method, part) => '#lernen/' + method + '/' + part.sura.number + '/' + range(part);
export const bookPath = part => '#lernen/luecken/buch/' + part.sura.number + '/' + range(part);
export const numberPath = part => '#lernen/reihenfolge/nummer/' + part.sura.number + '/' + range(part);
export const leafPath = page => '#lernen/luecken/buch/seite-' + page;
export const listenPath = part => '#hoeren/' + part.sura.number + '/' + range(part);

// Übungen füllen den ganzen Bildschirm.
export const isExercise = way => way.page === 'lektion' || Boolean(way.lesson) || Boolean(way.names) || mixedRounds.includes(way.page) || Boolean(way.method && (way.section || way.leaf));
