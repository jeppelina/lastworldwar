// Notsystemet som yta, och tråden Noter: från "en kula högt upp låter ljust" till att läsa en kort melodi och spela den.
//
// ---------- Den delade ytan: notsystem() ----------
// notsystem({ kol, bredd, lo, hi, klav, papper, onPick, nara }) ger { el, ... }. Den vet inget om uppgiften (som keyboard i klav.js).
//   kol     antal kolumner (platser i rad, från vänster). En not per kolumn.                       förvalt 1
//   bredd   en kolumns bredd. Avståndet mellan två linjer är 20, en kula är 20 bred.               förvalt 36
//   lo, hi  lägsta och högsta läge som ska få plats på höjden (se lägen nedan).                    förvalt 0 och 10
//   klav    rita g-klaven.                                                                         förvalt true
//   papper  rita en ljus platta bakom. false när systemet ligger i ett kort som har egen bakgrund. förvalt true
//   onPick(läge, kolumn) anropas när barnet trycker och det finns valbara platser (se platser).
//   nara    hur långt från en valbar plats ett tryck får hamna och ändå räknas (i ritenheter).     förvalt 30
// Lägen räknas i steg från C mitt på pianot: C = 0 (på sin hjälplinje), D = 1, E = 2 (nedersta linjen), F = 3 (första
// mellanrummet), G = 4 ... F = 10 (översta linjen). Jämna lägen är linjer, udda är mellanrum. platsAv(ton) och tonAv(läge) räknar om.
// Det som kommer tillbaka:
//   el                         ytan (en div med en svg i). Höjden kommer från omgivningen, bredden från höjden (--ar = bredd / höjd).
//   satt(k, ton, { farg, bokstav, cls })   sätter en not i kolumn k (och tar bort den som satt där). Utan farg är kulan svart.
//                              Hjälplinjer ritas av sig själva (C under systemet, A ovanför). En svart tangent får ett kors.
//   visa(k, { farg, bokstav }) byter utseende på noten i kolumn k (till exempel när den får sin färg och sin bokstav).
//   tabort(k), tom()           tar bort en not, eller allt (noter, valbara platser och ljus).
//   puls(k, på)                noten pulserar: den låter, eller den är på tur. puls(null, false) släcker alla.
//   blink(k, sek)              pulserar en kort stund.
//   mark(k, klass, på)         'ratt' (grön ring), 'fel' (röd ring och en skakning), 'svag' (nedtonad).
//   lys(läge, på)              lyser upp en linje (jämnt läge) eller ett mellanrum (udda läge).
//   platser(lista, { syns })   valbara platser: [{ kol, pos }]. Ett tryck väljer den närmaste och anropar onPick. Med syns
//                              (förvalt) ritas de som streckade ringar. platser(null) tar bort dem. rader(k, lo, hi) ger alla
//                              lägen i en kolumn, för fritt val av linje eller mellanrum.
//   peka(kol, läge, på)        en valbar plats pulserar (tryck här).
//   pick(läge, kol)            samma sak som ett tryck på en plats (för testrobotar).
//   ram(klass)                 'ratt' eller 'fel' runt hela systemet, '' tar bort.
//   enable(på)                 stänger av och sätter på tryck.
//   x(k), y(läge)              var en kolumn och ett läge ligger i ritenheter.
// Utseendet står i staff.css. Ytan fyller höjden den får och är läsbar ner till ungefär 150 px.
//
// ---------- Tråden Noter ----------
// Sorterna uppner, linje, steghopp, lasnot, skrivnot och lasmelodi. Det som går att räkna på ligger i rena funktioner
// (uppgifterna per steg, tonens plats) och provas i staff.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad } from './bas.js';
import { nameOf, colorOf, inkOf, INK, tap, el, addStyle, rnd, pick, shuffle } from './ton.js';
import { keyboard } from './klav.js';
import { vid as visaVid } from './klocka.js';
addStyle(new URL('./staff.css', import.meta.url));

// ---------- Tonens plats (rena funktioner) ----------
const TRAPP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, VITA = [0, 2, 4, 5, 7, 9, 11];
// Läget i notsystemet för en ton (midi). En svart tangent ligger på samma läge som den vita under.
export const platsAv = (m) => TRAPP[nameOf(m)[0]] + 7 * (Math.floor(Math.round(m) / 12) - 5);
export const tonAv = (pos) => 60 + 12 * Math.floor(pos / 7) + VITA[((pos % 7) + 7) % 7];
export const paLinje = (pos) => pos % 2 === 0;
// Hjälplinjerna en not behöver: under systemet från C och neråt, över systemet från A och uppåt.
export const hjalplinjer = (pos) => { const xs = []; for (let q = 0; q >= pos; q -= 2) xs.push(q); for (let q = 12; q <= pos; q += 2) xs.push(q); return xs; };
// Höjden i ritenheter: 20 mellan två linjer, alltså 10 per läge. Översta linjen ligger på 30, nedersta på 110, C på 130.
export const yAv = (pos) => 130 - 10 * pos;
export const rader = (kol, lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => ({ kol, pos: lo + i }));

// ---------- Notsystemet ----------
const SVGNS = 'http://www.w3.org/2000/svg', SVART = '#2b2940';
// G-klaven, ritad som ett enda penseldrag i en ruta där översta linjen ligger på 0 och nedersta på 80. Snäckan snurrar kring
// g-linjen (60), öglan går över systemet och kroken med sin prick hänger under.
const GKLAV = '<g class="ns-gklav" transform="translate(4 30)"><path d="M22 68C17.5 65 17 54 25 50C32 47 39.5 54 39.5 63C39.5 72 32 80 23 80C12 80 5 71 5 60C5 46 16 35 23.5 24C31 12.5 35.5 2 35 -9C34.5 -20 31 -26 27.5 -26C23 -26 22 -16 22.3 -4L25 92C25.5 103 16 107.5 11 101"/><circle cx="12.5" cy="99" r="4.6"/></g>';
const KORS = '<path class="ns-kors" d="M-23 -7V8M-18 -8V7M-26 -1.5L-15 -4.5M-26 4.5L-15 1.5"/>';
const kula = (m, { farg = false, bokstav = false } = {}) => {
  const n = nameOf(m);
  return `<g class="ns-skak"><circle class="ns-halo" r="14.5"/><g class="ns-kula"><circle r="9" fill="${farg ? colorOf(m) : SVART}" stroke="${INK}" stroke-width="2"/><circle cx="-3" cy="-3.3" r="2.3" fill="#fff" opacity="${farg ? 0.6 : 0.32}"/>${bokstav ? `<text y="${n.length > 1 ? 3.3 : 4.1}" text-anchor="middle" font-size="${n.length > 1 ? 8.5 : 11.5}" font-weight="900" font-family="system-ui, sans-serif" fill="${farg ? inkOf(m) : '#fff'}">${n}</text>` : ''}</g>${n.length > 1 ? KORS : ''}<circle class="ns-ring" r="12.8"/></g>`;
};
const streck = (pos) => hjalplinjer(pos).map((p) => `<line class="ns-linje ns-hjalp" x1="-15.5" x2="15.5" y1="${yAv(p) - yAv(pos)}" y2="${yAv(p) - yAv(pos)}"/>`).join('');

