// Télécharge les paquets du jeu, les range sur l'appareil, puis active la nouvelle version d'un seul coup.
const Installe = (() => {
  const CACHE = 'globe-trotteur', base = new URL('./', location.href.split(/[?#]/)[0]).href, T = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const active = async () => { const r = await (await caches.open(CACHE)).match(base + '__actif'); return r ? r.json() : null; };
  const distante = async () => { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('version'); return r.json(); };
  async function lance(v, suivi = () => {}) {
    const c = await caches.open(CACHE), a = await active(), la = new Set((await c.keys()).map(r => r.url)), manque = v.paquets.filter(p => p.contenu.some(h => !la.has(base + '__f/' + h))), total = manque.reduce((s, p) => s + p.octets, 0); let fait = 0;
    for (const p of manque) {
      const r = await fetch(p.nom + '?v=' + p.empreinte, { cache: 'no-store' }); if (!r.ok) throw new Error(p.nom);
      const rd = r.body.getReader(), m = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; m.push(value); n += value.length; suivi(Math.min(1, (fait + n) / total)); }
      if (n !== p.octets) throw new Error('incomplet ' + p.nom); fait += n;
      const b = new Uint8Array(await new Response(new Blob(m).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), lt = new DataView(b.buffer).getUint32(0), tete = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + lt)));
      for (const [h, ext, de, long] of tete) await c.put(base + '__f/' + h, new Response(new Blob([b.subarray(4 + lt + de, 4 + lt + de + long)], { type: T[ext] }), { headers: { 'Content-Type': T[ext] } }));
    }
    const ok = new Set((await c.keys()).map(r => r.url)); if (Object.values(v.fichiers).some(h => !ok.has(base + '__f/' + h))) throw new Error('fichiers manquants');
    await c.put(base + '__actif', new Response(JSON.stringify({ version: v.version, fichiers: v.fichiers }), { headers: { 'Content-Type': 'application/json' } }));
    if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('relire');
    return a;
  }
  // les anciens fichiers ne servent plus une fois la page relancée
  async function menage() { const c = await caches.open(CACHE), a = await active(); if (!a) return; const g = new Set(Object.values(a.fichiers).map(h => base + '__f/' + h)); for (const r of await c.keys()) if (r.url.includes('/__f/') && !g.has(r.url)) await c.delete(r); }
  return { active, distante, lance, menage };
})();
