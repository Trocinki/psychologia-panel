// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-0626e00b6f48';
const PLIKI = {"./archiwum.html": "051bd8cf5c", "./index.html": "df5de282a1", "./jak-sie-uczyc.html": "7263eb84f8", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "908a397d58", "./oznaczone.html": "0680de383b", "./p/diagnoza/index.html": "5d62cdd737", "./p/diagnoza/pojecia.html": "31206f17bc", "./p/diagnoza/sprawdz.html": "0c6eb5bd85", "./p/osobowosc-konw/cattell.html": "5126475769", "./p/osobowosc-konw/dollard-miller.html": "4a3be0d4d6", "./p/osobowosc-konw/erikson.html": "83de580901", "./p/osobowosc-konw/eysenck.html": "72924e778b", "./p/osobowosc-konw/freud.html": "371c598c9c", "./p/osobowosc-konw/index.html": "c4a1ab4053", "./p/osobowosc-konw/jung.html": "eaeb6c2299", "./p/osobowosc-konw/murray.html": "3aeeb32e72", "./p/osobowosc-konw/pojecia.html": "8a28828b22", "./p/osobowosc-konw/sprawdz.html": "b4abbded5f", "./p/pomiar/index.html": "f183dc4853", "./p/pomiar/pojecia.html": "8f39611ae8", "./p/pomiar/sprawdz.html": "b0c5fd646d", "./p/pri-konw/index.html": "55c8393e7f", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "18d88aec9d", "./p/pri-konw/inteligencja.html": "f7b965f1d5", "./p/pri-konw/osobowosc.html": "2b49bc74db", "./p/pri-konw/pojecia.html": "23c66b7eb5", "./p/pri-konw/sprawdz.html": "e4b30abb0c", "./p/pri-konw/stres.html": "f752b6a414", "./p/pri-konw/temperament-u-doroslych.html": "f9bd9b57e7", "./p/pri-konw/temperament-u-dzieci.html": "c419ec0c98", "./p/pri-w/index.html": "75e425629a", "./p/pri-w/pojecia.html": "3fe81a2718", "./p/pri-w/sprawdz.html": "baf8944f49", "./p/seksuologia/index.html": "ff2b7b0baf", "./p/seksuologia/pojecia.html": "0a8aaecb22", "./p/seksuologia/sprawdz.html": "a36b6943e9", "./p/wzor/index.html": "a073705f2c", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "f3e48a8555", "./p/wzor/pojecia.html": "03b24d6d6e", "./p/wzor/sprawdz.html": "78c13b7977", "./powtorka.html": "32b76a6f11", "./ustawienia.html": "d051f764db", "./zasoby/app.css": "efacdf1686", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "df5de282a1"};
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