export function notsystem({ kol = 1, bredd = 36, lo = 0, hi = 10, klav = true, papper = true, onPick, nara = 30 } = {}) {
  const x0 = klav ? 50 : 10, W = x0 + kol * bredd + 8, topp = Math.min(klav ? -2 : 16, yAv(hi) - 14), bott = Math.max(klav ? 144 : 124, yAv(lo) + 15), H = bott - topp;
  const xAv = (k) => x0 + bredd * (k + 0.5), kant = papper ? 2 : 5;
  const root = el('div', 'notsys' + (papper ? '' : ' ns-utan')); root.style.setProperty('--ar', (W / H).toFixed(4));
  root.innerHTML = `<svg viewBox="0 ${topp} ${W} ${H}" aria-hidden="true">${papper ? `<rect class="ns-papper" x="1" y="${topp + 1}" width="${W - 2}" height="${H - 2}" rx="9"/>` : ''}<g class="ns-rum"></g>`
    + [10, 8, 6, 4, 2].map((p) => `<line class="ns-linje" data-pos="${p}" x1="${kant}" x2="${W - kant}" y1="${yAv(p)}" y2="${yAv(p)}"/>`).join('')
    + `${klav ? GKLAV : ''}<g class="ns-platser"></g><g class="ns-noter"></g></svg>`;
  const svg = root.firstChild, gRum = svg.querySelector('.ns-rum'), gPlats = svg.querySelector('.ns-platser'), gNot = svg.querySelector('.ns-noter');
  const nod = (html, cls, x, y) => { const g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', cls); g.setAttribute('transform', `translate(${x} ${y})`); g.innerHTML = html; return g; };
  const noter = new Map(), band = new Map(); let valbara = [], live = true;
  const api = {
    el: root, kol, x: xAv, y: yAv,
    satt(k, m, { farg = false, bokstav = false, cls = '' } = {}) {
      api.tabort(k); const pos = platsAv(m), g = nod(streck(pos) + kula(m, { farg, bokstav }), 'ns-not ' + cls, xAv(k), yAv(pos));
      gNot.appendChild(g); noter.set(k, { g, m, pos }); return api;
    },
    visa(k, opt) { const n = noter.get(k); if (n) n.g.innerHTML = streck(n.pos) + kula(n.m, opt); return api; },
    tabort(k) { const n = noter.get(k); if (n) { n.g.remove(); noter.delete(k); } return api; },
    tom() { for (const k of [...noter.keys()]) api.tabort(k); for (const p of [...band.keys()]) api.lys(p, false); for (const l of svg.querySelectorAll('.ns-linje.lys')) l.classList.remove('lys'); return api.platser(null); },
    puls(k, on = true) { for (const [i, n] of noter) if (k == null || i === k) n.g.classList.toggle('puls', on); return api; },
    blink(k, sek = 0.5) { api.puls(k); setTimeout(() => api.puls(k, false), sek * 1000); return api; },
    mark(k, cls, on = true) { const n = noter.get(k); if (n) n.g.classList.toggle(cls, on); return api; },
    lys(pos, on = true) {
      const l = svg.querySelector(`.ns-linje[data-pos="${pos}"]`); if (l) { l.classList.toggle('lys', on); return api; }
      if (paLinje(pos)) return api;                                // en hjälplinje hör till sin not och lyser inte för sig
      if (band.has(pos)) { band.get(pos).remove(); band.delete(pos); }
      if (on) { const r = document.createElementNS(SVGNS, 'rect'); for (const [a, v] of Object.entries({ class: 'ns-band', x: kant, y: yAv(pos + 1), width: W - 2 * kant, height: 20 })) r.setAttribute(a, v); gRum.appendChild(r); band.set(pos, r); }
      return api;
    },
    platser(list, { syns = true } = {}) {
      gPlats.innerHTML = ''; valbara = (list || []).map((p) => ({ ...p }));
      if (syns) for (const p of valbara) { p.g = nod(streck(p.pos) + '<circle class="ns-halo" r="14.5"/><circle class="ns-plats" r="9"/>', 'ns-val', xAv(p.kol), yAv(p.pos)); gPlats.appendChild(p.g); }
      return api;
    },
    peka(k, pos, on = true) { for (const p of valbara) if (p.g && p.kol === k && p.pos === pos) p.g.classList.toggle('puls', on); return api; },
    pick(pos, k = 0) { if (live && onPick) onPick(pos, k); return api; },
    ram(cls = '') { root.classList.remove('ratt', 'fel'); if (cls) root.classList.add(cls); return api; },
    enable(on) { live = on; root.classList.toggle('av', !on); return api; },
  };
  // Ett tryck väljer den närmaste valbara platsen, så att träffytan blir större än kulan. Ett click utan plats (en robot) räknas inte.
  tap(root, (e) => {
    if (!live || !valbara.length || (e.type === 'click' && !e.clientX && !e.clientY)) return;
    const m = svg.getScreenCTM(); if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); let best = null, bd = nara;
    for (const c of valbara) { const d = Math.hypot(xAv(c.kol) - p.x, yAv(c.pos) - p.y); if (d < bd) { bd = d; best = c; } }
    if (best) api.pick(best.pos, best.kol);
  });
  return api;
}

