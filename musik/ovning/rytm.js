// Puls och rytm: känna en puls, härma, läsa och bygga korta rytmer. Lägger till tråden 'rytm' och åtta sorter:
// puls (trumma i takt), tempo (vilken var snabbast), langd (lång eller kort ton), harmarytm (härma på trumman),
// rytmbild (välj rätt klossar), lasrytm (trumma klossarna), byggrytm (lägg klossarna) och ekotakt (svara i takt).
// Ljud före tecken: en rytm har trummats innan den får en bild. Bilden är klossar, en ruta per pulsslag:
// en lång kloss = ett slag, två korta klossar = två snabba slag, en tom ruta = paus.
// All bedömning ligger i rena funktioner överst (bedomRytm, bedomTakt) och provas i rytm.test.mjs utan webbläsare.
// Tryck mäts mot plattans klocka (performance.now), och ljuden läggs så att de hörs på samma klocka. Se nu() och ljudtid().
import * as A from '../audio.js';
import { addSort, addText, addTrad, T } from './bas.js';
import { tap, el, addStyle, rnd, pick, shuffle } from './ton.js';
if (typeof document !== 'undefined' && document.head) addStyle(new URL('./rytm.css', import.meta.url));

// ---------- Rytmer som rutor ----------
// En rytm är en rad rutor, en per pulsslag: 1 = lång kloss (ett slag), 2 = två korta klossar (två snabba slag), 0 = tom ruta (paus).
// slagAv ger slagens platser räknat i pulsslag: [1, 2, 0, 1] blir [0, 1, 1.5, 3].
export const slagAv = (rutor) => rutor.flatMap((r, i) => (r === 1 ? [i] : r === 2 ? [i, i + 0.5] : []));
export const sammaRytm = (a, b) => a.length === b.length && String(slagAv(a)) === String(slagAv(b));
const alla = (n, v) => (n ? alla(n - 1, v).flatMap((r) => v.map((x) => [...r, x])) : [[]]);
const antal = (r, v) => r.filter((x) => x === v).length;
const kant = (r) => r[0] !== 0 && r[r.length - 1] !== 0;        // börjar och slutar med ett slag: en paus i kanten hörs inte
// Förråden som stegen väljer ur. Namnet säger vad som är nytt i dem.
export const FORRAD = {
  jamn23: [[1, 1], [1, 1, 1]], jamn34: [[1, 1, 1], [1, 1, 1, 1]], jamn: [[1, 1], [1, 1, 1], [1, 1, 1, 1]],
  kk3: alla(3, [1, 2]).filter((r) => antal(r, 2) === 1),                                        // tre rutor, ett par korta
  kk1: alla(4, [1, 2]).filter((r) => antal(r, 2) === 1),                                        // fyra rutor, ett par korta
  kk: alla(4, [1, 2]).filter((r) => antal(r, 2) === 1 || antal(r, 2) === 2),                    // ett eller två par
  paus: alla(4, [0, 1]).filter(kant),                                                           // långa klossar och pauser (också ingen paus)
  paus1: alla(4, [0, 1]).filter((r) => kant(r) && antal(r, 0) === 1),                           // precis en paus
  blandat: alla(4, [0, 1, 2]).filter((r) => kant(r) && antal(r, 0) === 1 && antal(r, 2) === 1), // en paus och ett par korta
  eko: alla(4, [0, 1]).filter((r) => r[0] === 1 && antal(r, 0) <= 1),                           // med pulsen under hörs också en paus sist
};

// ---------- Bedömning ----------
// Ett härmat mönster. mal = slagens platser i pulsslag (0, 1, 1.5 ...), slag = barnets tryck i sekunder.
// Tempot är fritt: bara förhållandet mellan avstånden räknas. Varje avstånd jämförs med vad det borde vara i barnets
// eget tempo, och felet räknas i dubblingar (1 = dubbelt så långt, -1 = hälften). tol = största felet som godkänns:
// 0.4 betyder mellan 0.76 och 1.32 gånger rätt längd. Under 0.5 kan jämna slag aldrig godkännas för lång kort-kort lång.
// puls = pulsslaget som hördes (sekunder) och tempo = hur mycket fortare eller långsammare barnet får spela än så.
export function bedomRytm(mal, slag, { tol = 0.4, puls = 0, tempo = [0.4, 2.5] } = {}) {
  const n = mal.length, res = { ok: false, skal: '', takt: puls || 0.65, fel: [], andel: 0 };
  if (slag.length !== n) { res.skal = 'antal'; res.andel = Math.min(n, slag.length) / Math.max(n, slag.length, 1) / 2; return res; }
  if (n < 2) { res.ok = true; res.andel = 1; return res; }
  res.takt = (slag[n - 1] - slag[0]) / (mal[n - 1] - mal[0]);                    // barnets eget pulsslag i sekunder
  const lg = mal.slice(1).map((p, i) => Math.log2(Math.max(1e-3, slag[i + 1] - slag[i]) / (p - mal[i]))), mitt = lg.reduce((a, b) => a + b, 0) / lg.length;
  res.fel = lg.map((x) => x - mitt); res.andel = res.fel.filter((e) => Math.abs(e) <= tol).length / res.fel.length;
  if (puls && (res.takt < puls * tempo[0] || res.takt > puls * tempo[1])) { res.skal = 'tempo'; return res; }
  if (res.andel < 1) { res.skal = 'monster'; return res; }
  res.ok = true; return res;
}
// Tryck mot en klocka: puls (målen är pulsslagen) och eko i takt (målen är rytmens slag på pulsen). mal och slag i sekunder.
// Varje mål får det närmaste trycket inom halva avståndet till grannmålen. Barnets vanliga förskjutning (medianen av
// avvikelserna) dras bort innan något bedöms, så att en platta som släpar inte blir barnets fel: det är jämnheten som räknas.
// tol = marginal åt varje håll (sekunder), aldrig mer än en tredjedel av det minsta avståndet mellan två mål.
// kvot = andel mål som måste träffas. extra = tryck som får hamna utanför. saknas = mål som får vara helt utan tryck.
// lagg = så stor förskjutning som dras bort (allt, om inget annat sägs). skiftAv = räkna förskjutningen bara på de första målen.
// spann = [från, till]: tryck här som inte hör till något mål är extra (annars från första till sista målet).
export function bedomTakt(mal, slag, { tol = 0.18, kvot = 0.75, extra = 1, saknas = Infinity, lagg = Infinity, skiftAv = 0, spann = null } = {}) {
  const n = mal.length, gap = mal.slice(1).map((m, i) => m - mal[i]), marg = Math.min(tol, n > 1 ? Math.min(...gap) / 3 : tol);
  const halv = mal.map((_, i) => (n > 1 ? Math.min(i > 0 ? gap[i - 1] : Infinity, i < n - 1 ? gap[i] : Infinity) / 2 : Math.max(0.3, tol * 2)));
  const tagen = new Set(), fel = mal.map((m, i) => {
    let b = -1; slag.forEach((t, k) => { if (tagen.has(k) || t < m - halv[i] || t >= m + halv[i]) return; if (b < 0 || Math.abs(t - m) < Math.abs(slag[b] - m)) b = k; });
    if (b < 0) return null; tagen.add(b); return slag[b] - m;
  });
  const f = (skiftAv ? fel.slice(0, skiftAv) : fel).filter((e) => e !== null).sort((a, b) => a - b), med = !f.length ? 0 : f.length % 2 ? f[(f.length - 1) / 2] : (f[f.length / 2 - 1] + f[f.length / 2]) / 2;
  const skift = Math.max(-lagg, Math.min(lagg, med)), hit = fel.map((e) => e !== null && Math.abs(e - skift) <= marg + 1e-9), traff = hit.filter(Boolean).length;
  const [fran, till] = spann || (n ? [mal[0] - halv[0], mal[n - 1] + halv[n - 1]] : [0, 0]), over = slag.filter((t, k) => !tagen.has(k) && t >= fran && t < till).length, tomma = fel.filter((e) => e === null).length;
  return { ok: n > 0 && traff >= Math.ceil(kvot * n - 1e-9) && over <= extra && tomma <= saknas, traff, n, andel: n ? traff / n : 0, fel, hit, skift, extra: over, saknas: tomma, marg };
}

