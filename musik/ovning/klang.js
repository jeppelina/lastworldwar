// Tråden Klang: stark och svag (kort), och vilket instrument som spelar. Sorterna ritas som vanliga kort (ingen egen render),
// men låter på sitt eget sätt genom task.sound. Se MODULER.md.
// Jesper 2027-01-01: stark och svag är banalt och ska gå fort. Instrumenten ska vara inspelade ljud (de framräknade lät inte
// som sina instrument), och namnen ska nötas: därför sorten instnamn, där rösten säger ett namn och barnet pekar ut det.
// Flöjt och trumpet är inte med förrän det finns inspelningar av dem.
// Jesper samma kväll: tråden ska hållas kort, och skillnaden mellan piano och trummor behöver ingen övning. Det som ska läras
// är basen och andra instrument som inte är de allra vanligaste. Piano och trummor finns därför bara kvar som kort att välja
// bland (KANDA), utan egna möt-kort och utan egen fråga. Fler instrument läggs till i NYA när det finns inspelningar av dem.
import * as A from '../audio.js';
import { addSort, addText, addTrad, say, T } from './bas.js';
import { BILD } from './ear.js';
import { pick, shuffle, INK, addStyle } from './ton.js';
import { INSTRUMENT } from './bilder-instrument.js';       // sex instrument i spelets stil, ritade av sessionen som bygger världen
import { vid } from './klocka.js';

if (typeof document !== 'undefined') addStyle(new URL('./klang.css', import.meta.url));

// Namnen: grundform (under bilden och på möt-kortet) och bestämd form (i frågan "Tryck på basen").
export const NAMN = {
  piano: ['Piano', 'pianot', 'Piano', 'the piano'], trumma: ['Trummor', 'trummorna', 'Drums', 'the drums'], gitarr: ['Gitarr', 'gitarren', 'Guitar', 'the guitar'],
  bas: ['Bas', 'basen', 'Bass', 'the bass'], elgitarr: ['Elgitarr', 'elgitarren', 'Electric guitar', 'the electric guitar'],
};
const perInst = (i) => Object.fromEntries(Object.entries(NAMN).flatMap(([id, n]) => [['m_' + id, n[i * 2]], ['kl_' + id, n[i * 2]], ['q_namn_' + id, (i ? 'Tap ' : 'Tryck på ') + n[i * 2 + 1]]]));
addText({
  sv: { q_starksvag: 'Stark eller svag?', q_starkast: 'Vilken var starkast?', q_vaxer: 'Starkare eller svagare?', q_instrument: 'Vilket instrument?',
    m_stark: 'Stark', m_svag: 'Svag', m_vaxer: 'Det blir starkare', m_krymper: 'Det blir svagare', m_namn: 'Vad heter instrumentet?', ...perInst(0) },
  en: { q_starksvag: 'Loud or soft?', q_starkast: 'Which one was louder?', q_vaxer: 'Louder or softer?', q_instrument: 'Which instrument?',
    m_stark: 'Loud', m_svag: 'Soft', m_vaxer: 'It gets louder', m_krymper: 'It gets softer', m_namn: 'What is the instrument called?', ...perInst(1) },
});

