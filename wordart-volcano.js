// Ordbilderna till värld 5, Sentence Volcano (2026-12-25): 18 ord. Se wordart-winter.js, som har reglerna och figurerna.
// Figurerna i PEOPLE är samma personer som i övningen Vem är det? (who.js), så att barnet känner igen dem.
import { redo, H } from './wordart.js';
import { ramp as R } from './pixel.js';
import { person } from './wordart-winter.js';

const { sin, cos, PI, TAU, abs, max, min, floor, round, ease, fract, C, part, shadow, ground, ball, star4, sparkle, arrow, box } = H;
const still = (id, draw) => redo(id, 1, 0, draw);
const K = { orange: R('#e07a2e'), pink: R('#e85a9a'), blue: R('#3f74e0'), green: R('#2f9a6a'), scale: R('#4fae5a'), belly: R('#f2e2a0'), wing: R('#d8683a'), horn: R('#ece4cf'), bot: R('#9fb4cc'), botD: R('#5f7390'), glow: R('#5fe0ff'), glass: R('#bfe8ff'), bus: R('#f2b632'), train: R('#d8433b'), dark: R('#2b2740'),
  tyre: R('#34313f'), steel: R('#8b97ad'), candy: R('#ff5f9a'), mint: R('#6fe0c0'), mud: R('#7a5230'), mudD: R('#5a3a20'), cup: R('#5a8fe0'), juice: R('#ff9a2a'), phone: R('#34405c'), cap: R('#3fae6a') };

// ---------- personerna ----------
const skirt = (c, y1 = 54) => (t) => part(t, () => t.poly([[34, 42], [45, 42], [50, y1], [29, y1]], c, 3));
const tache = (t) => part(t, () => t.poly([[42.5, 27], [49.5, 27], [51, 29.4], [46, 28.6], [41, 29.4]], R('#4a2f1c'), 3), true);
export const PEOPLE = {
  boy: { k: 0.78, look: { skin: '#e9b48c', hair: '#4a2f1c', style: 'short' }, shirt: K.orange },
  girl: { k: 0.78, look: { skin: '#e9b48c', hair: '#c9622f', style: 'long' }, shirt: K.pink, extra: skirt(K.pink) },
  man: { k: 1, look: { skin: '#d9a07a', hair: '#4a2f1c', style: 'sidepart' }, shirt: K.blue, extra: (t) => { tache(t); part(t, () => t.poly([[41, 35], [44, 35], [45, 44], [42.5, 47], [40, 44]], C.red, 3), true); } },
  woman: { k: 1, look: { skin: '#d9a07a', hair: '#2f2430', style: 'long' }, shirt: K.green, extra: (t) => { skirt(K.green, 57)(t); part(t, () => { for (const x of [36, 39, 42]) t.rect(x, 35, 2, 2, C.gold, 5); }, true); } },
};
const who = (g, id, x, y, k, o = {}) => { const p = PEOPLE[id]; person(g, x, y, p.k * k, { ...p, ...o, extra: (t) => { if (p.extra) p.extra(t); if (o.extra) o.extra(t); } }); };

redo('boy', 6, 1.4, (g, p) => {                       // en pojke studsar en boll
  const u = abs(sin(p * PI)); shadow(g, 25, 61, 9); shadow(g, 52, 61, 5);
  who(g, 'boy', 25, 60, 1.18, { a: { handB: [54, 40 + u * 3], bendB: [1, 2] }, face: 'grin' }); ball(g, 52, 54 - (1 - u) * 14, 6, C.blue);
});
redo('girl', 6, 1.8, (g, p) => {                      // en flicka med en ballong
  const s = sin(p * TAU) * 1.5; shadow(g, 25, 61, 9);
  part(g, () => g.line(44, 36, 52 + s, 20, C.white, 4), true); part(g, () => { g.ell(52 + s, 12, 8.5, 10, C.red, 1.2); g.poly([[50 + s, 23], [54 + s, 23], [52 + s, 20]], C.red, 2); }); part(g, () => g.ell(49 + s, 8, 2, 3, C.white, false, null, 5), true);
  who(g, 'girl', 25, 60, 1.18, { a: { handB: [56, 34], bendB: [2, 1] }, face: 'grin' });
});
still('man', (g) => {                                 // vuxen: slips, mustasch och portfölj
  shadow(g, 30, 62, 12); part(g, () => { g.rect(43, 45, 17, 12, C.stem, 3); g.rect(43, 49, 17, 1.5, C.stem, 1); g.rect(50, 48, 3, 4, C.gold, 5); g.ell(51.5, 45, 4, 3.4, C.stem, false, (dx, dy, d) => d > 0.35 && dy < 0, 2); });
  who(g, 'man', 28, 61, 0.98, { a: { handB: [55, 45], bendB: [2, 1] }, face: 'smile' });
});
still('woman', (g) => {                               // vuxen: lång klänning, halsband och handväska
  shadow(g, 30, 62, 12); part(g, () => { g.ell(52, 42, 6, 7, C.purple, false, (dx, dy, d) => d > 0.5 && dy < 0.2, 3); g.poly([[43, 44], [61, 44], [59, 56], [45, 56]], C.purple, 3); g.rect(50, 43, 4, 4, C.gold, 5); });
  who(g, 'woman', 28, 61, 0.98, { a: { handB: [57, 38], bendB: [2, 1] }, face: 'smile' });
});

