/* ══════════════════════════════════════
   Hof-Arbeit — Fenster für Gemüsebeet, Café-Speisekarte, Laden-Regal,
   Helfer und Post
   Regeln: BedSystem, EconomySystem, HelperSystem, MailSystem
   ══════════════════════════════════════ */

import { formatNumber } from '../../utils/helpers.js';
import { ANIMAL_CONFIG, PRODUCT_CONFIG } from '../../config/animals.js';
import { COAT_RARITY, getCoat } from '../../config/content.js';
import { CAFE_EURO_PER_GUEST, CAFE_MENU, CROP_CONFIG, HELPER_CONFIG, MAIL_MONEY } from '../../config/farmwork.js';
import { G } from '../../utils/SaveManager.js';
import { withEnglish } from '../../systems/LearnSystem.js';
import { spawnConfetti } from '../../render/effects.js';
import { animalTextureKey } from '../../render/animalArt.js';
import { UI, UIPanel, UIScrollList, openInfoPanel, uiConfirm } from '../kit.js';
import { openBuildMenu } from './ListMenus.js';

/* ─── Gemüsebeet: säen, gießen, ernten ─── */

export function openBedPanel(farm, row, col) {
  const ui = farm.ui();
  if (!ui) return null;
  const bed = farm.grid[row][col].building;
  const beds = farm.bedSystem;
  const reopen = () => { farm.renderAllTiles(); farm.updateHUD(); openBedPanel(farm, row, col); };
  const seeds = Object.entries(CROP_CONFIG);
  const width = 440;
  const height = bed.crop ? 250 : 130 + seeds.length * 52;
  const panel = new UIPanel(ui, { name: 'info', width, height, title: '🥕 Gemüsebeet', dim: 0.4 });

  if (!bed.crop) {
    panel.text(width / 2, 48, beds.isWinter() ? 'Im Winter ruht das Beet. Im Frühling kannst du wieder säen.' : 'Was möchtest du säen?', {
      size: 13, bold: true, origin: [0.5, 0.5],
    });
    let y = 66;
    for (const [key, crop] of seeds) {
      const blocker = beds.plantBlocker(bed, key);
      panel.rect(20, y, width - 40, 46, blocker ? 0xeeeeee : 0xf1f8f3, 1);
      panel.text(30, y + 5, `${crop.emoji} ${withEnglish(crop.name, key)}`, { size: 14, bold: true, color: blocker ? UI.css.muted : UI.css.text });
      panel.text(30, y + 26, `${crop.days} Tage · Ernte: ${crop.amount} Stück zu je ${PRODUCT_CONFIG[key].sellPrice}€`, { size: 11, color: UI.css.soft });
      const label = G.level < crop.minLevel ? `ab Level ${crop.minLevel}` : `Säen (${crop.seed}€)`;
      panel.button(width - 30, y + 9, label, {
        size: 12, padX: 10, padY: 6, origin: [1, 0], enabled: !blocker,
        onClick: () => { if (beds.plant(bed, key)) reopen(); },
      });
      y += 52;
    }
  } else {
    const crop = CROP_CONFIG[bed.crop];
    const ripe = beds.isRipe(bed);
    const left = beds.daysLeft(bed);
    panel.text(width / 2, 52, `${crop.emoji} ${withEnglish(crop.name, bed.crop)}`, { size: 18, bold: true, origin: [0.5, 0.5] });
    panel.bar(60, 72, width - 120, 12, (bed.grown || 0) / crop.days, UI.color.green);
    const status = ripe ? 'Reif! Jetzt kannst du ernten.'
      : beds.needsWater(bed) ? `Noch ${left} ${left === 1 ? 'Tag' : 'Tage'}. Heute noch nicht gegossen!`
        : `Noch ${left} ${left === 1 ? 'Tag' : 'Tage'}. Für heute ist gegossen.`;
    panel.text(width / 2, 104, status, { size: 13, bold: ripe || beds.needsWater(bed), color: ripe ? UI.css.green : beds.needsWater(bed) ? UI.css.orange : UI.css.soft, origin: [0.5, 0.5] });

    if (ripe) {
      panel.button(width / 2, 142, `🧺 Ernten: ${crop.amount} ${crop.emoji}`, {
        size: 15, padX: 20, padY: 9, origin: [0.5, 0.5],
        onClick: () => {
          const amount = beds.harvest(bed);
          farm.showToast(`🧺 ${amount} ${crop.name} geerntet!`);
          reopen();
        },
      });
    } else if (beds.needsWater(bed)) {
      panel.button(width / 2, 142, '💧 Gießen', {
        bg: UI.css.blue, size: 15, padX: 24, padY: 9, origin: [0.5, 0.5],
        onClick: () => { beds.water(bed); farm.showToast('💧 Gegossen!'); reopen(); },
      });
    }
    // Für alle Beete auf einmal
    const thirsty = beds.beds().filter(b => beds.needsWater(b)).length;
    const ripeCount = beds.beds().filter(b => beds.isRipe(b)).length;
    if (thirsty > 1) {
      panel.button(width / 2 - 8, 182, `💧 Alle ${thirsty} gießen`, {
        bg: '#e3f2fd', color: '#1565C0', size: 12, padX: 10, padY: 5, origin: [1, 0.5],
        onClick: () => { const n = beds.waterAll(); farm.showToast(`💧 ${n} Beete gegossen!`); reopen(); },
      });
    }
    if (ripeCount > 1) {
      panel.button(width / 2 + 8, 182, `🧺 Alle ${ripeCount} ernten`, {
        bg: '#e8f5e9', color: '#1b7a4b', size: 12, padX: 10, padY: 5, origin: [0, 0.5],
        onClick: () => {
          const got = beds.harvestAll();
          farm.showToast(`🧺 Geerntet: ${Object.entries(got).map(([k, n]) => `${n} ${PRODUCT_CONFIG[k].emoji}`).join('  ')}`);
          reopen();
        },
      });
    }
  }

  // Unten: verschieben, abreißen (nur leer), schließen
  const by = height - 26;
  panel.button(20, by, '🔄 Verschieben', {
    bg: UI.css.blue, size: 12, padX: 8, padY: 5, origin: [0, 0.5],
    onClick: () => { panel.close(); farm.buildingSystem.startDrag(row, col); },
  });
  if (!bed.crop) {
    panel.button(150, by, '🗑️ Abreißen', {
      bg: UI.css.red, size: 12, padX: 8, padY: 5, origin: [0, 0.5],
      onClick: () => {
        panel.close();
        farm.withUndo('Gemüsebeet abgerissen', () => {
          const refund = farm.buildingSystem.demolish(row, col);
          if (refund) farm.progressionSystem.earn(refund, { xpShare: 0 });
          farm.updateHUD();
        });
      },
    });
  }
  panel.button(width - 20, by, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [1, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Café: Speisekarte ─── */

export function openCafeMenuPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const econ = farm.economySystem;
  const entries = Object.entries(CAFE_MENU);
  const width = 480, height = 110 + entries.length * 62;
  const panel = new UIPanel(ui, { name: 'info', width, height, title: '☕ Speisekarte', dim: 0.4 });
  panel.text(width / 2, 46, 'Was bietet dein Café an? Fehlen an einem Tag Zutaten, gibt es nur Getränke.', {
    size: 11, color: UI.css.soft, origin: [0.5, 0.5],
  });

  let y = 64;
  for (const [key, menu] of entries) {
    const chosen = (G.cafeMenu || 'drinks') === key;
    const needs = Object.entries(econ.cafeNeeds(key));
    const enough = econ.cafeHasIngredients(key);
    const income = econ.cafeIncomeFor(key);
    panel.rect(20, y, width - 40, 56, chosen ? 0xfff3e0 : 0xf6f6f6, 1);
    panel.text(30, y + 5, `${menu.emoji} ${menu.name}`, { size: 14, bold: true });
    panel.text(30, y + 25, `etwa ${formatNumber(income)}€ am Tag · ${Math.round(income / CAFE_EURO_PER_GUEST)} Gäste`, { size: 11, color: UI.css.green, bold: true });
    panel.text(30, y + 40, needs.length ? `braucht am Tag: ${needs.map(([k, n]) => `${n} ${PRODUCT_CONFIG[k].emoji}`).join('  ')}${enough ? '' : '   (fehlt gerade)'}` : 'braucht keine Zutaten', {
      size: 10, color: enough ? UI.css.soft : UI.css.orange,
    });
    panel.button(width - 30, y + 14, chosen ? '✓ gewählt' : 'Wählen', {
      bg: chosen ? UI.css.orange : UI.css.blue, size: 12, padX: 12, padY: 6, origin: [1, 0],
      onClick: () => { G.cafeMenu = key; openCafeMenuPanel(farm); },
    });
    y += 62;
  }
  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Laden-Regal: Was verkaufen Hofladen und Bauernladen? ─── */

export function openShelfPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const keys = Object.keys(PRODUCT_CONFIG);
  const width = 440, height = Math.min(ui.H - 40, 500);
  const panel = new UIPanel(ui, { name: 'info', width, height, title: '🏪 Regal im Laden', dim: 0.4 });
  panel.text(width / 2, 46, 'Was die Läden nicht verkaufen, bleibt im Lager: für Aufträge, das Café oder die Werkstätten.', {
    size: 11, color: UI.css.soft, origin: [0.5, 0.5], wrap: width - 40, align: 'center',
  });
  panel.list = new UIScrollList(panel, {
    x: 15, y: 70, width: width - 30, height: height - 70 - 46, rowHeight: 34, count: keys.length,
    renderRow: (i, y) => {
      const key = keys[i];
      const pc = PRODUCT_CONFIG[key];
      const sold = !(G.shelf && G.shelf[key] === false);
      panel.text(22, y + 8, `${pc.emoji} ${withEnglish(pc.name, key)}`, { size: 13, bold: true });
      panel.text(220, y + 9, `${G.products[key] || 0} im Lager`, { size: 11, color: UI.css.muted });
      panel.button(width - 56, y + 5, sold ? '🏪 wird verkauft' : '📦 bleibt im Lager', {
        bg: sold ? UI.css.green : '#999999', size: 11, padX: 8, padY: 5, origin: [1, 0],
        onClick: () => {
          if (sold) G.shelf[key] = false; else delete G.shelf[key];
          panel.list.render();
        },
      });
    },
  });
  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Helfer ─── */

export function openHelperPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const sys = farm.helperSystem;
  const entries = Object.entries(HELPER_CONFIG);
  const width = 500, height = 120 + entries.length * 76;
  const panel = new UIPanel(ui, { name: 'info', width, height, title: '👥 Helfer', dim: 0.4 });
  panel.text(width / 2, 46, sys.wages() > 0 ? `Lohn zusammen: ${sys.wages()}€ am Tag. Reicht das Geld nicht, macht ein Helfer an dem Tag frei.` : 'Helfer nehmen dir Arbeit ab und bekommen jeden Morgen ihren Lohn.', {
    size: 11, color: UI.css.soft, origin: [0.5, 0.5],
  });

  let y = 64;
  for (const [key, cfg] of entries) {
    const hired = sys.isHired(key);
    const locked = G.level < cfg.minLevel;
    panel.rect(20, y, width - 40, 70, hired ? 0xe8f5e9 : 0xf6f6f6, 1);
    panel.text(30, y + 6, `${cfg.emoji} ${cfg.name}`, { size: 14, bold: true, color: locked ? UI.css.muted : UI.css.text });
    panel.text(30, y + 27, cfg.text, { size: 11, color: UI.css.soft, wrap: width - 190 });
    panel.text(width - 30, y + 6, `${cfg.wage}€ am Tag`, { size: 12, bold: true, color: UI.css.orange, origin: [1, 0] });
    panel.button(width - 30, y + 30, locked ? `ab Level ${cfg.minLevel}` : hired ? 'Entlassen' : 'Einstellen', {
      bg: hired ? UI.css.red : UI.css.green, size: 12, padX: 12, padY: 6, origin: [1, 0], enabled: !locked,
      onClick: () => {
        if (hired) sys.fire(key); else sys.hire(key);
        farm.updateHUD();
        openHelperPanel(farm);
      },
    });
    y += 76;
  }
  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Post: Geschenk an eine andere Farm auf diesem Gerät ─── */

export const MAIL_TABS = [
  { key: 'money', label: '💰 Geld' },
  { key: 'animal', label: '🐾 Tier' },
  { key: 'product', label: '📦 Ware' },
];

export function openMailSendPanel(farm, toSlot, tab = 'money') {
  const ui = farm.ui();
  if (!ui) return null;
  const mail = farm.mailSystem;
  const recipients = mail.recipients();
  const width = 520, height = Math.min(ui.H - 40, 470);
  const panel = new UIPanel(ui, { name: 'info', width, height, title: '📮 Geschenk schicken', dim: 0.4 });
  const closeButton = () => panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });

  if (!G._activeSlot || recipients.length === 0) {
    panel.text(width / 2, height / 2 - 10, !G._activeSlot ? 'Speichere deine Farm zuerst auf einem Platz (💾).' : 'Auf diesem Gerät gibt es noch keine andere Farm.', {
      size: 14, italic: true, color: UI.css.muted, origin: [0.5, 0.5],
    });
    closeButton();
    return panel;
  }
  const target = recipients.find(r => r.slotId === toSlot) || recipients[0];
  const reopen = (t = tab) => { farm.renderAllTiles(); farm.updateHUD(); openMailSendPanel(farm, target.slotId, t); };

  // An wen?
  panel.text(20, 48, 'An:', { size: 13, bold: true });
  let x = 54;
  for (const r of recipients) {
    const active = r.slotId === target.slotId;
    const chip = panel.button(x, 43, `🌾 ${r.farmName.length > 18 ? r.farmName.slice(0, 17) + '…' : r.farmName}`, {
      bg: active ? UI.css.green : '#eeeeee', color: active ? UI.css.white : UI.css.text, size: 12, padX: 9, padY: 5,
      onClick: () => openMailSendPanel(farm, r.slotId, tab),
    });
    x += chip.width + 6;
  }
  // Was?
  x = 20;
  for (const t of MAIL_TABS) {
    const active = t.key === tab;
    const chip = panel.button(x, 78, t.label, {
      bg: active ? UI.css.purple : '#eeeeee', color: active ? UI.css.white : UI.css.text, size: 12, padX: 9, padY: 5,
      onClick: () => reopen(t.key),
    });
    x += chip.width + 6;
  }

  const sent = (text) => farm.showToast(`📮 ${text} ist unterwegs zu „${target.farmName}"!`);
  const listTop = 116, listH = height - listTop - 46;
  if (tab === 'money') {
    panel.text(width / 2, listTop + 10, `Du hast ${formatNumber(G.money)}€.`, { size: 12, color: UI.css.soft, origin: [0.5, 0.5] });
    MAIL_MONEY.forEach((amount, i) => {
      panel.button(width / 2, listTop + 50 + i * 46, `💰 ${formatNumber(amount)}€ schenken`, {
        size: 14, padX: 16, padY: 8, fixedWidth: 260, align: 'center', origin: [0.5, 0.5], enabled: G.money >= amount,
        onClick: () => { if (mail.sendMoney(target.slotId, amount)) { sent(`${formatNumber(amount)}€`); reopen(); } },
      });
    });
  } else if (tab === 'animal') {
    const animals = [...G.animals].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, 'de'));
    if (animals.length === 0) panel.text(width / 2, listTop + 30, 'Du hast keine Tiere.', { size: 13, italic: true, color: UI.css.muted, origin: [0.5, 0.5] });
    else new UIScrollList(panel, {
      x: 15, y: listTop, width: width - 30, height: listH, rowHeight: 34, count: animals.length,
      renderRow: (i, y) => {
        const a = animals[i];
        const coat = getCoat(a.type, a.coat);
        panel.image(20, y + 2, animalTextureKey(a.type, a.gender, a.coat), 28);
        panel.text(54, y + 8, `${a.name} · ${ANIMAL_CONFIG[a.type].name} ${COAT_RARITY[coat.rarity].stars}`.trim(), { size: 13, bold: true });
        panel.button(width - 56, y + 5, 'Schenken', {
          bg: UI.css.purple, size: 11, padX: 10, padY: 5, origin: [1, 0],
          onClick: () => uiConfirm(ui, {
            title: `${a.name} verschenken?`,
            text: `${a.name} zieht zu „${target.farmName}" und kommt nicht zurück.`,
            yes: '🎁 Ja, schenken',
            onYes: () => { if (mail.sendAnimal(target.slotId, a)) { sent(a.name); reopen(); } },
          }),
        });
      },
    });
  } else {
    const products = Object.entries(G.products).filter(([k, n]) => n > 0 && PRODUCT_CONFIG[k]);
    if (products.length === 0) panel.text(width / 2, listTop + 30, 'Dein Lager ist leer.', { size: 13, italic: true, color: UI.css.muted, origin: [0.5, 0.5] });
    else new UIScrollList(panel, {
      x: 15, y: listTop, width: width - 30, height: listH, rowHeight: 34, count: products.length,
      renderRow: (i, y) => {
        const [key, amount] = products[i];
        const pc = PRODUCT_CONFIG[key];
        const half = Math.max(1, Math.floor(amount / 2));
        panel.text(22, y + 8, `${pc.emoji} ${pc.name}: ${amount}`, { size: 13, bold: true });
        panel.button(width - 56, y + 5, `Die Hälfte (${half})`, {
          bg: UI.css.purple, size: 11, padX: 10, padY: 5, origin: [1, 0],
          onClick: () => { if (mail.sendProduct(target.slotId, key, half)) { sent(`${half}x ${pc.name}`); reopen(); } },
        });
      },
    });
  }
  closeButton();
  return panel;
}

