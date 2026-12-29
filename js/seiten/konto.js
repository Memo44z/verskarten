// DEIN KONTO: Anmelden, abmelden und der Abgleich zwischen deinen Geräten. Die Technik dahinter steht in ../konto.js und ../abgleich.js.
import {accountMail, connectGithub, disconnect, isLinked, lastSync, leaveNoTrace, removeAccount, signIn, signUp, sync, syncNow, watchSync} from '../abgleich.js';
import {newAccounts} from '../../daten/konto.js';
import {closeWindow, openWindow, toast} from '../fenster.js';
import {hasAccounts, sendNewPassword, shortestPassword} from '../konto.js';
import {locale} from '../sprache.js';
import {drawing, icon, make} from '../werkzeug.js';
import {panel} from './bausteine.js';

const tokenLink = 'https://github.com/settings/tokens/new?scopes=gist&description=Verskarten';
const field = (label, options) => {
  const input = make('input', {autocapitalize: 'none', spellcheck: false, ...options});
  return [make('label', {}, label, input), input];
};

// 1. DAS FORMULAR: anmelden oder ein neues Konto anlegen. done läuft, wenn es geklappt hat.
export function accountForm(done = () => {}) {
  const box = make('div', {class: 'account'});
  let typed = '';
  const draw = (fresh, note = '') => {
    const [mailLabel, mail] = field('E-Mail', {type: 'email', name: 'email', autocomplete: 'username', inputMode: 'email', value: typed, oninput: () => { typed = mail.value; }});
    const [wordLabel, word] = field('Passwort', {type: 'password', name: 'password', autocomplete: fresh ? 'new-password' : 'current-password'});
    const showWord = make('label', {class: 'check'}, make('input', {type: 'checkbox', onchange: event => { word.type = event.target.checked ? 'text' : 'password'; }}), 'Passwort zeigen');
    const message = make('p', {class: 'note', role: 'status'}, note);
    const main = make('button', {class: 'action wide', type: 'submit'}, fresh ? 'Konto anlegen' : 'Anmelden');
    const busy = async (text, work) => {
      if (main.disabled) return;
      main.disabled = true;
      message.textContent = text;
      try { await work(); } catch (error) { message.textContent = error.message; }
      main.disabled = false;
    };
    const submit = event => {
      event.preventDefault();
      if (!mail.value.trim() || !word.value) { message.textContent = 'Bitte E-Mail und Passwort eingeben.'; return; }
      busy(fresh ? 'Konto wird angelegt …' : 'Melde an …', async () => {
        await (fresh ? signUp : signIn)(mail.value, word.value);
        toast(fresh ? 'Dein Konto ist angelegt.' : 'Angemeldet.');
        done();
      });
    };
    const forgot = () => {
      if (!mail.value.trim()) { message.textContent = 'Gib oben zuerst deine E-Mail ein.'; return; }
      busy('Einen Moment …', async () => {
        await sendNewPassword(mail.value);
        message.textContent = 'Gibt es ein Konto zu dieser E-Mail, bekommst du gleich eine Nachricht mit einem Link. Schau auch im Spam-Ordner nach.';
      });
    };
    box.replaceChildren(
      make('form', {noValidate: true, onsubmit: submit}, mailLabel, wordLabel, showWord,
        fresh && make('p', {class: 'note'}, 'Mindestens ' + shortestPassword + ' Zeichen.'), message, main),
      make('p', {class: 'links'},
        newAccounts && make('button', {class: 'quiet', onclick: () => draw(!fresh)}, fresh ? 'Ich habe schon ein Konto' : 'Neues Konto anlegen'),
        !fresh && make('button', {class: 'quiet', onclick: forgot}, 'Passwort vergessen?')),
      ...(fresh ? [make('p', {class: 'note'}, 'Gespeichert werden deine E-Mail-Adresse, dein Lernstand und deine Notizen, und zwar bei Firebase, einem Dienst von Google. Andere Nutzer sehen davon nichts. Der Betreiber der App könnte den Stand technisch einsehen, dein Passwort nicht. Du kannst dein Konto jederzeit wieder löschen.')] : []));
  };
  draw(false, sync.status === 'aus' ? sync.message : '');
  return box;
}

