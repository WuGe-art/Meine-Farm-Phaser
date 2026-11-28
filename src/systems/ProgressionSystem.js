/* ══════════════════════════════════════
   ProgressionSystem — Level, XP, Geld

   Alle Einnahmen laufen über earn(), damit der
   XP-Bonus vom Farmhaus und der Level-Aufstieg
   überall gleich gelten.
   ══════════════════════════════════════ */

// Level, das zu einer XP-Zahl gehört (eine Tabelle: LEVELS)
function levelForXp(xp) {
  let level = 1;
  for (const lv of LEVELS) {
    if (xp >= lv.xp) level = lv.level;
    else break;
  }
  return level;
}

class ProgressionSystem {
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
      this.spawnConfetti();
    }
  }

  spawnConfetti() {
    if (!this.scene.cameras || !this.scene.add) return;
    const cam = this.scene.cameras.main;
    const colors = [0xFF6B35, 0xFFD700, 0x24a56a, 0x9B59B6, 0x4C97FF, 0xE74C3C];
    for (let i = 0; i < 40; i++) {
      const x = randInt(0, cam.width);
      const color = colors[randInt(0, colors.length - 1)];
      const size = randInt(4, 10);
      const piece = this.scene.add.rectangle(x, -10, size, size, color)
        .setScrollFactor(0).setDepth(500);
      this.scene.tweens.add({
        targets: piece,
        y: cam.height + 20,
        x: x + randInt(-80, 80),
        angle: randInt(0, 720),
        duration: randInt(1500, 3000),
        ease: 'Quad.easeIn',
        onComplete: () => piece.destroy()
      });
    }
  }

  getAnimalTypes() {
    return new Set(G.animals.map(a => a.type)).size;
  }
}
