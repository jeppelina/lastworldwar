// Ackord: från "en ton eller flera" till att bygga ackord med tre toner, höra glad och ledsen, höra när ackordet byts,
// lägga tre ackord i ordning och spela dem till en melodi. Tråden heter ackord.
// Orden till barnen: glad (dur), ledsen (moll), rockens ackord (grundton och kvint, bara två toner).
// Det som går att räkna på ligger i rena funktioner överst och prövas i chord.test.mjs. Kontraktet står i MODULER.md.
import * as A from '../audio.js';
import { addSort, addText, addTrad, addOrd, say } from './bas.js';
import { nameOf, isBlack, colorOf, inkOf, INK, ballSvg, tap, el, addStyle, rnd, pick, shuffle } from './ton.js';
import { keyboard } from './klav.js';
import { klocka, nyRunda, ljudtid, pulsVid, synk } from './klocka.js';
addStyle(new URL('./chord.css', import.meta.url));

// ---------- Det som går att räkna på ----------
export const glad = (r) => [r, r + 4, r + 7];                    // dur
export const tuff = (r) => [r, r + 3, r + 7];                    // moll
export const rock = (r) => [r, r + 7];                           // rockens ackord: grundton och kvint
// Durskalans sju toner från C. Ton 1, 3 och 5 i den är durackordet (möt-kortet ak_skala).
export const DURSKALA = [60, 62, 64, 65, 67, 69, 71];
export const kansla = (ack) => (ack.length === 2 ? 'rock' : ack[1] - ack[0] === 4 ? 'glad' : 'tuff');
const vitaFran = (a, b) => { const v = []; for (let m = a; m <= b; m++) if (!isBlack(m)) v.push(m); return v; };
// Ackordet man får på vita tangenter: ta en, hoppa över en, ta en, hoppa över en, ta en.
export function vitTreklang(r) { const v = vitaFran(r, r + 8); return [v[0], v[2], v[4]]; }
export const ROTTER = [60, 62, 64, 65, 67, 69];                  // C D E F G A. Inte B: där blir ackordet varken glatt eller tufft
// Biten av klaviaturen som visas: åtta vita tangenter från C eller från F, så att ackordet får plats.
export function fonster(r) { const c = r - (((r % 12) + 12) % 12); return r - c < 5 ? [c, c + 12] : [c + 5, c + 17]; }
// Ett ackord som det låter i en rad: bastonen under och de tre tonerna över.
export const full = (r, ack = glad(r)) => [r - 12, ...ack];
export const saknad = (ack, lyser) => ack.find((m) => !lyser.includes(m));
const uniq = (xs) => [...new Set(xs)];

// Var i en rad ackordet byts (platsens nummer), och vilket byte ett tryck hör till. t = sekunder från radens första slag.
// Ett tryck räknas från strax före bytet till ett och ett halvt slag efter: man hör bytet och trycker sedan.
export const byten = (rad) => rad.map((r, i) => (i > 0 && r !== rad[i - 1] ? i : -1)).filter((i) => i >= 0);
export const FORE = 0.25, EFTER = 1.5;
export const vilketByte = (t, platser, slag) => platser.findIndex((i) => t >= i * slag - FORE && t < (i + EFTER) * slag);

// Låten: Blinka lilla stjärna (traditionell melodi från 1700-talet). Varje ruta är två slag: ackordets grundton och melodins toner.
export const LAT = [[60, [72, 72]], [60, [79, 79]], [65, [81, 81]], [60, [79]], [65, [77, 77]], [60, [76, 76]], [67, [74, 74]], [60, [72]]];
// Vilken ruta ett tryck hör till när låten går i takt: från strax före rutan till drygt halva rutan.
export const latRuta = (t, n, slag) => { for (let i = 0; i < n; i++) if (t >= (2 * i - 0.4) * slag && t < (2 * i + 1.1) * slag) return i; return -1; };
// En rad för ackordbrickorna: minst två olika ackord, och aldrig samma tre gånger i rad.
export const okRad = (rad) => new Set(rad).size > 1 && !rad.some((r, i) => i > 1 && r === rad[i - 1] && r === rad[i - 2]);

