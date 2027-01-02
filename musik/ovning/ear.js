// Gehörsuppgifterna (tonhöjd). En fristående del: den vet inget om världen, kartan eller fienderna runt omkring.
// Samma gränssnitt som övningsmotorn i game/quiz.js, så att striden i game/battle.js kan köra dem oförändrad:
// next() ger nästa uppgift, render(task, quizEl, wordEl, cb) ritar den och svarar med cb({ right }) eller
// cb({ meet: true }) för ett möt-kort (ett gratis slag). Utseendet står i ear.css, rösten i voice/. Se README.md.
import * as A from '../audio.js';
import { T, addText, say, hush, loadVoice, SORTS, addTrad, klarat, titel, ikapp } from './bas.js';
import { klocka, vid } from './klocka.js';
export { loadVoice };

// ---------- Texter och röst ----------
// Texterna, rösten och listan över sorter ligger i bas.js, som alla övningsmoduler delar.
addText({
  sv: { q_hilo: 'Ljus eller mörk?', q_count: 'Hur många toner?', q_riktning: 'Upp eller ner?', k_upp: 'Mörkt till ljust', k_ner: 'Ljust till mörkt', k_berg: 'Upp och ner', k_dal: 'Ner och upp', q_same: 'Samma eller olika?', q_highest: 'Vilken lät ljusast?', q_echo: 'Härma tonerna', q_order: 'Lägg från mörkast till ljusast', k_mork: 'mörk', k_ljus: 'ljus', q_kontur: 'Vilken form?', m_berg: 'Upp och sedan ner', m_dal: 'Ner och sedan upp',
    m_hi: 'Ljus ton', m_lo: 'Mörk ton', m_up: 'Upp: från mörkt till ljust', m_down: 'Ner: från ljust till mörkt', m_same: 'Samma', m_diff: 'Olika', m_highest: 'Den som blinkar lät ljusast', m_echo: 'Tryck i samma ordning', m_order: 'Lägg tonerna från mörkast till ljusast' },
  en: { q_hilo: 'High or low?', q_count: 'How many notes?', q_riktning: 'Up or down?', k_upp: 'Low to high', k_ner: 'High to low', k_berg: 'Up and down', k_dal: 'Down and up', q_same: 'Same or different?', q_highest: 'Which one was highest?', q_echo: 'Copy the notes', q_order: 'Place from lowest to highest', k_mork: 'low', k_ljus: 'high', q_kontur: 'Which shape?', m_berg: 'Up and then down', m_dal: 'Down and then up',
    m_hi: 'A high note', m_lo: 'A low note', m_up: 'Up: from low to high', m_down: 'Down: from high to low', m_same: 'The same', m_diff: 'Different', m_highest: 'The one that blinks was highest', m_echo: 'Tap in the same order', m_order: 'Place the notes from lowest to highest' },
});
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
const shuffle = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Övningsplanen för värld 1 i fem steg: vilka sorter som finns med och hur svåra de får bli (högsta steget).
// fresh = det som är nytt i steget och möts först. En bana i en värld pekar på ett av stegen.
export const STAGES = [
  { types: { hilo: 1, count: 0 }, fresh: ['hilo', 'count'] },
  { types: { riktning: 3, hilo: 2, count: 1 }, fresh: ['riktning'] },
  { types: { same: 1, highest: 1, riktning: 4, count: 1 }, fresh: ['same', 'highest'] },
  { types: { order: 1, echo: 1, highest: 2, same: 2, riktning: 4 }, fresh: ['order', 'echo'] },
  { types: { order: 3, echo: 5, highest: 4, same: 3, riktning: 5, hilo: 2, count: 2 }, fresh: [] },
  // Skärpning: samma sorter men ner till halva tonsteg och mindre. Inte en del av värld 1, till för senare världar eller en extrabana.
  { types: { same: 6, highest: 7, riktning: 7, order: 4 }, fresh: [] },
];
// Den gamla undervattensdemons banor (varld1/): samma fem steg plus dess egna fiender och bakgrunder.
// foes: [typ, fiende] per strid, se varld1/sea.js. rec, ease och hp ställer fiendernas liv och skada.
export const LEVELS = [
  { name: 'l0', hp: 1.8, kind: 'bay', rec: 1, ease: 0.9, foes: [[1, 'pigg'], [1, 'dall'], [1, 'pigg']], types: { hilo: 1, count: 0 }, fresh: ['hilo', 'count'] },
  { name: 'l1', hp: 1.9, kind: 'reef', rec: 2, ease: 0.95, foes: [[1, 'dall'], [1, 'pigg'], [2, 'klonk']], types: { riktning: 3, hilo: 2, count: 1 }, fresh: ['riktning'] },
  { name: 'l2', hp: 2.0, kind: 'kelp', rec: 3, ease: 1, foes: [[1, 'pigg'], [2, 'taggis'], [2, 'klonk']], types: { same: 1, highest: 1, riktning: 4, count: 1 }, fresh: ['same', 'highest'] },
  { name: 'l3', hp: 1.4, kind: 'wreck', rec: 4, ease: 1, foes: [[1, 'dall'], [2, 'klonk'], [3, 'lyktan']], types: { echo: 1, highest: 2, same: 2, riktning: 4 }, fresh: ['echo'] },
  { name: 'l4', hp: 1.2, kind: 'deep', rec: 5, ease: 1, foes: [[2, 'taggis'], [3, 'lyktan'], [3, 'blackis']], types: { echo: 3, highest: 4, same: 3, riktning: 5, hilo: 2, count: 2 }, fresh: [] },
];

