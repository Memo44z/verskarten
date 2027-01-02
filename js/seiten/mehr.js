// EINSTELLUNGEN UND HILFE
import {badge} from '../belege.js';
import {versions} from '../../daten/hadithe.js';
import {accountMail, isLinked} from '../abgleich.js';
import {addToCalendar, googleLink} from '../erinnerung.js';
import {toast} from '../fenster.js';
import {usualTarget} from '../gedaechtnis.js';
import {canInstall, install, isAppleMobile, isInstalled, isProtected} from '../geraet.js';
import {hasAccounts} from '../konto.js';
import {allCourses, currentCourse} from '../lernen.js';
import {minutesPerDay, setProfile} from '../plan.js';
import {eraseAll, exportText, importText, savingWorks, state, takeIn} from '../speicher.js';
import {prefs, setPref} from '../vorlieben.js';
import {drawing, icon, make} from '../werkzeug.js';
import {panel} from './bausteine.js';
import {anchors} from './einrichten.js';
import {askToEndCourse} from './lernen.js';
import {askForJuz} from './juz.js';
import {syncPanel} from './konto.js';
import {language, languages, t} from '../sprache.js';

export const version = '5.22.0';

const select = (label, value, options, onchange) => make('label', {}, label, make('select', {onchange: event => onchange(event.target.value)},
  ...options.map(([v, text]) => make('option', {value: v, selected: String(v) === String(value)}, text))));
const fold = (heading, ...nodes) => make('details', {class: 'panel fold'}, make('summary', {}, heading), ...nodes);