// Uppgifternas data per sort och steg. Samma funktioner används av sorterna längre ner.
export const GOR = {
  enflera(step) {
    const s = Math.min(3, step), r = rnd(55, 64), val = s === 0 ? [1, 3] : s === 1 ? [1, 2] : [1, 2, 3], n = pick(val);
    const ack = n === 1 ? [r + pick([0, 4, 7])] : n === 2 ? [r, r + pick(s === 1 ? [3, 4, 9] : [3, 4, 5, 7, 9])] : pick([glad, tuff])(r);
    return { ack, val, answer: String(n), rull: s === 2, prompt: s >= 2 ? 'q_enflera3' : 'q_enflera', notes: ack };
  },
  ackbyte(step) {
    const s = Math.min(2, step), [x, y, z] = shuffle([60, 65, 67]);
    if (s === 0) { const byts = Math.random() < 0.5, rad = byts ? [x, x, y, y] : [x, x, x, x]; return { form: 'kort', rad, slag: 0.75, answer: byts ? 'byte' : 'samma', notes: uniq(rad.flatMap((r) => full(r))) }; }
    const a = s === 1 ? rnd(2, 4) : rnd(2, 3), b = a + rnd(2, 3), n = s === 1 ? 6 : 8;
    const rad = Array.from({ length: n }, (_, i) => (i < a ? x : s === 1 || i < b ? y : z));
    return { form: 'tryck', rad, slag: 0.8, prompt: 'q_ackbyte_tryck', notes: uniq(rad.flatMap((r) => full(r))) };
  },
  rockack(step) {
    const s = Math.min(3, step), root = s < 2 ? 60 : pick(ROTTER), ratt = root + 7, [lo, hi] = fonster(root);
    const kand = s === 0 ? [root + pick([2, 11]), ratt].sort((p, q) => p - q) : vitaFran(root + 1, hi);
    return { root, ratt, kand, ringar: s === 0, lo, hi, inst: s === 3 ? 'crunch' : 'keys', notes: uniq([root, ...kand]) };
  },
  byggack(step) {
    const s = Math.min(3, step), root = s < 2 ? 60 : s === 2 ? pick([65, 67]) : pick([62, 64, 69, 62, 64, 69, 60, 65, 67]), ack = vitTreklang(root), [lo, hi] = fonster(root);
    return { root, ack, ringar: s === 0, lo, hi, notes: ack };
  },
  gladtuff(step) {
    const s = Math.min(4, step);
    if (s === 0) { const r = pick([60, 60, 65, 55, 62, 57]), forst = Math.random() < 0.5, par = forst ? [glad(r), tuff(r)] : [tuff(r), glad(r)]; return { form: 'par', par, answer: forst ? '0' : '1', svep: Math.random() < 0.5, prompt: 'q_gladtuff_j', notes: uniq(par.flat()) }; }
    const val = s === 4 ? ['glad', 'tuff', 'rock'] : ['glad', 'tuff'], k = pick(val), ack = { glad, tuff, rock }[k](rnd(55, 65));
    return { form: 'ett', ack, val, answer: k, enitaget: s === 2, svep: s !== 2 && k !== 'rock' && Math.random() < 0.5, inst: s === 3 ? pick(['epiano', 'guitar', 'organ']) : s === 4 ? pick(['keys', 'epiano']) : 'keys', prompt: s === 4 ? 'q_gladtuff3' : 'q_gladtuff', notes: ack };
  },
  mitten(step) {
    const s = Math.min(2, step), root = s < 2 ? 60 : pick(ROTTER), till = s === 0 ? 'tuff' : pick(['tuff', 'glad']), [lo, hi] = fonster(root);
    const start = till === 'tuff' ? root + 4 : root + 3, ratt = till === 'tuff' ? root + 3 : root + 4;
    const kand = s === 0 ? [root + 3, root + 4] : [1, 2, 3, 4, 5, 6].map((d) => root + d);
    return { root, till, start, ratt, kand, ringar: s === 0, lo, hi, prompt: 'q_mitten_' + till, notes: uniq([root, ...kand, root + 7]) };
  },
  acklucka(step) {
    const s = Math.min(2, step), root = s === 0 ? pick([60, 65, 67]) : pick(ROTTER), ack = s === 2 ? pick([glad, tuff])(root) : vitTreklang(root);
    const i = s === 0 ? 2 : s === 2 ? 1 : rnd(0, 2), fast = ack.filter((_, k) => k !== i), [lo, hi] = fonster(root);
    return { root, ack, fast, ratt: saknad(ack, fast), lo, hi, notes: ack };
  },
  ackbas(step) {
    const s = Math.min(2, step), root = pick([60, 65, 67]), ack = glad(root), ratt = root - 12;
    const andra = vitaFran(48, 59).filter((m) => !ack.some((x) => (x - m) % 12 === 0));
    const kand = s === 0 ? [ratt, ...shuffle(andra).slice(0, 2)].sort((p, q) => p - q) : null;
    return { root, ack, ratt, kand, ringar: s === 0, farg: s < 2, lo: 48, hi: 59, notes: ack };
  },
  ackordrad(step) {
    const s = Math.min(3, step), pool = s < 2 ? [60, 67] : [60, 65, 67], n = s === 3 ? 4 : 3; let rad;
    do rad = Array.from({ length: n }, () => pick(pool)); while (!okRad(rad));
    return { rad, pool, ljus: s === 0, notes: uniq(pool.flatMap((r) => full(r))) };
  },
  acklat(step) {
    const s = Math.min(2, step), n = s === 0 ? 4 : 8;
    return { n, takt: s === 2, prompt: s === 2 ? 'q_acklat_takt' : 'q_acklat', notes: uniq(LAT.slice(0, n).flatMap(([r, mel]) => [...full(r), ...mel])) };
  },
};
// Möt-korten: nyckeln gör om en uppgift till ett kort där barnet bara trycker där det pekas.
export const MOT = {
  ak_en: (t) => Object.assign(t, { ack: [64], val: [1], answer: '1', rull: false }),
  ak_flera: (t) => Object.assign(t, { ack: glad(60), val: [3], answer: '3', rull: false }),
  ak_tva: (t) => Object.assign(t, { ack: [60, 64], val: [2], answer: '2', rull: false }),
  ak_samma: (t) => Object.assign(t, { form: 'kort', rad: [60, 60, 60, 60], slag: 0.75, answer: 'samma', ett: true }),
  ak_byte: (t) => Object.assign(t, { form: 'kort', rad: [60, 60, 67, 67], slag: 0.75, answer: 'byte', ett: true }),
  ak_tryck: (t) => Object.assign(t, { form: 'tryck', rad: [60, 60, 60, 67, 67, 67], slag: 0.8 }),
  ak_rock: (t) => Object.assign(t, { root: 60, ratt: 67, kand: vitaFran(61, 72), ringar: false, lo: 60, hi: 72, inst: 'keys' }),
  ak_hoppa: (t) => Object.assign(t, { root: 60, ack: [60, 64, 67], ringar: true, lo: 60, hi: 72 }),
  ak_glad: (t) => Object.assign(t, { form: 'ett', par: null, svep: true, ack: glad(60), val: ['glad'], answer: 'glad', enitaget: false, inst: 'keys' }),
  ak_skala: (t) => Object.assign(t, { form: 'skala', par: null, val: null, answer: null, skala: DURSKALA, ack: glad(60), lo: 60, hi: 71 }),
  ak_tuff: (t) => Object.assign(t, { form: 'ett', par: null, svep: true, ack: tuff(60), val: ['tuff'], answer: 'tuff', enitaget: false, inst: 'keys' }),
  ak_glad2: (t) => Object.assign(t, { form: 'ett', par: null, svep: false, ack: glad(55), val: ['glad'], answer: 'glad', enitaget: false, inst: 'keys' }),
  ak_tuff2: (t) => Object.assign(t, { form: 'ett', par: null, svep: false, ack: tuff(57), val: ['tuff'], answer: 'tuff', enitaget: false, inst: 'keys' }),
  ak_jamfor: (t) => Object.assign(t, { form: 'par', val: null, svep: false, par: [glad(60), tuff(60)], answer: '0' }),
  ak_tom: (t) => Object.assign(t, { form: 'ett', par: null, svep: false, ack: rock(60), val: ['rock'], answer: 'rock', enitaget: false, inst: 'keys' }),
  ak_flytta: (t) => Object.assign(t, { root: 60, till: 'tuff', start: 64, ratt: 63, kand: [63, 64], ringar: false, lo: 60, hi: 72 }),
  ak_flytta2: (t) => Object.assign(t, { root: 60, till: 'glad', start: 63, ratt: 64, kand: [63, 64], ringar: false, lo: 60, hi: 72 }),
  ak_lucka: (t) => Object.assign(t, { root: 60, ack: [60, 64, 67], fast: [60, 67], ratt: 64, lo: 60, hi: 72 }),
  ak_bas: (t) => Object.assign(t, { root: 60, ack: glad(60), ratt: 48, kand: null, ringar: false, farg: true, lo: 48, hi: 59 }),
  ak_brickor: (t) => Object.assign(t, { rad: [60, 67, 60], pool: [60, 67], ljus: true }),
  ak_f: (t) => Object.assign(t, { rad: [60, 65, 67], pool: [60, 65, 67], ljus: true }),
  ak_lat: (t) => Object.assign(t, { n: 4, takt: false }),
};
const mot = (task, key) => { MOT[key](task); task.notes = uniq([...(task.notes || []), ...[task.ack, task.skala, task.rad && task.rad.flatMap((r) => full(r)), task.par && task.par.flat(), task.kand].filter(Boolean).flat()]); };

// ---------- Texter ----------
addText({
  sv: {
    q_enflera: 'En ton eller flera?', q_enflera3: 'Hur många toner hörs?', m_ak_en: 'En ton', m_ak_flera: 'Flera toner på en gång: ett ackord', m_ak_tva: 'Två toner på en gång',
    q_ackbyte: 'Samma eller byte?', q_ackbyte_tryck: 'Tryck när ackordet byts', m_ak_samma: 'Samma ackord hela tiden', m_ak_byte: 'Ackordet byts', m_ak_tryck: 'Tryck när ackordet byts',
    q_rockack: 'Hitta den andra tonen', m_ak_rock: 'Rockens ackord: två toner',
    q_byggack: 'Ta en, hoppa över en, ta en', m_ak_hoppa: 'Ta en, hoppa över en, ta en',
    q_gladtuff: 'Glad eller ledsen?', q_gladtuff_j: 'Vilken lät glad?', q_gladtuff3: 'Glad, ledsen eller rock?', m_ak_glad: 'Ett glatt ackord kallas dur', m_ak_skala: 'Durskalan: 1, 3 och 5 blir durackordet', ak_135: 'Ton 1, 3 och 5 blir durackordet', tal_1: '1', tal_2: '2', tal_3: '3', tal_4: '4', tal_5: '5', tal_6: '6', tal_7: '7', m_ak_tuff: 'Ett ledset ackord kallas moll', m_ak_glad2: 'Också glatt: dur', m_ak_tuff2: 'Också ledset: moll', m_ak_jamfor: 'Först dur (glad), sedan moll (ledsen)', m_ak_tom: 'Rockens ackord: varken glad eller ledsen',
    q_mitten_tuff: 'Gör ackordet ledset', q_mitten_glad: 'Gör ackordet glatt', m_ak_flytta: 'Mittentonen ett litet steg ner: ledset', m_ak_flytta2: 'Mittentonen ett litet steg upp: glatt',
    q_acklucka: 'Vilken ton saknas?', m_ak_lucka: 'En ton saknas i ackordet',
    q_ackbas: 'Vilken baston passar?', m_ak_bas: 'Basen tar ackordets nedersta ton',
    q_ackordrad: 'Lägg ackorden i ordning', m_ak_brickor: 'Varje ackord har en bricka', m_ak_f: 'En ny bricka: den gröna',
    q_acklat: 'Spela ackorden till låten', q_acklat_takt: 'Spela ackorden i takt', m_ak_lat: 'Ackord och melodi blir en låt',
  },
  en: {
    q_enflera: 'One note or several?', q_enflera3: 'How many notes at once?', m_ak_en: 'One note', m_ak_flera: 'Several notes at once: a chord', m_ak_tva: 'Two notes at once',
    q_ackbyte: 'Same or change?', q_ackbyte_tryck: 'Tap when the chord changes', m_ak_samma: 'The same chord all the time', m_ak_byte: 'The chord changes', m_ak_tryck: 'Tap when the chord changes',
    q_rockack: 'Find the other note', m_ak_rock: 'The rock chord: two notes',
    q_byggack: 'Take one, skip one, take one', m_ak_hoppa: 'Take one, skip one, take one',
    q_gladtuff: 'Happy or sad?', q_gladtuff_j: 'Which one was happy?', q_gladtuff3: 'Happy, sad or rock?', m_ak_glad: 'A happy chord is called major', m_ak_skala: 'The major scale: 1, 3 and 5 make the major chord', ak_135: 'Notes 1, 3 and 5 make the major chord', m_ak_tuff: 'A sad chord is called minor', m_ak_glad2: 'Happy too: major', m_ak_tuff2: 'Sad too: minor', m_ak_jamfor: 'First major (happy), then minor (sad)', m_ak_tom: 'The rock chord: neither happy nor sad',
    q_mitten_tuff: 'Make the chord sad', q_mitten_glad: 'Make the chord happy', m_ak_flytta: 'The middle note one small step down: sad', m_ak_flytta2: 'The middle note one small step up: happy',
    q_acklucka: 'Which note is missing?', m_ak_lucka: 'One note is missing',
    q_ackbas: 'Which bass note fits?', m_ak_bas: 'The bass takes the lowest note of the chord',
    q_ackordrad: 'Put the chords in the same order', m_ak_brickor: 'Every chord has a tile', m_ak_f: 'A new tile: the green one',
    q_acklat: 'Play the chords to the song', q_acklat_takt: 'Play the chords in time', m_ak_lat: 'Chords and a melody make a song',
  },
});

