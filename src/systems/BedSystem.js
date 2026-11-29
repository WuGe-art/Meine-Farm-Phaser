/* ══════════════════════════════════════
   BedSystem — Gemüsebeete

   Ein Beet ist ein Gebäude mit drei eigenen Angaben:
     crop    — was wächst (Schlüssel aus CROP_CONFIG) oder null
     grown   — so viele Tage ist es schon gewachsen
     watered — an diesem Spieltag zuletzt gegossen
   Über Nacht wächst die Pflanze einen Tag, wenn sie am Vortag gegossen
   wurde oder es geregnet hat.
   ══════════════════════════════════════ */

import { CROP_CONFIG } from '../config/farmwork.js';
import { G } from '../utils/SaveManager.js';

export class BedSystem {
  constructor(scene) {
    this.scene = scene;
  }

  beds() {
    const out = [];
    for (const row of this.scene.grid) {
      for (const cell of row) {
        if (cell.building && cell.building.key === 'beet' && !cell.building.constructing) out.push(cell.building);
      }
    }
    return out;
  }

  isWinter() {
    return this.scene.weatherSystem.getSeason() === 'winter';
  }

  isRipe(bed) {
    return !!bed.crop && (bed.grown || 0) >= CROP_CONFIG[bed.crop].days;
  }

  // Noch so viele Tage bis zur Ernte (0 = reif)
  daysLeft(bed) {
    return bed.crop ? Math.max(0, CROP_CONFIG[bed.crop].days - (bed.grown || 0)) : 0;
  }

  needsWater(bed) {
    return !!bed.crop && !this.isRipe(bed) && bed.watered !== G.day;
  }

  // Warum man gerade nicht säen kann (null = alles in Ordnung)
  plantBlocker(bed, cropKey) {
    const crop = CROP_CONFIG[cropKey];
    if (!crop) return 'Das kann man nicht säen';
    if (bed.crop) return 'Hier wächst schon etwas';
    if (this.isWinter()) return 'Im Winter kann man nicht säen';
    if (G.level < crop.minLevel) return `${crop.name} gibt es ab Level ${crop.minLevel}`;
    if (G.money < crop.seed) return `Die Saat kostet ${crop.seed}€`;
    return null;
  }

  plant(bed, cropKey) {
    const blocker = this.plantBlocker(bed, cropKey);
    if (blocker) {
      this.scene.showToast(`⚠️ ${blocker}`);
      return false;
    }
    const crop = CROP_CONFIG[cropKey];
    G.money -= crop.seed;
    bed.crop = cropKey;
    bed.grown = 0;
    bed.watered = G.day;      // beim Säen wird gleich gegossen
    this.scene.showToast(`🌱 ${crop.name} gesät! Jeden Tag gießen, in ${crop.days} Tagen ist Ernte.`);
    return true;
  }

  water(bed) {
    if (!this.needsWater(bed)) return false;
    bed.watered = G.day;
    return true;
  }

  // Alle Beete gießen. Rückgabe: so viele wurden gegossen
  waterAll() {
    return this.beds().filter(bed => this.water(bed)).length;
  }

  // Rückgabe: geerntete Menge (0 = nichts reif)
  harvest(bed) {
    if (!this.isRipe(bed)) return 0;
    const key = bed.crop;
    const crop = CROP_CONFIG[key];
    G.products[key] = (G.products[key] || 0) + crop.amount;
    G.stats.harvested = (G.stats.harvested || 0) + crop.amount;
    bed.crop = null;
    bed.grown = 0;
    bed.watered = 0;
    return crop.amount;
  }

  // Alles Reife ernten. Rückgabe: { karotte: 12, … }
  harvestAll() {
    const out = {};
    for (const bed of this.beds()) {
      const key = bed.crop;
      const amount = this.harvest(bed);
      if (amount > 0) out[key] = (out[key] || 0) + amount;
    }
    return out;
  }

  // Wachstum über Nacht. rainedYesterday: Regen hat gestern mitgegossen.
  // Rückgabe: { grew, ripe, dry } — gewachsen, jetzt reif, zu trocken geblieben
  processDaily(rainedYesterday) {
    const result = { grew: 0, ripe: 0, dry: 0 };
    for (const bed of this.beds()) {
      if (!bed.crop || this.isRipe(bed)) continue;
      if (bed.watered === G.day - 1 || rainedYesterday) {
        bed.grown = (bed.grown || 0) + 1;
        result.grew++;
        if (this.isRipe(bed)) result.ripe++;
      } else {
        result.dry++;
      }
    }
    if (result.ripe > 0) this.scene.showToast(`🥕 ${result.ripe} ${result.ripe === 1 ? 'Beet ist' : 'Beete sind'} reif für die Ernte!`);
    if (result.dry > 0) this.scene.showToast(`💧 ${result.dry} ${result.dry === 1 ? 'Beet war' : 'Beete waren'} zu trocken und ${result.dry === 1 ? 'ist' : 'sind'} nicht gewachsen.`);
    return result;
  }

  // Für die Zeichnung: 0 = leer, sonst Art × 10 + Stufe (1 Keim, 2 halb, 3 reif)
  visualLevel(bed) {
    if (!bed.crop) return 0;
    const index = Object.keys(CROP_CONFIG).indexOf(bed.crop) + 1;
    const share = (bed.grown || 0) / CROP_CONFIG[bed.crop].days;
    return index * 10 + (share >= 1 ? 3 : share >= 0.5 ? 2 : 1);
  }
}
