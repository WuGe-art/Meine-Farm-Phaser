/* ══════════════════════════════════════
   FarmSetup — Startzustand einer Farm

   Reine Daten: Spielstand auf Anfang setzen und das Start-Raster bauen.
   ══════════════════════════════════════ */

import { defaultLearn, defaultRecords, defaultTutorial } from '../config/learn.js';
import { defaultHelpers, defaultPrep } from '../config/farmwork.js';
import { ALM_COLS, FARM_COLS } from '../config/alm.js';
import { G, defaultProducts, defaultProjects, defaultStats, defaultTrophies, defaultUpgradeState } from '../utils/SaveManager.js';

export const GRID_ROWS = 8;
export const GRID_COLS = FARM_COLS + ALM_COLS;   // links die Farm, rechts die Alm (src/config/alm.js)

export function resetGameState() {
  G.money = 1000;
  G.day = 1;
  G.xp = 0;
  G.level = 1;
  G.food = { heu: 20, getreide: 80, schrot: 25 };
  G.products = defaultProducts();
  G.animals = [];
  G.nextAnimalId = 1;
  G.totalBreeds = 0;
  G.weather = 'sonnig';
  G.weatherForecast = [];
  G.hofladen = defaultUpgradeState(0);
  G.cafe = defaultUpgradeState(0);
  G.shop = defaultUpgradeState(0);
  G.research = { active: null, completed: [] };
  G.farmhouse = defaultUpgradeState(1);
  G.availableOrders = [];
  G.activeOrders = [];
  G.completedOrders = 0;
  G.stats = defaultStats();
  G.album = [];
  G.retired = [];
  G.event = null;
  G.tutorial = defaultTutorial(false);   // neue Farm: mit Start-Hilfe
  G.easy = false;
  G.learn = defaultLearn();
  G.history = [];
  G.records = defaultRecords();
  G.cafeMenu = 'drinks';
  G.shelf = {};
  G.helpers = defaultHelpers();
  G.prep = defaultPrep();
  G.autoDay = 0;
  G.goals = null;
  G.projects = defaultProjects();
  G.trophies = defaultTrophies();
}

export function emptyCell(type, landType) {
  return { type, building: null, landType, sprites: {}, baseTile: null };
}

export function startBuilding(key, id) {
  return { key, id, animals: [], constructing: false, buildDaysLeft: 0 };
}

// Start-Raster: ein kleines freies Gebiet um das Farmhaus (Zeilen 2–4,
// Spalten 3–7), alles andere ist noch zu kaufen.
// 15 Felder, davon 3 bebaut → 12 freie Bauplätze.
export function createStartGrid(rows = GRID_ROWS, cols = GRID_COLS) {
  const grid = [];
  for (let row = 0; row < rows; row++) {
    grid[row] = [];
    for (let col = 0; col < cols; col++) {
      const isStart = row >= 2 && row <= 4 && col >= 3 && col <= 7;
      grid[row][col] = emptyCell(isStart ? 'empty' : 'locked', isStart ? 'gras' : null);
    }
  }
  const place = (row, col, building) => {
    grid[row][col].type = 'building';
    grid[row][col].building = building;
  };
  place(2, 4, startBuilding('farmhouse', 'farmhouse_1'));
  place(2, 6, startBuilding('huehnerstall', 'bldg_1'));   // Start-Ställe (leer)
  place(4, 4, startBuilding('hundehuette', 'bldg_2'));
  return grid;
}

// Ein geladenes (evtl. kleineres) Raster mit gesperrten Feldern auffüllen
export function padGrid(grid, rows = GRID_ROWS, cols = GRID_COLS) {
  while (grid.length < rows) grid.push([]);
  for (let row = 0; row < rows; row++) {
    if (!grid[row]) grid[row] = [];
    while (grid[row].length < cols) grid[row].push(emptyCell('locked', null));
  }
  return grid;
}
