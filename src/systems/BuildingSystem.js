/* ══════════════════════════════════════
   BuildingSystem — Gebäude-Verwaltung
   ══════════════════════════════════════ */

class BuildingSystem {
  constructor(scene) {
    this.scene = scene;
    this.buildMode = null;    // null oder { key: 'huehnerstall' }
    this.dragBuilding = null; // null oder { row, col }
  }

  // ─── Bau-Modus ───
  enterBuildMode(buildingKey) {
    this.buildMode = { key: buildingKey };
    this.scene.highlightAvailableTiles();
    this.scene.showToast(`🏗️ Platziere: ${BUILDING_CONFIG[buildingKey].name}`);
  }

  exitBuildMode() {
    this.buildMode = null;
    this.scene.clearHighlights();
  }

  placeBuilding(row, col) {
    if (!this.buildMode) return false;
    const key = this.buildMode.key;
    const config = BUILDING_CONFIG[key];
    if (!config) return false;

    const cell = this.scene.grid[row][col];
    if (cell.type !== 'empty') {
      this.scene.showToast('❌ Feld ist belegt!');
      return false;
    }

    // Gebäude platzieren
    cell.type = 'building';
    cell.building = {
      key: key,
      id: 'bldg_' + Date.now(),
      animals: [],
      constructing: config.buildDays > 0,
      buildDaysLeft: config.buildDays,
    };

    this.exitBuildMode();
    this.scene.renderTile(row, col);

    // Pop-In Animation
    const bldgSprite = this.scene.grid[row][col].sprites?.building;
    if (bldgSprite) animateBuildingPlace(this.scene, bldgSprite);

    this.scene.showToast(`✅ ${config.name} gebaut!`);

    // Auto-redistribute overcrowded animals
    if (config.cap > 0 && config.types.length > 0 && !cell.building.constructing) {
      this.balanceAllStalls();
    }

    return true;
  }

  // ─── Tiere automatisch umverteilen bei Überbelegung ───
  // Scannt ALLE Ställe. Verschiebt überzählige Tiere in freie Ställe desselben Tiertyps.
  // Wird aufgerufen: nach Bau eines neuen Stalls UND täglich nach Geburten.
  balanceAllStalls() {
    let totalMoved = 0;
    const movedTypes = {};

    // 1. Collect all stalls grouped by animal type
    const stallsByType = {}; // { 'huhn': [{ building, config, cell }, ...], ... }
    for (let r = 0; r < this.scene.GRID_ROWS; r++) {
      for (let c = 0; c < this.scene.GRID_COLS; c++) {
        const cell = this.scene.grid[r][c];
        if (!cell.building || cell.building.constructing) continue;
        const cfg = BUILDING_CONFIG[cell.building.key];
        if (!cfg || cfg.cap <= 0 || cfg.isRiding) continue;
        for (const type of cfg.types) {
          if (!stallsByType[type]) stallsByType[type] = [];
          stallsByType[type].push({ building: cell.building, config: cfg, cell });
        }
      }
    }

    // 2. For each animal type, find overcrowded stalls and move excess to stalls with free slots
    for (const [animalType, stalls] of Object.entries(stallsByType)) {
      // Find overcrowded stalls and stalls with free slots
      const overcrowded = [];
      const withSpace = [];

      for (const s of stalls) {
        const count = G.animals.filter(a => a.buildingId === s.building.id).length;
        if (count > s.config.cap) {
          overcrowded.push({ ...s, count, overflow: count - s.config.cap });
        } else if (count < s.config.cap) {
          withSpace.push({ ...s, count, freeSlots: s.config.cap - count });
        }
      }

      if (overcrowded.length === 0 || withSpace.length === 0) continue;

      // Move animals from overcrowded to stalls with space
      for (const over of overcrowded) {
        if (over.overflow <= 0) continue;
        const animalsInBuilding = G.animals.filter(a => a.buildingId === over.building.id);
        // Move newest animals first (last in list)
        const candidates = animalsInBuilding.slice(-over.overflow);

        for (const animal of candidates) {
          // Find a stall with space
          const target = withSpace.find(s => s.freeSlots > 0);
          if (!target) break;

          // Move animal
          over.building.animals = over.building.animals.filter(id => id !== animal.id);
          animal.buildingId = target.building.id;
          target.building.animals.push(animal.id);
          target.freeSlots--;
          over.overflow--;
          totalMoved++;

          const typeName = ANIMAL_CONFIG[animal.type]?.plural || animal.type;
          movedTypes[typeName] = (movedTypes[typeName] || 0) + 1;
        }
      }
    }

    if (totalMoved > 0) {
      const moveDesc = Object.entries(movedTypes).map(([name, count]) => `${count} ${name}`).join(', ');
      this.scene.showToast(`🐾 ${moveDesc} umgezogen!`);
      this.scene.renderAllTiles();
    }
    return totalMoved;
  }

