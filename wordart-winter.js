// Ordbilderna till värld 4, Frost Mountains (2026-12-22): vinter, färger, familjen, motsatser, känslor och tal. Se wordart-more.js.
// Regler utöver dem i wordart.js:
//   - färgerna är tio likadana färgklickar, så att bara färgen skiljer dem
//   - motsatser visas i samma scen (lång och kort penna, regn med och utan paraply), pilen visar vilken som menas
//   - familjen visas bredvid samma barn, med en pil på den som menas och storleken som skillnad mellan vuxen och syskon
import { redo, H } from './wordart.js';
import { G, ramp as R } from './pixel.js';
import { drawHero } from './hero.js';

const { sin, cos, PI, TAU, abs, max, min, floor, round, lerp, ease, fract, C, FRIEND, standLegs, part, blit, hpx, hero, drawFace, shadow, ground, ball, apple, star4, sparkle, cloudBlob, sunDisc, box, arrow, recolor, heart, digit } = H;
const SKIN = '#e9b48c', TUNIC = R('#5b8c8a');
const K = {
  dress: R('#d8527a'), shirtB: R('#3f74e0'), shirtG: R('#4caf50'), shirtO: R('#f08a2a'), cardi: R('#8a6a9a'), vest: R('#7a5a3a'), greyH: R('#e6e6ee'), glass: R('#2b2740'),
  pengu: R('#2f3a5c'), beak: R('#ff9a2a'), wolf: R('#8b93a8'), wolfD: R('#5d6478'), wolfL: R('#e8ecf4'), eyeY: R('#ffd23a'), seal: R('#9fb0c4'), sealL: R('#dfe7f0'), whale: R('#3f7fd0'), whaleL: R('#dcecff'),
  rock: R('#7d86a0'), rockD: R('#5f6884'), pine: R('#3f7a55'), iceB: R('#9fdcf7'), boot: R('#e04a3c'), sole: R('#3a3350'), coat: R('#3f74e0'), fur: R('#f4efe2'), knit: R('#e04a3c'), glove: R('#3fae8a'),
  nightS: R('#232a5c'), dayS: R('#6ec0ff'), dark: R('#15162b'), house: R('#8a5a34'), roof: R('#5a3a5a'), lit: R('#ffd86a'), tile: R('#3f74e0'), iron: R('#4a4f66'), feather: R('#f5f7ff'), horn: R('#f2b632'), wig: R('#ff7a1f'),
  umb: R('#e04a3c'), hotFace: R('#ee7a5e'), baby: R('#f3c6a5'), onesie: R('#8fd0ff'), dim: R('#6d7394'), dimL: R('#8a90b0'),
};
const still = (id, draw) => redo(id, 1, 0, draw);

// ---------- verktyg ----------
// Ruta med himmel: en rundad scenbild bakom det som ritas (dag, natt).
function panel(g, col, lv = 3) { part(g, () => { g.rect(3, 1, 58, 62, col, lv); g.rect(1, 3, 62, 58, col, lv); }); }
// En person: hjältefiguren med annat utseende och egen tröjfärg. extra(g) ritas i figurens egna koordinater (huvudets mitt 39.5, 23.5).
export function person(g, x, y, k, o = {}) {
  const t = new G(g.w, g.h), look = { skin: SKIN, hair: '#6b4426', style: 'short', ...(o.look || {}) }, X = o.flip ? g.w - 1 - x : x;
  t.push(X, y, o.ang || 0, k); t.push(-39.5, -61);
  drawHero(t, look, {}, { noPet: true, noFx: true, noShadow: true, noScarf: true, t: 0, legs: standLegs, ...(o.a || {}) });
  if (o.shirt) recolor(t, TUNIC, o.shirt);
  drawFace(t, o.face || 'smile', 0, R(look.skin));
  if (o.extra) o.extra(t);
  t.pop(); t.pop(); blit(g, t, !!o.flip);
}
const KID = (g, x = 14, y = 60, k = 0.6, a = {}) => person(g, x, y, k, { a });
// Dubbelpil: visar en längd.
function span(g, x0, x1, y) { part(g, () => { g.rect(x0 + 3, y - 1, x1 - x0 - 6, 2, C.gold, 5); g.poly([[x0, y], [x0 + 5, y - 4], [x0 + 5, y + 4]], C.gold, 5); g.poly([[x1, y], [x1 - 5, y - 4], [x1 - 5, y + 4]], C.gold, 5); }); }
const flakes = (g, p, n = 12, y1 = 60) => part(g, () => { for (let i = 0; i < n; i++) { const x = (i * 23) % 58 + 3, y = 3 + fract(p + i * 0.29) * (y1 - 5); g.rect(x + round(sin(y * 0.2 + i)), floor(y), 2, 2, C.white, 5); } }, true);
function pine(g, x, y, k = 1) { g.push(x, y, 0, k); part(g, () => { g.rect(-1, -4, 2.5, 4, C.stem, 2); for (const [w, a, b] of [[7, -3, -11], [5.5, -8, -15], [4, -12, -19]]) g.poly([[-w, a], [w, a], [0, b]], K.pine, 3); g.poly([[-2.5, -15], [2.5, -15], [0, -19]], C.snow, 5); }); g.pop(); }

// ---------- färgerna: samma färgklick i tio färger ----------
function splat(g, col, back) {
  const blobs = (rp, d, lv, sh) => { for (const [x, y, rx, ry] of [[31, 29, 17, 15], [16, 24, 8, 7], [46, 21, 9, 8], [48, 36, 9, 7], [18, 38, 9, 7], [31, 13, 8, 7], [27, 45, 5, 12], [40, 43, 4, 8], [8, 12, 3.6, 3.6], [57, 10, 3, 3], [57, 51, 3.4, 3.4], [9, 52, 2.6, 2.6]]) g.ell(x, y, rx + d, ry + d, rp, sh, null, lv); };
  part(g, () => blobs(back, 2, 4, false), true);
  part(g, () => blobs(col, 0, 3, false));
  part(g, () => { g.ell(21, 18, 5, 2.4, col, false, null, 5); g.ell(15, 22, 2, 1.4, col, false, null, 5); g.ell(45, 16, 3, 1.6, col, false, null, 4); }, true);
}
for (const [id, hex] of Object.entries({ red: '#e2372b', blue: '#2f6fe6', green: '#2fa84f', yellow: '#ffd21f', black: '#1c1b26', white: '#ffffff', brown: '#8a5228', pink: '#ff86c8', purple: '#8638d8', grey: '#8f929c' }))
  still(id, (g) => splat(g, R(hex), id === 'white' ? R('#3a3f66') : C.white));