// ---------- Stegen ----------
// Pulsen. bpm = spann att slumpa i, blink = trumman blinkar på slagen, hord/tyst/ater = antal slag som hörs, är tysta
// (tunneln) och hörs igen. tol = marginal i sekunder. Före dem kommer alltid fyra slag att lyssna in sig på.
export const PULS = [
  { bpm: [100, 100], blink: true, hord: 8, tol: 0.18 },
  { bpm: [100, 100], hord: 8, tol: 0.18 },
  { bpm: [100, 100], hord: 4, tyst: 4, ater: 2, tol: 0.18 },
  { bpm: [126, 138], hord: 8, tol: 0.15 },
  { bpm: [80, 84], hord: 8, tol: 0.16 },
  { bpm: [92, 120], hord: 4, tyst: 6, ater: 2, tol: 0.13 },
];
const IN = 4;                                                    // slag att lyssna in sig på (de bedöms inte)
// Rundan slag för slag: typ 'in' (lyssna), 'hord', 'tyst' eller 'ater'. ljud = slaget hörs, rakna = slaget bedöms.
export function pulsPlan({ hord = 8, tyst = 0, ater = 0, inr = IN }) {
  const rad = (typ, k, ljud, rakna) => Array.from({ length: k }, () => ({ typ, ljud, rakna }));
  return [...rad('in', inr, true, false), ...rad('hord', hord, true, true), ...rad('tyst', tyst, false, true), ...rad('ater', ater, true, true)];
}
export const TEMPO = [{ n: 2, kvot: 2 }, { n: 2, kvot: 1.5 }, { n: 3, kvot: 1.3 }];                 // antal trummor och hur mycket snabbare nästa är
export const LANGD = { kort: 0.2, mellan: 0.75, lang: 2 };                                          // tonernas längd i sekunder
export const HARMA = [
  { forrad: ['jamn23'], puls: [0.6, 0.72], tol: 0.45 },
  { forrad: ['jamn34'], puls: [0.45, 0.8], tol: 0.42 },
  { forrad: ['kk3'], puls: [0.68, 0.76], tol: 0.4 },
  { forrad: ['kk1'], puls: [0.68, 0.76], tol: 0.36 },
  { forrad: ['paus1', 'blandat'], puls: [0.64, 0.72], tol: 0.36, under: true },
];
export const BILD = [{ forrad: 'jamn', n: 3 }, { forrad: 'kk1', n: 2 }, { forrad: 'kk', n: 3 }, { forrad: 'paus', n: 3, paus: true }];
export const LAS = [{ forrad: ['jamn'], tol: 0.45 }, { forrad: ['kk1'], tol: 0.4 }, { forrad: ['paus1', 'blandat'], tol: 0.36 }];
export const BYGG = [{ forrad: ['kk1'], varden: [1, 2] }, { forrad: ['kk'], varden: [1, 2] }, { forrad: ['paus1', 'blandat'], varden: [1, 2, 0] }];
export const EKO = [{ forrad: ['eko'], bpm: 96, tol: 0.16 }, { forrad: ['kk', 'blandat'], bpm: 96, tol: 0.13 }];

// En pulsrunda. plan = slagen (pulsPlan), tider = när de hördes, slag = barnets tryck. Tre av fyra slag ska ligga inom
// marginalen. Marginalen är generös (med 180 ms åt varje håll räknas mer än halva pulsslaget som träff), så barnets eget
// tempo måste också stämma: det får skilja högst drift (0.12 = tolv procent) från pulsen, räknat från första till sista
// trycket (ett överhoppat slag räknas som två pulsslag, så att den som missar ett slag inte verkar spela för långsamt).
// Med tunnel räknas barnets förskjutning ut där pulsen hördes, och sedan måste också tre av fyra slag i och efter tunneln
// ligga rätt, utan något extra tryck. Annars kunde man tappa eller smyga in ett helt slag därinne och ändå få rätt.
export function bedomPuls(plan, tider, slag, { tol = 0.18, kvot = 0.75, drift = 0.12 } = {}) {
  const idx = plan.map((s, i) => (s.rakna ? i : -1)).filter((i) => i >= 0), hord = idx.filter((i) => plan[i].typ === 'hord').length, tunnel = hord < idx.length;
  const mal = idx.map((i) => tider[i]), ib = mal.length > 1 ? (mal[mal.length - 1] - mal[0]) / (mal.length - 1) : 0.6;
  const r = bedomTakt(mal, slag, { tol, kvot, extra: tunnel ? 0 : 1, skiftAv: tunnel ? hord : 0 });
  if (tunnel) { const sen = r.hit.slice(hord); r.tunnel = sen.filter(Boolean).length / sen.length; if (r.tunnel < kvot - 1e-9) r.ok = false; }
  const inne = slag.filter((t) => t >= mal[0] - ib / 2 && t < mal[mal.length - 1] + ib / 2), n = inne.length, steg = inne.slice(1).reduce((a, t, i) => a + Math.max(1, Math.round((t - inne[i]) / ib)), 0);
  r.takt = n >= 4 ? (inne[n - 1] - inne[0]) / steg / ib : 1;                                 // barnets pulsslag jämfört med pulsens: 1 = samma tempo
  if (Math.abs(r.takt - 1) > drift) { r.ok = false; r.skal = 'tempo'; r.andel = Math.min(r.andel, 0.4); }
  return r;
}

const TRUMMA = 'tom', KLICK = 'tock';                            // trummans ljud (målet och barnets egna slag) och pulsens klick
const steg = (lista, s) => lista[Math.max(0, Math.min(lista.length - 1, s))];
const mellan = ([a, b]) => Math.round((a + Math.random() * (b - a)) * 100) / 100;
// Väljer en rytm ur förråden, inte samma två gånger i rad (minnet ligger på övningsmotorn, om den finns).
const minne = new WeakMap();
function valj(namn, quiz, nyckel) {
  const m = quiz && typeof quiz === 'object' ? minne.get(quiz) || minne.set(quiz, {}).get(quiz) : {}, lista = FORRAD[pick([].concat(namn))];
  const kvar = lista.filter((r) => String(r) !== m[nyckel]), r = pick(kvar.length ? kvar : lista); m[nyckel] = String(r); return [...r];
}

