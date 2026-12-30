// Monstren som har tagit över staden: åtta vanliga och en boss. Ritade med spelets egen motor (game/pixel.js, game/sharp.js)
// på samma sätt som i game/enemies.js: draw(g, t, pose) med (0, 0) på marken mitt under varelsen, som tittar åt VÄNSTER.
// pose = { attack: 0..1, hurt: 0..1 }. Allt är påhittat för det här spelet.
import { ramp as R } from '../../pixel.js';

const { sin, cos, PI, max, min, floor, round, sqrt } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const bump = (a) => sin(clamp(a) * PI);
export const strike = (a) => (a <= 0 ? 0 : a < 0.35 ? -0.6 * sin((a / 0.35) * PI / 2) : a < 0.6 ? -0.6 + 1.6 * ((a - 0.35) / 0.25) : 1 - (a - 0.6) / 0.4);   // laddar bakåt, slår fram, går tillbaka
export const blink = (t, s = 0) => ((t + s * 1.37) % 3.4) < 0.13;
export const hash = (i, k = 0) => { const x = sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453; return x - floor(x); };
export const P = (pose) => ({ a: clamp((pose && pose.attack) || 0), hu: clamp((pose && pose.hurt) || 0) });
export const FLAT = { outline: false, edge: false };

export const C = { ink: R('#15131f'), white: R('#ffffff'), bone: R('#f1e6c8'), red: R('#ff3b2e'), amber: R('#ffb52e'), lime: R('#a8ff3e'), cyan: R('#4ff0ff'), rust: R('#b5562a'), rustD: R('#7a3a22'), steel: R('#8f9aa8'), steelD: R('#545d6e'), tar: R('#2c2a3a'), pipe: R('#6f7f73') };

// Lysande öga: mörk håla, färgad glöd och en vit prick. Släckt när det blinkar.
export function glow(g, x, y, rx, ry, col, shut) {
  g.ell(x, y, rx + 1, ry + 1, C.ink, false, null, 0);
  if (shut) { g.rect(x - rx, y - 0.4, rx * 2, 1, col, 2); return; }
  g.ell(x, y, rx, ry, col, false, null, 3); g.ell(x - rx * 0.2, y + ry * 0.1, rx * 0.62, ry * 0.62, col, false, null, 4); g.ell(x - rx * 0.4, y - ry * 0.35, max(0.5, rx * 0.26), max(0.5, ry * 0.26), C.white, false, null, 5);
}
// Skenet runt något som lyser: en gles krans av rutor. Ritas före kroppen, så att det bara syns runt om.
export function halo(g, x, y, r, col, k = 1) { g.begin(); const q = r * sqrt(k); for (let j = -Math.ceil(q); j <= q; j++) for (let i = -Math.ceil(q); i <= q; i++) { const d = (i * i + j * j) / (q * q); if (d < 1 && ((i + j) & 1) === 0 && (d < 0.55 || ((i & 1) === 0 && (i + j) % 4 === 0))) g.dot(x + i, y + j, col, d < 0.4 ? 3 : 2); } g.end(FLAT); }
// Tänder längs en rak kant: från (x0, y0) till (x1, y1), n stycken, h höga (negativt = uppåt).
export function teeth(g, x0, y0, x1, y1, n, h, rp = C.bone, lv = 4) { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, m = (a + b) / 2, k = 0.75 + 0.5 * hash(i, n); g.poly([[x0 + (x1 - x0) * a, y0 + (y1 - y0) * a], [x0 + (x1 - x0) * b, y0 + (y1 - y0) * b], [x0 + (x1 - x0) * m, y0 + (y1 - y0) * m + h * k]], rp, lv); } }
export function rivets(g, pts, rp) { for (const [x, y] of pts) g.dot(x, y, rp, 5); }
export function tube(g, p0, p1, p2, r0, r1, rp, n = 9, lv = 3) { for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, r = r0 + (r1 - r0) * u; g.ell(v * v * p0[0] + 2 * u * v * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * u * v * p1[1] + u * u * p2[1], r, r, rp, true, null, lv); } }

// ---------- Rostråttorna: tre råttor med skrot på ryggen ----------
function ratta(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), run = sin(t * 9), fur = R('#7d6a78'), tail = R('#e59aa0'), b = Math.abs(sin(t * 4.5)) * 0.8;
  g.push(-A * 5 + hu * 2, 0, hu * 0.2 - A * 0.12);
  g.begin(); for (let i = 0; i < 8; i++) { const u = i / 7; g.ell(8 + u * 9, -4 - u * 3 - sin(u * 4 + t * 5) * 2 * u, 1.1 - u * 0.5, 1.1 - u * 0.5, tail, false, null, 3); } g.end();
  g.begin(); for (const [x, s] of [[-4, 1], [5, -1]]) g.thick(x, -4, x + run * s * 1.6, -0.6, 2.2, fur, 1); g.end();
  g.begin(); g.ell(2, -7 - b, 8.2, 5.6, fur); g.ell(3, -4.4 - b, 6, 2.6, fur, false, null, 4); g.end();
  g.begin(); g.poly([[-3, -11 - b], [0, -14.5 - b], [8, -13.6 - b], [10, -9 - b], [2, -8.4 - b]], C.rust, 3); rivets(g, [[0, -12 - b], [7, -11.6 - b]], C.rust); g.line(3, -14 - b, 4, -9 - b, C.rust, 1); g.end();           // plåten på ryggen
  g.begin(); g.ell(-1.5, -14.4 - b, 2.6, 2.6, tail, false, null, 3); g.ell(-1.5, -14.4 - b, 1.4, 1.4, tail, false, null, 2); g.end();                                       // örat
  g.begin(); const op = 0.6 + bump(a) * 3; g.poly([[0, -13 - b], [-6, -12 - b], [-12, -8 - b], [-11, -6.6 - b], [-3, -5 - b], [1, -6 - b]], fur, 3); g.poly([[-10, -6.8 - b], [-3, -5.4 - b], [-3, -4.4 - b + op * 0.4], [-9, -5.8 - b + op]], fur, 1);
  g.ell(-12, -7.8 - b, 1.3, 1.1, tail, false, null, 4); teeth(g, -11, -6.8 - b, -7, -6 - b, 2, 2.6); g.end();
  g.begin(); glow(g, -5.4, -9.4 - b, 1.5, 1.4, C.red, blink(t, 3) || hu > 0.4); g.end(FLAT);
  g.begin(); g.line(-10, -7.6 - b, -14, -10 - b, C.bone, 3); g.line(-10, -7 - b, -14.5, -7 - b, C.bone, 3); g.end(FLAT);
  g.pop();
}

