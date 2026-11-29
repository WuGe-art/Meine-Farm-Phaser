/* ══════════════════════════════════════
   TournamentSystem — Reitturniere

   Alle 6 Tage (am letzten Tag jeder Jahreszeit) ist Turnier. Jedes
   erwachsene Pferd darf an diesem Tag einmal antreten, in einer von drei
   Ligen. Es zählt das Können des Pferdes (wächst durch Reitstunden), ein
   bisschen seine Zufriedenheit und etwas Glück.
   Daten: TOURNAMENT_LEAGUES in src/config/content.js.
   ══════════════════════════════════════ */

import { HORSE_SKILL_MAX, TOURNAMENT_EVERY_DAYS, TOURNAMENT_FIELD, TOURNAMENT_LEAGUES, TOURNAMENT_RIVALS } from '../config/content.js';
import { G } from '../utils/SaveManager.js';

export class TournamentSystem {
  constructor(scene) {
    this.scene = scene;
  }

  isTournamentDay(day = G.day) {
    return day % TOURNAMENT_EVERY_DAYS === 0;
  }

  daysUntilNext() {
    return (TOURNAMENT_EVERY_DAYS - (G.day % TOURNAMENT_EVERY_DAYS)) % TOURNAMENT_EVERY_DAYS;
  }

  // Erwachsene Pferde, bestes Können zuerst
  getHorses() {
    return G.animals
      .filter(a => this.scene.ridingSystem.isRidingHorse(a))
      .sort((a, b) => (b.skill || 0) - (a.skill || 0));
  }

  hasCompetedToday(animal) {
    return animal._tournamentDay === G.day;
  }

  // Warum ein Start nicht geht (null = alles in Ordnung)
  getBlocker(animal, leagueKey) {
    const league = TOURNAMENT_LEAGUES[leagueKey];
    if (!league) return 'Unbekanntes Turnier';
    if (!this.isTournamentDay()) return `Das nächste Turnier ist in ${this.daysUntilNext()} Tagen`;
    if (!this.scene.ridingSystem.isRidingHorse(animal)) return 'Nur erwachsene Pferde dürfen starten';
    if (this.hasCompetedToday(animal)) return `${animal.name} ist heute schon gestartet`;
    if (G.level < league.minLevel) return `${league.name} gibt es ab Level ${league.minLevel}`;
    if (G.money < league.fee) return `Die Startgebühr kostet ${league.fee}€`;
    return null;
  }

  // Punkte eines Pferdes: Können + etwas Zufriedenheit + Glück (0–20)
  scoreFor(skill, happy) {
    return skill + happy * 0.15 + Math.random() * 20;
  }

  // Antreten. Rückgabe: { place, prize, league, ranking: [{ name, score, you }] } oder null
  enter(animal, leagueKey) {
    const blocker = this.getBlocker(animal, leagueKey);
    if (blocker) {
      this.scene.showToast(`⚠️ ${blocker}`);
      return null;
    }
    const league = TOURNAMENT_LEAGUES[leagueKey];
    this.scene.progressionSystem.spendMoney(league.fee);

    const ranking = [{ name: animal.name, score: this.scoreFor(animal.skill || 0, animal.happy), you: true }];
    const names = [...TOURNAMENT_RIVALS].sort(() => Math.random() - 0.5);
    const [lo, hi] = league.rivals;
    for (let i = 0; i < TOURNAMENT_FIELD; i++) {
      ranking.push({ name: names[i], score: this.scoreFor(lo + Math.random() * (hi - lo), 75), you: false });
    }
    ranking.sort((a, b) => b.score - a.score);
    const place = ranking.findIndex(r => r.you) + 1;
    const prize = league.prizes[place - 1] || 0;

    animal._tournamentDay = G.day;
    animal.skill = Math.min(HORSE_SKILL_MAX, (animal.skill || 0) + 1);   // Erfahrung
    G.stats.tournaments++;
    if (place <= 3) {
      animal.ribbons = (animal.ribbons || 0) + 1;
      G.trophies[leagueKey][place - 1]++;
    }
    if (place === 1) G.stats.tournamentsWon++;
    if (prize > 0) this.scene.progressionSystem.earn(prize);
    this.scene.updateHUD();

    return { place, prize, league: leagueKey, ranking };
  }
}
