// THE EMPEROR'S SHADOW i hög upplösning, ritad med ljusmotorn i lit.js: kejsarens siluett (krona med fem uddar, hög krage, axelskydd
// med taggar, mantel) men av rök och bläck. Fållen löses upp och rinner ut över marken, i bröstet glöder en stulen stjärnskärva
// bredvid två tomma fattningar, och ur mörkret kommer rökarmar. Ögonen lyser. Han är lugn och har aldrig bråttom.
// drawShadow(L, t, pose) ritar i L:s aktuella koordinater, marken under honom i origo, vänd åt vänster, ungefär 330 enheter hög.
// Efteråt finns punkterna i L.at (skärmens pixlar): eyeN, eyeF, head, chest (skärvan), handN, handF, crown, shoN, shoF, arms (rökarmarnas spetsar).
//
// pose (allt valfritt):
//   head: [vinkel, dx, dy]   lean: kroppens lutning   size: hela figurens storlek (1)   rise: 0..1 hur långt upp ur marken han kommit
//   handF: [x, y] handen närmast hjälten   handN: [x, y] den andra   reach: 0..1 handen sträcks fram, spretande   curl: 0..1 fingrarna
//   eye: ögonens styrka (1)   lid: 0 öppna .. 1 smala   look: -1..1   shard: skärvans styrka (1), 0 = tom fattning
//   rage: 0..1 sista fasen: fler och längre rökarmar, starkare ögon   arms: 0..1 rökarmarnas längd   wind: manteln
//   fray: 0..1 hur mycket av honom som är bortblåst   light: 0..1 ljus i kanterna där han löses upp (guld), annars violett
import { Lit } from './lit.js';
import { joint } from './giant-fig.js';
const { sin, cos, PI, max, min, atan2, abs, floor, round, sqrt } = Math;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, u) => a + (b - a) * u, sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, h1 = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5453; return v - floor(v); };

const MATS = [['cape', '#241742', 0.3, 9, 0.08], ['cape2', '#170e2e', 0.2, 8, 0.08], ['lin', '#52163f', 0.25, 8, 0.1], ['lin2', '#2c0e2c', 0.15, 8, 0.1], ['robe', '#0e0820', 0.12, 8, 0.1], ['arm', '#2c2350', 0.42, 12, 0.35], ['arm2', '#1b1436', 0.32, 10, 0.35], ['smoke', '#170e2e', 0.1, 6, 0.1], ['smoke2', '#251844', 0.12, 6, 0.1],
  ['gold', '#80602c', 0.7, 14, 0.4], ['gold2', '#4c361e', 0.7, 12, 0.35], ['void', '#05030b', 0, 6, 0], ['claw', '#3c306e', 0.5, 12, 0.1], ['gem', '#8a2a5a', 1.2, 20, 0]];
export function newShadowLit(w, h) { const L = new Lit(w, h); for (const m of MATS) L.mat(...m); return L; }
export const LIGHT = { amb: [0.42, 0.34, 0.58], dirs: [{ d: [-0.75, -0.5, 0.55], c: [0.55, 0.52, 0.85] }, { d: [0.85, -0.35, 0.12], c: [1.9, 0.95, 1.8], rim: true }, { d: [-0.9, -0.3, 0.1], c: [0.7, 0.95, 1.9], rim: true }, { d: [0, 1, 0.3], c: [0.3, 0.12, 0.42] }] };
export const STORM = { amb: [0.34, 0.28, 0.54], dirs: [{ d: [-0.75, -0.5, 0.55], c: [0.42, 0.42, 0.72] }, { d: [0.85, -0.35, 0.12], c: [2.8, 0.9, 2.4], rim: true }, { d: [-0.9, -0.3, 0.1], c: [0.75, 0.85, 2.4], rim: true }, { d: [0, 1, 0.3], c: [0.4, 0.1, 0.5] }] };
// Lampan i bröstet: skärvan lyser upp kragen, händerna och hakan
export const shardLight = (at, k, p = {}, x0 = 0) => { const s = p.shard ?? 1; return s > 0.02 ? [{ x: at.chest[0] + x0, y: at.chest[1], z: 34 * k, r: 150 * k, c: [1.25 * s, 0.86 * s, 0.4 * s] }] : []; };

