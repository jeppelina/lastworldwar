// THE IRON STOMPER, kejsarens högra hand: maskinen på två ben, ritad med ljusmotorn i lit.js.
// drawMech(L, t, pose) ritar den i L:s aktuella koordinater, fötterna i origo, vänd åt vänster, ungefär 345 enheter hög.
// Efteråt finns punkterna i L.at (skärmens pixlar): eye, core, mouth, muzN, muzF, stack, footN, footF, head, chest.
//
// pose (allt valfritt):
//   feet:  { n: [x, lyft, vinkel], f: [...] }      närmaste och bortre foten      body: [dx, dy, vinkel]     kroppen
//   head:  [vinkel, käke 0..1]    armN, armF: vinkel på kanonerna (0 = rakt fram)    recN, recF: rekyl 0..1    spin: pipornas varv
//   eye: 0..2 ögonens styrka   core: 0..2 ugnens styrka   dmg: 0..1 hur trasig den är   off: 0..1 utslagen   hatch: 0..1 luckan uppe
import { Lit } from './lit.js';
const { sin, cos, PI, max, min, hypot, atan2, acos, floor, abs, sqrt, exp } = Math;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, u) => a + (b - a) * u, sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, seg = (p, a, b) => cl((p - a) / (b - a));

export function newLit(w, h) {
  return new Lit(w, h).mat('dark', '#26243a', 0.25, 8, 0.6).mat('iron', '#55536e', 0.55, 14).mat('steel', '#9a9db8', 0.9, 22).mat('hull', '#4b4380', 0.6, 16).mat('hull2', '#352f5e', 0.45, 12)
    .mat('red', '#b32440', 0.55, 16).mat('gold', '#e6ab38', 1.1, 16, 0.5).mat('cloth', '#a01f38', 0.05, 4, 0.3).mat('skin', '#f0bd93', 0.05, 4, 0).mat('hair', '#d9822b', 0.1, 6, 0).mat('white', '#f2efe6', 0.1, 6, 0).mat('copper', '#a8623c', 0.8, 14);
}
const HIP = -152, T1 = 82, T2 = 92, BY = -226;

