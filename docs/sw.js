// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-b8dba391ed77';
const PLIKI = {"./archiwum.html": "e064073b92", "./filmy/golebie.jpg": "a2d685c97f", "./filmy/stres.jpg": "223d89a25f", "./filmy/szczur.jpg": "f439c6a629", "./index.html": "993ce2ad2f", "./jak-sie-uczyc.html": "b2fdc11ac9", "./manifest.webmanifest": "a695473c6e", "./nowosci.html": "4d118c35c2", "./oznaczone.html": "a9cc354ef3", "./p/diagnoza/index.html": "47f765d671", "./p/diagnoza/pojecia.html": "6694444355", "./p/diagnoza/sprawdz.html": "22cb8024fe", "./p/osobowosc-konw/bandura.html": "7ee893bf33", "./p/osobowosc-konw/cattell.html": "d3619fe48e", "./p/osobowosc-konw/dollard-miller.html": "3ec8e835a3", "./p/osobowosc-konw/erikson.html": "4923972572", "./p/osobowosc-konw/eysenck.html": "3ddf9f077a", "./p/osobowosc-konw/freud.html": "e20cad6845", "./p/osobowosc-konw/index.html": "a0fa7bc874", "./p/osobowosc-konw/jung.html": "8c90f9c517", "./p/osobowosc-konw/murray.html": "c4a1837d32", "./p/osobowosc-konw/pojecia.html": "73dad0b17c", "./p/osobowosc-konw/skinner.html": "decd0bf31b", "./p/osobowosc-konw/sprawdz.html": "2fe3eee42c", "./p/pomiar/index.html": "4bac420d52", "./p/pomiar/pojecia.html": "48b3b77caf", "./p/pomiar/sprawdz.html": "c50ae1ea54", "./p/pri-konw/index.html": "cd212caa26", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "03b32bec10", "./p/pri-konw/inteligencja.html": "d995808078", "./p/pri-konw/osobowosc.html": "1f6322ce95", "./p/pri-konw/pojecia.html": "821620a8c3", "./p/pri-konw/sprawdz.html": "cf932de870", "./p/pri-konw/stres.html": "76c4445e3c", "./p/pri-konw/temperament-u-doroslych.html": "32a53e41c1", "./p/pri-konw/temperament-u-dzieci.html": "11f01b454a", "./p/pri-w/index.html": "1480b7abf9", "./p/pri-w/pojecia.html": "27ab9f32d1", "./p/pri-w/sprawdz.html": "b29402b787", "./p/seksuologia/index.html": "719b6fcac5", "./p/seksuologia/pojecia.html": "a15c81adda", "./p/seksuologia/sprawdz.html": "7cec86a3c6", "./p/wzor/index.html": "4198ac23cc", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "d6c04e5776", "./p/wzor/pojecia.html": "00af99ccbe", "./p/wzor/sprawdz.html": "0dee9532b5", "./powtorka.html": "28ca2ea7d9", "./szukaj.html": "f7c3423aa5", "./ustawienia.html": "bf5db05868", "./zasoby/app.css": "8c09660585", "./zasoby/app.js": "613a45cd19", "./zasoby/film.js": "64e27a98ea", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/jsqr.js": "46625457f6", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "ed8e0e5b11", "./": "993ce2ad2f"};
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
