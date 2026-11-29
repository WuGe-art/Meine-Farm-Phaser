/* ══════════════════════════════════════
   HelperSystem — Helfer einstellen

   Drei Helfer (Daten: src/config/farmwork.js). Jeder bekommt morgens
   seinen Lohn und erledigt dann seine Arbeit. Reicht das Geld nicht,
   macht er an dem Tag frei.

   Zustand: G.helpers = { stall: bool, sales: bool, care: bool }
   ══════════════════════════════════════ */

import { MAX_ACTIVE_ORDERS } from '../config/content.js';
import { HELPER_CONFIG } from '../config/farmwork.js';
import { G } from '../utils/SaveManager.js';

export class HelperSystem {
  constructor(scene) {
    this.scene = scene;
  }

  isHired(key) {
    return !!(G.helpers && G.helpers[key]);
  }

  // Lohn aller Helfer pro Tag
  wages() {
    return Object.keys(HELPER_CONFIG).filter(k => this.isHired(k)).reduce((sum, k) => sum + HELPER_CONFIG[k].wage, 0);
  }

  hire(key) {
    const cfg = HELPER_CONFIG[key];
    if (!cfg || this.isHired(key)) return false;
    if (G.level < cfg.minLevel) {
      this.scene.showToast(`🔒 ${cfg.name} gibt es ab Level ${cfg.minLevel}`);
      return false;
    }
    G.helpers[key] = true;
    this.scene.showToast(`${cfg.emoji} ${cfg.name} eingestellt: ${cfg.wage}€ am Tag.`);
    return true;
  }

  fire(key) {
    if (!this.isHired(key)) return false;
    G.helpers[key] = false;
    this.scene.showToast(`${HELPER_CONFIG[key].emoji} ${HELPER_CONFIG[key].name} hat aufgehört.`);
    return true;
  }

  // Die Arbeit jedes Helfers
  work(key) {
    const s = this.scene;
    if (key === 'stall') {
      s.routineSystem.buyMissingFood();
      s.routineSystem.feedUntilFull();
      s.bedSystem.waterAll();
      s.careSystem.bringInHay({ silent: true });
    } else if (key === 'sales') {
      for (const o of [...G.activeOrders]) if (s.orderSystem.canFulfill(o)) s.orderSystem.fulfillOrder(o.id);
      for (const o of [...G.availableOrders]) {
        if (G.activeOrders.length >= MAX_ACTIVE_ORDERS) break;
        s.orderSystem.acceptOrder(o.id);
      }
    } else if (key === 'care') {
      s.animalSystem.petList(G.animals);
      s.careSystem.cureAll();
      s.careSystem.shelter({ silent: true });
    }
  }

  // Helfer arbeiten still: Ihre einzelnen Handgriffe („Auftrag angenommen",
  // „3 Tiere gefüttert") sollen den Tagesbericht nicht füllen.
  workQuietly(key) {
    const s = this.scene;
    const own = Object.prototype.hasOwnProperty.call(s, 'showToast') ? s.showToast : null;
    s.showToast = () => {};
    try {
      this.work(key);
    } finally {
      if (own) s.showToast = own; else delete s.showToast;
    }
  }

  // Einmal am Morgen. Rückgabe: { wages, spent, earned, worked: ['stall'], unpaid: ['care'] }
  //   spent:  was die Helfer bei der Arbeit ausgegeben haben (Futter, Medizin)
  //   earned: was sie eingenommen haben (ausgelieferte Aufträge)
  processDaily() {
    const result = { wages: 0, spent: 0, earned: 0, worked: [], unpaid: [] };
    for (const [key, cfg] of Object.entries(HELPER_CONFIG)) {
      if (!this.isHired(key)) continue;
      if (G.money < cfg.wage) {
        result.unpaid.push(key);
        this.scene.showToast(`⚠️ Kein Geld für den Lohn: ${cfg.name} macht heute frei.`);
        continue;
      }
      G.money -= cfg.wage;
      result.wages += cfg.wage;
      result.worked.push(key);
      const before = G.money;
      this.workQuietly(key);
      if (G.money < before) result.spent += before - G.money;
      else result.earned += G.money - before;
    }
    return result;
  }
}
