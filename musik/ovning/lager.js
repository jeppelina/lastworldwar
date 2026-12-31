// Tråden Lager: lyssna i bandet. Musik är oftast flera som spelar samtidigt, i lager, och örat kan följa ett lager i taget.
// Sex sorter som ligger om lott i trappan:
//   la_antal    hur många spelar? en, två, tre eller fyra stämmor i två takter (kort med figurer)
//   la_vem      vem kom in? en eller två spelar en takt, sedan kommer en till in (kort med instrument)
//   la_slutade  vem slutade? alla spelar en takt, sedan slutar en (kort med instrument)
//   la_melodi   vem spelar melodin? en rör sig, de andra håller långa toner eller ackord (kort med instrument)
//   la_bas      vart går basen? fyra toner uppåt eller neråt medan resten ligger kvar (kort med pilar)
//   la_mix      mixerbordet: bandet går runt, en knapp per stämma utan bild. Stäng av det instrument som bilden visar
// Bandet är en liten motor: en låt är två takter i fyra fjärdedelar (16 rutor, åttondelar) med trummor, bas, komp och
// melodi som passar ihop. slagI säger vad en spelare gör i en ruta, och det går att räkna på utan ljud. Korten lägger ett
// utdrag i ett svep på ljudklockan (inget mäts där). Mixerbordet går runt på plattans klocka (klocka.js), en ruta i taget.
// Utseendet står i lager.css, rösten i lager.rost.json, proven i lager.test.mjs. Kontraktet står i MODULER.md.
import * as A from '../audio.js';
import { addSort, addText, addTrad } from './bas.js';
import { BILD } from './ear.js';
import { rnd, pick, shuffle, tap, el, addStyle, INK } from './ton.js';
import { INSTRUMENT } from './bilder-instrument.js';
import { klocka, ljudGar, tonVid, trumVid, pulsVid, synk, vid } from './klocka.js';
import { Slinga } from './beat.js';
addStyle(new URL('./lager.css', import.meta.url));

// ---------- Låtarna ----------
// Egna slingor, en tonart var. ack: fyra ackord, ett per halv takt (kompets toner). bas och mel: en ton per ruta (midi),
// 0 = tonen före klingar vidare. lang: en lång ton per halv takt för flöjt och trumpet när de inte har melodin.
// komp: var kompet slår i en halv takt. stora och sma: fyra bastoner uppåt, i stora och i små steg (till la_bas).
export const LATAR = [
  { id: 'c', bpm: 104, ack: [[55, 60, 64], [57, 60, 64], [57, 60, 65], [55, 59, 62]],                     // C, Am, F, G
    bas: [48, 0, 48, 0, 45, 0, 45, 0, 41, 0, 41, 0, 43, 0, 43, 47], mel: [76, 0, 77, 79, 76, 0, 72, 0, 74, 0, 77, 81, 79, 0, 0, 0], lang: [64, 0, 65, 67],
    komp: 'x.x.', kick: 'x...x...x..xx...', snare: '..x...x...x...x.', hat: 'xxxxxxxxxxxxxxxx', stora: [40, 43, 48, 52], sma: [43, 45, 47, 48] },
  { id: 'am', bpm: 108, ack: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [55, 59, 62]],                    // Am, G, F, G
    bas: [45, 0, 45, 45, 43, 0, 43, 43, 41, 0, 41, 41, 43, 0, 43, 43], mel: [81, 0, 79, 76, 74, 0, 76, 0, 72, 0, 74, 76, 74, 0, 0, 0], lang: [64, 62, 60, 62],
    komp: 'x.xx', kick: 'x..xx...x..xx...', snare: '..x...x...x...x.', hat: 'x.x.x.x.x.x.x.x.', stora: [40, 45, 48, 52], sma: [40, 41, 43, 45] },
  { id: 'g', bpm: 100, ack: [[55, 59, 62], [55, 59, 64], [55, 60, 64], [57, 62, 66]],                     // G, Em, C, D
    bas: [43, 0, 43, 0, 40, 0, 40, 0, 48, 0, 48, 0, 50, 0, 50, 0], mel: [74, 0, 76, 79, 83, 0, 81, 79, 76, 0, 79, 76, 74, 0, 0, 0], lang: [67, 0, 67, 66],
    komp: 'x.x.', kick: 'x.x.x.x.x.x.x.x.', snare: '..x...x...x...x.', hat: '.x.x.x.x.x.x.x.x', stora: [43, 47, 50, 55], sma: [50, 52, 54, 55] },
  { id: 'f', bpm: 100, ack: [[57, 60, 65], [57, 62, 65], [58, 62, 65], [55, 60, 64]],                     // F, Dm, Bb, C
    bas: [41, 0, 0, 41, 50, 0, 0, 50, 46, 0, 0, 46, 48, 0, 48, 52], mel: [81, 0, 0, 79, 77, 0, 74, 0, 74, 0, 77, 79, 76, 0, 0, 0], lang: [65, 0, 65, 64],
    komp: 'x..x', kick: 'x..x....x..x..x.', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', stora: [41, 45, 48, 53], sma: [48, 50, 52, 53] },
  { id: 'd', bpm: 106, ack: [[57, 62, 66], [55, 59, 62], [57, 61, 64], [57, 62, 66]],                     // D, G, A, D
    bas: [50, 0, 50, 0, 43, 0, 43, 0, 45, 0, 45, 49, 50, 0, 0, 0], mel: [78, 0, 81, 0, 83, 0, 81, 79, 81, 0, 79, 76, 78, 0, 0, 0], lang: [62, 0, 64, 66],
    komp: 'x.xx', kick: 'xx..x...xx..x...', snare: '..x...x...x...x.', hat: 'x.x.x.x.x.x.x.x.', stora: [42, 45, 50, 54], sma: [45, 47, 49, 50] },
];

