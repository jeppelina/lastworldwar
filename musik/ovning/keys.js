// Klaviaturens tråd: hitta på tangenterna, lära sig tonernas namn (C, D, E, sedan F och G, sedan A och B) och använda
// örat på tangenterna. Sex sorter som ligger om lott i trappan:
//   svarta     de svarta sitter i grupper om två och tre (så hittar man sedan C)
//   hall       åt höger blir det ljusare, åt vänster mörkare, först med ögat och sedan med örat
//   hitta      en ton har ett namn och en plats: hitta den, med stöd som tas bort i steg
//   vilken     omvänt: en tangent lyser, vilken ton är det?
//   horhitta   gehör på tangenterna: en ton hörs efter starttonen, vilken tangent var det?
//   harmatang  härma en följd av toner på tangenterna
// Ytan är klaviaturen ur klav.js. Det som går att räkna på ligger i rena funktioner överst och provas i keys.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad, say } from './bas.js';
import { nameOf, isBlack, ballSvg, tap, el, addStyle, rnd, pick, INK } from './ton.js';
import { keyboard } from './klav.js';
import { vid as visaVid } from './klocka.js';
addStyle(new URL('./keys.css', import.meta.url));

// ---------- Det som går att räkna på ----------
export const TON = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
// Två bitar av klaviaturen där alla grupper av svarta är hela: C till E (två, tre, två) och F till B (tre, två, tre).
// Tio och elva vita tangenter, så att de blir stora nog för små fingrar. OKT = en oktav, C8 = C till nästa C.
export const CE = [60, 76], FB = [53, 71], OKT = [60, 71], C8 = [60, 72];
export const vitaI = (lo, hi) => { const v = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) v.push(m); return v; };
export const allaMed = (namn, lo, hi) => vitaI(lo, hi).filter((m) => namn.includes(nameOf(m)));
// De svarta sitter i grupper om två (C#, D#) och tre (F#, G#, A#). Bara hela grupper räknas.
export function grupper(lo, hi) {
  const ut = []; let g = [];
  for (let m = lo; m <= hi; m++) if (isBlack(m)) { if (g.length && m - g[g.length - 1] > 2) { ut.push(g); g = []; } g.push(m); }
  if (g.length) ut.push(g);
  return ut.filter((x) => (x.length === 2 && nameOf(x[0]) === 'C#') || (x.length === 3 && nameOf(x[0]) === 'F#'));
}
// De svarta som visar var en ton bor: C, D och E vid de två, F, G, A och B vid de tre.
export const grannar = (namn, lo, hi) => grupper(lo, hi).filter((g) => g.length === ('CDE'.includes(namn) ? 2 : 3)).flat();
// Gruppen som ligger intill en viss tangent (tom om den inte är med på biten av klaviaturen).
export const granneTill = (m, lo, hi) => grupper(lo, hi).find((g) => g.some((x) => Math.abs(x - m) === 1)) || [];
// Samma svar ska inte komma två gånger i rad när det finns fler att välja bland.
const senast = {};
const inteSamma = (nyckel, xs) => { const pool = xs.length > 1 ? xs.filter((x) => x !== senast[nyckel]) : xs; return (senast[nyckel] = pick(pool)); };
const klamp = (xs, step) => xs[Math.max(0, Math.min(xs.length - 1, step | 0))];

// svarta: 0 en oktav (en grupp av varje), 1 fler tangenter som inte alltid börjar på C, 2 hitta alla grupper av sorten.
export function gorSvarta(step) {
  const n = pick([2, 3]);
  if (step <= 0) return { n, lo: OKT[0], hi: OKT[1], alla: false, prompt: 'q_svarta' + n, notes: [] };
  const [lo, hi] = step >= 2 ? (n === 2 ? CE : FB) : pick([CE, FB]);
  return { n, lo, hi, alla: step >= 2, prompt: 'q_svarta' + n + (step >= 2 ? 'a' : ''), notes: [] };
}
export const svartaRatt = (task, m) => grupper(task.lo, task.hi).some((g) => g.length === task.n && g.includes(m));

// hall: 0 tryck på en som är ljusare eller mörkare än den som lyser, 1 en ton till hörs utan ljus: åt vilket håll låg den?
export function gorHall(step) {
  const [lo, hi] = CE, v = vitaI(lo, hi), ref = v[rnd(3, 6)], dir = pick(['hoger', 'vanster']);
  if (step <= 0) return { ref, dir, lo, hi, prompt: dir === 'hoger' ? 'q_hall_l' : 'q_hall_m', notes: [ref] };
  const sida = (d) => v.filter((m) => (d === 'hoger' ? m > ref : m < ref) && Math.abs(m - ref) >= 5 && Math.abs(m - ref) <= 9);
  const target = pick(sida(dir).length ? sida(dir) : sida(dir === 'hoger' ? 'vanster' : 'hoger'));
  return { ref, target, dir: target > ref ? 'hoger' : 'vanster', lo, hi, prompt: 'q_hall_o', notes: [ref, target] };
}
// true = rätt sida, false = fel sida, null = tangenten som lyser (den får man trycka på för att höra den igen).
export const hallRatt = (task, m) => (m === task.ref ? null : (m > task.ref) === (task.dir === 'hoger'));

