// Instrumenten i musikspelet, som köps i butik precis som vapnen i det engelska spelet. Kläderna finns i clothes.js och
// det som instrumentet spelar fram (krafterna) i spells.js: de tre är skilda åt och kan kombineras fritt.
// Ritas med spelets pixelmotor och spelets hjälte. Inget under game/ ändras: gitarren ritas i bältets lager (BELT är
// exporterat, ligger framför magen men bakom huvudet och den närmaste armen), resten ritas ovanpå hjälten.
// Tio steg som i det engelska spelet (samma mat-id, så pris och styrka kan räknas likadant), men i en egen dimension:
// från skrot och tejp till ljusrör, blixtar och stjärnor. Formen byts i varje steg, inte bara färgen.
import { ramp as R } from '../../pixel.js';
import { drawHero, heroPose, BELT, HANDS } from '../../hero.js';

export const TIERS = [
  { mat: 'tra', name: 'Skrot', hex: '#b48a58', glow: '#cdbb9a' },
  { mat: 'jarn', name: 'Garage', hex: '#d8372f', glow: '#f07800' },
  { mat: 'stal', name: 'Krom', hex: '#b9c8da', glow: '#0a94e8' },
  { mat: 'guld', name: 'Guld', hex: '#f0ae2c', glow: '#e8a800' },
  { mat: 'smaragd', name: 'Neon', hex: '#2a2640', glow: '#00cc70' },
  { mat: 'is', name: 'Blixt', hex: '#2f7fe8', glow: '#0cc0e0' },
  { mat: 'eld', name: 'Lava', hex: '#5a2a2e', glow: '#f04a00' },
  { mat: 'skugg', name: 'Svart hål', hex: '#4b2f96', glow: '#9a2cf0' },
  { mat: 'kristall', name: 'Prisma', hex: '#f08ae0', glow: '#f050d0' },
  { mat: 'stjarn', name: 'Supernova', hex: '#fff0b8', glow: '#f0a000' },
];
export const tierOf = (it) => Math.max(0, TIERS.findIndex((x) => x.mat === it.mat));
export const make = (type, ti) => ({ id: `musik.${type}.${TIERS[ti].mat}`, slot: 'weapon', type, mat: TIERS[ti].mat, hex: TIERS[ti].hex, name: TIERS[ti].name });

const C = { dark: R('#232038'), black: R('#15131f'), white: R('#ffffff'), bone: R('#f1e6cc'), tape: R('#c9ced6'), wood: R('#8f6238'), wood2: R('#c79a62'), maple: R('#e2b56c'), red: R('#d8372f'), orange: R('#ff8a2a'), green: R('#3f9d57'),
  chrome: R('#b9c8da'), gold: R('#f0ae2c'), brass: R('#d9a441'), lava: R('#f04a00'), hot: R('#ffc81e'), cyan: R('#12c0e8'), vio: R('#9a2cf0'), void: R('#120c22'), pink: R('#ff8fe6'), mint: R('#8dffcf'), sky: R('#8fb8ff'), smoke: R('#8d8799') };
const RAIN = ['#f01e3c', '#f08a00', '#f0d000', '#00cc60', '#1090f0', '#9a2cf0'].map((h) => R(h));
const K = [0.66, 0.74, 0.84, 0.94, 1, 1.03, 1.06, 1.09, 1.12, 1.16];     // de första stegen är små och ser billiga ut, sedan växer det
const { sin, cos, PI, floor, abs, min, max } = Math;
const lerp = (a, b, u) => a + (b - a) * u, ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2), clamp = (v) => max(0, min(1, v));
const FLAT = { outline: false, edge: false };
const beat = (t, n = 2) => (t * n) % 1;                                   // 0 till 1, två slag i sekunden
const hash = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };

// Ett ljusrör: färgad kant och vit kärna.
function tube(g, P, rp, w = 0.8, on = 1) {
  g.begin(); for (let i = 0; i + 1 < P.length; i++) g.thick(...P[i], ...P[i + 1], w * 2, rp, on ? 4 : 2); g.end(FLAT);
  if (on) { g.begin(); for (let i = 0; i + 1 < P.length; i++) g.thick(...P[i], ...P[i + 1], w * 0.8, C.white, 5); g.end(FLAT); }
}
// En blixt mellan två punkter som byter form tolv gånger i sekunden.
function arc(g, a, b, rp, t, seed = 0, amp = 2.2, n = 5) {
  const P = [a], f = floor(t * 12) + seed * 17, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < n; i++) { const u = i / n, o = (hash(f * 7 + i) - 0.5) * 2 * amp; P.push([a[0] + dx * u - dy / d * o, a[1] + dy * u + dx / d * o]); }
  P.push(b); tube(g, P, rp, 0.55);
}
const star = (g, x, y, r, rp, lv = 5, n = 5, a0 = -PI / 2) => { const P = []; for (let i = 0; i < n * 2; i++) { const a = a0 + i * PI / n, q = i % 2 ? r * 0.45 : r; P.push([x + cos(a) * q, y + sin(a) * q]); } g.poly(P, rp, lv); };
const flame = (g, x, y, a, L, t, seed) => { const k = 0.8 + 0.35 * sin(t * 17 + seed * 2.1), l = L * k; g.push(x, y, a); g.begin(); g.poly([[-1.9, 0], [1.9, 0], [1, -l * 0.55], [0, -l], [-1, -l * 0.5]], C.lava, 3); g.poly([[-1, 0], [1, 0], [0, -l * 0.6]], C.hot, 5); g.end(FLAT); g.pop(); };

