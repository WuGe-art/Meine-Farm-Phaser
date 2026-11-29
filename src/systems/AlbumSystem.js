/* ══════════════════════════════════════
   AlbumSystem — Sammelalbum, Abzeichen, Gnadenhof

   Album:     jede Fellfarbe, die einmal auf der Farm gelebt hat.
              G.album = ['kuh:braun', …]
   Abzeichen: werden aus dem Spielstand berechnet (kein eigener Zustand).
   Gnadenhof: alte Tiere sterben nicht, sie ziehen um.
              G.retired = [{ name, type, coat, day }, …] (die letzten RETIRED_MAX)
   ══════════════════════════════════════ */

import { ANIMAL_CONFIG } from '../config/animals.js';
import { ANIMAL_COATS, COAT_RARITY, RETIRED_MAX, getCoat } from '../config/content.js';
import { BOND_TRUSTING } from '../config/life.js';
import { G } from '../utils/SaveManager.js';

export function albumKey(type, coat) {
  return `${type}:${getCoat(type, coat).key}`;
}

// Alle Farben, die es gibt: [{ type, key, name, rarity }]
export function allAlbumCoats() {
  const out = [];
  for (const [type, coats] of Object.entries(ANIMAL_COATS)) {
    for (const [key, name, rarity] of coats) out.push({ type, key, name, rarity });
  }
  return out;
}

// Abzeichen: value() liefert den aktuellen Stand, ab target ist es geschafft
export const BADGES = [
  { id: 'baby1',    emoji: '🐣', name: 'Erstes Baby',        hint: 'Züchte ein Baby',                     value: () => G.stats.babies, target: 1 },
  { id: 'baby50',   emoji: '🍼', name: 'Kinderstube',        hint: 'Züchte 50 Babys',                     value: () => G.stats.babies, target: 50 },
  { id: 'arten',    emoji: '🐾', name: 'Arche',              hint: 'Habe jede der 13 Tierarten im Album', value: a => a.totals().species, target: Object.keys(ANIMAL_COATS).length },
  { id: 'farbe2',   emoji: '✨', name: 'Besondere Farbe',    hint: 'Entdecke eine Farbe mit ★',           value: a => a.bestRarity(), target: 2 },
  { id: 'farbe3',   emoji: '🌟', name: 'Seltene Farbe',      hint: 'Entdecke eine Farbe mit ★★',          value: a => a.bestRarity(), target: 3 },
  { id: 'farbe4',   emoji: '👑', name: 'Legendäre Farbe',    hint: 'Entdecke eine Farbe mit ★★★',         value: a => a.bestRarity(), target: 4 },
  { id: 'album50',  emoji: '📖', name: 'Halbes Album',       hint: 'Entdecke die Hälfte aller Farben',    value: a => a.totals().have, target: Math.ceil(allAlbumCoats().length / 2) },
  { id: 'album100', emoji: '📚', name: 'Volles Album',       hint: 'Entdecke alle Farben',                value: a => a.totals().have, target: allAlbumCoats().length },
  { id: 'schleife', emoji: '🎀', name: 'Erste Schleife',     hint: 'Komm bei einem Turnier aufs Treppchen', value: () => Object.values(G.trophies).reduce((n, t) => n + t[0] + t[1] + t[2], 0), target: 1 },
  { id: 'sieg5',    emoji: '🥇', name: 'Seriensieger',       hint: 'Gewinne 5 Turniere',                  value: () => G.stats.tournamentsWon, target: 5 },
  { id: 'land',     emoji: '🏆', name: 'Landesmeister',      hint: 'Gewinne die Landesmeisterschaft',     value: () => G.trophies.land[0], target: 1 },
  { id: 'ware100',  emoji: '🏭', name: 'Fleißige Werkstatt', hint: 'Stelle 100 Produkte her',             value: () => G.stats.processed, target: 100 },
  { id: 'auftrag25', emoji: '📋', name: 'Zuverlässig',       hint: 'Erfülle 25 Aufträge',                 value: () => G.completedOrders, target: 25 },
  { id: 'geld',     emoji: '💰', name: 'Goldesel',           hint: 'Verdiene insgesamt 100.000€',         value: () => G.stats.earned, target: 100000 },
  { id: 'projekt',  emoji: '🏛️', name: 'Baumeister',         hint: 'Baue ein Projekt bis Stufe 3 aus',    value: () => Object.values(G.projects).reduce((m, p) => Math.max(m, p.level || 0), 0), target: 3 },
  { id: 'gnadenhof', emoji: '🌻', name: 'Gutes Herz',        hint: '10 Tiere leben auf dem Gnadenhof',    value: () => G.stats.retired, target: 10 },
  { id: 'freund',   emoji: '❤️', name: 'Tierfreund',         hint: '5 Tiere sind zutraulich',             value: () => G.animals.filter(a => (a.bond || 0) >= BOND_TRUSTING).length, target: 5 },
  { id: 'deko',     emoji: '🌷', name: 'Schöner Hof',        hint: 'Erreiche 20 Schönheits-Punkte',       value: a => (a.scene.jobSystem ? a.scene.jobSystem.beauty() : 0), target: 20 },
  { id: 'erlebt',   emoji: '🎪', name: 'Viel erlebt',        hint: 'Erlebe 10 Ereignisse',                value: () => G.stats.events || 0, target: 10 },
  { id: 'alm',      emoji: '⛰️', name: 'Bergbauer',          hint: 'Kaufe 6 Felder auf der Alm',          value: a => (a.scene.almSystem ? a.scene.almSystem.ownedCount() : 0), target: 6 },
  { id: 'angler',   emoji: '🎣', name: 'Petri Heil',         hint: 'Angle 20 Fische',                     value: () => G.stats.fish || 0, target: 20 },
  { id: 'level20',  emoji: '⭐', name: 'Ganz oben',          hint: 'Erreiche Level 20',                   value: () => G.level, target: 20 },
];

