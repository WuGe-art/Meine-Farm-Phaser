/* ══════════════════════════════════════
   Tests für die Spielregeln und die Spielstände.

   Aufruf: node tests/run.js
   Kein Browser, keine zusätzlichen Pakete nötig.
   ══════════════════════════════════════ */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { loadGame, createScene } = require('./harness');

const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v4_storage.json'), 'utf8'));
const P = 'meineFarm_v3_';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// Neues Spiel mit dem alten Browser-Speicher der Kinder
function gameWithOldStorage() {
  const game = loadGame();
  for (const [key, data] of Object.entries(FIXTURE)) game.storage.setItem(key, JSON.stringify(data));
  return game;
}

// Werte aus dem Spiel-Kontext als einfache Kopie holen
const get = (game, expr) => JSON.parse(game.run(`JSON.stringify(${expr})`));

// Lädt einen gespeicherten Stand so, wie es Menü und FarmScene tun
function loadIntoScene(game, storageId, farmSlot) {
  createScene(game);
  game.run(`
    var __ok = SaveManager.restoreToGameState(SaveManager.load('${storageId}'));
    G._activeSlot = ${farmSlot ? `'${farmSlot}'` : 'null'};
    scene.grid = SaveManager.deserializeGrid(G._savedGrid);
    G._savedGrid = null;
    scene.buildingSystem.repairAnimalHomes();
    scene.orderSystem.generateOrders();
    scene.buildingSystem.syncServiceBuildings();
  `);
  assert.strictEqual(game.run('__ok'), true, 'Laden meldet Erfolg');
}

// Prüft, dass der Spielzustand in sich stimmig ist
function assertConsistent(game, label) {
  const problems = get(game, `(function () {
    const out = [];
    const isNum = v => typeof v === 'number' && isFinite(v);
    for (const k of ['money', 'day', 'xp', 'level', 'nextAnimalId']) if (!isNum(G[k])) out.push('G.' + k + ' ist keine Zahl');
    for (const [k, v] of Object.entries(G.food)) if (!isNum(v) || v < 0) out.push('Futter ' + k + ': ' + v);
    for (const [k, v] of Object.entries(G.products)) if (!isNum(v) || v < 0) out.push('Produkt ' + k + ': ' + v);
    const buildings = {};
    for (const row of scene.grid) for (const cell of row) {
      if (!cell.building) continue;
      if (!BUILDING_CONFIG[cell.building.key]) out.push('unbekanntes Gebäude ' + cell.building.key);
      if (buildings[cell.building.id]) out.push('doppelte Gebäude-ID ' + cell.building.id);
      buildings[cell.building.id] = cell.building;
    }
    const ids = new Set();
    for (const a of G.animals) {
      if (ids.has(a.id)) out.push('doppelte Tier-ID ' + a.id);
      ids.add(a.id);
      if (!ANIMAL_CONFIG[a.type]) out.push('unbekannte Tierart ' + a.type);
      for (const k of ['age', 'hunger', 'happy']) if (!isNum(a[k])) out.push(a.name + '.' + k + ' ist keine Zahl');
      if (a.hunger < 0 || a.hunger > 100) out.push(a.name + ' Hunger ' + a.hunger);
      if (a.buildingId !== null) {
        const b = buildings[a.buildingId];
        if (!b) { out.push(a.name + ' wohnt in einem Gebäude, das es nicht gibt'); continue; }
        const cfg = BUILDING_CONFIG[b.key];
        if (cfg.isRiding || !cfg.types.includes(a.type)) out.push(a.name + ' (' + a.type + ') wohnt im falschen Gebäude: ' + b.key);
        if (!b.animals.includes(a.id)) out.push(a.name + ' fehlt in der Tier-Liste von ' + b.key);
      }
    }
    for (const b of Object.values(buildings)) for (const id of b.animals) {
      if (!G.animals.some(a => a.id === id && a.buildingId === b.id)) out.push(b.key + ' führt ein Tier, das dort nicht wohnt: ' + id);
    }
    return out;
  })()`);
  assert.deepStrictEqual(problems, [], `${label}: Spielzustand ist stimmig`);
}

function playDays(game, days) {
  game.run(`
    for (let d = 0; d < ${days}; d++) {
      scene.animalSystem.feedAll();
      scene.economySystem.buyAllFood();
      if (d % 4 === 0) scene.animalSystem.breedAll();
      scene.daySystem.advanceDay();
    }
  `);
}

/* ─────────── Alte Spielstände ─────────── */

