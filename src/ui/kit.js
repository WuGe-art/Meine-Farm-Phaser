/* ══════════════════════════════════════
   UI-Baukasten — Fenster, Knöpfe, Balken, Listen

   Alle Fenster des Spiels werden hieraus gebaut. Sie leben in der UIScene:
   Deren Kamera zoomt nicht mit, also bleiben Fenster immer gleich groß,
   egal wie weit man in die Farm hineinzoomt.

   Koordinaten in einem Fenster zählen von dessen linker oberer Ecke.
   ══════════════════════════════════════ */

import { clamp } from '../utils/helpers.js';
import { Sound } from '../audio/Sound.js';

// Schrift des Spiels: rund und gut lesbar. Fehlt die Datei, gilt Arial.
// (Ohne Leerzeichen, weil Phaser die Angabe an Leerzeichen trennt.)
export const GAME_FONT = 'Nunito,Arial,sans-serif';

export const UI = {
  color: { green: 0x24a56a, orange: 0xFF6B35, blue: 0x4C97FF, red: 0xE74C3C, purple: 0x9B59B6, grey: 0xaaaaaa },
  css: {
    green: '#24a56a', orange: '#FF6B35', blue: '#4C97FF', red: '#E74C3C', purple: '#9B59B6',
    grey: '#aaaaaa', text: '#333333', soft: '#666666', muted: '#888888', white: '#ffffff',
  },
  depth: { side: 150, modal: 200, toast: 300, transition: 400, confetti: 500 },
  radius: { panel: 18, card: 14, box: 8 },   // Rundung der Ecken: Fenster, Karten, kleine Kästen
  BASE_WIDTH: 1920,   // für diese Breite sind alle festen Maße des Spiels gedacht
  font(size, bold) { return `${bold ? 'bold ' : ''}${size}px Arial`; },

  // So viele Pixel der Zeichenfläche entsprechen einem Pixel der Grundbreite.
  // Die Zeichenfläche ist so groß wie ihr Platz auf dem Bildschirm in echten
  // Pixeln (siehe main.js); feste Maße wie Zoom-Grenzen rechnen damit um.
  px(scene) {
    return scene.scale.gameSize.width / UI.BASE_WIDTH;
  },

  // Schärfe für Schrift in der Welt (Schilder an Gebäuden), solange die
  // Farm-Szene noch keinen eigenen Wert gesetzt hat (FarmScene.refreshWorldText
  // passt ihn danach laufend an den Zoom an).
  worldTextResolution(scene) {
    return clamp(Math.round(UI.px(scene) * 4) / 4, 0.5, 4);
  },
  // Größe der Bedien-Fläche (bei skalierter Bedienung kleiner als der Bildschirm)
  size(scene) {
    return { w: scene.W || scene.cameras.main.width, h: scene.H || scene.cameras.main.height };
  },

  // ─── Größe der Bedienung ───
  // Die Bedienung ist für eine Fläche von 1920×1080 entworfen. Auf einem
  // Laptop ist dafür nur etwa 70 % des Platzes da, auf einem iPad etwa die
  // Hälfte. Damit Schrift und Knöpfe lesbar bleiben, vergrößern wir die
  // Bedienung um so viel, wie der Platz kleiner ist (höchstens doppelt) —
  // umgerechnet in die Pixel der Zeichenfläche.
  computeScale(scene) {
    const factor = scene.scale.displaySize.width / UI.BASE_WIDTH;
    if (!factor || !isFinite(factor)) return UI.px(scene);
    return clamp(Math.round((1.05 / factor) * 20) / 20, 1, 2) * UI.px(scene);
  },

  // Für eine Bedien-Szene einmal in create() aufrufen. Setzt scene.W / scene.H
  // (Größe der Bedien-Fläche) und baut die Szene neu auf, wenn sich die
  // Fenstergröße so ändert, dass eine andere Vergrößerung passt.
  applyScale(scene, restartData) {
    const s = UI.computeScale(scene);
    const cam = scene.cameras.main;
    cam.setOrigin(0, 0);
    cam.setZoom(s);
    scene.uiScale = s;
    scene.W = cam.width / s;
    scene.H = cam.height / s;
    const gameWidth = scene.scale.gameSize.width, gameHeight = scene.scale.gameSize.height;

    const onResize = () => {
      const size = scene.scale.gameSize;
      if (UI.computeScale(scene) !== scene.uiScale || size.width !== gameWidth || size.height !== gameHeight) {
        scene.scene.restart(restartData ? restartData() : undefined);
      }
    };
    scene.scale.on('resize', onResize);
    scene.events.once('shutdown', () => scene.scale.off('resize', onResize));
    return { w: scene.W, h: scene.H };
  },

  // Zeiger-Position in Bedien-Koordinaten
  point(scene, pointer) {
    const s = scene.uiScale || 1;
    return { x: pointer.x / s, y: pointer.y / s };
  },
};