// ---------- Bilder ----------
const svg = (body) => `<svg class="ic" viewBox="0 0 100 70" aria-hidden="true">${body}</svg>`, L = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
// En högtalare med ljudvågor: en liten våg är svagt, tre stora är starkt.
const horn = (n) => svg(`<rect x="12" y="23" width="20" height="24" rx="4" fill="#4a4666" ${L}/><path d="M32 24 L50 10 V60 L32 46Z" fill="#f08a2c" ${L}/>` + [0, 1, 2].slice(0, n).map((i) => `<path d="M${60 + i * 11} ${35 - 8 - i * 7} Q${70 + i * 12} 35 ${60 + i * 11} ${35 + 8 + i * 7}" fill="none" ${L} stroke-width="4.5"/>`).join(''));
// Fem kulor som växer eller krymper: ljudet blir starkare eller svagare.
const rad = (up) => svg([0, 1, 2, 3, 4].map((i) => { const k = up ? i : 4 - i, r = 3.5 + k * 2.6; return `<circle cx="${12 + i * 19}" cy="35" r="${r}" fill="#f08a2c" ${L}/>`; }).join(''));
const INST = {
  piano: { ljud: 'upright', bas: 60, fras: [0, 4, 7, 12], bild: svg(`<rect x="12" y="14" width="76" height="44" rx="5" fill="#2a2740" ${L}/><rect x="17" y="30" width="66" height="24" fill="#fbfbfe" ${L} stroke-width="2"/>` + [0, 1, 2, 3, 4].map((i) => `<line x1="${28 + i * 11}" y1="30" x2="${28 + i * 11}" y2="54" stroke="${INK}" stroke-width="2"/>`).join('') + [0, 1, 3, 4].map((i) => `<rect x="${24.5 + i * 11}" y="30" width="7" height="14" fill="${INK}"/>`).join('')) },
  trumma: { ljud: 'd', bas: 0, fras: [0, 1, 2, 3], bild: svg(`<ellipse cx="50" cy="52" rx="28" ry="9" fill="#b5352f" ${L}/><path d="M22 28 V52 A28 9 0 0 0 78 52 V28Z" fill="#e0483c" ${L}/><ellipse cx="50" cy="28" rx="28" ry="9" fill="#f4ecd8" ${L}/><path d="M30 8 L52 26 M72 8 L50 26" fill="none" ${L} stroke-width="4" stroke="#8a5a2b"/>`) },
  gitarr: { ljud: 'gclean', bas: 52, fras: [0, 7, 12, 15], bild: svg(`<g transform="rotate(-20 50 35)"><rect x="46" y="-2" width="8" height="40" fill="#8a5a2b" ${L}/><rect x="43.5" y="-8" width="13" height="10" rx="3" fill="#5a3a1c" ${L}/><circle cx="50" cy="38" r="11" fill="#f0a030" ${L}/><circle cx="50" cy="52" r="15" fill="#f0a030" ${L}/><circle cx="50" cy="47" r="5" fill="${INK}"/></g>`) },
  flojt: { ljud: 'flute', bild: svg(`<g transform="rotate(-14 50 35)"><rect x="6" y="29" width="88" height="12" rx="6" fill="#d9dbe8" ${L}/>` + [0, 1, 2, 3, 4].map((i) => `<circle cx="${40 + i * 11}" cy="35" r="3" fill="${INK}"/>`).join('') + `<ellipse cx="20" cy="35" rx="4.5" ry="3" fill="${INK}"/></g>`) },
  trumpet: { ljud: 'brass', bild: svg(`<path d="M10 31 H62 L88 16 V54 L62 39 H10Z" fill="#f2c933" ${L}/><rect x="6" y="29" width="7" height="12" rx="2" fill="#c9a11e" ${L}/>` + [0, 1, 2].map((i) => `<rect x="${28 + i * 10}" y="17" width="6" height="16" rx="2" fill="#f2c933" ${L} stroke-width="2.5"/>`).join('') + `<path d="M24 39 V50 H56 V39" fill="none" ${L}/>`) },
  bas: { ljud: 'growly', bas: 33, fras: [0, 0, 3, 5], bild: svg(`<g transform="rotate(-20 50 35)"><rect x="47" y="-6" width="6" height="46" fill="#3a2a1c" ${L}/><rect x="44" y="-12" width="12" height="9" rx="3" fill="#1d1b2e" ${L}/><path d="M38 34 Q50 26 62 34 L64 62 Q50 70 36 62Z" fill="#2f6fd0" ${L}/><rect x="45" y="46" width="10" height="6" fill="${INK}"/></g>`) },
};

for (const k in INST) if (INSTRUMENT[k]) INST[k].bild = INSTRUMENT[k];     // de enkla bilderna ovan är reserv
// Elgitarren har ingen ritad bild i spelets stil än: en enkel egen.
INST.elgitarr = { ljud: 'gdist', bas: 45, fras: [0, 7, 12, 7], bild: svg(`<g transform="translate(50 35) scale(1.3) translate(-50 -31) rotate(-20 50 35)"><rect x="47" y="-6" width="6" height="44" fill="#e8d3a2" ${L}/><path d="M44 -15 h11 l3 10 h-14z" fill="#1d1b2e" ${L}/><path d="M35 33 q7 7 15 2 q8 5 15 -2 q7 15 0 28 q-15 8 -30 0 q-7 -13 0 -28z" fill="#e0483c" ${L}/><rect x="43" y="43" width="14" height="4.5" rx="1" fill="${INK}"/><rect x="43" y="52" width="14" height="4.5" rx="1" fill="${INK}"/><circle cx="61" cy="59" r="2.6" fill="#f4ecd8" stroke="${INK}" stroke-width="1.5"/></g>`) };
// Kortet för ett instrument: bilden, och namnet under den när det ska synas.
const kort = (id, namn = true) => INST[id].bild + (namn ? `<b class="kl-namn">${T('kl_' + id)}</b>` : '');

