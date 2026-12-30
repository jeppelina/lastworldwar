// Motoröknens monster: åtta vanliga och bossen Dunderbussen. Ritade på samma sätt som stadens (monster.js): draw(g, t, pose)
// med (0, 0) på marken mitt under, tittar åt VÄNSTER. Allt är hopskruvat av bildelar och påhittat för det här spelet.
// pose.puls = { p, n } under en taktuppgift: p = slagets styrka (1 på slaget, sjunker), n = hur många slag som har gått.
// Då pumpar kolvarna och bossens avgasrör i uppgiftens takt. Annars går de i sin egen lugna takt.
import { ramp as R } from '../../pixel.js';
import { C, P, clamp, bump, strike, blink, hash, glow, halo, teeth, rivets, tube, FLAT } from './monster.js';

const { sin, cos, PI, max, min, floor, abs, round } = Math;
const TYRE = R('#3a3648'), SAND = R('#e0a868'), OIL = R('#241f36'), RED = R('#c0452e'), REDD = R('#7c2c26'), YEL = R('#e8b02a'), TEAL = R('#3f8a92'), OLIVE = R('#7a7a3e'), CREAM = R('#e8d8b0'), SKIN = R('#e8a08a'), CHROME = R('#b8c4d4');
const slag = (t, bpm = 84) => { const u = (t * bpm / 60) % 1; return max(0, 1 - u * 2.6); };
const takt = (pose, t, bpm) => { const q = pose && pose.puls; return q ? { p: q.p, n: q.n } : { p: slag(t, bpm), n: floor(t * bpm / 60) }; };

function tyre(g, x, y, r, a = 0) {
  g.begin(); for (let i = 0; i < 12; i++) { const v = a + i * PI / 6; g.ell(x + cos(v) * r, y + sin(v) * r, r * 0.17, r * 0.17, TYRE, false, null, 2); }
  g.ell(x, y, r, r, TYRE, true); g.ell(x, y, r * 0.58, r * 0.58, C.steelD, true); for (let i = 0; i < 5; i++) { const v = a + i * PI * 0.4; g.ell(x + cos(v) * r * 0.33, y + sin(v) * r * 0.33, r * 0.1, r * 0.1, C.ink, false, null, 1); } g.ell(x, y, r * 0.16, r * 0.16, C.rust, false, null, 4); g.end();
}
function flame(g, x, y, h, t, s = 0) { if (h < 1) return; g.begin(); for (let i = 0; i < 3; i++) { const q = h * (1 - i * 0.28) * (0.85 + 0.2 * sin(t * 17 + s + i)), w = h * (0.3 - i * 0.08); g.poly([[x - w, y], [x - w * 0.8, y - q * 0.45], [x + sin(t * 9 + s) * 2, y - q], [x + w * 0.9, y - q * 0.4], [x + w, y]], [C.red, C.amber, C.white][i], 3 + i); } g.end(FLAT); }
function dust(g, x, y, u, n = 7, w = 16) { if (u <= 0 || u >= 1) return; g.begin(); for (let i = 0; i < n; i++) { const d = (hash(i, 5) - 0.5) * 2 * w * (0.4 + u), r = (1.6 + hash(i, 6) * 2.4) * (1 - u) + 0.4; g.ell(x + d, y - u * (4 + hash(i, 7) * 9), r, r * 0.8, SAND, false, null, 3 + (i % 3)); } g.end(FLAT); }

// ---------- Konvojen: tre taggiga småbilar som kör i rad ----------
function konvoj(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), b = abs(sin(t * 8)) * 0.9, op = 1.4 + bump(a) * 3.4 + (hu > 0.3 ? 2 : 0);
  g.push(-A * 7 + hu * 3, -b * 0.6, hu * 0.16 - max(0, A) * 0.1);
  g.begin(); g.thick(9, -9, 14, -13, 2.4, C.steel, 3); g.end(); g.begin(); for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; g.ell(15 + u * 7, -14 - u * 6, 1 + u * 1.8, 1 + u * 1.8, C.steelD, false, null, 3 + (i % 2)); } g.end(FLAT);            // avgasröret pyr
  g.begin(); g.poly([[-13, -4], [-13, -9], [-6, -11], [-3, -17], [6, -17], [9, -11], [12, -10], [12, -3], [-12, -3]], RED, 3); g.poly([[-6, -11], [-3, -17], [6, -17], [6.6, -15.4], [-2, -15.4], [-5, -10]], RED, 5); g.poly([[4, -9], [11, -9], [11, -5], [5, -5]], C.rust, 2); g.end();
  g.begin(); g.poly([[-4.6, -11], [-2, -15], [1, -15], [1, -11]], C.ink, 1); g.poly([[2.4, -11], [2.4, -15], [5, -15], [7, -11]], C.ink, 1); g.end(FLAT);
  g.begin(); for (let i = 0; i < 3; i++) g.poly([[-2 + i * 3.2, -17], [0 + i * 3.2, -21.5 + (i % 2)], [1.4 + i * 3.2, -17]], CHROME, 4); g.end();
  g.begin(); g.poly([[-15, -7.6], [-7, -7], [-7, -6 + op], [-14, -5.6 + op]], C.ink, 0); teeth(g, -15, -7.6, -7, -7, 4, 2.8); teeth(g, -14, -5.4 + op, -7, -5.8 + op, 3, -2.4); g.end();                                 // kylaren är ett gap
  g.begin(); glow(g, -9.4, -10.4, 1.9, 1.7, C.amber, blink(t, 2) || hu > 0.4); g.end(FLAT); g.pop();
  tyre(g, -7 - A * 7 + hu * 3, -3.4, 3.6, -t * 7); tyre(g, 7 - A * 7 + hu * 3, -3.4, 3.6, -t * 7);
}

