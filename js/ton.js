// TON: holt aus einer Aufnahme genau das Stück, das gebraucht wird, und macht daraus eine eigene kleine Tondatei.
//
// Warum nicht einfach in der Aufnahme zur richtigen Sekunde springen? Weil Browser dabei schätzen. Manche Dateien haben ein
// grobes Inhaltsverzeichnis, andere wechseln mittendrin die Bitrate. Dann landet der Sprung bis zu einer Minute daneben.
// Darum rechnen wir selbst: MP3-Dateien bestehen aus lauter kleinen Rahmen von etwa 0,03 Sekunden. In zeiten/<id>/dateien.json
// steht, wo der erste beginnt und wie groß sie sind. Daraus folgt, welche Bytes wir vom Server brauchen.
import {loadJson} from './werkzeug.js';

// 1. DAS VERZEICHNIS EINER DATEI
//    [erstes Byte, Bitrate, Abtastrate, Vorlauf, Größe der Datei] oder ausführlich, wenn die Bitrate wechselt:
//    {size, hertz, delay, runs: [[Rahmen, Byte, Bitrate], …]} = Abschnitte mit fester Bitrate
//    {size, hertz, delay, frames: 100, bytes: […]} = wo jeder hundertste Rahmen beginnt
const lists = {}; // schon geladene Verzeichnisse
export async function fileInfo(reciter, number) {
  const list = lists[reciter.id] || await loadJson('zeiten/' + reciter.id + '/dateien.json');
  if (list[1]) lists[reciter.id] = list;
  const entry = list[number];
  if (!entry) return null;
  const [first, kbit, hertz, delay, size] = Array.isArray(entry) ? entry : [];
  const info = first ? {size, hertz, delay, runs: [[0, first, kbit]]} : entry;
  const samples = info.hertz >= 32000 ? 1152 : 576; // So viele Tonwerte stecken in einem Rahmen.
  return {...info, seconds: samples / info.hertz, factor: samples / 8 * 1000 / info.hertz, late: (info.delay || 0) / info.hertz,
    jumpy: Boolean(info.delay) || !first, address: 'https://cdn.mp3quran.net/audio/' + reciter.folder + '/' + String(number).padStart(3, '0') + '.mp3'};
}
// Bei welchem Rahmen und welchem Byte ist diese Sekunde? Der Rahmen beginnt nie später als time.
export function placeOf(info, time) {
  const frame = Math.max(0, Math.floor((time + info.late) / info.seconds));
  if (info.bytes) {
    const step = Math.min(Math.floor(frame / info.frames), info.bytes.length - 2);
    return {frame: step * info.frames, byte: info.bytes[step]};
  }
  const [start, byte, kbit] = info.runs.findLast(run => run[0] <= frame);
  return {frame, byte: byte + Math.floor((frame - start) * kbit * info.factor)};
}
// Größere Tondateien verdauen manche Browser schlecht: Sie lehnen sie ab oder springen darin. Darum höchstens 300 000 Byte.
const largest = 300000;
export const longestClip = 3.3; // Sekunden, ohne Komprimierung
export function longestSlice({bytes, runs, frames, seconds, factor}) {
  const perSecond = bytes ? 1.3 * (bytes.at(-1) - bytes[0]) / (bytes.length * frames * seconds) : Math.max(...runs.map(run => run[2])) * factor / seconds;
  return largest / perSecond;
}
const timeOf = (info, frame) => frame * info.seconds - info.late;

