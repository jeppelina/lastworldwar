// Ordbilderna till värld 6, Cloud Castle (2026-12-28), och åtta verb som saknade bild. Se wordart-winter.js, som har reglerna.
//   - up, down, left och right är samma barn på samma moln med samma pil: bara riktningen skiljer
//   - kungen och drottningen är hela personer, kronan ligger ensam på en kudde, riddaren har hjälmen nere
//   - storm är väder i en hel scen (regn, mörka moln, böjt träd) utan blixt, lightning är en enda stor blixt
import { redo, H } from './wordart.js';
import { ramp as R } from './pixel.js';
import { person } from './wordart-winter.js';
import { PEOPLE } from './wordart-volcano.js';

const { sin, cos, PI, TAU, abs, max, min, floor, round, lerp, ease, fract, C, part, shadow, ball, apple, star4, sparkle, tears, heart, standLegs, sitLegs, gait } = H;
const still = (id, draw) => redo(id, 1, 0, draw);
const K = { blue: R('#3f74e0'), glass: R('#bfe8ff'), steel: R('#a9b6cc'), steelD: R('#6d7a94'), dark: R('#2b2740'), stone: R('#b9bfd6'), stoneD: R('#8e96b4'), roof: R('#d8433b'), robe: R('#c23a4a'), ermine: R('#fff8ee'), gown: R('#a04ad0'), gownL: R('#e0a0f0'), beard: R('#e8e4dc'), teal: R('#2fae9a'),
  storm: R('#5b6484'), stormD: R('#414a6a'), stormS: R('#8d97b5'), rain: R('#4f9be8'), pine: R('#3f7a55'), bolt: R('#ffcf2e'), cake: R('#f6c9a0'), icing: R('#ff9ac0'), lampS: R('#ff9a4a'), glow: R('#ffefae'), env: R('#fff6e0'), envD: R('#e6d3a8'), door: R('#4f8fd0'), frame: R('#8a5a34'), hole: R('#3a2f4a'), slate: R('#3a4058') };
const flat = (g, fn) => part(g, fn, true);
const who = (g, id, x, y, k, o = {}) => { const p = PEOPLE[id]; person(g, x, y, p.k * k, { ...p, ...o, extra: (t) => { if (p.extra) p.extra(t); if (o.extra) o.extra(t); } }); };
// Pil: spetsen i (x, y), riktning a, längd l
const arr = (g, x, y, a, l, col = C.gold, w = 6) => { g.push(x, y, a); part(g, () => { g.rect(-l, -w / 2, l - 8, w, col, 3); g.poly([[-10, -w * 1.35], [0, 0], [-10, w * 1.35]], col, 3); }); g.pop(); };
const puff = (g, x, y, k = 1, col = C.white) => part(g, () => { g.ell(x, y, 9 * k, 6 * k, col, 1.2); g.ell(x - 9 * k, y + 2 * k, 7 * k, 4.6 * k, col, 1.2); g.ell(x + 9 * k, y + 2 * k, 7 * k, 4.6 * k, col, 1.2); });
// Krona med bandets mitt i (x, y)
function crown(g, x, y, k) { g.push(x, y, 0, k);
  part(g, () => { g.poly([[-10, 3], [-12, -9], [-5.5, -3], [0, -12], [5.5, -3], [12, -9], [10, 3]], C.gold, 3); g.rect(-10, 1, 20, 4, C.gold, 3); });
  part(g, () => { for (const [a, b] of [[-12, -10], [0, -13], [12, -10]]) g.ell(a, b, 1.9, 1.9, C.red, false, null, 3); }); flat(g, () => { g.ell(0, 3, 1.6, 1.6, K.blue, false, null, 3); g.ell(-6, 3, 1.3, 1.3, C.red, false, null, 3); g.ell(6, 3, 1.3, 1.3, C.red, false, null, 3); }); g.pop(); }
const hat = (c) => (t) => { part(t, () => t.poly([[33, 14], [46, 13], [38, -1]], c, 3)); part(t, () => t.ell(38, -1, 2.4, 2.4, C.white, false, null, 5)); };