// ---------- Stånkan: ett oljefat med en kolv som pumpar på huvudet ----------
function stankan(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), q = takt(pose, t, 76), kol = q.p * 5, wob = sin(t * 2.4) * 0.03, op = 2 + bump(a) * 6 + (hu > 0.3 ? 3 : 0);
  g.push(-max(0, A) * 8 + hu * 2, 0, wob + hu * 0.14 - A * 0.14);
  g.begin(); for (const x of [-6, 5]) { g.rect(x - 2, -6, 4, 5, C.tar, 2); g.ell(x - 1.4, -1.6, 4, 2, C.tar, false, null, 3); } g.end();
  g.begin(); g.rect(-3, -46 + kol, 6, 12 - kol, CHROME, 3); g.rect(-3, -46 + kol, 2, 12 - kol, CHROME, 5); g.end(); g.begin(); g.rect(-7, -50 + kol, 14, 5, C.steelD, 3); g.rect(-7, -50 + kol, 14, 1.4, C.steelD, 5); g.end();                      // kolven
  if (q.p > 0.25) { g.begin(); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.ell(s * (10 + (1 - q.p) * 7 + i * 3), -35 - (1 - q.p) * 5 - i * 2, 2.2 * q.p, 1.8 * q.p, C.white, false, null, 4 + i % 2); g.end(FLAT); }                       // ånga ur sidorna
  g.begin(); g.poly([[-11, -34], [11, -34], [12, -20], [11, -5], [-11, -5], [-12, -20]], C.rust, 3); g.poly([[-11, -34], [-7, -34], [-7.6, -5], [-11, -5], [-12, -20]], C.rust, 5); g.poly([[7, -34], [11, -34], [12, -20], [11, -5], [7, -5]], C.rust, 2); for (const y of [-34, -25, -8]) { g.rect(-12.4, y, 25, 2, C.rustD, 3); } g.poly([[3, -17], [10, -19], [9, -10], [4, -9]], OIL, 2); g.end();
  g.begin(); g.poly([[-9, -18], [3, -18], [2, -17 + op], [-8, -17 + op]], C.ink, 0); teeth(g, -9, -18.4, 3, -18.4, 4, 3); if (a > 0.3 && a < 0.9) g.ell(-3, -15 + op * 0.7, 3, 1.4, R('#d8425e'), false, null, 3); g.end(FLAT);
  const sh = blink(t, 1) || hu > 0.4; g.begin(); glow(g, -6.4, -22.4, 2.6, 2.3, C.amber, sh); glow(g, 1.6, -22.4, 2.2, 2, C.amber, sh); g.poly([[-10, -26.6], [-3, -24], [-3, -25.6], [-9, -28]], C.rustD, 2); g.poly([[5, -26.6], [-1, -24], [-1, -25.6], [4.6, -28]], C.rustD, 2); g.end(FLAT);
  for (const s of [-1, 1]) { const hx = s * 16 - (s < 0 ? max(0, A) * 9 : 0), hy = -14 - (s < 0 ? bump(a) * 9 : 0) + sin(t * 2.4 + s) * 1.4; g.begin(); g.thick(s * 11, -22, s * 16, -20, 3, C.steelD, 3); g.thick(s * 16, -20, hx, hy, 3, C.steel, 3); g.end(); g.begin(); g.ell(hx, hy, 3.6, 3.4, C.steelD); g.ell(hx, hy, 1.4, 1.4, C.ink, false, null, 0); g.end(); }                       // armar med muttrar till händer
  g.pop();
}

