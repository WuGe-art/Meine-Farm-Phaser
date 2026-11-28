/* ══════════════════════════════════════
   GridRenderer — zeichnet die Felder der Farm

   Jedes Feld hat ein Grund-Rechteck (cell.baseTile) und darauf seinen
   Inhalt (cell.sprites): Gebäude, Tiere, Schilder.

   Neu gezeichnet wird ein Feld nur, wenn sich sein Inhalt geändert hat
   (siehe tileSignature). So laufen die Tier-Animationen ruhig weiter und
   das Spiel bleibt auch auf großen Farmen flott.
   ══════════════════════════════════════ */

const GRID_OFFSET = 50; // Rand links/oben in Welt-Pixeln

class GridRenderer {
  constructor(scene) {
    this.scene = scene;
    this.animalSprites = {};   // Tier-ID → Bild (für Herzchen)
    this.tooltip = null;
    this.minLandPrice = Math.min(...Object.values(LAND_CONFIG).map(l => l.price));
  }

  get grid() { return this.scene.grid; }
  get rows() { return this.scene.GRID_ROWS; }
  get cols() { return this.scene.GRID_COLS; }
  get tw() { return this.scene.TILE_WIDTH; }
  get th() { return this.scene.TILE_HEIGHT; }

  // Linke obere Ecke und Mitte eines Feldes in Welt-Pixeln
  tileRect(row, col) {
    const x = GRID_OFFSET + col * this.tw;
    const y = GRID_OFFSET + row * this.th;
    return { x, y, cx: x + this.tw / 2, cy: y + this.th / 2 };
  }

  // Feld unter einem Welt-Punkt (oder null außerhalb des Rasters)
  tileAtWorld(worldX, worldY) {
    const col = Math.floor((worldX - GRID_OFFSET) / this.tw);
    const row = Math.floor((worldY - GRID_OFFSET) / this.th);
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
    return { row, col };
  }

  worldSize() {
    return {
      width: GRID_OFFSET * 2 + this.cols * this.tw,
      height: GRID_OFFSET * 2 + this.rows * this.th,
      centerX: GRID_OFFSET + (this.cols * this.tw) / 2,
      centerY: GRID_OFFSET + (this.rows * this.th) / 2,
    };
  }

  // ─────────── Aufbau ───────────

