// Rymdmonstren i Sentence Volcano (v39): de landade i vulkanen med sina maskiner. Egna figurer med egna namn.
// Samma kontrakt som enemies.js: draw(g, t, pose), (0, 0) är marken under varelsen, den tittar åt VÄNSTER, uppåt är negativt y.
// Sist i filen: The Iron Stomper, världens boss (samma fält i pose som bosses.js: attackKind, phase, defeated, talk).
import { ramp as R } from './pixel.js';

const C = {
  dark: R('#1d1b2e'), white: R('#ffffff'), bone: R('#efe3c8'), red: R('#e0453a'), steel: R('#a9b4c4'), steelD: R('#66728a'), iron: R('#474e66'), gold: R('#f2b632'),
  glow: R('#6ff0ff'), lime: R('#b6f04a'), hide: R('#7a4a8f'), hideD: R('#54306a'), skin: R('#c98a6a'), shell: R('#8c3f56'), blue: R('#3f74e0'), orange: R('#f08a2a'), fire: R('#ffd84a'), goo: R('#7fd04a'), gooD: R('#4f9a35'), pink: R('#ff9ac0'),
  teal: R('#1f8f78'), silver: R('#dfe6f0'), beam: R('#ff9a4a'), ray: R('#c25a8a'), plate: R('#d9b04a'), smoke: R('#d5d9e6'), face: R('#f0c39a'), glass: R('#8fdcf5'),
};
const { sin, cos, PI, abs, max, min } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const P = (p) => ({ a: clamp((p && p.attack) || 0), hu: clamp((p && p.hurt) || 0) });
const strike = (a) => (a <= 0 ? 0 : a < 0.35 ? -0.6 * sin((a / 0.35) * PI / 2) : a < 0.6 ? -0.6 + 1.6 * ((a - 0.35) / 0.25) : 1 - (a - 0.6) / 0.4);
const seg = (a, x0, x1) => clamp((a - x0) / (x1 - x0));
const bump = (a) => sin(clamp(a) * PI);
const blinkAt = (t, s = 0) => ((t + s * 1.37) % 3.4) < 0.14;
const part = (g, f, o) => { g.begin(); f(); g.end(o); };
const FLAT = { outline: false, edge: false };
const chain = (g, p0, p1, p2, r0, r1, rp, n = 9, lv = 3) => { for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, r = r0 + (r1 - r0) * u; g.ell(v * v * p0[0] + 2 * u * v * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * u * v * p1[1] + u * u * p2[1], r, r, rp, true, null, lv); } };
const eye = (g, x, y, w, h, shut, col = C.fire) => { if (shut) g.rect(x, y + h / 2, w, 1, C.dark, 0); else { g.rect(x, y, w, h, col, 5); g.rect(x, y + 1, max(1, w / 2), h - 1, C.dark, 0); } };

