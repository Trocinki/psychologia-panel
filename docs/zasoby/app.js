/* psychologia-panel – skrypt strony. Bez bibliotek (poza qrcode.js na stronie ustawień).
   Dane tylko w localStorage tej przeglądarki:
   pp-ustawienia  {motyw, tryb, rozmiar, odliczanie}
   pp-postep      {v, l:{"przedmiot/slug":{s:{sekcja:ts}, z:{sekcja:ts}, o:"sekcja", t:ts}}, q:{"przedmiot/slug#q-id":[ocena, ts, odstęp w dniach]}, ost:"przedmiot/slug"}
   pp-odpowiedzi  {"przedmiot/slug#q-id": "tekst"}
   pp-zamkniete   {"przedmiot/slug#z-id": 1 dobrze, 0 źle} – ostatni wynik pytań zamkniętych
                  (w postępie lekcji także n:{sekcja:1} – sekcje odznaczone ręcznie)
   pp-powtorka    {d:"RRRR-MM-DD", n: ile pytań zrobiono dziś w „Powtórce na dziś”, wiecej: o ile powiększono porcję}
   pp-nowosci-filmy "1" po pokazaniu powiadomienia, co jest na stronie
   pp-motyw-pasek "1" po wyborze motywu albo zamknięciu paska „Wybierz swój motyw”
   pp-wprowadzenie "1" po przeczytaniu „Jak się uczyć”
   Strona bywa otwarta w kilku kartach albo wraca z pamięci przeglądarki, więc przed zapisem
   zawsze czytamy aktualny stan i podmieniamy tylko to, co zmieniła ta strona.
*/
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const H = document.documentElement;
const ROOT = H.dataset.root || '';
const STRONA = document.body.dataset.strona || '';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
/* bez polskich znaków i wielkości liter */
const normuj = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const daneJSON = id => { const n = document.getElementById(id); if (!n) return null; try { return JSON.parse(n.textContent); } catch (e) { return null; } };
const wczytaj = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const zapisz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const ICO = {
  flaga: '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg>',
  krzyzyk: '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  ok: '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  pytanie: '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.100-1.500 2.300M12 18h.01"/></svg>',
  udostepnij: '<svg class="ikona-ios" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>'
};

/* ---------- ustawienia i postęp ---------- */
const DOMYSLNE = { motyw: 'morela', tryb: 'auto', rozmiar: 'm', odliczanie: false };
/* wycofane motywy przechodzą na najbliższy; KODY_MOTYWOW to numery w kodach QR, więc kolejność zostaje */
const WYCOFANE = { kakao: 'morela', szalwia: 'zatoka' }, KODY_MOTYWOW = ['morela', 'sliwka', 'kakao', 'szalwia', 'zatoka', 'swiateczny', 'piwonia', 'lawenda'];
const MOZLIWE = { motyw: ['morela', 'piwonia', 'sliwka', 'lawenda', 'zatoka', 'swiateczny'], tryb: ['auto', 'jasny', 'ciemny'], rozmiar: ['s', 'm', 'l'], odliczanie: [true, false] };
const poprawneU = u => (u && WYCOFANE[u.motyw] && (u = { ...u, motyw: WYCOFANE[u.motyw] }), Object.fromEntries(Object.keys(DOMYSLNE).map(k => [k, u && MOZLIWE[k].includes(u[k]) ? u[k] : DOMYSLNE[k]])));
let U = poprawneU(wczytaj('pp-ustawienia', {}));
function czytajP() {
  let p = wczytaj('pp-postep', null);
  if (!p || typeof p !== 'object') p = {};
  p.v = 1; p.l = p.l || {}; p.q = p.q || {};
  return p;
}
let P = czytajP();
/* zapis całości: tylko po imporcie i czyszczeniu */
const zapiszP = () => zapisz('pp-postep', P);
/* zapis zmian jednej lekcji (klucz „przedmiot/slug”) */
function zapiszLekcje(k, ost) {
  const n = czytajP();
  n.l[k] = P.l[k]; if (ost) n.ost = k;
  P = n; zapiszP(); utrwal();
}
/* zapis oceny jednego pytania (0 nie wiem, 1 prawie, 2 wiem)
   przed = ocena sprzed tej próby (null, gdy nie było): poprawienie pomyłki liczy odstęp od niej, a nie od pomyłki */
const OCENY = ['Nie wiem', 'Prawie', 'Wiem'];
function zapiszOcene(k, ocena, przed) {
  const n = czytajP();
  n.q[k] = [ocena, Date.now(), nowyOdstep(przed, ocena)]; P.q = n.q;
  zapisz('pp-postep', n); utrwal();
}
/* prośba do przeglądarki, żeby nie usuwała postępu przy braku miejsca (Firefox pyta o zgodę okienkiem, więc go pomijamy) */
let poproszono = false;
function utrwal() {
  if (poproszono || /Firefox\//.test(navigator.userAgent)) return;
  poproszono = true;
  try { navigator.storage?.persist?.().catch(() => {}); } catch (e) {}
}
const zapiszU = () => { zapisz('pp-ustawienia', U); zastosujU(); };
const mq = matchMedia('(prefers-color-scheme: dark)');
function zastosujU() {
  H.dataset.motyw = U.motyw; H.dataset.rozmiar = U.rozmiar;
  const ciemny = U.tryb === 'ciemny' || (U.tryb === 'auto' && mq.matches);
  H.toggleAttribute('data-ciemny', ciemny);
  const meta = $('meta[name=theme-color]');
  if (meta) meta.content = getComputedStyle(H).getPropertyValue(U.motyw === 'swiateczny' && !ciemny ? '--naglowek-tlo' : '--tlo').trim() || '#fbf6ef';
  $$('[data-motyw-wybor]').forEach(b => b.setAttribute('aria-pressed', b.dataset.motywWybor === U.motyw));
  $$('[data-tryb]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tryb === U.tryb));
}
mq.addEventListener && mq.addEventListener('change', zastosujU);
zastosujU();
/* wybór motywu i trybu: w okienku palety na każdej stronie, na stronie głównej i w Ustawieniach */
document.addEventListener('click', e => {
  const m = e.target.closest('[data-motyw-wybor]'), t = e.target.closest('[data-tryb]');
  if (m) { U.motyw = m.dataset.motywWybor; zapiszU(); zapisz('pp-motyw-pasek', 1); }
  if (t) { U.tryb = t.dataset.tryb; zapiszU(); }
});
(() => {
  const b = $('.paleta-gora'), o = $('#paleta-okno'); if (!b) return;
  const przelacz = otworz => { o.hidden = !otworz; b.setAttribute('aria-expanded', otworz); };
  b.addEventListener('click', () => { document.dispatchEvent(new CustomEvent('pp-dymek')); przelacz(o.hidden); });
  document.addEventListener('click', e => { if (!o.hidden && !o.contains(e.target) && !b.contains(e.target)) przelacz(false); });
  document.addEventListener('focusin', e => { if (!o.hidden && !o.contains(e.target) && e.target !== b) przelacz(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !o.hidden) { przelacz(false); b.focus(); } });
  addEventListener('scroll', () => { if (!o.hidden && H.classList.contains('gora-schowana')) przelacz(false); }, { passive: true });
})();
/* zmiany z innej karty albo powrót przyciskiem „wstecz” do strony z pamięci przeglądarki */
let poZmianie = null;
function odswiezStan() { U = poprawneU(wczytaj('pp-ustawienia', {})); zastosujU(); P = czytajP(); poZmianie && poZmianie(); }
window.addEventListener('storage', e => { if (e.key === null || e.key === 'pp-ustawienia' || e.key === 'pp-postep') odswiezStan(); });
window.addEventListener('pageshow', e => { if (e.persisted) odswiezStan(); });

/* ---------- komunikat ---------- */
let toastT;
function toast(tekst, przycisk, fn, czas = 6000) {
  $$('.toast').forEach(n => n.remove());
  const t = el(`<div class="toast" role="status"><span>${esc(tekst)}</span>${przycisk ? `<button type="button">${esc(przycisk)}</button>` : ''}</div>`);
  if (przycisk) t.querySelector('button').onclick = () => { t.remove(); fn && fn(); };
  document.body.append(t);
  clearTimeout(toastT);
  if (czas) toastT = setTimeout(() => t.remove(), czas);
}

/* ---------- service worker (offline) ---------- */
let odswiezam = false;
if (navigator.serviceWorker && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (odswiezam) location.reload(); });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(ROOT + 'sw.js').then(reg => {
      const pokaz = w => {
        try { if (sessionStorage.getItem('pp-pozniej')) return; } catch (e) {}
        toast('Jest nowsza wersja strony.', 'Odśwież', () => { odswiezam = true; w.postMessage('skipWaiting'); }, 0);
        const t = $('.toast'), z = el('<button type="button" class="pozniej">Później</button>');
        z.onclick = () => { t.remove(); try { sessionStorage.setItem('pp-pozniej', '1'); } catch (e) {} };
        t.append(z);
      };
      if (reg.waiting && navigator.serviceWorker.controller) pokaz(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) pokaz(w); });
      });
    }).catch(() => {});
  });
}

/* Kod QR mógł powstać na nowszej wersji strony niż ta, którą trzyma pamięć offline: wtedy pobierz nową i przeładuj z tym samym kodem. */
async function wczytajNowszaWersje() {
  if (!navigator.serviceWorker || !navigator.serviceWorker.controller || sessionStorage.getItem('pp-qr-nowsza')) return false;
  const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return false;
  await reg.update();
  const w = reg.installing || reg.waiting; if (!w) return false;
  if (w.state !== 'installed') await new Promise((ok, zle) => { w.addEventListener('statechange', () => w.state === 'installed' ? ok() : w.state === 'redundant' && zle(new Error('instalacja'))); setTimeout(zle, 20000); });
  sessionStorage.setItem('pp-qr-nowsza', '1'); odswiezam = true; w.postMessage('skipWaiting');
  return true;
}

/* ---------- instalacja aplikacji ---------- */
const ua = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID = /Android/.test(ua);
const FIREFOX = /Firefox\//.test(ua);
const W_APCE = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok/.test(ua);
const SAMSUNG = /SamsungBrowser\//.test(ua);
const CHROME = /Chrome\//.test(ua) && !SAMSUNG && !/Firefox|FxiOS|OPR\/|wv\)/.test(ua);
const SAFARI_MAC = !IOS && /Macintosh/.test(ua) && /Version\/[\d.]+.*Safari/.test(ua);
/* gdzie jesteśmy, słowami: postęp jest osobny w każdej przeglądarce, więc przy przenoszeniu trzeba to nazwać */
const MIEJSCE = () => {
  if (zainstalowana()) return 'w tej aplikacji';
  if (W_APCE || /; wv\)/.test(ua)) return 'w oknie otwartym wewnątrz innej aplikacji';
  const n = [[/Firefox\/|FxiOS/, 'Firefox'], [/SamsungBrowser/, 'Samsung Internet'], [/Edg/, 'Edge'], [/OPR\/|OPT\//, 'Opera'], [/Chrome\/|CriOS/, 'Chrome'], [/Safari\//, 'Safari']].find(x => x[0].test(ua));
  return n ? `w przeglądarce ${n[1]}` : 'w tej przeglądarce';
};
const zainstalowana = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let odroczony = window.__ppInstalacja || null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); odroczony = e; rysujInstalacje(); });
window.addEventListener('appinstalled', () => { odroczony = null; rysujInstalacje(); toast('Zainstalowano. Ikona jest na ekranie głównym.'); });

function instrukcjaInstalacji() {
  if (zainstalowana()) return '<p>Aplikacja jest już zainstalowana na tym urządzeniu i działa też bez internetu.</p>';
  if (odroczony) return `<p>Strona otworzy się jak zwykła aplikacja, z własną ikoną, i będzie działać bez internetu.</p><button class="btn" type="button" data-zainstaluj>Zainstaluj aplikację</button>`;
  if (W_APCE) return `<p>Ta strona jest otwarta wewnątrz innej aplikacji (np. Messengera albo Instagrama), a tam nie da się jej zainstalować.</p><p>Wybierz z menu tej aplikacji <b>„Otwórz w przeglądarce”</b>${IOS ? ' (Safari)' : ' (Chrome)'} i tam stuknij przycisk <b>„Aplikacja”</b> na górze strony.</p>`;
  if (IOS) return `<p>Na iPhonie i iPadzie nie ma przycisku instalacji, ale da się to zrobić w czterech krokach:</p>
    <div class="instr"><ol>
      <li>Otwórz tę stronę w <b>Safari</b>.</li>
      <li>Stuknij <b>Udostępnij</b> ${ICO.udostepnij} na dolnym pasku (na iPadzie jest u góry). Jeśli go tam nie ma, stuknij najpierw <b>trzy kropki</b> obok paska adresu.</li>
      <li>Przewiń listę w dół i wybierz <b>„Do ekranu początkowego”</b>.</li>
      <li>Jeśli widzisz przełącznik otwierania strony jako aplikacji, zostaw go włączony. Stuknij <b>„Dodaj”</b>. Ikona pojawi się na ekranie początkowym.</li>
    </ol></div>`;
  if (SAMSUNG) return `<p>To jest przeglądarka Samsung Internet. Otwórz jej menu i wybierz <b>dodanie strony do ekranu startowego</b>. Nazwa tej opcji zależy od wersji przeglądarki.</p><p>Jeśli jej nie widzisz, otwórz tę stronę w <b>Chrome</b> i stuknij przycisk <b>„Aplikacja”</b> na górze strony.</p>`;
  if (ANDROID && !CHROME) return `<p>Ta przeglądarka nie instaluje stron jako aplikacji.</p><p>Otwórz tę stronę w <b>Chrome</b> i stuknij przycisk <b>„Aplikacja”</b> na górze strony.</p>`;
  if (ANDROID) return `<p>Chrome nie przygotował jeszcze instalacji. Zdarza się to przy pierwszym wejściu na stronę.</p><p>Odśwież stronę i stuknij „Aplikacja” jeszcze raz. Jeśli dalej nic się nie dzieje, stuknij menu <b>⋮</b> w prawym górnym rogu Chrome i wybierz <b>„Zainstaluj aplikację”</b>.</p>`;
  if (FIREFOX) return '<p>Firefox na komputerze nie instaluje stron jako aplikacji. Otwórz tę stronę w Chrome albo Edge i kliknij ikonę instalacji po prawej stronie paska adresu.</p>';
  if (SAFARI_MAC) return '<p>W Safari na Macu wybierz z menu <b>Plik → Dodaj do Docka</b>.</p>';
  return '<p>W Chrome lub Edge kliknij ikonę instalacji po prawej stronie paska adresu albo wybierz z menu <b>⋮ → „Zainstaluj…”</b>.</p>';
}
function rysujInstalacje() {
  const mozna = !zainstalowana() && (odroczony || IOS || ANDROID);
  $$('[data-instaluj-otworz]').forEach(b => {
    b.classList.toggle('ukryte', !mozna);
    const t = b.querySelector('span'); if (t) t.textContent = innerWidth <= 1040 ? 'Aplikacja' : 'Zainstaluj aplikację';
  });
  $$('[data-instalacja]').forEach(n => {
    const karta = n.closest('[data-karta-instalacji]');
    if (karta) {
      const pokaz = !zainstalowana() && (odroczony || IOS || ANDROID) && !wczytaj('pp-bez-instalacji', false);
      karta.classList.toggle('ukryte', !pokaz);
    }
    n.innerHTML = instrukcjaInstalacji();
  });
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-zainstaluj]') && odroczony) {
    odroczony.prompt();
    odroczony.userChoice.finally(() => { odroczony = null; rysujInstalacje(); });
  }
  if (e.target.closest('[data-nie-teraz]')) { zapisz('pp-bez-instalacji', true); rysujInstalacje(); }
  if (e.target.closest('[data-instaluj-otworz]')) {
    if (odroczony) { odroczony.prompt(); odroczony.userChoice.finally(() => { odroczony = null; rysujInstalacje(); }); return; }
    const dlg = el(`<dialog aria-label="Zainstaluj aplikację"><h2>Zainstaluj aplikację</h2><div>${instrukcjaInstalacji()}</div><div class="wiersz"><button type="button" class="btn drugi" data-zamknij>Zamknij</button></div></dialog>`);
    document.body.append(dlg);
    dlg.querySelector('[data-zamknij]').onclick = () => dlg.close();
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }
});

/* ---------- górny pasek chowa się przy przewijaniu w dół ---------- */
{
  let ostY = scrollY, czeka = false;
  /* link do sekcji: przeglądarka sama przewija i poprawia pozycję (także w górę), a pasek zasłoniłby nagłówek sekcji.
     Dlatego do pierwszego ruchu osoby czytającej pasek zostaje schowany */
  let samo = false;
  try { samo = !!(location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))); } catch (e) {}
  if (samo) ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(z => addEventListener(z, () => { samo = false; }, { once: true, passive: true, capture: true }));
  const krok = () => {
    czeka = false;
    const y = scrollY, d = y - ostY;
    if (samo && y >= 80) H.classList.add('gora-schowana');
    else if (y < 80 || d < -6) H.classList.remove('gora-schowana');
    else if (d > 6 && !$('.przewodnik')) H.classList.add('gora-schowana');
    if (Math.abs(d) > 6 || y < 80) ostY = y;
  };
  addEventListener('scroll', () => { if (!czeka) { czeka = true; requestAnimationFrame(krok); } }, { passive: true });
  if (samo) krok();
  document.addEventListener('focusin', e => { if (e.target.closest('.gora')) H.classList.remove('gora-schowana'); });
}

