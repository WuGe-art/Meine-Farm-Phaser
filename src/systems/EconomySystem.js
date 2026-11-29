/* ══════════════════════════════════════
   EconomySystem — Geld, Futter, Läden
   ══════════════════════════════════════ */

import { FOOD_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { LAND_CONFIG } from '../config/constants.js';
import { CAFE_LEVELS, FARMHOUSE_LEVELS, HOFLADEN_LEVELS, RESEARCH_BUILDING_INCOME, RESEARCH_EFFECTS, SHOP_LEVELS } from '../config/levels.js';
import { HORSE_SKILL_MAX, PROJECT_CONFIG } from '../config/content.js';
import { BOND_TRUSTING, HARVEST_LANDS, TRUSTING_TRAINING } from '../config/life.js';
import { CAFE_EURO_PER_GUEST, CAFE_MENU, STORAGE_PACK_MULT } from '../config/farmwork.js';
import { G } from '../utils/SaveManager.js';
import { hasResearch } from './ResearchSystem.js';

// Die drei Läden: Stufe steht in G[stateKey], Stufen-Tabelle in levels
export const SERVICE_CONFIG = {
  hofladen: { stateKey: 'hofladen', levels: HOFLADEN_LEVELS, building: 'hofladen',    emoji: '🏪', label: 'Hofladen',    minLevel: 1 },
  cafe:     { stateKey: 'cafe',     levels: CAFE_LEVELS,     building: 'cafe',        emoji: '☕', label: 'Café',        minLevel: 8 },
  shop:     { stateKey: 'shop',     levels: SHOP_LEVELS,     building: 'bauernladen', emoji: '🛍️', label: 'Bauernladen', minLevel: 10 },
};

export class EconomySystem {
  constructor(scene) {
    this.scene = scene;
  }

  // So viel Futter steckt in einer gekauften Packung. Mit einem
  // Futterspeicher kann man größer einkaufen: gleiche Kosten, mehr Futter.
  packSize(type) {
    const fc = FOOD_CONFIG[type];
    const storage = this.scene.careSystem && this.scene.careSystem.hasStorage();
    return Math.round(fc.buyAmount * (storage ? STORAGE_PACK_MULT : 1));
  }

  buyFood(type) {
    const fc = FOOD_CONFIG[type];
    if (!fc) return false;
    const totalCost = fc.buyPrice * fc.buyAmount;
    if (G.money < totalCost) {
      this.scene.showToast('💸 Nicht genug Geld!');
      return false;
    }
    const amount = this.packSize(type);
    G.money -= totalCost;
    G.food[type] = (G.food[type] || 0) + amount;
    this.scene.showToast(`🛒 ${amount}x ${fc.emoji} ${fc.name} für ${totalCost}€`);
    this.scene.updateHUD();
    return true;
  }

  buyAllFood() {
    let totalSpent = 0;
    for (const [type, fc] of Object.entries(FOOD_CONFIG)) {
      const cost = fc.buyPrice * fc.buyAmount;
      if (G.money >= cost) {
        G.money -= cost;
        G.food[type] = (G.food[type] || 0) + this.packSize(type);
        totalSpent += cost;
      }
    }
    if (totalSpent > 0) this.scene.showToast(`🛒 Futter für ${totalSpent}€ gekauft!`);
    else this.scene.showToast('💸 Nicht genug Geld!');
    this.scene.updateHUD();
  }

  // ─── Läden ───

  // Wie viele Produkte ein Laden pro Tag verkauft
  getHofladenCapacity() {
    const hl = HOFLADEN_LEVELS[G.hofladen.level];
    if (!hl) return 0;
    const mult = hasResearch('marketing') ? RESEARCH_EFFECTS.hofladenCapMult : 1;
    return Math.round(hl.capacity * mult);
  }

  getShopCapacity() {
    const sl = SHOP_LEVELS[G.shop?.level || 0];
    return sl ? sl.capacity : 0;
  }

  // Verkauft bis zu `capacity` Produkte zum Aufpreis, die teuersten zuerst.
  // Im Winter (Wintermarkt) bringen Käse, Kuchen und Pullover mehr.
  sellThroughStore(capacity, priceMult) {
    const season = this.scene.weatherSystem ? this.scene.weatherSystem.getSeasonEffect() : {};
    let left = capacity;
    let income = 0;
    let sold = 0;
    // Was im Regal fehlt (G.shelf[k] === false), bleibt im Lager — zum
    // Beispiel für Aufträge oder das Café
    const keys = Object.keys(G.products)
      .filter(k => PRODUCT_CONFIG[k] && G.products[k] > 0 && !(G.shelf && G.shelf[k] === false))
      .sort((a, b) => PRODUCT_CONFIG[b].sellPrice - PRODUCT_CONFIG[a].sellPrice);
    for (const key of keys) {
      if (left <= 0) break;
      const qty = Math.min(G.products[key], left);
      G.products[key] -= qty;
      left -= qty;
      sold += qty;
      const seasonMult = PRODUCT_CONFIG[key].processed ? (season.processedMult || 1) : 1;
      income += Math.round(PRODUCT_CONFIG[key].sellPrice * priceMult * seasonMult * qty);
    }
    return { income, sold };
  }

  processHofladen() {
    const hl = HOFLADEN_LEVELS[G.hofladen.level];
    if (!hl) return 0;
    const { income, sold } = this.sellThroughStore(this.getHofladenCapacity(), hl.priceMult);
    if (income > 0) {
      this.scene.progressionSystem.earn(income, { float: false });
      this.scene.showToast(`🏪 ${hl.name}: ${sold} Produkte → +${income}€`);
    }
    return income;
  }

  processShop() {
    const sl = SHOP_LEVELS[G.shop?.level || 0];
    if (!sl) return 0;
    const { income, sold } = this.sellThroughStore(sl.capacity, sl.priceMult);
    if (income > 0) {
      this.scene.progressionSystem.earn(income, { float: false });
      this.scene.showToast(`🛍️ ${sl.name}: ${sold} Produkte → +${income}€`);
    }
    return income;
  }

  // Zutaten, die eine Speise heute braucht: Menge × Stufe des Cafés
  cafeNeeds(menuKey) {
    const menu = CAFE_MENU[menuKey] || CAFE_MENU.drinks;
    const level = G.cafe.level || 1;
    const needs = {};
    for (const [key, amount] of Object.entries(menu.needs)) needs[key] = amount * level;
    return needs;
  }

  cafeHasIngredients(menuKey) {
    return Object.entries(this.cafeNeeds(menuKey)).every(([key, amount]) => (G.products[key] || 0) >= amount);
  }

  // Einnahme des Cafés an einem normalen Tag mit dieser Speise (für die Anzeige)
  cafeIncomeFor(menuKey) {
    const cafe = CAFE_LEVELS[G.cafe.level];
    return cafe ? Math.round(cafe.income * (CAFE_MENU[menuKey] || CAFE_MENU.drinks).mult) : 0;
  }

  // Das Café bietet die gewählte Speise an, wenn die Zutaten reichen —
  // sonst gibt es an dem Tag nur Getränke.
  processCafe() {
    const cafe = CAFE_LEVELS[G.cafe.level];
    if (!cafe) return 0;
    let menuKey = CAFE_MENU[G.cafeMenu] ? G.cafeMenu : 'drinks';
    if (!this.cafeHasIngredients(menuKey)) {
      this.scene.showToast(`☕ Dem Café fehlen Zutaten für ${CAFE_MENU[menuKey].name}: heute gibt es nur Getränke.`);
      menuKey = 'drinks';
    }
    for (const [key, amount] of Object.entries(this.cafeNeeds(menuKey))) G.products[key] -= amount;

    // Ferienzeit im Sommer und ein schöner Hof bringen mehr Gäste
    const season = this.scene.weatherSystem ? this.scene.weatherSystem.getSeasonEffect() : {};
    const visitors = this.scene.jobSystem ? this.scene.jobSystem.visitorMult() : 1;
    const income = Math.round(cafe.income * CAFE_MENU[menuKey].mult * (season.holidayMult || 1) * visitors);
    this.lastCafe = { menu: menuKey, guests: Math.round(income / CAFE_EURO_PER_GUEST) };
    this.scene.progressionSystem.earn(income, { float: false });
    this.scene.showToast(`☕ ${cafe.name}: +${income}€`);
    return income;
  }

  // Baufortschritt von Farmhaus und Läden (ein Tag)
  processUpgradeConstruction() {
    const jobs = [
      { state: G.farmhouse, levels: FARMHOUSE_LEVELS, emoji: '🏠' },
      { state: G.hofladen,  levels: HOFLADEN_LEVELS,  emoji: '🏪' },
      { state: G.cafe,      levels: CAFE_LEVELS,      emoji: '☕' },
      { state: G.shop,      levels: SHOP_LEVELS,      emoji: '🛍️' },
    ];
    for (const [key, cfg] of Object.entries(PROJECT_CONFIG)) {
      jobs.push({ state: G.projects[key], levels: cfg.levels, emoji: cfg.emoji });
    }
    for (const job of jobs) {
      const st = job.state;
      if (!st || !st.building) continue;
      st.buildDaysLeft--;
      if (st.buildDaysLeft <= 0) {
        st.level = st.targetLevel;
        st.building = false;
        st.buildDaysLeft = 0;
        const cfg = job.levels[st.level];
        this.scene.showToast(`${job.emoji} ${cfg ? cfg.name : 'Ausbau'} fertig!`);
      }
    }
  }

  // Was die nächste Stufe eines Ladens verlangt: [{ ok, text, hint }]
  getServiceRequirements(serviceKey) {
    const svc = SERVICE_CONFIG[serviceKey];
    const st = G[svc.stateKey];
    const next = svc.levels[st.level + 1];
    if (!next) return [];
    const reqs = [{ ok: G.money >= next.cost, text: `${next.cost}€`, hint: `(hast ${Math.round(G.money)}€)` }];
    if (next.reqTypes) {
      const types = this.scene.progressionSystem.getAnimalTypes();
      reqs.push({ ok: types >= next.reqTypes, text: `${next.reqTypes} Tierarten`, hint: `(hast ${types})` });
    }
    return reqs;
  }

  // Ausbau eines Ladens starten. Rückgabe: true bei Erfolg.
  startServiceUpgrade(serviceKey) {
    const svc = SERVICE_CONFIG[serviceKey];
    if (!svc) return false;
    const st = G[svc.stateKey];
    const next = svc.levels[st.level + 1];
    if (!next || st.building) return false;
    if (G.level < svc.minLevel && st.level === 0) {
      this.scene.showToast(`🔒 ${svc.label} gibt es ab Level ${svc.minLevel}`);
      return false;
    }
    const missing = this.getServiceRequirements(serviceKey).find(r => !r.ok);
    if (missing) {
      this.scene.showToast(`⚠️ Es fehlt: ${missing.text} ${missing.hint}`);
      return false;
    }
    this.scene.progressionSystem.spendMoney(next.cost);
    if (next.buildDays > 0) {
      st.building = true;
      st.buildDaysLeft = next.buildDays;
      st.targetLevel = st.level + 1;
      this.scene.showToast(`🏗️ ${next.name} wird gebaut!`);
    } else {
      st.level = st.level + 1;
      this.scene.showToast(`${svc.emoji} ${next.name} fertig!`);
      this.scene.buildingSystem.syncServiceBuildings({ silent: true });
    }
    return true;
  }

  // ─── Tägliche Einnahmen ───

  processResearchIncome() {
    let totalIncome = 0;
    const grid = this.scene.grid;
    if (!grid) return 0;

    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.building && RESEARCH_BUILDING_INCOME[cell.building.key]) {
          totalIncome += RESEARCH_BUILDING_INCOME[cell.building.key];
        }
      }
    }

    if (totalIncome > 0) {
      this.scene.progressionSystem.earn(totalIncome, { xpShare: 0.5, float: false });
      this.scene.showToast(`🔬 Forschungs-Einkommen: +${totalIncome}€`);
    }
    return totalIncome;
  }

  processRidingIncome() {
    let totalIncome = 0;
    let riders = 0;

    const projects = this.scene.projectSystem;
    const season = this.scene.weatherSystem ? this.scene.weatherSystem.getSeasonEffect() : {};
    const bonus = (1 + (projects ? projects.ridingBonus() : 0)) * (season.holidayMult || 1);   // Ferienzeit im Sommer
    const extraTraining = projects ? projects.trainingBonus() : 0;

    for (const animal of G.animals) {
      if (animal._ridingToday && animal._ridingIncome) {
        if (animal.happy >= 50) {
          totalIncome += Math.round(animal._ridingIncome * bonus);
          riders++;
        }
        // Reitstunden trainieren das Pferd nebenbei
        // (zutrauliche Pferde lernen schneller)
        const trust = (animal.bond || 0) >= BOND_TRUSTING ? TRUSTING_TRAINING : 0;
        animal.skill = Math.min(HORSE_SKILL_MAX, (animal.skill || 0) + (animal._ridingTraining || 0) + extraTraining + trust);
        // Reset — das Pferd ist am nächsten Tag wieder im Stall
        animal._ridingToday = false;
        animal._ridingAt = null;
        animal._ridingIncome = 0;
        animal._ridingTraining = 0;
      }
    }

    if (totalIncome > 0) {
      this.scene.progressionSystem.earn(totalIncome, { float: false });
      this.scene.showToast(`🏇 Reitstunden: ${riders} Pferde → +${totalIncome}€!`);
    }
    return totalIncome;
  }

  // Rückgabe: { income, food: { getreide: 20, … }, products: { kraeuter: 8, … } }
  processLandIncome() {
    let totalIncome = 0;
    const foodProduced = {};
    const gathered = {};
    const grid = this.scene.grid;
    // Windmühle: mehr Ertrag auf Feldern und Heuwiesen
    const yieldMult = 1 + (this.scene.projectSystem ? this.scene.projectSystem.fieldBonus() : 0);
    // Erntezeit im Herbst: Felder, Heuwiesen und Obstgärten bringen mehr
    const season = this.scene.weatherSystem ? this.scene.weatherSystem.getSeasonEffect() : {};
    // Regen ohne Vorsorge: Das Heu wird nass, heute gibt es keines
    const wetHay = !!this.scene.careSystem && this.scene.careSystem.hayGetsWet();
    let lostHay = false;

    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const lt = grid[r][c].landType;
        if (!lt || lt === 'gras') continue;
        const cfg = LAND_CONFIG[lt];
        if (!cfg) continue;
        if (lt === 'heuwiese' && wetHay) { lostHay = true; continue; }

        const harvest = HARVEST_LANDS.includes(lt) ? (season.harvestMult || 1) : 1;
        if (cfg.income > 0) totalIncome += cfg.income * harvest;

        // Felder, die Ware geben (Kräuterwiese)
        if (cfg.yields) {
          for (const [product, amount] of Object.entries(cfg.yields)) {
            G.products[product] = (G.products[product] || 0) + amount;
            gathered[product] = (gathered[product] || 0) + amount;
          }
        }

        if (cfg.produces) {
          for (const [food, base] of Object.entries(cfg.produces)) {
            const amount = Math.round(base * yieldMult * harvest);
            G.food[food] = (G.food[food] || 0) + amount;
            foodProduced[food] = (foodProduced[food] || 0) + amount;
          }
        }
      }
    }

    if (totalIncome > 0) {
      this.scene.progressionSystem.earn(totalIncome, { xpShare: 0.5, float: false });
      this.scene.showToast(`🗺️ Landschaft: +${totalIncome}€`);
    }

    if (lostHay) this.scene.showToast('🌧️ Das Heu ist nass geworden: heute keine Heu-Ernte. Fahre es vor dem Regen ein!');
    if (Object.keys(foodProduced).length > 0) {
      const foodStr = Object.entries(foodProduced).map(([k, v]) => `+${v} ${FOOD_CONFIG[k]?.emoji || ''}`).join(' ');
      this.scene.showToast(`🌾 Ernte: ${foodStr}`);
    }
    return { income: totalIncome, food: foodProduced, products: gathered };
  }

  // ─── Farmhaus ausbauen ───
  getNextFarmhouse() {
    if (G.farmhouse.building) return null;
    return FARMHOUSE_LEVELS[G.farmhouse.level + 1] || null;
  }

  startFarmhouseUpgrade() {
    const next = this.getNextFarmhouse();
    if (!next) return false;
    if (G.money < next.cost) {
      this.scene.showToast(`💸 ${next.name} kostet ${next.cost}€`);
      return false;
    }
    this.scene.progressionSystem.spendMoney(next.cost);
    G.farmhouse.building = true;
    G.farmhouse.buildDaysLeft = next.buildDays;
    G.farmhouse.targetLevel = next.level;
    this.scene.showToast(`🏗️ Ausbau zu ${next.name} gestartet!`);
    this.scene.renderAllTiles();
    this.scene.updateHUD();
    return true;
  }

  // ─── Land kaufen ───
  // Warum ein Feld (noch) nicht gekauft werden kann: null = kaufbar,
  // sonst { reason: 'level' | 'requires' | 'money', text }
  getLandBlocker(landKey) {
    const land = LAND_CONFIG[landKey];
    if (!land) return { reason: 'unknown', text: 'Unbekanntes Land' };
    if (G.level < land.minLevel) return { reason: 'level', text: `ab Level ${land.minLevel}` };
    if (!this.hasLandRequirement(land.requires)) {
      return { reason: 'requires', text: `braucht ${BUILDING_CONFIG[land.requires]?.name || land.requires}` };
    }
    if (G.money < land.price) return { reason: 'money', text: `kostet ${land.price}€ (hast ${Math.round(G.money)}€)` };
    return null;
  }

  buyLand(row, col, landKey) {
    const cell = this.scene.grid[row]?.[col];
    if (!cell || cell.type !== 'locked') return false;
    // Felder der Alm gibt es nur auf der Alm, Felder der Farm nur auf der Farm
    const region = this.scene.almSystem ? this.scene.almSystem.regionOf(col) : 'farm';
    if (LAND_CONFIG[landKey] && (LAND_CONFIG[landKey].region || 'farm') !== region) {
      this.scene.showToast(`⚠️ ${LAND_CONFIG[landKey].name} gibt es nur ${region === 'alm' ? 'auf der Farm' : 'auf der Alm'}.`);
      return false;
    }
    const blocker = this.getLandBlocker(landKey);
    if (blocker) {
      this.scene.showToast(`⚠️ ${LAND_CONFIG[landKey]?.name || 'Land'}: ${blocker.text}`);
      return false;
    }
    const land = LAND_CONFIG[landKey];
    G.money -= land.price;
    this.scene.progressionSystem.earnXP(land.price);
    cell.type = 'empty';
    cell.landType = landKey;
    this.scene.renderTile(row, col);
    this.scene.showToast(`🗺️ ${land.name} gekauft!`);
    this.scene.updateHUD();
    return true;
  }

  // Voraussetzung für Land (z. B. Gasthof braucht ein Café)
  hasLandRequirement(requires) {
    if (!requires) return true;
    const svc = Object.values(SERVICE_CONFIG).find(s => s.building === requires);
    if (svc) return (G[svc.stateKey]?.level || 0) >= 1;
    return this.scene.buildingSystem.findBuildingCells(requires).length > 0;
  }
}