// ---------- Ljud ----------
// En gitarr räknas som ett enda ljud per ackord (strängarna förvrängs tillsammans). Orgeln hålls ut och räknas per längd.
const ETT = { guitar: 1, crunch: 1, heavy: 1 }, HALLS = { organ: 1, flute: 1, brass: 1, lead: 1 }, VARMT = new Set();
// Räknar fram ett ljud i förväg. Det som A.warm inte når (gitarrackord, uthållna toner) spelas en gång helt tyst.
function varm(inst, ms, dur) {
  if (!A.context()) return;
  if (!ETT[inst] && !HALLS[inst]) return A.warm(inst, ms);
  const key = `${inst}:${ms.join('.')}:${HALLS[inst] ? dur : 0}`; if (VARMT.has(key)) return; VARMT.add(key);
  if (ETT[inst]) A.note(inst, ms, { when: A.now() + 0.01, dur: 0.05, gain: 0 }); else for (const m of ms) A.note(inst, m, { when: A.now() + 0.01, dur, gain: 0 });
}
// Ett lätt svep: tonerna i ett ackord kommer tätt efter varandra, nerifrån och upp, så att man hör att de är tre (Jesper
// 2027-01-02: "lite arpeggio, minimalt"). SVEP är tiden mellan två toner. Används där ackordet ska höras som tre toner:
// ibland i glad eller ledsen, när man har byggt ett ackord, och när en ton saknas. Inte i "en ton eller flera": där är det frågan.
export const SVEP = 0.055;
// Lägger ut en rad händelser så att de hörs i tid på plattans klocka (klocka.js). Allt räknas fram först, sedan tas tiden:
// toner som hör ihop kommer då ihop. Går inte ljudet läggs inget ut, men starttiden gäller ändå.
// h: { t (sekunder från start), ms (toner som låter samtidigt), dur, vel, inst, svep (sekunder mellan tonerna) } eller { t, trumma }. Svarar med starttiden
// på plattans klocka.
function lagg(hs, lead = 0.07) {
  for (const h of hs) if (h.ms) varm(h.inst || 'keys', h.ms, h.dur || 1.2);
  const t0 = nyRunda(lead);
  for (const h of hs) {
    const w = ljudtid(t0 + h.t); if (w === null) break;          // ljudet går inte
    if (h.trumma) { A.drum(h.trumma, { when: w, vel: h.vel ?? 0.8 }); continue; }
    const inst = h.inst || 'keys', o = { when: w, dur: h.dur || 1.2, vel: h.vel ?? 0.85, strum: h.svep || 0 };
    if (ETT[inst]) A.note(inst, h.ms, o); else A.chord(inst, h.ms, o);
  }
  return t0;
}
const langd = (hs) => Math.max(0, ...hs.map((h) => h.t + (h.ms ? h.dur || 1.2 : 0)));
const sistaStart = (hs) => Math.max(0, ...hs.filter((h) => h.ms).map((h) => h.t));
// Spelar en lista händelser om wait sekunder. { t, gor } är något som ska synas vid samma tid. Svarar med hur länge det tar.
function kor(ui, hs, wait = 0) {
  const sek = langd(hs);
  ui.quiz.later(() => { lagg(hs.filter((h) => h.ms || h.trumma)); for (const h of hs) if (h.gor) synk(ui.quiz, h.gor, 0.07 + h.t); ui.sounding(sek); }, wait);
  return wait + sek + 0.07;
}
const blinka = (node, cls, sek) => { node.classList.add(cls); setTimeout(() => node.classList.remove(cls), sek * 1000); };
// Tonerna i ett ackord en i taget och sedan tillsammans (långsam lyssning och facit).
const isar = (ack, inst, steg = 0.6) => [...ack.map((m, i) => ({ t: i * steg, ms: [m], dur: steg * 1.1, inst })), { t: ack.length * steg + 0.15, ms: ack, dur: 1.6, inst }];

// ---------- Bilder ----------
// Samma bildvärld som i ear.js: en ton är en kula. Flera kulor på höjden är flera toner på en gång.
const svg = (body, cls = '', box = '0 0 100 70') => `<svg class="ic ${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const kula = (x, y, r, fill, cls = '') => `<g class="${cls}"><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/><circle cx="${x - r * 0.32}" cy="${y - r * 0.34}" r="${r * 0.26}" fill="#fff" opacity=".75"/></g>`;
const stapel = (n) => svg(Array.from({ length: n }, (_, i) => kula(50, n === 1 ? 35 : n === 2 ? 48 - i * 26 : 56 - i * 21, n === 3 ? 10.5 : 13, '#2b8fe0', 'k' + i)).join(''), 'stapel');
const ANSIKTE = {
  glad: svg(`<circle cx="50" cy="35" r="28" fill="#ffd84a" stroke="${INK}" stroke-width="3"/><circle cx="34" cy="42" r="5" fill="#ff8a6a" opacity=".7"/><circle cx="66" cy="42" r="5" fill="#ff8a6a" opacity=".7"/><circle cx="41" cy="29" r="3.8" fill="${INK}"/><circle cx="59" cy="29" r="3.8" fill="${INK}"/><path d="M37 41q13 15 26 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`, 'min'),
  tuff: svg(`<circle cx="50" cy="35" r="28" fill="#8ea0c8" stroke="${INK}" stroke-width="3"/><path d="M32 25l12-4M68 25l-12-4" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="41" cy="32" r="3.8" fill="${INK}"/><circle cx="59" cy="32" r="3.8" fill="${INK}"/><path d="M38 51q12-11 24 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`, 'min'),      // moll: ett ledset ansikte (nyckeln heter tuff sedan förr)
  rock: svg(`<circle cx="50" cy="35" r="28" fill="#2f3558" stroke="${INK}" stroke-width="3"/><path d="M56 10L35 39h13l-5 22 22-31H52z" fill="#ffb02e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`, 'min'),
};
const lada = (fill) => svg(`<rect x="27" y="5" width="46" height="60" rx="8" fill="${fill}" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="19" r="6" fill="${INK}"/><circle cx="50" cy="19" r="2.2" fill="#fff" opacity=".7"/><g class="cone"><circle cx="50" cy="44" r="15" fill="${INK}"/><circle cx="50" cy="44" r="9.5" fill="#4a4666"/><circle cx="50" cy="44" r="4" fill="${INK}"/></g>`, 'box', '22 0 56 70');
const rutor = (cs) => svg(cs.map((c, i) => `<rect x="${6 + i * 23}" y="20" width="19" height="30" rx="5" fill="${c}" stroke="${INK}" stroke-width="3"/>`).join(''), 'rad');
const RAD = { samma: rutor(['#3d6fe0', '#3d6fe0', '#3d6fe0', '#3d6fe0']), byte: rutor(['#3d6fe0', '#3d6fe0', '#f0ae2c', '#f0ae2c']) };
const BOCK = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 21l8 8 14-17" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PIL = '<svg class="pil" viewBox="0 0 40 24" aria-hidden="true"><path d="M20 3v16M11 11l9 9 9-9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const kulaPa = (m) => ({ letter: !isBlack(m) });

// ---------- Gemensamt för ytorna ----------
// Lyssna först: ytan är låst (klassen wait) tills ljudet har hörts. when(f) kör f när ytan är öppen (testroboten väntar så).
function grind(task, ui) {
  let open = false; const ko = [];
  ui.el.classList.add('ack', 'wait');
  return {
    get open() { return open && !task.done; },
    lock() { open = false; ui.el.classList.add('wait'); },
    unlock() { if (task.done) return; open = true; ui.el.classList.remove('wait'); for (const f of ko.splice(0)) f(); },
    when(f) { if (open) f(); else ko.push(f); },
  };
}

