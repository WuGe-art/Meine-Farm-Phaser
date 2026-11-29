/* ══════════════════════════════════════
   Meine Tiere — alle Tiere der Farm in einer Liste

   Oben wählt man aus: alle, hungrig, trächtig, jung, alt, besondere Farbe.
   „▶ Stall" springt zum Stall des Tiers. Unten lassen sich Jungtiere und
   alte Tiere gesammelt verkaufen (mit Rückfrage).
   ══════════════════════════════════════ */

import { formatNumber, hungerColor } from '../../utils/helpers.js';
import { ANIMAL_CONFIG } from '../../config/animals.js';
import { COAT_RARITY, getCoat } from '../../config/content.js';
import { SICK_CURE_COST } from '../../config/farmwork.js';
import { G } from '../../utils/SaveManager.js';
import { animalTextureKey } from '../../render/animalArt.js';
import { UI, UIPanel, UIScrollList, uiConfirm } from '../kit.js';
import { STAGE_LABELS, openBuildingPanel } from './StallPanel.js';

export const ANIMAL_FILTERS = [
  { key: 'all',      label: 'Alle',         test: () => true },
  { key: 'hungry',   label: '🍽️ Hungrig',   test: a => a.hunger < 50 },
  { key: 'pregnant', label: '💕 Trächtig',  test: a => a.pregnant },
  { key: 'young',    label: '🍼 Jung',      test: (a, stage) => stage === 'baby' || stage === 'young' },
  { key: 'old',      label: '👴 Alt',       test: (a, stage) => stage === 'senior' || stage === 'old' },
  { key: 'special',  label: '★ Besonders',  test: a => getCoat(a.type, a.coat).rarity >= 2 },
  { key: 'sick',     label: '🤒 Krank',     test: a => !!a.sick },
];

// Feld, auf dem ein Gebäude steht: { row, col } oder null
export function findBuildingTile(farm, buildingId) {
  for (let row = 0; row < farm.grid.length; row++) {
    for (let col = 0; col < farm.grid[row].length; col++) {
      const b = farm.grid[row][col].building;
      if (b && b.id === buildingId) return { row, col };
    }
  }
  return null;
}

// Kamera zum Gebäude fahren und sein Fenster öffnen
export function jumpToBuilding(farm, buildingId) {
  const tile = findBuildingTile(farm, buildingId);
  if (!tile) return false;
  const { cx, cy } = farm.gridRenderer.tileRect(tile.row, tile.col);
  farm.cameras.main.pan(cx, cy, 350, 'Sine.easeInOut');
  openBuildingPanel(farm, tile.row, tile.col);
  return true;
}

