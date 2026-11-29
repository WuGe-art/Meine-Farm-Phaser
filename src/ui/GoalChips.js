/* ══════════════════════════════════════
   Ziele-Leiste — links unter den Zoom-Knöpfen

   Zeigt bis zu drei Ziele mit Fortschritt und Belohnung. Ein erreichtes
   Ziel wird grün und lässt sich antippen, um die Belohnung abzuholen.
   Am Turniertag kommt eine Karte für das Reitturnier dazu.
   Mit dem 🎯-Knopf lässt sich die Leiste ein- und ausklappen.
   ══════════════════════════════════════ */

import { formatNumber } from '../utils/helpers.js';
import { PRODUCT_CONFIG } from '../config/animals.js';
import { spawnConfetti } from '../render/effects.js';
import { uiOnClick } from './kit.js';
import { openTournamentPanel } from './panels/TournamentPanel.js';
import { openAnimalListPanel } from './panels/AnimalListPanel.js';
import { openInboxPanel } from './panels/FarmworkPanels.js';

export class GoalChips {
  constructor(ui, farm) {
    this.ui = ui;
    this.farm = farm;
    this.items = [];
    this.signature = null;
    this.left = 12;
    this.top = 112;
    this.width = 310;
    try { this.hidden = localStorage.getItem('meineFarm_goals') === 'hidden'; } catch (e) { this.hidden = false; }
  }

  setHidden(hidden) {
    this.hidden = hidden;
    try { localStorage.setItem('meineFarm_goals', hidden ? 'hidden' : 'shown'); } catch (e) { /* ignore */ }
    this.signature = null;
    this.refresh();
  }

  // Nur neu aufbauen, wenn sich etwas Sichtbares geändert hat
  refresh() {
    const goals = this.farm.goalSystem.getActive();
    const tournament = this.farm.tournamentSystem.isTournamentDay() &&
      this.farm.tournamentSystem.getHorses().some(h => !this.farm.tournamentSystem.hasCompetedToday(h));
    const care = this.farm.careSystem;
    const notices = {
      hay: care.canBringInHay(), shelter: care.canShelter(), sick: care.sickAnimals().length,
      mail: this.farm.mailSystem.inbox().length, ripe: this.farm.bedSystem.beds().filter(b => this.farm.bedSystem.isRipe(b)).length,
    };
    const signature = JSON.stringify([this.hidden, tournament, notices, goals.map(g => [g.id, g.current, g.target, g.done])]);
    if (signature === this.signature) return;
    this.signature = signature;
    this.clear();

    const ready = goals.filter(g => g.done).length;
    const toggle = this.add(this.ui.add.text(this.left, this.top, this.hidden ? (ready ? `🎯 Ziele  🎁${ready}` : '🎯 Ziele') : '🎯', {
      font: 'bold 14px Arial', color: '#333', backgroundColor: ready && this.hidden ? '#c8f7c5' : '#ffffffcc', padding: { x: 8, y: 5 },
    }));
    uiOnClick(toggle, () => this.setHidden(!this.hidden));
    if (this.hidden) return;

    let y = this.top;
    const x = this.left + 44;
    for (const goal of goals) {
      if (goal.done) {
        this.chip(x, y, {
          title: goal.text, sub: `🎁 Geschafft! Antippen: +${formatNumber(goal.reward)}€`, fill: 0xc8f7c5, stroke: 0x24a56a, pulse: true,
          onClick: () => { this.farm.goalSystem.claim(goal.id); spawnConfetti(this.farm); },
        });
      } else {
        this.chip(x, y, {
          title: goal.text, sub: `${formatNumber(goal.current)} / ${formatNumber(goal.target)}      🎁 ${formatNumber(goal.reward)}€`,
          fill: 0xffffff, stroke: 0xbbbbbb, ratio: goal.current / goal.target,
        });
      }
      y += 46;
    }

    // Hinweise des Tages (unter den Zielen, damit die Ziele an ihrer Stelle bleiben)
    const farm = this.farm;
    const refresh = () => { farm.renderAllTiles(); farm.updateHUD(); };
    const notice = (title, sub, fill, stroke, onClick) => { this.chip(x, y, { title, sub, fill, stroke, onClick }); y += 46; };
    if (tournament) notice('🏆 Heute ist Reitturnier!', 'Antippen und ein Pferd anmelden', 0xffe0b2, 0xff6b35, () => openTournamentPanel(farm));
    if (notices.mail > 0) notice(`📮 Du hast Post! (${notices.mail})`, 'Antippen und Geschenke annehmen', 0xe1bee7, 0x9b59b6, () => openInboxPanel(farm));
    if (notices.shelter) notice('⛈️ Morgen kommt ein Sturm', 'Antippen: Tiere in den Stall bringen', 0xcfd8dc, 0x607d8b, () => { care.shelter(); refresh(); });
    if (notices.hay) notice('🌧️ Morgen regnet es', 'Antippen: Heu einfahren, sonst wird es nass', 0xbbdefb, 0x4c97ff, () => { care.bringInHay(); refresh(); });
    if (notices.sick > 0) notice(`🤒 ${notices.sick} ${notices.sick === 1 ? 'Tier ist' : 'Tiere sind'} krank`, 'Antippen und Medizin geben', 0xffcdd2, 0xe74c3c, () => openAnimalListPanel(farm, 'sick'));
    if (notices.ripe > 0) notice(`🥕 ${notices.ripe} ${notices.ripe === 1 ? 'Beet ist' : 'Beete sind'} reif`, 'Antippen und alles ernten', 0xffe0b2, 0xfb8c00, () => {
      const got = farm.bedSystem.harvestAll();
      farm.showToast(`🧺 Geerntet: ${Object.entries(got).map(([k, n]) => `${n} ${PRODUCT_CONFIG[k].emoji}`).join('  ')}`);
      refresh();
    });
  }

  chip(x, y, { title, sub, fill, stroke, ratio, pulse, onClick }) {
    const w = this.width, h = 42;
    const bg = this.add(this.ui.add.rectangle(x + w / 2, y + h / 2, w, h, fill, 0.95).setStrokeStyle(2, stroke).setRounded(10));
    if (onClick) uiOnClick(bg, onClick); else bg.setInteractive();
    if (pulse) this.ui.tweens.add({ targets: bg, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });

    const short = title.length > 44 ? title.slice(0, 43) + '…' : title;
    this.add(this.ui.add.text(x + 8, y + 4, short, { font: 'bold 12px Arial', color: '#333' }));
    this.add(this.ui.add.text(x + 8, y + 23, sub, { font: '11px Arial', color: '#555' }));
    if (ratio !== undefined) {
      const bw = 90, bx = x + w - bw - 10, by = y + 29;
      this.add(this.ui.add.rectangle(bx, by, bw, 7, 0xdddddd).setOrigin(0, 0.5));
      this.add(this.ui.add.rectangle(bx, by, Math.max(0, Math.min(1, ratio)) * bw, 7, 0x24a56a).setOrigin(0, 0.5));
    }
  }

  add(obj) {
    obj.setDepth(5);
    this.items.push(obj);
    return obj;
  }

  clear() {
    for (const it of this.items) {
      this.ui.tweens.killTweensOf(it);
      it.destroy();
    }
    this.items = [];
  }
}
