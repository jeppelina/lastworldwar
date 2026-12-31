// Tråden Minne: vad ändrades? Barnet håller en kort melodi i minnet och hör när något i den har ändrats: vilken gång
// den lät annorlunda, vilken ton som byttes, om tonen blev ljusare eller mörkare, och om det var tonen eller rytmen.
// Fem sorter:
//   an_udda   kort. Samma mönster spelas en gång per låda, en av gångerna är en ton ändrad. Vilken låda var annorlunda?
//   an_lika   kort. En fras två gånger. Samma eller ändrad?
//   an_var    egen yta. En rad neutrala kulor blinkar med frasen, två gånger. Tryck på kulan som ändrades.
//   an_hur    kort. Som an_var, men frågan är om tonen blev ljusare eller mörkare.
//   an_sort   kort. Var det en ton eller rytmen som ändrades (eller ingenting)?
// De två versionerna spelas alltid i samma tonart och samma tonläge: bara den ändrade tonen (eller rytmen) skiljer.
// Stora ändringar som bryter melodins form kommer först, små ändringar som behåller formen sist.
// Det som går att räkna på (fraserna och ändringarna) ligger i rena funktioner överst och provas i andring.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad } from './bas.js';
import { BILD } from './ear.js';
import { tap, el, addStyle, INK } from './ton.js';
import { vid } from './klocka.js';
addStyle(new URL('./andring.css', import.meta.url));

// ---------- Det som går att räkna på ----------
const hel = (slump, a, b) => a + Math.floor(slump() * (b - a + 1));
const valj = (slump, xs) => xs[Math.floor(slump() * xs.length)];
export const SLAG = 0.4;                     // sekunder per ton: raskt, så att två uppspelningar ryms på under åtta sekunder
export const LO = 48, HI = 84;               // lägsta och högsta ton som får förekomma
export const ROTTER = [57, 60, 62];          // grundtoner: A, C och D. En fras ligger inom en oktav från grundtonen
const DUR = [0, 2, 4, 5, 7, 9, 11];
// En fras skrivs i skalsteg i en durskala (0 = grundtonen, 7 = oktaven över). tonAv ger tonen som midi.
export const tonAv = (rot, g) => rot + 12 * Math.floor(g / 7) + DUR[((g % 7) + 7) % 7];
// Melodins form: går den upp (1), ner (-1) eller står still (0) mellan varje ton och nästa.
export const form = (gs) => gs.slice(1).map((g, i) => Math.sign(g - gs[i]));
export const sammaForm = (a, b) => String(form(a)) === String(form(b));

// En liten melodi om n toner i en tonart: börjar på en ton i grundackordet, går mest stegvis med något språng (en ters),
// håller sig inom en oktav, och håller oftast kvar riktningen ett par toner. Från fem toner slutar den på en ackordton.
export function nyFras(n, slump = Math.random) {
  for (let varv = 0; varv < 2000; varv++) {
    const g = [valj(slump, [0, 2, 4])]; let rikt = g[0] === 0 ? 1 : g[0] === 4 ? -1 : slump() < 0.5 ? 1 : -1, lika = 0, hopp = 0, ok = true;
    while (g.length < n) {
      const x = slump(), d = x < 0.68 ? 1 : x < 0.92 ? 2 : 0;
      if (slump() < 0.3) rikt = -rikt;
      let nasta = g[g.length - 1] + rikt * d;
      if (nasta < 0 || nasta > 7) { rikt = -rikt; nasta = g[g.length - 1] + rikt * d; }
      if (d === 0 && ++lika > 1) { ok = false; break; }           // högst en ton som kommer två gånger i rad
      hopp = d === 2 ? hopp + 1 : 0; if (hopp > 2) { ok = false; break; }      // aldrig tre språng i rad
      g.push(nasta);
    }
    if (!ok || new Set(g).size < (n >= 4 ? 3 : 2)) continue;
    if (n >= 5 && ![0, 2, 4, 7].includes(g[n - 1])) continue;
    return g;
  }
  throw new Error('Ingen fras om ' + n + ' toner gick att göra');
}