// =====================================================================================================================
// GITARREN. Origo där plektrumhanden slår an, halsen rakt upp (minus y). En egen kropp för varje steg.
// =====================================================================================================================
const NECK = -25;                                                         // översadeln
function strings(g, n, rp, t, hit, y1 = 7.5, y0 = NECK) {
  g.begin(); const w = 0.32;
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.62, v = hit * 0.75 * sin(t * 90 + i * 2); g.thick(x, y1, x + v, (y0 + y1) / 2 + 4, w, rp, 5); g.thick(x + v, (y0 + y1) / 2 + 4, x, y0, w, rp, 5); }
  g.end(FLAT);
}
function neck(g, rp, lv, w = 1.45) { g.poly([[-w, -4], [w, -4], [w * 0.85, NECK], [-w * 0.85, NECK]], rp, lv); }
const frets = (g, rp, lv = 5) => { for (let y = -8; y > NECK; y -= 3) g.rect(-1.3, y, 2.6, 0.45, rp, lv); };
const pickup = (g, y, rp = C.black, w = 2.6) => { g.rect(-w, y, w * 2, 1.7, rp, 1); for (let i = -2; i <= 2; i++) g.dot(i * 0.8 - 0.2, y + 0.55, C.chrome, 5); };
const GUITAR = [
  // Skrot: en låda av bräder, ett kvastskaft, två strängar, tejp och en konservburk som ljudhål.
  (g, m, t, hit) => {
    g.begin(); g.poly([[-1.2, 0], [1.2, 0], [0.7, -23], [-1.5, -23]], C.wood, 3); g.end();
    g.begin(); g.poly([[-6, -5], [5.6, -5.6], [6.4, 9], [-5.6, 9.6]], m, 3); g.line(-6, 0, 5.8, -0.6, m, 1); g.line(-5.8, 5, 6, 4.4, m, 1); for (const [x, y] of [[-5, -4], [4.4, -4.6], [-4.8, 7.6], [5, 7]]) g.dot(x, y, C.dark, 1); g.end();
    g.begin(); g.ell(0.2, 1, 3, 3, C.chrome, false, null, 3); g.ell(0.2, 1, 2.1, 2.1, C.black, false, null, 0); g.rect(-2.6, 6.4, 5.4, 1.2, C.wood, 1); g.end();
    g.begin(); g.poly([[-2.4, -8.4], [2.4, -9.2], [2.4, -6.6], [-2.4, -5.8]], C.tape, 4); g.line(-2.2, -7.2, 2, -7.9, C.tape, 2); g.push(-3.6, 5.8, 0.6); g.rect(-3, -1, 6, 2, C.tape, 4); g.pop(); g.end();
    g.begin(); g.rect(-2.4, -23.4, 1.6, 0.8, C.chrome, 3); g.rect(0.6, -21.4, 1.8, 0.8, C.chrome, 4); g.end();                                       // två krokiga spikar
    strings(g, 2, C.bone, t, hit, 6.4, -22);
  },
  // Garage: den första riktiga elgitarren. Röd lack, vit platta, ett blixtmärke och en repa.
  (g, m, t, hit) => {
    g.begin(); neck(g, C.maple, 3); g.poly([[-1.6, NECK], [1.4, NECK], [2.6, -31], [0.4, -32.4], [-2.2, -30]], C.maple, 4); g.end();
    g.begin(); frets(g, C.wood, 1); for (let i = 0; i < 3; i++) { g.ell(-2.8, -26.6 - i * 1.9, 0.9, 0.8, C.chrome); } g.end(FLAT);
    g.begin(); g.poly([[-3, -5], [-5.2, -9], [-7.4, -7.6], [-6.4, -2], [-7.8, 4], [-6, 9.6], [0, 11.2], [6.2, 9.4], [8, 4], [6.2, -1.6], [7, -6], [5, -8.4], [2.4, -5]], m, 3); g.poly([[-7, 4], [-5.4, 8.8], [-2, 10], [-5, 5], [-5.6, -1]], m, 5); g.end();
    g.begin(); g.poly([[-2.4, -4.4], [2.4, -4.4], [5.4, -2], [5, 3], [2.4, 7], [-2, 5.6]], C.white, 4); g.end();
    g.begin(); pickup(g, -1.6); pickup(g, 3.2); g.rect(-2.4, 7, 4.8, 1.5, C.chrome, 4); g.ell(5, 6.2, 1, 1, C.black); g.ell(3.4, 8.8, 1, 1, C.black); g.poly([[-6, 0.6], [-3.8, 0], [-4.4, 2], [-3.2, 2], [-5.6, 5], [-5, 2.6], [-6.2, 2.8]], C.hot, 5); g.end(FLAT);
    strings(g, 5, C.bone, t, hit);
  },
  // Krom: två spetsiga horn, speglande plåt och blå lampor längs halsen.
  (g, m, t, hit) => {
    g.begin(); neck(g, C.dark, 2); g.poly([[-1.8, NECK], [1.6, NECK], [3.4, -30], [0, -33], [-1.2, -30]], m, 4); g.end();
    g.begin(); g.poly([[-2.4, -4], [-6, -11.6], [-8, -10], [-6.2, -2], [-8.4, 4.4], [-6, 10], [0, 11.4], [6, 10], [8.4, 4.4], [6.2, -1.4], [7.2, -9], [5.4, -10.4], [2.4, -4]], m, 3); g.poly([[-7.4, 3], [-5.2, -2], [-6.4, -9.6], [-4, -5], [-2, 1], [-5.4, 8]], m, 5); g.poly([[2, 10.6], [6, 9.2], [7.8, 4.4], [5.6, 2]], m, 2); g.end();
    g.begin(); g.poly([[-2.8, -4], [2.8, -4], [3.6, 7], [-3.6, 7]], C.dark, 2); pickup(g, -2.4, C.chrome); pickup(g, 2.6, C.chrome); g.rect(-2.6, 7, 5.2, 1.6, C.chrome, 5); g.end(FLAT);
    g.begin(); for (let i = 0; i < 6; i++) { const on = floor(t * 8) % 6 === i || hit > 0.4; g.ell(0, -8.4 - i * 2.9, 0.9, 0.9, C.cyan, false, null, on ? 5 : 2); } g.end(FLAT);
    strings(g, 6, C.white, t, hit);
  },
  // Guld: svarta kanter, svajarm, vinge i huvudet och en högtalare i kroppen som slår i takt.
  (g, m, t, hit) => {
    const p = 1 + 0.18 * max(hit, 1 - beat(t));
    g.begin(); neck(g, C.black, 2); g.poly([[-1.6, NECK], [1.6, NECK], [5.6, -33], [1, -30.6], [-1.4, -35], [-3.8, -29]], m, 4); g.end(); g.begin(); frets(g, m, 5); g.end(FLAT);
    g.begin(); g.poly([[-2.4, -4], [-6.4, -13], [-9.4, -12], [-7, -2], [-9.4, 5], [-7, 11.6], [-2, 10], [2, 10], [7, 11.6], [9.4, 5], [6.6, -1.4], [8.4, -10], [5.8, -11], [2.4, -4]], C.black, 2); g.end();
    g.begin(); g.poly([[-2, -3], [-6.6, -10.6], [-7.8, -10.6], [-5.6, -2], [-7.8, 5], [-6, 9.4], [-2, 8.4], [2, 8.4], [6, 9.4], [7.8, 5], [5.2, -1.4], [6.8, -8.8], [2, -3]], m, 3); g.poly([[-5, -2], [-7, 4.6], [-5.6, 8.2], [-4, 3], [-3.4, -2]], m, 5); g.end();
    g.begin(); g.ell(0, 3, 4.2, 4.2, C.black, false, null, 1); g.ell(0, 3, 3.1 * p, 3.1 * p, C.dark, false, null, 3); g.ell(0, 3, 1.3 * p, 1.3 * p, m, false, null, 5); g.end();
    g.begin(); pickup(g, -3.4, C.black); g.thick(2, 9.4, 6.4, 6, 0.8, C.chrome, 5); g.end(FLAT);
    strings(g, 6, C.white, t, hit, 9);
  },
  // Neon: svart V, alla kanter är lysrör.
  (g, m, t, hit) => {
    const G = R('#00cc70'), P = R('#f01ea8'), F = R('#4a3a94'), on = hit > 0.1 || beat(t, 1.3) > 0.06;
    g.begin(); neck(g, C.black, 2); g.poly([[-1.6, NECK], [1.6, NECK], [4.4, -32], [0, -29.4], [-4.4, -32]], C.black, 3); g.end();
    g.begin(); g.poly([[-2.4, -5], [2.4, -5], [12, 13], [7.6, 14.4], [0, 5.6], [-7.6, 14.4], [-12, 13]], F, 3); g.poly([[-2.4, -5], [0, -5], [0, 5.6], [-7.6, 14.4], [-9, 13.8]], F, 2); g.end();
    tube(g, [[-2.2, -4.4], [-10.6, 12.6], [-7.8, 13], [0, 4]], G, 0.75, on); tube(g, [[2.2, -4.4], [10.6, 12.6], [7.8, 13], [0, 4]], P, 0.75, on);
    g.begin(); for (let i = 0; i < 6; i++) g.rect(-1.2, -8 - i * 3, 2.4, 0.7, (i + floor(t * 8)) % 2 ? G : P, 5); g.end(FLAT);
    tube(g, [[-3.4, -30.6], [0, -28.6], [3.4, -30.6]], P, 0.5, on);
    strings(g, 6, C.mint, t, hit, 5);
  },
  // Blixt: kroppen är en blixt, och gnistor slår mellan spetsarna.
  (g, m, t, hit) => {
    g.begin(); neck(g, C.white, 3); g.poly([[-1.6, NECK], [1.8, NECK], [5, -31], [1.6, -30.4], [3.2, -36], [-3, -29.6]], m, 4); g.end();
    g.begin(); g.poly([[-2, -5], [3.4, -6], [10.4, -12], [6.6, -2], [12.4, -2.4], [4.6, 6], [8, 6.4], [-6, 17], [-2.4, 8], [-9, 9.2], [-4.6, 1.6], [-10.6, 1]], m, 3); g.poly([[-2, -4], [2.6, -4.6], [6.6, -8], [3.6, 0], [7, 0.4], [1, 6.4], [2.6, 7.6], [-2.4, 12], [0, 5], [-5, 6.4], [-1.4, -0.6]], C.cyan, 4); g.end();
    g.begin(); pickup(g, -2.6, C.white); pickup(g, 2.4, C.white); g.end(FLAT);
    arc(g, [9.6, -11], [11.6, -2.6], C.cyan, t, 1, 2.4); arc(g, [-10, 1.2], [-8.6, 8.8], C.cyan, t, 2, 2.4); arc(g, [2.6, -35], [9.8, -11.6], C.cyan, t, 3, 3 + hit * 3, 8);
    strings(g, 6, C.white, t, hit, 6);
  },
  // Lava: svart sten med glödande sprickor, avgasrör och lågor bakåt.
  (g, m, t, hit) => {
    const v = 3.5 + 1.4 * sin(t * 5) + hit * 2;
    for (const [x, a] of [[-7, -0.5 + PI], [-2.4, -0.14 + PI], [2.4, 0.14 + PI], [7, 0.5 + PI]]) flame(g, x, 13, a, 7 + hit * 7, t, x);
    g.begin(); neck(g, C.black, 3); g.poly([[-1.6, NECK], [1.6, NECK], [6, -29], [3, -30], [3.6, -36.6], [0, -31.6], [-3.6, -36.6], [-3, -30], [-6, -29]], m, 3); g.end();
    g.begin(); for (const x of [-7, -2.4, 2.4, 7]) { g.poly([[x - 1.7, 8], [x + 1.7, 8], [x + 2.1, 13.6], [x - 2.1, 13.6]], C.chrome, x < 0 ? 4 : 2); } g.end();
    g.begin(); g.poly([[-2.4, -4], [-5, -12], [-7.4, -8.6], [-11.6, -13.6], [-9.6, -3], [-12, 3], [-9, 10.4], [0, 11.6], [9, 10.4], [12, 3], [9.6, -3], [11.6, -13.6], [7.4, -8.6], [5, -12], [2.4, -4]], m, 3); g.end();
    g.begin(); for (const P of [[[-10, -10], [-7.4, -3], [-9, 2], [-5, 5], [-6, 10]], [[10, -10], [7, -4], [9.4, 1.6], [5.4, 5.6], [6.6, 9.6]], [[-7.4, -3], [-3.6, -1]], [[7, -4], [3.6, 0]], [[-5, 5], [0, 9.6], [5.4, 5.6]]]) for (let i = 0; i + 1 < P.length; i++) { g.thick(...P[i], ...P[i + 1], 1.7, C.lava, v > 4.4 ? 4 : 3); g.thick(...P[i], ...P[i + 1], 0.7, C.hot, 4); } g.end(FLAT);
    g.begin(); pickup(g, -2.4, C.hot); pickup(g, 2.6, C.hot); g.end(FLAT);
    g.begin(); for (let i = 0; i < 6; i++) g.rect(-1.2, -8 - i * 3, 2.4, 0.8, C.lava, (i + floor(t * 7)) % 3 ? 4 : 5); for (let i = 0; i < 5; i++) { const u = (t * 0.9 + i * 0.2) % 1; g.dot(-9 + i * 4 + sin(u * 7 + i) * 2, 6 - u * 24, u < 0.5 ? C.hot : C.lava, 5); } g.end(FLAT);
    strings(g, 6, C.hot, t, hit);
  },
  // Svart hål: en halvmåne som svävar runt ett hål som suger in ljus. Halsen sitter inte ihop med kroppen.
  (g, m, t, hit) => {
    const a = t * 2.2, r = 5.4 + hit * 1.2;
    g.begin(); g.poly([[-1.5, -7], [1.5, -7], [1.2, NECK], [-1.2, NECK]], C.void, 3); g.poly([[-1.6, NECK], [1.6, NECK], [7, -35], [2, -31.4], [0, -37], [-2, -31.4], [-7, -35]], m, 4); g.end();
    g.begin(); g.ell(0, 3, 12.4, 12.4, m, false, (dx, dy) => (dx * 12.4 - 0) ** 2 + (dy * 12.4 + 3.4) ** 2 > 74, 3); g.poly([[-11.4, -1], [-15, -10], [-8, -4]], m, 5); g.poly([[11.4, -1], [15, -10], [8, -4]], m, 2); g.end();
    g.begin(); g.ell(0, 3, 11.4, 11.4, C.vio, false, (dx, dy) => { const q = (dx * 11.4) ** 2 + (dy * 11.4 + 3.4) ** 2; return q > 74 && q < 84; }, 5); g.end(FLAT);
    g.begin(); g.ell(0, 1, r + 1.6, r + 1.6, C.vio, false, (dx, dy, d2) => d2 > 0.62 && sin(Math.atan2(dy, dx) * 3 - a * 3) > -0.5, 4); g.ell(0, 1, r, r, C.void, false, null, 0); g.ell(0, 1, r + 3.6, 1.6, C.vio, false, (dx, dy) => dy > 0 || abs(dx) > 0.68, 5); g.end(FLAT);
    g.begin(); for (let i = 0; i < 9; i++) { const u = (t * 0.55 + i / 9) % 1, q = 15 * (1 - u) + 2, b = i * 2.4 + u * 7; g.dot(cos(b) * q, 1 + sin(b) * q, i % 3 ? C.vio : C.white, 5); } for (let i = 0; i < 6; i++) g.ell(0, -9 - i * 2.8, 0.8, 0.8, C.vio, false, null, (i + floor(t * 6)) % 3 ? 3 : 5); g.end(FLAT);
    strings(g, 6, C.vio, t, hit, -5);
  },
  // Prisma: slipade skärvor och en hals av ljus i regnbågens färger.
  (g, m, t, hit) => {
    const f = floor(t * 6);
    for (let i = 0; i < 6; i++) { g.begin(); g.thick((i - 2.5) * 0.62, -3, (i - 2.5) * 0.62, NECK - 2, 0.62, RAIN[(i + f) % 6], 4); g.end(FLAT); }
    g.begin(); g.poly([[0, NECK - 11], [3.8, NECK - 4], [0, NECK + 1], [-3.8, NECK - 4]], m, 3); g.poly([[0, NECK - 11], [0, NECK + 1], [-3.8, NECK - 4]], C.white, 5); g.end();
    g.begin(); for (const [P, lv, c] of [[[[-2, -5], [-7, -15.4], [-9.4, -3]], 4, m], [[[-2, -5], [-9.4, -3], [-13.6, 4], [-5, 5]], 5, m], [[[-13.6, 4], [-5, 5], [-7.4, 14]], 3, m], [[[-2, -5], [2, -5], [5, 5], [0, 12], [-5, 5]], 5, C.white], [[[-5, 5], [0, 12], [-7.4, 14]], 4, m], [[[2, -5], [7, -15.4], [9.4, -3]], 2, m], [[[2, -5], [9.4, -3], [13.6, 4], [5, 5]], 3, m], [[[13.6, 4], [5, 5], [7.4, 14]], 2, m], [[[5, 5], [0, 12], [7.4, 14]], 1, m]]) g.poly(P, c, lv); g.end();
    g.begin(); for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; g.poly([[-13 + u * 24, 6 - 14 * u], [-11.8 + u * 24, 6 - 14 * u], [-9 + u * 20, 13 - 12 * u], [-10.2 + u * 20, 13 - 12 * u]], RAIN[(i * 2 + f) % 6], 5); } g.end(FLAT);
    g.begin(); for (let i = 0; i < 4; i++) { const b = t * 1.4 + i * PI / 2, x = cos(b) * 15, y = 1 + sin(b) * 13; g.poly([[x, y - 2.4], [x + 1.3, y], [x, y + 2.4], [x - 1.3, y]], RAIN[(i + f) % 6], 5); } g.end();
    strings(g, 6, C.white, t, hit, 6);
  },
  // Supernova: en stjärna med vingar av ljus. Kärnan pulserar, planeter i omlopp.
  (g, m, t, hit) => {
    const b = 1 + 0.12 * sin(t * 6) + hit * 0.3, O = C.orange, Y = C.hot;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = 1 + 0.08 * sin(t * 5 + i), L = (19 - i * 3) * q, an = (0.5 + i * 0.42) * s; g.begin(); g.push(s * 3, 3, an); g.poly([[-1.6, 0], [1.6, 0], [0.5, -L], [-0.4, -L - 2]], i % 2 ? O : Y, i % 2 ? 4 : 5); g.pop(); g.end(); }
    g.begin(); neck(g, C.white, 4, 1.7); star(g, 0, NECK - 6, 6.4, Y, 4); star(g, 0, NECK - 6, 3.4, C.white, 5); g.end();
    g.begin(); star(g, 0, 3, 14, m, 3); g.end(); g.begin(); star(g, 0, 3, 10.4, Y, 4); g.end(FLAT);
    g.begin(); g.ell(0, 3, 4.6 * b, 4.6 * b, O, false, null, 4); g.ell(0, 3, 3.4 * b, 3.4 * b, C.white, false, null, 5); g.end(FLAT);
    g.begin(); for (let i = 0; i < 6; i++) g.poly([[-1.3, -8 - i * 2.8], [0, -9.2 - i * 2.8], [1.3, -8 - i * 2.8], [0, -6.8 - i * 2.8]], O, (i + floor(t * 9)) % 3 ? 3 : 5); g.end(FLAT);
    g.begin(); for (let i = 0; i < 3; i++) { const a = t * (1.6 + i * 0.3) + i * 2.1, x = cos(a) * (16 + i), y = 3 + sin(a) * (15 + i); g.ell(x, y, 1.7, 1.7, [C.cyan, C.pink, O][i]); } g.end();
    strings(g, 6, C.white, t, hit, 6);
  },
];

