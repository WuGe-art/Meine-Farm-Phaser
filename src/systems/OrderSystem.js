/* ══════════════════════════════════════
   OrderSystem — Aufträge
   ══════════════════════════════════════ */

class OrderSystem {
  constructor(scene) {
    this.scene = scene;
  }

  generateOrders() {
    if (!G.availableOrders) G.availableOrders = [];
    if (!G.activeOrder) G.activeOrder = null;
    if (!G.completedOrders) G.completedOrders = 0;
    if (G.availableOrders.length >= 3) return;

    // Bestellt wird nur, was die Farm auch herstellen kann
    const processing = this.scene.processingSystem;
    const possibleProducts = Object.keys(PRODUCT_CONFIG).filter(k => {
      if (PRODUCT_CONFIG[k].processed) return !!processing && processing.makes(k);
      return G.animals.some(a => ANIMAL_CONFIG[a.type]?.produces === k);
    });
    if (possibleProducts.length === 0) return;

    while (G.availableOrders.length < 3) {
      const product = possibleProducts[randInt(0, possibleProducts.length - 1)];
      const pc = PRODUCT_CONFIG[product];
      const amount = pc.processed ? randInt(2, 3 + Math.floor(G.level / 2)) : randInt(3, 8 + G.level * 2);
      const bonus = Math.round(pc.sellPrice * amount * 1.5);
      G.availableOrders.push({
        id: Date.now() + randInt(0, 999),
        title: `${amount}x ${pc.emoji} ${pc.name} liefern`,
        product,
        amount,
        bonus,
      });
    }
  }

  acceptOrder(orderId) {
    if (G.activeOrder) {
      this.scene.showToast('⚠️ Bereits ein aktiver Auftrag!');
      return;
    }
    const idx = G.availableOrders.findIndex(o => o.id === orderId);
    if (idx < 0) return;
    G.activeOrder = G.availableOrders.splice(idx, 1)[0];
    this.scene.showToast('📋 Auftrag angenommen!');
  }

  fulfillOrder() {
    if (!G.activeOrder) return;
    const o = G.activeOrder;
    const have = G.products[o.product] || 0;
    if (have < o.amount) {
      this.scene.showToast(`❌ ${PRODUCT_CONFIG[o.product]?.name}: ${have}/${o.amount} vorhanden`);
      return;
    }
    G.products[o.product] -= o.amount;
    const prog = this.scene.progressionSystem;
    prog.earnMoney(o.bonus);
    G.completedOrders++;
    this.scene.showToast(`✅ Auftrag erfüllt! +${o.bonus}€`);
    G.activeOrder = null;
  }

  cancelOrder() {
    if (!G.activeOrder) return;
    G.availableOrders.push(G.activeOrder);
    G.activeOrder = null;
    this.scene.showToast('📋 Auftrag abgebrochen.');
  }
}
