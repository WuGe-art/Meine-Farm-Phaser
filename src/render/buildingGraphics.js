/* ══════════════════════════════════════
   Gebäude-Zeichnungen
   Jedes Gebäude wird aus einfachen Formen gezeichnet (kein Bild nötig),
   einmal als Bild gespeichert und dann nur noch angezeigt.
   ══════════════════════════════════════ */

import { bakeTexture } from './landArt.js';

export function getBuildingSize(key) {
  const sizes = {
    huehnerstall:   { w: 0.35, h: 0.30 },
    hundehuette:    { w: 0.28, h: 0.25 },
    schweinestall:  { w: 0.38, h: 0.32 },
    scheune:        { w: 0.45, h: 0.38 },
    schafstall:     { w: 0.38, h: 0.30 },
    pferdestall:    { w: 0.45, h: 0.38 },
    reitplatz:      { w: 0.45, h: 0.35 },
    springplatz:    { w: 0.45, h: 0.35 },
    ziegenstall:    { w: 0.35, h: 0.30 },
    katzenhuette:   { w: 0.25, h: 0.22 },
    pinguingehege:  { w: 0.38, h: 0.32 },
    futterspeicher: { w: 0.30, h: 0.35 },
    kaninchenstall: { w: 0.30, h: 0.25 },
    eselstall:      { w: 0.38, h: 0.32 },
    lamastall:      { w: 0.38, h: 0.32 },
    alpakastall:    { w: 0.38, h: 0.32 },
    cafe:           { w: 0.42, h: 0.35 },
    bauernladen:    { w: 0.42, h: 0.35 },
    tierarzt:       { w: 0.35, h: 0.30 },
    brutkasten:     { w: 0.28, h: 0.25 },
    auto_fuetterung:{ w: 0.32, h: 0.28 },
    marketing_buero:{ w: 0.35, h: 0.30 },
    genetik_labor:  { w: 0.38, h: 0.32 },
    premium_kueche: { w: 0.35, h: 0.30 },
    hofladen:       { w: 0.40, h: 0.32 },
  };
  return sizes[key] || { w: 0.38, h: 0.32 };
}

