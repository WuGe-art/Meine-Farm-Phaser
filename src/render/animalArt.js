/* ══════════════════════════════════════
   Tier-Zeichnungen

   Jede Tierart ist eine kleine Vektor-Zeichnung (SVG), die beim Start in
   ein Bild umgewandelt wird. So sehen die Tiere auf jedem Gerät gleich aus
   und bleiben beim Zoomen scharf. Kein Bild kommt aus einer Datei.

   Zeichenfläche: 128 × 128, die Füße stehen bei y ≈ 120.
   Stil: von vorn, runder Körper, großer Kopf, dunkle Umrisslinie.
   ══════════════════════════════════════ */

import { ANIMAL_COATS, getCoat } from '../config/content.js';

export const ANIMAL_ART_SIZE = 128;
export const ANIMAL_TEXTURE_SIZE = 256;      // doppelt gerastert; 256 ist eine Zweierpotenz → saubere Kanten beim Verkleinern
export const ANIMAL_ORIGIN_Y = 0.94;         // Füße des Tiers im Bild

export const A = (() => {
  const LINE = '#4b3a2e';
  const O = `stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const thin = `stroke="${LINE}" stroke-width="2" stroke-linecap="round" fill="none"`;

  const ellipse = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${O} ${extra}/>`;
  const circle = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${O}/>`;
  const plain = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const path = (d, fill) => `<path d="${d}" fill="${fill}" ${O}/>`;
  const line = d => `<path d="${d}" ${thin}/>`;
  const rot = (deg, cx, cy) => `transform="rotate(${deg} ${cx} ${cy})"`;

  // Augen: dunkel mit Glanzpunkt; „hell" mit weißem Augapfel für dunkle Gesichter
  const eye = (x, y, r = 4.2) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b2118"/><circle cx="${x - r * 0.32}" cy="${y - r * 0.36}" r="${r * 0.36}" fill="#fff"/>`;
  const eyeLight = (x, y) =>
    `<circle cx="${x}" cy="${y}" r="5.4" fill="#fff"/><circle cx="${x}" cy="${y + 0.6}" r="3.2" fill="#2b2118"/><circle cx="${x - 1}" cy="${y - 0.8}" r="1.1" fill="#fff"/>`;
  const eyes = (y, dx = 10, r) => eye(64 - dx, y, r) + eye(64 + dx, y, r);
  const blush = (y, dx = 16) =>
    `<ellipse cx="${64 - dx}" cy="${y}" rx="5" ry="3" fill="#ff8fa3" opacity="0.55"/><ellipse cx="${64 + dx}" cy="${y}" rx="5" ry="3" fill="#ff8fa3" opacity="0.55"/>`;

  // Beine: zwei kurze Stempel mit Huf/Pfote
  const legs = (y, dx, w, h, fill, hoof) => [64 - dx, 64 + dx].map(x =>
    `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w / 2.4}" fill="${fill}" ${O}/>` +
    (hoof ? `<path d="M${x - w / 2 + 1.5} ${y + h - 4.5} h${w - 3} v2 a3 3 0 0 1 -3 3 h${-(w - 9)} a3 3 0 0 1 -3 -3 z" fill="${hoof}"/>` : '')
  ).join('');
  const paws = (y, dx, fill) => plainOutlined(64 - dx, y, 9, 6, fill) + plainOutlined(64 + dx, y, 9, 6, fill);
  function plainOutlined(cx, cy, rx, ry, fill) { return ellipse(cx, cy, rx, ry, fill); }

  // Wolle: Wolke aus Kreisen, innen ohne Linien
  const wool = (cx, cy, rx, ry, fill, bumps = 11, r = 9) => {
    let out = '';
    for (let i = 0; i < bumps; i++) {
      const a = (i / bumps) * Math.PI * 2;
      out += circle((cx + Math.cos(a) * rx).toFixed(1), (cy + Math.sin(a) * ry).toFixed(1), r, fill);
    }
    // Innen abdecken, damit nur der gewellte Rand bleibt. Die Abdeckung darf
    // nicht über die Kerben zwischen den Kreisen hinausreichen.
    const spacing = (2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2)) / bumps;
    const notch = Math.sqrt(Math.max(0, r * r - (spacing / 2) * (spacing / 2)));
    const grow = Math.min(r * 0.6, notch * 0.8);
    return out + plain(cx, cy, rx + grow, ry + grow, fill);
  };

  const nostrils = (y, dx = 4, fill = '#b8687c') =>
    plain(64 - dx, y, 1.8, 2.6, fill) + plain(64 + dx, y, 1.8, 2.6, fill);
  const smile = (y, w = 5) => line(`M${64 - w} ${y} q${w} ${w * 0.8} ${w * 2} 0`);

  return { LINE, O, ellipse, circle, plain, path, line, rot, eye, eyeLight, eyes, blush, legs, paws, wool, nostrils, smile };
})();