// ---------- saker och djur ----------
redo('dragon', 6, 1.6, (g, p) => {                    // snäll grön drake som sprutar en liten eldslåga
  const w = sin(p * TAU) * 3, f = p < 0.5; shadow(g, 38, 61, 20);
  part(g, () => g.poly([[42, 32], [46, 8 + w], [62, 4 + w], [58, 17 + w], [63, 26 + w], [52, 30]], K.wing, 3)); part(g, () => { g.line(44, 30, 60, 6 + w, K.wing, 1); g.line(46, 31, 60, 25 + w, K.wing, 1); }, true);
  part(g, () => { g.thick(50, 50, 60, 54, 7, K.scale, 2); g.thick(59, 54, 61, 44, 4, K.scale, 2); g.poly([[57, 45], [61, 37], [64, 45]], K.wing, 3); });
  part(g, () => { g.ell(41, 46, 14, 13, K.scale, 1.2); g.thick(34, 40, 24, 24, 11, K.scale, 3); }); part(g, () => g.ell(36, 48, 8, 10, K.belly, false, null, 4), true);
  part(g, () => { for (const x of [31, 46]) { g.rect(x, 53, 8, 7, K.scale, 2); g.ell(x + 2, 60, 6, 2.6, K.scale, false, null, 3); } });
  part(g, () => { g.poly([[26, 13], [31, 3], [33, 14]], K.horn, 4); g.poly([[19, 11], [22, 2], [26, 12]], K.horn, 5); });
  part(g, () => { g.ell(23, 18, 11, 9, K.scale, 1.2); g.ell(14, 22, 8, 5.5, K.scale, 1.2); }); part(g, () => { g.rect(18, 14, 5, 6, C.white, 5); g.rect(18, 16, 3, 4, C.ink, 0); g.dot(9, 20, C.ink, 0); g.line(9, 25, 19, 25, C.ink, 0); }, true);
  for (const [x, y] of [[36, 26], [40, 31], [34, 19]]) part(g, () => g.poly([[x, y + 3], [x + 5, y - 3], [x + 5, y + 5]], K.wing, 3));
  if (f) part(g, () => { g.poly([[7, 25], [0, 21 + w], [2, 28], [0, 34 - w], [8, 29]], C.red, 4); g.poly([[7, 26], [3, 26], [4, 30], [8, 28]], C.gold, 5); });
});
redo('robot', 4, 1.2, (g, p) => {                     // rund vänlig robot med antenn
  const b = floor(p * 4) % 2, arm = sin(p * TAU) * 5; shadow(g, 32, 61, 17);
  part(g, () => { g.rect(31, 3, 2, 8, K.botD, 3); g.ell(32, 4, 3, 3, C.red, false, null, b ? 5 : 3); });
  part(g, () => { g.thick(17, 38, 8, 34 - arm, 4.5, K.botD, 3); g.ell(7, 32 - arm, 4.5, 4.5, K.bot, 1.2); g.thick(47, 38, 56, 44, 4.5, K.botD, 3); g.ell(57, 46, 4.5, 4.5, K.bot, 1.2); });
  part(g, () => { for (const x of [21, 36]) { g.rect(x, 52, 7, 7, K.botD, 2); g.rect(x - 2, 57, 11, 4, K.bot, 3); } });
  part(g, () => { g.rect(16, 32, 32, 21, K.bot, 3); g.rect(18, 31, 28, 23, K.bot, 3); g.rect(16, 32, 5, 20, K.bot, 4); }); part(g, () => { g.rect(23, 37, 18, 10, K.botD, 1); g.rect(25, 39, 4, 6, C.red, 4); g.rect(30, 39, 4, 6, C.gold, 5); g.rect(35, 39, 4, 6, C.leaf, 4); }, true);
  part(g, () => { g.rect(13, 11, 38, 19, K.bot, 4); g.rect(15, 10, 34, 21, K.bot, 4); g.rect(10, 17, 4, 7, K.botD, 3); g.rect(50, 17, 4, 7, K.botD, 3); }); part(g, () => { g.rect(18, 14, 28, 12, K.dark, 1); g.ell(26, 20, 3.4, 3.8, K.glow, false, null, 5); g.ell(38, 20, 3.4, 3.8, K.glow, false, null, 5); g.rect(29, 24, 6, 1, K.glow, 4); }, true);
});
const wheel = (g, x, y, r, p) => { part(g, () => g.ell(x, y, r, r, K.tyre, 1.2)); part(g, () => { g.ell(x, y, r * 0.5, r * 0.5, K.steel, false, null, 4); g.rect(x + cos(p * TAU) * r * 0.4 - 0.5, y + sin(p * TAU) * r * 0.4 - 0.5, 2, 2, K.tyre, 1); }, true); };
redo('bus', 4, 0.6, (g, p) => {                       // gul buss från sidan med passagerare
  const b = floor(p * 4) % 2 * 0.6; part(g, () => { g.rect(0, 58, 64, 5, C.stone, 2); for (let i = 0; i < 4; i++) g.rect((i * 18 + (1 - p) * 18) % 72 - 6, 60, 8, 1, C.white, 5); }, true);
  part(g, () => { g.rect(2, 14 - b, 58, 39, K.bus, 3); g.rect(4, 12 - b, 55, 42, K.bus, 3); g.rect(4, 12 - b, 54, 5, K.bus, 5); g.rect(2, 41 - b, 59, 3, K.dark, 1); });
  part(g, () => { for (const x of [7, 19, 31]) { g.rect(x, 20 - b, 10, 13, K.glass, 5); } g.rect(44, 19 - b, 15, 17, K.glass, 5); g.rect(56, 44 - b, 4, 4, C.white, 5); g.rect(2, 46 - b, 3, 4, C.red, 4);
    for (const [x, c] of [[12, '#4a2f1c'], [24, '#c9622f'], [36, '#2f2430']]) { g.ell(x, 28 - b, 3.6, 4, C.skin, false, null, 4); g.rect(x - 4, 23 - b, 8, 3, R(c), 3); } g.ell(51, 29 - b, 4, 4.4, C.skin, false, null, 4); g.rect(47, 23 - b, 9, 3, K.blue, 3); }, true);
  wheel(g, 15, 54, 6.5, p); wheel(g, 47, 54, 6.5, p);
});
redo('train', 6, 1.0, (g, p) => {                     // rött ånglok med rök, på räls
  part(g, () => { g.rect(0, 59, 64, 2, K.steel, 3); for (let i = 0; i < 9; i++) g.rect(i * 8 - p * 8, 61, 4, 2, C.stem, 2); }, true);
  for (let i = 0; i < 3; i++) { const u = fract(p + i / 3); part(g, () => g.ell(50 - u * 26, 10 - u * 5, 3 + u * 4, 2.6 + u * 3, C.white, false, null, 5)); }
  part(g, () => { g.rect(47, 13, 7, 16, K.dark, 2); g.rect(45, 11, 11, 4, K.dark, 3); }); part(g, () => { g.rect(34, 22, 6, 7, C.gold, 4); g.ell(37, 22, 3, 3, C.gold, false, null, 5); });
  part(g, () => { g.rect(26, 28, 32, 19, K.train, 3); g.rect(26, 28, 32, 5, K.train, 5); g.ell(58, 37.5, 4, 9.5, K.dark, 1.2); }); part(g, () => { g.rect(34, 28, 2, 19, C.gold, 4); g.rect(46, 28, 2, 19, C.gold, 4); }, true);
  part(g, () => { g.rect(4, 17, 24, 32, K.train, 2); g.rect(1, 13, 30, 5, K.dark, 2); }); part(g, () => { g.rect(9, 22, 14, 12, K.glass, 5); g.ell(16, 29, 4, 4.4, C.skin, false, null, 4); g.rect(12, 23, 8, 3, K.blue, 3); }, true);
  part(g, () => g.poly([[52, 47], [64, 58], [50, 58]], C.gold, 3)); wheel(g, 11, 53, 6.5, p); wheel(g, 27, 53, 6.5, p); wheel(g, 42, 54, 5, p); part(g, () => { const a = p * TAU; g.thick(11 + cos(a) * 3, 53 + sin(a) * 3, 27 + cos(a) * 3, 53 + sin(a) * 3, 2, K.steel, 5); });
});
still('candy', (g) => {                               // en klubba, en karamell i papper och en polkagris
  part(g, () => g.thick(20, 30, 29, 61, 3, C.white, 4)); part(g, () => g.ell(18, 19, 16, 16, K.candy, 1.2)); part(g, () => { for (let i = 0; i < 46; i++) { const a = i * 0.33, r = 1 + i * 0.29; g.rect(18 + cos(a) * r, 19 + sin(a) * r, 2, 2, C.white, 5); } }, true);
  part(g, () => { g.poly([[36, 40], [28, 32], [27, 46]], K.mint, 4); g.poly([[56, 40], [63, 31], [63, 48]], K.mint, 4); g.ell(46, 40, 11, 9, K.mint, 1.2); }); part(g, () => { for (const x of [40, 46, 52]) g.line(x, 33, x - 3, 47, C.white, 5); }, true);
  part(g, () => { g.ell(49, 14, 8, 8, C.gold, false, (dx, dy, d) => d > 0.35 && dy < 0.1, 3); }); part(g, () => { g.ell(9, 53, 7, 7, C.gold, 1.2); g.ell(9, 53, 3, 3, C.red, false, null, 4); });
  part(g, () => g.rect(41, 13, 4, 14, C.red, 4)); part(g, () => { for (const y of [15, 20, 25]) g.rect(41, y, 4, 2, C.white, 5); }, true);
});
redo('toy', 6, 1.2, (g, p) => {                       // en leksakslåda: snurra, bygglotsar och en gul anka
  const s = sin(p * TAU); shadow(g, 32, 61, 27);
  const cube = (x, y, c, ch) => { part(g, () => g.rect(x, y, 16, 16, c, 3)); part(g, () => { g.rect(x + 2, y + 2, 12, 12, c, 5); g.rect(x + 5, y + 5, 6, 6, c, 1); }, true); }; cube(3, 45, C.blue); cube(20, 45, C.red); cube(11, 29, C.leaf);
  g.push(48, 60, s * 0.16, 1); part(g, () => { g.poly([[-3, -5], [3, -5], [0, 1]], K.steel, 3); g.poly([[-14, -20], [14, -20], [4, -5], [-4, -5]], C.purple, 3); g.ell(0, -20, 14, 5, C.gold, 1.2); g.rect(-1.5, -33, 3, 11, C.red, 4); g.ell(0, -34, 3.4, 3.4, C.red, false, null, 5); }); part(g, () => { for (let i = 0; i < 3; i++) g.rect(-9 + ((i * 7 + p * 7) % 18), -17, 3, 6, C.white, 5); }, true); g.pop();
  part(g, () => { g.ell(18, 21, 10, 7, C.gold, 1.2); g.ell(25, 12, 6.5, 6.5, C.gold, 1.2); g.poly([[31, 11], [37, 13], [31, 15]], K.juice, 3); g.poly([[9, 20], [4, 13], [14, 16]], C.gold, 4); }); part(g, () => { g.rect(26, 9, 2, 3, C.ink, 0); }, true);
});
still('phone', (g) => {                               // en mobil med appar och ett samtal på väg in
  part(g, () => { g.rect(17, 3, 30, 57, K.phone, 3); g.rect(16, 5, 32, 53, K.phone, 3); }); part(g, () => { g.rect(19, 8, 26, 45, K.glass, 5); g.rect(28, 5, 8, 1, K.phone, 1); g.rect(28, 55, 8, 2, K.glass, 3);
    const cols = [C.red, C.gold, C.blue, C.leaf, C.purple, C.pink]; cols.forEach((c, i) => g.rect(21.5 + (i % 3) * 8, 12 + floor(i / 3) * 8, 6, 6, c, 4)); g.ell(32, 40, 9, 9, C.leaf, false, null, 3); }, true);
  part(g, () => { g.thick(28, 36, 30, 43, 3.4, C.white, 5); g.thick(30, 43, 37, 45, 3.4, C.white, 5); g.rect(26, 34, 5, 4, C.white, 5); g.rect(35, 42, 4, 5, C.white, 5); }, true);
  for (const d of [-1, 1]) part(g, () => { for (const r of [6, 11]) g.ell(32 + d * 18, 14, r, r, C.gold, false, (dx, dy, q) => q > (r === 6 ? 0.45 : 0.7) && dx * d > 0.35, 5); }, true);
});