// Mjukt brus som går att lägga kant i kant (128 rutor): var röken har hål
const N = 128, FOG = (() => { const g = (n, s) => { const v = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * n, Y = y / N * n, i = floor(X), j = floor(Y), f = X - i, q = Y - j, u = f * f * (3 - 2 * f), w = q * q * (3 - 2 * q), h = (a, b) => h1((a % n) + (b % n) * 57.3, s); v[y * N + x] = lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), w); } return v; }, a = g(6, 3), b = g(14, 5), c = g(31, 7), o = new Float32Array(N * N); let lo = 1, hi = 0; for (let i = 0; i < o.length; i++) { o[i] = a[i] * 0.5 + b[i] * 0.32 + c[i] * 0.18; lo = min(lo, o[i]); hi = max(hi, o[i]); } for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo); return o; })();
export const fog = (x, y) => FOG[((floor(y) & 127) << 7) | (floor(x) & 127)];
// Lös upp det som är ritat: fållen och ytterkanterna alltid lite, resten med fray. Kanten runt hålen glöder.
function dissolve(L, x0, y0, k, t, fray, light) {
  const { w, h, id, er, eg, eb } = L, e0 = [0.34 + light * 1.0, 0.14 + light * 0.78, 0.62 - light * 0.02], fx = t * 9, fy = t * 34;
  for (let y = max(0, L.y0); y <= min(h - 1, L.y1); y++) { const Y = (y - y0) / k, hem = cl((Y + 78) / 84), base = hem * hem * 0.66 + fray * 0.8, ink = 1 - 0.72 * cl((Y + 170) / 175) ** 1.3; for (let x = max(0, L.x0); x <= L.x1; x++) { const i = y * w + x; if (!id[i] || er[i] > 0.7) continue; const X = (x - x0) / k, side = cl((abs(X - 6) - 86) / 90), e = base + side * side * 0.5; L.k[i] *= ink; if (e < 0.03) continue; const n = fog(X * 1.15 + 640 + fx * (X > 0 ? -1 : 1) * 0.5, Y * 0.72 + fy + 640); if (n < e) { id[i] = 0; er[i] = eg[i] = eb[i] = 0; } else if (n < e + 0.045 + light * 0.05) { er[i] = e0[0]; eg[i] = e0[1]; eb[i] = e0[2]; } } }
}

