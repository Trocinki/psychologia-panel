// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-5ccbc62cb293';
const PLIKI = {"./archiwum.html": "2c99e62ace", "./index.html": "da9aecc086", "./jak-sie-uczyc.html": "d03309718c", "./manifest.webmanifest": "92aab4964f", "./nowosci.html": "89c8f12873", "./oznaczone.html": "8cc4d45e69", "./p/diagnoza/index.html": "10ae47dd96", "./p/diagnoza/pojecia.html": "0d6a2cbde5", "./p/diagnoza/sprawdz.html": "5325c4fa4b", "./p/osobowosc-konw/bandura.html": "f7a23fd0c2", "./p/osobowosc-konw/cattell.html": "3d9702a1a5", "./p/osobowosc-konw/dollard-miller.html": "688b2ce693", "./p/osobowosc-konw/erikson.html": "f73484eaf8", "./p/osobowosc-konw/eysenck.html": "5c14aa8493", "./p/osobowosc-konw/freud.html": "e8b1ba77a4", "./p/osobowosc-konw/index.html": "eb0301eebd", "./p/osobowosc-konw/jung.html": "350929eebd", "./p/osobowosc-konw/murray.html": "ed31ba362d", "./p/osobowosc-konw/pojecia.html": "e079c33fcf", "./p/osobowosc-konw/skinner.html": "ff0e4489aa", "./p/osobowosc-konw/sprawdz.html": "6e806c5a88", "./p/pomiar/index.html": "a498d41b3d", "./p/pomiar/pojecia.html": "883ef73382", "./p/pomiar/sprawdz.html": "c4be06f762", "./p/pri-konw/index.html": "0462f0c086", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "7159da497f", "./p/pri-konw/inteligencja.html": "eda104fb42", "./p/pri-konw/osobowosc.html": "b22c54c925", "./p/pri-konw/pojecia.html": "dc7751061b", "./p/pri-konw/sprawdz.html": "f6e4cf75a1", "./p/pri-konw/stres.html": "1660957add", "./p/pri-konw/temperament-u-doroslych.html": "999ffa8b0a", "./p/pri-konw/temperament-u-dzieci.html": "06c5345f9e", "./p/pri-w/index.html": "02ab8933a0", "./p/pri-w/pojecia.html": "0dd867ffce", "./p/pri-w/sprawdz.html": "e4e9679a3e", "./p/seksuologia/index.html": "aa8d8f147b", "./p/seksuologia/pojecia.html": "02a86bd3f8", "./p/seksuologia/sprawdz.html": "c526d79160", "./p/wzor/index.html": "bbb4d9678c", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "22243498cb", "./p/wzor/pojecia.html": "445fc29971", "./p/wzor/sprawdz.html": "f33b24749a", "./powtorka.html": "718d5ef1f9", "./szukaj.html": "6bb2ce6c51", "./ustawienia.html": "e5a1f11c68", "./zasoby/app.css": "f03f74f643", "./zasoby/app.js": "2a9d508a8b", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "eac93cb6b3", "./": "da9aecc086"};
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