export function openAnimalListPanel(farm, filterKey = 'all') {
  const ui = farm.ui();
  if (!ui) return null;
  const sys = farm.animalSystem;
  const speciesOrder = Object.keys(ANIMAL_CONFIG);
  const stageOf = new Map(G.animals.map(a => [a.id, sys.getAgeStage(a)]));
  const matching = f => G.animals.filter(a => f.test(a, stageOf.get(a.id)));
  const filter = ANIMAL_FILTERS.find(f => f.key === filterKey) || ANIMAL_FILTERS[0];
  const animals = matching(filter).sort((a, b) => {
    if (filter.key === 'hungry') return a.hunger - b.hunger;
    return speciesOrder.indexOf(a.type) - speciesOrder.indexOf(b.type) || a.name.localeCompare(b.name, 'de');
  });

  const width = 640, height = Math.min(ui.H - 20, 560);
  const panel = new UIPanel(ui, { name: 'animals', width, height, title: `📋 Meine Tiere (${G.animals.length})`, closeX: true });
  const reopen = (key = filter.key) => openAnimalListPanel(farm, key);

  // Auswahl
  let chipX = 16;
  for (const f of ANIMAL_FILTERS) {
    const active = f.key === filter.key;
    if (f.key === 'sick' && matching(f).length === 0 && !active) continue;   // nur zeigen, wenn jemand krank ist
    const chip = panel.button(chipX, 42, `${f.label} ${matching(f).length}`, {
      bg: active ? UI.css.green : '#eeeeee', color: active ? UI.css.white : UI.css.text,
      size: 12, padX: 8, padY: 5, onClick: () => reopen(f.key),
    });
    chipX += chip.width + 6;
  }

  // Liste
  const listY = 78, rowH = 36;
  const listH = height - listY - 60;
  if (animals.length === 0) {
    panel.text(width / 2, listY + 30, G.animals.length === 0 ? 'Du hast noch keine Tiere.' : 'Kein Tier passt zu dieser Auswahl.', {
      size: 13, italic: true, color: UI.css.muted, origin: [0.5, 0.5],
    });
  } else {
    new UIScrollList(panel, {
      x: 10, y: listY, width: width - 20, height: listH, rowHeight: rowH, count: animals.length,
      renderRow: (i, y) => {
        const a = animals[i];
        const cfg = ANIMAL_CONFIG[a.type];
        const stage = stageOf.get(a.id);
        const coat = getCoat(a.type, a.coat);
        const special = coat.rarity >= 2;
        if (i % 2 === 1) panel.rect(10, y, width - 56, rowH, 0xf6f6f6, 1);

        panel.image(14, y + 3, animalTextureKey(a.type, a.gender, a.coat), 30);
        const shortName = a.name.length > 22 ? a.name.slice(0, 21) + '…' : a.name;
        const name = panel.text(50, y + 3, shortName, { size: 13, bold: true });
        panel.text(50 + name.width + 4, y + 3, a.gender === 'f' ? '♀' : '♂', {
          size: 13, bold: true, color: a.gender === 'f' ? '#E91E63' : '#1565C0',
        });
        const details = [cfg.name, a.sick ? '🤒 krank' : STAGE_LABELS[stage]];
        if (special) details.push(`${coat.name} ${COAT_RARITY[coat.rarity].stars}`);
        panel.text(50, y + 20, details.join(' · '), { size: 10, bold: special, color: special ? '#b8860b' : UI.css.muted });

        panel.bar(300, y + 14, 90, 9, a.hunger / 100, hungerColor(a.hunger));
        panel.text(396, y + 10, `${Math.round(a.hunger)}%`, { size: 11, bold: true, color: a.hunger < 30 ? UI.css.red : UI.css.text });
        if (a.pregnant) {
          const days = Math.max(1, sys.getBreedDays(a.type) - a.pregDays);
          panel.text(438, y + 10, `💕 noch ${days} T`, { size: 11, bold: true, color: '#E91E63' });
        }

        if (a.buildingId) {
          panel.button(width - 52, y + 7, '▶ Stall', {
            bg: UI.css.blue, size: 11, padX: 8, padY: 4, origin: [1, 0],
            onClick: () => { panel.close(); jumpToBuilding(farm, a.buildingId); },
          });
        } else {
          panel.text(width - 52, y + 11, 'ohne Stall', { size: 10, color: UI.css.muted, origin: [1, 0] });
        }
      },
    });
  }

  // Sammelverkauf, mit Rückfrage. Besondere Farben bleiben immer da.
  panel.hline(height - 56, 10, 0xdddddd);
  const saleButton = (x, label, list, word, sell) => {
    panel.button(x, height - 44, `💰 ${label} verkaufen (${list.length})`, {
      bg: UI.css.orange, size: 12, padX: 10, padY: 6, enabled: list.length > 0,
      onClick: () => {
        if (list.length === 0) { farm.showToast(`Keine ${word} zum Verkaufen.`); return; }
        uiConfirm(ui, {
          title: `${list.length} ${word} verkaufen?`,
          text: `Du bekommst ${formatNumber(sys.saleValue(list))}€. Tiere mit besonderer Farbe (★) bleiben auf der Farm.`,
          yes: '💰 Ja, verkaufen', danger: true,
          onYes: () => { farm.withUndo(`${list.length} ${word} verkauft`, sell); reopen(); },
        });
      },
    });
  };
  const sick = farm.careSystem.sickAnimals();
  if (filter.key === 'sick' && sick.length > 0) {
    // Bei den Kranken steht statt des Verkaufs die Medizin
    panel.button(16, height - 44, `💊 Alle behandeln (${sick.length} × ${SICK_CURE_COST}€)`, {
      bg: UI.css.green, size: 12, padX: 10, padY: 6,
      onClick: () => {
        const cured = farm.careSystem.cureAll();
        farm.showToast(cured > 0 ? `💊 ${cured} ${cured === 1 ? 'Tier ist' : 'Tiere sind'} wieder gesund!` : `💸 Die Medizin kostet ${SICK_CURE_COST}€ je Tier.`);
        farm.renderAllTiles();
        farm.updateHUD();
        reopen(cured === sick.length ? 'all' : 'sick');
      },
    });
  } else {
    saleButton(16, 'Jungtiere', sys.listYoung(), 'Jungtiere', () => sys.sellBabies());
    saleButton(226, 'Alte Tiere', sys.listOld(), 'alte Tiere', () => sys.sellOld());
  }

  panel.button(width - 16, height - 44, '❌ Schließen', {
    bg: '#fff0f0', color: UI.css.red, size: 12, padX: 10, padY: 6, origin: [1, 0], onClick: () => panel.close(),
  });
  return panel;
}