// Hur stor en ändring är: i skalsteg, och vad det ska bli i halva tonsteg (en kvint ska vara ren, sju halva).
export const SKALSTEG = { oktav: 7, kvint: 4, ters: 2, steg: 1 };
export const HALVA = { oktav: [12], kvint: [7], ters: [3, 4], steg: [1, 2] };
// Alla sätt att ändra en enda ton i frasen efter regeln. Första tonen ändras aldrig (startpunkten är trygg), och den nya
// tonen ligger kvar i tonarten.
//   storlek   'oktav', 'kvint', 'ters' eller 'steg' (eller en lista av dem)
//   bryt      true = formen ska brytas (till exempel upp där den förut gick ner), false = formen ska behållas, null = vilket som
//   hall      1 = tonen ska bli ljusare, -1 = mörkare, 0 = vilket som
//   plats     vilken ton som ska ändras (null = vilken som helst utom den första)
// Svar: [{ i, grad, storlek, upp, andrad }], där andrad är hela den ändrade frasen i skalsteg.
export function mojliga(grader, { storlek, bryt = null, hall = 0, plats = null, rot = 60, lo = LO, hi = HI } = {}) {
  const ut = [];
  for (const st of [].concat(storlek)) for (let i = 1; i < grader.length; i++) for (const r of [1, -1]) {
    if ((plats != null && i !== plats) || (hall && r !== hall)) continue;
    const grad = grader[i] + r * SKALSTEG[st], m0 = tonAv(rot, grader[i]), m1 = tonAv(rot, grad);
    if (!HALVA[st].includes(Math.abs(m1 - m0)) || m1 < lo || m1 > hi) continue;
    const andrad = grader.map((g, k) => (k === i ? grad : g));
    if (bryt != null && sammaForm(grader, andrad) === bryt) continue;
    ut.push({ i, grad, storlek: st, upp: r > 0, andrad });
  }
  return ut;
}
const fardig = (rot, grader, v) => ({ rot, grader, andrad: v.andrad, i: v.i, upp: v.upp, storlek: v.storlek, toner: grader.map((g) => tonAv(rot, g)), nya: v.andrad.map((g) => tonAv(rot, g)) });
// En fras om n toner och en variant där exakt en ton är ändrad efter regeln (se mojliga). Vilken ton som ändras och åt
// vilket håll bestäms först, så att alla platser och båda hållen kommer lika ofta. Sedan söks en fras som går att ändra så.
export function par(n, regel, slump = Math.random) {
  const rot = regel.rot ?? valj(slump, ROTTER), plats = regel.plats ?? hel(slump, 1, n - 1), hall = regel.hall || (slump() < 0.5 ? 1 : -1);
  for (let varv = 0; varv < 900; varv++) {
    // Går det inte släpps först hållet (om det inte är bestämt av uppgiften), sedan platsen.
    const grader = nyFras(n, slump), m = mojliga(grader, { ...regel, rot, plats: varv < 600 ? plats : null, hall: regel.hall || (varv < 300 ? hall : 0) });
    if (m.length) return fardig(rot, grader, valj(slump, m));
  }
  throw new Error('Ingen ändring gick att göra: ' + JSON.stringify(regel));
}

// Melodier som barnet kan (traditionella, äldre än hundra år): början av dem, i skalsteg och längder i slag.
export const KANDA = {
  blinka: { grader: [0, 0, 4, 4, 5, 5, 4], len: [1, 1, 1, 1, 1, 1, 2] },           // Blinka lilla stjärna
  jakob: { grader: [0, 1, 2, 0, 0, 1, 2, 0], len: [1, 1, 1, 1, 1, 1, 1, 1] },       // Broder Jakob
  bjornen: { grader: [0, 0, 0, 2, 1, 1, 1, 3], len: [1, 1, 1, 1, 1, 1, 1, 1] },     // Björnen sover (samma melodi som Gubben Noak)
};
// En känd melodi med en ton som är fel. Platsen väljs först, så att alla platser utom den första kommer lika ofta.
export function kandPar(id, regel, slump = Math.random) {
  const K = KANDA[id], rot = regel.rot ?? valj(slump, [60, 62]), m = mojliga(K.grader, { ...regel, rot }), i = valj(slump, [...new Set(m.map((x) => x.i))]);
  return { id, len: K.len, ...fardig(rot, K.grader, valj(slump, m.filter((x) => x.i === i))) };
}

// Rytmen: samma toner i två versioner. lang har en lång ton på plats j, kort har den tonen som två korta. Båda är lika
// långa. fin = false: två slag mot ett och ett (tydligt). fin = true: ett slag mot ett halvt och ett halvt (mindre).
export function rytmPar(grader, j, fin = false) {
  const d = fin ? 0.5 : 1;
  return { lang: grader.map((g, k) => ({ g, len: k === j ? 2 * d : 1 })), kort: grader.flatMap((g, k) => (k === j ? [{ g, len: d }, { g, len: d }] : [{ g, len: 1 }])) };
}
export const slagIFras = (f) => f.reduce((s, t) => s + t.len, 0);
// När varje ton börjar, räknat i slag från frasens början.
export const anslag = (f) => { let s = 0; return f.map((t) => { const a = s; s += t.len; return a; }); };

// Trummönster i åtta rutor (en ruta är ett halvt slag): K = bastrumma, S = virvel, punkt = tyst.
export const TRUM = ['K.S.K.S.', 'K.S.KKS.', 'KKS.K.S.', 'K.SSK.S.', 'K.K.S...', 'K.S.K.SS', 'KK..S.S.', 'K..KS.K.'];
// Ett mönster och en variant där ett slag saknas eller har kommit till (aldrig det första). Ett nytt slag får den andra
// trummans ljud än slaget före, så att det hörs tydligt.
export function trumPar(slump = Math.random) {
  const bas = valj(slump, TRUM), till = slump() < 0.5, platser = [...bas].map((c, i) => i).filter((i) => i > 0 && (bas[i] === '.') === till), i = valj(slump, platser);
  const fore = [...bas.slice(0, i)].reverse().find((c) => c !== '.'), udda = [...bas]; udda[i] = till ? (fore === 'K' ? 'S' : 'K') : '.';
  return { bas, udda: udda.join(''), i, till };
}