// ---------- Spelarna ----------
// En spelare är ett instrument (samma namn som bilderna i bilder-instrument.js) och en roll i bandet.
// Roller: trummor, bas, basgang (fyra egna toner, la_bas), komp (ackord i kompets rytm), lang (långa toner eller ackord), melodi.
export const ALLA = ['piano', 'trumma', 'gitarr', 'flojt', 'trumpet', 'bas'];
const LJUD = { piano: 'piano', gitarr: 'guitar', flojt: 'flute', trumpet: 'brass', bas: 'bass' }, BLAS = { flojt: 1, trumpet: 1 }, HALLS = { flute: 1, brass: 1 };
export const SP = (id, roll, mer) => ({ id, roll, ...mer });
const TRUM = () => SP('trumma', 'trummor'), BAS = () => SP('bas', 'bas');
// Styrkorna, mätta med örats vägning i en uträkning utan högtalare (ingen har lyssnat): melodin starkast, basen strax under,
// kompet och de långa tonerna fem till sex decibel under melodin. Basens ljud har gott om övertoner och hörs också i en liten högtalare.
const NIVA = { bas: { vel: 0.95, gain: 0.9 }, komp: { piano: 0.75, gitarr: 0.7 }, lang: { piano: 0.8, gitarr: 0.8, flojt: 1.2, trumpet: 1 }, melodi: { flojt: 1.25, trumpet: 1.3, piano: 1, gitarr: 1.4 } };
const hall = (rad, i) => { let n = 1; while (i + n < rad.length && rad[i + n] === 0) n++; return n; };       // så många platser klingar tonen på plats i
// Vad spelaren gör i ruta r (0 till 15) av låten: en lista med slag. Trummor: { d, vel }. Toner: { inst, m, len, vel, gain },
// där m är en ton eller ett ackord (en lista) och len är längden i rutor. kort = tonen dämpas före nästa slag (komp).
export function slagI(lat, sp, r) {
  const h = r >> 2, inst = LJUD[sp.id];
  if (sp.roll === 'trummor') return ['kick', 'snare', 'hat'].filter((d) => lat[d][r] === 'x').map((d) => ({ d, vel: d === 'kick' ? 0.95 : d === 'snare' ? 0.9 : r % 2 ? 0.5 : 0.7 }));
  if (sp.roll === 'bas') return lat.bas[r] > 0 ? [{ inst, m: lat.bas[r], len: hall(lat.bas, r), ...NIVA.bas }] : [];
  if (sp.roll === 'basgang') return r % 2 === 0 ? [{ inst, m: sp.toner[h], len: 2, ...NIVA.bas }] : [];
  if (sp.roll === 'komp') { const c = r % 4; if (lat.komp[c] !== 'x') return []; let n = 1; while (c + n < 4 && lat.komp[c + n] !== 'x') n++; return [{ inst, m: lat.ack[sp.ligger ? 0 : h], len: n, kort: true, vel: c ? 0.62 : 0.78, gain: NIVA.komp[sp.id] }]; }
  if (sp.roll === 'lang') { if (r % 4) return []; if (!BLAS[sp.id]) return [{ inst, m: lat.ack[h], len: 4, vel: 0.7, gain: NIVA.lang[sp.id] }]; return lat.lang[h] > 0 ? [{ inst, m: lat.lang[h], len: 4 * hall(lat.lang, h), vel: 0.7, gain: NIVA.lang[sp.id] }] : []; }
  if (sp.roll === 'melodi') return lat.mel[r] > 0 ? [{ inst, m: lat.mel[r], len: hall(lat.mel, r), vel: 0.85, gain: NIVA.melodi[sp.id] }] : [];
  return [];
}
// Ett helt band: trummor, bas, komp och melodi. Kompet är piano eller gitarr. Melodin är oftast flöjt eller trumpet, ibland
// den av piano och gitarr som inte kompar.
export function bandet() { const k = pick(['piano', 'gitarr']), m = pick(['flojt', 'trumpet', 'flojt', 'trumpet', k === 'piano' ? 'gitarr' : 'piano']); return [TRUM(), BAS(), SP(k, 'komp'), SP(m, 'melodi')]; }

// ---------- Ljud ----------
// Hur länge en ton hålls: blåsarna hela sin längd, kompet dämpas före nästa slag, resten får klinga lite över.
const sek = (ev, a) => ev.len * a * (HALLS[ev.inst] ? 0.92 : ev.kort ? 0.9 : 1.1);
// Lägger ett slag vid tiden t. ut lägger ljudet: direkt på ljudklockan (korten) eller på plattans klocka (mixerbordet).
// Utan t låter slaget genast. Svarar med det som låter, så att en stämma kan tystas mitt i en ton.
function lagg(ev, t, a, ut) {
  if (ev.d) return [ut.trum(ev.d, t == null ? { vel: ev.vel } : { when: t, vel: ev.vel })];
  const o = { dur: sek(ev, a), vel: ev.vel, gain: ev.gain }; if (t != null) o.when = t;
  if (!Array.isArray(ev.m) || ev.inst === 'guitar') return [ut.ton(ev.inst, ev.m, o)];      // gitarrens ackord är ett enda ljud
  const k = 1.25 / Math.sqrt(ev.m.length); return ev.m.map((m, i) => ut.ton(ev.inst, m, { ...o, gain: ev.gain * k, ...(t != null && { when: t + i * 0.008 }) }));
}
const NU = { ton: (i, m, o) => A.note(i, m, o), trum: (d, o) => A.drum(d, o) }, VID = { ton: tonVid, trum: trumVid };
// Räknar fram ett slags ljud om det inte redan finns (en tyst spelning, så att också blåsarnas utdragna toner finns färdiga).
// Svarar true om något räknades fram.
const klara = new Set();
function fram(ev, a) {
  if (!A.context()) return false;
  if (ev.d) { const k = 'd:' + A.prefs.kit + ':' + ev.d; if (klara.has(k)) return false; klara.add(k); A.drum(ev.d, { when: A.now(), vel: 0.001 }); return true; }
  const dur = sek(ev, a); let nytt = false;
  for (const m of Array.isArray(ev.m) && ev.inst !== 'guitar' ? ev.m : [ev.m]) {
    const k = ev.inst + ':' + [].concat(m).join('.') + (HALLS[ev.inst] ? ':' + Math.ceil(dur * 20) : ''); if (klara.has(k)) continue;
    klara.add(k); A.note(ev.inst, m, { when: A.now(), dur: HALLS[ev.inst] ? dur : 0.05, vel: ev.vel, gain: 0.0001 }); nytt = true;
  }
  return nytt;
}
const forbered = (slag, a) => { for (const ev of slag) fram(ev, a); };
// Samma sak i små bitar, medan rösten läser frågan. Det som inte hinner bli klart räknas fram när bandet ska börja.
async function varm(slag, a) { for (const ev of slag) if (fram(ev, a)) await new Promise((r) => setTimeout(r)); }
const allaSlag = (lat, spelare) => { const ut = []; for (let r = 0; r < 16; r++) for (const sp of spelare) ut.push(...slagI(lat, sp, r)); return ut; };