// ---------- verb ----------
redo('throw', 8, 1.3, (g, p) => {                     // kastar: armen svingar och bollen flyger iväg. Pilen pekar ut från barnet, i catch in mot händerna
  const w = p < 0.35 ? 0 : min(1, (p - 0.35) / 0.18), u = p === 0 ? 0.6 : max(0, (p - 0.45) / 0.55), go = p === 0 || p >= 0.45, W = p === 0 ? 1 : w; shadow(g, 17, 61, 8);
  who(g, 'boy', 17, 60, 1.05, { ang: -0.12 + W * 0.26, a: { handB: [36 + W * 24, 14 + W * 16], bendB: [3, -2 + W * 2], handF: [32, 44], bendF: [-2, 1] }, face: 'grin' });
  if (!go) ball(g, 14 + W * 14, 17 + W * 2, 5, C.red); else { const x = 32 + u * 26, y = 19 - sin(u * PI) * 9 + u * 6; part(g, () => { for (let i = 1; i < 4; i++) g.rect(x - 6 - i * 5, y + i - 1, 4, 1.4, C.white, 5); }, true); ball(g, x, y, 5, C.red); }
  part(g, () => { g.rect(36, 42, 14, 5, C.gold, 5); g.poly([[49, 37], [60, 44.5], [49, 52]], C.gold, 5); });
});
redo('catch', 8, 1.3, (g, p) => {                     // fångar: bollen kommer flygande in i två utsträckta händer
  const q = p === 0 ? 0.62 : p, u = min(1, q / 0.62), x = 62 - u * 24, y = 10 + u * 22 - sin(u * PI) * 6; shadow(g, 17, 61, 8);
  who(g, 'girl', 17, 60, 1.05, { ang: u === 1 ? -0.08 : 0, a: { handB: [62, 31], bendB: [1, 2], handF: [60, 38], bendF: [0, 3] }, face: u === 1 ? 'grin joy' : 'o' });
  if (u < 1) part(g, () => { for (let i = 1; i < 4; i++) g.rect(x + 4 + i * 4, y - i * 3, 4, 1.4, C.white, 5); }, true); ball(g, x, y, 5, C.red); if (u === 1) { star4(g, 47, 25, 4); star4(g, 41, 45, 3); }
  part(g, () => { g.rect(48, 50, 13, 5, C.gold, 5); g.poly([[49, 45], [38, 52.5], [49, 60]], C.gold, 5); });
});
redo('find', 6, 2, (g, p) => {                        // letar med förstoringsglas och hittar nyckeln
  shadow(g, 17, 61, 8); part(g, () => { g.ell(47, 58, 17, 4, C.grass, false, null, 3); });
  part(g, () => { g.ell(41, 44, 5, 5, C.gold, false, (dx, dy, d) => d > 0.28, 4); g.rect(45, 43, 13, 3, C.gold, 4); g.rect(52, 45, 2, 4, C.gold, 4); g.rect(56, 45, 2, 5, C.gold, 4); });
  who(g, 'boy', 15, 60, 1.05, { a: { handB: [56, 26], bendB: [2, 2] }, face: 'grin joy' });
  part(g, () => { g.thick(30, 27, 37, 33, 3.4, C.stem, 3); g.ell(47, 43, 15, 15, K.steel, false, (dx, dy, d) => d > 0.74, 4); }); part(g, () => g.line(38, 38, 42, 33, C.white, 5), true);
  if (p < 0.7) { star4(g, 56, 21, 5); star4(g, 33, 15, 3); sparkle(g, 45, 17, 2); }
});

