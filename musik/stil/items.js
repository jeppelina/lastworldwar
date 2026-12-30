// Musikspelets föremål: bara fyra platser, och varje sak ska synas på långt håll. Inga bälten, berlocker eller småsaker.
//   instrument  hur hjälten slåss. Kraften sitter i instrumentet (Jesper lutar åt det men vill hålla det öppet, därför
//               är kraften ett eget fält, `spell`, som går att byta utan att röra något annat)
//   klader      en hel dräkt i ett köp: kropp, ben, fötter och händer
//   huvud       huvudbonaden, med glasögon där det passar
//   tillbehor   det stora på ryggen eller bredvid
// Rena data och funktioner, ingen DOM, så att butiken går att prova i node (butik.test.mjs).
import { TUNE } from '../../catalog.js';
import { TIERS } from './arsenal.js';
import { wear } from './clothes.js';
import { SPELLS } from './spells.js';

// p = pris och styrka jämfört med platsens mitt, lv = extra nivåkrav, från = första steget som sorten säljs i.
export const SLOTS4 = [
  { id: 'instrument', name: 'Instrument', stat: 'atk', power: 1.5, price: 2.4, kinds: [['gitarr', 'Gitarr', 1, 0], ['trumpet', 'Trumpet', 0.95, 0], ['trummor', 'Trummor', 1.1, 1], ['klaver', 'Klaviatur', 1.05, 1]] },
  { id: 'klader', name: 'Kläder', stat: 'hp', power: 2.2, price: 2.1, kinds: [['rock', 'Rockkläder', 0.9, 0], ['nit', 'Nitkläder', 1, 0], ['kappa', 'Stjärnkappa', 1.05, 1], ['amp', 'Högtalarrustning', 1.2, 2]] },
  { id: 'huvud', name: 'Huvudbonad', stat: 'hp', power: 0.9, price: 1.1, kinds: [['band', 'Pannband', 0.9, 0], ['phones', 'Hörlurar', 1, 0], ['hatt', 'Hög hatt', 1.05, 1], ['kam', 'Ljudkam', 1.2, 2]] },
  { id: 'tillbehor', name: 'Tillbehör', stat: 'hp', power: 0.85, price: 1.7, kinds: [['mantel', 'Mantel', 0.9, 0], ['ampback', 'Förstärkare', 1, 0], ['robot', 'Robot', 1.1, 1], ['wings', 'Vingar', 1.2, 2]] },
];
export const SLOT4 = Object.fromEntries(SLOTS4.map((s) => [s.id, s]));
// Vilka krafter som säljs i vilka steg: skrot har bara strålen, sedan kommer fler.
const SPELLS_FROM = { strale: 0, blixt: 1, eld: 1, is: 2, vind: 2, mark: 3, tanke: 4, skugga: 5 };
export const spellsAt = (ti) => SPELLS.map((s) => s.id).filter((id) => SPELLS_FROM[id] <= ti);

export const ITEMS4 = [];
for (const s of SLOTS4) for (const [type, name, p, lv] of s.kinds) TIERS.forEach((T, ti) => {
  // Första steget är billigt, så att det första köpet kommer snabbt och Garage (första riktiga) inte dröjer.
  const base = { slot: s.id, type, ti, name, tier: T.name, stat: s.stat, level: 1 + ti * TUNE.levelPerTier + (ti ? lv : 0),
    power: Math.max(1, Math.round(TUNE.powerBase * TUNE.powerGrowth ** ti * p * s.power * (s.stat === 'hp' ? TUNE.hpPower : 1))),
    price: Math.round((TUNE.priceBase * TUNE.priceGrowth ** ti * p * s.price * (ti === 0 ? 0.35 : ti === 1 ? 0.7 : 1)) / 5) * 5 };
  if (s.id === 'instrument') for (const spell of spellsAt(ti)) ITEMS4.push({ ...base, id: `instrument.${type}.${T.mat}.${spell}`, spell });
  else ITEMS4.push({ ...base, id: `${s.id}.${type}.${T.mat}` });
});
export const BY4 = Object.fromEntries(ITEMS4.map((i) => [i.id, i]));