// ---------- Skitter: liten sexbent springare med klor, i svärm ----------
function skitter(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), r = t * 13;
  g.push(hu * 3 - s * 7, -max(0, s) * 5, hu * 0.5 - s * 0.12);
  part(g, () => { for (let i = 0; i < 3; i++) { const w = sin(r + i * 2.1) * 2; g.thick(-4 + i * 5, -6, -7 + i * 6 + w, -3, 1.6, C.hideD, 2); g.line(-7 + i * 6 + w, -3, -8 + i * 6 + w, 0, C.hideD, 1); } });
  part(g, () => { g.ell(3, -8, 7.5, 4.6, C.hide); g.poly([[4, -12], [8, -18], [9, -11]], C.bone, 4); g.poly([[-1, -12], [1, -17], [4, -12]], C.bone, 4); g.poly([[9, -8], [16, -13], [11, -5]], C.hide, 2); });
  part(g, () => { g.ell(-6, -9, 5, 4.4, C.hide, true, null, 4); eye(g, -9, -11, 3, 3, hu > 0.3 || blinkAt(t, 1)); g.poly([[-10, -6], [-4, -5], [-9, -4 + max(0, s) * 2]], C.dark, 0); });
  part(g, () => { const d = s * 5; g.poly([[-4, -11], [-10 - d, -17 + d], [-15 - d, -9 + d], [-10 - d, -13 + d]], C.bone, 4); });
  g.pop();
}
// ---------- Buzzbot: liten rund robot med propeller ----------
function buzzbot(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), y = -20 + sin(t * 3) * 2, w = abs(sin(t * 30)) * 8 + 2;
  g.push(hu * 4 - s * 4, y, hu * 0.9 + sin(t * 3) * 0.06);
  part(g, () => { g.rect(-w, -13, w * 2, 1.6, C.smoke, 5); g.rect(-0.8, -12, 1.6, 4, C.iron, 3); });
  part(g, () => { g.thick(5, 4, 9, 9 + sin(t * 4), 1.6, C.iron, 2); g.thick(-3, 5, -6 - max(0, s) * 4, 9, 1.6, C.iron, 3); });
  part(g, () => { g.ell(0, 0, 9, 8.4, C.steel, 1.1); g.rect(-8, 3, 16, 2, C.orange, 3); });
  part(g, () => { g.ell(-3, -1.5, 4.6, 4, C.dark, false, null, 1); if (hu > 0.3) { g.line(-5, -3, -1, 0, C.glow, 5); g.line(-1, -3, -5, 0, C.glow, 5); } else g.ell(-4, -1.5, 2, blinkAt(t, 2) ? 0.6 : 2.2, C.glow, false, null, 5); });
  if (a > 0.45 && a < 0.95) { const u = seg(a, 0.45, 0.95); part(g, () => { g.ell(-12 - u * 26, 2 + u * 9, 2.6, 2, C.glow, false, null, 5); g.ell(-6 - u * 26, 1 + u * 8, 1.4, 1.2, C.glow, false, null, 4); }); }
  g.pop();
}
// ---------- Popper: grön rullande slemkula som sväller och poppar ----------
function popper(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), sw = 1 + max(0, s) * 0.28 - (s < 0 ? s * 0.12 : 0), b = sin(t * 2.6), rx = 15 * sw + b - hu * 2, ry = 13.5 * sw - b + hu * -3;
  g.push(hu * 2 - s * 6, 0);
  part(g, () => { g.thick(-7, -3, -10, 0, 3, C.gooD, 2); g.thick(7, -3, 9, 0, 3, C.gooD, 2); });
  part(g, () => { g.ell(0, -ry - 1, rx, ry, C.goo, 1.2); for (const [x, y, r] of [[8, -20, 4], [11, -11, 3.4], [2, -25, 3], [-9, -21, 2.6]]) g.ell(x * sw, y * sw, r * (1 + 0.15 * sin(t * 4 + x)), r, C.lime, true, null, 5); });
  part(g, () => { const sh = hu > 0.3 || blinkAt(t, 4); eye(g, -11, -18 * sw, 4, 4, sh, C.white); eye(g, -4, -18 * sw, 4, 4, sh, C.white); g.ell(-6, -8 * sw, 4, 1.4 + max(0, s) * 2.5, C.dark, false, null, 0); g.rect(-8, -9 * sw, 1.6, 1.6, C.white, 5); });
  if (a > 0.5) part(g, () => { for (let i = 0; i < 6; i++) { const u = seg(a, 0.5, 1), an = PI * (0.75 + i * 0.12); g.ell(cos(an) * (16 + u * 24), -14 - sin(an) * (12 + u * 16) + u * u * 20, 2.4 - u, 2.4 - u, C.lime, false, null, 5); } });
  g.pop();
}
// ---------- Hissfin: upprest ormdrake med huva och taggar ----------
function hissfin(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), sw = sin(t * 1.8) * 2, hx = -4 + sw - s * 9 + hu * 5, hy = -45 + max(0, s) * 6;
  part(g, () => { chain(g, [6, -7], [30, -2], [26 + sw, -14], 6, 1.6, C.shell, 10, 2); });
  part(g, () => { g.ell(4, -5, 15, 5.4, C.shell); chain(g, [6, -6], [16, -28], [hx + 3, hy + 6], 8, 5.6, C.shell, 12); });
  part(g, () => { for (let i = 0; i < 5; i++) g.ell(5 - i * 1.2 + sw * i * 0.1, -10 - i * 6, 4, 2, C.skin, false, null, 5); }, FLAT);
  part(g, () => { for (const [d, l] of [[-15, -3], [15, 3]]) g.poly([[hx - 2, hy - 8], [hx + d, hy - 2 + sin(t * 2.4 + l)], [hx + d * 0.6, hy + 11], [hx, hy + 9]], C.shell, d < 0 ? 4 : 2); for (let i = 0; i < 4; i++) g.poly([[hx - 5 + i * 4, hy - 7], [hx - 6 + i * 5, hy - 15 - (i % 2) * 3], [hx - 1 + i * 4, hy - 7]], C.bone, 4); });
  part(g, () => { g.ell(hx - 2, hy, 8, 7, C.shell, true, null, 4); const sh = hu > 0.3 || blinkAt(t, 5); eye(g, hx - 9, hy - 3, 4, 3, sh); eye(g, hx - 1, hy - 3, 4, 3, sh); g.poly([[hx - 9, hy + 3], [hx + 1, hy + 3], [hx - 4, hy + 5 + max(0, s) * 4]], C.dark, 0); g.rect(hx - 8, hy + 3, 1.4, 2.4, C.white, 5); g.rect(hx - 1, hy + 3, 1.4, 2.4, C.white, 5); });
  if (a > 0.45) part(g, () => { for (let i = 0; i < 3; i++) { const u = seg(a, 0.45 + i * 0.05, 0.95); if (u > 0 && u < 1) g.poly([[hx - 12 - u * 32, hy + 4 + i * 4 + u * 8], [hx - 4 - u * 32, hy + 2 + i * 4 + u * 8], [hx - 4 - u * 32, hy + 6 + i * 4 + u * 8]], C.bone, 5); } });
}
// ---------- Tin Trooper: liten soldat i tung rymdrustning med konfettikanon ----------
function trooper(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), st = sin(t * 5) * 1.2, k = max(0, s) * 3;
  g.push(hu * 3 + k, 0, hu * 0.16);
  part(g, () => { g.rect(-6, -8 + st * 0.2, 6, 8 - st * 0.2, C.iron, 3); g.rect(2, -8, 6, 8, C.iron, 2); g.rect(-8, -2, 8, 2, C.iron, 4); g.rect(1, -2, 8, 2, C.iron, 3); });
  part(g, () => { g.rect(6, -22, 6, 12, C.steelD, 2); g.ell(1, -14, 9, 8, C.blue, 1.1); g.rect(-7, -9, 16, 2, C.gold, 3); });
  part(g, () => { g.ell(9, -20, 5.5, 5, C.blue, 1.1); });
  part(g, () => { g.ell(0, -27, 7.5, 7, C.blue, 1.1); g.ell(-3, -27, 5.4, 4.4, C.glass, false, null, 4); const sh = hu > 0.3 || blinkAt(t, 6); g.rect(-6, -28, 1.6, sh ? 1 : 3, C.dark, 0); g.rect(-2, -28, 1.6, sh ? 1 : 3, C.dark, 0); g.rect(-6, -31, 3, 1, C.white, 5); });
  part(g, () => { g.rect(-18, -17, 19, 5, C.steel, 3); g.rect(-21, -18, 4, 7, C.orange, 3); g.rect(-8, -12, 3, 4, C.iron, 3); });
  part(g, () => { g.ell(-8, -19, 5.5, 5, C.blue, 1.1); g.ell(-6, -13, 3, 2.6, C.steel); });
  if (a > 0.42) part(g, () => { const u = seg(a, 0.42, 1); [C.red, C.fire, C.lime, C.glow, C.pink].forEach((c, i) => g.rect(-24 - u * (18 + i * 4), -15 + sin(i * 2.3) * u * 11 + u * u * 6, 2.4, 2.4, c, 5)); }, FLAT);
  g.pop();
}
// ---------- Skyray: flygande rocka med stor käft ----------
function skyray(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), f = sin(t * 4) * 8, y = -34 + sin(t * 2) * 2.5 + max(0, s) * 9;
  g.push(hu * 5 - s * 11, y, -max(0, s) * 0.2 + hu * 0.25);
  part(g, () => { chain(g, [12, 2], [24, 4], [34, -4 + sin(t * 3) * 4], 3, 1, C.ray, 9, 2); g.poly([[33, -8 + sin(t * 3) * 4], [40, -5 + sin(t * 3) * 4], [33, 0 + sin(t * 3) * 4]], C.bone, 4); });
  part(g, () => { g.poly([[-4, -4], [10, -20 - f], [27, -19 - f * 1.3], [13, 4]], C.ray, 2); });
  part(g, () => { g.ell(0, 0, 17, 9.5, C.ray, 1.1); g.ell(-2, 4, 12, 4.4, C.pink, false, null, 5); });
  part(g, () => { g.poly([[-2, -2], [14, 14 - f], [28, 15 - f * 1.2], [16, 0]], C.ray, 4); });
  part(g, () => { const m = 2 + max(0, s) * 7; g.poly([[-18, -1], [-5, 0], [-7, 1 + m], [-16, 1 + m * 0.8]], C.dark, 0); for (let i = 0; i < 3; i++) g.poly([[-17 + i * 4, 0], [-14 + i * 4, 0], [-15.5 + i * 4, 3]], C.white, 5); const sh = hu > 0.3 || blinkAt(t, 7); eye(g, -13, -7, 4, 4, sh); eye(g, -6, -8, 4, 4, sh); });
  g.pop();
}
// ---------- Lumen: lång väktare i silverrustning med blad av ljus ----------
function lumen(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), b = sin(t * 1.7), L = 1 + sin(t * 20) * 0.04;
  g.push(hu * 3 - s * 6, 0, hu * 0.1 - max(0, s) * 0.06);
  part(g, () => { g.thick(-4, -22, -10, -12, 4.4, C.teal, 3); g.thick(-10, -12, -6, 0, 3.4, C.silver, 3); g.thick(5, -22, 12, -12, 4.4, C.teal, 2); g.thick(12, -12, 9, 0, 3.4, C.silver, 2); g.rect(-11, -2, 8, 2, C.silver, 4); g.rect(6, -2, 8, 2, C.silver, 3); });
  part(g, () => { g.poly([[-6, -24], [6, -24], [9, -8 + b], [2, -4], [-4, -6 - b]], C.teal, 2); });
  const arm = (x, y, an, lv) => { g.push(x, y + b, an); part(g, () => { g.poly([[-3, 14], [3, 14], [1.6, 12 + 26 * L], [-0.6, 12 + 30 * L]], C.beam, 5); }); part(g, () => { g.thick(0, 0, 0, 9, 4, C.teal, lv); g.rect(-3.4, 7, 7, 8, C.silver, lv + 1); }); g.pop(); };
  arm(9, -42, -0.5 + max(0, s) * 0.5 - b * 0.04, 2);
  part(g, () => { g.poly([[-9, -46 + b], [10, -46 + b], [6, -24], [-5, -24]], C.silver, 3); g.ell(0, -36 + b, 3.4, 3.4, C.beam, false, null, 5); });
  part(g, () => { g.ell(-1, -53 + b, 6, 7, C.teal, true, null, 3); g.poly([[-7, -55 + b], [6, -58 + b], [10, -68 + b], [-1, -63 + b], [-6, -66 + b]], C.silver, 4); if (hu > 0.3 || blinkAt(t, 8)) g.rect(-7, -53 + b, 8, 1, C.beam, 4); else { g.rect(-7, -54 + b, 3, 2.4, C.beam, 5); g.rect(-2, -54 + b, 3, 2.4, C.beam, 5); } });
  part(g, () => { g.ell(10, -46 + b, 6, 5, C.silver, 1.1); });
  arm(-9, -42, 0.75 + (s < 0 ? -s * 2.2 : s * 0.9) + b * 0.04, 3);
  part(g, () => { g.ell(-9, -46 + b, 6.4, 5.4, C.silver, 1.1); });
  g.pop();
}
// ---------- Thumper: larvfotad vagn som bankar med stora stämplar ----------
function thumper(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), sh = sin(t * 18) * 0.5, up = s < 0 ? -s * 22 : 0, d = max(0, s) * 4;
  g.push(hu * 3, 0, hu * 0.05 - max(0, s) * 0.05);
  part(g, () => { g.rect(-22, -13, 48, 13, C.iron, 2); g.ell(-22, -6.5, 6, 6.5, C.iron, false, null, 2); g.ell(26, -6.5, 6, 6.5, C.iron, false, null, 2); });
  part(g, () => { for (let i = 0; i < 5; i++) { g.ell(-20 + i * 11, -6, 4.4, 4.4, C.steelD, 1.1); g.rect(-21 + i * 11 + cos(t * 3) * 2, -7 + sin(t * 3) * 2, 2, 2, C.white, 4); } });
  part(g, () => { g.poly([[-20, -13], [-14, -32 + sh], [18, -36 + sh], [26, -13]], C.orange, 3); g.rect(-17, -18, 41, 3, C.iron, 3); for (let i = 0; i < 4; i++) g.poly([[-14 + i * 10, -18], [-9 + i * 10, -18], [-12 + i * 10, -15], [-17 + i * 10, -15]], C.fire, 4); });
  part(g, () => { g.poly([[-13, -31 + sh], [-7, -44 + sh], [8, -44 + sh], [12, -34 + sh]], C.glass, 4); const e = hu > 0.3 || blinkAt(t, 9); g.rect(-7, -39 + sh, 3, e ? 1 : 4, C.dark, 0); g.rect(0, -39 + sh, 3, e ? 1 : 4, C.dark, 0); g.line(-8, -42 + sh, -3, -40 + sh, C.dark, 0); g.line(4, -42 + sh, 0, -40 + sh, C.dark, 0); });
  part(g, () => { g.rect(16, -47 + sh, 4, 13, C.steelD, 3); g.rect(22, -43 + sh, 4, 12, C.steelD, 2); });
  part(g, () => { for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; g.ell(18 + u * 6, -49 - u * 15, 2 + u * 3, 2 + u * 2.4, C.smoke, false, null, 5); } }, FLAT);
  part(g, () => { g.thick(-8, -28 + sh, -26, -34 - up + sh, 5, C.steelD, 3); g.rect(-29, -34 - up, 6, 24 + up * 0.7 + d, C.steel, 3); });
  part(g, () => { g.rect(-35, -13 - up * 0.9 + d * 0.5, 18, 11, C.red, 3); g.rect(-35, -5 - up * 0.9 + d * 0.5, 18, 4, C.iron, 3); });
  if (a > 0.58) part(g, () => { const u = seg(a, 0.58, 1); for (const q of [-1, 1]) for (let i = 0; i < 2; i++) g.ell(-26 + q * (10 + u * (12 + i * 8)), -2 - bump(u) * (5 + i * 5), 3 * (1 - u) + 1, 2.4 * (1 - u) + 1, C.smoke, false, null, 5); }, FLAT);
  g.pop();
}
// ---------- Tuskhulk: jättebest med betar som skäror ----------
function tuskhulk(g, t, pose) {
  const { a, hu } = P(pose), s = strike(a), b = sin(t * 1.5) * 1.2, hx = -26 - s * 9 + hu * 4, hy = -34 + b + (s < 0 ? s * 6 : 0);
  const leg = (x, lv, ph) => { const l = max(0, sin(t * 2 + ph)) * 1.5; g.thick(x, -22, x - 2, -8 - l, 9, C.hide, lv); g.thick(x - 2, -8 - l, x - 3, -2, 7, C.hide, lv); g.rect(x - 9, -4, 13, 4, C.bone, lv + 1); };
  part(g, () => { leg(-8, 1, 1); leg(24, 1, 2.4); });
  part(g, () => { chain(g, [30, -30], [44, -30], [46, -14 + sin(t * 2) * 4], 7, 2, C.hide, 8, 2); });
  part(g, () => { g.ell(8, -34 + b, 30, 19, C.hide, 1.2); for (let i = 0; i < 6; i++) { const x = -12 + i * 9; g.poly([[x - 4, -49 + b + abs(i - 2.2) * 2.2], [x + 2, -64 + b + abs(i - 2.2) * 3], [x + 6, -48 + b + abs(i - 2.2) * 2.2]], C.bone, i % 2 ? 3 : 4); } });
  part(g, () => { for (const [x, y] of [[2, -40], [14, -36], [22, -42], [8, -28]]) g.ell(x, y + b, 3, 2.2, C.hideD, false, null, 3); }, FLAT);
  part(g, () => { leg(-14, 3, 0); leg(17, 3, 3.6); });
  part(g, () => { g.ell(hx, hy, 14, 12.5, C.hide, 1.2, null, 4); g.poly([[hx + 2, hy - 10], [hx + 20, hy - 24], [hx + 24, hy - 8], [hx + 12, hy + 4]], C.hideD, 4); });
  part(g, () => { const e = hu > 0.3 || blinkAt(t, 10); eye(g, hx - 11, hy - 5, 5, 4, e); eye(g, hx - 2, hy - 5, 5, 4, e); g.line(hx - 12, hy - 8, hx - 7, hy - 6, C.dark, 0); g.line(hx + 4, hy - 8, hx - 1, hy - 6, C.dark, 0); g.poly([[hx - 12, hy + 4], [hx + 3, hy + 4], [hx - 4, hy + 7 + max(0, s) * 5]], C.dark, 0); });
  const tusk = (x, lv, k) => { const an = (s < 0 ? s * 0.9 : s * 0.7) * k; g.push(x, hy + 6, an); part(g, () => { g.poly([[-3, -3], [4, 0], [-4, 12], [-18, 18], [-33, 12], [-18, 11], [-8, 5]], C.bone, lv); }); g.pop(); };
  tusk(hx + 4, 3, 0.8); tusk(hx - 5, 5, 1);
}

