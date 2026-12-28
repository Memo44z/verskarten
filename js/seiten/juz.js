// JUZ AUSWÄHLEN: 30 Felder zum Antippen. Gelernt wird in der Reihenfolge, in der du sie antippst.
import {closeWindow, openWindow} from '../fenster.js';
import {juzCourse, juzStarts, suras} from '../lernen.js';
import {setProfile} from '../plan.js';
import {state} from '../speicher.js';
import {make} from '../werkzeug.js';

// chosen = Liste der Nummern. Sie wird beim Antippen verändert, danach läuft changed().
export function juzPicker(chosen, changed = () => {}) {
  const note = make('p', {class: 'note', role: 'status'});
  const badges = juzStarts.map(() => make('em', {}));
  const buttons = juzStarts.map(([sura], i) => make('button', {type: 'button', class: 'juzPick', 'aria-label': 'Juz ' + (i + 1), onclick: () => {
    const at = chosen.indexOf(i + 1);
    if (at < 0) chosen.push(i + 1); else chosen.splice(at, 1);
    show();
    changed();
  }}, make('b', {}, String(i + 1)), make('small', {}, suras[sura - 1].name), badges[i]));
  const show = () => {
    buttons.forEach((button, i) => {
      const at = chosen.indexOf(i + 1);
      button.setAttribute('aria-pressed', String(at >= 0));
      badges[i].textContent = at >= 0 && chosen.length > 1 ? at + 1 + '.' : ''; // „2.“ = kommt als Zweites dran
    });
    note.textContent = chosen.length ? juzCourse(chosen).info : 'Tippe einen oder mehrere an. Gelernt wird in dieser Reihenfolge, jeder Juz von vorn nach hinten.';
  };
  show();
  return make('div', {class: 'juzChoice'}, note, make('div', {class: 'juzPicks'}, ...buttons));
}

// Als Fenster, zum Beispiel aus den Einstellungen. done läuft, wenn die Auswahl übernommen ist.
export function askForJuz(done) {
  const chosen = [...state.profile.juz || []];
  const take = make('button', {class: 'action wide', disabled: !chosen.length, onclick: () => {
    setProfile({course: 'juz', juz: chosen});
    closeWindow();
    done();
  }}, 'Diese Juz lernen');
  openWindow('Juz auswählen', juzPicker(chosen, () => { take.disabled = !chosen.length; }), make('p', {class: 'note'}, 'Der Anfang eines Juz liegt oft mitten in einer Sure. Unter der Zahl steht, in welcher.'), take);
}