// Briefkasten: Geschenke der anderen Farmen annehmen
export function openInboxPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const mail = farm.mailSystem;
  const gifts = mail.inbox();
  const width = 460, height = Math.min(ui.H - 40, 120 + Math.max(1, gifts.length) * 44);
  const panel = new UIPanel(ui, { name: 'info', width, height, title: '📮 Du hast Post!', dim: 0.4, stroke: UI.color.purple });
  if (gifts.length === 0) {
    panel.text(width / 2, 70, 'Der Briefkasten ist leer.', { size: 13, italic: true, color: UI.css.muted, origin: [0.5, 0.5] });
  } else {
    new UIScrollList(panel, {
      x: 15, y: 48, width: width - 30, height: height - 48 - 46, rowHeight: 44, count: gifts.length,
      renderRow: (i, y) => {
        const gift = gifts[i];
        panel.text(22, y + 4, mail.describe(gift), { size: 14, bold: true });
        panel.text(22, y + 24, `von „${gift.from}"`, { size: 11, color: UI.css.muted });
        panel.button(width - 56, y + 8, '🎁 Annehmen', {
          bg: UI.css.purple, size: 12, padX: 10, padY: 6, origin: [1, 0],
          onClick: () => {
            if (mail.accept(i)) {
              spawnConfetti(farm);
              farm.renderAllTiles();
              farm.updateHUD();
            }
            openInboxPanel(farm);
          },
        });
      },
    });
  }
  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Bergsee: einmal am Tag angeln ─── */