// ---------- vinter och natur ----------
redo('snow', 6, 2.4, (g, p) => {                      // stora flingor faller över ett täcke av snö
  panel(g, K.dayS, 2); flakes(g, p, 16, 58);
  for (const [x, y] of [[14, 12 + p * 6], [44, 22 + p * 6], [27, 32 + p * 6]]) part(g, () => { g.rect(x - 4, y, 9, 1, C.white, 5); g.rect(x, y - 4, 1, 9, C.white, 5); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) g.set(round(x + a), round(y + b), C.white, 5); }, true);
  part(g, () => { g.ell(16, 58, 20, 10, C.snow, false, null, 4); g.ell(46, 59, 22, 13, C.snow, false, null, 5); g.rect(1, 56, 62, 7, C.snow, 5); });
});
still('snowman', (g) => {
  shadow(g, 32, 61, 15);
  part(g, () => { g.thick(20, 34, 7, 25, 1.8, C.stem, 3); g.thick(44, 34, 57, 25, 1.8, C.stem, 3); g.line(10, 27, 6, 28, C.stem, 3); g.line(54, 27, 58, 28, C.stem, 3); });
  part(g, () => g.ell(32, 49, 14.5, 12.5, C.snow, 1.2)); part(g, () => g.ell(32, 34, 11, 9.5, C.snow, 1.2)); part(g, () => g.ell(32, 20, 9.5, 8.8, C.snow, 1.2));
  part(g, () => { g.rect(22, 11, 20, 2.6, C.ink, 2); g.rect(25.5, 1, 13, 10.5, C.ink, 2); g.rect(25.5, 8, 13, 2.4, C.red, 3); });
  part(g, () => { for (const [x, y] of [[28, 17], [35, 17]]) g.rect(x, y, 2, 3, C.ink, 0); for (const y of [31, 36, 45, 51]) g.rect(31, y, 2, 2, C.ink, 0); for (const [x, y] of [[27, 24], [29, 25.5], [31.5, 26], [34, 25.5], [36, 24]]) g.dot(x, y, C.ink, 0); }, true);
  part(g, () => g.poly([[31, 20], [31, 23.5], [43, 23]], K.beak, 3));
});
still('snowball', (g) => {                            // en vante håller en stor rund snöboll
  part(g, () => { g.ell(32, 47, 19, 9, K.glove, true); g.thick(16, 46, 11, 34, 7, K.glove, 3); g.ell(11, 34, 3.6, 3.6, K.glove, false, null, 3); g.rect(24, 52, 16, 6, K.glove, 3); }); part(g, () => g.rect(22, 56, 20, 7, K.fur, 4));
  part(g, () => g.ell(33, 27, 19, 18.5, C.snow, 1.3)); part(g, () => { for (const [x, y] of [[24, 22], [37, 17], [42, 31], [29, 35], [35, 27]]) { g.rect(x, y, 3, 1, C.snow, 2); g.rect(x + 1, y + 1, 1, 1, C.snow, 2); } }, true); sparkle(g, 53, 9, 2); sparkle(g, 9, 14, 2);
});
redo('skate', 8, 1.4, (g, p) => {                     // glider på skridskor över isen med armarna ut
  const u = sin(p * TAU), x = 32 + u * 2; part(g, () => { g.rect(0, 57, 64, 7, K.iceB, 4); g.rect(0, 57, 64, 1, C.white, 5); }, true); part(g, () => { for (let i = 0; i < 4; i++) { const q = 60 - fract(p + i / 4) * 66; g.rect(q, 59 + (i % 2) * 2, 9, 1, C.white, 5); } }, true);
  person(g, x, 53, 0.86, { ang: 0.12, a: { legs: { b: [33, 51, 27, 53, -0.5], f: [44, 51, 45, 56.5, 0] }, handB: [57, 34], bendB: [1, 2], handF: [22, 36], bendF: [-1, 2] }, face: 'grin', extra: (t) => { part(t, () => { t.rect(40, 61, 14, 2, C.ink, 3); t.rect(43, 58, 1.8, 3, C.ink, 3); t.rect(49, 58, 1.8, 3, C.ink, 3); }); part(t, () => { t.push(27, 55, -0.5, 1); t.rect(-5, 4, 13, 2, C.ink, 3); t.rect(-2, 1.5, 1.8, 3, C.ink, 3); t.rect(4, 1.5, 1.8, 3, C.ink, 3); t.pop(); }); } });
  part(g, () => { for (let i = 0; i < 3; i++) g.rect(1 + (i % 2) * 4, 22 + i * 9, 10, 1.5, C.white, 5); }, true);
});
still('mountain', (g) => {
  part(g, () => g.poly([[34, 60], [50, 22], [64, 60]], K.rockD, 3)); part(g, () => g.poly([[44, 36], [50, 22], [56, 37], [52, 34], [49, 38], [47, 34]], C.snow, 5));
  part(g, () => { g.poly([[1, 60], [27, 4], [54, 60]], K.rock, 3); g.poly([[27, 4], [54, 60], [33, 60], [30, 34], [25, 24]], K.rock, 2); });
  part(g, () => g.poly([[16, 28], [27, 4], [39, 28], [34, 24], [30, 31], [26, 25], [21, 32]], C.snow, 5));
  part(g, () => { g.rect(0, 58, 64, 5, C.snow, 5); }); pine(g, 9, 60, 0.75); pine(g, 48, 61, 0.7); pine(g, 57, 61, 0.9);
});
still('ice', (g) => {                                 // tre isbitar
  const cube = (x, y, s) => { part(g, () => { g.poly([[x, y], [x + s * 0.32, y - s * 0.3], [x + s * 1.32, y - s * 0.3], [x + s, y]], K.iceB, 5); g.rect(x, y, s, s, K.iceB, 4); g.poly([[x + s, y], [x + s * 1.32, y - s * 0.3], [x + s * 1.32, y + s * 0.7], [x + s, y + s]], K.iceB, 2); });
    part(g, () => { g.rect(x + 3, y + 3, 2, s * 0.5, C.white, 5); g.rect(x + 3, y + 3, s * 0.35, 2, C.white, 5); g.line(x + s * 0.55, y + s * 0.8, x + s * 0.8, y + s * 0.5, C.white, 5); }, true); };
  shadow(g, 32, 61, 26); cube(33, 37, 22); cube(4, 37, 22); cube(18, 14, 22);
});
redo('penguin', 4, 1.6, (g, p) => {                   // står och vaggar, sedd framifrån
  const w = sin(p * TAU) * 0.07; shadow(g, 32, 61, 14);
  part(g, () => { g.ell(24, 59, 7, 3, K.beak); g.ell(40, 59, 7, 3, K.beak); });
  g.push(32, 59, w, 1);
  part(g, () => { g.poly([[-15, -36], [-24, -18], [-20, -14], [-12, -24]], K.pengu, 2); g.poly([[15, -36], [24, -18], [20, -14], [12, -24]], K.pengu, 2); });
  part(g, () => { g.ell(0, -21, 17, 21, K.pengu, 1.2); g.ell(0, -42, 13, 12, K.pengu, 1.2); });
  part(g, () => { g.ell(0, -18, 12, 16.5, C.white, false, null, 5); g.ell(-4.5, -41, 6, 7, C.white, false, null, 5); g.ell(4.5, -41, 6, 7, C.white, false, null, 5); }, true);
  part(g, () => { g.rect(-7, -44, 3, 4, C.ink, 0); g.rect(4, -44, 3, 4, C.ink, 0); g.dot(-7, -44, C.white, 5); g.dot(4, -44, C.white, 5); }, true);
  part(g, () => { g.poly([[-5, -38], [5, -38], [0, -31]], K.beak, 3); });
  g.pop();
});
redo('bridge', 4, 1.2, (g, p) => {                    // stenbro i en båge över en å
  part(g, () => { g.rect(0, 46, 64, 16, C.water, 3); for (let i = 0; i < 7; i++) g.rect((i * 11 + p * 11) % 64, 49 + (i % 3) * 4, 6, 1, C.foam, 5); });
  part(g, () => { g.ell(4, 48, 9, 6, C.grass); g.ell(60, 48, 9, 6, C.grass); });
  part(g, () => g.ell(32, 47, 31, 25, K.rock, false, (dx, dy) => dy < 0.05 && !(dx * dx * 2.4 + (dy) * (dy) * 1.95 < 1), 3));
  part(g, () => { for (let i = 0; i < 9; i++) { const a = PI + 0.25 + i * (PI - 0.5) / 8, x = 32 + cos(a) * 27, y = 47 + sin(a) * 21.5; g.line(x, y, 32 + cos(a) * 30, 47 + sin(a) * 24, K.rock, 1); } }, true);
  part(g, () => { for (let i = 0; i < 9; i++) { const a = PI + 0.12 + i * (PI - 0.24) / 8, x = 32 + cos(a) * 30, y = 46 + sin(a) * 24; g.rect(x - 1, y - 8, 2.4, 9, C.wood, 3); } for (let i = 0; i < 24; i++) { const a = PI + 0.1 + i * (PI - 0.2) / 23; g.rect(32 + cos(a) * 30 - 1.5, 46 + sin(a) * 24 - 10, 3.4, 2.6, C.plank, 4); } });
});
redo('wind', 6, 0.9, (g, p) => {                      // trädet böjs av vinden, löv och strimmor flyger åt höger
  const b = sin(p * TAU) * 1.5; ground(g, 58);
  part(g, () => { for (let i = 0; i < 5; i++) { const t = i / 5; g.thick(22 + t * t * 12, 59 - i * 7, 22 + (t + 0.2) * (t + 0.2) * 12, 52 - i * 7, 4.4 - i * 0.5, C.stem, 3); } });
  part(g, () => { g.ell(37 + b, 22, 12, 8, C.leaf); g.ell(46 + b * 1.5, 19, 10, 6, C.leaf); g.ell(53 + b * 2, 21, 7, 4, C.leaf); });
  for (const [y, L, o] of [[9, 26, 0], [30, 20, 0.3], [40, 30, 0.6], [49, 18, 0.15]]) part(g, () => { const x = 1 + fract(p + o) * 10; g.rect(x, y, L, 2, C.white, 5); g.ell(x + L, y - 2, 3.4, 3.2, C.white, false, (dx, dy, d) => d > 0.35 && !(dx < 0 && dy > 0.1), 5); }, true);
  part(g, () => { for (let i = 0; i < 4; i++) { const u = fract(p + i / 4), x = 38 + u * 26, y = 30 + i * 6 + sin(u * 8) * 2; g.poly([[x - 2.5, y], [x, y - 2], [x + 2.5, y], [x, y + 2]], C.leaf, 4); } });
});
redo('cloud', 6, 3, (g, p) => { const d = sin(p * TAU) * 2; part(g, () => { g.ell(32 + d, 30, 17, 16, C.cloud, 1.2); g.ell(16 + d, 36, 13, 11, C.cloud, 1.2); g.ell(49 + d, 36, 12.5, 11, C.cloud, 1.2); g.rect(14 + d, 38, 37, 9, C.cloud, 3); }); part(g, () => { g.ell(25 + d, 21, 5, 3, C.white, false, null, 5); g.ell(12 + d, 31, 3, 2, C.white, false, null, 5); }, true); });
still('sky', (g) => {                                 // blå himmel över en liten kulle, barnet pekar uppåt
  panel(g, K.dayS, 3); part(g, () => { g.rect(1, 3, 62, 9, K.dayS, 2); g.rect(1, 30, 62, 14, K.dayS, 4); }, true);
  part(g, () => { g.ell(32, 66, 40, 13, C.grass, false, null, 3); });
  person(g, 22, 60, 0.46, { a: { handB: [52, 22], bendB: [2, -1] } }); for (const x of [40, 52]) arrow(g, x, 26 - (x - 40) * 0.6, -1);
});
still('night', (g) => {                               // stjärnor och måne över ett hus med tänt fönster
  panel(g, K.nightS, 3); part(g, () => g.ell(47, 14, 8.5, 8.5, C.sun, false, (dx, dy) => (dx + 0.5) * (dx + 0.5) + (dy + 0.25) * (dy + 0.25) > 0.75, 5));
  part(g, () => { for (const [x, y, s] of [[10, 9, 1], [22, 17, 0], [31, 7, 1], [7, 27, 0], [36, 24, 0], [57, 31, 1], [18, 31, 0]]) { g.rect(x, y, 2, 2, C.white, 5); if (s) { g.rect(x - 2, y, 6, 1, C.white, 5); g.rect(x, y - 2, 1, 6, C.white, 5); } } }, true);
  part(g, () => g.ell(32, 65, 40, 12, C.snow, false, null, 2));
  part(g, () => { g.rect(20, 40, 24, 18, K.house, 2); g.poly([[16, 41], [32, 26], [48, 41]], K.roof, 3); }); part(g, () => { g.rect(24, 45, 7, 6, K.lit, 5); g.rect(35, 46, 5, 12, C.stem, 1); });
});
redo('dark', 6, 3, (g, p) => {                        // ett kolsvart rum: en släckt lampa och två ögon som blinkar
  panel(g, K.dark, 2); part(g, () => { g.rect(31, 1, 1, 12, K.dimL, 2); g.poly([[25, 20], [39, 20], [35, 12], [28, 12]], K.dim, 1); g.ell(32, 22, 3, 2.6, K.dimL, false, null, 1); }, true);
  const shut = floor(p * 6) === 4;
  part(g, () => { for (const x of [22, 36]) if (shut) g.rect(x - 3, 43, 8, 1, C.white, 3); else { g.ell(x + 1, 42, 4.5, 5, C.white, false, null, 5); g.rect(x, 41, 3, 4, C.ink, 0); } }, true);
});