// =====================================================================================================================
// TRUMPETEN. Origo i munstycket, klockstycket rakt fram (plus x).
// =====================================================================================================================
const bell = (g, x, y, r, L, rp, lv = 3) => { g.poly([[x - L, y - 1.1], [x - L * 0.4, y - 1.8], [x - 1.2, y - r * 0.62], [x, y - r], [x, y + r], [x - 1.2, y + r * 0.62], [x - L * 0.4, y + 1.8], [x - L, y + 1.1]], rp, lv); };
const mouth = (g, x, y, r, rp, inn = C.black) => { g.ell(x, y, r * 0.36, r, rp, false, null, 5); g.ell(x + 0.2, y, r * 0.24, r * 0.76, inn, false, null, 0); };
function trumpet(g, ti, t, hit) {
  const T = TIERS[ti], m = R(T.hex), G = R(T.glow), press = (i) => (hit > 0.05 && floor(t * 11 + i * 1.7) % 3 === 0 ? 1.2 : 0);
  if (ti === 0) {                                                         // en trädgårdsslang och en tratt, ihoptejpade
    g.begin(); g.ell(9.5, 1.6, 5.2, 4.2, C.green, false, (dx, dy, d2) => d2 > 0.42, 3); g.thick(0, 0, 9, -2.2, 1.9, C.green, 4); g.thick(10, -2.2, 19, -0.4, 1.9, C.green, 3); g.end();
    g.begin(); g.poly([[17.4, -1.6], [20, -2], [25, -6.4], [26, 5.6], [20, 1.4], [17.4, 1]], C.orange, 3); g.ell(25.6, -0.4, 1.8, 6, C.orange, false, null, 5); g.ell(25.8, -0.4, 1.1, 4.6, C.black, false, null, 1); g.end();
    g.begin(); g.rect(16, -2, 3, 3.6, C.tape, 4); g.rect(17.3, -2, 0.5, 3.6, C.tape, 2); g.rect(7.8, 3.6, 3, 3.4, C.tape, 4); g.rect(-1, -1.2, 2, 2.4, C.bone, 3); g.end();
    return;
  }
  const blk = ti === 4 || ti === 6 || ti === 7, tubeC = ti === 1 ? C.brass : blk ? C.black : m, r = 5.4 + ti * 0.42, L = 25 + ti * 0.7, two = ti >= 5, three = ti >= 8, w = 1.7;
  if (three) { g.begin(); bell(g, L - 3, 6.4, r * 0.7, 13, m, 2); g.thick(9, 3, L - 14, 6.4, w, m, 2); mouth(g, L - 3, 6.4, r * 0.7, m); g.end(); }
  if (two) { g.begin(); bell(g, L - 3, -6.2, r * 0.74, 13, m, 2); g.thick(8, -1, L - 14, -6.2, w, m, 3); mouth(g, L - 3, -6.2, r * 0.74, m); g.end(); }
  g.begin(); g.thick(0, 0, L - 8, 0, w, tubeC, 4); g.ell(11.5, 2.6, 6.8, 3.4, tubeC, false, (dx, dy, d2) => d2 > 0.44, 3); g.poly([[-1.6, -1.5], [0.6, -0.8], [0.6, 0.8], [-1.6, 1.5]], C.chrome, 4); g.end();
  g.begin(); bell(g, L, 0, r, 13, ti === 1 ? C.brass : m, 3); g.poly([[L - 9, -1.4], [L - 2, -r * 0.55], [L - 1, -r * 0.8], [L - 1, -r * 0.4], [L - 8, -0.5]], ti === 1 ? C.brass : m, 5); mouth(g, L, 0, r, blk ? G : ti === 1 ? C.brass : m, ti === 7 ? C.void : C.black); g.end();
  g.begin(); for (let i = 0; i < 3; i++) { const x = 8 + i * 2.7, p = press(i); g.rect(x, -2.6, 1.9, 6.4, ti === 1 ? C.red : blk ? m : C.chrome, 3 + (i === 0 ? 1 : 0)); g.rect(x + 0.5, -4.4 + p, 0.9, 2, C.chrome, 4); g.rect(x - 0.1, -5 + p, 2.1, 0.9, ti >= 2 ? G : C.bone, 5); } g.end();
  if (ti === 1) { g.begin(); g.poly([[17.4, -1], [19, -2], [19.4, 0.4], [18, 0.6]], C.brass, 1); g.push(20.6, 1.4, -0.5); g.rect(-1.6, -0.8, 3.2, 1.6, C.bone, 5); g.rect(-0.6, -0.6, 1.2, 1.2, C.bone, 3); g.pop(); g.end(FLAT); }      // en buckla och ett plåster
  if (ti === 2) { g.begin(); for (let i = 0; i < 4; i++) g.ell(17 + i * 1.8, 0, 0.6, 0.6, C.cyan, false, null, (floor(t * 8) + i) % 4 ? 3 : 5); g.end(FLAT); }
  if (ti === 3) { g.begin(); g.ell(L, 0, r * 0.42, r + 0.8, C.black, false, (dx, dy, d2) => d2 > 0.8, 2); g.poly([[3, 1], [9, 5.6], [7.4, 11 + sin(t * 3)], [5.4, 9], [3.4, 11 + sin(t * 3 + 1)], [2, 5]], C.red, 3); g.end(); }      // ett litet standar
  if (ti === 4) { tube(g, [[2, -1.4], [L - 12, -1.4], [L - 2, -r * 0.8]], G, 0.5); for (let i = 0; i < 2; i++) { g.begin(); g.ell(L - 3.4 - i * 3.8, 0, 1.5, r * (0.95 - i * 0.24), i ? R('#ff4fd0') : G, false, (dx, dy, d2) => d2 > 0.5, 5); g.end(FLAT); } }
  if (ti === 5) { arc(g, [L - 2, -11], [L + 0.6, -3], G, t, 5, 2); arc(g, [4, -0.6], [L - 6, -2.4], G, t, 6, 1.8, 7); }
  if (ti === 6) { for (const y of [-5.4, 4.4]) flame(g, 9, y, y < 0 ? -0.5 : PI + 0.5, 6 + hit * 6, t, y); g.begin(); for (const [a, b] of [[[L - 10, -0.6], [L - 5, 1.6]], [[L - 5, 1.6], [L - 1, -3]], [[L - 5, 1.6], [L - 1, 5]]]) { g.thick(...a, ...b, 1.4, C.lava, 4); g.thick(...a, ...b, 0.6, C.hot, 5); } g.end(FLAT); }
  if (ti === 7) { g.begin(); g.ell(L + 1.4, 0, 3, r + 1.6, C.vio, false, (dx, dy, d2) => d2 > 0.6 && sin(Math.atan2(dy, dx) * 3 - t * 7) > -0.4, 5); for (let i = 0; i < 6; i++) { const u = (t * 0.8 + i / 6) % 1; g.dot(L + 13 * (1 - u), (hash(i) - 0.5) * 20 * (1 - u), i % 2 ? C.vio : C.white, 5); } g.end(FLAT); }
  if (ti === 8) { g.begin(); for (let i = 0; i < 6; i++) { const y = -r + (i + 0.5) * r / 3; g.poly([[L - 11, y * 0.2], [L - 0.6, y - 0.7], [L - 0.6, y + 0.7]], RAIN[(i + floor(t * 6)) % 6], 4); } g.end(FLAT); }
  if (ti === 9) { for (let i = 0; i < 3; i++) { const q = 1 + 0.1 * sin(t * 5 + i); g.begin(); g.ell(L - 2 - i * 5, 0, 2 * q, (r + 3 - i * 1.8) * q, i % 2 ? C.orange : C.hot, false, (dx, dy, d2) => d2 > 0.68, 5); g.end(FLAT); } g.begin(); star(g, 11, 2.6, 4.4, C.hot, 4); star(g, 11, 2.6, 2.4, C.white, 5); g.end(); }
}

