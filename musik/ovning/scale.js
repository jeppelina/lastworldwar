// Skalornas tråd: trappan av toner. Från att gå uppför fem tangenter till att höra en ton som inte hör hemma, förstå små
// och stora steg, spela hela trappan, hitta på något eget på de svarta och höra skillnad på en glad och en ledsen trappa.
// Orden är barnens: en skala är en trappa, ett tonsteg är ett trappsteg. Ordet durskala slås fast på ett eget möt-kort (fe_dur)
// innan någon ton "inte hör hemma": den hör inte hemma i just durskalan, den låter inte fel (Jesper 2027-01-01).
//   trappa      gå uppför och nerför trappan, fem toner och sedan åtta
//   nasta       trappan stannar: vilken tangent kommer sedan?
//   saknas      ett trappsteg hoppades över: vilket?
//   felton      en ton hör inte hemma i durskalan (en svart tangent), först på tangenterna och sedan bara med örat
//   fem         de fem svarta låter alltid bra ihop: spela fritt, sedan härma korta slingor
//   spelaskala  hela trappan upp och ner (här får den namnet skala)
//   litetstort  litet steg (närmaste tangent) och stort steg (hoppa över en tangent)
//   flytta      samma trappa från en annan tangent: en vit ton skär sig och byts mot en svart
//   gladdyster  en glad trappa (dur) och en ledsen (moll)
// Ytan är klaviaturen ur klav.js. Det som går att räkna på ligger överst i rena funktioner och provas i scale.test.mjs.
import * as A from '../audio.js';
import { addSort, addText, addTrad, addOrd } from './bas.js';
import { isBlack, INK, tap, el, addStyle, rnd, pick } from './ton.js';
import { keyboard } from './klav.js';
import { vid as visaVid } from './klocka.js';
addStyle(new URL('./scale.css', import.meta.url));

// ---------- Texter ----------
export const TEXTER = {
  sv: { q_trappa: 'Gå uppför trappan', q_trappa_ner: 'Gå nerför trappan', q_nasta: 'Vilken kommer sedan?', q_saknas: 'Vilket steg hoppades över?',
    q_felton: 'Vilken hör inte hemma i durskalan?', q_felton_steg: 'Vilket steg hör inte till durskalan?', q_fem: 'Härma slingan på de svarta', q_fem_fri: 'Spela fritt på de svarta',
    q_spelaskala: 'Spela durskalan upp och ner', q_litetstort_l: 'Ta ett litet steg uppåt', q_litetstort_s: 'Ta ett stort steg uppåt', q_litetstort_h: 'Litet eller stort steg?',
    q_flytta: 'Byt tonen som inte hör hemma', q_gladdyster: 'Glad eller ledsen?', q_gladdyster_glad: 'Vilken trappa lät glad?', q_gladdyster_dyster: 'Vilken trappa lät ledsen?',
    m_tr_upp: 'En trappa av toner kallas en skala', m_tr_ner: 'Nu går trappan ner', m_na_nasta: 'Tryck på nästa trappsteg', m_sa_hopp: 'Ett trappsteg hoppades över',
    m_fe_dur: 'Den här trappan heter durskalan', m_fe_fel: 'En ton hör inte hemma i durskalan', m_fe_steg: 'Ett steg hör inte till durskalan', m_f5_svarta: 'De fem svarta passar ihop', m_sk_skala: 'Hela durskalan har åtta toner',
    m_ls_litet: 'Litet steg: närmaste tangent', m_ls_stort: 'Stort steg: hoppa över en', m_fl_byt: 'Durskalan från en ny tangent',
    m_gd_glad: 'Durskalan låter glad', m_gd_dyster: 'Mollskalan låter ledsen', m_gd_bada: 'Glad först, sedan ledsen', m_gd_ton: 'Bara ett trappsteg är olika' },
  en: { q_trappa: 'Walk up the stairs', q_trappa_ner: 'Walk down the stairs', q_nasta: 'Which key comes next?', q_saknas: 'Which step was skipped?',
    q_felton: 'Which is not in the major scale?', q_felton_steg: 'Which step is not in the major scale?', q_fem: 'Copy it on the black keys', q_fem_fri: 'Play freely on the black keys',
    q_spelaskala: 'Play the major scale up and down', q_litetstort_l: 'Take a small step up', q_litetstort_s: 'Take a big step up', q_litetstort_h: 'Small or big step?',
    q_flytta: 'Swap the note that does not belong', q_gladdyster: 'Happy or sad?', q_gladdyster_glad: 'Which stairs sounded happy?', q_gladdyster_dyster: 'Which stairs sounded sad?',
    m_tr_upp: 'Stairs made of notes are called a scale', m_tr_ner: 'Now the stairs go down', m_na_nasta: 'Tap the next step', m_sa_hopp: 'One step was skipped',
    m_fe_dur: 'These stairs are the major scale', m_fe_fel: 'One note is not in the major scale', m_fe_steg: 'One step is not in the major scale', m_f5_svarta: 'The five black keys fit together', m_sk_skala: 'The whole major scale has eight notes',
    m_ls_litet: 'Small step: the nearest key', m_ls_stort: 'Big step: skip one key', m_fl_byt: 'The major scale from a new key',
    m_gd_glad: 'The major scale sounds happy', m_gd_dyster: 'The minor scale sounds sad', m_gd_bada: 'First happy, then sad', m_gd_ton: 'Only one step is different' },
};
addText(TEXTER);

