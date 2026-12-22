// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-e04a5a4489b5';
const PLIKI = {"./archiwum.html": "6351abc259", "./index.html": "8d1eb9e228", "./jak-sie-uczyc.html": "48a013fc3c", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "7d65938eca", "./oznaczone.html": "ddcf4dd2c5", "./p/diagnoza/index.html": "0b38652a19", "./p/diagnoza/pojecia.html": "51b88957de", "./p/diagnoza/sprawdz.html": "ff01671fac", "./p/osobowosc-konw/bandura.html": "c4a0e6b876", "./p/osobowosc-konw/cattell.html": "88bbcda601", "./p/osobowosc-konw/dollard-miller.html": "3960ddea88", "./p/osobowosc-konw/erikson.html": "5e0fe6c05b", "./p/osobowosc-konw/eysenck.html": "c5c830f0b7", "./p/osobowosc-konw/freud.html": "5a0fa326fe", "./p/osobowosc-konw/index.html": "df44824ea5", "./p/osobowosc-konw/jung.html": "eb4478a7e3", "./p/osobowosc-konw/murray.html": "4ac9471612", "./p/osobowosc-konw/pojecia.html": "99f3a645e5", "./p/osobowosc-konw/sprawdz.html": "345101bf2e", "./p/pomiar/index.html": "9b3a258aa9", "./p/pomiar/pojecia.html": "4d1da3bb70", "./p/pomiar/sprawdz.html": "0c6ddfcc4c", "./p/pri-konw/index.html": "cce9e8d292", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "d66facec41", "./p/pri-konw/inteligencja.html": "55917e30f4", "./p/pri-konw/osobowosc.html": "6a7d081d34", "./p/pri-konw/pojecia.html": "2756af5318", "./p/pri-konw/sprawdz.html": "f9a597ae67", "./p/pri-konw/stres.html": "d6a44f7b91", "./p/pri-konw/temperament-u-doroslych.html": "6790a70f91", "./p/pri-konw/temperament-u-dzieci.html": "e3ee77d8df", "./p/pri-w/index.html": "e20d08cbcd", "./p/pri-w/pojecia.html": "5d2d86b162", "./p/pri-w/sprawdz.html": "001e7fb935", "./p/seksuologia/index.html": "74c072c9b6", "./p/seksuologia/pojecia.html": "7ef456c669", "./p/seksuologia/sprawdz.html": "a88bc72f51", "./p/wzor/index.html": "6d99e5ac75", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "fbe5ce666e", "./p/wzor/pojecia.html": "3f0ee77314", "./p/wzor/sprawdz.html": "43e0022508", "./powtorka.html": "b3818c15ed", "./ustawienia.html": "56b3359b29", "./zasoby/app.css": "599df44bed", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "8d1eb9e228"};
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
