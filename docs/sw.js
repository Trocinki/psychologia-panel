// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-8a4b909389f4';
const PLIKI = {"./archiwum.html": "fd49fc5b6d", "./index.html": "42a866360e", "./jak-sie-uczyc.html": "241d6fd30b", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "cc77a6bdd9", "./oznaczone.html": "7f5d0d1e5f", "./p/diagnoza/index.html": "50405b053e", "./p/diagnoza/pojecia.html": "46a3a20ac8", "./p/diagnoza/sprawdz.html": "59699775a9", "./p/osobowosc-konw/bandura.html": "c9416c1255", "./p/osobowosc-konw/cattell.html": "a2847a74f8", "./p/osobowosc-konw/dollard-miller.html": "8dd443e663", "./p/osobowosc-konw/erikson.html": "a926a7f5a7", "./p/osobowosc-konw/eysenck.html": "ea7f59bf88", "./p/osobowosc-konw/freud.html": "ab2584ec5a", "./p/osobowosc-konw/index.html": "9e269e7d2e", "./p/osobowosc-konw/jung.html": "e3f22466e4", "./p/osobowosc-konw/murray.html": "775156364d", "./p/osobowosc-konw/pojecia.html": "b6df4560cc", "./p/osobowosc-konw/skinner.html": "b5077161eb", "./p/osobowosc-konw/sprawdz.html": "d1fd50a29e", "./p/pomiar/index.html": "56be9e2e54", "./p/pomiar/pojecia.html": "fe0a7bb188", "./p/pomiar/sprawdz.html": "e87efc92eb", "./p/pri-konw/index.html": "c661c7bc87", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "fada4b79e6", "./p/pri-konw/inteligencja.html": "9029fa37c2", "./p/pri-konw/osobowosc.html": "6e83bb2082", "./p/pri-konw/pojecia.html": "9ad2505b2b", "./p/pri-konw/sprawdz.html": "4a5959bdb2", "./p/pri-konw/stres.html": "a2e63e8b0d", "./p/pri-konw/temperament-u-doroslych.html": "ec3c609f1e", "./p/pri-konw/temperament-u-dzieci.html": "4ba9d94185", "./p/pri-w/index.html": "067fedc3d7", "./p/pri-w/pojecia.html": "644e9443ca", "./p/pri-w/sprawdz.html": "18e65ec560", "./p/seksuologia/index.html": "37c4f0d208", "./p/seksuologia/pojecia.html": "f8f773e1b8", "./p/seksuologia/sprawdz.html": "e0e21b139a", "./p/wzor/index.html": "83b634bd25", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "7a2b4116c4", "./p/wzor/pojecia.html": "a2a247c5d3", "./p/wzor/sprawdz.html": "a0e821db73", "./powtorka.html": "072349de32", "./szukaj.html": "78ee41a173", "./ustawienia.html": "5048d899bd", "./zasoby/app.css": "06871fe0e6", "./zasoby/app.js": "7a79da3e6b", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "011f90da4c", "./": "42a866360e"};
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