// 2. RAHMEN LESEN: Die ersten vier Bytes sagen, wie lang ein Rahmen ist.
const rates = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]];
export function frameLength(bytes, at, hertz) {
  if (bytes[at] !== 255 || (bytes[at + 1] & 0xE6) !== 0xE2) return 0; // immer dieselbe Kennung am Anfang
  const version = bytes[at + 1] >> 3 & 3;
  const one = version === 3;
  const rate = rates[one ? 0 : 1][bytes[at + 2] >> 4];
  const real = [44100, 48000, 32000][bytes[at + 2] >> 2 & 3] / (one ? 1 : version === 2 ? 2 : 4);
  return rate && version !== 1 && real === hertz ? Math.floor((one ? 144000 : 72000) * rate / hertz) + (bytes[at + 2] >> 1 & 1) : 0;
}
// Zerlegt die geholten Bytes. first = Nummer des ersten Rahmens darin. Antwort: wo jeder Rahmen beginnt, zuletzt das Ende
function framesIn(bytes, hertz) {
  const isFrame = at => { const length = frameLength(bytes, at, hertz); return length && (at + length + 3 >= bytes.length || frameLength(bytes, at + length, hertz)); };
  let at = 0;
  while (at < bytes.length - 4 && !isFrame(at)) at++;
  const starts = [];
  let broken = false;
  while (at < bytes.length - 4) {
    const length = frameLength(bytes, at, hertz);
    if (!length) { // Schnittstelle in der Datei: Der Rahmen davor ist abgebrochen und nicht zu hören.
      if (!broken) { starts.pop(); broken = true; }
      at++;
      continue;
    }
    broken = false;
    if (at + length > bytes.length) break;
    starts.push(at);
    at += length;
  }
  return starts.length ? [...starts, at] : starts;
}

// 3. HOLEN: Was schon da ist, wird nicht noch einmal geladen.
const pieces = []; // {address, frame, starts, bytes, from, to}
const room = 20e6; // höchstens etwa 20 MB im Arbeitsspeicher
const inside = (info, from, to) => pieces.find(p => p.address === info.address && p.from <= from && p.to >= to);
export const isLoaded = (info, from, to) => Boolean(inside(info, from, to));
const underway = new Set(); // was gerade geladen wird: {address, from, to, piece}
export async function fetchPiece(info, from, to) {
  const ready = inside(info, from, to);
  if (ready) return ready;
  const coming = [...underway].find(u => u.address === info.address && u.from <= from && u.to >= to);
  if (coming) return coming.piece;
  const mine = {address: info.address, from, to, piece: load(info, from, to)};
  underway.add(mine);
  try { return await mine.piece; } finally { underway.delete(mine); }
}
async function load(info, from, to) {
  const start = placeOf(info, from);
  const end = placeOf(info, to);
  const extra = info.bytes ? info.bytes[Math.min(end.frame / info.frames + 1, info.bytes.length - 1)] - end.byte : 0; // Verzeichnis nur alle 100 Rahmen
  const first = Math.max(0, start.byte - 2); // Die Rechnung stimmt auf zwei Bytes genau.
  const last = end.byte + extra + 3000; // zwei, drei Rahmen mehr, damit am Ende nichts fehlt
  const response = await fetch(info.address, {headers: {Range: 'bytes=' + first + '-' + last}});
  if (!response.ok) throw new Error('Aufnahme: Fehler ' + response.status);
  // Hat der Anbieter die Datei ausgetauscht? Dann stimmt unser Verzeichnis nicht mehr.
  const size = response.status === 200 ? response.headers.get('content-length') : (response.headers.get('content-range') || '').split('/')[1];
  if (Number(size) && Number(size) !== info.size) throw new Error('Aufnahme: Die Datei ist eine andere');
  let bytes = new Uint8Array(await response.arrayBuffer());
  if (response.status === 200) bytes = bytes.slice(first, last + 1); // Der Server hat die ganze Datei geschickt.
  const starts = framesIn(bytes, info.hertz);
  if (starts.length < 2 || starts[0] > 4) throw new Error('Aufnahme: unbekannter Aufbau');
  const piece = {address: info.address, frame: start.frame, starts, bytes, from: timeOf(info, start.frame), to: timeOf(info, start.frame + starts.length - 1)};
  pieces.push(piece);
  while (pieces.length > 1 && pieces.reduce((all, p) => all + p.bytes.length, 0) > room) pieces.shift();
  return piece;
}

