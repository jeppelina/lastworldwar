// Bunkerns monster: sex vanliga och bossen Vrålsirenen. Samma sätt som monster.js och oken-monster.js: draw(g, t, pose) med
// (0, 0) på marken mitt under, tittar åt VÄNSTER. Allt är sådant som blev kvar i skyddsrummet, och allt är påhittat här.
import { ramp as R } from '../../pixel.js';
import { C, P, clamp, bump, strike, blink, hash, glow, halo, teeth, rivets, tube, FLAT } from './monster.js';
const { sin, cos, PI, max, min, floor, abs, round } = Math;
const CAP = R('#7a4ab0'), OLIV = R('#6a7a4a'), OLIVD = R('#465236'), CREAM = R('#e8dcc0'), TIN = R('#b8c4d4'), ROD = R('#c8402e'), GUL = R('#e8b02a'), KOPP = R('#c8743a'), KOPPD = R('#7a4028'), MINT = R('#6ab8a0'), TUNG = R('#d8425e'), ELD = R('#ff8a2e');
const slag = (t, bpm = 84) => { const u = (t * bpm / 60) % 1; return max(0, 1 - u * 2.6); }, takt = (pose, t, bpm) => { const q = pose && pose.puls; return q ? { p: q.p, n: q.n } : { p: slag(t, bpm), n: floor(t * bpm / 60) }; };
const ljudring = (g, x, y, r, rp, lv = 4, b = 0.7) => { g.begin(); for (let a = -b; a <= b; a += 0.07) g.ell(x - cos(a) * r, y + sin(a) * r * 1.2, 1, 1, rp, false, null, lv); g.end(FLAT); };

