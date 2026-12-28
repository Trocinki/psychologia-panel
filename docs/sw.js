// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-ed3c54199435';
const PLIKI = {"./archiwum.html": "a47a7df091", "./filmy/golebie.jpg": "0daee14061", "./filmy/stres.jpg": "ed4f70f530", "./filmy/szczur.jpg": "44d66d6ea2", "./index.html": "92bf5679fc", "./jak-sie-uczyc.html": "da305c8f0e", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "7bf954e9a4", "./oznaczone.html": "7863c4bfad", "./p/diagnoza/index.html": "36e6e6b4bd", "./p/diagnoza/pojecia.html": "cf6a39c761", "./p/diagnoza/sprawdz.html": "e862015d35", "./p/osobowosc-konw/bandura.html": "a0e7880648", "./p/osobowosc-konw/cattell.html": "a8971d575b", "./p/osobowosc-konw/dollard-miller.html": "0094a41d8e", "./p/osobowosc-konw/erikson.html": "e54e3abf08", "./p/osobowosc-konw/eysenck.html": "14036112e0", "./p/osobowosc-konw/freud.html": "997cee5d41", "./p/osobowosc-konw/index.html": "4281a29ddc", "./p/osobowosc-konw/jung.html": "94e41ec804", "./p/osobowosc-konw/murray.html": "c3856dc69c", "./p/osobowosc-konw/pojecia.html": "f348b89bb1", "./p/osobowosc-konw/skinner.html": "422a211fba", "./p/osobowosc-konw/sprawdz.html": "79965491c1", "./p/pomiar/index.html": "58e263711c", "./p/pomiar/pojecia.html": "ca894cfe7e", "./p/pomiar/sprawdz.html": "9aeae6b8f6", "./p/pri-konw/index.html": "701e090768", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "6fe5a2f39b", "./p/pri-konw/inteligencja.html": "5d8b7a3257", "./p/pri-konw/osobowosc.html": "e83a861b84", "./p/pri-konw/pojecia.html": "35a20a6b83", "./p/pri-konw/sprawdz.html": "bd31190b25", "./p/pri-konw/stres.html": "a557a8148f", "./p/pri-konw/temperament-u-doroslych.html": "1650509aee", "./p/pri-konw/temperament-u-dzieci.html": "7ef66ec386", "./p/pri-w/index.html": "945d65f84e", "./p/pri-w/pojecia.html": "fd492b9223", "./p/pri-w/sprawdz.html": "ccbf534a9f", "./p/seksuologia/index.html": "c1d84f06bb", "./p/seksuologia/pojecia.html": "faf2e888e6", "./p/seksuologia/sprawdz.html": "c28f80e090", "./p/wzor/index.html": "5f3009d2eb", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "f4a2971419", "./p/wzor/pojecia.html": "c567237368", "./p/wzor/sprawdz.html": "44d89d3b8a", "./powtorka.html": "96f21a05b9", "./szukaj.html": "a835ee3778", "./ustawienia.html": "3de9e976cd", "./zasoby/app.css": "57cbeb8277", "./zasoby/app.js": "613a45cd19", "./zasoby/film.js": "8e5d8f002e", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "ed8e0e5b11", "./": "92bf5679fc"};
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
  if (r.url.split('?')[0].endsWith('.mp4')) return; // filmy: prosto z sieci, bez zapisywania (film.js zapisuje je na życzenie)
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
