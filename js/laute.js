// LAUTE: Die 28 Buchstaben, einzeln gesprochen. Sie gehören zur App und klingen darum sofort und auch ohne Internet.
//
// Alle liegen in einer einzigen Tondatei (woher sie kommt, steht in laute/QUELLE.txt). Beim Öffnen der Seite wird sie einmal
// geladen und in 28 kleine Stücke geschnitten. Für jeden Buchstaben wartet dann ein eigenes Audio-Element. So muss beim
// Antippen nichts mehr geladen oder gesucht werden.
import {signs} from '../daten/schrift.js';
import {stop} from './anhoeren.js';
import {decode, waveFile} from './ton.js';

export const letters = signs.filter(sign => !sign.mark && sign.id !== 'hamza'); // das Alphabet, von Alif bis Yāʾ
const room = 1.25; // So viele Sekunden Platz hat jeder Buchstabe in der Datei.
const sounds = new Map(); // ba: Audio-Element
let loading = null;
export function loadLetters() {
  loading = loading || cutLetters().catch(error => { loading = null; throw error; });
  return loading;
}
async function cutLetters() {
  const response = await fetch('laute/buchstaben.mp3');
  if (!response.ok) throw new Error('Laute: Fehler ' + response.status);
  const sound = await decode(await response.arrayBuffer());
  const rate = sound.sampleRate;
  const values = sound.getChannelData(0);
  letters.forEach((sign, i) => {
    const part = values.slice(Math.round(i * room * rate), Math.round((i + 1) * room * rate));
    // Die Stille davor und danach kommt weg, sonst klänge der Buchstabe zu spät.
    const isLoud = value => Math.abs(value) > 0.004;
    const own = part.slice(Math.max(0, part.findIndex(isLoud) - Math.round(rate * 0.003)), part.findLastIndex(isLoud) + Math.round(rate * 0.05));
    const player = new Audio(URL.createObjectURL(waveFile(own, rate)));
    player.preload = 'auto';
    sounds.set(sign.id, player);
  });
}

let current = null; // der Buchstabe, der gerade klingt: {player, done}
export function hushLetter() {
  const old = current;
  current = null;
  if (!old) return;
  if (old.player) old.player.pause();
  old.done();
}
// title = Name für die Anzeige auf dem Sperrbildschirm, done(Fehler) = Der Laut ist zu Ende oder ging nicht.
export async function sayLetter(id, title = '', done = () => {}) {
  stop(); // Läuft noch eine Rezitation, ist sie jetzt still.
  hushLetter();
  const mine = current = {done};
  try {
    if (!sounds.has(id)) await loadLetters();
    if (current !== mine) return; // Inzwischen wurde ein anderer angetippt.
    const player = mine.player = sounds.get(id);
    player.onended = () => { if (current === mine) hushLetter(); };
    player.currentTime = 0;
    if ('mediaSession' in navigator && 'MediaMetadata' in window) navigator.mediaSession.metadata = new MediaMetadata({title, album: 'Verskarten'});
    await player.play();
  } catch (error) {
    if (current !== mine) return;
    current = null;
    done(error);
  }
}
