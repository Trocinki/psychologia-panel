/* Filmy w lekcjach. Wczytywany tylko tam, gdzie lekcja ma <figure class="film">.
   Film otwiera się w oknie i leci ciągiem. Suwak przewija w dowolne miejsce, kreski na nim to początki scen.
   Film zapisany do oglądania bez internetu leży w osobnej pamięci „filmy-panel”: aktualizacja strony jej nie czyści. */
(() => {
'use strict';
const PAMIEC = 'filmy-panel';
const ik = d => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const GRAJ = '<path d="M8 5l11 7-11 7z"/>', PAUZA = '<path d="M9 5v14M15 5v14"/>', ZNOWU = '<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/>';
const okno = document.createElement('dialog');
okno.className = 'kino-okno';
okno.innerHTML = `<div class="kino"><div class="kino-obraz"><video playsinline preload="auto"></video><p class="kino-blad" role="alert" hidden></p></div>
<div class="kino-pas"><button type="button" class="kino-b" data-k="graj"></button>
<div class="kino-suwak" role="slider" tabindex="0" aria-label="Przewijanie filmu" aria-valuemin="0"><div class="kino-tor"><div class="kino-bylo"></div></div><div class="kino-galka"></div><div class="kino-dymek" hidden><b></b><span></span></div></div>
<p class="kino-czas"></p>
<button type="button" class="kino-b" data-k="zamknij" aria-label="Zamknij film">${ik('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div></div>`;
const q = s => okno.querySelector(s), v = q('video'), b = k => q(`[data-k="${k}"]`), suwak = q('.kino-suwak'), dymek = q('.kino-dymek');
let sceny = [], cel = null, ciagne = false, gralo = false, klatka = 0;

const dlugosc = () => v.duration || sceny.at(-1)?.[1] || 1;
const teraz = () => cel ?? v.currentTime;
const zegar = t => { t = Math.floor(t + .05); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const scena = t => (sceny.find(s => t < s[1]) || sceny.at(-1) || [''])[0];
const koniec = () => teraz() >= dlugosc() - .15;
function rysuj() {
  const d = Math.round(dlugosc()), t = koniec() ? d : teraz();
  suwak.style.setProperty('--ile', Math.min(1, t / dlugosc()));
  suwak.setAttribute('aria-valuemax', d);
  suwak.setAttribute('aria-valuenow', Math.round(t));
  suwak.setAttribute('aria-valuetext', `${zegar(t)} z ${zegar(d)}, ${scena(t)}`);
  const napis = `${zegar(t)} / ${zegar(d)}`;
  if (q('.kino-czas').textContent !== napis) q('.kino-czas').textContent = napis;
}
function przycisk() {
  const gra = ciagne ? gralo : !v.paused, stan = gra ? 'Pauza' : koniec() ? 'Obejrzyj jeszcze raz' : 'Odtwórz';
  if (b('graj').getAttribute('aria-label') === stan) return;
  b('graj').innerHTML = ik(gra ? PAUZA : koniec() ? ZNOWU : GRAJ);
  b('graj').setAttribute('aria-label', stan);
}
function petla() { cancelAnimationFrame(klatka); rysuj(); if (!v.paused && okno.open) klatka = requestAnimationFrame(petla); }
/* przeglądarka szuka jednego miejsca naraz: podczas ciągnięcia pamiętamy tylko ostatnie */
function przewin(t) {
  cel = Math.max(0, Math.min(t, dlugosc() - .05));
  if (!v.seeking) v.currentTime = cel;
  rysuj(); przycisk();
}
v.onseeked = () => { if (cel != null && Math.abs(v.currentTime - cel) > .04) v.currentTime = cel; else { cel = null; rysuj(); przycisk(); } };
function graj() {
  q('.kino-blad').hidden = true;
  if (koniec()) przewin(0);
  const p = v.play();
  if (p) p.catch(() => przycisk());
}
const przelacz = () => v.paused ? graj() : v.pause();

/* na telefonie trzymanym pionowo film jest obrócony, więc suwak biegnie na ekranie z góry na dół */
function miejsce(e) {
  const r = q('.kino-tor').getBoundingClientRect(), u = r.height > r.width ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
  return Math.max(0, Math.min(1, u));
}
function pokazDymek(u) {
  const t = u * dlugosc();
  dymek.hidden = false; dymek.style.setProperty('--gdzie', u);
  dymek.firstElementChild.textContent = scena(t); dymek.lastElementChild.textContent = zegar(t);
}
suwak.addEventListener('pointerdown', e => {
  if (e.button) return;
  suwak.setPointerCapture(e.pointerId);
  gralo = !v.paused; ciagne = true; v.pause();
  suwak.classList.add('ciagne');
  const u = miejsce(e); przewin(u * dlugosc()); pokazDymek(u);
});
suwak.addEventListener('pointermove', e => {
  if (ciagne) { const u = miejsce(e); przewin(u * dlugosc()); pokazDymek(u); }
  else if (e.pointerType === 'mouse') pokazDymek(miejsce(e));
});
function pusc() {
  if (!ciagne) return;
  ciagne = false; suwak.classList.remove('ciagne'); dymek.hidden = true;
  if (gralo && !koniec()) graj(); else przycisk();
}
suwak.addEventListener('pointerup', pusc);
suwak.addEventListener('pointercancel', pusc);
suwak.addEventListener('lostpointercapture', pusc);
suwak.addEventListener('pointerleave', () => { if (!ciagne) dymek.hidden = true; });

b('graj').onclick = przelacz;
b('zamknij').onclick = () => okno.close();
v.onclick = przelacz;
v.onplay = () => { przycisk(); petla(); };
v.onpause = v.onended = () => { rysuj(); przycisk(); };
v.ondurationchange = rysuj;
v.onerror = () => {
  if (!okno.open || !v.getAttribute('src')) return;
  const p = q('.kino-blad'); p.hidden = false;
  p.textContent = navigator.onLine ? 'Nie udało się wczytać filmu. Zamknij okno i spróbuj jeszcze raz.' : 'Bez internetu działają tylko filmy zapisane wcześniej. Treść filmu jest też w tekście pod obrazkiem.';
};
/* w ukrytej karcie dźwięk leciałby dalej */
document.addEventListener('visibilitychange', () => { if (document.hidden && !v.paused) v.pause(); });
okno.addEventListener('close', () => { v.pause(); cancelAnimationFrame(klatka); document.documentElement.classList.remove('kino-gra'); });
okno.addEventListener('keydown', e => {
  const skok = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 }[e.key];
  if (skok) { e.preventDefault(); przewin(teraz() + skok); }
  else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); przewin(e.key === 'End' ? dlugosc() : 0); }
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
    if (dotad !== zrodlo || v.getAttribute('src') !== zrodlo) {
      sceny = JSON.parse(f.dataset.sceny); cel = null; v.poster = f.querySelector('img').src; v.src = zrodlo; dotad = zrodlo;
      q('.kino-tor').style.setProperty('--kreski', sceny.slice(0, -1).map(s => { const x = s[1] / sceny.at(-1)[1] * 100; return `linear-gradient(90deg,transparent calc(${x}% - 1px),#1c1613 calc(${x}% - 1px) calc(${x}% + 1px),transparent calc(${x}% + 1px))`; }).join(','));
    }
    document.documentElement.classList.add('kino-gra');
    okno.showModal(); rysuj(); przycisk(); graj();
    b('graj').focus({ preventScroll: true });
  };
}
})();
