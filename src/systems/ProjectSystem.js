/* ══════════════════════════════════════
   ProjectSystem — große Bauprojekte

   Windmühle, Streichelzoo, Reithalle, Ferienhof: teuer, drei Stufen,
   jede Stufe bringt dauerhaft etwas. Stufe und Baufortschritt stehen in
   G.projects[key] (gleicher Aufbau wie bei den Läden).
   Daten: PROJECT_CONFIG in src/config/content.js.
   ══════════════════════════════════════ */

import { formatNumber } from '../utils/helpers.js';
import { PROJECT_CONFIG } from '../config/content.js';
import { G, defaultUpgradeState } from '../utils/SaveManager.js';

export class ProjectSystem {
  constructor(scene) {
    this.scene = scene;
  }

  state(key) {
    if (!G.projects[key]) G.projects[key] = defaultUpgradeState(0);
    return G.projects[key];
  }

  // Angaben zur aktuellen Stufe (null, solange nichts gebaut ist)
  current(key) {
    return PROJECT_CONFIG[key].levels[this.state(key).level] || null;
  }

  next(key) {
    const st = this.state(key);
    if (st.building) return null;
    return PROJECT_CONFIG[key].levels[st.level + 1] || null;
  }

  // Was die nächste Stufe verlangt: [{ ok, text, hint }]
  getRequirements(key) {
    const next = this.next(key);
    if (!next) return [];
    const reqs = [{ ok: G.money >= next.cost, text: `${formatNumber(next.cost)}€`, hint: `(hast ${formatNumber(G.money)}€)` }];
    if (key === 'ferienhof') {
      reqs.push({ ok: (G.cafe?.level || 0) >= 1, text: 'ein Café', hint: '(im Menü „Upgrades" bauen)' });
    }
    if (key === 'reithalle') {
      const has = this.scene.buildingSystem.findBuildingCells('reitplatz').length + this.scene.buildingSystem.findBuildingCells('springplatz').length > 0;
      reqs.push({ ok: has, text: 'einen Reitplatz', hint: '' });
    }
    return reqs;
  }

  isUnlocked(key) {
    return G.level >= PROJECT_CONFIG[key].minLevel || this.state(key).level > 0;
  }

  // Nächste Stufe beginnen. Rückgabe: true bei Erfolg.
  startUpgrade(key) {
    const cfg = PROJECT_CONFIG[key];
    const next = cfg && this.next(key);
    if (!next) return false;
    if (!this.isUnlocked(key)) {
      this.scene.showToast(`🔒 ${cfg.name} gibt es ab Level ${cfg.minLevel}`);
      return false;
    }
    const missing = this.getRequirements(key).find(r => !r.ok);
    if (missing) {
      this.scene.showToast(`⚠️ Es fehlt: ${missing.text} ${missing.hint}`);
      return false;
    }
    const st = this.state(key);
    this.scene.progressionSystem.spendMoney(next.cost);
    st.building = true;
    st.buildDaysLeft = next.buildDays;
    st.targetLevel = st.level + 1;
    this.scene.showToast(`🏗️ ${next.name} wird gebaut!`);
    this.scene.updateHUD();
    return true;
  }

  /* ─── Wirkung der Projekte ─── */

  // Mehr Ertrag auf Feldern und Heuwiesen (0.5 = +50 %)
  fieldBonus() {
    return this.current('windmuehle')?.fieldBonus || 0;
  }

  ridingBonus() {
    return this.current('reithalle')?.ridingBonus || 0;
  }

  // Zusätzliches Können je Reitstunde
  trainingBonus() {
    return this.current('reithalle')?.training || 0;
  }

  // Tägliche Einnahmen aller Projekte. Rückgabe: Summe in €
  processDaily() {
    let total = 0;
    const mill = this.current('windmuehle');
    if (mill) total += mill.income;
    const visitors = this.scene.jobSystem ? this.scene.jobSystem.visitorMult() : 1;
    const zoo = this.current('streichelzoo');
    if (zoo) total += Math.round(zoo.perSpecies * this.scene.progressionSystem.getAnimalTypes() * visitors);
    const guests = this.current('ferienhof');
    if (guests) total += Math.round(guests.income * visitors);

    if (total > 0) {
      this.scene.progressionSystem.earn(total, { float: false });
      this.scene.showToast(`🏛️ Projekte: +${formatNumber(total)}€`);
    }
    return total;
  }
}
