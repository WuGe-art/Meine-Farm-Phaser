/* ══════════════════════════════════════
   Extras — Rechenaufgabe, Statistik, Foto der Farm
   ══════════════════════════════════════ */

import { formatNumber } from '../../utils/helpers.js';
import { defaultRecords } from '../../config/learn.js';
import { G } from '../../utils/SaveManager.js';
import { spawnConfetti } from '../../render/effects.js';
import { GAME_FONT, UI, UIPanel } from '../kit.js';

/* ─── Rechenaufgabe ───
   Richtig gelöst: heute 10 % mehr beim Verkauf von Hand.
   after() läuft, wenn das Fenster zugeht (z. B. Verkaufs-Fenster wieder öffnen). */
export function openMathPanel(farm, after) {
  const ui = farm.ui();
  if (!ui) return null;
  const learn = farm.learnSystem;
  if (!learn.canAsk()) {
    farm.showToast(learn.bonusActive() ? '🧮 Der Rechen-Bonus gilt heute schon.' : '🧮 Morgen gibt es neue Aufgaben.');
    return null;
  }
  const question = learn.makeQuestion();
  const width = 440, height = 250;
  const panel = new UIPanel(ui, { name: 'math', width, height, title: '🧮 Rechen-Bonus', stroke: UI.color.blue, depth: UI.depth.modal + 10 });
  panel.text(width / 2, 50, 'Richtig gerechnet? Dann bringt der Verkauf heute 10 % mehr.', { size: 12, color: UI.css.soft, origin: [0.5, 0.5] });
  panel.text(width / 2, 100, `${question.text} = ?`, { size: 36, bold: true, origin: [0.5, 0.5] });

  question.choices.forEach((choice, i) => {
    panel.button(width / 2 - 150 + i * 100, 165, String(choice), {
      bg: UI.css.blue, size: 20, padX: 8, padY: 10, fixedWidth: 84, align: 'center', origin: [0.5, 0.5],
      onClick: () => {
        const correct = learn.answer(question, choice);
        panel.close();
        if (correct) {
          farm.showToast('🎉 Richtig! Heute bekommst du beim Verkauf 10 % mehr.');
          spawnConfetti(farm);
        } else {
          const left = learn.triesLeft();
          farm.showToast(`Fast! ${question.text} = ${question.answer}. ${left > 0 ? `Noch ${left} ${left === 1 ? 'Versuch' : 'Versuche'} heute.` : 'Morgen gibt es neue Aufgaben.'}`);
        }
        if (after) after();
      },
    });
  });
  panel.text(width / 2, 218, `Du hast heute noch ${learn.triesLeft()} ${learn.triesLeft() === 1 ? 'Versuch' : 'Versuche'}.`, {
    size: 11, color: UI.css.muted, origin: [0.5, 0.5],
  });
  return panel;
}