// hitta: en ny ton i taget. farg och bokst är de toner som har färgprick och bokstav på tangenten (stödet som tas bort).
export const HITTA = [
  { pool: 'C', farg: 'C', bokst: 'C', omr: [CE] },                                  // 0 C med prick och bokstav
  { pool: 'C', omr: [CE, FB] },                                                     // 1 C utan stöd
  { pool: 'CD', ny: 'D', farg: 'CD', bokst: 'CD', omr: [CE] },                      // 2 D kommer
  { pool: 'CDE', ny: 'E', farg: 'CDE', bokst: 'CDE', omr: [CE] },                   // 3 E kommer
  { pool: 'CDE', farg: 'CDE', omr: [CE] },                                          // 4 bara färg
  { pool: 'DE', bokst: 'C', omr: [CE] },                                            // 5 bara bokstaven C som fäste
  { pool: 'CDE', omr: [CE, FB] },                                                   // 6 inget stöd
  { pool: 'CDEF', ny: 'F', farg: 'F', bokst: 'F', omr: [CE, FB] },                  // 7 F kommer
  { pool: 'CDEFG', ny: 'G', farg: 'FG', bokst: 'G', omr: [CE, FB] },                // 8 G kommer, F har bara färgen kvar
  { pool: 'CDEFG', omr: [CE, FB] },                                                 // 9 inget stöd
  { pool: 'CDEFGA', ny: 'A', farg: 'A', bokst: 'A', omr: [CE, FB] },                // 10 A kommer
  { pool: 'CDEFGAB', ny: 'B', farg: 'AB', bokst: 'B', omr: [CE, FB] },              // 11 B kommer, A har bara färgen kvar
  { pool: 'CDEFGAB', omr: [CE, FB] },                                               // 12 alla sju utan stöd
];
export function gorHitta(step) {
  const S = klamp(HITTA, step), [lo, hi] = pick(S.omr);
  const answer = S.ny && Math.random() < 0.5 ? (senast.hitta = S.ny) : inteSamma('hitta', [...S.pool]);       // den nya tonen kommer oftare
  return { answer, farg: [...(S.farg || '')], bokst: [...(S.bokst || '')], lo, hi, prompt: 'q_hitta_' + answer.toLowerCase(), notes: allaMed([answer], lo, hi) };
}
export const hittaMot = (step) => { const ny = HITTA[step] && HITTA[step].ny; return ny ? 'kl_' + ny.toLowerCase() : null; };

// vilken: en tangent lyser, välj kulan med rätt namn. 0 med färgprickar, sedan utan, sedan fler toner.
export const VILKEN = [{ pool: 'CDE', farg: 'CDE', omr: [C8] }, { pool: 'CDE', omr: [C8] }, { pool: 'CDEFG', omr: [CE, FB] }, { pool: 'CDEFGAB', omr: [CE, FB] }];
export function gorVilken(step) {
  const S = klamp(VILKEN, step), [lo, hi] = pick(S.omr), answer = inteSamma('vilken', [...S.pool]), key = pick(allaMed([answer], lo, hi));
  return { key, answer, opts: [...S.pool], farg: [...(S.farg || '')], lo, hi, notes: [key] };
}

// horhitta: starttonen lyser och låter, sedan en ton till utan ljus. cands = tangenterna den kan vara.
// 0 två som ligger långt isär, 1 C, E, G, 2 C, D, E, 3 C till G, 4 C till G men starttonen är E eller G.
export function gorHor(step) {
  if (step <= 0) { const cands = [pick([62, 64]), pick([69, 71, 72])]; return { ref: 60, cands, answer: pick(cands), notes: [60, ...cands] }; }
  const cands = step === 1 ? [60, 64, 67] : step === 2 ? [60, 62, 64] : [60, 62, 64, 65, 67], ref = step >= 4 ? pick([64, 67]) : 60;
  return { ref, cands, answer: inteSamma('hor' + step, cands), notes: [...cands] };
}

// harmatang: n toner ur pool. ljus = alla tangenter lyser när följden spelas (annars bara den första).
// hopp = längsta språnget mellan två toner, räknat i tangenter i pool (när följden måste höras ska den vara sångbar).
const P3 = [60, 62, 64], P5 = [60, 62, 64, 65, 67];
export const HARMA = [{ n: 2, pool: P3, ljus: true }, { n: 3, pool: P3, ljus: true }, { n: 3, pool: P3 }, { n: 3, pool: P5, ljus: true }, { n: 3, pool: P5, hopp: 2 }, { n: 4, pool: P5, hopp: 2 }];
export function gorHarma(step) {
  const S = klamp(HARMA, step), L = S.pool.length; let i = rnd(0, L - 1); const seq = [S.pool[i]];
  while (seq.length < S.n) { let j; do j = rnd(0, L - 1); while (j === i || (S.hopp && Math.abs(j - i) > S.hopp)); i = j; seq.push(S.pool[i]); }
  return { seq, pool: S.pool, light: !!S.ljus, notes: [...seq] };
}

