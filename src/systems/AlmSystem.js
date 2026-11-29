/* ══════════════════════════════════════
   AlmSystem — das zweite Gebiet

   Welche Felder zur Alm gehören, wo man angeln kann, was die Alm bringt.
   Daten: src/config/alm.js
   ══════════════════════════════════════ */

import { randInt } from '../utils/helpers.js';
import { LAND_CONFIG } from '../config/constants.js';
import { ALM_MIN_LEVEL, FARM_COLS, FISH_BIG_CATCH } from '../config/alm.js';
import { G } from '../utils/SaveManager.js';

export class AlmSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // Gibt es auf dieser Karte überhaupt eine Alm? (ältere, schmale Raster: nein)
  exists() {
    return (this.scene.grid[0] || []).length > FARM_COLS;
  }

  regionOf(col) {
    return col >= FARM_COLS ? 'alm' : 'farm';
  }

  unlocked() {
    return G.level >= ALM_MIN_LEVEL;
  }

  // Billigstes Feld der Alm (für das Schild auf den gesperrten Feldern)
  cheapestLand() {
    return Math.min(...Object.values(LAND_CONFIG).filter(l => l.region === 'alm').map(l => l.price));
  }

  // Gekaufte Felder der Alm
  ownedCount() {
    return this.scene.grid.reduce((sum, row) => sum + row.filter((c, col) => this.regionOf(col) === 'alm' && c.type !== 'locked').length, 0);
  }

  // Gibt es ein (gekauftes) Feld dieser Art?
  hasLand(landKey) {
    return this.scene.grid.some(row => row.some(c => c.type !== 'locked' && c.landType === landKey));
  }

  // IDs aller Gebäude, die auf der Alm stehen
  almBuildingIds() {
    const ids = new Set();
    this.scene.grid.forEach(row => row.forEach((c, col) => {
      if (c.building && this.regionOf(col) === 'alm') ids.add(c.building.id);
    }));
    return ids;
  }

  // Schönheits-Punkte besonderer Felder (Gipfelkreuz)
  landBeauty() {
    let total = 0;
    for (const row of this.scene.grid) {
      for (const c of row) {
        if (c.type !== 'locked' && LAND_CONFIG[c.landType] && LAND_CONFIG[c.landType].beauty) total += LAND_CONFIG[c.landType].beauty;
      }
    }
    return total;
  }

  /* ─── Angeln am Bergsee: einmal am Tag je See ─── */

  canFish(cell) {
    return !!cell && cell.type === 'empty' && cell.landType === 'bergsee' && cell.fished !== G.day;
  }

  // Seen, an denen heute noch geangelt werden kann: [{ row, col }]
  lakesToFish() {
    const out = [];
    this.scene.grid.forEach((row, r) => row.forEach((c, col) => { if (this.canFish(c)) out.push({ row: r, col }); }));
    return out;
  }

  // Rückgabe: { amount, big } oder null (heute schon geangelt, kein See)
  fish(row, col) {
    const cell = this.scene.grid[row]?.[col];
    if (!this.canFish(cell)) return null;
    const big = Math.random() < FISH_BIG_CATCH;
    const amount = randInt(1, 3) + (big ? 3 : 0);
    cell.fished = G.day;
    G.products.fisch = (G.products.fisch || 0) + amount;
    G.stats.fish = (G.stats.fish || 0) + amount;
    return { amount, big };
  }
}
