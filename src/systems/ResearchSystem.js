/* ══════════════════════════════════════
   ResearchSystem — Forschung
   ══════════════════════════════════════ */

import { RESEARCH_CONFIG } from '../config/levels.js';
import { G } from '../utils/SaveManager.js';

// Mapping: Forschungs-ID → Gebäude-Key
export const RESEARCH_BUILDING_MAP = {
  tierarzt:       'tierarzt',
  brutkasten:     'brutkasten',
  auto_fuetterung:'auto_fuetterung',
  marketing:      'marketing_buero',
  genetik:        'genetik_labor',
  premium_futter: 'premium_kueche',
};

// Ist eine Forschung abgeschlossen? Überall im Spiel nutzbar.
export function hasResearch(id) {
  return !!(G.research && G.research.completed && G.research.completed.includes(id));
}

// Gebäude-Key → Forschungs-ID
export function researchIdForBuilding(buildingKey) {
  return Object.keys(RESEARCH_BUILDING_MAP).find(id => RESEARCH_BUILDING_MAP[id] === buildingKey) || null;
}

export class ResearchSystem {
  constructor(scene) {
    this.scene = scene;
  }

  startResearch(id) {
    if (G.research.active) {
      this.scene.showToast('⚠️ Bereits ein Projekt aktiv!');
      return;
    }
    if (G.research.completed.includes(id)) return;
    const cfg = RESEARCH_CONFIG[id];
    if (!cfg || G.money < cfg.cost) {
      this.scene.showToast('💸 Nicht genug Geld!');
      return;
    }
    this.scene.progressionSystem.spendMoney(cfg.cost);
    G.research.active = { id, daysLeft: cfg.days };
    this.scene.showToast(`🔬 ${cfg.name} gestartet!`);
  }

  processDaily() {
    if (!G.research.active) return;
    G.research.active.daysLeft--;
    if (G.research.active.daysLeft <= 0) {
      const id = G.research.active.id;
      const cfg = RESEARCH_CONFIG[id];
      G.research.completed.push(id);
      G.research.active = null;
      this.scene.showToast(`🔬 ${cfg.name} fertig! ${cfg.desc}`);

      // Forschungsgebäude automatisch platzieren
      this.placeResearchBuilding(id);
    }
  }

  placeResearchBuilding(researchId) {
    const buildingKey = RESEARCH_BUILDING_MAP[researchId];
    if (!buildingKey) return;
    this.scene.buildingSystem.placeAutoBuilding(buildingKey, 'research_' + buildingKey);
  }

  hasResearch(id) {
    return hasResearch(id);
  }
}
