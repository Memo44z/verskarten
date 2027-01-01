// DUAS: Bittgebete nach Anlass, jedes mit Beleg. Gebaut wie der Bereich „Hadithe“.
import {duas, duaTopics} from '../../daten/duas.js';
import {onPlayer, play} from '../anhoeren.js';
import {badge, badgeLegend, badgeNote, duaLevel} from '../belege.js';
import {toast} from '../fenster.js';
import {suras} from '../lernen.js';
import {hasStar, setStar, starred} from '../speicher.js';
import {language, spell, t} from '../sprache.js';
import {arabicOf, loadTexts, meaningOf} from '../texte.js';
import {count, dayNumber, drawing, icon, loadJson, make, plain} from '../werkzeug.js';
import {panel, row} from './bausteine.js';

const colors = ['c2', 'c1', 'c3', 'c5', 'c4'];
const starName = dua => 'dua' + dua.id; // So steht eine gemerkte Dua im Lernstand.
const marked = () => starred().map(id => duas.find(d => starName(d) === id)).filter(Boolean);
const own = {lang: language, translate: false};
const arabic = {lang: 'ar', dir: 'rtl', translate: false};
const latin = {lang: 'ar-Latn', translate: false};
const pathOf = dua => '#duas/' + dua.id;
const link = (href, label) => make('a', {href, target: '_blank', rel: 'noopener'}, label);
const list = items => make('div', {class: 'list wideList'}, ...items.map(line));

// 1. BELEGE
const collections = {bukhari: 'al-Bukhārī', muslim: 'Muslim', abudawud: 'Abū Dāwūd', tirmidhi: 'at-Tirmidhī', nasai: 'an-Nasāʾī', ibnmajah: 'Ibn Mājah'};
const hadithsOf = dua => (dua.src || []).map(src => { const [book, number] = src.split(':'); return {name: collections[book] + ' ' + parseInt(number, 10), href: 'https://sunnah.com/' + src}; });
function verseName([sura, from, to]) { return 'Quran ' + sura + ':' + from + (to > from ? '–' + to : ''); }
function placeText(dua) {
  if (dua.quran) return verseName(dua.quran);
  return dua.src ? hadithsOf(dua).map(place => place.name).join(' · ') : 'ʿUmar · Ibn Masʿūd';
}
// Al-Bukhārī und Muslim nehmen nur Authentisches auf. Bei den anderen steht dabei, wer den Hadith wie einstuft.
const verdicts = grades => Object.entries(grades).map(([grade, who]) => t(grade) + ' (' + who.map(name => t(name)).join(', ') + ')').join(' · ');
const gradeText = dua => dua.grade ? verdicts(dua.grade) : t('ṣaḥīḥ');
const proof = (label, ...content) => make('li', {}, make('small', {}, label), make('span', {}, ...content));
const places = found => found.flatMap((place, i) => [i ? ' · ' : '', link(place.href, place.name)]);
const qunutProof = () => [ // Die Stellen sind in den Büchern selbst nachgelesen.
  proof('Überliefert von', 'ʿUmar und Ibn Masʿūd, Gefährten des Propheten ﷺ'),
  proof('Steht bei', make('span', {translate: false}, t('Ibn Abī Schaiba, Muṣannaf 6893 · aṭ-Ṭaḥāwī, Scharḥ Maʿānī al-Āthār 1475 · al-Bayhaqī, as-Sunan al-Kubrā 2/210'))),
  proof('Einstufung', 'Von ʿUmar authentisch (ṣaḥīḥ), sagt al-Bayhaqī. Direkt vom Propheten ﷺ ist der Text nur mit einer Lücke in der Überliefererkette bekannt.'),
  proof('Dieser Wortlaut', 'asch-Schurunbulālī, Nūr al-Īḍāḥ, S. 77, und ', link('https://shamela.ws/book/412/164', 'Marāqī al-Falāḥ, S. 140'), ', zwei Lehrbücher der Hanafiten'),
  proof('Im Gebet', 'Eine Dua im Witr ist bei den Hanafiten wājib (Pflicht), genau diese zu nehmen ist Sunna: ', link('https://kurul.diyanet.gov.tr/tr/fetva/kunut-duasini-bilmeyen-bir-kimse-ne-yapar-/0193c42d-5d9a-7c56-51a8-e76a981e98a9', 'Diyanet, Fatwa zum Qunūt')),
];

