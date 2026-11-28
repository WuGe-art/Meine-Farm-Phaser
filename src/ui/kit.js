/* ══════════════════════════════════════
   UI-Baukasten — Fenster, Knöpfe, Balken, Listen

   Alle Fenster des Spiels werden hieraus gebaut. Sie leben in der UIScene:
   Deren Kamera zoomt nicht mit, also bleiben Fenster immer gleich groß,
   egal wie weit man in die Farm hineinzoomt.

   Koordinaten in einem Fenster zählen von dessen linker oberer Ecke.
   ══════════════════════════════════════ */

const UI = {
  color: { green: 0x24a56a, orange: 0xFF6B35, blue: 0x4C97FF, red: 0xE74C3C, purple: 0x9B59B6, grey: 0xaaaaaa },
  css: {
    green: '#24a56a', orange: '#FF6B35', blue: '#4C97FF', red: '#E74C3C', purple: '#9B59B6',
    grey: '#aaaaaa', text: '#333333', soft: '#666666', muted: '#888888', white: '#ffffff',
  },
  depth: { side: 150, modal: 200, toast: 300, transition: 400, confetti: 500 },
  font(size, bold) { return `${bold ? 'bold ' : ''}${size}px Arial`; },
  // Größe der Bedien-Fläche (bei skalierter Bedienung kleiner als der Bildschirm)
  size(scene) {
    return { w: scene.W || scene.cameras.main.width, h: scene.H || scene.cameras.main.height };
  },

  // ─── Größe der Bedienung ───
  // Das Spiel rechnet intern mit 1920×1080 und wird auf den Bildschirm
  // verkleinert: auf einem Laptop auf etwa 70 %, auf einem iPad auf etwa
  // die Hälfte. Damit Schrift und Knöpfe lesbar bleiben, vergrößern wir
  // die Bedienung um genau so viel, wie der Bildschirm verkleinert.
  computeScale(scene) {
    const sm = scene.scale;
    const factor = sm.displaySize.width / sm.gameSize.width;
    if (!factor || !isFinite(factor)) return 1;
    return clamp(Math.round((1.05 / factor) * 20) / 20, 1, 2);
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

    const onResize = () => {
      if (UI.computeScale(scene) !== scene.uiScale) {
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

// Klick = drücken und loslassen auf demselben Objekt, ohne zu wischen.
// So löst weder ein Wisch durch eine Liste noch das Loslassen über einem
// gerade erst geöffneten Fenster versehentlich etwas aus.
function uiOnClick(obj, handler) {
  obj.setInteractive({ useHandCursor: true });
  let armed = false;
  obj.on('pointerdown', () => { armed = true; });
  obj.on('pointerout', () => { armed = false; });
  obj.on('pointerup', (pointer) => {
    if (!armed) return;
    armed = false;
    if (pointer && pointer.getDistance && pointer.getDistance() > 12) return;
    if (typeof Sound !== 'undefined') { Sound.unlock(); Sound.play('click'); }
    handler(pointer);
  });
  obj.click = handler; // direkter Aufruf, z. B. für Tests
  return obj;
}

// Knopf als Text mit farbigem Hintergrund.
//   bg / color: Farben · size: Schriftgröße · origin: [x, y]
//   enabled: false → grau; onClick wird trotzdem aufgerufen (für Hinweise)
function uiButton(scene, x, y, label, opts = {}) {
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
    btn.on('pointerover', () => btn.setAlpha(0.85));
    btn.on('pointerout', () => btn.setAlpha(1));
  }
  return btn;
}

class UIPanel {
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

    if (scene.registerPanel) scene.registerPanel(this);

    if (this.modal) {
      const overlay = scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, opts.dim !== undefined ? opts.dim : 0.5)
        .setDepth(this.depth);
      if (opts.closeOnOverlay === false) overlay.setInteractive();
      else uiOnClick(overlay, () => this.close());
      overlay.input.cursor = 'default';
      this.items.push(overlay);
    }

    // Hintergrund ist interaktiv: Klicks auf das Fenster treffen nichts dahinter
    this.bg = scene.add.rectangle(this.left + this.width / 2, this.top + this.height / 2, this.width, this.height, 0xffffff, 0.96)
      .setStrokeStyle(opts.strokeWidth || 3, opts.stroke !== undefined ? opts.stroke : UI.color.green)
      .setDepth(this.depth + 1).setInteractive();
    this.items.push(this.bg);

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
class UIScrollList {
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
      this.fixedItems.push(panel.button(bx, this.y, '▲', {
        bg: '#eeeeee', color: UI.css.soft, size: 14, padX: 6, padY: 2, origin: [1, 0], onClick: () => this.scrollBy(-3),
      }));
      this.fixedItems.push(panel.button(bx, this.y + this.height, '▼', {
        bg: '#eeeeee', color: UI.css.soft, size: 14, padX: 6, padY: 2, origin: [1, 1], onClick: () => this.scrollBy(3),
      }));
      this.thumb = panel.add(scene.add.rectangle(0, 0, 4, 10, 0x999999, 0.8), 3);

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
function uiConfirm(scene, { title, text = '', yes = '✅ Ja', no = '❌ Nein', danger = false, onYes }) {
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
function uiAskText(scene, { title, value = '', maxLength = 40, okLabel = '✅ OK', onDone }) {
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
    border: '2px solid #24a56a', borderRadius: '6px', background: '#ffffff', color: '#333333',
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