// Handen: pansarhandske med fyra långa fingrar som smalnar av till klor. spread = hur mycket de spretar, curl = hur mycket de böjs åt sidan s
function hand(L, x, y, a, s, spread, curl) {
  L.push(x, y, a - PI / 2); L.part(); L.plate([[-15, -14], [15, -14], [19, -1], [-19, -1]], 'arm', { bow: 0.8, bevel: 2 }); L.plate([[-19, -3], [19, -3], [18, 1.4], [-18, 1.4]], 'gold', { bow: 0.8, bevel: 0.8 });
  L.part(); L.cap(s * -11, 7, 4.8, s * -20, 17, 3.6, 'claw'); L.cap(s * -20, 17, 3.6, s * (-20 + curl * 9), 30, 0.7, 'claw');
  for (let i = 0; i < 4; i++) { const u = i / 3 - 0.5, q = u * spread + s * curl * 0.2, bx = u * 23, ex = bx + sin(q) * 19, ey = 13 + cos(q) * 19, r = q + s * curl * 1.1; L.part(); L.cap(bx, 10, 5.2, ex, ey, 4, 'arm2'); L.cap(ex, ey, 4, ex + sin(r) * 22, ey + cos(r) * 22, 0.8, 'claw'); }
  L.part(); L.ball(0, 7, 14, 11, 'arm2'); L.plate([[-10, 0], [10, 0], [6, 11], [0, 14], [-6, 11]], 'arm', { bevel: 2, bow: 0.6 }); L.pop();
}
// En arm: vid ärm som smalnar av mot handleden, med tyg som hänger och löses upp
function arm(L, s, h, side, p, spread, curl, t) {
  const [ex, ey, x, y] = joint(s[0], s[1], h[0], h[1], 62, 60, side), a = atan2(y - ey, x - ex), wv = sin(t * 1.4 + side) * 5; L.part();
  const mx = lerp(ex, x, 0.55), my = lerp(ey, y, 0.55); L.plate([[ex - 10, ey - 6], [mx, my - 4], [lerp(ex, x, 0.86), lerp(ey, y, 0.86) + 2], [lerp(ex, x, 0.7) + 5 + wv * 0.4, my + 44], [mx + 7 + wv, my + 74], [lerp(ex, x, 0.25) + 9 + wv, ey + 58], [ex + 6, ey + 34]], 'lin2', { bow: 0.8, bevel: 2 }); for (const u of [0.35, 0.6]) L.cut(lerp(ex, x, u), lerp(ey, y, u), lerp(ex, x, u) + 7 + wv, lerp(ey, y, u) + 54, 1.6);
  L.part(); L.cap(...s, 22, ex, ey, 14, 'cape'); L.cap(ex, ey, 14, x, y, 11, 'cape'); L.cut(s[0] + 4, s[1] + 10, ex + 5, ey - 4, 1.4); L.part(); L.cap(lerp(ex, x, 0.3), lerp(ey, y, 0.3), 14.5, x, y, 11, 'arm', { flat: true, rings: 12, rw: 2.2 }); L.part(); L.push(ex, ey, a - PI / 2); L.plate([[-13, 4], [-9, -10], [0, -20], [9, -10], [13, 4], [0, 13]], 'arm', { bevel: 2, bow: 0.6 }); L.pop();
  hand(L, x, y, a, side, spread, curl); return [x + cos(a) * 16, y + sin(a) * 16, a];
}
// En rökarm som ringlar sig. claw = har en hand ytterst
function tendril(L, x, y, a, len, w, t, ph, bend, claw) {
  if (len < 8) return L.pt(x, y); const n = 11; L.part(); for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, s = len / n; a += bend / n + sin(t * 1.7 + ph - i * 0.75) * 0.13 * (0.4 + u); const X = x + cos(a) * s, Y = y + sin(a) * s, r0 = w * (1 - u) ** 0.8 + 2.4, r1 = w * (1 - v) ** 0.8 + 2.4; L.cap(x, y, r0, X, Y, r1, i % 3 === 1 ? 'smoke2' : 'smoke'); x = X; y = Y; }
  if (claw) { L.push(x, y, a - PI / 2, claw); for (let i = 0; i < 4; i++) { const u = i / 3 - 0.5, q = u * 1.5 + sin(t * 2.2 + ph + i) * 0.1, ex = u * 9 + sin(q) * 15, ey = cos(q) * 15, r = q - u * 1.6; L.cap(u * 7, 0, 4, ex, ey, 2.8, 'smoke2'); L.cap(ex, ey, 2.8, ex + sin(r) * 16, ey + cos(r) * 16, 0.6, 'smoke2'); } L.ball(0, 0, 7, 6, 'smoke2'); L.pop(); } else { for (let i = 0; i < 7; i++) { a += bend * 0.16 + 0.2; const X = x + cos(a) * 7, Y = y + sin(a) * 7; L.cap(x, y, 2.4 * (1 - i / 7) + 0.3, X, Y, 2.4 * (1 - (i + 1) / 7) + 0.2, 'smoke2'); x = X; y = Y; } }
  return L.pt(x, y);
}
// Fyruddig skärva: långa uddar upp och ner
const star4 = (r, a = 0, m = 0.27) => { const P = []; for (let i = 0; i < 8; i++) { const b = a + i * PI / 4 - PI / 2, q = i % 2 ? r * m : i % 4 === 0 ? r : r * 0.68; P.push([cos(b) * q, sin(b) * q]); } return P; };
export { star4 };
// Ett veck: en remsa genom punkterna [x, y, halva bredden], rad för rad, med mjuka fåror på längden. n = antal fåror
function strip(L, P, m, ph = 0, n = 2) {
  const T = L.t, Q = P.map(([x, y, w]) => [...L.pt(x, y), w * T.k]), mi = L.key.get(m), y0 = Q[0][1], y1 = Q[Q.length - 1][1]; let a = 1e9, z = -1e9; for (const q of Q) { a = min(a, q[0] - q[2]); z = max(z, q[0] + q[2]); } const B = L.box(a, y0, z, y1); if (!B) return; L.part();
  for (let y = B[1]; y <= min(B[3], y1); y++) { let i = 0; while (i < Q.length - 2 && Q[i + 1][1] < y) i++; const A = Q[i], C = Q[i + 1], q = cl((y - A[1]) / (C[1] - A[1] || 1)), sl = (C[0] - A[0]) / (C[1] - A[1] || 1), c = lerp(A[0], C[0], q), w = lerp(A[2], C[2], q), v = (y - y0) / (y1 - y0);
    for (let x = max(0, round(c - w)); x < min(L.w, round(c + w)); x++) { const u = (x + 0.5 - c) / w, g = sin(u * n * PI + ph + v * 1.4) * 0.5 * min(1, v * 3); L.put(x, y, mi, cl(u * 0.9 + g * 0.5, -0.97, 0.97), -sl * u * 0.4 - 0.05, 1 - max(0, -cos(u * n * PI + ph + v * 1.4)) * 0.45 * min(1, v * 3)); } }
}
function socket(L, x, y, r) { L.part(); L.ball(x, y, r, r, 'gold2', { in: 0.62 }); L.ball(x, y, r * 0.66, r * 0.66, 'void'); for (const a of [0.8, 2.4, 3.9, 5.5]) L.cap(x + cos(a) * r * 0.8, y + sin(a) * r * 0.8, 1.6, x + cos(a) * r * 1.35, y + sin(a) * r * 1.35, 1, 'gold2'); }

