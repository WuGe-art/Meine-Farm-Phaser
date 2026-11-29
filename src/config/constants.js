/* ══════════════════════════════════════
   Konstanten — Wetter, Jahreszeiten
   ══════════════════════════════════════ */

export const WEATHER_TYPES = {
  sonnig:   { name: 'Sonnig',   emoji: '☀️', prodMult: 1.0 },
  regen:    { name: 'Regen',    emoji: '🌧️', prodMult: 0.9 },
  perfekt:  { name: 'Super!',   emoji: '🌈', prodMult: 1.3 },
  schlecht: { name: 'Sturm',    emoji: '⛈️', prodMult: 0.8 },
};

export const SEASON_CONFIG = {
  fruehling: { name: 'Frühling', emoji: '🌸', bgColor: 0x87CEEB, grassColor: 0x7BC67E,
    weatherChances: { sonnig: 0.40, regen: 0.25, perfekt: 0.25, schlecht: 0.10 } },
  sommer:    { name: 'Sommer',   emoji: '☀️', bgColor: 0x4CA5FF, grassColor: 0x5DB33F,
    weatherChances: { sonnig: 0.35, regen: 0.15, perfekt: 0.30, schlecht: 0.20 } },
  herbst:    { name: 'Herbst',   emoji: '🍂', bgColor: 0x708090, grassColor: 0xB5A642,
    weatherChances: { sonnig: 0.25, regen: 0.30, perfekt: 0.15, schlecht: 0.30 } },
  winter:    { name: 'Winter',   emoji: '❄️', bgColor: 0xB0C4DE, grassColor: 0xD4E6D4,
    weatherChances: { sonnig: 0.20, regen: 0.15, perfekt: 0.15, schlecht: 0.50 } },
};

export const SEASON_ORDER = ['fruehling', 'sommer', 'herbst', 'winter'];
export const DAYS_PER_SEASON = 6;

export const LAND_CONFIG = {
  gras:       { name: 'Weidefläche',  emoji: '🟩', price: 100,  minLevel: 1, color: 0x7BC67E, desc: 'Normales Feld zum Bauen', income: 0 },
  wald:       { name: 'Wald',         emoji: '🌲', price: 200,  minLevel: 3, color: 0x2E7D32, desc: '+10€/Tag Holzverkauf', income: 10 },
  steinbruch: { name: 'Steinbruch',   emoji: '⛏️', price: 300,  minLevel: 4, color: 0x9E9E9E, desc: '+15€/Tag Steinverkauf', income: 15 },
  feld:       { name: 'Getreidefeld', emoji: '🌾', price: 250,  minLevel: 2, color: 0xDEB887, desc: 'Produziert 10 Getreide/Tag', income: 0, produces: { getreide: 10 } },
  heuwiese:   { name: 'Heuwiese',     emoji: '🌿', price: 250,  minLevel: 2, color: 0x8BC34A, desc: 'Produziert 10 Heu/Tag', income: 0, produces: { heu: 10 } },
  bach:       { name: 'Bach',         emoji: '💧', price: 400,  minLevel: 5, color: 0x4FC3F7, desc: '+20€/Tag Fischverkauf', income: 20 },
  teich:      { name: 'Teich',        emoji: '🐟', price: 350,  minLevel: 5, color: 0x0288D1, desc: '+15€/Tag Fischzucht', income: 15 },
  hotel:      { name: 'Gasthof',      emoji: '🏨', price: 2000, minLevel: 8, color: 0xFF8A65, desc: '+200€/Tag, braucht Café', income: 200, requires: 'cafe' },
  blumenfeld: { name: 'Blumenfeld',   emoji: '🌷', price: 150,  minLevel: 2, color: 0xE91E63, desc: '+5€/Tag Blumenverkauf', income: 5 },
  obstgarten: { name: 'Obstgarten',   emoji: '🍎', price: 300,  minLevel: 4, color: 0x4CAF50, desc: '+15€/Tag Obstverkauf', income: 15 },
};
