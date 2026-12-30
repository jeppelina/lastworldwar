// Melodiernas tråd: spela riktiga melodier på tangenterna, steg för steg. Målet är Blinka lilla stjärna.
// Varje melodi är en egen sort (mel_bullar, mel_lamm, mel_blinka, mel_noak, mel_jakob, mel_ode) vars steg går genom
// melodin bit för bit, och varje bit i tre lägen:
//   ljus    tangenten som är på tur lyser
//   rad     bara kulraden visar vad som kommer (tangenterna har färgprickar)
//   minne   kulraden är dold och bara första tangenten visas: ur minnet, med örat
// Sorten mel_takt är det fjärde läget: en puls går och tonerna ska komma på slagen.
// Fel tangent låter sin egen ton och inget annat händer. Efter tre fel på samma ton lyser rätt tangent (ett hjälpljus).
// Svaret är rätt om hjälpljusen var få nog. När biten är klar spelas den upp i takt med bas och trumma (belöning och facit).
// Ytorna är klaviaturen ur klav.js och kulraden ur kulrad.js. Det som går att räkna på ligger i rena funktioner överst
// och provas i melody.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad } from './bas.js';
import { el, addStyle } from './ton.js';
import { keyboard } from './klav.js';
import { kulrad } from './kulrad.js';
addStyle(new URL('./melody.css', import.meta.url));

// ---------- Melodierna ----------
// Alla är fria: traditionella eller mycket äldre än hundra år. Ingen sångtext visas.
// rader: en sträng per rad i melodin. C = ett slag, C2 = två slag, C4 = fyra, C/ = ett halvt, C. = ett och ett halvt.
//   G, = oktaven under, C' = oktaven över. | = taktstreck (fyra slag i varje takt). Mellanslag mellan allt.
// bas: en baston per halv takt (två slag), till kompet i belöningen. bpm: tempot när melodin spelas upp.
// lo, hi: klaviaturens lägsta och högsta ton. steg: sortens trappa, [del, läge, { stod }].
//   del: 'f0' (fras 0), 'f2-f3' (fras 2 till 3), 'r0' (rad 0), 'r0-r1', 'alla'. Fraserna räknas ut av delaFraser.
//   stod: stödet på tangenterna. 'allt' (färgprick och bokstav, förvalt), 'farg' (bara prick), 'c' (bara C är märkt).
export const MELODIER = {
  bullar: { namn: 'Hot cross buns', en: 'Hot cross buns', bpm: 100, lo: 60, hi: 67,
    rader: ['E D C2 | E D C2', 'C/ C/ C/ C/ D/ D/ D/ D/ | E D C2'],
    bas: 'C C C C | C G C C',
    steg: [['f0', 'ljus'], ['f0', 'rad'], ['f0', 'minne'], ['f2-f3', 'rad'], ['alla', 'rad'], ['alla', 'minne']] },
  lamm: { namn: 'Mary had a little lamb', en: 'Mary had a little lamb', bpm: 112, lo: 60, hi: 67,
    rader: ['E D C D | E E E2', 'D D D2 | E G G2', 'E D C D | E E E E', 'D D E D | C4'],
    bas: 'C C C C | G G C C | C C C C | G G C C',
    steg: [['f0', 'ljus'], ['r0', 'rad'], ['r1', 'ljus'], ['r0-r1', 'rad'], ['r2-r3', 'rad']] },
  blinka: { namn: 'Blinka lilla stjärna', en: 'Twinkle, twinkle, little star', bpm: 120, lo: 60, hi: 71,
    rader: ['C C G G | A A G2', 'F F E E | D D C2', 'G G F F | E E D2', 'G G F F | E E D2', 'C C G G | A A G2', 'F F E E | D D C2'],
    bas: 'C C F C | F C G C | C F C G | C F C G | C C F C | F C G C',
    steg: [['f0', 'ljus'], ['f0', 'rad'], ['r0', 'ljus'], ['r0', 'rad'], ['r0', 'minne'], ['r1', 'ljus'], ['r1', 'rad'], ['r0-r1', 'rad'], ['r0-r1', 'minne'],
      ['r2', 'ljus'], ['r2-r3', 'rad'], ['r2-r3', 'minne'], ['alla', 'minne']] },
  noak: { namn: 'Gubben Noak', en: 'Old man Noah', bpm: 116, lo: 60, hi: 67,
    rader: ['C C C E | D D D F | E E D D | C4', 'E E E E | G2 F2 | D D D D | F2 E2', 'C C C E | D D D F | E E D D | C4'],
    bas: 'C C G G C G C C | C C C G G G G C | C C G G C G C C',
    steg: [['f0-f1', 'ljus'], ['r0', 'rad', { stod: 'farg' }], ['r1', 'rad', { stod: 'farg' }]] },
  jakob: { namn: 'Broder Jakob', en: 'Brother John', bpm: 112, lo: 55, hi: 69,
    rader: ['C D E C | C D E C', 'E F G2 | E F G2', 'G/ A/ G/ F/ E C | G/ A/ G/ F/ E C', 'C G, C2 | C G, C2'],
    bas: 'C C C C | C C C C | C C C C | C C C C',
    steg: [['r0', 'ljus', { stod: 'farg' }], ['r0-r1', 'rad', { stod: 'farg' }], ['f4', 'ljus', { stod: 'farg' }], ['r3', 'ljus', { stod: 'farg' }]] },
  ode: { namn: 'Ode till glädjen', en: 'Ode to joy', bpm: 116, lo: 60, hi: 67,
    rader: ['E E F G | G F E D | C C D E | E. D/ D2', 'E E F G | G F E D | C C D E | D. C/ C2'],
    bas: 'C C G G C C C G | C C G G C C G C',
    steg: [['f0-f1', 'ljus', { stod: 'farg' }], ['r0', 'rad', { stod: 'c' }]] },
};
// Spela i takt: [melodi, [del, 'takt', { bpm, marginal }]]. marginal = sekunder åt varje håll som räknas som på slaget.
export const TAKT = [
  ['bullar', ['f0', 'takt', { marginal: 0.18 }]],
  ['blinka', ['r0', 'takt', { marginal: 0.16 }]],
  ['blinka', ['r0-r1', 'takt', { marginal: 0.13 }]],
];
const TAKT_BPM = 84;                       // pulsen i taktstegen. Inte långsammare än ungefär 80: långa väntor är svårare för små barn

