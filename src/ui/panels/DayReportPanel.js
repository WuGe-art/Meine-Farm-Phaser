/* ══════════════════════════════════════
   Tagesbericht — eine Karte am Morgen statt vieler Meldungen

   Zeigt, was über Nacht passiert ist: Einnahmen je Quelle, neue Ware,
   Geburten, Abschiede, fertige Gebäude. Wer den Bericht nicht mag,
   schaltet ihn ab (Menü → Extras schaltet ihn wieder an).
   ══════════════════════════════════════ */

import { formatNumber } from '../../utils/helpers.js';
import { FOOD_CONFIG, PRODUCT_CONFIG } from '../../config/animals.js';
import { DAYS_PER_SEASON, SEASON_CONFIG, WEATHER_TYPES } from '../../config/constants.js';
import { LEVELS } from '../../config/levels.js';
import { COAT_RARITY, getCoat } from '../../config/content.js';
import { EVENT_INFO } from '../../config/life.js';
import { HELPER_CONFIG } from '../../config/farmwork.js';
import { UI, UIPanel } from '../kit.js';

export const DayReportSetting = {
  isOn() {
    try { return localStorage.getItem('meineFarm_report') !== 'off'; } catch (e) { return true; }
  },
  set(on) {
    try { localStorage.setItem('meineFarm_report', on ? 'on' : 'off'); } catch (e) { /* ignore */ }
  },
};

export const REPORT_INCOME_LABELS = {
  hofladen: '🏪 Hofladen', shop: '🛍️ Bauernladen', cafe: '☕ Café', riding: '🏇 Reitstunden',
  land: '🗺️ Land', projects: '🏛️ Projekte', research: '🔬 Forschung', penguins: '🐧 Pinguin-Besucher',
  pets: '🐰 Streichel-Ecke', event: '🎪 Ereignis', orders: '📋 Aufträge (Verkäuferin)',
  wages: '👥 Lohn der Helfer', helperCosts: '🛒 Einkäufe der Helfer',
};

// Meldungen, die der Bericht schon auf andere Weise zeigt
export const REPORT_COVERED_PREFIXES = ['📦', '🍼', '✨', '🌻', '🏪', '🛍️', '☕', '🔬 Forschungs-Einkommen', '🗺️', '🌾', '🏇', '🏛️', '🏭', '🎉', '🏗️',
  '🐰', '🐱', '🍄', '🥕', '💧', '🤒', '🏥', ...Object.values(EVENT_INFO).map(e => e.emoji), ...Object.values(SEASON_CONFIG).map(s => s.emoji)];

// Liste von Namen, höchstens max, der Rest als „und N weitere"
export function reportNames(items, max, format = it => it.name) {
  const shown = items.slice(0, max).map(format).join(', ');
  return items.length > max ? `${shown} und ${items.length - max} weitere` : shown;
}

// Mengen als „16 🥚  2 🥛"
export function reportAmounts(amounts, config) {
  return Object.entries(amounts).filter(([, n]) => n > 0).map(([key, n]) => `${n} ${config[key]?.emoji || key}`).join('   ');
}