// ---------- Kortens bilder ----------
// En bildvärld som inte hänger på världens tema: en ton är en kula. En ljus ton sitter högt, är liten och ljus.
// En mörk ton sitter lågt, är stor och mörk. p = tonhöjden från 0 (mörkast) till 1 (ljusast).
const svg = (body, cls = '', box = '0 0 100 70') => `<svg class="ic ${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const INK = '#1d1b2e', mixc = (a, b, t) => '#' + [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * t).toString(16).padStart(2, '0')).join('');
const RAMP = [[70, 52, 168], [43, 143, 224], [70, 208, 186], [255, 226, 92]];      // mörk till ljus: indigo, blå, turkos, gul
const hue = (p) => { const x = Math.max(0, Math.min(0.9999, p)) * 3, i = Math.floor(x); return mixc(RAMP[i], RAMP[i + 1], x - i); };
const yOf = (p) => 54 - 38 * p, rOf = (p) => 14.5 - 5.5 * p;
const ball = (x, p, r = rOf(p), y = yOf(p)) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hue(p)}" stroke="${INK}" stroke-width="3"/><circle cx="${x - r * 0.32}" cy="${y - r * 0.34}" r="${r * 0.26}" fill="#fff" opacity=".75"/>`;
const rail = `<rect x="47.5" y="7" width="5" height="56" rx="2.5" fill="${INK}" opacity=".13"/>`;
const path = (ps) => { const pts = ps.map((p, i) => [14 + (72 * i) / Math.max(1, ps.length - 1), yOf(p)]); return `<polyline points="${pts.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".28"/>` + ps.map((p, i) => ball(pts[i][0], p)).join(''); };
// Pilen till Upp eller ner. Färgen följer tonhöjden (mörk nere, ljus uppe) åt båda hållen, så att bara riktningen skiljer dem åt.
const pil = (up) => { const y = (v) => (up ? v : 70 - v), id = up ? 'pilupp' : 'pilner'; return `<defs><linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">${[0, 0.33, 0.67, 1].map((o) => `<stop offset="${o}" stop-color="${hue(o)}"/>`).join('')}</linearGradient></defs><path d="M50 ${y(1)} L82 ${y(31)} H66 V${y(69)} H34 V${y(31)} H18 Z" fill="url(#${id})" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`; };
// En högtalare som låter: lådan har sin egen färg, konen rör sig när kortet spelar.
const speaker = (fill) => `<rect x="27" y="5" width="46" height="60" rx="8" fill="${fill}" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="19" r="6" fill="${INK}"/><circle cx="50" cy="19" r="2.2" fill="#fff" opacity=".7"/><g class="cone"><circle cx="50" cy="44" r="15" fill="${INK}"/><circle cx="50" cy="44" r="9.5" fill="#4a4666"/><circle cx="50" cy="44" r="4" fill="${INK}"/></g>`;
const PIC = {
  hi: svg(rail + ball(50, 1)), lo: svg(rail + ball(50, 0)),
  // Upp eller ner: en tjock pil rakt upp eller rakt ner, och en kula som åker längs den om och om igen (ear.css). Bilden har ingen
  // vänster och höger: barnen läste inte den gamla trappan från vänster till höger (2026-12-30). Orden under säger samma sak.
  riktning: (up) => svg(pil(up) + `<g class="resa ${up ? 'upp' : 'ner'}">${ball(50, up ? 0 : 1)}</g>`, 'pilen') + `<span class="ord">${T(up ? 'k_upp' : 'k_ner')}</span>`,
  same: svg(ball(33, 0.5, 13) + ball(67, 0.5, 13)), diff: svg(ball(33, 0.1) + ball(67, 0.95)),
  box: ['#e0483c', '#2fa866', '#8a63f0', '#f08a2c', '#e05a9c', '#19a5b8'].map((c) => svg(speaker(c), 'box', '22 0 56 70')),
  dots: (n) => `<span class="dots">${'<i></i>'.repeat(n)}</span>`,
  form: Object.fromEntries(Object.entries({ berg: [0, 1, 0], dal: [1, 0, 1], upp: [0, 0.5, 1], ner: [1, 0.5, 0] }).map(([k, v]) => [k, svg(path(v.map((x) => 0.1 + 0.8 * x)), 'pilen') + `<span class="ord">${T('k_' + k)}</span>`])),
  step: (p) => svg(rail + ball(50, p), 'pad', '22 0 56 70'),      // en ton som har fått sin plats: kulan på sin höjd
  pad: (i) => svg(ball(50, [0.08, 0.5, 0.95][i], [16, 14, 12][i]), 'pad', '22 0 56 70'),
};
// Mindre än ett halvt tonsteg: en kvartston (50 cent) och en åttondelston (25 cent). Tonerna ligger då mellan pianots tangenter.
const FINE = [0.5, 0.25];
export { PIC as BILD };
// Så många rätt i rad som klarar ett steg. Med två svar att välja på är tre i rad 12 % på ren gissning.
// Så många rätt i rad som behövs för att ett steg ska vara klart. Där svaret syns på ytan (task.visat: trumman blinkar, namnen
// står kvar, plattorna lyser) räcker ett: det steget visar hur man gör, och övningen börjar på nästa (Jesper 2027-01-01: det
// stannade för länge vid uppgifter där svaret ges). Två fel i rad backar ändå ett steg.
const KLAR = (task) => (task.visat ? 1 : (task.weight || 1) >= 3 ? 2 : 3);
// Lägsta steget per sort. De flesta börjar på 0. En sort som visade sig börja för svårt får lättare steg under noll (-1, -2 ...),
// så att allt som barnen redan har sparat på steg 0 och uppåt betyder samma sak som förut (Jesper 2026-12-30). Moduler anger min i addSort.
const LAGST = { order: -3 };
const lagst = (type) => (SORTS[type] ? SORTS[type].min : LAGST[type]) || 0;
// Lägg i ordning: antal toner och avståndet mellan dem i halva tonsteg. Först två toner mycket långt isär, sedan närmare, sedan tre.
// Sedan uppgiften blev att placera toner (Jesper 2027-01-01) växer antalet tidigt, till fyra och fem toner med gott om rum emellan.
// Först därefter krymper avståndet: hela och halva tonsteg, kvartston och sist åttondelston. Steg 0 och nedåt betyder samma som förut.
// Jesper 2027-01-02: fyra toner går, men tre ska få sitta längre. Därför två steg till med tre toner (en ters emellan, sedan
// ett litet steg) före fyra och fem. Steg 1 och uppåt har bytt innehåll; inget barn hade klarat något av dem.
const ORDNA = { '-3': [2, 14, 19], '-2': [2, 7, 10], '-1': [3, 9, 12], 0: [3, 5, 7], 1: [3, 3, 4], 2: [3, 2, 3], 3: [4, 4, 6], 4: [5, 3, 5], 5: [4, 1, 2], 6: [5, 1, 2], 7: [3, 0.5, 0.5], 8: [3, 0.25, 0.25] };
const ordna = (s) => ORDNA[Math.max(-3, Math.min(8, s))];
// Samma eller olika: avståndet när tonerna är olika. En oktav, ett helt tonsteg, ett halvt, en kvartston och sist en åttondelston.
// Till 2027-01-01 fanns kvint och ters emellan, men barnen hade lätt för allt ner till hela tonsteg (se flyttaOra).
const SAMMA = [12, 2, 1, ...FINE];
export const RAKNA = [[1, 3], [2, 4], [3, 5], [3, 6], [3, 6]];          // hur många toner som kan komma i räkna toner, per steg
export const LJUSAST = [7, 2, 4, 1, ...FINE];                           // avståndet i vilken lät ljusast, per steg (steg 2 har tre högtalare)
export const HARMA = [[2, 1], [3, 1], [3, 0], [4, 1], [4, 0]];        // härma på plattor: antal toner, och om alla plattor lyser
export const TYNGD = { order: (s) => (ordna(s)[0] >= 5 ? 3 : 2), echo: 2 };          // de inbyggda sorter som tar längre tid än ett tryck. Fem toner att lägga är en lång uppgift
const PADS = [60, 64, 67];                 // de tre plattornas toner: C, E, G (mörk till ljus, från vänster)

export class EarQuiz {
  // o: { level ({ types, fresh, nya }, till exempel en post i STAGES eller svaret från level() i bas.js), state (sparas av skalet), save(), onAnswer(task, right) }
  // state per sort: step (steget barnet arbetar på), streak (rätt i rad där), fel (fel i rad där), seen (mötta kort),
  //   klar['sort@steg'] (i hur många banor steget har klarats, se klarat i bas.js), sist (vilken bana sorten senast kom i), nr (banans nummer),
  //   svar['sort@steg'] = [rätt, fel] (alla svar barnet har gett på steget, till rapporten i bas.js: vad som visade sig lätt eller svårt),
  //   lart['sort@steg'] (steget har stått på tur som nytt i en bana och barnet svarade sedan i sorten, se record och ikapp i bas.js).
  constructor(o) {
    Object.assign(this, o);
    const st = this.state; for (const k of ['step', 'streak', 'seen', 'fel', 'klar', 'sist', 'svar', 'lart']) st[k] = st[k] || {};
    st.nr = (st.nr || 0) + 1;
    // 2027-01-01 blev "lägg i ordning" en annan uppgift (placera toner). Den som mötte den gamla får möta den nya en gång.
    // Värdena nollas i stället för att tas bort, så att ändringen följer med till barnets andra enheter (stad/synk.js).
    if (!st.ora2) { st.ora2 = 1; if (st.seen.order) { st.seen.order = 0; st.sist.order = 0; } }
    // Har barnet inte fått steg som planen lägger före den här banan lär banan ut dem först (ikapp i bas.js).
    this.level = ikapp(this.level, st); this.nyaNu = {};
    // I gehöret (de inbyggda sorterna) börjar ingen en bana mer än ett steg över det högsta steg som barnet har klarat. Ett barn
    // som lyftes till banans nya steg utan att klara det förra (se lyft) går annars vidare uppåt bana för bana utan att något
    // sitter (Jesper 2027-01-02: lika eller olika hade gått för fort till de svåra nivåerna).
    for (const type of Object.keys(this.level.types)) {
      if (SORTS[type]) continue; let hogst = null;
      for (const k in st.klar) { const i = k.lastIndexOf('@'); if (k.slice(0, i) === type && st.klar[k]) hogst = Math.max(hogst ?? -Infinity, +k.slice(i + 1)); }
      if (hogst !== null && (st.step[type] || 0) > hogst + 1) { st.step[type] = hogst + 1; st.streak[type] = 0; st.fel[type] = 0; }
    }
    loadVoice(); this.timers = []; this.said = {}; this.busyUntil = 0; this.last = null; this.queue = []; this.onSlip = null; this.n = 0; this.motIRad = 0; this.klarNu = {}; this.rad = {}; this.friGiven = {};
    // En sort med lättare steg under noll: den som inte har klarat något i den, eller som har mindre än sex av tio rätt på steg 0,
    // börjar längst ner. Det händer en gång, för sedan finns det svar på de lättare stegen.
    for (const type of Object.keys(this.level.types)) {
      const min = lagst(type); if (min >= 0 || (st.step[type] || 0) > 0 || Object.keys(st.svar).some((k) => k.startsWith(type + '@-'))) continue;
      const [r, f] = st.svar[type + '@0'] || [0, 0]; if (!klarat(st, type, min) || (r + f >= 5 && r / (r + f) < 0.6)) { st.step[type] = min; st.streak[type] = 0; st.fel[type] = 0; }
    }
    // Banans nya trappsteg kommer först och i trappans ordning (level.nya = [[sort, steg], ...]): möt-korten, två frågor på
    // steget, en fråga ur något annat och en fråga till. Ett steg som barnet redan har klarat hoppas över (banan spelas om).
    const motta = {};
    for (const [type, s] of this.level.nya || this.level.fresh.map((t) => [t, 0])) {
      if (klarat(st, type, s)) continue;
      if (!st.seen[type] && !motta[type]) for (const m of MEETS[type] || (SORTS[type] && SORTS[type].meets) || []) this.queue.push({ type, meet: m });
      motta[type] = 1; this.queue.push({ type, ny: s }, { type }, { annan: type }, { type });
    }
    // En sort som banan bara repeterar men som barnet aldrig har mött (övningen är ny eller omgjord sedan barnet spelade banan
    // där den lärs ut) visar också sina möt-kort, och sedan två frågor.
    for (const type of this.level.nya ? Object.keys(this.level.types) : []) if (MEETS[type] && !motta[type] && !st.seen[type] && !st.sist[type]) { for (const m of MEETS[type]) this.queue.push({ type, meet: m }); this.queue.push({ type }, { annan: type }, { type }); }
  }
  idle() { return new Promise((r) => setTimeout(r, Math.max(0, this.busyUntil - performance.now()))); }
  stop() { this.varv = (this.varv || 0) + 1; for (const t of this.timers) clearTimeout(t); this.timers = []; A.stopAll(); hush(); }
  later(fn, s) { this.timers.push(setTimeout(fn, s * 1000)); }
  // Som later, men för det som syns: fn körs strax före bilden som visas om s sekunder. En vanlig timer får vänta medan striden
  // ritas och kommer sedan för sent, så den här vaknar i god tid och väntar in rätt bild. Ritas inga bilder (gömd sida) körs den ändå.
  synk(fn, s) {
    const t = klocka() + s, varv = this.varv; let klar = false;
    const kor = () => { if (klar || varv !== this.varv) return; klar = true; fn(); };
    const vanta = () => { if (klar || varv !== this.varv) return; if (klocka() + 0.02 >= t) kor(); else requestAnimationFrame(vanta); };
    this.later(vanta, Math.max(0, s - 0.05)); this.later(kor, Math.max(0, s) + 0.05);
  }
  stepOf(type) { return Math.min(this.level.types[type] ?? 0, this.state.step[type] || 0); }
  // Uppgiftens tyngd för striden: 1 kort (upp till 7 s), 2 mellan (8 till 17 s), 3 lång (18 till 30 s). Se docs/musik/balans-strid.md.
  weightOf(type) { const w = SORTS[type] ? SORTS[type].weight : TYNGD[type]; return (typeof w === 'function' ? w(this.stepOf(type)) : w) || 1; }
  cap(type) { return Math.min(this.level.types[type] ?? 0, (SORTS[type] && SORTS[type].max) ?? 99); }