// ---------- kläder ----------
still('scarf', (g) => {
  const stripe = (x, y, w, h, n) => { part(g, () => { for (let i = 0; i < n; i++) g.rect(x, y + i * h / n, w, h / n, i % 2 ? C.white : K.knit, i % 2 ? 5 : 3); }); part(g, () => { for (let i = 0; i < 4; i++) g.rect(x + 0.5 + i * w / 4, y + h, 1.6, 4, K.knit, 3); }); };
  stripe(37, 26, 12, 22, 5); stripe(22, 24, 13, 32, 7);
  part(g, () => { g.ell(32, 17, 23, 11, K.knit, true); }); part(g, () => { g.ell(32, 13.5, 14, 5.5, K.dark, false, null, 2); }, true);
  part(g, () => { for (const [x, y, s] of [[13, 16, 1], [22, 21, 1], [32, 22, 0], [42, 21, -1], [51, 16, -1]]) g.poly([[x - 2, y - 1], [x + 2, y], [x + 2 + s, y + 6], [x - 2 + s, y + 6]], C.white, 5); }, true);
});
still('glove', (g) => {                               // en grön fingervante med vit mudd
  part(g, () => { for (const [x, y, a, L] of [[19, 32, -0.18, 22], [27, 29, -0.05, 26], [35, 29, 0.07, 25], [43, 32, 0.2, 20]]) { g.thick(x, y, x + sin(a) * L, y - cos(a) * L, 7, K.glove, 3); g.ell(x + sin(a) * L, y - cos(a) * L, 3.5, 3.5, K.glove, false, null, 3); }
    g.thick(17, 44, 6, 32, 7.5, K.glove, 3); g.ell(6, 32, 3.8, 3.8, K.glove, false, null, 3); g.ell(31, 38, 16, 12, K.glove, false, null, 3); g.rect(17, 38, 28, 13, K.glove, 3); });
  part(g, () => { g.line(23, 31, 22, 25, K.glove, 1); g.line(31, 30, 31, 24, K.glove, 1); g.line(39, 31, 40, 25, K.glove, 1); }, true);
  part(g, () => { g.rect(14, 50, 34, 11, K.fur, 4); for (let i = 0; i < 6; i++) g.rect(18 + i * 5, 51, 1, 9, K.fur, 2); });
});
still('jacket', (g) => {                              // blå vinterjacka med luva, päls, dragkedja och fickor
  part(g, () => { g.poly([[14, 20], [21, 17], [20, 46], [12, 52], [4, 47]], K.coat, 2); g.poly([[50, 20], [43, 17], [44, 46], [52, 52], [60, 47]], K.coat, 2); });
  part(g, () => { g.rect(4, 46, 10, 5, K.fur, 4); g.rect(50, 46, 10, 5, K.fur, 4); });
  part(g, () => { g.ell(32, 13, 14, 11, K.coat, 1.2); }); part(g, () => { g.ell(32, 14, 11.5, 9, K.fur, true); g.ell(32, 15, 8, 6.5, K.dark, false, null, 2); });
  part(g, () => { g.poly([[16, 20], [48, 20], [49, 59], [15, 59]], K.coat, 3); });
  part(g, () => { g.rect(31, 21, 2, 38, C.gold, 4); g.rect(19, 42, 8, 1.6, K.coat, 1); g.rect(37, 42, 8, 1.6, K.coat, 1); g.rect(16, 33, 15, 1, K.coat, 2); g.rect(33, 33, 15, 1, K.coat, 2); g.rect(15.5, 51, 33, 1, K.coat, 2); }, true);
});
still('boots', (g) => {                               // ett par röda stövlar
  const boot = (x, lv) => { part(g, () => { g.poly([[x, 14], [x + 15, 14], [x + 15, 42], [x + 24, 47], [x + 26, 55], [x, 55]], K.boot, lv); g.ell(x + 20, 50, 6.5, 5, K.boot, false, null, lv); }); part(g, () => { g.rect(x - 1, 54, 28, 5, K.sole, 3); g.rect(x - 1, 10, 17, 6, K.fur, 4); }); part(g, () => g.rect(x + 3, 19, 2, 22, K.boot, 5), true); };
  shadow(g, 32, 61, 28); boot(30, 2); boot(6, 3);
});

