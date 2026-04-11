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

    // XP Progress
    if (next) {
      const xpNeeded = next.xp - G.xp;
      text += `⭐ ${G.xp}/${next.xp} XP — noch ${xpNeeded} XP bis ${next.title}\n`;
    } else {
      text += `⭐ ${G.xp} XP (Maximales Level erreicht!)\n`;
    }

    // What unlocks at next level
    if (next) {
      const unlocksBuildings = Object.entries(BUILDING_CONFIG)
        .filter(([k, c]) => c.minLevel === next.level && !c.isResearch && k !== 'farmhouse')
        .map(([k, c]) => `${c.emoji} ${c.name}`);
      const unlocksAnimals = Object.entries(ANIMAL_CONFIG)
        .filter(([k, c]) => c.minLevel === next.level)
        .map(([k, c]) => `${c.emoji} ${c.name}`);
      const unlocks = [...new Set([...unlocksBuildings, ...unlocksAnimals])];
      if (unlocks.length > 0) {
        text += `🔓 Bei Level ${next.level}: ${unlocks.join(', ')}\n`;
      }
    }
    text += '\n';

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
    this.add.text(x, yPos, `🏠 Farmhaus: ${fh.name} (XP +${Math.round(fh.xpBonus * 100)}%)`, { font: 'bold 13px Arial', color: '#333' });
    yPos += 18;
    if (fhNext && !G.farmhouse.building) {
      const canBuild = G.money >= fhNext.cost;
      this.add.text(x + 10, yPos, `Nächste Stufe: ${fhNext.name} · XP +${Math.round(fhNext.xpBonus * 100)}%`, {
        font: '11px Arial', color: '#666'
      });
      yPos += 16;
      const reqParts = [];
      reqParts.push(canBuild ? `✅ ${fhNext.cost}€` : `❌ ${fhNext.cost}€ (hast ${Math.round(G.money)}€)`);
      if (fhNext.buildDays > 0) reqParts.push(`⏱ ${fhNext.buildDays} Tage Bauzeit`);
      this.add.text(x + 10, yPos, reqParts.join('  ·  '), {
        font: '10px Arial', color: canBuild ? '#24a56a' : '#CC6600'
      });
      yPos += 16;
      const btn = this.add.text(x + 10, yPos, `⬆️ Ausbauen`, {
        font: 'bold 12px Arial', color: '#fff',
        backgroundColor: canBuild ? '#FF6B35' : '#aaa',
        padding: { x: 10, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        if (!canBuild) { this.farmScene.showToast(`💸 ${fhNext.name} kostet ${fhNext.cost}€`); return; }
        prog.spendMoney(fhNext.cost);
        G.farmhouse.building = true;
        G.farmhouse.buildDaysLeft = fhNext.buildDays;
        G.farmhouse.targetLevel = fhNext.level;
        this.farmScene.showToast(`🏗️ ${fhNext.name} wird gebaut!`);
        this.scene.restart({ tab: 'upgrades' });
      });
    } else if (G.farmhouse.building) {
      this.add.text(x + 10, yPos, `🏗️ Bau läuft: noch ${G.farmhouse.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
    } else if (!fhNext) {
      this.add.text(x + 10, yPos, '✅ Maximale Ausbaustufe erreicht', { font: '12px Arial', color: '#24a56a' });
    }
    yPos += 32;

    // Hofladen
    const hlNext = G.hofladen.level < HOFLADEN_LEVELS.length - 1 ? HOFLADEN_LEVELS[G.hofladen.level + 1] : null;
    const hlCurrent = G.hofladen.level > 0 ? HOFLADEN_LEVELS[G.hofladen.level] : null;
    this.add.text(x, yPos, `🏪 Hofladen: ${hlCurrent ? `${hlCurrent.name} (${hlCurrent.priceMult}x Preise)` : 'Nicht gebaut'}`, { font: 'bold 13px Arial', color: '#333' });
    yPos += 18;
    if (hlNext && !G.hofladen.building) {
      const types = prog.getAnimalTypes();
      const hasMoney = G.money >= hlNext.cost;
      const hasTypes = types >= hlNext.reqTypes;
      const canBuild = hasMoney && hasTypes;
      this.add.text(x + 10, yPos, `Nächste Stufe: ${hlNext.name} · ${hlNext.priceMult}x Verkaufspreise`, {
        font: '11px Arial', color: '#666'
      });
      yPos += 16;
      const reqLines = [];
      reqLines.push(hasMoney ? `✅ ${hlNext.cost}€` : `❌ ${hlNext.cost}€ (hast ${Math.round(G.money)}€)`);
      reqLines.push(hasTypes ? `✅ ${hlNext.reqTypes} Tierarten` : `❌ ${hlNext.reqTypes} Tierarten (hast ${types})`);
      if (hlNext.buildDays > 0) reqLines.push(`⏱ ${hlNext.buildDays} Tage Bauzeit`);
      this.add.text(x + 10, yPos, reqLines.join('  ·  '), {
        font: '10px Arial', color: canBuild ? '#24a56a' : '#CC6600'
      });
      yPos += 16;
      const btn = this.add.text(x + 10, yPos, `⬆️ Bauen`, {
        font: 'bold 12px Arial', color: '#fff',
        backgroundColor: canBuild ? '#24a56a' : '#aaa',
        padding: { x: 10, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        if (!hasMoney) { this.farmScene.showToast(`💸 ${hlNext.name} kostet ${hlNext.cost}€`); return; }
        if (!hasTypes) { this.farmScene.showToast(`⚠️ Du brauchst ${hlNext.reqTypes} verschiedene Tierarten (hast ${types})`); return; }
        prog.spendMoney(hlNext.cost);
        G.hofladen.building = true;
        G.hofladen.buildDaysLeft = hlNext.buildDays;
        G.hofladen.targetLevel = hlNext.level;
        this.farmScene.showToast(`🏗️ ${hlNext.name} wird gebaut!`);
        this.scene.restart({ tab: 'upgrades' });
      });
    } else if (G.hofladen.building) {
      this.add.text(x + 10, yPos, `🏗️ Bau läuft: noch ${G.hofladen.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
    } else if (!hlNext) {
      this.add.text(x + 10, yPos, '✅ Maximale Ausbaustufe erreicht', { font: '12px Arial', color: '#24a56a' });
    }
    yPos += 32;

    // Café
    const cafeNext = G.cafe.level < CAFE_LEVELS.length - 1 ? CAFE_LEVELS[G.cafe.level + 1] : null;
    const cafeCurrent = G.cafe.level > 0 ? CAFE_LEVELS[G.cafe.level] : null;
    this.add.text(x, yPos, `☕ Café: ${cafeCurrent ? `${cafeCurrent.name} (+${cafeCurrent.income}€/Tag)` : 'Nicht gebaut'}`, { font: 'bold 13px Arial', color: '#333' });
    yPos += 18;
    if (G.level < 8 && !cafeCurrent) {
      this.add.text(x + 10, yPos, `🔒 Wird bei Level 8 freigeschaltet (du bist Level ${G.level})`, { font: '11px Arial', color: '#999' });
    } else if (cafeNext && !G.cafe.building) {
      const canBuild = G.money >= cafeNext.cost;
      this.add.text(x + 10, yPos, `Nächste Stufe: ${cafeNext.name} · +${cafeNext.income}€/Tag`, {
        font: '11px Arial', color: '#666'
      });
      yPos += 16;
      const reqParts = [];
      reqParts.push(canBuild ? `✅ ${cafeNext.cost}€` : `❌ ${cafeNext.cost}€ (hast ${Math.round(G.money)}€)`);
      if (cafeNext.buildDays > 0) reqParts.push(`⏱ ${cafeNext.buildDays} Tage Bauzeit`);
      this.add.text(x + 10, yPos, reqParts.join('  ·  '), {
        font: '10px Arial', color: canBuild ? '#24a56a' : '#CC6600'
      });
      yPos += 16;
      const btn = this.add.text(x + 10, yPos, `⬆️ Bauen`, {
        font: 'bold 12px Arial', color: '#fff',
        backgroundColor: canBuild ? '#8B4513' : '#aaa',
        padding: { x: 10, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        if (!canBuild) { this.farmScene.showToast(`💸 ${cafeNext.name} kostet ${cafeNext.cost}€`); return; }
        prog.spendMoney(cafeNext.cost);
        G.cafe.building = true;
        G.cafe.buildDaysLeft = cafeNext.buildDays;
        G.cafe.targetLevel = cafeNext.level;
        this.farmScene.showToast(`🏗️ ${cafeNext.name} wird gebaut!`);
        this.scene.restart({ tab: 'upgrades' });
      });
    } else if (G.cafe.building) {
      this.add.text(x + 10, yPos, `🏗️ Bau läuft: noch ${G.cafe.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
    } else if (!cafeNext && cafeCurrent) {
      this.add.text(x + 10, yPos, '✅ Maximale Ausbaustufe erreicht', { font: '12px Arial', color: '#24a56a' });
    }
    yPos += 30;
  }

  closeShop() {
    const uiScene = this.scene.get('UIScene');
    if (uiScene && uiScene.updateAll) uiScene.updateAll();
    this.scene.stop('ShopScene');
  }
}
