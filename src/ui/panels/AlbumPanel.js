/* ══════════════════════════════════════
   Sammelalbum — Fellfarben, Abzeichen, Gnadenhof
   Regeln: src/systems/AlbumSystem.js
   ══════════════════════════════════════ */

import { formatNumber } from '../../utils/helpers.js';
import { ANIMAL_CONFIG, PRODUCT_CONFIG } from '../../config/animals.js';
import { ANIMAL_COATS, COAT_RARITY } from '../../config/content.js';
import { ANIMAL_JOBS } from '../../config/life.js';
import { ANIMAL_FACTS, ENGLISH_WORDS } from '../../config/learn.js';
import { G } from '../../utils/SaveManager.js';
import { animalTextureKey } from '../../render/animalArt.js';
import { UI, UIPanel, uiOnClick } from '../kit.js';

export const ALBUM_TABS = [
  { key: 'coats',   label: '🎨 Farben' },
  { key: 'facts',   label: '📚 Steckbriefe' },
  { key: 'badges',  label: '🏅 Abzeichen' },
  { key: 'retired', label: '🌻 Gnadenhof' },
];

export function openAlbumPanel(farm, tab = 'coats', species = 'huhn') {
  const ui = farm.ui();
  if (!ui) return null;
  const album = farm.albumSystem;
  const width = 660, height = Math.min(ui.H - 20, 520);
  const panel = new UIPanel(ui, { name: 'album', width, height, title: '📖 Sammelalbum', closeX: true, stroke: UI.color.purple });

  let tabX = 16;
  for (const t of ALBUM_TABS) {
    const active = t.key === tab;
    const btn = panel.button(tabX, 40, t.label, {
      bg: active ? UI.css.purple : '#eeeeee', color: active ? UI.css.white : UI.css.text,
      size: 12, padX: 10, padY: 5, onClick: () => openAlbumPanel(farm, t.key),
    });
    tabX += btn.width + 6;
  }

  if (tab === 'facts') albumFacts(farm, panel, width, height, species);
  else if (tab === 'badges') albumBadges(panel, album, width, height);
  else if (tab === 'retired') albumRetired(panel, width, height);
  else albumCoats(panel, album, width, height);
  return panel;
}

// Farben: je Tierart eine Reihe. Nicht entdeckte Farben sind nur ein Schatten.
export function albumCoats(panel, album, width, height) {
  const totals = album.totals();
  panel.text(width - 16, 44, `${totals.have} von ${totals.total} Farben · ${totals.species} von ${totals.speciesTotal} Tierarten`, {
    size: 12, bold: true, color: UI.css.purple, origin: [1, 0],
  });
  panel.bar(16, 72, width - 32, 8, totals.have / totals.total, UI.color.purple);

  const info = panel.text(width / 2, height - 22, 'Tippe eine Farbe an. Seltene Farben entstehen nur, wenn du züchtest.', {
    size: 12, color: UI.css.soft, origin: [0.5, 0.5],
  });

  const types = Object.keys(ANIMAL_COATS);
  const perColumn = Math.ceil(types.length / 2);
  const top = 90;
  const rowH = Math.min(52, Math.floor((height - top - 40) / perColumn));
  const icon = Math.min(34, rowH - 14);
  const colW = (width - 32) / 2;

  types.forEach((type, i) => {
    const x = 16 + Math.floor(i / perColumn) * colW;
    const y = top + (i % perColumn) * rowH;
    const cfg = ANIMAL_CONFIG[type];
    const coats = album.coatsOf(type);
    const found = coats.filter(c => c.found).length;
    panel.text(x, y + 2, cfg.name, { size: 12, bold: true });
    panel.text(x, y + 18, `${found}/${coats.length}`, { size: 11, bold: found === coats.length, color: found === coats.length ? UI.css.green : UI.css.muted });

    coats.forEach((coat, j) => {
      const cx = x + 88 + j * (icon + 6);
      const img = panel.image(cx, y, animalTextureKey(type, 'f', coat.key), icon);
      if (!coat.found) img.setTint(0x000000).setAlpha(0.2);
      const stars = COAT_RARITY[coat.rarity].stars;
      panel.text(cx + icon / 2, y + icon - 2, coat.found ? stars : '?', {
        size: 9, bold: true, color: coat.found ? '#b8860b' : UI.css.muted, origin: [0.5, 0],
      });
      uiOnClick(img, () => {
        const rarity = COAT_RARITY[coat.rarity];
        if (coat.found) {
          info.setText(`${cfg.emoji} ${cfg.name} · ${coat.name} ${rarity.stars} (${rarity.name})`.replace('  ', ' ')).setColor(UI.css.text);
        } else {
          info.setText(coat.rarity === 1
            ? `Noch nicht entdeckt: eine gewöhnliche Farbe. Kaufe ein paar ${cfg.plural}.`
            : `Noch nicht entdeckt: eine Farbe der Stufe „${rarity.name}". Die gibt es nur durch Zucht.`).setColor(UI.css.purple);
        }
      });
    });
  });
}

