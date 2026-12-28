// SPRACHE: Die App ist auf Deutsch geschrieben. Dieser Übersetzer steht zwischen der App und dem Bildschirm.
//
// So geht es: Ein Beobachter (MutationObserver) meldet jeden neuen Text, noch bevor er zu sehen ist. Steht er in der
// Tabelle sprachen/tr.js, wird er ersetzt. Neue Texte schreibst du also ganz normal auf Deutsch und trägst sie
// danach dort ein. Fehlt einer, bleibt er deutsch, und kaputt geht nichts.
import {suras} from '../daten/suren.js';

const key = 'verskarten.einstellungen'; // derselbe Speicher wie in vorlieben.js
export const languages = {de: 'Deutsch', tr: 'Türkçe'};
export const language = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) return saved.language in languages ? saved.language : 'de';
    return /^tr/i.test(navigator.language) ? 'tr' : 'de'; // Beim allerersten Öffnen entscheidet die Sprache des Geräts.
  } catch { return 'de'; }
})();
export const locale = {de: 'de-DE', tr: 'tr-TR'}[language]; // für Datum und Zahlen

// Die Umschrift benutzt deutsche Buchstaben für zwei Laute, die im Türkischen einen eigenen haben.
export const spell = text => language === 'tr' ? text.replace(/sch/g, 'ş').replace(/Sch/g, 'Ş').replace(/j/g, 'c').replace(/J/g, 'C') : text;

// 1. EINEN TEXT ÜBERSETZEN
//    In der Tabelle stehen feste Texte und Muster: 'Vers {n}' → '{n}. ayet'.
//    {n} {m} {k} sind Zahlen, {c} {d} Uhrzeiten wie 1:03, {x} {y} beliebige Texte, die selbst noch einmal übersetzt werden.
//    Teile, die mit „ · “ verbunden sind, werden einzeln übersetzt.
const fixed = new Map();
let patterns = [];
const known = new Map();             // schon übersetzte Texte
const results = new Set();           // was der Übersetzer selbst geschrieben hat
export const untranslated = new Set(); // was in der Tabelle fehlt, für die Tests
export function useTable(texts) {
  fixed.clear();
  known.clear();
  patterns = [];
  for (const [german, other] of Object.entries(texts)) {
    if (!/\{\w\}/.test(german)) { fixed.set(german, other); continue; }
    const names = [];
    const rule = german.split(/(\{\w\})/).map(piece => {
      const [, name] = /^\{(\w)\}$/.exec(piece) || [];
      if (!name) return piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      names.push(name);
      return /[nmk]/.test(name) ? '(\\d+)' : /[cd]/.test(name) ? '([\\d:]+)' : '(.+?)';
    }).join('');
    patterns.push({rule: new RegExp('^' + rule + '$', 's'), names, other, weight: german.replace(/\{\w\}/g, '').length});
  }
  patterns.sort((a, b) => b.weight - a.weight); // das genaueste Muster zuerst
}
function find(text) {
  if (!/\p{L}/u.test(text) || results.has(text)) return text;
  if (fixed.has(text)) return fixed.get(text);
  if (text.includes(' · ')) return text.split(' · ').map(translate).join(' · ');
  for (const {rule, names, other} of patterns) {
    const match = rule.exec(text);
    if (match) return other.replace(/\{(\w)\}/g, (_, name) => { const part = match[names.indexOf(name) + 1]; return /[xy]/.test(name) ? translate(part) : part; });
  }
  untranslated.add(text);
  return text;
}
function translate(text) {
  if (!known.has(text)) {
    const [, before, core, after] = /^(\s*)(.*?)(\s*)$/s.exec(text);
    const result = find(core);
    if (known.size > 5000) known.clear();
    known.set(text, (/^[.,;:!?)]/.test(result) && !/^[.,;:!?)]/.test(core) ? '' : before) + result + after);
    if (result !== core) results.add(result);
  }
  return known.get(text);
}
export const t = text => fixed.size ? translate(text) : text;

// 2. DEN BILDSCHIRM ÜBERSETZEN
const attributes = ['aria-label', 'aria-valuetext', 'placeholder', 'title', 'label'];
// Koranverse, Umschrift, Versbedeutungen und deine eigenen Notizen bleiben, wie sie sind.
function isForeign(node) {
  const box = node.closest('[lang],[translate=no]');
  return Boolean(box) && box !== document.documentElement && (box.getAttribute('translate') === 'no' || box.lang !== 'de');
}
function visit(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (!node.parentElement || isForeign(node.parentElement)) return;
    const text = translate(node.data);
    if (text === node.data) return;
    node.data = text;
    const box = node.parentElement.closest('[lang=de]');
    if (box) box.lang = language;
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|svg)$/.test(node.tagName)) return;
    visitAttributes(node);
    for (const child of node.childNodes) visit(child);
  }
}
function visitAttributes(node) {
  for (const name of attributes) {
    const value = node.getAttribute(name);
    if (!value || isForeign(node)) continue;
    const text = translate(value);
    if (text !== value) node.setAttribute(name, text);
  }
}
export async function loadLanguage() {
  document.documentElement.lang = language;
  if (language === 'de') return;
  const {texts, suraNames} = await import('../sprachen/' + language + '.js');
  useTable(texts);
  suras.forEach((s, i) => { s.name = suraNames[i]; s.original = s.verses; s.verses = s.verses.map(spell); });
  visit(document.body);
  new MutationObserver(changes => {
    for (const {type, target, addedNodes} of changes) {
      if (type === 'attributes') visitAttributes(target);
      else if (type === 'characterData') visit(target);
      else for (const node of addedNodes) if (node.isConnected) visit(node);
    }
  }).observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: attributes});
}