// =====================================================================================================================
// TRUMMORNA. Hjältens egna koordinater (80 x 72). Skrot är en hink i ett rep, sedan växer setet och börjar sväva.
// =====================================================================================================================
const DR = { snare: [41, 50], tom: [52, 45], tom2: [62, 47], kick: [54, 55], hat: [27, 42], ride: [66, 34], crash: [36, 27] };
function drum(g, x, y, rx, h, m, trim, hit, glow, lv = 3) {
  const d = hit * 1.2; g.begin(); g.poly([[x - rx, y], [x + rx, y], [x + rx * 0.94, y + h], [x - rx * 0.94, y + h]], m, lv); g.poly([[x - rx, y], [x - rx * 0.45, y], [x - rx * 0.45, y + h], [x - rx * 0.94, y + h]], m, lv + 2); g.ell(x, y + h, rx * 0.94, rx * 0.22, m, false, null, lv - 1); g.end();
  g.begin(); g.ell(x, y + d * 0.4, rx + 0.5, rx * 0.34, trim, false, null, 4); g.ell(x, y + d * 0.4, rx - 0.6, rx * 0.25, glow || C.bone, false, null, hit > 0.3 ? 5 : glow ? 4 : 5); g.end();
}
function cymbal(g, x, y, r, m, sw, stand = 0) { if (stand) { g.begin(); g.thick(x, y, x, y + stand, 0.9, C.chrome, 3); g.thick(x - 3, y + stand, x, y + stand - 4, 0.8, C.chrome, 2); g.thick(x + 3, y + stand, x, y + stand - 4, 0.8, C.chrome, 2); g.end(); } g.begin(); g.push(x, y, sw); g.ell(0, 0, r, 1.4, m, false, null, 4); g.ell(-r * 0.3, -0.4, r * 0.4, 0.5, m, false, null, 5); g.ell(0, -1, 1.4, 0.9, m, false, null, 5); g.pop(); g.end(); }
function kick(g, x, y, r, m, ti, t, hit) {
  const T = TIERS[ti], G = R(T.glow), p = 1 + 0.1 * max(hit, ti >= 3 ? (1 - beat(t)) * 0.6 : 0);
  g.begin(); g.ell(x, y, r, r, m); g.end(); g.begin(); g.ell(x, y, r - 1.6, r - 1.6, ti >= 4 ? C.black : C.bone, false, null, ti >= 4 ? 1 : 4); g.end();
  if (ti === 1) { g.begin(); g.push(x, y, 0, 0.62); g.push(-x, -y); g.poly([[x - 1, y - 5], [x + 3.4, y - 5], [x + 0.8, y - 1], [x + 3.6, y - 1], [x - 2.6, y + 5.8], [x - 0.6, y + 0.8], [x - 3.6, y + 0.8]], C.red, 3); g.pop(); g.pop(); g.end(FLAT); }
  else { g.begin(); g.ell(x, y, (r - 3.4) * p, (r - 3.4) * p, ti >= 4 ? G : C.dark, false, (dx, dy, d2) => ti < 4 || d2 > 0.6, 4); g.ell(x, y, 2.8 * p, 2.8 * p, ti >= 4 ? G : m, false, null, 5); g.end(FLAT); }
  if (ti === 9) { g.begin(); star(g, x, y, 6.4 * p, C.white, 5); g.end(FLAT); }
  if (ti === 7) { g.begin(); g.ell(x, y, 4.6 * p, 4.6 * p, C.void, false, null, 0); g.end(FLAT); }
}
function drums(g, ti, t, hits, layer) {
  const T = TIERS[ti], m = R(T.hex), G = R(T.glow), [h1, h2, h3] = hits, fl = (i) => (ti >= 4 ? 1.4 * sin(t * 2.4 + i * 1.7) : 0), trim = ti === 1 ? C.chrome : ti >= 4 ? G : C.chrome, cy = ti >= 4 && ti !== 9 ? G : C.brass;
  if (layer === 'back') {
    if (ti >= 2) cymbal(g, 24, 38 + fl(1), 6.4, cy, 0.1 + h3 * 0.3 * sin(t * 30), ti < 4 ? 23 : 0);
    if (ti >= 5) for (let i = 0; i < ti - 3; i++) { const a = PI + 0.35 + i * (PI - 0.7) / max(1, ti - 4), x = 40 + cos(a) * 32, y = 34 + sin(a) * 26 + fl(i); drum(g, x, y, 4.4, 4.4, m, G, (floor(t * 8) % (ti - 3)) === i && h1 + h2 > 0.05 ? 1 : 0, G); }
    if (ti >= 4) { g.begin(); g.ell(47, 64.5, 25, 3.6, G, false, (dx, dy, d2) => d2 > 0.62, 4); g.ell(47, 64.5, 19, 2.4, G, false, (dx, dy, d2) => d2 > 0.5, 5); g.end(FLAT); }
    return;
  }
  if (ti === 0) {                                                         // hinken
    g.begin(); g.thick(33, 38, 34, 50, 0.9, C.wood2, 3); g.thick(47, 38, 50, 50, 0.9, C.wood2, 2); g.end();
    g.begin(); const d = max(h1, h2); g.poly([[33.4, 48.4], [51.6, 48.4], [49.6, 60], [35.4, 60]], C.sky, 2); g.poly([[33.6, 48.4], [38, 48.4], [38.6, 60], [35.4, 60]], C.sky, 4); g.ell(42.5, 60, 7, 1.6, C.sky, false, null, 1); g.end();
    g.begin(); g.ell(42.5, 48.4 + d * 0.6, 9.4, 2.9, C.sky, false, null, 5); g.ell(42.5, 48.4 + d * 0.6, 7.6, 2, C.sky, false, null, 3); g.end();
    g.begin(); g.push(44.6, 54.6, 0.4); g.rect(-3.2, -1.1, 6.4, 2.2, C.tape, 4); g.pop(); g.push(44.6, 54.6, -0.7); g.rect(-3.2, -1.1, 6.4, 2.2, C.tape, 5); g.pop(); g.end();
    return;
  }
  if (ti >= 2) cymbal(g, 71, 33 + fl(2), 7.4, cy, -0.2 + h2 * 0.35 * sin(t * 28), ti < 4 ? 28 : 0);
  if (ti >= 3) drum(g, 64, 44 + fl(3), 5.8, 7, m, trim, h3, ti >= 4 ? G : null, 2);
  kick(g, ti === 1 ? 54 : 56, (ti === 1 ? 56.6 : 55) + fl(4) * 0.5, ti === 1 ? 6 : 9.6, m, ti, t, h1);
  if (ti >= 2) drum(g, 52, 41.6 + fl(5), 5.4, 6, m, trim, h2, ti >= 4 ? G : null);
  drum(g, 40, 48 + fl(6) * 0.6, ti === 1 ? 5.6 : 7, ti === 1 ? 4.4 : 5.6, m, trim, h1, ti >= 4 ? G : null);
  if (ti === 1) { g.begin(); g.thick(40, 54, 36, 62, 0.9, C.chrome, 3); g.thick(40, 54, 44, 62, 0.9, C.chrome, 3); g.end(); cymbal(g, 66, 41, 4.8, C.brass, -0.15 + h2 * 0.3 * sin(t * 28), 20); }
  if (ti === 5) { arc(g, [52, 42], [71, 33], G, t, 1, 3, 6); arc(g, [40, 48], [24, 38], G, t, 2, 3, 6); }
  if (ti === 6) for (const x of [47, 66]) flame(g, x, 64, PI, 5 + h1 * 6, t, x);
  if (ti >= 8) { g.begin(); for (let i = 0; i < 8; i++) { const a = t * 1.5 + i * PI / 4, x = 47 + cos(a) * 30, y = 50 + sin(a) * 9; if (sin(a) < 0) continue; if (ti === 9) star(g, x, y, 2.2, C.hot, 5); else g.poly([[x, y - 2.4], [x + 1.3, y], [x, y + 2.4], [x - 1.3, y]], RAIN[i % 6], 5); } g.end(); }
}

