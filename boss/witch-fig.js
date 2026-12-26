// THE MUMBLING WITCH i hög upplösning, ritad med ljusmotorn i lit.js: en lång krokig häxa som tornar upp sig bakom en stor gryta
// med bokstavssoppa. Kinderna är fulla av bokstäver, på hattbrättet sitter en padda, och soppan lyser upp henne underifrån.
// drawWitch(L, t, pose) ritar i L:s aktuella koordinater, marken i origo, vänd åt vänster, ungefär 345 enheter hög.
// Efteråt finns punkterna i L.at (skärmens pixlar): eyeN, eyeF, head, nose, mouth, soup, ladle, handF, toad, tip, pot.
//
// pose (allt valfritt):
//   head: [vinkel, dx, dy]   lean: kroppens lutning   dy: kroppen sänks (bakom grytan)   lid, glare, brow, talk, happy: som jätten
//   cheek: 0..1.4 hur fulla kinderna är   handF, handN: [x, y] (F = handen över grytan, N = den som håller sleven)
//   lad: slevens vinkel (0 = rakt ner)   full: soppa i sleven 0..1   stir: 0..1 hon rör   hat: [dx, dy, vinkel]   toad: [dx, dy, vinkel]
//   gape: 0..1 paddans mun   look: [-1..1, -1..1] blicken   boil: 0..1 soppan kokar över   hue: 0 grön .. 1 lila .. 2 guld   dmg: 0..1 grytans sprickor
//   noPot, noBody: rita bara den ena   wind: 0..1
import { Lit } from './lit.js';
import { tuft, joint } from './giant-fig.js';
const { sin, cos, PI, max, min, hypot, atan2, abs } = Math;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, u) => a + (b - a) * u, h1 = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5453; return v - Math.floor(v); };

const MATS = [['skin', '#86b850', 0.22, 10, 0.05], ['skin2', '#5f9040', 0.18, 8, 0.06], ['skin3', '#a9d468', 0.25, 10, 0], ['robe', '#5a3a92', 0.12, 8, 0.2], ['robe2', '#3f2870', 0.1, 8, 0.2], ['robe3', '#2a1c50', 0.08, 6, 0.2], ['hat', '#3c2c74', 0.14, 8, 0.3], ['hat2', '#2a1f56', 0.1, 8, 0.3], ['band', '#c04ae0', 0.4, 12, 0.2], ['fea', '#3d6a78', 0.45, 14, 0.15], ['fea2', '#2a4a62', 0.4, 12, 0.15], ['fea3', '#1d3048', 0.3, 12, 0.15],
  ['hair', '#c8d0c0', 0.3, 10, 0.1], ['hair2', '#8c98a0', 0.25, 10, 0.1], ['gold', '#f2b632', 1.15, 16, 0.3], ['iron', '#4a4664', 0.7, 14, 0.5], ['iron2', '#63608a', 0.8, 14, 0.4], ['iron3', '#2c2944', 0.4, 10, 0.5], ['wood', '#9a6238', 0.25, 10, 0.5], ['ink', '#150f28', 0.1, 6, 0], ['dusk', '#1c1a44', 0.05, 6, 0], ['tooth', '#f6eeb8', 0.5, 12, 0], ['lip', '#7a3a68', 0.35, 10, 0], ['red', '#d8443c', 0.5, 14, 0.1], ['cream', '#f8ead0', 0.25, 10, 0.1], ['toad', '#c8842c', 0.45, 12, 0.1], ['toad2', '#f4cc70', 0.3, 10, 0], ['teal', '#2aa198', 0.35, 10, 0.2], ['claw', '#2b2140', 0.7, 14, 0], ['glass', '#9ad8e0', 1.3, 20, 0], ['pink', '#f08a9a', 0.2, 8, 0]];
export function newWitchLit(w, h) { const L = new Lit(w, h); for (const m of MATS) L.mat(...m); return L; }
// Soppans färg: grön, lila när hon är rasande, guld när hon är hjälpt
export const soupCol = (u) => (u <= 1 ? [lerp(0.36, 0.85, u), lerp(1.0, 0.32, u), lerp(0.22, 1.05, u)] : [lerp(0.85, 1.05, u - 1), lerp(0.32, 0.82, u - 1), lerp(1.05, 0.3, u - 1)]);