test('Alter Stand (v4) wird auf v5 gebracht, ohne dass etwas verloren geht', () => {
  const game = gameWithOldStorage();
  const before = FIXTURE[P + 'autosave'];
  const after = get(game, `SaveManager.migrate(SaveManager.load('autosave'))`);
  assert.strictEqual(before.version, 4);
  assert.strictEqual(after.version, 5);
  assert.strictEqual(after.farmName, 'Gretas und Cleos Farm');
  assert.strictEqual(after.state.day, 102);
  assert.strictEqual(after.state.money, 76271);
  assert.strictEqual(after.state.xp, 112000);
  assert.strictEqual(after.state.level, 16);
  assert.strictEqual(after.state.animals.length, before.state.animals.length);
  assert.deepStrictEqual(after.state.animals.map(a => a.name), before.state.animals.map(a => a.name));
  assert.deepStrictEqual(after.state.food, before.state.food);
  assert.deepStrictEqual(after.state.products, before.state.products);
  assert.deepStrictEqual(after.state.research, before.state.research);
  assert.strictEqual(after.state.hofladen.level, 3);
  assert.strictEqual(after.state.farmhouse.level, 4);
  assert.strictEqual(after.state.family, undefined, 'abgeschaltetes Familien-System ist entfernt');
  assert.strictEqual(after.grid.length, 8);
  assert.strictEqual(after.grid[0].length, 12);
  const count = g => g.flat().filter(c => c && c.building).length;
  assert.strictEqual(count(after.grid), count(before.grid), 'alle Gebäude sind noch da');
  assert.strictEqual(after.meta.levelTitle, 'Unstoppbar', 'Level 16 hat jetzt einen Titel');
});

test('migrate() verändert den gespeicherten Stand nicht', () => {
  const game = gameWithOldStorage();
  const raw = game.storage.getItem(P + 'autosave');
  game.run(`SaveManager.migrate(SaveManager.load('autosave'))`);
  game.run(`SaveManager.restoreToGameState(SaveManager.load('autosave'))`);
  assert.strictEqual(game.storage.getItem(P + 'autosave'), raw);
});

test('Niemand verliert ein Level: Level 11 nach alter Tabelle bleibt Level 11', () => {
  const game = gameWithOldStorage();
  const after = get(game, `SaveManager.migrate(SaveManager.load('slot_1'))`);
  assert.strictEqual(after.state.xp, 12000);
  assert.strictEqual(after.state.level, 11);
  assert.strictEqual(game.run('levelForXp(12000)'), 8, 'neue Spiele: 12.000 XP sind Level 8');
  assert.strictEqual(game.run('levelForXp(28000)'), 11);
  assert.strictEqual(game.run('levelForXp(110000)'), 16);
  loadIntoScene(game, 'slot_1', 'slot_1');
  assert.strictEqual(game.run('scene.progressionSystem.getLevelInfo().level'), 11, 'Anzeige zeigt das erhaltene Level');
  assert.strictEqual(game.run('scene.progressionSystem.getNextLevel().level'), 12);
});

test('Geladener alter Stand ist stimmig; Pferde wohnen nicht mehr auf dem Reitplatz', () => {
  const game = gameWithOldStorage();
  const before = FIXTURE[P + 'autosave'];
  const ridingIds = before.grid.flat().filter(c => c.building && ['reitplatz', 'springplatz'].includes(c.building.key)).map(c => c.building.id);
  const strandedBefore = before.state.animals.filter(a => ridingIds.includes(a.buildingId)).length;
  assert.ok(strandedBefore > 0, 'Fixture enthält die Altlast (Pferde mit Reitplatz als Stall)');

  loadIntoScene(game, 'autosave', null);
  assertConsistent(game, 'nach dem Laden');
  assert.strictEqual(game.run('G.animals.length'), before.state.animals.length, 'kein Tier geht verloren');
  assert.strictEqual(game.run(`G.animals.filter(a => a.type === 'pferd' && a.buildingId === null).length`), 0, 'alle Pferde haben einen Stall');
});

test('Läden: altes Café-Gebäude zählt als Stufe 1, Hofladen erscheint auf dem Hof', () => {
  const game = gameWithOldStorage();
  loadIntoScene(game, 'autosave', null);
  assert.strictEqual(game.run('G.cafe.level'), 1, 'gekauftes Café → Stufe 1');
  assert.strictEqual(game.run('G.shop.level'), 1, 'gekaufter Bauernladen → Stufe 1');
  assert.strictEqual(game.run('G.hofladen.level'), 3);
  for (const key of ['hofladen', 'cafe', 'bauernladen']) {
    assert.strictEqual(game.run(`scene.buildingSystem.findBuildingCells('${key}').length`), 1, `${key} steht genau einmal auf dem Hof`);
    assert.strictEqual(game.run(`scene.buildingSystem.findBuildingCells('${key}')[0].building.constructing`), false);
  }
  assert.strictEqual(game.run(`scene.economySystem.hasLandRequirement('cafe')`), true, 'Gasthof ist freigeschaltet');
  // Ein zweiter Abgleich ändert nichts mehr
  assert.strictEqual(game.run('scene.buildingSystem.syncServiceBuildings()'), false);
});

