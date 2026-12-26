// Svampträsket i hög upplösning: grön månnatt, jättesvampar som lyser, krokiga träd med hängande mossa, dimma, svart vatten
// och häxans stuga långt borta. Används av häxans film (witch-film.js) och strid (witch-layer.js). Verktygen ligger i arena.js.
import { paint, pick, fbm, bay, hex, cl, lerp, hash, glow, canvas, fr } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, hypot, sqrt } = Math;
const SKY = ['#070b20', '#0e1a38', '#143448', '#1f5a58', '#3d8a62', '#9cc86a'].map(hex), MORN = ['#2c3a70', '#5a5a98', '#a878a8', '#eaa090', '#ffcf94', '#fff0c0'].map(hex);
const MOSS = ['#07141a', '#0f2624', '#1a3c2e', '#2c5a38', '#4c8244', '#86b258'].map(hex), WATER = ['#050d18', '#0a1c2a', '#123a42', '#2a7060', '#7cc07c'].map(hex);
export const CAPS = { red: ['#2a0f2c', '#5c1a3e', '#a02c44', '#d8503c', '#ff9a5c'].map(hex), violet: ['#150f38', '#2f2068', '#5c38a0', '#9a5cd8', '#e0a0ff'].map(hex), teal: ['#06202c', '#0c4248', '#187468', '#38b088', '#a4f0b4'].map(hex) };
const STEM = ['#1a1a38', '#3a3858', '#6e6a88', '#a8a8b0', '#e4e4d0'].map(hex);

