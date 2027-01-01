// Tråden Bandet: barnet lär bandet en slinga, ett instrument i taget, och sedan spelar alla den tillsammans.
// En uppgift är EN slinga som går genom flera instrument (delar): först pianot, sedan gitarren, sedan noter åt flöjten.
// När ett instrument kan slingan spelar de som kan den ett varv med trummor, och nästa instrument står på tur. När alla kan
// den spelar hela bandet med bas och trummor i flera varv, och då går det att spela med på ytan (inget rättas).
// Jesper 2027-01-01: idén var bra men slingorna var för korta och varje instrument fick en egen uppgift med en ny slinga,
// så att det aldrig kändes som att spela ihop. Därför en slinga per uppgift, längre slingor (två takter) och ett långt slut.
// Raden av kulor överst är receptet. Kulan som pulserar är på tur. Ytan under är instrumentet: tangenter, gitarrhals
// eller notsystem. Ytan är öppen direkt: raden säger vad som ska spelas. Fel tryck avbryter inget: platsen pekas ut, och
// svaret är rätt om felen var få nog. Senare får ett instrument en egen rad (en stämma över, eller basen), och sist hittar
// barnet på slingan själv och lär bandet den.
// Utseendet står i band.css, rösten i band.rost.json, proven i band.test.mjs. Kontraktet står i MODULER.md.
import * as A from '../audio.js';
import { addSort, addText, addTrad } from './bas.js';
import { nameOf, pick, rnd, el, addStyle } from './ton.js';
import { keyboard } from './klav.js';
import { notsystem, platsAv, tonAv } from './staff.js';
import { hals, TON } from './guitar.js';
import { kulrad, somTon, tider, langd } from './kulrad.js';
import { INSTRUMENT } from './bilder-instrument.js';
import { vid as visaVid } from './klocka.js';
if (typeof document !== 'undefined') addStyle(new URL('./band.css', import.meta.url));

addText({
  sv: { q_slinga: 'Lär bandet slingan', q_slinga_fri: 'Hitta på bandets slinga',
    m_bd_slinga: 'Raden visar slingan', m_bd_gitarr: 'Gitarren lär sig samma slinga', m_bd_noter: 'Skriv slingan åt flöjten', m_bd_stamma: 'Gitarren får en egen rad', m_bd_bas: 'Basen', m_bd_fri: 'Nu bestämmer du slingan' },
  en: { q_slinga: 'Teach the band the riff', q_slinga_fri: 'Make up the band\'s riff',
    m_bd_slinga: 'The row shows the riff', m_bd_gitarr: 'The guitar learns the same riff', m_bd_noter: 'Write the riff for the flute', m_bd_stamma: 'The guitar gets its own line', m_bd_bas: 'The bass', m_bd_fri: 'Now you decide the riff' },
});

