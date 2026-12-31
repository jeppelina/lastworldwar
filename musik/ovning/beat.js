// Beats: trummorna och trummaskinen. Från att känna igen en bastrumma till att bygga ett eget komp i tre lager.
// Tio sorter som ligger om lott i trappan:
//   trumma     vilken trumma lät? bom (bastrumma), tjack (virvel), tss (hi-hat). Sedan två och tre slag i rad
//   maskin     trummaskinen: ett rutnät där markören går runt. Lägg slag i rutorna som lyser
//   beatkopia  ett komp hörs, bygg samma: först med blink, sedan bara med örat. Från en rad till tre lager
//   beatlucka  kompet syns och hörs, men ett slag fattas i rutnätet. Var?
//   beatflytt  ett slag ligger fel. Ta det och lägg det rätt
//   beatbild   ett komp hörs. Vilken bild av rutnätet är det?
//   beatlager  bygg i lager: bastrumman går redan, lägg virveln ovanpå, sedan hi-hatten
//   spelabeat  två plattor, bom och tjack, och en markör: spela kompet själv i takt
//   beattyst   hela kompet spelar, sedan tystnar en trumma. Vilken?
//   egetbeat   bygg ett eget komp och tryck på bocken när det låter bra
// Raderna i rutnätet ligger som på ett trumset i noter: ljusast överst (hi-hat), mörkast underst (bastrumma). Färgerna är
// samma som i musiklabbets rutnät: bastrumma röd, virvel gul, hi-hat blå. Det som går att räkna på (komp, uppgifter,
// jämförelser, bedömning av takt, slingan) ligger i rena funktioner överst och provas i beat.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad, T } from './bas.js';
import { tap, el, addStyle, rnd, pick, shuffle } from './ton.js';
import { klocka, trumVid, pulsVid, synk } from './klocka.js';
addStyle(new URL('./beat.css', import.meta.url));

// ---------- Komp: det som går att räkna på ----------
export const TRUMMOR = ['hat', 'snare', 'kick'];            // raderna uppifrån och ner
export const ORD = { kick: 'bom', snare: 'tjack', hat: 'tss' };
const rad = (s) => (Array.isArray(s) ? s.map((v) => (v ? 1 : 0)) : [...s].map((ch) => (ch === 'x' ? 1 : 0)));
// Ett komp är en rad per trumma, 1 = slag: komp({ kick: 'x.x.', snare: '.x.x' }). Fyra rutor är fjärdedelar, åtta är åttondelar.
// rows och n fyller ut med tomma rader och rutor (så att "bara första slaget" kan skrivas { kick: 'x' }).
export function komp(rader, rows = TRUMMOR.filter((d) => rader[d] != null), n = 0) {
  const k = {}; for (const d of rows) n = Math.max(n, (rader[d] || '').length);
  for (const d of rows) { const r = rad(rader[d] || ''); while (r.length < n) r.push(0); k[d] = r; }
  return k;
}
export const raderI = (k) => TRUMMOR.filter((d) => k[d]);
export const langd = (k) => k[raderI(k)[0]].length;
export const kopia = (k) => Object.fromEntries(raderI(k).map((d) => [d, [...k[d]]]));
export const antal = (k) => raderI(k).reduce((s, d) => s + k[d].filter(Boolean).length, 0);
// Slagen i den ordning de hörs: ruta för ruta, och i samma ruta den ljusaste trumman först.
export function slagI(k) { const ut = [], n = langd(k); for (let c = 0; c < n; c++) for (const d of raderI(k)) if (k[d][c]) ut.push({ d, c }); return ut; }
// Samma rader, samma längd och slag i samma rutor.
export function lika(a, b) { const ra = raderI(a), rb = raderI(b); return ra.length === rb.length && ra.every((d, i) => d === rb[i] && a[d].length === b[d].length && a[d].every((v, c) => !v === !b[d][c])); }
// Rutorna där nu skiljer sig från målet: { d, c, vill }, där vill är sant om det ska ligga ett slag där.
export function skillnad(nu, mal) { const ut = [], n = langd(mal); for (let c = 0; c < n; c++) for (const d of raderI(mal)) if (!nu[d][c] !== !mal[d][c]) ut.push({ d, c, vill: !!mal[d][c] }); return ut; }
// Nästa drag mot målet. lyft = först ska ett slag som ligger fel tas bort (flytta). null när rutnätet stämmer.
export function drag(nu, mal, lyft = false) { const s = skillnad(nu, mal); return (lyft && s.find((x) => !x.vill)) || s.find((x) => x.vill) || null; }
export function giltigt(k) {
  const rows = raderI(k); if (!rows.length || Object.keys(k).some((d) => !TRUMMOR.includes(d))) return false;
  const n = k[rows[0]].length; return (n === 4 || n === 8) && rows.every((d) => k[d].length === n && k[d].every((v) => v === 0 || v === 1)) && antal(k) > 0;
}
// Bas och virvel på samma ruta: svårt att höra isär. Bara "fyra i golvet" har det, och då är bastrumman alltid given.
export const krock = (k) => !!(k.kick && k.snare && k.kick.some((v, c) => v && k.snare[c]));
// Minsta avståndet (i rutor) mellan två slag som följer på varandra, när kompet går runt.
export function tatast(k) { const cs = [...new Set(slagI(k).map((x) => x.c))], n = langd(k); return cs.length < 2 ? n : Math.min(...cs.map((c, i) => (cs[(i + 1) % cs.length] - c + n) % n || n)); }
// Ett eget komp duger när varje rad har minst ett slag och det finns minst så här många slag.
export const egetOk = (nu, minst) => raderI(nu).every((d) => nu[d].some(Boolean)) && antal(nu) >= minst;

// Kompen. Alla är vanliga trumkomp, inga lånade ur någon låt. En rad: rytmer som börjar på ettan.
const RAD4 = ['x.x.', 'xx..', 'x.xx', 'xxx.', 'xx.x', 'x..x'], ANNAN4 = ['.x.x', 'x.x.', '.xx.', 'xx.x', '..xx', 'x.xx'];
const RAD8 = ['x...x...', 'x..xx...', 'x...xx..', 'xx..x...', 'xx..xx..', 'x..x.x..', 'x...x.x.', 'x.x.x...'];
const par = (xs) => xs.map(([kick, snare]) => ({ kick, snare }));
export const KOMP = {
  tva4: par([['x.x.', '.x.x'], ['xx..', '..x.'], ['xx.x', '..x.'], ['x...', '..x.'], ['x.xx', '.x..']]),       // bom tjack bom tjack, bom bom tjack, halvtempo
  golv4: par([['xxxx', '.x.x']]),                                                                             // fyra i golvet
  rock8: par([['x...x...', '..x...x.'], ['x..xx...', '..x...x.'], ['x...xx..', '..x...x.'], ['xx..xx..', '..x...x.'], ['xx..x...', '..x...x.']]),
  halv8: par([['x.......', '....x...'], ['x..x....', '....x...'], ['xx......', '....x...'], ['x.....x.', '....x...']]),     // halvtempo: virveln på trean
  synk8: par([['x..x.x..', '..x...x.'], ['x....x..', '..x...x.'], ['x..x...x', '..x...x.'], ['xx...x..', '..x...x.'], ['x..x.x.x', '..x...x.']]),   // bastrumman mellan slagen
  golv8: par([['x.x.x.x.', '..x...x.']]),
};
const HATT8 = ['xxxxxxxx', 'x.x.x.x.', '.x.x.x.x'];
export const POOLER = { RAD4, ANNAN4, RAD8, HATT8 };

