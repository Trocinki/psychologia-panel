// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-84c8a3898522';
const PLIKI = {"./archiwum.html": "07c1f6535d", "./index.html": "7dba62903f", "./jak-sie-uczyc.html": "6eb3a74d94", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "1e9f1c138b", "./oznaczone.html": "f80a42b17f", "./p/diagnoza/index.html": "00822bd808", "./p/diagnoza/pojecia.html": "fc38294b2a", "./p/diagnoza/sprawdz.html": "758e8e8e0c", "./p/osobowosc-konw/bandura.html": "5bf3fcb3df", "./p/osobowosc-konw/cattell.html": "e742ad3f3c", "./p/osobowosc-konw/dollard-miller.html": "a4c8fda33e", "./p/osobowosc-konw/erikson.html": "e340962db6", "./p/osobowosc-konw/eysenck.html": "3e1391d9c9", "./p/osobowosc-konw/freud.html": "30db066794", "./p/osobowosc-konw/index.html": "83287dad1d", "./p/osobowosc-konw/jung.html": "aece53edc9", "./p/osobowosc-konw/murray.html": "9606cd5589", "./p/osobowosc-konw/pojecia.html": "fd92375d15", "./p/osobowosc-konw/skinner.html": "98277c07f9", "./p/osobowosc-konw/sprawdz.html": "ea738fa566", "./p/pomiar/index.html": "b1c67c970e", "./p/pomiar/pojecia.html": "ada0612d6b", "./p/pomiar/sprawdz.html": "1243cfddfb", "./p/pri-konw/index.html": "e5e9632a8c", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "33308f9f85", "./p/pri-konw/inteligencja.html": "d35b5c003c", "./p/pri-konw/osobowosc.html": "67b24026e1", "./p/pri-konw/pojecia.html": "fc6108ddce", "./p/pri-konw/sprawdz.html": "65236371a4", "./p/pri-konw/stres.html": "b130aa6d13", "./p/pri-konw/temperament-u-doroslych.html": "e062b0c1de", "./p/pri-konw/temperament-u-dzieci.html": "b3764187f6", "./p/pri-w/index.html": "638d673c91", "./p/pri-w/pojecia.html": "2946f14181", "./p/pri-w/sprawdz.html": "c8b176a4f3", "./p/seksuologia/index.html": "cd414c4bed", "./p/seksuologia/pojecia.html": "39fd043d4b", "./p/seksuologia/sprawdz.html": "dc82522b11", "./p/wzor/index.html": "e945ce9475", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "7b93bb69d5", "./p/wzor/pojecia.html": "e08363ecfe", "./p/wzor/sprawdz.html": "3965166e1a", "./powtorka.html": "48e8626b2e", "./szukaj.html": "2b626ff57e", "./ustawienia.html": "6df9c52c06", "./zasoby/app.css": "a09540528c", "./zasoby/app.js": "6ad0a286f5", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "cc76115fc9", "./": "7dba62903f"};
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
