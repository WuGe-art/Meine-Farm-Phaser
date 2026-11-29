/* ══════════════════════════════════════
   Meine Farm — Helfer für das Spielen ohne Internet (Service Worker)

   Regel: immer zuerst das Netz. Ist Internet da, kommt jede Datei frisch
   vom Server — neue Versionen des Spiels sind also sofort da. Nur wenn
   das Netz fehlt, kommt die zuletzt gespeicherte Kopie.

   Beim Einrichten wird das ganze Spiel einmal gespeichert: index.html,
   Phaser und alle Dateien des Spiels (die Liste steht in src/all.js).
   Spielstände liegen woanders (im Speicher des Browsers) und sind davon
   nicht betroffen.
   ══════════════════════════════════════ */

const CACHE = 'meine-farm-v2';
const EXTRA_FILES = ['src/phaser.min.js', 'src/main.js', 'src/all.js', 'fonts/Nunito.ttf', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

async function saveWholeGame() {
  const cache = await caches.open(CACHE);
  const page = await fetch('./index.html', { cache: 'no-cache' });
  if (!page.ok) return;
  await cache.put('./index.html', page.clone());
  await cache.put('./', page);
  const list = await fetch('./src/all.js', { cache: 'no-cache' });
  const scripts = list.ok ? [...(await list.text()).matchAll(/from '\.\/([^']+)'/g)].map(m => 'src/' + m[1]) : [];
  // Fehlt eine einzelne Datei, soll das Einrichten trotzdem gelingen
  await Promise.all([...scripts, ...EXTRA_FILES].map(url => cache.add(url).catch(() => {})));
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveWholeGame().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })
        .then(hit => hit || (request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
