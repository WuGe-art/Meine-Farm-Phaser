/* ══════════════════════════════════════
   AnimalSystem — Tiere verwalten
   ══════════════════════════════════════ */

import { randInt } from '../utils/helpers.js';
import { ANIMAL_CONFIG, ANIMAL_NAMES, FOOD_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { HUNGER_PER_DAY, RESEARCH_EFFECTS, SELL_PRICE_BY_STAGE } from '../config/levels.js';
import { COAT_RARITY, COAT_UPGRADE_CHANCE, coatsOfRarity, getCoat } from '../config/content.js';
import { BOND_MAX, BOND_PER_PET, BOND_TRUSTING, PET_HAPPY, TRUSTING_PRODUCE_MULT, WOOL_PRODUCTS } from '../config/life.js';
import { ALM_PRODUCE_MULT } from '../config/alm.js';
import { G } from '../utils/SaveManager.js';
import { hasResearch } from './ResearchSystem.js';

export class AnimalSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // ─── Tier erstellen ───
  // coat: Fellfarbe (ohne Angabe: eine gewöhnliche Farbe, wie beim Kauf)
  createAnimal(type, gender, age, coat) {
    const cfg = ANIMAL_CONFIG[type];
    const names = ANIMAL_NAMES[type];
    const pool = gender === 'f' ? names.f : names.m;
    const existingNames = G.animals.filter(a => a.type === type).map(a => a.name);
    let name = pool[randInt(0, pool.length - 1)];
    if (existingNames.includes(name)) {
      const unused = pool.filter(n => !existingNames.includes(n));
      if (unused.length > 0) {
        name = unused[randInt(0, unused.length - 1)];
      } else {
        let suffix = 2;
        const baseName = name;
        while (existingNames.includes(name)) {
          name = `${baseName} ${suffix}`;
          suffix++;
        }
      }
    }

    const animal = {
      id: G.nextAnimalId++,
      type,
      name,
      gender,
      age: age !== undefined ? age : Math.floor(cfg.maxAge * 0.3),
      hunger: 80,
      happy: 75,
      pregnant: false,
      pregDays: 0,
      buildingId: null,
      coat: coat || this.randomCommonCoat(type),
      skill: 0,          // Können im Reiten (nur bei Pferden wichtig)
      ribbons: 0,        // gewonnene Turnier-Schleifen
      ridingPlan: null,  // Reitplatz, auf den das Pferd jeden Tag geht
      bond: 0,           // Vertrauen (0–100), wächst durch Streicheln
      pettedDay: null,   // an diesem Tag zuletzt gestreichelt
      sick: false,       // krank: gibt nichts und arbeitet nicht, bis es behandelt ist
    };
    // Neue Fellfarbe? Dann kommt sie ins Sammelalbum.
    if (this.scene.albumSystem) this.scene.albumSystem.discover(animal);
    return animal;
  }

  // ─── Fellfarben ───
  randomCommonCoat(type) {
    const common = coatsOfRarity(type, 1);
    return common.length ? common[randInt(0, common.length - 1)] : getCoat(type).key;
  }

  // Farbe eines Babys: die von Mutter oder Vater. Mit kleiner Chance wird
  // sie eine Stufe seltener (Genetik-Forschung verdoppelt die Chance).
  inheritCoat(type, motherCoat, fatherCoat) {
    const fromFather = fatherCoat && Math.random() < 0.5;
    const base = getCoat(type, fromFather ? fatherCoat : motherCoat);
    let chance = COAT_UPGRADE_CHANCE[base.rarity] || 0;
    if (hasResearch('genetik')) chance *= RESEARCH_EFFECTS.rareCoatMult;
    if (Math.random() < chance) {
      for (let rarity = base.rarity + 1; rarity <= 4; rarity++) {
        const rarer = coatsOfRarity(type, rarity);
        if (rarer.length) return rarer[randInt(0, rarer.length - 1)];
      }
    }
    return base.key;
  }

  // ─── Lebensdauer & Alters-Stufen ───
  // Die Tierarzt-Forschung hängt zusätzliche Tage an das Erwachsenen-Alter an.
  // Baby- und Jungtier-Zeit bleiben gleich lang.
  getLifespan(type) {
    const base = ANIMAL_CONFIG[type].maxAge;
    const extra = hasResearch('tierarzt') ? Math.round(base * RESEARCH_EFFECTS.lifespanBonus) : 0;
    return base + extra;
  }

  getStageThresholds(type) {
    const base = ANIMAL_CONFIG[type].maxAge;
    const extra = this.getLifespan(type) - base;
    return {
      baby: base * 0.03,
      young: base * 0.08,
      adult: base * 0.80 + extra,
      senior: base * 0.92 + extra,
    };
  }

  getAgeStage(animal) {
    const t = this.getStageThresholds(animal.type);
    if (animal.age < t.baby) return 'baby';
    if (animal.age < t.young) return 'young';
    if (animal.age < t.adult) return 'adult';
    if (animal.age < t.senior) return 'senior';
    return 'old';
  }

  // Tage bis zur nächsten Alters-Stufe (0 = letzte Stufe)
  getDaysToNextStage(animal) {
    const t = this.getStageThresholds(animal.type);
    const stage = this.getAgeStage(animal);
    if (stage === 'old') return 0;
    return Math.max(1, Math.ceil(t[stage]) - animal.age);
  }

  // Tragezeit in Tagen (Brutkasten-Forschung verkürzt sie)
  getBreedDays(type) {
    const base = ANIMAL_CONFIG[type].breedDays;
    if (!hasResearch('brutkasten')) return base;
    return Math.max(1, Math.round(base * RESEARCH_EFFECTS.breedDaysMult));
  }

  // ─── Verkaufspreis: eine Regel für Einzel- und Sammelverkauf ───
  getSellPrice(animal) {
    const cfg = ANIMAL_CONFIG[animal.type];
    const base = cfg.sellBase || cfg.buyCost || 10;
    const share = SELL_PRICE_BY_STAGE[this.getAgeStage(animal)] ?? 1;
    // Seltene Fellfarben sind mehr wert
    const rarity = COAT_RARITY[getCoat(animal.type, animal.coat).rarity].sellMult;
    return Math.max(1, Math.round(base * share * rarity));
  }

  sellAnimal(animal) {
    const price = this.getSellPrice(animal);
    this.removeFromBuilding(animal);
    G.animals = G.animals.filter(a => a.id !== animal.id);
    this.scene.progressionSystem.earn(price);
    return price;
  }

  sellAnimals(list, emptyMsg, label) {
    if (list.length === 0) {
      this.scene.showToast(emptyMsg);
      return 0;
    }
    let total = 0;
    for (const a of list) {
      total += this.getSellPrice(a);
      this.removeFromBuilding(a);
    }
    const ids = new Set(list.map(a => a.id));
    G.animals = G.animals.filter(a => !ids.has(a.id));
    this.scene.progressionSystem.earn(total);
    this.scene.showToast(`💰 ${list.length} ${label} für ${total}€ verkauft!`);
    this.scene.renderAllTiles();
    this.scene.updateHUD();
    return total;
  }

  // ─── Tier kaufen ───
  buyAnimal(type, gender) {
    const cfg = ANIMAL_CONFIG[type];
    if (G.money < cfg.buyCost) {
      this.scene.showToast('💸 Nicht genug Geld!');
      return false;
    }
    if (G.level < cfg.minLevel) {
      this.scene.showToast(`🔒 Level ${cfg.minLevel} benötigt!`);
      return false;
    }

    // Freien Stall finden
    const stalls = this.findAvailableStalls(type);
    if (stalls.length === 0) {
      this.scene.showToast(`⚠️ Kein freier Stall für ${cfg.plural}!`);
      return false;
    }

    G.money -= cfg.buyCost;
    const animal = this.createAnimal(type, gender);
    G.animals.push(animal);

    // In den ersten freien Stall zuweisen (meiste freie Plätze)
    const best = stalls.sort((a, b) => this.getFreeSlots(b) - this.getFreeSlots(a))[0];
    this.assignToBuilding(animal, best);

    const gSym = gender === 'f' ? '♀' : '♂';
    this.scene.showToast(`🛒 ${cfg.emoji} ${animal.name} ${gSym} gekauft!`);
    this.scene.renderAllTiles();
    this.scene.updateHUD();
    return true;
  }

  // ─── Stall-Zuordnung ───
  findAvailableStalls(animalType) {
    const stalls = [];
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.type !== 'building' || !cell.building) continue;
        if (cell.building.constructing) continue;
        const bc = BUILDING_CONFIG[cell.building.key];
        if (!bc || bc.isRiding || !bc.types.includes(animalType)) continue;
        if (cell.building.animals.length < bc.cap) {
          stalls.push(cell.building);
        }
      }
    }
    return stalls;
  }

  // Gibt es überhaupt einen fertigen Stall für diese Tierart (egal ob voll)?
  hasStallFor(animalType) {
    return this.scene.grid.some(row => row.some(cell => {
      const b = cell.building;
      const bc = b && BUILDING_CONFIG[b.key];
      return !!(bc && !b.constructing && !bc.isRiding && bc.types.includes(animalType));
    }));
  }

  getFreeSlots(building) {
    const bc = BUILDING_CONFIG[building.key];
    return bc.cap - building.animals.length;
  }

  assignToBuilding(animal, building) {
    animal.buildingId = building.id;
    building.animals.push(animal.id);
  }

  removeFromBuilding(animal) {
    if (!animal.buildingId) return;
    const building = this.findBuildingById(animal.buildingId);
    if (building) building.animals = building.animals.filter(id => id !== animal.id);
    animal.buildingId = null;
  }

  // ─── Tier in einen anderen Stall umsetzen ───
  // Ställe, in die das Tier umziehen kann: passende Art, Platz frei, nicht sein eigener
  moveTargets(animal) {
    return this.findAvailableStalls(animal.type).filter(b => b.id !== animal.buildingId);
  }

  moveAnimal(animal, building) {
    if (!animal || !building || !this.moveTargets(animal).includes(building)) return false;
    this.removeFromBuilding(animal);
    this.assignToBuilding(animal, building);
    return true;
  }

  // ─── Füttern: eine Regel für alle Wege ───
  // Rückgabe: 'fed' | 'full' | 'nofood'
  feedOne(animal) {
    if (animal.hunger >= 95) return 'full';
    const cfg = ANIMAL_CONFIG[animal.type];
    if (!cfg) return 'full';
    const foodKey = cfg.food;
    if (!G.food[foodKey]) G.food[foodKey] = 0;
    if (G.food[foodKey] < 1) return 'nofood';
    const give = Math.min(G.food[foodKey], cfg.foodAmt || 2);
    G.food[foodKey] -= give;
    animal.hunger = Math.min(100, animal.hunger + give * 12);
    return 'fed';
  }

  feedList(animals) {
    const result = { fed: 0, full: 0, nofood: 0 };
    for (const a of animals) result[this.feedOne(a)]++;
    return result;
  }

  // ─── Alle füttern ───
  feedAll() {
    const r = this.feedList(G.animals);

    if (r.fed > 0) this.scene.showToast(`🌿 ${r.fed} Tiere gefüttert!`);
    else if (r.full > 0 && r.nofood === 0) this.scene.showToast('✅ Alle Tiere sind satt!');
    else if (r.nofood > 0) this.scene.showToast('⚠️ Nicht genug Futter! Kaufe nach.');
    else this.scene.showToast('❌ Keine Tiere zum Füttern.');

    this.scene.renderAllTiles();
    this.scene.updateHUD();
  }

  // ─── Einzelnes Tier füttern ───
  feedAnimal(animalId) {
    const animal = G.animals.find(a => a.id === animalId);
    if (!animal) {
      this.scene.showToast('❌ Tier nicht gefunden!');
      return;
    }

    const result = this.feedOne(animal);
    if (result === 'full') {
      this.scene.showToast(`✅ ${animal.name} ist schon satt!`);
      return;
    }
    if (result === 'nofood') {
      const foodKey = ANIMAL_CONFIG[animal.type].food;
      const foodName = FOOD_CONFIG[foodKey]?.name || foodKey;
      this.scene.showToast(`⚠️ Kein ${foodName} mehr! Kaufe nach.`);
      return;
    }

    this.scene.showToast(`🌿 ${animal.name} gefüttert! (${animal.hunger}%)`);
    this.scene.renderAllTiles();
    this.scene.updateHUD();
  }

  // ─── Streicheln ───
  // Jedes Tier einmal am Tag. Nach genug Streicheln ist es zutraulich.
  canPet(animal) {
    return animal.pettedDay !== G.day;
  }

  isTrusting(animal) {
    return (animal.bond || 0) >= BOND_TRUSTING;
  }

  // Rückgabe: 'petted' | 'trusting' (gerade zutraulich geworden) | null (heute schon dran)
  pet(animal) {
    if (!this.canPet(animal)) return null;
    const before = this.isTrusting(animal);
    animal.pettedDay = G.day;
    animal.bond = Math.min(BOND_MAX, (animal.bond || 0) + BOND_PER_PET);
    animal.happy = Math.min(100, animal.happy + PET_HAPPY);
    G.stats.petted = (G.stats.petted || 0) + 1;
    return !before && this.isTrusting(animal) ? 'trusting' : 'petted';
  }

  // Rückgabe: { petted, trusting: ['Emma', …] }
  petList(animals) {
    const result = { petted: 0, trusting: [] };
    for (const a of animals) {
      const r = this.pet(a);
      if (r) result.petted++;
      if (r === 'trusting') result.trusting.push(a.name);
    }
    return result;
  }

  // ─── Alle züchten ───
  // Freie Stallplätze für eine Tierart, abzüglich der Babys, die schon unterwegs sind
  roomForBabies(type) {
    const free = this.findAvailableStalls(type).reduce((sum, stall) => sum + this.getFreeSlots(stall), 0);
    const expected = G.animals.filter(a => a.type === type && a.pregnant).length;
    return Math.max(0, free - expected);
  }

  // Bildet alle möglichen Paare. Rückgabe: Zahl der Paare
  //   onlyWithRoom: nur so viele Paare, wie Babys noch Platz im Stall haben.
  //   Die Paare, die deshalb warten, stehen danach in this.lastWaitingPairs.
  breedPairs({ onlyWithRoom = false } = {}) {
    let bred = 0;
    this.lastWaitingPairs = 0;
    for (const type of Object.keys(ANIMAL_CONFIG)) {
      const cfg = ANIMAL_CONFIG[type];
      if (!cfg.gender) continue;
      const females = G.animals.filter(a => a.type === type && a.gender === 'f' && !a.pregnant && !a.sick && this.getAgeStage(a) === 'adult' && a.hunger >= 25);
      const males = G.animals.filter(a => a.type === type && a.gender === 'm' && !a.sick && this.getAgeStage(a) === 'adult' && a.hunger >= 25);
      let pairs = Math.min(females.length, males.length);
      if (onlyWithRoom) {
        const room = this.roomForBabies(type);
        this.lastWaitingPairs += Math.max(0, pairs - room);
        pairs = Math.min(pairs, room);
      }
      for (let i = 0; i < pairs; i++) {
        females[i].pregnant = true;
        females[i].pregDays = 0;
        females[i]._mateId = males[i].id;
        bred++;
      }
    }
    return bred;
  }

  breedAll() {
    const bred = this.breedPairs();
    if (bred > 0) this.scene.showToast(`💕 ${bred} ${bred === 1 ? 'Paar züchtet' : 'Paare züchten'}!`);
    else this.scene.showToast('💕 Keine Zucht-Paare verfügbar.');
    return bred;
  }

  // ─── Sammelverkauf ───
  // Tiere mit besonderer Fellfarbe (★ und seltener) bleiben immer da:
  // Die verkauft man nur einzeln und mit Absicht.
  listForSale(stages) {
    return G.animals.filter(a => stages.includes(this.getAgeStage(a)) && getCoat(a.type, a.coat).rarity < 2);
  }

  listYoung() { return this.listForSale(['baby', 'young']); }
  listOld() { return this.listForSale(['senior', 'old']); }

  saleValue(list) {
    return list.reduce((sum, a) => sum + this.getSellPrice(a), 0);
  }

  sellBabies() {
    return this.sellAnimals(this.listYoung(), 'Keine Jungtiere zum Verkaufen.', 'Jungtiere');
  }

  sellOld() {
    return this.sellAnimals(this.listOld(), 'Keine alten Tiere zum Verkaufen.', 'alte Tiere');
  }

  // ─── Produkte verkaufen ───
  // Preis je Stück beim Verkauf von Hand (höher am Markttag und nach einer
  // gelösten Rechenaufgabe)
  productPrice(key) {
    const pc = PRODUCT_CONFIG[key];
    if (!pc) return 0;
    const market = this.scene.eventSystem ? this.scene.eventSystem.priceMult() : 1;
    const math = this.scene.learnSystem ? this.scene.learnSystem.priceMult() : 1;
    return Math.round(pc.sellPrice * market * math);
  }

  // key = ein Produkt, amount = Stückzahl (ohne Angabe: alles davon)
  sellProduct(key, amount) {
    const pc = PRODUCT_CONFIG[key];
    const have = G.products[key] || 0;
    if (!pc || have <= 0) return 0;
    const qty = Math.min(have, amount === undefined ? have : amount);
    G.products[key] = have - qty;
    G.stats.soldByHand = (G.stats.soldByHand || 0) + qty;
    const total = this.productPrice(key) * qty;
    this.scene.progressionSystem.earn(total);
    return total;
  }

  sellAllProducts() {
    let total = 0;
    for (const key of Object.keys(G.products)) {
      const pc = PRODUCT_CONFIG[key];
      const have = G.products[key] || 0;
      if (!pc || have <= 0) continue;
      total += this.productPrice(key) * have;
      G.stats.soldByHand = (G.stats.soldByHand || 0) + have;
      G.products[key] = 0;
    }
    if (total > 0) {
      this.scene.progressionSystem.earn(total);
      this.scene.showToast(`📦 Produkte für ${total}€ verkauft!`);
    } else {
      this.scene.showToast('📦 Keine Produkte.');
    }
    return total;
  }

  // ─── Tages-Verarbeitung ───
  // Rückgabe: was an diesem Tag bei den Tieren passiert ist
  processDailyUpdate() {
    const prog = this.scene.progressionSystem;
    const summary = { produced: {}, births: [], deaths: [], finished: [], penguinIncome: 0, sick: [], healed: [] };

    // 1. Alter
    for (const a of G.animals) {
      a.age++;
    }

    // 2. Hunger sinkt (Auto-Fütterung: langsamer; im einfachen Modus gar nicht)
    const hungerDrop = G.easy ? 0 : hasResearch('auto_fuetterung') ? RESEARCH_EFFECTS.hungerPerDay : HUNGER_PER_DAY;
    for (const a of G.animals) {
      a.hunger = Math.max(0, a.hunger - hungerDrop);
    }

    // 3. Glück
    for (const a of G.animals) {
      if (a.hunger === 0) a.happy = Math.max(0, a.happy - 25);
      else if (a.hunger < 30) a.happy = Math.max(0, a.happy - 10);
      else a.happy = Math.min(100, a.happy + 5);
    }

    // Sturm ohne Vorsorge erschreckt die Tiere; dann Gesundheit
    if (this.scene.careSystem) {
      this.scene.careSystem.processStorm();
      const health = this.scene.careSystem.processHealth();
      summary.sick = health.sick;
      summary.healed = health.healed;
    }

    // 4. Produktion (kranke Tiere geben nichts)
    const produced = summary.produced;
    const weatherMult = this.scene.weatherSystem ? this.scene.weatherSystem.getProductionMultiplier() : 1.0;
    const season = this.scene.weatherSystem ? this.scene.weatherSystem.getSeasonEffect() : {};
    const premium = hasResearch('premium_futter');
    const onAlm = this.scene.almSystem ? this.scene.almSystem.almBuildingIds() : new Set();
    for (const a of G.animals) {
      const stage = this.getAgeStage(a);
      const cfg = ANIMAL_CONFIG[a.type];
      if (a.sick) continue;
      if ((stage === 'adult' || stage === 'senior') && a.hunger >= 30 && cfg.produces) {
        const isMilk = cfg.produces === 'milch' || cfg.produces === 'ziegenmilch';
        // Milch nur von Weibchen
        if (isMilk && a.gender !== 'f') continue;
        if (stage === 'senior' && Math.random() > 0.5) continue;
        const lo = cfg.produceAmt[0];
        const hi = cfg.produceAmt[cfg.produceAmt.length - 1];
        let mult = weatherMult;
        if (premium && isMilk) mult *= RESEARCH_EFFECTS.premiumMilk;
        if (premium && cfg.produces === 'ei') mult *= RESEARCH_EFFECTS.premiumEggs;
        if (season.woolMult && WOOL_PRODUCTS.includes(cfg.produces)) mult *= season.woolMult;   // Schafschur im Frühling
        if (this.isTrusting(a)) mult *= TRUSTING_PRODUCE_MULT;                                    // zutrauliche Tiere geben mehr
        if (onAlm.has(a.buildingId)) mult *= ALM_PRODUCE_MULT;                                    // Bergluft
        // Zufällig auf- oder abrunden, damit +25 % im Schnitt auch +25 % sind
        // (festes Runden macht aus 2,5 immer 3 und verfälscht kleine Mengen)
        const exact = randInt(lo, hi) * mult;
        const qty = Math.max(1, Math.floor(exact) + (Math.random() < exact % 1 ? 1 : 0));
        G.products[cfg.produces] = (G.products[cfg.produces] || 0) + qty;
        produced[cfg.produces] = (produced[cfg.produces] || 0) + qty;
      }
    }
    if (Object.keys(produced).length > 0) {
      const summary = Object.entries(produced).map(([k, v]) => `${v}x${PRODUCT_CONFIG[k]?.emoji || ''}`).join(' ');
      this.scene.showToast(`📦 ${summary}`);
    }

    // 5. Schwangerschaft
    const babies = [];
    for (const a of G.animals) {
      if (a.pregnant) {
        a.pregDays++;
        if (a.pregDays >= this.getBreedDays(a.type)) {
          a.pregnant = false;
          a.pregDays = 0;
          // Genetik-Forschung: Chance auf Zwillinge
          const count = hasResearch('genetik') && Math.random() < RESEARCH_EFFECTS.twinChance ? 2 : 1;
          const father = G.animals.find(m => m.id === a._mateId);
          for (let i = 0; i < count; i++) {
            babies.push({
              type: a.type, motherBuildingId: a.buildingId,
              coat: this.inheritCoat(a.type, a.coat, father ? father.coat : null),
            });
          }
          G.totalBreeds++;
          delete a._mateId;
        }
      }
    }
    for (const { type, motherBuildingId, coat } of babies) {
      const baby = this.createAnimal(type, Math.random() < 0.5 ? 'm' : 'f', 0, coat);
      baby.hunger = 60;
      G.animals.push(baby);
      // Baby IMMER in den Stall der Mutter (auch bei Überbelegung)
      if (motherBuildingId) {
        const motherBuilding = this.findBuildingById(motherBuildingId);
        if (motherBuilding) {
          this.assignToBuilding(baby, motherBuilding);
        }
      }
      const coatInfo = getCoat(type, baby.coat);
      summary.births.push({ name: baby.name, type, coat: baby.coat, rarity: coatInfo.rarity });
      G.stats.babies++;
      if (coatInfo.rarity >= 2) {
        G.stats.specialBorn++;
        this.scene.showToast(`✨ ${baby.name} geboren — ${coatInfo.name} ${COAT_RARITY[coatInfo.rarity].stars}!`);
      } else {
        this.scene.showToast(`🍼 ${baby.name} geboren!`);
      }
    }

    // 6. Baustellen voranschreiten
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.building && cell.building.constructing) {
          cell.building.buildDaysLeft--;
          if (cell.building.buildDaysLeft <= 0) {
            cell.building.constructing = false;
            cell.building.buildDaysLeft = 0;
            const bc = BUILDING_CONFIG[cell.building.key];
            summary.finished.push(bc.name);
            this.scene.showToast(`🏗️ ${bc.name} fertig!`);
            // Tiere umverteilen wenn neuer Stall fertig
            if (bc.cap > 0 && bc.types.length > 0) {
              this.scene.buildingSystem.balanceAllStalls();
            }
          }
        }
      }
    }

    // 7. Am Ende ihres Lebens ziehen die Tiere auf den Gnadenhof
    const dead = G.animals.filter(a => a.age >= this.getLifespan(a.type));
    for (const d of dead) {
      this.removeFromBuilding(d);
      summary.deaths.push({ name: d.name, type: d.type, coat: d.coat });
      if (this.scene.albumSystem) this.scene.albumSystem.retire(d);
      this.scene.showToast(`🌻 ${d.name} zieht auf den Gnadenhof.`);
    }
    if (dead.length > 0) {
      const deadIds = new Set(dead.map(d => d.id));
      G.animals = G.animals.filter(a => !deadIds.has(a.id));
    }

    // 8. Pinguin-Einkommen (Besucher)
    const penguins = G.animals.filter(a => a.type === 'pinguin').length;
    if (penguins > 0) {
      const visitors = this.scene.jobSystem ? this.scene.jobSystem.visitorMult() : 1;
      summary.penguinIncome = Math.round(penguins * 25 * visitors);
      prog.earn(summary.penguinIncome, { float: false });
    }
    return summary;
  }

  findBuildingById(buildingId) {
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c].building && grid[r][c].building.id === buildingId) {
          return grid[r][c].building;
        }
      }
    }
    return null;
  }
}
