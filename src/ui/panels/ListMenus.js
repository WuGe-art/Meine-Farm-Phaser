/* ══════════════════════════════════════
   Listen-Fenster — Gebäude bauen, Land kaufen, Tier kaufen

   Alle drei sind rollbare Listen (Mausrad, Wischen oder Pfeile).
   ══════════════════════════════════════ */

import { formatNumber } from '../../utils/helpers.js';
import { ANIMAL_CONFIG, PRODUCT_CONFIG } from '../../config/animals.js';
import { BUILDING_CONFIG } from '../../config/buildings.js';
import { LAND_CONFIG } from '../../config/constants.js';
import { ANIMAL_JOBS } from '../../config/life.js';
import { G } from '../../utils/SaveManager.js';
import { withEnglish } from '../../systems/LearnSystem.js';
import { buildingTexture } from '../../render/buildingGraphics.js';
import { animalTextureKey } from '../../render/animalArt.js';
import { describeLand } from '../../render/GridRenderer.js';
import { UI, UIPanel, UIScrollList, uiOnClick } from '../kit.js';

// Gemeinsamer Rahmen: Titel, optionaler Hinweis, Liste, Schließen-Knopf
export function openListPanel(farm, { name, title, subtitle, width, rowHeight, count, renderRow, closeLabel = '❌ Schließen' }) {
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

/* ─── Gebäude bauen (auf ein freies Feld) ───
   Drei Gruppen: Ställe, Betriebe, Deko. Jede Zeile zeigt ein Bild des
   Gebäudes, den Preis und in einem Satz, wozu es gut ist. */

export const BUILD_GROUPS = [
  { key: 'stalls', label: '🐾 Ställe',   title: '🏗️ Stall bauen',   test: c => c.cap > 0 },
  { key: 'works',  label: '🏭 Betriebe', title: '🏗️ Betrieb bauen', test: c => c.cap === 0 && !c.isDecor },
  { key: 'decor',  label: '🌷 Deko',     title: '🌷 Hof schmücken', test: c => !!c.isDecor },
];

// Ein Satz: Wozu ist das Gebäude gut?
export function describeBuilding(farm, key, config) {
  const parts = [];
  if (config.isDecor) {
    parts.push(`Schönheit +${config.beauty}: Besucher zahlen mehr`);
  } else if (config.isRiding) {
    parts.push(`${config.cap} Plätze`, `+${config.incomePerHorse}€ je Pferd am Tag`);
  } else if (config.isProcessing) {
    parts.push(farm.processingSystem.describeRecipe(key));
  } else if (config.cap > 0) {
    const type = config.types[0];
    const animal = ANIMAL_CONFIG[type];
    parts.push(`${config.cap} Plätze für ${animal.plural}`);
    if (animal.produces) parts.push(`geben ${PRODUCT_CONFIG[animal.produces].emoji} ${PRODUCT_CONFIG[animal.produces].name}`);
    else if (ANIMAL_JOBS[type]) parts.push(`Aufgabe: ${ANIMAL_JOBS[type].title}`);
    else if (type === 'pferd') parts.push('für Reitstunden und Turniere');
    else if (type === 'pinguin') parts.push('locken Besucher an');
  } else if (config.isBed) {
    parts.push('Säen, gießen, ernten: Karotten, Sonnenblumen, Kürbisse');
  } else if (key === 'futterspeicher') {
    parts.push('Futter-Packungen sind um die Hälfte größer · Heu bleibt bei Regen trocken');
  }
  if (config.buildDays > 0) parts.push(`${config.buildDays} ${config.buildDays === 1 ? 'Tag' : 'Tage'} Bauzeit`);
  return parts.join(' · ');
}

export function openBuildMenu(farm, row, col, group = 'stalls') {
  const ui = farm.ui();
  if (!ui) return null;
  const current = BUILD_GROUPS.find(g => g.key === group) || BUILD_GROUPS[0];
  const entries = Object.entries(BUILDING_CONFIG)
    .filter(([key, c]) => key !== 'farmhouse' && !c.isResearch && !c.isService && !c.isProject && current.test(c))
    .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].price - b[1].price);

  const width = 440, height = Math.min(ui.H - 80, 600);
  const panel = new UIPanel(ui, { name: 'build', width, height, title: current.title });

  // Gruppen
  let tabX = 15;
  for (const g of BUILD_GROUPS) {
    const active = g.key === current.key;
    const tab = panel.button(tabX, 40, g.label, {
      bg: active ? UI.css.green : '#eeeeee', color: active ? UI.css.white : UI.css.text,
      size: 12, padX: 9, padY: 5, onClick: () => openBuildMenu(farm, row, col, g.key),
    });
    tabX += tab.width + 6;
  }
  // Hinweis, was das Feld selbst bringt (auf dem iPad gibt es keinen Maus-Hinweis)
  const landInfo = describeLand(farm.grid[row][col].landType);
  if (landInfo) panel.text(width - 15, 45, `${landInfo} bleibt`, { size: 10, color: '#2E7D32', origin: [1, 0] });

  const listTop = 74, rowH = 50;
  const rowW = width - 30 - 34;   // Platz für die Roll-Pfeile
  panel.list = new UIScrollList(panel, {
    x: 15, y: listTop, width: width - 30, height: height - listTop - 45, rowHeight: rowH, count: entries.length,
    renderRow: (i, y) => {
      const [key, config] = entries[i];
      const locked = G.level < config.minLevel;
      const canAfford = G.money >= config.price;

      const bg = panel.rect(15, y + 2, rowW, rowH - 5, locked ? 0xeeeeee : 0xf1f8f3, 1);
      if (!locked) {
        uiOnClick(bg, () => { if (farm.buildingSystem.buyBuilding(key, row, col)) panel.close(); });
        bg.on('pointerover', () => bg.setFillStyle(0xdcf5e3));
        bg.on('pointerout', () => bg.setFillStyle(0xf1f8f3));
      }
      const img = panel.image(19, y + 3, buildingTexture(ui, key), 42);
      if (locked) img.setAlpha(0.35);
      panel.text(68, y + 6, locked ? `🔒 ${config.name}` : config.name, { size: 13, bold: true, color: locked ? '#999999' : UI.css.text });
      panel.text(15 + rowW - 8, y + 6, locked ? `ab Level ${config.minLevel}` : `${formatNumber(config.price)}€`, {
        size: 13, bold: true, color: locked ? '#999999' : canAfford ? UI.css.green : '#CC6600', origin: [1, 0],
      });
      panel.text(68, y + 26, describeBuilding(farm, key, config), { size: 10, color: locked ? '#aaaaaa' : UI.css.soft });
    },
  });

  panel.button(width / 2, height - 22, '❌ Abbrechen', {
    bg: '#fff0f0', color: UI.css.red, size: 14, padX: 12, padY: 6, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Land kaufen (ein gesperrtes Feld freischalten) ─── */

export function openLandMenu(farm, row, col) {
  // Auf der Alm gibt es andere Felder als auf der Farm
  const region = farm.almSystem.regionOf(col);
  const entries = Object.entries(LAND_CONFIG)
    .filter(([, land]) => (land.region || 'farm') === region)
    .sort((a, b) => a[1].minLevel - b[1].minLevel || a[1].price - b[1].price);
  const width = 400;

  return openListPanel(farm, {
    name: 'land', title: region === 'alm' ? '🏔️ Land auf der Alm' : '🗺️ Land erweitern & gestalten', width, rowHeight: 44, count: entries.length,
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

export function openAnimalShop(farm) {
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
      p.text(48, y + 3, withEnglish(cfg.name, type), {
        size: 12, bold: true, color: canAfford ? UI.css.text : '#996600', bg: '#f5f5f5', padX: 6, padY: 2,
      });

      let info = `${cfg.buyCost}€`;
      if (owned > 0) info += ` · ${owned} vorhanden`;
      if (!hasStall) info += ' · ⚠️ kein Stall!';
      p.text(G.learn.english ? 190 : 132, y + 6, info, { size: 10, color: hasStall ? UI.css.soft : '#CC6600' });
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