// Jede Funktion liefert die Formen eines Tiers (von hinten nach vorn).
export const ANIMAL_ART = {
  huhn(gender, c) {
    const rooster = gender === 'm';
    const { body, wing } = { body: '#fff8ea', wing: '#f1e3c6', ...c };
    const comb = rooster ? 8 : 5.5;
    return [
      // Schwanzfedern (nur Hahn)
      rooster ? A.path('M84 78 C108 70 112 44 96 34 C102 52 92 62 80 66 Z', '#2a9d8f') +
                A.path('M86 82 C114 84 120 60 110 48 C110 66 98 72 84 74 Z', '#264653') : '',
      // Beine
      A.line('M55 106 v11 M55 117 l-5 3 M55 117 l5 3 M55 117 v4') .replace(/stroke="#4b3a2e"/g, 'stroke="#e08a1e"').replace(/stroke-width="2"/g, 'stroke-width="3"'),
      A.line('M73 106 v11 M73 117 l-5 3 M73 117 l5 3 M73 117 v4').replace(/stroke="#4b3a2e"/g, 'stroke="#e08a1e"').replace(/stroke-width="2"/g, 'stroke-width="3"'),
      // Körper und Flügel
      A.ellipse(64, 84, 30, 25, body),
      A.path('M36 82 C34 94 42 102 52 98 C44 94 42 88 44 80 Z', wing),
      A.path('M92 82 C94 94 86 102 76 98 C84 94 86 88 84 80 Z', wing),
      // Kamm
      A.circle(55, 32, comb, '#e5383b') + A.circle(64, 28, comb + 1, '#e5383b') + A.circle(73, 32, comb, '#e5383b'),
      // Kopf
      A.circle(64, 52, 21, body),
      // Kehllappen, Schnabel
      A.ellipse(64, 68, 4.5, rooster ? 7.5 : 5.5, '#e5383b'),
      A.path('M56 56 L72 56 L64 66 Z', '#f6a623'),
      A.eyes(49, 9), A.blush(57, 15),
    ];
  },

  hund(gender, c) {
    const { fur, dark, light } = { fur: '#c98b4b', dark: '#8a5a2b', light: '#f6e2c0', ...c };
    return [
      A.path('M86 92 C104 88 108 70 100 62 C100 76 92 82 82 84 Z', fur),          // Schwanz
      A.ellipse(64, 92, 27, 23, fur),
      A.plain(64, 98, 15, 14, light),
      A.paws(113, 13, light),
      A.ellipse(40, 56, 9, 17, dark, A.rot(14, 40, 56)),                             // Schlappohren
      A.ellipse(88, 56, 9, 17, dark, A.rot(-14, 88, 56)),
      A.circle(64, 54, 25, fur),
      A.plain(74, 47, 9, 9, dark, 'opacity="0.55"'),                                 // Augenfleck
      A.ellipse(64, 63, 13, 10, light),
      A.plain(64, 58, 5, 3.8, '#2b2118'),                                            // Nase
      A.line('M64 62 v4 M64 66 q-4 4 -8 1 M64 66 q4 4 8 1'),
      A.path('M61 68 q3 8 6 0 Z', '#ff7b93'),                                        // Zunge
      A.eyes(47, 10),
    ];
  },

  kaninchen(gender, c) {
    const { fur, inner, shade } = { fur: '#f4f1ec', inner: '#ffb3c1', shade: '#ddd6cc', ...c };
    return [
      A.ellipse(54, 26, 7.5, 21, fur, A.rot(-6, 54, 26)) + A.plain(54, 27, 3.6, 15, inner, A.rot(-6, 54, 27)),
      A.ellipse(74, 26, 7.5, 21, fur, A.rot(6, 74, 26)) + A.plain(74, 27, 3.6, 15, inner, A.rot(6, 74, 27)),
      A.circle(88, 100, 8, '#ffffff'),                                               // Puschel
      A.ellipse(64, 94, 24, 22, fur),
      A.plain(64, 100, 13, 13, '#ffffff'),
      A.paws(115, 12, fur),
      A.circle(64, 62, 23, fur),
      A.plain(56, 70, 7, 6, '#ffffff') + A.plain(72, 70, 7, 6, '#ffffff'),            // Bäckchen
      A.path('M61 64 h6 l-3 4 z', inner),                                            // Nase
      A.line('M64 68 v3 M64 71 q-3 3 -6 1 M64 71 q3 3 6 1'),
      `<rect x="61.5" y="72.5" width="5" height="5" rx="1" fill="#fff" stroke="${A.LINE}" stroke-width="1.5"/>`,
      A.line('M44 66 l-9 -2 M44 70 l-9 2 M84 66 l9 -2 M84 70 l9 2').replace('stroke-width="2"', 'stroke-width="1.3"'),
      A.eyes(57, 10), A.blush(64, 17).replace(/0\.55/g, '0.35'),
      A.plain(64, 46, 9, 4, shade, 'opacity="0.0"'),
    ];
  },

  schwein(gender, c) {
    const { skin, dark } = { skin: '#f8b9c6', dark: '#ef93aa', ...c };
    return [
      A.line('M92 88 q10 -2 8 6 q-2 6 -7 2 q-2 -4 4 -4').replace('stroke-width="2"', 'stroke-width="3"').replace('#4b3a2e', '#d9768f'),
      A.legs(104, 15, 11, 14, dark, '#7a4a56'),
      A.ellipse(64, 90, 31, 24, skin),
      A.path('M40 44 L36 26 L54 34 Z', dark),                                        // Ohren
      A.path('M88 44 L92 26 L74 34 Z', dark),
      A.circle(64, 56, 26, skin),
      A.ellipse(64, 65, 13, 9.5, dark),
      A.nostrils(65, 4.5, '#c15f7c'),
      A.eyes(50, 11), A.blush(60, 19),
      A.smile(77, 4),
    ];
  },

  kuh(gender, c) {
    const { white, black, pink } = { white: '#fdfbf7', black: '#3a3a3a', pink: '#f8c9d1', ...c };
    return [
      A.legs(104, 15, 11, 14, white, '#3a3a3a'),
      '<clipPath id="kb"><ellipse cx="64" cy="90" rx="30" ry="24"/></clipPath>',
      A.ellipse(64, 90, 30, 24, white),
      `<g clip-path="url(#kb)"><circle cx="42" cy="84" r="12" fill="${black}"/><circle cx="86" cy="100" r="13" fill="${black}"/><circle cx="70" cy="70" r="7" fill="${black}"/></g>`,
      A.ellipse(64, 90, 30, 24, 'none'),
      // Hörner und Ohren
      A.path('M50 34 C44 30 44 22 48 20 C50 26 54 28 56 32 Z', '#efe3c8'),
      A.path('M78 34 C84 30 84 22 80 20 C78 26 74 28 72 32 Z', '#efe3c8'),
      A.ellipse(37, 46, 11, 6.5, white, A.rot(-18, 37, 46)) + A.plain(37, 46, 6, 3, pink, A.rot(-18, 37, 46)),
      A.ellipse(91, 46, 11, 6.5, white, A.rot(18, 91, 46)) + A.plain(91, 46, 6, 3, pink, A.rot(18, 91, 46)),
      '<clipPath id="kh"><circle cx="64" cy="54" r="23"/></clipPath>',
      A.circle(64, 54, 23, white),
      `<g clip-path="url(#kh)"><circle cx="84" cy="38" r="13" fill="${black}"/></g>`,
      A.circle(64, 54, 23, 'none'),
      A.ellipse(64, 66, 16, 10.5, pink),
      A.nostrils(66, 5.5),
      A.eyes(50, 10),
      // Glocke
      A.circle(64, 80, 5, '#f4c430') + A.plain(64, 82, 1.6, 1.6, A.LINE),
    ];
  },

  esel(gender, c) {
    const { fur, dark, light, inner } = { fur: '#a3a7ad', dark: '#6f747b', light: '#f3eee4', inner: '#d9a3a8', ...c };
    return [
      A.legs(106, 13, 10, 12, fur, '#4a4a4a'),
      A.ellipse(64, 92, 26, 22, fur),
      A.plain(64, 98, 14, 13, light),
      A.ellipse(47, 24, 7.5, 21, fur, A.rot(-14, 47, 24)) + A.plain(47, 25, 3.5, 15, inner, A.rot(-14, 47, 25)),
      A.ellipse(81, 24, 7.5, 21, fur, A.rot(14, 81, 24)) + A.plain(81, 25, 3.5, 15, inner, A.rot(14, 81, 25)),
      A.ellipse(64, 56, 20, 25, fur),
      A.path('M56 34 l3 -8 l3 7 l2 -9 l2 9 l3 -7 l3 8 Z', dark),                     // Mähne
      A.ellipse(64, 70, 15, 11, light),
      A.nostrils(70, 5, '#8b8480'),
      A.smile(76, 4),
      A.eyes(50, 10),
    ];
  },

  schaf(gender, c) {
    const { woolC, face, hoof } = { woolC: '#fbfbf8', face: '#5b524a', hoof: '#3d3833', ...c };
    return [
      A.legs(104, 13, 9, 14, face, hoof),
      A.wool(64, 88, 24, 18, woolC, 12, 9.5),
      A.ellipse(43, 58, 8.5, 5, face, A.rot(-12, 43, 58)),
      A.ellipse(85, 58, 8.5, 5, face, A.rot(12, 85, 58)),
      A.ellipse(64, 60, 16, 18, face),
      A.wool(64, 43, 11, 5, woolC, 7, 6.5),                                          // Wollschopf
      A.eyeLight(57, 58) + A.eyeLight(71, 58),
      A.line('M64 66 v4 M64 70 q-3 3 -5 1 M64 70 q3 3 5 1').replace('#4b3a2e', '#f2b8c0'),
    ];
  },

  pferd(gender, c) {
    const { fur, dark, light } = { fur: '#b9692a', dark: '#5e3518', light: '#ecc9a2', ...c };
    return [
      A.path('M86 84 C104 84 106 104 98 116 C98 104 92 98 84 96 Z', dark),          // Schweif
      A.legs(106, 13, 10, 12, fur, '#3d2a1c'),
      A.ellipse(64, 92, 26, 22, fur),
      A.path('M48 34 L46 16 L58 28 Z', fur),                                         // Ohren
      A.path('M80 34 L82 16 L70 28 Z', fur),
      A.path('M78 30 C92 34 94 56 86 70 C86 54 82 44 74 38 Z', dark),               // Mähne seitlich
      A.ellipse(64, 54, 19, 26, fur),
      A.plain(64, 46, 4, 12, '#fff8ee'),                                             // Blesse
      A.path('M54 30 C58 24 70 24 74 30 C70 36 62 40 54 38 Z', dark),               // Stirnschopf
      A.ellipse(64, 70, 15, 11, light),
      A.nostrils(70, 5, '#8a5a3c'),
      A.smile(76, 4),
      A.eyes(51, 11),
    ];
  },

  ziege(gender, c) {
    const { fur, shade, horn, muzzle } = { fur: '#f6f0e4', shade: '#d9cdb8', horn: '#cdbb9d', muzzle: '#f7e3dc', ...c };
    return [
      A.legs(106, 13, 9, 12, fur, '#4a4038'),
      A.ellipse(64, 92, 25, 21, fur),
      // Hörner: schmal und nach hinten gebogen
      A.path('M56 38 C50 30 40 26 36 16 C46 16 58 24 62 36 Z', horn),
      A.path('M72 38 C78 30 88 26 92 16 C82 16 70 24 66 36 Z', horn),
      A.ellipse(41, 58, 10, 5, fur, A.rot(28, 41, 58)),                              // Hängeohren
      A.ellipse(87, 58, 10, 5, fur, A.rot(-28, 87, 58)),
      A.path('M58 76 L64 91 L70 76 Z', shade),                                       // Bart
      A.ellipse(64, 56, 18, 22, fur),
      A.ellipse(64, 68, 10, 7.5, muzzle),
      A.line('M64 65 v4 M64 69 q-3 3 -5 1 M64 69 q3 3 5 1'),
      A.eyes(51, 9),
    ];
  },

  lama(gender, c) {
    const { fur, light, inner } = { fur: '#f4e4c1', light: '#fffaf0', inner: '#e7b8a8', ...c };
    return [
      A.legs(108, 12, 9, 11, fur, '#6b5a45'),
      A.wool(64, 96, 21, 15, fur, 11, 8.5),
      `<rect x="52" y="48" width="24" height="46" rx="11" fill="${fur}" ${A.O}/>`,   // langer Hals
      A.plain(64, 92, 12, 8, fur),
      A.ellipse(52, 18, 5.5, 14, fur, A.rot(-12, 52, 18)) + A.plain(52, 19, 2.4, 9, inner, A.rot(-12, 52, 19)),
      A.ellipse(76, 18, 5.5, 14, fur, A.rot(12, 76, 18)) + A.plain(76, 19, 2.4, 9, inner, A.rot(12, 76, 19)),
      A.ellipse(64, 42, 16, 17, fur),
      A.wool(64, 28, 7, 3, fur, 6, 5),                                               // Schopf
      A.ellipse(64, 50, 10.5, 7.5, light),
      A.line('M64 48 v4 M64 52 q-3 3 -5 1 M64 52 q3 3 5 1'),
      A.eyes(39, 8, 3.8),
    ];
  },

  katze(gender, c) {
    const { fur, dark, white, pink } = { fur: '#f4a45a', dark: '#d27f2f', white: '#fff6ea', pink: '#ff9eb1', ...c };
    return [
      A.path('M82 100 C104 104 110 82 98 72 C94 78 100 90 84 90 Z', fur),           // Schwanz
      A.ellipse(64, 95, 22, 21, fur),
      A.plain(64, 101, 12, 12, white),
      A.paws(115, 11, white),
      A.path('M42 46 L40 24 L58 36 Z', fur) + A.path('M46 40 L45 31 L52 36 Z', pink).replace(A.O, ''),
      A.path('M86 46 L88 24 L70 36 Z', fur) + A.path('M82 40 L83 31 L76 36 Z', pink).replace(A.O, ''),
      A.ellipse(64, 58, 25, 21, fur),
      A.line('M64 40 v7 M56 41 l2 6 M72 41 l-2 6').replace('#4b3a2e', dark).replace('stroke-width="2"', 'stroke-width="3"'),
      A.plain(57, 66, 7.5, 6, white) + A.plain(71, 66, 7.5, 6, white),
      A.path('M61 61 h6 l-3 4 z', pink),
      A.line('M64 65 v2 M64 67 q-3 3 -6 1 M64 67 q3 3 6 1'),
      A.line('M44 62 l-10 -3 M44 66 l-10 2 M84 62 l10 -3 M84 66 l10 2').replace('stroke-width="2"', 'stroke-width="1.3"'),
      A.eyes(54, 11, 4.6),
    ];
  },

  alpaka(gender, c) {
    const { fur, light, inner } = { fur: '#dcb48a', light: '#f6e7d2', inner: '#c98f7f', ...c };
    return [
      A.legs(108, 12, 9, 11, fur, '#6b5a45'),
      A.wool(64, 96, 22, 15, fur, 12, 9),
      A.wool(64, 72, 9, 16, fur, 10, 7),                                             // wolliger Hals
      A.path('M50 30 L46 16 L58 24 Z', fur),
      A.path('M78 30 L82 16 L70 24 Z', fur),
      A.wool(64, 38, 15, 13, fur, 11, 8),                                            // Wuschelkopf
      A.ellipse(64, 46, 12, 11, light),
      A.line('M64 48 v4 M64 52 q-3 3 -5 1 M64 52 q3 3 5 1'),
      A.eyes(43, 7, 3.6),
      A.blush(49, 11).replace(/rx="5"/g, 'rx="3.5"'),
    ];
  },

  pinguin(gender, c) {
    const { dark, white, orange } = { dark: '#313948', white: '#ffffff', orange: '#f6a623', ...c };
    return [
      A.ellipse(34, 84, 7.5, 19, dark, A.rot(16, 34, 84)),                           // Flügel
      A.ellipse(94, 84, 7.5, 19, dark, A.rot(-16, 94, 84)),
      A.ellipse(52, 116, 11, 5.5, orange) + A.ellipse(76, 116, 11, 5.5, orange),    // Füße
      A.ellipse(64, 76, 29, 40, dark),
      A.plain(64, 86, 19.5, 27, white),
      A.plain(55, 52, 10, 11, white) + A.plain(73, 52, 10, 11, white),               // Gesicht
      A.path('M57 60 L71 60 L64 70 Z', orange),
      A.eye(55, 52, 4) + A.eye(73, 52, 4),
      A.blush(62, 17),
    ];
  },
};

