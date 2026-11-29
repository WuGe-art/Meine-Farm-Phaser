/* ══════════════════════════════════════
   Test-Gerüst: lädt die Spielregeln ohne Browser und ohne Phaser.

   Die Spiel-Dateien sind Module. Für die Tests nehmen wir ihnen die
   „import"- und „export"-Angaben weg und führen sie in der Reihenfolge
   von src/all.js in einem gemeinsamen Kontext aus — so kommen die Tests
   an jeden Namen heran. Dazu gibt es einen nachgebauten Browser-Speicher
   (localStorage). Ob die Module selbst zusammenpassen, prüft tests/modules.mjs.
   ══════════════════════════════════════ */

const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Spielregel-Dateien in Lade-Reihenfolge: alles aus src/all.js, was Regeln
// oder Daten enthält (ohne Phaser, ohne Zeichnungen, Fenster und Szenen)
const RULE_FILES = [...fs.readFileSync(path.join(ROOT, 'src/all.js'), 'utf8').matchAll(/^export \* from '\.\/([^']+)';/gm)]
  .map(match => 'src/' + match[1])
  .filter(file => /^src\/(utils|config|systems)\//.test(file) && file !== 'src/config/version.js');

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

// Aus einem Modul wieder ein einfaches Skript machen
function asScript(source) {
  return source.replace(/^import .*$/gm, '').replace(/^export /gm, '');
}

// readFile(relPath) liefert den Quelltext — so lässt sich auch ein alter
// Code-Stand aus Git laden (siehe make-fixtures.js).
function loadGame({ files = RULE_FILES, readFile } = {}) {
  const read = readFile || (rel => fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  const storage = createStorage();
  const sandbox = { localStorage: storage, console: { log() {}, error() {}, warn() {} } };
  const ctx = vm.createContext(sandbox);
  for (const rel of files) {
    vm.runInContext(asScript(read(rel)), ctx, { filename: rel });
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
