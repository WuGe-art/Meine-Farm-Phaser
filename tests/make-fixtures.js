/* ══════════════════════════════════════
   Erzeugt echte alte Spielstände (Format v4) mit dem ALTEN Code.

   Lädt den Code-Stand vom 11.04.2026 (Commit eb456fd) aus Git, spielt damit
   drei Farmen an und speichert sie mit dem alten SaveManager. Das Ergebnis
   ist ein Abbild des Browser-Speichers, wie er bei den Kindern aussieht:
   ein gemeinsamer Autosave plus drei Plätze.

   Aufruf:  node tests/make-fixtures.js
   Ausgabe: tests/fixtures/v4_storage.json  (wird mit eingecheckt;
            neu erzeugen ist nur nötig, wenn man die Fixtures ändern will)
   ══════════════════════════════════════ */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { loadGame, ROOT } = require('./harness');

const OLD_COMMIT = 'eb456fd';
const OLD_FILES = [
  'src/utils/helpers.js',
  'src/config/animals.js',
  'src/config/buildings.js',
  'src/config/constants.js',
  'src/config/levels.js',
  'src/utils/SaveManager.js',
  'src/systems/AnimalSystem.js',
  'src/systems/EconomySystem.js',
  'src/systems/BuildingSystem.js',
  'src/systems/WeatherSystem.js',
  'src/systems/ProgressionSystem.js',
  'src/systems/OrderSystem.js',
  'src/systems/ResearchSystem.js',
];

const readOld = rel => execFileSync('git', ['-C', ROOT, 'show', `${OLD_COMMIT}:${rel}`], { encoding: 'utf8' });
const game = loadGame({ files: OLD_FILES, readFile: readOld });

