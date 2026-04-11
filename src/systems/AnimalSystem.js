/* ══════════════════════════════════════
   AnimalSystem — Tiere verwalten
   ══════════════════════════════════════ */

class AnimalSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // ─── Tier erstellen ───
  createAnimal(type, gender, age) {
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

    return {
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
    };
  }

  // ─── Alters-Stufe ───
  getAgeStage(animal) {
    const ratio = animal.age / ANIMAL_CONFIG[animal.type].maxAge;
    if (ratio < 0.03) return 'baby';
    if (ratio < 0.08) return 'young';
    if (ratio < 0.80) return 'adult';
    if (ratio < 0.92) return 'senior';
    return 'old';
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
        if (!bc || !bc.types.includes(animalType)) continue;
        if (cell.building.animals.length < bc.cap) {
          stalls.push(cell.building);
        }
      }
    }
    return stalls;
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
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c].building && grid[r][c].building.id === animal.buildingId) {
          grid[r][c].building.animals = grid[r][c].building.animals.filter(id => id !== animal.id);
          break;
        }
      }
    }
    animal.buildingId = null;
  }

  // ─── Alle füttern ───
  feedAll() {
    let fed = 0;
    let skippedSatt = 0;
    let skippedNoFood = 0;

    for (const animal of G.animals) {
      if (animal.hunger >= 95) {
        skippedSatt++;
        continue;
      }

      const cfg = ANIMAL_CONFIG[animal.type];
      if (!cfg) continue;

      const foodKey = cfg.food;

      if (G.food[foodKey] === undefined || G.food[foodKey] === null) {
        G.food[foodKey] = 0;
        skippedNoFood++;
        continue;
      }

      if (G.food[foodKey] < 1) {
        skippedNoFood++;
        continue;
      }

      const needed = cfg.foodAmt || 2;
      const give = Math.min(G.food[foodKey], needed);
      G.food[foodKey] -= give;
      animal.hunger = Math.min(100, animal.hunger + give * 12);
      fed++;
    }

    if (fed > 0) this.scene.showToast(`🌿 ${fed} Tiere gefüttert!`);
    else if (skippedSatt > 0) this.scene.showToast('✅ Alle Tiere sind satt!');
    else if (skippedNoFood > 0) this.scene.showToast('⚠️ Nicht genug Futter! Kaufe nach.');
    else this.scene.showToast('❌ Keine Tiere zum Füttern.');

    this.scene.renderAllTiles();
    const uiScene = this.scene.scene.get('UIScene');
    if (uiScene) uiScene.updateAll();
  }

  // ─── Einzelnes Tier füttern ───
  feedAnimal(animalId) {
    const animal = G.animals.find(a => a.id === animalId);
    if (!animal) {
      this.scene.showToast('❌ Tier nicht gefunden!');
      return;
    }

    if (animal.hunger >= 95) {
      this.scene.showToast(`✅ ${animal.name} ist schon satt!`);
      return;
    }

    const cfg = ANIMAL_CONFIG[animal.type];
    if (!cfg) return;

    const foodKey = cfg.food;

    if (G.food[foodKey] === undefined || G.food[foodKey] === null) {
      G.food[foodKey] = 0;
    }

    if (G.food[foodKey] < 1) {
      const foodName = FOOD_CONFIG[foodKey]?.name || foodKey;
      this.scene.showToast(`⚠️ Kein ${foodName} mehr! Kaufe nach.`);
      return;
    }

    const needed = cfg.foodAmt || 2;
    const give = Math.min(G.food[foodKey], needed);
    G.food[foodKey] -= give;
    animal.hunger = Math.min(100, animal.hunger + give * 12);

    this.scene.showToast(`🌿 ${animal.name} gefüttert! (${animal.hunger}%)`);
    this.scene.renderAllTiles();
    const uiScene = this.scene.scene.get('UIScene');
    if (uiScene) uiScene.updateAll();
  }

  // ─── Alle züchten ───
  breedAll() {
    let bred = 0;
    for (const type of Object.keys(ANIMAL_CONFIG)) {
      const cfg = ANIMAL_CONFIG[type];
      if (!cfg.gender) continue;
      const females = G.animals.filter(a => a.type === type && a.gender === 'f' && !a.pregnant && this.getAgeStage(a) === 'adult' && a.hunger >= 25);
      const males = G.animals.filter(a => a.type === type && a.gender === 'm' && this.getAgeStage(a) === 'adult' && a.hunger >= 25);
      const pairs = Math.min(females.length, males.length);
      for (let i = 0; i < pairs; i++) {
        females[i].pregnant = true;
        females[i].pregDays = 0;
        females[i]._mateId = males[i].id;
        bred++;
      }
    }
    if (bred > 0) this.scene.showToast(`💕 ${bred} Paar(e) züchten!`);
    else this.scene.showToast('💕 Keine Zucht-Paare verfügbar.');
  }

  // ─── Babys verkaufen ───
  sellBabies() {
    const babies = G.animals.filter(a => {
      const stage = this.getAgeStage(a);
      return stage === 'baby' || stage === 'young';
    });
    if (babies.length === 0) {
      this.scene.showToast('Keine Jungtiere.');
      return;
    }
    let total = 0;
    for (const b of babies) {
      total += ANIMAL_CONFIG[b.type].sellBase;
      this.removeFromBuilding(b);
    }
    G.animals = G.animals.filter(a => !babies.includes(a));
    G.money += total;
    G.xp += total;
    this.scene.showToast(`💰 ${babies.length} Jungtiere für ${total}€ verkauft!`);
    this.scene.renderAllTiles();
    this.scene.updateHUD();
  }

  // ─── Alte Tiere verkaufen ───
  sellOld() {
    const old = G.animals.filter(a => {
      const stage = this.getAgeStage(a);
      return stage === 'old' || stage === 'senior';
    });
    if (old.length === 0) {
      this.scene.showToast('Keine alten Tiere.');
      return;
    }
    let total = 0;
    for (const a of old) {
      total += ANIMAL_CONFIG[a.type].sellBase;
      this.removeFromBuilding(a);
    }
    G.animals = G.animals.filter(a => !old.includes(a));
    G.money += total;
    G.xp += total;
    this.scene.showToast(`💰 ${old.length} Tiere für ${total}€ verkauft!`);
    this.scene.renderAllTiles();
    this.scene.updateHUD();
  }

  // ─── Alle Produkte verkaufen ───
  sellAllProducts() {
    let total = 0;
    for (const [key, amount] of Object.entries(G.products)) {
      if (amount > 0 && PRODUCT_CONFIG[key]) {
        total += PRODUCT_CONFIG[key].sellPrice * amount;
        G.products[key] = 0;
      }
    }
    if (total > 0) {
      G.money += total;
      G.xp += total;
      this.scene.showToast(`📦 Produkte für ${total}€ verkauft!`);
    } else {
      this.scene.showToast('📦 Keine Produkte.');
    }
  }

  // ─── Tages-Verarbeitung ───
  processDailyUpdate() {
    // 1. Alter
    for (const a of G.animals) {
      a.age++;
    }

    // 2. Hunger sinkt
    for (const a of G.animals) {
      a.hunger = Math.max(0, a.hunger - 15);
    }

    // 3. Glück
    for (const a of G.animals) {
      if (a.hunger === 0) a.happy = Math.max(0, a.happy - 25);
      else if (a.hunger < 30) a.happy = Math.max(0, a.happy - 10);
      else a.happy = Math.min(100, a.happy + 5);
    }

    // 4. Produktion
    const produced = {};
    for (const a of G.animals) {
      const stage = this.getAgeStage(a);
      const cfg = ANIMAL_CONFIG[a.type];
      if ((stage === 'adult' || stage === 'senior') && a.hunger >= 30 && cfg.produces) {
        // Milch nur von Weibchen
        if ((cfg.produces === 'milch' || cfg.produces === 'ziegenmilch') && a.gender !== 'f') continue;
        if (stage === 'senior' && Math.random() > 0.5) continue;
        const lo = cfg.produceAmt[0];
        const hi = cfg.produceAmt[cfg.produceAmt.length - 1];
        let qty = randInt(lo, hi);
        // Wetter-Multiplikator anwenden
        const weatherMult = this.scene.weatherSystem ? this.scene.weatherSystem.getProductionMultiplier() : 1.0;
        qty = Math.max(1, Math.round(qty * weatherMult));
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
        const cfg = ANIMAL_CONFIG[a.type];
        if (a.pregDays >= cfg.breedDays) {
          a.pregnant = false;
          a.pregDays = 0;
          const babyGender = Math.random() < 0.5 ? 'm' : 'f';
          const baby = this.createAnimal(a.type, babyGender, 0);
          baby.hunger = 60;
          babies.push({ baby, motherId: a.id, motherBuildingId: a.buildingId });
          G.totalBreeds++;
          delete a._mateId;
        }
      }
    }
    for (const { baby, motherBuildingId } of babies) {
      G.animals.push(baby);
      // Baby IMMER in den Stall der Mutter (auch bei Überbelegung)
      if (motherBuildingId) {
        const motherBuilding = this.findBuildingById(motherBuildingId);
        if (motherBuilding) {
          this.assignToBuilding(baby, motherBuilding);
        }
      }
      this.scene.showToast(`🍼 ${baby.name} geboren!`);
    }
    if (babies.length > 0) {
      this.scene.renderAllTiles();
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
            this.scene.showToast(`🏗️ ${bc.name} fertig!`);
            // Tiere umverteilen wenn neuer Stall fertig
            if (bc.cap > 0 && bc.types.length > 0) {
              this.scene.buildingSystem.balanceAllStalls();
            }
          }
        }
      }
    }

    // 7. Tod (Alter)
    const dead = G.animals.filter(a => a.age >= ANIMAL_CONFIG[a.type].maxAge);
    for (const d of dead) {
      this.removeFromBuilding(d);
      this.scene.showToast(`💀 ${d.name} ist gestorben.`);
    }
    G.animals = G.animals.filter(a => a.age < ANIMAL_CONFIG[a.type].maxAge);

    // 8. Pinguin-Einkommen
    const penguins = G.animals.filter(a => a.type === 'pinguin');
    if (penguins.length > 0) {
      const income = penguins.length * 25;
      G.money += income;
      G.xp += income;
    }

    // 9. Level-Up Check
    this.checkLevelUp();
  }

  checkLevelUp() {
    const thresholds = [0, 50, 150, 350, 700, 1200, 2000, 3500, 5500, 8000, 12000];
    let newLevel = 1;
    for (let i = 1; i < thresholds.length; i++) {
      if (G.xp >= thresholds[i]) newLevel = i + 1;
    }
    if (newLevel > G.level) {
      G.level = newLevel;
      this.scene.showToast(`⭐ Level ${G.level} erreicht!`);
    }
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
