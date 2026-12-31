// Tråden Hemton: musik har ett hemma, en ton där melodin kan sluta och vila. Barnet hör om en melodi är färdig eller
// hänger i luften, väljer tonen som tar melodin hem, hittar hemtonen på tangenterna, hör vilket svar som passar på en
// fråga och gör till sist ett eget svar som landar hemma. Orden till barnen är bara hemma, borta och färdig.
// Fem sorter: hm_fardig och hm_svar ritas som vanliga kort, hm_landa, hm_hitta och hm_eget har egna ytor
// (kulraden ur kulrad.js och klaviaturen ur klav.js). Det som går att räkna på ligger överst och provas i hem.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad, say } from './bas.js';
import { BILD } from './ear.js';
import { ballSvg, isBlack, tap, el, addStyle, pick, INK } from './ton.js';
import { keyboard } from './klav.js';
import { kulrad } from './kulrad.js';
import { vid as visaVid } from './klocka.js';
addStyle(new URL('./hem.css', import.meta.url));

// ---------- Det som går att räkna på ----------
// En melodi skrivs som steg i skalan räknat från hemtonen: 0 = hemma, 1 = tonen över, -1 = tonen under, 7 = hemma en
// oktav upp. I C-dur är 0 1 2 3 4 = C D E F G. Då går samma fras att spela i vilken tonart som helst.
export const DUR = [0, 2, 4, 5, 7, 9, 11], MOLL = [0, 2, 3, 5, 7, 8, 10];
export const tonAv = (grad, grund = 60, skala = DUR) => grund + skala[((grad % 7) + 7) % 7] + 12 * Math.floor(grad / 7);
export const SLAG = 0.42;                 // sekunder per ton i melodierna (jämn puls, sista tonen lång)
export const SV = 0.36;                   // fråga och svar går lite raskare
const kl = (x, a, b) => Math.max(a, Math.min(b, Math.round(x) || 0)), uniq = (xs) => [...new Set(xs)];
// Stegen blir toner: [{ m, len }]. Alla toner är ett slag utom den sista, som är lång (sist slag).
export const tonerAv = (grader, grund = 60, skala = DUR, sist = 3) => grader.map((g, i) => ({ m: tonAv(g, grund, skala), len: i === grader.length - 1 ? sist : 1 }));
export const langd = (toner, slag = SLAG) => toner.reduce((s, t) => s + t.len * slag, 0);

// Fraserna: allt utom sista tonen (s), och var hemma ligger för just den frasen (hem: 0 eller 7). De börjar på C, E eller G,
// går mest stegvis och närmar sig slutet uppifrån (E D och sedan C) eller nerifrån (A B och sedan C).
const F = (hem, ...s) => ({ s, hem });
export const FRASER = [
  F(0, 0, 2, 4, 2, 1), F(0, 2, 3, 4, 2, 1), F(0, 4, 3, 2, 1), F(0, 0, 1, 2, 3, 2, 1), F(0, 2, 2, 4, 4, 2, 1), F(0, 4, 2, 0, 1, 2, 1),
  F(0, 0, 4, 3, 2, 1), F(0, 2, 4, 3, 2, 1), F(0, 0, 2, 1, 3, 2, 1), F(0, 4, 4, 3, 2, 1), F(0, 0, 2, 1, 0, -1), F(0, 2, 1, 0, -1), F(0, 4, 2, 1, 0, -1),
  F(7, 0, 2, 4, 5, 6), F(7, 4, 4, 5, 6), F(7, 4, 2, 4, 5, 6), F(7, 2, 4, 5, 6), F(7, 7, 6, 5, 6),
];
// Moll: börjar på A eller E, så att örat hör A som hemma innan slutet kommer.
export const MOLLFRASER = [
  F(0, 0, 2, 4, 2, 1), F(0, 4, 3, 2, 1), F(0, 0, 1, 2, 3, 2, 1), F(0, 4, 2, 0, 1, 2, 1), F(0, 0, 0, 4, 4, 2, 1),
  F(0, 0, 4, 3, 2, 1), F(0, 4, 4, 3, 2, 1), F(0, 0, 2, 1, 3, 2, 1), F(0, 4, 5, 4, 2, 1),
];
// Fem toner (utan skalans fjärde och sjunde ton): i G-dur och F-dur blir det bara vita tangenter.
export const PENTA = [
  F(0, 0, 1, 2, 4, 2, 1), F(0, 4, 2, 1, 2, 1), F(0, 2, 4, 5, 4, 2, 1), F(0, 0, 2, 4, 2, 1), F(0, 4, 5, 4, 2, 1), F(0, 2, 1, 0, -2), F(0, 0, -2, 0, 1, 2, 1), F(0, 4, 4, 2, 2, 1),
];
// Sluttoner som inte är hemma. nara: grannarna till hemma (D och B i C-dur, de drar mest). stabil: tonerna som låter
// stadiga fast de inte är hemma (E och G). moll: inte mollens tredje ton, den låter som hemma i en annan tonart.
// hitta: tonen över hemma eller tonen fyra steg upp (D eller G). Sluttonen ligger aldrig långt från tonen före.
export function borta(fras, typ = 'nara') {
  const h = fras.hem, fore = fras.s[fras.s.length - 1];
  const kand = { nara: [h + 1, h - 1], stabil: [h + 2, h + 4, h - 3, h - 5], moll: [h - 1, h + 3, h + 4], hitta: [h + 1, h + 4, h - 3] }[typ] || [...borta(fras, 'nara'), ...borta(fras, 'stabil')];
  const ok = kand.filter((c) => Math.abs(c - fore) <= 3 && (typ === 'hitta' || c !== fore));
  return ok.length ? ok : [h + 1];
}

