/* ══════════════════════════════════════
   Meine Farm — Phaser.js Version
   main.js — Game Configuration
   ══════════════════════════════════════ */

const config = {
  type: Phaser.AUTO,
  width: 1280,
  height: 800,
  parent: 'game-container',
  backgroundColor: '#87CEEB',
  pixelArt: false,
  antialias: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    min: { width: 640, height: 400 },
    max: { width: 1920, height: 1200 }
  },
  input: {
    activePointers: 3,
    touch: { target: null },
  },
  scene: [BootScene, MenuScene, FarmScene, UIScene, ShopScene]
};

const game = new Phaser.Game(config);
