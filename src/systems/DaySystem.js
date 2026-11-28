/* ══════════════════════════════════════
   DaySystem — ein Spieltag

   Hier steht die Reihenfolge, in der ein neuer Tag berechnet wird.
   Die Klasse braucht kein Phaser: Sie arbeitet nur mit G, dem Raster
   und den Systemen. So lässt sich ein Tag auch im Test durchrechnen.
   ══════════════════════════════════════ */

class DaySystem {
  constructor(scene) {
    this.scene = scene;
  }

  advanceDay() {
    const s = this.scene;
    G.day++;

    // Wetter
    s.weatherSystem.processNewDay();

    // Tiere: Alter, Hunger, Produktion, Geburten, Baustellen
    s.animalSystem.processDailyUpdate();

    // Überbelegte Ställe ausgleichen (nach Geburten)
    s.buildingSystem.balanceAllStalls();

    // Forschung
    s.researchSystem.processDaily();

    // Einnahmen: Reitstunden, Läden, Café, Forschung, Land
    s.economySystem.processRidingIncome();
    s.economySystem.processHofladen();
    s.economySystem.processShop();
    s.economySystem.processCafe();
    s.economySystem.processResearchIncome();
    s.economySystem.processLandIncome();

    // Aufträge nachfüllen
    s.orderSystem.generateOrders();

    // Ausbau von Farmhaus und Läden
    s.economySystem.processUpgradeConstruction();

    // Läden, deren Ausbau fertig ist, auf den Hof stellen
    s.buildingSystem.syncServiceBuildings();
  }
}
