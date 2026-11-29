/* ══════════════════════════════════════
   Listen-Fenster — Gebäude bauen, Land kaufen, Tier kaufen

   Alle drei sind rollbare Listen (Mausrad, Wischen oder Pfeile).
   ══════════════════════════════════════ */

// Gemeinsamer Rahmen: Titel, optionaler Hinweis, Liste, Schließen-Knopf
function openListPanel(farm, { name, title, subtitle, width, rowHeight, count, renderRow, closeLabel = '❌ Schließen' }) {
  const ui = farm.ui();
  if (!ui) return null;
  const height = Math.min(ui.H - 80, 600);
  const panel = new UIPanel(ui, { name, width, height, title });
  let listTop = 48;
  if (subtitle) {
    panel.text(width / 2, 40, subtitle, { size: 11, color: '#2E7D32', origin: [0.5, 0.5] });
    listTop = 58;
  }
  panel.list = new UIScrollList(panel, {
    x: 15, y: listTop, width: width - 30, height: height - listTop - 45,
    rowHeight, count, renderRow: (i, y) => renderRow(i, y, panel),
  });
  panel.button(width / 2, height - 22, closeLabel, {
    bg: '#fff0f0', color: UI.css.red, size: 14, padX: 12, padY: 6, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Gebäude bauen (auf ein freies Feld) ─── */

// group: 'buildings' (Ställe und Betriebe) oder 'decor' (Dekoration)
function openBuildMenu(farm, row, col, group = 'buildings') {
  const decor = group === 'decor';
  const entries = Object.entries(BUILDING_CONFIG)
    .filter(([key, c]) => key !== 'farmhouse' && !c.isResearch && !c.isService && !c.isProject && !!c.isDecor === decor)
    .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].price - b[1].price);

  // Hinweis, was das Feld selbst bringt (auf dem iPad gibt es keinen Maus-Hinweis)
  const landInfo = describeLand(farm.grid[row][col].landType);
  const width = 380;

  const menu = openListPanel(farm, {
    name: 'build', title: decor ? '🌷 Schmücken' : '🏗️ Bauen', width, rowHeight: 38, count: entries.length,
    subtitle: decor ? 'Ein schöner Hof lockt Besucher: Sie zahlen mehr.' : (landInfo ? `${landInfo} — bleibt beim Bauen erhalten` : null),
    closeLabel: '❌ Abbrechen',
    renderRow: (i, y, panel) => {
      const [key, config] = entries[i];
      const locked = G.level < config.minLevel;
      const canAfford = G.money >= config.price;
      const rowW = width - 30 - 34; // Platz für die Roll-Pfeile

      let detail;
      if (locked) {
        detail = `Ab Level ${config.minLevel}`;
      } else {
        const parts = [];
        if (config.cap > 0) parts.push(`${config.cap} Plätze`);
        if (config.buildDays > 0) parts.push(`${config.buildDays}T Bauzeit`);
        if (config.isRiding) parts.push(`+${config.incomePerHorse}€/Pferd`);
        if (config.isDecor) parts.push(`Schönheit +${config.beauty}`);
        if (ANIMAL_JOBS[config.types[0]]) parts.push(`Aufgabe: ${ANIMAL_JOBS[config.types[0]].title}`);
        detail = parts.join(' · ') || 'Sofort nutzbar';
      }

      const label = locked ? `🔒 ${config.name}` : `${config.emoji} ${config.name} — ${formatNumber(config.price)}€`;
      const btn = panel.button(15, y + 2, label, {
        bg: locked ? '#e8e8e8' : '#f0f0f0',
        color: locked ? '#999999' : (canAfford ? UI.css.text : '#996600'),
        bold: !locked, padX: 8, padY: 3, fixedWidth: rowW,
        onClick: locked ? undefined : () => {
          if (farm.buildingSystem.buyBuilding(key, row, col)) panel.close();
        },
      });
      if (!locked) {
        btn.on('pointerover', () => btn.setBackgroundColor('#e0ffe0'));
        btn.on('pointerout', () => btn.setBackgroundColor('#f0f0f0'));
      }
      panel.text(25, y + 21, detail, { size: 10, color: locked ? '#aaaaaa' : UI.css.soft });
    },
  });
  if (!menu) return null;

  // Umschalten zwischen Gebäuden und Dekoration
  menu.button(12, 8, '🏠 Gebäude', {
    bg: decor ? '#eeeeee' : UI.css.green, color: decor ? UI.css.text : UI.css.white, size: 11, padX: 7, padY: 4,
    onClick: () => openBuildMenu(farm, row, col, 'buildings'),
  });
  menu.button(width - 12, 8, '🌷 Deko', {
    bg: decor ? UI.css.purple : '#eeeeee', color: decor ? UI.css.white : UI.css.text, size: 11, padX: 7, padY: 4, origin: [1, 0],
    onClick: () => openBuildMenu(farm, row, col, 'decor'),
  });
  return menu;
}

/* ─── Land kaufen (ein gesperrtes Feld freischalten) ─── */

function openLandMenu(farm, row, col) {
  const entries = Object.entries(LAND_CONFIG)
    .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].price - b[1].price);
  const width = 400;

  return openListPanel(farm, {
    name: 'land', title: '🗺️ Land erweitern & gestalten', width, rowHeight: 44, count: entries.length,
    renderRow: (i, y, panel) => {
      const [key, land] = entries[i];
      const blocker = farm.economySystem.getLandBlocker(key);
      const rowW = width - 30 - 34;

      if (blocker && blocker.reason === 'level') {
        panel.text(15, y + 4, `🔒 ${land.emoji} ${land.name} — ${blocker.text}`, { size: 12, color: '#aaaaaa' });
        return;
      }
      if (blocker && blocker.reason === 'requires') {
        panel.text(15, y + 2, `⚠️ ${land.emoji} ${land.name} — ${blocker.text}`, { size: 12, color: UI.css.orange });
        panel.text(25, y + 20, `${land.price}€ · ${land.desc}`, { size: 10, color: '#999999' });
        return;
      }

      const canAfford = !blocker;
      panel.button(15, y + 2, `${land.emoji} ${land.name} — ${land.price}€`, {
        padX: 8, padY: 3, fixedWidth: rowW, enabled: canAfford,
        onClick: () => {
          if (farm.economySystem.buyLand(row, col, key)) panel.close();
        },
      });
      panel.text(25, y + 24, canAfford ? land.desc : `${land.desc} (hast ${Math.round(G.money)}€)`, {
        size: 10, color: canAfford ? UI.css.soft : '#CC6600',
      });
    },
  });
}