// ---------- Utdrag: det korten spelar ----------
// En plan: { lat, delar: [{ takt, pa }], slut, lys, mot, vilka }. Varje del är en takt ur låten (0 eller 1) och de som spelar i den.
// slut = ett slutslag på ettan efteråt, så att utdraget landar. lys = spelaren vars kort lyser när den spelar (möt-kort och facit).
// Vad som spelas: allt, facit (högst två takter, när fel svar visas) eller eko (sista takten, efter trycket på ett möt-kort).
export const utdrag = (plan, vad = 'allt') => (vad === 'eko' ? plan.delar.slice(-1) : vad === 'facit' && plan.delar.length > 2 ? plan.delar.slice(0, 2) : plan.delar);
export const sekunder = (plan, k = 1, vad = 'allt') => (utdrag(plan, vad).length * 8 + (plan.slut ? 1 : 0)) * (30 / plan.lat.bpm) * k;
const TEMPO = (slow) => (slow ? 1.3 : 1);                    // sköldpaddan: bandet går lite långsammare, inte 1,6 gånger som enstaka toner
// Allt som ska låta i utdraget, med tiden i sekunder från början: [{ vid, ev, sp }].
export function slagen(plan, a, vad = 'allt') {
  const delar = utdrag(plan, vad), ut = [];
  delar.forEach((del, i) => { for (let r = 0; r < 8; r++) for (const sp of del.pa) for (const ev of slagI(plan.lat, sp, del.takt * 8 + r)) ut.push({ vid: (i * 8 + r) * a, ev, sp }); });
  if (plan.slut) for (const sp of delar[delar.length - 1].pa) for (const ev of slagI(plan.lat, sp, 0)) ut.push({ vid: delar.length * 8 * a, ev: { ...ev, len: 4, kort: false }, sp, slut: true });
  return ut;
}
// När kortet för spelaren lys ska lysa: [[från, till], ...] i sekunder. toner = ett blink per ton (melodin, basen), annars så länge spelaren är med.
export function ljusen(plan, a, vad = 'allt') {
  const lys = plan.lys, ut = []; if (!lys) return ut;
  if (lys.toner) return slagen(plan, a, vad).filter((x) => x.sp.id === lys.id).map((x) => [x.vid, x.vid + Math.min(0.22, x.ev.len * a * 0.6)]);
  utdrag(plan, vad).forEach((del, i) => { if (!del.pa.some((sp) => sp.id === lys.id)) return; const sist = ut[ut.length - 1]; if (sist && Math.abs(sist[1] - i * 8 * a) < 1e-6) sist[1] = (i + 1) * 8 * a; else ut.push([i * 8 * a, (i + 1) * 8 * a]); });
  return ut;
}
// Lägger utdraget på ljudklockan och svarar med hur många sekunder det tar. Utan ljud händer inget, men tiden stämmer.
function spela(plan, k, vad) {
  const a = (30 / plan.lat.bpm) * k, slag = slagen(plan, a, vad); forbered(slag.map((x) => x.ev), a);
  const t0 = A.now() + 0.06; for (const x of slag) lagg(x.ev, t0 + x.vid, a, NU);
  return sekunder(plan, k, vad);
}
// Kortens ljud (task.sound). Första gången och vid högtalaren spelas allt. Motorn anropar också utan kort: efter trycket på
// ett möt-kort (då räcker sista takten) och när fel svar har visats (då hörs början igen och det rätta kortet lyser).
function ljudAv(plan, svar) {
  let minne = null;
  return (slow, quiz, cards) => {
    const utan = !cards; if (cards) minne = cards;
    const kort = (minne || []).find((c) => c && c.dataset && c.dataset.id === svar), ratt = !!kort && kort.classList.contains('right');
    const vad = utan && plan.mot ? 'eko' : utan && ratt ? 'facit' : 'allt', k = utan ? 1 : TEMPO(slow), tid = spela(plan, k, vad);
    if (kort && quiz && (plan.mot || ratt)) {
      if (plan.vilka && ratt && !plan.mot) kort.innerHTML = plan.vilka;          // hur många spelar: facit visar vilka det var
      for (const [fran, till] of ljusen(plan, (30 / plan.lat.bpm) * k, vad)) { vid(quiz, () => kort.classList.add('playing'), fran + 0.06); vid(quiz, () => kort.classList.remove('playing'), till + 0.06); }
    }
    return tid;
  };
}
// En uppgift med kort: planen, svaret och korten. Ljuden räknas fram i bakgrunden redan när uppgiften görs.
function kortUppgift(plan, answer, opts) {
  varm(slagen(plan, 30 / plan.lat.bpm).map((x) => x.ev), 30 / plan.lat.bpm).catch(() => {});
  return { notes: [], plan, answer, opts, len: (k) => sekunder(plan, TEMPO(k > 1)), sound: ljudAv(plan, answer) };
}
const PIANO = [[53, 66], [71, 84]];                           // pianots toner i låtarna (räknas fram i bakgrunden när tangenterna är piano)

