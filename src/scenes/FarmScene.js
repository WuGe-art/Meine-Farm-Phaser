/* ══════════════════════════════════════
   FarmScene — Main Farm View
   Grid rendering, camera zoom + pan,
   tile interaction, buildings, build menu,
   animals, core gameplay
   ══════════════════════════════════════ */

/* ─── Animation & Visual Helpers ─── */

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

function animateBuildingPlace(scene, sprite) {
  sprite.setScale(0);
  scene.tweens.add({
    targets: sprite, scaleX: 1.15, scaleY: 1.15,
    duration: 200, ease: 'Back.easeOut',
    onComplete: () => {
      scene.tweens.add({ targets: sprite, scaleX: 1, scaleY: 1, duration: 100 });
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

function playDayTransition(scene, callback) {
  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;
  const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x000033, 0)
    .setScrollFactor(0).setDepth(400);
  const nightText = scene.add.text(w / 2, h / 2, '🌙 Nacht...', {
    font: 'bold 24px Arial', color: '#FFD700'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(401).setAlpha(0);
  const dayText = scene.add.text(w / 2, h / 2, `☀️ Tag ${G.day + 1}`, {
    font: 'bold 24px Arial', color: '#ffffff'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(401).setAlpha(0);

  scene.tweens.add({ targets: overlay, alpha: 0.7, duration: 400 });
  scene.tweens.add({ targets: nightText, alpha: 1, duration: 300, delay: 300 });
  scene.tweens.add({ targets: nightText, alpha: 0, duration: 300, delay: 800 });
  scene.tweens.add({ targets: dayText, alpha: 1, duration: 300, delay: 1000 });
  scene.tweens.add({ targets: overlay, alpha: 0, duration: 400, delay: 1300 });
  scene.tweens.add({
    targets: dayText, alpha: 0, duration: 200, delay: 1500,
    onComplete: () => {
      overlay.destroy(); nightText.destroy(); dayText.destroy();
      if (callback) callback();
    }
  });
}

function showMoneyFloat(scene, amount, x, y) {
  const isPositive = amount > 0;
  const cam = scene.cameras.main;
  const text = scene.add.text(x || cam.width / 2, y || 50,
    `${isPositive ? '+' : ''}${amount}€`, {
    font: 'bold 18px Arial',
    color: isPositive ? '#24a56a' : '#E74C3C',
    stroke: '#000000', strokeThickness: 2,
  }).setOrigin(0.5).setScrollFactor(0).setDepth(350);
  scene.tweens.add({
    targets: text, y: text.y - 30, alpha: 0,
    duration: 1200, ease: 'Quad.easeOut',
    onComplete: () => text.destroy()
  });
}

function addSeasonalDecoration(scene) {
  if (scene._seasonDecor) scene._seasonDecor.forEach(d => d.destroy());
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

/* ─── Riding System Helpers ─── */

function findRidingBuildings(scene) {
  const results = [];
  const grid = scene.grid;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (cell.building && BUILDING_CONFIG[cell.building.key]?.isRiding && !cell.building.constructing) {
        const ridersToday = G.animals.filter(a => a._ridingAt === cell.building.id).length;
        const cap = BUILDING_CONFIG[cell.building.key].cap;
        if (ridersToday < cap) {
          results.push({
            building: cell.building,
            config: BUILDING_CONFIG[cell.building.key],
            freeSlots: cap - ridersToday,
            row: r, col: c,
          });
        }
      }
    }
  }
  return results;
}

function showRidingChoiceMenu(scene, animal, ridingBuildings, stallRow, stallCol) {
  if (ridingBuildings.length === 1) {
    sendToRiding(scene, animal, ridingBuildings[0], stallRow, stallCol);
    return;
  }

  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;

  if (scene._ridingMenu) scene._ridingMenu.forEach(it => it.destroy());
  const items = [];

  const overlay = scene.add.rectangle(w/2, h/2, w, h, 0x000000, 0.4)
    .setScrollFactor(0).setDepth(250).setInteractive();
  overlay.on('pointerdown', () => { items.forEach(it => it.destroy()); scene._ridingMenu = null; });
  items.push(overlay);

  const pw = 280, ph = 60 + ridingBuildings.length * 45;
  const panel = scene.add.rectangle(w/2, h/2, pw, ph, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(251).setStrokeStyle(2, 0xFF6B35);
  items.push(panel);

  const title = scene.add.text(w/2, h/2 - ph/2 + 18, `🏇 Wohin mit ${animal.name}?`, {
    font: 'bold 14px Arial', color: '#333'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(252);
  items.push(title);

  let yPos = h/2 - ph/2 + 45;
  ridingBuildings.forEach((rb) => {
    const btn = scene.add.text(w/2, yPos, `${rb.config.emoji} ${rb.config.name} (+${rb.config.incomePerHorse}€/Tag, ${rb.freeSlots} frei)`, {
      font: 'bold 12px Arial', color: '#fff',
      backgroundColor: '#FF6B35', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(252).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => {
      items.forEach(it => it.destroy());
      scene._ridingMenu = null;
      sendToRiding(scene, animal, rb, stallRow, stallCol);
    });
    items.push(btn);
    yPos += 40;
  });

  scene._ridingMenu = items;
}

function sendToRiding(scene, animal, ridingInfo, stallRow, stallCol) {
  animal._ridingToday = true;
  animal._ridingAt = ridingInfo.building.id;
  animal._ridingIncome = ridingInfo.config.incomePerHorse;

  scene.showToast(`🏇 ${animal.name} → ${ridingInfo.config.name}!`);

  closeBuildingDetail(scene);
  showBuildingDetailPanel(scene, stallRow, stallCol);
  scene.renderAllTiles();
}

function showRidingPlaceInfo(scene, row, col) {
  const cell = scene.grid[row][col];
  const config = BUILDING_CONFIG[cell.building.key];
  const riders = G.animals.filter(a => a._ridingAt === cell.building.id);

  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;

  if (scene._ridingInfoPanel) scene._ridingInfoPanel.forEach(it => it.destroy());
  const items = [];

  const overlay = scene.add.rectangle(w/2, h/2, w, h, 0x000000, 0.4)
    .setScrollFactor(0).setDepth(200).setInteractive();
  overlay.on('pointerdown', () => { items.forEach(it => it.destroy()); scene._ridingInfoPanel = null; });
  items.push(overlay);

  const pw = 300, ph = 180 + riders.length * 28;
  const panel = scene.add.rectangle(w/2, h/2, pw, ph, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(201).setStrokeStyle(2, 0xFF6B35);
  items.push(panel);

  const title = scene.add.text(w/2, h/2 - ph/2 + 20, `${config.emoji} ${config.name}`, {
    font: 'bold 18px Arial', color: '#333'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
  items.push(title);

  const incomeLabel = scene.add.text(w/2, h/2 - ph/2 + 48, `💰 ${config.incomePerHorse}€ pro Pferd/Tag`, {
    font: '14px Arial', color: '#FF6B35'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
  items.push(incomeLabel);

  let yPos = h/2 - ph/2 + 78;

  if (riders.length > 0) {
    const ridersTitle = scene.add.text(w/2, yPos, 'Heute auf dem Platz:', {
      font: 'bold 12px Arial', color: '#333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    items.push(ridersTitle);
    yPos += 24;

    riders.forEach(r => {
      const riderLine = scene.add.text(w/2, yPos, `🐴 ${r.name} → +${config.incomePerHorse}€`, {
        font: '12px Arial', color: '#555'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
      items.push(riderLine);
      yPos += 24;
    });

    const totalLabel = scene.add.text(w/2, yPos + 5, `Gesamt: +${riders.length * config.incomePerHorse}€`, {
      font: 'bold 13px Arial', color: '#24a56a'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    items.push(totalLabel);
  } else {
    const emptyText = scene.add.text(w/2, yPos, 'Kein Pferd heute hier.', {
      font: '12px Arial', color: '#888'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    items.push(emptyText);
    yPos += 22;

    const hint = scene.add.text(w/2, yPos, 'Schicke Pferde vom Pferdestall! (🏇)', {
      font: '11px Arial', color: '#aaa'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    items.push(hint);
  }

  // Verschieben-Button
  const moveBtn = scene.add.text(w/2 - 60, h/2 + ph/2 - 50, '🔄 Verschieben', {
    font: 'bold 11px Arial', color: '#fff',
    backgroundColor: '#4C97FF', padding: { x: 8, y: 5 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
  moveBtn.on('pointerdown', () => {
    items.forEach(it => it.destroy());
    scene._ridingInfoPanel = null;
    scene.buildingSystem.startDrag(row, col);
  });
  items.push(moveBtn);

  const closeBtn = scene.add.text(w/2 + 60, h/2 + ph/2 - 50, '❌ Schließen', {
    font: '11px Arial', color: '#E74C3C'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', () => { items.forEach(it => it.destroy()); scene._ridingInfoPanel = null; });
  items.push(closeBtn);

  scene._ridingInfoPanel = items;
}

/* ─── Product Sell Menu ─── */

function showProductSellMenu(scene) {
  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;

  if (scene._sellMenu) scene._sellMenu.forEach(it => it.destroy());
  const items = [];

  const overlay = scene.add.rectangle(w/2, h/2, w, h, 0x000000, 0.5)
    .setScrollFactor(0).setDepth(300).setInteractive();
  overlay.on('pointerdown', () => { items.forEach(it => it.destroy()); scene._sellMenu = null; });
  items.push(overlay);

  const pw = 380, ph = 380;
  const panel = scene.add.rectangle(w/2, h/2, pw, ph, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(301).setStrokeStyle(3, 0x24a56a);
  items.push(panel);

  const title = scene.add.text(w/2, h/2 - ph/2 + 20, '📦 Produkte verkaufen', {
    font: 'bold 18px Arial', color: '#333'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
  items.push(title);

  let yPos = h/2 - ph/2 + 55;
  let hasProducts = false;

  for (const [key, amount] of Object.entries(G.products)) {
    if (amount <= 0) continue;
    const pc = PRODUCT_CONFIG[key];
    if (!pc) continue;
    hasProducts = true;

    const totalPrice = pc.sellPrice * amount;

    const label = scene.add.text(w/2 - pw/2 + 15, yPos,
      `${pc.emoji} ${pc.name}: ${amount}x`, {
      font: '14px Arial', color: '#333'
    }).setScrollFactor(0).setDepth(302);
    items.push(label);

    const capturedKey = key;
    const capturedAmt = amount;

    const sell1Btn = scene.add.text(w/2 + pw/2 - 130, yPos, `1x (${pc.sellPrice}€)`, {
      font: 'bold 11px Arial', color: '#fff',
      backgroundColor: '#4C97FF', padding: { x: 6, y: 3 }
    }).setScrollFactor(0).setDepth(302).setInteractive({ useHandCursor: true });
    sell1Btn.on('pointerdown', () => {
      scene.animalSystem.sellProduct(capturedKey, 1);
      scene.showToast(`💰 1x ${pc.emoji} für ${pc.sellPrice}€ verkauft!`);
      items.forEach(it => it.destroy()); scene._sellMenu = null;
      showProductSellMenu(scene);
      const uiScene = scene.scene.get('UIScene');
      if (uiScene) uiScene.updateAll();
    });
    items.push(sell1Btn);

    const sellAllBtn = scene.add.text(w/2 + pw/2 - 15, yPos, `Alle (${totalPrice}€)`, {
      font: 'bold 11px Arial', color: '#fff',
      backgroundColor: '#24a56a', padding: { x: 6, y: 3 }
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(302).setInteractive({ useHandCursor: true });
    sellAllBtn.on('pointerdown', () => {
      scene.animalSystem.sellProduct(capturedKey);
      scene.showToast(`💰 ${capturedAmt}x ${pc.emoji} für ${totalPrice}€ verkauft!`);
      items.forEach(it => it.destroy()); scene._sellMenu = null;
      showProductSellMenu(scene);
      const uiScene = scene.scene.get('UIScene');
      if (uiScene) uiScene.updateAll();
    });
    items.push(sellAllBtn);

    yPos += 35;
  }

  if (!hasProducts) {
    const empty = scene.add.text(w/2, h/2, '📦 Keine Produkte zum Verkaufen.', {
      font: '14px Arial', color: '#888', fontStyle: 'italic'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
    items.push(empty);
  }

  if (hasProducts) {
    const totalAll = Object.entries(G.products).reduce((sum, [k, v]) => {
      return sum + (PRODUCT_CONFIG[k] ? PRODUCT_CONFIG[k].sellPrice * v : 0);
    }, 0);

    const sellEverything = scene.add.text(w/2, h/2 + ph/2 - 60, `💰 ALLES verkaufen (${totalAll}€)`, {
      font: 'bold 14px Arial', color: '#fff',
      backgroundColor: '#FF6B35', padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(302).setInteractive({ useHandCursor: true });
    sellEverything.on('pointerdown', () => {
      scene.animalSystem.sellAllProducts();
      items.forEach(it => it.destroy()); scene._sellMenu = null;
      const uiScene = scene.scene.get('UIScene');
      if (uiScene) uiScene.updateAll();
    });
    items.push(sellEverything);
  }

  const closeBtn = scene.add.text(w/2, h/2 + ph/2 - 22, '❌ Schließen', {
    font: '13px Arial', color: '#E74C3C'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302).setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', () => { items.forEach(it => it.destroy()); scene._sellMenu = null; });
  items.push(closeBtn);

  scene._sellMenu = items;
}

function showBuildingDetailPanel(scene, row, col) {
  if (scene._detailPanel) closeBuildingDetail(scene);
  const cell = scene.grid[row][col];
  if (!cell.building) return;
  const config = BUILDING_CONFIG[cell.building.key];
  if (!config) return;

  // Riding buildings: show riding info panel
  if (config.isRiding) {
    showRidingPlaceInfo(scene, row, col);
    return;
  }

  // Research buildings: show info panel
  if (config.isResearch) {
    showResearchBuildingInfo(scene, row, col);
    return;
  }

  // Läden (Hofladen, Café, Bauernladen): eigenes Info-Fenster
  if (config.isService) {
    showServiceBuildingInfo(scene, row, col);
    return;
  }

  const animals = G.animals.filter(a => a.buildingId === cell.building.id);
  const cam = scene.cameras.main;

  // Panel-Größe anpassen an Anzahl Tiere — ALLE Tiere zeigen
  const pw = 280;
  const headerH = 55;
  const perAnimalH = 75;
  const footerH = 50;
  const py = 65; // Under top bar (60px)
  const maxPh = cam.height - py - 65; // 65px space for bottom bar
  // Shrink per-animal height if many animals to fit them all
  const neededH = headerH + animals.length * perAnimalH + footerH;
  let actualPerAnimalH = perAnimalH;
  let ph;
  if (neededH > maxPh && animals.length > 0) {
    // Compact mode: reduce per-animal height to fit all
    actualPerAnimalH = Math.max(42, Math.floor((maxPh - headerH - footerH) / animals.length));
    ph = maxPh;
  } else {
    ph = Math.min(maxPh, neededH);
  }
  const px = cam.width - pw - 10;
  // Absolute limit where animal list must stop
  const animalListMaxY = py + ph - footerH - 5;

  const items = [];

  // Hintergrund
  // Interaktiv, damit Klicks auf das Fenster nicht das Feld dahinter treffen
  const bg = scene.add.rectangle(px + pw / 2, py + ph / 2, pw, ph, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(150).setStrokeStyle(2, 0x24a56a).setInteractive();
  items.push(bg);

  // Titel
  const titleText = scene.add.text(px + pw / 2, py + 12, `${config.emoji} ${config.name}`, {
    font: 'bold 16px Arial', color: '#333'
  }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(151);
  items.push(titleText);

  // Kapazität
  const capText = scene.add.text(px + pw / 2, py + 33, `${animals.length}/${config.cap} Tiere`, {
    font: '12px Arial', color: '#888'
  }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(151);
  items.push(capText);

  // Schließen
  const closeBtn = scene.add.text(px + pw - 12, py + 8, '✕', {
    font: 'bold 18px Arial', color: '#E74C3C'
  }).setOrigin(1, 0).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', () => closeBuildingDetail(scene));
  items.push(closeBtn);

  // ─── Pro Tier ───
  let yPos = py + headerH;
  let animalsShown = 0;

  const isCompact = actualPerAnimalH < 65;

  for (const animal of animals) {
    // Stop drawing if we'd overflow into footer
    if (yPos + 30 > animalListMaxY) {
      const remaining = animals.length - animalsShown;
      if (remaining > 0) {
        const moreText = scene.add.text(px + pw / 2, yPos, `... +${remaining} weitere Tiere`, {
          font: 'italic 10px Arial', color: '#888'
        }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(151);
        items.push(moreText);
      }
      break;
    }
    animalsShown++;

    const cfg = ANIMAL_CONFIG[animal.type];
    const stage = scene.animalSystem.getAgeStage(animal);
    const gSym = animal.gender === 'f' ? '♀' : '♂';
    const gColor = animal.gender === 'f' ? '#E91E63' : '#1565C0';

    // Trenn-Linie
    if (animals.indexOf(animal) > 0) {
      const line = scene.add.graphics().setScrollFactor(0).setDepth(151);
      line.lineStyle(1, 0xeeeeee);
      line.lineBetween(px + 10, yPos, px + pw - 10, yPos);
      items.push(line);
    }
    yPos += 2;

    // ─── Zeile 1: Name + Geschlecht + Alter ───
    let stageName;
    const daysLeft = scene.animalSystem.getDaysToNextStage(animal);
    if (stage === 'baby') stageName = `🍼 Baby (${daysLeft}T → Jung)`;
    else if (stage === 'young') stageName = `🐥 Jung (${daysLeft}T → Erwachsen)`;
    else if (stage === 'adult') stageName = '✅ Erwachsen';
    else if (stage === 'senior') stageName = '👴 Senior';
    else stageName = '⚠️ Alt';

    const nameText = scene.add.text(px + 10, yPos,
      `${cfg.emoji} ${animal.name}`, {
      font: 'bold 13px Arial', color: '#333'
    }).setScrollFactor(0).setDepth(151);
    items.push(nameText);

    const genderText = scene.add.text(px + 10 + nameText.width + 5, yPos, gSym, {
      font: 'bold 13px Arial', color: gColor
    }).setScrollFactor(0).setDepth(151);
    items.push(genderText);

    // Umbenennen
    const capturedAnimal = animal;
    const renameBtn = scene.add.text(px + pw - 35, yPos, '✏️', {
      font: '12px Arial'
    }).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
    renameBtn.on('pointerdown', () => {
      const newName = askText(`Neuer Name für ${capturedAnimal.name}:`, capturedAnimal.name);
      if (newName && newName.trim()) {
        capturedAnimal.name = newName.trim();
        closeBuildingDetail(scene);
        showBuildingDetailPanel(scene, row, col);
        scene.renderAllTiles();
      }
    });
    items.push(renameBtn);

    // Altersstufe
    const stageText = scene.add.text(px + 10, yPos + 16, stageName, {
      font: '10px Arial', color: '#888'
    }).setScrollFactor(0).setDepth(151);
    items.push(stageText);

    yPos += isCompact ? 24 : 30;

    // ─── Zeile 2: Hunger-Balken ───
    const hungerLabel = scene.add.text(px + 10, yPos, 'Hunger:', {
      font: '10px Arial', color: '#666'
    }).setScrollFactor(0).setDepth(151);
    items.push(hungerLabel);

    const barX = px + 60;
    const barW = 120;
    const barH = isCompact ? 8 : 10;

    const hungerBg = scene.add.graphics().setScrollFactor(0).setDepth(151);
    hungerBg.fillStyle(0xdddddd);
    hungerBg.fillRoundedRect(barX, yPos, barW, barH, 3);
    items.push(hungerBg);

    let hungerColor;
    if (animal.hunger > 60) hungerColor = 0x24a56a;
    else if (animal.hunger > 30) hungerColor = 0xFFD700;
    else hungerColor = 0xE74C3C;

    const hungerFill = scene.add.graphics().setScrollFactor(0).setDepth(152);
    hungerFill.fillStyle(hungerColor);
    const fillW = Math.max(0, barW * (animal.hunger / 100));
    if (fillW > 0) hungerFill.fillRoundedRect(barX, yPos, fillW, barH, 3);
    items.push(hungerFill);

    const hungerPct = scene.add.text(barX + barW + 5, yPos - 1, `${Math.round(animal.hunger)}%`, {
      font: 'bold 10px Arial', color: animal.hunger < 30 ? '#E74C3C' : '#333'
    }).setScrollFactor(0).setDepth(151);
    items.push(hungerPct);

    // Warnung wenn sehr hungrig
    if (animal.hunger < 20) {
      const warn = scene.add.text(barX + barW + 35, yPos - 1, '⚠️', {
        font: '10px Arial'
      }).setScrollFactor(0).setDepth(151);
      items.push(warn);
    }

    // Füttern-Button
    const capturedId = animal.id;
    const feedBtn = scene.add.text(px + pw - 60, yPos - 2, '🌿', {
      font: 'bold 14px Arial',
      backgroundColor: animal.hunger < 95 ? '#e8f5e9' : '#f5f5f5',
      padding: { x: 3, y: 1 }
    }).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
    feedBtn.on('pointerdown', () => {
      scene.animalSystem.feedAnimal(capturedId);
      closeBuildingDetail(scene);
      showBuildingDetailPanel(scene, row, col);
    });
    items.push(feedBtn);

    // Verkaufen-Button
    const sellAnimal = animal;
    const sellBtn = scene.add.text(px + pw - 35, yPos - 2, '💰', {
      font: 'bold 14px Arial',
      backgroundColor: '#fff0f0',
      padding: { x: 3, y: 1 }
    }).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
    sellBtn.on('pointerdown', () => {
      const sCfg = ANIMAL_CONFIG[sellAnimal.type];
      const stageNames = { baby: 'Baby', young: 'Jungtier', adult: 'erwachsen', senior: 'Senior', old: 'alt' };
      const sStage = stageNames[scene.animalSystem.getAgeStage(sellAnimal)];
      const actualPrice = scene.animalSystem.getSellPrice(sellAnimal);
      const confirmed = askConfirm(
        `${sCfg.emoji} ${sellAnimal.name} (${sStage}) verkaufen für ${actualPrice}€?`
      );
      if (confirmed) {
        scene.animalSystem.sellAnimal(sellAnimal);
        scene.showToast(`💰 ${sellAnimal.name} für ${actualPrice}€ verkauft!`);
        closeBuildingDetail(scene);
        showBuildingDetailPanel(scene, row, col);
        scene.renderAllTiles();
        const uiScene = scene.scene.get('UIScene');
        if (uiScene) uiScene.updateAll();
      }
    });
    items.push(sellBtn);

    // Reitstunden-Button (nur für erwachsene Pferde)
    if (animal.type === 'pferd' && (stage === 'adult' || stage === 'senior')) {
      const ridingBuildings = findRidingBuildings(scene);
      if (ridingBuildings.length > 0) {
        const rideAnimal = animal;
        const rideBtn = scene.add.text(px + pw - 85, yPos - 2, '🏇', {
          font: 'bold 14px Arial',
          backgroundColor: rideAnimal._ridingToday ? '#f5f5f5' : '#FFF3E0',
          padding: { x: 3, y: 1 }
        }).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
        if (rideAnimal._ridingToday) {
          rideBtn.setAlpha(0.5);
        } else {
          rideBtn.on('pointerdown', () => {
            showRidingChoiceMenu(scene, rideAnimal, ridingBuildings, row, col);
          });
        }
        items.push(rideBtn);
      }
    }

    yPos += isCompact ? 10 : 14;

    // ─── Zeile 3: Glück-Balken ───
    if (!isCompact) {
      const happyLabel = scene.add.text(px + 10, yPos, 'Glück:', {
        font: '10px Arial', color: '#666'
      }).setScrollFactor(0).setDepth(151);
      items.push(happyLabel);

      const happyBg = scene.add.graphics().setScrollFactor(0).setDepth(151);
      happyBg.fillStyle(0xdddddd);
      happyBg.fillRoundedRect(barX, yPos, barW, barH, 3);
      items.push(happyBg);

      const happyFill = scene.add.graphics().setScrollFactor(0).setDepth(152);
      happyFill.fillStyle(0x9B59B6);
      const happyFillW = Math.max(0, barW * (animal.happy / 100));
      if (happyFillW > 0) happyFill.fillRoundedRect(barX, yPos, happyFillW, barH, 3);
      items.push(happyFill);

      const happyPct = scene.add.text(barX + barW + 5, yPos - 1, `${Math.round(animal.happy)}%`, {
        font: 'bold 10px Arial', color: '#333'
      }).setScrollFactor(0).setDepth(151);
      items.push(happyPct);

      yPos += 16;
    }

    // ─── Zeile 4: Status-Info (Trächtigkeit) ───
    if (animal.pregnant) {
      const daysPreg = Math.max(1, scene.animalSystem.getBreedDays(animal.type) - animal.pregDays);
      const pregText = scene.add.text(px + 10, yPos, `💕 Trächtig — Baby in ${daysPreg} Tagen!`, {
        font: 'bold 10px Arial', color: '#E91E63'
      }).setScrollFactor(0).setDepth(151);
      items.push(pregText);
      yPos += isCompact ? 10 : 14;
    }

    yPos += isCompact ? 2 : 4;
  }

  // ─── Footer: Buttons ───
  // Footer background to cover any overflow
  const footerBg = scene.add.rectangle(px + pw / 2, py + ph - footerH / 2, pw - 4, footerH, 0xf8f8f8, 1)
    .setScrollFactor(0).setDepth(151);
  items.push(footerBg);
  const footerLine = scene.add.graphics().setScrollFactor(0).setDepth(151);
  footerLine.lineStyle(1, 0xdddddd);
  footerLine.lineBetween(px + 8, py + ph - footerH, px + pw - 8, py + ph - footerH);
  items.push(footerLine);
  const footerY = py + ph - footerH + 8;

  // Alle füttern (nur Tiere in DIESEM Stall)
  const feedAllBtn = scene.add.text(px + 10, footerY, '🌿 Alle füttern', {
    font: 'bold 11px Arial', color: '#fff',
    backgroundColor: '#24a56a', padding: { x: 8, y: 5 }
  }).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
  feedAllBtn.on('pointerdown', () => {
    const fed = scene.animalSystem.feedList(animals).fed;
    if (fed > 0) scene.showToast(`🌿 ${fed} Tiere im Stall gefüttert!`);
    else scene.showToast('⚠️ Alle satt oder kein Futter!');
    closeBuildingDetail(scene);
    showBuildingDetailPanel(scene, row, col);
    scene.renderAllTiles();
    const uiScene = scene.scene.get('UIScene');
    if (uiScene) uiScene.updateAll();
  });
  items.push(feedAllBtn);

  // Verschieben
  const moveBtn = scene.add.text(px + 130, footerY, '🔄 Verschieben', {
    font: 'bold 11px Arial', color: '#fff',
    backgroundColor: '#4C97FF', padding: { x: 8, y: 5 }
  }).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
  moveBtn.on('pointerdown', () => {
    closeBuildingDetail(scene);
    scene.buildingSystem.startDrag(row, col);
  });
  items.push(moveBtn);

  // Abreißen (nur wenn leer)
  if (animals.length === 0) {
    const demolishBtn = scene.add.text(px + pw - 10, footerY, '🗑️', {
      font: 'bold 14px Arial', color: '#fff',
      backgroundColor: '#E74C3C', padding: { x: 6, y: 4 }
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(152).setInteractive({ useHandCursor: true });
    demolishBtn.on('pointerdown', () => {
      closeBuildingDetail(scene);
      const refund = scene.buildingSystem.demolish(row, col);
      // Erstattung ist kein Verdienst: Geld zurück, aber keine XP
      if (refund) scene.progressionSystem.earn(refund, { xpShare: 0 });
    });
    items.push(demolishBtn);
  }

  scene._detailPanel = items;
}

function closeBuildingDetail(scene) {
  if (!scene._detailPanel) return;
  scene._detailPanel.forEach(it => { if (it && it.destroy) it.destroy(); });
  scene._detailPanel = null;
}

function showResearchBuildingInfo(scene, row, col) {
  const cell = scene.grid[row][col];
  const key = cell.building.key;

  const researchId = researchIdForBuilding(key);
  const rCfg = RESEARCH_CONFIG[researchId];
  if (!rCfg) return;
  const info = {
    title: `${BUILDING_CONFIG[key].emoji} ${BUILDING_CONFIG[key].name}`,
    effect: rCfg.desc,
    income: RESEARCH_BUILDING_INCOME[key] || 0,
    incomeDesc: RESEARCH_BUILDING_INCOME_DESC[key] || '',
  };

  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;

  if (scene._researchPanel) {
    scene._researchPanel.forEach(it => it.destroy());
  }

  const items = [];

  const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.4)
    .setScrollFactor(0).setDepth(200).setInteractive();
  overlay.on('pointerdown', () => { items.forEach(it => it.destroy()); scene._researchPanel = null; });
  items.push(overlay);

  const pw = 300, ph = 220;
  const panel = scene.add.rectangle(w / 2, h / 2, pw, ph, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(201).setStrokeStyle(2, 0x9B59B6);
  items.push(panel);

  const title = scene.add.text(w / 2, h / 2 - ph / 2 + 20, info.title, {
    font: 'bold 18px Arial', color: '#333'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
  items.push(title);

  const effectText = scene.add.text(w / 2, h / 2 - 15, `✅ Bonus: ${info.effect}`, {
    font: '14px Arial', color: '#24a56a'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
  items.push(effectText);

  const incomeText = scene.add.text(w / 2, h / 2 + 15, `💰 Einkommen: +${info.income}€/Tag`, {
    font: 'bold 14px Arial', color: '#FF6B35'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
  items.push(incomeText);

  const incomeDesc = scene.add.text(w / 2, h / 2 + 38, `(${info.incomeDesc})`, {
    font: '12px Arial', color: '#888'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
  items.push(incomeDesc);

  // Verschieben-Button
  const moveBtn = scene.add.text(w / 2, h / 2 + 65, '🔄 Verschieben', {
    font: 'bold 12px Arial', color: '#fff',
    backgroundColor: '#4C97FF', padding: { x: 10, y: 5 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
  moveBtn.on('pointerdown', () => {
    items.forEach(it => it.destroy());
    scene._researchPanel = null;
    scene.buildingSystem.startDrag(row, col);
  });
  items.push(moveBtn);

  const closeBtn = scene.add.text(w / 2, h / 2 + ph / 2 - 20, '❌ Schließen', {
    font: '13px Arial', color: '#E74C3C'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', () => { items.forEach(it => it.destroy()); scene._researchPanel = null; });
  items.push(closeBtn);

  scene._researchPanel = items;
}

function describeService(serviceKey, level) {
  const svc = SERVICE_CONFIG[serviceKey];
  const cfg = svc.levels[level];
  if (!cfg) return 'Noch nicht gebaut';
  if (serviceKey === 'cafe') return `+${cfg.income}€ pro Tag`;
  const cap = serviceKey === 'hofladen' ? (hasResearch('marketing') ? Math.round(cfg.capacity * RESEARCH_EFFECTS.hofladenCapMult) : cfg.capacity) : cfg.capacity;
  return `bis zu ${cap} Produkte/Tag zum ${String(cfg.priceMult).replace('.', ',')}-fachen Preis`;
}

function showServiceBuildingInfo(scene, row, col) {
  const cell = scene.grid[row][col];
  const bCfg = BUILDING_CONFIG[cell.building.key];
  const svc = SERVICE_CONFIG[bCfg.service];
  const state = G[svc.stateKey];
  const current = svc.levels[state.level];
  const next = svc.levels[state.level + 1];

  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;
  if (scene._servicePanel) scene._servicePanel.forEach(it => it.destroy());
  const items = [];
  const close = () => { items.forEach(it => it.destroy()); scene._servicePanel = null; };

  const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.4)
    .setScrollFactor(0).setDepth(200).setInteractive();
  overlay.on('pointerdown', close);
  items.push(overlay);

  const pw = 380, ph = 230;
  const panel = scene.add.rectangle(w / 2, h / 2, pw, ph, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(201).setStrokeStyle(2, 0x24a56a).setInteractive();
  items.push(panel);

  const addLine = (y, text, style) => {
    const t = scene.add.text(w / 2, y, text, style).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    items.push(t);
    return t;
  };

  const top = h / 2 - ph / 2;
  addLine(top + 22, `${bCfg.emoji} ${current ? current.name : bCfg.name}`, { font: 'bold 18px Arial', color: '#333' });
  addLine(top + 48, `Stufe ${state.level} von ${svc.levels.length - 1}`, { font: '12px Arial', color: '#888' });
  addLine(top + 76, describeService(bCfg.service, state.level), { font: 'bold 14px Arial', color: '#24a56a' });

  if (state.building) {
    addLine(top + 104, `🏗️ Ausbau läuft: noch ${state.buildDaysLeft} Tage`, { font: '13px Arial', color: '#FF6B35' });
  } else if (next) {
    addLine(top + 104, `Nächste Stufe: ${next.name} (${next.cost}€)`, { font: '13px Arial', color: '#666' });
  } else {
    addLine(top + 104, '✨ Höchste Stufe erreicht', { font: '13px Arial', color: '#666' });
  }

  const btnY = top + ph - 72;
  const canUpgrade = next && !state.building;
  if (canUpgrade) {
    const upBtn = scene.add.text(w / 2 - 75, btnY, '⬆️ Ausbauen', {
      font: 'bold 12px Arial', color: '#fff', backgroundColor: '#FF6B35', padding: { x: 10, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
    upBtn.on('pointerdown', () => { close(); scene.scene.launch('ShopScene', { tab: 'upgrades' }); });
    items.push(upBtn);
  }

  const moveBtn = scene.add.text(w / 2 + (canUpgrade ? 75 : 0), btnY, '🔄 Verschieben', {
    font: 'bold 12px Arial', color: '#fff', backgroundColor: '#4C97FF', padding: { x: 10, y: 6 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
  moveBtn.on('pointerdown', () => { close(); scene.buildingSystem.startDrag(row, col); });
  items.push(moveBtn);

  const closeBtn = scene.add.text(w / 2, top + ph - 24, '❌ Schließen', {
    font: '13px Arial', color: '#E74C3C'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', close);
  items.push(closeBtn);

  scene._servicePanel = items;
}

function showFarmhousePanel(scene) {
  if (scene._farmhousePanel) closeFarmhousePanel(scene);
  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;
  const panelW = 400, panelH = 380;
  const px = (w - panelW) / 2, py = (h - panelH) / 2;
  const items = [];

  const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.5)
    .setScrollFactor(0).setDepth(300).setInteractive();
  overlay.on('pointerdown', () => closeFarmhousePanel(scene));
  items.push(overlay);

  const bg = scene.add.rectangle(w / 2, h / 2, panelW, panelH, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(301).setStrokeStyle(3, 0x24a56a);
  items.push(bg);

  const fhLevel = G.farmhouse?.level || 1;
  const fhConfig = FARMHOUSE_LEVELS[fhLevel];
  const titleStr = `${fhConfig?.emoji || '🏠'} ${fhConfig?.name || 'Farmhaus'}`;
  const title = scene.add.text(w / 2, py + 25, titleStr, {
    font: 'bold 20px Arial', color: '#333'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
  items.push(title);

  // Farm Name
  const farmName = scene.add.text(w / 2, py + 52, `🌾 ${G._farmName || 'Meine Farm'}`, {
    font: '14px Arial', color: '#666'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
  items.push(farmName);

  // Current level info
  const xpBonusStr = fhConfig?.xpBonus ? `XP +${Math.round(fhConfig.xpBonus * 100)}%` : 'Keine Boni';
  const levelInfo = scene.add.text(w / 2, py + 78, `Level ${fhLevel}/4 — ${xpBonusStr}`, {
    font: '13px Arial', color: '#555'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
  items.push(levelInfo);

  let yPos = py + 110;

  if (G.farmhouse.building) {
    // Ausbau läuft
    const buildInfo = scene.add.text(w / 2, yPos, `🏗️ Ausbau läuft... (${G.farmhouse.buildDaysLeft} Tage)`, {
      font: 'bold 14px Arial', color: '#FF6B35'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
    items.push(buildInfo);
    yPos += 35;

    const targetConfig = FARMHOUSE_LEVELS[G.farmhouse.targetLevel];
    if (targetConfig) {
      const targetInfo = scene.add.text(w / 2, yPos, `Wird zu: ${targetConfig.emoji} ${targetConfig.name}`, {
        font: '13px Arial', color: '#555'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
      items.push(targetInfo);
    }
  } else if (fhLevel < 4) {
    // Upgrade möglich
    const nextLevel = fhLevel + 1;
    const next = FARMHOUSE_LEVELS[nextLevel];

    const upgradeTitle = scene.add.text(w / 2, yPos, `Nächstes Upgrade: ${next.emoji} ${next.name}`, {
      font: 'bold 14px Arial', color: '#333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
    items.push(upgradeTitle);
    yPos += 25;

    const costInfo = scene.add.text(w / 2, yPos, `💰 ${next.cost}€  |  🏗️ ${next.buildDays} Tage  |  XP +${Math.round(next.xpBonus * 100)}%`, {
      font: '13px Arial', color: '#666'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
    items.push(costInfo);
    yPos += 30;

    const canAfford = G.money >= next.cost;
    const upgradeBtn = scene.add.text(w / 2, yPos, `⬆️ Ausbauen (${next.cost}€)`, {
      font: 'bold 15px Arial', color: '#fff',
      backgroundColor: canAfford ? '#24a56a' : '#999999',
      padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(302);

    if (canAfford) {
      upgradeBtn.setInteractive({ useHandCursor: true });
      upgradeBtn.on('pointerdown', () => {
        scene.progressionSystem.spendMoney(next.cost);
        G.farmhouse.building = true;
        G.farmhouse.buildDaysLeft = next.buildDays;
        G.farmhouse.targetLevel = nextLevel;
        closeFarmhousePanel(scene);
        scene.showToast(`🏗️ Ausbau zu ${next.name} gestartet!`);
        scene.renderAllTiles();
        scene.updateHUD();
      });
    }
    items.push(upgradeBtn);
  } else {
    const maxText = scene.add.text(w / 2, yPos, '✨ Maximale Ausbaustufe erreicht!', {
      font: 'bold 14px Arial', color: '#24a56a'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(302);
    items.push(maxText);
  }

  // Rename button
  yPos = py + panelH - 65;
  const renameBtn = scene.add.text(w / 2 - 80, yPos, '✏️ Umbenennen', {
    font: 'bold 12px Arial', color: '#fff',
    backgroundColor: '#4C97FF', padding: { x: 10, y: 6 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302).setInteractive({ useHandCursor: true });
  renameBtn.on('pointerdown', () => {
    const newName = askText('Neuer Farm-Name:', G._farmName || 'Meine Farm');
    if (newName !== null && newName.trim()) {
      G._farmName = newName.trim();
      closeFarmhousePanel(scene);
      showFarmhousePanel(scene);
      scene.updateHUD();
    }
  });
  items.push(renameBtn);

  // Close button
  const closeBtn = scene.add.text(w / 2 + 80, yPos, '❌ Schließen', {
    font: 'bold 12px Arial', color: '#E74C3C',
    backgroundColor: '#fff0f0', padding: { x: 10, y: 6 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302).setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', () => closeFarmhousePanel(scene));
  items.push(closeBtn);

  scene._farmhousePanel = items;
}

function closeFarmhousePanel(scene) {
  if (!scene._farmhousePanel) return;
  scene._farmhousePanel.forEach(it => it.destroy());
  scene._farmhousePanel = null;
}

function showFoodShop(scene) {
  if (scene._foodShopItems) {
    scene._foodShopItems.forEach(it => it.destroy());
    scene._foodShopItems = null;
  }

  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;

  const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.5)
    .setScrollFactor(0).setDepth(300).setInteractive();
  overlay.on('pointerdown', () => closeFoodShop());

  const panelW = 350, panelH = 280;
  const panel = scene.add.rectangle(w / 2, h / 2, panelW, panelH, 0xffffff, 0.95)
    .setScrollFactor(0).setDepth(301).setStrokeStyle(3, 0x24a56a);

  const title = scene.add.text(w / 2, h / 2 - panelH / 2 + 20, '🛒 Futter kaufen', {
    font: 'bold 18px Arial', color: '#333'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302);

  const items = [overlay, panel, title];
  let yPos = h / 2 - panelH / 2 + 55;

  for (const [type, fc] of Object.entries(FOOD_CONFIG)) {
    const stock = G.food[type] || 0;
    const totalCost = fc.buyPrice * fc.buyAmount;

    const label = scene.add.text(w / 2 - panelW / 2 + 20, yPos,
      `${fc.emoji} ${fc.name}: ${stock} Stück`, {
      font: '14px Arial', color: '#333'
    }).setScrollFactor(0).setDepth(302);
    items.push(label);

    const capturedType = type;
    const buyBtn = scene.add.text(w / 2 + panelW / 2 - 20, yPos,
      `${fc.buyAmount}x für ${totalCost}€`, {
      font: 'bold 13px Arial', color: '#fff',
      backgroundColor: G.money >= totalCost ? '#24a56a' : '#aaa',
      padding: { x: 10, y: 4 }
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(302)
      .setInteractive({ useHandCursor: true });

    buyBtn.on('pointerdown', () => {
      if (G.money < totalCost) {
        scene.showToast('💸 Nicht genug Geld!');
        return;
      }
      G.money -= totalCost;
      G.food[capturedType] = (G.food[capturedType] || 0) + fc.buyAmount;
      scene.showToast(`🛒 ${fc.buyAmount}x ${fc.emoji} ${fc.name} gekauft!`);
      closeFoodShop();
      showFoodShop(scene);
      const uiScene = scene.scene.get('UIScene');
      if (uiScene) uiScene.updateAll();
    });
    items.push(buyBtn);

    yPos += 40;
  }

  // "Alles kaufen" Button
  const allBtn = scene.add.text(w / 2, yPos + 10, '🛒 Alles nachkaufen', {
    font: 'bold 14px Arial', color: '#fff',
    backgroundColor: '#FF6B35', padding: { x: 16, y: 8 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302)
    .setInteractive({ useHandCursor: true });
  allBtn.on('pointerdown', () => {
    scene.economySystem.buyAllFood();
    closeFoodShop();
    showFoodShop(scene);
    const uiScene = scene.scene.get('UIScene');
    if (uiScene) uiScene.updateAll();
  });
  items.push(allBtn);

  const closeBtn = scene.add.text(w / 2, h / 2 + panelH / 2 - 20, '❌ Schließen', {
    font: 'bold 13px Arial', color: '#E74C3C'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(302)
    .setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', () => closeFoodShop());
  items.push(closeBtn);

  scene._foodShopItems = items;

  function closeFoodShop() {
    if (scene._foodShopItems) {
      scene._foodShopItems.forEach(it => it.destroy());
      scene._foodShopItems = null;
    }
  }
}

function showWelcomeScreen(scene) {
  const cam = scene.cameras.main;
  const w = cam.width, h = cam.height;
  const bg = scene.add.rectangle(w / 2, h / 2, w, h, 0x4C97FF)
    .setScrollFactor(0).setDepth(500);
  const title = scene.add.text(w / 2, h / 3, '🌾 Meine Farm', {
    font: 'bold 48px Arial', color: '#ffffff',
    stroke: '#2c3e50', strokeThickness: 4,
  }).setOrigin(0.5).setScrollFactor(0).setDepth(501);
  const subtitle = scene.add.text(w / 2, h / 3 + 50, 'Baue deine Traumfarm!', {
    font: '20px Arial', color: '#FFE0B2'
  }).setOrigin(0.5).setScrollFactor(0).setDepth(501);
  const startBtn = scene.add.text(w / 2, h / 2 + 40, '🎮 Neues Spiel starten', {
    font: 'bold 22px Arial', color: '#fff',
    backgroundColor: '#24a56a', padding: { x: 24, y: 12 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(501)
    .setInteractive({ useHandCursor: true });
  scene.tweens.add({
    targets: startBtn, scaleX: 1.05, scaleY: 1.05,
    duration: 600, yoyo: true, repeat: -1
  });

  const decorEmojis = ['🐔', '🐄', '🐴', '🐑', '🐷', '🐰', '🐱', '🐧'];
  const decorSprites = [];
  for (let i = 0; i < 12; i++) {
    const emoji = decorEmojis[randInt(0, decorEmojis.length - 1)];
    const ex = randInt(50, w - 50);
    const ey = randInt(h / 2 + 80, h - 30);
    const e = scene.add.text(ex, ey, emoji, {
      font: `${randInt(20, 36)}px Arial`
    }).setOrigin(0.5).setScrollFactor(0).setDepth(501).setAlpha(0.6);
    scene.tweens.add({
      targets: e, y: ey - randInt(5, 15),
      duration: 1000 + randInt(0, 500), yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut', delay: randInt(0, 1000),
    });
    decorSprites.push(e);
  }

  startBtn.on('pointerdown', () => {
    scene.tweens.add({
      targets: [bg, title, subtitle, startBtn, ...decorSprites],
      alpha: 0, duration: 500,
      onComplete: () => {
        bg.destroy(); title.destroy(); subtitle.destroy(); startBtn.destroy();
        decorSprites.forEach(s => s.destroy());
      }
    });
  });
}

/* ─── Building Drawing Helpers ─── */

function getBuildingSize(key) {
  const sizes = {
    huehnerstall:   { w: 0.35, h: 0.30 },
    hundehuette:    { w: 0.28, h: 0.25 },
    schweinestall:  { w: 0.38, h: 0.32 },
    scheune:        { w: 0.45, h: 0.38 },
    schafstall:     { w: 0.38, h: 0.30 },
    pferdestall:    { w: 0.45, h: 0.38 },
    reitplatz:      { w: 0.45, h: 0.35 },
    springplatz:    { w: 0.45, h: 0.35 },
    ziegenstall:    { w: 0.35, h: 0.30 },
    katzenhuette:   { w: 0.25, h: 0.22 },
    pinguingehege:  { w: 0.38, h: 0.32 },
    futterspeicher: { w: 0.30, h: 0.35 },
    kaninchenstall: { w: 0.30, h: 0.25 },
    eselstall:      { w: 0.38, h: 0.32 },
    lamastall:      { w: 0.38, h: 0.32 },
    alpakastall:    { w: 0.38, h: 0.32 },
    cafe:           { w: 0.42, h: 0.35 },
    bauernladen:    { w: 0.42, h: 0.35 },
    tierarzt:       { w: 0.35, h: 0.30 },
    brutkasten:     { w: 0.28, h: 0.25 },
    auto_fuetterung:{ w: 0.32, h: 0.28 },
    marketing_buero:{ w: 0.35, h: 0.30 },
    genetik_labor:  { w: 0.38, h: 0.32 },
    premium_kueche: { w: 0.35, h: 0.30 },
    hofladen:       { w: 0.40, h: 0.32 },
  };
  return sizes[key] || { w: 0.38, h: 0.32 };
}

function drawBuildingGraphic(scene, key, cx, cy, tileW, tileH) {
  const g = scene.add.graphics();
  g.setPosition(cx, cy);
  const size = getBuildingSize(key);
  const hw = tileW * size.w;
  const hh = tileH * size.h;
  const colors = {
    huehnerstall:   [0xD4A574, 0xB22222], hundehuette:    [0xCD853F, 0x8B4513],
    schweinestall:  [0xD2B48C, 0xA0522D], scheune:        [0xB22222, 0x8B0000],
    schafstall:     [0xDEB887, 0x808080], pferdestall:    [0xA0522D, 0x4A2510],
    reitplatz:      [0xD2B48C, 0x8B7355], springplatz:    [0x90EE90, 0x2E8B57],
    ziegenstall:    [0xBDB76B, 0x808000], katzenhuette:   [0xFFB6C1, 0xFF69B4],
    pinguingehege:  [0x87CEEB, 0x4682B4], futterspeicher: [0x8B8682, 0x696969],
    kaninchenstall: [0xF5DEB3, 0xD2691E], eselstall:      [0xC8AD7F, 0x8B7D6B],
    lamastall:      [0xD4C5A9, 0xB8860B], alpakastall:    [0xEED9C4, 0xD4A76A],
    cafe:           [0xFFF8DC, 0xE74C3C], bauernladen:    [0xFFFACD, 0x24a56a],
    tierarzt:       [0xFFFFFF, 0xE74C3C], brutkasten:     [0xFFF5EE, 0xD4A76A],
    auto_fuetterung:[0xE0E0E0, 0x607D8B], marketing_buero:[0xE3F2FD, 0x1565C0],
    genetik_labor:  [0xE8F5E9, 0x2E7D32], premium_kueche: [0xFFF3E0, 0xFF8F00],
  };
  const [wall, roof] = colors[key] || [0xBBBBBB, 0x888888];

  if (key === 'reitplatz' || key === 'springplatz') {
    g.fillStyle(wall, 0.7);
    g.fillRoundedRect(-hw, -hh * 0.7, hw * 2, hh * 1.7, 10);
    g.lineStyle(3, roof, 1);
    g.strokeRoundedRect(-hw, -hh * 0.7, hw * 2, hh * 1.7, 10);
    g.fillStyle(0xF5DEB3, 0.5);
    g.fillRoundedRect(-hw * 0.65, -hh * 0.4, hw * 1.3, hh * 1.1, 6);
  } else if (key === 'futterspeicher') {
    g.fillStyle(wall, 1);
    g.fillRoundedRect(-hw * 0.5, -hh, hw, hh * 2, 6);
    g.fillStyle(roof, 1);
    g.fillCircle(0, -hh, hw * 0.5);
    g.lineStyle(2, 0x555555, 0.5);
    g.strokeRoundedRect(-hw * 0.5, -hh, hw, hh * 2, 6);
  } else if (key === 'cafe') {
    // Café — Gebäude mit Markise und Fenster
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x555555, 0.4);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Markise (Awning)
    g.fillStyle(0xE74C3C, 0.9);
    g.fillRect(-hw, hh * 0.1, hw * 2, hh * 0.18);
    g.fillStyle(0xFFFFFF, 0.6);
    for (let sx = -hw; sx < hw; sx += hw * 0.5) {
      g.fillRect(sx, hh * 0.1, hw * 0.25, hh * 0.18);
    }
    // Große Schaufenster
    g.fillStyle(0xADD8E6, 0.9);
    g.fillRect(-hw * 0.7, -hh * 0.1, hw * 0.5, hh * 0.3);
    g.fillRect(hw * 0.25, -hh * 0.1, hw * 0.5, hh * 0.3);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.7, -hh * 0.1, hw * 0.5, hh * 0.3);
    g.strokeRect(hw * 0.25, -hh * 0.1, hw * 0.5, hh * 0.3);
    // Tür
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.1, hh * 0.35, hw * 0.2, hh * 0.65);

  } else if (key === 'bauernladen') {
    // Bauernladen — Laden mit Schaufenster und Regal
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x555555, 0.4);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Großes Schaufenster
    g.fillStyle(0xADD8E6, 0.9);
    g.fillRect(-hw * 0.75, -hh * 0.05, hw * 1.5, hh * 0.35);
    g.lineStyle(1, 0x24a56a, 0.7);
    g.strokeRect(-hw * 0.75, -hh * 0.05, hw * 1.5, hh * 0.35);
    // Regale im Fenster
    g.lineStyle(1, 0x8B4513, 0.5);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.7, hh * 0.1, hw * 0.7, hh * 0.1));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.7, hh * 0.22, hw * 0.7, hh * 0.22));
    // Tür
    g.fillStyle(0x24a56a, 1);
    g.fillRect(-hw * 0.12, hh * 0.4, hw * 0.24, hh * 0.6);

  } else if (key === 'hofladen') {
    // Hofladen — offener Verkaufsstand mit Produkten
    g.fillStyle(0xDEB887, 1);
    g.fillRect(-hw, -hh * 0.1, hw * 2, hh * 1.1);
    g.lineStyle(1, 0x8B4513, 0.5);
    g.strokeRect(-hw, -hh * 0.1, hw * 2, hh * 1.1);
    // Flaches Dach / Vordach
    g.fillStyle(0x8B4513, 1);
    g.fillRect(-hw - 4, -hh * 0.15, hw * 2 + 8, hh * 0.12);
    // Verkaufstheke
    g.fillStyle(0xCD853F, 1);
    g.fillRect(-hw * 0.8, hh * 0.3, hw * 1.6, hh * 0.25);
    // Produkte auf Theke (bunte Kisten)
    g.fillStyle(0xE74C3C, 0.8);
    g.fillRect(-hw * 0.65, hh * 0.15, hw * 0.3, hh * 0.18);
    g.fillStyle(0x24a56a, 0.8);
    g.fillRect(-hw * 0.2, hh * 0.15, hw * 0.3, hh * 0.18);
    g.fillStyle(0xF39C12, 0.8);
    g.fillRect(hw * 0.25, hh * 0.15, hw * 0.3, hh * 0.18);

  } else if (key === 'tierarzt') {
    // Tierarzt — weißes Gebäude mit rotem Kreuz
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(2, 0xCCCCCC, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Rotes Kreuz
    g.fillStyle(0xE74C3C, 1);
    g.fillRect(-hw * 0.08, -hh * 0.6, hw * 0.16, hh * 0.35);
    g.fillRect(-hw * 0.2, -hh * 0.48, hw * 0.4, hh * 0.12);
    // Tür
    g.fillStyle(0xE74C3C, 0.8);
    g.fillRect(-hw * 0.12, hh * 0.35, hw * 0.24, hh * 0.65);
    // Fenster
    g.fillStyle(0xADD8E6, 0.9);
    g.fillRect(hw * 0.35, 0, hw * 0.25, hh * 0.25);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(hw * 0.35, 0, hw * 0.25, hh * 0.25);

  } else if (key === 'brutkasten') {
    // Brutkasten — warmer gelber Kasten mit Wärmelinien
    g.fillStyle(0xFFD700, 0.9);
    g.fillRoundedRect(-hw * 0.7, -hh * 0.5, hw * 1.4, hh * 1.5, 8);
    g.lineStyle(2, 0xD4A76A, 0.8);
    g.strokeRoundedRect(-hw * 0.7, -hh * 0.5, hw * 1.4, hh * 1.5, 8);
    // Sichtfenster
    g.fillStyle(0xFFF8DC, 0.8);
    g.fillRoundedRect(-hw * 0.4, -hh * 0.25, hw * 0.8, hh * 0.6, 4);
    g.lineStyle(1, 0xB8860B, 0.5);
    g.strokeRoundedRect(-hw * 0.4, -hh * 0.25, hw * 0.8, hh * 0.6, 4);
    // Wärmelinien oben
    g.lineStyle(2, 0xFF6B35, 0.5);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.2, -hh * 0.65, -hw * 0.1, -hh * 0.8));
    g.strokeLineShape(new Phaser.Geom.Line(0, -hh * 0.65, hw * 0.1, -hh * 0.8));
    g.strokeLineShape(new Phaser.Geom.Line(hw * 0.2, -hh * 0.65, hw * 0.3, -hh * 0.8));

  } else if (key === 'auto_fuetterung') {
    // Auto-Fütterung — graues Metallgehäuse mit Fördermechanik
    g.fillStyle(0xB0BEC5, 1);
    g.fillRoundedRect(-hw * 0.6, -hh * 0.4, hw * 1.2, hh * 1.3, 4);
    g.lineStyle(2, 0x607D8B, 0.8);
    g.strokeRoundedRect(-hw * 0.6, -hh * 0.4, hw * 1.2, hh * 1.3, 4);
    // Trichter oben
    g.fillStyle(0x78909C, 1);
    g.fillTriangle(-hw * 0.4, -hh * 0.4, hw * 0.4, -hh * 0.4, 0, -hh * 0.8);
    g.lineStyle(1, 0x546E7A, 0.8);
    g.strokeTriangle(-hw * 0.4, -hh * 0.4, hw * 0.4, -hh * 0.4, 0, -hh * 0.8);
    // Ausgabe-Rinne
    g.fillStyle(0x607D8B, 1);
    g.fillRect(-hw * 0.5, hh * 0.5, hw * 1.0, hh * 0.15);
    // Zahnrad-Symbol
    g.fillStyle(0x455A64, 0.7);
    g.fillCircle(0, hh * 0.1, hw * 0.15);
    g.fillStyle(0xB0BEC5, 1);
    g.fillCircle(0, hh * 0.1, hw * 0.07);

  } else if (key === 'marketing_buero') {
    // Marketing-Büro — blaues Gebäude mit Antenne
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x1565C0, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillRect(-hw, -hh * 0.35, hw * 2, hh * 0.18);
    // Antenne
    g.lineStyle(2, 0x333333, 1);
    g.strokeLineShape(new Phaser.Geom.Line(hw * 0.5, -hh * 0.35, hw * 0.5, -hh * 0.85));
    g.fillStyle(0xE74C3C, 1);
    g.fillCircle(hw * 0.5, -hh * 0.85, hw * 0.08);
    // Signalwellen
    g.lineStyle(1, 0x42A5F5, 0.4);
    g.strokeCircle(hw * 0.5, -hh * 0.85, hw * 0.18);
    g.strokeCircle(hw * 0.5, -hh * 0.85, hw * 0.28);
    // Fenster
    g.fillStyle(0xBBDEFB, 0.9);
    g.fillRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.fillRect(hw * 0.2, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.lineStyle(1, 0x1565C0, 0.5);
    g.strokeRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.strokeRect(hw * 0.2, -hh * 0.05, hw * 0.4, hh * 0.25);
    // Tür
    g.fillStyle(0x0D47A1, 1);
    g.fillRect(-hw * 0.1, hh * 0.35, hw * 0.2, hh * 0.65);

  } else if (key === 'genetik_labor') {
    // Genetik-Labor — weiß/grün mit DNA-Helix-Andeutung
    g.fillStyle(0xE8F5E9, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(2, 0x2E7D32, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(0x2E7D32, 1);
    g.fillRect(-hw, -hh * 0.35, hw * 2, hh * 0.18);
    // DNA-Helix Symbole (vereinfacht als Doppel-Streifen)
    g.lineStyle(2, 0x66BB6A, 0.6);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.3, -hh * 0.1, -hw * 0.1, hh * 0.3));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.1, -hh * 0.1, -hw * 0.3, hh * 0.3));
    g.lineStyle(1, 0x81C784, 0.4);
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.25, 0, -hw * 0.15, 0));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.22, hh * 0.1, -hw * 0.18, hh * 0.1));
    g.strokeLineShape(new Phaser.Geom.Line(-hw * 0.25, hh * 0.2, -hw * 0.15, hh * 0.2));
    // Fenster
    g.fillStyle(0xC8E6C9, 0.9);
    g.fillRect(hw * 0.2, -hh * 0.05, hw * 0.5, hh * 0.3);
    g.lineStyle(1, 0x2E7D32, 0.5);
    g.strokeRect(hw * 0.2, -hh * 0.05, hw * 0.5, hh * 0.3);
    // Tür
    g.fillStyle(0x2E7D32, 0.8);
    g.fillRect(-hw * 0.1, hh * 0.35, hw * 0.2, hh * 0.65);

  } else if (key === 'premium_kueche') {
    // Premium-Küche — braunes Gebäude mit Dampf/Schornstein
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x8D6E63, 0.6);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    // Schornstein
    g.fillStyle(0x795548, 1);
    g.fillRect(hw * 0.3, -hh * 0.9, hw * 0.2, hh * 0.55);
    // Dampf-Kringel
    g.lineStyle(2, 0xBDBDBD, 0.5);
    g.strokeCircle(hw * 0.4, -hh * 1.05, hw * 0.08);
    g.strokeCircle(hw * 0.35, -hh * 1.2, hw * 0.06);
    g.strokeCircle(hw * 0.45, -hh * 1.3, hw * 0.05);
    // Fenster
    g.fillStyle(0xFFE0B2, 0.9);
    g.fillRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.fillRect(hw * 0.25, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.lineStyle(1, 0x8D6E63, 0.5);
    g.strokeRect(-hw * 0.6, -hh * 0.05, hw * 0.4, hh * 0.25);
    g.strokeRect(hw * 0.25, -hh * 0.05, hw * 0.4, hh * 0.25);
    // Tür
    g.fillStyle(0x5D4037, 1);
    g.fillRect(-hw * 0.12, hh * 0.35, hw * 0.24, hh * 0.65);

  } else {
    // Generic fallback
    g.fillStyle(wall, 1);
    g.fillRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.lineStyle(1, 0x555555, 0.4);
    g.strokeRect(-hw, -hh * 0.2, hw * 2, hh * 1.2);
    g.fillStyle(roof, 1);
    g.fillTriangle(-hw - 3, -hh * 0.2, hw + 3, -hh * 0.2, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.12, hh * 0.35, hw * 0.24, hh * 0.65);
    if (['scheune', 'pferdestall'].includes(key)) {
      g.fillStyle(0xADD8E6, 0.8);
      g.fillRect(hw * 0.3, -hh * 0.05, hw * 0.25, hh * 0.25);
      g.lineStyle(1, 0x555555, 0.5);
      g.strokeRect(hw * 0.3, -hh * 0.05, hw * 0.25, hh * 0.25);
    }
  }
  g.setDepth(5);
  return g;
}

function drawFarmhouseGraphic(scene, level, cx, cy, w, h) {
  const g = scene.add.graphics();
  g.setPosition(cx, cy);
  const hw = w * 0.42;
  const hh = h * 0.38;

  if (level === 1) {
    // Holzhaus — einfaches Holzhaus
    g.fillStyle(0xCD853F, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x8B4513, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.fillStyle(0x8B4513, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.1, hh * 0.3, hw * 0.2, hh * 0.7);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillStyle(0x8B4513, 1);
    g.fillRect(hw * 0.3, -hh * 0.8, hw * 0.12, hh * 0.35);
  } else if (level === 2) {
    // Steinhaus — grauer Stein, stämmig
    g.fillStyle(0xBBBBBB, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x696969, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    // Steinmuster
    g.lineStyle(1, 0x999999, 0.3);
    for (let sy = -hh * 0.2; sy < hh * 0.8; sy += hh * 0.25) {
      g.strokeLineShape(new Phaser.Geom.Line(-hw, sy, hw, sy));
    }
    g.fillStyle(0x696969, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.12, hh * 0.3, hw * 0.24, hh * 0.7);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.strokeRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillStyle(0x696969, 1);
    g.fillRect(hw * 0.3, -hh * 0.8, hw * 0.15, hh * 0.35);
  } else if (level === 3) {
    // Gutshof — größer, Erdgeschoss + Dachgeschoss
    g.fillStyle(0xD2B48C, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x8B7355, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.fillStyle(0x8B0000, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.1, hh * 0.3, hw * 0.2, hh * 0.7);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.fillRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.55, -hh * 0.1, hw * 0.25, hw * 0.2);
    g.strokeRect(hw * 0.35, -hh * 0.1, hw * 0.25, hw * 0.2);
    // Anbau (Dachgeschoss)
    g.fillStyle(0xD2B48C, 1);
    g.fillRect(-hw * 0.6, -hh * 0.75, hw * 1.2, hh * 0.45);
    g.fillStyle(0x8B0000, 1);
    g.fillTriangle(-hw * 0.65, -hh * 0.75, hw * 0.65, -hh * 0.75, 0, -hh * 1.1);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.15, -hh * 0.65, hw * 0.12, hw * 0.12);
    g.fillRect(hw * 0.08, -hh * 0.65, hw * 0.12, hw * 0.12);
    g.fillStyle(0x8B4513, 1);
    g.fillRect(hw * 0.3, -hh * 0.8, hw * 0.15, hh * 0.35);
  } else {
    // Herrenhaus — prächtig, Türmchen
    g.fillStyle(0xFFF8DC, 1);
    g.fillRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.lineStyle(2, 0x8B7355, 0.6);
    g.strokeRect(-hw, -hh * 0.3, hw * 2, hh * 1.3);
    g.fillStyle(0x4B0082, 1);
    g.fillTriangle(-hw - 5, -hh * 0.3, hw + 5, -hh * 0.3, 0, -hh);
    // Große Tür
    g.fillStyle(0x654321, 1);
    g.fillRect(-hw * 0.12, hh * 0.2, hw * 0.24, hh * 0.8);
    g.fillStyle(0xFFD700, 1);
    g.fillCircle(hw * 0.08, hh * 0.55, 2);
    // Fenster (3 Stück)
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.65, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.fillRect(-hw * 0.25, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.fillRect(hw * 0.45, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.lineStyle(1, 0x555555, 0.5);
    g.strokeRect(-hw * 0.65, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.strokeRect(-hw * 0.25, -hh * 0.1, hw * 0.2, hw * 0.2);
    g.strokeRect(hw * 0.45, -hh * 0.1, hw * 0.2, hw * 0.2);
    // Anbau/Dachgeschoss
    g.fillStyle(0xFFF8DC, 1);
    g.fillRect(-hw * 0.6, -hh * 0.75, hw * 1.2, hh * 0.45);
    g.fillStyle(0x4B0082, 1);
    g.fillTriangle(-hw * 0.65, -hh * 0.75, hw * 0.65, -hh * 0.75, 0, -hh * 1.1);
    g.fillStyle(0xADD8E6, 0.8);
    g.fillRect(-hw * 0.15, -hh * 0.65, hw * 0.12, hw * 0.12);
    g.fillRect(hw * 0.08, -hh * 0.65, hw * 0.12, hw * 0.12);
    // Türmchen rechts
    g.fillStyle(0xFFF8DC, 1);
    g.fillRect(hw * 0.5, -hh * 1.0, hw * 0.3, hh * 0.55);
    g.fillStyle(0x4B0082, 1);
    g.fillTriangle(hw * 0.45, -hh * 1.0, hw * 0.85, -hh * 1.0, hw * 0.65, -hh * 1.25);
    // Schornstein
    g.fillStyle(0x8B4513, 1);
    g.fillRect(-hw * 0.4, -hh * 0.95, hw * 0.12, hh * 0.35);
  }

  g.setDepth(5);
  return g;
}

class FarmScene extends Phaser.Scene {
  constructor() {
    super('FarmScene');
    this.GRID_COLS = 12;
    this.GRID_ROWS = 8;
    this.TILE_WIDTH = 128;
    this.TILE_HEIGHT = 128;
    this.resetSceneState();
  }

  // Alles, was nur für einen Durchlauf der Szene gilt. Phaser benutzt
  // dasselbe Szenen-Objekt wieder, wenn man aus dem Menü zurückkommt —
  // ohne diesen Reset blieben z. B. ein gesperrter „Nächster Tag"-Knopf
  // oder Verweise auf längst gelöschte Fenster hängen.
  resetSceneState() {
    this.grid = [];
    this._didPan = false;
    this._lastPinchDist = null;
    this._toasts = [];
    this._animalSprites = {};
    this._detailPanel = null;
    this._seasonDecor = [];
    this._dayTransitioning = false;
    this.buildMenu = null;
    this.shopMenu = null;
    this.longPressTimer = null;
    this._farmhousePanel = null;
    this._servicePanel = null;
    this._researchPanel = null;
    this._ridingMenu = null;
    this._ridingInfoPanel = null;
    this._sellMenu = null;
    this._landMenu = null;
    this._landTooltip = null;
    this._foodShopItems = null;
    this._lastHeartCheck = 0;
  }

  create(data) {
    this.resetSceneState();
    applyEmojiFallbacks();
    this.daySystem = new DaySystem(this);
    this.buildingSystem = new BuildingSystem(this);
    this.animalSystem = new AnimalSystem(this);
    this.economySystem = new EconomySystem(this);
    this.weatherSystem = new WeatherSystem(this);
    this.progressionSystem = new ProgressionSystem(this);
    this.orderSystem = new OrderSystem(this);
    this.researchSystem = new ResearchSystem(this);

    let isLoaded = false;

    if (data && data.newGame) {
      // Neues Spiel
      this.resetGameState();
      G._activeSlot = data.slotId;
      G._farmName = data.farmName || 'Meine Farm';
      G.weather = this.weatherSystem.generateWeather();
      this.initGrid();
    } else if (data && data.fromSave && G._savedGrid) {
      // Geladenes Spiel — Grid aus Save
      this.grid = SaveManager.deserializeGrid(G._savedGrid);
      this.padGridToSize();
      G._savedGrid = null;
      isLoaded = true;
    } else if (G._savedGrid) {
      // Fallback: savedGrid vorhanden ohne fromSave flag
      this.grid = SaveManager.deserializeGrid(G._savedGrid);
      this.padGridToSize();
      G._savedGrid = null;
      isLoaded = true;
    } else {
      // Fallback (sollte nicht passieren)
      this.resetGameState();
      G.weather = this.weatherSystem.generateWeather();
      this.initGrid();
    }

    // Altlasten aus älteren Spielständen aufräumen (nur Daten, vor dem Zeichnen)
    if (isLoaded) this.buildingSystem.repairAnimalHomes();

    // Generate initial orders
    this.orderSystem.generateOrders();

    this.renderGrid();
    this.setupCamera();
    this.setupInput();

    // Apply season visuals (bg color + grass tint)
    this.weatherSystem.applySeasonVisuals();

    // Debug/info text for building clicks
    const cam = this.cameras.main;
    this.debugText = this.add.text(15, 64, '', {
      font: '12px Arial',
      color: '#ffffff',
      backgroundColor: '#00000066',
      padding: { x: 6, y: 2 },
      wordWrap: { width: cam.width - 200 }
    }).setScrollFactor(0).setDepth(100);

    // Launch UIScene overlay
    this.scene.launch('UIScene');

    if (isLoaded) {
      this.showToast('💾 Spiel geladen!');
      // Läden, die es bisher nur im Menü gab, auf den Hof stellen
      this.buildingSystem.syncServiceBuildings();
    } else {
      // Neue Farm sofort sichern, damit sie im Menü erscheint
      SaveManager.autoSave(this.grid);
    }
  }

  resetGameState() {
    G.money = 1000;
    G.day = 1;
    G.xp = 0;
    G.level = 1;
    G.food = { heu: 20, getreide: 80, schrot: 25 };
    G.products = defaultProducts();
    G.animals = [];
    G.nextAnimalId = 1;
    G.totalBreeds = 0;
    G.weather = 'sonnig';
    G.weatherForecast = [];
    G.hofladen = { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.cafe = { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.shop = { level: 0, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.research = { active: null, completed: [] };
    G.farmhouse = { level: 1, building: false, buildDaysLeft: 0, targetLevel: 0 };
    G.availableOrders = [];
    G.activeOrder = null;
    G.completedOrders = 0;
  }

  // ─────────── GRID ───────────

  initGrid() {
    // Startgebiet: kleiner Bereich um Farmhaus (rows 2-4, cols 3-7)
    // = 15 Felder, davon 3 Gebäude → 12 freie Bauplätze
    for (let row = 0; row < this.GRID_ROWS; row++) {
      this.grid[row] = [];
      for (let col = 0; col < this.GRID_COLS; col++) {
        const isStart = row >= 2 && row <= 4 && col >= 3 && col <= 7;
        this.grid[row][col] = {
          type: isStart ? 'empty' : 'locked',
          building: null,
          landType: isStart ? 'gras' : null,
          sprites: {},
          baseTile: null,
        };
      }
    }

    // Farmhaus (1x1) — Zentrum
    this.grid[2][4].type = 'building';
    this.grid[2][4].building = { key: 'farmhouse', id: 'farmhouse_1', animals: [], constructing: false, buildDaysLeft: 0 };
    this.grid[2][4].landType = 'gras';

    // Start-Ställe (leer)
    this.grid[2][6].type = 'building';
    this.grid[2][6].building = { key: 'huehnerstall', id: 'bldg_1', animals: [], constructing: false, buildDaysLeft: 0 };
    this.grid[2][6].landType = 'gras';

    this.grid[4][4].type = 'building';
    this.grid[4][4].building = { key: 'hundehuette', id: 'bldg_2', animals: [], constructing: false, buildDaysLeft: 0 };
    this.grid[4][4].landType = 'gras';
  }

  // Pad a loaded grid (possibly smaller) to current GRID_ROWS × GRID_COLS
  padGridToSize() {
    while (this.grid.length < this.GRID_ROWS) {
      this.grid.push([]);
    }
    for (let row = 0; row < this.GRID_ROWS; row++) {
      if (!this.grid[row]) this.grid[row] = [];
      while (this.grid[row].length < this.GRID_COLS) {
        this.grid[row].push({
          type: 'locked',
          building: null,
          landType: null,
          sprites: {},
          baseTile: null,
        });
      }
    }
  }

  renderGrid() {
    const offsetX = 50;
    const offsetY = 50;

    for (let row = 0; row < this.GRID_ROWS; row++) {
      for (let col = 0; col < this.GRID_COLS; col++) {
        const x = offsetX + col * this.TILE_WIDTH;
        const y = offsetY + row * this.TILE_HEIGHT;
        const cx = x + this.TILE_WIDTH / 2;
        const cy = y + this.TILE_HEIGHT / 2;
        const cell = this.grid[row][col];

        if (cell.type === 'locked') {
          // ─── Locked tile — inviting expansion look ───
          const lockedTile = this.add.rectangle(cx, cy,
            this.TILE_WIDTH - 4, this.TILE_HEIGHT - 4,
            0x4A6741, 0.4
          );
          lockedTile.setInteractive({ useHandCursor: true });
          const capturedRow = row, capturedCol = col;
          lockedTile.on('pointerdown', () => {
            if (this._didPan || this.isPointerOnHud(this.input.activePointer)) return;
            this.showLandBuyMenu(capturedRow, capturedCol);
          });
          lockedTile.on('pointerover', () => {
            lockedTile.setFillStyle(0x5A8751, 0.6);
          });
          lockedTile.on('pointerout', () => {
            this.applyBaseTileStyle(capturedRow, capturedCol);
          });
          cell.baseTile = lockedTile;
          this.applyBaseTileStyle(row, col);

          // "+" icon instead of lock — invites expansion
          cell.sprites.lock = this.add.text(cx, cy - 8, '➕', {
            font: '22px Arial'
          }).setOrigin(0.5).setAlpha(0.4);

          // "Land kaufen" hint
          cell.sprites.buyHint = this.add.text(cx, cy + 18, 'ab 100€', {
            font: '9px Arial', color: '#aaccaa',
            backgroundColor: '#00000033', padding: { x: 3, y: 1 }
          }).setOrigin(0.5).setAlpha(0.5);
          continue;
        }

        // ─── Base tile — Farbe kommt aus applyBaseTileStyle ───
        const tile = this.add.rectangle(cx, cy,
          this.TILE_WIDTH - 4, this.TILE_HEIGHT - 4,
          0x7BC67E
        );
        tile.setInteractive({ useHandCursor: true });

        tile.on('pointerdown', () => this.onTileClick(row, col));
        const capturedRow = row, capturedCol = col;
        tile.on('pointerover', () => {
          if (!this.buildingSystem.buildMode && !this.buildingSystem.dragBuilding) {
            tile.setAlpha(0.85);
            this.showLandTooltip(capturedRow, capturedCol);
          }
        });
        tile.on('pointerout', () => {
          if (!this.buildingSystem.buildMode && !this.buildingSystem.dragBuilding) {
            tile.setAlpha(1.0);
            this.hideLandTooltip();
          }
        });

        cell.baseTile = tile;
        this.applyBaseTileStyle(row, col);

        // ─── Render tile content ───
        this.renderTileContent(row, col);
      }
    }

    // Set world bounds for camera
    const worldWidth = offsetX * 2 + this.GRID_COLS * this.TILE_WIDTH;
    const worldHeight = offsetY * 2 + this.GRID_ROWS * this.TILE_HEIGHT;
    this.cameras.main.setBounds(-100, -100, worldWidth + 200, worldHeight + 200);
  }

  // ─── Farbe und Rand eines Feldes — eine Stelle für alle Fälle ───
  // Gesperrt: dunkel und durchscheinend. Besonderes Land (Wald, Bach …):
  // eigene Farbe. Wiese: Farbe der Jahreszeit, leicht variiert.
  getBaseTileStyle(row, col) {
    const cell = this.grid[row][col];
    if (cell.type === 'locked') {
      return { fill: 0x4A6741, alpha: 0.4, stroke: 0x3D5636, strokeAlpha: 0.6 };
    }
    const landType = cell.landType || 'gras';
    const landCfg = LAND_CONFIG[landType];
    if (landCfg && landType !== 'gras') {
      return { fill: landCfg.color, alpha: 1, stroke: 0x444444, strokeAlpha: 1 };
    }
    const season = this.weatherSystem.getSeasonConfig();
    const shades = [1.0, 0.95, 1.05, 0.92, 1.02];
    const shade = shades[(row * 3 + col * 7) % shades.length];
    const fill = this.shadeColor(season.grassColor, shade);
    return { fill, alpha: 1, stroke: this.shadeColor(fill, 0.8), strokeAlpha: 1 };
  }

  shadeColor(color, factor) {
    const ch = shift => clamp(Math.round(((color >> shift) & 0xff) * factor), 0, 255);
    return (ch(16) << 16) | (ch(8) << 8) | ch(0);
  }

  applyBaseTileStyle(row, col) {
    const tile = this.grid[row][col].baseTile;
    if (!tile) return;
    const st = this.getBaseTileStyle(row, col);
    tile.setFillStyle(st.fill, st.alpha);
    tile.setStrokeStyle(2, st.stroke, st.strokeAlpha);
    tile.setAlpha(1.0);
  }

  applyAllTileStyles() {
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        this.applyBaseTileStyle(r, c);
      }
    }
  }

  // Liegt der Zeiger auf der oberen oder unteren Leiste der Bedienung?
  isPointerOnHud(pointer) {
    if (!pointer) return false;
    return pointer.y < 60 || pointer.y > this.cameras.main.height - 55;
  }

  // Render (or re-render) the sprites/labels on a single tile
  renderTile(row, col) {
    this.clearTileSprites(row, col);
    this.renderTileContent(row, col);
  }

  renderAllTiles() {
    const cam = this.cameras.main;
    const bounds = {
      left: cam.scrollX - 100,
      right: cam.scrollX + cam.width / cam.zoom + 100,
      top: cam.scrollY - 100,
      bottom: cam.scrollY + cam.height / cam.zoom + 100,
    };
    for (let row = 0; row < this.GRID_ROWS; row++) {
      for (let col = 0; col < this.GRID_COLS; col++) {
        const x = 50 + col * this.TILE_WIDTH;
        const y = 50 + row * this.TILE_HEIGHT;
        if (x + this.TILE_WIDTH > bounds.left && x < bounds.right &&
            y + this.TILE_HEIGHT > bounds.top && y < bounds.bottom) {
          this.renderTile(row, col);
        }
      }
    }
  }

  clearTileSprites(row, col) {
    const cell = this.grid[row][col];
    if (cell.sprites) {
      Object.values(cell.sprites).forEach(s => {
        if (!s) return;
        if (s._animalId) delete this._animalSprites[s._animalId];
        // Endlos-Animationen laufen sonst unsichtbar weiter und bremsen das Spiel
        this.tweens.killTweensOf(s);
        if (s.destroy) s.destroy();
      });
    }
    cell.sprites = {};
  }

  renderTileContent(row, col) {
    const cell = this.grid[row][col];
    const offsetX = 50;
    const offsetY = 50;
    const x = offsetX + col * this.TILE_WIDTH;
    const y = offsetY + row * this.TILE_HEIGHT;
    const centerX = x + this.TILE_WIDTH / 2;
    const centerY = y + this.TILE_HEIGHT / 2;

    if (cell.type === 'locked') {
      return; // Locked tiles rendered in renderGrid

    } else if (cell.type === 'empty') {
      const landType = cell.landType || 'gras';
      const landCfg = LAND_CONFIG[landType];

      if (landType !== 'gras' && landCfg) {
        // ─── Special land: prominent emoji ───
        cell.sprites.landDeco = this.add.text(centerX, centerY - 12, landCfg.emoji, {
          font: '44px Arial'
        }).setOrigin(0.5).setAlpha(0.85);

        // Name label (bold, prominent)
        cell.sprites.landLabel = this.add.text(centerX, y + this.TILE_HEIGHT - 26, landCfg.name, {
          font: 'bold 11px Arial', color: '#fff',
          backgroundColor: '#000000aa', padding: { x: 5, y: 2 }
        }).setOrigin(0.5);

        // Income/production badge
        let badge = '';
        if (landCfg.income > 0) {
          badge = `+${landCfg.income}€/Tag`;
        } else if (landCfg.produces) {
          const parts = Object.entries(landCfg.produces).map(([k, v]) => `+${v} ${FOOD_CONFIG[k]?.emoji || k}`);
          badge = parts.join(' ') + '/Tag';
        }
        if (badge) {
          cell.sprites.landBadge = this.add.text(centerX, y + this.TILE_HEIGHT - 10, badge, {
            font: 'bold 10px Arial', color: '#FFD700',
            backgroundColor: '#000000aa', padding: { x: 4, y: 1 }
          }).setOrigin(0.5);
        }
      } else {
        // Grass decoration
        const seed = (row * 13 + col * 7) % 10;
        if (seed < 4) {
          const decorEmojis = ['🌿', '🌱', '🍀'];
          const emoji = decorEmojis[seed % decorEmojis.length];
          cell.sprites.decor = this.add.text(centerX, centerY, emoji, {
            font: '20px Arial'
          }).setOrigin(0.5).setAlpha(0.3);
        }
      }

    } else if (cell.type === 'farmhouse') {
      // Legacy 2x2 farmhouse from old saves — render as 1x1
      const fhLevel = G.farmhouse?.level || 1;
      cell.sprites.building = drawFarmhouseGraphic(this, fhLevel, centerX, centerY - 10, this.TILE_WIDTH * 0.9, this.TILE_HEIGHT * 0.8);
      addChimneySmoke(this, cell.sprites.building);
      const fhConfig = FARMHOUSE_LEVELS[fhLevel];
      cell.sprites.label = this.add.text(centerX, y + this.TILE_HEIGHT - 12, fhConfig?.name || 'Farmhaus', {
        font: 'bold 14px Arial',
        color: '#333333',
        backgroundColor: '#ffffffcc',
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5).setDepth(10);

    } else if (cell.type === 'building') {
      const bldg = cell.building;
      const config = BUILDING_CONFIG[bldg.key];
      if (!config) return;

      // Drawn building graphic — Farmhouse uses special drawing
      if (bldg.key === 'farmhouse') {
        const fhLevel = G.farmhouse?.level || 1;
        cell.sprites.building = drawFarmhouseGraphic(this, fhLevel, centerX, centerY - 10, this.TILE_WIDTH * 0.9, this.TILE_HEIGHT * 0.8);
        addChimneySmoke(this, cell.sprites.building);
        const fhConfig = FARMHOUSE_LEVELS[fhLevel];
        cell.sprites.label = this.add.text(centerX, y + this.TILE_HEIGHT - 12, fhConfig?.name || 'Farmhaus', {
          font: 'bold 14px Arial',
          color: '#333333',
          backgroundColor: '#ffffffcc',
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(10);
        return; // Farmhouse has no animals on tile
      }

      cell.sprites.building = drawBuildingGraphic(this, bldg.key, centerX, centerY - 10, this.TILE_WIDTH, this.TILE_HEIGHT);

      // Name-Label
      cell.sprites.label = this.add.text(centerX, y + this.TILE_HEIGHT - 12, config.name, {
        font: 'bold 13px Arial',
        color: '#333333',
        backgroundColor: '#ffffffcc',
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5).setDepth(10);

      // Kapazitäts-Badge (nur wenn Stall)
      if (config.cap > 0) {
        const animalCount = bldg.animals ? bldg.animals.length : 0;
        const isOver = animalCount > config.cap;
        const isFull = animalCount >= config.cap;
        const badgeText = isOver ? `⚠️${animalCount}/${config.cap}` : `${animalCount}/${config.cap}`;
        cell.sprites.badge = this.add.text(x + this.TILE_WIDTH - 8, y + 8, badgeText, {
          font: 'bold 12px Arial',
          color: '#ffffff',
          backgroundColor: isOver ? '#C0392B' : isFull ? '#E74C3C' : '#4C97FF',
          padding: { x: 5, y: 2 }
        }).setOrigin(1, 0).setDepth(10);
      }

      // Baustelle-Indikator
      if (bldg.constructing) {
        cell.sprites.constructLabel = this.add.text(centerX, centerY + 20, `🏗️ ${bldg.buildDaysLeft}T`, {
          font: 'bold 14px Arial',
          color: '#6B4A00',
          backgroundColor: '#FFD700cc',
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(10);
        animateConstruction(this, cell.sprites.building);
      }

      // ─── Reitende Pferde auf Reitplatz/Springplatz ───
      if (config.isRiding) {
        const riders = G.animals.filter(a => a._ridingAt === bldg.id);
        const rSpacing = riders.length > 1 ? Math.min(24, (this.TILE_WIDTH - 30) / (riders.length - 1)) : 0;
        riders.forEach((a, i) => {
          const riderEmoji = this.add.text(
            centerX - (riders.length - 1) * rSpacing / 2 + i * rSpacing, y + this.TILE_HEIGHT - 34, '🐴', { font: '18px Arial' }
          ).setOrigin(0.5).setDepth(8);
          animateAnimal(this, riderEmoji, riderEmoji.x, riderEmoji.y);
          cell.sprites['rider_' + i] = riderEmoji;
        });
      }

      // ─── Tiere auf Gebäude-Tiles anzeigen (ALLE) ───
      if (config.cap > 0 && !config.isRiding && bldg.animals && bldg.animals.length > 0) {
        const animals = G.animals.filter(a => a.buildingId === bldg.id);
        // Adaptive spacing: shrink if many animals
        const maxSpread = this.TILE_WIDTH - 30;
        const idealSpacing = 20;
        const spacing = animals.length > 1 ? Math.min(idealSpacing, maxSpread / (animals.length - 1)) : 0;
        const totalWidth = (animals.length - 1) * spacing;
        const animalStartX = centerX - totalWidth / 2;
        const fontSize = animals.length > 8 ? 14 : animals.length > 5 ? 16 : 20;

        animals.forEach((a, i) => {
          const emoji = ANIMAL_CONFIG[a.type]?.emoji || '🐾';
          const ax = animalStartX + i * spacing;
          const ay = y + this.TILE_HEIGHT - 34;
          const aSprite = this.add.text(ax, ay, emoji, {
            font: `${fontSize}px Arial`
          }).setOrigin(0.5).setDepth(8);

          // Age-based scaling
          const stage = this.animalSystem.getAgeStage(a);
          if (stage === 'baby') aSprite.setScale(0.6);
          else if (stage === 'young') aSprite.setScale(0.8);
          else if (stage === 'old') aSprite.setScale(0.9);

          // Varied idle animation
          animateAnimal(this, aSprite, ax, ay);

          // Store ref for heart particles
          aSprite._animalId = a.id;
          this._animalSprites[a.id] = aSprite;
          cell.sprites['animal_' + i] = aSprite;

          // Pregnancy indicator (skip if very crowded)
          if (a.pregnant && animals.length <= 8) {
            const pregIcon = this.add.text(ax + 10, ay - 14, '💕', {
              font: '11px Arial'
            }).setOrigin(0.5).setDepth(9).setAlpha(0.8);
            cell.sprites['preg_' + i] = pregIcon;
          }

          // Hunger bar under animal (skip if very crowded)
          if (animals.length <= 8) {
            const hbarG = this.add.graphics();
            const hbarX = ax - 9;
            const hbarY = ay + 12;
            const hbw = 18, hbh = 3;
            hbarG.fillStyle(0x333333, 0.3);
            hbarG.fillRect(hbarX, hbarY, hbw, hbh);
            let hbc;
            if (a.hunger > 60) hbc = 0x24a56a;
            else if (a.hunger > 30) hbc = 0xFFD700;
            else hbc = 0xE74C3C;
            hbarG.fillStyle(hbc);
            hbarG.fillRect(hbarX, hbarY, hbw * (a.hunger / 100), hbh);
            hbarG.setDepth(9);
            cell.sprites['hunger_' + i] = hbarG;
          }
        });
      }
    }
  }

  // ─────────── HUD (forwarded to UIScene) ───────────

  updateHUD() {
    const uiScene = this.scene.get('UIScene');
    if (uiScene && uiScene.updateAll) uiScene.updateAll();
  }

  // ─────────── NEXT DAY ───────────

  nextDay() {
    if (this._dayTransitioning) return;
    this._dayTransitioning = true;

    playDayTransition(this, () => {
      // Spielregeln für den neuen Tag (ohne Anzeige)
      this.daySystem.advanceDay();

      // Jahreszeit sichtbar machen
      this.weatherSystem.applySeasonVisuals();

      // Auto-Save
      SaveManager.autoSave(this.grid);

      // Render
      this.renderAllTiles();

      // UI aktualisieren
      this.updateHUD();

      this._dayTransitioning = false;
    });
  }

  // ─────────── SAVE ───────────

  manualSave() {
    if (G._activeSlot) {
      const name = G._farmName ? `${G._farmName} — Tag ${G.day}` : SaveManager.generateSlotName();
      if (SaveManager.save(G._activeSlot, this.grid, name)) {
        this.showToast('💾 Gespeichert!');
      } else {
        this.showToast('⚠️ Speichern fehlgeschlagen!');
      }
    } else {
      this.showSaveSlotPicker();
    }
  }

  showSaveSlotPicker() {
    const cam = this.cameras.main;
    const w = cam.width, h = cam.height;

    const overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.5)
      .setScrollFactor(0).setDepth(400).setInteractive();

    const panel = this.add.rectangle(w / 2, h / 2, 350, 220, 0xffffff, 0.95)
      .setScrollFactor(0).setDepth(401).setStrokeStyle(3, 0x24a56a);

    const title = this.add.text(w / 2, h / 2 - 80, '💾 Wo speichern?', {
      font: 'bold 18px Arial', color: '#333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(402);

    const items = [overlay, panel, title];

    SaveManager.getFarmSlots().forEach((slot, i) => {
      const slotId = slot.slotId;
      const existing = slot.exists;
      const label = existing ? `Platz ${i + 1}: „${slot.latest.farmName}" überschreiben` : `Platz ${i + 1}: Leer`;
      const color = existing ? '#FF6B35' : '#24a56a';

      const btn = this.add.text(w / 2, h / 2 - 30 + i * 40, label, {
        font: 'bold 14px Arial', color: '#fff',
        backgroundColor: color, padding: { x: 20, y: 8 }
      }).setOrigin(0.5).setScrollFactor(0).setDepth(402).setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => {
        // Die alte Farm auf diesem Platz wandert in den Papierkorb
        if (existing) SaveManager.clearFarmSlot(slotId);
        G._activeSlot = slotId;
        const name = G._farmName ? `${G._farmName} — Tag ${G.day}` : SaveManager.generateSlotName();
        const ok = SaveManager.save(slotId, this.grid, name);
        this.showToast(ok ? '💾 Gespeichert!' : '⚠️ Speichern fehlgeschlagen!');
        items.forEach(it => it.destroy());
      });
      items.push(btn);
    });

    const cancelBtn = this.add.text(w / 2, h / 2 + 95, '❌ Abbrechen', {
      font: 'bold 13px Arial', color: '#E74C3C'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(402).setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => {
      items.forEach(it => it.destroy());
      cancelBtn.destroy();
    });
    items.push(cancelBtn);
  }

  // ─────────── CAMERA ───────────

  setupCamera() {
    const cam = this.cameras.main;

    // Start zoom: fit entire grid
    const gridPixelW = this.GRID_COLS * this.TILE_WIDTH + 100;
    const gridPixelH = this.GRID_ROWS * this.TILE_HEIGHT + 100;
    const scaleX = this.scale.width / gridPixelW;
    const scaleY = this.scale.height / gridPixelH;
    const startZoom = Math.min(scaleX, scaleY, 1.0);
    cam.setZoom(startZoom);

    // Center on grid
    const centerX = 50 + (this.GRID_COLS * this.TILE_WIDTH) / 2;
    const centerY = 50 + (this.GRID_ROWS * this.TILE_HEIGHT) / 2;
    cam.centerOn(centerX, centerY);

    // ─── Mouse wheel zoom ───
    this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY, deltaZ) => {
      if (pointer.event.ctrlKey) {
        const zoomStep = 0.05;
        if (deltaY < 0) cam.zoom = Math.min(3.0, cam.zoom + zoomStep);
        else cam.zoom = Math.max(0.4, cam.zoom - zoomStep);
      } else {
        cam.scrollX += deltaX * 0.5 / cam.zoom;
        cam.scrollY += deltaY * 0.5 / cam.zoom;
      }
    });

    // ─── Drag to pan ───
    this.input.on('pointermove', (pointer) => {
      // Single-finger/mouse drag = pan
      if (pointer.isDown && pointer.button === 0) {
        // Don't pan during pinch zoom
        if (this.input.pointer1.isDown && this.input.pointer2 && this.input.pointer2.isDown) return;

        // Don't pan during drag building mode
        if (this.buildingSystem.dragBuilding) return;

        const dx = pointer.x - pointer.prevPosition.x;
        const dy = pointer.y - pointer.prevPosition.y;

        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          cam.scrollX -= dx / cam.zoom;
          cam.scrollY -= dy / cam.zoom;
          this._didPan = true;
        }
      }
    });

    // ─── Pinch zoom (touch) ───
    this.input.addPointer(1); // enable 2nd pointer for multi-touch

    this.input.on('pointermove', () => {
      if (this.input.pointer1.isDown && this.input.pointer2 && this.input.pointer2.isDown) {
        const p1 = this.input.pointer1;
        const p2 = this.input.pointer2;
        const dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);

        if (this._lastPinchDist !== null) {
          const delta = dist - this._lastPinchDist;
          cam.zoom = Phaser.Math.Clamp(cam.zoom + delta * 0.005, 0.4, 3.0);
        }
        this._lastPinchDist = dist;
      }
    });

    this.input.on('pointerup', () => {
      this._lastPinchDist = null;
    });
  }

  // ─────────── INPUT ───────────

  setupInput() {
    // Keyboard: +/- for zoom, 0 for reset, Escape to cancel
    this.input.keyboard.on('keydown-PLUS', () => {
      this.cameras.main.zoom = Math.min(3.0, this.cameras.main.zoom + 0.2);
    });

    this.input.keyboard.on('keydown-MINUS', () => {
      this.cameras.main.zoom = Math.max(0.4, this.cameras.main.zoom - 0.2);
    });

    this.input.keyboard.on('keydown-ZERO', () => {
      const cam = this.cameras.main;
      cam.zoom = 1.0;
      const centerX = 50 + (this.GRID_COLS * this.TILE_WIDTH) / 2;
      const centerY = 50 + (this.GRID_ROWS * this.TILE_HEIGHT) / 2;
      cam.centerOn(centerX, centerY);
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (this._farmhousePanel) {
        closeFarmhousePanel(this);
      } else if (this._detailPanel) {
        closeBuildingDetail(this);
      } else if (this.buildMenu) {
        this.closeBuildMenu();
      } else if (this.shopMenu) {
        this.closeShopMenu();
      } else if (this.buildingSystem.buildMode) {
        this.buildingSystem.exitBuildMode();
        this.showToast('❌ Bau abgebrochen');
      } else if (this.buildingSystem.dragBuilding) {
        this.buildingSystem.cancelDrag();
        this.showToast('❌ Verschieben abgebrochen');
      }
    });

    // ─── Long Press for drag & drop ───
    this.input.on('pointerdown', (pointer, currentlyOver) => {
      this._didPan = false;

      // Don't start long press if menus are open
      if (this.buildMenu || this.shopMenu) return;
      // Nicht auf den Leisten und nicht, wenn ein Fenster oder Knopf getroffen wurde
      if (this.isPointerOnHud(pointer)) return;
      if (currentlyOver && currentlyOver.some(o => o.scrollFactorX === 0)) return;
      // Don't start long press if in build/drag mode
      if (this.buildingSystem.buildMode || this.buildingSystem.dragBuilding) return;

      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const col = Math.floor((worldPoint.x - 50) / this.TILE_WIDTH);
      const row = Math.floor((worldPoint.y - 50) / this.TILE_HEIGHT);

      if (row >= 0 && row < this.GRID_ROWS && col >= 0 && col < this.GRID_COLS) {
        const cell = this.grid[row][col];
        if (cell.type !== 'empty' && cell.type !== 'locked') {
          this.longPressTimer = this.time.delayedCall(400, () => {
            this.longPressTimer = null;
            this.buildingSystem.startDrag(row, col);
          });
        }
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (pointer.isDown && this.longPressTimer) {
        const dx = Math.abs(pointer.x - pointer.downX);
        const dy = Math.abs(pointer.y - pointer.downY);
        if (dx > 5 || dy > 5) {
          // Mouse moved → cancel long press, this is a pan
          this.longPressTimer.remove();
          this.longPressTimer = null;
        }
      }
    });

    this.input.on('pointerup', () => {
      if (this.longPressTimer) {
        this.longPressTimer.remove();
        this.longPressTimer = null;
      }
    });
  }

  // ─────────── TILE CLICK ───────────

  onTileClick(row, col) {
    if (this._didPan) return;
    if (this.isPointerOnHud(this.input.activePointer)) return;
    if (this._detailPanel) closeBuildingDetail(this);

    // Build-Modus aktiv → Platzieren
    if (this.buildingSystem.buildMode) {
      this.buildingSystem.placeBuilding(row, col);
      this.updateHUD();
      return;
    }

    // Drag-Modus aktiv → Drop
    if (this.buildingSystem.dragBuilding) {
      this.buildingSystem.handleDrop(row, col);
      return;
    }

    const cell = this.grid[row][col];

    // Visual bounce feedback on base tile
    const tile = cell.baseTile;
    if (tile) {
      this.tweens.add({
        targets: tile,
        scaleX: tile.scaleX * 0.9,
        scaleY: tile.scaleY * 0.9,
        duration: 80,
        yoyo: true,
      });
    }

    if (cell.type === 'locked') {
      this.showLandBuyMenu(row, col);
      return;
    } else if (cell.type === 'empty') {
      // Leeres Feld → Bau-Menü
      this.showBuildMenu(row, col);
    } else if (cell.type === 'farmhouse') {
      // Legacy 2x2 farmhouse from old saves
      const fs = cell.farmhouseSection;
      if (fs && (fs[0] !== 0 || fs[1] !== 0)) {
        this.onTileClick(row - fs[0], col - fs[1]);
        return;
      }
      showFarmhousePanel(this);
    } else if (cell.type === 'building') {
      // Farmhouse as building (new 1x1 format)
      if (cell.building && cell.building.key === 'farmhouse') {
        showFarmhousePanel(this);
      } else {
        this.showBuildingInfo(row, col);
      }
    }
  }

  // ─────────── BUILD MENU ───────────

  showBuildMenu(row, col) {
    if (this.buildMenu) this.closeBuildMenu();

    const cam = this.cameras.main;
    const screenX = cam.width / 2;
    const screenY = cam.height / 2;

    const overlay = this.add.rectangle(screenX, screenY, cam.width, cam.height, 0x000000, 0.5)
      .setScrollFactor(0).setDepth(200).setInteractive();
    overlay.on('pointerdown', () => this.closeBuildMenu());

    const panelW = 380;
    const panelH = Math.min(cam.height - 80, 600);
    const panel = this.add.rectangle(screenX, screenY, panelW, panelH, 0xffffff, 0.95)
      .setScrollFactor(0).setDepth(201).setStrokeStyle(3, 0x24a56a);

    const title = this.add.text(screenX, screenY - panelH / 2 + 20, '🏗️ Gebäude bauen', {
      font: 'bold 18px Arial', color: '#333333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);

    // Hinweis, was das Feld selbst bringt (ersetzt den Maus-Hinweis auf dem iPad)
    const landInfo = this.describeLand(this.grid[row][col].landType);
    const subtitle = landInfo ? this.add.text(screenX, screenY - panelH / 2 + 40, `${landInfo} — bleibt beim Bauen erhalten`, {
      font: '11px Arial', color: '#2E7D32'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202) : null;

    // Sort buildings by level, then by price
    const buildingEntries = Object.entries(BUILDING_CONFIG)
      .filter(([k, c]) => k !== 'farmhouse' && !c.isResearch && !c.isService)
      .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].price - b[1].price);

    // Scrollable list
    const listTop = screenY - panelH / 2 + (subtitle ? 58 : 48);
    const listBottom = screenY + panelH / 2 - 45;
    const listH = listBottom - listTop;
    const itemH = 38;
    const totalH = buildingEntries.length * itemH;
    const items = [];

    // Scroll state
    this._buildMenuScroll = 0;
    const maxScroll = Math.max(0, totalH - listH);

    const renderList = () => {
      items.forEach(o => o.destroy());
      items.length = 0;
      const scrollY = this._buildMenuScroll;
      let yPos = listTop - scrollY;

      for (const [key, config] of buildingEntries) {
        if (yPos + itemH < listTop || yPos > listBottom) { yPos += itemH; continue; }

        const locked = G.level < config.minLevel;
        const canAfford = G.money >= config.price;

        // Line 1: emoji + name + price
        let label, detail;
        if (locked) {
          label = `🔒 ${config.name}`;
          detail = `Ab Level ${config.minLevel}`;
        } else {
          label = `${config.emoji} ${config.name} — ${config.price}€`;
          const parts = [];
          if (config.cap > 0) parts.push(`${config.cap} Plätze`);
          if (config.buildDays > 0) parts.push(`${config.buildDays}T Bauzeit`);
          if (config.isRiding) parts.push(`+${config.incomePerHorse}€/Pferd`);
          detail = parts.join(' · ') || 'Sofort nutzbar';
        }

        const text = this.add.text(screenX - panelW / 2 + 15, yPos + 2, label, {
          font: `${locked ? '' : 'bold '}12px Arial`,
          color: locked ? '#999' : (canAfford ? '#333' : '#996600'),
          backgroundColor: locked ? '#e8e8e8' : '#f0f0f0',
          padding: { x: 8, y: 3 },
          fixedWidth: panelW - 30,
        }).setScrollFactor(0).setDepth(202);
        items.push(text);

        const detailText = this.add.text(screenX - panelW / 2 + 25, yPos + 21, detail, {
          font: '10px Arial', color: locked ? '#aaa' : '#666'
        }).setScrollFactor(0).setDepth(202);
        items.push(detailText);

        if (!locked) {
          text.setInteractive({ useHandCursor: true });
          const capturedKey = key;
          text.on('pointerdown', () => {
            if (G.money < config.price) {
              this.showToast(`💸 ${config.name} kostet ${config.price}€ — du hast ${Math.round(G.money)}€`);
              return;
            }
            this.closeBuildMenu();
            G.money -= config.price;
            this.buildingSystem.buildMode = { key: capturedKey };
            this.buildingSystem.placeBuilding(row, col);
            this.updateHUD();
          });
          text.on('pointerover', () => text.setBackgroundColor('#e0ffe0'));
          text.on('pointerout', () => text.setBackgroundColor('#f0f0f0'));
        }

        yPos += itemH;
      }
    };

    renderList();

    // Scroll buttons if needed
    if (maxScroll > 0) {
      const scrollUp = this.add.text(screenX + panelW / 2 - 35, listTop, '▲', {
        font: 'bold 16px Arial', color: '#666', backgroundColor: '#eee', padding: { x: 6, y: 2 }
      }).setScrollFactor(0).setDepth(203).setInteractive({ useHandCursor: true });
      scrollUp.on('pointerdown', () => {
        this._buildMenuScroll = Math.max(0, this._buildMenuScroll - itemH * 3);
        renderList();
      });
      items.push(scrollUp);

      const scrollDown = this.add.text(screenX + panelW / 2 - 35, listBottom - 22, '▼', {
        font: 'bold 16px Arial', color: '#666', backgroundColor: '#eee', padding: { x: 6, y: 2 }
      }).setScrollFactor(0).setDepth(203).setInteractive({ useHandCursor: true });
      scrollDown.on('pointerdown', () => {
        this._buildMenuScroll = Math.min(maxScroll, this._buildMenuScroll + itemH * 3);
        renderList();
      });
      items.push(scrollDown);
    }

    const cancelBtn = this.add.text(screenX, screenY + panelH / 2 - 22, '❌ Abbrechen', {
      font: 'bold 14px Arial', color: '#E74C3C', backgroundColor: '#fff0f0', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => this.closeBuildMenu());

    this.buildMenu = { overlay, panel, title, subtitle, items, cancelBtn };
  }

  closeBuildMenu() {
    if (!this.buildMenu) return;
    const { overlay, panel, title, subtitle, items, cancelBtn } = this.buildMenu;
    overlay.destroy();
    panel.destroy();
    title.destroy();
    if (subtitle) subtitle.destroy();
    items.forEach(o => o.destroy());
    cancelBtn.destroy();
    this.buildMenu = null;
    this._buildMenuScroll = 0;
  }

  // ─────────── LAND BUY MENU ───────────

  showLandBuyMenu(row, col) {
    const cam = this.cameras.main;
    const w = cam.width, h = cam.height;

    if (this._landMenu) this._landMenu.forEach(it => it.destroy());
    const fixedItems = []; // overlay, panel, title, close — not re-rendered
    const listItems = []; // scrollable entries

    const overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.5)
      .setScrollFactor(0).setDepth(200).setInteractive();
    overlay.on('pointerdown', () => { fixedItems.forEach(it => it.destroy()); listItems.forEach(it => it.destroy()); this._landMenu = null; });
    fixedItems.push(overlay);

    const pw = 400, ph = Math.min(h - 80, 550);
    const panel = this.add.rectangle(w / 2, h / 2, pw, ph, 0xffffff, 0.95)
      .setScrollFactor(0).setDepth(201).setStrokeStyle(3, 0x24a56a);
    fixedItems.push(panel);

    const title = this.add.text(w / 2, h / 2 - ph / 2 + 20, '🗺️ Land erweitern & gestalten', {
      font: 'bold 18px Arial', color: '#333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    fixedItems.push(title);

    // Sort by level, then price
    const landEntries = Object.entries(LAND_CONFIG)
      .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].price - b[1].price);

    const listTop = h / 2 - ph / 2 + 48;
    const listBottom = h / 2 + ph / 2 - 40;
    const itemH = 44;
    const totalH = landEntries.length * itemH;
    this._landMenuScroll = 0;
    const maxScroll = Math.max(0, totalH - (listBottom - listTop));

    const renderList = () => {
      listItems.forEach(it => it.destroy());
      listItems.length = 0;
      const scrollY = this._landMenuScroll;
      let yPos = listTop - scrollY;

      for (const [key, land] of landEntries) {
        if (yPos + itemH < listTop || yPos > listBottom) { yPos += itemH; continue; }

        const locked = G.level < land.minLevel;
        const hasPrereq = this.economySystem.hasLandRequirement(land.requires);
        const canAfford = G.money >= land.price;

        if (locked) {
          const t = this.add.text(w / 2 - pw / 2 + 15, yPos + 4,
            `🔒 ${land.emoji} ${land.name} — ab Level ${land.minLevel}`, {
            font: '12px Arial', color: '#aaa', fixedWidth: pw - 30
          }).setScrollFactor(0).setDepth(202);
          listItems.push(t);
          yPos += itemH;
          continue;
        }

        if (!hasPrereq) {
          const t = this.add.text(w / 2 - pw / 2 + 15, yPos + 2,
            `⚠️ ${land.emoji} ${land.name} — braucht ${BUILDING_CONFIG[land.requires]?.name || land.requires}`, {
            font: '12px Arial', color: '#FF6B35'
          }).setScrollFactor(0).setDepth(202);
          const d = this.add.text(w / 2 - pw / 2 + 25, yPos + 20, `${land.price}€ · ${land.desc}`, {
            font: '10px Arial', color: '#999'
          }).setScrollFactor(0).setDepth(202);
          listItems.push(t, d);
          yPos += itemH;
          continue;
        }

        // Available land
        const btn = this.add.text(w / 2 - pw / 2 + 15, yPos + 2,
          `${land.emoji} ${land.name} — ${land.price}€`, {
          font: 'bold 12px Arial', color: '#fff',
          backgroundColor: canAfford ? '#24a56a' : '#aaa',
          padding: { x: 8, y: 3 }, fixedWidth: pw - 30
        }).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
        listItems.push(btn);

        // Rich description
        let descStr = land.desc;
        if (!canAfford) descStr += ` (hast ${Math.round(G.money)}€)`;
        const desc = this.add.text(w / 2 - pw / 2 + 25, yPos + 24, descStr, {
          font: '10px Arial', color: canAfford ? '#666' : '#CC6600'
        }).setScrollFactor(0).setDepth(202);
        listItems.push(desc);

        const capturedKey = key;
        btn.on('pointerdown', () => {
          if (G.money < LAND_CONFIG[capturedKey].price) {
            this.showToast(`💸 ${LAND_CONFIG[capturedKey].name} kostet ${LAND_CONFIG[capturedKey].price}€`);
            return;
          }
          G.money -= LAND_CONFIG[capturedKey].price;
          this.progressionSystem.earnXP(LAND_CONFIG[capturedKey].price);
          this.grid[row][col].type = 'empty';
          this.grid[row][col].landType = capturedKey;
          fixedItems.forEach(it => it.destroy());
          listItems.forEach(it => it.destroy());
          this._landMenu = null;
          if (this.grid[row][col].baseTile) this.grid[row][col].baseTile.destroy();
          this.grid[row][col].baseTile = null;
          this.renderUnlockedTile(row, col);
          this.showToast(`🗺️ ${LAND_CONFIG[capturedKey].name} gekauft!`);
          const uiScene = this.scene.get('UIScene');
          if (uiScene) uiScene.updateAll();
        });
        btn.on('pointerover', () => { if (canAfford) btn.setBackgroundColor('#2ecc71'); });
        btn.on('pointerout', () => { btn.setBackgroundColor(canAfford ? '#24a56a' : '#aaa'); });

        yPos += itemH;
      }
    };

    renderList();

    // Scroll buttons
    if (maxScroll > 0) {
      const scrollUp = this.add.text(w / 2 + pw / 2 - 35, listTop, '▲', {
        font: 'bold 16px Arial', color: '#666', backgroundColor: '#eee', padding: { x: 6, y: 2 }
      }).setScrollFactor(0).setDepth(203).setInteractive({ useHandCursor: true });
      scrollUp.on('pointerdown', () => {
        this._landMenuScroll = Math.max(0, this._landMenuScroll - itemH * 3);
        renderList();
      });
      fixedItems.push(scrollUp);

      const scrollDown = this.add.text(w / 2 + pw / 2 - 35, listBottom - 22, '▼', {
        font: 'bold 16px Arial', color: '#666', backgroundColor: '#eee', padding: { x: 6, y: 2 }
      }).setScrollFactor(0).setDepth(203).setInteractive({ useHandCursor: true });
      scrollDown.on('pointerdown', () => {
        this._landMenuScroll = Math.min(maxScroll, this._landMenuScroll + itemH * 3);
        renderList();
      });
      fixedItems.push(scrollDown);
    }

    const closeBtn = this.add.text(w / 2, h / 2 + ph / 2 - 20, '❌ Schließen', {
      font: 'bold 13px Arial', color: '#E74C3C', backgroundColor: '#fff0f0', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => { fixedItems.forEach(it => it.destroy()); listItems.forEach(it => it.destroy()); this._landMenu = null; });
    fixedItems.push(closeBtn);

    this._landMenu = [...fixedItems, ...listItems];
  }

  // Re-create base tile after unlocking a locked cell
  renderUnlockedTile(row, col) {
    const offsetX = 50;
    const offsetY = 50;
    const x = offsetX + col * this.TILE_WIDTH;
    const y = offsetY + row * this.TILE_HEIGHT;
    const cx = x + this.TILE_WIDTH / 2;
    const cy = y + this.TILE_HEIGHT / 2;
    const cell = this.grid[row][col];

    // Destroy old sprites (lock icon etc.)
    this.clearTileSprites(row, col);

    const tile = this.add.rectangle(cx, cy,
      this.TILE_WIDTH - 4, this.TILE_HEIGHT - 4,
      0x7BC67E
    );
    tile.setInteractive({ useHandCursor: true });
    tile.on('pointerdown', () => this.onTileClick(row, col));

    // Hover: show tooltip for special land
    const capturedRow = row, capturedCol = col;
    tile.on('pointerover', () => {
      tile.setAlpha(0.85);
      this.showLandTooltip(capturedRow, capturedCol);
    });
    tile.on('pointerout', () => {
      tile.setAlpha(1.0);
      this.hideLandTooltip();
    });

    cell.baseTile = tile;
    this.applyBaseTileStyle(row, col);
    this.renderTileContent(row, col);
  }

  // ─────────── LAND TOOLTIP ───────────

  showLandTooltip(row, col) {
    this.hideLandTooltip();
    const cell = this.grid[row][col];
    if (!cell || cell.type === 'locked') return;

    const landType = cell.landType || 'gras';
    if (landType === 'gras' && cell.type === 'empty') return; // No tooltip for plain grass

    const landCfg = LAND_CONFIG[landType];
    if (!landCfg || cell.type !== 'empty') return; // Only for empty land tiles

    const offsetX = 50;
    const offsetY = 50;
    const x = offsetX + col * this.TILE_WIDTH + this.TILE_WIDTH / 2;
    const y = offsetY + row * this.TILE_HEIGHT - 8;

    const info = this.describeLand(landType, '\n');

    this._landTooltip = this.add.text(x, y, info, {
      font: 'bold 11px Arial', color: '#fff',
      backgroundColor: '#333333dd', padding: { x: 8, y: 5 },
      align: 'center', lineSpacing: 2
    }).setOrigin(0.5, 1).setDepth(300);
  }

  // Kurzer Text, was ein Feld pro Tag bringt (leer bei normaler Wiese)
  describeLand(landType, sep = ': ') {
    const cfg = LAND_CONFIG[landType];
    if (!cfg || !landType || landType === 'gras') return '';
    const parts = [];
    if (cfg.income > 0) parts.push(`+${cfg.income}€ pro Tag`);
    if (cfg.produces) {
      for (const [food, amount] of Object.entries(cfg.produces)) {
        const fc = FOOD_CONFIG[food];
        parts.push(`+${amount} ${fc?.emoji || ''} ${fc?.name || food} pro Tag`);
      }
    }
    const joiner = sep === '\n' ? '\n' : ', ';
    return `${cfg.emoji} ${cfg.name}${parts.length ? sep + parts.join(joiner) : ''}`;
  }

  hideLandTooltip() {
    if (this._landTooltip) {
      this._landTooltip.destroy();
      this._landTooltip = null;
    }
  }

  // ─────────── ANIMAL SHOP ───────────

  showAnimalShop() {
    if (this.shopMenu) this.closeShopMenu();

    const cam = this.cameras.main;
    const screenX = cam.width / 2;
    const screenY = cam.height / 2;

    const overlay = this.add.rectangle(screenX, screenY, cam.width, cam.height, 0x000000, 0.5)
      .setScrollFactor(0).setDepth(200).setInteractive();
    overlay.on('pointerdown', () => this.closeShopMenu());

    const panelW = 380;
    const panelH = Math.min(cam.height - 80, 560);
    const panel = this.add.rectangle(screenX, screenY, panelW, panelH, 0xffffff, 0.95)
      .setScrollFactor(0).setDepth(201).setStrokeStyle(3, 0x24a56a);

    const title = this.add.text(screenX, screenY - panelH / 2 + 20, '🐾 Tier kaufen', {
      font: 'bold 18px Arial', color: '#333333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);

    // Sort by level
    const animalEntries = Object.entries(ANIMAL_CONFIG)
      .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].buyCost - b[1].buyCost);

    const items = [];
    const listTop = screenY - panelH / 2 + 48;
    const listBottom = screenY + panelH / 2 - 40;
    const listH = listBottom - listTop;
    const itemH = 36;
    const totalH = animalEntries.length * itemH;
    this._animalShopScroll = 0;
    const maxScroll = Math.max(0, totalH - listH);

    const renderList = () => {
      items.forEach(o => o.destroy());
      items.length = 0;
      const scrollY = this._animalShopScroll;
      let yPos = listTop - scrollY;

      for (const [type, cfg] of animalEntries) {
        if (yPos + itemH < listTop || yPos > listBottom) { yPos += itemH; continue; }

        const locked = G.level < cfg.minLevel;
        const canAfford = G.money >= cfg.buyCost;

        // Count owned + find stall with space
        const owned = G.animals.filter(a => a.type === type).length;
        const hasStall = this.grid.flat().some(c =>
          c.building && !c.building.constructing &&
          BUILDING_CONFIG[c.building.key]?.types.includes(type) &&
          !BUILDING_CONFIG[c.building.key]?.isRiding
        );

        if (locked) {
          const row = this.add.text(screenX - panelW / 2 + 15, yPos + 4,
            `🔒 ${cfg.emoji} ${cfg.name} — ab Level ${cfg.minLevel}`, {
            font: '12px Arial', color: '#999', backgroundColor: '#e8e8e8',
            padding: { x: 6, y: 4 }, fixedWidth: panelW - 30
          }).setScrollFactor(0).setDepth(202);
          items.push(row);
          yPos += itemH;
          continue;
        }

        // Info: price + owned count + stall warning
        let info = `${cfg.buyCost}€`;
        if (owned > 0) info += ` · ${owned} vorhanden`;
        if (!hasStall) info += ' · ⚠️ kein Stall!';

        const row = this.add.text(screenX - panelW / 2 + 15, yPos + 2,
          `${cfg.emoji} ${cfg.name}`, {
          font: 'bold 12px Arial', color: canAfford ? '#333' : '#996600',
          backgroundColor: '#f5f5f5', padding: { x: 6, y: 2 }
        }).setScrollFactor(0).setDepth(202);
        items.push(row);

        const infoText = this.add.text(screenX - panelW / 2 + 100, yPos + 4, info, {
          font: '10px Arial', color: hasStall ? '#666' : '#CC6600'
        }).setScrollFactor(0).setDepth(202);
        items.push(infoText);

        const capturedType = type;
        const btnM = this.add.text(screenX + panelW / 2 - 75, yPos + 2, '♂', {
          font: 'bold 14px Arial', color: '#1565C0', backgroundColor: '#e3f2fd', padding: { x: 8, y: 3 }
        }).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
        btnM.on('pointerdown', () => {
          this.animalSystem.buyAnimal(capturedType, 'm');
          this.closeShopMenu();
          this.showAnimalShop();
          this.updateHUD();
        });
        items.push(btnM);

        const btnF = this.add.text(screenX + panelW / 2 - 40, yPos + 2, '♀', {
          font: 'bold 14px Arial', color: '#E91E63', backgroundColor: '#fce4ec', padding: { x: 8, y: 3 }
        }).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
        btnF.on('pointerdown', () => {
          this.animalSystem.buyAnimal(capturedType, 'f');
          this.closeShopMenu();
          this.showAnimalShop();
          this.updateHUD();
        });
        items.push(btnF);

        yPos += itemH;
      }
    };

    renderList();

    // Scroll buttons
    if (maxScroll > 0) {
      const scrollUp = this.add.text(screenX + panelW / 2 - 35, listTop, '▲', {
        font: 'bold 16px Arial', color: '#666', backgroundColor: '#eee', padding: { x: 6, y: 2 }
      }).setScrollFactor(0).setDepth(203).setInteractive({ useHandCursor: true });
      scrollUp.on('pointerdown', () => {
        this._animalShopScroll = Math.max(0, this._animalShopScroll - itemH * 3);
        renderList();
      });
      items.push(scrollUp);

      const scrollDown = this.add.text(screenX + panelW / 2 - 35, listBottom - 22, '▼', {
        font: 'bold 16px Arial', color: '#666', backgroundColor: '#eee', padding: { x: 6, y: 2 }
      }).setScrollFactor(0).setDepth(203).setInteractive({ useHandCursor: true });
      scrollDown.on('pointerdown', () => {
        this._animalShopScroll = Math.min(maxScroll, this._animalShopScroll + itemH * 3);
        renderList();
      });
      items.push(scrollDown);
    }

    const cancelBtn = this.add.text(screenX, screenY + panelH / 2 - 20, '❌ Schließen', {
      font: 'bold 14px Arial', color: '#E74C3C', backgroundColor: '#fff0f0', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => this.closeShopMenu());

    this.shopMenu = { overlay, panel, title, items, cancelBtn };
  }

  closeShopMenu() {
    if (!this.shopMenu) return;
    const { overlay, panel, title, items, cancelBtn } = this.shopMenu;
    overlay.destroy();
    panel.destroy();
    title.destroy();
    items.forEach(i => i.destroy());
    cancelBtn.destroy();
    this.shopMenu = null;
    this._animalShopScroll = 0;
  }

  // ─────────── BUILDING INFO ───────────

  showBuildingInfo(row, col) {
    showBuildingDetailPanel(this, row, col);
  }

  // ─────────── HIGHLIGHTS ───────────

  highlightAvailableTiles() {
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        if (this.grid[r][c].type === 'empty' && this.grid[r][c].baseTile) {
          this.grid[r][c].baseTile.setStrokeStyle(3, 0x24a56a);
          this.grid[r][c].baseTile.setAlpha(0.8);
        }
      }
    }
  }

  highlightMoveTargets(srcRow, srcCol) {
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        const cell = this.grid[r][c];
        const tile = cell.baseTile;
        if (!tile) continue;
        if (cell.type === 'locked') continue; // skip locked tiles

        if (r === srcRow && c === srcCol) {
          tile.setStrokeStyle(3, 0x4C97FF); // source = blue
        } else if (cell.type === 'empty') {
          tile.setStrokeStyle(3, 0x24a56a);  // empty = green
        } else {
          tile.setStrokeStyle(3, 0xFF6B35);  // occupied = orange (swap)
        }
      }
    }
  }

  clearHighlights() {
    this.applyAllTileStyles();
  }

  // ─────────── TOAST (stacking, max 3) ───────────

  showToast(message) {
    const cam = this.cameras.main;
    const yBase = 70;
    const yOffset = this._toasts.length * 30;

    const toast = this.add.text(cam.width / 2, yBase + yOffset, message, {
      font: 'bold 14px Arial',
      color: '#ffffff',
      backgroundColor: '#000000cc',
      padding: { x: 14, y: 6 }
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(300).setAlpha(0);

    this._toasts.push(toast);

    // Einblenden
    this.tweens.add({
      targets: toast,
      alpha: 1,
      y: toast.y - 5,
      duration: 200,
    });

    // Ausblenden nach 2.5 Sekunden
    this.tweens.add({
      targets: toast,
      alpha: 0,
      y: toast.y - 20,
      delay: 2500,
      duration: 400,
      onComplete: () => {
        this._toasts = this._toasts.filter(t => t !== toast);
        toast.destroy();
      }
    });

    // Max 3 Toasts
    if (this._toasts.length > 3) {
      const old = this._toasts.shift();
      if (old) {
        this.tweens.killTweensOf(old);
        if (old.destroy) old.destroy();
      }
    }
  }

  // ─────────── GAME LOOP ───────────

  update(time, delta) {
    // Heart particles for happy/pregnant animals (throttled)
    if (!this._lastHeartCheck || time - this._lastHeartCheck > 200) {
      this._lastHeartCheck = time;
      for (const [id, sprite] of Object.entries(this._animalSprites)) {
        if (!sprite || !sprite.active) { delete this._animalSprites[id]; continue; }
        const animal = G.animals.find(a => a.id == id);
        if (!animal) { delete this._animalSprites[id]; continue; }
        if (animal.happy > 80 && Math.random() < 0.015) {
          const heart = this.add.text(sprite.x + randInt(-10, 10), sprite.y - 10, '❤️', {
            font: '10px Arial'
          }).setDepth(200);
          this.tweens.add({
            targets: heart, y: heart.y - 25, alpha: 0, scale: 0.5,
            duration: 1500, onComplete: () => heart.destroy()
          });
        }
        if (animal.pregnant && Math.random() < 0.02) {
          const heart = this.add.text(sprite.x, sprite.y - 15, '💕', {
            font: '12px Arial'
          }).setDepth(200);
          this.tweens.add({
            targets: heart, y: heart.y - 20, alpha: 0,
            duration: 1200, onComplete: () => heart.destroy()
          });
        }
      }
    }
  }
}