// ---------- Pumpen: en bensinpump som sprutar olja ----------
function pumpen(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), lean = sin(t * 1.7) * 0.04, arg = bump(a);
  g.push(-max(0, A) * 6 + hu * 2, 0, lean + hu * 0.16 - A * 0.12);
  g.begin(); g.ell(0, -2, 13, 3, C.steelD, false, null, 2); g.rect(-11, -5, 22, 4, C.steelD, 3); g.end();
  tubeHose(g, [9, -34], [20 + sin(t * 2) * 1.5, -22], [13, -9]);
  g.begin(); g.poly([[-10, -42], [10, -42], [11, -5], [-11, -5]], TEAL, 3); g.poly([[-10, -42], [-7, -42], [-7.6, -5], [-11, -5]], TEAL, 5); g.poly([[7, -42], [10, -42], [11, -5], [8, -5]], TEAL, 2); g.poly([[-11, -42], [-7, -48], [7, -48], [11, -42]], CREAM, 3); g.poly([[-9, -45], [-7, -48], [7, -48], [9, -45]], CREAM, 5); g.poly([[1, -16], [9, -18], [9, -8], [3, -7]], C.rust, 3); g.end();
  halo(g, 0, -53, 7, C.amber, 0.8); g.begin(); g.ell(0, -52.6, 5, 5, CREAM, false, null, 4); g.ell(0, -52.6, 3.2, 3.2, RED, false, null, 3); g.rect(-0.8, -55.6, 1.6, 6, CREAM, 5); g.end();                                                     // lampan på toppen
  g.begin(); g.rect(-8, -39, 15, 11, C.ink, 0); g.end(FLAT); const sh = blink(t, 4) || hu > 0.4;
  g.begin(); for (const x of [-7, 0.4]) { if (sh) g.rect(x, -34, 6, 1.4, C.lime, 3); else { g.poly(x < -1 ? [[x, -37.6], [x + 6, -35.6], [x + 6, -30], [x, -30]] : [[x, -35.6], [x + 6, -37.6], [x + 6, -30], [x, -30]], C.lime, 4); g.rect(x + 1 , -34.4, 2, 3, C.ink, 0); } } g.end(FLAT);                                                 // siffrorna i rutan är ögon
  const op = 3 + arg * 5 + (hu > 0.3 ? 2 : 0); g.begin(); g.rect(-8, -24, 14, op, C.ink, 0); teeth(g, -8, -24.4, 6, -24.4, 5, 2.6); teeth(g, -7, -23.6 + op, 5, -23.6 + op, 4, -2.2); g.end(FLAT);
  const hx = -15 - max(0, A) * 6, hy = -24 - arg * 10 + sin(t * 2.2) * 1.4; tubeHose(g, [-9, -30], [-20, -14], [hx + 3, hy]);
  g.begin(); g.poly([[hx + 5, hy - 3], [hx + 5, hy + 4], [hx - 3, hy + 3], [hx - 4, hy - 2]], RED, 3); g.thick(hx - 3, hy, hx - 9, hy + 2, 2.2, CHROME, 4); g.thick(hx + 3, hy + 4, hx - 1, hy + 7, 1.6, RED, 2); g.end();                      // munstycket
  if (a > 0.4 && a < 0.95) { const u = (a - 0.4) / 0.55; g.begin(); for (let i = 0; i < 9; i++) { const v = clamp(u * 1.7 - i * 0.07); if (v > 0 && v < 1) g.ell(hx - 9 - v * 34, hy + 2 - sin(v * PI) * 9 + v * 10, 2.6 - i * 0.14, 2.2 - i * 0.12, OIL, false, null, 3 + (i % 3)); } g.end(); }
  g.pop();
}
function tubeHose(g, p0, p1, p2) { g.begin(); tube(g, p0, p1, p2, 1.7, 1.7, C.tar, 12); g.end(); }

// ---------- Plåtgamen: en fågel av motorhuvar ----------
function platgam(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), fl = sin(t * 5), y0 = -24 + sin(t * 2.4) * 3 + max(0, A) * 9, wing = (s, col, lv) => { const up = fl * 11 * (1 - bump(a) * 0.5) + 4; g.begin(); g.poly([[s * 5 + 3, y0 - 5], [s * 16 + 4, y0 - 12 - up * 0.6], [s * 30 + 5, y0 - 13 - up], [s * 33 + 5, y0 - 6 - up * 0.9], [s * 20 + 4, y0 + 1 - up * 0.3], [s * 6 + 3, y0 + 4]], col, lv); g.poly([[s * 5 + 3, y0 - 5], [s * 16 + 4, y0 - 12 - up * 0.6], [s * 30 + 5, y0 - 13 - up], [s * 30 + 5, y0 - 11 - up], [s * 16 + 4, y0 - 9.6 - up * 0.6]], col, 5); for (let i = 0; i < 4; i++) g.poly([[s * (15 + i * 5) + 4, y0 - 1 - up * (0.3 + i * 0.17)], [s * (20 + i * 4.6) + 4, y0 - 3 - up * (0.36 + i * 0.17)], [s * (19 + i * 5) + 5, y0 + 6 - up * (0.3 + i * 0.17)]], C.steel, 3 + (i % 2)); g.end(); };
  g.push(-max(0, A) * 16 + hu * 3, 0, hu * 0.18 - A * 0.14);
  wing(1, REDD, 3);
  g.begin(); for (let i = 0; i < 3; i++) g.poly([[14, y0 - 1 + i], [27 + i, y0 - 3 + i * 4], [26, y0 + 1 + i * 4], [13, y0 + 4]], C.steelD, 2 + i); g.end();                                                       // stjärten
  g.begin(); for (const x of [1, 7]) { g.thick(x, y0 + 6, x - 1, y0 + 13 - max(0, A) * 2, 1.8, C.steelD, 3); for (const k of [-3, 0, 3]) g.thick(x - 1, y0 + 13 - max(0, A) * 2, x - 1 + k, y0 + 17 - max(0, A) * 2, 1.2, CHROME, 3); } g.end();
  g.begin(); g.poly([[-9, y0 - 4], [-2, y0 - 9], [10, y0 - 7], [17, y0], [9, y0 + 7], [-4, y0 + 6]], RED, 3); g.poly([[-9, y0 - 4], [-2, y0 - 9], [10, y0 - 7], [13, y0 - 4], [-2, y0 - 5]], RED, 5); g.poly([[2, y0], [10, y0 - 1], [9, y0 + 4], [3, y0 + 5]], C.rust, 2); rivets(g, [[-4, y0 - 2], [4, y0 - 4], [12, y0 - 1]], CHROME); g.end();
  const hx = -18 - max(0, A) * 4, hy = y0 - 13 + max(0, A) * 7 + sin(t * 2.4 + 1); g.begin(); for (let i = 0; i < 6; i++) { const u = i / 5; g.ell(-6 + (hx + 7) * u, y0 - 3 + (hy - y0 + 3) * u - sin(u * PI) * 4, 3 - u * 0.5, 3 - u * 0.5, C.steelD, false, null, i % 2 ? 4 : 2); } g.end();                        // halsen är en fjäder
  g.begin(); for (let i = 0; i < 5; i++) g.ell(-7 + i * 1.8, y0 - 8 + abs(i - 2) * 1.2, 2.3, 2.1, CREAM, false, null, 3 + (i % 2)); g.end();
  const op = bump(a) * 5 + (hu > 0.3 ? 3 : 0) + 0.6; g.begin(); g.ell(hx, hy, 5.4, 4.8, SKIN); g.poly([[hx - 3, hy - 2], [hx - 10, hy - 1], [hx - 16, hy + 5], [hx - 9, hy + 2.4], [hx - 3, hy + 2]], CHROME, 4); g.poly([[hx - 3, hy + 2], [hx - 9, hy + 2.6 + op * 0.5], [hx - 12, hy + 4 + op], [hx - 3, hy + 4.4]], CHROME, 2); g.end();
  g.begin(); for (let i = 0; i < 3; i++) g.poly([[hx + 1 + i * 2, hy - 4], [hx + 4 + i * 2, hy - 9 + i], [hx + 3 + i * 2, hy - 3]], RED, 4); g.end(); g.begin(); glow(g, hx - 1.6, hy - 1, 1.9, 1.8, C.red, blink(t, 6) || hu > 0.4); g.end(FLAT);
  wing(-1, RED, 3); g.pop();
}

