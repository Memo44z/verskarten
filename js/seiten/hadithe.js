// HADITHE: Ein eigener Bereich neben dem Quranlernen. Nur authentische Hadithe, jeder mit Beleg.
import {hadiths, topics, versions} from '../../daten/hadithe.js';
import {toast} from '../fenster.js';
import {hasStar, setStar, starred} from '../speicher.js';
import {language} from '../sprache.js';
import {count, dayNumber, drawing, icon, loadJson, make, plain} from '../werkzeug.js';
import {panel, row} from './bausteine.js';

const colors = ['c1', 'c3', 'c5', 'c2', 'c4'];
const starName = hadith => 'h' + hadith.id; // So steht ein gemerkter Hadith im Lernstand, neben den Methoden mit Stern.
const marked = () => starred().map(id => hadiths.find(h => starName(h) === id)).filter(Boolean);
const own = {lang: language, translate: false}; // Überschrift und Text gibt es schon in deiner Sprache.
const arabic = {lang: 'ar', dir: 'rtl', translate: false};
const pathOf = hadith => '#hadithe/' + hadith.id;
// Die Nummer in der Sammlung. Bei Muslim zeigen wir „16“, der Link führt zu „16c“.
const placesOf = ({bukhari, muslim}) => [
  bukhari && {name: 'al-Bukhārī ' + bukhari, href: 'https://sunnah.com/bukhari:' + bukhari},
  muslim && {name: 'Muslim ' + parseInt(muslim, 10), href: 'https://sunnah.com/muslim:' + muslim},
].filter(Boolean);
const placeText = hadith => placesOf(hadith).map(place => place.name).join(' · ');
const encyclopedia = (hadith, tongue = language) => 'https://hadeethenc.com/' + tongue + '/browse/hadith/' + hadith.id;

// Die Texte werden erst geladen, wenn du den Bereich öffnest.
let texts = null; // {ar: {4560: [Wortlaut, Eintrag mit Überliefererkette]}, own: {4560: [Hadith, Erklärung, Lehren]}}
async function loadHadiths() {
  if (texts) return true;
  const [ar, mine] = await Promise.all([loadJson('hadithe/ar.json'), loadJson('hadithe/' + language + '.json')]);
  if (!Object.keys(ar).length || !Object.keys(mine).length) return false;
  texts = {ar, own: mine};
  return true;
}
// Seite mit Texten: Sie erscheint sofort, der Inhalt kommt nach.
function withTexts(draw) {
  const box = make('div', {class: 'hadiths'});
  const show = () => box.replaceChildren(...draw().filter(Boolean));
  if (texts) show();
  else loadHadiths().then(ready => ready ? show() : box.replaceChildren(make('p', {class: 'note'}, 'Die Texte fehlen noch. Öffne die Seite einmal mit Internet, danach geht sie auch offline.')));
  return box;
}

export function hadithPage(way) {
  if (way.hadith) return onePage(way.hadith);
  if (way.topic) return {title: way.topic.name, sub: count(way.topic.list.length, 'Hadith', 'Hadithe'), nodes: [make('div', {class: 'list wideList'}, ...way.topic.list.map(line))]};
  if (way.marked) {
    const list = marked();
    return {title: 'Gemerkte Hadithe', sub: count(list.length, 'Hadith', 'Hadithe'), nodes: [list.length ? make('div', {class: 'list wideList'}, ...list.map(line)) : make('p', {class: 'note'}, 'Noch leer. Tippe bei einem Hadith auf „Merken“.')]};
  }
  return overview();
}
const line = hadith => {
  const item = row({href: pathOf(hadith), name: hadith[language], info: placeText(hadith), end: hasStar(starName(hadith)) ? '★' : '›'});
  Object.assign(item.querySelector('span'), own);
  item.querySelector('span').setAttribute('translate', 'no');
  return item;
};