// ====================================================================================================
// THE IRON STOMPER: maskinen som går på två ben. I hytten sitter en liten vilsen pilot vars order har hamnat i fel ordning.
//   attack 0 = stamp, attack 1 = skurarna ur kanonerna (sugproppar och bokstavsbrickor). phase 2 = varningslampor och ånga.
//   defeated = den sätter sig ner, luckan öppnas och piloten reser sig och vinkar.
// ====================================================================================================
const pilot = (g, x, y, t, wave, talk, worried) => {
  part(g, () => { g.ell(x, y + 11, 8, 7, C.red, 1.1); });
  part(g, () => { g.thick(x - 7, y + 9, wave ? x - 14 + sin(t * 9) * 3 : x - 10, wave ? y - 6 : y + 14, 3, C.red, 4); g.ell(wave ? x - 14 + sin(t * 9) * 3 : x - 10, wave ? y - 8 : y + 15, 2.6, 2.6, C.face); });
  part(g, () => { g.ell(x, y, 8.5, 8, C.face, 1.1); g.ell(x, y - 2, 9.4, 8.4, C.blue, true, (dx, dy) => dy < -0.25); g.rect(x - 9, y - 5, 18, 2, C.gold, 4); });
  part(g, () => { if (wave) { g.line(x - 6, y + 1, x - 5, y, C.dark, 0); g.line(x - 5, y, x - 3, y + 1, C.dark, 0); g.line(x, y + 1, x + 1, y, C.dark, 0); g.line(x + 1, y, x + 3, y + 1, C.dark, 0); } else { const e = blinkAt(t, 3); g.rect(x - 6, y - 1, 2.4, e ? 1 : 3.4, C.dark, 0); g.rect(x, y - 1, 2.4, e ? 1 : 3.4, C.dark, 0); } g.ell(x - 2, y + 5, wave ? 3 : 2, talk > 0.1 ? 0.8 + talk * 1.8 : worried ? 1.2 : 0.8, C.dark, false, null, 0); }, FLAT);
};
function stomper(g, t, pose) {
  const p = pose || {}, { a, hu } = P(p), kind = p.attackKind ? 1 : 0, p2 = p.phase === 2 && !p.defeated, de = clamp(p.defeated || 0), talk = clamp(p.talk || 0), s = strike(a);
  const st = kind ? 0 : s, up = st < 0 ? -st * 34 : 0, slam = max(0, st), rec = kind ? max(0, sin(seg(a, 0.35, 0.95) * PI * 3)) * 4 : 0;
  const sway = de ? 0 : sin(t * 1.3) * 1.6, bob = de ? 0 : abs(sin(t * 1.3)) * 2, shake = p2 ? sin(t * 31) * 0.7 : 0, sit = de * 34;
  const by = -92 + bob + sit + slam * 5, bx = sway + shake + rec + hu * 5 - slam * 5;                // kroppens mitt
  // ben med bakåtböjda knän. lift = hur högt foten är
  const leg = (hx, fx, lift, lv) => {
    const kx = hx + 23 + de * 8, ky = by + 40 - lift * 0.55 + de * 2, ay = -9 - lift, ax = fx + 2;
    part(g, () => { g.thick(bx + hx, by + 20, kx + bx * 0.5, ky, 12, C.steelD, lv); });
    part(g, () => { g.thick(kx + bx * 0.5, ky, ax, ay, 9, C.steel, lv); g.thick(kx + bx * 0.5 - 5, ky + 4, ax - 4, ay - 4, 2, C.gold, lv); });
    part(g, () => { g.ell(kx + bx * 0.5, ky, 8.5, 8.5, C.iron, 1.1, null, lv); g.ell(kx + bx * 0.5, ky, 3, 3, C.gold, false, null, 4); });
    part(g, () => { g.poly([[ax - 25, 0 - lift], [ax - 20, -9 - lift], [ax + 12, -11 - lift], [ax + 17, 0 - lift]], C.steelD, lv); g.rect(ax - 25, -3 - lift, 42, 3, C.iron, lv); for (let i = 0; i < 3; i++) g.poly([[ax - 25 + i * 11, -lift], [ax - 23 + i * 11, -6 - lift], [ax - 17 + i * 11, -lift]], C.gold, lv); });
  };
  const gun = (y, lv, dx) => {                                                                     // kanonarm: två pipor
    part(g, () => { g.thick(bx + dx, by + y - 4, bx + dx - 14, by + y + 2, 9, C.iron, lv); });
    part(g, () => { g.rect(bx + dx - 46 + rec * 1.5, by + y - 8, 36, 8, C.steel, lv); g.rect(bx + dx - 42 + rec * 1.5, by + y + 1, 32, 8, C.steel, lv); g.rect(bx + dx - 50 + rec * 1.5, by + y - 9, 7, 10, C.orange, lv); g.rect(bx + dx - 46 + rec * 1.5, by + y, 7, 10, C.orange, lv); });
    part(g, () => { g.rect(bx + dx - 24, by + y - 12, 22, 24, C.blue, lv); g.rect(bx + dx - 24, by + y - 3, 22, 4, C.gold, lv + 1); });
  };
  leg(12, 30, 0, 1); gun(-2, 2, 14);
  // skrov
  part(g, () => { g.rect(bx + 25, by - 36, 7, 22, C.steelD, 2); g.rect(bx + 34, by - 30, 7, 20, C.steelD, 2); });
  part(g, () => { for (let i = 0; i < (p2 ? 5 : 3); i++) { const u = (t * (p2 ? 1.1 : 0.6) + i / (p2 ? 5 : 3)) % 1; g.ell(bx + 30 + (i % 2) * 8 + u * 9, by - 38 - u * 26, 3 + u * 4, 3 + u * 3, C.smoke, false, null, 5); } }, FLAT);
  part(g, () => { g.poly([[bx - 32, by + 4], [bx - 27, by - 20], [bx + 24, by - 24], [bx + 42, by - 8], [bx + 38, by + 18], [bx + 14, by + 27], [bx - 22, by + 24]], C.blue, 3); g.poly([[bx + 24, by - 24], [bx + 42, by - 8], [bx + 38, by + 18], [bx + 22, by + 24]], C.blue, 2); g.rect(bx - 28, by + 14, 62, 4, C.gold, 3); });
  part(g, () => { for (let i = 0; i < 4; i++) g.ell(bx - 18 + i * 13, by + 21, 1.7, 1.7, C.steel, false, null, 5); g.rect(bx + 26, by - 4, 10, 2, C.dark, 1); g.rect(bx + 26, by, 10, 2, C.dark, 1); g.rect(bx + 26, by + 4, 10, 2, C.dark, 1); }, FLAT);
  // hytten: piloten syns genom glaset. Hjälpt: luckan fälls upp och piloten reser sig
  const py = by - 16 - de * 17;
  part(g, () => { g.ell(bx - 7, by - 10, 25, 20, C.iron, false, null, 1); });
  pilot(g, bx - 8, py, t, de > 0.6, talk, !de);
  if (de < 0.15) { part(g, () => { g.ell(bx - 7, by - 12, 25, 21, C.glass, false, (dx, dy, d) => d > 0.8, 4); g.line(bx - 25, by - 16, bx - 17, by - 27, C.white, 5); g.line(bx - 23, by - 13, bx - 13, by - 27, C.white, 5); }); }
  else { g.push(bx + 17, by - 20, de * 1.25); part(g, () => { g.ell(-24, 3, 25, 19, C.glass, false, (dx, dy, d) => d > 0.72 && dy < 0.25, 4); }); g.pop(); }
  part(g, () => { g.poly([[bx - 36, by + 3], [bx + 21, by - 1], [bx + 20, by + 12], [bx - 33, by + 14]], C.blue, 4); g.rect(bx - 27, by + 5, 13, 6, C.dark, 1); g.rect(bx - 25, by + 6 + (talk > 0.1 ? sin(t * 22) : 0), 9, 1.4, C.glow, 5); });
  part(g, () => { const on = p2 ? sin(t * 9) > 0 : 1, c = de ? C.lime : p2 ? C.red : C.fire; g.ell(bx + 4, by + 5, 3.4, 3.4, c, false, null, on ? 5 : 1); g.ell(bx + 14, by + 4, 3.4, 3.4, c, false, null, on ? 4 : 1); });
  // antenn med lampa
  part(g, () => { g.line(bx + 20, by - 23, bx + 23, by - 44, C.steelD, 3); g.ell(bx + 23, by - 46, 3.2, 3.2, de ? C.lime : C.red, false, null, sin(t * 5) > 0 ? 5 : 3); });
  leg(-14, -14, up, 3); gun(6, 3, -14);
  if (!kind && a > 0.58) part(g, () => { const u = seg(a, 0.58, 1); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) g.ell(-14 + q * (22 + u * (16 + i * 11)), -3 - bump(u) * (7 + i * 6), 5 * (1 - u) + 1, 4 * (1 - u) + 1, C.smoke, false, null, 5); }, FLAT);
  if (kind && a > 0.35) part(g, () => { for (let i = 0; i < 4; i++) { const u = seg(a, 0.35 + i * 0.09, 0.72 + i * 0.09); if (u <= 0 || u >= 1) continue; const x = bx - 66 - u * 62, y = by + 4 + (i % 2) * 10 + u * u * 26; if (i % 2) { g.rect(x - 5, y - 5, 10, 10, C.bone, 4); g.rect(x - 2, y - 3, 4, 1.4, C.dark, 0); g.rect(x - 1, y - 3, 1.6, 6, C.dark, 0); } else { g.rect(x, y - 1, 9, 2.4, C.orange, 3); g.poly([[x, y - 4], [x, y + 5], [x - 6, y + 7], [x - 6, y - 6]], C.red, 3); } } });
}

