// THE SHIVERING GIANT i hög upplösning, ritad med ljusmotorn i lit.js: en frostjätte med iskristaller på ryggen, vit päls över
// axlarna, istappsskägg, och ovanpå det grön toppluva, randig halsduk och röda vantar. Han fryser, så han huttrar.
// drawGiant(L, t, pose) ritar i L:s aktuella koordinater, fötterna i origo, vänd åt vänster, ungefär 330 enheter hög.
// Efteråt finns punkterna i L.at (skärmens pixlar): eyeN, eyeF, head, nose, mouth, chest, handN, handF, hat, belly.
//
// pose (allt valfritt):
//   head: [vinkel, dx, dy]   lean: kroppens lutning   dy: kroppen sänks   sit: 0 stående .. 1 sitter ner   shiver: 0..1 huttrar
//   handN, handF: [x, y] vantarna (N = den närmaste, på höger sida)   puff: 0..1 bröstet fyllt med luft
//   lid: 0 öppen .. 1 stängd   glare: 0..1.3 ögonen lyser   brow: -1 snäll .. 1 arg   talk: 0..1.4 munnen   happy: 0..1
//   hat: [dx, dy, vinkel] luvans flykt   wind: halsdukens och luvans lutning bakåt   crys: 0..1 kristallerna   dmg: 0..1
//   mug: muggen i handen   crack: 0..1 sprickorna lyser   cover: null eller (x, y) -> 1 snö och sten, 2 glödande kant, 0 fri
import { Lit } from './lit.js';
const { sin, cos, PI, max, min, hypot, atan2, acos, abs } = Math;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, u) => a + (b - a) * u, h1 = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5453; return v - Math.floor(v); };

const MATS = [['ice', '#669cd8', 0.5, 14, 0.12], ['ice2', '#4a78bc', 0.4, 12, 0.15], ['pale', '#94c4ec', 0.4, 12, 0.08], ['fur', '#eef4ff', 0.08, 6, 0.14], ['fur2', '#b9cbee', 0.06, 6, 0.16], ['fur3', '#8398cc', 0.05, 6, 0.2], ['crys', '#8fdcf8', 0.75, 20, 0.05], ['crys2', '#4a94dc', 0.7, 18, 0.05], ['crys3', '#2f66b8', 0.8, 14, 0.05],
  ['hat', '#2f9a6a', 0.06, 6, 0.4], ['hat2', '#1f7458', 0.05, 6, 0.4], ['red', '#e0403c', 0.08, 6, 0.35], ['red2', '#a82a3a', 0.06, 6, 0.35], ['white', '#fff8ee', 0.08, 6, 0.25], ['nose', '#f2503f', 0.45, 16, 0], ['dusk', '#131f56', 0.05, 6, 0], ['dusk2', '#35579e', 0.08, 6, 0.1], ['skirt', '#4a4e94', 0.06, 6, 0.3], ['skirt2', '#33366e', 0.05, 6, 0.3], ['belt', '#7a4630', 0.4, 12, 0.3], ['gold', '#f2b632', 1.1, 16, 0.3], ['boot', '#5b3a48', 0.3, 10, 0.4], ['ink', '#141a3a', 0.1, 6, 0], ['tooth', '#f4fbff', 0.6, 12, 0], ['rock', '#5a6690', 0.1, 6, 0.9], ['snow', '#e6f0ff', 0.12, 6, 0.1], ['wood', '#a8683a', 0.3, 10, 0.4]];
export function newGiantLit(w, h) { const L = new Lit(w, h); for (const m of MATS) L.mat(...m); return L; }

