// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-6c3d05c682e1';
const PLIKI = {"./archiwum.html": "51c16adbc8", "./index.html": "4f0b9a9e70", "./jak-sie-uczyc.html": "88d51e8871", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "7c89bfbc7c", "./oznaczone.html": "1c715f6738", "./p/diagnoza/index.html": "6a48a12c02", "./p/diagnoza/pojecia.html": "de2ce8d328", "./p/diagnoza/sprawdz.html": "f8066e7f8d", "./p/osobowosc-konw/bandura.html": "46b2fc0db9", "./p/osobowosc-konw/cattell.html": "99949c26e7", "./p/osobowosc-konw/dollard-miller.html": "0d9f4a055a", "./p/osobowosc-konw/erikson.html": "e7742eb2c5", "./p/osobowosc-konw/eysenck.html": "35952e147a", "./p/osobowosc-konw/freud.html": "3d59b29e12", "./p/osobowosc-konw/index.html": "ac728c4918", "./p/osobowosc-konw/jung.html": "667d7f2325", "./p/osobowosc-konw/murray.html": "1f4e521c5c", "./p/osobowosc-konw/pojecia.html": "228eba729f", "./p/osobowosc-konw/skinner.html": "eb6acd3f40", "./p/osobowosc-konw/sprawdz.html": "7174e08ba0", "./p/pomiar/index.html": "44b90b3d17", "./p/pomiar/pojecia.html": "8cdf6d5bf9", "./p/pomiar/sprawdz.html": "bc3eb194ae", "./p/pri-konw/index.html": "ab3b8abda6", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "1193ac957f", "./p/pri-konw/inteligencja.html": "f9b575b86a", "./p/pri-konw/osobowosc.html": "eb7d07b991", "./p/pri-konw/pojecia.html": "2b8fa8ebd5", "./p/pri-konw/sprawdz.html": "f93204c3ab", "./p/pri-konw/stres.html": "f94af4d3e2", "./p/pri-konw/temperament-u-doroslych.html": "5b45dda529", "./p/pri-konw/temperament-u-dzieci.html": "db9c4b3f1e", "./p/pri-w/index.html": "131720b446", "./p/pri-w/pojecia.html": "efc3e5ce06", "./p/pri-w/sprawdz.html": "d2f3e89d9c", "./p/seksuologia/index.html": "dd819d4f89", "./p/seksuologia/pojecia.html": "ce3ed3ede4", "./p/seksuologia/sprawdz.html": "1f0c155a8e", "./p/wzor/index.html": "f52e958732", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "026cac28de", "./p/wzor/pojecia.html": "29b75f4d47", "./p/wzor/sprawdz.html": "1938b8ba65", "./powtorka.html": "266cd8bdd6", "./szukaj.html": "2ac6961325", "./ustawienia.html": "93a86bcf72", "./zasoby/app.css": "c1662994f4", "./zasoby/app.js": "24256135d1", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "cc76115fc9", "./": "4f0b9a9e70"};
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
