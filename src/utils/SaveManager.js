/* ══════════════════════════════════════
   SaveManager — Speichern & Laden

   Slots:
   - 'autosave'     — Automatisch nach jedem Tag
   - 'slot_1'       — Manueller Slot 1
   - 'slot_2'       — Manueller Slot 2
   - 'slot_3'       — Manueller Slot 3
   ══════════════════════════════════════ */

const SAVE_PREFIX = 'meineFarm_';
const SAVE_SLOTS = ['autosave', 'slot_1', 'slot_2', 'slot_3'];

// Game State — globales Objekt
const G = {
  money: 1000,
  day: 1,
  xp: 0,
  level: 1,
  weather: 'sonnig',
  weatherForecast: [],
  food: { heu: 20, getreide: 80, schrot: 25 },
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

class SaveManager {

  // ─── Speichern ───
  static save(slotId, grid, slotName) {
    if (!SAVE_SLOTS.includes(slotId)) {
      console.error('Ungültiger Slot:', slotId);
      return false;
    }

    const data = {
      version: 3,
      slotId: slotId,
      slotName: slotName || SaveManager.generateSlotName(),
      savedAt: new Date().toISOString(),

      // Game State — Deep Copy
      state: {
        money: G.money,
        day: G.day,
        xp: G.xp,
        level: G.level,
        food: { ...G.food },
        products: { ...G.products },
        animals: G.animals.map(a => ({ ...a })),
        nextAnimalId: G.nextAnimalId,
        totalBreeds: G.totalBreeds || 0,
        weather: G.weather,
        weatherForecast: G.weatherForecast ? [...G.weatherForecast] : [],
        hofladen: G.hofladen ? { ...G.hofladen } : { level: 0, building: false, buildDaysLeft: 0 },
        cafe: G.cafe ? { ...G.cafe } : { level: 0, building: false, buildDaysLeft: 0 },
        shop: G.shop ? { ...G.shop } : { level: 0, building: false, buildDaysLeft: 0 },
        research: G.research ? { active: G.research.active ? { ...G.research.active } : null, completed: [...(G.research.completed || [])] } : { active: null, completed: [] },
        family: G.family ? { ...G.family } : { hunger: 100, satisfaction: 100 },
        farmhouse: G.farmhouse ? { ...G.farmhouse } : { level: 1, building: false, buildDaysLeft: 0 },
        availableOrders: G.availableOrders ? G.availableOrders.map(o => ({ ...o })) : [],
        activeOrder: G.activeOrder ? { ...G.activeOrder } : null,
        completedOrders: G.completedOrders || 0,
      },

      // Grid — serialisiert
      grid: SaveManager.serializeGrid(grid),

      // Meta für Slot-Anzeige
      meta: {
        day: G.day,
        money: Math.round(G.money),
        animalCount: G.animals.length,
        animalTypes: new Set(G.animals.map(a => a.type)).size,
        level: G.level,
        levelTitle: SaveManager.getLevelTitle(G.level),
      }
    };

    try {
      const json = JSON.stringify(data);
      localStorage.setItem(SAVE_PREFIX + slotId, json);
      console.log(`Saved to ${slotId}: ${(json.length / 1024).toFixed(1)} KB`);
      return true;
    } catch (e) {
      console.error('Save failed:', e);
      if (e.name === 'QuotaExceededError' && slotId !== 'autosave') {
        localStorage.removeItem(SAVE_PREFIX + 'autosave');
        try {
          localStorage.setItem(SAVE_PREFIX + slotId, JSON.stringify(data));
          return true;
        } catch (e2) {
          return false;
        }
      }
      return false;
    }
  }

  // ─── Laden ───
  static load(slotId) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + slotId);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data;
    } catch (e) {
      console.error('Load failed:', e);
      return null;
    }
  }

  // ─── Save in Game State übernehmen ───
  static restoreState(saveData) {
    if (!saveData || !saveData.state) return false;

    const s = saveData.state;

    G.money = s.money || 1000;
    G.day = s.day || 1;
    G.xp = s.xp || 0;
    G.level = s.level || 1;
    G.food = s.food || {};
    if (G.food.heu === undefined) G.food.heu = 20;
    if (G.food.getreide === undefined) G.food.getreide = 80;
    if (G.food.schrot === undefined) G.food.schrot = 25;
    G.products = s.products || { ei: 0, milch: 0, wolle: 0, ziegenmilch: 0, lamawolle: 0, alpakawolle: 0 };
    G.animals = s.animals || [];
    G.nextAnimalId = s.nextAnimalId || (G.animals.length > 0 ? Math.max(...G.animals.map(a => a.id)) + 1 : 1);
    G.totalBreeds = s.totalBreeds || 0;
    G.weather = s.weather || 'sonnig';
    G.weatherForecast = s.weatherForecast || [];
    G.hofladen = s.hofladen || { level: 0, building: false, buildDaysLeft: 0 };
    G.cafe = s.cafe || { level: 0, building: false, buildDaysLeft: 0 };
    G.shop = s.shop || { level: 0, building: false, buildDaysLeft: 0 };
    G.research = s.research || { active: null, completed: [] };
    G.family = s.family || { hunger: 100, satisfaction: 100 };
    G.farmhouse = s.farmhouse || { level: 1, building: false, buildDaysLeft: 0 };
    G.availableOrders = s.availableOrders || [];
    G.activeOrder = s.activeOrder || null;
    G.completedOrders = s.completedOrders || 0;

    return true;
  }

  // ─── Grid serialisieren ───
  static serializeGrid(grid) {
    if (!grid) return null;
    return grid.map(row => row.map(cell => {
      if (!cell) return null;
      return {
        type: cell.type || 'empty',
        building: cell.building ? {
          key: cell.building.key,
          id: cell.building.id,
          level: cell.building.level,
          animals: cell.building.animals ? [...cell.building.animals] : [],
          constructing: cell.building.constructing || false,
          buildDaysLeft: cell.building.buildDaysLeft || 0,
        } : null,
        farmhouseSection: cell.farmhouseSection || null,
      };
    }));
  }

  // ─── Grid deserialisieren ───
  static deserializeGrid(savedGrid) {
    if (!savedGrid) return null;
    return savedGrid.map(row => row.map(cell => {
      if (!cell) return { type: 'empty', building: null, sprites: {}, baseTile: null };
      return {
        type: cell.type || 'empty',
        building: cell.building ? { ...cell.building } : null,
        farmhouseSection: cell.farmhouseSection || null,
        sprites: {},
        baseTile: null,
      };
    }));
  }

  // ─── Slot löschen ───
  static deleteSlot(slotId) {
    localStorage.removeItem(SAVE_PREFIX + slotId);
  }

  // ─── Alle Slot-Infos für Menü ───
  static getSlotInfos() {
    const infos = [];
    for (const slotId of SAVE_SLOTS) {
      const data = SaveManager.load(slotId);
      if (data && data.meta) {
        infos.push({
          slotId,
          slotName: data.slotName || slotId,
          savedAt: data.savedAt,
          meta: data.meta,
          exists: true,
        });
      } else {
        infos.push({
          slotId,
          slotName: null,
          savedAt: null,
          meta: null,
          exists: false,
        });
      }
    }
    return infos;
  }

  // ─── Hat irgendein Save? ───
  static hasAnySave() {
    return SAVE_SLOTS.some(id => localStorage.getItem(SAVE_PREFIX + id) !== null);
  }

  // ─── Auto-Save ───
  static autoSave(grid) {
    return SaveManager.save('autosave', grid, '⏰ Autosave');
  }

  // ─── Slot-Name generieren ───
  static generateSlotName() {
    const now = new Date();
    return `Tag ${G.day} — ${now.toLocaleDateString('de-DE')} ${now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
  }

  // ─── Level-Titel (für Meta-Anzeige) ───
  static getLevelTitle(level) {
    const titles = {
      1: 'Anfänger', 2: 'Lehrling', 3: 'Bauer', 4: 'Schäfer', 5: 'Pferdeflüsterer',
      6: 'Hirte', 7: 'Tierfreund', 8: 'Zoohalter', 9: 'Meisterbauer', 10: 'Farmlegende',
      11: 'Meisterfarmerin', 12: 'Diamantbauer', 13: 'Champion', 14: 'Weltbauer', 15: 'Legende',
    };
    return titles[level] || `Level ${level}`;
  }

  // ─── Migration: alte Saves (v2) → v3 ───
  static migrateOldSave() {
    try {
      const raw = localStorage.getItem('meineFarm_phaser');
      if (!raw) return false;
      const old = JSON.parse(raw);
      if (!old || !old.G) return false;

      // Baue v3-Format
      const fakeG = old.G;
      // Temporär G überschreiben für save()
      Object.assign(G, fakeG);
      if (!G.weatherForecast) G.weatherForecast = [];

      // Als Autosave speichern
      const grid = old.grid || null;
      const data = {
        version: 3,
        slotId: 'autosave',
        slotName: '⏰ Migriert',
        savedAt: new Date().toISOString(),
        state: JSON.parse(JSON.stringify(G)),
        grid: grid,
        meta: {
          day: G.day,
          money: Math.round(G.money),
          animalCount: G.animals ? G.animals.length : 0,
          animalTypes: G.animals ? new Set(G.animals.map(a => a.type)).size : 0,
          level: G.level,
          levelTitle: SaveManager.getLevelTitle(G.level),
        }
      };
      localStorage.setItem(SAVE_PREFIX + 'autosave', JSON.stringify(data));

      // Alten Key entfernen
      localStorage.removeItem('meineFarm_phaser');
      console.log('Migrated old save to autosave slot');
      return true;
    } catch (e) {
      console.error('Migration failed:', e);
      return false;
    }
  }
}