// Zeichnet ein Gebäude um den Punkt (0, 0) in die Zeichenfläche g
// (level: Ausbaustufe, nur bei Bauprojekten wichtig)
export function paintBuilding(g, key, tileW, tileH, level) {
  if (EXTRA_PAINTERS[key]) {
    EXTRA_PAINTERS[key](g, level || 1);
    return;
  }
  const size = getBuildingSize(key);
  const hw = tileW * size.w;
  const hh = tileH * size.h;
  const colors = {
    huehnerstall:   [0xD4A574, 0xB22222], hundehuette:    [0xCD853F, 0x8B4513],
    schweinestall:  [0xD2B48C, 0xA0522D], scheune:        [0xB22222, 0x8B0000],
    schafstall:     [0xDEB887, 0x808080], pferdestall:    [0xA0522D, 0x4A2510],
    reitplatz:      [0xD2B48C, 0x8B7355], springplatz:    [0x90EE90, 0x2E8B57],
    ziegenstall:    [0xBDB76B, 0x808000], katzenhuette:   [0xFFB6C1, 0xFF69B4],
    pinguingehege:  [0x87CEEB, 0x4682B4], futterspeicher: [0x8B8682, 0x696969],
    kaninchenstall: [0xF5DEB3, 0xD2691E], eselstall:      [0xC8AD7F, 0x8B7D6B],
    lamastall:      [0xD4C5A9, 0xB8860B], alpakastall:    [0xEED9C4, 0xD4A76A],
    cafe:           [0xFFF8DC, 0xE74C3C], bauernladen:    [0xFFFACD, 0x24a56a],
    tierarzt:       [0xFFFFFF, 0xE74C3C], brutkasten:     [0xFFF5EE, 0xD4A76A],
    auto_fuetterung:[0xE0E0E0, 0x607D8B], marketing_buero:[0xE3F2FD, 0x1565C0],
    genetik_labor:  [0xE8F5E9, 0x2E7D32], premium_kueche: [0xFFF3E0, 0xFF8F00],
  };
  const [wall, roof] = colors[key] || [0xBBBBBB, 0x888888];

  if (key === 'reitplatz' || key === 'springplatz') {
    g.fillStyle(wall, 0.7);
    g.fillRoundedRect(-hw, -hh * 0.7, hw * 2, hh * 1.7, 10);
    g.lineStyle(3, roof, 1);
    g.strokeRoundedRect(-hw, -hh * 0.7, hw * 2, hh * 1.7, 10);
    g.fillStyle(0xF5DEB3, 0.5);
    g.fillRoundedRect(-hw * 0.65, -hh * 0.4, hw * 1.3, hh * 1.1, 6);
  } else if (key === 'futterspeicher') {
    g.fillStyle(wall, 1);
    g.fillRoundedRect(-hw * 0.5, -hh, hw, hh * 2, 6);
    g.fillStyle(roof, 1);
    g.fillCircle(0, -hh, hw * 0.5);
    g.lineStyle(2, 0x555555, 0.5);
    g.strokeRoundedRect(-hw * 0.5, -hh, hw, hh * 2, 6);
  } else if (key === 'cafe') {
    // Café — Gebäude mit Markise und Fenster
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x555555, 0.4);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Markise (Awning)
    g.fillStyle(0xE74C3C, 0.9);
    g.fillRect(-hw, hh * 0.1, hw * 2, hh * 0.18);
    g.fillStyle(0xFFFFFF, 0.6);
    for (let sx = -hw; sx < hw; sx += hw * 0.5) {
      g.fillRect(sx, hh * 0.1, hw * 0.25, hh * 0.18);
    }
    // Große Schaufenster
    g.fillStyle(0xADD8E6, 0.9);
    g.fillRect(-hw * 0.7, -hh * 0.1, hw * 0.5, hh * 0.3);
    g.fillRect(hw * 0.25, -hh * 0.1, hw * 0.5, hh * 0.3);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.7, -hh * 0.1, hw * 0.5, hh * 0.3);
    g.strokeRect(hw * 0.25, -hh * 0.1, hw * 0.5, hh * 0.3);
    // Tür
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.1, hh * 0.35, hw * 0.2, hh * 0.65);

  } else if (key === 'bauernladen') {
    // Bauernladen — Laden mit Schaufenster und Regal
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x555555, 0.4);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Großes Schaufenster
    g.fillStyle(0xADD8E6, 0.9);
    g.fillRect(-hw * 0.75, -hh * 0.05, hw * 1.5, hh * 0.35);
    g.lineStyle(1, 0x24a56a, 0.7);
    g.strokeRect(-hw * 0.75, -hh * 0.05, hw * 1.5, hh * 0.35);
    // Regale im Fenster
    g.lineStyle(1, 0x8B4513, 0.5);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.7, hh * 0.1, hw * 0.7, hh * 0.1));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.7, hh * 0.22, hw * 0.7, hh * 0.22));
    // Tür
    g.fillStyle(0x24a56a, 1);
    g.fillRect(-hw * 0.12, hh * 0.4, hw * 0.24, hh * 0.6);

  } else if (key === 'hofladen') {
    // Hofladen — offener Verkaufsstand mit Produkten
    g.fillStyle(0xDEB887, 1);
    g.fillRect(-hw, -hh * 0.1, hw * 2, hh * 1.1);
    g.lineStyle(1, 0x8B4513, 0.5);
    g.strokeRect(-hw, -hh * 0.1, hw * 2, hh * 1.1);
    // Flaches Dach / Vordach
    g.fillStyle(0x8B4513, 1);
    g.fillRect(-hw - 4, -hh * 0.15, hw * 2 + 8, hh * 0.12);
    // Verkaufstheke
    g.fillStyle(0xCD853F, 1);
    g.fillRect(-hw * 0.8, hh * 0.3, hw * 1.6, hh * 0.25);
    // Produkte auf Theke (bunte Kisten)
    g.fillStyle(0xE74C3C, 0.8);
    g.fillRect(-hw * 0.65, hh * 0.15, hw * 0.3, hh * 0.18);
    g.fillStyle(0x24a56a, 0.8);
    g.fillRect(-hw * 0.2, hh * 0.15, hw * 0.3, hh * 0.18);
    g.fillStyle(0xF39C12, 0.8);
    g.fillRect(hw * 0.25, hh * 0.15, hw * 0.3, hh * 0.18);

  } else if (key === 'tierarzt') {
    // Tierarzt — weißes Gebäude mit rotem Kreuz
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(2, 0xCCCCCC, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Rotes Kreuz
    g.fillStyle(0xE74C3C, 1);
    g.fillRect(-hw * 0.08, -hh * 0.6, hw * 0.16, hh * 0.35);
    g.fillRect(-hw * 0.2, -hh * 0.48, hw * 0.4, hh * 0.12);
    // Tür
    g.fillStyle(0xE74C3C, 0.8);
    g.fillRect(-hw * 0.12, hh * 0.35, hw * 0.24, hh * 0.65);
    // Fenster
    g.fillStyle(0xADD8E6, 0.9);
    g.fillRect(hw * 0.35, 0, hw * 0.25, hh * 0.25);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(hw * 0.35, 0, hw * 0.25, hh * 0.25);

  } else if (key === 'brutkasten') {
    // Brutkasten — warmer gelber Kasten mit Wärmelinien
    g.fillStyle(0xFFD700, 0.9);
    g.fillRoundedRect(-hw * 0.7, -hh * 0.5, hw * 1.4, hh * 1.5, 8);
    g.lineStyle(2, 0xD4A76A, 0.8);
    g.strokeRoundedRect(-hw * 0.7, -hh * 0.5, hw * 1.4, hh * 1.5, 8);
    // Sichtfenster
    g.fillStyle(0xFFF8DC, 0.8);
    g.fillRoundedRect(-hw * 0.4, -hh * 0.25, hw * 0.8, hh * 0.6, 4);
    g.lineStyle(1, 0xB8860B, 0.5);
    g.strokeRoundedRect(-hw * 0.4, -hh * 0.25, hw * 0.8, hh * 0.6, 4);
    // Wärmelinien oben
    g.lineStyle(2, 0xFF6B35, 0.5);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.2, -hh * 0.65, -hw * 0.1, -hh * 0.8));
    g.strokeLineShape(new Phaser.Geom.Line(0, -hh * 0.65, hw * 0.1, -hh * 0.8));
    g.strokeLineShape(new Phaser.Geom.Line(hw * 0.2, -hh * 0.65, hw * 0.3, -hh * 0.8));

  } else if (key === 'auto_fuetterung') {
    // Auto-Fütterung — graues Metallgehäuse mit Fördermechanik
    g.fillStyle(0xB0BEC5, 1);
    g.fillRoundedRect(-hw * 0.6, -hh * 0.4, hw * 1.2, hh * 1.3, 4);
    g.lineStyle(2, 0x607D8B, 0.8);
    g.strokeRoundedRect(-hw * 0.6, -hh * 0.4, hw * 1.2, hh * 1.3, 4);
    // Trichter oben
    g.fillStyle(0x78909C, 1);
    g.fillTriangle(-hw * 0.4, -hh * 0.4, hw * 0.4, -hh * 0.4, 0, -hh * 0.8);
    g.lineStyle(1, 0x546E7A, 0.8);
    g.strokeTriangle(-hw * 0.4, -hh * 0.4, hw * 0.4, -hh * 0.4, 0, -hh * 0.8);
    // Ausgabe-Rinne
    g.fillStyle(0x607D8B, 1);
    g.fillRect(-hw * 0.5, hh * 0.5, hw * 1.0, hh * 0.15);
    // Zahnrad-Symbol
    g.fillStyle(0x455A64, 0.7);
    g.fillCircle(0, hh * 0.1, hw * 0.15);
    g.fillStyle(0xB0BEC5, 1);
    g.fillCircle(0, hh * 0.1, hw * 0.07);

  } else if (key === 'marketing_buero') {
    // Marketing-Büro — blaues Gebäude mit Antenne
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x1565C0, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillRect(-hw, -hh * 0.35, hw * 2, hh * 0.18);
    // Antenne
    g.lineStyle(2, 0x333333, 1);
    g.strokeLineShape(new Phaser.Geom.Line(hw * 0.5, -hh * 0.35, hw * 0.5, -hh * 0.85));
    g.fillStyle(0xE74C3C, 1);
    g.fillCircle(hw * 0.5, -hh * 0.85, hw * 0.08);
    // Signalwellen
    g.lineStyle(1, 0x42A5F5, 0.4);
    g.strokeCircle(hw * 0.5, -hh * 0.85, hw * 0.18);
    g.strokeCircle(hw * 0.5, -hh * 0.85, hw * 0.28);
    // Fenster
    g.fillStyle(0xBBDEFB, 0.9);
    g.fillRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.fillRect(hw * 0.2, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.lineStyle(1, 0x1565C0, 0.5);
    g.strokeRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.strokeRect(hw * 0.2, -hh * 0.05, hw * 0.4, hh * 0.25);
    // Tür
    g.fillStyle(0x0D47A1, 1);
    g.fillRect(-hw * 0.1, hh * 0.35, hw * 0.2, hh * 0.65);

  } else if (key === 'genetik_labor') {
    // Genetik-Labor — weiß/grün mit DNA-Helix-Andeutung
    g.fillStyle(0xE8F5E9, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(2, 0x2E7D32, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(0x2E7D32, 1);
    g.fillRect(-hw, -hh * 0.35, hw * 2, hh * 0.18);
    // DNA-Helix Symbole (vereinfacht als Doppel-Streifen)
    g.lineStyle(2, 0x66BB6A, 0.6);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.3, -hh * 0.1, -hw * 0.1, hh * 0.3));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.1, -hh * 0.1, -hw * 0.3, hh * 0.3));
    g.lineStyle(1, 0x81C784, 0.4);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.25, 0, -hw * 0.15, 0));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.22, hh * 0.1, -hw * 0.18, hh * 0.1));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.25, hh * 0.2, -hw * 0.15, hh * 0.2));
    // Fenster
    g.fillStyle(0xC8E6C9, 0.9);
    g.fillRect(hw * 0.2, -hh * 0.05, hw * 0.5, hh * 0.3);
    g.lineStyle(1, 0x2E7D32, 0.5);
    g.strokeRect(hw * 0.2, -hh * 0.05, hw * 0.5, hh * 0.3);
    // Tür
    g.fillStyle(0x2E7D32, 0.8);
    g.fillRect(-hw * 0.1, hh * 0.35, hw * 0.2, hh * 0.65);

  } else if (key === 'premium_kueche') {
    // Premium-Küche — braunes Gebäude mit Dampf/Schornstein
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x8D6E63, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Schornstein
    g.fillStyle(0x795548, 1);
    g.fillRect(hw * 0.3, -hh * 0.9, hw * 0.2, hh * 0.55);
    // Dampf-Kringel
    g.lineStyle(2, 0xBDBDBD, 0.5);
    g.strokeCircle(hw * 0.4, -hh * 1.05, hw * 0.08);
    g.strokeCircle(hw * 0.35, -hh * 1.2, hw * 0.06);
    g.strokeCircle(hw * 0.45, -hh * 1.3, hw * 0.05);
    // Fenster
    g.fillStyle(0xFFE0B2, 0.9);
    g.fillRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.fillRect(hw * 0.25, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.lineStyle(1, 0x8D6E63, 0.5);
    g.strokeRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.strokeRect(hw * 0.25, -hh * 0.05, hw * 0.4, hh * 0.25);
    // Tür
    g.fillStyle(0x5D4037, 1);
    g.fillRect(-hw * 0.12, hh * 0.35, hw * 0.24, hh * 0.65);

  } else {
    // Generic fallback
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x555555, 0.4);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.12, hh * 0.35, hw * 0.24, hh * 0.65);
    if (['scheune', 'pferdestall'].includes(key)) {
      g.fillStyle(0xADD8E6, 0.8);
      g.fillRect(hw * 0.3, -hh * 0.05, hw * 0.25, hh * 0.25);
      g.lineStyle(1, 0x555555, 0.5);
      g.strokeRect(hw * 0.3, -hh * 0.05, hw * 0.25, hh * 0.25);
    }
  }
}

