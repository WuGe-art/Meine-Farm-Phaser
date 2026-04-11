/* ══════════════════════════════════════
   FarmScene — Main Farm View
   Grid rendering, camera zoom + pan,
   tile interaction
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
  }

  create() {
    this.initGrid();
    this.renderGrid();
    this.setupCamera();
    this.setupInput();

    // ─── HUD (fixed to camera) ───
    this.debugText = this.add.text(10, 10, 'Meine Farm — Phaser.js | Scroll=Zoom | Drag=Pan | Klick=Info', {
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
          sprite: null,
          baseTile: null,
        };
      }
    }

    // Place farmhouse at [1][1]
    this.grid[1][1].type = 'farmhouse';
    this.grid[1][1].building = { key: 'farmhouse', level: 1 };

    // Place some decoration for visual variety
    this.grid[0][3].type = 'hay';
    this.grid[2][5].type = 'fence';
    this.grid[3][0].type = 'crops';
    this.grid[4][6].type = 'hay';
    this.grid[5][2].type = 'fence';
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
        tile.on('pointerover', () => tile.setAlpha(0.85));
        tile.on('pointerout', () => tile.setAlpha(1.0));

        cell.baseTile = tile;

        // ─── Tile content based on type ───
        switch (cell.type) {
          case 'farmhouse':
            this.renderFarmhouse(cx, cy, cell);
            break;
          case 'hay':
            this.renderDecoration(cx, cy, cell, 'hay', 'hayBales');
            break;
          case 'fence':
            this.renderDecoration(cx, cy, cell, 'fenceLow', 'fenceHigh');
            break;
          case 'crops':
            this.renderDecoration(cx, cy, cell, 'corn', 'cornYoung');
            break;
          case 'empty':
            this.renderEmptyTile(cx, cy, cell);
            break;
        }
      }
    }

    // Set world bounds for camera
    const worldWidth = offsetX * 2 + this.GRID_COLS * this.TILE_WIDTH;
    const worldHeight = offsetY * 2 + this.GRID_ROWS * this.TILE_HEIGHT;
    this.cameras.main.setBounds(-100, -100, worldWidth + 200, worldHeight + 200);
  }

  renderFarmhouse(cx, cy, cell) {
    // Try isometric asset, fall back to emoji
    if (this.textures.exists('woodWallDoorClosed')) {
      const sprite = this.add.image(cx, cy - 10, 'woodWallDoorClosed');
      sprite.setDisplaySize(this.TILE_WIDTH * 0.7, this.TILE_HEIGHT * 0.7);
      cell.sprite = sprite;
    }

    const icon = this.add.text(cx, cy - 30, '🏠', {
      font: '44px Arial'
    }).setOrigin(0.5).setDepth(10);
    cell.icon = icon;

    const label = this.add.text(cx, cy + 40, 'Farmhaus', {
      font: 'bold 12px Arial',
      color: '#2c3e50',
      backgroundColor: '#ffffffcc',
      padding: { x: 5, y: 2 }
    }).setOrigin(0.5).setDepth(10);
    cell.label = label;
  }

  renderDecoration(cx, cy, cell, primaryKey, fallbackKey) {
    const key = this.textures.exists(primaryKey) ? primaryKey :
                this.textures.exists(fallbackKey) ? fallbackKey : null;

    if (key) {
      const sprite = this.add.image(cx, cy, key);
      sprite.setDisplaySize(this.TILE_WIDTH * 0.6, this.TILE_HEIGHT * 0.6);
      sprite.setAlpha(0.8);
      cell.sprite = sprite;
    } else {
      // Emoji fallback
      const emojis = { hay: '🌾', fence: '🪵', crops: '🌽' };
      const emoji = emojis[cell.type] || '🌿';
      this.add.text(cx, cy, emoji, { font: '32px Arial' }).setOrigin(0.5).setAlpha(0.6);
    }
  }

  renderEmptyTile(cx, cy, cell) {
    // Subtle grass decoration on some empty tiles
    if (Math.random() < 0.4) {
      const decorEmojis = ['🌿', '🌱', '🍀'];
      const emoji = decorEmojis[Math.floor(Math.random() * decorEmojis.length)];
      const decor = this.add.text(cx, cy, emoji, {
        font: '18px Arial'
      }).setOrigin(0.5).setAlpha(0.25);
      cell.grassDecor = decor;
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

        const dx = pointer.x - pointer.prevPosition.x;
        const dy = pointer.y - pointer.prevPosition.y;

        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          cam.scrollX -= dx / cam.zoom;
          cam.scrollY -= dy / cam.zoom;
          this._didPan = true;
        }
      }
    });

    this.input.on('pointerdown', () => {
      this._didPan = false;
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
    // Keyboard: +/- for zoom, 0 for reset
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
  }

  // ─────────── TILE CLICK ───────────

  onTileClick(row, col) {
    if (this._didPan) return;

    const cell = this.grid[row][col];
    console.log(`Tile [${row}][${col}] — ${cell.type}`);

    // Visual bounce feedback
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

    // Update HUD
    const typeLabels = {
      empty: 'Leeres Feld',
      farmhouse: '🏠 Farmhaus',
      hay: '🌾 Heu',
      fence: '🪵 Zaun',
      crops: '🌽 Feld',
    };
    const label = typeLabels[cell.type] || cell.type;
    this.debugText.setText(`Feld [${row}][${col}] — ${label}`);

    // Highlight effect on farmhouse
    if (cell.type === 'farmhouse' && cell.icon) {
      this.tweens.add({
        targets: cell.icon,
        scale: 1.3,
        duration: 150,
        yoyo: true,
      });
    }
  }

  // ─────────── GAME LOOP ───────────

  update(time, delta) {
    // Reserved for future animation/game logic
  }
}