/* ---------- krótki przewodnik przy pierwszej wizycie ---------- */
function przewodnik(kroki) {
  const widoczny = n => n && n.getBoundingClientRect().width > 0 && getComputedStyle(n).visibility !== 'hidden';
  kroki = kroki.map(k => Object.assign({}, k, { cel: k.cele.map(c => $(c)).find(widoczny) })).filter(k => k.cel);
  if (!kroki.length) return;
  let i = 0, box = null;
  const czysc = () => { if (box) box.remove(); $$('.podswietl').forEach(n => n.classList.remove('podswietl')); };
  const koniec = () => { czysc(); zapisz('pp-przewodnik', 1); removeEventListener('resize', pokaz); };
  function pokaz() {
    czysc();
    if (i >= kroki.length) return koniec();
    const k = kroki[i], c = k.cel;
    H.classList.remove('gora-schowana');
    c.classList.add('podswietl');
    box = el(`<div class="przewodnik" role="dialog" aria-label="Przewodnik"><b>${esc(k.tytul)}</b><p>${k.tekst}</p><div class="wiersz"><span class="krok">${i + 1} z ${kroki.length}</span><span><button type="button" class="pomin">Pomiń</button> <button type="button" class="dalej">${i + 1 < kroki.length ? 'Dalej' : 'Rozumiem'}</button></span></div></div>`);
    document.body.append(box);
    const r = c.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    const dol = r.top > innerHeight / 2;
    let x = r.left + r.width / 2 - w / 2;
    x = Math.max(12, Math.min(x, document.documentElement.clientWidth - w - 12));
    const y = dol ? r.top + scrollY - h - 14 : r.bottom + scrollY + 14;
    box.classList.add(dol ? 'nad' : 'pod');
    box.style.left = (x + scrollX) + 'px'; box.style.top = y + 'px';
    box.style.setProperty('--strz', Math.max(18, Math.min(w - 18, r.left + r.width / 2 - x)) + 'px');
    box.querySelector('.dalej').onclick = () => { i++; pokaz(); };
    box.querySelector('.pomin').onclick = koniec;
    box.querySelector('.dalej').focus({ preventScroll: true });
  }
  addEventListener('resize', pokaz);
  pokaz();
}

/* ---------- wspólne pomocnicze ---------- */
const INDEKS = daneJSON('indeks');
function lekcjaZIndeksu(klucz) {
  if (!INDEKS) return null;
  const [pid, slug] = klucz.split('/');
  const p = INDEKS.przedmioty.find(x => x.id === pid);
  const l = p && p.lekcje.find(x => x.slug === slug);
  return l ? { p, l } : null;
}
/* ściąga na końcu lekcji jest dodatkiem: nie liczy się do postępu. Zostaje na liście sekcji w indeksie, bo można ją
   oznaczyć zakładką, a kody QR z różnych wersji strony opierają się na tej samej liście. Starszy zapis s.sciaga zostaje nietknięty */
const SCIAGA = 'sciaga', doPrzerobienia = l => l.sekcje.filter(s => s[0] !== SCIAGA);
function postepLekcji(pid, l) {
  const st = P.l[pid + '/' + l.slug];
  if (!st || !st.s) return 0;
  return doPrzerobienia(l).filter(s => st.s[s[0]]).length;
}
function postepPrzedmiotu(p) {
  let z = 0, w = 0;
  p.lekcje.forEach(l => { w += doPrzerobienia(l).length; z += postepLekcji(p.id, l); });
  return w ? Math.round(100 * z / w) : 0;
}
function dniDo(data) {
  const d = new Date(data + 'T00:00:00'), dzis = new Date(); dzis.setHours(0, 0, 0, 0);
  return Math.round((d - dzis) / 864e5);
}
/* sekcja, od której warto czytać dalej: miejsce, w którym skończono, a jeśli jest przerobione, to następna nieprzerobiona.
   null = lekcja nierozpoczęta albo przerobiona w całości */
function nastepnaSekcja(idy, st) {
  const s = (st && st.s) || {}, i = Math.max(0, idy.indexOf(st && st.o));
  if (!idy.some(x => s[x]) && !(st && st.o)) return null;
  return idy.slice(i).concat(idy.slice(0, i)).find(x => !s[x]) || null;
}
/* co dalej w przedmiocie: {url, tekst}; null = jeszcze nic nie zaczęto */
function coDalej(p) {
  const stan = l => P.l[p.id + '/' + l.slug], ile = l => postepLekcji(p.id, l);
  let od = p.lekcje.findIndex(l => p.id + '/' + l.slug === P.ost);
  if (od < 0) od = p.lekcje.findIndex(l => ile(l) > 0);
  if (od < 0) return null;
  const l = p.lekcje.slice(od).concat(p.lekcje.slice(0, od)).find(x => ile(x) < doPrzerobienia(x).length);
  if (!l) return { url: p.lekcje[od].url, tekst: `Wróć do: ${p.lekcje[od].krotki}`, krotko: p.lekcje[od].krotki };
  const idy = doPrzerobienia(l).map(x => x[0]), sek = nastepnaSekcja(idy, stan(l));
  if (!sek) return { url: l.url, tekst: `Zacznij: ${l.krotki}`, krotko: l.krotki };
  const krotko = `${l.krotki}, sekcja ${idy.indexOf(sek) + 1}`;
  return { url: `${l.url}#${sek}`, tekst: `Czytaj dalej: ${krotko}`, krotko };
}
const zaIle = n => n < 0 ? 'minęło' : n === 0 ? 'dziś' : n === 1 ? 'jutro' : `za ${n} dni`;
const dataPL = s => { const [r, m, d] = s.split('-'); return `${+d}.${m}.${r}`; };

/* ---------- powtórki: kiedy pytanie wraca ----------
   Prosta zasada zamiast rozbudowanego algorytmu: „Nie wiem” wraca jutro, „Prawie” po 2 dniach
   (albo po połowie poprzedniego odstępu), „Wiem” po 3 dniach, a potem po coraz dłuższej przerwie (x2,2, najwyżej 60 dni).
   Przed kolokwium odstęp nie może być dłuższy niż połowa czasu, który do niego został.
   Po ostatnim terminie przedmiotu jego pytania przestają wracać.
   W „Powtórce na dziś” i „Sprawdź się” trudne pytanie wraca też w tej samej sesji (odpytuj). O odstępie decyduje
   wtedy pierwsza odpowiedź danego dnia: późniejsza pokazuje tylko, że coś pamięta się od kilku minut. */
const TERMINY = daneJSON('terminy-dane') || {}; // {przedmiot: [daty]} – tylko przedmioty z bieżącego semestru
const PORCJA = 10;
const dzien = ts => { const d = new Date(ts); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const dzienDaty = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const dzisiaj = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const odstepZapisany = r => r[2] || [1, 2, 3][r[0]];
function nowyOdstep(r, ocena) {
  if (ocena === 0) return 1;
  if (!r) return ocena === 1 ? 2 : 3;
  const byl = odstepZapisany(r), minelo = dzien(Date.now()) - dzien(r[1]);
  if (ocena === 1) return Math.max(2, Math.round(byl / 2));
  if (minelo < byl / 2) return byl; // powtórzone tego samego dnia albo dużo za wcześnie: odstęp nie rośnie
  return Math.min(60, Math.max(3, Math.round(byl * 2.2)));
}
/* najbliższy termin jako numer dnia; Infinity = bez terminu, null = przedmiot już nie wraca w powtórkach */
function terminPrzedmiotu(pid) {
  const t = TERMINY[pid]; if (!t) return null;
  if (!t.length) return Infinity;
  const przyszle = t.map(dzienDaty).filter(d => d >= dzien(Date.now()));
  return przyszle.length ? Math.min(...przyszle) : null;
}
/* numer dnia, w którym pytanie ma wrócić; null = nie wraca */
function kiedyWraca(k) {
  const r = P.q[k], t = terminPrzedmiotu(k.split('/')[0]);
  if (!r || t === null) return null;
  const od = dzien(r[1]);
  return od + Math.min(odstepZapisany(r), Math.max(1, Math.ceil((t - od) / 2)));
}
/* ocenione już dzisiaj: kolejne odpowiedzi w sesji nie zmieniają oceny ani odstępu */
const ocenioneDzis = k => { const r = czytajP().q[k]; return !!r && dzien(r[1]) === dzien(Date.now()); };
/* za ile dni wróci pytanie ocenione dzisiaj; null = już nie wróci */
function wrociOcenione(k) {
  const t = terminPrzedmiotu(k.split('/')[0]), kiedy = kiedyWraca(k);
  return kiedy === null || kiedy > t ? null : kiedy - dzien(Date.now());
}
/* za ile dni wróci pytanie po danej ocenie; null = już nie wróci */
function wrociZa(k, ocena, przed) {
  const t = terminPrzedmiotu(k.split('/')[0]); if (t === null) return null;
  const zostalo = t - dzien(Date.now()), n = Math.min(nowyOdstep(przed, ocena), Math.max(1, Math.ceil(zostalo / 2)));
  return n > zostalo ? null : n;
}
const stanDnia = () => { const s = wczytaj('pp-powtorka', {}); return s.d === dzisiaj() ? s : { d: dzisiaj(), n: 0, wiecej: 0 }; };
/* istnieje(klucz): czy pytanie jest na stronie */
function planPowtorki(istnieje) {
  const dzis = dzien(Date.now()), ocenione = Object.keys(P.q).filter(istnieje), wszystkie = ocenione.map(k => ({ k, kiedy: kiedyWraca(k) })).filter(x => x.kiedy !== null);
  const czekaja = wszystkie.filter(x => x.kiedy <= dzis).map(x => x.k), st = stanDnia();
  const zostalo = Math.max(0, PORCJA + st.wiecej - st.n);
  const pozniej = wszystkie.filter(x => x.kiedy > dzis).map(x => x.kiedy), nast = pozniej.length ? Math.min(...pozniej) : null;
  return { znane: wszystkie.length, poTerminach: !wszystkie.length && ocenione.some(k => k.split('/')[0] in TERMINY), czekaja, ile: Math.min(zostalo, czekaja.length), zrobione: st.n, zaDni: czekaja.length > zostalo ? 1 : nast === null ? null : nast - dzis };
}
const pytan = n => `${n} ${n === 1 ? 'pytanie' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'pytania' : 'pytań'}`;
const odmien = (n, a, b, c) => `${n} ${n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c}`;
const ileSekcji = n => odmien(n, 'sekcja', 'sekcje', 'sekcji');
const minut = n => `ok. ${Math.max(1, Math.round(n * 0.75))} min`;
const kiedySlownie = n => n <= 1 ? 'jutro' : `za ${n} dni`;
const opisPowtorki = s => s.ile ? `${pytan(s.ile)}, ${minut(s.ile)}` : s.zrobione ? 'zrobiona na dziś' : s.zaDni ? `następna ${kiedySlownie(s.zaDni)}` : s.poTerminach ? 'przedmioty są już po terminach' : 'ruszy po pierwszych pytaniach z lekcji';
function istniejePytanie() {
  const PYT = daneJSON('pytania-id') || {}, z = new Set(Object.entries(PYT).flatMap(([l, q]) => q.map(x => l + '#' + x)));
  return k => z.has(k);
}

/* ---------- strona główna ---------- */
function stronaGlowna() {
  poZmianie = stronaGlowna;
  $$('[data-przedmiot]').forEach(n => {
    const p = INDEKS.przedmioty.find(x => x.id === n.dataset.przedmiot);
    if (!p || !p.lekcje.length) return;
    const pr = postepPrzedmiotu(p);
    const i = n.querySelector('.pasek i'); if (i) i.style.width = pr + '%';
    const o = n.querySelector('[data-proc]'); if (o) o.textContent = pr > 0 ? ` · ${pr}% ${p.komplet ? 'przerobione' : 'z gotowych'}` : '';
  });
  $$('[data-do]').forEach(n => { if (dniDo(n.dataset.do) < 0) { if (n.dataset.potem) n.textContent = n.dataset.potem; else n.remove(); } });
  const duzy = $('[data-wyrozniony]');
  const k = $('#kontynuuj');
  if (P.ost) {
    const z = lekcjaZIndeksu(P.ost), dalej = z && coDalej(z.p);
    if (dalej) {
      const btn = duzy && duzy.dataset.przedmiot === z.p.id && duzy.querySelector('[data-czytaj]');
      if (btn) { btn.href = ROOT + dalej.url; btn.textContent = dalej.tekst; }
      else if (k) {
        k.href = ROOT + dalej.url;
        k.innerHTML = `<span class="tekst"><span class="mute">Wróć do:</span> <b>${esc(dalej.krotko)}</b></span><span class="strz" aria-hidden="true">›</span>`;
        k.classList.remove('ukryte');
      }
    }
  }
  const pow = planPowtorki(istniejePytanie()), skr = $('#powtorka-skrot'), karta = $('#powtorka-stan');
  if (skr) {
    skr.classList.toggle('ukryte', !pow.ile);
    skr.innerHTML = `<span class="tekst"><b>Powtórka na dziś</b> <span class="mute">${pytan(pow.ile)}</span></span><span class="strz" aria-hidden="true">›</span>`;
  }
  if (karta) karta.textContent = opisPowtorki(pow);
  $$('.terminy-lista [data-termin]').forEach(n => { if (dniDo(n.dataset.termin) < 0) n.remove(); });
  const tp = $('.terminy-panel'); if (tp && !$('.terminy-lista li', tp)) tp.remove();
  terminy();
  if (!wczytaj('pp-przewodnik', null) && !location.hash && !$('.przewodnik')) setTimeout(() => przewodnik([
    { cele: ['.kafle .kafel', '.lista .poz'], tytul: 'Przedmioty', tekst: 'Kliknij przedmiot, żeby zobaczyć jego lekcje, pojęcia i pytania do sprawdzenia się.' },
    { cele: ['.paleta-gora'], tytul: 'Motyw', tekst: 'Tu zmienisz kolory strony i włączysz tryb ciemny. Wielkość tekstu jest w Ustawieniach.' },
    { cele: ['.nav a[href$="ustawienia.html"]', '.zakladki a[href$="ustawienia.html"]'], tytul: 'Postęp zostaje w tej przeglądarce', tekst: 'Nie ma kont. Żeby mieć postęp też na drugim urządzeniu albo zrobić kopię, wejdź tutaj i przenieś go plikiem albo kodem QR.' }
  ]), 400);
  /* raz: zachęta do wyboru motywu. Kto już go zmienił albo zamknął pasek, nie zobaczy go więcej */
  const mp = $('#motyw-pasek'), nowe = nowosci();
  if (mp && !nowe && !wczytaj('pp-motyw-pasek', null) && U.motyw === DOMYSLNE.motyw) {
    mp.classList.remove('ukryte');
    mp.querySelector('.zamknij').addEventListener('click', () => { zapisz('pp-motyw-pasek', 1);
      const schowaj = () => mp.classList.add('ukryte');
      if (!RUCH() || !mp.animate) return schowaj();
      mp.animate([{ height: mp.offsetHeight + 'px', opacity: 1, overflow: 'clip' }, { height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, overflow: 'clip' }], { duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = schowaj;
    });
    // zostaje do wyjścia ze strony, żeby dało się przymierzyć kilka motywów
    mp.querySelector('.kolka').addEventListener('click', e => { if (e.target.closest('button')) mp.querySelector('p').textContent = 'Motyw zmienisz też później, ikonką palety u góry'; });
    mp.querySelector('p').setAttribute('role', 'status');
  }
  const ozn = $('#oznaczone-licznik');
  if (ozn) {
    const n = Object.values(P.l).reduce((a, l) => a + Object.keys(l.z || {}).length, 0);
    ozn.textContent = n ? `${n} ${n === 1 ? 'sekcja' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'sekcje' : 'sekcji'}` : 'nic jeszcze';
  }
}
/* raz na przeglądarkę: co jest na stronie poza tekstem. Tylko na panelu i nigdy razem z przewodnikiem:
   nowa osoba zobaczy to dopiero, gdy wróci na panel. Oddaje true, jeśli powiadomienie się pokaże */
function nowosci() {
  const n = $('#nowosci');
  if (!n || location.hash || !wczytaj('pp-przewodnik', null) || wczytaj('pp-nowosci-filmy', null)) return false;
  if (!n.hidden) return true;
  const zamknij = () => {
    zapisz('pp-nowosci-filmy', 1);
    if (!RUCH() || !n.animate) { n.hidden = true; return; }
    n.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 180, easing: 'ease-in' }).onfinish = () => { n.hidden = true; };
  };
  n.querySelectorAll('button').forEach(b => { b.onclick = zamknij; });
  setTimeout(() => {
    n.hidden = false;
    setTimeout(() => { if (!n.hidden && !document.hidden) zapisz('pp-nowosci-filmy', 1); }, 4000);
  }, 900);
  return true;
}
function terminy() {
  $$('[data-termin]').forEach(n => {
    const za = n.querySelector('.za');
    if (!za) return;
    const d = dniDo(n.dataset.termin);
    za.textContent = U.odliczanie && d >= 0 ? zaIle(d) : '';
    za.classList.toggle('ukryte', !(U.odliczanie && d >= 0));
  });
}

/* ---------- strona przedmiotu ---------- */
function stronaPrzedmiotu() {
  const pid = document.body.dataset.przedmiot;
  const p = INDEKS && INDEKS.przedmioty.find(x => x.id === pid);
  if (!p) return;
  poZmianie = stronaPrzedmiotu;
  $$('[data-lekcja]').forEach(n => {
    const l = p.lekcje.find(x => x.slug === n.dataset.lekcja);
    if (!l) return;
    const st = P.l[pid + '/' + l.slug], z = postepLekcji(pid, l), lista = doPrzerobienia(l), ile = lista.length;
    $$('.odc i', n).forEach((x, i) => x.classList.toggle('z', !!(st && st.s && lista[i] && st.s[lista[i][0]])));
    n.querySelector('[data-stan]').textContent = z === 0 ? 'do przeczytania' : z >= ile ? 'przerobiona' : `${z} z ${ile} sekcji`;
  });
  const cz = $('[data-czytaj]'), dalej = coDalej(p);
  if (cz && dalej) { cz.href = ROOT + dalej.url; cz.textContent = dalej.tekst; }
  const nz = $('#nz-powtorka');
  if (nz) { const pow = planPowtorki(istniejePytanie()); nz.classList.toggle('gl', pow.ile > 0); nz.querySelector('[data-ile]').textContent = opisPowtorki(pow); }
  $$('.term[data-termin]').forEach(n => { if (dniDo(n.dataset.termin) < 0) n.remove(); });
  terminy();
}

/* ---------- jak się uczyć ---------- */
function stronaJak() {
  // Poradnik pokazuje się sam tylko raz: kto wróci i kliknie lekcję jeszcze raz, trafi już do niej
  try { localStorage.setItem('pp-wprowadzenie', '1'); } catch (e) {}
  const dalej = new URLSearchParams(location.search).get('dalej'), baza = new URL(ROOT || './', location.href);
  let cel = null;
  try { const u = new URL(dalej, location.origin); if (dalej && u.origin === location.origin && u.pathname.startsWith(baza.pathname)) cel = u; } catch (e) {}
  if (!cel) return;
  const [, pid, plik] = cel.pathname.slice(baza.pathname.length).match(/^p\/([^/]+)\/([^/]*)$/) || [];
  const p = INDEKS && INDEKS.przedmioty.find(x => x.id === pid), l = p && p.lekcje.find(x => x.slug + '.html' === plik);
  const co = l ? ['Twoja lekcja', l.krotki, 'Przejdź do lekcji'] : p ? ['Twój przedmiot', p.nazwa, 'Przejdź do przedmiotu'] : ['Wybrana strona', '', 'Przejdź dalej'];
  const pasek = $('#do-celu');
  pasek.querySelector('span').innerHTML = esc(co[0]) + (co[1] ? `: <b>${esc(co[1])}</b>` : '');
  const a = pasek.querySelector('a'); a.textContent = co[2]; a.href = cel.href;
  // bez śladu w historii: „wstecz” z lekcji nie wraca do poradnika
  a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); location.replace(cel.href); });
  $('#pierwszy-raz [data-gdzie]').textContent = l ? 'do lekcji' : p ? 'do przedmiotu' : 'dalej';
  [pasek, $('#pierwszy-raz')].forEach(x => x.classList.remove('ukryte'));
  $('#koniec-poradnika').classList.add('ukryte');
  document.documentElement.classList.add('z-paskiem');
}