function head(L, t, p, rg) {
  const H = {}, lid = cl(p.lid ?? 0.12), e = (p.eye ?? 1) * (1 + 0.06 * sin(t * 7) + rg * 0.12), lk = (p.look ?? 0) * 2;
  // kronan bakom: bakre uddar
  L.part(); for (const [x, h, l] of [[-15, 27, -4], [14, 27, 5]]) L.plate([[x - 6, -34], [x + l, -34 - h], [x + 6, -34]], 'gold2', { bevel: 1.2 });
  // hjälmen, med kindplåtar som går ihop till en spets
  L.part(); L.ball(2, -8, 30, 31, 'arm2'); L.part(); L.plate([[-31, -14], [-33, 12], [-22, 30], [-12, 41], [-3, 30], [15, 27], [27, 12], [29, -10], [20, -26], [-22, -26]], 'arm', { bow: 0.75, bevel: 3 });
  // visiret: ett djupt svart gap
  L.part(); L.plate([[-34, -16], [16, -17], [15, 6], [-1, 8], [-7, 30], [-15, 30], [-20, 9], [-33, 6]], 'void', { bevel: 0 }); L.part(); L.plate([[-35, -21], [-12, -14], [18, -22], [19, -15], [-11, -7], [-35, -14]], 'arm', { bevel: 1.6, tilt: [-0.2, -0.4] }); L.plate([[-14, -13], [-9, -13], [-9.5, 14], [-11.5, 20], [-13.5, 14]], 'arm', { bevel: 1.2, bow: 0.6 });
  // ögonen: sneda springor som fladdrar uppåt i ytterkanten
  const f = sin(t * 9) * 1.5, g = sin(t * 11 + 1) * 1.5, q = 1 - lid * 0.72, O = [1.2 * e, 0.62 * e, 0.16 * e], I = [1.3 * e, 1.15 * e, 0.72 * e]; L.part();
  const N1 = [[-7, 3], [3, 4.4 * q + 1], [12, -1], [18 + f, -11 - f - rg * 5], [11, -7 * q - 1], [-1, -3 * q]], F1 = [[-15, 3], [-22, 4.4 * q + 1], [-28, -1], [-33 - g * 0.5, -10 - g - rg * 4], [-27, -7 * q - 1], [-19, -3 * q]];
  if (e > 0.03) for (const [P, cx, cy, n] of [[N1, 5, -0.5, 'eyeN'], [F1, -22, -0.5, 'eyeF']]) { L.lamp(P.map(([x, y]) => [x + lk * 0.4, y]), O); L.lamp(P.map(([x, y]) => [cx + (x - cx) * 0.6 + lk, cy + (y - cy) * 0.56 + 0.4]), I); H[n] = L.pt(cx, cy); } else { H.eyeN = L.pt(5, 0); H.eyeF = L.pt(-22, 0); }
  // kronan: ringen och tre främre uddar, den i mitten högst
  L.part(); for (const [x, h, l] of [[-25, 30, -9], [23, 30, 9], [-1, 58, 0]]) { L.plate([[x - 8.5, -31], [x + l, -33 - h], [x + 8.5, -31]], 'gold', { bevel: 2, bow: 0.4 }); L.cut(x, -34, x + l * 0.8, -33 - h * 0.7, 1); }
  L.part(); L.plate([[-34, -37], [-14, -32], [12, -32], [31, -38], [30, -25], [12, -19], [-14, -19], [-33, -24]], 'gold', { bevel: 2.4, bow: 0.7 }); L.cut(-32, -27, -14, -22, 1); L.cut(-14, -22, 12, -22, 1); L.cut(12, -22, 29, -28, 1); L.plate([[-1, -34], [5, -26], [-1, -18], [-7, -26]], 'gem', { bevel: 2 }); for (const x of [-22, 20]) L.ball(x, -29.4, 2.6, 2.6, 'void');
  H.head = L.pt(0, 0); H.crown = L.pt(-1, -86); H.tips = [L.pt(-34, -62), L.pt(-1, -90), L.pt(32, -62)]; return H;
}

