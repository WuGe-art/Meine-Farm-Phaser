/* ══════════════════════════════════════
   Modul-Test: Passen alle Dateien des Spiels zusammen?

   Lädt das ganze Spiel so, wie es der Browser tut (über src/main.js),
   aber ohne Browser: Phaser und das Fenster sind hier nur Attrappen.
   Findet:
   - eine Datei holt einen Namen, den es in der anderen Datei nicht gibt
   - eine Datei braucht beim Laden etwas, das noch nicht fertig ist
   - eine Datei steht nicht in src/all.js und würde nie geladen
   - eine Datei holt etwas aus einer Datei, die in src/all.js erst nach ihr kommt

   Aufruf: node tests/modules.mjs   (läuft auch mit tests/run.js mit)
   ══════════════════════════════════════ */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Attrappe: lässt sich aufrufen, mit „new" erzeugen, als Klasse erweitern
// und gibt für jede Eigenschaft wieder eine Attrappe zurück
function dummy() {
  return new Proxy(class {}, {
    get(target, key) {
      if (key === 'prototype' || typeof key === 'symbol') return target[key];
      return dummy();
    },
    apply() { return dummy(); },
  });
}

const storage = new Map();
globalThis.Phaser = dummy();
globalThis.localStorage = {
  getItem: k => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: k => { storage.delete(k); },
};
globalThis.document = dummy();
globalThis.window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {} };
// (navigator bringt Node selbst mit)

const fail = (message) => { console.error('  ✗ ' + message); process.exitCode = 1; };

// 1. Steht jede Datei in src/all.js?
const listed = [...fs.readFileSync(path.join(ROOT, 'src/all.js'), 'utf8').matchAll(/^export \* from '\.\/([^']+)';/gm)].map(m => m[1]);
const onDisk = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(path.join(ROOT, 'src', dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(rel);
    else if (rel.endsWith('.js') && !['phaser.min.js', 'main.js', 'all.js'].includes(rel)) onDisk.push(rel);
  }
})('');
for (const file of onDisk) if (!listed.includes(file)) fail(`src/${file} steht nicht in src/all.js`);
for (const file of listed) if (!onDisk.includes(file)) fail(`src/all.js nennt src/${file}, die Datei gibt es nicht`);

// 2. Holt jede Datei nur aus Dateien, die vor ihr stehen?
listed.forEach((file, index) => {
  const source = fs.readFileSync(path.join(ROOT, 'src', file), 'utf8');
  for (const match of source.matchAll(/^import [^'\n]*'([^']+)';/gm)) {
    const from = path.posix.join(path.posix.dirname(file), match[1]);
    const at = listed.indexOf(from);
    if (at < 0) fail(`src/${file} holt aus ${match[1]} — diese Datei steht nicht in src/all.js`);
    else if (at > index) fail(`src/${file} holt aus src/${from}, die in src/all.js erst später kommt`);
  }
});

// 3. Lässt sich das ganze Spiel laden?
try {
  await import(pathToFileURL(path.join(ROOT, 'src/main.js')).href);
  const farm = globalThis.window.MeineFarm || {};
  const names = Object.keys(farm).length;
  if (names < 300) fail(`nur ${names} Namen geladen`);
  // Dateien, die nur etwas anmelden, müssen gelaufen sein
  if (!farm.LAND_CONFIG || !farm.LAND_CONFIG.almwiese) fail('Die Felder der Alm sind nicht angemeldet (config/alm.js)');
  if (!farm.EXTRA_PAINTERS || !farm.EXTRA_PAINTERS.beet) fail('Die Zeichnung für das Beet ist nicht angemeldet (render/bedGraphics.js)');
  if (!process.exitCode) console.log(`  ✓ Module: ${listed.length + 2} Dateien passen zusammen, ${names} Namen geladen`);
} catch (error) {
  fail('Das Spiel lässt sich nicht laden: ' + (error && error.stack ? error.stack.split('\n').slice(0, 4).join('\n    ') : error));
}
