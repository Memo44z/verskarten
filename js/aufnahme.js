// AUFNAHME: Nimm dich beim Aufsagen auf und vergleiche dich mit dem Rezitator.
// Die Aufnahme bleibt im Arbeitsspeicher deines Geräts. Sie wird nicht verschickt und nicht gespeichert.

export const canRecord = () => Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
let recorder = null;
let stream = null;
let address = null;

export async function startRecording() {
  dropRecording();
  stream = await navigator.mediaDevices.getUserMedia({audio: true});
  const pieces = [];
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = event => pieces.push(event.data);
  recorder.start();
  recorder.pieces = pieces;
}
export const isRecording = () => Boolean(recorder && recorder.state === 'recording');
// Beendet die Aufnahme und gibt eine Adresse zurück, die ein <audio> abspielen kann.
export function stopRecording() {
  return new Promise(resolve => {
    if (!isRecording()) return resolve(address);
    const {pieces, mimeType} = recorder;
    recorder.onstop = () => {
      address = pieces.length ? URL.createObjectURL(new Blob(pieces, {type: mimeType || 'audio/mp4'})) : null;
      releaseMicrophone();
      resolve(address);
    };
    recorder.stop();
  });
}
// Das Mikrofon sofort wieder freigeben, sonst bleibt der Ton auf dem iPhone leise.
function releaseMicrophone() {
  if (stream) for (const track of stream.getTracks()) track.stop();
  stream = null;
  recorder = null;
}
export function dropRecording() {
  if (recorder) { recorder.onstop = null; try { recorder.stop(); } catch {} }
  releaseMicrophone();
  if (address) URL.revokeObjectURL(address);
  address = null;
}