  // ─── Drag & Drop Verschieben ───
  startDrag(row, col) {
    const cell = this.scene.grid[row][col];
    if (!cell || cell.type === 'empty' || cell.type === 'locked') return;

    this.dragBuilding = { row, col };
    this.scene.highlightMoveTargets(row, col);
    this.scene.showToast('🏗️ Klicke auf ein Zielfeld!');
  }

  handleDrop(targetRow, targetCol) {
    if (!this.dragBuilding) return;
    const srcRow = this.dragBuilding.row;
    const srcCol = this.dragBuilding.col;

    if (srcRow === targetRow && srcCol === targetCol) {
      this.cancelDrag();
      return;
    }

    const srcCell = this.scene.grid[srcRow][srcCol];
    const targetCell = this.scene.grid[targetRow][targetCol];

    if (targetCell.type === 'locked') {
      this.scene.showToast('❌ Gesperrtes Feld!');
      this.cancelDrag();
      return;
    }

    if (targetCell.type === 'empty') {
      // Verschieben — preserve landType on both cells
      const srcLand = srcCell.landType;
      const tgtLand = targetCell.landType;
      this.scene.grid[targetRow][targetCol].type = srcCell.type;
      this.scene.grid[targetRow][targetCol].building = srcCell.building;
      this.scene.grid[targetRow][targetCol].landType = tgtLand;
      this.scene.grid[srcRow][srcCol].type = 'empty';
      this.scene.grid[srcRow][srcCol].building = null;
      this.scene.grid[srcRow][srcCol].landType = srcLand;
      this.scene.showToast('✅ Verschoben!');
    } else if (targetCell.type !== 'locked') {
      // Tausch — swap type+building, keep landType on their cells
      const srcData = { type: srcCell.type, building: srcCell.building };
      const tgtData = { type: targetCell.type, building: targetCell.building };
      this.scene.grid[srcRow][srcCol].type = tgtData.type;
      this.scene.grid[srcRow][srcCol].building = tgtData.building;
      this.scene.grid[targetRow][targetCol].type = srcData.type;
      this.scene.grid[targetRow][targetCol].building = srcData.building;
      this.scene.showToast('🔄 Getauscht!');
    }

    this.cancelDrag();
    this.scene.renderAllTiles();
  }

  cancelDrag() {
    this.dragBuilding = null;
    this.scene.clearHighlights();
  }

  // ─── Abreißen ───
  demolish(row, col) {
    const cell = this.scene.grid[row][col];
    if (cell.type === 'empty') return false;
    if (cell.building && cell.building.key === 'farmhouse') return false;
    if (cell.building && cell.building.animals && cell.building.animals.length > 0) return false;

    const config = BUILDING_CONFIG[cell.building.key];
    const refund = Math.round(config.price * 0.5);

    cell.type = 'empty';
    cell.building = null;

    this.scene.renderTile(row, col);
    this.scene.showToast(`🗑️ Abgerissen! +${refund}€`);
    return refund;
  }
}
