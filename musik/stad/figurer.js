// Figurerna som följer med genom berättelsen i värld 6 till 10 (docs/musik/berattelse.md). (0, 0) är marken mitt under, alla tittar åt VÄNSTER.
//   Pip    en liten speldosa som har glömt sin låt. sken = hur många av låtens fem bitar som lyser (0 till 5)
//   Alma   fyrvaktare i Sjunkstaden, spelar dragspel      Ulv   bodde i Frostriket och satt fast i isen, spelar horn
//   Kaja   ett litet skogsväsen, grön med löv på huvudet, bor i trädkojan i Rotdjungeln och spelar trummor
//   Tagg   kejsarens jägare med mask och yxgitarr. Boss i mitten av värld 7, och i värld 9 som docka i trådar. Utan mask: ett barn, och en vän.
import { ramp as R } from '../../pixel.js';
import { C, P, clamp, bump, strike, blink, hash, glow, halo, teeth, tube, FLAT } from './monster.js';
const { sin, cos, PI, max, min, floor, abs } = Math;
const MASS = R('#d89a34'), MASSD = R('#8a5a24'), TRA = R('#9a5a34'), SKINN = R('#f0bd93'), SKINN2 = R('#9ad07a'), GUL = R('#f2c02e'), BLA = R('#2f6ab0'), ULL = R('#e8ecf4'), PALS = R('#8a6a4a'), SKAGG = R('#c8d0dc'), GRON = R('#4fae4a'), HAR = R('#2c2030');
const SVART = R('#2a2636'), PLAT = R('#5a5870'), ROD = R('#d8303a'), RODD = R('#8a1a2c'), HORN = R('#f1e6c8'), VITT = R('#f4f0ff'), TRAD = R('#d8c8ff'), LILA = R('#a86bff');
export const BITAR = ['#ffd84a', '#4ff0ff', '#a8ff5e', '#ff6aa8', '#ff9a3e'];
const BIT = BITAR.map((c) => R(c));
const oga = (g, x, y, r, sh) => { if (sh) g.rect(x - r, y, r * 2, 1, C.ink, 0); else { g.ell(x, y, r * 0.8, r, C.ink, false, null, 0); g.dot(x - r * 0.6, y - r * 0.7, C.white, 5); } };

