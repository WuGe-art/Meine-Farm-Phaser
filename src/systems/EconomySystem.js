/* ══════════════════════════════════════
   EconomySystem — Geld & Futter
   ══════════════════════════════════════ */

class EconomySystem {
  constructor(scene) {
    this.scene = scene;
  }

  buyFood(type) {
    const fc = FOOD_CONFIG[type];
    if (!fc) return;
    const totalCost = fc.buyPrice * fc.buyAmount;
    if (G.money < totalCost) {
      this.scene.showToast('💸 Nicht genug Geld!');
      return;
    }
    G.money -= totalCost;
    G.food[type] = (G.food[type] || 0) + fc.buyAmount;
    this.scene.showToast(`🛒 ${fc.buyAmount}x ${fc.emoji} ${fc.name} für ${totalCost}€`);
    this.scene.updateHUD();
  }

  buyAllFood() {
    let totalSpent = 0;
    for (const [type, fc] of Object.entries(FOOD_CONFIG)) {
      const cost = fc.buyPrice * fc.buyAmount;
      if (G.money >= cost) {
        G.money -= cost;
        G.food[type] = (G.food[type] || 0) + fc.buyAmount;
        totalSpent += cost;
      }
    }
    if (totalSpent > 0) this.scene.showToast(`🛒 Futter für ${totalSpent}€ gekauft!`);
    else this.scene.showToast('💸 Nicht genug Geld!');
    this.scene.updateHUD();
  }
}
