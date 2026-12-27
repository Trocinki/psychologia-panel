// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-e9d671e85139';
const PLIKI = {"./archiwum.html": "9983c1ee89", "./index.html": "f37ee9fe36", "./jak-sie-uczyc.html": "a14fa8d5e1", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "5a92de8e12", "./oznaczone.html": "b2690adec8", "./p/diagnoza/index.html": "a99625cf63", "./p/diagnoza/pojecia.html": "83c628811c", "./p/diagnoza/sprawdz.html": "a0ed394c27", "./p/osobowosc-konw/bandura.html": "3c2b42886b", "./p/osobowosc-konw/cattell.html": "9d10fb83c1", "./p/osobowosc-konw/dollard-miller.html": "c58ddc7b83", "./p/osobowosc-konw/erikson.html": "6ebcc7c8dd", "./p/osobowosc-konw/eysenck.html": "125bc425ff", "./p/osobowosc-konw/freud.html": "dad05305c3", "./p/osobowosc-konw/index.html": "44b5bf0ccf", "./p/osobowosc-konw/jung.html": "ab85c7e986", "./p/osobowosc-konw/murray.html": "9458962de5", "./p/osobowosc-konw/pojecia.html": "eaa0e97ddf", "./p/osobowosc-konw/skinner.html": "6f7fff28fb", "./p/osobowosc-konw/sprawdz.html": "f150764b93", "./p/pomiar/index.html": "f7cb93739a", "./p/pomiar/pojecia.html": "57fa77275b", "./p/pomiar/sprawdz.html": "8dd2907061", "./p/pri-konw/index.html": "5101e65687", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "6d78b14eb0", "./p/pri-konw/inteligencja.html": "92226c049f", "./p/pri-konw/osobowosc.html": "186351c252", "./p/pri-konw/pojecia.html": "bbc0c0768a", "./p/pri-konw/sprawdz.html": "52692f2944", "./p/pri-konw/stres.html": "e6746cf754", "./p/pri-konw/temperament-u-doroslych.html": "6f13c1d2d1", "./p/pri-konw/temperament-u-dzieci.html": "d8fc3af89f", "./p/pri-w/index.html": "9a161f1ede", "./p/pri-w/pojecia.html": "585de0cd0e", "./p/pri-w/sprawdz.html": "2456fbd549", "./p/seksuologia/index.html": "b85c57fa98", "./p/seksuologia/pojecia.html": "a8afdbda68", "./p/seksuologia/sprawdz.html": "174b731c3b", "./p/wzor/index.html": "80b87b962e", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "52b511e272", "./p/wzor/pojecia.html": "9fa01c0df0", "./p/wzor/sprawdz.html": "0700f3c0e0", "./powtorka.html": "8123d615ed", "./szukaj.html": "0c71a36a11", "./ustawienia.html": "c2d44c5214", "./zasoby/app.css": "00cbdb4d89", "./zasoby/app.js": "4adf6b9da0", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "cc76115fc9", "./": "f37ee9fe36"};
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
