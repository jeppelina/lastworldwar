// Navet som övningsmodulerna delar: sorter, texter, röst och trådar. Det vet inget om någon enskild övning.
// En sort är en sorts uppgift (till exempel "hitta tangenten"). En tråd är en trappa av små steg genom en eller flera
// sorter. En bana i en värld pekar på ett fönster i en eller flera trådar, se level(). Kontraktet står i MODULER.md.
import * as A from '../audio.js';

// ---------- Texter ----------
export const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'sv';
const TEXT = { sv: {}, en: {} };
export function addText(t) { for (const l of ['sv', 'en']) Object.assign(TEXT[l], t[l] || {}); }
export const T = (k) => TEXT[lang][k] ?? TEXT.sv[k] ?? k;

// ---------- Röst ----------
// Rösten läser frågan (bara svenska än). voice/index.json listar de klipp som finns, så att inget saknat klipp efterfrågas.
const VOICE = {}; let vsrc = null, vload = null;
export function loadVoice() {
  const ctx = A.context(); if (!ctx || lang !== 'sv') return Promise.resolve();
  const get = (k) => fetch(new URL(`voice/${k}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then((ab) => ctx.decodeAudioData(ab)).then((b) => { VOICE[k] = b; }).catch(() => {});
  return vload || (vload = fetch(new URL('voice/index.json', import.meta.url)).then((r) => (r.ok ? r.json() : [])).catch(() => []).then((keys) => Promise.all(keys.map(get))));
}
export function hush() { if (vsrc) { try { vsrc.stop(); } catch { /* redan slut */ } vsrc = null; } }
// Läser en rad och svarar med hur många sekunder den tar (0 om rösten saknas).
export function say(key) {
  const ctx = A.context(), b = VOICE[key]; if (!ctx || !b) return 0;
  hush(); const s = ctx.createBufferSource(); s.buffer = b; s.connect(A.output() || ctx.destination); s.start(); vsrc = s;
  return b.duration;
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
