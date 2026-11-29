/* ══════════════════════════════════════
   Start-Hilfe — Sprechblase unten links

   Hofhund Bello erklärt in fünf kurzen Schritten, wie die Farm
   funktioniert. Ein hüpfender Pfeil zeigt auf den Knopf, um den es geht.
   Regeln: src/systems/TutorialSystem.js
   ══════════════════════════════════════ */

import { animalTextureKey } from '../render/animalArt.js';
import { UI, uiOnClick, uiShadow } from './kit.js';

export class TutorialBubble {
  constructor(ui, farm) {
    this.ui = ui;
    this.farm = farm;
    this.items = [];
    this.signature = null;
  }

  // Bei jeder Änderung des Spielstands aufrufen
  refresh() {
    const sys = this.farm.tutorialSystem;
    sys.update();
    const step = sys.current();
    const signature = step ? step.id : 'none';
    if (signature === this.signature) return;
    this.signature = signature;
    this.clear();
    if (!step) return;

    const ui = this.ui;
    const width = 440, height = 86;
    const left = 12, top = ui.H - 60 - height;

    this.add(uiShadow(ui, left, top, width, height, UI.radius.card));
    const bg = this.add(ui.add.rectangle(left + width / 2, top + height / 2, width, height, 0xffffff, 0.97).setStrokeStyle(3, UI.color.orange).setRounded(UI.radius.card));
    bg.setInteractive();
    this.add(ui.add.image(left + 8, top + 10, animalTextureKey('hund', 'm', 'braun')).setOrigin(0, 0).setDisplaySize(62, 62));
    this.add(ui.add.text(left + 78, top + 8, `Bello hilft dir · Schritt ${step.number} von ${step.total}`, { font: 'bold 11px Arial', color: UI.css.orange }));
    this.add(ui.add.text(left + 78, top + 26, step.text, { font: 'bold 14px Arial', color: UI.css.text, wordWrap: { width: width - 92 } }));
    const skip = this.add(ui.add.text(left + width - 8, top + height - 6, 'Ich kann das schon', {
      font: '11px Arial', color: UI.css.muted,
    }).setOrigin(1, 1));
    uiOnClick(skip, () => {
      sys.skip();
      this.farm.showToast('👍 Viel Spaß auf deiner Farm!');
      this.refresh();
    });

    // Pfeil auf den Knopf, um den es geht
    const spot = ui.tutorialSpot(step.target);
    if (spot && spot.right) {
      const arrow = this.add(ui.add.text(spot.x, spot.y, '👈', { font: '30px Arial' }).setOrigin(0, 0.5));
      ui.tweens.add({ targets: arrow, x: spot.x + 10, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } else if (spot) {
      const arrow = this.add(ui.add.text(spot.x, spot.y, spot.below ? '👆' : '👇', { font: '30px Arial' }).setOrigin(0.5, spot.below ? 0 : 1));
      ui.tweens.add({ targets: arrow, y: spot.y + (spot.below ? 10 : -10), duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  add(obj) {
    obj.setDepth(UI.depth.side - 10);
    this.items.push(obj);
    return obj;
  }

  clear() {
    for (const it of this.items) {
      this.ui.tweens.killTweensOf(it);
      it.destroy();
    }
    this.items = [];
  }
}