// ---------- Uppgifterna per steg (rena funktioner) ----------
const CG = [60, 62, 64, 65, 67];                                  // C D E F G: tonerna som tråden lär ut, i den ordning de möts
const steg = (tabell, step) => tabell[Math.max(0, Math.min(tabell.length - 1, step))];

// uppner: toner hörs, vilken bild stämmer? Steg 0 två toner långt isär och två bilder, steg 1 tre toner och fyra bilder.
export function uppnerUppgift(step) {
  if (step <= 0) {
    const d = rnd(4, 7), a = rnd(2, 10 - d), par = [tonAv(a), tonAv(a + d)], upp = Math.random() < 0.5;
    return { answer: upp ? 'u' : 'n', val: [{ id: 'u', toner: par }, { id: 'n', toner: [par[1], par[0]] }], notes: upp ? par : [par[1], par[0]], gap: 0.8, dur: 0.75 };
  }
  const a = rnd(2, 4), b = a + rnd(2, 3), c = b + rnd(2, 3), [x, y, z] = [a, b, c].map(tonAv);
  const former = { uu: [x, y, z], un: [x, z, y], nu: [z, x, y], nn: [z, y, x] }, id = pick(Object.keys(former));
  return { answer: id, val: shuffle(Object.entries(former).map(([k, toner]) => ({ id: k, toner }))), notes: former[id], gap: 0.7, dur: 0.65 };
}

// linje: steg 0 en kula, på linje eller i mellanrum? Steg 1 fyra kulor, tryck på alla som sitter på en linje (eller i ett mellanrum).
export function linjeUppgift(step) {
  if (step <= 0) { const pos = rnd(2, 10); return { pos: [pos], notes: [tonAv(pos)], answer: paLinje(pos) ? 'pa' : 'mellan' }; }
  const k = rnd(1, 3), pos = shuffle([...shuffle([2, 4, 6, 8, 10]).slice(0, k), ...shuffle([3, 5, 7, 9]).slice(0, 4 - k)]), sok = pick(['pa', 'mellan']);
  return { pos, notes: pos.map(tonAv), sok, prompt: 'q_linje_' + sok, answer: pos.map((p, i) => (paLinje(p) === (sok === 'pa') ? i : -1)).filter((i) => i >= 0) };
}

// steghopp: den första tonen visas på tangenterna, nästa är ett steg (grannen) eller ett hopp (över en tangent) bort.
// hogst = det högsta läget (0 = C): först bara C, D och E, som barnet kan som noter när steg och hopp kommer, sedan C till G och sist C till B.
export const STEGHOPP = [{ n: 2, drag: [1], hogst: 2 }, { n: 2, drag: [1, 2, 2], hogst: 4 }, { n: 3, drag: [1, 1, 2], hogst: 6 }];
export function steghoppUppgift(step) {
  const S = steg(STEGHOPP, step); let p;
  do { p = [rnd(0, S.hogst)]; while (p.length < S.n) p.push(p[p.length - 1] + pick(S.drag) * (Math.random() < 0.5 ? 1 : -1)); } while (p.some((x) => x < 0 || x > S.hogst));
  return { pos: p, notes: p.map(tonAv), answer: p.map(tonAv) };
}

// lasnot: en not visas, tryck på rätt tangent. toner = hur många av C D E F G som är med. Stödet tas bort i steg:
// full (noten har färg och bokstav, tangenten färgprick), farg (bara färg), bokstav (svart not, bokstav på tangenterna), inget.
export const LASNOT = [
  { toner: 1, stod: 'full' }, { toner: 2, stod: 'full', ny: true }, { toner: 2, stod: 'farg' }, { toner: 2, stod: 'bokstav' }, { toner: 2, stod: 'inget' },
  { toner: 3, stod: 'full', ny: true }, { toner: 3, stod: 'bokstav' }, { toner: 3, stod: 'inget' },
  { toner: 4, stod: 'farg', ny: true }, { toner: 4, stod: 'inget' }, { toner: 5, stod: 'farg', ny: true }, { toner: 5, stod: 'inget' },
];
let forra = null;
export function lasnotUppgift(step) {
  const S = steg(LASNOT, step), val = CG.slice(0, S.toner); let m;
  // Den nya noten kommer oftare på steget där den är ny. Med tre eller fler toner kommer inte samma not två gånger i rad.
  do m = S.ny && Math.random() < 0.4 ? val[val.length - 1] : pick(val); while (val.length > 2 && m === forra);
  forra = m; return { answer: m, notes: [m], val, stod: S.stod };
}
export const NOTMOT = { not_c: 60, not_d: 62, not_e: 64, not_f: 65, not_g: 67 };

// skrivnot: en tangent lyser, sätt kulan på rätt plats. Platserna ligger i var sin kolumn i blandad ordning, så att höjden avgör.
export const SKRIVNOT = [{ toner: 2, namn: true }, { toner: 3, namn: true }, { toner: 5, namn: true }, { toner: 5, namn: false }];
export function skrivnotUppgift(step) {
  const S = steg(SKRIVNOT, step), val = CG.slice(0, S.toner), kols = shuffle(val.map((_, i) => i));
  return { answer: pick(val), notes: val, namn: S.namn, platser: val.map((m, i) => ({ kol: kols[i], pos: platsAv(m) })) };
}

// lasmelodi: två till fyra noter i rad som spelas i ordning. Sista steget är början på visor som är fria (äldre än 100 år):
// Broder Jakob, Gubben Noak, Blinka lilla stjärna, Mary had a little lamb, Ode till glädjen och Hänschen klein (Lilla snigel).
export const LASMELODI = [{ n: 2, toner: 3, stod: 'farg' }, { n: 2, toner: 3 }, { n: 3, toner: 3 }, { n: 3, toner: 5 }, { n: 4, toner: 5 }, { visor: true }];
export const VISOR = [[60, 62, 64, 60], [60, 60, 60, 64], [60, 60, 67, 67], [64, 62, 60, 62], [64, 64, 65, 67], [67, 64, 64, 65]];
export function melodiUppgift(step) {
  const S = steg(LASMELODI, step);
  if (S.visor) { const v = pick(VISOR); return { answer: [...v], notes: [...v], val: CG, stod: 'inget' }; }
  const val = CG.slice(0, S.toner), ix = [rnd(0, val.length - 1)];
  while (ix.length < S.n) { const j = ix[ix.length - 1] + pick([-2, -1, -1, 1, 1, 2]); if (j >= 0 && j < val.length) ix.push(j); }       // steg och små hopp, aldrig samma ton två gånger i rad
  const toner = ix.map((i) => val[i]); return { answer: toner, notes: toner, val, stod: S.stod || 'inget' };
}

