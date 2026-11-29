/* ══════════════════════════════════════
   Reitturnier — Pferd wählen, Liga wählen, Ergebnis ansehen
   Regeln: src/systems/TournamentSystem.js
   ══════════════════════════════════════ */

import { formatNumber } from '../../utils/helpers.js';
import { HORSE_SKILL_MAX, TOURNAMENT_LEAGUES } from '../../config/content.js';
import { G } from '../../utils/SaveManager.js';
import { spawnConfetti } from '../../render/effects.js';
import { animalTextureKey } from '../../render/animalArt.js';
import { UI, UIPanel } from '../kit.js';

export const PLACE_MEDALS = ['🥇', '🥈', '🥉'];

// Einschätzung für Kinder: wie stehen die Chancen in dieser Liga?
export function tournamentChance(skill, league) {
  const [lo, hi] = league.rivals;
  if (skill >= hi) return { text: 'sehr gute Chancen', color: UI.css.green };
  if (skill >= (lo + hi) / 2) return { text: 'gute Chancen', color: UI.css.green };
  if (skill >= lo) return { text: 'schwer', color: UI.css.orange };
  return { text: 'noch zu schwer', color: UI.css.red };
}

export function trophyLine() {
  return Object.entries(TOURNAMENT_LEAGUES).map(([key, league]) => {
    const [g, s, b] = G.trophies[key];
    return `${league.emoji} ${g}🥇 ${s}🥈 ${b}🥉`;
  }).join('     ');
}

// Übersicht: Pferde mit Können; am Turniertag kann man eines auswählen
export function openTournamentPanel(farm, selectedId) {
  const ui = farm.ui();
  if (!ui) return null;
  const sys = farm.tournamentSystem;
  const horses = sys.getHorses().slice(0, 6);
  const today = sys.isTournamentDay();
  const selected = horses.find(h => h.id === selectedId) || null;

  const width = 520;
  const height = Math.min(ui.H - 20, 150 + Math.max(1, horses.length) * 34 + (selected ? 150 : 40));
  const panel = new UIPanel(ui, { name: 'tournament', width, height, title: '🏆 Reitturnier', stroke: UI.color.orange });

  const days = sys.daysUntilNext();
  panel.text(width / 2, 46, today ? 'Heute ist Turnier! Jedes Pferd darf einmal starten.' : `Das nächste Turnier ist in ${days} ${days === 1 ? 'Tag' : 'Tagen'}.`, {
    size: 13, bold: today, color: today ? UI.css.orange : UI.css.soft, origin: [0.5, 0.5],
  });
  panel.text(width / 2, 68, `Pokalschrank:   ${trophyLine()}`, { size: 12, color: UI.css.soft, origin: [0.5, 0.5] });

  let y = 90;
  if (horses.length === 0) {
    panel.text(width / 2, y + 14, 'Du brauchst ein erwachsenes Pferd.', { size: 13, italic: true, color: UI.css.muted, origin: [0.5, 0.5] });
    y += 34;
  }
  for (const horse of horses) {
    const isSel = selected && selected.id === horse.id;
    if (isSel) panel.rect(12, y - 3, width - 24, 32, 0xfff3e0, 1);
    panel.image(18, y - 2, animalTextureKey(horse.type, horse.gender, horse.coat), 28);
    panel.text(52, y + 4, horse.name, { size: 13, bold: true });
    panel.text(190, y + 5, `Können ${Math.floor(horse.skill || 0)}`, { size: 12, color: UI.css.soft });
    panel.bar(268, y + 7, 90, 9, (horse.skill || 0) / HORSE_SKILL_MAX, UI.color.orange);
    if (horse.ribbons) panel.text(366, y + 5, `🎀 ${horse.ribbons}`, { size: 12 });
    if (today) {
      if (sys.hasCompetedToday(horse)) {
        panel.text(width - 20, y + 5, 'war heute dran', { size: 11, color: UI.css.muted, origin: [1, 0] });
      } else {
        panel.button(width - 20, y + 1, isSel ? 'gewählt' : 'Auswählen', {
          bg: isSel ? UI.css.orange : UI.css.blue, size: 11, padX: 8, padY: 4, origin: [1, 0],
          onClick: () => openTournamentPanel(farm, horse.id),
        });
      }
    }
    y += 34;
  }

  // Liga wählen
  if (selected && today) {
    panel.hline(y + 2, 16, 0xdddddd);
    panel.text(20, y + 10, `Wo soll ${selected.name} starten?`, { size: 13, bold: true });
    y += 34;
    for (const [key, league] of Object.entries(TOURNAMENT_LEAGUES)) {
      const locked = G.level < league.minLevel;
      const chance = tournamentChance(selected.skill || 0, league);
      panel.button(20, y, `${league.emoji} ${league.name}`, {
        bg: UI.css.orange, size: 12, padX: 10, padY: 5, fixedWidth: 200, enabled: !locked && G.money >= league.fee,
        onClick: () => {
          const result = sys.enter(selected, key);
          if (result) openTournamentResult(farm, result);
        },
      });
      panel.text(250, y + 1, locked ? `ab Level ${league.minLevel}` : `Start ${league.fee}€ · Sieg ${formatNumber(league.prizes[0])}€`, { size: 11, color: UI.css.soft });
      if (!locked) panel.text(250, y + 15, chance.text, { size: 11, bold: true, color: chance.color });
      y += 36;
    }
  } else if (!today && horses.length > 0) {
    panel.text(width / 2, y + 10, 'Reitstunden machen deine Pferde besser.', { size: 12, color: UI.css.muted, origin: [0.5, 0.5] });
  }

  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

// Ergebnis: Rangliste mit sechs Pferden
export function openTournamentResult(farm, result) {
  const ui = farm.ui();
  if (!ui) return null;
  const league = TOURNAMENT_LEAGUES[result.league];
  const width = 420, height = 150 + result.ranking.length * 28 + 60;
  const won = result.place <= 3;
  const panel = new UIPanel(ui, { name: 'tournament', width, height, title: `${league.emoji} ${league.name}`, stroke: UI.color.orange, closeOnOverlay: false });

  const headline = result.place === 1 ? '🥇 Sieg!' : won ? `${PLACE_MEDALS[result.place - 1]} Platz ${result.place}!` : `Platz ${result.place}`;
  panel.text(width / 2, 54, headline, { size: 22, bold: true, color: won ? UI.css.orange : UI.css.soft, origin: [0.5, 0.5] });
  panel.text(width / 2, 82, won ? `Preisgeld: +${formatNumber(result.prize)}€ und eine Schleife 🎀` : 'Diesmal kein Preis. Mit mehr Training klappt es!', {
    size: 13, color: won ? UI.css.green : UI.css.soft, origin: [0.5, 0.5],
  });

  let y = 108;
  result.ranking.forEach((entry, i) => {
    if (entry.you) panel.rect(20, y - 3, width - 40, 26, 0xfff3e0, 1);
    panel.text(34, y, PLACE_MEDALS[i] || `${i + 1}.`, { size: 13, bold: true });
    panel.text(70, y, entry.you ? `${entry.name} (du)` : entry.name, { size: 13, bold: entry.you });
    panel.text(width - 34, y, `${Math.round(entry.score)} Punkte`, { size: 12, color: UI.css.soft, origin: [1, 0] });
    y += 28;
  });

  if (result.place === 1) { spawnConfetti(farm); }
  panel.button(width / 2, height - 30, 'Weiter  ▶', {
    size: 15, padX: 28, padY: 8, origin: [0.5, 0.5], onClick: () => openTournamentPanel(farm),
  });
  return panel;
}