// Tofsar av päls. a = vart spetsen pekar, len = längd, w = halva bredden
export function tuft(L, x, y, a, len, w, m) { L.push(x, y, a - PI / 2); L.plate([[-w, -w * 0.5], [w, -w * 0.5], [w * 0.8, len * 0.45], [w * 0.1, len], [-w * 0.7, len * 0.5]], m, { bow: 0.7, bevel: 1.2 }); L.pop(); }
// En kristall: två fasetter och en ljus egg
function crystal(L, x, y, a, len, w, br = 0) { if (len < 5) return; L.push(x, y, a); L.part(); const T = br ? [[-w * 0.5, -len * 0.62], [0, -len * 0.5], [w * 0.4, -len * 0.7]] : [[0, -len]]; L.plate([[-w, 0], [-w * 0.86, -len * 0.55], ...T, [w * 0.9, -len * 0.48], [w, 0]], 'crys2', { bevel: 1.4, tilt: [0.35, -0.1] }); L.plate([[-w, 0], [-w * 0.86, -len * 0.55], T[0], [-w * 0.08, -len * 0.4], [0, 0]], 'crys', { bevel: 1, tilt: [-0.42, -0.35] }); L.plate([[w * 0.45, 0], [w * 0.4, -len * 0.42], [w * 0.9, -len * 0.48], [w, 0]], 'crys3', { bevel: 0.6, tilt: [0.6, 0] }); L.cut(-w * 0.5, -len * 0.16, -w * 0.3, -len * 0.4, 0.8); L.pop(); }
export function joint(sx, sy, hx, hy, l1, l2, side) { let dx = hx - sx, dy = hy - sy, d = hypot(dx, dy) || 1; const M = l1 + l2 - 1; if (d > M) { hx = sx + dx * M / d; hy = sy + dy * M / d; dx = hx - sx; dy = hy - sy; d = M; } const A = acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), b = atan2(dy, dx) - A * side; return [sx + cos(b) * l1, sy + sin(b) * l1, hx, hy]; }
// Vanten: stickad, med mudd, tumme och en vit stjärna
function mitten(L, x, y, a, s) {
  L.push(x, y, a - PI / 2); L.part(); L.ball(-19 * s, 9, 8.5, 13, 'red'); L.part(); L.ball(0, 15, 23, 24, 'red'); L.ball(-1, 21, 20, 21, 'red');
  for (const q of [-13, -4, 5, 14]) L.cut(q, 24, q * 0.8, 38, 1); L.cap(-6, 9, 1.4, 6, 21, 1.4, 'white'); L.cap(6, 9, 1.4, -6, 21, 1.4, 'white'); L.cap(0, 6, 1.4, 0, 24, 1.4, 'white'); L.cap(-9, 15, 1.4, 9, 15, 1.4, 'white');
  L.part(); L.plate([[-20, -13], [20, -13], [22, 1], [-22, 1]], 'white', { bow: 0.8, bevel: 2.5 }); for (let i = -15; i <= 15; i += 6) L.cut(i, -11, i, 0, 1); L.pop();
}
function arm(L, s, h, side, m = {}) {
  const [ex, ey, x, y] = joint(s[0], s[1], h[0], h[1], 62, 60, side), a = atan2(y - ey, x - ex), D = L.dim; L.dim = D * (m.dim || 1);
  L.part(); L.cap(s[0], s[1], 31, ex, ey, 25, 'ice'); L.part(); L.cap(ex, ey, 25, x, y, 21, 'ice'); L.cap(lerp(ex, x, 0.15) - 6, lerp(ey, y, 0.15), 12, lerp(ex, x, 0.6) - 5, lerp(ey, y, 0.6), 10, 'pale');
  // isskärvor längs underarmen
  if ((m.crys ?? 1) > 0.05) for (const [u, l, o] of [[0.12, 30, 0.75], [0.42, 23, 0.6]]) crystal(L, lerp(ex, x, u) + cos(a - side * PI / 2) * 17, lerp(ey, y, u) + sin(a - side * PI / 2) * 17, a - side * PI / 2 + PI / 2 - side * o, l * m.crys, 7);
  mitten(L, x, y, a, side); L.dim = D; return [x + cos(a) * 16, y + sin(a) * 16];
}
// Pälsen på axeln: en rund topp med tre lager tofsar som hänger ner över armen
function pauldron(L, x, y, r, side, t) {
  L.part(); for (let i = 0; i < 7; i++) { const u = i / 6, a = lerp(0.12, PI - 0.12, u); tuft(L, x + cos(a) * r * 0.86, y + sin(a) * r * 0.5, lerp(a, PI / 2, 0.45) + sin(t * 1.4 + i) * 0.05, r * 0.62 + h1(i, 3) * 6, r * 0.24, 'fur3'); }
  L.part(); L.ball(x, y - 3, r, r * 0.86, 'fur2'); for (let i = 0; i < 7; i++) { const u = i / 6, a = lerp(-0.2, PI + 0.2, u); tuft(L, x + cos(a) * r * 0.72, y - 2 + sin(a) * r * 0.36, lerp(a, PI / 2, 0.4) + sin(t * 1.4 + i + 1) * 0.05, r * 0.6 + h1(i, 5) * 5, r * 0.24, 'fur2'); }
  L.part(); L.ball(x - 2, y - 8, r * 0.86, r * 0.7, 'fur'); for (let i = 0; i < 6; i++) { const u = i / 5, a = lerp(-0.1, PI + 0.1, u); tuft(L, x - 2 + cos(a) * r * 0.55, y - 9 + sin(a) * r * 0.3, lerp(a, PI / 2, 0.35) + sin(t * 1.4 + i + 2) * 0.05, r * 0.5 + h1(i, 8) * 5, r * 0.22, 'fur'); }
}
function leg(L, hx, hy, fx, side, D0) {
  const D = L.dim; L.dim = D * D0; const [kx, ky] = joint(hx, hy, fx, -24, 36, 36, side); L.part(); L.cap(hx, hy, 32, kx, ky, 28, 'ice2'); L.cap(kx, ky, 28, fx, -24, 24, 'ice');
  L.part(); L.plate([[fx - 40, 0], [fx - 41, -11], [fx - 30, -23], [fx - 18, -30], [fx + 22, -30], [fx + 27, 0]], 'boot', { bevel: 5, bow: 0.5 }); L.part(); L.plate([[fx - 42, 2], [fx - 42, -6], [fx + 28, -6], [fx + 28, 2]], 'ink', { bevel: 1.5 }); L.part(); L.plate([[fx - 14, -26], [fx + 6, -26], [fx + 5, -17], [fx - 15, -17]], 'belt', { bevel: 1.5 }); L.ball(fx - 5, -21, 4, 4, 'gold', { in: 0.4 });
  L.part(); L.ball(fx, -36, 30, 11, 'fur2'); for (let i = 0; i < 7; i++) tuft(L, fx - 25 + i * 8.4, -34, PI / 2 + (3 - i) * 0.1, 14 + h1(i, fx) * 5, 6.5, 'fur'); L.dim = D;
}
// Ett lysande öga i en mörk håla. s: -1 bortre, 1 närmaste
function eye(L, x, y, w, s, p) {
  const h = w * 0.7, lid = cl(p.lid ?? 0.2), g = p.glare ?? 1, br = p.brow ?? 0.8; L.push(x, y);
  if ((p.happy || 0) > 0.5) { for (let i = 0; i < 8; i++) { const a = PI + i / 8 * PI, b = PI + (i + 1) / 8 * PI; L.cap(cos(a) * w * 0.85, h * 0.5 + sin(a) * h * 1.2, 2.1, cos(b) * w * 0.85, h * 0.5 + sin(b) * h * 1.2, 2.1, 'ink'); } L.pop(); return; }
  L.ball(0, 0, w * 1.02, h * 1.12, 'dusk');
  if (lid < 0.95) { const top = lerp(-h * 0.95, h * 0.5, lid), ti = br * h * 0.72; const A = [[-w * 0.98, top * 0.7 - ti * s * -1 * 0.9], [w * 0.98, top * 0.7 - ti * s * 0.9], [w * 0.8, h * 0.45], [0, h * 0.8], [-w * 0.8, h * 0.45]]; if (A[0][1] > h * 0.4) A[0][1] = h * 0.4; if (A[1][1] > h * 0.4) A[1][1] = h * 0.4;
    L.lamp(A, [0.12 * g, 0.72 * g, 1.1 * g]); L.lamp(A.map(([a, b]) => [a * 0.5, b * 0.5 + h * 0.06]), [0.8 * g, 1.08 * g, 1.1 * g]); }
  else { L.cap(-w * 0.9, h * 0.1, 1.7, 0, h * 0.4, 1.9, 'fur2'); L.cap(0, h * 0.4, 1.9, w * 0.9, h * 0.1, 1.7, 'fur2'); }
  L.pop();
}
function head(L, t, p) {
  const H = {}, hp = p.happy || 0, m = cl(p.talk || 0, 0, 1.5), w = p.wind || 0, melt = hp > 0.5 ? 1 : 0, sh = p.jit || 0;
  // ansiktet: bred käke, kinder
  L.part(); L.ball(0, 0, 42, 40, 'ice'); L.ball(-2, 16, 40, 26, 'ice'); L.part(); L.ball(34, 6, 9, 12, 'ice2'); L.ball(33, 7, 5, 8, 'ice');
  L.part(); L.ball(-16, 12, 26, 13, 'pale'); if (hp > 0.2) { L.ball(14, 13, 9, 6, 'nose'); L.ball(-38, 13, 5, 5, 'nose'); }
  // munnen
  const o = hp > 0.5 ? 8 + m * 5 : m * 24; H.mouth = L.pt(-14, 28 + o * 0.4);
  // skägget: tre lager istappar. Käken följer munnen ner
  const J = o * 0.75, tap = (n, x0, x1, y, l, wd, mt, s) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), x = lerp(x0, x1, u), arc = sin(u * PI), len = (l * (0.45 + arc * 0.75) + h1(i, s) * 9) * (melt ? 0.4 : 1); L.push(x, y + arc * 9 + J, (0.5 - u) * 0.34 + (w ? -w * 0.12 : 0) + sin(t * 1.7 + i) * 0.015); L.plate([[-wd, -5], [wd, -5], [wd * 0.55, len * 0.5], [0, len], [-wd * 0.6, len * 0.45]], mt, { bevel: 1.6, bow: 0.8 }); L.pop(); } };
  L.part(); tap(7, -42, 36, 24, 50, 9, 'crys3', 2); L.part(); tap(8, -42, 34, 20, 38, 8, 'crys2', 4); L.part(); L.ball(-4, 25 + J, 37, 12, 'fur2'); tap(8, -39, 30, 20, 25, 7, 'fur2', 6);
  if (o > 2) { L.part(); L.ball(-14, 25 + o * 0.42, 19 + o * 0.12, 4 + o * 0.62, 'ink'); if (hp > 0.5) { L.plate([[-29, 21], [1, 21], [-2, 26], [-26, 26]], 'tooth', { bevel: 1 }); L.ball(-14, 25 + o * 0.92, 9, o * 0.24, 'nose'); } else { for (const x of [-27, -20, -13, -6, 1]) L.plate([[x - 3.4, 18], [x + 3.4, 18], [x + 2, 25 + (x === -27 || x === 1 ? 5 : 0)], [x - 2, 25 + (x === -27 || x === 1 ? 5 : 0)]], 'tooth', { bevel: 1 }); if (o > 9) for (const x of [-23, -16, -9, -3]) L.plate([[x - 3, 27 + o], [x + 3, 27 + o], [x + 1.6, 21 + o], [x - 1.6, 21 + o]], 'tooth', { bevel: 1 }); } }
  else { const ch = sh ? (sin(t * 70) > 0 ? 1.5 : 0) : 0; L.part(); L.plate([[-30, 22], [2, 22], [-1, 31 + ch], [-27, 31 + ch]], 'ink', { bevel: 0 }); for (let x = -27; x < 0; x += 5.4) { L.plate([[x, 22.5], [x + 4.6, 22.5], [x + 4.4, 26.4], [x + 0.2, 26.4]], 'tooth', { bevel: 0.6 }); L.plate([[x, 27 + ch], [x + 4.6, 27 + ch], [x + 4.4, 30.4 + ch], [x + 0.2, 30.4 + ch]], 'tooth', { bevel: 0.6 }); } }
  // mustasch av frost
  L.part(); for (const [s, n] of [[-1, 4], [1, 5]]) for (let i = n - 1; i >= 0; i--) tuft(L, -15 + s * (4 + i * 7.5), 17 + i * 0.8, PI / 2 - s * (0.72 + i * 0.13), 19 - i * 1.4, 6.2, 'fur');
  // skuggan under luvan: ögonen lyser ur mörkret så länge han fryser
  if (hp < 0.5) { L.part(); L.ball(-6, -8, 38, 21, 'dusk2'); L.ball(-6, -10, 36, 17, 'dusk'); }
  // ögonen och de tunga frostiga ögonbrynen
  eye(L, 10, -5, 15.5, 1, p); eye(L, -33, -5, 10.5, -1, p); H.eyeN = L.pt(8, -4); H.eyeF = L.pt(-33, -4);
  const br = p.brow ?? 0.8, by = -20 - (hp > 0.5 ? 6 : 0) + (p.lid > 0.9 ? 3 : 0) - max(0, -br) * 5; L.part(); for (const [x, n, s] of [[-24, 4, -1], [-3, 6, 1]]) for (let i = n - 1; i >= 0; i--) { const u = i / (n - 1); tuft(L, x + s * i * (s > 0 ? 5.6 : 4.8), by + 4 * br * (1 - u) - u * 5 * br + (br < 0 ? -(1 - u) * 6 * br * -1 : 0), s > 0 ? lerp(0.35, -0.35, u * cl(br + 0.3)) : lerp(PI - 0.35, PI + 0.35, u * cl(br + 0.3)), 15, 6.4, 'fur'); }
  // den stora röda näsan med en droppe
  const nz = 1 + (p.nose || 0) * 0.18; L.part(); L.ball(-21, 7, 14 * nz, 12.5 * nz, 'nose'); L.lampBall(-26, 1.5, 3, 2.2, [1, 0.94, 0.9]); H.nose = L.pt(-24, 18); if (!melt && !p.nodrop) { const q = (t * 0.4) % 1; L.part(); L.plate([[-27, 17], [-21, 17], [-24, 23 + q * 9]], 'crys', { bevel: 1 }); }
  // toppluvan
  const [hx, hy, ha] = p.hat || [0, 0, 0]; if (hy < -6) { L.part(); for (let i = 0; i < 7; i++) tuft(L, -16 + i * 6, -33, -PI / 2 + (i - 3) * 0.3 + sin(t * 20 + i) * 0.1, 22, 5, 'fur'); }
  L.push(hx, hy, ha); const sw = sin(t * 2.1 - 0.7) * 3.5, T = [[10, -46], [34 + w * 8, -60 - w * 6], [56 + w * 18, -47 + sw * 0.5 - w * 24], [66 + w * 32, -24 + sw - w * 40]];
  L.part(); L.cap(...T[2], 15, ...T[3], 9, 'hat2'); L.cap(...T[1], 23, ...T[2], 15, 'hat'); L.cap(2, -46, 27, ...T[1], 22, 'hat'); L.ball(0, -26, 43, 28, 'hat', { clip: (u, v) => v < 0.25 });
  // stickat mönster: röda och vita tänder
  for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(-36, 40, u), y = -38 - sin(u * PI) * 6; L.plate([[x - 4.6, y + 4], [x, y - 5], [x + 4.6, y + 4]], 'white', { bevel: 0.6 }); L.plate([[x - 2.2, y + 4], [x, y - 0.5], [x + 2.2, y + 4]], 'red', { bevel: 0.4 }); }
  L.part(); for (let i = 0; i < 13; i++) { const u = i / 12, x = lerp(-41, 43, u), y = -21 - sin(u * PI) * 7 + u * 3; L.cap(x, y - 6, 4.4, x, y + 5, 4.4, i % 2 ? 'red2' : 'red'); }
  L.part(); const P = [T[3][0] + 4, T[3][1] + 10]; L.ball(...P, 14, 14, 'fur2'); for (let i = 0; i < 9; i++) tuft(L, P[0] + cos(i * 0.7) * 6, P[1] + sin(i * 0.7) * 6, i * 0.7, 12, 5, 'fur'); L.ball(P[0] - 2, P[1] - 3, 8, 8, 'fur'); H.hat = L.pt(0, -40); L.pop();
  H.head = L.pt(0, 0); return H;
}
// Halsduken: randig, båglinje av korta bitar. P = punkter, r = halva bredden
function scarf(L, P, r, n0 = 0) { for (let i = 0; i + 1 < P.length; i++) { const [x, y] = P[i], [X, Y] = P[i + 1], d = hypot(X - x, Y - y) || 1, nx = -(Y - y) / d * r, ny = (X - x) / d * r; L.plate([[x + nx, y + ny], [X + nx, Y + ny], [X - nx, Y - ny], [x - nx, y - ny]], (i + n0) % 2 ? 'white' : 'red', { bow: 0.7, bevel: 1.2 }); } }