// ---------- Krockdockan: en provdocka som har tröttnat på att krocka ----------
function krockdocka(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), sw = sin(t * 2) * 0.05, up = max(0, -A), dn = max(0, A), mark = (x, y, r) => { g.begin(); g.ell(x, y, r, r, C.white, false, null, 4); g.end(); g.begin(); g.poly([[x, y], [x, y - r], [x + r * 0.8, y - r * 0.6], [x + r, y]], C.ink, 1); g.poly([[x, y], [x, y + r], [x - r * 0.8, y + r * 0.6], [x - r, y]], C.ink, 1); g.end(FLAT); };
  g.push(-dn * 9 + hu * 3, 0, sw + hu * 0.2 - A * 0.1);
  g.begin(); g.thick(5, -22, 8, -12, 5, YEL, 2); g.thick(8, -12, 6, -3, 4.4, YEL, 2); g.ell(4, -2, 5, 2.2, C.tar, false, null, 3); g.end(); g.begin(); g.thick(-4, -22, -8, -12, 5.4, YEL, 3); g.thick(-8, -12, -6, -3, 4.8, YEL, 3); g.ell(-8, -2, 5.4, 2.4, C.tar, false, null, 3); g.ell(-8, -12, 3, 3, C.steelD, false, null, 3); g.end();
  g.begin(); g.thick(8, -38, 15, -31 + sin(t * 2) * 2, 4, YEL, 2); g.thick(15, -31 + sin(t * 2) * 2, 13, -22 + sin(t * 2) * 3, 3.6, YEL, 2); g.end();
  g.begin(); g.poly([[-9, -42], [8, -42], [10, -34], [7, -20], [-7, -20], [-10, -34]], YEL, 3); g.poly([[-9, -42], [-5, -42], [-6, -20], [-7, -20], [-10, -34]], YEL, 5); g.rect(-9, -27, 17, 1.4, YEL, 1); g.poly([[-7, -42], [-3, -42], [8, -24], [7, -21]], C.tar, 3); g.end(); mark(-3, -33, 4);                                               // bröstet med bälte och krockmärke
  g.push(-1, -43, -sw * 2 + hu * 0.4 + sin(t * 3.2) * 0.05); g.begin(); g.rect(-2.4, -4, 5, 5, C.steelD, 3); g.end(); g.begin(); g.ell(-1, -11.6, 9, 9, YEL); g.poly([[-9, -9], [-6, -3], [2, -2.6], [6, -6]], YEL, 2); g.end(); mark(5.4, -12.6, 3);
  g.begin(); g.rect(-9.6, -15.4, 9, 6, C.ink, 0); g.end(FLAT); const sh = blink(t, 7) || hu > 0.4; g.begin(); if (hu > 0.4) { for (const x of [-7.6, -3.4]) { g.line(x - 1.4, -14, x + 1.4, -11, C.red, 4); g.line(x + 1.4, -14, x - 1.4, -11, C.red, 4); } } else { glow(g, -7.6, -12.4, 1.5, 1.7, C.red, sh); glow(g, -3.2, -12.4, 1.5, 1.7, C.red, sh); } g.end(FLAT);
  g.begin(); g.line(-9, -6.4, -1, -5.8, C.ink, 0); for (let i = 0; i < 4; i++) g.line(-8.4 + i * 2.3, -7.6, -8.4 + i * 2.3, -4.8, C.ink, 0); g.line(3, -20, 0, -15.6, C.ink, 0); g.end(FLAT); g.pop();                                          // hopsydd mun och en spricka
  const ex = -14 + up * 4 - dn * 3, ey = -36 - up * 10, hx = -19 + up * 9 - dn * 9, hy = -27 - up * 26 + dn * 3; g.begin(); g.thick(-8, -39, ex, ey, 4.6, YEL, 3); g.thick(ex, ey, hx, hy, 4.2, YEL, 3); g.ell(ex, ey, 2.6, 2.6, C.steelD, false, null, 3); g.end();
  g.push(hx, hy, A * 0.9 + t * 0.6); g.begin(); for (let i = 0; i < 20; i++) { const v = i * PI / 10; g.ell(cos(v) * 9, sin(v) * 9, 1.9, 1.9, C.tar, false, null, 3 + (i % 5 === 0)); } for (let i = 0; i < 3; i++) g.thick(0, 0, cos(i * 2.094) * 8, sin(i * 2.094) * 8, 1.8, CHROME, 3); g.ell(0, 0, 3, 3, RED, false, null, 4); g.end(); g.pop();                                  // ratten är vapnet
  g.pop();
}