// ---------- Ljud ----------
// Varje instrument spelar en kort fras i sitt eget register och på sitt eget sätt. Trummorna spelar ett litet komp.
// Inspelningarna (samples/ i audio.js) hämtas första gången tråden används. Tills de finns väntar ljudet, högst VANTA sekunder:
// sedan spelas reservljuden, så att uppgiften aldrig blir stående.
const INSP = ['upright', 'gclean', 'gdist', 'growly', 'rusty'], VANTA = 1.5;
export const redo = () => INSP.every((id) => A.sampleState(id) === 'ready');
let tur = 0;
function narRedo(quiz, task, fn) {
  if (redo()) { fn(); return 0; }
  const nr = ++tur; let gjort = false; const kor = () => { if (gjort || nr !== tur || task.done) return; gjort = true; fn(); };
  Promise.all(INSP.map((id) => A.loadSamples(id))).then(kor); quiz.later(kor, VANTA); return VANTA;
}
const vantan = () => (redo() ? 0 : VANTA);
function spela(id, t0, { gain = 1, gap = 0.3, toner = null, bas = null, vaxer = 0 } = {}) {
  const I = INST[id], fr = toner || I.fras, b0 = bas ?? I.bas, n = fr.length;
  if (I.ljud !== 'd') A.warm(I.ljud, fr.map((d) => b0 + d));
  fr.forEach((d, i) => {
    const g = gain * (vaxer > 0 ? 0.12 + 0.88 * (i / (n - 1)) : vaxer < 0 ? 1 - 0.88 * (i / (n - 1)) : 1);
    if (I.ljud === 'd') A.drum(['kick', 'hat', 'snare', 'hat'][i % 4], { when: t0 + i * gap, vel: Math.max(0.1, g), kit: 'rusty' });
    else A.note(I.ljud, b0 + d, { when: t0 + i * gap, dur: gap * 1.5, vel: 0.85, gain: g });
  });
  return (n - 1) * gap + gap * 1.6;
}
const blink = (quiz, el, at, sec) => { if (!el) return; vid(quiz, () => el.classList.add('playing'), at + 0.06); vid(quiz, () => el.classList.remove('playing'), at + 0.06 + sec); };
const FRAS = INST.piano.fras, EN = (gap) => (FRAS.length - 1) * gap + gap * 1.6;

// En vanlig fras (mellanstark) och sedan en fras till med styrkan g: det är den andra som frågan gäller.
function tva(slow, g) { const k = slow ? 1.6 : 1, gap = 0.3 * k, en = EN(gap), t0 = A.now() + 0.06; spela('piano', t0, { gain: 0.3, gap }); spela('piano', t0 + en + 0.5 * k, { gain: g, gap }); return 2 * en + 0.5 * k; }