// ---------- Uppgifterna ----------
// En uppgift på rutnätet: målet, det som ligger där från början och hur mycket hjälp som ges.
// takt = sekunder per varv. lyssna = antal varv målet hörs först. skuggor = rutorna som ska fyllas lyser. blink = rutorna
// blinkar när målet spelas. nad = första felet är gratis. fokus = raden som byggs.
function bord(mal, o = {}) {
  const m = komp(mal), rows = raderI(m), n = langd(m), start = komp(o.start || {}, rows, n);
  return { n, rows, mal: m, takt: 2.4, lyssna: 0, skuggor: false, blink: false, nad: true, ...o, start };
}
// Tar bort ett slag ur målet (luckan).
function medLucka(mal, o) { const m = komp(mal), x = pick(slagI(m)), start = kopia(m); start[x.d][x.c] = 0; const tomma = langd(m) * raderI(m).length - antal(start); return bord(m, { lyssna: 2, nad: tomma >= 5, ...o, start }); }
// Flyttar ett slag till en ruta där inget annat ligger (aldrig bastrumman på ettan: starten ska stå kvar). nara = högst två rutor bort.
export function felSlag(mal, nara = false) {
  const rows = raderI(mal), n = langd(mal), val = [];
  for (const { d, c } of slagI(mal)) if (!(d === 'kick' && c === 0)) for (let till = 0; till < n; till++) {
    if (rows.some((x) => mal[x][till]) || (nara && Math.abs(till - c) > 2)) continue; val.push({ d, c, till });
  }
  const v = pick(val), start = kopia(mal); start[v.d][v.c] = 0; start[v.d][v.till] = 1; return start;
}
const hatt = (k, hat) => ({ ...k, hat });
export const GOR = {
  // trumma: 0 bom eller tjack, 1 tre trummor, 2 två slag i rad (plattorna lyser), 3 tre slag (bara den första lyser).
  trumma(s) {
    const pads = s === 0 ? ['kick', 'snare'] : ['kick', 'snare', 'hat'], len = [1, 1, 2, 3][Math.min(3, s)], seq = [];
    while (seq.length < len) { const d = pick(pads); if (len > 1 && seq.length && seq.every((x) => x === d) && (len === 2 || seq.length === len - 1)) continue; seq.push(d); }
    return { pads, seq, ljus: s === 2 ? 'alla' : s >= 3 ? 'forsta' : '', prompt: len > 1 ? 'q_trumma_rad' : 'q_trumma' };
  },
  // maskin: 0 bastrumman på fyra rutor, 1 en annan trumma på sin rad, 2 åtta rutor.
  maskin: (s) => bord(s <= 0 ? { kick: pick([...RAD4, 'xxxx']) } : s === 1 ? { [pick(['snare', 'hat'])]: pick([...ANNAN4, 'xxxx']) } : { kick: pick(RAD8) }, { skuggor: true }),
  // beatkopia: 0 en rad med blink, 1 utan blink, 2 åtta rutor med blink, 3 utan, 4 bas och virvel, 5 tre lager (hi-hatten ligger redan).
  beatkopia(s) {
    if (s <= 1) return bord(s === 1 && Math.random() < 0.4 ? { snare: pick(ANNAN4) } : { kick: pick(RAD4) }, { lyssna: 2, blink: s <= 0 });
    if (s <= 3) return bord({ kick: pick(RAD8.slice(1)) }, { start: { kick: 'x' }, lyssna: 2, blink: s === 2 });       // minst två slag att lägga
    if (s === 4) return bord(pick([...KOMP.rock8, ...KOMP.halv8.slice(1)]), { start: { kick: 'x' }, lyssna: 2 });
    const hat = pick(['xxxxxxxx', 'x.x.x.x.']); return bord(hatt(pick([...KOMP.rock8, ...KOMP.synk8]), hat), { start: { kick: 'x', hat }, lyssna: 2, takt: 2.6 });
  },
  // beatlucka: 0 en rad, 1 bas och virvel på fyra rutor, 2 på åtta rutor, 3 tre lager.
  beatlucka: (s) => medLucka(s <= 0 ? { kick: pick(RAD4) } : s === 1 ? pick(KOMP.tva4) : s === 2 ? pick([...KOMP.rock8, ...KOMP.halv8]) : hatt(pick([...KOMP.rock8, ...KOMP.synk8]), pick(['x.x.x.x.', '.x.x.x.x'])), s >= 3 ? { takt: 2.6 } : {}),
  // beatflytt: 0 en rad, 1 bas och virvel på åtta rutor (slaget ligger högst två rutor fel), 2 med bastrumman mellan slagen.
  beatflytt(s) { const m = komp(s <= 0 ? { kick: pick(RAD4) } : pick(s === 1 ? [...KOMP.rock8, ...KOMP.halv8] : KOMP.synk8)); return bord(m, { start: felSlag(m, s > 0), lyssna: 2, flytt: true }); },
  // beatbild: 0 två bilder, 1 tre bilder, 2 bas och virvel, 3 åtta rutor.
  beatbild(s) {
    const pool = s <= 1 ? [...RAD4, 'xxxx'].map((kick) => ({ kick })) : s === 2 ? KOMP.tva4 : [...KOMP.rock8, ...KOMP.synk8];
    const bilder = shuffle(pool).slice(0, s <= 0 ? 2 : 3).map((k) => komp(k)), svar = rnd(0, bilder.length - 1);
    return { n: langd(bilder[0]), rows: raderI(bilder[0]), bilder, svar, mal: bilder[svar], takt: 2.4, lyssna: 2 };
  },
  // beatlager: 0 virveln på två och fyra (rutorna lyser), 1 virveln med örat, 2 hi-hatten (lyser), 3 hi-hatten med örat, 4 bastrumman under.
  beatlager(s) {
    if (s <= 1) { const k = pick(s <= 0 ? [KOMP.tva4[0], KOMP.golv4[0]] : [...KOMP.tva4, ...KOMP.golv4]); return bord(k, { start: { kick: k.kick }, skuggor: s <= 0, lyssna: s <= 0 ? 0 : 2, fokus: 'snare' }); }
    if (s === 2) { const k = pick(KOMP.tva4); return bord(hatt(k, 'xxxx'), { start: k, skuggor: true, fokus: 'hat', prompt: 'q_beatlager_hatt' }); }
    if (s === 3) { const k = pick([...KOMP.rock8, ...KOMP.golv8]); return bord(hatt(k, pick(['x.x.x.x.', '.x.x.x.x'])), { start: k, lyssna: 2, fokus: 'hat', prompt: 'q_beatlager_hatt', takt: 2.6 }); }
    const k = pick(KOMP.synk8), hat = pick(['xxxxxxxx', 'x.x.x.x.']); return bord(hatt(k, hat), { start: { kick: 'x', snare: k.snare, hat }, lyssna: 2, fokus: 'kick', prompt: 'q_beatlager_bas', takt: 2.6 });
  },
  // spelabeat: 0 bom tjack med ljus på plattorna, 1 utan ljus, 2 andra komp, 3 åtta rutor. marg = hur nära slaget trycket måste ligga.
  spelabeat(s) {
    const k = s <= 1 ? KOMP.tva4[0] : s === 2 ? pick(KOMP.tva4.slice(1)) : pick([KOMP.rock8[2], KOMP.rock8[3], KOMP.rock8[4]]), m = komp(k);
    return { n: langd(m), rows: raderI(m), mal: m, takt: s <= 0 ? 2.9 : s === 3 ? 3 : 2.7, ljus: s <= 0, marg: [0.18, 0.18, 0.16, 0.13][Math.min(3, s)] };
  },
  // beattyst: 0 rockkomp i lugn takt, 1 fler komp och fortare.
  beattyst(s) {
    const k = s <= 0 ? hatt(pick(KOMP.rock8.slice(0, 3)), 'xxxxxxxx') : hatt(pick([...KOMP.rock8, ...KOMP.synk8, ...KOMP.golv8]), pick(['xxxxxxxx', '.x.x.x.x'])), m = komp(k);
    return { n: 8, rows: raderI(m), mal: m, svar: pick(TRUMMOR), takt: s <= 0 ? 2.6 : 2.3, tyst: 2 };
  },
  // egetbeat: 0 bastrumman på fyra rutor, 1 tre lager på åtta rutor (hi-hatten och ettan ligger redan, men går att ändra).
  // mal är bara robotens förslag: barnet får bygga vad det vill.
  egetbeat: (s) => (s <= 0 ? bord({ kick: 'x.xx' }, { fritt: true, minst: 2 }) : bord(hatt(KOMP.rock8[2], 'x.x.x.x.'), { start: { kick: 'x', hat: 'x.x.x.x.' }, fritt: true, minst: 8, takt: 2.6 })),
};
// Möt-korten. Samma data som en uppgift, men barnet trycker bara där det pekas.
export const MOT = {
  bt_bom: () => ({ pads: ['kick'], seq: ['kick', 'kick', 'kick'], ljus: 'alla' }),
  bt_tjack: () => ({ pads: ['snare'], seq: ['snare', 'snare', 'snare'], ljus: 'alla' }),
  bt_tss: () => ({ pads: ['hat'], seq: ['hat', 'hat', 'hat'], ljus: 'alla' }),
  bt_maskin: () => bord({ kick: 'x.x.' }, { skuggor: true }),
  bt_atta: () => bord({ kick: 'x..xx...' }, { skuggor: true }),
  bt_kopia: () => bord({ kick: 'x.x.' }, { lyssna: 2, blink: true }),
  bt_lucka: () => bord({ kick: 'xxxx' }, { start: { kick: 'xx.x' }, lyssna: 1 }),
  bt_flytt: () => bord({ kick: 'x.x.' }, { start: { kick: 'x..x' }, lyssna: 2, flytt: true }),
  bt_bild: () => { const bilder = [komp({ kick: 'x.x.' }), komp({ kick: 'xxxx' })]; return { n: 4, rows: ['kick'], bilder, svar: 0, mal: bilder[0], takt: 2.4, lyssna: 2 }; },
  bt_lager: () => bord(KOMP.tva4[0], { start: { kick: 'x.x.' }, skuggor: true, fokus: 'snare' }),
  bt_hatt: () => bord(hatt(KOMP.tva4[0], 'xxxx'), { start: KOMP.tva4[0], skuggor: true, fokus: 'hat' }),
  bt_spela: () => { const m = komp(KOMP.tva4[0]); return { n: 4, rows: raderI(m), mal: m, takt: 2.9, ljus: true, marg: 0.18 }; },
  bt_tyst: () => { const m = komp(hatt(KOMP.rock8[0], 'xxxxxxxx')); return { n: 8, rows: raderI(m), mal: m, svar: 'snare', takt: 2.6, tyst: 2 }; },
};

