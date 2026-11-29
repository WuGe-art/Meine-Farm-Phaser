/* ══════════════════════════════════════
   UIScene — Bedienung über der Farm

   Läuft parallel zur FarmScene und zoomt nicht mit. Hier leben:
   - Kopfzeile und Aktionsleiste
   - Meldungen (Toasts)
   - alle Fenster (siehe src/ui/)
   iPad-kompatibel mit Safe Area
   ══════════════════════════════════════ */

import { clamp, formatNumber } from '../utils/helpers.js';
import { FOOD_CONFIG, PRODUCT_CONFIG } from '../config/animals.js';
import { DAYS_PER_SEASON, WEATHER_TYPES } from '../config/constants.js';
import { G, SaveManager } from '../utils/SaveManager.js';
import { Sound } from '../audio/Sound.js';
import { WeatherFx } from '../render/WeatherFx.js';
import { UI, uiAskText, uiOnClick, uiShadow } from '../ui/kit.js';
import { UIToasts } from '../ui/Toasts.js';
import { GoalChips } from '../ui/GoalChips.js';
import { TutorialBubble } from '../ui/TutorialBubble.js';
import { openFoodShopPanel, openSellPanel } from '../ui/panels/TradePanels.js';
import { openAnimalShop } from '../ui/panels/ListMenus.js';
import { openAnimalListPanel } from '../ui/panels/AnimalListPanel.js';
import { openAlbumPanel } from '../ui/panels/AlbumPanel.js';

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
    this.ready = false;
  }

  create() {
    // Bedienung so vergrößern, dass sie auf diesem Bildschirm gut lesbar ist.
    // this.W / this.H ist die Größe der Bedien-Fläche — alle Fenster rechnen damit.
    const { w, h } = UI.applyScale(this);
    this.farmScene = this.scene.get('FarmScene');
    this.panels = [];
    this.toasts = new UIToasts(this);
    this.weatherFx = new WeatherFx(this);
    this.goalChips = new GoalChips(this, this.farmScene);
    this.tutorial = new TutorialBubble(this, this.farmScene);
    this.spots = {};            // Stellen, auf die die Start-Hilfe zeigen kann
    this.undoChip = null;

    // ─── OBERE STATUSLEISTE ───
    const topBarH = 60;
    // Interaktiv, damit Klicks auf die Leiste nicht die Farm darunter treffen
    this.topBar = this.add.rectangle(w / 2, 0, w, topBarH, 0xFF6B35, 0.95).setOrigin(0.5, 0).setInteractive();
    // Heller Schein oben auf der Leiste, weicher Schatten darunter
    const sheen = this.add.graphics();
    sheen.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, 0.2, 0.2, 0, 0);
    sheen.fillRect(0, 0, w, topBarH * 0.6);
    sheen.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0.2, 0.2, 0, 0);
    sheen.fillRect(0, topBarH, w, 9);

    // LINKS: Farm-Name (anklickbar) und Geld
    this.farmNameText = this.add.text(15, 6, '', { font: 'bold 19px Arial', color: '#FFD700' });
    uiOnClick(this.farmNameText, () => this.renameFarm());
    this.moneyText = this.add.text(15, 32, '', { font: 'bold 21px Arial', color: '#ffffff' });

    // MITTE, Zeile 1: Level mit XP-Balken, Zahl der Tiere
    this.levelText = this.add.text(0, 6, '', { font: 'bold 15px Arial', color: '#FFE0B2' });
    this.xpBarBg = this.add.rectangle(0, 15, 110, 10, 0x000000, 0.28).setOrigin(0, 0.5);
    this.xpBarFill = this.add.rectangle(0, 15, 0, 10, 0xFFD700, 1).setOrigin(0, 0.5).setRounded(5);
    this.xpText = this.add.text(0, 8, '', { font: '12px Arial', color: '#FFE0B2' });
    this.animalText = this.add.text(0, 6, '', { font: '15px Arial', color: '#FFE0B2' });
    uiOnClick(this.animalText, () => openAnimalListPanel(this.farmScene));

    // MITTE, Zeile 2: Tag, Jahreszeit, Wetter mit Vorhersage
    this.dayText = this.add.text(0, 32, '', { font: 'bold 16px Arial', color: '#ffffff' });
    this.seasonText = this.add.text(0, 33, '', { font: '15px Arial', color: '#FFE0B2' });
    uiOnClick(this.seasonText, () => this.toasts.show(this.farmScene.weatherSystem.describeSeason()));
    this.weatherText = this.add.text(0, 33, '', { font: '15px Arial', color: '#ffffff' });

    // Vorräte: eigener Streifen unter der Kopfzeile
    this.resourceText = this.add.text(w / 2, topBarH + 4, '', {
      font: '14px Arial', color: '#ffffff', backgroundColor: '#00000077', padding: { x: 10, y: 3 }
    }).setOrigin(0.5, 0);

    // RECHTS: Buttons — von rechts nach links mit festem Abstand
    const btnY = 22;

    this.nextDayBtn = this.add.text(w - 12, btnY, '🌅 Nächster Tag', {
      font: 'bold 16px Arial', color: '#fff',
      backgroundColor: '#C04010', padding: { x: 14, y: 8 }
    }).setOrigin(1, 0.5);
    uiOnClick(this.nextDayBtn, () => this.farmScene.nextDay());
    this.nextDayBtn.on('pointerover', () => this.nextDayBtn.setAlpha(0.85));
    this.nextDayBtn.on('pointerout', () => this.nextDayBtn.setAlpha(1));

    // Berechne Position links vom "Nächster Tag" Button
    const nextDayRight = 12;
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
    // Links davon endet der Platz für die Texte der Mitte
    this.topBarRightEdge = w - nextDayRight - nextDayWidth - menuWidth - this.saveBtn.width - 16;

    // Ton und Musik: rechts unter der Kopfzeile
    const toggleStyle = { font: '18px Arial', color: '#333', backgroundColor: '#ffffffcc', padding: { x: 8, y: 4 } };
    this.soundBtn = this.add.text(w - 12, topBarH + 8, '', toggleStyle).setOrigin(1, 0);
    this.musicBtn = this.add.text(w - 58, topBarH + 8, '🎵', toggleStyle).setOrigin(1, 0);
    const refreshToggles = () => {
      this.soundBtn.setText(Sound.isEnabled() ? '🔊' : '🔇');
      this.musicBtn.setAlpha(Sound.isMusicOn() && Sound.isEnabled() ? 1 : 0.45);
    };
    uiOnClick(this.soundBtn, () => {
      Sound.setEnabled(!Sound.isEnabled());
      refreshToggles();
      this.toasts.show(Sound.isEnabled() ? '🔊 Ton an' : '🔇 Ton aus');
    });
    uiOnClick(this.musicBtn, () => {
      if (!Sound.isEnabled()) Sound.setEnabled(true);
      Sound.setMusic(!Sound.isMusicOn());
      refreshToggles();
      this.toasts.show(Sound.isMusicOn() ? '🎵 Musik an' : '🎵 Musik aus');
    });
    refreshToggles();

    // ─── UNTERE AKTIONSLEISTE (iPad-safe) ───
    const bottomY = h - 30;
    uiShadow(this, 8, bottomY - 25, w - 16, 50, 18);
    this.bottomBar = this.add.rectangle(w / 2, bottomY, w - 16, 50, 0x263238, 0.92).setRounded(18).setInteractive();

    const farm = this.farmScene;
    const actions = [
      { emoji: '☀️', text: 'Morgen-Runde', key: 'round', cb: () => farm.routineSystem.morningRound() },
      { emoji: '🌿', text: 'Füttern',      cb: () => farm.animalSystem.feedAll() },
      { emoji: '💕', text: 'Züchten',      cb: () => farm.animalSystem.breedAll() },
      { emoji: '📦', text: 'Verkauf',      key: 'sell', cb: () => openSellPanel(farm) },
      { emoji: '🛒', text: 'Futter',       cb: () => openFoodShopPanel(farm) },
      { emoji: '🐾', text: 'Neues Tier',   key: 'buy', cb: () => openAnimalShop(farm) },
      { emoji: '📋', text: 'Meine Tiere',  cb: () => openAnimalListPanel(farm) },
      { emoji: '📖', text: 'Album',        cb: () => openAlbumPanel(farm) },
      { emoji: '📊', text: 'Menü',         cb: () => this.scene.launch('ShopScene', { tab: 'overview' }) },
    ];

    const spacing = w / actions.length;

    actions.forEach((a, i) => {
      const bx = spacing / 2 + i * spacing;
      if (a.key) this.spots[a.key] = { x: bx, y: bottomY - 28 };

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
    // Zwischen Farm und Alm wechseln
    this.regionBtn = this.add.text(190, zoomY, '', { ...zoomStyle, font: 'bold 16px Arial', padding: { x: 10, y: 8 } });
    uiOnClick(this.regionBtn, () => this.farmScene.showRegion(this.farmScene.region === 'alm' ? 'farm' : 'alm'));

    // ─── Zeit läuft von selbst (Menü → Extras) ───
    // Ein schmaler Balken unter „Nächster Tag" füllt sich; ist er voll, beginnt
    // der nächste Tag. Solange ein Fenster offen ist, wartet die Zeit.
    this.autoElapsed = 0;
    const barW = this.nextDayBtn.width;
    this.autoBarBg = this.add.rectangle(w - 12, btnY + 21, barW, 4, 0x000000, 0.3).setOrigin(1, 0.5).setVisible(false);
    this.autoBar = this.add.rectangle(w - 12 - barW, btnY + 21, 0, 4, 0xffe082, 1).setOrigin(0, 0.5).setRounded(2).setVisible(false);
    this.time.addEvent({
      delay: 1000, loop: true,
      callback: () => {
        const on = G.autoDay > 0;
        this.autoBarBg.setVisible(on);
        this.autoBar.setVisible(on);
        if (!on) { this.autoElapsed = 0; return; }
        const busy = this.hasModalPanel() || this.scene.isActive('ShopScene') || this.farmScene._dayTransitioning;
        if (!busy) this.autoElapsed++;
        this.autoBar.width = barW * Math.min(1, this.autoElapsed / G.autoDay);
        if (this.autoElapsed >= G.autoDay) {
          this.autoElapsed = 0;
          this.farmScene.nextDay();
        }
      },
    });

    // ─── KEYBOARD SHORTCUTS (nur Desktop) ───
    if (this.input.keyboard) {
      const whenFree = fn => () => { if (!this.hasModalPanel()) { fn(); this.updateAll(); } };
      this.input.keyboard.on('keydown-SPACE', () => {
        // Leertaste: erst den Tagesbericht schließen, sonst nächster Tag
        if (this.closePanel('report')) return;
        whenFree(() => this.farmScene.nextDay())();
      });
      this.input.keyboard.on('keydown-M', whenFree(() => this.farmScene.routineSystem.morningRound()));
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
      this.undoChip = null;
      this.undoTimer = null;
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

  // ─── Start-Hilfe: Wohin zeigt der Pfeil? ───
  // Rückgabe: { x, y, below, right } oder null
  //   below: Pfeil steht unter der Stelle · right: Pfeil steht rechts daneben
  tutorialSpot(target) {
    if (target === 'nextday') return { x: this.nextDayBtn.x - this.nextDayBtn.width / 2, y: 46, below: true };
    if (target === 'goals') return { x: 372, y: 133, right: true };   // rechts neben der ersten Ziel-Karte
    return this.spots[target] || null;
  }

  // ─── Rückgängig: Knopf unten in der Mitte, verschwindet nach 20 Sekunden ───
  showUndo(label) {
    this.hideUndo();
    const short = label.length > 34 ? label.slice(0, 33) + '…' : label;
    const chip = this.add.text(this.W / 2, this.H - 64, `↩️ Rückgängig: ${short}`, {
      font: 'bold 14px Arial', color: '#ffffff', backgroundColor: '#37474f', padding: { x: 14, y: 8 },
    }).setOrigin(0.5, 1).setDepth(UI.depth.toast - 10);
    uiOnClick(chip, () => {
      this.hideUndo();
      this.farmScene.undoSystem.undo();
    });
    this.undoChip = chip;
    this.undoTimer = this.time.delayedCall(20000, () => this.hideUndo());
  }

  hideUndo() {
    if (this.undoTimer) { this.undoTimer.remove(); this.undoTimer = null; }
    if (this.undoChip) { this.undoChip.destroy(); this.undoChip = null; }
  }

  // ─── Aktionen der Kopfzeile ───
  renameFarm() {
    uiAskText(this, {
      title: '✏️ Wie soll deine Farm heißen?', value: G._farmName || 'Meine Farm',
      onDone: (name) => {
        G._farmName = name;
        this.updateAll();
      },
    });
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

    // Start-Hilfe zuerst abhaken: Ihr Geschenk soll gleich in der Geldanzeige stehen
    this.farmScene.tutorialSystem.update();

    // Farm-Name
    const name = G._farmName || 'Meine Farm';
    this.farmNameText.setText(`🌾 ${name.length > 22 ? name.slice(0, 21) + '…' : name}`);

    // Geld
    this.moneyText.setText(`💰 ${formatNumber(G.money)}€`);

    // Tag
    this.dayText.setText(`📅 Tag ${G.day}`);

    // Jahreszeit & Wetter
    const ws = this.farmScene.weatherSystem;
    if (ws) {
      const sc = ws.getSeasonConfig();
      this.seasonText.setText(`${sc.emoji} ${sc.name} ${ws.getSeasonDay()}/${DAYS_PER_SEASON}`);

      const wt = WEATHER_TYPES[G.weather] || WEATHER_TYPES.sonnig;
      let weatherStr = `${wt.emoji} ${wt.name}`;
      if (G.weatherForecast && G.weatherForecast.length > 0) {
        const forecastIcons = G.weatherForecast.map(w => (WEATHER_TYPES[w] || WEATHER_TYPES.sonnig).emoji).join('');
        weatherStr += `  ▸${forecastIcons}`;
      }
      this.weatherText.setText(weatherStr);

      // Wetter auch zeigen (Regen, Schnee, Sonne …)
      this.weatherFx.set(G.weather, ws.getSeason());
    }

    // Level mit XP-Balken
    const prog = this.farmScene.progressionSystem;
    if (prog) {
      const lvl = prog.getLevelInfo();
      const next = prog.getNextLevel();
      this.levelText.setText(lvl.badge);
      if (next) {
        const span = Math.max(1, next.xp - lvl.xp);
        this.xpRatio = clamp((G.xp - lvl.xp) / span, 0, 1);
        this.xpText.setText(`noch ${formatNumber(Math.max(0, next.xp - G.xp))} XP`);
      } else {
        this.xpRatio = 1;
        this.xpText.setText('höchstes Level');
      }
    }

    // Tiere
    this.animalText.setText(`🐾 ${G.animals.length}`);

    // Vorräte
    const food = Object.entries(G.food).map(([k, v]) => `${FOOD_CONFIG[k]?.emoji || ''} ${Math.floor(v)}`).join('   ');
    const prods = Object.entries(G.products).filter(([k, v]) => v > 0).map(([k, v]) => `${PRODUCT_CONFIG[k]?.emoji || ''} ${v}`).join('   ');
    this.resourceText.setText(prods ? `${food}   │   ${prods}` : food);

    this.regionBtn.setVisible(this.farmScene.almSystem.exists());
    this.regionBtn.setText(this.farmScene.region === 'alm' ? '🏡 Zur Farm' : '🏔️ Zur Alm');

    this.layoutTopBar();
    this.goalChips.refresh();
    this.tutorial.refresh();
  }

  // Texte der Kopfzeile nebeneinander anordnen. Wird der Platz knapp
  // (kleiner Bildschirm, langer Farm-Name), fällt zuerst die XP-Zahl weg.
  layoutTopBar() {
    const gap = 18;
    const startX = Math.max(190, Math.max(this.farmNameText.width, this.moneyText.width) + 15 + gap);
    const rightEdge = this.topBarRightEdge;

    // Zeile 1
    let x = startX;
    this.levelText.setX(x);
    x += this.levelText.width + 8;
    this.xpBarBg.setX(x);
    this.xpBarFill.setX(x);
    this.xpBarFill.width = this.xpBarBg.width * (this.xpRatio || 0);
    x += this.xpBarBg.width + 8;
    const showXpText = x + this.xpText.width + gap + this.animalText.width <= rightEdge;
    this.xpText.setVisible(showXpText).setX(x);
    if (showXpText) x += this.xpText.width;
    this.animalText.setX(x + gap);
    this.animalText.setVisible(this.animalText.x + this.animalText.width <= rightEdge);

    // Zeile 2
    x = startX;
    for (const t of [this.dayText, this.seasonText, this.weatherText]) {
      t.setX(x);
      t.setVisible(x + t.width <= rightEdge);
      x += t.width + gap;
    }
  }

  // Liegt der Zeiger auf der oberen oder unteren Leiste?
  isOverHud(pointer) {
    const p = UI.point(this, pointer);
    return p.y < 60 || p.y > this.H - 55;
  }
}