export function drawShadow(L, t, p = {}) {
  const at = (L.at = {}), rg = cl(p.rage || 0), w = (p.wind ?? 0.15) + rg * 0.35, br = sin(t * 1.15) * 2.2, s = p.size ?? 1, lean = p.lean || 0, sh = p.shard ?? 1, O = L.pt(0, 0), K = L.t.k * s, ri = p.rise ?? 1, dn = (1 - ri) * 330;
  L.push(0, dn, 0, s); const f = (i, a = 1) => sin(t * 1.5 - i * 0.7) * (3 + w * 14) * a;
  const turn = (x, y) => [x * cos(lean) - y * sin(lean), x * sin(lean) + y * cos(lean)], up = () => L.push(0, 0, lean), down = () => L.pop();
  // rökarmarna bakom honom: två korta när han vilar, sex långa med klor i sista fasen
  const al = p.arms ?? 0.42 + rg * 0.58, A = at.arms = []; for (const [x, y, a, l, b, ph, c, r] of [[52, -214, -0.55, 150, 1.5, 0, 0.9, 0], [-48, -212, -2.5, 118, -1.7, 2, 0.8, 0], [60, -190, 0.05, 165, -1.0, 4, 1, 1], [40, -226, -1.0, 150, 1.4, 1, 0.9, 1], [-44, -170, -3.0, 130, 1.2, 5, 0.9, 1], [70, -150, 0.35, 150, -1.5, 3, 1, 1]]) { const q = r ? al * rg : al; if (q > 0.06) A.push(tendril(L, x, y, a + sin(t * 0.8 + ph) * 0.12, l * q, 13 + rg * 3, t, ph, b, rg > 0.4 ? c * sm((rg - 0.4) / 0.4) : 0)); }
  // manteln: tunga veck från axlarna, som breder ut sig och släpar åt höger
  up(); const FO = [[0, 1], [10, 1], [1, 0], [9, 0], [2, 1], [8, 1], [3, 0], [7, 0], [4, 1], [6, 1], [5, 0]]; down();
  for (const [i, c] of FO) { const u = i / 10, q = u - 0.5, a = turn(lerp(-58, 64, u), -232 + abs(q) * 16), m = [lerp(-92, 104, u) + f(i, 0.5) + w * 10, -112], b = [lerp(-140, 168, u) + f(i) + w * 22 * (0.4 + u), 10 - abs(q) * 6]; strip(L, [[...a, 11], [lerp(a[0], m[0], 0.5) - q * 6, -172, 14], [...m, 17], [lerp(m[0], b[0], 0.5) - q * 5, -52, 20], [...b, 23]], c ? 'cape' : 'cape2', i * 1.3); }
  // öppningen fram: mörk dräkt som bara fortsätter ner i marken
  up(); L.part(); L.plate([[-38, -150], [36, -150], [46 + f(4, 0.3), -70], [58 + f(5, 0.4), 6], [-64 + f(3, 0.4), 6], [-50 + f(2, 0.3), -70]], 'robe', { bow: 0.8, bevel: 2 }); for (const [a, b] of [[-22, -34], [-2, -4], [18, 28]]) L.cut(a, -138, b + f(3, 0.3), 0, 2);
  L.part(); L.plate([[-20, -140], [14, -140], [17 + f(4, 0.2), -74], [10 + f(4, 0.3), -40], [-3 + f(4, 0.3), -24], [-18 + f(3, 0.3), -42], [-24 + f(3, 0.2), -76]], 'lin', { bow: 0.7, bevel: 2 }); L.plate([[-24 + f(3, 0.2), -76], [-21 + f(3, 0.2), -78], [-3 + f(4, 0.3), -33], [14 + f(4, 0.2), -76], [17 + f(4, 0.2), -74], [-3 + f(4, 0.3), -24]], 'gold2', { bevel: 1 });
  // kragen: två höga spetsar med foder i vinrött
  L.part(); L.plate([[-50, -214], [-76, -300 + br], [-40, -272 + br], [-6, -252], [32, -272 + br], [72, -302 + br], [54, -212]], 'lin', { bow: 0.5, bevel: 3 }); L.plate([[-76, -300 + br], [-40, -272 + br], [-42, -264 + br], [-70, -284 + br]], 'gold', { bevel: 1.2 }); L.plate([[72, -302 + br], [32, -272 + br], [34, -264 + br], [66, -286 + br]], 'gold', { bevel: 1.2 }); L.cut(-62, -278 + br, -44, -222, 1.6); L.cut(58, -278 + br, 48, -222, 1.6);
  // bröstplåten
  L.part(); L.plate([[-46, -226 + br], [46, -226 + br], [44, -186 + br], [32, -142], [-36, -142], [-49, -186 + br]], 'arm2', { bow: 0.85, bevel: 3 }); L.part(); L.plate([[-42, -224 + br], [-6, -230 + br], [40, -224 + br], [37, -192 + br], [16, -170 + br], [-5, -160 + br], [-26, -170 + br], [-45, -192 + br]], 'arm', { bow: 0.7, bevel: 3 }); for (const y of [-160, -151]) L.cut(-36, y, 32, y, 1.2);
  L.part(); L.plate([[-40, -147], [36, -147], [35, -135], [-39, -135]], 'gold', { bow: 0.8, bevel: 2 }); L.plate([[-3, -151], [6, -141], [-3, -131], [-12, -141]], 'gold', { bevel: 2 });
  socket(L, -24, -176 + br, 9); socket(L, 14, -176 + br, 9);      // de två tomma
  const cy = -203 + br, pu = 1 + 0.05 * sin(t * 2.4) + rg * 0.12 * sin(t * 6); L.part(); L.ball(-5, cy, 20, 20, 'gold', { in: 0.74 }); L.ball(-5, cy, 15.4, 15.4, 'void'); L.push(-5, cy); if (sh > 0.02) { const a = sin(t * 0.9) * 0.12; L.lamp(star4(25 * pu, a), [1.15 * sh, 0.84 * sh, 0.34 * sh]); L.lamp(star4(16 * pu, a, 0.34), [1.3 * sh, 1.2 * sh, 0.86 * sh]); } at.chest = L.pt(0, 0); L.pop();
  // mantelns framkanter över axlarna
  for (const [i, x0, x1, x2] of [[0, -50, -70, -108], [10, 52, 76, 124]]) { const v = f(i, 0.6), m = i ? 1 : -1; strip(L, [[x0, -228 + br, 14], [x1 - 5 * m, -170, 17], [x1 + v * 0.3, -120, 19], [lerp(x1, x2, 0.6) + v * 0.6, -54, 24], [x2 + v + w * 12, 8, 30]], 'cape', i ? 2 : 0.6, 3); }
  down();
  const hF = p.handF || [-104, -128], hN = p.handN || [98, -120], re = p.reach || 0, sF = turn(-59, -212 + br), sN = turn(60, -212 + br);
  const aN = arm(L, sN, hN, -1, p, 0.7, p.curlN ?? 0.75, t + 2),
    aF = arm(L, sF, hF, 1, p, 0.7 + re * 0.75, p.curl ?? 0.75 - re * 0.6, t);
  // axelskydden: två lager plåt och en krökt tagg
  up(); for (const [x, m] of [[60, 1], [-56, -1]]) { L.part(); L.plate([[x - 14 * m, -236 + br], [x + 14 * m, -240 + br], [x + 43 * m, -278 + br], [x + 34 * m, -226 + br]], 'arm', { bevel: 2, bow: 0.5 }); L.part(); L.ball(x + 5 * m, -219 + br, 31, 20, 'arm2'); L.part(); L.ball(x + 2 * m, -227 + br, 30, 19, 'arm'); L.part(); L.ball(x + 2 * m, -227 + br, 30, 19, 'gold', { clip: (u, v) => u * u + v * v > 0.74 && v > 0.1 }); L.ball(x + 2 * m, -231 + br, 4, 4, 'gold'); }
  const hd = p.head || [0, 0, 0]; L.push(-10 + hd[1], -260 + hd[2] + br, hd[0], 1.12); Object.assign(at, head(L, t, p, rg)); L.pop(); at.shoN = L.pt(60, -240); at.shoF = L.pt(-56, -240); down();
 at.handF = L.pt(aF[0], aF[1]); at.handN = L.pt(aN[0], aN[1]); L.pop();
  dissolve(L, O[0], O[1], K, t, p.fray || 0, p.light || 0); at.foot = [O[0] + 8 * K, O[1] - 8 * K]; return at;
}
// Vila: han står stilla och väger lite, tyngden på blicken. Den främre handen är halvt lyft, som om han väntar på att få något.
export function loom(t, o = {}) {
  const n = sin(t * 0.8), r = o.rage || 0; return { head: [0.02 + n * 0.025, n * 1.6, 0], lean: -0.015 + sin(t * 0.55) * 0.014 - r * 0.03, eye: 1, lid: (t % 5.3) < 0.16 ? 0.85 : 0.14, look: sin(t * 0.45) * 0.5 - 0.3, handF: [-112 + sin(t * 0.9) * 4 - r * 14, -136 + sin(t * 1.1) * 5 - r * 26], curl: 0.6 + 0.2 * sin(t * 1.3) - r * 0.2, reach: r * 0.4, handN: [100 + sin(t * 0.7 + 1) * 4 + r * 10, -122 + sin(t * 0.9 + 1) * 4 - r * 22], wind: 0.15 + 0.08 * sin(t * 0.6), size: 1 + r * 0.08, shard: 0.94 + 0.08 * sin(t * 2.4) + r * 0.22 * sin(t * 6), ...o };
}

