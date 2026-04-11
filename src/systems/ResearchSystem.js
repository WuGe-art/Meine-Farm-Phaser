/* ══════════════════════════════════════
   ResearchSystem — Forschung
   ══════════════════════════════════════ */

// Mapping: Forschungs-ID → Gebäude-Key
const RESEARCH_BUILDING_MAP = {
  tierarzt:       'tierarzt',
  brutkasten:     'brutkasten',
  auto_fuetterung:'auto_fuetterung',
  marketing:      'marketing_buero',
  genetik:        'genetik_labor',
  premium_futter: 'premium_kueche',
};

class ResearchSystem {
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
    const config = BUILDING_CONFIG[buildingKey];
    if (!config) return;

    // Freies Feld finden
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c].type === 'empty') {
          grid[r][c].type = 'building';
          grid[r][c].building = {
            key: buildingKey,
            id: 'research_' + buildingKey + '_' + Date.now(),
            animals: [],
            constructing: false,
            buildDaysLeft: 0,
          };
          this.scene.renderTile(r, c);
          this.scene.showToast(`🏗️ ${config.emoji} ${config.name} gebaut!`);
          return;
        }
      }
    }
    // Kein Platz — Toast
    this.scene.showToast(`⚠️ Kein Platz für ${config.name}!`);
  }

  hasResearch(id) {
    return G.research.completed.includes(id);
  }
}