/* ---------- animacje za osiągnięcia ----------
   Celowo rzadkie: raz za ukończenie lekcji i raz za ukończenie przedmiotu (pp-nagrody), a w powtórce raz dziennie.
   Stan końcowy jest w CSS, animacje tylko do niego prowadzą, więc przy ograniczonym ruchu widać od razu gotowy ekran. */
const RUCH = () => !matchMedia('(prefers-reduced-motion:reduce)').matches;
/* zmiana treści bez skoku strony: nowa treść działa od razu, a wysokość dochodzi do niej płynnie.
   wymiana = true: poprzednia treść gaśnie w tle jako nieklikalna kopia */
function plynnie(n, zmien, wymiana) {
  if (!RUCH() || !n.animate || !n.offsetHeight) return zmien();
  const h0 = n.offsetHeight, stara = wymiana && n.firstElementChild;
  n.getAnimations().forEach(a => a.id === 'plynnie' && a.cancel());
  n.querySelectorAll(':scope > .duch').forEach(x => x.remove());
  let duch = null;
  const gora = x => (x.firstElementChild || x).getBoundingClientRect().top - n.getBoundingClientRect().top, y = stara && gora(stara);
  if (stara) {
    duch = stara.cloneNode(true);
    Object.assign(duch.style, { top: stara.offsetTop + 'px', left: stara.offsetLeft + 'px', width: stara.offsetWidth + 'px' });
    duch.classList.add('duch'); duch.inert = true; duch.setAttribute('aria-hidden', 'true');
    [duch, ...duch.querySelectorAll('[id]')].forEach(x => x.removeAttribute('id'));
  }
  zmien();
  const h1 = n.offsetHeight;
  // marginesy kopii nie sklejają się z sąsiadami, więc wyrównanie do miejsca, w którym tekst był przed chwilą
  if (duch) { n.append(duch); duch.style.top = parseFloat(duch.style.top) + y - gora(duch) + 'px'; duch.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'ease-out', fill: 'forwards' }).onfinish = () => duch.remove(); }
  if (Math.abs(h1 - h0) > 1) n.animate([{ height: h0 + 'px', overflow: 'clip' }, { height: h1 + 'px', overflow: 'clip' }], { duration: Math.min(360, 200 + Math.abs(h1 - h0) * .4), easing: 'cubic-bezier(.2,.7,.2,1)' }).id = 'plynnie';
}
const LAGODNIE = 'cubic-bezier(.2,.7,.2,1)', SPREZYNA = 'cubic-bezier(.3,1.7,.5,1)';
const animuj = (n, klatki, ms, po = 0, krzywa = LAGODNIE) => n.animate(klatki, { duration: ms, delay: po, easing: krzywa, fill: 'backwards' });
/* symbol rysuje się kreską, część po części; zwraca czas zakończenia */
function rysujKreska(svg, po, ms) {
  $$('path', svg).forEach(p => { const cz = p.getAttribute('d').split(/(?=M)/); if (cz.length > 1) { p.before(...cz.map(d => { const k = p.cloneNode(); k.setAttribute('d', d); return k; })); p.remove(); } });
  const cz = $$('path,circle,rect,line,ellipse,polygon', svg), dl = cz.map(c => Math.max(6, c.getTotalLength())), suma = dl.reduce((a, b) => a + b, 0);
  let t = po;
  cz.forEach((c, i) => {
    const d = dl[i], czas = Math.max(140, ms * d / suma);
    c.animate([{ strokeDasharray: `${d} ${d + 9}`, strokeDashoffset: d, opacity: 0 }, { opacity: 1, offset: 0.04 }, { strokeDasharray: `${d} ${d + 9}`, strokeDashoffset: 0 }], { duration: czas, delay: t, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'backwards' });
    t += czas * 0.82;
  });
  return t + ms * 0.05;
}
/* drobne kreski i kółka rozsypują się od symbolu; w motywie świątecznym także śnieżynki */
function rozsyp(gdzie, ile, po, zasieg) {
  const zima = H.dataset.motyw === 'swiateczny', k = zima ? ['#b3262e', '#d4a64a', '#4f9a63', 'var(--karta)'] : ['var(--ki)', 'var(--akcent)', 'var(--rozsyp)', 'var(--karta)'];
  for (let i = 0; i < ile; i++) {
    const n = el(zima && i % 3 === 0 ? '<svg class="drobina snieg" viewBox="0 0 24 24"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/></svg>' : `<i class="drobina ${['kreska', 'kolko', 'kropka'][i % 3]}"></i>`);
    n.style.color = k[i % k.length];
    gdzie.append(n);
    const kat = 2 * Math.PI * (i + Math.random() * 0.8) / ile, r = zasieg * (0.55 + 0.45 * Math.random()), x = Math.cos(kat) * r * 1.15, y = Math.sin(kat) * r * 0.85, o = (Math.random() - 0.5) * 540;
    n.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 0 }, { opacity: 1, offset: 0.08 },
      { transform: `translate(${x}px,${y}px) rotate(${o * 0.7}deg) scale(1)`, opacity: 1, offset: 0.55, easing: 'cubic-bezier(.4,0,.8,.6)' },
      { transform: `translate(${x * 1.08}px,${y + 70 + 60 * Math.random()}px) rotate(${o}deg) scale(.8)`, opacity: 0 }],
      { duration: 1300 + 700 * Math.random(), delay: po + 90 * Math.random(), easing: 'cubic-bezier(.1,.75,.3,1)', fill: 'both' }).finished.then(() => n.remove(), () => {});
  }
}
/* wianek wokół symbolu: jeden łuk za każdą przerobioną sekcję */
function wianek(ile) {
  const p = kat => `${(100 + 95 * Math.cos(kat)).toFixed(2)} ${(100 + 95 * Math.sin(kat)).toFixed(2)}`, krok = 2 * Math.PI / ile, luz = Math.min(0.075, krok * 0.16);
  const luki = Array.from({ length: ile }, (_, i) => { const a = i * krok - Math.PI / 2; return `<path d="M${p(a + luz)}A95 95 0 ${krok - 2 * luz > Math.PI ? 1 : 0} 1 ${p(a + krok - luz)}"/>`; }).join('');
  return `<svg class="wianek" viewBox="0 0 200 200"><g class="tor">${luki}</g><g class="luki">${luki}</g></svg>`;
}
/* pełny ekran w kolorze przedmiotu. symbole: jeden (lekcja) albo wszystkie (przedmiot)
   polka = {lekcje: [{symbol, zrobiona}], ja: która to, opis}: symbol ukończonej lekcji ląduje wśród pozostałych */
function nagroda({ symbole, tytul, nazwa, opis, odcinki, przyciski, polka }) {
  const wiele = symbole.length > 1;
  const dlg = el(`<dialog class="nagroda${wiele ? ' cala' : ''}" aria-labelledby="nagroda-t"><div class="nagroda-s" tabindex="-1">
    <div class="nagroda-obraz" aria-hidden="true" style="--ile:${symbole.length > 6 || symbole.length < 4 ? 3 : Math.ceil(symbole.length / 2)}">${symbole.map(s => `<span class="tarcza">${s}</span>`).join('')}${wiele ? '' : wianek(odcinki) + '<i class="fala"></i><i class="fala"></i>'}<span class="zrodlo"></span></div>
    <h2 id="nagroda-t">${esc(tytul)}</h2><p class="nagroda-n">${esc(nazwa)}</p>
    ${wiele ? `<span class="odc" aria-hidden="true">${'<i class="z"></i>'.repeat(odcinki)}</span>` : ''}<p class="nagroda-o">${esc(opis)}</p>
    ${polka ? `<div class="polka"><div aria-hidden="true">${polka.lekcje.map(l => `<span${l.zrobiona ? ' class="z"' : ''}>${l.symbol}</span>`).join('')}</div><p>${esc(polka.opis)}</p></div>` : ''}
    <div class="wiersz">${przyciski}</div></div></dialog>`);
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  dlg.querySelector('.nagroda-s').focus({ preventScroll: true });
  if (RUCH()) {
    const sz = Math.min(innerWidth, innerHeight), zr = $('.zrodlo', dlg);
    dlg.animate([{ clipPath: 'circle(0% at 50% 42%)' }, { clipPath: 'circle(120% at 50% 42%)' }], { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)' });
    const tarcze = $$('.tarcza', dlg); let t = 420;
    tarcze.forEach((n, i) => {
      const pocz = t; t = rysujKreska(n.firstElementChild, pocz, wiele ? 620 : 1500);
      animuj(n, [{ backgroundColor: 'transparent', boxShadow: '0 0 0 transparent' }, {}], 420, t - 60);
      if (!wiele) animuj(n, [{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: 0.35 }, { transform: 'scale(1)' }], 520, t - 40);
      if (wiele) t = pocz + 230;
    });
    if (wiele) { t += 520; tarcze.forEach((n, i) => animuj(n, [{ transform: 'translateY(0)' }, { transform: 'translateY(-12px) scale(1.06)', offset: 0.4 }, { transform: 'none' }], 520, t + i * 60)); }
    /* łuki wianka zapalają się po kolei razem z rysowaniem symbolu; na koniec wianek lekko odbija i rozchodzą się dwie fale */
    const luki = $$('.luki path', dlg), odstep = 1500 / Math.max(1, luki.length);
    luki.forEach((n, i) => { const d = n.getTotalLength(); n.animate([{ strokeDasharray: `${d} ${d + 9}`, strokeDashoffset: d, opacity: 0 }, { opacity: 1, offset: 0.1 }, { strokeDasharray: `${d} ${d + 9}`, strokeDashoffset: 0 }], { duration: Math.max(240, odstep * 1.5), delay: 420 + i * odstep, easing: LAGODNIE, fill: 'backwards' }); });
    if (!wiele) animuj($('.wianek', dlg), [{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: 0.35 }, { transform: 'scale(1)' }], 620, t + 20);
    $$('.fala', dlg).forEach((n, i) => animuj(n, [{ transform: 'scale(1)', opacity: 0 }, { opacity: 0.55, offset: 0.06 }, { transform: `scale(${1.75 + i * 0.35})`, opacity: 0 }], 1300, t + 40 + i * 220, 'cubic-bezier(.15,.6,.3,1)'));
    rozsyp(zr, wiele ? 44 : 28, t, sz * (wiele ? 0.62 : 0.5));
    rozsyp(zr, wiele ? 30 : 16, t + (wiele ? 480 : 260), sz * (wiele ? 0.8 : 0.66));
    const wejdz = (s, po) => { const n = $(s, dlg); if (n) animuj(n, [{ opacity: 0, transform: 'translateY(14px)' }, {}], 460, t + po); };
    wejdz('h2', 120); wejdz('.nagroda-n', 220); wejdz('.nagroda-o', 420); wejdz('.wiersz', 560);
    $$('.odc i', dlg).forEach((n, i) => animuj(n, [{ transform: 'scaleX(0)', opacity: 0 }, {}], 300, t + 300 + i * Math.min(60, 600 / odcinki)));
    /* symbol przelatuje na swoje miejsce wśród lekcji przedmiotu */
    if (polka) {
      const cel = $$('.polka span', dlg)[polka.ja], duzy = $('.tarcza', dlg), a = duzy.getBoundingClientRect(), b = cel.getBoundingClientRect(), start = t + 760, lot = 640;
      wejdz('.polka', 500); // dopiero po zmierzeniu, bo wejście przesuwa półkę
      const kopia = duzy.cloneNode(true); kopia.classList.add('lot'); kopia.setAttribute('aria-hidden', 'true');
      Object.assign(kopia.style, { left: a.left + 'px', top: a.top + dlg.scrollTop + 'px', width: a.width + 'px' });
      dlg.append(kopia);
      const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2, sk = b.width / a.width;
      kopia.animate([{ transform: 'none', opacity: 0 }, { transform: 'translateY(-10px) scale(.96)', opacity: 1, offset: 0.12, easing: 'cubic-bezier(.45,0,.25,1)' }, { transform: `translate(${x}px,${y}px) scale(${sk})`, opacity: 1 }], { duration: lot, delay: start, fill: 'both' }).finished.then(() => kopia.remove(), () => {});
      animuj(kopia, [{}, { backgroundColor: 'var(--ki)' }], lot * .8, start + lot * .15).effect.updateTiming({ fill: 'both' });
      animuj($('.sym', kopia), [{}, { stroke: 'var(--nki)' }], lot * .8, start + lot * .15).effect.updateTiming({ fill: 'both' });
      const pusty = { background: 'transparent', color: 'transparent', boxShadow: 'inset 0 0 0 1.5px color-mix(in srgb,var(--ki) 45%,transparent)' };
      animuj(cel, [pusty, pusty], 40, start + lot - 40);
      animuj(cel, [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.35 }, { transform: 'scale(1)' }], 460, start + lot);
    }
    /* stuknięcie w trakcie: od razu widać całość. Przyciski działają dopiero, gdy je widać */
    let gotowe = false;
    const koniec = () => { gotowe = true; };
    setTimeout(koniec, t + 900);
    const pomin = e => { if (gotowe) return; e.preventDefault(); e.stopPropagation(); dlg.getAnimations({ subtree: true }).forEach(a => a.finish()); koniec(); };
    dlg.addEventListener('click', pomin, true);
    dlg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pomin(e); }, true);
  }
  dlg.addEventListener('click', e => { if (e.target.closest('[data-zamknij]')) dlg.close(); });
}

