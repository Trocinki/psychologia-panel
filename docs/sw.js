// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-98d8713e8319';
const PLIKI = {"./archiwum.html": "0f9962899d", "./index.html": "2e929502dc", "./jak-sie-uczyc.html": "110caf3957", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "51b984bec6", "./oznaczone.html": "ec41a11df5", "./p/diagnoza/index.html": "3577add2d6", "./p/diagnoza/pojecia.html": "be593f3859", "./p/diagnoza/sprawdz.html": "42607266fa", "./p/osobowosc-konw/freud.html": "e28b8c644f", "./p/osobowosc-konw/index.html": "6f47954372", "./p/osobowosc-konw/jung.html": "707514a5c5", "./p/osobowosc-konw/pojecia.html": "8e91738e47", "./p/osobowosc-konw/sprawdz.html": "9ae1cec86f", "./p/pomiar/index.html": "7261d840af", "./p/pomiar/pojecia.html": "62caebe58e", "./p/pomiar/sprawdz.html": "40dc6cfb7c", "./p/pri-konw/index.html": "0a9ebe15d1", "./p/pri-konw/pojecia.html": "1b0c87672e", "./p/pri-konw/sprawdz.html": "52b6bb469e", "./p/pri-w/index.html": "04b3a8f27d", "./p/pri-w/pojecia.html": "02d3a5b353", "./p/pri-w/sprawdz.html": "5494df38c3", "./p/seksuologia/index.html": "5d350ea81f", "./p/seksuologia/pojecia.html": "a50228518b", "./p/seksuologia/sprawdz.html": "668c99f53f", "./p/wzor/index.html": "5cd72e28a0", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "d738ce8d84", "./p/wzor/pojecia.html": "f2d864a093", "./p/wzor/sprawdz.html": "d4cd8a0901", "./powtorka.html": "dbaab266b6", "./ustawienia.html": "72dca8b78c", "./zasoby/app.css": "5ce10279b5", "./zasoby/app.js": "e9b166b821", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "2e929502dc"};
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
