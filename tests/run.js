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

test('Alter Stand (v4) wird auf das aktuelle Format gebracht, ohne dass etwas verloren geht', () => {
  const game = gameWithOldStorage();
  const before = FIXTURE[P + 'autosave'];
  const after = get(game, `SaveManager.migrate(SaveManager.load('autosave'))`);
  assert.strictEqual(before.version, 4);
  assert.strictEqual(after.version, 11);
  assert.strictEqual(after.farmName, 'Gretas und Cleos Farm');
  assert.strictEqual(after.state.day, 102);
  assert.strictEqual(after.state.money, 76271);
  assert.strictEqual(after.state.xp, 112000);
  assert.strictEqual(after.state.level, 16);
  assert.strictEqual(after.state.animals.length, before.state.animals.length);
  assert.deepStrictEqual(after.state.animals.map(a => a.name), before.state.animals.map(a => a.name));
  assert.deepStrictEqual(after.state.food, before.state.food);
  for (const [key, amount] of Object.entries(before.state.products)) assert.strictEqual(after.state.products[key], amount);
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

test('Sehr alter Stand: Farmhaus aus vier Feldern wird ein Haus und drei freie Felder', () => {
  const game = loadGame();
  const grid = get(game, `(() => {
    const cell = (type, extra) => Object.assign({ type, landType: type === 'locked' ? null : 'gras', building: null }, extra);
    const old = [
      [cell('locked'), cell('empty'), cell('empty'), cell('locked')],
      [cell('empty'), cell('farmhouse', { farmhouseSection: 'tl' }), cell('farmhouse', { farmhouseSection: 'tr' }), cell('empty')],
      [cell('empty'), cell('farmhouse', { farmhouseSection: 'bl' }), cell('farmhouse', { farmhouseSection: 'br' }), cell('building', { building: { key: 'huehnerstall', id: 'bldg_1', animals: [] } })],
    ];
    return SaveManager.migrateGrid(old);
  })()`);
  const cells = grid.flat();
  const houses = cells.filter(c => c.building && c.building.key === 'farmhouse');
  assert.strictEqual(houses.length, 1, 'genau ein Farmhaus');
  assert.strictEqual(grid[1][1].type, 'building', 'das Haus steht auf dem ersten der vier Felder');
  assert.strictEqual(grid[1][1].building.id, 'farmhouse_1');
  for (const c of [grid[1][2], grid[2][1], grid[2][2]]) assert.deepStrictEqual([c.type, c.landType, c.building], ['empty', 'gras', null], 'die anderen drei Felder sind frei');
  assert.ok(!cells.some(c => c.type === 'farmhouse' || 'farmhouseSection' in c), 'nichts vom alten Aufbau bleibt');
  assert.strictEqual(grid[2][3].building.key, 'huehnerstall', 'andere Gebäude bleiben');
  // Ein heutiger Stand bleibt, wie er ist
  const again = get(game, `SaveManager.migrateGrid(${JSON.stringify(grid)})`);
  assert.deepStrictEqual(again, grid);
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
    assert.strictEqual(saved.version, 11);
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
  assert.deepStrictEqual(out.state.activeOrders, []);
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
  assert.strictEqual(grid[0].length, 18, '12 Spalten Farm, 6 Spalten Alm');
  assert.ok(grid.every(row => row.slice(12).every(c => c.type === 'locked')), 'die Alm ist am Anfang ganz gesperrt');
  const cells = grid.flat();
  assert.strictEqual(cells.filter(c => c.type !== 'locked').length, 15);
  assert.deepStrictEqual(cells.filter(c => c.key).map(c => c.key).sort(), ['farmhouse', 'huehnerstall', 'hundehuette']);
  assert.ok(cells.filter(c => c.type === 'locked').every(c => c.land === null));
  // Kleineres Raster aus einem alten Stand wird aufgefüllt
  const padded = get(game, `padGrid([[{ type: 'empty', building: null, landType: 'gras' }]]).map(r => r.length)`);
  assert.deepStrictEqual(padded, Array(8).fill(18));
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
  assert.deepStrictEqual(Object.keys(report.income).sort(), ['cafe', 'event', 'helperCosts', 'hofladen', 'land', 'orders', 'penguins', 'pets', 'projects', 'research', 'riding', 'shop', 'wages']);
  assert.ok(report.income.hofladen > 0 && report.income.land > 0, 'Hofladen und Land bringen Geld');
  const penguins = game.run(`G.animals.filter(a => a.type === 'pinguin').length`);
  assert.strictEqual(report.income.penguins, penguins * 25);
  assert.ok(Object.keys(report.produced).length > 0, 'Produktion steht im Bericht');
  assert.ok(Array.isArray(report.births) && Array.isArray(report.deaths) && Array.isArray(report.finished));
});

/* ─────────── Neue Inhalte: Verarbeitung, Projekte, Fellfarben, Turnier, Ziele ─────────── */

test('Käserei, Bäckerei, Spinnerei: Zutaten, Tagesgrenze, Pause', () => {
  const game = freshFarm();
  game.run(`
    var kaeserei = build('kaeserei'), baeckerei = build('baeckerei'), spinnerei = build('spinnerei');
    G.products = { ...defaultProducts(), milch: 5, ziegenmilch: 4, ei: 30, wolle: 1, alpakawolle: 5 };
    G.food.getreide = 12;
    var made = scene.processingSystem.processDaily();
  `);
  // Käse: 9 Milch gesamt → 4 Käse (Kuhmilch zuerst); Kuchen: Getreide reicht nur für 2; Pullover: 6 Wolle → 3
  assert.deepStrictEqual(get(game, 'made'), { kaese: 4, kuchen: 2, pullover: 3 });
  assert.deepStrictEqual(get(game, '({ m: G.products.milch, z: G.products.ziegenmilch, k: G.products.kaese })'), { m: 0, z: 1, k: 4 });
  assert.deepStrictEqual(get(game, '({ ei: G.products.ei, getreide: G.food.getreide, kuchen: G.products.kuchen })'), { ei: 24, getreide: 2, kuchen: 2 });
  assert.deepStrictEqual(get(game, '({ w: G.products.wolle, a: G.products.alpakawolle, p: G.products.pullover })'), { w: 0, a: 0, p: 3 });
  assert.strictEqual(game.run('G.stats.processed'), 9);

  // Tagesgrenze: höchstens 5 Käse am Tag
  game.run(`G.products.milch = 100; made = scene.processingSystem.processDaily();`);
  assert.strictEqual(game.run('made.kaese'), 5);
  assert.strictEqual(game.run('G.products.milch'), 90);

  // Pause: die Käserei lässt die Milch liegen
  game.run(`scene.processingSystem.togglePause(kaeserei); made = scene.processingSystem.processDaily();`);
  assert.strictEqual(game.run('made.kaese'), undefined);
  assert.strictEqual(game.run('G.products.milch'), 90);

  // Im Bau wird nichts verarbeitet
  game.run(`scene.processingSystem.togglePause(kaeserei); kaeserei.constructing = true; made = scene.processingSystem.processDaily();`);
  assert.strictEqual(game.run('made.kaese'), undefined);
  assert.strictEqual(game.run(`scene.processingSystem.makes('kaese')`), false);
  assert.strictEqual(game.run(`scene.processingSystem.describeRecipe('baeckerei')`), '3 🥚 + 5 🌾 → 1 🍰 Kuchen (bis zu 6 am Tag)');
});

test('Verarbeitete Ware: im Tagesbericht, im Hofladen zuerst, in Aufträgen', () => {
  const game = freshFarm();
  game.run(`
    build('kaeserei'); build('scheune'); addAnimal('kuh', 'f');
    G.hofladen.level = 1; G.products = { ...defaultProducts(), milch: 10, ei: 50 };
    var report = scene.daySystem.advanceDay();
  `);
  assert.strictEqual(game.run('report.processed.kaese'), 5);
  // Marktstand verkauft 10 Stück zum Doppelten, den teuren Käse (55 €) zuerst
  assert.strictEqual(game.run('G.products.kaese'), 0);
  assert.ok(game.run('report.income.hofladen') >= 5 * 55 * 2);
  // Aufträge dürfen jetzt Käse verlangen, aber keinen Kuchen (keine Bäckerei)
  game.run(`G.availableOrders = []; var seen = new Set(); for (let i = 0; i < 60; i++) { G.availableOrders = []; scene.orderSystem.generateOrders(); G.availableOrders.forEach(o => seen.add(o.product)); }`);
  const seen = get(game, '[...seen]');
  assert.ok(seen.includes('kaese') && seen.includes('milch'));
  assert.ok(!seen.includes('kuchen') && !seen.includes('pullover') && !seen.includes('ei'));
});

test('Bauprojekte: Sperren, Kosten, Bauzeit, Gebäude auf dem Hof', () => {
  const game = freshFarm();
  game.run(`G.level = 7; G.money = 100000;`);
  assert.strictEqual(game.run(`scene.projectSystem.startUpgrade('windmuehle')`), false, 'Windmühle erst ab Level 8');
  game.run(`G.level = 14;`);
  assert.strictEqual(game.run(`scene.projectSystem.startUpgrade('ferienhof')`), false, 'Ferienhof braucht ein Café');
  assert.strictEqual(game.run(`scene.projectSystem.startUpgrade('reithalle')`), false, 'Reithalle braucht einen Reitplatz');
  assert.strictEqual(game.run('G.money'), 100000, 'abgelehnte Projekte kosten nichts');

  assert.strictEqual(game.run(`scene.projectSystem.startUpgrade('windmuehle')`), true);
  assert.strictEqual(game.run('G.money'), 95000);
  assert.strictEqual(game.run(`scene.projectSystem.startUpgrade('windmuehle')`), false, 'während des Baus kein zweiter Ausbau');
  assert.strictEqual(game.run(`scene.buildingSystem.findBuildingCells('windmuehle').length`), 0, 'im Bau steht noch nichts');
  game.run(`for (let d = 0; d < 3; d++) scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('G.projects.windmuehle.level'), 1);
  assert.strictEqual(game.run(`scene.buildingSystem.findBuildingCells('windmuehle').length`), 1);
  assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('windmuehle', 5, 5)`), false, 'Projekte gibt es nicht im Bau-Menü');

  // Alle drei Stufen
  game.run(`for (let lvl = 2; lvl <= 3; lvl++) { scene.projectSystem.startUpgrade('windmuehle'); for (let d = 0; d < 8; d++) scene.daySystem.advanceDay(); }`);
  assert.strictEqual(game.run('G.projects.windmuehle.level'), 3);
  assert.strictEqual(game.run(`scene.projectSystem.next('windmuehle')`), null);
  assert.strictEqual(game.run(`scene.buildingSystem.findBuildingCells('windmuehle').length`), 1, 'bleibt ein Gebäude');
});

test('Bauprojekte: Wirkung auf Einnahmen, Felder und Reitstunden', () => {
  const game = freshFarm();
  game.run(`
    scene.grid[7][0] = emptyCell('empty', 'feld'); scene.grid[7][1] = emptyCell('empty', 'heuwiese');
    build('huehnerstall'); build('scheune'); addAnimal('huhn', 'f'); addAnimal('kuh', 'f');
    G.food = { heu: 0, getreide: 0, schrot: 0 };
    G.weatherForecast = Array(8).fill('sonnig');   // bei Regen würde das Heu nass
    var r0 = scene.daySystem.advanceDay();
  `);
  assert.deepStrictEqual(get(game, 'r0.harvest'), { getreide: 10, heu: 10 });
  assert.strictEqual(game.run('r0.income.projects'), 0);

  game.run(`G.projects.windmuehle.level = 2; G.projects.streichelzoo.level = 1; G.projects.ferienhof.level = 1; var r1 = scene.daySystem.advanceDay();`);
  assert.deepStrictEqual(get(game, 'r1.harvest'), { getreide: 20, heu: 20 }, 'Große Mühle: Felder +100 %');
  assert.strictEqual(game.run('r1.income.projects'), 400 + 2 * 12 + 400, 'Mühle + Zoo (2 Tierarten) + Ferienwohnung');

  // Reithalle: +50 % Einnahmen, +1 Können zusätzlich
  game.run(`
    build('pferdestall'); var platz = build('reitplatz'); var pferd = addAnimal('pferd', 'f'); pferd.happy = 90;
    scene.ridingSystem.send(pferd, platz); scene.animalSystem.feedAll(); var r2 = scene.daySystem.advanceDay();
  `);
  assert.strictEqual(game.run('r2.income.riding'), 50);
  assert.strictEqual(game.run('pferd.skill'), 2);
  game.run(`G.projects.reithalle.level = 1; scene.ridingSystem.send(pferd, platz); scene.animalSystem.feedAll(); var r3 = scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('r3.income.riding'), 75);
  assert.strictEqual(game.run('pferd.skill'), 5);
});

test('Fellfarben: Kauf, Vererbung, Verkaufspreis', () => {
  const game = freshFarm();
  game.run(`build('pferdestall'); build('pferdestall'); build('pferdestall');`);
  // Gekaufte Tiere haben immer eine gewöhnliche Farbe
  const bought = get(game, `Array.from({ length: 60 }, () => getCoat('pferd', scene.animalSystem.createAnimal('pferd', 'f').coat).rarity)`);
  assert.ok(bought.every(r => r === 1));
  assert.deepStrictEqual(get(game, `coatsOfRarity('pferd', 1)`), ['braun', 'fuchs']);

  // Vererbung: 2000 Fohlen von Rappe × Rappe (Stufe 2)
  game.run(`
    function litter(n, mom, dad) { const out = {}; for (let i = 0; i < n; i++) { const c = scene.animalSystem.inheritCoat('pferd', mom, dad); out[c] = (out[c] || 0) + 1; } return out; }
    var same = litter(2000, 'rappe', 'rappe');
    var mixed = litter(2000, 'braun', 'schimmel');
    G.research.completed.push('genetik');
    var genetik = litter(2000, 'rappe', 'rappe');
  `);
  const same = get(game, 'same');
  assert.deepStrictEqual(Object.keys(same).sort(), ['palomino', 'rappe'], 'gleiche Eltern: ihre Farbe oder eine Stufe seltener');
  assert.ok(same.palomino > 70 && same.palomino < 180, `etwa 6 % werden seltener (waren ${same.palomino} von 2000)`);
  const genetik = get(game, 'genetik');
  assert.ok(genetik.palomino > 170 && genetik.palomino < 320, `mit Genetik etwa 12 % (waren ${genetik.palomino})`);
  const mixed = get(game, 'mixed');
  assert.ok(mixed.braun > 700 && mixed.schimmel > 700, 'Farbe von Mutter oder Vater, etwa halb und halb');
  assert.ok(!mixed.regenbogen, 'keine Stufe wird übersprungen');

  // Eine Art ohne Zwischenstufe (Esel: gewöhnlich → selten) springt zur nächsten vorhandenen
  game.run(`var esel = {}; for (let i = 0; i < 3000; i++) { const c = scene.animalSystem.inheritCoat('esel', 'grau', 'grau'); esel[c] = (esel[c] || 0) + 1; }`);
  assert.deepStrictEqual(Object.keys(get(game, 'esel')).sort(), ['grau', 'weiss']);

  // Verkaufspreis: selten = dreifach, legendär = achtfach
  game.run(`var p1 = addAnimal('pferd', 'f'); p1.coat = 'braun'; var p2 = addAnimal('pferd', 'f'); p2.coat = 'palomino'; var p3 = addAnimal('pferd', 'f'); p3.coat = 'regenbogen';`);
  assert.deepStrictEqual(get(game, '[p1, p2, p3].map(a => scene.animalSystem.getSellPrice(a))'), [100, 300, 800]);
});

test('Fellfarben: Geburt im Spiel erbt von den Eltern und zählt in der Statistik', () => {
  const game = freshFarm();
  game.run(`
    build('kaninchenstall'); build('kaninchenstall'); build('kaninchenstall'); build('kaninchenstall');
    var mom = addAnimal('kaninchen', 'f'); mom.coat = 'schwarz'; var dad = addAnimal('kaninchen', 'm'); dad.coat = 'schwarz';
    var kids = [];
    for (let i = 0; i < 12; i++) {
      scene.animalSystem.breedAll();
      for (let d = 0; d < 3; d++) { for (const a of G.animals) a.hunger = 100; scene.animalSystem.processDailyUpdate(); }
    }
    kids = G.animals.filter(a => a.id !== mom.id && a.id !== dad.id);
  `);
  const kids = get(game, 'kids.map(a => a.coat)');
  assert.ok(kids.length >= 6, 'die Eltern bekommen in ihrer Lebenszeit mindestens 6 Würfe');
  assert.ok(kids.every(c => c === 'schwarz' || c === 'rosa'), 'schwarze Eltern: schwarze Kinder (oder selten: Zuckerwatte)');
  assert.strictEqual(game.run('G.stats.babies'), kids.length);
  assert.strictEqual(game.run('G.stats.specialBorn'), kids.length, 'Schwarz ist eine besondere Farbe (★)');
});

test('Pferde fest zuteilen: jeden Tag Reitstunde, Können wächst', () => {
  const game = freshFarm();
  game.run(`
    build('pferdestall'); var platz = build('reitplatz'); var sprung = build('springplatz');
    var a = addAnimal('pferd', 'f'), b = addAnimal('pferd', 'm');
    for (const h of G.animals) h.happy = 90;
    scene.ridingSystem.setPlan(a, platz); scene.ridingSystem.setPlan(b, sprung);
  `);
  assert.strictEqual(game.run('a._ridingToday && b._ridingToday'), true, 'beginnt sofort');
  game.run(`var income = 0; for (let d = 0; d < 10; d++) { scene.animalSystem.feedAll(); scene.economySystem.buyAllFood(); income += scene.daySystem.advanceDay().income.riding; }`);
  // Tage 2 bis 11: fünf Tage Frühling, fünf Tage Sommer (Ferienzeit: +50 %)
  assert.strictEqual(game.run('income'), 5 * (50 + 100) + 5 * (75 + 150));
  assert.strictEqual(game.run('a.skill'), 20, 'Reitplatz: +2 pro Tag');
  assert.strictEqual(game.run('b.skill'), 30, 'Springplatz: +3 pro Tag');
  assert.strictEqual(game.run('scene.daySystem.lastReport.ridersSent'), 2);

  // Zuteilung beenden; Platz abreißen beendet sie auch
  game.run(`scene.ridingSystem.setPlan(a, null); scene.animalSystem.feedAll(); scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('!!a._ridingToday'), false);
  game.run(`scene.grid.flat().forEach(c => { if (c.building === sprung) { c.building = null; c.type = 'empty'; } }); scene.animalSystem.feedAll(); scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('b.ridingPlan'), null);

  // Können hört bei 100 auf
  game.run(`a.skill = 99; scene.ridingSystem.send(a, platz); scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('a.skill'), 100);
});

test('Reitturnier: nur am Turniertag, Gebühr, Platzierung, Schleifen', () => {
  const game = freshFarm();
  game.run(`build('pferdestall'); var star = addAnimal('pferd', 'f'); star.skill = 100; star.happy = 100; var neu = addAnimal('pferd', 'm'); neu.skill = 0; neu.happy = 50; G.money = 5000; G.day = 5;`);
  assert.strictEqual(game.run('scene.tournamentSystem.isTournamentDay()'), false);
  assert.strictEqual(game.run('scene.tournamentSystem.daysUntilNext()'), 1);
  assert.strictEqual(game.run(`scene.tournamentSystem.enter(star, 'dorf')`), null, 'kein Turnier an Tag 5');
  assert.strictEqual(game.run('G.money'), 5000);

  game.run(`G.day = 6; var win = scene.tournamentSystem.enter(star, 'dorf');`);
  assert.strictEqual(game.run('win.place'), 1, 'Können 100 gewinnt das Dorfturnier immer');
  assert.strictEqual(game.run('win.prize'), 300);
  assert.strictEqual(game.run('win.ranking.length'), 6);
  assert.strictEqual(game.run('G.money'), 5000 - 50 + 300);
  assert.deepStrictEqual(get(game, 'G.trophies.dorf'), [1, 0, 0]);
  assert.deepStrictEqual(get(game, '({ t: G.stats.tournaments, w: G.stats.tournamentsWon, r: star.ribbons })'), { t: 1, w: 1, r: 1 });
  assert.strictEqual(game.run(`scene.tournamentSystem.enter(star, 'kreis')`), null, 'jedes Pferd nur einmal am Tag');

  game.run(`var lose = scene.tournamentSystem.enter(neu, 'land');`);
  assert.strictEqual(game.run('lose.place'), 6, 'Können 0 wird in der Landesmeisterschaft Letzter');
  assert.strictEqual(game.run('lose.prize'), 0);
  assert.deepStrictEqual(get(game, 'G.trophies.land'), [0, 0, 0]);
  assert.strictEqual(game.run('neu.skill'), 1, 'Erfahrung: +1 Können');

  // Level-Sperre und Fohlen
  game.run(`G.day = 12; G.level = 7; var fohlen = addAnimal('pferd', 'f', 0);`);
  assert.strictEqual(game.run(`scene.tournamentSystem.enter(star, 'kreis')`), null, 'Kreisturnier ab Level 8');
  assert.ok(/erwachsene Pferde/.test(game.run(`scene.tournamentSystem.getBlocker(fohlen, 'dorf')`)));
});

test('Ziele: Reihenfolge, Abholen, Dauer-Ziele', () => {
  const game = freshFarm();
  game.run(`G.level = 1; G.money = 1000; G.day = 1; build('huehnerstall'); scene.goalSystem.init();`);
  let active = get(game, 'scene.goalSystem.getActive()');
  assert.deepStrictEqual(active.map(g => g.id), ['huhn1', 'huhn3'], 'am Anfang zwei Ziele aus der Reihe');
  assert.strictEqual(active[0].done, false);
  assert.strictEqual(game.run(`scene.goalSystem.claim('huhn1')`), 0, 'unerreichte Ziele kann man nicht abholen');

  game.run(`addAnimal('huhn', 'f');`);
  active = get(game, 'scene.goalSystem.getActive()');
  assert.deepStrictEqual([active[0].current, active[0].target, active[0].done], [1, 1, true]);
  assert.deepStrictEqual([active[1].current, active[1].target, active[1].done], [1, 3, false]);
  assert.strictEqual(game.run(`scene.goalSystem.claim('huhn1')`), 30);
  assert.strictEqual(game.run('G.money'), 1030);
  assert.strictEqual(game.run(`scene.goalSystem.claim('huhn1')`), 0, 'nur einmal');
  active = get(game, 'scene.goalSystem.getActive()');
  assert.deepStrictEqual(active.map(g => g.id), ['huhn3', 'tiere5', 'endless:earn'], 'nächstes Ziel rückt nach; Dauer-Ziel erscheint');

  // Dauer-Ziel: 2.000 € verdienen → danach 5.000 €
  assert.strictEqual(active[2].target, 2000);
  game.run(`scene.progressionSystem.earn(2500);`);
  assert.strictEqual(game.run(`scene.goalSystem.claim('endless:earn')`), 100);
  active = get(game, 'scene.goalSystem.getActive()');
  assert.strictEqual(active.find(g => g.id === 'endless:earn').target, 5000);
});

test('Ziele auf einer alten Farm: Erreichtes gilt als erledigt, ohne Belohnungs-Flut', () => {
  const game = gameWithOldStorage();
  loadIntoScene(game, 'autosave', null);
  assert.strictEqual(game.run('G.goals'), null, 'alte Stände haben keine Ziele');
  const m0 = game.run('G.money');
  assert.strictEqual(game.run('scene.goalSystem.init()'), true);
  assert.strictEqual(game.run('G.money'), m0, 'keine nachträglichen Belohnungen');
  const done = get(game, 'G.goals.done');
  for (const id of ['huhn1', 'huhn3', 'tiere5', 'baby1', 'level3', 'hofladen1', 'arten5', 'pferd1', 'reitplatz']) assert.ok(done.includes(id), `${id} gilt als erledigt`);
  assert.ok(game.run('G.stats.babies') > 0, 'früher gezüchtete Babys zählen mit');
  const active = get(game, 'scene.goalSystem.getActive()');
  assert.ok(active.length >= 2 && active.every(g => !g.done), 'es bleiben offene Ziele, nichts wartet aufs Abholen');
  assert.strictEqual(game.run('scene.goalSystem.init()'), false, 'nur beim ersten Mal');
});

test('Neue Felder überstehen Speichern und Laden; alte Tiere bekommen eine Farbe', () => {
  const game = gameWithOldStorage();
  const old = get(game, `SaveManager.migrate(SaveManager.load('autosave'))`);
  for (const a of old.state.animals) {
    assert.strictEqual(get(game, `getCoat('${a.type}', '${a.coat}')`).rarity, 1, 'alte Tiere: gewöhnliche Farbe');
    assert.strictEqual(a.skill, 0);
  }
  const again = get(game, `SaveManager.migrate(SaveManager.load('autosave'))`);
  assert.deepStrictEqual(again.state.animals.map(a => a.coat), old.state.animals.map(a => a.coat), 'bei jedem Laden dieselbe Farbe');
  assert.ok(new Set(old.state.animals.filter(a => a.type === 'huhn').map(a => a.coat)).size > 1, 'nicht alle Hühner gleich');

  loadIntoScene(game, 'autosave', null);
  game.run(`
    scene.goalSystem.init();
    G.projects.windmuehle.level = 2; G.trophies.kreis = [2, 1, 0]; G.stats.processed = 17;
    var horse = G.animals.find(a => a.type === 'pferd'); horse.coat = 'palomino'; horse.skill = 42; horse.ribbons = 3;
    var kb = scene.buildingSystem.placeAutoBuilding('kaeserei', 'test', { silent: true });
    scene.buildingSystem.findBuildingCells('kaeserei')[0].building.paused = true;
    G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid);
    var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));
  `);
  const back = get(game, 'back');
  assert.strictEqual(back.version, 11);
  assert.strictEqual(back.state.projects.windmuehle.level, 2);
  assert.deepStrictEqual(back.state.trophies.kreis, [2, 1, 0]);
  assert.strictEqual(back.state.stats.processed, 17);
  assert.ok(back.state.goals.done.length > 5);
  const horse = back.state.animals.find(a => a.coat === 'palomino');
  assert.deepStrictEqual([horse.skill, horse.ribbons], [42, 3]);
  assert.strictEqual(back.grid.flat().find(c => c.building && c.building.key === 'kaeserei').building.paused, true);
});

/* ─────────── Bequemer spielen: Aufträge, Album, Gnadenhof, Morgen-Runde, Frühere Tage ─────────── */

test('Aufträge: bis zu drei gleichzeitig; jeder für sich abgeben oder zurückgeben', () => {
  const game = freshFarm();
  game.run(`build('huehnerstall'); addAnimal('huhn', 'f'); scene.orderSystem.generateOrders();`);
  const ids = get(game, 'G.availableOrders.map(o => o.id)');
  assert.strictEqual(new Set(ids).size, 3, 'drei Aufträge mit eigenen Nummern');
  for (const id of ids) assert.strictEqual(game.run(`scene.orderSystem.acceptOrder(${id})`), true);
  assert.strictEqual(game.run('G.activeOrders.length'), 3);

  game.run('scene.orderSystem.generateOrders()');
  assert.strictEqual(game.run('scene.orderSystem.acceptOrder(G.availableOrders[0].id)'), false, 'ein vierter geht nicht');
  assert.strictEqual(game.run('G.availableOrders.length'), 3);

  // Den zweiten abgeben: genau seine Ware geht weg, genau seine Belohnung kommt
  game.run(`var o2 = G.activeOrders[1]; G.products[o2.product] = o2.amount; var m0 = G.money;`);
  assert.strictEqual(game.run('scene.orderSystem.fulfillOrder(o2.id)'), true);
  assert.strictEqual(game.run('G.money - m0'), game.run('o2.bonus'));
  assert.strictEqual(game.run('G.products[o2.product]'), 0);
  assert.strictEqual(game.run('G.completedOrders'), 1);
  assert.strictEqual(game.run('G.activeOrders.includes(o2)'), false);
  assert.strictEqual(game.run('G.activeOrders.length'), 2);

  assert.strictEqual(game.run('scene.orderSystem.fulfillOrder(G.activeOrders[0].id)'), false, 'ohne Ware kein Abgeben');
  game.run('var o1 = G.activeOrders[0];');
  assert.strictEqual(game.run('scene.orderSystem.cancelOrder(o1.id)'), true);
  assert.strictEqual(game.run('G.activeOrders.length'), 1);
  assert.strictEqual(game.run('G.availableOrders.includes(o1)'), true, 'zurückgegeben liegt er wieder zur Auswahl');

  // Alter Stand mit nur einem angenommenen Auftrag
  const out = get(game, `SaveManager.migrate({ state: { activeOrder: { id: 5, product: 'ei', amount: 3, bonus: 30, title: 'x' } }, grid: [] })`);
  assert.deepStrictEqual(out.state.activeOrders.map(o => o.id), [5]);
  const many = get(game, `SaveManager.migrate({ state: { activeOrders: [1, 2, 3, 4, 5].map(id => ({ id, product: 'ei', amount: 3, bonus: 30 })) }, grid: [] })`);
  assert.strictEqual(many.state.activeOrders.length, 3, 'höchstens drei');
});

test('Sammelalbum: neue Farben werden eingetragen; alte Farm kennt ihre Tiere; Abzeichen', () => {
  const game = freshFarm();
  game.run(`build('scheune'); var cow = addAnimal('kuh', 'f');`);
  assert.deepStrictEqual(get(game, 'G.album'), [`kuh:${game.run('cow.coat')}`]);
  assert.ok(get(game, 'scene.toasts').some(t => t.startsWith('📖 Neu im Album')), 'Meldung bei neuer Farbe');

  game.run(`var n = scene.toasts.length; scene.animalSystem.createAnimal('kuh', 'f', 0, cow.coat);`);
  assert.strictEqual(game.run('scene.toasts.length - n'), 0, 'bekannte Farbe: keine Meldung');
  assert.strictEqual(game.run('G.album.length'), 1);

  game.run(`scene.animalSystem.createAnimal('kuh', 'f', 0, 'lila');`);
  assert.strictEqual(game.run(`scene.albumSystem.has('kuh', 'lila')`), true);
  assert.deepStrictEqual(get(game, 'scene.albumSystem.totals()'), { have: 2, total: 56, species: 1, speciesTotal: 13 });
  assert.strictEqual(game.run('scene.albumSystem.bestRarity()'), 4);
  const badges = get(game, 'scene.albumSystem.badges()');
  assert.strictEqual(badges.length, 22);
  assert.strictEqual(badges.find(b => b.id === 'farbe4').done, true);
  assert.deepStrictEqual([badges.find(b => b.id === 'album50').current, badges.find(b => b.id === 'album50').target, badges.find(b => b.id === 'album50').done], [2, 28, false]);
  assert.strictEqual(badges.find(b => b.id === 'level20').done, true);

  // Alte Farm: alle lebenden Tiere stehen im Album; unbekannte Einträge fliegen raus
  const old = gameWithOldStorage();
  loadIntoScene(old, 'autosave', null);
  assert.strictEqual(old.run('G.animals.every(a => scene.albumSystem.has(a.type, a.coat))'), true);
  assert.ok(old.run('G.album.length') >= old.run('new Set(G.animals.map(a => a.type)).size'));
  const cleaned = get(old, `SaveManager.migrate({ state: { album: ['kuh:lila', 'kuh:pink', 'drache:rot', 7] }, grid: [] })`);
  assert.deepStrictEqual(cleaned.state.album, ['kuh:lila']);
});

test('Gnadenhof: alte Tiere ziehen um, statt zu sterben', () => {
  const game = freshFarm();
  game.run(`var stall = build('huehnerstall'); var hen = addAnimal('huhn', 'f', 79); hen.name = 'Berta'; var report = scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('G.animals.length'), 0);
  assert.strictEqual(game.run('stall.animals.length'), 0);
  assert.deepStrictEqual(get(game, 'report.deaths'), [{ name: 'Berta', type: 'huhn', coat: game.run('hen.coat') }]);
  assert.deepStrictEqual(get(game, 'G.retired'), [{ name: 'Berta', type: 'huhn', coat: game.run('hen.coat'), day: 2 }]);
  assert.strictEqual(game.run('G.stats.retired'), 1);
  const toasts = get(game, 'scene.toasts');
  assert.ok(toasts.includes('🌻 Berta zieht auf den Gnadenhof.'));
  assert.ok(!toasts.some(t => t.includes('gestorben') || t.includes('💀')), 'kein „gestorben" mehr');

  // Der Gnadenhof merkt sich die letzten 40; gezählt werden alle
  game.run(`for (let i = 0; i < 45; i++) scene.albumSystem.retire({ name: 'Huhn ' + i, type: 'huhn', coat: 'weiss' });`);
  assert.strictEqual(game.run('G.retired.length'), 40);
  assert.strictEqual(game.run('G.retired[39].name'), 'Huhn 44');
  assert.strictEqual(game.run('G.stats.retired'), 46);
  assert.strictEqual(get(game, 'scene.albumSystem.badges()').find(b => b.id === 'gnadenhof').done, true);

  // Übersteht Speichern und Laden
  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, 'back.state.retired'), get(game, 'G.retired'));
  assert.strictEqual(game.run('back.state.stats.retired'), 46);
});

test('Morgen-Runde: kauft nur fehlendes Futter, füttert alle satt, bildet Paare', () => {
  const game = freshFarm();
  game.run(`
    build('scheune'); build('huehnerstall');
    var cow = addAnimal('kuh', 'f'), bull = addAnimal('kuh', 'm'), hen = addAnimal('huhn', 'f');
    for (const a of G.animals) a.hunger = 40;
    G.food = { heu: 0, getreide: 0, schrot: 0 }; G.money = 1000;
    var need = scene.routineSystem.foodNeeded();
    var expected = Object.entries(need).reduce((sum, [k, n]) => sum + Math.ceil(n / FOOD_CONFIG[k].buyAmount) * FOOD_CONFIG[k].buyAmount * FOOD_CONFIG[k].buyPrice, 0);
    var r = scene.routineSystem.morningRound();
  `);
  const need = get(game, 'need');
  assert.strictEqual(need[game.run('ANIMAL_CONFIG.kuh.food')] >= 2 * game.run('ANIMAL_CONFIG.kuh.foodAmt'), true);
  assert.deepStrictEqual(get(game, 'r'), { spent: game.run('expected'), fed: 3, hungry: 0, pairs: 1, waiting: 0, watered: 0 });
  assert.ok(game.run('expected') > 0);
  assert.strictEqual(game.run('G.money'), 1000 - game.run('expected'));
  assert.ok(game.run('G.animals.every(a => a.hunger >= 95)'), 'alle sind satt');
  assert.ok(game.run('Object.values(G.food).every(v => v >= 0)'));
  assert.strictEqual(game.run('cow.pregnant'), true);
  for (const key of ['heu', 'getreide', 'schrot']) {
    if (!need[key]) assert.strictEqual(game.run(`G.food.${key}`), 0, `${key} wird nicht gebraucht und nicht gekauft`);
  }

  // Satt und versorgt: nichts zu tun, nichts gekauft
  game.run(`for (const a of G.animals) a.hunger = 100; var m1 = G.money; var r2 = scene.routineSystem.morningRound();`);
  assert.deepStrictEqual(get(game, 'r2'), { spent: 0, fed: 0, hungry: 0, pairs: 0, waiting: 0, watered: 0 });
  assert.strictEqual(game.run('G.money - m1'), 0);

  // Kein Geld und kein Futter: Tiere bleiben hungrig, das Geld wird nie negativ
  game.run(`for (const a of G.animals) a.hunger = 40; G.food = { heu: 0, getreide: 0, schrot: 0 }; G.money = 0; var r3 = scene.routineSystem.morningRound();`);
  assert.deepStrictEqual(get(game, 'r3'), { spent: 0, fed: 0, hungry: 3, pairs: 0, waiting: 0, watered: 0 });
  assert.strictEqual(game.run('G.money'), 0);
  assert.ok(get(game, 'scene.toasts').some(t => t.startsWith('⚠️ 3 Tiere bleiben hungrig')));
});

test('Morgen-Runde züchtet nur, solange Babys Platz im Stall haben', () => {
  const game = freshFarm();
  game.run(`
    var stall = build('huehnerstall'); var cap = BUILDING_CONFIG.huehnerstall.cap;
    addAnimal('huhn', 'm'); addAnimal('huhn', 'm');
    while (G.animals.length < cap - 1) addAnimal('huhn', 'f');
    for (const a of G.animals) a.hunger = 100;
    var r = scene.routineSystem.morningRound();
  `);
  assert.strictEqual(game.run('stall.animals.length'), game.run('cap') - 1, 'ein Platz ist frei');
  assert.deepStrictEqual([game.run('r.pairs'), game.run('r.waiting')], [1, 1], 'ein Paar züchtet, eines wartet');
  game.run('var r2 = scene.routineSystem.morningRound();');
  assert.deepStrictEqual([game.run('r2.pairs'), game.run('r2.waiting')], [0, 1], 'der freie Platz ist für das erwartete Baby vergeben');
  assert.ok(get(game, 'scene.toasts').some(t => t.startsWith('🏠 1 Paar wartet')));
  assert.strictEqual(game.run('scene.animalSystem.breedAll()'), 1, '„Züchten" von Hand geht weiterhin');
});

test('Sammelverkauf lässt Tiere mit besonderer Farbe auf der Farm', () => {
  const game = freshFarm();
  game.run(`
    build('scheune');
    var plain = addAnimal('kuh', 'f', 0), special = addAnimal('kuh', 'f', 0), oldSpecial = addAnimal('kuh', 'm', 68);
    special.coat = 'lila'; oldSpecial.coat = 'braun';
  `);
  assert.deepStrictEqual(get(game, 'scene.animalSystem.listYoung().map(a => a.id)'), [game.run('plain.id')]);
  assert.strictEqual(game.run('scene.animalSystem.listOld().length'), 0);
  assert.strictEqual(game.run('scene.animalSystem.saleValue(scene.animalSystem.listYoung())'), game.run('scene.animalSystem.getSellPrice(plain)'));
  game.run('scene.animalSystem.sellBabies(); scene.animalSystem.sellOld();');
  assert.deepStrictEqual(get(game, 'G.animals.map(a => a.id)'), [game.run('special.id'), game.run('oldSpecial.id')]);
});

test('Frühere Tage: der Morgen der letzten fünf Spieltage; zurückgehen und weiterspielen', () => {
  const game = gameWithOldStorage();
  loadIntoScene(game, 'slot_1', 'slot_1');
  const day0 = game.run('G.day');
  assert.deepStrictEqual(get(game, `SaveManager.getHistory('slot_1')`), []);
  game.run(`for (let d = 0; d < 7; d++) { scene.animalSystem.feedAll(); scene.daySystem.advanceDay(); SaveManager.autoSave(scene.grid, { snapshot: true }); }`);
  let hist = get(game, `SaveManager.getHistory('slot_1')`);
  assert.deepStrictEqual(hist.map(h => h.day), [7, 6, 5, 4, 3].map(n => day0 + n), 'fünf Tage, neuester zuerst');
  assert.strictEqual(hist[0].meta.money, Math.round(game.run('G.money')));

  // Speichern ohne Tageswechsel (z. B. zurück ins Menü) lässt die Morgen-Stände in Ruhe
  game.run(`G.money += 500; SaveManager.autoSave(scene.grid);`);
  assert.strictEqual(get(game, `SaveManager.getHistory('slot_1')`)[0].meta.money, hist[0].meta.money);

  // Zurück zum Morgen von vor zwei Tagen; der heutige Stand liegt im Papierkorb
  game.run(`
    SaveManager.keepInTrash('slot_1');
    var okBack = SaveManager.restoreToGameState(SaveManager.loadHistoryDay('slot_1', ${day0 + 5}));
    scene.grid = SaveManager.deserializeGrid(G._savedGrid); G._savedGrid = null; G._activeSlot = 'slot_1';
  `);
  assert.strictEqual(game.run('okBack'), true);
  assert.strictEqual(game.run('G.day'), day0 + 5);
  assert.strictEqual(get(game, `SaveManager.load('trash_slot_1')`).state.day, day0 + 7);
  assertConsistent(game, 'nach dem Zurückgehen');
  assert.strictEqual(game.run(`SaveManager.loadHistoryDay('slot_1', 1)`), null, 'unbekannter Tag');

  // Weiterspielen: die überholten späteren Tage fallen weg
  game.run(`scene.daySystem.advanceDay(); SaveManager.autoSave(scene.grid, { snapshot: true });`);
  hist = get(game, `SaveManager.getHistory('slot_1')`);
  assert.deepStrictEqual(hist.map(h => h.day), [6, 5, 4, 3].map(n => day0 + n));

  // Jede Farm hat ihre eigene Reihe; ohne Farm-Platz gibt es keine
  assert.deepStrictEqual(get(game, `SaveManager.getHistory('slot_2')`), []);
  game.run(`G._activeSlot = null; SaveManager.autoSave(scene.grid, { snapshot: true }); G._activeSlot = 'slot_1';`);
  assert.strictEqual(game.storage.keys().filter(k => k.includes('days_')).length, 1);

  // Ist der Speicher voll, klappt das normale Speichern trotzdem
  const setItem = game.storage.setItem;
  game.storage.setItem = (k, v) => { if (k.includes('days_')) throw new Error('Speicher voll'); setItem(k, v); };
  assert.strictEqual(game.run(`scene.daySystem.advanceDay(); SaveManager.autoSave(scene.grid, { snapshot: true })`), true);
  assert.strictEqual(get(game, `SaveManager.load('auto_slot_1')`).state.day, day0 + 7);
  game.storage.setItem = setItem;

  // Wird die Farm gelöscht, verschwinden auch ihre früheren Tage
  game.run(`SaveManager.deleteSlot('slot_1');`);
  assert.deepStrictEqual(get(game, `SaveManager.getHistory('slot_1')`), []);
});

/* ─────────── Lebendiger Hof: Aufgaben, Streicheln, Jahreszeiten, Ereignisse, Dekoration ─────────── */

// Zufall für einen Abschnitt festlegen (0 = kleinster Wert, 0.99 = größter)
const withRandom = (game, value, code) => {
  game.run(`var __random = Math.random; Math.random = () => ${value};`);
  try { game.run(code); } finally { game.run('Math.random = __random;'); }
};

test('Haustiere mit Aufgabe: Katzen, Kaninchen, Esel, Schweine, Wachhund', () => {
  const game = freshFarm();
  game.run(`
    build('katzenhuette'); build('katzenhuette'); build('kaninchenstall'); build('kaninchenstall');
    build('eselstall'); build('eselstall'); build('schweinestall'); build('hundehuette');
    for (let i = 0; i < 6; i++) addAnimal('katze', 'f');
    for (let i = 0; i < 12; i++) addAnimal('kaninchen', 'f');
    for (let i = 0; i < 4; i++) addAnimal('esel', 'f');
    var pig = addAnimal('schwein', 'f');
    G.food.getreide = 0; G.weather = 'sonnig';
  `);
  // Höchstens 5 Katzen und 10 Kaninchen zählen
  withRandom(game, 0.99, 'var m0 = G.money; var r = scene.jobSystem.processDaily(); var dm = G.money - m0;');
  assert.deepStrictEqual(get(game, 'r'), { income: 50, grain: 15, truffles: [] });
  assert.strictEqual(game.run('dm'), 50);
  assert.strictEqual(game.run('G.food.getreide'), 15);

  // Hungrige und junge Tiere arbeiten nicht
  game.run(`for (const a of G.animals) if (a.type === 'katze') a.hunger = 10; var bunny = addAnimal('kaninchen', 'f', 0);`);
  withRandom(game, 0.99, 'r = scene.jobSystem.processDaily();');
  assert.strictEqual(game.run('r.grain'), 0);
  assert.strictEqual(game.run(`scene.jobSystem.workers('kaninchen').includes(bunny)`), false);

  // Esel: +10 % je Esel auf Aufträge, höchstens 3 Esel
  assert.strictEqual(game.run('scene.jobSystem.orderBonus()').toFixed(2), '0.30');
  game.run(`build('huehnerstall'); addAnimal('huhn', 'f'); G.activeOrders = [{ id: 1, product: 'ei', amount: 2, bonus: 100, title: 'x' }]; G.products.ei = 2; m0 = G.money;`);
  assert.strictEqual(game.run('scene.orderSystem.rewardFor(G.activeOrders[0])'), 130);
  assert.strictEqual(game.run('scene.orderSystem.fulfillOrder(1)'), true);
  assert.strictEqual(game.run('G.money - m0'), 130);

  // Schweine: Trüffel mit 10 % Chance, im Herbst doppelt so oft
  withRandom(game, 0.05, 'r = scene.jobSystem.processDaily();');
  assert.deepStrictEqual(get(game, 'r.truffles'), [game.run('pig.name')]);
  assert.deepStrictEqual([game.run('G.products.trueffel'), game.run('G.stats.truffles')], [1, 1]);
  withRandom(game, 0.15, 'r = scene.jobSystem.processDaily();');
  assert.strictEqual(game.run('r.truffles.length'), 0, 'im Frühling reicht 0,15 nicht');
  withRandom(game, 0.15, 'G.day = 14; r = scene.jobSystem.processDaily(); G.day = 1;');
  assert.strictEqual(game.run('r.truffles.length'), 1, 'im Herbst schon');
  assert.strictEqual(game.run(`scene.orderSystem.possibleProducts().includes('trueffel')`), false, 'Trüffel werden nicht bestellt');
  assert.strictEqual(game.run('PRODUCT_CONFIG.trueffel.sellPrice'), 80);

  // Wachhund: nur ein erwachsener Hund
  assert.strictEqual(game.run('scene.jobSystem.guardDog()'), null);
  game.run(`var puppy = addAnimal('hund', 'm', 0);`);
  assert.strictEqual(game.run('scene.jobSystem.guardDog()'), null, 'ein Welpe wacht noch nicht');
  game.run(`var dog = addAnimal('hund', 'f');`);
  assert.strictEqual(game.run('scene.jobSystem.guardDog() === dog'), true);
});

test('Streicheln: einmal am Tag, nach 10-mal zutraulich, zutrauliche Tiere geben mehr', () => {
  const game = freshFarm();
  game.run(`build('scheune'); var a = addAnimal('kuh', 'f'), b = addAnimal('kuh', 'f'); a.happy = 50; G.weather = 'sonnig';`);
  assert.strictEqual(game.run('scene.animalSystem.pet(a)'), 'petted');
  assert.deepStrictEqual(get(game, '[a.bond, a.happy, a.pettedDay, G.stats.petted]'), [5, 60, 1, 1]);
  assert.strictEqual(game.run('scene.animalSystem.pet(a)'), null, 'nur einmal am Tag');
  assert.strictEqual(game.run('scene.animalSystem.canPet(b)'), true);

  game.run(`var results = []; for (let d = 2; d <= 10; d++) { G.day = d; results.push(scene.animalSystem.pet(a)); }`);
  assert.deepStrictEqual(get(game, 'results'), ['petted', 'petted', 'petted', 'petted', 'petted', 'petted', 'petted', 'petted', 'trusting']);
  assert.strictEqual(game.run('scene.animalSystem.isTrusting(a) && !scene.animalSystem.isTrusting(b)'), true);
  game.run(`for (let d = 11; d <= 40; d++) { G.day = d; scene.animalSystem.pet(a); }`);
  assert.strictEqual(game.run('a.bond'), 100, 'mehr als 100 geht nicht');

  // Mit festem Zufall gibt eine Kuh 2 Milch, eine zutrauliche 2 × 1,2 = 2,4 → 3
  game.run(`G.day = 1; G.products.milch = 0;`);
  withRandom(game, 0, 'scene.animalSystem.processDailyUpdate();');
  assert.strictEqual(game.run('G.products.milch'), 5);

  // Der Knopf für den ganzen Stall
  game.run(`G.day = 50; var c = addAnimal('kuh', 'm'); c.bond = 45; var res = scene.animalSystem.petList([a, b, c]);`);
  assert.deepStrictEqual(get(game, 'res'), { petted: 3, trusting: [game.run('c.name')] });
  assert.deepStrictEqual(get(game, 'scene.animalSystem.petList([a, b, c])'), { petted: 0, trusting: [] });

  // Zutrauliche Pferde lernen schneller: Reitplatz +2, dazu +1
  game.run(`build('pferdestall'); var platz = build('reitplatz'); var h1 = addAnimal('pferd', 'f'), h2 = addAnimal('pferd', 'f'); h1.bond = 50; h1.happy = h2.happy = 90;
    scene.ridingSystem.send(h1, platz); scene.ridingSystem.send(h2, platz); scene.economySystem.processRidingIncome();`);
  assert.deepStrictEqual(get(game, '[h1.skill, h2.skill]'), [3, 2]);

  // Übersteht Speichern und Laden; alte Tiere fangen bei 0 an
  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, 'back.state.animals.find(x => x.id === a.id).bond'), 100);
  const old = gameWithOldStorage();
  assert.ok(get(old, `SaveManager.migrate(SaveManager.load('autosave')).state.animals`).every(x => x.bond === 0 && x.pettedDay === null));
});

test('Jahreszeiten: Schafschur, Ferienzeit, Erntezeit, Wintermarkt', () => {
  const game = freshFarm();
  const dayIn = { fruehling: 2, sommer: 8, herbst: 14, winter: 20 };
  for (const [season, day] of Object.entries(dayIn)) {
    assert.strictEqual(game.run(`G.day = ${day}; scene.weatherSystem.getSeason()`), season);
  }
  assert.ok(game.run(`G.day = 2; scene.weatherSystem.describeSeason()`).includes('Schafschur'));

  // Frühling: doppelte Wolle (ein Schaf gibt sonst 1)
  game.run(`build('schafstall'); addAnimal('schaf', 'f'); G.weather = 'sonnig';`);
  for (const [day, wool] of [[dayIn.fruehling, 2], [dayIn.sommer, 1]]) {
    withRandom(game, 0, `G.day = ${day}; G.products.wolle = 0; G.animals[0].age = 20; G.animals[0].hunger = 80; scene.animalSystem.processDailyUpdate();`);
    assert.strictEqual(game.run('G.products.wolle'), wool, `Wolle an Tag ${day}`);
  }

  // Sommer: Café und Reitstunden +50 %
  game.run(`G.cafe.level = 1; var base = CAFE_LEVELS[1].income;`);
  assert.strictEqual(game.run(`G.day = ${dayIn.fruehling}; scene.economySystem.processCafe()`), game.run('base'));
  assert.strictEqual(game.run(`G.day = ${dayIn.sommer}; scene.economySystem.processCafe()`), Math.round(game.run('base') * 1.5));
  game.run(`build('pferdestall'); var platz = build('reitplatz'); var h = addAnimal('pferd', 'f'); h.happy = 90;`);
  assert.strictEqual(game.run(`G.day = ${dayIn.sommer}; scene.ridingSystem.send(h, platz); scene.economySystem.processRidingIncome()`), 75);
  assert.strictEqual(game.run(`G.day = ${dayIn.winter}; scene.ridingSystem.send(h, platz); scene.economySystem.processRidingIncome()`), 50);

  // Herbst: Feld, Heuwiese und Obstgarten doppelt; Wald bleibt gleich
  game.run(`scene.grid[7][0].landType = 'feld'; scene.grid[7][1].landType = 'obstgarten'; scene.grid[7][2].landType = 'wald';`);
  game.run(`G.day = ${dayIn.sommer}; G.food.getreide = 0; var land1 = scene.economySystem.processLandIncome(); var g1 = G.food.getreide;`);
  game.run(`G.day = ${dayIn.herbst}; G.food.getreide = 0; var land2 = scene.economySystem.processLandIncome(); var g2 = G.food.getreide;`);
  assert.deepStrictEqual(get(game, '[land1.income, g1, land2.income, g2]'), [15 + 10, 10, 30 + 10, 20]);

  // Winter: Käse, Kuchen, Pullover bringen im Laden 50 % mehr; Eier nicht
  for (const [day, expected] of [[dayIn.herbst, 2 * 55 + 2 * 6], [dayIn.winter, Math.round(2 * 55 * 1.5) + 2 * 6]]) {
    game.run(`G.day = ${day}; G.products = defaultProducts(); G.products.kaese = 2; G.products.ei = 2;`);
    assert.strictEqual(game.run('scene.economySystem.sellThroughStore(10, 1).income'), expected, `Laden an Tag ${day}`);
  }
});

test('Ereignisse: Fuchs, Markttag, Zaun, Findelkind, große Bestellung, Schulklasse', () => {
  const game = freshFarm();
  game.run(`var stall = build('huehnerstall'); for (let i = 0; i < 3; i++) addAnimal('huhn', 'f'); G.products.ei = 20; G.day = 10;`);

  // Ohne Zufall und in den ersten Tagen passiert nichts
  assert.strictEqual(game.run('scene.eventSystem.processDaily()'), null, 'im Test abgeschaltet');
  game.run('scene.eventSystem.chance = 1; G.day = 3;');
  assert.strictEqual(game.run('scene.eventSystem.processDaily()'), null, 'vor Tag 4 nichts');

  // Mit Zufall: ein mögliches Ereignis, nie zweimal dasselbe hintereinander
  game.run(`G.day = 10; var ids = []; for (let i = 0; i < 30; i++) { G.day++; const e = scene.eventSystem.processDaily(); ids.push(e.id); }`);
  const ids = get(game, 'ids');
  assert.ok(ids.every((id, i) => i === 0 || id !== ids[i - 1]), 'kein Ereignis zweimal hintereinander');
  assert.ok(ids.every(id => game.run(`!!EVENT_INFO['${id}']`)));
  assert.strictEqual(game.run('G.stats.events'), 30);
  assert.strictEqual(game.run('G.animals.filter(a => a.type === "huhn").length >= 3'), true, 'kein Tier geht verloren');

  // Fuchs: ohne Hund fehlen 4 bis 10 Eier, mit Hund nichts
  game.run(`G.products.ei = 20; var fox = scene.eventSystem.trigger('fuchs');`);
  const eggs = game.run('G.products.ei');
  assert.ok(eggs >= 10 && eggs <= 16, `Eier nach dem Fuchs: ${eggs}`);
  assert.ok(game.run('fox.text').includes('stibitzt'));
  assert.deepStrictEqual(get(game, 'G.event'), { id: 'fuchs', day: game.run('G.day') });
  game.run(`build('hundehuette'); var dog = addAnimal('hund', 'f'); G.products.ei = 20; fox = scene.eventSystem.trigger('fuchs');`);
  assert.strictEqual(game.run('G.products.ei'), 20);
  assert.ok(game.run('fox.text').includes(game.run('dog.name')));
  assert.strictEqual(game.run(`G.products.ei = 0; var saved = G.animals; G.animals = G.animals.filter(a => a.type !== 'huhn'); var none = scene.eventSystem.trigger('fuchs'); G.animals = saved; none`), null, 'ohne Hühner kein Fuchs');

  // Markttag: von Hand 50 % mehr, nur heute
  game.run(`scene.eventSystem.trigger('markt'); G.products.ei = 10; var m0 = G.money;`);
  assert.strictEqual(game.run(`scene.animalSystem.productPrice('ei')`), 9);
  assert.strictEqual(game.run(`scene.animalSystem.sellProduct('ei', 2); G.money - m0`), 18);
  assert.strictEqual(game.run(`m0 = G.money; scene.animalSystem.sellAllProducts(); G.money - m0`), 8 * 9);
  game.run('G.day++;');
  assert.strictEqual(game.run(`scene.animalSystem.productPrice('ei')`), 6, 'am nächsten Tag wieder normal');

  // Zaun: nur bei Sturm; kostet 20 € je Level, aber nie mehr, als da ist
  assert.strictEqual(game.run(`G.weather = 'sonnig'; scene.eventSystem.trigger('zaun')`), null);
  game.run(`G.weather = 'schlecht'; G.money = 150; G.level = 20; var fence = scene.eventSystem.trigger('zaun');`);
  assert.deepStrictEqual([game.run('fence.money'), game.run('G.money')], [-150, 0]);
  game.run(`G.money = 5000; fence = scene.eventSystem.trigger('zaun');`);
  assert.deepStrictEqual([game.run('fence.money'), game.run('G.money')], [-400, 4600]);

  // Findelkind: nur mit freiem Stallplatz; zieht als Baby ein
  game.run(`G.weather = 'sonnig'; for (const row of scene.grid) for (const c of row) if (c.building && c.building.key === 'hundehuette') c.building.animals.push(-1);`);
  game.run(`while (stall.animals.length < BUILDING_CONFIG.huehnerstall.cap) addAnimal('huhn', 'f');`);
  assert.deepStrictEqual(get(game, 'scene.eventSystem.foundlingTypes()'), []);
  assert.strictEqual(game.run(`scene.eventSystem.trigger('findelkind')`), null);
  game.run(`var hut = build('katzenhuette'); var n0 = G.animals.length; var found = scene.eventSystem.trigger('findelkind'); var kitten = G.animals[G.animals.length - 1];`);
  assert.strictEqual(game.run('G.animals.length - n0'), 1);
  assert.deepStrictEqual(get(game, '[kitten.type, kitten.age, kitten.buildingId === hut.id, hut.animals.includes(kitten.id)]'), ['katze', 0, true, true]);
  assert.ok(game.run('found.text').includes('Kätzchen') && game.run('found.text').includes(game.run('kitten.name')));

  // Große Bestellung: steht oben in der Auswahl, dreifacher Stückpreis
  game.run(`G.availableOrders = []; var big = scene.eventSystem.trigger('grossauftrag'); var order = G.availableOrders[0];`);
  assert.strictEqual(game.run('order.big'), true);
  assert.strictEqual(game.run('order.bonus'), game.run('Math.round(PRODUCT_CONFIG[order.product].sellPrice * order.amount * 3)'));
  assert.ok(game.run('order.title').startsWith('⭐'));

  // Schulklasse: 20 € je Tierart
  game.run(`m0 = G.money; var kids = scene.eventSystem.trigger('schulklasse'); var species = new Set(G.animals.map(a => a.type)).size;`);
  assert.strictEqual(game.run('G.money - m0'), game.run('20 * species'));
  assert.strictEqual(game.run('kids.money'), game.run('20 * species'));
});

test('Ereignisse im Tagesbericht: Geld stimmt auch bei Kosten; Speichern und Laden', () => {
  const game = gameWithOldStorage();
  loadIntoScene(game, 'autosave', null);
  game.run('scene.eventSystem.chance = 1;');
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    game.run(`scene.animalSystem.feedAll(); scene.economySystem.buyAllFood(); var report = scene.daySystem.advanceDay();`);
    const report = get(game, 'report');
    assert.ok(report.event, 'jeden Tag ein Ereignis');
    seen.add(report.event.id);
    assert.strictEqual(report.income.event, report.event.money);
    const sum = Object.values(report.income).reduce((a, b) => a + b, 0);
    assert.strictEqual(report.moneyAfter - report.moneyBefore, sum, `Tag ${report.day}: ${report.event.id}`);
    assert.strictEqual(report.seasonStart, (report.day - 1) % 6 === 0);
  }
  assert.ok(seen.size >= 5, `verschiedene Ereignisse: ${[...seen].join(', ')}`);
  assertConsistent(game, 'nach 40 Tagen voller Ereignisse');

  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, 'back.state.event'), get(game, 'G.event'));
  assert.strictEqual(get(game, `SaveManager.migrate({ state: { event: { id: 'meteor', day: 3 } }, grid: [] }).state.event`), null);
});

test('Dekoration: kaufen, Schönheit, mehr Geld von Besuchern, abreißen', () => {
  const game = freshFarm();
  game.run(`G.money = 200000; G.level = 7;`);
  assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('brunnen', 0, 0)`), false, 'Brunnen erst ab Level 8');
  game.run('G.level = 20;');
  assert.strictEqual(game.run(`scene.buildingSystem.buyBuilding('brunnen', 0, 0)`), true);
  assert.strictEqual(game.run('G.money'), 197000);
  assert.strictEqual(game.run('scene.jobSystem.beauty()'), 5);
  assert.strictEqual(game.run('scene.jobSystem.visitorMult()'), 1.05);
  assert.strictEqual(game.run('scene.grid[0][0].building.constructing'), false, 'steht sofort');
  assert.strictEqual(game.run(`scene.animalSystem.findAvailableStalls('huhn').length`), 0, 'Deko ist kein Stall');

  // Besucher zahlen mehr: Café, Pinguine, Kaninchen, Streichelzoo
  game.run(`G.cafe.level = 1; G.day = 2; build('pinguingehege'); build('kaninchenstall'); for (let i = 0; i < 2; i++) addAnimal('pinguin', 'f'); for (let i = 0; i < 4; i++) addAnimal('kaninchen', 'f');`);
  assert.strictEqual(game.run('scene.economySystem.processCafe()'), Math.round(game.run('CAFE_LEVELS[1].income') * 1.05));
  withRandom(game, 0.99, 'var jobs = scene.jobSystem.processDaily();');
  assert.strictEqual(game.run('jobs.income'), Math.round(4 * 5 * 1.05));
  game.run(`G.projects.streichelzoo.level = 1; var zoo = scene.projectSystem.processDaily();`);
  assert.strictEqual(game.run('zoo'), Math.round(12 * 2 * 1.05));
  game.run(`G.weather = 'sonnig'; var before = G.money; var daily = scene.animalSystem.processDailyUpdate();`);
  assert.strictEqual(game.run('daily.penguinIncome'), Math.round(2 * 25 * 1.05));

  // Mehr als 50 % gibt es nicht
  game.run(`for (let c = 0; c < 4; c++) scene.buildingSystem.buyBuilding('goldkuh', 1, c);`);
  assert.strictEqual(game.run('scene.jobSystem.beauty()'), 65);
  assert.strictEqual(game.run('scene.jobSystem.visitorMult()'), 1.5);
  assert.strictEqual(get(game, 'scene.albumSystem.badges()').find(b => b.id === 'deko').done, true);

  // Abreißen gibt die Hälfte zurück; Speichern und Laden behält die Deko
  game.run(`var m0 = G.money; var refund = scene.buildingSystem.demolish(1, 0);`);
  assert.strictEqual(game.run('refund'), 12500);
  assert.strictEqual(game.run('scene.jobSystem.beauty()'), 50);
  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.strictEqual(get(game, 'back.grid[0][0].building.key'), 'brunnen');
  assert.deepStrictEqual(get(game, 'back.grid[1].slice(0, 4).map(c => c.building && c.building.key)'), [null, 'goldkuh', 'goldkuh', 'goldkuh']);
});

