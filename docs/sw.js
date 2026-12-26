// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-32c1a2c29ed5';
const PLIKI = {"./archiwum.html": "51ff62ab5a", "./index.html": "99811f1ef7", "./jak-sie-uczyc.html": "717b3909c8", "./manifest.webmanifest": "92aab4964f", "./nowosci.html": "ac7142b0b6", "./oznaczone.html": "17462492b7", "./p/diagnoza/index.html": "22ebaf37fe", "./p/diagnoza/pojecia.html": "b839f7a476", "./p/diagnoza/sprawdz.html": "ad437f875e", "./p/osobowosc-konw/bandura.html": "1552357eeb", "./p/osobowosc-konw/cattell.html": "5e9d131892", "./p/osobowosc-konw/dollard-miller.html": "b88a299cdf", "./p/osobowosc-konw/erikson.html": "e78b24dd1d", "./p/osobowosc-konw/eysenck.html": "dfbacdfbed", "./p/osobowosc-konw/freud.html": "f4b72ba602", "./p/osobowosc-konw/index.html": "768e59ca75", "./p/osobowosc-konw/jung.html": "aec3499002", "./p/osobowosc-konw/murray.html": "95ba9ea754", "./p/osobowosc-konw/pojecia.html": "889e3b0842", "./p/osobowosc-konw/skinner.html": "4d292acb34", "./p/osobowosc-konw/sprawdz.html": "031f50c38b", "./p/pomiar/index.html": "be5bff3ba4", "./p/pomiar/pojecia.html": "66f02ac59b", "./p/pomiar/sprawdz.html": "d900a95feb", "./p/pri-konw/index.html": "8e58e389dc", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "79ee9348b6", "./p/pri-konw/inteligencja.html": "cd49e18b6a", "./p/pri-konw/osobowosc.html": "158fe73d13", "./p/pri-konw/pojecia.html": "8b178c1f56", "./p/pri-konw/sprawdz.html": "75a4a58776", "./p/pri-konw/stres.html": "f238c10bf2", "./p/pri-konw/temperament-u-doroslych.html": "2626c26901", "./p/pri-konw/temperament-u-dzieci.html": "102d0be026", "./p/pri-w/index.html": "aefe692456", "./p/pri-w/pojecia.html": "9e2604bfe1", "./p/pri-w/sprawdz.html": "b71732b9a9", "./p/seksuologia/index.html": "932e222d34", "./p/seksuologia/pojecia.html": "7bba20f0b2", "./p/seksuologia/sprawdz.html": "b4cd6a7932", "./p/wzor/index.html": "2afacfe5d7", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "8bbec7de5a", "./p/wzor/pojecia.html": "025fb5e661", "./p/wzor/sprawdz.html": "8032958495", "./powtorka.html": "c4d8fe50a6", "./szukaj.html": "7fc780be3f", "./ustawienia.html": "f8d76d20b3", "./zasoby/app.css": "c379a565f8", "./zasoby/app.js": "3d568b51e9", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "dda7fe508b", "./": "99811f1ef7"};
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
