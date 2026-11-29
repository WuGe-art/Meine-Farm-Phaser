/* ══════════════════════════════════════
   Effekte — Animationen und kleine Schmuck-Elemente

   „scene" ist bei Welt-Effekten die FarmScene. Effekte, die über der
   ganzen Anzeige liegen (Geld-Zahlen, Konfetti, Tageswechsel), laufen in
   der UIScene, damit sie nicht mit der Farm zoomen.
   ══════════════════════════════════════ */

import { clamp, formatNumber, randInt } from '../utils/helpers.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { G } from '../utils/SaveManager.js';
import { Sound } from '../audio/Sound.js';
import { bakeTexture } from './landArt.js';
import { UI } from '../ui/kit.js';

// Die Bedien-Szene zu einer Farm-Szene (oder null, solange sie nicht läuft)
export function getUiScene(scene) {
  if (!scene || !scene.scene) return null;
  if (scene.scene.key === 'UIScene') return scene.ready ? scene : null;
  const ui = scene.scene.get('UIScene');
  return ui && ui.ready ? ui : null;
}

// Ton spielen (siehe src/audio/Sound.js)
export function playSound(name) {
  if (typeof Sound !== 'undefined') Sound.play(name);
}

// Welcher Ton zu einer Meldung passt, erkennt man am ersten Zeichen
export const TOAST_SOUNDS = [
  ['💸', 'error'], ['⚠️', 'error'], ['❌', 'error'], ['🔒', 'error'],
  ['🍼', 'born'], ['🌿', 'feed'], ['💕', 'love'], ['💾', 'save'],
  ['🏗️', 'build'], ['🛒', 'spend'], ['🗺️', 'spend'], ['🎯', 'born'], ['✨', 'born'],
  ['❤️', 'love'], ['💖', 'born'],
];
export function playToastSound(message) {
  const hit = TOAST_SOUNDS.find(([prefix]) => message.startsWith(prefix));
  if (hit) playSound(hit[1]);
}

/* ─── Welt ─── */

export function animateAnimal(scene, sprite, baseX, baseY) {
  const pattern = randInt(0, 2);
  if (pattern === 0) {
    scene.tweens.add({
      targets: sprite, y: baseY - 3,
      duration: 800 + randInt(0, 400), yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut', delay: randInt(0, 1000),
    });
  } else if (pattern === 1) {
    scene.tweens.add({
      targets: sprite, x: baseX + randInt(-8, 8),
      duration: 1500 + randInt(0, 500), yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut', delay: randInt(0, 1500),
    });
  } else {
    scene.tweens.add({
      targets: sprite, x: baseX + randInt(-5, 5), y: baseY - randInt(2, 5),
      duration: 2000 + randInt(0, 800), yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut', delay: randInt(0, 2000),
    });
  }
}

// Aufploppen beim Bauen. Die Bilder sind in doppelter Auflösung gespeichert
// und deshalb verkleinert: Die Animation endet bei genau dieser Größe.
export function animateBuildingPlace(scene, sprite) {
  const sx = sprite.scaleX, sy = sprite.scaleY;
  sprite.setScale(0);
  scene.tweens.add({
    targets: sprite, scaleX: sx * 1.15, scaleY: sy * 1.15,
    duration: 200, ease: 'Back.easeOut',
    onComplete: () => {
      scene.tweens.add({ targets: sprite, scaleX: sx, scaleY: sy, duration: 100 });
    }
  });
}

export function animateConstruction(scene, sprite) {
  scene.tweens.add({
    targets: sprite, alpha: 0.6,
    duration: 800, yoyo: true, repeat: -1,
    ease: 'Sine.easeInOut',
  });
}

export function addChimneySmoke(scene, buildingSprite, at = { x: 15, y: -25 }) {
  // Der Timer endet mit dem Gebäude-Bild, sonst sammeln sich Timer an
  const timer = scene.time.addEvent({
    delay: 2000, loop: true,
    callback: () => {
      if (!buildingSprite || !buildingSprite.active) return;
      const smoke = scene.add.circle(
        buildingSprite.x + at.x, buildingSprite.y + at.y,
        3, 0xffffff, 0.5
      ).setDepth((buildingSprite.depth || 5) + 1);
      scene.tweens.add({
        targets: smoke, y: smoke.y - 20,
        scaleX: 2.5, scaleY: 2.5, alpha: 0,
        duration: 2500, onComplete: () => smoke.destroy()
      });
    }
  });
  buildingSprite.once('destroy', () => timer.remove());
}