// Kort att välja bland. c: { opts: [{ id, html }], ljud(slow, kort) ger händelser, facit(slow, kort), efter(kort), helt (öppna först när allt har låtit) }.
function kortval(task, ui, c) {
  const g = grind(task, ui);
  const els = c.opts.map((o) => { const b = el('button', 'card ear', o.html); b.type = 'button'; b.dataset.id = o.id; ui.el.appendChild(b); return b; });
  const target = els.find((e) => e.dataset.id === task.answer);
  const oppna = () => { g.unlock(); if (task.meet) target.classList.add('tapme'); };
  const play = (slow, first) => {
    if (!first) ui.quiz.stop(); els.forEach((e) => e.classList.remove('playing'));
    const lead = first ? ui.lead : 0, hs = c.ljud(slow, els), sek = kor(ui, hs, lead);
    if (!g.open) ui.quiz.later(oppna, c.helt ? sek : lead + sistaStart(hs) + 0.35);
  };
  ui.listen((slow) => play(slow, false)); play(false, true);
  for (const b of els) tap(b, () => {
    if (!g.open) return;
    if (task.meet) {                                              // möt-kortet: ett tryck där det pekas, och ljudet en gång till
      if (b !== target) return; b.classList.remove('tapme'); b.classList.add('right'); ui.quiz.stop();
      const sek = kor(ui, c.ljud(false, els)); if (c.efter) c.efter(els); return ui.finish({ meet: true }, sek);
    }
    const right = b === target; let busy = 0; b.classList.add(right ? 'right' : 'wrong');
    if (!right) { target.classList.add('right'); ui.quiz.stop(); busy = kor(ui, (c.facit || c.ljud)(true, els), 0.45); }       // facit: det rätta visas och hörs långsamt
    if (c.efter) c.efter(els);
    ui.finish({ right }, busy);
  });
  task.auto = () => g.when(() => target.click());
}

// Prova och välj: en bit klaviatur där några toner ligger fast och lyser. Barnet sätter en egen ton genom att trycka på en
// tangent. Det som då är byggt hörs direkt, kulan flyttar med, och man får prova hur många gånger som helst. Den gröna
// knappen säger "klar". c: { lo, hi, farg, fast (toner som ligger), start (egna tonens plats från början), kand (tangenter
// som går att välja, annars alla), ringar, ratt, mal(slow) (det som hörs först), lat(m) (det som är byggt med egna tonen på m),
// facit() (annars lat(ratt)), sida (en bild bredvid), forbered (ljud att räkna fram: [[inst, toner], ...]) }.
function prova(task, ui, c) {
  const g = grind(task, ui), fast = c.fast || [];
  const kb = keyboard({ lo: c.lo, hi: c.hi, color: c.farg ? 'all' : false, sound: false, onPress: (m) => tryck(m) });
  const kand = c.kand || [...kb.map.keys()].filter((m) => !fast.includes(m));
  if (c.sida) ui.el.appendChild(el('div', 'sida', c.sida));
  const yta = el('div', 'klavyta'); yta.appendChild(kb.el); ui.el.appendChild(yta);
  const klar = el('button', 'klar', BOCK); klar.type = 'button'; ui.el.appendChild(klar);
  if (c.forbered) A.prepare(c.forbered);
  let egen = c.start ?? null, rord = false;
  for (const m of fast) kb.light(m).ball(m, true, kulaPa(m));
  for (const m of kb.map.keys()) if (!fast.includes(m) && !kand.includes(m)) kb.mark(m, 'vila');
  if (c.ringar) for (const m of kand) kb.mark(m, 'ring');
  if (egen != null) kb.ball(egen, true, kulaPa(egen)).mark(egen, 'egen').mark(egen, 'ring', false);
  kb.enable(false);
  const oppna = () => { kb.enable(true); if (task.guide) kb.mark(c.ratt, 'tapme'); g.unlock(); };
  const play = (slow, first) => {
    if (!first) ui.quiz.stop();
    const lead = first ? ui.lead : 0, hs = c.mal(slow); kor(ui, hs, lead);
    if (!g.open) ui.quiz.later(oppna, lead + sistaStart(hs) + 0.35);
  };
  function tryck(m) {
    if (!g.open || !kand.includes(m) || (task.guide && m !== c.ratt)) return;
    if (egen != null) { kb.ball(egen, false).mark(egen, 'egen', false); if (c.ringar) kb.mark(egen, 'ring'); }
    egen = m; rord = true; kb.ball(m, true, kulaPa(m)).mark(m, 'egen').mark(m, 'ring', false).mark(m, 'tapme', false);
    A.stopAll(); lagg(c.lat(m), 0.01);                           // det som är byggt hörs direkt
    klar.classList.add('redo'); if (task.guide) klar.classList.add('tapme');
  }
  tap(klar, () => {
    if (!g.open || !rord) return;
    const right = egen === c.ratt; kb.enable(false); klar.classList.remove('redo', 'tapme'); A.stopAll();
    if (right) { for (const m of [...fast, egen]) kb.mark(m, 'egen', false).mark(m, 'ratt'); const hs = c.lat(egen); lagg(hs, 0.05); return ui.finish(task.meet ? { meet: true } : { right: true }, langd(hs)); }
    // Facit: kulan flyttar till rätt tangent, och det rätta hörs.
    const fel = egen, hs = c.facit ? c.facit() : c.lat(c.ratt); kb.mark(fel, 'egen', false).mark(fel, 'fel');
    const sek = kor(ui, [{ t: 0, gor: () => { kb.ball(fel, false).mark(fel, 'fel', false); kb.ball(c.ratt, true, kulaPa(c.ratt)).mark(c.ratt, 'ring', false).mark(c.ratt, 'ratt'); } }, ...hs], 0.7);
    ui.finish({ right: false }, sek);
  });
  ui.listen((slow) => play(slow, false)); play(false, true);
  task.auto = () => g.when(() => { kb.press(c.ratt); klar.click(); });
}

// En bricka för ett ackord: tonens färg och bokstav. Brickan låter när man trycker på den.
function bricka(r, box) { const b = el('button', 'bricka', `<b>${nameOf(r)}</b><i></i><i></i><i></i>`); b.type = 'button'; b.style.setProperty('--c', colorOf(r)); b.style.setProperty('--ink', inkOf(r)); box.appendChild(b); return b; }
const farga = (node, r) => { node.style.setProperty('--c', colorOf(r)); node.style.setProperty('--ink', inkOf(r)); };

// ---------- Sorterna ----------
addSort('enflera', {
  label: 'En ton eller flera', max: 3, weight: 1, meets: ['ak_en', 'ak_flera'], meetAt: (s) => (s === 1 ? 'ak_tva' : null), range: [[55, 73]],
  make: (step) => GOR.enflera(step), meet: mot,
  render(task, ui) {
    const ack = task.ack, n = ack.length;
    kortval(task, ui, {
      opts: task.val.map((v) => ({ id: String(v), html: stapel(v) })),
      // På steget där man börjar räkna kommer tonerna en i taget och ligger kvar, så att man hör hur de läggs på varandra.
      ljud: (slow) => (task.rull ? ack.map((m, i) => ({ t: i * (slow ? 0.9 : 0.55), ms: [m], dur: (n - i) * (slow ? 0.9 : 0.55) + 1.1, vel: 0.8 })) : [{ t: 0, ms: ack, dur: slow ? 2.6 : 1.6 }]),
      facit: (_, els) => { const k = els.find((e) => e.dataset.id === task.answer); k.classList.add('rakna'); return [...isar(ack, 'keys', 0.7), ...ack.map((_m, i) => ({ t: i * 0.7, gor: () => k.classList.add('t' + i) })), { t: n * 0.7 + 0.15, gor: () => k.classList.remove('rakna') }]; },
    });
  },
});