/* ─────────── Feinschliff: Rückgängig, Start-Hilfe, einfacher Modus, Lernen, Statistik, Umzug ─────────── */

test('Rückgängig: Verkauf und Abriss lassen sich zurücknehmen, nur am selben Tag', () => {
  const game = freshFarm();
  game.run(`build('scheune'); var a = addAnimal('kuh', 'f'), b = addAnimal('kuh', 'm'); a.bond = 30; G._activeSlot = 'slot_2'; G.money = 500; var cellObj = scene.grid[0][0];`);
  const snapshot = () => get(game, '({ money: G.money, xp: G.xp, earned: G.stats.earned, ids: G.animals.map(x => x.id), inStall: scene.grid[0][0].building.animals.slice() })');
  const before = snapshot();

  assert.strictEqual(game.run('scene.undoSystem.undo()'), false, 'ohne gemerkten Schritt geht nichts');
  game.run(`scene.undoSystem.remember('Kuh verkauft'); scene.animalSystem.sellAnimal(a);`);
  assert.strictEqual(game.run('G.animals.length'), 1);
  assert.ok(game.run('G.money') > 500);
  assert.strictEqual(game.run('scene.undoSystem.available().label'), 'Kuh verkauft');

  assert.strictEqual(game.run('scene.undoSystem.undo()'), true);
  assert.deepStrictEqual(snapshot(), before, 'Geld, XP, Tiere und Stall wie vorher');
  assert.strictEqual(game.run('G.animals.find(x => x.id === a.id).bond'), 30);
  assert.strictEqual(game.run('G._activeSlot'), 'slot_2', 'die Farm bleibt dieselbe');
  assert.strictEqual(game.run('scene.grid[0][0] === cellObj && !!scene.grid[0][0].sprites'), true, 'die Felder bleiben dieselben Objekte');
  assert.strictEqual(game.run('scene.undoSystem.undo()'), false, 'nur einmal');
  assertConsistent(game, 'nach dem Zurücknehmen');

  // Abriss
  game.run(`var hut = build('hundehuette'); var hutId = hut.id; var m0 = G.money; scene.undoSystem.remember('Hundehütte abgerissen'); var refund = scene.buildingSystem.demolish(0, 1); G.money += refund;`);
  assert.strictEqual(game.run('scene.grid[0][1].building'), null);
  assert.strictEqual(game.run('scene.undoSystem.undo()'), true);
  assert.deepStrictEqual(get(game, '[scene.grid[0][1].building.key, scene.grid[0][1].building.id === hutId, scene.grid[0][1].type, G.money === m0]'), ['hundehuette', true, 'building', true]);

  // Am nächsten Tag ist es zu spät
  game.run(`scene.undoSystem.remember('alle Produkte verkauft'); G.day++;`);
  assert.strictEqual(game.run('scene.undoSystem.available()'), null);
  assert.strictEqual(game.run('scene.undoSystem.undo()'), false);
});