export function openLakePanel(farm, row, col) {
  const cell = farm.grid[row][col];
  const canFish = farm.almSystem.canFish(cell);
  return openInfoPanel(farm, {
    name: 'info', width: 420, title: '🎣 Bergsee', stroke: UI.color.blue,
    lines: [
      { text: canFish ? 'Die Fische beißen! Wirf die Angel aus.' : 'Für heute ist hier Ruhe. Morgen beißen sie wieder.', size: 14, bold: true, color: canFish ? UI.css.green : UI.css.soft },
      { text: `Im Lager: ${G.products.fisch || 0} 🐟 (je ${PRODUCT_CONFIG.fisch.sellPrice}€)`, size: 12, color: UI.css.muted },
    ],
    buttons: [
      ...(canFish ? [{
        label: '🎣 Angeln', bg: UI.css.blue,
        onClick: () => {
          const catchResult = farm.almSystem.fish(row, col);
          if (catchResult) {
            farm.showToast(catchResult.big ? `🎣 Ein dicker Fang: ${catchResult.amount} Fische!` : `🎣 ${catchResult.amount} ${catchResult.amount === 1 ? 'Fisch' : 'Fische'} gefangen!`);
            if (catchResult.big) spawnConfetti(farm);
          }
          farm.renderAllTiles();
          farm.updateHUD();
        },
      }] : []),
      { label: '🏗️ Hier bauen', bg: UI.css.green, onClick: () => openBuildMenu(farm, row, col) },
    ],
  });
}