// ---------- Det som går att räkna på ----------
// En trappa är åtta toner från en grundton. DUR är den glada trappans steg (i halva tonsteg), MOLL den dystras.
export const DUR = [0, 2, 4, 5, 7, 9, 11, 12], MOLL = [0, 2, 3, 5, 7, 8, 10, 12], SVARTA = [61, 63, 66, 68, 70];
export const trappa = (rot = 60, n = 5, sort = DUR) => sort.slice(0, n).map((d) => rot + d);
export const vita = (lo, n = 8) => { const ut = []; for (let m = lo; ut.length < n; m++) if (!isBlack(m)) ut.push(m); return ut; };
export const uppner = (t) => [...t, ...t.slice(0, -1).reverse()];
export const utan = (t, i) => t.filter((_, k) => k !== i);
// De svarta tangenter som ligger precis bredvid en ton och finns på klaviaturen.
export const svartaGrannar = (m, lo = 60, hi = 72) => [m - 1, m + 1].filter((x) => isBlack(x) && x >= lo && x <= hi);
// Trappan från en annan tangent, spelad på bara vita: vilka vita som låter fel och vilken svart de ska bytas mot.
export const byten = (rot) => { const v = vita(rot), r = trappa(rot, 8); return v.map((m, i) => (m === r[i] ? null : { i, vit: m, svart: r[i] })).filter(Boolean); };
// En kort slinga på de fem svarta: små kliv, aldrig samma tangent två gånger i rad.
export function slinga(n) { let i = rnd(0, 4); const ut = [SVARTA[i]]; while (ut.length < n) { const j = i + pick([-2, -1, 1, 2]); if (j < 0 || j > 4) continue; i = j; ut.push(SVARTA[i]); } return ut; }
const C5 = trappa(60, 5), C8 = trappa(60, 8), ner = (t) => [...t].reverse();
export const BAS = [42, 54];                 // den lugna tonen under det fria spelet: ett djupt F# och ett till en oktav upp
// Alla toner en uppgift kan spela (räknas fram i förväg).
export const tonerI = (t) => [...new Set([t.seq, t.demoSeq, t.spelas, t.facit, t.efter, t.vita, t.ratt, t.fri ? [...SVARTA, ...BAS] : [], Number.isFinite(t.answer) && t.answer > 20 ? [t.answer] : [],
  ...(t.trappor || []).map((x) => trappa(x.rot, 5, x.dur ? DUR : MOLL))].flat().filter(Number.isFinite))];

// Uppgifterna per sort och steg. Fälten läses av ritarna längre ner:
//   seq (tangenter att trycka i ordning), demo ('ljus' = tangenterna lyser när följden spelas, 'forsta' = bara den första),
//   pek (nästa tangent pekas ut hela vägen), prickar (tangenter med färgprick som stöd)
//   spelas (det som hörs), answer (tangenten eller plattan som är svaret), ljus ('kvar', 'blink' eller 'forsta'),
//   facit (spelas vid fel), efter (spelas efter rätt svar: trappan som den ska låta)
export const GOR = {
  trappa(s) {
    const n = s === 1 || (s === 2 && Math.random() < 0.5), t = s === 3 ? C8 : C5;
    return { seq: n ? ner(t) : t, demo: 'ljus', prickar: s < 2 ? C5 : null, prompt: n ? 'q_trappa_ner' : 'q_trappa' };
  },
  nasta(s) {
    let i, d, n;
    if (s === 0) [i, d, n] = [0, 1, rnd(2, 4)];
    else if (s === 1) [i, d, n] = [4, -1, rnd(2, 4)];
    else if (s === 2) { [i, d] = pick([[0, 1], [4, -1], [7, -1]]); n = rnd(2, 4); }
    else { d = pick([1, -1]); n = rnd(2, 3); i = d > 0 ? rnd(1, 7 - n) : rnd(n, 6); }                // mitt i trappan
    const spelas = Array.from({ length: n }, (_, k) => C8[i + d * k]), answer = C8[i + d * n];
    return { spelas, answer, ljus: s < 2 ? 'kvar' : 'forsta', facit: [...spelas, answer] };
  },
  saknas(s) { const i = rnd(1, 3); return { spelas: utan(C5, i), answer: C5[i], ljus: ['kvar', 'blink', 'forsta'][s], facit: C5, efter: C5 }; },
  felton(s) {
    const i = rnd(1, 4), fel = pick(svartaGrannar(C5[i])), spelas = C5.map((m, k) => (k === i ? fel : m));
    return s === 0 ? { spelas, answer: fel, ljus: 'blink', facit: spelas, efter: C5 } : { yta: 'steg', spelas, answer: i, efter: C5, prompt: 'q_felton_steg' };
  },
  fem(s) { return s === 0 ? { fri: true, antal: 8, prompt: 'q_fem_fri' } : { seq: slinga(s === 1 ? 2 : 3), demo: s < 3 ? 'ljus' : 'forsta' }; },
  spelaskala(s) { return { seq: uppner(C8), demo: null, pek: s === 0 }; },
  litetstort(s) {
    const stort = s === 1 || (s >= 2 && Math.random() < 0.5), d = stort ? 2 : 1, start = rnd(60, 72 - d), hor = s === 3;
    return { start, stort, answer: start + d, spelas: hor ? [start, start + d] : [start], ljus: 'forsta', facit: [start, start + d], skylt: hor ? 'fraga' : stort ? 'stort' : 'litet', prompt: 'q_litetstort_' + (hor ? 'h' : stort ? 's' : 'l') };
  },
  flytta(s) { const rot = s === 0 ? 67 : 65; return { rot, lo: rot, hi: rot + 12, vita: vita(rot), ratt: trappa(rot, 8), byten: byten(rot) }; },
  gladdyster(s) {
    const rot = pick([60, 62, 65, 67]);
    if (s === 0) { const i = rnd(0, 1); return { trappor: [0, 1].map((k) => ({ rot, dur: k === i })), kort: ['t0', 't1'], lankad: true, answer: 't' + i, prompt: 'q_gladdyster_glad' }; }
    if (s === 1) { const i = rnd(0, 2); return { trappor: [0, 1, 2].map((k) => ({ rot, dur: k !== i })), kort: ['t0', 't1', 't2'], lankad: true, answer: 't' + i, prompt: 'q_gladdyster_dyster' }; }
    const dur = Math.random() < 0.5; return { trappor: [{ rot, dur }], kort: ['glad', 'dyster'], lankad: false, answer: dur ? 'glad' : 'dyster' };
  },
};
// Möt-korten. Allt visas och pekas ut, barnet trycker bara där det pekas.
export const MOT = {
  tr_upp: () => ({ seq: C5, demo: 'ljus', prickar: C5, pek: true }),
  tr_ner: () => ({ seq: ner(C5), demo: 'ljus', prickar: C5, pek: true }),
  na_nasta: () => ({ spelas: [60, 62, 64], answer: 65, ljus: 'kvar' }),
  sa_hopp: () => ({ spelas: utan(C5, 2), answer: 64, ljus: 'kvar' }),
  fe_dur: () => ({ spelas: C5, answer: 60, ljus: 'kvar' }),                                           // trappan får sitt namn: durskalan
  fe_fel: () => ({ spelas: [...C5, null, 60, 62, 64, 66, 67], answer: 66, ljus: 'blink' }),            // först rätt trappa, sedan med en ton som skär sig
  fe_steg: () => ({ yta: 'steg', spelas: [60, 63, 64, 65, 67], answer: 1 }),
  f5_svarta: () => ({ seq: SVARTA, demo: 'ljus', pek: true }),
  sk_skala: () => ({ seq: C8, demo: 'ljus', pek: true }),
  ls_litet: () => ({ seq: [64, 65, 60, 61], demoSeq: [64, 65, null, 60, 61], demo: 'ljus', pek: true, skylt: 'litet' }),
  ls_stort: () => ({ seq: [60, 62, 64, 66], demoSeq: [60, 62, null, 64, 66], demo: 'ljus', pek: true, skylt: 'stort', over: [61, 65] }),
  fl_byt: () => GOR.flytta(0),
  gd_glad: () => ({ trappor: [{ rot: 60, dur: true }], kort: ['glad'], lankad: true, pekas: ['glad'] }),
  gd_dyster: () => ({ trappor: [{ rot: 60, dur: false }], kort: ['dyster'], lankad: true, pekas: ['dyster'] }),
  gd_bada: () => ({ trappor: [{ rot: 60, dur: true }, { rot: 60, dur: false }], kort: ['glad', 'dyster'], lankad: true, pekas: ['glad', 'dyster'] }),
  gd_ton: () => ({ seq: [64, 63], demoSeq: [...C5, null, ...trappa(60, 5, MOLL)], demo: 'ljus', pek: true, skylt: 'ansikten', delar: true }),
};
export const gor = (sort, steg) => { const t = GOR[sort](steg); t.notes = tonerI(t); return t; };
// Gör om en uppgift till ett möt-kort: det motorn har satt behålls, resten byts ut.
const MOTORNS = ['type', 'step', 'prompt', 'said', 'meet', 'guide', 'mot', 'weight'];
export function mot(task, key) { for (const k of Object.keys(task)) if (!MOTORNS.includes(k)) delete task[k]; Object.assign(task, MOT[key]()); task.notes = tonerI(task); return task; }