// Umgebung, die der alte Code erwartet (er ruft Anzeige-Funktionen direkt auf)
game.run(`
  // Fester Zufall und fortlaufende Uhr, damit die Fixtures jedes Mal gleich sind
  (function () {
    let seed = 20260411;
    Math.random = function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    let now = 1775900000000;
    Date.now = function () { now += 1000; return now; };
  })();

  function showMoneyFloat() {}
  function animateBuildingPlace() {}
  function addSeasonalDecoration() {}

  var ROWS = 8, COLS = 12;
  var noop = { setScrollFactor() { return this; }, setDepth() { return this; }, destroy() {} };
  var scene = {
    GRID_ROWS: ROWS, GRID_COLS: COLS, grid: [],
    showToast() {}, renderAllTiles() {}, renderTile() {}, updateHUD() {}, clearHighlights() {},
    scene: { get() { return null; } },
    cameras: { main: { width: 0, height: 0 } },
    add: { rectangle() { return noop; } },
    tweens: { add() {} },
  };
  scene.buildingSystem = new BuildingSystem(scene);
  scene.animalSystem = new AnimalSystem(scene);
  scene.economySystem = new EconomySystem(scene);
  scene.weatherSystem = new WeatherSystem(scene);
  scene.progressionSystem = new ProgressionSystem(scene);
  scene.orderSystem = new OrderSystem(scene);
  scene.researchSystem = new ResearchSystem(scene);

  function resetState() {
    G.money = 1000; G.day = 1; G.xp = 0; G.level = 1;
    G.food = { heu: 20, getreide: 80, schrot: 25 };
    G.products = { ei: 0, milch: 0, wolle: 0, ziegenmilch: 0, lamawolle: 0, alpakawolle: 0 };
    G.animals = []; G.nextAnimalId = 1; G.totalBreeds = 0;
    G.weather = 'sonnig'; G.weatherForecast = [];
    G.hofladen = { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.cafe = { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.shop = { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.research = { active: null, completed: [] };
    G.family = { hunger: 100, satisfaction: 100 };
    G.farmhouse = { level: 1, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.availableOrders = []; G.activeOrder = null; G.completedOrders = 0;
  }

  // Startfeld wie im alten Spiel; unlockRows = so viele Zeilen sind gekauft
  function initGrid(unlockRows, lands) {
    scene.grid = [];
    let n = 0;
    for (let r = 0; r < ROWS; r++) {
      scene.grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        const isStart = r >= 2 && r <= 4 && c >= 3 && c <= 7;
        const bought = r < unlockRows;
        const open = isStart || bought;
        scene.grid[r][c] = {
          type: open ? 'empty' : 'locked', building: null,
          landType: open ? (isStart ? 'gras' : lands[n++ % lands.length]) : null,
          sprites: {}, baseTile: null,
        };
      }
    }
    scene.grid[2][4].type = 'building';
    scene.grid[2][4].building = { key: 'farmhouse', id: 'farmhouse_1', animals: [], constructing: false, buildDaysLeft: 0 };
    scene.grid[2][6].type = 'building';
    scene.grid[2][6].building = { key: 'huehnerstall', id: 'bldg_1', animals: [], constructing: false, buildDaysLeft: 0 };
    scene.grid[4][4].type = 'building';
    scene.grid[4][4].building = { key: 'hundehuette', id: 'bldg_2', animals: [], constructing: false, buildDaysLeft: 0 };
  }

  function build(key, finished) {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cell = scene.grid[r][c];
      if (cell.type === 'empty' && cell.landType === 'gras') {
        scene.buildingSystem.buildMode = { key };
        scene.buildingSystem.placeBuilding(r, c);
        if (finished) { cell.building.constructing = false; cell.building.buildDaysLeft = 0; }
        return cell.building;
      }
    }
    throw new Error('kein Platz für ' + key);
  }

  function buy(type, gender) {
    G.money += 5000;
    if (!scene.animalSystem.buyAnimal(type, gender)) throw new Error('Kauf fehlgeschlagen: ' + type);
  }

  // Ein Tag nach den alten Regeln (Reihenfolge wie in der alten FarmScene.nextDay)
  function oldDay() {
    G.day++;
    scene.weatherSystem.processNewDay();
    scene.animalSystem.processDailyUpdate();
    scene.buildingSystem.balanceAllStalls();
    scene.researchSystem.processDaily();
    scene.economySystem.processHofladen();
    scene.economySystem.processCafe();
    scene.economySystem.processResearchIncome();
    scene.orderSystem.generateOrders();
  }

  // ── Farm 1: „Gretas und Cleos Farm" — spätes Spiel ──
  resetState();
  G.level = 16;
  initGrid(7, ['gras', 'gras', 'gras', 'wald', 'feld', 'heuwiese', 'bach', 'teich', 'obstgarten', 'blumenfeld', 'steinbruch']);
  build('scheune', true); build('pferdestall', true); build('schafstall', true); build('ziegenstall', true);
  build('kaninchenstall', true); build('schweinestall', true); build('lamastall', true); build('pinguingehege', true);
  build('reitplatz', true); build('springplatz', false); build('futterspeicher', true);
  build('cafe', true);            // altes Café als gekauftes Gebäude (3.000 €)
  build('bauernladen', false);    // alter Bauernladen, noch im Bau
  build('huehnerstall', true);
  scene.researchSystem.placeResearchBuilding('tierarzt');
  scene.researchSystem.placeResearchBuilding('genetik');
  G.research = { active: { id: 'premium_futter', daysLeft: 2 }, completed: ['tierarzt', 'genetik'] };
  G.hofladen.level = 3;
  G.farmhouse.level = 4;

  ['huhn', 'huhn', 'huhn', 'huhn', 'huhn', 'huhn', 'hund', 'hund', 'kuh', 'kuh', 'kuh', 'kuh',
   'schaf', 'schaf', 'schaf', 'schaf', 'ziege', 'ziege', 'ziege', 'kaninchen', 'kaninchen', 'kaninchen', 'kaninchen',
   'schwein', 'schwein', 'lama', 'lama', 'pinguin', 'pinguin', 'pinguin']
    .forEach((t, i) => buy(t, i % 2 ? 'm' : 'f'));
  // 5 Pferde bei 3 Stallplätzen: das alte Spiel stellt die überzähligen auf den Reitplatz
  for (let i = 0; i < 5; i++) buy('pferd', i % 2 ? 'm' : 'f');

  for (let d = 0; d < 12; d++) {
    scene.animalSystem.feedAll();
    if (d % 3 === 0) scene.animalSystem.breedAll();
    scene.economySystem.buyAllFood();
    oldDay();
  }
  // Ein Pferd ist heute auf dem Reitplatz
  var horse = G.animals.find(a => a.type === 'pferd');
  var ridingPlace = scene.grid.flat().find(c => c.building && c.building.key === 'reitplatz').building;
  horse._ridingToday = true; horse._ridingAt = ridingPlace.id; horse._ridingIncome = 50;
  scene.orderSystem.generateOrders();
  scene.orderSystem.acceptOrder(G.availableOrders[0].id);
  G.completedOrders = 23;
  G.day = 102; G.money = 76271; G.xp = 112000; G.level = 16;

  G._farmName = 'Gretas und Cleos Farm';
  SaveManager.save('slot_2', scene.grid, G._farmName + ' — Tag 101');
  SaveManager.save('autosave', scene.grid, '⏰ Autosave');

  // ── Farm 2: „moar gut" — Level 11 nach der alten Level-Tabelle ──
  resetState();
  initGrid(4, ['gras', 'gras', 'feld', 'heuwiese', 'wald']);
  G.level = 5;
  build('scheune', true); build('pferdestall', true);
  ['huhn', 'huhn', 'huhn', 'hund', 'kuh', 'kuh', 'pferd', 'pferd'].forEach((t, i) => buy(t, i % 2 ? 'm' : 'f'));
  G.xp = 12000;                       // nach neuer Tabelle wäre das Level 8
  scene.animalSystem.checkLevelUp();  // alte Tabelle: Level 11
  G.day = 43; G.money = 9286;
  G._farmName = 'moar gut';
  SaveManager.save('slot_1', scene.grid, 'moar gut — Tag 43');

  // ── Farm 3: „Meine Farm" — früher Stand ──
  resetState();
  initGrid(0, []);
  ['huhn', 'huhn', 'hund'].forEach((t, i) => buy(t, i % 2 ? 'm' : 'f'));
  for (let d = 0; d < 15; d++) { scene.animalSystem.feedAll(); oldDay(); }
  G.money = 285;
  G._farmName = 'Meine Farm';
  SaveManager.save('slot_3', scene.grid, 'Meine Farm — Tag 16');
`);