// Bokstäver som streck i en 4 x 6 ruta
const GLYPH = { A: [[0, 6, 2, 0], [2, 0, 4, 6], [1, 4, 3, 4]], B: [[0, 0, 0, 6], [0, 0, 3, 1], [3, 1, 0, 3], [0, 3, 4, 4.6], [4, 4.6, 0, 6]], C: [[4, 1, 2, 0], [2, 0, 0, 3], [0, 3, 2, 6], [2, 6, 4, 5]], E: [[4, 0, 0, 0], [0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3]], K: [[0, 0, 0, 6], [4, 0, 0, 3], [0, 3, 4, 6]], M: [[0, 6, 0, 0], [0, 0, 2, 3], [2, 3, 4, 0], [4, 0, 4, 6]], O: [[2, 0, 0, 3], [0, 3, 2, 6], [2, 6, 4, 3], [4, 3, 2, 0]], S: [[4, 0.6, 1, 0], [1, 0, 0, 2], [0, 2, 4, 4], [4, 4, 3, 6], [3, 6, 0, 5.4]] };
export function glyph(L, ch, x, y, s, a, m) { L.push(x, y, a); L.part(); for (const [p, q, r, z] of GLYPH[ch]) L.cap((p - 2) * s, (q - 3) * s, s * 0.8, (r - 2) * s, (z - 3) * s, s * 0.8, m); L.pop(); }

