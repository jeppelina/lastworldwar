// The Broken Islands (värld 7): banorna har inga egna ord. Varje ö tar sina ord ur barnets egen bok, de svagaste först, så att två
// barn får olika ord på samma ö. Orden är fångna i skuggan. Ett rätt svar på ön ger ordet ett ljus, och med K.isles.free ljus är
// ordet fritt. Stjärnorna, milstolparna och bossens dörr räknar fria ord (inte Steel eller Gold), så att en mur går att ta samma dag.
// Allt här är rena funktioner utan DOM (testas i balance.test.mjs). Talen står i balance.js (K.isles).
//   händelsen 'isle'   { stop, words }: öns ord, valda första gången barnet spelar ön (engångsnyckel, samma ord på alla enheter)
//   händelsen 'light'  { stop, a: { ord: antal rätt } }: ljusen från en strid
// En äldre klient känner inte typerna och hoppar över dem.
import { K } from './balance.js';
import { tierOf, isDue } from './words.js';

export const WORLD = 6, WORLD_ID = 'trasigaoarna';
// home = världen som ön är en bit av (0 till 5). mix = ön har ord ur alla världar, home ger då bara utseendet.
export const ISLES = { 0: { home: 0 }, 1: { home: 1 }, 2: { home: 2 }, 4: { home: 3 }, 5: { home: 4 }, 7: { home: 5 }, 8: { home: 1, mix: true }, 9: { home: 3, mix: true } };
export const isIsle = (k) => k === WORLD;
const S = () => K.isles;

// Öns ord. worlds = en lista per värld med orden som räknas för barnet (med bild). taken = ord som andra öar redan har.
// Ordning: mötta ord ur öns värld, svagast material först, sedan de som vill repeteras, sedan de som var längst sedan. Räcker de inte
// tas ord ur de andra världarna, och sist ord som barnet inte har mött (bara demon och den som har hoppat fram).
export function pickWords(isle, worlds, book, day, n, taken = new Set()) {
  const seen = new Set(taken), out = [], key = (it) => { const r = book[it.id]; return [Math.max(0, tierOf(r)), isDue(r, day) ? 0 : 1, r.last || 0, r.s || 0]; };
  const cmp = (a, b) => { for (let i = 0; i < a.k.length; i++) if (a.k[i] !== b.k[i]) return a.k[i] - b.k[i]; return a.it.id < b.it.id ? -1 : 1; };
  const take = (list, met) => { const l = list.filter((it) => !seen.has(it.id) && !!book[it.id] === met); for (const { it } of met ? l.map((it) => ({ it, k: key(it) })).sort(cmp) : l.map((it) => ({ it }))) { if (out.length >= n) return; if (seen.has(it.id)) continue; seen.add(it.id); out.push(it.id); } };
  const home = isle.mix ? [] : worlds[isle.home] || [], all = worlds.flat();
  take(home, true); take(all, true); take(home, false); take(all, false);
  return out;
}
// Hur många ord en ö har för barnet.
export const size = (young) => (young ? S().young : S().n);
// Läget på en ö. words = öns ord, lit = { ord: antal ljus }.
export function state(words, lit = {}) {
  const L = words.map((id) => lit[id] || 0), n = L.length, free = L.filter((x) => x >= S().free).length, full = L.filter((x) => x >= S().full).length;
  return { n, free, full, stars: !n || free < Math.ceil(n * S().half) ? 0 : free < n ? 1 : full < n ? 2 : 3 };
}
export const nextText = (st) => { const half = Math.ceil(st.n * S().half), w = (m) => `${m} more ${m === 1 ? 'word' : 'words'}`; return st.stars === 0 ? `Free ${w(half - st.free)} for the next star.` : st.stars === 1 ? `Free ${w(st.n - st.free)} for the next star.` : st.stars === 2 ? `Light up ${w(st.n - st.full)} for the next star.` : 'All three stars!'; };
// Så många fria ord väcker skuggan. total = alla öars ord.
export const bossNeed = (total) => Math.ceil(total * S().boss - 1e-9);
// Profilens öar ur händelserna: { words: { stopp: [ord] }, lit: { stopp: { ord: ljus } } }.
export function fold(events) {
  const o = { words: {}, lit: {} };
  for (const e of events || []) { const p = e.payload || {}; if (e.type === 'isle' && p.stop && Array.isArray(p.words)) { if (!o.words[p.stop]) o.words[p.stop] = p.words.map(String); } else if (e.type === 'light' && p.stop && p.a) addLight(o, p.stop, p.a); }
  return o;
}
export function addLight(o, stop, a) { const l = o.lit[stop] || (o.lit[stop] = {}); for (const [id, n] of Object.entries(a)) l[id] = (l[id] || 0) + Math.max(0, Math.round(+n) || 0); }
// Världens innehåll för barnet: grunden (content/world7.json) med öarnas valda ord. items = ord-id -> ordet ur sin egen värld.
// sentences = alla tidigare världars meningar: varje ö får dem som innehåller något av dess ord.
export function build(base, isles, items, sentences = []) {
  const list = [], have = new Set(), sents = new Map();
  const en = new Map(Object.values(items).map((it) => [String(it.en).toLowerCase(), it.id])), uses = (s) => (s.uses && s.uses.length ? s.uses : (s.tiles || []).map((t) => en.get(String(t).toLowerCase().replace(/[^a-z' ]/g, ''))).filter(Boolean));
  const nodes = base.nodes.map((nd, i) => {
    const ids = (isles.words[WORLD_ID + ':' + i] || []).filter((id) => items[id]); if (nd.type !== 'level') return { ...nd };
    for (const id of ids) if (!have.has(id)) { have.add(id); list.push({ ...items[id], node: i + 1 }); }
    const own = new Set(ids), ss = sentences.filter((s) => uses(s).some((id) => own.has(id))).slice(0, 24); ss.forEach((s) => sents.set(s.id, s));
    return { ...nd, isle: true, talk: true, ask: false, introduce: ids, phrases: [], sentences: ss.map((s) => s.id) };
  });
  return { ...base, items: list, sentences: [...sents.values()], nodes };
}
