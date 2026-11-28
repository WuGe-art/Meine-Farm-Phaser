/* ══════════════════════════════════════
   RidingSystem — Reitstunden

   Erwachsene Pferde können für einen Tag auf einen Reitplatz oder
   Springplatz geschickt werden. Am nächsten Morgen bringt das Geld
   (siehe EconomySystem.processRidingIncome) und das Pferd ist zurück.
   ══════════════════════════════════════ */

class RidingSystem {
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
    if (animal.type !== 'pferd') return false;
    const stage = this.scene.animalSystem.getAgeStage(animal);
    return stage === 'adult' || stage === 'senior';
  }

  // Schickt ein Pferd für heute auf einen Platz. Rückgabe: true bei Erfolg.
  send(animal, building) {
    const config = BUILDING_CONFIG[building.key];
    if (!config || !config.isRiding || building.constructing) return false;
    if (!this.isRidingHorse(animal) || animal._ridingToday) return false;
    if (this.getRiders(building.id).length >= config.cap) {
      this.scene.showToast(`⚠️ ${config.name} ist heute voll!`);
      return false;
    }
    animal._ridingToday = true;
    animal._ridingAt = building.id;
    animal._ridingIncome = config.incomePerHorse;
    this.scene.showToast(`🏇 ${animal.name} → ${config.name}!`);
    this.scene.renderAllTiles();
    return true;
  }
}
