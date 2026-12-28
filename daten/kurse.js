// KURSE: Lernwege durch den Quran. Ein Kurs ist eine Liste von Einheiten in der Reihenfolge, in der du sie lernst.
// Eine Einheit ist eine ganze Sure (nur die Nummer) oder eine Stelle [Sure, von, bis, Name].
// free = ohne feste Reihenfolge: Du suchst dir die Suren selbst aus.
import {treasures} from './besondere.js';

const downTo = (from, to) => Array.from({length: from - to + 1}, (_, i) => from - i);
const upTo = (from, to) => Array.from({length: to - from + 1}, (_, i) => from + i);

export const courses = [
  {id: 'gebet', name: 'Kurze Suren', info: 'Al-Fātiḥa und elf kurze Suren. Der beste Einstieg.', units: [1, ...downTo(114, 105), 103]},
  {id: 'amma', name: 'Juz ʿAmma', info: 'Der letzte Juz mit 37 Suren, von den kurzen zu den langen.', units: downTo(114, 78)},
  {id: 'stellen', name: 'Bekannte Stellen', info: 'Einzelne Verse, die viele auswendig können, zum Beispiel Āyat al-Kursī.', units: [
    [2, 255, 255, 'Āyat al-Kursī'], [2, 285, 286, 'Ende von Al-Baqara'], [59, 22, 24, 'Ende von Al-Ḥaschr'], [18, 1, 10, 'Anfang von Al-Kahf'],
  ]},
  {id: 'besondere', name: 'Besondere Verse', info: 'Schutz, Heilung, Fürsprache: Verse und Suren, über die Hadithe Besonderes berichten.',
    units: treasures.filter(t => !t.long).flatMap(t => t.units.map(unit => typeof unit === 'number' ? unit : [...unit, t.name]))},
  {id: 'lang', name: 'Bekannte lange Suren', info: 'Al-Mulk, Yā Sīn, Ar-Raḥmān, Al-Wāqiʿa und Al-Kahf.', units: [67, 36, 55, 56, 18]},
  {id: 'quran', name: 'Der ganze Quran', info: 'Alle 114 Suren: erst Al-Fātiḥa und Juz ʿAmma, dann von vorn.', units: [1, ...downTo(114, 78), ...upTo(2, 77)]},
  {id: 'frei', name: 'Freies Lernen', info: 'Du suchst dir jede Sure selbst aus. Die Wiederholungen kommen trotzdem von selbst.', units: upTo(1, 114), free: true},
];
