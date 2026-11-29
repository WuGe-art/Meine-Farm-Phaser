/* ══════════════════════════════════════
   ShopScene — Einkauf/Verkauf/Upgrades
   Overlay über FarmScene
   ══════════════════════════════════════ */

import { formatNumber } from '../utils/helpers.js';
import { ANIMAL_CONFIG } from '../config/animals.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { FARMHOUSE_LEVELS, RESEARCH_CONFIG } from '../config/levels.js';
import { MAX_ACTIVE_ORDERS, PROJECT_CONFIG } from '../config/content.js';
import { BEAUTY_MAX } from '../config/life.js';
import { MATH_LEVELS } from '../config/learn.js';
import { AUTO_DAY_OPTIONS } from '../config/farmwork.js';
import { G } from '../utils/SaveManager.js';
import { SERVICE_CONFIG } from '../systems/EconomySystem.js';
import { UI, uiShadow } from '../ui/kit.js';
import { describeService } from '../ui/panels/InfoPanels.js';
import { DayReportSetting } from '../ui/panels/DayReportPanel.js';
import { openStatsPanel, takeFarmPhoto } from '../ui/panels/ExtrasPanels.js';
import { openHelperPanel, openMailSendPanel } from '../ui/panels/FarmworkPanels.js';

export class ShopScene extends Phaser.Scene {
  constructor() {
    super('ShopScene');
  }

  create(data) {
    const tab = data?.tab || 'overview';
    const { w, h } = UI.applyScale(this, () => ({ tab }));
    this.farmScene = this.scene.get('FarmScene');

    // Overlay-Hintergrund
    this.overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.6).setInteractive();

