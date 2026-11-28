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
  //   { day, weather, moneyBefore, moneyAfter,
  //     income: { riding, hofladen, shop, cafe, research, land, penguins },
  //     produced: { ei: 12, … }, births: [{name,type}], deaths: [{name,type}],
  //     finished: ['Scheune', …] }
  advanceDay() {
    const s = this.scene;
    const moneyBefore = G.money;
    G.day++;

    // Wetter
    s.weatherSystem.processNewDay();

    // Tiere: Alter, Hunger, Produktion, Geburten, Baustellen
    const animals = s.animalSystem.processDailyUpdate();

    // Überbelegte Ställe ausgleichen (nach Geburten)
    s.buildingSystem.balanceAllStalls();

    // Forschung
    s.researchSystem.processDaily();

    // Einnahmen: Reitstunden, Läden, Café, Forschung, Land
    const income = {
      riding: s.economySystem.processRidingIncome(),
      hofladen: s.economySystem.processHofladen(),
      shop: s.economySystem.processShop(),
      cafe: s.economySystem.processCafe(),
      research: s.economySystem.processResearchIncome(),
      land: s.economySystem.processLandIncome(),
      penguins: animals.penguinIncome,
    };

    // Aufträge nachfüllen
    s.orderSystem.generateOrders();

    // Ausbau von Farmhaus und Läden
    s.economySystem.processUpgradeConstruction();

    // Läden, deren Ausbau fertig ist, auf den Hof stellen
    s.buildingSystem.syncServiceBuildings();

    this.lastReport = {
      day: G.day,
      weather: G.weather,
      moneyBefore,
      moneyAfter: G.money,
      income,
      produced: animals.produced,
      births: animals.births,
      deaths: animals.deaths,
      finished: animals.finished,
    };
    return this.lastReport;
  }
}
