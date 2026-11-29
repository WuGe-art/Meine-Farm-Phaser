/* ══════════════════════════════════════
   Die Alm — ein zweites Gebiet rechts neben der Farm

   Die Karte ist ALM_COLS Spalten breiter als die Farm. Diese Spalten sind
   die Alm: Dort gibt es eigene Felder, und Tiere, die dort wohnen, geben
   mehr. Kaufen kann man ab Level ALM_MIN_LEVEL.

   Regeln: src/systems/AlmSystem.js · Zeichnungen: src/render/almArt.js
   ══════════════════════════════════════ */

import { PRODUCT_CONFIG } from './animals.js';
import { LAND_CONFIG } from './constants.js';
import { ENGLISH_WORDS } from './learn.js';

export const FARM_COLS = 12;                // Spalten 0–11: die Farm
export const ALM_COLS = 6;                  // Spalten 12–17: die Alm
export const ALM_MIN_LEVEL = 10;
export const ALM_PRODUCE_MULT = 1.25;       // Tiere in einem Stall auf der Alm geben 25 % mehr
export const FISH_BIG_CATCH = 0.1;          // Chance auf einen dicken Fang (+3 Fische)

// Felder der Alm (region: 'alm'). Alle anderen Felder gehören zur Farm.
//   yields: Ware pro Tag · beauty: Schönheits-Punkte (wie Dekoration)
Object.assign(LAND_CONFIG, {
  almwiese:  { name: 'Bergwiese',    emoji: '⛰️', price: 800,   minLevel: 10, color: 0x9ed6a3, region: 'alm', income: 0,
    desc: 'Zum Bauen: Tiere, die hier wohnen, geben 25 % mehr' },
  kraeuter:  { name: 'Kräuterwiese', emoji: '🌿', price: 1500,  minLevel: 10, color: 0x7cb342, region: 'alm', income: 0, yields: { kraeuter: 4 },
    desc: 'Gibt 4 Kräuter am Tag' },
  bergsee:   { name: 'Bergsee',      emoji: '🎣', price: 3000,  minLevel: 11, color: 0x1e88e5, region: 'alm', income: 0,
    desc: 'Einmal am Tag angeln: 1 bis 3 Fische' },
  almhuette: { name: 'Almhütte',     emoji: '🏔️', price: 6000,  minLevel: 12, color: 0x8d6e63, region: 'alm', income: 150,
    desc: '+150€/Tag von Wanderern' },
  gipfel:    { name: 'Gipfelkreuz',  emoji: '🗻', price: 10000, minLevel: 14, color: 0x90a4ae, region: 'alm', income: 0, beauty: 10,
    desc: 'Schönheit +10: Besucher zahlen mehr' },
});

// Was die Alm hergibt
Object.assign(PRODUCT_CONFIG, {
  kraeuter: { name: 'Kräuter', emoji: '🌿', sellPrice: 12, land: 'kraeuter' },   // wird bestellt, sobald es eine Kräuterwiese gibt
  fisch:    { name: 'Fische',  emoji: '🐟', sellPrice: 25, found: true },        // nur geangelt, nie bestellt
});
Object.assign(ENGLISH_WORDS, { kraeuter: 'herbs', fisch: 'fish' });