// ---------- Texter ----------
const NAMN = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
const per = (f) => Object.fromEntries(NAMN.map((n) => ['q_hitta_' + n, f(n.toUpperCase())]));
addText({
  sv: { q_svarta2: 'Hitta två svarta', q_svarta3: 'Hitta tre svarta', q_svarta2a: 'Hitta alla med två svarta', q_svarta3a: 'Hitta alla med tre svarta', m_kl_tva: 'Två svarta sitter ihop', m_kl_tre: 'Tre svarta sitter ihop',
    q_hall_l: 'Tryck på en ljusare', q_hall_m: 'Tryck på en mörkare', q_hall_o: 'Åt vilket håll gick tonen?', m_kl_hoger: 'Åt höger blir det ljusare', m_kl_vanster: 'Åt vänster blir det mörkare',
    ...per((n) => 'Hitta ' + n), m_kl_c: 'C bor till vänster om två svarta', m_kl_d: 'D bor mellan de två svarta', m_kl_e: 'E bor till höger om två svarta', m_kl_f: 'F bor till vänster om tre svarta', m_kl_g: 'G bor bland de tre svarta, närmast F', m_kl_a: 'A bor bland de tre svarta, bredvid G', m_kl_b: 'B bor till höger om tre svarta',
    q_vilken: 'Vilken ton lyser?', m_kl_vilken: 'Den som lyser heter C', q_horhitta: 'Vilken tangent var det?', m_kl_hor: 'Den som blinkar var det', q_harmatang: 'Härma på tangenterna', m_kl_harma: 'Tryck på samma tangenter' },
  en: { q_svarta2: 'Find two black keys', q_svarta3: 'Find three black keys', q_svarta2a: 'Find every group of two', q_svarta3a: 'Find every group of three', m_kl_tva: 'Two black keys together', m_kl_tre: 'Three black keys together',
    q_hall_l: 'Tap a higher one', q_hall_m: 'Tap a lower one', q_hall_o: 'Which way did the note go?', m_kl_hoger: 'To the right it gets higher', m_kl_vanster: 'To the left it gets lower',
    ...per((n) => 'Find ' + n), m_kl_c: 'C lives left of the two black keys', m_kl_d: 'D lives between the two black keys', m_kl_e: 'E lives right of the two black keys', m_kl_f: 'F lives left of the three black keys', m_kl_g: 'G lives among the three black keys, next to F', m_kl_a: 'A lives among the three black keys, next to G', m_kl_b: 'B lives right of the three black keys',
    q_vilken: 'Which note is lit?', m_kl_vilken: 'The lit key is called C', q_horhitta: 'Which key was it?', m_kl_hor: 'It was the one that blinks', q_harmatang: 'Copy on the keys', m_kl_harma: 'Tap the same keys' },
});

// ---------- Bilder på skylten ----------
// Skylten visar utan ord vad man letar efter. Ljus och mörk ton ser ut som i gehörsuppgifterna: liten gul kula högt, stor mörk kula lågt.
const kula = (y, r, fill) => `<circle cx="50" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/><circle cx="${50 - r * 0.32}" cy="${y - r * 0.34}" r="${r * 0.26}" fill="#fff" opacity=".75"/>`;
const skena = `<rect x="47.5" y="7" width="5" height="56" rx="2.5" fill="${INK}" opacity=".13"/>`;
const BILD = {
  ljus: `<svg class="ky-bild" viewBox="22 0 56 70" aria-hidden="true">${skena}${kula(16, 9, '#ffe25c')}</svg>`,
  mork: `<svg class="ky-bild" viewBox="22 0 56 70" aria-hidden="true">${skena}${kula(54, 14.5, '#4634a8')}</svg>`,
  // Tonen som gömmer sig: en grå kula med frågetecken.
  fraga: `<svg class="ky-bild" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#8a90b4" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="13.5" r="4.4" fill="#fff" opacity=".6"/><text x="20" y="28" text-anchor="middle" font-size="22" font-weight="900" font-family="system-ui, sans-serif" fill="#fff">?</text></svg>`,
  // En grupp svarta: n svarta tangenter mellan n + 1 vita.
  grupp: (n) => `<svg class="ky-grp" viewBox="0 0 ${(n + 1) * 18 + 4} 52" aria-hidden="true">${Array.from({ length: n + 1 }, (_, i) => `<rect x="${2 + i * 18}" y="2" width="18" height="48" rx="3" fill="#fbfbfe" stroke="${INK}" stroke-width="2"/>`).join('')}${Array.from({ length: n }, (_, i) => `<rect x="${14 + i * 18}" y="2" width="12" height="30" rx="2" fill="${INK}"/>`).join('')}</svg>`,
  prickar: (n) => `<span class="ky-prickar">${'<i></i>'.repeat(n)}</span>`,
};