// ---------- Bilder ----------
const svg = (body) => `<svg class="ic" viewBox="0 0 100 70" aria-hidden="true">${body}</svg>`, L = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
const FARG = ['#e5484d', '#2b8fe0', '#f2c933', '#49b86a'];
// En som spelar: ett huvud och en kropp i egen färg. Två figurer är två som spelar.
const figur = (x, c) => `<path d="M${x - 9.5} 63 V47 a9.5 9.5 0 0 1 19 0 V63 Z" fill="${c}" ${L}/><circle cx="${x}" cy="24" r="9.5" fill="#f7e3c4" ${L}/><circle cx="${x - 3.4}" cy="23" r="1.5" fill="${INK}"/><circle cx="${x + 3.4}" cy="23" r="1.5" fill="${INK}"/>`;
export const figurer = (n) => svg(`<g transform="translate(50 35) scale(${[1.3, 1.3, 1.2, 1][n - 1] || 1}) translate(-50 -38.5)">${Array.from({ length: n }, (_, i) => figur(50 + (i - (n - 1) / 2) * 23, FARG[i])).join('')}</g>`);
const kort = (ids) => ids.map((id) => ({ id, html: INSTRUMENT[id] }));
const vilka = (pa) => `<span class="la-vilka" style="--n:${pa.length}">${pa.map((sp) => INSTRUMENT[sp.id]).join('')}</span>`;
// Märket bredvid bilden på mixerbordet: en högtalare med kryss (stäng av) eller med ljudvågor (bara den här).
const MARKE = {
  av: `<svg class="la-marke" viewBox="0 0 44 40" aria-hidden="true"><path d="M5 15 H12 L22 7 V33 L12 25 H5Z" fill="${INK}"/><path d="M28 13 L40 27 M40 13 L28 27" stroke="#e5484d" stroke-width="5" stroke-linecap="round"/></svg>`,
  bara: `<svg class="la-marke" viewBox="0 0 44 40" aria-hidden="true"><path d="M5 15 H12 L22 7 V33 L12 25 H5Z" fill="${INK}"/><path d="M28 13 Q34 20 28 27 M34 8 Q44 20 34 32" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></svg>`,
};

// ---------- Texter ----------
const NAMN = { sv: { trumma: 'trummorna', piano: 'pianot', gitarr: 'gitarren', flojt: 'flöjten', trumpet: 'trumpeten', bas: 'basen' }, en: { trumma: 'drums', piano: 'piano', gitarr: 'guitar', flojt: 'flute', trumpet: 'trumpet', bas: 'bass' } };
const per = (fn) => Object.fromEntries(ALLA.flatMap((id) => fn(id)));
addText({
  sv: { q_la_antal: 'Hur många spelar?', q_la_vem: 'Vem kom in?', q_la_slutade: 'Vem slutade?', q_la_melodi: 'Vem spelar melodin?', q_la_bas: 'Vart går basen?', q_la_mix: 'Mixerbordet',
    ...per((id) => [['q_la_mix_' + id, 'Stäng av ' + NAMN.sv[id]], ['q_la_bara_' + id, 'Bara ' + NAMN.sv[id] + ' ska spela']]),
    m_la_en: 'En spelar', m_la_tva: 'Två spelar tillsammans', m_la_in: 'Någon kommer in', m_la_ut: 'Någon slutar', m_la_mel: 'Melodin',
    m_la_basupp: 'Basen går uppåt', m_la_basner: 'Basen går neråt', m_la_mixer: 'Mixerbordet', m_la_bara: 'Bara en ska spela' },
  en: { q_la_antal: 'How many are playing?', q_la_vem: 'Who joined in?', q_la_slutade: 'Who stopped?', q_la_melodi: 'Who plays the melody?', q_la_bas: 'Where does the bass go?', q_la_mix: 'The mixing desk',
    ...per((id) => [['q_la_mix_' + id, 'Turn off the ' + NAMN.en[id]], ['q_la_bara_' + id, 'Only the ' + NAMN.en[id] + (id === 'trumma' ? ' play' : ' plays')]]),
    m_la_en: 'One is playing', m_la_tva: 'Two play together', m_la_in: 'Someone joins in', m_la_ut: 'Someone stops', m_la_mel: 'The melody',
    m_la_basupp: 'The bass goes up', m_la_basner: 'The bass goes down', m_la_mixer: 'The mixing desk', m_la_bara: 'Only one should play' },
});

// ---------- la_antal: hur många spelar? ----------
// Steg 0: en eller två, och de två är mycket olika (trummor och flöjt). 1: en, två eller tre (trummor, piano, flöjt).
// 2: stämmor som liknar varandra (piano och gitarr, bas och gitarr). 3: en till fyra, hela bandet.
const LIKA = [['gitarr', 'komp', 'piano', 'melodi'], ['piano', 'komp', 'gitarr', 'melodi'], ['bas', 'bas', 'gitarr', 'komp'], ['bas', 'bas', 'piano', 'komp'], ['piano', 'komp', 'trumpet', 'melodi'], ['gitarr', 'komp', 'flojt', 'melodi']];
export function antalUppgift(s, n, mot) {
  const lat = pick(LATAR), max = s <= 0 ? 2 : s >= 3 ? 4 : 3; n = n || rnd(1, max); let pa;
  if (s <= 0) pa = n === 1 ? [mot ? TRUM() : pick([TRUM(), SP('flojt', 'melodi')])] : [TRUM(), SP('flojt', 'melodi')];
  else if (s === 1) pa = shuffle([TRUM(), SP('piano', 'komp'), SP('flojt', 'melodi')]).slice(0, n);
  else if (s === 2) { const [a, ra, b, rb] = pick(LIKA), par = [SP(a, ra), SP(b, rb)]; pa = n === 1 ? [pick(par)] : n === 2 ? par : [...par, par.some((x) => x.id === 'bas') ? TRUM() : pick([TRUM(), BAS()])]; }
  else pa = shuffle(bandet()).slice(0, n);
  const plan = { lat, delar: [{ takt: 0, pa }, { takt: 1, pa }], slut: true, mot: !!mot, vilka: vilka(pa) };
  return kortUppgift(plan, String(n), (mot ? [n] : Array.from({ length: max }, (_, i) => i + 1)).map((i) => ({ id: String(i), html: figurer(i) })));
}
addSort('la_antal', { label: 'Hur många spelar', max: 3, weight: 1, range: PIANO, meets: ['la_en', 'la_tva'],
  make: (s) => antalUppgift(s),
  meet(t, m) { Object.assign(t, antalUppgift(0, m === 'la_en' ? 1 : 2, true)); t.prompt = 'm_' + m; } });

