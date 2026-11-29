/* ══════════════════════════════════════
   Die Alm — Zeichnungen
   Felder der Alm (128 × 128, Ursprung links oben wie alle Land-Bilder),
   wildes Bergland, Bergkette und Felsgrat zwischen Farm und Alm.
   ══════════════════════════════════════ */

import { LAND_PAINTERS, bakeTexture, paintFir, seededRandom } from './landArt.js';

export function paintAlmRock(g, x, y, w, h) {
  g.fillStyle(0x000000, 0.12); g.fillEllipse(x, y + h * 0.35, w * 1.1, h * 0.5);
  g.fillStyle(0x8d979e); g.fillEllipse(x, y, w, h);
  g.fillStyle(0xb0bac1); g.fillEllipse(x - w * 0.12, y - h * 0.18, w * 0.6, h * 0.5);
}

Object.assign(LAND_PAINTERS, {
  // Bergwiese: helle Wiese mit Enzian, Edelweiß und ein paar Steinen
  almwiese(g) {
    const rnd = seededRandom(31);
    for (let i = 0; i < 6; i++) { g.fillStyle(0xc5e8b0, 0.5); g.fillEllipse(16 + rnd() * 96, 16 + rnd() * 96, 30, 14); }
    paintAlmRock(g, 100, 28, 18, 12); paintAlmRock(g, 24, 98, 14, 10);
    for (let i = 0; i < 16; i++) {
      const x = 12 + rnd() * 104, y = 14 + rnd() * 100;
      g.lineStyle(1.5, 0x4a9a55); g.lineBetween(x, y + 5, x, y);
      g.fillStyle([0x3f51b5, 0xffffff, 0xffeb3b, 0x3f51b5][i % 4]);
      g.fillCircle(x, y, 2.8);
      if (i % 4 === 1) { g.fillStyle(0xffeb3b); g.fillCircle(x, y, 1.1); }
    }
  },

  // Kräuterwiese: Reihen kleiner Büsche, dazwischen Lavendel
  kraeuter(g) {
    g.fillStyle(0x6d4c41, 0.35); g.fillRoundedRect(12, 14, 104, 100, 8);
    const greens = [0x558b2f, 0x7cb342, 0x33691e, 0x9ccc65];
    for (let row = 0; row < 4; row++) {
      const y = 30 + row * 24;
      for (let i = 0; i < 5; i++) {
        const x = 24 + i * 20;
        g.fillStyle(greens[(row + i) % 4]); g.fillCircle(x - 4, y, 6); g.fillCircle(x + 4, y, 6); g.fillCircle(x, y - 4, 6.5);
        if ((row + i) % 3 === 0) { g.fillStyle(0xab47bc); g.fillCircle(x - 3, y - 7, 2); g.fillCircle(x + 3, y - 8, 2); g.fillCircle(x, y - 10, 2); }
      }
    }
    g.fillStyle(0xd7ccc8); g.fillRect(14, 20, 3, 12); g.fillRect(11, 18, 9, 6);     // Schildchen
  },

  // Bergsee: tiefes Blau, Steine am Ufer, ein kleiner Steg
  bergsee(g) {
    g.fillStyle(0x90a4ae); g.fillEllipse(64, 66, 112, 92);                          // Ufer
    g.fillStyle(0x1565c0); g.fillEllipse(64, 66, 98, 78);
    g.fillStyle(0x1e88e5); g.fillEllipse(60, 60, 78, 58);
    g.fillStyle(0x64b5f6, 0.7); g.fillEllipse(50, 52, 34, 16);
    g.lineStyle(1.5, 0xffffff, 0.6); g.strokeEllipse(78, 74, 16, 7); g.strokeEllipse(78, 74, 8, 3.5);   // ein Fisch zieht Kreise
    paintAlmRock(g, 18, 46, 16, 11); paintAlmRock(g, 108, 84, 14, 10); paintAlmRock(g, 96, 30, 12, 9);
    g.fillStyle(0x8d6e63); g.fillRect(52, 92, 24, 22);                              // Steg
    g.lineStyle(1, 0x5d4037, 0.7);
    for (let y = 96; y < 114; y += 5) g.lineBetween(52, y, 76, y);
    g.fillStyle(0x5d4037); g.fillRect(50, 92, 3, 24); g.fillRect(75, 92, 3, 24);
  },

  // Almhütte: Steinsockel, Holz, breites Dach, Blumen am Balkon
  almhuette(g) {
    g.fillStyle(0x000000, 0.12); g.fillEllipse(64, 108, 104, 12);
    g.fillStyle(0x9e9e9e); g.fillRect(24, 84, 80, 22);                              // Steinsockel
    g.lineStyle(1, 0x757575, 0.6);
    for (let x = 34; x < 104; x += 14) g.lineBetween(x, 84, x, 106);
    g.lineBetween(24, 95, 104, 95);
    g.fillStyle(0x8d5a3b); g.fillRect(24, 54, 80, 32);                              // Holz
    g.lineStyle(1, 0x5d3a22, 0.5);
    for (let y = 60; y < 86; y += 6) g.lineBetween(24, y, 104, y);
    g.fillStyle(0x5d3a22); g.fillRect(20, 74, 88, 4);                               // Balkon
    g.fillStyle(0xe53935); for (let x = 26; x < 104; x += 9) g.fillCircle(x, 73, 2.6);
    g.fillStyle(0x4e342e); g.fillTriangle(12, 56, 116, 56, 64, 22);                 // Dach
    g.fillStyle(0xffffff, 0.85); g.fillTriangle(48, 33, 80, 33, 64, 22);            // Schnee auf dem First
    g.fillStyle(0x3e2723); g.fillRoundedRect(56, 86, 16, 20, { tl: 4, tr: 4, bl: 0, br: 0 });
    g.fillStyle(0xbfe3ff); g.fillRect(32, 60, 14, 11); g.fillRect(82, 60, 14, 11);
    g.fillStyle(0x2e7d32); g.fillRect(29, 60, 3, 11); g.fillRect(46, 60, 3, 11); g.fillRect(79, 60, 3, 11); g.fillRect(96, 60, 3, 11);
  },

  // Gipfelkreuz: Fels mit Schneekappe, oben das Kreuz
  gipfel(g) {
    g.fillStyle(0x000000, 0.12); g.fillEllipse(64, 112, 108, 12);
    g.fillStyle(0x78909c); g.fillTriangle(10, 112, 118, 112, 64, 34);
    g.fillStyle(0x90a4ae); g.fillTriangle(10, 112, 64, 112, 64, 34);
    g.fillStyle(0xffffff); g.fillTriangle(48, 58, 80, 58, 64, 34);
    g.fillStyle(0xeceff1); g.fillTriangle(48, 58, 56, 66, 64, 58); g.fillTriangle(64, 58, 72, 66, 80, 58);
    g.fillStyle(0x5d4037); g.fillRect(62, 10, 4, 28); g.fillRect(54, 16, 20, 4);    // Kreuz
    g.fillStyle(0xffc107); g.fillCircle(64, 18, 2.4);
  },
});