test('Start-Hilfe: fünf Schritte auf einer neuen Farm; alte Farmen bekommen sie nicht', () => {
  const game = loadGame();
  createScene(game);
  game.run(`resetGameState(); scene.grid = createStartGrid(8, 12); scene.goalSystem.init();`);
  const step = () => get(game, 'scene.tutorialSystem.current()');
  assert.deepStrictEqual([step().id, step().number, step().total], ['huhn', 1, 5]);
  assert.strictEqual(game.run('scene.tutorialSystem.update()'), false, 'noch nichts geschafft');

  game.run(`scene.animalSystem.buyAnimal('huhn', 'm'); scene.tutorialSystem.update();`);
  assert.strictEqual(step().id, 'huhn', 'ein Hahn reicht nicht: es soll eine Henne sein');
  game.run(`scene.animalSystem.buyAnimal('huhn', 'f');`);
  assert.strictEqual(game.run('scene.tutorialSystem.update()'), true);
  assert.strictEqual(step().id, 'ziel');

  assert.strictEqual(game.run(`scene.goalSystem.claim('huhn1')`), 30);
  game.run('scene.tutorialSystem.update();');
  assert.strictEqual(step().id, 'runde');

  game.run('scene.routineSystem.morningRound(); scene.tutorialSystem.update();');
  assert.strictEqual(step().id, 'tag');
  game.run('scene.daySystem.advanceDay(); scene.tutorialSystem.update();');
  assert.strictEqual(step().id, 'verkauf');
  assert.ok(game.run('G.products.ei') > 0, 'die Henne hat Eier gelegt');

  game.run('scene.animalSystem.sellAllProducts(); var m0 = G.money; var xp0 = G.xp; scene.tutorialSystem.update();');
  assert.strictEqual(step(), null);
  assert.deepStrictEqual(get(game, 'G.tutorial'), { step: 5, done: true });
  assert.deepStrictEqual([game.run('G.money - m0'), game.run('G.xp - xp0')], [100, 0], 'Geschenk: 100 €, keine XP');
  assert.ok(get(game, 'scene.toasts').some(t => t.startsWith('🎓')));
  assert.strictEqual(game.run('scene.tutorialSystem.update()'), false);
  assert.strictEqual(game.run('G.money - m0'), 100, 'das Geschenk gibt es nur einmal');

  // Überspringen
  game.run(`resetGameState(); scene.grid = createStartGrid(8, 12);`);
  assert.strictEqual(game.run('scene.tutorialSystem.active()'), true);
  assert.strictEqual(game.run('scene.tutorialSystem.skip()'), true);
  assert.strictEqual(game.run('scene.tutorialSystem.current()'), null);

  // Farmen von früher; die Hilfe übersteht Speichern und Laden
  const old = gameWithOldStorage();
  for (const id of ['autosave', 'slot_1', 'slot_2', 'slot_3']) {
    assert.deepStrictEqual(get(old, `SaveManager.migrate(SaveManager.load('${id}')).state.tutorial`), { step: 5, done: true });
  }
  assert.deepStrictEqual(get(old, `SaveManager.migrate({ state: { tutorial: { step: 2, done: false } }, grid: [] }).state.tutorial`), { step: 2, done: false });
});

