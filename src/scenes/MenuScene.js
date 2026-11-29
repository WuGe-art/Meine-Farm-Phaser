/* ══════════════════════════════════════
   MenuScene — Start-Bildschirm
   Zeigt die Farm-Plätze, Neues Spiel und
   Sichern/Laden als Datei
   ══════════════════════════════════════ */

import { formatNumber, randInt } from '../utils/helpers.js';
import { MATH_LEVELS } from '../config/learn.js';
import { GAME_VERSION, NewsSetting } from '../config/version.js';
import { G, MAX_IMPORT_BYTES, SaveManager } from '../utils/SaveManager.js';
import { Sound } from '../audio/Sound.js';
import { paintMenuBackdrop } from '../render/menuArt.js';
import { ANIMAL_ORIGIN_Y, animalTextureList } from '../render/animalArt.js';
import { UI, UIPanel, uiAskText, uiConfirm, uiOnClick, uiShadow } from '../ui/kit.js';
import { openNewsPanel } from '../ui/panels/NewsPanel.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    // Alte Saves übernehmen; alten gemeinsamen Autosave einer Farm zuordnen
    SaveManager.migrateOldSaves();
    SaveManager.adoptLegacyAutosave();

    const { w, h } = UI.applyScale(this);

    // ─── Hintergrund: ein lebendiger Hof (src/render/menuArt.js) ───
    paintMenuBackdrop(this, w, h);

    // Tiere als Schmuck am unteren Rand
    this.input.once('pointerdown', () => Sound.unlock());
    const keys = animalTextureList().map(t => t.key);
    const count = 12;
    for (let i = 0; i < count; i++) {
      const size = randInt(52, 78);
      const ex = (w / count) * (i + 0.5) + randInt(-14, 14);
      const ey = h - randInt(34, 70);
      const e = this.add.image(ex, ey, keys[(i * 5 + 3) % keys.length])
        .setOrigin(0.5, ANIMAL_ORIGIN_Y).setDisplaySize(size, size).setFlipX(i % 2 === 0);
      this.tweens.add({
        targets: e, y: ey - randInt(4, 9),
        duration: 900 + randInt(0, 700),
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: randInt(0, 1000),
      });
      // Jedes zweite Tier spaziert gemächlich hin und her
      if (i % 2 === 1) {
        const stroll = randInt(30, 70) * (e.flipX ? 1 : -1);
        this.tweens.add({
          targets: e, x: ex + stroll, duration: 5000 + randInt(0, 4000),
          yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: randInt(0, 2000),
          onYoyo: () => e.setFlipX(!e.flipX), onRepeat: () => e.setFlipX(!e.flipX),
        });
      }
    }

    // ─── Titel ───
    this.add.text(w / 2, h * 0.12, '🌾 Meine Farm', {
      font: 'bold 52px Arial', color: '#ffffff',
      stroke: '#2c3e50', strokeThickness: 5,
    }).setOrigin(0.5);

    this.add.text(w / 2, h * 0.2, 'Baue deine Traumfarm!', {
      font: '22px Arial', color: '#FFE0B2'
    }).setOrigin(0.5);

    // ─── Farm-Plätze ───
    const slotStartY = h * 0.32;
    const slotHeight = 70;
    const slotWidth = 760;
    let y = slotStartY;

    // Alter gemeinsamer Autosave — nur solange er keiner Farm zugeordnet ist
    const legacy = SaveManager.getLegacyAutosave();
    if (legacy) {
      this.createLegacyCard(w / 2, y, slotWidth, slotHeight - 10, legacy);
      y += slotHeight;
    }

    SaveManager.getFarmSlots().forEach((slot, i) => {
      this.createFarmCard(w / 2, y, slotWidth, slotHeight - 10, slot, i + 1);
      y += slotHeight;
    });

    // ─── Neues Spiel ───
    const newBtn = this.add.text(w / 2, y + 20, '🆕 Neues Spiel starten', {
      font: 'bold 22px Arial', color: '#fff',
      backgroundColor: '#24a56a', padding: { x: 30, y: 14 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: newBtn, scaleX: 1.03, scaleY: 1.03,
      duration: 700, yoyo: true, repeat: -1
    });

    newBtn.on('pointerdown', () => this.startNewGame());
    newBtn.on('pointerover', () => newBtn.setAlpha(0.85));
    newBtn.on('pointerout', () => newBtn.setAlpha(1));

    // ─── Spielstand aus Datei laden ───
    const importBtn = this.add.text(w / 2, y + 78, '📂 Spielstand aus Datei laden', {
      font: 'bold 14px Arial', color: '#2c3e50',
      backgroundColor: '#ffffffcc', padding: { x: 14, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    // pointerup: Der Datei-Dialog öffnet sich nur direkt aus einer Nutzer-Aktion
    importBtn.on('pointerup', () => this.pickImportFile());

    // ─── Credits ───
    this.add.text(w / 2, h - 20, 'Ein Spiel von der Wübbels Familie 🌾', {
      font: '13px Arial', color: 'rgba(255,255,255,0.5)'
    }).setOrigin(0.5);

    // ─── Version und „Was ist neu" ───
    const newsBtn = this.add.text(12, 12, `🆕 Was ist neu?  ·  Version ${GAME_VERSION}`, {
      font: 'bold 13px Arial', color: '#2c3e50', backgroundColor: '#ffffffcc', padding: { x: 10, y: 6 }
    });
    uiOnClick(newsBtn, () => openNewsPanel(this));
    // Nach einer neuen Version einmal von selbst zeigen — aber nur, wenn
    // schon jemand gespielt hat (wer neu anfängt, kennt die alte nicht)
    if (!NewsSetting.seen()) {
      if (SaveManager.hasAnySave()) openNewsPanel(this);
      else NewsSetting.markSeen();
    }
  }

  statsLine(m) {
    return `📅 Tag ${m.day}  |  💰 ${m.money}€  |  🐾 ${m.animalCount} Tiere (${m.animalTypes} Arten)  |  ⭐ Lv${m.level} ${m.levelTitle}`;
  }

  formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  createFarmCard(x, y, w, h, slot, slotNum) {
    uiShadow(this, x - w / 2, y - h / 2, w, h, UI.radius.card);
    const bg = this.add.rectangle(x, y, w, h, 0xffffff, slot.exists ? 0.96 : 0.8)
      .setStrokeStyle(2, slot.exists ? 0x24a56a : 0xcccccc)
      .setRounded(UI.radius.card)
      .setInteractive({ useHandCursor: true });

    if (!slot.exists) {
      this.add.text(x, y, `🌱 Platz ${slotNum} — frei (antippen für eine neue Farm)`, {
        font: '15px Arial', color: '#999', fontStyle: 'italic'
      }).setOrigin(0.5);
      bg.on('pointerdown', () => this.startNewGame(slot.slotId));
      bg.on('pointerover', () => bg.setFillStyle(0xf1f8e9));
      bg.on('pointerout', () => bg.setFillStyle(0xffffff, 0.8));
      return;
    }

    const info = slot.latest;
    this.add.text(x - w / 2 + 15, y - h / 2 + 8, `🌾 ${info.farmName}`, {
      font: 'bold 15px Arial', color: '#333'
    });
    this.add.text(x - w / 2 + 15, y + 2, this.statsLine(info.meta), {
      font: '13px Arial', color: '#555'
    });
    this.add.text(x + w / 2 - 15, y - h / 2 + 10, this.formatDate(info.savedAt), {
      font: '11px Arial', color: '#999'
    }).setOrigin(1, 0);

    bg.on('pointerdown', () => this.loadSlot(info.slotId, slot.slotId));
    bg.on('pointerover', () => bg.setFillStyle(0xe8f5e9));
    bg.on('pointerout', () => bg.setFillStyle(0xffffff, 0.92));

    // Knöpfe rechts unten: als Datei sichern, löschen
    const delBtn = this.add.text(x + w / 2 - 12, y + h / 2 - 6, '🗑️', { font: '16px Arial' })
      .setOrigin(1, 1).setInteractive({ useHandCursor: true });
    delBtn.on('pointerdown', () => this.confirmDelete(slot));

    const exportBtn = this.add.text(x + w / 2 - 44, y + h / 2 - 6, this.canShareFiles() ? '📤 Teilen' : '⬇️ Datei', {
      font: 'bold 11px Arial', color: '#1565C0', backgroundColor: '#e3f2fd', padding: { x: 5, y: 2 }
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
    exportBtn.on('pointerup', () => this.exportSlot(info));

    // Frühere Tage: der Morgen der letzten Spieltage
    if (SaveManager.getHistory(slot.slotId).length > 0) {
      const daysBtn = this.add.text(x + w / 2 - 108, y + h / 2 - 6, '⏪ Frühere Tage', {
        font: 'bold 11px Arial', color: '#1565C0', backgroundColor: '#e3f2fd', padding: { x: 5, y: 2 }
      }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
      daysBtn.on('pointerdown', () => this.showHistory(slot));
    }

    // Älterer, von Hand gespeicherter Stand: als „zurück zu …" anbieten
    if (slot.manual && slot.auto && info === slot.auto && slot.manual.meta.day !== slot.auto.meta.day) {
      // obere Zeile, links neben dem Datum — unten stehen die Zahlen der Farm
      const backBtn = this.add.text(x + w / 2 - 130, y - h / 2 + 7, `↩️ zurück zu Tag ${slot.manual.meta.day}`, {
        font: 'bold 11px Arial', color: '#8D6E63', backgroundColor: '#efebe9', padding: { x: 5, y: 2 }
      }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      backBtn.on('pointerdown', () => this.confirmLoadOlder(slot));
    }
  }

  createLegacyCard(x, y, w, h, info) {
    uiShadow(this, x - w / 2, y - h / 2, w, h, UI.radius.card);
    const bg = this.add.rectangle(x, y, w, h, 0xffffff, 0.96)
      .setStrokeStyle(2, 0xFF9800)
      .setRounded(UI.radius.card)
      .setInteractive({ useHandCursor: true });
    this.add.text(x - w / 2 + 15, y - h / 2 + 8, `⏰ ${info.farmName} — Fortsetzen`, {
      font: 'bold 15px Arial', color: '#333'
    });
    this.add.text(x - w / 2 + 15, y + 2, this.statsLine(info.meta), {
      font: '13px Arial', color: '#555'
    });
    this.add.text(x + w / 2 - 15, y - h / 2 + 10, this.formatDate(info.savedAt), {
      font: '11px Arial', color: '#999'
    }).setOrigin(1, 0);
    bg.on('pointerdown', () => this.loadSlot(info.slotId, null));
    bg.on('pointerover', () => bg.setFillStyle(0xfff3e0));
    bg.on('pointerout', () => bg.setFillStyle(0xffffff, 0.92));
  }

  // storageId: welcher gespeicherte Stand geladen wird
  // farmSlotId: zu welchem Farm-Platz er gehört (null beim alten Autosave)
  loadSlot(storageId, farmSlotId) {
    const data = SaveManager.load(storageId);
    if (!data || !SaveManager.restoreToGameState(data)) {
      this.showMessage('⚠️ Laden nicht möglich', 'Dieser Spielstand ist beschädigt.');
      return;
    }
    G._activeSlot = farmSlotId;
    this.scene.start('FarmScene', { fromSave: true });
  }

  // ─── Neues Spiel ───
  startNewGame(presetSlotId) {
    uiAskText(this, {
      title: '🌾 Wie soll deine Farm heißen?', value: 'Meine Farm', okLabel: '✅ Los geht\'s',
      onDone: (name) => this.pickMode(name, (easy) => this.pickMath((math) => {
        if (presetSlotId) {
          this.beginNewGame(presetSlotId, name, easy, math);
          return;
        }
        this.showSlotPicker(`💾 Platz für „${name}" wählen:`, (slot) => {
          if (slot.exists) {
            this.confirm('⚠️ Farm überschreiben?',
              `„${slot.latest.farmName}" (Tag ${slot.latest.meta.day}) wird ersetzt.`,
              '🗑️ Ja, ersetzen', () => this.beginNewGame(slot.slotId, name, easy, math));
          } else {
            this.beginNewGame(slot.slotId, name, easy, math);
          }
        });
      })),
    });
  }

  // Rechenaufgaben: jede Farm wählt ihre Stufe (später änderbar unter Menü → Extras)
  pickMath(onPick) {
    const levels = Object.entries(MATH_LEVELS);
    const width = 480, height = 110 + levels.length * 46;
    const panel = new UIPanel(this, { width, height, dim: 0.6, closeOnOverlay: false, title: '🧮 Rechenaufgaben?' });
    panel.text(width / 2, 48, 'Wer beim Verkaufen richtig rechnet, bekommt an dem Tag 10 % mehr.', {
      size: 12, color: UI.css.soft, origin: [0.5, 0.5],
    });
    levels.forEach(([key, level], i) => {
      panel.button(width / 2, 88 + i * 46, key === 'off' ? 'Keine Rechenaufgaben' : `Rechnen: ${level.name}`, {
        bg: key === 'off' ? '#999999' : UI.css.blue, size: 14, padX: 14, padY: 8, fixedWidth: 380, align: 'center', origin: [0.5, 0.5],
        onClick: () => { panel.close(); onPick(key); },
      });
    });
  }

  // Spielart wählen: normal oder einfach (für die Kleinen)
  pickMode(name, onPick) {
    const width = 480, height = 250;
    const panel = new UIPanel(this, { width, height, dim: 0.6, closeOnOverlay: false, title: 'Wie möchtest du spielen?' });
    const choice = (y, label, hint, bg, easy) => {
      panel.button(width / 2, y, label, {
        bg, size: 16, padX: 14, padY: 9, fixedWidth: 400, align: 'center', origin: [0.5, 0.5],
        onClick: () => { panel.close(); onPick(easy); },
      });
      panel.text(width / 2, y + 30, hint, { size: 11, color: UI.css.soft, origin: [0.5, 0.5] });
    };
    choice(72, '🌾 Normal', 'Tiere brauchen jeden Tag Futter. Manchmal passiert etwas Unerwartetes.', UI.css.green, false);
    choice(148, '🧸 Einfach', 'Für die Kleinen: Tiere werden nie hungrig, und nichts kostet überraschend Geld.', UI.css.blue, true);
    panel.button(width / 2, height - 24, '❌ Abbrechen', {
      bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
    });
  }

  beginNewGame(slotId, farmName, easy, math) {
    SaveManager.clearFarmSlot(slotId);
    this.scene.start('FarmScene', { newGame: true, slotId, farmName, easy: !!easy, math });
  }

  // ─── Fenster (aus dem UI-Baukasten) ───
  showSlotPicker(title, onPick) {
    const width = 460, height = 270;
    const panel = new UIPanel(this, { width, height, dim: 0.6, closeOnOverlay: false });
    panel.text(width / 2, 30, title, { size: 17, bold: true, origin: [0.5, 0.5], wrap: 420, align: 'center' });
    SaveManager.getFarmSlots().forEach((slot, i) => {
      const label = slot.exists
        ? `Platz ${i + 1}: „${slot.latest.farmName}" ersetzen`
        : `Platz ${i + 1}: frei`;
      panel.button(width / 2, 82 + i * 44, label, {
        bg: slot.exists ? UI.css.orange : UI.css.green, size: 14, padX: 14, padY: 8, origin: [0.5, 0.5],
        onClick: () => { panel.close(); onPick(slot); },
      });
    });
    panel.button(width / 2, height - 28, '❌ Abbrechen', {
      bg: '#fff0f0', color: UI.css.red, size: 14, padX: 14, padY: 8, origin: [0.5, 0.5], onClick: () => panel.close(),
    });
  }

  confirm(title, desc, yesLabel, onYes) {
    uiConfirm(this, { title, text: desc, yes: yesLabel, danger: true, onYes });
  }

  showMessage(title, desc) {
    const width = 420, height = 170;
    const panel = new UIPanel(this, { width, height, stroke: UI.color.blue, dim: 0.6 });
    panel.text(width / 2, 34, title, { size: 18, bold: true, origin: [0.5, 0.5] });
    panel.text(width / 2, 78, desc, { size: 14, color: UI.css.soft, origin: [0.5, 0.5], wrap: 380, align: 'center' });
    panel.button(width / 2, height - 34, 'OK', {
      bg: UI.css.blue, size: 14, padX: 14, padY: 8, origin: [0.5, 0.5], onClick: () => panel.close(),
    });
  }

  confirmDelete(slot) {
    this.confirm('🗑️ Wirklich löschen?',
      `„${slot.latest.farmName}" (Tag ${slot.latest.meta.day}) ist dann weg!`,
      '🗑️ Ja, löschen', () => {
        SaveManager.deleteSlot(slot.slotId);
        this.scene.restart();
      });
  }

  confirmLoadOlder(slot) {
    this.confirm(`↩️ Zurück zu Tag ${slot.manual.meta.day}?`,
      `Du spielst dann ab Tag ${slot.manual.meta.day} weiter. Der Stand von Tag ${slot.auto.meta.day} wird beim nächsten Tageswechsel ersetzt.`,
      '↩️ Ja, zurück', () => this.loadSlot(slot.manual.slotId, slot.slotId));
  }

  // ─── Frühere Tage ───
  showHistory(slot) {
    const days = SaveManager.getHistory(slot.slotId);
    const width = 480, height = 82 + days.length * 44 + 58;
    const panel = new UIPanel(this, { width, height, dim: 0.6, title: '⏪ Frühere Tage', stroke: UI.color.blue });
    panel.text(width / 2, 52, `„${slot.latest.farmName}": Zu welchem Morgen willst du zurück?`, {
      size: 13, color: UI.css.soft, origin: [0.5, 0.5], wrap: width - 40, align: 'center',
    });
    days.forEach((d, i) => {
      panel.button(width / 2, 96 + i * 44, `Tag ${d.day}  ·  💰 ${formatNumber(d.meta.money)}€  ·  🐾 ${d.meta.animalCount} Tiere`, {
        bg: UI.css.blue, size: 14, padX: 16, padY: 8, origin: [0.5, 0.5], fixedWidth: 380, align: 'center',
        onClick: () => { panel.close(); this.confirmHistory(slot, d); },
      });
    });
    panel.button(width / 2, height - 26, '❌ Abbrechen', {
      bg: '#fff0f0', color: UI.css.red, size: 14, padX: 14, padY: 8, origin: [0.5, 0.5], onClick: () => panel.close(),
    });
  }

  confirmHistory(slot, entry) {
    this.confirm(`⏪ Zurück zum Morgen von Tag ${entry.day}?`,
      'Du spielst dann von dort weiter. Was danach passiert ist, zählt nicht mehr.',
      '⏪ Ja, zurück', () => {
        const data = SaveManager.loadHistoryDay(slot.slotId, entry.day);
        if (!data) {
          this.showMessage('⚠️ Laden nicht möglich', 'Dieser Tag ist nicht mehr gespeichert.');
          return;
        }
        // Der heutige Stand bleibt als Sicherung im Papierkorb liegen
        SaveManager.keepInTrash(slot.slotId);
        if (!SaveManager.restoreToGameState(data)) {
          this.showMessage('⚠️ Laden nicht möglich', 'Dieser Spielstand ist beschädigt.');
          return;
        }
        G._activeSlot = slot.slotId;
        this.scene.start('FarmScene', { fromSave: true });
      });
  }

  // Tablet oder Handy, das Dateien teilen kann? (Am Rechner ist „als Datei sichern" vertrauter.)
  canShareFiles() {
    if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) return false;
    const os = this.sys.game.device.os;
    const iPadAsMac = navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '');
    return !!(os.iOS || os.iPad || os.android || iPadAsMac);
  }

  // ─── Als Datei sichern oder teilen ───
  exportSlot(info) {
    const text = SaveManager.exportText(info.slotId);
    if (!text) {
      this.showMessage('⚠️ Sichern nicht möglich', 'Der Spielstand konnte nicht gelesen werden.');
      return;
    }
    // Auf Tablet und Handy: an ein anderes Gerät schicken (Mail, AirDrop, Nachrichten …).
    // Dort lädt man die Datei mit „Spielstand aus Datei laden".
    if (this.canShareFiles()) {
      try {
        const file = new File([text], SaveManager.exportFileName(info), { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: `Meine Farm: ${info.farmName}` }).catch(() => {});
          return;
        }
      } catch (e) { /* weiter mit dem Sichern als Datei */ }
    }
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = SaveManager.exportFileName(info);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      this.showMessage('⬇️ Datei gesichert', `„${a.download}" liegt jetzt im Download-Ordner. Bewahre sie gut auf!`);
    } catch (e) {
      console.error('Export failed:', e);
      this.showMessage('⚠️ Sichern nicht möglich', 'Die Datei konnte nicht erstellt werden.');
    }
  }

  // ─── Aus Datei laden ───
  pickImportFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      if (file.size > MAX_IMPORT_BYTES) {
        this.showMessage('⚠️ Laden nicht möglich', 'Die Datei ist zu groß.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => this.handleImportText(String(reader.result || ''));
      reader.onerror = () => this.showMessage('⚠️ Laden nicht möglich', 'Die Datei konnte nicht gelesen werden.');
      reader.readAsText(file);
    });
    document.body.appendChild(input);
    input.click();
  }

  handleImportText(text) {
    let data;
    try {
      data = SaveManager.parseImport(text);
    } catch (e) {
      this.showMessage('⚠️ Laden nicht möglich', e.message);
      return;
    }
    const write = (slot) => {
      if (SaveManager.writeImported(slot.slotId, data)) this.scene.restart();
      else this.showMessage('⚠️ Laden nicht möglich', 'Der Speicher im Browser ist voll.');
    };
    this.showSlotPicker(`📂 „${data.farmName}" (Tag ${data.state.day}) laden in:`, (slot) => {
      if (slot.exists) {
        this.confirm('⚠️ Farm überschreiben?',
          `„${slot.latest.farmName}" (Tag ${slot.latest.meta.day}) wird ersetzt.`,
          '🗑️ Ja, ersetzen', () => write(slot));
      } else {
        write(slot);
      }
    });
  }
}
