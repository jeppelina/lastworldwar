// Slag: stora och små, starka och svaga. Lägger till tråden 'slag' och sex sorter:
// ta_storsma (slå stora eller små slag till samma musik), ta_pulsrytm (spelar trumman pulsen eller rytmen),
// ta_ettan (slå bara på det starka slaget), ta_vilka (vilka kulor var starka), ta_grupp (två eller tre i gruppen)
// och ta_spela (spela stark och svag själv på två plattor).
// Tanken: pulsen har lager. Under samma musik går långsamma stora slag och snabba små slag, och slagen kommer i grupper
// med ett starkt slag först. Betoningen HÖRS alltid tydligt (starkare och med annat ljud): barn mellan fem och åtta
// hör pulsen men räknar inte ut takten ur en melodi. Därför inga siffror och inget ord som taktart.
// Samma bild genom hela tråden: ett stort eller starkt slag är en stor orange kula, ett litet eller svagt en liten grön.
// All bedömning ligger i rena funktioner överst (takta, bedomLager, bedomEttan, bedomSpela) och provas i meter.test.mjs.
// Tryck mäts mot plattans klocka (klocka.js), och uppgifterna i takt går att klara med ljudet av: då lyser kulraden alltid.
import * as A from '../audio.js';
import { addSort, addText, addTrad, T } from './bas.js';
import { tap, el, addStyle, pick, INK } from './ton.js';
import { klocka, tryckTid, ljudGar, nyRunda, trumVid, tonVid, pulsVid, synk, vid } from './klocka.js';
if (typeof document !== 'undefined' && document.head) addStyle(new URL('./meter.css', import.meta.url));