// ---------- Takt: bedömning och slinga ----------
// Bedömer tryck mot slag. mal och tryck: [{ d, t }] (trumma och tid i sekunder). Varje slag paras med närmaste lediga tryck
// på samma platta, högst fang sekunder bort. Sedan dras barnets vanliga förskjutning bort (medianen av avvikelserna), så att
// plattans fördröjning inte blir barnets fel. Ett slag är träffat när resten ligger inom marg. Rätt är tre fjärdedelar
// av slagen och högst ett tryck för mycket (docs/musik/balans-strid.md).
export function bedom(mal, tryck, { marg = 0.18, fang = 0.3, vid = 0 } = {}) {
  // Med vid mäts först en grov förskjutning: medianen av avståndet från varje slag till närmaste tryck på samma platta, högst
  // vid sekunder bort. Slagen paras sedan runt den. Då räcker fång också när ljudet släpar mer än fång (en högtalare utan sladd).
  const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length >= 3 ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0; };
  const grov = !vid ? 0 : med(mal.map((m) => { let b = null; for (const x of tryck) if (x.d === m.d && Math.abs(x.t - m.t) <= vid && (b === null || Math.abs(x.t - m.t) < Math.abs(b))) b = x.t - m.t; return b; }).filter((x) => x !== null));
  const ledig = tryck.map(() => true), avv = mal.map((m) => {
    let b = -1, bd = fang + 1e-9; tryck.forEach((x, i) => { const d = Math.abs(x.t - grov - m.t); if (ledig[i] && x.d === m.d && d < bd) { b = i; bd = d; } });
    if (b < 0) return null; ledig[b] = false; return tryck[b].t - m.t;
  });
  const skift = med(avv.filter((x) => x !== null));
  const hit = avv.map((x) => x !== null && Math.abs(x - skift) <= marg + 1e-9), traff = hit.filter(Boolean).length, n = mal.length, extra = ledig.filter(Boolean).length;
  return { traff, n, extra, skift, hit, andel: n ? traff / n : 0, ok: n > 0 && traff >= Math.ceil(0.75 * n - 1e-9) && extra <= 1 };
}
// En slinga i takt. Samma sätt som Loop i ../audio.js (ljuden läggs ut en bit i förväg på klockan), men den drivs av
// uppgiftens egna timers (later = ui.quiz.later). Då dör den av sig själv när uppgiften byts eller quiz.stop() anropas, och
// inget komp kan leva kvar in i nästa uppgift. alive() = ytan finns kvar. onStep(ruta, tid, nr) lägger ut ljuden och får
// svara med något som onDraw(ruta, nr, det) får när rutan hörs. bild = timern för det som syns (synk i klocka.js). dur (sekunder per ruta) går att ändra medan slingan går.
export class Slinga {
  constructor(o) { Object.assign(this, o); this.on = false; this.gen = 0; }
  start(delay = 0.1) { this.on = true; const g = ++this.gen; this.c = 0; this.nr = 0; this.sist = this.now(); this.next = this.sist + delay; this.tick(g); return this; }
  tick(g) {
    if (!this.on || g !== this.gen) return;
    if (this.alive && !this.alive()) { this.on = false; return; }
    // Hur långt fram ljuden läggs ut följer hur ofta vi får komma till (en sida i bakgrunden får bara en timer i sekunden).
    const t = this.now(), fram = Math.min(2, Math.max(0.14, (t - this.sist) * 1.6)); this.sist = t;
    if (this.next < t - 0.3 || this.next > t + fram + this.dur + 1) this.next = t + 0.05;       // klockan har hoppat: börja om härifrån
    while (this.on && g === this.gen && this.next < t + fram) {
      const c = this.c, nr = this.nr, tid = this.next;
      this.next += this.dur; this.c = (c + 1) % this.n; this.nr = nr + 1;
      const x = this.onStep ? this.onStep(c, tid, nr) : null;
      if (this.onDraw && this.on && g === this.gen) (this.bild || this.later)(() => { if (this.on && g === this.gen) this.onDraw(c, nr, x); }, Math.max(0, tid - this.now()));
    }
    this.later(() => this.tick(g), 0.025);
  }
  stop() { this.on = false; this.gen++; }
}

// ---------- Ljud ----------
// Klockan är plattans egen (klocka.js), aldrig ljudets: slingan går och uppgiften går att lösa också när ljudet står still.
// Ett slag läggs på ljudklockan först när det ska låta, så att det hörs vid sin tid på plattans klocka.
const hord = klocka;                                             // dit räknas ett tryck
const slag = (d, when = 0, vel = 1) => trumVid(d, when ? { when, vel } : { vel });
// Hi-hatten är gjord för att ligga under ett helt komp och är drygt 10 dB svagare än de andra. När den hörs ensam spelas den lite starkare.
const ENSAM = { kick: 1, snare: 1, hat: 1.8 };
const slagNu = (d) => slag(d, 0, d === 'hat' ? 1.3 : 1);
const styrka = (d, c, n) => (d === 'kick' ? 1 : d === 'snare' ? 0.9 : c % (n / 4) === 0 ? 0.6 : 0.42);       // hi-hatten svagare mellan slagen
const forbered = () => A.prepare(TRUMMOR.map((d) => ['d', d]));       // trummorna räknas fram medan rösten läser frågan

// ---------- Bilder ----------
const INK = '#1d1b2e', bild = (body) => `<svg class="bt-bild-svg" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const BILD = {
  // Bastrumman framifrån: stor och rund, på två ben.
  kick: bild(`<path d="M24 80 L13 95 M76 80 L87 95" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="41" fill="#e5484d" stroke="${INK}" stroke-width="4"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="47" y="10.5" width="6" height="9" rx="2" fill="#fff6e6" stroke="${INK}" stroke-width="1.5" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="30" fill="#fff6e6" stroke="${INK}" stroke-width="3.5"/><circle cx="50" cy="50" r="21" fill="none" stroke="#e9dcc0" stroke-width="3"/><circle cx="61" cy="61" r="7" fill="${INK}"/><circle cx="38" cy="38" r="5" fill="#fff" opacity=".9"/>`),
  // Virveln snett uppifrån: en låg trumma på stativ, med två stockar.
  snare: bild(`<path d="M50 74 V88 M50 88 L30 97 M50 88 L70 97" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M12 46 V66 A38 12 0 0 0 88 66 V46 Z" fill="#f2c933" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M27 57 V75 M50 60 V78 M73 57 V75" stroke="#a8860f" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="46" rx="38" ry="12" fill="#fff6e6" stroke="${INK}" stroke-width="4"/><path d="M22 10 L48 44" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M22 10 L48 44" stroke="#e0a35c" stroke-width="4" stroke-linecap="round"/><path d="M80 8 L58 43" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M80 8 L58 43" stroke="#e0a35c" stroke-width="4" stroke-linecap="round"/>`),
  // Hi-hatten: två cymbaler mot varandra på ett stativ.
  hat: bild(`<path d="M50 10 V90 M50 90 L32 98 M50 90 L68 98" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" fill="none"/><ellipse cx="50" cy="45" rx="41" ry="9" fill="#1f8fb0" stroke="${INK}" stroke-width="4"/><ellipse cx="50" cy="34" rx="41" ry="9" fill="#3cc8e8" stroke="${INK}" stroke-width="4"/><ellipse cx="38" cy="31" rx="13" ry="2.4" fill="#fff" opacity=".7"/><circle cx="50" cy="27" r="5" fill="#fff6e6" stroke="${INK}" stroke-width="3"/>`),
};

