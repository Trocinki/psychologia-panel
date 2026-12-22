// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-434434a29431';
const PLIKI = {"./archiwum.html": "90b3bad6d7", "./index.html": "ae350c2266", "./jak-sie-uczyc.html": "8ccdf0f674", "./manifest.webmanifest": "92aab4964f", "./nowosci.html": "ead0ced4eb", "./oznaczone.html": "744a45ff2d", "./p/diagnoza/index.html": "28d98a1145", "./p/diagnoza/pojecia.html": "c1c4d98e51", "./p/diagnoza/sprawdz.html": "44ecfacda9", "./p/osobowosc-konw/bandura.html": "11038ea4c9", "./p/osobowosc-konw/cattell.html": "c0d3092a48", "./p/osobowosc-konw/dollard-miller.html": "f457142778", "./p/osobowosc-konw/erikson.html": "a42f64e4ce", "./p/osobowosc-konw/eysenck.html": "10d2491e2e", "./p/osobowosc-konw/freud.html": "5ac3535599", "./p/osobowosc-konw/index.html": "265d918a7e", "./p/osobowosc-konw/jung.html": "c46043ff71", "./p/osobowosc-konw/murray.html": "53a769f8f6", "./p/osobowosc-konw/pojecia.html": "54d5b83ff3", "./p/osobowosc-konw/skinner.html": "d98ee56116", "./p/osobowosc-konw/sprawdz.html": "cdff80ddfc", "./p/pomiar/index.html": "1fff116e9a", "./p/pomiar/pojecia.html": "4808bc073d", "./p/pomiar/sprawdz.html": "5f1ef288b7", "./p/pri-konw/index.html": "9cd5b468df", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "4f66553918", "./p/pri-konw/inteligencja.html": "4e08082320", "./p/pri-konw/osobowosc.html": "46cf870b44", "./p/pri-konw/pojecia.html": "cf4c7ff13b", "./p/pri-konw/sprawdz.html": "dcfd1d5e67", "./p/pri-konw/stres.html": "6e5b4a8a9f", "./p/pri-konw/temperament-u-doroslych.html": "e929a4cb4f", "./p/pri-konw/temperament-u-dzieci.html": "59162052f5", "./p/pri-w/index.html": "445cbede31", "./p/pri-w/pojecia.html": "4685d25948", "./p/pri-w/sprawdz.html": "311ef1e30d", "./p/seksuologia/index.html": "c51b742c6e", "./p/seksuologia/pojecia.html": "50547effe6", "./p/seksuologia/sprawdz.html": "0cac1d7476", "./p/wzor/index.html": "e42457e106", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "2cdfd1e5d9", "./p/wzor/pojecia.html": "33f8fef5f8", "./p/wzor/sprawdz.html": "32e86dea5f", "./powtorka.html": "b2d02f9a27", "./szukaj.html": "690b2dd488", "./ustawienia.html": "372f1a9bbd", "./zasoby/app.css": "f03f74f643", "./zasoby/app.js": "75dec96759", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "eac93cb6b3", "./": "ae350c2266"};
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
