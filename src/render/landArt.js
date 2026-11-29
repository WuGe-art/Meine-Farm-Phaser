/* ══════════════════════════════════════
   Landschaft — gezeichnete Felder, Boden-Struktur, Zaun

   Alles wird einmal aus einfachen Formen gezeichnet und als Bild
   gespeichert („gebacken"). Danach kostet ein Feld beim Anzeigen fast
   nichts mehr, egal wie viele Formen es enthält.
   ══════════════════════════════════════ */

// Doppelte Auflösung → scharf auch im Zoom. Felder (128) werden so 256 Pixel
// groß: eine Zweierpotenz, nur dafür berechnet die Grafikkarte Zwischenstufen
// zum sauberen Verkleinern.
export const LAND_TEX_SCALE = 2;

// Zeichnet mit paint(g) in ein Bild der Größe w × h und meldet es unter key an.
export function bakeTexture(scene, key, w, h, paint, scale = LAND_TEX_SCALE) {
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.scaleCanvas(scale, scale);
  paint(g);
  g.generateTexture(key, Math.round(w * scale), Math.round(h * scale));
  g.destroy();
  return key;
}

// Fester Zufall: gleiche Zahl → gleiche Folge. So sieht ein Feld immer gleich aus.
export function seededRandom(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/* ─── Bausteine ─── */

export function paintRoundTree(g, x, y, s, colors) {
  g.fillStyle(0x000000, 0.12); g.fillEllipse(x, y + 1, 26 * s, 8 * s);          // Schatten
  g.fillStyle(0x7a5230); g.fillRoundedRect(x - 3 * s, y - 15 * s, 6 * s, 15 * s, 2);
  g.fillStyle(colors[0]); g.fillCircle(x, y - 25 * s, 15 * s);
  g.fillStyle(colors[1]); g.fillCircle(x - 6 * s, y - 29 * s, 10 * s); g.fillCircle(x + 7 * s, y - 23 * s, 9 * s);
  g.fillStyle(colors[2], 0.9); g.fillCircle(x - 3 * s, y - 32 * s, 6 * s);
}

export function paintFir(g, x, y, s) {
  g.fillStyle(0x000000, 0.12); g.fillEllipse(x, y + 1, 22 * s, 7 * s);
  g.fillStyle(0x6d4c2e); g.fillRect(x - 2.5 * s, y - 8 * s, 5 * s, 8 * s);
  const tiers = [[16, 8, 22], [13, 20, 20], [9, 31, 16]];                           // Breite, Höhe ab Boden, Höhe der Stufe
  tiers.forEach(([w, up, h], i) => {
    g.fillStyle(i === 2 ? 0x2e7d32 : 0x1f6a2a);
    g.fillTriangle(x - w * s, y - up * s, x + w * s, y - up * s, x, y - (up + h) * s);
  });
}

export function paintBush(g, x, y, s, color, alpha = 1) {
  g.fillStyle(color, alpha);
  g.fillCircle(x - 6 * s, y, 7 * s); g.fillCircle(x + 6 * s, y, 7 * s); g.fillCircle(x, y - 5 * s, 8 * s);
}

export function paintFlower(g, x, y, color) {
  g.lineStyle(1.5, 0x3d8b40); g.lineBetween(x, y, x, y + 9);
  g.fillStyle(color);
  g.fillCircle(x - 3, y, 3); g.fillCircle(x + 3, y, 3); g.fillCircle(x, y - 3, 3); g.fillCircle(x, y + 3, 3);
  g.fillStyle(0xffe066); g.fillCircle(x, y, 2);
}

export function paintHayBale(g, x, y) {
  g.fillStyle(0x000000, 0.12); g.fillEllipse(x, y + 12, 38, 8);
  g.fillStyle(0xe7c45e); g.fillRoundedRect(x - 18, y - 11, 32, 22, 10);
  g.fillStyle(0xd3a742); g.fillEllipse(x + 12, y, 13, 22);
  g.lineStyle(1.5, 0xb18a2e); g.strokeEllipse(x + 12, y, 7, 13); g.strokeEllipse(x + 12, y, 2, 4);
  g.lineStyle(1, 0xc9a23c, 0.8); g.lineBetween(x - 12, y - 6, x + 4, y - 6); g.lineBetween(x - 14, y + 2, x + 4, y + 2);
}

export function paintRock(g, x, y, s, light) {
  g.fillStyle(0x000000, 0.14); g.fillEllipse(x, y + 5 * s, 26 * s, 7 * s);
  g.fillStyle(light ? 0xa9a39b : 0x8e8880);
  g.fillPoints([{ x: x - 12 * s, y: y + 5 * s }, { x: x - 9 * s, y: y - 5 * s }, { x: x - 1 * s, y: y - 10 * s }, { x: x + 9 * s, y: y - 6 * s }, { x: x + 13 * s, y: y + 5 * s }], true);
  g.fillStyle(0xffffff, 0.28);
  g.fillPoints([{ x: x - 8 * s, y: y - 4 * s }, { x: x - 1 * s, y: y - 9 * s }, { x: x + 2 * s, y: y - 3 * s }], true);
}

/* ─── Felder (128 × 128) ─── */
// Felder mit eigenem Boden bekommen eine abgerundete Fläche, damit an den
// Ecken die Wiese durchscheint und das Ganze wie gewachsen aussieht.

export const LAND_PAINTERS = {
  wald(g) {
    const rnd = seededRandom(11);
    g.fillStyle(0x3f8f46); g.fillRoundedRect(3, 3, 122, 122, 16);
    g.fillStyle(0x2f7a38, 0.6);
    for (let i = 0; i < 6; i++) g.fillEllipse(14 + rnd() * 100, 16 + rnd() * 100, 30, 16);
    const greens = [0x2e7d32, 0x43a047, 0x7cc47f];
    const trees = [[30, 50, 0.95, 'r'], [70, 44, 0.9, 'f'], [104, 56, 0.9, 'r'], [50, 84, 1.0, 'f'], [90, 92, 1.05, 'r'], [22, 112, 0.95, 'r'], [64, 120, 0.9, 'f'], [110, 118, 0.85, 'f']];
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, kind]) => (kind === 'f' ? paintFir(g, x, y, s) : paintRoundTree(g, x, y, s, greens)));
  },

  feld(g) {
    g.fillStyle(0xd9b56b); g.fillRoundedRect(3, 3, 122, 122, 14);
    for (let row = 0; row < 7; row++) {
      const y = 18 + row * 16;
      g.fillStyle(0xc59a48, 0.55); g.fillRoundedRect(9, y + 5, 110, 4, 2);          // Furche
      for (let x = 14; x <= 114; x += 10) {
        g.lineStyle(1.5, 0xb88a2f); g.lineBetween(x, y + 6, x, y - 4);
        g.fillStyle((x / 10 + row) % 2 ? 0xf6d55c : 0xedc43f);
        g.fillEllipse(x, y - 6, 5, 9);
      }
    }
  },

  heuwiese(g) {
    g.fillStyle(0xa6d26c); g.fillRoundedRect(3, 3, 122, 122, 14);
    g.fillStyle(0xbfe08a, 0.7);
    for (let i = 0; i < 6; i++) g.fillRoundedRect(8, 12 + i * 20, 112, 7, 3);       // Mäh-Streifen
    paintHayBale(g, 36, 44); paintHayBale(g, 90, 62); paintHayBale(g, 50, 98);
  },

  obstgarten(g) {
    const greens = [0x43a047, 0x66bb6a, 0xa5d6a7];
    const rnd = seededRandom(5);
    [[34, 60], [94, 58], [36, 116], [94, 114]].forEach(([x, y]) => {
      paintRoundTree(g, x, y, 1.05, greens);
      for (let i = 0; i < 4; i++) {
        g.fillStyle(0xe53935); g.fillCircle(x - 11 + rnd() * 22, y - 38 + rnd() * 22, 2.8);
      }
    });
  },

  blumenfeld(g) {
    const colors = [0xff6f91, 0xffc75f, 0xffffff, 0xc77dff, 0xff9671, 0xf9f871];
    g.fillStyle(0x6fae5b, 0.5);
    for (let row = 0; row < 4; row++) g.fillRoundedRect(8, 30 + row * 26, 112, 8, 4);  // Beete
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        paintFlower(g, 16 + col * 16 + (row % 2) * 4, 22 + row * 26, colors[(row * 3 + col) % colors.length]);
      }
    }
  },

  steinbruch(g) {
    const rnd = seededRandom(23);
    g.fillStyle(0xbdb5aa); g.fillRoundedRect(3, 3, 122, 122, 14);
    g.fillStyle(0x9f978c); g.fillEllipse(64, 70, 96, 70);                            // Grube
    g.fillStyle(0x8a8278, 0.7); g.fillEllipse(64, 76, 70, 44);
    for (let i = 0; i < 14; i++) { g.fillStyle(0x7d766d, 0.5); g.fillCircle(14 + rnd() * 100, 14 + rnd() * 100, 1.5 + rnd() * 2); }
    paintRock(g, 34, 50, 1.2, true); paintRock(g, 86, 44, 1.0, false); paintRock(g, 60, 78, 1.5, true);
    paintRock(g, 98, 92, 1.1, true); paintRock(g, 30, 100, 0.9, false);
  },

  hotel(g) {
    g.fillStyle(0x000000, 0.13); g.fillEllipse(64, 112, 100, 14);
    g.fillStyle(0xfff3d6); g.fillRect(22, 52, 84, 60);                               // Wand
    g.lineStyle(1.5, 0xc9b48a); g.strokeRect(22, 52, 84, 60);
    g.fillStyle(0xc0392b); g.fillTriangle(14, 54, 114, 54, 64, 18);                  // Dach
    g.fillStyle(0xa93226); g.fillRect(14, 52, 100, 5);
    g.fillStyle(0x8d6e63); g.fillRect(84, 24, 9, 18);                                // Schornstein
    g.fillStyle(0x90caf9);
    [[30, 62], [52, 62], [76, 62], [30, 86], [84, 86]].forEach(([x, y]) => g.fillRect(x, y, 14, 14));
    g.lineStyle(1.5, 0x5d7ea8);
    [[30, 62], [52, 62], [76, 62], [30, 86], [84, 86]].forEach(([x, y]) => g.strokeRect(x, y, 14, 14));
    g.fillStyle(0x6d4c41); g.fillRoundedRect(54, 84, 20, 28, { tl: 8, tr: 8, bl: 0, br: 0 });  // Tür
    g.fillStyle(0xffd54f); g.fillCircle(69, 99, 1.8);
    g.fillStyle(0x2e7d32); g.fillRoundedRect(46, 44, 36, 11, 3);                     // Schild
    g.fillStyle(0xffffff); g.fillCircle(54, 49.5, 2); g.fillCircle(64, 49.5, 2); g.fillCircle(74, 49.5, 2);
  },
};