// ---------- Bilder ----------
// Neutrala bilder: en glad och en ledsen kula, en liten trappa, och skyltar för litet och stort steg.
const L = `stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
const bild = (body, box = '0 0 100 100') => `<svg class="sc-bild" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const ansikte = (glad) => bild(`<circle cx="50" cy="50" r="44" fill="${glad ? '#ffd84a' : '#8ea0c8'}" ${L}/><circle cx="34" cy="${glad ? 40 : 46}" r="5.5" fill="${INK}"/><circle cx="66" cy="${glad ? 40 : 46}" r="5.5" fill="${INK}"/>`
  + (glad ? `<path d="M28 58 Q50 82 72 58" fill="none" ${L} stroke-width="5"/>` : `<path d="M24 36 L42 30 M76 36 L58 30" fill="none" ${L}/><path d="M32 72 Q50 58 68 72" fill="none" ${L} stroke-width="5"/>`));
const trappbild = (c, extra = '') => bild([0, 1, 2, 3, 4].map((i) => `<rect x="${7 + i * 17.6}" y="${72 - i * 14}" width="15" height="${20 + i * 14}" rx="3" fill="${c}" ${L} stroke-width="3"/>`).join('') + extra);
const ruta = (x, tom) => `<rect x="${x}" y="40" width="24" height="24" rx="5" fill="${tom ? 'none' : '#7c9cf0'}" ${L} stroke-width="3"${tom ? ' stroke-dasharray="5 5" opacity=".5"' : ''}/>`;
const bage = (x1, x2, h) => `<path d="M${x1} 34 Q${(x1 + x2) / 2} ${34 - h} ${x2} 34" fill="none" stroke="#e5484d" stroke-width="5" stroke-linecap="round"/><path d="M${x2 + 1} 37 l-10 -4 l8 -7z" fill="#e5484d"/>`;
const stegbild = (stort) => bild(stort ? ruta(6) + ruta(38, true) + ruta(70) + bage(18, 82, 44) : ruta(22) + ruta(54) + bage(34, 66, 26), '0 0 100 70');
const FARG = ['#e0483c', '#2fa866', '#8a63f0'];
const BILD = { glad: ansikte(true), dyster: ansikte(false), t0: trappbild(FARG[0]), t1: trappbild(FARG[1]), t2: trappbild(FARG[2]) };
const del = (html) => `<div class="sc-del">${html}</div>`;
const SKYLT = {
  litet: stegbild(false), stort: stegbild(true), fraga: del(stegbild(false)) + del(stegbild(true)), ansikten: del(BILD.glad) + del(BILD.dyster),
  // Flytta: överst trappan som den ska låta (en bock), under den trappan på bara vita tangenter (ett frågetecken).
  flytta: del(trappbild('#5fd08a', `<path d="M10 22 l10 10 l18 -22" fill="none" stroke="#12924a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`))
    + del(trappbild('#fbfbfe', `<text x="26" y="40" text-anchor="middle" font-size="40" font-weight="900" font-family="system-ui, sans-serif" fill="#e5484d">?</text>`)),
};

