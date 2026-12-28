// THE BABBLING CLOUD KING i hög upplösning, ritad med ljusmotorn i lit.js: en kung av moln på en tron av moln, med hermelinkantad
// mantel, en krona som guppar efter honom, buskiga ögonbryn, tvinnad mustasch och ett skägg som följer käken. Spiran är en
// åskledare. Han pratar jämt. Blir han arg mörknar han till ett åskmoln med gula ögon (storm).
// drawKing(L, t, pose) ritar i L:s aktuella koordinater, marken under honom i origo, vänd åt vänster, ungefär 350 enheter hög.
// Efteråt finns punkterna i L.at (skärmens pixlar): eyeN, eyeF, head, nose, mouth, chest, handN, handF, tip (spirans spets), seat.
//
// pose (allt valfritt):
//   head: [vinkel, dx, dy]   lean: kroppens lutning   hov: höjd över marken   size: hela figurens storlek (1)   sq: 0..1 ihoptryckt
//   handF: [x, y] handen med spiran   rod: spirans vinkel (0 = rakt upp, minus = mot hjälten)   charge: 0..1 spiran laddad
//   handN: [x, y] handen som pratar med   open: 0..1.2 hur mycket den gapar   hush: 1 = finger mot läpparna   point: 1 = pekar uppåt
//   talk: 0..1.4 munnen   lid: 0 öppen .. 1 stängd   look: [x, y] blicken -1..1   brow: -1 snäll .. 1 arg   up: 0..1 höjda ögonbryn
//   storm: 0..1 åskmoln   glare: ögonen lyser i stormen   crown: [dx, dy, vinkel]   bounce: mustaschens studs   wind: manteln
import { Lit } from './lit.js';
import { tuft, joint } from './giant-fig.js';
const { sin, cos, PI, max, min, atan2, abs, floor } = Math;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, u) => a + (b - a) * u, sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, h1 = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5453; return v - floor(v); };

const MATS = [['cl', '#f4f1ff', 0.1, 6, 0.05], ['cl2', '#bdb6ec', 0.06, 6, 0.06], ['cl3', '#918bd2', 0.05, 6, 0.06], ['hr', '#ffffff', 0.12, 8, 0.05], ['hr2', '#d3ccf2', 0.08, 6, 0.05], ['hr3', '#a79fdc', 0.06, 6, 0], ['brow', '#ddd4ff', 0.08, 6, 0.1], ['skin', '#ffd9cf', 0.2, 10, 0.03], ['skin2', '#f0b4b8', 0.15, 8, 0.03], ['glove', '#fff0d2', 0.15, 8, 0.03], ['nose', '#ff9a98', 0.4, 14, 0], ['cheek', '#ff9fa8', 0.1, 8, 0],
  ['cape', '#cf2f55', 0.22, 10, 0.12], ['cape2', '#8c1f4c', 0.12, 8, 0.12], ['robe', '#4a55d4', 0.25, 10, 0.1], ['robe2', '#333a9c', 0.2, 8, 0.1], ['fur', '#fffaf0', 0.08, 6, 0.1], ['spot', '#2c2348', 0.05, 6, 0], ['gold', '#f6bc34', 1.1, 16, 0.12], ['gold2', '#c07e1c', 0.8, 12, 0.15], ['velvet', '#a81f5c', 0.1, 6, 0.1], ['ruby', '#f0304a', 1.0, 22, 0], ['sapp', '#38b4f4', 1.0, 22, 0], ['emer', '#3ed07a', 1.0, 22, 0],
  ['ink', '#271a44', 0.1, 6, 0], ['eye', '#ffffff', 0.5, 20, 0], ['iris', '#3f7fe0', 0.3, 14, 0], ['tooth', '#ffffff', 0.4, 12, 0], ['tongue', '#ff7088', 0.4, 12, 0], ['steel', '#c4d2ea', 1.1, 18, 0.1], ['porc', '#eaf4ff', 0.9, 20, 0], ['shoe', '#7a34b0', 0.3, 10, 0.1], ['bolt', '#ffdc3c', 0.5, 12, 0]];