test('Einfacher Modus: Tiere werden nicht hungrig, nichts kostet überraschend', () => {
  const game = freshFarm();
  game.run(`build('huehnerstall'); build('hundehuette'); var hens = [addAnimal('huhn', 'f'), addAnimal('huhn', 'f'), addAnimal('huhn', 'f')]; for (const h of hens) h.hunger = 60; G.weather = 'sonnig';`);
  game.run('G.easy = true; scene.animalSystem.processDailyUpdate();');
  assert.strictEqual(game.run('hens[0].hunger'), 60);
  game.run('G.easy = false; scene.animalSystem.processDailyUpdate();');
  assert.strictEqual(game.run('hens[0].hunger'), 45);

  // Fuchs, Ausreißer und Zaun wären möglich — im einfachen Modus kommen sie nicht
  game.run(`G.day = 20; G.weather = 'schlecht'; G.money = 1000; G.products.ei = 5;`);
  const harsh = ['fuchs', 'ausreisser', 'zaun'];
  let possible = get(game, 'scene.eventSystem.possible()');
  for (const id of harsh) assert.ok(possible.includes(id), `${id} ist im normalen Modus möglich`);
  game.run('G.easy = true;');
  possible = get(game, 'scene.eventSystem.possible()');
  for (const id of harsh) assert.ok(!possible.includes(id), `${id} kommt im einfachen Modus nicht`);
  assert.ok(possible.includes('nachbarin') && possible.includes('fund'));

  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.strictEqual(game.run('back.state.easy'), true);
  assert.strictEqual(get(game, `SaveManager.migrate({ state: {}, grid: [] }).state.easy`), false);
});

