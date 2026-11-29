/* ══════════════════════════════════════
   FarmScene — die Farm (Welt)

   Zuständig für: Start, Kamera, Eingabe auf den Feldern, Tageswechsel,
   Speichern. Alles andere liegt woanders:
   - Spielregeln:  src/systems/
   - Felder zeichnen: src/render/GridRenderer.js
   - Fenster, Meldungen, Kopfzeile: UIScene und src/ui/
   ══════════════════════════════════════ */

import { applyEmojiFallbacks, clamp } from '../utils/helpers.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { MATH_LEVELS } from '../config/learn.js';
import { ALM_MIN_LEVEL } from '../config/alm.js';
import { G, SaveManager } from '../utils/SaveManager.js';
import { GRID_COLS, GRID_ROWS, createStartGrid, padGrid, resetGameState } from '../systems/FarmSetup.js';
import { AnimalSystem } from '../systems/AnimalSystem.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { BuildingSystem } from '../systems/BuildingSystem.js';
import { WeatherSystem } from '../systems/WeatherSystem.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { OrderSystem } from '../systems/OrderSystem.js';
import { ResearchSystem } from '../systems/ResearchSystem.js';
import { RidingSystem } from '../systems/RidingSystem.js';
import { ProcessingSystem } from '../systems/ProcessingSystem.js';
import { ProjectSystem } from '../systems/ProjectSystem.js';
import { TournamentSystem } from '../systems/TournamentSystem.js';
import { GoalSystem } from '../systems/GoalSystem.js';
import { AlbumSystem } from '../systems/AlbumSystem.js';
import { RoutineSystem } from '../systems/RoutineSystem.js';
import { JobSystem } from '../systems/JobSystem.js';
import { EventSystem } from '../systems/EventSystem.js';
import { LearnSystem } from '../systems/LearnSystem.js';
import { TutorialSystem } from '../systems/TutorialSystem.js';
import { UndoSystem } from '../systems/UndoSystem.js';
import { BedSystem } from '../systems/BedSystem.js';
import { CareSystem } from '../systems/CareSystem.js';
import { HelperSystem } from '../systems/HelperSystem.js';
import { MailSystem } from '../systems/MailSystem.js';
import { AlmSystem } from '../systems/AlmSystem.js';
import { DaySystem } from '../systems/DaySystem.js';
import { Sound } from '../audio/Sound.js';
import { birthSparkle, getUiScene, playDayTransition, playToastSound, spawnAnimalHearts } from '../render/effects.js';
import { GridRenderer } from '../render/GridRenderer.js';
import { FarmLife } from '../render/FarmLife.js';
import { UI } from '../ui/kit.js';
import { closeStallPanel, openBuildingPanel } from '../ui/panels/StallPanel.js';
import { openFarmhousePanel } from '../ui/panels/InfoPanels.js';
import { openSavePickerPanel } from '../ui/panels/TradePanels.js';
import { openBuildMenu, openLandMenu } from '../ui/panels/ListMenus.js';
import { DayReportSetting, openDayReport } from '../ui/panels/DayReportPanel.js';
import { openLakePanel } from '../ui/panels/FarmworkPanels.js';

// Zoom und Tipp-Strecke gelten für eine 1920 Pixel breite Zeichenfläche und
// werden auf die echte Breite umgerechnet (UI.px).
export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 3.0;
export const TAP_MAX_DISTANCE = 10;   // mehr Bewegung = Schieben statt Tippen
export const LONG_PRESS_MS = 400;     // so lange halten = Gebäude verschieben

export class FarmScene extends Phaser.Scene {
  constructor() {
    super('FarmScene');
    this.GRID_COLS = GRID_COLS;
    this.GRID_ROWS = GRID_ROWS;
    this.TILE_WIDTH = 128;
    this.TILE_HEIGHT = 128;
    this.resetSceneState();
  }