// Wasser verbindet sich mit Nachbarn. mask: Bit 1 = oben, 2 = rechts, 4 = unten, 8 = links.
export function paintWater(g, kind, mask) {
  const c = 64;
  const arms = mask || (kind === 'bach' ? 10 : 0);         // Bach ohne Nachbarn: von links nach rechts
  const width = kind === 'bach' ? 30 : 26;
  const ends = [[1, c, 0], [2, 128, c], [4, c, 128], [8, 0, c]];

  const shape = (grow) => {
    const w = width + grow * 2;
    for (const [bit, ex, ey] of ends) {
      if (!(arms & bit)) continue;
      if (ex === c) g.fillRect(c - w / 2, Math.min(c, ey), w, 64);
      else g.fillRect(Math.min(c, ex), c - w / 2, 64, w);
    }
    if (kind === 'teich') g.fillEllipse(c, c + 2, 96 + grow * 2, 76 + grow * 2);
    else g.fillCircle(c, c, w / 2 + (arms === 5 || arms === 10 ? 0 : 3));
  };

  g.fillStyle(0xd9c896); shape(6);          // Ufer
  g.fillStyle(0x3aa7e0); shape(1.5);        // dunkler Rand
  g.fillStyle(0x5ec3f5); shape(0);          // Wasser

  // Glanzlichter
  g.fillStyle(0xffffff, 0.55);
  if (kind === 'teich') {
    g.fillRoundedRect(40, 50, 18, 3, 1.5); g.fillRoundedRect(70, 74, 14, 3, 1.5); g.fillRoundedRect(52, 84, 10, 3, 1.5);
    // Seerosen und Schilf
    g.fillStyle(0x4caf50); g.fillCircle(84, 54, 7); g.fillCircle(46, 76, 6);
    g.fillStyle(0x5ec3f5); g.fillTriangle(84, 54, 92, 50, 92, 58); g.fillTriangle(46, 76, 52, 72, 53, 79);
    g.fillStyle(0xff8fab); g.fillCircle(83, 53, 2.5);
    g.lineStyle(2, 0x558b2f); g.lineBetween(26, 78, 24, 56); g.lineBetween(31, 80, 32, 60); g.lineBetween(100, 82, 103, 62);
    g.fillStyle(0x6d4c41); g.fillRoundedRect(22, 52, 4, 9, 2); g.fillRoundedRect(30, 56, 4, 9, 2); g.fillRoundedRect(101, 58, 4, 9, 2);
  } else {
    if (arms & 10) { g.fillRoundedRect(20, 60, 16, 3, 1.5); g.fillRoundedRect(84, 66, 14, 3, 1.5); }
    if (arms & 5) { g.fillRoundedRect(60, 18, 3, 14, 1.5); g.fillRoundedRect(66, 92, 3, 12, 1.5); }
    g.fillRoundedRect(56, 62, 14, 3, 1.5);
    // Steine im Bach
    g.fillStyle(0x9e9e9e); g.fillEllipse(48, 70, 9, 6); g.fillEllipse(78, 58, 7, 5);
  }
}

