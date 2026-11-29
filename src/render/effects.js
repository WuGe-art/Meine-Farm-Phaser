/* ══════════════════════════════════════
   Effekte — Animationen und kleine Schmuck-Elemente

   „scene" ist bei Welt-Effekten die FarmScene. Effekte, die über der
   ganzen Anzeige liegen (Geld-Zahlen, Konfetti, Tageswechsel), laufen in
   der UIScene, damit sie nicht mit der Farm zoomen.
   ══════════════════════════════════════ */

// Die Bedien-Szene zu einer Farm-Szene (oder null, solange sie nicht läuft)
function getUiScene(scene) {
  if (!scene || !scene.scene) return null;
  if (scene.scene.key === 'UIScene') return scene.ready ? scene : null;
  const ui = scene.scene.get('UIScene');
  return ui && ui.ready ? ui : null;
}

// Ton spielen (siehe src/audio/Sound.js)
function playSound(name) {
  if (typeof Sound !== 'undefined') Sound.play(name);
}

// Welcher Ton zu einer Meldung passt, erkennt man am ersten Zeichen
const TOAST_SOUNDS = [
  ['💸', 'error'], ['⚠️', 'error'], ['❌', 'error'], ['🔒', 'error'],
  ['🍼', 'born'], ['🌿', 'feed'], ['💕', 'love'], ['💾', 'save'],
  ['🏗️', 'build'], ['🛒', 'spend'], ['🗺️', 'spend'], ['🎯', 'born'], ['✨', 'born'],
  ['❤️', 'love'], ['💖', 'born'],
];
function playToastSound(message) {
  const hit = TOAST_SOUNDS.find(([prefix]) => message.startsWith(prefix));
  if (hit) playSound(hit[1]);
}

/* ─── Welt ─── */

function animateAnimal(scene, sprite, baseX, baseY) {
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
function animateBuildingPlace(scene, sprite) {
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

function animateConstruction(scene, sprite) {
  scene.tweens.add({
    targets: sprite, alpha: 0.6,
    duration: 800, yoyo: true, repeat: -1,
    ease: 'Sine.easeInOut',
  });
}

function addChimneySmoke(scene, buildingSprite) {
  // Der Timer endet mit dem Gebäude-Bild, sonst sammeln sich Timer an
  const timer = scene.time.addEvent({
    delay: 2000, loop: true,
    callback: () => {
      if (!buildingSprite || !buildingSprite.active) return;
      const smoke = scene.add.circle(
        buildingSprite.x + 15, buildingSprite.y - 25,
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
function addSeasonalDecoration(scene) {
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
function spawnAnimalHearts(scene, actors) {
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
function petHearts(farm, animalIds) {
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

// Nacht-Blende beim Tageswechsel. callback läuft, wenn der neue Tag beginnt.
function playDayTransition(scene, callback) {
  const ui = getUiScene(scene);
  if (!ui) { if (callback) callback(); return; }
  playSound('night');
  const { w, h } = UI.size(ui);
  const overlay = ui.add.rectangle(w / 2, h / 2, w, h, 0x000033, 0)
    .setDepth(UI.depth.transition).setInteractive();
  const nightText = ui.add.text(w / 2, h / 2, '🌙 Nacht...', {
    font: 'bold 24px Arial', color: '#FFD700'
  }).setOrigin(0.5).setDepth(UI.depth.transition + 1).setAlpha(0);
  const dayText = ui.add.text(w / 2, h / 2, `☀️ Tag ${G.day + 1}`, {
    font: 'bold 24px Arial', color: '#ffffff'
  }).setOrigin(0.5).setDepth(UI.depth.transition + 1).setAlpha(0);

  ui.tweens.add({ targets: overlay, alpha: 0.7, duration: 400 });
  ui.tweens.add({ targets: nightText, alpha: 1, duration: 300, delay: 300 });
  ui.tweens.add({ targets: nightText, alpha: 0, duration: 300, delay: 800 });
  ui.tweens.add({ targets: dayText, alpha: 1, duration: 300, delay: 1000 });
  ui.tweens.add({ targets: overlay, alpha: 0, duration: 400, delay: 1300 });
  ui.tweens.add({
    targets: dayText, alpha: 0, duration: 200, delay: 1500,
    onComplete: () => {
      overlay.destroy(); nightText.destroy(); dayText.destroy();
      playSound('morning');
      if (callback) callback();
    }
  });
}

// Schwebende „+12€" / „-80€" unter der Kopfzeile
function showMoneyFloat(scene, amount) {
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
}

// Konfetti beim Level-Aufstieg
function spawnConfetti(scene) {
  const ui = getUiScene(scene);
  if (!ui) return;
  playSound('levelup');
  const { w, h } = UI.size(ui);
  const colors = [0xFF6B35, 0xFFD700, 0x24a56a, 0x9B59B6, 0x4C97FF, 0xE74C3C];
  for (let i = 0; i < 40; i++) {
    const x = randInt(0, w);
    const size = randInt(4, 10);
    const piece = ui.add.rectangle(x, -10, size, size, colors[randInt(0, colors.length - 1)])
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