test('Alle drei alten Farmen: laden, 30 Tage spielen, speichern, wieder laden', () => {
  for (const [storageId, slot] of [['autosave', null], ['slot_1', 'slot_1'], ['slot_2', 'slot_2'], ['slot_3', 'slot_3']]) {
    const game = gameWithOldStorage();
    loadIntoScene(game, storageId, slot);
    const start = get(game, '({ day: G.day, money: G.money, xp: G.xp, level: G.level })');
    playDays(game, 30);
    assertConsistent(game, `${storageId} nach 30 Tagen`);
    const end = get(game, '({ day: G.day, money: G.money, xp: G.xp, level: G.level })');
    assert.strictEqual(end.day, start.day + 30);
    assert.ok(end.xp >= start.xp, 'XP sinken nie');
    assert.ok(end.level >= start.level, 'Level sinkt nie');

    // Speichern und wieder laden ergibt denselben Zustand
    game.run(`G._activeSlot = 'slot_3'; SaveManager.autoSave(scene.grid);`);
    const saved = get(game, `SaveManager.load('auto_slot_3')`);
    assert.strictEqual(saved.version, 5);
    const again = get(game, `SaveManager.migrate(SaveManager.load('auto_slot_3'))`);
    assert.deepStrictEqual(again.state, saved.state, `${storageId}: eigener Stand übersteht das Laden unverändert`);
    assert.deepStrictEqual(again.grid.flat().map(c => c.building), saved.grid.flat().map(c => c.building));
  }
});

test('Beschädigte Stände stören das Spiel nicht', () => {
  const game = loadGame();
  assert.strictEqual(game.run('SaveManager.migrate(null)'), null);
  assert.strictEqual(game.run('SaveManager.migrate({})'), null);
  assert.strictEqual(game.run('SaveManager.restoreToGameState({ foo: 1 })'), false);
  const out = get(game, `SaveManager.migrate({
    state: {
      money: 'viel', day: -5, xp: null, level: 99,
      food: { heu: -3, quatsch: 5 },
      animals: [
        { id: 1, type: 'huhn', name: 'Berta', gender: 'f', age: 5, hunger: 400, happy: -2 },
        { id: 1, type: 'huhn', name: 'Doppelt' },
        { id: 2, type: 'drache', name: 'Fuchur' },
        null,
        { id: 7, type: 'kuh' },
      ],
      research: { completed: ['tierarzt', 'tierarzt', 'zeitreise'], active: { id: 'zeitreise', daysLeft: 1 } },
      activeOrder: { product: 'gold', amount: 3 },
    },
    grid: [[null, { type: 'building', building: { key: 'raumstation', id: 'x' } }, { type: 'building', building: { key: 'scheune', id: 'a' } }, { type: 'building', building: { key: 'scheune', id: 'a' } }]],
  })`);
  assert.strictEqual(out.state.money, 1000);
  assert.strictEqual(out.state.day, 1);
  assert.strictEqual(out.state.xp, 0);
  assert.strictEqual(out.state.level, 20, 'Level ist auf das höchste Level begrenzt');
  assert.strictEqual(out.state.food.heu, 0);
  assert.strictEqual(out.state.food.quatsch, undefined);
  assert.deepStrictEqual(out.state.animals.map(a => a.name), ['Berta', 'Kuh']);
  assert.strictEqual(out.state.animals[0].hunger, 100);
  assert.strictEqual(out.state.animals[0].happy, 0);
  assert.strictEqual(out.state.nextAnimalId, 8);
  assert.deepStrictEqual(out.state.research, { completed: ['tierarzt'], active: null });
  assert.strictEqual(out.state.activeOrder, null);
  assert.strictEqual(out.grid[0][0].type, 'empty');
  assert.strictEqual(out.grid[0][1].building, null, 'unbekanntes Gebäude ist entfernt');
  assert.strictEqual(out.grid[0][1].type, 'empty');
  assert.notStrictEqual(out.grid[0][2].building.id, out.grid[0][3].building.id, 'doppelte Gebäude-IDs sind getrennt');
});

/* ─────────── Farm-Plätze, Autosave, Dateien ─────────── */

test('Alter Autosave wird der gleichnamigen Farm zugeordnet und bleibt als Sicherung liegen', () => {
  const game = gameWithOldStorage();
  const legacyRaw = game.storage.getItem(P + 'autosave');
  assert.strictEqual(get(game, 'SaveManager.getLegacyAutosave()').farmName, 'Gretas und Cleos Farm');
  assert.strictEqual(game.run('SaveManager.adoptLegacyAutosave()'), 'slot_2');
  assert.strictEqual(game.run('SaveManager.getLegacyAutosave()'), null, 'alte Karte verschwindet aus dem Menü');
  assert.strictEqual(game.storage.getItem(P + 'autosave'), legacyRaw, 'alter Autosave ist unverändert noch da');

  const slots = get(game, 'SaveManager.getFarmSlots()');
  assert.deepStrictEqual(slots.map(s => s.latest.farmName), ['moar gut', 'Gretas und Cleos Farm', 'Meine Farm']);
  assert.strictEqual(slots[1].latest.meta.day, 102, 'Platz 2 zeigt den neueren Stand (Tag 102)');
  assert.strictEqual(slots[1].latest.slotId, 'auto_slot_2');
  assert.strictEqual(slots[1].manual.meta.day, 101, 'der von Hand gespeicherte Tag 101 bleibt wählbar');
  assert.strictEqual(slots[1].latest.meta.levelTitle, 'Unstoppbar', 'kein „Level 16" mehr im Menü');
  // Zweiter Aufruf ändert nichts
  assert.strictEqual(game.run('SaveManager.adoptLegacyAutosave()'), null);
});

