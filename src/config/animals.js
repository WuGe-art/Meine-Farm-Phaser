/* ══════════════════════════════════════
   Tier-Konfiguration
   ══════════════════════════════════════ */

const ANIMAL_CONFIG = {
  huhn:      { name:'Huhn',      plural:'Hühner',    emoji:'🐔', food:'getreide', foodAmt:2, produces:'ei',          produceAmt:[2,4], gender:true, breedDays:4,  buyCost:15,  sellBase:8,   maxAge:80,  minLevel:1 },
  hund:      { name:'Hund',      plural:'Hunde',     emoji:'🐕', food:'getreide', foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:6,  buyCost:40,  sellBase:20,  maxAge:80,  minLevel:1 },
  kaninchen: { name:'Kaninchen', plural:'Kaninchen',  emoji:'🐰', food:'heu',      foodAmt:1, produces:null,          produceAmt:[0],   gender:true, breedDays:3,  buyCost:20,  sellBase:10,  maxAge:40,  minLevel:2 },
  schwein:   { name:'Schwein',   plural:'Schweine',   emoji:'🐷', food:'schrot',   foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:5,  buyCost:40,  sellBase:20,  maxAge:50,  minLevel:2 },
  kuh:       { name:'Kuh',       plural:'Kühe',       emoji:'🐄', food:'heu',      foodAmt:4, produces:'milch',       produceAmt:[2,3], gender:true, breedDays:9,  buyCost:80,  sellBase:40,  maxAge:70,  minLevel:3 },
  esel:      { name:'Esel',      plural:'Esel',       emoji:'🫏', food:'heu',      foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:10, buyCost:120, sellBase:60,  maxAge:80,  minLevel:4 },
  schaf:     { name:'Schaf',     plural:'Schafe',     emoji:'🐑', food:'heu',      foodAmt:3, produces:'wolle',       produceAmt:[1],   gender:true, breedDays:7,  buyCost:60,  sellBase:30,  maxAge:65,  minLevel:4 },
  pferd:     { name:'Pferd',     plural:'Pferde',     emoji:'🐴', food:'heu',      foodAmt:5, produces:null,          produceAmt:[0],   gender:true, breedDays:11, buyCost:200, sellBase:100, maxAge:85,  minLevel:5 },
  ziege:     { name:'Ziege',     plural:'Ziegen',     emoji:'🐐', food:'heu',      foodAmt:3, produces:'ziegenmilch', produceAmt:[1,2], gender:true, breedDays:6,  buyCost:60,  sellBase:30,  maxAge:65,  minLevel:6 },
  lama:      { name:'Lama',      plural:'Lamas',      emoji:'🦙', food:'heu',      foodAmt:4, produces:'lamawolle',   produceAmt:[1],   gender:true, breedDays:9,  buyCost:150, sellBase:75,  maxAge:70,  minLevel:6 },
  katze:     { name:'Katze',     plural:'Katzen',     emoji:'🐱', food:'schrot',   foodAmt:2, produces:null,          produceAmt:[0],   gender:true, breedDays:5,  buyCost:40,  sellBase:20,  maxAge:80,  minLevel:7 },
  alpaka:    { name:'Alpaka',    plural:'Alpakas',    emoji:'🦙', food:'heu',      foodAmt:3, produces:'alpakawolle', produceAmt:[1,2], gender:true, breedDays:8,  buyCost:200, sellBase:100, maxAge:70,  minLevel:7 },
  pinguin:   { name:'Pinguin',   plural:'Pinguine',   emoji:'🐧', food:'getreide', foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:8,  buyCost:300, sellBase:150, maxAge:100, minLevel:8 },
};

const ANIMAL_NAMES = {
  huhn:      { m:['Hugo','Karl','Fritz','Max','Rudi'],           f:['Piepsi','Goldie','Hilde','Berta','Frieda'] },
  hund:      { m:['Bello','Rex','Buddy','Bruno','Strolch'],      f:['Laika','Bella','Daisy','Lady','Lassie'] },
  kaninchen: { m:['Hopsi','Mümmel','Klopfer','Wuschel','Flocki'],f:['Hoppel','Flöckchen','Schnuffi','Lotti','Brownie'] },
  schwein:   { m:['Oink','Willi','Grunzi','Boris','Rüssel'],     f:['Pinky','Rosie','Trixi','Borsty','Muddy'] },
  kuh:       { m:['Ferdinand','Bruno','Karl','Max','Rudi'],       f:['Berta','Lotte','Mimi','Rosa','Emma'] },
  esel:      { m:['Iaaah','Beppo','Balduin','Störri','Grauchen'],f:['Greta','Lola','Mimi','Grazie','Penny'] },
  schaf:     { m:['Willi','Flauschi','Wolfi','Merino','Bock'],    f:['Wolly','Lampi','Softi','Knuddel','Flocki'] },
  pferd:     { m:['Blitz','Sturm','Nero','Donner','Zeus'],        f:['Bella','Luna','Wolke','Stella','Aurora'] },
  ziege:     { m:['Stinki','Klaus','Mecki','Zorro','Bock'],       f:['Greta','Heidi','Hanni','Nanni','Zicke'] },
  lama:      { m:['Lorenzo','Pablo','Spucki','Diego','Andes'],    f:['Luna','Carmela','Paloma','Sierra','Inca'] },
  katze:     { m:['Felix','Tiger','Leo','Oskar','Whiskers'],      f:['Mimi','Luna','Mauzi','Perle','Schnurri'] },
  alpaka:    { m:['Flausch','Paco','Cusco','Wolki','Sancho'],     f:['Finja','Mochi','Nala','Fluffie','Alpina'] },
  pinguin:   { m:['Pingo','Tux','Frosty','Waddle','Eismann'],     f:['Polari','Frosti','Icy','Snowy','Perla'] },
};

const FOOD_CONFIG = {
  heu:      { name: 'Heu',      emoji: '🌿', buyPrice: 1,  buyAmount: 30 },
  getreide: { name: 'Getreide', emoji: '🌾', buyPrice: 1,  buyAmount: 40 },
  schrot:   { name: 'Schrot',   emoji: '🫘', buyPrice: 1,  buyAmount: 30 },
};

const PRODUCT_CONFIG = {
  ei:          { name: 'Eier',        emoji: '🥚', sellPrice: 6 },
  milch:       { name: 'Milch',       emoji: '🥛', sellPrice: 15 },
  wolle:       { name: 'Wolle',       emoji: '🧶', sellPrice: 10 },
  ziegenmilch: { name: 'Ziegenmilch', emoji: '🐐', sellPrice: 12 },
  lamawolle:   { name: 'Lamawolle',   emoji: '🧶', sellPrice: 14 },
  alpakawolle: { name: 'Alpakawolle', emoji: '🧶', sellPrice: 20 },
};