// ---------- En bit av den första låten: en skärva av ljus med en not i ----------
export function lat(g, x, y, i = 0, t = 0, k = 1) {
  const rp = BIT[i % 5]; g.push(x, y + sin(t * 2.4 + i) * 1.5, sin(t * 1.3 + i) * 0.12, k); halo(g, 0, 0, 13, rp, 0.9); g.begin(); g.poly([[-6, -3], [-1, -10], [6, -5], [5, 5], [-1, 10], [-6, 4]], rp, 3); g.poly([[-6, -3], [-1, -10], [0, -1]], rp, 5); g.poly([[-1, -10], [6, -5], [0, -1]], rp, 4); g.end();
  g.begin(); g.ell(-1.4, 3.4, 2.2, 1.7, C.ink, false, null, 0); g.rect(0, -4.6, 1, 8, C.ink, 0); g.rect(0, -4.6, 3.4, 1.4, C.ink, 0); g.end(FLAT); g.pop();
}
// ---------- Pip ----------
export function pip(g, t, pose = {}) {
  const { hu } = P(pose), sken = pose.sken ?? 0, glad = pose.glad ?? sken > 0, b = abs(sin(t * (glad ? 5 : 2))) * (glad ? 2.4 : 0.8), ledsen = !glad; g.push(hu * 2, 0, sin(t * 2.2) * 0.04 * (glad ? 2 : 1));
  g.begin(); g.thick(-4, -6, -5, -1, 2.4, MASSD, 3); g.thick(5, -6, 5, -1, 2.4, MASSD, 2); g.ell(-6, -1, 3.4, 1.8, MASSD); g.ell(4.4, -1, 3.4, 1.8, MASSD); g.end();
  g.push(0, -b); const v = pose.vev ?? t * (glad ? 5 : 0.6); g.begin(); g.thick(9, -14, 13, -14, 1.8, C.steelD, 3); g.thick(13, -14, 13 + sin(v) * 2, -14 - cos(v) * 6, 1.8, C.steel, 3); g.ell(13 + sin(v) * 2, -14 - cos(v) * 6, 2, 2, ROD, true); g.end();
  g.begin(); g.thick(3, -22, 7, -30, 2.2, MASSD, 3); g.poly([[4, -28], [8, -27], [17, -34], [14, -42], [6, -40]], MASS, 3); g.ell(15, -38, 2.6, 5, MASSD, false, null, 2); g.end();       // tratten
  g.begin(); g.poly([[-10, -7], [10, -7], [9, -22], [-9, -22]], TRA, 3); g.poly([[-11, -21], [11, -21], [8, -26], [-8, -26]], MASS, 4); g.rect(-11, -8.4, 22, 2.6, MASS, 3); g.end();
  g.begin(); for (let i = 0; i < 5; i++) { const on = i < sken; g.ell(-6.4 + i * 3.4, -10.4, 1.3, 1.3, on ? BIT[i] : SVART, false, null, on ? 4 + (sin(t * 4 + i) > 0 ? 1 : 0) : 2); } g.end(FLAT);
  g.begin(); g.ell(-3, -17, 5.4, 5.2, MASSD); g.end(); g.begin(); g.ell(-3.4, -17, 4.2, 4, C.white, false, null, 5); if (blink(t, 3) || hu > 0.4) { g.rect(-7.4, -18, 8, 1.8, TRA, 3); } else { g.ell(-4.6, -16.8 + (ledsen ? 0.8 : 0), 2, 2.4, C.ink, false, null, 0); g.dot(-5.6, -18.4, C.white, 5); if (ledsen) g.poly([[-8, -21.6], [1.4, -21.6], [1.4, -18.4]], TRA, 3); } g.end(FLAT);
  if (glad) { g.begin(); g.ell(5, -16, 1.8, 1.2, ROD, false, null, 4); g.end(FLAT); } g.pop(); g.pop();
}
// Huvudet som Alma, Ulv, Kaja och Tagg delar: ansikte med öga, näsa och mun. mun = 0 till 1.
const ansikte = (g, x, y, r, hud, t, s, mun = 0, glad = true) => { g.begin(); g.ell(x, y, r, r * 1.04, hud); g.end(); g.begin(); g.ell(x - r * 0.98, y + r * 0.12, r * 0.2, r * 0.18, hud, false, null, 3); oga(g, x - r * 0.62, y - r * 0.08, r * 0.2, blink(t, s)); oga(g, x + r * 0.1, y - r * 0.08, r * 0.2, blink(t, s)); g.ell(x - r * 0.36, y + r * 0.42, r * 0.28, 0.6 + mun * r * 0.26, C.ink, false, null, mun > 0.2 ? 1 : 0); if (glad) { g.dot(x + r * 0.34, y + r * 0.3, ROD, 5); g.dot(x - r * 0.88, y + r * 0.3, ROD, 5); } g.end(FLAT); };
// ---------- Alma: gul sydväst, blå tröja, dragspel ----------
export function alma(g, t, pose = {}) {
  const s = pose.spelar ? sin(t * 3.4) : 0.3, b = sin(t * 2.2) * 0.8; g.push(0, 0);
  g.begin(); g.thick(-4, -20, -5, -4, 5, BLA, 2); g.thick(5, -20, 6, -4, 5, BLA, 2); g.poly([[-11, 0], [-1, 0], [-1, -7], [-8, -7]], GUL, 3); g.poly([[1, 0], [11, 0], [10, -7], [2, -7]], GUL, 2); g.end();
  g.begin(); g.poly([[-12, -16], [12, -16], [9, -40 + b], [-8, -40 + b]], GUL, 3); g.poly([[4, -16], [12, -16], [9, -40 + b], [4, -40 + b]], GUL, 2); g.end();
  const w = 9 + s * 4; g.begin(); g.thick(8, -36 + b, -2 + w * 0.6, -26 + b, 4.6, GUL, 2); g.end(); g.begin(); for (let i = 0; i < 7; i++) { const x = -6 + (i / 6 - 0.5) * w * 2; g.rect(x - 1.6, -33 + b, 3.4, 14, i % 2 ? RODD : ROD, 3); } g.rect(-6 - w - 4, -34 + b, 5, 16, SVART, 3); g.rect(-6 + w, -34 + b, 5, 16, SVART, 3); g.end(); g.begin(); for (let i = 0; i < 4; i++) { g.rect(-6 - w - 2.6, -32 + b + i * 3.4, 2, 1.4, C.white, 5); } g.end(FLAT);
  g.begin(); g.thick(-9, -36 + b, -6 - w, -25 + b, 4.6, GUL, 3); g.ell(-6 - w, -25 + b, 2.6, 2.6, SKINN); g.ell(-4 + w, -25 + b, 2.6, 2.6, SKINN); g.end();
  ansikte(g, -1, -49 + b, 9.4, SKINN, t, 1, pose.spelar ? 0.6 + s * 0.4 : 0.2); g.begin(); g.poly([[8, -46 + b], [12, -30 + b], [8, -28 + b], [5, -40 + b]], R('#d8703a'), 3); g.poly([[-14, -52 + b], [11, -53 + b], [14, -47 + b], [9, -50 + b], [-11, -50 + b]], GUL, 4); g.ell(0, -55 + b, 9.6, 6.6, GUL); g.rect(-9, -53.4 + b, 18, 1.8, BLA, 3); g.end(); g.pop();
}
// ---------- Ulv: stor, skäggig, päls och ett krökt horn ----------
export function ulv(g, t, pose = {}) {
  const sp = pose.spelar ? 1 : 0, b = sin(t * 1.6) * 1; g.push(0, 0);
  g.begin(); g.thick(-7, -22, -8, -4, 8, PALS, 1); g.thick(8, -22, 9, -4, 8, PALS, 1); g.poly([[-17, 0], [-3, 0], [-3, -8], [-13, -8]], TRA, 3); g.poly([[3, 0], [17, 0], [15, -8], [4, -8]], TRA, 2); g.end();
  g.begin(); g.poly([[-19, -16], [19, -16], [17, -46 + b], [10, -56 + b], [-12, -56 + b], [-17, -46 + b]], PALS, 3); g.poly([[7, -16], [19, -16], [17, -46 + b], [10, -56 + b]], PALS, 2); for (let i = 0; i < 9; i++) g.poly([[-19 + i * 4.4, -17], [-15 + i * 4.4, -17], [-17 + i * 4.4, -12]], ULL, 3 + i % 2); g.rect(-18, -30, 36, 4, TRA, 2); g.ell(-4, -28, 3.4, 3.2, MASS, true); g.end();
  g.begin(); for (let i = 0; i < 8; i++) g.ell(-15 + i * 4.4, -55 + b + abs(i - 3.5) * 0.7, 4, 4, ULL, true); g.end();
  ansikte(g, -2, -68 + b, 11, SKINN, t, 2, 0); g.begin(); g.poly([[-13, -66 + b], [-9, -62 + b], [2, -62 + b], [9, -68 + b], [9, -56 + b], [2, -46 + b], [-6, -44 + b], [-13, -54 + b]], SKAGG, 4); g.poly([[-6, -44 + b], [2, -46 + b], [9, -56 + b], [2, -56 + b]], SKAGG, 3); g.ell(-6, -62 + b, 5, 1.8, SKAGG, false, null, 5); g.end();
  g.begin(); g.ell(1, -78 + b, 12.6, 7.6, PALS); g.rect(-12, -76 + b, 25, 4, ULL, 4); g.poly([[4, -83 + b], [13, -92 + b], [13, -80 + b]], PALS, 3); g.poly([[-9, -82 + b], [-10, -92 + b], [-2, -84 + b]], PALS, 4); g.end();
  const hx = -20, hy = -58 + b; g.begin(); tube(g, sp ? [-12, -62 + b] : [-14, -40], sp ? [-28, -44 + b] : [-30, -26], sp ? [-36, -72 + b] : [-34, -56], 1.8, 6.4, HORN, 12); g.ell(sp ? -36 : -34, sp ? -75 + b : -59, 7, 3, MASS, false, null, 4); g.end(); g.begin(); g.thick(-15, -48 + b, hx, sp ? hy + 6 : -38, 7, PALS, 3); g.ell(hx - 1, sp ? hy + 6 : -37, 3.8, 3.8, SKINN); g.end(); g.pop();
}
// ---------- Kaja: håret är löv, trummor på höften ----------
export function kaja(g, t, pose = {}) {
  const sp = pose.spelar ? 1 : 0, s = sin(t * 9), b = abs(sin(t * (sp ? 4.5 : 2))) * (sp ? 2 : 0.8), ORA = R('#e8783a'); g.push(0, -b);
  g.begin(); g.thick(-4, -18, -6, -2 + b, 4.4, SKINN2, 2); g.thick(4, -18, 6, -2 + b, 4.4, SKINN2, 2); g.ell(-7, -1 + b, 4, 2, TRA); g.ell(5.4, -1 + b, 4, 2, TRA); g.end();
  g.begin(); g.poly([[-9, -13], [10, -13], [7, -34], [-6, -34]], ORA, 3); g.poly([[3, -13], [10, -13], [7, -34], [3, -34]], ORA, 2); for (let i = 0; i < 5; i++) g.poly([[-9 + i * 4, -14], [-5 + i * 4, -14], [-7 + i * 4, -9]], GRON, 3 + i % 2); g.end();
  g.begin(); for (const x of [-13, 1]) { g.poly([[x - 6, -20], [x + 6, -20], [x + 4.6, -8], [x - 4.6, -8]], TRA, 3); g.ell(x, -20, 6.4, 2.6, HORN, false, null, 5); g.rect(x - 5.4, -14, 11, 1.4, GUL, 3); } g.end();
  const h = (x, u) => { const y = -30 + (sp ? max(0, u) * -9 : 0); g.begin(); g.thick(x > 0 ? 6 : -6, -32, x, y + 4, 3.6, SKINN2, 3); g.end(); g.begin(); g.thick(x, y + 4, x - 6, y + 9 - (sp ? max(0, u) * 9 : 0), 1.6, TRA, 4); g.ell(x - 6, y + 9 - (sp ? max(0, u) * 9 : 0), 1.7, 1.7, ROD, true); g.end(); }; h(7, s); h(-9, -s);
  g.begin(); for (let i = 0; i < 9; i++) { const v = -0.5 + i * 0.32, L = 14 + (i % 3) * 3; g.poly([[1 + cos(v) * 5, -46 - sin(v) * 4], [1 + cos(v + 0.3) * L, -46 - sin(v + 0.3) * L + sin(t * 2 + i)], [1 + cos(v + 0.85) * 7, -46 - sin(v + 0.85) * 6]], GRON, 2 + i % 3); } g.end();
  ansikte(g, -1, -43, 8.8, SKINN2, t, 4, 0.3 + sp * 0.5); g.begin(); g.poly([[-9, -48], [8, -49], [9, -46], [-9, -45]], GUL, 4); g.ell(5, -51, 3, 3, ROD, true); g.dot(5, -51, GUL, 5); g.end(); g.pop();
}
// ---------- Tagg ----------
// o: { mask (true), tradar (docka i Direktörens trådar) }. Yxan: en gitarr där kroppen är två blad.
function yxa(g, x, y, v, het = 0) {
  g.push(x, y, v); if (het > 0.1) halo(g, 0, -42, 20 * het, ROD, 0.8); g.begin(); g.thick(0, 16, 0, -30, 3.4, TRA, 3); g.poly([[-3, 14], [3, 14], [4, 22], [-1, 25], [-4, 20]], SVART, 3); g.end();
  g.begin(); g.poly([[-4, -28], [-13, -24], [-22, -32], [-25, -44], [-20, -57], [-12, -50], [-5, -52]], ROD, 3); g.poly([[-13, -24], [-22, -32], [-25, -44], [-20, -57], [-19, -44]], VITT, 4); g.poly([[4, -28], [12, -25], [20, -33], [22, -44], [18, -55], [11, -49], [5, -52]], ROD, 2); g.poly([[12, -25], [20, -33], [22, -44], [18, -55], [17, -43]], VITT, 3); g.rect(-5, -54, 10, 27, SVART, 3); g.end();
  g.begin(); g.rect(-3.4, -48, 7, 3, C.steel, 4); g.rect(-3.4, -38, 7, 3, C.steel, 4); for (const q of [-1.6, 0, 1.6]) g.line(q, -52, q, 14, HORN, 5); g.end(FLAT); g.pop();
}
export function tagg(g, t, pose = {}, o = {}) {
  const { a, hu } = P(pose), docka = !!o.tradar, mask = o.mask !== false, A = strike(a), bl = bump(a), ryck = docka ? (hash(floor(t * 5)) - 0.5) * 3 : 0, b = docka ? sin(t * 3) * 3 - 4 : sin(t * 2.4) * 1, lut = -max(0, A) * 0.2 + max(0, -A) * 0.12 + hu * 0.22 + ryck * 0.02; g.push(-max(0, A) * 15 + hu * 5, docka ? b * 0.5 - 3 : 0, 0);
  // trådarna, längst bak
  const sv = o.slapp ? 1 : 0, hand = [-19 - max(0, A) * 8, -52 + (A < 0 ? A * 16 : A * 12)];
  if (docka && !sv) { g.begin(); for (const [x, y] of [[-3, -98], [hand[0], hand[1]], [18, -44], [-10, -14], [12, -12]]) g.thick(x + (x > 0 ? 6 : -4), -190, x, y, 0.9, TRAD, 4); g.end(FLAT); }
  const yx = () => { if (o.utan) return; const v = docka ? 0.5 + sin(t * 2) * 0.25 : 1.02 + sin(t * 2.4) * 0.04, w = A >= 0 ? v + (-1.95 - v) * A : v - A * 0.9; yxa(g, hand[0], hand[1], a > 0 ? w : v, bl); };
  g.push(0, 0, lut * 0.5); if (A <= 0) yx();                                                 // i vila ligger yxan över axeln, bakom huvudet
  // halsduken: två långa remsor bakåt
  g.begin(); for (const [k, L] of [[0, 46], [1, 36]]) { const p = []; for (let i = 0; i <= 7; i++) { const u = i / 7; p.push([8 + u * L, -66 + k * 5 + u * 12 + sin(t * 5 - u * 5 + k) * 5 * u]); } for (let i = 0; i < 7; i++) g.thick(...p[i], ...p[i + 1], 6.4 - i * 0.5, k ? RODD : ROD, 3 - (i % 2)); } g.end();
  g.begin(); g.thick(7, -36, 11, -18, 8, SVART, 2); g.thick(11, -18, 11, -4, 7, SVART, 2); g.poly([[3, 0], [18, 0], [16, -9], [7, -9]], PLAT, 2); g.thick(-6, -36, -10, -18, 8.4, SVART, 3); g.thick(-10, -18, -9, -4, 7.4, SVART, 3); g.poly([[-20, 0], [-4, 0], [-5, -9], [-14, -10]], PLAT, 3); g.poly([[-15, -20], [-10, -29], [-5, -19]], PLAT, 4); g.poly([[7, -20], [12, -28], [16, -19]], PLAT, 3); g.end();
  g.begin(); g.thick(12, -60, 19, -46, 6.4, SVART, 2); g.end();
  g.begin(); g.poly([[-13, -34], [12, -34], [15, -62], [8, -67], [-10, -67], [-16, -60]], SVART, 3); g.poly([[4, -34], [12, -34], [15, -62], [8, -67]], SVART, 2); g.poly([[-13, -62], [-1, -64], [-2, -46], [-10, -48]], PLAT, 3); g.poly([[1, -64], [11, -62], [8, -47], [1, -46]], PLAT, 2); g.rect(-13, -38, 26, 4.4, RODD, 3); g.poly([[-5, -41], [2, -41], [-1.4, -32]], MASS, 4); g.end();
  g.begin(); for (const [x, y, d, l] of [[13, -66, 1, 3], [16, -61, 1, 2]]) g.poly([[x - 5, y + 5], [x + d * 13, y - 8], [x + 4, y + 8]], PLAT, l); g.end();
  // huvudet
  g.push(-2, -78 + (docka ? sin(t * 2.1) * 1.5 : 0), docka ? sin(t * 1.7) * 0.2 : 0); g.begin(); for (let i = 0; i < 8; i++) { const v = -0.35 + i * 0.36, L = 20 + (i % 3) * 5; g.poly([[1 + cos(v) * 8, -sin(v) * 8], [2 + cos(v + 0.2) * L, -2 - sin(v + 0.2) * L + sin(t * 3 + i) * 0.8], [1 + cos(v + 0.75) * 9, -sin(v + 0.75) * 9]], VITT, 3 + i % 3); } g.end();
  if (mask) {
    g.begin(); g.poly([[-13, -8], [-9, -13], [7, -13], [11, -5], [10, 6], [1, 13], [-7, 13], [-13, 5]], ROD, 3); g.poly([[3, -13], [7, -13], [11, -5], [10, 6], [1, 13], [4, 0]], ROD, 2); g.poly([[-11, -10], [-22, -18], [-24, -31], [-14, -22], [-5, -13]], HORN, 4); g.poly([[5, -12], [15, -21], [17, -33], [8, -23], [-1, -13]], HORN, 3); g.poly([[-13, -4], [-5, 0], [4, -4], [4, -8], [-5, -4], [-13, -8]], RODD, 2); g.end();
    g.begin(); const col = docka ? LILA : C.amber; glow(g, -8, 0.4, 3.4, 2.6 + bl, col, hu > 0.4); glow(g, 2, 0.4, 3.2, 2.6 + bl, col, hu > 0.4); g.poly([[-13, -4.4], [-4, 0.4], [-4, -3.4]], RODD, 1); g.poly([[7, -4], [-1.4, 0.4], [-1.4, -3.4]], RODD, 1); const m = 2 + bl * 3.4; g.poly([[-11, 5], [6, 5], [3, 6 + m], [-7, 6 + m]], C.ink, 0); teeth(g, -10, 5, 5, 5, 6, 3.4); if (o.sprucken) { g.line(-3, -13, 0, -5, C.ink, 0); g.line(0, -5, -3, 0, C.ink, 0); g.line(-3, 0, 2, 8, C.ink, 0); } g.end(FLAT);
  } else { ansikte(g, -1, 1, 11, SKINN, t, 5, 0.3); g.begin(); for (const [x, y] of [[-9, 4], [-6.4, 5], [3, 4.6]]) g.dot(x, y, R('#c87a4a'), 3); g.poly([[-13, -4], [-9, -13], [6, -13], [10, -3], [4, -7], [1, -3], [-3, -8], [-6, -3], [-9, -7]], VITT, 4); g.end(); }
  g.pop();
  // yxan och främre armen
  if (A > 0) yx();
  g.begin(); g.thick(-13, -60, (hand[0] - 13) / 2 - 4, (hand[1] - 60) / 2 + 6, 7, SVART, 3); g.thick((hand[0] - 13) / 2 - 4, (hand[1] - 60) / 2 + 6, hand[0], hand[1], 6.4, SVART, 4); g.ell(hand[0], hand[1], 4.4, 4.2, PLAT); g.poly([[-9, -66], [-26, -73], [-19, -57]], PLAT, 4); g.poly([[-9, -62], [-23, -62], [-14, -53]], PLAT, 3); g.end();
  g.begin(); g.poly([[-13, -68], [9, -68], [12, -62], [-1, -59], [-15, -62]], ROD, 3); g.end(); g.pop();
  if (a > 0.5 && a < 0.95) { const u = (a - 0.5) / 0.45; g.begin(); for (let i = 0; i < 3; i++) { const r = 26 + u * 34 + i * 6; for (let j = 0; j < 12; j++) { const w = PI * (0.62 + j / 12 * 0.62); if (hash(j, i) > u * 0.8) g.rect(-22 + cos(w) * r, -30 - sin(w) * r * 0.8 + 6, 5 * (1 - u) + 1.4, 2, docka ? LILA : [ROD, C.amber, VITT][i], 5); } } g.end(FLAT); }
  g.pop();
}
const taggTradar = (g, t, pose) => tagg(g, t, pose, { tradar: true, sprucken: true });
export const FIGURFOES = {
  tagg: { id: 'mitt-tagg', name: 'f_tagg', world: 50, tier: 'boss', h: 112, w: 84, count: 1, fly: false, draw: (g, t, pose) => tagg(g, t, pose) },
  taggdocka: { id: 'mitt-taggdocka', name: 'f_taggdocka', world: 50, tier: 'boss', h: 116, w: 84, count: 1, fly: false, draw: taggTradar },
};
export const VANNER = { pip, alma, ulv, kaja, tagg: (g, t, pose = {}) => tagg(g, t, pose, { mask: false, utan: pose.utan }) };
