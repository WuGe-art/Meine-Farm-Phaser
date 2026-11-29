/* ══════════════════════════════════════
   DaySystem — ein Spieltag

   Hier steht die Reihenfolge, in der ein neuer Tag berechnet wird.
   Die Klasse braucht kein Phaser: Sie arbeitet nur mit G, dem Raster
   und den Systemen. So lässt sich ein Tag auch im Test durchrechnen.
   ══════════════════════════════════════ */

import { HISTORY_LENGTH, defaultRecords } from '../config/learn.js';
import { RAIN_WEATHER } from '../config/farmwork.js';
import { G } from '../utils/SaveManager.js';

export class DaySystem {
  constructor(scene) {
    this.scene = scene;
    this.lastReport = null;
  }

  // Rechnet einen Tag weiter. Rückgabe: Bericht über den Tag
  //   { day, weather, moneyBefore, moneyAfter, levelBefore, levelAfter,
  //     income: { riding, hofladen, shop, cafe, research, land, projects, penguins },
  //     produced: { ei: 12, … }, processed: { kaese: 3, … }, harvest: { getreide: 20, … },
  //     births: [{name,type,coat,rarity}], deaths: [{name,type,coat}] (Umzug auf den Gnadenhof), finished: ['Scheune', …],
  //     jobs: { income, grain, truffles: ['Rosie'] }, event: { id, emoji, title, text, money } | null,
  //     seasonStart: true am ersten Tag einer Jahreszeit, ridersSent, tournamentToday }
  //   income.pets = Kaninchen-Streichel-Ecke · income.event = Geld aus dem Ereignis (kann negativ sein)
  //   income.wages = Lohn der Helfer (negativ) · income.helperCosts = ihre Einkäufe (negativ) ·
  //   income.orders = von der Verkäuferin ausgelieferte Aufträge · beds: { grew, ripe, dry } ·
  //   helpers: { wages, spent, earned, worked, unpaid }
  //   sick / healed: Namen der Tiere, die krank bzw. gesund geworden sind
  advanceDay() {
    const s = this.scene;
    const moneyBefore = G.money;
    const levelBefore = G.level;
    const rainedYesterday = RAIN_WEATHER.includes(G.weather);
    G.day++;

    // Wetter
    s.weatherSystem.processNewDay();

    // Gemüsebeete wachsen über Nacht (wenn gegossen oder verregnet)
    const beds = s.bedSystem.processDaily(rainedYesterday);

    // Tiere: Alter, Hunger, Produktion, Geburten, Baustellen
    const animals = s.animalSystem.processDailyUpdate();

    // Haustiere mit Aufgabe: Kaninchen, Katzen, Schweine
    const jobs = s.jobSystem.processDaily();

    // Überbelegte Ställe ausgleichen (nach Geburten)
    s.buildingSystem.balanceAllStalls();

    // Forschung
    s.researchSystem.processDaily();

    // Reitstunden von gestern abrechnen, dann die fest zugeteilten Pferde
    // für heute auf ihre Plätze schicken
    const riding = s.economySystem.processRidingIncome();
    const ridersSent = s.ridingSystem.applyPlans();

    // Käserei, Bäckerei, Spinnerei — vor den Läden, damit die frische Ware
    // gleich verkauft werden kann
    const processed = s.processingSystem.processDaily();

    // Einnahmen: Café, Läden, Forschung, Land, Projekte.
    // Das Café zuerst: Es nimmt sich seine Zutaten, bevor die Läden verkaufen.
    const cafe = s.economySystem.processCafe();
    const hofladen = s.economySystem.processHofladen();
    const shop = s.economySystem.processShop();
    const research = s.economySystem.processResearchIncome();
    const land = s.economySystem.processLandIncome();
    const projects = s.projectSystem.processDaily();

    // Aufträge nachfüllen
    s.orderSystem.generateOrders();

    // Vielleicht passiert heute etwas
    const event = s.eventSystem.processDaily();

    // Helfer: Lohn zahlen, dann erledigen sie ihre Arbeit für den neuen Tag
    const helpers = s.helperSystem.processDaily();

    // Ausbau von Farmhaus, Läden und Projekten
    s.economySystem.processUpgradeConstruction();

    // Läden und Projekte, deren Ausbau fertig ist, auf den Hof stellen
    s.buildingSystem.syncServiceBuildings();

    this.lastReport = {
      day: G.day,
      weather: G.weather,
      moneyBefore,
      moneyAfter: G.money,
      levelBefore,
      levelAfter: G.level,
      income: {
        riding, hofladen, shop, cafe, research, land: land.income, projects,
        penguins: animals.penguinIncome, pets: jobs.income, event: event ? event.money : 0,
        wages: -helpers.wages, helperCosts: -helpers.spent, orders: helpers.earned,
      },
      produced: animals.produced,
      processed,
      harvest: land.food,
      gathered: land.products,
      births: animals.births,
      deaths: animals.deaths,
      finished: animals.finished,
      jobs,
      event,
      beds,
      helpers,
      sick: animals.sick,
      healed: animals.healed,
      seasonStart: s.weatherSystem.getSeasonDay() === 1,
      ridersSent,
      tournamentToday: s.tournamentSystem.isTournamentDay(),
    };
    this.recordDay(this.lastReport);
    return this.lastReport;
  }

  // Geldverlauf (letzte HISTORY_LENGTH Tage) und Rekorde für die Statistik
  recordDay(report) {
    const income = Object.values(report.income).reduce((sum, v) => sum + Math.max(0, v), 0);
    if (!G.history) G.history = [];
    G.history.push({ day: G.day, money: Math.round(G.money), income });
    if (G.history.length > HISTORY_LENGTH) G.history = G.history.slice(-HISTORY_LENGTH);

    if (!G.records) G.records = defaultRecords();
    if (income > G.records.bestIncome) {
      G.records.bestIncome = income;
      G.records.bestIncomeDay = G.day;
    }
    G.records.maxAnimals = Math.max(G.records.maxAnimals, G.animals.length);
    G.records.maxMoney = Math.max(G.records.maxMoney, Math.round(G.money));
  }
}
