/* ══════════════════════════════════════
   Meine Farm — Phaser.js Version
   main.js — Game Configuration
   ══════════════════════════════════════ */

const config = {
  type: Phaser.AUTO,
  width: 1920,
  height: 1080,
  parent: 'game-container',
  backgroundColor: '#87CEEB',
  pixelArt: false,
  antialias: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 3,
  },
  scene: [BootScene, MenuScene, FarmScene, UIScene, ShopScene]
};

const game = new Phaser.Game(config);