// ---------- himlen och det som flyger ----------
still('rainbow', (g) => {
  const cols = [C.red, R('#ff8a1f'), C.sun, C.leaf, K.blue, C.purple];
  part(g, () => cols.forEach((c, i) => { const r = 30 - i * 3.4; g.ell(32, 46, r, r, c, false, (dx, dy, d) => dy < 0.05 && Math.sqrt(d) * r > r - 3.6, 3); }));
  puff(g, 11, 48, 0.85); puff(g, 53, 48, 0.85);
});
redo('plane', 4, 1.2, (g, p) => {                     // passagerarplan: vit kropp, fönster, vingar av plåt och blå stjärtfena
  const b = round(sin(p * TAU)); 
  g.push(32, 33 + b, -0.12);
  part(g, () => g.poly([[4, -5], [-7, -23], [-14, -23], [-9, -5]], K.steel, 2)); part(g, () => g.poly([[-20, -5], [-32, -20], [-25, -21], [-10, -7]], K.blue, 3));
  part(g, () => { g.ell(22, 0, 9, 7.4, C.white, 1.2); g.poly([[-29, -5], [23, -7.4], [23, 7.4], [-14, 7], [-29, -1]], C.white, 4); });
  flat(g, () => { g.poly([[-27, 0], [30, 1.6], [28, 4], [-20, 3]], K.blue, 3); for (let i = 0; i < 6; i++) g.rect(-15 + i * 5.6, -4, 3, 3, K.dark, 2); g.poly([[21, -5], [27, -3.6], [28.6, -1], [21, -1]], K.glass, 5); });
  part(g, () => { g.poly([[9, 3], [-14, 22], [-21, 22], [-8, 3]], K.steel, 4); g.poly([[-20, -2], [-32, 5], [-26, 5], [-14, 0]], K.steel, 3); }); part(g, () => { g.ell(-1, 13, 6, 3.6, K.blue, 1.2); }); g.pop();
});
redo('rocket', 4, 0.5, (g, p) => {                    // röd och vit raket rakt upp med eld
  const f = floor(p * 4) % 2 * 3; part(g, () => { g.poly([[24, 46], [40, 46], [32, 63 - f]], C.fire, 3); }); flat(g, () => g.poly([[28, 46], [36, 46], [32, 57 - f]], C.sun, 5));
  part(g, () => { g.poly([[21, 28], [11, 42], [12, 51], [23, 44]], C.red, 3); g.poly([[43, 28], [53, 42], [52, 51], [41, 44]], C.red, 2); });
  part(g, () => { g.poly([[32, 1], [40, 10], [44, 22], [42, 47], [22, 47], [20, 22], [24, 10]], C.white, 4); g.rect(38, 14, 4, 33, C.white, 3); }); part(g, () => g.poly([[32, 1], [38, 7], [41.5, 14], [22.5, 14], [26, 7]], C.red, 3));
  part(g, () => g.ell(32, 25, 6.6, 6.6, K.steelD, false, null, 3)); flat(g, () => { g.ell(32, 25, 4.8, 4.8, K.glass, false, null, 4); g.ell(30.4, 23.4, 1.6, 1.4, C.white, false, null, 5); g.rect(22, 40, 20, 3, C.red, 3); });
  flat(g, () => { for (const [x, y] of [[6, 12], [56, 9], [59, 28], [5, 30]]) { g.rect(x - 1, y, 3, 1, C.sun, 5); g.rect(x, y - 1, 1, 3, C.sun, 5); } });
});
redo('kite', 6, 2, (g, p) => {                        // drake i fyra färger, lång svans med rosetter, snöret ner i en hand
  const s = sin(p * TAU); g.push(38, 24, 0.35 + s * 0.07);
  part(g, () => { g.poly([[0, -23], [16, -4], [0, -4]], C.sun, 3); g.poly([[0, -23], [-16, -4], [0, -4]], C.red, 3); g.poly([[-16, -4], [0, -4], [0, 24]], K.blue, 3); g.poly([[16, -4], [0, -4], [0, 24]], C.leaf, 3); });
  flat(g, () => { g.rect(-0.7, -22, 1.6, 45, K.frame, 2); g.rect(-15, -4.8, 30, 1.6, K.frame, 2); }); g.pop();
  const T = Array.from({ length: 9 }, (_, i) => [30 - i * 2.6 + sin(i * 1.1 + p * TAU) * 2.4, 46 + i * 1.8]); part(g, () => { for (let i = 0; i < 8; i++) g.thick(...T[i], ...T[i + 1], 1.4, K.dark, 2); });
  [[2, C.red], [5, C.sun], [8, C.leaf]].forEach(([i, c]) => part(g, () => { const [x, y] = T[i]; g.poly([[x, y], [x - 5, y - 4], [x - 4, y + 4]], c, 3); g.poly([[x, y], [x + 5, y - 4], [x + 4, y + 4]], c, 3); }));
  flat(g, () => { g.line(38, 26, 58, 58, K.dark, 1); }); part(g, () => { g.ell(58, 60, 4, 3.6, C.skin, 1.2); });
});
redo('balloon', 6, 2.4, (g, p) => {                   // en enda stor rund ballong på snöre
  const s = sin(p * TAU) * 1.5; part(g, () => { for (let y = 47; y < 63; y++) g.rect(32 + s * (1 - (y - 47) / 16) + sin(y * 0.5) * 1.3, y, 1.4, 1, K.dark, 2); });
  part(g, () => { g.ell(32 + s, 23, 19, 22, C.red, 1.2); g.poly([[28 + s, 49], [36 + s, 49], [32 + s, 43]], C.red, 2); }); flat(g, () => { g.ell(24 + s, 14, 3.6, 6, C.white, false, null, 5); g.ell(22.5 + s, 24, 1.4, 2, C.white, false, null, 5); });
});