// ---------- Konserverna: tre burkar som har stått för länge ----------
function konserv(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), hop = abs(sin(t * 6)) * 1.6, op = 0.5 + sin(t * 3) * 0.08 + bump(a) * 0.5 + (hu > 0.3 ? 0.3 : 0);
  g.begin(); for (const s of [-1, 1]) { g.thick(s * 3.4, -5, s * 4 + sin(t * 6) * s, -0.8, 1.8, C.steelD, 3); g.ell(s * 4.4 - 1, -0.8, 2.2, 1.2, C.steelD, false, null, 4); } g.end();
  g.push(-A * 7 + hu * 3, -4 - hop, hu * 0.2 - A * 0.16);
  g.begin(); g.rect(-7, -14, 14, 14, TIN, 3); g.rect(-7, -14, 3, 14, TIN, 5); g.rect(4, -14, 3, 14, TIN, 2); g.rect(-7, -11, 14, 8, ROD, 3); g.rect(-7, -11, 3, 8, ROD, 5); g.rect(4, -11, 3, 8, ROD, 2); g.ell(0, 0, 7, 1.8, TIN, false, null, 2); g.end();
  g.begin(); g.ell(0, -14, 7, 2.2, C.ink, false, null, 0); g.ell(1, -14.2, 5, 1.6, C.lime, false, null, 3); g.end();                                                   // något grönt där inne
  g.push(6.4, -15, op); g.begin(); g.poly([[-14, -1.4], [0, -1.4], [0, 1], [-14, 1.4]], TIN, 4); teeth(g, -14, 1, -1, 1, 6, 3, TIN, 5); g.ell(-7, -2, 2.2, 1.1, C.steelD, false, null, 4); g.end(); g.pop();                  // locket är ett gap
  g.begin(); const sh = blink(t, 2) || hu > 0.4; glow(g, -3.6, -8, 2, 1.9, C.lime, sh); glow(g, 2, -8, 1.7, 1.6, C.lime, sh); g.poly([[-7, -11], [-1.6, -9.4], [-1.6, -11]], C.ink, 0); g.poly([[4.6, -11], [-0.4, -9.4], [-0.4, -11]], C.ink, 0); g.rect(-4, -5.2, 6, 1, C.ink, 0); g.end(FLAT);
  g.pop();
}
// ---------- Lyssvampen: en självlysande svamp i gasmask ----------
function lyssvamp(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), b = sin(t * 2.2) * 1.4, puff = bump(a); g.push(-max(0, A) * 7 + hu * 3, 0, sin(t * 1.4) * 0.03 + hu * 0.16 - A * 0.14);
  halo(g, 0, -40 + b, 29, C.lime, 0.8 + puff * 0.4);
  g.begin(); for (const s of [-1, 1]) g.ell(s * 6, -2, 5, 2.8, CREAM, true, null, 2); g.poly([[-9, -26], [9, -26], [12, -4], [-12, -4]], CREAM, 3); g.poly([[4, -26], [9, -26], [12, -4], [6, -4]], CREAM, 2); g.end();
  g.begin(); for (const s of [-1, 1]) { const x = s * 20 - (s < 0 ? puff * 6 : 0), y = -12 + sin(t * 3 + s) * 3 - (s < 0 ? puff * 12 : 0); g.thick(s * 11, -17, x, y, 3.4, CREAM, 3); g.ell(x, y, 2.6, 2.4, CREAM, true); } g.end();
  const w = 1 + puff * 0.1; g.begin(); g.poly([[-27 * w, -29 + b], [-22 * w, -44 + b], [-8, -53 + b], [9, -53 + b], [22 * w, -44 + b], [27 * w, -29 + b], [14, -25 + b], [-14, -25 + b]], CAP, 3); g.poly([[-22 * w, -44 + b], [-8, -53 + b], [9, -53 + b], [12, -48 + b], [-14, -42 + b]], CAP, 5); g.poly([[14, -25 + b], [27 * w, -29 + b], [24 * w, -37 + b], [16, -31 + b]], CAP, 2); for (const [x, y, r] of [[-14, -36, 4.4], [1, -46, 4], [14, -38, 5], [4, -33, 2.6], [22, -31, 2]]) { g.ell(x, y + b, r, r * 0.86, C.lime, false, null, 4); g.ell(x - 1, y - 1 + b, r * 0.4, r * 0.4, C.white, false, null, 5); } g.end();
  g.begin(); g.poly([[-13, -24], [7, -24], [8, -13], [2, -8], [-10, -8], [-14, -14]], OLIV, 3); g.poly([[-13, -24], [7, -24], [7, -22], [-13, -22]], OLIV, 5); g.end(); const sh = blink(t, 1) || hu > 0.4; g.begin(); glow(g, -9, -18, 3.4, 3.4, C.amber, sh); glow(g, 2, -18, 3.4, 3.4, C.amber, sh); g.end(FLAT);
  g.begin(); g.ell(-6, -8, 5, 4.4, C.steelD, true); g.ell(-7, -8, 3.2, 2.8, C.ink, false, null, 1); for (let i = -1; i < 2; i++) g.rect(-10, -8.6 + i * 1.7, 5.4, 0.8, C.steel, 4); g.end();
  g.begin(); for (let i = 0; i < 8; i++) { const u = (t * 0.3 + hash(i)) % 1; g.dot(-26 + hash(i, 2) * 52, -26 - u * 40, C.lime, 5); } if (a > 0.35) for (let i = 0; i < 14; i++) { const u = clamp((a - 0.35) / 0.6 - hash(i, 4) * 0.3); if (u > 0 && u < 1) g.ell(-13 - u * (24 + hash(i, 5) * 18), -12 - u * 10 + (hash(i, 6) - 0.5) * 26 * u, 3 * (1 - u) + 0.6, 3 * (1 - u) + 0.6, C.lime, false, null, 3 + i % 3); } g.end(FLAT); g.pop();
}
// ---------- Städaren: en städrobot som tycker att du är skräp ----------
function stadare(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), v = t * 7, q = takt(pose, t, 90), arg = a > 0 ? 1 : 0;
  g.push(-max(0, A) * 8 + hu * 3, 0, hu * 0.14 - A * 0.08);
  g.begin(); for (const x of [-11, 10]) { for (let i = 0; i < 7; i++) { const s = sin(v + i * 0.9); g.thick(x, -5, x + s * 9, -0.6, 2, GUL, s > 0 ? 4 : 2); } g.ell(x, -5.4, 5, 2, C.steelD, false, null, 3); } g.end();                         // borstarna snurrar
  g.begin(); g.poly([[-16, -8], [-14, -22], [-8, -28], [10, -28], [16, -22], [17, -8]], MINT, 3); g.poly([[-14, -22], [-8, -28], [10, -28], [13, -25], [-9, -24], [-13, -19]], MINT, 5); g.poly([[11, -27], [16, -22], [17, -8], [12, -8]], MINT, 2); g.rect(-16.4, -11, 33.6, 3, C.steelD, 3); g.poly([[4, -17], [12, -18], [11, -12], [5, -12]], C.rust, 3); g.end();
  g.begin(); g.thick(2, -28, 2, -35, 5, C.steelD, 3); for (let i = 0; i < 3; i++) g.rect(-1.4, -34 + i * 2.2, 7, 0.9, C.steel, 4); g.end(); const hy = -44 + sin(t * 2.6) * 1.2;
  g.begin(); g.poly([[-13, hy - 6], [-9, hy - 10], [11, hy - 10], [14, hy - 6], [14, hy + 6], [10, hy + 9], [-10, hy + 9], [-13, hy + 6]], MINT, 3); g.poly([[-9, hy - 10], [11, hy - 10], [13, hy - 7.6], [-11, hy - 7.6]], MINT, 5); g.end(); g.begin(); g.rect(-13, hy - 5, 21, 10, C.ink, 0); g.end(FLAT);
  g.begin(); const sh = blink(t, 3) || hu > 0.4, ec = arg ? C.red : C.cyan; glow(g, -8 + sin(t) * 1, hy, 3.4, sh ? 0.6 : 3.4, ec, sh); glow(g, 2 + sin(t) * 1, hy, 3, sh ? 0.6 : 3, ec, sh); g.end(FLAT); g.begin(); g.thick(9, hy - 9, 12, hy - 16, 1.4, C.steel, 3); g.ell(12, hy - 17, 2, 2, C.red, false, null, 3 + round(q.p * 2)); g.end();
  const mx = -17 - max(0, A) * 12, my = -30 - bump(a) * 14 + sin(t * 2) * 1.5, vr = -0.35 + A * 0.9 + sin(t * 2) * 0.05; g.begin(); g.thick(-13, -20, mx, my, 3, C.steel, 3); g.end(); g.push(mx, my, vr); g.begin(); g.thick(0, -14, 0, 22, 2.2, C.rustD, 4); g.end(); g.begin(); for (let i = 0; i < 9; i++) g.thick((i - 4) * 1.2, 21, (i - 4) * 2.4 + sin(t * 4 + i) * 1.2, 33, 2.4, CREAM, 3 + i % 3); g.rect(-6, 19, 12, 3.4, ROD, 3); g.end(); g.pop(); g.begin(); g.ell(mx, my, 3.2, 3, C.steelD, true); g.end();      // moppen
  if (hu < 0.2) { g.begin(); for (let i = 0; i < 5; i++) { const u = (t * 0.5 + i / 5) % 1; g.ell(-14 + i * 7 + sin(t + i) * 2, -4 - u * 20, 1.8 * (1 - u) + 0.5, 1.8 * (1 - u) + 0.5, C.cyan, false, null, 5); } g.end(FLAT); }
  g.pop();
}
// ---------- Larmflugan: en larmlampa med vingar, som skriker när den ser någon ----------
function larmfluga(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), y0 = -30 + sin(t * 2.6) * 3, q = takt(pose, t, 120), f = sin(t * 34), lys = max(q.p, a > 0 ? 0.8 : 0);
  g.push(-A * 11 + hu * 4, y0, hu * 0.3 - A * 0.24 + sin(t * 2.6) * 0.04); halo(g, 0, -10, 13 + lys * 8, C.red);
  for (const [s, k] of [[1, 1], [-1, 0.72]]) { g.push(5, -8, (0.5 + f * 0.36) * 1); g.begin(); g.poly([[0, 0], [10 * k, -13 * s * k - 4], [25 * k, -13 * s * k - 5], [27 * k, -6 * s * k - 3], [12 * k, 1]], TIN, s > 0 ? 4 : 3); g.line(2, -1, 23 * k, -9 * s * k - 5, TIN, 2); g.end({ edge: false }); g.pop(); }
  g.begin(); g.poly([[7, -4], [18, 0], [22, 7], [14, 8], [5, 4]], C.steelD, 3); for (let i = 0; i < 3; i++) g.thick(10 + i * 4, -2 + i * 2, 8 + i * 4, 6 + i, 1.4, GUL, 4); g.thick(21, 6, 27, 11, 1.8, C.steel, 4); g.end();
  g.begin(); g.poly([[-10, -4], [10, -4], [12, 5], [-12, 5]], C.steelD, 3); g.poly([[-10, -4], [10, -4], [10.4, -2.4], [-10.4, -2.4]], C.steelD, 5); g.end();
  g.begin(); g.poly([[-9, -4], [-9, -13], [-5, -19], [4, -19], [9, -13], [9, -4]], C.red, 2 + round(lys * 2)); g.poly([[-9, -13], [-5, -19], [4, -19], [6, -16.6], [-5, -14]], C.red, 5); g.ell(0, -9, 3.6, 5, C.amber, false, null, 3 + round(lys * 2)); g.end();
  const sh = blink(t, 2) || hu > 0.4; g.begin(); glow(g, -7.6, -9.4, 3.2, 3, C.amber, sh); glow(g, 1.4, -9.4, 2.6, 2.6, C.amber, sh); g.poly([[-12, -14], [-4, -11.4], [-4, -13.6]], C.ink, 0); g.poly([[6, -14], [-1.4, -11.4], [-1.4, -13.6]], C.ink, 0); g.end(FLAT);
  const op = 2 + bump(a) * 6 + (hu > 0.3 ? 2 : 0); g.begin(); g.poly([[-13, 1], [-3, 1], [-4, 1 + op], [-12, 1 + op]], C.ink, 0); teeth(g, -13, 0.6, -3, 0.6, 5, 2.4); g.end(FLAT); g.begin(); for (let i = 0; i < 3; i++) { const x = -5 + i * 5; g.thick(x, 5, x - 2 + sin(t * 7 + i), 11, 1.4, C.steel, 3); g.thick(x - 2 + sin(t * 7 + i), 11, x + 1, 14, 1.2, C.steel, 3); } g.end();
  if (a > 0.35 && a < 0.95) for (let i = 0; i < 3; i++) ljudring(g, -12, 2, 6 + i * 7 + (a - 0.35) * 24, C.red, 5 - i); g.pop();
}
// ---------- Rörmasken: en mask av rördelar som kommer upp ur golvet ----------
function rormask(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), fr = max(0, A) * 15, up = min(0, A) * 10, seg = [[24, -2], [27, -15], [22, -28], [11, -36], [0, -38]], n = seg.length, led = (x, y, r, i) => { g.begin(); g.ell(x, y, r, r, KOPP, true); g.end(); g.begin(); g.ell(x, y, r * 1.12, r * 0.34, KOPPD, false, null, 3); g.ell(x, y - 0.6, r * 1.08, r * 0.14, KOPPD, false, null, 5); g.end({ edge: false }); };
  g.begin(); g.ell(24, -1, 17, 4, C.ink, false, null, 0); for (let i = 0; i < 9; i++) { const v = PI + i / 8 * PI; g.poly([[24 + cos(v) * 14, -1 + sin(v) * 3], [24 + cos(v) * 21, -4 + sin(v) * 7], [24 + cos(v + 0.3) * 14, -1 + sin(v + 0.3) * 3]], C.steelD, 3 + i % 2); } g.end();                       // golvet har spruckit
  g.push(hu * 4, 0, hu * 0.08); seg.forEach(([x, y], i) => { const u = i / (n - 1); led(x + sin(t * 2.4 + i) * 1.6 - fr * u, y + cos(t * 2.4 + i) * 1.2 + up * u, 11 - i * 0.4, i); });
  const hx = -10 - fr + sin(t * 2.4 + 5) * 1.6, hy = -37 + up + fr * 0.5 + cos(t * 2.4 + 5) * 1.2, op = 5 + sin(t * 3) * 1 + bump(a) * 8 + (hu > 0.3 ? 3 : 0); g.push(hx, hy, hu * 0.3 - A * 0.2);
  g.begin(); g.poly([[9, -12], [-7, -13], [-15, -8], [-16, 0], [9, 2]], KOPP, 3); g.poly([[9, -12], [-7, -13], [-15, -8], [-13, -6], [-6, -10], [9, -9]], KOPP, 5); g.end(); g.begin(); g.poly([[-16, -1], [8, 1], [6, op], [-11, op + 3]], C.ink, 0); g.ell(-3, op - 0.6, 7, 2.6, TUNG, false, null, 3); teeth(g, -16, -1.4, 4, 0.6, 6, 5, TIN, 5); g.end(FLAT); g.begin(); g.poly([[-13, op + 1], [7, op - 2], [10, 0], [12, op + 3], [2, op + 8], [-10, op + 6]], KOPPD, 3); teeth(g, -12, op + 2, 5, op - 1, 5, -4.4, TIN, 4); g.end();
  g.begin(); g.ell(9, -5, 5, 9, KOPPD, false, null, 3); g.ell(10, -5, 3, 6.6, KOPPD, false, null, 5); g.end(); const v = t * (a > 0 ? 9 : 1.6); g.push(1, -15, 0); g.begin(); g.thick(0, 0, 0, 4, 2.4, C.steel, 3); for (let i = 0; i < 3; i++) g.thick(-cos(v + i * PI / 3) * 8, -sin(v + i * PI / 3) * 2.6 - 1, cos(v + i * PI / 3) * 8, sin(v + i * PI / 3) * 2.6 - 1, 1.6, ROD, 4); g.end(); g.pop();                             // en kran på huvudet
  const sh = blink(t, 4) || hu > 0.4; halo(g, -7, -7, 8, C.lime); g.begin(); glow(g, -7, -7, 3.6, 3.2, C.lime, sh); if (!sh) g.ell(-8.2, -7, 0.9, 2.4, C.ink, false, null, 0); g.poly([[-14, -11.6], [-1, -9.6], [-1, -12.6]], KOPPD, 2); g.end(FLAT); g.pop(); g.pop();
}
// ---------- Ugnen: värmepannan har fått ben och är hungrig ----------
function ugnen(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), q = takt(pose, t, 70), st = sin(t * 3), b = q.p * 2, eld = bump(a);
  g.push(-max(0, A) * 10 + hu * 3, 0, sin(t * 1.5) * 0.02 + hu * 0.1 - A * 0.08); halo(g, -4, -26, 26 + eld * 8, ELD, 0.7);
  g.begin(); for (const s of [-1, 1]) { g.thick(s * 13, -14, s * 16, -4 - max(0, st * s) * 3, 7, C.steelD, 2); g.rect(s * 16 - 9, -5 - max(0, st * s) * 3, 17, 5, C.steelD, 3); } g.end();
  g.begin(); for (const [x, h, r] of [[10, 74, 4.4], [20, 66, 3.6]]) { g.rect(x - r, -h, r * 2, 24, KOPP, 3); g.rect(x - r, -h, r * 0.6, 24, KOPP, 5); g.rect(x - r - 1.4, -h - 2, r * 2 + 2.8, 4, KOPPD, 4); } g.end(); g.begin(); for (let i = 0; i < 6; i++) { const u = (t * 0.7 + i / 6) % 1, x = i % 2 ? 20 : 10; g.ell(x + u * 9, (i % 2 ? -68 : -76) - u * 17, 2 + u * 4 * (1 - u) * 2, 2 + u * 3 * (1 - u) * 2, C.steelD, false, null, 2 + i % 3); } g.end(FLAT);
  g.push(0, -b, 0); g.begin(); g.poly([[-25, -14], [-27, -36], [-21, -52], [-8, -60], [12, -60], [24, -51], [28, -36], [26, -14], [18, -9], [-18, -9]], C.rust, 3); g.poly([[-21, -52], [-8, -60], [12, -60], [20, -54], [-6, -54], [-18, -46], [-24, -34], [-27, -36]], C.rust, 5); g.poly([[22, -53], [28, -36], [26, -14], [18, -9], [19, -34]], C.rust, 2); g.end();
  g.begin(); for (const y of [-46, -15]) { g.poly([[-27 + abs(y + 30) * 0.12, y], [27, y], [27, y + 3], [-27 + abs(y + 30) * 0.12, y + 3]], C.steelD, 3); for (let i = 0; i < 8; i++) g.dot(-22 + i * 6.4, y + 1.4, C.steel, 5); } g.end();
  const op = 13 + eld * 6; g.begin(); g.poly([[-21, -31], [11, -31], [10, -31 + op], [-19, -31 + op]], C.ink, 0); g.end(); g.begin(); for (let i = 0; i < 8; i++) { const h = (4 + hash(i) * 6 + sin(t * 11 + i * 2) * 2) * (1 + eld * 0.5), x = -17 + i * 3.6; g.poly([[x - 2.6, -31 + op], [x, -31 + op - h], [x + 2.6, -31 + op]], i % 2 ? C.amber : C.red, 4); } g.end(FLAT); g.begin(); for (let i = 0; i < 6; i++) g.thick(-18 + i * 5.4, -32, -17 + i * 5, -31 + op, 1.6, C.steel, 3); g.thick(-23, -31.6, 13, -31.6, 3, C.steelD, 4); g.thick(-21, -30 + op, 12, -30 + op, 3, C.steelD, 3); g.end();      // eldluckan är gapet
  const sh = blink(t, 5) || hu > 0.4; g.begin(); for (const x of [-12, 4]) { g.ell(x, -40, 6.4, 6.4, C.steel, true); g.ell(x, -40, 5, 5, sh ? C.steelD : CREAM, false, null, sh ? 2 : 4); if (!sh) { g.thick(x, -40, x - 3.2 + q.p * 4, -43, 1.5, C.red, 3); g.ell(x, -40, 1.7, 1.7, C.ink, false, null, 0); } } g.poly([[-21, -50], [-5, -44], [-5, -47], [-19, -53]], C.rustD, 2); g.poly([[14, -50], [-2, -44], [-2, -47], [12, -53]], C.rustD, 2); g.end();                                        // mätarna är ögon
  for (const s of [-1, 1]) { const x = s * 33 - (s < 0 ? max(0, A) * 12 : 0), y = -18 - (s < 0 ? eld * 16 : 0) + sin(t * 2 + s) * 2; g.begin(); g.thick(s * 24, -36, s * 32, -28, 5, KOPP, 3); g.thick(s * 32, -28, x, y, 5, KOPP, 3); g.ell(s * 32, -28, 4, 4, KOPPD, true); g.end(); g.begin(); for (let i = -1; i < 2; i++) g.thick(x, y, x - 5 + i * 1.5, y + 5 + i * 3, 2.4, C.steelD, 4); g.ell(x, y, 5, 4.6, C.steelD, true); g.end(); }
  if (a > 0.4 && a < 0.96) { g.begin(); for (let i = 0; i < 16; i++) { const u = clamp((a - 0.4) / 0.5 - hash(i, 2) * 0.35); if (u > 0 && u < 1) { const r = 1.5 + u * 5 * (1.2 - u); g.ell(-22 - u * 40, -24 + (hash(i, 3) - 0.5) * 26 * u, r, r, [C.white, C.amber, C.red][min(2, floor(u * 3.2))], false, null, 4); } } g.end(FLAT); } g.pop(); g.pop();
}
// ---------- Bossen: Vrålsirenen, ett sirentorn på larvfötter ----------
function vralsiren(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), q = takt(pose, t, 84), b = max(q.p, bump(a)), sw = sin(t * 1.4) * 0.04 + hu * 0.1 - A * 0.1, vral = a > 0.35 && a < 0.97 ? (a - 0.35) / 0.62 : 0, bg = -max(0, A) * 9 + hu * 3;
  const horn = (x, y, v, r, k, gap = 0) => { g.push(x, y, v); g.begin(); g.poly([[0, -4], [0, 4], [-20 * k, r], [-20 * k, -r]], OLIV, 3); g.poly([[0, -4], [-20 * k, -r], [-20 * k, -r * 0.6], [0, -1]], OLIV, 5); g.poly([[0, 4], [-20 * k, r], [-20 * k, r * 0.6], [0, 2]], OLIV, 2); g.end(); g.begin(); g.ell(-20 * k, 0, r * 0.42, r * 1.06, C.steelD, false, null, 4); g.ell(-20.6 * k, 0, r * 0.32, r * 0.86, C.ink, false, null, 0); g.ell(-19 * k, 0, r * 0.16, r * (0.3 + gap * 0.2), C.red, false, null, 3 + round(b)); g.end(); if (gap) { g.begin(); for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2; g.poly([[-20.6 * k + cos(w) * r * 0.33, sin(w) * r * 0.9], [-20.6 * k + cos(w + 0.5) * r * 0.33, sin(w + 0.5) * r * 0.9], [-20.6 * k + cos(w + 0.25) * r * 0.16, sin(w + 0.25) * r * 0.5]], C.bone, 4); } g.end(FLAT); } g.pop(); };
  g.push(bg, 0); g.begin(); g.poly([[-40, -4], [-34, -20], [36, -20], [42, -4], [36, 0], [-35, 0]], C.tar, 3); for (let i = 0; i < 12; i++) { const u = (i + t * 1.2 % 1) / 12; g.rect(-38 + u * 76, -1.6, 4, 2.4, C.steelD, 3); } g.end(); g.begin(); for (let i = 0; i < 6; i++) { g.ell(-29 + i * 12, -8.6, 5.4, 5.4, C.steelD, true); g.ell(-29 + i * 12, -8.6, 1.8, 1.8, C.steel, false, null, 5); } g.end(); g.begin(); g.poly([[-30, -20], [-24, -34], [26, -34], [32, -20]], OLIV, 3); g.rect(-24, -34, 50, 2, OLIV, 5); for (let i = 0; i < 5; i++) g.poly([[-22 + i * 10, -22], [-17 + i * 10, -30], [-13 + i * 10, -30], [-18 + i * 10, -22]], C.amber, 4); g.end();
  g.push(0, -32, sw); g.begin(); g.poly([[-9, 0], [-6, -46], [8, -46], [11, 0]], C.steelD, 2); g.end(); g.begin(); for (let i = 0; i < 4; i++) { g.thick(-8 + i * 0.6, -i * 11 - 2, 8 - i * 0.5, -i * 11 - 11, 1.4, C.steel, 4); g.thick(8 - i * 0.5, -i * 11 - 2, -8 + i * 0.6, -i * 11 - 11, 1.4, C.steel, 3); } g.thick(-9, 0, -6, -46, 2, C.steel, 4); g.thick(11, 0, 8, -46, 2, C.steel, 3); g.end();
  horn(14, -50, PI + 0.22, 12, 1 + b * 0.06); horn(10, -76, PI - 0.4, 11, 1 + b * 0.06);
  g.begin(); g.poly([[-22, -44], [-26, -62], [-18, -78], [12, -80], [22, -66], [18, -44]], OLIV, 3); g.poly([[-18, -78], [12, -80], [16, -74], [-21, -72]], OLIV, 5); g.poly([[14, -76], [22, -66], [18, -44], [12, -44]], OLIV, 2); g.poly([[4, -58], [15, -62], [14, -48], [7, -46]], C.rust, 3); rivets(g, [[-18, -48], [-4, -47], [14, -70], [6, -77]], OLIV); g.end();
  g.begin(); for (const [x, h] of [[-16, 9], [-9, 13], [6, 12], [12, 8]]) g.poly([[x - 3, -79], [x, -79 - h], [x + 3, -79]], C.amber, 4); g.end();                                                                      // kejsarens krona, i plåt
  halo(g, -1, -89, 9 + round(b * 7), C.red); g.begin(); g.rect(-7, -84, 13, 4, C.steelD, 3); g.poly([[-6, -84], [-4, -94], [3, -94], [5, -84]], C.red, 3 + round(b * 2)); g.end();
  const sh = blink(t, 1) || hu > 0.5; halo(g, -10, -63, 12, C.amber); g.begin(); g.ell(-10, -63, 9.4, 8.8, C.steelD, true); glow(g, -10, -63, 7.4, 6.8, C.amber, sh); if (!sh) g.ell(-12.6, -62.4, 2, 4.4, C.ink, false, null, 0); g.end(); g.begin(); g.poly([[-25, -74], [5, -69], [5, -73], [-22, -79]], C.steelD, 2); g.end();
  g.pop(); const k = 1.2 + b * 0.16 + bump(vral) * 0.2, hx = -17, hy = -84 + 6; horn(hx, hy, -0.1 + sw, 17 + bump(vral) * 3, k, 1);
  if (vral) for (let i = 0; i < 4; i++) ljudring(g, hx - 24 * k, hy + 2, 6 + i * 9 + vral * 26, C.amber, 5 - i, 0.85); else if (b > 0.05) for (let i = 0; i < 2; i++) ljudring(g, hx - 24 * k, hy + 2, 8 + i * 7 + (1 - b) * 9, C.amber, 4 - i); g.pop();
}