// Ackorden i en tonart: bastonen och tre toner över, räknat i halva tonsteg från hemtonen. I har hemtonen överst.
const ACK = { I: [0, [4, 7, 12]], IV: [5, [5, 9, 12]], V: [7, [2, 7, 11]], vi: [9, [4, 9, 12]], ii: [2, [5, 9, 14]] };
export const basTon = (m) => { let b = m; while (b >= 48) b -= 12; while (b < 36) b += 12; return b; };
export const ackord = (namn, grund = 60) => ({ namn, bas: basTon(grund + ACK[namn][0]), toner: ACK[namn][1].map((d) => grund + d) });
// Fyra ackord som slutar hemma (på I) eller borta (oftast på V).
export const FOLJDER = {
  hem: [['I', 'IV', 'V', 'I'], ['I', 'vi', 'V', 'I'], ['I', 'ii', 'V', 'I'], ['vi', 'IV', 'V', 'I'], ['IV', 'I', 'V', 'I'], ['I', 'vi', 'IV', 'I']],
  borta: [['I', 'IV', 'I', 'V'], ['I', 'vi', 'IV', 'V'], ['I', 'IV', 'ii', 'V'], ['vi', 'IV', 'I', 'V'], ['IV', 'I', 'IV', 'V'], ['I', 'V', 'I', 'IV']],
};
const ACKSLAG = 2 * SLAG, ACKSIST = 1.6;   // varje ackord är två slag, det sista klingar ut

// Fråga och svar: fyra toner var. Frågan slutar borta (på tonen över hemma eller fyra steg upp). Svarens tre första
// toner leder mot hemma.
export const FRAGOR = [[0, 1, 2, 1], [0, 2, 3, 4], [2, 1, 0, 1], [4, 2, 0, 1], [0, 0, 2, 4], [2, 3, 4, 1], [4, 3, 2, 1], [0, 2, 1, 4], [2, 4, 3, 1], [0, 1, 2, 4]];
export const SVAR = [[4, 2, 1], [2, 2, 1], [4, 3, 1], [0, 2, 1], [3, 2, 1], [1, 2, 1], [2, 0, 1], [2, 1, -1], [2, 3, 1], [0, 1, -1]];
const SVARDEL = 5 * SV, SVARPAUS = [0.45, 0.5];       // en fras är fem slag (tre korta toner och en lång), och pausen efter frågan och mellan svaren

// Klaviaturen i Hitta hemtonen: sju vita tangenter i rad har precis en av varje ton, så hemma finns alltid en enda gång.
const VIT = [0, null, 1, null, 2, 3, null, 4, null, 5, null, 6];
export const vitNr = (m) => Math.floor(m / 12) * 7 + VIT[((m % 12) + 12) % 12];
export const vitTon = (nr) => Math.floor(nr / 7) * 12 + DUR[((nr % 7) + 7) % 7];
// Alla fönster om sju vita tangenter där tonerna får plats: [[lägsta, högsta], ...]. Tomt om tonerna spänner över för mycket.
export function fonster(toner, antal = 7) {
  const nr = toner.map(vitNr), lo = Math.min(...nr), hi = Math.max(...nr), ut = [];
  for (let a = hi - antal + 1; a <= lo; a++) ut.push([vitTon(a), vitTon(a + antal - 1)]);
  return ut;
}
// Ett eget svar är rätt när det har fyra toner och den sista är hemma. Allt annat är fritt.
export const bedomEget = (svar, hem) => svar.length === 4 && svar[3] === hem;

// En ny tonart varje gång: aldrig samma som i uppgiften före.
const senast = {};
const nyTonart = (nyckel, lista) => (senast[nyckel] = pick(lista.filter((g) => g !== senast[nyckel])));
const NARA3 = [[0, 1, 2], [-1, 0, 1], [-2, -1, 0]], ACK3 = [[0, 2, 4], [-3, 0, 2], [-5, -3, 0]];      // tre val: grannar, eller ackordets toner