// ---------- Det som går att räkna på ----------
export const CDE = [60, 62, 64], CG = [60, 62, 64, 65, 67];
// Rösterna i bandet: vilket ljud, vilken oktav (mot det som står i raden) och vilken bild.
export const ROST = {
  klav: { inst: 'keys', okt: 0, bild: 'piano' }, hals: { inst: 'guitar', okt: 0, bild: 'gitarr' },
  noter: { inst: 'flute', okt: 12, bild: 'flojt' }, bas: { inst: 'bassline', okt: -12, bild: 'bas' },
};
// Trappan. pool = slingans toner, n = antal toner (4 = en takt, 7 = två takter med lång sluton). delar = instrumenten i tur
// och ordning: yta (tangenter, hals eller noter), stod (namn, farg, ingen), val (platser att välja på i notsystemet),
// egen (instrumentet har en egen rad: 'ters' eller 'bas'). fri = barnet hittar på slingan på det första instrumentet.
export const STEG = [
  { pool: CDE, n: 4, delar: [{ yta: 'klav', stod: 'namn' }] },
  { pool: CG, n: 4, delar: [{ yta: 'klav', stod: 'farg' }] },
  { pool: CDE, n: 4, delar: [{ yta: 'klav', stod: 'namn' }, { yta: 'hals', stod: 'namn' }] },
  { pool: CG, n: 7, delar: [{ yta: 'klav', stod: 'farg' }] },
  { pool: CG, n: 4, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'hals', stod: 'farg' }] },
  { pool: CDE, n: 4, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'noter', val: 2 }] },
  { pool: CG, n: 7, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'hals', stod: 'farg' }] },
  { pool: CDE, n: 4, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'hals', stod: 'farg' }, { yta: 'noter', val: 3 }] },
  { pool: CG, n: 7, delar: [{ yta: 'hals', stod: 'ingen' }, { yta: 'noter', val: 3 }] },
  { pool: CDE, n: 4, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'hals', stod: 'farg', egen: 'ters' }] },
  { pool: CG, n: 4, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'klav', rost: 'bas', stod: 'namn', egen: 'bas' }] },
  { pool: [60, 64, 67], n: 4, fri: true, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'hals', stod: 'farg' }] },
  { pool: CG, n: 7, fri: true, delar: [{ yta: 'klav', stod: 'farg' }, { yta: 'hals', stod: 'farg' }] },
];
export const MOT = { bd_slinga: 0, bd_gitarr: 2, bd_noter: 5, bd_stamma: 9, bd_bas: 10, bd_fri: 11 };
const MOTVID = Object.fromEntries(Object.entries(MOT).filter(([, s]) => s > 0).map(([k, s]) => [s, k]));

// En kort slinga: n toner ur pool. Den rör sig högst två platser i taget, har minst två olika toner och aldrig tre lika i rad.
export function slinga(pool, n) {
  for (;;) {
    let i = Math.random() < 0.5 ? 0 : rnd(0, pool.length - 1); const ix = [i];
    while (ix.length < n) { i = Math.max(0, Math.min(pool.length - 1, i + pick([-2, -1, -1, 0, 1, 1, 2]))); ix.push(i); }
    if (new Set(ix).size < 2) continue;
    if (ix.some((x, k) => k >= 2 && x === ix[k - 1] && x === ix[k - 2])) continue;
    return ix.map((x) => pool[x]);
  }
}
// En lång slinga, två takter: fyra toner, sedan de två första igen och en lång ton hemma (poolens första). Sju toner, åtta slag.
export function langSlinga(pool) {
  for (;;) {
    const a = slinga(pool, 4), ms = [...a, a[0], a[1], pool[0]];
    if (ms.some((x, k) => k >= 2 && x === ms[k - 1] && x === ms[k - 2])) continue;
    return ms.map((m, i) => ({ m, len: i === 6 ? 2 : 1 }));
  }
}
// Slingan för ett steg som toner med längd: { m, len }.
export const riff = (pool, n) => (n >= 7 ? langSlinga(pool) : slinga(pool, n).map(somTon));
// En ters över, i C-dur: C blir E, D blir F, E blir G.
export const TERS = { 60: 64, 62: 65, 64: 67 };
// Platser att välja på i notsystemet för en ton i läge pos. Två val: den rätta och en långt bort. Tre val: den rätta och
// två på samma sorts plats (linje eller mellanrum), två lägen bort. Lägena hålls mellan B under C (-1) och A (5).
export function kandidater(pos, val) {
  const LO = -1, HI = 5;
  if (val <= 2) { const far = []; for (let p = LO; p <= HI; p++) if (Math.abs(p - pos) >= 3) far.push(p); return [pos, pick(far)].sort((a, b) => a - b); }
  const ut = [pos]; for (const d of [-2, 2, -4, 4]) { const p = pos + d; if (ut.length < 3 && p >= LO && p <= HI) ut.push(p); }
  return ut.sort((a, b) => a - b);
}
export const platserFor = (toner, val) => toner.map(({ m }) => kandidater(platsAv(m), val || 2));
// Basen som följer med i slutet när inget instrument är bas: en lång ton hemma per halv takt.
export const kompBas = (slag) => { const ut = []; for (let kvar = slag; kvar > 0; kvar -= 2) ut.push({ m: 48, len: Math.min(2, kvar) }); return ut; };
// Så många fel tryck får barnet göra och ändå ha rätt: ett per instrument, och ett till när slingan är lång.
export const gransFel = (delar) => delar.length + (delar[0].toner.length > 4 ? 1 : 0);
// Uppgiftens data för ett steg. n kan kortas (möt-kortet). Delar med samma rad delar också på samma lista av toner.
export function uppgift(step, { n: kort } = {}) {
  const S = STEG[Math.max(0, Math.min(STEG.length - 1, step))], n = kort ? Math.min(S.n, kort) : S.n;
  const huvud = S.fri ? riff(S.pool, n).map((t) => ({ m: S.pool[0], len: t.len })) : riff(S.pool, n);
  const delar = S.delar.map((D, i) => {
    const d = { yta: D.yta, rost: D.rost || D.yta, stod: D.stod || 'ingen', val: D.val || 2, egen: D.egen || null, fri: !!S.fri && i === 0, pool: S.pool, toner: huvud };
    if (D.egen === 'ters') { d.toner = huvud.map((t) => ({ m: TERS[t.m], len: t.len })); d.pool = [64, 65, 67]; }
    if (D.egen === 'bas') { d.toner = pick([[48, 55], [48, 53], [55, 48], [53, 48]]).map((m) => ({ m, len: 2 })); d.pool = [48, 53, 55]; }
    if (D.yta === 'noter' && !S.fri) d.kand = platserFor(d.toner, d.val);
    return d;
  });
  return { delar, fri: !!S.fri, notes: [], answer: delar[delar.length - 1].toner.map((x) => x.m), prompt: S.fri ? 'q_slinga_fri' : 'q_slinga' };
}