export class AlbumSystem {
  constructor(scene) {
    this.scene = scene;
  }

  has(type, coat) {
    return (G.album || []).includes(albumKey(type, coat));
  }

  // Trägt die Farbe eines Tiers ins Album ein. Rückgabe: war sie neu?
  discover(animal, { silent = false } = {}) {
    if (!G.album) G.album = [];
    const key = albumKey(animal.type, animal.coat);
    if (G.album.includes(key)) return false;
    G.album.push(key);
    if (!silent) {
      const coat = getCoat(animal.type, animal.coat);
      const cfg = ANIMAL_CONFIG[animal.type];
      this.scene.showToast(`📖 Neu im Album: ${cfg.emoji} ${cfg.name} ${coat.name} ${COAT_RARITY[coat.rarity].stars}`.trim());
    }
    return true;
  }

  // Alle Tiere der Farm eintragen (z. B. nach dem Laden), ohne Meldungen
  syncFromAnimals() {
    let added = 0;
    for (const a of G.animals) if (this.discover(a, { silent: true })) added++;
    return added;
  }

  // Farben einer Tierart: [{ key, name, rarity, found }]
  coatsOf(type) {
    return (ANIMAL_COATS[type] || []).map(([key, name, rarity]) => ({ key, name, rarity, found: this.has(type, key) }));
  }

  totals() {
    const all = allAlbumCoats();
    const have = all.filter(c => this.has(c.type, c.key));
    return {
      have: have.length,
      total: all.length,
      species: new Set(have.map(c => c.type)).size,
      speciesTotal: Object.keys(ANIMAL_COATS).length,
    };
  }

  // Seltenste entdeckte Stufe (1 bis 4)
  bestRarity() {
    return allAlbumCoats().filter(c => this.has(c.type, c.key)).reduce((m, c) => Math.max(m, c.rarity), 1);
  }

  // Abzeichen mit Stand: [{ id, emoji, name, hint, current, target, done }]
  badges() {
    return BADGES.map(b => {
      const value = b.value(this);
      return { id: b.id, emoji: b.emoji, name: b.name, hint: b.hint, current: Math.min(b.target, Math.floor(value)), target: b.target, done: value >= b.target };
    });
  }

  // Ein altes Tier zieht auf den Gnadenhof
  retire(animal) {
    if (!G.retired) G.retired = [];
    G.retired.push({ name: animal.name, type: animal.type, coat: getCoat(animal.type, animal.coat).key, day: G.day });
    if (G.retired.length > RETIRED_MAX) G.retired = G.retired.slice(-RETIRED_MAX);
    G.stats.retired = (G.stats.retired || 0) + 1;
  }
}