// ---------- Texter ----------
addText({
  sv: { bt_bom: 'bom', bt_tjack: 'tjack', bt_tss: 'tss',
    q_trumma: 'Vilken trumma lät?', q_trumma_rad: 'Tryck i samma ordning', q_maskin: 'Fyll rutorna som lyser', q_beatkopia: 'Lyssna. Bygg samma komp',
    q_beatlucka: 'Ett slag fattas. Var?', q_beatflytt: 'Ett slag ligger fel. Flytta det', q_beatbild: 'Vilken bild är kompet?', q_beatlager: 'Lägg virveln ovanpå: tjack',
    q_beatlager_hatt: 'Lägg hi-hatten överst: tss', q_beatlager_bas: 'Lägg bastrumman under: bom', q_spelabeat: 'Spela med på plattorna', q_beattyst: 'Vilken trumma tystnade?', q_egetbeat: 'Bygg ett eget komp',
    m_bt_bom: 'Bastrumman säger bom', m_bt_tjack: 'Virveln säger tjack', m_bt_tss: 'Hi-hatten säger tss', m_bt_maskin: 'Trummaskinen: tryck på rutan som blinkar',
    m_bt_atta: 'Åtta rutor: nu finns det slag mitt emellan', m_bt_kopia: 'Lyssna. Lägg slagen där det blinkade', m_bt_lucka: 'Ett slag fattas. Fyll luckan',
    m_bt_flytt: 'Ta slaget som ligger fel. Lägg det rätt', m_bt_bild: 'Bilden visar kompet. Tryck på den', m_bt_lager: 'Bom går redan. Lägg tjack ovanpå',
    m_bt_hatt: 'Lägg tss överst. Nu är det tre lager', m_bt_spela: 'Två plattor: bom, tjack, bom, tjack', m_bt_tyst: 'En trumma tystnar. Tryck på den' },
  en: { bt_bom: 'boom', bt_tjack: 'tack', bt_tss: 'tss',
    q_trumma: 'Which drum was that?', q_trumma_rad: 'Which drums? Same order', q_maskin: 'Put a hit in every glowing square', q_beatkopia: 'Listen. Build the same beat',
    q_beatlucka: 'One hit is missing. Where?', q_beatflytt: 'One hit is in the wrong place. Move it', q_beatbild: 'Which picture is the beat?', q_beatlager: 'Add the snare on top: tack',
    q_beatlager_hatt: 'Add the hi-hat on top: tss', q_beatlager_bas: 'Add the kick below: boom', q_spelabeat: 'Play along on the pads', q_beattyst: 'Which drum went quiet?', q_egetbeat: 'Build your own beat',
    m_bt_bom: 'The kick drum says boom', m_bt_tjack: 'The snare says tack', m_bt_tss: 'The hi-hat says tss', m_bt_maskin: 'The drum machine: tap the blinking square',
    m_bt_atta: 'Eight squares: now there are hits in between', m_bt_kopia: 'Listen. Put the hits where it blinked', m_bt_lucka: 'One hit is missing. Fill the gap',
    m_bt_flytt: 'Take the hit that is wrong. Put it right', m_bt_bild: 'The picture shows the beat. Tap it', m_bt_lager: 'Boom is already going. Add tack on top',
    m_bt_hatt: 'Add tss on top. Now there are three layers', m_bt_spela: 'Two pads: boom, tack, boom, tack', m_bt_tyst: 'One drum goes quiet. Tap it' },
});

// ---------- Ytor ----------
// Rutnätet: en rad per trumma med trummans bild till vänster, och över raderna takten (1 2 3 4, med en prick för rutorna
// mitt emellan). Första rutan är alltid märkt: där börjar varvet. mini = en liten bild av ett komp, utan takt och tryck.
function natet(rows, n, { mini = false, tryck } = {}) {
  const root = el('div', 'bt-nat' + (mini ? ' bt-mini' : '')), rutor = {}, rader = {}, takt = [], per = n / 4;
  root.style.setProperty('--n', n); root.style.setProperty('--rader', rows.length);
  if (!mini) {
    const h = el('div', 'bt-huvud'); h.appendChild(el('span', 'bt-horn', '▶'));
    for (let c = 0; c < n; c++) { const s = el('span', 'bt-takt' + (c % per ? '' : ' puls') + (n === 8 && c === 4 ? ' halva' : ''), c % per ? '·' : String(c / per + 1)); takt.push(s); h.appendChild(s); }
    root.appendChild(h);
  }
  for (const d of rows) {
    const r = el('div', 'bt-rad bt-' + d); r.appendChild(el('span', 'bt-skylt', BILD[d])); rutor[d] = []; rader[d] = r;
    for (let c = 0; c < n; c++) {
      const b = el(mini ? 'span' : 'button', 'bt-ruta' + (c % per ? '' : ' puls') + (n === 8 && c === 4 ? ' halva' : ''), '<i></i>');
      if (!mini) b.type = 'button'; if (tryck) tap(b, () => tryck(d, c, b)); rutor[d].push(b); r.appendChild(b);
    }
    root.appendChild(r);
  }
  const alla = (fn) => { for (const d of rows) rutor[d].forEach((b, c) => fn(b, d, c)); };
  return {
    el: root, rader, alla, ruta: (d, c) => rutor[d][c],
    // nu = slagen som ligger. skugga = komp vars slag ska lysa där inget ligger. fast(d, c) = slaget går inte att ta bort.
    rita(nu, skugga, fast) { alla((b, d, c) => { b.classList.toggle('pa', !!nu[d][c]); b.classList.toggle('skugga', !!(skugga && skugga[d][c] && !nu[d][c])); b.classList.toggle('fast', !!(fast && fast(d, c))); }); },
    markor(c) { alla((b, d, i) => b.classList.toggle('nu', i === c)); takt.forEach((s, i) => s.classList.toggle('nu', i === c)); },
    blixt(d, c, cls = 'slar', sek = 0.15) { const b = rutor[d][c]; b.classList.add(cls); setTimeout(() => b.classList.remove(cls), sek * 1000); },
  };
}
// Trumplattor: en stor knapp per trumma med bild och ord (bom, tjack, tss). Mörkast till vänster, som plattorna i härmningen.
function plattor(drums, tryck) {
  const root = el('div', 'bt-plattor'), p = {};
  for (const d of drums) { const b = el('button', 'card bt-platta bt-' + d, BILD[d] + `<b>${T('bt_' + ORD[d])}</b>`); b.type = 'button'; b.dataset.d = d; tap(b, () => tryck(d, b)); p[d] = b; root.appendChild(b); }
  return { el: root, p, alla: Object.values(p), slar(d, cls = 'slar', sek = 0.15) { const b = p[d]; if (!b) return; b.classList.add(cls); setTimeout(() => b.classList.remove(cls), sek * 1000); } };
}
// Testroboten väntar tills ytan är upplåst och gör sedan ett drag i taget. nasta() ger knappen att trycka på, eller null.
function robot(task, ui, nasta, paus = 0.24) {
  task.auto = () => { const g = () => { if (task.done) return; if (ui.el.classList.contains('wait')) return ui.quiz.later(g, 0.12); const b = nasta(); if (b) b.click(); ui.quiz.later(g, paus); }; g(); };
}
const vantan = (ui) => Math.max(ui.lead, 0.3);       // börja låta när rösten har läst frågan (och trummorna är framräknade)
const puls = (ui, takt, tid) => pulsVid(ui, takt && tid ? 240 / takt : 0, tid || 0);
const fram = (ui, p) => { if (ui.progress) ui.progress(p); };

