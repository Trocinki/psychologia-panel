// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-e4865146309b';
const PLIKI = {"./archiwum.html": "8853d7c6fd", "./index.html": "c07789b1ea", "./jak-sie-uczyc.html": "f77a4325d7", "./manifest.webmanifest": "4c5d628ffc", "./nowosci.html": "3c229c6138", "./oznaczone.html": "64fcb09eb2", "./p/diagnoza/index.html": "be541fc6c6", "./p/diagnoza/pojecia.html": "3ef3903442", "./p/diagnoza/sprawdz.html": "f746e53f71", "./p/osobowosc-konw/bandura.html": "dabc3754e6", "./p/osobowosc-konw/cattell.html": "6ced8ea3cd", "./p/osobowosc-konw/dollard-miller.html": "0ff8d6086f", "./p/osobowosc-konw/erikson.html": "b604cbeb5b", "./p/osobowosc-konw/eysenck.html": "48715372f2", "./p/osobowosc-konw/freud.html": "0e65215d38", "./p/osobowosc-konw/index.html": "0f9baa9a19", "./p/osobowosc-konw/jung.html": "62563eb24f", "./p/osobowosc-konw/murray.html": "175d360229", "./p/osobowosc-konw/pojecia.html": "cc29113daf", "./p/osobowosc-konw/skinner.html": "d0ffdcb763", "./p/osobowosc-konw/sprawdz.html": "7035ad5f45", "./p/pomiar/index.html": "e1a2f5a825", "./p/pomiar/pojecia.html": "fbdb3c83d2", "./p/pomiar/sprawdz.html": "46ffe951c7", "./p/pri-konw/index.html": "899a0372d9", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "65b300404e", "./p/pri-konw/inteligencja.html": "cdb5e1523c", "./p/pri-konw/osobowosc.html": "07dde56f02", "./p/pri-konw/pojecia.html": "852c0cf94f", "./p/pri-konw/sprawdz.html": "e3f8dd2d76", "./p/pri-konw/stres.html": "f6923b32bd", "./p/pri-konw/temperament-u-doroslych.html": "e0fed9a9df", "./p/pri-konw/temperament-u-dzieci.html": "40e83a75f9", "./p/pri-w/index.html": "0f7eddc84a", "./p/pri-w/pojecia.html": "ce4baf16a8", "./p/pri-w/sprawdz.html": "9e1d7cf6d6", "./p/seksuologia/index.html": "557004541f", "./p/seksuologia/pojecia.html": "ef263a1dec", "./p/seksuologia/sprawdz.html": "04b2a4e0cc", "./p/wzor/index.html": "d1d93d2d20", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "7e479add66", "./p/wzor/pojecia.html": "f1251fed2d", "./p/wzor/sprawdz.html": "3fe0d8fe91", "./powtorka.html": "9a09382bc4", "./szukaj.html": "affc10b612", "./ustawienia.html": "e7f91b349c", "./zasoby/app.css": "20e4096719", "./zasoby/app.js": "7f192b091b", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "eac93cb6b3", "./": "c07789b1ea"};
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