addSort('ackbyte', {
  label: 'Samma ackord eller byte', max: 2, weight: (s) => (s >= 1 ? 2 : 1), meets: ['ak_samma', 'ak_byte'], meetAt: (s) => (s === 1 ? 'ak_tryck' : null), range: [[48, 74]],
  make: (step) => GOR.ackbyte(step), meet: mot,
  render(task, ui) {
    if (task.form === 'tryck') return byteTryck(task, ui);
    const rad = task.rad, slag = task.slag;
    kortval(task, ui, {
      opts: (task.ett ? [task.answer] : ['samma', 'byte']).map((id) => ({ id, html: RAD[id] })),
      ljud: (slow) => rad.map((r, i) => ({ t: i * slag * (slow ? 1.4 : 1), ms: full(r), dur: slag * (slow ? 1.4 : 1) * 0.95, vel: i % 2 ? 0.72 : 0.88 })),
    });
  },
});
// Tryck när ackordet byts: en rad slag i jämn takt, lamporna visar var i raden man är (men inte vilket ackord det är).
// Första felet (för tidigt eller missat) är gratis och raden hörs igen, lite långsammare. Andra felet ger facit: lamporna får ackordens färg.
function byteTryck(task, ui) {
  const g = grind(task, ui), rad = task.rad, n = rad.length, platser = byten(rad); ui.el.classList.add('kol');
  const lampor = el('div', 'lampor'), ls = rad.map(() => { const i = el('i', 'lampa'); lampor.appendChild(i); return i; });
  const knapp = el('button', 'slagknapp', RAD.byte); knapp.type = 'button'; ui.el.append(lampor, knapp);
  let t0 = 0, slag = task.slag, slips = 0, gang = 0, auto = false, sistK = -1, sistT = 0; const traffar = new Set();
  const visa = (i) => ls.forEach((l, j) => l.classList.toggle('nu', j === i));
  const farger = () => ls.forEach((l, i) => { farga(l, rad[i]); l.classList.add('farg'); if (platser.includes(i)) l.classList.add('byt'); });
  const play = (slow, first) => {
    if (!first) ui.quiz.stop(); const me = ++gang; traffar.clear(); sistK = -1; ls.forEach((l) => l.classList.remove('nu', 'traff')); slag = task.slag * (slow ? 1.3 : 1);
    ui.quiz.later(() => {
      t0 = lagg(rad.map((r, i) => ({ t: i * slag, ms: full(r), dur: slag * 0.95, vel: i % 2 ? 0.72 : 0.88 }))); pulsVid(ui, 60 / slag, t0);
      rad.forEach((_, i) => synk(ui.quiz, () => { visa(i); if (task.guide && platser.includes(i)) { knapp.classList.add('tapme'); ls[i].classList.add('byt'); } }, 0.07 + i * slag));
      // Ett byte som ingen tryckte på räknas som ett fel när dess tid har gått ut.
      if (!task.guide) for (const [k, i] of platser.entries()) ui.quiz.later(() => { if (me === gang && !traffar.has(k)) miss(); }, 0.07 + (i + EFTER) * slag);
      if (auto) for (const i of platser) ui.quiz.later(() => knapp.click(), 0.07 + i * slag + 0.25);
      ui.quiz.later(() => visa(-1), 0.07 + n * slag);
      g.unlock(); ui.sounding(n * slag);
    }, first ? ui.lead : 0);
  };
  const miss = () => {
    if (!g.open) return; slips++; blinka(knapp, 'fel', 0.4); g.lock();
    if (slips === 1) { ui.slip(); ui.quiz.stop(); ui.quiz.later(() => play(true, false), 0.8); return; }
    ui.quiz.stop(); farger();                                     // facit: raden en gång till, nu med ackordens färger
    const sek = kor(ui, rad.flatMap((r, i) => [{ t: i * task.slag, ms: full(r), dur: task.slag * 0.95 }, { t: i * task.slag, gor: () => visa(i) }]), 0.6);
    ui.finish({ right: false, part: traffar.size / platser.length }, sek);
  };
  tap(knapp, () => {
    if (!g.open) return;
    const t = klocka() - t0;
    if (task.guide) { if (!knapp.classList.contains('tapme')) return; knapp.classList.remove('tapme'); farger(); return ui.finish({ meet: true }, Math.max(0, Math.min(1.2, n * slag - t))); }
    const k = vilketByte(t, platser, slag);
    if (k >= 0 && k === sistK && t - sistT < 0.3) return;        // ett studsande finger på samma byte är inget fel
    if (k < 0 || traffar.has(k)) return miss();
    sistK = k; sistT = t; traffar.add(k); ls[platser[k]].classList.add('traff'); blinka(knapp, 'bra', 0.3); ui.progress(traffar.size / platser.length);
    if (traffar.size === platser.length) { farger(); ui.finish({ right: true }, Math.max(0, Math.min(1.2, n * slag - t))); }
  });
  ui.listen((slow) => { if (g.open) play(slow, false); });
  play(false, true);
  // Roboten trycker en kvarts sekund efter varje byte. Har raden redan börjat spelas börjar den om, så att trycken hinner läggas ut.
  task.auto = () => { auto = true; if (g.open) play(false, false); };
}

addSort('rockack', {
  label: 'Rockens ackord: två toner', max: 3, weight: 2, meets: ['ak_rock'], range: [[60, 77]],
  make: (step) => GOR.rockack(step), meet: mot,
  render(task, ui) {
    const { root, ratt, inst } = task, ner = ETT[inst] ? -12 : 0, ack = (m) => [root + ner, m + ner];       // elgitarren låter en oktav ner
    prova(task, ui, {
      lo: task.lo, hi: task.hi, fast: [root], kand: task.kand, ringar: task.ringar, ratt,
      forbered: ETT[inst] ? task.kand.map((m) => [inst, ack(m)]) : null,
      mal: (slow) => (slow ? [{ t: 0, ms: [root + ner], dur: 0.9, inst }, { t: 0.9, ms: [ratt + ner], dur: 0.9, inst }, { t: 1.9, ms: ack(ratt), dur: 1.7, inst }] : [{ t: 0, ms: ack(ratt), dur: 1.7, inst }]),
      lat: (m) => [{ t: 0, ms: ack(m), dur: 1.5, inst }],
      facit: () => [{ t: 0, ms: [root + ner], dur: 0.8, inst }, { t: 0.8, ms: [ratt + ner], dur: 0.8, inst }, { t: 1.7, ms: ack(ratt), dur: 1.7, inst }],
    });
  },
});

// Bygg ackordet: ta en, hoppa över en, ta en, hoppa över en, ta en. Ringar visar var, sedan bara första tangenten.
// Varje tangent låter. När tre är satta spelas ackordet. Första feltrycket är gratis, det andra ger facit.
addSort('byggack', {
  label: 'Bygg ackord med tre toner', max: 3, weight: 1, meets: ['ak_hoppa'], range: [[60, 77]],
  make: (step) => GOR.byggack(step), meet: mot,
  render(task, ui) {
    const g = grind(task, ui), ack = task.ack, satta = new Set(); let slips = 0;
    const kb = keyboard({ lo: task.lo, hi: task.hi, onPress: (m) => tryck(m) });
    const yta = el('div', 'klavyta'); yta.appendChild(kb.el); ui.el.appendChild(yta);
    if (task.ringar) for (const m of ack) kb.mark(m, 'ring');
    const peka = () => { kb.clear('tapme'); const m = ack.find((x) => !satta.has(x)); if (m != null && (task.guide || !satta.size)) kb.mark(m, 'tapme'); };       // startpunkten syns alltid
    function tryck(m) {
      if (!g.open || satta.has(m)) return;
      if (ack.includes(m)) {
        satta.add(m); kb.ball(m, true, kulaPa(m)).mark(m, 'ring', false); peka(); ui.progress(satta.size / 3);
        if (satta.size < 3) return;
        kb.enable(false); for (const x of ack) kb.mark(x, 'ratt');
        return ui.finish(task.meet ? { meet: true } : { right: true }, kor(ui, [{ t: 0, ms: ack, dur: 1.8, svep: SVEP }], 0.45));
      }
      if (task.guide) return;
      blinka(kb.key(m), 'fel', 0.5); slips++;
      if (slips === 1) return ui.slip();
      kb.enable(false); kb.clear('tapme');                        // facit: kulorna landar en i taget, sedan hörs ackordet
      const sek = kor(ui, [...isar(ack, 'keys', 0.5), ...ack.map((x, i) => ({ t: i * 0.5, gor: () => kb.ball(x, true, kulaPa(x)).mark(x, 'ring', false).mark(x, 'ratt') }))], 0.6);
      ui.finish({ right: false, part: satta.size / 3 }, sek);
    }
    ui.listen((slow) => { A.stopAll(); kor(ui, slow ? isar(ack, 'keys', 0.6) : [{ t: 0, ms: ack, dur: 1.6 }]); });
    g.unlock(); peka();                                           // inget att lyssna på först: man bygger direkt
    task.auto = () => g.when(() => ack.forEach((m) => kb.press(m)));
  },
});

// Durskalan repeteras när durackordet får sitt namn (Jesper 2027-01-02): skalan spelas på tangenterna och tonerna räknas,
// 1 till 7, med siffran på tangenten och i rösten. Sedan lyfts 1, 3 och 5 fram och hörs som ackord, och barnet trycker på dem.
function skalkort(task, ui) {
  const g = grind(task, ui), { skala, ack } = task, satta = new Set();
  const kb = keyboard({ lo: task.lo, hi: task.hi, onPress: (m) => tryck(m) });
  const yta = el('div', 'klavyta'); yta.appendChild(kb.el); ui.el.appendChild(yta);
  for (const m of kb.map.keys()) if (isBlack(m)) kb.mark(m, 'vila');
  const siffror = skala.map((m, i) => { const b = el('span', 'siffra', String(i + 1)); kb.key(m).appendChild(b); return b; });
  const peka = () => { kb.clear('tapme'); const m = ack.find((x) => !satta.has(x)); if (m != null) kb.mark(m, 'tapme'); };
  // Först räknas skalan. Sedan säger rösten vilka tre som blir ackordet, och de hörs en i taget och tillsammans.
  function visa(slow, first) {
    if (!first) ui.quiz.stop();
    const steg = slow ? 1.15 : 0.85, lead = first ? ui.lead : 0;
    const upp = skala.flatMap((m, i) => [{ t: i * steg, ms: [m], dur: steg * 0.95 }, { t: i * steg, gor: () => { kb.flash(m, steg * 0.6); siffror[i].classList.add('syns'); say('tal_' + (i + 1)); } }]);
    const sek = kor(ui, upp, lead);
    ui.quiz.later(() => {
      const rost = say('ak_135');
      siffror.forEach((b, i) => { b.classList.add('syns'); b.classList.toggle('ute', !ack.includes(skala[i])); b.classList.toggle('med', ack.includes(skala[i])); });
      const tre = isar(ack, 'keys', slow ? 0.8 : 0.6), blink = ack.map((m, i) => ({ t: i * (slow ? 0.8 : 0.6), gor: () => kb.flash(m, 0.45) }));
      const sek2 = kor(ui, [...tre, ...blink], rost ? rost + 0.1 : 0.5);
      if (!g.open) ui.quiz.later(() => { g.unlock(); peka(); }, sek2 - 1.2);
    }, sek + 0.25);
  }
  function tryck(m) {
    if (!g.open || satta.has(m) || !ack.includes(m)) return;
    satta.add(m); siffror[skala.indexOf(m)].classList.add('satt'); peka(); ui.progress(satta.size / ack.length);
    if (satta.size < ack.length) return;
    kb.enable(false); ui.quiz.stop(); for (const x of ack) kb.mark(x, 'ratt');
    ui.finish({ meet: true }, kor(ui, [{ t: 0, ms: ack, dur: 1.8 }], 0.45));
  }
  ui.listen((slow) => visa(slow, false)); visa(false, true);
  task.auto = () => g.when(() => ack.forEach((m) => kb.press(m)));
}

