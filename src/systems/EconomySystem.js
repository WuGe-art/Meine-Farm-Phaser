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

  processHofladen() {
    if (G.hofladen.level <= 0) return;
    const hl = HOFLADEN_LEVELS[G.hofladen.level];
    if (!hl) return;
    const prog = this.scene.progressionSystem;

    // Sell products at hofladen markup
    let totalIncome = 0;
    for (const [product, qty] of Object.entries(G.products)) {
      if (qty <= 0) continue;
      const pc = PRODUCT_CONFIG[product];
      if (!pc) continue;
      // Sell up to 3 units per product per day through hofladen
      const sellQty = Math.min(qty, 3);
      const income = Math.round(pc.sellPrice * hl.priceMult * sellQty);
      G.products[product] -= sellQty;
      totalIncome += income;
    }
    if (totalIncome > 0) {
      prog.earnMoney(totalIncome);
      this.scene.showToast(`🏪 Hofladen: +${totalIncome}€`);
    }
  }

  processCafe() {
    if (G.cafe.level <= 0) return;
    const cafe = CAFE_LEVELS[G.cafe.level];
    if (!cafe) return;
    const prog = this.scene.progressionSystem;
    prog.earnMoney(cafe.income);
    this.scene.showToast(`☕ Café: +${cafe.income}€`);
  }

  processResearchIncome() {
    const researchIncome = {
      'tierarzt': 30,
      'brutkasten': 15,
      'auto_fuetterung': 10,
      'marketing_buero': 40,
      'genetik_labor': 50,
      'premium_kueche': 25,
    };

    let totalIncome = 0;
    const grid = this.scene.grid;
    if (!grid) return;

    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.building && researchIncome[cell.building.key]) {
          totalIncome += researchIncome[cell.building.key];
        }
      }
    }

    if (totalIncome > 0) {
      G.money += totalIncome;
      G.xp += Math.round(totalIncome / 2);
      this.scene.showToast(`🔬 Forschungs-Einkommen: +${totalIncome}€`);
    }
  }
}
