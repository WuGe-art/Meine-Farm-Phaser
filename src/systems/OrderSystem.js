/* ══════════════════════════════════════
   OrderSystem — Aufträge

   Es liegen immer bis zu drei Aufträge zur Auswahl bereit
   (G.availableOrders). Bis zu MAX_ACTIVE_ORDERS davon kann man
   gleichzeitig annehmen (G.activeOrders).
   ══════════════════════════════════════ */

class OrderSystem {
  constructor(scene) {
    this.scene = scene;
  }

  newOrderId() {
    const used = new Set([...(G.availableOrders || []), ...(G.activeOrders || [])].map(o => o.id));
    let id = Date.now();
    while (used.has(id)) id++;
    return id;
  }

  generateOrders() {
    if (!G.availableOrders) G.availableOrders = [];
    if (!G.activeOrders) G.activeOrders = [];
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
        id: this.newOrderId(),
        title: `${amount}x ${pc.emoji} ${pc.name} liefern`,
        product,
        amount,
        bonus,
      });
    }
  }

  // Ein angenommener Auftrag; ohne Angabe der erste
  findActive(orderId) {
    const list = G.activeOrders || [];
    return orderId === undefined ? list[0] || null : list.find(o => o.id === orderId) || null;
  }

  canFulfill(order) {
    return (G.products[order.product] || 0) >= order.amount;
  }

  acceptOrder(orderId) {
    if (!G.activeOrders) G.activeOrders = [];
    if (G.activeOrders.length >= MAX_ACTIVE_ORDERS) {
      this.scene.showToast(`⚠️ Mehr als ${MAX_ACTIVE_ORDERS} Aufträge gleichzeitig gehen nicht.`);
      return false;
    }
    const idx = G.availableOrders.findIndex(o => o.id === orderId);
    if (idx < 0) return false;
    G.activeOrders.push(G.availableOrders.splice(idx, 1)[0]);
    this.scene.showToast('📋 Auftrag angenommen!');
    return true;
  }

  fulfillOrder(orderId) {
    const o = this.findActive(orderId);
    if (!o) return false;
    const have = G.products[o.product] || 0;
    if (have < o.amount) {
      this.scene.showToast(`❌ ${PRODUCT_CONFIG[o.product]?.name}: ${have}/${o.amount} vorhanden`);
      return false;
    }
    G.products[o.product] -= o.amount;
    this.scene.progressionSystem.earnMoney(o.bonus);
    G.completedOrders++;
    G.activeOrders = G.activeOrders.filter(x => x !== o);
    this.scene.showToast(`✅ Auftrag erfüllt! +${formatNumber(o.bonus)}€`);
    return true;
  }

  cancelOrder(orderId) {
    const o = this.findActive(orderId);
    if (!o) return false;
    G.activeOrders = G.activeOrders.filter(x => x !== o);
    G.availableOrders.push(o);
    this.scene.showToast('📋 Auftrag abgebrochen.');
    return true;
  }
}
