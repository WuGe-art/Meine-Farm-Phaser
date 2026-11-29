/* ══════════════════════════════════════
   Hofleben — Besucher und ein Traktor

   Reine Zierde, ändert nichts an den Spielregeln. Besucher kommen von
   unten auf den Hof, gehen an den Feldrändern entlang zu einem Laden,
   zum Café, zum Reitplatz oder zu den Kaninchen, bleiben kurz und gehen
   wieder. Gibt es Felder, fährt ab und zu ein Traktor am Hof vorbei.
   ══════════════════════════════════════ */

import { randInt } from '../utils/helpers.js';
import { BUILDING_CONFIG } from '../config/buildings.js';
import { G } from '../utils/SaveManager.js';
import { bakeTexture } from './landArt.js';

export const LIFE_MAX_VISITORS = 6;
export const LIFE_SPEED = 55;               // Welt-Pixel pro Sekunde
export const LIFE_SHIRTS = [0xe53935, 0x1e88e5, 0xfdd835, 0x8e24aa, 0x43a047, 0xfb8c00];

// Kleine Figur: Kopf, Körper, Beine. kid = kleiner (Kinder gehen zum Reitplatz)
export function paintVisitor(g, shirt, kid) {
  const s = kid ? 0.78 : 1;
  g.fillStyle(0x000000, 0.15); g.fillEllipse(12, 33, 16 * s, 5);
  g.fillStyle(0x455a64); g.fillRect(12 - 5 * s, 33 - 12 * s, 4 * s, 12 * s); g.fillRect(12 + 1 * s, 33 - 12 * s, 4 * s, 12 * s);   // Beine
  g.fillStyle(shirt); g.fillRoundedRect(12 - 7 * s, 33 - 25 * s, 14 * s, 15 * s, 4 * s);                                         // Körper
  g.fillStyle(0xffd9b3); g.fillCircle(12, 33 - 30 * s, 6 * s);                                                                   // Kopf
  g.fillStyle(kid ? 0x8d5524 : 0x5d4037); g.fillEllipse(12, 33 - 34 * s, 12 * s, 6 * s);                                         // Haare
}

export function paintTractor(g) {
  g.fillStyle(0x000000, 0.15); g.fillEllipse(32, 44, 60, 8);
  g.fillStyle(0xd32f2f); g.fillRoundedRect(6, 20, 40, 16, 4);            // Motorhaube
  g.fillStyle(0xb71c1c); g.fillRoundedRect(30, 6, 22, 30, 4);            // Kabine
  g.fillStyle(0xbfe3ff); g.fillRect(34, 10, 14, 12);                     // Fenster
  g.fillStyle(0x424242); g.fillRect(12, 10, 4, 12);                      // Auspuff
  g.fillStyle(0x212121); g.fillCircle(44, 36, 12); g.fillCircle(14, 39, 8);
  g.fillStyle(0xfdd835); g.fillCircle(44, 36, 5); g.fillCircle(14, 39, 3.5);
}

export class FarmLife {
  constructor(farm) {
    this.farm = farm;
    this.visitors = 0;
    this.spawnTimer = farm.time.addEvent({ delay: 3500, loop: true, callback: () => this.maybeSpawnVisitor() });
    this.tractorTimer = farm.time.addEvent({ delay: 38000, loop: true, callback: () => this.maybeDriveTractor() });
  }

  // Ziele, die heute Besuch bekommen: [{ row, col, kid }]
  targets() {
    const out = [];
    this.farm.grid.forEach((cells, row) => cells.forEach((cell, col) => {
      const b = cell.building;
      const config = b && BUILDING_CONFIG[b.key];
      if (!config || b.constructing) return;
      if (config.isService) out.push({ row, col, kid: false });
      else if (config.isRiding && G.animals.some(a => a._ridingAt === b.id)) out.push({ row, col, kid: true });
      else if (config.isProject && ['streichelzoo', 'ferienhof'].includes(config.project)) out.push({ row, col, kid: config.project === 'streichelzoo' });
      else if (b.key === 'kaninchenstall' && b.animals.length > 0) out.push({ row, col, kid: true });
    }));
    return out;
  }

  maybeSpawnVisitor() {
    if (this.visitors >= LIFE_MAX_VISITORS) return;
    const targets = this.targets();
    // Je mehr Ziele, desto öfter kommt jemand
    if (targets.length === 0 || Math.random() > Math.min(0.9, 0.25 + targets.length * 0.12)) return;
    this.spawnVisitor(targets[randInt(0, targets.length - 1)]);
  }

  // Ein Besucher geht am linken Rand des Ziel-Feldes hoch, dann zur Tür,
  // wartet kurz und geht denselben Weg zurück.
  spawnVisitor(target) {
    const farm = this.farm;
    const renderer = farm.gridRenderer;
    const rect = renderer.tileRect(target.row, target.col);
    const bottom = renderer.tileRect(renderer.rows - 1, target.col);
    const start = { x: rect.x, y: bottom.y + renderer.th + 40 };
    const corner = { x: rect.x, y: rect.y + renderer.th - 4 };
    const door = { x: rect.cx + randInt(-10, 10), y: rect.y + renderer.th - 10 };

    const shirt = LIFE_SHIRTS[randInt(0, LIFE_SHIRTS.length - 1)];
    const key = bakeTexture(farm, `life_${target.kid ? 'kid' : 'adult'}_${shirt}`, 24, 36, g => paintVisitor(g, shirt, target.kid));
    const figure = farm.add.image(start.x, start.y, key).setOrigin(0.5, 0.92).setDisplaySize(24, 36).setDepth(6);
    this.visitors++;

    // Wippen beim Gehen
    const bob = farm.tweens.add({ targets: figure, scaleY: figure.scaleY * 0.93, duration: 190, yoyo: true, repeat: -1 });
    const leg = (from, to) => ({
      targets: figure, x: to.x, y: to.y,
      duration: Math.max(200, Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y) / LIFE_SPEED * 1000),
      onStart: () => figure.setFlipX(to.x < from.x),
    });
    farm.tweens.chain({
      tweens: [
        leg(start, corner),
        leg(corner, door),
        { targets: figure, alpha: 0.35, duration: 300, hold: 1600, yoyo: true },     // drinnen
        leg(door, corner),
        leg(corner, start),
      ],
      onComplete: () => {
        bob.stop();
        figure.destroy();
        this.visitors--;
      },
    });
  }

  maybeDriveTractor() {
    const hasFields = this.farm.grid.some(row => row.some(c => c.type !== 'locked' && (c.landType === 'feld' || c.landType === 'heuwiese')));
    if (!hasFields || this.tractor) return;
    const farm = this.farm;
    const renderer = farm.gridRenderer;
    const world = renderer.worldSize();
    const last = renderer.tileRect(renderer.rows - 1, 0);
    const y = last.y + renderer.th + 34;
    const key = bakeTexture(farm, 'life_tractor', 64, 48, paintTractor);
    const tractor = farm.add.image(-40, y, key).setOrigin(0.5, 0.9).setDisplaySize(64, 48).setDepth(6).setFlipX(true);
    this.tractor = tractor;
    const bounce = farm.tweens.add({ targets: tractor, y: y - 2, duration: 160, yoyo: true, repeat: -1 });
    farm.tweens.add({
      targets: tractor, x: world.width + 40, duration: (world.width + 80) / 70 * 1000,
      onComplete: () => {
        bounce.stop();
        tractor.destroy();
        this.tractor = null;
      },
    });
  }
}
