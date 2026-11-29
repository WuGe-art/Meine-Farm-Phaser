/* ══════════════════════════════════════
   BuildingSystem — Gebäude-Verwaltung
   ══════════════════════════════════════ */

import { ANIMAL_CONFIG } from '../config/animals.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { G } from '../utils/SaveManager.js';
import { animateBuildingPlace } from '../render/effects.js';

export class BuildingSystem {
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

  // Gebäude kaufen und auf ein freies Feld stellen. Rückgabe: true bei Erfolg.
  buyBuilding(key, row, col) {
    const config = BUILDING_CONFIG[key];
    const cell = this.scene.grid[row]?.[col];
    if (!config || !cell || config.isService || config.isResearch || config.isProject || key === 'farmhouse') return false;
    if (cell.type !== 'empty') {
      this.scene.showToast('❌ Feld ist belegt!');
      return false;
    }
    if (G.level < config.minLevel) {
      this.scene.showToast(`🔒 ${config.name} gibt es ab Level ${config.minLevel}`);
      return false;
    }
    if (G.money < config.price) {
      this.scene.showToast(`💸 ${config.name} kostet ${config.price}€ — du hast ${Math.round(G.money)}€`);
      return false;
    }
    G.money -= config.price;
    this.buildMode = { key };
    const ok = this.placeBuilding(row, col);
    this.scene.updateHUD();
    return ok;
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
      id: this.newBuildingId('bldg'),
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

  // Eindeutige Gebäude-ID (Zeit + Zähler, damit zwei Gebäude in derselben
  // Millisekunde nie dieselbe ID bekommen)
  newBuildingId(prefix) {
    this._idCounter = (this._idCounter || 0) + 1;
    return `${prefix}_${Date.now()}_${this._idCounter}`;
  }

  // ─── Gebäude automatisch auf ein freies Feld stellen ───
  // Für Forschungs-Gebäude und Läden. Bevorzugt normale Wiese, damit kein
  // Wald oder Bach zugebaut wird. Rückgabe: true, wenn ein Platz gefunden wurde.
  placeAutoBuilding(buildingKey, idPrefix, { silent = false } = {}) {
    const config = BUILDING_CONFIG[buildingKey];
    if (!config) return false;
    const grid = this.scene.grid;

    let target = null;
    let fallback = null;
    for (let r = 0; r < grid.length && !target; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.type !== 'empty') continue;
        if ((cell.landType || 'gras') === 'gras') { target = { r, c }; break; }
        if (!fallback) fallback = { r, c };
      }
    }
    target = target || fallback;

    if (!target) {
      if (!silent) this.scene.showToast(`⚠️ Kein Platz für ${config.name}! Kaufe ein Feld.`);
      return false;
    }

    const cell = grid[target.r][target.c];
    cell.type = 'building';
    cell.building = {
      key: buildingKey,
      id: this.newBuildingId(idPrefix || 'auto'),
      animals: [],
      constructing: false,
      buildDaysLeft: 0,
    };
    this.scene.renderTile(target.r, target.c);
    if (!silent) this.scene.showToast(`🏗️ ${config.emoji} ${config.name} gebaut!`);
    return true;
  }

  findBuildingCells(buildingKey) {
    const cells = [];
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.building && cell.building.key === buildingKey) cells.push(cell);
      }
    }
    return cells;
  }

  // ─── Läden: Stufe (Menü „Upgrades") und Gebäude auf dem Hof abgleichen ───
  // Die Stufe in G.hofladen / G.cafe / G.shop ist die Wahrheit. Das Gebäude
  // auf dem Hof zeigt sie nur an. Ältere Spielstände haben Café oder
  // Bauernladen direkt als Gebäude gekauft: das zählt als Stufe 1.
  syncServiceBuildings({ silent = false } = {}) {
    let changed = false;
    for (const [buildingKey, config] of Object.entries(BUILDING_CONFIG)) {
      const state = config.isService ? G[config.service] : config.isProject ? G.projects[config.project] : null;
      if (!state) continue;
      const cells = this.findBuildingCells(buildingKey);

      for (const cell of cells) {
        if (cell.building.constructing) {
          cell.building.constructing = false;
          cell.building.buildDaysLeft = 0;
          changed = true;
        }
      }

      // Nur Läden: früher als Gebäude gekauft → zählt als Stufe 1
      if (config.isService && cells.length > 0 && state.level === 0 && !state.building) {
        state.level = 1;
        changed = true;
      }

      if (state.level >= 1 && cells.length === 0) {
        if (this.placeAutoBuilding(buildingKey, 'service_' + buildingKey, { silent: true })) {
          changed = true;
          if (!silent) this.scene.showToast(`${config.emoji} ${config.name} steht jetzt auf deinem Hof!`);
        }
      }
    }
    return changed;
  }

  // ─── Tiere ohne gültigen Stall wieder unterbringen ───
  // Schützt vor Altlasten: Tiere, deren Stall es nicht mehr gibt oder die
  // früher versehentlich auf dem Reitplatz „wohnten".
  repairAnimalHomes() {
    const byId = {};
    const stallsByType = {};
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const b = grid[r][c].building;
        if (!b) continue;
        if (!Array.isArray(b.animals)) b.animals = [];
        byId[b.id] = b;
        const cfg = BUILDING_CONFIG[b.key];
        if (!cfg || cfg.cap <= 0 || cfg.isRiding) continue;
        for (const type of cfg.types) {
          (stallsByType[type] = stallsByType[type] || []).push(b);
        }
      }
    }

    const isHome = (animal, b) => {
      const cfg = b && BUILDING_CONFIG[b.key];
      return !!(cfg && cfg.cap > 0 && !cfg.isRiding && cfg.types.includes(animal.type));
    };

    let moved = 0;
    for (const animal of G.animals) {
      if (isHome(animal, byId[animal.buildingId])) continue;
      const stalls = (stallsByType[animal.type] || []).filter(b => !b.constructing);
      const withSpace = stalls.find(b => b.animals.length < BUILDING_CONFIG[b.key].cap);
      const target = withSpace || stalls[0] || null;
      animal.buildingId = target ? target.id : null;
      if (target) moved++;
    }

    // Tier-Listen der Gebäude aus den Tieren neu aufbauen (eine Wahrheit)
    for (const b of Object.values(byId)) b.animals = [];
    for (const animal of G.animals) {
      const b = byId[animal.buildingId];
      if (b) b.animals.push(animal.id);
    }
    return moved;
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
    if (cell.type === 'empty' || !cell.building) return false;
    if (cell.building.key === 'farmhouse') return false;
    if (cell.building.animals && cell.building.animals.length > 0) return false;

    const config = BUILDING_CONFIG[cell.building.key];
    if (!config || config.isService || config.isResearch || config.isProject) return false;
    const refund = Math.round(config.price * 0.5);

    cell.type = 'empty';
    cell.building = null;

    this.scene.renderTile(row, col);
    this.scene.showToast(`🗑️ Abgerissen! +${refund}€`);
    return refund;
  }
}