// ---------- Från fyra saker till det som ritas ----------
const PARTS = {
  rock: (t) => ({ body: ['jacka', t], legs: ['flare', t], feet: ['plata', t] }),
  nit: (t) => ({ body: ['vast', t], legs: ['nitben', t], feet: ['plata', t], hands: ['nit', t] }),
  kappa: (t) => ({ body: ['kappa', t], legs: ['flare', t], feet: ['glitter', t], hands: ['nit', t] }),
  amp: (t) => ({ body: ['amp', t], legs: ['nitben', t], feet: ['plata', t], hands: ['nit', t] }),
  band: (t) => ({ head: ['band', t], eyes: t ? ['star', t] : null }), phones: (t) => ({ head: ['phones', t], eyes: t >= 3 ? ['shades', t] : null }),
  hatt: (t) => ({ head: ['hatt', t], eyes: t ? ['shades', t] : null }), kam: (t) => ({ head: ['kam', t] }),
  mantel: (t) => ({ back: ['mantel', t] }), ampback: (t) => ({ back: ['ampback', t] }), robot: (t) => ({ back: ['robot', t] }), wings: (t) => ({ back: ['wings', t] }),
};
export function kitOf(worn) {                                             // worn = { klader, huvud, tillbehor }, var och en ett föremål eller tomt
  const o = {}; for (const s of ['klader', 'huvud', 'tillbehor']) if (worn[s]) Object.assign(o, PARTS[worn[s].type](worn[s].ti));
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v).map(([slot, [type, ti]]) => [slot, wear(slot, type, ti)]));
}
export const instOf = (worn) => (worn.instrument ? { type: worn.instrument.type, ti: worn.instrument.ti } : { type: 'tom', ti: 0 });

// ---------- Dagens butik ----------
// Åtta hyllor, alltid fulla: två instrument av olika sort, två dräkter, en huvudbonad, två tillbehör och en dröm (en sak som
// kräver lite högre nivå, att spara till). Samma barn och dag ger samma hyllor, som i det engelska spelet.
export const SHELVES = ['instrument', 'instrument', 'klader', 'klader', 'huvud', 'tillbehor', 'tillbehor', 'drom'];
const hashS = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function shopOf(p, day) {                                          // p = { name, level, owned: Set av id }
  const r = rng(hashS(p.name + '|' + day + '|musik')), picks = [], has = (i) => p.owned.has(i.id) || picks.includes(i), best = {};
  for (const id of p.owned) { const i = BY4[id]; if (i && i.level <= p.level) best[i.slot] = Math.max(best[i.slot] ?? -1, i.ti); }
  const draw = (pool) => pool[Math.floor(r() * pool.length)];
  for (const slot of SHELVES.slice(0, -1)) {
    const own = ITEMS4.filter((i) => i.slot === slot && !has(i)), all = own.length ? own : ITEMS4.filter((i) => !has(i)), now = all.filter((i) => i.level <= p.level), top = Math.max(-1, ...now.map((i) => i.ti)), kinds = picks.filter((i) => i.slot === slot).map((i) => i.type);
    // Helst de två nyaste stegen och aldrig sämre än det barnet redan äger. Annars det närmaste som finns, så att hyllan aldrig är tom.
    const lvls = [now.filter((i) => i.ti >= top - 1 && i.ti >= (best[i.slot] ?? -1)), now.filter((i) => i.ti >= top - 1), all.filter((i) => i.level > p.level).sort((a, b) => a.level - b.level).slice(0, 4), now, all].flatMap((a) => [a.filter((i) => !kinds.includes(i.type)), a]);
    const pool = lvls.find((a) => a.length); if (pool) { const ks = [...new Set(pool.map((i) => i.type))], k = draw(ks); picks.push(draw(pool.filter((i) => i.type === k))); }
  }
  const dream = ITEMS4.filter((i) => !has(i) && i.level > p.level && i.level <= p.level + 7).sort((a, b) => b.ti - a.ti), t = dream.length ? dream[0].ti : -1, src = t >= 0 ? dream.filter((i) => i.ti === t) : ITEMS4.filter((i) => !has(i)).slice(-20);
  if (src.length) { const s = draw([...new Set(src.map((i) => i.slot))]), k = draw([...new Set(src.filter((i) => i.slot === s).map((i) => i.type))]); picks.push(draw(src.filter((i) => i.slot === s && i.type === k))); }
  return picks;
}
