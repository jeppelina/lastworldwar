// Tråden Uttryck: hur musiken spelas. Samma toner kan spelas hackigt eller mjukt, fortare och fortare eller långsammare
// och långsammare, med en styrka som smyger sig på eller hoppar till. Och att trycka snabbt när musiken ändras.
// Fyra sorter ritas som vanliga kort (ingen egen render, bara opts, answer, sound och len, som i klang.js). Den femte,
// ut_frys, har sin egen yta: en ring som visar musiken och en stor knapp. Den går på plattans klocka (klocka.js) och
// går att klara med ljudet av, för ringen ändras i samma stund som musiken. Se MODULER.md.
import * as A from '../audio.js';
import { addSort, addText, addTrad, T } from './bas.js';
import { BILD } from './ear.js';
import { rnd, pick, tap, el, addStyle, INK } from './ton.js';
import { INSTRUMENT } from './bilder-instrument.js';
import { klocka, tryckTid, nyRunda, trumVid, tonVid, pulsVid, vid, synk } from './klocka.js';
addStyle(new URL('./uttryck.css', import.meta.url));

addText({
  sv: { q_ut_hack: 'Hackigt eller mjukt?', q_ut_hackigast: 'Vilken var hackigast?', q_ut_byter: 'Vilken bild passar?',
    q_ut_fart: 'Fortare eller långsammare?', q_ut_fart3: 'Hur ändras farten?', q_ut_smyg: 'Smyger eller hoppar?', q_ut_smyg4: 'Hur ändras styrkan?', q_ut_vad: 'Vad ändrades?',
    q_ut_frys: 'Tryck när musiken ändras', q_ut_frys0: 'Tryck när det blir tyst', q_ut_frys1: 'Tryck när det blir starkt', q_ut_frys2: 'Tryck när någon ny spelar',
    q_ut_frys3: 'Tryck när farten byts', q_ut_frys4: 'Tryck när det blir ljusare', q_ut_frys5: 'Tryck när det blir mjukt',
    m_ut_frys: 'Tryck när musiken tystnar', m_ut_hackigt: 'Hackigt', m_ut_mjukt: 'Mjukt', m_ut_byter: 'Först hackigt, sedan mjukt',
    m_ut_fortare: 'Fortare och fortare', m_ut_langsammare: 'Långsammare och långsammare', m_ut_lika: 'Lika fort hela tiden',
    m_ut_smyger: 'Styrkan smyger sig på', m_ut_hoppar: 'Styrkan hoppar till',
    m_ut_vadstyrka: 'Styrkan ändrades', m_ut_vadfart: 'Farten ändrades', m_ut_vadsatt: 'Sättet att spela ändrades', ut_knapp: 'Tryck här' },
  en: { q_ut_hack: 'Choppy or smooth?', q_ut_hackigast: 'Which one was choppier?', q_ut_byter: 'Which picture fits?',
    q_ut_fart: 'Faster or slower?', q_ut_fart3: 'How does the speed change?', q_ut_smyg: 'Creeping or jumping?', q_ut_smyg4: 'How does it change?', q_ut_vad: 'What changed?',
    q_ut_frys: 'Tap when the music changes', q_ut_frys0: 'Tap when it goes quiet', q_ut_frys1: 'Tap when it gets loud', q_ut_frys2: 'Tap when someone new plays',
    q_ut_frys3: 'Tap when the speed changes', q_ut_frys4: 'Tap when it gets brighter', q_ut_frys5: 'Tap when it gets smooth',
    m_ut_frys: 'Tap when the music stops', m_ut_hackigt: 'Choppy', m_ut_mjukt: 'Smooth', m_ut_byter: 'First choppy, then smooth',
    m_ut_fortare: 'Faster and faster', m_ut_langsammare: 'Slower and slower', m_ut_lika: 'The same speed all along',
    m_ut_smyger: 'The loudness creeps up', m_ut_hoppar: 'The loudness jumps',
    m_ut_vadstyrka: 'The loudness changed', m_ut_vadfart: 'The speed changed', m_ut_vadsatt: 'The way of playing changed', ut_knapp: 'Tap here' },
});