function leg(L, hx, hy, f, near) {
  const [fx, lift, fa = 0] = f, ax = fx + 6 - sin(fa) * -26, ay = -36 - lift, dx = ax - hx, dy = ay - hy, d = min(T1 + T2 - 2, hypot(dx, dy)), A = acos(cl((T1 * T1 + d * d - T2 * T2) / (2 * T1 * d), -1, 1)), b = atan2(dy, dx) - A, K = min(-20, hy + sin(b) * T1), kx = hy + sin(b) * T1 > -20 ? hx + sqrt(max(0, T1 * T1 - (K - hy) ** 2)) : hx + cos(b) * T1, ky = K;
  const q = near ? 1 : 0.62, D = L.dim; L.dim = D * q;
  const pist = (x0, y0, x1, y1) => { L.part(); L.cap(x0, y0, 5.5, lerp(x0, x1, 0.58), lerp(y0, y1, 0.58), 5.5, 'iron', { flat: true }); L.part(); L.cap(lerp(x0, x1, 0.5), lerp(y0, y1, 0.5), 3, x1, y1, 3, 'steel', { flat: true }); };
  // hydraulik bakom benet, sedan skenbenet
  const sx = ax - kx, sy = ay - ky, sl = hypot(sx, sy), ux = sx / sl, uy = sy / sl, px = -uy, py = ux;
  pist(kx + px * -13 + ux * 8, ky + py * -13 + uy * 8, ax - px * 11 - ux * 6, ay - py * 11 - uy * 6);
  L.part(); L.cap(kx, ky, 14, ax, ay, 11, 'iron', { flat: true, rings: 13, rw: 2 });
  L.push(kx, ky, atan2(sy, sx) - PI / 2);
  L.part(); L.plate([[-19, 10], [-25, 30], [-19, 60], [-11, 80], [10, 80], [15, 58], [14, 14]], 'hull', { bow: 0.7, bevel: 3 });
  L.cut(-14, 36, 9, 33); L.part(); L.plate([[-13, 40], [-3, 34], [6, 40], [4, 60], [-3, 70], [-10, 60]], 'red', { bow: 0.5, bevel: 2.5 }); L.bolt(-3, 45, 2, 'gold');
  L.pop();
  // lår
  L.part(); L.cap(hx, hy, 19, kx, ky, 13, 'iron', { flat: true });
  L.push(hx, hy, atan2(ky - hy, kx - hx) - PI / 2);
  L.part(); L.plate([[-25, 0], [-32, 26], [-25, 58], [-13, 70], [16, 68], [26, 40], [24, 2]], 'hull', { bow: 0.75, bevel: 3.5 });
  L.cut(-22, 20, 19, 16); L.cut(-18, 58, 15, 56); L.part(); L.rect(-30, 24, 55, 5.5, 'gold', { bevel: 1.5, bow: 0.4 }); for (let i = 0; i < 3; i++) L.bolt(-14 + i * 13, 48, 2.2);
  L.pop();
  // knäled med tagg
  L.push(kx, ky, atan2(sy, sx) - PI / 2);
  L.part(); L.plate([[6, -12], [34, -20], [15, 9]], 'gold', { bevel: 3 });
  L.part(); L.ball(0, 0, 20, 20, 'iron', { flat: 0.78 }); L.part(); L.ball(0, 0, 11, 11, 'gold', { in: 0.6 }); L.ball(0, 0, 5, 5, 'steel');
  L.pop();
  // höften
  L.part(); L.ball(hx, hy, 25, 25, 'hull2', { flat: 0.8 }); L.part(); L.ball(hx, hy, 19, 19, 'gold', { in: 0.78 }); L.part(); L.ball(hx, hy, 12, 12, 'iron', { flat: 0.6 }); for (let i = 0; i < 6; i++) L.bolt(hx + cos(i * PI / 3) * 16.8, hy + sin(i * PI / 3) * 16.8, 1.9);
  // foten: vrist, tre klor och en klack
  L.push(fx + 6, -lift, fa, 1.22);
  L.part(); L.cap(0, -32, 10, 0, -14, 14, 'iron', { flat: true });
  for (const [x, w] of [[26, 15], [-46, 19], [-30, 19]]) { const e = x < 0 ? -1 : 1; L.part(); L.plate([[x < 0 ? 4 : -6, -24], [x * 0.55, -23], [x, -12], [x + e * w, 0], [x - e * 4, 0], [x * 0.2, -4]], x === -46 ? 'hull2' : 'hull', { bevel: 3.5, tilt: [e * 0.2, -0.3] }); L.part(); L.plate([[x + e * (w - 13), -9], [x + e * (w - 5), -7], [x + e * (w + 6), 0], [x + e * (w - 15), 0]], 'steel', { bevel: 2.5 }); }
  L.part(); L.plate([[-24, -20], [-10, -33], [12, -33], [20, -18], [12, -7], [-20, -7]], 'red', { bevel: 3.5, tilt: [0, -0.35], bow: 0.3 }); L.part(); L.rect(-23, -11, 40, 4, 'gold', { bevel: 1.3 }); L.bolt(-6, -22, 2.4, 'gold');
  L.pop(); L.dim = D;
  return [kx, ky];
}