test('Alter Autosave ohne passende Farm kommt auf den ersten freien Platz', () => {
  const game = loadGame();
  game.storage.setItem(P + 'autosave', JSON.stringify(FIXTURE[P + 'autosave']));
  game.storage.setItem(P + 'slot_1', JSON.stringify(FIXTURE[P + 'slot_1']));
  assert.strictEqual(game.run('SaveManager.adoptLegacyAutosave()'), 'slot_2');
});

test('Alter Autosave ohne passende Farm und ohne freien Platz bleibt im Menü sichtbar', () => {
  const game = gameWithOldStorage();
  const other = { ...FIXTURE[P + 'slot_2'], farmName: 'Ponyhof' };
  other.meta = { ...other.meta, farmName: 'Ponyhof' };
  game.storage.setItem(P + 'slot_2', JSON.stringify(other));
  assert.strictEqual(game.run('SaveManager.adoptLegacyAutosave()'), null);
  assert.strictEqual(get(game, 'SaveManager.getLegacyAutosave()').farmName, 'Gretas und Cleos Farm');
});

test('Autosave geht in den Platz der aktiven Farm, nicht in einen gemeinsamen', () => {
  const game = gameWithOldStorage();
  const slot1Raw = game.storage.getItem(P + 'slot_1');
  loadIntoScene(game, 'slot_3', 'slot_3');
  playDays(game, 1);
  assert.strictEqual(game.run('SaveManager.autoSave(scene.grid)'), true);
  assert.strictEqual(get(game, `SaveManager.load('auto_slot_3')`).state.day, 17);
  assert.strictEqual(game.storage.getItem(P + 'slot_1'), slot1Raw, 'andere Farm bleibt unberührt');
  assert.strictEqual(get(game, `SaveManager.load('autosave')`).farmName, 'Gretas und Cleos Farm', 'alter Autosave bleibt unberührt');
  const slots = get(game, 'SaveManager.getFarmSlots()');
  assert.strictEqual(slots[2].latest.slotId, 'auto_slot_3');
  assert.strictEqual(slots[2].latest.meta.day, 17);
});

test('Löschen und Überschreiben legen den letzten Stand in den Papierkorb', () => {
  const game = gameWithOldStorage();
  game.run('SaveManager.adoptLegacyAutosave()');
  game.run(`SaveManager.clearFarmSlot('slot_2')`);
  assert.strictEqual(get(game, 'SaveManager.getFarmSlots()')[1].exists, false);
  const trash = JSON.parse(game.storage.getItem(P + 'trash_slot_2'));
  assert.strictEqual(trash.state.day, 102, 'der neuere Stand (Tag 102) liegt im Papierkorb');
});

test('Sichern als Datei und Laden aus Datei', () => {
  const game = gameWithOldStorage();
  game.run('SaveManager.adoptLegacyAutosave()');
  const text = game.run(`SaveManager.exportText('auto_slot_2')`);
  const info = get(game, 'SaveManager.getFarmSlots()')[1].latest;
  assert.strictEqual(game.run(`SaveManager.exportFileName(${JSON.stringify(info)})`), 'MeineFarm_Gretas_und_Cleos_Farm_Tag102.json');

  // In einem frischen Browser (leerer Speicher) wieder einlesen
  const other = loadGame();
  other.run(`var imported = SaveManager.parseImport(${JSON.stringify(text)});`);
  assert.strictEqual(other.run('imported.farmName'), 'Gretas und Cleos Farm');
  assert.strictEqual(other.run('imported.state.day'), 102);
  assert.strictEqual(other.run(`SaveManager.writeImported('slot_1', imported)`), true);
  const slots = get(other, 'SaveManager.getFarmSlots()');
  assert.strictEqual(slots[0].latest.farmName, 'Gretas und Cleos Farm');
  assert.strictEqual(slots[0].latest.meta.animalCount, FIXTURE[P + 'autosave'].state.animals.length);
  loadIntoScene(other, 'auto_slot_1', 'slot_1');
  assertConsistent(other, 'importierter Stand');

  // Auch ein roher alter Spielstand (ohne Export-Hülle) wird angenommen
  other.run(`SaveManager.parseImport(${JSON.stringify(JSON.stringify(FIXTURE[P + 'slot_1']))})`);

  for (const bad of ['', 'kein json', '{"a":1}', '[]', '{"state":{},"grid":"x"}']) {
    assert.throws(() => other.run(`SaveManager.parseImport(${JSON.stringify(bad)})`), /Datei|Spielstand/, `abgelehnt: ${bad}`);
  }
});

/* ─────────── Spielregeln ─────────── */