// ---------- Stark och svag ----------
// Tre steg, för det här lär sig barnen fort. 0: först en vanlig fras, sedan en till: var den stark eller svag (mycket stor
// skillnad). 1: två fraser, vilken var starkast. 2: blir det starkare eller svagare?
addSort('starksvag', {
  label: 'Stark eller svag', max: 2, meets: ['stark', 'svag'], meetAt: (s) => (s === 2 ? ['vaxer', 'krymper'] : null),
  make(s) {
    const gap = 0.3, en = EN(gap), t = { notes: [] };
    if (s <= 0) {
      // Först en vanlig fras att jämföra med, sedan frasen som frågan gäller. Annars beror svaret på plattans volym.
      const stark = Math.random() < 0.5; t.answer = stark ? 'stark' : 'svag'; t.opts = [{ id: 'stark', html: horn(3) }, { id: 'svag', html: horn(1) }];
      t.len = (k) => vantan() + (2 * en + 0.5) * k; t.sound = (slow, quiz) => { let sek = 0; const v = narRedo(quiz, t, () => { sek = tva(slow, stark ? 1 : 0.07); }); return v + (sek || (2 * en + 0.5) * (slow ? 1.6 : 1)); };
    } else if (s >= 2) {
      const upp = Math.random() < 0.5, toner = [0, 0, 0, 0, 0, 0]; t.prompt = 'q_vaxer'; t.answer = upp ? 'vaxer' : 'krymper'; t.opts = [{ id: 'vaxer', html: rad(true) }, { id: 'krymper', html: rad(false) }];
      t.len = (k) => vantan() + (5 * 0.32 + 0.5) * k; t.sound = (slow, quiz) => { const g = 0.32 * (slow ? 1.6 : 1); return narRedo(quiz, t, () => spela('piano', A.now() + 0.06, { toner, gap: g, vaxer: upp ? 1 : -1 })) + 5 * g + g * 1.6; };
    } else {
      const forst = Math.random() < 0.5, kv = 0.4, paus = 0.5; t.prompt = 'q_starkast'; t.sing = true; t.answer = forst ? '0' : '1'; t.opts = [0, 1].map((i) => ({ id: String(i), html: BILD.box[i] }));
      t.len = (k) => vantan() + (2 * en + paus) * k;
      t.sound = (slow, quiz, cards) => { const k = slow ? 1.6 : 1; return narRedo(quiz, t, () => { const t0 = A.now() + 0.06; [0, 1].forEach((i) => { spela('piano', t0 + i * (en + paus) * k, { gain: (i === 0) === forst ? 1 : kv, gap: gap * k }); blink(quiz, cards && cards[i], i * (en + paus) * k, en * k); }); }) + (2 * en + paus) * k; };
    }
    return t;
  },
  meet(t, m) {
    const gap = 0.3; t.sing = false; t.prompt = 'm_' + m; t.answer = m;
    if (m === 'vaxer' || m === 'krymper') { const toner = [0, 0, 0, 0, 0, 0], upp = m === 'vaxer'; t.opts = [{ id: m, html: rad(upp) }]; t.len = (k) => vantan() + (5 * 0.32 + 0.5) * k; t.sound = (slow, quiz) => narRedo(quiz, t, () => spela('piano', A.now() + 0.06, { toner, gap: 0.32, vaxer: upp ? 1 : -1 })) + 5 * 0.32 + 0.32 * 1.6; return; }
    t.opts = [{ id: m, html: horn(m === 'stark' ? 3 : 1) }]; t.len = (k) => vantan() + (2 * EN(gap) + 0.5) * k;
    t.sound = (slow, quiz) => narRedo(quiz, t, () => tva(slow, m === 'stark' ? 1 : 0.07)) + (2 * EN(gap) + 0.5) * (slow ? 1.6 : 1);
  },
});

// ---------- Vilket instrument ----------
// Alla är inspelade. Piano och trummor (KANDA) kan barnen redan: de får inget möt-kort och ingen egen fråga, men finns bland
// korten. Steg 0: bas eller gitarr. 1: elgitarren kommer till, fyra kort. 2: piano, gitarr, elgitarr och bas spelar samma fras
// i samma tonläge, så att bara klangen skiljer. 3: alla fem, och bara två toner att gå på. Namnet står under varje bild.
export const NYA = ['bas', 'gitarr', 'elgitarr'], KANDA = ['piano', 'trumma'], ORDNING = [...KANDA, ...NYA], LIKA = ['piano', 'gitarr', 'elgitarr', 'bas'];
const fyra = (id, med) => (med.length > 4 ? shuffle([id, ...shuffle(med.filter((x) => x !== id)).slice(0, 3)]) : shuffle(med));
const frasFor = (id, s) => (s === 2 ? { toner: FRAS, bas: 40 } : s >= 3 ? { toner: INST[id].fras.slice(0, 2) } : {});
addSort('instrument', {
  label: 'Vilket instrument', max: 3, meets: ['bas', 'gitarr'], meetAt: (s) => (s === 1 ? 'elgitarr' : null),
  make(s) {
    // I steg 1 är det oftast ett av de nya som spelar: de kända är mest med som kort att välja bort.
    const med = s <= 0 ? NYA.slice(0, 2) : s === 2 ? LIKA : ORDNING, id = s === 1 ? pick(Math.random() < 0.2 ? KANDA : NYA) : pick(med), val = fyra(id, med);
    const F = frasFor(id, s), n = (F.toner || INST[id].fras).length, gap = 0.3, t = { notes: [], answer: id, opts: val.map((k) => ({ id: k, html: kort(k) })) };
    t.len = (k) => vantan() + ((n - 1) * gap + gap * 1.6) * k;
    t.sound = (slow, quiz) => { const g = gap * (slow ? 1.6 : 1); return narRedo(quiz, t, () => spela(id, A.now() + 0.06, { ...F, gap: g })) + (n - 1) * g + g * 1.6; };
    return t;
  },
  meet(t, m) { t.answer = m; t.prompt = 'm_' + m; t.opts = [{ id: m, html: kort(m) }]; t.len = (k) => vantan() + (3 * 0.3 + 0.48) * k; t.sound = (slow, quiz) => narRedo(quiz, t, () => spela(m, A.now() + 0.06)) + 3 * 0.3 + 0.48; },
});