export function drawGiant(L, t, p = {}) {
  const at = (L.at = {}), si = cl(p.sit || 0), sv = p.shiver || 0, jit = sv ? sin(t * 62) * 2.2 * sv : 0, br = sin(t * 1.5) * 2, dy = si * 50 + (p.dy || 0), lean = p.lean || 0, pf = p.puff || 0, w = p.wind || 0, cr = cl(p.crys ?? 1), dmg = p.dmg || 0; p.jit = sv > 0.2;
  const turn = (x, y) => { const Y = y + 96; return [x * cos(lean) - Y * sin(lean) + jit, -96 + x * sin(lean) + Y * cos(lean) + dy]; }, up = () => { L.push(jit, -96 + dy, lean); L.push(0, 96); }, down = () => { L.pop(); L.pop(); };
  up();
  // halsdukens långa ände fladdrar bakom ryggen
  const S = []; for (let i = 0; i < 12; i++) S.push([26 + i * (9 + w * 4), -214 + i * (9 - w * 9) + sin(t * (2.6 + w * 5) - i * 0.62) * (1.5 + i * (0.8 + w * 0.5))]); L.part(); scarf(L, S, 13); L.part(); { const [a, b] = S[11], q = atan2(b - S[10][1], a - S[10][0]); for (let i = -2; i <= 2; i++) tuft(L, a - sin(q) * i * 5.5, b + cos(q) * i * 5.5, q, 13, 3, 'red'); }
  // kristallerna på ryggen: ett litet berg. Några knäcks i takt med skadorna
  const C = [[-62, -218, -0.62, 58, 15, 0.9], [-34, -238, -0.34, 78, 17, 0.35], [92, -196, 0.95, 66, 16, 0.75], [66, -226, 0.55, 104, 21, 0.55], [30, -240, 0.16, 116, 23, 0.2], [2, -240, -0.08, 80, 17, 0.65], [100, -168, 1.3, 44, 13, 0.45]];
  for (const [x, y, a, l, wd, brk] of C) { const b = dmg > brk; crystal(L, x, y, a, l * cr * (b ? 0.6 : 1) + pf * 6, wd * lerp(0.6, 1, cr), b); }
  down();
  leg(L, -30, -84 + dy, -46 - si * 26, -1, 0.82); leg(L, 28, -84 + dy, 40 + si * 12, 1, 1);
  up(); const cy = -168 - pf * 5;
  // kroppen: mage, bröst, päls
  L.part(); L.ball(2, -116, 72, 48, 'ice2'); L.part(); L.ball(4, cy, 86 + pf * 7, 64 + pf * 8 + br * 0.5, 'ice'); L.ball(-20, cy + 20, 54 + pf * 5, 48 + pf * 5, 'pale');
  if (p.crack > 0.02) { const g = p.crack, e = [0.35 * g, 0.95 * g, 1.15 * g]; for (const K of [[[34, -196], [22, -178], [30, -164], [14, -148], [20, -136]], [[-58, -186], [-46, -172], [-54, -158], [-38, -146]], [[60, -160], [46, -150], [50, -136]]]) for (let i = 0; i + 1 < K.length; i++) { const [a, b] = K[i], [c, d] = K[i + 1], q = 2.6 - i * 0.4; L.lamp([[a - q, b], [a + q, b], [c + q * 0.7, d], [c - q * 0.7, d]], e); } }
  // skinnkjol och bälte
  L.part(); for (let i = 0; i < 9; i++) { const u = i / 8; tuft(L, lerp(-62, 66, u), -106 + sin(u * PI) * 9, PI / 2 + (0.5 - u) * 0.35, 40 + h1(i, 2) * 10, 12, i % 2 ? 'skirt2' : 'skirt'); } L.part(); for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8; tuft(L, lerp(-64, 68, u), -108 + sin(u * PI) * 8, PI / 2 + (0.5 - u) * 0.3, 25 + h1(i, 4) * 7, 11, 'fur3'); }
  L.part(); for (let i = 0; i < 10; i++) { const q = (u) => [lerp(-70, 74, u), -114 + sin(u * PI) * 10], a = q(i / 10), b = q((i + 1) / 10); L.cap(...a, 8, ...b, 8, 'belt'); } L.part(); L.plate([[-26, -115], [6, -115], [8, -92], [-28, -92]], 'gold', { bevel: 4, bow: 0.4 }); L.plate([[-20, -110], [0, -110], [1, -97], [-21, -97]], 'crys2', { bevel: 2.5 }); at.belly = L.pt(-10, -120); at.chest = L.pt(-20, cy + 4);
  down();
  // bortre armen, sedan huvudet, sedan den närmaste
  const hF = p.handF || [-104, -72], hN = p.handN || [96, -70], sF = turn(-62, -186 - pf * 6), sN = turn(72, -184 - pf * 6);
  at.handF = L.pt(...arm(L, sF, [hF[0] + jit, hF[1]], p.bendF ?? -1, { dim: 0.92, crys: cr })); pauldron(L, sF[0] - 2, sF[1] - 12, 38, -1, t);
  if (!p.nFront) { at.handN = L.pt(...arm(L, sN, [hN[0] + jit, hN[1]], p.bendN ?? 1, { crys: cr })); pauldron(L, sN[0] + 2, sN[1] - 12, 43, 1, t); }
  up(); const hd = p.head || [0, 0, 0];
  L.part(); { const R = []; for (let i = 0; i <= 12; i++) { const u = i / 12; R.push([lerp(-74, 40, u), -204 - pf * 5 + sin(u * PI) * 26]); } scarf(L, R, 15); }
  L.push(-20 + hd[1], -232 - pf * 6 + hd[2] + br * 0.6, hd[0], 1.12); Object.assign(at, head(L, t, p)); L.pop();
  // knuten och den korta änden
  L.part(); const kw = sin(t * 2.3) * 3; scarf(L, [[34, -190], [38 + kw * 0.3 + w * 4, -176], [40 + kw * 0.6 + w * 8, -162], [41 + kw + w * 13, -148], [41 + kw * 1.2 + w * 18, -135]], 12, 1); L.part(); L.ball(33, -192, 14, 12, 'red'); L.cut(26, -196, 40, -188, 1.2);
  down();
  if (p.nFront) { at.handN = L.pt(...arm(L, sN, [hN[0] + jit, hN[1]], p.bendN ?? 1, { crys: cr })); pauldron(L, sN[0] + 2, sN[1] - 12, 43, 1, t); }
  if (p.mug) { const [x, y] = [hF[0] - 6, hF[1] - 8]; L.push(x, y); L.part(); L.ball(-21, -8, 11, 12, 'wood', { in: 0.55 }); L.part(); L.plate([[-16, -26], [16, -26], [14, 10], [-14, 10]], 'wood', { bow: 0.8, bevel: 2 }); L.rect(-16, -18, 32, 4, 'gold', { bow: 0.8, bevel: 1 }); L.rect(-15, 0, 30, 4, 'gold', { bow: 0.8, bevel: 1 }); L.part(); L.ball(0, -27, 16, 4.5, 'white'); at.mug = L.pt(0, -32); L.part(); L.ball(12, -4, 9, 12, 'red'); L.pop(); }
  if (p.cover) { const { id, m, w: W, ny: Y, nx: X } = L, dk = L.key.get('ink'), d2 = L.key.get('dusk'), sn = L.key.get('snow'), rk = L.key.get('rock'); for (let y = max(0, L.y0); y <= L.y1; y++) for (let x = max(0, L.x0); x <= L.x1; x++) { const i = y * W + x; if (!id[i]) continue; const s = p.cover(x, y); if (s === 2) { L.er[i] = 0.7; L.eg[i] = 1.02; L.eb[i] = 1.15; } else if (s && m[i] !== dk && m[i] !== d2) m[i] = Y[i] < -0.12 + h1(x >> 2, y >> 2) * 0.25 - X[i] * 0.1 ? sn : rk; } }
  return at;
}
export const GLOW = 0.95;
// Vila: tungt och framåtlutat, och med jämna mellanrum en rysning då han kramar om sig själv.
export function stand(t, o = {}) { const q = t % 7, s = cl((q - 4.2) / 0.35) * cl((6.0 - q) / 0.35), b = sin(t * 1.5); return { head: [0.03 + sin(t * 0.9) * 0.025 + s * 0.05, 0, s * 7], lean: -0.05 + sin(t * 0.75) * 0.012, shiver: s, handF: [lerp(-106, 6, s), lerp(-76 + b * 2, -146, s)], handN: [lerp(98, -22, s), lerp(-74 + b * 2, -128, s)], nFront: s > 0.02, bendF: -1, lid: (t % 4.7) < 0.13 ? 1 : 0.18, brow: 0.85, glare: GLOW * (0.93 + 0.07 * sin(t * 2.6)), wind: 0.12 + 0.08 * sin(t * 0.8), ...o }; }
