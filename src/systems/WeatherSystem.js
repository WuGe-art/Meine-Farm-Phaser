/* ══════════════════════════════════════
   WeatherSystem — Wetter & Jahreszeiten
   ══════════════════════════════════════ */

import { DAYS_PER_SEASON, SEASON_CONFIG, SEASON_ORDER, WEATHER_TYPES } from '../config/constants.js';
import { SEASON_EFFECTS } from '../config/life.js';
import { G } from '../utils/SaveManager.js';
import { addSeasonalDecoration } from '../render/effects.js';

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
  }

  getSeason() {
    const idx = Math.floor(((G.day - 1) % (DAYS_PER_SEASON * 4)) / DAYS_PER_SEASON);
    return SEASON_ORDER[idx];
  }

  getSeasonDay() {
    return ((G.day - 1) % DAYS_PER_SEASON) + 1;
  }

  getSeasonConfig() {
    return SEASON_CONFIG[this.getSeason()];
  }

  // Was diese Jahreszeit bewirkt: { title, text, woolMult | holidayMult | harvestMult | processedMult }
  getSeasonEffect() {
    return SEASON_EFFECTS[this.getSeason()] || {};
  }

  // Ein Satz für Meldungen: „🌸 Frühling: Schafschur! Schafe … geben doppelt so viel Wolle."
  describeSeason() {
    const season = this.getSeasonConfig();
    const effect = this.getSeasonEffect();
    return `${season.emoji} ${season.name}: ${effect.title}! ${effect.text}`;
  }

  generateWeather() {
    const season = this.getSeasonConfig();
    const chances = season.weatherChances;
    const roll = Math.random();
    let cumulative = 0;
    for (const [type, chance] of Object.entries(chances)) {
      cumulative += chance;
      if (roll <= cumulative) return type;
    }
    return 'sonnig';
  }

  getProductionMultiplier() {
    const wt = WEATHER_TYPES[G.weather] || WEATHER_TYPES.sonnig;
    return wt.prodMult;
  }

  processNewDay() {
    // Forecast-System: heutiges Wetter aus Vorhersage nehmen, neue Tage auffüllen
    if (!G.weatherForecast) G.weatherForecast = [];
    if (G.weatherForecast.length > 0) {
      G.weather = G.weatherForecast.shift();
    } else {
      G.weather = this.generateWeather();
    }
    while (G.weatherForecast.length < 3) {
      G.weatherForecast.push(this.generateWeather());
    }
  }

  // Jahreszeit-Visuals auf die Farm anwenden
  applySeasonVisuals() {
    const season = this.getSeasonConfig();
    const seasonKey = this.getSeason();

    // Wiese, wildes Land und Hintergrund in der Farbe der Jahreszeit
    // (siehe GridRenderer.getBaseTileStyle)
    this.scene.applyAllTileStyles();

    // Jahreszeitwechsel-Toast
    const seasonDay = this.getSeasonDay();
    if (seasonDay === 1 && SEASON_EFFECTS[seasonKey]) this.scene.showToast(this.describeSeason());

    // Saisonale Dekoration
    addSeasonalDecoration(this.scene);
  }
}