// ---------- Rutnätet som uppgift: maskin, beatkopia, beatlucka, beatflytt, beatlager, egetbeat ----------
// Slingan går hela tiden och spelar det som ligger i rutnätet. Målet hörs först (lyssna) och när barnet trycker på 🔊: då är
// ytan låst. Ett tryck på en ruta som ska ha ett slag lägger det. Ett tryck på fel ruta är ett fel: det första är gratis
// (målet hörs en gång till, långsamt och med blink), det andra är fel svar och då visas och spelas facit. När rutnätet
// stämmer kommer en kort paus och sedan hörs hela kompet två varv. flytt: först ska slaget som ligger fel lyftas. fritt: allt går att slå av och på, och
// bocken avslutar.
function renderBord(task, ui) {
  const { n, rows, mal } = task, nu = kopia(task.start), dur = task.takt / n, kort = ui.el, senare = (f, s) => ui.quiz.later(f, s);
  const root = el('div', 'bt bt-bord'), N = natet(rows, n, { tryck }), behov = Math.max(1, task.fritt ? task.minst - antal(task.start) + raderI(task.start).filter((d) => !task.start[d].some(Boolean)).length : skillnad(task.start, mal).length);
  root.appendChild(N.el); kort.appendChild(root); forbered();
  if (task.fokus) N.rader[task.fokus].classList.add('fokus');
  let lage = 'eget', malKvar = 0, slutKvar = -1, visa = false, slips = 0, hand = null, klar = false, bock = null, sparr = 0, lagda = [];      // lagda = slag som är utlagda men kanske inte har hörts än
  const fast = (d, c) => !task.fritt && !!task.start[d][c] && !!mal[d][c];       // det som låg rätt från början sitter fast
  const rita = () => { N.rita(nu, task.skuggor && !klar ? mal : null, fast); for (const d of rows) N.rader[d].classList.toggle('hand', hand === d); };
  const peka = () => { N.alla((b) => b.classList.remove('tapme')); if (!task.guide || klar) return; const x = drag(nu, mal, task.flytt && hand === null); if (x) N.ruta(x.d, x.c).classList.add('tapme'); };
  const oppna = () => { kort.classList.remove('wait'); root.classList.remove('bt-lyssnar'); peka(); };
  const S = new Slinga({ n, dur, now: klocka, later: senare, bild: (f, s) => synk(ui.quiz, f, s), alive: () => root.isConnected,
    onStep(c, tid, nr) {
      if (slutKvar === 0) { S.stop(); senare(() => { N.markor(-1); puls(ui, 0); }, tid - klocka()); return null; }
      if (slutKvar > 0) slutKvar--;
      if (nr === 0 && !klar) puls(ui, n * S.dur, tid);       // striden får följa pulsen medan uppgiften pågår, inte under slutvarvet
      let bytt = false;
      if (lage === 'mal') { if (malKvar === 0) { lage = 'eget'; S.dur = dur; bytt = true; puls(ui, task.takt, tid); } else malKvar--; }
      const k = lage === 'mal' ? mal : nu, ljud = rows.filter((d) => k[d][c]);
      lagda = lagda.filter((x) => x.tid > klocka()); for (const d of ljud) lagda.push({ tid, h: slag(d, tid, styrka(d, c, n)) });
      return { ljud, mal: lage === 'mal', bytt, visa };
    },
    onDraw(c, nr, x) {
      if (!x) return;
      if (x.bytt) oppna();
      root.classList.toggle('bt-lyssnar', x.mal); N.markor(c);
      // När målet spelas blinkar rutorna bara om hjälpen ger det. Slag som redan ligger i rutnätet hoppar alltid till när de hörs.
      for (const d of x.ljud) { if (nu[d][c]) N.blixt(d, c); else if (x.mal && x.visa) N.blixt(d, c, 'blink', Math.min(0.42, S.dur * 0.85)); }
    } });
  // Spelar målet ett antal varv. Ytan är låst så länge. Sedan går slingan vidare med det som ligger i rutnätet.
  const spelaMal = (varv, slow, blink) => { kort.classList.add('wait'); lage = 'mal'; malKvar = varv * n; visa = blink; slutKvar = -1; S.dur = dur * (slow ? 1.5 : 1); S.start(0.15); ui.sounding(0.15 + malKvar * S.dur); };
  // Hela kompet från ettan, sedan tystnar slingan. Först en paus där slingan är tyst, så att barnets sista tryck får klinga ut och ettan
  // hörs som en början. Slag som slingan redan har lagt ut tas bort: annars kommer ett löst trumslag i pausen (Jesper 2026-12-30).
  const sistaVarvet = (efter, k = 1, varv = 1) => {
    for (const x of lagda) if (x.h && x.tid > klocka() + 0.01) x.h.stop(); lagda = []; N.markor(-1);
    lage = 'eget'; slutKvar = n * varv; S.dur = dur * k; S.start(efter); return efter + task.takt * k * varv + 0.15;
  };
  const tomma = (k) => raderI(k).filter((d) => !k[d].some(Boolean));          // rader utan slag: ett eget komp ska ha minst ett slag i varje
  const del = () => 1 - Math.min(1, (task.fritt ? Math.max(0, task.minst - antal(nu)) + tomma(nu).length : skillnad(nu, mal).length) / behov);
  const ratt = () => { klar = true; rita(); peka(); root.classList.add('bt-ratt'); fram(ui, 1); ui.finish(task.meet ? { meet: true } : { right: true }, sistaVarvet(0.8, 1, 2)); };
  const facit = () => {
    const part = del(); klar = true; hand = null;
    N.alla((b, d, c) => { if (mal[d][c] && !nu[d][c]) b.classList.add('facit'); nu[d][c] = mal[d][c]; });
    rita(); peka(); ui.finish({ right: false, part }, sistaVarvet(0.6, 1.3));
  };
  const nej = (b) => { b.classList.add('nej'); setTimeout(() => b.classList.remove('nej'), 300); };
  const fel = (b) => {
    if (task.guide) return nej(b);                                 // på möt-kortet kostar ett feltryck ingenting
    b.classList.add('fel'); setTimeout(() => b.classList.remove('fel'), 500);
    if (++slips === 1 && task.nad) {                              // gratis: ytan låses genast, så att ett dubbeltryck inte blir det andra felet
      ui.slip(); sparr = performance.now() + 450; if (task.lyssna) { kort.classList.add('wait'); senare(() => { if (!klar) spelaMal(1, true, true); }, 0.45); } return;
    }
    facit();
  };
  function tryck(d, c, b) {
    if (klar || task.done || kort.classList.contains('wait') || performance.now() < sparr) return;
    if (task.fritt) { nu[d][c] = nu[d][c] ? 0 : 1; if (nu[d][c]) slagNu(d); rita(); fram(ui, del()); bock.classList.toggle('tapme', egetOk(nu, task.minst)); return; }
    if (task.flytt && hand === null) {
      if (!nu[d][c]) return nej(b);                                // först ska ett slag lyftas
      if (mal[d][c]) return fel(b);                                // det här slaget låg rätt
      nu[d][c] = 0; hand = d; rita(); peka(); fram(ui, del()); return;
    }
    if (nu[d][c]) return nej(b);                                   // här ligger redan ett slag
    if (!mal[d][c]) return fel(b);
    nu[d][c] = 1; hand = null; slagNu(d); rita(); fram(ui, del());
    if (lika(nu, mal)) return ratt();
    peka();
  }
  rita();
  if (task.fritt) {
    bock = el('button', 'bt-bock', '✓'); bock.type = 'button'; root.appendChild(bock); ui.noListen();
    // Ett nej visar vad som saknas: raden utan slag blinkar. Annars ser barnet full mätare och en bock som bara skakar.
    tap(bock, () => { if (klar) return; if (egetOk(nu, task.minst)) return ratt(); nej(bock); for (const d of tomma(nu)) for (let c = 0; c < n; c++) N.blixt(d, c, 'blink', 0.8); });
  } else ui.listen((slow) => { if (!klar) spelaMal(1, slow, task.blink || task.skuggor || !!task.guide); });
  if (task.lyssna) { kort.classList.add('wait'); senare(() => spelaMal(task.lyssna, false, task.blink || !!task.guide), vantan(ui)); }
  else { peka(); senare(() => { if (!klar) S.start(0.1); }, vantan(ui)); }
  robot(task, ui, () => { if (klar) return null; const x = drag(nu, mal, task.flytt && hand === null); return x ? N.ruta(x.d, x.c) : bock; });
}

