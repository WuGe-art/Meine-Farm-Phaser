/* ══════════════════════════════════════
   Meine Farm — Phaser.js Version
   main.js — Game Configuration
   ══════════════════════════════════════ */

const config = {
  type: Phaser.AUTO,
  width: 960,
  height: 640,
  parent: 'game-container',
  backgroundColor: '#87CEEB',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [BootScene, FarmScene, UIScene, ShopScene]
};

const game = new Phaser.Game(config);
