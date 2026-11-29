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
    const gap = Math.min(150, (width - 40) / buttons.length);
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
  if (serviceKey === 'cafe') {
    // Mit der gewählten Speise bringt das Café ein Vielfaches (wenn die Zutaten da sind)
    const menu = CAFE_MENU[G.cafeMenu] || CAFE_MENU.drinks;
    const own = level === (G.cafe.level || 0);
    return own && menu.mult > 1 ? `${menu.emoji} ${menu.name}: etwa +${Math.round(cfg.income * menu.mult)}€ pro Tag` : `+${cfg.income}€ pro Tag`;
  }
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
  // Café: Speisekarte · Läden: Was kommt ins Regal?
  if (current && bCfg.service === 'cafe') buttons.push({ label: '📋 Speisekarte', bg: UI.css.green, onClick: () => openCafeMenuPanel(farm) });
  if (current && bCfg.service !== 'cafe') buttons.push({ label: '🧺 Regal', bg: UI.css.green, onClick: () => openShelfPanel(farm) });
  buttons.push(moveButton(farm, row, col));

  return openInfoPanel(farm, {
    name: 'info', width: 440, title: `${bCfg.emoji} ${current ? current.name : bCfg.name}`,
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
    name: 'info', width: 400, title: `${config.emoji} ${config.name}`, stroke: UI.color.orange,
    lines, buttons: [
      { label: '🏆 Turnier', bg: UI.css.orange, onClick: () => openTournamentPanel(farm) },
      moveButton(farm, row, col),
    ],
  });
}

/* ─── Käserei, Bäckerei, Spinnerei ─── */

function openProcessingPanel(farm, row, col) {
  const building = farm.grid[row][col].building;
  const config = BUILDING_CONFIG[building.key];
  const sys = farm.processingSystem;
  const recipe = PROCESSING_CONFIG[building.key];

  const lines = [{ text: sys.describeRecipe(building.key), size: 13, bold: true, color: UI.css.text }];
  if (building.constructing) {
    lines.push({ text: `🏗️ Im Bau: noch ${building.buildDaysLeft} Tage`, color: UI.css.orange });
  } else if (building.paused) {
    lines.push({ text: '⏸️ Pausiert: die Zutaten bleiben im Lager', color: UI.css.orange });
  } else {
    const today = Math.min(recipe.perDay, sys.possibleBatches(recipe));
    lines.push({ text: today > 0 ? `Morgen früh entstehen ${today} ${PRODUCT_CONFIG[recipe.product].emoji}` : 'Im Lager fehlen Zutaten', color: today > 0 ? UI.css.green : UI.css.muted });
  }
  lines.push({ text: `1 ${PRODUCT_CONFIG[recipe.product].name} bringt ${PRODUCT_CONFIG[recipe.product].sellPrice}€`, size: 12, color: UI.css.muted });

  const buttons = [];
  if (!building.constructing) {
    buttons.push({
      label: building.paused ? '▶️ Weiter' : '⏸️ Pause', bg: UI.css.orange,
      onClick: () => { sys.togglePause(building); farm.renderAllTiles(); openProcessingPanel(farm, row, col); },
    });
  }
  buttons.push(moveButton(farm, row, col));
  return openInfoPanel(farm, { name: 'info', width: 400, title: `${config.emoji} ${config.name}`, lines, buttons });
}

/* ─── Dekoration ─── */

function openDecorPanel(farm, row, col) {
  const ui = farm.ui();
  const building = farm.grid[row][col].building;
  const config = BUILDING_CONFIG[building.key];
  const beauty = farm.jobSystem.beauty();
  const percent = Math.min(BEAUTY_MAX, beauty);
  return openInfoPanel(farm, {
    name: 'info', width: 420, title: `${config.emoji} ${config.name}`, stroke: UI.color.purple,
    lines: [
      { text: `Schönheit: +${config.beauty}`, size: 14, bold: true, color: UI.css.purple },
      { text: `Dein Hof hat ${beauty} ${beauty === 1 ? 'Punkt' : 'Punkte'}: Besucher zahlen ${percent} % mehr.`, color: UI.css.text },
      { text: beauty >= BEAUTY_MAX ? 'Schöner geht es nicht: Mehr als 50 % gibt es nicht.' : 'Das gilt für Café, Streichelzoo, Ferienhof, Pinguine und Kaninchen.', size: 11, color: UI.css.muted },
    ],
    buttons: [
      moveButton(farm, row, col),
      {
        label: '🗑️ Abreißen', bg: UI.css.red,
        onClick: () => uiConfirm(ui, {
          title: `${config.name} abreißen?`,
          text: `Du bekommst die Hälfte zurück: ${formatNumber(Math.round(config.price * 0.5))}€.`,
          yes: '🗑️ Ja, abreißen', danger: true,
          onYes: () => farm.withUndo(`${config.name} abgerissen`, () => {
            const refund = farm.buildingSystem.demolish(row, col);
            if (refund) farm.progressionSystem.earn(refund, { xpShare: 0 });
            farm.updateHUD();
          }),
        }),
      },
    ],
  });
}

