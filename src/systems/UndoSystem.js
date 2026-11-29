/* ══════════════════════════════════════
   UndoSystem — Rückgängig

   Vor einem Verkauf oder Abriss merkt sich das Spiel den ganzen Stand.
   „Rückgängig" stellt genau diesen Stand wieder her. Es gilt immer nur
   der letzte Schritt und nur am selben Spieltag.
   ══════════════════════════════════════ */

import { G, SaveManager } from '../utils/SaveManager.js';

export class UndoSystem {
  constructor(scene) {
    this.scene = scene;
    this.entry = null;   // { label, day, data }
  }

  // Vor einer Aktion aufrufen, die man bereuen könnte. label: „13 Jungtiere verkauft"
  remember(label) {
    const data = SaveManager.buildSaveData('undo', this.scene.grid, label);
    this.entry = { label, day: G.day, data: JSON.parse(JSON.stringify(data)) };
  }

  // Der Schritt, der sich zurücknehmen lässt (oder null)
  available() {
    return this.entry && this.entry.day === G.day ? this.entry : null;
  }

  clear() {
    this.entry = null;
  }

  // Stellt den gemerkten Stand wieder her. Rückgabe: true bei Erfolg
  undo() {
    const entry = this.available();
    if (!entry) return false;
    const slot = G._activeSlot;
    if (!SaveManager.restoreToGameState(entry.data)) return false;
    G._activeSlot = slot;

    // Raster: nur die Daten der Felder übernehmen, ihre Bilder bleiben
    const saved = G._savedGrid || [];
    G._savedGrid = null;
    this.scene.grid.forEach((row, r) => row.forEach((cell, c) => {
      const src = saved[r] && saved[r][c];
      if (!src) return;
      cell.type = src.type;
      cell.landType = src.landType;
      cell.building = src.building ? { ...src.building } : null;
    }));

    this.entry = null;
    this.scene.renderAllTiles();
    this.scene.updateHUD();
    this.scene.showToast(`↩️ Zurückgenommen: ${entry.label}`);
    return true;
  }
}