// 2. TEXTE: Sie werden erst geladen, wenn du den Bereich öffnest.
let texts = null; // {ar: {adam: [Dua, Umschrift, ganzer Hadith]}, own: {adam: [Bedeutung, wann, Hinweis]}}
async function loadDuas() {
  if (texts) return true;
  const [ar, mine] = await Promise.all([loadJson('duas/ar.json'), loadJson('duas/' + language + '.json')]);
  if (!Object.keys(ar).length || !Object.keys(mine).length) return false;
  texts = {ar, own: mine};
  return true;
}
function withTexts(draw) {
  const box = make('div', {class: 'hadiths'});
  const show = () => box.replaceChildren(...draw().filter(Boolean));
  if (texts) show();
  else loadDuas().then(ready => ready ? show() : box.replaceChildren(make('p', {class: 'note'}, 'Die Texte fehlen noch. Öffne die Seite einmal mit Internet, danach geht sie auch offline.')));
  return box;
}

export function duaPage(way) {
  if (way.dua) return onePage(way.dua);
  if (way.topic) return {title: way.topic.name, sub: count(way.topic.list.length, 'Dua', 'Duas'), nodes: [list(way.topic.list)]};
  if (way.marked) return {title: 'Gemerkte Duas', sub: count(marked().length, 'Dua', 'Duas'), nodes: [marked().length ? list(marked()) : make('p', {class: 'note'}, 'Noch leer. Tippe bei einer Dua auf „Merken“.')]};
  return overview();
}
const line = dua => row({href: pathOf(dua), name: make('bdi', {...own}, dua[language]), info: placeText(dua), badge: badge(duaLevel(dua)), end: hasStar(starName(dua)) ? '★' : '›'});
const wording = dua => [make('p', {class: 'arabic', ...arabic}, texts.ar[dua.id][0]), make('p', {class: 'duaLatin', ...latin}, spell(texts.ar[dua.id][1]))];