// ---------- Det sorterna delar på ytan ----------
// Ytan: en skylt till vänster (om sorten har en) och klaviaturen. las är lyssna-först-låset: close() tonar ner och stänger,
// oppna() öppnar, nar(fn) kör fn när ytan är öppen (det testroboten väntar på). bild = tangenterna är bara en bild.
function yta(ui, task, { lo, hi, cls = '', skylt = '', onPress, bild = false }) {
  const rot = el('div', 'ky ' + cls), box = el('div', 'ky-klav'), sk = skylt ? el('div', 'ky-skylt', skylt) : null;
  const kb = keyboard({ lo, hi, onPress: (m, k) => { if (!task.done && onPress) onPress(m, k); } });
  if (sk) rot.appendChild(sk); box.appendChild(kb.el); rot.appendChild(box); ui.el.appendChild(rot);
  let open = true, ko = []; if (bild) kb.enable(false);
  const las = {
    get open() { return open; },
    close() { open = false; rot.classList.add('wait'); if (!bild) kb.enable(false); },
    oppna() { if (task.done) return; open = true; rot.classList.remove('wait'); if (!bild) kb.enable(true); const k = ko; ko = []; k.forEach((f) => f()); },
    nar(fn) { if (open) fn(); else ko.push(fn); },
  };
  return {
    rot, kb, sk, las,
    // Skylten studsar medan den gömda tonen låter.
    studsa(sek) { if (!sk) return; sk.classList.add('spelar'); ui.quiz.later(() => sk.classList.remove('spelar'), sek); },
    // Före en ny uppspelning: tysta det som låter och släck det som lyser.
    om() { ui.quiz.stop(); kb.clear('lyser', 'tapme'); if (sk) sk.classList.remove('spelar'); },
    // Svaret är givet: tangenterna svarar inte mer, men facit kan fortfarande lysa och låta.
    klar(res, busy = 0) { kb.enable(false); ui.finish(res, busy); },
  };
}
// Frågekulan sätter sig på tangenten där den gömda tonen låg (facit i hall och horhitta).
const visaGomd = (kb, m) => { const k = kb.key(m), p = k && k.querySelector('.plats'); if (p) p.innerHTML = BILD.fraga; };
// Spelar toner efter varandra och låter tangenterna följa med. lys(i, ton): true = tangenten blinkar medan tonen låter,
// en klass (till exempel 'ratt') = tangenten får klassen och behåller den, false = inget syns. vid(i, ton) körs när tonen börjar.
// Tonerna räknas fram först och läggs sedan på ljudklockan. Svarar med sekunderna tills allt har låtit klart.
function spela(ui, kb, toner, { gap = 0.6, dur = 0.55, lys = () => true, slow = false, wait = 0, vid = null } = {}) {
  const k = slow ? 1.6 : 1, g = gap * k, d = dur * k, tot = (toner.length - 1) * g + d, Q = ui.quiz;
  Q.later(() => { A.warm('keys', toner); const t0 = A.now() + 0.06; toner.forEach((m, i) => A.note('keys', m, { when: t0 + i * g, dur: d, vel: 0.85 })); ui.sounding(tot); }, wait);
  toner.forEach((m, i) => {
    const s = lys(i, m), t = wait + 0.06 + i * g;
    if (s === true) { visaVid(Q, () => kb.light(m), t); visaVid(Q, () => kb.light(m, false), t + (toner.length > 1 ? Math.min(d, g * 0.8) : d)); }
    else if (s) visaVid(Q, () => kb.mark(m, s), t);
    if (vid) visaVid(Q, () => vid(i, m), t);
  });
  return wait + tot;
}

// ---------- svarta: grupper om två och tre ----------
addSort('svarta', {
  label: 'Svarta tangenter: två och tre', max: 2, weight: 1, meets: ['kl_tva', 'kl_tre'], range: [[53, 76]],
  make: (step) => gorSvarta(step),
  meet(task, key) { const tre = key === 'kl_tre', [lo, hi] = tre ? FB : CE; Object.assign(task, { n: tre ? 3 : 2, lo, hi, alla: false, notes: grupper(lo, hi).filter((g) => g.length === (tre ? 3 : 2)).flat() }); },
  render(task, ui) {
    const gs = grupper(task.lo, task.hi), mal = gs.filter((g) => g.length === task.n), funna = new Set(); let slips = 0;
    const y = yta(ui, task, { lo: task.lo, hi: task.hi, cls: 'ky-svarta', skylt: BILD.grupp(task.n).repeat(task.alla ? mal.length : 1), onPress(m) {
      const g = gs.find((x) => x.includes(m)), ratt = !!g && g.length === task.n;
      if (task.meet) { if (ratt) { kb.clear('tapme'); g.forEach((x) => kb.mark(x, 'ratt')); y.klar({ meet: true }); } return; }      // på möt-kortet kostar ett feltryck ingenting
      if (ratt) {
        if (funna.has(g)) return;
        funna.add(g); g.forEach((x) => kb.mark(x, 'ratt')); if (task.alla) { y.sk.children[funna.size - 1].classList.add('klar'); ui.progress(funna.size / mal.length); }
        if (!task.alla || funna.size === mal.length) y.klar({ right: true });
        return;
      }
      kb.mark(m, 'fel');
      if (task.alla && !slips++) { ui.slip(); ui.quiz.later(() => { if (!task.done) kb.mark(m, 'fel', false); }, 0.5); return; }      // flera tryck: första felet är gratis
      const kvar = mal.filter((x) => !funna.has(x)).flat(); kvar.forEach((x) => kb.mark(x, 'ratt'));                 // facit: grupperna visas och hörs
      y.klar(task.alla ? { right: false, part: funna.size / mal.length } : { right: false }, spela(ui, kb, kvar, { gap: 0.3, dur: 0.45, lys: () => false, wait: 0.6 }));
    } }), kb = y.kb;
    // Träffytor: de svarta är smala, så hela gruppens bit av klaviaturen svarar och trycket går till närmaste svarta tangent.
    const v = vitaI(task.lo, task.hi), mitt = (m) => v.indexOf(m - 1) + 1;          // en svart tangents mitt, räknat i vita tangenters bredd
    for (const g of gs) {
      const z = el('div', 'ky-grupp'); z.style.left = `${((mitt(g[0]) - 0.5) * 100) / v.length}%`; z.style.width = `${(g.length * 100) / v.length}%`;
      tap(z, (e) => { const r = z.getBoundingClientRect(); kb.press(g[Math.max(0, Math.min(g.length - 1, Math.floor((((e.clientX || 0) - r.left) / (r.width || 1)) * g.length)))]); });
      kb.el.appendChild(z);
    }
    if (task.meet) {
      // Möt-kortet: grupperna lyser och låter i tur och ordning, sedan blinkar de och ett tryck på en av dem räcker.
      const visa = (slow, first) => {
        if (!first) y.om(); y.las.close();
        const tot = spela(ui, kb, mal.flat(), { gap: 0.36, dur: 0.45, slow, wait: first ? ui.lead : 0 });
        ui.quiz.later(() => { y.las.oppna(); mal.flat().forEach((m) => kb.mark(m, 'tapme')); }, tot + 0.1);
      };
      ui.listen((slow) => visa(slow, false)); visa(false, true);
    } else ui.noListen();
    task.auto = () => y.las.nar(() => (task.alla && !task.meet ? mal : [mal[0]]).forEach((g, i) => ui.quiz.later(() => kb.press(g[0]), i * 0.4)));
  },
});