// ---------- Brunnis: slem som lyfter på gatubrunnens lock ----------
function brunnis(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), sq = sin(t * 2.6), m = R('#6fcf3a'), h = 17 + sq * 1.2 + max(0, A) * 6 - hu * 3;
  g.push(hu * 2, 0, 0);
  g.begin(); g.ell(0, -1.6, 14, 3, C.tar, false, null, 1); g.ell(0, -1.8, 11, 2, C.ink, false, null, 0); g.end();                                                       // hålet
  halo(g, 0, -h * 0.55, 15, m, 0.8);
  g.begin();
  g.poly([[-10, -1], [-9.4 - sq * 0.5, -h * 0.55], [-7, -h], [7, -h], [9.4 + sq * 0.5, -h * 0.55], [10, -1]], m, 3); g.ell(0, -1.6, 10.4, 2.4, m, false, null, 2);
  g.ell(-5, -h * 0.5, 2.6, h * 0.3, m, false, null, 4); g.ell(6, -h * 0.4, 1.7, h * 0.22, m, false, null, 2);
  for (let i = 0; i < 4; i++) { const u = (t * 0.5 + hash(i)) % 1; g.ell(-6 + i * 4, -2 - u * (h - 4), 1 + hash(i, 2), 1 + hash(i, 2), m, false, null, 5); }                                         // bubblor
  g.end();
  const arm = (s, ph) => { const ex = s * 17 - max(0, A) * (s < 0 ? 13 : -3), ey = -8 - sin(t * 2 + ph) * 2 - bump(a) * (s < 0 ? 10 : 4); g.begin(); tube(g, [s * 7, -h * 0.5], [s * 14, -h * 0.75], [ex, ey], 2.6, 1.9, m, 8); g.ell(ex, ey, 3, 2.8, m); for (let k = -1; k < 2; k++) g.ell(ex + s * 2, ey + k * 2.2, 1.2, 1.2, m, false, null, 4); g.end(); };
  arm(1, 1); arm(-1, 0);
  g.begin(); const op = 2.4 + bump(a) * 4 + (hu > 0.3 ? 2 : 0); g.ell(-1.6, -h * 0.42, 5.4, op, C.ink, false, null, 0); teeth(g, -6.4, -h * 0.42 - op * 0.55, 3.2, -h * 0.42 - op * 0.55, 4, 2.2); g.ell(-1.4, -h * 0.42 + op * 0.6, 3, op * 0.35, R('#e0567a'), false, null, 3); g.end(FLAT);
  g.begin(); const sh = blink(t, 5) || hu > 0.4; glow(g, -5.2, -h * 0.74, 2.2, 2.4, C.amber, sh); glow(g, 2.2, -h * 0.74, 2.2, 2.4, C.amber, sh); g.end(FLAT);
  g.push(0, -h - 1.2 - bump(a) * 2, sq * 0.07 + A * 0.16);                                                                                                       // locket på huvudet
  g.begin(); g.ell(0, 0.6, 12.5, 3.6, C.steelD, false, null, 2); g.ell(0, -1, 12.5, 3.4, C.steelD, false, null, 4); g.ell(0, -1, 9.4, 2.3, C.steelD, false, null, 3); for (let i = -2; i < 3; i++) g.rect(i * 3.4 - 0.7, -2, 1.4, 2, C.ink, 0); g.end(); g.pop();
  g.pop();
}

