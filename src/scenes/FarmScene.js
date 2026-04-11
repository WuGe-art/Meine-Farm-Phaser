/* ══════════════════════════════════════
   FarmScene — Main Farm View
   Grid rendering, camera zoom + pan,
   tile interaction, buildings, build menu,
   animals, HUD, core gameplay
   ══════════════════════════════════════ */

class FarmScene extends Phaser.Scene {
  constructor() {
    super('FarmScene');
    this.GRID_COLS = 8;
    this.GRID_ROWS = 6;
    this.TILE_WIDTH = 128;
    this.TILE_HEIGHT = 128;
    this.grid = [];
    this._didPan = false;
    this._lastPinchDist = null;
    this.buildMenu = null;
    this.shopMenu = null;
    this.longPressTimer = null;
  }

  create() {
    this.buildingSystem = new BuildingSystem(this);
    this.animalSystem = new AnimalSystem(this);
    this.economySystem = new EconomySystem(this);

    this.initGrid();

    // Try to load saved game
    const saved = loadGame();
    if (saved) {
      Object.assign(G, saved.G);
      restoreGrid(saved.grid, this.grid);
      this.showToast('💾 Spiel geladen!');
    }

    this.renderGrid();
    this.setupCamera();
    this.setupInput();
    this.createHUD();
    this.updateHUD();
  }

  // ─────────── GRID ───────────

  initGrid() {
    for (let row = 0; row < this.GRID_ROWS; row++) {
      this.grid[row] = [];
      for (let col = 0; col < this.GRID_COLS; col++) {
        this.grid[row][col] = {
          type: 'empty',
          building: null,
          sprites: {},
          baseTile: null,
        };
      }
    }

    // Farmhaus
    this.grid[1][1].type = 'farmhouse';
    this.grid[1][1].building = { key: 'farmhouse', level: 1 };

    // Start-Ställe (leer)
    this.grid[1][3].type = 'building';
    this.grid[1][3].building = { key: 'huehnerstall', id: 'bldg_1', animals: [], constructing: false, buildDaysLeft: 0 };

    this.grid[2][1].type = 'building';
    this.grid[2][1].building = { key: 'hundehuette', id: 'bldg_2', animals: [], constructing: false, buildDaysLeft: 0 };
  }

  renderGrid() {
    const offsetX = 50;
    const offsetY = 50;

    // Tile color palette for subtle variety
    const grassColors = [0x7BC67E, 0x72BD75, 0x84CF87, 0x6FB86F, 0x7EC87E];

    for (let row = 0; row < this.GRID_ROWS; row++) {
      for (let col = 0; col < this.GRID_COLS; col++) {
        const x = offsetX + col * this.TILE_WIDTH;
        const y = offsetY + row * this.TILE_HEIGHT;
        const cx = x + this.TILE_WIDTH / 2;
        const cy = y + this.TILE_HEIGHT / 2;
        const cell = this.grid[row][col];

        // ─── Base grass tile ───
        const colorIdx = (row * 3 + col * 7) % grassColors.length;
        const tile = this.add.rectangle(cx, cy,
          this.TILE_WIDTH - 4, this.TILE_HEIGHT - 4,
          grassColors[colorIdx]
        );
        tile.setStrokeStyle(2, 0x5AA55D);
        tile.setInteractive({ useHandCursor: true });

        tile.on('pointerdown', () => this.onTileClick(row, col));
        tile.on('pointerover', () => {
          if (!this.buildingSystem.buildMode && !this.buildingSystem.dragBuilding) {
            tile.setAlpha(0.85);
          }
        });
        tile.on('pointerout', () => {
          if (!this.buildingSystem.buildMode && !this.buildingSystem.dragBuilding) {
            tile.setAlpha(1.0);
          }
        });

        cell.baseTile = tile;

        // ─── Render tile content ───
        this.renderTileContent(row, col);
      }
    }

    // Set world bounds for camera
    const worldWidth = offsetX * 2 + this.GRID_COLS * this.TILE_WIDTH;
    const worldHeight = offsetY * 2 + this.GRID_ROWS * this.TILE_HEIGHT;
    this.cameras.main.setBounds(-100, -100, worldWidth + 200, worldHeight + 200);
  }

