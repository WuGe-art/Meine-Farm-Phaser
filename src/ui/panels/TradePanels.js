/* ══════════════════════════════════════
   Handels-Fenster — Produkte verkaufen, Futter kaufen,
   Speicherplatz wählen
   ══════════════════════════════════════ */

import { FOOD_CONFIG, PRODUCT_CONFIG } from '../../config/animals.js';
import { G, SaveManager } from '../../utils/SaveManager.js';
import { withEnglish } from '../../systems/LearnSystem.js';
import { UI, UIPanel } from '../kit.js';
import { openMathPanel } from './ExtrasPanels.js';
import { openShelfPanel } from './FarmworkPanels.js';

/* ─── Produkte verkaufen ─── */

export function openSellPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const reopen = () => { farm.updateHUD(); openSellPanel(farm); };
  const products = Object.entries(G.products).filter(([key, amount]) => amount > 0 && PRODUCT_CONFIG[key]);

  // Am Markttag bringt der Verkauf von Hand mehr
  const market = farm.eventSystem.priceMult() > 1;
  // Rechenaufgabe: richtig gelöst bringt heute 10 % mehr
  const learn = farm.learnSystem;
  const mathLine = learn.mathOn() && (learn.bonusActive() || learn.canAsk());
  const width = 400;
  const height = 110 + (market ? 24 : 0) + (mathLine ? 34 : 0) + Math.max(1, products.length) * 35 + (products.length ? 50 : 0);
  const panel = new UIPanel(ui, { name: 'sell', width, height, title: '📦 Produkte verkaufen' });

  let y = 50;
  if (market) {
    panel.text(width / 2, y + 4, '🎪 Markttag: Heute bekommst du 50 % mehr!', { size: 13, bold: true, color: UI.css.purple, origin: [0.5, 0.5] });
    y += 24;
  }
  if (mathLine) {
    if (learn.bonusActive()) {
      panel.text(width / 2, y + 8, '🧮 Rechen-Bonus: Heute bekommst du 10 % mehr!', { size: 13, bold: true, color: UI.css.blue, origin: [0.5, 0.5] });
    } else {
      panel.button(width / 2, y + 8, '🧮 Rechenaufgabe lösen: heute 10 % mehr', {
        bg: UI.css.blue, size: 12, padX: 12, padY: 5, origin: [0.5, 0.5],
        onClick: () => openMathPanel(farm, reopen),
      });
    }
    y += 34;
  }
  let totalAll = 0;
  for (const [key, amount] of products) {
    const pc = PRODUCT_CONFIG[key];
    const price = farm.animalSystem.productPrice(key);
    const total = price * amount;
    totalAll += total;

    panel.text(15, y, `${pc.emoji} ${withEnglish(pc.name, key)}: ${amount}x`, { size: 14 });
    const sellAll = panel.button(width - 15, y, `Alle (${total}€)`, {
      size: 11, padX: 6, padY: 3, origin: [1, 0],
      onClick: () => {
        farm.withUndo(`${amount}x ${pc.name} verkauft`, () => {
          farm.animalSystem.sellProduct(key);
          farm.showToast(`💰 ${amount}x ${pc.emoji} für ${total}€ verkauft!`);
        });
        reopen();
      },
    });
    // „1x" steht links neben „Alle", egal wie breit dessen Betrag ist
    panel.button(width - 15 - sellAll.width - 6, y, `1x (${price}€)`, {
      bg: UI.css.blue, size: 11, padX: 6, padY: 3, origin: [1, 0],
      onClick: () => {
        farm.animalSystem.sellProduct(key, 1);
        farm.showToast(`💰 1x ${pc.emoji} für ${price}€ verkauft!`);
        reopen();
      },
    });
    y += 35;
  }

  if (products.length === 0) {
    panel.text(width / 2, y + 12, '📦 Keine Produkte zum Verkaufen.', { size: 14, italic: true, color: UI.css.muted, origin: [0.5, 0.5] });
  } else {
    panel.button(width / 2, y + 20, `💰 ALLES verkaufen (${totalAll}€)`, {
      bg: UI.css.orange, size: 14, padX: 16, padY: 8, origin: [0.5, 0.5],
      onClick: () => {
        panel.close();
        farm.withUndo('alle Produkte verkauft', () => {
          farm.animalSystem.sellAllProducts();
          farm.updateHUD();
        });
      },
    });
  }

  // Hat die Farm einen Laden: einstellen, was er verkauft
  if (G.hofladen.level > 0 || G.shop.level > 0) {
    panel.button(16, height - 22, '🧺 Regal im Laden', {
      bg: '#e8f5e9', color: '#1b7a4b', size: 11, padX: 8, padY: 4, origin: [0, 0.5], onClick: () => openShelfPanel(farm),
    });
  }
  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Futter kaufen ─── */

export function openFoodShopPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const reopen = () => { farm.updateHUD(); openFoodShopPanel(farm); };
  const entries = Object.entries(FOOD_CONFIG);

  const width = 350, height = 130 + entries.length * 40;
  const panel = new UIPanel(ui, { name: 'food', width, height, title: '🛒 Futter kaufen' });

  let y = 52;
  for (const [type, fc] of entries) {
    const cost = fc.buyPrice * fc.buyAmount;
    panel.text(20, y, `${fc.emoji} ${fc.name}: ${Math.floor(G.food[type] || 0)} Stück`, { size: 14 });
    panel.button(width - 20, y, `${fc.buyAmount}x für ${cost}€`, {
      size: 13, padX: 10, padY: 4, origin: [1, 0], enabled: G.money >= cost,
      onClick: () => { farm.economySystem.buyFood(type); reopen(); },
    });
    y += 40;
  }

  panel.button(width / 2, y + 14, '🛒 Alles nachkaufen', {
    bg: UI.css.orange, size: 14, padX: 16, padY: 8, origin: [0.5, 0.5],
    onClick: () => { farm.economySystem.buyAllFood(); reopen(); },
  });

  panel.button(width / 2, height - 20, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Wo speichern? (nur wenn die Farm noch keinen Platz hat) ─── */

export function openSavePickerPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const slots = SaveManager.getFarmSlots();
  const width = 420, height = 90 + slots.length * 42 + 30;
  const panel = new UIPanel(ui, { name: 'save', width, height, title: '💾 Wo speichern?' });

  slots.forEach((slot, i) => {
    const label = slot.exists ? `Platz ${i + 1}: „${slot.latest.farmName}" überschreiben` : `Platz ${i + 1}: Leer`;
    panel.button(width / 2, 64 + i * 42, label, {
      bg: slot.exists ? UI.css.orange : UI.css.green, size: 14, padX: 20, padY: 8, origin: [0.5, 0.5],
      onClick: () => {
        panel.close();
        farm.saveToSlot(slot.slotId);
      },
    });
  });

  panel.button(width / 2, height - 22, '❌ Abbrechen', {
    bg: null, color: UI.css.red, size: 13, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}
