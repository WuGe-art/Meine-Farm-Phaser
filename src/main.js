/* ══════════════════════════════════════
   Meine Farm — Phaser.js Version
   main.js — Game Configuration

   Schärfe: Die Zeichenfläche ist genau so groß wie ihr Platz auf dem
   Bildschirm in echten Pixeln (Fenstergröße × Pixeldichte des Geräts).
   So muss der Browser das Bild weder vergrößern noch verkleinern — beides
   macht es unscharf. Das Seitenverhältnis bleibt 16:9.
   ══════════════════════════════════════ */

const BASE_HEIGHT = 1080;
const MIN_GAME_WIDTH = 960;
const MAX_GAME_WIDTH = 3200;   // Obergrenze, damit sehr große Bildschirme das Gerät nicht überfordern

function nativeGameSize() {
  const cssW = window.innerWidth, cssH = window.innerHeight;
  // Fenster (noch) nicht sichtbar: mit der Grundgröße anfangen
  if (!(cssW > 50 && cssH > 50)) return { width: UI.BASE_WIDTH, height: BASE_HEIGHT };
  const boxW = Math.min(cssW, cssH * UI.BASE_WIDTH / BASE_HEIGHT);   // 16:9-Fläche im Fenster
  let width = clamp(Math.round(boxW * (window.devicePixelRatio || 1)), MIN_GAME_WIDTH, MAX_GAME_WIDTH);
  width += width % 2;
  return { width, height: Math.round(width * BASE_HEIGHT / UI.BASE_WIDTH) };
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

// Fenster vergrößert, verkleinert, gedreht oder auf einen anderen Bildschirm
// geschoben: Zeichenfläche wieder an die echten Pixel anpassen
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const size = nativeGameSize();
    const current = game.scale.gameSize.width;
    if (Math.abs(size.width - current) / current > 0.04) game.scale.setGameSize(size.width, size.height);
  }, 250);
});