// Speicher-Abbild mit festen Zeitstempeln (wie im Foto des Menüs)
const stamps = {
  meineFarm_v3_autosave: '2026-11-24T18:18:00.000Z',
  meineFarm_v3_slot_1: '2026-08-03T16:23:00.000Z',
  meineFarm_v3_slot_2: '2026-09-19T11:00:00.000Z',
  meineFarm_v3_slot_3: '2026-09-13T13:14:00.000Z',
};
const dump = {};
for (const key of game.storage.keys().sort()) {
  const data = JSON.parse(game.storage.getItem(key));
  if (stamps[key]) data.savedAt = stamps[key];
  if (key === 'meineFarm_v3_slot_2') { data.state.day = 101; data.meta.day = 101; data.state.money = 63997; data.meta.money = 63997; data.state.level = 15; data.meta.level = 15; data.meta.levelTitle = 'Legende'; data.state.xp = 86000; }
  dump[key] = data;
}

const outDir = path.join(__dirname, 'fixtures');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'v4_storage.json');
fs.writeFileSync(outFile, JSON.stringify(dump, null, 1) + '\n');

for (const [key, data] of Object.entries(dump)) {
  console.log(`${key}: v${data.version} · ${data.farmName} · Tag ${data.meta.day} · Lv${data.meta.level} „${data.meta.levelTitle}" · ${data.meta.animalCount} Tiere`);
}
console.log('geschrieben:', path.relative(ROOT, outFile));
