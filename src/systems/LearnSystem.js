/* ══════════════════════════════════════
   LearnSystem — Lern-Extras (alle abschaltbar)

   Rechnen:  Wer eine Aufgabe löst, bekommt an diesem Tag 10 % mehr beim
             Verkauf von Hand. Drei Versuche am Tag.
   Englisch: Tiere und Waren zeigen zusätzlich ihr englisches Wort.

   Zustand: G.learn = { math: 'off' | 'leicht' | 'mittel' | 'schwer', english: bool,
                        bonusDay: Tag mit gelöster Aufgabe, triesDay, tries }
   ══════════════════════════════════════ */

import { randInt } from '../utils/helpers.js';
import { ENGLISH_WORDS, MATH_BONUS, MATH_LEVELS, MATH_TRIES_PER_DAY } from '../config/learn.js';
import { G } from '../utils/SaveManager.js';

// Name mit englischem Wort dahinter, wenn Englisch eingeschaltet ist: „Kuh (cow)"
export function withEnglish(name, key) {
  const word = ENGLISH_WORDS[key];
  return G.learn && G.learn.english && word ? `${name} (${word})` : name;
}

export class LearnSystem {
  constructor(scene) {
    this.scene = scene;
  }

  mathOn() {
    return !!G.learn && G.learn.math !== 'off' && !!MATH_LEVELS[G.learn.math];
  }

  bonusActive() {
    return this.mathOn() && G.learn.bonusDay === G.day;
  }

  // Aufschlag beim Verkauf von Hand (1.1 = +10 %)
  priceMult() {
    return this.bonusActive() ? MATH_BONUS : 1;
  }

  triesLeft() {
    if (!this.mathOn()) return 0;
    const used = G.learn.triesDay === G.day ? G.learn.tries : 0;
    return Math.max(0, MATH_TRIES_PER_DAY - used);
  }

  canAsk() {
    return this.mathOn() && !this.bonusActive() && this.triesLeft() > 0;
  }

  // Eine Aufgabe: { text: '7 × 6', answer: 42, choices: [36, 42, 48, 49] }
  makeQuestion(level = G.learn.math) {
    let text, answer;
    if (level === 'mittel') {
      const a = randInt(2, 10), b = randInt(2, 10);
      text = `${a} × ${b}`; answer = a * b;
    } else if (level === 'schwer') {
      const kind = randInt(0, 2);
      if (kind === 0) { const a = randInt(120, 680), b = randInt(110, 300); text = `${a} + ${b}`; answer = a + b; }
      else if (kind === 1) { const a = randInt(400, 990), b = randInt(110, 380); text = `${a} − ${b}`; answer = a - b; }
      else { const b = randInt(3, 9), c = randInt(6, 12); text = `${b * c} : ${b}`; answer = c; }
    } else {
      if (randInt(0, 1) === 0) { const a = randInt(1, 12), b = randInt(1, 20 - a); text = `${a} + ${b}`; answer = a + b; }
      else { const a = randInt(5, 20), b = randInt(1, a); text = `${a} − ${b}`; answer = a - b; }
    }
    // Drei falsche Antworten in der Nähe der richtigen, alle verschieden und nicht negativ
    const choices = new Set([answer]);
    const spread = answer >= 100 ? [-100, -20, -10, 10, 20, 100] : [-10, -3, -2, -1, 1, 2, 3, 10];
    let guard = 0;
    while (choices.size < 4 && guard++ < 100) {
      const wrong = answer + spread[randInt(0, spread.length - 1)];
      if (wrong >= 0) choices.add(wrong);
    }
    for (let extra = 1; choices.size < 4; extra++) choices.add(answer + extra);
    return { text, answer, choices: [...choices].sort((x, y) => x - y) };
  }

  // Antwort prüfen. Rückgabe: true = richtig (Bonus gilt ab sofort für heute)
  answer(question, choice) {
    if (!this.canAsk()) return false;
    if (G.learn.triesDay !== G.day) { G.learn.triesDay = G.day; G.learn.tries = 0; }
    G.learn.tries++;
    if (choice !== question.answer) return false;
    G.learn.bonusDay = G.day;
    G.stats.mathSolved = (G.stats.mathSolved || 0) + 1;
    return true;
  }

  // Nächste Stufe für den Knopf in den Einstellungen: aus → leicht → mittel → schwer → aus
  cycleMath() {
    const levels = Object.keys(MATH_LEVELS);
    G.learn.math = levels[(levels.indexOf(G.learn.math) + 1) % levels.length];
    return G.learn.math;
  }
}
