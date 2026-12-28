// MITLAUFEN: Markiert beim Zuhören das Wort, das gerade rezitiert wird.
//
// So geht es: anhoeren.js weiß, das wievielte Wort des Verses gerade zu hören ist (wordNow). Hier wird der Vers in
// einzelne Wörter zerlegt, und etwa 60 Mal in der Sekunde wird nachgesehen, ob inzwischen ein anderes Wort dran ist.
import {onPlayer, playing, wordNow} from './anhoeren.js';
import {suras} from './lernen.js';
import {loadStarts, startsOf} from './texte.js';

// s = Sure, root = der Teil der Seite, in dem die Verse stehen
// linesOf(verse) = die Zeilen mit dem Text dieses Verses, arabisch (lang="ar") und Umschrift
// onWord(teile) = wird bei jedem neuen Wort gerufen, mit dem Wort in jeder dieser Zeilen
export function follow(s, root, linesOf, onWord = () => {}) {
  const split = new WeakMap(); // Zeile → ihre Wörter
  let marked = [];
  let shown = '';
  let frame;

  function wordsOf(line, verse) {
    if (!split.has(line)) {
      const text = line.textContent;
      const from = line.lang === 'ar' ? [0, ...[...text.matchAll(/ /g)].map(match => match.index)]
        : verse === 0 ? startsOf(suras[0], 1) : startsOf(s, verse); // Die Basmala steht in Sure 1 als Vers 1.
      const words = from.map((start, i) => {
        const part = document.createElement('span');
        part.className = 'part';
        part.textContent = text.slice(start, from[i + 1]).replace(/^[ -]+/, ''); // Leerzeichen bleiben außerhalb
        return part;
      });
      if (!words.length) return words;
      line.replaceChildren(...words.flatMap((part, i) => [text.slice(from[i], (from[i + 1] ?? text.length) - part.textContent.length), part]));
      split.set(line, words);
    }
    return split.get(line);
  }
  function mark() {
    const here = playing && playing.sura === s && !playing.secret && playing.status !== 'loading';
    const verse = here ? playing.verses[playing.index] : -1;
    const word = here ? wordNow() : 0;
    if (shown === verse + '/' + word) return;
    shown = verse + '/' + word;
    for (const part of marked) part.classList.remove('spoken');
    marked = word ? linesOf(verse).map(line => wordsOf(line, verse)[word - 1]).filter(Boolean) : [];
    for (const part of marked) part.classList.add('spoken');
    if (marked.length) onWord(marked);
  }
  function loop() {
    if (!root.isConnected) return; // Die Seite ist weg, also aufhören.
    mark();
    frame = requestAnimationFrame(loop);
  }
  onPlayer(async now => {
    cancelAnimationFrame(frame);
    const known = now && now.words && Object.keys(now.words).length; // Für welche Verse gibt es Wortzeiten?
    if (known) {
      await loadStarts(s, suras[0]);
      cancelAnimationFrame(frame); // Inzwischen kann schon eine andere Meldung gekommen sein.
    }
    if (known && now === playing && now.status === 'playing') loop();
    else mark();
  });
}
