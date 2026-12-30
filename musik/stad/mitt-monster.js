// Bossarna mitt i världarna, en per värld: Rulltrappan, Rotorn, Djupdykaren, Viruset och Åskmolnet. Samma format som monster.js
// (står på (0, 0), tittar åt vänster). De är mindre än världens sista boss men större än de vanliga monstren.
import { ramp as R } from '../../pixel.js';
import { C, P, FLAT, bump, strike, blink, hash, glow, halo, teeth, rivets, tube } from './monster.js';

const { sin, cos, PI, max, floor } = Math;
const YEL = R('#f2b632'), CHROME = R('#c9d2dc'), BRASS = R('#c98a34'), RUB = R('#35506a'), CLOUD = R('#5b5f86'), CLOUDD = R('#3c3f62'), BOLT = R('#ffe34d'), MAG = R('#ff3fae'), VIO = R('#5a35c8'), TILE = R('#6d8fa0');

// ---------- Rulltrappan: tunnelbanans nedgång, med rulltrappan som tunga och ledstängerna som armar ----------
function rulltrappa(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), up = max(0, -A), dn = max(0, A), br = sin(t * 1.6), y = br * 1.2 - up * 4, sh = blink(t, 2) || hu > 0.5;
  g.push(hu * 4 - dn * 6, 0, hu * 0.05 - dn * 0.03);
  g.begin(); tube(g, [30, -50 + y], [56, -70 + y - up * 14], [47, -22 + y], 4.4, 4.4, C.tar, 12, 2); g.ell(46, -16 + y, 7, 7, C.tar); g.ell(46, -16 + y, 2.6, 2.6, C.red, false, null, 3); g.end();                                              // bakre ledstången
  g.begin(); for (const x of [-24, 24]) { g.rect(x - 9, -12, 18, 12, C.steelD, 3); g.rect(x - 9, -12, 18, 2, C.steelD, 5); for (let i = 0; i < 3; i++) g.poly([[x - 9 + i * 6, 0], [x - 4 + i * 6, 0], [x - 8 + i * 6, -5]], C.ink, 1); } g.end();
  g.push(0, y, 0);
  g.begin(); g.poly([[-36, -8], [-36, -66], [-28, -84], [-10, -94], [14, -94], [30, -84], [37, -66], [37, -8]], TILE, 3); g.poly([[25, -8], [25, -80], [37, -66], [37, -8]], TILE, 2); g.poly([[-36, -66], [-28, -84], [-10, -94], [14, -94], [14, -90], [-9, -90], [-25, -81], [-32, -64]], TILE, 5); for (let r = 0; r < 7; r++) for (const x of [-35, 29]) g.rect(x + (r % 2), -62 + r * 7.6, 6, 1, TILE, 1); g.poly([[18, -76], [30, -70], [28, -58], [20, -62]], C.rustD, 3); g.end();
  // skylten på taket pekar ner i gapet
  g.begin(); g.rect(-17, -110, 36, 16, C.tar, 3); g.rect(-17, -110, 36, 2, C.tar, 5); g.end(); const on = floor(t * 3) % 2; halo(g, 1, -102, 10, C.amber, on ? 0.9 : 0.4); g.begin(); g.poly([[-7, -106], [9, -106], [1, -97]], C.amber, on ? 5 : 3); g.end(FLAT);
  // gapet, med ett galler av tänder uppe
  const op = bump(a) * 7 + (hu > 0.3 ? 4 : 0); g.begin(); g.poly([[-29, -8], [-29, -46 - op], [-20, -54 - op], [20, -54 - op], [28, -46 - op], [28, -8]], C.ink, 0); g.end();
  g.begin(); for (let i = 0; i < 4; i++) g.ell(0, -30 + i * 4, 20 - i * 4, 14 - i * 3, C.red, false, null, i < 2 ? 1 : 2); g.end(FLAT);
  g.begin(); g.rect(-29, -56 - op, 57, 4, C.steel, 4); teeth(g, -28, -52 - op, 27, -52 - op, 8, 11, CHROME, 5); g.end();
  halo(g, -17, -70, 13, C.amber); halo(g, 12, -70, 13, C.amber); g.begin(); for (const x of [-17, 12]) { glow(g, x, -69, 8, 7, C.amber, sh); if (!sh) g.ell(x - 2.4, -68, 2.2, 4.6, C.ink, false, null, 0); } g.end(FLAT);
  g.begin(); g.poly([[-31, -84 - hu * 4], [-5, -73], [-5, -78], [-28, -89 - hu * 4]], C.steelD, 2); g.poly([[25, -84 - hu * 4], [0, -73], [0, -78], [23, -89 - hu * 4]], C.steelD, 2); g.end();
  g.pop();
  // tungan: trappstegen rullar ut ur gapet, och slår ut vid attacken
  const N = 8, lang = 1 + dn * 0.55 - up * 0.2, sc = (t * 1.6 + a * 3) % 1, pt = (u) => [4 - u * 58 * lang, -26 + y * (1 - u) + 24 * (1 - (1 - u) ** 1.6)];
  for (let i = 0; i < N; i++) { const u = (i + sc) / N, [x, yy] = pt(u), w = 7 + u * 3.6; g.begin(); g.rect(x - w, yy - 3, w * 2, 7 + u * 2, C.steelD, 2); g.rect(x - w, yy - 5, w * 2, 3, C.steel, 4); for (let k = 0; k < 5; k++) g.rect(x - w + 1 + k * w * 0.4, yy - 1.6, 1, 4 + u * 2, C.steelD, 4); g.rect(x - w, yy - 5, 1.8, 3, YEL, 4); g.rect(x + w - 1.8, yy - 5, 1.8, 3, YEL, 4); g.end(); }
  const hx = -52 - dn * 22 + up * 16, hy = -30 - up * 46 + dn * 14 + br * 2; g.begin(); tube(g, [-32, -52 + y], [-58 + up * 10, -74 - up * 16], [hx, hy], 5, 5, C.tar, 13, 3); g.end(); g.begin(); g.ell(hx, hy + 5, 8.6, 8.6, C.tar); g.ell(hx, hy + 5, 5, 5, C.steelD); g.ell(hx, hy + 5, 2.4, 2.4, C.red, false, null, 4); g.end();                 // främre ledstången
  if (a > 0.55 && a < 0.95) { const u = (a - 0.55) / 0.4; g.begin(); for (let i = 0; i < 10; i++) { const v = PI + hash(i, 6) * PI, d = u * (14 + hash(i, 7) * 22); g.ell(-62 + cos(v) * d, -4 + sin(v) * d * 0.7, 2.4 * (1 - u) + 0.5, 2.4 * (1 - u) + 0.5, TILE, false, null, 2 + (i % 3)); } g.end(); }
  g.pop();
}

