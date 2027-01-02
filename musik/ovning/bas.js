// Navet som övningsmodulerna delar: sorter, texter, röst och trådar. Det vet inget om någon enskild övning.
// En sort är en sorts uppgift (till exempel "hitta tangenten"). En tråd är en trappa av små steg genom en eller flera
// sorter. En bana i en värld pekar på ett fönster i en eller flera trådar, se level(). Kontraktet står i MODULER.md.
import * as A from '../audio.js';

// ---------- Texter ----------
export const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'sv';
const TEXT = { sv: {}, en: {} };
export function addText(t) { for (const l of ['sv', 'en']) Object.assign(TEXT[l], t[l] || {}); }
export const T = (k) => TEXT[lang][k] ?? TEXT.sv[k] ?? k;
// Viktiga ord (Jesper 2027-01-01: "repetera viktiga ord och visa dom på skärmen tydligt"). En modul säger vilka ord i en rubrik som
// är de viktiga: addOrd({ m_tr_upp: { sv: ['skala'], en: ['scale'] } }). titel() skriver rubriken och lyfter fram orden.
// Rösten säger samma ord två gånger i sin rad (<modul>.rost.json): först i meningen, sedan för sig.
const ORD = {};
export function addOrd(o) { Object.assign(ORD, o); }
export const ordI = (k) => (ORD[k] && (ORD[k][lang] || ORD[k].sv)) || [];
const ren = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
// Delar en rubrik i bitar: [text, ärViktigt]. Hela ord, längst först, så att "durskalan" inte blir "dur" + "skalan".
export function delar(text, ord) {
  if (!ord.length) return [[text, false]];
  const re = new RegExp('(?<![\\p{L}])(' + [...ord].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])', 'giu');
  const ut = []; let i = 0;
  for (const m of text.matchAll(re)) { if (m.index > i) ut.push([text.slice(i, m.index), false]); ut.push([m[0], true]); i = m.index + m[0].length; }
  if (i < text.length) ut.push([text.slice(i), false]);
  return ut;
}
export function titel(el, key) {
  const text = T(key), d = delar(text, ordI(key));
  if (d.some((x) => x[1])) el.innerHTML = d.map(([t, v]) => (v ? `<b class="nyckel">${ren(t)}</b>` : ren(t))).join(''); else el.textContent = text;
  return text;
}