// ---------- Ytorna: samma handgrepp för tangenter, hals och notsystem ----------
function ytaKlav(task, tryck) {
  const lo = task.rost === 'bas' ? 48 : 60, pool = task.pool;
  const k = keyboard({ lo, hi: lo + 11, sound: false, names: task.stod === 'namn' ? pool : false, color: task.stod !== 'ingen' ? pool : false, onPress: (m) => tryck(m) });
  if (task.fri) for (const m of k.map.keys()) if (!pool.includes(m)) k.mark(m, 'dold');
  return { el: k.el, kolumn() {}, peka: (m, on = true) => k.mark(m, 'tapme', on), rensa: () => k.clear('tapme'),
    ratt(m) { k.mark(m, 'ratt'); setTimeout(() => k.mark(m, 'ratt', false), 320); }, fel(m) { k.mark(m, 'fel'); setTimeout(() => k.mark(m, 'fel', false), 600); },
    blink: (m, sek) => k.flash(m, sek), tryck: (m) => k.press(m), visaAlla(ms) { for (const m of ms) k.ball(m); } };
}
const band5 = (m) => TON[nameOf(m)];
function ytaHals(task, tryck) {
  const pl = [...new Set([...(task.pool.length > 3 ? CG : []), ...task.pool])].map(band5);
  const h = hals({ band: 4, visa: [3, 5], only: pl, sound: false, onPress: (s, f, ton) => tryck(ton) });
  for (const m of task.pool) { const [s, f] = band5(m); if (task.stod === 'namn') h.ball(s, f, true); else if (task.stod === 'farg') h.dot(s, f, true); }
  const vid = (m, fn) => { const p = band5(m); if (p) fn(p[0], p[1]); };
  return { el: h.el, kolumn() {}, peka: (m, on = true) => vid(m, (s, f) => h.mark(s, f, 'tapme', on)), rensa: () => h.clear('tapme'),
    ratt: (m) => vid(m, (s, f) => { h.mark(s, f, 'ratt'); h.ring(s, f, 0.5); setTimeout(() => h.mark(s, f, 'ratt', false), 320); }),
    fel: (m) => vid(m, (s, f) => { h.mark(s, f, 'fel'); setTimeout(() => h.mark(s, f, 'fel', false), 600); }),
    blink: (m, sek) => vid(m, (s, f) => { h.flash(s, f, sek); h.ring(s, f, sek); }), tryck: (m) => vid(m, (s, f) => h.press(s, f)),
    visaAlla(ms) { for (const m of ms) vid(m, (s, f) => h.ball(s, f, true)); } };
}
function ytaNoter(task, tryck) {
  const n = task.toner.length; let kol = 0;
  const ns = notsystem({ kol: n, bredd: 46, lo: -2, onPick: (pos, k) => { if (k === kol) tryck(tonAv(pos)); } });
  const FULL = { farg: true, bokstav: true };
  return { el: ns.el, kolumn(i) { kol = i; ns.platser(i < n ? task.kand[i].map((pos) => ({ kol: i, pos })) : null); },
    peka: (m, on = true) => ns.peka(kol, platsAv(m), on), rensa() {},
    ratt: (m, i) => ns.satt(i, m, FULL), fel() { ns.ram('fel'); setTimeout(() => ns.ram(''), 500); },
    blink: (m, sek, i) => ns.blink(i, sek), tryck: (m) => ns.pick(platsAv(m), kol),
    visaAlla(ms, fran) { ns.platser(null); task.toner.forEach((t, i) => { if (i >= fran) ns.satt(i, t.m, FULL); }); } };
}
const YTA = { klav: ytaKlav, hals: ytaHals, noter: ytaNoter };

