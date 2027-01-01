// BELEGE: Etiketten für alles, was nicht voll als authentisch (ṣaḥīḥ) belegt ist. Ohne Etikett heißt: Quran oder ṣaḥīḥ.
// Jedes Etikett ist ein Wort, nicht nur eine Farbe. So versteht man es auch ohne die Farbe.
import {make} from './werkzeug.js';

export const levels = {
  hasan: {label: 'ḥasan · gut belegt', text: 'Eine Stufe unter ṣaḥīḥ, gilt aber als verlässlich. Urteilen Prüfer verschieden, zeigt die App die vorsichtigere Stufe.'},
  teils: {label: 'Teils ḥasan', text: 'Ein Teil der Hadithe dazu ist ṣaḥīḥ, ein Teil ḥasan. Die Stufe steht bei jedem Hadith.'},
  uneinig: {label: 'Umstritten', text: 'Die Gelehrten sind sich nicht einig. Mindestens einer stuft den Hadith als schwach (ḍaʿīf) ein.'},
  gefaehrten: {label: 'Von Prophetengefährten', text: 'Die Worte stammen sicher von Gefährten des Propheten ﷺ, aber nicht sicher von ihm selbst.'},
  abgeleitet: {label: 'Abgeleitet', text: 'Quran oder Hadith nennen die Tat, eine Eigenschaft oder ein verwandtes Wort, aber nicht genau diesen Namen.'},
  liste: {label: 'Schwach belegt', text: 'Dieser Name steht hier nur in der bekannten Liste, und die gilt als schwach überliefert.'},
  inhalt: {label: 'Kein eigener Hadith', text: 'Über genau diese Verse haben wir keinen Hadith gefunden. Der genannte passt nur zum Inhalt.'},
  eigen: {label: 'Eigene Arbeit', text: 'Selbst geschrieben und noch nicht von einer Lehrkraft geprüft.'},
};
export const badge = level => level ? make('span', {class: 'badge ' + level}, levels[level].label) : null;
// Etikett mit Erklärung, für die Seite eines Eintrags
export const badgeNote = level => level ? make('p', {class: 'badgeNote'}, badge(level), ' ', make('span', {}, levels[level].text)) : null;
// Alle Etiketten, die in einem Bereich vorkommen, mit Erklärung
export const badgeLegend = used => make('div', {class: 'badgeLegend'}, make('p', {}, 'Ohne Etikett heißt: aus dem Quran oder ṣaḥīḥ. Sonst steht eines davon dabei:'), ...used.map(badgeNote));

export const gradeLevel = grade => grade === 'ḥasan' ? 'hasan' : '';
// Es zählt das vorsichtigste Urteil. Was wörtlich im Quran steht, braucht kein Etikett.
export function duaLevel({quran, src, grade = {}, early = {}}) {
  if (quran) return '';
  if (!src) return 'gefaehrten';
  if ('ḍaʿīf' in grade || 'ḍaʿīf' in early) return 'uneinig';
  return 'ḥasan' in grade ? 'hasan' : '';
}
export const nameLevel = n => n.proof === 'liste' ? 'liste' : ['tat', 'wort', 'hadithtat'].includes(n.proof) ? 'abgeleitet' : '';
export function treasureLevel({reports, related}) {
  if (related) return 'inhalt';
  const good = reports.filter(report => report.grade === 'ḥasan').length;
  return !good ? '' : good === reports.length ? 'hasan' : 'teils';
}