  next() {
    this.n++;
    // Ett nytt trappsteg står på tur: lyft barnet dit (se lyft). Det kan lägga stegets eget möt-kort först i kön.
    const ny = this.queue[0]; if (ny && ny.ny !== undefined && !ny.lyft) { ny.lyft = 1; this.nyaNu[ny.type + '@' + ny.ny] = 0; this.lyft(ny.type, ny.ny); }
    // Högst två möt-kort i rad. Varje möt-kort är ett gratis slag i striden, så efter två kommer en fråga före nästa kort.
    const m = this.queue[0];
    if (m && m.meet && this.motIRad >= 2) { const f = this.mellanfraga(m.type); if (f) return this.make(f); }
    let q = this.queue.shift();
    // Mellan frågorna på ett nytt steg kommer en fråga ur något barnet redan kan. Finns inget sådant går kön vidare.
    if (q && q.annan) { const f = this.mellanfraga(q.annan); if (f) return this.make(f); q = this.queue.shift(); }
    if (q) return q.meet ? this.makeMeet(q.type, q.meet) : this.make(q.type);
    // En sort som blev fel kommer tillbaka efter en annan fråga, på samma steg (striden lägger inte tillbaka något själv).
    if (this.retry && --this.retry.wait <= 0) { const t = this.retry.type; this.retry = null; return this.make(t); }
    // Inte samma sort två gånger i rad. En lång uppgift (tyngd 3) kommer aldrig två gånger i rad: minst två kortare emellan.
    // En sort som inte kan bli fel (ett eget komp) kommer högst en gång per bana, om det finns annat att fråga om.
    const alla = Object.keys(this.level.types), utanFria = alla.filter((t) => !this.friGiven[t]), types = utanFria.length ? utanFria : alla, other = types.length > 1 ? types.filter((t) => t !== this.last) : types;
    const calm = other.filter((t) => this.weightOf(t) < 3), light = other.filter((t) => this.weightOf(t) === 1);
    // Skalet kan be om en kort fråga (quiz.kort = true före next), till exempel den första mot en ny fiende.
    const pool = this.kort && light.length ? light : this.sinceLong < 2 && calm.length ? calm : other; this.kort = false;
    return this.make(this.valj(pool));
  }

