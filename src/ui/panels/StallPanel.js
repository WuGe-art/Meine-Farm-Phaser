/* ══════════════════════════════════════
   Stall-Fenster — Tiere eines Stalls

   Seitliches Fenster rechts (nicht modal: die Farm bleibt bedienbar).
   Je Tier: Name, Alter, Hunger, Glück, Trächtigkeit und die Knöpfe
   streicheln, umbenennen, füttern, verkaufen, Reitstunde.
   Haben die Tiere eine Aufgabe (Wachhund, Trüffelsucher …), steht sie oben.
   ══════════════════════════════════════ */

import { formatNumber, hungerColor } from '../../utils/helpers.js';
import { ANIMAL_CONFIG } from '../../config/animals.js';
import { BUILDING_CONFIG } from '../../config/buildings.js';
import { COAT_RARITY, getCoat } from '../../config/content.js';
import { ANIMAL_JOBS, BOND_PER_PET, BOND_TRUSTING } from '../../config/life.js';
import { G } from '../../utils/SaveManager.js';
import { petHearts } from '../../render/effects.js';
import { animalTextureKey } from '../../render/animalArt.js';
import { UI, UIPanel, uiAskText, uiConfirm } from '../kit.js';
import { openDecorPanel, openFarmhousePanel, openProcessingPanel, openProjectPanel, openResearchPanel, openRidingChoicePanel, openRidingPlacePanel, openServicePanel } from './InfoPanels.js';
import { openBedPanel } from './FarmworkPanels.js';

export const STAGE_LABELS = { baby: 'Baby', young: 'Jungtier', adult: 'erwachsen', senior: 'Senior', old: 'alt' };

// Öffnet das passende Fenster für ein Gebäude
export function openBuildingPanel(farm, row, col) {
  const cell = farm.grid[row][col];
  if (!cell.building) return;
  const config = BUILDING_CONFIG[cell.building.key];
  if (!config) return;
  if (cell.building.key === 'farmhouse' || cell.type === 'farmhouse') openFarmhousePanel(farm);
  else if (config.isRiding) openRidingPlacePanel(farm, row, col);
  else if (config.isResearch) openResearchPanel(farm, row, col);
  else if (config.isService) openServicePanel(farm, row, col);
  else if (config.isProject) openProjectPanel(farm, row, col);
  else if (config.isProcessing) openProcessingPanel(farm, row, col);
  else if (config.isDecor) openDecorPanel(farm, row, col);
  else if (config.isBed) openBedPanel(farm, row, col);
  else openStallPanel(farm, row, col);
}

export function closeStallPanel(farm) {
  const ui = farm.ui();
  return ui ? ui.closePanel('stall') : false;
}