// ---------- la_vem: vem kom in? ----------
// Först en takt med dem som redan spelar, sedan två takter där en till är med. Korten visar bara instrument som inte spelade
// från början. Steg 0: trummorna spelar, piano eller flöjt kommer in. 1: tre kort (piano, gitarr, flöjt, trumpet).
// 2: två spelar från början, fyra kort. 3: som 2, men varannan gång är det basen som kommer in.
export function vemUppgift(s, mot) {
  const lat = pick(LATAR); let fore, ny, val;
  if (s <= 0) { fore = [TRUM()]; ny = pick([SP('piano', 'komp'), SP('flojt', 'melodi')]); val = ['piano', 'flojt']; }
  else if (s === 1) { fore = [TRUM()]; const kand = shuffle([SP('piano', 'komp'), SP('gitarr', 'komp'), SP('flojt', 'melodi'), SP('trumpet', 'melodi')]).slice(0, 3); ny = kand[0]; val = kand.map((x) => x.id); }
  else {
    const [t, b, k, m] = bandet();
    if (s === 2) { ny = pick([k, m]); fore = [t, ny === k ? m : k]; } else { ny = Math.random() < 0.5 ? b : pick([k, m]); fore = shuffle([t, b, k, m].filter((x) => x !== ny)).slice(0, 2); }
    val = ALLA.filter((id) => !fore.some((x) => x.id === id));
  }
  const alla = [...fore, ny], plan = { lat, delar: [{ takt: 1, pa: fore }, { takt: 0, pa: alla }, { takt: 1, pa: alla }], slut: true, mot: !!mot, lys: { id: ny.id } };
  return kortUppgift(plan, ny.id, kort(shuffle(val)));
}
addSort('la_vem', { label: 'Vem kom in', max: 3, weight: 2, range: PIANO, meets: ['la_in'],
  make: (s) => vemUppgift(s),
  meet(t, m) { Object.assign(t, vemUppgift(0, true)); t.prompt = 'm_' + m; } });

// ---------- la_slutade: vem slutade? ----------
// Först en takt där alla spelar, sedan två takter utan en av dem. Korten visar dem som spelade från början.
// Steg 0: två spelar. 1: tre spelar (trummor, komp, melodi). 2: hela bandet, och oftast är det basen eller kompet som slutar.
export function slutadeUppgift(s, mot) {
  const lat = pick(LATAR); let pa, ut;
  if (s <= 0) { pa = pick([[TRUM(), SP('flojt', 'melodi')], [TRUM(), SP('piano', 'komp')], [SP('piano', 'komp'), SP('flojt', 'melodi')]]); ut = pick(pa); }
  else if (s === 1) { pa = [TRUM(), SP(pick(['piano', 'gitarr']), 'komp'), SP(pick(['flojt', 'trumpet']), 'melodi')]; ut = pick(pa); }
  else { pa = bandet(); const x = Math.random(); ut = x < 0.4 ? pa[1] : x < 0.8 ? pa[2] : pick([pa[0], pa[3]]); }
  const kvar = pa.filter((x) => x !== ut), plan = { lat, delar: [{ takt: 1, pa }, { takt: 0, pa: kvar }, { takt: 1, pa: kvar }], slut: true, mot: !!mot, lys: { id: ut.id } };
  return kortUppgift(plan, ut.id, kort(shuffle(pa.map((x) => x.id))));
}
addSort('la_slutade', { label: 'Vem slutade', max: 2, weight: 2, range: PIANO, meets: ['la_ut'],
  make: (s) => slutadeUppgift(s),
  meet(t, m) { Object.assign(t, slutadeUppgift(0, true)); t.prompt = 'm_' + m; } });

// ---------- la_melodi: vem spelar melodin? ----------
// En har melodin (rörliga toner i ljust läge). De andra håller långa toner (flöjt, trumpet) eller långa ackord (piano, gitarr).
// Steg 0: flöjt och piano. 1: tre instrument spelar. 2: melodi och långa toner med bas och trummor under, fyra kort.
export function melodiUppgift(s, mot) {
  const lat = pick(LATAR), ANDRA = { piano: 'gitarr', gitarr: 'piano', flojt: 'trumpet', trumpet: 'flojt' }; let m, pa;
  if (s <= 0) { m = pick(['flojt', 'piano']); pa = [SP(m, 'melodi'), SP(m === 'flojt' ? 'piano' : 'flojt', 'lang')]; }
  else {
    m = pick(['piano', 'gitarr', 'flojt', 'trumpet']); const blas = pick(['flojt', 'trumpet']), ackord = pick(['piano', 'gitarr']);
    if (s === 1) pa = [SP(m, 'melodi'), SP(ANDRA[m], 'lang'), SP(BLAS[m] ? ackord : blas, 'lang')]; else pa = [SP(m, 'melodi'), SP(BLAS[m] ? ackord : blas, 'lang'), BAS(), TRUM()];
  }
  const plan = { lat, delar: [{ takt: 0, pa }, { takt: 1, pa }], slut: true, mot: !!mot, lys: { id: m, toner: true } };
  return kortUppgift(plan, m, kort(shuffle(pa.map((x) => x.id))));
}
addSort('la_melodi', { label: 'Vem spelar melodin', max: 2, weight: 1, range: PIANO, meets: ['la_mel'],
  make: (s) => melodiUppgift(s),
  meet(t, m) { Object.assign(t, melodiUppgift(0, true)); t.prompt = 'm_' + m; } });