addSort('gladtuff', {
  label: 'Glad eller ledsen', max: 4, weight: 1, meets: ['ak_glad', 'ak_skala', 'ak_tuff', 'ak_jamfor', 'ak_glad2', 'ak_tuff2'], meetAt: (s) => (s === 4 ? 'ak_tom' : null), range: [[55, 72]],
  make: (step) => GOR.gladtuff(step), meet: mot,
  render(task, ui) {
    if (task.form === 'skala') return skalkort(task, ui);
    if (task.form === 'par') {
      // Jämför sida vid sida: samma grundton, först det ena och sedan det andra. Efter svaret får lådorna sina ansikten.
      const lador = [lada('#3d6fe0'), lada('#f08a2c')];
      return kortval(task, ui, {
        opts: task.par.map((_, i) => ({ id: String(i), html: lador[i] })), helt: true,
        ljud: (slow, els) => task.par.flatMap((ack, i) => { const t = i * (slow ? 2.5 : 1.7), dur = slow ? 2.1 : 1.4; return [{ t, ms: ack, dur, svep: task.svep ? SVEP : 0 }, { t, gor: () => blinka(els[i], 'playing', dur * 0.85) }]; }),
        efter: (els) => els.forEach((e, i) => { e.innerHTML = ANSIKTE[kansla(task.par[i])]; }),
      });
    }
    const ack = task.ack, inst = task.inst || 'keys';
    kortval(task, ui, {
      opts: task.val.map((k) => ({ id: k, html: ANSIKTE[k] })),
      ljud: (slow) => (task.enitaget ? ack.map((m, i) => ({ t: i * (slow ? 0.8 : 0.5), ms: [m], dur: slow ? 0.9 : 0.6, inst })) : [{ t: 0, ms: ack, dur: slow ? 2.4 : 1.5, inst, svep: task.svep ? SVEP : 0 }]),
      facit: () => isar(ack, inst),
    });
  },
});

addSort('mitten', {
  label: 'Flytta mittentonen', max: 2, weight: 2, meets: ['ak_flytta'], meetAt: (s) => (s === 1 ? 'ak_flytta2' : null), range: [[60, 77]],
  make: (step) => GOR.mitten(step), meet: mot,
  render(task, ui) {
    const { root, till, start } = task, ack = (m) => [root, m, root + 7];
    prova(task, ui, {
      lo: task.lo, hi: task.hi, fast: [root, root + 7], start, kand: task.kand, ringar: task.ringar, ratt: task.ratt,
      sida: ANSIKTE[till === 'tuff' ? 'glad' : 'tuff'] + PIL + ANSIKTE[till],
      mal: (slow) => (slow ? isar(ack(start), 'keys') : [{ t: 0, ms: ack(start), dur: 1.6 }]),
      lat: (m) => [{ t: 0, ms: ack(m), dur: 1.6 }],
    });
  },
});

addSort('acklucka', {
  label: 'Vilken ton saknas i ackordet', max: 2, weight: 2, meets: ['ak_lucka'], range: [[60, 77]],
  make: (step) => GOR.acklucka(step), meet: mot,
  render(task, ui) {
    const { ack, fast } = task, med = (m) => [...fast, m].sort((a, b) => a - b);
    prova(task, ui, {
      lo: task.lo, hi: task.hi, fast, ratt: task.ratt,
      mal: (slow) => (slow ? isar(ack, 'keys') : [{ t: 0, ms: ack, dur: 1.7, svep: SVEP }]),
      lat: (m) => [{ t: 0, ms: med(m), dur: 1.6, svep: SVEP }],
      facit: () => isar(ack, 'keys'),
    });
  },
});

addSort('ackbas', {
  label: 'Bastonen under ackordet', max: 2, weight: 2, meets: ['ak_bas'], range: [[48, 74]],
  make: (step) => GOR.ackbas(step), meet: mot,
  render(task, ui) {
    const { ack } = task, bas = (m) => ({ t: 0, ms: [m], dur: 1.8, inst: 'bassline', vel: 0.95 });
    prova(task, ui, {
      lo: task.lo, hi: task.hi, fast: [], kand: task.kand, ringar: task.ringar, farg: task.farg, ratt: task.ratt,
      // Ackordet visas som tre kulor på höjden bredvid tangenterna. Den nedersta kulan är tonen som basen ska ta.
      sida: `<div class="hog">${[...ack].reverse().map((m) => ballSvg(m)).join('')}</div>`,
      mal: (slow) => (slow ? isar(ack, 'keys') : [{ t: 0, ms: ack, dur: 1.7 }]),
      lat: (m) => [bas(m), { t: 0, ms: ack, dur: 1.8, vel: 0.7 }],
      forbered: (task.kand || [...Array(12)].map((_, i) => 48 + i)).map((m) => ['bassline', m]),
    });
  },
});

// Ackordbrickorna: en rad ackord spelas, sedan trycker barnet på brickorna i samma ordning. Första brickan lyser alltid när
// raden spelas och är utpekad när det är barnets tur. Första felet är gratis (raden hörs igen, med ljus), det andra ger facit.
addSort('ackordrad', {
  label: 'Lägg ackorden i ordning', max: 3, weight: 2, meets: ['ak_brickor'], meetAt: (s) => (s === 2 ? 'ak_f' : null), range: [[48, 74]],
  make: (step) => GOR.ackordrad(step), meet: mot,
  render(task, ui) {
    const g = grind(task, ui), { rad, pool } = task, n = rad.length; ui.el.classList.add('kol');
    const platser = el('div', 'rutrad'), brickor = el('div', 'brickor'); ui.el.append(platser, brickor);
    const ps = rad.map(() => { const p = el('div', 'ruta'); platser.appendChild(p); return p; }), bs = pool.map((r) => bricka(r, brickor));
    const av = (r) => bs[pool.indexOf(r)]; let at = 0, slips = 0, ljus = task.ljus;
    const fyll = (i) => { farga(ps[i], rad[i]); ps[i].classList.add('satt'); ps[i].textContent = nameOf(rad[i]); };
    const tom = () => ps.forEach((p) => { p.classList.remove('satt', 'nu'); p.textContent = ''; });
    const nu = (i) => ps.forEach((p, j) => p.classList.toggle('nu', j === i));
    const tur = () => { at = 0; tom(); nu(0); g.unlock(); av(rad[0]).classList.add('tapme'); };
    const play = (slow, first) => {
      if (!first) ui.quiz.stop(); g.lock(); tom(); bs.forEach((b) => b.classList.remove('tapme', 'playing'));
      const slag = slow ? 1.25 : 0.85, lead = first ? ui.lead : 0;
      const sek = kor(ui, rad.flatMap((r, i) => [{ t: i * slag, ms: full(r), dur: slag * 0.95 }, { t: i * slag, gor: () => { nu(i); if (ljus || i === 0) blinka(av(r), 'playing', slag * 0.75); } }]), lead);
      ui.quiz.later(tur, sek);
    };
    bs.forEach((b, i) => tap(b, () => {
      if (!g.open) return; const r = pool[i];
      A.stopAll(); lagg([{ t: 0, ms: full(r), dur: 1.1 }], 0.01); blinka(b, 'playing', 0.25);
      if (r === rad[at]) {
        fyll(at); bs.forEach((x) => x.classList.remove('tapme')); at++; nu(at); ui.progress(at / n);
        if (task.guide && at < n) av(rad[at]).classList.add('tapme');
        if (at < n) return;
        return ui.finish(task.meet ? { meet: true } : { right: true }, 1.1);
      }
      if (task.guide) return;
      blinka(b, 'fel', 0.5); slips++; bs.forEach((x) => x.classList.remove('tapme'));
      if (slips === 1) { ui.slip(); ljus = true; g.lock(); ui.quiz.later(() => play(true, false), 0.7); return; }
      const ratt = at; ui.quiz.stop(); tom();                     // facit: raden långsamt, och platserna fylls i tur och ordning
      ui.finish({ right: false, part: ratt / n }, kor(ui, rad.flatMap((x, k) => [{ t: k * 1.1, ms: full(x), dur: 1.0 }, { t: k * 1.1, gor: () => { fyll(k); nu(k); } }]), 0.6));
    }));
    ui.listen((slow) => play(slow, false)); play(false, true);
    task.auto = () => g.when(() => rad.forEach((r) => av(r).click()));
  },
});