  // Einmal beim Start: alle Grund-Rechtecke, dann alle Inhalte
  createGrid() {
    this.animalSprites = {};
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const cell = this.grid[row][col];
        cell.sprites = {};
        cell._sig = null;
        cell.baseTile = this.createBaseTile(row, col);
      }
    }
    this.applyAllTileStyles();
    this.renderAll();
  }

  createBaseTile(row, col) {
    const { cx, cy } = this.tileRect(row, col);
    const scene = this.scene;
    const tile = scene.add.rectangle(cx, cy, this.tw - 4, this.th - 4, 0x7BC67E);
    // Klicks wertet die FarmScene aus (Tippen ≠ Schieben); hier nur der Maus-Hinweis
    tile.setInteractive({ useHandCursor: true });
    tile.on('pointerover', () => {
      const cell = this.grid[row][col];
      if (cell.type === 'locked') {
        tile.setFillStyle(0x5A8751, 0.6);
      } else if (!scene.buildingSystem.buildMode && !scene.buildingSystem.dragBuilding) {
        tile.setAlpha(0.85);
        this.showLandTooltip(row, col);
      }
    });
    tile.on('pointerout', () => {
      const cell = this.grid[row][col];
      if (cell.type === 'locked') {
        this.applyBaseTileStyle(row, col);
      } else if (!scene.buildingSystem.buildMode && !scene.buildingSystem.dragBuilding) {
        tile.setAlpha(1.0);
        this.hideLandTooltip();
      }
    });
    return tile;
  }

  // ─────────── Farbe und Rand ───────────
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
    const season = this.scene.weatherSystem.getSeasonConfig();
    const shades = [1.0, 0.95, 1.05, 0.92, 1.02];
    const fill = shadeColor(season.grassColor, shades[(row * 3 + col * 7) % shades.length]);
    return { fill, alpha: 1, stroke: shadeColor(fill, 0.8), strokeAlpha: 1 };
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
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) this.applyBaseTileStyle(r, c);
    }
  }

  // ─────────── Markierungen (Bauen, Verschieben) ───────────

  highlightAvailableTiles() {
    this.forEachCell((cell) => {
      if (cell.type === 'empty' && cell.baseTile) {
        cell.baseTile.setStrokeStyle(3, 0x24a56a);
        cell.baseTile.setAlpha(0.8);
      }
    });
  }

  highlightMoveTargets(srcRow, srcCol) {
    this.forEachCell((cell, r, c) => {
      if (!cell.baseTile || cell.type === 'locked') return;
      if (r === srcRow && c === srcCol) cell.baseTile.setStrokeStyle(3, 0x4C97FF);      // Quelle = blau
      else if (cell.type === 'empty') cell.baseTile.setStrokeStyle(3, 0x24a56a);        // frei = grün
      else cell.baseTile.setStrokeStyle(3, 0xFF6B35);                                   // belegt = orange (Tausch)
    });
  }

  clearHighlights() {
    this.applyAllTileStyles();
  }

  forEachCell(fn) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) fn(this.grid[r][c], r, c);
    }
  }

  // ─────────── Inhalt eines Feldes ───────────

  // Alles, was man auf einem Feld sieht, als kurzer Text. Ändert sich der
  // Text nicht, muss das Feld nicht neu gezeichnet werden.
  tileSignature(row, col) {
    const cell = this.grid[row][col];
    if (cell.type === 'locked') return 'L';
    if (cell.type === 'empty') return 'E:' + (cell.landType || 'gras');
    const b = cell.building;
    if (!b) return cell.type + ':' + (G.farmhouse?.level || 1);
    const config = BUILDING_CONFIG[b.key];
    const parts = [b.key, b.constructing ? 'c' + b.buildDaysLeft : ''];
    if (b.key === 'farmhouse') parts.push('fh' + (G.farmhouse?.level || 1));
    if (config && config.isRiding) {
      parts.push('r' + G.animals.filter(a => a._ridingAt === b.id).length);
    } else if (config && config.cap > 0) {
      const sys = this.scene.animalSystem;
      for (const a of G.animals) {
        if (a.buildingId !== b.id) continue;
        parts.push(`${a.id}${a.type[0]}${sys.getAgeStage(a)[0]}${Math.round(a.hunger / 5)}${a.pregnant ? 'p' : ''}`);
      }
    }
    return parts.join('|');
  }

  // Ein Feld neu zeichnen (immer)
  renderTile(row, col) {
    const cell = this.grid[row][col];
    this.clearTileSprites(row, col);
    this.applyBaseTileStyle(row, col);
    this.renderTileContent(row, col);
    cell._sig = this.tileSignature(row, col);
  }

  // Alle Felder prüfen und nur die geänderten neu zeichnen
  renderAll() {
    let redrawn = 0;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.grid[row][col]._sig !== this.tileSignature(row, col)) {
          this.renderTile(row, col);
          redrawn++;
        }
      }
    }
    return redrawn;
  }

  clearTileSprites(row, col) {
    const cell = this.grid[row][col];
    const scene = this.scene;
    for (const s of Object.values(cell.sprites || {})) {
      if (!s) continue;
      if (s._animalId) delete this.animalSprites[s._animalId];
      // Endlos-Animationen laufen sonst unsichtbar weiter und bremsen das Spiel
      scene.tweens.killTweensOf(s);
      if (s.destroy) s.destroy();
    }
    cell.sprites = {};
  }

  renderTileContent(row, col) {
    const cell = this.grid[row][col];
    if (cell.type === 'locked') this.renderLocked(cell, row, col);
    else if (cell.type === 'empty') this.renderLand(cell, row, col);
    else if (cell.type === 'farmhouse' || (cell.building && cell.building.key === 'farmhouse')) this.renderFarmhouse(cell, row, col);
    else if (cell.type === 'building' && cell.building) this.renderBuilding(cell, row, col);
  }

  renderLocked(cell, row, col) {
    const { cx, cy } = this.tileRect(row, col);
    // „+" lädt zum Erweitern ein
    cell.sprites.lock = this.scene.add.text(cx, cy - 8, '➕', {
      font: '22px Arial'
    }).setOrigin(0.5).setAlpha(0.4);
    cell.sprites.buyHint = this.scene.add.text(cx, cy + 18, `ab ${this.minLandPrice}€`, {
      font: '9px Arial', color: '#aaccaa',
      backgroundColor: '#00000033', padding: { x: 3, y: 1 }
    }).setOrigin(0.5).setAlpha(0.5);
  }

  renderLand(cell, row, col) {
    const { y, cx, cy } = this.tileRect(row, col);
    const scene = this.scene;
    const landType = cell.landType || 'gras';
    const landCfg = LAND_CONFIG[landType];

    if (landType !== 'gras' && landCfg) {
      cell.sprites.landDeco = scene.add.text(cx, cy - 12, landCfg.emoji, {
        font: '44px Arial'
      }).setOrigin(0.5).setAlpha(0.85);

      cell.sprites.landLabel = scene.add.text(cx, y + this.th - 26, landCfg.name, {
        font: 'bold 11px Arial', color: '#fff',
        backgroundColor: '#000000aa', padding: { x: 5, y: 2 }
      }).setOrigin(0.5);

      let badge = '';
      if (landCfg.income > 0) {
        badge = `+${landCfg.income}€/Tag`;
      } else if (landCfg.produces) {
        badge = Object.entries(landCfg.produces).map(([k, v]) => `+${v} ${FOOD_CONFIG[k]?.emoji || k}`).join(' ') + '/Tag';
      }
      if (badge) {
        cell.sprites.landBadge = scene.add.text(cx, y + this.th - 10, badge, {
          font: 'bold 10px Arial', color: '#FFD700',
          backgroundColor: '#000000aa', padding: { x: 4, y: 1 }
        }).setOrigin(0.5);
      }
    } else {
      // Etwas Grün auf manchen Wiesen
      const seed = (row * 13 + col * 7) % 10;
      if (seed < 4) {
        const decorEmojis = ['🌿', '🌱', '🍀'];
        cell.sprites.decor = scene.add.text(cx, cy, decorEmojis[seed % decorEmojis.length], {
          font: '20px Arial'
        }).setOrigin(0.5).setAlpha(0.3);
      }
    }
  }

  renderFarmhouse(cell, row, col) {
    const { y, cx, cy } = this.tileRect(row, col);
    const scene = this.scene;
    const fhLevel = G.farmhouse?.level || 1;
    cell.sprites.building = drawFarmhouseGraphic(scene, fhLevel, cx, cy - 10, this.tw * 0.9, this.th * 0.8);
    addChimneySmoke(scene, cell.sprites.building);
    cell.sprites.label = scene.add.text(cx, y + this.th - 12, FARMHOUSE_LEVELS[fhLevel]?.name || 'Farmhaus', {
      font: 'bold 14px Arial',
      color: '#333333',
      backgroundColor: '#ffffffcc',
      padding: { x: 6, y: 3 }
    }).setOrigin(0.5).setDepth(10);
  }

  renderBuilding(cell, row, col) {
    const bldg = cell.building;
    const config = BUILDING_CONFIG[bldg.key];
    if (!config) return;
    const { x, y, cx, cy } = this.tileRect(row, col);
    const scene = this.scene;

    cell.sprites.building = drawBuildingGraphic(scene, bldg.key, cx, cy - 10, this.tw, this.th);

    cell.sprites.label = scene.add.text(cx, y + this.th - 12, config.name, {
      font: 'bold 13px Arial',
      color: '#333333',
      backgroundColor: '#ffffffcc',
      padding: { x: 5, y: 2 }
    }).setOrigin(0.5).setDepth(10);

    const animals = config.cap > 0 && !config.isRiding
      ? G.animals.filter(a => a.buildingId === bldg.id)
      : [];

    // Belegung (nur bei Ställen)
    if (config.cap > 0) {
      const count = config.isRiding ? G.animals.filter(a => a._ridingAt === bldg.id).length : animals.length;
      const isOver = count > config.cap;
      const isFull = count >= config.cap;
      cell.sprites.badge = scene.add.text(x + this.tw - 8, y + 8, isOver ? `⚠️${count}/${config.cap}` : `${count}/${config.cap}`, {
        font: 'bold 12px Arial',
        color: '#ffffff',
        backgroundColor: isOver ? '#C0392B' : isFull ? '#E74C3C' : '#4C97FF',
        padding: { x: 5, y: 2 }
      }).setOrigin(1, 0).setDepth(10);
    }

    // Baustelle
    if (bldg.constructing) {
      cell.sprites.constructLabel = scene.add.text(cx, cy + 20, `🏗️ ${bldg.buildDaysLeft}T`, {
        font: 'bold 14px Arial',
        color: '#6B4A00',
        backgroundColor: '#FFD700cc',
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5).setDepth(10);
      animateConstruction(scene, cell.sprites.building);
    }

    // Pferde, die heute auf dem Reitplatz sind
    if (config.isRiding) {
      const riders = G.animals.filter(a => a._ridingAt === bldg.id);
      const spacing = riders.length > 1 ? Math.min(24, (this.tw - 30) / (riders.length - 1)) : 0;
      riders.forEach((a, i) => {
        const sprite = scene.add.text(
          cx - (riders.length - 1) * spacing / 2 + i * spacing, y + this.th - 34, '🐴', { font: '18px Arial' }
        ).setOrigin(0.5).setDepth(8);
        animateAnimal(scene, sprite, sprite.x, sprite.y);
        cell.sprites['rider_' + i] = sprite;
      });
    }

    // Tiere im Stall — alle, bei vielen enger und kleiner
    if (animals.length > 0) {
      const spacing = animals.length > 1 ? Math.min(20, (this.tw - 30) / (animals.length - 1)) : 0;
      const startX = cx - (animals.length - 1) * spacing / 2;
      const fontSize = animals.length > 8 ? 14 : animals.length > 5 ? 16 : 20;
      const crowded = animals.length > 8;

      animals.forEach((a, i) => {
        const ax = startX + i * spacing;
        const ay = y + this.th - 34;
        const sprite = scene.add.text(ax, ay, ANIMAL_CONFIG[a.type]?.emoji || '🐾', {
          font: `${fontSize}px Arial`
        }).setOrigin(0.5).setDepth(8);

        // Größe nach Alter
        const stage = scene.animalSystem.getAgeStage(a);
        if (stage === 'baby') sprite.setScale(0.6);
        else if (stage === 'young') sprite.setScale(0.8);
        else if (stage === 'old') sprite.setScale(0.9);

        animateAnimal(scene, sprite, ax, ay);

        sprite._animalId = a.id;
        this.animalSprites[a.id] = sprite;
        cell.sprites['animal_' + i] = sprite;

        if (crowded) return;

        if (a.pregnant) {
          cell.sprites['preg_' + i] = scene.add.text(ax + 10, ay - 14, '💕', {
            font: '11px Arial'
          }).setOrigin(0.5).setDepth(9).setAlpha(0.8);
        }

        // Hunger-Balken unter dem Tier
        const bar = scene.add.graphics();
        bar.fillStyle(0x333333, 0.3);
        bar.fillRect(ax - 9, ay + 12, 18, 3);
        bar.fillStyle(hungerColor(a.hunger));
        bar.fillRect(ax - 9, ay + 12, 18 * (a.hunger / 100), 3);
        bar.setDepth(9);
        cell.sprites['hunger_' + i] = bar;
      });
    }
  }

  // ─────────── Maus-Hinweis für besonderes Land ───────────

  showLandTooltip(row, col) {
    this.hideLandTooltip();
    const cell = this.grid[row][col];
    if (!cell || cell.type !== 'empty') return;
    const info = describeLand(cell.landType, '\n');
    if (!info) return;
    const { cx, y } = this.tileRect(row, col);
    this.tooltip = this.scene.add.text(cx, y - 8, info, {
      font: 'bold 11px Arial', color: '#fff',
      backgroundColor: '#333333dd', padding: { x: 8, y: 5 },
      align: 'center', lineSpacing: 2
    }).setOrigin(0.5, 1).setDepth(300);
  }

  hideLandTooltip() {
    if (this.tooltip) {
      this.tooltip.destroy();
      this.tooltip = null;
    }
  }
}

/* ─── Kleine Helfer ─── */

function shadeColor(color, factor) {
  const ch = shift => clamp(Math.round(((color >> shift) & 0xff) * factor), 0, 255);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// Ampelfarbe für den Hunger: grün satt, gelb hungrig, rot sehr hungrig
function hungerColor(hunger) {
  if (hunger > 60) return 0x24a56a;
  if (hunger > 30) return 0xFFD700;
  return 0xE74C3C;
}

// Kurzer Text, was ein Feld pro Tag bringt (leer bei normaler Wiese)
function describeLand(landType, sep = ': ') {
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