// ---------- trumma: vilken trumma lät? ----------
// Ett slag: tryck på rätt platta. Flera slag: tryck i samma ordning. Varje tryck låter som sin trumma, så att barnet hör
// vad det valde. I en följd är första felet gratis (följden hörs igen, långsamt och med ljus), det andra är fel svar.
const GLES = 0.6;
function renderTrumma(task, ui) {
  const kort = ui.el, senare = (f, s) => ui.quiz.later(f, s), seq = task.seq, flera = seq.length > 1 && !task.meet;
  const root = el('div', 'bt'), P = plattor(task.pads, tryck); root.appendChild(P.el); kort.appendChild(root); kort.classList.add('wait'); forbered();
  let at = 0, slips = 0, slut = false;
  // Spelar följden och svarar med hur många sekunder den tar. ljus: 'alla', 'forsta' eller inget.
  const spela = (slow, ljus) => {
    const g = GLES * (slow ? 1.5 : 1), t0 = klocka() + 0.1;
    seq.forEach((d, i) => { slag(d, t0 + i * g, ENSAM[d]); if (ljus === 'alla' || (ljus === 'forsta' && i === 0)) synk(ui.quiz, () => P.slar(d, 'playing', Math.min(0.3, g * 0.6) ), 0.1 + i * g); });
    const sek = 0.1 + (seq.length - 1) * g + 0.35; ui.sounding(sek); return sek;
  };
  const oppna = (efter) => { kort.classList.add('wait'); senare(() => { kort.classList.remove('wait'); at = 0; fram(ui, 0); if (task.meet || flera) P.p[seq[0]].classList.add('tapme'); }, efter); };       // första plattan är utpekad: där börjar man
  senare(() => oppna(spela(false, task.ljus)), vantan(ui));
  ui.listen((slow) => { if (!slut) spela(slow, task.ljus); });
  function tryck(d, b) {
    if (slut || task.done || kort.classList.contains('wait')) return;
    slag(d, 0, ENSAM[d]); P.slar(d);
    if (task.meet) { slut = true; b.classList.remove('tapme'); b.classList.add('right'); return ui.finish({ meet: true }, 0.4); }
    if (d === seq[at]) {
      P.alla.forEach((x) => x.classList.remove('tapme')); at++; if (flera) fram(ui, at / seq.length);
      if (at < seq.length) return;
      slut = true; (flera ? P.alla.filter((x) => seq.includes(x.dataset.d)) : [b]).forEach((x) => x.classList.add('right')); return ui.finish({ right: true }, 0.4);
    }
    P.alla.forEach((x) => x.classList.remove('tapme'));
    if (flera && ++slips === 1) { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 500); ui.slip(); senare(() => oppna(spela(true, 'alla')), 0.7); kort.classList.add('wait'); return; }
    // Fel svar: visa och spela det rätta.
    slut = true; b.classList.add('wrong'); if (!flera) P.p[seq[0]].classList.add('right'); kort.classList.add('wait');
    senare(() => spela(true, 'alla'), 0.7); ui.finish(flera ? { right: false, part: at / seq.length } : { right: false }, 0.7 + (seq.length - 1) * GLES * 1.5 + 0.5);
  }
  robot(task, ui, () => (slut ? null : P.p[seq[task.meet ? 0 : at]]), 0.3);
}

// ---------- beattyst: vilken trumma tystnade? ----------
// Först hela kompet ett varv, och plattorna hoppar till när de låter. Sedan går kompet vidare utan en av trummorna och
// plattorna står stilla. Tryck på den som tystnade. Vid fel svar hörs den tysta delen igen, och de som spelar syns.
function renderTyst(task, ui) {
  const { n, mal, svar } = task, dur = task.takt / n, kort = ui.el, senare = (f, s) => ui.quiz.later(f, s);
  const root = el('div', 'bt'), P = plattor(['kick', 'snare', 'hat'], tryck); root.appendChild(P.el); kort.appendChild(root); kort.classList.add('wait'); forbered();
  let slut = false, synligt = !!task.guide, bara = false;          // synligt = plattorna hoppar också när en är tyst. bara = bara den tysta delen (facit)
  const oppna = () => { P.el.classList.remove('bt-gomd', 'bt-alla'); puls(ui, 0); if (slut) return; kort.classList.remove('wait'); if (task.guide) P.p[svar].classList.add('tapme'); };
  const S = new Slinga({ n, dur, now: klocka, later: senare, bild: (f, s) => synk(ui.quiz, f, s), alive: () => root.isConnected,
    onStep(c, tid, nr) {
      const varv = Math.floor(nr / n) + (bara ? 1 : 0);
      if (varv > (bara ? 1 : task.tyst)) { S.stop(); senare(oppna, tid - klocka()); return null; }
      if (nr === 0 && !slut) puls(ui, task.takt, tid);
      const ljud = TRUMMOR.filter((d) => mal[d][c] && !(varv >= 1 && d === svar));
      for (const d of ljud) slag(d, tid, styrka(d, c, n));
      return { ljud, tyst: varv >= 1 };
    },
    onDraw(c, nr, x) { if (!x) return; P.el.classList.toggle('bt-gomd', x.tyst && !synligt); P.el.classList.toggle('bt-alla', !x.tyst); if (!x.tyst || synligt) for (const d of x.ljud) P.slar(d); } });
  const spela = () => { kort.classList.add('wait'); P.alla.forEach((b) => b.classList.remove('tapme')); bara = false; S.start(0.15); ui.sounding(0.15 + (1 + task.tyst) * task.takt); };
  senare(spela, vantan(ui)); ui.listen(() => { if (!slut) spela(); });
  function tryck(d, b) {
    if (slut || task.done || kort.classList.contains('wait')) return;
    slagNu(d); P.slar(d); slut = true; b.classList.remove('tapme');
    if (task.meet) { b.classList.add('right'); return ui.finish({ meet: true }, 0.4); }
    if (d === svar) { b.classList.add('right'); return ui.finish({ right: true }, 0.4); }
    b.classList.add('wrong'); P.p[svar].classList.add('right'); kort.classList.add('wait'); synligt = true; bara = true;
    senare(() => S.start(0.1), 0.7); ui.finish({ right: false }, 0.8 + task.takt + 0.2);
  }
  robot(task, ui, () => (slut ? null : P.p[svar]));
}

// ---------- beatbild: vilken bild är kompet? ----------
// Kompet hörs och markören går över alla bilderna samtidigt, så att barnet kan följa med i dem. Vid fel svar spelas kompet
// igen och då går markören bara över den rätta bilden, där slagen hoppar till.
function renderBild(task, ui) {
  const { n, rows, bilder, svar, mal } = task, dur = task.takt / n, kort = ui.el, senare = (f, s) => ui.quiz.later(f, s);
  const root = el('div', 'bt bt-bilder'); kort.appendChild(root); kort.classList.add('wait'); forbered();
  let slut = false, visa = !!task.guide, kvar = 0;                 // visa = bara den rätta bilden följer med
  const K = bilder.map((b, i) => { const k = el('button', 'card bt-bild'), N = natet(rows, n, { mini: true }); k.type = 'button'; k.style.setProperty('--rader', rows.length); N.rita(b); k.appendChild(N.el); tap(k, () => tryck(i, k)); root.appendChild(k); return { k, N }; });
  if (task.guide) K.forEach(({ k }, i) => { if (i !== svar) k.classList.add('still'); });
  const oppna = () => { K.forEach(({ N }) => N.markor(-1)); puls(ui, 0); if (slut) return; kort.classList.remove('wait'); if (task.guide) K[svar].k.classList.add('tapme'); };
  const S = new Slinga({ n, dur, now: klocka, later: senare, bild: (f, s) => synk(ui.quiz, f, s), alive: () => root.isConnected,
    onStep(c, tid, nr) {
      if (kvar-- <= 0) { S.stop(); senare(oppna, tid - klocka()); return null; }
      if (nr === 0 && !slut) puls(ui, n * S.dur, tid);
      const ljud = rows.filter((d) => mal[d][c]); for (const d of ljud) slag(d, tid, styrka(d, c, n)); return ljud;
    },
    onDraw(c, nr, ljud) { if (ljud) K.forEach(({ N }, i) => { if (visa && i !== svar) return N.markor(-1); N.markor(c); if (visa) for (const d of ljud) N.blixt(d, c); }); } });
  const spela = (varv, slow) => { kort.classList.add('wait'); kvar = varv * n; S.dur = dur * (slow ? 1.5 : 1); S.start(0.15); const sek = 0.15 + kvar * S.dur; ui.sounding(sek); return sek; };
  senare(() => spela(task.lyssna, false), vantan(ui)); ui.listen((slow) => { if (!slut) spela(1, slow); });
  function tryck(i, k) {
    if (slut || task.done || kort.classList.contains('wait')) return;
    slut = true; k.classList.remove('tapme');
    if (task.meet) { k.classList.add('right'); return ui.finish({ meet: true }, 0.3); }
    if (i === svar) { k.classList.add('right'); return ui.finish({ right: true }, 0.3); }
    k.classList.add('wrong'); K[svar].k.classList.add('right'); visa = true;
    senare(() => spela(1, true), 0.6); ui.finish({ right: false }, 0.6 + 0.15 + task.takt * 1.5 + 0.2);
  }
  robot(task, ui, () => (slut ? null : K[svar].k));
}

