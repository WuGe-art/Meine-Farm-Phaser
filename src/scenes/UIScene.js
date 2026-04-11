/* ══════════════════════════════════════
   UIScene — HUD Overlay
   Läuft parallel zur FarmScene
   iPad-kompatibel mit Safe Area
   ══════════════════════════════════════ */

class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
  }

  create() {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.farmScene = this.scene.get('FarmScene');

    // ─── OBERE STATUSLEISTE ───
    this.topBar = this.add.rectangle(w / 2, 0, w, 56, 0xFF6B35, 0.92).setOrigin(0.5, 0);

    // LINKS: Farm-Name (clickable)
    this.farmNameText = this.add.text(15, 12, '', {
      font: 'bold 16px Arial', color: '#FFD700'
    }).setInteractive({ useHandCursor: true });
    this.farmNameText.on('pointerdown', () => {
      const newName = window.prompt('Farm umbenennen:', G._farmName || 'Meine Farm');
      if (newName !== null && newName.trim()) {
        G._farmName = newName.trim();
        this.updateAll();
      }
    });

    this.moneyText = this.add.text(15, 32, '', {
      font: 'bold 18px Arial', color: '#ffffff'
    });

    this.dayText = this.add.text(160, 32, '', {
      font: 'bold 14px Arial', color: '#ffffff'
    });

    this.seasonText = this.add.text(280, 32, '', {
      font: '13px Arial', color: '#FFE0B2'
    });

    this.weatherText = this.add.text(420, 12, '', {
      font: '13px Arial', color: '#ffffff'
    });

    this.levelText = this.add.text(160, 12, '', {
      font: 'bold 13px Arial', color: '#FFE0B2'
    });

    this.animalText = this.add.text(240, 12, '', {
      font: '13px Arial', color: '#FFE0B2'
    });

    this.familyText = this.add.text(340, 12, '', {
      font: '13px Arial', color: '#FFE0B2'
    });

    this.resourceText = this.add.text(420, 32, '', {
      font: '13px Arial', color: '#FFE0B2'
    });

    // RECHTS: Buttons — von rechts nach links mit festem Abstand
    const btnY = 25;

    this.nextDayBtn = this.add.text(w - 15, btnY, '🌅 Nächster Tag', {
      font: 'bold 14px Arial', color: '#fff',
      backgroundColor: '#C04010', padding: { x: 12, y: 8 }
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

    this.nextDayBtn.on('pointerdown', () => {
      this.farmScene.nextDay();
      this.updateAll();
    });
    this.nextDayBtn.on('pointerover', () => this.nextDayBtn.setAlpha(0.85));
    this.nextDayBtn.on('pointerout', () => this.nextDayBtn.setAlpha(1));

    // Berechne Position links vom "Nächster Tag" Button
    const nextDayRight = 15;
    const nextDayWidth = this.nextDayBtn.width + 10;

    this.menuBtn = this.add.text(w - nextDayRight - nextDayWidth, btnY, '🏠', {
      font: '18px Arial', color: '#fff',
      backgroundColor: '#00000044', padding: { x: 6, y: 4 }
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    this.menuBtn.on('pointerdown', () => {
      SaveManager.autoSave(this.farmScene.grid);
      this.scene.stop('ShopScene');
      this.scene.stop('FarmScene');
      this.scene.stop('UIScene');
      this.scene.start('MenuScene');
    });

    const menuWidth = this.menuBtn.width + 8;

    this.saveBtn = this.add.text(w - nextDayRight - nextDayWidth - menuWidth, btnY, '💾', {
      font: '18px Arial', color: '#fff',
      backgroundColor: '#00000044', padding: { x: 6, y: 4 }
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    this.saveBtn.on('pointerdown', () => {
      this.farmScene.manualSave();
    });

    // ─── UNTERE AKTIONSLEISTE (iPad-safe) ───
    const safeBottom = 18;
    const barHeight = 48;
    const barY = h - safeBottom - barHeight / 2;

    this.bottomBar = this.add.rectangle(w / 2, barY, w, barHeight, 0x000000, 0.5)
      .setOrigin(0.5, 0.5);

    const actions = [
      { label: '🌿', text: 'Füttern',  cb: () => { this.farmScene.animalSystem.feedAll(); this.updateAll(); } },
      { label: '💕', text: 'Züchten',   cb: () => { this.farmScene.animalSystem.breedAll(); } },
      { label: '💰', text: 'Babys',     cb: () => { this.farmScene.animalSystem.sellBabies(); this.updateAll(); } },
      { label: '💰', text: 'Alte',      cb: () => { this.farmScene.animalSystem.sellOld(); this.updateAll(); } },
      { label: '📦', text: 'Verkauf',   cb: () => { this.farmScene.animalSystem.sellAllProducts(); this.updateAll(); } },
      { label: '🛒', text: 'Futter',    cb: () => { if (typeof showFoodShop === 'function') showFoodShop(this.farmScene); else this.farmScene.economySystem.buyAllFood(); this.updateAll(); } },
      { label: '🐾', text: 'Tier',      cb: () => { this.farmScene.showAnimalShop(); } },
      { label: '📊', text: 'Menü',      cb: () => { this.scene.launch('ShopScene', { tab: 'overview' }); } },
    ];

    if (w < 700) {
      // Schmal (iPad Portrait / iPhone) → 2 Reihen à 4 Buttons
      const doubleBarH = barHeight + 24;
      this.bottomBar.setSize(w, doubleBarH);
      this.bottomBar.setY(h - safeBottom - doubleBarH / 2);

      const row1 = actions.slice(0, 4);
      const row2 = actions.slice(4);
      const rowSpacing = w / 4;
      const row1Y = h - safeBottom - doubleBarH + 16;
      const row2Y = row1Y + 28;

      row1.forEach((a, i) => {
        const bx = rowSpacing / 2 + i * rowSpacing;
        this.add.text(bx, row1Y, `${a.label} ${a.text}`, {
          font: 'bold 11px Arial', color: '#fff'
        }).setOrigin(0.5);
        const hit = this.add.rectangle(bx, row1Y, rowSpacing - 2, 26, 0xffffff, 0.001)
          .setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => {
          hit.setFillStyle(0xffffff, 0.2);
          this.time.delayedCall(150, () => hit.setFillStyle(0xffffff, 0.001));
          a.cb();
        });
      });

      row2.forEach((a, i) => {
        const bx = rowSpacing / 2 + i * rowSpacing;
        this.add.text(bx, row2Y, `${a.label} ${a.text}`, {
          font: 'bold 11px Arial', color: '#fff'
        }).setOrigin(0.5);
        const hit = this.add.rectangle(bx, row2Y, rowSpacing - 2, 26, 0xffffff, 0.001)
          .setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => {
          hit.setFillStyle(0xffffff, 0.2);
          this.time.delayedCall(150, () => hit.setFillStyle(0xffffff, 0.001));
          a.cb();
        });
      });
    } else {
      // Breit genug → 1 Reihe mit Emoji + Text
      const btnCount = actions.length;
      const btnSpacing = w / btnCount;

      actions.forEach((a, i) => {
        const bx = btnSpacing / 2 + i * btnSpacing;

        // Emoji oben
        this.add.text(bx, barY - 8, a.label, {
          font: '18px Arial'
        }).setOrigin(0.5);

        // Text unten
        this.add.text(bx, barY + 10, a.text, {
          font: 'bold 9px Arial', color: '#ffffff'
        }).setOrigin(0.5);

        // Klickbare Fläche (fast unsichtbar, über Emoji + Text)
        const hitArea = this.add.rectangle(bx, barY, btnSpacing - 2, barHeight, 0xffffff, 0.001)
          .setInteractive({ useHandCursor: true });

        hitArea.on('pointerdown', () => {
          hitArea.setFillStyle(0xffffff, 0.2);
          this.time.delayedCall(150, () => hitArea.setFillStyle(0xffffff, 0.001));
          a.cb();
        });
      });
    }

    // ─── ZOOM CONTROLS (oben links, unter Statusleiste) ───
    const zoomY = 58;
    const zoomStyle = {
      font: 'bold 16px Arial', color: '#333',
      backgroundColor: '#ffffffcc', padding: { x: 8, y: 4 }
    };

    const zoomIn = this.add.text(15, zoomY, '🔍+', zoomStyle)
      .setInteractive({ useHandCursor: true });
    zoomIn.on('pointerdown', () => {
      const cam = this.farmScene.cameras.main;
      cam.zoom = Math.min(3.0, cam.zoom + 0.2);
    });

    const zoomOut = this.add.text(60, zoomY, '🔍−', zoomStyle)
      .setInteractive({ useHandCursor: true });
    zoomOut.on('pointerdown', () => {
      const cam = this.farmScene.cameras.main;
      cam.zoom = Math.max(0.4, cam.zoom - 0.2);
    });

    const zoomReset = this.add.text(105, zoomY, '↺', zoomStyle)
      .setInteractive({ useHandCursor: true });
    zoomReset.on('pointerdown', () => {
      const cam = this.farmScene.cameras.main;
      cam.zoom = 1.0;
      const grid = this.farmScene;
      const centerX = 50 + (grid.GRID_COLS * grid.TILE_WIDTH) / 2;
      const centerY = 50 + (grid.GRID_ROWS * grid.TILE_HEIGHT) / 2;
      cam.centerOn(centerX, centerY);
    });

    // ─── KEYBOARD SHORTCUTS (nur Desktop) ───
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-SPACE', () => {
        this.farmScene.nextDay();
        this.updateAll();
      });
      this.input.keyboard.on('keydown-F', () => {
        this.farmScene.animalSystem.feedAll();
        this.updateAll();
      });
      this.input.keyboard.on('keydown-B', () => {
        this.farmScene.animalSystem.breedAll();
      });
      this.input.keyboard.on('keydown-S', () => {
        this.farmScene.manualSave();
      });
    }

    // Initial Update
    this.updateAll();
  }

  updateAll() {
    // Farm-Name
    this.farmNameText.setText(`🌾 ${G._farmName || 'Meine Farm'}`);

    // Geld
    this.moneyText.setText(`💰 ${Math.round(G.money)}€`);

    // Tag
    this.dayText.setText(`📅 Tag ${G.day}`);

    // Jahreszeit & Wetter
    const ws = this.farmScene.weatherSystem;
    if (ws) {
      const sc = ws.getSeasonConfig();
      this.seasonText.setText(`${sc.emoji} ${sc.name} (${ws.getSeasonDay()}/${DAYS_PER_SEASON})`);

      const wt = WEATHER_TYPES[G.weather] || WEATHER_TYPES.sonnig;
      let weatherStr = `${wt.emoji} ${wt.name}`;
      if (G.weatherForecast && G.weatherForecast.length > 0) {
        const forecastIcons = G.weatherForecast.map(w => (WEATHER_TYPES[w] || WEATHER_TYPES.sonnig).emoji).join('');
        weatherStr += `  ▸${forecastIcons}`;
      }
      this.weatherText.setText(weatherStr);
    }

    // Level-Badge
    const prog = this.farmScene.progressionSystem;
    if (prog) {
      const lvl = prog.getLevelInfo();
      this.levelText.setText(lvl.badge);
    }

    // Tiere
    this.animalText.setText(`🐾 ${G.animals.length} Tiere`);

    // Familie
    if (G.family) {
      const emoji = G.family.hunger > 60 ? '😊' : G.family.hunger > 30 ? '😐' : '😢';
      this.familyText.setText(`🍽️ ${emoji} ${G.family.hunger}%`);
    }

    // Ressourcen
    const food = Object.entries(G.food).map(([k, v]) => `${FOOD_CONFIG[k]?.emoji || ''} ${v}`).join('  ');
    const prods = Object.entries(G.products).filter(([k, v]) => v > 0).map(([k, v]) => `${PRODUCT_CONFIG[k]?.emoji || ''} ${v}`).join('  ');
    this.resourceText.setText(`${food}  │  ${prods || 'keine Produkte'}`);
  }
}