// Bäume am Rand und Frühlingsblumen, passend zur Jahreszeit
export function addSeasonalDecoration(scene) {
  for (const d of scene._seasonDecor || []) {
    scene.tweens.killTweensOf(d);
    d.destroy();
  }
  scene._seasonDecor = [];
  const season = scene.weatherSystem.getSeason();
  const gridW = scene.GRID_COLS * scene.TILE_WIDTH;
  const gridH = scene.GRID_ROWS * scene.TILE_HEIGHT;
  const treeEmoji = { fruehling: '🌸', sommer: '🌳', herbst: '🍂', winter: '🌲' }[season] || '🌳';

  for (let i = 0; i < 8; i++) {
    const side = i % 4;
    let x, y;
    if (side === 0) { x = 20; y = 80 + i * 100; }
    else if (side === 1) { x = gridW + 80; y = 60 + i * 90; }
    else if (side === 2) { x = 100 + i * 120; y = 20; }
    else { x = 80 + i * 130; y = gridH + 80; }
    const tree = scene.add.text(x, y, treeEmoji, {
      font: `${randInt(24, 36)}px Arial`
    }).setOrigin(0.5).setDepth(1);
    scene.tweens.add({
      targets: tree, angle: randInt(-3, 3),
      duration: 2000 + randInt(0, 1000), yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene._seasonDecor.push(tree);
  }

  if (season === 'fruehling') {
    const flowers = ['🌷', '🌻', '🌺', '💐'];
    for (let r = 0; r < scene.GRID_ROWS; r++) {
      for (let c = 0; c < scene.GRID_COLS; c++) {
        if (scene.grid[r][c].type === 'empty' && Math.random() < 0.3) {
          const fx = 50 + c * scene.TILE_WIDTH + randInt(20, scene.TILE_WIDTH - 20);
          const fy = 50 + r * scene.TILE_HEIGHT + randInt(20, scene.TILE_HEIGHT - 20);
          const flower = scene.add.text(fx, fy, flowers[randInt(0, flowers.length - 1)], {
            font: '14px Arial'
          }).setOrigin(0.5).setAlpha(0.6).setDepth(2);
          scene._seasonDecor.push(flower);
        }
      }
    }
  }
}

// Herzchen über glücklichen und trächtigen Tieren (actors: Tier-ID → AnimalActor)
export function spawnAnimalHearts(scene, actors) {
  const byId = new Map(G.animals.map(a => [a.id, a]));
  for (const actor of Object.values(actors)) {
    const animal = byId.get(actor.id);
    if (!animal) continue;
    const top = actor.y - actor.size * 0.8;
    if (animal.happy > 80 && Math.random() < 0.015) {
      const heart = scene.add.text(actor.x + randInt(-8, 8), top, '❤️', { font: '10px Arial' }).setDepth(200);
      scene.tweens.add({
        targets: heart, y: heart.y - 25, alpha: 0, scale: 0.5,
        duration: 1500, onComplete: () => heart.destroy()
      });
    }
    if (animal.pregnant && Math.random() < 0.02) {
      const heart = scene.add.text(actor.x, top - 4, '💕', { font: '12px Arial' }).setDepth(200);
      scene.tweens.add({
        targets: heart, y: heart.y - 20, alpha: 0,
        duration: 1200, onComplete: () => heart.destroy()
      });
    }
  }
}

// Herzen über Tieren, die gerade gestreichelt wurden
export function petHearts(farm, animalIds) {
  const actors = (farm.gridRenderer && farm.gridRenderer.actors) || {};
  for (const id of animalIds) {
    const actor = actors[id];
    if (!actor) continue;
    for (let i = 0; i < 3; i++) {
      const heart = farm.add.text(actor.x + randInt(-10, 10), actor.y - actor.size * 0.8, '❤️', { font: '14px Arial' })
        .setOrigin(0.5).setDepth(200);
      farm.tweens.add({
        targets: heart, y: heart.y - 30 - i * 8, alpha: 0,
        duration: 900 + i * 200, delay: i * 120, onComplete: () => heart.destroy(),
      });
    }
  }
}

/* ─── Über der ganzen Anzeige (UIScene) ─── */

// Tageswechsel: Abendrot, Nacht mit Mond, Sternen und Licht in den Fenstern,
// dann Morgensonne. callback läuft, wenn der neue Tag beginnt.
export function playDayTransition(scene, callback) {
  const ui = getUiScene(scene);
  if (!ui) { if (callback) callback(); return; }
  playSound('night');
  const { w, h } = UI.size(ui);
  const depth = UI.depth.transition;
  const parts = [];
  const keep = obj => { parts.push(obj); return obj; };

  // Abendrot, darüber die Nacht (fängt Klicks ab, solange der Wechsel läuft)
  // (Die Flächen sind deckend angelegt und über ihre Sichtbarkeit ein- und ausgeblendet.)
  const dusk = keep(ui.add.rectangle(w / 2, h / 2, w, h, 0xff7b39).setAlpha(0).setDepth(depth).setInteractive());
  const night = keep(ui.add.rectangle(w / 2, h / 2, w, h, 0x0b1033).setAlpha(0).setDepth(depth + 1));
  const dawn = keep(ui.add.rectangle(w / 2, h / 2, w, h, 0xffd98a).setAlpha(0).setDepth(depth + 4));

  // Sterne und Mond
  const sky = keep(ui.add.graphics().setDepth(depth + 2).setAlpha(0));
  for (let i = 0; i < 46; i++) {
    sky.fillStyle(0xffffff, 0.5 + Math.random() * 0.5);
    sky.fillCircle(Math.random() * w, Math.random() * h * 0.6, 0.8 + Math.random() * 1.6);
  }
  sky.fillStyle(0xfff6c9); sky.fillCircle(w - 110, 110, 30);
  sky.fillStyle(0x0b1033); sky.fillCircle(w - 98, 102, 26);          // Sichel

  // Licht in den Fenstern: ein warmer Punkt über jedem fertigen Gebäude
  const lights = keep(ui.add.graphics().setDepth(depth + 2).setAlpha(0));
  if (scene.grid && scene.gridRenderer && scene.cameras) {
    const cam = scene.cameras.main;
    const k = cam.zoom / (ui.uiScale || 1);
    scene.grid.forEach((row, r) => row.forEach((cell, c) => {
      const config = cell.building && BUILDING_CONFIG[cell.building.key];
      if (!config || cell.building.constructing || config.isDecor || config.isRiding) return;
      const rect = scene.gridRenderer.tileRect(r, c);
      const x = (rect.cx - cam.worldView.x) * k, y = (rect.cy - cam.worldView.y) * k;
      if (x < 0 || x > w || y < 60 || y > h - 55) return;
      lights.fillStyle(0xffe082, 0.28); lights.fillCircle(x, y, 16 * k);
      lights.fillStyle(0xfff3b0, 0.95); lights.fillRoundedRect(x - 5 * k, y - 4 * k, 10 * k, 8 * k, 2);
    }));
  }

  const style = { font: 'bold 26px Arial', color: '#FFE082', stroke: '#0b1033', strokeThickness: 4 };
  const nightText = keep(ui.add.text(w / 2, h / 2, '🌙 Gute Nacht', style).setOrigin(0.5).setDepth(depth + 3).setAlpha(0));
  const dayText = keep(ui.add.text(w / 2, h / 2, `☀️ Tag ${G.day + 1}`, { ...style, color: '#ffffff', stroke: '#b26a00' })
    .setOrigin(0.5).setDepth(depth + 5).setAlpha(0));

  const t = ui.tweens;
  t.add({ targets: dusk, alpha: 0.5, duration: 450 });                                  // Abendrot
  t.add({ targets: night, alpha: 0.86, duration: 500, delay: 350 });                    // es wird Nacht
  t.add({ targets: [sky, lights, nightText], alpha: 1, duration: 350, delay: 650 });
  t.add({ targets: [sky, lights, nightText], alpha: 0, duration: 300, delay: 1350 });
  t.add({ targets: dawn, alpha: 0.55, duration: 350, delay: 1400 });                    // Morgensonne
  t.add({ targets: [night, dusk], alpha: 0, duration: 400, delay: 1450 });
  t.add({ targets: dayText, alpha: 1, duration: 250, delay: 1500 });
  t.add({ targets: dawn, alpha: 0, duration: 400, delay: 1900 });
  t.add({
    targets: dayText, alpha: 0, duration: 250, delay: 2100,
    onComplete: () => {
      parts.forEach(obj => obj.destroy());
      playSound('morning');
      if (callback) callback();
    }
  });
}

// Schwebende „+12€" / „-80€" unter der Kopfzeile
export function showMoneyFloat(scene, amount) {
  const ui = getUiScene(scene);
  if (!ui) return;
  playSound(amount > 0 ? 'coin' : 'spend');
  const { w } = UI.size(ui);
  const isPositive = amount > 0;
  const text = ui.add.text(w / 2, 120, `${isPositive ? '+' : ''}${formatNumber(amount)}€`, {
    font: 'bold 18px Arial',
    color: isPositive ? '#24a56a' : '#E74C3C',
    stroke: '#000000', strokeThickness: 2,
  }).setOrigin(0.5).setDepth(UI.depth.toast + 50);
  ui.tweens.add({
    targets: text, y: text.y - 30, alpha: 0,
    duration: 1200, ease: 'Quad.easeOut',
    onComplete: () => text.destroy()
  });
  if (isPositive) flyCoins(ui, amount);
}

// Münzen fliegen von der Mitte zur Geldanzeige, die kurz aufleuchtet
export function flyCoins(ui, amount) {
  if (!ui.moneyText) return;
  const { w } = UI.size(ui);
  const key = bakeTexture(ui, 'fx_coin', 16, 16, g => {
    g.fillStyle(0xb8860b); g.fillCircle(8, 8, 8);
    g.fillStyle(0xffd54f); g.fillCircle(8, 8, 6.4);
    g.fillStyle(0xfff3b0); g.fillCircle(6, 6, 2.4);
  });
  const count = clamp(Math.round(Math.log10(Math.max(10, amount)) * 2), 3, 9);
  const target = { x: ui.moneyText.x + 14, y: ui.moneyText.y + 12 };
  for (let i = 0; i < count; i++) {
    const coin = ui.add.image(w / 2 + randInt(-40, 40), 150 + randInt(-12, 12), key)
      .setDisplaySize(14, 14).setDepth(UI.depth.toast + 40);
    ui.tweens.add({
      targets: coin, x: target.x, y: target.y, duration: 520 + i * 60, delay: i * 45, ease: 'Cubic.easeIn',
      onComplete: () => coin.destroy(),
    });
  }
  ui.tweens.killTweensOf(ui.moneyText);
  ui.moneyText.setScale(1);
  ui.tweens.add({ targets: ui.moneyText, scaleX: 1.18, scaleY: 1.18, duration: 160, delay: 520, yoyo: true });
}

// Großes Banner beim Level-Aufstieg: Sterne fliegen auseinander
export function showLevelBanner(scene, level, title) {
  const ui = getUiScene(scene);
  if (!ui) return;
  const { w, h } = UI.size(ui);
  const depth = UI.depth.confetti;
  const cx = w / 2, cy = h * 0.38;
  const band = ui.add.rectangle(cx, cy, w, 96, 0x24a56a, 0.92).setDepth(depth).setScale(1, 0);
  const head = ui.add.text(cx, cy - 16, `⭐ Level ${level} ⭐`, { font: 'bold 34px Arial', color: '#FFE082', stroke: '#14603d', strokeThickness: 4 })
    .setOrigin(0.5).setDepth(depth + 1).setAlpha(0);
  const sub = ui.add.text(cx, cy + 24, title, { font: 'bold 18px Arial', color: '#ffffff' })
    .setOrigin(0.5).setDepth(depth + 1).setAlpha(0);
  ui.tweens.add({ targets: band, scaleY: 1, duration: 220, ease: 'Back.easeOut' });
  ui.tweens.add({ targets: [head, sub], alpha: 1, duration: 220, delay: 120 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const star = ui.add.text(cx, cy, '⭐', { font: '18px Arial' }).setOrigin(0.5).setDepth(depth + 1);
    ui.tweens.add({
      targets: star, x: cx + Math.cos(a) * (180 + randInt(0, 120)), y: cy + Math.sin(a) * (90 + randInt(0, 60)),
      alpha: 0, angle: randInt(-180, 180), duration: 1100, delay: 150, ease: 'Cubic.easeOut', onComplete: () => star.destroy(),
    });
  }
  ui.tweens.add({
    targets: [band, head, sub], alpha: 0, duration: 400, delay: 2300,
    onComplete: () => { band.destroy(); head.destroy(); sub.destroy(); },
  });
}

// Funkeln über einem neugeborenen Tier (mehrmals, damit man es nach dem
// Tagesbericht noch sieht)
export function birthSparkle(farm, animalIds) {
  const actors = (farm.gridRenderer && farm.gridRenderer.actors) || {};
  for (const id of animalIds) {
    const actor = actors[id];
    if (!actor) continue;
    for (let round = 0; round < 5; round++) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const star = farm.add.text(actor.x, actor.y - actor.size * 0.5, '✨', { font: '12px Arial' }).setOrigin(0.5).setDepth(200).setAlpha(0);
        farm.tweens.add({
          targets: star, x: actor.x + Math.cos(a) * 22, y: actor.y - actor.size * 0.5 + Math.sin(a) * 18,
          alpha: { from: 1, to: 0 }, duration: 900, delay: round * 1300, onComplete: () => star.destroy(),
        });
      }
    }
  }
}

// Konfetti beim Level-Aufstieg
export function spawnConfetti(scene) {
  const ui = getUiScene(scene);
  if (!ui) return;
  playSound('levelup');
  const { w, h } = UI.size(ui);
  const colors = [0xFF6B35, 0xFFD700, 0x24a56a, 0x9B59B6, 0x4C97FF, 0xE74C3C];
  for (let i = 0; i < 40; i++) {
    const x = randInt(0, w);
    const size = randInt(4, 10);
    const piece = ui.add.rectangle(x, -10, size, size, colors[randInt(0, colors.length - 1)]).setRounded(0)
      .setDepth(UI.depth.confetti);
    ui.tweens.add({
      targets: piece,
      y: h + 20,
      x: x + randInt(-80, 80),
      angle: randInt(0, 720),
      duration: randInt(1500, 3000),
      ease: 'Quad.easeIn',
      onComplete: () => piece.destroy()
    });
  }
}