// ---------- Det ritarna delar ----------
// En scen håller ordning på en uppgifts yta: lås (lyssna först), egna timers som går att avbryta, skylt, klaviatur, testrobot.
function scen(task, ui, cls = '') {
  const rot = el('div', `sc sc-${task.type} sc-vanta ${cls}`.trim()); ui.el.appendChild(rot);
  let gen = 0, open = false, kb = null, robot = false;
  const S = {
    rot,
    get open() { return open && !task.done; },
    // En timer som dör när något nytt börjar spelas (tyst) eller när uppgiften byts.
    // Som later, men syns när ljudet hörs (klocka.js).
    synlig(fn, sek) { const g = gen; visaVid(ui.quiz, () => { if (g === gen && rot.isConnected) fn(); }, Math.max(0, sek)); },
    later(fn, sek) { const g = gen; ui.quiz.later(() => { if (g === gen && rot.isConnected) fn(); }, Math.max(0, sek)); },
    tyst() { gen++; A.stopAll(); },
    las() { open = false; rot.classList.add('sc-vanta'); if (kb) kb.enable(false); },
    oppna() { open = true; rot.classList.remove('sc-vanta'); if (kb) kb.enable(true); },
    klar() { open = false; if (kb) kb.enable(false); },
    framme(p) { if (ui.progress) ui.progress(p); },
    skylt(html) { const s = el('div', 'sc-skylt', html); rot.appendChild(s); return s; },
    klav(o) { kb = keyboard({ lo: task.lo ?? 60, hi: task.hi ?? 72, ...o }); const h = el('div', 'sc-klav'); h.appendChild(kb.el); rot.appendChild(h); kb.enable(false); return kb; },
    // Testroboten gör nästa drag så fort ytan är öppen. drag() svarar med det som ska göras, eller inget om det inte är dags.
    robot(drag, takt = 0.3) { task.auto = () => { if (robot) return; robot = true; const tick = () => { if (task.done || !rot.isConnected) return; const f = S.open ? drag() : null; if (f) f(); ui.quiz.later(tick, f ? takt : 0.1); }; tick(); }; },
  };
  return S;
}
// Lägger en följd toner på ljudklockan i jämn takt. Tonerna räknas fram först. null är en paus. vid(i, ton) körs när en
// ton börjar, efter(i, ton) när den har ljudit en stund. Svarar med när allt är klart (tot) och när sista tonen börjar (sist).
function spela(S, toner, { start = 0, gap = 0.42, lang = 0.8, slow = false, vel = 0.85, vid, efter } = {}) {
  A.warm('keys', toner.filter(Number.isFinite));
  const g = gap * (slow ? 1.6 : 1), n = toner.length, slut = Math.max(lang, g), t0 = A.now() + 0.06 + start;
  toner.forEach((m, i) => {
    if (!Number.isFinite(m)) return;
    const sista = i === n - 1;
    A.note('keys', m, { when: t0 + i * g, dur: sista ? slut : g * 1.1, vel });
    if (vid) S.synlig(() => vid(i, m), start + 0.06 + i * g);
    if (efter) S.synlig(() => efter(i, m), start + 0.06 + i * g + (sista ? Math.min(slut, 0.6) : g * 0.8));
  });
  return { tot: start + 0.06 + (n - 1) * g + slut, sist: start + 0.06 + (n - 1) * g };
}
// Vilken del av en uppspelning en ton hör till (delarna skiljs åt av en paus).
const delAv = (toner, i) => toner.slice(0, i).filter((m) => m == null).length;

// ---------- Följd: tryck tangenterna i ordning ----------
// Trappan, skalan, slingorna på de svarta och de möt-kort där man trycker där det pekas. Först hörs följden (om demo är
// satt), sedan trycker barnet. Den första tangenten är alltid utpekad. Första felet är gratis: följden hörs och syns en
// gång till. Andra felet är fel svar, och då spelas och visas facit.
function ritaFoljd(task, ui) {
  const S = scen(task, ui), sk = task.skylt ? S.skylt(SKYLT[task.skylt]) : null, kb = S.klav({ onPress: tryck });
  const seq = task.seq, visas = task.demoSeq || seq, n = seq.length, gap = n > 8 ? 0.3 : n > 5 ? 0.36 : 0.42;
  if (task.prickar) kb.color(task.prickar);
  if (task.type === 'fem') vila(kb);
  for (const m of task.over || []) kb.mark(m, 'sc-over');
  let at = 0, slips = 0, ljus = task.demo === 'ljus', forspel = false;
  const peka = () => { kb.clear('tapme'); if (S.open && (task.pek || at === 0)) kb.mark(seq[at], 'tapme'); };
  const borja = () => { at = 0; kb.clear('ratt', 'fel', 'lyser'); if (sk) delete sk.dataset.del; S.framme(0); S.oppna(); peka(); };
  const visa = (slow) => {
    S.tyst(); S.las(); kb.clear('tapme', 'ratt', 'fel', 'lyser'); if (!ljus) kb.light(seq[0]);
    const r = spela(S, visas, { slow: slow && n <= 8, gap, vid: (i, m) => { if (ljus) kb.light(m); if (sk && task.delar) sk.dataset.del = delAv(visas, i); }, efter: (i, m) => { if (ljus) kb.light(m, false); } });
    ui.sounding(r.tot); S.later(borja, r.tot);
  };
  function tryck(m) {
    if (!S.open) return;
    if (forspel) { forspel = false; S.tyst(); kb.clear('lyser'); }      // följden som spelades för ett utpekat kort tystnar när barnet börjar
    if (m === seq[at]) {
      if (sk && task.delar) sk.dataset.del = at;
      kb.mark(m, 'ratt', !kb.key(m).classList.contains('ratt')); at++; S.framme(at / n);
      if (at < n) return peka();
      S.klar(); kb.clear('tapme'); for (const x of seq) kb.mark(x, 'ratt');
      return ui.finish(task.meet ? { meet: true } : { right: true }, 0.5);
    }
    kb.mark(m, 'fel'); S.later(() => kb.mark(m, 'fel', false), 0.45);
    if (task.pek) return;                                        // när varje tangent pekas ut kostar ett feltryck ingenting
    if (++slips === 1) { ui.slip(); ljus = true; S.las(); S.later(() => visa(true), 0.7); return; }
    const part = at / n; S.klar(); kb.clear('tapme', 'ratt');
    const r = spela(S, seq, { start: 0.6, slow: n <= 5, gap, vid: (i, x) => kb.mark(x, 'ratt') });      // facit: trappan spelas och tangenterna blir gröna
    ui.finish({ right: false, part }, r.tot + 0.3);
  }
  ui.listen(visa);
  // När varje tangent pekas ut (möt-korten) är ytan öppen från början: barnet kan trycka direkt och behöver inte vänta på rösten
  // eller på att följden har spelats (Jesper 2027-01-01: segt när svaret redan blinkar). Följden hörs ändå en gång, lite fortare,
  // om barnet inte har hunnit börja, och tystnar vid första trycket.
  if (task.pek) { borja(); if (task.demo) S.later(() => { if (at || !S.open) return; forspel = true; spela(S, visas, { gap: Math.min(gap, 0.3), vid: (i, m) => { if (ljus) kb.light(m); if (sk && task.delar) sk.dataset.del = delAv(visas, i); }, efter: (i, m) => { if (ljus) kb.light(m, false); } }); }, ui.lead); }
  else if (task.demo) S.later(() => visa(false), ui.lead); else borja();
  S.robot(() => () => kb.press(seq[at]), n > 8 ? 0.24 : 0.3);
}
// De vita vilar när bara de svarta ska spelas: de är nedtonade och går inte att trycka på.
const vila = (kb) => { for (const m of kb.map.keys()) if (!isBlack(m)) kb.mark(m, 'sc-vila'); };