// ---------- vädret ----------
const gloom = (g) => part(g, () => { g.rect(3, 1, 58, 62, K.stormS, 3); g.rect(1, 3, 62, 58, K.stormS, 3); });
redo('storm', 6, 0.9, (g, p) => {                     // mörka moln, piskande regn, trädet böjer sig, huset i lä
  const s = sin(p * TAU) * 1.4; gloom(g); flat(g, () => { g.rect(1, 54, 62, 7, K.pine, 2); });
  part(g, () => { g.rect(7, 39, 18, 16, C.plank, 3); g.poly([[4, 40], [16, 28], [28, 40]], K.roof, 3); }); flat(g, () => { g.rect(11, 44, 5, 5, K.glow, 5); g.rect(18, 46, 4, 9, K.frame, 2); });
  part(g, () => { g.thick(38, 55, 41, 44, 3.6, C.stem, 3); g.thick(41, 44, 48 + s, 35, 3, C.stem, 3); }); part(g, () => { g.ell(52 + s, 32, 9, 6, K.pine, 1.2); g.ell(46 + s, 29, 7, 5, K.pine, 1.2); g.ell(57 + s, 36, 5, 3.6, K.pine, 1.2); });
  part(g, () => { for (const [x, y, a, b] of [[12, 10, 12, 8], [28, 8, 13, 9], [46, 10, 13, 8], [36, 15, 12, 7], [19, 16, 11, 6], [54, 15, 7, 5]]) g.ell(x, y, a, b, K.stormD, 1.2); });
  flat(g, () => { for (let i = 0; i < 15; i++) { const u = fract(p + i * 0.37), x = (i * 17) % 60 - 4 + u * 12, y = 20 + u * 34; if (x > 2 && x < 58) g.line(x, y, x + 3, y + 5, C.white, 5); } for (const [x, y, o] of [[30, 38, 0], [58, 48, 0.5]]) { const u = fract(p + o); g.ell(x + u * 4 - 2, y + sin(u * 6) * 2, 2, 1.2, C.leaf, false, null, 3); } });
});
redo('lightning', 8, 2.4, (g, p) => {                 // en stor gul blixt ur ett moln
  const q = floor(p * 8), dim = q === 6; part(g, () => g.poly([[36, 15], [16, 40], [29, 40], [20, 63], [49, 32], [35, 32], [46, 15]], K.bolt, 3)); if (!dim) flat(g, () => g.poly([[36, 18], [24, 36], [33, 36], [28, 49], [41, 34.5], [31, 34.5], [40, 18]], C.white, 5));
  part(g, () => { for (const [x, y, a, b] of [[16, 13, 13, 9], [32, 9, 14, 9], [49, 13, 13, 9], [32, 16, 20, 6]]) g.ell(x, y, a, b, K.storm, 1.2); });
  if (!dim) flat(g, () => { for (const [a, b, c, d] of [[8, 44, 13, 41], [6, 54, 13, 52], [56, 40, 51, 38], [55, 52, 48, 49]]) g.thick(a, b, c, d, 1.6, K.bolt, 5); });
});
still('umbrella', (g) => {                            // stort paraply i fyra färger, inget regn
  part(g, () => { g.thick(32, 8, 32, 54, 2.6, K.frame, 3); g.thick(32, 54, 35, 59, 2.6, K.frame, 3); g.thick(35, 59, 40, 57, 2.6, K.frame, 3); g.thick(40, 57, 40.5, 53, 2.6, K.frame, 3); });
  part(g, () => { const top = (dx, dy) => dy < 0; g.ell(32, 34, 29, 28, C.red, false, top, 3); for (const [x, r, c] of [[32, 18, C.sun], [32, 7, C.red]]) g.ell(x, 34, r, 28, c, false, top, 3); });
  for (const x of [9, 20.5, 32, 43.5, 55]) flat(g, () => g.ell(x, 35, 5.4, 4, C.shadow, false, (dx, dy) => dy > -1 && dy < -2, 0)); g.R.forEach((r, i) => { const x = i % g.w, y = floor(i / g.w); if (y > 28 && y < 36 && r >= 0 && r !== K.frame && abs(x - 32) > 2) for (const cx of [8.5, 20.5, 43.5, 55.5]) if (((x + 0.5 - cx) / 5) ** 2 + ((y - 35) / 5) ** 2 < 0.9) g.R[i] = -1; });
  part(g, () => g.rect(31, 2, 2.6, 5, K.frame, 3)); flat(g, () => g.ell(15, 18, 3, 5, C.white, false, null, 5));
});

// ---------- riktningarna ----------
// Barnet på molnet åker åt hållet. d: [x, y]
const dir = (id, dx, dy) => redo(id, 6, 1.4, (g, p) => {
  const u = sin(p * TAU) * 1.6, cx = 32 - dx * 13 + dx * u, cy = (dy ? 33 - dy * 11 : 36) + dy * u, k = dy ? 0.62 : 0.78, by = cy + (dy ? 12 : 17);
  part(g, () => { g.rect(1, 1, 62, 62, C.sky, 4); }, true);
  const L = [[-9, 0], [0, 1], [9, 0]]; flat(g, () => { for (const [q, z] of L) { if (dx) g.rect(dx > 0 ? 2 : 54, cy - 12 + q * 0.9 + 9, 8, 1.8, C.white, 5); else { const y = dy > 0 ? 2 : 54; g.rect(cx + q - 1, y, 1.8, 8, C.white, 5); } } });
  person(g, cx, by, k, { flip: dx < 0, a: dx ? { handB: [57, 34], bendB: [1, 1] } : dy < 0 ? { handB: [51, 20], bendB: [2, 0] } : { handB: [54, 45], bendB: [2, 0] }, face: 'grin' }); puff(g, cx, by + 2, 0.95);
  if (dx) arr(g, dx > 0 ? 62 : 2, 34, dx > 0 ? 0 : PI, 25, C.red, 9); else arr(g, 32 + 0, dy > 0 ? 62 : 2, dy * PI / 2, 21, C.red, 9);
});
dir('up', 0, -1); dir('down', 0, 1); dir('left', -1, 0); dir('right', 1, 0);