export function morePage(way, go) {
  const pref = (name, label, options) => select(label, prefs[name], options, value => setPref(name, value));
  return {title: 'Einstellungen', sub: 'Lernen, Aussehen, Speichern und Hilfe', nodes: [make('div', {class: 'cards'},
    savingPanel(go),
    syncPanel(),
    panel('Dein Lernplan', make('div', {class: 'fields roomy'},
      select('Ziel', state.profile.goal || 'auswendig', [['auswendig', 'auswendig lernen'], ['verstehen', 'lernen und verstehen']], value => { if (value === 'verstehen') setPref('meaning', 'an'); setProfile({goal: value}); }),
      select('Kurs', currentCourse().id, allCourses().map(c => [c.id, c.name]), value => setProfile({course: value})),
      select('Zeit am Tag', minutesPerDay(), [5, 10, 15, 20, 30].map(n => [n, n + ' Minuten']), value => setProfile({minutes: Number(value)})),
      select('Wann?', state.profile.anchor || 'offen', anchors, value => setProfile({anchor: value})),
      select('Wie sicher soll es sitzen?', state.profile.target || usualTarget, [[0.9, 'locker (weniger Wiederholungen)'], [0.95, 'sicher (empfohlen)'], [0.97, 'sehr sicher (mehr Wiederholungen)']], value => setProfile({target: Number(value)}))),
      make('p', {class: 'links'}, !currentCourse().free && make('button', {class: 'quiet', onclick: () => askToEndCourse(go)}, 'Kurs beenden'), make('button', {class: 'quiet', onclick: () => askForJuz(() => go('#lernen'))}, 'Juz auswählen'), make('a', {href: '#einrichten'}, 'Plan neu einrichten'))),
    panel('Sprache und Aussehen', make('div', {class: 'fields roomy'},
      select('Sprache / Dil', language, Object.entries(languages), value => { setPref('language', value); location.reload(); }),
      pref('theme', 'Farben', [['auto', 'wie das Gerät'], ['hell', 'Grün'], ['sand', 'Sand'], ['nacht', 'Nacht']]),
      pref('size', 'Schriftgröße', [['1', 'normal'], ['1.15', 'groß'], ['1.3', 'sehr groß']]),
      pref('arabic', 'Arabischer Text', [['an', 'zeigen'], ['aus', 'ausblenden']]),
      pref('meaning', 'Bedeutung auf Deutsch', [['an', 'zeigen'], ['aus', 'ausblenden']]),
      pref('script', 'Schrift in den Übungen', [['umschrift', 'Umschrift'], ['arabisch', 'Arabisch']]),
      pref('hijri', 'Islamisches Datum', [['0', 'anzeigen'], ['-1', 'anzeigen, 1 Tag früher'], ['1', 'anzeigen, 1 Tag später'], ['aus', 'ausblenden']]),
      pref('quote', 'Vers oder Hadith am Tag', [['an', 'auf der Startseite'], ['aus', 'ausblenden']]),
      pref('voice', 'Verse in Lektionen vorlesen', [['aus', 'nur beim Antippen'], ['an', 'von selbst']])),
      make('p', {class: 'note'}, 'Das islamische Datum folgt dem Kalender Umm al-Qura und wechselt hier um Mitternacht. Weicht es von deiner Moschee ab, verschiebe es um einen Tag.')),
    reminderPanel(),
    fold('So lernst du am besten', make('ul', {},
      make('li', {}, make('b', {}, 'Abrufen statt nur lesen: '), 'Sich selbst abzufragen gehört zu den zwei wirksamsten Lernmethoden der Forschung.'),
      make('li', {}, make('b', {}, 'Verteilt wiederholen: '), 'Das ist die andere. Die App rechnet für jeden Vers den besten Tag aus.'),
      make('li', {}, make('b', {}, 'Laut sprechen: '), 'Was du laut liest, bleibt besser hängen als still Gelesenes.'),
      make('li', {}, make('b', {}, 'Feste Zeit: '), 'Ein Plan wie „Nach dem Fadschr lerne ich zehn Minuten“ wirkt stärker als ein guter Vorsatz.'),
      make('li', {}, make('b', {}, 'Altes vor Neuem: '), 'So macht es auch die klassische Hifz-Schule mit Sabaq, Sabqi und Manzil.'),
      make('li', {}, make('b', {}, 'Vorsprechen: '), 'Lass regelmäßig jemanden zuhören, der gut rezitiert. Die App hört deine Aussprache nicht.'))),
    fold('So rechnet die App', make('ul', {},
      make('li', {}, 'Für jeden Vers schätzt sie, wie lange du ihn behältst. Kurz bevor du ihn vergisst, kommt er wieder dran.'),
      make('li', {}, 'Klappt es immer, werden die Pausen länger, zum Beispiel 1, 3, 8, 19, 43 und höchstens 60 Tage. Klappt es nicht, kommt der Vers morgen wieder.'),
      make('li', {}, 'Wiedererkennen allein bringt höchstens sieben Tage Pause. Für mehr sagst du den Vers frei auf.'),
      make('li', {}, 'Das Verfahren heißt FSRS und steckt auch in der Lern-App Anki.'))),
    fold('So liest du die Umschrift', letters(), make('p', {class: 'note'}, 'Am besten hörst du die Laute bei einer Lehrkraft oder in einer Aufnahme.')),
    fold('Tastatur am PC', keys()),
    fold('Datenschutz', make('ul', {},
      make('li', {}, 'Kein Konto nötig, keine Werbung, keine Cookies, keine Auswertung deines Verhaltens.'),
      make('li', {}, 'Lernstand, Notizen und Aufnahmen bleiben auf deinem Gerät. Aufnahmen werden nicht einmal gespeichert.'),
      make('li', {}, 'Die Seite liegt bei GitHub. Beim Öffnen überträgt dein Gerät dorthin wie bei jeder Webseite deine IP-Adresse.'),
      make('li', {}, 'Rezitationen kommen von mp3quran.net, und zwar erst, wenn du sie abspielst.'),
      hasAccounts && make('li', {}, 'Nur wenn du dich hier mit einem Konto anmeldest, liegen deine E-Mail-Adresse, dein Stand und deine Notizen zusätzlich bei Firebase, einem Dienst von Google.'),
      make('li', {}, 'Nur wenn du den Abgleich über GitHub einschaltest, liegt dein Stand zusätzlich in deinem eigenen GitHub-Konto.'))),
    fold('Quellen', make('ul', {},
      make('li', {}, make('b', {}, 'Arabischer Text: '), make('a', {href: 'https://tanzil.net/'}, 'Tanzil Project'), ', Uthmani-Text Version 1.1, unverändert (CC BY 3.0).'),
      language === 'tr' ? make('li', {}, make('b', {}, 'Bedeutung auf Türkisch: '), 'Dr. Ali Özek und andere, Version 1.0.1 von ', make('a', {href: 'https://quranenc.com/en/browse/turkish_shahin'}, 'QuranEnc.com'), ', unverändert.')
      : make('li', {}, make('b', {}, 'Bedeutung auf Deutsch: '), 'Frank Bubenheim und Dr. Nadeem Elyas, Version 1.1.6 von ', make('a', {href: 'https://quranenc.com/en/browse/german_bubenheim'}, 'QuranEnc.com'), ', unverändert. Dort fehlen zurzeit viele schließende Anführungszeichen, darum auch hier.'),
      make('li', {}, make('b', {}, 'Umschrift: '), 'eigene Arbeit nach festen Regeln, noch nicht von einer Lehrkraft geprüft. ', badge('eigen')),
      make('li', {}, make('b', {}, 'Rezitationen: '), make('a', {href: 'https://www.mp3quran.net/'}, 'mp3quran.net'), '.'),
      make('li', {}, make('b', {}, 'Einzelne Buchstaben: '), 'gesprochen von Ibraheem alex, von ', make('a', {href: 'https://commons.wikimedia.org/wiki/File:%D8%AD%D8%B1%D9%88%D9%81_%D8%A7%D9%84%D8%A3%D8%A8%D8%AC%D8%AF%D9%8A%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_Arabic_alphabet.ogg'}, 'Wikimedia Commons'), ', Lizenz ', make('a', {href: 'laute/GFDL-1.3.txt'}, 'GFDL'), ', Pausen gekürzt.'),
      make('li', {}, make('b', {}, 'Zeitmarken der Wörter: '), make('a', {href: 'https://github.com/voltarostudio/quran-word-align'}, 'quran-word-align'), ' von Voltaro Studio, für sechs Aufnahmen die Zeiten in Version 3.8 (CC BY 4.0), gekürzt und berichtigt. Für die anderen acht mit demselben Programm selbst berechnet.'),
      make('li', {}, make('b', {}, 'Bereich „Hadithe“: '), 'Text, Einstufung und Erklärung von ', make('a', {href: 'https://hadeethenc.com/' + language + '/home'}, 'HadeethEnc.com'), ', unverändert, Version ' + versions[language] + '. Nummern mit einer zweiten Ausgabe verglichen.'),
      make('li', {}, make('b', {}, 'Bereich „Duas“: '), 'Hadithe und Einstufungen aus der Sammlung ', make('a', {href: 'https://github.com/fawazahmed0/hadith-api'}, 'hadith-api'), ', der hanafitische Qunūt aus Nūr al-Īḍāḥ. Bedeutungen in eigenen Worten.'),
      make('li', {}, make('b', {}, 'Allahs 99 Namen: '), 'Liste nach at-Tirmidhī 3507, jeder Name mit eigenem Beleg aus Quran oder Hadith, nur Ar-Raschīd allein aus der Liste. Bedeutungen in eigenen Worten.'),
      make('li', {}, make('b', {}, 'Hadithe auf der Startseite: '), 'Wortlaut und Übersetzung von ', make('a', {href: 'https://hadeethenc.com/de/home'}, 'HadeethEnc.com'), ', unverändert, teils als Auszug.'),
      make('li', {}, make('b', {}, 'Hadithe bei „Besondere Verse“: '), 'Zitate von HadeethEnc.com. Wo „in eigenen Worten“ steht, ist der Inhalt zusammengefasst. Jede Quelle ist verlinkt.'),
      make('li', {}, make('b', {}, 'Buchseiten: '), 'Seiteneinteilung und arabische Surennamen aus den ', make('a', {href: 'https://tanzil.net/docs/quran_metadata'}, 'Tanzil-Metadaten'), ' 1.0 (CC BY), eingeteilt wie im Medina-Mushaf. Vier Surennamen sind in der Schreibweise berichtigt. Rahmen und Gestaltung sind eigene Arbeit.'),
      make('li', {}, make('b', {}, 'Schriften: '), 'Gentium Book Plus und Amiri Quran (SIL Open Font License).'))),
    fold('Alles löschen', make('p', {}, 'Löscht deinen Lernstand und alle Notizen auf diesem Gerät, und beim nächsten Abgleich auch auf den verbundenen. Speichere vorher eine Sicherung.'),
      make('button', {class: 'action danger', onclick: () => {
        if (!confirm(t('Wirklich den ganzen Lernstand und alle Notizen löschen?'))) return;
        eraseAll();
        toast('Alles gelöscht');
        go('#');
      }}, 'Lernstand löschen')),
    make('p', {class: 'note about'}, 'Verskarten ' + version + ', kostenlos und ohne Werbung. Der Code steht auf ', make('a', {href: 'https://github.com/Memo44z/verskarten'}, 'GitHub'), '.'))]};
}

