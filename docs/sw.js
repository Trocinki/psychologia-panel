// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-da8865f4cf34';
const PLIKI = {"./archiwum.html": "11e388de45", "./index.html": "177dcfff96", "./jak-sie-uczyc.html": "a302c9bccc", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "db0cae4bc9", "./oznaczone.html": "e127cc521d", "./p/diagnoza/index.html": "70208076a8", "./p/diagnoza/pojecia.html": "ab19223623", "./p/diagnoza/sprawdz.html": "0de301bf08", "./p/osobowosc-konw/bandura.html": "e6e911bdc1", "./p/osobowosc-konw/cattell.html": "494ae76952", "./p/osobowosc-konw/dollard-miller.html": "92d0540d12", "./p/osobowosc-konw/erikson.html": "393b9bf1f1", "./p/osobowosc-konw/eysenck.html": "cb3c8d2bdf", "./p/osobowosc-konw/freud.html": "2377a0e34b", "./p/osobowosc-konw/index.html": "9bb8069ce6", "./p/osobowosc-konw/jung.html": "1d7619fc76", "./p/osobowosc-konw/murray.html": "754b345502", "./p/osobowosc-konw/pojecia.html": "cacf78c627", "./p/osobowosc-konw/skinner.html": "bb2b34d2f6", "./p/osobowosc-konw/sprawdz.html": "46e4449048", "./p/pomiar/index.html": "2b41eb5161", "./p/pomiar/pojecia.html": "fcf99f6eb1", "./p/pomiar/sprawdz.html": "3e0733e795", "./p/pri-konw/index.html": "cdbac38f32", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "3ba37d668f", "./p/pri-konw/inteligencja.html": "06e3ecbe77", "./p/pri-konw/osobowosc.html": "3b99237d08", "./p/pri-konw/pojecia.html": "7da54eb2bb", "./p/pri-konw/sprawdz.html": "59bb79cf7f", "./p/pri-konw/stres.html": "16e8801e81", "./p/pri-konw/temperament-u-doroslych.html": "f4d566aa79", "./p/pri-konw/temperament-u-dzieci.html": "5f7246a7b0", "./p/pri-w/index.html": "045cc3b3a8", "./p/pri-w/pojecia.html": "e126934234", "./p/pri-w/sprawdz.html": "bb22efb69b", "./p/seksuologia/index.html": "2bfa215418", "./p/seksuologia/pojecia.html": "86f663b752", "./p/seksuologia/sprawdz.html": "901e3d66fb", "./p/wzor/index.html": "76f85a02dc", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "a1660bfe3f", "./p/wzor/pojecia.html": "79e0f9a180", "./p/wzor/sprawdz.html": "ece59aea12", "./powtorka.html": "0d4852a785", "./ustawienia.html": "ca3d6ab6eb", "./zasoby/app.css": "1ba0cf9287", "./zasoby/app.js": "fcf7b95b58", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "177dcfff96"};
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