// Låten: raden visar ackorden som färgade rutor. Först i egen takt (varje rätt bricka spelar sin bit av melodin), sedan går
// melodin av sig själv och brickorna ska tryckas när rutorna lyser. Ett fel är gratis, det andra ger facit: låten spelas upp.
addSort('acklat', {
  label: 'Ackord till en låt', max: 2, weight: (s) => (s >= 2 ? 3 : 2), meets: ['ak_lat'], range: [[48, 81]],
  make: (step) => GOR.acklat(step), meet: mot,
  render(task, ui) {
    const g = grind(task, ui), n = task.n, lat = LAT.slice(0, n), pool = [60, 65, 67], SLAG = 0.7, IN = 4 * SLAG; ui.el.classList.add('kol');
    const platser = el('div', 'rutrad lat'), brickor = el('div', 'brickor'); ui.el.append(platser, brickor);
    const ps = lat.map(([r]) => { const p = el('div', 'ruta satt', nameOf(r)); farga(p, r); platser.appendChild(p); return p; }), bs = pool.map((r) => bricka(r, brickor));
    const av = (r) => bs[pool.indexOf(r)], nu = (i) => ps.forEach((p, j) => p.classList.toggle('nu', j === i));
    const melodi = (i, t, k = 1) => lat[i][1].map((m, j, all) => ({ t: t + j * SLAG * k, ms: [m], dur: (all.length === 1 ? 2 : 1) * SLAG * k * 0.95, vel: 0.95 }));
    const ackord = (i, t, k = 1) => ({ t, ms: full(lat[i][0]), dur: 2 * SLAG * k * 0.95, vel: 0.6 });
    const hela = (k = 1, fran = 0, till = n) => lat.slice(fran, till).flatMap((_, j) => { const i = fran + j, t = j * 2 * SLAG * k; return [ackord(i, t, k), ...melodi(i, t, k), { t, gor: () => nu(i) }]; });
    const status = lat.map(() => 0); let at = 0, fel = 0, t0 = 0, gang = 0, auto = false;
    const ratta = () => status.filter((s) => s > 0).length;
    const rensa = () => { status.fill(0); at = 0; ps.forEach((p) => p.classList.remove('klar', 'miss', 'nu')); bs.forEach((b) => b.classList.remove('tapme')); };
    const peka = () => { nu(at); bs.forEach((b) => b.classList.remove('tapme')); if (task.guide && at < n) av(lat[at][0]).classList.add('tapme'); };
    // Facit: den halva av låten där det gick fel spelas upp som den ska låta (hela låten blir för långt).
    const facit = (k) => { ui.quiz.stop(); const r = ratta(), a = k < 4 ? 0 : 4; ui.finish({ right: false, part: r / n }, kor(ui, [{ t: 0, gor: rensa }, ...hela(1, a, Math.min(n, a + 4))], 0.7)); };
    const miss = (k) => {
      if (task.done) return; if (task.takt) { status[k] = -1; ps[k].classList.add('miss'); }
      if (++fel === 1) return ui.slip();
      facit(k);
    };
    // I takt: fyra slag räknar in, sedan går melodin och rutorna lyser i tur och ordning.
    const starta = (first) => {
      if (!first) ui.quiz.stop(); const me = ++gang; rensa(); g.lock();
      ui.quiz.later(() => {
        const a = lagg([...[0, 1, 2, 3].map((j) => ({ t: j * SLAG, trumma: 'tick', vel: j ? 0.6 : 0.9 })), ...lat.flatMap((_, i) => melodi(i, IN + i * 2 * SLAG))]);
        t0 = a + IN; pulsVid(ui, 60 / SLAG, a); ui.sounding(IN + n * 2 * SLAG);
        [0, 1, 2, 3].forEach((j) => synk(ui.quiz, () => blinka(ps[0], 'snart', SLAG * 0.5), 0.07 + j * SLAG));
        lat.forEach(([r], i) => {
          synk(ui.quiz, () => nu(i), 0.07 + IN + i * 2 * SLAG);
          ui.quiz.later(() => { if (me === gang && !status[i]) miss(i); }, 0.07 + IN + (2 * i + 1.1) * SLAG);
          if (auto) ui.quiz.later(() => av(r).click(), 0.07 + IN + i * 2 * SLAG + 0.05);
        });
        ui.quiz.later(() => { if (me === gang && !task.done) ui.finish({ right: true }, 0.4); }, 0.07 + IN + n * 2 * SLAG);
        g.unlock();
      }, first ? ui.lead : 0);
    };
    bs.forEach((b, i) => tap(b, () => {
      if (!g.open) return; const r = pool[i]; blinka(b, 'playing', 0.25);
      if (task.takt) {
        lagg([{ t: 0, ms: full(r), dur: 2 * SLAG * 0.95, vel: 0.7 }], 0.01);
        const k = latRuta(klocka() - t0, n, SLAG); if (k < 0 || status[k]) return;
        if (r !== lat[k][0]) return miss(k);
        status[k] = 1; ps[k].classList.add('klar'); ui.progress(ratta() / n); return;
      }
      if (r === lat[at][0]) {                                    // i egen takt: rätt bricka spelar ackordet och melodins bit
        lagg([ackord(at, 0), ...melodi(at, 0)], 0.01); status[at] = 1; ps[at].classList.add('klar'); at++; peka(); ui.progress(at / n);
        if (at === n) ui.finish(task.meet ? { meet: true } : { right: true }, 2 * SLAG);
        return;
      }
      lagg([{ t: 0, ms: full(r), dur: 0.8, vel: 0.6 }], 0.01); if (task.guide) return;
      blinka(b, 'fel', 0.5); miss(at);
    }));
    // Lyssna-knappen: i egen takt spelas låten upp som den ska låta, i takt börjar den om.
    ui.listen((slow) => {
      if (task.takt) return starta(false);
      ui.quiz.stop(); g.lock(); rensa(); ui.quiz.later(() => { rensa(); g.unlock(); peka(); }, kor(ui, hela(slow ? 1.4 : 1)));
    });
    if (task.takt) { starta(true); task.auto = () => { auto = true; if (g.open) starta(false); }; return; }
    g.unlock(); peka();
    task.auto = () => g.when(() => lat.forEach(([r]) => av(r).click()));
  },
});

// ---------- Ackordens tråd ----------
// Trappan: först bara öra och ett finger (en eller flera, samma eller byte, rockens två toner), sedan bygga med tre toner,
// sedan glad och ledsen (många möt-kort och jämförelser före frågan), sedan flytta, lucka, bas, brickor och till sist en låt.
// Orden som ska läras står framlyfta i rubriken, och rösten säger dem två gånger.
const DM = { sv: ['dur', 'moll'], en: ['major', 'minor'] };
addOrd({ m_ak_flera: { sv: ['ackord'], en: ['chord'] }, m_ak_skala: { sv: ['durskalan', 'durackordet'], en: ['major scale', 'major chord'] }, m_ak_glad: DM, m_ak_tuff: DM, m_ak_glad2: DM, m_ak_tuff2: DM, m_ak_jamfor: DM });