// ---------- Stegen ----------
// lador = antal lådor, n = antal toner, regel = ändringen (se mojliga).
export const UDDA = [
  { lador: 3, n: 3, regel: { storlek: 'oktav', bryt: true } },
  { lador: 3, n: 3, regel: { storlek: 'kvint', bryt: true } },
  { lador: 3, n: 4, regel: { storlek: 'ters' } },
  { lador: 4, n: 3, regel: { storlek: 'ters' } },
  { lador: 3, trum: true },
  { lador: 3, n: 4, regel: { storlek: 'steg', bryt: false } },
];
export const LIKA = [
  { n: 4, regel: { storlek: ['oktav', 'kvint'], bryt: true } },
  { n: 5, regel: { storlek: 'ters' } },
  { n: 5, regel: { storlek: 'steg' } },
];
// kand = en melodi barnet kan, med en ton som är fel och bara en uppspelning.
export const VAR = [
  { n: 3, regel: { storlek: 'oktav', bryt: true } },
  { n: 4, regel: { storlek: 'kvint', bryt: true } },
  { n: 4, regel: { storlek: 'ters' } },
  { n: 5, regel: { storlek: 'ters' } },
  { n: 5, regel: { storlek: 'steg', bryt: false } },
  { n: 6, regel: { storlek: 'steg', bryt: false } },
  { kand: true, regel: { storlek: 'ters' } },
];
export const HUR = [
  { n: 3, regel: { storlek: ['oktav', 'kvint'] } },
  { n: 4, regel: { storlek: 'ters' } },
  { n: 5, regel: { storlek: 'steg' } },
];
// ton = tonändringen, fin = den mindre rytmändringen (se rytmPar), val = det som kan ha hänt.
export const SORT = [
  { n: 4, ton: { storlek: ['oktav', 'kvint'], bryt: true }, fin: false, val: ['ton', 'rytm'] },
  { n: 5, ton: { storlek: 'ters' }, fin: true, val: ['ton', 'rytm'] },
  { n: 5, ton: { storlek: 'ters' }, fin: true, val: ['ton', 'rytm', 'inget'] },
];
const stegAv = (lista, s) => lista[Math.max(0, Math.min(s, lista.length - 1))];
// Ett gratis fel finns bara när det är minst fyra kulor att välja på (den första ändras aldrig): annars lönar det sig att gissa.
export const gratisFel = (n) => n >= 5;

// ---------- Uppgifternas data ----------
const somToner = (ms, len) => ms.map((m, k) => ({ m, len: len ? len[k] : 1 }));
const unika = (...listor) => [...new Set(listor.flat().map((t) => (typeof t === 'number' ? t : t.m)))];
// Vilken låda var annorlunda: mon = mönstret per låda ({ toner } eller { trum }), udda = lådan som är annorlunda.
export function uddaUppgift(P, slump = Math.random) {
  const udda = hel(slump, 0, P.lador - 1), slag = P.lador >= 4 ? 0.36 : SLAG; let vanlig, annan, notes = [];
  if (P.trum) { const X = trumPar(slump); vanlig = { trum: X.bas }; annan = { trum: X.udda, stark: X.till ? [X.i] : [] }; }
  else { const X = par(P.n, P.regel, slump); vanlig = { toner: somToner(X.toner) }; annan = { toner: somToner(X.nya), stark: [X.i] }; notes = unika(X.toner, X.nya); }
  return { answer: String(udda), udda, slag, notes, sing: true, mon: Array.from({ length: P.lador }, (_, k) => (k === udda ? annan : vanlig)) };
}
// En fras två gånger: a = första gången, b = andra gången. i = tonen som ändrades (-1 om ingen), var och blev = den tonen
// före och efter, starkA och starkB = tonerna som lyfts fram i facit.
export function tonUppgift(n, regel, slump = Math.random, andrad = true) {
  const X = par(n, regel, slump);
  if (!andrad) return { a: somToner(X.toner), b: somToner(X.toner), i: -1, var: null, blev: null, starkA: null, starkB: null, notes: unika(X.toner) };
  return { a: somToner(X.toner), b: somToner(X.nya), i: X.i, upp: X.upp, storlek: X.storlek, var: X.toner[X.i], blev: X.nya[X.i], starkA: [X.i], starkB: [X.i], notes: unika(X.toner, X.nya) };
}
export function kandUppgift(id, regel, slump = Math.random) {
  const X = kandPar(id, regel, slump);
  return { kand: id, slag: 0.45, a: somToner(X.toner, X.len), b: somToner(X.nya, X.len), i: X.i, upp: X.upp, storlek: X.storlek, var: X.toner[X.i], blev: X.nya[X.i], starkA: [X.i], starkB: [X.i], notes: unika(X.toner, X.nya) };
}
// Tonen eller rytmen: första gången är frasen med en lång ton eller med samma ton som två korta. Andra gången är antingen
// en ton ändrad (typ 'ton'), rytmen den andra versionen (typ 'rytm'), eller allt som förut (typ 'inget').
export function sortUppgift(P, slump = Math.random, typ = valj(slump, P.val)) {
  const rot = valj(slump, ROTTER), ton = (f) => f.map((t) => ({ m: tonAv(rot, t.g), len: t.len }));
  for (let varv = 0; varv < 900; varv++) {
    const grader = nyFras(P.n, slump), j = hel(slump, 1, P.n - 1), R = rytmPar(grader, j, P.fin), langForst = slump() < 0.5, forst = langForst ? R.lang : R.kort;
    const ut = { typ, answer: typ, a: ton(forst), i: -1, var: null, blev: null, starkA: null, starkB: null };
    if (typ === 'inget') ut.b = ton(forst);
    else if (typ === 'rytm') { ut.b = ton(langForst ? R.kort : R.lang); ut.starkA = langForst ? [j] : [j, j + 1]; ut.starkB = langForst ? [j, j + 1] : [j]; }
    else {
      const m = mojliga(forst.map((t) => t.g), { ...P.ton, rot }); if (!m.length) continue;
      const v = valj(slump, m); ut.b = ton(forst.map((t, k) => (k === v.i ? { ...t, g: v.grad } : t)));
      Object.assign(ut, { i: v.i, upp: v.upp, storlek: v.storlek, var: ut.a[v.i].m, blev: ut.b[v.i].m, starkA: [v.i], starkB: [v.i] });
    }
    ut.notes = unika(ut.a, ut.b); return ut;
  }
  throw new Error('Ingen uppgift gick att göra: ' + JSON.stringify(P));
}