function freshFarm() {
  const game = loadGame();
  createScene(game);
  game.run(`
    for (let r = 0; r < 8; r++) { scene.grid[r] = []; for (let c = 0; c < 12; c++) scene.grid[r][c] = { type: 'empty', building: null, landType: 'gras', sprites: {}, baseTile: null }; }
    function build(key) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) if (scene.grid[r][c].type === 'empty') {
        scene.buildingSystem.buildMode = { key }; scene.buildingSystem.placeBuilding(r, c);
        scene.grid[r][c].building.constructing = false; scene.grid[r][c].building.buildDaysLeft = 0;
        return scene.grid[r][c].building;
      }
    }
    function addAnimal(type, gender, age) {
      const a = scene.animalSystem.createAnimal(type, gender, age);
      G.animals.push(a);
      const stall = scene.animalSystem.findAvailableStalls(type)[0];
      if (stall) scene.animalSystem.assignToBuilding(a, stall);
      return a;
    }
    G.level = 20; G.money = 100000;
  `);
  return game;
}

test('Forschung „Tierarzt": Tiere leben 20 % länger, Jugend bleibt gleich lang', () => {
  const game = freshFarm();
  assert.strictEqual(game.run(`scene.animalSystem.getLifespan('huhn')`), 80);
  const before = get(game, `scene.animalSystem.getStageThresholds('huhn')`);
  game.run(`G.research.completed.push('tierarzt')`);
  assert.strictEqual(game.run(`scene.animalSystem.getLifespan('huhn')`), 96);
  const after = get(game, `scene.animalSystem.getStageThresholds('huhn')`);
  assert.strictEqual(after.baby, before.baby);
  assert.strictEqual(after.young, before.young);
  assert.strictEqual(after.adult, before.adult + 16);
  // Ein 85 Tage altes Huhn lebt mit Tierarzt weiter, ohne nicht
  game.run(`build('huehnerstall'); addAnimal('huhn', 'f', 84); scene.animalSystem.processDailyUpdate();`);
  assert.strictEqual(game.run('G.animals.length'), 1);
  game.run(`G.research.completed = []; scene.animalSystem.processDailyUpdate();`);
  assert.strictEqual(game.run('G.animals.length'), 0);
});

test('Forschung „Brutkasten": Tragezeit −30 %', () => {
  const game = freshFarm();
  assert.strictEqual(game.run(`scene.animalSystem.getBreedDays('kuh')`), 9);
  game.run(`G.research.completed.push('brutkasten')`);
  assert.strictEqual(game.run(`scene.animalSystem.getBreedDays('kuh')`), 6);
  assert.strictEqual(game.run(`scene.animalSystem.getBreedDays('kaninchen')`), 2);
  game.run(`build('scheune'); var mom = addAnimal('kuh', 'f'); addAnimal('kuh', 'm'); scene.animalSystem.breedAll();`);
  game.run(`for (let d = 0; d < 6; d++) { scene.animalSystem.feedAll(); scene.animalSystem.processDailyUpdate(); }`);
  assert.strictEqual(game.run('G.animals.length'), 3, 'Kalb nach 6 statt 9 Tagen');
});

test('Forschung „Auto-Fütterung": Tiere werden 20 % langsamer hungrig', () => {
  const game = freshFarm();
  game.run(`build('huehnerstall'); var hen = addAnimal('huhn', 'f'); scene.animalSystem.processDailyUpdate();`);
  assert.strictEqual(game.run('hen.hunger'), 65);
  game.run(`G.research.completed.push('auto_fuetterung'); scene.animalSystem.processDailyUpdate();`);
  assert.strictEqual(game.run('hen.hunger'), 53);
});

test('Forschung „Premium-Futter": mehr Milch und Eier', () => {
  const game = freshFarm();
  game.run(`
    build('huehnerstall'); build('scheune');
    for (let i = 0; i < 5; i++) addAnimal('huhn', 'f');
    for (let i = 0; i < 4; i++) addAnimal('kuh', 'f');
    function produceDays(n) {
      G.products = defaultProducts();
      for (let d = 0; d < n; d++) {
        for (const a of G.animals) { a.hunger = 100; a.age = Math.floor(ANIMAL_CONFIG[a.type].maxAge * 0.3); }
        scene.animalSystem.processDailyUpdate();
      }
      return { ei: G.products.ei, milch: G.products.milch };
    }
    var plain = produceDays(300);
    G.research.completed.push('premium_futter');
    var premium = produceDays(300);
  `);
  const plain = get(game, 'plain'), premium = get(game, 'premium');
  const eggRatio = premium.ei / plain.ei, milkRatio = premium.milch / plain.milch;
  assert.ok(eggRatio > 1.12 && eggRatio < 1.30, `Eier-Verhältnis ${eggRatio.toFixed(2)} liegt bei etwa 1,2`);
  assert.ok(milkRatio > 1.15 && milkRatio < 1.40, `Milch-Verhältnis ${milkRatio.toFixed(2)} liegt bei etwa 1,25`);
});

