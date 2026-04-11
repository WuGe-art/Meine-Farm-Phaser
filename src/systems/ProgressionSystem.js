/* ══════════════════════════════════════
   ProgressionSystem — Level, XP
   ══════════════════════════════════════ */

class ProgressionSystem {
  constructor(scene) {
    this.scene = scene;
  }

  getLevelInfo() {
    let current = LEVELS[0];
    for (const lv of LEVELS) {
      if (G.xp >= lv.xp) current = lv;
      else break;
    }
    return current;
  }

  getNextLevel() {
    const current = this.getLevelInfo();
    const idx = LEVELS.findIndex(l => l.level === current.level);
    if (idx < LEVELS.length - 1) return LEVELS[idx + 1];
    return null;
  }

  earnXP(amount) {
    const bonus = FARMHOUSE_LEVELS[G.farmhouse?.level || 1]?.xpBonus || 0;
    G.xp += Math.round(amount * (1 + bonus));
    this.checkLevelUp();
  }

  earnMoney(amount) {
    G.money += amount;
    this.earnXP(amount);
    showMoneyFloat(this.scene, amount);
  }

  spendMoney(amount) {
    G.money -= amount;
    showMoneyFloat(this.scene, -amount);
  }

  checkLevelUp() {
    const info = this.getLevelInfo();
    if (info.level > G.level) {
      G.level = info.level;
      this.scene.showToast(`🎉 LEVEL UP! ${info.title}`);
      this.spawnConfetti();
    }
  }

  spawnConfetti() {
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