// ---------- Rotorn: vindkraftverket som slet sig. Navet är ett öga ----------
function rotor(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), up = max(0, -A), dn = max(0, A), br = sin(t * 1.4), sh = blink(t, 3) || hu > 0.5, v = -t * 2.2 - bump(a) * 7, WHT = R('#dcd6c6');
  const nx = -12 - dn * 26 + up * 10, ny = -76 + dn * 16 - up * 4 + br * 1.4;
  g.push(hu * 5, 0, hu * 0.05);
  // tre ben av fackverk
  g.begin(); for (const [x, lv] of [[30, 2], [12, 2], [-20, 4]]) { g.thick(6, -34, x + (x > 0 ? 6 : -6), -16, 4, C.steelD, lv); g.thick(x + (x > 0 ? 6 : -6), -16, x, -2, 3.4, C.steelD, lv); g.rect(x - 7, -4, 14, 4, C.rust, lv); } g.end();
  g.begin(); g.poly([[-8, -28], [18, -28], [13, -42], [-2, -42]], C.rust, 3); g.poly([[-2, -42], [13, -42], [14, -39], [-3, -39]], C.rust, 5); rivets(g, [[-3, -31], [5, -31], [13, -31]], C.rust); g.end();
  // tornet böjer sig framåt i slaget
  g.begin(); tube(g, [6, -40], [12 + up * 4, -62], [nx + 14, ny + 4], 6.4, 4.8, WHT, 14, 3); g.end(); g.begin(); for (let i = 1; i < 4; i++) { const u = i / 4, q = 1 - u; g.ell(q * q * 6 + 2 * u * q * (12 + up * 4) + u * u * (nx + 14), q * q * -40 + 2 * u * q * -62 + u * u * (ny + 4), 6.4, 1.6, C.red, false, null, 3); } g.end(FLAT);
  g.begin(); g.poly([[nx - 2, ny - 9], [nx + 26, ny - 10], [nx + 33, ny - 2], [nx + 28, ny + 8], [nx - 2, ny + 9]], WHT, 3); g.poly([[nx - 2, ny - 9], [nx + 26, ny - 10], [nx + 29, ny - 6], [nx - 2, ny - 5]], WHT, 5); g.poly([[nx + 14, ny + 1], [nx + 27, ny], [nx + 26, ny + 7], [nx + 16, ny + 7]], C.rust, 3); g.rect(nx + 20, ny - 17, 2, 8, C.steelD, 3); g.end(); halo(g, nx + 21, ny - 19, 7, C.red, floor(t * 2) % 2 ? 0.9 : 0.3); g.begin(); g.ell(nx + 21, ny - 19, 2.6, 2.6, C.red, false, null, floor(t * 2) % 2 ? 5 : 3); g.end();
  // tre vingar med sågtänder
  for (let i = 0; i < 3; i++) {
    g.push(nx - 4, ny, v + i * PI * 2 / 3); g.begin(); g.poly([[-4, 2], [-6, -14], [-3, -46], [1, -54], [4, -44], [5, -12], [4, 2]], WHT, 4); g.poly([[1, -54], [4, -44], [5, -12], [4, 2], [1.4, 2], [1.6, -30]], WHT, 2); for (let k = 0; k < 6; k++) g.poly([[4 - (k > 4 ? 0.6 : 0), -14 - k * 6], [9, -17 - k * 6], [4, -20 - k * 6]], C.steel, 5); g.poly([[-4.6, -40], [4, -40], [3.8, -45], [-3.6, -45]], C.red, 3); g.end(); g.pop();
  }
  if (bump(a) > 0.3) { g.begin(); for (let i = 0; i < 9; i++) { const w = v * 1.4 + i * 0.7; g.line(nx - 4 + cos(w) * 46, ny + sin(w) * 46, nx - 4 + cos(w + 0.3) * 48, ny + sin(w + 0.3) * 48, CHROME, 4); } g.end(FLAT); }
  g.begin(); g.ell(nx - 5, ny, 13, 13, C.steelD, true); g.ell(nx - 5, ny, 10.6, 10.6, C.ink, false, null, 0); g.end(); halo(g, nx - 5, ny, 15, C.red, 0.6); g.begin(); glow(g, nx - 6, ny, 8.4, 8, C.red, sh); if (!sh) { g.ell(nx - 8.4, ny + 0.6, 2.4, 5.4, C.ink, false, null, 0); g.ell(nx - 9, ny - 3, 1.2, 1.2, C.white, false, null, 5); } g.poly([[nx - 18, ny - 12 - hu * 3], [nx + 5, ny - 7], [nx + 6, ny - 12], [nx - 14, ny - 16 - hu * 3]], C.steelD, 2); g.end();
  if (a > 0.5 && a < 0.98) { const u = (a - 0.5) / 0.48; g.begin(); for (let i = 0; i < 12; i++) g.ell(-50 - u * (10 + hash(i, 1) * 30), -hash(i, 2) * 30 * u - 2, (2.6 + hash(i, 3) * 2) * (1 - u) + 0.4, (2 + hash(i, 3) * 2) * (1 - u) + 0.4, C.rust, false, null, 3 + (i % 3)); g.end(FLAT); }
  g.pop();
}