    // Panel
    const pw = 600, ph = 500;
    uiShadow(this, w / 2 - pw / 2, h / 2 - ph / 2, pw, ph);
    this.panel = this.add.rectangle(w / 2, h / 2, pw, ph, 0xffffff, 0.97)
      .setStrokeStyle(3, 0x24a56a).setRounded(UI.radius.panel);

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
      { key: 'projects', label: '🏛️ Projekte' },
      { key: 'extras', label: '⚙️ Extras' },
    ];

    const tabY = h / 2 - ph / 2 + 15;
    tabs.forEach((t, i) => {
      const btn = this.add.text(w / 2 - pw / 2 + 16 + i * 93, tabY, t.label, {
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
      case 'projects': this.renderProjects(contentX, contentY, contentW); break;
      case 'extras': this.renderExtras(contentX, contentY, contentW); break;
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

    // Läden
    for (const [key, svc] of Object.entries(SERVICE_CONFIG)) {
      const level = G[svc.stateKey]?.level || 0;
      if (level > 0) text += `${svc.emoji} ${svc.levels[level].name}: ${describeService(key, level)}\n`;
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

    // Projekte, Schleifen, Statistik
    for (const [key, cfg] of Object.entries(PROJECT_CONFIG)) {
      const level = G.projects[key]?.level || 0;
      if (level > 0) text += `${cfg.emoji} ${cfg.levels[level].name}: ${cfg.describe(cfg.levels[level])}\n`;
    }
    const ribbons = Object.values(G.trophies).reduce((sum, t) => sum + t[0] + t[1] + t[2], 0);
    if (ribbons > 0) text += `🎀 ${ribbons} Turnier-Schleifen, davon ${Object.values(G.trophies).reduce((sum, t) => sum + t[0], 0)} Siege\n`;
    text += `💰 Insgesamt verdient: ${formatNumber(G.stats.earned)}€  |  🍼 ${G.stats.babies} Babys gezüchtet\n`;

    // Jahreszeit und Schönheit des Hofs
    text += `${this.farmScene.weatherSystem.describeSeason()}\n`;
    const beauty = this.farmScene.jobSystem.beauty();
    if (beauty > 0) text += `🌷 Schönheit ${beauty}: Besucher zahlen ${Math.min(BEAUTY_MAX, beauty)} % mehr\n`;

    this.add.text(x, y, text, {
      font: '13px Arial', color: '#333', lineSpacing: 4, wordWrap: { width: w }
    });
  }

  // Einstellungen und kleine Extras: Tagesbericht, einfacher Modus,
  // Rechenaufgaben, englische Wörter, Statistik, Foto
  renderExtras(x, y, w) {
    const farm = this.farmScene;
    let yPos = y;
    const row = (label, value, on, hint, onClick) => {
      this.add.text(x, yPos, label, { font: 'bold 14px Arial', color: '#333' });
      const btn = this.add.text(x + w, yPos - 4, value, {
        font: 'bold 12px Arial', color: '#fff', backgroundColor: on ? '#24a56a' : '#999999', padding: { x: 12, y: 6 }
      }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => { onClick(); this.scene.restart({ tab: 'extras' }); });
      this.add.text(x, yPos + 21, hint, { font: '11px Arial', color: '#666', wordWrap: { width: w - 20 } });
      yPos += 56;
    };

    const report = DayReportSetting.isOn();
    row('📰 Tagesbericht am Morgen', report ? 'an' : 'aus', report,
      'Eine Karte zeigt jeden Morgen, was über Nacht passiert ist.',
      () => DayReportSetting.set(!report));
    row('🧸 Einfacher Modus', G.easy ? 'an' : 'aus', G.easy,
      'Für die Kleinen: Tiere werden nicht hungrig, und es passiert nichts, was etwas kostet.',
      () => { G.easy = !G.easy; });
    row('🧮 Rechenaufgaben', MATH_LEVELS[G.learn.math].name, G.learn.math !== 'off',
      'Im Verkaufs-Fenster: Wer richtig rechnet, bekommt an dem Tag 10 % mehr.',
      () => farm.learnSystem.cycleMath());
    row('🔤 Englische Wörter', G.learn.english ? 'an' : 'aus', G.learn.english,
      'Tiere und Waren zeigen auch ihr englisches Wort, zum Beispiel „Kuh (cow)".',
      () => { G.learn.english = !G.learn.english; });
    const auto = AUTO_DAY_OPTIONS.find(o => o.seconds === G.autoDay) || AUTO_DAY_OPTIONS[0];
    row('⏱️ Zeit läuft von selbst', auto.name, auto.seconds > 0,
      'Der nächste Tag beginnt von allein. Solange ein Fenster offen ist, wartet die Zeit.',
      () => { G.autoDay = AUTO_DAY_OPTIONS[(AUTO_DAY_OPTIONS.indexOf(auto) + 1) % AUTO_DAY_OPTIONS.length].seconds; });

    yPos += 8;
    const action = (bx, label, bg, run) => {
      const btn = this.add.text(bx, yPos, label, {
        font: 'bold 13px Arial', color: '#fff', backgroundColor: bg, padding: { x: 14, y: 8 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => { this.closeShop(); run(); });
    };
    action(x, '📈 Statistik', '#4C97FF', () => openStatsPanel(farm));
    action(x + 126, '📷 Foto', '#9B59B6', () => takeFarmPhoto(farm));
    action(x + 222, '👥 Helfer', '#24a56a', () => openHelperPanel(farm));
    action(x + 328, '📮 Geschenk schicken', '#E91E63', () => openMailSendPanel(farm));
  }

  renderProjects(x, y, w) {
    let yPos = y;
    const sys = this.farmScene.projectSystem;
    this.add.text(x, yPos, 'Große Bauprojekte: teuer, aber jede Stufe bringt dauerhaft etwas.', { font: '12px Arial', color: '#666' });
    yPos += 26;

    for (const [key, cfg] of Object.entries(PROJECT_CONFIG)) {
      const st = sys.state(key);
      const current = sys.current(key);
      const next = cfg.levels[st.level + 1];
      const status = current ? `${current.name} — ${cfg.describe(current)}` : 'Noch nicht gebaut';
      this.add.text(x, yPos, `${cfg.emoji} ${cfg.name}: ${status}`, { font: 'bold 13px Arial', color: '#333', wordWrap: { width: w } });
      yPos += 18;

      if (st.building) {
        this.add.text(x + 10, yPos, `🏗️ Bau läuft: noch ${st.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
      } else if (!sys.isUnlocked(key)) {
        this.add.text(x + 10, yPos, `🔒 Wird bei Level ${cfg.minLevel} freigeschaltet (du bist Level ${G.level})`, { font: '11px Arial', color: '#999' });
      } else if (next) {
        const reqs = sys.getRequirements(key);
        const canBuild = reqs.every(r => r.ok);
        this.add.text(x + 10, yPos, `Nächste Stufe: ${next.name} · ${cfg.describe(next)}`, { font: '11px Arial', color: '#666' });
        yPos += 16;
        const reqLines = reqs.map(r => (r.ok ? `✅ ${r.text}` : `❌ ${r.text} ${r.hint}`));
        reqLines.push(`⏱ ${next.buildDays} Tage Bauzeit`);
        this.add.text(x + 10, yPos, reqLines.join('  ·  '), { font: '10px Arial', color: canBuild ? '#24a56a' : '#CC6600' });
        yPos += 16;
        const btn = this.add.text(x + 10, yPos, current ? '⬆️ Ausbauen' : '⬆️ Bauen', {
          font: 'bold 12px Arial', color: '#fff',
          backgroundColor: canBuild ? '#24a56a' : '#aaa',
          padding: { x: 10, y: 4 }
        }).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => {
          if (sys.startUpgrade(key)) this.scene.restart({ tab: 'projects' });
        });
      } else {
        this.add.text(x + 10, yPos, '✅ Höchste Stufe erreicht', { font: '12px Arial', color: '#24a56a' });
      }
      yPos += 32;
    }
  }

  renderOrders(x, y, w) {
    const os = this.farmScene.orderSystem;
    const active = G.activeOrders || [];
    const full = active.length >= MAX_ACTIVE_ORDERS;
    const restart = () => this.scene.restart({ tab: 'orders' });
    const button = (bx, by, label, bg, onClick) => {
      const btn = this.add.text(bx, by, label, {
        font: 'bold 11px Arial', color: '#fff', backgroundColor: bg, padding: { x: 8, y: 4 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', onClick);
    };
    let yPos = y;

    // Angenommene Aufträge
    this.add.text(x, yPos, `📋 Angenommen: ${active.length} von ${MAX_ACTIVE_ORDERS}`, { font: 'bold 13px Arial', color: '#4C97FF' });
    yPos += 24;
    if (active.length === 0) {
      this.add.text(x, yPos, 'Noch kein Auftrag angenommen.', { font: '12px Arial', color: '#888', fontStyle: 'italic' });
      yPos += 26;
    }
    for (const o of active) {
      const have = G.products[o.product] || 0;
      const ready = have >= o.amount;
      this.add.text(x, yPos, `${o.title}  →  +${formatNumber(os.rewardFor(o))}€`, { font: '12px Arial', color: '#333' });
      this.add.text(x, yPos + 17, ready ? '✅ Alles da!' : `Du hast ${have} von ${o.amount}`, {
        font: '11px Arial', color: ready ? '#24a56a' : '#CC6600'
      });
      button(x + 300, yPos + 4, '✅ Abgeben', ready ? '#24a56a' : '#aaa', () => { os.fulfillOrder(o.id); restart(); });
      button(x + 392, yPos + 4, '↩️ Zurückgeben', '#E74C3C', () => { os.cancelOrder(o.id); restart(); });
      yPos += 44;
    }
    yPos += 8;

    // Aufträge zur Auswahl
    const donkeys = this.farmScene.jobSystem.orderBonus();
    this.add.text(x, yPos, donkeys > 0 ? `🆕 Zur Auswahl (deine Esel tragen: +${Math.round(donkeys * 100)} %):` : '🆕 Zur Auswahl:', { font: 'bold 13px Arial', color: '#333' });
    yPos += 24;
    for (const o of (G.availableOrders || [])) {
      this.add.text(x, yPos, `${o.title}  →  +${formatNumber(os.rewardFor(o))}€`, { font: o.big ? 'bold 12px Arial' : '12px Arial', color: o.big ? '#b8860b' : '#333' });
      button(x + 300, yPos - 3, '📋 Annehmen', full ? '#aaa' : '#4C97FF', () => { os.acceptOrder(o.id); restart(); });
      yPos += 28;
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
    const econ = this.farmScene.economySystem;

    // ─── Farmhaus ───
    const fh = FARMHOUSE_LEVELS[G.farmhouse.level];
    const fhNext = G.farmhouse.level < FARMHOUSE_LEVELS.length - 1 ? FARMHOUSE_LEVELS[G.farmhouse.level + 1] : null;
    this.add.text(x, yPos, `🏠 Farmhaus: ${fh.name} (XP +${Math.round(fh.xpBonus * 100)}%)`, { font: 'bold 13px Arial', color: '#333' });
    yPos += 18;
    if (G.farmhouse.building) {
      this.add.text(x + 10, yPos, `🏗️ Bau läuft: noch ${G.farmhouse.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
    } else if (fhNext) {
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
        if (econ.startFarmhouseUpgrade()) this.scene.restart({ tab: 'upgrades' });
      });
    } else {
      this.add.text(x + 10, yPos, '✅ Maximale Ausbaustufe erreicht', { font: '12px Arial', color: '#24a56a' });
    }
    yPos += 32;

    // ─── Läden: Hofladen, Café, Bauernladen — ein Aufbau für alle ───
    for (const [key, svc] of Object.entries(SERVICE_CONFIG)) {
      const st = G[svc.stateKey];
      const current = svc.levels[st.level];
      const next = svc.levels[st.level + 1];
      const status = current ? `${current.name} — ${describeService(key, st.level)}` : 'Nicht gebaut';
      this.add.text(x, yPos, `${svc.emoji} ${svc.label}: ${status}`, { font: 'bold 13px Arial', color: '#333' });
      yPos += 18;

      if (st.building) {
        this.add.text(x + 10, yPos, `🏗️ Bau läuft: noch ${st.buildDaysLeft} Tage`, { font: '12px Arial', color: '#FF6B35' });
      } else if (!current && G.level < svc.minLevel) {
        this.add.text(x + 10, yPos, `🔒 Wird bei Level ${svc.minLevel} freigeschaltet (du bist Level ${G.level})`, { font: '11px Arial', color: '#999' });
      } else if (next) {
        const reqs = econ.getServiceRequirements(key);
        const canBuild = reqs.every(r => r.ok);
        this.add.text(x + 10, yPos, `Nächste Stufe: ${next.name} · ${describeService(key, st.level + 1)}`, {
          font: '11px Arial', color: '#666'
        });
        yPos += 16;
        const reqLines = reqs.map(r => (r.ok ? `✅ ${r.text}` : `❌ ${r.text} ${r.hint}`));
        if (next.buildDays > 0) reqLines.push(`⏱ ${next.buildDays} Tage Bauzeit`);
        this.add.text(x + 10, yPos, reqLines.join('  ·  '), {
          font: '10px Arial', color: canBuild ? '#24a56a' : '#CC6600'
        });
        yPos += 16;
        const btn = this.add.text(x + 10, yPos, current ? '⬆️ Ausbauen' : '⬆️ Bauen', {
          font: 'bold 12px Arial', color: '#fff',
          backgroundColor: canBuild ? '#24a56a' : '#aaa',
          padding: { x: 10, y: 4 }
        }).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => {
          if (econ.startServiceUpgrade(key)) {
            this.farmScene.renderAllTiles();
            this.scene.restart({ tab: 'upgrades' });
          }
        });
      } else {
        this.add.text(x + 10, yPos, '✅ Maximale Ausbaustufe erreicht', { font: '12px Arial', color: '#24a56a' });
      }
      yPos += 32;
    }
  }

  closeShop() {
    const uiScene = this.scene.get('UIScene');
    if (uiScene && uiScene.updateAll) uiScene.updateAll();
    this.scene.stop('ShopScene');
  }
}
