// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-2106cf294ca3';
const PLIKI = {"./archiwum.html": "ebb3d03cf7", "./index.html": "1273fc4ac6", "./jak-sie-uczyc.html": "7ccb4441b3", "./manifest.webmanifest": "0e0962304b", "./nowosci.html": "8638fb3d57", "./oznaczone.html": "77d507a68a", "./p/diagnoza/index.html": "933cc79017", "./p/diagnoza/pojecia.html": "706b09eaf0", "./p/diagnoza/sprawdz.html": "b3991df7fa", "./p/osobowosc-konw/bandura.html": "309784d55c", "./p/osobowosc-konw/cattell.html": "2994abcaeb", "./p/osobowosc-konw/dollard-miller.html": "5db0adeef6", "./p/osobowosc-konw/erikson.html": "7abe5088c6", "./p/osobowosc-konw/eysenck.html": "b1d929afa6", "./p/osobowosc-konw/freud.html": "d77afaa55e", "./p/osobowosc-konw/index.html": "1f674b9b31", "./p/osobowosc-konw/jung.html": "b44ed74ea1", "./p/osobowosc-konw/murray.html": "24dc7e3578", "./p/osobowosc-konw/pojecia.html": "39618fb927", "./p/osobowosc-konw/skinner.html": "d55c1dec3c", "./p/osobowosc-konw/sprawdz.html": "025af000a4", "./p/pomiar/index.html": "55d8479b99", "./p/pomiar/pojecia.html": "3f0f94b9d5", "./p/pomiar/sprawdz.html": "88b6f1c1cd", "./p/pri-konw/index.html": "d77b2e199f", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "fe8fea2464", "./p/pri-konw/inteligencja.html": "af7911364e", "./p/pri-konw/osobowosc.html": "a2bd38ba51", "./p/pri-konw/pojecia.html": "cd4b075f83", "./p/pri-konw/sprawdz.html": "b34b9a4341", "./p/pri-konw/stres.html": "b85890a0b4", "./p/pri-konw/temperament-u-doroslych.html": "fa7ea975ee", "./p/pri-konw/temperament-u-dzieci.html": "a1948ce9f7", "./p/pri-w/index.html": "8c861301e2", "./p/pri-w/pojecia.html": "b0321faebd", "./p/pri-w/sprawdz.html": "0704684811", "./p/seksuologia/index.html": "d79ebd534b", "./p/seksuologia/pojecia.html": "e67651923a", "./p/seksuologia/sprawdz.html": "f0cb7690d6", "./p/wzor/index.html": "c26603af84", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "68c67acca2", "./p/wzor/pojecia.html": "090205b858", "./p/wzor/sprawdz.html": "67d1f63cb3", "./powtorka.html": "00ad79bae0", "./szukaj.html": "f9a3609ec8", "./ustawienia.html": "e7a52ba77b", "./zasoby/app.css": "c379a565f8", "./zasoby/app.js": "3d568b51e9", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "cc76115fc9", "./": "1273fc4ac6"};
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
