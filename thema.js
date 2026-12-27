// THEMA: Setzt Farben und Schriftgröße schon vor dem ersten Zeichnen, damit nichts aufblitzt.
(() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('verskarten.einstellungen')) || {}; } catch {}
  document.documentElement.dataset.theme = ['hell', 'sand', 'nacht'].includes(saved.theme) ? saved.theme : 'auto';
  if (['1.15', '1.3'].includes(String(saved.size))) document.documentElement.style.setProperty('--size', saved.size);
})();
