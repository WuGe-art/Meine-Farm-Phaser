/* ══════════════════════════════════════
   Gebäude-Zeichnungen
   Jedes Gebäude wird aus einfachen Formen gezeichnet (kein Bild nötig),
   einmal als Bild gespeichert und dann nur noch angezeigt.
   ══════════════════════════════════════ */

function getBuildingSize(key) {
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
function paintBuilding(g, key, tileW, tileH) {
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
function paintFarmhouse(g, level, w, h) {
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

/* ─── Als Bild auf die Farm stellen ─── */

// Gebäude-Bild mit Mittelpunkt (cx, cy)
function buildingImage(scene, key, cx, cy, tileW, tileH) {
  const tex = bakeTexture(scene, 'bld_' + key, tileW, tileH, g => {
    g.translateCanvas(tileW / 2, tileH / 2);
    paintBuilding(g, key, tileW, tileH);
  });
  return scene.add.image(cx, cy, tex).setDisplaySize(tileW, tileH).setDepth(5);
}

function farmhouseImage(scene, level, cx, cy, tileW, tileH) {
  const tex = bakeTexture(scene, 'bld_farmhouse_' + level, tileW, tileH, g => {
    g.translateCanvas(tileW / 2, tileH / 2);
    paintFarmhouse(g, level, tileW * 0.9, tileH * 0.8);
  });
  return scene.add.image(cx, cy, tex).setDisplaySize(tileW, tileH).setDepth(5);
}