// ---------- familjen: samma barn varje gång, pilen på den som menas ----------
const kin = (id, x, k, o, kx = 13) => still(id, (g) => { shadow(g, kx, 61, 6); shadow(g, x, 61, 9 * k + 2); KID(g, kx, 60, 0.52, { handB: [55, 40], bendB: [1, 1] }); person(g, x, 61, k, { flip: true, ...o }); arrow(g, x, 6, 1); });
// Runda glasögon: ljusa glas med guldkant, ögat syns som en prick i mitten.
const glasses = (g) => { part(g, () => { for (const x of [42.8, 48.4]) g.ell(x, 24.2, 3.1, 3.1, C.gold, false, null, 3); }); part(g, () => { for (const x of [42.8, 48.4]) g.ell(x, 24.2, 2, 2, C.foam, false, null, 5); for (const x of [43, 48.4]) g.rect(x - 0.4, 23.6, 1.5, 1.6, C.ink, 0); }, true); };
kin('mom', 43, 0.9, { look: { hair: '#6b4426', style: 'long' }, shirt: K.dress, extra: (g) => part(g, () => g.poly([[33, 42], [46, 42], [51, 55], [28, 55]], K.dress, 3)) });
kin('dad', 43, 0.94, { look: { hair: '#4a2f1c', style: 'sidepart' }, shirt: K.shirtB, extra: (g) => { part(g, () => { g.poly([[42.5, 27], [49.5, 27], [51, 29.4], [46, 28.6], [41, 29.4]], R('#4a2f1c'), 3); }, true); part(g, () => { g.rect(44, 30.4, 4, 1, C.dark, 1); }, true); } });      // mustasch, inget skägg: ett helt skägg såg ut som en mask
kin('brother', 40, 0.66, { look: { hair: '#6b4426', style: 'spiky' }, shirt: K.shirtO, face: 'grin' }, 15);
kin('sister', 40, 0.66, { look: { hair: '#6b4426', style: 'ponytail' }, shirt: C.pink, face: 'grin', extra: (g) => part(g, () => g.poly([[33, 43], [46, 43], [50, 53], [29, 53]], C.pink, 3)) }, 15);
kin('grandma', 43, 0.84, { look: { hair: '#e6e6ee', style: 'manbun' }, shirt: K.cardi, extra: (g) => { glasses(g); part(g, () => g.poly([[33, 42], [46, 42], [50, 56], [29, 56]], K.cardi, 3)); } });
kin('grandpa', 42, 0.88, { look: { hair: '#e6e6ee', style: 'sidepart' }, shirt: K.vest, a: { handB: [55, 43], bendB: [2, 2] }, extra: (g) => { part(g, () => g.thick(55, 42, 56, 61, 2.2, C.wood, 3)); part(g, () => g.poly([[37, 26], [51, 26], [51, 31], [46, 37], [40, 33]], K.greyH, 5)); glasses(g); } });
redo('friend', 6, 1.2, (g, p) => {                    // två lika stora barn med armarna om varandra
  const b = abs(sin(p * PI)) * 1.5; shadow(g, 19, 61, 8); shadow(g, 45, 61, 8);
  person(g, 19, 60 - b, 0.76, { a: { handB: [58, 34], bendB: [0, -2], handF: [26, 27], bendF: [-2, -1] }, face: 'grin joy' });
  person(g, 45, 60 - b, 0.76, { flip: true, look: FRIEND, shirt: K.shirtO, a: { handB: [58, 34], bendB: [0, -2], handF: [26, 27], bendF: [-2, -1] }, face: 'grin joy' });
});
still('baby', (g) => {                                // sitter i ljusblå sparkdräkt med napp
  shadow(g, 32, 61, 18);
  part(g, () => { g.ell(18, 55, 9, 6, K.onesie); g.ell(46, 55, 9, 6, K.onesie); g.ell(32, 46, 14, 14, K.onesie, 1.2); }); part(g, () => { g.ell(15, 43, 4.5, 6.5, K.onesie); g.ell(49, 43, 4.5, 6.5, K.onesie); g.ell(13, 49, 3.4, 3.4, K.baby, 1.2); g.ell(51, 49, 3.4, 3.4, K.baby, 1.2); });
  part(g, () => { g.ell(14.5, 24, 3.6, 4, K.baby, 1.2); g.ell(49.5, 24, 3.6, 4, K.baby, 1.2); g.ell(32, 21, 18, 17, K.baby, 1.2); });
  part(g, () => { g.ell(33, 6, 3.6, 3, C.stem, false, (dx, dy, d) => d > 0.3, 3); g.rect(29, 6, 3, 2, C.stem, 3); }, true);
  part(g, () => { for (const x of [23, 37]) { g.rect(x, 19, 4, 5, C.ink, 0); g.rect(x, 19, 2, 2, C.white, 5); } g.ell(19, 28, 3, 2, C.pink, false, null, 4); g.ell(45, 28, 3, 2, C.pink, false, null, 4); }, true);
  part(g, () => { g.ell(32, 30, 5.5, 3.8, C.gold, true); g.ell(32, 30.5, 2.2, 2, C.red, false, null, 4); });
});