// ---------- Klocka och ljud ----------
// Modulens klocka är plattans egen klocka (performance.now), aldrig ljudets. Ljudklockan kan stå still eller hoppa på en
// platta (ljudet somnar vid skärmlås och appbyte), och då låste sig en uppgift i takt: inget hördes och varje tryck efter
// det första räknades som samma tryck (2026-12-30). Nu går uppgiften alltid, också utan ljud.
// Ett ljud läggs på ljudklockan först när det ska låta: ljudtid(t) räknar om tiden t till ljudets klocka, så att ljudet
// hörs vid t (vägen ut till högtalaren är avdragen). null = ljudet går inte just nu.
const nu = () => performance.now() / 1000;
const hors = (perf = performance.now()) => perf / 1000;
const stamp = (e) => { const n = performance.now(), p = e && e.timeStamp; return p > 0 && n - p >= 0 && n - p < 120 ? p : n; };     // när fingret landade
const efter = (t) => Math.max(0, t - nu());                      // sekunder tills tiden t
let sist = null, lever = true, diff = null;                      // förra mätningen [ljudklocka, klocka], om ljudklockan rör sig, och skillnaden mellan klockorna
export function ljudGar() {
  if (!A.ready()) { sist = null; lever = true; return false; }
  const a = A.now(), d = nu();
  if (!sist || d - sist[1] > 2) { sist = [a, d]; lever = true; } else if (d - sist[1] > 0.15) { lever = a - sist[0] > (d - sist[1]) * 0.5; sist = [a, d]; }
  return lever;
}
const utvag = () => { const c = A.context(); return c ? Math.max(0, Math.min(0.25, c.outputLatency || c.baseLatency || 0)) : 0; };
function ljudtid(t) {
  if (!ljudGar()) { diff = null; return null; }
  const d = A.now() - nu(); if (diff === null || Math.abs(d - diff) > 0.05) diff = d;      // mäts om när klockorna har glidit isär (ljudet har stått still)
  return t + diff - utvag();
}
const start = (s) => { diff = null; return nu() + s; };          // en ny runda börjar om s sekunder: klockorna mäts mot varandra på nytt
const trum = (namn, o = {}) => { if (!A.ready()) return null; if (o.when == null) return A.drum(namn, o); const w = ljudtid(o.when); return w === null ? null : A.drum(namn, { ...o, when: w }); };
// Trumljuden räknas fram genast (ett i taget, så att prepare gör det direkt), innan något läggs i takt.
const varm = (...namn) => { if (A.context()) for (const x of namn) A.prepare([['d', x]]); };
// Lägger ut en rytm på ljudklockan och svarar med slagens tider. under = pulsen hörs svagt under rytmen.
function laggRytm(rutor, puls, t0, under) {
  const tider = slagAv(rutor).map((p) => t0 + p * puls);
  tider.forEach((t) => trum(TRUMMA, { when: t }));
  if (under) rutor.forEach((_, i) => trum('hat', { when: t0 + i * puls, vel: 0.55 }));
  return tider;
}

// ---------- Ytans delar ----------
const blixt = (nod, cls) => { nod.classList.remove(cls); void nod.offsetWidth; nod.classList.add(cls); };      // startar om en kort animation
// Trumman: en stor platta att slå på. slar = den blinkar (den spelar själv), ner = barnets slag, peka = här ska du trycka.
function platta() {
  const b = el('button', 'rt-platta', '<span class="rt-skinn"></span>'); b.type = 'button'; b.setAttribute('aria-label', T('rt_trumma'));
  return { el: b, slar: () => blixt(b, 'slar'), ner: () => blixt(b, 'ner'), peka: (on) => b.classList.toggle('tapme', on) };
}
// Remsan: tiden går från vänster till höger över n pulsslag. Överst målet (prickar eller klossar), under det barnets slag.
function remsa(n, off = 0.25) {
  const box = el('div', 'rt-remsa'), mal = el('div', 'rt-rad rt-mal'), du = el('div', 'rt-rad rt-du'); box.append(mal, du);
  const x = (p) => Math.max(0, Math.min(100, ((p + off) / n) * 100)) + '%';
  const prick = (rad, p, cls) => { const d = el('i', 'rt-prick ' + cls); d.style.left = x(p); rad.appendChild(d); return d; };
  return { el: box, mal, du, x, malPrick: (p, cls = '') => prick(mal, p, cls), duPrick: (p, cls = '') => prick(du, p, 'rt-min ' + cls), tomDu() { du.innerHTML = ''; }, tomMal() { mal.innerHTML = ''; } };
}
// Klossarna i en ruta, och en rad rutor. delar() ger klossarna i den ordning de låter.
const fyll = (ruta, r) => { ruta.dataset.r = r; ruta.innerHTML = r === 1 ? '<b class="rt-kloss lang"></b>' : r === 2 ? '<b class="rt-kloss kort"></b><b class="rt-kloss kort"></b>' : ''; };
function klossrad(rutor, cls = '') {
  const rad = el('div', 'rt-klossar ' + cls); rad.style.setProperty('--n', rutor.length);
  const els = rutor.map((r) => { const x = el('span', 'rt-ruta'); fyll(x, r); rad.appendChild(x); return x; });
  return { el: rad, rutor: els, delar: () => [...rad.querySelectorAll('.rt-kloss')] };
}
const TRUMFARG = ['#e0483c', '#2fa866', '#8a63f0'];
const trumbild = (i) => `<svg class="rt-trumbild" viewBox="0 0 100 80" aria-hidden="true"><g class="rt-pinnar" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"><path d="M22 4 L44 26"/><path d="M78 4 L56 26"/></g><path d="M14 34 v26 a36 12 0 0 0 72 0 v-26" fill="${TRUMFARG[i % 3]}" stroke="#1d1b2e" stroke-width="3.5"/><ellipse cx="50" cy="34" rx="36" ry="12" fill="#fff6dc" stroke="#1d1b2e" stroke-width="3.5"/><path d="M26 45 v22 M50 48 v23 M74 45 v22" stroke="#1d1b2e" stroke-width="2.5" opacity=".35"/></svg>`;
const tonbild = (former) => `<span class="rt-toner">${former.map((f) => `<i class="rt-stapel ${f}"></i>`).join('')}</span>`;

// Kort att välja bland (tempo, längd, rytmbild). Lyssna först: korten är låsta tills allt har hörts. Rätt kort blir grönt.
// Fel kort blir rött, det rätta visas och allt hörs en gång till. ljud(kort, slow, lage, L) spelar och svarar med sekunder,
// lage är '' (frågan), 'mot' (trycket på möt-kortet) eller 'facit'.
function valkort(task, ui, bilder, ratt, ljud, cls = '') {
  const L = (fn, s) => ui.quiz.later(fn, s), rot = el('div', `rt rt-val vanta n${bilder.length} ${cls}`);
  const kort = bilder.map((h) => { const b = el('button', 'rt-kort', h); b.type = 'button'; rot.appendChild(b); return b; });
  ui.el.appendChild(rot);
  let oppen = false, robot = false;
  const spela = (slow, lage = '') => { ui.quiz.stop(); kort.forEach((k) => k.classList.remove('spelar')); const s = ljud(kort, slow, lage, L); if (s) ui.sounding(s); return s; };
  const oppna = () => { if (task.done) return; oppen = true; rot.classList.remove('vanta'); if (task.guide) kort[ratt].classList.add('tapme'); if (robot) L(() => kort[ratt].click(), 0.2); };
  const lyssna = (slow) => { const s = spela(slow); if (oppen) { if (robot) L(() => kort[ratt].click(), s); } else L(oppna, s); };
  ui.listen(lyssna); L(() => lyssna(false), ui.lead);
  kort.forEach((b, i) => tap(b, () => {
    if (task.done || !oppen) return;
    if (task.guide) { if (i !== ratt) return; b.classList.remove('tapme'); b.classList.add('ratt'); return ui.finish({ meet: true }, spela(false, 'mot')); }
    if (i === ratt) { b.classList.add('ratt'); return ui.finish({ right: true }); }
    b.classList.add('fel'); kort[ratt].classList.add('ratt'); ui.finish({ right: false }, spela(true, 'facit') + 0.3);
  }));
  task.auto = () => { robot = true; if (oppen) kort[ratt].click(); };
}

