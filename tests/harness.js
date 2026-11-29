/* ══════════════════════════════════════
   Test-Gerüst: lädt die Spielregeln ohne Browser und ohne Phaser.

   Die Spiel-Dateien sind einfache Skripte mit globalen Namen. Wir führen
   sie in derselben Reihenfolge wie index.html in einem eigenen Kontext aus
   und geben ihnen einen nachgebauten Browser-Speicher (localStorage).
   ══════════════════════════════════════ */

const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Spielregel-Dateien in Lade-Reihenfolge (ohne Phaser und ohne Szenen)
const RULE_FILES = [
  'src/utils/helpers.js',
  'src/config/animals.js',
  'src/config/buildings.js',
  'src/config/constants.js',
  'src/config/levels.js',
  'src/config/content.js',
  'src/config/life.js',
  'src/config/learn.js',
  'src/config/farmwork.js',
  'src/config/alm.js',
  'src/utils/SaveManager.js',
  'src/systems/FarmSetup.js',
  'src/systems/AnimalSystem.js',
  'src/systems/EconomySystem.js',
  'src/systems/BuildingSystem.js',
  'src/systems/WeatherSystem.js',
  'src/systems/ProgressionSystem.js',
  'src/systems/OrderSystem.js',
  'src/systems/ResearchSystem.js',
  'src/systems/RidingSystem.js',
  'src/systems/ProcessingSystem.js',
  'src/systems/ProjectSystem.js',
  'src/systems/TournamentSystem.js',
  'src/systems/GoalSystem.js',
  'src/systems/AlbumSystem.js',
  'src/systems/RoutineSystem.js',
  'src/systems/JobSystem.js',
  'src/systems/EventSystem.js',
  'src/systems/LearnSystem.js',
  'src/systems/TutorialSystem.js',
  'src/systems/UndoSystem.js',
  'src/systems/BedSystem.js',
  'src/systems/CareSystem.js',
  'src/systems/HelperSystem.js',
  'src/systems/MailSystem.js',
  'src/systems/AlmSystem.js',
  'src/systems/DaySystem.js',
];

function createStorage() {
  const data = new Map();
  return {
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: k => { data.delete(k); },
    clear: () => data.clear(),
    keys: () => [...data.keys()],
  };
}

// readFile(relPath) liefert den Quelltext — so lässt sich auch ein alter
// Code-Stand aus Git laden (siehe make-fixtures.js).
function loadGame({ files = RULE_FILES, readFile } = {}) {
  const read = readFile || (rel => fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  const storage = createStorage();
  const sandbox = { localStorage: storage, console: { log() {}, error() {}, warn() {} } };
  const ctx = vm.createContext(sandbox);
  for (const rel of files) {
    vm.runInContext(read(rel), ctx, { filename: rel });
  }
  const run = code => vm.runInContext(code, ctx);
  return { ctx, run, storage };
}

// Eine Szene ohne Anzeige: Raster + Systeme, Meldungen werden gesammelt
function createScene(game, rows = 8, cols = 12) {
  game.run(`
    var scene = {
      GRID_ROWS: ${rows}, GRID_COLS: ${cols},
      grid: [],
      toasts: [],
      showToast(m) { this.toasts.push(m); },
      renderAllTiles() {}, renderTile() {}, updateHUD() {},
      clearHighlights() {}, highlightAvailableTiles() {}, highlightMoveTargets() {},
    };
    scene.daySystem = new DaySystem(scene);
    scene.buildingSystem = new BuildingSystem(scene);
    scene.animalSystem = new AnimalSystem(scene);
    scene.economySystem = new EconomySystem(scene);
    scene.weatherSystem = new WeatherSystem(scene);
    scene.progressionSystem = new ProgressionSystem(scene);
    scene.orderSystem = new OrderSystem(scene);
    scene.researchSystem = new ResearchSystem(scene);
    scene.ridingSystem = new RidingSystem(scene);
    scene.processingSystem = new ProcessingSystem(scene);
    scene.projectSystem = new ProjectSystem(scene);
    scene.tournamentSystem = new TournamentSystem(scene);
    scene.goalSystem = new GoalSystem(scene);
    scene.albumSystem = new AlbumSystem(scene);
    scene.routineSystem = new RoutineSystem(scene);
    scene.jobSystem = new JobSystem(scene);
    scene.eventSystem = new EventSystem(scene);
    scene.eventSystem.chance = 0;   // Tests schalten Ereignisse gezielt ein
    scene.learnSystem = new LearnSystem(scene);
    scene.tutorialSystem = new TutorialSystem(scene);
    scene.undoSystem = new UndoSystem(scene);
    scene.bedSystem = new BedSystem(scene);
    scene.careSystem = new CareSystem(scene);
    scene.careSystem.sickChance = 0;   // Tests schalten Krankheiten gezielt ein
    scene.helperSystem = new HelperSystem(scene);
    scene.mailSystem = new MailSystem(scene);
    scene.almSystem = new AlmSystem(scene);
    scene;
  `);
}

module.exports = { loadGame, createScene, createStorage, ROOT, RULE_FILES };