  // En uppgift som inte kan bli fel räcker en gång: resten av de frågor som stod i kö på den sorten stryks.
  gavsFri(type) { this.friGiven[type] = 1; this.queue = this.queue.filter((q) => q.meet || (q.type !== type && q.annan !== type)); }
  // Banans nya steg visas alltid för ett barn som står på steget under: då flyttas barnet upp dit, och stegets eget möt-kort
  // (till exempel en ny ton) kommer först. Ett barn som står längre ner får i stället frågorna på sitt eget steg.
  lyft(type, s) {
    const st = this.state, nu = st.step[type] || 0; if (!(st.seen[type] || st.sist[type]) || (nu !== s - 1 && nu !== s)) return;
    if (nu === s - 1) { st.step[type] = s; st.streak[type] = 0; st.fel[type] = 0; }
    const X = SORTS[type], k = X && X.meetAt ? X.meetAt(s) : null;
    if (k && !st.seen[type + '@' + s]) this.queue.unshift(...[].concat(k).map((x) => ({ type, meet: x })));
  }
  // Ett steg sitter när det har klarats (tre rätt i rad) i två olika banor.
  sitter(type, s = this.stepOf(type)) { return klarat(this.state, type, s) >= 2; }
  // Vilken sort som kommer härnäst: det som inte sitter än kommer tre gånger så ofta, och det som inte har övats på ett
  // tag (tre banor eller mer) lite oftare än det andra.
  valj(pool) {
    const st = this.state, w = pool.map((t) => (this.sitter(t) ? 1 : 3) + (st.nr - (st.sist[t] || 0) >= 3 ? 1 : 0));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x < 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  // Frågan mellan möt-korten kommer ur en annan sort, en som barnet redan har mött. Finns ingen sådan i banan får nästa
  // möt-kort komma ändå: en fråga ur den nya sorten vore orättvis innan allt i den är visat.
  mellanfraga(type) {
    const kan = Object.keys(this.level.types).filter((t) => t !== type && !this.queue.some((q) => q.meet && q.type === t)
      && (this.state.seen[t] || !(MEETS[t] || (SORTS[t] && SORTS[t].meets) || []).length));
    return kan.length ? this.valj(kan) : null;
  }

  // Svaret är givet. Ett steg är klarat efter tre rätt i rad (två för de längsta uppgifterna, tyngd 3, och ett där svaret syns på ytan, se KLAR): då går sorten upp ett
  // steg. Den går ner först efter två fel i rad, så att ett enda misstag inte kostar något. Ett steg sitter när det har
  // klarats i två olika banor (sitter). Uppgifter som inte kan bli fel (task.fri, task.fritt) räknas inte åt något håll.
  record(task, right) {
    const st = this.state, t = task.type, s = task.step ?? this.stepOf(t), k = t + '@' + s; st.sist[t] = st.nr;
    const klart = () => { if (!this.klarNu[k]) { this.klarNu[k] = 1; st.klar[k] = Math.min(9, (st.klar[k] || 0) + 1); } };
    // Ett av banans nya steg räknas som utlärt när det har stått på tur och barnet sedan har svarat två gånger i sorten (en gång
    // om uppgiften inte kan bli fel), också om barnet står längre ner och fick frågorna på sitt eget steg. Annars skulle ett steg
    // som barnet inte når upp till läras ut i bana efter bana och stänga vägen för resten av tråden (ikapp i bas.js).
    for (const ny in this.nyaNu) if (ny.slice(0, ny.lastIndexOf('@')) === t && (++this.nyaNu[ny] >= 2 || task.fri || task.fritt)) st.lart[ny] = 1;
    if (!(task.fri || task.fritt)) { const v = st.svar[k] = st.svar[k] || [0, 0]; v[right ? 0 : 1]++; }
    if (task.fri || task.fritt) klart();                       // inget att mäta: steget är klarat när barnet har gjort det
    // En fråga under barnets eget steg (banan har ett lägre tak, till exempel när en gammal bana spelas om) rör inte steget.
    else if (s !== (st.step[t] || 0)) { this.rad[t] = right ? (this.rad[t] || 0) + 1 : 0; if (this.rad[t] >= KLAR(task)) { this.rad[t] = 0; klart(); } if (!right) this.retry = { type: t, wait: 2 }; }
    else if (right) { st.fel[t] = 0; st.streak[t] = (st.streak[t] || 0) + 1; if (st.streak[t] >= KLAR(task)) {
      klart(); st.streak[t] = 0;
      if (s < this.cap(t)) {
        st.step[t] = s + 1;
        // Ett nytt steg i en sort kan ha något eget att möta (till exempel en ny ton). Det kommer då före nästa fråga.
        const X = SORTS[t], m = X && X.meetAt ? X.meetAt(s + 1) : null;
        if (m && !st.seen[t + '@' + (s + 1)]) this.queue.unshift(...[].concat(m).map((x) => ({ type: t, meet: x })));
      }
    } }
    else { st.streak[t] = 0; st.fel[t] = (st.fel[t] || 0) + 1; if (st.fel[t] >= 2) { st.fel[t] = 0; st.step[t] = Math.max(lagst(t), s - 1); } this.retry = { type: t, wait: 2 }; }
    this.save(); if (this.onAnswer) this.onAnswer(task, right);
  }

  // ----- uppgifterna -----
  make(type, kort) {
    this.last = type; this.motIRad = 0; const s = this.stepOf(type), t = { type, step: s, prompt: 'q_' + type };
    t.weight = this.weightOf(type); this.sinceLong = t.weight >= 3 ? 0 : (this.sinceLong ?? 9) + 1;
    const X = SORTS[type]; if (X) { t.notes = []; Object.assign(t, X.make(s, this)); if (X.visat && t.visat === undefined) t.visat = !!X.visat(s); if ((t.fri || t.fritt) && !kort) this.gavsFri(type); return t; }       // en sort från en annan modul
    if (type === 'hilo') {
      const hi = Math.random() < 0.5, R = [[[84, 91], [36, 43]], [[77, 84], [43, 50]], [[70, 77], [48, 55]]][Math.min(2, s)];
      t.notes = [rnd(...(hi ? R[0] : R[1]))]; t.dur = 1.1; t.answer = hi ? 'hi' : 'lo'; t.opts = [{ id: 'hi', html: PIC.hi }, { id: 'lo', html: PIC.lo }];
    } else if (type === 'count') {
      // Steg: 1 till 3 toner, 2 till 4, 3 till 5, 3 till 6, och till sist 3 till 6 snabbt där samma ton kan komma två gånger i rad.
      const [lo, hi] = RAKNA[Math.max(0, Math.min(RAKNA.length - 1, s))], n = rnd(lo, hi), scale = [60, 62, 64, 67, 69, 72, 74, 76]; let prev = -1;
      t.notes = Array.from({ length: n }, () => { let m; do m = pick(scale); while (s < 4 && m === prev); prev = m; return m; });
      t.gap = [0.6, 0.45, 0.4, 0.36, 0.3][Math.max(0, Math.min(4, s))]; t.dur = t.gap * 0.85; t.answer = String(n); t.opts = Array.from({ length: hi - lo + 1 }, (_, i) => ({ id: String(lo + i), html: PIC.dots(lo + i) }));
    } else if (type === 'riktning') {
      // Först två toner så långt isär som ljus och mörk, sedan allt närmare: en oktav, fyra toner med stora steg, tre toner bredvid
      // varandra, två toner en ters isär, ett steg, och till sist mindre än pianots minsta steg.
      const up = Math.random() < 0.5, root = s === 0 ? rnd(43, 48) : s === 1 ? rnd(50, 58) : rnd(55, 64);
      const shape = [[0, 26], [0, 12], [0, 4, 7, 12], [0, 2, 4], [0, pick([3, 4])], [0, pick([1, 2])], [0, FINE[0]], [0, FINE[1]]][Math.min(7, s)];
      t.notes = (up ? shape : [...shape].reverse()).map((d) => root + d); t.gap = [0.85, 0.75, 0.42, 0.55][s] ?? 0.6; t.dur = t.gap + 0.15; t.answer = up ? 'up' : 'down';
      t.opts = [{ id: 'up', html: PIC.riktning(true) }, { id: 'down', html: PIC.riktning(false) }];
    } else if (type === 'same') {
      // Från halvtonen och nedåt smygs det nya avståndet in (Jesper 2027-01-02): tills steget har klarats i en bana är bara var
      // tredje olika-par så tätt och resten som på steget före, sedan två av tre, och när steget sitter alla.
      const i = Math.max(0, Math.min(SAMMA.length - 1, s)), n = i >= 2 ? klarat(this.state, 'same', s) : 2, tatt = Math.random() < (n >= 2 ? 1 : n ? 2 / 3 : 1 / 3);
      const same = Math.random() < 0.5, a = rnd(57, 69), d = SAMMA[tatt ? i : i - 1] * (Math.random() < 0.5 ? 1 : -1);
      t.notes = [a, same ? a : a + d]; t.gap = 0.75; t.dur = 0.7; t.answer = same ? 'same' : 'diff'; t.opts = [{ id: 'same', html: PIC.same }, { id: 'diff', html: PIC.diff }];
    } else if (type === 'highest') {
      // Steg: en kvint, ett helt tonsteg, tre högtalare en ters isär, ett halvt tonsteg, en kvartston, en åttondels ton.
      const k = Math.max(0, Math.min(LJUSAST.length - 1, s)), n = k === 2 ? 3 : 2, base = rnd(55, 66), d = LJUSAST[k];
      t.notes = shuffle(Array.from({ length: n }, (_, i) => base + i * d)); t.gap = 0.85; t.dur = 0.75; t.sing = true;
      t.answer = String(t.notes.indexOf(Math.max(...t.notes))); t.opts = t.notes.map((_, i) => ({ id: String(i), html: PIC.box[i] }));
    } else if (type === 'kontur') {
      // Formen på tre toner: ett berg (upp och ner), en dal (ner och upp), en trappa upp eller en trappa ner.
      const FORM = { berg: [0, 1, 0], dal: [1, 0, 1], upp: [0, 1, 2], ner: [2, 1, 0] }, ids = s === 0 ? ['berg', 'dal'] : ['berg', 'dal', 'upp', 'ner'];
      const id = pick(ids), d = [7, 5, 4, 2, 1][Math.min(4, s)], root = rnd(57, 64);
      t.notes = FORM[id].map((x) => root + x * d); t.gap = 0.55; t.dur = 0.6; t.answer = id; t.opts = ids.map((k) => ({ id: k, html: PIC.form[k] }));
    } else if (type === 'order') {
      // Lägg i ordning: tonerna ligger som bitar i blandad ordning, och barnet lägger dem på rad från mörkast till ljusast (renderOrdna).
      const [n, ...g] = ordna(s), ms = [rnd(52, n >= 5 ? 58 : 60)];
      while (ms.length < n) ms.push(ms[ms.length - 1] + rnd(...g));
      do t.notes = shuffle(ms); while (t.notes.every((m, i) => m === ms[i]));          // bitarna får inte ligga rätt från början
      t.order = true; t.rank = t.notes.map((m, i) => [m, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);          // bitarnas nummer, mörkast först
    } else if (type === 'echo') {
      // Steg: 2 toner med ljus, 3 med ljus, 3 där bara den första lyser, 4 med ljus, 4 där bara den första lyser.
      const [len, ljus] = HARMA[Math.max(0, Math.min(HARMA.length - 1, s))]; let prev = -1;
      t.seq = Array.from({ length: len }, () => { let p; do p = rnd(0, 2); while (p === prev); prev = p; return p; });
      t.notes = t.seq.map((p) => PADS[p]); t.gap = 0.6; t.dur = 0.55; t.light = ljus === 1; t.visat = t.light; t.opts = PADS.map((_, i) => ({ id: String(i), html: PIC.pad(i) })); t.pads = true;
    }
    return t;
  }
  makeMeet(type, m) {
    const rad = this.motIRad, t = this.make(type, true); t.meet = true; t.prompt = 'm_' + m; t.said = 'm_' + m; this.motIRad = rad + 1;
    if (SORTS[type]) { t.guide = true; t.mot = m; if (SORTS[type].meet) SORTS[type].meet(t, m, this); return t; }
    if (type === 'hilo') { t.notes = m === 'hi' ? [84, 88, 91] : [43, 40, 36]; t.gap = 0.5; t.dur = 0.8; t.answer = m; t.opts = t.opts.filter((o) => o.id === m); }
    else if (type === 'riktning') { t.notes = m === 'up' ? [45, 71] : [71, 45]; t.gap = 0.9; t.dur = 1; t.answer = m; t.opts = t.opts.filter((o) => o.id === m); }
    else if (type === 'same') { t.notes = m === 'same' ? [64, 64] : [60, 72]; t.answer = m; t.opts = t.opts.filter((o) => o.id === m); }
    else if (type === 'highest') { t.notes = [57, 69]; t.answer = '1'; t.sing = true; t.opts = t.notes.map((_, i) => ({ id: String(i), html: PIC.box[i] })); t.gap = 0.9; }
    else if (type === 'kontur') { t.notes = m === 'berg' ? [60, 67, 60] : [67, 60, 67]; t.answer = m; t.opts = [{ id: m, html: PIC.form[m] }]; }
    else if (type === 'order') { t.notes = [74, 52]; t.rank = [1, 0]; t.guide = true; }
    else if (type === 'echo') { t.seq = [0, 2]; t.notes = [60, 67]; t.light = true; t.guide = true; }
    return t;
  }

  // Spelar uppgiftens toner. Returnerar hur många sekunder det tar. cards = korten som ska blinka när de låter.
  sound(task, slow, cards, quiet) {
    if (task.sound) return task.sound(slow, this, cards);        // en sort som låter på sitt eget sätt (andra instrument, styrka)
    A.warm('keys', task.notes);                                // först räknas tonerna fram, sedan läggs de i takt
    const k = slow ? 1.6 : 1, gap = (task.gap || 0) * k, dur = (task.dur || 0.7) * k, t0 = A.now() + 0.06;
    const visa = task.type === 'riktning' && this.facit ? this.resa(this.facit, task) : null;
    task.notes.forEach((m, i) => {
      A.note('keys', m, { when: t0 + i * gap, dur, vel: 0.85 });
      const el = cards && (task.sing ? cards[i] : task.pads && (task.light || i === 0) && !quiet ? cards[task.seq[i]] : null);       // första plattan lyser alltid: där börjar man
      if (visa) vid(this, () => visa(i), 0.06 + i * gap);
      if (el) { vid(this, () => el.classList.add('playing'), 0.06 + i * gap); vid(this, () => el.classList.remove('playing'), 0.06 + i * gap + Math.min(dur, gap * 0.8 || dur)); }
    });
    return (task.notes.length - 1) * gap + dur;
  }

  // Upp eller ner: kulan på rätt kort flyttar sig med tonerna, en plats per ton. Bara när svaret redan syns (möt-kort och facit).
  resa(kort, task) {
    const g = kort.querySelector('.resa'), lag = Math.min(...task.notes), spann = Math.max(...task.notes) - lag || 1; if (!g) return null; g.classList.add('foljer');
    return (i) => { const p = (task.notes[i] - lag) / spann; g.style.setProperty('--y', (task.answer === 'up' ? -38 * p : 38 * (1 - p)) + 'px'); };
  }

  render(task, quizEl, wordEl, cb) {
    this.stop(); this.facit = null;
    if (SORTS[task.type] && SORTS[task.type].render) return this.renderCustom(SORTS[task.type], task, quizEl, wordEl, cb);      // utan egen render ritas sorten som vanliga kort
    if (task.order) return this.renderOrdna(task, quizEl, wordEl, cb);
    A.prepare(task.notes.map((m) => ['keys', m]));               // räknas fram i små bitar medan rösten läser frågan
    const cards = quizEl.querySelector('.cards'), speak = quizEl.querySelector('.speak');
    cards.className = `cards n${task.opts.length}${task.pads ? ' pads' : ''} wait`; cards.innerHTML = '';
    titel(wordEl, task.prompt); wordEl.className = 'word mq' + (wordEl.textContent.length > 34 ? ' lang' : '');
    const els = task.opts.map((o) => { const b = document.createElement('button'); b.className = 'card ear'; b.dataset.id = o.id; b.innerHTML = o.html; cards.appendChild(b); return b; });
    // Rösten läser frågan de två första gångerna per sort i en strid, och alltid på ett möt-kort. Sedan kommer tonerna.
    const key = task.said || task.prompt, read = task.meet || (this.said[key] = (this.said[key] || 0) + 1) <= 2;
    // Lyssna först: korten är låsta (klassen wait) tills tonerna har hörts en gång. onOpen körs när de öppnas.
    let onOpen = null;
    const play = (slow, first) => {
      this.stop(); els.forEach((e) => e.classList.remove('playing'));
      const k = slow ? 1.6 : 1, gap = (task.gap || 0) * k, dur = (task.dur || 0.7) * k, lead = first && read ? say(key) + 0.15 : 0;
      const total = lead + (task.len ? task.len(k) : (task.notes.length - 1) * gap + dur);
      this.later(() => { this.sound(task, slow, els); speak.classList.add('sounding'); }, lead);
      this.later(() => speak.classList.remove('sounding'), total);
      // Korten öppnas strax efter att sista tonen har börjat. När korten själva låter (sing) först när alla har låtit klart.
      if (!task.pads) this.later(() => { cards.classList.remove('wait'); if (onOpen) { const f = onOpen; onOpen = null; f(); } }, task.sing ? total : task.len ? total - 0.25 : lead + (task.notes.length - 1) * gap + Math.min(0.3, dur));
      this.busyUntil = performance.now() + total * 1000; return total;
    };
    speak.style.visibility = 'visible'; speak.classList.remove('sounding');
    speak.querySelector('.again').onclick = () => { if (!task.done) play(false, false); };
    speak.querySelector('.slow').onclick = () => { if (!task.done) play(true, false); };
    const total = play(false, true);
    const finish = (res) => { task.done = true; speak.classList.remove('sounding'); cb(res); };
    const locked = () => task.done || cards.classList.contains('wait');

    if (task.pads) return this.renderEcho(task, els, total, play, finish, cards, speak);
    if (task.meet) {
      // Möt-kortet: lyssna, sedan blinkar rätt kort och ett tryck ger ett gratis slag. Kortet låter en gång till när man trycker.
      const target = els.find((e) => e.dataset.id === task.answer), others = els.filter((e) => e !== target);
      others.forEach((e) => e.classList.add('still')); this.facit = target;
      onOpen = () => target.classList.add('tapme');
      target.onclick = () => { if (locked()) return; target.classList.remove('tapme'); target.classList.add('right'); this.state.seen[task.type] = 1; this.save(); if (task.type !== 'highest') { this.stop(); this.busyUntil = performance.now() + this.sound(task, false, null) * 1000; } finish({ meet: true }); };
      return;
    }
    for (const b of els) b.onclick = () => {
      if (locked()) return;
      const right = b.dataset.id === task.answer; b.classList.add(right ? 'right' : 'wrong');
      if (!right) {                                              // visa det rätta och låt tonerna höras en gång till
        const good = els.find((e) => e.dataset.id === task.answer); if (good) { good.classList.add('right'); this.facit = good; }
        this.stop(); this.busyUntil = performance.now() + (0.5 + this.sound(task, true, task.sing ? els : null)) * 1000;
      }
      // En sort kan låta något efter ett rätt svar (task.efter svarar med sekunderna), till exempel instrumentet som just pekades ut.
      else if (task.efter) { this.stop(); this.busyUntil = performance.now() + task.efter(this) * 1000; }
      this.record(task, right); finish({ right });
    };
  }

  // En sort från en annan modul ritar sig själv på ytan (ui.el) och säger till med ui.finish när barnet har svarat.
  // Här sköts det som är lika för alla: rubriken, rösten, lyssna-knapparna, bokföringen och svaret till striden.
  renderCustom(X, task, quizEl, wordEl, cb) {
    A.prepare((task.notes || []).filter(Number.isFinite).map((m) => ['keys', m]));
    const cards = quizEl.querySelector('.cards'), speak = quizEl.querySelector('.speak'), quiz = this;
    cards.className = `cards yta yta-${task.type}`; cards.innerHTML = '';
    titel(wordEl, task.prompt); wordEl.className = 'word mq' + (wordEl.textContent.length > 34 ? ' lang' : '');
    const key = task.said || task.prompt, read = task.meet || (this.said[key] = (this.said[key] || 0) + 1) <= 2;
    speak.style.visibility = 'visible'; speak.classList.remove('sounding'); speak.querySelector('.again').onclick = speak.querySelector('.slow').onclick = null;
    const ui = {
      el: cards, speak, word: wordEl, quiz, T,
      lead: read ? say(key) + 0.15 : 0,                            // så många sekunder läser rösten frågan: börja spela efter det
      listen(fn) { speak.querySelector('.again').onclick = () => { if (!task.done) fn(false); }; speak.querySelector('.slow').onclick = () => { if (!task.done) fn(true); }; },
      noListen() { speak.style.visibility = 'hidden'; },
      sounding(sec) { speak.classList.toggle('sounding', sec > 0); if (sec > 0) quiz.later(() => speak.classList.remove('sounding'), sec); },     // sounding(0) släcker direkt
      slip() { if (quiz.onSlip) quiz.onSlip(task); },
      // En taktuppgift talar om sin puls (slag per minut och starttid på ljudklockan), så att striden kan följa den. pulse(0) = ingen puls.
      pulse(bpm, start = 0) { quiz.pulsNr = (quiz.pulsNr || 0) + 1; if (quiz.onPulse) quiz.onPulse(bpm, start); },
      progress(p) { if (quiz.onProgress) quiz.onProgress(Math.max(0, Math.min(1, p))); },     // hur långt barnet har kommit i en lång uppgift (0 till 1)
      // res: { right: true|false } eller { meet: true }. busy = sekunder som ljud fortsätter efter svaret (striden väntar så länge).
      finish(res, busy = 0) {
        if (task.done) return; task.done = true; speak.classList.remove('sounding');
        // Pulsen släcks när ljudet efter svaret har tystnat (busy), om inte en ny uppgift har satt en ny puls.
        if (quiz.onPulse) { const nr = (quiz.pulsNr = (quiz.pulsNr || 0) + 1); setTimeout(() => { if (quiz.pulsNr === nr && quiz.onPulse) quiz.onPulse(0, 0); }, Math.max(0, busy || 0) * 1000); }
        quiz.busyUntil = Math.max(quiz.busyUntil, performance.now() + busy * 1000);
        if (res.part != null) task.part = res.part;               // andel rätt vid fel i en uppgift med flera delar (striden slår då mjukare)
        if (res.meet) { quiz.state.seen[task.type] = 1; quiz.state.seen[task.type + '@' + task.step] = 1; quiz.save(); cb({ meet: true }); }
        else { quiz.record(task, !!res.right); cb({ right: !!res.right }); }
      },
    };
    this.busyUntil = performance.now() + ui.lead * 1000;
    X.render(task, ui);
  }

  // Härma: plattorna spelar, sedan trycker barnet i samma ordning. Första felet är gratis (lyssna igen), det andra är fel svar.
  renderEcho(task, els, total, play, finish, cards, speak) {
    let at = 0, open = false, slips = 0;
    const openUp = (after) => { open = false; cards.classList.add('wait'); this.later(() => { open = true; at = 0; cards.classList.remove('wait'); els[task.seq[0]].classList.add('tapme'); }, after); };       // första plattan är alltid utpekad
    openUp(total + 0.1);
    // Lyssna igen: play släcker alla väntande tider, också den som öppnar plattorna. Därför läggs öppningen om här.
    // Annars låser ett tryck på högtalaren under första uppspelningen plattorna för gott. Barnet börjar om från första plattan.
    const igen = (slow) => { if (task.done) return; els.forEach((e) => e.classList.remove('tapme')); openUp(play(slow, false) + 0.1); };
    speak.querySelector('.again').onclick = () => igen(false); speak.querySelector('.slow').onclick = () => igen(true);
    els.forEach((b, i) => {
      b.onclick = () => {
        if (task.done || !open) return;
        A.note('keys', PADS[i], { dur: 0.5, vel: 0.9 });
        b.classList.add('playing'); setTimeout(() => b.classList.remove('playing'), 220);
        if (i === task.seq[at]) {
          els.forEach((e) => e.classList.remove('tapme')); if (task.guide && at + 1 < task.seq.length) els[task.seq[at + 1]].classList.add('tapme');
          if (++at < task.seq.length) return;
          open = false; els.forEach((e) => e.classList.add('right'));
          if (task.meet) { this.state.seen.echo = 1; this.save(); return finish({ meet: true }); }
          this.record(task, true); return finish({ right: true });
        }
        if (task.guide) return;                                    // på möt-kortet kostar ett feltryck ingenting
        b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 500); slips++;
        els.forEach((e) => e.classList.remove('tapme'));
        if (slips === 1) { if (this.onSlip) this.onSlip(task); task.light = true; openUp(0.7 + play(true, false)); return; }      // en gång till, långsamt och med ljus
        open = false; this.stop(); task.light = true; this.busyUntil = performance.now() + (0.5 + this.sound(task, true, els)) * 1000;
        this.record(task, false); finish({ right: false });
      };
    });
  }

  // Lägg i ordning (Jesper 2027-01-01): tonerna ligger som bitar i ett fack. Ett tryck på en bit låter och väljer den, ett tryck
  // på en tom plats lägger den där, och man kan också dra biten dit. Inget tryck kan bli fel: barnet lyssnar på sin rad med ▶ så
  // många gånger det vill, flyttar om, och trycker ✓ när tonerna ligger från mörkast till ljusast. Först då rättas raden.
  // Första felet är gratis med tre toner eller fler (raden hörs långsamt och går att ändra), det andra är fel svar och facit visas.
  // Med två toner är första felet fel svar, annars räcker det att gissa. Samma uppgift växer från två toner till fem.
  renderOrdna(task, quizEl, wordEl, cb) {
    A.prepare(task.notes.map((m) => ['keys', m]));
    const cards = quizEl.querySelector('.cards'), speak = quizEl.querySelector('.speak'), n = task.notes.length, rank = task.rank;
    cards.className = `cards yta ordna n${n}`; cards.innerHTML = '';
    titel(wordEl, task.prompt); wordEl.className = 'word mq' + (wordEl.textContent.length > 34 ? ' lang' : '');
    const key = task.said || task.prompt, read = task.meet || (this.said[key] = (this.said[key] || 0) + 1) <= 2, lead = read ? say(key) + 0.15 : 0;
    const mk = (tag, cls, html, i) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html || ''; i.appendChild(e); return e; };
    const radEl = mk('div', 'or-rad', '', cards), fack = mk('div', 'or-fack', '', cards);
    const spela = mk('button', 'or-knapp or-spela', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>', radEl);
    mk('span', 'or-ande', svg(ball(50, 0, 13, 40), '', '22 14 56 52') + `<b>${T('k_mork')}</b>`, radEl);
    const platser = rank.map((_, k) => { const p = mk('div', 'or-plats', `<span class="or-skugga">${PIC.step(n > 1 ? k / (n - 1) : 0)}</span>`, radEl); p.dataset.k = k; return p; });
    mk('span', 'or-ande', svg(ball(50, 1, 9, 40), '', '22 14 56 52') + `<b>${T('k_ljus')}</b>`, radEl);
    const klar = mk('button', 'or-knapp or-klar', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', radEl);
    const hem = task.notes.map(() => mk('div', 'or-hem', '', fack));
    const bitar = task.notes.map((_, i) => { const b = mk('button', 'or-bit', PIC.box[i % PIC.box.length], hem[i]); b.dataset.id = i; return b; });
    let rad = rank.map(() => null), hand = null, slips = 0;          // rad[k] = biten på plats k, hand = den valda biten
    // På möt-kortet pekas ett tryck i taget ut: den mörkaste biten, dess plats, nästa bit, och sist ✓. Bara det utpekade flyttar något.
    const framme = () => { let k = 0; while (k < n && rad[k] === rank[k]) k++; return k; };
    const far = (i, k) => !task.guide || (k === framme() && i === rank[k]);
    const rita = () => {
      bitar.forEach((b, i) => { const k = rad.indexOf(i), till = k < 0 ? hem[i] : platser[k]; if (b.parentNode !== till) till.appendChild(b); b.classList.toggle('vald', hand === i && !task.done); });
      platser.forEach((p, k) => p.classList.toggle('tar', hand !== null && rad[k] === null && !task.done && far(hand, k)));
      klar.classList.toggle('still', rad.includes(null)); spela.classList.toggle('still', rad.every((x) => x === null));
      [...bitar, ...platser, klar].forEach((e) => e.classList.remove('tapme'));
      if (task.guide && !task.done) { const k = framme(); (k >= n ? klar : hand === rank[k] ? platser[k] : bitar[rank[k]]).classList.add('tapme'); }
    };
    const slack = () => { bitar.forEach((b) => b.classList.remove('playing')); speak.classList.remove('sounding'); };
    // Lägger bit i på plats k (k = -1: tillbaka i facket). Ligger en annan bit där byter de plats.
    const lagg = (i, k) => {
      const fran = rad.indexOf(i), annan = k < 0 ? null : rad[k]; if (fran === k) return;
      if (fran >= 0) rad[fran] = null; if (k >= 0) rad[k] = i; if (annan !== null && annan !== i && fran >= 0) rad[fran] = annan;
    };
    // Spelar bitarna i den ordning de ligger, från vänster. Biten som låter visar det (konen slår).
    const spelaFoljd = (foljd, slow, tyst) => {
      if (tyst) { this.stop(); slack(); } if (!foljd.length) return 0;
      const gap = slow ? 0.95 : 0.6, dur = gap * 1.15; A.warm('keys', foljd.map((i) => task.notes[i])); const t0 = A.now() + 0.06;
      foljd.forEach((i, j) => { A.note('keys', task.notes[i], { when: t0 + j * gap, dur, vel: 0.85 }); vid(this, () => bitar[i].classList.add('playing'), 0.06 + j * gap); vid(this, () => bitar[i].classList.remove('playing'), 0.06 + j * gap + gap * 0.8); });
      const total = (foljd.length - 1) * gap + dur; speak.classList.add('sounding'); this.later(() => speak.classList.remove('sounding'), total); return total;
    };
    const minRad = () => { const lagda = rad.filter((x) => x !== null); return lagda.length ? lagda : bitar.map((_, i) => i); };        // inget lagt än: bitarna i facket
    const trappa = (wait, gap) => {                                  // facit: tonerna från mörkast till ljusast
      this.later(() => { A.warm('keys', task.notes); const t0 = A.now() + 0.05; rank.forEach((c, k) => A.note('keys', task.notes[c], { when: t0 + k * gap, dur: gap * 1.4, vel: 0.85 })); }, wait);
      rank.forEach((c, k) => { vid(this, () => bitar[c].classList.add('playing'), wait + 0.05 + k * gap); vid(this, () => bitar[c].classList.remove('playing'), wait + 0.05 + k * gap + gap * 0.8); });
      return wait + (n - 1) * gap + gap * 1.4;
    };
    const finish = (res) => { task.done = true; speak.classList.remove('sounding'); rita(); cb(res); };
    const visaFacit = () => { rad = [...rank]; hand = null; rank.forEach((c, k) => { bitar[c].innerHTML = PIC.step(n > 1 ? k / (n - 1) : 0); bitar[c].classList.add('placed'); }); cards.classList.add('facit'); };
    const valj = (i) => {                                            // ett tryck på en bit: den låter och blir vald
      if (task.done) return; this.stop(); slack();
      A.note('keys', task.notes[i], { dur: 0.6, vel: 0.9 }); bitar[i].classList.add('playing'); this.later(() => bitar[i].classList.remove('playing'), 0.45);
      if (!task.guide || i === rank[framme()]) hand = i; rita();
    };
    bitar.forEach((b, i) => {
      let d = null;
      b.onpointerdown = (e) => { if (task.done) return; d = { x: e.clientX, y: e.clientY, drar: false }; try { b.setPointerCapture(e.pointerId); } catch { /* går bra utan */ } valj(i); };
      b.onpointermove = (e) => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.drar && Math.hypot(dx, dy) < 14) return; d.drar = true; b.classList.add('dras'); b.style.transform = `translate(${dx}px, ${dy}px)`; };
      b.onpointerup = b.onpointercancel = (e) => {
        if (!d) return; const drog = d.drar; d = null; b.classList.remove('dras'); b.style.transform = ''; if (!drog || e.type === 'pointercancel' || task.done) return;
        // Släppt: närmaste plats om fingret är på raden, facket om det är där, annars ligger biten kvar.
        const x = e.clientX, y = e.clientY, inne = (r) => x >= r.left && x <= r.right && y >= r.top - 12 && y <= r.bottom + 12, R = radEl.getBoundingClientRect();
        let k = null;
        if (inne(R)) { let bast = 1e9; platser.forEach((p, j) => { const r = p.getBoundingClientRect(), a = Math.abs(x - (r.left + r.right) / 2); if (a < bast && a < r.width * 0.9) { bast = a; k = j; } }); }
        else if (inne(fack.getBoundingClientRect())) k = -1;
        if (k === null || (k >= 0 && !far(i, k)) || (k < 0 && task.guide)) return;
        lagg(i, k); hand = null; rita();
      };
      b.onclick = (e) => { e.stopPropagation(); if (e.detail === 0) valj(i); };        // fingret räknades när det landade. Ett click utan finger (robot, tangentbord) väljer
    });
    platser.forEach((p, k) => { p.onclick = () => { if (task.done || hand === null || rad[k] !== null || !far(hand, k)) return; lagg(hand, k); hand = null; rita(); }; });
    fack.onclick = () => { if (task.done || task.guide || hand === null || rad.indexOf(hand) < 0) return; lagg(hand, -1); hand = null; rita(); };      // en vald bit på raden går att lägga tillbaka
    spela.onclick = () => { if (!task.done) spelaFoljd(rad.filter((x) => x !== null), false, true); };
    speak.style.visibility = 'visible'; speak.classList.remove('sounding');
    speak.querySelector('.again').onclick = () => { if (!task.done) spelaFoljd(minRad(), false, true); };
    speak.querySelector('.slow').onclick = () => { if (!task.done) spelaFoljd(minRad(), true, true); };
    klar.onclick = () => {
      if (task.done || rad.includes(null)) return; this.stop(); slack();
      const ratt = rad.filter((c, k) => c === rank[k]).length;
      if (ratt === n) {
        visaFacit(); this.busyUntil = performance.now() + trappa(0.35, 0.24) * 1000;
        if (task.meet) { this.state.seen.order = 1; this.save(); return finish({ meet: true }); }
        this.record(task, true); return finish({ right: true });
      }
      if (task.guide) return;
      if (!slips++ && n > 2) {                                       // en gång till: raden hörs långsamt som den ligger, och går att ändra
        if (this.onSlip) this.onSlip(task); cards.classList.add('skaka'); setTimeout(() => cards.classList.remove('skaka'), 500);
        hand = null; rita(); this.later(() => spelaFoljd(rad, true, false), 0.5); return;
      }
      task.part = ratt / n; visaFacit(); this.busyUntil = performance.now() + trappa(0.7, 0.5) * 1000;
      this.record(task, false); finish({ right: false });
    };
    // Provrobotarna (provsidan och staden) löser uppgiften med task.auto: bitarna läggs i rätt ordning och ✓ trycks.
    task.auto = () => { if (task.done) return; rad = rank.map(() => null); hand = null; rita(); rank.forEach((c, k) => { if (rad[k] !== c) { bitar[c].click(); platser[k].click(); } }); klar.click(); };
    rita();
    // Först läser rösten frågan, sedan hörs bitarna en gång som de ligger i facket. Ett tryck avbryter, ingenting är låst.
    this.later(() => spelaFoljd(bitar.map((_, i) => i), false, false), lead);
    this.busyUntil = performance.now() + lead * 1000;
  }
}
// Tonerna som en bana kan behöva, räknade fram i förväg i lugn takt (en ton i taget med paus emellan), så att frågorna
// inte hackar. De vanligaste först. Anropas från skalet när ljudet är på; ett nytt anrop avbryter det förra.
const RANGE = { hilo: [[36, 55], [70, 91]], count: [[60, 76]], riktning: [[43, 76]], same: [[45, 81]], highest: [[55, 78]], kontur: [[57, 78]], order: [[52, 84]], echo: [[60, 67]] };
let warmRun = 0;
export async function prewarm(types, pause = 120) {
  loadVoice();
  const run = ++warmRun, set = new Set([60, 64, 67, 62, 69, 72, 74, 76]);
  for (const t of types) for (const [a, b] of RANGE[t] || (SORTS[t] && SORTS[t].range) || []) for (let m = a; m <= b; m++) set.add(m);
  for (const m of [...set].sort((x, y) => Math.abs(x - 64) - Math.abs(y - 64))) {
    if (run !== warmRun) return;
    if (A.warmed('keys', m)) continue;
    await new Promise((r) => setTimeout(r, pause)); await A.prepare([['keys', m]]);
  }
}
// Det som visas första gången en sort kommer: ett eller två kort som bara ska tryckas på.
const MEETS = { hilo: ['hi', 'lo'], riktning: ['up', 'down'], same: ['same', 'diff'], highest: ['highest'], kontur: ['berg', 'dal'], order: ['order'], echo: ['echo'] };
// ---------- Örats tråd ----------
// Trappan för tonhöjd: först stora skillnader, sedan mindre och mindre. En ny sak i taget. mot = ett möt-kort.
// Ombyggd 2027-01-01 efter Jespers besked: det lätta (samma eller olika) går fort ner till halvt tonsteg och kvartston, lägg i
// ordning är en uppgift där man placerar toner och växer tidigt till fyra och fem, och den gamla extratråden Skärpning (mindre än
// ett halvt tonsteg) ligger nu sist i samma trappa. Åttondelstonen väntar så länge det går. Ordningen här är ordningen i världarna
// (stad/plan.js): steg 1 till 20 är värld 1.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'ora', namn: 'Öra: tonhöjd', om: 'Höra skillnad på toner och lägga dem i ordning, från en hel oktav ner till mindre än ett halvt tonsteg.', steg: [
  // Orden: ljus och mörk, upp och ner, samma och olika
  R('hilo', 0, 'En ljus ton hörs. Tryck på kulan.', 'en ton kan vara ljus', 5, 'hi'), R('hilo', 0, 'En mörk ton hörs. Tryck på kulan.', 'en ton kan vara mörk', 5, 'lo'),
  R('hilo', 0, 'En ton hörs. Ljus eller mörk? Tonerna ligger mycket långt isär.'),
  R('count', 0, 'En, två eller tre toner hörs efter varandra. Hur många?', 'räkna toner'),
  R('hilo', 1, 'Ljus eller mörk? Lite närmare mitten.'),
  R('riktning', 0, 'En mörk ton och sedan en ljus. Tryck på pilen upp.', 'toner kan gå upp', 5, 'up'), R('riktning', 0, 'En ljus ton och sedan en mörk. Tryck på pilen ner.', 'toner kan gå ner', 5, 'down'),
  R('riktning', 0, 'Två toner mycket långt isär. Från mörkt till ljust, eller från ljust till mörkt?'),
  R('count', 1, 'Två till fyra toner, lite snabbare. Hur många?'),
  R('hilo', 2, 'Ljus eller mörk? Nära mitten.'),
  R('riktning', 1, 'Två toner en oktav isär. Upp eller ner?'),
  R('same', 0, 'Samma ton två gånger. Tryck på kortet.', 'två toner kan vara samma', 5, 'same'), R('same', 0, 'Två olika toner. Tryck på kortet.', 'två toner kan vara olika', 5, 'diff'),
  R('same', 0, 'Två toner. Samma eller olika? Olika betyder en hel oktav.'),
  R('same', 1, 'Samma eller olika? Olika betyder ett helt tonsteg.'),
  // Lägg i ordning: först två toner, sedan fler och fler med gott om rum emellan
  R('order', -3, 'Två toner ligger i facket. Lägg dem på raden med hjälp, den mörka först. Tryck på ✓.', 'lägga toner i ordning', 5, 'order'),
  R('order', -3, 'Två toner mycket långt isär, mer än en oktav. Lägg den mörka först. Lyssna på raden med ▶ och tryck ✓ när den är klar.', '', 5),
  R('order', -2, 'Två toner lite närmare varandra, ungefär en kvint. Lägg dem från mörkast till ljusast.', '', 5),
  R('order', -1, 'Tre toner mycket långt isär. Lägg dem från mörkast till ljusast.', 'tre toner att lägga i ordning', 5),
  R('order', 0, 'Tre toner, en kvart eller kvint emellan. Från mörkast till ljusast.', '', 5),
  R('same', 2, 'Samma eller olika? Olika betyder ett halvt tonsteg.', 'minsta steget på pianot', 6),
  R('riktning', 2, 'Fyra toner med stora steg. Går de upp eller ner?', 'fler än två toner'),
  R('highest', 0, 'Två högtalare låter i tur och ordning. Den som blinkar lät ljusast.', 'jämföra två toner', 5, 'highest'),
  R('highest', 0, 'Två högtalare, en kvint isär. Vilken lät ljusast?'),
  R('order', 1, 'Tre toner lite närmare varandra, en ters emellan.', 'tre toner närmare varandra', 5),
  R('count', 2, 'Tre till fem toner. Hur många?', 'fler toner att räkna', 6),
  R('riktning', 3, 'Tre toner bredvid varandra. Upp eller ner?', 'små steg i stället för hopp'),
  R('echo', 0, 'Två plattor spelar. Tryck på dem i samma ordning, med hjälp.', 'härma toner', 5, 'echo'),
  R('echo', 0, 'Två toner på plattorna. Härma dem. Plattorna lyser.', '', 5),
  R('order', 2, 'Tre toner nära varandra, två eller tre halva tonsteg emellan.', '', 6),
  R('same', 3, 'Samma eller olika? Olika betyder en kvartston, mindre än pianots minsta steg.', 'mindre än pianots minsta steg', 7),
  // Avstånden krymper
  R('highest', 1, 'Vilken lät ljusast? Ett helt tonsteg isär.', '', 6),
  R('echo', 1, 'Tre toner på plattorna. Plattorna lyser.', '', 6),
  R('riktning', 4, 'Bara två toner, en ters isär. Upp eller ner?'),
  R('count', 3, 'Tre till sex toner. Hur många?', 'upp till sex toner', 6),
  R('order', 3, 'Fyra toner att lägga i ordning, en ters eller kvart emellan.', 'fyra toner', 6),
  R('highest', 2, 'Tre högtalare, en ters isär. Vilken lät ljusast?', 'tre toner att jämföra', 6),
  R('order', 4, 'Fem toner att lägga i ordning, en ters eller kvart emellan.', 'fem toner', 7),
  R('kontur', 0, 'Tre toner går upp och sedan ner, som ett berg. Tryck på bilden.', 'tre toner har en form', 6, 'berg'), R('kontur', 0, 'Tre toner går ner och sedan upp, som en dal. Tryck på bilden.', '', 6, 'dal'),
  R('kontur', 0, 'Tre toner. Berg eller dal? Stora hopp.', '', 6),
  R('echo', 2, 'Tre toner. Bara den första plattan lyser, resten måste höras.', 'härma utan att se', 6),
  R('riktning', 5, 'Två toner bredvid varandra (ett eller ett halvt tonsteg). Upp eller ner?', '', 6),
  R('kontur', 1, 'Tre toner. Berg, dal, trappa upp eller trappa ner?', 'fyra former att välja bland', 6),
  R('order', 5, 'Fyra toner bredvid varandra, ett helt eller ett halvt tonsteg emellan.', 'toner bredvid varandra', 7),
  R('count', 4, 'Tre till sex toner, snabbt, och samma ton kan komma två gånger. Hur många?', '', 7),
  R('highest', 3, 'Vilken lät ljusast? Ett halvt tonsteg isär.', '', 7),
  R('kontur', 2, 'Vilken form? Tonerna ligger en ters isär.', '', 6),
  R('echo', 3, 'Fyra toner. Plattorna lyser.', 'fyra toner att hålla i huvudet', 7),
  // Mindre än pianots minsta steg
  R('riktning', 6, 'Två toner en kvartston isär. Upp eller ner?', '', 8),
  R('order', 6, 'Fem toner bredvid varandra, ett helt eller ett halvt tonsteg emellan.', '', 7),
  R('kontur', 3, 'Vilken form? Tonerna ligger ett helt tonsteg isär.', '', 7),
  R('highest', 4, 'Vilken lät ljusast? En kvartston.', '', 8),
  R('echo', 4, 'Fyra toner. Bara den första plattan lyser.', '', 8),
  R('order', 7, 'Tre toner med en kvartston emellan. Från mörkast till ljusast.', '', 8),
  R('same', 4, 'Samma eller olika? Olika betyder en åttondels ton.', 'det minsta avståndet', 8),
  R('kontur', 4, 'Vilken form? Tonerna ligger ett halvt tonsteg isär.', '', 8),
  R('riktning', 7, 'Två toner en åttondels ton isär. Upp eller ner?', '', 8),
  R('highest', 5, 'Vilken lät ljusast? En åttondels ton.', '', 8),
  R('order', 8, 'Tre toner med en åttondels ton emellan.', '', 8),
] });
export { EarQuiz as Quiz };
