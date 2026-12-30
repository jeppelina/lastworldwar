// Plaggen i musikdimensionen, helt skilda från instrumenten. Varje plagg har en plats, en sort och ett steg (1 till 10),
// och allt går att blanda: en nitväst i steg 9 med trasiga byxor i steg 1. En sort byter form när den stiger, precis som
// i det engelska spelet. Sorterna läggs i hjältens exporterade tabeller (game/hero.js), inget under game/ ändras.
// Huvud, ögon och rygg är inte exporterade: hörlurarna är det engelska spelets, resten ritas i egna lager
// (drawBack före hjälten, drawHeadgear efter). Det engelska spelets egna plagg går också att använda.
import { ramp as R } from '../../pixel.js';
import { BODY, LEGS, FEET, HANDS, tierOf } from '../../hero.js';
import { TIERS } from './arsenal.js';

const C = { black: R('#1a1726'), leather: R('#2c2738'), chrome: R('#b9c8da'), white: R('#ffffff'), red: R('#d8372f'), rag: R('#7a6a58'), rag2: R('#5c6f86'), faded: R('#7d8f5a'), tape: R('#c9ced6'), gold: R('#f0ae2c'), hot: R('#ffc81e'), lava: R('#f04a00'), card: R('#c09a68'), denim: R('#4a6a9a'), skin: R('#f3c7a2') };
const { sin, cos, PI, floor, max, min, abs } = Math, HIP = 47, FLAT = { outline: false, edge: false };
const G = (it) => R(TIERS[tierOf(it)].glow), pulse = (t) => 1 - (t * 2) % 1;
const cone = (g, x, y, r, rim, glow, p) => { g.ell(x, y, r, r, rim, false, null, 4); g.ell(x, y, r - 0.9, r - 0.9, C.black, false, null, 1); g.ell(x, y, (r - 1.8) * (1 + p * 0.16), (r - 1.8) * (1 + p * 0.16), glow, false, (dx, dy, d2) => d2 > 0.5, 4); g.ell(x, y, r * 0.3 * (1 + p * 0.3), r * 0.3 * (1 + p * 0.3), glow, false, null, 5); };
const studs = (g, P, rp = C.chrome) => { for (const [x, y] of P) g.ell(x, y, 0.75, 0.75, rp, false, null, 5); };

// Vad som finns att sätta på. Ordningen är från billigt till dyrt inom varje plats.
export const SLOTS = [
  { id: 'head', name: 'Huvud', kinds: [['band', 'Pannband'], ['phones', 'Hörlurar'], ['hatt', 'Hög hatt'], ['kam', 'Ljudkam']] },
  { id: 'eyes', name: 'Ögon', kinds: [['shades', 'Solglasögon'], ['star', 'Stjärnglasögon']] },
  { id: 'body', name: 'Kropp', kinds: [['jacka', 'Jacka'], ['vast', 'Nitväst'], ['kappa', 'Stjärnkappa'], ['amp', 'Högtalarrustning']] },
  { id: 'legs', name: 'Ben', kinds: [['flare', 'Utsvängda byxor'], ['nitben', 'Nitbyxor']] },
  { id: 'feet', name: 'Fötter', kinds: [['plata', 'Platåstövlar'], ['glitter', 'Glitterstövlar']] },
  { id: 'hands', name: 'Händer', kinds: [['nit', 'Nithandskar']] },
  { id: 'back', name: 'Rygg', kinds: [['mantel', 'Mantel'], ['ampback', 'Förstärkare'], ['robot', 'Robot'], ['wings', 'Högtalarvingar']] },
];
const GAME_SLOT = { head: 'helmet', body: 'armor', legs: 'legs', feet: 'feet', hands: 'hands' };
// Supernova är mörk rymd med guldljus, så att en guldgitarr syns mot den.
const CLOTH = (ti) => (ti === 9 ? '#3a2f9c' : ti === 8 ? '#7a4fd0' : TIERS[ti].hex);
export const wear = (slot, type, ti) => ({ id: `musik.${type}.${TIERS[ti].mat}`, slot: GAME_SLOT[slot] || slot, type, mat: TIERS[ti].mat, hex: type === 'phones' && (ti === 4 || ti === 6) ? TIERS[ti].glow : CLOTH(ti), ti });
const OWN = { band: 1, hatt: 1, kam: 1 };                                 // huvudbonader i eget lager (drawHeadgear)
// Under hatten och kammen ritas en slät frisyr, så att håret inte sticker igenom.
export const lookFor = (look, kit) => (kit.head && (kit.head.type === 'hatt' || kit.head.type === 'kam') ? { ...look, style: 'bowl' } : look);
// Det som hjälten själv ritar (utan pannband, glasögon och rygg).
export const gearOf = (kit) => Object.fromEntries(Object.entries(kit).filter(([s, it]) => it && GAME_SLOT[s] && !OWN[it.type]).map(([s, it]) => [GAME_SLOT[s], it]));

