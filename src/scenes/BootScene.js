/* ══════════════════════════════════════
   BootScene — Start

   Erzeugt die Bilder, die das Spiel braucht. Alle Tiere, Gebäude und
   Landschaften werden gezeichnet (siehe src/render/), es wird keine
   Bilddatei geladen.
   ══════════════════════════════════════ */

class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    const { width, height } = this.cameras.main;
    this.add.text(width / 2, height / 2, '🌾 Farm wird geladen...', {
      font: '28px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    applyEmojiFallbacks();
    loadAnimalTextures(this).then(() => this.scene.start('MenuScene'));
  }
}
