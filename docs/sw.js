// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-474e6f6da055';
const PLIKI = {"./archiwum.html": "b476e218c8", "./index.html": "32b7b95d88", "./jak-sie-uczyc.html": "8b40781427", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "e7ff8e6c9a", "./oznaczone.html": "018193b80c", "./p/diagnoza/index.html": "43c5d56f20", "./p/diagnoza/pojecia.html": "28f83fc5be", "./p/diagnoza/sprawdz.html": "07744475c9", "./p/osobowosc-konw/bandura.html": "dbec7f64d7", "./p/osobowosc-konw/cattell.html": "2c36763c61", "./p/osobowosc-konw/dollard-miller.html": "1667fe1481", "./p/osobowosc-konw/erikson.html": "9b25dbff4c", "./p/osobowosc-konw/eysenck.html": "27d4ca064b", "./p/osobowosc-konw/freud.html": "4be95eb5c9", "./p/osobowosc-konw/index.html": "4cca6062be", "./p/osobowosc-konw/jung.html": "d2202c92f5", "./p/osobowosc-konw/murray.html": "d856eda9c5", "./p/osobowosc-konw/pojecia.html": "548b74b47b", "./p/osobowosc-konw/skinner.html": "1662831f61", "./p/osobowosc-konw/sprawdz.html": "17d6e93b18", "./p/pomiar/index.html": "c69e0ef079", "./p/pomiar/pojecia.html": "79b08e3ecc", "./p/pomiar/sprawdz.html": "030ad0916d", "./p/pri-konw/index.html": "a1809ef911", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "b0649f8e06", "./p/pri-konw/inteligencja.html": "7384ca00d0", "./p/pri-konw/osobowosc.html": "e321041616", "./p/pri-konw/pojecia.html": "9d3043ac87", "./p/pri-konw/sprawdz.html": "7eac90edd1", "./p/pri-konw/stres.html": "1f65f9a65c", "./p/pri-konw/temperament-u-doroslych.html": "746cf3e11f", "./p/pri-konw/temperament-u-dzieci.html": "7651d28bd7", "./p/pri-w/index.html": "fdf630face", "./p/pri-w/pojecia.html": "184cc4c5eb", "./p/pri-w/sprawdz.html": "9157a3d797", "./p/seksuologia/index.html": "a1b7dcbd75", "./p/seksuologia/pojecia.html": "c6f10c6322", "./p/seksuologia/sprawdz.html": "9fb9f73e45", "./p/wzor/index.html": "199e437d1d", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "1c10572258", "./p/wzor/pojecia.html": "0922171f8b", "./p/wzor/sprawdz.html": "4f9c82a787", "./powtorka.html": "5d0e477b1f", "./szukaj.html": "33eae74722", "./ustawienia.html": "9e68eb4155", "./zasoby/app.css": "4b7736704d", "./zasoby/app.js": "fe2e748ea4", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "eac93cb6b3", "./": "32b7b95d88"};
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
