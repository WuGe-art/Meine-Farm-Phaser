/* ══════════════════════════════════════
   „Was ist neu" — zeigt die Neuigkeiten aus src/config/version.js
   Wird im Startmenü geöffnet (einmal von selbst nach einer neuen Version).
   ══════════════════════════════════════ */

import { CHANGELOG, NewsSetting } from '../../config/version.js';
import { UI, UIPanel, UIScrollList } from '../kit.js';

export function openNewsPanel(scene) {
  const { h } = UI.size(scene);
  const width = 560, height = Math.min(h - 20, 470);
  const panel = new UIPanel(scene, { name: 'news', width, height, title: '🆕 Was ist neu?', stroke: UI.color.orange, dim: 0.6 });

  // Alle Versionen untereinander: Überschrift, dann die Punkte
  const lines = [];
  CHANGELOG.forEach((entry, i) => {
    lines.push({ head: `Version ${entry.version}: ${entry.title}`, date: entry.date, latest: i === 0 });
    for (const item of entry.items) lines.push({ text: item });
    lines.push({});
  });
  lines.pop();

  new UIScrollList(panel, {
    x: 16, y: 44, width: width - 32, height: height - 44 - 58, rowHeight: 24, count: lines.length,
    renderRow: (i, y) => {
      const line = lines[i];
      if (line.head) {
        panel.text(20, y + 3, line.head, { size: 14, bold: true, color: line.latest ? UI.css.orange : UI.css.text });
        panel.text(width - 60, y + 5, line.date, { size: 11, color: UI.css.muted, origin: [1, 0] });
      } else if (line.text) {
        panel.text(28, y + 4, line.text, { size: 12, color: UI.css.text });
      }
    },
  });

  panel.button(width / 2, height - 30, 'Los geht\'s  ▶', {
    size: 15, padX: 28, padY: 8, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  NewsSetting.markSeen();
  return panel;
}