// ---------- Det som går att räkna på ----------
const HALV = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// En rad i skriften ovan blir toner: [{ m, len, takt }]. takt = taktens nummer i raden.
export function tolka(rad) {
  const ut = []; let takt = 0;
  for (const ord of rad.trim().split(/\s+/)) {
    if (ord === '|') { takt++; continue; }
    const x = /^([A-G])([,']?)(\d+|\/|\.)?$/.exec(ord); if (!x) throw new Error('Kan inte läsa tonen "' + ord + '"');
    ut.push({ m: 60 + HALV[x[1]] + (x[2] === ',' ? -12 : x[2] === "'" ? 12 : 0), len: x[3] === '/' ? 0.5 : x[3] === '.' ? 1.5 : x[3] ? +x[3] : 1, takt });
  }
  return ut;
}
// Frasindelningen: korta bitar om tre till fyra toner som går att hålla i huvudet. toner: [{ rad, takt, slag }].
// En takt är en fras. En takt med för många toner delas på mitten av takten om båda halvorna blir stora nog. En takt med
// för få toner slås ihop med takten före på samma rad (till exempel den långa sluttonen). Svaret är [[från, till), ...].
export function delaFraser(toner, { min = 3, max = 4, taktslag = 4 } = {}) {
  let gr = [];
  toner.forEach((t, i) => { const g = gr[gr.length - 1]; if (g && g.rad === t.rad && g.takt === t.takt) g.b = i + 1; else gr.push({ a: i, b: i + 1, rad: t.rad, takt: t.takt }); });
  gr = gr.flatMap((g) => {
    if (g.b - g.a <= max) return [g];
    const mitt = toner[g.a].slag + taktslag / 2; let k = g.a; while (k < g.b && toner[k].slag < mitt) k++;
    return k - g.a >= min && g.b - k >= min ? [{ ...g, b: k }, { ...g, a: k }] : [g];
  });
  const ut = [];
  for (const g of gr) { const f = ut[ut.length - 1]; if (g.b - g.a < min && f && f.rad === g.rad) f.b = g.b; else ut.push({ ...g }); }
  for (let i = 0; i < ut.length - 1; i++) if (ut[i].b - ut[i].a < min && ut[i + 1].rad === ut[i].rad) { ut[i + 1].a = ut[i].a; ut.splice(i, 1); i--; }
  return ut.map((g) => [g.a, g.b]);
}
// En melodi färdig att använda: toner (med rad, takt och slaget där tonen börjar), rader och fraser som [från, till), basen.
const BYGGDA = {};
export function bygg(id) {
  if (BYGGDA[id]) return BYGGDA[id];
  const mel = MELODIER[id], toner = [], rader = []; let slag = 0, takt0 = 0;
  mel.rader.forEach((str, r) => {
    const a = toner.length, ts = tolka(str);
    for (const t of ts) { toner.push({ m: t.m, len: t.len, rad: r, takt: takt0 + t.takt, slag }); slag += t.len; }
    takt0 += ts[ts.length - 1].takt + 1; rader.push([a, toner.length]);
  });
  const bas = mel.bas.split(/\s+/).filter((x) => x && x !== '|').map((x) => 36 + HALV[x]);
  return (BYGGDA[id] = { id, mel, toner, rader, fraser: delaFraser(toner), bas, slag });
}
// En del av melodin som [från, till): 'f0', 'f2-f3', 'r0', 'r0-r1' eller 'alla'.
export function delAv(B, del) {
  if (del === 'alla') return [0, B.toner.length];
  const x = /^([fr])(\d+)(?:-[fr]?(\d+))?$/.exec(del); if (!x) throw new Error('Okänd del "' + del + '"');
  const lista = x[1] === 'f' ? B.fraser : B.rader, i = +x[2], j = x[3] == null ? i : +x[3];
  if (!lista[i] || !lista[j] || j < i) throw new Error('Delen "' + del + '" finns inte i ' + B.id);
  return [lista[i][0], lista[j][1]];
}
// Så många hjälpljus får barnet behöva och ändå ha rätt. Fler toner ger lite mer utrymme, och ur minnet lite mer än så.
// När tangenten redan lyser (ljus) är tre fel på samma ton mest fingrar som far runt, så där är gränsen lägre.
export function gransHjalp(n, lage) {
  if (lage === 'ljus') return n <= 8 ? 1 : 2;
  const bas = n <= 4 ? 1 : n <= 16 ? 2 : 3;
  return lage === 'minne' && n > 4 ? bas + 1 : bas;
}
// Spelas biten upp innan barnet får spela? Bara korta bitar (högst två takter), annars blir uppgiften för lång.
export const harIntro = (lage, slagAntal) => lage !== 'takt' && lage !== 'lyssna' && slagAntal <= 8;
// Takten: kom tonerna på slagen? tider = när varje rätt ton kom (sekunder), langder = tonernas längder i slag,
// slag = sekunder per slag, t0 = tiden för ett slag. Barnets vanliga förskjutning (medianen av avvikelserna) dras bort
// först, annars räknas plattans fördröjning som barnets fel. En ton är i takt om den ligger inom marginalen från ett slag
// (högst en tredjedel av avståndet mellan slagen) och kom rätt antal slag efter tonen före.
export function bedomTakt(tider, langder, slag, t0, { marginal = 0.18 } = {}) {
  if (!tider.length) return { ok: [], andel: 0, median: 0 };
  const enhet = Math.min(1, ...langder), steg = slag * enhet, m = Math.min(marginal, steg / 3);
  const avv = (t) => { const x = (t - t0) / steg; return (x - Math.round(x)) * steg; };
  const sort = tider.map(avv).sort((a, b) => a - b), h = sort.length >> 1, median = sort.length % 2 ? sort[h] : (sort[h - 1] + sort[h]) / 2;
  const ruta = tider.map((t) => Math.round((t - median - t0) / steg));
  const ok = tider.map((t, i) => Math.abs(t - median - t0 - ruta[i] * steg) <= m + 1e-9 && (i === 0 || ruta[i] - ruta[i - 1] === Math.round(langder[i - 1] / enhet)));
  return { ok, andel: ok.filter(Boolean).length / ok.length, median };
}
// Svaret: rätt om hjälpljusen var få nog och, i en taktuppgift, om tillräckligt många toner kom i takt (krav, tre av fyra).
// part = andelen som gick bra, till ui.finish vid fel.
export function bedom({ n, hjalp = 0, grans = 1, takt = null, krav = 0.75 }) {
  const right = hjalp <= grans && (takt == null || takt >= krav - 1e-9);
  const part = Math.max(0, Math.min(1, n ? (n - hjalp) / n : 0, takt == null ? 1 : takt));
  return { right, part: right ? 1 : part };
}
// En uppgift: en del av en melodi i ett läge. spec = [del, läge, { stod, bpm, marginal }].
export function uppgift(id, [del, lage, o = {}]) {
  const B = bygg(id), [a, b] = delAv(B, del), toner = B.toner.slice(a, b), slagAntal = toner.reduce((s, t) => s + t.len, 0);
  const u = { mel: id, del, a, b, lage, stod: o.stod || 'allt', prompt: 'q_mel_' + lage, notes: [...new Set(toner.map((t) => t.m))], slagAntal,
    hjalpMax: gransHjalp(b - a, lage), intro: harIntro(lage, slagAntal) };
  if (lage === 'takt') Object.assign(u, { taktBpm: o.bpm || TAKT_BPM, marginal: o.marginal ?? 0.18, krav: 0.75 });
  return u;
}
// Ungefär hur många sekunder uppgiften tar för ett barn som kan den, med lyssnandet inräknat (inte belöningen efteråt).
const RAKNA_IN = 2;                       // slag som pulsen går innan något annat händer i en taktuppgift
export function tidFor(u) {
  if (u.lage === 'takt') return (RAKNA_IN + (u.slagAntal <= 8 ? u.slagAntal : 0) + u.slagAntal + 1) * (60 / u.taktBpm);
  const st = 60 / MELODIER[u.mel].bpm;
  return (u.intro ? u.slagAntal * st + 0.4 : 0) + 1 + u.slagAntal * st * 1.15;
}
// Tyngden i striden: 1 kort (upp till 7 s), 2 mellan (8 till 17 s), 3 lång (18 till 30 s).
export const tyngd = (sek) => (sek <= 7.5 ? 1 : sek <= 17.5 ? 2 : 3);
const stegAv = (lista, step) => lista[Math.max(0, Math.min(step, lista.length - 1))];

// ---------- Texter ----------
addText({
  sv: { q_mel_ljus: 'Följ ljuset', q_mel_rad: 'Följ kulorna', q_mel_minne: 'Spela ur minnet', q_mel_takt: 'Spela i takt',
    m_rad: 'Kulorna visar vägen', m_minne: 'Kulorna är gömda. Lyssna!', m_takt: 'En ton på varje slag',
    ...Object.fromEntries(Object.entries(MELODIER).map(([id, M]) => ['m_' + id, 'Lyssna: ' + M.namn])) },
  en: { q_mel_ljus: 'Follow the light', q_mel_rad: 'Follow the balls', q_mel_minne: 'Play from memory', q_mel_takt: 'Play in time',
    m_rad: 'The balls show the way', m_minne: 'The balls are hidden. Listen!', m_takt: 'One note on each beat',
    ...Object.fromEntries(Object.entries(MELODIER).map(([id, M]) => ['m_' + id, 'Listen: ' + M.en])) },
});

// ---------- Ytan ----------
function render(task, ui) {
  const Q = ui.quiz, later = (fn, s) => Q.later(fn, Math.max(0, s));
  const B = bygg(task.mel), M = B.mel, toner = B.toner.slice(task.a, task.b), n = toner.length, lage = task.lage;
  const lyssna = lage === 'lyssna', takt = lage === 'takt', guide = !!task.guide && !lyssna;
  const slagAntal = task.slagAntal, slag0 = toner[0].slag, langder = toner.map((t) => t.len);
  const unika = [...new Set(toner.map((t) => t.m))], tonset = [...new Set(B.toner.map((t) => t.m))], basset = [...new Set(B.bas)];
  // Ljudklockan är måttet. Utan ljud (prov i en flik som aldrig fått ett tryck) står den still, och då får sidans klocka duga.
  const ljud = A.ready(), klocka = () => (ljud ? A.now() : performance.now() / 1000), tid = () => (ljud ? A.heard() : performance.now() / 1000);

  const root = el('div', `mel mel-${lage} wait`), topp = el('div', 'mel-topp'), lampa = el('span', 'mel-puls'), klavdel = el('div', 'mel-klav');
  const rad = kulrad({ toner, visa: lage === 'minne' ? 'dold' : 'bokstav', brott: B.fraser.map(([x]) => x - task.a).filter((x) => x > 0 && x < n) });
  const [namn, farg] = task.stod === 'c' ? ['c', 'c'] : task.stod === 'farg' ? [false, tonset] : [tonset, tonset];
  const kb = keyboard({ lo: M.lo, hi: M.hi, names: namn, color: farg, onPress: tryckt }).enable(false);
  if (takt) topp.appendChild(lampa);
  topp.appendChild(rad.el); klavdel.appendChild(kb.el); root.append(topp, klavdel); ui.el.appendChild(root);
  A.prepare([...basset.map((m) => ['bassline', m]), ['d', 'hat'], ['d', 'kick']]);       // kompet räknas fram medan barnet spelar

  let pos = 0, fel = 0, hjalp = 0, hjalpt = false, open = false, autoPa = false;
  let T0 = 0, slagNr = 0, pulsPa = false, ankare = RAKNA_IN; const tryck = [], ts = takt ? 60 / task.taktBpm : 0;

  // Visar vems tur det är: kulan pulserar, och i ljusläget lyser tangenten. Första tangenten pekas alltid ut (där börjar man).
  const peka = () => {
    kb.clear('lyser', 'tapme', 'ratt'); rad.nu(pos); const m = toner[pos].m;
    if (lage === 'ljus' || pos === 0) kb.light(m);
    if (pos === 0 || (guide && !takt)) kb.mark(m, 'tapme');
    if (hjalpt) kb.light(m).mark(m, 'tapme');                     // hjälpljuset står kvar om biten spelas upp igen
  };
  const oppna = () => { if (task.done) return; open = true; kb.enable(true); root.classList.remove('wait'); peka(); };
  const stang = () => { open = false; kb.enable(false); root.classList.add('wait'); kb.clear('lyser', 'tapme', 'ratt'); rad.nu(-1); };

  // Spelar biten: kulorna blinkar i takt och tangenterna lyser (alla, eller bara den första). komp = bas och trumma till.
  // Svarar med hur många sekunder det tar. t0 = starttid på klockan (annars strax).
  const spela = ({ tempo = M.bpm, slow = false, ljus = 'alla', komp = false, t0 = null } = {}) => {
    if (ljud) { A.warm('keys', unika); if (komp) A.warm('bassline', basset); }      // först räknas ljuden fram, sedan läggs de i tid
    const st = (60 / tempo) * (slow ? 1.5 : 1), start = t0 ?? klocka() + 0.1, vantan = start - klocka();
    rad.spela({ slag: st, vantan, later,
      lagg: (i, t, s, sek) => { if (ljud) A.note('keys', t.m, { when: start + s, dur: Math.max(0.3, sek * 0.95), vel: 0.85 }); },
      vid: (i, t, sek) => { if (ljus === 'alla' || i === 0) kb.flash(t.m, Math.max(0.1, Math.min(0.32, sek * 0.6))); } });
    if (komp && ljud) for (let b = 0; b < slagAntal; b++) {
      const t = start + b * st, abs = slag0 + b;
      A.drum('hat', { when: t, vel: 0.5 });
      if (abs % 2 === 0) { A.note('bassline', B.bas[abs / 2] ?? 36, { when: t, dur: st * 1.9, vel: 0.8 }); if (abs % 4 === 0) A.drum('kick', { when: t, vel: 0.7 }); }
    }
    return vantan + slagAntal * st;
  };
  // Lyssna först: ytan är låst medan biten hörs. I ljusläget lyser tangenterna, annars bara den första.
  const intro = (slow) => { stang(); const s = spela({ slow, ljus: lage === 'ljus' || lyssna ? 'alla' : 'forsta' }); ui.sounding(s); return s; };

  // ----- pulsen i en taktuppgift -----
  // Slagen läggs ut en bit i förväg på ljudklockan. Lampan blinkar på varje slag, och på möt-kortet blinkar tangenten med.
  const slagRitas = (k, tung) => {
    lampa.classList.add('slag'); lampa.classList.toggle('tung', tung); later(() => lampa.classList.remove('slag'), 0.14);
    if (!guide || !open || pos >= n) return;
    const nasta = tryck.length ? Math.round((tryck[tryck.length - 1] - T0) / ts) + langder[pos - 1] : 0;
    if (k >= nasta) kb.flash(toner[pos].m, ts * 0.45);
  };
  const puls = () => {
    if (!pulsPa || task.done) return;
    const nu = klocka();
    while (T0 + slagNr * ts < nu + 0.3) {
      const k = slagNr++, t = T0 + k * ts, tung = (k - ankare) % 4 === 0;
      if (t < nu - 0.05) continue;                                // ett slag som redan är förbi (sidan har sovit) hoppas över
      if (ljud) { A.drum('hat', { when: t, vel: 0.7 }); if (tung) A.drum('kick', { when: t, vel: 0.75 }); }
      later(() => slagRitas(k, tung), t - nu);
    }
    later(puls, 0.1);
  };
  // Pulsen börjar, biten hörs en gång i takt (bara korta bitar), sedan är det barnets tur. Pulsen går tills barnet är klart.
  const startaTakt = () => {
    stang(); pos = 0; fel = 0; hjalp = 0; hjalpt = false; tryck.length = 0; rad.rensa(); if (ui.progress) ui.progress(0);
    if (ljud) A.warm('keys', unika);
    T0 = klocka() + 0.3; slagNr = 0; ankare = RAKNA_IN; pulsPa = true; if (ljud && ui.pulse) ui.pulse(task.taktBpm, T0);
    puls();
    let s = RAKNA_IN * ts;
    if (guide || slagAntal <= 8) { spela({ tempo: task.taktBpm, t0: T0 + s, ljus: 'alla' }); s += (slagAntal - 0.25) * ts; }
    ui.sounding(0.3 + s); later(oppna, 0.3 + s);
  };

  // ----- barnets tryck -----
  function tryckt(m) {
    if (!open || task.done) return;
    const vill = toner[pos].m;
    if (lyssna) {                                                 // möt-kortet för en melodi: tryck där den börjar. Melodin tystnar då
      if (m !== vill) return;
      open = false; Q.stop(); rad.stopp(); if (ljud) A.note('keys', m, { dur: 0.6, vel: 0.9 });
      kb.enable(false).clear('lyser', 'tapme').mark(m, 'ratt'); rad.nu(-1).satt(0);
      return ui.finish({ meet: true }, 0.4);
    }
    if (m !== vill) {                                             // fel tangent låter bara. Tre fel på samma ton ger ett hjälpljus
      if (guide) return;
      if (++fel >= 3 && !hjalpt) { hjalpt = true; hjalp++; kb.light(vill).mark(vill, 'tapme'); if (hjalp <= task.hjalpMax) ui.slip(); }       // ett hjälpljus inom gränsen är ett gratis fel
      return;
    }
    let iTakt = true;
    if (takt) {
      tryck.push(tid()); if (tryck.length === 1) ankare = Math.round((tryck[0] - T0) / ts);       // tunga slag räknas från barnets första ton
      iTakt = bedomTakt(tryck, langder, ts, T0, { marginal: task.marginal }).ok[pos];
    }
    rad.satt(pos, true, { bock: iTakt || guide }); pos++; fel = 0; hjalpt = false;
    if (ui.progress) ui.progress(pos / n);
    if (pos >= n) return klar();
    peka(); kb.mark(m, 'ratt'); later(() => kb.mark(m, 'ratt', false), 0.22);
  }
  // Alla toner är spelade: svaret ges, och efter en kort paus hörs biten i takt. Rätt: med bas och trumma. Fel: långsamt, som facit.
  const klar = () => {
    open = false; pulsPa = false; kb.enable(false).clear('lyser', 'tapme', 'ratt'); rad.nu(-1); if (takt && ui.pulse) ui.pulse(0);
    let res = { meet: true };
    if (!guide) {
      const tb = takt ? bedomTakt(tryck, langder, ts, T0, { marginal: task.marginal }) : null;
      const d = bedom({ n, hjalp, grans: task.hjalpMax, takt: tb ? tb.andel : null, krav: task.krav });
      res = d.right ? { right: true } : { right: false, part: d.part };
      task.hjalp = hjalp; if (tb) task.iTakt = tb.andel;
    }
    const bra = !!(res.meet || res.right), tempo = bra ? M.bpm * (slagAntal > 16 ? 1.15 : 1) : M.bpm / 1.3, paus = 0.55;
    root.classList.remove('wait'); root.classList.add(bra ? 'klar' : 'facit');
    ui.finish(res, paus + (slagAntal * 60) / tempo + 0.3);
    later(() => { rad.visa('bokstav'); spela({ tempo, komp: bra, ljus: 'alla' }); }, paus);
  };

  // ----- start, lyssna igen och testroboten -----
  const borja = (slow, forst) => {
    if (takt) return startaTakt();
    if (lyssna) {
      // Hela melodin hörs. Efter två takter pekas första tangenten ut, så att den som vill kan gå vidare utan att vänta.
      const s = intro(slow), st = (60 / M.bpm) * (slow ? 1.5 : 1);
      later(() => { if (task.done) return; open = true; kb.enable(true); root.classList.remove('wait'); kb.mark(toner[0].m, 'tapme'); }, Math.min(s, 0.1 + 8 * st));
      later(() => { if (!task.done) { rad.nu(0); kb.light(toner[0].m); } }, s + 0.2);
      return;
    }
    if (!forst || task.intro) later(oppna, intro(slow) + 0.15); else oppna();
  };
  ui.listen((slow) => { Q.stop(); rad.stopp(); borja(slow, false); if (autoPa) robot(); });
  // Roboten väntar tills ytan är öppen och trycker sedan rätt tangenter i tur och ordning, i en taktuppgift på slagen.
  const robot = () => {
    if (task.done || !root.isConnected) return;
    if (!open) return later(robot, 0.12);
    if (takt) {
      const k = Math.ceil((klocka() + 0.15 - T0) / ts); let acc = 0;
      for (const t of toner.slice(pos)) { const nar = T0 + (k + acc) * ts; later(() => { if (open && !task.done) kb.key(t.m).click(); }, nar - klocka()); acc += t.len; }
      return;
    }
    kb.key(toner[pos].m).click();
    if (!task.done) later(robot, 0.2);
  };
  task.auto = () => { autoPa = true; robot(); };
  later(() => borja(false, true), ui.lead);
}

// ---------- Sorterna ----------
// Möt-korten: en melodis eget kort (lyssna på hela), och korten för de nya lägena (rad och minne i den första melodin, takt).
function motKort(task, key) {
  const u = MELODIER[key] ? uppgift(key, ['alla', 'lyssna']) : key === 'takt' ? uppgift(...TAKT[0]) : uppgift('bullar', MELODIER.bullar.steg[key === 'minne' ? 2 : 1]);
  delete u.prompt; Object.assign(task, u);
}
for (const [id, M] of Object.entries(MELODIER)) addSort('mel_' + id, {
  label: 'Melodi: ' + M.namn, max: M.steg.length - 1, meets: [id],
  meetAt: id === 'bullar' ? (s) => (s === 1 ? 'rad' : s === 2 ? 'minne' : null) : undefined,
  make: (step) => uppgift(id, stegAv(M.steg, step)),
  meet: motKort, render, range: [[M.lo, M.hi]],
  weight: (step) => tyngd(tidFor(uppgift(id, stegAv(M.steg, step)))),
});
addSort('mel_takt', {
  label: 'Melodi: spela i takt', max: TAKT.length - 1, meets: ['takt'],
  make: (step) => uppgift(...stegAv(TAKT, step)),
  meet: motKort, render, range: [[60, 69]],
  weight: (step) => tyngd(tidFor(uppgift(...stegAv(TAKT, step)))),
});

// ---------- Tråden ----------
// En melodi i taget, bit för bit: först tre toner, sedan fyra, sedan Blinka lilla stjärna som det stora målet i mitten.
// Efter den kommer tre melodier till och att spela i takt. Sist av allt hela Blinka lilla stjärna i ett svep, ur minnet.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort: 'mel_' + sort, step, text, ny, fran, mot });
addTrad({ id: 'melodier', namn: 'Melodier', om: 'Spela riktiga melodier på tangenterna, bit för bit: följ ljuset, följ kulorna, ur minnet och till sist i takt. Målet är Blinka lilla stjärna.', steg: [
  // Hot cross buns: tre toner (C, D, E). Här möts också de tre lägena.
  R('bullar', 0, 'Hela melodin hörs. Tangenterna lyser och kulorna följer med. Tryck sedan där melodin börjar.', 'en melodi med tre toner', 5, 'bullar'),
  R('bullar', 0, 'E, D, C. Tangenten som är på tur lyser.', 'följa ljuset', 5),
  R('bullar', 1, 'Kulorna visar tonerna E, D, C. Tangenten som är på tur blinkar.', 'kulraden: läs från vänster till höger', 5, 'rad'),
  R('bullar', 1, 'E, D, C. Bara kulorna visar vägen. Tangenterna har färg och bokstav.', '', 5),
  R('bullar', 2, 'Kulorna är gömda. Tonerna hörs, och tangenten som är på tur blinkar.', 'kulorna kan vara gömda', 5, 'minne'),
  R('bullar', 2, 'E, D, C ur minnet. Bara första tangenten visas. Fel tangent kostar inget.', 'spela ur minnet, med örat', 5),
  R('bullar', 3, 'Fyra C och fyra D, snabbt. Följ kulorna.', 'samma ton flera gånger, korta toner', 5),
  R('bullar', 4, 'Hela Hot cross buns. Följ kulorna.', 'en hel melodi', 5),
  R('bullar', 5, 'Hela Hot cross buns ur minnet.', '', 6),
  // Mary had a little lamb: fyra toner, den fjärde (G) nås med ett hopp.
  R('lamm', 0, 'Hela melodin hörs. Tryck sedan där den börjar.', 'en ny melodi', 5, 'lamm'),
  R('lamm', 0, 'E, D, C, D. Tangenten som är på tur lyser.', 'ner och upp igen', 5),
  R('lamm', 1, 'Första raden: E D C D, E E E. Följ kulorna.', 'en lång ton har ett streck efter sig', 5),
  R('lamm', 2, 'Andra raden: D D D, E G G. Följ ljuset.', 'hoppet från E till G', 5),
  R('lamm', 3, 'Första halvan av melodin. Följ kulorna.', 'två rader ihop', 6),
  R('lamm', 4, 'Andra halvan av melodin. Följ kulorna.', '', 6),
  // Blinka lilla stjärna: sex toner (C till A). Trådens stora mål.
  R('blinka', 0, 'Hela melodin hörs. Tryck sedan där den börjar.', 'Blinka lilla stjärna', 5, 'blinka'),
  R('blinka', 0, 'C, C, G, G. Tangenten som är på tur lyser.', 'det stora hoppet från C till G', 5),
  R('blinka', 1, 'C, C, G, G. Följ kulorna.', '', 5),
  R('blinka', 2, 'Hela första raden: C C G G, A A G. Följ ljuset.', 'tonen A', 5),
  R('blinka', 3, 'Första raden. Följ kulorna.', '', 6),
  R('blinka', 4, 'Första raden ur minnet.', 'sju toner i huvudet', 7),
  R('blinka', 5, 'Andra raden: F F E E, D D C. Följ ljuset.', 'trappan ner från F till C', 5),
  R('blinka', 6, 'Andra raden. Följ kulorna.', '', 6),
  R('blinka', 7, 'Första och andra raden. Följ kulorna.', 'två rader ihop', 6),
  R('blinka', 8, 'Första och andra raden ur minnet.', '', 7),
  R('blinka', 9, 'Tredje raden: G G F F, E E D. Följ ljuset.', 'mellandelen', 5),
  R('blinka', 10, 'Mellandelen: tredje raden två gånger. Följ kulorna.', '', 6),
  R('blinka', 11, 'Mellandelen ur minnet.', '', 7),
  // Gubben Noak: stöden på tangenterna börjar tas bort.
  R('noak', 0, 'Hela melodin hörs. Tryck sedan där den börjar.', 'Gubben Noak', 6, 'noak'),
  R('noak', 0, 'C C C E, D D D F. Följ ljuset.', 'samma mönster ett steg upp', 6),
  R('noak', 1, 'Hela första raden. Följ kulorna. Tangenterna har bara färg.', 'tangenter utan bokstäver', 7),
  R('noak', 2, 'Mellandelen: E E E E, G F, D D D D, F E. Följ kulorna.', 'långa toner mitt i', 7),
  // Spela i takt.
  R('takt', 0, 'En puls går. E, D, C hörs på slagen. Tryck när tangenten blinkar.', 'en puls att spela till', 7, 'takt'),
  R('takt', 0, 'E, D, C i takt: en ton på varje slag.', '', 7),
  R('takt', 1, 'Första raden av Blinka lilla stjärna i takt. Sista tonen är lång.', 'en hel rad i takt', 7),
  R('takt', 2, 'Två rader av Blinka lilla stjärna i takt, utan att höra dem först.', 'längre, och snävare takt', 8),
  // Broder Jakob: korta toner och en ton under C.
  R('jakob', 0, 'Hela melodin hörs. Tryck sedan där den börjar.', 'Broder Jakob', 7, 'jakob'),
  R('jakob', 0, 'C D E C, två gånger. Följ ljuset.', '', 7),
  R('jakob', 1, 'Första halvan: C D E C två gånger, E F G två gånger. Följ kulorna.', '', 7),
  R('jakob', 2, 'G A G F, E, C. De fyra första går fort. Följ ljuset.', 'snabba toner', 8),
  R('jakob', 3, 'C, låga G, C. Kulan med streck under är tonen till vänster om C. Följ ljuset.', 'en ton under C', 8),
  // Ode till glädjen: bara C är märkt på tangenterna.
  R('ode', 0, 'Hela melodin hörs. Tryck sedan där den börjar.', 'Ode till glädjen', 8, 'ode'),
  R('ode', 0, 'E E F G, G F E D. Följ ljuset.', 'upp och ner i steg', 8),
  R('ode', 1, 'Hela första raden. Följ kulorna. Bara C är märkt på tangenterna.', 'hitta tangenterna själv', 8),
  // Målet.
  R('blinka', 12, 'Hela Blinka lilla stjärna i ett svep, ur minnet.', 'hela melodin', 8),
] });