// ---------- Texter ----------
addText({
  sv: { q_an_udda: 'Vilken var annorlunda?', q_an_lika: 'Samma eller ändrad?', q_an_var: 'Vilken ton ändrades?', q_an_kand: 'Vilken ton lät fel?', q_an_hur: 'Ljusare eller mörkare?',
    q_an_sort: 'Tonen eller rytmen?', q_an_sort3: 'Tonen, rytmen eller inget?',
    m_an_udda: 'En spelar annorlunda', m_an_trum: 'En trummar annorlunda', m_an_samma: 'Samma två gånger', m_an_andrad: 'En ton har ändrats', m_an_var: 'Den här tonen ändrades',
    m_an_kand: 'Den här tonen lät fel', m_an_ljusare: 'Tonen blev ljusare', m_an_morkare: 'Tonen blev mörkare', m_an_tonen: 'En ton ändrades', m_an_rytmen: 'Rytmen ändrades' },
  en: { q_an_udda: 'Which one was different?', q_an_lika: 'Same or changed?', q_an_var: 'Which note changed?', q_an_kand: 'Which note was wrong?', q_an_hur: 'Higher or lower?',
    q_an_sort: 'The note or the rhythm?', q_an_sort3: 'Note, rhythm or nothing?',
    m_an_udda: 'One plays differently', m_an_trum: 'One drums differently', m_an_samma: 'The same twice', m_an_andrad: 'One note has changed', m_an_var: 'This note changed',
    m_an_kand: 'This note was wrong', m_an_ljusare: 'The note got higher', m_an_morkare: 'The note got lower', m_an_tonen: 'A note changed', m_an_rytmen: 'The rhythm changed' },
});

// ---------- Bilder ----------
// Två rader är två gånger: den övre raden (en prick) är första gången, den nedre (två prickar) är andra gången.
const svg = (body) => `<svg class="ic" viewBox="0 0 100 70" aria-hidden="true">${body}</svg>`, L = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const GRA = '#8d9bc4', NY = '#f08a2c', LJUS = '#ffe25c', MORK = '#4a36b0', X4 = [31, 49, 67, 85];
const kula = (x, y, r = 7.5, fill = GRA) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${L}/><circle cx="${x - r * 0.32}" cy="${y - r * 0.34}" r="${r * 0.26}" fill="#fff" opacity=".7"/>`;
const skugga = (x, y, r = 7.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffdf4" stroke="#8d8672" stroke-width="2.2" stroke-dasharray="3.4 2.6"/>`;
const prick = (y, n) => [0, 1].slice(0, n).map((k) => `<circle cx="${7 + k * 8}" cy="${y}" r="2.8" fill="${INK}" opacity=".6"/>`).join('');
const rader = (ovre, nedre) => prick(19, 1) + prick(51, 2) + `<line x1="4" y1="35" x2="96" y2="35" stroke="${INK}" stroke-width="1.5" opacity=".15"/>` + ovre + nedre;
const kulor = (y) => X4.map((x) => kula(x, y)).join('');
const kloss = (x, y, w, fill = GRA) => `<rect x="${x}" y="${y - 6.5}" width="${w}" height="13" rx="5" fill="${fill}" ${L}/>`;
const pil = (x, upp) => { const y = (v) => (upp ? v : 70 - v); return `<path d="M${x} ${y(54)} V${y(20)} M${x - 9} ${y(30)} L${x} ${y(18)} L${x + 9} ${y(30)}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`; };
export const AN_BILD = {
  samma: svg(rader(kulor(19), kulor(51))),
  // En kula i den nedre raden har flyttat sig: en ton är ändrad.
  andrad: svg(rader(kulor(19), X4.map((x, k) => (k === 2 ? skugga(x, 51) + kula(x, 41, 8, NY) : kula(x, 51))).join(''))),
  // En lång kloss i den övre raden har blivit två korta i den nedre: rytmen är ändrad.
  rytm: svg(rader(kloss(24, 19, 13) + kloss(40, 19, 13) + kloss(56, 19, 26) + kloss(85, 19, 11.5), kloss(24, 51, 13) + kloss(40, 51, 13) + kloss(56, 51, 11.5, NY) + kloss(70.5, 51, 11.5, NY) + kloss(85, 51, 11.5))),
  // Tonen flyttade sig uppåt (ljusare: en liten gul kula) eller neråt (mörkare: en stor mörk kula). Den streckade ringen är där tonen var.
  ljusare: svg(skugga(40, 51, 11) + kula(40, 18, 10, LJUS) + pil(74, true)),
  morkare: svg(skugga(40, 18, 11) + kula(40, 50, 13, MORK) + pil(74, false)),
};
const kort = (...ids) => ids.map((id) => ({ id, html: AN_BILD[id === 'ton' ? 'andrad' : id === 'inget' ? 'samma' : id] }));