// ---------- Glufsen: en soptunna som äter allt ----------
function glufsen(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), m = R('#4f8a86'), hop = Math.abs(sin(t * 3)) * 1.6, op = 0.18 + 0.1 * sin(t * 3) + bump(a) * 0.75 + (hu > 0.3 ? 0.3 : 0), ton = R('#e8486a'), bag = R('#3a3750');
  g.push(-max(0, A) * 9 + hu * 2, -hop, hu * 0.14 - A * 0.16);
  g.begin(); g.ell(9, -3, 6, 4, bag); g.ell(12, -7, 3, 3, bag); g.poly([[11, -10], [14, -12], [14, -9]], bag, 4); g.end();                                                      // en soppåse bakom
  g.begin(); for (const x of [-6, 5]) { g.rect(x - 2, -4 + hop * 0.6, 4, 4, C.tar, 2); g.ell(x - 1, hop * 0.9 - 0.6, 3.4, 1.7, C.tar, false, null, 3); } g.end();
  g.begin(); g.poly([[-11, -23], [11, -23], [9, -2.6], [-9, -2.6]], m, 3); for (let i = -3; i < 4; i++) g.poly([[i * 3.1 - 0.5, -21], [i * 3.1 + 0.5, -21], [i * 2.6 + 0.5, -4], [i * 2.6 - 0.5, -4]], m, i % 2 ? 2 : 4); g.rect(-9.8, -12, 19.6, 1.4, m, 1); g.poly([[4, -10], [9, -11], [8, -4], [5, -3]], C.rust, 2); g.end();
  g.begin(); g.ell(0, -23, 11.6, 3.4, C.ink, false, null, 0); g.end(); g.begin(); teeth(g, -11, -23.4, 8, -21.2, 6, -4.4); g.end();                                                              // gapet
  g.begin(); const lick = sin(t * 4) * 2; tube(g, [-1, -22], [-9, -26 - bump(a) * 4], [-14 - bump(a) * 9, -17 + lick], 2.8, 1.6, ton, 9); g.end();                                                      // tungan
  g.push(9, -24, op); g.begin(); g.ell(-9.6, -2, 12.2, 3.6, m, false, null, 2); g.ell(-9.6, -3.4, 12.2, 3.8, m, false, null, 4); g.ell(-9.6, -4.2, 8, 2.2, m, false, null, 3); g.rect(-12, -9, 5, 1.6, C.steel, 4); g.rect(-12, -9, 1.4, 3.4, C.steel, 3); g.rect(-8.4, -9, 1.4, 3.4, C.steel, 2); teeth(g, -20.6, -0.6, -3, 0.6, 6, 4); g.end();
  g.begin(); const sh = blink(t, 7) || hu > 0.4; glow(g, -14.6, -3.6, 2, 1.7, C.lime, sh); glow(g, -7.6, -3.4, 2, 1.7, C.lime, sh); g.end(FLAT); g.pop();
  for (let i = 0; i < 3; i++) { const an = t * (2 + i * 0.4) + i * 2.1; g.begin(); g.dot(round(cos(an) * 17), round(-30 + sin(an * 1.7) * 6), C.ink, 0); g.end(FLAT); }                                       // flugor
  g.pop();
}

// ---------- Spanaren: kejsarens flygande öga ----------
function spanaren(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), cy = -24 + sin(t * 2.4) * 2.4 - bump(a) * 3, m = R('#59627a'), trim = R('#8a2f6a');
  g.push(hu * 3, 0, hu * 0.25 - A * 0.14);
  halo(g, -9, cy + 0.6, 13 + bump(a) * 7, C.red);
  const rot = (x, y) => { const w = Math.abs(cos(t * 26 + x)) * 9 + 2; g.begin(); g.thick(x * 0.55, cy - 4, x, y, 2, m, 2); g.rect(x - 1.2, y - 3, 2.4, 4, m, 4); g.end(); g.begin(); g.ell(x, y - 3.4, w, 1.1, C.white, false, (dx, dy, d) => ((round(dx * 9)) & 1) === 0, 4); g.end(FLAT); };
  rot(17, cy - 12); rot(-15, cy - 13);
  g.begin(); for (const [x, l] of [[-5, 9], [0, 12], [6, 8]]) { const sw = sin(t * 3 + x) * 2; tube(g, [x, cy + 8], [x + sw, cy + 8 + l * 0.6], [x + sw * 2 - A * 3, cy + 8 + l], 1.2, 0.7, C.steelD, 5, 2); g.ell(x + sw * 2 - A * 3, cy + 8 + l, 1.4, 1.2, C.red, false, null, 4); } g.end();         // hängande kablar
  g.begin(); g.ell(0, cy, 13, 11.4, m); g.ell(1, cy + 6.4, 9, 4, m, false, null, 2); g.poly([[-12, cy - 4], [-6, cy - 10.6], [6, cy - 11], [2, cy - 8], [-8, cy - 3]], trim, 3); rivets(g, [[9, cy - 4], [10, cy], [8, cy + 5]], m); g.line(3, cy - 10, 5, cy + 9, m, 1); g.end();
  g.begin(); g.poly([[2, cy - 11], [4, cy - 17], [6, cy - 11]], trim, 4); g.poly([[-3, cy - 11], [-2, cy - 15], [1, cy - 11]], trim, 3); g.poly([[7, cy - 9], [10, cy - 14], [10, cy - 8]], trim, 3); g.end();                      // kejsarens krona i plåt
  g.begin(); g.ell(-5.4, cy + 0.6, 7.6, 7.4, C.steelD, false, null, 4); g.ell(-6, cy + 0.6, 6.2, 6.2, C.ink, false, null, 0); const sh = blink(t, 9) || hu > 0.4, r = 4.6 - (sh ? 3.4 : 0); g.ell(-6.6, cy + 0.6, 4.8, r, C.red, false, null, 3); g.ell(-7.2, cy + 0.6, 2.8, r * 0.6, C.red, false, null, 5); g.ell(-8, cy - 1, 1.1, min(1.1, r * 0.3), C.white, false, null, 5); g.end();
  if (a > 0.36 && a < 0.72) { const u = (a - 0.36) / 0.36; g.begin(); g.poly([[-11, cy - 1.4], [-11, cy + 2.6], [-11 - 46 * min(1, u * 2), cy + 14], [-11 - 46 * min(1, u * 2), cy + 8]], C.red, 4); g.poly([[-11, cy], [-11, cy + 1.4], [-11 - 46 * min(1, u * 2), cy + 12], [-11 - 46 * min(1, u * 2), cy + 10]], C.white, 5); g.end(FLAT); }              // strålen
  g.pop();
}

