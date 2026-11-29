/* ══════════════════════════════════════
   WeatherFx — sichtbares Wetter

   Liegt in der UIScene unter der Kopfzeile und über der Farm. So fällt
   Regen immer gleich dicht, egal wie weit man in die Farm hineinzoomt.

   Wetter aus dem Spiel: sonnig, regen, perfekt (Regenbogen), schlecht (Sturm).
   Im Winter wird aus Regen Schnee, im Herbst fallen Blätter.
   ══════════════════════════════════════ */

import { Sound } from '../audio/Sound.js';
import { bakeTexture } from './landArt.js';
import { UI } from '../ui/kit.js';

export const WEATHER_FX_DEPTH = -10;

export function weatherTextures(scene) {
  bakeTexture(scene, 'fx_drop', 4, 16, g => { g.fillStyle(0xd6ecff); g.fillRoundedRect(1, 0, 2, 16, 1); }, 1);
  bakeTexture(scene, 'fx_flake', 10, 10, g => { g.fillStyle(0xffffff); g.fillCircle(5, 5, 4); }, 1);
  bakeTexture(scene, 'fx_leaf', 12, 8, g => { g.fillStyle(0xffffff); g.fillEllipse(6, 4, 12, 7); }, 1);
  bakeTexture(scene, 'fx_spark', 10, 10, g => {
    g.fillStyle(0xffffff); g.fillTriangle(5, 0, 6.5, 5, 3.5, 5); g.fillTriangle(5, 10, 6.5, 5, 3.5, 5);
    g.fillTriangle(0, 5, 5, 3.5, 5, 6.5); g.fillTriangle(10, 5, 5, 3.5, 5, 6.5);
  }, 1);
  bakeTexture(scene, 'fx_cloud', 180, 80, g => {
    g.fillStyle(0xffffff);
    g.fillEllipse(60, 50, 90, 44); g.fillEllipse(110, 46, 100, 52); g.fillEllipse(86, 30, 70, 44); g.fillEllipse(136, 54, 60, 34);
  }, 1);
  bakeTexture(scene, 'fx_sun', 240, 240, g => {
    for (let i = 0; i < 9; i++) { g.fillStyle(0xfff3b0, 0.07); g.fillCircle(120, 120, 118 - i * 11); }
    g.fillStyle(0xffe066, 0.9); g.fillCircle(120, 120, 34);
    g.fillStyle(0xfff6c8, 0.9); g.fillCircle(120, 120, 24);
  }, 1);
  bakeTexture(scene, 'fx_rainbow', 600, 300, g => {
    const colors = [0xff6b6b, 0xffa94d, 0xffe066, 0x8ce99a, 0x74c0fc, 0xb197fc];
    colors.forEach((c, i) => {
      g.lineStyle(12, c, 0.9);
      g.beginPath(); g.arc(300, 300, 286 - i * 12, Math.PI, 2 * Math.PI); g.strokePath();
    });
  }, 1);
}

export class WeatherFx {
  constructor(scene) {
    this.scene = scene;
    this.items = [];       // alles, was zum aktuellen Wetter gehört
    this.timers = [];
    this.key = null;
    weatherTextures(scene);
  }

  // Nur neu aufbauen, wenn sich Wetter oder Jahreszeit geändert haben
  set(weather, season) {
    const key = `${weather}|${season}`;
    if (key === this.key) return;
    this.key = key;
    this.clear();

    const winter = season === 'winter';
    if (weather === 'regen') {
      if (winter) this.snow(1); else this.rain(1);
    } else if (weather === 'schlecht') {
      if (winter) this.snow(3); else { this.rain(3); this.lightning(); }
    } else if (weather === 'perfekt') {
      this.sun(0.75);
      this.rainbow();
    } else {
      this.sun(0.55);
      this.clouds(2);
    }
    if (season === 'herbst' && weather !== 'schlecht') this.leaves();
  }

  add(obj) {
    obj.setDepth(WEATHER_FX_DEPTH);
    this.items.push(obj);
    return obj;
  }

  clear() {
    for (const it of this.items) {
      this.scene.tweens.killTweensOf(it);
      it.destroy();
    }
    for (const t of this.timers) t.remove();
    this.items = [];
    this.timers = [];
  }

  // Leichte Einfärbung der ganzen Farm (dunkler bei Regen)
  tint(color, alpha) {
    const { w, h } = UI.size(this.scene);
    return this.add(this.scene.add.rectangle(w / 2, h / 2, w, h, color, alpha)).setDepth(WEATHER_FX_DEPTH - 1);
  }