// ---------- Rök och bläck på duken (utanför ljusmotorn) ----------
export function blob(c, x, y, r, col) { c.fillStyle = col; for (let j = -floor(r); j <= r; j++) { const w = sqrt(max(0, r * r - j * j)); c.fillRect(round(x - w), round(y + j), max(1, round(2 * w)), 1); } }
// En tunga av svart eld: bred nedtill, spetsig och vajande upptill. lean = hur mycket den dras åt höger
export function flame(c, x, y, w, h, t, ph, col, lean = 0.2) { c.fillStyle = col; for (let j = 0; j < h; j++) { const u = j / h, q = w * (1 - u) ** 0.75 * (0.82 + 0.18 * sin(u * 9 - t * 6 + ph)), X = x + (sin(u * 4.2 - t * 3.1 + ph) * 0.22 * u + lean * u * u) * h * 0.55; if (q > 0.4) c.fillRect(round(X - q), round(y - j), max(1, round(2 * q)), 1); } }
// Mörkret som brinner kring honom: tungor bakom kronan, axlarna och manteln, och lösa flagor som stiger. x0 = lagrets plats, back = det som ligger bakom honom
export function fumes(c, at, k, t, x0 = 0, back = false, a = 1, rage = 0) {
  if (a <= 0) return; const G = (1 + rage * 0.35) * a, F = at.foot, N2 = at.shoN, F2 = at.shoF, C = at.head;
  if (back) { const S = [[C[0] + 4 * k, C[1] - 14 * k, 42, 96, 0], [C[0] - 26 * k, C[1] - 4 * k, 27, 82, 1], [C[0] + 34 * k, C[1] - 4 * k, 28, 90, 2], [N2[0], N2[1] + 26 * k, 30, 104, 3], [N2[0] + 26 * k, N2[1] + 50 * k, 26, 92, 4], [F2[0], F2[1] + 26 * k, 26, 92, 5], [F2[0] - 20 * k, F2[1] + 54 * k, 20, 74, 6]]; for (let i = 0; i < 5; i++) { const u = i / 4; S.push([lerp(N2[0] + 24 * k, F[0] + 146 * k, u), lerp(N2[1] + 90 * k, F[1], u), 24, 78 - u * 22, 7 + i], [lerp(F2[0] - 16 * k, F[0] - 136 * k, u), lerp(F2[1] + 90 * k, F[1], u), 19, 62 - u * 18, 13 + i]); }
    for (const [col, m, d] of [['#40267a', 1.16, 0], ['#241448', 1, 1], ['#0f0822', 0.66, 2]]) for (const [x, y, w, h, i] of S) { const p = 0.72 + 0.28 * sin(t * 2.3 + i * 1.9); flame(c, x + x0, y + d * k, w * k * m * G ** 0.5, h * k * m * p * G, t, i * 2.4, col); } }
  else for (const [q, w, h, i] of [[at.tips[0], 4, 26, 0], [at.tips[1], 4.6, 30, 1], [at.tips[2], 4, 26, 2]]) flame(c, q[0] + x0, q[1] + 7 * k, w * k, h * k * (0.7 + 0.3 * sin(t * 3 + i * 2)) * G, t, i * 1.7, '#0a0618');
  const n = back ? 16 : 9; for (let i = 0; i < n; i++) { const v = t * (0.3 + h1(i, 8) * 0.22) + h1(i, 3), q = v - floor(v), id = floor(v) * n + i, l = h1(id, 5), X = lerp(F[0] - 150 * k, F[0] + 170 * k, l) + x0 + sin(q * 6 + id) * 12 * k * q + q * 24 * k, Y = lerp(F[1] - 20 * k, C[1] - 60 * k, h1(id, 6) * (1 - abs(l - 0.5) * 1.3)) - q * 90 * k, s = round((2 + h1(id, 7) * 5) * k * (1 - q) * a); if (s < 1) continue; c.fillStyle = '#3d2470'; c.fillRect(round(X), round(Y), s + 1, s); c.fillStyle = '#0a0618'; c.fillRect(round(X), round(Y) + 1, s, s); }
}
// Bläckpölen: mörkret som rinner ut från fållen, med fingrar som söker sig ut. r = halva bredden, y = marken
export function pool(c, x, y, r, k, t, a = 1, look = 0) {
  if (r < 2 || a <= 0) return; const H = max(2, r * 0.1); for (const [col, e] of [['#3c2470', 1.5 * k], ['#0a0618', 0]]) { c.globalAlpha = a; c.fillStyle = col; for (let j = -H - e; j <= H + e; j++) { const w = (r + e) * sqrt(max(0, 1 - (j / (H + e)) ** 2)); c.fillRect(round(x - w + sin(j * 0.9 + t * 1.3) * 3 * k), round(y + j), round(2 * w + sin(j * 1.7 - t) * 3 * k), 1); }
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, v = (h1(i, 11) - 0.45) * 1.7, L = r * (0.28 + h1(i, 12) * 0.5) * (0.8 + 0.2 * sin(t * 0.9 + i * 2)) * (s < 0 ? 1 + look : 1), x1 = x + s * r * sqrt(max(0, 1 - v * v)) * 0.93, y1 = y + v * H, n = 26; for (let q = 0; q < n; q++) { const u = q / n, h = (1 - u) ** 1.2 * (3.4 + h1(i, 13) * 3) * k + e * 0.6; c.fillRect(round(x1 + s * u * L), round(y1 + sin(u * 5 + i + t * 0.8) * 3 * k * u - h / 2), Math.ceil(L / n) + 1, max(1, round(h))); } } } c.globalAlpha = 1;
}
// Skenet från ögonen och skärvan
export function halo(c, at, k, p = {}, a = 1, x0 = 0, glow) { const e = (p.eye ?? 1) * (1 - 0.6 * cl(p.lid ?? 0)) * a, r = p.rage || 0; if (!glow) return; for (const q of [at.eyeN, at.eyeF]) glow(c, q[0] + x0, q[1], (30 + r * 12) * k, '255,150,40', 0.62 * e); const s = (p.shard ?? 1) * a; glow(c, at.chest[0] + x0, at.chest[1], (62 + r * 26) * k, '255,214,120', 0.5 * s); }