// ---------- djur ----------
still('wolf', (g) => {                                // varghuvud framifrån: spetsiga öron, gula ögon, tänder
  part(g, () => { g.poly([[10, 28], [9, 2], [27, 15]], K.wolf, 3); g.poly([[54, 28], [55, 2], [37, 15]], K.wolf, 3); }); part(g, () => { g.poly([[14, 20], [13, 8], [22, 16]], K.wolfD, 1); g.poly([[50, 20], [51, 8], [42, 16]], K.wolfD, 1); }, true);
  part(g, () => { g.poly([[8, 26], [20, 13], [44, 13], [56, 26], [61, 42], [50, 44], [42, 56], [22, 56], [14, 44], [3, 42]], K.wolf, 3); });
  part(g, () => { g.poly([[7, 41], [15, 34], [27, 36], [24, 50], [15, 43]], K.wolfL, 4); g.poly([[57, 41], [49, 34], [37, 36], [40, 50], [49, 43]], K.wolfL, 4); g.poly([[28, 13], [36, 13], [33, 30], [31, 30]], K.wolfD, 2); }, true);
  part(g, () => { g.poly([[24, 34], [40, 34], [44, 51], [37, 60], [27, 60], [20, 51]], K.wolfL, 4); });
  part(g, () => { g.poly([[14, 25], [27, 31], [25, 34], [17, 32]], K.eyeY, 4); g.poly([[50, 25], [37, 31], [39, 34], [47, 32]], K.eyeY, 4); g.rect(21, 29, 3, 4, C.ink, 0); g.rect(40, 29, 3, 4, C.ink, 0); });
  part(g, () => g.ell(32, 41, 5.5, 4, C.ink, true)); part(g, () => { g.line(32, 45, 32, 49, C.ink, 0); g.line(24, 51, 32, 49, C.ink, 0); g.line(40, 51, 32, 49, C.ink, 0); }, true);
  part(g, () => { g.poly([[25, 51], [29, 50], [27, 57]], C.white, 5); g.poly([[39, 51], [35, 50], [37, 57]], C.white, 5); });
});
still('seal', (g) => {                                // säl på ett isflak, huvudet högt
  part(g, () => { g.ell(32, 57, 30, 6, C.snow, false, null, 4); g.rect(6, 57, 52, 3, K.iceB, 4); });
  part(g, () => { g.poly([[8, 50], [1, 40], [9, 42], [13, 38], [16, 49]], K.seal, 2); g.poly([[12, 54], [20, 42], [34, 34], [48, 34], [50, 54]], K.seal, 3); g.ell(44, 40, 10, 15, K.seal, 1.2); g.ell(43, 19, 13, 12.5, K.seal, 1.2); });
  part(g, () => { g.ell(47, 44, 6, 10, K.sealL, false, null, 4); g.ell(48, 24, 6.5, 5, K.sealL, false, null, 5); }, true);
  part(g, () => { g.poly([[38, 48], [30, 56], [41, 57], [46, 50]], K.seal, 2); });
  part(g, () => { g.rect(37, 14, 5, 6, C.ink, 0); g.rect(50, 14, 4, 6, C.ink, 0); g.rect(37, 14, 2, 2, C.white, 5); g.rect(50, 14, 2, 2, C.white, 5); g.ell(49, 21.5, 2.6, 1.8, C.ink, false, null, 0); g.line(49, 23, 49, 25, C.ink, 0); g.line(46, 26, 49, 25, C.ink, 0); g.line(52, 26, 49, 25, C.ink, 0); for (const y of [24, 27]) { g.line(56, y, 62, y - 1 + (y - 24) * 0.6, C.white, 5); g.line(42, y, 36, y - 1 + (y - 24) * 0.6, C.white, 5); } g.dot(28, 42, K.wolfD, 2); g.dot(22, 47, K.wolfD, 2); g.dot(32, 46, K.wolfD, 2); }, true);
});
redo('whale', 6, 1.2, (g, p) => {                     // stor blå val med vattenstråle
  part(g, () => { const h = 12 + abs(sin(p * PI)) * 3; g.rect(22, 19 - h + 4, 3, h - 2, C.water, 5); g.ell(17, 18 - h + 4, 5, 3, C.water, false, null, 5); g.ell(30, 18 - h + 4, 5, 3, C.water, false, null, 5); for (const [x, o] of [[11, 0], [36, 0.5]]) g.rect(x, 9 + fract(p + o) * 9, 2, 3, C.water, 5); });
  part(g, () => { g.poly([[44, 40], [56, 30], [52, 18], [59, 23], [64, 17], [63, 32], [54, 48]], K.whale, 2); g.ell(27, 37, 25, 18, K.whale, 1.2); g.poly([[34, 26], [58, 34], [50, 50], [30, 54]], K.whale, 3); });
  part(g, () => { g.ell(24, 45, 20, 9, K.whaleL, false, (dx, dy) => dy > -0.35, 4); }, true); part(g, () => { for (let i = 0; i < 5; i++) g.line(10 + i * 6, 47, 12 + i * 6, 52, K.whale, 2); }, true);
  part(g, () => { g.rect(12, 32, 4, 5, C.ink, 0); g.rect(12, 32, 2, 2, C.white, 5); g.line(4, 41, 14, 42, C.ink, 0); }, true); part(g, () => g.poly([[28, 44], [38, 56], [26, 54]], K.whale, 2));
  part(g, () => { for (let i = 0; i < 6; i++) g.ell((i * 12 + p * 12) % 72 - 2, 61, 7, 5, C.water, false, null, i % 2 ? 4 : 3); });
});