// ---------- Ritningen ----------
const SLAG = 0.44;                                     // sekunder per slag när bandet spelar
function rita(task, ui) {
  const q = ui.quiz, guide = !!task.guide, delar = task.delar, N = delar.length;
  const scen = el('div', 'bd-scen'), topp = el('div', 'bd-topp'), ytan = el('div', 'bd-yta');
  const totalt = delar.reduce((a, d) => a + d.toner.length, 0), slagen = langd(delar[0].toner, 1);
  let k = 0, at = 0, gjort = 0, fel = 0, slipat = false, hint = false, klar = false, last = false, jam = false, Y = null;

  // Raderna: en för slingan, och en till för ett instrument som har en egen rad. Framför varje rad står instrumenten som
  // spelar den, i den ordning de kommer med: de som kan slingan, det som är på tur (gul ram) och de som väntar (bleka).
  const rader = [], radFor = [];
  delar.forEach((d, i) => {
    let r = d.egen ? null : rader.find((x) => !x.egen);
    if (!r) {
      r = { egen: !!d.egen, band: el('span', 'bd-band'), el: el('div', 'bd-rad' + (d.egen ? ' bd-egen' : '')), kr: kulrad({ toner: d.toner, visa: d.fri ? 'dold' : 'bokstav', mitt: d.rost === 'bas' ? 48 : 60 }) };
      r.el.append(r.band, r.kr.el); topp.appendChild(r.el); rader.push(r);
    }
    d.ikon = el('span', 'bd-ikon kommer', INSTRUMENT[ROST[d.rost].bild] || ''); r.band.appendChild(d.ikon); radFor[i] = r;
  });
  scen.append(topp, ytan); ui.el.appendChild(scen);
  const las = (on) => { last = on; scen.classList.toggle('bd-las', on); };
  const lat = (d, m) => A.note(ROST[d.rost].inst, m + ROST[d.rost].okt, { dur: 0.5, vel: 0.9 });
  function visa() {
    const d = delar[k], n = d.toner.length;
    radFor[k].kr.nu(at < n && !klar ? at : -1); Y.rensa(); Y.kolumn(klar ? n : at);
    if (at >= n || last || klar) return;
    if (d.fri) { if (guide) for (const m of d.pool) Y.peka(m); } else if (guide || hint) Y.peka(d.toner[at].m);
  }
  // Ett instrument står på tur: dess yta ritas, dess rad börjar om från första kulan.
  function borja(i) {
    k = i; at = 0; hint = false; const d = delar[k], r = radFor[k];
    if (d.yta === 'noter' && !d.kand) d.kand = platserFor(d.toner, d.val);          // en egen slinga: platserna räknas ut när den är bestämd
    r.kr.rensa(); if (!d.fri) r.kr.visa('bokstav');
    delar.forEach((x, j) => { x.ikon.className = 'bd-ikon ' + (j < k ? 'med' : j === k ? 'ny' : 'kommer'); });
    rader.forEach((x) => x.el.classList.toggle('bd-nu', x === r));
    ytan.innerHTML = ''; ytan.className = 'bd-yta bd-' + d.yta; Y = YTA[d.yta](d, tryck); ytan.appendChild(Y.el);
    A.warm(ROST[d.rost].inst, d.pool.map((m) => m + ROST[d.rost].okt));
    visa();
  }

  // Ljudet räknas fram innan det läggs i tid. Flöjten hålls ut, så den får en tyst spelning med samma längd.
  const bas = delar.some((d) => d.rost === 'bas') ? null : { rost: 'bas', toner: kompBas(slagen) };
  const varm = (roster, slag) => { for (const d of roster) { const r = ROST[d.rost]; for (const t of d.toner) { if (t.m == null) continue; if (r.inst === 'flute') A.note(r.inst, t.m + r.okt, { when: A.now(), dur: t.len * slag * 0.92, gain: 0.0001 }); else A.warm(r.inst, [t.m + r.okt]); } } };
  const varmAlla = () => { varm(bas ? [...delar, bas] : delar, SLAG); for (const d of ['kick', 'hat', 'snare']) A.drum(d, { when: A.now(), vel: 0.001 }); };
  if (!task.fri) varmAlla();

  // Spelar de antal första instrumenten (och basen som följer med, om komp). Raderna blinkar i takt, och med yta blinkar också
  // platserna på ytan som visas. Svarar med hur många sekunder det tar.
  function spela(antal, { slag = SLAG, vantan = 0.15, varv = 1, trummor = false, komp = false, yta = false } = {}) {
    const roster = delar.slice(0, antal), alla = komp && bas ? [...roster, bas] : roster;
    const t0 = A.now(), hel = slagen * slag, g = alla.length > 3 ? 0.5 : alla.length > 2 ? 0.6 : alla.length > 1 ? 0.75 : 0.95;
    for (let v = 0; v < varv; v++) {
      const start = vantan + v * hel;
      for (const d of alla) { const r = ROST[d.rost]; for (const { i, vid, sek } of tider(d.toner, slag)) { const m = d.toner[i].m; if (m != null) A.note(r.inst, m + r.okt, { when: t0 + start + vid, dur: sek * 0.92, vel: 0.85, gain: g }); } }
      if (trummor) for (let b = 0; b < slagen; b++) {
        A.drum('hat', { when: t0 + start + b * slag, vel: 0.35 });
        if (b % 2 === 0) A.drum('kick', { when: t0 + start + b * slag, vel: 0.7 }); else if (komp) A.drum('snare', { when: t0 + start + b * slag, vel: 0.45 });
      }
      for (const r of new Set(roster.map((_, i) => radFor[i]))) {
        const visas = yta && r === radFor[k];
        r.kr.spela({ slag, vantan: start, later: (fn, sek) => visaVid(q, fn, sek), vid: visas ? (i, t, sek) => Y.blink(t.m, Math.min(0.4, sek * 0.7), i) : null });
      }
    }
    if (trummor) ui.pulse(Math.round(60 / slag), t0 + vantan);
    return vantan + varv * hel;
  }
  // Lyssna-knappen: raden som är på tur hörs på sitt instrument. Ytan är låst så länge.
  ui.listen((slow) => {
    if (klar || task.done || last || delar[k].fri) return;
    const slag = SLAG * (slow ? 1.6 : 1), d = delar[k], r = ROST[d.rost], t0 = A.now() + 0.15; varm([d], slag); las(true);
    for (const { i, vid, sek } of tider(d.toner, slag)) A.note(r.inst, d.toner[i].m + r.okt, { when: t0 + vid, dur: sek * 0.92, vel: 0.85 });
    radFor[k].kr.spela({ slag, vantan: 0.15, later: (fn, sek) => visaVid(q, fn, sek) });
    const sek = 0.15 + slagen * slag; ui.sounding(sek); q.later(() => { las(false); visa(); }, sek);
  });

  // Alla instrument kan slingan: hela bandet spelar den i flera varv med bas och trummor. Under tiden går ytan att spela på.
  function slut() {
    klar = true; scen.classList.add('bd-klar', 'bd-spelar'); visa();
    const right = guide || task.fri || fel <= gransFel(delar), varv = (slagen <= 4 ? 4 : 2) / (guide || !right ? 2 : 1);
    if (task.fri) varmAlla();
    const sek = spela(N, { vantan: 0.45, varv, trummor: true, komp: true, yta: true });
    task.fel = fel; jam = true; las(false); q.later(() => { jam = false; scen.classList.remove('bd-spelar'); }, sek);
    ui.finish(task.meet ? { meet: true } : right ? { right: true } : { right: false, part: Math.max(0, 1 - fel / totalt) }, sek);
  }
  // Ett instrument är klart. Finns det fler spelar de som kan slingan ett varv med trummor, och sedan är nästa på tur.
  function delKlar() {
    delar[k].ikon.className = 'bd-ikon med'; radFor[k].kr.nu(-1); Y.rensa();
    if (k + 1 >= N) return slut();
    if (task.fri) varmAlla();
    las(true); const sek = spela(k + 1, { vantan: 0.3, trummor: true, yta: true }); ui.sounding(sek);
    q.later(() => { if (task.done) return; borja(k + 1); las(false); visa(); }, sek + 0.1);
  }
  function tryck(m) {
    const d = delar[k];
    if (jam) { lat(d, m); Y.ratt(m, d.toner.length); return; }          // bandet spelar: spela med, inget rättas
    if (klar || task.done || last) return;
    const n = d.toner.length, r = radFor[k];
    if (d.fri) {                                       // fritt: varje ton ur pool duger, och raden fylls med det barnet väljer
      if (!d.pool.includes(m)) return;
      d.toner[at] = { m, len: d.toner[at].len }; r.kr.byt(at, d.toner[at]); r.kr.satt(at, true, { bock: false }); lat(d, m); Y.ratt(m, at); at++; gjort++; ui.progress(gjort / totalt);
      if (at === n) delKlar(); else visa();
      return;
    }
    if (m === d.toner[at].m) { lat(d, m); r.kr.satt(at, true); Y.ratt(m, at); at++; gjort++; hint = false; ui.progress(gjort / totalt); if (at === n) delKlar(); else visa(); return; }
    if (guide) return;
    Y.fel(m); fel++; hint = true; if (!slipat) { slipat = true; ui.slip(); }        // fel tryck avbryter inget: platsen pekas ut. Det första är gratis
    visa();
  }

  borja(0);
  // Testroboten: väntar medan ytan är låst och trycker sedan in raderna, instrument för instrument.
  task.auto = async () => {
    const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 1500 && !klar && !task.done; i++) {
      if (last) { await vanta(60); continue; }
      const d = delar[k]; Y.tryck(d.fri ? pick(d.pool) : d.toner[at].m); await vanta(40);
    }
  };
  task.felTryck = () => { const d = delar[k], m = d.pool.find((x) => x !== d.toner[at].m); Y.tryck(m); };     // för prov: ett fel tryck
  task.lage = () => ({ del: k, at, fel, klar, last, jam });
}