// Uppgifternas data per sort och steg.
export const GOR = {
  // Färdig eller inte. 0: bas under och slut på granntonerna. 1: utan bas. 2: slut på de stadiga tonerna. 3: andra
  // tonarter. 4: moll. 5: fyra ackord.
  hm_fardig(step) {
    const s = kl(step, 0, 5), hemma = Math.random() < 0.5, t = { hemma, answer: hemma ? 'hem' : 'borta' };
    if (s === 5) {
      const grund = nyTonart('ack', [60, 55, 53]), foljd = pick(FOLJDER[hemma ? 'hem' : 'borta']);
      return Object.assign(t, { grund, foljd, ack: foljd.map((n) => ackord(n, grund)), prompt: 'q_hm_ackord' });
    }
    const moll = s === 4, grund = s === 3 ? nyTonart('fardig', [55, 65, 62]) : moll ? 57 : 60, fras = pick(moll ? MOLLFRASER : FRASER);
    const sista = hemma ? fras.hem : pick(borta(fras, moll ? 'moll' : s < 2 ? 'nara' : s === 2 ? 'stabil' : 'alla'));
    return Object.assign(t, { grund, moll, hem: tonAv(fras.hem, grund, moll ? MOLL : DUR), toner: tonerAv([...fras.s, sista], grund, moll ? MOLL : DUR), bas: s === 0 ? basTon(grund) : null });
  },
  // Ta melodin hem. 0: två val, hemma och en granne. 1: tre grannar. 2: tre toner ur ackordet. 3: andra tonarter.
  // 4: valen är tysta tills bocken är tryckt, och kulorna har färg (bara vita tangenter, så att varje ton har sin färg).
  hm_landa(step) {
    const s = kl(step, 0, 4);
    for (;;) {
      const grund = s === 3 ? nyTonart('landa', [55, 65, 62]) : s === 4 ? nyTonart('inre', [60, 55, 65]) : 60, fras = pick(FRASER);
      const upps = s === 0 ? [[0, 1], [-1, 0]] : s === 1 ? NARA3 : s === 2 ? ACK3 : [...NARA3, ...ACK3];
      const val = pick(upps).map((d) => tonAv(fras.hem + d, grund)), stam = tonerAv(fras.s, grund, DUR, 1);
      if (s === 4 && [...stam.map((t) => t.m), ...val].some(isBlack)) continue;
      const t = { grund, stam, val, answer: tonAv(fras.hem, grund), tyst: s === 4, farg: s === 4, notes: uniq([...stam.map((x) => x.m), ...val]) };
      if (s === 4) t.prompt = 'q_hm_inre';
      return t;
    }
  },
  // Hitta hemtonen. 0: tangenterna blinkar med melodin och den sista (hemma) lyser medan den låter. 1: sista tonen
  // lyser inte. 2: melodin slutar borta. 3: en annan tonart med fem toner, och hemma är inte alltid C.
  hm_hitta(step) {
    const s = kl(step, 0, 3);
    for (;;) {
      const grund = s === 3 ? nyTonart('hitta', [60, 67, 65]) : 60, fras = pick(s === 3 ? PENTA : FRASER);
      const slutarBorta = s === 2 || (s === 3 && Math.random() < 0.5), sista = slutarBorta ? pick(borta(fras, 'hitta')) : fras.hem;
      const toner = tonerAv([...fras.s, sista], grund), hem = tonAv(fras.hem, grund), f = fonster([...toner.map((t) => t.m), hem]);
      if (!f.length) continue;
      const [lo, hi] = pick(f);
      return { grund, toner, answer: hem, lo, hi, slutarBorta, ljus: s === 1 ? 'utansista' : 'alla', kvar: s === 0, notes: uniq([...toner.map((t) => t.m), hem]) };
    }
  },
  // Vilket svar passar. 0: svaren skiljer sig bara i sista tonen. 1: i de två sista. 2: det felaktiga slutar på en
  // stadig ton. 3: moll.
  hm_svar(step) {
    const s = kl(step, 0, 3), moll = s === 3, grund = moll ? 57 : 60, skala = moll ? MOLL : DUR, stam = pick(SVAR), fore = stam[2];
    const hem = [...stam, 0], F0 = { s: stam, hem: 0 };
    const fel = moll ? [...stam, pick(borta(F0, 'moll'))] : s === 0 ? [...stam, pick([1, -1])] : s === 1 ? [stam[0], stam[1], ...pick([[0, 1], [2, 1], [0, -1]])] : [...stam, pick([2, 4].filter((c) => Math.abs(c - fore) <= 3))];
    const ratt = Math.random() < 0.5 ? 0 : 1, grader = ratt === 0 ? [hem, fel] : [fel, hem];
    const t = { grund, moll, fraga: tonerAv(pick(FRAGOR), grund, skala, 2), svar: grader.map((g) => tonerAv(g, grund, skala, 2)), answer: String(ratt), sing: true };
    t.notes = uniq([...t.fraga, ...t.svar.flat()].map((x) => x.m));
    return t;
  },
  // Gör ett eget svar. 0: hemtangenten har ett hus. 1: inget hus. 2: G-dur på tangenterna G A B C D.
  hm_eget(step) {
    const s = kl(step, 0, 2), grund = s === 2 ? 67 : 60;
    return { grund, hem: grund, answer: grund, fraga: tonerAv(pick(FRAGOR), grund, DUR, 2), lo: grund, hi: grund + 7, hus: s === 0, notes: [0, 2, 4, 5, 7].map((d) => grund + d) };
  },
};
// Så länge låter en uppgift innan barnet kan svara (sekunder, utan rösten).
export const lyssnaTid = (t) => (t.ack ? 3 * ACKSLAG + ACKSIST : t.svar ? 3 * SVARDEL + SVARPAUS[0] + SVARPAUS[1] : langd(t.toner || t.stam || t.fraga));

// ---------- Texter ----------
export const TEXT = {
  sv: { q_hm_fardig: 'Färdig eller inte?', q_hm_ackord: 'Slutar ackorden hemma?', q_hm_landa: 'Ta melodin hem', q_hm_inre: 'Tänk dig hemtonen', q_hm_hitta: 'Hitta hemtonen', q_hm_svar: 'Vilket svar passar?', q_hm_eget: 'Gör ett eget svar',
    m_hm_hemma: 'Hemma: melodin är färdig', m_hm_borta: 'Borta: inte färdig än', m_hm_moll: 'Hemma kan låta dystert', m_hm_ackord: 'Ackord kan också gå hem',
    m_hm_landa: 'Sista tonen tar melodin hem', m_hm_inre: 'Välj först, lyssna sedan', m_hm_hitta: 'Här bor hemtonen', m_hm_kvar: 'Hemma finns kvar',
    m_hm_svar: 'En fråga och ett svar', m_hm_eget: 'Ditt svar slutar hemma' },
  en: { q_hm_fardig: 'Finished or not?', q_hm_ackord: 'Do the chords end at home?', q_hm_landa: 'Take the tune home', q_hm_inre: 'Imagine the home note', q_hm_hitta: 'Find the home note', q_hm_svar: 'Which answer fits?', q_hm_eget: 'Make your own answer',
    m_hm_hemma: 'Home: the tune is finished', m_hm_borta: 'Away: not finished yet', m_hm_moll: 'Home can sound gloomy', m_hm_ackord: 'Chords can go home too',
    m_hm_landa: 'The last note goes home', m_hm_inre: 'Choose first, then listen', m_hm_hitta: 'The home note lives here', m_hm_kvar: 'Home is still there',
    m_hm_svar: 'A question and an answer', m_hm_eget: 'Your answer ends at home' },
};
addText(TEXT);