// ---------- Takgasten: ett stenmonster med trasiga vingar som bor på taken ----------
function takgast(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), fl = sin(t * 5.5), cy = -21 + sin(t * 2.7) * 2 - bump(a) * 6, m = R('#6c6f86'), wg = R('#4a3f66'), belly = R('#9a9cb0');
  g.push(-max(0, A) * 14 + hu * 3, 0, hu * 0.2 - A * 0.24);
  const wing = (s, k, lv) => { const up = -11 - fl * 9 * k, X = s * 7; g.begin(); g.poly([[X, cy - 5], [X + s * 10, cy - 10 + up * 0.7], [X + s * 25, cy + up], [X + s * 22, cy + 4 + up * 0.4], [X + s * 18, cy + up * 0.3], [X + s * 14, cy + 8 + up * 0.1], [X + s * 10, cy + 3], [X + s * 5, cy + 9], [X, cy + 5]], wg, lv); g.thick(X, cy - 4, X + s * 10, cy - 10 + up * 0.7, 2.4, m, 3); g.thick(X + s * 10, cy - 10 + up * 0.7, X + s * 25, cy + up, 1.8, m, 4); g.line(X + s * 10, cy - 9 + up * 0.7, X + s * 18, cy + up * 0.3, wg, 1); g.line(X + s * 10, cy - 9 + up * 0.7, X + s * 10, cy + 3, wg, 1); g.end(); };
  wing(1, 1, 2);
  g.begin(); tube(g, [6, cy + 7], [14, cy + 14], [12 + sin(t * 3) * 3, cy + 20], 2, 0.8, m, 8, 2); g.poly([[9 + sin(t * 3) * 3, cy + 19], [15 + sin(t * 3) * 3, cy + 18], [13 + sin(t * 3) * 3, cy + 24]], wg, 4); g.end();
  g.begin(); for (const x of [-3, 5]) { g.thick(x, cy + 7, x - 2 - A * 3, cy + 13, 3, m, 2); for (let k = 0; k < 3; k++) g.thick(x - 2 - A * 3, cy + 13, x - 5 - A * 4 + k * 2.4, cy + 16.4, 1.2, C.bone, 3); } g.end();
  g.begin(); g.ell(1, cy + 2, 8.6, 9, m); g.ell(-2.4, cy + 4, 5, 5.6, belly, false, null, 4); for (let i = 0; i < 3; i++) g.rect(-6, cy + 1 + i * 3, 7, 0.8, belly, 2); g.line(5, cy - 3, 8, cy + 3, m, 1); g.line(8, cy + 3, 6, cy + 6, m, 1); g.end();
  g.begin(); g.poly([[-2, cy - 15], [-3, cy - 23], [2, cy - 16]], C.bone, 3); g.poly([[-9, cy - 14], [-15, cy - 20], [-6, cy - 17]], C.bone, 4); g.poly([[1, cy - 13], [8, cy - 17], [4, cy - 8]], m, 4); g.end();
  g.begin(); g.ell(-4.4, cy - 10, 7.4, 6.6, m); const op = 1 + bump(a) * 5; g.poly([[-11.5, cy - 8], [-3, cy - 7], [-4, cy - 5 + op], [-10, cy - 6 + op]], C.ink, 0); teeth(g, -11.4, cy - 8, -3.4, cy - 7.2, 4, 2.6); if (op > 3) teeth(g, -10, cy - 6 + op, -4, cy - 5 + op, 3, -2); g.poly([[-12, cy - 13], [-4, cy - 11.4], [-4, cy - 14], [-10, cy - 15]], m, 2); g.end();
  g.begin(); const sh = blink(t, 2) || hu > 0.4; glow(g, -9, cy - 10.6, 1.6, 1.3, C.cyan, sh); glow(g, -4, cy - 10.4, 1.7, 1.4, C.cyan, sh); g.end(FLAT); g.begin(); g.poly([[-13, cy - 14], [-6.2, cy - 10.8], [-6.4, cy - 13]], m, 2); g.poly([[0, cy - 14.4], [-6, cy - 10.8], [-6, cy - 13]], m, 2); g.end();
  wing(-1, 0.9, 3); g.pop();
}

// ---------- Blinkern: ett trafikljus som har slitit sig loss ----------
function blinkern(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), m = R('#e0a21e'), pole = C.steelD, sw = sin(t * 1.8) * 0.05, step = sin(t * 4), on = a > 0 ? 0 : floor(t * 0.8) % 3, cols = [C.red, C.amber, C.lime], ys = [-42, -34.4, -26.8];
  g.push(hu * 3, 0, sw + hu * 0.12 - A * 0.2);
  halo(g, -1.4, ys[on], 15, cols[on]);
  g.begin(); for (const s of [-1, 1]) { g.thick(0, -11, s * 8, -8 + step * s, 2.4, pole, 2); g.thick(s * 8, -8 + step * s, s * 11, -0.6 + min(0, step * s), 2.2, pole, 3); g.ell(s * 11.6, -1 + min(0, step * s), 3.4, 1.8, C.tar, false, null, 3); } g.end();       // benen av böjt rör
  g.begin(); g.thick(0, -9, 0, -24, 4, pole, 3); for (let i = 0; i < 4; i++) g.rect(-2, -12 - i * 3, 4, 1.4, i % 2 ? C.white : C.red, 3); g.end();
  const arm = (s, f) => { const hx = s * 17 - f * max(0, A) * 16, hy = -21 - f * bump(a) * 16 + sin(t * 2 + s) * 1.5; g.begin(); tube(g, [s * 6, -30], [s * 15, -34], [hx, hy], 1.7, 1.5, pole, 8, 3); for (let k = 0; k < 3; k++) g.thick(hx, hy, hx + (s < 0 ? -4 : 3) + k, hy + 1 + k * 2, 1.3, pole, 4); g.end(); };
  arm(1, 0);
  g.begin(); g.poly([[-7, -48], [7, -48], [8, -46], [8, -23], [6, -21], [-6, -21], [-8, -23], [-8, -46]], m, 3); g.rect(5, -46, 2, 23, m, 2); g.rect(-7, -46, 1, 23, m, 5); g.poly([[-8, -48], [0, -53], [8, -48]], m, 4); g.line(3, -48, 1, -43, m, 1); g.line(1, -43, 4, -40, m, 1); g.end();
  g.begin(); ys.forEach((y, i) => { g.ell(-1.4, y, 4, 3.8, C.ink, false, null, 0); g.ell(-1.4, y, 3.2, 3, cols[i], false, null, i === on ? 5 : 1); if (i === on) g.ell(-2.4, y - 1, 1, 1, C.white, false, null, 5); }); g.end(FLAT);
  g.begin(); ys.forEach((y) => { g.poly([[-6.6, y - 3.4], [-1.4, y - 5.4], [4, y - 3.4], [3, y - 2.6], [-1.4, y - 4], [-7.4, y - 1.6]], m, 2); }); g.end();
  g.begin(); const sh = hu > 0.4 || blink(t, 4); g.poly([[-7.4, -47], [-1, -44.4], [-1, -46]], C.ink, 0); g.poly([[5, -47], [-1, -44.4], [-1, -46]], C.ink, 0); if (!sh) { g.rect(-3, ys[0] - 0.6, 2, 2, C.ink, 0); } teeth(g, -5.6, -22, 5, -22, 5, -2.8 - bump(a) * 1.5, C.bone, 4); g.end(FLAT);
  arm(-1, 1);
  g.begin(); g.thick(5, -23, 10, -15 + step, 1, C.red, 3); g.thick(6, -23, 13, -18 - step, 1, C.cyan, 3); if (floor(t * 7) % 5 === 0) { g.ell(10, -15 + step, 1.6, 1.6, C.white, false, null, 5); } g.end();                                                  // kablar som slår gnistor
  g.pop();
}