// ---------- Texter ----------
addText({
  sv: { q_uppner: 'Vilken bild stämmer?', q_linje: 'Linje eller mellanrum?', q_linje_pa: 'Alla på en linje', q_linje_mellan: 'Alla i ett mellanrum',
    q_steghopp: 'Spela tonerna', q_lasnot: 'Spela noten', q_skrivnot: 'Var bor tonen?', q_lasmelodi: 'Spela noterna',
    m_not_hog: 'Högt upp låter ljust', m_not_pa: 'Kulan sitter på en linje', m_not_mellan: 'Kulan sitter i ett mellanrum', m_not_steg: 'Ett steg: tangenten bredvid', m_not_hopp: 'Ett hopp: hoppa över en tangent',
    m_not_c: 'C har en egen liten linje', m_not_d: 'D hänger under linjerna', m_not_e: 'E sitter på nedersta linjen', m_not_f: 'F sitter i första mellanrummet', m_not_g: 'G sitter på andra linjen',
    m_not_skriv: 'Sätt kulan där tonen bor', m_not_melodi: 'Läs från vänster och spela' },
  en: { q_uppner: 'Which picture is right?', q_linje: 'Line or space?', q_linje_pa: 'Every one on a line', q_linje_mellan: 'Every one in a space',
    q_steghopp: 'Play the notes. The first one is lit.', q_lasnot: 'Play the note', q_skrivnot: 'Where does the note live?', q_lasmelodi: 'Play the notes in order',
    m_not_hog: 'High up sounds high', m_not_pa: 'The ball sits on a line', m_not_mellan: 'The ball sits in a space', m_not_steg: 'A step: the key next door', m_not_hopp: 'A skip: jump over one key',
    m_not_c: 'C has its own little line', m_not_d: 'D hangs under the lines', m_not_e: 'E sits on the bottom line', m_not_f: 'F sits in the first space', m_not_g: 'G sits on the second line',
    m_not_skriv: 'Put the ball where the note lives', m_not_melodi: 'Read from the left and play' },
});

// ---------- Gemensamt för sorternas ytor ----------
// Varje sort ritar sitt på ui.el. s.las(true) låser svaren (lyssna först), s.robot(tryck) är testroboten: den väntar tills
// ytan är upplåst och gör sedan ett tryck i taget.
function scen(task, ui) {
  ui.el.classList.add('ns');
  const s = { last: false, bit: null };
  s.las = (on) => { s.last = on; ui.el.classList.toggle('ns-las', on); };
  s.lagg = (...noder) => { for (const n of noder) { ui.el.appendChild(n); s.bit = s.bit || n; } };
  s.robot = (tryck) => { let i = 0; const go = () => { if (task.done || !s.bit || !s.bit.isConnected || i >= tryck.length) return; if (s.last) return void setTimeout(go, 80); tryck[i++](); setTimeout(go, 320); }; go(); };
  return s;
}
// Klaviaturen C till B i en hållare som får sin bredd av antalet vita tangenter.
function tangenter(opt) { const k = keyboard({ lo: 60, hi: 71, ...opt }), h = el('div', 'ns-klav ns-svar'); h.style.setProperty('--n', 7); h.appendChild(k.el); return { k, h }; }
// Spelar toner i rad på ljudklockan. vid(i, på) anropas när ton i börjar och slutar (puls och ljus). Svarar med när raden är slut (sekunder från nu).
function rad(quiz, toner, { gap = 0.6, dur = 0.55, efter = 0, vid } = {}) {
  A.warm('keys', toner);                                         // först räknas tonerna fram, sedan läggs de i takt
  quiz.later(() => { const t0 = A.now() + 0.05; toner.forEach((m, i) => A.note('keys', m, { when: t0 + i * gap, dur, vel: 0.85 })); }, efter);
  if (vid) toner.forEach((_, i) => { visaVid(quiz, () => vid(i, true), efter + 0.05 + i * gap); visaVid(quiz, () => vid(i, false), efter + 0.05 + i * gap + Math.min(dur, gap * 0.85)); });
  return efter + (toner.length - 1) * gap + dur;
}
const knapp = (cls, html) => { const b = el('button', cls, html); b.type = 'button'; return b; };
const HEL = { farg: true, bokstav: true };

// ---------- uppner: vilken bild stämmer? ----------
function ritaUppner(task, ui) {
  const s = scen(task, ui);
  if (task.meet) return motHog(task, ui, s);
  ui.el.style.setProperty('--antal', task.val.length);
  const kort = task.val.map((v) => {
    const b = knapp('card ns-kort ns-svar'), ns = notsystem({ kol: v.toner.length, bredd: v.toner.length > 2 ? 30 : 40, lo: 2, papper: false });
    v.toner.forEach((m, i) => ns.satt(i, m)); b.appendChild(ns.el); s.lagg(b); return { b, ns, v };
  });
  const ratt = kort.find((k) => k.v.id === task.answer), n = task.notes.length;
  // Lyssna först: korten är låsta tills tonerna har hörts en gång.
  const spela = (slow, lead, first) => {
    if (!first) ui.quiz.stop(); const k = slow ? 1.6 : 1, tot = rad(ui.quiz, task.notes, { gap: task.gap * k, dur: task.dur * k, efter: lead });
    ui.quiz.later(() => ui.sounding(tot - lead), lead); ui.quiz.later(() => s.las(false), lead + (n - 1) * task.gap * k + 0.3);
  };
  s.las(true); ui.listen((slow) => spela(slow, 0)); spela(false, ui.lead, true);
  for (const k of kort) tap(k.b, () => {
    if (s.last || task.done) return;
    k.b.classList.add(k === ratt ? 'right' : 'wrong');
    if (k === ratt) return ui.finish({ right: true });
    ratt.b.classList.add('right'); ui.quiz.stop();                // facit: den rätta bilden, och tonerna en gång till medan kulorna pulserar
    ui.finish({ right: false }, rad(ui.quiz, task.notes, { gap: task.gap * 1.6, dur: task.dur * 1.6, efter: 0.5, vid: (i, on) => ratt.ns.puls(i, on) }));
  });
  task.auto = () => s.robot([() => ratt.b.click()]);
}
// Möt-kortet: två kulor i ett notsystem, en långt ner och en högt upp. De låter i tur och ordning, sedan trycker barnet på dem.
function motHog(task, ui, s) {
  const toner = task.notes, ns = notsystem({ kol: 2, bredd: 56, onPick: (pos, kol) => tryck(kol) }); let at = 0;
  toner.forEach((m, i) => ns.satt(i, m)); ns.platser(toner.map((m, i) => ({ kol: i, pos: platsAv(m) })), { syns: false }); s.lagg(ns.el);
  const spela = (lead, first) => {
    if (!first) ui.quiz.stop(); s.las(true); ns.puls(null, false);
    const tot = rad(ui.quiz, toner, { gap: 0.95, dur: 0.85, efter: lead, vid: (i, on) => ns.puls(i, on) });
    ui.quiz.later(() => ui.sounding(tot - lead), lead); ui.quiz.later(() => { s.las(false); ns.puls(at); }, tot + 0.1);
  };
  function tryck(kol) {
    if (s.last || task.done || kol !== at) return;
    A.note('keys', toner[kol], { dur: 0.8, vel: 0.9 }); ns.puls(kol, false); ns.mark(kol, 'ratt');
    if (++at === toner.length) return ui.finish({ meet: true }, 0.8);
    ns.puls(at);
  }
  ui.listen(() => spela(0)); spela(ui.lead, true);
  task.auto = () => s.robot(toner.map((m, i) => () => ns.pick(platsAv(m), i)));
}