// ---------- Bilder ----------
// Tonen är en orange kula. Hemma: kulan står i dörren till ett hus. Borta: kulan är ute på vägen, och vägen fortsätter.
const L = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const boll = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f08a2c" ${L}/><circle cx="${x - r * 0.32}" cy="${y - r * 0.34}" r="${r * 0.26}" fill="#fff" opacity=".75"/>`;
const HUSET = `<rect x="20" y="33" width="60" height="32" rx="3" fill="#fbe9c0" ${L}/><path d="M50 5 L92 36 H8 Z" fill="#e0483c" ${L}/><rect x="39" y="41" width="22" height="24" rx="3" fill="#7a4a22" ${L}/>`;
const hus = (cls = '', kula = true) => `<svg class="${cls}" viewBox="0 0 100 70" aria-hidden="true">${HUSET}${kula ? boll(50, 55, 8) : ''}</svg>`;
const VAG = `<svg class="ic" viewBox="0 0 100 70" aria-hidden="true"><path d="M-4 62 C 22 62, 30 48, 54 46" fill="none" stroke="#8d93ad" stroke-width="16" stroke-linecap="round"/><path d="M-4 62 C 22 62, 30 48, 54 46" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 7"/>${boll(50, 33, 10)}<circle cx="70" cy="31" r="4.6" fill="${INK}"/><circle cx="82" cy="25" r="3.8" fill="${INK}"/><circle cx="92" cy="19" r="3" fill="${INK}"/></svg>`;
const KORT = () => [{ id: 'hem', html: hus('ic') }, { id: 'borta', html: VAG }];
const KULA = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#9fb0d8" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="13.5" r="4.4" fill="#fff" opacity=".6"/></svg>`;
const BOCK = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 21l8 8 14-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------- Ljud ----------
// Fraserna spelas en gång för att lyssnas på, så de läggs på ljudklockan strax efter nu. Tonerna räknas fram först.
// Utan ljud händer inget här: bilderna går på uppgiftens egna timrar och uppgiften går att klara ändå.
// o.bas: en baston under ('alla' = på varje slag, 'sist' = bara under sista tonen). o.handtag samlar det som går att tysta.
function laggToner(toner, o = {}) {
  const { start = 0.06, slag = SLAG, inst = 'keys', bas = null, basNar = 'alla', handtag = null } = o;
  if (!A.ready()) return;
  A.warm(inst, toner.map((t) => t.m)); if (bas != null) A.warm('bassline', [bas]);
  const t0 = A.now() + start; let s = 0;
  toner.forEach((t, i) => {
    const sek = t.len * slag, sist = i === toner.length - 1;
    const h = A.note(inst, t.m, { when: t0 + s, dur: Math.max(0.3, sek * 0.95), vel: 0.85 }); if (handtag && h) handtag.push(h);
    if (bas != null && (basNar === 'alla' || sist)) for (let b = 0; b < (sist ? 1 : t.len); b++) A.note('bassline', bas, { when: t0 + s + b * slag, dur: sist ? sek : slag * 0.9, vel: sist ? 0.75 : 0.6 });
    s += sek;
  });
}
function laggAckord(ack, k = 1) {
  if (!A.ready()) return;
  A.warm('keys', uniq(ack.flatMap((a) => a.toner))); A.warm('bassline', uniq(ack.map((a) => a.bas)));
  const t0 = A.now() + 0.06;
  ack.forEach((a, i) => {
    const sist = i === ack.length - 1, dur = (sist ? ACKSIST : ACKSLAG * 0.95) * k;
    A.chord('keys', a.toner, { when: t0 + i * ACKSLAG * k, dur, vel: 0.8, strum: 0.012 }); A.note('bassline', a.bas, { when: t0 + i * ACKSLAG * k, dur, vel: 0.7 });
  });
}
const blink = (quiz, kort, at, sek) => { if (!kort || !quiz) return; visaVid(quiz, () => kort.classList.add('playing'), at + 0.06); visaVid(quiz, () => kort.classList.remove('playing'), at + 0.06 + sek); };

// ---------- Korten: färdig eller inte ----------
const LANGSAMT = 1.5;
function fardigLjud(t) {
  const sek = lyssnaTid(t); t.opts = t.meet ? KORT().filter((o) => o.id === t.answer) : KORT();
  t.notes = t.ack ? uniq(t.ack.flatMap((a) => a.toner)) : uniq(t.toner.map((x) => x.m));
  t.len = (k) => sek * (k > 1 ? LANGSAMT : 1);
  t.sound = (slow) => { const k = slow ? LANGSAMT : 1; if (t.ack) laggAckord(t.ack, k); else laggToner(t.toner, { slag: SLAG * k, bas: t.bas }); return sek * k; };
  return t;
}
// Möt-korten: en kort melodi med bas under som slutar hemma, en som hänger kvar på tonen över, en i moll, och fyra ackord.
const MOT_FARDIG = {
  hm_hemma: { answer: 'hem', grader: [4, 3, 2, 1, 0], grund: 60, skala: DUR },
  hm_borta: { answer: 'borta', grader: [2, 3, 4, 2, 1], grund: 60, skala: DUR },
  hm_moll: { answer: 'hem', grader: [4, 3, 2, 1, 0], grund: 57, skala: MOLL },
  hm_ackord: { answer: 'hem', foljd: ['I', 'IV', 'V', 'I'], grund: 60 },
};
addSort('hm_fardig', {
  label: 'Hemton: färdig eller inte', max: 5, weight: 1, meets: ['hm_hemma', 'hm_borta'], meetAt: (s) => (s === 4 ? 'hm_moll' : s === 5 ? 'hm_ackord' : null), range: [[50, 79]],
  make: (step) => fardigLjud(GOR.hm_fardig(step)),
  meet(t, m) {
    const d = MOT_FARDIG[m]; t.answer = d.answer; t.hemma = d.answer === 'hem'; t.grund = d.grund; delete t.ack; delete t.toner;
    if (d.foljd) t.ack = d.foljd.map((n) => ackord(n, d.grund)); else { t.toner = tonerAv(d.grader, d.grund, d.skala); t.bas = basTon(d.grund); }
    fardigLjud(t);
  },
});

// ---------- Korten: vilket svar passar ----------
// Frågan spelas på gitarr, svaren på pianot. Kort 1 och kort 2 lyser medan deras svar låter. När facit ska höras
// (fel svar, eller trycket på möt-kortet) spelas bara frågan och det rätta svaret.
function svarLjud(t) {
  const hel = lyssnaTid(t);
  t.opts = [0, 1].map((i) => ({ id: String(i), html: BILD.box[i] }));
  t.len = (k) => hel * (k > 1 ? LANGSAMT : 1);
  t.sound = (slow, quiz, kort) => {
    const ratt = +t.answer, facit = !kort || !!(quiz && quiz.facit && !t.meet), k = slow && !facit ? LANGSAMT : 1;
    const delar = facit ? [[t.fraga, 'guitar', -1], [t.svar[ratt], 'keys', ratt]] : [[t.fraga, 'guitar', -1], [t.svar[0], 'keys', 0], [t.svar[1], 'keys', 1]];
    let s = 0;
    delar.forEach(([toner, inst, nr], j) => {
      laggToner(toner, { start: 0.06 + s, slag: SV * k, inst });
      if (kort && nr >= 0) blink(quiz, kort[nr], s, SVARDEL * k);
      s += (SVARDEL + (j < delar.length - 1 ? SVARPAUS[Math.min(j, 1)] : 0)) * k;
    });
    return s;
  };
  return t;
}
addSort('hm_svar', {
  label: 'Hemton: vilket svar passar', max: 3, weight: 2, meets: ['hm_svar'], range: [[55, 72]],
  make: (step) => svarLjud(GOR.hm_svar(step)),
  meet(t) { t.fraga = tonerAv([0, 1, 2, 1], 60, DUR, 2); t.svar = [tonerAv([4, 2, 1, 0], 60, DUR, 2), tonerAv([4, 2, 1, 1], 60, DUR, 2)]; t.answer = '0'; svarLjud(t); },
});