// Kanonarmen: överarm, armbåge och en trepipig snurrkanon. Origo i axeln.
function arm(L, near, ang, rec, spin, hot, key) {
  const D = L.dim; L.dim = D * (near ? 1 : 0.62); const ex = near ? 16 : 4, ey = near ? 54 : 50;
  L.part(); L.cap(0, 0, 15, ex, ey, 13, 'iron', { flat: true, rings: 11, rw: 2 });
  L.push(ex, ey, ang);
  const r = rec * 16;
  // piporna: snurrar kring sin axel, så de byter plats och djup
  const B = [0, 1, 2].map((i) => { const a = spin * 2 * PI + i * 2.094; return [sin(a) * 9.5, cos(a)]; }).sort((a, b) => a[1] - b[1]);
  for (const [y, z] of B) { L.part(); L.cap(-52 + r, y, 5.4, -112 + r, y, 5.4, 'steel', { flat: true, rings: 21, rw: 3 }); L.part(); L.cap(-108 + r, y, 7, -118 + r, y, 7, 'copper', { flat: true }); if (hot > 0.05) L.lampBall(-118 + r, y, 2, 4, [1.4 * hot, 0.7 * hot, 0.2 * hot]); if (z > 2) break; }
  L.part(); L.cap(-82 + r, 0, 17, -90 + r, 0, 17, 'iron', { flat: true }); L.part(); L.cap(-50 + r, 0, 20, -58 + r, 0, 20, 'gold', { flat: true });
  L.part(); L.plate([[24, -20], [30, 0], [22, 22], [-46, 22], [-54, 10], [-54, -12], [-44, -22]], 'hull', { bow: 0.65, bevel: 4 });
  L.cut(-30, -20, -34, 21); L.cut(4, -20, 6, 21); L.part(); L.plate([[-26, -16], [0, -16], [3, 0], [0, 14], [-28, 14], [-33, 0]], 'red', { bow: 0.5, bevel: 3 }); crown(L, -15, 6, 0.62);
  for (let i = 0; i < 3; i++) { L.part(); L.rect(10 + i * 5, -11, 2.6, 20, 'dark', { bevel: 0.6 }); }
  // ammunitionsbandet ner i magasinet
  L.part(); L.ball(12, 24, 17, 15, 'hull2', { flat: 0.7 }); L.part(); L.ball(12, 24, 9, 8, 'gold', { in: 0.65 });
  L.part(); L.ball(12, -2, 13, 13, 'iron', { flat: 0.7 }); L.bolt(12, -2, 4.5, 'gold');
  L.at[key] = [...L.pt(-122 + r, 0)]; L.pop(); L.dim = D;
}
// Kejsarens krona: märket på plåtarna
function crown(L, x, y, k) { L.push(x, y, 0, k); L.part(); L.plate([[-14, 0], [-17, -17], [-8, -8], [0, -22], [8, -8], [17, -17], [14, 0]], 'gold', { bevel: 2 }); L.pop(); }

