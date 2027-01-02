// JUZ AUSWÄHLEN: 30 Felder zum Antippen. Gelernt wird in der Reihenfolge, in der du sie antippst.
import {juzLevels, juzNames, juzRanking, levelOfJuz} from '../../daten/juz.js';
import {closeWindow, openWindow} from '../fenster.js';
import {juzCourse, juzStarts, suras} from '../lernen.js';
import {setProfile} from '../plan.js';
import {state} from '../speicher.js';
import {language, spell} from '../sprache.js';
import {make} from '../werkzeug.js';

// DER NAME EINES JUZ: in lateinischer Schrift, auf Türkisch bei den bekannten so, wie man ihn dort kennt
const latin = {lang: 'ar-Latn', translate: false};
const arabic = {lang: 'ar', dir: 'rtl', translate: false};
export const juzName = juz => { const {name, tr} = juzNames[juz - 1]; return language === 'tr' && tr ? tr : spell(name); };
// Die drei bekannten heißen auch in der Liste so: „Juz ʿAmma (30)“
export const juzTitle = juz => juzNames[juz - 1].known ? 'Juz ' + juzNames[juz - 1].name + ' (' + juz + ')' : 'Juz ' + juz;
export const juzLevel = juz => make('span', {class: 'badge stufe' + levelOfJuz(juz)}, juzLevels[levelOfJuz(juz)].name);
export const juzLabel = juz => make('bdi', {...latin}, juzName(juz));
export const knownBadge = () => make('span', {class: 'badge bekannt'}, 'Bekannter Name');
export function juzCard(juz) {
  const {ar, known, also} = juzNames[juz - 1];
  return make('section', {class: 'panel juzCard'}, make('p', {class: 'arabic', ...arabic}, ar), make('h2', {}, juzLabel(juz)), known && knownBadge(),
    make('p', {class: 'levelLine'}, juzLevel(juz), ' ', make('span', {class: 'note'}, 'Platz ' + (juzRanking.indexOf(juz) + 1) + ' von 30, von leicht bis schwer')),
    make('p', {class: 'note'}, juz === 1 ? 'So heißt dieser Juz nach dem Anfang von Al-Baqara. Davor steht Al-Fātiḥa als Eröffnung.' : 'So heißt dieser Juz nach seinen ersten Wörtern.'),
    also && make('p', {class: 'note'}, make('span', {}, 'In manchen Ausgaben beginnt er etwas anders und heißt dann:'), ' ', make('b', {...latin}, spell(also.name)), ' ', make('span', {class: 'arabic', ...arabic}, also.ar), ' (' + also.place.join(':') + ')'));
}

// chosen = Liste der Nummern. Sie wird beim Antippen verändert, danach läuft changed().
export function juzPicker(chosen, changed = () => {}) {
  const note = make('p', {class: 'note', role: 'status'});
  const badges = juzStarts.map(() => make('em', {}));
  const buttons = juzStarts.map(([sura], i) => make('button', {type: 'button', class: 'juzPick', 'aria-label': 'Juz ' + (i + 1), onclick: () => {
    const at = chosen.indexOf(i + 1);
    if (at < 0) chosen.push(i + 1); else chosen.splice(at, 1);
    show();
    changed();
  }}, make('b', {}, String(i + 1)), make('small', {class: 'juzName', ...latin}, juzName(i + 1)), make('small', {}, suras[sura - 1].name), juzLevel(i + 1), badges[i]));
  const all = make('button', {type: 'button', class: 'action secondary', onclick: () => { chosen.splice(0, chosen.length, ...juzRanking); show(); changed(); }}, 'Alle 30, von leicht bis schwer');
  const none = make('button', {type: 'button', class: 'quiet', onclick: () => { chosen.splice(0); show(); changed(); }}, 'Auswahl leeren');
  const show = () => {
    buttons.forEach((button, i) => {
      const at = chosen.indexOf(i + 1);
      button.setAttribute('aria-pressed', String(at >= 0));
      badges[i].textContent = at >= 0 && chosen.length > 1 ? at + 1 + '.' : ''; // „2.“ = kommt als Zweites dran
    });
    none.hidden = !chosen.length;
    note.textContent = chosen.length ? juzCourse(chosen).info : 'Tippe einen oder mehrere an. Gelernt wird in dieser Reihenfolge, jeder Juz von vorn nach hinten.';
  };
  show();
  return make('div', {class: 'juzChoice'}, note, make('p', {class: 'juzTools'}, all, none), make('div', {class: 'juzPicks'}, ...buttons));
}

// Als Fenster, zum Beispiel aus den Einstellungen. done läuft, wenn die Auswahl übernommen ist.
export function askForJuz(done) {
  const chosen = [...state.profile.juz || []];
  const take = make('button', {class: 'action wide', disabled: !chosen.length, onclick: () => {
    setProfile({course: 'juz', juz: chosen});
    closeWindow();
    done();
  }}, 'Diese Juz lernen');
  openWindow('Juz auswählen', juzPicker(chosen, () => { take.disabled = !chosen.length; }), make('p', {class: 'note'}, 'Unter der Zahl steht der Name des Juz, also seine ersten Wörter, und darunter die Sure, in der er beginnt. Leicht oder schwer ist unsere eigene Einschätzung.'), take);
}