// ---------- la_bas: vart går basen? ----------
// Basen spelar fyra toner, två slag på varje, uppåt eller neråt. Resten av bandet ligger kvar på samma ackord.
// Steg 0: basen ensam, stora steg. 1: med trummor. 2: med trummor och ackord. 3: små steg.
const pilar = () => ['up', 'down'].map((id) => ({ id, html: BILD.riktning(id === 'up') + `<span class="la-horn">${INSTRUMENT.bas}</span>` }));
export function basUppgift(s, upp = Math.random() < 0.5, mot) {
  const lat = pick(LATAR), steg = s >= 3 ? lat.sma : lat.stora, toner = upp ? steg : [...steg].reverse(), svar = upp ? 'up' : 'down';
  const pa = [SP('bas', 'basgang', { toner }), ...(s >= 1 ? [TRUM()] : []), ...(s >= 2 ? [SP(pick(['piano', 'gitarr']), 'komp', { ligger: true })] : [])];
  const plan = { lat, delar: [{ takt: 0, pa }, { takt: 1, pa }], slut: false, mot: !!mot, lys: { id: 'bas', toner: true } };
  return kortUppgift(plan, svar, pilar().filter((o) => !mot || o.id === svar));
}
addSort('la_bas', { label: 'Vart går basen', max: 3, weight: 1, range: PIANO, meets: ['la_basupp', 'la_basner'],
  make: (s) => basUppgift(s),
  meet(t, m) { Object.assign(t, basUppgift(0, m === 'la_basupp', true)); t.prompt = 'm_' + m; } });