// ---------- linje: på en linje eller i ett mellanrum ----------
// Bilderna på korten: en kula med en linje rakt igenom, och en kula mellan två linjer.
const boll = '<circle cx="32" cy="24" r="10.5" fill="' + SVART + '" stroke="' + INK + '" stroke-width="2.4"/><circle cx="28.5" cy="20.2" r="2.7" fill="#fff" opacity=".32"/>';
const BILD = {
  pa: `<svg class="ns-bild" viewBox="0 0 64 48" aria-hidden="true"><line class="ns-linje lys" x1="4" x2="60" y1="24" y2="24"/>${boll}</svg>`,
  mellan: `<svg class="ns-bild" viewBox="0 0 64 48" aria-hidden="true"><rect class="ns-band" x="4" y="12" width="56" height="24"/><line class="ns-linje" x1="4" x2="60" y1="12" y2="12"/><line class="ns-linje" x1="4" x2="60" y1="36" y2="36"/>${boll}</svg>`,
};
function ritaLinje(task, ui) {
  const s = scen(task, ui);
  if (task.step >= 1 && !task.meet) return ritaLinjeFlera(task, ui, s);
  const pos = task.pos[0], m = task.notes[0], ns = notsystem({ kol: 1, bredd: 48 }); ns.satt(0, m);
  const kort = (task.meet ? [task.answer] : ['pa', 'mellan']).map((id) => { const b = knapp('card ns-bildkort ns-svar', BILD[id]); b.dataset.id = id; return b; });
  const ratt = kort.find((b) => b.dataset.id === task.answer);
  s.lagg(ns.el, ...kort);
  const ton = (efter) => ui.quiz.later(() => { A.note('keys', m, { dur: 0.7, vel: 0.85 }); ns.blink(0, 0.6); }, efter);
  ui.listen(() => ton(0)); ton(ui.lead);
  if (task.meet) {                                               // möt-kortet: linjen eller mellanrummet lyser, och bilden bredvid visar samma sak
    ns.lys(pos); s.las(true); ui.quiz.later(() => { s.las(false); ratt.classList.add('tapme'); }, ui.lead + 0.7);
    tap(ratt, () => { if (s.last || task.done) return; ratt.classList.remove('tapme'); ratt.classList.add('right'); ui.finish({ meet: true }); });
  } else for (const b of kort) tap(b, () => {
    if (task.done) return;
    b.classList.add(b === ratt ? 'right' : 'wrong'); ns.lys(pos);  // linjen eller mellanrummet lyser upp, också vid rätt svar
    if (b === ratt) return ui.finish({ right: true });
    ratt.classList.add('right'); ns.puls(0); ui.quiz.later(() => A.note('keys', m, { dur: 0.8, vel: 0.85 }), 0.5); ui.finish({ right: false }, 1.3);
  });
  task.auto = () => s.robot([() => ratt.click()]);
}
// Fyra kulor i rad. Bilden till vänster visar vad som söks. Varje tryck låter. Första felet är gratis, det andra ger facit.
function ritaLinjeFlera(task, ui, s) {
  const mal = task.answer, hittade = new Set(), fraga = el('div', 'ns-fraga', BILD[task.sok]); let slips = 0;
  const ns = notsystem({ kol: task.pos.length, bredd: 40, onPick: (pos, kol) => tryck(kol) });
  task.notes.forEach((m, i) => ns.satt(i, m)); ns.platser(task.pos.map((pos, kol) => ({ kol, pos })), { syns: false });
  s.lagg(fraga, ns.el); ui.noListen();
  function tryck(kol) {
    if (task.done || hittade.has(kol)) return;
    A.note('keys', task.notes[kol], { dur: 0.5, vel: 0.9 });
    if (mal.includes(kol)) {
      hittade.add(kol); ns.mark(kol, 'ratt'); ns.lys(task.pos[kol]); ui.progress(hittade.size / mal.length);
      if (hittade.size === mal.length) ui.finish({ right: true }, 0.5);
      return;
    }
    ns.mark(kol, 'fel');
    if (++slips === 1) { ui.slip(); ui.quiz.later(() => ns.mark(kol, 'fel', false), 0.7); return; }
    for (const k of mal) { ns.mark(k, 'ratt'); ns.lys(task.pos[k]); }      // facit: de rätta kulorna får sin ring och låter i tur och ordning
    ui.finish({ right: false, part: hittade.size / mal.length }, rad(ui.quiz, mal.map((k) => task.notes[k]), { gap: 0.5, dur: 0.5, efter: 0.6, vid: (i, on) => ns.puls(mal[i], on) }));
  }
  task.auto = () => s.robot(mal.map((k) => () => ns.pick(task.pos[k], k)));
}