  rain(strength) {
    const { w, h } = UI.size(this.scene);
    const storm = strength > 1;
    this.tint(0x1c3552, storm ? 0.18 : 0.08);
    const wind = storm ? -320 : -70;
    this.add(this.scene.add.particles(0, 0, 'fx_drop', {
      x: { min: 0, max: w + 300 }, y: -20,
      speedX: { min: wind - 30, max: wind + 30 },
      speedY: { min: storm ? 900 : 620, max: storm ? 1100 : 780 },
      lifespan: (h / (storm ? 900 : 620)) * 1000 + 200,
      rotate: storm ? 18 : 6,
      alpha: { min: 0.35, max: 0.7 },
      scale: { min: 0.7, max: 1.2 },
      quantity: storm ? 4 : 2,
      frequency: storm ? 18 : 34,
    }));
  }

  snow(strength) {
    const { w, h } = UI.size(this.scene);
    const storm = strength > 1;
    this.tint(storm ? 0xdfe9f3 : 0xeef4fa, storm ? 0.16 : 0.07);
    this.add(this.scene.add.particles(0, 0, 'fx_flake', {
      x: { min: -50, max: w + (storm ? 400 : 50) }, y: -12,
      speedX: storm ? { min: -260, max: -140 } : { min: -25, max: 25 },
      speedY: { min: storm ? 120 : 45, max: storm ? 220 : 95 },
      lifespan: (h / (storm ? 120 : 45)) * 1000,
      alpha: { min: 0.6, max: 1 },
      scale: { min: 0.35, max: 1 },
      quantity: storm ? 3 : 1,
      frequency: storm ? 40 : 130,
    }));
  }

  leaves() {
    const { w, h } = UI.size(this.scene);
    this.add(this.scene.add.particles(0, 0, 'fx_leaf', {
      x: { min: 0, max: w + 200 }, y: -12,
      speedX: { min: -70, max: -20 },
      speedY: { min: 50, max: 90 },
      lifespan: (h / 50) * 1000,
      rotate: { start: 0, end: 540 },
      tint: [0xe67e22, 0xd35400, 0xf1c40f, 0xc0392b],
      alpha: { min: 0.7, max: 1 },
      scale: { min: 0.7, max: 1.3 },
      frequency: 650,
    }));
  }

  sun(alpha) {
    const { w } = UI.size(this.scene);
    const sun = this.add(this.scene.add.image(w - 70, 150, 'fx_sun').setAlpha(alpha));
    this.scene.tweens.add({ targets: sun, scale: 1.08, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  clouds(count) {
    const { w, h } = UI.size(this.scene);
    for (let i = 0; i < count; i++) {
      const y = 130 + i * (h * 0.22);
      const cloud = this.add(this.scene.add.image(-120 - i * 300, y, 'fx_cloud').setAlpha(0.32).setScale(0.8 + i * 0.3));
      this.scene.tweens.add({
        targets: cloud, x: w + 160, duration: 70000 + i * 25000, repeat: -1, delay: i * 9000,
      });
    }
  }

  rainbow() {
    const { w } = UI.size(this.scene);
    const bow = this.add(this.scene.add.image(w / 2, 100, 'fx_rainbow').setOrigin(0.5, 0).setAlpha(0));
    bow.setDisplaySize(Math.min(w * 0.7, 700), Math.min(w * 0.35, 350));
    this.scene.tweens.add({ targets: bow, alpha: 0.32, duration: 2500 });
    this.add(this.scene.add.particles(0, 0, 'fx_spark', {
      x: { min: w * 0.15, max: w * 0.85 }, y: { min: 110, max: 380 },
      lifespan: 1400, speedY: { min: -12, max: -4 },
      scale: { start: 0.2, end: 1.1 }, alpha: { start: 0.9, end: 0 },
      tint: 0xfff4b8, frequency: 420,
    }));
  }

  // Blitz: kurzes Aufleuchten in unregelmäßigen Abständen
  lightning() {
    const { w, h } = UI.size(this.scene);
    const flash = this.add(this.scene.add.rectangle(w / 2, h / 2, w, h, 0xffffff, 0));
    const strike = () => {
      this.scene.tweens.add({ targets: flash, alpha: 0.55, duration: 70, yoyo: true, repeat: 1, repeatDelay: 90 });
      if (typeof Sound !== 'undefined') Sound.play('thunder');
      this.timers.push(this.scene.time.delayedCall(5000 + Math.random() * 7000, strike));
    };
    this.timers.push(this.scene.time.delayedCall(2500 + Math.random() * 3000, strike));
  }
}
