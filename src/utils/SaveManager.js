/* ══════════════════════════════════════
   SaveManager — localStorage Save/Load
   ══════════════════════════════════════ */

const SAVE_KEY = 'meineFarm_phaser';

// Game State — globales Objekt
const G = {
  money: 500,
  day: 1,
  xp: 0,
  level: 1,
  weather: 'sonnig',
  food: { heu: 10, getreide: 50, schrot: 15 },
  products: { ei: 0, milch: 0, wolle: 0, ziegenmilch: 0, lamawolle: 0, alpakawolle: 0 },
  animals: [],
  nextAnimalId: 1,
  totalBreeds: 0,
  hofladen: { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 },
  cafe: { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 },
  shop: { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 },
  research: { active: null, completed: [] },
  family: { hunger: 100, satisfaction: 100 },
  farmhouse: { level: 1, building: false, buildDaysLeft: 0, targetLevel: 0 },
  availableOrders: [],
  activeOrder: null,
  completedOrders: 0,
};

function saveGame(grid) {
  const data = {
    G: {
      money: G.money,
      day: G.day,
      xp: G.xp,
      level: G.level,
      weather: G.weather,
      food: { ...G.food },
      products: { ...G.products },
      animals: G.animals.map(a => ({ ...a })),
      nextAnimalId: G.nextAnimalId,
      totalBreeds: G.totalBreeds,
      hofladen: { ...G.hofladen },
      cafe: { ...G.cafe },
      shop: { ...G.shop },
      research: {
        active: G.research.active ? { ...G.research.active } : null,
        completed: [...G.research.completed],
      },
      family: { ...G.family },
      farmhouse: { ...G.farmhouse },
      availableOrders: G.availableOrders.map(o => ({ ...o })),
      activeOrder: G.activeOrder ? { ...G.activeOrder } : null,
      completedOrders: G.completedOrders,
    },
    grid: serializeGrid(grid),
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('Save failed:', e);
    return false;
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.error('Load failed:', e);
    return null;
  }
}

function serializeGrid(grid) {
  return grid.map(row => row.map(cell => ({
    type: cell.type,
    building: cell.building ? {
      key: cell.building.key,
      id: cell.building.id,
      level: cell.building.level,
      animals: cell.building.animals ? [...cell.building.animals] : [],
      constructing: cell.building.constructing || false,
      buildDaysLeft: cell.building.buildDaysLeft || 0,
    } : null,
  })));
}

function restoreGrid(savedGrid, grid) {
  for (let r = 0; r < savedGrid.length && r < grid.length; r++) {
    for (let c = 0; c < savedGrid[r].length && c < grid[r].length; c++) {
      grid[r][c].type = savedGrid[r][c].type;
      grid[r][c].building = savedGrid[r][c].building;
    }
  }
}