// ---------- Djupdykaren: en gammal dykardräkt som går av sig själv ----------
function dykaren(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), up = max(0, -A), dn = max(0, A), br = sin(t * 1.5), sh = blink(t, 4) || hu > 0.5, y = br * 1.4, G = R('#7dff5a'), step = sin(t * 1.5) * 1.4;
  g.push(hu * 4 - dn * 5, 0, hu * 0.05 - dn * 0.05);
  // luftslangen från hjälmen ner på ryggen
  g.begin(); tube(g, [16, -92 + y], [52, -104 + sin(t * 2) * 3], [40, -40 + y], 3.4, 3.4, C.rustD, 14, 3); g.end(); g.begin(); g.rect(24, -62 + y, 16, 34, BRASS, 2); g.rect(24, -62 + y, 16, 3, BRASS, 5); g.rect(29, -68 + y, 6, 6, C.steel, 3); g.rect(27, -56 + y, 2, 24, BRASS, 4); g.end();
  g.begin(); tube(g, [20, -58 + y], [38, -52 + y], [35, -28 + y * 1.4], 8, 7, RUB, 9, 2); g.end(); g.begin(); g.ell(35, -23 + y * 1.4, 8, 7.4, BRASS); g.end();
  // benen med blyskor
  for (const [x, s, lv] of [[15, 1, 2], [-13, -1, 3]]) { const l = max(0, step * s); g.begin(); g.thick(x, -34, x + s, -12 - l, 10, RUB, lv); g.rect(x - 9, -22 - l, 20, 1.6, RUB, 1); g.end(); g.begin(); g.poly([[x - 15, -l], [x - 15, -7 - l], [x - 7, -14 - l], [x + 10, -14 - l], [x + 11, -l]], C.steelD, lv); g.poly([[x - 15, -7 - l], [x - 7, -14 - l], [x + 10, -14 - l], [x + 10, -11.6 - l], [x - 6, -11.6 - l]], C.steelD, 5); g.rect(x - 15, -3 - l, 26, 3, BRASS, 3); g.end(); }
  g.push(0, y, 0);
  g.begin(); g.poly([[-22, -66], [22, -66], [26, -44], [22, -28], [-20, -28], [-25, -44]], RUB, 3); g.poly([[12, -66], [22, -66], [26, -44], [22, -28], [13, -28], [17, -46]], RUB, 2); g.rect(-23, -34, 47, 5, C.rustD, 3); g.rect(-23, -34, 47, 1.4, C.rustD, 5); g.end();
  g.begin(); g.rect(-16, -58, 26, 17, C.steelD, 3); g.rect(-16, -58, 26, 2, C.steelD, 5); rivets(g, [[-13, -44], [7, -44], [-13, -54], [7, -54]], C.steel); g.end(); g.begin(); g.ell(-3, -49, 5.4, 5.4, C.bone, false, null, 4); g.thick(-3, -49, -3 + cos(t * 5) * 1 - 3, -52 + sin(t * 7) * 1.2, 0.9, C.red, 3); g.end();                                       // tryckmätaren på bröstet
  // kragen och hjälmen
  g.begin(); g.ell(0, -67, 25, 7, BRASS); g.end(); g.begin(); for (let i = 0; i < 6; i++) g.ell(-19 + i * 7.6, -65 + (i % 5 ? 1.6 : 0), 1.8, 1.8, CHROME, false, null, 5); g.end(FLAT);
  g.push(-2 - dn * 4, -89, -dn * 0.1 + up * 0.06);
  g.begin(); g.ell(1, 0, 24, 22, BRASS); g.rect(-4, -27, 10, 7, BRASS, 4); g.rect(-6, -29, 14, 3, C.steel, 4); g.end();
  g.begin(); g.ell(17, -1, 6, 8, C.steelD, true); g.ell(17, -1, 3.6, 5.6, C.ink, false, null, 1); g.end();
  g.begin(); g.ell(-8, 1, 16, 15, C.steelD, true); g.ell(-8, 1, 13, 12.4, C.ink, false, null, 0); g.end(); for (let i = 0; i < 8; i++) { const v = i * PI / 4 + 0.4; g.begin(); g.ell(-8 + cos(v) * 14.4, 1 + sin(v) * 13.6, 1.5, 1.5, CHROME, false, null, 5); g.end(FLAT); }
  g.begin(); g.ell(-8, 1, 11.4, 10.8, R('#12402e'), false, null, 2); g.end(FLAT); g.begin(); if (!sh) { g.poly([[-19, -7], [-11, -2.6], [-12, 1.6], [-18, 0]], G, 5); g.poly([[2.6, -7], [-5.4, -2.6], [-4.6, 1.6], [1.6, 0]], G, 5); } else { g.rect(-18, -2, 6, 1.2, G, 4); g.rect(-5, -2, 6, 1.2, G, 4); } const m = 1.6 + bump(a) * 4 + hu * 3; teeth(g, -17, 5, 1, 5, 6, m + 1.4, G, 4); g.end(FLAT);
  g.begin(); g.thick(-8, -11, -8, -3, 0.7, C.steel, 3); g.poly([[-18, -6], [-15, -10], [-12, -10], [-16, -4]], C.white, 3); g.end(FLAT); g.pop();
  g.pop();
  // bubblor ur ventilen
  g.begin(); for (let i = 0; i < 6; i++) { const u = (t * 0.45 + i / 6) % 1; g.ell(18 + sin(u * 9 + i) * 4, -112 - u * 22, 1.2 + u * 2.6, 1.2 + u * 2.6, G, false, null, u > 0.8 ? 2 : 4); } g.end(FLAT);
  // främre armen slutar i en gripklo
  const hx = -42 - dn * 24 + up * 14, hy = -36 - up * 44 + dn * 12 + br * 2, o = 0.28 + up * 0.5 - dn * 0.12 + br * 0.04; g.begin(); tube(g, [-19, -60 + y], [-40 + up * 6, -62 - up * 18], [hx, hy], 8.6, 7, RUB, 12, 3); g.end(); g.begin(); g.ell(hx, hy, 8.6, 8.2, BRASS); g.end();
  for (const q of [-1, 1]) { g.push(hx - 5, hy, q * o - 0.25); g.begin(); g.poly([[4, q * 2], [-2, q * 9], [-15, q * 9.6], [-25, q * 2.4], [-15, q * 4], [-4, q * 1]], C.steel, q < 0 ? 4 : 2); g.poly([[-2, q * 9], [-15, q * 9.6], [-25, q * 2.4], [-15, q * 7.4], [-3, q * 7]], C.steel, 5); teeth(g, -6, q * 2, -18, q * 4, 3, -q * 3, CHROME, 5); g.end(); g.pop(); }
  g.pop();
}