export const BUNKERFOES = {
  konserv: { id: 'bunker-konserv', name: 'f_konserv', world: 50, tier: 1, h: 26, w: 24, count: 3, fly: false, draw: konserv },
  lyssvamp: { id: 'bunker-lyssvamp', name: 'f_lyssvamp', world: 50, tier: 1, h: 54, w: 54, count: 1, fly: false, draw: lyssvamp },
  larmfluga: { id: 'bunker-larmfluga', name: 'f_larmfluga', world: 50, tier: 2, h: 56, w: 50, count: 1, fly: true, draw: larmfluga },
  stadare: { id: 'bunker-stadare', name: 'f_stadare', world: 50, tier: 2, h: 60, w: 48, count: 1, fly: false, draw: stadare },
  rormask: { id: 'bunker-rormask', name: 'f_rormask', world: 50, tier: 3, h: 56, w: 72, count: 1, fly: false, draw: rormask },
  ugnen: { id: 'bunker-ugnen', name: 'f_ugnen', world: 50, tier: 3, h: 76, w: 72, count: 1, fly: false, draw: ugnen },
  vralsiren: { id: 'bunker-vralsiren', name: 'f_vralsiren', world: 50, tier: 'boss', h: 128, w: 100, count: 1, fly: false, draw: vralsiren },
};
