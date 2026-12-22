// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-4e45322b18f6';
const PLIKI = {"./archiwum.html": "b1693963fb", "./index.html": "82680ed880", "./jak-sie-uczyc.html": "0ed750f864", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "c7fb52ee36", "./oznaczone.html": "927777c219", "./p/diagnoza/index.html": "a074e01403", "./p/diagnoza/pojecia.html": "af97e7ffb9", "./p/diagnoza/sprawdz.html": "7f3da21ca0", "./p/osobowosc-konw/bandura.html": "c1d4517a26", "./p/osobowosc-konw/cattell.html": "b89b582659", "./p/osobowosc-konw/dollard-miller.html": "5649776e50", "./p/osobowosc-konw/erikson.html": "e3714cff50", "./p/osobowosc-konw/eysenck.html": "cd920e92c2", "./p/osobowosc-konw/freud.html": "2b326f2a53", "./p/osobowosc-konw/index.html": "2d5e7f6bef", "./p/osobowosc-konw/jung.html": "73254fabf2", "./p/osobowosc-konw/murray.html": "61f84e18ba", "./p/osobowosc-konw/pojecia.html": "de2205dc49", "./p/osobowosc-konw/skinner.html": "fccd318b11", "./p/osobowosc-konw/sprawdz.html": "704c994864", "./p/pomiar/index.html": "abf30565ef", "./p/pomiar/pojecia.html": "1f8cd7bc05", "./p/pomiar/sprawdz.html": "5a29d897ba", "./p/pri-konw/index.html": "868b8b65cd", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "11e9376614", "./p/pri-konw/inteligencja.html": "d14e897302", "./p/pri-konw/osobowosc.html": "0584031057", "./p/pri-konw/pojecia.html": "cdd79010c5", "./p/pri-konw/sprawdz.html": "66bba09747", "./p/pri-konw/stres.html": "478d1d278d", "./p/pri-konw/temperament-u-doroslych.html": "21a20acdb6", "./p/pri-konw/temperament-u-dzieci.html": "34f1a3d1ef", "./p/pri-w/index.html": "83d1fa92c0", "./p/pri-w/pojecia.html": "27c31e5952", "./p/pri-w/sprawdz.html": "3dab82ddef", "./p/seksuologia/index.html": "5cd2ceeeae", "./p/seksuologia/pojecia.html": "ff1c2c36dc", "./p/seksuologia/sprawdz.html": "a43516cb77", "./p/wzor/index.html": "1a1f477a99", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "961ab7c0e7", "./p/wzor/pojecia.html": "8f6bff40fd", "./p/wzor/sprawdz.html": "b6f82700b5", "./powtorka.html": "9674e42ab3", "./ustawienia.html": "0b425f3850", "./zasoby/app.css": "981f9d06ec", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "82680ed880"};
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
