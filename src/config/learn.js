/* ══════════════════════════════════════
   Start-Hilfe und Lern-Extras: Daten

   Regeln dazu: src/systems/TutorialSystem.js, LearnSystem.js
   ══════════════════════════════════════ */


/* ─── Start-Hilfe: fünf Schritte für eine neue Farm ─── */
// target: worauf der Pfeil zeigt (Knopf der unteren Leiste, „Nächster Tag" oder die Ziele)
// done(farm): ist der Schritt geschafft? farm ist der Spielstand (G).
export const TUTORIAL_STEPS = [
  { id: 'huhn',    target: 'buy',     text: 'Dein Hühnerstall ist noch leer. Tippe unten auf „Neues Tier" und kaufe eine Henne (♀).',
    done: farm => farm.animals.some(a => a.type === 'huhn' && a.gender === 'f') },
  { id: 'ziel',    target: 'goals',   text: 'Geschafft! Links oben wartet eine Belohnung. Tippe auf das grüne Ziel.',
    done: farm => !!farm.goals && farm.goals.done.length > 0 },
  { id: 'runde',   target: 'round',   text: 'Deine Henne hat Hunger. Tippe unten auf „Morgen-Runde".',
    done: farm => farm.animals.length > 0 && farm.animals.every(a => a.hunger >= 95) },
  { id: 'tag',     target: 'nextday', text: 'Jetzt ist Schlafenszeit. Tippe oben auf „Nächster Tag".',
    done: farm => farm.day >= 2 },
  { id: 'verkauf', target: 'sell',    text: 'Über Nacht gab es Eier! Tippe unten auf „Verkauf" und verkaufe sie.',
    done: farm => (farm.stats.soldByHand || 0) > 0 },
];
export const TUTORIAL_REWARD = 100;

// done = true: Farm braucht keine Start-Hilfe (alle Farmen, die es schon gab)
export function defaultTutorial(done) {
  return { step: done ? TUTORIAL_STEPS.length : 0, done: !!done };
}

/* ─── Rechnen ─── */
// Wer eine Aufgabe löst, bekommt an diesem Tag mehr Geld beim Verkauf von Hand.
export const MATH_LEVELS = {
  off:    { name: 'aus' },
  leicht: { name: 'leicht (Plus und Minus bis 20)' },
  mittel: { name: 'mittel (Einmaleins)' },
  schwer: { name: 'schwer (große Zahlen)' },
};
export const MATH_BONUS = 1.1;          // +10 % beim Verkauf von Hand
export const MATH_TRIES_PER_DAY = 3;

// bonusDay: Tag mit gelöster Aufgabe · triesDay/tries: Versuche an einem Tag
export function defaultLearn() {
  return { math: 'leicht', english: false, bonusDay: 0, triesDay: 0, tries: 0 };
}

/* ─── Englisch ─── */
export const ENGLISH_WORDS = {
  huhn: 'chicken', hund: 'dog', kaninchen: 'rabbit', schwein: 'pig', kuh: 'cow', esel: 'donkey',
  schaf: 'sheep', pferd: 'horse', ziege: 'goat', lama: 'llama', katze: 'cat', alpaka: 'alpaca', pinguin: 'penguin',
  ei: 'eggs', milch: 'milk', wolle: 'wool', ziegenmilch: 'goat milk', lamawolle: 'llama wool',
  alpakawolle: 'alpaca wool', kaese: 'cheese', kuchen: 'cake', pullover: 'sweater', trueffel: 'truffle',
  heu: 'hay', getreide: 'grain', schrot: 'feed',
};

/* ─── Steckbriefe: drei Sätze je Tierart ─── */
export const ANIMAL_FACTS = {
  huhn: [
    'Hühner stammen von einem wilden Huhn aus Asien ab.',
    'Eine Henne kann fast jeden Tag ein Ei legen.',
    'Hühner baden gern im Sand. Das hält ihre Federn sauber.',
  ],
  hund: [
    'Hunde stammen vom Wolf ab.',
    'Hunde riechen viel besser als Menschen.',
    'Hunde schwitzen kaum. Sie kühlen sich durch Hecheln.',
  ],
  kaninchen: [
    'Kaninchen sind keine Nagetiere. Sie gehören zu den Hasentieren.',
    'Ihre Zähne wachsen das ganze Leben lang.',
    'Wenn sich Kaninchen freuen, machen sie Luftsprünge.',
  ],
  schwein: [
    'Schweine sind klug und lernen schnell.',
    'Sie wälzen sich im Schlamm, um sich abzukühlen.',
    'Mit ihrer Nase finden sie Futter tief in der Erde.',
  ],
  kuh: [
    'Der Magen einer Kuh hat vier Teile.',
    'Kühe kauen ihr Futter zweimal. Das heißt Wiederkäuen.',
    'Eine Kuh gibt erst Milch, wenn sie ein Kalb bekommen hat.',
  ],
  esel: [
    'Esel können schwere Lasten tragen.',
    'Mit ihren langen Ohren hören sie sehr gut.',
    'Esel sind vorsichtig: Bei Gefahr bleiben sie stehen und überlegen.',
  ],
  schaf: [
    'Schafe werden meist einmal im Jahr geschoren.',
    'Aus ihrer Wolle macht man Pullover und Socken.',
    'Schafe erkennen die Gesichter anderer Schafe wieder.',
  ],
  pferd: [
    'Pferde können im Stehen dösen.',
    'Ein junges Pferd heißt Fohlen.',
    'Wie groß ein Pferd ist, misst man am Rücken und nicht am Kopf.',
  ],
  ziege: [
    'Ziegen klettern sehr gut, sogar auf Felsen.',
    'Ihre Pupillen sind waagerechte Rechtecke.',
    'Ziegen sind neugierig und knabbern vieles an.',
  ],
  lama: [
    'Lamas kommen aus den Anden in Südamerika.',
    'Dort tragen sie Lasten durch die Berge.',
    'Wenn sich Lamas ärgern, spucken sie.',
  ],
  katze: [
    'Katzen sehen in der Dämmerung viel besser als Menschen.',
    'Mit ihren Schnurrhaaren ertasten sie ihre Umgebung.',
    'Katzen schlafen einen großen Teil des Tages.',
  ],
  alpaka: [
    'Alpakas sind mit Lamas verwandt, aber kleiner.',
    'Ihre Wolle ist besonders weich und warm.',
    'Alpakas summen leise, wenn sie miteinander reden.',
  ],
  pinguin: [
    'Pinguine sind Vögel, können aber nicht fliegen.',
    'Unter Wasser sind sie schnelle Schwimmer.',
    'Kaiserpinguine leben in der Antarktis.',
  ],
};

/* ─── Statistik ─── */
export const HISTORY_LENGTH = 60;        // so viele Tage merkt sich der Geldverlauf

export function defaultRecords() {
  return { bestIncome: 0, bestIncomeDay: 0, maxAnimals: 0, maxMoney: 0 };
}
