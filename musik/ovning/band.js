// Tråden Bandet: barnet klickar in en slinga på ett instrument i taget, och sedan spelar bandet den tillsammans.
// Raden av kulor överst är receptet. Kulan som pulserar är på tur. Ytan under är instrumentet: tangenter, gitarrhals
// eller notsystem. Bandet växer med ett instrument i taget: de som redan kan slingan spelar den först, barnet lägger
// till ett. Senare får barnet en egen rad (en stämma över, eller basen), och sist får det hitta på slingan själv.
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
  sv: { q_slinga: 'Spela slingan', q_slinga_noter: 'Skriv slingan som noter', q_slinga_egen: 'Spela din egen rad', q_slinga_fri: 'Hitta på en egen slinga',
    m_bd_slinga: 'Raden visar slingan', m_bd_gitarr: 'Gitarren kommer med', m_bd_noter: 'Skriv slingan som noter', m_bd_stamma: 'En egen rad', m_bd_bas: 'Basen', m_bd_fri: 'Nu bestämmer du' },
  en: { q_slinga: 'Play the riff', q_slinga_noter: 'Write the riff as notes', q_slinga_egen: 'Play your own line', q_slinga_fri: 'Make up your own riff',
    m_bd_slinga: 'The row shows the riff', m_bd_gitarr: 'The guitar joins in', m_bd_noter: 'Write the riff as notes', m_bd_stamma: 'A line of your own', m_bd_bas: 'The bass', m_bd_fri: 'Now you decide' },
});

// ---------- Det som går att räkna på ----------
export const CDE = [60, 62, 64], CG = [60, 62, 64, 65, 67];
// Rösterna i bandet: vilket ljud, vilken oktav (mot det som står i raden) och vilken bild.
export const ROST = {
  klav: { inst: 'keys', okt: 0, bild: 'piano' }, hals: { inst: 'guitar', okt: 0, bild: 'gitarr' },
  noter: { inst: 'flute', okt: 12, bild: 'flojt' }, bas: { inst: 'bass', okt: -12, bild: 'bas' },
};
// Trappan. yta = instrumentet barnet klickar på. band = de som redan kan slingan. stod = stödet på ytan (namn, farg,
// ingen). val = antal platser att välja på i notsystemet. stamma = barnet har en egen rad. fri = barnet hittar på.
export const STEG = [
  { yta: 'klav', pool: CDE, n: 2, stod: 'namn' },
  { yta: 'klav', pool: CDE, n: 3, stod: 'namn' },
  { yta: 'klav', pool: CDE, n: 3, stod: 'farg' },
  { yta: 'klav', pool: CG, n: 4, stod: 'farg' },
  { yta: 'hals', pool: CDE, n: 3, stod: 'namn', band: ['klav'] },
  { yta: 'hals', pool: CDE, n: 3, stod: 'farg', band: ['klav'] },
  { yta: 'klav', pool: CG, n: 4, stod: 'ingen', band: ['hals'] },
  { yta: 'noter', pool: CDE, n: 3, val: 2, band: ['klav', 'hals'] },
  { yta: 'noter', pool: CDE, n: 3, val: 3, band: ['klav', 'hals'] },
  { yta: 'hals', pool: CG, n: 4, stod: 'farg', band: ['klav'] },
  { yta: 'hals', pool: CG, n: 4, stod: 'ingen', band: ['klav', 'noter'] },
  { yta: 'noter', pool: CG, n: 4, val: 3, band: ['klav', 'hals'] },
  { yta: 'klav', pool: [64, 65, 67], n: 3, stod: 'farg', stamma: 'ters', band: ['hals'] },
  { yta: 'hals', pool: [64, 65, 67], n: 4, stod: 'farg', stamma: 'ters', band: ['klav'] },
  { yta: 'klav', rost: 'bas', pool: [48, 53, 55], n: 2, stod: 'namn', stamma: 'bas', band: ['klav', 'hals'] },
  { yta: 'klav', pool: [60, 64, 67], n: 4, stod: 'farg', fri: true, band: ['bas'] },
  { yta: 'klav', pool: [60, 62, 64, 67, 69], n: 4, stod: 'farg', fri: true, band: ['bas'] },
];
export const MOT = { bd_slinga: 0, bd_gitarr: 4, bd_noter: 7, bd_stamma: 12, bd_bas: 14, bd_fri: 15 };
const MOTVID = Object.fromEntries(Object.entries(MOT).filter(([, s]) => s > 0).map(([k, s]) => [s, k]));