// ---------- Bilkrypet: ett bilvrak med spindelben ----------
function bilkrypet(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), m = R('#c23a2e'), by = -21 + sin(t * 2) * 1.4 - bump(a) * 6, gl = R('#86c9d8'), walk = t * 5;
  g.push(-max(0, A) * 12 + hu * 3, 0, 0);
  // ben: fäste, knä och fot. Det främsta paret går högt över ansiktet, så att det alltid syns.
  const leg = (x, dk, up, df, ph, back) => { const l = max(0, sin(walk + ph)) * 3, front = dk < -12, hit = front ? bump(a) * 15 : 0, kx = x + dk - (front ? max(0, A) * 9 : 0), ky = by - up - l - hit * 0.5, fx = x + df + cos(walk + ph) * 2 - (front ? max(0, A) * 13 : 0), fy = -0.6 - l - hit * (A < 0 ? 1.4 : 0.2); g.begin(); g.thick(x, by, kx, ky, 3.8, C.steelD, back ? 1 : 2); g.poly([[kx - 2.4, ky], [kx + 2.4, ky], [fx + 0.7, fy], [fx - 0.7, fy]], C.steelD, back ? 2 : 4); g.end(); g.begin(); g.ell(kx, ky, 3, 3, back ? C.steelD : C.steel, true); g.end(); };
  leg(-6, -26, 23, -40, 0.6, true); leg(0, -8, 23, -14, 2.4, true); leg(10, 9, 22, 16, 1.4, true); leg(17, 15, 17, 24, 3.6, true);
  g.push(0, by, hu * 0.08 - A * 0.1);
  g.begin(); g.poly([[-10, -8], [-3, -20], [13, -21], [22, -8]], m, 4); g.poly([[-7.4, -9], [-2, -18], [4, -18.4], [4, -9]], gl, 2); g.poly([[6.6, -9], [6.6, -18.6], [12, -18.8], [18.4, -9]], gl, 1); g.line(-5, -11, 0, -17, gl, 5); g.line(9, -11, 12, -17, gl, 4); g.line(-2, -16, 2, -11, C.white, 5); g.line(2, -12, -2, -10, C.white, 5); g.end();                         // tak och spruckna rutor
  g.begin(); g.poly([[-28, -5], [-25, -11], [-11, -11.4], [25, -9.4], [29, -4], [28, 6], [-27, 6]], m, 3); g.rect(-20, 3.4, 47, 2.6, m, 1); g.poly([[8, -9], [14, -9.4], [17, -2], [11, 1], [9, -3]], C.rust, 3); g.line(5, -9, 5, 4, m, 1); g.line(19, -9, 19, 4, m, 1); g.rect(7, -4, 3, 1, m, 5); g.poly([[21, -6], [26, -5], [25, 1], [22, 2]], C.rustD, 3); g.poly([[-25, -11], [-11, -11.4], [-9, -9], [-26, -8]], m, 5); g.end();
  g.begin(); for (const x of [-9, 20]) { g.ell(x, 6, 5.8, 5.6, C.tar, false, null, 2); g.ell(x, 6, 3.2, 3.2, C.steel, false, null, 3); g.ell(x, 6, 1.3, 1.3, C.tar, false, null, 1); } g.end();
  const op = 3 + bump(a) * 7 + (hu > 0.3 ? 3 : 0), sh = blink(t, 6) || hu > 0.4;                                                                                 // kylaren är munnen, lyktorna är ögonen
  g.begin(); g.poly([[-33, -1], [-15, -1], [-15, 4 + op * 0.8], [-32, 4 + op]], C.ink, 0); teeth(g, -33, -1.4, -15, -1.4, 6, 4.6, C.steel, 5); teeth(g, -32, 4.6 + op, -15, 4.2 + op * 0.8, 6, -4.2, C.steel, 4); g.end();
  g.begin(); g.poly([[-34, 4 + op], [-14, 3.4 + op * 0.8], [-14, 7 + op * 0.8], [-32, 8 + op]], C.steel, 3); g.rect(-34, -3, 20, 2, C.steel, 4); g.end();
  halo(g, -34, -7.6, 9, C.amber);
  g.begin(); glow(g, -29, -7.6, 3.9, 3.5, C.amber, sh); glow(g, -19, -7.8, 3.6, 3.3, C.amber, sh); g.end(); g.begin(); if (!sh) { g.ell(-30, -7.2, 1.1, 2, C.ink, false, null, 0); g.ell(-20, -7.4, 1.1, 2, C.ink, false, null, 0); } g.end(FLAT);
  g.begin(); g.poly([[-35, -14], [-24, -9.4], [-24, -12], [-33, -15.6]], m, 2); g.poly([[-13, -14], [-24, -9.6], [-24, -12], [-15, -15.6]], m, 2); g.end();
  g.begin(); for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i / 4) % 1; g.ell(31 + u * 9, 2 - u * 15, 1.4 + u * 2.6, 1.3 + u * 2.2, C.steelD, true, null, 3); } g.end();                      // avgaser
  g.pop(); leg(-6, -31, 25, -46, 2.2, false); leg(2, -8, 20, -7, 4.2, false); leg(12, 12, 20, 17, 5, false); leg(19, 17, 15, 29, 0.4, false); g.pop();
}

