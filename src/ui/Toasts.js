/* ══════════════════════════════════════
   Toasts — kurze Meldungen oben in der Mitte
   Höchstens vier gleichzeitig, die älteste weicht.
   ══════════════════════════════════════ */

import { UI } from './kit.js';

export class UIToasts {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.maxVisible = 4;
  }

  show(message) {
    const { w } = UI.size(this.scene);
    const y = 96 + this.items.length * 30;
    const toast = this.scene.add.text(w / 2, y, message, {
      font: UI.font(14, true),
      color: '#ffffff',
      backgroundColor: '#000000cc',
      padding: { x: 14, y: 6 },
    }).setOrigin(0.5, 0).setDepth(UI.depth.toast).setAlpha(0);

    this.items.push(toast);
    this.scene.tweens.add({ targets: toast, alpha: 1, y: y - 5, duration: 200 });
    this.scene.tweens.add({
      targets: toast, alpha: 0, y: y - 20, delay: 2500, duration: 400,
      onComplete: () => this.remove(toast),
    });

    if (this.items.length > this.maxVisible) this.remove(this.items[0]);
  }

  remove(toast) {
    this.items = this.items.filter(t => t !== toast);
    this.scene.tweens.killTweensOf(toast);
    toast.destroy();
  }

  clear() {
    for (const t of [...this.items]) this.remove(t);
  }
}
