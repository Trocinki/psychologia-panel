// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-e7f799c48081';
const PLIKI = {"./archiwum.html": "1fd856e058", "./index.html": "51762ddd90", "./jak-sie-uczyc.html": "55a83d81f5", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "d081711a03", "./oznaczone.html": "440785a9e3", "./p/diagnoza/index.html": "f23d3cacd2", "./p/diagnoza/pojecia.html": "9a3cf7436d", "./p/diagnoza/sprawdz.html": "4de51efd8f", "./p/osobowosc-konw/bandura.html": "860804e6a0", "./p/osobowosc-konw/cattell.html": "1cce874015", "./p/osobowosc-konw/dollard-miller.html": "0ef066191b", "./p/osobowosc-konw/erikson.html": "6133c2426f", "./p/osobowosc-konw/eysenck.html": "43e6da26be", "./p/osobowosc-konw/freud.html": "0beef1a812", "./p/osobowosc-konw/index.html": "5e313a7f24", "./p/osobowosc-konw/jung.html": "3cb9b8ed5b", "./p/osobowosc-konw/murray.html": "fb49bcc60c", "./p/osobowosc-konw/pojecia.html": "ae135b3566", "./p/osobowosc-konw/skinner.html": "c85a4b01bc", "./p/osobowosc-konw/sprawdz.html": "3e5e26775d", "./p/pomiar/index.html": "85d7c61800", "./p/pomiar/pojecia.html": "6b74eaf597", "./p/pomiar/sprawdz.html": "49b47a5f35", "./p/pri-konw/index.html": "fffc9d91e0", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "032f35757f", "./p/pri-konw/inteligencja.html": "cf57140d44", "./p/pri-konw/osobowosc.html": "a1b18f30a7", "./p/pri-konw/pojecia.html": "cb643e4419", "./p/pri-konw/sprawdz.html": "052cbbe366", "./p/pri-konw/stres.html": "3edd22dbc0", "./p/pri-konw/temperament-u-doroslych.html": "33daf0ee4a", "./p/pri-konw/temperament-u-dzieci.html": "df2390f063", "./p/pri-w/index.html": "69dcf1820c", "./p/pri-w/pojecia.html": "0334b9a2bb", "./p/pri-w/sprawdz.html": "9ec9a64723", "./p/seksuologia/index.html": "91d5c2453c", "./p/seksuologia/pojecia.html": "4eed733cec", "./p/seksuologia/sprawdz.html": "fed5f1039d", "./p/wzor/index.html": "09d7a76141", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "94f4d0027c", "./p/wzor/pojecia.html": "aadddb3f1e", "./p/wzor/sprawdz.html": "3d630e1e7e", "./powtorka.html": "3cf2e007f3", "./szukaj.html": "ece82c4850", "./ustawienia.html": "559e4486ae", "./zasoby/app.css": "06871fe0e6", "./zasoby/app.js": "7a79da3e6b", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "a9cbaf8e14", "./": "51762ddd90"};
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
