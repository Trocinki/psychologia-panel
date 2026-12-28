// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-af031ba57982';
const PLIKI = {"./archiwum.html": "4230817bbc", "./index.html": "511adfffc8", "./jak-sie-uczyc.html": "072a871059", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "fbf0806da0", "./oznaczone.html": "fe1121073c", "./p/diagnoza/index.html": "72b83ecab2", "./p/diagnoza/pojecia.html": "76610dbef3", "./p/diagnoza/sprawdz.html": "6433f6022a", "./p/osobowosc-konw/bandura.html": "6ab295d2f4", "./p/osobowosc-konw/cattell.html": "8a67b5d098", "./p/osobowosc-konw/dollard-miller.html": "f1ea5a7929", "./p/osobowosc-konw/erikson.html": "8f9df97d15", "./p/osobowosc-konw/eysenck.html": "ce0568e20a", "./p/osobowosc-konw/freud.html": "92508918bf", "./p/osobowosc-konw/index.html": "a977b8833e", "./p/osobowosc-konw/jung.html": "2316561402", "./p/osobowosc-konw/murray.html": "5787eb97f8", "./p/osobowosc-konw/pojecia.html": "f5075c02fa", "./p/osobowosc-konw/skinner.html": "7f2fdb5e26", "./p/osobowosc-konw/sprawdz.html": "3c3871c0d9", "./p/pomiar/index.html": "5b333ae7d0", "./p/pomiar/pojecia.html": "e1cd6f5fc7", "./p/pomiar/sprawdz.html": "18b327fbf3", "./p/pri-konw/index.html": "1e4f77ac5c", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "d4df5b5a4f", "./p/pri-konw/inteligencja.html": "f2f224a00f", "./p/pri-konw/osobowosc.html": "015cc7c409", "./p/pri-konw/pojecia.html": "8b1b908649", "./p/pri-konw/sprawdz.html": "e15432e909", "./p/pri-konw/stres.html": "963c364a37", "./p/pri-konw/temperament-u-doroslych.html": "53ee883012", "./p/pri-konw/temperament-u-dzieci.html": "41892ed847", "./p/pri-w/index.html": "1a54db1cf3", "./p/pri-w/pojecia.html": "1e70661a77", "./p/pri-w/sprawdz.html": "3993984e55", "./p/seksuologia/index.html": "2844b51a7b", "./p/seksuologia/pojecia.html": "69be71fe64", "./p/seksuologia/sprawdz.html": "405e9d36a2", "./p/wzor/index.html": "1893689140", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "ad5c2ce376", "./p/wzor/pojecia.html": "cede1480a2", "./p/wzor/sprawdz.html": "80111756fb", "./powtorka.html": "fdd51d801a", "./szukaj.html": "0aed913b24", "./ustawienia.html": "4660340a2d", "./zasoby/app.css": "0704b78197", "./zasoby/app.js": "0d2f42f6b4", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "a9cbaf8e14", "./": "511adfffc8"};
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
      if (r.mode !== 'navigate') return Response.error();
      /* bez internetu adres skrócony (…/pri-konw/, …/stres) prowadzi do właściwego pliku, a nieznany na stronę główną;
         przekierowanie, bo pliki strony mają adresy względne */
      const baza = self.registration.scope, u = new URL(r.url), a = u.origin + u.pathname;
      for (const x of a.endsWith('/') ? [a + 'index.html'] : [a + '.html', a + '/index.html']) if (await c.match(x)) return Response.redirect(x + u.search);
      return a !== baza + 'index.html' && await c.match(baza + 'index.html') ? Response.redirect(baza + 'index.html') : Response.error();
      return Response.error();
    }
  })());
});