// ---------- hall: ljusare åt höger, mörkare åt vänster ----------
addSort('hall', {
  label: 'Ljusare åt höger, mörkare åt vänster', max: 1, weight: 1, meets: ['kl_hoger', 'kl_vanster'], range: [[60, 76]],
  make: (step) => gorHall(step),
  meet(task, key) { const upp = key === 'kl_hoger', d = [60, 64, 67, 72, 76]; if (!upp) d.reverse(); Object.assign(task, { lo: CE[0], hi: CE[1], dir: upp ? 'hoger' : 'vanster', demo: d, ref: d[0], target: undefined, notes: d }); },
  render(task, ui) {
    const v = vitaI(task.lo, task.hi), gomd = task.target != null, sist = task.meet ? task.demo[task.demo.length - 1] : null;
    const y = yta(ui, task, { lo: task.lo, hi: task.hi, cls: 'ky-hall', skylt: gomd ? BILD.fraga : task.dir === 'hoger' ? BILD.ljus : BILD.mork, onPress(m) {
      if (task.meet) { if (m === sist) { kb.clear('tapme'); kb.mark(m, 'ratt'); y.klar({ meet: true }); } return; }
      const r = hallRatt(task, m); if (r === null) return;
      if (r) {
        kb.mark(m, 'ratt');
        // Med örat: rätt sida räcker, och sedan visas var tonen låg.
        return y.klar({ right: true }, gomd && m !== task.target ? spela(ui, kb, [task.target], { dur: 0.7, wait: 0.5, vid: () => visaGomd(kb, task.target) }) : 0);
      }
      kb.mark(m, 'fel');
      if (gomd) return y.klar({ right: false }, spela(ui, kb, [task.ref, task.target], { gap: 1, dur: 0.8, slow: true, wait: 0.7, lys: (i) => (i ? 'ratt' : false), vid: (i) => { if (i) visaGomd(kb, task.target); } }));
      // Facit: tre tangenter åt rätt håll lyser och låter, en i taget bort från den som lyser.
      const i0 = v.indexOf(task.ref), steg = [1, 2, 3].map((k) => v[i0 + (task.dir === 'hoger' ? k : -k)]).filter((x) => x != null);
      y.klar({ right: false }, spela(ui, kb, [task.ref, ...steg], { gap: 0.45, dur: 0.55, wait: 0.7, lys: (i) => (i ? 'ratt' : false) }));
    } }), kb = y.kb;
    const lyssna = (slow, first) => {
      if (!first) y.om(); const w = first ? ui.lead : 0, k = slow ? 1.6 : 1; if (first) y.las.close();
      if (task.meet) {
        y.las.close(); const tot = spela(ui, kb, task.demo, { gap: 0.45, dur: 0.55, slow, wait: w });
        ui.quiz.later(() => { y.las.oppna(); kb.mark(sist, 'tapme'); }, tot + 0.1); return;
      }
      ui.quiz.later(() => kb.light(task.ref), w + 0.06);                           // tangenten man jämför med lyser hela tiden
      spela(ui, kb, gomd ? [task.ref, task.target] : [task.ref], { gap: 1, dur: 0.8, slow, wait: w, lys: () => false, vid: (i) => { if (i === 1) y.studsa(0.8 * k); } });
      ui.quiz.later(() => y.las.oppna(), w + (gomd ? k + 0.4 : 0.4));
    };
    ui.listen((slow) => lyssna(slow, false)); lyssna(false, true);
    task.auto = () => y.las.nar(() => kb.press(task.meet ? sist : gomd ? task.target : v[v.indexOf(task.ref) + (task.dir === 'hoger' ? 2 : -2)]));
  },
});

