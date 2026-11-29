/* ══════════════════════════════════════
   BUILDING_CONFIG — Gebäude-Definitionen
   ══════════════════════════════════════ */

export const BUILDING_CONFIG = {
  farmhouse:     { name: 'Farmhaus',       emoji: '🏠', cap: 0,  types: [],          price: 0,    minLevel: 1,  buildDays: 0, asset: 'woodWallDoorClosed' },
  huehnerstall:  { name: 'Hühnerstall',    emoji: '🐔', cap: 5,  types: ['huhn'],    price: 80,   minLevel: 1,  buildDays: 0, asset: 'fenceHigh' },
  hundehuette:   { name: 'Hundehütte',     emoji: '🐕', cap: 2,  types: ['hund'],    price: 60,   minLevel: 1,  buildDays: 0, asset: 'woodWallWindow' },
  schweinestall: { name: 'Schweinestall',  emoji: '🐷', cap: 4,  types: ['schwein'], price: 120,  minLevel: 2,  buildDays: 0, asset: 'woodWallGateClosed' },
  scheune:       { name: 'Scheune',        emoji: '🐄', cap: 4,  types: ['kuh'],     price: 200,  minLevel: 3,  buildDays: 0, asset: 'woodWallDoorway' },
  schafstall:    { name: 'Schafstall',     emoji: '🐑', cap: 6,  types: ['schaf'],   price: 180,  minLevel: 4,  buildDays: 0, asset: 'fenceLow' },
  pferdestall:   { name: 'Pferdestall',    emoji: '🐴', cap: 3,  types: ['pferd'],   price: 350,  minLevel: 5,  buildDays: 0, asset: 'woodWallGateOpen' },
  reitplatz:     { name: 'Reitplatz',      emoji: '🏇', cap: 4,  types: ['pferd'],   price: 1500, minLevel: 5,  buildDays: 2, asset: 'planksHigh', isRiding: true, incomePerHorse: 50 },
  springplatz:   { name: 'Springplatz',    emoji: '🏆', cap: 4,  types: ['pferd'],   price: 2500, minLevel: 5,  buildDays: 3, asset: null, isRiding: true, incomePerHorse: 100 },
  ziegenstall:   { name: 'Ziegenstall',    emoji: '🐐', cap: 4,  types: ['ziege'],   price: 150,  minLevel: 5,  buildDays: 0, asset: 'woodWallHole' },
  katzenhuette:  { name: 'Katzenhütte',    emoji: '🐱', cap: 3,  types: ['katze'],   price: 80,   minLevel: 7,  buildDays: 0, asset: null },
  pinguingehege: { name: 'Pinguingehege',  emoji: '🐧', cap: 4,  types: ['pinguin'], price: 1200, minLevel: 8,  buildDays: 0, asset: null },
  futterspeicher:{ name: 'Futterspeicher', emoji: '🏗️', cap: 0,  types: [],          price: 800,  minLevel: 3,  buildDays: 2, asset: 'sacksCrate' },
  kaninchenstall:{ name: 'Kaninchenstall', emoji: '🐰', cap: 8,  types: ['kaninchen'],price: 60,  minLevel: 2,  buildDays: 0, asset: 'fenceLowBroken' },
  eselstall:     { name: 'Eselstall',      emoji: '🫏', cap: 3,  types: ['esel'],    price: 200,  minLevel: 4,  buildDays: 0, asset: 'woodWallEmpty' },
  lamastall:     { name: 'Lamastall',      emoji: '🦙', cap: 4,  types: ['lama'],    price: 300,  minLevel: 6,  buildDays: 0, asset: null },
  alpakastall:   { name: 'Alpakastall',    emoji: '🦙', cap: 4,  types: ['alpaka'],  price: 400,  minLevel: 7,  buildDays: 1, asset: null },

  // ─── Läden (werden im Menü „Upgrades" gebaut und erscheinen dann automatisch) ───
  hofladen:      { name: 'Hofladen',       emoji: '🏪', cap: 0,  types: [],          price: 0,    minLevel: 1,  buildDays: 0, asset: null, isService: true, service: 'hofladen' },
  cafe:          { name: 'Bauernhofcafé',  emoji: '☕', cap: 0,  types: [],          price: 0,    minLevel: 8,  buildDays: 0, asset: 'roofSingleWall', isService: true, service: 'cafe' },
  bauernladen:   { name: 'Bauernladen',    emoji: '🛍️', cap: 0,  types: [],          price: 0,    minLevel: 10, buildDays: 0, asset: 'woodWallWindowGlass', isService: true, service: 'shop' },

  // ─── Forschungs-Gebäude (automatisch platziert) ───
  tierarzt:       { name: 'Tierarzt-Station', emoji: '🏥', cap: 0, types: [], price: 0, minLevel: 1, buildDays: 0, asset: null, isResearch: true },
  brutkasten:     { name: 'Brutkasten',       emoji: '🥚', cap: 0, types: [], price: 0, minLevel: 1, buildDays: 0, asset: null, isResearch: true },
  auto_fuetterung:{ name: 'Auto-Fütterung',   emoji: '⚙️', cap: 0, types: [], price: 0, minLevel: 1, buildDays: 0, asset: null, isResearch: true },
  marketing_buero:{ name: 'Marketing-Büro',   emoji: '📢', cap: 0, types: [], price: 0, minLevel: 1, buildDays: 0, asset: null, isResearch: true },
  genetik_labor:  { name: 'Genetik-Labor',    emoji: '🧬', cap: 0, types: [], price: 0, minLevel: 1, buildDays: 0, asset: null, isResearch: true },
  premium_kueche: { name: 'Premium-Küche',    emoji: '🥗', cap: 0, types: [], price: 0, minLevel: 1, buildDays: 0, asset: null, isResearch: true },
};
