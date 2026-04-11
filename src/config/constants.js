/* ══════════════════════════════════════
   Konstanten — Wetter, Jahreszeiten
   ══════════════════════════════════════ */

const WEATHER_TYPES = {
  sonnig:   { name: 'Sonnig',   emoji: '☀️', prodMult: 1.0 },
  regen:    { name: 'Regen',    emoji: '🌧️', prodMult: 0.9 },
  perfekt:  { name: 'Super!',   emoji: '🌈', prodMult: 1.3 },
  schlecht: { name: 'Sturm',    emoji: '⛈️', prodMult: 0.8 },
};

const SEASON_CONFIG = {
  fruehling: { name: 'Frühling', emoji: '🌸', bgColor: 0x87CEEB, grassColor: 0x7BC67E,
    weatherChances: { sonnig: 0.40, regen: 0.25, perfekt: 0.25, schlecht: 0.10 } },
  sommer:    { name: 'Sommer',   emoji: '☀️', bgColor: 0x4CA5FF, grassColor: 0x5DB33F,
    weatherChances: { sonnig: 0.35, regen: 0.15, perfekt: 0.30, schlecht: 0.20 } },
  herbst:    { name: 'Herbst',   emoji: '🍂', bgColor: 0x708090, grassColor: 0xB5A642,
    weatherChances: { sonnig: 0.25, regen: 0.30, perfekt: 0.15, schlecht: 0.30 } },
  winter:    { name: 'Winter',   emoji: '❄️', bgColor: 0xB0C4DE, grassColor: 0xD4E6D4,
    weatherChances: { sonnig: 0.20, regen: 0.15, perfekt: 0.15, schlecht: 0.50 } },
};

const SEASON_ORDER = ['fruehling', 'sommer', 'herbst', 'winter'];
const DAYS_PER_SEASON = 6;