// ---------- motsatser ----------
function pencilH(g, x, y, L, on) {                    // liggande penna, spetsen åt höger. on = den som menas, annars grå
  const c = on ? C.pencil : K.dimL; part(g, () => { g.rect(x, y, 5, 9, on ? C.pink : K.dim, 3); g.rect(x + 5, y, 3, 9, on ? C.stone : K.dim, 4); g.rect(x + 8, y, L - 17, 9, c, 3); g.rect(x + 8, y, L - 17, 3, c, 4); g.poly([[x + L - 9, y], [x + L, y + 4.5], [x + L - 9, y + 9]], on ? C.plank : K.dim, 4); g.poly([[x + L - 3.4, y + 3], [x + L, y + 4.5], [x + L - 3.4, y + 6]], on ? C.ink : K.dim, 1); });
}
still('long', (g) => { pencilH(g, 2, 16, 60, true); span(g, 2, 62, 33); pencilH(g, 2, 46, 24, false); });
still('short', (g) => { pencilH(g, 2, 12, 60, false); pencilH(g, 2, 32, 24, true); span(g, 2, 26, 50); });
const rainOn = (g, p, skip = () => false) => part(g, () => { for (let i = 0; i < 16; i++) { const x = (i * 13) % 62 + 1, y = fract(p + i * 0.37) * 58; if (!skip(x, y)) g.rect(x, y, 1.5, 4, C.water, 5); } }, true);
redo('wet', 6, 0.7, (g, p) => {                       // genomblöt i regnet utan paraply, droppar och en pöl
  rainOn(g, p); part(g, () => { g.ell(32, 60, 24, 3.6, C.water, false, null, 4); g.ell(32, 60, 14 + p * 8, 2.2, C.foam, false, (dx, dy, d) => d > 0.7, 5); }, true);
  person(g, 32, 60, 0.9, { a: { handB: [51, 44], bendB: [2, 1], handF: [28, 44], bendF: [-2, 1] }, face: 'o sadbrow', extra: (t) => { part(t, () => { for (const [x, y] of [[31, 12], [37, 10], [44, 11], [50, 16]]) t.poly([[x, y], [x + 3, y], [x + 1.5, y + 7]], C.water, 4); }); } });
  part(g, () => { for (const [x, o] of [[21, 0], [27, 0.5], [40, 0.25], [46, 0.75], [17, 0.6]]) g.ell(x, 34 + fract(p + o) * 24, 1.4, 2, C.water, false, null, 4); }, true);
});
redo('dry', 6, 0.7, (g, p) => {                       // torr och glad under ett stort paraply, regnet runt om
  rainOn(g, p, (x, y) => x > 8 && x < 58 && y > 12);
  person(g, 29, 60, 0.78, { a: { handB: [52, 34], bendB: [2, 1] }, face: 'grin joy' });
  part(g, () => g.thick(39.5, 18, 39.5, 42, 2, C.stem, 3)); part(g, () => { g.ell(33, 21, 28, 17, K.umb, false, (dx, dy) => dy < 0, 3); g.ell(33, 21, 9, 17, C.white, false, (dx, dy) => dy < 0, 5); g.rect(32, 1, 2, 4, C.stem, 3); });
  part(g, () => { g.ell(4, 60, 6, 2, C.water, false, null, 4); g.ell(61, 60, 5, 2, C.water, false, null, 4); }, true);
});
redo('heavy', 6, 0.5, (g, p) => {                     // sliter i en stor vikt som inte rör sig, röd i ansiktet, svettas
  const s = floor(p * 6) % 2;
  shadow(g, 42, 61, 19); part(g, () => { g.ell(42, 34, 9, 8, K.iron, true, (dx, dy, d) => d > 0.32); g.poly([[27, 40], [57, 40], [62, 60], [22, 60]], K.iron, 3); }); part(g, () => { digit(g, '1', 30, 45, 2, C.white); digit(g, '0', 37, 45, 2, C.white); digit(g, '0', 45, 45, 2, C.white); }, true);
  person(g, 15 - s * 0.6, 60, 0.8, { ang: -0.16, a: { handB: [62, 33], bendB: [0, 2], handF: [58, 34], bendF: [0, 2] }, face: 'chew sadbrow shut' }); recolor(g, R(SKIN), K.hotFace);
  part(g, () => { const u = p; g.ell(4 - u * 3, 18 + u * 5, 1.2, 1.8, C.water, true); g.ell(23 + u * 4, 11 + u * 3, 1.2, 1.8, C.water, true); }, true);
});
redo('light', 8, 2, (g, p) => {                       // lyfter en fjäder med ett finger, hur lätt som helst
  const y = sin(p * TAU) * 2; shadow(g, 24, 61, 9);
  person(g, 24, 60, 0.86, { a: { handB: [55, 25], bendB: [2, 1] }, face: 'smile' });
  g.push(45, 14 + y, 0.5 + sin(p * TAU) * 0.12, 1);
  part(g, () => { g.poly([[0, 14], [-7, 4], [-6, -8], [0, -15], [6, -8], [7, 4]], K.feather, 4); g.poly([[0, 14], [0, -15], [6, -8], [7, 4]], K.feather, 3); }); part(g, () => { g.line(0, 16, 0, -12, C.grey, 2); for (const a of [-6, -1, 4]) { g.line(0, a + 3, -5, a, C.grey, 3); g.line(0, a + 3, 4, a, C.grey, 3); } }, true);
  g.pop();
});
redo('loud', 4, 0.32, (g, p) => {                     // ropar i en megafon så att det skakar
  const s = floor(p * 4) % 2; person(g, 14, 61, 0.84, { a: { handB: [55, 30], bendB: [1, 2] }, face: 'wail shut' });
  part(g, () => { g.poly([[26, 26], [42, 14 - s], [42, 46 + s], [26, 35]], K.horn, 3); g.rect(22, 26, 5, 9, C.red, 3); }); part(g, () => g.ell(42, 30, 3.4, 16.5 + s, C.red, true));
  for (const [y0, y1, r] of [[8, 2, 0], [30, 30, 1], [52, 59, 0]]) part(g, () => { const x = 49 + s; g.poly([[x, y0 - 3], [x + 6, (y0 + y1) / 2 - 3], [x + 5, (y0 + y1) / 2], [x + 14, y1], [x + 5, (y0 + y1) / 2 + 4], [x + 6, (y0 + y1) / 2 + 1], [x, y0 + 3]], C.white, 5); });
});
still('quiet', (g) => {                               // stort ansikte med fingret framför munnen
  g.push(28, 34, 0, 1.72); g.push(-41, -26);
  drawHero(g, { skin: SKIN, hair: '#6b4426', style: 'short' }, {}, { noPet: true, noFx: true, noShadow: true, t: 0, legs: standLegs, handF: [30, 46], handB: [47, 46] }); drawFace(g, 'soft', 0, R(SKIN)); for (const [x, y] of [[45, 28], [46, 28]]) hpx(g, x, y, C.dark, 0);
  part(g, () => { g.ell(47, 37, 4.4, 3.8, C.skin, 1.2); g.rect(44.8, 25, 2.6, 11, C.skin, 4); g.ell(46.1, 25, 1.3, 1.3, C.skin, false, null, 4); }); g.pop(); g.pop();
  part(g, () => { for (const [x, y, s] of [[50, 16, 1], [57, 10, 1.4]]) { g.rect(x, y, 3 * s + 1, 1.4, C.white, 5); g.rect(x, y, 1.4, 3, C.white, 5); g.rect(x, y + 2.6, 3 * s + 1, 1.4, C.white, 5); g.rect(x + 3 * s - 0.4, y + 2.6, 1.4, 3, C.white, 5); g.rect(x, y + 5.2, 3 * s + 1, 1.4, C.white, 5); } });
});

