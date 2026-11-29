/* ══════════════════════════════════════
   GridRenderer — zeichnet die Farm

   Schichten von unten nach oben:
     0    Boden: ein Rechteck je Feld (cell.baseTile), Farbe der Jahreszeit
     0.2  Boden-Struktur: Grasbüschel über die ganze Farm
     1    Land-Zeichnungen (Wald, Bach …) und wildes Land
     4    Zaun um das eigene Land
     5    Gebäude
     8    Tiere (AnimalActor) — laufen in ihrem Auslauf
     10   Schilder

   Der Inhalt eines Feldes (cell.sprites) wird nur neu gezeichnet, wenn er
   sich geändert hat (siehe tileSignature). Die Tiere werden getrennt davon
   aufgefrischt und laufen dabei ungestört weiter.
   ══════════════════════════════════════ */

import { clamp } from '../utils/helpers.js';
import { FOOD_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { LAND_CONFIG } from '../config/constants.js';
import { FARMHOUSE_LEVELS } from '../config/levels.js';
import { PROJECT_CONFIG } from '../config/content.js';
import { ALM_MIN_LEVEL, FARM_COLS } from '../config/alm.js';
import { G } from '../utils/SaveManager.js';
import { SERVICE_CONFIG } from '../systems/EconomySystem.js';
import { addChimneySmoke, animateConstruction } from './effects.js';
import { LAND_HAS_OWN_GROUND, groundDetailTexture, landTexture, paintFence, wildTexture } from './landArt.js';
import { almWildTexture, paintAlmFrame } from './almArt.js';
import { buildingImage, farmhouseImage, millBladesImage } from './buildingGraphics.js';
import { FARMHOUSE_SMOKE } from './buildingArt.js';
import { AnimalActor } from './AnimalActor.js';

export const GRID_OFFSET = 50; // Rand links/oben in Welt-Pixeln
export const WATER_LANDS = { bach: true, teich: true };

export class GridRenderer {
  constructor(scene) {
    this.scene = scene;
    this.actors = {};          // Tier-ID → AnimalActor
    this.tooltip = null;
    this.fence = null;
    this.fenceDirty = true;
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

  // Ausschnitt eines Gebiets ('farm' oder 'alm') in derselben Form wie worldSize
  regionRect(region) {
    const hasAlm = this.cols > FARM_COLS;
    const first = region === 'alm' && hasAlm ? FARM_COLS : 0;
    const count = !hasAlm ? this.cols : region === 'alm' ? this.cols - FARM_COLS : FARM_COLS;
    return {
      width: GRID_OFFSET * 2 + count * this.tw,
      height: GRID_OFFSET * 2 + this.rows * this.th,
      centerX: GRID_OFFSET + (first + count / 2) * this.tw,
      centerY: GRID_OFFSET + (this.rows * this.th) / 2,
    };
  }

  isAlm(col) {
    return col >= FARM_COLS;
  }

  cellAt(row, col) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
    return this.grid[row][col];
  }

  // Gehört das Feld schon zur Farm?
  isOwned(row, col) {
    const cell = this.cellAt(row, col);
    return !!cell && cell.type !== 'locked';
  }

  forEachCell(fn) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) fn(this.grid[r][c], r, c);
    }
  }

  // ─────────── Aufbau ───────────

  // Einmal beim Start: Boden, Struktur, Zaun, dann alle Inhalte
  createGrid() {
    const scene = this.scene;
    this.actors = {};
    this.forEachCell((cell, row, col) => {
      cell.sprites = {};
      cell._sig = null;
      cell.baseTile = this.createBaseTile(row, col);
    });

    this.groundDetail = scene.add.tileSprite(
      GRID_OFFSET, GRID_OFFSET, this.cols * this.tw, this.rows * this.th, groundDetailTexture(scene)
    ).setOrigin(0, 0).setDepth(0.2);

    this.fence = scene.add.graphics().setDepth(4);
    this.fenceDirty = true;

    // Die Alm: Bergkette darüber, Felsgrat an der Grenze, ein Wegweiser
    if (this.cols > FARM_COLS) {
      const x0 = GRID_OFFSET + FARM_COLS * this.tw;
      const top = GRID_OFFSET, bottom = GRID_OFFSET + this.rows * this.th;
      const frame = scene.add.graphics().setDepth(4.2);
      paintAlmFrame(frame, x0, top, bottom, (this.cols - FARM_COLS) * this.tw);
      scene.add.text(x0, top + this.rows * this.th / 2, '🏔️ Zur Alm ▶', {
        font: 'bold 15px Arial', color: '#ffffff', backgroundColor: '#5d4037', padding: { x: 8, y: 4 },
      }).setOrigin(0.5).setDepth(10);
    }

    this.applyAllTileStyles();
    this.renderAll();
  }

  createBaseTile(row, col) {
    const { cx, cy } = this.tileRect(row, col);
    const scene = this.scene;
    const tile = scene.add.rectangle(cx, cy, this.tw, this.th, 0x7BC67E);
    // Klicks wertet die FarmScene aus (Tippen ≠ Schieben); hier nur der Maus-Hinweis
    tile.setInteractive({ useHandCursor: true });
    tile.on('pointerover', () => {
      const cell = this.grid[row][col];
      if (cell.type === 'locked') {
        tile.setFillStyle(shadeColor(this.grassColor(), 0.84), 1);
      } else if (!scene.buildingSystem.buildMode && !scene.buildingSystem.dragBuilding) {
        tile.setAlpha(0.88);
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

  // ─────────── Boden ───────────

  grassColor() {
    return this.scene.weatherSystem.getSeasonConfig().grassColor;
  }

  // Farbe des wilden Landes rund um die Farm (auch der Bildhintergrund)
  wildColor() {
    return shadeColor(this.grassColor(), 0.72);
  }

  // Eigene Felder: Wiese in der Farbe der Jahreszeit, mit einer hauchdünnen
  // hellen Linie als Raster. Wildes Land: dunkler, ohne Linie.
  getBaseTileStyle(row, col) {
    if (this.grid[row][col].type === 'locked') {
      return { fill: this.wildColor(), stroke: 0x000000, strokeAlpha: 0.05 };
    }
    return { fill: this.grassColor(), stroke: 0xffffff, strokeAlpha: 0.12 };
  }

  applyBaseTileStyle(row, col) {
    const tile = this.grid[row][col].baseTile;
    if (!tile) return;
    const st = this.getBaseTileStyle(row, col);
    tile.setFillStyle(st.fill, 1);
    tile.setStrokeStyle(1, st.stroke, st.strokeAlpha);
    tile.setAlpha(1.0);
  }

  applyAllTileStyles() {
    this.forEachCell((cell, r, c) => this.applyBaseTileStyle(r, c));
    this.scene.cameras.main.setBackgroundColor(shadeColor(this.grassColor(), 0.64));
  }

  // ─────────── Markierungen (Bauen, Verschieben) ───────────

  highlightAvailableTiles() {
    this.forEachCell((cell) => {
      if (cell.type === 'empty' && cell.baseTile) {
        cell.baseTile.setStrokeStyle(3, 0x24a56a, 1);
        cell.baseTile.setAlpha(0.8);
      }
    });
  }

  highlightMoveTargets(srcRow, srcCol) {
    this.forEachCell((cell, r, c) => {
      if (!cell.baseTile || cell.type === 'locked') return;
      if (r === srcRow && c === srcCol) cell.baseTile.setStrokeStyle(4, 0x4C97FF, 1);      // Quelle = blau
      else if (cell.type === 'empty') cell.baseTile.setStrokeStyle(3, 0x24a56a, 1);        // frei = grün
      else cell.baseTile.setStrokeStyle(3, 0xFF6B35, 1);                                   // belegt = orange (Tausch)
    });
  }

  // Bestimmte Gebäude grün umranden (Ziele beim Umsetzen eines Tiers)
  highlightBuildings(buildingIds) {
    const ids = new Set(buildingIds);
    this.forEachCell((cell) => {
      if (cell.baseTile && cell.building && ids.has(cell.building.id)) {
        cell.baseTile.setStrokeStyle(5, 0x24a56a, 1);
        cell.baseTile.setAlpha(0.85);
      }
    });
  }

  clearHighlights() {
    this.applyAllTileStyles();
  }

  // ─────────── Inhalt eines Feldes ───────────

  // Welche Nachbarn sind Wasser? Bit 1 = oben, 2 = rechts, 4 = unten, 8 = links
  waterMask(row, col) {
    const isWater = (r, c) => {
      const cell = this.cellAt(r, c);
      return !!cell && cell.type === 'empty' && WATER_LANDS[cell.landType];
    };
    return (isWater(row - 1, col) ? 1 : 0) | (isWater(row, col + 1) ? 2 : 0) |
           (isWater(row + 1, col) ? 4 : 0) | (isWater(row, col - 1) ? 8 : 0);
  }

  // Alles Feste, was man auf einem Feld sieht, als kurzer Text. Ändert sich
  // der Text nicht, muss das Feld nicht neu gezeichnet werden.
  tileSignature(row, col) {
    const cell = this.grid[row][col];
    if (cell.type === 'locked') return this.isAlm(col) ? `LA${this.scene.almSystem.unlocked() ? 1 : 0}` : 'L';
    const land = cell.landType || 'gras';
    if (cell.type === 'empty') {
      const fish = land === 'bergsee' ? (this.scene.almSystem.canFish(cell) ? ':fish' : ':done') : '';
      return `E:${land}${WATER_LANDS[land] ? ':' + this.waterMask(row, col) : ''}${fish}`;
    }
    const b = cell.building;
    if (!b) return `${cell.type}:${G.farmhouse?.level || 1}`;
    const config = BUILDING_CONFIG[b.key];
    const parts = [b.key, land, b.constructing ? 'c' + b.buildDaysLeft : ''];
    if (b.key === 'farmhouse') parts.push('fh' + (G.farmhouse?.level || 1));
    if (config && config.cap > 0) parts.push('n' + this.countInBuilding(b, config));
    if (config && config.isProject) parts.push('p' + this.projectLevel(config));
    if (config && config.isService) parts.push('s' + this.serviceLevel(config));
    if (config && config.isBed) {
      const beds = this.scene.bedSystem;
      parts.push('bed' + beds.visualLevel(b) + ':' + beds.daysLeft(b) + (beds.needsWater(b) ? ':dry' : ''));
    }
    if (b.paused) parts.push('paused');
    return parts.join('|');
  }

  // Ausbaustufe eines Ladens (Hofladen, Café, Bauernladen), mindestens 1
  serviceLevel(config) {
    const svc = SERVICE_CONFIG[config.service];
    return Math.max(1, (svc && G[svc.stateKey] && G[svc.stateKey].level) || 1);
  }

  // Ausbaustufe eines Bauprojekts (mindestens 1, sobald es steht)
  projectLevel(config) {
    return Math.max(1, G.projects[config.project]?.level || 1);
  }

  // Zahl für das Schild am Stall: Bewohner bzw. heutige Reiter
  countInBuilding(building, config) {
    if (config.isRiding) return G.animals.filter(a => a._ridingAt === building.id).length;
    return G.animals.filter(a => a.buildingId === building.id).length;
  }

  // Ein Feld neu zeichnen (immer)
  renderTile(row, col) {
    const cell = this.grid[row][col];
    const wasLocked = cell._sig === 'L' || cell._sig === null;
    this.clearTileSprites(row, col);
    this.applyBaseTileStyle(row, col);
    this.renderTileContent(row, col);
    cell._sig = this.tileSignature(row, col);
    if (wasLocked !== (cell._sig === 'L')) this.fenceDirty = true;
  }

  // Alle Felder prüfen und nur die geänderten neu zeichnen; Tiere auffrischen.
  // Rückgabe: Zahl der neu gezeichneten Felder.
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
    if (this.fenceDirty) this.drawFence();
    this.syncActors();
    return redrawn;
  }

  clearTileSprites(row, col) {
    const cell = this.grid[row][col];
    for (const s of Object.values(cell.sprites || {})) {
      if (!s) continue;
      // Endlos-Animationen laufen sonst unsichtbar weiter und bremsen das Spiel
      this.scene.tweens.killTweensOf(s);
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

  // Wildes Land: Büsche und Bäume, dazu ein „+" zum Kaufen
  renderLocked(cell, row, col) {
    const { cx, cy } = this.tileRect(row, col);
    const scene = this.scene;
    const variant = (row * 5 + col * 3) % 4;
    const alm = this.isAlm(col);
    cell.sprites.wild = scene.add.image(cx, cy, alm ? almWildTexture(scene, variant) : wildTexture(scene, variant))
      .setDisplaySize(this.tw, this.th).setDepth(1).setFlipX((row + col) % 2 === 0);
    cell.sprites.plusBg = scene.add.circle(cx, cy - 6, 13, 0xffffff, 0.7).setDepth(2);
    cell.sprites.plus = scene.add.text(cx, cy - 7, '+', {
      font: 'bold 22px Arial', color: '#2e7d32'
    }).setOrigin(0.5).setDepth(2);
    const hint = !alm ? `ab ${this.minLandPrice}€`
      : scene.almSystem.unlocked() ? `ab ${scene.almSystem.cheapestLand()}€` : `ab Level ${ALM_MIN_LEVEL}`;
    cell.sprites.buyHint = scene.add.text(cx, cy + 20, hint, {
      font: 'bold 11px Arial', color: '#ffffff',
      backgroundColor: '#00000055', padding: { x: 4, y: 1 }
    }).setOrigin(0.5).setDepth(2);
  }

  // Zeichnung eines besonderen Feldes (Wald, Bach …) — nichts bei Wiese
  addLandArt(cell, row, col) {
    const landType = cell.landType || 'gras';
    if (landType === 'gras' || !LAND_CONFIG[landType]) return null;
    const { cx, cy } = this.tileRect(row, col);
    const tex = landTexture(this.scene, landType, WATER_LANDS[landType] ? this.waterMask(row, col) : 0);
    if (!tex) return null;
    cell.sprites.landArt = this.scene.add.image(cx, cy, tex).setDisplaySize(this.tw, this.th).setDepth(1);
    return cell.sprites.landArt;
  }

  renderLand(cell, row, col) {
    const { y, cx, cy } = this.tileRect(row, col);
    const scene = this.scene;
    const landType = cell.landType || 'gras';
    const landCfg = LAND_CONFIG[landType];
    if (!this.addLandArt(cell, row, col)) return;

    // Wasser glitzert
    if (WATER_LANDS[landType]) {
      [[-14, 6], [12, -4]].forEach(([dx, dy], i) => {
        const glint = scene.add.rectangle(cx + dx, cy + dy, 10, 2, 0xffffff, 0.8).setDepth(1.1);
        scene.tweens.add({
          targets: glint, x: glint.x + 8, alpha: 0.1,
          duration: 1600 + i * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 400,
        });
        cell.sprites['glint_' + i] = glint;
      });
    }

    // Bergsee: Die Angel wippt, solange heute noch nicht geangelt wurde
    if (landType === 'bergsee' && scene.almSystem.canFish(cell)) {
      cell.sprites.fishHint = scene.add.text(cx + 34, cy - 40, '🎣', { font: '24px Arial' }).setOrigin(0.5).setDepth(10);
      scene.tweens.add({ targets: cell.sprites.fishHint, angle: 14, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    // Was das Feld pro Tag bringt
    let badge = '';
    if (landCfg.income > 0) badge = `+${landCfg.income}€`;
    else if (landCfg.yields) badge = Object.entries(landCfg.yields).map(([k, v]) => `+${v} ${PRODUCT_CONFIG[k]?.emoji || k}`).join(' ');
    else if (landCfg.beauty) badge = `Schönheit +${landCfg.beauty}`;
    else if (landCfg.produces) badge = Object.entries(landCfg.produces).map(([k, v]) => `+${v} ${FOOD_CONFIG[k]?.emoji || k}`).join(' ');
    if (badge) {
      cell.sprites.landBadge = scene.add.text(cx, y + this.th - 12, badge, {
        font: 'bold 12px Arial', color: '#FFE082',
        backgroundColor: '#00000088', padding: { x: 5, y: 1 }
      }).setOrigin(0.5).setDepth(3);
    }
  }

  // Boden unter einem Gebäude: besonderes Land scheint blass durch
  renderGroundUnderBuilding(cell, row, col) {
    const art = this.addLandArt(cell, row, col);
    if (art) art.setAlpha(LAND_HAS_OWN_GROUND[cell.landType] ? 0.55 : 0.4);
  }

  addLabel(cell, cx, y, text, size) {
    cell.sprites.label = this.scene.add.text(cx, y + this.th - 12, text, {
      font: `bold ${size}px Arial`,
      color: '#333333',
      backgroundColor: '#ffffffcc',
      padding: { x: 5, y: 2 }
    }).setOrigin(0.5).setDepth(10);
  }

  renderFarmhouse(cell, row, col) {
    const { y, cx, cy } = this.tileRect(row, col);
    const fhLevel = G.farmhouse?.level || 1;
    this.renderGroundUnderBuilding(cell, row, col);
    cell.sprites.building = farmhouseImage(this.scene, fhLevel, cx, cy - 10, this.tw, this.th);
    addChimneySmoke(this.scene, cell.sprites.building, FARMHOUSE_SMOKE[fhLevel]);
    this.addLabel(cell, cx, y, FARMHOUSE_LEVELS[fhLevel]?.name || 'Farmhaus', 15);
  }

  renderBuilding(cell, row, col) {
    const bldg = cell.building;
    const config = BUILDING_CONFIG[bldg.key];
    if (!config) return;
    const { x, y, cx, cy } = this.tileRect(row, col);
    const scene = this.scene;

    this.renderGroundUnderBuilding(cell, row, col);
    const beds = this.scene.bedSystem;
    const level = config.isProject ? this.projectLevel(config)
      : config.isBed ? beds.visualLevel(bldg)
        : config.isService ? this.serviceLevel(config) : 0;
    cell.sprites.building = buildingImage(scene, bldg.key, cx, cy - 10, this.tw, this.th, level);
    const projectName = config.isProject ? PROJECT_CONFIG[config.project].levels[level]?.name : null;
    if (config.isBed) {
      // Beet: Schild sagt, was ansteht; ein Tropfen heißt „Durst"
      const ripe = beds.isRipe(bldg);
      const days = beds.daysLeft(bldg);
      this.addLabel(cell, cx, y, !bldg.crop ? 'Beet' : ripe ? 'Ernten!' : `noch ${days} ${days === 1 ? 'Tag' : 'Tage'}`, 14);
      if (beds.needsWater(bldg) || ripe) {
        cell.sprites.bedHint = scene.add.text(x + this.tw - 8, y + 8, ripe ? '✨' : '💧', { font: '22px Arial' }).setOrigin(1, 0).setDepth(10);
        scene.tweens.add({ targets: cell.sprites.bedHint, y: y + 3, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    } else if (!config.isDecor) {
      // Läden heißen wie ihre Ausbaustufe (Marktstand, Hofladen, Bio-Hofladen)
      const serviceName = config.isService ? SERVICE_CONFIG[config.service].levels[level]?.name : null;
      this.addLabel(cell, cx, y, projectName || serviceName || config.name, 14);
    }

    // Windmühle: Flügel drehen sich (größere Mühle = schneller)
    if (bldg.key === 'windmuehle') {
      const scale = 0.8 + level * 0.1;
      const blades = millBladesImage(scene, cx, cy - 10 - 30 * scale).setScale(scale * 0.5);
      scene.tweens.add({ targets: blades, angle: 360, duration: 9000 - level * 1500, repeat: -1 });
      cell.sprites.blades = blades;
    }

    // Verarbeitung pausiert
    if (bldg.paused) {
      cell.sprites.paused = scene.add.text(cx, cy - 12, '⏸️', { font: '26px Arial' }).setOrigin(0.5).setDepth(10);
    }

    // Belegung (nur bei Ställen und Reitplätzen)
    if (config.cap > 0) {
      const count = this.countInBuilding(bldg, config);
      const isOver = count > config.cap;
      const isFull = count >= config.cap;
      cell.sprites.badge = scene.add.text(x + this.tw - 6, y + 6, isOver ? `⚠️${count}/${config.cap}` : `${count}/${config.cap}`, {
        font: 'bold 13px Arial',
        color: '#ffffff',
        backgroundColor: isOver ? '#C0392B' : isFull ? '#E74C3C' : '#4C97FF',
        padding: { x: 5, y: 2 }
      }).setOrigin(1, 0).setDepth(10);
    }

    // Baustelle
    if (bldg.constructing) {
      cell.sprites.constructLabel = scene.add.text(cx, cy + 20, `🏗️ ${bldg.buildDaysLeft}T`, {
        font: 'bold 15px Arial',
        color: '#6B4A00',
        backgroundColor: '#FFD700cc',
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5).setDepth(10);
      animateConstruction(scene, cell.sprites.building);
    }
  }

  // ─────────── Zaun ───────────
  // Ein Zaun steht überall dort, wo eigenes Land an wildes Land oder an den
  // Rand der Karte grenzt.
  drawFence() {
    this.fenceDirty = false;
    if (!this.fence) return;
    const edges = [];
    this.forEachCell((cell, r, c) => {
      if (cell.type === 'locked') return;
      const { x, y } = this.tileRect(r, c);
      const x2 = x + this.tw, y2 = y + this.th;
      if (!this.isOwned(r - 1, c)) edges.push({ x1: x, y1: y, x2, y2: y });
      if (!this.isOwned(r + 1, c)) edges.push({ x1: x, y1: y2, x2, y2 });
      if (!this.isOwned(r, c - 1)) edges.push({ x1: x, y1: y, x2: x, y2 });
      if (!this.isOwned(r, c + 1)) edges.push({ x1: x2, y1: y, x2, y2 });
    });
    paintFence(this.fence, edges);
  }

  // ─────────── Tiere ───────────

  // Auslauf eines Stalls bzw. Reitplatzes in Welt-Pixeln
  homeRect(row, col, config) {
    const { x, y } = this.tileRect(row, col);
    if (config.isRiding) {
      return { x1: x + 26, x2: x + this.tw - 26, y1: y + 58, y2: y + this.th - 28 };
    }
    return { x1: x + 20, x2: x + this.tw - 20, y1: y + this.th * 0.7, y2: y + this.th - 24 };
  }

  // Für jedes Tier mit Stall gibt es genau einen Actor. Ein Pferd, das heute
  // Reitstunden gibt, ist auf dem Reitplatz statt im Stall.
  syncActors() {
    const homes = {};
    this.forEachCell((cell, row, col) => {
      const b = cell.building;
      const config = b && BUILDING_CONFIG[b.key];
      if (!config || config.cap <= 0 || b.constructing) return;
      homes[b.id] = { key: `${b.id}@${row},${col}`, riding: !!config.isRiding, count: 0, ...this.homeRect(row, col, config) };
    });

    const homeOf = new Map();
    for (const a of G.animals) {
      const home = (a._ridingAt && homes[a._ridingAt]) || homes[a.buildingId];
      if (!home) continue;
      home.count++;
      homeOf.set(a, home);
    }

    const seen = new Set();
    const sys = this.scene.animalSystem;
    for (const [a, home] of homeOf) {
      seen.add(String(a.id));
      const actor = this.actors[a.id] || (this.actors[a.id] = new AnimalActor(this.scene, a));
      const size = home.count <= 4 ? 44 : home.count <= 8 ? 38 : 30;
      actor.sync(a, sys.getAgeStage(a), home, { size, showBar: home.count <= 8 && !home.riding });
    }

    for (const id of Object.keys(this.actors)) {
      if (!seen.has(id)) {
        this.actors[id].destroy();
        delete this.actors[id];
      }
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
    this.tooltip = this.scene.add.text(cx, y + 6, info, {
      font: 'bold 13px Arial', color: '#fff',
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

export function shadeColor(color, factor) {
  const ch = shift => clamp(Math.round(((color >> shift) & 0xff) * factor), 0, 255);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// Kurzer Text, was ein Feld pro Tag bringt (leer bei normaler Wiese)
export function describeLand(landType, sep = ': ') {
  const cfg = LAND_CONFIG[landType];
  if (!cfg || !landType || landType === 'gras') return '';
  const parts = [];
  if (cfg.income > 0) parts.push(`+${cfg.income}€ pro Tag`);
  if (cfg.yields) {
    for (const [product, amount] of Object.entries(cfg.yields)) {
      parts.push(`+${amount} ${PRODUCT_CONFIG[product]?.emoji || ''} ${PRODUCT_CONFIG[product]?.name || product} pro Tag`);
    }
  }
  if (cfg.beauty) parts.push(`Schönheit +${cfg.beauty}`);
  if (landType === 'bergsee') parts.push('einmal am Tag angeln');
  if (landType === 'almwiese') parts.push('Tiere geben hier 25 % mehr');
  if (cfg.produces) {
    for (const [food, amount] of Object.entries(cfg.produces)) {
      const fc = FOOD_CONFIG[food];
      parts.push(`+${amount} ${fc?.emoji || ''} ${fc?.name || food} pro Tag`);
    }
  }
  const joiner = sep === '\n' ? '\n' : ', ';
  return `${cfg.emoji} ${cfg.name}${parts.length ? sep + parts.join(joiner) : ''}`;
}