test('Forschung „Genetik": Chance auf Zwillinge', () => {
  const game = freshFarm();
  game.run(`
    build('kaninchenstall');
    function litter() {
      G.animals = []; scene.grid.flat().forEach(c => { if (c.building) c.building.animals = []; });
      const mom = addAnimal('kaninchen', 'f'); addAnimal('kaninchen', 'm');
      mom.pregnant = true; mom.pregDays = 99;
      scene.animalSystem.processDailyUpdate();
      return G.animals.length - 2;
    }
    var without = 0, withG = 0;
    for (let i = 0; i < 400; i++) without += litter();
    G.research.completed.push('genetik');
    for (let i = 0; i < 400; i++) withG += litter();
  `);
  assert.strictEqual(game.run('without'), 400, 'ohne Forschung immer ein Baby');
  const withG = game.run('withG');
  assert.ok(withG > 460 && withG < 540, `mit Forschung etwa 500 Babys bei 400 Würfen (waren ${withG})`);
});

test('Forschung „Marketing": Hofladen verkauft 50 % mehr; teuerste Produkte zuerst', () => {
  const game = freshFarm();
  game.run(`G.hofladen.level = 1; G.products = { ...defaultProducts(), ei: 30, alpakawolle: 4 }; G.money = 0; G.xp = 0;`);
  assert.strictEqual(game.run('scene.economySystem.getHofladenCapacity()'), 10);
  game.run('scene.economySystem.processHofladen()');
  assert.deepStrictEqual(get(game, '({ ei: G.products.ei, wolle: G.products.alpakawolle })'), { ei: 24, wolle: 0 });
  assert.strictEqual(game.run('G.money'), 4 * 20 * 2 + 6 * 6 * 2);
  game.run(`G.research.completed.push('marketing')`);
  assert.strictEqual(game.run('scene.economySystem.getHofladenCapacity()'), 15);
  game.run(`G.hofladen.level = 3`);
  assert.strictEqual(game.run('scene.economySystem.getHofladenCapacity()'), 60);
});