/* ─── Scharfe Schrift ───
   Phaser zeichnet jeden Text einmal als kleines Bild. Die Bedienung ist
   aber vergrößert (siehe computeScale), und ein vergrößertes Bild wird
   unscharf. Deshalb bekommt jeder Text gleich die Auflösung, in der er am
   Ende zu sehen ist: in der Bedienung deren Vergrößerung, in der Welt den
   aktuellen Zoom der Farm.
   An derselben Stelle bekommt jeder Text die Schrift des Spiels: Überall im
   Code steht „Arial", hier wird daraus GAME_FONT. */
(function sharpText() {
  if (typeof Phaser === 'undefined') return;
  const factory = Phaser.GameObjects.GameObjectFactory.prototype;
  const original = factory.text;
  factory.text = function (x, y, text, style) {
    const scene = this.scene;
    const resolution = scene.uiScale || scene.worldTextRes || UI.worldTextResolution(scene);
    const styled = Object.assign({ resolution }, style);
    if (typeof styled.font === 'string') styled.font = styled.font.replace('Arial', GAME_FONT);
    if (typeof styled.fontFamily === 'string') styled.fontFamily = styled.fontFamily.replace('Arial', GAME_FONT);
    const obj = original.call(this, x, y, text, styled);
    roundTextBackground(obj, styled);
    return obj;
  };
})();

/* ─── Runde Ecken ───
   Knöpfe und Schilder sind Texte mit farbigem Hintergrund. Phaser malt
   diesen Hintergrund als eckigen Kasten. Hier bekommt jeder Text stattdessen
   einen Kasten mit runden Ecken; deckende Farben bekommen unten einen
   dunkleren Rand, damit der Knopf aussieht, als stünde er etwas hervor.
   Im Stil eines Textes lässt sich das steuern:
     radius: Zahl — Rundung (sonst nach Höhe) · lip: false — ohne Rand unten */
function roundedPath(ctx, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0); ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r); ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h); ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r); ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
}