// ---------- slottet ----------
still('castle', (g) => {
  const roof = (x, y, w, h) => part(g, () => g.poly([[x - w, y], [x + w, y], [x, y - h]], K.blue, 3)), win = (x, y) => flat(g, () => { g.rect(x - 1.5, y, 3, 5, K.dark, 1); });
  part(g, () => g.rect(25, 14, 14, 30, K.stoneD, 3)); part(g, () => { g.rect(30.5, 0, 1.4, 6, K.frame, 3); g.poly([[32, 0], [40, 2], [32, 4.6]], C.red, 3); }); roof(32, 16, 10, 12); win(32, 21);
  part(g, () => { g.rect(14, 34, 36, 27, K.stone, 3); for (let i = 0; i < 5; i++) g.rect(15 + i * 7.6, 30, 4.4, 5, K.stone, 3); });
  for (const x of [10, 54]) { part(g, () => { g.rect(x - 7, 26, 14, 35, K.stone, 3); g.rect(x - 7, 26, 4, 35, K.stone, 4); }); roof(x, 27, 9.5, 16); win(x, 33); win(x, 46); }
  part(g, () => { g.ell(32, 49, 8, 8, K.frame, false, null, 2); g.rect(24, 49, 16, 12, K.frame, 2); }); flat(g, () => { for (const x of [28, 32, 36]) g.rect(x - 0.5, 43, 1, 18, K.dark, 1); for (const [x, y] of [[18, 40], [43, 39], [20, 53], [44, 54]]) g.rect(x, y, 4, 1.4, K.stoneD, 2); });
});
still('crown', (g) => {                               // bara kronan, på en röd sammetskudde
  part(g, () => { g.ell(32, 55, 27, 7, K.robe, 1.2); }); part(g, () => { for (const x of [5, 59]) g.ell(x, 56, 3.4, 4, C.gold, 1.2); }); g.push(0, -1); crown(g, 32, 41, 2.1); g.pop();
  star4(g, 10, 9, 5); star4(g, 55, 33 - 22, 4, C.white); flat(g, () => { g.rect(14, 33, 2, 9, C.white, 5); });
});
still('king', (g) => {                                // krona, vitt skägg, röd mantel med hermelin och en spira
  shadow(g, 30, 62, 15); part(g, () => { g.poly([[18, 31], [42, 31], [50, 61], [9, 61]], K.robe, 3); }); part(g, () => g.rect(9, 57, 41, 4.6, K.ermine, 5)); flat(g, () => { for (let x = 13; x < 48; x += 7) g.rect(x, 58, 1.6, 2.6, C.ink, 1); });
  person(g, 28, 60, 1, { look: { skin: '#e9b48c', hair: '#e8e4dc', style: 'short' }, shirt: R('#f0c23a'), a: { handB: [56, 40], bendB: [2, 1] }, face: 'smile',
    extra: (t) => { part(t, () => { t.poly([[35, 27], [51, 27], [49, 37], [44, 42], [38, 37]], K.beard, 4); t.ell(38, 28, 3.4, 3, K.beard); t.ell(50, 27.6, 2.6, 2.6, K.beard); }); part(t, () => { t.rect(43, 28.4, 5, 1.6, C.red, 3); }, true); part(t, () => t.poly([[30, 34], [38, 38], [47, 38], [50, 34], [51, 38], [44, 43], [37, 43], [29, 39]], K.ermine, 5)); part(t, () => { t.poly([[35, 27], [51, 27], [48, 36], [43.5, 40], [38, 36]], K.beard, 4); }); part(t, () => t.rect(42, 29, 5, 1.6, C.red, 3), true); } });
  crown(g, 30, 9, 0.98); part(g, () => g.thick(47, 58, 47, 24, 2.6, C.gold, 3)); part(g, () => g.ell(47, 20, 4.6, 4.6, C.red, 1.2)); 
});
still('queen', (g) => {                               // krona, långt hår, vid lila klänning och halsband
  shadow(g, 32, 62, 20); who(g, 'woman', 31, 58, 1, { shirt: K.gown, look: { skin: '#e9b48c', hair: '#c9622f', style: 'long' }, a: { handB: [54, 44], bendB: [2, 0], handF: [27, 45], bendF: [-1, 0] }, face: 'smile', extra: (t) => { part(t, () => { for (const x of [37, 40, 43, 46]) t.ell(x, 35.5 + (x > 38 && x < 45 ? 1.4 : 0), 1.3, 1.3, C.white, false, null, 5); }, true); } });
  part(g, () => { g.poly([[25, 41], [40, 41], [55, 61], [10, 61]], K.gown, 3); g.ell(32, 60, 23, 3, K.gown, false, null, 3); }); flat(g, () => { g.poly([[31, 43], [35, 43], [41, 61], [25, 61]], K.gownL, 4); for (const x of [15, 21, 45, 51]) g.ell(x, 58, 1.6, 1.6, C.gold, false, null, 5); g.rect(25, 40, 16, 2.4, C.gold, 5); });
  crown(g, 33, 9, 0.98);
});
still('knight', (g) => {                              // helrustning: hjälm med visir och röd plym, svärd och sköld
  shadow(g, 32, 62, 17); part(g, () => { g.poly([[52, 6], [56, 2], [58, 7], [55, 40], [51, 40]], C.white, 5); g.rect(46.5, 39, 14, 3, C.gold, 3); g.rect(52, 42, 3, 7, K.frame, 3); });
  part(g, () => { g.thick(27, 46, 26, 58, 7, K.steelD, 3); g.thick(38, 46, 39, 58, 7, K.steelD, 3); g.rect(19, 57, 11, 4.4, K.steel, 3); g.rect(35, 57, 11, 4.4, K.steel, 3); });
  part(g, () => { g.thick(42, 33, 52, 43, 6, K.steelD, 3); g.ell(53, 44, 4, 4, K.steel, 1.2); }); part(g, () => { g.poly([[21, 28], [44, 28], [43, 48], [22, 48]], K.steel, 3); g.ell(21, 31, 5, 5, K.steel, 1.2); g.ell(44, 31, 5, 5, K.steel, 1.2); }); flat(g, () => { g.rect(32, 30, 1.4, 17, K.steelD, 2); g.rect(22, 44, 21, 3, C.red, 3); });
  part(g, () => { g.poly([[31, 6], [26, 0], [13, 1], [7, 10], [12, 17], [19, 9]], C.red, 3); }); part(g, () => { g.ell(33, 16, 13, 13, K.steel, 1.2); g.poly([[21, 18], [45, 18], [43, 28], [24, 28]], K.steel, 3); }); flat(g, () => { g.rect(26, 14, 20, 3.4, K.dark, 0); for (const x of [32, 36, 40]) g.rect(x, 20, 1.6, 6, K.dark, 1); g.rect(24, 11, 22, 1.4, C.gold, 5); });
  part(g, () => g.poly([[5, 31], [27, 31], [27, 44], [16, 57], [5, 44]], K.blue, 3)); flat(g, () => { g.rect(14, 32, 4, 22, C.sun, 5); g.rect(6, 38, 20, 4, C.sun, 5); });
});
redo('flag', 6, 1.4, (g, p) => {                      // vajande flagga på hög stång
  part(g, () => { g.rect(9, 3, 4, 59, K.frame, 3); g.rect(5, 59, 12, 3.4, K.frame, 2); }); part(g, () => g.ell(11, 3.4, 3.4, 3, C.gold, 1.2));
  const y = (x) => sin(x * 0.16 - p * TAU) * 2.6 * min(1, (x - 13) / 16); part(g, () => { for (let x = 13; x < 60; x++) { const o = y(x), l = cos(x * 0.16 - p * TAU) > 0 ? 4 : 3; g.rect(x, 8 + o, 1, 10, C.leaf, l); g.rect(x, 18 + o, 1, 10, C.white, l + 1); g.rect(x, 28 + o, 1, 10, C.leaf, l); } });
});
redo('bell', 6, 1.2, (g, p) => {                      // guldklocka som ringer
  const a = sin(p * TAU + 0.9) * 0.24; g.push(32, 6, a); part(g, () => g.ell(0, 0, 4.4, 4.4, C.gold, false, (dx, dy, d) => d > 0.3, 3)); part(g, () => g.ell(-a * 22, 45, 5, 5, K.frame, 1.2));
  part(g, () => { g.ell(0, 15, 12, 12, C.gold, 1.2); g.poly([[-12, 15], [12, 15], [14, 30], [20, 40], [-20, 40], [-14, 30]], C.gold, 3); }); part(g, () => g.rect(-21, 38, 42, 5, C.gold, 3)); flat(g, () => { g.thick(-7, 13, -9, 32, 3, C.white, 5); g.poly([[7, 12], [12, 15], [14, 30], [18, 38], [11, 38], [8, 28]], C.gold, 2); }); g.pop();
  part(g, () => { for (const d of [-1, 1]) for (const [r, u] of [[24, 0.38], [30, 0.38]]) for (let i = -4; i <= 4; i++) { const b = i / 4 * u; g.rect(32 + d * cos(b) * r - 1, 24 + sin(b) * r - 1, 2.2, 2.2, K.dark, 2); } }, true);
});