// ---------- Vad heter instrumentet ----------
// Rösten säger ett namn ("Tryck på basen") och barnet pekar ut rätt bild. Bilderna har inget namn under sig här. När svaret
// är rätt spelar instrumentet, så att namn, bild och ljud hör ihop. Steg 0: bas, gitarr och elgitarr. 1: alla fem.
// Frågan är rösten, så den sägs varje gång (task.sound), också med lyssna-knappen.
addSort('instnamn', {
  label: 'Vad heter instrumentet', max: 1, meets: ['namn'],
  make(s) {
    const med = s <= 0 ? NYA : ORDNING, id = pick(med), val = fyra(id, med);
    const t = { notes: [], answer: id, prompt: 'q_namn_' + id, said: 'kl_tyst', opts: val.map((k) => ({ id: k, html: kort(k, false) })) };
    t.len = () => 1.9; t.sound = () => say('q_namn_' + id) || 0.2;
    t.efter = (quiz) => narRedo(quiz, { done: false }, () => spela(id, A.now() + 0.25)) + 0.25 + 3 * 0.3 + 0.48;
    return t;
  },
  meet(t) { t.answer = 'bas'; t.prompt = 'm_namn'; t.opts = [{ id: 'bas', html: kort('bas', false) }]; t.len = () => 0.3; t.sound = (slow, quiz) => narRedo(quiz, t, () => spela('bas', A.now() + 0.06)) + 3 * 0.3 + 0.48; },
});

// ---------- Tråden ----------
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'klang', namn: 'Klang: instrument och styrka', om: 'Känna igen bas, gitarr och elgitarr på hur de låter och lära sig vad de heter, med inspelade ljud. Och kort om starkt och svagt.', steg: [
  R('starksvag', 0, 'Pianot spelar vanligt och sedan starkt. Tryck på bilden.', 'ljud kan vara starkt', 5, 'stark'), R('starksvag', 0, 'Pianot spelar vanligt och sedan svagt. Tryck på bilden.', 'ljud kan vara svagt', 5, 'svag'),
  R('starksvag', 0, 'Pianot spelar vanligt och sedan en gång till. Var den andra stark eller svag?'),
  R('instrument', 0, 'En bas spelar. Namnet står under bilden. Tryck på den.', 'basen', 5, 'bas'), R('instrument', 0, 'En gitarr spelar. Tryck på bilden.', 'gitarren', 5, 'gitarr'),
  R('instrument', 0, 'Bas eller gitarr?'),
  R('starksvag', 1, 'Två högtalare spelar samma sak. Vilken var starkast?', 'jämföra styrka'),
  R('instrument', 1, 'En elgitarr spelar. Tryck på bilden.', 'elgitarren', 5, 'elgitarr'), R('instrument', 1, 'Fyra bilder att välja bland. Oftast är det bas, gitarr eller elgitarr som spelar.', '', 6),
  R('instnamn', 0, 'Nu säger rösten vad instrumentet heter. Tryck på basen.', 'vad instrumenten heter', 5, 'namn'),
  R('instnamn', 0, 'Rösten säger ett namn: basen, gitarren eller elgitarren. Tryck på rätt bild. Sedan spelar instrumentet.'),
  R('instnamn', 1, 'Rösten säger ett av fem namn. Tryck på rätt bild.', 'alla fem namnen', 6),
  R('starksvag', 2, 'Tonerna blir starkare och starkare. Tryck på bilden.', 'ljud kan växa', 6, 'vaxer'), R('starksvag', 2, 'Tonerna blir svagare och svagare. Tryck på bilden.', 'ljud kan krympa', 6, 'krymper'),
  R('starksvag', 2, 'Blir det starkare eller svagare?', '', 6),
  R('instrument', 2, 'Piano, gitarr, elgitarr och bas spelar samma toner. Vilket var det?', 'bara klangen skiljer, inte ljust och mörkt', 7),
  R('instrument', 3, 'Bara två toner hörs. Vilket instrument?', 'känna igen på kort tid', 7),
] });