  // Alles, was nur für einen Durchlauf der Szene gilt. Phaser benutzt
  // dasselbe Szenen-Objekt wieder, wenn man aus dem Menü zurückkommt —
  // ohne diesen Reset bliebe z. B. ein gesperrter „Nächster Tag"-Knopf hängen.
  resetSceneState() {
    this.grid = [];
    this._seasonDecor = [];
    this._dayTransitioning = false;
    this._captured = null;       // gesammelte Meldungen, solange ein Tag berechnet wird
    this._pendingToasts = [];
    this._lastHeartCheck = 0;
    // Eingabe
    this._press = null;          // { tile, panned, longPress } solange ein Finger/die Maus unten ist
    this._lastPinchDist = null;
    this.longPressTimer = null;
    this.animalMove = null;      // ID des Tiers, das gerade in einen anderen Stall umzieht
    this.region = 'farm';        // welches Gebiet die Kamera zeigt: 'farm' oder 'alm'
    // Kamera: laufender Zoom, Schwung beim Schieben, letzter Tipp ins Leere
    this._zoomTween = null;
    this._zoomTarget = null;
    this._panSpeed = null;
    this._glide = null;
    this._lastEmptyTap = 0;
    // Schärfe der Schrift in der Welt (folgt dem Zoom)
    this.worldTextRes = null;
    this._worldTextTimer = null;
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
    this.ridingSystem = new RidingSystem(this);
    this.processingSystem = new ProcessingSystem(this);
    this.projectSystem = new ProjectSystem(this);
    this.tournamentSystem = new TournamentSystem(this);
    this.goalSystem = new GoalSystem(this);
    this.albumSystem = new AlbumSystem(this);
    this.routineSystem = new RoutineSystem(this);
    this.jobSystem = new JobSystem(this);
    this.eventSystem = new EventSystem(this);
    this.learnSystem = new LearnSystem(this);
    this.tutorialSystem = new TutorialSystem(this);
    this.undoSystem = new UndoSystem(this);
    this.bedSystem = new BedSystem(this);
    this.careSystem = new CareSystem(this);
    this.helperSystem = new HelperSystem(this);
    this.mailSystem = new MailSystem(this);
    this.almSystem = new AlmSystem(this);
    this.gridRenderer = new GridRenderer(this);

    const isLoaded = !(data && data.newGame) && !!G._savedGrid;
    if (isLoaded) {
      // Geladenes Spiel — Raster aus dem Spielstand
      this.grid = padGrid(SaveManager.deserializeGrid(G._savedGrid), this.GRID_ROWS, this.GRID_COLS);
      G._savedGrid = null;
      // Altlasten aus älteren Spielständen aufräumen (nur Daten, vor dem Zeichnen)
      this.buildingSystem.repairAnimalHomes();
      this.albumSystem.syncFromAnimals();
    } else {
      // Neues Spiel
      G._savedGrid = null;
      resetGameState();
      G._activeSlot = (data && data.slotId) || null;
      G._farmName = (data && data.farmName) || 'Meine Farm';
      G.easy = !!(data && data.easy);
      if (data && MATH_LEVELS[data.math]) G.learn.math = data.math;
      G.weather = this.weatherSystem.generateWeather();
      this.grid = createStartGrid(this.GRID_ROWS, this.GRID_COLS);
    }

    this.orderSystem.generateOrders();

    // Ziele anlegen. Auf einer Farm, die es schon länger gibt, gelten
    // bereits erreichte Ziele als erledigt.
    const goalsAreNew = this.goalSystem.init();

    this.gridRenderer.createGrid();
    this.setupCamera();
    this.setupInput();

    // Jahreszeit: Hintergrund, Wiesenfarbe, Schmuck
    this.weatherSystem.applySeasonVisuals();

    // Besucher und Traktor (nur Zierde)
    this.farmLife = new FarmLife(this);

    // Bedienung über der Farm
    this.scene.launch('UIScene');

    if (isLoaded) {
      this.showToast('💾 Spiel geladen!');
      if (this.mailSystem.inbox().length > 0) this.showToast('📮 Du hast Post! Schau links bei den Zielen.');
      if (goalsAreNew) this.showToast('🎯 Neu: Ziele! Schau links oben.');
      // Läden, die es bisher nur im Menü gab, auf den Hof stellen
      this.buildingSystem.syncServiceBuildings();
    } else {
      // Neue Farm sofort sichern, damit sie im Menü erscheint
      SaveManager.autoSave(this.grid);
    }
  }

