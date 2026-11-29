/* ══════════════════════════════════════
   Tier-Konfiguration
   ══════════════════════════════════════ */

export const ANIMAL_CONFIG = {
  huhn:      { name:'Huhn',      plural:'Hühner',    emoji:'🐔', food:'getreide', foodAmt:2, produces:'ei',          produceAmt:[2,4], gender:true, breedDays:4,  buyCost:15,  sellBase:8,   maxAge:80,  minLevel:1 },
  hund:      { name:'Hund',      plural:'Hunde',     emoji:'🐕', food:'getreide', foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:6,  buyCost:40,  sellBase:20,  maxAge:80,  minLevel:1 },
  kaninchen: { name:'Kaninchen', plural:'Kaninchen',  emoji:'🐰', food:'heu',      foodAmt:1, produces:null,          produceAmt:[0],   gender:true, breedDays:3,  buyCost:20,  sellBase:10,  maxAge:40,  minLevel:2 },
  schwein:   { name:'Schwein',   plural:'Schweine',   emoji:'🐷', food:'schrot',   foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:5,  buyCost:40,  sellBase:20,  maxAge:50,  minLevel:2 },
  kuh:       { name:'Kuh',       plural:'Kühe',       emoji:'🐄', food:'heu',      foodAmt:4, produces:'milch',       produceAmt:[2,3], gender:true, breedDays:9,  buyCost:80,  sellBase:40,  maxAge:70,  minLevel:3 },
  esel:      { name:'Esel',      plural:'Esel',       emoji:'🫏', food:'heu',      foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:10, buyCost:120, sellBase:60,  maxAge:80,  minLevel:4 },
  schaf:     { name:'Schaf',     plural:'Schafe',     emoji:'🐑', food:'heu',      foodAmt:3, produces:'wolle',       produceAmt:[1],   gender:true, breedDays:7,  buyCost:60,  sellBase:30,  maxAge:65,  minLevel:4 },
  pferd:     { name:'Pferd',     plural:'Pferde',     emoji:'🐴', food:'heu',      foodAmt:5, produces:null,          produceAmt:[0],   gender:true, breedDays:11, buyCost:200, sellBase:100, maxAge:85,  minLevel:5 },
  ziege:     { name:'Ziege',     plural:'Ziegen',     emoji:'🐐', food:'heu',      foodAmt:3, produces:'ziegenmilch', produceAmt:[1,2], gender:true, breedDays:6,  buyCost:60,  sellBase:30,  maxAge:65,  minLevel:5 },
  lama:      { name:'Lama',      plural:'Lamas',      emoji:'🦙', food:'heu',      foodAmt:4, produces:'lamawolle',   produceAmt:[1],   gender:true, breedDays:9,  buyCost:150, sellBase:75,  maxAge:70,  minLevel:6 },
  katze:     { name:'Katze',     plural:'Katzen',     emoji:'🐱', food:'schrot',   foodAmt:2, produces:null,          produceAmt:[0],   gender:true, breedDays:5,  buyCost:40,  sellBase:20,  maxAge:80,  minLevel:7 },
  alpaka:    { name:'Alpaka',    plural:'Alpakas',    emoji:'🦙', food:'heu',      foodAmt:3, produces:'alpakawolle', produceAmt:[1,2], gender:true, breedDays:8,  buyCost:200, sellBase:100, maxAge:70,  minLevel:7 },
  pinguin:   { name:'Pinguin',   plural:'Pinguine',   emoji:'🐧', food:'getreide', foodAmt:3, produces:null,          produceAmt:[0],   gender:true, breedDays:8,  buyCost:300, sellBase:150, maxAge:100, minLevel:8 },
};