// =====================================================================================================================
// KLAVIATUREN. Origo mitt på, tangenterna mot oss. Leksakspiano, synt, sedan tangenter av ljus som svävar runt hjälten.
// =====================================================================================================================
function keys(g, ti, t, hit) {
  const T = TIERS[ti], m = R(T.hex), G = R(T.glow), n = [5, 9, 11, 12, 13, 13, 14, 14, 15, 15][ti], kw = 2.1, W = n * kw, x0 = -W / 2, dn = (i) => (hit > 0.05 && (floor(t * 10) * 3 + i * 5) % 7 === 0 ? 1 : 0);
  if (ti === 0) {                                                         // ett leksakspiano med en tangent som saknas
    g.begin(); g.poly([[-8.4, -6], [8, -6.6], [8.6, 5.6], [-8, 6]], m, 3); g.line(-8, -2.4, 8, -3, m, 1); g.poly([[-9.4, -7.4], [9, -8], [9, -5.6], [-9.4, -5]], C.wood, 4); g.end();
    g.begin(); for (let i = 0; i < 5; i++) if (i !== 3) g.rect(-6.4 + i * 2.6, -1.6 + dn(i) * 0.7 + (i === 1 ? 0.8 : 0), 2.2, 5.6, C.bone, i % 2 ? 4 : 5); else g.rect(-6.4 + i * 2.6, -1.6, 2.2, 5.6, C.black, 1); g.end(FLAT);
    g.begin(); g.push(5, -4.4, 0.3); g.rect(-2.6, -1, 5.2, 2, C.tape, 4); g.pop(); g.ell(-5.4, -4.2, 1.1, 1.1, C.red); g.end();
    return;
  }
  const blk = ti === 4 || ti === 6 || ti === 7, bodyC = blk ? C.black : m;
  if (ti >= 6) for (const s of [-1, 1]) { if (ti === 6) flame(g, s * (W / 2 + 3), 1, s * PI / 2, 7 + hit * 6, t, s); else { g.begin(); g.poly([[s * (W / 2 + 1), -5], [s * (W / 2 + 10 + ti - 6), -11 - sin(t * 3)], [s * (W / 2 + 6), 0], [s * (W / 2 + 9), 6], [s * (W / 2 + 1), 5]], m, s < 0 ? 4 : 2); g.end(); } }
  g.begin(); g.poly([[x0 - 3, -6.6], [-x0 + 3, -6.6], [-x0 + 4.4, 5.8], [x0 - 4.4, 5.8]], bodyC, 3); g.poly([[x0 - 3, -6.6], [-x0 + 3, -6.6], [-x0 + 3.2, -4.8], [x0 - 3.2, -4.8]], bodyC, 5); g.end();
  if (ti === 1) { g.begin(); g.rect(x0 - 1, -4.4, 6, 2.2, C.black, 1); for (let i = 0; i < 4; i++) g.rect(1 + i * 2.4, -4.2, 1.4, 1.6, [C.hot, C.bone, C.orange, C.bone][i], 4); g.end(FLAT); }
  else { g.begin(); g.rect(x0, -4.4, W, 1.9, C.black, 1); for (let i = 0; i < n * 2; i++) { const h = 0.4 + 1.3 * abs(sin(t * 6 + i * 0.9)) * (0.45 + hit * 0.55); g.rect(x0 + 0.3 + i * kw / 2, -2.6 - h, 0.7, h, ti === 8 ? RAIN[i % 6] : G, 5); } g.end(FLAT); }      // staplar som rör sig med ljudet
  const lit = ti >= 4;
  g.begin(); for (let i = 0; i < n; i++) { const d = dn(i), rp = lit ? (ti === 8 ? RAIN[i % 6] : d ? C.white : G) : C.bone; g.rect(x0 + i * kw, -1.8 + d * 0.5, kw - 0.35, 6.6, rp, d ? 5 : lit ? ((i + floor(t * 5)) % 4 ? 4 : 5) : 5); } g.end(FLAT);
  g.begin(); for (let i = 0; i < n - 1; i++) if (i % 7 !== 2 && i % 7 !== 6) g.rect(x0 + i * kw + 1.35, -1.8, 1.15, 3.6, ti === 9 ? C.orange : C.black, ti === 9 ? 2 : 1); g.end(FLAT);
  if (ti === 3) { g.begin(); for (const s of [-1, 1]) g.ell(s * (W / 2 + 1.7), 1, 1.8, 3.4, C.black, false, null, 2); g.end(); }
  if (ti === 5) { arc(g, [x0 - 3, -6], [-x0 + 3, -6], G, t, 4, 2.4, 9); }
}
// Lösa tangenter i en båge runt hjälten (från Blixt), bakre halvan ritas före hjälten och främre efter.
function keyRing(g, ti, t, hit, front) {
  if (ti < 5) return; const G = R(TIERS[ti].glow), n = 8 + (ti - 5) * 3, rx = 28 + (ti - 5) * 1.4;
  g.begin(); for (let i = 0; i < n; i++) { const a = t * 0.9 + i * 2 * PI / n, z = sin(a); if ((z > 0) !== front) continue; const x = 40 + cos(a) * rx, y = 47 + z * 9 + 1.2 * sin(t * 3 + i), w = 1.2 + abs(z) * 0.9, h = 4.6, b = i % 5 === 1 || i % 5 === 3; g.poly([[x - w, y - h / 2], [x + w, y - h / 2], [x + w, y + h / 2], [x - w, y + h / 2]], b ? C.black : ti === 8 ? RAIN[i % 6] : ti === 9 ? C.hot : G, b ? 2 : (i + floor(t * 7)) % 4 === 0 ? 5 : front ? 4 : 3); } g.end();
}