function cloth(L, t, wind) {
  // mantel i remsor. Varje remsa får sin egen lutning så att vecken fångar ljuset.
  const n = 9, m = 6, P = (u, v) => { const w = sin(t * 3.1 * wind - v * 3.4 + u * 1.7) * 13 * v + sin(t * 5.3 * wind - v * 6 + u * 3) * 5 * v; return [14 + u * 58 + v * (34 + 30 * wind + u * 50) + w * 0.5, -50 + u * 22 + v * (176 - 34 * wind) + w * 0.55 - u * v * 20 + (v > 0.99 ? (floor(u * n) % 2 ? -26 : 4) : 0)]; };
  L.part(); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n + 0.01, v0 = j / m, v1 = (j + 1) / m + 0.01, f = sin(t * 3.1 * wind - v0 * 3.4 + u0 * 9); L.plate([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], 'cloth', { bevel: 0, tilt: [f * 0.75, -0.15] }); }
  L.part(); const a = P(0, 0), b = P(1, 0); L.cap(a[0], a[1], 4.5, b[0], b[1], 4.5, 'gold');
}
function pilot(L, t, up) {
  L.push(-26, -16 - up * 44, 0, 1.15); L.part(); L.ball(0, 26, 17, 16, 'red'); L.bolt(-6, 24, 2, 'gold'); L.bolt(-6, 31, 2, 'gold');
  const w = sin(t * 8) * 0.35; L.part(); L.cap(-13, 20, 4.5, -29, 4, 4, 'red'); L.push(-30, 2, w - 0.25); L.part(); L.cap(0, 4, 1.6, 0, -40, 1.6, 'copper'); L.part(); L.plate([[-1, -40], [-16, -42 + sin(t * 11) * 2], [-32, -37 + sin(t * 11 + 1) * 3], [-31, -19 + sin(t * 11 + 1) * 3], [-15, -23 + sin(t * 11) * 2], [-1, -20]], 'white', { bevel: 1, bow: 0.4 }); L.pop(); L.part(); L.ball(-30, 3, 5, 5, 'skin');
  L.part(); L.ball(0, 0, 17, 16, 'skin'); L.part(); L.ball(-15, 3, 4.5, 4, 'skin'); for (const x of [-10, 1]) { L.part(); L.ball(x, -3, 4.6, 5.4, 'white'); L.lampBall(x - 1.4, -2, 1.9, 2.6, [0.04, 0.03, 0.08]); }
  L.part(); L.cap(-13, 9, 4, -5, 7, 3.4, 'hair'); L.cap(-5, 7, 3.4, 7, 10, 3.8, 'hair'); L.part(); L.ball(1, -9, 18, 13, 'hull', { clip: (u, v) => v < 0.25 }); L.part(); L.rect(-19, -9, 37, 4.5, 'gold', { bevel: 1.3 }); L.pop();
}