// ---------- saker ----------
still('lamp', (g) => {                                // bordslampa som lyser
  flat(g, () => { g.poly([[18, 32], [46, 32], [62, 62], [2, 62]], K.glow, 5); }); part(g, () => { g.rect(30, 30, 4.4, 24, C.gold, 3); g.ell(32, 44, 6, 6, C.gold, 1.2); g.ell(32, 58, 14, 4.4, C.gold, 1.2); });
  part(g, () => g.ell(32, 33, 4.6, 5, C.white, false, null, 5)); part(g, () => { g.poly([[21, 5], [43, 5], [56, 32], [8, 32]], K.lampS, 3); }); flat(g, () => { g.poly([[27, 7], [37, 7], [43, 30], [21, 30]], K.lampS, 5); g.rect(9, 30, 46, 2, C.red, 3); g.rect(21, 5, 22, 1.6, C.red, 3); });
  part(g, () => { g.line(47, 32, 47, 43, K.dark, 2); g.ell(47, 44, 1.8, 1.8, C.red, false, null, 3); });
});
still('letter', (g) => {                              // igenklistrat kuvert med rött hjärta, frimärke uppe till höger
  part(g, () => g.rect(3, 14, 58, 40, K.env, 4)); flat(g, () => { g.line(4, 53, 27, 33, K.envD, 2); g.line(59, 53, 37, 33, K.envD, 2); g.line(4, 52, 27, 32, K.envD, 3); g.line(59, 52, 37, 32, K.envD, 3); });
  part(g, () => g.poly([[3, 14], [61, 14], [34, 38], [30, 38]], K.env, 5)); g.push(32, 34, 0, 1); part(g, () => { g.ell(-3.6, -1, 4.8, 4.6, C.red); g.ell(3.6, -1, 4.8, 4.6, C.red); g.poly([[-8, 0.6], [8, 0.6], [0, 9.6]], C.red, 3); }); g.pop();
  part(g, () => g.rect(47, 40, 11, 11, K.blue, 3)); flat(g, () => { g.ell(52.5, 45.5, 3, 3, C.sun, false, null, 5); for (const y of [43, 47]) g.rect(8, y, y === 43 ? 13 : 9, 1.6, K.dark, 2); });
});
still('ladder', (g) => {                              // en ensam stege, lite lutad
  shadow(g, 32, 61, 18); part(g, () => { for (let i = 0; i < 7; i++) { const y = 9 + i * 7.6, o = (56 - y) * 0.13; g.thick(18 + o, y, 41 + o, y, 3, C.plank, 4); } }); part(g, () => { g.thick(25, 3, 17, 61, 4.4, C.wood, 4); g.thick(49, 3, 41, 61, 4.4, C.wood, 3); });
});
still('present', (g) => {                             // stort paket med rosett
  shadow(g, 32, 61, 26); part(g, () => { g.rect(9, 28, 46, 33, K.gown, 3); g.rect(9, 28, 8, 33, K.gown, 3); }); part(g, () => g.rect(27, 28, 10, 33, C.sun, 3)); part(g, () => { g.rect(5, 20, 54, 10, K.gown, 3); }); part(g, () => g.rect(27, 20, 10, 10, C.sun, 5));
  part(g, () => { g.ell(20, 12, 11, 7.4, C.sun, 1.2, null, 4); g.ell(44, 12, 11, 7.4, C.sun, 1.2, null, 4); }); flat(g, () => { g.ell(20, 12.6, 5, 3, C.gold, false, null, 1); g.ell(44, 12.6, 5, 3, C.gold, false, null, 1); }); part(g, () => g.ell(32, 14.6, 5.4, 5.4, C.sun, 1.2)); flat(g, () => { for (const [x, y] of [[21, 38], [16, 50], [44, 36], [49, 47], [42, 55], [22, 56]]) g.ell(x, y, 1.7, 1.7, C.white, false, null, 5); });
});
const bunting = (g, y) => { const c = [C.red, C.sun, C.leaf, K.blue, C.pink, C.sun]; part(g, () => { for (let i = 0; i < 6; i++) { const x = 1 + i * 10.6, q = y + sin((x + 5) / 64 * PI) * 5; g.poly([[x, q], [x + 9.6, q], [x + 4.8, q + 9]], c[i], 3); } }); };
redo('party', 6, 1.2, (g, p) => {                     // två barn dansar i partyhattar under vimplar och konfetti
  const s = sin(p * TAU); shadow(g, 17, 62, 9); shadow(g, 47, 62, 9); bunting(g, 1);
  who(g, 'boy', 17, 60 - abs(s) * 2, 1.02, { ang: s * 0.08, extra: hat(C.sun), face: 'grin joy', a: { handB: [55, 25], bendB: [2, 0], handF: [24, 25], bendF: [-2, 0] } }); who(g, 'girl', 47, 60 - abs(s) * 2, 1.02, { flip: true, ang: s * 0.08, extra: hat(K.blue), face: 'grin joy', a: { handB: [55, 25], bendB: [2, 0], handF: [24, 25], bendF: [-2, 0] } });
  flat(g, () => { const c = [C.red, C.sun, C.leaf, K.blue, C.pink]; for (let i = 0; i < 16; i++) { const x = (i * 19) % 60 + 2, y = 14 + fract(p + i * 0.31) * 46; g.rect(x, y, 2.4, 2.4, c[i % 5], 3); } });
});
redo('birthday', 4, 0.8, (g, p) => {                  // barnet med hatt bakom sin egen tårta med tända ljus
  const f = floor(p * 4) % 2; who(g, 'girl', 32, 51, 1.02, { extra: hat(K.blue), face: 'grin joy', a: { handB: [55, 27], bendB: [2, 0], handF: [22, 27], bendF: [-2, 0] } });
  for (const [i, x] of [[0, 13], [1, 23], [2, 41], [3, 51]]) { part(g, () => g.rect(x - 1, 36, 3, 8, i % 2 ? C.white : K.blue, 3)); part(g, () => { g.ell(x + 0.5, 32 - f * 0.6, 2, 3.4, C.fire, false, null, 3); }); flat(g, () => g.ell(x + 0.5, 33, 1, 1.8, C.sun, false, null, 5)); }
  part(g, () => { g.ell(32, 61, 29, 3, C.plate, false, null, 4); }); part(g, () => g.rect(7, 42, 50, 18, K.cake, 3)); part(g, () => { g.rect(6, 40, 52, 6, K.icing, 3); for (let i = 0; i < 7; i++) g.ell(10 + i * 7.4, 46, 3.4, 3 + (i % 2) * 2, K.icing, false, null, 3); }); flat(g, () => { g.rect(7, 53, 50, 2.4, C.red, 3); for (let i = 0; i < 6; i++) g.ell(12 + i * 8, 42.4, 1.4, 1.4, C.red, false, null, 3); });
});