// ---------- steghopp: från en ton till nästa ----------
// Noterna hörs och pulserar. Den första tangenten lyser (där börjar man). Barnet spelar dem: grannen är ett steg, över en
// tangent är ett hopp. Den som trycker på nästa ton direkt, utan att spela den första, får också rätt.
function ritaSteghopp(task, ui) {
  const s = scen(task, ui), toner = task.notes, n = toner.length, ns = notsystem({ kol: n, bredd: 42 }); let at = 0, slips = 0;
  toner.forEach((m, i) => ns.satt(i, m));
  const { k, h } = tangenter({ onPress: tryck }); s.lagg(ns.el, h);
  const visa = () => { ns.puls(null, false); if (at < n) ns.puls(at); k.light(toner[0], true); k.clear('tapme'); if (at < n && (at === 0 || task.guide)) k.mark(toner[at], 'tapme'); };
  const spela = (slow, lead, first) => {
    if (!first) ui.quiz.stop(); s.las(true); k.clear('lyser', 'tapme'); ns.puls(null, false);
    const q = slow ? 1.6 : 1, tot = rad(ui.quiz, toner, { gap: 0.75 * q, dur: 0.65 * q, efter: lead, vid: (i, on) => { ns.puls(i, on); if (i === 0 || task.guide) k.light(toner[i], on); } });
    ui.quiz.later(() => ui.sounding(tot - lead), lead); ui.quiz.later(() => { s.las(false); visa(); }, tot + 0.1);
  };
  function tryck(m) {
    if (s.last || task.done) return;
    if (task.guide) {                                            // möt-kortet: bara den tangent som blinkar räknas
      if (m !== toner[at]) return;
      ns.mark(at, 'ratt'); at++; visa(); if (at === n) ui.finish({ meet: true }, 0.5);
      return;
    }
    if (at === 0) { at = 1; if (m === toner[0]) { ns.mark(0, 'ratt'); return visa(); } }
    if (m === toner[at]) {
      ns.mark(at, 'ratt'); k.mark(m, 'ratt'); at++; visa(); if (n > 2) ui.progress((at - 1) / (n - 1));
      if (at === n) ui.finish({ right: true }, 0.5);
      return;
    }
    k.mark(m, 'fel'); visa();
    if (n > 2 && ++slips === 1) { ui.slip(); ui.quiz.later(() => k.mark(m, 'fel', false), 0.7); return; }
    ui.quiz.stop(); ns.puls(null, false); k.clear('lyser', 'tapme');      // facit: tonerna en gång till, långsamt, och tangenterna lyser i tur och ordning
    const tot = rad(ui.quiz, toner, { gap: 0.9, dur: 0.8, efter: 0.6, vid: (i, on) => { ns.puls(i, on); k.light(toner[i], on); if (!on) k.mark(toner[i], 'ratt'); } });
    ui.finish(n > 2 ? { right: false, part: (at - 1) / (n - 1) } : { right: false }, tot);
  }
  ui.listen((slow) => spela(slow, 0)); spela(false, ui.lead, true);
  task.auto = () => s.robot(toner.map((m) => () => k.press(m)));
}

// ---------- lasnot: en not, tryck på rätt tangent ----------
// Ingen ton hörs i förväg: noten ska läsas. När barnet har svarat får noten sin färg och sin bokstav.
function ritaLasnot(task, ui) {
  const s = scen(task, ui), m = task.answer, rad1 = task.visar || [m], sist = rad1.length - 1, stod = task.stod;
  const ns = notsystem({ kol: rad1.length, bredd: rad1.length > 1 ? 30 : 48 });
  rad1.forEach((t, i) => ns.satt(i, t, t === m ? { farg: stod === 'full' || stod === 'farg', bokstav: stod === 'full' } : { ...HEL, cls: 'svag' }));
  const { k, h } = tangenter({ onPress: tryck, color: task.meet ? rad1 : stod === 'full' || stod === 'farg' ? task.val : false, names: task.meet ? [m] : stod === 'bokstav' ? task.val : false });
  s.lagg(ns.el, h);
  function tryck(t) {
    if (s.last || task.done) return;
    if (task.guide) { if (t !== m) return; k.clear('tapme').mark(m, 'ratt'); ns.puls(null, false).mark(sist, 'ratt'); return ui.finish({ meet: true }, 0.5); }
    ns.visa(0, HEL);
    if (t === m) { k.mark(m, 'ratt'); ns.mark(0, 'ratt'); return ui.finish({ right: true }, 0.5); }
    k.mark(t, 'fel').mark(m, 'ratt').ball(m); ns.puls(0);         // facit: rätt tangent får kulan med bokstaven, och tonen hörs
    ui.quiz.later(() => A.note('keys', m, { dur: 0.9, vel: 0.9 }), 0.6); ui.finish({ right: false }, 1.5);
  }
  if (task.meet) {
    // Möt-kortet: de noter barnet redan kan står nedtonade som en trappa, den nya står sist. Trappan hörs, sedan blinkar den nya tangenten.
    const spela = (lead, first) => {
      if (!first) ui.quiz.stop(); s.las(true); k.clear('lyser', 'tapme'); ns.puls(null, false);
      const tot = rad(ui.quiz, rad1, { gap: 0.42, dur: 0.5, efter: lead, vid: (i, on) => { ns.puls(i, on); k.light(rad1[i], on); } });
      ui.quiz.later(() => ui.sounding(tot - lead), lead); ui.quiz.later(() => { s.las(false); ns.puls(sist); k.mark(m, 'tapme'); }, tot + 0.15);
    };
    ui.listen(() => spela(0)); spela(ui.lead, true);
  } else ui.noListen();
  task.auto = () => s.robot([() => k.press(m)]);
}