// ---------- Ljud ----------
// Lägger en fras på ljudklockan från t0. toner = [{ m, len }], slag = sekunder per slag. stark = tonerna som lyfts fram
// i facit (de andra spelas svagare). Tonerna ska vara framräknade innan (A.warm).
function lagg(toner, t0, slag, stark = null) {
  let s = 0;
  toner.forEach((t, k) => { A.note('keys', t.m, { when: t0 + s, dur: t.len * slag * 0.92 + 0.08, vel: 0.85, gain: !stark ? 1 : stark.includes(k) ? 1.15 : 0.55 }); s += t.len * slag; });
  return s;
}
const langd = (toner, slag) => slagIFras(toner) * slag;
// Den ändrade tonen för sig: först som den var, sedan som den blev.
const TON = 0.6;
const tonPar = (t, t0) => { [t.var, t.blev].forEach((m, k) => A.note('keys', m, { when: t0 + k * TON, dur: TON * 0.95, vel: 0.9 })); return 2 * TON; };
const TRUMMA = { K: 'kick', S: 'snare' };
const monLangd = (mon, slag) => (mon.trum ? (mon.trum.length * slag) / 2 : langd(mon.toner, slag));
function spelaMon(mon, t0, slag, facit) {
  if (mon.trum) [...mon.trum].forEach((c, i) => { if (TRUMMA[c]) A.drum(TRUMMA[c], { when: t0 + (i * slag) / 2, vel: facit && mon.stark && mon.stark.includes(i) ? 1 : 0.8 }); });
  else lagg(mon.toner, t0, slag, facit ? mon.stark || null : null);
}
// Räknar fram ljuden innan de läggs i tid (trummorna med ett tyst slag, som i klang.js).
function forbered(t) { if (t.mon && t.mon[0].trum) { for (const d of ['kick', 'snare']) A.drum(d, { when: A.now(), vel: 0.001 }); } else A.warm('keys', t.notes); }
const blink = (quiz, kortet, at, sek) => { if (!kortet) return; quiz.later(() => kortet.classList.add('playing'), at); quiz.later(() => kortet.classList.remove('playing'), at + sek); };
// Motorn anropar task.sound på tre sätt, och de går att skilja på det den skickar med:
//   frågan (och lyssna igen)        korten följer med, och på ett vanligt kort är quiz.facit tomt
//   facit efter ett fel svar        quiz.facit är satt och uppgiften är inget möt-kort
//   efter trycket på ett möt-kort   inga kort följer med
const lage = (t, quiz, cards) => (t.meet ? (cards ? 'fraga' : 'efter') : quiz && quiz.facit ? 'facit' : 'fraga');

// Lådorna låter i tur och ordning. Facit: en vanlig låda och sedan den udda, långsamt. Efter möt-kortet: bara den udda.
const PAUS_LADA = 0.45;
function uddaLjud(t) {
  const N = t.mon.length, en = (k) => monLangd(t.mon[0], t.slag * k);
  t.opts = t.mon.map((_, i) => ({ id: String(i), html: BILD.box[i] }));
  t.len = (k) => N * en(k) + (N - 1) * PAUS_LADA * k;
  t.sound = (slow, quiz, cards) => {
    const L = lage(t, quiz, cards), k = L === 'facit' ? 1.3 : slow ? 1.6 : 1, e = en(k), paus = PAUS_LADA * k;
    const tur = L === 'efter' ? [t.udda] : L === 'facit' ? [t.udda === 0 ? 1 : 0, t.udda] : t.mon.map((_, i) => i);
    forbered(t); const t0 = A.now() + 0.06;
    tur.forEach((i, j) => { spelaMon(t.mon[i], t0 + j * (e + paus), t.slag * k, L === 'facit'); blink(quiz, cards && cards[i], j * (e + paus), e); });
    return tur.length * e + (tur.length - 1) * paus;
  };
  return t;
}
// En fras två gånger med en kort paus. Facit: båda långsamt med det ändrade starkare, och sedan (om en ton ändrades)
// den tonen för sig, som den var och som den blev. Efter möt-kortet: bara tonparet, eller andra gången en gång till.
const PAUS_FRAS = 0.6;
function tvaLjud(t) {
  t.len = (k) => (langd(t.a, SLAG) + PAUS_FRAS + langd(t.b, SLAG)) * k;
  t.sound = (slow, quiz, cards) => {
    const L = lage(t, quiz, cards), k = L === 'facit' ? 1.25 : slow ? 1.6 : 1, slag = SLAG * k, la = langd(t.a, slag), lb = langd(t.b, slag), paus = PAUS_FRAS * k;
    A.warm('keys', t.notes); const t0 = A.now() + 0.06;
    if (L === 'efter') { if (t.var != null) return tonPar(t, t0); lagg(t.b, t0, slag); return lb; }
    lagg(t.a, t0, slag, L === 'facit' ? t.starkA : null); lagg(t.b, t0 + la + paus, slag, L === 'facit' ? t.starkB : null);
    return la + paus + lb + (L === 'facit' && t.var != null ? 0.45 + tonPar(t, t0 + la + paus + lb + 0.45) : 0);
  };
  return t;
}