// Zeichnet das Farmhaus (Stufe 1–4) um den Punkt (0, 0)
export function paintFarmhouse(g, level, w, h) {
  const hw = w * 0.42;
  const hh = h * 0.38;

  if (level === 1) {
    // Holzhaus — einfaches Holzhaus
    g.fillStyle(0xCD853F, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x8B4513, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.fillStyle(0x8B4513, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.1, hh * 0.3, hw * 0.2, hh * 0.7);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillStyle(0x8B4513, 1);
    g.fillRect(hw * 0.3, -hh * 0.8, hw * 0.12, hh * 0.35);
  } else if (level === 2) {
    // Steinhaus — grauer Stein, stämmig
    g.fillStyle(0xBBBBBB, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x696969, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    // Steinmuster
    g.lineStyle(1, 0x999999, 0.3);
    for (let sy = -hh * 0.2; sy < hh * 0.8; sy += hh * 0.25) {
      g.strokeLineShape(new Phaser.Geom.Line(-hw, sy, hw, sy));
    }
    g.fillStyle(0x696969, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.12, hh * 0.3, hw * 0.24, hh * 0.7);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.strokeRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillStyle(0x696969, 1);
    g.fillRect(hw * 0.3, -hh * 0.8, hw * 0.15, hh * 0.35);
  } else if (level === 3) {
    // Gutshof — größer, Erdgeschoss + Dachgeschoss
    g.fillStyle(0xD2B48C, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x8B7355, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.fillStyle(0x8B0000, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.1, hh * 0.3, hw * 0.2, hh * 0.7);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.strokeRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    // Anbau (Dachgeschoss)
    g.fillStyle(0xD2B48C, 1);
    g.fillRect(-hw * 0.6, -hh * 0.75, hw * 1.2, hh * 0.45);
    g.fillStyle(0x8B0000, 1);
    g.fillTriangle(-hw * 0.65, -hh * 0.75, hw * 0.65, -hh * 0.75, 0, -hh * 1.1);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.15, -hh * 0.65, hw * 0.12, hw * 0.12);
    g.fillRect(hw * 0.08, -hh * 0.65, hw * 0.12, hw * 0.12);
    g.fillStyle(0x8B4513, 1);
    g.fillRect(hw * 0.3, -hh * 0.8, hw * 0.15, hh * 0.35);
  } else {
    // Herrenhaus — prächtig, Türmchen
    g.fillStyle(0xFFF8DC, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x8B7355, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.fillStyle(0x4B0082, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    // Große Tür
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.12, hh * 0.2, hw * 0.24, hh * 0.8);
    g.fillStyle(0xFFD700, 1);
    g.fillCircle(hw * 0.08, hh * 0.55, 2);
    // Fenster (3 Stück)
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.65, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.fillRect(-hw * 0.25, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.fillRect(hw * 0.45, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.65, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.strokeRect(-hw * 0.25, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.strokeRect(hw * 0.45, -hh * 0.1, hw * 0.2, hw * 0.2);
    // Anbau/Dachgeschoss
    g.fillStyle(0xFFF8DC, 1);
    g.fillRect(-hw * 0.6, -hh * 0.75, hw * 1.2, hh * 0.45);
    g.fillStyle(0x4B0082, 1);
    g.fillTriangle(-hw * 0.65, -hh * 0.75, hw * 0.65, -hh * 0.75, 0, -hh * 1.1);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.15, -hh * 0.65, hw * 0.12, hw * 0.12);
    g.fillRect(hw * 0.08, -hh * 0.65, hw * 0.12, hw * 0.12);
    // Türmchen rechts
    g.fillStyle(0xFFF8DC, 1);
    g.fillRect(hw * 0.5, -hh * 1.0, hw * 0.3, hh * 0.55);
    g.fillStyle(0x4B0082, 1);
    g.fillTriangle(hw * 0.45, -hh * 1.0, hw * 0.85, -hh * 1.0, hw * 0.65, -hh * 1.25);
    // Schornstein
    g.fillStyle(0x8B4513, 1);
    g.fillRect(-hw * 0.4, -hh * 0.95, hw * 0.12, hh * 0.35);
  }

}

/* ─── Verarbeitung und Bauprojekte ───
   Gezeichnet um den Punkt (0, 0); ein Feld reicht von −64 bis +64.
   Der Boden des Gebäudes liegt bei y ≈ 44. */

// Haus mit Satteldach: Wand, Dach, Tür
export function paintHouse(g, { x = 0, w = 44, wallTop = -8, bottom = 44, roofTop = -42, wall, roof, door = 0x6d4c41, outline = 0x5d4037 }) {
  g.fillStyle(0x000000, 0.12); g.fillEllipse(x, bottom + 2, w * 2.3, 10);
  g.fillStyle(wall); g.fillRect(x - w, wallTop, w * 2, bottom - wallTop);
  g.lineStyle(1.5, outline, 0.5); g.strokeRect(x - w, wallTop, w * 2, bottom - wallTop);
  g.fillStyle(roof); g.fillTriangle(x - w - 5, wallTop, x + w + 5, wallTop, x, roofTop);
  g.fillStyle(door); g.fillRoundedRect(x - 7, bottom - 24, 14, 24, { tl: 5, tr: 5, bl: 0, br: 0 });
}

export function paintWindow(g, x, y, w = 12, h = 12, frame = 0x5d7ea8) {
  g.fillStyle(0xbfe3ff); g.fillRect(x, y, w, h);
  g.lineStyle(1.5, frame); g.strokeRect(x, y, w, h);
  g.lineBetween(x + w / 2, y, x + w / 2, y + h);
}

export function paintFlag(g, x, y, color) {
  g.lineStyle(2, 0x6d4c41); g.lineBetween(x, y, x, y - 18);
  g.fillStyle(color); g.fillTriangle(x, y - 18, x + 12, y - 14, x, y - 10);
}

export const EXTRA_PAINTERS = {
  kaeserei(g) {
    paintHouse(g, { wall: 0xfff3c4, roof: 0xe08a2e });
    paintWindow(g, -34, 6); paintWindow(g, 22, 6);
    // Käse-Ecke als Schild
    g.fillStyle(0xffd23f); g.fillTriangle(-16, -12, 16, -12, 12, -30);
    g.fillStyle(0xf2b705); g.fillRect(-16, -12, 32, 5);
    g.fillStyle(0xe09f00); g.fillCircle(2, -18, 2.5); g.fillCircle(9, -22, 1.8); g.fillCircle(-4, -14.5, 1.6);
  },

  baeckerei(g) {
    paintHouse(g, { wall: 0xffe3e8, roof: 0x8d5a3b });
    g.fillStyle(0x7a4a30); g.fillRect(22, -40, 9, 20);                               // Schornstein
    g.fillStyle(0xffffff, 0.7); g.fillCircle(27, -46, 5); g.fillCircle(32, -54, 4);
    paintWindow(g, -34, 6, 16, 14); paintWindow(g, 18, 6, 16, 14);
    // Törtchen als Schild
    g.fillStyle(0xd9a066); g.fillRoundedRect(-9, -20, 18, 10, 2);
    g.fillStyle(0xff8fab); g.fillCircle(-5, -22, 6); g.fillCircle(5, -22, 6); g.fillCircle(0, -27, 6);
    g.fillStyle(0xe53935); g.fillCircle(0, -34, 2.6);
  },

  spinnerei(g) {
    paintHouse(g, { wall: 0xdbeafe, roof: 0x5b6b8c });
    paintWindow(g, -34, 6); paintWindow(g, 22, 6);
    // Wollknäuel als Schild
    g.fillStyle(0xb388ff); g.fillCircle(0, -20, 11);
    g.lineStyle(1.5, 0x7e57c2);
    g.strokeCircle(0, -20, 11); g.strokeEllipse(0, -20, 22, 9); g.strokeEllipse(0, -20, 9, 22);
    g.lineBetween(9, -12, 18, -6);
  },

  // Windmühle — die Flügel drehen sich als eigenes Bild (siehe GridRenderer)
  windmuehle(g, level) {
    const s = 0.8 + level * 0.1;
    g.fillStyle(0x000000, 0.12); g.fillEllipse(0, 46, 70 * s, 10);
    if (level >= 2) paintHouse(g, { x: 34, w: 16, wallTop: 16, bottom: 44, roofTop: 2, wall: 0xf3e5c8, roof: 0x8d5a3b });
    if (level >= 3) { paintHouse(g, { x: -36, w: 14, wallTop: 20, bottom: 44, roofTop: 8, wall: 0xf3e5c8, roof: 0x8d5a3b }); paintFlag(g, -36, 8, 0xe53935); }
    // Turm
    g.fillStyle(0xf7efe0);
    g.fillPoints([{ x: -20 * s, y: 44 }, { x: 20 * s, y: 44 }, { x: 12 * s, y: -22 * s }, { x: -12 * s, y: -22 * s }], true);
    g.lineStyle(1.5, 0x9c8f7a, 0.6);
    g.strokePoints([{ x: -20 * s, y: 44 }, { x: 20 * s, y: 44 }, { x: 12 * s, y: -22 * s }, { x: -12 * s, y: -22 * s }], true);
    g.fillStyle(0x8d5a3b); g.fillTriangle(-16 * s, -22 * s, 16 * s, -22 * s, 0, -40 * s);        // Haube
    g.fillStyle(0x6d4c41); g.fillRoundedRect(-6, 26, 12, 18, { tl: 5, tr: 5, bl: 0, br: 0 });
    paintWindow(g, -5, 0, 10, 10);
  },

  streichelzoo(g, level) {
    g.fillStyle(0x000000, 0.1); g.fillEllipse(0, 44, 116, 12);
    // Gehege
    g.fillStyle(0xc8e6a0); g.fillEllipse(0, 26, 104, 44);
    g.lineStyle(2, 0xb07a45); g.strokeEllipse(0, 26, 104, 44);
    g.fillStyle(0x8a5a2b);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRoundedRect(Math.cos(a) * 52 - 2, 26 + Math.sin(a) * 22 - 7, 4, 10, 1.5); }
    // Häuschen
    paintHouse(g, { x: -22, w: 16, wallTop: -6, bottom: 22, roofTop: -22, wall: 0xffe0b2, roof: 0xe53935 });
    // Eingangsbogen mit Wimpeln
    g.lineStyle(3, 0x8a5a2b); g.lineBetween(14, 22, 14, -14); g.lineBetween(46, 22, 46, -14);
    g.fillStyle(0xffd54f); g.fillRoundedRect(10, -24, 40, 12, 4);
    [0xe53935, 0x43a047, 0x1e88e5, 0xfb8c00].forEach((c, i) => { g.fillStyle(c); g.fillTriangle(14 + i * 9, -12, 22 + i * 9, -12, 18 + i * 9, -4); });
    if (level >= 2) { g.fillStyle(0xff7043); g.fillCircle(-44, -26, 7); g.fillStyle(0x42a5f5); g.fillCircle(-34, -34, 7); g.lineStyle(1, 0x555555); g.lineBetween(-44, -19, -40, 0); g.lineBetween(-34, -27, -40, 0); }
    if (level >= 3) { paintFlag(g, -22, -22, 0x1e88e5); paintFlag(g, 30, -24, 0x43a047); g.fillStyle(0xab47bc); g.fillCircle(52, -36, 7); g.lineStyle(1, 0x555555); g.lineBetween(52, -29, 50, -24); }
  },

  reithalle(g, level) {
    const w = 40 + level * 6;
    g.fillStyle(0x000000, 0.12); g.fillEllipse(0, 46, w * 2.4, 10);
    g.fillStyle(0xe8edf2); g.fillRect(-w, -4, w * 2, 48);
    g.lineStyle(1.5, 0x7a8794, 0.6); g.strokeRect(-w, -4, w * 2, 48);
    // gewölbtes Dach
    g.fillStyle(0x5b7fa6); g.fillEllipse(0, -4, w * 2 + 10, 52);
    g.fillStyle(0xe8edf2); g.fillRect(-w, -4, w * 2, 28);
    g.lineStyle(1.5, 0x7a8794, 0.6); g.strokeRect(-w, -4, w * 2, 48);
    // Tor und Fenster
    g.fillStyle(0x8d6e63); g.fillRoundedRect(-12, 14, 24, 30, { tl: 10, tr: 10, bl: 0, br: 0 });
    g.lineStyle(1.5, 0x5d4037); g.lineBetween(0, 14, 0, 44);
    for (let x = -w + 8; x <= w - 20; x += 16) { if (Math.abs(x + 6) > 18) paintWindow(g, x, 4, 11, 9); }
    // Hufeisen über dem Tor
    g.lineStyle(3, 0xffd54f); g.beginPath(); g.arc(0, 4, 6, Math.PI * 0.15, Math.PI * 0.85, true); g.strokePath();
    if (level >= 2) paintFlag(g, -w + 4, -20, 0xe53935);
    if (level >= 3) { paintFlag(g, w - 4, -20, 0x1e88e5); g.fillStyle(0xffd54f); g.fillCircle(0, -32, 5); g.fillStyle(0xb8860b); g.fillRect(-2, -28, 4, 6); }
  },

  ferienhof(g, level) {
    const tall = level >= 2;
    paintHouse(g, { w: 40, wallTop: tall ? -18 : -4, bottom: 44, roofTop: tall ? -50 : -36, wall: 0xfff8e1, roof: 0x2e7d32 });
    paintWindow(g, -32, 14); paintWindow(g, 20, 14);
    if (tall) {
      paintWindow(g, -32, -10); paintWindow(g, 20, -10); paintWindow(g, -6, -10);
      g.fillStyle(0x8d6e63); g.fillRect(-36, 6, 72, 3);                               // Balkon
      [0xe53935, 0xffb300, 0xe91e63, 0xff7043].forEach((c, i) => { g.fillStyle(c); g.fillCircle(-28 + i * 18, 4, 3); });
    }
    // Sonnenschirm und Liege
    g.lineStyle(2, 0x6d4c41); g.lineBetween(50, 44, 50, 18);
    g.fillStyle(0xff7043); g.fillTriangle(36, 20, 64, 20, 50, 8);
    g.fillStyle(0xffffff); g.fillTriangle(45, 20, 55, 20, 50, 8);
    if (level >= 3) {                                                                 // Pool
      g.fillStyle(0xd9c896); g.fillRoundedRect(-62, 30, 30, 18, 6);
      g.fillStyle(0x5ec3f5); g.fillRoundedRect(-59, 33, 24, 12, 4);
      g.fillStyle(0xffffff, 0.6); g.fillRoundedRect(-55, 36, 8, 2, 1);
    }
  },
};

// Flügel der Windmühle (drehen sich um ihre Mitte)
export function paintMillBlades(g) {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    g.lineStyle(3, 0x6d4c41); g.lineBetween(0, 0, dx * 40, dy * 40);
    g.fillStyle(0xfff8e7, 0.95);
    g.fillPoints([
      { x: dx * 12 + nx * 2, y: dy * 12 + ny * 2 }, { x: dx * 40 + nx * 2, y: dy * 40 + ny * 2 },
      { x: dx * 40 + nx * 11, y: dy * 40 + ny * 11 }, { x: dx * 12 + nx * 11, y: dy * 12 + ny * 11 },
    ], true);
    g.lineStyle(1, 0xb8a98c);
    g.strokePoints([
      { x: dx * 12 + nx * 2, y: dy * 12 + ny * 2 }, { x: dx * 40 + nx * 2, y: dy * 40 + ny * 2 },
      { x: dx * 40 + nx * 11, y: dy * 40 + ny * 11 }, { x: dx * 12 + nx * 11, y: dy * 12 + ny * 11 },
    ], true);
  }
  g.fillStyle(0x5d4037); g.fillCircle(0, 0, 4);
}

export function millBladesImage(scene, x, y) {
  const tex = bakeTexture(scene, 'bld_mill_blades', 128, 128, g => { g.translateCanvas(64, 64); paintMillBlades(g); });
  return scene.add.image(x, y, tex).setDisplaySize(128, 128).setDepth(5.5);
}

/* ─── Als Bild auf die Farm stellen ─── */

// Bild eines Gebäudes erzeugen (einmal) und seinen Namen liefern — für die
// Farm und für Listen wie das Bau-Menü
export function buildingTexture(scene, key, tileW = 128, tileH = 128, level = 0) {
  return bakeTexture(scene, `bld_${key}_${level || 0}`, tileW, tileH, g => {
    g.translateCanvas(tileW / 2, tileH / 2);
    paintBuilding(g, key, tileW, tileH, level);
  });
}

// Gebäude-Bild mit Mittelpunkt (cx, cy); level nur bei Bauprojekten
export function buildingImage(scene, key, cx, cy, tileW, tileH, level) {
  const tex = buildingTexture(scene, key, tileW, tileH, level);
  return scene.add.image(cx, cy, tex).setDisplaySize(tileW, tileH).setDepth(5);
}

export function farmhouseImage(scene, level, cx, cy, tileW, tileH) {
  const tex = bakeTexture(scene, 'bld_farmhouse_' + level, tileW, tileH, g => {
    g.translateCanvas(tileW / 2, tileH / 2);
    paintFarmhouse(g, level, tileW * 0.9, tileH * 0.8);
  });
  return scene.add.image(cx, cy, tex).setDisplaySize(tileW, tileH).setDepth(5);
}