// ---------- Skrotjätten: allt som staden har slängt ----------
function skrotjatten(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), br = sin(t * 1.7), bag = R('#38354c'), bag2 = R('#4c4766'), fr = R('#c9d2d6'), wood = R('#8a6238'), by = br * 1.2;
  g.push(hu * 3, 0, hu * 0.08);
  g.begin(); for (const [x, s] of [[-9, -1], [11, 1]]) { for (let i = 0; i < 3; i++) { g.ell(x + s, -3 - i * 4.4, 8 - i * 0.6, 3.1, C.tar, false, null, i % 2 ? 3 : 2); g.ell(x + s, -4 - i * 4.4, 4.4, 1.2, C.ink, false, null, 0); } } g.end();                           // benen är däck
  g.push(0, by, 0);
  g.begin(); tube(g, [17, -44], [30, -38], [27, -21 + br], 5.6, 5, bag, 9, 2); g.end(); g.begin(); g.ell(27, -15 + br, 7.6, 7, bag2); g.poly([[24, -22 + br], [27, -26 + br], [30, -22 + br]], bag2, 4); g.rect(22, -12 + br, 9, 1, bag2, 1); g.end();                      // bakre armen, en säck
  g.begin(); g.ell(10, -30, 13, 14, bag); g.ell(-9, -29, 12, 13, bag); g.ell(1, -44, 17, 11, bag); g.ell(-11, -46, 8, 7, bag2); g.ell(14, -47, 8, 7, bag2); g.poly([[13, -53], [16, -58], [19, -53]], bag2, 4); g.end();
  g.begin(); g.rect(-9, -43, 19, 26, fr, 3); g.rect(-9, -43, 2, 26, fr, 5); g.rect(7, -43, 3, 26, fr, 2); g.rect(-9, -34, 19, 1.2, fr, 1); g.rect(-6, -32, 1.8, 7, C.steelD, 3); g.rect(-6, -40.6, 1.8, 4, C.steelD, 3); g.poly([[2, -26], [8, -27], [9, -19], [4, -18]], C.rust, 3); g.line(3, -42, 6, -36, fr, 1); g.end();                 // kylskåpet är bröstet
  g.begin(); g.poly([[-22, -34], [-10, -39], [-9, -37], [-21, -32]], wood, 3); g.poly([[10, -24], [22, -28], [23, -26], [11, -22]], wood, 4); g.end();
  g.begin(); const hy = -60; g.ell(-3, hy + 2, 10, 8.6, bag2); g.end();                                                                                              // huvudet är en gammal teve
  g.push(-5, hy - 1, br * 0.04 - A * 0.12); halo(g, 0, 0, 17, C.cyan); g.begin(); g.rect(-11, -8, 21, 16, wood, 3); g.rect(-11, -8, 21, 1.6, wood, 5); g.rect(7, -8, 3, 16, wood, 2); g.rect(-9.6, -6, 15, 12, C.ink, 0); g.ell(8.4, -3, 1, 1, C.steel, false, null, 5); g.ell(8.4, 1, 1, 1, C.steel, false, null, 4); g.thick(0, -8, -6, -17, 1.1, C.steel, 4); g.thick(1, -8, 7, -16, 1.1, C.steel, 3); g.end();
  g.begin(); g.rect(-9, -5.4, 14, 10.8, C.cyan, 2); for (let i = 0; i < 4; i++) g.rect(-9, -5 + ((i * 3 + floor(t * 9)) % 11), 14, 0.8, C.cyan, 3);
  const sh = blink(t, 8) || hu > 0.4; if (sh) { g.rect(-7.6, -2, 4, 1, C.white, 5); g.rect(-0.6, -2, 4, 1, C.white, 5); } else { g.poly([[-8, -4.4], [-3.4, -2.4], [-3.4, -0.2], [-7.6, -0.6]], C.white, 5); g.poly([[4, -4.4], [-0.8, -2.4], [-0.8, -0.2], [3.4, -0.6]], C.white, 5); } for (let i = 0; i < 6; i++) g.rect(-7.4 + i * 1.9, 1.6 + (i % 2) * (1.2 + bump(a) * 1.4), 1.9, 1.3, C.white, 5); g.end(FLAT); g.pop();
  const sx = -17, up = max(0, -A), dn = max(0, A), hx = -29 - dn * 17 + up * 9, hy2 = -20 + br - up * 42 + dn * 9;                                                         // främre armen slår med en bildörr
  g.begin(); tube(g, [sx, -45], [-32 + up * 8, -38 - up * 16], [hx, hy2], 6, 5, bag, 10, 3); g.end(); g.begin(); g.push(hx, hy2, -0.35 - up * 1.1 + dn * 0.9); g.poly([[-7, -3], [-5, -14], [6, -14], [9, -3], [9, 13], [-7, 13]], R('#d8a02a'), 3); g.poly([[-4.6, -4], [-3, -12], [4.6, -12], [6.4, -4]], R('#86c9d8'), 2); g.rect(-7, 3, 16, 1.4, R('#d8a02a'), 1); g.rect(4, 0, 3, 1.2, C.steel, 5); g.poly([[-7, 7], [-1, 8], [-3, 13], [-7, 13]], C.rust, 3); g.pop(); g.end(); g.begin(); g.ell(hx + 1, hy2 + 1, 4, 3.6, bag2); g.end();
  g.pop(); g.pop();
}