// ---------- Texter ----------
addText({
  sv: { rt_trumma: 'Trumma', q_puls: 'Lyssna på fyra slag. Trumma sedan med', q_tempo: 'Vilken var snabbast?', q_langd: 'Lång eller kort ton?', q_langd3: 'Hur lång var tonen?', q_harmarytm: 'Härma rytmen',
    q_rytmbild: 'Vilken bild är rytmen?', q_lasrytm: 'Trumma klossarna', q_byggrytm: 'Bygg rytmen du hör', q_ekotakt: 'Eko: svara i takt',
    m_rt_pulstyst: 'Pulsen tystnar. Fortsätt trumma', m_rt_snabb: 'Den som blinkar var snabbast', m_rt_langton: 'En lång ton', m_rt_kortton: 'En kort ton',
    m_rt_harma: 'Lyssna. Trumma sedan likadant', m_rt_kloss: 'Varje kloss är ett slag', m_rt_kortkort: 'Två korta klossar är två snabba slag', m_rt_paus: 'En tom ruta är en paus',
    m_rt_las: 'Trumma en gång för varje kloss', m_rt_bygg: 'Tryck på rutan och byt kloss', m_rt_eko: 'Trumman frågar. Svara likadant i takt' },
  en: { rt_trumma: 'Drum', q_puls: 'Listen to four beats. Then drum along', q_tempo: 'Which was fastest?', q_langd: 'Long or short note?', q_langd3: 'How long was the note?', q_harmarytm: 'Copy the rhythm',
    q_rytmbild: 'Which picture is the rhythm?', q_lasrytm: 'Drum the blocks', q_byggrytm: 'Build the rhythm you hear', q_ekotakt: 'Echo: answer in time',
    m_rt_pulstyst: 'The beat goes quiet. Keep drumming', m_rt_snabb: 'The one that blinks was fastest', m_rt_langton: 'A long note', m_rt_kortton: 'A short note',
    m_rt_harma: 'Listen. Then drum the same', m_rt_kloss: 'Each block is one beat', m_rt_kortkort: 'Two short blocks are two quick beats', m_rt_paus: 'An empty box is a rest',
    m_rt_las: 'Drum once for each block', m_rt_bygg: 'Tap the box to change the block', m_rt_eko: 'The drum asks. Answer the same, in time' },
});

// ---------- Puls: trumma i takt ----------
// Pulsen hörs och barnet slår med. Först fyra slag att lyssna på, där trumman blinkar. Sedan bedöms slagen. I tunneln
// tystnar pulsen, kulan rullar in och barnet håller takten själv. När rundan är slut öppnas tunneln och man ser om slagen
// låg kvar på pulsen. Första missade rundan är gratis och körs om med blinkande trumma. Andra gången är det fel.
// Det finns inget möt-kort för första steget (Jesper 2026-12-30: "Varför har vi inte bara den med först 4 slag").
// Rundan går på plattans klocka och klarar sig utan ljud: då blinkar trumman på varje slag. Varje tryck ger ett svar
// (trumman trycks ner och låter), också före och efter rundan. En vakt avslutar rundan om dess timrar har försvunnit.
const OS = (() => { try { const m = /OS (\d+)[_.](\d+)/.exec(navigator.userAgent); return m ? m[1] + '.' + m[2] : /Mac OS X/.test(navigator.userAgent) ? 'mac' : 'annat'; } catch { return ''; } })();
addSort('puls', {
  label: 'Trumma i takt', max: PULS.length - 1, weight: 2, meets: [], meetAt: (s) => (s === 2 ? 'rt_pulstyst' : null),
  make(s) { const p = steg(PULS, s), bpm = rnd(...p.bpm); return { bpm, puls: 60 / bpm, blink: !!p.blink, tol: p.tol, kvot: 0.75, slagen: pulsPlan(p) }; },
  meet(task) { task.bpm = 100; task.puls = 0.6; task.blink = true; task.slagen = pulsPlan({ hord: 4, tyst: 4, ater: 2 }); },
  render(task, ui) {
    const L = (fn, s) => ui.quiz.later(fn, s), plan = task.slagen, n = plan.length, ib = task.puls;
    const rot = el('div', 'rt rt-trum rt-puls'), rem = remsa(n, 0.5), pad = platta(); rot.append(rem.el, pad.el); ui.el.appendChild(rot);
    const prickar = plan.map((s, i) => rem.malPrick(i, s.typ)), tysta = plan.map((s, i) => (s.typ === 'tyst' ? i : -1)).filter((i) => i >= 0);
    const kula = el('i', 'rt-kula dold'); rem.mal.appendChild(kula);
    let tunnel = null; if (tysta.length) { tunnel = el('div', 'rt-tunnel'); tunnel.style.left = (tysta[0] / n) * 100 + '%'; tunnel.style.width = (tysta.length / n) * 100 + '%'; rem.mal.appendChild(tunnel); }
    let slag = [], tider = [], fel = 0, varv = 0, robot = false, igang = false, stod = task.blink || !!task.guide, vakt = 0, tryck = 0, klick = 0, stum = 0;
    varm(KLICK, TRUMMA);
    const robotslag = () => plan.forEach((s, i) => { if (s.rakna && tider[i] - nu() > 0.03) L(() => pad.el.click(), efter(tider[i])); });
    const runda = () => {
      ui.quiz.stop(); slag = []; rem.tomDu(); igang = true; const nr = ++varv; prickar.forEach((p) => p.classList.remove('traff', 'miss')); if (tunnel) tunnel.classList.remove('oppen');
      const t0 = start(0.45), slut = (n - 1) * ib; tider = plan.map((_, i) => t0 + i * ib);
      if (ui.pulse) { const w = ljudtid(t0); ui.pulse(w === null ? 0 : task.bpm, w || 0); }
      plan.forEach((s, i) => {
        // Klicket läggs på ljudklockan en kvarts sekund i förväg, så att det kommer i gång också om ljudet vaknar mitt i rundan.
        if (s.ljud) L(() => { if (trum(KLICK, { when: tider[i], vel: 1.5 })) klick++; else stum++; }, efter(tider[i] - 0.25));
        L(() => {
          const visa = stod || s.typ === 'in' || !ljudGar();        // de fyra första slagen visas alltid, och alla slag när ljudet inte går
          if (visa && (s.ljud || task.guide)) { pad.slar(); blixt(prickar[i], 'nu'); }
          if (i === plan.findIndex((x) => x.rakna)) pad.peka(true);  // nu är det barnets tur
          if (s.rakna && ui.progress) ui.progress(plan.slice(0, i + 1).filter((x) => x.rakna).length / plan.filter((x) => x.rakna).length);
        }, efter(tider[i]));
        if (s.rakna && s.typ !== 'tyst') L(() => { const traff = slag.some((t) => Math.abs(t - tider[i]) <= task.tol); if (traff || !task.guide) prickar[i].classList.add(traff ? 'traff' : 'miss'); }, efter(tider[i] + ib / 2));
      });
      // Kulan rullar jämnt längs remsan när trumman blinkar eller när det finns en tunnel att rulla in i.
      kula.classList.toggle('dold', !(stod || tunnel)); kula.style.transition = 'none'; kula.style.left = rem.x(0);
      L(() => { kula.style.transition = `left ${slut}s linear`; kula.style.left = rem.x(n - 1); }, efter(t0));
      const klart = efter(tider[n - 1] + ib * 0.6); L(dom, klart); pad.peka(false); if (robot) robotslag();
      clearTimeout(vakt); vakt = setTimeout(() => { if (igang && nr === varv && !task.done && rot.isConnected) dom(); }, (klart + 1.2) * 1000);
    };
    // Mätning som följer med barnets läge till databasen, så att det går att se vad som hände på en platta som krånglar.
    const matt = (r) => { try { const st = ui.quiz.state; if (!st) return; (st.matt ||= {}).puls = { os: OS, ljud: A.ready() ? (ljudGar() ? 'gar' : 'still') : (A.context() ? A.context().state : 'inget'), ut: Math.round(utvag() * 1000), klick, stum, tryck, slag: slag.length, traff: r.traff, av: r.n, skift: Math.round((r.skift || 0) * 1000), takt: Math.round((r.takt || 0) * 100), varv }; } catch { /* mätningen får aldrig stoppa uppgiften */ } };
    const dom = () => {
      if (!igang) return; igang = false; clearTimeout(vakt); pad.peka(false); if (ui.pulse) ui.pulse(0);
      const r = bedomPuls(plan, tider, slag, { tol: task.tol, kvot: task.kvot }); matt(r);
      if (tunnel) tunnel.classList.add('oppen');
      if (task.guide) { if (slag.length >= 3 || varv >= 3) return ui.finish({ meet: true }); L(runda, 0.9); return; }      // möt-kortet bedöms inte, och efter tre varv går det vidare ändå
      let k = 0; plan.forEach((s, i) => { if (!s.rakna) return; prickar[i].classList.remove('traff', 'miss'); prickar[i].classList.add(r.hit[k++] ? 'traff' : 'miss'); });
      if (r.ok) return ui.finish({ right: true });
      if (++fel === 1) { ui.slip(); stod = true; L(runda, 1.8); return; }      // en gång till, nu med blinkande trumma
      // Facit: fyra slag till där trumman själv slår på pulsen.
      const t0 = start(0.5); for (let i = 0; i < 4; i++) { trum(KLICK, { when: t0 + i * ib, vel: 1.5 }); trum(TRUMMA, { when: t0 + i * ib, vel: 0.8 }); L(() => pad.slar(), efter(t0 + i * ib)); }
      ui.finish({ right: false, part: r.andel }, 0.5 + 4 * ib);
    };
    tap(pad.el, (e) => {
      if (task.done) return;
      const t = hors(stamp(e)); tryck++; pad.ner(); trum(TRUMMA);                // trumman svarar alltid på ett tryck
      if (!igang || (slag.length && t - slag[slag.length - 1] < 0.06)) return;   // ett studsande finger räknas inte två gånger
      slag.push(t); rem.duPrick((t - tider[0]) / ib, 'rt-streck');
    });
    ui.listen(() => runda()); L(runda, ui.lead);
    task.auto = () => { robot = true; if (igang) robotslag(); };
  },
});