const DARK = { cl: '#666a94', cl2: '#41456e', cl3: '#2a2d52', hr: '#a3a6c8', hr2: '#74789e', hr3: '#4c5078', brow: '#c8cae6', skin: '#a294be', skin2: '#7c6f9e', nose: '#c0789c', cheek: '#a87aa8', glove: '#b9b4d2', fur: '#c8c4de', cape: '#a82a58', eye: '#ffe45a' }, rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const BASE = Object.fromEntries(MATS.map((m) => [m[0], rgb(m[1])])), NIGHT = Object.fromEntries(Object.entries(DARK).map(([k, h]) => [k, rgb(h)]));
export function newKingLit(w, h) { const L = new Lit(w, h); for (const m of MATS) L.mat(...m); return L; }
export const LIGHT = { amb: [0.42, 0.38, 0.52], dirs: [{ d: [-0.7, -0.55, 0.6], c: [0.72, 0.64, 0.58] }, { d: [0.8, -0.5, 0.12], c: [1.0, 0.62, 0.7], rim: true }, { d: [0, 1, 0.3], c: [0.2, 0.14, 0.28] }] };
export const STORM = { amb: [0.34, 0.36, 0.56], dirs: [{ d: [-0.7, -0.55, 0.6], c: [0.6, 0.64, 0.8] }, { d: [0.8, -0.5, 0.12], c: [0.5, 0.75, 1.3], rim: true }, { d: [0, 1, 0.3], c: [0.2, 0.18, 0.4] }] };

// En tuss moln av flera rundlar: först skuggsidan en bit ner, sedan ljusa sidan. P = [[x, y, rx, ry]]
function puff(L, P, o = {}) { const [a, b] = o.m || ['cl', 'cl2']; if (o.part !== 0) L.part(); for (const [x, y, rx, ry = rx] of P) L.ball(x + 1, y + ry * 0.16, rx * 1.02, ry, b); for (const [x, y, rx, ry = rx] of P) L.ball(x, y, rx * 0.97, ry * 0.93, a); }
// En snirkel målad på molnet
function curl(L, x, y, r, d = 1, a0 = 0, w = 1.5, m = 'cl3') { let px, py; for (let i = 0; i <= 14; i++) { const u = i / 14, a = a0 + d * u * PI * 2.6, q = r * (1 - u * 0.82), X = x + cos(a) * q, Y = y + sin(a) * q * 0.9; if (i) L.cap(px, py, w * lerp(0.35, 0.8, sin(u * PI)), X, Y, w * 0.6, m); px = X; py = Y; } }
// Hermelin: en rund kant av tussar med svarta svansar. P = punkter, r = tjocklek
function ermine(L, P, r) { L.part(); const Q = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1], n = max(1, Math.ceil(Math.hypot(c - a, d - b) / (r * 0.85))); for (let j = 0; j < n; j++) Q.push([lerp(a, c, j / n), lerp(b, d, j / n), atan2(d - b, c - a)]); } Q.push([...P[P.length - 1], 0]); for (const [x, y] of Q) L.ball(x, y, r, r, 'fur'); Q.forEach(([x, y, a], i) => { if (i % 3 === 1) { L.push(x, y, a); L.plate([[-1.6, -r * 0.45], [1.6, -r * 0.45], [2.4, r * 0.1], [0, r * 0.62], [-2.4, r * 0.1]], 'spot', { bevel: 0 }); L.pop(); } }); }