// Wildes Land (noch nicht gekauft): Büsche und Bäume, je nach Variante
export function paintWild(g, variant) {
  const rnd = seededRandom(100 + variant * 17);
  for (let i = 0; i < 9; i++) { g.fillStyle(0x1f3d22, 0.16); g.fillEllipse(10 + rnd() * 108, 10 + rnd() * 108, 26, 12); }
  const items = [];
  for (let i = 0; i < 3 + variant % 2; i++) items.push({ x: 18 + rnd() * 92, y: 34 + rnd() * 84, tree: rnd() < 0.45, s: 0.7 + rnd() * 0.35 });
  items.sort((a, b) => a.y - b.y).forEach(it => {
    if (it.tree) paintRoundTree(g, it.x, it.y, it.s, [0x2c6b33, 0x357a3c, 0x4c9153]);
    else paintBush(g, it.x, it.y, it.s * 1.2, 0x2f6f37, 0.9);
  });
}

// Boden-Struktur: Grasbüschel und Tupfen, halb durchsichtig (wird gekachelt)
export function paintGroundDetail(g, size) {
  const rnd = seededRandom(7);
  for (let i = 0; i < 46; i++) {
    const x = 10 + rnd() * (size - 20), y = 10 + rnd() * (size - 20);
    const dark = rnd() < 0.55;
    g.lineStyle(1.5, dark ? 0x1b4d1f : 0xffffff, dark ? 0.16 : 0.2);
    g.lineBetween(x, y, x - 2.5, y - 6); g.lineBetween(x, y, x, y - 7); g.lineBetween(x, y, x + 2.5, y - 6);
  }
  for (let i = 0; i < 30; i++) {
    g.fillStyle(rnd() < 0.5 ? 0x1b4d1f : 0xffffff, 0.1);
    g.fillCircle(6 + rnd() * (size - 12), 6 + rnd() * (size - 12), 1.5 + rnd() * 2.5);
  }
}