export function drawMech(L, t, p = {}) {
  L.at = {}; const f = p.feet || {}, fn = f.n || [-20, 0, 0], ff = f.f || [26, 0, 0], [dx, dy, ba] = p.body || [0, 0, 0], [ha, jaw] = p.head || [0, 0], dmg = p.dmg || 0, off = cl(p.off || 0), hatch = cl(p.hatch || 0), eye = (p.eye ?? 1) * (1 - off), core = (p.core ?? 1) * (1 - off * 0.85), wind = p.wind ?? 1;
  const hy = HIP + dy, bx = dx, at = L.at, D0 = L.dim;
  L.push(bx, BY + dy, ba); cloth(L, t, wind); L.pop();
  at.footF = L.pt(ff[0], -ff[1]); at.footN = L.pt(fn[0], -fn[1]);
  leg(L, bx - 8, hy - 2, ff, false);
  L.push(bx, BY + dy, ba);
  // bortre axeln och kanonen
  L.push(-14, -26); arm(L, false, p.armF || 0, p.recF || 0, (p.spin || 0) + 0.2, p.hotF || 0, 'muzF'); L.dim = D0 * 0.6; L.part(); L.ball(0, -4, 30, 26, 'hull', { clip: (u, v) => v < 0.45 }); L.part(); L.ball(0, -4, 30, 26, 'gold', { in: 0.86, clip: (u, v) => v < 0.45 }); L.dim = D0; L.pop();
  // avgasrör
  for (const [x, h] of [[58, 44], [44, 54]]) { L.part(); L.cap(x, -20, 8, x + 8, -40 - h, 7, 'iron', { flat: true, rings: 12, rw: 2.4 }); L.part(); L.cap(x + 7, -36 - h, 9.5, x + 9, -46 - h, 9.5, 'copper', { flat: true }); if (core > 0.1) L.lampBall(x + 9.4, -46 - h, 6, 2.2, [0.9 * core, 0.32 * core, 0.1 * core]); }
  at.stack = L.pt(66, -92);
  // midja och bäcken
  L.part(); L.cap(6, 36, 27, 6, 76, 22, 'iron', { flat: true, rings: 10, rw: 3 });
  L.part(); L.plate([[-34, 60], [40, 60], [50, 76], [30, 96], [6, 102], [-22, 96], [-42, 76]], 'hull2', { bow: 0.6, bevel: 4 }); L.part(); L.plate([[-18, 66], [12, 66], [8, 92], [-4, 116], [-14, 92]], 'red', { bevel: 3, bow: 0.4 }); crown(L, -3, 86, 0.6);
  // skrovet
  L.part(); L.plate([[22, -62], [62, -44], [78, -8], [64, 34], [30, 56], [-26, 54], [-60, 30], [-70, 0], [-56, -34], [-26, -56]], 'hull2', { bow: 0.75, bevel: 6 });
  L.part(); L.plate([[18, -56], [54, -40], [66, -6], [52, 28], [12, 40], [2, 0], [4, -40]], 'hull', { bow: 0.6, bevel: 4 }); L.cut(56, -10, 6, -4); L.cut(30, -48, 32, 33); for (const [x, y] of [[14, -34], [46, -30], [56, 8], [20, 28]]) L.bolt(x, y, 2.6);
  // ugnen i bröstet: orden den har tagit brinner där inne
  L.part(); L.ball(-34, 14, 32, 31, 'gold', { flat: 0.84 }); L.part(); L.ball(-34, 14, 26, 25, 'dark');
  const pu = core * (0.8 + sin(t * 4.3) * 0.13 + sin(t * 11) * 0.06); L.lampBall(-34, 14, 23, 22, [0.62 * pu + 0.03, 0.12 * pu + 0.01, 0.05 * pu + 0.02]); L.lampBall(-34, 15, 18, 17, [1.0 * pu + 0.03, 0.36 * pu, 0.07 * pu]); L.lampBall(-34, 17, 11 + sin(t * 7), 10, [1.25 * pu, 0.8 * pu, 0.25 * pu]);
  for (let i = 0; i < 4; i++) { L.part(); L.cap(-54 + i * 13.4, -8 + abs(i - 1.5) * 4, 3, -54 + i * 13.4, 36 - abs(i - 1.5) * 4, 3, 'iron', { flat: true }); } L.part(); L.cap(-58, 14, 3, -10, 14, 3, 'iron', { flat: true });
  at.core = L.pt(-34, 14); at.chest = L.pt(0, 0);
  if (dmg > 0.55) { L.part(); L.plate([[30, 6], [44, -2], [56, 10], [50, 26], [36, 30], [26, 20]], 'dark', { bevel: 3 }); const z = 0.6 + sin(t * 23) * 0.3; L.lamp([[36, 8], [46, 6], [49, 18], [40, 24], [33, 17]], [1.2 * z, 0.42 * z, 0.1 * z]); }
  L.pop();
  leg(L, bx + 16, hy, fn, true);
  L.push(bx, BY + dy, ba);
  // huvudet: hals, käke, hjälm, visir och krona
  L.push(-44, -44, ha);
  L.part(); L.cap(22, 14, 17, -14, 0, 15, 'dark', { rings: 8, rw: 2.6 });
  if (hatch < 0.98 || off < 1) { /* hjälmen ritas nedan */ }
  L.push(-10, 6, -jaw * 0.42); L.part(); L.plate([[4, -4], [6, 14], [-12, 28], [-44, 27], [-56, 15], [-50, 5]], 'iron', { bow: 0.5, bevel: 3 }); L.part(); L.plate([[-10, 15], [-16, 26], [-43, 25], [-52, 16]], 'hull', { bevel: 2.5 }); for (let i = 0; i < 5; i++) { L.part(); L.plate([[-46 + i * 9, 6], [-42 + i * 9, -4], [-38 + i * 9, 6]], 'steel', { bevel: 1.5 }); } L.pop();
  if (jaw > 0.04 && eye > 0.05) { L.part(); L.lamp([[-10, 5], [-50, 3], [-52, 5 + jaw * 15], [-14, 9 + jaw * 4]], [1.2 * eye, 0.42 * eye, 0.08 * eye]); for (let i = 0; i < 5; i++) { L.part(); L.plate([[-50 + i * 9, 3], [-46 + i * 9, 9 + jaw * 3], [-42 + i * 9, 3]], 'steel', { bevel: 1.5 }); } }
  at.mouth = L.pt(-36, 9);
  if (hatch > 0.02) { L.part(); L.plate([[14, -8], [-50, -8], [-44, 6], [10, 8]], 'dark', { bevel: 2 }); pilot(L, t, sm(hatch)); L.part(); L.plate([[16, -10], [14, 9], [-22, 12], [-60, 6], [-64, -8], [-30, -12]], 'hull', { bevel: 3.5, bow: 0.4 }); L.part(); L.rect(-62, -9, 77, 4, 'gold', { bevel: 1.2 }); }
  L.push(14, -14, hatch * 1.75); L.push(-14, 14);
  for (const [x, y, h, r] of [[14, -36, 34, 0.75], [2, -43, 43, 0.48], [-11, -48, 54, 0.22], [-24, -47, 43, -0.02], [-36, -41, 32, -0.25]]) { const cut = dmg > 0.4 && x === 2 ? 0.42 : 1; L.push(x, y, r); L.part(); L.plate(cut < 1 ? [[-7, 6], [-5, -14], [0, -10], [4, -20], [7, 6]] : [[-8.5, 6], [-4, -h * 0.55], [4, -h], [5, -h * 0.45], [9, 6]], 'gold', { bevel: 3 }); L.pop(); }
  L.part(); L.plate([[20, -30], [6, -44], [-20, -50], [-48, -38], [-68, -14], [-72, 0], [-58, 5], [-30, 2], [-10, 12], [18, 10], [26, -8]], 'hull', { bow: 0.7, bevel: 4.5 });
  L.part(); L.plate([[22, -31], [6, -46], [-20, -53], [-45, -42], [-41, -34], [-19, -43], [3, -36], [16, -24]], 'gold', { bevel: 2.4, tilt: [0, -0.2] }); for (const [x, y] of [[-32, -42], [-8, -44], [10, -36]]) { L.part(); L.ball(x, y, 3.6, 3.6, 'red'); } L.part(); L.plate([[-22, -40], [-42, -33], [-56, -21], [-50, -18], [-36, -26], [-18, -30]], 'red', { bevel: 2.5, tilt: [-0.1, -0.4] });
  L.part(); L.plate([[-70, -14], [-60, -22], [-30, -28], [-10, -20], [-14, -7], [-36, -2], [-66, -3]], 'dark', { bevel: 2 });   // visirets mörker
  if (eye > 0.03 || off) { const e = max(0.05, eye * (dmg > 0.7 ? 0.8 + 0.3 * sin(t * 31) : 1)), c = [1.3 * e, 0.52 * e, 0.08 * e], h = [1.6 * e, 1.15 * e, 0.45 * e]; L.lamp([[-54, -9], [-22, -23], [-19, -13], [-36, -6]], c); L.lamp([[-49, -10], [-27, -19], [-25, -14], [-37, -9]], h); L.lamp([[-69, -10], [-61, -15], [-59, -8], [-66, -6]], c); }
  at.eye = L.pt(-37, -13);
  L.part(); L.plate([[-64, -23], [-28, -35], [-8, -27], [-10, -20], [-30, -26], [-60, -15]], 'gold', { bevel: 2.4, tilt: [0, -0.3] });   // sträng panna
  L.part(); L.plate([[-2, -30], [16, -24], [20, -4], [8, 14], [-8, 6], [-10, -14]], 'hull2', { bevel: 3, bow: 0.4 }); L.part(); L.ball(5, -9, 9, 9, 'gold', { in: 0.6 }); L.bolt(5, -9, 4);
  L.pop(); L.pop(); at.head = L.pt(-24, -20); L.pop();
  // närmaste axeln och kanonen
  L.push(30, -28); arm(L, true, p.armN || 0, p.recN || 0, p.spin || 0, p.hotN || 0, 'muzN');
  if (dmg < 0.72) {
    for (const [x, y, r] of [[-20, -26, -0.62], [4, -34, 0], [28, -24, 0.7]]) { L.push(x, y, r); L.part(); L.plate([[-8, 6], [0, -28], [8, 6]], 'steel', { bevel: 3.5 }); L.pop(); }
    L.part(); L.ball(4, -2, 43, 36, 'hull', { clip: (u, v) => v < 0.42 + u * 0.12 }); L.part(); L.ball(4, -2, 43, 36, 'gold', { in: 0.87, clip: (u, v) => v < 0.42 + u * 0.12 }); L.part(); L.plate([[-34, 12], [42, 14], [40, 21], [-32, 19]], 'gold', { bevel: 2 });
    L.part(); L.ball(4, -7, 24, 20, 'red', { flat: 0.86 }); crown(L, 4, 3, 0.95);
    if (dmg > 0.28) { L.cut(28, -30, 18, -14, 2.4); L.part(); L.lamp([[24, -32], [16, -18], [22, -10], [15, 2], [19, -10], [12, -18]], [1.1, 0.4, 0.1]); }
  } else { L.part(); L.ball(0, 0, 22, 22, 'iron', { flat: 0.75 }); L.part(); L.ball(0, 0, 13, 13, 'copper', { in: 0.6 }); L.part(); L.plate([[10, -20], [32, -30], [26, -8]], 'hull', { bevel: 3 }); L.part(); L.plate([[-26, 6], [-12, -4], [-14, 14]], 'hull', { bevel: 2.5 }); }
  L.pop(); L.pop();
  at.k = L.t.k;
}

