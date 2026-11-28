/* ══════════════════════════════════════
   Info-Fenster — Forschungs-Gebäude, Läden, Reitplatz, Farmhaus,
   Reitplatz-Auswahl

   Alle folgen demselben Aufbau: Titel, ein paar Zeilen, Knöpfe unten.
   ══════════════════════════════════════ */

// Gemeinsamer Aufbau.
//   lines:   [{ text, size, bold, color }] — von oben nach unten
//   buttons: [{ label, bg, onClick }] — nebeneinander über „Schließen"
function openInfoPanel(farm, { name, title, stroke, width = 340, lines, buttons = [] }) {
  const ui = farm.ui();
  if (!ui) return null;
  const lineH = 26;
  const height = 58 + lines.length * lineH + (buttons.length ? 44 : 0) + 40;
  const panel = new UIPanel(ui, { name, width, height, title, stroke, dim: 0.4 });

  let y = 56;
  for (const line of lines) {
    panel.text(width / 2, y, line.text, {
      size: line.size || 13, bold: !!line.bold, color: line.color || UI.css.soft,
      origin: [0.5, 0.5], wrap: width - 30, align: 'center',
    });
    y += lineH;
  }

  if (buttons.length) {
    const gap = 150;
    const startX = width / 2 - (buttons.length - 1) * gap / 2;
    buttons.forEach((b, i) => {
      panel.button(startX + i * gap, y + 10, b.label, {
        bg: b.bg || UI.css.blue, padX: 10, padY: 6, origin: [0.5, 0.5],
        onClick: () => { panel.close(); b.onClick(); },
      });
    });
  }

  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

const moveButton = (farm, row, col) => ({
  label: '🔄 Verschieben', bg: UI.css.blue, onClick: () => farm.buildingSystem.startDrag(row, col),
});

/* ─── Forschungs-Gebäude ─── */

function openResearchPanel(farm, row, col) {
  const key = farm.grid[row][col].building.key;
  const rCfg = RESEARCH_CONFIG[researchIdForBuilding(key)];
  if (!rCfg) return null;
  const bCfg = BUILDING_CONFIG[key];
  return openInfoPanel(farm, {
    name: 'info', title: `${bCfg.emoji} ${bCfg.name}`, stroke: UI.color.purple,
    lines: [
      { text: `✅ Bonus: ${rCfg.desc}`, size: 14, color: UI.css.green },
      { text: `💰 Einkommen: +${RESEARCH_BUILDING_INCOME[key] || 0}€/Tag`, size: 14, bold: true, color: UI.css.orange },
      { text: `(${RESEARCH_BUILDING_INCOME_DESC[key] || ''})`, size: 12, color: UI.css.muted },
    ],
    buttons: [moveButton(farm, row, col)],
  });
}

/* ─── Läden: Hofladen, Café, Bauernladen ─── */

// Was ein Laden auf einer Stufe leistet, in einem Satz
function describeService(serviceKey, level) {
  const svc = SERVICE_CONFIG[serviceKey];
  const cfg = svc.levels[level];
  if (!cfg) return 'Noch nicht gebaut';
  if (serviceKey === 'cafe') return `+${cfg.income}€ pro Tag`;
  const cap = serviceKey === 'hofladen' && hasResearch('marketing')
    ? Math.round(cfg.capacity * RESEARCH_EFFECTS.hofladenCapMult)
    : cfg.capacity;
  return `bis zu ${cap} Produkte/Tag zum ${String(cfg.priceMult).replace('.', ',')}-fachen Preis`;
}

function openServicePanel(farm, row, col) {
  const bCfg = BUILDING_CONFIG[farm.grid[row][col].building.key];
  const svc = SERVICE_CONFIG[bCfg.service];
  const state = G[svc.stateKey];
  const current = svc.levels[state.level];
  const next = svc.levels[state.level + 1];

  let nextLine;
  if (state.building) nextLine = { text: `🏗️ Ausbau läuft: noch ${state.buildDaysLeft} Tage`, color: UI.css.orange };
  else if (next) nextLine = { text: `Nächste Stufe: ${next.name} (${next.cost}€)` };
  else nextLine = { text: '✨ Höchste Stufe erreicht' };

  const buttons = [];
  if (next && !state.building) {
    buttons.push({ label: '⬆️ Ausbauen', bg: UI.css.orange, onClick: () => farm.scene.launch('ShopScene', { tab: 'upgrades' }) });
  }
  buttons.push(moveButton(farm, row, col));

  return openInfoPanel(farm, {
    name: 'info', width: 380, title: `${bCfg.emoji} ${current ? current.name : bCfg.name}`,
    lines: [
      { text: `Stufe ${state.level} von ${svc.levels.length - 1}`, size: 12, color: UI.css.muted },
      { text: describeService(bCfg.service, state.level), size: 14, bold: true, color: UI.css.green },
      nextLine,
    ],
    buttons,
  });
}

/* ─── Reitplatz / Springplatz ─── */

function openRidingPlacePanel(farm, row, col) {
  const building = farm.grid[row][col].building;
  const config = BUILDING_CONFIG[building.key];
  const riders = farm.ridingSystem.getRiders(building.id);

  const lines = [{ text: `💰 ${config.incomePerHorse}€ pro Pferd/Tag`, size: 14, color: UI.css.orange }];
  if (building.constructing) {
    lines.push({ text: `🏗️ Im Bau: noch ${building.buildDaysLeft} Tage`, color: UI.css.orange });
  } else if (riders.length > 0) {
    lines.push({ text: 'Heute auf dem Platz:', size: 12, bold: true, color: UI.css.text });
    for (const r of riders) lines.push({ text: `🐴 ${r.name} → +${config.incomePerHorse}€`, size: 12 });
    lines.push({ text: `Gesamt: +${riders.length * config.incomePerHorse}€`, bold: true, color: UI.css.green });
  } else {
    lines.push({ text: 'Kein Pferd heute hier.', size: 12, color: UI.css.muted });
    lines.push({ text: 'Schicke Pferde vom Pferdestall! (🏇)', size: 11, color: UI.css.grey });
  }

  return openInfoPanel(farm, {
    name: 'info', title: `${config.emoji} ${config.name}`, stroke: UI.color.orange,
    lines, buttons: [moveButton(farm, row, col)],
  });
}

/* ─── Auswahl: auf welchen Reitplatz? ─── */

function openRidingChoicePanel(farm, animal, onDone) {
  const places = farm.ridingSystem.getFreePlaces();
  const send = (place) => {
    farm.ridingSystem.send(animal, place.building);
    if (onDone) onDone();
  };
  if (places.length === 0) return null;
  if (places.length === 1) { send(places[0]); return null; }

  const ui = farm.ui();
  const width = 320, height = 70 + places.length * 42 + 30;
  const panel = new UIPanel(ui, { name: 'ridingChoice', width, height, title: `🏇 Wohin mit ${animal.name}?`, stroke: UI.color.orange, dim: 0.4 });
  places.forEach((place, i) => {
    panel.button(width / 2, 62 + i * 42, `${place.config.emoji} ${place.config.name} (+${place.config.incomePerHorse}€/Tag, ${place.freeSlots} frei)`, {
      bg: UI.css.orange, padX: 12, padY: 6, origin: [0.5, 0.5],
      onClick: () => { panel.close(); send(place); },
    });
  });
  panel.button(width / 2, height - 20, '❌ Abbrechen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Farmhaus ─── */

function openFarmhousePanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const level = G.farmhouse?.level || 1;
  const cfg = FARMHOUSE_LEVELS[level];
  const next = FARMHOUSE_LEVELS[level + 1];
  const reopen = () => openFarmhousePanel(farm);

  const width = 400, height = 300;
  const panel = new UIPanel(ui, { name: 'info', width, height, title: `${cfg?.emoji || '🏠'} ${cfg?.name || 'Farmhaus'}` });
  const center = (y, text, opts) => panel.text(width / 2, y, text, { origin: [0.5, 0.5], ...opts });

  center(50, `🌾 ${G._farmName || 'Meine Farm'}`, { size: 14, color: UI.css.soft });
  center(76, `Stufe ${level} von ${FARMHOUSE_LEVELS.length - 1} — ${cfg?.xpBonus ? `XP +${Math.round(cfg.xpBonus * 100)}%` : 'keine Boni'}`, { color: '#555555' });

  if (G.farmhouse.building) {
    center(120, `🏗️ Ausbau läuft... (${G.farmhouse.buildDaysLeft} Tage)`, { size: 14, bold: true, color: UI.css.orange });
    const target = FARMHOUSE_LEVELS[G.farmhouse.targetLevel];
    if (target) center(150, `Wird zu: ${target.emoji} ${target.name}`, { color: '#555555' });
  } else if (next) {
    center(116, `Nächstes Upgrade: ${next.emoji} ${next.name}`, { size: 14, bold: true });
    center(142, `💰 ${next.cost}€  |  🏗️ ${next.buildDays} Tage  |  XP +${Math.round(next.xpBonus * 100)}%`, { color: UI.css.soft });
    panel.button(width / 2, 184, `⬆️ Ausbauen (${next.cost}€)`, {
      size: 15, padX: 20, padY: 10, origin: [0.5, 0.5], enabled: G.money >= next.cost,
      onClick: () => { if (farm.economySystem.startFarmhouseUpgrade()) panel.close(); },
    });
  } else {
    center(130, '✨ Maximale Ausbaustufe erreicht!', { size: 14, bold: true, color: UI.css.green });
  }

  panel.button(width / 2 - 80, height - 36, '✏️ Umbenennen', {
    bg: UI.css.blue, padX: 10, padY: 6, origin: [0.5, 0.5],
    onClick: () => {
      const newName = askText('Neuer Farm-Name:', G._farmName || 'Meine Farm');
      if (newName !== null && newName.trim()) {
        G._farmName = newName.trim().slice(0, 40);
        farm.updateHUD();
        reopen();
      }
    },
  });
  panel.button(width / 2 + 80, height - 36, '❌ Schließen', {
    bg: '#fff0f0', color: UI.css.red, padX: 10, padY: 6, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}
