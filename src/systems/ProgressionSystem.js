/* ══════════════════════════════════════
   ProgressionSystem — Level, XP, Geld

   Alle Einnahmen laufen über earn(), damit der
   XP-Bonus vom Farmhaus und der Level-Aufstieg
   überall gleich gelten.
   ══════════════════════════════════════ */

import { FARMHOUSE_LEVELS, LEVELS, levelForXp } from '../config/levels.js';
import { G } from '../utils/SaveManager.js';
import { showLevelBanner, showMoneyFloat, spawnConfetti } from '../render/effects.js';

export class ProgressionSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // Aktuelles Level: G.level zählt. Ältere Spielstände können ein höheres
  // Level haben, als ihre XP hergeben — das bleibt ihnen erhalten.
  getLevelInfo() {
    const level = Math.max(G.level || 1, levelForXp(G.xp));
    return LEVELS.find(l => l.level === level) || LEVELS[LEVELS.length - 1];
  }

  getNextLevel() {
    const current = this.getLevelInfo();
    const idx = LEVELS.findIndex(l => l.level === current.level);
    if (idx >= 0 && idx < LEVELS.length - 1) return LEVELS[idx + 1];
    return null;
  }

  earnXP(amount) {
    if (!amount || amount <= 0) return;
    const bonus = FARMHOUSE_LEVELS[G.farmhouse?.level || 1]?.xpBonus || 0;
    G.xp += Math.round(amount * (1 + bonus));
    this.checkLevelUp();
  }

  // Einnahme buchen.
  //   xpShare: Anteil der Einnahme, der als XP zählt (1 = voll, 0.5 = halb, 0 = keine)
  //   float:   schwebende „+12€"-Anzeige zeigen
  earn(amount, { xpShare = 1, float = true } = {}) {
    if (!amount || amount <= 0) return;
    G.money += amount;
    if (xpShare > 0 && G.stats) G.stats.earned += amount;   // Erstattungen zählen nicht als Verdienst
    this.earnXP(amount * xpShare);
    if (float && typeof showMoneyFloat === 'function') showMoneyFloat(this.scene, amount);
  }

  earnMoney(amount) {
    this.earn(amount);
  }

  spendMoney(amount) {
    G.money -= amount;
    if (typeof showMoneyFloat === 'function') showMoneyFloat(this.scene, -amount);
  }

  checkLevelUp() {
    const byXp = levelForXp(G.xp);
    if (byXp > G.level) {
      G.level = byXp;
      const info = LEVELS.find(l => l.level === byXp);
      this.scene.showToast(`🎉 LEVEL UP! ${info.title}`);
      if (typeof spawnConfetti === 'function') spawnConfetti(this.scene);
      if (typeof showLevelBanner === 'function') showLevelBanner(this.scene, byXp, info.title);
    }
  }

  getAnimalTypes() {
    return new Set(G.animals.map(a => a.type)).size;
  }
}