/* ---------- lekcja ---------- */
function stronaLekcji() {
  const D = daneJSON('lekcja-dane');
  if (!D) return;
  const K = D.klucz;
  let L;
  const wezL = () => { L = P.l[K] = Object.assign({ s: {}, z: {}, n: {} }, P.l[K]); };
  wezL();
  const zapiszL = ost => { P.l[K] = L; zapiszLekcje(K, ost); };
  const sekcje = $$('.tresc section[id]:not([data-widmo])');
  const liczone = sekcje.filter(s => s.id !== SCIAGA); // tylko te liczą się do postępu
  const tytulSek = s => s.dataset.tytul || s.id;

  /* przyciski „Oznacz” i stopki sekcji */
  sekcje.forEach(s => {
    const glowa = s.querySelector('.sek-glowa');
    if (glowa) {
      const b = el(`<button type="button" class="oznacz" aria-pressed="false" aria-label="Oznacz sekcję" title="Oznacz sekcję, żeby do niej wrócić">${ICO.flaga}</button>`);
      b.addEventListener('click', () => {
        if (L.z[s.id]) delete L.z[s.id]; else L.z[s.id] = Date.now();
        zapiszL(); odswiez();
        toast(L.z[s.id] ? 'Oznaczono. Wszystkie oznaczone sekcje są w „Moje oznaczone”.' : 'Usunięto oznaczenie.', L.z[s.id] ? 'Pokaż' : null, () => location.href = ROOT + 'oznaczone.html', 4000);
      });
      glowa.append(b);
    }
    const st = el(`<div class="sek-stopka">${s.id === SCIAGA ? '' : '<button type="button" class="btn drugi maly-btn przerobiona" aria-pressed="false"></button>'}<button type="button" class="zglos">Zgłoś błąd</button></div>`);
    st.querySelector('.zglos').addEventListener('click', () => zglos(s));
    st.querySelector('.przerobiona')?.addEventListener('click', () => przelacz(s.id));
    s.append(st);
    s.append(el('<div class="wartownik" aria-hidden="true" style="height:1px"></div>'));
  });

  function odswiez() {
    const zrob = liczone.filter(s => L.s[s.id]).length;
    const proc = liczone.length ? 100 * zrob / liczone.length : 0;
    const pas = $('.postep-lekcji i'); if (pas) pas.style.width = proc + '%';
    $$('.przerobiona').forEach(b => {
      const id = b.closest('section').id, z = !!L.s[id];
      b.setAttribute('aria-pressed', z);
      b.innerHTML = z ? ICO.ok + 'Przerobiona' : 'Oznacz jako przerobioną';
      b.title = z ? 'Kliknij, żeby cofnąć' : '';
    });
    $$('.spis li[data-sek]').forEach(li => {
      const id = li.dataset.sek;
      li.classList.toggle('zrob', id !== SCIAGA && !!L.s[id]);
      const bt = li.querySelector('.st'); if (bt) bt.setAttribute('aria-pressed', !!L.s[id]);
      let f = li.querySelector('.flaga');
      if (L.z[id] && !f) li.querySelector('a').append(el(`<span class="flaga" title="Oznaczona">${ICO.flaga.replace('class="ik"', 'class="ik" style="width:16px;height:16px;fill:currentColor"')}</span>`));
      if (!L.z[id] && f) f.remove();
    });
    sekcje.forEach(s => {
      const b = s.querySelector('.oznacz'); if (!b) return;
      b.setAttribute('aria-pressed', !!L.z[s.id]);
    });
    $$('.okl .odc i').forEach(i => i.classList.toggle('z', !!L.s[i.dataset.sek]));
    $$('[data-spis-licznik],[data-postep-tekst]').forEach(n => n.textContent = `${zrob} z ${liczone.length} sekcji`);
    const dalej = $('#czytaj-dalej');
    if (dalej) {
      const idy = liczone.map(s => s.id), sciaga = zrob === liczone.length && document.getElementById(SCIAGA);
      const cel = sciaga || document.getElementById(nastepnaSekcja(idy, L));
      dalej.classList.toggle('ukryte', !cel);
      if (cel) { dalej.href = '#' + cel.id; dalej.textContent = sciaga ? 'Przejdź do ściągi' : `Czytaj dalej: ${tytulSek(cel)}`; }
    }
  }

  /* nagroda za ukończenie lekcji albo całego przedmiotu: każda tylko raz, bez powtórek przy odznaczaniu i zaznaczaniu */
  const PID = K.split('/')[0], cala = () => liczone.length > 0 && liczone.every(s => L.s[s.id]);
  const zrobiona = l => { const s = l.slug === K.split('/')[1] ? L.s : (P.l[PID + '/' + l.slug] || {}).s || {}; return l.sekcje.every(x => s[x]); };
  const calyPrzedmiot = () => D.komplet && D.calosc.length > 1 && D.calosc.every(zrobiona);
  const zapamietaj = () => { const n = wczytaj('pp-nagrody', {}); if (cala() && !n[K]) n[K] = Date.now(); if (calyPrzedmiot() && !n[PID]) n[PID] = Date.now(); if (Object.keys(n).length) zapisz('pp-nagrody', n); };
  function pokazNagrode(przedmiot) {
    const ja = D.calosc.find(l => l.slug === K.split('/')[1]), i = D.calosc.indexOf(ja);
    if (przedmiot) return nagroda({ symbole: D.calosc.map(l => l.symbol), tytul: 'Cały przedmiot przerobiony', nazwa: D.przedmiot, odcinki: D.calosc.length,
      opis: `${odmien(D.calosc.length, 'lekcja', 'lekcje', 'lekcji')}, ${ileSekcji(D.calosc.reduce((a, l) => a + l.sekcje.length, 0))}`,
      przyciski: `<a class="btn" href="index.html">Wróć do przedmiotu</a><button type="button" class="btn drugi" data-zamknij>Zostań w lekcji</button>` });
    const ukonczone = D.calosc.filter(l => l === ja || zrobiona(l)).length;
    const dalej = D.calosc.slice(i + 1).concat(D.calosc.slice(0, i)).find(l => !zrobiona(l));
    const oc = $$('.tresc .pytanie').map(q => P.q[K + '#' + q.id]).filter(Boolean), wiem = oc.filter(r => r[0] === 2).length;
    nagroda({ symbole: [ja.symbol], tytul: 'Lekcja ukończona', nazwa: D.tytul, odcinki: liczone.length,
      polka: D.calosc.length > 1 ? { lekcje: D.calosc.map(l => ({ symbol: l.symbol, zrobiona: l === ja || zrobiona(l) })), ja: i, opis: `${ukonczone} z ${D.calosc.length} lekcji przedmiotu` } : null,
      opis: ileSekcji(liczone.length) + (wiem ? `, „wiem” przy ${wiem} z ${$$('.tresc .pytanie').length} pytań` : ''),
      przyciski: (dalej ? `<a class="btn" href="${esc(dalej.slug)}.html">Następna: ${esc(dalej.krotki)}</a>` : '<a class="btn" href="index.html">Wróć do przedmiotu</a>') + '<button type="button" class="btn drugi" data-zamknij>Zostań w lekcji</button>' });
  }
  /* ćwiczenie z przyciskami (.km-…) jest skończone, gdy pokaże wynik */
  const cwGotowe = new Set(), maCwiczenie = s => !!s.querySelector('.km-przyciski'), samoCwiczenie = s => maCwiczenie(s) && !s.querySelector('.pytanie');
  liczone.filter(maCwiczenie).forEach(s => new MutationObserver(() => { if (/^Wynik/.test(s.querySelector('.km-zdanie')?.textContent || '')) cwGotowe.add(s.id); }).observe(s.querySelector('.km-przyciski').closest('.interakcja'), { childList: true, subtree: true, characterData: true }));
  let ruch = 0; ['pointerdown', 'keydown', 'input', 'scroll'].forEach(n => addEventListener(n, () => { ruch = Date.now(); }, { passive: true, capture: true }));
  /* gdy sekcja zaliczyła się sama, animacja czeka, aż ktoś skończy zadania z tej sekcji albo przewinie dalej */
  function moznaNagrodzic(s) {
    if (!s) return true;
    if (Date.now() - ruch < 1500) return false;
    if (s.querySelector('.wartownik').getBoundingClientRect().top < innerHeight * 0.3) return true;
    return $$('.pytanie', s).every(q => P.q[K + '#' + q.id]) && !s.querySelector('.zamkniete[open]') && (!maCwiczenie(s) || cwGotowe.has(s.id));
  }
  let czekaNagroda = false;
  function sprawdzNagrode(sama) {
    const byly = wczytaj('pp-nagrody', {});
    if (czekaNagroda || !cala() || (byly[K] && (byly[PID] || !calyPrzedmiot()))) return;
    czekaNagroda = true;
    const probuj = () => {
      if (!cala()) { czekaNagroda = false; return; }
      /* nie w trakcie pisania odpowiedzi, przy otwartym oknie ani w tle */
      if (document.hidden || $('dialog[open]') || document.activeElement?.matches('textarea,input') || !moznaNagrodzic(sama)) return setTimeout(probuj, 700);
      const przedmiot = calyPrzedmiot() && !wczytaj('pp-nagrody', {})[PID];
      zapamietaj(); czekaNagroda = false; pokazNagrode(przedmiot);
    };
    setTimeout(probuj, 600);
  }

  /* sekcja przerobiona = przewinięta do końca ORAZ widoczna na ekranie wystarczająco długo
     (ok. 1/4 czasu czytania, min. 4 s, maks. 45 s). Ręczne odznaczenie wyłącza automat dla tej sekcji. */
  const czas = {}, prog = {}, widoczne = new Set(), koniecWidoczny = new Set();
  liczone.forEach(s => {
    const slowa = (s.textContent.match(/\S+/g) || []).length;
    prog[s.id] = Math.min(45, Math.max(4, slowa * 0.06)); czas[s.id] = 0;
  });
  const tylkoCwiczenie = new Set(liczone.filter(samoCwiczenie).map(s => s.id)); // zalicza je zrobienie ćwiczenia, nie czas
  function sprawdzAuto() {
    let zm = null;
    const zalicz = id => { if (!L.s[id] && !L.n[id]) { L.s[id] = Date.now(); zm = id; } };
    koniecWidoczny.forEach(id => { if (czas[id] >= prog[id] && !tylkoCwiczenie.has(id)) zalicz(id); });
    cwGotowe.forEach(id => { if (tylkoCwiczenie.has(id)) zalicz(id); });
    if (zm) { zapiszL(); odswiez(); sprawdzNagrode(document.getElementById(zm)); }
  }
  function przelacz(id) {
    if (L.s[id]) { delete L.s[id]; L.n[id] = 1; } else { L.s[id] = Date.now(); delete L.n[id]; }
    zapiszL(); odswiez(); sprawdzNagrode();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.spis .st'); if (!b) return;
    przelacz(b.closest('li').dataset.sek);
  });
  if ('IntersectionObserver' in window) {
    const ioS = new IntersectionObserver(w => w.forEach(x => x.isIntersecting ? widoczne.add(x.target.id) : widoczne.delete(x.target.id)), { threshold: 0 });
    liczone.forEach(s => ioS.observe(s));
    const ioK = new IntersectionObserver(w => w.forEach(x => { const id = x.target.closest('section').id; x.isIntersecting ? koniecWidoczny.add(id) : koniecWidoczny.delete(id); }), { rootMargin: '0px 0px -10% 0px' });
    liczone.forEach(s => ioK.observe(s.querySelector('.wartownik')));
    setInterval(() => {
      if (document.hidden) return;
      widoczne.forEach(id => czas[id] += 1);
      sprawdzAuto();
    }, 1000);
  }

  /* bieżąca sekcja i miejsce, w którym skończono */
  let biez = null, zapisT = 0, czeka = false;
  function sledz() {
    czeka = false;
    const prog = innerHeight * 0.3;
    let teraz = sekcje[0];
    for (const s of sekcje) { if (s.getBoundingClientRect().top < prog) teraz = s; else break; }
    if (!teraz || teraz === biez) return;
    biez = teraz;
    $$('.spis li[data-sek]').forEach(li => li.classList.toggle('teraz', li.dataset.sek === teraz.id));
    const spisEl = $('.spis'), akt = spisEl && spisEl.querySelector('li.teraz');
    if (akt && spisEl.scrollHeight > spisEl.clientHeight) {
      const r = akt.getBoundingClientRect(), rs = spisEl.getBoundingClientRect();
      if (r.top < rs.top + 40 || r.bottom > rs.bottom - 40) spisEl.scrollTop += r.top - rs.top - rs.height / 3;
    }
    if (scrollY > 200) {
      L.o = teraz.id; L.t = Date.now();
      clearTimeout(zapisT); zapisT = setTimeout(zapiszMiejsce, 600);
    }
  }
  function zapiszMiejsce() { if (zapisT) { clearTimeout(zapisT); zapisT = 0; zapiszL(true); } }
  addEventListener('pagehide', zapiszMiejsce);
  document.addEventListener('visibilitychange', () => { if (document.hidden) zapiszMiejsce(); });
  addEventListener('scroll', () => { if (!czeka) { czeka = true; requestAnimationFrame(sledz); } }, { passive: true });

  /* spis treści na telefonie */
  const sm = $('#spis-mobil');
  if (sm) {
    const dlg = el(`<dialog aria-label="Spis treści"><h2>Spis treści</h2></dialog>`);
    const spis = $('.spis');
    sm.addEventListener('click', () => {
      dlg.querySelectorAll('.spis').forEach(n => n.remove());
      const kop = spis.cloneNode(true);
      kop.querySelector('.spis-narzedzia')?.remove();
      kop.querySelectorAll('a').forEach(a => a.addEventListener('click', () => dlg.close()));
      dlg.append(kop);
      if (!dlg.querySelector('.zamknij')) dlg.append(el('<div class="wiersz"><button class="btn drugi zamknij" type="button">Zamknij</button></div>'));
      dlg.querySelector('.zamknij').onclick = () => dlg.close();
      dlg.showModal();
    });
    document.body.append(dlg);
  }

  /* tryb skupienia */
  const wlSkup = on => { H.classList.toggle('skupienie', on); try { sessionStorage.setItem('pp-skupienie', on ? '1' : ''); } catch (e) {} };
  $$('[data-skupienie]').forEach(b => b.addEventListener('click', () => { wlSkup(true); toast('Tryb skupienia. Wyjście: klawisz Esc albo przycisk w rogu.', null, null, 3500); }));
  $('#wyjdz-skupienie')?.addEventListener('click', () => wlSkup(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && H.classList.contains('skupienie') && !$('dialog[open]')) wlSkup(false); });
  try { if (sessionStorage.getItem('pp-skupienie')) wlSkup(true); } catch (e) {}

  /* zgłoś błąd */
  function zglos(s) {
    const Z = D.zglaszanie || {};
    if (Z.formularz) {
      const nr = sekcje.indexOf(s) + 1;
      const u = new URL(Z.formularz);
      u.searchParams.set('usp', 'pp_url');
      u.searchParams.set(Z.pole_lekcja, `${D.przedmiot ? D.przedmiot + ' – ' : ''}${D.tytul}`);
      u.searchParams.set(Z.pole_sekcja, `${s.id === SCIAGA ? '' : nr + '. '}${tytulSek(s)} (#${s.id})`);
      window.open(u.href, '_blank', 'noopener');
      return;
    }
    const dlg = el(`<dialog aria-label="Zgłoś błąd"><h2>Zgłoś błąd</h2>
      <p class="maly">Lekcja: ${esc(D.tytul)}<br>Sekcja: ${esc(tytulSek(s))}</p>
      <label for="zg-tekst" class="maly">Co jest nie tak? Możesz wkleić fragment i napisać, jak powinno być.</label>
      <textarea id="zg-tekst"></textarea>
      <div class="wiersz">
        ${Z.email ? '<button type="button" class="btn" data-z="email">Wyślij e-mailem</button>' : ''}
        ${Z.github ? `<button type="button" class="btn${Z.email ? ' drugi' : ''}" data-z="github">Wyślij przez GitHub</button>` : ''}
        <button type="button" class="btn drugi" data-z="kopiuj">Skopiuj treść</button>
        <button type="button" class="btn drugi" data-z="anuluj">Anuluj</button>
      </div>
      ${Z.github ? '<p class="maly" style="margin-top:10px">Wysłanie przez GitHub wymaga konta na github.com. Bez konta skopiuj treść i wyślij ją autorowi strony w dowolny sposób.</p>' : ''}
    </dialog>`);
    document.body.append(dlg);
    const tekst = () => `Lekcja: ${D.tytul}\nSekcja: ${tytulSek(s)}\nAdres: ${location.href.split('#')[0]}#${s.id}\n\n${dlg.querySelector('textarea').value.trim()}`;
    dlg.addEventListener('click', e => {
      const b = e.target.closest('[data-z]'); if (!b) return;
      const z = b.dataset.z;
      if (z === 'anuluj') return dlg.close();
      if (!dlg.querySelector('textarea').value.trim() && z !== 'kopiuj') { dlg.querySelector('textarea').focus(); return toast('Najpierw opisz, co jest nie tak.', null, null, 3000); }
      const tyt = `Błąd: ${D.krotki} – ${tytulSek(s)}`;
      if (z === 'github') window.open(`https://github.com/${Z.github}/issues/new?title=${encodeURIComponent(tyt)}&body=${encodeURIComponent(tekst())}`, '_blank', 'noopener');
      if (z === 'email') location.href = `mailto:${Z.email}?subject=${encodeURIComponent(tyt)}&body=${encodeURIComponent(tekst())}`;
      if (z === 'kopiuj') { navigator.clipboard?.writeText(tekst()).then(() => toast('Skopiowano treść zgłoszenia.'), () => toast('Nie udało się skopiować.')); return; }
      dlg.close(); toast('Dziękuję za zgłoszenie.');
    });
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }

  /* pytania zamknięte */
  $$('.tresc .zamkniete').forEach(d => przygotujZamkniete(d, K));

  /* pytania */
  const ODP = wczytaj('pp-odpowiedzi', {});
  $$('.tresc .pytanie').forEach(q => przygotujPytanie(q, K + '#' + q.id, ODP, () => rysujPowtorke()));
  function rysujPowtorke() {
    const box = $('#do-powtorki'); if (!box) return;
    const lista = $$('.tresc .pytanie').filter(q => { const r = P.q[K + '#' + q.id]; return r && r[0] < 2 && q.dataset.powtorka !== 'nie'; });
    if (!lista.length) { box.classList.add('ukryte'); return; }
    box.classList.remove('ukryte');
    box.querySelector('[data-wraca]')?.classList.toggle('ukryte', terminPrzedmiotu(K.split('/')[0]) === null);
    box.querySelector('ul').innerHTML = lista.map(q => {
      const r = P.q[K + '#' + q.id];
      return `<li><a href="#${esc(q.id)}">${esc(q.querySelector('.pyt').textContent.trim())}</a> <span class="maly">(${OCENY[r[0]]})</span></li>`;
    }).join('');
  }
  rysujPowtorke();

  pojecia(D); etykietyZrodel(D);
  tabele(); eksploratory();
  odswiez(); sledz(); podswietlSzukane();
  /* Dawniej lekcję kończyła ściąga. Kto ją wtedy odhaczył, miał już swoją animację. Kto przerobił wszystko oprócz niej,
     dostaje nagrodę teraz, przy pierwszym wejściu do lekcji. Postęp z innego urządzenia odnotowuje polacz() */
  if (cala() && L.s[SCIAGA]) { const n = wczytaj('pp-nagrody', {}); if (!n[K]) { n[K] = Date.now(); zapisz('pp-nagrody', n); } }
  if (calyPrzedmiot() && D.calosc.every(l => (P.l[PID + '/' + l.slug] || {}).s?.[SCIAGA])) zapamietaj();
  sprawdzNagrode();
  { const pod = new URLSearchParams(location.search).get('podglad'); if (pod === 'lekcja' || pod === 'przedmiot') pokazNagrode(pod === 'przedmiot'); } // podgląd niczego nie zapisuje
  poZmianie = () => { wezL(); odswiez(); rysujPowtorke(); };
}

