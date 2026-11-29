/* ══════════════════════════════════════
   ProcessingSystem — Käserei, Bäckerei, Spinnerei

   Jeden Morgen verarbeitet jedes fertige, nicht pausierte Gebäude so viele
   Zutaten aus dem Lager, wie da sind — höchstens perDay Produkte am Tag.
   Rezepte: PROCESSING_CONFIG in src/config/content.js.
   ══════════════════════════════════════ */

import { FOOD_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { PROCESSING_CONFIG } from '../config/content.js';
import { G } from '../utils/SaveManager.js';

export class ProcessingSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // Fertige Verarbeitungs-Gebäude: [{ building, key, recipe }]
  getBuildings() {
    const list = [];
    for (const row of this.scene.grid) {
      for (const cell of row) {
        const b = cell.building;
        if (b && PROCESSING_CONFIG[b.key] && !b.constructing) {
          list.push({ building: b, key: b.key, recipe: PROCESSING_CONFIG[b.key] });
        }
      }
    }
    return list;
  }

  // Gibt es ein fertiges Gebäude, das dieses Produkt herstellt?
  makes(product) {
    return this.getBuildings().some(b => b.recipe.product === product);
  }

  // Wie oft reichen die Zutaten im Lager für dieses Rezept?
  possibleBatches(recipe) {
    const have = recipe.products.from.reduce((sum, key) => sum + (G.products[key] || 0), 0);
    let batches = Math.floor(have / recipe.products.amount);
    if (recipe.food) batches = Math.min(batches, Math.floor((G.food[recipe.food.key] || 0) / recipe.food.amount));
    return batches;
  }

  // Zutaten für ein Produkt aus dem Lager nehmen (die zuerst genannten zuerst)
  takeInputs(recipe) {
    let need = recipe.products.amount;
    for (const key of recipe.products.from) {
      const take = Math.min(need, G.products[key] || 0);
      G.products[key] -= take;
      need -= take;
      if (need === 0) break;
    }
    if (recipe.food) G.food[recipe.food.key] -= recipe.food.amount;
  }

  // Ein Tag Verarbeitung. Rückgabe: { kaese: 3, kuchen: 2 }
  processDaily() {
    const made = {};
    for (const { building, recipe } of this.getBuildings()) {
      if (building.paused) continue;
      const count = Math.min(recipe.perDay, this.possibleBatches(recipe));
      for (let i = 0; i < count; i++) this.takeInputs(recipe);
      if (count > 0) {
        G.products[recipe.product] = (G.products[recipe.product] || 0) + count;
        made[recipe.product] = (made[recipe.product] || 0) + count;
      }
    }
    const total = Object.values(made).reduce((a, b) => a + b, 0);
    if (total > 0) {
      G.stats.processed += total;
      const summary = Object.entries(made).map(([k, v]) => `${v}x${PRODUCT_CONFIG[k].emoji}`).join(' ');
      this.scene.showToast(`🏭 Verarbeitet: ${summary}`);
    }
    return made;
  }

  // Rezept als Text: „2 🥛 → 1 🧀 (bis zu 5 am Tag)"
  describeRecipe(buildingKey) {
    const recipe = PROCESSING_CONFIG[buildingKey];
    if (!recipe) return '';
    const emojis = [...new Set(recipe.products.from.map(k => PRODUCT_CONFIG[k].emoji))].join('/');
    let inputs = `${recipe.products.amount} ${emojis}`;
    if (recipe.food) inputs += ` + ${recipe.food.amount} ${FOOD_CONFIG[recipe.food.key].emoji}`;
    const out = PRODUCT_CONFIG[recipe.product];
    return `${inputs} → 1 ${out.emoji} ${out.name} (bis zu ${recipe.perDay} am Tag)`;
  }

  togglePause(building) {
    building.paused = !building.paused;
    this.scene.showToast(building.paused ? '⏸️ Verarbeitung pausiert' : '▶️ Verarbeitung läuft');
    return building.paused;
  }
}