// 3. ÜBERSICHT
function overview() {
  const today = duas[dayNumber() % duas.length];
  const topicList = make('div', {class: 'list wideList'}, ...duaTopics.map((topic, i) =>
    row({href: '#duas/' + topic.id, mark: icon(topic.icon, colors[i % colors.length]), name: topic.name, info: count(topic.list.length, 'Dua', 'Duas')})));
  const found = make('div', {class: 'list wideList'});
  const empty = make('p', {class: 'note', hidden: true}, 'Nichts gefunden. Probiere ein anderes Wort oder eine Nummer.');
  const search = make('input', {type: 'search', 'aria-label': 'Dua suchen', placeholder: 'Suchen, z. B. Reise oder 1425', autocomplete: 'off', oninput: () => {
    const query = plain(search.value);
    const hits = !query ? [] : duas.filter(d => plain([d[language], placeText(d), ...(texts ? [spell(texts.ar[d.id][1]), ...texts.own[d.id]] : [])].join(' ')).includes(query));
    topicList.hidden = Boolean(query);
    found.replaceChildren(...hits.map(line));
    empty.hidden = !query || hits.length > 0;
  }});
  const saved = marked().length;
  return {title: 'Duas', sub: 'Bittgebete, jedes mit Beleg', nodes: [
    make('section', {class: 'panel report'}, make('h2', {}, 'Dua des Tages'),
      withTexts(() => [make('p', {class: 'note', ...own}, today[language]), badge(duaLevel(today)), ...wording(today), make('p', {class: 'links'}, make('a', {href: pathOf(today)}, 'Bedeutung und Beleg'))])),
    row({href: '#duas/nastainuka', mark: icon('dua', 'c2'), name: 'Duʿāʾ al-Qunūt', info: 'Für das Witr-Gebet', badge: badge('gefaehrten'), className: 'resume'}),
    saved > 0 && row({href: '#duas/gemerkt', mark: icon('merken', 'c4'), name: 'Gemerkte Duas', info: count(saved, 'Dua', 'Duas'), className: 'resume'}),
    search, empty, topicList, found,
    make('details', {class: 'panel fold'}, make('summary', {}, 'So ist alles belegt'),
      make('p', {}, 'Jede Dua hier hat eine dieser Quellen:'),
      make('ul', {},
        make('li', {}, make('b', {}, 'Quran: '), 'mit Sure und Vers, zum Nachlesen und Anhören.'),
        make('li', {}, make('b', {}, 'al-Bukhārī oder Muslim: '), 'die beiden zuverlässigsten Sammlungen der Sunna.'),
        make('li', {}, make('b', {}, 'Die vier Sunan: '), 'Abū Dāwūd, at-Tirmidhī, an-Nasāʾī und Ibn Mājah, wenn al-Albānī den Hadith als ṣaḥīḥ oder ḥasan einstuft. Urteilt ein anderer Prüfer anders, steht es dabei.'),
        make('li', {}, make('b', {}, 'Prophetengefährten: '), 'nur beim hanafitischen Qunūt.')),
      badgeLegend(['hasan', 'uneinig', 'gefaehrten']),
      make('p', {}, 'ṣaḥīḥ heißt authentisch, ḥasan heißt gut belegt, ḍaʿīf heißt schwach. „li-ghairihī“ heißt: durch andere Überlieferungen gestützt. „gharīb“ heißt: nur über einen Weg bekannt. Al-Ḥākim gilt beim Einstufen als großzügig.'),
      make('p', {}, 'Zur Kontrolle wurde jede Dua mit weiteren Quellen verglichen: die Quranverse mit quran.com und Tanzil, die Hadithe mit gedruckten Ausgaben der sechs Sammlungen, die Vokalzeichen mit HadeethEnc.com und Ḥiṣn al-Muslim.'),
      make('p', {class: 'note'}, 'Der arabische Wortlaut ist aus der zuerst genannten Quelle übernommen, die anderen können in einzelnen Wörtern abweichen. Bedeutung und Auswahl sind von uns. Beten kannst du auch in deiner eigenen Sprache und mit eigenen Worten. Was im Pflichtgebet gilt, sagt dir am besten deine Hodscha oder dein Hodscha.')),
  ].filter(Boolean)};
}