// ---------- Kropp ----------
const spikes = (g, ti, y, gl) => { for (let i = 0; i < 3; i++) g.poly([[45 + i * 1.8, y - 1.4], [46.4 + i * 1.8, y - 5 - ti * 0.45 + i], [47.4 + i * 1.8, y - 0.8]], gl, 4); };
BODY.jacka = (g, it, ar, s, y, t) => {
  const ti = tierOf(it), gl = G(it);
  if (ti === 0) { g.poly([[29.4, y], [47.4, y], [47.6, HIP + 5], [29.4, HIP + 6]], C.faded, 3); g.poly([[29.4, y], [33, y], [32.6, HIP + 6], [29.4, HIP + 6]], C.faded, 5); g.poly([[36, y], [41, y], [38.5, y + 3]], C.rag2, 1); g.poly([[39.6, y + 4], [35.8, y + 10], [38.6, y + 10], [36.6, y + 15], [42.4, y + 8.4], [39.6, y + 8.4], [41.6, y + 4]], C.tape, 5); return; }      // en för stor urtvättad tröja med en målad blixt
  const w = sin(t * 3.4) * 1.6, L = 5 + ti * 0.75; g.poly([[31, HIP - 4], [34, HIP + 2], [28 - L * 0.5, HIP + L + 1 + w], [24 - L * 0.8, HIP + L * 0.5 + w]], ar, 2); g.thick(24 - L * 0.8, HIP + L * 0.5 + w, 28 - L * 0.5, HIP + L + 1 + w, 1.2, ti < 4 ? C.gold : gl, 5);      // skörtet fladdrar bakåt
  g.poly([[30, y - 0.5], [47, y - 0.5], [46.4, HIP + 3], [31, HIP + 3]], ar, 3); g.poly([[30, y - 0.5], [34, y - 0.5], [33.4, HIP + 3], [31, HIP + 3]], ar, 5);
  g.poly([[36, y], [41.4, y], [40.4, HIP + 1], [37, HIP + 1]], ti < 3 ? C.white : C.black, ti < 3 ? 4 : 2);
  g.poly([[36, y - 1], [32.8, y + 1], [35, y + 7], [37, y + 3.6]], ar, 2); g.poly([[41.2, y - 1], [44.6, y + 1], [42.4, y + 7], [40.4, y + 3.6]], ar, 1);
  if (ti >= 1) g.thick(36.8, y + 7, 37, HIP + 2, 0.7, C.chrome, 5);
  if (ti >= 2) { g.thick(32.4, y + 10, 34.8, y + 9.6, 0.7, C.chrome, 5); g.thick(42.6, y + 9.6, 45, y + 10, 0.7, C.chrome, 4); }
  if (ti >= 4) { g.thick(31, y + 1, 31.6, HIP + 2, 0.9, gl, 4); g.thick(31, HIP + 2.4, 46, HIP + 2.4, 0.9, gl, 4); const u = floor(t * 6) % 4; for (let i = 0; i < 4; i++) g.rect(37.6, y + 5 + i * 2.6, 2.2, 1.2, gl, i === u ? 5 : 3); }
  if (ti >= 2) for (let i = 0; i < 6; i++) g.thick(30.4 + i * 0.5, y + 1 + i * 2, 26.6 - ti * 0.2 + i * 0.4, y + 4 + i * 2 + sin(t * 5 + i) * 0.8, 0.9, ti < 4 ? C.gold : gl, 3 + (i % 3));      // fransar längs ryggen
  if (ti >= 6) spikes(g, ti - 3, y, gl);
};
BODY.vast = (g, it, ar, s, y, t) => {
  const ti = tierOf(it), gl = G(it), lt = ti === 0 ? C.rag : ti < 2 ? C.denim : C.leather, n = 1 + min(4, floor(ti / 2) + 1);
  g.poly([[31, y], [46, y], [45.6, HIP + 1], [31, HIP + 1]], ti === 0 ? C.rag2 : ti < 4 ? C.white : C.black, ti < 4 ? 3 : 2);
  g.poly([[30, y - 0.5], [36, y - 0.5], [37.2, y + 6], [36.4, HIP + 2], [30.6, HIP + 2]], lt, 3); g.poly([[41.4, y - 0.5], [47, y - 0.5], [46.4, HIP + 2], [41, HIP + 2], [40.4, y + 6]], lt, 2);
  if (ti === 0) { g.rect(31.4, y + 7, 3.4, 3, C.rag2, 4); return; }
  if (ti >= 2) { g.poly([[30, y - 0.5], [35, y - 0.5], [34, y + 4], [30.4, y + 5]], ar, 4); g.poly([[42.4, y - 0.5], [47, y - 0.5], [46.6, y + 5], [43, y + 4]], ar, 2); }
  for (let i = 0; i < n; i++) studs(g, [[32.2, y + 6.4 + i * 1.9], [34.6, y + 6.4 + i * 1.9], [43, y + 6.4 + i * 1.9], [45.2, y + 6.4 + i * 1.9]], ti >= 4 && (i + floor(t * 5)) % 3 === 0 ? gl : C.chrome);
  g.rect(31, HIP - 0.4, 15.4, 2.2, C.black, 2); for (let x = 32; x < 46; x += 2.4) g.dot(x, HIP, ti >= 4 ? gl : C.chrome, 5); g.rect(37, HIP - 1, 3.6, 3.4, ar, 5);
  if (ti >= 1) { const q = 3.4 + ti * 0.34, sp = ti < 4 ? C.chrome : gl; for (const [x, u] of [[29.6, -1], [47.6, 1]]) { for (let i = 0; i < 3; i++) { const an = -PI / 2 + u * (0.15 + i * 0.62), bx = x + cos(an) * 3, by = y + 1 + sin(an) * 2.6, e = q + 2.4; g.poly([[bx - sin(an) * 1.5, by + cos(an) * 1.5], [bx + cos(an) * e, by + sin(an) * e], [bx + sin(an) * 1.5, by - cos(an) * 1.5]], sp, 3 + (i % 3)); } g.ell(x, y + 1.4, 4 + ti * 0.1, 3.4, ti < 4 ? C.leather : ar, false, null, u < 0 ? 4 : 2); } }      // axelskydd med långa nitar
};
BODY.amp = (g, it, ar, s, y, t) => {
  const ti = tierOf(it), gl = G(it), p = pulse(t);
  if (ti === 0) { g.poly([[30, y], [47, y - 0.6], [46.4, HIP + 2], [30.6, HIP + 2.6]], C.card, 3); g.line(30.4, y + 3, 46.6, y + 2.4, C.card, 1); g.ell(38.6, y + 8, 3.8, 3.8, C.black, false, (dx, dy, d2) => d2 > 0.55, 1); g.ell(38.6, y + 8, 1.2, 1.2, C.black, false, null, 1); g.push(33, y + 1.4, 0.5); g.rect(-2, -1, 4.6, 2, C.tape, 4); g.pop(); return; }      // en kartong med ritad högtalare
  g.poly([[30, y - 0.5], [47, y - 0.5], [46.4, HIP + 2], [31, HIP + 2]], C.black, 3);
  g.poly([[30.4, y], [38.5, y - 1], [46.6, y], [45.4, y + 9], [38.5, y + 13], [31.6, y + 9]], ar, 3); g.poly([[30.4, y], [35, y - 0.6], [34, y + 9.6], [31.6, y + 9]], ar, 5);
  cone(g, 38.6, y + 5.6, 3.4 + min(1.4, ti * 0.25), ti < 4 ? C.chrome : gl, gl, ti < 2 ? 0 : p);
  { const r = 3.6 + ti * 0.26; for (const [x, u] of [[29 - ti * 0.14, -1], [48.2 + ti * 0.14, 1]]) { g.rect(x - r, y - r * 0.9 - 1, r * 2, r * 2, ar, u < 0 ? 4 : 2); g.rect(x - r, y - r * 0.9 - 1, r * 2, 1, ar, 5); cone(g, x, y - 0.8 + r * 0.1, r * 0.78, ti < 4 ? C.chrome : gl, gl, p); } }      // en högtalare på varje axel
  if (ti >= 5) spikes(g, ti, y, gl);
  if (ti >= 3) for (let i = 0; i < 5; i++) { const h = 1 + 2.4 * abs(sin(t * 7 + i * 1.3)); g.rect(33.8 + i * 2, HIP - h, 1.3, h, gl, 5); }
  g.poly([[31, HIP], [37.4, HIP], [36.4, HIP + 6], [31, HIP + 5]], ar, 4); g.poly([[40, HIP], [46.4, HIP], [46, HIP + 5], [41, HIP + 6]], ar, 2);
};
// Lång kappa med hög krage: skörten når ner över byxorna, så hela figuren får en ny form.
BODY.kappa = (g, it, ar, s, y, t) => {
  const ti = tierOf(it), gl = ti < 4 ? C.gold : G(it), c = ti === 0 ? C.rag : ar, w = sin(t * 2.4) * 1.3, L = ti === 0 ? 7 : 9 + min(3.4, ti * 0.45);
  g.poly([[30, y + 4], [37.4, y + 6], [36.6, HIP + L], [27.6 - ti * 0.32 + w, HIP + L + 1.6], [29.4, HIP]], c, 3); g.poly([[41, y + 6], [47, y + 4], [47.4, HIP], [49.4 + ti * 0.24 + w * 0.6, HIP + L], [41.6, HIP + L]], c, 2);
  g.poly([[30, y - 0.5], [47, y - 0.5], [46.4, HIP + 1], [31, HIP + 1]], c, 3); g.poly([[30, y - 0.5], [33.6, y - 0.5], [32.6, HIP], [30.6, HIP]], c, 5); g.poly([[36.4, y], [41.4, y], [40.8, HIP], [37.2, HIP]], ti === 0 ? C.rag2 : ti < 4 ? C.white : C.black, ti < 4 ? 4 : 2);
  if (ti === 0) { g.push(33, HIP + 3, 0.2); g.rect(-2, -2, 4, 4, C.rag2, 4); g.pop(); return; }
  g.thick(27.8 - ti * 0.32 + w, HIP + L + 1, 36.6, HIP + L - 0.4, 1.2, gl, 5); g.thick(41.8, HIP + L - 0.4, 49.2 + ti * 0.24 + w * 0.6, HIP + L - 0.4, 1.2, gl, 4); g.thick(36.4, y + 2, 37, HIP + L - 1, 0.8, gl, 4); g.thick(41.4, y + 2, 41.4, HIP + L - 1, 0.8, gl, 4);
  for (let i = 0; i < 3; i++) g.ell(35, y + 5 + i * 3, 0.8, 0.8, gl, false, null, 5);
  g.poly([[29.4, y + 1.6], [30.6, y - 5 - ti * 0.3], [35.6, y - 0.4], [36.4, y + 3]], c, 4); g.poly([[41.4, y + 3], [42, y - 0.4], [47, y - 5 - ti * 0.3], [47.8, y + 1.6]], c, 2);
  if (ti >= 2) for (const [px, u] of [[29.4, 1], [48.4, -1]]) { g.ell(px, y + 1.6, 4 + ti * 0.08, 1.7, gl, false, null, 4); for (let i = -1; i < 2; i++) g.thick(px + i * 2.4, y + 2, px + i * 2.4 - u * 0.4, y + 5, 0.8, gl, 5); }      // epåletter med fransar
  if (ti >= 1) for (let i = 0; i < 4 + ti; i++) if ((i * 5 + floor(t * 6)) % 4 < 2) g.dot(29.6 + (i * 5.3) % 17, HIP + 1 + (i * 3.7) % (L - 1), i % 2 ? C.white : gl, 5);
};
// ---------- Ben ----------
const leg = (g, L, c, e, w = 3.4) => { const a = L.hip, k = L.knee, f = [L.ankle[0] + 0.4, L.ankle[1] + 2.6]; g.poly([[a[0] - w, a[1]], [a[0] + w, a[1]], [k[0] + 2.8, k[1]], [f[0] + e, f[1]], [f[0] - e, f[1]], [k[0] - 2.8, k[1]]], c, L.lv); return [a, k, f]; };
LEGS.flare = { draw(g, it, m, s, legs) {
  const ti = tierOf(it), c = ti === 0 ? C.rag2 : ti < 4 ? C.leather : C.black;
  for (const L of legs) { const e = ti === 0 ? 3.2 : 5 + ti * 0.24, [a, k, f] = leg(g, L, c, e); if (ti === 0) { if (L.k === 'b') g.rect(k[0] - 1.6, k[1] - 1.4, 3.4, 3, C.rag, 4); continue; } g.poly([[k[0] - 0.6, k[1] - 1], [f[0] + e, f[1]], [f[0] + 1, f[1]]], ti < 4 ? m : G(it), ti < 4 ? 3 : 4); g.line(a[0] + 1.6, a[1] + 1, k[0] + 1, k[1], ti < 4 ? C.chrome : G(it), 5); }
} };
LEGS.nitben = { draw(g, it, m, s, legs) {
  const ti = tierOf(it), c = ti === 0 ? C.rag : ti < 3 ? C.denim : C.leather;
  for (const L of legs) { const [a, k, f] = leg(g, L, c, 3); if (ti === 0) { g.rect(k[0] - 1, k[1] - 1, 2.6, 2.4, C.skin, 3); continue; } for (let i = 1; i < 4; i++) g.ell(a[0] + 2 + (f[0] - a[0]) * i / 4.4, a[1] + (f[1] - a[1]) * i / 4.4, 0.7, 0.7, ti < 4 ? C.chrome : G(it), false, null, 5); if (ti >= 2) { g.ell(k[0] + 0.6, k[1], 3 + ti * 0.08, 2.6, m, false, null, L.lv + 1); if (ti >= 4) g.ell(k[0] + 1, k[1], 1.2, 1.1, G(it), false, null, 5); if (ti >= 6) g.poly([[k[0] + 2, k[1] - 1.4], [k[0] + 5.6, k[1] - 2.6], [k[0] + 3, k[1] + 1]], G(it), 4); } }
} };
// ---------- Fötter ----------
FEET.plata = { draw(g, it, m, s, legs) {
  const ti = tierOf(it), h = ti === 0 ? 0 : 1 + ti * 0.16;
  for (const L of legs) { g.push(L.ankle[0], L.ankle[1], L.fa); g.poly([[-3.5, -2], [3, -2], [5.8, 2], [5.8, 5 - h], [-3.5, 5 - h]], ti === 0 ? C.rag : m, L.lv + 1); if (h) g.rect(-3.6, 5 - h, 9.6, h, ti < 4 ? C.black : G(it), ti < 4 ? 2 : 5); if (ti >= 2) g.dot(1, 0, C.white, 5); g.pop(); }
} };
FEET.glitter = { over: true, draw(g, it, m, s, legs, a, b) {
  const ti = tierOf(it), t = performance.now() / 1000, up = ti === 0 ? 1 : 3 + min(4, ti * 0.6);
  for (const L of legs) {
    g.push(L.ankle[0], L.ankle[1], L.fa); g.poly([[-3.4, -up], [3.4, -up], [3.2, 0], [6, 2.4], [6, 5], [-3.6, 5]], ti === 0 ? C.rag2 : m, L.lv + 1); if (ti > 0) g.rect(-3.6, -up - 0.6, 7.2, 1.4, ti < 4 ? C.chrome : G(it), 5);
    if (ti === 0) { g.dot(0, 1, C.hot, 5); g.dot(3, 3, C.hot, 5); } else for (let i = 0; i < 5 + ti; i++) if ((i * 7 + floor(t * 7)) % 4 === 0) g.dot(-2.6 + (i * 2.3) % 7, -up + 1 + (i * 3.1) % (up + 3), i % 3 ? C.white : G(it), 5);
    g.pop();
  }
} };
HANDS.nit = { fist: (it) => (tierOf(it) < 1 ? C.skin : tierOf(it) < 4 ? C.leather : R(it.hex)), draw(g, m, s, cx, cy, dx, dy, lw, lv, ti, k, it) { if (ti === 0) { g.thick(cx, cy, dx, dy, 4.6, C.tape, 4); return; } g.thick(cx, cy, dx, dy, 5.4, ti < 4 ? C.leather : m, 3); for (const u of [0.2, 0.6]) g.ell(cx + (dx - cx) * u, cy + (dy - cy) * u, 0.9, 0.9, ti < 4 ? C.chrome : G(it), false, null, 5); } };