// ---------- Ytan till an_var ----------
// En rad neutrala kulor, en per ton: alla i samma färg och på samma höjd, så att raden inte visar melodins form.
// Frasen spelas och kulorna blinkar i tur och ordning, först som den var (lampan med en prick lyser) och sedan med en ton
// ändrad (lampan med två prickar). Sedan trycker barnet på kulan som ändrades. Med minst fem kulor är första felet gratis
// (båda hörs igen, långsamt). Facit, också efter rätt svar: kulan flyttar sig dit tonen hamnade (uppåt och gul = ljusare,
// neråt och mörk = mörkare), en streckad ring står kvar där tonen var, och de två tonerna hörs efter varandra.
const LYFT = { steg: 0.42, ters: 0.58, kvint: 0.78, oktav: 0.95 };          // hur långt kulan flyttar sig, i kulor
function render(task, ui) {
  const Q = ui.quiz, later = (fn, s) => Q.later(fn, Math.max(0, s)), en = !!task.kand, grund = task.slag || SLAG;
  const root = el('div', 'an-var wait' + (en ? ' an-en' : '')), varv = el('div', 'an-varv', '<i class="an-pip"><b></b></i><i class="an-pip"><b></b><b></b></i>'), rad = el('div', 'an-rad');
  const pips = [...varv.children];
  const platser = task.b.map((_, i) => { const p = el('button', 'an-plats', '<span class="an-skugga"></span><span class="an-kula"></span>'); p.type = 'button'; tap(p, () => tryck(i)); rad.appendChild(p); return p; });
  root.append(varv, rad); ui.el.appendChild(root);
  let open = false, fel = 0, autoPa = false;

  const stang = () => { open = false; root.classList.add('wait'); platser.forEach((p) => p.classList.remove('an-blink', 'an-fel', 'an-tapme', 'an-nej')); pips.forEach((p) => p.classList.remove('an-pa')); };
  // Ytan öppnas: nu får barnet trycka. På möt-kortet pekas den ändrade kulan ut.
  const oppna = () => { if (task.done) return; open = true; root.classList.remove('wait'); pips.forEach((p) => p.classList.remove('an-pa')); if (task.guide) platser[task.i].classList.add('an-tapme'); };
  // Kulorna blinkar i takt med en fras som börjar om vantan sekunder. nr = vilken lampa som lyser under tiden.
  const blinka = (toner, vantan, slag, nr) => {
    vid(Q, () => pips.forEach((p, k) => p.classList.toggle('an-pa', k === nr)), vantan);
    anslag(toner).forEach((a, i) => { vid(Q, () => platser[i].classList.add('an-blink'), vantan + a * slag); vid(Q, () => platser[i].classList.remove('an-blink'), vantan + a * slag + Math.min(toner[i].len * slag * 0.7, 0.4)); });
  };
  // Spelar frasen som den var och sedan som den blev (en känd melodi hörs bara en gång, med den felaktiga tonen).
  // Ytan är låst under tiden. Svarar med hur många sekunder det tar.
  const spela = (slow) => {
    const k = slow ? 1.5 : 1, slag = grund * k, paus = 0.7 * k, la = langd(task.a, slag), lb = langd(task.b, slag);
    stang(); A.warm('keys', task.notes); const t0 = A.now() + 0.06;
    if (en) { lagg(task.b, t0, slag); blinka(task.b, 0.06, slag, -1); return 0.06 + lb; }
    lagg(task.a, t0, slag); lagg(task.b, t0 + la + paus, slag);
    blinka(task.a, 0.06, slag, 0); blinka(task.b, 0.06 + la + paus, slag, 1);
    return 0.06 + la + paus + lb;
  };
  // Lyssna och öppna sedan. Öppningen läggs här varje gång, också när barnet lyssnar om (Q.stop släcker alla väntande tider).
  const lyssna = (slow) => { const s = spela(slow); ui.sounding(s); later(oppna, s - 0.15); return s; };
  // Facit: kulan flyttar sig dit tonen hamnade och de två tonerna hörs, ganger gånger. Svarar med hur många sekunder det tar.
  const visa = (ganger) => {
    const p = platser[task.i], vantan = 0.35, mellan = 0.3;
    root.classList.remove('wait'); root.classList.add('an-facit'); pips.forEach((x) => x.classList.remove('an-pa')); platser.forEach((x) => x.classList.remove('an-tapme', 'an-blink', 'an-nej'));
    p.style.setProperty('--an-f', (task.upp ? -1 : 1) * (LYFT[task.storlek] || 0.6)); p.classList.add('an-flytt', 'an-ratt', task.upp ? 'an-upp' : 'an-ner');
    A.warm('keys', [task.var, task.blev]); const t0 = A.now() + vantan;
    for (let g = 0; g < ganger; g++) {
      const s = g * (2 * TON + mellan); tonPar(task, t0 + s);
      ['an-nu-var', 'an-nu-blev'].forEach((c, k) => { vid(Q, () => p.classList.add(c), vantan + s + k * TON); vid(Q, () => p.classList.remove(c), vantan + s + k * TON + TON * 0.8); });
    }
    return vantan + ganger * 2 * TON + (ganger - 1) * mellan + 0.15;
  };
  // Ett tryck på en kula. Medan det spelas, och på en kula som inte är den utpekade på möt-kortet, nickar kulan bara till.
  function tryck(i) {
    if (task.done) return;
    const p = platser[i];
    if (!open || (task.guide && i !== task.i)) { p.classList.remove('an-nej'); void p.offsetWidth; p.classList.add('an-nej'); return; }
    if (i === task.i) { open = false; p.classList.add('an-ratt'); return ui.finish(task.guide ? { meet: true } : { right: true }, visa(1)); }
    fel++; p.classList.add('an-fel');
    if (fel === 1 && task.gratis) {                                // en gång till: båda hörs igen, långsamt
      open = false; ui.slip(); later(() => { lyssna(true); if (autoPa) robot(); }, 0.6); return;
    }
    open = false; ui.finish({ right: false }, visa(2));
  }
  ui.listen((slow) => { Q.stop(); ui.sounding(0); lyssna(slow); if (autoPa) robot(); });
  // Testroboten väntar tills ytan är öppen och trycker på kulan som ändrades.
  const robot = () => { if (task.done || !root.isConnected) return; if (!open) return later(robot, 0.12); platser[task.i].click(); };
  task.auto = () => { autoPa = true; robot(); };
  later(() => lyssna(false), ui.lead);
}

