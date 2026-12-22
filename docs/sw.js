// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-8e50c48bfad8';
const PLIKI = {"./archiwum.html": "59ce9ec5a0", "./index.html": "54fd74fe4c", "./jak-sie-uczyc.html": "e635fa3ce1", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "8b5deedd3f", "./oznaczone.html": "1b86c596ad", "./p/diagnoza/index.html": "69701e35e6", "./p/diagnoza/pojecia.html": "c4467c3c2d", "./p/diagnoza/sprawdz.html": "27b74a53c4", "./p/osobowosc-konw/cattell.html": "f08333e8e0", "./p/osobowosc-konw/erikson.html": "66f19e85b9", "./p/osobowosc-konw/freud.html": "44a3d127d9", "./p/osobowosc-konw/index.html": "25bb8d5322", "./p/osobowosc-konw/jung.html": "1bd5919dcb", "./p/osobowosc-konw/pojecia.html": "8da533997a", "./p/osobowosc-konw/sprawdz.html": "102aeca5d2", "./p/pomiar/index.html": "c06c9e8073", "./p/pomiar/pojecia.html": "6bdb5b1591", "./p/pomiar/sprawdz.html": "0f154ddaae", "./p/pri-konw/index.html": "1273a708b1", "./p/pri-konw/pojecia.html": "dbbf69f369", "./p/pri-konw/sprawdz.html": "7f42ae6e98", "./p/pri-konw/temperament-u-dzieci.html": "1bcfe8a43f", "./p/pri-w/index.html": "fb3deb84a2", "./p/pri-w/pojecia.html": "733686f65f", "./p/pri-w/sprawdz.html": "a1aac1cc8e", "./p/seksuologia/index.html": "fc6a3829cc", "./p/seksuologia/pojecia.html": "891188d416", "./p/seksuologia/sprawdz.html": "9a1d5c56fc", "./p/wzor/index.html": "ed9d1e54cf", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "44875f72f9", "./p/wzor/pojecia.html": "95272dfe7f", "./p/wzor/sprawdz.html": "8bee9c0ede", "./powtorka.html": "b721be01f1", "./ustawienia.html": "8aa002a9ae", "./zasoby/app.css": "5ce10279b5", "./zasoby/app.js": "e9b166b821", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "54fd74fe4c"};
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
