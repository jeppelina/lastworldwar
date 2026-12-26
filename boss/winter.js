// Frostbergen i hög upplösning: blå timme med måne och norrsken, snöiga toppar, granar och en frusen sjö. Används av jättens film
// (giant-film.js) och strid (giant-layer.js). Samma verktyg som slagfältet i arena.js.
import { paint, pick, fbm, bay, hex, cl, lerp, hash, glow, fr } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, hypot } = Math;
const SKY = ['#0c1038', '#1a2360', '#2f4590', '#5876b8', '#9ab4dc', '#e4d4e4'].map(hex), ROCK = ['#161c44', '#26325e', '#3f5080', '#6478a6'].map(hex), SNOW = ['#3a4c8c', '#5f7cb8', '#8fb0dc', '#c0d8f2', '#e8f2ff', '#ffffff'].map(hex), ICE = ['#1c3a78', '#2f64a6', '#5a9ccc', '#a4d8ea', '#e4fbff'].map(hex);

// hor = horisontens höjd, k = skala (1 = 270 pixlar hög bild), o: { moon: månens x 0..1, peaks: [[x 0..1, höjd, bredd]], lake: x 0..1, dawn: 0..1 morgonljus }
export function winter(W, H, hor, k, o = {}) {
  const mx = W * (o.moon ?? 0.3), my = 46 * k, mr = 17 * k, dw = o.dawn || 0, P = (o.peaks || [[0.08, 96, 0.75], [0.27, 64, 0.8], [0.5, 112, 0.7], [0.74, 82, 0.8], [0.95, 118, 0.72]]).map(([x, h, w]) => [W * x, h * k, w]), far = new Float32Array(W), mid = new Float32Array(W);
  const MORN = ['#3a4a96', '#6a78c0', '#b48cc0', '#f4a89c', '#ffd49a', '#fff0c8'].map(hex);
  const ORD = P.map((q, i) => i).sort((a, b) => P[a][1] - P[b][1]), top = P.map(([X, h, w], i) => { const a = new Float32Array(W); for (let x = 0; x < W; x++) { const d = abs(x - X) / k; a[x] = hor - h + d * w * k + (fbm(x / (9 * k), i * 3, 5, 3) - 0.5) * 15 * k * min(1, d / 14) - (fbm(x / (26 * k), i, 8, 2) - 0.5) * 16 * k * min(1, d / 24); } return a; });      // de lägsta topparna står närmast
  for (let x = 0; x < W; x++) { far[x] = min(hor, ...top.map((a) => a[x])); mid[x] = hor + (fbm(x / (70 * k), 5, 9, 2) - 0.62) * 13 * k; }
  const c = paint(W, H, (x, y) => {
    if (y < far[x] && y < mid[x]) {
      const f = Math.pow(cl(y / hor), 1.1), d = hypot(x - mx, y - my) / mr; if (d < 1) { const cr = fbm(x / (6 * k), y / (6 * k), 21, 2); return cr > 0.6 ? [206, 218, 240] : [246, 250, 255]; }
      let p = pick(SKY, f * 0.92 + cl(1 - d / 5) * 0.2, x, y); if (dw) { const q = pick(MORN, f, x, y); p = [0, 1, 2].map((i) => lerp(p[i], q[i], dw)); }
      if (d < 1.5 && bay(x, y) < (1.5 - d) * 0.8) p = [200, 216, 244];
      if (hash(x * 1.9 + y * 5.3, 3) > 0.9985 && f < 0.75) return [235, 245, 255];
      // norrsken: tre band med strålar uppåt
      let a = 0, vio = 0; for (const [y0, amp, s, w, g] of [[92, 26, 3, 62, 1], [66, 20, 9, 46, 0.7], [118, 14, 15, 34, 0.6]]) { const e = (y0 + sin(x / (74 * k) + s) * amp + fbm(x / (40 * k), s, s, 2) * 22) * k, q = e - y; if (q < -16 * k) continue; const ray = 0.45 + 0.75 * fbm(x / (3.4 * k), s, s + 4, 2), v = q < 0 ? (1 + q / (16 * k)) ** 2 : Math.exp(-q / (w * k * ray * 0.6)); a += v * g * ray * (0.35 + 0.65 * fbm(x / (60 * k), 7, s + 8, 2) * 1.5); vio += q > 0 ? v * cl(q / (w * k)) * g : 0; }
      a = floor(cl(a * 0.85) * 6 + bay(x, y)) / 6 * (1 - dw * 0.8); return [p[0] + 30 * a + vio * 120, p[1] + 175 * a - vio * 40, p[2] + 95 * a + vio * 40];
    }
    if (y < mid[x]) { const j = ORD.find((i) => y >= top[i][x]) ?? 0, [X, h] = P[j], q = y - (hor - h), e = q * 0.12 + (fbm(x / (12 * k), y / (9 * k), 31, 3) - 0.5) * 26 * k, left = x < X + e, n = fbm((x + (left ? y : -y) * 0.7) / (6 * k), y / (15 * k), 41, 3); const sn = n + (1 - q / (h * 1.5)) * 0.42 > 0.62; let p = sn ? pick(SNOW, (left ? 0.6 : 0.16) + (n - 0.5) * 0.4, x, y) : pick(ROCK, (left ? 0.7 : 0.2) + (n - 0.5) * 0.8, x, y); const z = 0.22 + cl(q / h) * 0.42, F = dw ? [lerp(66, 236, dw), lerp(88, 176, dw), lerp(158, 190, dw)] : [66, 88, 158]; return [0, 1, 2].map((i) => lerp(p[i], F[i], z)); }
    // marken: snö i vågor, och en frusen sjö som speglar norrskenet
    const z = (y - mid[x]) / (H - hor), sc = 0.25 + z * 1.6, u = (x - W / 2) / sc / k, w = 60 / (z + 0.2), lx = (x - W * (o.lake ?? 0.4)) / (W * 0.27), ly = (y - hor - 21 * k) / (9 * k), ed = (fbm(x / (16 * k), y / (4 * k), 61, 2) - 0.5) * 0.7;
    if (lx * lx + ly * ly + ed < 1) { const r = lx * lx + ly * ly + ed, st = fbm(x / (3 * k), 4, 77, 2), v = 0.3 + (st - 0.5) * 0.5 + (y - hor) / (60 * k); if (r > 0.9) return pick(SNOW, 0.86, x, y); if (abs(fbm(u / 26, w / 9, 83, 3) - 0.5) < 0.012) return [214, 244, 255]; const p = pick(ICE, v, x, y), a = cl(1 - abs(lx + 0.1) * 1.3) * (0.3 + st * 0.5) * (1 - dw); return [p[0], p[1] + 70 * a, p[2] + 30 * a]; }
    const big = fbm(u / 150, w / 46, 45, 3), dr = sin(w * 0.8 + fbm(u / 80, w / 20, 31, 3) * 16 + u * 0.02); let v = 0.6 + (big - 0.5) * 0.9 + dr * 0.06 * cl(z * 4) - z * 0.1 + (y - mid[x] < 1.4 ? 0.25 : 0); v += cl(1 - abs(x - mx) / (90 * k)) * 0.1; if (hash(x * 3.1 + y * 7.7, 3) > 0.9955) v = 1; const p = pick(SNOW, v, x, y); return dw ? [min(255, p[0] + 46 * dw), p[1] + 6 * dw, p[2] - 14 * dw] : p;
  });
  const g = c.getContext('2d');
  // skogen vid bergens fot: tre rader små granar, de bortersta blekast
  for (const [r, dy, hh, st, cs] of [[1, -7, 17, 4.6, ['#4a609c', '#5a74ac', '#a8c0e4', '#7f9acc']], [2, -3, 19, 5.4, ['#2e4078', '#3c5288', '#c0d4f0', '#7c98c8']], [3, 1, 21, 7, ['#182650', '#263c68', '#dce8fa', '#86a2d0']]]) for (let i = 0; i * st * k < W + 8 * k; i++) { const x = (i + hash(i, r) * 0.8) * st * k, gap = fbm(i * st / 44, r, 91, 2); if (gap < 0.36) continue; const xi = max(0, min(W - 1, round(x))); pine(g, x, mid[xi] + (dy + 2 + hash(i, r + 5) * 2) * k, hh * k * (0.65 + hash(i, r + 9) * 0.6), k, cs); }
  for (const [x, b, s] of o.trees || [[0.03, 24, 1.15], [0.105, 12, 0.8], [0.925, 14, 0.85], [0.985, 30, 1.25]]) pine(g, W * x, hor + b * k, 62 * k * s, k);
  glow(g, mx, my, 92 * k, '190,215,255', 0.3); return c;
}
// En gran med snötyngda grenar
export function pine(g, x, b, h, k, C) {
  const [dk, md, sn, sh] = C || ['#1d3358', '#2c4a72', '#f2f8ff', '#9fbce4']; x = round(x); g.fillStyle = 'rgba(40,56,120,.4)'; if (!C) for (let j = -2; j <= 2; j++) g.fillRect(round(x - h * 0.2), round(b + j), round(h * 0.52), 1); g.fillStyle = '#2a2140'; g.fillRect(x - round(1.6 * k), round(b - h * 0.12), max(2, round(3.2 * k)), round(h * 0.13));
  for (let i = 5; i >= 0; i--) { const y0 = b - h + i * h * 0.145, hh = h * 0.25, ww = (0.055 + i * 0.046) * h; for (let j = 0; j < hh; j++) { const u = j / hh, w = ww * Math.pow(u, 0.85) + 1, y = round(y0 + j); g.fillStyle = u > 0.86 && !C ? '#111a3c' : dk; g.fillRect(round(x - w), y, round(2 * w), 1); g.fillStyle = md; g.fillRect(round(x - w), y, round(w * 0.7), 1); if (u < 0.55 + 0.25 * hash(i * 9 + (j >> 1), 5)) { g.fillStyle = sn; g.fillRect(round(x - w), y, round(w * 1.15), 1); g.fillStyle = sh; g.fillRect(round(x + w * 0.15), y, round(w * 0.7), 1); } } }
}
// Snöfall som driver med vinden. wind: hur mycket det blåser åt vänster (0 = rakt ner), a = styrka
export function flakes(c, W, H, t, n, k, wind = 0.4, a = 1) { for (let i = 0; i < n; i++) { const z = 0.4 + hash(i, 5) * 0.9, y = fr(hash(i, 3) + t * z * 34 * k / H * (1 + wind * 0.4)) * H, x = fr(hash(i, 4) - t * wind * z * 150 * k / W + sin(t * 1.3 + i) * 0.006) * W, s = max(1, round(z * 1.7 * k)); c.globalAlpha = a * (0.45 + z * 0.4); c.fillStyle = z > 0.8 ? '#ffffff' : '#c8dcf8'; c.fillRect(round(x), round(y), wind > 1.2 ? s * 4 : s, s); } c.globalAlpha = 1; }