// ---------- la_mix: mixerbordet ----------
// Bandet går runt med alla stämmor på. En knapp per stämma, utan bild: bara en lampa som lyser när stämman är på. Bilden
// överst visar vilket instrument uppgiften gäller. Barnet provar sig fram: trycker, lyssnar vad som försvann, trycker tillbaka.
// Steg 0: två knappar (trummor och piano). 1: tre knappar. 2: fyra knappar. 3: tvärtom, bara instrumentet i ringen ska spela.
export function mixUppgift(s, mot) {
  const lat = pick(LATAR), [t, b, k, m] = bandet(), bara = mot ? mot === 'la_bara' : s >= 3;
  const spelare = shuffle(mot === 'la_bara' ? [t, k, m] : mot || s <= 0 ? [TRUM(), SP('piano', 'komp')] : s === 1 ? [t, k, m] : [t, b, k, m]), mal = mot === 'la_mixer' ? 'trumma' : pick(spelare).id;
  return { notes: [], lat, spelare, mal, bara, prompt: (bara ? 'q_la_bara_' : 'q_la_mix_') + mal };
}
// Hur knapparna ska stå, om de står rätt, och hur stor del som blev rätt vid ett fel svar (till striden).
export const mixVill = (spelare, mal, bara) => spelare.map((sp) => (bara ? sp.id === mal : sp.id !== mal));
export const mixRatt = (pa, spelare, mal, bara) => mixVill(spelare, mal, bara).every((v, i) => v === !!pa[i]);
// Går det att svara? Något ska vara avstängt, och i "bara den här" ska något fortfarande spela.
export const mixKan = (pa, bara) => !pa.every(Boolean) && (!bara || pa.some(Boolean));
export function mixDel(pa, spelare, mal, bara) {
  const vill = mixVill(spelare, mal, bara), i = spelare.findIndex((sp) => sp.id === mal); if (!!pa[i] !== vill[i]) return 0;
  const andra = spelare.map((_, k) => k).filter((k) => k !== i); return 0.8 * andra.filter((k) => !!pa[k] === vill[k]).length / Math.max(1, andra.length);
}
const VARV = 4;                                               // så många varv går bandet innan det stannar av sig självt (ungefär 19 sekunder)
function renderMix(task, ui) {
  const { lat, spelare, mal, bara } = task, n = spelare.length, a0 = 30 / lat.bpm, senare = (f, s) => ui.quiz.later(f, s), vill = mixVill(spelare, mal, bara);
  const root = el('div', 'la-mix' + (bara ? ' la-bara' : '')), skylt = el('div', 'la-mal', INSTRUMENT[mal] + MARKE[bara ? 'bara' : 'av']), rad = el('div', 'la-rad'), bock = el('button', 'la-bock', '✓');
  const pa = spelare.map(() => true), ljuder = spelare.map(() => []), logg = [], alla = allaSlag(lat, spelare);
  let klar = false, borjat = false, slips = 0, kvar = 0;
  const knappar = spelare.map((sp, i) => { const b = el('button', 'la-knapp la-f' + i, `<i class="la-lampa"></i><span class="la-vem">${INSTRUMENT[sp.id]}</span>`); b.type = 'button'; tap(b, () => tryck(i)); rad.appendChild(b); return b; });
  bock.type = 'button'; tap(bock, svara); root.appendChild(skylt); root.appendChild(rad); root.appendChild(bock); ui.el.appendChild(root);
  // Med ljudet av går det inte att höra vilken knapp som är vad. Då visar varje knapp sitt instrument, så att uppgiften går att lösa ändå.
  const synlig = () => root.classList.add('la-synlig');
  const vakt = () => { if (klar) return; if (!ljudGar() || !(A.prefs.vol > 0.01)) synlig(); senare(vakt, 0.5); };
  const peka = () => { for (const b of [...knappar, bock]) b.classList.remove('tapme'); if (!task.guide || klar) return; const i = pa.findIndex((p, k) => p !== vill[k]); (i >= 0 ? knappar[i] : bock).classList.add('tapme'); };
  const rita = () => { knappar.forEach((b, i) => b.classList.toggle('la-av', !pa[i])); bock.classList.toggle('la-redo', mixKan(pa, bara) || klar); peka(); };
  const nej = (b) => { b.classList.add('la-nej'); setTimeout(() => b.classList.remove('la-nej'), 300); };
  // Tystar en stämma mitt i en ton (eller alla): det som låter och det som redan är utlagt tas bort.
  const tysta = (i) => { for (const k of i == null ? ljuder.keys() : [i]) { for (const x of ljuder[k]) for (const h of x.hs) if (h) h.stop(); ljuder[k] = []; } };
  const vila = () => { root.classList.remove('la-gar'); ui.speak.classList.remove('sounding'); pulsVid(ui, 0); };
  const S = new Slinga({ n: 16, dur: a0, now: klocka, later: senare, bild: (f, s) => synk(ui.quiz, f, s), alive: () => root.isConnected,
    onStep(r, tid, nr) {
      if (kvar-- <= 0) { S.stop(); senare(vila, Math.max(0, tid - klocka())); return null; }
      if (nr === 0) pulsVid(ui, 30 / S.dur, tid);
      logg.push({ r, tid }); if (logg.length > 8) logg.shift();
      spelare.forEach((sp, i) => { ljuder[i] = ljuder[i].filter((x) => x.till > klocka()); if (pa[i]) for (const ev of slagI(lat, sp, r)) ljuder[i].push({ till: tid + (ev.len || 1) * S.dur + 0.3, hs: lagg(ev, tid, S.dur, VID) }); });
      return null;
    } });
  // Bandet börjar om från början och går varv varv. Knapparna står kvar som de är.
  const starta = (varv, slow) => { S.stop(); tysta(); S.dur = a0 * TEMPO(slow); forbered(alla, S.dur); logg.length = 0; kvar = varv * 16; S.start(0.15); root.classList.add('la-gar'); if (!klar) ui.speak.classList.add('sounding'); };
  // En stämma slås på mitt i varvet: det som redan är utlagt för de andra läggs för den också, och en lång ton som borde klinga hörs resten av sin tid.
  const ikapp = (i) => {
    const nu = klocka();
    for (const { r, tid } of logg) for (const ev of slagI(lat, spelare[i], r)) {
      if (tid >= nu) ljuder[i].push({ till: tid + (ev.len || 1) * S.dur + 0.3, hs: lagg(ev, tid, S.dur, VID) });
      else if (!ev.d) { const rest = ev.len - (nu - tid) / S.dur; if (rest > 0.6) ljuder[i].push({ till: nu + rest * S.dur + 0.3, hs: lagg({ ...ev, len: rest }, null, S.dur, VID) }); }
    }
  };
  function tryck(i) {
    if (klar || task.done) return nej(knappar[i]);              // knappen svarar alltid, också när svaret är givet
    pa[i] = !pa[i]; if (S.on) { if (pa[i]) ikapp(i); else tysta(i); }
    rita(); if (ui.progress) ui.progress(mixKan(pa, bara) ? 0.5 : 0);
    if (borjat && !S.on) starta(2);                             // bandet hade stannat: ett tryck väcker det igen
  }
  // Rätt: knapparna visar vilka de var, och bandet spelar takten ut som det står.
  const ratt = () => {
    klar = true; synlig(); root.classList.add('la-ratt'); knappar.forEach((b, i) => b.classList.toggle('la-svar', spelare[i].id === mal)); rita(); ui.speak.classList.remove('sounding'); if (ui.progress) ui.progress(1);
    let sek2; if (S.on) { let rest = (8 - (S.c % 8)) % 8; if (rest < 4) rest += 8; kvar = rest; sek2 = Math.max(0, S.next - klocka()) + rest * S.dur; } else { forbered(alla, a0); S.dur = a0; logg.length = 0; kvar = 8; S.start(0.15); root.classList.add('la-gar'); sek2 = 0.15 + 8 * a0; }
    ui.finish(task.meet ? { meet: true } : { right: true }, sek2 + 0.3);
  };
  // Fel svar: knapparna visar sina instrument och ställs rätt, och bandet spelar ett varv så.
  const facit = () => {
    const part = mixDel(pa, spelare, mal, bara); klar = true; synlig(); root.classList.add('la-facit'); knappar.forEach((b, i) => b.classList.toggle('la-svar', spelare[i].id === mal));
    vill.forEach((v, i) => { pa[i] = v; }); rita(); starta(1); ui.finish({ right: false, part }, 0.15 + 16 * a0 + 0.4);
  };
  let sparr = 0;                                               // efter det fria felet: ett andra tryck på bocken strax efter räknas inte
  function svara() {
    if (klar || task.done) return;
    if (!borjat || klocka() < sparr) return nej(bock);          // inget svar innan bandet har börjat spela
    if (!mixKan(pa, bara)) return nej(bock);                    // inget är avstängt än (eller allt): inget svar
    if (mixRatt(pa, spelare, mal, bara)) return ratt();
    if (task.guide) return nej(bock);                           // på möt-kortet kostar ett fel ingenting
    // Första felet är gratis när det finns fler än två knappar (en knapp som glömdes kvar). Med två knappar räcker det annars att gissa.
    if (++slips === 1 && n > 2) { ui.slip(); nej(bock); sparr = klocka() + 0.7; if (borjat && !S.on) starta(2); return; }
    facit();
  }
  rita(); vakt(); varm(alla, a0).catch(() => {});
  ui.listen((slow) => { if (!klar) { borjat = true; starta(VARV, slow); } });
  senare(() => { if (!klar && !borjat) { borjat = true; starta(VARV); } }, Math.max(ui.lead, 0.3));
  // Testroboten ställer knapparna rätt, en i taget, och trycker sedan på bocken.
  task.auto = () => { const g = () => { if (klar || task.done) return; const i = pa.findIndex((p, k) => p !== vill[k]); (i >= 0 ? knappar[i] : bock).click(); senare(g, 0.3); }; g(); };
}
addSort('la_mix', { label: 'Mixerbordet', max: 3, weight: (s) => (s <= 0 ? 2 : 3), range: PIANO, meets: ['la_mixer'], meetAt: (s) => (s === 3 ? 'la_bara' : null),
  make: (s) => mixUppgift(s),
  meet(t, m) { Object.assign(t, mixUppgift(0, m)); t.prompt = 'm_' + m; },
  render: renderMix });

