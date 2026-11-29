/* ══════════════════════════════════════
   Wirtschaft messen: ein Bot spielt die drei alten Farmen weiter und
   zählt, woher das Geld kommt und wohin es geht.

   Aufruf: node tests/simulate.js [Tage]
   Dient zum Einstellen von Preisen (Nr. 70 der Verbesserungsliste).
   ══════════════════════════════════════ */

const fs = require('fs');
const path = require('path');
const { loadGame, createScene } = require('./harness');

const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v4_storage.json'), 'utf8'));
const DAYS = Number(process.argv[2]) || 100;

function simulate(storageId, days) {
  const game = loadGame();
  for (const [key, data] of Object.entries(FIXTURE)) game.storage.setItem(key, JSON.stringify(data));
  createScene(game);
  game.run(`
    SaveManager.restoreToGameState(SaveManager.load('${storageId}'));
    scene.grid = SaveManager.deserializeGrid(G._savedGrid); G._savedGrid = null;
    scene.buildingSystem.repairAnimalHomes(); scene.orderSystem.generateOrders();
    scene.buildingSystem.syncServiceBuildings(); scene.goalSystem.init();
    scene.eventSystem.chance = EVENT_CHANCE; scene.careSystem.sickChance = 1;
    var sim = { income: {}, food: 0, orders: 0, animalsSold: 0, productsSold: 0, start: { day: G.day, money: G.money, level: G.level, animals: G.animals.length } };
  `);
  for (let d = 0; d < days; d++) {
    game.run(`(function () {
      const before = G.money;
      const round = scene.routineSystem.morningRound();
      sim.food += round.spent;
      let m = G.money;
      for (const o of [...G.availableOrders]) scene.orderSystem.acceptOrder(o.id);
      for (const o of [...G.activeOrders]) if (scene.orderSystem.canFulfill(o)) scene.orderSystem.fulfillOrder(o.id);
      sim.orders += G.money - m; m = G.money;
      if (G.day % 9 === 0) scene.animalSystem.sellBabies();
      sim.animalsSold += G.money - m; m = G.money;
      if (G.day % 11 === 0) scene.animalSystem.sellAllProducts();
      sim.productsSold += G.money - m;
      const report = scene.daySystem.advanceDay();
      for (const [key, value] of Object.entries(report.income)) sim.income[key] = (sim.income[key] || 0) + value;
      scene.toasts.length = 0;
    })()`);
  }
  return JSON.parse(game.run('JSON.stringify({ sim, end: { day: G.day, money: Math.round(G.money), level: G.level, animals: G.animals.length }, foodPrices: Object.fromEntries(Object.entries(FOOD_CONFIG).map(([k, f]) => [k, f.buyPrice])) })'));
}

const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
console.log(`\nJe Farm ${DAYS} Tage. Alle Beträge in € pro Tag (Durchschnitt).\n`);
for (const id of ['slot_3', 'slot_1', 'autosave']) {
  const r = simulate(id, DAYS);
  const perDay = v => v / DAYS;
  const incomes = Object.entries(r.sim.income).filter(([, v]) => v !== 0).sort((a, b) => b[1] - a[1]);
  const passive = incomes.reduce((sum, [, v]) => sum + v, 0);
  const total = passive + r.sim.orders + r.sim.animalsSold + r.sim.productsSold;
  console.log(`Farm ab Tag ${r.sim.start.day} (Level ${r.sim.start.level} → ${r.end.level}, ${r.sim.start.animals} → ${r.end.animals} Tiere, ${fmt(r.sim.start.money)} → ${fmt(r.end.money)} €)`);
  console.log(`  Einnahmen gesamt:      ${fmt(perDay(total)).padStart(7)}`);
  for (const [key, value] of incomes) console.log(`    ${key.padEnd(10)}         ${fmt(perDay(value)).padStart(7)}`);
  console.log(`    Aufträge           ${fmt(perDay(r.sim.orders)).padStart(7)}`);
  console.log(`    Tiere verkauft     ${fmt(perDay(r.sim.animalsSold)).padStart(7)}`);
  console.log(`    Ware von Hand      ${fmt(perDay(r.sim.productsSold)).padStart(7)}`);
  console.log(`  Futter gekauft:        ${fmt(perDay(r.sim.food)).padStart(7)}   (${(100 * r.sim.food / Math.max(1, total)).toFixed(1)} % der Einnahmen)`);
  console.log(`  Futterpreise: ${JSON.stringify(r.foodPrices)}\n`);
}