test('Rechnen: Aufgaben stimmen, richtig gelöst gibt es heute 10 % mehr', () => {
  const game = freshFarm();
  // Jede Aufgabe: vier verschiedene Antworten, keine negativ, die richtige dabei und wirklich richtig
  for (const level of ['leicht', 'mittel', 'schwer']) {
    for (let i = 0; i < 300; i++) {
      const q = get(game, `scene.learnSystem.makeQuestion('${level}')`);
      assert.strictEqual(new Set(q.choices).size, 4, `${level}: ${q.text}`);
      assert.ok(q.choices.every(c => c >= 0) && q.choices.includes(q.answer), `${level}: ${q.text}`);
      const [a, op, b] = q.text.split(' ');
      const expected = { '+': +a + +b, '−': a - b, '×': a * b, ':': a / b }[op];
      assert.strictEqual(q.answer, expected, `${level}: ${q.text}`);
      if (level === 'leicht') assert.ok(q.answer <= 20 && +a <= 20, `leicht bleibt bis 20: ${q.text}`);
    }
  }

  game.run(`G.day = 5; var q = scene.learnSystem.makeQuestion(); var wrong = q.choices.find(c => c !== q.answer);`);
  assert.strictEqual(game.run('scene.learnSystem.canAsk()'), true);
  assert.strictEqual(game.run('scene.learnSystem.answer(q, wrong)'), false);
  assert.deepStrictEqual([game.run('scene.learnSystem.triesLeft()'), game.run('scene.learnSystem.priceMult()')], [2, 1]);
  assert.strictEqual(game.run(`scene.animalSystem.productPrice('ei')`), 6);

  assert.strictEqual(game.run('scene.learnSystem.answer(q, q.answer)'), true);
  assert.strictEqual(game.run('scene.learnSystem.bonusActive()'), true);
  assert.strictEqual(game.run(`scene.animalSystem.productPrice('ei')`), 7, '6 € × 1,1 gerundet');
  assert.strictEqual(game.run(`scene.animalSystem.productPrice('milch')`), 17, '15 € × 1,1 gerundet');
  assert.strictEqual(game.run('scene.learnSystem.canAsk()'), false, 'heute schon gelöst');
  assert.strictEqual(game.run('G.stats.mathSolved'), 1);
  game.run(`build('huehnerstall'); addAnimal('huhn', 'f'); scene.eventSystem.trigger('markt');`);
  assert.strictEqual(game.run(`scene.animalSystem.productPrice('ei')`), 10, 'Markttag und Rechen-Bonus zusammen: 6 × 1,5 × 1,1');

  // Nächster Tag: Bonus weg, wieder drei Versuche; nach drei Fehlern ist Schluss
  game.run('G.day++;');
  assert.deepStrictEqual([game.run('scene.learnSystem.bonusActive()'), game.run('scene.learnSystem.triesLeft()')], [false, 3]);
  game.run(`for (let i = 0; i < 3; i++) { const x = scene.learnSystem.makeQuestion(); scene.learnSystem.answer(x, x.answer + 1000); }`);
  assert.deepStrictEqual([game.run('scene.learnSystem.canAsk()'), game.run('scene.learnSystem.triesLeft()')], [false, 0]);
  game.run(`var again = scene.learnSystem.makeQuestion();`);
  assert.strictEqual(game.run('scene.learnSystem.answer(again, again.answer)'), false, 'kein vierter Versuch');

  // Abschalten und Stufen
  assert.deepStrictEqual([1, 2, 3, 4].map(() => game.run('scene.learnSystem.cycleMath()')), ['mittel', 'schwer', 'off', 'leicht']);
  game.run(`G.learn.math = 'off'; G.day++;`);
  assert.deepStrictEqual([game.run('scene.learnSystem.mathOn()'), game.run('scene.learnSystem.canAsk()'), game.run('scene.learnSystem.priceMult()')], [false, false, 1]);
});