// =====================================================================================================================
// HJÄLTEN SOM SPELAR. p = null i vila, annars 0 till 1 genom attacken. Svarar med mynningen, där ljudet far ut.
// =====================================================================================================================
export const PLAY = { gitarr: { dur: 1.15, hits: [0.3, 0.46, 0.62] }, trumpet: { dur: 1.25, hits: [0.42] }, trummor: { dur: 1.2, hits: [0.18, 0.34, 0.5, 0.64] }, klaver: { dur: 1.2, hits: [0.26, 0.38, 0.5, 0.62] }, tom: { dur: 1, hits: [0.4] } };      // tom = inget instrument än: hjälten visslar
export const hitOf = (type, p) => { if (p == null) return 0; let h = 0; for (const x of PLAY[type].hits) if (p >= x) h = max(h, 1 - (p - x) / 0.16); return clamp(h); };
let CUR = null;                                                           // gitarren som ritas i bältets lager just nu
const fistRp = (look, gear) => { const H = gear.hands && HANDS[gear.hands.type]; return H && H.fist === 'm' ? R(gear.hands.hex) : R(look.skin); };
const fist = (g, x, y, rp, r = 2.6) => { g.begin(); g.ell(x, y, r, r, rp, 0.75); g.end(); };
const stick = (g, x, y, a, ti) => { const c = ti === 0 ? C.wood2 : ti >= 4 ? R(TIERS[ti].glow) : C.maple; g.begin(); g.push(x, y, a); g.thick(-3, 0, 12, 0, ti >= 4 ? 1.5 : 1.3, c, 4); if (ti === 0) g.ell(12.6, 0, 2.4, 1.7, c, false, null, 4); else g.ell(12.4, 0, 1.2, 1.1, ti >= 4 ? C.white : c, false, null, 5); g.pop(); g.end(); };

