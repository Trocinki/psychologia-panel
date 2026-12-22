/* Wyszukiwarka po wszystkich lekcjach. Działa w całości w przeglądarce, na danych z zasoby/szukaj.json.
   Ten plik wczytuje tylko strona „Szukaj”; podpowiadanie i rysowanie wyników jest w app.js.

   Jak dobierane są słowa (od najpewniejszego):
   1. to samo słowo, bez względu na polskie znaki i wielkość liter,
   2. inna forma tego samego słowa: wspólny początek i para końcówek z tabeli odmiany (narzedzia/odmiana.json),
   3. słowo zaczynające się od wpisanego (gdy ktoś jeszcze pisze albo szuka „temperament”, a w tekście jest „temperamentalny”),
   4. dopiero gdy nic z powyższych nie pasuje: zapis ze słuchu („ajzenk”) i literówki. */
'use strict';
(() => {
/* bez polskich znaków i wielkości liter; długość tekstu zostaje ta sama, więc pozycje pasują do oryginału */
const norm = t => {
  const n = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
  return n.length === t.length ? n : [...t].map(z => { const x = z.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l'); return x.length === z.length ? x : z; }).join('');
};
const SLOWO = /\p{L}+|\p{N}+/gu; // „16PF” i „16 PF” to to samo
const slowa = t => t.match(SLOWO) || [];
const POMIJANE = new Set(('a aby albo ale bo by byc byl byla bylo byly co czego czemu czy czym dla do gdy gdzie i ich ile in inne innych jak jaka jaki jakie jako jest jego jej kiedy kto ktora ktore ktory lub ma maja mi miedzy mnie moze na nad nie niz o od oraz po pod podczas polega polegaja przez przy roznica roznia rozni sa sie skad sobie ta tak te tego tej to tych tym u w we wedlug wg z za ze znaczy oznacza dlaczego definicja').split(' '));
/* inne nazwy tego samego: wpisane słowa po lewej są zastępowane tymi po prawej */
const NAZWY = [
  ['iq', 'iloraz inteligencji'], ['nadjazn', 'superego'], ['nad ja', 'superego'], ['big five', 'wielka piatka'], ['wielkiej piatki', 'wielka piatka'],
];

/* słowa bliskoznaczne: szukane razem z wpisanym, ale liczą się trochę mniej */
const BLISKIE = { faza: ['stadium'], fazy: ['stadia'], stadium: ['faza', 'etap'], stadia: ['fazy', 'etapy'], etap: ['stadium'], etapy: ['stadia'], marzenia: ['sny'], marzenie: ['sen'], senne: ['sny'], samoskutecznosc: ['skutecznosc'],
  wygaszenie: ['wygaszanie'], wygasniecie: ['wygaszanie'], wrazen: ['doznan'], tokeny: ['zetony'], token: ['zeton'], przesady: ['przesadne'], zabobony: ['przesadne'], ksztaltowania: ['ksztaltowanie'] };

/* zapis ze słuchu: „ajzenk” i „Eysenck” dają to samo */
const zeSluchu = w => w.replace(/eu/g, 'oi').replace(/ey|ei|ej/g, 'ai').replace(/ay|aj/g, 'ai').replace(/ck|c(?=[^hizey]|$)/g, 'k').replace(/ph/g, 'f').replace(/th/g, 't').replace(/sh/g, 'sz')
  .replace(/x/g, 'ks').replace(/v/g, 'w').replace(/[jy]/g, 'i').replace(/z(?=[^aeiou]|$)/g, 's').replace(/s(?=[aeiou])/g, 'z').replace(/(.)\1+/g, '$1');

/* odległość liczona w literach: zamiana, brak, nadmiar i przestawienie sąsiednich liter to po 1 */
function odleglosc(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const w = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) {
      let x = Math.min(p[j] + 1, w[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) x = Math.min(x, p2[j - 2] + 1);
      w.push(x); if (x < min) min = x;
    }
    if (min > max) return max + 1;
    p2 = p; p = w;
  }
  return p[b.length];
}

function Szukacz(D) {
  /* pary końcówek w obie strony */
  const PARY = new Set();
  Object.entries(D.odmiana).forEach(([a, bb]) => bb.split(' ').forEach(b => { PARY.add(a + '|' + b); PARY.add(b + '|' + a); }));
  const wspolne = (a, b) => { const n = Math.min(a.length, b.length); let i = 0; while (i < n && a[i] === b[i]) i++; return i; };
  const odmiana = (a, b) => {
    const i = wspolne(a, b);
    if (i < 3 && !(i === 2 && Math.max(a.length, b.length) <= 4)) return false;
    return PARY.has(a.slice(i) + '|' + b.slice(i));
  };

  /* spis słów: słowo -> [numer sekcji, waga, numer sekcji, waga…] */
  const SPIS = new Map();
  const dodaj = (w, nr, waga) => {
    let x = SPIS.get(w); if (!x) SPIS.set(w, x = new Map());
    x.set(nr, (x.get(nr) || 0) + waga);
  };
  const WAGI = { '': 1, n: 3, q: 0.5, k: 0.3 };
  const tytuly = [], zakryte = [];
  D.sekcje.forEach((s, nr) => {
    tytuly.push(slowa(norm(s.t)));
    s.b.forEach(b => { const [r, t] = typeof b === 'string' ? ['', b] : b; slowa(norm(t)).forEach(w => dodaj(w, nr, WAGI[r])); });
    zakryte.push(new Set(slowa(norm(s.z))));
    zakryte[nr].forEach(w => dodaj(w, nr, 0.5));
    tytuly[nr].forEach(w => dodaj(w, nr, 0));
  });
  const tytLekcji = D.lekcje.map(l => slowa(norm(l.t + ' ' + l.n))), tytPrzedm = D.lekcje.map(l => slowa(norm(l.pn)));
  /* dopisek „(u Freuda)” mówi tylko, czyje to pojęcie, więc nie liczy się jako jego nazwa */
  const tytPojec = D.pojecia.map(p => slowa(norm(p.t.replace(/\(u [^)]*\)/, ''))));
  const WSZYSTKIE = new Set(SPIS.keys());
  [tytLekcji, tytPrzedm, tytPojec].forEach(t => t.forEach(x => x.forEach(w => WSZYSTKIE.add(w))));
  D.pojecia.forEach(p => slowa(norm(p.d)).forEach(w => WSZYSTKIE.add(w)));
  const LISTA = [...WSZYSTKIE], SLUCH = new Map();
  /* słowa znane z lekcji, które wyglądają na nazwiska i terminy, mają pierwszeństwo przy zgadywaniu literówek */
  const waznosc = w => (SPIS.get(w)?.size || 0) + (tytPojec.some(t => t.includes(w)) || tytLekcji.some(t => t.includes(w)) ? 5 : 0);

  /* słowa z lekcji pasujące do wpisanego: Map(słowo -> pewność 0–1) */
  const pamiec = new Map();
  function pasujace(q) {
    if (pamiec.has(q)) return pamiec.get(q);
    const m = new Map(), poczatki = [];
    for (const w of LISTA) {
      if (w === q) m.set(w, 1);
      else if (w[0] !== q[0] || w[1] !== q[1]) continue;
      else if (odmiana(q, w)) m.set(w, 0.92);
      else if (q.length >= 3 && w.startsWith(q)) poczatki.push(w);
    }
    /* gdy słowo jest już całe („ego”), dłuższe wyrazy o tym samym początku („egoizm”) prawie się nie liczą */
    const pelne = m.size > 0;
    poczatki.forEach(w => m.set(w, pelne ? (q.length >= 6 ? 0.35 : 0.08) : 0.75));
    let zgadniete = null;
    (BLISKIE[q] || []).forEach(b => { for (const w of LISTA) if ((w === b || (w[0] === b[0] && odmiana(b, w))) && !(m.get(w) > 0.7)) m.set(w, 0.7); });
    if (!m.size && q.length >= 4) {
      let naj = [], min = 9;
      const s = zeSluchu(q);
      if (!SLUCH.size) LISTA.forEach(w => { if (w.length > 3) SLUCH.set(w, zeSluchu(w)); });
      const max = q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0;
      for (const w of LISTA) {
        if (w.length < 4) continue;
        let o = odleglosc(q, w, max);
        if (SLUCH.get(w) === s) o = Math.min(o, 0.5);
        else if (s.length >= 4 && w[0] === q[0] && odmiana(s, SLUCH.get(w))) o = Math.min(o, 0.7);
        else if (o > max && s.length >= 5 && w[0] === q[0] && waznosc(w) >= 5 && odleglosc(s, SLUCH.get(w), 1) === 1) o = 1.5;
        /* niedopisane słowo z literówką: porównanie z początkiem dłuższego */
        else if (o > max && q.length >= 6 && w.length > q.length && odleglosc(q, w.slice(0, q.length), 1) === 1) o = 1.8;
        if (o > max && o !== 1.5 && o !== 1.8) continue;
        if (w[0] !== q[0]) o += 0.6;
        if (o < min) { min = o; naj = [w]; } else if (o === min) naj.push(w);
      }
      if (naj.length) {
        const n = naj.reduce((a, b) => waznosc(b) > waznosc(a) ? b : a);
        zgadniete = n;
        m.set(n, 0.8);
        LISTA.forEach(w => { if (w !== n && odmiana(n, w)) m.set(w, 0.75); });
      }
    }
    m.zgadniete = zgadniete;
    if (pamiec.size > 300) pamiec.clear();
    pamiec.set(q, m);
    return m;
  }
  const najlepsze = (lista, m) => { let x = 0; for (const w of lista) { const v = m.get(w); if (v > x) x = v; } return x; };

  /* zgadnięte słowo pokazujemy z polskimi znakami, tak jak stoi w lekcji */
  function ladnie(w) {
    for (const t of [...D.pojecia.map(p => p.t), ...D.lekcje.map(l => l.t), ...D.sekcje.flatMap(s => [s.t, ...s.b.map(b => typeof b === 'string' ? b : b[1])])])
      for (const x of slowa(t)) if (norm(x) === w) return x === x.toUpperCase() ? x : x[0] === x[0].toUpperCase() && x.length > 1 && !D.sekcje.some(s => s.b.some(b => slowa(typeof b === 'string' ? b : b[1]).includes(x.toLowerCase()))) ? x : x.toLowerCase();
    return w;
  }

  function szukaj(zapytanie) {
    let t = ' ' + slowa(norm(zapytanie)).join(' ') + ' ';
    NAZWY.forEach(([z, na]) => { t = t.replace(' ' + z + ' ', ' ' + na + ' '); });
    const wszystkie = t.trim() ? t.trim().split(' ') : [];
    let q = [...new Set(wszystkie.filter(w => !POMIJANE.has(w) && (w.length > 1 || wszystkie.length > 1)))];
    if (!q.length) q = [...new Set(wszystkie.filter(w => w.length > 1))];
    if (!q.length) return null;
    const M = q.map(pasujace), n = q.length;
    /* im rzadsze słowo, tym więcej znaczy */
    const rzadkosc = M.map(m => { const s = new Set(); m.forEach((v, w) => { if (v > 0.5) SPIS.get(w)?.forEach((_, nr) => s.add(nr)); }); return Math.log(1 + D.sekcje.length / (1 + s.size)); });

    const lekcjaMa = D.lekcje.map((l, i) => M.map(m => najlepsze(tytLekcji[i], m)));
    const przedmMa = D.lekcje.map((l, i) => M.map(m => najlepsze(tytPrzedm[i], m)));

    const suma = rzadkosc.reduce((a, b) => a + b, 0);

    /* sekcje */
    const tresc = M.map(m => { const s = new Map(); m.forEach((v, w) => SPIS.get(w)?.forEach((waga, nr) => s.set(nr, (s.get(nr) || 0) + v * waga))); return s; });
    const wyniki = [];
    D.sekcje.forEach((s, nr) => {
      let pkt = 0, ma = 0, swoje = 0, wTyt = 0, pokryte = 0;
      for (let i = 0; i < n; i++) {
        const wt = najlepsze(tytuly[nr], M[i]), x = tresc[i].get(nr) || 0, l = lekcjaMa[s.l][i];
        const w = x / (x + 2);
        if (wt > 0.3 || x > 0.2) { swoje++; ma++; } else if (l > 0.5 || przedmMa[s.l][i] > 0.5) ma++; else continue;
        pokryte += rzadkosc[i];
        if (wt > 0.5) wTyt++;
        pkt += rzadkosc[i] * (3 * w + 4 * wt * wt + 1.2 * l + 0.2 * przedmMa[s.l][i]);
      }
      if (!swoje) return;
      if (wTyt === n) pkt += 3 * n / Math.max(n, tytuly[nr].filter(w => !POMIJANE.has(w)).length);
      if (!s.nr) pkt *= 0.6; /* ściąga powtarza treść całej lekcji */
      wyniki.push({ nr, pkt: pkt * (pokryte / suma) ** 2, ma });
    });
    const maks = wyniki.reduce((a, x) => Math.max(a, x.ma), 0);
    /* przy trzech i więcej słowach może jednego brakować, ale taka sekcja spada niżej */
    let sek = wyniki.filter(x => x.ma >= (n >= 3 ? maks - 1 : maks)).sort((a, b) => b.pkt - a.pkt || a.nr - b.nr);
    /* słowa stojące obok siebie albo w jednym akapicie znaczą więcej; liczone tylko dla czołówki */
    if (n > 1) sek.slice(0, 40).forEach(x => { x.pkt += bliskosc(D.sekcje[x.nr], M); });
    sek.sort((a, b) => b.pkt - a.pkt || a.nr - b.nr);

    /* pojęcia: wszystkie wpisane słowa muszą być w nazwie pojęcia (albo w nazwie lekcji, np. „fiksacja Freud”) */
    const poj = [];
    D.pojecia.forEach((p, i) => {
      let pkt = 0, wNazwie = 0;
      for (let j = 0; j < n; j++) {
        const v = najlepsze(tytPojec[i], M[j]);
        if (v > 0.5) { wNazwie++; pkt += v; } else if (lekcjaMa[p.l][j] > 0.5) pkt += 0.3; else return;
      }
      if (wNazwie) poj.push({ nr: i, pkt: pkt + 2 * wNazwie / Math.max(1, tytPojec[i].filter(w => !POMIJANE.has(w)).length) });
    });
    poj.sort((a, b) => b.pkt - a.pkt || a.nr - b.nr);

    /* lekcje: wszystkie słowa w tytule */
    const lek = D.lekcje.map((l, i) => i).filter(i => lekcjaMa[i].every(v => v > 0.5));

    const poprawione = q.map((w, i) => M[i].zgadniete ? [w, ladnie(M[i].zgadniete)] : null).filter(Boolean);
    return { lekcje: lek, pojecia: poj.map(x => x.nr), sekcje: sek.map(x => x.nr), pkt: sek, niepelne: maks < n && sek.length > 0, slowa: q, poprawione, M };
  }

  const blok = b => typeof b === 'string' ? b : b[1];
  function bliskosc(s, M) {
    let naj = 0;
    const licz = (t, mnoz) => {
      const w = slowa(norm(t)), gdzie = M.map(m => w.flatMap((x, i) => m.get(x) > 0.3 ? [i] : []));
      const sa = gdzie.filter(g => g.length).length;
      if (sa < 2) return;
      let obok = 0;
      for (let i = 1; i < M.length; i++) if (gdzie[i].some(a => gdzie[i - 1].some(b => a - b === 1 || a - b === 2 || b - a === 1))) obok++;
      naj = Math.max(naj, mnoz * (sa / M.length + 2.5 * obok / (M.length - 1)));
    };
    licz(s.t, 1.5);
    s.b.forEach(b => licz(blok(b), typeof b === 'string' || b[0] === 'n' ? 1 : 0.4));
    return 1.6 * naj;
  }

  /* zakresy pasujących słów w tekście: [[od, do]…] */
  function trafienia(tekst, M) {
    const w = [], t = norm(tekst); let m; SLOWO.lastIndex = 0;
    while ((m = SLOWO.exec(t))) { let v = 0, i = -1; M.forEach((x, j) => { const y = x.get(m[0]) || 0; if (y > v) { v = y; i = j; } }); if (v > 0.3) w.push([m.index, m.index + m[0].length, i]); }
    return w;
  }

  /* fragment z największą liczbą różnych szukanych słów; null, gdy słowo jest tylko w zakrytym polu albo w tytule */
  function fragment(nr, M, dl = 170) {
    let naj = null;
    D.sekcje[nr].b.forEach((b, i) => {
      const t = blok(b), tr = trafienia(t, M); if (!tr.length) return;
      tr.forEach(([od], k) => {
        const w = tr.slice(k).filter(x => x[1] - od <= dl), pkt = new Set(w.map(x => x[2])).size * 10 + Math.min(3, w.length) - (typeof b === 'string' ? 0 : b[0] === 'n' ? 2 : 6) - i * 0.01 - (t.length < 40 ? 1 : 0);
        if (!naj || pkt > naj.pkt) naj = { pkt, t, od, tr };
      });
    });
    if (!naj) return null;
    const { t, tr } = naj;
    let a = Math.max(0, naj.od - 60), z = Math.min(t.length, a + dl);
    a = Math.max(0, Math.min(a, z - dl));
    if (a > 0) { const kropka = t.slice(a, naj.od).search(/[.!?] /); if (kropka >= 0) a += kropka + 2; else { const sp = t.indexOf(' ', a); if (sp >= 0 && sp < naj.od) a = sp + 1; } z = Math.min(t.length, a + dl); }
    if (z < t.length) { const sp = t.lastIndexOf(' ', z); if (sp > naj.od) z = sp; }
    return { przed: a > 0, tekst: t.slice(a, z), po: z < t.length, tr: tr.filter(x => x[0] >= a && x[1] <= z).map(x => [x[0] - a, x[1] - a]) };
  }
  const wZakrytym = (nr, M) => M.some(m => [...m].some(([w, v]) => v > 0.5 && zakryte[nr].has(w)));

  return { szukaj, fragment, trafienia, wZakrytym, pasujace, D };
}

const API = { Szukacz, norm, slowa, odleglosc, zeSluchu };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.PP_SZUKAJ = API;
})();