  // Render (or re-render) the sprites/labels on a single tile
  renderTile(row, col) {
    this.clearTileSprites(row, col);
    this.renderTileContent(row, col);
  }

  renderAllTiles() {
    for (let row = 0; row < this.GRID_ROWS; row++) {
      for (let col = 0; col < this.GRID_COLS; col++) {
        this.renderTile(row, col);
      }
    }
  }

  clearTileSprites(row, col) {
    const cell = this.grid[row][col];
    if (cell.sprites) {
      Object.values(cell.sprites).forEach(s => {
        if (s && s.destroy) s.destroy();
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

    if (cell.type === 'empty') {
      // Subtle grass decoration on some empty tiles
      const seed = (row * 13 + col * 7) % 10;
      if (seed < 4) {
        const decorEmojis = ['🌿', '🌱', '🍀'];
        const emoji = decorEmojis[seed % decorEmojis.length];
        cell.sprites.decor = this.add.text(centerX, centerY, emoji, {
          font: '20px Arial'
        }).setOrigin(0.5).setAlpha(0.3);
      }

    } else if (cell.type === 'farmhouse' || cell.type === 'building') {
      const bldg = cell.building;
      const config = BUILDING_CONFIG[bldg.key];
      if (!config) return;

      // Gebäude-Sprite oder Emoji
      if (config.asset && this.textures.exists(config.asset)) {
        cell.sprites.building = this.add.image(centerX, centerY - 10, config.asset);
        cell.sprites.building.setDisplaySize(this.TILE_WIDTH * 0.85, this.TILE_HEIGHT * 0.7);
        cell.sprites.building.setDepth(5);
      } else {
        cell.sprites.building = this.add.text(centerX, centerY - 10, config.emoji, {
          font: '56px Arial'
        }).setOrigin(0.5).setDepth(5);
      }

      // Name-Label
      cell.sprites.label = this.add.text(centerX, y + this.TILE_HEIGHT - 12, config.name, {
        font: 'bold 11px Arial',
        color: '#333333',
        backgroundColor: '#ffffffcc',
        padding: { x: 4, y: 2 }
      }).setOrigin(0.5).setDepth(10);

      // Kapazitäts-Badge (nur wenn Stall)
      if (config.cap > 0) {
        const animalCount = bldg.animals ? bldg.animals.length : 0;
        const isFull = animalCount >= config.cap;
        cell.sprites.badge = this.add.text(x + this.TILE_WIDTH - 8, y + 8, `${animalCount}/${config.cap}`, {
          font: 'bold 11px Arial',
          color: '#ffffff',
          backgroundColor: isFull ? '#E74C3C' : '#4C97FF',
          padding: { x: 4, y: 2 }
        }).setOrigin(1, 0).setDepth(10);
      }

      // Baustelle-Indikator
      if (bldg.constructing) {
        cell.sprites.constructLabel = this.add.text(centerX, centerY + 20, `🏗️ ${bldg.buildDaysLeft}T`, {
          font: 'bold 12px Arial',
          color: '#6B4A00',
          backgroundColor: '#FFD700cc',
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(10);
      }

      // ─── Tiere auf Gebäude-Tiles anzeigen ───
      if (config.cap > 0 && bldg.animals && bldg.animals.length > 0) {
        const animals = G.animals.filter(a => a.buildingId === bldg.id);
        const show = animals.slice(0, 4);
        const animalStartX = centerX - (show.length - 1) * 12;

        show.forEach((a, i) => {
          const emoji = ANIMAL_CONFIG[a.type]?.emoji || '🐾';
          const aSprite = this.add.text(animalStartX + i * 24, y + this.TILE_HEIGHT - 30, emoji, {
            font: '18px Arial'
          }).setOrigin(0.5).setDepth(8);

          // Idle-Animation: leichtes Wippen
          this.tweens.add({
            targets: aSprite,
            y: aSprite.y - 3,
            duration: 1000 + i * 200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
          });

          cell.sprites['animal_' + i] = aSprite;
        });

        if (animals.length > 4) {
          cell.sprites.moreLabel = this.add.text(centerX + 40, y + this.TILE_HEIGHT - 30, `+${animals.length - 4}`, {
            font: 'bold 11px Arial',
            color: '#555'
          }).setOrigin(0.5).setDepth(8);
        }
      }
    }
  }

  // ─────────── HUD ───────────

  createHUD() {
    const cam = this.cameras.main;

    // ─── Obere Statusleiste ───
    this.hudBg = this.add.rectangle(cam.width / 2, 22, cam.width, 44, 0xFF6B35, 0.9)
      .setScrollFactor(0).setDepth(100);

    this.hudMoney = this.add.text(15, 10, '', {
      font: 'bold 16px Arial', color: '#ffffff'
    }).setScrollFactor(0).setDepth(101);

    this.hudDay = this.add.text(150, 10, '', {
      font: 'bold 14px Arial', color: '#ffffff'
    }).setScrollFactor(0).setDepth(101);

    this.hudLevel = this.add.text(260, 10, '', {
      font: 'bold 14px Arial', color: '#FFE082'
    }).setScrollFactor(0).setDepth(101);

    this.hudAnimals = this.add.text(360, 10, '', {
      font: 'bold 14px Arial', color: '#ffffff'
    }).setScrollFactor(0).setDepth(101);

    this.hudFood = this.add.text(15, 28, '', {
      font: '11px Arial', color: '#FFE0B2'
    }).setScrollFactor(0).setDepth(101);

    // ─── "Nächster Tag" Button ───
    this.nextDayBtn = this.add.text(cam.width - 15, 22, '🌅 Nächster Tag', {
      font: 'bold 14px Arial',
      color: '#ffffff',
      backgroundColor: '#C04010',
      padding: { x: 12, y: 6 }
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(101)
      .setInteractive({ useHandCursor: true });

    this.nextDayBtn.on('pointerdown', () => this.nextDay());
    this.nextDayBtn.on('pointerover', () => this.nextDayBtn.setAlpha(0.85));
    this.nextDayBtn.on('pointerout', () => this.nextDayBtn.setAlpha(1));

    // ─── Untere Aktions-Leiste ───
    const btnY = cam.height - 30;
    const btnStyle = { font: 'bold 12px Arial', color: '#333', backgroundColor: '#ffffffdd', padding: { x: 8, y: 5 } };

    const actions = [
      { label: '🌿 Füttern',  x: 10,  cb: () => { this.animalSystem.feedAll(); this.updateHUD(); } },
      { label: '💕 Züchten',  x: 110, cb: () => { this.animalSystem.breedAll(); } },
      { label: '💰 Babys',    x: 215, cb: () => { this.animalSystem.sellBabies(); this.updateHUD(); } },
      { label: '💰 Alte',     x: 305, cb: () => { this.animalSystem.sellOld(); this.updateHUD(); } },
      { label: '📦 Verkauf',  x: 385, cb: () => { this.animalSystem.sellAllProducts(); this.updateHUD(); } },
      { label: '🛒 Futter',   x: 485, cb: () => { this.economySystem.buyAllFood(); this.updateHUD(); } },
      { label: '🐾 Tier',     x: 580, cb: () => this.showAnimalShop() },
    ];

    // Action bar background
    this.actionBarBg = this.add.rectangle(cam.width / 2, btnY, cam.width, 40, 0x000000, 0.4)
      .setScrollFactor(0).setDepth(99);

    this.actionBtns = [];
    for (const a of actions) {
      const btn = this.add.text(a.x, btnY, a.label, btnStyle)
        .setOrigin(0, 0.5).setScrollFactor(0).setDepth(101).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', a.cb);
      btn.on('pointerover', () => btn.setBackgroundColor('#e0ffe0'));
      btn.on('pointerout', () => btn.setBackgroundColor('#ffffffdd'));
      this.actionBtns.push(btn);
    }

    // ─── Zoom text (moved below HUD bar) ───
    this.zoomText = this.add.text(cam.width - 15, 48, '', {
      font: '11px Arial',
      color: '#aaaaaa',
      backgroundColor: '#00000044',
      padding: { x: 4, y: 2 }
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    // ─── Debug/info text ───
    this.debugText = this.add.text(15, 48, '', {
      font: '12px Arial',
      color: '#ffffff',
      backgroundColor: '#00000066',
      padding: { x: 6, y: 2 },
      wordWrap: { width: cam.width - 200 }
    }).setScrollFactor(0).setDepth(100);
  }

  updateHUD() {
    if (this.hudMoney) this.hudMoney.setText(`💰 ${Math.round(G.money)}€`);
    if (this.hudDay) this.hudDay.setText(`📅 Tag ${G.day}`);
    if (this.hudLevel) this.hudLevel.setText(`⭐ Lv.${G.level}`);
    if (this.hudAnimals) this.hudAnimals.setText(`🐾 ${G.animals.length} Tiere`);

    if (this.hudFood) {
      const foodStr = Object.entries(G.food).map(([k, v]) => `${FOOD_CONFIG[k]?.emoji || ''} ${v}`).join('  ');
      const prodEntries = Object.entries(G.products).filter(([k, v]) => v > 0);
      const prodStr = prodEntries.length > 0
        ? prodEntries.map(([k, v]) => `${PRODUCT_CONFIG[k]?.emoji || ''} ${v}`).join('  ')
        : '';
      this.hudFood.setText(prodStr ? `${foodStr}  │  ${prodStr}` : foodStr);
    }

    if (this.zoomText) {
      this.zoomText.setText(`Zoom: ${Math.round(this.cameras.main.zoom * 100)}%`);
    }
  }

  // ─────────── NEXT DAY ───────────

  nextDay() {
    G.day++;
    this.animalSystem.processDailyUpdate();
    this.updateHUD();
    this.renderAllTiles();

    // Auto-save
    saveGame(this.grid);

    // Visueller Effekt: kurzer Bildschirm-Flash
    this.cameras.main.flash(200, 255, 200, 100);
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
    this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) => {
      const zoomStep = 0.1;
      if (deltaY < 0) {
        cam.zoom = Math.min(3.0, cam.zoom + zoomStep);
      } else {
        cam.zoom = Math.max(0.4, cam.zoom - zoomStep);
      }
      this.updateHUD();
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
          this.updateHUD();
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
      this.updateHUD();
    });

    this.input.keyboard.on('keydown-MINUS', () => {
      this.cameras.main.zoom = Math.max(0.4, this.cameras.main.zoom - 0.2);
      this.updateHUD();
    });

    this.input.keyboard.on('keydown-ZERO', () => {
      const cam = this.cameras.main;
      cam.zoom = 1.0;
      const centerX = 50 + (this.GRID_COLS * this.TILE_WIDTH) / 2;
      const centerY = 50 + (this.GRID_ROWS * this.TILE_HEIGHT) / 2;
      cam.centerOn(centerX, centerY);
      this.updateHUD();
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (this.buildMenu) {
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

    // Gameplay shortcuts
    this.input.keyboard.on('keydown-SPACE', () => this.nextDay());
    this.input.keyboard.on('keydown-F', () => { this.animalSystem.feedAll(); this.updateHUD(); });
    this.input.keyboard.on('keydown-B', () => { this.animalSystem.breedAll(); });
    this.input.keyboard.on('keydown-S', () => {
      if (saveGame(this.grid)) this.showToast('💾 Gespeichert!');
      else this.showToast('❌ Speichern fehlgeschlagen.');
    });

    // ─── Long Press for drag & drop ───
    this.input.on('pointerdown', (pointer) => {
      this._didPan = false;

      // Don't start long press if menus are open
      if (this.buildMenu || this.shopMenu) return;
      // Don't start long press if in build/drag mode
      if (this.buildingSystem.buildMode || this.buildingSystem.dragBuilding) return;

      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const col = Math.floor((worldPoint.x - 50) / this.TILE_WIDTH);
      const row = Math.floor((worldPoint.y - 50) / this.TILE_HEIGHT);

      if (row >= 0 && row < this.GRID_ROWS && col >= 0 && col < this.GRID_COLS) {
        const cell = this.grid[row][col];
        if (cell.type !== 'empty') {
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

    if (cell.type === 'empty') {
      // Leeres Feld → Bau-Menü
      this.showBuildMenu(row, col);
    } else if (cell.type === 'farmhouse') {
      this.showToast('🏠 Farmhaus — Zentrum deiner Farm!');
      if (cell.sprites && cell.sprites.building) {
        this.tweens.add({
          targets: cell.sprites.building,
          scaleX: (cell.sprites.building.scaleX || 1) * 1.15,
          scaleY: (cell.sprites.building.scaleY || 1) * 1.15,
          duration: 150,
          yoyo: true,
        });
      }
    } else if (cell.type === 'building') {
      this.showBuildingInfo(row, col);
    }
  }

  // ─────────── BUILD MENU ───────────

  showBuildMenu(row, col) {
    if (this.buildMenu) this.closeBuildMenu();

    const cam = this.cameras.main;
    const screenX = cam.width / 2;
    const screenY = cam.height / 2;

    // Hintergrund-Overlay
    const overlay = this.add.rectangle(screenX, screenY, cam.width, cam.height, 0x000000, 0.5)
      .setScrollFactor(0).setDepth(200).setInteractive();
    overlay.on('pointerdown', () => this.closeBuildMenu());

    // Panel
    const panelW = 320;
    const panelH = 420;
    const panel = this.add.rectangle(screenX, screenY, panelW, panelH, 0xffffff, 0.95)
      .setScrollFactor(0).setDepth(201).setStrokeStyle(3, 0x24a56a);

    // Titel
    const title = this.add.text(screenX, screenY - panelH / 2 + 22, '🏗️ Gebäude bauen', {
      font: 'bold 18px Arial',
      color: '#333333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);

    // Gebäude-Liste
    const items = [];
    let yPos = screenY - panelH / 2 + 55;
    const maxY = screenY + panelH / 2 - 45;

    for (const [key, config] of Object.entries(BUILDING_CONFIG)) {
      if (key === 'farmhouse') continue;
      if (yPos > maxY) break;

      const locked = G.level < config.minLevel;
      const label = locked
        ? `🔒 ${config.name} (Lv.${config.minLevel})`
        : `${config.emoji} ${config.name} — ${config.price}€`;

      const text = this.add.text(screenX - panelW / 2 + 15, yPos, label, {
        font: '13px Arial',
        color: locked ? '#999999' : '#333333',
        backgroundColor: locked ? '#e0e0e0' : '#f0f0f0',
        padding: { x: 8, y: 4 },
        fixedWidth: panelW - 30,
      }).setScrollFactor(0).setDepth(202);

      if (!locked) {
        text.setInteractive({ useHandCursor: true });
        const capturedKey = key;
        text.on('pointerdown', () => {
          if (G.money < config.price) {
            this.showToast('💸 Nicht genug Geld!');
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

      items.push(text);
      yPos += 26;
    }

    // Abbrechen-Button
    const cancelBtn = this.add.text(screenX, screenY + panelH / 2 - 25, '❌ Abbrechen', {
      font: 'bold 14px Arial',
      color: '#E74C3C',
      backgroundColor: '#fff0f0',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => this.closeBuildMenu());

    this.buildMenu = { overlay, panel, title, items, cancelBtn };
  }

  closeBuildMenu() {
    if (!this.buildMenu) return;
    const { overlay, panel, title, items, cancelBtn } = this.buildMenu;
    overlay.destroy();
    panel.destroy();
    title.destroy();
    items.forEach(o => o.destroy());
    cancelBtn.destroy();
    this.buildMenu = null;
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

    const panelW = 340;
    const panelH = 450;
    const panel = this.add.rectangle(screenX, screenY, panelW, panelH, 0xffffff, 0.95)
      .setScrollFactor(0).setDepth(201).setStrokeStyle(3, 0x24a56a);

    const title = this.add.text(screenX, screenY - panelH / 2 + 20, '🐾 Tier kaufen', {
      font: 'bold 18px Arial', color: '#333333'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(202);

    const items = [];
    let yPos = screenY - panelH / 2 + 52;
    const maxY = screenY + panelH / 2 - 40;

    for (const [type, cfg] of Object.entries(ANIMAL_CONFIG)) {
      if (yPos > maxY) break;

      const locked = G.level < cfg.minLevel;
      if (locked) {
        const row = this.add.text(screenX - panelW / 2 + 15, yPos,
          `🔒 ${cfg.name} (Lv.${cfg.minLevel})`, {
          font: '12px Arial', color: '#999', backgroundColor: '#e8e8e8', padding: { x: 6, y: 3 }
        }).setScrollFactor(0).setDepth(202);
        items.push(row);
        yPos += 24;
        continue;
      }

      const row = this.add.text(screenX - panelW / 2 + 15, yPos,
        `${cfg.emoji} ${cfg.name} — ${cfg.buyCost}€`, {
        font: '12px Arial', color: '#333', backgroundColor: '#f5f5f5', padding: { x: 6, y: 3 }
      }).setScrollFactor(0).setDepth(202);
      items.push(row);

      // ♂ Button
      const capturedType = type;
      const btnM = this.add.text(screenX + panelW / 2 - 75, yPos, '♂', {
        font: 'bold 14px Arial', color: '#1565C0', backgroundColor: '#e3f2fd', padding: { x: 8, y: 3 }
      }).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
      btnM.on('pointerdown', () => {
        this.animalSystem.buyAnimal(capturedType, 'm');
        this.updateHUD();
      });
      items.push(btnM);

      // ♀ Button
      const btnF = this.add.text(screenX + panelW / 2 - 40, yPos, '♀', {
        font: 'bold 14px Arial', color: '#E91E63', backgroundColor: '#fce4ec', padding: { x: 8, y: 3 }
      }).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });
      btnF.on('pointerdown', () => {
        this.animalSystem.buyAnimal(capturedType, 'f');
        this.updateHUD();
      });
      items.push(btnF);

      yPos += 24;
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
  }

  // ─────────── BUILDING INFO ───────────

  showBuildingInfo(row, col) {
    const cell = this.grid[row][col];
    const config = BUILDING_CONFIG[cell.building.key];
    const animals = G.animals.filter(a => a.buildingId === cell.building.id);

    let info = `${config.emoji} ${config.name} — ${animals.length}/${config.cap}`;
    if (animals.length > 0) {
      info += '\n' + animals.map(a => {
        const stage = this.animalSystem.getAgeStage(a);
        const gSym = a.gender === 'f' ? '♀' : '♂';
        return `${ANIMAL_CONFIG[a.type].emoji} ${a.name} ${gSym} (${stage})`;
      }).join('\n');
    }

    this.debugText.setText(info);

    // Visueller Highlight
    if (cell.sprites && cell.sprites.building) {
      const target = cell.sprites.building;
      this.tweens.add({
        targets: target,
        scaleX: (target.scaleX || 1) * 1.1,
        scaleY: (target.scaleY || 1) * 1.1,
        duration: 150,
        yoyo: true,
      });
    }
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
        const tile = this.grid[r][c].baseTile;
        if (!tile) continue;

        if (r === srcRow && c === srcCol) {
          tile.setStrokeStyle(3, 0x4C97FF); // source = blue
        } else if (this.grid[r][c].type === 'empty') {
          tile.setStrokeStyle(3, 0x24a56a);  // empty = green
        } else {
          tile.setStrokeStyle(3, 0xFF6B35);  // occupied = orange (swap)
        }
      }
    }
  }

  clearHighlights() {
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        if (this.grid[r][c].baseTile) {
          this.grid[r][c].baseTile.setStrokeStyle(2, 0x5AA55D);
          this.grid[r][c].baseTile.setAlpha(1.0);
        }
      }
    }
  }

  // ─────────── TOAST ───────────

  showToast(message) {
    const cam = this.cameras.main;
    const toast = this.add.text(cam.width / 2, 70, message, {
      font: 'bold 15px Arial',
      color: '#ffffff',
      backgroundColor: '#000000cc',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(300);

    this.tweens.add({
      targets: toast,
      alpha: 0,
      y: 55,
      delay: 2000,
      duration: 500,
      onComplete: () => toast.destroy()
    });
  }

  // ─────────── SAVE ───────────

  saveGame() {
    if (saveGame(this.grid)) this.showToast('💾 Gespeichert!');
    else this.showToast('❌ Speichern fehlgeschlagen.');
  }

  // ─────────── GAME LOOP ───────────

  update(time, delta) {
    // Reserved for future animation/game logic
  }
}