// ---------- Däckormen: bildäck som kommer upp ur sanden ----------
function dackorm(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), hx = -17 - max(0, A) * 16 + max(0, -A) * 7 + hu * 4, hy = -37 + sin(t * 2.4) * 2 + max(0, A) * 13 - max(0, -A) * 7, op = 2 + bump(a) * 7 + (hu > 0.3 ? 4 : 0);
  [[34, -5], [26, -15], [15, -20], [4, -14], [-3, -5]].forEach(([x, y], i) => tyre(g, x, y + sin(t * 3 + i) * 1.3, 8.4 - i * 0.2, t + i));
  for (let i = 0; i < 3; i++) { const u = (i + 0.6) / 3.4; tyre(g, -5 + (hx + 7) * u, -7 + (hy + 14) * u + sin(t * 3 + 5 + i), 8.8, t + i); }
  g.push(hx, hy, -A * 0.16); g.begin(); g.poly([[-19, -1], [-8, -12], [9, -11], [13, 2], [6, 9], [-16, 5]], C.rust, 3); g.poly([[-8, -12], [9, -11], [11, -6], [-13, -7]], C.rust, 5); g.poly([[2, -4], [10, -5], [10, 2], [4, 3]], C.rustD, 3); g.end();
  g.begin(); g.poly([[-19, 2], [4, 4], [3, 9 + op], [-13, 7 + op]], C.ink, 0); teeth(g, -18, 2, 4, 4, 6, 5); teeth(g, -13, 8 + op, 3, 9 + op, 4, -4); g.end(); g.begin(); g.poly([[-15, 7 + op], [5, 8 + op], [8, 7], [8, 11 + op], [-12, 11 + op]], C.rustD, 3); g.end();
  halo(g, -6, -4, 8, C.amber); g.begin(); glow(g, -6, -4, 3.6, 3.2, C.amber, blink(t, 8) || hu > 0.5); if (!(blink(t, 8) || hu > 0.5)) g.ell(-7.2, -4, 0.8, 2.3, C.ink, false, null, 0); g.end(FLAT); g.begin(); for (let i = 0; i < 4; i++) g.poly([[-2 + i * 4, -11], [i * 4 + 3, -19 + i], [3 + i * 4, -10]], CHROME, 4); g.end(); g.pop();
  g.begin(); for (let i = 0; i < 12; i++) g.ell(-14 + i * 5, -0.4, 4 + hash(i) * 3, 2, SAND, false, null, 2 + (i % 2)); g.end(FLAT); dust(g, -34, -1, (a - 0.55) / 0.4, 9, 14);
}

