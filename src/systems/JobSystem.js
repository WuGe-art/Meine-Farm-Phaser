/* ══════════════════════════════════════
   JobSystem — Haustiere mit Aufgabe, Schönheit des Hofs

   Hund, Katze, Esel, Schwein und Kaninchen geben kein Produkt.
   Dafür hat jede Art eine Aufgabe (Daten: src/config/life.js).
   ══════════════════════════════════════ */

import { BUILDING_CONFIG } from '../config/buildings.js';
import { BEAUTY_MAX, JOB_RULES } from '../config/life.js';
import { G } from '../utils/SaveManager.js';

export class JobSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // Tiere einer Art, die heute arbeiten: erwachsen, satt genug und gesund
  workers(type) {
    const animals = this.scene.animalSystem;
    return G.animals.filter(a => {
      if (a.type !== type || a.hunger < 30 || a.sick) return false;
      const stage = animals.getAgeStage(a);
      return stage === 'adult' || stage === 'senior';
    });
  }

  // Der Wachhund (oder null, wenn keiner arbeitet)
  guardDog() {
    return this.workers('hund')[0] || null;
  }

  // Aufschlag auf Auftrags-Belohnungen durch Esel (0.2 = +20 %)
  orderBonus() {
    return Math.min(this.workers('esel').length, JOB_RULES.donkeyMax) * JOB_RULES.donkeyBonus;
  }

  /* ─── Schönheit des Hofs (Dekoration) ─── */

  // Summe der Schönheits-Punkte aller Dekorationen und besonderen Felder
  beauty() {
    let total = this.scene.almSystem ? this.scene.almSystem.landBeauty() : 0;
    for (const row of this.scene.grid) {
      for (const cell of row) {
        const config = cell.building && BUILDING_CONFIG[cell.building.key];
        if (config && config.isDecor) total += config.beauty;
      }
    }
    return total;
  }

  // So viel mehr zahlen Besucher auf einem schönen Hof (1.2 = +20 %)
  visitorMult() {
    return 1 + Math.min(BEAUTY_MAX, this.beauty()) / 100;
  }

  /* ─── Tägliche Arbeit ─── */
  // Rückgabe: { income, grain, truffles: ['Rosie', …] }
  processDaily() {
    const s = this.scene;
    const result = { income: 0, grain: 0, truffles: [] };

    // Kaninchen: Streichel-Ecke
    const rabbits = Math.min(this.workers('kaninchen').length, JOB_RULES.rabbitMax);
    if (rabbits > 0) {
      result.income = Math.round(rabbits * JOB_RULES.rabbitIncome * this.visitorMult());
      s.progressionSystem.earn(result.income, { float: false });
      s.showToast(`🐰 Streichel-Ecke: +${result.income}€`);
    }

    // Katzen: halten die Mäuse vom Getreide fern
    const cats = Math.min(this.workers('katze').length, JOB_RULES.catMax);
    if (cats > 0) {
      result.grain = cats * JOB_RULES.catGrain;
      G.food.getreide = (G.food.getreide || 0) + result.grain;
      s.showToast(`🐱 Die Katzen halten die Mäuse fern: +${result.grain} 🌾`);
    }

    // Schweine: Trüffel suchen (im Herbst öfter)
    const season = s.weatherSystem ? s.weatherSystem.getSeasonEffect() : {};
    const chance = JOB_RULES.truffleChance * (season.truffleMult || 1);
    for (const pig of this.workers('schwein')) {
      if (Math.random() >= chance) continue;
      G.products.trueffel = (G.products.trueffel || 0) + 1;
      G.stats.truffles = (G.stats.truffles || 0) + 1;
      result.truffles.push(pig.name);
      s.showToast(`🍄 ${pig.name} hat einen Trüffel gefunden!`);
    }
    return result;
  }
}
