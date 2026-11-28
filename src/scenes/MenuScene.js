/* ══════════════════════════════════════
   MenuScene — Start-Bildschirm
   Zeigt die Farm-Plätze, Neues Spiel und
   Sichern/Laden als Datei
   ══════════════════════════════════════ */

class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    // Alte Saves übernehmen; alten gemeinsamen Autosave einer Farm zuordnen
    SaveManager.migrateOldSaves();
    SaveManager.adoptLegacyAutosave();

    const { w, h } = UI.applyScale(this);

    // ─── Hintergrund ───
    this.add.rectangle(w / 2, h / 2, w, h, 0x4C97FF);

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
  }

  statsLine(m) {
    return `📅 Tag ${m.day}  |  💰 ${m.money}€  |  🐾 ${m.animalCount} Tiere (${m.animalTypes} Arten)  |  ⭐ Lv${m.level} ${m.levelTitle}`;
  }

  formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  createFarmCard(x, y, w, h, slot, slotNum) {
    const bg = this.add.rectangle(x, y, w, h, 0xffffff, 0.92)
      .setStrokeStyle(2, slot.exists ? 0x24a56a : 0xcccccc)
      .setInteractive({ useHandCursor: true });

    if (!slot.exists) {
      this.add.text(x, y, `🌱 Platz ${slotNum} — frei (antippen für eine neue Farm)`, {
        font: '15px Arial', color: '#999', fontStyle: 'italic'
      }).setOrigin(0.5);
      bg.on('pointerdown', () => this.startNewGame(slot.slotId));
      bg.on('pointerover', () => bg.setFillStyle(0xf1f8e9));
      bg.on('pointerout', () => bg.setFillStyle(0xffffff, 0.92));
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

    const exportBtn = this.add.text(x + w / 2 - 44, y + h / 2 - 6, '⬇️ Datei', {
      font: 'bold 11px Arial', color: '#1565C0', backgroundColor: '#e3f2fd', padding: { x: 5, y: 2 }
    }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
    exportBtn.on('pointerup', () => this.exportSlot(info));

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
    const bg = this.add.rectangle(x, y, w, h, 0xffffff, 0.92)
      .setStrokeStyle(2, 0xFF9800)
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
    const farmName = askText('Wie soll deine Farm heißen?', '🌾 Meine Farm');
    if (farmName === null) return; // User cancelled
    const name = (farmName.trim() || '🌾 Meine Farm').slice(0, 40);

    if (presetSlotId) {
      this.beginNewGame(presetSlotId, name);
      return;
    }
    this.showSlotPicker(`💾 Platz für „${name}" wählen:`, (slot) => {
      if (slot.exists) {
        this.confirm('⚠️ Farm überschreiben?',
          `„${slot.latest.farmName}" (Tag ${slot.latest.meta.day}) wird ersetzt.`,
          '🗑️ Ja, ersetzen', () => this.beginNewGame(slot.slotId, name));
      } else {
        this.beginNewGame(slot.slotId, name);
      }
    });
  }

  beginNewGame(slotId, farmName) {
    SaveManager.clearFarmSlot(slotId);
    this.scene.start('FarmScene', { newGame: true, slotId, farmName });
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
    const width = 400, height = 180;
    const panel = new UIPanel(this, { width, height, stroke: UI.color.red, dim: 0.6, closeOnOverlay: false });
    panel.text(width / 2, 34, title, { size: 18, bold: true, color: UI.css.red, origin: [0.5, 0.5] });
    panel.text(width / 2, 78, desc, { size: 14, color: UI.css.soft, origin: [0.5, 0.5], wrap: 360, align: 'center' });
    panel.button(width / 2 - 80, height - 36, yesLabel, {
      bg: UI.css.red, size: 14, padX: 14, padY: 8, origin: [0.5, 0.5], onClick: () => { panel.close(); onYes(); },
    });
    panel.button(width / 2 + 90, height - 36, '❌ Nein', {
      bg: '#e0e0e0', color: UI.css.text, size: 14, padX: 14, padY: 8, origin: [0.5, 0.5], onClick: () => panel.close(),
    });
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

  // ─── Als Datei sichern ───
  exportSlot(info) {
    const text = SaveManager.exportText(info.slotId);
    if (!text) {
      this.showMessage('⚠️ Sichern nicht möglich', 'Der Spielstand konnte nicht gelesen werden.');
      return;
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