  // ─────────── Verbindung zur Bedienung ───────────

  // Die UIScene, sobald sie läuft (sonst null)
  ui() {
    return getUiScene(this);
  }

  updateHUD() {
    const ui = this.ui();
    if (ui) ui.updateAll();
  }

  showToast(message) {
    // Während der Tag berechnet wird, sammeln wir die Meldungen für den Tagesbericht
    if (this._captured) { this._captured.push(message); return; }
    const ui = this.ui();
    if (ui) {
      ui.toasts.show(message);
      playToastSound(message);
    } else {
      this._pendingToasts.push(message);
    }
  }

  // Meldungen zeigen, die anfielen, bevor die Bedienung bereit war
  flushPendingToasts() {
    const pending = this._pendingToasts;
    this._pendingToasts = [];
    pending.forEach(m => this.showToast(m));
  }

  // ─────────── Rückgängig ───────────

  // Führt etwas aus, das man bereuen könnte (Verkauf, Abriss), und bietet
  // danach kurz „Rückgängig" an.
  withUndo(label, action) {
    this.undoSystem.remember(label);
    action();
    const ui = this.ui();
    if (ui) ui.showUndo(label);
  }

  // ─────────── Tier in einen anderen Stall umsetzen ───────────

  startAnimalMove(animal) {
    const targets = this.animalSystem.moveTargets(animal);
    if (targets.length === 0) {
      this.showToast(`⚠️ Für ${animal.name} ist kein anderer Stall frei.`);
      return false;
    }
    closeStallPanel(this);
    this.animalMove = animal.id;
    this.gridRenderer.highlightBuildings(targets.map(b => b.id));
    this.showToast(`↔️ Wohin soll ${animal.name}? Tippe auf einen Stall mit grünem Rand.`);
    return true;
  }

  finishAnimalMove(row, col) {
    const animal = G.animals.find(a => a.id === this.animalMove);
    const building = this.grid[row][col].building;
    this.animalMove = null;
    this.clearHighlights();
    if (!animal || !this.animalSystem.moveAnimal(animal, building)) {
      this.showToast('❌ Dort ist kein Platz. Der Umzug ist abgebrochen.');
      return;
    }
    this.showToast(`↔️ ${animal.name} ist umgezogen: ${BUILDING_CONFIG[building.key].name}`);
    this.renderAllTiles();
    this.updateHUD();
    openBuildingPanel(this, row, col);
  }

  // ─────────── Zeichnen (an den GridRenderer weitergereicht) ───────────

  renderTile(row, col) {
    this.gridRenderer.renderTile(row, col);
    // Nachbarn (z. B. Wasser, das sich verbindet), Zaun und Tiere mitziehen
    this.gridRenderer.renderAll();
  }
  renderAllTiles() { this.gridRenderer.renderAll(); }
  applyAllTileStyles() { this.gridRenderer.applyAllTileStyles(); }
  highlightAvailableTiles() { this.gridRenderer.highlightAvailableTiles(); }
  highlightMoveTargets(row, col) { this.gridRenderer.highlightMoveTargets(row, col); }
  clearHighlights() { this.gridRenderer.clearHighlights(); }

  // ─────────── Tageswechsel ───────────