// ---------- Viruset: ett kantigt huvud av ljus på en stjälk, med sex ben som en spindel ----------
function virus(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), up = max(0, -A), dn = max(0, A), br = sin(t * 2.1), sh = blink(t, 5) || hu > 0.5, y = br * 2 - up * 8 + dn * 10, CY = C.cyan;
  const glitch = hu > 0.2 || (t % 2.6) < 0.09 ? 3 : 0;
  g.push(hu * 5 - dn * 14 + glitch, 0, hu * 0.06 - dn * 0.12);
  const leg = (s, i, lv) => { const kx = s * (22 + i * 10), ky = -50 + i * 5 + y * 0.6 + sin(t * 3 + i * 2 + s) * 1.6, fx = s * (18 + i * 15) - (s < 0 ? dn * 14 : 0); g.begin(); g.thick(s * 4, -26 + y * 0.8, kx, ky, 2.6, VIO, lv); g.thick(kx, ky, fx, -1, 2, VIO, lv); g.end(); halo(g, kx, ky, 5, CY, 0.5); g.begin(); g.ell(kx, ky, 2.6, 2.6, CY, false, null, 5); g.poly([[fx - 3, 0], [fx + 3, 0], [fx, -6]], CY, 4); g.end(); };
  for (let i = 0; i < 3; i++) leg(1, i, 2);
  // stjälken: ringar som pumpar
  g.begin(); for (let i = 0; i < 7; i++) { const w = 6 + (floor(t * 8 + i) % 7 === 0 ? 2.4 : 0) + (i % 2) * 1.2; g.rect(-w, -56 + i * 5 + y, w * 2, 4.4, i % 2 ? MAG : VIO, i % 2 ? 4 : 3); } g.end(); g.begin(); g.poly([[-13, -24 + y * 0.8], [13, -24 + y * 0.8], [9, -18 + y * 0.8], [0, -8 + y * 0.6], [-9, -18 + y * 0.8]], VIO, 4); g.end();
  for (let i = 0; i < 3; i++) leg(-1, i, 4);
  // huvudet: sexkant med fasetter
  const hy = -84 + y; halo(g, -1, hy, 40, MAG, 0.7); g.push(0, hy, sin(t * 1.1) * 0.05);
  g.begin(); g.poly([[0, -32], [27, -17], [27, 14], [0, 29], [-27, 14], [-27, -17]], VIO, 3); g.poly([[0, -32], [27, -17], [0, -9], [-27, -17]], VIO, 5); g.poly([[27, -17], [27, 14], [12, 8], [0, -9]], VIO, 2); g.poly([[27, 14], [0, 29], [12, 8]], VIO, 1); g.end();
  g.begin(); for (const [p, q] of [[[0, -32], [27, -17]], [[27, -17], [27, 14]], [[27, 14], [0, 29]], [[0, 29], [-27, 14]], [[-27, 14], [-27, -17]], [[-27, -17], [0, -32]]]) g.thick(p[0], p[1], q[0], q[1], 1.1, MAG, 5); g.end(FLAT);
  for (let i = 0; i < 6; i++) { const v = i * PI / 3 - PI / 2, k = 1 + 0.08 * sin(t * 4 + i), x = cos(v) * 28 * k, yy = sin(v) * 31 * k; g.begin(); g.thick(x, yy, x + cos(v) * 9, yy + sin(v) * 9, 1.6, MAG, 4); g.ell(x + cos(v) * 11, yy + sin(v) * 11, 3.6, 3.6, i % 2 ? CY : MAG); g.end(); }
  // ansiktet
  g.begin(); g.poly([[-23, -12], [12, -12], [15, 6], [8, 14], [-18, 14], [-24, 4]], C.ink, 0); g.end(FLAT); g.begin(); for (const [x, s] of [[-14, 1], [4, -1]]) { if (sh) g.rect(x - 5, -4, 10, 1.4, CY, 4); else { g.poly([[x - 6.4 * s, -9.4], [x + 6 * s, -4.6], [x + 5 * s, 1], [x - 5.6 * s, 0.4]], CY, 4); g.rect(x - 2.4, -4, 2.6, 4, C.white, 5); } }
  const op = 2 + bump(a) * 5 + hu * 3; for (let i = 0; i < 7; i++) g.rect(-19 + i * 4, 5 - (i % 2) * 2, 4, op + (i % 2) * 2, MAG, i % 2 ? 5 : 3); g.end(FLAT); g.pop();
  // lösa bildrutor runt kroppen
  g.begin(); for (let i = 0; i < 9; i++) { const v = t * 0.9 + i * 0.7, d = 42 + sin(t * 1.7 + i * 2) * 5 + bump(a) * 10; g.rect(cos(v) * d - 1.5, hy + 6 + sin(v) * d * 0.7, 3 + (i % 2), 3 + (i % 2), i % 3 ? CY : MAG, 4); } g.end(FLAT);
  if (a > 0.5 && a < 0.95) { const u = (a - 0.5) / 0.45; g.begin(); for (let i = 0; i < 6; i++) g.rect(-34 - u * 46 - i * 5, hy + 12 + u * 40 + sin(i * 2.2 + t * 30) * 6, 6 - u * 3, 4, i % 2 ? MAG : CY, 5); g.end(FLAT); }
  g.pop();
}