// ---------- Sorterna ----------
addSort('an_udda', {
  label: 'Minne: vilken var annorlunda', max: UDDA.length - 1, meets: ['an_udda'], meetAt: (s) => (s === 4 ? 'an_trum' : null), range: [[LO, HI]], weight: 2,
  make: (s) => uddaLjud(uddaUppgift(stegAv(UDDA, s))),
  // Möt-korten: två lådor spelar lika och en mycket annorlunda (en oktav, eller ett trumslag till). Den udda pekas ut.
  meet(t, key) { uddaLjud(Object.assign(t, uddaUppgift(key === 'an_trum' ? UDDA[4] : UDDA[0]))); },
});
addSort('an_lika', {
  label: 'Minne: samma eller ändrad', max: LIKA.length - 1, meets: ['an_samma', 'an_andrad'], range: [[LO, HI]], weight: (s) => (s === 0 ? 1 : 2),
  make(s) { const P = stegAv(LIKA, s), andrad = Math.random() < 0.5; return tvaLjud({ ...tonUppgift(P.n, P.regel, Math.random, andrad), answer: andrad ? 'andrad' : 'samma', opts: kort('samma', 'andrad') }); },
  meet(t, key) { const id = key === 'an_samma' ? 'samma' : 'andrad'; tvaLjud(Object.assign(t, tonUppgift(4, { storlek: 'oktav', bryt: true }, Math.random, id === 'andrad'), { answer: id, opts: kort(id) })); },
});
addSort('an_var', {
  label: 'Minne: vilken ton ändrades', max: VAR.length - 1, meets: ['an_var'], meetAt: (s) => (s === 6 ? 'an_kand' : null), range: [[LO, HI]], weight: 2, render,
  make(s) {
    const P = stegAv(VAR, s);
    if (P.kand) return { ...kandUppgift(valj(Math.random, Object.keys(KANDA)), P.regel), prompt: 'q_an_kand', gratis: true };
    return { ...tonUppgift(P.n, P.regel), kand: null, slag: SLAG, gratis: gratisFel(P.n) };
  },
  // Möt-korten: tre kulor och en oktav, eller Blinka lilla stjärna med en ton som är mycket fel. Den ändrade kulan pekas ut.
  meet(t, key) { Object.assign(t, key === 'an_kand' ? kandUppgift('blinka', { storlek: ['oktav', 'kvint'], bryt: true }) : { ...tonUppgift(3, { storlek: 'oktav', bryt: true }), kand: null, slag: SLAG }, { gratis: false }); },
});
addSort('an_hur', {
  label: 'Minne: ljusare eller mörkare', max: HUR.length - 1, meets: ['an_ljusare', 'an_morkare'], range: [[LO, HI]], weight: (s) => (s === 0 ? 1 : 2),
  make(s) { const P = stegAv(HUR, s), upp = Math.random() < 0.5; return tvaLjud({ ...tonUppgift(P.n, { ...P.regel, hall: upp ? 1 : -1 }), answer: upp ? 'ljusare' : 'morkare', opts: kort('ljusare', 'morkare') }); },
  meet(t, key) { const id = key === 'an_ljusare' ? 'ljusare' : 'morkare'; tvaLjud(Object.assign(t, tonUppgift(3, { storlek: 'oktav', hall: id === 'ljusare' ? 1 : -1 }), { answer: id, opts: kort(id) })); },
});
addSort('an_sort', {
  label: 'Minne: tonen eller rytmen', max: SORT.length - 1, meets: ['an_tonen', 'an_rytmen'], range: [[LO, HI]], weight: 2,
  make(s) { const P = stegAv(SORT, s), t = tvaLjud({ ...sortUppgift(P), opts: kort(...P.val) }); if (P.val.length > 2) t.prompt = 'q_an_sort3'; return t; },
  meet(t, key) { const id = key === 'an_tonen' ? 'ton' : 'rytm'; tvaLjud(Object.assign(t, sortUppgift(SORT[0], Math.random, id), { opts: kort(id) })); },
});

