/* ══════════════════════════════════════
   ShopScene — Einkauf/Verkauf/Upgrades
   Overlay über FarmScene
   ══════════════════════════════════════ */

class ShopScene extends Phaser.Scene {
  constructor() {
    super('ShopScene');
  }

  create(data) {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.farmScene = this.scene.get('FarmScene');
    const tab = data?.tab || 'overview';

    // Overlay-Hintergrund
    this.overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.6).setInteractive();

    // Panel
    const pw = 500, ph = 450;
    this.panel = this.add.rectangle(w / 2, h / 2, pw, ph, 0xffffff, 0.95)
      .setStrokeStyle(3, 0x24a56a);

    // Schließen-Button
    this.closeBtn = this.add.text(w / 2 + pw / 2 - 15, h / 2 - ph / 2 + 15, '✕', {
      font: 'bold 20px Arial', color: '#E74C3C'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.closeShop());

    // ESC to close
    this.input.keyboard.on('keydown-ESC', () => this.closeShop());

    // Tab-Buttons
    const tabs = [
      { key: 'overview', label: '📊 Übersicht' },
      { key: 'orders', label: '📋 Aufträge' },
      { key: 'research', label: '🔬 Forschung' },
      { key: 'upgrades', label: '⬆️ Upgrades' },
    ];

    const tabY = h / 2 - ph / 2 + 15;
    tabs.forEach((t, i) => {
      const btn = this.add.text(w / 2 - pw / 2 + 20 + i * 115, tabY, t.label, {
        font: `${tab === t.key ? 'bold ' : ''}12px Arial`,
        color: tab === t.key ? '#24a56a' : '#666',
        backgroundColor: tab === t.key ? '#e8f5e9' : '#f5f5f5',
        padding: { x: 8, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        this.scene.restart({ tab: t.key });
      });
    });

    // Content
    const contentY = tabY + 40;
    const contentX = w / 2 - pw / 2 + 25;
    const contentW = pw - 50;

    switch (tab) {
      case 'overview': this.renderOverview(contentX, contentY, contentW); break;
      case 'orders': this.renderOrders(contentX, contentY, contentW); break;
      case 'research': this.renderResearch(contentX, contentY, contentW); break;
      case 'upgrades': this.renderUpgrades(contentX, contentY, contentW); break;
    }
  }

  renderOverview(x, y, w) {
    const prog = this.farmScene.progressionSystem;
    const lvl = prog.getLevelInfo();
    const next = prog.getNextLevel();

    let text = `${lvl.badge} ${lvl.title}\n`;
    text += `💰 ${Math.round(G.money)}€  |  📅 Tag ${G.day}  |  🐾 ${G.animals.length} Tiere\n`;
    text += `⭐ ${G.xp} XP ${next ? `(nächstes Level: ${next.xp} XP)` : '(MAX)'}\n\n`;

    // Familie
    if (G.family) {
      const emoji = G.family.hunger > 60 ? '😊' : G.family.hunger > 30 ? '😐' : '😢';
      text += `🍽️ Familie: ${emoji} ${G.family.hunger}% satt, ${G.family.satisfaction}% zufrieden\n`;
    }

    // Hofladen
    if (G.hofladen.level > 0) {
      text += `🏪 ${HOFLADEN_LEVELS[G.hofladen.level].name} (${HOFLADEN_LEVELS[G.hofladen.level].priceMult}x Preise)\n`;
    }

    // Café
    if (G.cafe.level > 0) {
      text += `☕ ${CAFE_LEVELS[G.cafe.level].name} (+${CAFE_LEVELS[G.cafe.level].income}€/Tag)\n`;
    }

    // Forschung
    if (G.research.active) {
      const r = RESEARCH_CONFIG[G.research.active.id];
      text += `🔬 ${r.name}: ${G.research.active.daysLeft}T\n`;
    }
    text += `🔬 ${G.research.completed.length}/${Object.keys(RESEARCH_CONFIG).length} erforscht\n`;

    // Aufträge
    text += `📋 ${G.completedOrders} Aufträge erledigt\n`;

    // Farmhaus
    const fh = FARMHOUSE_LEVELS[G.farmhouse.level];
    text += `🏠 ${fh.name} (XP +${Math.round(fh.xpBonus * 100)}%)\n`;

    this.add.text(x, y, text, {
      font: '13px Arial', color: '#333', lineSpacing: 4, wordWrap: { width: w }
    });
  }

  renderOrders(x, y, w) {
    const os = this.farmScene.orderSystem;
    let yPos = y;

    // Aktiver Auftrag
    if (G.activeOrder) {
      const o = G.activeOrder;
      const have = G.products[o.product] || 0;
      this.add.text(x, yPos, `📋 Aktiv: ${o.title}`, { font: 'bold 13px Arial', color: '#4C97FF' });
      yPos += 20;
      this.add.text(x, yPos, `Hast: ${have}/${o.amount}  |  Belohnung: ${o.bonus}€`, { font: '12px Arial', color: '#333' });
      yPos += 22;

      const fulfillBtn = this.add.text(x, yPos, '✅ Abgeben', {
        font: 'bold 12px Arial', color: '#fff', backgroundColor: have >= o.amount ? '#24a56a' : '#aaa',
        padding: { x: 10, y: 4 }
      }).setInteractive({ useHandCursor: true });
      fulfillBtn.on('pointerdown', () => {
        os.fulfillOrder();
        this.scene.restart({ tab: 'orders' });
      });

      const cancelBtn = this.add.text(x + 120, yPos, '❌ Abbrechen', {
        font: 'bold 12px Arial', color: '#fff', backgroundColor: '#E74C3C',
        padding: { x: 10, y: 4 }
      }).setInteractive({ useHandCursor: true });
      cancelBtn.on('pointerdown', () => {
        os.cancelOrder();
        this.scene.restart({ tab: 'orders' });
      });

      yPos += 35;
    } else {
      this.add.text(x, yPos, 'Kein aktiver Auftrag.', { font: '12px Arial', color: '#888', fontStyle: 'italic' });
      yPos += 25;
    }

    // Verfügbare Aufträge
    this.add.text(x, yPos, '🆕 Verfügbar:', { font: 'bold 13px Arial', color: '#333' });
    yPos += 22;

    for (const o of (G.availableOrders || [])) {
      this.add.text(x, yPos, `${o.title}  →  +${o.bonus}€`, { font: '12px Arial', color: '#333' });
      const btn = this.add.text(x + 300, yPos, '📋 Annehmen', {
        font: 'bold 11px Arial', color: '#fff', backgroundColor: G.activeOrder ? '#aaa' : '#4C97FF',
        padding: { x: 8, y: 3 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        os.acceptOrder(o.id);
        this.scene.restart({ tab: 'orders' });
      });
      yPos += 26;
    }
  }

  renderResearch(x, y, w) {
    const rs = this.farmScene.researchSystem;
    let yPos = y;

    if (G.research.active) {
      const r = RESEARCH_CONFIG[G.research.active.id];
      this.add.text(x, yPos, `🔬 Aktiv: ${r.emoji} ${r.name} — noch ${G.research.active.daysLeft} Tage`, {
        font: 'bold 13px Arial', color: '#9B59B6'
      });
      yPos += 30;
    }

    for (const [id, r] of Object.entries(RESEARCH_CONFIG)) {
      const done = G.research.completed.includes(id);
      const isActive = G.research.active?.id === id;
      if (isActive) continue;

      const color = done ? '#24a56a' : '#333';
      this.add.text(x, yPos, `${r.emoji} ${r.name} — ${r.desc}`, { font: '12px Arial', color });
      yPos += 16;

      if (!done && !G.research.active) {
        const btn = this.add.text(x + 320, yPos - 14, `🔬 ${r.cost}€`, {
          font: 'bold 11px Arial', color: '#fff',
          backgroundColor: G.money >= r.cost ? '#9B59B6' : '#aaa',
          padding: { x: 8, y: 3 }
        }).setInteractive({ useHandCursor: true });
        const capturedId = id;
        btn.on('pointerdown', () => {
          rs.startResearch(capturedId);
          this.scene.restart({ tab: 'research' });
        });
      } else if (done) {
        this.add.text(x + 320, yPos - 14, '✅', { font: 'bold 11px Arial', color: '#24a56a' });
      }
      yPos += 14;
    }
  }

  renderUpgrades(x, y, w) {
    let yPos = y;
    const prog = this.farmScene.progressionSystem;

    // Farmhaus
    const fh = FARMHOUSE_LEVELS[G.farmhouse.level];
    const fhNext = G.farmhouse.level < FARMHOUSE_LEVELS.length - 1 ? FARMHOUSE_LEVELS[G.farmhouse.level + 1] : null;
    this.add.text(x, yPos, `🏠 Farmhaus: ${fh.name}`, { font: 'bold 13px Arial', color: '#333' });
    yPos += 18;
    if (fhNext && !G.farmhouse.building) {
      const btn = this.add.text(x, yPos, `⬆️ ${fhNext.name} (${fhNext.cost}€, ${fhNext.buildDays}T)`, {
        font: '12px Arial', color: '#fff',
        backgroundColor: G.money >= fhNext.cost ? '#FF6B35' : '#aaa',
        padding: { x: 8, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        if (G.money < fhNext.cost) return;
        prog.spendMoney(fhNext.cost);
        G.farmhouse.building = true;
        G.farmhouse.buildDaysLeft = fhNext.buildDays;
        G.farmhouse.targetLevel = fhNext.level;
        this.farmScene.showToast(`🏗️ ${fhNext.name} wird gebaut!`);
        this.scene.restart({ tab: 'upgrades' });
      });
    } else if (G.farmhouse.building) {
      this.add.text(x, yPos, `🏗️ Bau: ${G.farmhouse.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
    }
    yPos += 30;

    // Hofladen
    const hlNext = G.hofladen.level < HOFLADEN_LEVELS.length - 1 ? HOFLADEN_LEVELS[G.hofladen.level + 1] : null;
    const hlCurrent = G.hofladen.level > 0 ? HOFLADEN_LEVELS[G.hofladen.level] : null;
    this.add.text(x, yPos, `🏪 Hofladen: ${hlCurrent ? hlCurrent.name : 'Nicht gebaut'}`, { font: 'bold 13px Arial', color: '#333' });
    yPos += 18;
    if (hlNext && !G.hofladen.building) {
      const types = prog.getAnimalTypes();
      const canBuild = G.money >= hlNext.cost && types >= hlNext.reqTypes;
      const btn = this.add.text(x, yPos, `⬆️ ${hlNext.name} (${hlNext.cost}€, ${hlNext.reqTypes} Tierarten)`, {
        font: '12px Arial', color: '#fff',
        backgroundColor: canBuild ? '#24a56a' : '#aaa',
        padding: { x: 8, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        if (!canBuild) { this.farmScene.showToast('⚠️ Voraussetzungen nicht erfüllt!'); return; }
        prog.spendMoney(hlNext.cost);
        G.hofladen.building = true;
        G.hofladen.buildDaysLeft = hlNext.buildDays;
        G.hofladen.targetLevel = hlNext.level;
        this.farmScene.showToast(`🏗️ ${hlNext.name} wird gebaut!`);
        this.scene.restart({ tab: 'upgrades' });
      });
    } else if (G.hofladen.building) {
      this.add.text(x, yPos, `🏗️ Bau: ${G.hofladen.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
    }
    yPos += 30;

    // Café
    const cafeNext = G.cafe.level < CAFE_LEVELS.length - 1 ? CAFE_LEVELS[G.cafe.level + 1] : null;
    const cafeCurrent = G.cafe.level > 0 ? CAFE_LEVELS[G.cafe.level] : null;
    this.add.text(x, yPos, `☕ Café: ${cafeCurrent ? cafeCurrent.name : 'Nicht gebaut'}`, { font: 'bold 13px Arial', color: '#333' });
    yPos += 18;
    if (cafeNext && !G.cafe.building && G.level >= 8) {
      const btn = this.add.text(x, yPos, `⬆️ ${cafeNext.name} (${cafeNext.cost}€, ${cafeNext.buildDays}T)`, {
        font: '12px Arial', color: '#fff',
        backgroundColor: G.money >= cafeNext.cost ? '#8B4513' : '#aaa',
        padding: { x: 8, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        if (G.money < cafeNext.cost) return;
        prog.spendMoney(cafeNext.cost);
        G.cafe.building = true;
        G.cafe.buildDaysLeft = cafeNext.buildDays;
        G.cafe.targetLevel = cafeNext.level;
        this.farmScene.showToast(`🏗️ ${cafeNext.name} wird gebaut!`);
        this.scene.restart({ tab: 'upgrades' });
      });
    } else if (G.cafe.building) {
      this.add.text(x, yPos, `🏗️ Bau: ${G.cafe.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
    } else if (!cafeNext && G.cafe.level > 0) {
      this.add.text(x, yPos, '✅ Max Level', { font: '12px Arial', color: '#24a56a' });
    } else if (G.level < 8) {
      this.add.text(x, yPos, `🔒 Ab Level 8`, { font: '12px Arial', color: '#999' });
    }
    yPos += 30;
  }

  closeShop() {
    const uiScene = this.scene.get('UIScene');
    if (uiScene && uiScene.updateAll) uiScene.updateAll();
    this.scene.stop('ShopScene');
  }
}
