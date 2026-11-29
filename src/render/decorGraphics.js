/* ══════════════════════════════════════
   Dekoration — Zeichnungen
   Ergänzt die Gebäude-Zeichnungen (buildingGraphics.js) um die acht
   Dekorationen aus src/config/life.js. Gezeichnet wird um den Punkt (0, 0)
   in einem Feld von 128 × 128.
   ══════════════════════════════════════ */

import { EXTRA_PAINTERS } from './buildingGraphics.js';

export function paintDecorShadow(g, y, w) {
  g.fillStyle(0x000000, 0.12);
  g.fillEllipse(0, y, w, 10);
}

Object.assign(EXTRA_PAINTERS, {
  blumenbeet(g) {
    paintDecorShadow(g, 36, 90);
    g.fillStyle(0x8d6e63); g.fillRoundedRect(-40, 10, 80, 26, 8);
    g.fillStyle(0x6d4c41); g.fillRoundedRect(-36, 14, 72, 18, 6);
    const flowers = [[-26, 10, 0xe91e63], [-12, 3, 0xffeb3b], [2, 10, 0xff7043], [16, 2, 0xba68c8], [28, 10, 0xffffff]];
    for (const [x, y, color] of flowers) {
      g.lineStyle(2, 0x388e3c); g.lineBetween(x, y + 16, x, y);
      g.fillStyle(0x4caf50); g.fillEllipse(x + 4, y + 10, 8, 4);
      g.fillStyle(color);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.fillCircle(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.3);
      }
      g.fillStyle(0xffc107); g.fillCircle(x, y, 2.4);
    }
  },

  bank(g) {
    paintDecorShadow(g, 38, 84);
    g.fillStyle(0x5d4037); g.fillRect(-30, 14, 5, 24); g.fillRect(25, 14, 5, 24);          // Beine
    g.fillStyle(0x8d6e63); g.fillRoundedRect(-34, -14, 68, 8, 3); g.fillRoundedRect(-34, -3, 68, 8, 3);   // Lehne
    g.fillStyle(0x5d4037); g.fillRect(-32, -16, 4, 28); g.fillRect(28, -16, 4, 28);
    g.fillStyle(0xa1887f); g.fillRoundedRect(-38, 9, 76, 9, 3);                            // Sitz
    g.lineStyle(1, 0x5d4037, 0.5); g.strokeRoundedRect(-38, 9, 76, 9, 3);
  },

  vogelhaus(g) {
    paintDecorShadow(g, 42, 40);
    g.fillStyle(0x795548); g.fillRect(-3, -2, 6, 44);                                     // Pfahl
    g.fillStyle(0xffe0b2); g.fillRect(-16, -26, 32, 26);                                  // Haus
    g.lineStyle(1.5, 0x8d6e63, 0.6); g.strokeRect(-16, -26, 32, 26);
    g.fillStyle(0xc62828); g.fillTriangle(-22, -26, 22, -26, 0, -46);                     // Dach
    g.fillStyle(0x4e342e); g.fillCircle(0, -14, 5.5);                                     // Einflugloch
    g.fillStyle(0x795548); g.fillRect(-2, -6, 12, 2.5);                                   // Stange
    g.fillStyle(0x42a5f5); g.fillEllipse(13, -11, 11, 8); g.fillCircle(18, -15, 3.4);     // Vogel
    g.fillStyle(0xffb300); g.fillTriangle(21, -16, 25, -14.5, 21, -13.5);
    g.fillStyle(0x1b1b1b); g.fillCircle(19, -16, 0.9);
  },

  laterne(g) {
    paintDecorShadow(g, 42, 40);
    g.fillStyle(0xfff59d, 0.35); g.fillCircle(0, -26, 22);                                // Lichtschein
    g.fillStyle(0x455a64); g.fillRect(-3, -14, 6, 52); g.fillRoundedRect(-10, 34, 20, 8, 2);
    g.fillStyle(0xffee58); g.fillRoundedRect(-9, -36, 18, 20, 3);
    g.lineStyle(1.5, 0x37474f); g.strokeRoundedRect(-9, -36, 18, 20, 3); g.lineBetween(0, -36, 0, -16);
    g.fillStyle(0x37474f); g.fillTriangle(-13, -36, 13, -36, 0, -47); g.fillRect(-11, -17, 22, 4);
  },

  fahne(g) {
    paintDecorShadow(g, 42, 36);
    g.fillStyle(0x90a4ae); g.fillRoundedRect(-10, 35, 20, 7, 2);
    g.fillStyle(0xeceff1); g.fillRect(-2, -52, 4, 90);
    g.lineStyle(1, 0x90a4ae, 0.8); g.strokeRect(-2, -52, 4, 90);
    g.fillStyle(0xffc107); g.fillCircle(0, -54, 4);
    g.fillStyle(0x24a56a);
    g.fillPoints([{ x: 2, y: -49 }, { x: 40, y: -45 }, { x: 35, y: -35 }, { x: 40, y: -25 }, { x: 2, y: -21 }], true);
    g.fillStyle(0xffffff); g.fillCircle(17, -35, 7);
    g.fillStyle(0xffc107); g.fillCircle(17, -35, 4);
  },

  brunnen(g) {
    paintDecorShadow(g, 40, 96);
    g.fillStyle(0x78909c); g.fillEllipse(0, 26, 88, 30);                                  // Becken
    g.fillStyle(0x90a4ae); g.fillEllipse(0, 23, 88, 28);
    g.fillStyle(0x4fc3f7); g.fillEllipse(0, 21, 72, 19);
    g.fillStyle(0xb3e5fc, 0.8); g.fillEllipse(-14, 19, 22, 5);
    g.fillStyle(0xb0bec5); g.fillRect(-5, -16, 10, 38);                                   // Säule
    g.fillStyle(0x90a4ae); g.fillEllipse(0, -14, 36, 11);                                 // Schale
    g.fillStyle(0x4fc3f7); g.fillEllipse(0, -16, 27, 6);
    g.lineStyle(2.5, 0x81d4fa, 0.9);                                                      // Wasserstrahlen
    for (const dx of [-13, 13]) {
      g.beginPath(); g.moveTo(0, -30); g.lineTo(dx * 0.6, -37); g.lineTo(dx, -28); g.lineTo(dx * 1.15, -17); g.strokePath();
    }
    g.fillStyle(0xb0bec5); g.fillCircle(0, -30, 4);
  },

  pavillon(g) {
    paintDecorShadow(g, 42, 100);
    g.fillStyle(0xd7ccc8); g.fillEllipse(0, 34, 92, 16);                                  // Boden
    for (const x of [-36, -13, 9, 31]) {                                                  // Säulen
      g.fillStyle(0xffffff); g.fillRect(x, -10, 5, 44);
      g.lineStyle(1, 0xbdbdbd); g.strokeRect(x, -10, 5, 44);
    }
    g.lineStyle(2, 0xffffff); g.lineBetween(-36, 16, -8, 16); g.lineBetween(14, 16, 36, 16);   // Geländer
    g.fillStyle(0xef5350); g.fillTriangle(-48, -10, 48, -10, 0, -46);                     // Dach mit Streifen
    g.fillStyle(0xffffff); g.fillTriangle(-30, -10, -12, -10, 0, -46); g.fillTriangle(12, -10, 30, -10, 0, -46);
    g.lineStyle(1.5, 0xc62828, 0.7); g.strokeTriangle(-48, -10, 48, -10, 0, -46);
    g.fillStyle(0xffc107); g.fillCircle(0, -48, 4);
  },

  goldkuh(g) {
    paintDecorShadow(g, 42, 80);
    g.fillStyle(0x9e9e9e); g.fillRect(-30, 24, 60, 16);                                   // Sockel
    g.fillStyle(0xbdbdbd); g.fillRect(-34, 20, 68, 6);
    const gold = 0xffc107, dark = 0xffa000;
    g.lineStyle(2.5, dark); g.lineBetween(-26, -8, -32, 6);                               // Schwanz
    g.fillStyle(dark); g.fillCircle(-32, 8, 3);
    g.fillStyle(dark); g.fillRect(-20, 4, 6, 17); g.fillRect(6, 4, 6, 17);                // hintere Beine
    g.fillStyle(gold); g.fillRect(-10, 4, 6, 17); g.fillRect(16, 4, 6, 17);               // vordere Beine
    g.fillEllipse(-2, -4, 52, 27);                                                        // Körper
    g.fillStyle(dark); g.fillEllipse(17, -19, 8, 5);                                      // Ohr
    g.fillStyle(0xfff8e1); g.fillTriangle(20, -22, 22, -31, 25, -22); g.fillTriangle(28, -22, 32, -30, 33, -21);   // Hörner
    g.fillStyle(gold); g.fillEllipse(26, -14, 21, 17);                                    // Kopf
    g.fillStyle(dark); g.fillEllipse(33, -9, 10, 8);
    g.fillStyle(0x5d4037); g.fillCircle(27, -17, 1.8);
    g.fillStyle(0xfff59d, 0.85); g.fillEllipse(-8, -11, 16, 6);                           // Glanz
    g.fillStyle(0xffffff);                                                                // Funkeln
    for (const [x, y] of [[-26, -24], [8, -30], [38, -30]]) {
      g.fillTriangle(x - 4, y, x + 4, y, x, y - 5); g.fillTriangle(x - 4, y, x + 4, y, x, y + 5);
    }
  },
});
