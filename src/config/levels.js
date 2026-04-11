/* ══════════════════════════════════════
   Levels, Hofladen, Café, Forschung
   ══════════════════════════════════════ */

const LEVELS = [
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

const HOFLADEN_LEVELS = [
  null,
  { level:1, name:'Marktstand',   priceMult:2.0, capacity:10, cost:500,  buildDays:0, reqTypes:3 },
  { level:2, name:'Hofladen',     priceMult:2.5, capacity:20, cost:2000, buildDays:2, reqTypes:3 },
  { level:3, name:'Bio-Hofladen', priceMult:3.0, capacity:40, cost:5000, buildDays:3, reqTypes:5 },
];

const CAFE_LEVELS = [
  null,
  { level:1, name:'Imbissbude',       income:50,  reqProducts:{ei:2},            cost:3000,  buildDays:4 },
  { level:2, name:'Hofcafé',          income:120, reqProducts:{ei:3,milch:2},    cost:6000,  buildDays:5 },
  { level:3, name:'Bauernrestaurant', income:250, reqProducts:{ei:5,milch:3},    cost:12000, buildDays:7 },
];

const SHOP_LEVELS = [
  null,
  { level:1, name:'Marktstand',      priceMult:2.0, capacity:15, cost:5000,  buildDays:5 },
  { level:2, name:'Dorfladen',       priceMult:2.5, capacity:30, cost:10000, buildDays:6 },
  { level:3, name:'Bio-Feinkost',    priceMult:3.5, capacity:50, cost:20000, buildDays:8 },
];

const RESEARCH_CONFIG = {
  premium_futter:   { name:'Premium-Futter',    emoji:'🥗', cost:600,  days:3, desc:'Milch +25%, Eier +20%' },
  brutkasten:       { name:'Brutkasten',         emoji:'🥚', cost:800,  days:3, desc:'Tragezeit -30%' },
  tierarzt:         { name:'Tierarzt-Station',   emoji:'🏥', cost:1000, days:4, desc:'Tiere leben länger' },
  auto_fuetterung:  { name:'Auto-Fütterung',     emoji:'⚙️', cost:1200, days:4, desc:'Futterverbrauch -20%' },
  marketing:        { name:'Marketing-Kurs',     emoji:'📢', cost:700,  days:2, desc:'Hofladen +50% Kapazität' },
  genetik:          { name:'Genetik-Wissen',     emoji:'🧬', cost:1500, days:5, desc:'Bessere Zucht-Ergebnisse' },
};

const FARMHOUSE_LEVELS = [
  null,
  { level:1, name:'Holzhaus',   emoji:'🏠', cost:0,     buildDays:0, xpBonus:0,    capBonus:0 },
  { level:2, name:'Steinhaus',  emoji:'🏡', cost:2000,  buildDays:3, xpBonus:0.10, capBonus:0 },
  { level:3, name:'Gutshof',    emoji:'🏘️', cost:5000,  buildDays:5, xpBonus:0.20, capBonus:0 },
  { level:4, name:'Herrenhaus mit Gästehaus', emoji:'🏰', cost:15000, buildDays:7, xpBonus:0.30, capBonus:1 },
];