/* ─── Bild-Namen ─── */

export function landTexture(scene, landType, mask) {
  if (landType === 'bach' || landType === 'teich') {
    return bakeTexture(scene, `land_${landType}_${mask}`, 128, 128, g => paintWater(g, landType, mask));
  }
  const paint = LAND_PAINTERS[landType];
  return paint ? bakeTexture(scene, 'land_' + landType, 128, 128, paint) : null;
}

export function wildTexture(scene, variant) {
  return bakeTexture(scene, 'wild_' + variant, 128, 128, g => paintWild(g, variant));
}

export function groundDetailTexture(scene) {
  return bakeTexture(scene, 'ground_detail', 256, 256, g => paintGroundDetail(g, 256), 1);
}

// Felder mit eigenem, deckendem Boden (die anderen stehen auf der Wiese)
export const LAND_HAS_OWN_GROUND = { wald: true, feld: true, heuwiese: true, steinbruch: true };

/* ─── Zaun um das eigene Land ─── */
// edges: [{ x1, y1, x2, y2 }] in Welt-Pixeln, waagerecht oder senkrecht
export function paintFence(g, edges) {
  g.clear();
  const rail = 0xb07a45, post = 0x8a5a2b, shadow = 0x000000;
  for (const e of edges) {
    const horizontal = e.y1 === e.y2;
    const length = horizontal ? e.x2 - e.x1 : e.y2 - e.y1;
    const posts = Math.max(2, Math.round(length / 32) + 1);
    if (horizontal) {
      g.fillStyle(shadow, 0.12); g.fillRect(e.x1, e.y1 + 2, length, 3);
      g.lineStyle(3, rail); g.lineBetween(e.x1, e.y1 - 7, e.x2, e.y1 - 7); g.lineBetween(e.x1, e.y1 - 2, e.x2, e.y1 - 2);
      g.fillStyle(post);
      for (let i = 0; i < posts; i++) g.fillRoundedRect(e.x1 + (length * i) / (posts - 1) - 2.5, e.y1 - 11, 5, 13, 2);
    } else {
      g.lineStyle(3, rail); g.lineBetween(e.x1, e.y1, e.x1, e.y2);
      g.fillStyle(post);
      for (let i = 0; i < posts; i++) g.fillRoundedRect(e.x1 - 2.5, e.y1 + (length * i) / (posts - 1) - 9, 5, 13, 2);
    }
  }
}