// ---------- känslor och egenskaper ----------
redo('scared', 4, 0.24, (g, p) => {                   // darrar med händerna mot kinderna, en stor spindel hänger framför
  const s = floor(p * 4) % 2; shadow(g, 20, 61, 8);
  person(g, 19 + s, 60, 0.88, { ang: -0.08, a: { handB: [50, 27], bendB: [3, 3], handF: [35, 29], bendF: [-3, 3] }, face: 'wail sadbrow' }); recolor(g, R(SKIN), C.paleSkin);
  part(g, () => g.rect(51, 0, 1, 20, C.white, 4), true); part(g, () => { for (const [a, b, c, d] of [[42, 22, 38, 34], [44, 28, 42, 39], [60, 22, 63, 34], [58, 28, 60, 39]]) { g.thick(51, 27, a, b, 1.6, C.ink, 2); g.thick(a, b, c, d, 1.6, C.ink, 2); } g.ell(51.5, 27, 8, 8, C.ink, true); });
  part(g, () => { g.rect(46, 26, 4, 4, C.red, 4); g.rect(53, 26, 4, 4, C.red, 4); g.rect(48, 32, 1.4, 3, C.white, 5); g.rect(54, 32, 1.4, 3, C.white, 5); }, true);
});
redo('brave', 6, 1.6, (g, p) => {                     // står rakryggad och ler framför ett stort skuggmonster
  const b = sin(p * TAU); part(g, () => { g.ell(46, 34, 18, 27 + b, K.wolfD, false, null, 1); g.rect(28, 40, 36, 22, K.wolfD, 1); g.poly([[31, 18], [32, 4], [42, 12]], K.wolfD, 1); g.poly([[61, 18], [60, 4], [50, 12]], K.wolfD, 1); });
  part(g, () => { g.poly([[36, 22], [45, 26], [37, 29]], C.red, 4); g.poly([[59, 22], [50, 26], [58, 29]], C.red, 4); g.rect(37, 36, 20, 7, K.dark, 0); for (let i = 0; i < 5; i++) { g.poly([[37 + i * 4, 36], [41 + i * 4, 36], [39 + i * 4, 40]], C.white, 5); g.poly([[37 + i * 4, 43], [41 + i * 4, 43], [39 + i * 4, 40]], C.white, 5); } }, true);
  shadow(g, 17, 61, 8); part(g, () => g.poly([[13, 38], [18, 38], [12 - b, 58], [2 - b, 56]], C.red, 3)); person(g, 17, 60, 0.74, { a: { handB: [47, 41], bendB: [5, 1], handF: [33, 41], bendF: [-5, 1] }, face: 'grin' }); star4(g, 9, 12, 5);
});
redo('angry', 4, 0.4, (g, p) => {                     // rött ansikte, arga ögonbryn, ånga ur öronen
  const s = floor(p * 4) % 2; g.push(31 + (s ? 0.6 : 0), 33, 0, 1.5); g.push(-40, -27);
  drawHero(g, { skin: SKIN, hair: '#6b4426', style: 'short' }, {}, { noPet: true, noFx: true, noShadow: true, noScarf: true, t: 0, legs: standLegs, handF: [30, 45], handB: [50, 45] }); drawFace(g, 'soft', 0, R(SKIN));
  for (const [x, y] of [[40, 19], [41, 20], [42, 20], [43, 21], [44, 22], [50, 19], [49, 20], [48, 20], [47, 21], [46, 22]]) hpx(g, x, y, C.dark, 0);
  for (let x = 43; x <= 48; x++) { hpx(g, x, 28, C.dark, 0); hpx(g, x, 31, C.dark, 0); } for (const x of [43, 48]) for (const y of [29, 30]) hpx(g, x, y, C.dark, 0); for (let x = 44; x <= 47; x++) { hpx(g, x, 29, C.white, 5); hpx(g, x, 30, C.white, 4); }
  g.pop(); g.pop(); recolor(g, R(SKIN), C.red);
  for (const [x, d] of [[8, -1], [56, 1]]) for (let i = 0; i < 2; i++) { const u = fract(p + i / 2); part(g, () => g.ell(x + d * u * 5, 16 - u * 12, 2.5 + u * 2.5, 2 + u * 2, C.white, false, null, 5)); }
});
redo('tired', 6, 2.4, (g, p) => {                     // gäspar stort med hängande armar och halvslutna ögon
  const y = p < 0.6; shadow(g, 30, 61, 9);
  person(g, 30, 61, 0.96, { ang: 0.1, a: { handB: y ? [50, 32] : [48, 49], bendB: y ? [3, 2] : [1, 1], handF: [31, 49], bendF: [-1, 1] }, face: y ? 'wail shut' : 'frown shut', extra: (t) => { for (const x of [42, 43, 47, 48]) hpx(t, x, 26, C.purple, 2, R(SKIN)); } });
  part(g, () => { for (const [x, y0] of [[52, 14], [57, 7]]) { g.ell(x, y0 + (1 - p) * 3, 2, 2, C.white, false, (dx, dy, d) => d > 0.3, 5); } }, true);
});
redo('strong', 6, 1.2, (g, p) => {                    // håller en stor skivstång rakt över huvudet, ler
  const b = sin(p * TAU) * 0.8; shadow(g, 32, 61, 10);
  part(g, () => g.rect(6, 12 + b, 52, 2.4, C.steel || C.grey, 4)); part(g, () => { for (const x of [6, 53]) { g.rect(x, 2 + b, 5, 22, K.iron, 3); } for (const x of [12, 48]) g.rect(x, 5 + b, 4, 16, C.red, 3); });
  person(g, 31, 60, 0.82, { a: { handB: [54, 3 + b], bendB: [3, 0], handF: [26, 3 + b], bendF: [-3, 0] }, face: 'grin' }); star4(g, 8, 38, 4); star4(g, 56, 38, 4);
});
redo('funny', 6, 1.0, (g, p) => {                     // clown: rött hår, röd näsa, tungan ute, bollar i luften
  const w = sin(p * TAU) * 0.08; shadow(g, 32, 61, 10);
  person(g, 32, 60, 0.9, { ang: w, look: { hair: '#ff7a1f', style: 'curly' }, shirt: K.shirtG, a: { handB: [56, 34], bendB: [2, 2], handF: [24, 34], bendF: [-2, 2] }, face: 'tongue joy', extra: (t) => { part(t, () => t.ell(46, 26, 2.8, 2.6, C.red, true)); part(t, () => { t.poly([[42, 36], [36, 33], [36, 39]], C.gold, 4); t.poly([[42, 36], [48, 33], [48, 39]], C.gold, 4); }); } });
  [[C.blue, 0], [C.gold, 1 / 3], [C.purple, 2 / 3]].forEach(([c, o]) => { const u = fract(p + o); ball(g, 10 + u * 44, 14 - sin(u * PI) * 9 + abs(u - 0.5) * 14, 3, c); });
});
const eq = (g, no) => part(g, () => { g.rect(27, 27, 10, 3, C.gold, 5); g.rect(27, 34, 10, 3, C.gold, 5); if (no) g.thick(28, 42, 36, 22, 2.6, C.red, 4); });
still('same', (g) => { ball(g, 13, 32, 12, C.blue); ball(g, 51, 32, 12, C.blue); eq(g); });
still('different', (g) => { ball(g, 13, 32, 12, C.blue); part(g, () => { g.poly([[51, 17], [55, 27], [64, 28], [57, 35], [60, 45], [51, 39], [42, 45], [45, 35], [38, 28], [47, 27]], C.gold, 4); }); eq(g, true); });

