/* ══════════════════════════════════════
   Helpers — Utility functions
   ══════════════════════════════════════ */

function randInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
