// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-ec543510372d';
const PLIKI = {"./archiwum.html": "032b596292", "./index.html": "1e568f19f4", "./jak-sie-uczyc.html": "2f429482f0", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "7c9778af2f", "./oznaczone.html": "eafe51a4be", "./p/diagnoza/index.html": "18be33eb51", "./p/diagnoza/pojecia.html": "c6109f7e71", "./p/diagnoza/sprawdz.html": "70085c29e6", "./p/osobowosc-konw/bandura.html": "de79330841", "./p/osobowosc-konw/cattell.html": "f45a0dbbd6", "./p/osobowosc-konw/dollard-miller.html": "0cfc720813", "./p/osobowosc-konw/erikson.html": "e63e8593c6", "./p/osobowosc-konw/eysenck.html": "58699b3e87", "./p/osobowosc-konw/freud.html": "b24bbb99c2", "./p/osobowosc-konw/index.html": "383ee36cd0", "./p/osobowosc-konw/jung.html": "83769768c9", "./p/osobowosc-konw/murray.html": "c306cd9205", "./p/osobowosc-konw/pojecia.html": "fc6d7b9945", "./p/osobowosc-konw/skinner.html": "b0947e7ef7", "./p/osobowosc-konw/sprawdz.html": "01c141926d", "./p/pomiar/index.html": "28927b411d", "./p/pomiar/pojecia.html": "d7cae0d235", "./p/pomiar/sprawdz.html": "82d05e543f", "./p/pri-konw/index.html": "0636586a6b", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "e4a5868fcd", "./p/pri-konw/inteligencja.html": "213c28efe0", "./p/pri-konw/osobowosc.html": "be0aaedd68", "./p/pri-konw/pojecia.html": "831d78b329", "./p/pri-konw/sprawdz.html": "1d614630bb", "./p/pri-konw/stres.html": "5fccc9f3dd", "./p/pri-konw/temperament-u-doroslych.html": "30249c5900", "./p/pri-konw/temperament-u-dzieci.html": "4be2e173f2", "./p/pri-w/index.html": "c4babca200", "./p/pri-w/pojecia.html": "5c286fe418", "./p/pri-w/sprawdz.html": "eca7ec8a9b", "./p/seksuologia/index.html": "b65d14086c", "./p/seksuologia/pojecia.html": "06a89d7665", "./p/seksuologia/sprawdz.html": "b5a101a7a9", "./p/wzor/index.html": "c53a5e28e8", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "397b5f5029", "./p/wzor/pojecia.html": "dbefb75f62", "./p/wzor/sprawdz.html": "30172278fb", "./powtorka.html": "83af57190a", "./szukaj.html": "052826519d", "./ustawienia.html": "0ce9b8871a", "./zasoby/app.css": "944d537478", "./zasoby/app.js": "94f3ef4b39", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "eac93cb6b3", "./": "1e568f19f4"};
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
