/* ══════════════════════════════════════
   Lebendiger Hof: Aufgaben der Haustiere, Streicheln, Jahreszeiten,
   Ereignisse, Dekoration

   Reine Daten. Die Regeln dazu stehen in src/systems/:
   JobSystem, AnimalSystem (Streicheln), WeatherSystem (Jahreszeiten),
   EventSystem, DecorSystem.
   ══════════════════════════════════════ */

import { PRODUCT_CONFIG } from './animals.js';
import { BUILDING_CONFIG } from './buildings.js';

/* ─── Haustiere mit Aufgabe ─── */
// Diese fünf Tierarten geben kein Produkt. Dafür haben sie eine Aufgabe.
// Es arbeiten nur erwachsene Tiere, die satt genug sind (Hunger ab 30 %).
export const JOB_RULES = {
  catGrain: 3, catMax: 5,            // je Katze 3 Getreide am Tag, bis 5 Katzen
  donkeyBonus: 0.10, donkeyMax: 3,   // je Esel +10 % auf Aufträge, bis 3 Esel
  truffleChance: 0.10,               // je Schwein und Tag
  rabbitIncome: 5, rabbitMax: 10,    // je Kaninchen 5 € am Tag, bis 10 Kaninchen
};

export const ANIMAL_JOBS = {
  hund:      { title: 'Wachhund',      text: 'Verjagt den Fuchs und findet Tiere, die ausgebüxt sind.' },
  katze:     { title: 'Mäusejägerin',  text: `Hält die Mäuse fern: +${JOB_RULES.catGrain} Getreide am Tag (bis ${JOB_RULES.catMax} Katzen).` },
  esel:      { title: 'Lastenträger',  text: `Trägt Lieferungen: Aufträge bringen +${Math.round(JOB_RULES.donkeyBonus * 100)} % (bis ${JOB_RULES.donkeyMax} Esel).` },
  schwein:   { title: 'Trüffelsucher', text: 'Findet ab und zu einen Trüffel (80€). Im Herbst öfter.' },
  kaninchen: { title: 'Streicheltier', text: `Besucher zahlen ${JOB_RULES.rabbitIncome}€ am Tag (bis ${JOB_RULES.rabbitMax} Kaninchen).` },
};

// Trüffel: findet nur das Schwein, kaufen kann man ihn nicht
PRODUCT_CONFIG.trueffel = { name: 'Trüffel', emoji: '🍄', sellPrice: 80, found: true };

/* ─── Streicheln ─── */
// Jedes Tier kann einmal am Tag gestreichelt werden. Nach 10-mal ist es
// zutraulich: Es gibt 20 % mehr, Pferde lernen schneller.
export const BOND_PER_PET = 5;
export const BOND_TRUSTING = 50;
export const BOND_MAX = 100;
export const PET_HAPPY = 10;                // so viel Glück bringt einmal Streicheln
export const TRUSTING_PRODUCE_MULT = 1.2;
export const TRUSTING_TRAINING = 1;         // zusätzliches Können je Reitstunde

/* ─── Jahreszeiten mit Wirkung ─── */
export const WOOL_PRODUCTS = ['wolle', 'lamawolle', 'alpakawolle'];
export const SEASON_EFFECTS = {
  fruehling: { title: 'Schafschur',  text: 'Schafe, Lamas und Alpakas geben doppelt so viel Wolle.', woolMult: 2 },
  sommer:    { title: 'Ferienzeit',  text: 'Reitstunden und Café bringen 50 % mehr.', holidayMult: 1.5 },
  herbst:    { title: 'Erntezeit',   text: 'Felder, Heuwiesen und Obstgärten bringen doppelt. Schweine finden öfter Trüffel.', harvestMult: 2, truffleMult: 2 },
  winter:    { title: 'Wintermarkt', text: 'Käse, Kuchen und Pullover bringen im Laden 50 % mehr.', processedMult: 1.5 },
};
export const HARVEST_LANDS = ['feld', 'heuwiese', 'obstgarten'];

/* ─── Ereignisse ─── */
export const EVENT_CHANCE = 0.25;           // an jedem vierten Tag passiert etwas
export const EVENT_FIRST_DAY = 4;           // in den ersten Tagen noch nichts
export const MARKET_PRICE_MULT = 1.5;       // Markttag: Verkauf von Hand bringt 50 % mehr

// harsh: kann etwas kosten — kommt im einfachen Modus nicht vor
export const EVENT_INFO = {
  fuchs:        { emoji: '🦊', title: 'Der Fuchs war da', harsh: true },
  schulklasse:  { emoji: '🚌', title: 'Eine Schulklasse kommt zu Besuch' },
  markt:        { emoji: '🎪', title: 'Heute ist Markttag' },
  ausreisser:   { emoji: '🏃', title: 'Ein Tier ist ausgebüxt', harsh: true },
  zaun:         { emoji: '🔧', title: 'Der Sturm hat den Zaun beschädigt', harsh: true },
  nachbarin:    { emoji: '🎁', title: 'Besuch von der Nachbarin' },
  fund:         { emoji: '🏺', title: 'Ein Fund auf dem Feld' },
  findelkind:   { emoji: '🧺', title: 'Ein Findelkind' },
  grossauftrag: { emoji: '⭐', title: 'Eine große Bestellung' },
};

// Tierarten, die als Findelkind vor der Tür sitzen können
export const FOUNDLINGS = { katze: 'ein Kätzchen', hund: 'ein Welpe', kaninchen: 'ein kleines Kaninchen', huhn: 'ein Küken' };

/* ─── Dekoration ─── */
// Macht den Hof schöner. Jeder Schönheits-Punkt bringt 1 % mehr von allen
// Besuchern (Café, Streichelzoo, Ferienhof, Pinguine, Kaninchen,
// Schulklasse), höchstens BEAUTY_MAX %.
export const BEAUTY_MAX = 50;

export const DECOR_CONFIG = {
  blumenbeet: { name: 'Blumenbeet',  emoji: '🌷', price: 150,   minLevel: 2,  beauty: 1 },
  bank:       { name: 'Gartenbank',  emoji: '💺', price: 300,   minLevel: 3,  beauty: 1 },
  vogelhaus:  { name: 'Vogelhaus',   emoji: '🐦', price: 500,   minLevel: 4,  beauty: 2 },
  laterne:    { name: 'Laterne',     emoji: '🏮', price: 800,   minLevel: 5,  beauty: 2 },
  fahne:      { name: 'Fahnenmast',  emoji: '🚩', price: 1200,  minLevel: 6,  beauty: 3 },
  brunnen:    { name: 'Brunnen',     emoji: '⛲', price: 3000,  minLevel: 8,  beauty: 5 },
  pavillon:   { name: 'Pavillon',    emoji: '🎪', price: 8000,  minLevel: 11, beauty: 8 },
  goldkuh:    { name: 'Goldene Kuh', emoji: '🐮', price: 25000, minLevel: 14, beauty: 15 },
};

for (const [key, d] of Object.entries(DECOR_CONFIG)) {
  BUILDING_CONFIG[key] = { name: d.name, emoji: d.emoji, cap: 0, types: [], price: d.price, minLevel: d.minLevel, buildDays: 0, asset: null, isDecor: true, beauty: d.beauty };
}
