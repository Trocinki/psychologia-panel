// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-8ec84099593e';
const PLIKI = ["./archiwum.html", "./", "./jak-sie-uczyc.html", "./manifest.webmanifest", "./nowosci.html", "./oznaczone.html", "./p/diagnoza/index.html", "./p/diagnoza/pojecia.html", "./p/diagnoza/sprawdz.html", "./p/osobowosc-konw/freud.html", "./p/osobowosc-konw/index.html", "./p/osobowosc-konw/pojecia.html", "./p/osobowosc-konw/sprawdz.html", "./p/osobowosc-w/index.html", "./p/osobowosc-w/pojecia.html", "./p/osobowosc-w/sprawdz.html", "./p/pomiar/index.html", "./p/pomiar/pojecia.html", "./p/pomiar/sprawdz.html", "./p/pri-konw/index.html", "./p/pri-konw/pojecia.html", "./p/pri-konw/sprawdz.html", "./p/pri-w/index.html", "./p/pri-w/pojecia.html", "./p/pri-w/sprawdz.html", "./p/seksuologia/index.html", "./p/seksuologia/pojecia.html", "./p/seksuologia/sprawdz.html", "./p/wzor/index.html", "./p/wzor/jak-dziala-pamiec-w-nauce.html", "./p/wzor/pojecia.html", "./p/wzor/sprawdz.html", "./ustawienia.html", "./zasoby/app.css", "./zasoby/app.js", "./zasoby/fonty.css", "./zasoby/fonty/atkinson-italic-latin-ext.woff2", "./zasoby/fonty/atkinson-italic-latin.woff2", "./zasoby/fonty/atkinson-normal-latin-ext.woff2", "./zasoby/fonty/atkinson-normal-latin.woff2", "./zasoby/fonty/figtree-normal-latin-ext.woff2", "./zasoby/fonty/figtree-normal-latin.woff2", "./zasoby/fonty/lexend-normal-latin-ext.woff2", "./zasoby/fonty/lexend-normal-latin.woff2", "./zasoby/fonty/manrope-normal-latin-ext.woff2", "./zasoby/fonty/manrope-normal-latin.woff2", "./zasoby/ikony/apple-touch-icon.png", "./zasoby/ikony/favicon-64.png", "./zasoby/ikony/ikona-192.png", "./zasoby/ikony/ikona-512.png", "./zasoby/ikony/ikona-maskable-512.png", "./zasoby/qrcode.js", "./index.html"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(WERSJA).then(c => c.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' })))));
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
      const odp = await fetch(r);
      if (odp.ok && odp.type === 'basic') c.put(r, odp.clone());
      return odp;
    } catch (err) {
      if (r.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