// ---------- Tempo: vilken trumma var snabbast ----------
addSort('tempo', {
  label: 'Vilken var snabbast', max: TEMPO.length - 1, weight: 2, meets: ['rt_snabb'],
  make(s) {
    const p = steg(TEMPO, s), bas = rnd(60, 76), bpm = shuffle(Array.from({ length: p.n }, (_, i) => Math.round(bas * p.kvot ** i)));
    return { bpm, antal: p.n === 2 ? 5 : 4, answer: bpm.indexOf(Math.max(...bpm)) };
  },
  meet(task) { task.bpm = [63, 132]; task.antal = 5; task.answer = 1; },
  render(task, ui) {
    varm(TRUMMA);
    valkort(task, ui, task.bpm.map((_, i) => trumbild(i)), task.answer, (kort, slow, lage, L) => {
      if (lage === 'mot') return 0;
      const t00 = start(0.15); let t = t00;
      task.bpm.forEach((bpm, i) => {
        const ib = (60 / bpm) * (slow ? 1.3 : 1), sist = t + (task.antal - 1) * ib;
        for (let j = 0; j < task.antal; j++) { trum(TRUMMA, { when: t + j * ib }); L(() => blixt(kort[i], 'slar'), efter(t + j * ib)); }
        L(() => kort[i].classList.add('spelar'), Math.max(0, efter(t) - 0.08)); L(() => kort[i].classList.remove('spelar'), efter(sist) + 0.3); t = sist + 0.8;
      });
      return t - 0.45 - t00;
    }, 'rt-tempo');
  },
});

// ---------- Längd: lång eller kort ton ----------
// En orgelton som hålls olika länge. Bilden är en stapel som är lika lång som tonen: samma tanke som klossarna får sedan.
addSort('langd', {
  label: 'Lång eller kort ton', max: 1, weight: 1, meets: ['rt_langton', 'rt_kortton'],
  make(s) { const val = s === 0 ? ['kort', 'lang'] : ['kort', 'mellan', 'lang'], form = pick(val); return { ton: rnd(60, 72), form, dur: LANGD[form], val, answer: val.indexOf(form), prompt: s === 0 ? 'q_langd' : 'q_langd3' }; },
  meet(task, key) { task.form = key === 'rt_langton' ? 'lang' : 'kort'; task.dur = LANGD[task.form]; task.val = [task.form]; task.answer = 0; },
  render(task, ui) {
    if (A.ready()) A.note('organ', task.ton, { dur: task.dur, gain: 0 });         // tonen räknas fram i förväg (ljudlöst)
    valkort(task, ui, task.val.map((f) => tonbild([f])), task.answer, (kort, slow, lage) => {
      const t = start(0.12), w = ljudtid(t); if (w !== null) A.note('organ', task.ton, { when: w, dur: task.dur, vel: 0.8 });
      if (task.guide || lage) { const st = kort[task.answer].querySelector('.rt-stapel'); st.style.setProperty('--tid', task.dur + 's'); blixt(st, 'vaxer'); }      // stapeln växer medan tonen ljuder
      return task.dur + 0.25;
    }, 'rt-langd');
  },
});