// Wildes Bergland (noch nicht gekauft): Felsen, Tannen, Schneeflecken
export function paintAlmWild(g, variant) {
  const rnd = seededRandom(300 + variant * 23);
  for (let i = 0; i < 5; i++) { g.fillStyle(0xffffff, 0.35); g.fillEllipse(14 + rnd() * 100, 14 + rnd() * 100, 30, 12); }
  const items = [];
  for (let i = 0; i < 3 + variant % 2; i++) items.push({ x: 18 + rnd() * 92, y: 36 + rnd() * 80, fir: rnd() < 0.5, s: 0.7 + rnd() * 0.35 });
  items.sort((a, b) => a.y - b.y).forEach(it => {
    if (it.fir) paintFir(g, it.x, it.y, it.s);
    else paintAlmRock(g, it.x, it.y, 26 * it.s, 17 * it.s);
  });
}

export function almWildTexture(scene, variant) {
  return bakeTexture(scene, 'almwild_' + variant, 128, 128, g => paintAlmWild(g, variant));
}

// Rahmen der Alm in Welt-Pixeln: Bergkette über der Alm und ein Felsgrat an
// der Grenze zur Farm. x0: linke Kante der Alm, top/bottom: Ober- und
// Unterkante des Rasters, width: Breite der Alm.
export function paintAlmFrame(g, x0, top, bottom, width) {
  // Bergkette (hinter dem oberen Rand)
  const peaks = [[0.14, 150, 0.36], [0.42, 200, 0.44], [0.72, 165, 0.40], [0.93, 120, 0.26]];
  for (const [at, height, span] of peaks) {
    const cx = x0 + width * at, half = width * span / 2, baseY = top + 2;
    g.fillStyle(0x78909c); g.fillTriangle(cx - half, baseY, cx + half, baseY, cx, baseY - height);
    g.fillStyle(0x90a4ae); g.fillTriangle(cx - half, baseY, cx, baseY, cx, baseY - height);
    const snow = height * 0.32, sw = half * 0.32;
    g.fillStyle(0xffffff); g.fillTriangle(cx - sw, baseY - height + snow, cx + sw, baseY - height + snow, cx, baseY - height);
  }
  // Felsgrat zwischen Farm und Alm
  const rnd = seededRandom(77);
  for (let y = top + 6; y < bottom; y += 22) {
    paintAlmRock(g, x0 + (rnd() - 0.5) * 8, y + rnd() * 6, 22 + rnd() * 10, 15 + rnd() * 6);
  }
}