// ---------- Ett tryck: lyssna, tryck sedan på en tangent ----------
// Nästa trappsteg, steget som hoppades över, tonen som inte hör hemma, litet och stort steg. Den första tangenten lyser
// alltid, så att man ser var trappan börjar. ljus: 'kvar' = det som spelats lyser kvar, 'blink' = tangenterna blinkar
// bara medan de låter, 'forsta' = bara den första lyser och resten måste höras.
function ritaEttTryck(task, ui) {
  const S = scen(task, ui); if (task.skylt) S.skylt(SKYLT[task.skylt]);
  const kb = S.klav({ onPress: tryck }), forsta = task.spelas[0], blinka = (i, x) => kb.flash(x, 0.3);
  const hor = (slow) => {
    S.tyst(); S.las(); kb.clear();
    const r = spela(S, task.spelas, { slow, gap: task.guide && !slow ? 0.32 : 0.42, lang: 0.6, vid: (i, m) => { if (m === forsta || task.ljus !== 'forsta') kb.light(m); }, efter: (i, m) => { if (m !== forsta && task.ljus === 'blink') kb.light(m, false); } });
    ui.sounding(r.tot); S.later(() => { S.oppna(); if (task.guide) kb.mark(task.answer, 'tapme'); }, r.sist + (task.guide ? 0.15 : 0.35));
  };
  function tryck(m) {
    if (!S.open || (task.guide && m !== task.answer)) return;
    S.klar(); kb.clear('tapme');
    const right = m === task.answer; kb.mark(m, right ? 'ratt' : 'fel');
    if (task.meet) return ui.finish({ meet: true }, 0.5);
    if (right) return ui.finish({ right: true }, task.efter ? spela(S, task.efter, { start: 0.55, gap: 0.3, vid: blinka }).tot : 0.5);      // trappan som den ska låta
    kb.mark(task.answer, 'ratt');                                 // facit: det rätta blir grönt och allt hörs en gång till, långsamt
    ui.finish({ right: false }, spela(S, task.facit, { start: 0.6, slow: true, vid: (i, x) => kb.flash(x, 0.45) }).tot + 0.3);
  }
  ui.listen(hor); S.later(() => hor(false), ui.lead);
  S.robot(() => () => kb.press(task.answer));
}

// ---------- Plattor: vilket trappsteg lät fel? ----------
// Inga tangenter, bara en trappa av plattor som blinkar i tur och ordning. Felet syns inte, det måste höras.
function ritaSteg(task, ui) {
  const S = scen(task, ui), rad = el('div', 'sc-steg'), n = task.spelas.length; S.rot.appendChild(rad);
  const pl = task.spelas.map((_, i) => { const b = el('button', 'sc-platta'); b.type = 'button'; b.style.setProperty('--h', (0.4 + (0.6 * i) / (n - 1)).toFixed(3)); rad.appendChild(b); tap(b, () => tryck(i)); return b; });
  const av = (...cls) => pl.forEach((b) => b.classList.remove(...cls));
  const blink = { vid: (i) => pl[i].classList.add('spelar'), efter: (i) => pl[i].classList.remove('spelar') };
  const hor = (slow) => {
    S.tyst(); S.las(); av('spelar', 'skar', 'tapme');
    const r = spela(S, task.spelas, { slow, vid: (i) => { pl[i].classList.add('spelar'); if (task.guide && i === task.answer) pl[i].classList.add('skar'); }, efter: blink.efter });
    ui.sounding(r.tot); S.later(() => { S.oppna(); if (task.guide) pl[task.answer].classList.add('tapme'); }, r.sist + 0.5);
  };
  function tryck(i) {
    if (!S.open || (task.guide && i !== task.answer)) return;
    S.klar(); av('tapme', 'skar', 'spelar');
    const right = i === task.answer; pl[i].classList.add(right ? 'ratt' : 'fel');
    if (task.meet) return ui.finish({ meet: true }, 0.5);
    if (right) return ui.finish({ right: true }, spela(S, task.efter, { start: 0.55, gap: 0.3, ...blink }).tot);      // trappan som den ska låta
    pl[task.answer].classList.add('ratt');
    ui.finish({ right: false }, spela(S, task.spelas, { start: 0.6, slow: true, ...blink }).tot + 0.3);
  }
  ui.listen(hor); S.later(() => hor(false), ui.lead);
  S.robot(() => () => pl[task.answer].click());
}

