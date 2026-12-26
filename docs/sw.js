// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-86832b13d5d9';
const PLIKI = {"./archiwum.html": "4d809e6ad2", "./index.html": "00a780b8b4", "./jak-sie-uczyc.html": "39c7d46bb2", "./manifest.webmanifest": "92aab4964f", "./nowosci.html": "c5c4d3d222", "./oznaczone.html": "f0d8f49dc9", "./p/diagnoza/index.html": "b56bcf61c4", "./p/diagnoza/pojecia.html": "20fcd6a9aa", "./p/diagnoza/sprawdz.html": "daf87fcd78", "./p/osobowosc-konw/bandura.html": "10273484aa", "./p/osobowosc-konw/cattell.html": "c4d3cda525", "./p/osobowosc-konw/dollard-miller.html": "2b7798e4fd", "./p/osobowosc-konw/erikson.html": "0209b685d7", "./p/osobowosc-konw/eysenck.html": "f5b2dcc74f", "./p/osobowosc-konw/freud.html": "b884f18a51", "./p/osobowosc-konw/index.html": "753d5e1919", "./p/osobowosc-konw/jung.html": "cfb24c72cb", "./p/osobowosc-konw/murray.html": "1ed92f4474", "./p/osobowosc-konw/pojecia.html": "bfd497609b", "./p/osobowosc-konw/skinner.html": "af1945e32b", "./p/osobowosc-konw/sprawdz.html": "158f8e69af", "./p/pomiar/index.html": "cc4ce6cfb6", "./p/pomiar/pojecia.html": "a69f279277", "./p/pomiar/sprawdz.html": "cfd09fd729", "./p/pri-konw/index.html": "26660399bb", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "2cdf900c0d", "./p/pri-konw/inteligencja.html": "4e4684ca54", "./p/pri-konw/osobowosc.html": "fd46af4a20", "./p/pri-konw/pojecia.html": "18677e24fd", "./p/pri-konw/sprawdz.html": "a54bf149c2", "./p/pri-konw/stres.html": "2d03282ec0", "./p/pri-konw/temperament-u-doroslych.html": "0c8c868033", "./p/pri-konw/temperament-u-dzieci.html": "a3cd701a68", "./p/pri-w/index.html": "f4cd6c88bd", "./p/pri-w/pojecia.html": "2ec09b4254", "./p/pri-w/sprawdz.html": "31e3f44def", "./p/seksuologia/index.html": "e3a674083a", "./p/seksuologia/pojecia.html": "91031db75c", "./p/seksuologia/sprawdz.html": "c464e4612a", "./p/wzor/index.html": "a098fd887b", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "ddedffc016", "./p/wzor/pojecia.html": "18bbba019d", "./p/wzor/sprawdz.html": "a1f59f22a5", "./powtorka.html": "708d48c518", "./szukaj.html": "062b974502", "./ustawienia.html": "29c842074a", "./zasoby/app.css": "c379a565f8", "./zasoby/app.js": "bde531ac48", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "be9e8da36c", "./": "00a780b8b4"};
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