// Handen: smala fingrar med långa naglar. open: 0 grepp .. 1 spretande
function claw(L, x, y, a, open, s) {
  L.push(x, y, a); L.part(); L.ball(6, 0, 12, 10, 'skin'); const F = [[-0.75, 17], [-0.28, 23], [0.14, 24], [0.55, 20]];
  for (const [i, [b, l]] of F.entries()) { const q = b * lerp(0.35, 1.05, open), cv = lerp(1.5, 0.35, open) * s, x1 = 11 + cos(q) * l * 0.55, y1 = sin(q) * l * 0.55 + b * 4, x2 = x1 + cos(q + cv * 0.5) * l * 0.55, y2 = y1 + sin(q + cv * 0.5) * l * 0.55, x3 = x2 + cos(q + cv) * 11, y3 = y2 + sin(q + cv) * 11; L.part(); L.cap(8, b * 7, 4.6, x1, y1, 4.2, 'skin'); L.cap(x1, y1, 4.4, x2, y2, 3.4, 'skin3'); L.cap(x2, y2, 3.1, x3, y3, 0.8, 'claw'); }
  L.pop();
}
function sleeve(L, s, h, side, o) {
  const [ex, ey, x, y] = joint(s[0], s[1], h[0], h[1], 66, 62, side), a = atan2(y - ey, x - ex), nx = -sin(a), ny = cos(a), D = L.dim; L.dim = D * (o.dim || 1);
  L.part(); L.cap(lerp(ex, x, 0.3), lerp(ey, y, 0.3), 9, x, y, 7.5, 'skin2');
  L.part(); L.cap(s[0], s[1], 20, ex, ey, 18, 'robe'); L.cut(lerp(s[0], ex, 0.35) - nx * 12, lerp(s[1], ey, 0.35) - ny * 12, lerp(s[0], ex, 0.5) + nx * 6, lerp(s[1], ey, 0.5) + ny * 6, 1.4); L.cut(lerp(s[0], ex, 0.7) - nx * 12, lerp(s[1], ey, 0.7) - ny * 12, lerp(s[0], ex, 0.8) + nx * 8, lerp(s[1], ey, 0.8) + ny * 8, 1.4);
  // den vida ärmen hänger ner från underarmen, med fransig kant
  const mx = lerp(ex, x, 0.68), my = lerp(ey, y, 0.68), dn = 24 + sin(o.t * 1.9 + side) * 3; L.part(); L.plate([[ex - nx * 19, ey - ny * 19], [mx - nx * 15, my - ny * 15], [mx + cos(a) * 4, my + dn * 0.9 + 6], [lerp(ex, mx, 0.55), lerp(ey, my, 0.55) + dn + 16], [ex + 4, ey + 24]], 'robe', { bow: 0.7, bevel: 3 }); for (let i = 0; i < 5; i++) { const u = i / 4; tuft(L, lerp(ex + 6, mx, u), lerp(ey + 22, my + dn * 0.8, u) + sin(u * PI) * 9, PI / 2 + 0.1 * sin(o.t * 2 + i), 13 + h1(i, 6) * 7, 7, 'robe2'); }
  L.part(); L.cap(mx - nx * 13, my - ny * 13, 5, mx + nx * 13, my + ny * 13, 5, 'band'); L.dim = D; return [x, y, a];
}
function eye(L, x, y, w, s, p) {
  const h = w * 0.72, lid = cl(p.lid ?? 0.2), g = p.glare ?? 1, br = p.brow ?? 0.8, lk = p.look || [-0.4, 0.1]; L.push(x, y);
  if ((p.happy || 0) > 0.5) { for (let i = 0; i < 8; i++) { const a = PI + i / 8 * PI, b = PI + (i + 1) / 8 * PI; L.cap(cos(a) * w * 0.9, h * 0.5 + sin(a) * h * 1.2, 1.9, cos(b) * w * 0.9, h * 0.5 + sin(b) * h * 1.2, 1.9, 'ink'); } L.pop(); return; }
  L.ball(0, 0, w * 1.12, h * 1.25, 'dusk');
  if (lid < 0.95) { const top = lerp(-h * 0.98, h * 0.5, lid), ti = br * h * 0.62, c = (v) => min(v, h * 0.42), A = [[-w, c(top * 0.7 + ti * s)], [0, c(top)], [w, c(top * 0.7 - ti * s)], [w * 0.75, h * 0.55], [0, h * 0.86], [-w * 0.75, h * 0.55]]; L.lamp(A, [1.1 * g, 0.62 * g, 0.08 * g]); L.lamp(A.map(([a, b]) => [a * 0.66, b * 0.66 + h * 0.06]), [1.15 * g, 0.98 * g, 0.36 * g]);
    const px = lk[0] * w * 0.42, py = lk[1] * h * 0.25 + h * 0.08; L.lamp([[px - w * 0.13, py], [px, max(py - h * 0.62, top * 0.8)], [px + w * 0.13, py], [px, py + h * 0.6]], [0.16, 0.05, 0.1]); }
  else { L.cap(-w * 0.9, h * 0.1, 1.6, 0, h * 0.45, 1.8, 'skin'); L.cap(0, h * 0.45, 1.8, w * 0.9, h * 0.1, 1.6, 'skin'); }
  L.pop();
}
function shroom(L, x, y, s, a, m = 'red') { L.push(x, y, a, s); L.part(); L.cap(0, 0, 3.6, 0, -11, 2.8, 'cream'); L.part(); L.ball(0, -12, 11, 9, m, { clip: (u, v) => v < 0.28 }); L.ball(-4, -16, 2.2, 1.8, 'cream'); L.ball(4, -14, 1.8, 1.6, 'cream'); L.ball(0, -19, 1.5, 1.1, 'cream'); L.pop(); }
// Paddan: egen liten figur på hattbrättet
export function toad(L, x, y, a, t, p = {}) {
  const g = cl(p.gape || 0), cr = p.croak ?? max(0, sin(t * 2.6)) ** 3; L.push(x, y, a); L.part(); L.ball(12, -7, 8, 8, 'toad'); L.cap(14, -4, 4, 5, -1, 3, 'toad'); L.part(); L.ball(0, -10, 16, 11, 'toad'); for (const [q, r, s] of [[5, -17, 2], [10, -13, 1.7], [0, -19, 1.6]]) L.ball(q, r, s, s, 'toad2');
  L.part(); L.ball(-8, -5 + g * 2, 9 + cr * 4, 5.5 + cr * 4 + g * 2, 'toad2'); if (g > 0.05) { L.part(); L.ball(-10, -8.5, 7.5, 1.5 + g * 5, 'ink'); L.ball(-9, -7 + g * 3, 4.5, g * 2, 'pink'); } else { L.cap(-17, -9.5, 0.9, -9, -8.2, 1, 'ink'); L.cap(-9, -8.2, 1, -1, -10.5, 0.9, 'ink'); }
  for (const [q, r] of [[-11, 5], [-1, 5.6]]) { L.part(); L.ball(q, -20, r, r, 'toad'); if (p.shut) L.cap(q - 3, -20, 1, q + 3, -20, 1, 'ink'); else { L.lampBall(q - 0.6, -20.6, r * 0.7, r * 0.7, [1.02, 0.98, 0.7]); const [lx, ly] = p.look || [-0.4, 0]; L.lampBall(q - 0.6 + lx * 1.6, -20.6 + ly * 1.6, r * 0.34, r * 0.34, [0.1, 0.06, 0.12]); } }
  L.part(); L.cap(-9, -3, 2.8, -13, 0, 2.6, 'toad'); L.cap(-13, 0, 2, -17, 0, 1.6, 'toad'); L.pop();
}
function head(L, t, p) {
  const H = {}, hp = p.happy || 0, m = cl(p.talk || 0, 0, 1.4), ck = p.cheek ?? 0.8, w = p.wind || 0, wb = ck > 0.2 ? sin(t * 9) * 1.1 : 0;
  // håret bakom, långa testar
  const lock = (x, y, dx, len, r, mt, i) => { let X = x, Y = y; for (let j = 0; j < 7; j++) { const u = (j + 1) / 7, nx = x + dx * u + sin(t * 1.7 - u * 2.4 + i) * 5 * u + w * 46 * u * u, ny = y + len * u - w * 26 * u * u; L.cap(X, Y, r * (1 - j / 8), nx, ny, r * (1 - (j + 1) / 8), mt); X = nx; Y = ny; } };
  L.part(); for (const [x, dx, l, r, i] of [[24, 24, 92, 9, 0], [30, 36, 72, 8, 1]]) lock(x, -14, dx, l, r, 'hair2', i); L.part(); for (const [x, dx, l, r, i] of [[20, 14, 80, 8, 2], [27, 30, 58, 6, 3]]) lock(x, -12, dx, l, r, 'hair', i);
  // huvudet och den spetsiga hakan
  L.part(); L.ball(0, 0, 31, 34, 'skin'); L.cap(-6, 20, 19, -20, 39 + m * 9, 7.5, 'skin'); L.ball(-22, 42 + m * 9, 5.5, 5, 'skin3'); L.part(); L.plate([[22, -6], [52, -20], [38, 8], [24, 14]], 'skin2', { bevel: 3, bow: 0.6 }); L.plate([[27, -3], [44, -13], [35, 4], [27, 8]], 'skin', { bevel: 2 }); L.part(); L.ball(34, 14, 6, 6, 'gold', { in: 0.5 });
  // munnen
  H.mouth = L.pt(-18, 23 + m * 3); if (hp > 0.5) { const o = 5 + m * 8; L.plate([[-34, 17], [-18, 21], [2, 15], [-1, 20 + o * 0.7], [-14, 23 + o], [-28, 21 + o * 0.7]], 'ink', { bevel: 0 }); L.plate([[-24, 19.5], [-16, 20.5], [-17, 27], [-22, 27]], 'tooth', { bevel: 1 }); L.ball(-13, 21 + o * 0.85, 6, o * 0.2, 'pink'); }
  else if (m > 0.08) { L.part(); L.ball(-18, 24 + m * 4, 8 + m * 5, 3 + m * 11, 'lip'); L.ball(-18, 24 + m * 4, 5.5 + m * 5, 1 + m * 10, 'ink'); if (m > 0.4) L.plate([[-22, 14 + (1 - m) * 6], [-15, 14 + (1 - m) * 6], [-16.5, 22], [-20.5, 22]], 'tooth', { bevel: 1 }); }
  else { const f = sin(t * 13) * 1.5; L.cap(-31, 24 + f, 1.9, -24, 26 - f, 2.4, 'lip'); L.cap(-24, 26 - f, 2.4, -15, 24 + f, 2.4, 'lip'); L.cap(-15, 24 + f, 2.4, -7, 25 - f, 1.7, 'lip'); L.cap(-30, 24 + f, 0.8, -24, 26 - f, 0.9, 'ink'); L.cap(-24, 26 - f, 0.9, -15, 24 + f, 0.9, 'ink'); L.cap(-15, 24 + f, 0.9, -8, 25 - f, 0.8, 'ink'); }
  // kinderna är proppfulla: buktar, dallrar, och en bokstav trycker utåt
  if (ck > 0.05) { L.part(); L.ball(-33, 14, 6 + ck * 7 - wb * 0.4, 6 + ck * 7 + wb, 'skin'); L.part(); L.ball(9, 15, 9 + ck * 10 + wb, 7 + ck * 7 - wb, 'skin'); if (ck > 0.55) { const e = ['A', 'K', 'S', 'M'][Math.floor(t * 0.6) & 3]; for (const [a, b, c, d] of GLYPH[e]) L.cap(8 + (a - 2) * 2.3, 16 + (b - 3) * 2.1, 1.2, 8 + (c - 2) * 2.3, 16 + (d - 3) * 2.1, 1.2, 'skin2'); } }
  if (hp > 0.3) { L.ball(9, 12, 8, 5, 'pink'); L.ball(-28, 13, 4, 3.5, 'pink'); }
  // skuggan under brättet, ögonen och ögonbrynen
  if (hp < 0.5) { L.part(); L.ball(-5, -13, 32, 17, 'dusk', { clip: (u, v) => v < 0.75 }); } eye(L, 5, -7, 12.5, 1, p); eye(L, -25, -7, 8.5, -1, p); H.eyeN = L.pt(5, -7); H.eyeF = L.pt(-25, -7);
  const br = p.brow ?? 0.8; for (const [x, s, l] of [[5, 1, 13], [-25, -1, 9]]) { const y = -19 - (hp > 0.5 ? 3 : 0); L.cap(x - s * l, y + br * 6, 3, x + s * l * 0.4, y - br * 1, 2.8, 'hair'); L.cap(x + s * l * 0.4, y - br, 2.8, x + s * l * 1.25, y - 4 - br * 3, 1, 'hair'); }
  // näsan: lång, krokig, med vårta
  L.part(); L.cap(-13, -4, 7, -33, 6, 8.5, 'skin'); L.cap(-33, 6, 8.5, -43, 19, 3.2, 'skin'); L.ball(-27, -1, 3, 3, 'skin2'); L.cap(-27, -3, 0.6, -28, -8, 0.5, 'ink'); H.nose = L.pt(-43, 20);
  // hatten
  const [hx, hy, ha] = p.hat || [0, 0, 0]; if (hy < -6) { L.part(); for (let i = 0; i < 7; i++) tuft(L, -16 + i * 6, -28, -PI / 2 + (i - 3) * 0.25, 22, 5, 'hair'); }
  L.push(1 + hx, -43 + hy, ha - 0.07); const s1 = sin(t * 1.8 - 1.1), s2 = sin(t * 1.8 - 2), T = [[3, -24, 28], [7, -42, 24], [16 + s1 * 2 + w * 8, -62, 18], [38 + s1 * 4 + w * 22, -84 + s2 * 2, 11], [66 + s1 * 6 + w * 34, -82 + s2 * 5, 6], [86 + s2 * 7 + w * 40, -64 + s2 * 6, 3.5]];
  L.part(); L.ball(3, 5, 76, 17, 'hat2'); L.part(); L.ball(0, 0, 74, 14, 'hat'); L.ball(4, -3, 52, 9, 'hat2');
  L.part(); for (let i = T.length - 2; i >= 0; i--) L.cap(T[i][0], T[i][1], T[i][2], T[i + 1][0], T[i + 1][1], T[i + 1][2], 'hat', i < 4 ? {} : {}); for (const [a, b, c, d] of [[-14, -40, 10, -46], [2, -66, 24, -74], [30, -92, 40, -78]]) L.cut(a, b, c, d, 1.4);
  L.part(); for (let i = 0; i < 12; i++) { const q = (u) => [lerp(-33, 37, u), -10 + sin(u * PI) * 6], a = q(i / 12), b = q((i + 1) / 12); L.cap(a[0], a[1], 6.5, b[0], b[1], 6.5, 'band'); } L.part(); L.plate([[-18, -16], [2, -14], [2, 5], [-18, 3]], 'gold', { bevel: 3 }); L.plate([[-13, -11], [-3, -10], [-3, 0], [-13, -1]], 'hat2', { bevel: 1.5 });
  L.part(); L.plate([[10, -52], [24, -56], [28, -42], [14, -38]], 'teal', { bevel: 1.5 }); for (const [a, b, c, d] of [[8, -48, 13, -49], [23, -58, 24, -53], [26, -46, 31, -46], [17, -41, 18, -35]]) L.cap(a, b, 0.9, c, d, 0.9, 'cream');
  shroom(L, 48, -4, 1.15, 0.2); shroom(L, 60, -1, 0.8, 0.45, 'band'); { const [a, b] = T[5]; L.part(); L.ball(a + 2, b + 8, 8, 8, 'gold'); L.cut(a - 4, b + 10, a + 8, b + 10, 1.4); H.tip = L.pt(a + 2, b + 8); }
  { const [tx, ty, ta] = p.toad || [0, 0, 0]; toad(L, -44 + tx, -5 + ty, ta - 0.05, t, { gape: p.gape, look: p.toadLook, shut: p.toadShut, croak: p.gape ? 0 : undefined }); H.toad = L.pt(-52 + tx, -14 + ty); } L.pop();
  H.head = L.pt(0, 0); return H;
}
export const POT = [-74, -108];
function pot(L, t, p, at) {
  const [cx, cy] = POT, hue = p.hue || 0, C = soupCol(hue), bo = cl(p.boil || 0), k = (v) => C.map((q) => q * v), d = p.dmg || 0; at.soup = L.pt(cx, cy); at.pot = L.pt(cx, -50);
  for (const s of [-1, 1]) { L.part(); L.cap(cx + s * 46, -26, 12, cx + s * 60, -8, 8, 'iron3'); L.cap(cx + s * 60, -8, 8, cx + s * 70, -3, 5, 'iron3'); } L.part(); L.cap(cx - 4, -14, 12, cx - 8, -3, 9, 'iron3');
  L.part(); L.ball(cx, -62, 80, 57, 'iron'); L.cap(cx - 64, -96, 12, cx + 64, -96, 12, 'iron');
  // emblemet på magen, ringarna och nitarna
  L.part(); L.ball(cx - 14, -56, 24, 24, 'iron2', { in: 0.76 }); { const P = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 7 : 17; P.push([cx - 14 + cos(a) * r, -56 + sin(a) * r]); } L.part(); L.plate(P, 'gold', { bevel: 3 }); }
  for (const s of [-1, 1]) { L.part(); L.ball(cx + s * 77, -72, 13, 16, 'iron2', { in: 0.6 }); L.part(); L.ball(cx + s * 72, -86, 7, 7, 'iron3'); } for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(-66, 66, u); L.part(); L.ball(cx + x, -86 + sin(u * PI) * 9, 3, 3, 'iron2'); }
  // sprickor som läcker soppa
  const K = [[[-50, -80], [-42, -66], [-48, -52], [-38, -40]], [[24, -84], [32, -66], [24, -54], [34, -38]], [[52, -76], [46, -60], [54, -46]], [[2, -34], [10, -24], [4, -14]]]; for (let i = 0; i < K.length; i++) if (d > 0.16 + i * 0.2) for (let j = 0; j + 1 < K[i].length; j++) { const [a, b] = K[i][j], [x, y] = K[i][j + 1], q = 2.6 - j * 0.4; L.lamp([[cx + a - q, b], [cx + a + q, b], [cx + x + q, y], [cx + x - q, y]], k(0.95)); }
  // kanten och soppan
  L.part(); L.ball(cx, cy, 86, 18, 'iron2'); L.part(); L.ball(cx, cy - 1, 76, 13, 'iron3'); const el = (x, y, a, b, c) => L.lampBall(cx + x, cy + y, a, b, c); el(0, 1, 74, 11.5, k(0.62)); el(0, 2.5, 66, 8.5, k(0.85)); for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * 1.6; el(cos(a) * 34, 2 + sin(a) * 4.5, 17, 1.7, k(1.12)); }
  // bokstäver som guppar, och bubblor
  if (!p.noLetters) for (const [i, ch] of ['A', 'M', 'S', 'E', 'B', 'O'].entries()) { const a = t * 0.8 + i * 1.05, y = sin(a) * 6; glyph(L, ch, cx + cos(a) * 54, cy - 6 + y - abs(sin(t * 2 + i)) * 3, 2.6, sin(t * 1.6 + i) * 0.4, i % 2 ? 'cream' : 'gold'); }
  for (let i = 0; i < 8; i++) { const q = (t * (0.6 + h1(i, 3) * 0.6) + h1(i, 4)) % 1, r = (3 + h1(i, 5) * 6) * sin(q * PI) * (1 + bo * 0.7), x = (h1(i + Math.floor(t * 0.5), 6) - 0.5) * 112; if (r > 1) { el(x, -q * 4, r, r * 0.8, k(0.95)); el(x - r * 0.3, -q * 4 - r * 0.3, r * 0.3, r * 0.25, [1, 1, 0.9]); } }
  if (bo > 0.05) { for (let i = 0; i < 11; i++) { const u = i / 10 * 2 - 1; el(u * 78, 10 * Math.sqrt(1 - u * u) + sin(t * 5 + i * 1.7) * 2, 11 * bo + 2, 7 * bo + 1, k(0.8 + 0.15 * (i % 2))); } if (bo > 0.25) for (let i = 0; i < 6; i++) { const u = (i / 5 * 2 - 1) * 0.86, l = (14 + h1(i, 8) * 34 + sin(t * 2 + i) * 5) * bo, y = 12 * Math.sqrt(1 - u * u); L.lamp([[cx + u * 80 - 6, cy + y], [cx + u * 80 + 6, cy + y], [cx + u * 81 + 4.5, cy + y + l], [cx + u * 81, cy + y + l + 6], [cx + u * 81 - 4.5, cy + y + l]], k(0.8)); } }
}
export function drawWitch(L, t, p = {}) {
  const at = (L.at = {}), dy = p.dy || 0, lean = p.lean || 0, br = sin(t * 1.6) * 1.6, w = p.wind || 0, st = t * 2.1, sr = p.stir ?? 1;
  const hF = p.handF || [-150, -180], hN = p.handN || [POT[0] + 68 + cos(st) * 16 * sr, -150 + sin(st) * 5 * sr], turn = (x, y) => { const X = x - 40, Y = y + 20; return [40 + X * cos(lean) - Y * sin(lean), -20 + X * sin(lean) + Y * cos(lean) + dy]; };
  if (!p.noBody) {
    L.push(40, -20 + dy, lean); L.push(-40, 20);
    // manteln bakom, fladdrar i vinden
    L.part(); L.plate([[10, -186], [66, -186], [96 + w * 20, -120], [118 + w * 46 + sin(t * 1.4) * 3, -44], [126 + w * 60 + sin(t * 1.4 - 0.6) * 4, 0 - w * 20], [40, 0]], 'robe3', { bow: 0.8, bevel: 3 }); for (let i = 0; i < 5; i++) tuft(L, 62 + i * (15 + w * 8), -4 - w * i * 5, PI / 2 - w * 0.4 + sin(t * 1.5 + i) * 0.06, 15, 9, 'robe3');
    // kåpan med veck, lappar och frans
    L.part(); L.plate([[-22, -190], [58, -190], [76, -130], [92, -60], [104, -4], [-40, -4], [-30, -90]], 'robe', { bow: 0.75, bevel: 4 }); for (const [a, b, c, d, e] of [[16, 26, 30, 44, 0], [48, 72, 58, 88, 1], [-14, -18, -4, -2, 2]]) L.plate([[a, -150], [a + 6, -150], [d, -4], [b, -4]], 'robe2', { bow: 0.4, bevel: 2 }); L.part(); for (let i = 0; i < 10; i++) tuft(L, -34 + i * 15, -8, PI / 2 + sin(t * 1.5 + i) * 0.05, 13 + h1(i, 2) * 5, 9, 'robe2');
    L.part(); L.plate([[50, -72], [70, -76], [74, -54], [54, -50]], 'teal', { bevel: 1.5 }); for (const [a, b, c, d] of [[47, -66, 54, -67], [60, -78, 61, -71], [70, -64, 77, -65], [63, -55, 64, -48]]) L.cap(a, b, 1.1, c, d, 1.1, 'cream');
    // bältet med flaskor
    L.part(); for (let i = 0; i < 9; i++) { const q = (u) => [lerp(-30, 80, u), -122 + sin(u * PI) * 9]; L.cap(...q(i / 9), 5, ...q((i + 1) / 9), 5, i % 2 ? 'gold' : 'wood'); } for (const [x, y, c] of [[34, -100, [1.0, 0.36, 0.7]], [56, -102, [0.3, 0.85, 1.05]]]) { const q = sin(t * 1.8 + x) * 1.5; L.part(); L.cap(x + q, y - 12, 3.6, x + q, y - 5, 3.6, 'glass'); L.ball(x + q, y + 4, 9.5, 10.5, 'glass'); L.lampBall(x + q, y + 6, 7, 6.6, c); L.part(); L.ball(x + q, y - 16, 4, 3.4, 'wood'); }
    // fjäderkragen
    for (const [n, rx, ry, l, wd, m] of [[13, 66, 30, 40, 11, 'fea3'], [12, 54, 22, 34, 10, 'fea2'], [10, 40, 14, 28, 9, 'fea']]) { L.part(); for (let i = 0; i < n; i++) { const a = lerp(PI + 0.25, -0.25, i / (n - 1)); tuft(L, 20 + cos(a) * rx, -188 + br + sin(a) * ry * 0.8, lerp(a, PI / 2, 0.42) + sin(t * 1.5 + i) * 0.04 - w * 0.3, l + h1(i, 7) * 7, wd, m); } } L.part(); L.ball(16, -192 + br, 40, 17, 'fea2');
    L.pop(); L.pop();
    // handen som svävar över grytan
    { const s = turn(-26, -168), [x, y, a] = sleeve(L, s, hF, p.bendF ?? -1, { t, dim: 0.92 }); claw(L, x, y, a + (p.wrF ?? 0.3), p.open ?? 0.8, 1); at.handF = L.pt(x + cos(a) * 24, y + sin(a) * 24); }
    L.push(40, -20 + dy, lean); L.push(-40, 20);
    const hd = p.head || [0, 0, 0]; L.push(-26 + hd[1], -236 + br + hd[2], hd[0], 1.1); Object.assign(at, head(L, t, p)); L.pop();
    L.pop(); L.pop();
  }
  if (!p.noPot) pot(L, t, p, at);
  if (!p.noBody) {
    // armen med sleven, överst
    const s = turn(62, -170), [ex, ey, hx, hy] = joint(s[0], s[1], hN[0], hN[1], 66, 62, 1), la = p.lad ?? -cos(st) * 0.24 * sr + 0.12, ln = 78, C = soupCol(p.hue || 0), f = p.full || 0;
    L.push(hx, hy, la); const bx = 0, by = p.lad === undefined ? min(ln, POT[1] - hy + 4) : ln; if (p.lad !== undefined) { L.part(); L.ball(-3, ln + 6, 15, 12, 'iron2'); L.part(); L.ball(-3, ln + 1, 13, 5, 'iron3'); if (f > 0) L.lampBall(-3, ln + 1 - f * 2, 11.5, 3 + f * 4, C.map((v) => v * 0.95)); } L.part(); L.cap(0, -26, 3.8, bx, by, 3.2, 'wood'); L.ball(0, -29, 5.5, 5.5, 'gold'); at.ladle = L.pt(-3, ln); L.pop();
    const [x, y, a] = sleeve(L, s, [hx, hy], 1, { t }); claw(L, x, y, a, 0.05, 1);
  }
  return at;
}
export const GLOW = 0.95;
export function brew(t, o = {}) { return { head: [sin(t * 1.05) * 0.035 - 0.02, 0, 0], lean: -0.05 + sin(t * 0.9) * 0.015, cheek: 0.85, lid: (t % 4.4) < 0.13 ? 1 : 0.2, brow: 0.9, glare: GLOW * (0.93 + 0.07 * sin(t * 2.4)), look: [-0.55 + 0.15 * sin(t * 0.8), 0.15], handF: [-154 + sin(t * 1.3) * 5, -178 + cos(t * 1.7) * 6], open: 0.75 + 0.2 * sin(t * 1.9), wind: 0.06, boil: 0.05, ...o }; }
