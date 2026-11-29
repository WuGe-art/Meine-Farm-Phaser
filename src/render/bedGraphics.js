/* ══════════════════════════════════════
   Gemüsebeet — Zeichnung
   level: 0 = leeres Beet, sonst Art × 10 + Stufe
          (Art 1 Karotten, 2 Sonnenblumen, 3 Kürbisse; Stufe 1 Keim, 2 halb, 3 reif)
   Siehe BedSystem.visualLevel.
   ══════════════════════════════════════ */

import { EXTRA_PAINTERS } from './buildingGraphics.js';

export function paintCrop(g, crop, stage, x, y) {
  if (stage === 1) {                                   // Keim: zwei kleine Blätter
    g.lineStyle(2, 0x66bb6a); g.lineBetween(x, y, x, y - 6);
    g.fillStyle(0x81c784); g.fillEllipse(x - 3, y - 7, 7, 4); g.fillEllipse(x + 3, y - 7, 7, 4);
    return;
  }
  const ripe = stage === 3;
  if (crop === 1) {                                    // Karotte: Laub, reif schaut die Rübe heraus
    g.fillStyle(0x43a047);
    g.fillTriangle(x - 5, y - 2, x + 5, y - 2, x, y - (ripe ? 15 : 10));
    g.fillTriangle(x - 8, y - 3, x - 1, y - 3, x - 6, y - 11);
    g.fillTriangle(x + 1, y - 3, x + 8, y - 3, x + 6, y - 11);
    if (ripe) { g.fillStyle(0xfb8c00); g.fillEllipse(x, y + 1, 9, 7); }
  } else if (crop === 2) {                             // Sonnenblume
    const h = ripe ? 21 : 12;
    g.lineStyle(2.5, 0x43a047); g.lineBetween(x, y + 2, x, y - h);
    g.fillStyle(0x66bb6a); g.fillEllipse(x + 4, y - h / 2, 9, 4);
    if (ripe) {
      g.fillStyle(0xfdd835);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.fillCircle(x + Math.cos(a) * 5, y - h + Math.sin(a) * 5, 2.8); }
      g.fillStyle(0x6d4c41); g.fillCircle(x, y - h, 3.6);
    } else {
      g.fillStyle(0x9ccc65); g.fillCircle(x, y - h, 3);
    }
  } else {                                             // Kürbis
    g.fillStyle(0x43a047); g.fillEllipse(x - 5, y - 2, 11, 5); g.fillEllipse(x + 5, y - 3, 10, 5);
    g.fillStyle(ripe ? 0xf57c00 : 0x9ccc65);
    g.fillEllipse(x, y - 1, ripe ? 16 : 9, ripe ? 12 : 7);
    if (ripe) {
      g.lineStyle(1, 0xe65100, 0.7); g.lineBetween(x, y - 6, x, y + 4);
      g.fillStyle(0x558b2f); g.fillRect(x - 1, y - 9, 2.5, 4);
    }
  }
}

Object.assign(EXTRA_PAINTERS, {
  beet(g, level) {
    g.fillStyle(0x000000, 0.10); g.fillEllipse(0, 44, 104, 10);
    g.fillStyle(0x8d6e63); g.fillRoundedRect(-46, -30, 92, 72, 8);        // Holzrahmen
    g.fillStyle(0x6d4c41); g.fillRoundedRect(-41, -25, 82, 62, 5);        // Erde
    g.fillStyle(0x5d4037);
    for (const y of [-10, 8, 26]) g.fillRoundedRect(-37, y - 2, 74, 5, 2); // Furchen

    const crop = Math.floor(level / 10), stage = level % 10;
    if (!crop) return;
    for (const y of [-10, 8, 26]) {
      for (const x of [-27, -9, 9, 27]) paintCrop(g, crop, stage, x, y);
    }
  },
});