// ---------- Betongkungen: höghuset som vaknade. Bossen ----------
const NEON = [C.red, C.cyan, C.amber, C.lime];
function betongkungen(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), up = max(0, -A), dn = max(0, A), br = sin(t * 1.3), con = R('#8b8794'), conD = R('#66626f'), brick = R('#9a4f3c'), win = R('#ffd36a'), gold = R('#f2b632'), step = sin(t * 1.3) * 1.2;
  g.push(hu * 4 + (a > 0.55 && a < 0.72 ? sin(t * 60) : 0), 0, hu * 0.04);
  // bakre armen: en byggkran med rivningskula
  const cx = 30, cy = -84 + br, kx = 52, ky = -112 + br * 2 - up * 5, bx = kx + 12 + sin(t * 1.6) * 5, bly = -40 + br * 2;
  g.begin(); g.thick(cx - 4, cy, kx, ky, 6, gold, 2); for (let i = 0; i < 5; i++) { const u = i / 5; g.line(cx - 4 + (kx - cx + 4) * u - 2, cy + (ky - cy) * u, cx + (kx - cx + 4) * (u + 0.14), cy + (ky - cy) * (u + 0.2) + 2, gold, 5); } g.thick(kx, ky, kx + 13, ky + 9, 4.4, gold, 3); g.end();
  g.begin(); g.thick(kx + 12, ky + 9, bx, bly - 9, 1.2, C.steelD, 3); g.end(); g.begin(); g.ell(bx, bly, 9.6, 9.6, C.steelD); g.rect(bx - 2, bly - 12, 4, 4, C.steel, 3); g.end();
  // ben av brofästen
  g.begin(); for (const [x, s] of [[-15, -1], [17, 1]]) { const l = max(0, step * s) * 1.5; g.poly([[x - 9, -28], [x + 9, -28], [x + 11, -6 - l], [x - 11, -6 - l]], conD, 3); g.rect(x - 13, -7 - l, 26, 7, con, 3); g.rect(x - 13, -7 - l, 26, 1.6, con, 5); g.rect(x - 5, -24, 2, 16, conD, 1); g.rect(x + 3, -24, 2, 16, conD, 4); for (let k = 0; k < 3; k++) g.poly([[x - 13 + k * 8, -l], [x - 9 + k * 8, -l], [x - 12 + k * 8, -4 - l]], C.ink, 1); } g.end();
  g.push(0, br * 1.4, -A * 0.05);
  // sidohus på axlarna
  g.begin(); g.rect(22, -88, 15, 34, brick, 2); g.rect(22, -88, 15, 2, brick, 4); g.poly([[21, -88], [29.5, -95], [38, -88]], conD, 3); g.end(); g.begin(); g.rect(-37, -86, 13, 30, brick, 3); g.rect(-37, -86, 13, 2, brick, 5); g.rect(-35, -93, 4, 7, conD, 3); g.end();
  g.begin(); for (const [x0, n] of [[24.6, 3], [-35, 3]]) for (let r = 0; r < 4; r++) for (let k = 0; k < n; k++) { const lit = hash(r * 7 + k, x0) > 0.45 && !(floor(t * 2 + k + r) % 11 === 0); g.rect(x0 + k * 3.6, -82 + r * 6.4, 2.2, 3.6, lit ? win : C.ink, lit ? 4 : 1); } g.end(FLAT);
  // tornet
  g.begin(); g.poly([[-25, -104], [25, -104], [28, -24], [-28, -24]], con, 3); g.poly([[15, -104], [25, -104], [28, -24], [18, -24]], con, 2); g.rect(-27, -106, 54, 5, conD, 4); g.rect(-27, -102, 54, 1.2, conD, 1); g.rect(-28.6, -28, 57, 5, conD, 3); g.poly([[-25, -101], [-22, -101], [-25, -30], [-27.6, -30]], con, 5); g.line(9, -100, 5, -90, con, 1); g.line(5, -90, 10, -84, con, 1); g.line(-20, -50, -14, -44, con, 1); g.line(-14, -44, -18, -36, con, 1); g.poly([[13, -60], [24, -62], [26, -46], [17, -44]], brick, 3); for (let i = 0; i < 4; i++) g.rect(14 + (i % 2) * 2, -58 + i * 3.4, 9, 0.8, brick, 1); g.end();
  g.begin(); for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const lit = hash(r * 11 + k, 5) > 0.4; g.rect(-20 + k * 7, -98 + r * 7.4, 3.6, 4.4, lit ? win : C.ink, lit ? 4 : 1); } g.end(FLAT);
  // ögonen: två brinnande fönsterrader
  const sh = blink(t, 1) || hu > 0.5;
  g.begin(); for (const [x, s] of [[-15, 1], [8, -1]]) { g.poly([[x - 9 * s, -83], [x + 9 * s, -77], [x + 8 * s, -66], [x - 8 * s, -67]], C.ink, 0); if (!sh) { g.poly([[x - 7.4 * s, -80.6], [x + 7.4 * s, -75.6], [x + 6.6 * s, -67.6], [x - 6.8 * s, -68.4]], C.red, 3); g.ell(x - 1, -72.4, 3.2, 3.4, C.amber, false, null, 5); g.ell(x - 1.6, -72.6, 1.2, 2.4, C.ink, false, null, 0); } g.rect(x - 0.5, -82, 1, 15, C.ink, 0); } g.end(FLAT);
  g.begin(); g.poly([[-29, -88], [-3, -78], [-3, -82], [-27, -92]], conD, 2); g.poly([[24, -88], [-2, -78], [-2, -82], [22, -92]], conD, 2); g.end();                                                 // ögonbryn av balkonger
  // munnen: en garageport som öppnar sig
  const op = 9 + bump(a) * 11 + (hu > 0.3 ? 5 : 0) + br; g.begin(); g.rect(-21, -59, 38, op + 7, C.ink, 0); g.end(); g.begin(); g.ell(-2, -56 + op, 13, 4.6, R('#d8425e'), false, null, 3); g.end(FLAT);
  g.begin(); for (let i = 0; i < 3; i++) g.rect(-21, -62 + i * 2.2, 38, 2, C.steel, i % 2 ? 2 : 4); teeth(g, -21, -56, 17, -56, 7, 7.6, C.bone, 4); teeth(g, -21, -51 + op, 17, -51 + op, 6, -6.6, C.bone, 3); g.end();
  g.begin(); g.rect(-24, -52 + op, 44, 5.4, conD, 3); g.rect(-24, -52 + op, 44, 1.2, conD, 5); g.end();
  // kronan: antenner och en neonskylt
  g.begin(); g.poly([[-26, -106], [-29, -121], [-18, -113], [-13, -127], [-4, -114], [3, -131], [10, -114], [19, -126], [22, -113], [31, -120], [27, -106]], gold, 3); g.poly([[-26, -106], [27, -106], [27.6, -110], [-26.8, -110]], gold, 5); g.end();
  [[-29, -121], [-13, -127], [3, -131], [19, -126], [31, -120]].forEach(([x, y], i) => { const c = NEON[(i + floor(t * 3)) % 4]; halo(g, x, y - 1, 6, c, 0.7); g.begin(); g.ell(x, y - 1, 2.6, 2.6, c, false, null, 5); g.end(); });
  g.pop();
  // främre armen: betongrör och en näve av ett bilvrak
  const sx = -29, sy = -76 + br, hx = -43 - dn * 26 + up * 14, hy = -32 + br * 2 - up * 66 + dn * 20, ex = -48 + up * 12, ey = -62 - up * 24;
  g.begin(); g.thick(sx, sy, ex, ey, 11, conD, 3); g.end(); g.begin(); g.ell(ex, ey, 7.4, 7.4, C.steelD); g.ell(ex, ey, 3, 3, C.steel, false, null, 4); g.end(); g.begin(); g.thick(ex, ey, hx, hy, 9.4, con, 3); g.thick(ex + 2, ey, hx + 2, hy, 2, con, 1); g.end();
  g.begin(); g.poly([[hx - 13, hy - 4], [hx - 8, hy - 11], [hx + 9, hy - 11], [hx + 13, hy - 2], [hx + 12, hy + 11], [hx - 12, hy + 11]], con, 3); g.poly([[hx - 13, hy - 4], [hx - 8, hy - 11], [hx + 9, hy - 11], [hx + 10, hy - 8], [hx - 7, hy - 7]], con, 5); for (let k = 0; k < 3; k++) g.rect(hx - 8 + k * 6.4, hy - 1, 1.2, 12, con, 1); for (let k = 0; k < 4; k++) g.thick(hx - 11 + k * 7, hy + 10, hx - 13 + k * 7.4, hy + 15, 1.2, C.rust, 3); g.end();                 // näven med armeringsjärn
  if (a > 0.58 && a < 0.95) { const u = (a - 0.58) / 0.37; g.begin(); for (let i = 0; i < 12; i++) { const an = PI + hash(i, 3) * PI, d = u * (16 + hash(i, 4) * 26); g.ell(hx + cos(an) * d, -3 + sin(an) * d * 0.7 + u * u * 14, 2.6 * (1 - u) + 0.6, 2.4 * (1 - u) + 0.6, con, false, null, 2 + (i % 3)); } g.end(); }                         // betongflisor
  g.pop();
}

