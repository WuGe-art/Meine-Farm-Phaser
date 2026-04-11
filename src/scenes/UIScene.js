/* ══════════════════════════════════════
   UIScene — HUD Overlay
   Läuft parallel zur FarmScene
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

    // ─── UNTERE AKTIONSLEISTE ───
    this.bottomBar = this.add.rectangle(w / 2, h, w, 54, 0x000000, 0.4).setOrigin(0.5, 1);

    const actions = [
      { label: '🌿 Füttern',  cb: () => { this.farmScene.animalSystem.feedAll(); this.updateAll(); } },
      { label: '💕 Züchten',   cb: () => { this.farmScene.animalSystem.breedAll(); } },
      { label: '💰 Babys',     cb: () => { this.farmScene.animalSystem.sellBabies(); this.updateAll(); } },
      { label: '💰 Alte',      cb: () => { this.farmScene.animalSystem.sellOld(); this.updateAll(); } },
      { label: '📦 Verkauf',   cb: () => { this.farmScene.animalSystem.sellAllProducts(); this.updateAll(); } },
      { label: '🛒 Futter',    cb: () => { showFoodShop(this.farmScene); } },
      { label: '🐾 Tier',      cb: () => { this.farmScene.showAnimalShop(); } },
      { label: '📊 Menü',      cb: () => { this.scene.launch('ShopScene', { tab: 'overview' }); } },
    ];

    const totalBtns = actions.length;
    const buttonWidth = Math.floor((w - 20) / totalBtns);
    const btnStartX = 10;
    const btnBottomY = h - 30;

    actions.forEach((a, i) => {
      const btn = this.add.text(btnStartX + i * buttonWidth, btnBottomY, a.label, {
        font: 'bold 11px Arial', color: '#333',
        backgroundColor: '#ffffffdd', padding: { x: 4, y: 6 },
        fixedWidth: buttonWidth - 6,
        align: 'center'
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', a.cb);
      btn.on('pointerover', () => btn.setBackgroundColor('#e0ffe0'));
      btn.on('pointerout', () => btn.setBackgroundColor('#ffffffdd'));
    });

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

    // ─── KEYBOARD SHORTCUTS ───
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
