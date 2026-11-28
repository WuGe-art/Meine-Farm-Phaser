/* ══════════════════════════════════════
   Ziele-Leiste — links unter den Zoom-Knöpfen

   Zeigt bis zu drei Ziele mit Fortschritt und Belohnung. Ein erreichtes
   Ziel wird grün und lässt sich antippen, um die Belohnung abzuholen.
   Am Turniertag kommt eine Karte für das Reitturnier dazu.
   Mit dem 🎯-Knopf lässt sich die Leiste ein- und ausklappen.
   ══════════════════════════════════════ */

class GoalChips {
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
    const signature = JSON.stringify([this.hidden, tournament, goals.map(g => [g.id, g.current, g.target, g.done])]);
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
    if (tournament) {
      this.chip(x, y, { title: '🏆 Heute ist Reitturnier!', sub: 'Antippen und ein Pferd anmelden', fill: 0xffe0b2, stroke: 0xff6b35, onClick: () => openTournamentPanel(this.farm) });
      y += 46;
    }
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
  }

  chip(x, y, { title, sub, fill, stroke, ratio, pulse, onClick }) {
    const w = this.width, h = 42;
    const bg = this.add(this.ui.add.rectangle(x + w / 2, y + h / 2, w, h, fill, 0.92).setStrokeStyle(2, stroke));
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