// En slinga: n toner ur pool. Den rör sig högst två platser i taget, har minst två olika toner och aldrig tre lika i rad.
export function slinga(pool, n) {
  for (;;) {
    let i = Math.random() < 0.5 ? 0 : rnd(0, pool.length - 1); const ix = [i];
    while (ix.length < n) { i = Math.max(0, Math.min(pool.length - 1, i + pick([-2, -1, -1, 0, 1, 1, 2]))); ix.push(i); }
    if (new Set(ix).size < 2) continue;
    if (ix.some((x, k) => k >= 2 && x === ix[k - 1] && x === ix[k - 2])) continue;
    return ix.map((x) => pool[x]);
  }
}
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
// Uppgiftens data för ett steg. n kan kortas (möt-kortet).
export function uppgift(step, { n: kort } = {}) {
  const S = STEG[Math.max(0, Math.min(STEG.length - 1, step))], n = Math.min(S.n, kort || S.n), rost = S.rost || S.yta;
  const t = { yta: S.yta, rost, stod: S.stod || 'ingen', pool: S.pool, fri: !!S.fri, egen: !!(S.stamma || S.fri), notes: [], answer: null };
  const band = (toner) => (S.band || []).map((r) => ({ rost: r, toner }));
  if (S.stamma === 'ters') { const riff = slinga(CDE, n); t.band = band(riff.map(somTon)); t.toner = riff.map((m) => ({ m: TERS[m], len: 1 })); }
  else if (S.stamma === 'bas') { const riff = slinga(CG, 4), b = pick([[48, 55], [48, 53], [55, 48], [53, 48]]); t.band = band(riff.map(somTon)); t.toner = b.map((m) => ({ m, len: 2 })); }
  else if (S.fri) { t.band = [{ rost: 'bas', toner: [{ m: 48, len: n }] }]; t.toner = Array.from({ length: n }, () => ({ m: S.pool[0], len: 1 })); }
  else { const riff = slinga(S.pool, n).map(somTon); t.toner = riff; t.band = band(riff); }
  if (S.yta === 'noter') t.kand = t.toner.map(({ m }) => kandidater(platsAv(m), S.val || 2));
  t.prompt = S.fri ? 'q_slinga_fri' : S.stamma ? 'q_slinga_egen' : S.yta === 'noter' ? 'q_slinga_noter' : 'q_slinga';
  t.answer = t.toner.map((x) => x.m);
  return t;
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
  const pl = (task.pool.length > 3 ? CG : task.pool).map(band5);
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
  const q = ui.quiz, n = task.toner.length, guide = !!task.guide, R = ROST[task.rost];
  const scen = el('div', 'bd-scen bd-las'), topp = el('div', 'bd-topp'), ytan = el('div', 'bd-yta bd-' + task.yta);
  let at = 0, slips = 0, hint = false, klar = false, last = true;

  // Raderna: bandets (bara när den är en annan än barnets) och barnets. Framför varje rad står de som spelar den.
  const ikon = (rost, cls) => el('span', 'bd-ikon ' + cls, INSTRUMENT[ROST[rost].bild] || '');
  const radMed = (roster, cls, rad) => { const r = el('div', 'bd-rad ' + cls), b = el('span', 'bd-band'); roster.forEach(([rost, c]) => b.appendChild(ikon(rost, c))); r.append(b, rad.el); topp.appendChild(r); return r; };
  const min = kulrad({ toner: task.toner, visa: task.fri ? 'dold' : 'bokstav', mitt: task.rost === 'bas' ? 48 : 60 });
  let bandRad = null;
  if (task.egen) { bandRad = kulrad({ toner: task.band[0].toner, mitt: task.band[0].rost === 'bas' ? 48 : 60 }); radMed(task.band.map((b) => [b.rost, 'med']), 'bd-bandet', bandRad); bandRad.sattTill(bandRad.antal); radMed([[task.rost, 'ny']], 'bd-min', min); }
  else radMed([...task.band.map((b) => [b.rost, 'med']), [task.rost, 'ny']], 'bd-min', min);

  const Y = YTA[task.yta](task, tryck); ytan.appendChild(Y.el); scen.append(topp, ytan); ui.el.appendChild(scen);
  const las = (on) => { last = on; scen.classList.toggle('bd-las', on); };
  const lat = (m) => A.note(R.inst, m + R.okt, { dur: 0.5, vel: 0.9 });
  function visa() {
    min.nu(at < n ? at : -1); Y.rensa(); Y.kolumn(at);
    if (at >= n) return;
    if (task.fri) { if (guide) for (const m of task.pool) Y.peka(m); } else if (guide || hint) Y.peka(task.toner[at].m);
  }

  // Ljudet räknas fram innan det läggs i tid. Flöjten hålls ut, så den får en tyst spelning med samma längd.
  const delarAlla = [...task.band, { rost: task.rost, toner: task.toner }];
  const varm = (delar, slag) => { for (const d of delar) { const r = ROST[d.rost]; for (const t of d.toner) { if (t.m == null) continue; if (r.inst === 'flute') A.note(r.inst, t.m + r.okt, { when: A.now(), dur: t.len * slag * 0.92, gain: 0.0001 }); else A.warm(r.inst, [t.m + r.okt]); } } };
  varm(delarAlla, SLAG); A.warm(R.inst, task.pool.map((m) => m + R.okt)); for (const d of ['kick', 'hat']) A.drum(d, { when: A.now(), vel: 0.001 });

  // Spelar några av rösterna. rad = raden som blinkar i takt. Svarar med hur många sekunder det tar.
  function spela(delar, { slag = SLAG, vantan = 0.15, varv = 1, trummor = false, rad = null, yta = false } = {}) {
    const t0 = A.now(), hel = langd(delar[0].toner, slag), g = delar.length > 2 ? 0.6 : delar.length > 1 ? 0.75 : 0.95;
    for (let v = 0; v < varv; v++) {
      const start = vantan + v * hel;
      for (const d of delar) { const r = ROST[d.rost]; for (const { i, vid, sek } of tider(d.toner, slag)) { const m = d.toner[i].m; if (m != null) A.note(r.inst, m + r.okt, { when: t0 + start + vid, dur: sek * 0.92, vel: 0.85, gain: g }); } }
      if (trummor) for (let b = 0; b * slag < hel - 0.01; b++) { A.drum('hat', { when: t0 + start + b * slag, vel: 0.35 }); if (b % 2 === 0) A.drum('kick', { when: t0 + start + b * slag, vel: 0.7 }); }
      if (rad) rad.spela({ slag, vantan: start, later: (fn, s) => visaVid(q, fn, s) });
      if (yta) min.spela({ slag, vantan: start, later: (fn, s) => visaVid(q, fn, s), vid: (i, t, sek) => Y.blink(t.m, Math.min(0.4, sek * 0.7), i) });
    }
    if (trummor) ui.pulse(Math.round(60 / slag), t0 + vantan);
    return vantan + varv * hel;
  }
  // Först hörs slingan: av bandet om det finns ett, annars av barnets eget instrument. Ytan är låst så länge.
  const hors = task.band.length ? task.band : [{ rost: task.rost, toner: task.toner }];
  function lyssna(slow, forst) {
    const slag = SLAG * (slow ? 1.6 : 1); if (slow) varm(hors, slag);
    las(true); const sek = spela(hors, { slag, vantan: forst ? ui.lead + 0.15 : 0.15, rad: bandRad || min });
    ui.sounding(sek); q.later(() => { las(false); visa(); }, sek);
  }
  ui.listen((slow) => { if (klar || task.done) return; q.stop(); ui.sounding(0); min.stopp(); if (bandRad) bandRad.stopp(); lyssna(slow, false); });

  function slut(ok) {
    klar = true; min.nu(-1); Y.rensa(); Y.kolumn(n); scen.classList.add('bd-klar');
    if (!ok) {                                         // facit: resten av raden visas på ytan och spelas långsamt
      const part = at / n; for (let i = at; i < n; i++) min.satt(i, true, { bock: false });
      Y.visaAlla(task.toner.slice(at).map((t) => t.m), at);
      ui.finish({ right: false, part }, spela([{ rost: task.rost, toner: task.toner }], { slag: 0.6, vantan: 0.6, yta: true }));
      return;
    }
    scen.classList.add('bd-spelar');                    // hela bandet spelar slingan två varv, med trummor
    const sek = spela(delarAlla, { vantan: 0.45, varv: n <= 4 ? 2 : 1, trummor: true, rad: bandRad, yta: true });
    ui.finish(task.meet ? { meet: true } : { right: true }, sek);
  }
  function tryck(m) {
    if (klar || task.done || last) return;
    if (task.fri) {                                    // fritt: varje ton ur pool duger, och raden fylls med det barnet väljer
      if (!task.pool.includes(m)) return;
      task.toner[at] = { m, len: 1 }; min.byt(at, m); min.satt(at, true, { bock: false }); lat(m); Y.ratt(m, at); at++; ui.progress(at / n);
      if (at === n) { varm([{ rost: task.rost, toner: task.toner }], SLAG); slut(true); } else visa();
      return;
    }
    if (m === task.toner[at].m) { lat(m); min.satt(at, true); Y.ratt(m, at); at++; hint = false; ui.progress(at / n); if (at === n) slut(true); else visa(); return; }
    if (guide) return;
    Y.fel(m);
    if (++slips === 1) { ui.slip(); hint = true; visa(); return; }      // första felet är gratis, och platsen pekas ut
    slut(false);
  }

  lyssna(false, true);
  // Testroboten: väntar tills ytan är upplåst och trycker sedan in raden.
  task.auto = async () => {
    const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 300 && last && !task.done; i++) await vanta(60);
    while (at < n && !klar && !task.done) { Y.tryck(task.fri ? pick(task.pool) : task.toner[at].m); await vanta(40); }
  };
  task.fel = () => { const fel = task.pool.find((m) => m !== task.toner[at].m); Y.tryck(fel); };     // för prov: ett fel tryck
}