  nextDay() {
    if (this._dayTransitioning) return;
    this._dayTransitioning = true;
    closeStallPanel(this);

    playDayTransition(this, () => {
      // Ein neuer Tag: „Rückgängig" für gestern gibt es nicht mehr
      this.undoSystem.clear();
      const uiNow = this.ui();
      if (uiNow) { uiNow.hideUndo(); uiNow.autoElapsed = 0; }

      // Spielregeln für den neuen Tag (ohne Anzeige). Meldungen sammeln.
      this._captured = [];
      const report = this.daySystem.advanceDay();

      // Jahreszeit sichtbar machen
      this.weatherSystem.applySeasonVisuals();
      const notes = this._captured;
      this._captured = null;

      // Speichern und den Morgen dieses Tages für „Frühere Tage" merken
      SaveManager.autoSave(this.grid, { snapshot: true });
      this.renderAllTiles();
      this.updateHUD();
      this._dayTransitioning = false;

      // Morgens ein Bericht — oder, wenn abgeschaltet, die Meldungen wie früher
      if (DayReportSetting.isOn()) openDayReport(this, report, notes);
      else notes.forEach(m => this.showToast(m));

      // Neugeborene funkeln
      if (report.births.length) birthSparkle(this, G.animals.filter(a => a.age === 0).map(a => a.id));
    });
  }

  // ─────────── Speichern ───────────

  manualSave() {
    if (G._activeSlot) this.saveToSlot(G._activeSlot);
    else openSavePickerPanel(this);
  }

  saveToSlot(slotId) {
    // Liegt auf dem Platz eine andere Farm, wandert sie in den Papierkorb
    if (G._activeSlot !== slotId) SaveManager.clearFarmSlot(slotId);
    G._activeSlot = slotId;
    const name = G._farmName ? `${G._farmName} — Tag ${G.day}` : SaveManager.generateSlotName();
    const ok = SaveManager.save(slotId, this.grid, name);
    this.showToast(ok ? '💾 Gespeichert!' : '⚠️ Speichern fehlgeschlagen!');
    return ok;
  }

  // ─────────── Kamera ───────────