// ---------- Egna ytor: det som är lika ----------
// Ytan är låst (klassen hm-vanta) medan något ska höras. Knappar och tangenter svarar ändå på ett tryck, men trycket
// räknas inte. S.gen byts när något avbryts, så att blinkningar som hör till det gamla inte ritas.
function scen(task, ui, cls) {
  const Q = ui.quiz, rot = el('div', 'hm ' + cls + ' hm-vanta'); ui.el.appendChild(rot);
  const S = { rot, open: false, gen: 0, autoPa: false, gang: null,
    later: (fn, s) => Q.later(fn, Math.max(0, s)),
    las() { S.open = false; rot.classList.add('hm-vanta'); },
    oppna() { if (task.done) return; S.open = true; rot.classList.remove('hm-vanta'); },
    klar() { S.open = false; rot.classList.remove('hm-vanta'); rot.classList.add('hm-klar'); },
    // Bara från lyssna-knappen: tystar allt och släcker alla väntande tider. Den som anropar lägger öppningen igen.
    tyst() { Q.stop(); ui.sounding(0); S.gen++; },
    // Spelar toner och anropar vid(i, ton, sek) i den stund varje ton låter. Svarar med när det är slut (sekunder från nu).
    spela(toner, o = {}) {
      const { start = 0.06, slag = SLAG, vid = null } = o, gen = S.gen; laggToner(toner, o); let s = start;
      toner.forEach((t, i) => { const sek = t.len * slag; if (vid) visaVid(Q, () => { if (S.gen === gen) vid(i, t, sek); }, s); s += sek; });
      return s;
    },
    // Testroboten: väntar tills ytan är öppen och gör sedan ett steg i taget.
    robot(steg, paus = 0.3) {
      S.gang = () => { if (task.done || !rot.isConnected) return; if (!S.open) return S.later(S.gang, 0.12); steg(); if (!task.done) S.later(S.gang, paus); };
      task.auto = () => { S.autoPa = true; S.gang(); };
    },
    // Lyssna igen: allt tystnar, hor(slow) spelar och lägger öppningen på nytt.
    lyssna(hor) { ui.listen((slow) => { S.tyst(); hor(slow); if (S.autoPa) S.gang(); }); S.later(() => hor(false), ui.lead); },
  };
  return S;
}
const kortTon = (t) => ({ m: t.m, len: 1 }), lang = (m, len = 3) => ({ m, len });
const blinkSek = (sek) => Math.max(0.12, Math.min(0.45, sek * 0.7));

// ---------- Ta melodin hem ----------
// Kulraden visar melodin med en tom plats sist. Under den två eller tre kulor att välja bland, mörkast till vänster.
// Ett tryck på en kula lägger den på den tomma platsen och spelar melodins två sista toner och sedan den tonen.
// Bocken bekräftar. På det sista steget är valen tysta tills bocken är tryckt.
function ritaLanda(task, ui) {
  const S = scen(task, ui, 'hm-landa' + (task.farg ? '' : ' hm-neutral')), stam = task.stam, n = stam.length, ratt = task.val.indexOf(task.answer);
  const rad = kulrad({ toner: [...stam, { m: null, len: 2 }], visa: task.farg ? 'bokstav' : 'farg', mitt: Math.min(...stam.map((t) => t.m), ...task.val) });      // ingen kula får oktavstrecket
  const topp = el('div', 'hm-topp'), nere = el('div', 'hm-nere'), bock = el('button', 'hm-bock av', BOCK), handtag = [];
  topp.append(rad.el, el('span', 'hm-mal', hus('', false)));
  let vald = -1;
  const knappar = task.val.map((m, i) => {
    const b = el('button', 'hm-val', task.farg ? ballSvg(m) : KULA); b.type = 'button'; b.style.setProperty('--h', task.val.length > 1 ? i / (task.val.length - 1) : 0.5);
    tap(b, () => valj(i)); nere.appendChild(b); return b;
  });
  bock.type = 'button'; tap(bock, klart); nere.appendChild(bock); S.rot.append(topp, nere);
  const tystna = () => { for (const h of handtag.splice(0)) h.stop(); S.gen++; };
  const radBlink = (bort = 0) => (i, t, sek) => rad.blink(i + bort, blinkSek(sek));
  // Det som pekas ut: på möt-kortet den rätta kulan, och när en kula är vald pulserar bocken.
  const peka = () => { knappar.forEach((b, i) => b.classList.toggle('hm-pek', !!task.guide && vald !== ratt && i === ratt)); bock.classList.toggle('hm-pek', vald >= 0 && (!task.guide || vald === ratt)); };
  const hor = (slow) => {
    S.las(); tystna(); rad.stopp(); rad.nu(-1); knappar.forEach((b) => b.classList.remove('hm-pek')); bock.classList.remove('hm-pek');
    const sek = S.spela(stam, { slag: SLAG * (slow ? LANGSAMT : 1), vid: radBlink() });
    ui.sounding(sek); S.later(() => { S.oppna(); if (vald < 0) rad.nu(n); peka(); }, sek + 0.1);
  };
  // Så blir slutet med den valda tonen: melodins två sista toner och sedan den.
  const prova = (i, start = 0.03) => { tystna(); return S.spela([...stam.slice(-2), lang(task.val[i], 2)], { start, handtag, vid: radBlink(n - 2) }); };
  function valj(i) {
    const b = knappar[i]; b.classList.add('hm-ner'); setTimeout(() => b.classList.remove('hm-ner'), 160);      // knappen svarar alltid
    if (!S.open || (task.guide && i !== ratt)) return;
    vald = i; knappar.forEach((x, k) => x.classList.toggle('hm-vald', k === i)); bock.classList.remove('av');
    rad.byt(n, lang(task.val[i], 2)).nu(-1); peka();
    if (!task.tyst) prova(i);
  }
  function klart() {
    if (!S.open || vald < 0) { bock.classList.add('hm-nej'); setTimeout(() => bock.classList.remove('hm-nej'), 350); return; }
    tystna(); S.klar(); knappar.forEach((b) => b.classList.remove('hm-pek', 'hm-vald')); bock.classList.remove('hm-pek');
    const hela = [...stam, lang(task.answer)], ok = vald === ratt;
    knappar[ratt].classList.add('hm-ratt');
    if (task.meet || ok) {                                        // hela melodin med slutet, och basen landar under sista tonen
      rad.satt(n);
      return ui.finish(task.meet ? { meet: true } : { right: true }, S.spela(hela, { start: 0.35, vid: radBlink(), bas: basTon(task.grund), basNar: 'sist' }) + 0.2);
    }
    // Facit: det rätta valet blir grönt, den rätta tonen läggs på platsen och hela melodin hörs med rätt slut.
    // När valen var tysta hörs först slutet som barnet valde.
    knappar[vald].classList.add('hm-fel');
    const s = task.tyst ? prova(vald, 0.3) + 0.5 : 0.6;
    S.later(() => rad.byt(n, lang(task.answer, 2)).satt(n), s);
    ui.finish({ right: false }, S.spela(hela, { start: s, vid: radBlink(), bas: basTon(task.grund), basNar: 'sist' }) + 0.3);
  }
  S.lyssna(hor);
  S.robot(() => (vald !== ratt ? knappar[ratt] : bock).click());
}