// 2. DER ABSCHNITT IN DEN EINSTELLUNGEN
export function syncPanel() {
  const heading = hasAccounts ? 'Dein Konto' : 'Handy und PC abgleichen';
  const box = panel(heading);
  let shown = null;
  const draw = () => {
    // Solange du tippst, bleibt das Formular stehen.
    if (!isLinked() && shown === 'aus' && sync.status === 'aus' && !sync.message) return;
    shown = isLinked() ? 'an' : 'aus';
    if (isLinked()) box.replaceChildren(make('h2', {}, heading), ...linkedView());
    else if (hasAccounts) box.replaceChildren(make('h2', {}, heading),
      make('p', {}, 'Melde dich auf jedem Gerät mit demselben Konto an. Dann speichert sich dein Stand von selbst und ist überall gleich. Was schon auf diesem Gerät ist, kommt mit ins Konto.'),
      accountForm(), make('details', {}, make('summary', {}, 'Lieber über GitHub'), ...githubForm()));
    else box.replaceChildren(make('h2', {}, heading), make('p', {}, 'Mit deinem kostenlosen GitHub-Konto bleibt dein Stand auf allen Geräten gleich, ganz von selbst.'),
      make('details', {}, make('summary', {}, 'So verbindest du ein Gerät'), ...githubForm()));
  };
  watchSync(() => { if (box.isConnected) draw(); });
  draw();
  return box;
}
function linkedView() {
  const mail = accountMail();
  const when = lastSync() ? new Date(lastSync()).toLocaleString(locale, {day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit'}) + ' Uhr' : 'noch nie';
  const status = sync.status === 'läuft' ? 'Gleicht gerade ab …' : sync.status === 'fehler' ? 'Etwas stimmt nicht' : sync.status === 'wartet' ? 'Wartet auf Internet' : mail ? 'Angemeldet' : 'Verbunden';
  return [
    make('div', {class: 'lead'}, icon('wolke', sync.status === 'fehler' ? 'c3' : 'c1'),
      make('p', {}, make('b', {}, status), make('br'), mail && make('span', {class: 'mail', translate: false}, mail), mail && make('br'), 'Zuletzt: ' + when)),
    make('p', {class: 'note', role: 'status'}, sync.message),
    make('div', {class: 'grid2'},
      make('button', {class: 'action secondary', onclick: () => syncNow()}, 'Jetzt abgleichen'),
      make('button', {class: 'action secondary', onclick: mail ? askToLeave : () => { disconnect(); toast('Verbindung getrennt. Dein Stand bleibt auf diesem Gerät.'); }}, mail ? 'Abmelden' : 'Trennen')),
    mail && make('details', {}, make('summary', {}, 'Weiteres Gerät verbinden'), make('ol', {},
      make('li', {}, 'Öffne dort diese Adresse: ', make('b', {class: 'mail', translate: false}, location.host + location.pathname.replace(/\/$/, ''))),
      make('li', {}, 'Melde dich mit derselben E-Mail an.'),
      make('li', {}, 'Fertig. Was du auf einem Gerät lernst, ist nach wenigen Sekunden auch auf dem anderen.')),
      make('p', {class: 'note'}, 'Auf dem iPhone haben die App auf dem Home-Bildschirm und Safari getrennte Speicher. Melde dich deshalb in beiden einmal an.')),
    mail && make('p', {class: 'links'}, make('button', {class: 'quiet', onclick: askToRemove}, 'Konto löschen')),
  ].filter(Boolean);
}
// Abmelden: Auf dem eigenen Gerät bleibt der Stand hier. Benutzen es auch andere, verschwindet er, sonst mischt er sich mit ihrem.
function askToLeave() {
  const message = make('p', {class: 'note', role: 'status'});
  openWindow('Abmelden', make('p', {}, 'Dein Stand bleibt in jedem Fall in deinem Konto.'),
    make('div', {class: 'list'},
      make('button', {class: 'action wide', onclick: () => { disconnect(); closeWindow(); toast('Abgemeldet. Dein Stand bleibt auf diesem Gerät.'); }}, 'Mein Gerät: Stand hier behalten'),
      make('button', {class: 'action secondary wide', onclick: async () => {
        message.textContent = 'Einen Moment …';
        if (!await leaveNoTrace()) { message.textContent = 'Das geht nur mit Internet, damit vorher alles in deinem Konto ist.'; return; }
        closeWindow();
        location.hash = '#';
        toast('Abgemeldet. Auf diesem Gerät ist nichts mehr von dir gespeichert.');
      }}, 'Geteiltes Gerät: Stand hier entfernen')),
    message);
}
function askToRemove() {
  const message = make('p', {class: 'note', role: 'status'});
  const [label, word] = field('Passwort', {type: 'password', autocomplete: 'current-password'});
  const submit = async event => {
    event.preventDefault();
    message.textContent = 'Einen Moment …';
    try { await removeAccount(word.value); } catch (error) { message.textContent = error.message; return; }
    closeWindow();
    toast('Dein Konto ist gelöscht.');
  };
  openWindow('Konto löschen', make('p', {}, 'Dein Konto und der Stand darin werden endgültig gelöscht. Auf diesem Gerät bleibt dein Stand erhalten.'),
    make('form', {noValidate: true, onsubmit: submit}, label, message, make('button', {class: 'action wide', type: 'submit'}, drawing('zu'), 'Endgültig löschen')));
}

// 3. DER WEG ÜBER GITHUB
function githubForm() {
  const message = make('p', {class: 'note', role: 'status'});
  const input = make('input', {type: 'password', autocomplete: 'off', spellcheck: false, 'aria-label': 'Schlüssel von GitHub', placeholder: 'Schlüssel hier einfügen'});
  const button = make('button', {class: 'action', onclick: async () => {
    button.disabled = true;
    message.textContent = 'Verbinde …';
    try { await connectGithub(input.value); toast('Verbunden. Dein Stand wird jetzt abgeglichen.'); } catch (error) { message.textContent = error.message; }
    button.disabled = false;
  }}, 'Verbinden');
  return [make('ol', {},
    make('li', {}, make('a', {href: tokenLink, target: '_blank', rel: 'noopener'}, 'Öffne diese Seite bei GitHub'), '. Name und Rechte sind schon ausgefüllt: Angehakt ist nur „gist“.'),
    make('li', {}, 'Wähle bei „Expiration“, wie lange der Schlüssel gelten soll, und tippe unten auf „Generate token“.'),
    make('li', {}, 'Kopiere den Schlüssel, füge ihn hier ein und tippe auf „Verbinden“.'),
    make('li', {}, 'Mach das Gleiche auf deinem anderen Gerät.')),
  make('label', {}, 'Schlüssel', input), message, button,
  make('p', {class: 'note'}, 'Dein Stand und deine Notizen liegen dann als geheimer Gist in deinem eigenen GitHub-Konto. Er ist nirgends gelistet, aber wer den Link kennt, kann ihn lesen. Schreib deshalb nichts Vertrauliches in die Notizen. Der Schlüssel darf nur Gists lesen und schreiben und bleibt auf diesem Gerät.')];
}
