// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-2ebbfd4c36ef';
const PLIKI = {"./archiwum.html": "8265675f66", "./index.html": "c7387cb2c1", "./jak-sie-uczyc.html": "6f731553e4", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "008136b818", "./oznaczone.html": "a2927a6551", "./p/diagnoza/index.html": "be31e6991c", "./p/diagnoza/pojecia.html": "dc28b60f12", "./p/diagnoza/sprawdz.html": "c8ad33a437", "./p/osobowosc-konw/bandura.html": "699b78cb2b", "./p/osobowosc-konw/cattell.html": "79e9534f9c", "./p/osobowosc-konw/dollard-miller.html": "75ef0735ee", "./p/osobowosc-konw/erikson.html": "71c7a61ccd", "./p/osobowosc-konw/eysenck.html": "3adf9d114f", "./p/osobowosc-konw/freud.html": "f5b2e9c78d", "./p/osobowosc-konw/index.html": "bc086d03af", "./p/osobowosc-konw/jung.html": "2b79f287ca", "./p/osobowosc-konw/murray.html": "fd5b2b4656", "./p/osobowosc-konw/pojecia.html": "2ba789a889", "./p/osobowosc-konw/sprawdz.html": "89a3dc0d54", "./p/pomiar/index.html": "7dbed40728", "./p/pomiar/pojecia.html": "f57d20bd3a", "./p/pomiar/sprawdz.html": "b1274be9fb", "./p/pri-konw/index.html": "3e1feaff86", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "67d03ffbea", "./p/pri-konw/inteligencja.html": "fe229a7870", "./p/pri-konw/osobowosc.html": "b2ed7ef63c", "./p/pri-konw/pojecia.html": "8d0b12f453", "./p/pri-konw/sprawdz.html": "f8448bbc9e", "./p/pri-konw/stres.html": "a1a049b382", "./p/pri-konw/temperament-u-doroslych.html": "fc480b7bcf", "./p/pri-konw/temperament-u-dzieci.html": "51dc908aee", "./p/pri-w/index.html": "5c2db7d777", "./p/pri-w/pojecia.html": "a0ffa0d0c9", "./p/pri-w/sprawdz.html": "e22d11beb1", "./p/seksuologia/index.html": "ca53385e4a", "./p/seksuologia/pojecia.html": "6b9375c3f8", "./p/seksuologia/sprawdz.html": "b6102bfa9d", "./p/wzor/index.html": "4baaa7fa78", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "14a5cb1ce0", "./p/wzor/pojecia.html": "2a984aa5f9", "./p/wzor/sprawdz.html": "e39aaf9dc2", "./powtorka.html": "41e1a653f1", "./ustawienia.html": "54da0e0641", "./zasoby/app.css": "02a164fbd7", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "6d2ffb23fc", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/fonty/lexend-normal-latin-ext.woff2": "b5d815d420", "./zasoby/fonty/lexend-normal-latin.woff2": "b7e7538f59", "./zasoby/fonty/manrope-normal-latin-ext.woff2": "2f73351190", "./zasoby/fonty/manrope-normal-latin.woff2": "8c2def024c", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "c7387cb2c1"};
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
