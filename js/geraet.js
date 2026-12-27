// GERÄT: Läuft Verskarten als App? Kann man sie installieren? Ist der Speicher geschützt?
let prompt = null; // Angebot des Browsers, die Seite zu installieren (Chrome, Edge)
let changed = () => {};
export function watchInstall(listener) {
  changed = listener;
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); prompt = event; changed(); });
  window.addEventListener('appinstalled', () => { prompt = null; changed(); });
}
export const canInstall = () => Boolean(prompt);
export async function install() {
  if (!prompt) return;
  const offer = prompt;
  prompt = null;
  await offer.prompt();
  changed();
}
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// iPhone oder iPad. Ein iPad gibt sich als Mac aus, hat aber einen Touchscreen.
export const isAppleMobile = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function isProtected() {
  try { return Boolean(navigator.storage && navigator.storage.persisted && await navigator.storage.persisted()); } catch { return false; }
}