// ---------- hitta: en ton har ett namn och en plats ----------
addSort('hitta', {
  label: 'Hitta tonen på tangenterna', max: HITTA.length - 1, weight: 1, meets: ['kl_c'], meetAt: hittaMot, range: [[53, 76]],
  make: (step) => gorHitta(step),
  meet(task, key) { const namn = key.slice(-1).toUpperCase(), [lo, hi] = 'CDE'.includes(namn) ? CE : FB; Object.assign(task, { answer: namn, farg: [], bokst: [], lo, hi, notes: allaMed([namn], lo, hi) }); },
  render(task, ui) {
    const { lo, hi } = task, mal = allaMed([task.answer], lo, hi), land = grannar(task.answer, lo, hi);
    const y = yta(ui, task, { lo, hi, cls: 'ky-hitta', skylt: ballSvg(mal[0]), onPress(m) {
      const ratt = nameOf(m) === task.answer;
      if (task.meet) { if (ratt) { kb.clear('tapme'); kb.mark(m, 'ratt'); y.klar({ meet: true }); } return; }
      if (ratt) { kb.ball(m).mark(m, 'ratt'); return y.klar({ right: true }); }
      // Facit: kulan sätter sig på alla rätta tangenter, de svarta som visar vägen lyser blått och tonen hörs.
      kb.mark(m, 'fel'); mal.forEach((x) => kb.ball(x).mark(x, 'ratt')); land.forEach((x) => kb.mark(x, 'landm'));
      y.klar({ right: false }, spela(ui, kb, [mal[0]], { dur: 0.7, lys: () => false, wait: 0.6 }));
    } }), kb = y.kb;
    kb.color(allaMed(task.farg, lo, hi)).names(allaMed(task.bokst, lo, hi));
    // Namnet ska höras varje gång, också när rösten inte läser hela frågan: det är namnet som övas.
    const sag = () => say('kl_n_' + task.answer.toLowerCase());
    if (task.meet) {
      mal.forEach((x) => kb.ball(x)); land.forEach((x) => kb.mark(x, 'landm'));
      const visa = (slow, first) => {
        if (!first) y.om(); y.las.close();
        const tot = spela(ui, kb, mal, { gap: 0.65, dur: 0.6, slow, wait: first ? ui.lead : 0 });
        ui.quiz.later(() => { y.las.oppna(); mal.forEach((m) => kb.mark(m, 'tapme')); }, tot + 0.1);
      };
      ui.listen((slow) => visa(slow, false)); visa(false, true);
    } else { ui.listen(sag); if (!ui.lead) sag(); }
    task.auto = () => y.las.nar(() => kb.press(pick(mal)));
  },
});

// ---------- vilken: en tangent lyser, vilken ton är det? ----------
addSort('vilken', {
  label: 'Vilken ton lyser?', max: VILKEN.length - 1, weight: 1, meets: ['kl_vilken'], range: [[53, 76]],
  make: (step) => gorVilken(step),
  meet(task) { Object.assign(task, { key: 60, answer: 'C', opts: ['C', 'D', 'E'], farg: ['C', 'D', 'E'], lo: C8[0], hi: C8[1], notes: [60] }); },
  render(task, ui) {
    const { lo, hi } = task, y = yta(ui, task, { lo, hi, cls: 'ky-vilken', bild: true }), kb = y.kb, val = el('div', 'ky-val'), knapp = {};
    kb.color(allaMed(task.farg, lo, hi));
    for (const n of task.opts) {
      const b = el('button', 'ky-kula', ballSvg(TON[n])); b.type = 'button'; knapp[n] = b; val.appendChild(b);
      tap(b, () => {
        if (task.done || !y.las.open) return; const ratt = n === task.answer;
        if (task.meet) { if (ratt) { b.classList.remove('tapme'); b.classList.add('ratt'); kb.ball(task.key); y.klar({ meet: true }); } return; }
        b.classList.add(ratt ? 'ratt' : 'fel'); kb.ball(task.key);                 // kulan sätter sig på tangenten
        if (ratt) return y.klar({ right: true });
        knapp[task.answer].classList.add('ratt'); granneTill(task.key, lo, hi).forEach((x) => kb.mark(x, 'landm'));
        y.klar({ right: false }, spela(ui, kb, [task.key], { dur: 0.7, lys: () => false, wait: 0.6 }));
      });
    }
    y.rot.appendChild(val);
    if (task.meet) for (const n of task.opts) if (n !== task.answer) knapp[n].classList.add('still');
    const lyssna = (slow, first) => {
      if (!first) y.om(); const w = first ? ui.lead : 0; if (first) y.las.close();
      ui.quiz.later(() => kb.light(task.key), w + 0.06);                           // tangenten lyser hela tiden
      spela(ui, kb, [task.key], { dur: 0.8, slow, wait: w, lys: () => false });
      ui.quiz.later(() => { y.las.oppna(); if (task.meet) knapp[task.answer].classList.add('tapme'); }, w + 0.4);
    };
    ui.listen((slow) => lyssna(slow, false)); lyssna(false, true);
    task.auto = () => y.las.nar(() => knapp[task.answer].click());
  },
});

// ---------- horhitta: gehör på tangenterna ----------
addSort('horhitta', {
  label: 'Hör och hitta tangenten', max: 4, weight: (step) => (step >= 3 ? 2 : 1), meets: ['kl_hor'], range: [[60, 72]],
  make: (step) => gorHor(step),
  meet(task) { Object.assign(task, { ref: 60, cands: [64, 72], answer: 72, notes: [60, 64, 72] }); },
  render(task, ui) {
    const y = yta(ui, task, { lo: C8[0], hi: C8[1], cls: 'ky-hor', skylt: BILD.fraga, onPress(m) {
      if (!task.cands.includes(m)) return;                                         // starttonen: den får man trycka på för att höra den igen
      if (task.meet) { if (m === task.answer) { kb.clear('tapme'); kb.mark(m, 'ratt'); y.klar({ meet: true }); } return; }
      if (m === task.answer) { kb.mark(m, 'ratt'); return y.klar({ right: true }); }
      // Facit: starttonen och den rätta tonen en gång till, långsamt, och nu lyser den rätta tangenten.
      kb.mark(m, 'fel'); y.klar({ right: false }, spela(ui, kb, [task.ref, task.answer], { gap: 1, dur: 0.8, slow: true, wait: 0.7, lys: (i) => (i ? 'ratt' : true), vid: (i) => { if (i && task.answer !== task.ref) visaGomd(kb, task.answer); } }));
    } }), kb = y.kb;
    for (let m = C8[0]; m <= C8[1]; m++) if (m !== task.ref && !task.cands.includes(m)) kb.mark(m, 'vila');      // bara de möjliga tangenterna är framme
    kb.ball(task.ref);                                                             // startpunkten syns alltid: kulan sitter på starttonen
    const lyssna = (slow, first) => {
      if (!first) y.om(); const w = first ? ui.lead : 0, k = slow ? 1.6 : 1; if (first) y.las.close();
      spela(ui, kb, [task.ref, task.answer], { gap: 1, dur: 0.8, slow, wait: w, lys: (i) => i === 0, vid: (i) => { if (i === 1) y.studsa(0.8 * k); } });
      ui.quiz.later(() => { y.las.oppna(); if (task.meet) kb.mark(task.answer, 'tapme'); }, w + k + 0.4);
    };
    ui.listen((slow) => lyssna(slow, false)); lyssna(false, true);
    task.auto = () => y.las.nar(() => kb.press(task.answer));
  },
});