  setupCamera() {
    const cam = this.cameras.main;

    // Start: ganze Farm sichtbar, in der Fläche zwischen den Leisten
    this.fitCamera(1.0);

    // Mausrad / Trackpad: mit Strg zoomen, sonst schieben
    this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) => {
      // Ist ein Fenster offen, rollt das Mausrad dessen Liste, nicht die Farm
      const ui = this.ui();
      if (ui && ui.hasModalPanel()) return;
      if (pointer.event.ctrlKey) {
        // Zoom zur Stelle unter dem Mauszeiger
        this.zoomBy(deltaY < 0 ? 0.05 : -0.05, { x: pointer.x, y: pointer.y, animate: false });
      } else {
        cam.scrollX += deltaX * 0.5 * UI.px(this) / cam.zoom;
        cam.scrollY += deltaY * 0.5 * UI.px(this) / cam.zoom;
      }
    });

    this.input.addPointer(1); // zweiter Finger für Zwei-Finger-Zoom

    // Ändert sich die Größe der Zeichenfläche (Fenster, Drehen des iPads),
    // die Farm wieder ganz zeigen
    const onResize = (gameSize, baseSize, displaySize, previousWidth, previousHeight) => {
      const changed = (previousWidth && previousWidth !== gameSize.width) || (previousHeight && previousHeight !== gameSize.height);
      if (changed) this.events.once('preupdate', () => this.fitCamera(1.0));
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => this.scale.off('resize', onResize));
  }

  // delta in Zoom-Schritten der Grundbreite (0.2 = ein Knopfdruck).
  //   x, y:    Stelle auf dem Bildschirm, die beim Zoomen stehen bleibt
  //            (ohne Angabe: die Bildmitte)
  //   animate: weich gleiten (Knöpfe) oder sofort (Mausrad, zwei Finger)
  zoomBy(delta, { x, y, animate = true } = {}) {
    const cam = this.cameras.main;
    const px = UI.px(this);
    const from = this._zoomTarget !== null ? this._zoomTarget : cam.zoom;
    const target = Phaser.Math.Clamp(from + delta * px, ZOOM_MIN * px, ZOOM_MAX * px);
    const ax = x !== undefined ? x : cam.width / 2;
    const ay = y !== undefined ? y : cam.height / 2;
    const anchor = cam.getWorldPoint(ax, ay);

    // Zoom setzen und so schieben, dass der Anker-Punkt an seiner Stelle bleibt
    const apply = (zoom) => {
      cam.setZoom(zoom);
      this.updateCameraBounds();
      cam.setScroll(
        anchor.x - cam.width / 2 - (ax - cam.width / 2) / zoom,
        anchor.y - cam.height / 2 - (ay - cam.height / 2) / zoom,
      );
    };

    this.stopGlide();
    if (this._zoomTween) { this._zoomTween.stop(); this._zoomTween = null; }
    if (!animate) {
      this._zoomTarget = null;
      apply(target);
    } else {
      this._zoomTarget = target;
      this._zoomTween = this.tweens.addCounter({
        from: cam.zoom, to: target, duration: 200, ease: 'Sine.easeOut',
        onUpdate: tween => apply(tween.getValue()),
        onComplete: () => { this._zoomTween = null; this._zoomTarget = null; },
      });
    }
    this.scheduleWorldText();
  }

  // Schwung nach dem Schieben anhalten
  stopGlide() {
    if (this._glide) { this._glide.stop(); this._glide = null; }
  }

  // Schilder und Zahlen in der Welt so groß zeichnen, wie sie beim aktuellen
  // Zoom zu sehen sind. Zu klein gezeichnet wäre die Schrift unscharf, zu
  // groß gezeichnet würde sie beim Verkleinern flimmern.
  refreshWorldText() {
    const res = clamp(Math.round(this.cameras.main.zoom * 4) / 4, 0.5, 4);
    if (res === this.worldTextRes) return;
    this.worldTextRes = res;
    const visit = (list) => {
      for (const obj of list) {
        if (obj.type === 'Text') obj.setResolution(res);
        else if (obj.list) visit(obj.list);
      }
    };
    visit(this.children.list);
  }

  // Beim Zoomen erst neu zeichnen, wenn der Zoom kurz stillsteht
  scheduleWorldText() {
    if (this._worldTextTimer) this._worldTextTimer.remove();
    this._worldTextTimer = this.time.delayedCall(150, () => {
      this._worldTextTimer = null;
      this.refreshWorldText();
    });
  }

  // Wie weit man schieben darf: Die Farm kann höchstens bis kurz vor die
  // Bildmitte wandern, also nie ganz aus dem Bild. Die Grenze hängt vom Zoom
  // ab (weit herausgezoomt sieht man mehr Umland).
  updateCameraBounds() {
    const cam = this.cameras.main;
    const world = this.gridRenderer.worldSize();
    const mx = (this.scale.width / cam.zoom) * 0.45;
    const my = (this.scale.height / cam.zoom) * 0.45;
    cam.setBounds(-mx, -my, world.width + 2 * mx, world.height + 2 * my);
  }

  resetCamera() {
    this.fitCamera(1.0);
  }

  // Kamera so einstellen, dass die ganze Farm zwischen Kopfzeile und
  // Aktionsleiste Platz hat (höchstens maxZoom).
  fitCamera(maxZoom) {
    const cam = this.cameras.main;
    this.stopGlide();
    if (this._zoomTween) { this._zoomTween.stop(); this._zoomTween = null; }
    this._zoomTarget = null;
    const world = this.gridRenderer.regionRect(this.region);   // nur das gezeigte Gebiet einpassen
    const s = UI.computeScale(this);
    const top = 90 * s, bottom = 56 * s;                      // Höhe der Leisten in Bildschirm-Pixeln
    const freeH = Math.max(100, this.scale.height - top - bottom);
    cam.setZoom(Math.min(this.scale.width / world.width, freeH / world.height, maxZoom * UI.px(this)));
    this.updateCameraBounds();
    // Mitte der Farm in die Mitte der freien Fläche
    cam.centerOn(world.centerX, world.centerY - (top - bottom) / 2 / cam.zoom);
    this.refreshWorldText();
  }

  // Zwischen Farm und Alm wechseln
  showRegion(region) {
    this.region = region === 'alm' && this.almSystem.exists() ? 'alm' : 'farm';
    this.fitCamera(1.0);
    if (this.region === 'alm' && !this.almSystem.unlocked()) {
      this.showToast(`🏔️ Das ist die Alm. Ab Level ${ALM_MIN_LEVEL} kannst du hier Land kaufen.`);
    }
    this.updateHUD();
  }

  // ─────────── Eingabe ───────────
  // Tippen auf ein Feld = drücken und loslassen ohne zu schieben.
  // Schieben = Farm verschieben. Lange halten = Gebäude verschieben.
  // Zwei Finger = zoomen.

  setupInput() {
    const cam = this.cameras.main;

    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-PLUS', () => this.zoomBy(0.2));
      this.input.keyboard.on('keydown-MINUS', () => this.zoomBy(-0.2));
      this.input.keyboard.on('keydown-ZERO', () => this.resetCamera());
    }

    this.input.on('pointerdown', (pointer) => {
      // Ist ein Fenster offen, gehört die Eingabe dem Fenster
      const ui = this.ui();
      if (ui && ui.hasModalPanel()) { this._press = null; return; }
      this.stopGlide();
      this._panSpeed = null;
      Sound.unlock();
      const tile = this.tileAt(pointer);
      this._press = { tile, panned: false, longPress: false };
      this.cancelLongPress();

      // Lange halten auf einem Gebäude → verschieben
      const modes = this.buildingSystem.buildMode || this.buildingSystem.dragBuilding;
      if (tile && !modes) {
        const cell = this.grid[tile.row][tile.col];
        if (cell.type !== 'empty' && cell.type !== 'locked') {
          this.longPressTimer = this.time.delayedCall(LONG_PRESS_MS, () => {
            this.longPressTimer = null;
            // Nur wenn der Finger wirklich noch unten ist (das Loslassen kann
            // über einer Leiste passiert sein und kam dann hier nicht an)
            if (!this._press || this._press.panned || !pointer.isDown) return;
            this._press.longPress = true;
            closeStallPanel(this);
            this.buildingSystem.startDrag(tile.row, tile.col);
          });
        }
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (!this._press) return;

      // Zwei Finger: zoomen
      const p1 = this.input.pointer1, p2 = this.input.pointer2;
      if (p1 && p2 && p1.isDown && p2.isDown) {
        const dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        // Zoom zur Mitte zwischen den beiden Fingern
        if (this._lastPinchDist !== null) {
          this.zoomBy((dist - this._lastPinchDist) * 0.005 / UI.px(this), { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2, animate: false });
        }
        this._lastPinchDist = dist;
        this._press.panned = true;
        this.cancelLongPress();
        return;
      }

      if (!pointer.isDown) return;
      // Erst ab einer kleinen Strecke gilt es als Schieben (Finger wackeln beim Tippen)
      if (!this._press.panned && pointer.getDistance() <= TAP_MAX_DISTANCE * UI.px(this)) return;
      if (this._press.longPress) return; // Gebäude wird gerade verschoben

      this._press.panned = true;
      this.cancelLongPress();
      const dx = pointer.x - pointer.prevPosition.x, dy = pointer.y - pointer.prevPosition.y;
      cam.scrollX -= dx / cam.zoom;
      cam.scrollY -= dy / cam.zoom;
      this._panSpeed = { x: dx, y: dy, time: this.time.now };
    });

    // Außerhalb des Spiels losgelassen: kein Tippen
    this.input.on('pointerupoutside', () => {
      this.cancelLongPress();
      this._lastPinchDist = null;
      this._press = null;
    });

    this.input.on('pointerup', (pointer) => {
      this.cancelLongPress();
      this._lastPinchDist = null;
      const press = this._press;
      this._press = null;
      if (!press) return;

      // Nach dem Schieben gleitet die Farm noch ein Stück weiter
      if (press.panned) {
        const speed = this._panSpeed;
        this._panSpeed = null;
        if (speed && this.time.now - speed.time < 60 && Math.abs(speed.x) + Math.abs(speed.y) > 4 * UI.px(this)) {
          this._glide = this.tweens.add({
            targets: cam, scrollX: cam.scrollX - speed.x * 9 / cam.zoom, scrollY: cam.scrollY - speed.y * 9 / cam.zoom,
            duration: 450, ease: 'Cubic.easeOut', onComplete: () => { this._glide = null; },
          });
        }
        return;
      }
      if (press.longPress) return;

      // Doppeltipp neben die Felder: heranzoomen (ganz herangezoomt: zurück zur Übersicht)
      if (!press.tile) {
        if (this.isPointerOnHud(pointer)) return;
        const now = this.time.now;
        if (now - this._lastEmptyTap < 350) {
          this._lastEmptyTap = 0;
          if (cam.zoom >= ZOOM_MAX * UI.px(this) * 0.95) this.resetCamera();
          else this.zoomBy(0.6, { x: pointer.x, y: pointer.y });
        } else {
          this._lastEmptyTap = now;
        }
        return;
      }
      const tile = this.tileAt(pointer);
      if (tile && tile.row === press.tile.row && tile.col === press.tile.col) {
        this.onTileClick(tile.row, tile.col);
      }
    });
  }

  cancelLongPress() {
    if (this.longPressTimer) {
      this.longPressTimer.remove();
      this.longPressTimer = null;
    }
  }

  // Liegt der Zeiger auf der oberen oder unteren Leiste der Bedienung?
  isPointerOnHud(pointer) {
    const ui = this.ui();
    return ui ? ui.isOverHud(pointer) : false;
  }

  // Feld unter dem Zeiger (oder null: Leiste, Rand)
  tileAt(pointer) {
    if (this.isPointerOnHud(pointer)) return null;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return this.gridRenderer.tileAtWorld(world.x, world.y);
  }

  // Bauen oder Verschieben abbrechen (Esc)
  cancelModes() {
    if (this.animalMove) {
      this.animalMove = null;
      this.clearHighlights();
      this.showToast('❌ Umzug abgebrochen');
    } else if (this.buildingSystem.buildMode) {
      this.buildingSystem.exitBuildMode();
      this.showToast('❌ Bau abgebrochen');
    } else if (this.buildingSystem.dragBuilding) {
      this.buildingSystem.cancelDrag();
      this.showToast('❌ Verschieben abgebrochen');
    }
  }

  // ─────────── Tippen auf ein Feld ───────────

  onTileClick(row, col) {
    closeStallPanel(this);

    // Bau-Modus aktiv → Platzieren
    if (this.buildingSystem.buildMode) {
      this.buildingSystem.placeBuilding(row, col);
      this.updateHUD();
      return;
    }

    // Verschieben aktiv → Ablegen
    if (this.buildingSystem.dragBuilding) {
      this.buildingSystem.handleDrop(row, col);
      return;
    }

    // Ein Tier zieht um → Ziel-Stall
    if (this.animalMove) {
      this.finishAnimalMove(row, col);
      return;
    }

    const cell = this.grid[row][col];

    // Kurzes Zucken als Rückmeldung
    if (cell.baseTile) {
      this.tweens.add({ targets: cell.baseTile, scaleX: 0.9, scaleY: 0.9, duration: 80, yoyo: true });
    }

    if (cell.type === 'locked') {
      openLandMenu(this, row, col);
    } else if (cell.type === 'empty' && cell.landType === 'bergsee') {
      openLakePanel(this, row, col);
    } else if (cell.type === 'empty') {
      openBuildMenu(this, row, col);
    } else if (cell.type === 'farmhouse') {
      openFarmhousePanel(this); // altes 2x2-Farmhaus aus frühen Spielständen
    } else if (cell.building) {
      openBuildingPanel(this, row, col);
    }
  }

  // ─────────── Game Loop ───────────

  update(time) {
    // Herzchen für glückliche/trächtige Tiere (gedrosselt)
    if (time - this._lastHeartCheck > 200) {
      this._lastHeartCheck = time;
      spawnAnimalHearts(this, this.gridRenderer.actors);
    }
  }
}
