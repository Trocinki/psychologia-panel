// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-134677a78e40';
const PLIKI = {"./archiwum.html": "bdf851df2a", "./index.html": "6384555bce", "./jak-sie-uczyc.html": "de87c371a6", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "db90bbcc97", "./oznaczone.html": "b03ae0dca8", "./p/diagnoza/index.html": "a85d61f799", "./p/diagnoza/pojecia.html": "c13091c55b", "./p/diagnoza/sprawdz.html": "a3034e25ad", "./p/osobowosc-konw/freud.html": "72a75af137", "./p/osobowosc-konw/index.html": "16a1957bcd", "./p/osobowosc-konw/pojecia.html": "cbfe6de71b", "./p/osobowosc-konw/sprawdz.html": "c87bd0b6bf", "./p/pomiar/index.html": "dca4ebe833", "./p/pomiar/pojecia.html": "aa39fa6c82", "./p/pomiar/sprawdz.html": "95ab7c0bd6", "./p/pri-konw/index.html": "dea6118558", "./p/pri-konw/pojecia.html": "da90b42cb7", "./p/pri-konw/sprawdz.html": "8f612200fc", "./p/pri-w/index.html": "dcb998a3ea", "./p/pri-w/pojecia.html": "c0b32999cb", "./p/pri-w/sprawdz.html": "6111894442", "./p/seksuologia/index.html": "acc40951ba", "./p/seksuologia/pojecia.html": "db2b7af61e", "./p/seksuologia/sprawdz.html": "bd9cd09b81", "./p/wzor/index.html": "7f402ded60", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "cf2dd84c13", "./p/wzor/pojecia.html": "50eceeeb23", "./p/wzor/sprawdz.html": "2d63c75044", "./ustawienia.html": "7f04c176e4", "./zasoby/app.css": "04794cf365", "./zasoby/app.js": "c78f9bdd4f", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "6384555bce"};
// Przy aktualizacji pobierane są tylko pliki, których skrót się zmienił. Reszta jest kopiowana z poprzedniej wersji.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const nowy = await caches.open(WERSJA);
    const stare = [];
    for (const n of await caches.keys()) {
      if (!n.startsWith('pp-') || n === WERSJA) continue;
      const c = await caches.open(n), m = await c.match('./__skroty');
      if (m) stare.push([c, await m.json()]);
    }
    await Promise.all(Object.entries(PLIKI).map(async ([p, skrot]) => {
      for (const [c, m] of stare) {
        const z = m[p] === skrot && await c.match(p);
        if (z) return nowy.put(p, z);
      }
      const odp = await fetch(new Request(p, { cache: 'reload' }));
      if (!odp.ok) throw new Error(p + ' ' + odp.status);
      return nowy.put(p, odp);
    }));
    await nowy.put('./__skroty', new Response(JSON.stringify(PLIKI)));
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pp-') && n !== WERSJA).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(WERSJA);
    const z = await c.match(r, { ignoreSearch: true });
    if (z) return z;
    try {
      return await fetch(r);
    } catch (err) {
      if (r.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
