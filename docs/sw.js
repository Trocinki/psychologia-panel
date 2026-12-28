// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-3ca639ad3859';
const PLIKI = {"./archiwum.html": "3fe8f66dcb", "./index.html": "22ee678f5c", "./jak-sie-uczyc.html": "1899eaf6b1", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "1a7777dcfa", "./oznaczone.html": "84cc7a29bb", "./p/diagnoza/index.html": "b1fbe0b0bc", "./p/diagnoza/pojecia.html": "60e7deeba7", "./p/diagnoza/sprawdz.html": "cd12e649c7", "./p/osobowosc-konw/bandura.html": "036b345f61", "./p/osobowosc-konw/cattell.html": "1b8e34a2a3", "./p/osobowosc-konw/dollard-miller.html": "4e8ede7326", "./p/osobowosc-konw/erikson.html": "f1405e56a6", "./p/osobowosc-konw/eysenck.html": "724457bc46", "./p/osobowosc-konw/freud.html": "ba5e6e5cdc", "./p/osobowosc-konw/index.html": "055ff3939d", "./p/osobowosc-konw/jung.html": "520ceb17e0", "./p/osobowosc-konw/murray.html": "7f95c37745", "./p/osobowosc-konw/pojecia.html": "3f369780b8", "./p/osobowosc-konw/skinner.html": "dbc54cc4ec", "./p/osobowosc-konw/sprawdz.html": "5ff4312e11", "./p/pomiar/index.html": "6571efaf62", "./p/pomiar/pojecia.html": "0aba47fe9d", "./p/pomiar/sprawdz.html": "26bba900e9", "./p/pri-konw/index.html": "82344f3e1b", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "6dd57e679f", "./p/pri-konw/inteligencja.html": "2ed57a4a23", "./p/pri-konw/osobowosc.html": "1a91e09118", "./p/pri-konw/pojecia.html": "ded4119fed", "./p/pri-konw/sprawdz.html": "f1199d7890", "./p/pri-konw/stres.html": "a9d0ffb647", "./p/pri-konw/temperament-u-doroslych.html": "049bd69168", "./p/pri-konw/temperament-u-dzieci.html": "8d6f815f9e", "./p/pri-w/index.html": "ad7e101662", "./p/pri-w/pojecia.html": "87bf9eed08", "./p/pri-w/sprawdz.html": "3dab2d169f", "./p/seksuologia/index.html": "dccbb16c51", "./p/seksuologia/pojecia.html": "1aebd1ed5a", "./p/seksuologia/sprawdz.html": "e0386edca4", "./p/wzor/index.html": "a79941edc1", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "f89a256c05", "./p/wzor/pojecia.html": "4cc359a43c", "./p/wzor/sprawdz.html": "65bfeb8bd1", "./powtorka.html": "fec4aee002", "./szukaj.html": "0c5b519b2a", "./ustawienia.html": "c28bcc8233", "./zasoby/app.css": "497eeb250a", "./zasoby/app.js": "fc2698dd01", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "a9cbaf8e14", "./": "22ee678f5c"};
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