// Handen: vit handske av moln. kind: 'grip' runt spiran, 'talk' gapar som en mun, 'hush' pekfingret rakt fram
function hand(L, x, y, a, s, kind, open = 0) {
  L.push(x, y, a - PI / 2); L.part(); L.plate([[-15, -13], [15, -13], [17, -2], [-17, -2]], 'gold', { bow: 0.8, bevel: 2 }); L.part();
  if (kind === 'none') { L.pop(); return; }
  if (kind === 'grip') { L.ball(0, 9, 15, 14, 'glove'); for (let i = 0; i < 4; i++) { L.part(); L.ball(-11 + i * 7.2, 15 - abs(i - 1.5) * 1.6, 5.2, 7, 'glove'); } }
  else if (kind === 'hush') { L.cap(3, 14, 5.6, 5, 38, 5, 'glove'); L.part(); L.ball(0, 9, 15, 13, 'glove'); for (let i = 0; i < 3; i++) { L.part(); L.ball(-10 + i * 6.4 - 2, 17, 5, 6.4, 'glove'); } L.part(); L.cap(12, 7, 5, 4, 20, 4.6, 'glove'); }
  else { const g = open * 0.62; for (let i = 2; i >= 0; i--) { L.part(); const q = -s * (0.1 + g + i * 0.13); L.cap(-s * (i * 2.6), 10, 6, sin(q) * (28 - i * 3) - s * i * 2, 10 + cos(q) * (28 - i * 3), 5.2, 'glove'); } L.part(); L.ball(0, 8, 15.5, 14, 'glove'); const q = s * (0.25 + g); L.cap(s * 5, 6, 6, sin(q) * 23 + s * 3, 6 + cos(q) * 23, 5, 'glove'); }
  L.pop();
}
// En arm: pösig blå ärm med guldränder
function arm(L, s, h, side, kind, open, dim = 1, ha) {
  const [ex, ey, x, y] = joint(s[0], s[1], h[0], h[1], 56, 54, side), a = atan2(y - ey, x - ex), D = L.dim; L.dim = D * dim;
  L.part(); L.cap(...s, 24, ex, ey, 19, 'robe'); L.part(); L.cap(ex, ey, 19, x, y, 15, 'robe'); for (const u of [0.35, 0.62]) { const X = lerp(ex, x, u), Y = lerp(ey, y, u), r = lerp(18.4, 15.4, u); L.push(X, Y, a - PI / 2); L.plate([[-r, -2], [r, -2], [r, 2.4], [-r, 2.4]], 'gold', { bow: 0.9, bevel: 0.8 }); L.pop(); }
  hand(L, x, y, ha ?? a, side, kind, open); L.dim = D; return [x + cos(a) * 12, y + sin(a) * 12, a];
}
function eye(L, x, y, w, s, p, st) {
  const h = w * 1.12, lid = cl(p.lid ?? 0.12), [lx, ly] = p.look || [-0.4, 0.1], br = p.brow || 0; L.push(x, y);
  if (lid > 0.93) { for (let i = 0; i < 8; i++) { const a = i / 8 * PI, b = (i + 1) / 8 * PI, q = p.joy ? -1 : 1; L.cap(cos(a) * w * 0.9, q * sin(a) * h * 0.45, 1.8, cos(b) * w * 0.9, q * sin(b) * h * 0.45, 1.8, 'ink'); } L.pop(); return; }
  L.ball(0, 0, w * 1.06, h * 1.05, st > 0.5 ? 'ink' : 'skin2'); const top = lerp(-1, 0.75, lid), ti = max(0, br) * 0.55 * s, clip = (u, v) => v > top + u * ti - 0.02 * s;
  if (st > 0.5) { const g = p.glare ?? 1, A = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * PI * 2, u = cos(a) * 0.94, v = max(sin(a) * 0.94, top + 0.12 + u * ti); A.push([u * w, v * h]); } L.lamp(A, [1.08 * g, 0.72 * g, 0.12 * g]); L.lamp(A.map(([a, b]) => [a * 0.62 + lx * w * 0.1, b * 0.62 + h * 0.05]), [1.12 * g, 1.02 * g, 0.5 * g]); L.lampBall(lx * w * 0.42, h * 0.1 + ly * h * 0.2, w * 0.25, w * 0.27, [0.16, 0.06, 0.2]); }
  else { L.ball(0, 0, w, h, 'eye', { clip }); const ix = lx * w * 0.4, iy = ly * h * 0.35 + h * 0.06, ok = (r) => ({ clip: (u, v) => { const X = (ix + u * r) / w, Y = (iy + v * r * 1.1) / h; return X * X + Y * Y < 0.96 && Y > top + X * ti; } }); L.ball(ix, iy, w * 0.6, w * 0.66, 'iris', ok(w * 0.6)); L.ball(ix, iy, w * 0.36, w * 0.4, 'ink', ok(w * 0.36)); if (top < -0.4) L.lampBall(ix - w * 0.2, iy - h * 0.24, w * 0.17, w * 0.17, [1, 1, 1]); }
  L.pop();
}
function crown(L, x, y, a, st) {
  L.push(x, y, a); L.part(); L.ball(0, -17, 28, 17, 'velvet', { clip: (u, v) => v < 0.5 }); L.cap(0, -8, 5, 0, -33, 5, 'gold');
  L.part(); L.ball(0, -4, 33, 8, 'gold2', { clip: (u, v) => v < 0 }); L.part(); for (const [q, h] of [[-26, 24], [-13, 29], [0, 32], [13, 29], [26, 24]]) L.plate([[q - 8, -4], [q - 1.5, -h], [q + 1.5, -h], [q + 8, -4]], 'gold', { bevel: 1.6, bow: 0.5 });
  L.plate([[-33, -10], [-20, -5.5], [0, -4], [20, -5.5], [33, -10], [32, 4], [19, 8.5], [0, 10], [-19, 8.5], [-32, 4]], 'gold', { bevel: 2, bow: 0.7 }); L.cut(-31, 2, -18, 6.4, 1); L.cut(-18, 6.4, 0, 7.8, 1); L.cut(0, 7.8, 18, 6.4, 1); L.cut(18, 6.4, 31, 2, 1);
  L.ball(-1, 1.4, 6, 5, 'ruby'); L.ball(-17, -0.2, 4, 3.6, 'sapp'); L.ball(15, -0.2, 4, 3.6, 'emer'); L.ball(-28, -3, 2.6, 2.8, 'emer'); L.ball(27, -3, 2.6, 2.8, 'sapp'); L.lampBall(-3, -0.4, 1.4, 1, [1, 0.9, 0.9]);
  for (const [q, h] of [[-26, 25], [-13, 30], [13, 30], [26, 25]]) L.ball(q, -h, 3.6, 3.6, st > 0.5 ? 'porc' : 'eye'); L.part(); L.ball(0, -40, 6.5, 6.5, 'sapp'); L.ball(0, -33, 4, 2.4, 'gold'); L.lampBall(-2, -42, 1.6, 1.4, [1, 1, 1]); const q = L.pt(0, -20); L.pop(); return q;
}
function sceptre(L, x, y, a, p, t) {
  L.push(x, y, a); L.part(); L.cap(0, 44, 3.8, 0, -84, 3.8, 'gold', { flat: true, rings: 13, rw: 2 }); L.ball(0, 46, 7, 7, 'ruby'); L.ball(0, 39, 6, 3, 'gold');
  L.part(); for (const [q, r] of [[-52, 9], [-61, 11], [-70, 9]]) L.ball(0, q, r, 4.2, 'porc');       // isolatorer
  L.part(); L.cap(0, -100, 2.6, 0, -150, 1.2, 'steel'); L.part(); for (const [a1, b1, r] of [[-12, -86, 10], [12, -86, 10], [0, -94, 14], [0, -85, 12]]) L.ball(a1, b1, r, r * 0.9, 'gold');       // guldmolnet
  const g = p.charge || 0, B = [[3, -104], [-9, -87], [-1, -87], [-5, -72], [9, -92], [1, -92], [7, -104]]; L.part(); L.plate(B.map(([q, w]) => [q * 1.22, (w + 88) * 1.2 - 88]), 'ink', { bevel: 0 }); L.lamp(B, [1 + g * 0.2, 0.84 + g * 0.3, 0.2 + g * 0.6]);
  L.part(); L.ball(0, -150, 4.2, 4.2, 'steel'); if (g > 0.05) L.lampBall(0, -150, 3 + g * 4, 3 + g * 4, [1.1, 1.05, 0.75]); const tip = L.pt(0, -152); L.pop(); return tip;
}
function head(L, t, p, st) {
  const H = {}, m = cl(p.talk || 0, 0, 1.5), o = m * 19, J = o * 0.8, bo = p.bounce ?? sin(t * 5.2) * 1.4, w = p.wind || 0, sq = sin(t * 1.9 - 0.6) * 1.4;
  puff(L, [[30, -14, 19, 19], [38, 8, 18, 18], [30, 28, 15, 14], [-34, -22, 12, 12], [16, -34, 19, 16], [-14, -34, 19, 14]].map(([x, y, a, b]) => [x + w * 4, y + sq * 0.4, a, b]), { m: ['hr', 'hr2'] }); curl(L, 38 + w * 4, 8, 11, 1, 0.6, 1.3, 'hr3'); curl(L, 28 + w * 4, -18, 9, -1, 2.5, 1.2, 'hr3');
  L.part(); L.ball(-4, 0, 38, 36, 'skin'); L.ball(-7, 17, 34, 24, 'skin'); L.part(); L.ball(29, 4, 8.5, 11.5, 'skin'); L.ball(28, 5, 4.4, 7, 'skin2'); L.part(); L.ball(16, 14, 9.5, 6.5, 'cheek'); L.ball(-37, 12, 4.5, 6, 'cheek');
  // skägget följer käken ner
  puff(L, [[21, 24 + J * 0.4, 13, 13], [-34, 25 + J * 0.4, 9, 11], [14, 38 + J * 0.8, 16, 15], [-28, 39 + J * 0.8, 13, 13], [4, 52 + J, 16, 14], [-18, 52 + J, 15, 13], [-7, 66 + J + sq, 12, 12], [-8, 40 + J, 20, 14]], { m: ['hr', 'hr2'] }); curl(L, 14, 39 + J * 0.8, 9, 1, -0.6, 1.2, 'hr3'); curl(L, -9, 63 + J + sq, 7, -1, 2.6, 1.1, 'hr3'); for (const [a, b] of [[-25, -20], [-1, 1]]) L.cap(a, 42 + J, 0.6, b, 53 + J, 1.1, 'hr3');
  // munnen
  H.mouth = L.pt(-14, 27 + o * 0.45); L.part(); if (o > 1.5) { L.ball(-14, 25 + o * 0.45, 15 + o * 0.14, 3.6 + o * 0.62, 'ink'); L.plate([[-26, 21.5], [-2, 21.5], [-4, 26 + min(3, o * 0.16)], [-24, 26 + min(3, o * 0.16)]], 'tooth', { bevel: 1 }); if (o > 7) L.ball(-13, 25 + o * 0.9, 9.5, o * 0.22 + 1, 'tongue'); } else L.cap(-21, 27, 1.8, -8, 27.4, 1.8, 'ink');
  // ögonen
  eye(L, 6, -9, 11.5, 1, p, st); eye(L, -28, -9, 8.6, -1, p, st); H.eyeN = L.pt(5, -8); H.eyeF = L.pt(-28.5, -8);
  // mustaschen: två tvinnade horn som studsar
  const T = (s) => (s < 0 ? [[-20, 17, 8], [-33, 19 + bo * 0.4, 8.4], [-46, 14 + bo, 6.6], [-54, 4 + bo * 1.5, 4.8], [-52, -6 + bo * 1.8, 3.2], [-46, -7 + bo * 1.8, 2.2]] : [[-9, 17, 8.6], [5, 20 + bo * 0.4, 9.2], [20, 17 + bo, 7.6], [30, 7 + bo * 1.5, 5.4], [30, -4 + bo * 1.8, 3.6], [23, -6 + bo * 1.8, 2.4]]);
  for (const s of [1, -1]) { L.part(); const P = T(s); for (let i = 0; i + 1 < P.length; i++) L.cap(P[i][0], P[i][1] + 3, P[i][2], P[i + 1][0], P[i + 1][1] + 2.4, P[i + 1][2], 'hr2'); for (let i = 0; i + 1 < P.length; i++) L.cap(...P[i], P[i + 1][0], P[i + 1][1], P[i + 1][2] * 0.92, 'hr'); for (const q of [-1.6, 2.2]) for (let i = 0; i < 3; i++) L.cap(P[i][0] + (i ? 0 : s * 3), P[i][1] + q, 0.7, P[i + 1][0], P[i + 1][1] + q * 0.7, 0.7, 'hr3'); }
  L.part(); L.ball(-21, 5, 13, 11.5, 'nose'); L.lampBall(-26, 0.4, 2.8, 2, st > 0.5 ? [0.86, 0.7, 0.86] : [1, 0.95, 0.94]); H.nose = L.pt(-24, 6);
  puff(L, [[-17, -37, 11, 8], [-2, -40, 13, 9], [13, -38, 11, 8]], { m: ['hr', 'hr2'] });
  // de buskiga ögonbrynen guppar när han pratar
  const br = p.brow || 0, up = p.up || 0; for (const [x, s, n, q] of [[-28, -1, 4, up * 0.7], [5, 1, 5, up]]) { L.part(); const y = -25 - q * 9 + (p.lid > 0.9 ? 3 : 0) + max(0, br) * 4; L.push(x, y, s * -0.12 - br * 0.32 * s); L.ball(0, 2, s > 0 ? 17 : 13, 7, 'hr3'); for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; L.ball(u * (s > 0 ? 25 : 18), -1 - cos(u * 3) * 2.4, 7, 6.2, 'brow'); } tuft(L, s * (s > 0 ? 15 : 11), -1, s > 0 ? -0.5 : PI + 0.5, 13, 4.6, 'brow'); L.pop(); }
  const [cx, cy, ca] = p.crown || [0, 0, 0]; H.crown = crown(L, 2 + cx, -42 + cy, 0.06 + ca, st); H.head = L.pt(0, 0); return H;
}