test('Englisch und Steckbriefe: für jede Tierart und jede Ware vorhanden', () => {
  const game = freshFarm();
  assert.strictEqual(game.run(`withEnglish('Kuh', 'kuh')`), 'Kuh');
  game.run('G.learn.english = true;');
  assert.strictEqual(game.run(`withEnglish('Kuh', 'kuh')`), 'Kuh (cow)');
  assert.strictEqual(game.run(`withEnglish('Stall', 'gibtesnicht')`), 'Stall');
  for (const type of get(game, 'Object.keys(ANIMAL_CONFIG)')) {
    assert.strictEqual(get(game, `ANIMAL_FACTS['${type}']`).length, 3, `Steckbrief ${type}`);
    assert.ok(game.run(`ENGLISH_WORDS['${type}']`), `englisches Wort für ${type}`);
  }
  for (const key of get(game, 'Object.keys(PRODUCT_CONFIG).concat(Object.keys(FOOD_CONFIG))')) {
    assert.ok(game.run(`ENGLISH_WORDS['${key}']`), `englisches Wort für ${key}`);
  }
  game.run(`G._activeSlot = 'slot_1'; G.learn.math = 'schwer'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, '[back.state.learn.math, back.state.learn.english]'), ['schwer', true]);
  assert.strictEqual(get(game, `SaveManager.migrate({ state: { learn: { math: 'unmöglich' } }, grid: [] }).state.learn.math`), 'leicht');
});

test('Statistik: Geldverlauf der letzten 60 Tage und Rekorde', () => {
  const game = gameWithOldStorage();
  loadIntoScene(game, 'autosave', null);
  assert.deepStrictEqual(get(game, '[G.history, G.records]'), [[], { bestIncome: 0, bestIncomeDay: 0, maxAnimals: 0, maxMoney: 0 }]);
  playDays(game, 70);
  const history = get(game, 'G.history');
  const records = get(game, 'G.records');
  assert.strictEqual(history.length, 60);
  assert.strictEqual(history[59].day, game.run('G.day'));
  assert.strictEqual(history[59].money, Math.round(game.run('G.money')));
  assert.ok(history.every((h, i) => i === 0 || h.day === history[i - 1].day + 1), 'ein Eintrag je Tag');
  assert.ok(records.bestIncome >= Math.max(...history.map(h => h.income)));
  assert.ok(records.bestIncomeDay > 102 && records.maxAnimals > 0 && records.maxMoney >= history[59].money);

  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, 'back.state.history'), history);
  assert.deepStrictEqual(get(game, 'back.state.records'), records);
});

test('Tier umsetzen: nur in einen passenden Stall mit freiem Platz', () => {
  const game = freshFarm();
  game.run(`var s1 = build('huehnerstall'), s2 = build('huehnerstall'), barn = build('scheune'); var hen = addAnimal('huhn', 'f');`);
  assert.strictEqual(game.run('hen.buildingId === s1.id'), true);
  assert.deepStrictEqual(get(game, 'scene.animalSystem.moveTargets(hen).map(b => b.id)'), [game.run('s2.id')]);
  assert.strictEqual(game.run('scene.animalSystem.moveAnimal(hen, barn)'), false, 'ein Huhn zieht nicht in die Scheune');
  assert.strictEqual(game.run('scene.animalSystem.moveAnimal(hen, s1)'), false, 'nicht in den eigenen Stall');
  assert.strictEqual(game.run('scene.animalSystem.moveAnimal(hen, s2)'), true);
  assert.deepStrictEqual(get(game, '[hen.buildingId === s2.id, s1.animals.length, s2.animals.length]'), [true, 0, 1]);

  // Voller Stall ist kein Ziel
  game.run(`while (s1.animals.length < BUILDING_CONFIG.huehnerstall.cap) { const h = scene.animalSystem.createAnimal('huhn', 'f'); G.animals.push(h); scene.animalSystem.assignToBuilding(h, s1); }`);
  assert.deepStrictEqual(get(game, 'scene.animalSystem.moveTargets(hen)'), []);
  assert.strictEqual(game.run('scene.animalSystem.moveAnimal(hen, s1)'), false);
  assertConsistent(game, 'nach dem Umzug');
});

/* ─────────── Hof-Arbeit: Speicher, Café, Regal, Beete, Helfer, Wetter, Gesundheit, Post ─────────── */

test('Futterspeicher: größere Packungen, trockenes Heu; Wolle ist mehr wert', () => {
  const game = freshFarm();
  game.run(`G.money = 1000; G.food = { heu: 0, getreide: 0, schrot: 0 }; G.weather = 'sonnig';`);
  assert.strictEqual(game.run(`scene.economySystem.packSize('heu')`), 30);
  game.run(`scene.economySystem.buyFood('heu');`);
  assert.deepStrictEqual(get(game, '[G.food.heu, G.money]'), [30, 970]);

  game.run(`var silo = build('futterspeicher');`);
  assert.strictEqual(game.run('scene.careSystem.hasStorage()'), true);
  assert.strictEqual(game.run(`scene.economySystem.packSize('heu')`), 45);
  game.run(`scene.economySystem.buyFood('heu');`);
  assert.deepStrictEqual(get(game, '[G.food.heu, G.money]'), [75, 940], 'gleicher Preis, die Hälfte mehr Futter');
  game.run(`scene.economySystem.buyAllFood();`);
  assert.deepStrictEqual(get(game, 'G.food'), { heu: 120, getreide: 60, schrot: 45 });

  // Heu bei Regen: mit Speicher trocken, ohne (im Bau) nass
  game.run(`scene.grid[7][1].landType = 'heuwiese'; G.weather = 'regen'; G.food.heu = 0; scene.economySystem.processLandIncome();`);
  assert.strictEqual(game.run('G.food.heu'), 10);
  game.run(`silo.constructing = true; G.food.heu = 0; scene.toasts.length = 0; scene.economySystem.processLandIncome();`);
  assert.strictEqual(game.run('scene.careSystem.hasStorage()'), false, 'ein Speicher im Bau zählt nicht');
  assert.strictEqual(game.run('G.food.heu'), 0);
  assert.ok(get(game, 'scene.toasts').some(t => t.includes('nass')));

  assert.deepStrictEqual(get(game, '[PRODUCT_CONFIG.wolle.sellPrice, PRODUCT_CONFIG.lamawolle.sellPrice]'), [14, 18]);
});

test('Café-Speisekarte: mehr Einnahmen gegen Zutaten; das Café nimmt sie vor den Läden', () => {
  const game = freshFarm();
  game.run(`G.cafe.level = 2; G.day = 2; G.products.ei = 100; G.products.milch = 100;`);
  assert.strictEqual(game.run('scene.economySystem.processCafe()'), 120, 'nur Getränke: wie bisher');
  assert.deepStrictEqual(get(game, '[G.products.ei, G.products.milch]'), [100, 100]);

  game.run(`G.cafeMenu = 'pancakes';`);
  assert.deepStrictEqual(get(game, `scene.economySystem.cafeNeeds('pancakes')`), { ei: 8, milch: 4 }, 'Zutaten × Stufe des Cafés');
  assert.strictEqual(game.run('scene.economySystem.processCafe()'), 360);
  assert.deepStrictEqual(get(game, '[G.products.ei, G.products.milch]'), [92, 96]);
  assert.deepStrictEqual(get(game, 'scene.economySystem.lastCafe'), { menu: 'pancakes', guests: 45 });

  game.run(`G.products.milch = 3; scene.toasts.length = 0;`);
  assert.strictEqual(game.run('scene.economySystem.processCafe()'), 120, 'Zutaten fehlen: nur Getränke');
  assert.deepStrictEqual(get(game, '[G.products.ei, G.products.milch]'), [92, 3], 'nichts verbraucht');
  assert.ok(get(game, 'scene.toasts').some(t => t.includes('fehlen Zutaten')));

  game.run(`G.cafeMenu = 'cake'; G.products.kuchen = 4;`);
  assert.strictEqual(game.run('scene.economySystem.processCafe()'), 480);
  assert.strictEqual(game.run('G.products.kuchen'), 0);
  assert.strictEqual(game.run(`scene.economySystem.cafeIncomeFor('cheese')`), 480);

  // Ein ganzer Tag: Der Hofladen würde alle Eier verkaufen, das Café bekommt seine trotzdem
  game.run(`G.cafeMenu = 'pancakes'; G.hofladen.level = 3; G.products = defaultProducts(); G.products.ei = 8; G.products.milch = 4; var report = scene.daySystem.advanceDay();`);
  assert.strictEqual(game.run('report.income.cafe'), 360);
  assert.strictEqual(game.run('report.income.hofladen'), 0, 'für den Laden blieb nichts übrig');

  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.strictEqual(game.run('back.state.cafeMenu'), 'pancakes');
  assert.strictEqual(get(game, `SaveManager.migrate({ state: { cafeMenu: 'sushi' }, grid: [] }).state.cafeMenu`), 'drinks');
});

test('Laden-Regal: Was nicht ins Regal soll, bleibt im Lager', () => {
  const game = freshFarm();
  game.run(`G.products = defaultProducts(); G.products.kaese = 2; G.products.ei = 5; G.shelf = { kaese: false };`);
  assert.deepStrictEqual(get(game, 'scene.economySystem.sellThroughStore(10, 1)'), { income: 30, sold: 5 });
  assert.deepStrictEqual(get(game, '[G.products.kaese, G.products.ei]'), [2, 0]);
  game.run(`G.products.ei = 5; delete G.shelf.kaese;`);
  assert.deepStrictEqual(get(game, 'scene.economySystem.sellThroughStore(10, 1)'), { income: 2 * 55 + 5 * 6, sold: 7 });

  game.run(`G.shelf = { ei: false, quatsch: false, milch: true }; G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, 'back.state.shelf'), { ei: false }, 'gespeichert wird nur, was ausgeschlossen ist');
});

test('Gemüsebeete: säen, gießen, wachsen, ernten', () => {
  const game = freshFarm();
  game.run(`G.level = 1; G.money = 500; G.day = 2; G.weather = 'sonnig'; var bed = build('beet');`);
  assert.ok(/Level 2/.test(game.run(`scene.bedSystem.plantBlocker(bed, 'karotte')`)));
  game.run('G.level = 2; G.money = 5;');
  assert.ok(/10€/.test(game.run(`scene.bedSystem.plantBlocker(bed, 'karotte')`)));
  assert.ok(/Level 6/.test(game.run(`G.money = 500; scene.bedSystem.plantBlocker(bed, 'kuerbis')`)));

  assert.strictEqual(game.run(`scene.bedSystem.plant(bed, 'karotte')`), true);
  assert.deepStrictEqual(get(game, '[G.money, bed.crop, bed.grown, bed.watered, scene.bedSystem.needsWater(bed)]'), [490, 'karotte', 0, 2, false]);
  assert.strictEqual(game.run(`scene.bedSystem.plant(bed, 'karotte')`), false, 'das Beet ist belegt');
  assert.strictEqual(game.run('scene.bedSystem.visualLevel(bed)'), 11);

  // Nacht 1: gegossen → wächst
  assert.deepStrictEqual(get(game, '(G.day++, scene.bedSystem.processDaily(false))'), { grew: 1, ripe: 0, dry: 0 });
  assert.deepStrictEqual(get(game, '[scene.bedSystem.daysLeft(bed), scene.bedSystem.needsWater(bed), scene.bedSystem.visualLevel(bed)]'), [1, true, 12]);
  // Nacht 2: nicht gegossen → wächst nicht
  assert.deepStrictEqual(get(game, '(G.day++, scene.bedSystem.processDaily(false))'), { grew: 0, ripe: 0, dry: 1 });
  assert.strictEqual(game.run('bed.grown'), 1);
  // Nacht 3: nicht gegossen, aber es hat geregnet → reif
  assert.deepStrictEqual(get(game, '(G.day++, scene.bedSystem.processDaily(true))'), { grew: 1, ripe: 1, dry: 0 });
  assert.deepStrictEqual(get(game, '[scene.bedSystem.isRipe(bed), scene.bedSystem.needsWater(bed), scene.bedSystem.visualLevel(bed)]'), [true, false, 13]);

  assert.strictEqual(game.run('scene.bedSystem.harvest(bed)'), 6);
  assert.deepStrictEqual(get(game, '[G.products.karotte, G.stats.harvested, bed.crop, scene.bedSystem.visualLevel(bed)]'), [6, 6, null, 0]);
  assert.strictEqual(game.run('scene.bedSystem.harvest(bed)'), 0);

  // Aufträge können Gemüse verlangen, sobald es ein Beet gibt
  assert.strictEqual(game.run(`scene.orderSystem.possibleProducts().includes('karotte')`), true);
  assert.strictEqual(freshFarm().run(`scene.orderSystem.possibleProducts().includes('karotte')`), false);

  // Morgen-Runde gießt; im Winter kann man nicht säen
  game.run(`G.level = 6; scene.bedSystem.plant(bed, 'kuerbis'); G.day++;`);
  assert.strictEqual(game.run('scene.routineSystem.morningRound().watered'), 1);
  assert.strictEqual(game.run('scene.bedSystem.needsWater(bed)'), false);
  game.run(`var bed2 = build('beet'); G.day = 20;`);
  assert.ok(/Winter/.test(game.run(`scene.bedSystem.plantBlocker(bed2, 'karotte')`)));

  // Übersteht Speichern und Laden
  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  const saved = get(game, `back.grid.flat().filter(c => c.building && c.building.key === 'beet').map(c => [c.building.crop, c.building.grown, c.building.watered])`);
  assert.deepStrictEqual(saved, [['kuerbis', 0, game.run('bed.watered')], [null, 0, 0]]);
});

test('Helfer: Lohn, Arbeit, frei bei leerer Kasse', () => {
  const game = freshFarm();
  game.run(`G.level = 4;`);
  assert.strictEqual(game.run(`scene.helperSystem.hire('stall')`), false, 'Stallhilfe ab Level 5');
  game.run(`G.level = 20; G.day = 2; G.weather = 'sonnig'; for (const key of ['stall', 'sales', 'care']) scene.helperSystem.hire(key);`);
  assert.strictEqual(game.run('scene.helperSystem.wages()'), 240);
  assert.strictEqual(game.run(`scene.helperSystem.hire('stall')`), false, 'nicht doppelt');

  game.run(`
    build('huehnerstall'); var hen = addAnimal('huhn', 'f'); hen.hunger = 40;
    var bed = build('beet'); scene.bedSystem.plant(bed, 'karotte'); G.day++;
    G.food = { heu: 0, getreide: 0, schrot: 0 };
    G.activeOrders = [{ id: 1, product: 'ei', amount: 2, bonus: 100, title: 'x' }]; G.availableOrders = []; G.products.ei = 2;
    G.money = 1000;
    var res = scene.helperSystem.processDaily();
  `);
  const res = get(game, 'res');
  assert.deepStrictEqual([res.wages, res.worked, res.unpaid], [240, ['stall', 'sales', 'care'], []]);
  assert.ok(game.run('hen.hunger') >= 95, 'Stallhilfe füttert');
  assert.strictEqual(game.run('scene.bedSystem.needsWater(bed)'), false, 'Stallhilfe gießt');
  assert.deepStrictEqual(get(game, '[G.completedOrders, G.activeOrders.length]'), [1, 0], 'Verkäuferin liefert aus');
  assert.strictEqual(game.run('hen.pettedDay === G.day'), true, 'Tierpflegerin streichelt');
  assert.strictEqual(res.earned, 100);
  assert.ok(res.spent > 0, 'die Stallhilfe hat Futter gekauft');
  assert.strictEqual(game.run('G.money'), 1000 - 240 - res.spent + 100);

  // Zu wenig Geld: Wer nicht bezahlt wird, macht frei
  game.run(`hen.hunger = 100; G.money = 100; res = scene.helperSystem.processDaily();`);
  assert.deepStrictEqual(get(game, '[res.wages, res.worked, res.unpaid, G.money]'), [60, ['stall'], ['sales', 'care'], 40]);

  // Im Tagesbericht stimmt die Summe auch mit Helfern
  game.run(`G.money = 5000; G.weatherForecast = Array(4).fill('sonnig'); hen.hunger = 40; G.activeOrders = [{ id: 2, product: 'ei', amount: 1, bonus: 50, title: 'y' }]; G.products.ei = 5; var report = scene.daySystem.advanceDay();`);
  const report = get(game, 'report');
  assert.strictEqual(report.income.wages, -240);
  assert.ok(report.income.helperCosts <= 0 && report.income.orders >= 50);
  assert.strictEqual(report.moneyAfter - report.moneyBefore, Object.values(report.income).reduce((a, b) => a + b, 0));

  assert.strictEqual(game.run(`scene.helperSystem.fire('stall')`), true);
  assert.strictEqual(game.run('scene.helperSystem.wages()'), 180);
  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, 'back.state.helpers'), { stall: false, sales: true, care: true });
});

