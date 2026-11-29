/* ══════════════════════════════════════
   Levels, Hofladen, Café, Forschung
   ══════════════════════════════════════ */

export const LEVELS = [
  { level:1,  xp:0,      title:'🌱 Anfänger',         badge:'🌱 Lv1' },
  { level:2,  xp:150,    title:'🌿 Lehrling',         badge:'🌿 Lv2' },
  { level:3,  xp:400,    title:'🌾 Bauer',            badge:'🌾 Lv3' },
  { level:4,  xp:900,    title:'🐑 Schäfer',          badge:'🐑 Lv4' },
  { level:5,  xp:1800,   title:'🐴 Pferdeflüsterer',  badge:'🐴 Lv5' },
  { level:6,  xp:3500,   title:'🐐 Hirte',            badge:'🐐 Lv6' },
  { level:7,  xp:6000,   title:'🐱 Tierfreund',       badge:'🐱 Lv7' },
  { level:8,  xp:9500,   title:'🐧 Zoohalter',        badge:'🐧 Lv8' },
  { level:9,  xp:14000,  title:'⭐ Meisterbauer',      badge:'⭐ Lv9' },
  { level:10, xp:20000,  title:'👑 Farmlegende',      badge:'👑 Lv10' },
  { level:11, xp:28000,  title:'🌟 Meisterfarmerin',  badge:'🌟 Lv11' },
  { level:12, xp:38000,  title:'💎 Diamantbauer',     badge:'💎 Lv12' },
  { level:13, xp:50000,  title:'🏆 Champion',         badge:'🏆 Lv13' },
  { level:14, xp:65000,  title:'🌍 Weltbauer',        badge:'🌍 Lv14' },
  { level:15, xp:85000,  title:'✨ Legende',          badge:'✨ Lv15' },
  { level:16, xp:110000, title:'🔥 Unstoppbar',       badge:'🔥 Lv16' },
  { level:17, xp:140000, title:'💫 Mythisch',         badge:'💫 Lv17' },
  { level:18, xp:175000, title:'🌈 Regenbogenfarm',   badge:'🌈 Lv18' },
  { level:19, xp:220000, title:'👑 Kaiser der Felder',badge:'👑 Lv19' },
  { level:20, xp:280000, title:'🦄 Einhorn-Status',   badge:'🦄 Lv20' },
];

export const HOFLADEN_LEVELS = [
  null,
  { level:1, name:'Marktstand',   priceMult:2.0, capacity:10, cost:200,  buildDays:0, reqTypes:2 },
  { level:2, name:'Hofladen',     priceMult:2.5, capacity:20, cost:800,  buildDays:1, reqTypes:3 },
  { level:3, name:'Bio-Hofladen', priceMult:3.0, capacity:40, cost:2500, buildDays:2, reqTypes:4 },
];

export const CAFE_LEVELS = [
  null,
  { level:1, name:'Imbissbude',       income:50,  reqProducts:{ei:2},            cost:1000,  buildDays:2 },
  { level:2, name:'Hofcafé',          income:120, reqProducts:{ei:3,milch:2},    cost:3000,  buildDays:3 },
  { level:3, name:'Bauernrestaurant', income:250, reqProducts:{ei:5,milch:3},    cost:8000,  buildDays:5 },
];

export const SHOP_LEVELS = [
  null,
  { level:1, name:'Marktstand',      priceMult:2.0, capacity:15, cost:5000,  buildDays:5 },
  { level:2, name:'Dorfladen',       priceMult:2.5, capacity:30, cost:10000, buildDays:6 },
  { level:3, name:'Bio-Feinkost',    priceMult:3.5, capacity:50, cost:20000, buildDays:8 },
];

export const RESEARCH_CONFIG = {
  premium_futter:   { name:'Premium-Futter',    emoji:'🥗', cost:600,  days:3, desc:'Milch +25%, Eier +20%' },
  brutkasten:       { name:'Brutkasten',         emoji:'🥚', cost:800,  days:3, desc:'Tragezeit -30%' },
  tierarzt:         { name:'Tierarzt-Station',   emoji:'🏥', cost:1000, days:4, desc:'Tiere leben 20% länger' },
  auto_fuetterung:  { name:'Auto-Fütterung',     emoji:'⚙️', cost:1200, days:4, desc:'Tiere werden 20% langsamer hungrig' },
  marketing:        { name:'Marketing-Kurs',     emoji:'📢', cost:700,  days:2, desc:'Hofladen verkauft 50% mehr pro Tag' },
  genetik:          { name:'Genetik-Wissen',     emoji:'🧬', cost:1500, days:5, desc:'25% Zwillinge, seltene Farben doppelt so oft' },
};

// Wirkung der Forschungen — eine Stelle für alle Zahlen
export const RESEARCH_EFFECTS = {
  premiumMilk: 1.25,      // premium_futter: Milch & Ziegenmilch
  premiumEggs: 1.20,      // premium_futter: Eier
  breedDaysMult: 0.70,    // brutkasten
  lifespanBonus: 0.20,    // tierarzt
  hungerPerDay: 12,       // auto_fuetterung (sonst HUNGER_PER_DAY)
  hofladenCapMult: 1.5,   // marketing
  twinChance: 0.25,       // genetik
  rareCoatMult: 2,        // genetik: seltene Fellfarben doppelt so oft
};
export const HUNGER_PER_DAY = 15;

// Tägliches Einkommen der Forschungs-Gebäude
export const RESEARCH_BUILDING_INCOME = {
  tierarzt: 30, brutkasten: 15, auto_fuetterung: 10,
  marketing_buero: 40, genetik_labor: 50, premium_kueche: 25,
};
export const RESEARCH_BUILDING_INCOME_DESC = {
  tierarzt: 'Behandlungen für Nachbar-Höfe', brutkasten: 'Brut-Service für andere Farmer',
  auto_fuetterung: 'Futter-Effizienz-Beratung', marketing_buero: 'Werbung für andere Höfe',
  genetik_labor: 'Genetik-Beratung', premium_kueche: 'Premium-Futter verkaufen',
};

// Verkaufspreis eines Tiers je Altersstufe (Anteil vom Grundpreis)
export const SELL_PRICE_BY_STAGE = { baby: 0.5, young: 0.5, adult: 1.0, senior: 0.3, old: 0.3 };

// Titel ohne führendes Emoji, z. B. für die Spielstand-Liste
export function getLevelTitleText(level) {
  const lv = LEVELS.find(l => l.level === level);
  if (!lv) return `Level ${level}`;
  return lv.title.replace(/^\S+\s+/, '');
}

export const FARMHOUSE_LEVELS = [
  null,
  { level:1, name:'Holzhaus',   emoji:'🏠', cost:0,     buildDays:0, xpBonus:0,    capBonus:0 },
  { level:2, name:'Steinhaus',  emoji:'🏡', cost:800,   buildDays:2, xpBonus:0.10, capBonus:0 },
  { level:3, name:'Gutshof',    emoji:'🏘️', cost:2500,  buildDays:3, xpBonus:0.20, capBonus:0 },
  { level:4, name:'Herrenhaus', emoji:'🏰', cost:8000,  buildDays:5, xpBonus:0.30, capBonus:1 },
];

// Level, das zu einer XP-Zahl gehört (eine Tabelle: LEVELS)
export function levelForXp(xp) {
  let level = 1;
  for (const lv of LEVELS) {
    if (xp >= lv.xp) level = lv.level;
    else break;
  }
  return level;
}
