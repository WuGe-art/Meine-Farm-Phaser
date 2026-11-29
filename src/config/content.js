/* ══════════════════════════════════════
   Inhalte: Verarbeitung, Bauprojekte, Fellfarben, Turniere

   Reine Daten. Die Regeln dazu stehen in src/systems/:
   ProcessingSystem, ProjectSystem, AnimalSystem (Fellfarben),
   TournamentSystem.
   ══════════════════════════════════════ */

import { PRODUCT_CONFIG } from './animals.js';
import { BUILDING_CONFIG } from './buildings.js';

/* ─── Verarbeitete Produkte ─── */
// Entstehen in Käserei, Bäckerei und Spinnerei und bringen deutlich mehr
// als die Zutaten.
Object.assign(PRODUCT_CONFIG, {
  kaese:    { name: 'Käse',     emoji: '🧀', sellPrice: 55, processed: true },
  kuchen:   { name: 'Kuchen',   emoji: '🍰', sellPrice: 45, processed: true },
  pullover: { name: 'Pullover', emoji: '🧥', sellPrice: 60, processed: true },
});

// Rezepte: aus den Zutaten wird 1 Produkt, höchstens perDay-mal am Tag.
//   products: so viele Stück aus dieser Gruppe (die zuerst genannten zuerst)
//   food:     so viel Futter aus dem Lager
export const PROCESSING_CONFIG = {
  kaeserei:  { product: 'kaese',    perDay: 5, products: { from: ['milch', 'ziegenmilch'], amount: 2 } },
  baeckerei: { product: 'kuchen',   perDay: 6, products: { from: ['ei'], amount: 3 }, food: { key: 'getreide', amount: 5 } },
  spinnerei: { product: 'pullover', perDay: 4, products: { from: ['wolle', 'lamawolle', 'alpakawolle'], amount: 2 } },
};

Object.assign(BUILDING_CONFIG, {
  kaeserei:  { name: 'Käserei',   emoji: '🧀', cap: 0, types: [], price: 1500, minLevel: 6, buildDays: 2, asset: null, isProcessing: true },
  baeckerei: { name: 'Bäckerei',  emoji: '🍰', cap: 0, types: [], price: 2000, minLevel: 7, buildDays: 2, asset: null, isProcessing: true },
  spinnerei: { name: 'Spinnerei', emoji: '🧥', cap: 0, types: [], price: 2500, minLevel: 8, buildDays: 3, asset: null, isProcessing: true },
});

/* ─── Große Bauprojekte ─── */
// Teuer, drei Stufen, jede bringt dauerhaft etwas. Gebaut wird im Menü
// „Projekte"; das Gebäude erscheint dann von selbst auf dem Hof.
export const PROJECT_CONFIG = {
  windmuehle: {
    name: 'Windmühle', emoji: '🌬️', building: 'windmuehle', minLevel: 8,
    levels: [null,
      { name: 'Kleine Mühle',  cost: 5000,  buildDays: 3, income: 150, fieldBonus: 0.5 },
      { name: 'Große Mühle',   cost: 15000, buildDays: 5, income: 400, fieldBonus: 1.0 },
      { name: 'Mühlenhof',     cost: 40000, buildDays: 7, income: 900, fieldBonus: 1.5 },
    ],
    describe: l => `+${l.income}€ pro Tag, Felder und Heuwiesen +${Math.round(l.fieldBonus * 100)}%`,
  },
  streichelzoo: {
    name: 'Streichelzoo', emoji: '🎟️', building: 'streichelzoo', minLevel: 10,
    levels: [null,
      { name: 'Streichelwiese',  cost: 8000,  buildDays: 3, perSpecies: 12 },
      { name: 'Streichelzoo',    cost: 25000, buildDays: 5, perSpecies: 25 },
      { name: 'Erlebnis-Zoo',    cost: 60000, buildDays: 7, perSpecies: 45 },
    ],
    describe: l => `Besucher zahlen ${l.perSpecies}€ pro Tag für jede Tierart`,
  },
  reithalle: {
    name: 'Reithalle', emoji: '🏟️', building: 'reithalle', minLevel: 12,
    levels: [null,
      { name: 'Reithalle',        cost: 12000, buildDays: 3, ridingBonus: 0.5, training: 1 },
      { name: 'Große Reithalle',  cost: 35000, buildDays: 5, ridingBonus: 1.0, training: 2 },
      { name: 'Reitzentrum',      cost: 80000, buildDays: 7, ridingBonus: 1.5, training: 3 },
    ],
    describe: l => `Reitstunden +${Math.round(l.ridingBonus * 100)}%, Pferde lernen +${l.training} Können pro Tag`,
  },
  ferienhof: {
    name: 'Ferienhof', emoji: '🏡', building: 'ferienhof', minLevel: 14,
    levels: [null,
      { name: 'Ferienwohnung', cost: 20000,  buildDays: 4, income: 400 },
      { name: 'Ferienhof',     cost: 50000,  buildDays: 6, income: 1000 },
      { name: 'Ferien-Resort', cost: 120000, buildDays: 8, income: 2500 },
    ],
    describe: l => `Feriengäste bringen ${l.income}€ pro Tag`,
  },
};

for (const [key, p] of Object.entries(PROJECT_CONFIG)) {
  BUILDING_CONFIG[p.building] = { name: p.name, emoji: p.emoji, cap: 0, types: [], price: 0, minLevel: p.minLevel, buildDays: 0, asset: null, isProject: true, project: key };
}

