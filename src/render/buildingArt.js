/* ══════════════════════════════════════
   Gebäude — neue Zeichnungen

   Jedes Gebäude hat eine eigene Form: der Hühnerstall steht auf Stelzen,
   die Scheune hat ein Knickdach, der Pferdestall Halbtüren. Hofladen,
   Café und Bauernladen wachsen sichtbar mit ihrer Ausbaustufe.

   Gezeichnet wird um den Punkt (0, 0) in einem Feld von 128 × 128; der
   Boden liegt bei y = 42. Die Maler ersetzen die alten einfachen Häuser
   aus buildingGraphics.js (dort als EXTRA_PAINTERS eingetragen).
   ══════════════════════════════════════ */

import { EXTRA_PAINTERS } from './buildingGraphics.js';

export const BA_OUTLINE = 0x4e342e;
export const BA_GROUND = 42;

// Dunklere oder hellere Variante einer Farbe
export function baShade(color, factor) {
  const ch = shift => Math.max(0, Math.min(255, Math.round(((color >> shift) & 0xff) * factor)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

export const BA = {
  shadow(g, w = 100, y = BA_GROUND + 3) {
    g.fillStyle(0x000000, 0.14); g.fillEllipse(0, y, w, 11);
  },

  // Wand: planks 'v' senkrechte Bretter, 'h' waagerechte, 'stone' Steine, '' glatt
  wall(g, x, top, halfW, bottom, color, planks = 'v') {
    g.fillStyle(color); g.fillRect(x - halfW, top, halfW * 2, bottom - top);
    g.fillStyle(0x000000, 0.07); g.fillRect(x, top, halfW, bottom - top);              // rechte Hälfte im Schatten
    g.lineStyle(1, baShade(color, 0.76), 0.6);
    if (planks === 'v') for (let px = x - halfW + 8; px < x + halfW; px += 8) g.lineBetween(px, top, px, bottom);
    if (planks === 'h') for (let py = top + 7; py < bottom; py += 7) g.lineBetween(x - halfW, py, x + halfW, py);
    if (planks === 'stone') {
      let odd = false;
      for (let py = top + 8; py < bottom; py += 8) {
        g.lineBetween(x - halfW, py, x + halfW, py);
        for (let px = x - halfW + (odd ? 7 : 14); px < x + halfW; px += 14) g.lineBetween(px, py - 8, px, py);
        odd = !odd;
      }
    }
    g.fillStyle(baShade(color, 0.68)); g.fillRect(x - halfW, bottom - 4, halfW * 2, 4);  // Sockel
    g.lineStyle(1.5, BA_OUTLINE, 0.55); g.strokeRect(x - halfW, top, halfW * 2, bottom - top);
  },

  // Giebeldach von vorn: Dreieck, links im Licht, dunkle Kanten
  gable(g, x, baseY, halfW, peakY, color, over = 6) {
    g.fillStyle(color); g.fillTriangle(x - halfW - over, baseY, x + halfW + over, baseY, x, peakY);
    g.fillStyle(0xffffff, 0.16); g.fillTriangle(x - halfW - over, baseY, x, baseY, x, peakY);
    g.lineStyle(3, baShade(color, 0.7));
    g.lineBetween(x - halfW - over, baseY, x, peakY); g.lineBetween(x + halfW + over, baseY, x, peakY);
    g.lineStyle(2, baShade(color, 0.58)); g.lineBetween(x - halfW - over, baseY, x + halfW + over, baseY);
  },

  // Flaches Dach von vorn: Trapez mit Schindel-Reihen
  slab(g, x, baseY, halfW, topY, color, over = 6, inset = 10) {
    g.fillStyle(color);
    g.fillPoints([{ x: x - halfW - over, y: baseY }, { x: x + halfW + over, y: baseY }, { x: x + halfW - inset, y: topY }, { x: x - halfW + inset, y: topY }], true);
    g.lineStyle(1, baShade(color, 0.74), 0.7);
    for (let y = baseY - 6; y > topY + 2; y -= 6) {
      const t = (baseY - y) / (baseY - topY);
      const half = halfW + over - (over + inset) * t;
      g.lineBetween(x - half, y, x + half, y);
    }
    g.fillStyle(0xffffff, 0.2); g.fillRect(x - halfW + inset, topY, (halfW - inset) * 2, 2.5);
    g.lineStyle(2, baShade(color, 0.58)); g.lineBetween(x - halfW - over, baseY, x + halfW + over, baseY);
  },

  // Tür: arch runder Bogen, cross weißes Kreuz (Stalltür), open dunkle Öffnung
  door(g, x, bottom, w, h, color, { arch = false, cross = false, open = false } = {}) {
    const top = bottom - h;
    g.fillStyle(open ? 0x3e2723 : color);
    if (arch) g.fillRoundedRect(x - w / 2, top, w, h, { tl: w / 2, tr: w / 2, bl: 0, br: 0 });
    else g.fillRect(x - w / 2, top, w, h);
    if (!open) {
      g.lineStyle(1.5, baShade(color, 0.6), 0.9);
      if (arch) g.strokeRoundedRect(x - w / 2, top, w, h, { tl: w / 2, tr: w / 2, bl: 0, br: 0 });
      else g.strokeRect(x - w / 2, top, w, h);
      if (cross) {
        g.lineStyle(2, 0xfff8e1, 0.95);
        g.strokeRect(x - w / 2 + 1.5, top + 1.5, w - 3, h - 3);
        g.lineBetween(x - w / 2 + 2, top + 2, x + w / 2 - 2, bottom - 2); g.lineBetween(x + w / 2 - 2, top + 2, x - w / 2 + 2, bottom - 2);
      } else {
        g.fillStyle(0xffc107); g.fillCircle(x + w / 2 - 4, bottom - h * 0.45, 1.6);    // Türknauf
      }
    }
  },

  window(g, x, y, w = 12, h = 12, shutters = null) {
    if (shutters !== null) { g.fillStyle(shutters); g.fillRect(x - 4, y, 4, h); g.fillRect(x + w, y, 4, h); }
    g.fillStyle(0xbfe3ff); g.fillRect(x, y, w, h);
    g.fillStyle(0xffffff, 0.5); g.fillTriangle(x, y, x + w * 0.6, y, x, y + h * 0.6);
    g.lineStyle(1.5, 0xfff8e1); g.strokeRect(x, y, w, h);
    g.lineBetween(x + w / 2, y, x + w / 2, y + h); g.lineBetween(x, y + h / 2, x + w, y + h / 2);
  },

  hay(g, x, y, s = 1) {
    g.fillStyle(0xe6b84a); g.fillRoundedRect(x - 9 * s, y - 10 * s, 18 * s, 10 * s, 3);
    g.lineStyle(1, 0xb8860b, 0.7);
    g.lineBetween(x - 3 * s, y - 10 * s, x - 3 * s, y); g.lineBetween(x + 3 * s, y - 10 * s, x + 3 * s, y);
  },

  // Gestreifte Markise: Streifen in zwei Farben, unten gewellt
  awning(g, x, y, halfW, h, a, b = 0xffffff) {
    const stripes = Math.max(4, Math.round(halfW / 5));
    const sw = (halfW * 2) / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle(i % 2 === 0 ? a : b);
      g.fillRect(x - halfW + i * sw, y, sw + 0.5, h);
      g.fillCircle(x - halfW + i * sw + sw / 2, y + h, sw / 2);
    }
    g.lineStyle(1.5, baShade(a, 0.7)); g.lineBetween(x - halfW, y, x + halfW, y);
  },

  // Rundes Schild; das Zeichen darauf malt der Aufrufer
  sign(g, x, y, r = 10, color = 0xfff8e1) {
    g.fillStyle(BA_OUTLINE); g.fillCircle(x, y, r + 1.5);
    g.fillStyle(color); g.fillCircle(x, y, r);
  },

  // Kiste mit Obst oder Gemüse in einer Farbe
  crate(g, x, y, color) {
    g.fillStyle(0xa1887f); g.fillRect(x - 8, y - 7, 16, 7);
    g.lineStyle(1, 0x6d4c41, 0.8); g.strokeRect(x - 8, y - 7, 16, 7);
    g.fillStyle(color); g.fillCircle(x - 4, y - 8, 3); g.fillCircle(x + 1, y - 9, 3); g.fillCircle(x + 5, y - 8, 3);
  },

  // Weißer Koppelzaun zwischen zwei Punkten auf Höhe y
  fence(g, x1, x2, y, color = 0xffffff) {
    g.lineStyle(2.5, color); g.lineBetween(x1, y - 8, x2, y - 8); g.lineBetween(x1, y - 3, x2, y - 3);
    g.fillStyle(color);
    for (let x = x1; x <= x2 + 0.5; x += (x2 - x1) / Math.max(1, Math.round((x2 - x1) / 16))) g.fillRect(x - 1.5, y - 12, 3, 13);
  },

  chimney(g, x, y, color = 0x8d6e63) {
    g.fillStyle(color); g.fillRect(x - 4, y - 14, 8, 14);
    g.fillStyle(baShade(color, 0.7)); g.fillRect(x - 5, y - 16, 10, 3);
    g.fillStyle(0xffffff, 0.7); g.fillCircle(x + 2, y - 22, 4); g.fillCircle(x + 6, y - 29, 3);
  },
};

Object.assign(EXTRA_PAINTERS, {
  /* ─── Ställe ─── */

  // Hühnerstall auf Stelzen mit Hühnerleiter
  huehnerstall(g) {
    BA.shadow(g, 84);
    g.fillStyle(0x6d4c41); g.fillRect(-24, 26, 4, 16); g.fillRect(14, 26, 4, 16);          // Stelzen
    BA.wall(g, -3, -4, 27, 28, 0xe8c9a0, 'h');
    BA.gable(g, -3, -4, 27, -34, 0xb5462f);
    g.fillStyle(0x3e2723); g.fillCircle(-6, 14, 8); g.fillRect(-14, 14, 16, 12);           // Schlupfloch
    BA.window(g, 8, 2, 10, 9);
    g.fillStyle(0xa1887f);                                                                 // Leiter
    g.fillPoints([{ x: -2, y: 26 }, { x: 6, y: 26 }, { x: 30, y: 42 }, { x: 22, y: 42 }], true);
    g.lineStyle(1.5, 0x6d4c41); for (let i = 1; i < 5; i++) g.lineBetween(-2 + i * 5.2, 26 + i * 3.4, 6 + i * 5.2, 26 + i * 3.4);
    g.fillStyle(0xfff8e1); g.fillEllipse(-30, 40, 7, 9);                                   // ein Ei
  },

  hundehuette(g) {
    BA.shadow(g, 70);
    BA.wall(g, 0, 8, 22, BA_GROUND, 0xcd853f, 'v');
    BA.gable(g, 0, 8, 22, -18, 0x8b4513);
    BA.door(g, 0, BA_GROUND, 18, 24, 0x3e2723, { arch: true, open: true });
    g.fillStyle(0xfff8e1); g.fillRoundedRect(-9, -2, 18, 6, 3);                            // Namensschild: ein Knochen
    g.fillCircle(-9, -1, 3); g.fillCircle(-9, 3, 3); g.fillCircle(9, -1, 3); g.fillCircle(9, 3, 3);
    g.fillStyle(0xe53935); g.fillRoundedRect(26, 36, 14, 6, 2);                            // Napf
    g.fillStyle(0x8d6e63); g.fillEllipse(33, 36, 11, 3.5);
  },

  schweinestall(g) {
    BA.shadow(g, 104);
    g.fillStyle(0x795548); g.fillEllipse(-28, 42, 34, 10);                                 // Schlamm
    g.fillStyle(0x8d6e63, 0.8); g.fillEllipse(-32, 41, 16, 5);
    BA.wall(g, 4, 6, 38, BA_GROUND, 0xd7b899, 'v');
    BA.slab(g, 4, 6, 38, -14, 0xa0522d);
    BA.door(g, 4, BA_GROUND, 26, 22, 0x3e2723, { open: true });
    g.fillStyle(0x6d4c41); g.fillRect(28, 34, 16, 6);                                      // Trog
    g.fillStyle(0xffe082); g.fillRect(29, 33, 14, 3);
  },

  // Scheune: rot, Knickdach, weißes Kreuztor, Heuboden
  scheune(g) {
    BA.shadow(g, 108);
    BA.wall(g, 0, -4, 40, BA_GROUND, 0xc0392b, 'v');
    g.fillStyle(0xc0392b);                                                                 // Giebelwand unter dem Dach
    g.fillPoints([{ x: -40, y: -4 }, { x: 40, y: -4 }, { x: 26, y: -24 }, { x: 0, y: -38 }, { x: -26, y: -24 }], true);
    g.fillStyle(0x7b1f1f);                                                                 // Knickdach
    g.fillPoints([{ x: -47, y: -2 }, { x: -29, y: -27 }, { x: 0, y: -44 }, { x: 29, y: -27 }, { x: 47, y: -2 }, { x: 40, y: -4 }, { x: 26, y: -24 }, { x: 0, y: -38 }, { x: -26, y: -24 }, { x: -40, y: -4 }], true);
    g.lineStyle(1.5, 0xfff8e1, 0.9);
    g.strokePoints([{ x: -40, y: -4 }, { x: -26, y: -24 }, { x: 0, y: -38 }, { x: 26, y: -24 }, { x: 40, y: -4 }], false);
    g.fillStyle(0x3e2723); g.fillRect(-8, -26, 16, 14);                                    // Heuboden-Luke
    g.fillStyle(0xe6b84a); g.fillEllipse(0, -13, 18, 7);
    g.lineStyle(1.5, 0xfff8e1); g.strokeRect(-8, -26, 16, 14);
    BA.door(g, -10, BA_GROUND, 20, 30, 0xa93226, { cross: true });
    BA.door(g, 10, BA_GROUND, 20, 30, 0xa93226, { cross: true });
    BA.hay(g, 36, BA_GROUND, 0.9);
  },

  schafstall(g) {
    BA.shadow(g, 100);
    BA.wall(g, 0, 4, 38, BA_GROUND, 0xdeb887, 'h');
    BA.slab(g, 0, 4, 38, -16, 0x7d8a6b);
    BA.door(g, 0, BA_GROUND, 34, 24, 0x3e2723, { open: true });
    BA.fence(g, -17, 17, BA_GROUND, 0xa1887f);
    g.fillStyle(0xffffff); g.fillCircle(-30, -2, 5); g.fillCircle(-25, -4, 5); g.fillCircle(-27, 2, 5);   // Wollknäuel als Schild
  },

  // Pferdestall: zwei Boxen mit Halbtüren, Hufeisen über der Mitte
  pferdestall(g) {
    BA.shadow(g, 108);
    BA.wall(g, 0, 2, 42, BA_GROUND, 0xa0683c, 'v');
    BA.slab(g, 0, 2, 42, -20, 0x4a2c17);
    for (const x of [-20, 20]) {
      g.fillStyle(0x2d1a10); g.fillRect(x - 13, 10, 26, 16);                               // obere Hälfte offen
      BA.door(g, x, BA_GROUND, 26, 16, 0x8b5a2b, { cross: true });
      g.lineStyle(1.5, 0xfff8e1, 0.8); g.strokeRect(x - 13, 10, 26, 32);
    }
    BA.sign(g, 0, -4, 9, 0xfff8e1);
    g.lineStyle(3, 0x607d8b); g.beginPath(); g.arc(0, -4, 5, Math.PI * 0.15, Math.PI * 0.85, true); g.strokePath();   // Hufeisen
  },

  // Reitplatz: Sandplatz mit weißem Zaun
  reitplatz(g) {
    g.fillStyle(0x000000, 0.1); g.fillRoundedRect(-52, -30, 104, 78, 12);
    g.fillStyle(0xe2c79a); g.fillRoundedRect(-52, -34, 104, 78, 12);
    g.fillStyle(0xd3b483); g.fillEllipse(-16, 6, 44, 20); g.fillEllipse(22, -10, 34, 14);   // Hufspuren im Sand
    BA.fence(g, -50, 50, -24);
    BA.fence(g, -50, 50, 46);
    g.fillStyle(0xffffff); g.fillRect(-52, -36, 3, 80); g.fillRect(49, -36, 3, 80);
  },

  // Springplatz: Rasen mit zwei Hindernissen
  springplatz(g) {
    g.fillStyle(0x000000, 0.1); g.fillRoundedRect(-52, -30, 104, 78, 12);
    g.fillStyle(0x8fd18a); g.fillRoundedRect(-52, -34, 104, 78, 12);
    g.fillStyle(0x7cc477); g.fillEllipse(-10, 8, 60, 22);
    BA.fence(g, -50, 50, -24);
    BA.fence(g, -50, 50, 46);
    g.fillStyle(0xffffff); g.fillRect(-52, -36, 3, 80); g.fillRect(49, -36, 3, 80);
    for (const [x, y] of [[-22, 8], [20, 26]]) {                                           // Hindernisse
      g.fillStyle(0xfff8e1); g.fillRect(x - 15, y - 16, 4, 18); g.fillRect(x + 11, y - 16, 4, 18);
      for (let i = 0; i < 5; i++) { g.fillStyle(i % 2 ? 0xffffff : 0xe53935); g.fillRect(x - 11 + i * 4.4, y - 11, 4.4, 4); }
      for (let i = 0; i < 5; i++) { g.fillStyle(i % 2 ? 0x1e88e5 : 0xffffff); g.fillRect(x - 11 + i * 4.4, y - 4, 4.4, 4); }
    }
  },

  // Ziegenstall mit Kletterturm
  ziegenstall(g) {
    BA.shadow(g, 100);
    BA.wall(g, 8, 4, 30, BA_GROUND, 0xbdb76b, 'v');
    BA.gable(g, 8, 4, 30, -26, 0x6b6b2a);
    BA.door(g, 8, BA_GROUND, 20, 26, 0x5d4037, { arch: true });
    g.fillStyle(0x8d6e63);                                                                 // Kletterturm links
    g.fillRect(-42, 14, 3, 28); g.fillRect(-27, 14, 3, 28); g.fillRect(-45, 12, 24, 4);
    g.fillPoints([{ x: -24, y: 16 }, { x: -20, y: 16 }, { x: -12, y: 42 }, { x: -16, y: 42 }], true);
    g.fillRect(-41, 26, 15, 3);
  },

  // Katzenhütte: Dach mit Ohren, rundes Tor, Kratzbaum
  katzenhuette(g) {
    BA.shadow(g, 84);
    BA.wall(g, -6, 6, 24, BA_GROUND, 0xffc1cc, '');
    BA.gable(g, -6, 6, 24, -20, 0xec6f96);
    g.fillStyle(0xec6f96); g.fillTriangle(-26, -2, -16, -2, -22, -18); g.fillTriangle(4, -2, 14, -2, 10, -18);     // Ohren
    g.fillStyle(0xffc1cc); g.fillTriangle(-24, -3, -18, -3, -22, -13); g.fillTriangle(6, -3, 12, -3, 10, -13);
    g.fillStyle(0x3e2723); g.fillCircle(-6, 28, 11);
    g.fillStyle(0xc2a878); g.fillRect(28, 8, 6, 34);                                       // Kratzbaum
    g.lineStyle(1, 0x8d6e63, 0.8); for (let y = 12; y < 42; y += 4) g.lineBetween(28, y, 34, y);
    g.fillStyle(0x8d6e63); g.fillRoundedRect(20, 4, 22, 6, 2); g.fillRoundedRect(22, 40, 18, 4, 1);
    g.fillStyle(0x42a5f5); g.fillCircle(18, 38, 5);                                        // Wollknäuel
    g.lineStyle(1, 0x1565c0); g.strokeCircle(18, 38, 5); g.lineBetween(14, 36, 22, 40);
  },

  // Pinguingehege: Iglu, Eisschollen, Wasserbecken
  pinguingehege(g) {
    g.fillStyle(0x000000, 0.1); g.fillEllipse(0, 46, 108, 12);
    g.fillStyle(0xe3f2fd); g.fillEllipse(0, 34, 108, 28);                                  // Eisfläche
    g.fillStyle(0x42a5f5); g.fillEllipse(-24, 36, 44, 14);                                 // Becken
    g.fillStyle(0x90caf9, 0.8); g.fillEllipse(-30, 34, 18, 5);
    g.fillStyle(0xffffff); g.slice(14, 26, 30, Math.PI, 0, false); g.fillPath();           // Iglu
    g.lineStyle(1, 0x90caf9, 0.9);
    g.beginPath(); g.arc(14, 26, 30, Math.PI, 0, false); g.strokePath();
    g.beginPath(); g.arc(14, 26, 20, Math.PI, 0, false); g.strokePath();
    for (const a of [0.25, 0.5, 0.75]) g.lineBetween(14 + Math.cos(Math.PI * (1 + a)) * 20, 26 + Math.sin(Math.PI * (1 + a)) * 20, 14 + Math.cos(Math.PI * (1 + a)) * 30, 26 + Math.sin(Math.PI * (1 + a)) * 30);
    g.fillStyle(0x1a237e); g.fillRoundedRect(6, 10, 16, 16, { tl: 8, tr: 8, bl: 0, br: 0 });
    g.fillStyle(0xffffff); g.fillEllipse(-42, 26, 12, 5); g.fillEllipse(40, 40, 14, 5);    // Schollen
  },

  // Futterspeicher: Silo mit Leiter, daneben Säcke
  futterspeicher(g) {
    BA.shadow(g, 76);
    g.fillStyle(0x9aa7ad); g.fillRect(-16, -22, 32, 64);
    g.fillStyle(0xffffff, 0.22); g.fillRect(-16, -22, 9, 64);
    g.fillStyle(0x000000, 0.1); g.fillRect(6, -22, 10, 64);
    g.lineStyle(1.5, 0x6f7c82); for (let y = -12; y < 42; y += 11) g.lineBetween(-16, y, 16, y);
    g.fillStyle(0xc62828); g.slice(0, -22, 16, Math.PI, 0, false); g.fillPath();           // Kuppel
    g.fillStyle(0xffffff, 0.2); g.slice(0, -22, 16, Math.PI, Math.PI * 1.5, false); g.fillPath();
    g.lineStyle(1.5, 0x455a64); g.lineBetween(9, -20, 9, 42); g.lineBetween(14, -20, 14, 42);
    for (let y = -16; y < 42; y += 6) g.lineBetween(9, y, 14, y);
    g.fillStyle(0xd7c4a0); g.fillRoundedRect(-38, 28, 16, 14, 4); g.fillRoundedRect(-30, 20, 16, 14, 4);   // Säcke
    g.lineStyle(1, 0x8d6e63, 0.7); g.strokeRoundedRect(-38, 28, 16, 14, 4); g.strokeRoundedRect(-30, 20, 16, 14, 4);
  },

  // Kaninchenstall: Kasten auf Beinen mit Gitter
  kaninchenstall(g) {
    BA.shadow(g, 92);
    g.fillStyle(0x6d4c41); g.fillRect(-32, 30, 4, 12); g.fillRect(28, 30, 4, 12);
    BA.wall(g, 0, 6, 34, 32, 0xf5deb3, '');
    g.fillStyle(0x3e2723); g.fillRect(-28, 11, 30, 17);                                    // Gitter-Seite
    g.lineStyle(1, 0xcfd8dc, 0.9);
    for (let x = -24; x < 2; x += 5) g.lineBetween(x, 11, x, 28);
    for (let y = 16; y < 28; y += 5) g.lineBetween(-28, y, 2, y);
    BA.door(g, 17, 32, 18, 20, 0xd2691e);
    BA.slab(g, 0, 6, 34, -8, 0xb5651d, 5, 6);
    g.fillStyle(0xfb8c00); g.fillTriangle(34, 40, 44, 36, 36, 34);                         // Karotte
    g.fillStyle(0x43a047); g.fillTriangle(34, 34, 32, 28, 38, 32);
  },

  // Eselstall: Steinmauer, Strohdach
  eselstall(g) {
    BA.shadow(g, 100);
    BA.wall(g, 0, 4, 36, BA_GROUND, 0xc9bca6, 'stone');
    BA.slab(g, 0, 4, 36, -20, 0xd4a93a, 8, 14);
    g.lineStyle(1, 0x9c7a1e, 0.6); for (let x = -36; x < 40; x += 6) g.lineBetween(x, 4, x + 2, 8);   // Stroh-Fransen
    BA.door(g, -8, BA_GROUND, 22, 28, 0x3e2723, { arch: true, open: true });
    BA.window(g, 14, 14, 11, 10);
    BA.hay(g, 34, BA_GROUND);
  },

  // Lamastall: heller Lehm, flaches Dach mit buntem Band
  lamastall(g) {
    BA.shadow(g, 100);
    BA.wall(g, 0, 0, 36, BA_GROUND, 0xecdcc0, '');
    g.fillStyle(0xb8860b); g.fillRect(-40, -6, 80, 8);
    const band = [0xe53935, 0xfdd835, 0x00897b, 0xfdd835];
    for (let i = 0; i < 12; i++) { g.fillStyle(band[i % 4]); g.fillTriangle(-36 + i * 6, 8, -30 + i * 6, 8, -33 + i * 6, 2); }
    BA.door(g, 0, BA_GROUND, 22, 28, 0x3e2723, { arch: true, open: true });
    BA.window(g, -30, 16, 10, 10, 0x00897b);
    BA.window(g, 20, 16, 10, 10, 0x00897b);
  },

  // Alpakastall: warmes Holz, Wimpelkette
  alpakastall(g) {
    BA.shadow(g, 100);
    BA.wall(g, 0, 4, 36, BA_GROUND, 0xe7cdb0, 'h');
    BA.gable(g, 0, 4, 36, -28, 0x2a9d8f);
    BA.door(g, 0, BA_GROUND, 24, 26, 0x3e2723, { open: true });
    g.lineStyle(1, 0x5d4037); g.lineBetween(-36, 8, 36, 8);
    const flags = [0xe76f51, 0xf4a261, 0xe9c46a, 0x2a9d8f, 0xe76f51, 0xf4a261, 0xe9c46a];
    flags.forEach((color, i) => { g.fillStyle(color); g.fillTriangle(-34 + i * 10, 8, -26 + i * 10, 8, -30 + i * 10, 15); });
    g.fillStyle(0xfff8e1); g.fillCircle(0, -8, 6);                                         // Giebelfenster
    g.lineStyle(1.5, 0x1f7a70); g.strokeCircle(0, -8, 6);
  },

  /* ─── Läden: wachsen mit der Ausbaustufe ─── */

  // Stufe 1 Marktstand · 2 Hofladen · 3 Bio-Hofladen
  hofladen(g, level) {
    BA.shadow(g, 104);
    if (level <= 1) {
      g.fillStyle(0x8d6e63); g.fillRect(-34, 0, 4, 42); g.fillRect(30, 0, 4, 42);            // Pfosten
      g.fillStyle(0xa1887f); g.fillRect(-36, 22, 72, 8); g.fillStyle(0x8d6e63); g.fillRect(-36, 30, 72, 12);
      BA.awning(g, 0, -6, 40, 12, 0x24a56a);
      BA.crate(g, -20, 22, 0xe53935); BA.crate(g, 0, 22, 0xfdd835); BA.crate(g, 20, 22, 0xfb8c00);
      return;
    }
    const w = level >= 3 ? 42 : 36;
    BA.wall(g, 0, -2, w, BA_GROUND, level >= 3 ? 0xfff3d6 : 0xf5e6c4, 'h');
    BA.gable(g, 0, -2, w, level >= 3 ? -38 : -30, 0x2e7d32);
    BA.door(g, 0, BA_GROUND, 18, 26, 0x6d4c41, { arch: true });
    BA.window(g, -w + 8, 12, 14, 14);
    BA.window(g, w - 22, 12, 14, 14);
    BA.awning(g, 0, 4, w - 2, 7, 0x24a56a);
    BA.crate(g, -w + 12, BA_GROUND, 0xe53935); BA.crate(g, w - 12, BA_GROUND, 0xfb8c00);
    BA.sign(g, 0, -14, 9, 0xfff8e1);
    g.fillStyle(0xe53935); g.fillCircle(0, -13, 4.5); g.fillStyle(0x43a047); g.fillRect(-0.8, -20, 1.6, 4);   // Apfel
    if (level >= 3) { g.fillStyle(0xe91e63); for (const x of [-34, -28, 28, 34]) g.fillCircle(x, 10, 2.5); }  // Blumenkästen
  },

  // Stufe 1 Imbissbude · 2 Hofcafé · 3 Bauernrestaurant
  cafe(g, level) {
    BA.shadow(g, 108);
    const umbrella = (x, color) => {
      g.fillStyle(0x8d6e63); g.fillRect(x - 1, 18, 2, 24);
      g.fillStyle(color); g.slice(x, 20, 13, Math.PI, 0, false); g.fillPath();
      g.fillStyle(0xfff8e1); g.fillRect(x - 8, 34, 16, 3);
    };
    if (level <= 1) {
      BA.wall(g, 0, 6, 28, BA_GROUND, 0xfff3d6, '');
      g.fillStyle(0x3e2723); g.fillRect(-20, 14, 40, 14);                                   // Theke
      g.fillStyle(0xa1887f); g.fillRect(-24, 26, 48, 4);
      BA.awning(g, 0, 2, 32, 9, 0xe53935);
      BA.slab(g, 0, 4, 28, -8, 0xc62828, 4, 6);
    } else {
      const w = level >= 3 ? 34 : 28, x = level >= 3 ? -6 : -10;
      BA.wall(g, x, -2, w, BA_GROUND, 0xfff3d6, 'h');
      BA.gable(g, x, -2, w, level >= 3 ? -36 : -30, 0xc0392b);
      BA.door(g, x, BA_GROUND, 16, 26, 0x6d4c41, { arch: true });
      BA.window(g, x - w + 8, 12, 13, 13, 0x2e7d32);
      if (level >= 3) BA.window(g, x + w - 21, 12, 13, 13, 0x2e7d32);
      BA.awning(g, x, 4, w - 2, 6, 0xe53935);
      BA.chimney(g, x + w - 12, -16);
      umbrella(x + w + 12, 0xfdd835);
      if (level >= 3) umbrella(x - w - 6, 0x42a5f5);
    }
    const sx = level <= 1 ? 0 : (level >= 3 ? -6 : -10);
    BA.sign(g, sx, level <= 1 ? -16 : -14, 9, 0xfff8e1);                                    // Tasse
    g.fillStyle(0x6d4c41); g.fillRoundedRect(sx - 5, (level <= 1 ? -16 : -14) - 3, 9, 7, 2);
    g.lineStyle(1.5, 0x6d4c41); g.strokeCircle(sx + 5, level <= 1 ? -15.5 : -13.5, 2.5);
  },

  // Stufe 1 Marktstand · 2 Dorfladen · 3 Bio-Feinkost
  bauernladen(g, level) {
    BA.shadow(g, 106);
    const w = level >= 3 ? 42 : level === 2 ? 38 : 32;
    BA.wall(g, 0, level >= 2 ? -6 : 2, w, BA_GROUND, 0xfffacd, 'h');
    BA.slab(g, 0, level >= 2 ? -6 : 2, w, level >= 3 ? -34 : level === 2 ? -28 : -18, 0x1b7a4b);
    BA.door(g, 0, BA_GROUND, 18, 24, 0x5d4037);
    BA.window(g, -w + 7, 14, 16, 14);
    BA.window(g, w - 23, 14, 16, 14);
    if (level >= 2) { BA.window(g, -w + 9, -2, 10, 9); BA.window(g, w - 19, -2, 10, 9); }
    BA.awning(g, 0, 8, w - 4, 5, 0xf9a825);
    g.fillStyle(0x8d6e63); g.fillEllipse(-w + 10, 40, 14, 6); g.fillEllipse(w - 10, 40, 14, 6);   // Körbe
    g.fillStyle(0xe53935); g.fillCircle(-w + 8, 37, 3); g.fillStyle(0xfdd835); g.fillCircle(-w + 13, 37, 3);
    g.fillStyle(0x7cb342); g.fillCircle(w - 12, 37, 3); g.fillStyle(0xfb8c00); g.fillCircle(w - 7, 37, 3);
    if (level >= 3) { g.fillStyle(0xfff8e1); g.fillRoundedRect(-16, -22, 32, 9, 3); g.fillStyle(0x1b7a4b); g.fillRoundedRect(-12, -20, 24, 5, 2); }
  },

  /* ─── Forschungs-Gebäude ─── */

  tierarzt(g) {
    BA.shadow(g, 96);
    BA.wall(g, 0, 0, 34, BA_GROUND, 0xffffff, '');
    BA.slab(g, 0, 0, 34, -20, 0xe53935);
    BA.door(g, 0, BA_GROUND, 18, 26, 0x90caf9);
    BA.window(g, -28, 12, 12, 12); BA.window(g, 16, 12, 12, 12);
    BA.sign(g, 0, -10, 10, 0xffffff);
    g.fillStyle(0xe53935); g.fillRect(-2.5, -17, 5, 14); g.fillRect(-7, -12.5, 14, 5);       // rotes Kreuz
  },

  // Brutkasten: Glashaus mit Wärmelampe und Eiern
  brutkasten(g) {
    BA.shadow(g, 80);
    g.fillStyle(0xffe082, 0.45); g.fillCircle(0, 12, 30);                                    // Wärmeschein
    g.fillStyle(0xfff8e1); g.fillRoundedRect(-26, 0, 52, 42, 6);
    g.fillStyle(0xbfe3ff, 0.8); g.fillRoundedRect(-21, 5, 42, 24, 4);
    g.lineStyle(1.5, 0xd4a76a); g.strokeRoundedRect(-26, 0, 52, 42, 6); g.strokeRoundedRect(-21, 5, 42, 24, 4);
    g.fillStyle(0xfffdf5); for (const x of [-11, 0, 11]) g.fillEllipse(x, 21, 8, 11);         // Eier
    g.fillStyle(0xe6b84a); g.fillRect(-21, 26, 42, 4);
    g.fillStyle(0xff7043); g.fillRect(-3, -6, 6, 8); g.fillStyle(0xffeb3b); g.fillCircle(0, 4, 3);   // Lampe
    g.fillStyle(0xd4a76a); g.fillRect(-14, 33, 28, 5);
  },

  // Auto-Fütterung: Trichter auf Beinen mit Rohr und Zahnrad
  auto_fuetterung(g) {
    BA.shadow(g, 84);
    g.fillStyle(0x607d8b); g.fillRect(-22, 14, 4, 28); g.fillRect(18, 14, 4, 28);
    g.fillStyle(0xb0bec5); g.fillPoints([{ x: -28, y: -20 }, { x: 28, y: -20 }, { x: 10, y: 16 }, { x: -10, y: 16 }], true);
    g.fillStyle(0xffffff, 0.25); g.fillPoints([{ x: -28, y: -20 }, { x: -12, y: -20 }, { x: -4, y: 16 }, { x: -10, y: 16 }], true);
    g.lineStyle(1.5, 0x607d8b); g.strokePoints([{ x: -28, y: -20 }, { x: 28, y: -20 }, { x: 10, y: 16 }, { x: -10, y: 16 }], true);
    g.fillStyle(0xe6b84a); g.fillEllipse(0, -20, 50, 8);                                     // Futter im Trichter
    g.fillStyle(0x78909c); g.fillRect(-5, 16, 10, 12); g.fillRect(-5, 26, 32, 6);            // Rohr
    g.fillStyle(0xe6b84a); g.fillEllipse(34, 38, 16, 6);
    g.fillStyle(0x455a64); g.fillCircle(-26, 30, 9);                                         // Zahnrad
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.fillRect(-26 + Math.cos(a) * 10 - 2, 30 + Math.sin(a) * 10 - 2, 4, 4); }
    g.fillStyle(0xb0bec5); g.fillCircle(-26, 30, 3.5);
  },

  marketing_buero(g) {
    BA.shadow(g, 96);
    BA.wall(g, -6, 2, 30, BA_GROUND, 0xe3f2fd, '');
    BA.slab(g, -6, 2, 30, -16, 0x1565c0);
    BA.door(g, -6, BA_GROUND, 16, 24, 0x1565c0);
    BA.window(g, -30, 12, 11, 11); BA.window(g, 8, 12, 11, 11);
    g.fillStyle(0x8d6e63); g.fillRect(34, 8, 3, 34);                                         // Werbetafel
    g.fillStyle(0xfff8e1); g.fillRoundedRect(22, -10, 28, 20, 3);
    g.lineStyle(1.5, 0x8d6e63); g.strokeRoundedRect(22, -10, 28, 20, 3);
    g.fillStyle(0xff7043); g.fillTriangle(28, 0, 40, -6, 40, 6); g.fillRect(26, -2, 4, 4);   // Megafon
    g.lineStyle(1.5, 0xff7043); g.lineBetween(43, -4, 46, -6); g.lineBetween(43, 0, 47, 0); g.lineBetween(43, 4, 46, 6);
  },

  // Genetik-Labor: Glaskuppel mit Doppel-Spirale
  genetik_labor(g) {
    BA.shadow(g, 96);
    BA.wall(g, 0, 10, 34, BA_GROUND, 0xe8f5e9, '');
    g.fillStyle(0xbfe3ff, 0.85); g.slice(0, 10, 30, Math.PI, 0, false); g.fillPath();        // Kuppel
    g.lineStyle(1.5, 0x2e7d32);
    g.beginPath(); g.arc(0, 10, 30, Math.PI, 0, false); g.strokePath();
    g.lineBetween(0, -20, 0, 10); g.lineBetween(-21, -11, -12, 10); g.lineBetween(21, -11, 12, 10);
    BA.door(g, 0, BA_GROUND, 16, 22, 0x2e7d32);
    BA.window(g, -28, 18, 11, 11); BA.window(g, 17, 18, 11, 11);
    for (let i = 0; i < 9; i++) {                                                            // DNA-Spirale
      const y = -14 + i * 2.6, s = Math.sin(i * 0.85) * 6;
      g.fillStyle(0x7b1fa2); g.fillCircle(s, y, 1.7);
      g.fillStyle(0x00897b); g.fillCircle(-s, y, 1.7);
    }
  },

  premium_kueche(g) {
    BA.shadow(g, 96);
    BA.wall(g, 0, 2, 32, BA_GROUND, 0xfff3e0, 'h');
    BA.gable(g, 0, 2, 32, -26, 0xff8f00);
    BA.chimney(g, 18, -8, 0x8d6e63);
    BA.door(g, 0, BA_GROUND, 16, 24, 0x6d4c41, { arch: true });
    BA.window(g, -26, 12, 12, 12, 0xff8f00); BA.window(g, 14, 12, 12, 12, 0xff8f00);
    BA.sign(g, 0, -8, 9, 0xfff8e1);                                                          // Kochmütze
    g.fillStyle(0xffffff); g.fillCircle(-3, -11, 3.5); g.fillCircle(3, -11, 3.5); g.fillCircle(0, -13, 3.5); g.fillRect(-4, -9, 8, 5);
    g.lineStyle(1, 0x9e9e9e); g.strokeRect(-4, -6, 8, 2);
  },
});