// ---------- Skrotskorpionen: skiftnycklar till klor och ett tändstift på svansen ----------
function skorpion(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), b = sin(t * 2.2) * 1.2, dn = max(0, A), up = max(0, -A);
  g.push(-dn * 6 + hu * 3, 0, hu * 0.08);
  const leg = (x, s, i, lv) => { const st = sin(t * 5 + i * 1.7) * 1.6; g.begin(); g.thick(x, -13 + b, x + s * 8, -22 + b, 2.6, C.steelD, lv); g.thick(x + s * 8, -22 + b, x + s * 13 + st, -1, 2.2, C.steel, lv); g.end(); };
  for (let i = 0; i < 3; i++) leg(2 + i * 8, 1, i, 2);
  const tail = [[20, -16], [30, -24], [34, -36], [29, -49], [17 - dn * 10, -57 + dn * 4], [4 - dn * 24, -58 + dn * 16]].map(([x, y], i) => [x + sin(t * 1.8 + i * 0.6) * i * 0.5 + up * i * 1.6, y + b]);
  tail.forEach(([x, y], i) => { g.begin(); const r = 6.4 - i * 0.6; if (i) g.thick(tail[i - 1][0], tail[i - 1][1], x, y, 3, C.steelD, 2); g.ell(x, y, r, r * 0.9, i % 2 ? C.steelD : OLIVE); g.ell(x, y, 1.4, 1.4, C.ink, false, null, 1); g.end(); });
  const [sx, sy] = tail[5]; g.push(sx, sy, -0.5 - dn * 0.5); g.begin(); g.rect(-9, -3, 8, 6, C.white, 4); g.rect(-9, -3, 8, 1.6, C.white, 5); g.rect(-13, -2, 4, 4, CHROME, 3); g.thick(-13, 0, -17, 0, 1.4, CHROME, 4); g.thick(-17, 0, -17, 3, 1.2, CHROME, 4); g.end(); const sp = bump(a) + (sin(t * 7) > 0.75 ? 0.5 : 0); if (sp > 0.2) { halo(g, -17, 2, 4 + sp * 7, C.cyan); g.begin(); for (let i = 0; i < 4; i++) { const v = i * 1.7 + t * 20; g.line(-17, 2, -17 + cos(v) * 6 * sp, 2 + sin(v) * 6 * sp, C.white, 5); } g.end(FLAT); } g.pop();               // tändstiftet gnistrar
  g.begin(); for (let i = 0; i < 4; i++) { const x = 20 - i * 9; g.poly([[x - 6, -9 + b], [x - 7, -18 + b - (i === 3 ? 0 : 2)], [x, -22 + b], [x + 6, -18 + b], [x + 5, -8 + b]], i % 2 ? OLIVE : C.rust, 3); g.poly([[x - 7, -18 + b], [x, -22 + b], [x + 6, -18 + b], [x, -18.6 + b]], i % 2 ? OLIVE : C.rust, 5); } g.end();
  for (let i = 0; i < 3; i++) leg(-6 + i * 9, i ? 0.6 : -0.7, i + 3, 4);
  g.begin(); g.poly([[-23, -12 + b], [-20, -20 + b], [-9, -23 + b], [-3, -17 + b], [-5, -8 + b], [-18, -7 + b]], OLIVE, 3); g.poly([[-20, -20 + b], [-9, -23 + b], [-5, -19 + b], [-19, -17 + b]], OLIVE, 5); g.end(); const op = bump(a) * 3 + (hu > 0.3 ? 2 : 0); g.begin(); g.poly([[-23, -12 + b], [-11, -11 + b], [-12, -8 + b + op], [-20, -8 + b + op]], C.ink, 0); teeth(g, -23, -12 + b, -11, -11 + b, 4, 3); g.end(FLAT);
  const sh = blink(t, 9) || hu > 0.4; g.begin(); glow(g, -19, -15.4 + b, 1.8, 1.7, C.red, sh); glow(g, -13.6, -16 + b, 2.2, 2, C.red, sh); glow(g, -8.8, -17.4 + b, 1.4, 1.3, C.red, sh); g.end(FLAT);
  for (const [s, oy, lv] of [[1, -6, 2], [-1, 0, 3]]) {                                                 // skiftnycklarna
    const kx = -30 + s * 3, ky = (s < 0 ? -2 : -30) + b - up * 8 - (s < 0 ? bump(a) * 4 : 0), x = -38 - dn * (s < 0 ? 12 : 5) + s * 4, y = -12 + b + oy - bump(a) * 6, o = 0.24 + bump(a) * 0.3 + sin(t * 2.6 + s) * 0.06; g.begin(); g.thick(s < 0 ? -12 : -16, s < 0 ? -7 + b : -20 + b, kx, ky, 3.4, C.steelD, lv); g.thick(kx, ky, x + 5, y, 3.4, C.steel, lv); g.end();
    for (const q of [-1, 1]) { g.push(x + 4, y, q * o); g.begin(); g.poly([[3, 0], [2, q * 5], [-7, q * 6.4], [-13, q * 2], [-8, q * 2.4], [-4, 0]], CHROME, lv); g.poly([[2, q * 5], [-7, q * 6.4], [-7, q * 5], [2, q * 3.6]], CHROME, 5); g.end(); g.pop(); }
  }
  g.pop();
}