// ---------- Härma rytmen och trumma klossarna ----------
// Samma yta för båda: remsan överst, trumman under. I härmningen hörs rytmen först (trumman slår själv) och målet visas
// först efteråt, som prickar över barnets egna slag. I läsningen står klossarna där från början och inget hörs.
// Mönstret bedöms, inte tempot. Första felet är gratis: rytmen hörs långsamt och syns. Andra felet är fel svar med facit.
function renderTrum(task, ui) {
  const L = (fn, s) => ui.quiz.later(fn, s), mal = slagAv(task.rutor), nr = task.rutor.length, storst = Math.max(1, ...mal.slice(1).map((p, i) => p - mal[i]));
  const rot = el('div', 'rt rt-trum vanta' + (task.las ? ' rt-las' : '')), rem = remsa(nr), pad = platta(); rot.append(rem.el, pad.el); ui.el.appendChild(rot);
  let delar;                                                     // målets tecken i remsan, ett per slag
  if (task.las) { const k = klossrad(task.rutor); rem.mal.appendChild(k.el); delar = k.delar(); } else delar = mal.map((p) => rem.malPrick(p, task.guide ? '' : 'dold'));
  let slag = [], lage = 'spelar', fel = 0, robot = false, gen = 0, visat = task.las || !!task.guide;
  varm(TRUMMA, 'hat');
  const trumma = () => mal.forEach((p) => L(() => pad.el.click(), 0.45 + p * task.puls));
  const spela = (slow, sedan) => {
    ui.quiz.stop(); gen++; lage = 'spelar'; rot.classList.add('vanta'); pad.peka(false);
    const puls = task.puls * (slow ? 1.5 : 1), tider = laggRytm(task.rutor, puls, start(0.15), task.under);
    if (visat) delar.forEach((d) => d.classList.remove('dold'));
    tider.forEach((t, i) => L(() => { pad.slar(); if (visat) blixt(delar[i], 'tand'); }, efter(t)));
    const s = efter(tider[tider.length - 1]) + Math.max(0.5, puls * 0.9); ui.sounding(s - 0.2); if (sedan) L(sedan, s); return s;
  };
  const oppna = () => { slag = []; rem.tomDu(); lage = 'tur'; rot.classList.remove('vanta'); pad.peka(true); if (task.las) delar[0].classList.add('forst'); if (robot) trumma(); };
  const visaDom = (r) => {
    delar.forEach((d, i) => { d.classList.remove('dold', 'forst'); d.classList.toggle('saknas', r.skal === 'antal' && i >= slag.length); }); rem.tomDu();
    // Grön prick = avståndet dit var rätt, röd = för tidigt eller för sent (pricken ovanför visar var den skulle ligga).
    slag.forEach((t, i) => rem.duPrick((t - slag[0]) / r.takt, r.ok ? 'bra' : r.skal === 'tempo' || i >= mal.length ? 'snett' : i === 0 || r.skal === 'antal' ? '' : Math.abs(r.fel[i - 1]) > task.tol ? 'snett' : 'bra'));
  };
  const dom = () => {
    gen++; lage = 'dom'; pad.peka(false);
    if (task.guide) return ui.finish({ meet: true });
    const r = bedomRytm(mal, slag, { tol: task.tol, puls: task.puls }); visaDom(r);
    if (r.ok) return ui.finish({ right: true });
    rot.classList.add('vanta'); visat = true;
    if (++fel === 1) { ui.slip(); L(() => spela(true, oppna), 1.6); return; }
    ui.finish({ right: false, part: r.andel }, spela(true));
  };
  tap(pad.el, (e) => {
    if (task.done || lage !== 'tur') return;
    const t = hors(stamp(e)); if (slag.length && t - slag[slag.length - 1] < 0.06) return;       // ett studsande finger räknas inte två gånger
    trum(TRUMMA); pad.ner(); pad.peka(false); if (delar[0]) delar[0].classList.remove('forst'); slag.push(t);
    rem.duPrick((t - slag[0]) / task.puls); if (ui.progress) ui.progress(Math.min(1, slag.length / mal.length));
    // Rundan är slut när alla slag har kommit (ett tryck för mycket hinner märkas) eller när barnet har tystnat.
    const g = ++gen, vanta = slag.length > mal.length ? 0 : slag.length === mal.length ? (task.guide ? 0.25 : 0.5) : Math.max(1.8, storst * task.puls * 2.2);
    L(() => { if (g === gen) dom(); }, vanta);
  });
  if (task.las) { ui.noListen(); L(oppna, ui.lead); }
  else { ui.listen((slow) => { if (lage !== 'dom') spela(slow, oppna); }); L(() => spela(false, oppna), ui.lead); }
  task.auto = () => { robot = true; if (lage === 'tur' && !slag.length) trumma(); };
}
addSort('harmarytm', {
  label: 'Härma rytmen', max: HARMA.length - 1, weight: (s) => (s < 3 ? 1 : 2), meets: ['rt_harma'],
  make(s, quiz) { const p = steg(HARMA, s); return { rutor: valj(p.forrad, quiz, 'harma'), puls: mellan(p.puls), tol: p.tol, under: !!p.under }; },
  meet(task) { task.rutor = [1, 1]; task.puls = 0.65; task.under = false; },
  render: renderTrum,
});
addSort('lasrytm', {
  label: 'Trumma klossarna', max: LAS.length - 1, weight: 1, meets: ['rt_las'],
  make(s, quiz) { const p = steg(LAS, s); return { rutor: valj(p.forrad, quiz, 'las'), puls: 0.65, tol: p.tol, las: true }; },
  meet(task) { task.rutor = [1, 1, 1]; },
  render: renderTrum,
});

// ---------- Rytmbild: vilka klossar var det ----------
addSort('rytmbild', {
  label: 'Välj rytmens bild', max: BILD.length - 1, weight: 1, meets: ['rt_kloss'], meetAt: (s) => (s === 1 ? 'rt_kortkort' : s === 3 ? 'rt_paus' : null),
  make(s, quiz) {
    const p = steg(BILD, s), lista = FORRAD[p.forrad]; let rutor; do rutor = valj(p.forrad, quiz, 'bild'); while (p.paus && !rutor.includes(0));
    const andra = shuffle(lista.filter((r) => !sammaRytm(r, rutor))).slice(0, p.n - 1).map((r) => [...r]);
    const val = p.forrad === 'jamn' ? [rutor, ...andra].sort((a, b) => a.length - b.length) : shuffle([rutor, ...andra]);
    return { rutor, val, answer: val.indexOf(rutor), puls: mellan([0.62, 0.72]), under: rutor.length === 4 };
  },
  meet(task, key) { task.rutor = key === 'rt_kortkort' ? [1, 1, 2, 1] : key === 'rt_paus' ? [1, 0, 1, 1] : [1, 1, 1]; task.val = [task.rutor]; task.answer = 0; task.puls = 0.68; task.under = task.rutor.length === 4; },
  render(task, ui) {
    varm(TRUMMA, 'hat'); const rader = task.val.map((r) => klossrad(r));
    valkort(task, ui, rader.map(() => ''), task.answer, (kort, slow, lage, L) => {
      const puls = task.puls * (slow ? 1.5 : 1), tider = laggRytm(task.rutor, puls, start(0.15), task.under), delar = rader[task.answer].delar();
      if (task.guide || lage) tider.forEach((t, i) => L(() => blixt(delar[i], 'tand'), efter(t)));      // klossarna lyser när de låter (möt-kort och facit)
      return efter(tider[tider.length - 1]) + Math.max(0.45, puls * 0.7);
    }, 'rt-bild');
    [...ui.el.querySelectorAll('.rt-kort')].forEach((k, i) => k.appendChild(rader[i].el));
  },
});

