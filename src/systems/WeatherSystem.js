/* ══════════════════════════════════════
   WeatherSystem — Wetter & Jahreszeiten
   ══════════════════════════════════════ */

class WeatherSystem {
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

    // Hintergrundfarbe ändern
    this.scene.cameras.main.setBackgroundColor(season.bgColor);

    // Gras-Tiles umfärben
    const grid = this.scene.grid;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell.baseTile) {
          if (cell.baseTile.setFillStyle) {
            cell.baseTile.setFillStyle(season.grassColor);
          } else if (cell.baseTile.setTint) {
            cell.baseTile.setTint(season.grassColor);
          }
        }
      }
    }

    // Jahreszeitwechsel-Toast
    const seasonDay = this.getSeasonDay();
    if (seasonDay === 1) {
      const msgs = {
        fruehling: '🌸 Frühling! Blumen blühen!',
        sommer: '☀️ Sommer! Beste Produktionszeit!',
        herbst: '🍂 Herbst! Bereite dich auf den Winter vor.',
        winter: '❄️ Winter! Produktion sinkt.',
      };
      if (msgs[seasonKey]) this.scene.showToast(msgs[seasonKey]);
    }

    // Saisonale Dekoration
    addSeasonalDecoration(this.scene);
  }
}