// ---------- var saker är: samma boll och låda som i in, on och under ----------
redo('next_to', 6, 1.4, (g, p) => { const u = p === 0 ? 1 : ease(min(1, p * 1.5)), x = lerp(70, 51, u); shadow(g, 23, 60, 16); box(g, 6, 34, 30, 24); shadow(g, x, 60, 7); ball(g, x, 52, 7.5, C.red); arrow(g, 51, 34, 1); });
redo('behind', 6, 1.4, (g, p) => { const u = p === 0 ? 1 : ease(min(1, p * 1.5)), y = lerp(12, 28, u); shadow(g, 32, 60, 18); ball(g, 32, y, 10, C.red); box(g, 14, 33, 36, 26); });

// ---------- talen över tio: siffror på en blå ruta, som siffrorna 1 till 10 ----------
const num = (id, s, k) => still(id, (g) => { part(g, () => { g.rect(6, 4, 52, 56, K.tile, 3); g.rect(4, 6, 56, 52, K.tile, 3); }); part(g, () => { g.rect(7, 7, 50, 22, K.tile, 4); }, true); const w = (s.length * 4 - 1) * k; [...s].forEach((ch, i) => { part(g, () => 0); digit(g, ch, 32 - w / 2 + i * 4 * k, 32 - 2.5 * k, k, C.white); }); });
num('eleven', '11', 6); num('twelve', '12', 6); num('twenty', '20', 6); num('hundred', '100', 4.6);
