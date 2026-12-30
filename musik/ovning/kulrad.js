// Kulraden som yta: en rad kulor som visar en slinga, till exempel C C G G A A G. Raden är instruktionen till barnet.
// Den vet inget om uppgiften och gör inget ljud: den som använder den bestämmer vad som är rätt och vad som låter.
//
// kulrad({ toner, visa, brott, mitt, storlek, onTryck }) ger { el, antal, ton, visa, nu, satt, sattTill, byt, blink, spela, stopp, rensa }.
//   toner     [60, 60, 67] eller [{ m: 60, len: 1 }, ...]. m = ton (midi, 60 = C mitt på pianot), null = paus (en tom plats).
//             len = längd i slag (1 om inget anges). En lång ton får ett streck efter sig, en kort ton blir en mindre kula.
//   visa      'bokstav' (färg och bokstav, förvalt), 'farg' (bara färg) eller 'dold' (bara platser, kulan syns först när den är satt).
//   brott     platser där en ny grupp börjar, till exempel [4, 7]. Grupperna får lite luft emellan, och en lång rad bläddrar grupp för grupp.
//   mitt      första tonen i den oktav som är hemma (60). En ton under den sitter lägre och har ett streck under sig, en ton över sitter högre.
//   storlek   kulans storlek i px. Utan den gäller css-variabeln --kula (sätt den i din egen stilmall).
//   onTryck   onTryck(i, ton) när barnet trycker på en plats (för att klicka in en slinga). Utan den går raden inte att trycka på.
//
// rad.el                 lägg den där raden ska synas. Den tar hela bredden och bläddrar själv när slingan inte får plats.
// rad.antal, rad.ton(i)  antal platser och tonen på plats i ({ m, len }).
// rad.visa(läge)         byter mellan 'bokstav', 'farg' och 'dold'.
// rad.nu(i)              kulan som är på tur pulserar (och raden bläddrar dit). nu(-1): ingen.
// rad.satt(i, on, { bock })   kulan är satt: den fylls i och bockas av. bock: false = satt utan bock (till exempel rätt ton men ur takt).
// rad.sattTill(n)        de n första är satta, resten inte.
// rad.byt(i, ton)        en ny ton på plats i (när en slinga klickas in).
// rad.blink(i, sek)      kulan blinkar till, som när den låter.
// rad.spela({ slag, vantan, fran, till, later, lagg, vid })   kulorna blinkar i takt. Svarar med hur många sekunder det tar.
//                        slag = sekunder per slag, vantan = sekunder innan första kulan. fran, till = en del av raden.
//                        lagg(i, ton, sek, langd) anropas genast för varje ton: lägg ljudet på ljudklockan där (sek efter starten).
//                        vid(i, ton, langd) anropas i den stund kulan blinkar (till exempel för att tända en tangent).
//                        later(fn, sek) = timern som ska användas (ui.quiz.later), så att allt städas när uppgiften byts.
// rad.stopp()            avbryter en uppspelning som startats utan egen timer. rad.rensa() tar bort nu, satt och blink.
//
// tider(toner, slag) räknar ut när varje ton börjar och hur länge den varar (ren funktion, provas i melody.test.mjs).
import { colorOf, ballSvg, tap, addStyle } from './ton.js';
if (typeof document !== 'undefined') addStyle(new URL('./kulrad.css', import.meta.url));

// En ton som { m, len }. Ett tal är en ton på ett slag, null är en paus.
export const somTon = (t) => (t == null ? { m: null, len: 1 } : typeof t === 'number' ? { m: t, len: 1 } : { len: 1, ...t });
// När börjar varje ton, räknat i sekunder från starten, och hur länge varar den? slag = sekunder per slag.
export function tider(toner, slag = 0.5) { let s = 0; return toner.map((t, i) => { const len = somTon(t).len, r = { i, vid: s, sek: len * slag }; s += len * slag; return r; }); }
export const langd = (toner, slag = 0.5) => toner.reduce((s, t) => s + somTon(t).len * slag, 0);
// Platsens bredd räknat i kulor: en kort ton tar mindre plats, en lång ton mer (men inte hur mycket som helst).
export const bredd = (len) => (len < 1 ? 0.5 + 0.4 * len : 1 + (Math.min(len, 4) - 1) * 0.55);