// ---------- Rygg (före hjälten) ----------
export function drawBack(g, it, t) {
  if (!it) return; const ti = it.ti, T = TIERS[ti], m = R(it.hex), gl = R(T.glow), p = pulse(t);
  if (it.type === 'ampback') {
    const w = ti === 0 ? 5 : 6 + ti * 0.42, h = ti === 0 ? 7 : 10 + ti * 0.9, x = 31 - w, y = 41;
    g.begin(); g.rect(x - w, y - h, w * 2, h * 2, ti === 0 ? C.card : ti < 2 ? C.leather : m, 3); g.rect(x - w, y - h, 1.6, h * 2, ti === 0 ? C.card : ti < 2 ? C.leather : m, 5); if (ti > 0) g.rect(x - w, y - h, w * 2, 3, C.black, 2); g.end();
    g.begin(); if (ti === 0) { g.ell(x, y, 3.4, 3.4, C.black, false, (dx, dy, d2) => d2 > 0.5, 1); g.push(x - 1, y - h + 1, -0.2); g.rect(-3, -1, 6, 2, C.tape, 4); g.pop(); } else { const r = min(w - 1, 6.4); if (ti >= 5) { cone(g, x, y - h * 0.36, r * 0.8, gl, gl, p); cone(g, x, y + h * 0.42, r, gl, gl, 1 - p); } else cone(g, x, y + 2, r, C.chrome, ti < 2 ? C.chrome : gl, ti < 2 ? 0 : p); for (let i = 0; i < 4; i++) g.ell(x - w + 2.4 + i * 2.6, y - h + 1.5, 0.8, 0.8, i % 2 ? C.gold : C.red, false, null, (i + floor(t * 5)) % 4 ? 4 : 5); } g.end();
    if (ti >= 6) { g.begin(); for (const s of [-1, 1]) g.poly([[x + s * w * 0.9 - 1.4, y - h], [x + s * w * 0.9, y - h - 7 - ti * 0.5], [x + s * w * 0.9 + 1.4, y - h]], gl, 4); g.end(); }
    return;
  }
  if (it.type === 'mantel') {                                                // en säck, sedan en mantel som böljar, till sist full av stjärnor
    const L = 18 + ti * 1.5, c = ti === 0 ? C.card : m, W = 9 + ti * 1.7, P = [], Q = []; for (let i = 0; i <= 8; i++) { const v = i / 8, wv = sin(t * 3.2 - v * 4) * (1 + v * 2.6); P.push([33 - v * W * 1.7 - 2, 33 + v * L * 0.92 + wv]); Q.push([45 - v * W * 0.5, 34 + v * (L + 3) + wv * 0.5]); }
    g.begin(); g.poly([...P, ...Q.reverse()], c, 2); g.poly([[33, 33], ...P.slice(1, 9), [P[8][0] + W * 0.7, P[8][1] + 1]], c, 3); g.end();
    g.begin(); if (ti === 0) { g.push(24, 44, 0.3); g.rect(-2, -2, 4.4, 4, C.rag2, 4); g.pop(); } else { for (let i = 0; i < 8; i++) g.thick(...P[i], ...P[i + 1], 1.3, ti < 4 ? C.gold : gl, 5); g.thick(...P[8], ...Q[0], 1.6, ti < 4 ? C.gold : gl, 4); }
    if (ti >= 3) for (let k = 0; k < 3 + floor(ti / 2); k++) { const v = 0.25 + (k * 0.37) % 0.62, u = 0.2 + (k * 0.29) % 0.5, a = P[floor(v * 8)], b = Q[8 - floor(v * 8)]; if ((k + floor(t * 4)) % 3) g.ell(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 1, 1, k % 2 ? C.white : gl, false, null, 5); } g.end(FLAT); return;
  }
  if (it.type === 'robot') {                                                 // en högtalarrobot som svävar bredvid och gungar i takt
    const x = 13, y = 27 + sin(t * 2.6) * 2.4, r = 5.4 + ti * 0.42, c = ti === 0 ? C.card : m, bl = t % 3.3 < 0.14, e = ti === 0 ? C.black : gl;
    g.begin(); if (ti >= 1) { g.thick(x, y - r, x + sin(t * 5), y - r - 4 - ti * 0.3, 0.9, C.chrome, 4); g.ell(x + sin(t * 5), y - r - 4.6 - ti * 0.3, 1.3, 1.3, gl, false, null, floor(t * 4) % 2 ? 5 : 3); } if (ti >= 4) for (const s of [-1, 1]) g.poly([[x + s * r, y - 2], [x + s * (r + 5 + ti * 0.4), y - 5 + sin(t * 9) * 2], [x + s * r, y + 3]], c, s < 0 ? 4 : 2); g.poly([[x - r, y - r * 0.8], [x + r, y - r * 0.8], [x + r, y + r * 0.9], [x - r, y + r * 0.9]], c, 3); g.poly([[x - r, y - r * 0.8], [x - r + 1.6, y - r * 0.8], [x - r + 1.6, y + r * 0.9], [x - r, y + r * 0.9]], c, 5); g.end();
    g.begin(); g.rect(x - r + 1.6, y - r * 0.6, r * 2 - 3, r * 0.72, C.black, 1); for (const s of [-1, 1]) g.rect(x + s * r * 0.4 - 0.9, y - r * 0.5 + (bl ? 1.2 : 0), 1.8, bl ? 0.7 : r * 0.46, ti === 0 ? C.white : gl, 5); if (ti === 0) { g.ell(x, y + r * 0.5, 1.8, 1.8, e, false, (dx, dy, d2) => d2 > 0.4, 1); g.rect(x + 1, y - r * 0.8, 3.6, 1.6, C.tape, 4); } else cone(g, x, y + r * 0.42, r * 0.46, ti < 4 ? C.chrome : gl, gl, p); g.end(FLAT);
    if (ti >= 2) { g.begin(); g.poly([[x - 2, y + r], [x + 2, y + r], [x, y + r + 4 + 2 * sin(t * 14)]], ti < 4 ? C.hot : gl, 4); g.end(FLAT); } return;
  }
  const f = 0.09 * sin(t * 3), n = 2 + floor(ti / 3), c = ti === 0 ? C.card : m;                                     // vingar av kartong först, sedan plåt med högtalare
  for (const s of [-1, 1]) for (let i = n - 1; i >= 0; i--) {
    const a = (-0.35 - i * 0.42) * (s < 0 ? 1 : -1) + f * s, L = 17 + ti * 1.9 - i * 3.2; g.push(s < 0 ? 33 : 43, 40, a); g.begin(); g.poly([[-2, 0], [2.6, 0], [4.6, -L * 0.6], [0, -L], [-3.6, -L * 0.6]], c, s < 0 ? 3 : 2); g.end();
    g.begin(); if (ti === 0) g.rect(-2, -L * 0.5, 4.4, 1.8, C.tape, 4); else { cone(g, 0.3, -L * 0.6, 2.4 + ti * 0.1, ti < 4 ? C.chrome : gl, gl, p); if (ti >= 4) g.thick(0.3, -4, 0.3, -L * 0.42, 0.9, gl, 5); } g.end(FLAT); g.pop();
  }
}
// ---------- Pannband och glasögon (efter hjälten). b = andningen ur heroPose ----------
export function drawHeadgear(g, head, eyes, t, b = 0) {
  const y = b;
  if (head && head.type === 'band') {
    const ti = head.ti, c = ti === 0 ? C.rag : R(head.hex), gl = R(TIERS[ti].glow), w = sin(t * 3) * 1.4;
    g.begin(); g.poly([[29, 17 + y], [23, 19.6 + y + w], [18, 18.4 + y - w], [22, 22 + y + w], [28.6, 20 + y]], c, 3); g.poly([[29, 18 + y], [24, 23 + y - w], [20, 26 + y + w], [26, 24 + y], [29.4, 21 + y]], c, 2); g.end();
    g.begin(); g.poly([[28.4, 17 + y], [40, 15.4 + y], [50.4, 17 + y], [50.8, 20 + y], [40, 18.6 + y], [28, 20.4 + y]], c, 3); if (ti >= 1) g.poly([[30, 17.6 + y], [40, 16.2 + y], [49, 17.4 + y], [49, 18 + y], [40, 16.8 + y], [30, 18.4 + y]], c, 5); if (ti >= 2) for (let i = 0; i < 5; i++) g.ell(31.6 + i * 4, 18.4 + y - (i === 2 ? 1.2 : i % 2 ? 0.8 : 0), 0.8, 0.8, ti < 4 ? C.chrome : gl, false, null, (i + floor(t * 6)) % 3 ? 4 : 5); g.end();
    if (ti >= 5) { g.begin(); const h = 4 + ti * 0.4; g.poly([[43, 16 + y], [45, 16 - h + y], [47.4, 16.4 + y]], gl, 4); g.end(); }
  }
  if (head && head.type === 'hatt') {
    const ti = head.ti, c = ti === 0 ? C.card : ti < 2 ? C.black : R(head.hex), gl = ti < 4 ? (ti ? C.red : C.tape) : R(TIERS[ti].glow), h = ti === 0 ? 7 : 9 + ti * 0.62, k = ti === 0 ? 1.6 : 0;      // en burk först, sedan en hög hatt med lysande band
    g.begin(); g.poly([[30.4, 17 + y], [48.6, 16 + y], [50 + ti * 0.2 + k, 16 - h + y + k], [29.4 - ti * 0.2, 16.6 - h + y]], c, 3); g.poly([[30.4, 17 + y], [33.6, 17 + y], [32.8, 16.6 - h + y], [29.4 - ti * 0.2, 16.6 - h + y]], c, 5); g.ell(39.7, 16.3 - h + y + k / 2, 10.2 + ti * 0.2, 1.7, c, false, null, 4); g.end();
    g.begin(); g.poly([[30.2, 13.4 + y], [48.8, 12.6 + y], [48.6, 16.4 + y], [30.4, 17.2 + y]], gl, ti >= 4 ? 4 : 3); if (ti >= 3) for (let i = 0; i < 5; i++) { const q = 1 + 2 * abs(sin(t * 6 + i * 1.4)); g.rect(33 + i * 3, 16 - q + y, 1.7, q, C.white, 5); } g.end(FLAT);
    g.begin(); g.ell(39.6, 17.6 + y, 15 + ti * 0.24, 2.6, c, false, null, 3); g.ell(37, 17 + y, 9, 1, c, false, null, 5); if (ti === 0) { g.push(45, 13 + y, 0.4); g.rect(-2.6, -1, 5, 2, C.tape, 5); g.pop(); } g.end();
    if (ti >= 6) { g.begin(); for (let i = 0; i < 3; i++) g.poly([[30.4 - i * 0.6, 12 - i * 2 + y], [23 - i * 2 - ti * 0.4, 7 - i * 4 + y + sin(t * 4 + i)], [31, 9.6 - i * 2 + y]], R(TIERS[ti].glow), 4 - (i % 2)); g.end(); }      // fjädrar av ljus
  }
  if (head && head.type === 'kam') {                                         // hjälm med en tuppkam av ljudstaplar som rör sig
    const ti = head.ti, c = ti === 0 ? C.card : R(head.hex), gl = R(TIERS[ti].glow), n = 7;
    g.begin(); for (let i = 0; i < n; i++) { const u = i / (n - 1), a = -PI * (0.98 - u * 0.72), bx = 39.5 + cos(a) * 12, by = 24 + y + sin(a) * 11.4, q = (ti === 0 ? 3 : 5.4 + ti * 0.72 + 2.6 * abs(sin(t * 6.4 + i * 1.25))) * (0.62 + 0.42 * sin(u * PI)); g.push(bx, by, a + PI / 2); g.rect(-1.7, -q, 3.4, q + 2, ti === 0 ? C.rag : ti < 2 ? C.red : gl, 3 + (i % 2)); if (ti >= 2) g.rect(-1.7, -q, 3.4, 1.4, C.white, 5); g.pop(); } g.end();
    g.begin(); g.ell(39.5, 24 + y, 12.9, 12.2, c, true, (dx, dy) => dy < -0.3 || (dx < -0.42 && dy < 0.36), 3); g.end(); g.begin(); g.thick(28.4, 20.4 + y, 51, 20.2 + y, 1.6, ti < 4 ? C.chrome : gl, 5); g.ell(30.6, 25.4 + y, 3.6, 4.4, c, false, null, 2); g.ell(30.6, 25.4 + y, 2, 2.6, ti === 0 ? C.black : gl, false, null, ti === 0 ? 1 : 4); g.end();
  }
  if (eyes) {
    const ti = eyes.ti, c = ti === 0 ? C.rag : ti < 4 ? R(eyes.hex) : R(TIERS[ti].glow), u = (t * 0.8) % 1;
    if (eyes.type === 'star') { for (const x of [41.4, 47.6]) { g.begin(); const P = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 1.7 : 3.5 + ti * 0.06; P.push([x + cos(a) * r, 24.4 + y + sin(a) * r]); } g.poly(P, c, 3); g.ell(x, 24.4 + y, 1.4, 1.4, ti < 2 ? C.black : C.white, false, null, ti < 2 ? 1 : 5); g.end(); } return; }
    g.begin(); g.poly([[39, 22 + y], [51, 22 + y], [50, 27 + y], [46, 27 + y], [45, 24.6 + y], [44, 27 + y], [40, 27 + y]], C.black, 1); g.end(); g.begin(); g.thick(39.6, 22.8 + y, 50.6, 22.8 + y, 0.9, c, 5); if (ti >= 2 && u < 0.5) g.thick(41 + u * 16, 23.6 + y, 40 + u * 16, 26.4 + y, 0.9, C.white, 5); if (ti === 0) g.rect(44, 22 + y, 2, 1.6, C.tape, 5); g.end(FLAT);
  }
}
// Färdiga uppsättningar för provbilderna.
export const outfit = (o) => Object.fromEntries(Object.entries(o).map(([slot, [type, ti]]) => [slot, wear(slot, type, ti)]));
export const START = () => outfit({ body: ['jacka', 0], legs: ['flare', 0], feet: ['plata', 0] });
