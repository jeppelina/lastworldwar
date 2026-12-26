// THE RIDDLE SPHINX i hög upplösning, ritad med ljusmotorn i lit.js: en sittande lejoninna med vingar, blå och guldrandig
// huvudduk, kobra i pannan, en gåttavla och en näsa som sitter löst.
// drawSphinx(L, t, pose) ritar i L:s aktuella koordinater, tassarna i origo, vänd åt vänster, ungefär 320 enheter hög.
// Efteråt finns punkterna i L.at (skärmens pixlar): eyeN, eyeF, head, nose, mouth, tablet, paw, chest, wing.
//
// pose (allt valfritt):
//   head: [vinkel, dx, dy]   lid: 0 öppen .. 1 stängd    look: [-1..1, -1..1] blicken    brow: -1 snäll .. 1 arg    talk: 0..1 munnen
//   happy: 0..1 glada ögon   glare: 0..1 ögonen lyser    nose: [dx, dy, vinkel] näsans flykt, eller null = borta (plåster)
//   wing: 0 hopfälld .. 1 utslagen    flap: vingslag i radianer    paw: [dx, lyft] närmaste framtassen    lean: kroppens lutning
//   lie: 0 sittande .. 1 ligger ner   dmg: 0..1 tavlans sprickor    tab: 0..1 hur mycket tavlan lyser, tabOff: tavlan är borta
//   stone: null eller (x, y) -> true där figuren fortfarande är sten (skärmens pixlar)
import { Lit } from './lit.js';
const { sin, cos, PI, max, min, hypot, atan2, acos, abs, floor } = Math;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, u) => a + (b - a) * u;

const MATS = [['fur', '#e2a856', 0.16, 8, 0.22], ['fur2', '#c98a3e', 0.14, 8, 0.25], ['belly', '#f3cf8e', 0.12, 8, 0.15], ['skin', '#d9935a', 0.22, 10, 0], ['skin2', '#b8703f', 0.15, 8, 0], ['gold', '#f2b632', 1.15, 16, 0.3], ['blue', '#2f56c4', 0.55, 14, 0.2], ['teal', '#1f9c98', 0.35, 10, 0.2],
  ['red', '#c8344a', 0.4, 12, 0.2], ['cream', '#f6e3b4', 0.25, 10, 0.12], ['white', '#fbf6ea', 0.2, 10, 0], ['ink', '#23182e', 0.1, 6, 0], ['lip', '#a04038', 0.35, 10, 0], ['iris', '#f0a020', 0.5, 14, 0], ['rock', '#a08e84', 0.15, 6, 0.9], ['rock2', '#7c6a66', 0.12, 6, 0.9], ['claw', '#fff2d2', 0.6, 14, 0]];
const N = MATS.length;
// Varje material finns två gånger: i färg och som sten. Så kan färgen svepa över statyn när den vaknar.
export function newSphinxLit(w, h) {
  const L = new Lit(w, h); for (const m of MATS) L.mat(...m);
  for (const [n, c, , , ] of MATS) { const v = parseInt(c.slice(1), 16), g = ((v >> 16) * 0.35 + ((v >> 8) & 255) * 0.5 + (v & 255) * 0.15) / 255, q = 0.46 + g * 0.34, x = (f) => ('0' + Math.round(cl(q * f) * 255).toString(16)).slice(-2); L.mat('s_' + n, '#' + x(1.06) + x(0.93) + x(0.78), 0.08, 5, 1); }
  return L;
}

