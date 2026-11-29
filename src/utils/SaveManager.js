/* ══════════════════════════════════════
   SaveManager — Speichern & Laden (Format v11)

   Jede Farm hat einen festen Platz (slot_1 bis slot_3) mit zwei Ständen:
   - 'slot_N'       — von Hand gespeichert (💾)
   - 'auto_slot_N'  — automatisch nach jedem Tag
   Das Menü lädt immer den neueren der beiden.

   Weitere Schlüssel:
   - 'autosave'     — alter, gemeinsamer Autosave (Format v4). Wird nie
                      gelöscht; neue Autosaves gehen in 'auto_slot_N'.
   - 'trash_slot_N' — letzter überschriebener oder gelöschter Stand
   - 'days_slot_N'  — der Morgen der letzten HISTORY_DAYS Spieltage
                      („Frühere Tage" im Menü)
   ══════════════════════════════════════ */

import { clamp } from './helpers.js';
import { ANIMAL_CONFIG, FOOD_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { LAND_CONFIG, WEATHER_TYPES } from '../config/constants.js';
import { CAFE_LEVELS, FARMHOUSE_LEVELS, HOFLADEN_LEVELS, LEVELS, RESEARCH_CONFIG, SHOP_LEVELS, getLevelTitleText, levelForXp } from '../config/levels.js';
import { ANIMAL_COATS, HORSE_SKILL_MAX, MAX_ACTIVE_ORDERS, PROJECT_CONFIG, RETIRED_MAX, TOURNAMENT_LEAGUES, coatsOfRarity, getCoat } from '../config/content.js';
import { BOND_MAX, EVENT_INFO } from '../config/life.js';
import { HISTORY_LENGTH, MATH_LEVELS, TUTORIAL_STEPS, defaultLearn, defaultRecords, defaultTutorial } from '../config/learn.js';
import { AUTO_DAY_OPTIONS, CAFE_MENU, CROP_CONFIG, defaultHelpers, defaultPrep } from '../config/farmwork.js';

export const SAVE_PREFIX = 'meineFarm_v3_';
export const SAVE_PREFIX_OLD = 'meineFarm_';
export const SAVE_VERSION = 11;
export const HISTORY_DAYS = 5;
export const FARM_SLOTS = ['slot_1', 'slot_2', 'slot_3'];
export const LEGACY_AUTOSAVE = 'autosave';
export const SAVE_SLOTS = [LEGACY_AUTOSAVE, ...FARM_SLOTS, ...FARM_SLOTS.map(s => 'auto_' + s)];
export const LEGACY_ADOPTED_KEY = SAVE_PREFIX + 'autosave_adopted';
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export function defaultUpgradeState(level) {
  return { level: level || 0, building: false, buildDaysLeft: 0, targetLevel: 0 };
}

export function defaultProducts() {
  const p = {};
  for (const key of Object.keys(PRODUCT_CONFIG)) p[key] = 0;
  return p;
}

// Zähler für Ziele und Statistik
export function defaultStats() {
  return { earned: 0, babies: 0, specialBorn: 0, processed: 0, tournaments: 0, tournamentsWon: 0, retired: 0, petted: 0, events: 0, truffles: 0, soldByHand: 0, mathSolved: 0, harvested: 0, cured: 0, giftsSent: 0, fish: 0 };
}

export function defaultProjects() {
  const p = {};
  for (const key of Object.keys(PROJECT_CONFIG)) p[key] = defaultUpgradeState(0);
  return p;
}

// Schleifen je Liga: [Gold, Silber, Bronze]
export function defaultTrophies() {
  const t = {};
  for (const key of Object.keys(TOURNAMENT_LEAGUES)) t[key] = [0, 0, 0];
  return t;
}

// Game State — globales Objekt
export const G = {
  money: 1000,
  day: 1,
  xp: 0,
  level: 1,
  weather: 'sonnig',
  weatherForecast: [],
  food: { heu: 20, getreide: 80, schrot: 25 },
  products: defaultProducts(),
  animals: [],
  nextAnimalId: 1,
  totalBreeds: 0,
  hofladen: defaultUpgradeState(0),
  cafe: defaultUpgradeState(0),
  shop: defaultUpgradeState(0),
  research: { active: null, completed: [] },
  farmhouse: defaultUpgradeState(1),
  availableOrders: [],
  activeOrders: [],
  completedOrders: 0,
  stats: defaultStats(),
  album: [],                      // entdeckte Fellfarben, z. B. 'kuh:braun'
  retired: [],                    // Tiere auf dem Gnadenhof
  event: null,                    // Ereignis des Tages: { id, day }
  tutorial: defaultTutorial(true), // Start-Hilfe: { step, done }
  easy: false,                    // einfacher Modus: Tiere werden nicht hungrig
  learn: defaultLearn(),          // Lern-Extras
  history: [],                    // Geldverlauf: [{ day, money, income }]
  records: defaultRecords(),      // Rekorde
  cafeMenu: 'drinks',             // Speisekarte des Cafés
  shelf: {},                      // Laden-Regal: { ei: false } = wird nicht verkauft
  helpers: defaultHelpers(),      // eingestellte Helfer
  prep: defaultPrep(),            // Wetter-Vorsorge
  autoDay: 0,                     // Sekunden bis zum nächsten Tag (0 = nur per Knopf)
  goals: null,                    // wird beim Start einer Farm angelegt (GoalSystem.init)
  projects: defaultProjects(),
  trophies: defaultTrophies(),
  // Runtime-only (nicht gespeichert)
  _activeSlot: null,
  _farmName: 'Meine Farm',
  _savedGrid: null,
};

export class SaveManager {

  // ─── Speicher-Zugriff (alle Lese-/Schreibfehler abgefangen) ───
  static readRaw(id) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + id);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('Load failed:', id, e);
      return null;
    }
  }

  static writeRaw(id, data) {
    try {
      localStorage.setItem(SAVE_PREFIX + id, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('Save failed:', id, e);
      return false;
    }
  }

  static autoSlotId(slotId) {
    return 'auto_' + slotId;
  }

  // ─── Spielstand aus dem laufenden Spiel bauen ───
  static buildSaveData(slotId, grid, slotName) {
    return {
      version: SAVE_VERSION,
      slotId: slotId,
      slotName: slotName || SaveManager.generateSlotName(),
      farmName: G._farmName || 'Meine Farm',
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
        hofladen: { ...defaultUpgradeState(0), ...G.hofladen },
        cafe: { ...defaultUpgradeState(0), ...G.cafe },
        shop: { ...defaultUpgradeState(0), ...G.shop },
        research: {
          active: G.research?.active ? { ...G.research.active } : null,
          completed: [...(G.research?.completed || [])],
        },
        farmhouse: { ...defaultUpgradeState(1), ...G.farmhouse },
        availableOrders: (G.availableOrders || []).map(o => ({ ...o })),
        activeOrders: (G.activeOrders || []).map(o => ({ ...o })),
        completedOrders: G.completedOrders || 0,
        stats: { ...defaultStats(), ...G.stats },
        album: [...(G.album || [])],
        retired: (G.retired || []).map(r => ({ ...r })),
        event: G.event ? { id: G.event.id, day: G.event.day } : null,
        tutorial: { ...defaultTutorial(true), ...G.tutorial },
        easy: !!G.easy,
        learn: { ...defaultLearn(), ...G.learn },
        history: (G.history || []).map(h => ({ ...h })),
        records: { ...defaultRecords(), ...G.records },
        cafeMenu: G.cafeMenu || 'drinks',
        shelf: { ...(G.shelf || {}) },
        helpers: { ...defaultHelpers(), ...G.helpers },
        prep: { ...defaultPrep(), ...G.prep },
        autoDay: G.autoDay || 0,
        goals: G.goals ? { done: [...G.goals.done], tiers: { ...G.goals.tiers } } : null,
        projects: JSON.parse(JSON.stringify(G.projects || defaultProjects())),
        trophies: JSON.parse(JSON.stringify(G.trophies || defaultTrophies())),
      },

      // Grid — serialisiert
      grid: SaveManager.serializeGrid(grid),

      // Meta für Slot-Anzeige
      meta: SaveManager.buildMeta(G, G._farmName),
    };
  }

  static buildMeta(state, farmName) {
    const animals = state.animals || [];
    return {
      day: state.day,
      money: Math.round(state.money),
      animalCount: animals.length,
      animalTypes: new Set(animals.map(a => a.type)).size,
      level: state.level,
      levelTitle: getLevelTitleText(state.level),
      farmName: farmName || 'Meine Farm',
    };
  }

  // ─── Speichern ───
  static save(slotId, grid, slotName) {
    if (!SAVE_SLOTS.includes(slotId)) {
      console.error('Ungültiger Slot:', slotId);
      return false;
    }
    const data = SaveManager.buildSaveData(slotId, grid, slotName);
    if (SaveManager.writeRaw(slotId, data)) return true;

    // Speicher voll: erst den Papierkorb leeren, dann die früheren Tage,
    // und jeweils noch einmal versuchen
    for (const prefix of ['trash_', 'days_']) {
      for (const s of FARM_SLOTS) {
        try { localStorage.removeItem(SAVE_PREFIX + prefix + s); } catch (e) { /* ignore */ }
      }
      if (SaveManager.writeRaw(slotId, data)) return true;
    }
    return false;
  }

  // Automatisch speichern: in den Autosave der aktiven Farm.
  // Ohne aktive Farm (alter Autosave geladen, noch kein Platz gewählt)
  // bleibt es beim alten gemeinsamen Autosave.
  // snapshot: true (beim Tageswechsel) merkt sich zusätzlich den Morgen
  // dieses Tages unter „Frühere Tage".
  static autoSave(grid, { snapshot = false } = {}) {
    const target = G._activeSlot ? SaveManager.autoSlotId(G._activeSlot) : LEGACY_AUTOSAVE;
    const ok = SaveManager.save(target, grid, '⏰ Autosave');
    if (ok && snapshot && G._activeSlot) {
      SaveManager.pushHistory(G._activeSlot, SaveManager.buildSaveData(target, grid, `Tag ${G.day} am Morgen`));
    }
    return ok;
  }

  // ─── Frühere Tage ───
  // Je Farm der Stand am Morgen der letzten HISTORY_DAYS Spieltage, neuester zuerst.
  static historyId(slotId) {
    return 'days_' + slotId;
  }

  static readHistory(slotId) {
    const list = SaveManager.readRaw(SaveManager.historyId(slotId));
    return Array.isArray(list) ? list.filter(e => e && e.state && e.meta) : [];
  }

  static pushHistory(slotId, data) {
    if (!FARM_SLOTS.includes(slotId)) return false;
    // Spätere Tage fallen weg: Wer zu Tag 50 zurückgeht und weiterspielt,
    // hat danach wieder eine lückenlose Reihe.
    const list = SaveManager.readHistory(slotId).filter(e => e.state.day < data.state.day);
    list.unshift(data);
    list.length = Math.min(list.length, HISTORY_DAYS);
    // Reicht der Speicher nicht, die ältesten Tage weglassen
    while (list.length > 0 && !SaveManager.writeRaw(SaveManager.historyId(slotId), list)) list.pop();
    return list.length > 0;
  }

  // Für das Menü: [{ day, savedAt, meta }]
  static getHistory(slotId) {
    return SaveManager.readHistory(slotId).map(e => ({
      day: e.state.day,
      savedAt: e.savedAt,
      meta: { ...e.meta, levelTitle: getLevelTitleText(e.meta.level) },
    }));
  }

  static loadHistoryDay(slotId, day) {
    return SaveManager.readHistory(slotId).find(e => e.state.day === day) || null;
  }

  // ─── Laden ───
  static load(slotId) {
    return SaveManager.readRaw(slotId);
  }

  // ─── Alten Spielstand auf das aktuelle Format bringen ───
  // Rein rechnerisch: verändert die Eingabe nicht und braucht keinen Browser.
  // Wird bei jedem Laden ausgeführt, auch für Stände im aktuellen Format,
  // damit beschädigte oder von Hand bearbeitete Dateien das Spiel nicht stören.
  static migrate(saveData) {
    if (!saveData || typeof saveData !== 'object' || !saveData.state || typeof saveData.state !== 'object') return null;
    const src = saveData.state;
    const num = (v, fallback) => (typeof v === 'number' && isFinite(v) ? v : fallback);
    const upgrade = (v, baseLevel) => {
      const d = defaultUpgradeState(baseLevel);
      if (!v || typeof v !== 'object') return d;
      return {
        level: num(v.level, d.level),
        building: !!v.building,
        buildDaysLeft: num(v.buildDaysLeft, 0),
        targetLevel: num(v.targetLevel, 0),
      };
    };

    const s = {};
    s.money = num(src.money, 1000);
    s.day = Math.max(1, Math.floor(num(src.day, 1)));
    s.xp = Math.max(0, Math.floor(num(src.xp, 0)));

    // Level: Niemand verliert ein Level. Ältere Stände haben teils ein
    // höheres Level, als die heutige Tabelle für ihre XP vorsieht.
    const maxLevel = LEVELS[LEVELS.length - 1].level;
    s.level = clamp(Math.max(Math.floor(num(src.level, 1)), levelForXp(s.xp)), 1, maxLevel);

    // Futter & Produkte: alle bekannten Schlüssel vorhanden, nichts negativ
    s.food = { heu: 20, getreide: 80, schrot: 25 };
    if (src.food && typeof src.food === 'object') {
      for (const key of Object.keys(FOOD_CONFIG)) {
        if (src.food[key] !== undefined) s.food[key] = Math.max(0, num(src.food[key], 0));
      }
    }
    s.products = defaultProducts();
    if (src.products && typeof src.products === 'object') {
      for (const key of Object.keys(PRODUCT_CONFIG)) {
        s.products[key] = Math.max(0, Math.floor(num(src.products[key], 0)));
      }
    }

    // Tiere: nur bekannte Arten, alle Felder vorhanden, IDs eindeutig
    const seenIds = new Set();
    s.animals = [];
    for (const a of (Array.isArray(src.animals) ? src.animals : [])) {
      if (!a || typeof a !== 'object' || !ANIMAL_CONFIG[a.type]) continue;
      const id = num(a.id, NaN);
      if (!isFinite(id) || seenIds.has(id)) continue;
      seenIds.add(id);
      s.animals.push({
        ...a,
        id,
        name: typeof a.name === 'string' && a.name.trim() ? a.name.slice(0, 40) : ANIMAL_CONFIG[a.type].name,
        gender: a.gender === 'm' ? 'm' : 'f',
        age: Math.max(0, Math.floor(num(a.age, 0))),
        hunger: clamp(num(a.hunger, 80), 0, 100),
        happy: clamp(num(a.happy, 75), 0, 100),
        pregnant: !!a.pregnant,
        pregDays: Math.max(0, Math.floor(num(a.pregDays, 0))),
        buildingId: a.buildingId ?? null,
        // Fellfarbe: ältere Stände haben keine → eine gewöhnliche Farbe, je Tier fest
        coat: (ANIMAL_COATS[a.type] || []).some(c => c[0] === a.coat)
          ? a.coat
          : (coatsOfRarity(a.type, 1)[id % Math.max(1, coatsOfRarity(a.type, 1).length)] || getCoat(a.type).key),
        skill: clamp(num(a.skill, 0), 0, HORSE_SKILL_MAX),
        ribbons: Math.max(0, Math.floor(num(a.ribbons, 0))),
        ridingPlan: typeof a.ridingPlan === 'string' ? a.ridingPlan : null,
        bond: clamp(num(a.bond, 0), 0, BOND_MAX),
        pettedDay: typeof a.pettedDay === 'number' && isFinite(a.pettedDay) ? a.pettedDay : null,
        sick: !!a.sick,
      });
    }
    const maxId = s.animals.reduce((m, a) => Math.max(m, a.id), 0);
    s.nextAnimalId = Math.max(Math.floor(num(src.nextAnimalId, 1)), maxId + 1);
    s.totalBreeds = Math.max(0, Math.floor(num(src.totalBreeds, 0)));

    s.weather = WEATHER_TYPES[src.weather] ? src.weather : 'sonnig';
    s.weatherForecast = (Array.isArray(src.weatherForecast) ? src.weatherForecast : []).filter(w => WEATHER_TYPES[w]).slice(0, 3);

    s.hofladen = upgrade(src.hofladen, 0);
    s.cafe = upgrade(src.cafe, 0);
    s.shop = upgrade(src.shop, 0);
    s.farmhouse = upgrade(src.farmhouse, 1);
    s.hofladen.level = clamp(s.hofladen.level, 0, HOFLADEN_LEVELS.length - 1);
    s.cafe.level = clamp(s.cafe.level, 0, CAFE_LEVELS.length - 1);
    s.shop.level = clamp(s.shop.level, 0, SHOP_LEVELS.length - 1);
    s.farmhouse.level = clamp(s.farmhouse.level, 1, FARMHOUSE_LEVELS.length - 1);

    const completed = Array.isArray(src.research?.completed) ? src.research.completed : [];
    const active = src.research?.active;
    s.research = {
      completed: [...new Set(completed.filter(id => RESEARCH_CONFIG[id]))],
      active: active && RESEARCH_CONFIG[active.id] ? { id: active.id, daysLeft: Math.max(1, num(active.daysLeft, 1)) } : null,
    };

    const validOrder = o => o && typeof o === 'object' && PRODUCT_CONFIG[o.product] && num(o.amount, 0) > 0;
    s.availableOrders = (Array.isArray(src.availableOrders) ? src.availableOrders : []).filter(validOrder).map(o => ({ ...o }));
    // Bis Format v6 gab es nur einen angenommenen Auftrag (activeOrder)
    s.activeOrders = (Array.isArray(src.activeOrders) ? src.activeOrders : [src.activeOrder])
      .filter(validOrder).slice(0, MAX_ACTIVE_ORDERS).map(o => ({ ...o }));
    s.completedOrders = Math.max(0, Math.floor(num(src.completedOrders, 0)));

    // Statistik, Ziele, Projekte, Schleifen (alles neu ab Format v6)
    s.stats = defaultStats();
    for (const key of Object.keys(s.stats)) s.stats[key] = Math.max(0, num(src.stats?.[key], 0));
    s.stats.babies = Math.max(s.stats.babies, s.totalBreeds);   // ältere Stände zählten nur hier
    s.goals = null;
    if (src.goals && Array.isArray(src.goals.done)) {
      s.goals = { done: [...new Set(src.goals.done.filter(id => typeof id === 'string'))], tiers: {} };
      for (const [key, tier] of Object.entries(src.goals.tiers || {})) s.goals.tiers[key] = Math.max(0, Math.floor(num(tier, 0)));
    }
    s.projects = defaultProjects();
    for (const key of Object.keys(s.projects)) {
      s.projects[key] = upgrade(src.projects?.[key], 0);
      s.projects[key].level = clamp(s.projects[key].level, 0, PROJECT_CONFIG[key].levels.length - 1);
    }
    s.trophies = defaultTrophies();
    for (const key of Object.keys(s.trophies)) {
      const t = src.trophies?.[key];
      if (Array.isArray(t)) s.trophies[key] = [0, 1, 2].map(i => Math.max(0, Math.floor(num(t[i], 0))));
    }

    // Sammelalbum: bekannte Farben, dazu alle Tiere, die gerade auf der Farm leben
    const album = new Set();
    for (const key of (Array.isArray(src.album) ? src.album : [])) {
      const [type, coat] = typeof key === 'string' ? key.split(':') : [];
      if ((ANIMAL_COATS[type] || []).some(c => c[0] === coat)) album.add(key);
    }
    for (const a of s.animals) album.add(`${a.type}:${a.coat}`);
    s.album = [...album];

    // Gnadenhof
    s.retired = (Array.isArray(src.retired) ? src.retired : [])
      .filter(r => r && typeof r === 'object' && ANIMAL_CONFIG[r.type] && typeof r.name === 'string')
      .slice(-RETIRED_MAX)
      .map(r => ({ name: r.name.slice(0, 40), type: r.type, coat: getCoat(r.type, r.coat).key, day: Math.max(1, Math.floor(num(r.day, 1))) }));
    s.stats.retired = Math.max(s.stats.retired, s.retired.length);

    // Ereignis des Tages
    s.event = src.event && EVENT_INFO[src.event.id] ? { id: src.event.id, day: Math.max(1, Math.floor(num(src.event.day, 1))) } : null;

    // Start-Hilfe: Stände von früher brauchen sie nicht
    const steps = TUTORIAL_STEPS.length;
    s.tutorial = src.tutorial && typeof src.tutorial === 'object'
      ? { step: clamp(Math.floor(num(src.tutorial.step, steps)), 0, steps), done: !!src.tutorial.done }
      : defaultTutorial(true);

    // Einfacher Modus und Lern-Extras
    s.easy = !!src.easy;
    s.learn = defaultLearn();
    if (src.learn && typeof src.learn === 'object') {
      if (MATH_LEVELS[src.learn.math]) s.learn.math = src.learn.math;
      s.learn.english = !!src.learn.english;
      for (const key of ['bonusDay', 'triesDay', 'tries']) s.learn[key] = Math.max(0, Math.floor(num(src.learn[key], 0)));
    }

    // Geldverlauf und Rekorde
    s.history = (Array.isArray(src.history) ? src.history : [])
      .filter(h => h && typeof h === 'object' && isFinite(h.day) && isFinite(h.money))
      .slice(-HISTORY_LENGTH)
      .map(h => ({ day: Math.floor(h.day), money: Math.round(h.money), income: Math.max(0, Math.round(num(h.income, 0))) }));
    s.records = defaultRecords();
    for (const key of Object.keys(s.records)) s.records[key] = Math.max(0, Math.round(num(src.records?.[key], 0)));

    // Café-Karte, Laden-Regal, Helfer, Wetter-Vorsorge, Zeit
    s.cafeMenu = CAFE_MENU[src.cafeMenu] ? src.cafeMenu : 'drinks';
    s.shelf = {};
    if (src.shelf && typeof src.shelf === 'object') {
      for (const key of Object.keys(PRODUCT_CONFIG)) if (src.shelf[key] === false) s.shelf[key] = false;
    }
    s.helpers = defaultHelpers();
    for (const key of Object.keys(s.helpers)) s.helpers[key] = !!(src.helpers && src.helpers[key]);
    s.prep = defaultPrep();
    for (const key of Object.keys(s.prep)) s.prep[key] = Math.max(0, Math.floor(num(src.prep?.[key], 0)));
    s.autoDay = AUTO_DAY_OPTIONS.some(o => o.seconds === src.autoDay) ? src.autoDay : 0;

    // Raster: unbekannte Gebäude entfernen, Gebäude-IDs eindeutig machen
    const grid = SaveManager.migrateGrid(saveData.grid);

    const farmName = typeof saveData.farmName === 'string' && saveData.farmName.trim()
      ? saveData.farmName.trim().slice(0, 40)
      : (saveData.meta?.farmName || 'Meine Farm');

    return {
      version: SAVE_VERSION,
      slotId: saveData.slotId || null,
      slotName: saveData.slotName || null,
      farmName,
      savedAt: saveData.savedAt || new Date().toISOString(),
      state: s,
      grid,
      meta: SaveManager.buildMeta(s, farmName),
    };
  }

  static migrateGrid(savedGrid) {
    if (!Array.isArray(savedGrid)) return null;
    const seen = new Set();
    let n = 0;
    const grid = savedGrid.map(row => (Array.isArray(row) ? row : []).map(cell => {
      if (!cell || typeof cell !== 'object') return { type: 'empty', landType: 'gras', building: null };
      const out = {
        type: cell.type || 'empty',
        landType: cell.type === 'locked' ? (cell.landType || null) : (LAND_CONFIG[cell.landType] ? cell.landType : 'gras'),
        building: null,
      };
      if (Number(cell.fished) > 0) out.fished = Math.floor(Number(cell.fished));   // Bergsee: an diesem Tag geangelt
      const b = cell.building;
      if (b && typeof b === 'object' && BUILDING_CONFIG[b.key]) {
        let id = b.id || ('bldg_migrated_' + (++n));
        if (seen.has(id)) id = id + '_' + (++n);
        seen.add(id);
        out.building = {
          key: b.key,
          id,
          level: b.level,
          animals: Array.isArray(b.animals) ? [...b.animals] : [],
          constructing: !!b.constructing,
          buildDaysLeft: Math.max(0, Number(b.buildDaysLeft) || 0),
          paused: !!b.paused,
        };
        // Gemüsebeet: was wächst, wie weit, wann zuletzt gegossen
        if (b.key === 'beet') {
          out.building.crop = CROP_CONFIG[b.crop] ? b.crop : null;
          out.building.grown = out.building.crop ? Math.max(0, Math.floor(Number(b.grown) || 0)) : 0;
          out.building.watered = Math.max(0, Math.floor(Number(b.watered) || 0));
        }
        if (out.type !== 'farmhouse') out.type = 'building';
      } else if (out.type === 'building') {
        out.type = 'empty';
      }
      return out;
    }));
    SaveManager.mergeOldFarmhouse(grid);
    return grid;
  }

  // Sehr frühe Spielstände hatten ein Farmhaus aus vier Feldern (2×2). Heute
  // ist es ein Gebäude auf einem Feld. Das erste der vier Felder behält das
  // Haus, die anderen drei werden freie Wiese.
  static mergeOldFarmhouse(grid) {
    const cells = grid.flat();
    let hasHouse = cells.some(cell => cell.building && cell.building.key === 'farmhouse');
    for (const cell of cells) {
      if (cell.type !== 'farmhouse') continue;
      if (cell.building) {
        cell.type = 'building';
      } else if (!hasHouse) {
        cell.type = 'building';
        cell.building = { key: 'farmhouse', id: 'farmhouse_1', animals: [], constructing: false, buildDaysLeft: 0, paused: false };
        hasHouse = true;
      } else {
        cell.type = 'empty';
        cell.landType = 'gras';
      }
    }
  }

  // ─── Save in Game State übernehmen ───
  static restoreToGameState(saveData) {
    const data = SaveManager.migrate(saveData);
    if (!data) return false;
    const s = data.state;

    G.money = s.money;
    G.day = s.day;
    G.xp = s.xp;
    G.level = s.level;
    G.food = s.food;
    G.products = s.products;
    G.animals = s.animals;
    G.nextAnimalId = s.nextAnimalId;
    G.totalBreeds = s.totalBreeds;
    G.weather = s.weather;
    G.weatherForecast = s.weatherForecast;
    G.hofladen = s.hofladen;
    G.cafe = s.cafe;
    G.shop = s.shop;
    G.research = s.research;
    G.farmhouse = s.farmhouse;
    G.availableOrders = s.availableOrders;
    G.activeOrders = s.activeOrders;
    G.completedOrders = s.completedOrders;
    G.stats = s.stats;
    G.album = s.album;
    G.retired = s.retired;
    G.event = s.event;
    G.tutorial = s.tutorial;
    G.easy = s.easy;
    G.learn = s.learn;
    G.history = s.history;
    G.records = s.records;
    G.cafeMenu = s.cafeMenu;
    G.shelf = s.shelf;
    G.helpers = s.helpers;
    G.prep = s.prep;
    G.autoDay = s.autoDay;
    G.goals = s.goals;
    G.projects = s.projects;
    G.trophies = s.trophies;

    // Runtime-Felder aus Save-Metadaten
    G._farmName = data.farmName;
    G._savedGrid = data.grid;

    return true;
  }

  // ─── Grid serialisieren ───
  static serializeGrid(grid) {
    if (!grid) return null;
    return grid.map(row => row.map(cell => {
      if (!cell) return null;
      return {
        type: cell.type || 'empty',
        landType: cell.landType || (cell.type === 'locked' ? null : 'gras'),
        ...(cell.fished ? { fished: cell.fished } : {}),
        building: cell.building ? {
          key: cell.building.key,
          id: cell.building.id,
          level: cell.building.level,
          animals: cell.building.animals ? [...cell.building.animals] : [],
          constructing: cell.building.constructing || false,
          buildDaysLeft: cell.building.buildDaysLeft || 0,
          paused: !!cell.building.paused,
          ...(cell.building.key === 'beet' ? { crop: cell.building.crop || null, grown: cell.building.grown || 0, watered: cell.building.watered || 0 } : {}),
        } : null,
      };
    }));
  }

  // ─── Grid deserialisieren ───
  static deserializeGrid(savedGrid) {
    if (!savedGrid) return null;
    return savedGrid.map(row => row.map(cell => {
      if (!cell) return { type: 'empty', building: null, landType: 'gras', sprites: {}, baseTile: null };
      return {
        type: cell.type || 'empty',
        landType: cell.landType || (cell.type === 'locked' ? null : 'gras'),
        building: cell.building ? { ...cell.building } : null,
        fished: cell.fished || 0,
        sprites: {},
        baseTile: null,
      };
    }));
  }

  // ─── Infos für das Menü ───
  static slotInfo(id) {
    const data = SaveManager.readRaw(id);
    if (!data || !data.meta) return null;
    const meta = { ...data.meta, levelTitle: getLevelTitleText(data.meta.level) };
    return {
      slotId: id,
      slotName: data.slotName || id,
      farmName: data.farmName || data.meta.farmName || 'Meine Farm',
      savedAt: data.savedAt,
      meta,
      exists: true,
    };
  }

  // Je Farm-Platz: von Hand gespeicherter Stand, Autosave und der neuere der beiden
  static getFarmSlots() {
    return FARM_SLOTS.map(slotId => {
      const manual = SaveManager.slotInfo(slotId);
      const auto = SaveManager.slotInfo(SaveManager.autoSlotId(slotId));
      let latest = manual || auto;
      if (manual && auto) latest = SaveManager.isNewer(auto, manual) ? auto : manual;
      return { slotId, manual, auto, latest, exists: !!latest };
    });
  }

  static isNewer(a, b) {
    return (Date.parse(a.savedAt) || 0) > (Date.parse(b.savedAt) || 0);
  }

  // Alter gemeinsamer Autosave — nur noch sichtbar, solange er keiner Farm zugeordnet ist
  static getLegacyAutosave() {
    const info = SaveManager.slotInfo(LEGACY_AUTOSAVE);
    if (!info) return null;
    try {
      if (localStorage.getItem(LEGACY_ADOPTED_KEY) === info.savedAt) return null;
    } catch (e) { /* ignore */ }
    return info;
  }

  // Ordnet den alten gemeinsamen Autosave einer Farm zu:
  //   1. der Farm mit demselben Namen (wenn es genau eine gibt), sonst
  //   2. dem ersten freien Platz.
  // Der alte Autosave selbst bleibt als Sicherung im Speicher liegen.
  static adoptLegacyAutosave() {
    const legacy = SaveManager.getLegacyAutosave();
    if (!legacy) return null;
    const slots = SaveManager.getFarmSlots();
    const sameName = slots.filter(s => s.exists && s.latest.farmName === legacy.farmName);

    let target = null;
    if (sameName.length === 1) {
      target = sameName[0];
      // Der Farm-Stand ist schon neuer: alter Autosave ist überholt
      if (!SaveManager.isNewer(legacy, target.latest)) {
        SaveManager.markLegacyAdopted(legacy);
        return null;
      }
    } else if (sameName.length === 0) {
      target = slots.find(s => !s.exists) || null;
    }
    if (!target) return null;

    const data = SaveManager.readRaw(LEGACY_AUTOSAVE);
    const autoId = SaveManager.autoSlotId(target.slotId);
    if (!SaveManager.writeRaw(autoId, { ...data, slotId: autoId })) return null;
    SaveManager.markLegacyAdopted(legacy);
    return target.slotId;
  }

  static markLegacyAdopted(legacyInfo) {
    try { localStorage.setItem(LEGACY_ADOPTED_KEY, legacyInfo.savedAt); } catch (e) { /* ignore */ }
  }

  // ─── Farm-Platz freimachen ───
  // Der neueste Stand wandert in den Papierkorb ('trash_slot_N'),
  // dann werden beide Stände des Platzes entfernt.
  static clearFarmSlot(slotId) {
    if (!FARM_SLOTS.includes(slotId)) return;
    const autoId = SaveManager.autoSlotId(slotId);
    const manual = SaveManager.readRaw(slotId);
    const auto = SaveManager.readRaw(autoId);
    let newest = manual || auto;
    if (manual && auto) newest = SaveManager.isNewer(auto, manual) ? auto : manual;
    if (newest) SaveManager.writeRaw('trash_' + slotId, newest);
    try {
      localStorage.removeItem(SAVE_PREFIX + slotId);
      localStorage.removeItem(SAVE_PREFIX + autoId);
      localStorage.removeItem(SAVE_PREFIX + SaveManager.historyId(slotId));
      localStorage.removeItem(SAVE_PREFIX + 'mail_' + slotId);
    } catch (e) { /* ignore */ }
  }

  // Der neueste Stand eines Platzes als Rohdaten (oder null)
  static latestRaw(slotId) {
    const manual = SaveManager.readRaw(slotId);
    const auto = SaveManager.readRaw(SaveManager.autoSlotId(slotId));
    if (manual && auto) return SaveManager.isNewer(auto, manual) ? auto : manual;
    return manual || auto;
  }

  // Vor dem Zurückgehen zu einem früheren Tag: den heutigen Stand in den Papierkorb
  static keepInTrash(slotId) {
    const latest = SaveManager.latestRaw(slotId);
    return latest ? SaveManager.writeRaw('trash_' + slotId, latest) : false;
  }

  static deleteSlot(slotId) {
    SaveManager.clearFarmSlot(slotId);
  }

  // ─── Hat irgendein Save? ───
  static hasAnySave() {
    return SAVE_SLOTS.some(id => {
      try { return localStorage.getItem(SAVE_PREFIX + id) !== null; } catch (e) { return false; }
    });
  }

  // ─── Als Datei sichern / aus Datei laden ───
  static exportText(storageId) {
    const data = SaveManager.readRaw(storageId);
    if (!data) return null;
    return JSON.stringify({ app: 'MeineFarm', exportVersion: 1, exportedAt: new Date().toISOString(), save: data }, null, 1);
  }

  static exportFileName(info) {
    const safe = (info.farmName || 'Farm').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_') || 'Farm';
    return `MeineFarm_${safe}_Tag${info.meta.day}.json`;
  }

  // Liest eine Sicherungs-Datei. Rückgabe: geprüfter Spielstand im aktuellen
  // Format. Wirft einen Fehler mit verständlichem Text, wenn die Datei nicht passt.
  static parseImport(text) {
    if (typeof text !== 'string' || text.length === 0) throw new Error('Die Datei ist leer.');
    if (text.length > MAX_IMPORT_BYTES) throw new Error('Die Datei ist zu groß.');
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      throw new Error('Das ist keine Spielstand-Datei.');
    }
    const raw = parsed && parsed.app === 'MeineFarm' && parsed.save ? parsed.save : parsed;
    if (!raw || typeof raw !== 'object' || !raw.state || !Array.isArray(raw.grid)) {
      throw new Error('Das ist keine Spielstand-Datei von „Meine Farm".');
    }
    const data = SaveManager.migrate(raw);
    if (!data || !data.grid || data.grid.length === 0) throw new Error('Der Spielstand in der Datei ist beschädigt.');
    return data;
  }

  // Schreibt einen importierten Stand als Autosave in einen Farm-Platz
  static writeImported(slotId, data) {
    if (!FARM_SLOTS.includes(slotId)) return false;
    SaveManager.clearFarmSlot(slotId);
    const autoId = SaveManager.autoSlotId(slotId);
    return SaveManager.writeRaw(autoId, { ...data, slotId: autoId, savedAt: new Date().toISOString() });
  }

  // ─── Slot-Name generieren ───
  static generateSlotName() {
    const now = new Date();
    return `Tag ${G.day} — ${now.toLocaleDateString('de-DE')} ${now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
  }

  // ─── Migration: alte Saves (v2/v3 altes Prefix) → neues Prefix ───
  static migrateOldSaves() {
    let migrated = false;

    // 1. Ganz altes Format (meineFarm_phaser)
    try {
      const raw = localStorage.getItem('meineFarm_phaser');
      if (raw && !localStorage.getItem(SAVE_PREFIX + LEGACY_AUTOSAVE)) {
        const old = JSON.parse(raw);
        if (old && old.G) {
          const state = JSON.parse(JSON.stringify(old.G));
          const data = {
            version: 4,
            slotId: LEGACY_AUTOSAVE,
            slotName: '⏰ Migriert',
            farmName: 'Meine Farm',
            savedAt: new Date().toISOString(),
            state,
            grid: old.grid || null,
            meta: SaveManager.buildMeta({ ...state, animals: state.animals || [], level: state.level || 1, day: state.day || 1, money: state.money || 0 }, 'Meine Farm'),
          };
          if (SaveManager.writeRaw(LEGACY_AUTOSAVE, data)) {
            localStorage.removeItem('meineFarm_phaser');
            console.log('Migrated meineFarm_phaser → autosave');
            migrated = true;
          }
        }
      }
    } catch (e) {
      console.error('Migration meineFarm_phaser failed:', e);
    }

    // 2. Altes Prefix meineFarm_ → neues Prefix meineFarm_v3_
    for (const slotId of [LEGACY_AUTOSAVE, ...FARM_SLOTS]) {
      try {
        const oldKey = SAVE_PREFIX_OLD + slotId;
        const newKey = SAVE_PREFIX + slotId;
        // Nur migrieren wenn neuer Key noch nicht existiert
        if (localStorage.getItem(newKey)) continue;
        const raw = localStorage.getItem(oldKey);
        if (!raw) continue;
        const data = JSON.parse(raw);
        if (!data) continue;
        if (!data.farmName) data.farmName = 'Meine Farm';
        if (data.meta && !data.meta.farmName) data.meta.farmName = 'Meine Farm';
        localStorage.setItem(newKey, JSON.stringify(data));
        // Alten Schlüssel entfernen (Inhalt ist kopiert), sonst käme eine
        // später gelöschte Farm beim nächsten Start zurück
        localStorage.removeItem(oldKey);
        console.log(`Migrated ${oldKey} → ${newKey}`);
        migrated = true;
      } catch (e) {
        console.error(`Migration ${slotId} failed:`, e);
      }
    }

    return migrated;
  }
}
