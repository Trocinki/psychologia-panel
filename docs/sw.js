// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-71798f07dee1';
const PLIKI = {"./archiwum.html": "90403b73c1", "./index.html": "9f55b8a14d", "./jak-sie-uczyc.html": "1b9b6a518d", "./manifest.webmanifest": "92aab4964f", "./nowosci.html": "ef87261baa", "./oznaczone.html": "d8eff1d197", "./p/diagnoza/index.html": "5ec3064087", "./p/diagnoza/pojecia.html": "8045200685", "./p/diagnoza/sprawdz.html": "1ced0ba753", "./p/osobowosc-konw/bandura.html": "b344122ed5", "./p/osobowosc-konw/cattell.html": "e8b75c2398", "./p/osobowosc-konw/dollard-miller.html": "8747d66646", "./p/osobowosc-konw/erikson.html": "84e49148ae", "./p/osobowosc-konw/eysenck.html": "31ef201158", "./p/osobowosc-konw/freud.html": "09678e1d0e", "./p/osobowosc-konw/index.html": "244c2ed990", "./p/osobowosc-konw/jung.html": "9228d9f8a3", "./p/osobowosc-konw/murray.html": "d9ba275096", "./p/osobowosc-konw/pojecia.html": "66b1cbc4c8", "./p/osobowosc-konw/skinner.html": "2664de74a8", "./p/osobowosc-konw/sprawdz.html": "c53c46ab1d", "./p/pomiar/index.html": "c1f4559154", "./p/pomiar/pojecia.html": "978b1edb50", "./p/pomiar/sprawdz.html": "4bc2baea1c", "./p/pri-konw/index.html": "bddf3a122e", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "d3b5552f08", "./p/pri-konw/inteligencja.html": "b6eaae5d8d", "./p/pri-konw/osobowosc.html": "55d55946f5", "./p/pri-konw/pojecia.html": "9c1fe57239", "./p/pri-konw/sprawdz.html": "7f50426266", "./p/pri-konw/stres.html": "ebbacb23cc", "./p/pri-konw/temperament-u-doroslych.html": "4d6d44aba7", "./p/pri-konw/temperament-u-dzieci.html": "9daf2584ef", "./p/pri-w/index.html": "144ef2098a", "./p/pri-w/pojecia.html": "0101386160", "./p/pri-w/sprawdz.html": "892b934593", "./p/seksuologia/index.html": "d4b43c3df2", "./p/seksuologia/pojecia.html": "fac1c6cd14", "./p/seksuologia/sprawdz.html": "c7ec5f7d14", "./p/wzor/index.html": "43eea019e8", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "2f8d1174d0", "./p/wzor/pojecia.html": "401d3393de", "./p/wzor/sprawdz.html": "9bebebc1b6", "./powtorka.html": "5134b204cd", "./szukaj.html": "0aafbf1183", "./ustawienia.html": "f8d9e7ca1b", "./zasoby/app.css": "2df12f2a2e", "./zasoby/app.js": "b50184956e", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "09fe3468ae", "./": "9f55b8a14d"};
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