// 4. ZUSCHNEIDEN
//    slice: eine MP3-Datei aus ganzen Rahmen, für Verse
//    clip:  auf die Tausendstelsekunde genau, mit weichem Anfang und Ende, für einzelne Wörter
//    Antwort: {address, from, to}   from = Welche Sekunde der Aufnahme ist der Anfang?
// Ein Rahmen braucht Daten aus den vorigen. Die ersten Rahmen eines Stücks bleiben darum stumm. Also etwas früher anfangen.
export async function slice(info, from, to) {
  from = Math.max(0, from - (info.bytes ? 3 : 2) * info.seconds);
  const piece = await fetchPiece(info, from, to);
  const frameAt = time => Math.min(piece.starts.length - 1, Math.max(0, Math.floor((time - piece.from) / info.seconds + 0.001)));
  const [a, b] = [frameAt(from), Math.min(piece.starts.length - 1, frameAt(to) + 1)];
  const blob = new Blob([piece.bytes.subarray(piece.starts[a], piece.starts[b])], {type: 'audio/mpeg'});
  return {address: URL.createObjectURL(blob), from: piece.from + a * info.seconds, to: piece.from + b * info.seconds};
}
const clips = new Map(); // fertige Wörter, damit ein zweites Antippen sofort klingt
export function clip(info, from, to) {
  const key = info.address + '|' + from.toFixed(3) + '|' + to.toFixed(3);
  if (!clips.has(key)) {
    clips.set(key, cutOut(info, from, to).catch(error => { clips.delete(key); throw error; }));
    if (clips.size > 60) { const [oldest, made] = clips.entries().next().value; clips.delete(oldest); made.then(c => URL.revokeObjectURL(c.address), () => {}); }
  }
  return clips.get(key);
}
async function cutOut(info, from, to) {
  const lead = (info.bytes ? 12 : 4) * info.seconds;
  const piece = await fetchPiece(info, Math.max(0, from - lead), to + info.seconds);
  const at = time => Math.min(piece.starts.length - 1, Math.max(0, Math.floor((time - piece.from) / info.seconds)));
  const [a, b] = [at(from - lead), Math.min(piece.starts.length - 1, at(to) + 2)];
  const sound = await decode(piece.bytes.slice(piece.starts[a], piece.starts[b]).buffer);
  // Vom Ende her gezählt, denn manche Geräte lassen die ersten Rahmen weg.
  const rate = sound.sampleRate;
  const end = piece.from + b * info.seconds;
  const place = time => Math.max(0, Math.min(sound.length, Math.round(sound.length - (end - time) * rate)));
  const [first, last] = [place(from), place(to)];
  const channels = Array.from({length: sound.numberOfChannels}, (_, i) => sound.getChannelData(i));
  const values = new Float32Array(last - first);
  for (const channel of channels) for (let i = 0; i < values.length; i++) values[i] += channel[first + i] / channels.length;
  const soft = Math.min(Math.round(rate * 0.008), values.length >> 1); // sonst knackt es
  for (let i = 0; i < soft; i++) { values[i] *= i / soft; values[values.length - 1 - i] *= i / soft; }
  return {address: URL.createObjectURL(waveFile(values, rate)), from, to};
}
export function decode(buffer) {
  const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const context = new Context(1, 1, 44100);
  return new Promise((resolve, reject) => { // ältere iPhones kennen nur diese Schreibweise mit zwei Funktionen
    const answer = context.decodeAudioData(buffer, resolve, reject);
    if (answer && answer.catch) answer.catch(reject);
  });
}
// Eine WAV-Datei: 44 Byte Kopf, dann die Tonwerte. Das spielt jedes Gerät.
export function waveFile(values, rate) {
  const view = new DataView(new ArrayBuffer(44 + values.length * 2));
  const word = (at, text) => [...text].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)));
  word(0, 'RIFF'); view.setUint32(4, 36 + values.length * 2, true); word(8, 'WAVEfmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); word(36, 'data'); view.setUint32(40, values.length * 2, true);
  for (let i = 0; i < values.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, values[i])) * 32767, true);
  return new Blob([view.buffer], {type: 'audio/wav'});
}
// Ein Augenblick Stille. Damit bekommt das Audio-Element beim Antippen die Erlaubnis, später von selbst zu spielen (iPhone).
let quiet = '';
export const silence = () => quiet || (quiet = URL.createObjectURL(waveFile(new Float32Array(400), 8000)));