export function openStallPanel(farm, row, col) {
  const ui = farm.ui();
  if (!ui) return;
  const cell = farm.grid[row][col];
  const building = cell.building;
  const config = BUILDING_CONFIG[building.key];
  const sys = farm.animalSystem;
  const animals = G.animals.filter(a => a.buildingId === building.id);
  const reopen = () => openStallPanel(farm, row, col);

  // Höhe an die Zahl der Tiere anpassen; bei vielen Tieren enger setzen
  // Aufgabe der Tierart (bei Hund, Katze, Esel, Schwein, Kaninchen)
  const job = ANIMAL_JOBS[config.types[0]] || null;
  const pw = 280, headerH = job ? 84 : 55, footerH = 50, fullRowH = 75;
  const top = 65;                        // unter der Kopfzeile
  const maxH = ui.H - top - 65;          // über der Aktionsleiste
  const neededH = headerH + animals.length * fullRowH + footerH;
  const rowH = neededH > maxH && animals.length > 0
    ? Math.max(42, Math.floor((maxH - headerH - footerH) / animals.length))
    : fullRowH;
  const ph = Math.min(maxH, neededH);
  const compact = rowH < 65;
  const listBottom = ph - footerH - 5;

  const panel = new UIPanel(ui, {
    name: 'stall', modal: false, width: pw, height: ph,
    x: ui.W - pw - 10, y: top, strokeWidth: 2, closeX: true,
  });
  panel.text(pw / 2, 12, `${config.emoji} ${config.name}`, { size: 16, bold: true, origin: [0.5, 0] });
  panel.text(pw / 2, 33, `${animals.length}/${config.cap} Tiere`, { size: 12, color: UI.css.muted, origin: [0.5, 0] });
  if (job) {
    panel.text(pw / 2, 50, `Aufgabe: ${job.title}. ${job.text}`, {
      size: 10, color: '#1b7a4b', origin: [0.5, 0], wrap: pw - 24, align: 'center',
    });
  }

  // Streicheln: einmal am Tag je Tier
  const petMessage = (animal, result) => {
    if (result === 'trusting') return `💖 ${animal.name} ist jetzt zutraulich!`;
    if (result === 'petted') return `❤️ ${animal.name} freut sich!`;
    return `${animal.name} wurde heute schon gestreichelt.`;
  };

  const ridingPlaces = farm.ridingSystem.getFreePlaces();
  const barX = 60, barW = 120, barH = compact ? 8 : 10;
  let y = headerH;

  for (let index = 0; index < animals.length; index++) {
    const animal = animals[index];
    // Kein Platz mehr: Rest nur zählen
    if (y + 30 > listBottom) {
      panel.text(pw / 2, y, `... +${animals.length - index} weitere Tiere`, {
        size: 10, italic: true, color: UI.css.muted, origin: [0.5, 0],
      });
      break;
    }
    const cfg = ANIMAL_CONFIG[animal.type];
    const stage = sys.getAgeStage(animal);

    if (index > 0) panel.hline(y);
    y += 2;

    // Zeile 1: Name, Geschlecht, umbenennen
    panel.image(6, y - 5, animalTextureKey(animal.type, animal.gender, animal.coat), 26);
    const nameText = panel.text(34, y, animal.name, { size: 13, bold: true });
    panel.text(34 + nameText.width + 5, y, animal.gender === 'f' ? '♀' : '♂', {
      size: 13, bold: true, color: animal.gender === 'f' ? '#E91E63' : '#1565C0',
    });
    if (sys.moveTargets(animal).length > 0) {
      panel.button(pw - 93, y - 2, '↔️', {
        bg: '#e3f2fd', size: 13, padX: 3, padY: 1,
        onClick: () => farm.startAnimalMove(animal),
      });
    }
    panel.button(pw - 64, y - 2, '🤚', {
      bg: sys.canPet(animal) ? '#fce4ec' : '#f5f5f5', size: 13, padX: 3, padY: 1,
      onClick: () => {
        const result = sys.pet(animal);
        farm.showToast(petMessage(animal, result));
        if (result) petHearts(farm, [animal.id]);
        reopen();
      },
    });
    panel.button(pw - 35, y, '✏️', {
      bg: null, size: 12, padX: 2, padY: 0,
      onClick: () => {
        uiAskText(ui, {
          title: `✏️ Neuer Name für ${animal.name}:`, value: animal.name,
          onDone: (name) => {
            animal.name = name;
            farm.renderAllTiles();
            reopen();
          },
        });
      },
    });

    // Altersstufe
    const daysLeft = sys.getDaysToNextStage(animal);
    const coat = getCoat(animal.type, animal.coat);
    const details = animal.sick ? ['🤒 krank'] : [{
      baby: `🍼 Baby (${daysLeft}T)`,
      young: `🐥 Jung (${daysLeft}T)`,
      adult: '✅ Erwachsen',
      senior: '👴 Senior',
      old: '⚠️ Alt',
    }[stage]];
    details.push(`${coat.name} ${COAT_RARITY[coat.rarity].stars}`.trim());
    if (animal.type === 'pferd') details.push(`🏇 ${Math.floor(animal.skill || 0)}`);
    details.push(sys.isTrusting(animal) ? '❤️ zutraulich' : `🤍 ${Math.floor((animal.bond || 0) / BOND_PER_PET)}/${BOND_TRUSTING / BOND_PER_PET}`);
    panel.text(34, y + 16, details.join(' · '), { size: 10, color: coat.rarity >= 2 ? '#b8860b' : UI.css.muted, bold: coat.rarity >= 2 });

    y += compact ? 24 : 30;

    // Zeile 2: Hunger + Knöpfe
    panel.text(10, y, 'Hunger:', { size: 10, color: UI.css.soft });
    panel.bar(barX, y, barW, barH, animal.hunger / 100, hungerColor(animal.hunger));
    panel.text(barX + barW + 5, y - 1, `${Math.round(animal.hunger)}%`, {
      size: 10, bold: true, color: animal.hunger < 30 ? UI.css.red : UI.css.text,
    });
    if (animal.hunger < 20) panel.text(barX + barW + 35, y - 1, '⚠️', { size: 10 });

    // Reitstunde: grün = geht jeden Tag, blass = heute schon unterwegs
    if (farm.ridingSystem.isRidingHorse(animal) && (ridingPlaces.length > 0 || animal.ridingPlan)) {
      panel.button(pw - 85, y - 2, '🏇', {
        bg: animal.ridingPlan ? '#c8f7c5' : animal._ridingToday ? '#f5f5f5' : '#FFF3E0', size: 14, padX: 3, padY: 1,
        onClick: () => openRidingChoicePanel(farm, animal, reopen),
      });
    }

    // Krank: Medizin geben
    if (animal.sick) {
      panel.button(pw - 85, y - 2, '💊', {
        bg: '#ffebee', size: 14, padX: 3, padY: 1,
        onClick: () => { farm.careSystem.cure(animal); farm.renderAllTiles(); farm.updateHUD(); reopen(); },
      });
    }

    panel.button(pw - 60, y - 2, '🌿', {
      bg: animal.hunger < 95 ? '#e8f5e9' : '#f5f5f5', size: 14, padX: 3, padY: 1,
      onClick: () => { sys.feedAnimal(animal.id); reopen(); },
    });

    panel.button(pw - 35, y - 2, '💰', {
      bg: '#fff0f0', size: 14, padX: 3, padY: 1,
      onClick: () => {
        const price = sys.getSellPrice(animal);
        uiConfirm(ui, {
          title: `${cfg.emoji} ${animal.name} verkaufen?`,
          text: `${STAGE_LABELS[stage][0].toUpperCase()}${STAGE_LABELS[stage].slice(1)}, du bekommst ${formatNumber(price)}€.`
            + (coat.rarity >= 2 ? `\nAchtung: ${animal.name} hat eine besondere Farbe (${coat.name} ${COAT_RARITY[coat.rarity].stars}).` : ''),
          yes: '💰 Ja, verkaufen', danger: true,
          onYes: () => {
            farm.withUndo(`${animal.name} verkauft`, () => {
              sys.sellAnimal(animal);
              farm.showToast(`💰 ${animal.name} für ${formatNumber(price)}€ verkauft!`);
              farm.renderAllTiles();
              farm.updateHUD();
            });
            reopen();
          },
        });
      },
    });

    y += compact ? 10 : 14;

    // Zeile 3: Glück (nur wenn Platz ist)
    if (!compact) {
      panel.text(10, y, 'Glück:', { size: 10, color: UI.css.soft });
      panel.bar(barX, y, barW, barH, animal.happy / 100, UI.color.purple);
      panel.text(barX + barW + 5, y - 1, `${Math.round(animal.happy)}%`, { size: 10, bold: true });
      y += 16;
    }

    // Zeile 4: Trächtigkeit
    if (animal.pregnant) {
      const days = Math.max(1, sys.getBreedDays(animal.type) - animal.pregDays);
      panel.text(10, y, `💕 Trächtig — Baby in ${days} Tagen!`, { size: 10, bold: true, color: '#E91E63' });
      y += compact ? 10 : 14;
    }

    y += compact ? 2 : 4;
  }

  // Fußzeile: deckt Überstand ab und trägt die Knöpfe
  panel.rect(2, ph - footerH, pw - 4, footerH - 2, 0xf8f8f8, 1);
  panel.hline(ph - footerH, 8, 0xdddddd);
  const footerY = ph - footerH + 8;

  if (animals.length > 0) {
    panel.button(8, footerY, '🌿 Füttern', {
      size: 11, padX: 6,
      onClick: () => {
        const fed = sys.feedList(animals).fed;
        farm.showToast(fed > 0 ? `🌿 ${fed} Tiere im Stall gefüttert!` : '⚠️ Alle satt oder kein Futter!');
        farm.renderAllTiles();
        farm.updateHUD();
        reopen();
      },
    });
    panel.button(84, footerY, '🤚 Streicheln', {
      bg: '#E91E63', size: 11, padX: 6,
      onClick: () => {
        const result = sys.petList(animals);
        if (result.petted === 0) farm.showToast('Alle wurden heute schon gestreichelt.');
        else farm.showToast(`❤️ ${result.petted} ${result.petted === 1 ? 'Tier freut' : 'Tiere freuen'} sich!`);
        for (const name of result.trusting) farm.showToast(`💖 ${name} ist jetzt zutraulich!`);
        petHearts(farm, animals.map(a => a.id));
        reopen();
      },
    });
  }

  panel.button(animals.length > 0 ? 178 : 10, footerY, '🔄 Verschieben', {
    bg: UI.css.blue, size: 11, padX: 6,
    onClick: () => { panel.close(); farm.buildingSystem.startDrag(row, col); },
  });

  // Abreißen (nur wenn leer)
  if (animals.length === 0) {
    panel.button(pw - 10, footerY, '🗑️', {
      bg: UI.css.red, size: 14, padX: 6, padY: 4, origin: [1, 0],
      onClick: () => {
        panel.close();
        farm.withUndo(`${config.name} abgerissen`, () => {
          const refund = farm.buildingSystem.demolish(row, col);
          // Erstattung ist kein Verdienst: Geld zurück, aber keine XP
          if (refund) farm.progressionSystem.earn(refund, { xpShare: 0 });
          farm.updateHUD();
        });
      },
    });
  }

  return panel;
}
