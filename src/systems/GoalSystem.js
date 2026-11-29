/* ══════════════════════════════════════
   GoalSystem — Ziele

   Es sind immer bis zu drei Ziele sichtbar: die nächsten zwei aus der
   festen Reihe (GOAL_CHAIN) und ein Dauer-Ziel, das immer weiter wächst
   (GOAL_ENDLESS). Ist ein Ziel erreicht, holt man die Belohnung ab.

   Zustand: G.goals = { done: ['huhn1', …], tiers: { earn: 2, … } }
   ══════════════════════════════════════ */

import { formatNumber } from '../utils/helpers.js';
import { getCoat } from '../config/content.js';
import { G } from '../utils/SaveManager.js';

// Kleine Zähl-Helfer über den Spielstand (grid = Raster der Farm)
export const GoalCount = {
  animals: type => G.animals.filter(a => !type || a.type === type).length,
  species: () => new Set(G.animals.map(a => a.type)).size,
  owned: grid => grid.flat().filter(c => c.type !== 'locked').length,
  building: (grid, key) => grid.flat().filter(c => c.building && c.building.key === key && !c.building.constructing).length,
  bestSkill: () => G.animals.reduce((m, a) => Math.max(m, a.skill || 0), 0),
  bestRarity: () => G.animals.reduce((m, a) => Math.max(m, getCoat(a.type, a.coat).rarity), 1),
  projectLevel: () => Object.values(G.projects || {}).reduce((m, p) => Math.max(m, p.level || 0), 0),
};

// Feste Reihe: [id, Text, (grid) => aktueller Wert, Zielwert, Belohnung in €]
export const GOAL_CHAIN = [
  ['huhn1',     '🐔 Kaufe ein Huhn',                       () => GoalCount.animals('huhn'), 1, 30],
  ['huhn3',     '🐔 Halte 3 Hühner',                       () => GoalCount.animals('huhn'), 3, 50],
  ['tiere5',    '🐾 Halte 5 Tiere',                        () => GoalCount.animals(), 5, 80],
  ['hund1',     '🐕 Kaufe einen Hund',                     () => GoalCount.animals('hund'), 1, 60],
  ['baby1',     '🍼 Züchte dein erstes Baby',              () => G.stats.babies, 1, 100],
  ['land18',    '🗺️ Kaufe 3 Felder Land dazu',             grid => GoalCount.owned(grid) - 15, 3, 100],
  ['level3',    '⭐ Erreiche Level 3',                      () => G.level, 3, 150],
  ['hofladen1', '🏪 Baue einen Marktstand (Menü → Upgrades)', () => G.hofladen.level, 1, 200],
  ['arten3',    '🐾 Halte 3 verschiedene Tierarten',       () => GoalCount.species(), 3, 200],
  ['auftrag1',  '📋 Erfülle einen Auftrag (Menü → Aufträge)', () => G.completedOrders, 1, 150],
  ['kuh2',      '🐄 Halte 2 Kühe',                         () => GoalCount.animals('kuh'), 2, 250],
  ['forschung1', '🔬 Schließe eine Forschung ab',           () => G.research.completed.length, 1, 300],
  ['haus2',     '🏡 Baue das Farmhaus zum Steinhaus aus',  () => G.farmhouse.level, 2, 300],
  ['arten5',    '🐾 Halte 5 verschiedene Tierarten',       () => GoalCount.species(), 5, 400],
  ['pferd1',    '🐴 Kaufe ein Pferd',                      () => GoalCount.animals('pferd'), 1, 400],
  ['reitplatz', '🏇 Baue einen Reitplatz',                 grid => GoalCount.building(grid, 'reitplatz') + GoalCount.building(grid, 'springplatz'), 1, 500],
  ['koennen20', '🏇 Trainiere ein Pferd auf Können 20',    () => Math.floor(GoalCount.bestSkill()), 20, 500],
  ['turnier1',  '🎀 Nimm an einem Turnier teil',           () => G.stats.tournaments, 1, 600],
  ['kaeserei',  '🧀 Baue eine Käserei',                    grid => GoalCount.building(grid, 'kaeserei'), 1, 600],
  ['verarb10',  '🏭 Stelle 10 Produkte her (Käse, Kuchen, Pullover)', () => G.stats.processed, 10, 700],
  ['cafe1',     '☕ Baue ein Café (Menü → Upgrades)',       () => G.cafe.level, 1, 800],
  ['sieg1',     '🥇 Gewinne ein Turnier',                  () => G.stats.tournamentsWon, 1, 1000],
  ['farbe2',    '✨ Züchte ein Tier mit besonderer Farbe (★)', () => G.stats.specialBorn, 1, 800],
  ['projekt1',  '🏛️ Baue ein großes Projekt (Menü → Projekte)', () => GoalCount.projectLevel(), 1, 1500],
  ['arten10',   '🐾 Halte 10 verschiedene Tierarten',      () => GoalCount.species(), 10, 1500],
  ['forschung6', '🔬 Schließe alle 6 Forschungen ab',       () => G.research.completed.length, 6, 2000],
  ['land60',    '🗺️ Besitze 60 Felder Land',               grid => GoalCount.owned(grid), 60, 2000],
  ['farbe3',    '🌟 Besitze ein Tier mit seltener Farbe (★★)', () => GoalCount.bestRarity(), 3, 2500],
  ['projekt3',  '🏛️ Baue ein Projekt bis Stufe 3 aus',     () => GoalCount.projectLevel(), 3, 5000],
  ['land_gold', '🏆 Gewinne die Landesmeisterschaft',      () => G.trophies.land[0], 1, 5000],
].map(([id, text, value, target, reward]) => ({ id, text, value, target, reward }));