// ---------- skrivnot: en tangent lyser, sätt kulan på rätt plats ----------
// Kulan som sätts låter som platsen den hamnar på, så ett fel hörs. Klaviaturen visar bara, den går inte att trycka på.
function ritaSkrivnot(task, ui) {
  const s = scen(task, ui), m = task.answer, rpos = platsAv(m), rkol = task.platser.find((p) => p.pos === rpos).kol;
  const ns = notsystem({ kol: task.platser.length, bredd: 40, onPick: tryck }), { k, h } = tangenter({});
  k.enable(false); h.className = 'ns-klav ns-visar'; s.lagg(ns.el, h); ns.platser(task.platser);
  const spela = (lead, first) => {
    if (!first) ui.quiz.stop(); s.las(true);
    ui.quiz.later(() => { A.note('keys', m, { dur: 0.8, vel: 0.9 }); k.light(m); if (task.namn || task.guide) k.ball(m); ui.sounding(0.8); }, lead);
    ui.quiz.later(() => { s.las(false); if (task.guide) ns.peka(rkol, rpos); }, lead + 0.5);
  };
  function tryck(pos, kol) {
    if (s.last || task.done || (task.guide && pos !== rpos)) return;
    const t = tonAv(pos); A.note('keys', t, { dur: 0.7, vel: 0.9 });
    ns.platser(null).satt(kol, t, HEL);
    if (task.guide) { ns.mark(kol, 'ratt'); return ui.finish({ meet: true }, 0.7); }
    if (pos === rpos) { ns.mark(kol, 'ratt'); return ui.finish({ right: true }, 0.7); }
    ns.mark(kol, 'fel');                                         // facit: den rätta kulan landar på sin plats och låter
    ui.quiz.later(() => { ns.satt(rkol, m, HEL).mark(rkol, 'ratt').puls(rkol); k.ball(m); A.note('keys', m, { dur: 0.9, vel: 0.9 }); }, 0.8);
    ui.finish({ right: false }, 1.8);
  }
  ui.listen(() => spela(0)); spela(ui.lead, true);
  task.auto = () => s.robot([() => ns.pick(rpos, rkol)]);
}

// ---------- lasmelodi: noter i rad, spela dem i ordning ----------
// Noten som är på tur pulserar. En not som spelats rätt får sin färg och sin bokstav. Första felet är gratis, det andra ger
// facit. Efteråt hörs hela raden.
function ritaMelodi(task, ui) {
  const s = scen(task, ui), toner = task.answer, n = toner.length, farg = task.stod === 'farg' || !!task.meet; let at = 0, slips = 0;
  const ns = notsystem({ kol: n, bredd: 40 }); toner.forEach((m, i) => ns.satt(i, m, { farg, bokstav: !!task.meet }));
  const { k, h } = tangenter({ onPress: tryck, color: farg ? task.val : false }); s.lagg(ns.el, h); ui.noListen();
  const visa = () => { ns.puls(null, false); k.clear('tapme'); if (at < n) { ns.puls(at); if (task.guide) k.mark(toner[at], 'tapme'); } };
  const helaRaden = (efter, gap) => rad(ui.quiz, toner, { gap, dur: gap * 1.2, efter, vid: (i, on) => { ns.puls(i, on); k.light(toner[i], on); } });
  function tryck(m) {
    if (task.done) return;
    if (m === toner[at]) {
      ns.visa(at, HEL).mark(at, 'ratt'); at++; visa(); ui.progress(at / n);
      if (at === n) ui.finish(task.meet ? { meet: true } : { right: true }, helaRaden(0.6, 0.42));
      return;
    }
    if (task.guide) return;
    k.mark(m, 'fel');
    if (++slips === 1) { ui.slip(); ui.quiz.later(() => k.mark(m, 'fel', false), 0.7); return; }
    ui.quiz.stop(); ns.puls(null, false); for (let i = at; i < n; i++) ns.visa(i, HEL);      // facit: alla noter får färg och bokstav, och raden spelas långsamt
    ui.finish({ right: false, part: at / n }, helaRaden(0.6, 0.7));
  }
  visa();
  task.auto = () => s.robot(toner.map((m) => () => k.press(m)));
}

// ---------- Sorterna ----------
addSort('uppner', { label: 'Kulor i notsystemet: upp eller ner', max: 1, meets: ['not_hog'], weight: (step) => (step >= 1 ? 2 : 1), range: [[64, 77]],
  make: (step) => uppnerUppgift(step), meet(task) { task.notes = [64, 76]; }, render: ritaUppner });
addSort('linje', { label: 'På en linje eller i ett mellanrum', max: 1, meets: ['not_pa', 'not_mellan'], weight: (step) => (step >= 1 ? 2 : 1), range: [[64, 77]],
  make: (step) => linjeUppgift(step), meet(task, key) { const pos = key === 'not_pa' ? 6 : 5; Object.assign(task, { pos: [pos], notes: [tonAv(pos)], answer: key === 'not_pa' ? 'pa' : 'mellan' }); }, render: ritaLinje });
addSort('steghopp', { label: 'Steg och hopp', max: STEGHOPP.length - 1, meets: ['not_steg'], meetAt: (step) => (step === 1 ? 'not_hopp' : null), weight: (step) => (step >= 2 ? 2 : 1), range: [[60, 71]],
  make: (step) => steghoppUppgift(step), meet(task, key) { const toner = key === 'not_hopp' ? [64, 67] : [64, 65]; Object.assign(task, { pos: toner.map(platsAv), notes: toner, answer: toner }); }, render: ritaSteghopp });
addSort('lasnot', { label: 'Läs en not', max: LASNOT.length - 1, meets: ['not_c'], meetAt: (step) => ({ 1: 'not_d', 5: 'not_e', 8: 'not_f', 10: 'not_g' })[step] || null, weight: 1, range: [[60, 67]],
  make: (step) => lasnotUppgift(step), meet(task, key) { const m = NOTMOT[key] ?? 60, visar = CG.slice(0, CG.indexOf(m) + 1); Object.assign(task, { answer: m, notes: visar, visar, val: visar, stod: 'full' }); }, render: ritaLasnot });
addSort('skrivnot', { label: 'Sätt noten', max: SKRIVNOT.length - 1, meets: ['not_skriv'], weight: 1, range: [[60, 67]],
  make: (step) => skrivnotUppgift(step), meet(task) { Object.assign(task, { answer: 60, notes: [60, 62], namn: true, platser: [{ kol: 0, pos: 0 }, { kol: 1, pos: 1 }] }); }, render: ritaSkrivnot });
addSort('lasmelodi', { label: 'Läs en melodi', max: LASMELODI.length - 1, meets: ['not_melodi'], weight: (step) => (step >= 2 ? 2 : 1), range: [[60, 67]],
  make: (step) => melodiUppgift(step), meet(task) { Object.assign(task, { answer: [60, 62, 64], notes: [60, 62, 64], val: [60, 62, 64], stod: 'farg' }); }, render: ritaMelodi });