// Pallen: en upp och nedvänd back, en trumpall, sedan en svävande platta.
function stool(g, ti, t, x, y) {
  if (ti >= 4) { const G = R(TIERS[ti].glow); g.begin(); g.ell(x + 2, y, 9.4, 2.6, C.black, false, null, 3); g.ell(x + 2, y - 0.8, 9.4, 2.2, R(TIERS[ti].hex), false, null, 4); g.end(); g.begin(); g.poly([[x - 4, y + 2.6], [x + 8, y + 2.6], [x + 2, y + 7 + 2 * sin(t * 13)]], G, 4); g.ell(x + 2, y + 2, 6, 0.9, G, false, null, 5); g.end(FLAT); return; }
  g.begin(); g.ell(x + 8, 62.4, 17, 2.2, C.black, false, null, 0); g.end(FLAT);
  g.begin(); if (ti === 0) { g.rect(x - 5, y - 2, 13, 8, C.wood, 3); g.rect(x - 5, y + 0.4, 13, 0.7, C.wood, 1); g.rect(x - 5, y + 3, 13, 0.7, C.wood, 1); } else { g.thick(x + 1, y, x + 1, y + 4, 1.4, C.chrome, 3); g.thick(x + 1, y + 2, x - 4, y + 6, 1, C.chrome, 4); g.thick(x + 1, y + 2, x + 6, y + 6, 1, C.chrome, 2); g.poly([[x - 6, y - 2.4], [x + 8, y - 2.4], [x + 7, y + 0.8], [x - 5, y + 0.8]], R(TIERS[ti].hex), 3); } g.end();
}

BELT.musik = (g, it, m, s, y, t, ti, k, b) => {                           // hjältens vanliga bälte först, sedan gitarren
  if (it.real) BELT[it.real.type](g, it.real, R(it.real.hex), s, y, t, ti, k, b);
  g.end(); const c = CUR; if (!c) return;
  g.begin(); g.thick(31, 36 + b, c.x - 4, c.y + 1, 1.8, c.ti === 0 ? C.wood2 : c.ti >= 4 ? R(TIERS[c.ti].glow) : C.black, c.ti >= 4 ? 4 : 3); g.end();      // remmen
  g.push(c.x, c.y + b, c.a, c.k); GUITAR[c.ti](g, R(TIERS[c.ti].hex), t, c.hit); c.tip = g.pt(0, NECK - 6); g.pop();
  fist(g, c.hb[0], c.hb[1], c.skin, 2.5); g.begin(); for (let i = -1; i < 2; i++) g.dot(c.hb[0] + i * 1.3 - 0.6, c.hb[1] - 1.5, c.skin, 5); g.end(FLAT);      // greppfingrarna ovanpå halsen
};