/* ─── Fellfarben ─── */
// rarity: 1 gewöhnlich, 2 besonders, 3 selten, 4 legendär.
// Die erste Farbe einer Art ist die Standardfarbe. Gekaufte Tiere haben
// eine gewöhnliche Farbe; seltenere entstehen nur bei der Zucht.
export const COAT_RARITY = {
  1: { name: 'gewöhnlich', stars: '',    sellMult: 1 },
  2: { name: 'besonders',  stars: '★',   sellMult: 1.5 },
  3: { name: 'selten',     stars: '★★',  sellMult: 3 },
  4: { name: 'legendär',   stars: '★★★', sellMult: 8 },
};

// Chance, dass ein Baby eine Stufe seltener wird als die Farbe, die es erbt
export const COAT_UPGRADE_CHANCE = { 1: 0.10, 2: 0.06, 3: 0.03 };

export const ANIMAL_COATS = {
  huhn:      [['weiss', 'Weiß', 1], ['braun', 'Braun', 1], ['schwarz', 'Schwarz', 2], ['gold', 'Gold', 3]],
  hund:      [['braun', 'Braun', 1], ['schwarz', 'Schwarz', 1], ['weiss', 'Weiß', 2], ['gold', 'Golden', 3]],
  kaninchen: [['weiss', 'Weiß', 1], ['grau', 'Grau', 1], ['braun', 'Braun', 2], ['schwarz', 'Schwarz', 2], ['rosa', 'Zuckerwatte', 4]],
  schwein:   [['rosa', 'Rosa', 1], ['gefleckt', 'Schwarz', 2], ['braun', 'Wollschwein', 2], ['gold', 'Glücksschwein', 3]],
  kuh:       [['schwarzbunt', 'Schwarzbunt', 1], ['rotbunt', 'Rotbunt', 1], ['braun', 'Braunvieh', 2], ['weiss', 'Schneeweiß', 3], ['lila', 'Lila', 4]],
  esel:      [['grau', 'Grau', 1], ['braun', 'Braun', 1], ['weiss', 'Weiß', 3]],
  schaf:     [['weiss', 'Weiß', 1], ['braun', 'Braun', 2], ['schwarz', 'Schwarz', 2], ['gold', 'Goldenes Vlies', 3]],
  pferd:     [['braun', 'Brauner', 1], ['fuchs', 'Fuchs', 1], ['rappe', 'Rappe', 2], ['schimmel', 'Schimmel', 2], ['palomino', 'Palomino', 3], ['regenbogen', 'Regenbogen-Mähne', 4]],
  ziege:     [['weiss', 'Weiß', 1], ['braun', 'Braun', 1], ['schwarz', 'Schwarz', 2], ['gold', 'Gold', 3]],
  lama:      [['creme', 'Creme', 1], ['braun', 'Braun', 1], ['weiss', 'Weiß', 2], ['schwarz', 'Schwarz', 3]],
  katze:     [['rot', 'Rot getigert', 1], ['grau', 'Grau', 1], ['schwarz', 'Schwarz', 2], ['weiss', 'Weiß', 2], ['siam', 'Siam', 3]],
  alpaka:    [['hellbraun', 'Hellbraun', 1], ['weiss', 'Weiß', 1], ['dunkelbraun', 'Dunkelbraun', 2], ['grau', 'Grau', 2], ['schwarz', 'Schwarz', 3]],
  pinguin:   [['kaiser', 'Kaiserpinguin', 1], ['blau', 'Zwergpinguin', 2], ['gold', 'Goldschopf', 4]],
};

// Angaben zu einer Fellfarbe: { key, name, rarity } (unbekannt → Standardfarbe)
export function getCoat(type, coatKey) {
  const list = ANIMAL_COATS[type] || [];
  const hit = list.find(c => c[0] === coatKey) || list[0];
  return hit ? { key: hit[0], name: hit[1], rarity: hit[2] } : { key: 'standard', name: '', rarity: 1 };
}

export function coatsOfRarity(type, rarity) {
  return (ANIMAL_COATS[type] || []).filter(c => c[2] === rarity).map(c => c[0]);
}

/* ─── Reitturniere ─── */
export const TOURNAMENT_EVERY_DAYS = 6;     // am letzten Tag jeder Jahreszeit
export const TOURNAMENT_FIELD = 5;          // so viele Gegner treten an

export const TOURNAMENT_LEAGUES = {
  dorf:  { name: 'Dorfturnier',         emoji: '🎀', minLevel: 5,  fee: 50,  prizes: [300, 150, 75],     rivals: [10, 35] },
  kreis: { name: 'Kreisturnier',        emoji: '🏵️', minLevel: 8,  fee: 200, prizes: [1200, 600, 300],   rivals: [35, 65] },
  land:  { name: 'Landesmeisterschaft', emoji: '🏆', minLevel: 12, fee: 800, prizes: [5000, 2500, 1000], rivals: [65, 95] },
};

export const TOURNAMENT_RIVALS = ['Sternschnuppe', 'Donnerhuf', 'Wirbelwind', 'Morgentau', 'Feuerpfeil', 'Silbermond',
  'Nordwind', 'Goldregen', 'Sausewind', 'Kleiner Prinz', 'Mondschein', 'Wildfang', 'Kastanie', 'Sommernacht'];

// Reitplätze trainieren die Pferde nebenbei: Können pro Reitstunde
BUILDING_CONFIG.reitplatz.training = 2;
BUILDING_CONFIG.springplatz.training = 3;
export const HORSE_SKILL_MAX = 100;

/* ─── Aufträge, Gnadenhof ─── */
export const MAX_ACTIVE_ORDERS = 3;         // so viele Aufträge kann man gleichzeitig annehmen
export const RETIRED_MAX = 40;              // so viele Tiere merkt sich der Gnadenhof