// ---------- Tråden ----------
// Först begrepp utan namn (högt och lågt, linje och mellanrum, steg och hopp), sedan en not i taget med stöd som tas bort.
const R = (sort, step, fran, text, ny = '', mot) => ({ sort, step, fran, text, ny, mot });
// Ordningen sedan 2027-01-02 (Jesper: notövningarna var svåra, man måste ha fattat hur noter fungerar för att göra dem):
// det handfasta först. Noten C och D med färg och bokstav, där tangenten har samma färgprick, kommer direkt efter upp och ner.
// Linje och mellanrum kommer när färgen ska bort, och steg och hopp först när C, D och E är kända, så att ett steg är C till D.
export const NOTER = addTrad({ id: 'noter', namn: 'Noter', om: 'Från att en kula högre upp är en ljusare ton, till att läsa en kort melodi i notsystemet och spela den på tangenterna.', steg: [
  R('uppner', 0, 5, 'Två kulor i ett notsystem, en långt ner och en högt upp. De låter. Tryck på dem.', 'kulor i ett notsystem: högt upp låter ljust', 'not_hog'),
  R('uppner', 0, 5, 'Två toner långt isär hörs. Vilken bild stämmer, den som går upp eller den som går ner?'),
  R('uppner', 1, 6, 'Tre toner hörs. Fyra bilder att välja på.', 'tre toner i rad'),
  R('lasnot', 0, 6, 'Noten C sitter på en egen liten linje under systemet. Tryck på C.', 'noten C', 'not_c'),
  R('lasnot', 0, 6, 'Noten C med färg och bokstav. Tangenten har samma färgprick.'),
  R('lasnot', 1, 6, 'Noten D hänger under nedersta linjen. Tryck på D.', 'noten D', 'not_d'),
  R('lasnot', 1, 6, 'C eller D, med färg och bokstav. Tangenterna har färgprickar.'),
  R('lasnot', 2, 6, 'C eller D, bara färg. Tangenterna har färgprickar.', 'utan bokstav i noten'),
  R('linje', 0, 5, 'En kula på en linje. Linjen lyser. Tryck på bilden.', 'en kula kan sitta på en linje', 'not_pa'),
  R('linje', 0, 5, 'En kula i ett mellanrum. Mellanrummet lyser. Tryck på bilden.', 'en kula kan sitta i ett mellanrum', 'not_mellan'),
  R('linje', 0, 5, 'En kula. Sitter den på en linje eller i ett mellanrum?'),
  R('linje', 1, 6, 'Fyra kulor. Tryck på alla som sitter på en linje (eller i ett mellanrum, bilden visar vilket).', 'leta bland flera kulor'),
  R('lasnot', 3, 7, 'C eller D som svart not. Tangenterna har bokstäver.', 'svart not: platsen avgör'),
  R('lasnot', 4, 7, 'C eller D, utan stöd.', 'utan stöd'),
  R('skrivnot', 0, 7, 'Tangenten C lyser. Tryck på platsen som blinkar i notsystemet.', 'sätta noten själv', 'not_skriv'),
  R('skrivnot', 0, 7, 'En tangent lyser (C eller D, med bokstav). Två platser att välja på.'),
  R('lasnot', 5, 7, 'Noten E sitter på nedersta linjen. Tryck på E.', 'noten E', 'not_e'),
  R('lasnot', 5, 7, 'C, D eller E, med färg och bokstav.'),
  R('lasnot', 6, 7, 'C, D eller E som svart not. Tangenterna har bokstäver.'),
  R('lasnot', 7, 7, 'C, D eller E, utan stöd.'),
  R('skrivnot', 1, 7, 'En tangent lyser (C, D eller E). Tre platser att välja på.', 'tre platser'),
  R('steghopp', 0, 6, 'Från en linje till mellanrummet bredvid är ett steg. Tryck på tangenterna som blinkar.', 'ett steg är tangenten bredvid', 'not_steg'),
  R('steghopp', 0, 6, 'Två toner ett steg isär. Den första tangenten lyser. Spela båda.'),
  R('steghopp', 1, 6, 'Från en linje till nästa linje är ett hopp. Tryck på tangenterna som blinkar.', 'ett hopp går över en tangent', 'not_hopp'),
  R('steghopp', 1, 6, 'Två toner, ett steg eller ett hopp isär. Den första lyser.'),
  R('steghopp', 2, 7, 'Tre toner med steg och hopp. Den första lyser.', 'tre toner i rad'),
  R('lasmelodi', 0, 7, 'Tre noter i rad. Spela dem från vänster. Tangenten som blinkar är på tur.', 'flera noter i rad', 'not_melodi'),
  R('lasmelodi', 0, 7, 'Två noter i rad (C, D, E) med färg. Spela dem i ordning.'),
  R('lasmelodi', 1, 7, 'Två svarta noter i rad.', 'utan färg'),
  R('lasmelodi', 2, 8, 'Tre svarta noter i rad (C, D, E).', 'tre noter'),
  R('lasnot', 8, 8, 'Noten F sitter i första mellanrummet. Tryck på F.', 'noten F', 'not_f'),
  R('lasnot', 8, 8, 'C till F, med färg.'),
  R('lasnot', 9, 8, 'C till F, utan stöd.'),
  R('lasnot', 10, 8, 'Noten G sitter på andra linjen. Tryck på G.', 'noten G', 'not_g'),
  R('lasnot', 10, 8, 'C till G, med färg.'),
  R('lasnot', 11, 8, 'C till G, utan stöd.'),
  R('skrivnot', 2, 8, 'En tangent lyser (C till G, med bokstav). Fem platser att välja på.', 'fem platser'),
  R('skrivnot', 3, 8, 'En tangent lyser utan bokstav. Fem platser.', 'tangenten utan bokstav'),
  R('lasmelodi', 3, 8, 'Tre noter i rad ur C till G.', 'fem toner att välja bland'),
  R('lasmelodi', 4, 8, 'Fyra noter i rad ur C till G.', 'fyra noter'),
  R('lasmelodi', 5, 8, 'Början på en visa, fyra noter. Efteråt hörs den.', 'en riktig melodi'),
] });