/* ─── Tier kaufen ─── */

function openAnimalShop(farm) {
  const entries = Object.entries(ANIMAL_CONFIG)
    .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].buyCost - b[1].buyCost);
  const width = 380;

  const panel = openListPanel(farm, {
    name: 'animalshop', title: '🐾 Tier kaufen', width, rowHeight: 40, count: entries.length,
    renderRow: (i, y, p) => {
      const [type, cfg] = entries[i];

      if (G.level < cfg.minLevel) {
        p.text(15, y + 4, `🔒 ${cfg.emoji} ${cfg.name} — ab Level ${cfg.minLevel}`, {
          size: 12, color: '#999999', bg: '#e8e8e8', padX: 6, padY: 4, fixedWidth: width - 30 - 34,
        });
        return;
      }

      const canAfford = G.money >= cfg.buyCost;
      const owned = G.animals.filter(a => a.type === type).length;
      const hasStall = farm.animalSystem.hasStallFor(type);

      p.image(15, y, animalTextureKey(type, 'f'), 30);
      p.text(48, y + 3, cfg.name, {
        size: 12, bold: true, color: canAfford ? UI.css.text : '#996600', bg: '#f5f5f5', padX: 6, padY: 2,
      });

      let info = `${cfg.buyCost}€`;
      if (owned > 0) info += ` · ${owned} vorhanden`;
      if (!hasStall) info += ' · ⚠️ kein Stall!';
      p.text(132, y + 6, info, { size: 10, color: hasStall ? UI.css.soft : '#CC6600' });
      const job = ANIMAL_JOBS[type];
      const produce = cfg.produces ? `Gibt ${PRODUCT_CONFIG[cfg.produces].emoji} ${PRODUCT_CONFIG[cfg.produces].name}` : null;
      const use = job ? `Aufgabe: ${job.title}` : produce || (type === 'pferd' ? 'Reitstunden und Turniere' : type === 'pinguin' ? 'Lockt Besucher an' : '');
      if (use) p.text(52, y + 23, use, { size: 9, color: job ? '#1b7a4b' : UI.css.muted });

      // Nach dem Kauf bleibt die Liste an ihrer Stelle stehen
      const buy = gender => () => {
        farm.animalSystem.buyAnimal(type, gender);
        p.list.render();
      };
      p.button(width - 15 - 34 - 62, y + 2, '♂', { bg: '#e3f2fd', color: '#1565C0', size: 14, padX: 8, padY: 3, onClick: buy('m') });
      p.button(width - 15 - 34 - 28, y + 2, '♀', { bg: '#fce4ec', color: '#E91E63', size: 14, padX: 8, padY: 3, onClick: buy('f') });
    },
  });
  return panel;
}
