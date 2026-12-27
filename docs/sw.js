// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-ad0901a3fef9';
const PLIKI = {"./archiwum.html": "fd49fc5b6d", "./index.html": "61ebcc27e4", "./jak-sie-uczyc.html": "c48de686d5", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "80814aaf9e", "./oznaczone.html": "d5da5a9124", "./p/diagnoza/index.html": "24eb749bca", "./p/diagnoza/pojecia.html": "46a3a20ac8", "./p/diagnoza/sprawdz.html": "59699775a9", "./p/osobowosc-konw/bandura.html": "22366bff0d", "./p/osobowosc-konw/cattell.html": "b71eb0d2fb", "./p/osobowosc-konw/dollard-miller.html": "85bf2098cc", "./p/osobowosc-konw/erikson.html": "645e219663", "./p/osobowosc-konw/eysenck.html": "1e1fc30054", "./p/osobowosc-konw/freud.html": "d1da8dd41a", "./p/osobowosc-konw/index.html": "0cf0eb53f7", "./p/osobowosc-konw/jung.html": "8f8f99494e", "./p/osobowosc-konw/murray.html": "5eafb364b8", "./p/osobowosc-konw/pojecia.html": "7448792a7c", "./p/osobowosc-konw/skinner.html": "b51a160128", "./p/osobowosc-konw/sprawdz.html": "850458d92d", "./p/pomiar/index.html": "0706171f17", "./p/pomiar/pojecia.html": "fe0a7bb188", "./p/pomiar/sprawdz.html": "e87efc92eb", "./p/pri-konw/index.html": "fd8368e5e6", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "fada4b79e6", "./p/pri-konw/inteligencja.html": "bbd672abde", "./p/pri-konw/osobowosc.html": "6e83bb2082", "./p/pri-konw/pojecia.html": "604a3a4c68", "./p/pri-konw/sprawdz.html": "0dfed00bf4", "./p/pri-konw/stres.html": "a2e63e8b0d", "./p/pri-konw/temperament-u-doroslych.html": "ec3c609f1e", "./p/pri-konw/temperament-u-dzieci.html": "4ba9d94185", "./p/pri-w/index.html": "8f3ee99946", "./p/pri-w/pojecia.html": "644e9443ca", "./p/pri-w/sprawdz.html": "18e65ec560", "./p/seksuologia/index.html": "29be314085", "./p/seksuologia/pojecia.html": "f8f773e1b8", "./p/seksuologia/sprawdz.html": "e0e21b139a", "./p/wzor/index.html": "9a674b876d", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "7a2b4116c4", "./p/wzor/pojecia.html": "a2a247c5d3", "./p/wzor/sprawdz.html": "a0e821db73", "./powtorka.html": "e62fb6b9d6", "./szukaj.html": "9c10459695", "./ustawienia.html": "807738647e", "./zasoby/app.css": "06871fe0e6", "./zasoby/app.js": "7a79da3e6b", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "bd8b494f42", "./": "61ebcc27e4"};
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
