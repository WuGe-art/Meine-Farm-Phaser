/* ══════════════════════════════════════
   Helpers — Utility functions
   ══════════════════════════════════════ */

function randInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Ganze Zahl mit Tausenderpunkt: 76271 → „76.271"
function formatNumber(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// Prüft, ob das Gerät ein Emoji wirklich zeichnen kann.
// Unbekannte Emoji erscheinen als leeres Kästchen — das sieht genauso aus
// wie ein garantiert nicht belegtes Zeichen, also vergleichen wir beide Bilder.
function emojiSupported(emoji) {
  if (typeof document === 'undefined') return true;
  try {
    const draw = (ch) => {
      const c = document.createElement('canvas');
      c.width = 32; c.height = 32;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.textBaseline = 'top';
      ctx.font = '24px Arial';
      ctx.fillText(ch, 0, 0);
      return ctx.getImageData(0, 0, 32, 32).data.join(',');
    };
    const img = draw(emoji);
    return img !== draw('￿') && img !== draw('');
  } catch (e) {
    return true;
  }
}

// Emoji mit Ersatz, falls das Gerät das neuere Zeichen nicht kennt
function applyEmojiFallbacks() {
  if (!emojiSupported('🫏')) {
    if (typeof ANIMAL_CONFIG !== 'undefined' && ANIMAL_CONFIG.esel) ANIMAL_CONFIG.esel.emoji = '🐎';
    if (typeof BUILDING_CONFIG !== 'undefined' && BUILDING_CONFIG.eselstall) BUILDING_CONFIG.eselstall.emoji = '🐎';
  }
}

// Namens-Eingabe und Rückfrage über den Browser. Manche eingebetteten
// Browser kennen diese Dialoge nicht und werfen einen Fehler — dann gilt
// der Vorschlag bzw. „Ja", statt dass die Aktion abbricht.
function askText(message, defaultValue) {
  try {
    return window.prompt(message, defaultValue);
  } catch (e) {
    return defaultValue;
  }
}

function askConfirm(message) {
  try {
    return window.confirm(message);
  } catch (e) {
    return true;
  }
}
