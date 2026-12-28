// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-d8dc8b351350';
const PLIKI = {"./archiwum.html": "1fd856e058", "./index.html": "93dd8a9f7b", "./jak-sie-uczyc.html": "bd2898cce9", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "204305fcbb", "./oznaczone.html": "9b617c688e", "./p/diagnoza/index.html": "f69d730009", "./p/diagnoza/pojecia.html": "9a3cf7436d", "./p/diagnoza/sprawdz.html": "af4e5944ae", "./p/osobowosc-konw/bandura.html": "860804e6a0", "./p/osobowosc-konw/cattell.html": "1cce874015", "./p/osobowosc-konw/dollard-miller.html": "0ef066191b", "./p/osobowosc-konw/erikson.html": "6133c2426f", "./p/osobowosc-konw/eysenck.html": "43e6da26be", "./p/osobowosc-konw/freud.html": "0beef1a812", "./p/osobowosc-konw/index.html": "92081c9298", "./p/osobowosc-konw/jung.html": "3cb9b8ed5b", "./p/osobowosc-konw/murray.html": "fb49bcc60c", "./p/osobowosc-konw/pojecia.html": "ae135b3566", "./p/osobowosc-konw/skinner.html": "c85a4b01bc", "./p/osobowosc-konw/sprawdz.html": "0336496781", "./p/pomiar/index.html": "fba884ddcd", "./p/pomiar/pojecia.html": "6b74eaf597", "./p/pomiar/sprawdz.html": "3319f73613", "./p/pri-konw/index.html": "cdd320b1c1", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "d13b809066", "./p/pri-konw/inteligencja.html": "243c156b18", "./p/pri-konw/osobowosc.html": "c2017f1c09", "./p/pri-konw/pojecia.html": "9d1d02c9d8", "./p/pri-konw/sprawdz.html": "5f8b7efceb", "./p/pri-konw/stres.html": "aac5418178", "./p/pri-konw/temperament-u-doroslych.html": "900afb9e9c", "./p/pri-konw/temperament-u-dzieci.html": "49d26d5d2e", "./p/pri-w/index.html": "90ef8247c7", "./p/pri-w/pojecia.html": "0334b9a2bb", "./p/pri-w/sprawdz.html": "1699132a45", "./p/seksuologia/index.html": "b038c2c2a0", "./p/seksuologia/pojecia.html": "4eed733cec", "./p/seksuologia/sprawdz.html": "e6dab7e040", "./p/wzor/index.html": "bd182181da", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "94f4d0027c", "./p/wzor/pojecia.html": "aadddb3f1e", "./p/wzor/sprawdz.html": "a4cbb256c0", "./powtorka.html": "7784add6a2", "./szukaj.html": "217825a35b", "./ustawienia.html": "c38cfc2df1", "./zasoby/app.css": "06871fe0e6", "./zasoby/app.js": "7a79da3e6b", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "4040c82ca4", "./": "93dd8a9f7b"};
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