// h och w styr hur långt striden zoomar ut (nextFight i game/battle.js). name är en nyckel i text.js.
export const FOES = {
  ratta: { id: 'stad-ratta', name: 'f_ratta', world: 50, tier: 1, h: 18, w: 26, count: 3, fly: false, draw: ratta },
  brunnis: { id: 'stad-brunnis', name: 'f_brunnis', world: 50, tier: 1, h: 26, w: 34, count: 1, fly: false, draw: brunnis },
  glufsen: { id: 'stad-glufsen', name: 'f_glufsen', world: 50, tier: 1, h: 34, w: 30, count: 1, fly: false, draw: glufsen },
  spanaren: { id: 'stad-spanaren', name: 'f_spanaren', world: 50, tier: 2, h: 42, w: 36, count: 1, fly: true, draw: spanaren },
  takgast: { id: 'stad-takgast', name: 'f_takgast', world: 50, tier: 2, h: 44, w: 46, count: 1, fly: true, draw: takgast },
  blinkern: { id: 'stad-blinkern', name: 'f_blinkern', world: 50, tier: 2, h: 52, w: 36, count: 1, fly: false, draw: blinkern },
  bilkrypet: { id: 'stad-bilkrypet', name: 'f_bilkrypet', world: 50, tier: 3, h: 44, w: 66, count: 1, fly: false, draw: bilkrypet },
  skrotjatten: { id: 'stad-skrotjatten', name: 'f_skrotjatten', world: 50, tier: 3, h: 74, w: 66, count: 1, fly: false, draw: skrotjatten },
  betongkungen: { id: 'stad-betongkungen', name: 'f_betongkungen', world: 50, tier: 'boss', h: 134, w: 96, count: 1, fly: false, draw: betongkungen },
};