export function drawPlayer(g, look, gear, it, { t = 0, p = null, ...a } = {}) {
  const ti = tierOf(it), type = it.type, hit = hitOf(type, p), k = K[ti], sk = fistRp(look, gear), base = { ...gear, weapon: null, shield: null }, on = p != null && p > 0.05 && p < 0.92;
  const P = heroPose(base, t, a), hov = P.hover, b = P.b; let tip = [66, 40];
  if (type === 'gitarr') {
    const up = on ? ease(clamp(p < 0.3 ? (p - 0.05) / 0.2 : (0.92 - p) / 0.2)) : 0, ang = lerp(1.08, 0.86, up) + hit * 0.12, x = 37.5 + up, y = 47.5 - up * 1.4;
    const st = on ? sin(p * 52) * 3.2 : sin(t * 2.6) * 0.5, sa = sin(ang), ca = cos(ang), hb = [x + sa * 17 * k, y + b - ca * 17 * k];
    CUR = { ti, x, y, a: ang, k, hit, hb, skin: sk };
    drawHero(g, look, { ...base, belt: { ...(gear.belt || {}), type: 'musik', mat: it.mat, hex: it.hex, real: gear.belt } }, { ...a, t, handB: [hb[0], hb[1] - hov], bendB: [1.5, 2.5], handF: [x + 0.5 - sa * 0 + ca * st, y + b - hov + sa * st], bendF: [-4.4, -0.5], noScarf: a.noScarf });
    tip = CUR.tip || tip; CUR = null;
  } else if (type === 'trumpet') {
    const up = p == null ? 0 : ease(clamp(p < 0.4 ? p / 0.16 : (1 - p) / 0.12)), kick2 = hit * 2.4, mx = lerp(41, 49.6, up) - kick2 * 0.5, my = lerp(48, 29.6, up) + b - hov, ang = lerp(-0.62, -0.1, up) - hit * 0.05;
    const at = (x, y) => [mx + (x * cos(ang) - y * sin(ang)) * k, my + (x * sin(ang) + y * cos(ang)) * k], hf = at(8.6, 3.2), hb = at(13.6, 3.4);
    drawHero(g, look, base, { ...a, t, handB: hb, bendB: [1, 4], handF: hf, bendF: [-3, 4.6], noScarf: a.noScarf });
    g.push(mx, my, ang, k); trumpet(g, ti, t, hit); tip = g.pt(ti ? 27 + ti * 0.7 : 27, 0); g.pop(); fist(g, hf[0], hf[1], sk, 2.4); fist(g, hb[0], hb[1], sk, 2.2);
    if (up > 0.6) { g.begin(); g.ell(44.5 + kick2 * 0.2, 28.6 + b - hov, 1.7 + hit, 1.4 + hit * 0.8, R('#f3a0a0'), false, null, 4); g.end(FLAT); }      // blåser upp kinden
  } else if (type === 'tom') {
    const up = p == null ? 0 : ease(clamp(p < 0.4 ? p / 0.3 : (1 - p) / 0.2)), hf = [lerp(33, 45.6, up), lerp(50, 33.4, up) + b - hov];
    drawHero(g, look, base, { ...a, t, handF: hf, bendF: [-3 - up * 2, 2 + up * 3], noScarf: a.noScarf });
    if (up > 0.8) { fist(g, hf[0] + 0.6, hf[1] - 0.6, sk, 2.2); g.begin(); for (const o of [-0.4, 0, 0.4]) g.thick(54 + cos(o) * 2, 30 + b - hov + sin(o) * 5, 54 + cos(o) * (4 + hit * 3), 30 + b - hov + sin(o) * (9 + hit * 4), 0.9, C.white, 5); g.end(FLAT); }
    tip = [54, 30];
  } else if (type === 'trummor') {
    const sit = 4, w = p == null ? 0 : 1, f = (o) => (w ? max(0, sin(p * 26 + o)) : 0.25 + 0.2 * sin(t * 4 + o)), h1 = w * clamp(1 - f(0) * 3), h2 = w * clamp(1 - f(PI) * 3), lift = (ti >= 4 ? 5 + 1.2 * sin(t * 2.2) : 0) - sit;
    drums(g, ti, t, [h1, h2, hit], 'back'); stool(g, ti, t, 33, 56 - (ti >= 4 ? lift + sit : 0)); g.push(-4, -lift);
    const hf = [31.5, 42 - f(0) * 9 + b], hb = [49, 39 - f(PI) * 10 + b], af = lerp(0.55, -2.2, f(0)), ab = lerp(0.5, -0.65, f(PI));
    drawHero(g, look, base, { ...a, t, handF: [hf[0], hf[1] - hov], handB: [hb[0], hb[1] - hov], bendF: [-4, 1], bendB: [3.4, 1.4], legs: { b: [48, 49.5, 50, 52.4, 0], f: [44, 50.5, 45, 53 , 0] }, noShadow: true, noScarf: a.noScarf });
    g.pop(); drums(g, ti, t, [h1, h2, hit], 'front');
    for (const [h, an] of [[hb, ab], [hf, af]]) { stick(g, h[0] - 3.4, h[1] - lift, an, ti); fist(g, h[0] - 4, h[1] + 0.5 - lift, sk); }
    tip = [70, 50];
  } else {
    const fy = ti >= 5 ? 1.2 * sin(t * 2.4) : 0, x = 45, y = 48 + b * 0.5 + fy - hov, j = (o) => (on ? abs(sin(p * 34 + o)) * 3 : 0.4 * abs(sin(t * 2 + o)));
    keyRing(g, ti, t, hit, false);
    const hf = [37 + (on ? sin(p * 19) * 2.6 : 0), 44.4 + fy - j(0)], hb = [52 + (on ? sin(p * 15 + 1) * 3 : 0), 43.4 + fy - j(1.5)];
    drawHero(g, look, base, { ...a, t, handF: hf, handB: hb, bendF: [-4.4, 0.6], bendB: [3.4, 2.4], noScarf: a.noScarf });
    if (ti === 1 || ti === 2 || ti === 3) { g.begin(); for (const s of [-1, 1]) { g.thick(x - s * 8, y + 5, x + s * 8, 62, 1.3, C.chrome, s < 0 ? 4 : 2); } g.end(); }      // stativet
    else if (ti === 0) { g.begin(); g.thick(33, 37, 38, 44, 0.9, C.wood2, 3); g.end(); }
    g.push(x, y, ti ? -0.05 : 0.06, k); keys(g, ti, t, hit); g.pop(); keyRing(g, ti, t, hit, true);
    fist(g, hf[0], hf[1] + 0.5, sk, 2.4); fist(g, hb[0], hb[1] + 0.5, sk, 2.4); tip = [68, 44];
  }
  return type === 'gitarr' || type === 'trumpet' ? tip : g.pt(...tip);      // var kraften lämnar instrumentet, i scenens koordinater
}

// Bara instrumentet, rakt fram (för lådan, butiken och provbilden). Mitten i (x, y).
export function drawInstrument(g, it, x, y, { t = 0, k = 1, hit = 0 } = {}) {
  const ti = tierOf(it);
  if (it.type === 'gitarr') { g.push(x, y, 0.5, k * K[ti]); g.push(0, 10); GUITAR[ti](g, R(TIERS[ti].hex), t, hit); g.pop(); g.pop(); }
  else if (it.type === 'trumpet') { g.push(x, y, -0.35, k * K[ti] * 1.15); g.push(-13, 0); trumpet(g, ti, t, hit); g.pop(); g.pop(); }
  else if (it.type === 'trummor') { g.push(x, y, 0, k * (ti >= 5 ? 0.66 : 0.8)); g.push(ti ? -48 : -42.5, ti >= 5 ? -40 : ti ? -46 : -54); drums(g, ti, t, [0, 0, 0], 'back'); drums(g, ti, t, [0, 0, 0], 'front'); g.pop(); g.pop(); }
  else { g.push(x, y, -0.12, k * K[ti] * 1.1); keys(g, ti, t, hit); g.pop(); }
}
