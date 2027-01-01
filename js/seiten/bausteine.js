// BAUSTEINE: Teile, die mehrere Seiten benutzen.
import {methodById, colorOf} from '../aufgaben.js';
import {groups} from '../gedaechtnis.js';
import {countGroups, dueVerses, sealOf, sealStep, sectionTitle} from '../lernen.js';
import {methodPath} from '../wege.js';
import {count, drawing, icon, make} from '../werkzeug.js';

export const panel = (heading, ...nodes) => make('section', {class: 'panel'}, heading && make('h2', {}, heading), ...nodes);
export const thin = share => make('i', {class: 'thin', style: '--part:' + share});
// Eine Zeile mit Symbol, Text und Pfeil, die irgendwohin führt
export const row = ({href, onclick, mark, name, info, badge, end = '›', className = ''}) =>
  make(href ? 'a' : 'button', {class: 'row ' + className, href, onclick}, mark, make('span', {}, name, info && make('small', {}, info), badge), make('em', {}, end));
export const methodIcon = id => icon(id, colorOf(methodById(id)));

// Balken „neu, angefangen, wird fest, sitzt“
export function strengthBar(counts, order = [3, 2, 1, 0]) {
  return make('span', {class: 'bar'}, ...order.filter(i => counts[i]).map(i => make('span', {class: 'part g' + i, style: 'flex-grow:' + counts[i]})));
}
export const legend = counts => make('ul', {class: 'legend'}, ...[1, 2, 3].map(i => make('li', {}, make('i', {class: 'g' + i}), groups[i] + ': ' + counts[i])));
export const partInfo = part => { const [fresh] = countGroups(part); const all = part.to - part.from + 1; return all - fresh + ' von ' + all; };
export const placeText = part => part.sura.name + ', ' + sectionTitle(part);
// DER HAKEN als Zeichen am Ende einer Zeile: ✓ = verdient, 1 = einmal geschafft, ein zweites Mal fehlt noch
export const sealMark = parts => sealIcon(sealOf(parts).level);
export function sealIcon(level) {
  if (!level) return '';
  return make('i', {class: 'seal' + (level === 2 ? ' full' : ''), role: 'img', 'aria-label': level === 2 ? 'Haken verdient' : 'Einmal fehlerfrei'}, level === 2 ? drawing('haken') : '1');
}
export const sealRule = 'Den Haken bekommst du, wenn du jeden Vers an zwei verschiedenen Tagen fehlerfrei aufsagst.';
// Und ausführlich auf der Seite einer Sure: Wie weit bist du, und was fehlt noch?
export function sealBox(parts) {
  const {level, once, twice, all} = sealOf(parts);
  const step = sealStep(parts);
  const of = ' von ' + count(all, 'Vers', 'Versen');
  return make('div', {class: 'sealBox' + (level === 2 ? ' full' : '')},
    make('p', {class: 'sealLine'}, level === 2 && drawing('haken'), make('b', {}, level === 2 ? 'Haken verdient' : level === 1 ? 'Das zweite Mal: ' + twice + of : 'Fehlerfrei aufgesagt: ' + once + of)),
    level < 2 && thin((once + twice) / all / 2),
    make('p', {class: 'note'}, level === 2 ? 'Du hast jeden Vers an zwei Tagen fehlerfrei aufgesagt.' : level === 1 && !step ? 'Einmal hast du alles geschafft. Ab morgen zählt das zweite Mal.' : sealRule),
    level < 2 && step && make('a', {class: 'action secondary wide', href: methodPath('aufsagen', step)}, 'Aufsagen: ' + (parts.length > 1 ? placeText(step) : sectionTitle(step))));
}
export const anyDue = () => dueVerses().length;
export const chip = (shape, text, className = '') => make('span', {class: 'chip ' + className}, drawing(shape), text);