test('Wetter-Vorsorge: Heu einfahren vor Regen, Tiere in den Stall vor Sturm', () => {
  const game = freshFarm();
  game.run(`scene.grid[7][1].landType = 'heuwiese'; build('huehnerstall'); var hen = addAnimal('huhn', 'f'); G.food.heu = 0;`);
  const setDay = (day, weather, tomorrow) => game.run(`G.day = ${day}; G.weather = '${weather}'; G.weatherForecast = ['${tomorrow}', 'sonnig', 'sonnig'];`);

  // Regen morgen, nicht eingefahren → nass
  setDay(5, 'sonnig', 'regen');
  assert.deepStrictEqual(get(game, '[scene.careSystem.canBringInHay(), scene.careSystem.canShelter()]'), [true, false]);
  setDay(6, 'regen', 'sonnig');
  assert.strictEqual(game.run('scene.careSystem.hayGetsWet()'), true);
  game.run('scene.economySystem.processLandIncome();');
  assert.strictEqual(game.run('G.food.heu'), 0);

  // Eingefahren → trocken
  setDay(5, 'sonnig', 'regen');
  assert.strictEqual(game.run('scene.careSystem.bringInHay()'), true);
  assert.strictEqual(game.run('scene.careSystem.bringInHay()'), false, 'nur einmal nötig');
  setDay(6, 'regen', 'sonnig');
  assert.strictEqual(game.run('scene.careSystem.hayGetsWet()'), false);
  game.run('scene.economySystem.processLandIncome();');
  assert.strictEqual(game.run('G.food.heu'), 10);
  setDay(7, 'regen', 'sonnig');
  assert.strictEqual(game.run('scene.careSystem.hayGetsWet()'), true, 'die Vorsorge gilt nur für einen Tag');

  // Sturm: ohne Stall erschrecken die Tiere
  game.run('G.prep = defaultPrep();');
  setDay(5, 'sonnig', 'schlecht');
  assert.deepStrictEqual(get(game, '[scene.careSystem.canShelter(), scene.careSystem.canBringInHay()]'), [true, true], 'Sturm macht das Heu auch nass');
  game.run('hen.happy = 80;');
  setDay(6, 'schlecht', 'sonnig');
  assert.strictEqual(game.run('scene.careSystem.processStorm()'), true);
  assert.strictEqual(game.run('hen.happy'), 70);

  setDay(5, 'sonnig', 'schlecht');
  game.run('hen.happy = 80;');
  assert.strictEqual(game.run('scene.careSystem.shelter()'), true);
  setDay(6, 'schlecht', 'sonnig');
  assert.strictEqual(game.run('scene.careSystem.processStorm()'), false);
  assert.strictEqual(game.run('hen.happy'), 80);

  // Einfacher Modus: weder nasses Heu noch Sturm-Schreck
  game.run('G.easy = true;');
  setDay(9, 'schlecht', 'schlecht');
  assert.deepStrictEqual(get(game, '[scene.careSystem.canBringInHay(), scene.careSystem.canShelter(), scene.careSystem.hayGetsWet(), scene.careSystem.stormScares()]'), [false, false, false, false]);
});

test('Gesundheit: krank werden, Folgen, Medizin, Tierarzt', () => {
  const game = freshFarm();
  game.run(`
    build('scheune'); build('huehnerstall'); build('pferdestall'); build('schweinestall'); var platz = build('reitplatz');
    var cow = addAnimal('kuh', 'f'), bull = addAnimal('kuh', 'm'), hen = addAnimal('huhn', 'f'), horse = addAnimal('pferd', 'f'), pig = addAnimal('schwein', 'f');
    for (const a of G.animals) { a.hunger = 100; a.happy = 90; }
    G.weather = 'sonnig'; scene.careSystem.sickChance = 1;
  `);
  // Zufall 0,01: gut versorgte Tiere bleiben gesund (0,4 %), vernachlässigte werden krank (2 %)
  withRandom(game, 0.01, 'var h = scene.careSystem.processHealth();');
  assert.deepStrictEqual(get(game, 'h'), { healed: [], sick: [] });
  game.run('hen.hunger = 10;');
  withRandom(game, 0.01, 'h = scene.careSystem.processHealth();');
  assert.deepStrictEqual(get(game, 'h.sick'), [game.run('hen.name')]);
  assert.strictEqual(game.run('hen.sick'), true);

  // Ein krankes Tier gibt nichts, arbeitet nicht, züchtet nicht
  game.run(`scene.careSystem.sickChance = 0; hen.sick = false; hen.hunger = 100; cow.sick = true; pig.sick = true; horse.sick = true; G.products.milch = 0;`);
  withRandom(game, 0, 'scene.animalSystem.processDailyUpdate();');
  assert.strictEqual(game.run('G.products.milch'), 0);
  assert.deepStrictEqual(get(game, `[scene.jobSystem.workers('schwein').length, scene.ridingSystem.isRidingHorse(horse), scene.ridingSystem.send(horse, platz), scene.animalSystem.breedPairs()]`), [0, false, false, 0]);
  assert.strictEqual(game.run('cow.happy'), 90, 'nach dem Tag: +5 für satt, −5 für krank');

  // Medizin kostet 25 €
  game.run('G.money = 30;');
  assert.strictEqual(game.run('scene.careSystem.cure(cow)'), true);
  assert.deepStrictEqual(get(game, '[cow.sick, G.money, G.stats.cured]'), [false, 5, 1]);
  assert.strictEqual(game.run('scene.careSystem.cure(pig)'), false, 'kein Geld');
  assert.strictEqual(game.run('scene.careSystem.cure(cow)'), false, 'gesunde Tiere brauchen nichts');
  game.run('cow.sick = true; G.money = 60;');
  assert.strictEqual(game.run('scene.careSystem.cureAll()'), 2, 'so viele, wie das Geld reicht');
  assert.strictEqual(game.run('scene.careSystem.sickAnimals().length'), 1);
  for (const a of ['cow', 'pig', 'horse']) game.run(`${a}.sick = false;`);
  withRandom(game, 0, 'G.products.milch = 0; scene.animalSystem.processDailyUpdate();');
  assert.ok(game.run('G.products.milch') > 0, 'gesund gibt die Kuh wieder Milch');

  // Tierarzt-Forschung: über Nacht gesund
  game.run(`pig.sick = true; G.research.completed.push('tierarzt'); h = scene.careSystem.processHealth();`);
  assert.deepStrictEqual(get(game, '[h.healed, pig.sick]'), [[game.run('pig.name')], false]);

  // Einfacher Modus: niemand wird krank
  game.run(`G.research.completed = []; G.easy = true; scene.careSystem.sickChance = 1;`);
  withRandom(game, 0, 'h = scene.careSystem.processHealth();');
  assert.deepStrictEqual(get(game, 'h.sick'), []);

  game.run(`G.easy = false; hen.sick = true; G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, 'back.state.animals.filter(a => a.sick).map(a => a.id)'), [game.run('hen.id')]);
});

test('Post: Geld, Tier und Ware an eine andere Farm auf dem Gerät schenken', () => {
  const game = gameWithOldStorage();
  loadIntoScene(game, 'slot_1', 'slot_1');
  assert.deepStrictEqual(get(game, 'scene.mailSystem.recipients().map(r => r.slotId)'), ['slot_2', 'slot_3']);

  game.run(`var m0 = G.money; var n0 = G.animals.length; var pet = G.animals[0]; var petInfo = { name: pet.name, type: pet.type, coat: pet.coat }; pet.bond = 55; G.products.ei = 10;`);
  assert.strictEqual(game.run(`scene.mailSystem.sendMoney('slot_2', 500)`), true);
  assert.strictEqual(game.run('G.money'), game.run('m0') - 500);
  assert.strictEqual(game.run(`scene.mailSystem.sendMoney('slot_2', 1e9)`), false, 'mehr als man hat');
  assert.strictEqual(game.run(`scene.mailSystem.sendMoney('slot_1', 100)`), false, 'nicht an sich selbst');
  assert.strictEqual(game.run(`scene.mailSystem.sendAnimal('slot_2', pet)`), true);
  assert.strictEqual(game.run('G.animals.length'), game.run('n0') - 1);
  assert.strictEqual(game.run(`scene.mailSystem.sendProduct('slot_2', 'ei', 4)`), true);
  assert.strictEqual(game.run(`scene.mailSystem.sendProduct('slot_2', 'ei', 99)`), false);
  assert.deepStrictEqual(get(game, '[G.products.ei, G.stats.giftsSent]'), [6, 3]);
  assertConsistent(game, 'nach dem Verschenken');
  assert.deepStrictEqual(get(game, `MailSystem.read('slot_2').map(g => [g.kind, g.from])`), [['money', 'moar gut'], ['animal', 'moar gut'], ['product', 'moar gut']]);

  // Die andere Farm nimmt an
  game.run(`
    SaveManager.restoreToGameState(SaveManager.load('slot_2')); G._activeSlot = 'slot_2';
    scene.grid = SaveManager.deserializeGrid(G._savedGrid); G._savedGrid = null; scene.buildingSystem.repairAnimalHomes();
    var money0 = G.money, xp0 = G.xp, eggs0 = G.products.ei, count0 = G.animals.length;
  `);
  assert.strictEqual(game.run('scene.mailSystem.inbox().length'), 3);
  assert.strictEqual(game.run('scene.mailSystem.accept(0)'), true);
  assert.deepStrictEqual(get(game, '[G.money - money0, G.xp - xp0, scene.mailSystem.inbox().length]'), [500, 0, 2]);

  // Das Tier braucht einen freien Stall
  game.run(`for (const row of scene.grid) for (const c of row) if (c.building && BUILDING_CONFIG[c.building.key].types.includes(petInfo.type)) c.building.constructing = true;`);
  assert.strictEqual(game.run('scene.mailSystem.accept(0)'), false, 'ohne freien Stall bleibt es im Briefkasten');
  assert.strictEqual(game.run('scene.mailSystem.inbox().length'), 2);
  game.run(`
    var spot = null; scene.grid.forEach((row, r) => row.forEach((c, col) => { if (!spot && c.type === 'empty') spot = [r, col]; }));
    var stallKey = Object.keys(BUILDING_CONFIG).find(k => BUILDING_CONFIG[k].types.includes(petInfo.type) && !BUILDING_CONFIG[k].isRiding);
    scene.buildingSystem.buildMode = { key: stallKey }; scene.buildingSystem.placeBuilding(spot[0], spot[1]);
    var stall = scene.grid[spot[0]][spot[1]].building; stall.constructing = false;
  `);
  assert.strictEqual(game.run('scene.mailSystem.accept(0)'), true);
  game.run('var arrived = G.animals[G.animals.length - 1];');
  assert.deepStrictEqual(get(game, '[arrived.name, arrived.type, arrived.coat, arrived.bond, arrived.buildingId === stall.id, G.animals.length - count0]'),
    [get(game, 'petInfo.name'), get(game, 'petInfo.type'), get(game, 'petInfo.coat'), 55, true, 1]);
  assert.strictEqual(game.run('scene.mailSystem.accept(0)'), true);
  assert.deepStrictEqual(get(game, '[G.products.ei - eggs0, scene.mailSystem.inbox().length]'), [4, 0]);
  assert.strictEqual(game.run('scene.mailSystem.accept(0)'), false);

  // Wird eine Farm gelöscht, verschwindet auch ihre Post; ohne Platz gibt es keine
  game.run(`scene.mailSystem.sendMoney('slot_3', 100); SaveManager.deleteSlot('slot_3');`);
  assert.deepStrictEqual(get(game, `MailSystem.read('slot_3')`), []);
  game.run('G._activeSlot = null;');
  assert.deepStrictEqual(get(game, 'scene.mailSystem.inbox()'), []);
});

test('Zeit von selbst und Rechen-Stufe: werden mit der Farm gespeichert', () => {
  const game = freshFarm();
  game.run(`G.autoDay = 60; G.learn.math = 'off'; G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, '[back.state.autoDay, back.state.learn.math]'), [60, 'off']);
  assert.strictEqual(get(game, `SaveManager.migrate({ state: { autoDay: 7 }, grid: [] }).state.autoDay`), 0, 'nur die drei festen Stufen');
  const old = gameWithOldStorage();
  const state = get(old, `SaveManager.migrate(SaveManager.load('autosave')).state`);
  assert.deepStrictEqual([state.autoDay, state.cafeMenu, state.shelf, state.helpers, state.prep],
    [0, 'drinks', {}, { stall: false, sales: false, care: false }, { hay: 0, shelter: 0 }], 'alte Farmen: alles wie bisher');
});

/* ─────────── Die Alm: zweites Gebiet ─────────── */

// Farm im vollen Raster (Farm + Alm): Startgebiet frei, sonst gesperrt
function farmWithAlm() {
  const game = loadGame();
  createScene(game, 8, 18);
  game.run(`resetGameState(); G.tutorial = defaultTutorial(true); scene.grid = createStartGrid(8, 18); G.money = 100000; G.level = 20; G.weather = 'sonnig';`);
  return game;
}