test('Bauernladen verkauft zusätzlich; Ausbau über das Upgrade-Menü', () => {
  const game = freshFarm();
  game.run(`G.level = 9; G.money = 50000;`);
  assert.strictEqual(game.run(`scene.economySystem.startServiceUpgrade('shop')`), false, 'gesperrt unter Level 10');
  game.run(`G.level = 10;`);
  assert.strictEqual(game.run(`scene.economySystem.startServiceUpgrade('shop')`), true);
  assert.strictEqual(game.run('G.money'), 45000);
  assert.strictEqual(game.run('G.shop.building'), true);
  game.run(`for (let d = 0; d < 5; d++) scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('G.shop.level'), 1);
  assert.strictEqual(game.run(`scene.buildingSystem.findBuildingCells('bauernladen').length`), 1, 'Gebäude erscheint auf dem Hof');
  game.run(`G.products = { ...defaultProducts(), milch: 100 }; var m0 = G.money; scene.economySystem.processShop();`);
  assert.strictEqual(game.run('G.products.milch'), 85);
  assert.strictEqual(game.run('G.money - m0'), 15 * 15 * 2);
  // Hofladen: braucht Tierarten
  assert.strictEqual(game.run(`scene.economySystem.startServiceUpgrade('hofladen')`), false, 'Hofladen braucht 2 Tierarten');
});

test('Einnahmen laufen über einen Weg: XP-Bonus vom Farmhaus und Level-Aufstieg', () => {
  const game = freshFarm();
  game.run(`G.level = 1; G.xp = 0; G.money = 0; G.products = { ...defaultProducts(), milch: 10 };`);
  game.run(`scene.animalSystem.sellProduct('milch', 4);`);
  assert.deepStrictEqual(get(game, '({ m: G.money, xp: G.xp, left: G.products.milch })'), { m: 60, xp: 60, left: 6 });
  game.run(`G.farmhouse.level = 4; scene.animalSystem.sellProduct('milch');`);
  assert.deepStrictEqual(get(game, '({ m: G.money, xp: G.xp, left: G.products.milch })'), { m: 150, xp: 60 + 117, left: 0 });
  assert.strictEqual(game.run('G.level'), 2, 'Level-Aufstieg sofort beim Verkauf (ab 150 XP)');
  // Erstattungen und halbe XP
  game.run(`G.xp = 0; scene.progressionSystem.earn(100, { xpShare: 0 }); scene.progressionSystem.earn(100, { xpShare: 0.5, float: false });`);
  assert.strictEqual(game.run('G.xp'), 65);
});

test('Verkaufspreise: eine Regel für Einzel- und Sammelverkauf', () => {
  const game = freshFarm();
  game.run(`
    build('scheune'); build('scheune');
    var baby = addAnimal('kuh', 'f', 0), adult = addAnimal('kuh', 'f', 30), old = addAnimal('kuh', 'm', 68);
  `);
  assert.strictEqual(game.run('scene.animalSystem.getSellPrice(baby)'), 20);
  assert.strictEqual(game.run('scene.animalSystem.getSellPrice(adult)'), 40);
  assert.strictEqual(game.run('scene.animalSystem.getSellPrice(old)'), 12);
  game.run(`G.money = 0;`);
  assert.strictEqual(game.run('scene.animalSystem.sellBabies()'), 20);
  assert.strictEqual(game.run('scene.animalSystem.sellOld()'), 12);
  assert.strictEqual(game.run('scene.animalSystem.sellAnimal(adult)'), 40);
  assert.strictEqual(game.run('G.money'), 72);
  assert.strictEqual(game.run('G.animals.length'), 0);
  assert.strictEqual(game.run('scene.grid.flat().filter(c => c.building).reduce((n, c) => n + c.building.animals.length, 0)'), 0);
});

test('Neues Spiel: 60 Tage ohne Fehler, Level folgt der einen Tabelle', () => {
  const game = freshFarm();
  game.run(`
    G.level = 1; G.xp = 0; G.money = 1000;
    build('huehnerstall'); build('hundehuette');
    addAnimal('huhn', 'f'); addAnimal('huhn', 'm'); addAnimal('huhn', 'f');
  `);
  playDays(game, 60);
  assertConsistent(game, 'neues Spiel nach 60 Tagen');
  assert.strictEqual(game.run('G.level'), game.run('levelForXp(G.xp)'));
  assert.strictEqual(game.run('G.day'), 61);
});

test('Neue Gebäude bekommen immer eine eigene ID', () => {
  const game = freshFarm();
  game.run(`for (let i = 0; i < 20; i++) build('huehnerstall');`);
  const ids = get(game, 'scene.grid.flat().filter(c => c.building).map(c => c.building.id)');
  assert.strictEqual(new Set(ids).size, 20);
});

test('Start-Raster: 15 freie Felder um das Farmhaus, Rest gesperrt', () => {
  const game = loadGame();
  const grid = get(game, 'createStartGrid().map(row => row.map(c => ({ type: c.type, key: c.building && c.building.key, land: c.landType })))');
  assert.strictEqual(grid.length, 8);
  assert.strictEqual(grid[0].length, 12);
  const cells = grid.flat();
  assert.strictEqual(cells.filter(c => c.type !== 'locked').length, 15);
  assert.deepStrictEqual(cells.filter(c => c.key).map(c => c.key).sort(), ['farmhouse', 'huehnerstall', 'hundehuette']);
  assert.ok(cells.filter(c => c.type === 'locked').every(c => c.land === null));
  // Kleineres Raster aus einem alten Stand wird aufgefüllt
  const padded = get(game, `padGrid([[{ type: 'empty', building: null, landType: 'gras' }]]).map(r => r.length)`);
  assert.deepStrictEqual(padded, Array(8).fill(12));
  game.run('G.money = 5; G.day = 99; resetGameState();');
  assert.deepStrictEqual(get(game, '({ money: G.money, day: G.day, level: G.level, animals: G.animals.length })'), { money: 1000, day: 1, level: 1, animals: 0 });
});

test('Gebäude kaufen: Preis, Level-Sperre, belegtes Feld', () => {
  const game = freshFarm();
  game.run(`G.level = 1; G.money = 100;`);
  assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('scheune', 0, 0)`), false, 'Scheune erst ab Level 3');
  assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('huehnerstall', 0, 0)`), true);
  assert.strictEqual(game.run('G.money'), 20);
  assert.strictEqual(game.run(`scene.grid[0][0].building.key`), 'huehnerstall');
  assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('hundehuette', 0, 0)`), false, 'Feld ist belegt');
  assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('huehnerstall', 0, 1)`), false, 'zu wenig Geld');
  assert.strictEqual(game.run('G.money'), 20, 'Fehlkäufe kosten nichts');
  for (const key of ['cafe', 'hofladen', 'bauernladen', 'tierarzt', 'farmhouse']) {
    game.run(`G.level = 20; G.money = 99999;`);
    assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('${key}', 0, 2)`), false, `${key} gibt es nicht im Bau-Menü`);
  }
  assert.strictEqual(game.run(`scene.animalSystem.hasStallFor('huhn')`), true);
  assert.strictEqual(game.run(`scene.animalSystem.hasStallFor('kuh')`), false);
});

test('Land kaufen: Sperren, Preis, XP; Gasthof braucht ein Café', () => {
  const game = freshFarm();
  game.run(`scene.grid[7][11] = emptyCell('locked', null); scene.grid[7][10] = emptyCell('locked', null); G.level = 2; G.money = 260; G.xp = 0;`);
  assert.strictEqual(get(game, `scene.economySystem.getLandBlocker('wald')`).reason, 'level');
  assert.strictEqual(game.run(`scene.economySystem.buyLand(7, 11, 'wald')`), false);
  assert.strictEqual(game.run(`scene.economySystem.buyLand(0, 0, 'feld')`), false, 'nur gesperrte Felder sind kaufbar');
  assert.strictEqual(game.run(`scene.economySystem.buyLand(7, 11, 'feld')`), true);
  assert.deepStrictEqual(get(game, '({ type: scene.grid[7][11].type, land: scene.grid[7][11].landType, money: G.money, xp: G.xp })'),
    { type: 'empty', land: 'feld', money: 10, xp: 250 });
  assert.strictEqual(get(game, `scene.economySystem.getLandBlocker('gras')`).reason, 'money');
  game.run(`G.level = 20; G.money = 5000;`);
  assert.strictEqual(get(game, `scene.economySystem.getLandBlocker('hotel')`).reason, 'requires');
  game.run(`G.cafe.level = 1;`);
  assert.strictEqual(game.run(`scene.economySystem.getLandBlocker('hotel')`), null);
  assert.strictEqual(game.run(`scene.economySystem.buyLand(7, 10, 'hotel')`), true);
});

