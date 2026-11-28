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
    const topBarH = 60;
    this.topBar = this.add.rectangle(w / 2, 0, w, topBarH, 0xFF6B35, 0.92).setOrigin(0.5, 0);

    // LINKS: Farm-Name (clickable)
    this.farmNameText = this.add.text(15, 6, '', {
      font: 'bold 19px Arial', color: '#FFD700'
    }).setInteractive({ useHandCursor: true });
    this.farmNameText.on('pointerdown', () => {
      const newName = askText('Farm umbenennen:', G._farmName || 'Meine Farm');
      if (newName !== null && newName.trim()) {
        G._farmName = newName.trim();
        this.updateAll();
      }
    });

    this.moneyText = this.add.text(15, 32, '', {
      font: 'bold 21px Arial', color: '#ffffff'
    });

    this.dayText = this.add.text(200, 32, '', {
      font: 'bold 16px Arial', color: '#ffffff'
    });

    this.seasonText = this.add.text(340, 32, '', {
      font: '15px Arial', color: '#FFE0B2'
    });

    this.weatherText = this.add.text(520, 6, '', {
      font: '15px Arial', color: '#ffffff'
    });

    this.levelText = this.add.text(200, 6, '', {
      font: 'bold 15px Arial', color: '#FFE0B2'
    });

    this.animalText = this.add.text(310, 6, '', {
      font: '15px Arial', color: '#FFE0B2'
    });

    this.resourceText = this.add.text(520, 32, '', {
      font: '15px Arial', color: '#FFE0B2'
    });

    // RECHTS: Buttons — von rechts nach links mit festem Abstand
    const btnY = 22;

    this.nextDayBtn = this.add.text(w - 15, btnY, '🌅 Nächster Tag', {
      font: 'bold 16px Arial', color: '#fff',
      backgroundColor: '#C04010', padding: { x: 14, y: 8 }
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
      font: '20px Arial', color: '#fff',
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
      font: '20px Arial', color: '#fff',
      backgroundColor: '#00000044', padding: { x: 6, y: 4 }
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
    this.saveBtn.on('pointerdown', () => {
      this.farmScene.manualSave();
    });

    // ─── UNTERE AKTIONSLEISTE (iPad-safe, bullet-proof) ───
    const bottomY = h - 30;

    console.log('UIScene dimensions:', w, h, 'Bottom bar Y:', bottomY);

    this.bottomBar = this.add.rectangle(w / 2, bottomY, w, 50, 0x222222, 0.85);

    const actions = [
      { emoji: '🌿', text: 'Füttern',  cb: () => { this.farmScene.animalSystem?.feedAll(); this.updateAll(); } },
      { emoji: '💕', text: 'Züchten',   cb: () => { this.farmScene.animalSystem?.breedAll(); } },
      { emoji: '💰', text: 'Babys',     cb: () => { this.farmScene.animalSystem?.sellBabies(); this.updateAll(); } },
      { emoji: '💰', text: 'Alte',      cb: () => { this.farmScene.animalSystem?.sellOld(); this.updateAll(); } },
      { emoji: '📦', text: 'Verkauf',   cb: () => { if (typeof showProductSellMenu === 'function') showProductSellMenu(this.farmScene); else { this.farmScene.animalSystem?.sellAllProducts(); this.updateAll(); } } },
      { emoji: '🛒', text: 'Futter',    cb: () => { if (typeof showFoodShop === 'function') showFoodShop(this.farmScene); else this.farmScene.economySystem?.buyAllFood(); this.updateAll(); } },
      { emoji: '🐾', text: 'Tier',      cb: () => { this.farmScene.showAnimalShop?.(); } },
      { emoji: '📊', text: 'Menü',      cb: () => { this.scene.launch('ShopScene', { tab: 'overview' }); } },
    ];

    const spacing = w / actions.length;

    actions.forEach((a, i) => {
      const bx = spacing / 2 + i * spacing;

      // Emoji + Text als EIN Objekt
      this.add.text(bx, bottomY, `${a.emoji}\n${a.text}`, {
        font: 'bold 13px Arial',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 2,
      }).setOrigin(0.5);

      // Klick-Fläche
      const hit = this.add.rectangle(bx, bottomY, spacing - 2, 50, 0xffffff, 0.001)
        .setInteractive({ useHandCursor: true });

      hit.on('pointerdown', () => {
        hit.setFillStyle(0xffffff, 0.2);
        this.time.delayedCall(200, () => hit.setFillStyle(0xffffff, 0.001));
        try { a.cb(); } catch (e) { console.error('Action error:', e); }
      });
    });

    // ─── ZOOM CONTROLS (oben links, unter Statusleiste) ───
    const zoomY = 68;
    const zoomStyle = {
      font: 'bold 21px Arial', color: '#333',
      backgroundColor: '#ffffffcc', padding: { x: 10, y: 5 }
    };

    const zoomIn = this.add.text(15, zoomY, '🔍+', zoomStyle)
      .setInteractive({ useHandCursor: true });
    zoomIn.on('pointerdown', () => {
      const cam = this.farmScene.cameras.main;
      cam.zoom = Math.min(3.0, cam.zoom + 0.2);
    });

    const zoomOut = this.add.text(75, zoomY, '🔍−', zoomStyle)
      .setInteractive({ useHandCursor: true });
    zoomOut.on('pointerdown', () => {
      const cam = this.farmScene.cameras.main;
      cam.zoom = Math.max(0.4, cam.zoom - 0.2);
    });

    const zoomReset = this.add.text(135, zoomY, '↺', zoomStyle)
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

    // Level-Badge + XP Progress
    const prog = this.farmScene.progressionSystem;
    if (prog) {
      const lvl = prog.getLevelInfo();
      const next = prog.getNextLevel();
      if (next) {
        const xpNeeded = next.xp - G.xp;
        this.levelText.setText(`${lvl.badge} · ${G.xp}/${next.xp} XP (${xpNeeded} fehlen)`);
      } else {
        this.levelText.setText(`${lvl.badge} · ${G.xp} XP (MAX)`);
      }
    }

    // Tiere
    this.animalText.setText(`🐾 ${G.animals.length} Tiere`);

    // Ressourcen
    const food = Object.entries(G.food).map(([k, v]) => `${FOOD_CONFIG[k]?.emoji || ''} ${Math.floor(v)}`).join('  ');
    const prods = Object.entries(G.products).filter(([k, v]) => v > 0).map(([k, v]) => `${PRODUCT_CONFIG[k]?.emoji || ''} ${v}`).join('  ');
    this.resourceText.setText(`${food}  │  ${prods || 'keine Produkte'}`);

    this.layoutTopBar();
  }

  // Texte der Kopfzeile nebeneinander anordnen, damit lange Texte
  // (z. B. der XP-Stand in hohen Leveln) nichts überdecken.
  layoutTopBar() {
    const gap = 24;
    const place = (items, startX) => {
      let x = startX;
      for (const t of items) {
        t.setX(x);
        x += t.width + gap;
      }
      return x;
    };
    const leftEdge = Math.max(this.farmNameText.width, this.moneyText.width) + 15 + gap;
    const startX = Math.max(200, leftEdge);
    place([this.levelText, this.animalText, this.weatherText], startX);
    place([this.dayText, this.seasonText, this.resourceText], startX);
  }
}
