// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-b18f557bb023';
const PLIKI = {"./archiwum.html": "ffaf23dbe6", "./index.html": "a035ce81e6", "./jak-sie-uczyc.html": "9b7fd793c7", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "dafda42170", "./oznaczone.html": "a0b9e5d11f", "./p/diagnoza/index.html": "9f12ac4da0", "./p/diagnoza/pojecia.html": "ec468d1b91", "./p/diagnoza/sprawdz.html": "721eb51bb5", "./p/osobowosc-konw/bandura.html": "b84943828b", "./p/osobowosc-konw/cattell.html": "145d030857", "./p/osobowosc-konw/dollard-miller.html": "9ee925172e", "./p/osobowosc-konw/erikson.html": "a6895b0832", "./p/osobowosc-konw/eysenck.html": "1521206eec", "./p/osobowosc-konw/freud.html": "5a08f13fd0", "./p/osobowosc-konw/index.html": "209de8b6ce", "./p/osobowosc-konw/jung.html": "4ea126347b", "./p/osobowosc-konw/murray.html": "f9d2a98a6a", "./p/osobowosc-konw/pojecia.html": "2289e6be27", "./p/osobowosc-konw/skinner.html": "4032fe40be", "./p/osobowosc-konw/sprawdz.html": "8a2f1f08f0", "./p/pomiar/index.html": "d908576929", "./p/pomiar/pojecia.html": "fb97e6d7e6", "./p/pomiar/sprawdz.html": "94a1af8c75", "./p/pri-konw/index.html": "752961f60e", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "11bd5d39ca", "./p/pri-konw/inteligencja.html": "ac3d6caf42", "./p/pri-konw/osobowosc.html": "0db96877b0", "./p/pri-konw/pojecia.html": "a9bc2b4a00", "./p/pri-konw/sprawdz.html": "3c219cc6a8", "./p/pri-konw/stres.html": "5c689ce44f", "./p/pri-konw/temperament-u-doroslych.html": "a8190835fc", "./p/pri-konw/temperament-u-dzieci.html": "9b767a520b", "./p/pri-w/index.html": "784122f6b3", "./p/pri-w/pojecia.html": "e5c8189fb1", "./p/pri-w/sprawdz.html": "f1448be8e9", "./p/seksuologia/index.html": "e517d519af", "./p/seksuologia/pojecia.html": "faff2b885a", "./p/seksuologia/sprawdz.html": "181ff9217a", "./p/wzor/index.html": "790b952c2a", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "2c8a9095c7", "./p/wzor/pojecia.html": "988361118a", "./p/wzor/sprawdz.html": "c79d8dc4ed", "./powtorka.html": "85da79cb9a", "./szukaj.html": "2e32150e3b", "./ustawienia.html": "6d6f35d0dd", "./zasoby/app.css": "1d3f81184b", "./zasoby/app.js": "7a79da3e6b", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "011f90da4c", "./": "a035ce81e6"};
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
