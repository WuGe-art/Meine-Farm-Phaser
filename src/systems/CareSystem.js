/* ══════════════════════════════════════
   CareSystem — Wetter-Vorsorge und Gesundheit

   Wetter: Die Vorhersage sagt, was morgen kommt. Vor Regen fährt man das
   Heu ein, sonst wird es nass (keine Heu-Ernte an dem Tag). Vor einem
   Sturm bringt man die Tiere in den Stall, sonst erschrecken sie.
   Zustand: G.prep = { hay: Tag, shelter: Tag } — für diesen Tag vorgesorgt.

   Gesundheit: Tiere werden selten krank, vernachlässigte öfter. Ein
   krankes Tier gibt nichts und arbeitet nicht, bis es behandelt wird.
   Es stirbt nicht. Die Tierarzt-Forschung heilt über Nacht.

   Im einfachen Modus gibt es weder nasses Heu noch Sturm-Schreck noch
   Krankheiten.
   ══════════════════════════════════════ */

import { RAIN_WEATHER, SICK_CHANCE, SICK_CHANCE_NEGLECTED, SICK_CURE_COST, SICK_UNHAPPY, STORM_SCARE, STORM_WEATHER, VET_SICK_MULT } from '../config/farmwork.js';
import { G } from '../utils/SaveManager.js';
import { hasResearch } from './ResearchSystem.js';

export class CareSystem {
  constructor(scene) {
    this.scene = scene;
    this.sickChance = 1;     // Faktor; Tests stellen ihn auf 0
  }

  /* ─── Wetter ─── */

  tomorrow() {
    return (G.weatherForecast && G.weatherForecast[0]) || null;
  }

  hasStorage() {
    return this.scene.grid.some(row => row.some(c => c.building && c.building.key === 'futterspeicher' && !c.building.constructing));
  }

  hayMeadows() {
    return this.scene.grid.flat().filter(c => c.type !== 'locked' && c.landType === 'heuwiese').length;
  }

  // Lohnt es sich, heute das Heu einzufahren?
  canBringInHay() {
    return !G.easy && RAIN_WEATHER.includes(this.tomorrow()) && this.hayMeadows() > 0 &&
      !this.hasStorage() && G.prep.hay !== G.day + 1;
  }

  bringInHay({ silent = false } = {}) {
    if (!this.canBringInHay()) return false;
    G.prep.hay = G.day + 1;
    if (!silent) this.scene.showToast('🌾 Das Heu ist eingefahren. Der Regen kann kommen!');
    return true;
  }

  canShelter() {
    return !G.easy && this.tomorrow() === STORM_WEATHER && G.animals.length > 0 && G.prep.shelter !== G.day + 1;
  }

  shelter({ silent = false } = {}) {
    if (!this.canShelter()) return false;
    G.prep.shelter = G.day + 1;
    if (!silent) this.scene.showToast('🏠 Die Tiere stehen morgen sicher im Stall.');
    return true;
  }

  // Wird das Heu heute nass? (Regen, nicht eingefahren, kein Speicher)
  hayGetsWet() {
    return !G.easy && RAIN_WEATHER.includes(G.weather) && G.prep.hay !== G.day && !this.hasStorage();
  }

  // Erschreckt der Sturm heute die Tiere?
  stormScares() {
    return !G.easy && G.weather === STORM_WEATHER && G.prep.shelter !== G.day;
  }

  // Am Morgen eines Sturm-Tags. Rückgabe: wurden die Tiere erschreckt?
  processStorm() {
    if (!this.stormScares() || G.animals.length === 0) return false;
    for (const a of G.animals) a.happy = Math.max(0, a.happy - STORM_SCARE);
    this.scene.showToast('⛈️ Der Sturm hat die Tiere erschreckt. Vor einem Sturm gehören sie in den Stall.');
    return true;
  }

  /* ─── Gesundheit ─── */

  sickAnimals() {
    return G.animals.filter(a => a.sick);
  }

  // Über Nacht: mit Tierarzt werden Kranke gesund; dann können neue Tiere
  // krank werden. Rückgabe: { healed: ['Emma'], sick: ['Bruno'] }
  processHealth() {
    const result = { healed: [], sick: [] };
    const vet = hasResearch('tierarzt');
    for (const a of G.animals) {
      if (!a.sick) continue;
      if (vet) { a.sick = false; result.healed.push(a.name); }
      else a.happy = Math.max(0, a.happy - SICK_UNHAPPY);
    }
    if (!G.easy && this.sickChance > 0) {
      for (const a of G.animals) {
        if (a.sick || result.healed.includes(a.name)) continue;
        const neglected = a.hunger < 30 || a.happy < 40;
        const chance = (neglected ? SICK_CHANCE_NEGLECTED : SICK_CHANCE) * (vet ? VET_SICK_MULT : 1) * this.sickChance;
        if (Math.random() < chance) { a.sick = true; result.sick.push(a.name); }
      }
    }
    if (result.healed.length) this.scene.showToast(`🏥 Der Tierarzt hat ${result.healed.length === 1 ? result.healed[0] : result.healed.length + ' Tiere'} gesund gemacht.`);
    if (result.sick.length) this.scene.showToast(`🤒 ${result.sick.length === 1 ? result.sick[0] + ' ist' : result.sick.length + ' Tiere sind'} krank geworden.`);
    return result;
  }

  // Rückgabe: true, wenn das Tier behandelt wurde
  cure(animal, { silent = false } = {}) {
    if (!animal || !animal.sick) return false;
    if (G.money < SICK_CURE_COST) {
      if (!silent) this.scene.showToast(`💸 Die Medizin kostet ${SICK_CURE_COST}€.`);
      return false;
    }
    G.money -= SICK_CURE_COST;
    animal.sick = false;
    G.stats.cured = (G.stats.cured || 0) + 1;
    if (!silent) this.scene.showToast(`💊 ${animal.name} ist wieder gesund!`);
    return true;
  }

  // Alle kranken Tiere behandeln, solange das Geld reicht. Rückgabe: Anzahl
  cureAll() {
    return this.sickAnimals().filter(a => this.cure(a, { silent: true })).length;
  }
}