// Tyngden i striden: ett instrument och en kort slinga är en mellanlång uppgift, allt annat är långt.
export const tyngd = (step) => { const S = STEG[Math.max(0, Math.min(STEG.length - 1, step))]; return S.delar.length === 1 && S.n <= 4 ? 2 : 3; };
addSort('slinga', {
  label: 'Bandet spelar slingan', max: STEG.length - 1, meets: ['bd_slinga'], meetAt: (s) => MOTVID[s] || null, weight: tyngd,
  range: [[36, 47], [60, 69]],
  make: (step) => uppgift(step),
  meet(task, key) { Object.assign(task, uppgift(MOT[key] ?? 0, { n: key === 'bd_slinga' ? 3 : 4 }), { prompt: 'm_' + key }); },
  render: rita,
});

// ---------- Tråden ----------
const R = (step, fran, text, ny = '', mot) => ({ sort: 'slinga', step, fran, text, ny, mot });
export const BAND = addTrad({ id: 'band', namn: 'Bandet spelar slingan', om: 'Lär bandet en slinga, ett instrument i taget: piano, gitarr och noter åt flöjten. Sedan spelar hela bandet den med bas och trummor, och du kan spela med. Sist en egen stämma, basen och en egen slinga.', steg: [
  R(0, 5, 'En rad med tre kulor är slingan. Tryck på tangenten som blinkar. Sedan spelar pianot den med bas och trummor.', 'raden av kulor är receptet', 'bd_slinga'),
  R(0, 5, 'Fyra toner ur C, D, E. Tangenterna har bokstav och färg. Sedan spelar bandet slingan i fyra varv, och du kan spela med.'),
  R(1, 6, 'Fyra toner ur C till G. Tangenterna har bara färgprick.', 'fem toner att välja bland'),
  R(2, 6, 'Samma slinga på två instrument: först pianot, sedan gitarren. Tryck där det blinkar.', 'gitarren lär sig samma slinga', 'bd_gitarr'),
  R(2, 6, 'Lär pianot slingan. Pianot spelar den med trummor. Lär sedan gitarren samma slinga, och så spelar båda.'),
  R(3, 6, 'En lång slinga på pianot: två takter, sju toner, den sista är lång.', 'en slinga på två takter'),
  R(4, 7, 'Piano och gitarr, fyra toner ur C till G. Bara färgprickar.', 'utan bokstäver'),
  R(5, 7, 'Pianot kan slingan. Skriv den som noter åt flöjten: tryck på platsen som blinkar.', 'skriva slingan som noter', 'bd_noter'),
  R(5, 7, 'Lär pianot slingan och skriv den sedan som noter åt flöjten. Två platser att välja på för varje not.'),
  R(6, 7, 'Den långa slingan på piano och sedan gitarr.', 'lång slinga på två instrument'),
  R(7, 8, 'Hela bandet: piano, gitarr och noter åt flöjten, samma slinga på alla tre.', 'tre instrument'),
  R(8, 8, 'Den långa slingan på gitarren utan stöd, och sedan som noter.', 'utan stöd på gitarren'),
  R(9, 7, 'Pianot har slingan. Gitarren får en egen rad som låter bra ihop med den. Tryck där det blinkar.', 'två olika rader samtidigt', 'bd_stamma'),
  R(9, 8, 'Lär pianot slingan. Gitarren får en egen rad, en ters över.'),
  R(10, 7, 'Basen spelar långa mörka toner under slingan. Tryck där det blinkar.', 'basen', 'bd_bas'),
  R(10, 8, 'Lär pianot slingan. Spela sedan basens rad: två långa toner.'),
  R(11, 6, 'Nu finns ingen rad att följa. Tryck på vilka du vill av tangenterna som blinkar. Sedan lär sig gitarren din slinga.', 'hitta på en egen slinga', 'bd_fri'),
  R(11, 6, 'Hitta på en slinga med C, E och G. Lär sedan gitarren den, och hör bandet spela din slinga.'),
  R(12, 7, 'Hitta på en lång slinga med fem toner, C till G, och lär gitarren den.', 'en egen slinga på två takter'),
] });
