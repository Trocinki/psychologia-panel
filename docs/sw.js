// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-4973e9883935';
const PLIKI = {"./archiwum.html": "03707facd4", "./index.html": "2c87ef778a", "./jak-sie-uczyc.html": "6f7cff70d6", "./manifest.webmanifest": "92aab4964f", "./nowosci.html": "a6af0275df", "./oznaczone.html": "81ba2debfe", "./p/diagnoza/index.html": "2f33b40bbc", "./p/diagnoza/pojecia.html": "59211b4d88", "./p/diagnoza/sprawdz.html": "28c34b9295", "./p/osobowosc-konw/bandura.html": "e2b5af613c", "./p/osobowosc-konw/cattell.html": "57df9eccfb", "./p/osobowosc-konw/dollard-miller.html": "fae6ba9a4c", "./p/osobowosc-konw/erikson.html": "6c556dcb51", "./p/osobowosc-konw/eysenck.html": "ae476dc8da", "./p/osobowosc-konw/freud.html": "985176745c", "./p/osobowosc-konw/index.html": "d9fc6dcfe9", "./p/osobowosc-konw/jung.html": "c50475c501", "./p/osobowosc-konw/murray.html": "8226dee6d2", "./p/osobowosc-konw/pojecia.html": "199c0960ca", "./p/osobowosc-konw/skinner.html": "a663d9f2f2", "./p/osobowosc-konw/sprawdz.html": "e49d5b3778", "./p/pomiar/index.html": "c040368577", "./p/pomiar/pojecia.html": "bf641c35f5", "./p/pomiar/sprawdz.html": "5796e6969e", "./p/pri-konw/index.html": "1b5aeca951", "./p/pri-konw/inteligencja-emocjonalna-i-spoleczna.html": "b87261787a", "./p/pri-konw/inteligencja.html": "712aaa6397", "./p/pri-konw/osobowosc.html": "1334b000e7", "./p/pri-konw/pojecia.html": "45b3e8da3a", "./p/pri-konw/sprawdz.html": "c93a95d0c2", "./p/pri-konw/stres.html": "f050e11450", "./p/pri-konw/temperament-u-doroslych.html": "8dba2afab8", "./p/pri-konw/temperament-u-dzieci.html": "01a4a56480", "./p/pri-w/index.html": "e73adf8e42", "./p/pri-w/pojecia.html": "c312e8ebb9", "./p/pri-w/sprawdz.html": "00444b5ff8", "./p/seksuologia/index.html": "2c94663788", "./p/seksuologia/pojecia.html": "b003646b0d", "./p/seksuologia/sprawdz.html": "60ea8dfb04", "./p/wzor/index.html": "22216ca8b1", "./p/wzor/jak-dziala-pamiec-w-nauce.html": "157d487005", "./p/wzor/pojecia.html": "5fe5be04fd", "./p/wzor/sprawdz.html": "a079d4beff", "./powtorka.html": "84cd35985f", "./szukaj.html": "fba5a709a0", "./ustawienia.html": "42b1db1565", "./zasoby/app.css": "3de8f1e871", "./zasoby/app.js": "568bca8421", "./zasoby/fonty.css": "c3a8081b25", "./zasoby/fonty/atkinson-italic-latin-ext.woff2": "c0c8da5691", "./zasoby/fonty/atkinson-italic-latin.woff2": "4a5037bfaf", "./zasoby/fonty/atkinson-normal-latin-ext.woff2": "7dae0c6c66", "./zasoby/fonty/atkinson-normal-latin.woff2": "18b2a1a39a", "./zasoby/fonty/figtree-normal-latin-ext.woff2": "bf7828e2c2", "./zasoby/fonty/figtree-normal-latin.woff2": "4ba7d3d096", "./zasoby/ikony/apple-touch-icon.png": "04abdff35d", "./zasoby/ikony/favicon-64.png": "5523f0fc8f", "./zasoby/ikony/ikona-192.png": "26dee308b6", "./zasoby/ikony/ikona-512.png": "2067b9f69e", "./zasoby/ikony/ikona-maskable-512.png": "2c83d24cab", "./zasoby/qrcode.js": "18ae399f81", "./zasoby/szukaj.js": "1fc13353ba", "./zasoby/szukaj.json": "f3642cfb2a", "./": "2c87ef778a"};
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