// Baut die Zeilen des Berichts: [{ text, right, size, bold, color, gap }]
export function buildDayReportLines(farm, report, notes) {
  const lines = [];
  const season = farm.weatherSystem.getSeasonConfig();
  const weather = WEATHER_TYPES[report.weather] || WEATHER_TYPES.sonnig;
  lines.push({ text: `${season.emoji} ${season.name}, Tag ${farm.weatherSystem.getSeasonDay()} von ${DAYS_PER_SEASON}   ·   ${weather.emoji} ${weather.name}`, color: UI.css.muted, size: 12 });

  // Neue Jahreszeit und Ereignis des Tages
  if (report.seasonStart) lines.push({ text: farm.weatherSystem.describeSeason(), bold: true, color: UI.css.green, gap: 6 });
  if (report.event) {
    lines.push({ text: `${report.event.emoji} ${report.event.title}`, bold: true, color: UI.css.purple, gap: 6 });
    lines.push({ text: report.event.text, color: UI.css.text });
  }

  // Einnahmen
  // (Ausgaben wie der Lohn der Helfer stehen mit Minus in derselben Liste)
  const money = n => `${n >= 0 ? '+' : '−'}${formatNumber(Math.abs(n))}€`;
  const incomes = Object.entries(REPORT_INCOME_LABELS).filter(([key]) => (report.income[key] || 0) !== 0);
  const total = incomes.reduce((sum, [key]) => sum + report.income[key], 0);
  if (incomes.length) {
    lines.push({ text: 'Geld über Nacht', bold: true, gap: 6 });
    for (const [key, label] of incomes) lines.push({ text: label, right: money(report.income[key]), color: report.income[key] < 0 ? UI.css.red : UI.css.soft });
    lines.push({ text: 'Zusammen', right: money(total), bold: true, color: total < 0 ? UI.css.red : UI.css.green, rule: true });
  } else {
    lines.push({ text: 'Heute gab es keine Einnahmen.', color: UI.css.soft, gap: 6 });
  }

  // Neue Ware
  const fresh = reportAmounts(report.produced, PRODUCT_CONFIG);
  const made = reportAmounts(report.processed, PRODUCT_CONFIG);
  const harvest = reportAmounts(report.harvest, FOOD_CONFIG);
  if (fresh) lines.push({ text: `🧺 Von den Tieren:   ${fresh}`, gap: 6 });
  if (made) lines.push({ text: `🏭 Hergestellt:   ${made}` });
  if (harvest) lines.push({ text: `🌾 Geerntet:   ${harvest}` });
  const gathered = reportAmounts(report.gathered || {}, PRODUCT_CONFIG);
  if (gathered) lines.push({ text: `⛰️ Von der Alm:   ${gathered}` });
  const jobs = report.jobs || {};
  if (jobs.grain) lines.push({ text: `🐱 Die Katzen haben ${jobs.grain} 🌾 vor den Mäusen gerettet` });
  const beds = report.beds || {};
  if (beds.ripe) lines.push({ text: `🥕 ${beds.ripe} ${beds.ripe === 1 ? 'Beet ist' : 'Beete sind'} reif für die Ernte`, bold: true, color: UI.css.orange });
  if (beds.dry) lines.push({ text: `💧 ${beds.dry} ${beds.dry === 1 ? 'Beet war' : 'Beete waren'} zu trocken und ${beds.dry === 1 ? 'ist' : 'sind'} nicht gewachsen`, color: UI.css.soft });
  if (jobs.truffles && jobs.truffles.length) lines.push({ text: `🍄 Trüffel gefunden: ${reportNames(jobs.truffles.map(name => ({ name })), 3)}`, bold: true, color: '#8d6e63' });

  // Tiere
  if (report.births.length) {
    const special = report.births.filter(b => b.rarity >= 2);
    lines.push({ text: `🍼 Geboren: ${reportNames(report.births, 4)}`, gap: 6 });
    for (const b of special.slice(0, 2)) {
      const coat = getCoat(b.type, b.coat);
      lines.push({ text: `✨ ${b.name} hat eine besondere Farbe: ${coat.name} ${COAT_RARITY[coat.rarity].stars}`, bold: true, color: '#b8860b' });
    }
  }
  if (report.deaths.length) lines.push({ text: `🌻 Auf den Gnadenhof gezogen: ${reportNames(report.deaths, 4)}`, color: UI.css.soft, gap: report.births.length ? 0 : 6 });

  const helpers = report.helpers || { worked: [] };
  if (helpers.worked.length) lines.push({ text: `👥 Bei der Arbeit: ${helpers.worked.map(k => HELPER_CONFIG[k].name).join(', ')}`, color: UI.css.soft, gap: 6 });
  if (report.sick && report.sick.length) lines.push({ text: `🤒 Krank geworden: ${reportNames(report.sick.map(name => ({ name })), 4)}`, color: UI.css.red, gap: helpers.worked.length ? 0 : 6 });
  if (report.healed && report.healed.length) lines.push({ text: `🏥 Der Tierarzt hat geheilt: ${reportNames(report.healed.map(name => ({ name })), 4)}`, color: UI.css.green });

  // Besonderes
  if (report.finished.length) lines.push({ text: `🏗️ Fertig gebaut: ${reportNames(report.finished.map(name => ({ name })), 3)}`, gap: 6 });
  if (report.levelAfter > report.levelBefore) {
    const lv = LEVELS.find(l => l.level === report.levelAfter);
    lines.push({ text: `🎉 Level ${report.levelAfter} erreicht: ${lv ? lv.title : ''}`, bold: true, color: UI.css.orange, gap: 6 });
  }
  if (report.tournamentToday && farm.tournamentSystem.getHorses().length > 0) {
    lines.push({ text: '🏆 Heute ist Reitturnier!', bold: true, color: UI.css.orange, gap: 6 });
  }
  const other = notes.filter(n => !REPORT_COVERED_PREFIXES.some(p => n.startsWith(p)));
  other.slice(0, 4).forEach((n, i) => lines.push({ text: n, color: UI.css.soft, gap: i === 0 ? 6 : 0 }));
  return lines;
}

export function openDayReport(farm, report, notes = []) {
  const ui = farm.ui();
  if (!ui) return null;
  const lines = buildDayReportLines(farm, report, notes);
  const width = 460, lineH = 21;
  // Lange Zeilen brechen um: Höhe aus der Textlänge schätzen
  const heightOf = l => lineH + (l.right ? 0 : Math.max(0, Math.ceil(l.text.length / (l.bold ? 52 : 58)) - 1) * 17);
  const bodyH = lines.reduce((h, l) => h + heightOf(l) + (l.gap || 0) + (l.rule ? 4 : 0), 0);
  const height = Math.min(ui.H - 20, 56 + bodyH + 78);
  const panel = new UIPanel(ui, { name: 'report', width, height, title: `☀️ Guten Morgen! Tag ${report.day}`, dim: 0.35 });

  let y = 46;
  const maxY = height - 84;
  for (const line of lines) {
    y += line.gap || 0;
    if (y + heightOf(line) > maxY + lineH) break;            // kleiner Bildschirm: Rest weglassen
    if (line.rule) { panel.hline(y + 1, 24, 0xcccccc); y += 4; }
    panel.text(24, y, line.text, { size: line.size || 13, bold: !!line.bold, color: line.color || UI.css.text, wrap: line.right ? 0 : width - 48 });
    if (line.right) panel.text(width - 24, y, line.right, { size: 13, bold: !!line.bold, color: line.color || UI.css.text, origin: [1, 0] });
    y += heightOf(line);
  }

  panel.button(width / 2, height - 50, 'Weiter  ▶', {
    size: 16, padX: 34, padY: 9, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  panel.button(width / 2, height - 16, 'Bericht nicht mehr zeigen', {
    bg: null, color: UI.css.muted, size: 11, bold: false, origin: [0.5, 0.5],
    onClick: () => {
      DayReportSetting.set(false);
      panel.close();
      farm.showToast('📰 Tagesbericht aus. Wieder an: Menü → Extras');
    },
  });
  return panel;
}
