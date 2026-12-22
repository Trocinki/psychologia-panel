// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-4f388a8c2f3b';
const PLIKI = {"./archiwum.html": "a010b4fdc4", "./index.html": "10c95f4405", "./jak-sie-uczyc.html": "56fe2e36da", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "64eeeb422f", "./oznaczone.html": "df18ffcf57", "./p/diagnoza/index.html": "239f091296", "./p/diagnoza/pojecia.html": "dd518f8a26", "./p/diagnoza/sprawdz.html": "0b491c1ed0", "./p/osobowosc-konw/bandura.html": "c11f602be6", "./p/osobowosc-konw/cattell.html": "b45c8819a8", "./p/osobowosc-konw/dollard-miller.html": "24a5949048", "./p/osobowosc-konw/erikson.html": "17bb937ead", "./p/osobowosc-konw/eysenck.html": "a787ce1336", "./p/osobowosc-konw/freud.html": "55eba569e0", "./p/osobowosc-konw/index.html": "a2ca264920", "./p/osobowosc-konw/jung.html": "c6a8117254", "./p/osobowosc-konw/murray.html": "c3ce43c35c", "./p/osobowosc-konw/pojecia.html": "ce9ceb9398", "./p/osobowosc-konw/skinner.html": "ce79b87ebb", "./p/osobowosc-konw/sprawdz.html": "7c80d3c792", "./p/pomiar/index.html": "c8424b37cc", "./p/pomiar/pojecia.html": "69a7845551", "./p/pomiar/sprawdz.html": "2d67f859dd", "./p/pri-konw/index.html": "dc70ef4344", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "f2b92f4efb", "./p/pri-konw/inteligencja.html": "fd1688b268", "./p/pri-konw/osobowosc.html": "ae1c251414", "./p/pri-konw/pojecia.html": "e6b8e61c11", "./p/pri-konw/sprawdz.html": "028fe34edb", "./p/pri-konw/stres.html": "297ce6790d", "./p/pri-konw/temperament-u-doroslych.html": "e6ba077ab7", "./p/pri-konw/temperament-u-dzieci.html": "9ff8ef3748", "./p/pri-w/index.html": "43f1f801ab", "./p/pri-w/pojecia.html": "a2648949d1", "./p/pri-w/sprawdz.html": "f5a041966a", "./p/seksuologia/index.html": "56eeb02291", "./p/seksuologia/pojecia.html": "49734e2f69", "./p/seksuologia/sprawdz.html": "4fb93c7941", "./p/wzor/index.html": "e33702b1d4", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "606a58ddf2", "./p/wzor/pojecia.html": "e2d07695b3", "./p/wzor/sprawdz.html": "f01d4fd338", "./powtorka.html": "ea201cbef9", "./ustawienia.html": "27b4009b55", "./zasoby/app.css": "65107c7a46", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "10c95f4405"};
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