// 1. STAND SICHERN
function savingPanel() {
  const status = make('ul', {class: 'checks'});
  const line = (good, text) => make('li', {class: good ? 'good' : 'open'}, drawing(good ? 'haken' : 'schwer'), text);
  const showStatus = async () => {
    const safe = await isProtected();
    status.replaceChildren(
      line(savingWorks(), savingWorks() ? 'Jede Antwort wird sofort auf diesem Gerät gespeichert.' : 'Dein Browser speichert gerade nicht. Bist du im privaten Modus?'),
      line(isInstalled() || safe, isInstalled() ? 'Verskarten läuft als App. Dein Stand bleibt erhalten.' : safe ? 'Der Browser hat zugesagt, deinen Stand nicht von selbst zu löschen.' : 'Der Browser darf deinen Stand löschen, wenn der Platz knapp wird oder du lange nicht hier warst.'),
      line(isLinked(), accountMail() ? 'Dein Stand wird in deinem Konto gespeichert.' : isLinked() ? 'Handy und PC sind verbunden.' : 'Dein Stand liegt nur auf diesem Gerät.'));
  };
  showStatus();
  const say = make('p', {class: 'note', role: 'status'});
  const steps = isAppleMobile() && !isInstalled() && make('div', {class: 'steps'}, make('b', {}, 'Auf den Home-Bildschirm legen:'),
    make('ol', {}, make('li', {}, 'Tippe hier unten auf „Stand kopieren“.'), make('li', {}, 'Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“.'), make('li', {}, 'Öffne Verskarten über das neue Symbol, geh hierher und tippe auf „Stand einfügen“.')),
    make('p', {class: 'note'}, 'Die App auf dem Home-Bildschirm hat einen eigenen Speicher. Darum nimmst du deinen Stand einmal mit.'));
  const take = text => {
    let other;
    try { other = importText(text); } catch { say.textContent = 'Das ist keine gültige Sicherung von Verskarten. Es wurde nichts geändert.'; return; }
    const verses = Object.keys(other.verses).length;
    const changed = takeIn(other, {always: true});
    say.textContent = changed ? 'Übernommen: ' + verses + ' Verse wurden mit deinem Stand zusammengeführt.' : 'Dein Stand war schon auf dem neuesten Stand.';
  };
  const file = make('input', {type: 'file', accept: 'application/json,.json,text/plain', onchange: async event => {
    const [chosen] = event.target.files;
    event.target.value = '';
    if (chosen) take(await chosen.text());
  }});
  const field = make('textarea', {rows: 3, hidden: true, 'aria-label': 'Kopierten Stand hier einfügen', placeholder: 'Hier einfügen', oninput: () => { if (field.value.trim().length > 20) { take(field.value); field.value = ''; field.hidden = true; } }});
  return panel('Dein Stand', status,
    canInstall() && make('button', {class: 'action wide', onclick: async () => { await install(); showStatus(); }}, drawing('geraet'), 'Als App installieren'),
    steps,
    make('div', {class: 'grid2'},
      make('button', {class: 'action secondary', onclick: async () => {
        try { await navigator.clipboard.writeText(exportText()); say.textContent = 'Kopiert. Füge ihn jetzt auf dem anderen Gerät oder in der App ein.'; }
        catch { say.textContent = 'Kopieren ist hier nicht erlaubt. Nimm stattdessen die Datei.'; }
      }}, 'Stand kopieren'),
      make('button', {class: 'action secondary', onclick: async () => {
        try { take(await navigator.clipboard.readText()); } catch { field.hidden = false; field.focus(); say.textContent = 'Füge den kopierten Stand in das Feld ein.'; }
      }}, 'Stand einfügen'),
      make('button', {class: 'action secondary', onclick: () => saveFile(say)}, 'Datei speichern'),
      make('label', {class: 'action secondary file'}, 'Datei laden', file)),
    field, say, make('p', {class: 'note'}, 'Beim Einfügen und Laden geht nichts verloren: Beide Stände werden zusammengeführt.'));
}
async function saveFile(say) {
  const file = new File([exportText()], 'verskarten-sicherung.json', {type: 'application/json'});
  try {
    if (isAppleMobile() && navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file]}); return; }
  } catch (error) { if (error.name === 'AbortError') return; }
  const link = make('a', {href: URL.createObjectURL(file), download: file.name});
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  say.textContent = 'Die Sicherung liegt jetzt bei deinen Downloads.';
}