// ---------- spelabeat: spela kompet på två plattor ----------
// Överst ett spår som visar kompet, med en markör. Först spelar maskinen ett varv (plattorna hoppar till), sedan är det
// barnets tur i två varv medan hi-hatten håller pulsen. Trycken bedöms mot ljudklockan när turen är slut (bedom). Blev det
// inte rätt första gången får barnet en tur till, efter att ha hört kompet igen. Andra gången är det fel svar med facit.
function renderSpela(task, ui) {
  const { n, rows, mal } = task, dur = task.takt / n, kort = ui.el, senare = (f, s) => ui.quiz.later(f, s), ordning = slagI(mal);
  const root = el('div', 'bt bt-spela'), N = natet(rows, n), P = plattor(['kick', 'snare'], tryck);
  N.el.classList.add('bt-spar'); N.rita(mal); root.append(N.el, P.el); kort.appendChild(root); kort.classList.add('wait'); forbered();
  const lucka = tatast(mal) * dur, marg = Math.min(task.marg, lucka / 3), fang = Math.min(0.35, lucka / 2), vid = Math.min(0.45, lucka * 0.9);
  let slut = false, bas = 0, vill = [], tryckta = [], utfall = null, forsok = 0, fac = false, cykel = 0, gi = 0;
  const utpekad = () => P.alla.forEach((b) => b.classList.remove('tapme'));
  // Möt-kortet: efter maskinens varv pekas plattorna ut en i taget, utan krav på takt.
  const pekaNasta = () => { utpekad(); N.markor(gi < ordning.length ? ordning[gi].c : -1); if (gi < ordning.length) P.p[ordning[gi].d].classList.add('tapme'); };
  const klart = (right, u = utfall) => { slut = true; utpekad(); puls(ui, 0); if (right) { root.classList.add('bt-ratt'); fram(ui, 1); ui.finish({ right: true }, 0.2); } else ui.finish({ right: false, part: u ? u.andel : 0 }, task.takt + 0.2); };
  const S = new Slinga({ n, dur, now: klocka, later: senare, bild: (f, s) => synk(ui.quiz, f, s), alive: () => root.isConnected,
    onStep(c, tid, nr) {
      let i = nr - bas; const da = (f) => senare(f, tid - klocka());
      if (task.guide && i === n) { S.stop(); da(() => { kort.classList.remove('wait'); pekaNasta(); }); return null; }
      if (i === 3 * n && !fac) {                                   // turen är slut: rätt, en tur till eller facit
        if (!utfall) utfall = bedom(vill, tryckta, { marg, fang, vid });
        if (utfall.ok) { S.stop(); da(() => klart(true)); return null; }
        bas = nr; i = 0;
        if (forsok++ === 0) da(() => { ui.slip(); fram(ui, 0); }); else { fac = true; const u = utfall; da(() => klart(false, u)); }      // utfallet följer med: en ny tur hinner annars nollställa det
      }
      if (fac && i === n) { S.stop(); da(() => N.markor(-1)); return null; }
      if (i === 0 && !fac && !task.guide) {                        // ett nytt varv börjar: här ligger slagen som ska träffas i turen
        const cy = ++cykel; tryckta = []; utfall = null; vill = [];
        for (let v = 1; v <= 2; v++) for (const x of ordning) vill.push({ d: x.d, c: x.c, v, t: tid + (v * n + x.c) * dur });
        senare(() => { if (cy === cykel && !utfall && !slut) utfall = bedom(vill, tryckta, { marg, fang, vid }); }, vill[vill.length - 1].t + fang + 0.02 - klocka());
        puls(ui, task.takt, tid);
      }
      const demo = i < n, ljud = demo ? rows.filter((d) => mal[d][c]) : [];
      for (const d of ljud) slag(d, tid, styrka(d, c, n));
      if (c % (n / 4) === 0) slag('hat', tid, c === 0 ? 0.55 : 0.4);      // pulsen
      return { i, demo, ljud, fac };
    },
    onDraw(c, nr, x) {
      if (!x) return;
      N.markor(c); if (c === 0) N.alla((b) => b.classList.remove('traff'));
      kort.classList.toggle('wait', x.fac || !!task.guide || (x.demo && x.i < n - 1)); root.classList.toggle('bt-tur', !x.demo);
      if (x.demo) for (const d of x.ljud) { P.slar(d); N.blixt(d, c); }
      else if (task.ljus) for (const d of rows) if (mal[d][c]) P.slar(d, 'lys', 0.2);
      if (x.demo && x.i === n - 1 && !x.fac && !task.guide) P.p[ordning[0].d].classList.add('tapme');       // här börjar man
      if (x.i === n + 1) utpekad();
    } });
  const borja = () => { if (slut || fac) return; bas = 0; kort.classList.add('wait'); utpekad(); S.start(0.15); ui.sounding(0.15 + task.takt); };
  senare(borja, vantan(ui)); ui.listen(() => { if (!task.guide || gi === 0) borja(); });
  function tryck(d, b) {
    if (slut || task.done || kort.classList.contains('wait')) return;
    slagNu(d); P.slar(d);
    if (task.guide) {
      if (d !== ordning[gi].d) return;
      N.ruta(d, ordning[gi].c).classList.add('traff'); gi++; fram(ui, gi / ordning.length); pekaNasta();
      if (gi === ordning.length) { slut = true; ui.finish({ meet: true }, 0.4); }
      return;
    }
    utpekad(); const t = hord(); tryckta.push({ d, t });
    const m = vill.find((x) => !x.hit && x.d === d && Math.abs(x.t - t) <= fang);
    if (m) { m.hit = true; N.ruta(d, m.c).classList.add('traff'); fram(ui, vill.filter((x) => x.hit).length / vill.length); }
  }
  // Testroboten trycker när ljudklockan når varje slag, som ett barn som spelar med.
  task.auto = () => {
    let k = 0, cy = 0;
    const g = () => {
      if (task.done || slut) return;
      if (task.guide) { const b = P.el.querySelector('.tapme'); if (b && !kort.classList.contains('wait')) b.click(); return senare(g, 0.22); }
      if (cy !== cykel) { cy = cykel; k = 0; }
      while (k < vill.length && hord() >= vill[k].t - 0.004) { P.p[vill[k].d].click(); k++; }
      senare(g, 0.008);
    };
    g();
  };
}

// ---------- Sorterna ----------
const sort = (namn, label, max, weight, meets, render, extra = {}) => addSort(namn, { label, max, weight, meets, render,
  make: (step) => GOR[namn](step), meet(task, key) { Object.assign(task, MOT[key]()); }, ...extra });
sort('trumma', 'Vilken trumma lät?', 3, (s) => (s >= 2 ? 2 : 1), ['bt_bom', 'bt_tjack'], renderTrumma, { meetAt: (s) => (s === 1 ? 'bt_tss' : null) });
sort('maskin', 'Trummaskinen: fyll rutorna som lyser', 2, 2, ['bt_maskin'], renderBord, { meetAt: (s) => (s === 2 ? 'bt_atta' : null) });
sort('beatkopia', 'Bygg samma komp', 5, (s) => (s >= 4 ? 3 : 2), ['bt_kopia'], renderBord);
sort('beatlucka', 'Ett slag fattas', 3, 2, ['bt_lucka'], renderBord);
sort('beatflytt', 'Ett slag ligger fel', 2, 2, ['bt_flytt'], renderBord);
sort('beatbild', 'Vilken bild är kompet?', 3, 2, ['bt_bild'], renderBild);
sort('beatlager', 'Bygg kompet i lager', 4, (s) => (s >= 3 ? 3 : 2), ['bt_lager'], renderBord, { meetAt: (s) => (s === 2 ? 'bt_hatt' : null) });
sort('spelabeat', 'Spela kompet på plattorna', 3, 2, ['bt_spela'], renderSpela);
sort('beattyst', 'Vilken trumma tystnade?', 1, 2, ['bt_tyst'], renderTyst);
sort('egetbeat', 'Bygg ett eget komp', 1, (s) => (s >= 1 ? 3 : 2), [], renderBord);