// Dunklere Variante einer Farbe wie '#24a56a' oder '#aaa'; null bei durchscheinenden Farben
function darkerCss(color, factor) {
  if (typeof color !== 'string') return null;
  let hex = null;
  if (/^#[0-9a-f]{6}$/i.test(color)) hex = color.slice(1);
  else if (/^#[0-9a-f]{3}$/i.test(color)) hex = color.slice(1).split('').map(c => c + c).join('');
  if (!hex) return null;
  const ch = i => Math.round(parseInt(hex.slice(i, i + 2), 16) * factor).toString(16).padStart(2, '0');
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}

function roundTextBackground(text, style) {
  const ctx = text.context;
  if (!ctx || typeof ctx.quadraticCurveTo !== 'function') return;
  const plainFill = ctx.fillRect.bind(ctx);
  ctx.fillRect = (x, y, w, h) => {
    const canvas = text.canvas;
    // Nur der Hintergrund füllt die ganze Fläche des Textes
    if (x !== 0 || y !== 0 || w < canvas.width - 1 || h < canvas.height - 1) { plainFill(x, y, w, h); return; }
    const res = text.style.resolution || 1;
    const W = canvas.width / res, H = canvas.height / res;
    const radius = style.radius !== undefined ? style.radius : Math.min(10, H * 0.34);
    const color = ctx.fillStyle;
    const dark = style.lip === false ? null : darkerCss(text.style.backgroundColor, 0.78);
    const lip = dark ? Math.max(2, Math.round(H * 0.09)) : 0;
    if (dark) {
      ctx.fillStyle = dark;
      roundedPath(ctx, W, H, radius);
      ctx.fill();
      ctx.fillStyle = color;
    }
    roundedPath(ctx, W, H - lip, radius);
    ctx.fill();
  };
  if (text.style.backgroundColor) text.updateText();
}

/* Kästen (Karten, Zeilen, Balken) in der Bedienung bekommen ebenfalls runde
   Ecken. Ausnahme: alles, was über die ganze Breite geht (Leisten, Abdunkeln).
   Wer es anders will, ruft danach setRounded(…) selbst auf. */
(function roundBoxes() {
  if (typeof Phaser === 'undefined') return;
  const factory = Phaser.GameObjects.GameObjectFactory.prototype;
  const original = factory.rectangle;
  factory.rectangle = function (x, y, width, height, color, alpha) {
    const rect = original.call(this, x, y, width, height, color, alpha);
    const scene = this.scene;
    if (scene.uiScale && rect.setRounded) {
      const screen = UI.size(scene).w;
      if (width < screen - 1 && Math.min(width, height) >= 3) rect.setRounded(Math.min(UI.radius.box, Math.min(width, height) / 2));
    }
    return rect;
  };
})();

// Klick = drücken und loslassen auf demselben Objekt, ohne zu wischen.
// So löst weder ein Wisch durch eine Liste noch das Loslassen über einem
// gerade erst geöffneten Fenster versehentlich etwas aus.
export function uiOnClick(obj, handler) {
  obj.setInteractive({ useHandCursor: true });
  let armed = false;
  obj.on('pointerdown', () => { armed = true; });
  obj.on('pointerout', () => { armed = false; });
  obj.on('pointerup', (pointer) => {
    if (!armed) return;
    armed = false;
    if (pointer && pointer.getDistance && pointer.getDistance() > 12 * UI.px(obj.scene)) return;
    if (typeof Sound !== 'undefined') { Sound.unlock(); Sound.play('click'); }
    handler(pointer);
  });
  obj.click = handler; // direkter Aufruf, z. B. für Tests
  return obj;
}

// Knopf als Text mit farbigem Hintergrund.
//   bg / color: Farben · size: Schriftgröße · origin: [x, y]
//   enabled: false → grau; onClick wird trotzdem aufgerufen (für Hinweise)
export function uiButton(scene, x, y, label, opts = {}) {
  const {
    bg = UI.css.green, color = UI.css.white, size = 12, bold = true,
    padX = 10, padY = 5, origin = [0, 0], enabled = true, onClick,
  } = opts;
  const btn = scene.add.text(x, y, label, {
    font: UI.font(size, bold), color,
    backgroundColor: enabled ? bg : UI.css.grey,
    padding: { x: padX, y: padY },
    fixedWidth: opts.fixedWidth || 0,
    align: opts.align || 'left',
  }).setOrigin(origin[0], origin[1]);
  if (onClick) {
    uiOnClick(btn, onClick);
    btn.on('pointerover', () => btn.setAlpha(0.88));
    btn.on('pointerout', () => btn.setAlpha(1));
  }
  return btn;
}

// Weicher Schatten unter einem Kasten (drei Lagen, nach außen heller)
export function uiShadow(scene, left, top, width, height, radius = UI.radius.panel) {
  const g = scene.add.graphics();
  for (const [grow, alpha] of [[12, 0.04], [7, 0.06], [3, 0.09]]) {
    g.fillStyle(0x000000, alpha);
    g.fillRoundedRect(left - grow, top - grow + 7, width + grow * 2, height + grow * 2, radius + grow);
  }
  return g;
}

export class UIPanel {
  // Optionen:
  //   name      — unter diesem Namen merkt sich die Szene das Fenster
  //               (ein neues Fenster mit gleichem Namen ersetzt das alte)
  //   width, height, x, y (ohne x/y: mittig)
  //   modal     — true (Standard): dunkler Hintergrund, Klick daneben schließt
  //   title, stroke (Randfarbe), closeX (✕ oben rechts), onClose
  constructor(scene, opts) {
    this.scene = scene;
    this.name = opts.name || null;
    this.items = [];
    this.cleanups = [];
    this.closed = false;
    this.onClose = opts.onClose || null;
    this.modal = opts.modal !== false;

    const { w, h } = UI.size(scene);
    this.width = opts.width;
    this.height = opts.height;
    this.left = opts.x !== undefined ? opts.x : Math.round((w - opts.width) / 2);
    this.top = opts.y !== undefined ? opts.y : Math.round((h - opts.height) / 2);
    this.depth = opts.depth !== undefined ? opts.depth : (this.modal ? UI.depth.modal : UI.depth.side);

    // Ist schon ein anderes Fenster offen, liegt das neue ganz darüber. Sonst
    // lägen beide auf derselben Höhe und ihre Inhalte würden sich mischen.
    // (Ein Fenster mit demselben Namen zählt nicht: das wird gleich ersetzt.)
    const open = Array.isArray(scene.panels) ? scene.panels.filter(p => !p.closed && !(this.name && p.name === this.name)) : [];
    if (open.length) this.depth = Math.max(this.depth, Math.max(...open.map(p => p.depth)) + 10);

    if (scene.registerPanel) scene.registerPanel(this);

    if (this.modal) {
      const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, opts.dim !== undefined ? opts.dim : 0.5)
        .setDepth(this.depth);
      if (opts.closeOnOverlay === false) overlay.setInteractive();
      else uiOnClick(overlay, () => this.close());
      overlay.input.cursor = 'default';
      this.items.push(overlay);
      // Abdunkeln blendet sanft ein
      const dim = overlay.fillAlpha;
      overlay.setFillStyle(0x000000, 0);
      scene.tweens.addCounter({ from: 0, to: dim, duration: 160, onUpdate: tween => { if (overlay.active) overlay.setFillStyle(0x000000, tween.getValue()); } });
    }

    this.items.push(uiShadow(scene, this.left, this.top, this.width, this.height).setDepth(this.depth + 0.5));

    // Hintergrund ist interaktiv: Klicks auf das Fenster treffen nichts dahinter
    this.bg = scene.add.rectangle(this.left + this.width / 2, this.top + this.height / 2, this.width, this.height, 0xffffff, 1)
      .setStrokeStyle(opts.strokeWidth || 3, opts.stroke !== undefined ? opts.stroke : UI.color.green)
      .setRounded(UI.radius.panel)
      .setDepth(this.depth + 1).setInteractive();
    this.items.push(this.bg);
    // Das Fenster „springt" beim Öffnen ganz leicht auf
    this.bg.setScale(0.965);
    scene.tweens.add({ targets: this.bg, scaleX: 1, scaleY: 1, duration: 170, ease: 'Back.easeOut' });

    if (opts.title) {
      this.title = this.text(this.width / 2, 20, opts.title, { size: 18, bold: true, origin: [0.5, 0.5] });
    }
    if (opts.closeX) {
      this.button(this.width - 10, 6, '✕', {
        bg: null, color: UI.css.red, size: 18, padX: 4, padY: 2, origin: [1, 0], onClick: () => this.close(),
      });
    }
  }

  get cx() { return this.width / 2; }

  // Fremdes Objekt ins Fenster aufnehmen (wird mit dem Fenster entfernt)
  add(obj, layer = 2) {
    obj.setDepth(this.depth + layer);
    this.items.push(obj);
    return obj;
  }

  text(x, y, str, opts = {}) {
    const { size = 13, bold = false, color = UI.css.text, origin = [0, 0] } = opts;
    const style = { font: UI.font(size, bold), color };
    if (opts.italic) style.fontStyle = 'italic';
    if (opts.wrap) style.wordWrap = { width: opts.wrap };
    if (opts.align) style.align = opts.align;
    if (opts.lineSpacing) style.lineSpacing = opts.lineSpacing;
    if (opts.bg) { style.backgroundColor = opts.bg; style.padding = { x: opts.padX || 6, y: opts.padY || 3 }; }
    if (opts.fixedWidth) style.fixedWidth = opts.fixedWidth;
    const t = this.scene.add.text(this.left + x, this.top + y, str, style).setOrigin(origin[0], origin[1]);
    return this.add(t);
  }

  button(x, y, label, opts = {}) {
    const o = { ...opts };
    if (o.bg === null) delete o.bg;
    const btn = uiButton(this.scene, this.left + x, this.top + y, label, o);
    if (opts.bg === null) btn.setBackgroundColor(null);
    return this.add(btn, 3);
  }

  // Bild (z. B. ein Tier) mit linker oberer Ecke bei (x, y)
  image(x, y, key, size) {
    const img = this.scene.add.image(this.left + x, this.top + y, key).setOrigin(0, 0).setDisplaySize(size, size);
    return this.add(img);
  }

  // Fortschritts-Balken: ratio 0..1
  bar(x, y, w, h, ratio, color) {
    const g = this.scene.add.graphics();
    g.fillStyle(0xdddddd);
    g.fillRoundedRect(this.left + x, this.top + y, w, h, 3);
    const fillW = Math.max(0, Math.min(1, ratio)) * w;
    if (fillW > 0) {
      g.fillStyle(color);
      g.fillRoundedRect(this.left + x, this.top + y, fillW, h, Math.min(3, fillW / 2));
    }
    return this.add(g);
  }

  hline(y, inset = 10, color = 0xeeeeee) {
    const g = this.scene.add.graphics();
    g.lineStyle(1, color);
    g.lineBetween(this.left + inset, this.top + y, this.left + this.width - inset, this.top + y);
    return this.add(g);
  }

  rect(x, y, w, h, color, alpha = 1) {
    const r = this.scene.add.rectangle(this.left + x + w / 2, this.top + y + h / 2, w, h, color, alpha);
    return this.add(r);
  }

  // Teil der Objekte wieder entfernen (z. B. Zeilen einer Liste)
  remove(objs) {
    const set = new Set(objs);
    this.items = this.items.filter(it => !set.has(it));
    for (const o of objs) {
      this.scene.tweens.killTweensOf(o);
      o.destroy();
    }
  }

  // Aufräum-Funktion, die beim Schließen läuft (z. B. Listener abmelden)
  onCleanup(fn) { this.cleanups.push(fn); }

  close() {
    if (this.closed) return;
    this.closed = true;
    for (const fn of this.cleanups) fn();
    for (const it of this.items) {
      this.scene.tweens.killTweensOf(it);
      it.destroy();
    }
    this.items = [];
    if (this.scene.unregisterPanel) this.scene.unregisterPanel(this);
    if (this.onClose) this.onClose();
  }
}

/* ─── Rollbare Liste ───
   Zeigt immer ganze Zeilen. Rollen mit Mausrad, Wischen oder den Pfeilen.

   renderRow(index, y, list) baut eine Zeile; y ist die Oberkante der Zeile
   im Fenster. Alles, was dabei über das Fenster angelegt wird, gehört zur
   Liste und wird beim Rollen ersetzt. */
export class UIScrollList {
  constructor(panel, opts) {
    this.panel = panel;
    this.x = opts.x;
    this.y = opts.y;
    this.width = opts.width;
    this.height = opts.height;
    this.rowHeight = opts.rowHeight;
    this.count = opts.count;
    this.renderRow = opts.renderRow;
    this.visibleRows = Math.max(1, Math.floor(this.height / this.rowHeight));
    this.first = 0;
    this.rowItems = [];
    this.fixedItems = [];

    const scene = panel.scene;
    if (this.maxFirst > 0) {
      // Pfeile und Schieber am rechten Rand
      const bx = this.x + this.width - 2;
      // Die Pfeile sind grün, solange es in ihre Richtung noch mehr gibt (siehe render)
      this.upBtn = panel.button(bx, this.y, '▲', {
        bg: '#eeeeee', color: UI.css.soft, size: 14, padX: 6, padY: 2, origin: [1, 0], onClick: () => this.scrollBy(-3),
      });
      this.downBtn = panel.button(bx, this.y + this.height, '▼', {
        bg: '#eeeeee', color: UI.css.soft, size: 14, padX: 6, padY: 2, origin: [1, 1], onClick: () => this.scrollBy(3),
      });
      this.fixedItems.push(this.upBtn, this.downBtn);
      // Kurzes Wippen beim Öffnen: „hier unten geht es weiter"
      scene.tweens.add({ targets: this.downBtn, y: this.downBtn.y + 5, duration: 260, yoyo: true, repeat: 2, delay: 350 });
      this.thumb = panel.add(scene.add.rectangle(0, 0, 4, 10, 0x999999, 0.8).setRounded(2), 3);

      const inside = p => {
        const { x: px, y: py } = UI.point(scene, p);
        const l = panel.left + this.x, t = panel.top + this.y;
        return px >= l && px <= l + this.width && py >= t && py <= t + this.height;
      };
      let dragStartY = null, dragStartFirst = 0;
      const onWheel = (pointer, over, dx, dy) => { if (inside(pointer)) this.scrollBy(dy > 0 ? 1 : -1); };
      const onDown = (pointer) => { if (inside(pointer)) { dragStartY = UI.point(scene, pointer).y; dragStartFirst = this.first; } };
      const onMove = (pointer) => {
        if (dragStartY === null || !pointer.isDown) return;
        this.scrollTo(dragStartFirst + Math.round((dragStartY - UI.point(scene, pointer).y) / this.rowHeight));
      };
      const onUp = () => { dragStartY = null; };
      scene.input.on('wheel', onWheel);
      scene.input.on('pointerdown', onDown);
      scene.input.on('pointermove', onMove);
      scene.input.on('pointerup', onUp);
      panel.onCleanup(() => {
        scene.input.off('wheel', onWheel);
        scene.input.off('pointerdown', onDown);
        scene.input.off('pointermove', onMove);
        scene.input.off('pointerup', onUp);
      });
    }

    this.render();
  }

  get maxFirst() { return Math.max(0, this.count - this.visibleRows); }

  scrollBy(rows) { this.scrollTo(this.first + rows); }

  scrollTo(first) {
    const next = Math.max(0, Math.min(this.maxFirst, first));
    if (next === this.first) return;
    this.first = next;
    this.render();
  }

  // Liste neu aufbauen (auch nach außen nutzbar, wenn sich Inhalte ändern)
  render() {
    if (this.panel.closed) return;
    this.panel.remove(this.rowItems);
    const before = this.panel.items.length;
    const last = Math.min(this.count, this.first + this.visibleRows);
    for (let i = this.first; i < last; i++) {
      this.renderRow(i, this.y + (i - this.first) * this.rowHeight, this);
    }
    this.rowItems = this.panel.items.slice(before);

    // Pfeile: grün und mit Zahl, solange weiter unten (oder oben) noch Zeilen warten.
    // Die Zahl steht nur bei hohen Zeilen dabei; bei Textzeilen würde sie Text verdecken.
    if (this.downBtn) {
      const below = this.count - last, above = this.first;
      const mark = (btn, more) => btn.setBackgroundColor(more ? UI.css.green : '#eeeeee').setColor(more ? UI.css.white : '#bbbbbb');
      this.downBtn.setText(below > 0 && this.rowHeight >= 40 ? `▼ noch ${below}` : '▼');
      mark(this.downBtn, below > 0);
      mark(this.upBtn, above > 0);
    }

    if (this.thumb) {
      const trackTop = this.panel.top + this.y + 26;
      const trackH = this.height - 52;
      const thumbH = Math.max(14, trackH * this.visibleRows / this.count);
      const ratio = this.maxFirst > 0 ? this.first / this.maxFirst : 0;
      this.thumb.setSize(4, thumbH);
      this.thumb.setPosition(this.panel.left + this.x + this.width - 14, trackTop + (trackH - thumbH) * ratio + thumbH / 2);
    }
  }
}

/* ─── Rückfrage: Ja oder Nein ───
   Liegt über allen anderen Fenstern. onYes läuft nur bei „Ja". */
export function uiConfirm(scene, { title, text = '', yes = '✅ Ja', no = '❌ Nein', danger = false, onYes }) {
  const width = 430;
  const body = scene.add.text(0, 0, text, { font: UI.font(14), wordWrap: { width: width - 50 } });
  const textH = text ? body.height : 0;
  body.destroy();
  const height = 122 + textH;
  const color = danger ? UI.css.red : UI.css.green;
  const panel = new UIPanel(scene, {
    name: 'confirm', width, height, dim: 0.55, closeOnOverlay: false, depth: UI.depth.modal + 20,
    stroke: danger ? UI.color.red : UI.color.green,
  });
  panel.text(width / 2, 32, title, { size: 17, bold: true, color: danger ? UI.css.red : UI.css.text, origin: [0.5, 0.5], wrap: width - 40, align: 'center' });
  if (text) panel.text(width / 2, 58, text, { size: 14, color: UI.css.soft, origin: [0.5, 0], wrap: width - 50, align: 'center' });
  panel.button(width / 2 - 10, height - 32, yes, {
    bg: color, size: 14, padX: 16, padY: 8, origin: [1, 0.5], onClick: () => { panel.close(); if (onYes) onYes(); },
  });
  panel.button(width / 2 + 10, height - 32, no, {
    bg: '#e0e0e0', color: UI.css.text, size: 14, padX: 16, padY: 8, origin: [0, 0.5], onClick: () => panel.close(),
  });
  return panel;
}

/* ─── Text eingeben (z. B. ein Name) ───
   Das Fenster kommt aus dem Baukasten; das Eingabefeld selbst ist ein
   echtes Feld des Browsers, das genau darüber liegt. Nur so erscheint auf
   dem iPad die Bildschirm-Tastatur.
   onDone(text) läuft nur, wenn etwas eingegeben und bestätigt wurde. */
export function uiAskText(scene, { title, value = '', maxLength = 40, okLabel = '✅ OK', onDone }) {
  const width = 440, height = 178;
  const panel = new UIPanel(scene, {
    name: 'asktext', width, height, dim: 0.55, closeOnOverlay: false, depth: UI.depth.modal + 20,
  });
  panel.text(width / 2, 32, title, { size: 17, bold: true, origin: [0.5, 0.5], wrap: width - 40, align: 'center' });
  const field = { x: 30, y: 58, w: width - 60, h: 42 };
  panel.rect(field.x, field.y, field.w, field.h, 0xf1f8e9, 1);

  const el = document.createElement('input');
  el.type = 'text';
  el.value = value;
  el.maxLength = maxLength;
  el.setAttribute('autocomplete', 'off');
  el.setAttribute('autocapitalize', 'words');
  Object.assign(el.style, {
    position: 'fixed', zIndex: '1000', boxSizing: 'border-box', margin: '0',
    border: '2px solid #24a56a', borderRadius: '10px', background: '#ffffff', color: '#333333',
    fontFamily: 'Arial, sans-serif', fontWeight: 'bold', textAlign: 'center', outline: 'none',
    userSelect: 'text', webkitUserSelect: 'text',
  });

  // Das Feld genau über die Stelle im Fenster legen (Spiel ist auf den Bildschirm skaliert)
  const place = () => {
    const rect = scene.game.canvas.getBoundingClientRect();
    const k = (scene.uiScale || 1) * rect.width / scene.scale.gameSize.width;
    el.style.left = `${rect.left + (panel.left + field.x) * k}px`;
    el.style.top = `${rect.top + (panel.top + field.y) * k}px`;
    el.style.width = `${field.w * k}px`;
    el.style.height = `${field.h * k}px`;
    el.style.fontSize = `${Math.max(12, 18 * k)}px`;
  };
  place();
  document.body.appendChild(el);
  window.addEventListener('resize', place);

  const confirm = () => {
    const text = el.value.trim().slice(0, maxLength);
    if (!text) { el.focus(); return; }
    panel.close();
    if (onDone) onDone(text);
  };
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();                       // Tasten gehören dem Feld, nicht dem Spiel
    if (e.key === 'Enter') confirm();
    else if (e.key === 'Escape') panel.close();
  });
  el.addEventListener('keyup', e => e.stopPropagation());

  const removeField = () => {
    window.removeEventListener('resize', place);
    el.remove();
  };
  // Wird die Szene neu aufgebaut (Fenstergröße geändert), verschwindet auch das Feld
  scene.events.once('shutdown', removeField);
  panel.onCleanup(() => {
    removeField();
    scene.events.off('shutdown', removeField);
  });

  panel.button(width / 2 - 10, height - 34, okLabel, {
    size: 14, padX: 18, padY: 8, origin: [1, 0.5], onClick: confirm,
  });
  panel.button(width / 2 + 10, height - 34, '❌ Abbrechen', {
    bg: '#e0e0e0', color: UI.css.text, size: 14, padX: 14, padY: 8, origin: [0, 0.5], onClick: () => panel.close(),
  });

  try { el.focus(); el.select(); } catch (e) { /* ignore */ }
  return panel;
}

