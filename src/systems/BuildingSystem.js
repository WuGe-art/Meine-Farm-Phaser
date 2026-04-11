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

    // Auto-redistribute overcrowded animals into new stall
    if (config.cap > 0 && config.types.length > 0 && !cell.building.constructing) {
      this.redistributeAnimals(cell.building, config);
    }

    return true;
  }

  // ─── Auto-Umzug bei Überbelegung ───
  redistributeAnimals(newBuilding, newConfig) {
    const acceptedTypes = newConfig.types;
    const newCap = newConfig.cap;
    let moved = 0;
    const movedTypes = {};

    // Find all other buildings of the same type(s) that are overcrowded
    for (let r = 0; r < this.scene.GRID_ROWS; r++) {
      for (let c = 0; c < this.scene.GRID_COLS; c++) {
        const cell = this.scene.grid[r][c];
        if (!cell.building || cell.building.id === newBuilding.id) continue;
        const otherConfig = BUILDING_CONFIG[cell.building.key];
        if (!otherConfig || otherConfig.cap <= 0) continue;

        // Check if this building holds animals of the same type
        const sharedTypes = otherConfig.types.filter(t => acceptedTypes.includes(t));
        if (sharedTypes.length === 0) continue;

        const otherAnimals = G.animals.filter(a => a.buildingId === cell.building.id);
        const overflow = otherAnimals.length - otherConfig.cap;
        if (overflow <= 0) continue;

        // Move overflow animals to new building
        const newCurrentCount = G.animals.filter(a => a.buildingId === newBuilding.id).length;
        const newFreeSlots = newCap - newCurrentCount;
        if (newFreeSlots <= 0) break;

        const toMove = Math.min(overflow, newFreeSlots);
        // Pick the last N animals (newest) to move
        const candidates = otherAnimals.slice(-toMove);

        for (const animal of candidates) {
          // Move from old building to new
          cell.building.animals = cell.building.animals.filter(id => id !== animal.id);
          animal.buildingId = newBuilding.id;
          newBuilding.animals.push(animal.id);
          moved++;
          const typeName = ANIMAL_CONFIG[animal.type]?.plural || animal.type;
          movedTypes[typeName] = (movedTypes[typeName] || 0) + 1;
        }
      }
    }

    if (moved > 0) {
      const moveDesc = Object.entries(movedTypes).map(([name, count]) => `${count} ${name}`).join(', ');
      this.scene.showToast(`🐾 ${moveDesc} in neuen Stall umgezogen!`);
      this.scene.renderAllTiles();
    }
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
