/* ══════════════════════════════════════
   ResearchSystem — Forschung
   ══════════════════════════════════════ */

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
    }
  }

  hasResearch(id) {
    return G.research.completed.includes(id);
  }
}