// ---------- verben ----------
redo('go', 6, 0.9, (g, p) => {                        // grönt ljus: gå
  part(g, () => { g.rect(48, 36, 4.4, 26, K.steelD, 2); g.rect(40, 2, 20, 36, K.slate, 3); }); flat(g, () => { g.ell(50, 9, 4.4, 4.4, C.red, false, null, 1); g.ell(50, 20, 4.4, 4.4, C.sun, false, null, 1); g.ell(50, 31, 6, 6, C.leaf, false, null, 3); g.ell(48.6, 29.4, 2.4, 2.2, C.white, false, null, 5); });
  shadow(g, 18, 61, 9); who(g, 'boy', 18, 60 - abs(sin(p * TAU)), 1.02, { a: gait(p * TAU + 1.3, true), face: 'grin' }); arr(g, 62, 53, 0, 28, C.leaf, 6);
});
redo('come', 6, 1.4, (g, p) => {                      // vinkar till sig, och hunden springer dit
  const s = sin(p * TAU); shadow(g, 14, 61, 8); who(g, 'girl', 14, 60, 1.02, { face: 'grin', a: { handB: [55 - max(0, s) * 5, 27 - max(0, s) * 3], bendB: [2, 3] } });
  const t = new g.constructor(64, 64); H.dog(t, 17, 60, 1.35, p, true); H.blit(g, t, true); arr(g, 28, 18, PI, 33, C.gold, 7);
});
redo('hear', 6, 1.2, (g, p) => {                      // ett stort öra, handen kupad under det, ljudvågor kommer in från vänster
  person(g, 42, 84, 1.55, { a: { handF: [30, 52], handB: [50, 50] }, face: 'smile' });
  part(g, () => { g.thick(29, 63, 20, 45, 7, C.skin, 3); g.ell(21, 41, 7, 5.4, C.skin, 1.2); });
  part(g, () => { g.ell(27, 25, 9.5, 12, C.skin, 1.2); g.ell(28, 34, 5.4, 5.4, C.skin, 1.2); }); flat(g, () => { g.ell(27, 24, 6.4, 8.6, C.skin, false, (dx, dy, d) => d > 0.5 && (dx < 0.45 || dy < -0.3), 2); g.ell(29, 27, 3, 4, C.skin, false, null, 1); });
  const n = floor(p * 6) % 3; part(g, () => { [5, 10, 15].forEach((r, j) => { for (let i = -6; i <= 6; i++) { const a = i / 6 * 0.85; g.rect(-2 + cos(a) * r - 1.1, 25 + sin(a) * r * 1.15 - 1.1, 2.6, 2.6, K.blue, j === n ? 5 : 3); } }); });
});
redo('read', 6, 3, (g, p) => {                        // huvudet över en stor uppslagen bok, blicken går längs raderna
  const u = p < 0.5 ? p * 2 : 2 - p * 2; person(g, 30, 58, 1.18, { a: { blink: false }, face: 'smile' });
  part(g, () => { g.poly([[2, 34], [32, 39], [62, 34], [62, 58], [32, 63], [2, 58]], K.blue, 3); }); part(g, () => { g.poly([[5, 31], [31, 36], [31, 60], [5, 55]], C.paper, 5); g.poly([[33, 36], [59, 31], [59, 55], [33, 60]], C.paper, 4); });
  flat(g, () => { for (let i = 0; i < 4; i++) { const y = 38 + i * 4.6; g.line(9, y, 27, y + 3.4, K.dark, 2); if (i > 0) g.line(37, y + 3.4, 55, y, K.dark, 2); } g.line(9 + u * 6, 38 + u, 17 + u * 9, 39.4 + u * 1.7, C.red, 3); });
  part(g, () => { g.ell(4, 48, 4, 5, C.skin, 1.2); g.ell(60, 48, 4, 5, C.skin, 1.2); });
});
redo('play', 8, 1.8, (g, p) => {                      // gungar
  const a = sin(p * TAU + 0.8) * 0.42; part(g, () => { g.thick(14, 6, 5, 61, 3.4, C.wood, 2); g.thick(50, 6, 59, 61, 3.4, C.wood, 2); }); flat(g, () => g.rect(1, 60, 62, 3, C.grass, 3)); part(g, () => { g.rect(9, 3, 46, 5, C.wood, 4); });
  const at = (x, y) => [32 + cos(a) * x + sin(a) * y, 7 - sin(a) * x + cos(a) * y], rope = (x) => flat(g, () => g.thick(...at(x, 0), ...at(x, 42), 1.4, K.dark, 2));
  rope(-9); person(g, ...at(-4, 51), 0.8, { ang: -a, a: { legs: sitLegs, handB: [52, 31], bendB: [1, 1], handF: [30, 31], bendF: [-1, 1] }, face: 'grin joy' }); g.push(32, 7, -a); part(g, () => g.rect(-11, 42, 21, 3, C.red, 3)); g.pop(); rope(8);
});
redo('take', 8, 2, (g, p) => {                        // tar ett äpple ur skålen till sig
  const u = p === 0 ? 0.55 : ease(min(1, p / 0.7)), hx = lerp(61, 48, u), hy = lerp(36, 29, u); shadow(g, 16, 61, 9);
  part(g, () => { g.rect(34, 46, 29, 4, C.wood, 4); g.rect(38, 50, 4, 12, C.wood, 2); g.rect(56, 50, 4, 12, C.wood, 2); }); apple(g, 46, 36, 1.2); apple(g, 56, 36, 1.2); part(g, () => g.poly([[37, 37], [63, 37], [58, 47], [42, 47]], K.blue, 3));
  who(g, 'boy', 15, 60, 1.05, { a: { handB: [hx, hy], bendB: [1, 2] }, face: 'grin' }); apple(g, 15 + (hx - 39.5) * 0.82 + 3, 60 + (hy - 61) * 0.82 - 4, 1.3); arr(g, 27, 11, PI, 32, C.gold, 7);
});
redo('close', 8, 2.2, (g, p) => {                     // skjuter igen dörren
  const u = p === 0 ? 0.55 : ease(min(1, p / 0.75)), w = lerp(12, 31, u), d = (1 - u) * 6; part(g, () => g.rect(24, 1, 39, 61, K.frame, 3)); flat(g, () => g.rect(28, 5, 31, 57, K.hole, 0));
  part(g, () => g.poly([[59, 5], [59 - w, 5 - d * 0.2 + d * 0.8], [59 - w, 62 - d * 0.1], [59, 62]], K.door, 3)); flat(g, () => { const x = 59 - w; g.poly([[55, 11], [x + w * 0.24, 11 + d * 0.5], [x + w * 0.24, 29], [55, 28]], K.door, 5); g.poly([[55, 36], [x + w * 0.24, 36], [x + w * 0.24, 54], [55, 55]], K.door, 5); }); part(g, () => g.ell(59 - w + 4, 33, 2.4, 2.4, C.gold, false, null, 5));
  shadow(g, 12, 61, 8); 
  who(g, 'girl', 12, 60, 0.98, { a: { handB: [57, 34], bendB: [1, 2] }, face: 'smile' }); arr(g, 27, 11, PI, 27, C.red, 7);
});
redo('open', 8, 2.2, (g, p) => {                      // öppnar dörren: ljuset faller ut och pilen pekar åt andra hållet mot close
  const u = p === 0 ? 0.8 : ease(min(1, p / 0.75)), w = lerp(31, 11, u), d = u * 6, x = 59 - w; part(g, () => g.rect(24, 1, 39, 61, K.frame, 3)); flat(g, () => { g.rect(28, 5, 31, 57, C.gold, 5); g.rect(30, 8, 20, 54, C.white, 3); });
  part(g, () => g.poly([[59, 5], [x, 5 + d * 0.6], [x, 62 - d * 0.1], [59, 62]], K.door, 3)); flat(g, () => { g.poly([[55, 11], [x + w * 0.24, 11 + d * 0.5], [x + w * 0.24, 29], [55, 28]], K.door, 5); g.poly([[55, 36], [x + w * 0.24, 36], [x + w * 0.24, 54], [55, 55]], K.door, 5); }); part(g, () => g.ell(x + 4, 33, 2.4, 2.4, C.gold, false, null, 5));
  shadow(g, 12, 61, 8); who(g, 'boy', 12, 60, 0.98, { a: { handB: [57, 34], bendB: [1, 2] }, face: 'grin joy' }); arr(g, 24, 11, 0, 30, C.leaf, 7);
});
redo('help', 6, 1.8, (g, p) => {                      // den ena har ramlat, den andra sträcker fram handen
  const s = sin(p * TAU); shadow(g, 18, 61, 10); shadow(g, 47, 61, 13);
  person(g, 48, 66, 0.86, { flip: true, look: { hair: '#2b2230', style: 'bob' }, shirt: C.leaf, a: { legs: sitLegs, handB: [58, 30 - s * 0.6], bendB: [1, 1], handF: [30, 50] }, face: 'frown sadbrow', extra: (t) => part(t, () => { t.ell(50, 48.6, 3.4, 2.6, C.white, false, null, 5); t.rect(49.4, 47, 1.4, 3, C.red, 3); t.rect(48.6, 48, 3, 1.4, C.red, 3); }) });
  who(g, 'boy', 15, 60, 1.16, { ang: 0.1, a: { handB: [56, 36 + s * 0.6], bendB: [1, 1] }, face: 'grin' }); heart(g, 37, 8 - s, 1.5);
});
