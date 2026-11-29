/* ══════════════════════════════════════
   RoutineSystem — die Morgen-Runde

   Ein Knopf für das, was jeden Morgen ansteht:
   fehlendes Futter nachkaufen, alle Tiere satt füttern, Beete gießen,
   Paare züchten.

   Gezüchtet wird hier nur, solange die Babys Platz im Stall haben.
   Sonst wüchse die Herde jeden Tag weiter, ohne dass man es merkt.
   Wer trotzdem mehr will, drückt „Züchten".
   ══════════════════════════════════════ */

import { formatNumber } from '../utils/helpers.js';
import { ANIMAL_CONFIG, FOOD_CONFIG } from '../config/animals.js';
import { G } from '../utils/SaveManager.js';

export const MAX_FEEDINGS = 10;   // so oft frisst ein Tier höchstens in einer Runde

export class RoutineSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // Wie oft ein Tier fressen muss, bis es satt ist (jede Portion bringt foodAmt × 12 %)
  feedingsNeeded(animal) {
    const cfg = ANIMAL_CONFIG[animal.type];
    if (!cfg || animal.hunger >= 95) return 0;
    return Math.min(MAX_FEEDINGS, Math.ceil((95 - animal.hunger) / ((cfg.foodAmt || 2) * 12)));
  }

  // So viel Futter braucht es, um alle Tiere satt zu bekommen: { heu: 12, … }
  foodNeeded() {
    const need = {};
    for (const a of G.animals) {
      const feedings = this.feedingsNeeded(a);
      if (feedings === 0) continue;
      const cfg = ANIMAL_CONFIG[a.type];
      need[cfg.food] = (need[cfg.food] || 0) + feedings * (cfg.foodAmt || 2);
    }
    return need;
  }

  // Füttert jedes Tier, bis es satt ist. Rückgabe: { fed, hungry }
  //   fed: so viele Tiere haben gefressen · hungry: so viele sind nicht satt geworden
  feedUntilFull() {
    let fed = 0, hungry = 0;
    for (const a of G.animals) {
      let ate = false;
      for (let i = 0; i < MAX_FEEDINGS; i++) {
        const result = this.scene.animalSystem.feedOne(a);
        if (result === 'fed') { ate = true; continue; }
        if (result === 'nofood') hungry++;
        break;
      }
      if (ate) fed++;
    }
    return { fed, hungry };
  }

  // Kauft nur, was für diese Runde fehlt. Rückgabe: ausgegebenes Geld
  buyMissingFood() {
    let spent = 0;
    for (const [key, amount] of Object.entries(this.foodNeeded())) {
      const fc = FOOD_CONFIG[key];
      if (!fc) continue;
      const cost = fc.buyPrice * fc.buyAmount;
      const pack = this.scene.economySystem.packSize(key);
      while ((G.food[key] || 0) < amount && G.money >= cost) {
        G.money -= cost;
        G.food[key] = (G.food[key] || 0) + pack;
        spent += cost;
      }
    }
    return spent;
  }

  // Rückgabe: { spent, fed, hungry, pairs, waiting, watered }
  morningRound() {
    const s = this.scene;
    const spent = this.buyMissingFood();
    const result = this.feedUntilFull();
    const pairs = s.animalSystem.breedPairs({ onlyWithRoom: true });
    const waiting = s.animalSystem.lastWaitingPairs;
    const watered = s.bedSystem ? s.bedSystem.waterAll() : 0;

    const parts = [];
    if (result.fed > 0) parts.push(`${result.fed} ${result.fed === 1 ? 'Tier' : 'Tiere'} satt gefüttert`);
    if (spent > 0) parts.push(`Futter für ${formatNumber(spent)}€ gekauft`);
    if (watered > 0) parts.push(`${watered} ${watered === 1 ? 'Beet' : 'Beete'} gegossen`);
    if (pairs > 0) parts.push(`${pairs} ${pairs === 1 ? 'Paar züchtet' : 'Paare züchten'}`);
    if (parts.length > 0) s.showToast(`☀️ Morgen-Runde: ${parts.join(' · ')}`);
    else if (G.animals.length === 0) s.showToast('☀️ Noch keine Tiere auf der Farm.');
    else s.showToast('☀️ Alles erledigt: alle satt, keine neuen Paare.');
    if (result.hungry > 0) s.showToast(`⚠️ ${result.hungry} Tiere bleiben hungrig: kein Geld für Futter.`);
    if (waiting > 0 && pairs === 0) s.showToast(`🏠 ${waiting} ${waiting === 1 ? 'Paar wartet' : 'Paare warten'}: Für Babys ist kein Platz im Stall.`);

    s.renderAllTiles();
    s.updateHUD();
    return { spent, fed: result.fed, hungry: result.hungry, pairs, waiting, watered };
  }
}