// ---------- Röst ----------
// Rösten läser frågan (bara svenska än). voice/index.json säger vilka klipp som finns och hur många sekunder de är.
// Filerna hämtas några åt gången och ligger packade. Ett klipp packas upp först när det ska läsas, och bara de senaste
// ligger kvar uppackade: alla på en gång tog 340 MB, och då låste sig plattan eller tappade ljudet (2026-12-31).
const FIL = new Map(), VOICE = new Map(), KVAR = 24; let LANGD = {}, vsrc = null, vload = null, vnr = 0;
const hamta = (k) => { if (!FIL.has(k)) FIL.set(k, fetch(new URL(`voice/${k}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).catch(() => { FIL.delete(k); return null; })); return FIL.get(k); };
async function klipp(k) {
  let b = VOICE.get(k); if (b) { VOICE.delete(k); VOICE.set(k, b); return b; }
  const ab = await hamta(k); if (!ab) return null; b = await A.decode(ab.slice(0)).catch(() => null); if (!b) return null;
  VOICE.set(k, b); for (const x of VOICE.keys()) { if (VOICE.size <= KVAR) break; VOICE.delete(x); } return b;
}
export function loadVoice() {
  if (lang !== 'sv') return Promise.resolve();
  return vload || (vload = fetch(new URL('voice/index.json', import.meta.url)).then((r) => (r.ok ? r.json() : {})).then(async (x) => {
    LANGD = x; const ko = Object.keys(x), en = async () => { while (ko.length) await hamta(ko.shift()); }; await Promise.all([en(), en(), en(), en()]);
  }).catch(() => { vload = null; }));
}
export function hush() { vnr++; if (vsrc) { try { vsrc.stop(); } catch { /* redan slut */ } vsrc = null; } }
// Läser en rad och svarar genast med hur många sekunder den tar (0 om rösten saknas). Kommer klippet för sent hoppas det över.
export function say(key) {
  if (!A.context() || !LANGD[key]) return 0;
  hush(); const nr = vnr, t0 = performance.now();
  klipp(key).then((b) => {
    if (!b || nr !== vnr || performance.now() - t0 > 700) return;
    const ctx = A.context(), s = ctx.createBufferSource(); s.buffer = b; s.connect(A.output() || ctx.destination); s.start(); vsrc = s;
  }).catch(() => {});
  return LANGD[key] + 0.05;
}

// ---------- Sorter ----------
// addSort(namn, { label, max, make(step, quiz), render(task, ui), meets, meetAt(step), meet(task, key), range })
export const SORTS = {};
// Sorternas namn delas av alla moduler. Två moduler med samma namn skriver över varandra, så det sägs till i konsolen.
export function addSort(name, def) { if (SORTS[name] && SORTS[name] !== def) console.warn('Sorten ' + name + ' finns redan och skrivs över. Byt namn i den ena modulen.'); SORTS[name] = def; return def; }

// ---------- Trådar ----------
// addTrad({ id, namn, om, steg: [{ sort, step, mot, ny, text, fran }] }). Ordningen i steg är trappan.
export const TRADAR = [];
export function addTrad(t) { const i = TRADAR.findIndex((x) => x.id === t.id); if (i >= 0) TRADAR[i] = t; else TRADAR.push(t); return t; }
// En banas innehåll ur trådarna: level({ ora: [0, 5], takt: [0, 3] }) tar trappstegen 0 till 5 i örats tråd och 0 till 3 i
// taktens. Svaret är det övningsmotorn vill ha: types (högsta steg per sort), fresh (sorter som är nya i fönstret) och
// nya (fönstrets frågesteg i trappans ordning, [sort, steg]: det som banan lär ut och som alltid visas i den).
export function level(spec) {
  const types = {}, fresh = [], nya = [];
  for (const [id, [from, to]] of Object.entries(spec)) {
    const t = TRADAR.find((x) => x.id === id); if (!t) continue;
    t.steg.forEach((r, i) => {
      if (i < from || i > to) return;
      types[r.sort] = Math.max(types[r.sort] ?? -Infinity, r.step);          // steget kan vara under noll, se lagst i ear.js
      if (t.steg.findIndex((x) => x.sort === r.sort) === i && !fresh.includes(r.sort)) fresh.push(r.sort);
      if (!r.mot && !nya.some((n) => n[0] === r.sort && n[1] === r.step)) nya.push([r.sort, r.step]);
    });
  }
  return { types, fresh, nya };
}
// Ikapp. En bana lär ut sitt fönster i tråden. Men planen läggs om ibland, och övningar byts, efter att ett barn har spelat
// banan där ett steg lärs ut. Då stod barnet inför steg som bygger på något det aldrig hade fått (Jesper 2027-01-02: noter
// utan att ha blivit introducerad till noter). Därför: har barnet varken klarat eller fått (state.lart, se record i ear.js) ett frågesteg som planen lägger
// i en tidigare bana i samma tråd, börjar banan där i stället, med högst två frågesteg, i trådens ordning. Barnet ställs på
// det steget om det står högre, och stegets möt-kort visas igen. L.ikapp = { spec, fore, gammalt } sätts av nivaAv i stad/plan.js: banans fönster, trådens
// fönster i tidigare banor (nummer från noll) och det banan repeterar. Utan L.ikapp (provsidan, Trådar i Demo) ändras inget.
export function ikapp(L, state) {
  if (!L || !L.ikapp || !state) return L;
  const { spec, fore, gammalt = {} } = L.ikapp, fatt = (r) => klarat(state, r.sort, r.step) || (state.lart || {})[r.sort + '@' + r.step];
  const types = { ...L.types }, fresh = [...L.fresh], nya = []; let andrat = false;
  for (const [id, [from, to]] of Object.entries(spec)) {
    const t = TRADAR.find((x) => x.id === id); if (!t) continue;
    const fraga = (i) => t.steg[i] && !t.steg[i].mot, egna = [], luckor = [];
    for (let i = from; i <= to; i++) if (fraga(i)) egna.push(i);
    for (const [a, b] of fore[id] || []) for (let i = a; i <= b; i++) if (fraga(i) && i < from && !fatt(t.steg[i]) && !luckor.includes(i)) luckor.push(i);
    luckor.sort((a, b) => a - b);
    const lika = (i, j) => t.steg[i].sort === t.steg[j].sort && t.steg[i].step === t.steg[j].step;
    const tar = luckor.length ? [...luckor, ...egna.filter((i) => !fatt(t.steg[i]))].filter((i, n, A) => A.findIndex((j) => lika(i, j)) === n).slice(0, 2) : egna;
    if (luckor.length) {
      andrat = true;
      for (let i = from; i <= to; i++) { const k = t.steg[i].sort; if (k in gammalt) types[k] = Math.max(gammalt[k], 0); else delete types[k]; const f = fresh.indexOf(k); if (f >= 0) fresh.splice(f, 1); }
      for (const i of tar) {
        const r = t.steg[i]; types[r.sort] = Math.max(types[r.sort] ?? -Infinity, r.step);
        if (!t.steg.some((x, j) => j < tar[0] && !x.mot && x.sort === r.sort) && !fresh.includes(r.sort)) fresh.push(r.sort);          // sorten börjar här
        if (i >= from) continue;
        if ((state.step[r.sort] || 0) > r.step) { state.step[r.sort] = r.step; state.streak[r.sort] = 0; state.fel[r.sort] = 0; }
        // Stegets möt-kort visas igen, också om barnet har sett dem en gång: det är introduktionen som saknades. Nollas i
        // stället för att tas bort, så att det följer med till barnets andra enheter (stad/synk.js).
        if (state.seen[r.sort + '@' + r.step]) state.seen[r.sort + '@' + r.step] = 0;
        if (state.seen[r.sort] && !t.steg.some((x, j) => j < i && !x.mot && x.sort === r.sort)) state.seen[r.sort] = 0;
      }
    }
    for (const i of tar) if (!nya.some((n) => n[0] === t.steg[i].sort && n[1] === t.steg[i].step)) nya.push([t.steg[i].sort, t.steg[i].step]);
  }
  return andrat ? { ...L, types, fresh, nya } : L;
}
// I hur många banor ett barn har klarat ett steg. Ett svårare steg i samma sort räknas också: den som klarar det kan det lättare.
export function klarat(state, sort, steg) {
  let n = 0; const klar = (state && state.klar) || {};
  for (const k in klar) { const i = k.lastIndexOf('@'); if (k.slice(0, i) === sort && +k.slice(i + 1) >= steg) n += klar[k]; }
  return n;
}
// Hur långt ett barn har kommit med en banas nya steg: { nya, klara, sitter } (antal). state är det EarQuiz sparar.
// Klart = tre rätt i rad en gång. Sitter = klarat i två olika banor.
export function lage(niva, state) {
  const n = (niva.nya || []).map(([s, k]) => klarat(state, s, k));
  return { nya: n.length, klara: n.filter((x) => x >= 1).length, sitter: n.filter((x) => x >= 2).length };
}
// Vad som visade sig lätt eller svårt: en rad per steg som barnen har svarat på, det svåraste först. states = det EarQuiz
// sparar för ett barn eller en lista med flera barns. Svar: [{ sort, steg, ratt, fel, andel, klarat }], där andel är andelen
// rätt och klarat är i hur många banor steget har klarats. minst = så många svar som krävs för att steget ska tas med.
// Tumregel: under 60 % rätt är steget för svårt där det ligger, över 95 % kan det komma tidigare eller hoppas över.
export function rapport(states, minst = 5) {
  const sum = {};
  for (const st of [].concat(states || [])) {
    for (const [k, [r, f]] of Object.entries((st && st.svar) || {})) { const x = sum[k] = sum[k] || { ratt: 0, fel: 0, klarat: 0 }; x.ratt += r; x.fel += f; }
    for (const [k, n] of Object.entries((st && st.klar) || {})) if (sum[k]) sum[k].klarat += n;
  }
  return Object.entries(sum).filter(([, x]) => x.ratt + x.fel >= minst)
    .map(([k, x]) => { const i = k.lastIndexOf('@'); return { sort: k.slice(0, i), steg: +k.slice(i + 1), ...x, andel: x.ratt / (x.ratt + x.fel) }; })
    .sort((a, b) => a.andel - b.andel || b.fel - a.fel);
}