// ---------- Fritt spel på de fem svarta ----------
// En lugn ton ligger under. Barnet spelar åtta toner på de svarta, vilka som helst, och får sedan höra sin egen slinga.
// Det finns inget fel svar här. Prickarna på skylten visar hur många tryck som är kvar.
function ritaFri(task, ui) {
  const S = scen(task, ui), sk = S.skylt('<span class="sc-prickar">' + '<i></i>'.repeat(task.antal) + '</span>'), kb = S.klav({ onPress: tryck }), tryckta = [];
  vila(kb); ui.noListen();
  const nu = () => performance.now() / 1000;                    // plattans klocka: ljudets kan stå still
  let under = true;
  const bas = () => { if (!under) return; A.note('keys', BAS[0], { dur: 2.6, vel: 0.45 }); A.note('keys', BAS[1], { dur: 2.6, vel: 0.3 }); S.later(bas, 2.4); };
  function tryck(m) {
    if (!S.open || !isBlack(m)) return;
    tryckta.push([m, nu()]); sk.querySelectorAll('i')[tryckta.length - 1].classList.add('pa'); S.framme(tryckta.length / task.antal);
    if (tryckta.length < task.antal) return;
    // Slingan spelas upp i barnets egen takt (men aldrig hetsigare än fem toner i sekunden eller segare än en ton i sekunden).
    S.klar(); A.warm('keys', SVARTA); const t0 = A.now() + 0.9; let t = 0;
    tryckta.forEach(([x, nar], i) => {
      if (i) t += Math.max(0.2, Math.min(1, nar - tryckta[i - 1][1]));
      A.note('keys', x, { when: t0 + t, dur: 0.6, vel: 0.9 }); S.synlig(() => kb.flash(x, 0.22), 0.9 + t);
    });
    S.later(() => { under = false; }, 0.9 + t);
    ui.finish({ right: true }, 0.9 + t + 0.9);
  }
  A.warm('keys', BAS); S.later(bas, ui.lead); S.oppna();
  S.robot(() => () => kb.press(SVARTA[[0, 1, 2, 4, 3, 2, 1, 0][tryckta.length]]));
}

// ---------- Flytta trappan ----------
// Först hörs trappan som den ska låta från den nya tangenten (inget lyser). Sedan spelas den på bara vita tangenter, och
// då skär sig en ton (sköldpaddan spelar den delen långsamt). Barnet trycker på den vita som lät fel och sedan på den svarta bredvid, som ska vara där i stället.
function ritaFlytta(task, ui) {
  const S = scen(task, ui), sk = S.skylt(SKYLT.flytta), kb = S.klav({ onPress: tryck }), kvar = [...task.byten], bytt = new Map();
  let vald = null, slips = 0;
  const peka = () => { kb.clear('tapme'); if (S.open && task.guide) kb.mark(vald ? vald.svart : kvar[0].vit, 'tapme'); };
  const hor = (slow) => {
    S.tyst(); S.las(); kb.clear('lyser', 'tapme'); sk.dataset.del = 0;
    const a = spela(S, task.ratt, { gap: 0.3 });
    S.later(() => { sk.dataset.del = 1; }, a.tot + 0.3);
    const b = spela(S, task.vita.map((m) => bytt.get(m) ?? m), { start: a.tot + 0.35, slow: slow === true, vid: (i, m) => { kb.light(m); if (task.guide && kvar.some((x) => x.vit === m)) kb.mark(m, 'fel'); }, efter: (i, m) => { kb.light(m, false); if (!vald || vald.vit !== m) kb.mark(m, 'fel', false); } });
    ui.sounding(b.tot); S.later(() => { delete sk.dataset.del; S.oppna(); peka(); }, b.tot);
  };
  const miss = (m) => {
    kb.mark(m, 'fel'); S.later(() => kb.mark(m, 'fel', false), 0.45);
    if (++slips === 1) { ui.slip(); S.las(); S.later(() => hor(false), 0.7); return; }
    S.klar(); kb.clear('tapme'); for (const x of task.byten) { kb.mark(x.vit, 'fel'); kb.mark(x.svart, 'ratt'); }      // facit: den vita som skar sig och den svarta som ska dit
    ui.finish({ right: false, part: vald ? 0.5 : 0 }, spela(S, task.ratt, { start: 0.7, vid: (i, x) => kb.flash(x, 0.3) }).tot + 0.3);
  };
  function tryck(m) {
    if (!S.open || (vald && m === vald.vit)) return;
    const b = vald ? (m === vald.svart ? vald : null) : kvar.find((x) => x.vit === m || x.svart === m);
    if (!b) return task.guide ? null : miss(m);
    if (m === b.vit) { vald = b; kb.mark(m, 'fel'); S.framme(0.5); return peka(); }      // hittad: den vita som skär sig blir röd, nu ska den bytas
    kb.mark(b.vit, 'fel', false); kb.mark(b.vit, 'sc-bytt'); kb.mark(m, 'ratt'); bytt.set(b.vit, m); kvar.splice(kvar.indexOf(b), 1); vald = null; S.framme(1 - kvar.length / task.byten.length);
    if (kvar.length) return peka();
    S.klar(); kb.clear('tapme');
    ui.finish(task.meet ? { meet: true } : { right: true }, spela(S, task.ratt, { start: 0.6, gap: 0.3, vid: (i, x) => kb.flash(x, 0.25) }).tot);      // nu låter trappan rätt
  }
  ui.listen(hor); S.later(() => hor(false), ui.lead);
  S.robot(() => () => kb.press(vald ? vald.svart : kvar[0].vit), 0.45);
}