// ---------- Skopan: en grävmaskin vars skopa är en käft ----------
function skopan(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), up = max(0, -A), dn = max(0, A), br = sin(t * 1.8), q = takt(pose, t, 70);
  g.push(hu * 3, 0, hu * 0.05);
  g.begin(); g.poly([[-16, -3], [-13, -14], [31, -14], [35, -4], [30, 0], [-12, 0]], C.tar, 3); g.end(); g.begin(); for (let i = 0; i < 5; i++) { g.ell(-8 + i * 9, -6.4, 4.2, 4.2, C.steelD, true); g.ell(-8 + i * 9, -6.4, 1.4, 1.4, C.steel, false, null, 5); } g.end(); g.begin(); for (let i = 0; i < 9; i++) g.rect(-13 + i * 5.4 + ((t * 3) % 1) * 2, -15.4, 3, 1.8, C.tar, 5); g.end();
  g.push(0, br * 0.8, 0);
  g.begin(); g.rect(22, -52 - q.p * 2, 4, 16, C.steelD, 3); g.rect(21, -54 - q.p * 2, 6, 3, C.steelD, 5); g.end(); g.begin(); for (let i = 0; i < 4; i++) { const u = (t * 0.8 + i / 4) % 1; g.ell(24 + u * 9, -56 - u * 13, 1.6 + u * 3, 1.6 + u * 3, C.steelD, false, null, 2 + (i % 2)); } g.end(FLAT);
  g.begin(); g.poly([[-10, -15], [-10, -26], [6, -32], [30, -32], [34, -26], [34, -15]], YEL, 3); g.poly([[6, -32], [30, -32], [33, -28], [4, -28]], YEL, 5); g.poly([[18, -26], [31, -26], [31, -17], [20, -17]], C.rust, 3); for (let i = 0; i < 4; i++) g.poly([[-9 + i * 5, -16], [-5 + i * 5, -21], [-2 + i * 5, -21], [-6 + i * 5, -16]], C.ink, 1); g.end();
  g.begin(); g.poly([[-6, -28], [-3, -50], [16, -50], [18, -30]], YEL, 3); g.poly([[-3, -50], [16, -50], [16.4, -47], [-3.6, -47]], YEL, 5); g.poly([[-4, -31], [-2, -46], [12, -46], [13, -31]], C.ink, 0); g.end(); const sh = blink(t, 10) || hu > 0.5; halo(g, 4, -38.6, 9, C.red); g.begin(); glow(g, 4, -38.6, 5.4, 4.8, C.red, sh); if (!sh) g.ell(2.4, -38.2, 1.4, 3.2, C.ink, false, null, 0); g.end(FLAT); g.begin(); g.poly([[-5, -48], [13, -42], [13, -46], [-4, -52]], YEL, 2); g.end();                    // hytten med ett öga
  const ex = -20 + up * 8 - dn * 4, ey = -70 - up * 6 + dn * 14 + br, hx = -38 + up * 14 - dn * 12, hy = -34 - up * 26 + dn * 13 + br * 2;
  g.begin(); g.thick(0, -28, ex, ey, 7.4, YEL, 3); g.thick(-1.6, -30, ex - 1, ey + 1, 1.6, YEL, 5); g.end(); g.begin(); g.thick(-4, -30, ex + 6, ey + 22, 2.4, CHROME, 4); g.end(); g.begin(); g.thick(ex, ey, hx + 5, hy - 6, 6.2, YEL, 3); g.ell(ex, ey, 5, 5, C.steelD); g.ell(ex, ey, 2, 2, C.ink, false, null, 1); g.end();
  g.push(hx, hy, -A * 0.5 + br * 0.03); const op = 5 + bump(a) * 9 + (hu > 0.3 ? 4 : 0) + br; g.begin(); g.poly([[12, -10], [2, -15], [-13, -11], [-18, 2], [8, 4]], C.steelD, 3); g.poly([[12, -10], [2, -15], [-13, -11], [-14, -8], [2, -11], [11, -7]], C.steelD, 5); teeth(g, -18, 2, 8, 4, 6, 6.4, CHROME, 4); g.end(); g.begin(); g.poly([[10, -4], [13, 4 + op], [2, 10 + op], [-13, 6 + op], [-14, 3 + op], [8, 3 + op * 0.6]], C.steelD, 2); teeth(g, -13, 4 + op, 6, 4 + op, 5, -5.4, CHROME, 3); g.end(); g.pop();
  g.pop(); dust(g, hx - 4, -1, (a - 0.56) / 0.4, 10, 20); g.pop();
}

