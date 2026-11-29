/* ══════════════════════════════════════
   Meine Farm — Phaser.js Version
   main.js — Game Configuration

   Schärfe: Die Zeichenfläche ist genau so groß wie ihr Platz auf dem
   Bildschirm in echten Pixeln (Fenstergröße × Pixeldichte des Geräts).
   So muss der Browser das Bild weder vergrößern noch verkleinern — beides
   macht es unscharf.

   Ganzer Bildschirm: Die Fläche hat die Form des Fensters. Auf einem iPad
   (4:3) oder hochkant bleibt also kein Rand. Nur breiter als 16:9 wird sie
   nicht — sonst würde die Bedienung zu flach.
   ══════════════════════════════════════ */

import * as parts from './all.js';
import { clamp } from './utils/helpers.js';
import { UI } from './ui/kit.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { FarmScene } from './scenes/FarmScene.js';
import { UIScene } from './scenes/UIScene.js';
import { ShopScene } from './scenes/ShopScene.js';

const BASE_HEIGHT = 1080;
const MAX_ASPECT = 16 / 9;     // breiter wird die Fläche nicht (dann bleiben links und rechts Ränder)
const MIN_GAME_WIDTH = 960;
const MAX_GAME_WIDTH = 3200;   // Obergrenze, damit sehr große Bildschirme das Gerät nicht überfordern

function nativeGameSize() {
  const cssW = window.innerWidth, cssH = window.innerHeight;
  // Fenster (noch) nicht sichtbar: mit der Grundgröße anfangen
  if (!(cssW > 50 && cssH > 50)) return { width: UI.BASE_WIDTH, height: BASE_HEIGHT };
  const boxW = Math.min(cssW, cssH * MAX_ASPECT);
  let width = clamp(Math.round(boxW * (window.devicePixelRatio || 1)), MIN_GAME_WIDTH, MAX_GAME_WIDTH);
  width += width % 2;
  let height = Math.round(width * cssH / boxW);
  height += height % 2;
  return { width, height };
}

const startSize = nativeGameSize();

const config = {
  type: Phaser.AUTO,
  width: startSize.width,
  height: startSize.height,
  parent: 'game-container',
  backgroundColor: '#87CEEB',
  pixelArt: false,
  antialias: true,
  roundPixels: true,
  // Verkleinerte Bilder (Tiere, Gebäude) in Zwischenstufen berechnen:
  // ohne das werden ihre Kanten beim Verkleinern treppig
  render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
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

// Zum Nachsehen in der Konsole des Browsers: MeineFarm.game, MeineFarm.G, MeineFarm.SaveManager …
window.MeineFarm = { game, ...parts };

// Fenster vergrößert, verkleinert, gedreht oder auf einen anderen Bildschirm
// geschoben: Zeichenfläche wieder an die echten Pixel anpassen
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const size = nativeGameSize();
    const current = game.scale.gameSize;
    const changed = (a, b) => Math.abs(a - b) / b > 0.04;
    if (changed(size.width, current.width) || changed(size.height, current.height)) game.scale.setGameSize(size.width, size.height);
  }, 250);
});
