// BAUSTEINE: Teile, die mehrere Seiten benutzen.
import {methodById, colorOf} from '../aufgaben.js';
import {groups} from '../gedaechtnis.js';
import {countGroups, dueVerses, sectionTitle} from '../lernen.js';
import {drawing, icon, make} from '../werkzeug.js';

export const panel = (heading, ...nodes) => make('section', {class: 'panel'}, heading && make('h2', {}, heading), ...nodes);
export const thin = share => make('i', {class: 'thin', style: '--part:' + share});
// Eine Zeile mit Symbol, Text und Pfeil, die irgendwohin führt
export const row = ({href, onclick, mark, name, info, end = '›', className = ''}) =>
  make(href ? 'a' : 'button', {class: 'row ' + className, href, onclick}, mark, make('span', {}, name, info && make('small', {}, info)), make('em', {}, end));
export const methodIcon = id => icon(id, colorOf(methodById(id)));

// Balken „neu, angefangen, wird fest, sitzt“
export function strengthBar(counts, order = [3, 2, 1, 0]) {
  return make('span', {class: 'bar'}, ...order.filter(i => counts[i]).map(i => make('span', {class: 'part g' + i, style: 'flex-grow:' + counts[i]})));
}
export const legend = counts => make('ul', {class: 'legend'}, ...[1, 2, 3].map(i => make('li', {}, make('i', {class: 'g' + i}), groups[i] + ': ' + counts[i])));
export const partInfo = part => { const [fresh] = countGroups(part); const all = part.to - part.from + 1; return all - fresh + ' von ' + all; };
export const placeText = part => part.sura.name + ', ' + sectionTitle(part);
export const anyDue = () => dueVerses().length;
export const chip = (shape, text, className = '') => make('span', {class: 'chip ' + className}, drawing(shape), text);
