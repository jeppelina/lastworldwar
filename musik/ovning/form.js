// Tråden Form: musikens delar. Musik är byggd av delar som kommer tillbaka. Barnet hör om en del är samma som förra
// eller en ny, ser delarna som färgade plattor, lägger plattorna i den ordning de hördes, pusslar ihop en melodi av
// dess bitar och bygger till sist en egen liten låt av delar. Se MODULER.md.
//   fo_lika    kort: samma del två gånger, eller en röd och en ny (blå)?
//   fo_rad     kort: vilken rad av plattor hördes (tre eller fyra delar)?
//   fo_lagg    yta: lägg plattorna i den ordning delarna hördes
//   fo_pussel  yta: en känd melodi i bitar som ska läggas i ordning
//   fo_lat     yta: bygg en egen låt av tre delar, fritt eller inom en ram
// En del är en fras på en takt (fyra slag). Färgen hör till platsen i formen, inte till en viss melodi: den första
// delen är röd (cirkel), den första nya blå (fyrkant), nästa nya gul (triangel). Tonernas färger ur ton.js används inte.
// Allt som blinkar i takt läggs på plattans klocka (klocka.js), så att uppgifterna går också med ljudet av.
// Det som går att räkna på ligger i rena funktioner och provas i form.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad } from './bas.js';
import { el, tap, addStyle, pick, shuffle, INK } from './ton.js';
import { klocka, nyRunda, tonVid, trumVid, utvag, synk } from './klocka.js';
addStyle(new URL('./form.css', import.meta.url));

// ---------- Delarna ----------
// Åtta små låtar. Varje låt har tre delar som passar ihop (a, b, c: samma tonart, samma puls, en takt var) och a2, som
// har samma rytm som a men en annan melodi. inst2 och skift2 är det mycket annorlunda ljudet i de första stegen: ett
// annat instrument i ett annat tonläge. bas = grundtonen under a, b och c när låten spelas med komp.
// Skriften: C = ett slag, C2 = två, C/ = ett halvt, C. = ett och ett halvt. C, = oktaven under, C' = oktaven över.
export const LATAR = [
  { id: 'trappan', inst: 'piano', inst2: 'flute', skift2: 12, bas: 'C F A', a: 'C E G/ E/ C', a2: "C' A G/ F/ D", b: 'A/ G/ F D2', c: "E. F/ G C'" },
  { id: 'gungan', inst: 'guitar', inst2: 'bass', skift2: -24, bas: 'G D E', a: "G/ A/ B/ D'/ B G", a2: "D'/ C'/ B/ A/ B D'", b: "A C'/ B/ A2", c: 'B G A D' },
  { id: 'riffet', inst: 'crunch', inst2: 'flute', skift2: 12, bas: 'A C G', a: 'A,/ A,/ C D/ C/ A,', a2: 'E/ E/ G E/ D/ C', b: 'C/ D/ E G2', c: 'G. E/ D E' },
  { id: 'vagen', inst: 'epiano', inst2: 'brass', skift2: -12, bas: 'F C D', a: 'F/ G/ A/ G/ F2', a2: "C'/ A/ C'/ A/ G2", b: "A C' Bb/ A/ G", c: "D' C'/ A/ C'2" },
  { id: 'skuggan', inst: 'piano', inst2: 'bass', skift2: -24, bas: 'D A F', a: 'D F E D', a2: 'A F G A', b: 'F/ G/ A/ G/ F E', c: "A/ A/ C' A2" },
  { id: 'hoppet', inst: 'guitar', inst2: 'brass', skift2: -12, bas: 'C G D', a: 'E G/ E/ C2', a2: "G A/ C'/ A2", b: 'D/ D/ E D/ E/ G', c: 'A/ G/ E/ G/ D2' },
  { id: 'stenen', inst: 'crunch', inst2: 'piano', skift2: 12, bas: 'E G D', a: 'E. G/ A E', a2: 'B. A/ G B', b: 'G/ A/ B/ A/ G D', c: "B D' B A" },
  { id: 'klockan', inst: 'piano', inst2: 'crunch', skift2: -12, bas: 'C G A', a: 'G/ G/ E C2', a2: 'C/ D/ E G2', b: 'F E D G', c: 'A A G/ F/ E' },
];
// Melodierna till pusslet: traditionella och äldre än hundra år. En takt per sträng. bas = en baston per halv takt.
export const MELODIER = {
  blinka: { namn: 'Blinka lilla stjärna', bpm: 132, takter: ['C C G G', 'A A G2', 'F F E E', 'D D C2'], bas: 'C C F C F C G C' },
  jakob: { namn: 'Broder Jakob', bpm: 132, takter: ['C D E C', 'C D E C', 'E F G2', 'E F G2'], bas: 'C C C C C C C C' },
  bjornen: { namn: 'Björnen sover', bpm: 132, takter: ['C C C E', 'D D D F', 'E E D D', 'C4'], bas: 'C C G G C G C C' },
  lamm: { namn: 'Mary had a little lamb', bpm: 138, takter: ['E D C D', 'E E E2', 'D D D2', 'E G G2'], bas: 'C C C C G G C C' },
};
// Formerna som kan komma på varje steg. R = röd (första delen), B = blå (första nya), G = gul (nästa nya).
export const FORMER = {
  rad: [['RRB', 'RBR', 'RBB'], ['RRB', 'RBR', 'RBB'], ['RRBR', 'RBRB', 'RBBR', 'RRBB'], ['RBGR', 'RBGB', 'RBRG', 'RRBG', 'RBBG', 'RBGG']],
  lagg: [['RRB', 'RBR', 'RBB'], ['RRBR', 'RBRB', 'RBBR', 'RRBB', 'RBRR'], ['RBGR', 'RBGB', 'RBRG', 'RRBG', 'RBBG', 'RBGG'], ['RBRGR', 'RBRGR', 'RBRBR']],
};
// Ramarna i fo_lat: f = fri plats, r = ska vara röd, x = får inte vara röd.
export const RAMAR = ['ffff', 'rffr', 'rxrxr'];
const FARGER = ['R', 'B', 'G'], DELAV = { R: 'a', B: 'b', G: 'c' };
// Tempot efter antalet delar: fler delar går raskare, så att lyssnandet inte blir för långt.
export const TEMPO = [0, 0, 120, 126, 144, 152];
const FORE = 0.1;                          // sekunder från att ljudet läggs till första tonen