// ---------- Åskmolnet: ett ilsket moln som står på blixtar ----------
const zig = (g, x0, y0, x1, y1, n, w, s, rp, lv) => { let px = x0, py = y0; for (let i = 1; i <= n; i++) { const u = i / n, k = i < n ? (i % 2 ? 1 : -1) * s : 0, x = x0 + (x1 - x0) * u + k, y = y0 + (y1 - y0) * u; g.thick(px, py, x, y, w * (1 - u * 0.5), rp, lv); px = x; py = y; } };
function askmoln(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), up = max(0, -A), dn = max(0, A), br = sin(t * 1.5), sh = blink(t, 6) || hu > 0.5, y = br * 2.4 - up * 7 + dn * 6, fl = floor(t * 9), storm = bump(a) > 0.4 || fl % 23 === 0;
  g.push(hu * 5 - dn * 12, 0, hu * 0.05 - dn * 0.05);
  // regnet
  g.begin(); for (let i = 0; i < 14; i++) { const u = (t * 1.5 + hash(i, 2)) % 1, x = -40 + i * 6.2; g.line(x - u * 5, -40 + u * 38, x - u * 5 - 1.4, -34 + u * 38, CHROME, 3); } g.end(FLAT);
  // benen är blixtar som byter form
  for (const [x, fx, i] of [[20, 27, 0], [-14, -19, 1]]) { const s = 4 + hash(fl + i, 3) * 2.4; halo(g, fx, -4, 9, BOLT, 0.7); g.begin(); zig(g, x, -40 + y, fx, -1, 4, 5, hash(fl, i) > 0.5 ? s : -s, BOLT, 4); g.end(); g.begin(); zig(g, x, -40 + y, fx, -2, 4, 2, hash(fl, i) > 0.5 ? s : -s, C.white, 5); g.end(FLAT); }
  g.push(0, y, 0);
  g.begin(); for (const [x, yy, r] of [[38, -58, 13], [27, -76, 15], [8, -86, 18], [-14, -80, 16], [30, -48, 12]]) g.ell(x, yy, r, r * 0.9, CLOUDD); g.end();
  g.begin(); for (const [x, yy, rx, ry] of [[-34, -56, 16, 14], [-18, -70, 19, 16], [6, -74, 20, 17], [24, -62, 17, 15], [-22, -46, 18, 12], [2, -46, 22, 13], [24, -47, 15, 11], [0, -58, 26, 18]]) g.ell(x, yy, rx, ry, CLOUD); g.end();
  if (storm) { g.begin(); for (const [x, yy, r] of [[-16, -76, 10], [10, -82, 11], [28, -66, 8]]) g.ell(x, yy, r, r * 0.6, R('#b9b4f2'), false, null, 4); g.end(FLAT); }
  // två små antenner som horn
  g.begin(); for (const [x, s] of [[-20, -1], [14, 1]]) { g.thick(x, -84, x + s * 7, -100 - up * 4, 1.8, C.steelD, 3); g.thick(x + s * 2, -94, x + s * 11, -92, 1.2, C.steelD, 4); g.ell(x + s * 7, -102 - up * 4, 3, 3, C.red, false, null, floor(t * 2 + s) % 2 ? 5 : 3); } g.end();
  halo(g, -25, -62, 13, BOLT, 0.8); halo(g, -1, -62, 13, BOLT, 0.8); g.begin(); for (const [x, s] of [[-25, 1], [-1, -1]]) { g.poly([[x - 10 * s, -71], [x + 9 * s, -64], [x + 8 * s, -55], [x - 9 * s, -56]], C.ink, 0); if (!sh) { g.poly([[x - 8 * s, -68], [x + 7.4 * s, -62.6], [x + 6 * s, -57], [x - 7.4 * s, -57.6]], BOLT, 4); g.ell(x - 1.4, -60.6, 1.8, 3, C.ink, false, null, 0); g.rect(x - 4.4, -64, 1.8, 1.8, C.white, 5); } } g.end(FLAT);
  g.begin(); g.poly([[-39, -75 - hu * 4], [-14, -65], [-15, -70], [-36, -80 - hu * 4]], CLOUDD, 1); g.poly([[13, -75 - hu * 4], [-12, -65], [-11, -70], [10, -80 - hu * 4]], CLOUDD, 1); g.end();
  const op = 7 + bump(a) * 9 + (hu > 0.3 ? 5 : 0) + br; g.begin(); g.poly([[-35, -50], [-20, -47], [-6, -47], [9, -50], [5, -45 + op], [-12, -42 + op], [-30, -45 + op]], C.ink, 0); g.ell(-13, -44 + op, 12, 3, C.red, false, null, 3); teeth(g, -33, -50, 7, -50, 6, 6, BOLT, 5); teeth(g, -29, -45 + op, 4, -45 + op, 5, -4.6, BOLT, 4); g.end(FLAT);
  g.pop();
  // armarna: en molntuss på en blixt, den främre slår ner
  const hx = -56 - dn * 14 + up * 18, hy = -44 - up * 50 + dn * 30 + br * 2; g.begin(); zig(g, 36, -56 + y, 56, -34 + y - up * 8, 3, 4, 4, BOLT, 4); g.end(); g.begin(); g.ell(57, -30 + y - up * 8, 8, 7, CLOUD); g.end(); g.begin(); zig(g, -40, -58 + y, hx, hy, 3, 4.4, 4, BOLT, 4); g.end(); g.begin(); g.ell(hx + 3, hy - 3, 8, 7, CLOUD); g.ell(hx - 4, hy + 2, 8.4, 7.4, CLOUD); g.end();
  if (a > 0.5 && a < 0.92) { const u = (a - 0.5) / 0.42; halo(g, hx - 6, -3, 16, BOLT, 1 - u); g.begin(); zig(g, hx - 4, hy + 6, hx - 8, 0, 3, 5 * (1 - u) + 1, 6, BOLT, 5); for (let i = 0; i < 8; i++) { const v = PI + hash(i, 8) * PI, d = u * (12 + hash(i, 9) * 20); g.rect(hx - 6 + cos(v) * d, -2 + sin(v) * d * 0.7, 2.4, 2.4, BOLT, 5); } g.end(FLAT); }
  g.pop();
}

export const MITTFOES = {
  rulltrappa: { id: 'mitt-rulltrappa', name: 'f_rulltrappa', world: 50, tier: 'boss', h: 112, w: 104, count: 1, fly: false, draw: rulltrappa },
  rotor: { id: 'mitt-rotor', name: 'f_rotor', world: 50, tier: 'boss', h: 120, w: 112, count: 1, fly: false, draw: rotor },
  dykaren: { id: 'mitt-dykaren', name: 'f_dykaren', world: 50, tier: 'boss', h: 116, w: 100, count: 1, fly: false, draw: dykaren },
  virus: { id: 'mitt-virus', name: 'f_virus', world: 50, tier: 'boss', h: 122, w: 104, count: 1, fly: false, draw: virus },
  askmoln: { id: 'mitt-askmoln', name: 'f_askmoln', world: 50, tier: 'boss', h: 106, w: 118, count: 1, fly: false, draw: askmoln },
};
