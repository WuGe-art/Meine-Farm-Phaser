/* ══════════════════════════════════════
   OrderSystem — Aufträge

   Es liegen immer bis zu drei Aufträge zur Auswahl bereit
   (G.availableOrders). Bis zu MAX_ACTIVE_ORDERS davon kann man
   gleichzeitig annehmen (G.activeOrders).
   ══════════════════════════════════════ */

import { formatNumber, randInt } from '../utils/helpers.js';
import { ANIMAL_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { MAX_ACTIVE_ORDERS } from '../config/content.js';
import { G } from '../utils/SaveManager.js';

export class OrderSystem {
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

    const products = this.possibleProducts();
    if (products.length === 0) return;
    while (G.availableOrders.length < 3) {
      G.availableOrders.push(this.makeOrder(products[randInt(0, products.length - 1)]));
    }
  }

  // Bestellt wird nur, was die Farm auch herstellen kann
  possibleProducts() {
    const processing = this.scene.processingSystem;
    return Object.keys(PRODUCT_CONFIG).filter(k => {
      if (PRODUCT_CONFIG[k].found) return false;                 // Trüffel findet man nur
      if (PRODUCT_CONFIG[k].land) return !!this.scene.almSystem && this.scene.almSystem.hasLand(PRODUCT_CONFIG[k].land);
      if (PRODUCT_CONFIG[k].crop) return !!this.scene.bedSystem && this.scene.bedSystem.beds().length > 0;
      if (PRODUCT_CONFIG[k].processed) return !!processing && processing.makes(k);
      return G.animals.some(a => ANIMAL_CONFIG[a.type]?.produces === k);
    });
  }

  // big: große Bestellung (Ereignis) — anderthalbfache Menge, doppelter Lohn je Stück
  makeOrder(product, { big = false } = {}) {
    const pc = PRODUCT_CONFIG[product];
    let amount = pc.processed ? randInt(2, 3 + Math.floor(G.level / 2)) : randInt(3, 8 + G.level * 2);
    if (big) amount = Math.ceil(amount * 1.5);
    const order = {
      id: this.newOrderId(),
      title: `${big ? '⭐ ' : ''}${amount}x ${pc.emoji} ${pc.name} liefern`,
      product,
      amount,
      bonus: Math.round(pc.sellPrice * amount * (big ? 3 : 1.5)),
    };
    if (big) order.big = true;
    return order;
  }

  addBigOrder() {
    const products = this.possibleProducts();
    if (products.length === 0) return null;
    if (!G.availableOrders) G.availableOrders = [];
    const order = this.makeOrder(products[randInt(0, products.length - 1)], { big: true });
    G.availableOrders.unshift(order);
    return order;
  }

  // Belohnung eines Auftrags: Esel tragen die Lieferung und bringen einen Aufschlag
  rewardFor(order) {
    const bonus = this.scene.jobSystem ? this.scene.jobSystem.orderBonus() : 0;
    return Math.round(order.bonus * (1 + bonus));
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
    const reward = this.rewardFor(o);
    this.scene.progressionSystem.earnMoney(reward);
    G.completedOrders++;
    G.activeOrders = G.activeOrders.filter(x => x !== o);
    this.scene.showToast(`✅ Auftrag erfüllt! +${formatNumber(reward)}€${reward > o.bonus ? ' (die Esel haben getragen)' : ''}`);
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