// ---------- Rörelser ----------
// Gången: u räknar steg (en hel per fotnedsättning), S = steglängd. Kroppen har åkt -u*S när foten slår i.
export function walkPose(u, S = 92, k = 1) {
  const foot = (o) => { const v = (u + o) / 2, n = floor(v), q = (v - n) * 2; const base = -(n * 2 - o) * S; let x, l, a; if (q < 1) { x = base; l = 0; a = 0; } else { const w = q - 1, e = sm(w); x = base - 2 * S * e; l = sin(PI * Math.pow(w, 0.8)) * 46 * k; a = w < 0.4 ? -0.35 * sin(w / 0.4 * PI) : 0.28 * sin((w - 0.4) / 0.6 * PI); } return [x + u * S - S * 0.5, l, a]; };
  const w = u - floor(u), land = exp(-w * 7) * sin(w * 16) * 9 * k, rise = -sin(w * PI) * 11 * k;
  return { feet: { n: foot(0), f: foot(1) }, body: [0, rise + land + 6, -0.025 + sin(u * PI) * 0.022], head: [sin(u * PI + 0.6) * 0.04, 0], armN: 0.1 + sin(u * PI) * 0.07 + land * 0.004, armF: 0.06 - sin(u * PI) * 0.07 };
}
// Vila: hydrauliken andas, vikten flyttas, huvudet spanar och kanonerna rättar till sig.
export function idlePose(t) {
  const b = sin(t * 1.7), s = sin(t * 0.63), look = sm((sin(t * 0.41) + 0.55) * 2) - 0.5;
  return { feet: { n: [-42, 0, 0], f: [62, 0, 0] }, body: [s * 5, 7 + b * 4.5, s * 0.02], head: [look * 0.13 + sin(t * 1.7 - 0.7) * 0.03, 0.05 + max(0, sin(t * 0.9)) * 0.05], armN: 0.16 + sin(t * 1.7 - 0.9) * 0.045, armF: 0.1 + sin(t * 1.7 - 1.4) * 0.05, spin: t * 0.05 };
}
// Attack 0: benet lyfts högt, hänger ett ögonblick och slår ner. Slaget landar vid a = 0.5.
export function stompPose(t, a) {
  const p = idlePose(t), up = a < 0.34 ? sm(a / 0.34) : a < 0.42 ? 1 : a < 0.5 ? 1 - ((a - 0.42) / 0.08) ** 2 : 0, w = seg(a, 0.5, 1), hit = a >= 0.5 ? exp(-w * 7) : 0;
  p.feet.n = [-42 - up * 26 - seg(a, 0.42, 0.5) * 20 * (1 - sm(seg(a, 0.72, 1))), up * 88, -up * 0.3]; p.body[0] += up * 20 - hit * 22; p.body[1] += -up * 16 + hit * 26 * cos(w * 12); p.body[2] += up * 0.13 - hit * 0.11; p.head = [up * 0.16 - hit * 0.2, up * 0.4 + hit]; p.armN += up * 0.32 - hit * 0.2; p.armF += up * 0.28 - hit * 0.2; p.eye = 1 + up * 0.6; p.wind = 1 + hit * 1.5; p.hit = hit;
  return p;
}
// Attack 1: kanonerna höjs, piporna snurrar upp, och sedan en lång skur.
export function gunPose(t, a) {
  const p = idlePose(t), on = sm(seg(a, 0, 0.18)) * (1 - sm(seg(a, 0.86, 1))), fire = a > 0.26 && a < 0.82, n = floor(t * 22), kick = fire ? 0.5 + 0.5 * (n % 2) : 0;
  p.armN = lerp(p.armN, -0.12, on); p.armF = lerp(p.armF, -0.1, on); p.body[0] += on * -4 + kick * 5; p.body[2] += on * -0.03 + kick * 0.015; p.spin = t * (0.05 + on * 3.2); p.recN = fire && n % 2 ? 1 : 0; p.recF = fire && !(n % 2) ? 1 : 0; p.hotN = p.hotF = seg(a, 0.2, 0.5) * (1 - seg(a, 0.8, 1)); p.fire = fire ? (n % 2 ? 'muzN' : 'muzF') : null; p.eye = 1 + on * 0.6; p.core = 1 + on * 0.5; p.head = [0.02 + kick * 0.02, 0.12 + kick * 0.1];
  return p;
}
// Fallet: d = sekunder sedan sista ordern rättades. Ögonen flimrar, ett ben viker sig, den kraschar, luckan far upp.
export const FALL = { knee: 1.0, crash: 1.75, hatch: 3.0, end: 3.8 };
export function fallPose(t, d) {
  const p = idlePose(t * 0.2), sh = d < FALL.crash ? sin(t * 47) * 3 * seg(d, 0, 0.4) : 0, k = sm(seg(d, FALL.knee * 0.7, FALL.knee + 0.2)), c = seg(d, FALL.knee + 0.2, FALL.crash) ** 2, b = d > FALL.crash ? exp(-(d - FALL.crash) * 5) * abs(sin((d - FALL.crash) * 11)) : 0;
  p.feet.n = [-42 - c * 34, 0, 0]; p.feet.f = [62 + c * 24, 0, 0]; p.body = [sh + k * 10 - c * 16, 7 + k * 34 + c * 62 - b * 16, k * -0.09 + c * 0.05 - b * 0.03 + sh * 0.002]; p.head = [k * -0.12 + c * -0.1 + sin(t * 38) * 0.05 * (1 - c), 0.5 * (1 - c)]; p.armN = 0.16 + k * 0.25 + c * -0.02; p.armF = 0.1 + k * 0.3 + c * -0.1;
  p.eye = d < FALL.crash ? (sin(t * 29) > -0.2 ? 1.2 : 0.15) : 0; p.core = d < FALL.crash ? 1.4 + sin(t * 33) * 0.6 : 0.4; p.off = sm(seg(d, FALL.crash - 0.1, FALL.crash + 0.3)); p.hatch = seg(d, FALL.hatch, FALL.hatch + 0.45); if (p.hatch > 0 && p.hatch < 1) p.hatch = min(1, p.hatch * 1.0); p.wind = 1 - c * 0.7; p.dmg = 1;
  return p;
}
