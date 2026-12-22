// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-85bc7728f52c';
const PLIKI = {"./archiwum.html": "13701550ae", "./index.html": "fca7054a4a", "./jak-sie-uczyc.html": "d36b102f61", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "1a99eaf37d", "./oznaczone.html": "a97e13b507", "./p/diagnoza/index.html": "60b8b13968", "./p/diagnoza/pojecia.html": "f09cf72bf9", "./p/diagnoza/sprawdz.html": "7d5b7f1123", "./p/osobowosc-konw/bandura.html": "c8f3ab650b", "./p/osobowosc-konw/cattell.html": "ebb7a12151", "./p/osobowosc-konw/dollard-miller.html": "483dc98926", "./p/osobowosc-konw/erikson.html": "150bdf2262", "./p/osobowosc-konw/eysenck.html": "712b2d083f", "./p/osobowosc-konw/freud.html": "baaa224b52", "./p/osobowosc-konw/index.html": "96605b0fa3", "./p/osobowosc-konw/jung.html": "1b38834d0f", "./p/osobowosc-konw/murray.html": "8b58ece22a", "./p/osobowosc-konw/pojecia.html": "bc568f76b2", "./p/osobowosc-konw/skinner.html": "0e7c6a4700", "./p/osobowosc-konw/sprawdz.html": "6f6f06878f", "./p/pomiar/index.html": "5170466305", "./p/pomiar/pojecia.html": "667c0562e5", "./p/pomiar/sprawdz.html": "b2736dec8f", "./p/pri-konw/index.html": "7f149ef5e5", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "436879aa9b", "./p/pri-konw/inteligencja.html": "8c11a868f3", "./p/pri-konw/osobowosc.html": "e5301c995e", "./p/pri-konw/pojecia.html": "ec34a31068", "./p/pri-konw/sprawdz.html": "c3529b1c70", "./p/pri-konw/stres.html": "e3b1304227", "./p/pri-konw/temperament-u-doroslych.html": "c6293981c9", "./p/pri-konw/temperament-u-dzieci.html": "e1406a5052", "./p/pri-w/index.html": "b849d435bd", "./p/pri-w/pojecia.html": "d44973ecec", "./p/pri-w/sprawdz.html": "aaae90b129", "./p/seksuologia/index.html": "4caef2dfeb", "./p/seksuologia/pojecia.html": "f4c3735a16", "./p/seksuologia/sprawdz.html": "197824640d", "./p/wzor/index.html": "4a93ed6903", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "e60fec9bc8", "./p/wzor/pojecia.html": "eedb4d2fa5", "./p/wzor/sprawdz.html": "cd284d6512", "./powtorka.html": "b50c97c721", "./ustawienia.html": "2939eca211", "./zasoby/app.css": "5f051851a2", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "fca7054a4a"};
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