// 4. EINE DUA
function onePage(dua) {
  const siblings = dua.topic.list;
  const next = siblings[siblings.indexOf(dua) + 1];
  const keep = make('button', {class: 'action secondary', onclick: () => {
    setStar(starName(dua), !hasStar(starName(dua)));
    showKeep();
    toast(hasStar(starName(dua)) ? 'Gemerkt.' : 'Nicht mehr gemerkt.');
  }});
  const showKeep = () => { const on = hasStar(starName(dua)); keep.replaceChildren(drawing('merken'), on ? 'Gemerkt' : 'Merken'); keep.setAttribute('aria-pressed', String(on)); };
  showKeep();
  return {title: 'Dua', sub: dua.topic.name, nodes: [withTexts(() => {
    const [meaning, when, hint] = texts.own[dua.id];
    const chain = texts.ar[dua.id][2];
    return [
      make('section', {class: 'panel report dua'}, make('h2', {...own}, dua[language]), badgeNote(duaLevel(dua)), make('p', {class: 'duaWhen'}, drawing('uhr'), make('span', {...own}, when)), ...wording(dua),
        dua.quran && hearButton(dua),
        make('blockquote', {...own, class: 'hadithText'}, meaning), make('p', {class: 'note'}, 'Bedeutung in eigenen Worten'),
        hint && make('div', {class: 'duaHint', ...own}, ...hint.split('\n').map(part => make('p', {}, part)))),
      panel('Beleg', make('ul', {class: 'proof'}, ...(dua.id === 'nastainuka' ? qunutProof() : [
        dua.quran && proof('Steht im Quran', make('a', {href: '#hoeren/' + dua.quran[0] + '/' + dua.quran[1] + '-' + dua.quran[2]}, suras[dua.quran[0] - 1].name + ' ' + verseName(dua.quran).slice(6))),
        dua.src && proof(dua.quran ? 'Dazu im Hadith' : 'Steht bei', ...places(hadithsOf(dua))),
        dua.src && proof('Einstufung', make('span', {translate: false}, gradeText(dua))),
        dua.early && proof('Frühere Gelehrte', make('span', {translate: false}, verdicts(dua.early)))].filter(Boolean))),
        chain && make('details', {}, make('summary', {}, 'Ganzer Hadith (arabisch)'),
          make('p', {class: 'note'}, 'Der ganze Eintrag bei ' + hadithsOf(dua)[0].name + ' mit der Überliefererkette.'),
          make('p', {class: 'arabic chain', ...arabic}, chain)),
        dua.quran && wholeVerse(dua.quran)),
      practice(dua),
      make('div', {class: 'grid2'}, keep, next ? make('a', {class: 'action', href: pathOf(next)}, 'Nächste Dua') : make('a', {class: 'action', href: '#duas'}, 'Alle Themen')),
    ];
  })]};
}
// Bei Duas aus dem Quran spielt der eingestellte Rezitator genau diese Wörter.
function hearButton(dua) {
  const [sura, from, to, word, words] = dua.quran;
  const verses = Array.from({length: to - from + 1}, (_, i) => from + i);
  const status = make('p', {class: 'note status', role: 'status'});
  onPlayer((now, message) => { status.textContent = message || ''; });
  return make('div', {}, make('button', {class: 'action secondary listen', onclick: () => play(suras[sura - 1], verses, {once: true, word, words, title: spell(texts.ar[dua.id][1].split(' ').slice(0, 4).join(' '))})}, drawing('spielen'), 'Aus dem Quran hören'), status);
}
function wholeVerse([sura, from, to]) {
  const s = suras[sura - 1];
  const box = make('div', {});
  loadTexts(s).then(() => {
    for (let verse = from; verse <= to; verse++) if (arabicOf(s, verse)) box.append(make('p', {class: 'arabic chain', ...arabic}, arabicOf(s, verse)), make('p', {class: 'meaning', ...own}, meaningOf(s, verse)));
  });
  return make('details', {}, make('summary', {}, to > from ? 'Ganze Verse mit Übersetzung' : 'Ganzer Vers mit Übersetzung'), box);
}
// Zum Auswendiglernen: Jede Zeile zeigt nur ihr erstes Wort. Du sprichst sie, tippst und siehst, ob es stimmt.
function practice(dua) {
  const lines = spell(texts.ar[dua.id][1]).split(/(?<=[,.])\s+/).filter(Boolean);
  if (lines.length < 2) return null;
  const buttons = lines.map(text => {
    const [first] = text.split(' ');
    const button = make('button', {class: 'duaLine', 'aria-expanded': 'false', onclick: () => show(button.getAttribute('aria-expanded') === 'false')}, '');
    const show = open => { button.setAttribute('aria-expanded', String(open)); button.replaceChildren(make('span', {...latin}, open ? text : first + ' …')); };
    button.show = show;
    show(false);
    return button;
  });
  return make('details', {class: 'panel fold'}, make('summary', {}, 'Auswendig üben'),
    make('p', {class: 'note'}, 'Sprich die Zeile laut. Dann tippe sie an und prüfe dich.'),
    make('div', {class: 'duaLines'}, ...buttons),
    make('button', {class: 'action secondary', onclick: () => buttons.forEach(button => button.show(false))}, 'Alles verdecken'));
}
