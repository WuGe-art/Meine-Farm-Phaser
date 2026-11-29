/* ══════════════════════════════════════
   EventSystem — Ereignisse

   An etwa jedem vierten Morgen passiert etwas: Der Fuchs schleicht um den
   Hühnerstall, eine Schulklasse kommt, es ist Markttag …
   Die meisten Ereignisse sind gut, die schlechten sind mild. Tiere gehen
   dabei nie verloren.

   Zustand: G.event = { id, day } — das Ereignis des heutigen Tages
   (wichtig für den Markttag, der den ganzen Tag gilt).
   ══════════════════════════════════════ */

import { formatNumber, randInt } from '../utils/helpers.js';
import { ANIMAL_CONFIG, FOOD_CONFIG } from '../config/animals.js';
import { coatsOfRarity } from '../config/content.js';
import { EVENT_CHANCE, EVENT_FIRST_DAY, EVENT_INFO, FOUNDLINGS, MARKET_PRICE_MULT } from '../config/life.js';
import { G } from '../utils/SaveManager.js';

export class EventSystem {
  constructor(scene) {
    this.scene = scene;
    this.chance = EVENT_CHANCE;   // Tests stellen das auf 0 oder 1
  }

  // Jedes Ereignis: when() → ist es heute möglich?  run() → { text, money }
  //   money > 0: Einnahme (schon gebucht) · money < 0: Ausgabe (schon gebucht)
  get events() {
    const s = this.scene;
    const jobs = s.jobSystem;
    const hens = () => G.animals.filter(a => a.type === 'huhn');
    return {
      fuchs: {
        when: () => hens().length > 0,
        run: () => {
          const dog = jobs.guardDog();
          if (dog) {
            dog.happy = Math.min(100, dog.happy + 10);
            return { text: `${dog.name} hat den Fuchs verjagt. Nichts ist passiert!` };
          }
          const lost = Math.min(G.products.ei || 0, randInt(4, 10));
          if (lost === 0) return { text: 'Er hat nichts gefunden und ist wieder abgezogen.' };
          G.products.ei -= lost;
          return { text: `Er hat ${lost} Eier stibitzt. Ein Wachhund würde ihn verjagen.` };
        },
      },

      schulklasse: {
        when: () => G.animals.length >= 5,
        run: () => {
          const species = s.progressionSystem.getAnimalTypes();
          const money = Math.round(20 * species * jobs.visitorMult());
          s.progressionSystem.earn(money, { float: false });
          return { text: `Die Kinder bestaunen deine ${species} Tierarten: +${formatNumber(money)}€`, money };
        },
      },

      markt: {
        when: () => G.level >= 2,
        run: () => ({ text: 'Wer heute Produkte von Hand verkauft, bekommt 50 % mehr.' }),
      },

      ausreisser: {
        when: () => G.animals.filter(a => a.buildingId).length >= 3,
        run: () => {
          const housed = G.animals.filter(a => a.buildingId);
          const runaway = housed[randInt(0, housed.length - 1)];
          const dog = jobs.guardDog();
          if (dog && dog !== runaway) return { text: `${runaway.name} ist ausgebüxt. ${dog.name} hat die Spur gleich gefunden!` };
          runaway.hunger = Math.min(runaway.hunger, 20);
          runaway.happy = Math.max(0, runaway.happy - 20);
          return { text: `${runaway.name} war ausgebüxt und kam hungrig zurück.` };
        },
      },

      zaun: {
        when: () => G.weather === 'schlecht' && G.day > 10 && G.money >= 100,
        run: () => {
          const cost = Math.min(Math.floor(G.money), 20 * G.level);
          G.money -= cost;
          return { text: `Die Reparatur kostet ${formatNumber(cost)}€.`, money: -cost };
        },
      },

      nachbarin: {
        when: () => true,
        run: () => {
          for (const key of Object.keys(FOOD_CONFIG)) G.food[key] = (G.food[key] || 0) + 20;
          return { text: 'Sie bringt Futter vorbei: 20 von jeder Sorte.' };
        },
      },

      fund: {
        when: () => true,
        run: () => {
          const money = 20 * G.level + randInt(0, 50);
          s.progressionSystem.earn(money, { float: false });
          return { text: `Beim Pflügen lagen alte Münzen in der Erde: +${formatNumber(money)}€`, money };
        },
      },

      findelkind: {
        when: () => this.foundlingTypes().length > 0,
        run: () => {
          const types = this.foundlingTypes();
          const type = types[randInt(0, types.length - 1)];
          // Jedes vierte Findelkind hat eine besondere Farbe
          const special = coatsOfRarity(type, 2);
          const coat = special.length && Math.random() < 0.25 ? special[randInt(0, special.length - 1)] : undefined;
          const baby = s.animalSystem.createAnimal(type, Math.random() < 0.5 ? 'm' : 'f', 0, coat);
          baby.hunger = 60;
          G.animals.push(baby);
          s.animalSystem.assignToBuilding(baby, s.animalSystem.findAvailableStalls(type)[0]);
          return { text: `Vor der Tür saß ${FOUNDLINGS[type]}. ${baby.name} wohnt jetzt bei dir!` };
        },
      },

      grossauftrag: {
        when: () => s.orderSystem.possibleProducts().length > 0,
        run: () => {
          const order = s.orderSystem.addBigOrder();
          return { text: `Ein Gasthaus bestellt groß: „${order.title}" bringt ${formatNumber(order.bonus)}€.` };
        },
      },
    };
  }

  // Arten, die als Findelkind kommen können: freigeschaltet und mit freiem Stallplatz
  foundlingTypes() {
    return Object.keys(FOUNDLINGS).filter(type =>
      ANIMAL_CONFIG[type].minLevel <= G.level && this.scene.animalSystem.findAvailableStalls(type).length > 0);
  }

  // IDs der Ereignisse, die heute möglich sind.
  // Im einfachen Modus nur solche, die nichts kosten.
  possible() {
    return Object.entries(this.events)
      .filter(([id, e]) => !(G.easy && EVENT_INFO[id].harsh) && e.when())
      .map(([id]) => id);
  }

  // Ein Ereignis auslösen. Rückgabe: { id, emoji, title, text, money } oder null
  trigger(id) {
    const event = this.events[id];
    if (!event || !event.when()) return null;
    const outcome = event.run();
    G.event = { id, day: G.day };
    G.stats.events = (G.stats.events || 0) + 1;
    const info = EVENT_INFO[id];
    this.scene.showToast(`${info.emoji} ${info.title}: ${outcome.text}`);
    return { id, emoji: info.emoji, title: info.title, text: outcome.text, money: outcome.money || 0 };
  }

  // Einmal am Morgen: Vielleicht passiert etwas (nie zweimal dasselbe hintereinander)
  processDaily() {
    const last = G.event ? G.event.id : null;
    if (G.day < EVENT_FIRST_DAY || Math.random() >= this.chance) return null;
    const ids = this.possible().filter(id => id !== last);
    if (ids.length === 0) return null;
    return this.trigger(ids[randInt(0, ids.length - 1)]);
  }

  // Das Ereignis von heute (oder null)
  today() {
    return G.event && G.event.day === G.day ? G.event.id : null;
  }

  // Markttag: Verkauf von Hand bringt mehr
  priceMult() {
    return this.today() === 'markt' ? MARKET_PRICE_MULT : 1;
  }
}