// Steckbriefe: links die Tierarten, rechts drei Sätze zur gewählten Art
export function albumFacts(farm, panel, width, height, species) {
  const types = Object.keys(ANIMAL_FACTS);
  const type = types.includes(species) ? species : types[0];
  const cfg = ANIMAL_CONFIG[type];

  // Auswahl: alle Tierarten als kleine Bilder
  const top = 78, icon = 40, perRow = 7;
  types.forEach((t, i) => {
    const x = 20 + (i % perRow) * (icon + 8), y = top + Math.floor(i / perRow) * (icon + 8);
    if (t === type) panel.rect(x - 3, y - 3, icon + 6, icon + 6, 0xe1bee7, 1);
    const img = panel.image(x, y, animalTextureKey(t, 'f'), icon);
    uiOnClick(img, () => openAlbumPanel(farm, 'facts', t));
  });

  // Karte der gewählten Art
  const cardX = 20 + perRow * (icon + 8) + 10, cardW = width - cardX - 20;
  panel.rect(cardX, top - 6, cardW, height - top - 8, 0xf7f2fa, 1);
  panel.image(cardX + 12, top + 2, animalTextureKey(type, 'f'), 76);
  panel.text(cardX + 100, top + 8, cfg.name, { size: 22, bold: true });
  const english = ENGLISH_WORDS[type];
  if (english) panel.text(cardX + 100, top + 38, `Englisch: ${english}`, { size: 13, color: UI.css.purple, bold: true });
  const job = ANIMAL_JOBS[type];
  const use = job ? `Auf der Farm: ${job.title}`
    : cfg.produces ? `Auf der Farm: gibt ${PRODUCT_CONFIG[cfg.produces].emoji} ${PRODUCT_CONFIG[cfg.produces].name}`
      : type === 'pferd' ? 'Auf der Farm: Reitstunden und Turniere' : 'Auf der Farm: lockt Besucher an';
  panel.text(cardX + 100, top + 58, use, { size: 12, color: UI.css.soft });

  let y = top + 96;
  for (const fact of ANIMAL_FACTS[type]) {
    panel.text(cardX + 14, y, '•', { size: 16, bold: true, color: UI.css.purple });
    const line = panel.text(cardX + 30, y, fact, { size: 14, wrap: cardW - 46, lineSpacing: 2 });
    y += line.height + 12;
  }
}

// Abzeichen: zwei Spalten, geschaffte sind grün
export function albumBadges(panel, album, width, height) {
  const badges = album.badges();
  const done = badges.filter(b => b.done).length;
  panel.text(width - 16, 44, `${done} von ${badges.length} Abzeichen`, { size: 12, bold: true, color: UI.css.purple, origin: [1, 0] });

  const perColumn = Math.ceil(badges.length / 2);
  const top = 76;
  const rowH = Math.min(46, Math.floor((height - top - 12) / perColumn));
  const colW = (width - 32) / 2;
  badges.forEach((b, i) => {
    const x = 16 + Math.floor(i / perColumn) * colW;
    const y = top + (i % perColumn) * rowH;
    panel.rect(x, y, colW - 8, rowH - 5, b.done ? 0xc8f7c5 : 0xf3f3f3, 1);
    panel.text(x + 8, y + (rowH - 5) / 2, b.emoji, { size: 20, origin: [0, 0.5] }).setAlpha(b.done ? 1 : 0.35);
    panel.text(x + 42, y + 3, b.name, { size: 12, bold: true, color: b.done ? '#1b7a4b' : UI.css.text });
    panel.text(x + 42, y + 19, b.done ? '✅ Geschafft!' : `${b.hint} (${formatNumber(b.current)}/${formatNumber(b.target)})`, {
      size: 10, color: b.done ? '#1b7a4b' : UI.css.soft,
    });
  });
}

// Gnadenhof: die zuletzt eingezogenen Tiere
export function albumRetired(panel, width, height) {
  const all = [...(G.retired || [])].reverse();
  const total = Math.max(G.stats.retired || 0, all.length);
  panel.text(width - 16, 44, `${total} ${total === 1 ? 'Tier lebt' : 'Tiere leben'} hier`, { size: 12, bold: true, color: UI.css.purple, origin: [1, 0] });
  panel.text(16, 76, 'Alte Tiere ziehen auf den Gnadenhof. Dort werden sie versorgt und haben ihre Ruhe.', {
    size: 12, color: UI.css.soft, wrap: width - 32,
  });

  if (all.length === 0) {
    panel.text(width / 2, height / 2 + 20, 'Noch ist niemand eingezogen.', { size: 14, italic: true, color: UI.css.muted, origin: [0.5, 0.5] });
    return;
  }
  const columns = 3, top = 106, rowH = 40;
  const rows = Math.max(1, Math.floor((height - top - 30) / rowH));
  const colW = (width - 32) / columns;
  const shown = all.slice(0, rows * columns);
  shown.forEach((r, i) => {
    const x = 16 + (i % columns) * colW;
    const y = top + Math.floor(i / columns) * rowH;
    panel.image(x, y, animalTextureKey(r.type, 'f', r.coat), 34);
    panel.text(x + 40, y + 3, r.name.length > 18 ? r.name.slice(0, 17) + '…' : r.name, { size: 12, bold: true });
    panel.text(x + 40, y + 19, `${ANIMAL_CONFIG[r.type].name} · seit Tag ${r.day}`, { size: 10, color: UI.css.muted });
  });
  if (total > shown.length) {
    panel.text(width / 2, height - 16, `… und ${total - shown.length} weitere`, { size: 11, color: UI.css.muted, origin: [0.5, 0.5] });
  }
}
