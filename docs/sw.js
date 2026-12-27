// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-16d319685a58';
const PLIKI = {"./archiwum.html": "99eb4ab058", "./index.html": "9c50ecc9a5", "./jak-sie-uczyc.html": "88707c8d24", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "014555a8fc", "./oznaczone.html": "df6143cc38", "./p/diagnoza/index.html": "217cabc3f5", "./p/diagnoza/pojecia.html": "a42fc0528a", "./p/diagnoza/sprawdz.html": "d4340802d5", "./p/osobowosc-konw/bandura.html": "3c691c0df5", "./p/osobowosc-konw/cattell.html": "2ca7e0e937", "./p/osobowosc-konw/dollard-miller.html": "a93bcd7484", "./p/osobowosc-konw/erikson.html": "5d0992b36e", "./p/osobowosc-konw/eysenck.html": "4bb85c7746", "./p/osobowosc-konw/freud.html": "a7a977b4ab", "./p/osobowosc-konw/index.html": "5e974bd9df", "./p/osobowosc-konw/jung.html": "6c0bab2c6e", "./p/osobowosc-konw/murray.html": "a10594b713", "./p/osobowosc-konw/pojecia.html": "0b44fb1c84", "./p/osobowosc-konw/skinner.html": "36805bb103", "./p/osobowosc-konw/sprawdz.html": "91615aab4d", "./p/pomiar/index.html": "73d38f474a", "./p/pomiar/pojecia.html": "6ef79620c8", "./p/pomiar/sprawdz.html": "04acc176c3", "./p/pri-konw/index.html": "b22c7d6f37", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "441c3c4fb9", "./p/pri-konw/inteligencja.html": "b686b07ce5", "./p/pri-konw/osobowosc.html": "920651ef25", "./p/pri-konw/pojecia.html": "7cf10429be", "./p/pri-konw/sprawdz.html": "b99d357387", "./p/pri-konw/stres.html": "f4681869f6", "./p/pri-konw/temperament-u-doroslych.html": "e1425e4e07", "./p/pri-konw/temperament-u-dzieci.html": "46dfd7c667", "./p/pri-w/index.html": "45de89aa42", "./p/pri-w/pojecia.html": "8f7a9c7586", "./p/pri-w/sprawdz.html": "c77ed065e2", "./p/seksuologia/index.html": "615c29cb0c", "./p/seksuologia/pojecia.html": "d33664caf4", "./p/seksuologia/sprawdz.html": "bebfdea392", "./p/wzor/index.html": "1663d8b7a8", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "22f19fd800", "./p/wzor/pojecia.html": "603671eaf6", "./p/wzor/sprawdz.html": "59fd19e1d9", "./powtorka.html": "445a1815f6", "./szukaj.html": "210f92de53", "./ustawienia.html": "18203096bc", "./zasoby/app.css": "c3eee73f36", "./zasoby/app.js": "6ad0a286f5", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "792ebee8f0", "./": "9c50ecc9a5"};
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