/* pytanie: pole odpowiedzi, Sprawdź, Pomiń z potwierdzeniem, samoocena
   ODP = zapisane odpowiedzi; null w trybie „Sprawdź się”, gdzie wpisany tekst nie jest zapisywany
   miejsce = element na samoocenę poza kartą; wtedy na przyciskach widać też, kiedy pytanie wróci
   sesja = {powrot: pytanie wróciło w tej sesji, kiedy(ocena): „za chwilę”, „na koniec” albo ''} */
function przygotujPytanie(q, klucz, ODP, poOcenie, miejsce, sesja) {
  const odp = q.querySelector('.odpowiedz');
  if (!odp) return;
  const pyt = document.createElement('div'); pyt.className = 'pyt';
  [...q.childNodes].filter(n => n !== odp).forEach(n => pyt.append(n));
  const id = 'o-' + q.id;
  q.innerHTML = '';
  if (!miejsce) q.append(el(`<p class="etk">${ICO.pytanie}Spróbuj z pamięci</p>`));
  q.append(pyt);
  const pole = el(`<div class="pole"><label for="${id}">${ODP ? 'Twoja odpowiedź, jeśli chcesz ją zapisać' : 'Twoja odpowiedź (możesz ją też tylko pomyśleć)'}</label><textarea id="${id}"></textarea></div>`);
  const ster = el('<div class="ster"></div>');
  q.append(pole, ster, odp);
  const ta = pole.querySelector('textarea');
  if (ODP) {
    ta.value = ODP[klucz] || '';
    ta.addEventListener('input', () => {
      const o = wczytaj('pp-odpowiedzi', {});
      if (ta.value) o[klucz] = ta.value; else delete o[klucz];
      zapisz('pp-odpowiedzi', o);
    });
  }
  const gdzie = miejsce || odp;
  let przed = null; // ocena sprzed tej próby
  const ocena = wybrana => {
    let box = gdzie.querySelector('.ocena');
    if (!box) { box = el(`<div class="ocena"><p>Jak poszło?</p><div class="oceny" role="group" aria-label="Jak poszło?">${OCENY.map((n, o) => {
      const za = sesja && (ocenioneDzis(klucz) ? wrociOcenione(klucz) : wrociZa(klucz, o, przed));
      const kiedy = sesja ? [sesja.kiedy(o), za ? kiedySlownie(za) : ''].filter(Boolean).join(' i ') : '';
      return `<button type="button" data-o="${o}" aria-pressed="false">${kiedy ? `<b>${n}</b><span>wróci ${kiedy}</span>` : n}</button>`;
    }).join('')}</div></div>`); gdzie.append(box); }
    if (wybrana == null) return;
    box.querySelectorAll('[data-o]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.o === wybrana));
    const d = q.dataset.powtorka === 'nie' ? null : wrociZa(klucz, wybrana, przed);
    box.querySelector('.po-ocenie')?.remove();
    box.append(el(`<p class="po-ocenie" role="status">Zapisano.${d === null ? '' : ` Pytanie wróci w „Powtórce na dziś” ${kiedySlownie(d)}.`} <button type="button" class="link" data-a="pytaj">Spróbuj jeszcze raz</button></p>`));
  };
  const stan = s => {
    q.classList.toggle('pokazane', s === 'pokaz');
    if (s === 'pytaj') {
      const r = P.q[klucz];
      ster.innerHTML = `<div class="wiersz"><button class="btn" type="button" data-a="pokaz">Sprawdź</button><button class="btn drugi" type="button" data-a="pomin">Pomiń</button>${r && !sesja?.powrot ? `<span class="maly">Ostatnio: ${OCENY[r[0]]}</span>` : ''}</div>`;
      gdzie.querySelector('.ocena')?.remove();
    }
    if (s === 'pomin') ster.innerHTML = `<div class="ostrzezenie"><p>Na pewno? Nawet nieudana próba sprawia, że poprawną odpowiedź lepiej się potem pamięta.</p><div class="wiersz"><button class="btn" type="button" data-a="pytaj">Spróbuję</button><button class="btn drugi" type="button" data-a="pokaz">Tak, pokaż</button></div></div>`;
    if (s === 'pokaz') { ster.innerHTML = ''; przed = P.q[klucz] || null; pole.classList.toggle('puste', !ta.value.trim()); ocena(); }
  };
  const klik = e => {
    const a = e.target.closest('[data-a]'), o = e.target.closest('[data-o]');
    if (a) { plynnie(q, () => stan(a.dataset.a)); (a.dataset.a === 'pokaz' ? gdzie.querySelector('.ocena button') : a.dataset.a === 'pytaj' ? ta : ster.querySelector('button'))?.focus({ preventScroll: true }); }
    if (o) { if (!sesja || !ocenioneDzis(klucz)) zapiszOcene(klucz, +o.dataset.o, przed); if (!miejsce) plynnie(q, () => ocena(+o.dataset.o)); poOcenie && poOcenie(+o.dataset.o); }
  };
  q.addEventListener('click', klik);
  if (miejsce) miejsce.addEventListener('click', klik);
  stan('pytaj');
}

/* pytania zamknięte: zwinięty pasek, po otwarciu jedno pytanie naraz, po wyborze od razu wynik z wyjaśnieniem.
   Nie wchodzą do postępu ani powtórek; pamiętany jest tylko ostatni wynik, żeby pasek pokazywał, co już zrobiono */
function przygotujZamkniete(d, K) {
  const wszystkie = [...d.querySelectorAll('.zamk')].map(z => ({
    id: z.id, pyt: z.querySelector('.pyt').innerHTML, wyj: z.querySelector('.wyjasnienie').innerHTML, stala: 'stala' in z.dataset,
    odp: [...z.querySelectorAll('li')].map(l => ({ t: l.innerHTML, dobra: 'dobra' in l.dataset, czemu: l.dataset.czemu || '' }))
  }));
  const pole = d.querySelector('.zamk-w'), opis = d.querySelector('[data-stan]'), ile = wszystkie.length;
  const wyniki = () => { const w = wczytaj('pp-zamkniete', {}); return wszystkie.map(q => w[K + '#' + q.id]); };
  const zapiszWynik = (q, x) => { const w = wczytaj('pp-zamkniete', {}); w[K + '#' + q.id] = x; zapisz('pp-zamkniete', w); pasek(); };
  const poczatek = opis.textContent;
  function pasek() {
    const w = wyniki(), zrob = w.filter(x => x !== undefined).length, dobrze = w.filter(Boolean).length;
    opis.textContent = !zrob ? poczatek : zrob < ile ? `zrobione ${zrob} z ${ile}` : `dobrze ${dobrze} z ${ile}`;
    d.classList.toggle('komplet', dobrze === ile);
  }
  let kolejka = [], i = 0;
  const start = lista => { kolejka = lista; i = 0; plynnie(pole, pokaz, true); };
  function pokaz() {
    const q = kolejka[i]; let wybrano = false;
    if (!q) return koniec();
    const odp = q.stala ? q.odp : potasuj([...q.odp]);
    pole.innerHTML = `<div class="zamk${i ? ' dalej' : ''}" role="group" aria-labelledby="${esc(q.id)}-t"><p class="maly zamk-nr">Pytanie ${i + 1} z ${kolejka.length}</p>
      <div class="pyt" id="${esc(q.id)}-t" tabindex="-1">${q.pyt}</div>
      <ul class="zamk-odp">${odp.map((o, n) => `<li><button type="button" data-n="${n}"><span class="zn" aria-hidden="true"></span><span>${o.t}</span></button></li>`).join('')}</ul>
      <div class="zamk-wynik" role="status"></div></div>`;
    const przyc = [...pole.querySelectorAll('[data-n]')];
    przyc.forEach(b => b.addEventListener('click', () => {
      if (wybrano) return;
      wybrano = true;
      plynnie(pole, () => wynik(b));
      pole.querySelector('[data-dalej]').focus({ preventScroll: true });
    }));
    const wynik = b => {
      const o = odp[+b.dataset.n];
      b.classList.add('wybrane');
      przyc.forEach((x, n) => {
        x.setAttribute('aria-disabled', 'true');
        if (!odp[n].dobra && x !== b) return;
        x.classList.add(odp[n].dobra ? 'dobra' : 'zla');
        x.querySelector('.zn').innerHTML = odp[n].dobra ? ICO.ok : ICO.krzyzyk;
        x.append(el(`<span class="sr">${odp[n].dobra ? '(dobra odpowiedź)' : '(zła odpowiedź)'}</span>`));
      });
      zapiszWynik(q, o.dobra ? 1 : 0);
      const reszta = odp.filter(x => !x.dobra && x !== o);
      pole.querySelector('.zamk-wynik').innerHTML = `<p><b>${o.dobra ? 'Dobrze.' : 'Nie tym razem.'}</b> ${o.dobra ? '' : esc(o.czemu)}</p>${q.wyj}`;
      pole.querySelector('.zamk').append(el(`<div class="wiersz"><button type="button" class="btn" data-dalej>${i + 1 < kolejka.length ? 'Następne pytanie' : 'Zakończ'}</button><button type="button" class="link" data-reszta>Dlaczego nie pozostałe?</button></div>`));
      pole.querySelector('[data-dalej]').onclick = () => { i++; plynnie(pole, pokaz, true); naPoczatek(); };
      pole.querySelector('[data-reszta]').onclick = e => {
        plynnie(pole, () => {
          e.target.remove();
          pole.querySelector('.zamk-wynik').append(el(`<dl class="zamk-reszta">${reszta.map(x => `<dt>${x.t}</dt><dd>${esc(x.czemu)}</dd>`).join('')}</dl>`));
        });
        pole.querySelector('[data-dalej]').focus({ preventScroll: true });
      };
    };
  }
  /* po przejściu dalej początek pytania ma być na ekranie */
  const widoczne = () => { const zapas = parseFloat(getComputedStyle(d).scrollMarginTop) || 0; if (d.getBoundingClientRect().top < zapas) d.scrollIntoView({ behavior: RUCH() ? 'smooth' : 'auto' }); };
  const naPoczatek = () => { pole.querySelector('.pyt').focus({ preventScroll: true }); widoczne(); };
  function koniec() {
    const w = wyniki(), dobrze = w.filter(Boolean).length, zle = wszystkie.filter((q, n) => !w[n]);
    pole.innerHTML = `<div class="zamk dalej"><p class="pyt" tabindex="-1">Dobrze: ${dobrze} z ${ile}</p><div class="wiersz">${zle.length ? `<button type="button" class="btn" data-zle>${zle.length === 1 ? 'Powtórz błędne pytanie' : 'Powtórz błędne pytania'}</button>` : ''}<button type="button" class="btn drugi" data-od-nowa>Od początku</button></div></div>`;
    pole.querySelector('[data-od-nowa]').onclick = () => { start(wszystkie); naPoczatek(); };
    const z = pole.querySelector('[data-zle]'); if (z) z.onclick = () => { start(zle); naPoczatek(); };
  }
  pole.innerHTML = '';
  const przygotuj = () => {
    if (pole.firstChild) return;
    const w = wyniki(), nowe = wszystkie.filter((q, n) => w[n] === undefined);
    if (nowe.length) { kolejka = nowe; i = 0; pokaz(); } else koniec();
  };
  // treść jest gotowa jeszcze przed otwarciem, żeby pasek rozwinął się od razu do właściwej wysokości
  d.querySelector('summary').addEventListener('click', przygotuj);
  d.addEventListener('toggle', () => d.open && przygotuj());
  pasek();
}

/* położenie dymka przy elemencie: pod nim, a gdy brakuje miejsca, nad nim */
function ustawDymek(dymek, n) {
  const r = n.getBoundingClientRect(), w = dymek.offsetWidth, h = dymek.offsetHeight;
  const x = Math.max(12 + scrollX, Math.min(r.left + scrollX + r.width / 2 - w / 2, scrollX + document.documentElement.clientWidth - w - 12));
  const y = r.bottom + h + 16 > innerHeight && r.top > h + 16 ? r.top + scrollY - h - 8 : r.bottom + scrollY + 8;
  dymek.style.left = x + 'px'; dymek.style.top = y + 'px';
  dymek.style.transformOrigin = `${r.left + scrollX + r.width / 2 - x}px ${y < r.top + scrollY ? '100%' : '0'}`;
}

/* etykiety „z podręcznika”, „spoza zajęć” z podanym źródłem: przycisk, który pokazuje dzieło, rozdział i stronę.
   Etykiety bez źródła rysuje sam CSS i nie są klikalne */
function etykietyZrodel(D) {
  const NAZWY = { podrecznik: 'z podręcznika', lektura: 'z lektury', spoza: 'spoza zajęć' };
  let okno = null, czyj = null;
  const zamknij = fokus => { if (!okno) return; const n = czyj; okno.remove(); okno = czyj = null; n.setAttribute('aria-expanded', 'false'); if (fokus) n.focus({ preventScroll: true }); };
  $$('.tresc [data-skad]').forEach(blok => {
    const zr = D.skad && D.skad[blok.dataset.skad]; if (!zr) return blok.removeAttribute('data-skad');
    const b = el(`<button type="button" class="skad" aria-haspopup="dialog" aria-expanded="false">${NAZWY[blok.dataset.zrodlo]}</button>`);
    b.dataset.rodzaj = blok.dataset.zrodlo;
    if (blok.classList.contains('ramka')) blok.append(b); else blok.prepend(b);
    b.addEventListener('click', e => {
      e.stopPropagation();
      if (czyj === b) return zamknij();
      document.dispatchEvent(new CustomEvent('pp-dymek')); // zamyka otwartą definicję i inne źródło
      czyj = b; b.setAttribute('aria-expanded', 'true');
      okno = el(`<div class="dymek zrodla" role="dialog" aria-label="Źródło" tabindex="-1">${zr.map(z => `<div><b>${esc(z.t)}</b><p>${esc(z.a)}</p>${z.m.map(m => `${m.g ? `<p class="gdzie">${esc(m.g)}</p>` : ''}${m.p ? `<p>${esc(m.p)}</p>` : ''}`).join('')}${z.u ? `<a href="${esc(z.u)}" target="_blank" rel="noopener">Otwórz źródło<span class="sr"> (nowa karta)</span></a>` : ''}</div>`).join('')}</div>`);
      document.body.append(okno); ustawDymek(okno, b); okno.focus({ preventScroll: true });
      okno.addEventListener('focusout', ev => { if (okno && ev.relatedTarget && !okno.contains(ev.relatedTarget) && ev.relatedTarget !== b) zamknij(); });
      okno.addEventListener('keydown', ev => { if (ev.key === 'Tab' && (ev.shiftKey || !okno.querySelector('a') || document.activeElement === [...okno.querySelectorAll('a')].pop())) { ev.preventDefault(); zamknij(true); } });
    });
  });
  document.addEventListener('click', e => { if (okno && !okno.contains(e.target)) zamknij(); });
  document.addEventListener('pp-dymek', () => zamknij());
  /* Esc zamyka najpierw okienko, a dopiero potem tryb skupienia */
  addEventListener('keydown', e => { if (e.key === 'Escape' && okno) { e.stopImmediatePropagation(); zamknij(true); } }, true);
  addEventListener('resize', () => zamknij());
}

/* dymki z definicjami pojęć */
function pojecia(D) {
  const SL = (D && D.pojecia) || {};
  let dymek = null, wl = null, kiedy = 0;
  const zamknij = () => { if (dymek) { dymek.remove(); dymek = null; wl = null; } };
  const otworz = n => {
    const p = SL[n.dataset.p]; if (!p) return;
    if (wl === n) return;
    document.dispatchEvent(new CustomEvent('pp-dymek')); wl = n; kiedy = Date.now(); // zamyka też otwarte źródło
    dymek = el(`<div class="dymek" role="tooltip" id="dymek"><b>${esc(p.termin)}</b><p>${esc(p.definicja)}</p>${D.pojeciaUrl ? `<a href="${ROOT}${D.pojeciaUrl}#p-${esc(n.dataset.p)}">Wszystkie pojęcia przedmiotu</a>` : ''}</div>`);
    document.body.append(dymek);
    ustawDymek(dymek, n);
    n.setAttribute('aria-describedby', 'dymek');
    dymek.addEventListener('mouseleave', ev => { if (!ev.relatedTarget || !ev.relatedTarget.closest || ev.relatedTarget.closest('.pojecie') !== wl) zamknij(); });
  };
  $$('.pojecie[data-p]').forEach(n => {
    if (!SL[n.dataset.p]) return;
    n.tabIndex = 0; n.setAttribute('role', 'button');
    n.addEventListener('mouseenter', () => otworz(n));
    n.addEventListener('mouseleave', e => { setTimeout(() => { if (dymek && !dymek.matches(':hover') && wl === n) zamknij(); }, 120); });
    n.addEventListener('focus', () => otworz(n));
    n.addEventListener('blur', () => setTimeout(() => { if (dymek && !dymek.contains(document.activeElement)) zamknij(); }, 150));
    n.addEventListener('click', e => { e.stopPropagation(); /* najechanie i fokus z tego samego stuknięcia już otworzyły dymek */ if (wl !== n) otworz(n); else if (Date.now() - kiedy > 500) zamknij(); });
  });
  document.addEventListener('click', e => { if (dymek && !dymek.contains(e.target)) zamknij(); });
  document.addEventListener('pp-dymek', zamknij);
  addEventListener('keydown', e => { if (e.key === 'Escape') zamknij(); });
  addEventListener('resize', zamknij);
}

/* tabele porównawcze z zasłoniętymi komórkami */
function tabele() {
  $$('.tresc table').forEach(t => {
    if (t.parentElement.classList.contains('tabela')) return;
    const w = document.createElement('div'); w.className = 'tabela';
    t.before(w); w.append(t);
    if (t.dataset.tytul && !t.querySelector('caption')) t.prepend(el(`<caption>${esc(t.dataset.tytul)}</caption>`));
    const ukr = $$('td.ukryj', t);
    /* tabelę szerszą niż ekran da się przewinąć klawiaturą */
    if (!ukr.length) { w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', t.querySelector('caption')?.textContent || 'Tabela'); }
    if (!ukr.length) return;
    /* etykieta tylko na zasłoniętym polu: na odsłoniętym czytnik ekranu ma przeczytać treść */
    function opisz(c) { if (c.classList.contains('odkryta')) c.removeAttribute('aria-label'); else c.setAttribute('aria-label', 'Pole zasłonięte. Odsłoń'); }
    ukr.forEach(c => {
      c.tabIndex = 0; c.setAttribute('role', 'button'); opisz(c);
      const prz = () => { c.classList.toggle('odkryta'); opisz(c); licz(); };
      c.addEventListener('click', prz);
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); prz(); } });
    });
    const st = el('<div class="tabela-stopka"><button type="button" class="btn drugi maly-btn">Odsłoń wszystko</button><span class="maly"></span></div>');
    w.append(st);
    const b = st.querySelector('button'), info = st.querySelector('span');
    function licz() {
      const od = ukr.filter(c => c.classList.contains('odkryta')).length;
      info.textContent = `Odsłonięte: ${od} z ${ukr.length}. Najpierw spróbuj odpowiedzieć w myślach, potem kliknij pole.`;
      b.textContent = od === ukr.length ? 'Zasłoń wszystko' : 'Odsłoń wszystko';
    }
    b.addEventListener('click', () => { const wsz = ukr.every(c => c.classList.contains('odkryta')); ukr.forEach(c => { c.classList.toggle('odkryta', !wsz); opisz(c); }); licz(); });
    licz();
  });
}

