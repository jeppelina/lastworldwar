// Tråden Klang: stark och svag (kort), och vilket instrument som spelar. Sorterna ritas som vanliga kort (ingen egen render),
// men låter på sitt eget sätt genom task.sound. Se MODULER.md.
// Jesper 2027-01-01: stark och svag är banalt och ska gå fort. Instrumenten ska vara inspelade ljud (de framräknade lät inte
// som sina instrument), och namnen ska nötas: därför sorten instnamn, där rösten säger ett namn och barnet pekar ut det.
// Flöjt och trumpet är inte med förrän det finns inspelningar av dem.
// Jesper samma kväll: tråden ska hållas kort, och skillnaden mellan piano och trummor behöver ingen övning. Det som ska läras
// är basen och andra instrument som inte är de allra vanligaste. Piano och trummor finns därför bara kvar som kort att välja
// bland (KANDA), utan egna möt-kort och utan egen fråga.
// Jesper 2027-01-02: ja till att hämta inspelningar och foton av åtta instrument till (PAR). De kommer två i taget, och varje
// par får bara fyra steg: två möt-kort, en fråga om vilket som spelar och en om vad de heter. Alla instrument visas som foton
// (foton/, källor i foton/README.md), så att barnen ser hur de ser ut på riktigt.
import * as A from '../audio.js';
import { addSort, addText, addTrad, say, T } from './bas.js';
import { BILD } from './ear.js';
import { pick, shuffle, INK, addStyle } from './ton.js';
import { vid } from './klocka.js';

if (typeof document !== 'undefined') addStyle(new URL('./klang.css', import.meta.url));