// ---------- Trappan ----------
// En ny sak i taget: först trummorna, sedan maskinen med en rad, sedan två rader, åtta rutor och till sist tre lager.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
export const TRAD = addTrad({ id: 'beat', namn: 'Beats', om: 'Trummorna och trummaskinen: från att känna igen en bastrumma till att bygga ett eget komp i tre lager.', steg: [
  R('trumma', 0, 'Bastrumman hörs tre gånger. Tryck på den.', 'bastrumman: bom', 5, 'bt_bom'),
  R('trumma', 0, 'Virveln hörs tre gånger. Tryck på den.', 'virveln: tjack', 5, 'bt_tjack'),
  R('trumma', 0, 'Ett slag hörs. Var det bom eller tjack?'),
  R('trumma', 1, 'Hi-hatten hörs tre gånger. Tryck på den.', 'hi-hatten: tss', 5, 'bt_tss'),
  R('trumma', 1, 'Ett slag hörs. Vilken av de tre trummorna var det?'),
  R('maskin', 0, 'En rad med fyra rutor, och en markör som går runt. Tryck på rutorna som blinkar, så kommer bom där.', 'trummaskinen: rutor och markör', 5, 'bt_maskin'),
  R('maskin', 0, 'Bastrummans rad. Lägg ett slag i varje ruta som lyser och hör hur det låter.'),
  R('maskin', 1, 'En annan trumma har sin egen rad. Fyll rutorna som lyser.', 'varje trumma har sin rad'),
  R('beatlucka', 0, 'Bom på alla fyra, men ett slag fattas. Tryck i luckan.', 'höra och se en lucka', 5, 'bt_lucka'),
  R('beatlucka', 0, 'Kompet hörs helt, men i rutnätet fattas ett slag. Var ska det vara?'),
  R('egetbeat', 0, 'Bygg en egen rytm på bastrumman. Minst två slag, sedan bocken.', 'hitta på själv'),
  R('trumma', 2, 'Två slag i rad. Tryck på plattorna i samma ordning. Plattorna lyser.', 'två trummor efter varandra'),
  R('beatkopia', 0, 'Ett komp hörs och rutorna blinkar. Lägg slagen där det blinkade, med hjälp.', 'bygga det man hörde', 5, 'bt_kopia'),
  R('beatkopia', 0, 'Ett komp på bastrumman hörs och rutorna blinkar. Bygg samma.'),
  R('beatbild', 0, 'Ett komp hörs och markören går över bilden. Tryck på bilden.', 'en bild av ett komp', 5, 'bt_bild'),
  R('beatbild', 0, 'Ett komp hörs. Vilken av två bilder är det?'),
  R('beatkopia', 1, 'Bygg samma komp. Nu blinkar inga rutor: följ markören med örat.', 'utan blink', 6),
  R('beatlager', 0, 'Bom går redan. Lägg tjack ovanpå, på två och fyra, där det blinkar.', 'två trummor samtidigt: bom tjack', 6, 'bt_lager'),
  R('beatlager', 0, 'Bastrumman går. Lägg virveln i rutorna som lyser.', '', 6),
  R('spelabeat', 0, 'Två plattor. Maskinen spelar först, sedan trycker du bom, tjack, bom, tjack där det pekas.', 'spela kompet själv', 6, 'bt_spela'),
  R('spelabeat', 0, 'Spela bom tjack bom tjack i takt med markören. Plattorna lyser när det är dags.', 'spela i takt', 6),
  R('beatlager', 1, 'Hela kompet hörs. Sedan går bara bastrumman. Lägg virveln så att det låter likadant.', 'lägga ett lager med örat', 6),
  R('beatbild', 1, 'Ett komp hörs. Vilken av tre bilder är det?', '', 6),
  R('trumma', 3, 'Tre slag i rad. Bara den första plattan lyser.', 'tre slag att hålla i huvudet', 6),
  R('beatlucka', 1, 'Bom och tjack i två rader. Ett slag fattas. Var?', '', 6),
  R('beatlager', 2, 'Bom och tjack går. Lägg tss överst, där det blinkar.', 'tre lager', 6, 'bt_hatt'),
  R('beatlager', 2, 'Bastrumma och virvel går. Lägg hi-hatten i rutorna som lyser.', '', 6),
  R('spelabeat', 1, 'Spela bom tjack bom tjack. Plattorna lyser inte längre: följ spåret.', '', 7),
  R('beattyst', 0, 'Hela kompet spelar. Sedan tystnar en trumma. Tryck på den som blinkar.', 'höra lagren i ett komp', 7, 'bt_tyst'),
  R('beattyst', 0, 'Hela kompet spelar ett varv. Sedan tystnar en av trummorna. Vilken?', '', 7),
  R('beatflytt', 0, 'Ett slag ligger fel. Ta det som blinkar och lägg det där det ska vara.', 'flytta ett slag', 7, 'bt_flytt'),
  R('beatflytt', 0, 'Kompet hörs rätt, men i rutnätet ligger ett slag fel. Ta det och lägg det rätt.', '', 7),
  R('beatbild', 2, 'Tre bilder med bastrumma och virvel. Vilken är kompet?', '', 7),
  R('maskin', 2, 'Åtta rutor i stället för fyra. Tryck på rutorna som blinkar: nu kan slag ligga mitt emellan.', 'åtta rutor: slag mitt emellan', 7, 'bt_atta'),
  R('maskin', 2, 'Bastrumman på åtta rutor. Fyll rutorna som lyser.', '', 7),
  R('beatkopia', 2, 'Ett komp på åtta rutor hörs och rutorna blinkar. Första slaget ligger redan. Bygg samma.', '', 7),
  R('spelabeat', 2, 'Ett nytt komp på plattorna, till exempel bom bom tjack.', 'andra komp än bom tjack', 7),
  R('beatkopia', 3, 'Åtta rutor utan blink. Följ markören med örat.', '', 7),
  R('beatlucka', 2, 'Ett rockkomp på åtta rutor. Ett slag fattas. Var?', '', 7),
  R('beatlager', 3, 'Bastrumma och virvel går. Lägg hi-hatten med örat: på slagen eller mitt emellan?', 'hi-hatten på eller mellan slagen', 8),
  R('beatflytt', 1, 'Ett rockkomp på åtta rutor. Ett slag ligger en eller två rutor fel.', '', 8),
  R('beatkopia', 4, 'Bygg ett helt rockkomp med bastrumma och virvel. Första bom ligger redan.', 'två rader med örat', 8),
  R('beatbild', 3, 'Tre bilder av rockkomp på åtta rutor. Vilken är det som hörs?', '', 8),
  R('beattyst', 1, 'Fler komp, lite fortare. Vilken trumma tystnade?', '', 8),
  R('spelabeat', 3, 'Spela ett rockkomp på åtta rutor: bom, tjack, bom bom, tjack.', 'två slag tätt efter varandra', 8),
  R('beatlager', 4, 'Virvel och hi-hat går. Lägg bastrumman under. Den ligger ibland mellan slagen.', 'bastrumman mellan slagen', 8),
  R('beatflytt', 2, 'Bastrumman ligger mellan slagen. Ett slag ligger fel.', '', 8),
  R('beatlucka', 3, 'Tre lager. Ett slag fattas någonstans. Var?', '', 8),
  R('beatkopia', 5, 'Tre lager. Hi-hatten ligger redan. Bygg bastrumma och virvel med örat.', 'ett helt komp i tre lager', 8),
  R('egetbeat', 1, 'Bygg ett eget komp i tre lager. Hi-hatten och första bom ligger redan, men går att ändra. Minst tre slag till, sedan bocken.', 'ett eget komp i tre lager', 8),
] });