// ---------- Bygg rytmen ----------
// Rytmen hörs. Barnet trycker på en ruta för att byta kloss, lyssnar på sin egen med ▶ och säger klar med ✓.
// Första felet är gratis: då hörs målet och sedan det egna bygget. Andra felet är fel svar, och rutorna visar det rätta.
addSort('byggrytm', {
  label: 'Bygg rytmen', max: BYGG.length - 1, weight: 2, meets: ['rt_bygg'],
  make(s, quiz) { const p = steg(BYGG, s); return { rutor: valj(p.forrad, quiz, 'bygg'), start: [1, 1, 1, 1], varden: p.varden, puls: mellan([0.64, 0.72]) }; },
  meet(task) { task.rutor = [1, 1, 2, 1]; task.start = [1, 1, 1, 1]; task.varden = [1, 2]; task.puls = 0.68; },
  render(task, ui) {
    const L = (fn, s) => ui.quiz.later(fn, s), rot = el('div', 'rt rt-bygg vanta'), rad = el('div', 'rt-klossar rt-stor'), gor = el('div', 'rt-gor');
    const egen = [...task.start], rutor = egen.map((r) => { const b = el('button', 'rt-ruta'); b.type = 'button'; fyll(b, r); rad.appendChild(b); return b; });
    const hor = el('button', 'rt-knapp rt-hor', '▶'), klar = el('button', 'rt-knapp rt-klar', '✓'); hor.type = klar.type = 'button'; gor.append(hor, klar); rot.append(rad, gor); ui.el.appendChild(rot);
    let oppen = false, fel = 0, robot = false;
    varm(TRUMMA, 'hat');
    const lasa = (on) => { oppen = !on; rot.classList.toggle('vanta', on); };
    const peka = () => { if (!task.guide) return; const i = egen.findIndex((v, k) => v !== task.rutor[k]); rutor.forEach((b, k) => b.classList.toggle('tapme', k === i)); klar.classList.toggle('tapme', i < 0); };
    // Spelar en rytm med pulsen svagt under. Rutorna lyser i tur och ordning, så att man ser var i rytmen man är.
    const spela = (r, slow, min) => {
      const puls = task.puls * (slow ? 1.4 : 1), t0 = start(0.15); laggRytm(r, puls, t0, true);
      r.forEach((_, i) => L(() => blixt(rutor[i], 'nu'), efter(t0 + i * puls)));
      hor.classList.toggle('later', !!min); L(() => hor.classList.remove('later'), 0.15 + r.length * puls); if (!min) ui.sounding(0.15 + r.length * puls);
      return 0.15 + r.length * puls;
    };
    const robotsteg = () => { if (task.done || !oppen) return; const i = egen.findIndex((v, k) => v !== task.rutor[k]); (i < 0 ? klar : rutor[i]).click(); if (i >= 0) L(robotsteg, 0.3); };
    const oppna = () => { if (task.done) return; lasa(false); peka(); if (robot) L(robotsteg, 0.2); };
    const lyssna = (slow) => { ui.quiz.stop(); lasa(true); L(oppna, spela(task.rutor, slow)); };
    rutor.forEach((b, i) => tap(b, () => {
      if (task.done || !oppen || (task.guide && !b.classList.contains('tapme'))) return;
      egen[i] = task.varden[(task.varden.indexOf(egen[i]) + 1) % task.varden.length]; fyll(b, egen[i]); blixt(b, 'bytt'); peka();
      if (egen[i] === 0) trum('hat', { vel: 0.55 }); else { trum(TRUMMA); if (egen[i] === 2) trum(TRUMMA, { when: nu() + task.puls / 2 }); }      // rutan låter som den ser ut
      if (ui.progress) ui.progress(0.5);
    }));
    tap(hor, () => { if (task.done || !oppen || task.guide) return; ui.quiz.stop(); spela(egen, false, true); if (robot) L(robotsteg, 0.2); });
    tap(klar, () => {
      if (task.done || !oppen || (task.guide && !klar.classList.contains('tapme'))) return;
      ui.quiz.stop(); klar.classList.remove('tapme');
      if (sammaRytm(egen, task.rutor)) { lasa(true); rot.classList.add('klart'); rutor.forEach((b) => b.classList.add('ratt')); return ui.finish(task.guide ? { meet: true } : { right: true }, spela(egen, false, true)); }
      lasa(true);
      if (++fel === 1) { ui.slip(); const s = spela(task.rutor, true); L(() => L(oppna, spela(egen, true, true)), s + 0.5); return; }      // jämför: först målet, sedan det egna
      const andel = egen.filter((v, k) => v === task.rutor[k]).length / egen.length;
      rutor.forEach((b, k) => { const ratt = egen[k] === task.rutor[k]; fyll(b, task.rutor[k]); b.classList.add(ratt ? 'ratt' : 'rattad'); }); rot.classList.add('klart');
      ui.finish({ right: false, part: andel }, spela(task.rutor, true));
    });
    ui.listen(lyssna); L(() => lyssna(false), ui.lead);
    task.auto = () => { robot = true; if (oppen) robotsteg(); };
  },
});

// ---------- Eko i takt: fråga och svar ----------
// Pulsen går hela tiden. Fyra slag räknas in, sedan frågar trumman med en rytm över fyra slag, och barnet svarar med samma
// rytm över de fyra nästa, i takt med pulsen. Här räknas tiden mot pulsen, inte bara mönstret.
// Remsan har två halvor: frågan till vänster och svaret till höger. Första felet är gratis och rundan går om.
addSort('ekotakt', {
  label: 'Eko i takt', max: EKO.length - 1, weight: 2, meets: ['rt_eko'],
  make(s, quiz) { const p = steg(EKO, s); return { rutor: valj(p.forrad, quiz, 'eko'), bpm: p.bpm, puls: 60 / p.bpm, tol: p.tol }; },
  meet(task) { task.rutor = [1, 0, 1, 1]; task.bpm = 96; task.puls = 60 / 96; },
  render(task, ui) {
    const L = (fn, s) => ui.quiz.later(fn, s), ib = task.puls, mal = slagAv(task.rutor);
    const rot = el('div', 'rt rt-trum rt-eko'), rem = remsa(8), pad = platta(), kula = el('i', 'rt-kula dold'); rem.el.classList.add('rt-tva'); rot.append(rem.el, pad.el); ui.el.appendChild(rot);
    let slag = [], tider = [], svar = 0, fel = 0, robot = false, tur = false;
    varm(KLICK, 'tick', TRUMMA);
    // Pulsen över k slag från t0, med ett ljusare klick först i varje takt.
    const pulsen = (t0, k) => { for (let i = 0; i < k; i++) trum(i % 4 === 0 ? 'tick' : KLICK, { when: t0 + i * ib, vel: i % 4 === 0 ? 1.2 : 1.4 }); };
    const runda = () => {
      ui.quiz.stop(); slag = []; rem.tomDu(); rem.tomMal(); rem.mal.appendChild(kula); tur = false; pad.peka(false); rot.classList.remove('tur');
      const t0 = start(0.3), fraga = t0 + IN * ib; svar = fraga + 4 * ib; tider = mal.map((p) => svar + p * ib); pulsen(t0, IN + 8); if (ui.pulse) { const w = ljudtid(t0); ui.pulse(w === null ? 0 : task.bpm, w || 0); }
      for (let i = 0; i < IN; i++) L(() => blixt(rem.el, 'rakna'), efter(t0 + i * ib));
      mal.forEach((p) => { const t = fraga + p * ib; trum(TRUMMA, { when: t }); L(() => { pad.slar(); blixt(rem.malPrick(p), 'tand'); }, efter(t)); });
      for (let i = 0; i < 8; i++) L(() => { if (ui.progress) ui.progress((i + 1) / 8); }, efter(fraga + i * ib));
      kula.classList.remove('dold'); kula.style.transition = 'none'; kula.style.left = rem.x(0);          // kulan visar var i de två takterna man är
      L(() => { kula.style.transition = `left ${8 * ib}s linear`; kula.style.left = (8.25 / 8) * 100 + '%'; }, efter(fraga));
      L(() => { tur = true; rot.classList.add('tur'); pad.peka(true); }, efter(svar - ib * 0.45));
      if (task.guide) mal.forEach((p, i) => { const d = rem.malPrick(4 + p, 'spoke'); L(() => { pad.slar(); blixt(d, 'tand'); }, efter(tider[i])); });       // på möt-kortet visar trumman när
      L(dom, efter(svar + 4 * ib - 0.12));
      if (robot) tider.forEach((t) => L(() => pad.el.click(), efter(t)));
    };
    const dom = () => {
      tur = false; rot.classList.remove('tur'); pad.peka(false); if (ui.pulse) ui.pulse(0);
      if (task.guide) { if (slag.length >= 2) return ui.finish({ meet: true }); L(runda, 0.9); return; }
      const r = bedomTakt(tider, slag, { tol: task.tol, kvot: 0.75, extra: 0, saknas: 0, spann: [svar - ib / 2, svar + 4 * ib] });
      mal.forEach((p, i) => rem.malPrick(4 + p, r.hit[i] ? 'traff' : 'miss'));                    // facit: här låg svarets slag
      if (r.ok) return ui.finish({ right: true });
      if (++fel === 1) { ui.slip(); L(runda, 1.8); return; }
      // Facit: två slag puls, sedan spelar trumman svaret själv över fyra slag.
      const t0 = start(0.4); pulsen(t0, 6); mal.forEach((p) => { const t = t0 + (2 + p) * ib; trum(TRUMMA, { when: t }); L(() => pad.slar(), efter(t)); });
      ui.finish({ right: false, part: r.andel }, 0.4 + 6 * ib);
    };
    tap(pad.el, (e) => {
      if (task.done || !tur) return;
      const t = hors(stamp(e)); if (slag.length && t - slag[slag.length - 1] < 0.06) return;
      trum(TRUMMA); pad.ner(); pad.peka(false); slag.push(t); rem.duPrick(4 + (t - svar) / ib);
    });
    ui.listen(() => runda()); L(runda, ui.lead);
    task.auto = () => { robot = true; tider.forEach((t) => { if (!task.done && t - hors() > 0.03) L(() => pad.el.click(), efter(t)); }); };
  },
});