// En jättesvamp som egen bild. r = hattens radie, h = höjd, C = hattens färger, lit = hur mycket undersidan lyser, haze: [färg, mängd]
export function shroom(r, h, C, seed, o = {}) {
  const w = r * 2 + 4, cx = r + 2, cy = r * 0.72 + 2, lean = (hash(seed, 9) - 0.5) * r * 0.5, G = o.gill || [150, 255, 170], spots = Array.from({ length: 9 }, (_, i) => [(hash(i, seed) - 0.5) * 1.7, -hash(i, seed + 3) * 0.85, 0.07 + hash(i, seed + 5) * 0.11]), lit = o.lit ?? 0.8;
  return paint(w, h + 3, (x, y) => {
    const u = (x - cx) / r, v = (y - cy) / (r * 0.7), lip = 0.1 * (1 - u * u); let p = null;
    if (abs(u) < 1 && v < lip && u * u + v * v < 1) {                                             // hatten
      const nz = sqrt(max(0, 1 - u * u - v * v)), l = -u * 0.5 - v * 0.55 + nz * 0.42 + (fbm(x / (r * 0.16), y / (r * 0.1), seed, 3) - 0.5) * 0.35; p = pick(C, 0.12 + l * 0.72, x, y);
      for (const [a, b, s] of spots) { const du = (u - a * sqrt(max(0.05, 1 - b * b))) / s, dv = (v - b) / (s * 0.75), q = du * du + dv * dv; if (q < 1) p = q > 0.72 ? pick(C, 0.12, x, y) : pick(STEM, 0.45 + l * 0.6, x, y); }
      if (v > lip - 0.07) p = pick(C, 0.95, x, y);
    } else if (abs(u) < 0.97 && v >= lip && v < 0.3 * sqrt(1 - u * u)) { const s = abs(fr(Math.atan2(v + 0.25, u) * 9) - 0.5), e = 1 - abs(u); p = [lerp(24, G[0], lit * (0.25 + s) * (0.5 + e * 0.6)), lerp(30, G[1], lit * (0.25 + s) * (0.5 + e * 0.6)), lerp(50, G[2], lit * (0.25 + s) * (0.5 + e * 0.6))]; }
    if (y > cy + r * 0.12) { const q = (y - cy) / (h - cy), sx = cx + lean * sin(q * PI) * 0.6, sw = r * (0.13 + 0.1 * q * q + 0.03 * sin(q * 9 + seed)), d = (x - sx) / sw; if (abs(d) < 1 && !(p && v < 0.2)) { p = pick(STEM, 0.52 - d * 0.36 + (fbm(x / (r * 0.05), y / (r * 0.5), seed + 2, 2) - 0.5) * 0.5 - q * 0.2, x, y); const g = lit * max(0, 0.7 - q * 1.4); p = [lerp(p[0], G[0], g * 0.5), lerp(p[1], G[1], g * 0.6), lerp(p[2], G[2], g * 0.5)]; } const kj = (y - cy - (h - cy) * 0.3) / (r * 0.16), kd = (x - sx) / (sw * (1.25 + kj)); if (kj > 0 && kj < 1 && abs(kd) < 1) p = pick(STEM, 0.78 - kd * 0.3 - kj * 0.3, x, y); }
    if (p && o.haze) p = p.map((c, i) => lerp(c, o.haze[0][i], o.haze[1])); return p;
  });
}
// Ett krokigt träd med mossa som hänger. dir: åt vilket håll det lutar
export function tree(g, x, b, h, dir, seed, k, C = ['#060d16', '#122430', '#2f5a4c']) {
  const limb = (X, Y, a, l, w, d) => { const n = max(4, round(l / (2 * k))); for (let i = 0; i < n; i++) { a += (hash(i + d * 31, seed) - 0.5) * 0.34; X += cos(a) * l / n; Y += sin(a) * l / n; const r = max(1, w * (1 - i / n * 0.55)); g.fillStyle = C[0]; g.fillRect(round(X - r), round(Y - 1), round(2 * r), max(2, round(l / n + 1))); g.fillStyle = C[1]; g.fillRect(round(X - r), round(Y - 1), max(1, round(r * 0.55)), max(2, round(l / n + 1))); if (d && i % 3 === 1) { const m = (8 + hash(i, seed + d) * 22) * k; g.fillStyle = C[2]; for (let j = 0; j < m; j++) if (hash(j >> 1, i + seed) > 0.18) g.fillRect(round(X + sin(j * 0.25 + i) * k), round(Y + j), max(1, round(k * (j < m * 0.5 ? 1.8 : 1))), 1); } }
    if (d < 3) for (const s of [-1, 1]) limb(X, Y, a + s * (0.45 + hash(d, seed + s) * 0.5), l * 0.62, w * 0.5, d + 1); };
  limb(x, b, -PI / 2 + dir * 0.22, h * 0.5, 9 * k, 0); g.fillStyle = C[0]; for (let i = 0; i < 6; i++) { const q = (i - 2.5) * 7 * k; g.fillRect(round(x + q - 5 * k), round(b - (3 - abs(i - 2.5)) * 3 * k), round(10 * k), round(9 * k)); }
}
// Stugan på pålar med ett lysande fönster
function hut(g, x, b, k) {
  const R = (a, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x + a * k), round(b + y * k), max(1, round(w * k)), max(1, round(h * k))); }; for (const a of [-11, -3, 7]) R(a, -13, 2, 15, '#0b1420'); R(-13, -15, 26, 3, '#1a2430'); R(-11, -31, 22, 17, '#141c2c'); R(-11, -31, 5, 17, '#1f2c3a'); R(-6, -27, 7, 8, '#ffc850'); R(-3, -27, 1, 8, '#5a3a20'); R(-6, -24, 7, 1, '#5a3a20'); R(4, -26, 5, 12, '#0a0f1a');
  for (let j = 0; j < 24; j++) { const w = 1 + j * 0.78, c = sin(j * 0.2) * 3 + 3 - j * 0.12; R(c - w, -53 + j, w * 2, 1.2, j % 5 === 4 ? '#0c1220' : '#241c40'); R(c - w, -53 + j, w * 0.7, 1.2, j % 5 === 4 ? '#141c30' : '#3a2e60'); } R(8, -52, 4, 12, '#1a2230'); glow(g, x - 2.5 * k, b - 23 * k, 34 * k, '255,190,70', 0.65);
}
// hor = horisontens höjd, k = skala (1 = 270 pixlar hög bild), o: { moon 0..1, hut: x 0..1, dawn 0..1, open: glesare i mitten }
export function swamp(W, H, hor, k, o = {}) {
  const mx = W * (o.moon ?? 0.36), my = 62 * k, mr = 27 * k, dw = o.dawn || 0, mid = new Float32Array(W); for (let x = 0; x < W; x++) mid[x] = hor + (fbm(x / (40 * k), 5, 9, 2) - 0.6) * 9 * k;
  const pool = (x, y) => { const z = (y - hor) / (H - hor), sc = 0.3 + z * 1.5; return fbm((x - W / 2) / sc / (74 * k), 15 / (z + 0.3), 63, 3) - 0.55 - abs(z - 0.42) * 0.16 + (z > 0.3 && z < 0.62 ? -0.07 : 0); };
  const c = paint(W, H, (x, y) => {
    if (y < mid[x]) {
      const f = Math.pow(cl(y / hor), 1.15), d = hypot(x - mx, y - my) / mr; let p = pick(SKY, f * 0.86 + cl(1 - d / 5) * 0.26, x, y); if (dw) { const q = pick(MORN, f, x, y); p = p.map((v, i) => lerp(v, q[i], dw)); }
      if (d < 1) { const cr = fbm(x / (8 * k), y / (8 * k), 21, 3); p = cr > 0.58 ? [196, 214, 140] : [238, 246, 186]; if (dw) p = p.map((v) => lerp(v, 255, dw * 0.6)); } else if (d < 1.4 && bay(x, y) < (1.4 - d) * 1.2) p = [150, 190, 120];
      const cd = fbm(x / (74 * k), y / (13 * k), 3, 4), m = cl((cd - 0.53) * 6) * (d < 1.1 ? 0.7 : 0.8); if (m > bay(x, y)) { const q = pick(dw ? MORN : SKY, f * 0.55 + 0.1, x, y); p = p.map((v, i) => lerp(v, q[i], 0.7)); } if (hash(x * 1.9 + y * 5.3, 3) > 0.9987 && f < 0.6 && m <= 0) return [220, 245, 210]; return p;
    }
    const z = (y - mid[x]) / (H - hor), sc = 0.3 + z * 1.5, u = (x - W / 2) / sc / k, w = 60 / (z + 0.2), q = pool(x, y);
    if (q > 0) { const rf = cl(1 - abs(x - mx - sin(y * 0.9) * 5 * k) / ((16 + z * 40) * k)); let v = 0.2 + rf * 0.55 + (fbm(u / 60, w / 1.5, 33, 2) - 0.5) * 0.35 + cl(1 - z * 3) * 0.2; if (q < 0.008) v = 0.95; let p = pick(WATER, v, x, y); return dw ? [lerp(p[0], 250, dw * (0.2 + v * 0.5)), lerp(p[1], 170, dw * (0.15 + v * 0.45)), lerp(p[2], 150, dw * (0.15 + v * 0.4))] : p; }
    const n = fbm(u / 46, w / 14, 45, 3), f2 = fbm(u / 6, w / 3, 71, 2); let v = 0.36 + (n - 0.5) * 0.9 + (f2 - 0.5) * 0.45 - z * 0.05 + cl(1 - abs(x - mx) / (110 * k)) * 0.12 + (y - mid[x] < 1.4 ? 0.3 : 0); if (q > -0.02) v -= 0.18; const p = pick(MOSS, v, x, y); return dw ? [min(255, p[0] + 62 * dw), p[1] + 26 * dw, p[2] + 10 * dw] : p;
  });
  const g = c.getContext('2d'), hz = dw ? [214, 150, 150] : [40, 100, 94], put = (im, x, b) => g.drawImage(im, round(x - im.width / 2), round(b - im.height));
  // bortre skogen: svampar i dis, stugan, sedan närmare svampar som lyser
  for (let i = 0; i < 26; i++) { const x = (i + hash(i, 1) * 0.9) / 25 * W, r = (8 + hash(i, 2) * 15) * k, h = r * (1.6 + hash(i, 3) * 2); put(shroom(round(r), round(h), CAPS[['teal', 'violet', 'teal', 'red'][i % 4]], i + 3, { lit: 0.5, haze: [hz, 0.62] }), x, hor + 2 * k); }
  hut(g, W * (o.hut ?? 0.52), hor + 5 * k, k * 0.95); fog(g, W, hor - 13 * k, 20 * k, dw ? '255,220,190' : '120,200,160', 0.3, 1);
  for (const [x, r, h, cn, b] of o.shrooms || [[0.035, 44, 128, 'red', 14], [0.135, 21, 56, 'teal', 7], [0.29, 15, 36, 'violet', 6], [0.4, 11, 25, 'teal', 5], [0.63, 18, 46, 'violet', 6], [0.9, 30, 86, 'teal', 9], [0.985, 46, 142, 'violet', 16]]) { const X = W * x, B = hor + b * k; glow(g, X, B - h * k + r * k * 0.85, r * 1.9 * k, cn === 'red' ? '255,170,90' : cn === 'teal' ? '110,255,180' : '200,130,255', 0.32); put(shroom(round(r * k), round(h * k), CAPS[cn], round(x * 97) + 2, { gill: cn === 'red' ? [255, 196, 120] : cn === 'teal' ? [140, 255, 180] : [226, 160, 255], haze: dw ? [[255, 190, 160], 0.18] : null }), X, B + 2 * k); g.fillStyle = '#0f2624'; for (let j = 0; j < 9; j++) g.fillRect(round(X + (j - 4.5) * r * 0.12 * k), round(B - hash(j, 3) * 5 * k), max(1, round(1.4 * k)), round(6 * k)); }
  if (!o.noTrees) { tree(g, W * 0.215, hor + 9 * k, 150 * k, -0.6, 4, k * 0.75); tree(g, W * 0.79, hor + 8 * k, 160 * k, 0.8, 11, k * 0.8); }
  // vass och gräs i kanterna
  for (let i = 0; i < 90; i++) { const x = hash(i, 51) * W, y = hor + (6 + hash(i, 52) * 34) * k, l = (5 + hash(i, 53) * 9) * k; if (pool(x, y) > -0.05 && hash(i, 57) > 0.3) continue; g.fillStyle = i % 3 ? '#1a3c2e' : '#4c8244'; for (let j = 0; j < l; j++) g.fillRect(round(x + (hash(i, 54) - 0.5) * j * j * 0.05 / k), round(y - j), max(1, round(k * (1 - j / l) * 1.6)), 1); }
  glow(g, mx, my, 110 * k, '190,240,150', 0.34 * (1 - dw * 0.5)); return c;
}
// Dimstråk: mjuka vågräta band i pixlar
export function fog(c, W, y, h, rgb, a, seed, t = 0) { for (let j = 0; j < h; j++) { const e = sin((j + 0.5) / h * PI) ** 1.5; for (let x = 0; x < W; x += 6) { const v = fbm((x + t * 9) / (h * 2.4), j / (h * 0.5), seed, 2); c.fillStyle = `rgba(${rgb},${(a * e * cl((v - 0.25) * 2)).toFixed(3)})`; c.fillRect(x, round(y + j), 6, 1); } } }
export function fogStrip(W, h, rgb, a, seed) { const n = canvas(W, h); fog(n.getContext('2d'), W, 0, h, rgb, a, seed); return n; }
// Eldflugor och sporer som lyser och svävar uppåt
export function motes(c, W, H, t, n, k, a = 1) { for (let i = 0; i < n; i++) { const z = 0.5 + hash(i, 5) * 0.8, y = H * (0.95 - fr(hash(i, 3) + t * 0.018 * z) * 0.8), x = fr(hash(i, 4) + sin(t * 0.4 * z + i) * 0.02 + t * 0.004) * W, b = a * (0.35 + 0.65 * max(0, sin(t * (0.9 + hash(i, 6)) + i * 2))), s = max(1, round(z * 1.6 * k)), v = i % 4 === 0; c.globalAlpha = b; c.fillStyle = v ? '#e6b0ff' : '#e8ff9a'; c.fillRect(round(x), round(y), s, s); if (z > 0.8) glow(c, x, y, 7 * k * z, v ? '200,120,255' : '190,255,90', 0.5 * b); } c.globalAlpha = 1; }