// Tvåledat framben: axel, armbåge, tass. f = [x, lyft]
function foreleg(L, sx, sy, fx, lift, near, lie = 0) {
  let ax = fx + 4, ay = -20 - lift; const R = hypot(ax - sx, ay - sy), M = lie ? 999 : 119; if (R > M) { ax = sx + (ax - sx) * M / R; ay = lift > 0 ? sy + (ay - sy) * M / R : ay; } fx = ax - 4; if (lift > 0) lift = -20 - ay; const dx = ax - sx, dy = ay - sy, q0 = hypot(dx, dy), T1 = lerp(60, max(30, q0 * 0.505), lie), T2 = lerp(62, max(30, q0 * 0.505), lie), d = min(T1 + T2 - 1, q0), A = acos(cl((T1 * T1 + d * d - T2 * T2) / (2 * T1 * d), -1, 1)), b = atan2(dy, dx) - A, ex = sx + cos(b) * T1, ey = sy + sin(b) * T1, D = L.dim; if (!near) L.dim = D * 0.72;
  L.part(); L.cap(ex, ey, 17, ax, ay, 14, 'fur'); L.cap(sx, sy, 27, ex, ey, 18, 'fur');
  // armring med turkos sten
  const u = 0.62, bx = lerp(ex, ax, u), by = lerp(ey, ay, u), a = atan2(ay - ey, ax - ex);
  L.push(bx, by, a - PI / 2); L.part(); L.plate([[-18, -9], [18, -9], [17, 9], [-17, 9]], 'gold', { bow: 0.8, bevel: 2 }); L.plate([[-17, -3], [17, -3], [17, 3], [-17, 3]], 'blue', { bow: 0.8, bevel: 0 }); L.part(); L.ball(-5, 0, 5, 5, 'teal'); L.pop();
  paw(L, fx, -lift, near ? cl(lift / 60) : 0); L.dim = D; return [ex, ey];
}
function paw(L, x, y, open) {
  L.push(x, y, -open * 0.35);
  L.part(); L.ball(2, -14, 25, 16, 'fur'); L.plate([[-20, -10], [26, -10], [27, 0], [-22, 0]], 'fur', { bow: 0.6, bevel: 2 });
  for (const [tx, r] of [[-20, 10], [-8, 11], [6, 10.5]]) { if (open > 0.1) { L.part(); L.plate([[tx - 5, -8], [tx - 12 - open * 9, 1 + open * 5], [tx + 1, -2]], 'claw', { bevel: 1.5 }); } L.part(); L.ball(tx, -9, r, 9.5, 'belly'); }
  L.pop();
}
// Vinge: tre lager fjädrar i solfjäder. w: 0 hopfälld .. 1 utslagen
function wing(L, w, flap, t, near) {
  const D = L.dim; if (!near) L.dim = D * 0.66;
  const row = (n, len, r, a0, a1, m, tip, lag) => { for (let i = n - 1; i >= 0; i--) { const u = i / (n - 1), a = lerp(a0, a1, u) + flap * (1 - u * 0.3) + sin(t * 1.5 - u * 2 - lag) * 0.02, l = len * lerp(1, 0.62, u) * (0.92 + 0.08 * w), bx = cos(-0.9 * w) * u * -6, by = u * 14; L.push(bx, by, a); L.part(); L.plate([[6, -r * 0.55], [l * 0.55, -r], [l * 0.88, -r * 0.86], [l, -r * 0.1], [l * 0.93, r * 0.8], [l * 0.55, r], [6, r * 0.55]], m, { bow: 0.5, bevel: 1.6, tilt: [0, -0.12] }); if (tip) L.plate([[l * 0.76, -r * 0.92], [l * 0.88, -r * 0.86], [l, -r * 0.1], [l * 0.93, r * 0.8], [l * 0.8, r * 0.9], [l * 0.72, 0]], tip, { bow: 0.4, bevel: 1.6 }); L.cut(10, 0, l * 0.93, 0, 1); for (const q of [0.5, 0.68]) L.cut(l * q, 0, l * (q + 0.08), -r * 0.8, 0.8); L.pop(); } };
  const up = lerp(-0.72, -1.72, w), dn = lerp(0.12, -0.12, w);
  row(10, 186, 12, up, dn, 'cream', 'gold', 0); row(8, 124, 11, up - 0.02, dn - 0.02, 'teal', 'blue', 0.5); row(6, 76, 11, up - 0.04, dn - 0.05, 'red', null, 0.9);
  L.push(0, 0, up - 0.06 + flap); L.part(); L.plate([[-10, -9], [30, -13], [72, -7], [84, 0], [70, 6], [28, 9], [-8, 10]], 'gold', { bow: 0.6, bevel: 3 }); L.cut(12, 7, 30, -11, 1); L.cut(34, 7, 50, -9, 1); L.cut(54, 6, 66, -7, 1); L.part(); L.ball(2, 0, 10, 10, 'blue'); L.ball(2, 0, 5, 5, 'gold'); L.pop(); L.dim = D;
}
// Ett öga: mandelform, iris med smal pupill, tungt lock och kajal. w = halva bredden, s = åt vilket håll kajalen drar
function eye(L, x, y, w, s, p) {
  const h = w * 0.68, lid = cl(p.lid ?? 0.34), lk = p.look || [-0.4, 0.1], gl = p.glare || 0, hp = p.happy || 0, br = p.brow || 0; L.push(x, y);
  // ögonskugga och kajal
  L.plate([[-w * 1.15, 1], [-w * 0.98, -h * 0.85], [-w * 0.5, -h * 1.36], [w * 0.1, -h * 1.5], [w * 0.7, -h * 1.25], [w * 1.12, -h * 0.6], [w * 1.25, h * 0.1], [w * 0.9, h * 0.3]], 'teal', { bevel: 0 });
  if (hp > 0.5) { for (let i = 0; i < 9; i++) { const a = PI + i / 8 * PI, b = PI + (i + 1) / 8 * PI; if (i < 8) L.cap(cos(a) * w * 0.95, h * 0.4 + sin(a) * h * 1.15, 2, cos(b) * w * 0.95, h * 0.4 + sin(b) * h * 1.15, 2, 'ink'); } }
  else {
    const A = [[-w, h * 0.12], [-w * 0.55, -h * 0.72], [w * 0.15, -h * 0.92], [w * 0.75, -h * 0.4], [w, h * 0.2], [w * 0.45, h * 0.72], [-w * 0.35, h * 0.74]], O = A.map(([a, b]) => [a * 1.17, b * 1.22]);
    L.plate(O, 'ink', { bevel: 0 });
    if (lid < 0.97) {
      if (gl > 0.02) { L.lamp(A, [lerp(0.95, 0.35, gl), lerp(0.93, 1.05, gl), lerp(0.85, 1.1, gl)]); L.lampBall(lk[0] * w * 0.35, 0, w * 0.36, h * 0.7, [0.85 + gl * 0.3, 1.1, 1.1]); }
      else { L.plate(A, 'white', { bevel: 0 }); const ix = lk[0] * w * 0.42, iy = lk[1] * h * 0.3 - h * 0.05, r = h * 0.76; L.ball(ix, iy, r, r, 'iris', { clip: (u, v) => abs(v * r + iy) < h * 0.76 }); L.ball(ix, iy, r * 0.42, r * 0.66, 'ink'); L.lampBall(ix - r * 0.35, iy - r * 0.36, r * 0.24, r * 0.24, [1, 1, 0.96]); }
      // övre locket: lutar inåt när hon är arg
      const ly = lerp(-h * 0.95, h * 0.78, lid), ti = br * h * 0.34 * s; L.plate([[-w * 1.1, -h * 0.2], [-w * 0.6, -h * 0.92], [w * 0.15, -h * 1.12], [w * 0.8, -h * 0.62], [w * 1.03, ly + ti * -1 + h * 0.08], [0, ly - h * 0.1], [-w * 1.03, ly + ti + h * 0.08]], 'teal', { bevel: 0 }); L.cap(-w * 1.05, ly + ti + h * 0.1, 1.5, 0, ly - h * 0.08, 1.7, 'ink'); L.cap(0, ly - h * 0.08, 1.7, w * 1.05, ly - ti + h * 0.1, 1.5, 'ink');
    } else { L.plate(A, 'teal', { bevel: 0 }); L.cap(-w, h * 0.2, 1.6, -w * 0.1, h * 0.62, 1.9, 'ink'); L.cap(-w * 0.1, h * 0.62, 1.9, w, h * 0.22, 1.6, 'ink'); }
  }
  if (s > 0) { L.cap(w * 0.95, h * 0.2, 2, w * 1.42, -h * 0.12, 0.9, 'ink'); }
  const by = -h * 1.85 - (hp > 0.5 ? 2 : 0), bt = br * 3.4 * s; L.cap(-w * 0.95, by + 1.5 + bt, 1.5, -w * 0.1, by - 2, 1.9, 'ink'); L.cap(-w * 0.1, by - 2, 1.9, w * 1.1, by + 2 - bt, 0.9, 'ink');
  L.pop();
}
// Huvudduken: ränder som egna plåtar, smala upptill och breda nedtill. rows = [y, vänster, höger]
function stripes(L, rows, o) { for (let i = 0; i + 1 < rows.length; i++) { const [y, l, r] = rows[i], [Y, a, b] = rows[i + 1]; L.plate([[l, y], [r, y + (o.sl || 0)], [b, Y + (o.sl || 0)], [a, Y]], i % 2 ? 'gold' : 'blue', { bow: o.bow ?? 0.7, bevel: 1.2, tilt: o.tilt }); } }
function head(L, t, p) {
  const H = {};
  // baksidan av duken
  L.part(); stripes(L, [[-34, -8, 38], [-25, -8, 45], [-16, -8, 50], [-7, -8, 54], [2, -8, 57], [11, -8, 59], [20, -8, 60], [29, -8, 60], [38, -4, 59], [47, 0, 57], [55, 4, 53], [62, 10, 47]], { bow: 0.75, tilt: [0.15, 0] });
  // ansiktet
  L.part(); L.ball(-4, -2, 34, 38, 'skin'); L.ball(-9, 20, 25, 21, 'skin'); L.ball(12, 13, 17, 19, 'skin');
  // mun och haka: självbelåtet leende som drar upp på ena sidan
  const m = cl(p.talk || 0), hp = p.happy || 0; if (m > 0.08 || hp > 0.5) { const o = hp > 0.5 ? 7 + m * 4 : 2 + m * 10; L.plate([[-25, 23], [-14, 24], [2, 21], [-1, 24 + o * 0.7], [-12, 25 + o], [-22, 24 + o * 0.7]], 'ink', { bevel: 0 }); if (hp > 0.5 || m > 0.4) { L.plate([[-22, 24], [-13, 25], [-1, 22.4], [-2, 25], [-13, 27.5], [-21, 26]], 'white', { bevel: 0 }); L.ball(-12, 24 + o * 0.86, 6, o * 0.22, 'lip'); } L.cap(-26, 22.5, 1.6, -14, 23.4, 1.8, 'lip'); L.cap(-14, 23.4, 1.8, 4, 19.5, 1.3, 'lip'); }
  else { L.cap(-24, 24, 1.7, -13, 25.4, 2.6, 'lip'); L.cap(-13, 25.4, 2.6, 3, 22, 1.7, 'lip'); L.cap(-25, 23, 1, -12, 24.4, 1.2, 'ink'); L.cap(-12, 24.4, 1.2, 7, 18, 1.1, 'ink'); }
  L.cap(-17, 33, 1, -9, 33.4, 1, 'skin2');
  eye(L, 6, -1, 15.5, 1, p); eye(L, -27, -1, 10.5, -1, { ...p, brow: (p.brow || 0) });
  H.eyeN = L.pt(6, -2); H.eyeF = L.pt(-26, -2); H.mouth = L.pt(-13, 25);
  if (hp > 0.3) { L.ball(18, 13, 7, 4, 'red'); L.ball(-27, 14, 4, 3, 'red'); }
  // näsan: sitter löst. Under den en flat skåra, och ett plåster när den är borta
  if (p.nose === null) { L.plate([[-24, 8], [-9, 10], [-10, 16], [-25, 14]], 'cream', { bevel: 1.5 }); L.plate([[-20, 5], [-14, 5], [-14, 19], [-20, 19]], 'cream', { bevel: 1.5 }); }
  else { const [nx, ny, na] = p.nose || [0, 0, 0]; if (abs(nx) + abs(ny) > 1) { L.plate([[-19, 0], [-12, 0], [-10, 14], [-22, 14]], 'skin2', { bevel: 0 }); L.part(); } L.push(-16 + nx, 6 + ny, na || 0); L.plate([[-1, -12], [4, -10], [7, 5], [4, 9], [-7, 9], [-9, 5]], 'skin', { bevel: 4, bow: 0.5, tilt: [-0.15, -0.1] }); L.cap(-5, 8, 1.1, -3, 8.6, 1.1, 'ink'); L.cap(2, 8.6, 1.1, 4, 8, 1.1, 'ink'); L.pop(); H.nose = L.pt(-16 + nx, 6 + ny); }
  H.nose = H.nose || L.pt(-16, 8);
  // dukens hätta med ränder ut från pannan, guldband och kobra
  L.part(); L.ball(-1, -16, 42, 35, 'blue', { clip: (u, v) => v < -0.16 - 0.1 * u });
  for (const a of [-2.75, -2.25, -1.75, -1.25, -0.75, -0.25]) { L.cap(-3 + cos(a) * 22, -19 + sin(a) * 17, 2.2, -1 + cos(a) * 39.5, -16 + sin(a) * 32.5, 3.6, 'gold'); }
  L.part(); for (let i = 0; i < 10; i++) { const q = (u) => [lerp(-39, 37, u), -21 - sin(u * PI) * 7 + u * 3]; const a = q(i / 10), b = q((i + 1) / 10); L.cap(a[0], a[1], 4.6, b[0], b[1], 4.6, 'gold'); } for (const u of [0.24, 0.5, 0.74]) L.ball(lerp(-39, 37, u), -21 - sin(u * PI) * 7 + u * 3, 2.5, 2.5, u === 0.5 ? 'red' : 'teal');
  // främre fliken ner över bröstet, närmast oss
  L.part(); stripes(L, [[-14, 27, 40], [-5, 27, 44], [4, 26, 46], [13, 25, 47], [22, 23, 47], [31, 21, 46], [40, 19, 45], [49, 17, 43], [58, 16, 41], [67, 16, 39], [75, 17, 37]], { bow: 0.85, sl: 2 });
  L.part(); L.rect(15, 76, 24, 7, 'gold', { bevel: 2, bow: 0.5 });
  L.part(); stripes(L, [[-14, -40, -33], [-5, -42, -34], [4, -43, -34], [13, -43, -33], [22, -42, -31], [31, -41, -29], [40, -39, -27], [49, -37, -25], [58, -34, -24]], { bow: 0.85 });
  // örhänge
  L.part(); L.ball(24, 20, 5.5, 5.5, 'gold', { in: 0.45 }); L.part(); L.ball(24, 29, 3.4, 4.4, 'red');
  // kobran: egen liten varelse som svajar efter
  const s = sin(t * 2 - 0.8) * 2.4, q = p.hiss || 0, C = [[-10, -30], [-13, -42], [-9 + s * 0.4, -52], [-16 + s, -61 - q * 3]]; L.part(); for (let i = 0; i < 3; i++) L.cap(...C[i], 3.8, ...C[i + 1], 3.6, 'gold'); L.part(); L.ball(C[2][0] - 2 + s * 0.3, -53, 9 + q * 2, 10 + q * 2, 'teal'); L.ball(C[2][0] - 2 + s * 0.3, -52, 4.6, 7, 'gold'); L.part(); L.ball(C[3][0] - 3, C[3][1], 7, 5, 'gold'); L.ball(C[3][0] - 5, C[3][1] - 1.4, 1.5, 1.7, 'red'); if (q > 0.2) { L.cap(C[3][0] - 10, C[3][1] + 1, 0.9, C[3][0] - 18, C[3][1] + 2 + sin(t * 30), 0.8, 'red'); }
  H.head = L.pt(-4, 0); return H;
}
// Gåttavlan: ett frågetecken i sten. dmg ger sprickor, lit = hur mycket tecknet lyser
export function tablet(L, t, dmg, lit, ok) {
  L.part(); L.plate([[-32, 0], [32, 0], [34, -76], [24, -92], [-24, -92], [-34, -76]], 'rock', { bevel: 5, tilt: [-0.1, -0.05] }); L.part(); L.plate([[-24, -9], [24, -9], [26, -72], [18, -83], [-18, -83], [-26, -72]], 'rock2', { bevel: 2.5, tilt: [-0.1, 0.1] });
  const col = ok ? [1.0, 0.86, 0.35] : [0.3 + lit * 0.2, 0.95, 1.0], on = lit > 0.05 || ok, seg = (x0, y0, x1, y1, r) => { if (!on) return L.cap(x0, y0, r, x1, y1, r, 'ink'); const dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy) || 1, ux = dx / l * r, uy = dy / l * r, v = ok ? 1 : 0.35 + lit * 0.75; L.lamp([[x0 - ux * 0.6 - uy, y0 - uy * 0.6 + ux], [x0 - ux * 0.6 + uy, y0 - uy * 0.6 - ux], [x1 + ux * 0.6 + uy, y1 + uy * 0.6 - ux], [x1 + ux * 0.6 - uy, y1 + uy * 0.6 + ux]], col.map((c) => c * v)); };
  const Q = ok ? [[-15, -45], [-4, -30], [16, -62]] : [[-12, -60], [-9, -69], [0, -73], [9, -69], [12, -60], [8, -51], [1, -45], [0, -36]]; for (let i = 0; i + 1 < Q.length; i++) seg(...Q[i], ...Q[i + 1], 3.6); if (!ok) seg(0, -25, 0, -22, 3.8);
  const cr = [[[-34, -60], [-20, -52], [-24, -40], [-8, -30]], [[30, -84], [18, -66], [24, -52], [10, -40], [14, -20]], [[-10, 0], [-4, -16], [-16, -26]], [[-20, -90], [-10, -78], [-14, -66]]]; for (let i = 0; i < cr.length; i++) if (dmg > 0.18 + i * 0.2) for (let j = 0; j + 1 < cr[i].length; j++) L.cut(...cr[i][j], ...cr[i][j + 1], 2);
}