// Namnen: grundform (under bilden och på möt-kortet) och bestämd form (i frågan "Tryck på basen").
export const NAMN = {
  piano: ['Piano', 'pianot', 'Piano', 'the piano'], trumma: ['Trummor', 'trummorna', 'Drums', 'the drums'], gitarr: ['Gitarr', 'gitarren', 'Guitar', 'the guitar'],
  bas: ['Bas', 'basen', 'Bass', 'the bass'], elgitarr: ['Elgitarr', 'elgitarren', 'Electric guitar', 'the electric guitar'],
  fiol: ['Fiol', 'fiolen', 'Violin', 'the violin'], cello: ['Cello', 'cellon', 'Cello', 'the cello'], flojt: ['Flöjt', 'flöjten', 'Flute', 'the flute'],
  trumpet: ['Trumpet', 'trumpeten', 'Trumpet', 'the trumpet'], saxofon: ['Saxofon', 'saxofonen', 'Saxophone', 'the saxophone'],
  dragspel: ['Dragspel', 'dragspelet', 'Accordion', 'the accordion'], harpa: ['Harpa', 'harpan', 'Harp', 'the harp'],
  kontrabas: ['Kontrabas', 'kontrabasen', 'Double bass', 'the double bass'],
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
// Instrumenten: vilket inspelat ljud (samples/, se audio.js), var frasen börjar (bas), frasens toner, hur tätt de kommer (gap)
// och hur länge varje ton hålls, räknat i gap (hall). Blåsare och stråkar håller tonen, det knäppta får klinga ut.
const INST = {
  piano: { ljud: 'upright', bas: 60, fras: [0, 4, 7, 12] }, trumma: { ljud: 'd', bas: 0, fras: [0, 1, 2, 3] },
  gitarr: { ljud: 'gclean', bas: 52, fras: [0, 7, 12, 15] }, bas: { ljud: 'growly', bas: 33, fras: [0, 0, 3, 5] }, elgitarr: { ljud: 'gdist', bas: 45, fras: [0, 7, 12, 7] },
  fiol: { ljud: 'violin', bas: 69, fras: [0, 2, 4, 7], gap: 0.42, hall: 0.95 }, cello: { ljud: 'cello', bas: 48, fras: [0, 7, 4, 0], gap: 0.45, hall: 0.95 },
  flojt: { ljud: 'cflute', bas: 72, fras: [0, 4, 7, 12], gap: 0.4, hall: 0.95 }, trumpet: { ljud: 'trumpet', bas: 65, fras: [0, 7, 12, 7], gap: 0.36, hall: 0.9 },
  saxofon: { ljud: 'tsax', bas: 58, fras: [0, 3, 5, 7], gap: 0.4, hall: 0.95 }, dragspel: { ljud: 'accordion', bas: 55, fras: [0, 4, 7, 4], gap: 0.36, hall: 0.95 },
  harpa: { ljud: 'harp', bas: 60, fras: [0, 4, 7, 12], gap: 0.26, hall: 4 }, kontrabas: { ljud: 'dbass', bas: 40, fras: [0, 3, 5, 7], gap: 0.34, hall: 2 },
};
// Ett foto av varje instrument (Wikimedia Commons, CC0 eller public domain). Filerna ligger bredvid modulen.
for (const k in INST) INST[k].bild = `<img class="ic kl-foto" alt="" draggable="false" src="${new URL('./foton/' + k + '.jpg', import.meta.url).href}">`;
// Kortet för ett instrument: bilden, och namnet under den när det ska synas.
const kort = (id, namn = true) => INST[id].bild + (namn ? `<b class="kl-namn">${T('kl_' + id)}</b>` : '');

// ---------- Ljud ----------
// Varje instrument spelar en kort fras i sitt eget register och på sitt eget sätt. Trummorna spelar ett litet komp.
// Inspelningarna (samples/ i audio.js) hämtas ett instrument i taget: när en uppgift görs hämtas de instrument som finns på
// korten (forladda), så att de oftast är framme när ljudet ska spelas. Är det instrument som ska låta inte framme väntar ljudet,
// högst VANTA sekunder: sedan spelas reservljudet, så att uppgiften aldrig blir stående.
const VANTA = 3, LJUD = (id) => (INST[id].ljud === 'd' ? 'rusty' : INST[id].ljud);
export const redo = (ids = ['piano']) => ids.every((id) => A.sampleState(LJUD(id)) === 'ready');
const forladda = (ids) => { for (const id of ids) A.loadSamples(LJUD(id)); };
let tur = 0;
function narRedo(quiz, task, fn, ids = ['piano']) {
  if (redo(ids)) { fn(); return 0; }
  const nr = ++tur; let gjort = false; const kor = () => { if (gjort || nr !== tur || task.done) return; gjort = true; fn(); };
  Promise.all(ids.map((id) => A.loadSamples(LJUD(id)))).then(kor); quiz.later(kor, VANTA); return VANTA;
}
const vantan = (ids) => (redo(ids) ? 0 : VANTA);
const GAP = (id) => INST[id].gap || 0.3, LANGD = (id, n = INST[id].fras.length, k = 1) => ((n - 1) * GAP(id) + GAP(id) * 1.6) * k;
function spela(id, t0, { gain = 1, gap = GAP(id), toner = null, bas = null, vaxer = 0 } = {}) {
  const I = INST[id], fr = toner || I.fras, b0 = bas ?? I.bas, n = fr.length;
  if (I.ljud !== 'd') A.warm(I.ljud, fr.map((d) => b0 + d));
  fr.forEach((d, i) => {
    const g = gain * (vaxer > 0 ? 0.12 + 0.88 * (i / (n - 1)) : vaxer < 0 ? 1 - 0.88 * (i / (n - 1)) : 1);
    if (I.ljud === 'd') A.drum(['kick', 'hat', 'snare', 'hat'][i % 4], { when: t0 + i * gap, vel: Math.max(0.1, g), kit: 'rusty' });
    else A.note(I.ljud, b0 + d, { when: t0 + i * gap, dur: gap * (I.hall || 1.5), vel: 0.85, gain: g });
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
// i samma tonläge, så att bara klangen skiljer. 3: bara två toner att gå på. Sedan kommer fler instrument, två i taget (PAR):
// steg 4 till 7 är ett par var, med fyra kort där de två nya alltid finns med och oftast är de som spelar. 8: alla tretton.
// Namnet står under varje bild.
export const NYA = ['bas', 'gitarr', 'elgitarr'], KANDA = ['piano', 'trumma'], ORDNING = [...KANDA, ...NYA], LIKA = ['piano', 'gitarr', 'elgitarr', 'bas'];
export const PAR = [['fiol', 'cello'], ['flojt', 'trumpet'], ['saxofon', 'dragspel'], ['harpa', 'kontrabas']], ALLA = [...ORDNING, ...PAR.flat()];
const fyra = (id, med) => (med.length > 4 ? shuffle([id, ...shuffle(med.filter((x) => x !== id)).slice(0, 3)]) : shuffle(med));
// Ett par: vilket som låter (tre gånger av fyra ett av de två nya, annars något som är mött tidigare) och de fyra korten.
function parval(p) {
  const par = PAR[p], forr = [...NYA, ...PAR.slice(0, p).flat()], id = Math.random() < 0.75 ? pick(par) : pick(forr);
  const ovr = shuffle([...KANDA, ...forr].filter((x) => x !== id)); return { id, val: shuffle([...new Set([id, ...par, ...ovr])].slice(0, 4)) };
}
// Alla tretton: ett av de två kända spelar bara ibland.
const allaval = () => { const id = pick(Math.random() < 0.1 ? KANDA : ALLA.filter((x) => !KANDA.includes(x))); return { id, val: fyra(id, ALLA) }; };
const frasFor = (id, s) => (s === 2 ? { toner: FRAS, bas: 40 } : s === 3 ? { toner: INST[id].fras.slice(0, 2) } : {});
addSort('instrument', {
  label: 'Vilket instrument', max: 8, meets: ['bas', 'gitarr'], meetAt: (s) => (s === 1 ? 'elgitarr' : s >= 4 && s <= 7 ? PAR[s - 4] : null),
  make(s) {
    // I steg 1 är det oftast ett av de nya som spelar: de kända är mest med som kort att välja bort.
    let id, val;
    if (s >= 8) ({ id, val } = allaval()); else if (s >= 4) ({ id, val } = parval(s - 4));
    else { const med = s <= 0 ? NYA.slice(0, 2) : s === 2 ? LIKA : ORDNING; id = s === 1 ? pick(Math.random() < 0.2 ? KANDA : NYA) : pick(med); val = fyra(id, med); }
    const F = frasFor(id, s), n = (F.toner || INST[id].fras).length, gap = GAP(id), t = { notes: [], answer: id, opts: val.map((k) => ({ id: k, html: kort(k) })) };
    forladda(s >= 4 && s <= 7 ? [...val, ...PAR[s - 4]] : val);
    t.len = (k) => vantan([id]) + ((n - 1) * gap + gap * 1.6) * k;
    t.sound = (slow, quiz) => { const g = gap * (slow ? 1.6 : 1); return narRedo(quiz, t, () => spela(id, A.now() + 0.06, { ...F, gap: g }), [id]) + (n - 1) * g + g * 1.6; };
    return t;
  },
  meet(t, m) { t.answer = m; t.prompt = 'm_' + m; t.opts = [{ id: m, html: kort(m) }]; forladda([m]); t.len = (k) => vantan([m]) + LANGD(m) * k; t.sound = (slow, quiz) => narRedo(quiz, t, () => spela(m, A.now() + 0.06), [m]) + LANGD(m); },
});

// ---------- Vad heter instrumentet ----------
// Rösten säger ett namn ("Tryck på basen") och barnet pekar ut rätt bild. Bilderna har inget namn under sig här. När svaret
// är rätt spelar instrumentet, så att namn, bild och ljud hör ihop. Steg 0: bas, gitarr och elgitarr. 1: alla fem. 2 till 5:
// ett par var av de nya instrumenten, samma fyra kort som i sorten ovan. 6: alla tretton.
// Frågan är rösten, så den sägs varje gång (task.sound), också med lyssna-knappen.
addSort('instnamn', {
  label: 'Vad heter instrumentet', max: 6, meets: ['namn'],
  make(s) {
    let id, val;
    if (s >= 6) ({ id, val } = allaval()); else if (s >= 2) ({ id, val } = parval(s - 2)); else { const med = s <= 0 ? NYA : ORDNING; id = pick(med); val = fyra(id, med); }
    const t = { notes: [], answer: id, prompt: 'q_namn_' + id, said: 'kl_tyst', opts: val.map((k) => ({ id: k, html: kort(k, false) })) };
    forladda([id]);
    t.len = () => 1.9; t.sound = () => say('q_namn_' + id) || 0.2;
    t.efter = (quiz) => narRedo(quiz, { done: false }, () => spela(id, A.now() + 0.25), [id]) + 0.25 + LANGD(id);
    return t;
  },
  meet(t) { t.answer = 'bas'; t.prompt = 'm_namn'; t.opts = [{ id: 'bas', html: kort('bas', false) }]; t.len = () => 0.3; t.sound = (slow, quiz) => narRedo(quiz, t, () => spela('bas', A.now() + 0.06), ['bas']) + LANGD('bas'); },
});

// ---------- Tråden ----------
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
// Ett par nya instrument: två möt-kort, vilket som spelar, och vad de heter. a och b är [id, obestämd form, bestämd form].
const paret = (p, a, b) => [
  R('instrument', 4 + p, `${a[1]} spelar. Namnet står under fotot. Tryck på det.`, a[2], 6, a[0]), R('instrument', 4 + p, `${b[1]} spelar. Tryck på fotot.`, b[2], 6, b[0]),
  R('instrument', 4 + p, `Fyra foton. Oftast är det ${a[2]} eller ${b[2]} som spelar.`, '', 6),
  R('instnamn', 2 + p, `Rösten säger ett namn, oftast ${a[2]} eller ${b[2]}. Tryck på rätt foto.`, '', 6),
];
addTrad({ id: 'klang', namn: 'Klang: instrument och styrka', om: 'Känna igen instrument på hur de låter och lära sig vad de heter, med inspelade ljud och foton: först bas, gitarr och elgitarr, sedan åtta till, två i taget. Och kort om starkt och svagt.', steg: [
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
  ...paret(0, ['fiol', 'En fiol', 'fiolen'], ['cello', 'En cello', 'cellon']),
  ...paret(1, ['flojt', 'En flöjt', 'flöjten'], ['trumpet', 'En trumpet', 'trumpeten']),
  ...paret(2, ['saxofon', 'En saxofon', 'saxofonen'], ['dragspel', 'Ett dragspel', 'dragspelet']),
  ...paret(3, ['harpa', 'En harpa', 'harpan'], ['kontrabas', 'En kontrabas', 'kontrabasen']),
  R('instrument', 8, 'Alla tretton instrumenten. Fyra foton att välja bland.', 'alla instrumenten blandade', 7),
  R('instnamn', 6, 'Rösten säger ett av tretton namn. Tryck på rätt foto.', '', 7),
] });