// 2. ERINNERUNG
function reminderPanel() {
  const time = make('input', {type: 'time', value: '06:30', 'aria-label': 'Uhrzeit'});
  const google = make('a', {target: '_blank', rel: 'noopener'}, 'Google Kalender');
  const update = () => { google.href = googleLink(time.value || '06:30', minutesPerDay()); };
  time.onchange = update;
  update();
  return panel('Tägliche Erinnerung', make('p', {}, 'Trag dir eine feste Zeit in den Kalender ein. Er erinnert dich dann jeden Tag.'),
    make('label', {}, 'Uhrzeit', time), make('button', {class: 'action wide', onclick: () => addToCalendar(time.value || '06:30', minutesPerDay())}, drawing('uhr'), 'In den Kalender eintragen'),
    make('p', {class: 'links'}, google));
}

// 3. HILFE
function letters() {
  const rows = [...(language === 'tr' ? [['ş / c', 'Türkçedeki gibi']] : []), ['ā ī ū', 'langer Vokal'], ['ʿ', 'ʿAin: gepresster Laut tief aus der Kehle'], ['ʾ', 'Hamza: kurzer Stopp wie in „be-achten“'], ['ḥ', 'scharf gehauchtes h'], ['kh / gh', 'wie „ch“ in „Bach“ / wie ein nicht gerolltes „r“'],
    ['th / dh', 'wie englisch „think“ / „this“'], ...(language === 'tr' ? [] : [['j', 'wie „dsch“ in „Dschungel“']]), ['z / s', 'weiches s wie in „Sonne“ / scharfes s wie in „Haus“'], ['w / y', 'wie englisch „we“ / „yes“'], ['q', 'k ganz hinten im Rachen'],
    ['ṣ ḍ ṭ ẓ', 'dumpfe, kräftige Laute'], ['t·h', 'der Punkt trennt: t und h einzeln sprechen'], ['mir rabbihim', 'Angleichung (Tajwīd): geschrieben, wie es klingt, hier für „min rabbihim“']];
  return make('table', {class: 'letters'}, make('tbody', {}, ...rows.map(([sign, text]) => make('tr', {}, make('td', {class: 'verse', lang: 'ar-Latn'}, sign), make('td', {}, text)))));
}
function keys() {
  const rows = [['A bis Z oder 1 bis 9', 'Antwort wählen'], ['Eingabe', 'Weiter'], ['Leertaste', 'Aufdecken oder abspielen'], ['T', 'Tipp beim Aufsagen'], ['M', 'Aufnahme starten'], ['Esc', 'Übung beenden']];
  return make('table', {}, make('tbody', {}, ...rows.map(([key, text]) => make('tr', {}, make('td', {}, make('kbd', {}, key)), make('td', {}, text)))));
}
