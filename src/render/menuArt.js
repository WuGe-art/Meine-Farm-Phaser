/* ══════════════════════════════════════
   Startbildschirm — ein lebendiger Hof als Hintergrund

   Himmel mit Sonne und ziehenden Wolken, Hügel, Wiese, Zaun, links das
   Farmhaus mit Scheune, rechts die Windmühle mit drehenden Flügeln.
   Alles gezeichnet, keine Bilddateien.
   ══════════════════════════════════════ */

import { seededRandom } from './landArt.js';
import { buildingTexture, farmhouseImage, millBladesImage } from './buildingGraphics.js';

export function paintMenuBackdrop(scene, w, h) {
  const horizon = Math.round(h * 0.70);

  // Himmel: oben kräftig blau, zum Horizont heller
  const sky = scene.add.graphics();
  sky.fillGradientStyle(0x3d8bfd, 0x3d8bfd, 0xbfe3ff, 0xbfe3ff, 1);
  sky.fillRect(0, 0, w, horizon + 40);

  // Sonne mit langsam drehenden Strahlen
  const sunX = w - 120, sunY = 90;
  const rays = scene.add.graphics({ x: sunX, y: sunY });
  rays.fillStyle(0xfff3b0, 0.55);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rays.fillTriangle(Math.cos(a - 0.09) * 46, Math.sin(a - 0.09) * 46, Math.cos(a + 0.09) * 46, Math.sin(a + 0.09) * 46, Math.cos(a) * 84, Math.sin(a) * 84);
  }
  scene.tweens.add({ targets: rays, angle: 360, duration: 60000, repeat: -1 });
  const sun = scene.add.graphics({ x: sunX, y: sunY });
  sun.fillStyle(0xffe066); sun.fillCircle(0, 0, 40);
  sun.fillStyle(0xfff3b0, 0.8); sun.fillCircle(-10, -10, 16);

  // Wolken ziehen langsam von links nach rechts
  const cloud = (x, y, scale, duration) => {
    const g = scene.add.graphics({ x, y });
    g.fillStyle(0xffffff, 0.92);
    g.fillEllipse(0, 0, 110, 44); g.fillEllipse(-36, 10, 70, 34); g.fillEllipse(38, 10, 80, 36); g.fillEllipse(8, -16, 64, 40);
    g.setScale(scale);
    scene.tweens.add({ targets: g, x: w + 140, duration, repeat: -1 });
    return g;
  };
  cloud(w * 0.12, 70, 1.0, 90000);
  cloud(w * 0.55, 48, 0.7, 70000);
  cloud(w * 0.80, 150, 0.85, 110000);

  // Hügel in zwei Schichten, davor die Wiese
  const land = scene.add.graphics();
  land.fillStyle(0x7ac77f); land.fillEllipse(w * 0.22, horizon + 60, w * 0.75, 200);
  land.fillStyle(0x6bbd72); land.fillEllipse(w * 0.80, horizon + 70, w * 0.80, 230);
  land.fillStyle(0x5db365); land.fillRect(0, horizon + 40, w, h - horizon - 40);
  // Grasbüschel und Blumen
  const rand = seededRandom(7);
  for (let i = 0; i < 70; i++) {
    const x = rand() * w, y = horizon + 50 + rand() * (h - horizon - 60);
    if (i % 5 === 0) {
      land.fillStyle([0xffffff, 0xffeb3b, 0xff8fab, 0xba68c8][i % 4]); land.fillCircle(x, y, 3);
      land.fillStyle(0xffc107); land.fillCircle(x, y, 1.2);
    } else {
      land.lineStyle(2, 0x4a9a55, 0.8);
      land.lineBetween(x, y, x - 3, y - 7); land.lineBetween(x, y, x + 3, y - 7);
    }
  }

  // Zaun entlang des Horizonts
  const fence = scene.add.graphics();
  fence.fillStyle(0x8d6e63);
  for (let x = 10; x < w; x += 44) fence.fillRect(x, horizon + 26, 6, 26);
  fence.fillRect(0, horizon + 32, w, 4); fence.fillRect(0, horizon + 42, w, 4);

  // Gebäude: links Farmhaus und Scheune, rechts die Windmühle
  const size = 128;
  farmhouseImage(scene, 3, 78, horizon + 4, size, size).setDepth(0);
  scene.add.image(182, horizon + 14, buildingTexture(scene, 'scheune')).setDisplaySize(104, 104);
  const millX = w - 92, millY = horizon - 4;
  scene.add.image(millX, millY, buildingTexture(scene, 'windmuehle', 128, 128, 2)).setDisplaySize(size, size);
  const blades = millBladesImage(scene, millX, millY - 30).setScale(0.5).setDepth(0);
  scene.tweens.add({ targets: blades, angle: 360, duration: 7000, repeat: -1 });
}