test('Die Alm: eigene Felder, ab Level 10; alte Farmen bekommen sie dazu', () => {
  const game = farmWithAlm();
  assert.strictEqual(game.run('scene.almSystem.exists()'), true);
  assert.deepStrictEqual(get(game, '[scene.almSystem.regionOf(11), scene.almSystem.regionOf(12), scene.almSystem.cheapestLand()]'), ['farm', 'alm', 800]);

  // Felder der Alm nur auf der Alm, Felder der Farm nur auf der Farm
  assert.strictEqual(game.run(`scene.economySystem.buyLand(0, 13, 'feld')`), false);
  assert.strictEqual(game.run(`scene.economySystem.buyLand(0, 0, 'almwiese')`), false);
  assert.strictEqual(game.run('G.money'), 100000, 'nichts abgebucht');
  game.run('G.level = 9;');
  assert.strictEqual(game.run(`scene.economySystem.buyLand(0, 13, 'almwiese')`), false, 'die Alm öffnet ab Level 10');
  assert.strictEqual(game.run('scene.almSystem.unlocked()'), false);
  game.run('G.level = 20;');
  assert.strictEqual(game.run(`scene.economySystem.buyLand(0, 13, 'almwiese')`), true);
  assert.deepStrictEqual(get(game, '[G.money, scene.grid[0][13].type, scene.grid[0][13].landType, scene.almSystem.ownedCount()]'), [99200, 'empty', 'almwiese', 1]);

  // Tiere im Stall auf der Alm geben 25 % mehr: 2 Milch × 1,25 = 2,5 → mit festem Zufall 3
  game.run(`
    scene.buildingSystem.buildMode = { key: 'scheune' }; scene.buildingSystem.placeBuilding(0, 13);
    var almBarn = scene.grid[0][13].building;
    scene.economySystem.buyLand(1, 3, 'gras'); scene.buildingSystem.buildMode = { key: 'scheune' }; scene.buildingSystem.placeBuilding(1, 3);
    var farmBarn = scene.grid[1][3].building;
    var up = scene.animalSystem.createAnimal('kuh', 'f'), down = scene.animalSystem.createAnimal('kuh', 'f');
    G.animals.push(up, down); scene.animalSystem.assignToBuilding(up, almBarn); scene.animalSystem.assignToBuilding(down, farmBarn);
  `);
  assert.deepStrictEqual(get(game, '[...scene.almSystem.almBuildingIds()]'), [game.run('almBarn.id')]);
  withRandom(game, 0, 'G.products.milch = 0; scene.animalSystem.processDailyUpdate();');
  assert.strictEqual(game.run('G.products.milch'), 2 + 3);

  // Kräuterwiese gibt Ware, Almhütte Geld, Gipfelkreuz Schönheit
  game.run(`scene.economySystem.buyLand(1, 13, 'kraeuter'); scene.economySystem.buyLand(2, 13, 'almhuette'); scene.economySystem.buyLand(3, 13, 'gipfel'); G.products.kraeuter = 0;`);
  const land = get(game, 'scene.economySystem.processLandIncome()');
  assert.deepStrictEqual([land.income, land.products], [150, { kraeuter: 4 }]);
  assert.strictEqual(game.run('G.products.kraeuter'), 4);
  assert.deepStrictEqual(get(game, '[scene.almSystem.landBeauty(), scene.jobSystem.beauty(), scene.jobSystem.visitorMult()]'), [10, 10, 1.1]);
  assert.strictEqual(game.run(`scene.orderSystem.possibleProducts().includes('kraeuter')`), true);
  assert.strictEqual(game.run(`scene.orderSystem.possibleProducts().includes('fisch')`), false, 'Fisch wird nie bestellt');
  assert.strictEqual(get(game, 'scene.albumSystem.badges()').find(b => b.id === 'alm').current, 4);

  // Im Tagesbericht steht, was die Alm gegeben hat
  game.run(`G.weatherForecast = Array(4).fill('sonnig'); var report = scene.daySystem.advanceDay();`);
  assert.deepStrictEqual(get(game, 'report.gathered'), { kraeuter: 4 });

  // Alte Farm (12 Spalten breit): die Alm kommt gesperrt dazu, alles andere bleibt
  const old = gameWithOldStorage();
  const before = get(old, `SaveManager.migrate(SaveManager.load('autosave')).grid`);
  const padded = get(old, `padGrid(SaveManager.deserializeGrid(SaveManager.migrate(SaveManager.load('autosave')).grid)).map(row => row.map(c => ({ type: c.type, key: c.building && c.building.key })))`);
  assert.deepStrictEqual(padded.map(r => r.length), Array(8).fill(18));
  assert.ok(padded.every(row => row.slice(12).every(c => c.type === 'locked')));
  assert.deepStrictEqual(padded.map(row => row.slice(0, 12).map(c => c.key)), before.map(row => row.map(c => c.building && c.building.key)));
});

test('Bergsee: einmal am Tag angeln', () => {
  const game = farmWithAlm();
  game.run(`scene.economySystem.buyLand(4, 14, 'bergsee'); var lake = scene.grid[4][14]; G.day = 5;`);
  assert.strictEqual(game.run('scene.almSystem.canFish(lake)'), true);
  assert.deepStrictEqual(get(game, 'scene.almSystem.lakesToFish()'), [{ row: 4, col: 14 }]);
  assert.strictEqual(game.run('scene.almSystem.fish(0, 0)'), null, 'kein See');

  withRandom(game, 0.99, 'var c1 = scene.almSystem.fish(4, 14);');
  assert.deepStrictEqual(get(game, '[c1, G.products.fisch, G.stats.fish, lake.fished]'), [{ amount: 3, big: false }, 3, 3, 5]);
  assert.strictEqual(game.run('scene.almSystem.fish(4, 14)'), null, 'heute schon geangelt');
  assert.strictEqual(game.run('scene.almSystem.canFish(lake)'), false);

  game.run('G.day = 6;');
  withRandom(game, 0, 'var c2 = scene.almSystem.fish(4, 14);');
  assert.deepStrictEqual(get(game, '[c2, G.products.fisch]'), [{ amount: 4, big: true }, 7], 'dicker Fang: 1 + 3');

  // Übersteht Speichern und Laden; ein bebauter See ist kein Angelplatz mehr
  game.run(`G._activeSlot = 'slot_1'; SaveManager.autoSave(scene.grid); var back = SaveManager.migrate(SaveManager.load('auto_slot_1'));`);
  assert.deepStrictEqual(get(game, '[back.grid[4][14].landType, back.grid[4][14].fished, back.state.stats.fish]'), ['bergsee', 6, 7]);
  assert.strictEqual(get(game, 'SaveManager.deserializeGrid(back.grid)[4][14].fished'), 6);
  game.run(`G.day = 7; scene.buildingSystem.buildMode = { key: 'beet' }; scene.buildingSystem.placeBuilding(4, 14);`);
  assert.strictEqual(game.run('scene.almSystem.canFish(scene.grid[4][14])'), false);
});

/* ─────────── Spieltest: ein Bot spielt wie ein Kind ─────────── */

// Ein Tag: Morgen-Runde, Aufträge, Ziele, Turnier, ab und zu kaufen, bauen, verkaufen
function botDay(game) {
  game.run(`(function () {
    scene.routineSystem.morningRound();
    scene.bedSystem.harvestAll();
    for (const bed of scene.bedSystem.beds()) {
      const crops = Object.keys(CROP_CONFIG).filter(k => !scene.bedSystem.plantBlocker(bed, k));
      if (crops.length) scene.bedSystem.plant(bed, crops[crops.length - 1]);
    }
    if (G.day % 2 === 0) { scene.careSystem.bringInHay(); scene.careSystem.shelter(); }
    if (G.day % 3 === 0) scene.careSystem.cureAll();
    if (G.day % 25 === 0) {
      const spot = scene.grid.flatMap((row, r) => row.map((c, col) => ({ c, r, col }))).find(x => x.c.type === 'empty');
      if (spot) scene.buildingSystem.buyBuilding(G.day % 50 === 0 ? 'futterspeicher' : 'beet', spot.r, spot.col);
      for (const key of Object.keys(HELPER_CONFIG)) { if (G.money > 5000) scene.helperSystem.hire(key); else scene.helperSystem.fire(key); }
      G.cafeMenu = Object.keys(CAFE_MENU)[(G.day / 25) % 4];
      G.shelf = G.day % 50 === 0 ? { ei: false } : {};
    }
    scene.animalSystem.petList(G.animals.filter((a, i) => i % 3 === G.day % 3));
    if (G.day % 13 === 0) {
      const spot = scene.grid.flatMap((row, r) => row.map((c, col) => ({ c, r, col }))).find(x => x.c.type === 'empty');
      const decor = Object.keys(DECOR_CONFIG).filter(k => DECOR_CONFIG[k].minLevel <= G.level && G.money >= DECOR_CONFIG[k].price * 4);
      if (spot && decor.length) scene.buildingSystem.buyBuilding(decor[decor.length - 1], spot.r, spot.col);
    }
    for (const o of [...G.availableOrders]) scene.orderSystem.acceptOrder(o.id);
    for (const o of [...G.activeOrders]) if (scene.orderSystem.canFulfill(o)) scene.orderSystem.fulfillOrder(o.id);
    for (const g of scene.goalSystem.getActive()) if (g.done) scene.goalSystem.claim(g.id);
    if (scene.tournamentSystem.isTournamentDay()) {
      for (const horse of scene.tournamentSystem.getHorses()) {
        for (const league of ['land', 'kreis', 'dorf']) if (scene.tournamentSystem.enter(horse, league)) break;
      }
    }
    for (const horse of scene.tournamentSystem.getHorses()) {
      const place = scene.ridingSystem.getFreePlaces()[0];
      if (place && !horse.ridingPlan && !horse._ridingToday) scene.ridingSystem.send(horse, place.building || place, { silent: true });
    }
    if (G.day % 5 === 0) {
      const types = Object.keys(ANIMAL_CONFIG).filter(t => ANIMAL_CONFIG[t].minLevel <= G.level && G.money >= ANIMAL_CONFIG[t].buyCost * 3);
      if (types.length) scene.animalSystem.buyAnimal(types[randInt(0, types.length - 1)], Math.random() < 0.5 ? 'f' : 'm');
    }
    if (G.day % 7 === 0) {
      for (const key of Object.keys(PROJECT_CONFIG)) scene.projectSystem.startUpgrade(key);
      for (const key of Object.keys(SERVICE_CONFIG)) scene.economySystem.startServiceUpgrade(key);
      scene.economySystem.startFarmhouseUpgrade();
    }
    if (G.day % 4 === 0 && scene.learnSystem.canAsk()) {
      const q = scene.learnSystem.makeQuestion();
      scene.learnSystem.answer(q, G.day % 8 === 0 ? q.answer : q.choices[0]);
    }
    if (G.day % 9 === 0) scene.animalSystem.sellBabies();
    if (G.day % 17 === 0) {
      const before = JSON.stringify([G.money, G.animals.map(a => a.id)]);
      scene.undoSystem.remember('alte Tiere verkauft');
      scene.animalSystem.sellOld();
      scene.animalSystem.sellAllProducts();
      scene.undoSystem.undo();
      if (JSON.stringify([G.money, G.animals.map(a => a.id)]) !== before) throw new Error('Rückgängig stellt den Stand nicht wieder her');
    }
    if (G.day % 11 === 0) scene.animalSystem.sellAllProducts();
    scene.daySystem.advanceDay();
    SaveManager.autoSave(scene.grid, { snapshot: true });
    scene.toasts.length = 0;
  })()`);
}

function assertBotState(game, label) {
  assertConsistent(game, label);
  const problems = get(game, `(function () {
    const out = [];
    const isNum = v => typeof v === 'number' && isFinite(v);
    if (G.money < 0) out.push('Geld ist negativ: ' + G.money);
    for (const [k, v] of Object.entries(G.stats)) if (!isNum(v) || v < 0) out.push('Statistik ' + k + ': ' + v);
    if (G.activeOrders.length > MAX_ACTIVE_ORDERS) out.push('zu viele Aufträge');
    if (G.retired.length > RETIRED_MAX) out.push('Gnadenhof zu lang');
    for (const a of G.animals) {
      if (!scene.albumSystem.has(a.type, a.coat)) out.push(a.name + ' fehlt im Album');
      if (!isNum(a.skill) || a.skill < 0 || a.skill > HORSE_SKILL_MAX) out.push(a.name + ' Können ' + a.skill);
      if (!isNum(a.bond) || a.bond < 0 || a.bond > BOND_MAX) out.push(a.name + ' Vertrauen ' + a.bond);
    }
    if (SaveManager.getHistory(G._activeSlot).length > HISTORY_DAYS) out.push('zu viele frühere Tage');
    for (const bed of scene.bedSystem.beds()) {
      if (bed.crop && !CROP_CONFIG[bed.crop]) out.push('Beet mit unbekannter Pflanze ' + bed.crop);
      if (bed.crop && !(bed.grown >= 0 && bed.grown <= CROP_CONFIG[bed.crop].days)) out.push('Beet-Wachstum ' + bed.grown);
    }
    if (!CAFE_MENU[G.cafeMenu]) out.push('unbekannte Speise ' + G.cafeMenu);
    return out;
  })()`);
  assert.deepStrictEqual(problems, [], `${label}: Bot-Zustand ist stimmig`);
  const saved = get(game, `SaveManager.load('auto_' + G._activeSlot)`);
  const again = get(game, `SaveManager.migrate(SaveManager.load('auto_' + G._activeSlot))`);
  assert.deepStrictEqual(again.state, saved.state, `${label}: Stand übersteht das Laden unverändert`);
}

test('Spieltest: Bot spielt 120 Tage auf jeder alten Farm', () => {
  for (const [storageId, slot] of [['autosave', 'slot_3'], ['slot_1', 'slot_1'], ['slot_2', 'slot_2'], ['slot_3', 'slot_3']]) {
    const game = gameWithOldStorage();
    loadIntoScene(game, storageId, slot);
    game.run('scene.goalSystem.init(); scene.eventSystem.chance = 0.5; scene.careSystem.sickChance = 3;');
    const start = get(game, '({ day: G.day, xp: G.xp, level: G.level })');
    for (let d = 1; d <= 120; d++) {
      botDay(game);
      if (d % 20 === 0) assertBotState(game, `${storageId}, Tag +${d}`);
    }
    const end = get(game, '({ day: G.day, xp: G.xp, level: G.level, earned: G.stats.earned })');
    assert.strictEqual(end.day, start.day + 120);
    assert.ok(end.xp > start.xp && end.level >= start.level, 'die Farm kommt voran');
    assert.ok(end.earned > 0);
  }
});

test('Spieltest: Bot spielt 200 Tage auf einer neuen Farm', () => {
  const game = freshFarm();
  game.run(`
    G.level = 1; G.xp = 0; G.money = 1000; G._activeSlot = 'slot_1';
    build('huehnerstall'); build('hundehuette');
    addAnimal('huhn', 'f'); addAnimal('huhn', 'm'); addAnimal('huhn', 'f');
    scene.goalSystem.init(); scene.eventSystem.chance = 0.5; scene.careSystem.sickChance = 3;
  `);
  for (let d = 1; d <= 200; d++) {
    botDay(game);
    if (d % 25 === 0) assertBotState(game, `neue Farm, Tag ${d}`);
  }
  assert.strictEqual(game.run('G.day'), 201);
  assert.ok(game.run('G.level') > 1, 'die Farm kommt voran');
  assert.ok(game.run('G.goals.done.length') >= 2, 'der Bot holt Ziele ab');
  assert.ok(game.run('G.stats.retired') > 0, 'nach 200 Tagen leben Tiere auf dem Gnadenhof');
  assert.ok(game.run('G.animals.length') < 150, 'die Herde wächst nicht ungebremst');
  assert.ok(game.run('G.stats.events') > 50 && game.run('G.stats.petted') > 100, 'Ereignisse und Streicheln kommen vor');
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

// Zum Schluss: Passen die Module zusammen? (eigener Lauf, siehe tests/modules.mjs)
const modules = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'modules.mjs')], { stdio: 'inherit' });
process.exit(failed || modules.status !== 0 ? 1 : 0);
