/* ══════════════════════════════════════
   AnimalActor — ein Tier auf der Farm

   Jedes Tier ist eine kleine Gruppe aus Schatten, Bild, Hunger-Balken und
   Herzchen. Es läuft in seinem Auslauf (dem Bereich vor seinem Stall) von
   Punkt zu Punkt, macht Pausen und hüpft beim Gehen.

   Ein Actor bleibt bestehen, solange es das Tier gibt. Ändert sich etwas
   (Hunger, Alter, Stall), wird er nur aufgefrischt, nicht neu gebaut.
   ══════════════════════════════════════ */

import { hungerColor } from '../utils/helpers.js';
import { ANIMAL_ORIGIN_Y, animalTextureKey } from './animalArt.js';

export const ANIMAL_STAGE_SCALE = { baby: 0.6, young: 0.8, adult: 1, senior: 1, old: 0.92 };

export class AnimalActor {
  constructor(scene, animal) {
    this.scene = scene;
    this.id = animal.id;
    this.home = null;
    this.homeKey = null;
    this.size = 0;
    this.hungerStep = null;

    this.shadow = scene.add.ellipse(0, 0, 20, 6, 0x000000, 0.18);
    this.sprite = scene.add.image(0, 0, animalTextureKey(animal.type, animal.gender, animal.coat)).setOrigin(0.5, ANIMAL_ORIGIN_Y);
    this.bar = scene.add.graphics();
    this.heart = scene.add.text(0, 0, '💕', { font: '11px Arial' }).setOrigin(0.5).setVisible(false);
    this.container = scene.add.container(0, 0, [this.shadow, this.sprite, this.bar, this.heart]).setDepth(8);
  }

  get x() { return this.container.x; }
  get y() { return this.container.y; }

  // Auffrischen. home: { key, x1, x2, y1, y2 } = Auslauf in Welt-Pixeln
  sync(animal, stage, home, { size, showBar }) {
    this.home = home;
    if (home.key !== this.homeKey) {
      // Neuer Stall (gekauft, umgezogen, Stall verschoben, Reitplatz): dort auftauchen
      this.homeKey = home.key;
      this.container.setPosition(this.randomX(), this.randomY());
      this.startWander();
    }

    const px = Math.round(size * (ANIMAL_STAGE_SCALE[stage] || 1));
    if (px !== this.size) {
      this.size = px;
      this.sprite.setDisplaySize(px, px);
      this.shadow.setSize(px * 0.5, px * 0.16);
      this.shadow.setPosition(0, 1);
      this.heart.setPosition(px * 0.3, -px * 0.8);
    }

    const step = showBar ? Math.round(animal.hunger / 5) : -1;
    if (step !== this.hungerStep) {
      this.hungerStep = step;
      this.bar.clear();
      if (step >= 0) {
        this.bar.fillStyle(0x333333, 0.35);
        this.bar.fillRect(-9, 4, 18, 3);
        this.bar.fillStyle(hungerColor(animal.hunger));
        this.bar.fillRect(-9, 4, 18 * (animal.hunger / 100), 3);
      }
    }

    this.heart.setVisible(!!animal.pregnant && showBar);
  }

  randomX() { return this.home.x1 + Math.random() * (this.home.x2 - this.home.x1); }
  randomY() { return this.home.y1 + Math.random() * (this.home.y2 - this.home.y1); }

  startWander() {
    this.scene.tweens.killTweensOf(this.container);
    this.sprite.y = 0;
    this.wander(true);
  }

  // Zum nächsten Punkt im Auslauf gehen, danach Pause und wieder von vorn
  wander(first) {
    const c = this.container;
    const tx = this.randomX(), ty = this.randomY();
    const dist = Phaser.Math.Distance.Between(c.x, c.y, tx, ty);
    const speed = 12 + Math.random() * 10;                       // Pixel pro Sekunde
    const hops = Math.max(1, Math.round(dist / 8));
    this.scene.tweens.add({
      targets: c, x: tx, y: ty,
      duration: Math.max(500, (dist / speed) * 1000),
      delay: first ? Math.random() * 3000 : 800 + Math.random() * 4200,
      ease: 'Sine.easeInOut',
      onStart: () => this.sprite.setFlipX(tx < c.x),
      onUpdate: () => {
        const left = dist > 0 ? Phaser.Math.Distance.Between(c.x, c.y, tx, ty) / dist : 0;
        this.sprite.y = -Math.abs(Math.sin((1 - left) * Math.PI * hops)) * 2.5;
        c.setDepth(8 + c.y / 100000);                            // weiter unten = weiter vorn
      },
      onComplete: () => { this.sprite.y = 0; this.wander(false); },
    });
  }

  destroy() {
    this.scene.tweens.killTweensOf(this.container);
    this.container.destroy();
  }
}
