/* Filmy w lekcjach. Wczytywany tylko tam, gdzie lekcja ma <figure class="film">.
   Film otwiera się w oknie, a po każdej scenie zatrzymuje się i czeka na „Dalej”.
   Film zapisany do oglądania bez internetu leży w osobnej pamięci „filmy-panel”: aktualizacja strony jej nie czyści. */
(() => {
'use strict';
const PAMIEC = 'filmy-panel';
const ik = d => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const GRAJ = '<path d="M8 5l11 7-11 7z"/>', PAUZA = '<path d="M9 5v14M15 5v14"/>';
const okno = document.createElement('dialog');
okno.className = 'kino-okno';
okno.innerHTML = `<div class="kino"><div class="kino-obraz"><video playsinline preload="metadata"></video><p class="kino-blad" role="alert" hidden></p></div>
<div class="kino-pas"><button type="button" class="kino-b" data-k="zamknij" aria-label="Zamknij film">${ik('<path d="M6 6l12 12M18 6L6 18"/>')}</button>
<p class="kino-scena" aria-live="polite"><b></b><span></span></p>
<button type="button" class="kino-b" data-k="znowu" aria-label="Jeszcze raz ta scena">${ik('<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/>')}<span>Jeszcze raz</span></button>
<button type="button" class="kino-b" data-k="graj"></button>
<button type="button" class="kino-b kino-dalej" data-k="dalej"><span>Dalej</span>${ik('<path d="M9 5l7 7-7 7"/>')}</button></div></div>`;
const q = s => okno.querySelector(s), v = q('video'), b = k => q(`[data-k="${k}"]`);
let sceny = [], nr = 0, czeka = false, klatka = 0;

const poczatek = i => i ? sceny[i - 1][1] + .03 : 0;
const koniec = i => i === sceny.length - 1 ? Math.min(sceny[i][1], v.duration || Infinity) - .06 : sceny[i][1] - .1;
const ostatnia = () => nr === sceny.length - 1;
function rysuj() {
  q('.kino-scena b').textContent = sceny[nr][0];
  q('.kino-scena span').textContent = `${nr + 1} z ${sceny.length}`;
  okno.classList.toggle('czeka', czeka);
  const gra = !v.paused;
  b('graj').innerHTML = ik(gra ? PAUZA : GRAJ);
  b('graj').setAttribute('aria-label', gra ? 'Pauza' : 'Odtwórz');
  b('graj').disabled = czeka;
  const napis = czeka && ostatnia() ? 'Koniec' : 'Dalej';
  b('dalej').firstElementChild.textContent = napis;
  b('dalej').setAttribute('aria-label', napis === 'Koniec' ? 'Koniec, wróć do lekcji' : 'Dalej, następna scena');
}
function pilnuj() {
  cancelAnimationFrame(klatka);
  if (v.paused) return;
  if (v.currentTime >= koniec(nr)) return stop();
  klatka = requestAnimationFrame(pilnuj);
}
function stop() {
  czeka = true; v.pause();
  /* wolniejszy telefon potrafi przeskoczyć koniec sceny i pokazać już następną: dlatego zawsze ustaw właściwą klatkę */
  if (!ostatnia()) v.currentTime = koniec(nr);
  rysuj();
  if (okno.open) b('dalej').focus({ preventScroll: true });
}
function graj(od) {
  czeka = false; q('.kino-blad').hidden = true;
  if (od != null) v.currentTime = od;
  const p = v.play();
  if (p) p.catch(e => { if (e.name !== 'AbortError') rysuj(); });
  rysuj();
}
function dalej() {
  if (ostatnia()) { if (czeka) okno.close(); else { v.currentTime = koniec(nr); stop(); } return; }
  nr++; graj(poczatek(nr));
}
const przelacz = () => { if (czeka) return; v.paused ? graj() : v.pause(); };
b('dalej').onclick = dalej;
b('znowu').onclick = () => graj(poczatek(nr));
b('graj').onclick = przelacz;
b('zamknij').onclick = () => okno.close();
v.onclick = () => czeka ? dalej() : przelacz();
v.onplay = () => { rysuj(); pilnuj(); };
v.onpause = rysuj;
v.ontimeupdate = () => { if (!v.paused && v.currentTime >= koniec(nr)) stop(); };
v.onended = () => { if (!czeka) stop(); };
v.onerror = () => {
  if (!okno.open || !v.getAttribute('src')) return;
  const p = q('.kino-blad'); p.hidden = false;
  p.textContent = navigator.onLine ? 'Nie udało się wczytać filmu. Zamknij okno i spróbuj jeszcze raz.' : 'Bez internetu działają tylko filmy zapisane wcześniej. Treść filmu jest też w tekście pod obrazkiem.';
};
/* w ukrytej karcie nie widać zatrzymania, a dźwięk leciałby dalej */
document.addEventListener('visibilitychange', () => { if (document.hidden && !v.paused) v.pause(); });
okno.addEventListener('close', () => { v.pause(); cancelAnimationFrame(klatka); document.documentElement.classList.remove('kino-gra'); });
okno.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') { e.preventDefault(); dalej(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); graj(poczatek(nr)); }
  else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); przelacz(); }
});