// ---------- harmatang: härma på tangenterna ----------
// Som härmningen i ear.js: första tangenten lyser alltid och är utpekad, första felet är gratis (en gång till, långsamt
// och med ljus), det andra är fel svar och då visas och hörs hela följden.
addSort('harmatang', {
  label: 'Härma på tangenterna', max: HARMA.length - 1, weight: (step) => (step >= 1 ? 2 : 1), meets: ['kl_harma'], range: [[60, 67]],
  make: (step) => gorHarma(step),
  meet(task) { Object.assign(task, { seq: [60, 64], pool: P3, light: true, notes: [60, 64] }); },
  render(task, ui) {
    const n = task.seq.length; let at = 0, slips = 0, ljus = task.light;
    const prick = () => [...y.sk.querySelectorAll('i')].forEach((p, i) => p.classList.toggle('pa', i < at));       // skylten räknar tonerna
    const y = yta(ui, task, { lo: C8[0], hi: C8[1], cls: 'ky-harma', skylt: BILD.prickar(n), onPress(m) {
      if (m === task.seq[at]) {
        kb.clear('tapme').flash(m, 0.22); at++; prick(); ui.progress(at / n);
        if (at < n) { if (task.guide) kb.mark(task.seq[at], 'tapme'); return; }
        task.seq.forEach((x) => kb.mark(x, 'ratt')); return y.klar(task.meet ? { meet: true } : { right: true });
      }
      if (task.guide) return;                                                      // på möt-kortet kostar ett feltryck ingenting
      kb.clear('tapme').mark(m, 'fel'); ui.quiz.later(() => kb.mark(m, 'fel', false), 0.5); slips++;      // det röda går över, så att facit syns på samma tangent
      if (slips === 1) { ui.slip(); ljus = true; y.las.close(); ui.quiz.later(() => lyssna(true, false), 0.7); return; }
      y.klar({ right: false, part: at / n }, spela(ui, kb, task.seq, { gap: 0.62, dur: 0.55, slow: true, wait: 0.7 }));
    } }), kb = y.kb;
    for (let m = C8[0]; m <= C8[1]; m++) if (!task.pool.includes(m)) kb.mark(m, 'vila');
    const lyssna = (slow, first) => {
      if (!first) y.om(); y.las.close(); at = 0; prick(); ui.progress(0);
      const tot = spela(ui, kb, task.seq, { gap: 0.62, dur: 0.55, slow, wait: first ? ui.lead : 0, lys: (i) => ljus || i === 0 });
      ui.quiz.later(() => { y.las.oppna(); kb.mark(task.seq[0], 'tapme'); }, tot + 0.1);
    };
    ui.listen((slow) => lyssna(slow, false)); lyssna(false, true);
    task.auto = () => y.las.nar(() => task.seq.forEach((m, i) => ui.quiz.later(() => kb.press(m), i * 0.38)));
  },
});