/* ─── Statistik: Geldverlauf und Rekorde ─── */
export function openStatsPanel(farm) {
  const ui = farm.ui();
  if (!ui) return null;
  const width = 620, height = Math.min(ui.H - 20, 470);
  const panel = new UIPanel(ui, { name: 'stats', width, height, title: '📈 Statistik', closeX: true });

  // Geldverlauf als Fläche mit Linie
  const history = G.history || [];
  const chart = { x: 70, y: 56, w: width - 100, h: 150 };
  panel.rect(chart.x, chart.y, chart.w, chart.h, 0xf4f8f5, 1);
  if (history.length < 2) {
    panel.text(chart.x + chart.w / 2, chart.y + chart.h / 2, 'Der Geldverlauf beginnt mit den nächsten Tagen.', {
      size: 13, italic: true, color: UI.css.muted, origin: [0.5, 0.5],
    });
  } else {
    const values = history.map(h => h.money);
    const max = Math.max(...values), min = Math.min(0, ...values);
    const span = Math.max(1, max - min);
    const px = i => panel.left + chart.x + (i / (history.length - 1)) * chart.w;
    const py = v => panel.top + chart.y + chart.h - ((v - min) / span) * (chart.h - 12);
    const g = panel.add(ui.add.graphics());
    g.fillStyle(UI.color.green, 0.18);
    g.beginPath();
    g.moveTo(px(0), panel.top + chart.y + chart.h);
    history.forEach((h, i) => g.lineTo(px(i), py(h.money)));
    g.lineTo(px(history.length - 1), panel.top + chart.y + chart.h);
    g.closePath();
    g.fillPath();
    g.lineStyle(2.5, UI.color.green, 1);
    g.beginPath();
    history.forEach((h, i) => (i === 0 ? g.moveTo(px(i), py(h.money)) : g.lineTo(px(i), py(h.money))));
    g.strokePath();

    panel.text(chart.x - 6, chart.y, `${formatNumber(max)}€`, { size: 10, color: UI.css.muted, origin: [1, 0] });
    panel.text(chart.x - 6, chart.y + chart.h, `${formatNumber(min)}€`, { size: 10, color: UI.css.muted, origin: [1, 1] });
    panel.text(chart.x, chart.y + chart.h + 4, `Tag ${history[0].day}`, { size: 10, color: UI.css.muted });
    panel.text(chart.x + chart.w, chart.y + chart.h + 4, `Tag ${history[history.length - 1].day}`, { size: 10, color: UI.css.muted, origin: [1, 0] });
    panel.text(chart.x + chart.w / 2, chart.y + chart.h + 4, `Dein Geld in den letzten ${history.length} Tagen`, { size: 11, bold: true, color: UI.css.soft, origin: [0.5, 0] });
  }

  // Rekorde und Zähler in zwei Spalten
  const records = G.records || defaultRecords();
  const ribbons = Object.values(G.trophies).reduce((sum, t) => sum + t[0] + t[1] + t[2], 0);
  const rows = [
    ['💰 Bester Tag', records.bestIncome > 0 ? `+${formatNumber(records.bestIncome)}€ (Tag ${records.bestIncomeDay})` : 'noch keiner'],
    ['🏦 Meistes Geld', `${formatNumber(Math.max(records.maxMoney, G.money))}€`],
    ['🐾 Meiste Tiere', `${Math.max(records.maxAnimals, G.animals.length)}`],
    ['💶 Insgesamt verdient', `${formatNumber(G.stats.earned)}€`],
    ['🍼 Babys gezüchtet', `${G.stats.babies}`],
    ['📋 Aufträge erfüllt', `${G.completedOrders}`],
    ['🎀 Turnier-Schleifen', `${ribbons}`],
    ['🤚 Gestreichelt', `${G.stats.petted || 0}-mal`],
    ['🎪 Ereignisse erlebt', `${G.stats.events || 0}`],
    ['🍄 Trüffel gefunden', `${G.stats.truffles || 0}`],
    ['🧮 Aufgaben gelöst', `${G.stats.mathSolved || 0}`],
    ['🌻 Auf dem Gnadenhof', `${G.stats.retired || 0}`],
  ];
  const top = chart.y + chart.h + 34;
  const perColumn = Math.ceil(rows.length / 2);
  const rowH = Math.min(26, Math.floor((height - top - 14) / perColumn));
  const colW = (width - 60) / 2;
  rows.forEach(([label, value], i) => {
    const x = 30 + Math.floor(i / perColumn) * colW;
    const y = top + (i % perColumn) * rowH;
    panel.text(x, y, label, { size: 12, color: UI.css.soft });
    panel.text(x + colW - 24, y, value, { size: 12, bold: true, origin: [1, 0] });
  });
  return panel;
}

/* ─── Foto der Farm ───
   Zeigt kurz die ganze Farm ohne Bedienung, macht ein Bild davon, schreibt
   Name und Tag darunter und speichert es als Datei. */
export function takeFarmPhoto(farm) {
  const ui = farm.ui();
  if (!ui) return;
  ui.closeAllPanels();
  const cam = farm.cameras.main;
  const before = { zoom: cam.zoom, x: cam.scrollX, y: cam.scrollY };
  const world = farm.gridRenderer.worldSize();
  cam.setZoom(Math.min(cam.width / world.width, cam.height / world.height));
  farm.updateCameraBounds();
  cam.centerOn(world.centerX, world.centerY);
  ui.scene.setVisible(false);

  farm.game.renderer.snapshot((image) => {
    ui.scene.setVisible(true);
    cam.setZoom(before.zoom);
    farm.updateCameraBounds();
    cam.setScroll(before.x, before.y);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const band = Math.round(canvas.height * 0.07);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, canvas.height - band, canvas.width, band);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(band * 0.55)}px ${GAME_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${G._farmName || 'Meine Farm'}  ·  Tag ${G.day}`, canvas.width / 2, canvas.height - band / 2);

      const safe = (G._farmName || 'Farm').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_') || 'Farm';
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `MeineFarm_${safe}_Tag${G.day}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      farm.showToast('📷 Foto gespeichert! Es liegt im Download-Ordner.');
    } catch (e) {
      console.error('Photo failed:', e);
      farm.showToast('⚠️ Das Foto konnte nicht gespeichert werden.');
    }
  });
}