// ---------- Kort: glad eller ledsen ----------
// Trapporna spelas i tur och ordning. lankad = varje trappa har sitt eget kort, som lyser medan den låter. Efter svaret
// byter korten bild till en glad eller ledsen kula, så att facit syns. På möt-korten (pekas) trycker man där det pekas
// och får höra den trappan en gång till.
function ritaKort(task, ui) {
  const S = scen(task, ui, 'sc-kortrad'), tr = task.trappor, ton = (t) => trappa(t.rot, 5, t.dur ? DUR : MOLL);
  const kort = task.kort.map((id) => { const b = el('button', 'card sc-kort', BILD[id]); b.type = 'button'; S.rot.appendChild(b); tap(b, () => tryck(id, b)); return b; });
  const avId = (id) => kort[task.kort.indexOf(id)]; let at = 0;
  // Spelar trapporna med numren i vilka, en i taget. Svarar med hur många sekunder det tar.
  const rad = (vilka, start = 0, slow = false) => {
    let t = start;
    for (const i of vilka) { const k = task.lankad ? kort[i] : null, r = spela(S, ton(tr[i]), { start: t, slow, gap: 0.36, lang: 0.9, vid: (j) => { if (k && j === 0) k.classList.add('playing'); } }); if (k) S.later(() => k.classList.remove('playing'), r.tot); t = r.tot + 0.4; }
    return t - 0.4;
  };
  const peka = () => { kort.forEach((k) => k.classList.remove('tapme')); if (task.pekas && at < task.pekas.length) avId(task.pekas[at]).classList.add('tapme'); };
  const hor = (slow) => {
    S.tyst(); S.las(); kort.forEach((k) => k.classList.remove('playing', 'tapme'));
    const tot = rad(tr.map((_, i) => i), 0, slow); ui.sounding(tot); S.later(() => { S.oppna(); peka(); }, tot);
  };
  function tryck(id, b) {
    if (!S.open) return;
    if (task.pekas) {
      if (id !== task.pekas[at]) return;
      at++; b.classList.remove('tapme'); S.framme(at / task.pekas.length);
      if (at < task.pekas.length) { S.las(); return S.later(() => { S.oppna(); peka(); }, rad([task.kort.indexOf(id)], 0.05)); }
      S.klar(); return ui.finish({ meet: true }, rad([task.kort.indexOf(id)], 0.05));
    }
    S.klar(); const right = id === task.answer;
    if (task.lankad) kort.forEach((k, i) => { k.innerHTML = BILD[tr[i].dur ? 'glad' : 'dyster']; });
    b.classList.add(right ? 'right' : 'wrong');
    if (right) return ui.finish({ right: true }, 0.5);
    avId(task.answer).classList.add('right');                     // facit: den rätta trappan hörs igen, och efter den trappan som barnet valde
    ui.finish({ right: false }, (task.lankad ? rad([task.kort.indexOf(task.answer), task.kort.indexOf(id)], 0.6) : rad([0], 0.6, true)) + 0.3);
  }
  ui.listen(hor); S.later(() => hor(false), ui.lead);
  S.robot(() => () => avId(task.pekas ? task.pekas[at] : task.answer).click(), 0.4);
}

// ---------- Sorterna ----------
const rita = (task, ui) => (task.fri ? ritaFri : task.byten ? ritaFlytta : task.trappor ? ritaKort : task.yta === 'steg' ? ritaSteg : task.seq ? ritaFoljd : ritaEttTryck)(task, ui);
const sort = (namn, label, max, weight, meets, meetAt, range = [[60, 72]]) => addSort(namn, { label, max, weight, meets, meetAt, range, make: (s) => gor(namn, s), meet: mot, render: rita });
// Tyngden för striden: 1 = ett tryck efter en kort lyssning, 2 = flera tryck eller en längre lyssning (8 till 17 s).
// Orden som ska läras står framlyfta i rubriken, och rösten säger dem två gånger.
const O_DUR = { sv: ['durskalan'], en: ['major scale'] }, O_MOLL = { sv: ['mollskalan'], en: ['minor scale'] };
addOrd({ m_tr_upp: { sv: ['skala'], en: ['scale'] }, m_fe_dur: O_DUR, m_fe_fel: O_DUR, m_fe_steg: O_DUR, m_sk_skala: O_DUR, m_gd_glad: O_DUR, m_gd_dyster: O_MOLL });

sort('trappa', 'Gå i trappan', 3, 2, ['tr_upp'], (s) => (s === 1 ? 'tr_ner' : null));
sort('nasta', 'Nästa trappsteg', 3, 1, ['na_nasta']);
sort('saknas', 'Steget som saknas', 2, 1, ['sa_hopp']);
sort('felton', 'Tonen som inte hör hemma', 1, 1, ['fe_dur', 'fe_fel'], (s) => (s === 1 ? 'fe_steg' : null), [[60, 72]]);
sort('fem', 'De fem svarta', 3, 2, ['f5_svarta'], null, [[61, 70], [42, 42], [54, 54]]);
sort('spelaskala', 'Spela skalan', 1, 2, ['sk_skala']);
sort('litetstort', 'Litet och stort steg', 3, 1, ['ls_litet'], (s) => (s === 1 ? 'ls_stort' : null));
sort('flytta', 'Flytta trappan', 1, 2, ['fl_byt'], null, [[65, 79]]);
sort('gladdyster', 'Glad eller dyster', 2, (s) => (s === 2 ? 1 : 2), ['gd_glad', 'gd_dyster', 'gd_bada', 'gd_ton'], null, [[60, 74]]);