const BOCK = '<svg class="kr-bock" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#2fae62" stroke="#1d1b2e" stroke-width="2"/><path d="M5.4 10.4l3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function kulrad({ toner = [], visa = 'bokstav', brott = [], mitt = 60, storlek = 0, onTryck = null } = {}) {
  const root = document.createElement('div'), spar = document.createElement('div');
  root.className = 'kulrad'; spar.className = 'kr-spar'; root.appendChild(spar);
  if (storlek) root.style.setProperty('--kula', storlek + 'px');
  const ts = toner.map(somTon), platser = [], egna = new Set(), ny = new Set(brott);
  let lage = visa, tur = -1, sidor = [], bredden = 0, sparB = 0, stalld = false;

  // En plats: hålet (den tomma platsen), strecket efter en lång ton, kulan och bocken.
  const fyll = (p, t) => {
    p.className = 'kr-plats' + (t.m == null ? ' kr-paus' : '') + (t.len < 1 ? ' kr-kort' : '') + (t.len > 1 ? ' kr-lang' : '') + (t.m != null && t.m < mitt ? ' kr-lag' : '') + (t.m != null && t.m >= mitt + 12 ? ' kr-hog' : '');
    p.style.setProperty('--w', bredd(t.len)); p.style.setProperty('--d', t.len < 1 ? 0.72 : 1);
    if (t.m == null) { p.innerHTML = '<i class="kr-hal"></i>'; return; }
    p.style.setProperty('--c', colorOf(t.m));
    p.innerHTML = (t.len > 1 ? '<i class="kr-streck"></i>' : '') + '<i class="kr-hal"></i>' + ballSvg(t.m) + BOCK;
  };
  ts.forEach((t, i) => {
    const p = document.createElement('span'); fyll(p, t); if (ny.has(i) && i > 0) p.classList.add('kr-ny');
    if (onTryck) tap(p, () => onTryck(i, ts[i]));
    platser.push(p); spar.appendChild(p);
  });
  if (onTryck) root.classList.add('kr-tryck');

  // Bläddringen: raden delas i sidor av hela grupper, så många som får plats i bredd. Sidan med kulan på tur visas.
  const lagg = () => {
    const W = root.clientWidth; if (!W || !platser.length) return false;
    const start = [...new Set([0, ...brott])].filter((i) => i >= 0 && i < ts.length).sort((a, b) => a - b), kant = platser[0].offsetLeft;
    sidor = []; let s = null;
    start.forEach((a, k) => {
      const b = (start[k + 1] ?? ts.length) - 1, x0 = platser[a].offsetLeft - kant, x1 = platser[b].offsetLeft + platser[b].offsetWidth + kant;
      if (!s || x1 - s.x0 > W) { s = { a, b, x0, x1 }; sidor.push(s); } else { s.b = b; s.x1 = x1; }
    });
    bredden = W; sparB = spar.offsetWidth; return true;
  };
  const visaSida = (i) => {
    // Måtten tas om när bredden har ändrats, också radens egen (stilmallen kan komma efter första ritningen).
    if (root.clientWidth !== bredden || spar.offsetWidth !== sparB || !sidor.length) { if (!lagg()) return; }
    const k = Math.max(0, sidor.findIndex((s) => i >= s.a && i <= s.b)), s = sidor[k], W = bredden; let x = s.x0 - (W - (s.x1 - s.x0)) / 2;
    // En grupp som är bredare än raden: håll kulan på tur i mitten.
    if (s.x1 - s.x0 > W) { const p = platser[Math.max(s.a, Math.min(i, s.b))]; x = Math.max(s.x0, Math.min(p.offsetLeft + p.offsetWidth / 2 - W / 2, s.x1 - W)); }
    // Första gången ställs raden på plats utan glidning, sedan glider den mellan sidorna.
    if (!stalld) { spar.style.transition = 'none'; spar.style.transform = `translateX(${Math.round(-x)}px)`; void spar.offsetWidth; spar.style.transition = ''; stalld = true; }
    else spar.style.transform = `translateX(${Math.round(-x)}px)`;
    platser.forEach((p, j) => p.classList.toggle('kr-borta', j < s.a || j > s.b));               // bara sidans egna kulor syns
    root.classList.toggle('kr-mer-v', k > 0 || x > s.x0 + 1); root.classList.toggle('kr-mer-h', k < sidor.length - 1 || x < s.x1 - W - 1);
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { bredden = 0; visaSida(Math.max(0, tur)); }).observe(root);

  const api = {
    el: root, antal: ts.length,
    ton: (i) => ts[i],
    visa(l) { lage = l; root.classList.remove('kr-bokstav', 'kr-farg', 'kr-dold'); root.classList.add('kr-' + l); return api; },
    nu(i) { tur = i == null ? -1 : i; platser.forEach((p, k) => p.classList.toggle('nu', k === tur)); visaSida(Math.max(0, tur)); return api; },
    satt(i, on = true, { bock = true } = {}) { const p = platser[i]; if (p) { p.classList.toggle('satt', on); p.classList.toggle('bock', on && bock); } return api; },
    sattTill(n) { platser.forEach((p, k) => api.satt(k, k < n)); return api; },
    byt(i, ton) { const p = platser[i]; if (!p) return api; const var_ = ['nu', 'satt', 'bock', 'kr-ny'].filter((c) => p.classList.contains(c)); ts[i] = somTon(ton); fyll(p, ts[i]); p.classList.add(...var_); bredden = 0; return api; },
    blink(i, sek = 0.25) { const p = platser[i]; if (!p) return api; visaSida(i); p.classList.add('blink'); const id = setTimeout(() => { egna.delete(id); p.classList.remove('blink'); }, sek * 1000); egna.add(id); return api; },
    spela({ slag = 0.5, vantan = 0, fran = 0, till = ts.length, later = null, lagg: laggUt = null, vid = null } = {}) {
      const vanta = later || ((fn, s) => { const id = setTimeout(() => { egna.delete(id); fn(); }, s * 1000); egna.add(id); });
      const del = ts.slice(fran, till);
      for (const { i, vid: s, sek } of tider(del, slag)) {
        const k = fran + i, t = del[i];
        if (laggUt && t.m != null) laggUt(k, t, s, sek);
        vanta(() => { if (t.m != null) api.blink(k, Math.max(0.12, Math.min(sek * 0.7, 0.42))); else visaSida(k); if (vid && t.m != null) vid(k, t, sek); }, vantan + s);
      }
      return vantan + langd(del, slag);
    },
    stopp() { for (const id of egna) clearTimeout(id); egna.clear(); platser.forEach((p) => p.classList.remove('blink')); return api; },
    rensa() { api.stopp(); platser.forEach((p) => p.classList.remove('nu', 'satt', 'bock')); tur = -1; visaSida(0); return api; },
  };
  return api.visa(lage);
}
