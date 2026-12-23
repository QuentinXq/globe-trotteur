// Sert le jeu depuis le téléphone. « actif » dit quel contenu correspond à chaque fichier.
const CACHE = 'globe-trotteur'; let actif = null;
const base = new URL('./', self.location).href;
async function liste() { if (actif) return actif; const r = await (await caches.open(CACHE)).match(base + '__actif'); return actif = r ? await r.json() : null; }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'relire') actif = null; });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(base)) return;
  let p = decodeURIComponent(u.href.slice(base.length).split(/[?#]/)[0]);
  if (p === 'version.json' || /\.bin$/.test(p) || u.searchParams.has('installer')) return;
  e.respondWith((async () => {
    const l = await liste(), page = e.request.mode === 'navigate' && (p === '' || p === 'index.html'), h = l && l.fichiers[page ? 'jeu.html' : p];
    if (h) { const r = await (await caches.open(CACHE)).match(base + '__f/' + h); if (r) return r; }
    return fetch(e.request);
  })());
});