// ---------- Tråden ----------
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'lager', namn: 'Lager: lyssna i bandet', om: 'Höra hur många som spelar, vem som kommer in och vem som slutar, vem som har melodin och vart basen går, och själv stänga av och sätta på lagren vid ett mixerbord.', steg: [
  R('la_antal', 0, 'Trummorna spelar ensamma i två takter. Tryck på bilden med en figur.', 'en spelar ensam', 5, 'la_en'),
  R('la_antal', 0, 'Trummor och flöjt spelar tillsammans. Tryck på bilden med två figurer.', 'två spelar samtidigt', 5, 'la_tva'),
  R('la_antal', 0, 'Bandet spelar två takter. Är det en eller två som spelar? Trummor och flöjt, som låter mycket olika.'),
  R('la_vem', 0, 'Trummorna spelar en takt. Sedan kommer piano eller flöjt in, och bilden lyser när den spelar. Tryck på den.', 'någon kommer in', 5, 'la_in'),
  R('la_vem', 0, 'Trummorna spelar. Sedan kommer piano eller flöjt in. Vem kom in?'),
  R('la_mix', 0, 'Mixerbordet: två knappar, en för trummorna och en för pianot. Tryck på knappen som blinkar, så tystnar trummorna. Tryck sedan på bocken.', 'stänga av en som spelar', 6, 'la_mixer'),
  R('la_mix', 0, 'Två knappar utan bild. Prova vilken som är trummorna eller pianot, stäng av den och tryck på bocken.', '', 6),
  R('la_antal', 1, 'En, två eller tre som spelar: trummor, piano och flöjt.', 'tre spelar samtidigt'),
  R('la_vem', 1, 'Trummorna spelar. Sedan kommer piano, gitarr, flöjt eller trumpet in. Tre bilder att välja bland.', 'fler instrument kan komma in', 6),
  R('la_slutade', 0, 'Två spelar en takt. Sedan slutar den ena, och bilden slocknar när den slutar. Tryck på den.', 'någon slutar', 6, 'la_ut'),
  R('la_slutade', 0, 'Två spelar. Sedan slutar den ena. Vem slutade?', '', 6),
  R('la_mix', 1, 'Tre knappar: trummor, komp och melodi. Stäng av det instrument som bilden visar, och bara det.', 'tre lager att skilja på', 6),
  R('la_bas', 0, 'Basen spelar ensam, mörk och tydlig, fyra toner uppåt. Tryck på pilen.', 'basen går uppåt', 6, 'la_basupp'),
  R('la_bas', 0, 'Basen spelar ensam, fyra toner neråt. Tryck på pilen.', 'basen går neråt', 6, 'la_basner'),
  R('la_bas', 0, 'Basen spelar ensam, fyra toner med stora steg. Går den uppåt eller neråt?', '', 6),
  R('la_slutade', 1, 'Tre spelar: trummor, komp och melodi. Sedan slutar en. Vem slutade?', '', 6),
  R('la_bas', 1, 'Basen går uppåt eller neråt medan trummorna spelar.', 'följa basen när fler spelar', 6),
  R('la_antal', 2, 'En, två eller tre som spelar. Nu är det stämmor som liknar varandra, som piano och gitarr eller bas och gitarr.', 'lager som liknar varandra', 7),
  R('la_vem', 2, 'Två spelar från början. Sedan kommer en tredje in. Fyra bilder, bara instrument som inte redan spelar.', 'höra den nya bland flera', 7),
  R('la_mix', 2, 'Fyra knappar: trummor, bas, komp och melodi. Stäng av det instrument som bilden visar.', 'fyra lager', 7),
  R('la_melodi', 0, 'Flöjt och piano spelar. Den ena har melodin, den andra långa toner under. Bilden blinkar med melodin. Tryck på den.', 'melodin', 7, 'la_mel'),
  R('la_melodi', 0, 'Flöjt och piano spelar. Vem har melodin?', '', 7),
  R('la_bas', 2, 'Basen går uppåt eller neråt medan trummor och ackord spelar.', '', 7),
  R('la_vem', 3, 'Två spelar från början. Varannan gång är det basen som kommer in, och den är svårast att höra.', 'höra basen komma in', 7),
  R('la_melodi', 1, 'Tre instrument spelar. Ett har melodin, de andra håller långa toner och långa ackord.', '', 7),
  R('la_slutade', 2, 'Hela bandet spelar. Oftast är det basen eller kompet som slutar.', 'höra vad som fattas i mitten', 7),
  R('la_mix', 3, 'Nu ska bara instrumentet i ringen spela. Tryck på knapparna som blinkar och sedan på bocken.', 'bara en ska spela', 7, 'la_bara'),
  R('la_mix', 3, 'Fyra knappar. Stäng av alla utom det instrument som bilden visar.', '', 7),
  R('la_bas', 3, 'Basen går i små steg medan trummor och ackord spelar. Uppåt eller neråt?', 'små steg i basen', 8),
  R('la_antal', 3, 'En, två, tre eller fyra som spelar: hela bandet med trummor, bas, komp och melodi.', 'fyra spelar samtidigt', 8),
  R('la_melodi', 2, 'Melodi och långa toner, med bas och trummor under. Fyra bilder. Vem har melodin?', '', 8),
] });
