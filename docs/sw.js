// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-7b912b2b0ad3';
const PLIKI = {"./archiwum.html": "9fa88a5784", "./index.html": "c89723ea29", "./jak-sie-uczyc.html": "0681f7a01b", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "13e88d71a1", "./oznaczone.html": "a920adfb12", "./p/diagnoza/index.html": "ed9839b0c9", "./p/diagnoza/pojecia.html": "00b81eeba0", "./p/diagnoza/sprawdz.html": "92a4c29c67", "./p/osobowosc-konw/bandura.html": "f31e79d00b", "./p/osobowosc-konw/cattell.html": "b7bf072036", "./p/osobowosc-konw/dollard-miller.html": "9ab987217a", "./p/osobowosc-konw/erikson.html": "016275ea2b", "./p/osobowosc-konw/eysenck.html": "3489e553b3", "./p/osobowosc-konw/freud.html": "636b4a4095", "./p/osobowosc-konw/index.html": "4c4c35c971", "./p/osobowosc-konw/jung.html": "c40668d521", "./p/osobowosc-konw/murray.html": "6ed47c0bfb", "./p/osobowosc-konw/pojecia.html": "e9e592fafc", "./p/osobowosc-konw/skinner.html": "521e625c05", "./p/osobowosc-konw/sprawdz.html": "07294fbe4f", "./p/pomiar/index.html": "7f3d240224", "./p/pomiar/pojecia.html": "2bc9eb22ea", "./p/pomiar/sprawdz.html": "eb203e9cc9", "./p/pri-konw/index.html": "7f8bda67f1", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "33a7d4b6e6", "./p/pri-konw/inteligencja.html": "1d14ef3892", "./p/pri-konw/osobowosc.html": "079090ddd7", "./p/pri-konw/pojecia.html": "246e231b2c", "./p/pri-konw/sprawdz.html": "fac7e015b5", "./p/pri-konw/stres.html": "f6412b1762", "./p/pri-konw/temperament-u-doroslych.html": "ecf1076b46", "./p/pri-konw/temperament-u-dzieci.html": "3d5e9d0bff", "./p/pri-w/index.html": "65ae135efd", "./p/pri-w/pojecia.html": "5ce52d03b5", "./p/pri-w/sprawdz.html": "4876877321", "./p/seksuologia/index.html": "6ba0c69611", "./p/seksuologia/pojecia.html": "c18f2cf2d6", "./p/seksuologia/sprawdz.html": "d6b61d0f1c", "./p/wzor/index.html": "b8ecb5114b", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "4606b65955", "./p/wzor/pojecia.html": "16079e76eb", "./p/wzor/sprawdz.html": "f685c440ae", "./powtorka.html": "9454966437", "./szukaj.html": "572fb1cc3f", "./ustawienia.html": "572a414830", "./zasoby/app.css": "c379a565f8", "./zasoby/app.js": "3d568b51e9", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "cc76115fc9", "./": "c89723ea29"};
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
