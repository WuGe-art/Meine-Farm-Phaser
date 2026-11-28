/* ══════════════════════════════════════
   DaySystem — ein Spieltag

   Hier steht die Reihenfolge, in der ein neuer Tag berechnet wird.
   Die Klasse braucht kein Phaser: Sie arbeitet nur mit G, dem Raster
   und den Systemen. So lässt sich ein Tag auch im Test durchrechnen.
   ══════════════════════════════════════ */

class DaySystem {
  constructor(scene) {
    this.scene = scene;
    this.lastReport = null;
  }

  // Rechnet einen Tag weiter. Rückgabe: Bericht über den Tag
  //   { day, weather, moneyBefore, moneyAfter, levelBefore, levelAfter,
  //     income: { riding, hofladen, shop, cafe, research, land, projects, penguins },
  //     produced: { ei: 12, … }, processed: { kaese: 3, … }, harvest: { getreide: 20, … },
  //     births: [{name,type,coat,rarity}], deaths: [{name,type,coat}] (Umzug auf den Gnadenhof), finished: ['Scheune', …],
  //     ridersSent, tournamentToday }
  advanceDay() {
    const s = this.scene;
    const moneyBefore = G.money;
    const levelBefore = G.level;
    G.day++;

    // Wetter
    s.weatherSystem.processNewDay();

    // Tiere: Alter, Hunger, Produktion, Geburten, Baustellen
    const animals = s.animalSystem.processDailyUpdate();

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

    // Einnahmen: Läden, Café, Forschung, Land, Projekte
    const hofladen = s.economySystem.processHofladen();
    const shop = s.economySystem.processShop();
    const cafe = s.economySystem.processCafe();
    const research = s.economySystem.processResearchIncome();
    const land = s.economySystem.processLandIncome();
    const projects = s.projectSystem.processDaily();

    // Aufträge nachfüllen
    s.orderSystem.generateOrders();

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
      income: { riding, hofladen, shop, cafe, research, land: land.income, projects, penguins: animals.penguinIncome },
      produced: animals.produced,
      processed,
      harvest: land.food,
      births: animals.births,
      deaths: animals.deaths,
      finished: animals.finished,
      ridersSent,
      tournamentToday: s.tournamentSystem.isTournamentDay(),
    };
    return this.lastReport;
  }
}