const E = (id, name, tier, h, w, draw, extra = {}) => ({ id, name, world: 4, tier, h, w, count: 1, fly: false, draw, ...extra });
// often: hur många lotter fienden har när banan väljer fiender (rules.js buildRun). Rymdmonstren syns oftare än de gamla lavafienderna.
export const ROSTER_SPACE = [
  E('skitter', 'Skitter', 1, 19, 30, skitter, { count: 5, often: 3 }), E('buzzbot', 'Buzzbot', 1, 34, 22, buzzbot, { count: 3, fly: true, often: 3 }), E('popper', 'Popper', 1, 32, 32, popper, { often: 3 }),
  E('hissfin', 'Hissfin', 2, 62, 46, hissfin, { often: 3 }), E('tintrooper', 'Tin Trooper', 2, 35, 32, trooper, { count: 3, often: 3 }), E('skyray', 'Skyray', 2, 60, 58, skyray, { fly: true, often: 3 }),
  E('lumen', 'Lumen', 3, 70, 48, lumen, { often: 3 }), E('thumper', 'Thumper', 3, 60, 66, thumper, { often: 3 }), E('tuskhulk', 'Tuskhulk', 3, 68, 100, tuskhulk, { often: 3 }),
];
export const STOMPER = E('stomper', 'The Iron Stomper', 'boss', 150, 125, stomper, { attacks: ['Stomp', 'Plunger storm'], mapName: 'The Iron Stomper' });
