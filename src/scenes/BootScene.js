/* ══════════════════════════════════════
   BootScene — Start

   Erzeugt die Bilder, die das Spiel braucht. Alle Tiere, Gebäude und
   Landschaften werden gezeichnet (siehe src/render/), es wird keine
   Bilddatei geladen.
   ══════════════════════════════════════ */

import { applyEmojiFallbacks } from '../utils/helpers.js';
import { loadAnimalTextures } from '../render/animalArt.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    const { width, height } = this.cameras.main;
    this.add.text(width / 2, height / 2, '🌾 Farm wird geladen...', {
      font: '28px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    applyEmojiFallbacks();
    Promise.all([loadAnimalTextures(this), this.loadGameFont()]).then(() => this.scene.start('MenuScene'));
  }

  // Die Schrift muss da sein, bevor der erste Text gezeichnet wird — sonst
  // bleibt er in der Ersatzschrift stehen. Klappt das Laden nicht (oder
  // dauert es länger als 3 Sekunden), geht es mit Arial weiter.
  loadGameFont() {
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return Promise.resolve();
    const load = Promise.all([document.fonts.load('16px Nunito'), document.fonts.load('bold 16px Nunito')]);
    const timeout = new Promise(resolve => setTimeout(resolve, 3000));
    return Promise.race([load, timeout]).catch(() => {});
  }
}