// ---------- Hitta hemtonen ----------
// Melodin spelas och tangenterna blinkar med. Sedan trycker barnet på tangenten som är hemma. Första felet är gratis
// (melodin spelas igen), det andra är fel svar: då blir rätt tangent grön och melodin tas hem.
function ritaHitta(task, ui) {
  const S = scen(task, ui, 'hm-hitta'), toner = task.toner, n = toner.length, hem = task.answer, del = el('div', 'hm-klav');
  const kb = keyboard({ lo: task.lo, hi: task.hi, onPress: tryck }); del.appendChild(kb.el); S.rot.appendChild(del);
  let slips = 0;
  const lys = (alla) => (i, t, sek) => {
    const sist = i === toner.length - 1 && !alla;
    if (sist && task.ljus === 'utansista') return;
    kb.flash(t.m, sist && task.kvar ? sek * 0.9 : blinkSek(sek));
  };
  const hor = (slow) => {
    S.las(); kb.clear('lyser', 'tapme', 'fel');
    const sek = S.spela(toner, { slag: SLAG * (slow ? LANGSAMT : 1), vid: lys(false) });
    ui.sounding(sek); S.later(() => { S.oppna(); if (task.guide) kb.mark(hem, 'tapme'); }, sek - 0.35);
  };
  // Melodins två sista toner och sedan hemtonen: så låter det när melodin kommer hem.
  const hemat = (start) => S.spela([...toner.slice(-2).map(kortTon), lang(hem)], { start, vid: (i, t, sek) => kb.flash(t.m, blinkSek(sek)), bas: basTon(task.grund), basNar: 'sist' });
  function tryck(m) {
    if (!S.open || isBlack(m)) return;                           // tangenten låter ändå (klav.js), men räknas inte
    const ok = m === hem; if (task.guide && !ok) return;
    if (ok) {
      S.klar(); kb.clear('tapme').mark(m, 'ratt');
      return ui.finish(task.meet ? { meet: true } : { right: true }, task.slutarBorta ? hemat(0.55) + 0.2 : 0.5);
    }
    kb.mark(m, 'fel');
    if (++slips === 1) { ui.slip(); S.las(); S.later(() => { kb.mark(m, 'fel', false); hor(false); }, 0.7); return; }
    // Facit: rätt tangent blir grön, melodin hörs igen med alla tangenter, och slutade den borta tas den hem.
    S.klar(); kb.mark(hem, 'ratt'); S.later(() => kb.mark(m, 'fel', false), 0.6);
    const facit = task.slutarBorta ? [...toner.slice(0, -1), lang(toner[n - 1].m, 2), lang(hem)] : toner;
    ui.finish({ right: false }, S.spela(facit, { start: 0.7, vid: (i, t, sek) => kb.flash(t.m, blinkSek(sek)), bas: basTon(task.grund), basNar: 'sist' }) + 0.3);
  }
  S.lyssna(hor);
  S.robot(() => kb.key(hem).click());
}