// Farben je Fellfarbe. Fehlt ein Eintrag, gelten die Standardfarben der
// Zeichnung. Namen und Seltenheit stehen in ANIMAL_COATS (src/config/content.js).
export const ANIMAL_COAT_COLORS = {
  huhn: {
    braun: { body: '#c9622e', wing: '#a84e22' }, schwarz: { body: '#45454d', wing: '#2a2a31' }, gold: { body: '#f5c542', wing: '#dba520' },
  },
  hund: {
    schwarz: { fur: '#45403c', dark: '#262321', light: '#b8a48c' }, weiss: { fur: '#f7f3ea', dark: '#d8cdb8', light: '#ffffff' },
    gold: { fur: '#f0b54a', dark: '#c98a1e', light: '#fff0cc' },
  },
  kaninchen: {
    grau: { fur: '#b9bcc2' }, braun: { fur: '#b8845a' }, schwarz: { fur: '#4b4744' }, rosa: { fur: '#ffc2dc', inner: '#ff8fb8' },
  },
  schwein: {
    gefleckt: { skin: '#5f5757', dark: '#403a3a' }, braun: { skin: '#b8845f', dark: '#96664a' }, gold: { skin: '#f7cf5a', dark: '#e0ad2b' },
  },
  kuh: {
    rotbunt: { black: '#a0522d' }, braun: { white: '#c49a6c', black: '#8f6238' }, weiss: { black: '#fdfbf7' }, lila: { black: '#9b6bd6' },
  },
  esel: {
    braun: { fur: '#9a7352', dark: '#6b4c33' }, weiss: { fur: '#f2efe8', dark: '#cfc8bb' },
  },
  schaf: {
    braun: { woolC: '#b08a63' }, schwarz: { woolC: '#57534f', face: '#2f2c2a' }, gold: { woolC: '#f6d25a' },
  },
  pferd: {
    fuchs: { fur: '#d08a3c', dark: '#b56a22', light: '#f3d7b0' }, rappe: { fur: '#45403d', dark: '#1f1c1b', light: '#7a716b' },
    schimmel: { fur: '#f4f1ea', dark: '#c9c2b6', light: '#ffffff' }, palomino: { fur: '#e9b862', dark: '#fff3d6', light: '#f8e2b8' },
    regenbogen: { fur: '#fbf8ff', dark: '#c77dff', light: '#ffd6ec' },
  },
  ziege: {
    braun: { fur: '#b98a5e', shade: '#8f6540' }, schwarz: { fur: '#4b4643', shade: '#2b2826', muzzle: '#9a918a' }, gold: { fur: '#f4cc55', shade: '#d9a92c' },
  },
  lama: {
    braun: { fur: '#a9764a', light: '#e6cdb0' }, weiss: { fur: '#fbfaf6', light: '#ffffff' }, schwarz: { fur: '#45403d', light: '#9a918a' },
  },
  katze: {
    grau: { fur: '#9aa0a8', dark: '#6f757d' }, schwarz: { fur: '#403c3a', dark: '#211f1e', white: '#403c3a' },
    weiss: { fur: '#fbf8f2', dark: '#e3dccf' }, siam: { fur: '#efe2c9', dark: '#5a4334', white: '#7a5c48' },
  },
  alpaka: {
    weiss: { fur: '#fbf7ee', light: '#ffffff' }, dunkelbraun: { fur: '#8a5c3a', light: '#d9bfa3' },
    grau: { fur: '#aeb0b3', light: '#e8e8e8' }, schwarz: { fur: '#45403d', light: '#9a918a' },
  },
  pinguin: {
    blau: { dark: '#3f6f9f' }, gold: { dark: '#d4a12a' },
  },
};

