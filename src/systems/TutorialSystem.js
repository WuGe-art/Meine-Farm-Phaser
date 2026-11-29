/* ══════════════════════════════════════
   TutorialSystem — Start-Hilfe für eine neue Farm

   Fünf Schritte (Daten: src/config/learn.js). Ein Schritt gilt als
   geschafft, sobald sein Ziel im Spielstand erreicht ist — egal auf
   welchem Weg. Farmen, die es schon gab, bekommen die Hilfe nicht.

   Zustand: G.tutorial = { step, done }
   ══════════════════════════════════════ */

import { TUTORIAL_REWARD, TUTORIAL_STEPS, defaultTutorial } from '../config/learn.js';
import { G } from '../utils/SaveManager.js';

export class TutorialSystem {
  constructor(scene) {
    this.scene = scene;
  }

  active() {
    return !!G.tutorial && !G.tutorial.done;
  }

  // Der aktuelle Schritt: { id, target, text, number, total } oder null
  current() {
    if (!this.active()) return null;
    const step = TUTORIAL_STEPS[G.tutorial.step];
    return step ? { id: step.id, target: step.target, text: step.text, number: G.tutorial.step + 1, total: TUTORIAL_STEPS.length } : null;
  }

  // Geschaffte Schritte abhaken. Rückgabe: true, wenn sich etwas geändert hat.
  // Nach dem letzten Schritt gibt es eine kleine Belohnung.
  update() {
    if (!this.active()) return false;
    let changed = false;
    while (G.tutorial.step < TUTORIAL_STEPS.length && TUTORIAL_STEPS[G.tutorial.step].done(G)) {
      G.tutorial.step++;
      changed = true;
    }
    if (G.tutorial.step >= TUTORIAL_STEPS.length) {
      G.tutorial.done = true;
      this.scene.progressionSystem.earn(TUTORIAL_REWARD, { xpShare: 0 });
      this.scene.showToast(`🎓 Geschafft! Du kennst jetzt alles Wichtige. Geschenk: +${TUTORIAL_REWARD}€`);
    }
    return changed;
  }

  skip() {
    if (!this.active()) return false;
    G.tutorial = defaultTutorial(true);
    return true;
  }
}