const mapa = async () => 'caches' in window ? caches.open(PAMIEC) : null;
for (const f of document.querySelectorAll('.film')) {
  const adres = new URL(f.dataset.plik, location.href).href, zapis = f.querySelector('.film-zapisz'), mb = f.dataset.mb;
  let zrodlo = adres, zapisany = false, dotad = null;
  const stan = t => {
    zapis.hidden = false; zapis.disabled = false;
    zapis.textContent = t || (zapisany ? 'Usuń zapisany film' : `Zapisz do oglądania bez internetu (${mb} MB)`);
    f.querySelector('.film-zapisany').hidden = !zapisany;
  };
  const sprawdz = async () => {
    const o = await (await mapa())?.match(adres);
    if (zrodlo !== adres) URL.revokeObjectURL(zrodlo);
    zapisany = !!o; zrodlo = o ? URL.createObjectURL(await o.blob()) : adres; stan();
  };
  if ('caches' in window) sprawdz().catch(() => {});
  zapis.onclick = async () => {
    try {
      const c = await mapa();
      if (zapisany) { await c.delete(adres); dotad = null; return await sprawdz(); }
      zapis.disabled = true; zapis.textContent = 'Zapisuję film…';
      const o = await fetch(adres);
      if (!o.ok) throw new Error(o.status);
      const calosc = await o.blob();
      for (const k of await c.keys()) if (new URL(k.url).pathname === new URL(adres).pathname) await c.delete(k);
      await c.put(adres, new Response(calosc, { headers: { 'Content-Type': 'video/mp4' } }));
      dotad = null; await sprawdz();
    } catch (e) { stan('Nie udało się zapisać. Spróbuj jeszcze raz'); }
  };
  f.querySelector('.film-start').onclick = () => {
    if (!okno.isConnected) document.body.append(okno);
    okno.setAttribute('aria-label', 'Film: ' + f.dataset.tytul);
    /* ten sam film otwarty drugi raz zaczyna tam, gdzie był przerwany */
    if (dotad !== zrodlo || v.getAttribute('src') !== zrodlo) { sceny = JSON.parse(f.dataset.sceny); nr = 0; v.poster = f.querySelector('img').src; v.src = zrodlo; dotad = zrodlo; czeka = false; }
    else if (czeka && ostatnia()) { nr = 0; v.currentTime = 0; czeka = false; }
    document.documentElement.classList.add('kino-gra');
    okno.showModal();
    if (czeka) rysuj(); else graj();
    b(czeka ? 'dalej' : 'graj').focus({ preventScroll: true });
  };
}
})();