/* ─── Bauprojekte ─── */

function openProjectPanel(farm, row, col) {
  const key = BUILDING_CONFIG[farm.grid[row][col].building.key].project;
  const cfg = PROJECT_CONFIG[key];
  const sys = farm.projectSystem;
  const state = sys.state(key);
  const current = sys.current(key);
  const next = cfg.levels[state.level + 1];

  let nextLine;
  if (state.building) nextLine = { text: `🏗️ Ausbau läuft: noch ${state.buildDaysLeft} Tage`, color: UI.css.orange };
  else if (next) nextLine = { text: `Nächste Stufe: ${next.name} (${formatNumber(next.cost)}€)` };
  else nextLine = { text: '✨ Höchste Stufe erreicht' };

  const buttons = [];
  if (next && !state.building) {
    buttons.push({ label: '⬆️ Ausbauen', bg: UI.css.orange, onClick: () => farm.scene.launch('ShopScene', { tab: 'projects' }) });
  }
  buttons.push(moveButton(farm, row, col));
  return openInfoPanel(farm, {
    name: 'info', width: 420, title: `${cfg.emoji} ${current ? current.name : cfg.name}`,
    lines: [
      { text: `Stufe ${state.level} von ${cfg.levels.length - 1}`, size: 12, color: UI.css.muted },
      { text: current ? cfg.describe(current) : 'Noch nicht gebaut', size: 13, bold: true, color: UI.css.green },
      nextLine,
    ],
    buttons,
  });
}

/* ─── Auswahl: auf welchen Reitplatz? ─── */

// Je Platz zwei Möglichkeiten: nur heute, oder ab jetzt jeden Tag.
function openRidingChoicePanel(farm, animal, onDone) {
  const ui = farm.ui();
  if (!ui) return null;
  const riding = farm.ridingSystem;
  const places = riding.getFreePlaces();
  const done = () => { farm.updateHUD(); if (onDone) onDone(); };

  const rows = places.length + (animal.ridingPlan ? 1 : 0);
  const width = 440, height = 96 + Math.max(1, rows) * 44 + 30;
  const panel = new UIPanel(ui, { name: 'ridingChoice', width, height, title: `🏇 Reitstunde für ${animal.name}`, stroke: UI.color.orange, dim: 0.4 });
  panel.text(width / 2, 46, `Können ${Math.floor(animal.skill || 0)} von ${HORSE_SKILL_MAX} · Reitstunden bringen Geld und Training`, {
    size: 11, color: UI.css.muted, origin: [0.5, 0.5],
  });

  let y = 66;
  if (places.length === 0 && !animal.ridingPlan) {
    panel.text(width / 2, y + 14, 'Heute ist kein Platz mehr frei.', { size: 13, italic: true, color: UI.css.muted, origin: [0.5, 0.5] });
  }
  for (const place of places) {
    const planned = animal.ridingPlan === place.building.id;
    panel.text(16, y + 2, `${place.config.emoji} ${place.config.name}`, { size: 13, bold: true });
    panel.text(16, y + 19, `+${place.config.incomePerHorse}€, Können +${place.config.training} · ${place.freeSlots} frei`, { size: 10, color: UI.css.soft });
    panel.button(width - 150, y + 4, 'Heute', {
      bg: UI.css.orange, size: 12, padX: 10, padY: 5, origin: [1, 0], enabled: !animal._ridingToday,
      onClick: () => { panel.close(); riding.send(animal, place.building); done(); },
    });
    panel.button(width - 16, y + 4, planned ? '✔ Jeden Tag' : 'Jeden Tag', {
      bg: UI.css.green, size: 12, padX: 10, padY: 5, origin: [1, 0],
      onClick: () => {
        panel.close();
        riding.setPlan(animal, place.building);
        farm.showToast(`🔁 ${animal.name} geht jetzt jeden Tag auf den ${place.config.name}`);
        done();
      },
    });
    y += 44;
  }
  if (animal.ridingPlan) {
    panel.button(width / 2, y + 16, '⏹️ Nicht mehr jeden Tag', {
      bg: '#eeeeee', color: UI.css.text, size: 12, padX: 12, padY: 6, origin: [0.5, 0.5],
      onClick: () => { panel.close(); riding.setPlan(animal, null); farm.showToast(`${animal.name} hat wieder frei`); done(); },
    });
  }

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
      uiAskText(ui, {
        title: '✏️ Wie soll deine Farm heißen?', value: G._farmName || 'Meine Farm',
        onDone: (name) => {
          G._farmName = name;
          farm.updateHUD();
          reopen();
        },
      });
    },
  });
  panel.button(width / 2 + 80, height - 36, '❌ Schließen', {
    bg: '#fff0f0', color: UI.css.red, padX: 10, padY: 6, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}