export function drawSphinx(L, t, p = {}) {
  const turn = (x, y) => { const a = p.lean || 0, X = x - 60, Y = y + 40; return [60 + X * cos(a) - Y * sin(a), -40 + X * sin(a) + Y * cos(a)]; };      // axlarna följer kroppens lutning
  const at = (L.at = {}), lie = cl(p.lie || 0), br = sin(t * 1.5), lean = (p.lean || 0), w = p.wing ?? 0.1, flap = p.flap || 0, pw = p.paw || [0, 0], dy = lie * 62 + (p.sink || 0);
  // svansen, tofsen släpar efter
  const tw = sin(t * (p.tail || 1.8)), T = [[92, -20], [126, -14], [148, -34 + tw * 3], [146 + tw * 5, -62 + tw * 4], [130 + sin(t * 1.8 - 0.9) * 9, -80]]; L.part(); for (let i = 0; i < 12; i++) { const c = (u) => { const n = T.length - 1, q = min(n - 1e-6, u * n), k = floor(q), f = q - k, P = (j) => T[max(0, min(n, j))], a = P(k - 1), b = P(k), d = P(k + 1), e = P(k + 2); return [0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * f * f + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * f * f * f)); }; L.cap(...c(i / 12), 8 - i * 0.2, ...c((i + 1) / 12), 7.8 - i * 0.2, 'fur2'); } L.part(); L.ball(T[4][0] - 3, T[4][1] - 9, 13, 16, 'blue'); L.ball(T[4][0] - 3, T[4][1] + 3, 9, 4, 'gold');
  // kroppen kring höften
  L.push(60, -40, 0); L.push(-60, 40 + dy * 0.45, lean); const cy = dy * 0.75;
  L.push(20, -170 + cy, 0); wing(L, w, flap * 0.9 - 0.16, t + 0.3, false); L.pop();
  at.wing = L.pt(110, -230 + cy);
  // bortre benen
  L.pop(); L.pop(); if (!p.tabOff) { L.push(-142, 0, -0.06); tablet(L, t, p.dmg || 0, p.tab || 0, p.ok); at.tablet = L.pt(0, -50); L.pop(); }
  foreleg(L, ...turn(-36 - lie * 16, -122 + dy), -64 - lie * 46, 0, false, lie);
  const sd = dy * 0.45; L.push(60, -40, 0); L.push(-60, 40, lean);
  L.part(); L.cap(56, -66 + sd * 0.4, 45, -10, -138 + cy, 40, 'fur'); L.part(); L.ball(-20, -142 + cy - br, 41, 46 + br, 'fur'); L.ball(-34, -134 + cy, 27, 40, 'belly');
  for (let i = 0; i < 3; i++) L.cap(-52 + i * 3, -120 + i * 13 + cy, 1.1, -34 + i * 3, -113 + i * 13 + cy, 1.1, 'fur2');
  L.pop(); L.pop();
  // höften, bakbenet och baktassen
  L.part(); L.ball(64, -50, 54, 53, 'fur'); L.ball(46, -34, 34, 30, 'fur'); L.cap(70, -14, 14, 24, -12, 12, 'fur'); paw(L, 14, 0, 0); L.part(); L.cap(20, -58, 1.2, 34, -88, 1.2, 'fur2'); L.cap(34, -88, 1.2, 62, -100, 1, 'fur2');
  L.push(60, -40, 0); L.push(-60, 40, lean);
  // sadeltäcke och vinge
  L.part(); L.plate([[10, -176 + cy], [34, -166 + cy], [74, -112 + sd], [58, -84 + sd], [36, -92 + cy * 0.8], [6, -138 + cy]], 'blue', { bow: 0.6, bevel: 2.5 }); L.part(); L.plate([[34, -166 + cy], [74, -112 + sd], [68, -104 + sd], [29, -157 + cy]], 'gold', { bevel: 2, bow: 0.3 });
  L.push(18, -152 + cy, 0); wing(L, w, flap, t, true); L.pop();
  // halskragen: guld, blått, rött och turkost i ringar
  const nx = -30, ny = -170 + cy, hd = p.head || [0, 0, 0]; L.part(); L.cap(-36 + hd[1], -196 + cy + hd[2], 20, nx + 2, ny + 4, 27, 'skin2'); L.part(); for (const [r, m] of [[42, 'gold'], [36, 'blue'], [29, 'gold'], [24, 'red'], [18, 'teal']]) L.ball(nx, ny + 6, r, r * 0.74, m, { clip: (u, v) => v > -0.35 }); for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.48; L.part(); L.ball(nx + cos(a) * 40, ny + 6 + sin(a) * 30, 3.8, 5.5, i % 2 ? 'red' : 'teal'); }
  at.chest = L.pt(-20, -130 + cy);
  L.push(-36 + hd[1], -178 + cy + hd[2] + br * 0.8, hd[0], 1.22); L.push(0, -44, 0); const h = head(L, t, p); Object.assign(at, h); L.pop(); L.pop();
  L.pop(); L.pop();
  // närmaste frambenet sist: det är det som slår
  foreleg(L, ...turn(-10 - lie * 16, -118 + dy), -34 - lie * 48 + pw[0], pw[1], true, lie); at.paw = L.pt(-34 - lie * 48 + pw[0], -pw[1]);
  if (p.stone) { const { id, m, w: W, k, ny: Y } = L; L.lampOff = 0; for (let y = max(0, L.y0); y <= L.y1; y++) for (let x = max(0, L.x0); x <= L.x1; x++) { const i = y * W + x; if (!id[i]) continue; const s = p.stone(x, y); if (s === 2) { L.er[i] = 1.1; L.eg[i] = 0.95; L.eb[i] = 0.5; } else if (s && m[i] < N) m[i] += N; } }
  return at;
}
// Ögonen lyser alltid (Jespers val: de vanliga ögonen blev för snälla). GLOW = vanlig styrka, 1 = gåtblicken.
export const GLOW = 0.72;
export const sit = (t, o = {}) => ({ head: [sin(t * 0.8) * 0.02, 0, 0], glare: GLOW * (0.92 + 0.08 * sin(t * 2.3)), brow: 0.7, lid: (t % 4.3) < 0.13 ? 1 : 0.26, look: [-0.45 + 0.12 * sin(t * 0.7), 0.15], wing: 0.12 + 0.03 * sin(t * 1.2), flap: sin(t * 1.2) * 0.03, ...o });
