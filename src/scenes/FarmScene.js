/* ══════════════════════════════════════
   FarmScene — Main Farm View
   Grid rendering, camera zoom + pan,
   tile interaction, buildings, build menu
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
    this.longPressTimer = null;
  }

  create() {
    this.buildingSystem = new BuildingSystem(this);

    this.initGrid();
    this.renderGrid();
    this.setupCamera();
    this.setupInput();

    // ─── HUD (fixed to camera) ───
    this.debugText = this.add.text(10, 10, 'Meine Farm — Phaser.js | Scroll=Zoom | Drag=Pan | Klick=Bauen', {
      font: '14px Arial',
      color: '#ffffff',
      backgroundColor: '#00000088',
      padding: { x: 8, y: 4 }
    }).setScrollFactor(0).setDepth(100);

    this.zoomText = this.add.text(10, 36, '', {
      font: '12px Arial',
      color: '#cccccc',
      backgroundColor: '#00000066',
      padding: { x: 6, y: 2 }
    }).setScrollFactor(0).setDepth(100);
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
    this.grid[1][3].building = { key: 'huehnerstall', id: 'bldg_1', animals: [], constructing: false };

    this.grid[2][1].type = 'building';
    this.grid[2][1].building = { key: 'hundehuette', id: 'bldg_2', animals: [], constructing: false };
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
    }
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
      this.updateZoomText();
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
          this.updateZoomText();
        }
        this._lastPinchDist = dist;
      }
    });

    this.input.on('pointerup', () => {
      this._lastPinchDist = null;
    });

    this.updateZoomText();
  }

  updateZoomText() {
    if (this.zoomText) {
      this.zoomText.setText(`Zoom: ${Math.round(this.cameras.main.zoom * 100)}%`);
    }
  }

  // ─────────── INPUT ───────────

  setupInput() {
    // Keyboard: +/- for zoom, 0 for reset, Escape to cancel
    this.input.keyboard.on('keydown-PLUS', () => {
      this.cameras.main.zoom = Math.min(3.0, this.cameras.main.zoom + 0.2);
      this.updateZoomText();
    });

    this.input.keyboard.on('keydown-MINUS', () => {
      this.cameras.main.zoom = Math.max(0.4, this.cameras.main.zoom - 0.2);
      this.updateZoomText();
    });

    this.input.keyboard.on('keydown-ZERO', () => {
      const cam = this.cameras.main;
      cam.zoom = 1.0;
      const centerX = 50 + (this.GRID_COLS * this.TILE_WIDTH) / 2;
      const centerY = 50 + (this.GRID_ROWS * this.TILE_HEIGHT) / 2;
      cam.centerOn(centerX, centerY);
      this.updateZoomText();
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (this.buildMenu) {
        this.closeBuildMenu();
      } else if (this.buildingSystem.buildMode) {
        this.buildingSystem.exitBuildMode();
        this.showToast('❌ Bau abgebrochen');
      } else if (this.buildingSystem.dragBuilding) {
        this.buildingSystem.cancelDrag();
        this.showToast('❌ Verschieben abgebrochen');
      }
    });

    // ─── Long Press for drag & drop ───
    this.input.on('pointerdown', (pointer) => {
      this._didPan = false;

      // Don't start long press if build menu is open
      if (this.buildMenu) return;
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

    // Gebäude-Liste (scrollable area)
    const items = [];
    let yPos = screenY - panelH / 2 + 55;
    const maxY = screenY + panelH / 2 - 45;

    for (const [key, config] of Object.entries(BUILDING_CONFIG)) {
      if (key === 'farmhouse') continue;
      if (yPos > maxY) break;

      const text = this.add.text(screenX - panelW / 2 + 15, yPos,
        `${config.emoji} ${config.name} — ${config.price}€`, {
          font: '14px Arial',
          color: '#333333',
          backgroundColor: '#f0f0f0',
          padding: { x: 8, y: 4 },
          fixedWidth: panelW - 30,
        }).setScrollFactor(0).setDepth(202).setInteractive({ useHandCursor: true });

      const capturedKey = key;
      text.on('pointerdown', () => {
        this.closeBuildMenu();
        this.buildingSystem.buildMode = { key: capturedKey };
        this.buildingSystem.placeBuilding(row, col);
      });

      text.on('pointerover', () => text.setBackgroundColor('#e0ffe0'));
      text.on('pointerout', () => text.setBackgroundColor('#f0f0f0'));

      items.push(text);
      yPos += 28;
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

  // ─────────── BUILDING INFO ───────────

  showBuildingInfo(row, col) {
    const cell = this.grid[row][col];
    const config = BUILDING_CONFIG[cell.building.key];
    const animalCount = cell.building.animals ? cell.building.animals.length : 0;

    if (config.cap > 0) {
      this.debugText.setText(`${config.emoji} ${config.name} — ${animalCount}/${config.cap} Tiere`);
    } else {
      this.debugText.setText(`${config.emoji} ${config.name}`);
    }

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
    const toast = this.add.text(cam.width / 2, 50, message, {
      font: 'bold 16px Arial',
      color: '#ffffff',
      backgroundColor: '#000000cc',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(300);

    this.tweens.add({
      targets: toast,
      alpha: 0,
      y: 30,
      delay: 2000,
      duration: 500,
      onComplete: () => toast.destroy()
    });
  }

  // ─────────── GAME LOOP ───────────

  update(time, delta) {
    // Reserved for future animation/game logic
  }
}
