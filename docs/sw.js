// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-5ad0bf7a294a';
const PLIKI = {"./archiwum.html": "e78868b653", "./index.html": "c28d0b8d8a", "./jak-sie-uczyc.html": "fc3e5501d5", "./manifest.webmanifest": "3b7a3ca773", "./nowosci.html": "9480c6a3f8", "./oznaczone.html": "d2d91727f3", "./p/diagnoza/index.html": "f5f1bf5fd3", "./p/diagnoza/pojecia.html": "efc84ed471", "./p/diagnoza/sprawdz.html": "d8d51f9187", "./p/osobowosc-konw/bandura.html": "ebb732dcce", "./p/osobowosc-konw/cattell.html": "9c42578da7", "./p/osobowosc-konw/dollard-miller.html": "16030a2709", "./p/osobowosc-konw/erikson.html": "34e43e9c7e", "./p/osobowosc-konw/eysenck.html": "141b809dc8", "./p/osobowosc-konw/freud.html": "cbf58c469a", "./p/osobowosc-konw/index.html": "92868d6ebb", "./p/osobowosc-konw/jung.html": "2169ec792b", "./p/osobowosc-konw/murray.html": "4131ea1cdf", "./p/osobowosc-konw/pojecia.html": "a89e33bef3", "./p/osobowosc-konw/skinner.html": "fcc0d7b0ed", "./p/osobowosc-konw/sprawdz.html": "93c6648ed7", "./p/pomiar/index.html": "a12d64a35b", "./p/pomiar/pojecia.html": "9e8e81eea8", "./p/pomiar/sprawdz.html": "61f67359e4", "./p/pri-konw/index.html": "0e39617d84", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "e03268b127", "./p/pri-konw/inteligencja.html": "8912cbd3c5", "./p/pri-konw/osobowosc.html": "c3eaa75c14", "./p/pri-konw/pojecia.html": "3f43fd1f3e", "./p/pri-konw/sprawdz.html": "90d9da34c1", "./p/pri-konw/stres.html": "e5b8cdd478", "./p/pri-konw/temperament-u-doroslych.html": "e867ac6961", "./p/pri-konw/temperament-u-dzieci.html": "ce4fca8a39", "./p/pri-w/index.html": "de149f2b77", "./p/pri-w/pojecia.html": "531e62f509", "./p/pri-w/sprawdz.html": "16e258512b", "./p/seksuologia/index.html": "d40db0bdcd", "./p/seksuologia/pojecia.html": "c235d25088", "./p/seksuologia/sprawdz.html": "a955680778", "./p/wzor/index.html": "710a92a559", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "3d871e1f90", "./p/wzor/pojecia.html": "b48015b0ca", "./p/wzor/sprawdz.html": "c39d4f9383", "./powtorka.html": "82631ac5ce", "./ustawienia.html": "5024ee8774", "./zasoby/app.css": "5719d98eb2", "./zasoby/app.js": "3c5ffd0e48", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./": "c28d0b8d8a"};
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