/* ─── Kleines Fenster mit Textzeilen und Knöpfen ───
   lines:   [{ text, size, bold, color }] — von oben nach unten
   buttons: [{ label, bg, onClick }] — nebeneinander über „Schließen" */
export function openInfoPanel(farm, { name, title, stroke, width = 340, lines, buttons = [] }) {
  const ui = farm.ui();
  if (!ui) return null;
  const lineH = 26;
  const height = 58 + lines.length * lineH + (buttons.length ? 44 : 0) + 40;
  const panel = new UIPanel(ui, { name, width, height, title, stroke, dim: 0.4 });

  let y = 56;
  for (const line of lines) {
    panel.text(width / 2, y, line.text, {
      size: line.size || 13, bold: !!line.bold, color: line.color || UI.css.soft,
      origin: [0.5, 0.5], wrap: width - 30, align: 'center',
    });
    y += lineH;
  }

  if (buttons.length) {
    const gap = Math.min(150, (width - 40) / buttons.length);
    const startX = width / 2 - (buttons.length - 1) * gap / 2;
    buttons.forEach((b, i) => {
      panel.button(startX + i * gap, y + 10, b.label, {
        bg: b.bg || UI.css.blue, padX: 10, padY: 6, origin: [0.5, 0.5],
        onClick: () => { panel.close(); b.onClick(); },
      });
    });
  }

  panel.button(width / 2, height - 22, '❌ Schließen', {
    bg: null, color: UI.css.red, size: 13, bold: false, origin: [0.5, 0.5], onClick: () => panel.close(),
  });
  return panel;
}