export const ANIMAL_NAMES = {
  huhn: {
    m:['Hugo','Karl','Fritz','Max','Rudi','Gockel','Hahn','Kiki','Koko','Erwin','Gustav','Helmut','Otto','Werner','Siggi','Alois','Theo','Fiete','Hansi','Pepe','Gacker','Kikeriki','Seppl','Waldo','Ewald'],
    f:['Piepsi','Goldie','Hilde','Berta','Frieda','Gerda','Trude','Erna','Helga','Klara','Rosi','Liesel','Gundel','Elfriede','Magda','Anneliese','Dörte','Brunhilde','Hedwig','Gertrud','Luise','Marga','Ilse','Ursel','Hannelore']
  },
  hund: {
    m:['Bello','Rex','Buddy','Bruno','Strolch','Hasso','Waldi','Fido','Pluto','Baron','Cäsar','Django','Rocky','Max','Lump','Prinz','Tiger','Wotan','Arko','Floki','Sammy','Oskar','Jack','Spike','Thor'],
    f:['Laika','Bella','Daisy','Lady','Lassie','Luna','Susi','Hexe','Nala','Sheba','Cleo','Greta','Hera','Kira','Mona','Roxy','Stella','Wilma','Zara','Abby','Frieda','Heidi','Alma','Nelli','Sissi']
  },
  kaninchen: {
    m:['Hopsi','Mümmel','Klopfer','Wuschel','Flocki','Stupsi','Löffel','Puschel','Flitzer','Krümel','Nager','Rammler','Schnüffel','Hops','Bunny','Pepper','Nougat','Mokka','Cookie','Brownie','Muffin','Caramel','Schoko','Hasbert','Knopf'],
    f:['Hoppel','Flöckchen','Schnuffi','Lotti','Brownie','Miffy','Lilly','Mümmelchen','Schneeflöckchen','Daisy','Cinnamon','Rosie','Pünktchen','Schneeflocke','Honey','Mopsi','Perle','Nelly','Flocke','Bonnie','Maple','Hazel','Willow','Cocoa','Praline']
  },
  schwein: {
    m:['Oink','Willi','Grunzi','Boris','Rüssel','Porky','Babe','Trüffel','Schwarte','Specki','Ferkel','Schnüffel','Rudi','Piggy','Quiek','Knorzi','Schnitzel','Wutz','Borsti','Dickerchen','Eber','Pummel','Knödel','Kurti','Schinki'],
    f:['Pinky','Rosie','Trixi','Borsty','Muddy','Peppa','Schnecki','Trudi','Wilma','Ferkelchen','Grunzli','Miss Piggy','Rüsselchen','Susi','Dorothea','Lulu','Mampfi','Nelli','Fritzi','Gertrude','Brunhilde','Wutzeline','Bärbel','Heidi','Röschen']
  },
  kuh: {
    m:['Ferdinand','Bruno','Karl','Max','Rudi','Bulle','Stier','Oskar','Fridolin','Herkules','Samson','Brumm','Flecki','Beppo','Heinrich','Gustav','Moritz','Sepp','Hannes','Xaver','Alois','Kaspar','Wastl','Zenzi','Bartl'],
    f:['Berta','Lotte','Mimi','Rosa','Emma','Elsa','Alma','Flora','Liesel','Margot','Gundi','Edeltraut','Adelheid','Milka','Daisy','Anni','Zenzi','Burgl','Vroni','Resi','Senta','Monika','Gretel','Kathi','Heidi']
  },
  esel: {
    m:['Iaaah','Beppo','Balduin','Störri','Grauchen','Esel','Pedro','Sancho','Benjamin','Fridolin','Langöhrchen','Murri','Stubbs','Kasper','Trottel','Romeo','Basil','Charlie','Murphy','Theo','Anton','Pauli','Moritz','Alfons','Pepe'],
    f:['Greta','Lola','Mimi','Grazie','Penny','Rosalinde','Dolly','Esmeralda','Fanny','Griselda','Mathilde','Scheherazade','Bella','Sissi','Hermine','Pauline','Auguste','Frieda','Karoline','Amelie','Josephine','Ottilie','Luise','Henriette','Babette']
  },
  schaf: {
    m:['Willi','Flauschi','Wolfi','Merino','Bock','Shaun','Schäfchen','Wolli','Böckchen','Locki','Mäh','Schnucki','Lamm','Flecki','Balu','Benno','Knuddel','Moppi','Teddi','Schaf','Kuschel','Plüschi','Bommel','Socke','Poldi'],
    f:['Wolly','Lampi','Softi','Knuddel','Flocki','Dolly','Molly','Flöckchen','Wölkchen','Schneeflocke','Locke','Mähli','Schäfin','Wolle','Bärbel','Elfie','Heidi','Margot','Trudel','Uschi','Susi','Puschel','Wanda','Minna','Liesel']
  },
  pferd: {
    m:['Blitz','Sturm','Nero','Donner','Zeus','Tornado','Shadow','Falcon','Spirit','Apollo','Odin','Hengst','Mustang','Rebel','Thunder','Fury','Arrow','Comet','Titan','Eclipse','Sultan','Gatsby','Lancelot','Merlin','Pegasus'],
    f:['Bella','Luna','Wolke','Stella','Aurora','Galopp','Sunny','Stute','Starlight','Destiny','Grace','Misty','Ginger','Sahara','Cleo','Harmony','Jewel','Lara','Mystique','Nova','Artemis','Calypso','Diva','Elvira','Felina']
  },
  ziege: {
    m:['Stinki','Klaus','Mecki','Zorro','Bock','Rambo','Hektor','Zottel','Geißbock','Kalle','Casanova','Dieter','Erwin','Frechdachs','Grummel','Hennes','Isidor','Jupp','Knorr','Leopold','Moppel','Norbert','Oswald','Quentin','Racker'],
    f:['Greta','Heidi','Hanni','Nanni','Zicke','Gerda','Mechthild','Anneliese','Bärbel','Dörte','Elfriede','Frieda','Gitta','Helma','Irmgard','Jutta','Klothilde','Lieselotte','Margit','Nora','Ottilie','Paula','Resi','Signe','Trude']
  },
  lama: {
    m:['Lorenzo','Pablo','Spucki','Diego','Andes','Cusco','Machu','Pedro','Carlos','Ernesto','Felipe','Gonzalo','Hector','Ignacio','Julio','Kuzco','Luis','Manuel','Nacho','Oscar','Paco','Quito','Rafael','Santiago','Tiago'],
    f:['Luna','Carmela','Paloma','Sierra','Inca','Alma','Bonita','Dolores','Estrella','Frida','Gloria','Hermosa','Isabella','Juanita','Katarina','Luciana','Marisol','Nuria','Olivia','Pilar','Querida','Rosa','Soledad','Teresa','Valentina']
  },
  katze: {
    m:['Felix','Tiger','Leo','Oskar','Whiskers','Garfield','Tom','Simba','Salem','Boris','Moritz','Findus','Milo','Gizmo','Shadow','Merlin','Socke','Sammy','Blacky','Mohrle','Charlie','Dante','Elvis','Fuzzy','Hobbes'],
    f:['Mimi','Luna','Mauzi','Perle','Schnurri','Kitty','Nala','Cleo','Susi','Miezi','Minki','Isis','Bella','Daisy','Feli','Gina','Hexe','Ivy','Jasmin','Kiara','Lilli','Molly','Nelly','Olivia','Pandora']
  },
  alpaka: {
    m:['Flausch','Paco','Cusco','Wolki','Sancho','Alfredo','Bruno','Chico','Domingo','Eduardo','Fernando','Guapo','Hugo','Inti','Joaquin','Kuschel','Llamo','Marco','Nico','Orlando','Plüsch','Quinn','Ramon','Silvio','Teo'],
    f:['Finja','Mochi','Nala','Fluffie','Alpina','Amira','Bonita','Camila','Dulce','Elena','Florencia','Graciela','Helena','Imelda','Jacinta','Kiana','Lela','Mariposa','Nieve','Oriana','Perla','Querida','Rosalina','Selena','Tatiana']
  },
  pinguin: {
    m:['Pingo','Tux','Frosty','Waddle','Eismann','Skipper','Kowalski','Rico','Private','Happy','Mumble','Tapper','Lovelace','Norbert','Scooter','Eisberg','Flipper','Gletscher','Iglu','Kälte','Polaris','Schneemann','Torpedo','Udo','Viktor'],
    f:['Polari','Frosti','Icy','Snowy','Perla','Gloria','Aurora','Bianca','Crystal','Elsa','Fjella','Glacie','Helene','Iris','Jökla','Kirsche','Lavinia','Misty','Nixe','Opal','Polara','Questa','Reina','Stella','Tundra']
  },
};

export const FOOD_CONFIG = {
  heu:      { name: 'Heu',      emoji: '🌿', buyPrice: 1,  buyAmount: 30 },
  getreide: { name: 'Getreide', emoji: '🌾', buyPrice: 1,  buyAmount: 40 },
  schrot:   { name: 'Schrot',   emoji: '🫘', buyPrice: 1,  buyAmount: 30 },
};

export const PRODUCT_CONFIG = {
  ei:          { name: 'Eier',        emoji: '🥚', sellPrice: 6 },
  milch:       { name: 'Milch',       emoji: '🥛', sellPrice: 15 },
  wolle:       { name: 'Wolle',       emoji: '🧶', sellPrice: 10 },
  ziegenmilch: { name: 'Ziegenmilch', emoji: '🐐', sellPrice: 12 },
  lamawolle:   { name: 'Lamawolle',   emoji: '🧶', sellPrice: 14 },
  alpakawolle: { name: 'Alpakawolle', emoji: '🧶', sellPrice: 20 },
};