// Fertiges SVG für ein Tier (gender nur beim Huhn sichtbar: Henne / Hahn)
export function animalSvg(type, gender, coat, pixelSize = ANIMAL_TEXTURE_SIZE) {
  const draw = ANIMAL_ART[type];
  if (!draw) return null;
  const colors = (ANIMAL_COAT_COLORS[type] || {})[getCoat(type, coat).key] || {};
  const body = draw(gender, colors).filter(Boolean).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${ANIMAL_ART_SIZE} ${ANIMAL_ART_SIZE}">${body}</svg>`;
}

// Name des Bildes zu einem Tier (Art, Henne/Hahn, Fellfarbe)
export function animalTextureKey(type, gender, coat) {
  return `animal_${type}_${getCoat(type, coat).key}${type === 'huhn' && gender === 'm' ? '_m' : ''}`;
}

// Alle Bilder: jede Art in jeder Fellfarbe, Hühner zusätzlich als Hahn
export function animalTextureList() {
  const list = [];
  for (const type of Object.keys(ANIMAL_ART)) {
    for (const [coat] of ANIMAL_COATS[type]) {
      list.push({ key: animalTextureKey(type, 'f', coat), type, gender: 'f', coat });
      if (type === 'huhn') list.push({ key: animalTextureKey(type, 'm', coat), type, gender: 'm', coat });
    }
  }
  return list;
}

// Wandelt ein SVG in ein Bild der Größe size × size um (über eine Zeichenfläche,
// das klappt in allen Browsern) und meldet es bei Phaser an.
export function svgToTexture(scene, key, svg, size) {
  return new Promise((resolve) => {
    if (scene.textures.exists(key)) { resolve(true); return; }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      canvas.getContext('2d').drawImage(img, 0, 0, size, size);
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas);
      resolve(true);
    };
    img.onerror = () => resolve(false);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

// Alle Tier-Bilder erzeugen. Rückgabe: Promise, erfüllt wenn alle fertig sind.
export function loadAnimalTextures(scene) {
  return Promise.all(animalTextureList().map(t =>
    svgToTexture(scene, t.key, animalSvg(t.type, t.gender, t.coat), ANIMAL_TEXTURE_SIZE)
  ));
}