// ---------- Dunderbussen ----------
// En buss med trumskinn på sidan, fyra avgasrör som slår lågor i tur och ordning, och en kylare full av tänder.
function dunderbuss(g, t, pose) {
  const { a, hu } = P(pose), A = strike(a), q = takt(pose, t, 100), b = q.p, up = max(0, -A), dn = max(0, A), y0 = -b * 2.6 - up * 7, sh = blink(t, 1) || hu > 0.5, S = 1.12;
  g.push(hu * 5 + up * 9 - dn * 22 + (a > 0.55 && a < 0.7 ? sin(t * 60) : 0), 0, hu * 0.03, S);
  for (let i = 0; i < 4; i++) { const hot = (q.n % 4) === i ? b : 0, x = 4 + i * 13; flame(g, x + 5, -90 + y0, 5 + hot * 25 + bump(a) * 12, t, i * 2); g.begin(); g.rect(x + 1, -90 + y0 + hot * 2, 8, 22, CHROME, 3); g.rect(x + 1, -90 + y0 + hot * 2, 2, 22, CHROME, 5); g.rect(x - 1, -92 + y0 + hot * 2, 12, 4, C.steelD, hot > 0.4 ? 5 : 4); g.end(); }      // ett, två, tre, fyra
  g.push(0, y0, up * 0.05 - dn * 0.03);
  g.begin(); g.poly([[-48, -58], [-38, -76], [66, -76], [70, -60], [70, -16], [-52, -16]], RED, 3); g.poly([[-38, -76], [66, -76], [68, -71], [-41, -71]], RED, 5); g.rect(-50, -28, 120, 4, REDD, 2); g.poly([[52, -62], [66, -63], [68, -40], [55, -38]], C.rust, 4); g.poly([[-20, -26], [0, -27], [2, -16], [-22, -16]], C.rustD, 3); g.poly([[60, -30], [70, -31], [70, -17], [62, -17]], C.rust, 2); g.line(-6, -71, -2, -62, RED, 1); g.line(-2, -62, -5, -55, RED, 1); g.end();
  g.begin(); for (let i = 0; i < 5; i++) { const x = -6 + i * 14; g.rect(x, -70, 11, 9, C.ink, 0); if (i % 2) { g.rect(x, -68, 11, 2, C.rust, 3); g.rect(x, -64, 11, 2, C.rust, 2); } else for (const e of [3, 7]) g.rect(x + e, -66, 1.6, 1.6, C.amber, hash(i, e + floor(t)) > 0.2 ? 5 : 1); } g.end(FLAT);                                                                          // fönstren: någon tittar ut
  g.begin(); for (let i = 0; i < 9; i++) g.poly([[-34 + i * 11.4, -76], [-29 + i * 11.4, -86 - (i % 2) * 4], [-25 + i * 11.4, -76]], CHROME, i % 2 ? 4 : 3); g.end();
  [[8, -43, 14], [39, -43, 12]].forEach(([x, y, r], i) => { const p = q.n % 2 === i ? b : 0; g.begin(); g.ell(x, y, r + 2.6, r + 2.6, C.steelD, true); g.ell(x, y, r, r, C.bone, false, null, 4); g.ell(x, y, r * (0.45 + p * 0.45), r * (0.45 + p * 0.45), C.amber, false, null, 3 + round(p)); g.ell(x, y, r * 0.3, r * 0.3, C.rust, false, null, 3); for (let k = 0; k < 8; k++) g.ell(x + cos(k * PI / 4) * (r + 1.2), y + sin(k * PI / 4) * (r + 1.2), 1.1, 1.1, CHROME, false, null, 5); g.end(); });       // trumskinnen slår vartannat slag
  // ansiktet: vindrutan är ögonen, kylaren är gapet
  g.begin(); g.poly([[-48, -56], [-40, -72], [-12, -72], [-12, -52]], C.ink, 1); g.end(); if (!sh) { halo(g, -38, -60, 11, C.red); halo(g, -21, -60, 11, C.red); } g.begin(); for (const x of [-38, -21]) { glow(g, x, -60, 6, 5.4, C.red, sh); if (!sh) g.ell(x - 2, -59, 1.6, 3.4, C.ink, false, null, 0); } g.end(FLAT);
  g.begin(); g.poly([[-52, -72 - hu * 4], [-30, -63], [-30, -67], [-49, -76 - hu * 4]], REDD, 2); g.poly([[-8, -73 - hu * 4], [-29, -63], [-29, -67], [-10, -77 - hu * 4]], REDD, 2); g.end();
  const op = 12 + b * 4 + bump(a) * 13 + hu * 6; g.begin(); g.poly([[-58, -46], [-10, -46], [-10, -44 + op], [-56, -44 + op]], C.ink, 0); g.ell(-32, -42 + op, 16, 4, C.red, false, null, 2); teeth(g, -58, -47, -10, -47, 8, 10, CHROME, 5); teeth(g, -56, -43 + op, -10, -43 + op, 7, -8, CHROME, 4); g.end(); g.begin(); g.poly([[-62, -44 + op], [-6, -44 + op], [-8, -34 + op], [-64, -32 + op]], C.steelD, 3); g.rect(-62, -44 + op, 55, 2, C.steelD, 5); for (let i = 0; i < 4; i++) g.poly([[-62 + i * 13, -36 + op], [-70 + i * 13, -27 + op], [-54 + i * 13, -34 + op]], CHROME, 4); g.end();
  g.pop(); const v = -t * 2 - dn * 5; tyre(g, -34, -11, 12 + (b > 0.6 ? 0.6 : 0), v); tyre(g, 22, -12, 13, v); tyre(g, 54, -12, 13, v);
  if (a > 0.45) dust(g, 66, -2, (a - 0.45) / 0.5, 12, 18); if (a > 0.5 && a < 0.95) { const u = (a - 0.5) / 0.45; for (let i = 0; i < 3; i++) flame(g, -62 - u * 34 - i * 8, -14 + i * 4, (16 - i * 3) * (1 - u), t, i); }
  g.pop();
}

export const OKENFOES = {
  konvoj: { id: 'oken-konvoj', name: 'f_konvoj', world: 50, tier: 1, h: 22, w: 30, count: 3, fly: false, draw: konvoj },
  stankan: { id: 'oken-stankan', name: 'f_stankan', world: 50, tier: 1, h: 50, w: 34, count: 1, fly: false, draw: stankan },
  pumpen: { id: 'oken-pumpen', name: 'f_pumpen', world: 50, tier: 1, h: 52, w: 38, count: 1, fly: false, draw: pumpen },
  platgam: { id: 'oken-platgam', name: 'f_platgam', world: 50, tier: 2, h: 50, w: 60, count: 1, fly: true, draw: platgam },
  krockdocka: { id: 'oken-krockdocka', name: 'f_krockdocka', world: 50, tier: 2, h: 62, w: 42, count: 1, fly: false, draw: krockdocka },
  dackorm: { id: 'oken-dackorm', name: 'f_dackorm', world: 50, tier: 2, h: 56, w: 66, count: 1, fly: false, draw: dackorm },
  skorpion: { id: 'oken-skorpion', name: 'f_skorpion', world: 50, tier: 3, h: 62, w: 80, count: 1, fly: false, draw: skorpion },
  skopan: { id: 'oken-skopan', name: 'f_skopan', world: 50, tier: 3, h: 74, w: 82, count: 1, fly: false, draw: skopan },
  dunderbuss: { id: 'oken-dunderbuss', name: 'f_dunderbuss', world: 50, tier: 'boss', h: 116, w: 138, count: 1, fly: false, draw: dunderbuss },
};