/* klikane schematy */
function eksploratory() {
  $$('.eksplorator').forEach(ex => {
    const info = $$('.eksp-info', ex);
    const mapa = {}; info.forEach(i => { mapa[i.dataset.klucz] = i; i.remove(); });
    const panel = el('<div class="eksp-panel" aria-live="polite"></div>');
    const chipy = el('<div class="chipy"></div>');
    info.filter(i => i.dataset.etykieta).forEach(i => chipy.append(el(`<button type="button" class="chip" data-k="${esc(i.dataset.klucz)}" aria-pressed="false">${esc(i.dataset.etykieta)}</button>`)));
    const fig = ex.querySelector('.schemat');
    fig.querySelector('svg')?.setAttribute('role', 'group');
    fig.after(chipy); ex.append(panel);
    const wybierz = k => {
      $$('[data-pokaz]', ex).forEach(n => n.classList.toggle('wybrany', n.dataset.pokaz === k));
      $$('.chip', chipy).forEach(c => c.setAttribute('aria-pressed', c.dataset.k === k));
      const i = mapa[k] || mapa.start; panel.innerHTML = ''; if (i) panel.append(i.cloneNode(true));
    };
    $$('[data-pokaz]', ex).forEach(n => {
      n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button');
      const et = mapa[n.dataset.pokaz] && mapa[n.dataset.pokaz].dataset.etykieta;
      if (et) n.setAttribute('aria-label', et);
      n.addEventListener('click', () => wybierz(n.dataset.pokaz));
      n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wybierz(n.dataset.pokaz); } });
    });
    chipy.addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) wybierz(c.dataset.k); });
    wybierz('start');
  });
}

/* ---------- pojęcia przedmiotu (wyszukiwarka) ---------- */
function stronaPojec() {
  const s = $('#szukaj'); if (!s) return;
  const norm = normuj;
  const poz = $$('#slownik dl>div'), grupy = $$('#slownik .lit'), litery = $('.abc');
  s.addEventListener('input', () => {
    const q = norm(s.value.trim());
    let n = 0;
    poz.forEach(d => { const ok = !q || norm(d.textContent).includes(q); d.classList.toggle('ukryte', !ok); if (ok) n++; });
    grupy.forEach(g => g.classList.toggle('ukryte', !g.querySelector('dl>div:not(.ukryte)')));
    litery?.classList.toggle('ukryte', !!q);
    $('#szukaj-wynik').textContent = q ? `Znaleziono: ${n}` : '';
  });
}