export function drawKing(L, t, p = {}) {
  const at = (L.at = {}), st = cl(p.storm || 0), w = p.wind ?? 0.1, br = sin(t * 1.7) * 1.6, lag = sin(t * 1.35 - 0.9) * 2.4, sq = p.sq || 0, s = p.size ?? 1;
  for (const [n, c] of Object.entries(NIGHT)) L.mats[L.key.get(n)].c = st ? c.map((v, i) => lerp(BASE[n][i], v, st)) : BASE[n];
  L.push(0, -(p.hov ?? 24), 0, s); const lean = p.lean || 0, turn = (x, y) => { const Y = y + 90; return [x * cos(lean) - Y * sin(lean), -90 + x * sin(lean) + Y * cos(lean)]; }, up = () => { L.push(0, -90, lean); L.push(0, 90); }, down = () => { L.pop(); L.pop(); };
  // svansen av moln som släpar efter
  puff(L, [[168 + lag * 2, -22 + lag, 8, 7], [150 + lag * 1.6, -27 + lag * 0.7, 13, 11], [126 + lag, -32, 20, 16]]);
  // tronens ryggstöd: ett högt moln med guldsol överst
  puff(L, [[56, -96, 44, 40], [76, -126, 34, 34], [40, -150, 38, 36], [82, -160, 30, 30], [62, -190, 34, 30], [90, -196, 20, 20], [34, -198, 26, 24], [66, -216, 24, 20]].map(([x, y, a, b], i) => [x + lag * 0.3 * (i / 7), y, a, b])); curl(L, 88, -194, 13, 1, -1, 1.6); curl(L, 92, -152, 15, -1, 2.4, 1.6); curl(L, 88, -118, 16, 1, -0.6, 1.6);
  L.part(); for (let i = 0; i < 9; i++) { const a = -PI + i / 8 * PI, q = i % 2 ? 23 : 30; L.push(70 + lag * 0.3, -232, a + PI / 2); L.plate([[-4.4, -11], [0, -q], [4.4, -11]], 'gold', { bevel: 1.2 }); L.pop(); } L.part(); L.ball(70 + lag * 0.3, -232, 14, 14, 'gold'); L.ball(70 + lag * 0.3, -232, 8, 8, 'gold2', { in: 0.6 });
  // manteln faller över tronen och fladdrar
  up(); const f1 = sin(t * 2.1) * (2 + w * 9), f2 = sin(t * 2.1 - 0.8) * (3 + w * 14), wx = w * 26, HEM = [[-88, -84], [-66, -66], [-30, -60], [20, -58], [70, -56], [106 + wx * 0.4 + f1, -58 - w * 8], [138 + wx + f2, -74 - w * 26]];
  L.part(); L.plate([[-40, -202], [48, -204], [78 + f1 * 0.3, -168], [104 + wx * 0.5 + f1, -120 - w * 10], ...[...HEM].reverse(), [-76, -130]], 'cape', { bow: 0.75, bevel: 3 }); for (const [a, b, c, d] of [[64, -180, 96 + f1, -64], [78, -150, 122 + f2 + wx * 0.7, -72 - w * 18], [-52, -160, -72, -76]]) L.cut(a, b, c, d, 2); for (const [x, y] of [[86 + f1 * 0.6, -128], [98 + f1, -92], [116 + f2 * 0.8 + wx * 0.5, -84 - w * 10], [-66, -104]]) { L.push(x, y); L.plate([[0, -7], [1.8, -2], [7, -2], [3, 1.6], [4.6, 7], [0, 3.6], [-4.6, 7], [-3, 1.6], [-7, -2], [-1.8, -2]], 'gold', { bevel: 0.7 }); L.pop(); }
  ermine(L, HEM, 9);
  // kroppen: rund mage av moln i blå väst med guldknappar, guldskärp med en stor sten
  const by = br * 0.6; L.part(); L.ball(2, -128 + sq * 8, 66 + sq * 8, 58 - sq * 8 + by, 'robe'); L.part(); L.ball(-14, -128 + sq * 8, 40 + sq * 6, 52 - sq * 8 + by, 'cl2'); L.ball(-15, -131 + sq * 8, 38 + sq * 6, 49 - sq * 8 + by, 'cl'); for (const [x, y] of [[-31, -150], [-34, -132]]) L.ball(x, y, 4, 4, 'gold'); curl(L, -4, -138, 12, -1, 0.6, 1.4);
  L.part(); for (let i = 0; i < 12; i++) { const q = (u) => [lerp(-61, 66, u), -108 + sin(u * PI) * 11]; L.cap(...q(i / 12), 8.5, ...q((i + 1) / 12), 8.5, 'gold'); } for (let i = 1; i < 12; i += 1) { const u = i / 12; L.cut(lerp(-61, 66, u), -108 + sin(u * PI) * 11 - 6, lerp(-61, 66, u), -108 + sin(u * PI) * 11 + 6, 0.9); } L.part(); L.ball(-20, -99, 15, 13, 'gold'); L.ball(-20, -99, 10.5, 9, 'ruby'); L.lampBall(-24, -103, 2.6, 1.8, [1, 0.9, 0.9]); at.chest = L.pt(-14, -150); down();
  // tronen: stora tussar med snirklar, och armstödet på den närmaste sidan
  const b1 = sin(t * 1.9) * 1.6, b2 = sin(t * 1.9 + 2) * 1.6; puff(L, [[-104, -56 + b2, 25, 21], [108, -58 + b1, 27, 23], [-66, -46, 36, 28], [70, -50, 38, 30], [-28, -34 + b1, 40, 27], [30, -34 + b2, 42, 28], [-88, -32, 28, 19], [92, -34, 28, 20], [0, -24, 44, 21], [-46, -20, 28, 16], [52, -20, 30, 16]]);
  curl(L, -100, -54 + b2, 15, -1, PI, 1.9); curl(L, 104, -56 + b1, 17, 1, 0, 1.9); curl(L, -34, -34 + b1, 17, 1, 0.4, 1.9); curl(L, 40, -34 + b2, 18, -1, 2.4, 1.9); at.seat = L.pt(0, -10); at.under = [L.pt(-90, -12), L.pt(90, -12)];
  // små ben med snabelskor som dinglar
  for (const [x, ph, d] of [[-34, 0, 0.86], [-70, 1.8, 1]]) { const D = L.dim, a = sin(t * 2.6 + ph) * 0.22 * (1 - sq); L.dim = D * d; L.push(x, -78, a + 0.12); L.part(); L.cap(8, -8, 14, 0, 20, 11, 'robe2'); L.part(); L.ball(0, 23, 13, 6, 'fur'); L.part(); L.cap(0, 34, 11, -20, 37, 8, 'shoe'); L.cap(-20, 37, 8, -33, 29, 4.4, 'shoe'); L.cap(-33, 29, 4.4, -32, 20, 2.4, 'shoe'); L.part(); L.ball(-31, 17, 4.6, 4.6, 'gold'); L.pop(); L.dim = D; }
  // bortre armen med spiran, kragen, huvudet och den närmaste armen
  const hF = p.handF || [-128, -122], hN = p.handN || [84, -150], sF = turn(-48, -176), sN = turn(54, -174), aF = arm(L, sF, hF, 1, 'none', 0, 0.94);
  L.part(); L.ball(aF[0], aF[1], 12, 12, 'glove'); at.tip = sceptre(L, aF[0], aF[1], p.rod ?? -0.12, p, t); L.push(aF[0], aF[1], (p.rod ?? -0.12)); for (let i = 0; i < 4; i++) { L.part(); L.ball(1, 10.5 - i * 7, 9.5, 4.6, 'glove'); } L.pop(); at.handF = L.pt(aF[0], aF[1]);
  up(); const hd = p.head || [0, 0, 0]; ermine(L, [[-62, -186], [-46, -172], [-20, -163], [10, -162], [40, -170], [66, -186]], 15); L.part(); L.cap(-22, -156, 3, -12, -146, 3, 'gold'); L.cap(-2, -156, 3, -12, -146, 3, 'gold'); L.ball(-12, -142, 7.5, 7.5, 'sapp'); L.lampBall(-14.5, -145, 1.8, 1.4, [1, 1, 1]);
  L.push(-14 + hd[1], -226 + hd[2] + br * 0.7, hd[0], 1.08); Object.assign(at, head(L, t, p, st)); L.pop(); down();
  const aN = arm(L, sN, hN, p.bendN ?? -1, p.hush ? 'hush' : 'talk', p.open || 0, 1, p.hush ? -PI / 2 - 0.42 : undefined); at.handN = L.pt(aN[0], aN[1]); L.pop(); return at;
}
// Vila: han pladdrar på. Handen gapar i takt, kronan och mustaschen kommer efter, och ibland hämtar han andan.
export function chat(t, o = {}) {
  const q = t % 6.4, g = sm((q - 5.3) / 0.3) * (1 - sm((q - 6.1) / 0.3)), syl = abs(sin(t * 8.6)) * (0.55 + 0.45 * sin(t * 2.7 + 1)), talk = lerp(0.14 + 0.72 * syl, 0.35, g), n = sin(t * 1.35), st = o.storm || 0;
  return { hov: 24 + n * 6 + st * 14, head: [sin(t * 2.2) * 0.05 + 0.1 * g, sin(t * 1.1) * 3, -4 * g], lean: -0.02 + sin(t * 0.9) * 0.02 + 0.03 * g, talk, bounce: sin(t * 8.6 - 0.9) * 2.6 * (1 - g), lid: (t % 3.9) < 0.13 ? 1 : 0.24 + st * 0.04, look: [-0.5 + 0.25 * sin(t * 0.8), 0.15], brow: st, up: (0.4 + 0.6 * max(0, sin(t * 2.7))) * (1 - st * 0.6), handF: [-128 + sin(t * 1.35 - 0.5) * 3, -122 + sin(t * 1.35 - 0.7) * 4], rod: -0.14 + sin(t * 1.1) * 0.04, handN: [122 + sin(t * 2.7) * 8, -178 + cos(t * 2.1) * 11], open: 0.15 + 0.95 * syl * (1 - g), crown: [st * 5, -3 + sin(t * 1.35 - 0.9) * 3.4 - 3 * abs(sin(t * 4.3)), st * 0.16 + sin(t * 1.35 - 1.1) * 0.05], wind: 0.1 + 0.06 * sin(t * 0.8) + st * 0.35, glare: 0.95 + 0.07 * sin(t * 3), ...o };
}
// Segern: liten, vit och tyst. d = sekunder sedan han slutade storma. Fingret mot läpparna, kronan över örat.
export function hushPose(t, d) {
  const h = sm((d - 0.0) / 0.5), n = sin(t * 1.1); return { size: 0.64, storm: 0, hov: 20 + n * 5, head: [0.05 * n, 0, 2], lean: -0.02, talk: 0, bounce: n, lid: d > 0.7 ? 1 : 0.1, joy: 1, brow: -0.7, up: 0.5, handF: [-126, -112], rod: -0.06, handN: [lerp(84, -7, h), lerp(-150, -166, h)], hush: 1, bendN: 1, crown: [21 * h, 12 * h, 0.62 * h], wind: 0.04 };
}