// Dauer-Ziele: wachsen mit jeder Stufe. target(stufe) = base × factor^stufe
export const GOAL_ENDLESS = {
  earn:     { text: n => `💰 Verdiene insgesamt ${formatNumber(n)}€`,  value: () => G.stats.earned,         base: 2000, factor: 2.5, rewardShare: 0.05 },
  babies:   { text: n => `🍼 Züchte insgesamt ${n} Babys`,             value: () => G.stats.babies,         base: 5,    factor: 2,   rewardEach: 40 },
  orders:   { text: n => `📋 Erfülle insgesamt ${n} Aufträge`,         value: () => G.completedOrders,      base: 3,    factor: 2,   rewardEach: 120 },
  made:     { text: n => `🏭 Stelle insgesamt ${n} Produkte her`,      value: () => G.stats.processed,      base: 20,   factor: 2,   rewardEach: 25 },
  wins:     { text: n => `🥇 Gewinne insgesamt ${n} Turniere`,         value: () => G.stats.tournamentsWon, base: 2,    factor: 2,   rewardEach: 600 },
};

export function endlessTarget(family, tier) {
  const raw = family.base * Math.pow(family.factor, tier);
  // auf eine glatte Zahl runden (2 führende Stellen)
  const digits = Math.max(0, Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / Math.pow(10, digits)) * Math.pow(10, digits);
}

export class GoalSystem {
  constructor(scene) {
    this.scene = scene;
  }

  // Einmal beim Start einer Farm aufrufen. Bei einer Farm, die es schon vor
  // den Zielen gab, gelten bereits erreichte Ziele als erledigt (ohne
  // Belohnung) — sonst müsste man dutzende alte Ziele abholen.
  init() {
    if (G.goals) return false;
    G.goals = { done: [], tiers: {} };
    if (G.day <= 1) return false;
    for (const goal of GOAL_CHAIN) {
      if (goal.value(this.scene.grid) >= goal.target) G.goals.done.push(goal.id);
    }
    for (const [key, family] of Object.entries(GOAL_ENDLESS)) {
      let tier = 0;
      while (endlessTarget(family, tier) <= family.value()) tier++;
      G.goals.tiers[key] = tier;
    }
    return true;
  }

  endlessGoal(key) {
    const family = GOAL_ENDLESS[key];
    const tier = G.goals.tiers[key] || 0;
    const target = endlessTarget(family, tier);
    const reward = family.rewardShare ? Math.round(target * family.rewardShare) : target * family.rewardEach;
    return { id: 'endless:' + key, text: family.text(target), value: family.value, target, reward };
  }

  // Die sichtbaren Ziele: [{ id, text, current, target, reward, done }]
  getActive() {
    const grid = this.scene.grid;
    const chain = GOAL_CHAIN.filter(g => !G.goals.done.includes(g.id)).slice(0, 2);
    const endless = Object.keys(GOAL_ENDLESS)
      .map(key => this.endlessGoal(key))
      .map(g => ({ g, ratio: g.value(grid) / g.target }))
      .filter(x => x.g.value(grid) > 0 || chain.length === 0)
      .sort((a, b) => b.ratio - a.ratio)
      .map(x => x.g);

    return [...chain, ...endless].slice(0, 3).map(g => {
      const current = Math.max(0, Math.min(g.target, g.value(grid)));
      return { id: g.id, text: g.text, current, target: g.target, reward: g.reward, done: g.value(grid) >= g.target };
    });
  }

  // Belohnung eines erreichten Ziels abholen. Rückgabe: Belohnung in € (0 = nicht möglich)
  claim(id) {
    const goal = this.getActive().find(g => g.id === id);
    if (!goal || !goal.done) return 0;
    if (id.startsWith('endless:')) {
      const key = id.slice(8);
      G.goals.tiers[key] = (G.goals.tiers[key] || 0) + 1;
    } else {
      G.goals.done.push(id);
    }
    this.scene.progressionSystem.earn(goal.reward);
    this.scene.showToast(`🎯 Ziel geschafft! +${formatNumber(goal.reward)}€`);
    this.scene.updateHUD();
    return goal.reward;
  }
}