// ---------- Bilder ----------
// Stora former med tjocka linjer, i samma stil som högtalaren och kulraden i klang.js.
const svg = (body) => `<svg class="ic" viewBox="0 0 100 70" aria-hidden="true">${body}</svg>`, L = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const ORANGE = '#f08a2c', BLA = '#2b8fe0', TURKOS = '#2fc9b0';
const kula = (x, y, r, fill = ORANGE, mer = '') => `<circle cx="${x.toFixed(1)}" cy="${y}" r="${r}" fill="${fill}" ${L}${mer}/>`;
// Hackigt: korta toner med luft emellan, en rad prickar.
const prickar = (x0, x1, n, y = 35, r = 5.5) => Array.from({ length: n }, (_, i) => kula(x0 + ((x1 - x0) * i) / (n - 1), y, r)).join('');
// Mjukt: tonerna går i varandra, en våglinje utan avbrott. halvor = antal bågar.
const vag = (x0, x1, y = 35, a = 30, halvor = 4) => {
  const h = (x1 - x0) / halvor; let d = `M${x0} ${y} Q${x0 + h / 2} ${y - a} ${x0 + h} ${y}`; for (let i = 2; i <= halvor; i++) d += ` T${x0 + i * h} ${y}`;
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="11.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${TURKOS}" stroke-width="5.5" stroke-linecap="round"/>`;
};
// Farten: fem kulor som kommer tätare och tätare (1), glesare och glesare (-1) eller jämnt (0). När korten har öppnats blinkar
// kulorna i tur och ordning i samma takt som mellanrummen (uttryck.css), så att bilden inte behöver läsas från vänster till höger.
const TATARE = [30, 21.5, 16.5, 15];
function fartbild(riktning) {
  const g = riktning === 0 ? TATARE.map(() => 20.75) : riktning > 0 ? TATARE : [...TATARE].reverse(), sum = g.reduce((a, b) => a + b, 0); let x = (100 - sum) / 2;
  return svg([0, ...g].map((d) => { x += d; return kula(x, 35, 6, BLA, ` class="ut-bl" style="animation-delay:${(((x - (100 - sum) / 2) / sum) * 1.5).toFixed(2)}s"`); }).join(''));
}
// Styrkan: en kula per ton, större kula är starkare. Kulorna står tätt utan att gå i varandra.
function styrkebild(rs) { const bredd = rs.reduce((a, r) => a + 2 * r, 0) + (rs.length - 1) * 3; let x = (100 - bredd) / 2; return svg(rs.map((r) => { x += r; const k = kula(x, 35, r); x += r + 3; return k; }).join('')); }
const VAXER = [3, 4.4, 5.8, 7.2, 8.6, 10], HOPP = [3.5, 3.5, 3.5, 10, 10, 10];
const horn = svg(`<rect x="12" y="23" width="20" height="24" rx="4" fill="#4a4666" ${L}/><path d="M32 24 L50 10 V60 L32 46Z" fill="${ORANGE}" ${L}/>` + [0, 1, 2].map((i) => `<path d="M${60 + i * 11} ${27 - i * 7} Q${70 + i * 12} 35 ${60 + i * 11} ${43 + i * 7}" fill="none" ${L} stroke-width="4.5"/>`).join(''));
export const KORT = {
  hack: svg(prickar(12, 88, 5, 35, 6)), mjuk: svg(vag(9, 91)),
  hackmjuk: svg(prickar(8, 38, 3, 35, 5) + vag(54, 93, 35, 30, 2)), mjukhack: svg(vag(7, 46, 35, 30, 2) + prickar(62, 92, 3, 35, 5)),
  fortare: fartbild(1), langsammare: fartbild(-1), lika: fartbild(0),
  smyger: styrkebild(VAXER), hoppar: styrkebild(HOPP), smygner: styrkebild([...VAXER].reverse()), hopparner: styrkebild([...HOPP].reverse()),
  // Vad ändrades: högtalaren är styrkan, kulor tätt och glest är farten, prickar över en våglinje är sättet att spela.
  styrka: horn, fart: svg([8, 23, 38, 65, 92].map((x) => kula(x, 35, 6, BLA)).join('')), satt: svg(prickar(14, 86, 5, 17, 5) + vag(9, 91, 50, 24, 4)),
};
const kort = (id) => ({ id, html: KORT[id] });

// ---------- Ljud ----------
// Flöjten håller ut tonen så länge den spelas, så där blir skillnaden mellan hackigt och mjukt störst. Klaviaturen (keys,
// barnets valda) klingar av själv: där är skillnaden mindre.
const HALLEN = { organ: 1, flute: 1, brass: 1, lead: 1 };       // samma lista som HELD i ../audio.js
// Tonens längd i sekunder. Hackigt: mycket kort, resten av platsen är luft. Mjukt: tonen räcker över till nästa.
export const langd = (inst, hack, gap) => (hack ? (HALLEN[inst] ? 0.15 : 0.07) : HALLEN[inst] ? gap + 0.08 : gap * 1.6);
// En fras som toner i tid: [{ m, vid, dur, gain }]. hack är sant, falskt eller en lista med ett värde per ton.
export const frasToner = (inst, ms, gap, hack, gain = 1, vid0 = 0) => ms.map((m, i) => ({ m, vid: vid0 + i * gap, dur: langd(inst, Array.isArray(hack) ? hack[i] : hack, gap), gain }));
export const frasTid = (n, gap) => (n - 1) * gap + gap * 1.6;
const lagg = (inst, toner, t0) => { for (const x of toner) A.note(inst, x.m, { when: t0 + x.vid, dur: x.dur, vel: 0.85, gain: x.gain }); };
// Räknar fram ljuden innan de läggs i tid. En utdragen ton räknas fram för just sin längd, så den spelas en gång tyst.
function forbered(inst, toner) {
  if (!A.context()) return;
  if (!HALLEN[inst]) return A.warm(inst, toner.map((x) => x.m));
  const sett = new Set();
  for (const x of toner) { const k = x.m + ':' + Math.ceil(x.dur * 20); if (!sett.has(k)) { sett.add(k); A.note(inst, x.m, { when: A.now(), dur: x.dur, vel: 0.85, gain: 0.0001 }); } }
}
const blink = (quiz, kortet, at, sek) => { if (!kortet) return; vid(quiz, () => kortet.classList.add('playing'), at + 0.06); vid(quiz, () => kortet.classList.remove('playing'), at + 0.06 + sek); };

// Egna små fraser om sex toner i en durskala: stegvis med något språng, i jämn puls. Talen är steg i skalan.
const SKALA = [0, 2, 4, 5, 7, 9, 11, 12];
export const FRASER = [[0, 1, 2, 3, 4, 2], [4, 3, 2, 1, 0, 2], [0, 2, 1, 3, 2, 4], [4, 2, 3, 1, 2, 0], [0, 1, 2, 4, 3, 2], [2, 1, 0, 2, 4, 4]];
const melodi = (inst) => { const rot = pick(inst === 'keys' ? [60, 62, 65, 67] : [69, 72, 74]); return pick(FRASER).map((g) => rot + SKALA[g]); };
const GAP = 0.42;

// En fras, en gång.
function enFras(t, inst, ms, hack, gap = GAP) {
  t.len = (k) => frasTid(ms.length, gap * k);
  t.sound = (slow) => { const k = slow ? 1.6 : 1, toner = frasToner(inst, ms, gap * k, hack); forbered(inst, toner); lagg(inst, toner, A.now() + 0.06); return frasTid(ms.length, gap * k); };
}
// Två fraser efter varandra: delar = [{ gap, hack, gain }, { gap, hack, gain }]. blinka = korten är två högtalare som blinkar när de låter.
function tvaFraser(t, inst, ms, delar, blinka) {
  const PAUS = 0.55, tid = (k) => delar.map((d) => frasTid(ms.length, d.gap * k));
  t.len = (k) => { const [a, b] = tid(k); return a + PAUS * k + b; };
  t.sound = (slow, quiz, cards) => {
    const k = slow ? 1.6 : 1, [a, b] = tid(k), start = [0, a + PAUS * k], toner = delar.flatMap((d, i) => frasToner(inst, ms, d.gap * k, d.hack, d.gain ?? 1, start[i]));
    forbered(inst, toner); lagg(inst, toner, A.now() + 0.06);
    if (blinka && cards) [a, b].forEach((sek, i) => blink(quiz, cards[i], start[i], sek));
    return a + PAUS * k + b;
  };
}

// ---------- Hackigt eller mjukt ----------
// Steg 0: flöjt, en fras, mycket stor skillnad. 1: två högtalare spelar samma fras, vilken var hackigast. 2: klaviatur, där
// tonen dör ut själv och skillnaden är mindre. 3: frasen byter sätt mitt i, hackigt sedan mjukt eller tvärtom.
// Styrka, fart och tonläge är lika: bara tonernas längd skiljer.
addSort('ut_hack', {
  label: 'Hackigt eller mjukt', max: 3, weight: (s) => (s === 1 ? 2 : 1), range: [[60, 76]], meets: ['ut_hackigt', 'ut_mjukt'], meetAt: (s) => (s === 3 ? 'ut_byter' : null),
  make(s) {
    const inst = s === 2 ? 'keys' : 'flute', ms = melodi(inst), t = { notes: inst === 'keys' ? ms : [], inst, ms };
    if (s === 1) {
      const forst = Math.random() < 0.5; t.prompt = 'q_ut_hackigast'; t.sing = true; t.answer = forst ? '0' : '1'; t.opts = [0, 1].map((i) => ({ id: String(i), html: BILD.box[i] }));
      t.hack = [forst, !forst]; tvaFraser(t, inst, ms, t.hack.map((hack) => ({ gap: GAP, hack })), true);
    } else if (s >= 3) {
      const forst = Math.random() < 0.5; t.prompt = 'q_ut_byter'; t.answer = forst ? 'hackmjuk' : 'mjukhack'; t.opts = [kort('hackmjuk'), kort('mjukhack')];
      t.hack = ms.map((_, i) => (i < ms.length / 2) === forst); enFras(t, inst, ms, t.hack);
    } else { t.hack = Math.random() < 0.5; t.answer = t.hack ? 'hack' : 'mjuk'; t.opts = [kort('hack'), kort('mjuk')]; enFras(t, inst, ms, t.hack); }
    return t;
  },
  meet(t, m) {
    const ms = [72, 74, 76, 77, 79, 76], id = { ut_hackigt: 'hack', ut_mjukt: 'mjuk', ut_byter: 'hackmjuk' }[m];
    t.prompt = 'm_' + m; t.sing = false; t.notes = []; t.inst = 'flute'; t.ms = ms; t.answer = id; t.opts = [kort(id)];
    t.hack = id === 'hackmjuk' ? [true, true, true, false, false, false] : id === 'hack'; enFras(t, 'flute', ms, t.hack);
  },
});

// ---------- Fortare eller långsammare ----------
// En trumma slår nio slag och farten ändras lite i taget. Steg 0: farten dubblas eller halveras. 1: en och en halv gång.
// 2: tre kort, också lika fort hela tiden. 3: en melodi i stället för trumman, och ändringen är bara en och en fjärdedel.
// Mellanrummen mellan n slag. riktning 1 = fortare och fortare, -1 = långsammare, 0 = lika. kvot = sista farten delat med
// första, mitt = mellanrummet i mitten (sekunder). Mellanrummen ändras med samma andel varje gång.
export const fartGap = (riktning, kvot, n, mitt) => Array.from({ length: n - 1 }, (_, i) => mitt * Math.pow(kvot, riktning * (0.5 - i / (n - 2))));
const FART = [2, 1.5, 1.5, 1.25], FARTID = { 1: 'fortare', '-1': 'langsammare', 0: 'lika' }, TRAPPA = [0, 2, 4, 5, 7, 5, 4, 2, 0];
function fartLjud(t, gaps, ms) {
  const sum = gaps.reduce((a, b) => a + b, 0);
  t.len = (k) => (sum + 0.5) * k;
  t.sound = (slow) => {
    const k = slow ? 1.6 : 1; if (ms) A.warm('keys', ms); else A.drum('tom', { when: A.now(), vel: 0.001 });      // räknas fram innan det läggs i tid
    let vid = A.now() + 0.06;
    for (let i = 0; i <= gaps.length; i++) {
      if (ms) A.note('keys', ms[i], { when: vid, dur: gaps[Math.min(i, gaps.length - 1)] * k * 0.95, vel: 0.85 }); else A.drum('tom', { when: vid, vel: 0.9 });
      vid += (gaps[i] || 0) * k;
    }
    return (sum + 0.5) * k;
  };
}
addSort('ut_fart', {
  label: 'Fortare eller långsammare', max: 3, range: [[60, 74]], meets: ['ut_fortare', 'ut_langsammare'], meetAt: (s) => (s === 2 ? 'ut_lika' : null),
  make(s) {
    const val = s >= 2 ? [1, -1, 0] : [1, -1], riktning = pick(val), rot = pick([60, 62, 65, 67]), ms = s >= 3 ? TRAPPA.map((d) => rot + d) : null;
    const t = { notes: ms || [], riktning, kvot: FART[s], gaps: fartGap(riktning, FART[s], 9, rnd(38, 46) / 100), answer: FARTID[riktning], opts: val.map((r) => kort(FARTID[r])) };
    if (s >= 2) t.prompt = 'q_ut_fart3';
    fartLjud(t, t.gaps, ms); return t;
  },
  meet(t, m) {
    const riktning = { ut_fortare: 1, ut_langsammare: -1, ut_lika: 0 }[m];
    t.prompt = 'm_' + m; t.notes = []; t.riktning = riktning; t.kvot = 2; t.gaps = fartGap(riktning, 2, 9, 0.42); t.answer = FARTID[riktning]; t.opts = [kort(FARTID[riktning])]; fartLjud(t, t.gaps, null);
  },
});

// ---------- Smyger eller hoppar ----------
// Samma ton sex gånger. Styrkan ändras lite i taget (smyger) eller på en gång mitt i (hoppar). Steg 0: från svagt till starkt.
// 1: också från starkt till svagt, fyra kort. Styrkan skrivs som en kvot inom samma uppspelning, för plattans volym är okänd.
export function styrkor(smyger, upp, n = 6, lag = 0.1) { const g = Array.from({ length: n }, (_, i) => (smyger ? Math.pow(lag, 1 - i / (n - 1)) : i < n / 2 ? lag : 1)); return upp ? g : g.reverse(); }
const SMYG = { smyger: [true, true], hoppar: [false, true], smygner: [true, false], hopparner: [false, false] };
function styrkeLjud(t, m, gains, gap = 0.4) {
  t.notes = [m]; t.gains = gains; t.len = (k) => (gains.length * gap + 0.3) * k;
  t.sound = (slow) => { const k = slow ? 1.6 : 1; A.warm('keys', [m]); const t0 = A.now() + 0.06; gains.forEach((g, i) => A.note('keys', m, { when: t0 + i * gap * k, dur: gap * k * 0.95, vel: 0.85, gain: g })); return (gains.length * gap + 0.3) * k; };
}
addSort('ut_smyg', {
  label: 'Smyger eller hoppar', max: 1, range: [[57, 64]], meets: ['ut_smyger', 'ut_hoppar'],
  make(s) {
    const val = s === 0 ? ['smyger', 'hoppar'] : ['smyger', 'hoppar', 'smygner', 'hopparner'], id = pick(val), t = { answer: id, opts: val.map(kort) };
    if (s >= 1) t.prompt = 'q_ut_smyg4';
    styrkeLjud(t, pick([57, 60, 62, 64]), styrkor(...SMYG[id])); return t;
  },
  meet(t, m) { const id = m === 'ut_smyger' ? 'smyger' : 'hoppar'; t.prompt = 'm_' + m; t.answer = id; t.opts = [kort(id)]; styrkeLjud(t, 60, styrkor(...SMYG[id])); },
});

// ---------- Vad ändrades ----------
// En fras på flöjt spelas två gånger. Andra gången är en enda sak ändrad: styrkan, farten eller sättet (hackigt och mjukt).
// Steg 0: styrkan eller farten, stora ändringar. 1: alla tre. 2: mindre ändringar. När farten ändras spelas frasen mjukt
// båda gångerna: en hackig ton får mindre luft efter sig när det går fort, och då hade två saker ändrats.
const VAD = ['styrka', 'fart', 'satt'];
function vadDelar(id, upp, hack, liten) {
  const a = { gap: 0.36, hack: id === 'fart' ? false : hack, gain: 0.4 }, b = { ...a };
  if (id === 'styrka') b.gain = a.gain * (upp ? (liten ? 2 : 2.5) : liten ? 0.45 : 0.2);
  if (id === 'fart') b.gap = a.gap * (upp ? (liten ? 0.72 : 0.55) : liten ? 1.4 : 1.8);
  if (id === 'satt') b.hack = !a.hack;
  return [a, b];
}
addSort('ut_vad', {
  label: 'Vad ändrades', max: 2, weight: 2, meets: ['ut_vadstyrka', 'ut_vadfart'], meetAt: (s) => (s === 1 ? 'ut_vadsatt' : null),
  make(s) {
    const val = s === 0 ? ['styrka', 'fart'] : VAD, id = pick(val), ms = melodi('flute').slice(0, 5), t = { notes: [], vad: id, answer: id, opts: val.map(kort) };
    t.delar = vadDelar(id, Math.random() < 0.5, s >= 1 && Math.random() < 0.5, s >= 2); tvaFraser(t, 'flute', ms, t.delar, false); return t;
  },
  meet(t, m) {
    const id = m.slice(6); t.prompt = 'm_' + m; t.notes = []; t.vad = id; t.answer = id; t.opts = [kort(id)];
    t.delar = vadDelar(id, true, false, false); tvaFraser(t, 'flute', [72, 74, 76, 79, 76], t.delar, false);
  },
});

// ---------- Tryck när musiken ändras ----------
// En slinga går: trummor, bas och en liten melodi. Någon gång mellan 3 och 8 sekunder in ändras musiken tydligt, och barnet
// trycker på knappen så fort det hörs. Rätt är ett tryck inom marg sekunder efter ändringen. Ett tryck före ändringen:
// knappen skakar, det första är gratis och det andra är fel. Inget tryck i tid är också fel. Facit spelar om de två sista
// sekunderna före ändringen och två efter, och knappen lyser i samma stund som musiken ändras.
// hur = vad som ändras, ett per steg: musiken tystnar, blir stark, ett nytt instrument tar över melodin, farten byts,
// melodin hoppar en oktav upp, och hackigt blir mjukt. Allt annat är lika före och efter.
export const FRYS = [{ hur: 'tyst', marg: 1.5 }, { hur: 'stark', marg: 1.5 }, { hur: 'inst', marg: 1.4 }, { hur: 'fart', marg: 1.3 }, { hur: 'ljus', marg: 1.25 }, { hur: 'mjuk', marg: 1.2 }];
// Två egna slingor om två takter i åttondelar: melodin (null = paus) och basen på varje pulsslag.
const RIFF = [
  { mel: [69, 72, 74, 72, 76, 74, 72, 69, 67, 69, 72, 69, 74, 72, 69, null], bas: [45, 45, 48, 50, 45, 45, 43, 43] },
  { mel: [72, 76, 79, 76, 77, 76, 74, 72, 74, 77, 76, 74, 72, 74, 76, null], bas: [48, 48, 53, 53, 43, 43, 48, 48] },
];
const TRUM = { kick: [0, 8, 10], snare: [4, 12] };
export const PAR = [['keys', 'brass'], ['brass', 'keys'], ['keys', 'flute'], ['flute', 'brass']];      // vem som spelar melodin före och efter
const INSTBILD = { keys: INSTRUMENT.piano, brass: INSTRUMENT.trumpet, flute: INSTRUMENT.flojt };
// Hela slingan som steg i tid (ett steg är en åttondel): [{ t, puls, fore, ev }]. byte = pulsslaget där musiken ändras,
// byt = samma sak i sekunder. Stegen går till svans sekunder efter ändringen, så att facit har något att spela.
// ev är stegets ljud: { d, vel } för en trumma eller { inst, m, dur, gain } för en ton.
export function frysPlan(hur, { bpm = 104, byte = 6, riff = 0, kvot = 1.5, par = PAR[0], svans = 2.2 } = {}) {
  const R = RIFF[riff], s0 = 30 / bpm, s1 = hur === 'fart' ? s0 / kvot : s0, byt = byte * 2 * s0, steg = [];
  for (let i = 0; ; i++) {
    const fore = i < byte * 2, sek = fore ? s0 : s1, t = fore ? i * s0 : byt + (i - byte * 2) * s1; if (t >= byt + svans) break;
    const k = i % 16, ev = [], vol = hur === 'stark' ? (fore ? 0.2 : 1) : 0.85, later = fore || hur !== 'tyst';
    if (later) {
      const klipp = (dur) => (hur === 'tyst' ? Math.min(dur, byt - t) : dur);     // när musiken tystnar klingar ingen ton över
      if (hur === 'mjuk') { if (k % 2 === 0) ev.push({ d: 'hat', vel: 0.45 * vol }); }      // lätt komp, så att melodins sätt hörs
      else { ev.push({ d: 'hat', vel: (k % 2 ? 0.3 : 0.5) * vol }); if (TRUM.kick.includes(k)) ev.push({ d: 'kick', vel: 0.9 * vol }); if (TRUM.snare.includes(k)) ev.push({ d: 'snare', vel: 0.8 * vol }); }
      if (k % 2 === 0) ev.push({ inst: 'bass', m: R.bas[k / 2], dur: klipp(sek * 1.8), gain: 0.8 * vol });
      if (R.mel[k] != null) {
        const inst = hur === 'inst' ? par[fore ? 0 : 1] : hur === 'mjuk' ? 'flute' : 'keys';
        ev.push({ inst, m: R.mel[k] + (hur === 'ljus' && !fore ? 12 : 0), dur: klipp(hur === 'mjuk' ? langd('flute', fore, sek) : HALLEN[inst] ? sek * 0.92 : sek * 1.5), gain: 0.9 * vol });
      }
    }
    steg.push({ t, puls: later && k % 2 === 0, fore, ev });
  }
  return { hur, bpm, bpm2: hur === 'fart' ? bpm * kvot : bpm, byt, steg, par };
}
// Bedömer ett tryck. t och byt i sekunder från slingans början: 'fore' (för tidigt), 'ratt' eller 'sent'.
export const bedomFrys = (t, byt, marg) => (t < byt ? 'fore' : t <= byt + marg ? 'ratt' : 'sent');
// Slingans ljud, ett av varje.
function ljuden(plan) { const sett = new Map(); for (const s of plan.steg) for (const e of s.ev) { const k = e.d ? 'd' + e.d : e.inst + e.m + (HALLEN[e.inst] ? ':' + Math.ceil(e.dur * 20) : ''); if (!sett.has(k)) sett.set(k, e); } return [...sett.values()]; }
// Räknar genast fram det som inte redan finns, så att inget ljud kommer sent när slingan börjar.
function varm(plan) { if (!A.context()) return; for (const e of ljuden(plan)) { if (e.d) A.prepare([['d', e.d]]); else if (HALLEN[e.inst]) A.note(e.inst, e.m, { when: A.now(), dur: e.dur, vel: 0.85, gain: 0.0001 }); else A.warm(e.inst, [e.m]); } }
const efter = (t) => Math.max(0, t - klocka());                  // sekunder tills tiden t på plattans klocka
const blixt = (nod, cls) => { nod.classList.remove(cls); void nod.offsetWidth; nod.classList.add(cls); };      // startar om en kort animation

addSort('ut_frys', {
  label: 'Tryck när musiken ändras', max: FRYS.length - 1, weight: 2, range: [[67, 91]], meets: ['ut_frys'],
  make(s) {
    const p = FRYS[Math.max(0, Math.min(FRYS.length - 1, s))], bpm = rnd(96, 108), b = 60 / bpm, byte = rnd(Math.ceil(3 / b), Math.floor(8 / b));
    const plan = frysPlan(p.hur, { bpm, byte, riff: rnd(0, RIFF.length - 1), kvot: Math.random() < 0.5 ? 1.5 : 1 / 1.5, par: pick(PAR) });
    return { notes: [...new Set(plan.steg.flatMap((x) => x.ev).filter((e) => e.inst === 'keys').map((e) => e.m))], prompt: 'q_ut_frys' + s, hur: p.hur, marg: p.marg, plan };
  },
  // Möt-kortet: musiken tystnar efter sex pulsslag, och då pekas knappen ut. Kortet går vidare av sig självt om inget trycks.
  meet(t) { t.hur = 'tyst'; t.marg = 1.5; t.plan = frysPlan('tyst', { bpm: 104, byte: 6 }); t.notes = [...new Set(RIFF[0].mel.filter((m) => m != null))]; },
  render(task, ui) {
    const Lt = (fn, s) => ui.quiz.later(fn, s), plan = task.plan, mot = !!task.guide;
    const rot = el('div', 'ut ut-frys ut-h-' + plan.hur), scen = el('div', 'ut-scen'), lage = el('div', 'ut-lage'), ring = el('div', 'ut-ring'), ikon = el('div', 'ut-ikon'), knapp = el('button', 'ut-knapp', '<span class="ut-topp"></span>');
    knapp.type = 'button'; knapp.setAttribute('aria-label', T('ut_knapp'));
    ring.appendChild(ikon); lage.appendChild(ring); scen.appendChild(lage); rot.append(scen, knapp); ui.el.appendChild(rot);
    ui.noListen();                                               // det finns inget att lyssna om på: uppgiften är att hinna med
    let t0 = 0, igang = false, tidiga = 0, sist = -9, robot = false;
    // Ringen visar musiken: den slår på varje pulsslag, och den byter utseende i samma stund som musiken ändras.
    const visa = (bytt) => { rot.classList.toggle('ut-bytt', bytt); if (plan.hur === 'inst') ikon.innerHTML = INSTBILD[plan.par[bytt ? 1 : 0]] || ''; };
    // Spelar planens steg från fran till till (sekunder i planen), med början om vant sekunder. Svarar med den tid på
    // plattans klocka där planens nolla ligger. Ljuden läggs ut en kvarts sekund i förväg, så att de kommer i gång också om
    // ljudet vaknar mitt i slingan. Utan ljud går allt ändå: ringen och bedömningen följer plattans klocka.
    const spela = (fran, till, vant) => {
      const start = nyRunda(vant) - fran; visa(fran >= plan.byt);
      for (const s of plan.steg) {
        if (s.t < fran - 1e-6 || s.t >= till) continue;
        const nar = start + s.t;
        if (s.ev.length) Lt(() => { for (const e of s.ev) { if (e.d) trumVid(e.d, { when: nar, vel: e.vel }); else tonVid(e.inst, e.m, { when: nar, dur: e.dur, vel: 0.85, gain: e.gain }); } }, efter(nar - 0.25));
        if (s.puls) synk(ui.quiz, () => blixt(ring, 'ut-slar'), efter(nar));
      }
      if (fran === 0) pulsVid(ui, plan.bpm, start);
      if (plan.byt >= fran && plan.byt < till) Lt(() => {
        visa(true); if (plan.hur === 'tyst') { A.stopAll(); if (ui.pulse) ui.pulse(0); } else if (plan.hur === 'fart' && !task.done) pulsVid(ui, plan.bpm2, start + plan.byt);      // i facit är uppgiften klar: då tänds ingen puls som ingen släcker
      }, efter(start + plan.byt));
      return start;
    };
    const robotslag = () => Lt(() => { if (!task.done) knapp.click(); }, efter(t0 + plan.byt + 0.12));
    const klar = () => { if (task.done) return; igang = false; knapp.classList.remove('tapme'); rot.classList.add('ut-ratt'); ui.finish({ meet: true }); };
    const ratt = () => { igang = false; ui.quiz.stop(); A.fx('tap'); rot.classList.add('ut-ratt'); ui.finish({ right: true }, 0.2); };      // musiken stannar när knappen träffar rätt
    // Fel: facit. De två sista sekunderna före ändringen och två efter, och knappen lyser när musiken ändras.
    const fel = () => {
      if (task.done) return; igang = false; ui.quiz.stop(); blixt(knapp, 'ut-skaka');
      const fran = Math.max(0, plan.byt - 2), till = plan.byt + 2, start = spela(fran, till, 0.7);
      Lt(() => knapp.classList.add('ut-har'), efter(start + plan.byt));
      ui.finish({ right: false }, 0.7 + (till - fran) + 0.2);
    };
    const runda = () => {
      if (task.done) return; igang = true; rot.classList.remove('ut-vanta');
      t0 = spela(0, plan.byt + task.marg + 0.05, 0.45);
      // Möt-kortet: knappen pekas ut i samma stund som musiken tystnar. Efter fyra sekunder går kortet vidare ändå.
      if (mot) { Lt(() => knapp.classList.add('tapme'), efter(t0 + plan.byt)); Lt(klar, efter(t0 + plan.byt + 4)); }
      else Lt(() => { if (igang) fel(); }, efter(t0 + plan.byt + task.marg + 0.02));
      if (robot) robotslag();
    };
    tap(knapp, (e) => {
      if (task.done) return;
      const t = tryckTid(e); blixt(knapp, 'ut-ner');             // knappen svarar alltid på ett tryck
      if (!igang || t < t0 || t - sist < 0.15) return A.fx('tap');      // före slingan räknas inget, och ett studsande finger räknas inte två gånger
      sist = t; const d = bedomFrys(t - t0, plan.byt, task.marg);
      if (mot) { A.fx('tap'); if (d !== 'fore') klar(); return; }      // på möt-kortet kostar ett tidigt tryck ingenting
      if (d === 'ratt') return ratt();
      A.fx('tap');
      if (d === 'fore' && ++tidiga === 1) { blixt(knapp, 'ut-skaka'); ui.slip(); return; }      // första trycket före ändringen är gratis
      fel();
    });
    rot.classList.add('ut-vanta'); visa(false);
    // Ljuden räknas fram i små bitar medan rösten läser, och det som inte hann bli klart räknas fram strax före slingan.
    A.prepare(ljuden(plan).filter((e) => e.d || !HALLEN[e.inst]).map((e) => (e.d ? ['d', e.d] : [e.inst, e.m])));
    const borja = Math.max(ui.lead, 0.3); Lt(() => varm(plan), borja - 0.25); Lt(runda, borja);
    task.auto = () => { robot = true; if (igang) robotslag(); };
  },
});

// ---------- Tråden ----------
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'uttryck', namn: 'Uttryck: hur musiken spelas', om: 'Höra hur musiken spelas: hackigt eller mjukt, fortare eller långsammare, med en styrka som smyger eller hoppar. Och trycka snabbt när musiken ändras.', steg: [
  R('ut_frys', 0, 'Musiken spelar och en ring slår i takt. När musiken tystnar blinkar knappen. Tryck på den.', 'knappen och musik som tystnar', 5, 'ut_frys'),
  R('ut_frys', 0, 'Musiken spelar. Tryck på knappen så fort den tystnar. Ett tryck för tidigt är gratis, två är fel.', 'trycka snabbt när musiken ändras'),
  R('ut_hack', 0, 'En flöjt spelar korta toner med luft emellan. Tryck på bilden med prickar.', 'toner kan spelas hackigt', 5, 'ut_hackigt'),
  R('ut_hack', 0, 'En flöjt spelar toner som går i varandra. Tryck på bilden med våglinjen.', 'toner kan spelas mjukt', 5, 'ut_mjukt'),
  R('ut_hack', 0, 'En flöjt spelar en kort melodi. Hackigt eller mjukt? Mycket stor skillnad.'),
  R('ut_frys', 1, 'Musiken spelar svagt. Tryck på knappen så fort den blir stark.', 'musiken blir plötsligt stark'),
  R('ut_fart', 0, 'En trumma slår fortare och fortare. Tryck på bilden där kulorna kommer tätare.', 'farten kan öka lite i taget', 5, 'ut_fortare'),
  R('ut_fart', 0, 'En trumma slår långsammare och långsammare. Tryck på bilden där kulorna glesnar.', 'farten kan minska lite i taget', 5, 'ut_langsammare'),
  R('ut_fart', 0, 'En trumma slår nio slag. Går det fortare eller långsammare? Farten dubblas eller halveras.'),
  R('ut_hack', 1, 'Två högtalare spelar samma melodi, den ena hackigt och den andra mjukt. Vilken var hackigast?', 'jämföra två sätt att spela'),
  R('ut_frys', 2, 'Ett instrument spelar melodin. Tryck på knappen så fort ett annat instrument tar över.', 'ett nytt instrument tar över'),
  R('ut_fart', 1, 'Fortare eller långsammare? Farten ändras en och en halv gång.', '', 6),
  R('ut_smyg', 0, 'Samma ton sex gånger. Styrkan växer lite i taget. Tryck på bilden där kulorna växer jämnt.', 'styrkan kan smyga sig på', 6, 'ut_smyger'),
  R('ut_smyg', 0, 'Samma ton sex gånger, först svagt och sedan starkt på en gång. Tryck på bilden där kulorna hoppar i storlek.', 'styrkan kan hoppa till', 6, 'ut_hoppar'),
  R('ut_smyg', 0, 'Samma ton sex gånger, från svagt till starkt. Smyger styrkan sig på eller hoppar den till?', '', 6),
  R('ut_frys', 3, 'Musiken spelar i jämn fart. Tryck på knappen så fort farten byts, till fortare eller långsammare.', 'farten byts plötsligt', 6),
  R('ut_hack', 2, 'Nu spelar klaviaturen, där tonen dör ut själv. Hackigt eller mjukt? Mindre skillnad.', 'samma sak på ett annat instrument', 6),
  R('ut_fart', 2, 'En trumma slår lika fort hela tiden. Tryck på bilden med jämna mellanrum.', 'farten kan vara lika hela tiden', 6, 'ut_lika'),
  R('ut_fart', 2, 'Tre kort: fortare, långsammare eller lika fort hela tiden.', '', 6),
  R('ut_smyg', 1, 'Fyra kort: styrkan växer jämnt, hoppar upp, krymper jämnt eller hoppar ner.', 'också från starkt till svagt', 7),
  R('ut_frys', 4, 'Tryck på knappen så fort melodin hoppar upp till ett ljusare tonläge.', 'melodin blir ljusare', 7),
  R('ut_hack', 3, 'Melodin börjar hackigt och blir mjuk mitt i. Tryck på bilden där prickarna blir en linje.', 'sättet kan bytas mitt i melodin', 7, 'ut_byter'),
  R('ut_hack', 3, 'Melodin byter sätt mitt i. Hackigt och sedan mjukt, eller mjukt och sedan hackigt?', '', 7),
  R('ut_vad', 0, 'Melodin spelas två gånger, andra gången starkare. Tryck på högtalaren.', 'jämföra två uppspelningar: styrkan', 7, 'ut_vadstyrka'),
  R('ut_vad', 0, 'Melodin spelas två gånger, andra gången fortare. Tryck på bilden med kulor tätt och glest.', 'jämföra två uppspelningar: farten', 7, 'ut_vadfart'),
  R('ut_vad', 0, 'Melodin spelas två gånger. Vad ändrades andra gången, styrkan eller farten? Stora ändringar.', '', 7),
  R('ut_frys', 5, 'Melodin spelas hackigt. Tryck på knappen så fort den blir mjuk. En liten ändring.', 'en liten ändring: hackigt blir mjukt', 7),
  R('ut_vad', 1, 'Melodin spelas två gånger, andra gången hackigt i stället för mjukt. Tryck på bilden med prickar och våglinje.', 'sättet att spela kan också ändras', 7, 'ut_vadsatt'),
  R('ut_vad', 1, 'Vad ändrades andra gången: styrkan, farten eller sättet?', '', 7),
  R('ut_fart', 3, 'En melodi i stället för trumman, och farten ändras bara lite. Fortare, långsammare eller lika?', 'liten ändring i en melodi', 8),
  R('ut_vad', 2, 'Vad ändrades andra gången? Mindre ändringar.', '', 8),
] });