// ---------- Tråden ----------
// Trappan: först pulsen i kroppen, sedan härma, sedan klossarna som bild, sist att bygga och att svara i takt.
// Varje tecken har hörts och trummats innan det visas. mot = ett möt-kort.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'rytm', namn: 'Puls och rytm', om: 'Känna en puls och hålla den, och härma, läsa och bygga korta rytmer med långa slag, korta slag och pauser.', steg: [
  R('puls', 0, 'Pulsen hörs och trumman blinkar. Lyssna på fyra slag och trumma sedan med i åtta.', 'en puls: slag som kommer jämnt', 5),
  R('tempo', 0, 'Två trummor spelar efter varandra. Den som blinkar var snabbast.', 'en puls kan vara snabb eller långsam', 5, 'rt_snabb'),
  R('tempo', 0, 'Två trummor, den ena dubbelt så snabb. Vilken var snabbast?', '', 5),
  R('puls', 1, 'Trumma i takt. Trumman blinkar inte längre: pulsen måste höras.', 'höra pulsen utan att se den', 5),
  R('harmarytm', 0, 'Trumman slår två slag. Slå sedan lika många.', 'härma på trumman', 5, 'rt_harma'),
  R('harmarytm', 0, 'Två eller tre jämna slag. Härma dem. Efteråt syns dina slag under trummans.', '', 5),
  R('langd', 0, 'En lång ton hörs och stapeln växer. Tryck på kortet.', 'en ton kan vara lång', 5, 'rt_langton'),
  R('langd', 0, 'En kort ton hörs. Tryck på kortet.', 'en ton kan vara kort', 5, 'rt_kortton'),
  R('langd', 0, 'En ton hörs. Var den lång eller kort?', '', 5),
  R('harmarytm', 1, 'Tre eller fyra jämna slag, ibland snabbt och ibland långsamt. Härma dem.', 'samma rytm i olika tempo', 5),
  R('puls', 2, 'Pulsen åker in i en tunnel och tystnar. Fortsätt trumma tills den kommer ut igen. Trumman visar när.', 'pulsen fortsätter fast den är tyst', 5, 'rt_pulstyst'),
  R('puls', 2, 'Fyra slag hörs, fyra är tysta, sedan kommer pulsen tillbaka. Håll takten genom tunneln.', 'hålla pulsen själv', 6),
  R('tempo', 1, 'Två trummor, den ena en halv gång snabbare. Vilken var snabbast?', '', 5),
  R('rytmbild', 0, 'Tre slag hörs och tre klossar lyser. Tryck på bilden.', 'en kloss är ett slag', 5, 'rt_kloss'),
  R('rytmbild', 0, 'Två, tre eller fyra jämna slag. Vilken bild har lika många klossar?', '', 5),
  R('lasrytm', 0, 'Tre klossar. Slå en gång för varje kloss, ingen rytm hörs först.', 'läsa klossar och trumma dem', 5, 'rt_las'),
  R('lasrytm', 0, 'Två till fyra långa klossar. Trumma dem jämnt.', '', 5),
  R('langd', 1, 'En ton hörs. Kort, mellan eller lång?', 'tre längder', 6),
  R('puls', 3, 'En snabb puls utan blink. Trumma i takt.', 'ett snabbare tempo', 6),
  R('harmarytm', 2, 'Tre slag där två kommer tätt: lång, kort-kort, lång. Härma.', 'korta och långa slag i samma rytm', 6),
  R('harmarytm', 3, 'Fyra pulsslag med ett par korta: lång, lång, kort-kort, lång. Härma.', '', 6),
  R('rytmbild', 1, 'En rytm med två snabba slag hörs. De två korta klossarna lyser när de låter.', 'två korta klossar är två snabba slag', 6, 'rt_kortkort'),
  R('rytmbild', 1, 'En rytm hörs. Två bilder: var sitter de korta klossarna?', '', 6),
  R('lasrytm', 1, 'Fyra rutor med ett par korta klossar. Trumma dem utan att ha hört.', 'läsa korta klossar', 6),
  R('byggrytm', 0, 'En rytm hörs. Tryck på rutan som pekas ut så byter den kloss. Tryck sedan på bocken.', 'bygga en rytm av klossar', 6, 'rt_bygg'),
  R('byggrytm', 0, 'En rytm hörs. En av de fyra rutorna ska ha korta klossar. Lyssna på din egen med pilen.', '', 6),
  R('tempo', 2, 'Tre trummor. Vilken var snabbast?', 'tre att jämföra', 6),
  R('puls', 4, 'En långsam puls utan blink. Det är svårare att vänta än att skynda.', 'ett långsammare tempo', 6),
  R('rytmbild', 2, 'En rytm med ett eller två par korta klossar. Tre bilder att välja bland.', '', 7),
  R('byggrytm', 1, 'Bygg rytmen: ett eller två par korta klossar.', '', 7),
  R('harmarytm', 4, 'En rytm med ett tyst pulsslag i mitten. Pulsen hörs svagt under. Härma.', 'en paus: ett slag som är tyst', 7),
  R('rytmbild', 3, 'En rytm med paus hörs. Den tomma rutan är tyst.', 'en tom ruta är en paus', 7, 'rt_paus'),
  R('rytmbild', 3, 'En rytm med långa slag och pauser. Tre bilder.', '', 7),
  R('lasrytm', 2, 'Klossar med en tom ruta. Trumma dem och vänta ett slag på pausen.', 'läsa en paus', 7),
  R('byggrytm', 2, 'Bygg rytmen: rutan kan nu också vara tom.', '', 7),
  R('ekotakt', 0, 'Pulsen går. Trumman frågar över fyra slag, sedan svarar du likadant över nästa fyra. Trumman visar när.', 'svara i takt med pulsen', 7, 'rt_eko'),
  R('ekotakt', 0, 'Fråga och svar med långa slag och en paus. Svaret ska ligga på pulsen.', '', 7),
  R('puls', 5, 'Lång tunnel: fyra slag hörs, sex är tysta. Snävare marginal.', 'hålla pulsen länge', 8),
  R('ekotakt', 1, 'Fråga och svar med korta slag. Snävare marginal.', '', 8),
] });
