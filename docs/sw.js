// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-5be374fe51f9';
const PLIKI = {"./archiwum.html": "a7fb2fa25d", "./index.html": "310bf45ed9", "./jak-sie-uczyc.html": "6d20ac6b9f", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "3e2b49c216", "./oznaczone.html": "9fe5afbc04", "./p/diagnoza/index.html": "dc9c2d7edf", "./p/diagnoza/pojecia.html": "91652cc1f1", "./p/diagnoza/sprawdz.html": "e465516c72", "./p/osobowosc-konw/cattell.html": "6dace9f991", "./p/osobowosc-konw/erikson.html": "8654ea884c", "./p/osobowosc-konw/freud.html": "fd4206e352", "./p/osobowosc-konw/index.html": "80a8400356", "./p/osobowosc-konw/jung.html": "9e1969d6b1", "./p/osobowosc-konw/pojecia.html": "ecf6099f2f", "./p/osobowosc-konw/sprawdz.html": "9dbc235965", "./p/pomiar/index.html": "c2764fcc54", "./p/pomiar/pojecia.html": "4cb9be46cc", "./p/pomiar/sprawdz.html": "45a4fd86e3", "./p/pri-konw/index.html": "7722a626ba", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "47c315e345", "./p/pri-konw/pojecia.html": "b568cf8494", "./p/pri-konw/sprawdz.html": "94c6812f13", "./p/pri-konw/temperament-u-doroslych.html": "45b44b86c5", "./p/pri-konw/temperament-u-dzieci.html": "d74689c4f1", "./p/pri-w/index.html": "eb16f2de11", "./p/pri-w/pojecia.html": "6b7de8548d", "./p/pri-w/sprawdz.html": "486c804d97", "./p/seksuologia/index.html": "22baa42c23", "./p/seksuologia/pojecia.html": "4bab78aa82", "./p/seksuologia/sprawdz.html": "ff78389d19", "./p/wzor/index.html": "8e4e2ff76b", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "f35ec06888", "./p/wzor/pojecia.html": "f193611f44", "./p/wzor/sprawdz.html": "5163d1e01b", "./powtorka.html": "9019e6545f", "./ustawienia.html": "31b3ddef3c", "./zasoby/app.css": "43a08c9bda", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "310bf45ed9"};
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