// 1. ÜBERSICHT: Hadith des Tages, Suche, Themen und wie geprüft wurde
function overview() {
  const today = hadiths[dayNumber() % hadiths.length];
  const topicList = make('div', {class: 'list wideList'}, ...topics.map((topic, i) =>
    row({href: '#hadithe/' + topic.id, mark: icon(topic.icon, colors[i % colors.length]), name: topic.name, info: count(topic.list.length, 'Hadith', 'Hadithe')})));
  const found = make('div', {class: 'list wideList'});
  const empty = make('p', {class: 'note', hidden: true}, 'Nichts gefunden. Probiere ein anderes Wort oder eine Nummer.');
  const search = make('input', {type: 'search', 'aria-label': 'Hadith suchen', placeholder: 'Suchen, z. B. Geduld oder 6114', autocomplete: 'off', oninput: () => {
    const query = plain(search.value);
    const hits = !query ? [] : hadiths.filter(h => plain([h[language], placeText(h), ...(texts ? texts.own[h.id] : [])].join(' ')).includes(query));
    topicList.hidden = Boolean(query);
    found.replaceChildren(...hits.map(line));
    empty.hidden = !query || hits.length > 0;
  }});
  const saved = marked().length;
  return {title: 'Hadithe', sub: 'Nur authentische, jeder mit Beleg', nodes: [
    make('section', {class: 'panel report'}, make('h2', {}, 'Hadith des Tages'),
      withTexts(() => [quote(today), make('p', {class: 'links'}, make('a', {href: pathOf(today)}, 'Beleg und Erklärung'))])),
    saved > 0 && row({href: '#hadithe/gemerkt', mark: icon('merken', 'c4'), name: 'Gemerkte Hadithe', info: count(saved, 'Hadith', 'Hadithe'), className: 'resume'}),
    search, empty, topicList, found,
    make('details', {class: 'panel fold'}, make('summary', {}, 'So ist alles belegt'),
      make('p', {}, 'Hier steht nur, was alle drei Prüfungen besteht:'),
      make('ol', {},
        make('li', {}, 'Der Hadith steht bei al-Bukhārī oder Muslim, den beiden zuverlässigsten Sammlungen der Sunna.'),
        make('li', {}, 'HadeethEnc.com, eine Hadith-Enzyklopädie unter Aufsicht einer Daʿwa-Vereinigung in Riad, stuft ihn als ṣaḥīḥ ein, also als authentisch.'),
        make('li', {}, 'Er findet sich mit demselben Überlieferer unter der genannten Nummer in einer zweiten, unabhängigen Ausgabe.')),
      make('p', {class: 'note'}, 'Hadith, Erklärung und Lehren stammen unverändert von HadeethEnc.com. Nur die kurzen Überschriften und die Auswahl sind von uns. Für Fragen zu deiner Praxis frag bitte eine Gelehrte oder einen Gelehrten, denn ein einzelner Hadith ist noch kein Urteil.')),
  ].filter(Boolean)};
}
const quote = hadith => make('blockquote', {...own, class: 'hadithText'}, texts.own[hadith.id][0]);

// 2. EIN HADITH: Text, Beleg, arabischer Wortlaut, Überliefererkette, Erklärung
function onePage(hadith) {
  const {list} = hadith.topic;
  const at = list.findIndex(h => h.id === hadith.id);
  const keep = make('button', {class: 'action secondary', onclick: () => {
    setStar(starName(hadith), !hasStar(starName(hadith)));
    showKeep();
    toast(hasStar(starName(hadith)) ? 'Gemerkt.' : 'Nicht mehr gemerkt.');
  }});
  const showKeep = () => { const on = hasStar(starName(hadith)); keep.replaceChildren(drawing('merken'), on ? 'Gemerkt' : 'Merken'); keep.setAttribute('aria-pressed', String(on)); };
  showKeep();
  const lines = text => text.split('\n').map(part => part.trim()).filter(Boolean);
  const next = list[at + 1];
  return {title: 'Hadith', sub: hadith.topic.name, nodes: [withTexts(() => {
    const [text, meaning, lessons] = texts.own[hadith.id];
    const [wording, chain] = texts.ar[hadith.id];
    return [
      make('section', {class: 'panel report'}, make('h2', {...own}, hadith[language]), make('blockquote', {...own, class: 'hadithText'}, ...lines(text).map(part => make('p', {}, part))),
        make('p', {class: 'arabic', ...arabic}, wording)),
      panel('Beleg', make('ul', {class: 'proof'},
        proof('Einstufung', make('b', {}, 'ṣaḥīḥ'), ' (authentisch)'),
        proof('Steht bei', ...placesOf(hadith).flatMap((place, i) => [i ? ' und ' : '', make('a', {href: place.href, target: '_blank', rel: 'noopener'}, place.name)])),
        hadith.bukhari && hadith.muslim && proof('Besonderheit', 'Bei beiden überliefert (muttafaq ʿalaih), die höchste Stufe'),
        proof('Text und Einstufung', make('a', {href: encyclopedia(hadith), target: '_blank', rel: 'noopener'}, 'HadeethEnc.com, Nr. ' + hadith.id), ', Version ' + versions[language])),
        make('details', {}, make('summary', {}, 'Überliefererkette (arabisch)'),
          make('p', {class: 'note'}, 'Der ganze Eintrag bei ' + placesOf(hadith)[0].name + ': Wer hat es von wem gehört, bis zum Propheten ﷺ.'),
          make('p', {class: 'arabic chain', ...arabic}, chain))),
      make('details', {class: 'panel fold'}, make('summary', {}, 'Erklärung'), ...lines(meaning).map(part => make('p', {...own}, part)), source()),
      make('details', {class: 'panel fold'}, make('summary', {}, 'Was wir daraus lernen'), make('ul', {...own}, ...lines(lessons).map(part => make('li', {}, part))), source()),
      make('div', {class: 'grid2'}, keep, next ? make('a', {class: 'action', href: pathOf(next)}, 'Nächster Hadith') : make('a', {class: 'action', href: '#hadithe'}, 'Alle Themen')),
    ];
  })]};
}
const proof = (label, ...content) => make('li', {}, make('small', {}, label), make('span', {}, ...content));
const source = () => make('p', {class: 'note'}, 'Unverändert von HadeethEnc.com. Die Rechtsschulen können den Hadith unterschiedlich auslegen.');