// ---------- motsatser: samma sak i båda bilderna ----------
// Ett högt genomskinligt glas: fullt till brädden eller helt tomt.
export function jar(g, x, y, k, full, p = 0) {
  g.push(x, y, 0, k); part(g, () => g.poly([[-15, -44], [15, -44], [12, 0], [-12, 0]], K.glass, 5));
  if (full) part(g, () => { g.poly([[-13.4, -41], [13.4, -41], [10.6, -2], [-10.6, -2]], K.juice, 3); g.rect(-13.4, -41, 26.8, 3, K.juice, 5); for (let i = 0; i < 4; i++) g.rect(-8 + i * 5, -8 - fract(p + i * 0.3) * 26, 2, 2, C.white, 5); }, true);
  part(g, () => { g.rect(-10, -37, 2, 26, C.white, 5); if (!full) { g.rect(-15, -44, 30, 1.6, K.steel, 4); g.line(11, -38, 9, -4, K.steel, 4); } }, true); g.pop();
}
redo('full', 6, 1.6, (g, p) => { shadow(g, 32, 61, 16); jar(g, 32, 60, 1.18, true, p); part(g, () => { g.ell(32, 9, 15, 3.4, K.juice, false, null, 5); }); part(g, () => { for (const [x, o] of [[13, 0], [51, 0.5]]) { const u = fract(p + o); g.ell(x, 14 + u * 40, 1.8, 2.8, K.juice, false, null, 4); } }, true); });
still('empty', (g) => { shadow(g, 32, 61, 16); jar(g, 32, 60, 1.18, false); part(g, () => { g.ell(32, 57, 4, 1.4, K.juice, false, null, 4); }, true); part(g, () => { g.ell(32, 32, 7, 7, K.steel, false, (dx, dy, d) => d > 0.55, 3); g.line(27, 37, 37, 27, K.steel, 3); }, true); });
// Samma tröja, ren med gnistror eller full av lera.
export function tee(g, col) { part(g, () => { g.poly([[14, 12], [4, 26], [13, 33], [18, 27]], col, 2); g.poly([[50, 12], [60, 26], [51, 33], [46, 27]], col, 2); g.poly([[14, 12], [24, 9], [40, 9], [50, 12], [48, 58], [16, 58]], col, 3); }); part(g, () => g.ell(32, 9, 8, 5, col, false, (dx, dy) => dy > -0.1, 1), true); }
export const mud = (g, list) => part(g, () => { for (const [x, y, r] of list) { g.ell(x, y, r, r * 0.85, K.mud, false, null, 3); g.ell(x + r * 0.8, y + r * 0.5, r * 0.5, r * 0.45, K.mud, false, null, 3); g.ell(x - r * 0.2, y - r * 0.1, r * 0.5, r * 0.4, K.mudD, false, null, 3); } }, true);
redo('clean', 6, 1.4, (g, p) => { tee(g, C.white); part(g, () => g.rect(20, 30, 24, 5, C.blue, 4), true); [[10, 48, 0], [54, 45, 0.33], [55, 8, 0.66], [9, 7, 0.5]].forEach(([x, y, o]) => star4(g, x, y, 3 + abs(sin((p + o) * PI)) * 4)); part(g, () => { for (const [x, y, r] of [[8, 58, 4], [56, 59, 3.4]]) g.ell(x, y, r, r, K.glass, false, (dx, dy, d) => d > 0.5, 5); }, true); });
redo('dirty', 6, 1.4, (g, p) => { tee(g, C.white); part(g, () => g.rect(20, 30, 24, 5, C.blue, 4), true); mud(g, [[23, 21, 6], [40, 26, 5], [26, 44, 8], [42, 48, 5], [10, 26, 3], [53, 24, 3.4]]); part(g, () => { for (const [x, o] of [[30, 0], [44, 0.5]]) g.ell(x, 54 + fract(p + o) * 8, 1.6, 2.4, K.mud, false, null, 3); }, true);
  part(g, () => { for (const o of [0, 0.5]) { const a = (p + o) * TAU, x = 32 + cos(a) * 26, y = 8 + sin(a * 2) * 5; g.rect(x, y, 3, 2, C.ink, 1); g.rect(x - 1, y - 2, 2, 2, C.white, 5); g.rect(x + 2, y - 2, 2, 2, C.white, 5); } }, true); });