// ---------- Klaviaturens tråd ----------
// Sorterna ligger om lott: aldrig mer än ett möt-kort och dess fråga av samma sort i rad. Öga, namn och öra turas om.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'klaviatur', namn: 'Klaviatur', om: 'Hitta på tangenterna, lära sig tonernas namn (C till B) och använda örat på klaviaturen.', steg: [
  R('svarta', 0, 'Två svarta som sitter ihop lyser och låter. Tryck på dem när de blinkar.', 'de svarta sitter två och två', 5, 'kl_tva'),
  R('svarta', 0, 'Tre svarta som sitter ihop lyser och låter. Tryck på dem när de blinkar.', 'eller tre och tre', 5, 'kl_tre'),
  R('svarta', 0, 'En oktav. Skylten visar två eller tre svarta. Tryck på den gruppen.'),
  R('hall', 0, 'Tangenterna lyser och låter åt höger, ljusare och ljusare. Tryck på den sista.', 'åt höger blir det ljusare', 5, 'kl_hoger'),
  R('hall', 0, 'Tangenterna lyser och låter åt vänster, mörkare och mörkare. Tryck på den sista.', 'åt vänster blir det mörkare', 5, 'kl_vanster'),
  R('hall', 0, 'En tangent lyser och låter. Tryck på en som är ljusare eller mörkare (skylten visar vilket).'),
  R('svarta', 1, 'Fler tangenter, och de börjar inte alltid på C. Hitta två eller tre svarta.'),
  R('hitta', 0, 'Alla C blinkar, till vänster om de två svarta. Tryck på ett C.', 'tonen C', 5, 'kl_c'),
  R('hitta', 0, 'Hitta C. Alla C har röd prick och bokstav.'),
  R('hall', 1, 'En tangent lyser och låter, sedan hörs en ton till utan ljus. Tryck på en tangent åt det hållet.', 'höra åt vilket håll tonen gick'),
  R('hitta', 1, 'Hitta C utan prick och bokstav, med hjälp av de två svarta.', 'hitta C med de svarta', 6),
  R('harmatang', 0, 'Två tangenter lyser och låter. Tryck på dem i samma ordning, med hjälp.', 'härma på tangenterna', 5, 'kl_harma'),
  R('harmatang', 0, 'Två toner bland C, D och E. Tangenterna lyser. Härma.'),
  R('svarta', 2, 'Hitta alla grupper med två svarta (eller alla med tre). Första felet är gratis.', 'hitta alla, inte bara en', 6),
  R('hitta', 2, 'Alla D blinkar, mitt emellan de två svarta. Tryck på ett D.', 'tonen D', 6, 'kl_d'),
  R('hitta', 2, 'Hitta C eller D. Båda har prick och bokstav.', '', 6),
  R('horhitta', 0, 'C lyser och låter, sedan en ton till. Tangenten som blinkar var den andra tonen. Tryck på den.', 'höra vilken tangent det var', 5, 'kl_hor'),
  R('horhitta', 0, 'C och sedan en ton till. Två tangenter är framme, en nära C och en långt bort. Vilken var det?'),
  R('hitta', 3, 'Alla E blinkar, till höger om de två svarta. Tryck på ett E.', 'tonen E', 6, 'kl_e'),
  R('hitta', 3, 'Hitta C, D eller E. Alla tre har prick och bokstav.', '', 6),
  R('harmatang', 1, 'Tre toner bland C, D och E. Tangenterna lyser.', 'tre toner', 6),
  R('hitta', 4, 'Hitta C, D eller E. Bara färgprickarna är kvar.', 'utan bokstav', 6),
  R('horhitta', 1, 'C och sedan en ton till: C, E eller G. Vilken tangent var det?', 'tre möjliga tangenter', 6),
  R('vilken', 0, 'Tangenten C lyser. Kulan med C blinkar. Tryck på den.', 'säga vad tangenten heter', 6, 'kl_vilken'),
  R('vilken', 0, 'En tangent lyser. Är det C, D eller E? Tangenterna har färgprick.', '', 6),
  R('hitta', 5, 'Hitta D eller E. Bara C har sin bokstav kvar.', 'utan färg', 7),
  R('harmatang', 2, 'Tre toner bland C, D och E. Bara den första tangenten lyser, resten måste höras.', 'härma utan att se', 7),
  R('hitta', 6, 'Hitta C, D eller E helt utan hjälp.', 'utan stöd', 7),
  R('vilken', 1, 'En tangent lyser. Är det C, D eller E? Ingen hjälp på tangenterna.', '', 7),
  R('horhitta', 2, 'C och sedan C, D eller E. Tonerna ligger bredvid varandra. Vilken tangent?', 'små steg', 7),
  R('hitta', 7, 'Alla F blinkar, till vänster om de tre svarta. Tryck på ett F.', 'tonen F', 7, 'kl_f'),
  R('hitta', 7, 'Hitta C, D, E eller F. Bara F har prick och bokstav.', '', 7),
  R('harmatang', 3, 'Tre toner bland C till G. Tangenterna lyser.', 'fem tangenter att härma på', 7),
  R('hitta', 8, 'Alla G blinkar, bland de tre svarta närmast F. Tryck på ett G.', 'tonen G', 7, 'kl_g'),
  R('hitta', 8, 'Hitta en ton bland C till G. G har prick och bokstav, F bara prick.', '', 7),
  R('horhitta', 3, 'C och sedan en ton bland C till G. Vilken tangent?', 'fem möjliga tangenter', 7),
  R('hitta', 9, 'Hitta en ton bland C till G helt utan hjälp.', '', 8),
  R('vilken', 2, 'En tangent lyser. Är det C, D, E, F eller G?', 'fem toner att välja bland', 8),
  R('harmatang', 4, 'Tre toner bland C till G som ligger nära varandra. Bara den första tangenten lyser.', '', 8),
  R('hitta', 10, 'Alla A blinkar, bland de tre svarta bredvid G. Tryck på ett A.', 'tonen A', 8, 'kl_a'),
  R('hitta', 10, 'Hitta en ton bland C till A. Bara A har prick och bokstav.', '', 8),
  R('horhitta', 4, 'Starttonen är E eller G i stället för C. Sedan en ton bland C till G. Vilken tangent?', 'börja på en annan ton än C', 8),
  R('hitta', 11, 'Alla B blinkar, till höger om de tre svarta. Tryck på ett B.', 'tonen B', 8, 'kl_b'),
  R('hitta', 11, 'Hitta en av de sju tonerna. B har prick och bokstav, A bara prick.', '', 8),
  R('harmatang', 5, 'Fyra toner bland C till G. Bara den första tangenten lyser.', 'fyra toner', 8),
  R('hitta', 12, 'Hitta en av de sju tonerna helt utan hjälp.', '', 8),
  R('vilken', 3, 'En tangent lyser. Vilken av de sju tonerna är det?', 'alla sju', 8),
] });