/* ---------- szukaj we wszystkich lekcjach (dobór wyników: szukaj.js) ---------- */
async function stronaSzukaj() {
  const pole = $('#szukaj'), stan = $('#szukaj-stan'), box = $('#szukaj-wyniki');
  const PODPOWIEDZ = 'Można pisać bez polskich znaków i w dowolnej formie, np. „kompleksu edypa”.';
  const q0 = new URLSearchParams(location.search).get('q') || '';
  if (q0) pole.value = q0; else pole.focus();
  stan.textContent = PODPOWIEDZ;
  let S = null, W = null, ileS = 8, ileP = 3;
  const zaznacz = (t, M) => { let o = '', p = 0; S.trafienia(t, M).forEach(([a, b]) => { o += esc(t.slice(p, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>'; p = b; }); return o + esc(t.slice(p)); };
  const adres = s => ROOT + S.D.lekcje[s.l].u + '#' + s.id;
  const nrSek = s => s.nr ? `sekcja ${s.nr}` : 'na koniec';
  function wynikSekcji(nr) {
    const s = S.D.sekcje[nr], l = S.D.lekcje[s.l], f = S.fragment(nr, W.M);
    let opis;
    if (f) { let p = 0, o = ''; f.tr.forEach(([a, b]) => { o += esc(f.tekst.slice(p, a)) + '<mark>' + esc(f.tekst.slice(a, b)) + '</mark>'; p = b; }); opis = (f.przed ? '… ' : '') + o + esc(f.tekst.slice(p)) + (f.po ? ' …' : ''); }
    else if (S.wZakrytym(nr, W.M)) opis = '<i>Szukane słowo jest tu w zakrytym polu albo odpowiedzi.</i>';
    else { const b = s.b.find(x => typeof x === 'string') || ''; opis = esc(b.length > 150 ? b.slice(0, b.lastIndexOf(' ', 150)) + ' …' : b); }
    return `<li><a class="wyn kol-${esc(l.k)}" href="${esc(adres(s))}" data-s="${esc(s.id)}">${l.s}<span><small>${esc(l.n)} · ${nrSek(s)}</small><b>${zaznacz(s.t, W.M)}</b><span class="wyn-t">${opis}</span></span></a></li>`;
  }
  function wynikPojecia(nr) {
    const p = S.D.pojecia[nr], l = S.D.lekcje[p.l], s = p.s >= 0 && S.D.sekcje[p.s];
    return `<li><a class="wyn poj kol-${esc(l.k)}" href="${esc(s ? adres(s) : ROOT + p.u)}"${s ? ` data-s="${esc(s.id)}"` : ''}><span><b>${zaznacz(p.t, W.M)}</b><span class="wyn-t">${esc(p.d)}</span><small>${esc(l.n)}${s ? ` · ${esc(s.t)}` : ''}</small></span></a></li>`;
  }
  const wynikLekcji = i => { const l = S.D.lekcje[i]; return `<li><a class="wyn lekcja kol-${esc(l.k)}" href="${esc(ROOT + l.u)}">${l.s}<span><small>${esc(l.p)}</small><b>${esc(l.t)}</b></span></a></li>`; };
  const wiecej = (ile, co, tekst) => ile > 0 ? `<button type="button" class="btn drugi maly-btn" data-wiecej="${co}">${tekst} (${ile})</button>` : '';
  function rysuj() {
    if (!W) { box.innerHTML = ''; stan.textContent = PODPOWIEDZ; return; }
    const sek = W.niepelne ? W.sekcje.slice(0, 5) : W.sekcje;
    const popr = W.poprawione.length ? `Pokazuję wyniki dla: ${W.poprawione.map(x => `„${x[1]}”`).join(', ')}. ` : '';
    if (!sek.length && !W.pojecia.length && !W.lekcje.length) {
      box.innerHTML = ''; stan.textContent = 'Nic nie znaleziono. Może tego tematu nie ma w lekcjach. Można też spróbować jednego słowa albo innej nazwy.'; return;
    }
    stan.textContent = popr + (W.niepelne ? 'Żadna sekcja nie zawiera wszystkich tych słów. Najbliższe:' : popr ? '' : `Sekcje: ${sek.length}${W.pojecia.length ? `, pojęcia: ${W.pojecia.length}` : ''}`);
    box.innerHTML = (W.lekcje.length ? `<h2 class="sh">${W.lekcje.length === 1 ? 'Lekcja' : 'Lekcje'}</h2><ul class="wyniki">${W.lekcje.map(wynikLekcji).join('')}</ul>` : '')
      + (W.pojecia.length ? `<h2 class="sh">Pojęcia</h2><ul class="wyniki">${W.pojecia.slice(0, ileP).map(wynikPojecia).join('')}</ul>${wiecej(W.pojecia.length - ileP, 'p', 'Pokaż więcej pojęć')}` : '')
      + (sek.length ? `<h2 class="sh">W lekcjach</h2><ul class="wyniki">${sek.slice(0, ileS).map(wynikSekcji).join('')}</ul>${wiecej(sek.length - ileS, 's', 'Pokaż więcej')}` : '');
  }
  function szukaj() {
    if (!S) return;
    const q = pole.value.trim();
    W = q.length > 1 ? S.szukaj(q) : null; ileS = 8; ileP = 3;
    try { history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname); } catch (e) {}
    rysuj();
  }
  let t = 0;
  pole.addEventListener('input', () => { clearTimeout(t); t = setTimeout(szukaj, 120); });
  pole.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(t); szukaj(); pole.blur(); } });
  box.addEventListener('click', e => {
    const w = e.target.closest('[data-wiecej]');
    if (w) {
      const s = w.dataset.wiecej === 's', byl = s ? ileS : ileP;
      if (s) ileS += 12; else ileP = 99;
      rysuj(); $$('.wyniki', box).at(s ? -1 : W.lekcje.length ? 1 : 0)?.children[byl]?.querySelector('a').focus({ preventScroll: true });
      return;
    }
    /* lekcja podświetli szukane słowa w tej sekcji */
    const a = e.target.closest('a[data-s]');
    if (a) try { sessionStorage.setItem('pp-szukane', JSON.stringify({ s: a.dataset.s, w: [...new Set(W.M.flatMap(m => [...m].filter(x => x[1] > 0.3).map(x => x[0])))] })); } catch (err) {}
  });
  try {
    const odp = await fetch(ROOT + pole.dataset.dane);
    if (!odp.ok) throw new Error(odp.status);
    S = window.PP_SZUKAJ.Szukacz(await odp.json());
    szukaj();
  } catch (err) { stan.textContent = 'Nie udało się wczytać wyszukiwarki. Sprawdź połączenie i odśwież stronę.'; }
}
/* po wejściu z wyszukiwarki: szukane słowa w tej sekcji są podświetlone, a pierwsze z nich widać na ekranie. Zakrytych pól to nie dotyczy. */
function podswietlSzukane() {
  let D = null;
  try { D = JSON.parse(sessionStorage.getItem('pp-szukane')); sessionStorage.removeItem('pp-szukane'); } catch (e) {}
  const sek = D && location.hash === '#' + D.s && document.getElementById(D.s);
  if (!sek || !window.Highlight || !CSS.highlights) return;
  const slowa = new Set(D.w), zakresy = [];
  const it = document.createTreeWalker(sek, NodeFilter.SHOW_TEXT, n => n.parentElement.closest('.ukryj,.odpowiedz,script,button,svg,textarea,.interakcja,.etk,.nr,.sek-stopka,.zamkniete') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (it.nextNode()) {
    const n = it.currentNode;
    for (const m of normuj(n.data).matchAll(/\p{L}+|\p{N}+/gu)) if (slowa.has(m[0])) { const r = new Range(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); zakresy.push(r); }
  }
  if (!zakresy.length) return;
  CSS.highlights.set('szukane', new Highlight(...zakresy));
  setTimeout(() => {
    if (zakresy.some(r => { const p = r.getBoundingClientRect(); return p.height && p.top > 0 && p.bottom < innerHeight * 0.85; })) return;
    zakresy[0].startContainer.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, 300);
}

/* ---------- sprawdź się (tryb pytań) ---------- */
function stronaSprawdz() {
  const D = daneJSON('pytania-dane');
  if (!D) return;
  const box = $('#quiz');
  const parametry = new URLSearchParams(location.search);
  let wybranaLekcja = parametry.get('lekcja') || '';
  let tylkoPowt = parametry.get('powtorka') === '1';
  let bezPodstawy = false;
  const maPodstawe = D.pytania.some(q => q.podstawa);
  const ust = $('#quiz-ustawienia');
  function lista() {
    return D.pytania.filter(q => (!wybranaLekcja || q.lekcja === wybranaLekcja) && (!tylkoPowt || ((P.q[q.klucz] || [2])[0] < 2)) && (!bezPodstawy || !q.podstawa));
  }
  function rysujUst() {
    ust.innerHTML = `<p class="maly">Z której lekcji?</p>
      <div class="wiersz"><button type="button" class="chip" data-l="" aria-pressed="${!wybranaLekcja}">Wszystkie</button>${D.lekcje.map(l => `<button type="button" class="chip" data-l="${esc(l.slug)}" aria-pressed="${wybranaLekcja === l.slug}">${esc(l.krotki)}</button>`).join('')}</div>
      <label class="przelacznik" style="margin-top:16px"><input type="checkbox" id="tylko-powt"${tylkoPowt ? ' checked' : ''}><span>Tylko pytania, które sprawiły trudność (ocenione „Prawie” albo „Nie wiem”)</span></label>${maPodstawe ? `<label class="przelacznik" style="margin-top:12px"><input type="checkbox" id="bez-podstawy"${bezPodstawy ? ' checked' : ''}><span>Tylko wymagania z listy zagadnień (bez pytań z podstawy)</span></label>` : ''}
      <div class="wiersz" style="margin-top:18px"><button type="button" class="btn drugi" id="start-quiz">Zacznij (${pytan(lista().length)})</button></div>`;
    ust.querySelector('#start-quiz').disabled = !lista().length;
  }
  ust.addEventListener('click', e => {
    const c = e.target.closest('[data-l]'); if (c) { wybranaLekcja = c.dataset.l; rysujUst(); }
    if (e.target.closest('#start-quiz')) start();
  });
  ust.addEventListener('change', e => {
    if (e.target.id === 'tylko-powt') { tylkoPowt = e.target.checked; rysujUst(); }
    if (e.target.id === 'bez-podstawy') { bezPodstawy = e.target.checked; rysujUst(); }
  });
  rysujUst();
  const ileP = $('#ile-powtorka'), pow = planPowtorki(istniejePytanie());
  if (ileP) ileP.innerHTML = pow.ile ? `<b>${pow.ile}</b> ${pytan(pow.ile).replace(/^\d+ /, '')}, ${minut(pow.ile)}` : `<span class="mute">${opisPowtorki(pow)}</span>`;
  function start() {
    const pol = $('.pol'); pol.classList.add('ukryte');
    odpytuj(box, potasuj(lista().slice()), null, (wyniki, ile) => {
      box.innerHTML = `<div class="karta panel-d" style="margin-top:16px"><h2>Podsumowanie</h2>
        <p>Odpowiedziano na ${wyniki.length} z ${ile} pytań. Wynik pokazuje pierwsze odpowiedzi, bez powrotów.</p>${wynikiHTML(wyniki)}
        <div class="wiersz"><button class="btn" type="button" id="znowu">Jeszcze raz</button><a class="btn drugi" href="${ROOT}${D.przedmiotUrl}">Wróć do przedmiotu</a></div></div>`;
      box.querySelector('#znowu').onclick = () => { box.innerHTML = ''; pol.classList.remove('ukryte'); rysujUst(); };
    });
  }
}
const potasuj = t => { for (let j = t.length - 1; j > 0; j--) { const k = Math.floor(Math.random() * (j + 1)); [t[j], t[k]] = [t[k], t[j]]; } return t; };
const wynikiHTML = w => `<div class="qz-wynik">${[2, 1, 0].map(o => `<span>${OCENY[o]}: <b>${w.filter(x => x === o).length}</b></span>`).join('')}</div>`;
/* pytania jedno po drugim: wspólne dla „Sprawdź się” i „Powtórki na dziś”.
   „Nie wiem” wraca po czterech innych pytaniach (albo na końcu, gdy zostało ich mniej), „Prawie” raz na końcu sesji,
   razem najwyżej trzy powroty jednego pytania. Do wyniku, licznika i limitu dnia liczy się tylko pierwsza odpowiedź */
const POWROTY = 3, PRZERWA = 4;
const WYGLAD = daneJSON('wyglad') || { kolory: {}, symbole: {} };
const kolorPrzedmiotu = klucz => 'kol-' + (WYGLAD.kolory[klucz.split('/')[0]] || 'piasek');
function odpytuj(box, pytania, poOcenie, naKoniec) {
  const ile = pytania.length, wyniki = [], kolejka = pytania.map(q => ({ q, powroty: 0, prawie: false }));
  let dalej = false, przybylo = false;
  const koniec = () => { H.classList.remove('odpytuje'); scrollTo({ top: 0, behavior: 'instant' }); naKoniec(wyniki, ile); };
  const wroci = (x, o) => x.powroty < POWROTY && (o === 0 || (o === 1 && !x.prawie));
  function pokaz() {
    if (!kolejka.length) return koniec();
    const x = kolejka.shift(), q = x.q, n = wyniki.length;
    const licznik = !x.powroty ? `Pytanie ${n + 1} z ${ile}` : n < ile ? `Za Tobą ${n} z ${ile}` : `Do utrwalenia: ${kolejka.length + 1}`;
    box.innerHTML = `<div class="sku ${kolorPrzedmiotu(q.klucz)}${dalej ? ' dalej' : ''}${przybylo ? ' przybylo' : ''}">
      <div class="sku-g"><button type="button" class="wstecz" id="zakoncz">‹ Zakończ</button><div class="okl-p">${ile > 20 ? `<span class="pasek" aria-hidden="true"><i style="width:${100 * n / ile}%"></i></span>` : `<span class="odc" aria-hidden="true">${pytania.map((_, j) => `<i${j < n ? ' class="z"' : ''}></i>`).join('')}</span>`}<span>${licznik}</span></div></div>
      <div class="karta fisz" tabindex="-1"><p class="z-lekcji">${WYGLAD.symbole[q.klucz.split('#')[0]] || ''}<span>${esc(q.krotki)}</span>${x.powroty ? '<span class="znowu">Jeszcze raz</span>' : ''}${q.podstawa ? '<span class="plakietka-zakres">podstawa, poza wymaganiami</span>' : ''}</p>
        <div class="pytanie" id="${esc(q.id)}">${q.pyt}<div class="odpowiedz">${q.odp}<p class="maly" style="margin-top:12px"><a href="${ROOT}${q.url}#${esc(q.id)}">Pokaż to pytanie w lekcji</a></p></div></div></div>
      <div class="sku-ocena"></div></div>`;
    przygotujPytanie(box.querySelector('.pytanie'), q.klucz, null, o => {
      przybylo = !x.powroty; dalej = true;
      if (przybylo) { wyniki.push(o); poOcenie && poOcenie(o); }
      if (wroci(x, o)) kolejka.splice(o === 0 ? PRZERWA : kolejka.length, 0, { q, powroty: x.powroty + 1, prawie: x.prawie || o === 1 });
      const jest = kolejka.length;
      pokaz();
      if (jest) { scrollTo({ top: 0, behavior: 'instant' }); box.querySelector('.fisz').focus({ preventScroll: true }); }
    }, box.querySelector('.sku-ocena'), { powrot: x.powroty > 0, kiedy: o => !wroci(x, o) ? '' : o === 0 ? 'za chwilę' : 'na koniec' });
    box.querySelector('#zakoncz').onclick = koniec;
  }
  H.classList.add('odpytuje'); scrollTo({ top: 0, behavior: 'instant' });
  pokaz();
}

/* ---------- powtórka na dziś ---------- */
function stronaPowtorki() {
  const pytania = {}; (daneJSON('pytania-dane') || []).forEach(q => pytania[q.klucz] = q);
  const box = $('#powtorka'), tematy = $('#powtorka-tematy'), jest = k => k in pytania, lekcja = k => k.split('#')[0];
  let wToku = false;
  /* najpierw to, co sprawia trudność i ma bliższy termin; najwyżej 4 z jednej lekcji, jeśli jest z czego mieszać */
  function wybierz(czekaja, ile) {
    const dzis = dzien(Date.now()), waga = k => [pytania[k].podstawa ? 1 : 0, P.q[k][0], terminPrzedmiotu(k.split('/')[0]), -(dzis - dzien(P.q[k][1])) / odstepZapisany(P.q[k])];
    const kol = potasuj(czekaja.slice()).map(k => [waga(k), k]).sort(([a], [b]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; return 0; }).map(x => x[1]);
    const licz = {}, wyb = [], reszta = [];
    kol.forEach(k => { const l = lekcja(k); licz[l] = (licz[l] || 0) + 1; (licz[l] <= 4 ? wyb : reszta).push(k); });
    const zostaje = potasuj(wyb.concat(reszta).slice(0, ile)), wynik = [];
    /* układanie: za każdym razem z lekcji, z której zostało najwięcej, byle nie dwa razy z rzędu tej samej */
    while (zostaje.length) {
      const ost = wynik.length ? lekcja(wynik[wynik.length - 1]) : '', ileZ = k => zostaje.filter(x => lekcja(x) === lekcja(k)).length;
      const inne = zostaje.filter(k => lekcja(k) !== ost), k = (inne.length ? inne : zostaje).reduce((a, x) => ileZ(x) > ileZ(a) ? x : a);
      zostaje.splice(zostaje.indexOf(k), 1); wynik.push(k);
    }
    return wynik;
  }
  function rysujTematy() {
    const l = {};
    Object.keys(P.q).filter(k => jest(k) && terminPrzedmiotu(k.split('/')[0]) !== null).forEach(k => { const x = l[lekcja(k)] = l[lekcja(k)] || { n: 0, d: 0, q: pytania[k] }; x.n++; if (P.q[k][0] === 2) x.d++; });
    const w = Object.values(l).filter(x => x.n >= 3 && x.d < x.n).sort((a, b) => a.d / a.n - b.d / b.n).slice(0, 5);
    tematy.classList.toggle('ukryte', !w.length);
    tematy.querySelector('ul').innerHTML = w.map(x => `<li><a href="${ROOT}${x.q.url}">${esc(x.q.krotki)}</a><span class="mute">„wiem”: ${x.d} z ${x.n}</span><span class="pasek" aria-hidden="true"><i style="width:${100 * x.d / x.n}%"></i></span></li>`).join('');
  }
  function start() {
    const s = planPowtorki(jest); if (!s.ile) return ekran();
    wToku = true;
    const kolejka = wybierz(s.czekaja, s.ile), przed = kolejka.map(k => P.q[k][0]);
    odpytuj(box, kolejka.map(k => pytania[k]), () => { const d = stanDnia(); d.n++; zapisz('pp-powtorka', d); }, w => {
      /* niewykorzystany dodatek nie zostaje jako zaległość */
      const d = stanDnia(); d.wiecej = Math.min(d.wiecej, Math.max(0, d.n - PORCJA)); zapisz('pp-powtorka', d);
      wToku = false; ekran(w, w.filter((o, i) => o > przed[i]).length);
    });
  }
  /* koniec dziennej porcji: każda kropka to jedno pytanie. Raz dziennie, bez powtórki po dodatkowych pytaniach */
  function gotoweNaDzis(wyniki, lepiej, s) {
    const n = wyniki.length, r = 58, kropki = wyniki.map((o, i) => { const a = 2 * Math.PI * i / n - Math.PI / 2; return `<circle class="o${o}" cx="${(80 + r * Math.cos(a)).toFixed(1)}" cy="${(80 + r * Math.sin(a)).toFixed(1)}" r="9"/>`; }).join('');
    box.innerHTML = `<div class="karta panel-d powtorka-stan gotowe"><div class="gotowe-r"><svg viewBox="0 0 160 160" aria-hidden="true">${kropki}<path class="ptaszek" d="M58 82l15 15 29-32"/></svg><span class="zrodlo"></span></div>
      <h2>Na dziś gotowe</h2>${wynikiHTML(wyniki)}${lepiej ? `<p class="lepiej">${pytan(lepiej)} lepiej niż ostatnio</p>` : ''}
      <p class="mute">${s.zaDni ? `Następna porcja ${kiedySlownie(s.zaDni)}.` : ''}</p>
      <div class="wiersz"><a class="btn" href="${ROOT}index.html">Przejdź do przedmiotów</a>${s.czekaja.length ? '<button type="button" class="btn drugi" data-wiecej>Chcę jeszcze 5 pytań</button>' : ''}</div></div>`;
    if (!RUCH()) return;
    const k = $$('.gotowe circle', box), krok = Math.min(130, 900 / n);
    k.forEach((c, i) => animuj(c, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380, 200 + i * krok, SPREZYNA));
    const t = 200 + n * krok + 160;
    $('.ptaszek', box).animate([{ strokeDashoffset: 70, strokeDasharray: 70, opacity: 0 }, { opacity: 1, offset: 0.05 }, { strokeDashoffset: 0, strokeDasharray: 70 }], { duration: 460, delay: t, easing: LAGODNIE, fill: 'backwards' });
    animuj($('.gotowe-r svg', box), [{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: 0.4 }, { transform: 'scale(1)' }], 460, t + 300);
    rozsyp($('.gotowe .zrodlo', box), 14, t + 320, 130);
    $$('.gotowe>:not(.gotowe-r)', box).forEach((x, i) => animuj(x, [{ opacity: 0, transform: 'translateY(10px)' }, {}], 420, t + 260 + i * 80));
  }
  function ekran(wyniki, lepiej) {
    const s = planPowtorki(jest);
    if (wyniki && wyniki.length && !s.ile && s.zrobione && !stanDnia().g) {
      zapisz('pp-powtorka', Object.assign(stanDnia(), { g: 1 }));
      gotoweNaDzis(wyniki, lepiej, s); podepnij(); return rysujTematy();
    }
    let t;
    if (s.ile) t = `<h2>${wyniki && wyniki.length ? 'Zostało jeszcze' : 'Na dziś'}</h2><p class="licz"><b>${s.ile}</b> ${pytan(s.ile).replace(/^\d+ /, '')}, ${minut(s.ile)}</p><p>Możesz przerwać w dowolnej chwili, oceny zapisują się od razu.</p><button type="button" class="btn" data-start>${wyniki && wyniki.length ? 'Dokończ' : 'Zacznij'}</button>`;
    else if (s.zrobione) t = `<h2>Na dziś wystarczy</h2>${wyniki && wyniki.length ? wynikiHTML(wyniki) : ''}<p class="mute">${s.zaDni ? `Następna porcja ${kiedySlownie(s.zaDni)}.` : ''}</p>${s.czekaja.length ? '<button type="button" class="btn drugi" data-wiecej>Chcę jeszcze 5 pytań</button>' : ''}`;
    else if (s.znane) t = `<h2>Dziś nic do powtórki</h2><p class="mute">Następne pytania wrócą ${kiedySlownie(s.zaDni)}.</p>`;
    else if (s.poTerminach) t = '<h2>Nic do powtórki</h2><p class="mute">Przedmioty, z których były pytania, są już po terminach.</p>';
    else t = `<h2>Tu pojawią się pytania z lekcji</h2><p class="mute">Odpowiedz w dowolnej lekcji na pytanie i oceń, jak poszło. Od następnego dnia zacznie wracać tutaj.</p><a class="btn" href="${ROOT}index.html">Przejdź do przedmiotów</a>`;
    box.innerHTML = `<div class="karta panel-d powtorka-stan">${t}</div>`;
    podepnij(); rysujTematy();
  }
  function podepnij() {
    const b = box.querySelector('[data-start]'); if (b) b.onclick = start;
    const w = box.querySelector('[data-wiecej]'); if (w) w.onclick = () => { const d = stanDnia(); d.wiecej = d.n - PORCJA + 5; zapisz('pp-powtorka', d); start(); };
  }
  poZmianie = () => { if (!wToku) ekran(); };
  ekran();
  if (new URLSearchParams(location.search).get('podglad') === '1') { gotoweNaDzis([2, 2, 1, 2, 0, 2, 1, 2, 2, 2], 3, { zaDni: 1, czekaja: [] }); podepnij(); } // podgląd niczego nie zapisuje
}

/* ---------- moje oznaczone ---------- */
function stronaOznaczone() {
  const box = $('#oznaczone'); if (!box || !INDEKS) return;
  const rysuj = () => {
    let html = '';
    INDEKS.przedmioty.forEach(p => {
      const poz = [];
      p.lekcje.forEach(l => {
        const st = P.l[p.id + '/' + l.slug];
        if (!st || !st.z) return;
        l.sekcje.forEach(([sid, st2], idx) => { if (st.z[sid]) poz.push(`<li>${WYGLAD.symbole[p.id + '/' + l.slug] || ''}<a href="${ROOT}${l.url}#${esc(sid)}"><span>${esc(l.krotki)}${sid === SCIAGA ? '' : ` · sekcja ${idx + 1}`}</span><b>${esc(st2)}</b></a><button type="button" class="zglos" data-usun="${esc(p.id + '/' + l.slug)}|${esc(sid)}">Usuń oznaczenie</button></li>`); });
      });
      if (poz.length) html += `<div class="grupa ${kolorPrzedmiotu(p.id)}"><h2>${esc(p.nazwa)}</h2><ul class="oznaczone">${poz.join('')}</ul></div>`;
    });
    box.innerHTML = html || '<div class="karta"><p>Nic jeszcze nie oznaczono.</p><p class="mute">W lekcji kliknij zakładkę przy tytule sekcji, do której chcesz wrócić, na przykład bo jest trudna albo ważna na kolokwium. Wszystkie oznaczone sekcje zbierają się tutaj.</p></div>';
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-usun]'); if (!b) return;
    const [k, s] = b.dataset.usun.split('|');
    P = czytajP();
    if (P.l[k] && P.l[k].z) { delete P.l[k].z[s]; zapiszLekcje(k); }
    rysuj();
  });
  rysuj(); poZmianie = rysuj;
}

/* ---------- ustawienia ---------- */
function stronaUstawien() {
  const rysuj = () => {
    $$('[data-rozmiar-wybor]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rozmiarWybor === U.rozmiar));
    const od = $('#odliczanie'); if (od) od.checked = !!U.odliczanie;
  };
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-rozmiar-wybor]'); if (r) { U.rozmiar = r.dataset.rozmiarWybor; zapiszU(); rysuj(); }
  });
  $('#odliczanie')?.addEventListener('change', e => { U.odliczanie = e.target.checked; zapiszU(); });
  rysuj(); poZmianie = rysuj;
  if (IOS) $$('[data-tylko-ios]').forEach(n => n.classList.remove('ukryte'));

  /* menu działów: podświetla ten, który jest na ekranie */
  const men = $$('.ust-menu a'), cele = men.map(a => document.getElementById(a.hash.slice(1)));
  if (men.length) {
    let czeka = false;
    const zaznacz = () => {
      czeka = false;
      let t = 0; cele.forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight * 0.35) t = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) t = men.length - 1;
      men.forEach((a, i) => a.classList.toggle('teraz', i === t));
    };
    addEventListener('scroll', () => { if (!czeka) { czeka = true; requestAnimationFrame(zaznacz); } }, { passive: true });
    zaznacz();
  }

  /* przenoszenie postępu */
  const qrBox = $('#qr-box'), plikInfo = $('#plik-info');
  $('#pokaz-qr')?.addEventListener('click', async () => {
    if (!qrBox.classList.contains('ukryte')) { qrBox.classList.add('ukryte'); $('#pokaz-qr').textContent = 'Pokaż kod'; return; }
    P = czytajP();
    const adres = new URL(ROOT + 'ustawienia.html', location.href).href.split('#')[0] + '#przenies=';
    const kod = zakodujPostep();
    /* adres zwykłymi znakami, reszta w trybie alfanumerycznym: kod ma wtedy o jedną czwartą mniej kratek */
    const q = qrcode(0, kod.length < 700 ? 'M' : 'L'); q.addData(adres + 'm'); q.addData(kod.slice(1), 'Alphanumeric');
    try {
      q.make();
      const n = q.getModuleCount(); let d = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4},${y + 4}h1v1h-1z`;
      qrBox.innerHTML = `<svg class="qr" style="width:min(100%,${Math.max(280, (n + 8) * 4 + 24)}px)" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="Kod QR z postępem" shape-rendering="crispEdges"><rect width="${n + 8}" height="${n + 8}" fill="#fff"/><path d="${d}" fill="#111"/></svg><p class="maly">Kod zawiera tylko postęp i ustawienia, bez treści wpisanych odpowiedzi.</p>`;
    } catch (e) {
      qrBox.innerHTML = '<p class="info">Postępu jest już za dużo, żeby zmieścił się w kodzie QR. Użyj przenoszenia plikiem.</p>';
    }
    qrBox.classList.remove('ukryte'); $('#pokaz-qr').textContent = 'Ukryj kod';
  });
  $('#eksport')?.addEventListener('click', () => {
    P = czytajP();
    const dane = { aplikacja: 'psychologia-panel', wersja: 1, zapisano: new Date().toISOString(), ustawienia: U, postep: P, odpowiedzi: wczytaj('pp-odpowiedzi', {}), zamkniete: wczytaj('pp-zamkniete', {}), wprowadzenie: true };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dane)], { type: 'application/json' }));
    a.download = 'psychologia-panel-postep.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    plikInfo.innerHTML = '<p class="info">Pobrano plik <b>psychologia-panel-postep.json</b>. Znajdziesz go w folderze z pobranymi plikami.</p>';
  });
  const wej = $('#import-plik');
  $('#import')?.addEventListener('click', () => wej.click());
  wej?.addEventListener('change', async () => {
    const f = wej.files[0]; wej.value = '';
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.aplikacja !== 'psychologia-panel' || !d.postep) throw 0;
      potwierdzImport(plikInfo, d.postep, d.ustawienia, d.odpowiedzi, false, d.zamkniete);
    } catch (e) { plikInfo.innerHTML = '<p class="info">To nie jest plik z postępem tej strony. Wybierz plik <b>psychologia-panel-postep.json</b>.</p>'; }
  });

  /* wejście z kodu QR: link z aparatu (także gdy ustawienia były już otwarte) albo skanowanie na tej stronie */
  const importQR = $('#import-qr');
  async function wczytajKod(kod) {
    const pokazImport = () => { importQR.classList.remove('ukryte'); importQR.scrollIntoView(); };
    let d = null;
    try { d = kod[0] === 'm' ? odkodujPostep(kod) : kod[0] === 'k' ? odkodujZwarte(ub64(kod.slice(1))) : rozwin(await rozpakuj(kod)); } catch (e) {}
    if (!d || d.nieznane) {
      importQR.innerHTML = '<p>Sprawdzam, czy jest nowsza wersja strony…</p>'; pokazImport();
      if (location.hash !== '#przenies=' + kod) history.replaceState(null, '', '#przenies=' + kod);
      try { if (await wczytajNowszaWersje()) return; } catch (e) {}
    }
    try { sessionStorage.removeItem('pp-qr-nowsza'); } catch (e) {}
    if (d) potwierdzImport(importQR, d, d.u, null, true);
    else importQR.innerHTML = '<p>Nie udało się odczytać kodu. Odśwież stronę na obu urządzeniach i zeskanuj kod jeszcze raz albo użyj przenoszenia plikiem.</p>';
    pokazImport();
  }
  const kodZ = t => (t.match(/#przenies=(.+)$/) || [])[1];
  const zAdresu = () => { const k = kodZ(location.hash); if (k) wczytajKod(k); };
  addEventListener('hashchange', zAdresu); zAdresu();
  const skan = $('#skanuj-qr');
  if (skan && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) { skan.classList.remove('ukryte'); skan.addEventListener('click', () => skanuj(kodZ, wczytajKod)); }

  $('#wyczysc')?.addEventListener('click', () => {
    const dlg = el(`<dialog aria-label="Wyczyść postęp"><h2>Wyczyścić postęp?</h2><p>Znikną przerobione sekcje, oznaczenia, oceny pytań i wpisane odpowiedzi na tym urządzeniu. Ustawienia wyglądu zostaną. Tego nie da się cofnąć, chyba że wcześniej wyeksportowano plik.</p><div class="wiersz"><button class="btn" type="button" data-t>Tak, wyczyść</button><button class="btn drugi" type="button" data-n>Anuluj</button></div></dialog>`);
    document.body.append(dlg);
    dlg.querySelector('[data-n]').onclick = () => dlg.close();
    dlg.querySelector('[data-t]').onclick = () => { P = { v: 1, l: {}, q: {} }; zapiszP(); zapisz('pp-odpowiedzi', {}); zapisz('pp-powtorka', {}); zapisz('pp-nagrody', {}); zapisz('pp-zamkniete', {}); dlg.close(); toast('Postęp wyczyszczony.'); };
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  });
}
/* skaner kodu QR na stronie: postęp trafia dokładnie tu, gdzie ktoś go szuka, bez pośrednictwa domyślnej przeglądarki */
function skanuj(kodZ, gotowe) {
  const dlg = el(`<dialog aria-label="Zeskanuj kod" class="skaner"><h2>Zeskanuj kod</h2><div class="kadr"><video playsinline muted></video></div><p role="status">Włączam aparat…</p><div class="wiersz"><button type="button" class="btn drugi" data-n>Anuluj</button></div></dialog>`);
  const film = dlg.querySelector('video'), stan = dlg.querySelector('[role=status]');
  let obraz = null, koniec = false;
  dlg.querySelector('[data-n]').onclick = () => dlg.close();
  dlg.addEventListener('close', () => { koniec = true; if (obraz) obraz.getTracks().forEach(t => t.stop()); dlg.remove(); });
  document.body.append(dlg); dlg.showModal();
  (async () => {
    obraz = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (koniec) return obraz.getTracks().forEach(t => t.stop());
    film.srcObject = obraz; await film.play();
    const czytaj = await czytnikQR();
    stan.textContent = 'Skieruj aparat na kod tak, żeby wypełnił ramkę.';
    while (!koniec) {
      const t = film.videoWidth ? await czytaj(film) : '';
      if (koniec) return;
      if (t) {
        const k = kodZ(t);
        if (k) { dlg.close(); return gotowe(k); }
        stan.textContent = 'To inny kod QR. Pokaż na drugim urządzeniu kod z Ustawień tej strony.';
      }
      await new Promise(r => setTimeout(r, 120));
    }
  })().catch(e => {
    if (koniec) return;
    dlg.querySelector('.kadr').remove();
    stan.textContent = e && e.name === 'NotAllowedError' ? 'Strona nie ma zgody na aparat. Zezwól na niego w ustawieniach przeglądarki i spróbuj jeszcze raz albo przenieś postęp plikiem.' : 'Nie udało się włączyć aparatu. Przenieś postęp plikiem.';
  });
}
/* wbudowany czytnik ma Chrome na Androidzie; w innych przeglądarkach biblioteka jsQR, pobierana dopiero tutaj */
async function czytnikQR() {
  try {
    if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
      const b = new BarcodeDetector({ formats: ['qr_code'] });
      return async film => { try { const w = await b.detect(film); return w.length ? w[0].rawValue : ''; } catch (e) { return ''; } };
    }
  } catch (e) {}
  if (!window.jsQR) await new Promise((ok, zle) => { const s = document.createElement('script'); s.src = ROOT + 'zasoby/jsqr.js'; s.onload = ok; s.onerror = zle; document.head.append(s); });
  const p = document.createElement('canvas'), c = p.getContext('2d', { willReadFrequently: true });
  return async film => {
    const a = Math.min(film.videoWidth, film.videoHeight), b = Math.min(a, 1000);
    p.width = p.height = b;
    c.drawImage(film, (film.videoWidth - a) / 2, (film.videoHeight - a) / 2, a, a, 0, 0, b, b);
    const w = jsQR(c.getImageData(0, 0, b, b).data, b, b, { inversionAttempts: 'dontInvert' });
    return w ? w.data : '';
  };
}
function potwierdzImport(box, postep, ustawienia, odpowiedzi, zQR, zamkniete) {
  const ileSek = pp => Object.values(pp.l || {}).reduce((a, l) => a + Object.keys(l.s || {}).filter(s => s !== SCIAGA).length, 0);
  const gdzie = MIEJSCE(), zamknij = () => { if (zQR) { box.classList.add('ukryte'); history.replaceState(null, '', location.pathname); } };
  box.innerHTML = `<div class="info"><p><b>Wczytać postęp ${gdzie}?</b></p><p>Przerobione sekcje: ${ileSek(postep)}, ocenione pytania: ${Object.keys(postep.q || {}).length}. Połączy się z tym, co już tu jest, nic nie zniknie.</p>${zQR ? '<p>Jeśli uczysz się gdzie indziej na tym urządzeniu, na przykład w innej przeglądarce, anuluj. Otwórz tam Ustawienia i użyj przycisku „Zeskanuj kod”.</p>' : ''}${postep.nieznane ? '<p>Część zapisów dotyczy lekcji, które na drugim urządzeniu są w innej wersji. Żeby wczytać wszystko, odśwież stronę na obu urządzeniach i zeskanuj kod jeszcze raz.</p>' : ''}<div class="wiersz"><button class="btn" type="button" data-t>Tak, wczytaj</button><button class="btn drugi" type="button" data-n>Anuluj</button></div></div>`;
  box.querySelector('[data-n]').onclick = () => { box.innerHTML = ''; zamknij(); };
  box.querySelector('[data-t]').onclick = () => {
    polacz(postep);
    if (ustawienia) { U = poprawneU(ustawienia); zapiszU(); }
    if (odpowiedzi) zapisz('pp-odpowiedzi', Object.assign(wczytaj('pp-odpowiedzi', {}), odpowiedzi));
    if (zamkniete) zapisz('pp-zamkniete', Object.assign(wczytaj('pp-zamkniete', {}), zamkniete));
    try { localStorage.setItem('pp-wprowadzenie', '1'); } catch (e) {}
    const jest = ileSek(czytajP()) >= ileSek(postep);
    if (zQR) history.replaceState(null, '', location.pathname);
    box.innerHTML = jest ? `<div class="info" role="status"><p><b>Gotowe. Postęp jest teraz ${gdzie}.</b></p><p>Przerobione sekcje: ${ileSek(P)}, ocenione pytania: ${Object.keys(P.q).length}. W innej przeglądarce na tym urządzeniu może go nie być, bo każda zapisuje postęp osobno.</p><div class="wiersz"><a class="btn" href="${ROOT}index.html">Przejdź do przedmiotów</a></div></div>`
      : '<p class="info">Ta przeglądarka nie pozwala zapisać postępu. Tak bywa w trybie prywatnym. Otwórz stronę w zwykłym oknie i spróbuj jeszcze raz.</p>';
    if (poZmianie) poZmianie();
    if (zQR) box.scrollIntoView();
  };
}
function polacz(inny) {
  P = czytajP();
  Object.entries(inny.l || {}).forEach(([k, l]) => {
    const t = P.l[k] = Object.assign({ s: {}, z: {} }, P.l[k]);
    Object.assign(t.s, l.s || {});
    Object.assign(t.z, l.z || {});
    if ((l.t || 0) > (t.t || 0)) { t.o = l.o; t.t = l.t; }
  });
  Object.entries(inny.q || {}).forEach(([k, r]) => { if (!P.q[k] || (r[1] || 0) > (P.q[k][1] || 0)) P.q[k] = r; });
  const tOst = k => (k && P.l[k] && P.l[k].t) || 0;
  if (inny.ost && tOst(inny.ost) >= tOst(P.ost)) P.ost = inny.ost;
  zapiszP();
  /* lekcje ukończone na drugim urządzeniu miały już tam swoją animację */
  const n = wczytaj('pp-nagrody', {}), cala = (p, l) => postepLekcji(p.id, l) >= doPrzerobienia(l).length;
  INDEKS.przedmioty.forEach(p => {
    p.lekcje.forEach(l => { const k = p.id + '/' + l.slug; if ((inny.l || {})[k] && cala(p, l)) n[k] = n[k] || Date.now(); });
    if (p.komplet && p.lekcje.length > 1 && p.lekcje.every(l => cala(p, l))) n[p.id] = n[p.id] || Date.now();
  });
  zapisz('pp-nagrody', n);
}
function rozwin(d) {
  const l = {};
  Object.entries(d.l || {}).forEach(([k, [s, z, o, t]]) => {
    l[k] = { s: Object.fromEntries(s.map(x => [x, t * 1000 || 1])), z: Object.fromEntries(z.map(x => [x, t * 1000 || 1])), o, t: t * 1000 };
  });
  const q = {}; Object.entries(d.q || {}).forEach(([k, r]) => q[k] = [r[0], r[1] * 1000, r[2] || odstepZapisany(r)]);
  return { v: 1, l, q, ost: d.o, u: d.u };
}
/* Zapis postępu do kodu QR (typ „m”): strumień bitów, w którym sekcje i pytania są zaznaczone na liście z lekcji,
   a nie wypisane z nazwy. Obie strony biorą listę ze strony ustawień; skrót listy pilnuje, że jest ta sama.
   Zamiast dat jest „ile temu”, zaokrąglone wstecz, żeby wczytana kopia nigdy nie wygrała z nowszym zapisem.
   Na końcu zamiana na znaki, które mieszczą się w trybie alfanumerycznym QR i nie wymagają kodowania w adresie.
   Starsze typy (k, z, j) tylko odczytujemy, bo może je pokazać nieodświeżona strona. */
const ZNAKI = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-./:+';
const listyLekcji = () => { const Q = daneJSON('pytania-id') || {}, w = []; INDEKS.przedmioty.forEach(p => p.lekcje.forEach(l => { const k = p.id + '/' + l.slug, sek = l.sekcje.map(s => s[0]), pyt = Q[k] || []; w.push({ k, sek, pyt, znak: skrot([...sek, '', ...pyt].join('|'), 16) }); })); return w; };
function zakodujPostep() {
  let bity = ''; const u = (x, n) => { bity += Math.max(0, Math.min(2 ** n - 1, Math.floor(x))).toString(2).padStart(n, '0'); };
  const teraz = Math.floor(Date.now() / 6e4);
  const lek = listyLekcji().filter(l => { const v = P.l[l.k] || {}; return v.o || l.sek.some(s => (v.s || {})[s] || (v.z || {})[s]) || l.pyt.some(q => P.q[l.k + '#' + q]); });
  u(KODY_MOTYWOW.indexOf(U.motyw), 5); u(MOZLIWE.tryb.indexOf(U.tryb), 2); u(MOZLIWE.rozmiar.indexOf(U.rozmiar), 2); u(U.odliczanie ? 1 : 0, 1);
  u(teraz, 32); u(lek.findIndex(l => l.k === P.ost) + 1, 8); u(lek.length, 8);
  lek.forEach(l => {
    const v = P.l[l.k] || {}, ma = l.pyt.map(q => P.q[l.k + '#' + q]);
    u(skrot(l.k, 24), 24); u(l.znak, 16); u(l.sek.length, 8); u(l.pyt.length, 8);
    u(v.t ? Math.min(2 ** 24 - 2, Math.ceil(teraz - v.t / 6e4)) : 2 ** 24 - 1, 24); u(l.sek.indexOf(v.o) + 1, 8);
    l.sek.forEach(s => u((v.s || {})[s] ? 1 : 0, 1)); l.sek.forEach(s => u((v.z || {})[s] ? 1 : 0, 1));
    ma.forEach(r => u(r ? 1 : 0, 1));
    ma.forEach(r => { if (r) { u(r[0], 2); u(Math.ceil((teraz - r[1] / 6e4) / 60), 12); u(odstepZapisany(r), 6); } });
  });
  bity = bity.padEnd(Math.ceil(bity.length / 16) * 16, '0');
  let t = 'm';
  for (let i = 0; i < bity.length; i += 16) { const x = parseInt(bity.slice(i, i + 16), 2); t += ZNAKI[Math.floor(x / 1681)] + ZNAKI[Math.floor(x / 41) % 41] + ZNAKI[x % 41]; }
  return t + 'Z'; // zwykła litera na końcu: skanery potrafią uciąć z linku kończącą go kropkę
}
function odkodujPostep(t) {
  if (!/^m[0-9A-Z.\/:+-]+Z$/.test(t) || (t.length - 2) % 3) throw new Error('uszkodzony kod');
  let bity = '', i = 0;
  for (let j = 1; j < t.length - 1; j += 3) bity += (ZNAKI.indexOf(t[j]) * 1681 + ZNAKI.indexOf(t[j + 1]) * 41 + ZNAKI.indexOf(t[j + 2])).toString(2).padStart(16, '0');
  const u = n => { if (i + n > bity.length) throw new Error('za krótkie'); return parseInt(bity.slice(i, i += n), 2); };
  const wynik = { v: 1, l: {}, q: {}, ost: '', nieznane: 0, u: poprawneU({ motyw: KODY_MOTYWOW[u(5)], tryb: MOZLIWE.tryb[u(2)], rozmiar: MOZLIWE.rozmiar[u(2)], odliczanie: !!u(1) }) };
  const teraz = u(32), ost = u(8), ile = u(8), znane = Object.fromEntries(listyLekcji().map(l => [skrot(l.k, 24), l]));
  for (let n = 1; n <= ile; n++) {
    let l = znane[u(24)]; if (u(16) !== (l && l.znak)) l = null;
    const ns = u(8), nq = u(8), temu = u(24), o = u(8), tak = m => Array.from({ length: m }, () => u(1)), s = tak(ns), z = tak(ns), ma = tak(nq);
    const czas = temu === 2 ** 24 - 1 ? 0 : (teraz - temu) * 6e4, wez = b => Object.fromEntries(l.sek.filter((x, j) => b[j]).map(x => [x, czas || 1]));
    if (l) { wynik.l[l.k] = { s: wez(s), z: wez(z), o: l.sek[o - 1] || '', t: czas }; if (n === ost) wynik.ost = l.k; } else wynik.nieznane++;
    ma.forEach((jest, j) => { if (!jest) return; const ocena = u(2), godz = u(12), odst = u(6); if (l) wynik.q[l.k + '#' + l.pyt[j]] = [ocena, (teraz - godz * 60) * 6e4, odst]; });
  }
  return wynik;
}
const skrot = (t, bity) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } h ^= h >>> 15; return (h >>> 0) % (2 ** bity - 1) + 1; };
const poLekcjach = q => { const w = {}; Object.keys(q).forEach(k => { const [l, id] = k.split('#'); (w[l] = w[l] || []).push(id); }); return w; };
function odkodujZwarte(b) {
  let i = 0; const u = n => { let x = 0; while (n--) { if (i >= b.length) throw new Error('za krótkie'); x = x * 256 + b[i++]; } return x; };
  const wersja = u(1); // 1 = bez odstępów powtórek
  if (wersja !== 1 && wersja !== 2) throw new Error('nieznana wersja');
  const motyw = KODY_MOTYWOW[u(1)], c = u(1);
  const wynik = { v: 1, l: {}, q: {}, ost: '', u: poprawneU({ motyw, tryb: MOZLIWE.tryb[c & 3], rozmiar: MOZLIWE.rozmiar[c >> 2 & 3], odliczanie: !!(c >> 4) }), nieznane: 0 };
  const teraz = u(4), ost = u(2), ile = u(2), PYT = daneJSON('pytania-id') || {};
  const znane = {}; INDEKS.przedmioty.forEach(p => p.lekcje.forEach(l => { const k = p.id + '/' + l.slug; znane[skrot(k, 24)] = { k, sek: Object.fromEntries(l.sekcje.map(s => [skrot(s[0], 16), s[0]])), pyt: Object.fromEntries((PYT[k] || []).map(x => [skrot(x, 16), x])) }; }));
  for (let n = 1; n <= ile; n++) {
    const z = znane[u(3)], temu = u(3), o = u(2), t = temu === 2 ** 24 - 1 ? 0 : (teraz - temu) * 6e4;
    const lista = () => { const w = {}; for (let j = u(1); j > 0; j--) { const id = z.sek[u(2)]; if (id) w[id] = t || 1; else wynik.nieznane++; } return w; };
    const s = z ? lista() : pomin(2), oz = z ? lista() : pomin(2);
    if (z) wynik.l[z.k] = { s, z: oz, o: z.sek[o] || '', t };
    for (let j = u(1); j > 0; j--) { const id = u(2), r = u(2), odst = wersja > 1 ? u(1) : 0, q = z && z.pyt[id]; if (q) wynik.q[z.k + '#' + q] = [r >> 14, (teraz - (r & 16383) * 60) * 6e4, odst || [1, 2, 3][r >> 14]]; else wynik.nieznane++; }
    if (z && n === ost) wynik.ost = z.k;
  }
  function pomin(bajty) { const n = u(1); i += n * bajty; wynik.nieznane += n; return {}; }
  return wynik;
}
const ub64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function rozpakuj(s) {
  const typ = s[0], b = ub64(s.slice(1));
  let bajty = b;
  if (typ === 'z') {
    const st = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    bajty = new Uint8Array(await new Response(st).arrayBuffer());
  }
  return JSON.parse(new TextDecoder().decode(bajty));
}

/* ---------- start ---------- */
rysujInstalacje();
({ start: stronaGlowna, przedmiot: stronaPrzedmiotu, jak: stronaJak, lekcja: stronaLekcji, pojecia: stronaPojec, szukaj: stronaSzukaj, sprawdz: stronaSprawdz, powtorka: stronaPowtorki, oznaczone: stronaOznaczone, ustawienia: stronaUstawien }[STRONA] || (() => {}))();
})();