const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'ackord', namn: 'Ackord', om: 'Från att höra om det är en ton eller flera, till att bygga ackord med tre toner, höra glad och ledsen, höra när ackordet byts och spela tre ackord till en melodi.', steg: [
  R('enflera', 0, 'En enda ton hörs. Tryck på kulan.', 'en ton', 5, 'ak_en'),
  R('enflera', 0, 'Tre toner hörs på en gång. Tryck på kulorna.', 'flera toner på en gång är ett ackord', 5, 'ak_flera'),
  R('enflera', 0, 'En ton eller tre toner på en gång? En kula eller tre kulor.', '', 5),
  R('ackbyte', 0, 'Samma ackord fyra gånger. Tryck på kortet.', 'ett ackord kan ligga kvar', 5, 'ak_samma'),
  R('ackbyte', 0, 'Två slag på ett ackord, sedan två på ett annat. Tryck på kortet.', 'ackordet kan bytas', 5, 'ak_byte'),
  R('ackbyte', 0, 'Fyra slag. Var det samma ackord hela tiden, eller byttes det?', '', 5),
  R('enflera', 1, 'Två toner hörs på en gång. Tryck på kulorna.', 'två toner på en gång', 5, 'ak_tva'),
  R('enflera', 1, 'En ton eller två toner på en gång?', '', 5),
  R('rockack', 0, 'En ton ligger och lyser. Tryck på tangenten som blinkar, så hörs rockens ackord. Tryck sedan på den gröna knappen.', 'rockens ackord: två toner. Prova, och säg klar med gröna knappen', 5, 'ak_rock'),
  R('rockack', 0, 'Rockens ackord hörs. Två tangenter har ringar: prova båda och välj den som låter som målet. Gröna knappen när du är klar.', '', 5),
  R('rockack', 1, 'Rockens ackord från C. Prova de vita tangenterna tills det låter som målet (fyra vita tangenter upp).', 'hitta tonen utan ringar', 6),
  R('enflera', 2, 'En, två eller tre toner? Tonerna kommer en i taget och ligger kvar.', 'räkna tonerna i ett ackord', 6),
  R('byggack', 0, 'Bygg ett ackord från C: ta en, hoppa över en, ta en, hoppa över en, ta en. Tangenterna blinkar i tur och ordning.', 'ett ackord med tre toner byggs på tangenterna', 6, 'ak_hoppa'),
  R('byggack', 0, 'Bygg ackordet från C. Ringar visar de tre tangenterna.', '', 6),
  R('byggack', 1, 'Bygg ackordet från C. Bara första tangenten visas.', 'utan ringar', 6),
  R('ackbyte', 1, 'En rad ackord i jämn takt. Knappen blinkar när ackordet byts: tryck då.', 'trycka precis när ackordet byts', 6, 'ak_tryck'),
  R('ackbyte', 1, 'Sex slag i jämn takt. Tryck på knappen när ackordet byts.', '', 6),
  R('ackordrad', 0, 'Två ackord har var sin bricka. Raden spelas, tryck sedan på brickorna som blinkar.', 'ackord som brickor med färg och bokstav', 6, 'ak_brickor'),
  R('ackordrad', 0, 'Tre ackord i rad med två brickor (C och G). Brickorna lyser när de spelas. Tryck i samma ordning.', '', 6),
  // Aldrig fler än två möt-kort i rad: motorn lägger en fråga ur en känd sort emellan (next i ear.js). Trappan står i samma ordning.
  R('gladtuff', 0, 'Ett glatt ackord hörs. Tryck på det glada ansiktet.', 'ett glatt ackord kallas dur, och tonerna kommer från durskalan', 6, 'ak_glad'),
  R('gladtuff', 0, 'Durskalan spelas på tangenterna och tonerna räknas: 1, 2, 3, 4, 5, 6, 7. Sedan lyfts 1, 3 och 5 fram: de blir durackordet. Tryck på dem.', 'durackordet är ton 1, 3 och 5 i durskalan', 6, 'ak_skala'),
  R('gladtuff', 0, 'Ett ledset ackord hörs. Tryck på det ledsna ansiktet.', 'ett ledset ackord kallas moll', 6, 'ak_tuff'),
  R('gladtuff', 0, 'Två högtalare från samma ton: först glad, sedan ledsen. Tryck på den glada.', 'jämföra glad och ledsen sida vid sida', 6, 'ak_jamfor'),
  R('gladtuff', 0, 'Ett glatt ackord från en annan ton. Tryck på ansiktet.', '', 6, 'ak_glad2'),
  R('gladtuff', 0, 'Ett ledset ackord från en annan ton. Tryck på ansiktet.', '', 6, 'ak_tuff2'),
  R('gladtuff', 0, 'Två högtalare spelar samma ackord, en gång glatt och en gång ledset. Vilken lät glad?', '', 6),
  R('byggack', 2, 'Bygg ackordet från F eller G. Bara första tangenten visas.', 'samma mönster från F och G', 6),
  R('rockack', 2, 'Rockens ackord från en annan ton. Samma avstånd: fyra vita tangenter upp.', 'samma ackord från andra toner', 6),
  R('ackordrad', 1, 'Tre ackord i rad med två brickor. Bara den första lyser, resten måste höras.', 'höra ackordbytet utan att se det', 7),
  R('enflera', 3, 'En, två eller tre toner, alla på en gång.', 'räkna utan att tonerna kommer en i taget', 7),
  R('gladtuff', 1, 'Ett ackord på piano. Glad eller ledsen?', 'höra glad eller ledsen utan att jämföra', 7),
  R('mitten', 0, 'Ett glatt ackord ligger. Mittentonen flyttar ett litet steg ner och ackordet blir ledset. Tryck där det blinkar.', 'mittentonen bestämmer glad eller ledsen', 7, 'ak_flytta'),
  R('mitten', 0, 'Gör det glada ackordet ledset. Två tangenter har ringar: prova och välj. Gröna knappen när du är klar.', '', 7),
  R('byggack', 3, 'Bygg ackordet från en annan vit tangent (D, E eller A blir ledsna ackord). Bara första tangenten visas.', 'mönstret från alla vita tangenter', 7),
  R('mitten', 1, 'Ett ledset ackord ligger. Mittentonen flyttar ett litet steg upp och ackordet blir glatt. Tryck där det blinkar.', 'åt andra hållet: från ledsen till glad', 7, 'ak_flytta2'),
  R('mitten', 1, 'Gör ackordet glatt eller ledset (bilden visar vilket). Prova tangenterna mellan de två som lyser.', '', 7),
  R('acklucka', 0, 'Ett ackord med tre toner hörs, men bara två lyser. Tryck på tangenten som blinkar.', 'en ton saknas', 7, 'ak_lucka'),
  R('acklucka', 0, 'Ackordet hörs. De två nedersta tonerna lyser. Hitta den översta: prova tills det låter som målet.', '', 7),
  R('rockack', 3, 'Rockens ackord med elgitarr. Hitta den andra tonen.', 'ett annat ljud: elgitarr', 7),
  R('ackordrad', 2, 'En ny bricka, den gröna (F). Raden spelas, tryck på brickorna som blinkar.', 'ett tredje ackord', 7, 'ak_f'),
  R('ackordrad', 2, 'Tre ackord i rad med tre brickor (C, F och G). Bara den första lyser.', '', 7),
  R('gladtuff', 2, 'Tonerna kommer en i taget. Glad eller ledsen?', 'höra känslan när tonerna inte låter samtidigt', 8),
  R('ackbyte', 2, 'Åtta slag och två byten. Tryck vid båda.', 'två byten i samma rad', 7),
  R('ackbas', 0, 'Ackordet visas som tre kulor. Basen tar samma ton som den nedersta kulan, fast mörkare. Tryck där det blinkar.', 'en baston under ackordet', 7, 'ak_bas'),
  R('ackbas', 0, 'Ackordet ligger. Tre bastoner har ringar: prova dem och välj den som låter stadigt.', '', 7),
  R('acklucka', 1, 'En av ackordets tre toner saknas, vilken som helst. Hitta den.', 'också mitten eller botten kan saknas', 8),
  R('mitten', 2, 'Gör ackordet glatt eller ledset, från andra toner än C.', 'samma flytt från andra toner', 8),
  R('ackbas', 1, 'Ackordet ligger. Prova alla bastoner. Färgprickarna hjälper.', 'välja bland alla bastoner', 8),
  R('gladtuff', 3, 'Ackordet spelas med ett annat ljud (elpiano, gitarr eller orgel). Glad eller ledsen?', 'samma känsla i andra ljud', 8),
  R('ackordrad', 3, 'Fyra ackord i rad med tre brickor.', 'fyra ackord att hålla i huvudet', 8),
  R('acklat', 0, 'Rutorna visar ackorden. Tryck på brickan som blinkar, en ruta i taget, så hörs början av en låt.', 'ackord och melodi blir en låt', 7, 'ak_lat'),
  R('acklat', 0, 'Fyra rutor. Tryck på brickan med samma färg som rutan som lyser. Varje tryck spelar en bit av låten.', '', 7),
  R('acklucka', 2, 'Mittentonen saknas, och ackordet kan vara glatt eller ledset. Lyssna noga och prova.', 'höra om mitten ska vara glad eller ledsen', 8),
  R('ackbas', 2, 'Hitta bastonen utan färgprickar.', 'utan stöd', 8),
  R('acklat', 1, 'Åtta rutor: hela första delen av låten, med alla tre ackord.', 'en hel ackordföljd', 8),
  R('gladtuff', 4, 'Rockens ackord med två toner hörs. Det är varken glatt eller ledset. Tryck på blixten.', 'rockens ackord saknar mittentonen', 8, 'ak_tom'),
  R('gladtuff', 4, 'Glad, ledsen eller rock (bara två toner)?', '', 8),
  R('acklat', 2, 'Melodin går av sig själv. Tryck på rätt bricka varje gång en ny ruta lyser.', 'spela ackorden i takt till melodin', 8),
] });