// ---------- Tråden ----------
// Stommen är an_udda och an_var, som vävs genom hela trappan. an_lika är en kort bro in till an_var. an_hur kommer när
// barnet hittar den ändrade tonen, och an_sort sist.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort: 'an_' + sort, step, text, ny, fran, mot });
addTrad({ id: 'andring', namn: 'Minne: vad ändrades?', om: 'Hålla en kort melodi i minnet och höra när något i den har ändrats: vilken gång, vilken ton, åt vilket håll, och om det var tonen eller rytmen.', steg: [
  R('udda', 0, 'Tre lådor spelar tre toner var. Två spelar lika och en mycket annorlunda. Den udda lådan blinkar, tryck på den.', 'höra att något är annorlunda', 5, 'an_udda'),
  R('udda', 0, 'Tre lådor spelar samma tre toner, men i en av dem hoppar en ton en hel oktav. Vilken låda var annorlunda?', '', 5),
  R('udda', 1, 'Tre lådor, tre toner. I en av dem är en ton flyttad en kvint. Vilken låda var annorlunda?', 'en mindre ändring', 5),
  R('lika', 0, 'Fyra toner hörs två gånger, precis likadant. Tryck på bilden med två lika rader.', 'samma melodi två gånger', 5, 'an_samma'),
  R('lika', 0, 'Fyra toner hörs två gånger. Andra gången hoppar en ton en oktav. Tryck på bilden där en kula har flyttat sig.', 'en ton kan vara ändrad', 5, 'an_andrad'),
  R('lika', 0, 'Fyra toner två gånger. Var det samma, eller var en ton ändrad? Ändringen är stor och bryter melodins form.', '', 5),
  R('var', 0, 'Tre kulor blinkar med tonerna, två gånger. Andra gången hoppar en ton en oktav. Den kulan blinkar sedan, tryck på den.', 'peka ut tonen som ändrades', 5, 'an_var'),
  R('var', 0, 'Tre kulor, två gånger. Andra gången hoppar en ton en oktav. Tryck på kulan som ändrades.', '', 5),
  R('udda', 2, 'Tre lådor spelar fyra toner var. I en av dem är en ton flyttad en ters. Vilken låda var annorlunda?', 'fyra toner att hålla i minnet', 5),
  R('var', 1, 'Fyra kulor. Andra gången är en ton flyttad en kvint, så att melodin vänder åt andra hållet. Vilken kula?', 'fyra kulor', 5),
  R('udda', 3, 'Fyra lådor spelar tre toner var. En av dem har en ton flyttad en ters. Vilken låda?', 'fyra lådor', 6),
  R('lika', 1, 'Fem toner två gånger. Samma, eller en ton flyttad en ters?', 'fem toner', 6),
  R('var', 2, 'Fyra kulor. Andra gången är en ton flyttad en ters. Vilken kula?', '', 6),
  R('hur', 0, 'Tre toner två gånger. Andra gången blir en ton mycket ljusare. Tryck på bilden med pilen upp.', 'åt vilket håll tonen flyttade sig', 6, 'an_ljusare'),
  R('hur', 0, 'Tre toner två gånger. Andra gången blir en ton mycket mörkare. Tryck på bilden med pilen ner.', '', 6, 'an_morkare'),
  R('hur', 0, 'Tre toner två gånger. Blev den ändrade tonen ljusare eller mörkare? Stor ändring.', '', 6),
  R('udda', 4, 'Tre lådor spelar ett trummönster. I en av dem har ett slag kommit till eller saknas. Den udda lådan blinkar, tryck på den.', 'trummor i stället för toner', 6, 'an_trum'),
  R('udda', 4, 'Tre lådor spelar ett trummönster. I en av dem saknas ett slag, eller så har ett slag kommit till. Vilken låda?', '', 6),
  R('var', 3, 'Fem kulor. Andra gången är en ton flyttad en ters. Vilken kula? Första felet är gratis, då hörs båda igen.', 'fem kulor', 6),
  R('hur', 1, 'Fyra toner två gånger. En ton är flyttad en ters. Ljusare eller mörkare?', '', 6),
  R('lika', 2, 'Fem toner två gånger. Samma, eller en ton flyttad ett enda steg?', 'ett steg är den minsta ändringen', 7),
  R('var', 4, 'Fem kulor. En ton är flyttad ett steg och melodin behåller sin form. Vilken kula?', 'ändringen syns inte i formen', 7),
  R('udda', 5, 'Tre lådor spelar fyra toner var. I en av dem är en ton flyttad ett steg, och formen är densamma. Vilken låda?', '', 7),
  R('hur', 2, 'Fem toner två gånger. En ton är flyttad ett steg. Ljusare eller mörkare?', '', 7),
  R('var', 5, 'Sex kulor. En ton är flyttad ett steg och formen är densamma. Vilken kula?', 'sex toner att hålla i minnet', 8),
  R('var', 6, 'Början av Blinka lilla stjärna hörs en gång, men en ton är fel. Den kulan blinkar sedan, tryck på den.', 'en melodi du kan, med en ton som är fel', 7, 'an_kand'),
  R('var', 6, 'Början av en melodi du kan (Blinka lilla stjärna, Broder Jakob eller Björnen sover) hörs en gång. En ton är fel. Vilken kula?', '', 7),
  R('sort', 0, 'En melodi två gånger. Andra gången är en ton ändrad, rytmen är samma. Tryck på bilden med kulorna.', 'tonen kan ändras', 7, 'an_tonen'),
  R('sort', 0, 'En melodi två gånger. Andra gången är rytmen ändrad: en lång ton har blivit två korta, eller tvärtom. Tryck på bilden med klossarna.', 'rytmen kan ändras', 7, 'an_rytmen'),
  R('sort', 0, 'En melodi två gånger. Var det en ton eller rytmen som ändrades? Tydliga ändringar.', '', 7),
  R('sort', 1, 'Tonen eller rytmen? Tonen flyttas bara en ters, och i rytmen är det en kort ton som blir två snabba (eller tvärtom).', 'mindre ändringar', 8),
  R('sort', 2, 'Tre bilder: en ton ändrades, rytmen ändrades, eller ingenting ändrades.', 'det kan också vara samma', 8),
] });
