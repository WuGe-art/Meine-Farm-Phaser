/* ══════════════════════════════════════
   MailSystem — Geschenke zwischen den Farmen auf einem Gerät

   Jede Farm hat einen Briefkasten im Speicher des Browsers
   ('mail_slot_N'). Wer schenkt, gibt sofort ab; die andere Farm findet
   das Geschenk beim nächsten Spielen und nimmt es an.

   Ein Geschenk: { from, day, kind: 'money' | 'animal' | 'product', … }
   ══════════════════════════════════════ */

import { clamp, formatNumber } from '../utils/helpers.js';
import { ANIMAL_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { HORSE_SKILL_MAX, getCoat } from '../config/content.js';
import { BOND_MAX } from '../config/life.js';
import { MAIL_MAX } from '../config/farmwork.js';
import { FARM_SLOTS, G, SaveManager } from '../utils/SaveManager.js';

export class MailSystem {
  constructor(scene) {
    this.scene = scene;
  }

  static boxId(slotId) {
    return 'mail_' + slotId;
  }

  static read(slotId) {
    const list = SaveManager.readRaw(MailSystem.boxId(slotId));
    return Array.isArray(list) ? list.filter(g => g && ['money', 'animal', 'product'].includes(g.kind)) : [];
  }

  static write(slotId, list) {
    return SaveManager.writeRaw(MailSystem.boxId(slotId), list.slice(-MAIL_MAX));
  }

  // Farmen, denen man etwas schicken kann: alle anderen auf diesem Gerät
  recipients() {
    return SaveManager.getFarmSlots().filter(s => s.exists && s.slotId !== G._activeSlot)
      .map(s => ({ slotId: s.slotId, farmName: s.latest.farmName }));
  }

  post(toSlot, gift) {
    if (!FARM_SLOTS.includes(toSlot) || toSlot === G._activeSlot) return false;
    const list = MailSystem.read(toSlot);
    list.push({ ...gift, from: G._farmName || 'Meine Farm', day: G.day });
    return MailSystem.write(toSlot, list);
  }

  sendMoney(toSlot, amount) {
    if (!(amount > 0) || G.money < amount) {
      this.scene.showToast('💸 Dafür reicht dein Geld nicht.');
      return false;
    }
    if (!this.post(toSlot, { kind: 'money', amount })) return false;
    G.money -= amount;
    G.stats.giftsSent = (G.stats.giftsSent || 0) + 1;
    return true;
  }

  sendAnimal(toSlot, animal) {
    if (!animal || !G.animals.includes(animal)) return false;
    const copy = { type: animal.type, name: animal.name, gender: animal.gender, age: animal.age, coat: animal.coat, skill: animal.skill || 0, bond: animal.bond || 0 };
    if (!this.post(toSlot, { kind: 'animal', animal: copy })) return false;
    this.scene.animalSystem.removeFromBuilding(animal);
    G.animals = G.animals.filter(a => a !== animal);
    G.stats.giftsSent = (G.stats.giftsSent || 0) + 1;
    return true;
  }

  sendProduct(toSlot, key, amount) {
    if (!PRODUCT_CONFIG[key] || !(amount > 0) || (G.products[key] || 0) < amount) return false;
    if (!this.post(toSlot, { kind: 'product', key, amount })) return false;
    G.products[key] -= amount;
    G.stats.giftsSent = (G.stats.giftsSent || 0) + 1;
    return true;
  }

  // Post für die Farm, die gerade gespielt wird
  inbox() {
    return G._activeSlot ? MailSystem.read(G._activeSlot) : [];
  }

  // Ein Satz zum Geschenk: „1.000€" oder „🐄 Emma"
  describe(gift) {
    if (gift.kind === 'money') return `💰 ${formatNumber(gift.amount)}€`;
    if (gift.kind === 'product') return `${gift.amount}x ${PRODUCT_CONFIG[gift.key]?.emoji || ''} ${PRODUCT_CONFIG[gift.key]?.name || ''}`;
    return `${ANIMAL_CONFIG[gift.animal.type]?.emoji || ''} ${gift.animal.name}`;
  }

  // Nimmt das Geschenk an Stelle index an. Rückgabe: true bei Erfolg.
  // Ein Tier braucht einen freien Stallplatz; sonst bleibt es im Briefkasten.
  accept(index) {
    const list = this.inbox();
    const gift = list[index];
    if (!gift) return false;
    const s = this.scene;
    if (gift.kind === 'money') {
      s.progressionSystem.earn(Math.max(0, Number(gift.amount) || 0), { xpShare: 0 });
    } else if (gift.kind === 'product') {
      if (!PRODUCT_CONFIG[gift.key]) return false;
      G.products[gift.key] = (G.products[gift.key] || 0) + Math.max(0, Math.floor(Number(gift.amount) || 0));
    } else {
      const src = gift.animal || {};
      if (!ANIMAL_CONFIG[src.type]) return false;
      const stalls = s.animalSystem.findAvailableStalls(src.type);
      if (stalls.length === 0) {
        s.showToast(`⚠️ Kein freier Stall für ${src.name}. Baue erst einen, dann kannst du das Geschenk annehmen.`);
        return false;
      }
      const animal = s.animalSystem.createAnimal(src.type, src.gender === 'm' ? 'm' : 'f', Math.max(0, Math.floor(Number(src.age) || 0)), getCoat(src.type, src.coat).key);
      if (typeof src.name === 'string' && src.name.trim()) animal.name = src.name.slice(0, 40);
      animal.skill = clamp(Number(src.skill) || 0, 0, HORSE_SKILL_MAX);
      animal.bond = clamp(Number(src.bond) || 0, 0, BOND_MAX);
      G.animals.push(animal);
      s.animalSystem.assignToBuilding(animal, stalls[0]);
    }
    list.splice(index, 1);
    MailSystem.write(G._activeSlot, list);
    s.showToast(`📮 Geschenk von „${gift.from}" angenommen: ${this.describe(gift)}`);
    return true;
  }
}
