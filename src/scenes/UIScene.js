/* ══════════════════════════════════════
   UIScene — Bedienung über der Farm

   Läuft parallel zur FarmScene und zoomt nicht mit. Hier leben:
   - Kopfzeile und Aktionsleiste
   - Meldungen (Toasts)
   - alle Fenster (siehe src/ui/)
   iPad-kompatibel mit Safe Area
   ══════════════════════════════════════ */

class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
    this.ready = false;
  }

  create() {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    // Größe der Bedien-Fläche — alle Fenster rechnen hiermit
    this.W = w;
    this.H = h;
    this.farmScene = this.scene.get('FarmScene');
    this.panels = [];
    this.toasts = new UIToasts(this);

    // ─── OBERE STATUSLEISTE ───
    const topBarH = 60;
    // Interaktiv, damit Klicks auf die Leiste nicht die Farm darunter treffen
    this.topBar = this.add.rectangle(w / 2, 0, w, topBarH, 0xFF6B35, 0.92).setOrigin(0.5, 0).setInteractive();

    // LINKS: Farm-Name (clickable)
    this.farmNameText = this.add.text(15, 6, '', {
      font: 'bold 19px Arial', color: '#FFD700'
    });
    uiOnClick(this.farmNameText, () => this.renameFarm());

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
    }).setOrigin(1, 0.5);
    uiOnClick(this.nextDayBtn, () => this.farmScene.nextDay());
    this.nextDayBtn.on('pointerover', () => this.nextDayBtn.setAlpha(0.85));
    this.nextDayBtn.on('pointerout', () => this.nextDayBtn.setAlpha(1));

    // Berechne Position links vom "Nächster Tag" Button
    const nextDayRight = 15;
    const nextDayWidth = this.nextDayBtn.width + 10;

    this.menuBtn = this.add.text(w - nextDayRight - nextDayWidth, btnY, '🏠', {
      font: '20px Arial', color: '#fff',
      backgroundColor: '#00000044', padding: { x: 6, y: 4 }
    }).setOrigin(1, 0.5);
    uiOnClick(this.menuBtn, () => this.backToMenu());

    const menuWidth = this.menuBtn.width + 8;

    this.saveBtn = this.add.text(w - nextDayRight - nextDayWidth - menuWidth, btnY, '💾', {
      font: '20px Arial', color: '#fff',
      backgroundColor: '#00000044', padding: { x: 6, y: 4 }
    }).setOrigin(1, 0.5);
    uiOnClick(this.saveBtn, () => this.farmScene.manualSave());

    // ─── UNTERE AKTIONSLEISTE (iPad-safe) ───
    const bottomY = h - 30;
    this.bottomBar = this.add.rectangle(w / 2, bottomY, w, 50, 0x222222, 0.85).setInteractive();

    const farm = this.farmScene;
    const actions = [
      { emoji: '🌿', text: 'Füttern',  cb: () => farm.animalSystem.feedAll() },
      { emoji: '💕', text: 'Züchten',  cb: () => farm.animalSystem.breedAll() },
      { emoji: '💰', text: 'Babys',    cb: () => farm.animalSystem.sellBabies() },
      { emoji: '💰', text: 'Alte',     cb: () => farm.animalSystem.sellOld() },
      { emoji: '📦', text: 'Verkauf',  cb: () => openSellPanel(farm) },
      { emoji: '🛒', text: 'Futter',   cb: () => openFoodShopPanel(farm) },
      { emoji: '🐾', text: 'Tier',     cb: () => openAnimalShop(farm) },
      { emoji: '📊', text: 'Menü',     cb: () => this.scene.launch('ShopScene', { tab: 'overview' }) },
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
      const hit = this.add.rectangle(bx, bottomY, spacing - 2, 50, 0xffffff, 0.001);
      uiOnClick(hit, () => {
        hit.setFillStyle(0xffffff, 0.2);
        this.time.delayedCall(200, () => hit.setFillStyle(0xffffff, 0.001));
        try { a.cb(); } catch (e) { console.error('Action error:', e); }
        this.updateAll();
      });
    });

    // ─── ZOOM CONTROLS (oben links, unter Statusleiste) ───
    const zoomY = 68;
    const zoomStyle = {
      font: 'bold 21px Arial', color: '#333',
      backgroundColor: '#ffffffcc', padding: { x: 10, y: 5 }
    };

    uiOnClick(this.add.text(15, zoomY, '🔍+', zoomStyle), () => this.farmScene.zoomBy(0.2));
    uiOnClick(this.add.text(75, zoomY, '🔍−', zoomStyle), () => this.farmScene.zoomBy(-0.2));
    uiOnClick(this.add.text(135, zoomY, '↺', zoomStyle), () => this.farmScene.resetCamera());

    // ─── KEYBOARD SHORTCUTS (nur Desktop) ───
    if (this.input.keyboard) {
      const whenFree = fn => () => { if (!this.hasModalPanel()) { fn(); this.updateAll(); } };
      this.input.keyboard.on('keydown-SPACE', whenFree(() => this.farmScene.nextDay()));
      this.input.keyboard.on('keydown-F', whenFree(() => this.farmScene.animalSystem.feedAll()));
      this.input.keyboard.on('keydown-B', whenFree(() => this.farmScene.animalSystem.breedAll()));
      this.input.keyboard.on('keydown-S', whenFree(() => this.farmScene.manualSave()));
      this.input.keyboard.on('keydown-ESC', () => {
        if (this.scene.isActive('ShopScene')) return; // das Menü schließt sich selbst
        if (!this.closeTopPanel()) this.farmScene.cancelModes();
      });
    }

    this.events.once('shutdown', () => {
      this.ready = false;
      this.panels = [];
    });

    this.ready = true;

    // Meldungen, die vor dem Start der Bedienung anfielen (z. B. beim Laden)
    this.farmScene.flushPendingToasts();

    // Initial Update
    this.updateAll();
  }

  // ─── Fenster-Verwaltung (wird von UIPanel aufgerufen) ───
  registerPanel(panel) {
    if (panel.name) {
      const old = this.panels.find(p => p.name === panel.name);
      if (old) old.close();
    }
    this.panels.push(panel);
  }

  unregisterPanel(panel) {
    this.panels = this.panels.filter(p => p !== panel);
  }

  getPanel(name) {
    return this.panels.find(p => p.name === name) || null;
  }

  closePanel(name) {
    const p = this.getPanel(name);
    if (p) p.close();
    return !!p;
  }

  closeAllPanels() {
    for (const p of [...this.panels]) p.close();
  }

  // Schließt das zuletzt geöffnete Fenster. Rückgabe: war eines offen?
  closeTopPanel() {
    const p = this.panels[this.panels.length - 1];
    if (p) p.close();
    return !!p;
  }

  hasModalPanel() {
    return this.panels.some(p => p.modal);
  }

  // ─── Aktionen der Kopfzeile ───
  renameFarm() {
    const newName = askText('Farm umbenennen:', G._farmName || 'Meine Farm');
    if (newName !== null && newName.trim()) {
      G._farmName = newName.trim().slice(0, 40);
      this.updateAll();
    }
  }

  backToMenu() {
    SaveManager.autoSave(this.farmScene.grid);
    this.closeAllPanels();
    this.scene.stop('ShopScene');
    this.scene.stop('FarmScene');
    this.scene.stop('UIScene');
    this.scene.start('MenuScene');
  }

  updateAll() {
    if (!this.ready) return;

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