test('Farmhaus ausbauen', () => {
  const game = freshFarm();
  game.run(`G.money = 500;`);
  assert.strictEqual(game.run('scene.economySystem.startFarmhouseUpgrade()'), false, 'Steinhaus kostet 800 €');
  game.run(`G.money = 1000;`);
  assert.strictEqual(game.run('scene.economySystem.startFarmhouseUpgrade()'), true);
  assert.strictEqual(game.run('G.money'), 200);
  assert.strictEqual(game.run('scene.economySystem.startFarmhouseUpgrade()'), false, 'während des Baus kein zweiter Ausbau');
  game.run(`scene.daySystem.advanceDay(); scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('G.farmhouse.level'), 2);
  assert.strictEqual(game.run('G.farmhouse.building'), false);
});

test('Reitstunden: Pferd schicken, Platz voll, Einnahme am nächsten Morgen', () => {
  const game = freshFarm();
  game.run(`
    build('pferdestall'); build('pferdestall'); var platz = build('reitplatz');
    var pferde = []; for (let i = 0; i < 5; i++) pferde.push(addAnimal('pferd', 'f'));
    var fohlen = addAnimal('pferd', 'm', 0);
    build('scheune'); var kuh = addAnimal('kuh', 'f');
    for (const a of G.animals) a.happy = 90;
  `);
  assert.strictEqual(game.run('scene.ridingSystem.getFreePlaces().length'), 1);
  assert.strictEqual(game.run('scene.ridingSystem.isRidingHorse(fohlen)'), false);
  assert.strictEqual(game.run('scene.ridingSystem.send(fohlen, platz)'), false, 'Fohlen geben keine Reitstunden');
  assert.strictEqual(game.run('scene.ridingSystem.send(kuh, platz)'), false);
  for (let i = 0; i < 4; i++) assert.strictEqual(game.run(`scene.ridingSystem.send(pferde[${i}], platz)`), true);
  assert.strictEqual(game.run('scene.ridingSystem.send(pferde[0], platz)'), false, 'ein Pferd nur einmal am Tag');
  assert.strictEqual(game.run('scene.ridingSystem.send(pferde[4], platz)'), false, 'Platz ist voll (4)');
  assert.strictEqual(game.run('scene.ridingSystem.getFreePlaces().length'), 0);
  assert.strictEqual(game.run('scene.ridingSystem.getRiders(platz.id).length'), 4);

  game.run(`scene.animalSystem.feedAll(); var report = scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('report.income.riding'), 200);
  assert.strictEqual(game.run('scene.ridingSystem.getRiders(platz.id).length'), 0, 'Pferde sind wieder im Stall');
  assert.strictEqual(game.run('scene.ridingSystem.getFreePlaces()[0].freeSlots'), 4);
});

test('Tagesbericht: Einnahmen je Quelle ergeben zusammen die Geld-Änderung', () => {
  const game = gameWithOldStorage();
  loadIntoScene(game, 'autosave', null);
  game.run(`scene.animalSystem.feedAll(); var m0 = G.money; var report = scene.daySystem.advanceDay();`);
  const report = get(game, 'report');
  assert.strictEqual(report.day, 103);
  assert.strictEqual(report.moneyBefore, get(game, 'm0'));
  const sum = Object.values(report.income).reduce((a, b) => a + b, 0);
  assert.strictEqual(report.moneyAfter - report.moneyBefore, sum);
  assert.deepStrictEqual(Object.keys(report.income).sort(), ['cafe', 'hofladen', 'land', 'penguins', 'research', 'riding', 'shop']);
  assert.ok(report.income.hofladen > 0 && report.income.land > 0, 'Hofladen und Land bringen Geld');
  const penguins = game.run(`G.animals.filter(a => a.type === 'pinguin').length`);
  assert.strictEqual(report.income.penguins, penguins * 25);
  assert.ok(Object.keys(report.produced).length > 0, 'Produktion steht im Bericht');
  assert.ok(Array.isArray(report.births) && Array.isArray(report.deaths) && Array.isArray(report.finished));
});

/* ─────────── Ausführen ─────────── */

let failed = 0;
for (const t of tests) {
  try {
    t.fn();
    console.log(`  ✓ ${t.name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ ${t.name}\n      ${String(e.message).split('\n').join('\n      ')}`);
  }
}
console.log(`\n${tests.length - failed} von ${tests.length} Tests bestanden`);
process.exit(failed ? 1 : 0);