// ---------- Skalornas tråd ----------
// En ny sak i taget, och stödet tas bort i steg: först pekas allt ut, sedan lyser det, sedan måste det höras.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
export const TRAD = addTrad({ id: 'skalor', namn: 'Skalor', om: 'Trappan av toner: gå i den, höra när ett steg saknas eller skär sig, små och stora steg, hela skalan, de fem svarta, och glad eller ledsen.', steg: [
  R('trappa', 0, 'Fem tangenter bredvid varandra spelas och lyser. Tryck sedan på dem, en i taget, där det pekas.', 'en trappa av toner kallas en skala, och den första är durskalan', 5, 'tr_upp'),
  R('trappa', 0, 'Trappan hörs. Gå uppför den själv. Bara första tangenten pekas ut, de fem har färgprickar.'),
  R('trappa', 1, 'Trappan går neråt, från den högsta. Tryck där det pekas.', 'trappan går också ner', 5, 'tr_ner'),
  R('trappa', 1, 'Gå nerför trappan själv. Första tangenten pekas ut, de fem har färgprickar.'),
  R('nasta', 0, 'Trappan spelas och stannar. Nästa tangent pekas ut. Tryck på den.', 'trappan fortsätter till grannen', 5, 'na_nasta'),
  R('nasta', 0, 'Trappan går upp och stannar. Det som spelats lyser kvar. Vilken tangent kommer sedan?'),
  R('trappa', 2, 'Trappan upp eller ner, utan färgprickar. Bara första tangenten pekas ut.', 'utan prickar'),
  R('fem', 0, 'De fem svarta spelas i tur och ordning. Tryck på dem där det pekas.', 'de fem svarta tangenterna', 5, 'f5_svarta'),
  R('fem', 0, 'En lugn ton ligger under. Spela åtta toner på de svarta, vilka du vill. Sedan hörs din slinga.', 'hitta på något eget'),
  R('nasta', 1, 'Trappan går ner och stannar. Det som spelats lyser kvar. Vilken tangent kommer sedan?', 'nästa steg neråt'),
  R('saknas', 0, 'Trappan spelas, men ett steg hoppas över. Det pekas ut. Tryck på det.', 'ett trappsteg kan saknas', 5, 'sa_hopp'),
  R('saknas', 0, 'Ett trappsteg hoppas över. De som spelas lyser kvar. Vilket saknades?'),
  R('fem', 1, 'Två toner på de svarta. Tangenterna lyser. Härma dem.', 'härma på de svarta'),
  R('felton', 0, 'Trappan spelas och lyser. Den får sitt namn: durskalan. Tryck på första tangenten.', 'ordet durskala', 5, 'fe_dur'),
  R('felton', 0, 'Först durskalan, sedan en gång till med en svart tangent som inte hör hemma i den. Den pekas ut.', 'en ton som inte hör hemma i durskalan', 5, 'fe_fel'),
  R('felton', 0, 'Trappan spelas och tangenterna blinkar. En svart tangent hör inte hemma i durskalan. Tryck på den.'),
  R('trappa', 3, 'Trappan har åtta toner, ända upp till nästa C. Gå uppför den.', 'åtta toner i stället för fem', 6),
  R('fem', 2, 'Tre toner på de svarta. Tangenterna lyser. Härma dem.', 'tre toner i minnet', 6),
  R('saknas', 1, 'Ett trappsteg hoppas över. Tangenterna blinkar bara medan de låter.', 'ljuset stannar inte kvar', 6),
  R('nasta', 2, 'Bara första tangenten lyser. Resten av trappan måste höras. Vilken kommer sedan?', 'höra hur långt trappan gick', 6),
  R('felton', 1, 'En trappa av plattor blinkar i tur och ordning. En av dem hör inte hemma i durskalan och pekas ut.', 'höra tonen utan att se den', 6, 'fe_steg'),
  R('felton', 1, 'Fem plattor blinkar i tur och ordning. Vilket trappsteg hör inte hemma i durskalan?', '', 6),
  R('spelaskala', 0, 'Hela durskalan har åtta toner. Tryck uppför den där det pekas.', 'hela durskalan', 6, 'sk_skala'),
  R('spelaskala', 0, 'Spela hela durskalan upp och ner igen. Nästa tangent pekas ut hela vägen.', 'upp och ner i ett svep', 6),
  R('saknas', 2, 'Ett trappsteg hoppas över. Bara första tangenten lyser, hoppet måste höras.', 'höra hoppet', 7),
  R('fem', 3, 'Tre toner på de svarta. Bara den första lyser, resten måste höras.', 'härma utan att se', 7),
  R('nasta', 3, 'Trappan börjar mitt i och går upp eller ner. Bara första tangenten lyser.', 'trappan kan börja var som helst', 7),
  R('spelaskala', 1, 'Spela hela durskalan upp och ner. Bara första tangenten pekas ut.', 'durskalan utan hjälp', 7),
  R('litetstort', 0, 'Från E till F och från C till den svarta bredvid: ett litet steg går till närmaste tangent.', 'litet steg', 7, 'ls_litet'),
  R('litetstort', 0, 'En tangent lyser. Ta ett litet steg uppåt: tryck på närmaste tangent till höger, svart eller vit.', '', 7),
  R('litetstort', 1, 'Från C till D och från E till en svart: ett stort steg hoppar över en tangent.', 'stort steg', 7, 'ls_stort'),
  R('litetstort', 1, 'En tangent lyser. Ta ett stort steg uppåt: hoppa över en tangent.', '', 7),
  R('litetstort', 2, 'Litet eller stort steg uppåt. Skylten visar vilket.', 'båda stegen blandade', 7),
  R('litetstort', 3, 'Två toner hörs, bara den första lyser. Var det ett litet eller ett stort steg? Tryck dit tonen gick.', 'höra stegets storlek', 8),
  R('flytta', 0, 'Durskalan börjar på en ny tangent. Då hör en av de vita inte hemma. Den byts mot den svarta bredvid, där det pekas.', 'durskalan från en annan tangent', 8, 'fl_byt'),
  R('flytta', 0, 'Durskalan från G. Först som den ska låta, sedan på bara vita. Tryck på den vita som inte hör hemma och sedan på den svarta som ska dit.', '', 8),
  // Aldrig fler än två möt-kort i rad: motorn lägger en fråga ur en känd sort emellan (next i ear.js). Trappan står i samma ordning.
  R('gladdyster', 0, 'Durskalan låter glad. Tryck på kulan.', 'durskalan låter glad', 8, 'gd_glad'),
  R('gladdyster', 0, 'En annan skala, mollskalan, låter ledsen. Tryck på kulan.', 'mollskalan', 8, 'gd_dyster'),
  R('flytta', 1, 'Durskalan från F. Här är det en ton mitt i trappan som inte hör hemma.', 'en annan starttangent', 8),
  R('gladdyster', 0, 'Först durskalan, sedan mollskalan. Tryck på dem i tur och ordning och hör dem igen.', 'jämföra dem sida vid sida', 8, 'gd_bada'),
  R('gladdyster', 0, 'På tangenterna: bara det tredje trappsteget är olika. I mollskalan är det ett litet steg lägre.', 'vad som skiljer dem åt', 8, 'gd_ton'),
  R('gladdyster', 0, 'Två trappor från samma tangent, en glad och en ledsen. Vilken var den glada?', '', 8),
  R('gladdyster', 1, 'Tre trappor. Två är glada och en är ledsen. Vilken?', 'hitta den som sticker ut', 8),
  R('gladdyster', 2, 'En enda trappa. Glad eller ledsen?', 'utan något att jämföra med', 8),
] });