// ---------- Bedömning ----------
const median = (xs) => { const a = [...xs].sort((x, y) => x - y), n = a.length; return !n ? 0 : n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
// Parar ihop mål och tryck (sekunder). Först söks barnets vanliga förskjutning: den förskjutning, från tidig före till lagg
// efter, som ger flest träffar (vid lika: den som ligger bäst mitt på, sedan den minsta). Sedan får varje mål det närmaste
// lediga trycket inom halva avståndet till grannmålen, räknat med förskjutningen avdragen. En platta som släpar eller ett barn
// som slår jämnt men sent blir då inte underkänt, också när slagen ligger tätt (i bedomTakt i rytm.js paras trycken före
// förskjutningen, och då hamnar ett sent tryck på nästa mål när målen ligger tätare än dubbla förseningen).
// tol = marginal åt varje håll, aldrig mer än en tredjedel av det minsta avståndet mellan två mål.
// Svar: par (tryckets nummer per mål, -1 = inget), fel (tryck minus mål), hit, skift, fria (tryck utan mål inom rundan).
export function takta(mal, slag, { tol = 0.18, lagg = 0.32, tidig = 0.15 } = {}) {
  const n = mal.length, gap = mal.slice(1).map((m, i) => m - mal[i]), marg = Math.min(tol, n > 1 ? Math.min(...gap) / 3 : tol);
  const halv = mal.map((_, i) => (n > 1 ? Math.min(i > 0 ? gap[i - 1] : Infinity, i < n - 1 ? gap[i] : Infinity) / 2 : Math.max(0.3, tol * 2)));
  const para = (s) => {
    const tagen = new Set(), par = mal.map((m, i) => {
      let b = -1; slag.forEach((t, k) => { const x = t - s; if (tagen.has(k) || x < m - halv[i] || x >= m + halv[i]) return; if (b < 0 || Math.abs(x - m) < Math.abs(slag[b] - s - m)) b = k; });
      if (b >= 0) tagen.add(b); return b;
    });
    return { tagen, par };
  };
  let bast = { s: 0, h: -1, sum: 0 };
  for (let i = -Math.round(Math.min(tidig, lagg) * 100); i <= Math.round(lagg * 100); i++) {
    const s = i / 100, { par } = para(s); let h = 0, sum = 0;
    par.forEach((k, j) => { if (k < 0) return; const e = Math.abs(slag[k] - mal[j] - s); if (e <= marg + 1e-9) { h++; sum += e; } });
    if (h > bast.h || (h === bast.h && (sum < bast.sum - 1e-9 || (sum <= bast.sum + 1e-9 && Math.abs(s) < Math.abs(bast.s))))) bast = { s, h, sum };
  }
  // Förskjutningen finslipas till medianen av träffarnas avvikelser, om det inte ger färre träffar.
  let skift = bast.s; { const p0 = para(skift).par, e = p0.map((k, i) => (k < 0 ? null : slag[k] - mal[i])).filter((x) => x !== null && Math.abs(x - skift) <= marg + 1e-9);
    const fin = Math.max(-Math.min(tidig, lagg), Math.min(lagg, median(e))), p1 = para(fin).par; if (e.length && p1.filter((k, i) => k >= 0 && Math.abs(slag[k] - mal[i] - fin) <= marg + 1e-9).length >= bast.h) skift = fin; }
  const { tagen, par } = para(skift), fel = par.map((k, i) => (k < 0 ? null : slag[k] - mal[i]));
  const hit = fel.map((e) => e !== null && Math.abs(e - skift) <= marg + 1e-9), fran = n ? mal[0] - halv[0] + skift : 0, till = n ? mal[n - 1] + halv[n - 1] + skift : 0;
  return { par, fel, hit, skift, marg, fria: slag.map((_, k) => k).filter((k) => !tagen.has(k) && slag[k] >= fran && slag[k] < till) };
}
// Stora och små slag. delar = [{ mal: [tider] }, ...], en del per lager i den ordning de kommer. I varje del ska tre av fyra
// mål träffas, och högst extra tryck får hamna utanför målen. Den som slår små slag där det skulle vara stora får för många
// tryck, den som slår stora där det skulle vara små träffar bara hälften.
export function bedomLager(delar, slag, { tol = 0.18, kvot = 0.75, extra = 1, drift = 0.15 } = {}) {
  const mal = delar.flatMap((d) => d.mal), r = takta(mal, slag, { tol }); let i = 0;
  r.delar = delar.map((d) => { const h = r.hit.slice(i, i + d.mal.length); i += d.mal.length; const traff = h.filter(Boolean).length; return { traff, n: h.length, ok: h.length > 0 && traff >= Math.ceil(kvot * h.length - 1e-9) }; });
  // Barnets eget tempo i varje del ska också stämma (som i bedomPuls i rytm.js): med en generös marginal och få slag går det
  // annars att få rätt med jämna slag i fel fart. Ett överhoppat slag räknas som två, så att en miss inte ser långsam ut.
  delar.forEach((d, j) => {
    const g = d.mal.length > 1 ? d.mal[1] - d.mal[0] : 0; if (!g) return;
    const inne = []; for (const t of slag) if (t >= d.mal[0] - g / 2 + r.skift && t < d.mal[d.mal.length - 1] + g / 2 + r.skift && (!inne.length || t - inne[inne.length - 1] >= g * 0.35)) inne.push(t);      // ett dubbelslag är inget tempo
    const k = inne.length; if (k < 3) return;
    const steg = inne.slice(1).reduce((a, t, x) => a + Math.max(1, Math.round((t - inne[x]) / g)), 0), takt = (inne[k - 1] - inne[0]) / steg / g;
    r.delar[j].takt = takt; if (Math.abs(takt - 1) > drift) { r.delar[j].ok = false; r.skal = 'tempo'; }
  });
  r.traff = r.hit.filter(Boolean).length; r.n = mal.length; r.extra = r.fria.length; r.andel = mal.length ? Math.max(0, r.traff - Math.max(0, r.extra - extra)) / mal.length : 0;      // den som hamrar får ingen andel
  r.ok = r.delar.length > 0 && r.delar.every((d) => d.ok) && r.extra <= extra; return r;
}
// Slå på det starka slaget. alla = tiderna för alla slag i barnets del, stark = vilka av dem som är starka. Tre av fyra
// starka slag ska ha ett tryck, och högst svaga tryck får hamna på svaga slag (eller vara dubbla). Förskjutningen som dras
// bort är högst 0.4 slag, och ett tryck räknas bara om det ligger närmare ettan än tvåan. Den som slår på tvåan får alltså
// inte rätt, men den som slår jämnt upp till knappt ett halvt slag sent får det.
export function bedomEttan(alla, stark, slag, { tol = 0.16, kvot = 0.75, svaga = 2 } = {}) {
  const ib = alla.length > 1 ? alla[1] - alla[0] : 0.5, r = takta(alla, slag, { tol, lagg: ib * 0.4 }), n = stark.filter(Boolean).length;
  r.hit = r.hit.map((h, i) => h && Math.abs(r.fel[i]) < ib / 2);      // ett slag mitt emellan ettan och tvåan, eller senare, är inte på ettan
  r.traff = r.hit.filter((h, i) => h && stark[i]).length; r.svaga = r.par.filter((k, i) => k >= 0 && !stark[i]).length + r.fria.length;
  r.n = n; r.andel = n ? Math.max(0, r.traff - Math.max(0, r.svaga - svaga)) / n : 0; r.ok = n > 0 && r.traff >= Math.ceil(kvot * n - 1e-9) && r.svaga <= svaga; return r;
}
// Spela starkt och svagt på två plattor. mal = [{ t, stark }], slag = [{ t, stor }] (stor = den stora plattan).
// Ett slag är rätt när det kom i takt och på rätt platta. Högst fel slag får vara fel (uteblivna, ur takt, fel platta eller
// för många), och den stora plattan ska ha kommit på alla starka slag utom högst ett.
export function bedomSpela(mal, slag, { tol = 0.18, fel = 1 } = {}) {
  const r = takta(mal.map((m) => m.t), slag.map((s) => s.t), { tol }), n = mal.length;
  r.platta = mal.map((m, i) => r.par[i] >= 0 && slag[r.par[i]].stor === m.stark); r.ratt = r.platta.map((p, i) => p && r.hit[i]);
  r.fel = r.ratt.filter((x) => !x).length + r.fria.length; r.andel = n ? Math.max(0, r.ratt.filter(Boolean).length - r.fria.length) / n : 0;
  const starka = mal.filter((m) => m.stark).length, satta = mal.filter((m, i) => m.stark && r.platta[i]).length;
  r.ok = n > 0 && r.fel <= fel && satta >= starka - 1; return r;
}

// ---------- Stegen ----------
// Stora och små slag. delar = lagren i tur och ordning ('stor' eller 'sma', utan delar slumpas ordningen), dela = så många
// små slag går det på ett stort, stor = det stora slagets längd i sekunder (60 till 72 i minuten), inn = stora slag där
// trumman visar, antal = stora slag per del, lyser = kulraden lyser i takt.
export const STORSMA = [
  { delar: ['stor'], stor: [0.88, 0.94], inn: 4, antal: 4, lyser: true, tol: 0.24 },
  { delar: ['sma'], stor: [0.9, 0.96], inn: 2, antal: 4, lyser: true, tol: 0.2 },
  { delar: ['stor', 'sma'], stor: [0.88, 0.96], inn: 2, antal: 4, lyser: true, tol: 0.18 },
  { delar: ['sma', 'stor'], stor: [0.88, 0.96], inn: 2, antal: 4, lyser: true, tol: 0.18 },
  { stor: [0.86, 0.98], inn: 2, antal: 4, lyser: false, tol: 0.17 },
  { delar: ['stor', 'sma'], dela: 3, stor: [1.02, 1.1], inn: 2, antal: 4, lyser: true, tol: 0.17 },
];
// Rundan i stora slag: inn.mal = där trumman visar, seg = barnets delar med målens platser (0 = rundans första stora slag).
export function lagerPlan({ delar, dela = 2, inn = 2, antal = 4 }) {
  const pos = (lager, fran, n) => Array.from({ length: n * (lager === 'stor' ? 1 : dela) }, (_, i) => fran + (lager === 'stor' ? i : i / dela));
  let fran = inn; const seg = delar.map((lager) => { const s = { lager, fran, stora: antal, mal: pos(lager, fran, antal) }; fran += antal; return s; });
  return { stora: fran, dela, inn: { lager: delar[0], stora: inn, mal: pos(delar[0], 0, inn) }, seg };
}
// Musiken till stora och små slag: basen går på de stora slagen och en liten melodi på de små. Egen slinga i C-dur.
export const BAS = [48, 45, 53, 55];
export const SLINGA = { 2: [64, 67, 69, 67, 65, 69, 67, 62], 3: [64, 67, 72, 69, 72, 69, 65, 69, 72, 71, 67, 62] };

// Pulsen eller rytmen. Melodier vars rytm inte är jämn, åtta pulsslag var: [ton, längd i pulsslag].
// ringer och sov är två rader ur Broder Jakob (traditionell), de andra är egna.
export const FRAS = 8;
export const MELODIER = {
  ringer: [[67, 0.5], [69, 0.5], [67, 0.5], [65, 0.5], [64, 1], [60, 1], [67, 0.5], [69, 0.5], [67, 0.5], [65, 0.5], [64, 1], [60, 1]],
  egen1: [[60, 1], [64, 0.5], [65, 0.5], [67, 1], [64, 1], [62, 1], [64, 0.5], [62, 0.5], [60, 2]],
  egen2: [[67, 0.5], [67, 0.5], [69, 1], [67, 0.5], [67, 0.5], [64, 1], [65, 0.5], [64, 0.5], [62, 0.5], [64, 0.5], [60, 2]],
  sov: [[64, 1], [65, 1], [67, 2], [64, 1], [65, 1], [67, 2]],
};
// val = korten, mel = melodierna att välja bland, forst = melodin hörs först ensam och sedan trumman ensam.
export const PULSRYTM = [
  { val: ['puls', 'rytm'], mel: ['ringer', 'egen1', 'egen2'], forst: true },
  { val: ['puls', 'rytm'], mel: ['ringer', 'egen1', 'egen2', 'sov'] },
  { val: ['puls', 'rytm', 'sma'], mel: ['ringer', 'egen1', 'egen2', 'sov'] },
];
// När trumman slår, i pulsslag: pulsen (ett slag per pulsslag), rytmen (ett slag per ton) eller små slag (dubbelt så fort).
export function trumslag(mel, vad) {
  if (vad === 'puls') return Array.from({ length: FRAS }, (_, i) => i);
  if (vad === 'sma') return Array.from({ length: FRAS * 2 }, (_, i) => i / 2);
  let p = 0; return mel.map(([, len]) => { const x = p; p += len; return x; });
}
// Slå på det starka slaget. grupp = slag i gruppen (slumpas ur listan), lyser = kulraden lyser i barnets del.
// Per gruppstorlek: slag = sekunder mellan slagen, antal = grupper som barnet slår i. Före dem två grupper att lyssna på.
export const ETTAN = [{ grupp: [4], lyser: true, tol: 0.17 }, { grupp: [2], lyser: true, tol: 0.17 }, { grupp: [3], lyser: true, tol: 0.16 }, { grupp: [2, 3, 4], lyser: false, tol: 0.15 }];
export const GRUPPTAKT = { 2: { slag: 0.5, antal: 6 }, 3: { slag: 0.44, antal: 5 }, 4: { slag: 0.46, antal: 4 } };
// Vilka slag var starka. rader = [antal kulor, slag i gruppen]. ljud: 'olika' = det starka slaget har ett annat ljud och är
// mycket starkare, 'lika' = samma trumma, bara styrkan skiljer.
const RADER = [[8, 2], [8, 4], [9, 3], [12, 3], [12, 4]];
export const VILKA = [{ rader: [[8, 4], [8, 2]], ljud: 'olika' }, { rader: [[6, 3], [6, 2]], ljud: 'olika' }, { rader: RADER, ljud: 'olika' }, { rader: RADER, ljud: 'lika' }];
// Två eller tre i gruppen. ljud: 'olika', 'lika' eller 'umpa' (en bas på det starka slaget och ett ackord på de svaga).
export const GRUPP = [{ ljud: 'olika' }, { ljud: 'lika' }, { ljud: 'umpa' }];
// Spela starkt och svagt. slag = sekunder mellan slagen, inn = grupper där trummorna visar, fel = så många slag får bli fel.
export const SPELA = [
  { grupp: 2, slag: 0.7, inn: 2, lyser: true, tol: 0.2, fel: 1 },
  { grupp: 3, slag: 0.64, inn: 1, lyser: true, tol: 0.19, fel: 2 },
  { grupp: 4, slag: 0.56, inn: 1, lyser: true, tol: 0.18, fel: 2 },
];

const TRUMMA = 'tom', KLICK = 'tock';                            // trummans ljud (barnets egna slag) och pulsens klick
const steg = (lista, s) => lista[Math.max(0, Math.min(lista.length - 1, s))];
const mellan = ([a, b]) => Math.round((a + Math.random() * (b - a)) * 100) / 100;
// Väljer ur en lista, inte samma två gånger i rad (minnet ligger på övningsmotorn, om den finns).
const minne = new WeakMap();
function valj(lista, quiz, nyckel) {
  const m = quiz && typeof quiz === 'object' ? minne.get(quiz) || minne.set(quiz, {}).get(quiz) : {};
  const kvar = lista.filter((r) => String(r) !== m[nyckel]), r = pick(kvar.length ? kvar : lista); m[nyckel] = String(r); return r;
}

// ---------- Klocka och ljud ----------
const nu = klocka, efter = (t) => Math.max(0, t - nu()), trum = trumVid, ton = tonVid;
// Ljuden räknas fram innan något läggs i takt: trummorna en i taget, tonerna genast.
const varm = (...namn) => { if (A.context()) for (const x of namn) A.prepare([['d', x]]); };
// Ett starkt eller svagt slag. lagg = trum (plattans klocka) eller A.drum (ljudets klocka, när något bara ska lyssnas på).
// 'olika': bastrumma och virvel mot en lätt hi-hat. 'lika': samma trumma, starkt och svagt.
function slagljud(lagg, stark, when, ljud = 'olika') {
  if (ljud === 'lika') return lagg(TRUMMA, { when, vel: stark ? 1.25 : 0.45 });
  if (!stark) return lagg('hat', { when, vel: 0.55 });
  lagg('kick', { when, vel: 1.4 }); return lagg('snare', { when, vel: 0.8 });
}
// Um-pa och um-pa-pa: basen växlar mellan C och G, ackordet är C-dur.
const UMPA = { bas: [48, 43], ack: [64, 67, 72] };

// ---------- Bilder ----------
const STOR = '#f08a2c', LITEN = '#35b0a0', L3 = `stroke="${INK}" stroke-width="3"`;
const svg = (body) => `<svg class="ic" viewBox="0 0 100 70" aria-hidden="true">${body}</svg>`;
const kula = (x, y, r, farg) => `<g class="ta-sl"><circle cx="${x}" cy="${y}" r="${r}" fill="${farg}" ${L3}/><circle cx="${x - r * 0.32}" cy="${y - r * 0.34}" r="${r * 0.26}" fill="#fff" opacity=".7"/></g>`;
// Korten till pulsen eller rytmen: två rader om fyra pulsslag, tiden går från vänster till höger. Varje del som låter har
// klassen ta-sl, i den ordning trumman slår, så att bilden kan lysa i takt på möt-kortet och i facit.
const rad2 = (i, per) => [6 + ((i % per) + 0.5) * (88 / per), 20 + Math.floor(i / per) * 30];
export const pulsbild = () => svg(Array.from({ length: FRAS }, (_, i) => kula(...rad2(i, 4), 8.5, STOR)).join(''));
export const smabild = () => svg(Array.from({ length: FRAS * 2 }, (_, i) => kula(...rad2(i, 8), 4.3, LITEN)).join(''));
export const rytmbild = (mel) => svg(trumslag(mel, 'rytm').map((p, i) => { const len = mel[i][1], x = 6 + (p % 4) * 22, y = 12 + Math.floor(p / 4) * 30; return `<rect class="ta-sl" x="${x + 1.5}" y="${y}" width="${len * 22 - 3}" height="16" rx="5" fill="${len < 1 ? '#7cc4ff' : '#3f7fe8'}" ${L3}/>`; }).join(''));
// En grupp: en stor kula (det starka slaget) följd av en eller två små.
export const gruppbild = (n) => svg((n === 2 ? [34, 70] : [22, 54, 80]).map((x, i) => kula(x, 35, i ? 8 : 16, i ? LITEN : STOR)).join(''));
// Skylten vid trumman: en stor kula = slå stora slag, två (eller tre) små = slå små slag.
const lagerbild = (lager, dela) => svg(lager === 'stor' ? kula(50, 35, 24, STOR) : Array.from({ length: dela }, (_, i) => kula(50 + (i - (dela - 1) / 2) * 27, 35, 10.5, LITEN)).join(''));

// ---------- Ytans delar ----------
const blixt = (nod, cls) => { nod.classList.remove(cls); void nod.offsetWidth; nod.classList.add(cls); };      // startar om en kort animation
const lys = (quiz, nod, at, sek = 0.17) => { if (!nod) return; vid(quiz, () => nod.classList.add('ta-nu'), at); vid(quiz, () => nod.classList.remove('ta-nu'), at + sek); };
const narmast = (tider, t) => tider.reduce((b, x, i) => (Math.abs(x - t) < Math.abs(tider[b] - t) ? i : b), 0);
// En platta att slå på. slar = den blinkar (den spelar själv), ner = barnets slag, peka = här ska du trycka.
function platta(cls = '', namn = 'ta_trumma') {
  const b = el('button', 'ta-platta ' + cls, '<span class="ta-skinn"></span>'); b.type = 'button'; b.setAttribute('aria-label', T(namn));
  return { el: b, slar: () => blixt(b, 'slar'), ner: () => blixt(b, 'ner'), peka: (on) => b.classList.toggle('tapme', on) };
}
// Kulraden: tiden går från vänster till höger över n platser. Överst kulorna (stora och små slag), under dem barnets egna
// slag som streck. En ring rullar längs raden när den lyser. zon färgar en del av raden (lyssna, stora slag, små slag).
function remsa(n, off = 0.5) {
  const box = el('div', 'ta-remsa'), mal = el('div', 'ta-rad ta-mal'), du = el('div', 'ta-rad ta-du'), ring = el('i', 'ta-ring dold'); box.append(mal, du); mal.appendChild(ring);
  const x = (p) => Math.max(0, Math.min(100, ((p + off) / n) * 100)) + '%';
  return { el: box, x,
    zon(fran, till, cls) { const z = el('span', 'ta-zon ' + cls); z.style.left = (fran / n) * 100 + '%'; z.style.width = ((till - fran) / n) * 100 + '%'; mal.insertBefore(z, mal.firstChild); return z; },
    kula(p, cls = '') { const d = el('i', 'ta-kula ' + cls); d.style.left = x(p); mal.appendChild(d); return d; },
    streck(p) { const d = el('i', 'ta-streck'); d.style.left = x(p); du.appendChild(d); return d; },
    tomDu() { du.innerHTML = ''; },
    // Ringen rullar från första platsen till plats p på sek sekunder, med början vid tiden t0. visa = false gömmer den.
    lop(L, visa, t0, p, sek) { ring.classList.toggle('dold', !visa); ring.style.transition = 'none'; ring.style.left = x(0); if (visa) L(() => { ring.style.transition = `left ${sek}s linear`; ring.style.left = x(p); }, efter(t0)); } };
}
// Det som uppgifterna i takt delar: rundan startas, döms och går om. o = { rot, langd (sekunder från rundans start till
// domen), lagg(t0) lägger ut ljud och ljus, robot(t0) slår rätt, slut() när rundan är över, bedom(t0, slag) ger { ok, andel },
// visa(r) ritar domen, facit() spelar det rätta och svarar med sekunder, minst = tryck som räcker på möt-kortet }.
// Första missade rundan är gratis och går om med lysande kulrad (o.stod). Andra gången är det fel svar med facit.
// Möt-kortet bedöms inte, och efter tre varv går det vidare av sig självt. En vakt dömer om rundans timrar har försvunnit.
// Sitter ytan kvar och syns? En yta som bara är gömd (trådvyn stänger så) ska inte dömas eller starta nya rundor.
const syns = (e) => e.isConnected && !(typeof e.closest === 'function' && e.closest('[hidden]'));
function driv(task, ui, o) {
  const L = (fn, s) => ui.quiz.later(fn, s); let slag = [], t0 = 0, fel = 0, varv = 0, igang = false, robot = false, vakt = 0;
  o.stod = !!(task.lyser || task.guide);
  const runda = (forst) => {
    if (!forst) ui.quiz.stop();                                  // första gången läser rösten fortfarande frågan
    slag = []; igang = true; const nr = ++varv; t0 = nyRunda(0.45);
    pulsVid(ui, task.bpm, t0); o.lagg(t0); if (robot) o.robot(t0);
    const klart = efter(t0 + o.langd); L(dom, klart);
    clearTimeout(vakt); vakt = setTimeout(() => { if (igang && nr === varv && !task.done && syns(o.rot)) dom(); }, (klart + 1.2) * 1000);
  };
  const dom = () => {
    if (!igang) return; igang = false; clearTimeout(vakt); if (ui.pulse) ui.pulse(0); o.slut();
    if (task.guide) { if (slag.length >= (o.minst || 3) || varv >= 3) return ui.finish({ meet: true }); L(() => runda(), 0.9); return; }
    const r = o.bedom(t0, slag); o.visa(r);
    if (r.ok) return ui.finish({ right: true });
    if (++fel === 1) { ui.slip(); o.stod = true; L(() => runda(), 1.8); return; }
    ui.finish({ right: false, part: r.andel }, o.facit());
  };
  ui.listen(() => runda()); L(() => runda(true), ui.lead);
  task.auto = () => { robot = true; if (igang) o.robot(t0); };
  return { slag: (x) => (igang ? (slag.push(x), true) : false), t0: () => t0, igang: () => igang, varv: () => varv };
}

// ---------- Texter ----------
addText({
  sv: { ta_trumma: 'Trumma', ta_stark: 'Starkt slag', ta_svag: 'Svagt slag', ta_klar: 'Klar',
    q_ta_storsma: 'Slå som bilden visar', q_ta_slastora: 'Slå de stora slagen', q_ta_slasma: 'Slå de små slagen', q_ta_gung: 'Tre små på varje stort',
    q_ta_pulsrytm: 'Pulsen eller rytmen?', q_ta_ettan: 'Slå på det starka slaget', q_ta_vilka: 'Vilka slag var starka?', q_ta_grupp: 'Två eller tre i gruppen?', q_ta_spela: 'Spela starkt och svagt',
    m_ta_stora: 'Stora slag: långsamma', m_ta_sma: 'Små slag: dubbelt så fort', m_ta_pulsen: 'Trumman spelar pulsen', m_ta_rytmen: 'Trumman spelar rytmen',
    m_ta_starkt: 'Slå bara på det starka', m_ta_tvagrupp: 'Två i gruppen', m_ta_tregrupp: 'Tre i gruppen', m_ta_vilka: 'Gör de starka slagen stora', m_ta_spela: 'Stor platta på det starka' },
  en: { ta_trumma: 'Drum', ta_stark: 'Strong beat', ta_svag: 'Weak beat', ta_klar: 'Done',
    q_ta_storsma: 'Tap what the picture shows', q_ta_slastora: 'Tap the big beats', q_ta_slasma: 'Tap the small beats', q_ta_gung: 'Three small on each big',
    q_ta_pulsrytm: 'The beat or the rhythm?', q_ta_ettan: 'Tap on the strong beat', q_ta_vilka: 'Which beats were strong?', q_ta_grupp: 'Two or three in the group?', q_ta_spela: 'Play strong and weak',
    m_ta_stora: 'Big beats: slow', m_ta_sma: 'Small beats: twice as fast', m_ta_pulsen: 'The drum plays the beat', m_ta_rytmen: 'The drum plays the rhythm',
    m_ta_starkt: 'Tap only on the strong', m_ta_tvagrupp: 'Two in the group', m_ta_tregrupp: 'Three in the group', m_ta_vilka: 'Make the strong beats big', m_ta_spela: 'Big pad on the strong beat' },
});

// ---------- Stora eller små slag ----------
// Musiken går: basen och bastrumman på de stora slagen, en liten melodi på de små. Skylten visar vad som ska slås (en stor
// kula eller små kulor) och kulraden visar rundan: först visar trumman själv, sedan slår barnet. När lagret byter ringer
// en koskälla på sista lilla slaget före bytet, och skylten byter bild ett halvt stort slag i förväg.
addSort('ta_storsma', {
  label: 'Stora eller små slag', max: STORSMA.length - 1, weight: 2, meets: ['ta_stora'], meetAt: (s) => (s === 1 ? 'ta_sma' : null), range: [[60, 76]],
  make(s) {
    const p = steg(STORSMA, s), delar = p.delar || pick([['stor', 'sma'], ['sma', 'stor']]), dela = p.dela || 2, stor = mellan(p.stor);
    return { stor, bpm: Math.round(60 / stor), dela, plan: lagerPlan({ delar, dela, inn: p.inn, antal: p.antal }), lyser: !!p.lyser, tol: p.tol, extra: delar.length > 1 ? 2 : 1, notes: SLINGA[dela],
      prompt: dela === 3 ? 'q_ta_gung' : delar.length > 1 ? 'q_ta_storsma' : delar[0] === 'stor' ? 'q_ta_slastora' : 'q_ta_slasma' };
  },
  meet(task, key) { task.stor = 0.92; task.bpm = 65; task.dela = 2; task.plan = lagerPlan({ delar: [key === 'ta_sma' ? 'sma' : 'stor'], inn: 2, antal: 4 }); task.lyser = true; task.extra = 1; task.notes = SLINGA[2]; },
  render(task, ui) {
    const L = (fn, s) => ui.quiz.later(fn, s), B = task.stor, P = task.plan, sm = B / P.dela, n = P.stora, kl = (lager) => (lager === 'stor' ? 'stor' : 'liten');
    const rot = el('div', 'ta ta-takt ta-storsma'), rem = remsa(n, 0.25), nere = el('div', 'ta-nere'), skylt = el('div', 'ta-skylt'), pad = platta(); nere.append(skylt, pad.el); rot.append(rem.el, nere); ui.el.appendChild(rot);
    rem.zon(0, P.inn.stora, 'in'); P.seg.forEach((s) => rem.zon(s.fran, s.fran + s.stora, s.lager));
    const inK = P.inn.mal.map((p) => rem.kula(p, kl(P.inn.lager) + ' in')), K = P.seg.flatMap((s) => s.mal.map((p) => rem.kula(p, kl(s.lager)))), malP = P.seg.flatMap((s) => s.mal);
    const visaSkylt = (lager, pop) => { skylt.innerHTML = lagerbild(lager, P.dela); skylt.dataset.lager = lager; if (pop) blixt(skylt, 'byt'); };
    const sista = P.seg[P.seg.length - 1], mel = SLINGA[P.dela]; let sist = 0;
    visaSkylt(P.seg[0].lager); varm('kick', 'cowbell', TRUMMA); A.warm('keys', mel); A.warm('bass', BAS);
    // Ett litet slag i musiken: melodin alltid, och på de stora slagen också basen och bastrumman.
    const musik = (k, t) => { const stort = k % P.dela === 0; if (stort) { trum('kick', { when: t, vel: 0.9 }); ton('bass', BAS[(k / P.dela) % BAS.length], { when: t, dur: B * 0.92, vel: 0.9 }); } ton('keys', mel[k % mel.length], { when: t, dur: sm * 0.95, vel: stort ? 0.7 : 0.5 }); };
    const o = { rot, minst: 3, langd: sista.mal[sista.mal.length - 1] * B + (sista.lager === 'stor' ? B : sm) * 0.6,
      lagg(t0) {
        rem.tomDu(); rot.classList.remove('tur'); K.forEach((k) => k.classList.remove('traff', 'miss')); visaSkylt(P.seg[0].lager);
        for (let k = 0; k < n * P.dela; k++) { const t = t0 + k * sm; L(() => musik(k, t), efter(t - 0.25)); }
        // Först visar trumman själv: den slår och blinkar på det lager som barnet ska börja med.
        P.inn.mal.forEach((p, i) => { const t = t0 + p * B; L(() => trum(TRUMMA, { when: t, vel: 0.8 }), efter(t - 0.25)); synk(ui.quiz, () => { pad.slar(); blixt(inK[i], 'nu'); }, efter(t)); });
        L(() => rot.classList.add('tur'), efter(t0 + (P.inn.stora - 0.5) * B));
        P.seg.forEach((s, j) => { if (!j) return; const byt = t0 + s.fran * B; L(() => trum('cowbell', { when: byt - sm, vel: 0.8 }), efter(byt - sm - 0.25)); L(() => visaSkylt(s.lager, true), efter(byt - B / 2)); });
        malP.forEach((p, i) => L(() => {
          if (o.stod || !ljudGar()) { blixt(K[i], 'nu'); if (task.guide) pad.slar(); }      // utan ljud lyser raden alltid
          if (ui.progress) ui.progress((i + 1) / malP.length);
        }, efter(t0 + p * B)));
        rem.lop(L, o.stod, t0, n - 0.3, (n - 0.3) * B);
      },
      robot(t0) { malP.forEach((p) => { const t = t0 + p * B; if (t - nu() > 0.03) L(() => pad.el.click(), efter(t)); }); },
      slut() { rot.classList.remove('tur'); },
      bedom: (t0, slag) => bedomLager(P.seg.map((s) => ({ mal: s.mal.map((p) => t0 + p * B) })), slag, { tol: task.tol, extra: task.extra }),
      visa(r) { K.forEach((k, i) => { k.classList.remove('traff', 'miss'); k.classList.add(r.hit[i] ? 'traff' : 'miss'); }); },
      // Facit: två stora slag av varje lager, där trumman slår själv.
      facit() {
        const t1 = nyRunda(0.5); let fran = 0;
        P.seg.forEach((s) => {
          const f = fran; L(() => visaSkylt(s.lager, true), Math.max(0, efter(t1 + f * B) - 0.1));
          for (let k = 0; k < 2 * P.dela; k++) { const t = t1 + f * B + k * sm; musik(k, t); if (s.lager === 'sma' || k % P.dela === 0) { trum(TRUMMA, { when: t, vel: 0.9 }); synk(ui.quiz, () => pad.slar(), efter(t)); } }
          fran += 2;
        });
        return 0.5 + fran * B;
      } };
    const d = driv(task, ui, o);
    tap(pad.el, (e) => {
      if (task.done) return;
      const t = tryckTid(e); pad.ner(); trum(TRUMMA);             // trumman svarar alltid på ett tryck
      if (t - sist < 0.06 || !d.slag(t)) return; sist = t;       // ett studsande finger räknas inte två gånger
      const p = (t - d.t0()) / B, i = narmast(malP, p); rem.streck(p); if (Math.abs(malP[i] - p) * B <= 0.14) K[i].classList.add('traff');
    });
  },
});

// ---------- Pulsen eller rytmen ----------
// Ritas som vanliga kort. En melodi spelas och en trumma spelar med: jämna slag (pulsen), ett slag per ton (rytmen) eller
// dubbelt så fort som pulsen (små slag). På första steget hörs melodin först ensam och sedan trumman ensam.
// På möt-kortet och i facit hörs melodi och trumma tillsammans, och bilden lyser när trumman slår.
function spelaMel(t, slow, quiz, cards) {
  const facit = !cards && !t.meet, visa = t.meet ? (cards && cards[0]) || quiz.facit : cards ? null : quiz.facit, ib = t.slag * (slow ? 1.25 : 1);
  A.warm('keys', t.mel.map((x) => x[0])); A.drum(TRUMMA, { when: A.now(), vel: 0.001 });
  const t0 = A.now() + 0.06, start = t.forst && !facit ? (FRAS + 1) * ib : 0;      // start = när trumman börjar (efter melodin, eller med den)
  let p0 = 0; for (const [m, len] of t.mel) { A.note('keys', m, { when: t0 + p0 * ib, dur: len * ib * 0.92, vel: 0.8 }); p0 += len; }
  const delar = visa ? [...visa.querySelectorAll('.ta-sl')] : [];
  trumslag(t.mel, t.vad).forEach((p, i) => { A.drum(TRUMMA, { when: t0 + start + p * ib, vel: 1 }); lys(quiz, delar[i], 0.06 + start + p * ib); });
  return 0.06 + start + FRAS * ib + 0.2;
}
const KORT = { puls: () => pulsbild(), rytm: (mel) => rytmbild(mel), sma: () => smabild() };
addSort('ta_pulsrytm', {
  label: 'Pulsen eller rytmen', max: PULSRYTM.length - 1, weight: (s) => (s === 0 ? 2 : 1), meets: ['ta_pulsen', 'ta_rytmen'], range: [[60, 69]],
  make(s, quiz) {
    const p = steg(PULSRYTM, s), namn = valj(p.mel, quiz, 'mel'), mel = MELODIER[namn], vad = pick(p.val);
    const t = { notes: mel.map((x) => x[0]), melodi: namn, mel, vad, slag: 0.55, forst: !!p.forst, answer: vad, opts: p.val.map((v) => ({ id: v, html: KORT[v](mel) })) };
    t.len = (k) => (t.forst ? 2 * FRAS + 1 : FRAS) * t.slag * (k > 1 ? 1.25 : 1) + 0.26; t.sound = (slow, q, cards) => spelaMel(t, slow, q, cards); return t;
  },
  meet(t, key) {
    t.vad = key === 'ta_rytmen' ? 'rytm' : 'puls'; t.melodi = 'ringer'; t.mel = MELODIER.ringer; t.notes = t.mel.map((x) => x[0]); t.forst = false; t.answer = t.vad; t.opts = [{ id: t.vad, html: KORT[t.vad](t.mel) }];
    t.len = (k) => FRAS * t.slag * (k > 1 ? 1.25 : 1) + 0.26; t.sound = (slow, q, cards) => spelaMel(t, slow, q, cards);
  },
});

// ---------- Slå på det starka slaget ----------
// Trumman går: STARK svag svag svag. Kulraden visar grupperna (stor kula, små kulor). De två första grupperna lyssnar man
// på, och den stora trumman blinkar på det starka slaget. Sedan slår barnet bara på det starka slaget. I fyrgruppen är
// bara ettan stark och de tre andra slagen är lika, så att gruppen inte hörs som två plus två.
addSort('ta_ettan', {
  label: 'Slå på det starka slaget', max: ETTAN.length - 1, weight: 2, meets: ['ta_starkt'],
  make(s) { const p = steg(ETTAN, s), grupp = pick(p.grupp), g = GRUPPTAKT[grupp]; return { grupp, slag: g.slag, bpm: Math.round(60 / g.slag), inn: 2, antal: g.antal, lyser: !!p.lyser, tol: p.tol }; },
  meet(task) { task.grupp = 4; task.slag = GRUPPTAKT[4].slag; task.bpm = Math.round(60 / task.slag); task.inn = 1; task.antal = 2; task.lyser = true; },
  render(task, ui) {
    const L = (fn, s) => ui.quiz.later(fn, s), g = task.grupp, ib = task.slag, N = (task.inn + task.antal) * g, forst = task.inn * g, stark = (i) => i % g === 0;
    const rot = el('div', 'ta ta-takt ta-ettan'), rem = remsa(N), pad = platta('ta-ensam'); rot.append(rem.el, pad.el); ui.el.appendChild(rot);
    rem.zon(0, forst, 'in');
    const K = Array.from({ length: N }, (_, i) => rem.kula(i, (stark(i) ? 'stor' : 'liten') + (i < forst ? ' in' : ''))), starka = Array.from({ length: task.antal }, (_, j) => forst + j * g); let sist = 0;
    varm('kick', 'snare', 'hat', TRUMMA);
    const o = { rot, minst: 2, langd: (N - 1) * ib + ib * 0.6,
      lagg(t0) {
        rem.tomDu(); rot.classList.remove('tur'); K.forEach((k) => k.classList.remove('traff', 'miss'));
        for (let i = 0; i < N; i++) {
          const t = t0 + i * ib;
          L(() => slagljud(trum, stark(i), t), efter(t - 0.25));
          L(() => {
            if (o.stod || i < forst || !ljudGar()) blixt(K[i], 'nu');                     // de två första grupperna lyser alltid, och alla när ljudet inte går
            if (stark(i) && (i < forst || task.guide)) pad.slar();
            if (i === forst - 1) rot.classList.add('tur');
            if (i >= forst && stark(i) && ui.progress) ui.progress(((i - forst) / g + 1) / task.antal);
          }, efter(t));
        }
        rem.lop(L, o.stod, t0, N - 0.5, (N - 0.5) * ib);
      },
      robot(t0) { starka.forEach((i) => { const t = t0 + i * ib; if (t - nu() > 0.03) L(() => pad.el.click(), efter(t)); }); },
      slut() { rot.classList.remove('tur'); },
      bedom: (t0, slag) => bedomEttan(Array.from({ length: N - forst }, (_, k) => t0 + (forst + k) * ib), Array.from({ length: N - forst }, (_, k) => stark(k)), slag, { tol: task.tol }),
      visa(r) { starka.forEach((i) => { K[i].classList.remove('traff', 'miss'); K[i].classList.add(r.hit[i - forst] ? 'traff' : 'miss'); }); },
      // Facit: två grupper till, där trumman själv slår på det starka slaget.
      facit() { const t1 = nyRunda(0.5); for (let i = 0; i < 2 * g; i++) { const t = t1 + i * ib; slagljud(trum, stark(i), t); if (stark(i)) trum(TRUMMA, { when: t, vel: 0.9 }); synk(ui.quiz, () => { blixt(K[i], 'nu'); if (stark(i)) pad.slar(); }, efter(t)); } return 0.5 + 2 * g * ib; } };
    const d = driv(task, ui, o);
    tap(pad.el, (e) => {
      if (task.done) return;
      const t = tryckTid(e); pad.ner(); trum(TRUMMA);             // trumman svarar alltid på ett tryck
      if (t - sist < 0.06 || !d.slag(t)) return; sist = t;
      const p = (t - d.t0()) / ib, i = Math.round(p); rem.streck(p); if (i >= forst && i < N && stark(i) && Math.abs(p - i) * ib <= 0.14) K[i].classList.add('traff');
    });
  },
});

// ---------- Vilka slag var starka ----------
// Inte i takt. Trumman spelar raden med betoningar och kulorna blinkar alla lika. Sedan trycker barnet på de kulor som var
// starka (de blir stora, och låter som de ser ut) och trycker på bocken. Första kulan är alltid stark och redan stor: där
// börjar man. Första felet är gratis och raden hörs långsamt igen. Rätt svar: ett streck före varje stor kula.
addSort('ta_vilka', {
  label: 'Vilka slag var starka', max: VILKA.length - 1, weight: 2, meets: ['ta_vilka'],
  make(s, quiz) { const p = steg(VILKA, s), [n, grupp] = valj(p.rader, quiz, 'vilka'); return { n, grupp, stark: Array.from({ length: n }, (_, i) => i % grupp === 0), gap: 0.42, ljud: p.ljud }; },
  meet(task) { task.n = 8; task.grupp = 4; task.stark = Array.from({ length: 8 }, (_, i) => i % 4 === 0); task.gap = 0.46; task.ljud = 'olika'; },
  render(task, ui) {
    const L = (fn, s) => ui.quiz.later(fn, s), rot = el('div', 'ta ta-vilka vanta'), rad = el('div', 'ta-platser'), klar = el('button', 'ta-klar', '✓'); klar.type = 'button'; klar.setAttribute('aria-label', T('ta_klar'));
    const egen = task.stark.map((_, i) => i === 0), P = egen.map((v, i) => { const b = el('button', 'ta-plats' + (i ? '' : ' fast'), '<i class="ta-boll"></i>'); b.type = 'button'; b.classList.toggle('stor', v); rad.appendChild(b); return b; });
    rot.append(rad, klar); ui.el.appendChild(rot);
    let oppen = false, fel = 0, robot = false;
    varm('kick', 'snare', 'hat', TRUMMA);
    const lasa = (on) => { oppen = !on; rot.classList.toggle('vanta', on); };
    const fragan = () => egen.findIndex((v, k) => v !== task.stark[k]);
    const peka = () => { if (!task.guide) return; const i = oppen ? fragan() : -2; P.forEach((b, k) => b.classList.toggle('tapme', k === i)); klar.classList.toggle('tapme', i === -1); };
    // Spelar raden med betoningarna i styrka. Kulorna blinkar alla lika, om inte svaret redan syns (stora = true).
    const spela = (styrka, slow, stora) => {
      const gap = task.gap * (slow ? 1.45 : 1), t0 = nyRunda(0.15);
      styrka.forEach((s, i) => { const t = t0 + i * gap; slagljud(trum, s, t, task.ljud); synk(ui.quiz, () => blixt(P[i], stora && s ? 'nustark' : 'nu'), efter(t)); });
      return 0.15 + (styrka.length - 1) * gap + 0.45;
    };
    const robotsteg = () => { if (task.done || !oppen) return; const i = fragan(); (i < 0 ? klar : P[i]).click(); if (i >= 0) L(robotsteg, 0.25); };
    const oppna = () => { if (task.done) return; lasa(false); peka(); if (robot) L(robotsteg, 0.2); };
    // Lyssna igen: stop släcker alla väntande tider, också den som öppnar raden. Därför läggs öppningen om här.
    const lyssna = (slow, forst) => { if (!forst) ui.quiz.stop(); lasa(true); peka(); const s = spela(task.stark, slow); ui.sounding(s); L(oppna, s); };
    const senast = [];                                         // när varje kula senast byttes: ett dubbeltryck ska inte byta tillbaka
    P.forEach((b, i) => tap(b, () => {
      if (task.done || !oppen || i === 0 || (task.guide && !b.classList.contains('tapme'))) return;
      const nu = klocka(); if (nu - (senast[i] || -1) < 0.25) return; senast[i] = nu;
      egen[i] = !egen[i]; b.classList.toggle('stor', egen[i]); blixt(b, 'bytt'); slagljud(trum, egen[i], undefined, task.ljud); peka();      // kulan låter som den ser ut
      if (ui.progress) ui.progress(0.5);
    }));
    tap(klar, () => {
      if (task.done || !oppen || (task.guide && !klar.classList.contains('tapme'))) return;
      ui.quiz.stop(); ui.sounding(0); klar.classList.remove('tapme'); lasa(true);
      const streck = (ratt) => { if (ratt) rot.classList.add('klart'); P.forEach((b, k) => b.classList.toggle('streck', task.stark[k])); };
      if (fragan() < 0) { streck(true); return ui.finish(task.guide ? { meet: true } : { right: true }, spela(task.stark, false, true)); }
      if (++fel === 1) { ui.slip(); L(() => lyssna(true), 0.7); return; }      // en gång till, långsamt. Det barnet har satt står kvar
      // Facit: kulorna visar det rätta (de som ändras får en röd ram), strecken ritas och raden hörs långsamt.
      // Andelen räknas på det barnet själv har satt: rätt satta starka slag minus fel satta. Den som bara trycker på bocken får noll.
      const satta = egen.filter((v, k) => k > 0 && v && task.stark[k]).length, felsatta = egen.filter((v, k) => k > 0 && v && !task.stark[k]).length;
      const andel = Math.max(0, satta - felsatta) / Math.max(1, task.stark.filter((v, k) => k > 0 && v).length);
      P.forEach((b, k) => { if (egen[k] !== task.stark[k]) b.classList.add('rattad'); b.classList.toggle('stor', task.stark[k]); }); streck();
      ui.finish({ right: false, part: andel }, spela(task.stark, true, true));
    });
    ui.listen((slow) => lyssna(slow)); L(() => lyssna(false, true), ui.lead);
    task.auto = () => { robot = true; if (oppen) robotsteg(); };
  },
});

// ---------- Två eller tre i gruppen ----------
// Ritas som vanliga kort. Trumman spelar STARK svag (svag) om och om igen. Korten är bilden av en grupp: en stor kula
// följd av en eller två små. På möt-kortet och i facit lyser kulorna i takt.
function spelaGrupp(t, slow, quiz, cards) {
  const visa = t.meet ? (cards && cards[0]) || quiz.facit : cards ? null : quiz.facit, delar = visa ? [...visa.querySelectorAll('.ta-sl')] : [], ib = t.slag * (slow ? 1.3 : 1), n = t.grupp * t.antal;
  if (t.ljud === 'umpa') { A.warm('bass', UMPA.bas); A.warm('keys', UMPA.ack); } else for (const d of t.ljud === 'lika' ? [TRUMMA] : ['kick', 'snare', 'hat']) A.drum(d, { when: A.now(), vel: 0.001 });
  const t0 = A.now() + 0.06;
  for (let i = 0; i < n; i++) {
    const w = t0 + i * ib, stark = i % t.grupp === 0;
    if (t.ljud !== 'umpa') slagljud(A.drum, stark, w, t.ljud);
    else if (stark) A.note('bass', UMPA.bas[Math.floor(i / t.grupp) % 2], { when: w, dur: ib * 0.95, vel: 1 });
    else A.chord('keys', UMPA.ack, { when: w, dur: ib * 0.6, vel: 0.6 });
    lys(quiz, delar[i % t.grupp], 0.06 + i * ib);
  }
  return 0.06 + (n - 1) * ib + 0.5;
}
const gruppkort = (t) => { t.len = (k) => (t.grupp * t.antal - 1) * t.slag * (k > 1 ? 1.3 : 1) + 0.56; t.sound = (slow, q, cards) => spelaGrupp(t, slow, q, cards); return t; };
addSort('ta_grupp', {
  label: 'Två eller tre i gruppen', max: GRUPP.length - 1, weight: 2, meets: ['ta_tvagrupp', 'ta_tregrupp'], range: [[64, 72]],
  make(s) { const grupp = pick([2, 3]); return gruppkort({ notes: [], grupp, antal: grupp === 2 ? pick([5, 6]) : pick([4, 5]), slag: 0.4, ljud: steg(GRUPP, s).ljud, answer: String(grupp), opts: [2, 3].map((n) => ({ id: String(n), html: gruppbild(n) })) }); },
  meet(t, key) { t.grupp = key === 'ta_tregrupp' ? 3 : 2; t.antal = t.grupp === 2 ? 5 : 4; t.slag = 0.44; t.ljud = 'olika'; t.answer = String(t.grupp); t.opts = [{ id: t.answer, html: gruppbild(t.grupp) }]; gruppkort(t); },
});

// ---------- Spela starkt och svagt ----------
// Två plattor: en stor (bastrumma, det starka slaget) och en liten (hi-hat, de svaga). Pulsen klickar jämnt, och det är
// barnet som gör betoningen. Först visar plattorna själva en eller två grupper, sedan spelar barnet fyra grupper.
// Kulraden visar gruppen och vilket slag som är på tur. Båda plattorna svarar alltid på ett tryck.
addSort('ta_spela', {
  label: 'Spela starkt och svagt', max: SPELA.length - 1, weight: 2, meets: ['ta_spela'],
  make(s) { const p = steg(SPELA, s); return { grupp: p.grupp, slag: p.slag, bpm: Math.round(60 / p.slag), inn: p.inn, antal: 4, lyser: p.lyser, tol: p.tol, fel: p.fel }; },
  meet(task) { Object.assign(task, { grupp: 2, slag: 0.72, bpm: 83, inn: 1, antal: 3, lyser: true }); },
  render(task, ui) {
    const L = (fn, s) => ui.quiz.later(fn, s), g = task.grupp, ib = task.slag, N = (task.inn + task.antal) * g, forst = task.inn * g, stark = (i) => i % g === 0;
    const rot = el('div', 'ta ta-takt ta-spela'), rem = remsa(N), nere = el('div', 'ta-nere'), stor = platta('ta-stor', 'ta_stark'), liten = platta('ta-liten', 'ta_svag'); nere.append(stor.el, liten.el); rot.append(rem.el, nere); ui.el.appendChild(rot);
    rem.zon(0, forst, 'in');
    const K = Array.from({ length: N }, (_, i) => rem.kula(i, (stark(i) ? 'stor' : 'liten') + (i < forst ? ' in' : ''))), sist = { true: 0, false: 0 };
    const ljud = (st, when, vel = 1) => trum(st ? 'kick' : 'hat', { when, vel: (st ? 1.2 : 0.9) * vel }), peka = (i) => { stor.peka(i >= 0 && stark(i)); liten.peka(i >= 0 && !stark(i)); };
    varm(KLICK, 'kick', 'hat');
    const o = { rot, minst: 3, langd: (N - 1) * ib + ib * 0.6,
      lagg(t0) {
        rem.tomDu(); rot.classList.remove('tur'); peka(-1); K.forEach((k) => k.classList.remove('traff', 'miss'));
        for (let i = 0; i < N; i++) {
          const t = t0 + i * ib;
          L(() => { trum(KLICK, { when: t, vel: 1.3 }); if (i < forst) ljud(stark(i), t); }, efter(t - 0.25));
          L(() => {
            if (o.stod || i < forst || !ljudGar()) blixt(K[i], 'nu');
            if (i < forst) (stark(i) ? stor : liten).slar();     // först visar plattorna själva
            if (i === forst - 1) rot.classList.add('tur');
            if (task.guide && i >= forst) peka(i);               // på möt-kortet lyser plattan som är på tur
            if (i >= forst && ui.progress) ui.progress((i - forst + 1) / (N - forst));
          }, efter(t));
        }
        rem.lop(L, o.stod, t0, N - 0.5, (N - 0.5) * ib);
      },
      robot(t0) { for (let i = forst; i < N; i++) { const t = t0 + i * ib; if (t - nu() > 0.03) L(() => (stark(i) ? stor : liten).el.click(), efter(t)); } },
      slut() { rot.classList.remove('tur'); peka(-1); },
      bedom: (t0, slag) => bedomSpela(Array.from({ length: N - forst }, (_, k) => ({ t: t0 + (forst + k) * ib, stark: stark(k) })), slag, { tol: task.tol, fel: task.fel }),
      visa(r) { for (let i = forst; i < N; i++) { K[i].classList.remove('traff', 'miss'); K[i].classList.add(r.ratt[i - forst] ? 'traff' : 'miss'); } },
      // Facit: två grupper där plattorna spelar själva.
      facit() { const t1 = nyRunda(0.5); for (let i = 0; i < 2 * g; i++) { const t = t1 + i * ib; trum(KLICK, { when: t, vel: 1.3 }); ljud(stark(i), t); synk(ui.quiz, () => { blixt(K[i], 'nu'); (stark(i) ? stor : liten).slar(); }, efter(t)); } return 0.5 + 2 * g * ib; } };
    const d = driv(task, ui, o);
    for (const [pl, st] of [[stor, true], [liten, false]]) tap(pl.el, (e) => {
      if (task.done) return;
      const t = tryckTid(e); pl.ner(); ljud(st);                  // plattan svarar alltid på ett tryck
      if (t - sist[st] < 0.06 || !d.slag({ t, stor: st })) return; sist[st] = t;
      const p = (t - d.t0()) / ib, i = Math.round(p); rem.streck(p).classList.toggle('stor', st); if (i >= forst && i < N && stark(i) === st && Math.abs(p - i) * ib <= 0.14) K[i].classList.add('traff');
    });
  },
});

// ---------- Tråden ----------
// Trappan: först lagren i kroppen (stora slag, små slag, byta), sedan pulsen mot rytmen, sedan det starka slaget: slå på
// det, hör gruppen, lägg den i bild och spela den själv. Två eller tre i gruppen kommer sent (från sju år). mot = ett möt-kort.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'slag', namn: 'Slag: stora och små, starka och svaga', om: 'Höra att pulsen har lager: stora slag och små slag till samma musik, pulsen mot rytmen, och grupper med ett starkt slag först.', steg: [
  R('ta_storsma', 0, 'Musiken går och trumman blinkar på de stora, långsamma slagen. Slå med där den blinkar.', 'stora slag: de långsamma slagen i musiken', 5, 'ta_stora'),
  R('ta_storsma', 0, 'Trumman visar fyra stora slag. Slå sedan fyra stora slag till musiken. Kulraden lyser.', '', 5),
  R('ta_storsma', 1, 'Samma musik, men nu blinkar trumman på de små slagen, dubbelt så fort. Slå med.', 'små slag: två på varje stort slag', 5, 'ta_sma'),
  R('ta_storsma', 1, 'Trumman visar fyra små slag. Slå sedan åtta små slag till musiken. Kulraden lyser.', '', 5),
  R('ta_pulsrytm', 0, 'En melodi hörs och trumman slår jämna slag hela tiden. Bilden lyser i takt. Tryck på den.', 'pulsen: jämna slag under musiken', 6, 'ta_pulsen'),
  R('ta_pulsrytm', 0, 'Samma melodi, och nu slår trumman ett slag för varje ton. Bilden lyser i takt. Tryck på den.', 'rytmen: långa och korta slag som melodin', 6, 'ta_rytmen'),
  R('ta_pulsrytm', 0, 'Först hörs melodin ensam, sedan trumman ensam. Spelade trumman pulsen eller melodins rytm?', '', 6),
  R('ta_storsma', 2, 'Först fyra stora slag, sedan ringer en klocka och bilden byter: åtta små slag. Kulraden lyser.', 'byta från stora till små slag', 6),
  R('ta_ettan', 0, 'Trumman går stark, svag, svag, svag. Den stora trumman blinkar på det starka slaget. Slå bara där.', 'ett slag i gruppen är starkt', 6, 'ta_starkt'),
  R('ta_ettan', 0, 'Grupper om fyra. Lyssna på två grupper och slå sedan bara på det starka slaget i fyra grupper. Kulraden lyser.', '', 6),
  R('ta_pulsrytm', 1, 'Melodin och trumman hörs samtidigt. Spelar trumman pulsen eller rytmen?', 'höra trumman genom melodin', 6),
  R('ta_storsma', 3, 'Först åtta små slag, sedan fyra stora. Det är svårare att bromsa än att öka. Kulraden lyser.', 'byta från små till stora slag', 6),
  R('ta_ettan', 1, 'Grupper om två: stark, svag. Slå bara på det starka slaget i sex grupper.', 'det starka slaget kommer vartannat slag', 6),
  R('ta_storsma', 4, 'Stora och små slag efter bilden, i någon ordning. Kulraden lyser inte längre: slagen måste höras.', 'höra lagren utan att se dem', 7),
  R('ta_ettan', 2, 'Grupper om tre: stark, svag, svag. Slå bara på det starka slaget i fem grupper.', 'det starka slaget kommer vart tredje slag', 7),
  R('ta_pulsrytm', 2, 'Tre kort: pulsen, rytmen eller små slag som går dubbelt så fort som pulsen.', 'tre saker en trumma kan spela', 7),
  R('ta_grupp', 0, 'Trumman går stark, svag om och om igen. Kulorna lyser i takt. Tryck på bilden.', 'två slag i gruppen', 7, 'ta_tvagrupp'),
  R('ta_grupp', 0, 'Trumman går stark, svag, svag om och om igen. Kulorna lyser i takt. Tryck på bilden.', 'tre slag i gruppen', 7, 'ta_tregrupp'),
  R('ta_grupp', 0, 'Två eller tre slag i gruppen? Det starka slaget har ett eget ljud och är mycket starkare.', '', 7),
  R('ta_ettan', 3, 'Grupper om två, tre eller fyra. Kulraden lyser bara medan man lyssnar. Slå på det starka slaget.', 'hitta det starka slaget med örat', 7),
  R('ta_vilka', 0, 'Åtta slag hörs. Tryck på kulan som blinkar: den var stark och blir stor. Tryck sedan på bocken.', 'lägga de starka slagen i bild', 7, 'ta_vilka'),
  R('ta_vilka', 0, 'Åtta kulor blinkar lika, men vissa slag är starka. Gör de starka stora och tryck på bocken. Grupper om fyra eller två.', '', 7),
  R('ta_grupp', 1, 'Två eller tre i gruppen? Samma trumma hela tiden, bara styrkan skiljer.', 'höra gruppen på styrkan ensam', 7),
  R('ta_spela', 0, 'Två plattor och en jämn puls. Tryck på plattan som lyser: den stora på det starka slaget, den lilla på det svaga.', 'spela betoningen själv', 7, 'ta_spela'),
  R('ta_spela', 0, 'Två i gruppen, långsamt. Plattorna visar två grupper. Spela sedan fyra grupper: stor, liten.', '', 7),
  R('ta_vilka', 1, 'Sex kulor. Vilka slag var starka? Grupper om tre eller två.', 'grupper om tre som bild', 7),
  R('ta_spela', 1, 'Tre i gruppen: stor, liten, liten. Fyra grupper i takt med pulsen.', 'spela grupper om tre', 7),
  R('ta_storsma', 5, 'Musiken gungar. Först stora slag, sedan tre små slag på varje stort. Kulraden lyser.', 'de små slagen kan dela det stora i tre', 8),
  R('ta_vilka', 2, 'Åtta, nio eller tolv kulor. Grupper om två, tre eller fyra.', 'längre rader', 8),
  R('ta_grupp', 2, 'Um-pa eller um-pa-pa? En bas spelar det starka slaget och ett ackord de svaga.', 'gruppen i ett komp', 8),
  R('ta_spela', 2, 'Fyra i gruppen: stor, liten, liten, liten. Fyra grupper, lite fortare.', 'spela grupper om fyra', 8),
  R('ta_vilka', 3, 'Samma trumma på alla slag. De starka slagen är bara lite starkare.', 'höra betoningen på styrkan ensam', 8),
] });