// ---------- Gör ett eget svar ----------
// Frågan spelas på gitarr och ligger som fyra kulor i raden. Barnet trycker fyra toner på fem tangenter, och raden
// fylls i. Enda regeln: sista tonen ska vara hemma (huset efter raden). Blir den inte det får barnet byta sista tonen
// en gång. När svaret är rätt hörs frågan och svaret efter varandra med trummor under.
const EGET_VISA = [4, 2, 1, 0], EGET_ROBOT = [2, 1, 1, 0];       // stegen som möt-kortet pekar ut, och det testroboten spelar
function ritaEget(task, ui) {
  const S = scen(task, ui, 'hm-eget'), fraga = task.fraga, hem = task.hem, svar = [], topp = el('div', 'hm-topp'), del = el('div', 'hm-klav'), mal = el('span', 'hm-mal', hus('', false));
  const rad = kulrad({ toner: [...fraga, null, null, null, { m: null, len: 2 }], brott: [4], mitt: task.grund });
  const kb = keyboard({ lo: task.lo, hi: task.hi, color: 'all', onPress: tryck });
  for (const m of kb.map.keys()) if (isBlack(m)) kb.mark(m, 'dold');                       // bara de fem vita finns
  if (task.hus || task.guide) kb.key(hem).appendChild(el('span', 'hm-hus', hus('', false)));
  topp.append(rad.el, mal); del.appendChild(kb.el); S.rot.append(topp, del);
  A.prepare([['d', 'kick'], ['d', 'snare'], ['d', 'hat'], ...fraga.map((t) => ['guitar', t.m])]);
  const visa = (task.guide ? EGET_VISA : EGET_ROBOT).map((g) => tonAv(g, task.grund));
  let slips = 0, ater = null;                                  // ater = tar bort den felaktiga sista tonen efter det fria felet
  const peka = () => { kb.clear('tapme'); rad.nu(4 + svar.length); if (task.guide && svar.length < 4) kb.mark(visa[svar.length], 'tapme'); };
  const lys = (bort) => (i, t, sek) => { rad.blink(i + bort, blinkSek(sek)); kb.flash(t.m, blinkSek(sek)); };
  const hor = (slow) => {
    if (ater) ater();                                          // lyssna-knappen släckte tiden som skulle ta bort den felaktiga tonen: gör det här
    S.las(); kb.clear('lyser', 'tapme'); rad.stopp(); rad.nu(-1); mal.classList.remove('hm-pek');
    const sek = S.spela(fraga, { slag: SLAG * (slow ? LANGSAMT : 1), inst: 'guitar', vid: lys(0) });
    ui.sounding(sek); S.later(() => { S.oppna(); peka(); }, sek - 0.3);
  };
  // Frågan och svaret efter varandra, fyra slag var. trummor: bastrumma, virvel och hi-hat under.
  const bada = (start, sista, trummor) => {
    const q = fraga.map(kortTon), a = [...svar.slice(0, 3).map((m) => ({ m, len: 1 })), lang(sista)];
    S.spela(q, { start, inst: 'guitar', vid: lys(0) });
    if (trummor && A.ready()) { const t0 = A.now() + start; for (let b = 0; b < 8; b++) { A.drum('hat', { when: t0 + b * SLAG, vel: 0.55 }); if (b % 4 === 0) A.drum('kick', { when: t0 + b * SLAG, vel: 0.8 }); if (b % 4 === 2) A.drum('snare', { when: t0 + b * SLAG, vel: 0.6 }); } }
    return S.spela(a, { start: start + 4 * SLAG, vid: lys(4), bas: basTon(task.grund), basNar: 'sist' });
  };
  function tryck(m) {
    if (!S.open || isBlack(m) || (task.guide && m !== visa[svar.length])) return;
    const i = svar.length; svar.push(m); rad.byt(4 + i, { m, len: i === 3 ? 2 : 1 }); if (ui.progress) ui.progress(svar.length / 4);
    if (svar.length < 4) return peka();
    kb.clear('tapme'); rad.nu(-1);
    if (bedomEget(svar, hem)) {
      S.klar(); kb.mark(hem, 'ratt'); rad.satt(7);
      return ui.finish(task.meet ? { meet: true } : { right: true }, bada(0.6, hem, true) + 0.2);
    }
    kb.mark(m, 'fel');
    if (++slips === 1) {                                         // en gång till: bara sista tonen byts, och huset visar vart den ska
      ui.slip(); S.las(); mal.classList.add('hm-pek'); const v = say('hm_sisthem');
      ater = () => { ater = null; kb.mark(m, 'fel', false); svar.pop(); rad.byt(7, { m: null, len: 2 }); };
      S.later(() => { if (ater) ater(); S.oppna(); peka(); }, Math.max(0.9, Math.min(v, 3)));
      return;
    }
    // Facit: hemtangenten blir grön, den sista kulan byts mot hemtonen, och frågan hörs med svaret som det blir då.
    S.klar(); kb.mark(hem, 'ratt'); mal.classList.remove('hm-pek');
    S.later(() => { kb.mark(m, 'fel', false); rad.byt(7, lang(hem, 2)).satt(7); }, 0.6);
    ui.finish({ right: false, part: 0.5 }, bada(0.8, hem, false) + 0.3);
  }
  S.lyssna(hor);
  S.robot(() => kb.key(visa[svar.length]).click(), 0.22);
}

// ---------- Sorterna med egna ytor ----------
// Möt-korten: en uppgift på lättaste sättet där det rätta pekas ut (task.guide är satt av motorn).
addSort('hm_landa', {
  label: 'Hemton: ta melodin hem', max: 4, weight: 2, meets: ['hm_landa'], meetAt: (s) => (s === 4 ? 'hm_inre' : null), range: [[50, 81]],
  make: (step) => GOR.hm_landa(step),
  meet(t, m) {
    const inre = m === 'hm_inre', stam = tonerAv([2, 3, 4, 2, 1], 60, DUR, 1), val = [60, 62, 64];
    Object.assign(t, { grund: 60, stam, val: inre ? val : val.slice(0, 2), answer: 60, tyst: inre, farg: inre, notes: uniq([...stam.map((x) => x.m), ...val]) });
  },
  render: ritaLanda,
});
addSort('hm_hitta', {
  label: 'Hemton: hitta hemtonen', max: 3, weight: 2, meets: ['hm_hitta'], meetAt: (s) => (s === 2 ? 'hm_kvar' : null), range: [[55, 79]],
  make: (step) => GOR.hm_hitta(step),
  meet(t, m) {
    const borta_ = m === 'hm_kvar', toner = tonerAv(borta_ ? [0, 2, 4, 2, 1, 1] : [4, 3, 2, 1, 0]);
    Object.assign(t, { grund: 60, toner, answer: 60, lo: 59, hi: 69, slutarBorta: borta_, ljus: 'alla', kvar: !borta_, notes: uniq(toner.map((x) => x.m)) });
  },
  render: ritaHitta,
});
addSort('hm_eget', {
  label: 'Hemton: gör ett eget svar', max: 2, weight: 2, meets: ['hm_eget'], range: [[60, 74]],
  make: (step) => GOR.hm_eget(step),
  meet(t) { Object.assign(t, GOR.hm_eget(0), { fraga: tonerAv([0, 1, 2, 1], 60, DUR, 2) }); },
  render: ritaEget,
});

