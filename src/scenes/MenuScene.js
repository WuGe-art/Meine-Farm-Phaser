/* ══════════════════════════════════════
   MenuScene — Start-Bildschirm
   Zeigt Save-Slots + Neues Spiel
   ══════════════════════════════════════ */

class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    // Migrate alte Saves (v2 → v3)
    SaveManager.migrateOldSave();

    const w = this.cameras.main.width;
    const h = this.cameras.main.height;

    // ─── Hintergrund ───
    this.add.rectangle(w / 2, h / 2, w, h, 0x4C97FF);

    // Dekorative Elemente
    const emojis = ['🐔', '🐄', '🐴', '🐑', '🐷', '🐰', '🐱', '🐧', '🦙', '🫏', '🐐', '🐕'];
    for (let i = 0; i < 15; i++) {
      const emoji = emojis[randInt(0, emojis.length - 1)];
      const ex = randInt(30, w - 30);
      const ey = randInt(h * 0.6, h - 20);
      const e = this.add.text(ex, ey, emoji, { font: `${randInt(20, 36)}px Arial` })
        .setOrigin(0.5).setAlpha(0.4);
      this.tweens.add({
        targets: e, y: ey - randInt(5, 12),
        duration: 1200 + randInt(0, 600),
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

    // ─── Save Slots ───
    const slots = SaveManager.getSlotInfos();
    const slotStartY = h * 0.32;
    const slotHeight = 70;
    const slotWidth = 450;

    // Autosave (wenn vorhanden)
    const autosave = slots.find(s => s.slotId === 'autosave');
    if (autosave && autosave.exists) {
      this.createSlotCard(w / 2, slotStartY, slotWidth, slotHeight - 10, autosave, true);
    }

    // 3 manuelle Slots
    const manualSlots = slots.filter(s => s.slotId !== 'autosave');
    manualSlots.forEach((slot, i) => {
      const y = slotStartY + (autosave && autosave.exists ? slotHeight : 0) + i * slotHeight;
      this.createSlotCard(w / 2, y, slotWidth, slotHeight - 10, slot, false);
    });

    // ─── Neues Spiel Button ───
    const newGameY = slotStartY + (autosave && autosave.exists ? slotHeight : 0) + manualSlots.length * slotHeight + 20;

    const newBtn = this.add.text(w / 2, newGameY, '🆕 Neues Spiel starten', {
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

    // ─── Credits ───
    this.add.text(w / 2, h - 20, 'Ein Spiel von der Wübbels Familie 🌾', {
      font: '13px Arial', color: 'rgba(255,255,255,0.5)'
    }).setOrigin(0.5);
  }

  createSlotCard(x, y, w, h, slotInfo, isAutosave) {
    const bg = this.add.rectangle(x, y, w, h, 0xffffff, 0.92)
      .setStrokeStyle(2, slotInfo.exists ? 0x24a56a : 0xcccccc)
      .setInteractive({ useHandCursor: slotInfo.exists });

    if (slotInfo.exists) {
      const m = slotInfo.meta;
      const slotLabel = isAutosave ? '⏰ Letzte Session fortsetzen' : `💾 Slot ${slotInfo.slotId.replace('slot_', '')}`;
      const savedDate = slotInfo.savedAt ? new Date(slotInfo.savedAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

      this.add.text(x - w / 2 + 15, y - h / 2 + 8, slotLabel, {
        font: 'bold 15px Arial', color: '#333'
      });

      this.add.text(x - w / 2 + 15, y + 2,
        `📅 Tag ${m.day}  |  💰 ${m.money}€  |  🐾 ${m.animalCount} Tiere (${m.animalTypes} Arten)  |  ⭐ Lv${m.level} ${m.levelTitle}`, {
        font: '13px Arial', color: '#555'
      });

      this.add.text(x + w / 2 - 15, y - h / 2 + 10, savedDate, {
        font: '11px Arial', color: '#999'
      }).setOrigin(1, 0);

      bg.on('pointerdown', () => this.loadSlot(slotInfo.slotId));
      bg.on('pointerover', () => bg.setFillStyle(0xe8f5e9));
      bg.on('pointerout', () => bg.setFillStyle(0xffffff, 0.92));

      // Löschen-Button (nicht für Autosave)
      if (!isAutosave) {
        const delBtn = this.add.text(x + w / 2 - 15, y + h / 2 - 18, '🗑️', {
          font: '16px Arial'
        }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
        delBtn.on('pointerdown', (pointer) => {
          pointer.event.stopPropagation();
          this.confirmDelete(slotInfo.slotId);
        });
      }

    } else {
      const slotNum = slotInfo.slotId.replace('slot_', '');
      this.add.text(x, y, `💾 Slot ${slotNum} — Leer`, {
        font: '15px Arial', color: '#aaa', fontStyle: 'italic'
      }).setOrigin(0.5);
    }
  }

  loadSlot(slotId) {
    const data = SaveManager.load(slotId);
    if (!data) {
      console.error('Load failed for slot:', slotId);
      return;
    }

    SaveManager.restoreState(data);
    G._activeSlot = slotId === 'autosave' ? null : slotId;
    G._savedGrid = data.grid;

    this.scene.start('FarmScene');
  }

  startNewGame() {
    this.showSlotPicker();
  }

  showSlotPicker() {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;

    const overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.6)
      .setInteractive().setDepth(100);

    const panel = this.add.rectangle(w / 2, h / 2, 380, 280, 0xffffff, 0.95)
      .setStrokeStyle(3, 0x24a56a).setDepth(101);

    const titleText = this.add.text(w / 2, h / 2 - 110, '💾 Wo speichern?', {
      font: 'bold 20px Arial', color: '#333'
    }).setOrigin(0.5).setDepth(102);

    this.add.text(w / 2, h / 2 - 75, 'Gib deiner Farm einen Namen:', {
      font: '14px Arial', color: '#666'
    }).setOrigin(0.5).setDepth(102);

    const names = ['🌾 Cleos Farm', '🌻 Sonnenblumenhof', '🐔 Hühnerhof', '🌈 Regenbogenfarm'];
    let selectedName = names[0];

    const nameButtons = [];
    names.forEach((name, i) => {
      const btn = this.add.text(w / 2 - 160 + (i % 2) * 170, h / 2 - 48 + Math.floor(i / 2) * 32, name, {
        font: '13px Arial', color: '#333',
        backgroundColor: i === 0 ? '#e8f5e9' : '#f5f5f5',
        padding: { x: 8, y: 4 }
      }).setDepth(102).setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => {
        selectedName = name;
        nameButtons.forEach(b => b.setBackgroundColor('#f5f5f5'));
        btn.setBackgroundColor('#e8f5e9');
      });
      nameButtons.push(btn);
    });

    const slots = SaveManager.getSlotInfos().filter(s => s.slotId !== 'autosave');
    const slotBtns = [];

    slots.forEach((slot, i) => {
      const label = slot.exists
        ? `Slot ${i + 1}: ${slot.slotName} (ÜBERSCHREIBEN)`
        : `Slot ${i + 1}: Leer`;
      const color = slot.exists ? '#FF6B35' : '#24a56a';

      const btn = this.add.text(w / 2, h / 2 + 20 + i * 38, label, {
        font: 'bold 14px Arial', color: '#fff',
        backgroundColor: color, padding: { x: 20, y: 8 }
      }).setOrigin(0.5).setDepth(102).setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => {
        G._activeSlot = slot.slotId;
        G._farmName = selectedName;
        this.scene.start('FarmScene', { newGame: true, slotId: slot.slotId, farmName: selectedName });
      });
      slotBtns.push(btn);
    });

    const cancelBtn = this.add.text(w / 2, h / 2 + 135, '❌ Abbrechen', {
      font: 'bold 14px Arial', color: '#E74C3C',
      backgroundColor: '#fff0f0', padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setDepth(102).setInteractive({ useHandCursor: true });

    cancelBtn.on('pointerdown', () => {
      const toDestroy = [overlay, panel, titleText, cancelBtn, ...nameButtons, ...slotBtns];
      this.children.list.filter(c => c.depth >= 101 && c.depth <= 102).forEach(c => c.destroy());
      overlay.destroy();
    });
  }

  confirmDelete(slotId) {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;

    const overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.5)
      .setInteractive().setDepth(200);

    const panel = this.add.rectangle(w / 2, h / 2, 340, 160, 0xffffff, 0.95)
      .setStrokeStyle(3, 0xE74C3C).setDepth(201);

    const warnText = this.add.text(w / 2, h / 2 - 40, '🗑️ Wirklich löschen?', {
      font: 'bold 18px Arial', color: '#E74C3C'
    }).setOrigin(0.5).setDepth(202);

    const descText = this.add.text(w / 2, h / 2 - 10, 'Der Spielstand ist dann weg!', {
      font: '14px Arial', color: '#666'
    }).setOrigin(0.5).setDepth(202);

    const yesBtn = this.add.text(w / 2 - 60, h / 2 + 30, '🗑️ Ja, löschen', {
      font: 'bold 14px Arial', color: '#fff',
      backgroundColor: '#E74C3C', padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });

    yesBtn.on('pointerdown', () => {
      SaveManager.deleteSlot(slotId);
      this.scene.restart();
    });

    const noBtn = this.add.text(w / 2 + 60, h / 2 + 30, '❌ Nein', {
      font: 'bold 14px Arial', color: '#333',
      backgroundColor: '#e0e0e0', padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });

    noBtn.on('pointerdown', () => {
      [overlay, panel, warnText, descText, yesBtn, noBtn].forEach(o => o.destroy());
    });
  }
}