addSort('slinga', {
  label: 'Bandet spelar slingan', max: STEG.length - 1, meets: ['bd_slinga'], meetAt: (s) => MOTVID[s] || null, weight: 2,
  range: [[36, 47], [60, 69]],
  make: (step) => uppgift(step),
  meet(task, key) { Object.assign(task, uppgift(MOT[key] ?? 0, { n: 3 }), { prompt: 'm_' + key }); },
  render: rita,
});

// ---------- Tråden ----------
const R = (step, fran, text, ny = '', mot) => ({ sort: 'slinga', step, fran, text, ny, mot });
export const BAND = addTrad({ id: 'band', namn: 'Bandet spelar slingan', om: 'Klicka in en kort slinga på ett instrument i taget och hör bandet spela den tillsammans. Sist en egen stämma, basen och en egen slinga.', steg: [
  R(0, 5, 'En rad med två kulor är slingan. Kulan som blinkar är på tur, och tangenten blinkar också.', 'raden av kulor är receptet', 'bd_slinga'),
  R(0, 5, 'Två toner ur C, D, E. Tangenterna har bokstav och färg. Efteråt spelar pianot slingan med trummor.'),
  R(1, 5, 'Tre toner ur C, D, E.', 'tre toner'),
  R(2, 6, 'Tre toner. Tangenterna har bara färgprick.', 'utan bokstav på tangenterna'),
  R(3, 6, 'Fyra toner ur C till G.', 'fyra toner, fem att välja bland'),
  R(4, 6, 'Pianot kan redan slingan. Gitarren kommer med: tryck där det blinkar på halsen.', 'ett instrument till i bandet', 'bd_gitarr'),
  R(4, 6, 'Pianot spelar slingan. Tryck in den på gitarren, där tonerna har kulor. Sedan spelar båda.'),
  R(5, 7, 'Samma sak, men gitarrens toner har bara färgprick.', 'utan bokstav på gitarren'),
  R(6, 7, 'Gitarren spelar slingan. Tryck in fyra toner på pianot utan stöd på tangenterna.', 'utan stöd på tangenterna'),
  R(7, 7, 'Piano och gitarr kan slingan. Skriv den som noter: tryck på platsen som blinkar. Flöjten spelar det som skrivs.', 'skriva slingan som noter', 'bd_noter'),
  R(7, 7, 'Skriv slingan som noter. Två platser att välja på för varje not, långt isär.'),
  R(8, 8, 'Tre platser att välja på, alla på linje eller alla i mellanrum.', 'platser som liknar varandra'),
  R(9, 7, 'Fyra toner på gitarren ur C till G, med färgprickar.', 'fem toner på gitarren'),
  R(10, 8, 'Fyra toner på gitarren utan stöd. Piano och flöjt spelar med.', 'utan stöd på gitarren'),
  R(11, 8, 'Fyra noter ur C till G.', 'fyra noter'),
  R(12, 7, 'Bandet har en rad och du har en annan. Tryck där det blinkar, och hör hur raderna låter ihop.', 'två olika rader samtidigt', 'bd_stamma'),
  R(12, 7, 'Gitarren spelar sin rad. Spela din egen rad på pianot, den ligger en ters över.'),
  R(13, 8, 'Pianot spelar sin rad. Spela din egen rad på gitarren, fyra toner.'),
  R(14, 7, 'Basen spelar långa mörka toner under de andra. Tryck där det blinkar.', 'basen', 'bd_bas'),
  R(14, 8, 'Basens rad: två långa toner under bandets slinga.'),
  R(15, 6, 'Nu finns ingen rad att följa. Tryck på vilka du vill av tangenterna som blinkar.', 'hitta på en egen slinga', 'bd_fri'),
  R(15, 6, 'Hitta på en slinga med C, E och G. Basen spelar under, och sedan spelar bandet din slinga.'),
  R(16, 7, 'Hitta på en slinga med fem toner: C, D, E, G och A.', 'fem toner att välja bland'),
] });