// ---------- Tråden ----------
// Först hörs skillnaden på hemma och borta med bas under. Sedan vävs sorterna: välja tonen som tar melodin hem, höra
// vilket svar som passar, hitta hemma på tangenterna. Stödet tas bort i steg (basen, grannarna, ljuset, huset), och
// moll, ackord och det tysta valet kommer sist. Aldrig mer än tre frågesteg i rad med bara två val.
const R = (sort, step, text, ny = '', fran = 7, mot) => ({ sort: 'hm_' + sort, step, text, ny, fran, mot });
export const TRAD = addTrad({ id: 'hemton', namn: 'Hemma och borta: hemtonen', om: 'Höra att musik har ett hemma: om en melodi är färdig eller hänger i luften, vilken ton som tar den hem, var hemma ligger på tangenterna, och göra ett eget svar som landar hemma.', steg: [
  R('fardig', 0, 'En kort melodi med bas under slutar hemma. Tryck på huset.', 'en melodi kan sluta hemma', 6, 'hm_hemma'),
  R('fardig', 0, 'En melodi med bas under stannar på tonen bredvid hemma och hänger i luften. Tryck på vägen.', 'en melodi kan sluta borta', 6, 'hm_borta'),
  R('fardig', 0, 'En melodi med bas under. Slutar den hemma (huset) eller på tonen bredvid (vägen)? Lika många toner och samma rytm, bara slutet skiljer.', '', 6),
  R('landa', 0, 'Melodin spelas utan sin sista ton. Kulan som pulserar tar den hem. Tryck på den och sedan på bocken.', 'välja sista tonen', 6, 'hm_landa'),
  R('landa', 0, 'Sista tonen saknas. Två kulor att prova: hemma och tonen bredvid. Varje tryck spelar slutet. Bocken bekräftar.', '', 6),
  R('fardig', 1, 'Färdig eller inte? Samma sak utan bas.', 'utan bas under', 6),
  R('landa', 1, 'Sista tonen saknas. Tre kulor bredvid varandra att prova.', 'tre val', 6),
  R('svar', 0, 'En fråga på gitarr, sedan två svar på piano. Högtalaren som pulserar har svaret som slutar hemma.', 'fråga och svar', 6, 'hm_svar'),
  R('svar', 0, 'En fråga och två svar. Svaren skiljer sig bara i sista tonen. Vilket slutar hemma?', '', 6),
  R('hitta', 0, 'Melodin spelas och tangenterna blinkar med. Den slutar hemma. Tryck på tangenten som pulserar.', 'hemma har en tangent', 7, 'hm_hitta'),
  R('hitta', 0, 'Tangenterna blinkar med melodin, och den sista lyser länge. Tryck på tangenten där melodin kom hem.', '', 7),
  R('fardig', 2, 'Färdig eller inte? Den ofärdiga slutar på en ton som låter stadig (E eller G i C-dur).', 'ett slut som nästan låter färdigt', 7),
  R('landa', 2, 'Sista tonen saknas. Tre kulor längre isär (ackordets toner). Vilken är hemma?', 'val som ligger längre isär', 7),
  R('hitta', 1, 'Tangenterna blinkar med melodin, men inte för sista tonen. Var landade den?', 'höra var melodin landar', 7),
  R('svar', 1, 'En fråga och två svar. Svaren skiljer sig i de två sista tonerna.', 'svaren skiljer sig mer', 7),
  R('fardig', 3, 'Färdig eller inte? En ny tonart för varje melodi (G, F eller D).', 'hemma kan vara en annan ton', 7),
  R('landa', 3, 'Sista tonen saknas. En ny tonart för varje melodi.', '', 7),
  R('hitta', 2, 'Melodin stannar på en annan ton, men hemma finns kvar. Tryck på tangenten som pulserar och hör melodin komma hem.', 'hemma finns också när melodin slutar borta', 7, 'hm_kvar'),
  R('hitta', 2, 'Melodin slutar borta. Tryck på tangenten som är hemma, inte den sista som lyste.', '', 7),
  R('svar', 2, 'En fråga och två svar. Det felaktiga svaret slutar på en ton som låter stadig.', '', 7),
  R('eget', 0, 'En fråga på gitarr. Tryck fyra toner som svar, där det pekas. Den sista är hemma, där huset står.', 'göra ett eget svar', 7, 'hm_eget'),
  R('eget', 0, 'Svara med fyra egna toner på fem tangenter. Enda regeln: den sista ska vara hemma. Hemtangenten har ett hus.', '', 7),
  R('fardig', 4, 'En dyster melodi (moll) med bas under slutar hemma. Tryck på huset.', 'hemma i moll', 7, 'hm_moll'),
  R('fardig', 4, 'Färdig eller inte? Melodierna går i moll.', '', 7),
  R('hitta', 3, 'En annan tonart med fem toner, bara vita tangenter. Hemma är C, G eller F, och melodin slutar hemma eller borta.', 'hemma är inte alltid C', 8),
  R('eget', 1, 'Ett eget svar på fyra toner som slutar hemma. Inget hus på tangenten.', 'utan hus', 7),
  R('svar', 3, 'En fråga och två svar i moll. Vilket slutar hemma?', '', 8),
  R('landa', 4, 'Kulorna har färg men är tysta. Tryck på kulan som pulserar och sedan på bocken: först då hörs slutet.', 'tysta val', 8, 'hm_inre'),
  R('landa', 4, 'Valen är tysta tills bocken är tryckt. Tänk dig hur varje slut skulle låta och välj hemtonen.', 'höra tonen inom sig', 8),
  R('fardig', 5, 'Fyra ackord som slutar hemma. Tryck på huset.', 'ackord har också ett hemma', 8, 'hm_ackord'),
  R('fardig', 5, 'Fyra ackord. Slutar de hemma eller borta?', '', 8),
  R('eget', 2, 'Ett eget svar i en annan tonart: tangenterna G A B C D, och hemma är G.', 'eget svar i en annan tonart', 8),
] });