// ---------- Det som går att räkna på ----------
const HALV = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// En sträng blir toner: [{ m, len, at }]. len = längden i slag, at = slaget där tonen börjar.
export function tolka(str) {
  let at = 0;
  return str.trim().split(/\s+/).filter((x) => x !== '|').map((ord) => {
    const x = /^([A-G])([#b]?)([,']?)(\d+|\/|\.)?$/.exec(ord); if (!x) throw new Error('Kan inte läsa tonen "' + ord + '"');
    const len = x[4] === '/' ? 0.5 : x[4] === '.' ? 1.5 : x[4] ? +x[4] : 1;
    const ton = { m: 60 + HALV[x[1]] + (x[2] === '#' ? 1 : x[2] === 'b' ? -1 : 0) + (x[3] === ',' ? -12 : x[3] === "'" ? 12 : 0), len, at };
    at += len; return ton;
  });
}
export const slagI = (toner) => toner.reduce((s, t) => s + t.len, 0);
const TOLKAT = {}, toner = (str) => TOLKAT[str] || (TOLKAT[str] = tolka(str));
const basTon = (bokstav) => 36 + HALV[bokstav];
// En bit som går att spela: en del ur en låt (d = { del: 'a' | 'a2' | 'b' | 'c', alt }). alt = det annorlunda ljudet.
export function delBit(L, d) {
  const rot = basTon(L.bas.split(' ')[d.del === 'b' ? 1 : d.del === 'c' ? 2 : 0]);
  return { toner: toner(L[d.del]), slag: 4, inst: d.alt ? L.inst2 : L.inst, skift: d.alt ? L.skift2 : 0, bas: [rot, rot] };
}
// En bit ur en melodi: takterna i listan, efter varandra.
export function melodiBit(id, takter) {
  const M = MELODIER[id], bas = M.bas.split(' ');
  return { toner: toner(takter.map((t) => M.takter[t]).join(' ')), slag: 4 * takter.length, inst: 'piano', skift: 0, bas: takter.flatMap((t) => [basTon(bas[2 * t]), basTon(bas[2 * t + 1])]) };
}
// Hur en bit ur en melodi låter, som text. Två bitar med samma text går att byta mot varandra (som de två första i Broder Jakob).
export const lateSom = (id, takter) => takter.map((t) => MELODIER[id].takter[t]).join(' | ');
// En form är giltig om den börjar med röd och de nya färgerna kommer i ordning: blå före gul.
export function giltigForm(form) { let hogst = -1; for (const c of form) { const i = FARGER.indexOf(c); if (i < 0 || i > hogst + 1) return false; hogst = Math.max(hogst, i); } return form.length > 0; }
// Bedömningar. Alla svarar { right, fel: [platser som är fel], part: andelen som blev rätt }.
// Lägg delarna: raden ska vara formen. Första platsen är redan lagd, så den räknas inte i andelen.
export function laggRatt(form, rad) {
  const fel = []; for (let i = 0; i < form.length; i++) if (rad[i] !== form[i]) fel.push(i);
  return { right: !fel.length, fel, part: 1 - fel.length / Math.max(1, form.length - 1) };
}
// Pusslet: rad = bitarnas nummer i den ordning barnet lade dem. Rätt om varje plats låter som den ska.
export function pusselRatt(id, bitar, rad) {
  const fel = []; bitar.forEach((b, i) => { if (rad[i] == null || !bitar[rad[i]] || lateSom(id, bitar[rad[i]]) !== lateSom(id, b)) fel.push(i); });
  return { right: !fel.length, fel, part: 1 - fel.length / bitar.length };
}
// Egen låt: alla rader som följer ramen är rätt.
export function ramOk(ram, rad) {
  const fel = []; [...ram].forEach((k, i) => { const x = rad[i]; if (!FARGER.includes(x) || (k === 'r' && x !== 'R') || (k === 'x' && x === 'R')) fel.push(i); });
  return { right: !fel.length, fel, part: 1 - fel.length / ram.length };
}
// Facit till en rad som bröt mot ramen: barnets rad med de felaktiga platserna rättade.
export const ramFacit = (ram, rad) => [...ram].map((k, i) => (k === 'r' ? 'R' : (k === 'x' && rad[i] === 'R') || !FARGER.includes(rad[i]) ? (i % 4 === 1 ? 'B' : 'G') : rad[i]));
// Ungefär hur många sekunder uppgiften tar för ett barn som kan den: lyssna, trycka och bekräfta (rösten oräknad).
export function tidFor(t) {
  const slag = 60 / t.bpm;
  if (t.delar) return FORE + t.delar.length * 4 * slag + 1.5;
  if (t.form) return FORE + t.form.length * 4 * slag + (t.form.length - 1) * 1.3 + 1;
  if (t.bitar) return (t.lyssna ? FORE + 16 * slag : t.bitar.length * 1.5) + t.bitar.length * 1.5 + 1;
  return t.ram.length * 1.3 + FORE + (t.ram.length * 4 + 1) * slag + 1;
}
export const lyssnaFor = (t) => (t.delar || t.form ? (t.delar || t.form).length * 4 : t.bitar && t.lyssna ? 16 : 0) * (60 / t.bpm);

// ---------- Texter ----------
addText({
  sv: { q_fo_lika: 'Samma del eller en ny?', q_fo_rad: 'Vilken rad hörde du?', q_fo_lagg: 'Lägg delarna', q_fo_pussel: 'Lägg melodin i ordning', q_fo_pussel_utan: 'Vilken melodi blir det?',
    q_fo_lat: 'Bygg en egen låt', q_fo_lat_ram: 'Börja och sluta med röd', q_fo_lat_rondo: 'Röd kommer tillbaka',
    m_fo_samma: 'Samma del två gånger', m_fo_ny: 'Röd del, sedan en ny del', m_fo_rad: 'Plattorna visar delarna', m_fo_gul: 'Gul är en tredje del', m_fo_lagg: 'Lägg plattorna som du hörde',
    m_fo_rondo: 'Röd kommer tillbaka', m_fo_pussel: 'Melodin är i bitar', m_fo_lat: 'Bygg en låt av delar', m_fo_ram: 'Röd kant betyder röd del', m_fo_ram2: 'Röd, en annan, röd igen' },
  en: { q_fo_lika: 'Same part or a new one?', q_fo_rad: 'Which row did you hear?', q_fo_lagg: 'Lay out the parts', q_fo_pussel: 'Put the tune in order', q_fo_pussel_utan: 'Which tune is it?',
    q_fo_lat: 'Build your own song', q_fo_lat_ram: 'Start and end with red', q_fo_lat_rondo: 'Red comes back',
    m_fo_samma: 'The same part twice', m_fo_ny: 'Red part, then a new part', m_fo_rad: 'The tiles show the parts', m_fo_gul: 'Yellow is a third part', m_fo_lagg: 'Lay the tiles as you heard',
    m_fo_rondo: 'Red comes back', m_fo_pussel: 'The tune is in pieces', m_fo_lat: 'Build a song from parts', m_fo_ram: 'Red edge means red part', m_fo_ram2: 'Red, another, red again' },
});

// ---------- Bilder ----------
// En platta: färg och en enkel form, så att plattorna går att skilja åt också utan färgseende.
const FARG = { R: '#e0483c', B: '#2f6fd0', G: '#f2b824' };
const FIGUR = { R: '<circle cx="30" cy="31" r="12.5"/>', B: '<rect x="18.5" y="19.5" width="23" height="23" rx="3"/>', G: '<path d="M30 16.5 L44.5 42 H15.5Z"/>' };
const bricka = (fyll, inne, farg = '#fffdf4') => `<rect x="3" y="3" width="54" height="54" rx="12" fill="${fyll}" stroke="${INK}" stroke-width="3"/><rect x="8" y="7" width="44" height="11" rx="5.5" fill="#fff" opacity=".24"/><g fill="${farg}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round">${inne}</g>`;
const svg = (body) => `<svg class="fo-svg" viewBox="0 0 60 60" aria-hidden="true">${body}</svg>`;
const platta = (k) => svg(bricka(FARG[k], FIGUR[k]));
// En rad plattor på ett kort. Varje platta har sitt nummer (data-i), så att den kan blinka när dess del låter.
export const radSvg = (form) => { const w = form.length * 64 - 4; return `<svg class="fo-ic" viewBox="0 0 ${w} 60" style="--kvot:${(w / 60).toFixed(2)}" aria-hidden="true">${[...form].map((k, i) => `<g transform="translate(${i * 64} 0)"><g class="fo-p" data-i="${i}">${bricka(FARG[k], FIGUR[k])}</g></g>`).join('')}</svg>`; };
// Pusslets bitar: alla i samma färg, med var sin symbol utan ordning (stjärna, hjärta, måne, droppe, blixt, blomma).
const stjarna = `<path d="M${Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 7.5 : 17.5, a = -Math.PI / 2 + (i * Math.PI) / 5; return (30 + r * Math.cos(a)).toFixed(1) + ' ' + (32 + r * Math.sin(a)).toFixed(1); }).join(' L')}Z"/>`;
const SYMBOL = [stjarna, '<path d="M30 47 C12 34 14 17 23 17 C27 17 30 20 30 23.5 C30 20 33 17 37 17 C46 17 48 34 30 47Z"/>', '<path d="M36 13 A18 18 0 1 0 47 40 A16 16 0 0 1 36 13Z"/>',
  '<path d="M30 12 C30 12 17 28 17 36 A13 13 0 0 0 43 36 C43 28 30 12 30 12Z"/>', '<path d="M34 11 L18 33 H28 L25 50 L42 27 H32Z"/>',
  '<circle cx="30" cy="20" r="7.5"/><circle cx="41.5" cy="31" r="7.5"/><circle cx="30" cy="42" r="7.5"/><circle cx="18.5" cy="31" r="7.5"/><circle cx="30" cy="31" r="5.5" fill="#f3ead2"/>'];
const bitBild = (k) => svg(bricka('#f3ead2', SYMBOL[k], '#6b5ca5'));
// En tom plats i en ram: en svag röd platta där röd ska ligga, en svag blå och en svag gul där det inte får vara röd.
const liten = (k, x) => `<g transform="translate(${x} 17) scale(.44)">${bricka(FARG[k], FIGUR[k])}</g>`;
const tomPlats = (k) => (k === 'r' ? `<svg class="fo-svg fo-spoke" viewBox="0 0 60 60" aria-hidden="true">${bricka(FARG.R, FIGUR.R)}</svg>` : k === 'x' ? `<svg class="fo-svg fo-spoke" viewBox="0 0 60 60" aria-hidden="true">${liten('B', 3)}${liten('G', 31)}</svg>` : '');
const PIL = `<svg class="fo-svg" viewBox="0 0 40 40" aria-hidden="true"><path d="M14 9 L31 20 L14 31Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;

// ---------- Ljud ----------
// Toner som hålls ut räknas fram med sin längd. De värms med en tyst spelning (som i klang.js), de andra med A.warm.
const HALLNA = { organ: 1, flute: 1, brass: 1, lead: 1 }, TRUMMOR = ['kick', 'snare', 'hat', 'crash'], VARMT = new Set();
const tonLangd = (n, slag) => Math.max(0.12, n.len * slag * 0.92);
function varmLista(bitar, slag, komp) {
  const ut = [], en = (nyckel, fn) => { if (!VARMT.has(nyckel)) ut.push(() => { if (VARMT.has(nyckel)) return; VARMT.add(nyckel); fn(); }); };
  for (const b of bitar) {
    for (const n of b.toner) {
      const m = n.m + b.skift, dur = tonLangd(n, slag);
      if (HALLNA[b.inst]) en(`${b.inst}:${m}:${Math.ceil(dur * 20)}`, () => A.note(b.inst, m, { when: A.now(), dur, vel: 0.85, gain: 0.0001 }));
      else en(`${b.inst}:${m}`, () => A.warm(b.inst, [m]));
    }
    if (komp) for (const m of b.bas) en('bassline:' + m, () => A.warm('bassline', [m]));
  }
  if (komp) for (const d of TRUMMOR) en('d:' + d, () => A.drum(d, { when: A.now(), vel: 0.001 }));
  return ut;
}
// Räknar fram ljuden genast, innan de läggs i tid.
function varm(bitar, slag, komp) { if (A.ready()) for (const f of varmLista(bitar, slag, komp)) f(); }
// Räknar fram ljuden i små bitar i bakgrunden (medan rösten läser frågan), så att inget hackar när de ska låta.
async function forvarm(bitar, slag, komp) { if (!A.ready()) return; for (const f of varmLista(bitar, slag, komp)) { f(); await new Promise((r) => setTimeout(r)); } }
// Så många sekunder tar en följd av bitar. Med komp kommer ett slutslag efter sista takten.
export const langd = (bitar, slag, komp) => (bitar.reduce((s, b) => s + b.slag, 0) + (komp ? 1 : 0)) * slag;
// Lägger en följd av bitar i tid från t0 på plattans klocka. Med komp: bas och trummor under, och ett slutslag.
// Svarar med ljudens handtag, bitarnas starttider (sekunder efter t0) och när allt är slut.
function laggFoljd(bitar, t0, slag, komp) {
  const h = [], start = []; let b = 0;
  for (const bit of bitar) {
    start.push(b * slag);
    for (const n of bit.toner) h.push(tonVid(bit.inst, n.m + bit.skift, { when: t0 + (b + n.at) * slag, dur: tonLangd(n, slag), vel: 0.85 }));
    if (komp) for (let k = 0; k < bit.slag; k += 0.5) {
      const t = t0 + (b + k) * slag;
      h.push(trumVid('hat', { when: t, vel: k % 1 ? 0.2 : 0.38 }));
      if (k % 2 === 0) h.push(trumVid('kick', { when: t, vel: 0.8 }), tonVid('bassline', bit.bas[(k / 2) % bit.bas.length], { when: t, dur: slag * 1.8, vel: 0.8 }));
      if (k % 2 === 1) h.push(trumVid('snare', { when: t, vel: 0.6 }));
    }
    b += bit.slag;
  }
  if (komp && bitar.length) { const t = t0 + b * slag; h.push(trumVid('crash', { when: t, vel: 0.55 }), trumVid('kick', { when: t, vel: 0.85 }), tonVid('bassline', bitar[0].bas[0], { when: t, dur: slag * 2, vel: 0.85 })); }
  return { h: h.filter(Boolean), start, slut: langd(bitar, slag, komp) };
}

// ---------- Korten: fo_lika och fo_rad ----------
// Sorterna ritas som vanliga kort. Uppgiften låter på sitt eget sätt (task.sound), och plattan på varje kort blinkar
// när dess del låter: under lyssnandet på alla kort (samma plats på varje, så inget avslöjas), i facit på det rätta.
function kortljud(t) {
  const L = LATAR[t.lat], slag0 = 60 / t.bpm, bitar = t.delar.map((d) => delBit(L, d)); let varmt = false;
  // Motorn frågar efter längden när kortet ritas. Då börjar ljuden räknas fram, medan rösten läser frågan.
  t.len = (k) => { if (!varmt) { varmt = true; forvarm(bitar, slag0); } return FORE + bitar.length * 4 * slag0 * k; };
  t.sound = (slow, quiz, cards) => {
    const slag = slag0 * (slow ? 1.6 : 1), kort = cards || (quiz && quiz.facit ? [quiz.facit] : []), yta = kort[0] && kort[0].parentNode;
    if (yta && yta.querySelectorAll) for (const e of yta.querySelectorAll('.fo-nu')) e.classList.remove('fo-nu');
    varm(bitar, slag);
    const t0 = nyRunda(FORE + utvag()), f = laggFoljd(bitar, t0, slag), v = t0 - klocka();
    f.start.forEach((s, i) => {
      const ps = kort.flatMap((c) => [...c.querySelectorAll(`.fo-p[data-i="${i}"]`)]); if (!ps.length || !quiz) return;
      synk(quiz, () => ps.forEach((p) => p.classList.add('fo-nu')), v + s); synk(quiz, () => ps.forEach((p) => p.classList.remove('fo-nu')), v + s + 4 * slag - 0.14);
    });
    return v + f.slut;
  };
  return t;
}
let sistLat = -1;                          // samma låt kommer inte två gånger i rad
const nyLat = () => { let i; do i = Math.floor(Math.random() * LATAR.length); while (i === sistLat); sistLat = i; return i; };
const radKort = (form) => ({ id: form, html: radSvg(form) });

// Samma del eller en ny? Steg 0: den nya delen har annat instrument, annat tonläge och annan rytm. 1: samma
// instrument, annan melodi och rytm. 2: samma instrument och samma rytm, bara melodin är en annan.
function likaUppgift(s, lika = Math.random() < 0.5) {
  const andra = lika ? { del: 'a' } : s <= 0 ? { del: 'b', alt: true } : s === 1 ? { del: 'b' } : { del: 'a2' };
  return kortljud({ notes: [], lat: nyLat(), bpm: TEMPO[2], delar: [{ del: 'a' }, andra], answer: lika ? 'samma' : 'ny', opts: [{ id: 'samma', html: radSvg('RR') }, { id: 'ny', html: radSvg('RB') }] });
}
addSort('fo_lika', {
  label: 'Form: samma del eller en ny', max: 2, meets: ['fo_samma', 'fo_ny'], weight: 1,
  make: (s) => likaUppgift(s),
  meet(t, m) { const u = likaUppgift(0, m === 'fo_samma'); u.opts = u.opts.filter((o) => o.id === u.answer); Object.assign(t, u); },
});

// Vilken rad hörde du? Steg 0: tre delar, den blå har annat instrument. 1: samma instrument. 2: fyra delar, fyra kort.
// 3: tre olika delar (röd, blå, gul) i fyra delar, fyra kort av sex möjliga.
function radUppgift(s, form = pick(FORMER.rad[s]), alt = s === 0) {
  const alla = FORMER.rad[s] || [form], val = alla.length > 4 ? shuffle([form, ...shuffle(alla.filter((x) => x !== form)).slice(0, 3)]) : shuffle(alla);
  return kortljud({ notes: [], lat: nyLat(), bpm: TEMPO[form.length], form, delar: [...form].map((c) => ({ del: DELAV[c], alt: alt && c === 'B' })), answer: form, opts: val.map(radKort) });
}
addSort('fo_rad', {
  label: 'Form: vilken rad', max: 3, meets: ['fo_rad'], meetAt: (s) => (s === 3 ? 'fo_gul' : null), weight: 2,
  make: (s) => radUppgift(s),
  meet(t, m) { const form = m === 'fo_gul' ? 'RBG' : 'RBR', u = radUppgift(-1, form, m !== 'fo_gul'); u.opts = [radKort(form)]; Object.assign(t, u); },
});

// ---------- Ytan: en rad platser, bitar att lägga, en pil och en bock ----------
// Delas av fo_lagg, fo_pussel och fo_lat. Ett tryck på en bit lägger den på nästa plats och låter den. Ett tryck på en
// lagd plats tar bort den och allt efter. Pilen spelar barnets rad, högtalaren spelar förlagan, bocken bekräftar.
// o: namn, n (antal platser), fast (bitar som ligger från början), val ([{ id, html, bit }], bitarna att välja bland),
//   engang (en bit kan bara läggas en gång), ram (platsernas ram), forlaga (det som ska höras: bitarnas id i ordning),
//   lyssnaForst, komp (bas och trummor när raden spelas), maste (raden ska ha spelats innan bocken gäller),
//   slip (första felet är gratis), behall (efter ett gratis fel ligger det som var rätt kvar), beloning (rätt rad spelas
//   med komp), bedom(rad), facit(rad), visa(rad) (bitarna som pekas ut på möt-kortet), autoVal(rad) (testrobotens val).
function bord(task, ui, o) {
  const Q = ui.quiz, later = (fn, s) => Q.later(fn, Math.max(0, s)), guide = !!task.guide, slag = 60 / task.bpm;
  const n = o.n, fastN = o.fast.length, VAL = Object.fromEntries(o.val.map((v) => [v.id, v])), bitarAv = (ids) => ids.map((id) => VAL[id].bit);
  const root = el('div', `fo fo-${o.namn} wait`), radEl = el('div', 'fo-rad'), nere = el('div', 'fo-nere'), valEl = el('div', 'fo-val'), knappar = el('div', 'fo-knappar');
  const knapp = (cls, html, fn) => { const b = el('button', cls, html); b.type = 'button'; tap(b, fn); return b; };
  const platser = Array.from({ length: n }, (_, i) => radEl.appendChild(knapp('fo-plats' + (o.ram ? ' fo-ram-' + o.ram[i] : '') + (i < fastN ? ' fo-fast' : ''), '', () => tryckPlats(i))));
  const bitar = o.val.map((v) => { const b = knapp('fo-bit', v.html, () => tryckBit(v.id)); b.dataset.id = v.id; return valEl.appendChild(b); });
  const pil = knapp('fo-pil', PIL, tryckPil), bock = knapp('fo-bock', '✓', tryckBock);
  root.style.setProperty('--n', n); root.style.setProperty('--k', o.val.length);
  knappar.append(pil, bock); nere.append(valEl, knappar); root.append(radEl, nere); ui.el.appendChild(root);

  let rad = [...o.fast], open = false, gen = 0, ljud = [], slips = 0, spelad = false, spelar = false, efter = null, autoPa = false;
  // En rörelse som börjar om vid varje tryck. Klassen tas bort när rörelsen är slut (ingen timer att städa bort),
  // annars står den i vägen för pulsen som pekar ut nästa tryck.
  const ryck = (e, cls) => { if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); e.addEventListener('animationend', () => e.classList.remove(cls), { once: true }); };
  const rita = () => {
    const full = rad.length >= n, villSpela = !!o.maste && full && !spelad, far = guide && open && !full ? o.visa(rad) : [];
    platser.forEach((p, i) => {
      const id = rad[i] ?? null;
      if (p.dataset.id !== String(id)) { p.dataset.id = String(id); p.innerHTML = id !== null ? VAL[id].html : o.ram ? tomPlats(o.ram[i]) : ''; }
      p.classList.toggle('fo-lagd', id !== null); p.classList.toggle('fo-nasta', open && i === rad.length);       // nästa plats syns alltid: där hamnar biten
    });
    for (const b of bitar) { b.classList.toggle('fo-borta', !!o.engang && rad.includes(b.dataset.id)); b.classList.toggle('tapme', far.includes(b.dataset.id)); }
    pil.classList.toggle('fo-redo', rad.length > 0); pil.classList.toggle('tapme', open && villSpela && !spelar);
    bock.classList.toggle('fo-redo', full && !villSpela); bock.classList.toggle('tapme', open && full && !villSpela);
  };
  // Tystar det som ytan själv spelar (inte rösten) och släcker det som blinkar. Väntande blinkningar hör till en äldre omgång.
  const tysta = () => { gen++; for (const h of ljud) { try { h.stop(); } catch { /* redan slut */ } } ljud = []; spelar = false; for (const e of root.querySelectorAll('.fo-nu')) e.classList.remove('fo-nu'); };
  // Spelar en följd av bitar. blink(i) = det som lyser medan bit nummer i låter. slut körs när allt har låtit klart.
  // Svarar med hur många sekunder det tar.
  const spela = (lista, { slow = false, komp = false, blink = null, slut = null } = {}) => {
    tysta(); const g = gen, sl = slag * (slow ? 1.5 : 1);
    varm(lista, sl, komp);
    const t0 = nyRunda(FORE + utvag()), f = laggFoljd(lista, t0, sl, komp), v = t0 - klocka(); ljud = f.h;
    f.start.forEach((s, i) => {
      const e = blink && blink(i); if (!e) return;
      synk(Q, () => { if (g === gen) e.classList.add('fo-nu'); }, v + s); synk(Q, () => { if (g === gen) e.classList.remove('fo-nu'); }, v + s + lista[i].slag * sl - 0.12);
    });
    if (slut) later(() => { if (g === gen) slut(); }, v + f.slut);
    return v + f.slut;
  };
  const vidPlats = (i) => platser[i];
  const oppna = () => { if (task.done) return; open = true; root.classList.remove('wait'); rita(); };
  // Förlagan hörs och platserna lyser i tur och ordning. Ytan är låst så länge, och öppningen läggs om varje gång.
  const lyssna = (slow) => { open = false; root.classList.add('wait'); const s = spela(bitarAv(o.forlaga), { slow, blink: vidPlats }); rita(); ui.sounding(s); later(oppna, s - 0.25); };
  // Utan förlaga (egen låt) spelar högtalaren de delar som finns att välja bland, en i taget.
  const visaDelar = (slow) => { const s = spela(o.val.map((v) => v.bit), { slow, blink: (i) => bitar[i] }); rita(); ui.sounding(s); };
  const fram = () => { if (ui.progress) ui.progress((rad.length - fastN) / Math.max(1, n - fastN)); };

  function tryckBit(id) {
    const b = bitar.find((x) => x.dataset.id === id); ryck(b, 'fo-ner');
    if (task.done || !open) return;                              // under lyssnandet svarar biten med en rörelse, utan ljud
    // Raden är full, eller fel bit på ett möt-kort: biten låter bara.
    if (rad.length >= n || (guide && !o.visa(rad).includes(id))) { spela([VAL[id].bit], { blink: () => b }); rita(); return; }
    rad.push(id); spelad = false; const p = platser[rad.length - 1];
    spela([VAL[id].bit], { blink: () => p }); rita(); fram();
  }
  function tryckPlats(i) {
    ryck(platser[i], 'fo-ner');
    if (task.done || !open || i >= rad.length) return;
    if (i < fastN || guide) { spela([VAL[rad[i]].bit], { blink: () => platser[i] }); rita(); return; }      // den fasta första plattan låter bara
    tysta(); rad.length = i; spelad = false; rita(); fram();
  }
  function tryckPil() {
    ryck(pil, 'fo-ner');
    if (task.done || !open || !rad.length) return;
    const hel = rad.length >= n;
    spela(bitarAv(rad), { komp: !!o.komp, blink: vidPlats, slut: () => { spelar = false; if (hel) spelad = true; rita(); } }); spelar = true; rita();
  }
  function tryckBock() {
    ryck(bock, 'fo-ner');
    if (task.done || !open) return;
    if (rad.length < n) { ryck(bock, 'fo-nej'); ryck(platser[rad.length], 'fo-skaka'); return; }      // raden är inte full: nästa plats visar sig
    if (o.maste && !spelad) { if (spelar) ryck(bock, 'fo-nej'); else tryckPil(); return; }          // låten ska höras en gång först
    svara();
  }
  function svara() {
    const d = o.bedom(rad);
    if (d.right) {
      open = false; root.classList.add('fo-klar'); let s = 0.4;
      if (o.beloning && !guide) s = spela(bitarAv(rad), { komp: true, blink: vidPlats }) + 0.3;      // rätt: hela melodin hörs med komp
      rita(); return ui.finish(guide ? { meet: true } : { right: true }, s);
    }
    if (guide) return ryck(bock, 'fo-nej');
    tysta(); open = false; for (const i of d.fel) ryck(platser[i], 'fo-skaka'); rita();
    if (o.slip && slips === 0) {
      // Första felet är gratis: raden töms (eller det som var rätt ligger kvar) och förlagan hörs igen.
      slips++; ui.slip();
      efter = () => { efter = null; rad.length = o.behall ? Math.max(fastN, d.fel[0]) : fastN; spelad = false; fram(); };
      later(() => { if (!efter) return; efter(); if (o.forlaga) lyssna(false); else oppna(); }, 0.7);
      return;
    }
    // Fel svar: platserna som var fel har skakat. Sedan visas facit, och det spelas.
    const facit = o.facit(rad), lista = bitarAv(facit);
    later(() => { rad = [...facit]; root.classList.add('fo-facit'); rita(); spela(lista, { komp: !!o.komp, blink: vidPlats }); }, 0.8);
    ui.finish({ right: false, part: d.part }, 0.8 + FORE + 0.25 + langd(lista, slag, !!o.komp) + 0.3);
  }

  // Lyssna igen. stop() släcker alla väntande tider, också den som öppnar ytan: därför läggs öppningen om här.
  ui.listen((slow) => {
    if (task.done) return;
    Q.stop(); ui.sounding(0); if (efter) efter();
    if (o.forlaga) lyssna(slow); else { if (!open) oppna(); visaDelar(slow); }
    if (autoPa) robot();
  });
  // Testroboten väntar tills ytan är öppen, lägger rätt bitar i tur och ordning, låter låten spela klart och trycker på bocken.
  const robot = () => {
    if (task.done || !root.isConnected) return;
    if (!open || spelar) return later(robot, 0.12);
    const full = rad.length >= n, e = !full ? bitar.find((b) => b.dataset.id === o.autoVal(rad)) : o.maste && !spelad ? pil : bock;
    e.click(); if (!task.done) later(robot, 0.25);
  };
  task.auto = () => { if (autoPa) return; autoPa = true; robot(); };

  rita(); forvarm(o.val.map((v) => v.bit), slag, !!o.komp || !!o.beloning);
  // Första gången anropas aldrig stop(): motorn har redan startat rösten som läser frågan.
  later(() => { if (o.forlaga && o.lyssnaForst) lyssna(false); else oppna(); }, ui.lead);
}

// ---------- Lägg delarna ----------
// Delarna spelas. Första platsen är redan röd (där börjar man). Steg 0: tre platser, två färger. 1: fyra platser.
// 2: fyra platser, tre färger. 3: fem platser, rondo (röd, ny, röd, ny, röd).
const laggUppgift = (s, form = pick(FORMER.lagg[s])) => ({ notes: [], lat: nyLat(), form, bpm: TEMPO[form.length], farger: form.includes('G') || s >= 2 ? 3 : 2, slip: s >= 1 });
function ritaLagg(task, ui) {
  const L = LATAR[task.lat], form = [...task.form];
  bord(task, ui, { namn: 'lagg', n: form.length, fast: ['R'], val: FARGER.slice(0, task.farger).map((k) => ({ id: k, html: platta(k), bit: delBit(L, { del: DELAV[k] }) })),
    forlaga: form, lyssnaForst: true, slip: !!task.slip, bedom: (rad) => laggRatt(task.form, rad), facit: () => form, visa: (rad) => [form[rad.length]], autoVal: (rad) => form[rad.length] });
}
addSort('fo_lagg', {
  label: 'Form: lägg delarna', max: 3, meets: ['fo_lagg'], meetAt: (s) => (s === 3 ? 'fo_rondo' : null), weight: (s) => (s >= 3 ? 3 : 2),
  make: (s) => laggUppgift(s),
  meet(t, m) { Object.assign(t, laggUppgift(0, m === 'fo_rondo' ? 'RBRGR' : 'RBR'), { slip: false }); },
  render: ritaLagg,
});

// ---------- Lägg melodin i ordning ----------
// En känd melodi i bitar som ligger huller om buller. Steg 0: två bitar. 1: tre. 2: fyra. 3: fyra, och melodin hörs inte
// först (bara om barnet trycker på högtalaren). Två bitar som låter lika går att byta mot varandra.
const DELNING = [[[[0, 1], [2, 3]]], [[[0], [1], [2, 3]], [[0, 1], [2], [3]]], [[[0], [1], [2], [3]]], [[[0], [1], [2], [3]]]];
function pusselUppgift(s, id = pick(Object.keys(MELODIER).filter((k) => s < 3 || k !== 'lamm'))) {
  const bitar = pick(DELNING[s]), nr = bitar.map((_, i) => i); let blandad;
  do blandad = shuffle(nr); while (pusselRatt(id, bitar, blandad).right);        // bitarna får inte ligga rätt från början
  const t = { notes: [], mel: id, bpm: MELODIER[id].bpm, bitar, blandad, symboler: shuffle(SYMBOL.map((_, i) => i)).slice(0, bitar.length), lyssna: s < 3, slip: s >= 1 };
  if (s >= 3) t.prompt = 'q_fo_pussel_utan';
  return t;
}
function ritaPussel(task, ui) {
  const ids = task.bitar.map((_, i) => String(i));
  bord(task, ui, { namn: 'pussel', n: ids.length, fast: [], engang: true, val: task.blandad.map((i) => ({ id: String(i), html: bitBild(task.symboler[i]), bit: melodiBit(task.mel, task.bitar[i]) })),
    forlaga: ids, lyssnaForst: !!task.lyssna, slip: !!task.slip, beloning: true,
    bedom: (rad) => pusselRatt(task.mel, task.bitar, rad.map(Number)), facit: () => ids, visa: (rad) => [String(rad.length)], autoVal: (rad) => String(rad.length) });
}
addSort('fo_pussel', {
  label: 'Form: lägg melodin i ordning', max: 3, meets: ['fo_pussel'], weight: (s) => (s >= 2 ? 3 : 2),
  make: (s) => pusselUppgift(s),
  meet(t) { Object.assign(t, pusselUppgift(0, 'blinka'), { slip: false }); },
  render: ritaPussel,
});

// ---------- Bygg en egen låt ----------
// Tre delar som plattor och fyra eller fem platser. Steg 0: helt fritt, det kan inte bli fel. 1: första och sista platsen
// har röd kant och ska vara röda. 2: rondo med fem platser: röd på plats ett, tre och fem, och något annat emellan.
// Låten spelas med bas och trummor. Den ska ha hörts en gång innan bocken gäller.
const LATFRAGA = ['q_fo_lat', 'q_fo_lat_ram', 'q_fo_lat_rondo'], TILLATNA = { r: ['R'], x: ['B', 'G'], f: FARGER };
const latUppgift = (s) => { const ram = RAMAR[s], t = { notes: [], lat: nyLat(), ram, bpm: TEMPO[ram.length], prompt: LATFRAGA[s], slip: s > 0 }; if (s === 0) t.fri = true; return t; };
function ritaLat(task, ui) {
  const L = LATAR[task.lat], ram = [...task.ram], inramad = /[rx]/.test(task.ram);
  bord(task, ui, { namn: 'lat', n: ram.length, fast: [], ram: inramad ? task.ram : null, val: FARGER.map((k) => ({ id: k, html: platta(k), bit: delBit(L, { del: DELAV[k] }) })),
    forlaga: null, komp: true, maste: !(task.guide && inramad), slip: !!task.slip, behall: true,       // möt-korten för ramarna är korta: där räcker det att lägga raden
    bedom: (rad) => ramOk(task.ram, rad), facit: (rad) => ramFacit(task.ram, rad), visa: (rad) => TILLATNA[ram[rad.length]],
    autoVal: (rad) => { const i = rad.length, k = ram[i]; return k === 'r' ? 'R' : k === 'x' ? (i % 4 === 1 ? 'B' : 'G') : 'RBGR'[i % 4]; } });
}
addSort('fo_lat', {
  label: 'Form: bygg en egen låt', max: 2, meets: ['fo_lat'], meetAt: (s) => (s === 1 ? 'fo_ram' : s === 2 ? 'fo_ram2' : null), weight: 3,
  make: (s) => latUppgift(s),
  meet(t, m) { const u = latUppgift(m === 'fo_ram' ? 1 : m === 'fo_ram2' ? 2 : 0); delete u.prompt; delete t.fri; Object.assign(t, u, { fri: false, slip: false }); },
  render: ritaLat,
});

// ---------- Tråden ----------
// Först höra lika och olika, sedan se delarna som plattor, sedan lägga dem själv. Pusslet och den egna låten vävs in
// tidigt, för att de är konkreta och roliga. Ramarna och rondot kommer sist.
const R = (sort, step, text, ny = '', fran = 6, mot) => ({ sort: 'fo_' + sort, step, text, ny, fran, mot });
addTrad({ id: 'form', namn: 'Form: musikens delar', om: 'Höra att musik är byggd av delar som kommer tillbaka, lägga delarna i ordning och bygga en egen liten låt av dem.', steg: [
  R('lika', 0, 'Samma del spelas två gånger. Två röda plattor blinkar. Tryck på kortet.', 'en del kan komma tillbaka', 5, 'fo_samma'),
  R('lika', 0, 'Först en del, sedan en helt annan. En röd och en blå platta blinkar. Tryck på kortet.', 'en ny del får en ny färg', 5, 'fo_ny'),
  R('lika', 0, 'Två delar. Samma en gång till, eller en ny? Den nya har ett annat instrument, annat tonläge och annan rytm.', '', 5),
  R('rad', 0, 'Tre delar hörs: röd, blå, röd. Plattorna på kortet blinkar i tur och ordning. Tryck på kortet.', 'en rad plattor visar delarnas ordning', 6, 'fo_rad'),
  R('rad', 0, 'Tre delar. Vilken rad av plattor hördes? Den blå delen har ett annat instrument.', '', 6),
  R('pussel', 0, 'Blinka lilla stjärna hörs. Den är delad i två bitar. Tryck på biten som blinkar, sedan på bocken.', 'en melodi är byggd av bitar', 6, 'fo_pussel'),
  R('pussel', 0, 'En känd melodi i två bitar. Lägg dem i rätt ordning. Varje bit låter när man trycker på den.', '', 6),
  R('lat', 0, 'Tre delar som plattor. Lägg fyra i rad, tryck på pilen och lyssna, sedan på bocken.', 'bygga en låt av delar', 6, 'fo_lat'),
  R('lat', 0, 'Bygg en egen låt av fyra delar. Det kan inte bli fel. Låten spelas med bas och trummor.', '', 6),
  R('lika', 1, 'Samma del eller en ny? Samma instrument, men den nya har annan melodi och annan rytm.', 'höra en ny del i samma instrument', 6),
  R('rad', 1, 'Tre delar i samma instrument. Vilken rad hördes?', '', 6),
  R('pussel', 1, 'En känd melodi i tre bitar. Lägg dem i rätt ordning.', 'tre bitar', 6),
  R('lagg', 0, 'Tre delar hörs. Första platsen är redan röd. Tryck på plattan som blinkar, sedan på bocken.', 'lägga plattorna själv', 7, 'fo_lagg'),
  R('lagg', 0, 'Tre delar hörs. Lägg plattorna i samma ordning: röd eller blå på plats två och tre.', '', 7),
  R('lika', 2, 'Samma del eller en ny? Samma instrument och samma rytm, bara melodin är en annan.', 'bara melodin skiljer', 7),
  R('rad', 2, 'Fyra delar, fyra kort. Vilken rad hördes?', 'fyra delar att hålla i huvudet', 7),
  R('lagg', 1, 'Fyra delar hörs. Lägg plattorna i samma ordning. Första felet är gratis.', 'fyra platser', 7),
  R('pussel', 2, 'En känd melodi i fyra bitar. Lägg dem i rätt ordning.', 'fyra bitar', 7),
  R('lat', 1, 'Första och sista platsen har röd kant. Tryck på plattorna som blinkar.', 'en ram: börja och sluta med samma del', 7, 'fo_ram'),
  R('lat', 1, 'Bygg en låt som börjar och slutar med den röda delen. I mitten väljer barnet själv.', '', 7),
  R('rad', 3, 'Tre olika delar hörs: röd, blå, gul. Tryck på kortet.', 'en tredje del, den gula', 7, 'fo_gul'),
  R('rad', 3, 'Fyra delar av tre olika sorter. Vilken rad hördes?', '', 8),
  R('lagg', 2, 'Fyra delar hörs, och nu finns tre plattor att välja bland. Lägg dem i samma ordning.', 'tre färger att lägga', 8),
  R('pussel', 3, 'Fyra bitar, och melodin hörs inte först. Tryck på bitarna, lyssna och lägg dem i ordning.', 'känna igen melodin på bitarna', 8),
  R('lagg', 3, 'Fem delar hörs: röd kommer tillbaka mellan de andra. Tryck på plattorna som blinkar.', 'rondo: en del som kommer tillbaka', 8, 'fo_rondo'),
  R('lagg', 3, 'Fem delar hörs, som ett rondo. Lägg plattorna i samma ordning.', '', 8),
  R('lat', 2, 'Fem platser. Röd kant på plats ett, tre och fem. Tryck på plattorna som blinkar.', 'en ram med platser som inte får vara röda', 8, 'fo_ram2'),
  R('lat', 2, 'Bygg ett eget rondo: röd på platserna med röd kant, och en annan del emellan.', '', 8),
] });
