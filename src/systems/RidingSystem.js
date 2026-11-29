/* ══════════════════════════════════════
   RidingSystem — Reitstunden

   Erwachsene Pferde können für einen Tag auf einen Reitplatz oder
   Springplatz geschickt werden. Am nächsten Morgen bringt das Geld
   (siehe EconomySystem.processRidingIncome) und das Pferd ist zurück.
   ══════════════════════════════════════ */

import { BUILDING_CONFIG } from '../config/buildings.js';
import { G } from '../utils/SaveManager.js';

export class RidingSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // Pferde, die heute auf diesem Platz sind
  getRiders(buildingId) {
    return G.animals.filter(a => a._ridingAt === buildingId);
  }

  // Fertige Reitplätze mit freien Plätzen: [{ building, config, freeSlots, row, col }]
  getFreePlaces() {
    const results = [];
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const building = grid[r][c].building;
        const config = building && BUILDING_CONFIG[building.key];
        if (!config || !config.isRiding || building.constructing) continue;
        const freeSlots = config.cap - this.getRiders(building.id).length;
        if (freeSlots > 0) results.push({ building, config, freeSlots, row: r, col: c });
      }
    }
    return results;
  }

  // Darf dieses Tier grundsätzlich Reitstunden geben?
  isRidingHorse(animal) {
    if (animal.type !== 'pferd' || animal.sick) return false;
    const stage = this.scene.animalSystem.getAgeStage(animal);
    return stage === 'adult' || stage === 'senior';
  }

  // Schickt ein Pferd für heute auf einen Platz. Rückgabe: true bei Erfolg.
  // silent: keine Meldung (für die tägliche feste Zuteilung)
  send(animal, building, { silent = false } = {}) {
    const config = BUILDING_CONFIG[building.key];
    if (!config || !config.isRiding || building.constructing) return false;
    if (!this.isRidingHorse(animal) || animal._ridingToday) return false;
    if (this.getRiders(building.id).length >= config.cap) {
      if (!silent) this.scene.showToast(`⚠️ ${config.name} ist heute voll!`);
      return false;
    }
    animal._ridingToday = true;
    animal._ridingAt = building.id;
    animal._ridingIncome = config.incomePerHorse;
    animal._ridingTraining = config.training || 0;
    if (!silent) {
      this.scene.showToast(`🏇 ${animal.name} → ${config.name}!`);
      this.scene.renderAllTiles();
    }
    return true;
  }

  findRidingBuilding(buildingId) {
    for (const row of this.scene.grid) {
      for (const cell of row) {
        const b = cell.building;
        if (b && b.id === buildingId && BUILDING_CONFIG[b.key]?.isRiding) return b;
      }
    }
    return null;
  }

  // Feste Zuteilung: Das Pferd geht ab jetzt jeden Tag auf diesen Platz
  // (building = null beendet die Zuteilung).
  setPlan(animal, building) {
    animal.ridingPlan = building ? building.id : null;
    if (building && !animal._ridingToday) this.send(animal, building);
    else this.scene.renderAllTiles();
  }

  // Jeden Morgen: alle fest zugeteilten Pferde auf ihren Platz schicken.
  // Rückgabe: Zahl der geschickten Pferde.
  applyPlans() {
    let sent = 0;
    for (const animal of G.animals) {
      if (!animal.ridingPlan) continue;
      const building = this.findRidingBuilding(animal.ridingPlan);
      if (!building) { animal.ridingPlan = null; continue; }   // Platz gibt es nicht mehr
      if (this.send(animal, building, { silent: true })) sent++;
    }
    return sent;
  }
}
