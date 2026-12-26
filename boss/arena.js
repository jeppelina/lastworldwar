// Slagfältet vid Sentence Volcano i hög upplösning: himlen, vulkanen, kejsarens torn långt borta, marken, röken, glöden och
// hjälten. Används av bossens film (film.js) och av striden (mech-layer.js), så att filmen övergår i striden på samma plats.
import { G, ramp } from '../pixel.js';
import { drawHero } from '../hero.js';
const { sin, cos, PI, max, min, floor, ceil, round, abs, hypot } = Math;
export const cl = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, u) => a + (b - a) * u, sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, seg = (p, a, b) => cl((p - a) / (b - a)), fr = (v) => v - floor(v);
export const hash = (i, s = 0) => fr(sin(i * 127.1 + s * 311.7 + 1.3) * 43758.5453);
export const vn2 = (x, y, s) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash(a + b * 57.3, s); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
export const fbm = (x, y, s, o = 4) => { let a = 0, w = 0, k = 1; for (let i = 0; i < o; i++) { a += vn2(x, y, s + i * 7) * k; w += k; k *= 0.5; x *= 2.03; y *= 2.03; } return a / w; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; export const bay = (x, y) => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, ceil(w)); c.height = max(1, ceil(h)); return c; };

// En bild pixel för pixel. fn(x, y) ger [r, g, b] eller [r, g, b, a] eller null.
export function paint(w, h, fn) { const c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(c.width, c.height), d = im.data; for (let j = 0, i = 0; j < c.height; j++) for (let k = 0; k < c.width; k++, i += 4) { const p = fn(k, j); if (!p) continue; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3] ?? 255; } x.putImageData(im, 0, 0); return c; }
export const pick = (stops, f, x, y) => { const n = stops.length - 1, v = cl(f) * n * 4 + bay(x, y) - 0.5, q = max(0, min(n * 4, round(v))) / 4, i = min(n - 1, floor(q)), u = q - i, a = stops[i], b = stops[i + 1]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };

const NIGHT = ['#07050f', '#150a20', '#2e0f2c', '#5c1a32', '#9c3230', '#d8662e'].map(hex), DUSK = ['#1c1434', '#43204c', '#84304e', '#c9553f', '#f0954a', '#ffcf7a'].map(hex);
const ROCK = ['#0a0811', '#171220', '#2a2030', '#43303c', '#6a4644'].map(hex);

// Bakgrunden. hor = horisontens höjd, k = skala (1 = 270 pixlar hög bild), o: { dusk: varm kvällshimmel, sun: x för den röda solen 0..1, cone: x för vulkanen }
export function backdrop(W, H, hor, k, o = {}) {
  const sky = o.dusk ? DUSK : NIGHT, sx = W * (o.sun ?? 0.62), sy = hor - 34 * k, sr = 58 * k, vx = W * (o.cone ?? 0.36), vh = 92 * k, vy = hor - vh, tx = W * (o.tower ?? 0.87);
  const ridge = (x, s, a, w) => { const f = 1 - abs(fbm(x / w, 3.3, s, 4) * 2 - 1); return a * f * f; };
  const far = new Float32Array(W), mid = new Float32Array(W);
  for (let x = 0; x < W; x++) { const e = abs(x - W * 0.5) / W; far[x] = hor - ridge(x, 11, 40 * k, 46 * k) * (0.7 + e) - 5 * k; mid[x] = hor - ridge(x + 400, 23, 32 * k, 24 * k) * (0.35 + e * 1.6) + 2 * k; const c = abs(x - vx), top = 11 * k; if (c < top) far[x] = min(far[x], vy + 3 * k + sin(x * 1.1) * 1.4); else { const q = vy + Math.pow((c - top) / k, 0.86) * 1.05 * k + (fbm(x / (7 * k), 1, 5) - 0.5) * 7 * k; far[x] = min(far[x], q); } }
  const c = paint(W, H, (x, y) => {
    if (y < far[x]) {
      let f = Math.pow(cl(y / hor), 1.5); const cd = fbm(x / (62 * k), y / (17 * k), 3), band = cl((cd - 0.5) * 4), d = hypot(x - sx, y - sy) / sr; let p = pick(sky, f + (cd - 0.5) * 0.16, x, y);
      if (d < 1) { const q = pick([[255, 120, 60], [226, 62, 44], [150, 30, 46]], cl((y - sy + sr) / (2 * sr)) * 0.9 + (fbm(x / 9 / k, y / 9 / k, 8) - 0.5) * 0.35, x, y); p = q; } else if (d < 1.9 && bay(x, y) < (1.9 - d) * 0.42) p = [p[0] + 46, p[1] + 12, p[2] + 10];
      if (band > 0) { const m = min(1, band) * (d < 1.05 ? 0.92 : 0.7), dk = pick(sky, f * 0.55, x, y), edge = cd - fbm(x / (62 * k), (y - 3 * k) / (17 * k), 3); const l = edge > 0.018 && y > hor * 0.3 ? 1.35 : 0.75; p = bay(x, y) < m ? [dk[0] * l, dk[1] * l, dk[2] * l] : p; }
      const pl = (x - vx - (vy - y) * 0.35 + sin(y / 13 / k) * 6 * k) / (8 * k + (vy - y) * 0.32), sv = y < vy + 4 * k && abs(pl) < 1 ? fbm(x / (11 * k), (y + 40) / (11 * k), 14) + (1 - pl * pl) * 0.45 - 0.62 : -1; if (sv > 0) { const g = cl(1 - (vy - y) / (70 * k)); p = pick([[14, 10, 20], [36, 22, 34], [90, 34, 38], [210, 88, 40]], sv * 0.9 + g * g * 0.65 * (0.4 + sv), x, y); }
      return p;
    }
    if (y < mid[x]) {
      const h = y - far[x], c0 = abs(x - vx); let v = 0.3 + (fbm(x / (5 * k), y / (9 * k), 31) - 0.5) * 0.55 + (h < 1.2 ? 0.35 : 0) + (x < vx && c0 < 90 * k ? -0.12 : 0.08); const haze = cl((y - hor + 26 * k) / (30 * k)); let p = pick(ROCK, v, x, y); p = [lerp(p[0], 150, haze * 0.45), lerp(p[1], 44, haze * 0.4), lerp(p[2], 44, haze * 0.32)];
      if (c0 < 60 * k) for (const [a, b, w] of [[-0.16, 0.9, 2.2], [0.1, 1, 2.8], [0.42, 0.62, 1.7], [-0.5, 0.5, 1.5]]) { const q = y - vy, lx = vx + a * q + sin(q / (6 * k) + a * 9) * 3 * k; if (q < vh * b && abs(x - lx) < w * k * (1 - q / vh * 0.6) && q > 0) p = abs(x - lx) < w * k * 0.4 ? [255, 214, 110] : bay(x, y) < 0.7 ? [255, 122, 40] : [200, 60, 34]; }
      if (c0 < 11 * k && h < 3 * k) p = [255, 190, 90]; return p;
    }
    if (y < hor) { const v = 0.12 + (fbm(x / (4 * k), y / (6 * k), 41) - 0.5) * 0.35 + (y - mid[x] < 1 ? 0.3 : 0); return pick(ROCK, v, x, y); }
    // marken: lavaflod vid horisonten, sedan basalt med glödande sprickor som blir glesare mot kameran
    const z = (y - hor) / (H - hor), riv = 5.5 * k; if (y - hor < riv) { const q = fbm(x / (13 * k), y / (1.6 * k), 51); return q > 0.62 ? [255, 210, 110] : q > 0.42 ? [255, 126, 44] : q > 0.3 ? [198, 58, 34] : [60, 22, 30]; }
    const sc = 8 + z * 34, u = (x - W / 2) / (sc * k), w = 9 / (z + 0.12), n1 = fbm(u, w, 61, 3), n2 = fbm(u * 3, w * 3, 67, 2), cr = abs(n1 - 0.5); let v = 0.26 + (n2 - 0.5) * 0.7 + z * 0.06 + (fbm(u, w - 0.12, 61, 3) < n1 ? 0.1 : -0.06);
    if (cr < 0.0085 + (1 - z) * 0.004 && fbm(u * 0.3, w * 0.3, 71, 2) > 0.49) return cr < 0.0045 ? [255, 176, 74] : [214, 66, 34]; if (cr < 0.02) v -= 0.22;
    const p = pick(ROCK, v, x, y), gl = cl(1 - (y - hor) / (30 * k)); return [min(255, p[0] + gl * 74), p[1] + gl * 15, p[2] + gl * 4];
  });
  // kejsarens torn långt borta, med stjärnan över
  if (o.tower !== null) { const g = c.getContext('2d'), b = round(hor - 4 * k), s = k * 0.8, X = round(tx); g.fillStyle = '#0d0814'; for (const [a, q, w, h] of [[-5, 58, 10, 58], [-14, 26, 6, 26], [9, 30, 6, 30], [-9, 64, 18, 7], [-11, 70, 4, 8], [7, 70, 4, 8]]) g.fillRect(round(X + a * s), round(b - q * s), round(w * s), round(h * s)); g.fillStyle = '#ff7a2e'; for (const [a, q] of [[-1, 46], [-2, 30], [1, 18], [-12, 16], [11, 20]]) g.fillRect(round(X + a * s), round(b - q * s), max(1, round(1.6 * s)), max(1, round(2.6 * s))); star(g, X, b - 86 * s, 7 * s, '#ffe98a'); glow(g, X, b - 86 * s, 24 * s, '255,226,130', 0.5); }
  return c;
}
export function star(c, x, y, r, col) { c.fillStyle = col; for (let j = -ceil(r); j <= r; j++) { const w = floor((1 - Math.sqrt(abs(j) / r)) * r * 0.72); if (w >= 0) c.fillRect(round(x - w), round(y + j), 2 * w + 1, 1); } }
// Rök som en sömlös remsa: dras i sidled i olika fart.
export function smoke(W, H, k, col, s, dens = 1) { const [r, g, b] = hex(col), P = W; return paint(W, H, (x, y) => { const e = sin(cl(y / H) * PI), u = x / P, a = fbm(x / (40 * k), y / (17 * k), s, 4), q = fbm((x - P) / (40 * k), y / (17 * k), s, 4), v = lerp(a, q, u), d = cl((v - 0.42) * 3.4) * e * dens; return d > 0.03 ? [r, g, b, floor(cl(d) * 6 + bay(x, y)) / 6 * 255] : null; }); }
export function drift(c, im, x, y, a = 1) { const w = im.width, X = -(((x % w) + w) % w); c.globalAlpha = a; for (let i = X; i < c.canvas.width; i += w) c.drawImage(im, round(i), round(y)); c.globalAlpha = 1; }
export function glow(c, x, y, r, rgb, a) { if (a <= 0 || r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.35, `rgba(${rgb},${a * 0.42})`); g.addColorStop(1, `rgba(${rgb},0)`); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(floor(x - r), floor(y - r), ceil(r * 2), ceil(r * 2)); c.globalCompositeOperation = 'source-over'; }
export function embers(c, W, H, t, n, k, wind = 1) { for (let i = 0; i < n; i++) { const sp = 12 + hash(i, 52) * 30, y = H - fr(hash(i, 51) + t * sp / H) * H, x = fr(hash(i, 53) - t * 0.03 * wind * (0.5 + hash(i, 5)) + sin(t * 1.4 + i) * 0.008) * W, on = hash(floor(t * 7) + i, 5), s = max(1, round((hash(i, 9) > 0.8 ? 2 : 1) * k)); c.fillStyle = on > 0.6 ? '#ffe08a' : on > 0.2 ? '#ff8a2e' : '#a8381e'; c.fillRect(round(x), round(y), s, s); } }

// Hjälten i hög upplösning. pixel.js ritar formerna, men enstaka punkter och linjer görs lika grova som resten av figuren.
class Big extends G {
  dot(x, y, rp, lv = 3) { const [a, b] = this.pt(x, y), n = max(1, round(this.t.k)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.set(floor(a) + i, floor(b) + j, rp, lv); }
  line(x0, y0, x1, y1, rp, lv = 3) { const n = max(1, ceil(max(abs(x1 - x0), abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.dot(lerp(x0, x1, i / n), lerp(y0, y1, i / n), rp, lv); }
}
// Figurerna ritas på en egen duk så att mörker och lavaljus kan läggas på just dem.
export class Puppet {
  constructor(w, h) { this.g = new Big(w, h); this.c = canvas(w, h); this.x = this.c.getContext('2d'); this.w = w; this.h = h; }
  // fn(g) ritar. o: { shade: 'r,g,b', a, under: 'r,g,b', ua (sken underifrån), fy: var fötterna är, rim: färg på kanten mot ljuset, rx }
  draw(fn, o = {}) {
    const { g, x, w, h } = this; g.clear(); fn(g); g.paint(x); x.globalCompositeOperation = 'source-atop'; if (o.a) { x.fillStyle = `rgba(${o.shade || '14,8,34'},${o.a})`; x.fillRect(0, 0, w, h); }
    if (o.ua) { const q = x.createLinearGradient(0, o.fy, 0, o.fy - (o.uh || 60)); q.addColorStop(0, `rgba(${o.under || '255,110,40'},${o.ua})`); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }
    x.globalCompositeOperation = 'source-over';
    if (o.rim) { if (!this.r) { this.r = canvas(w, h); this.rx = this.r.getContext('2d'); } const r = this.rx; r.globalCompositeOperation = 'copy'; r.drawImage(this.c, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = o.rim; r.fillRect(0, 0, w, h); r.globalCompositeOperation = 'destination-out'; r.drawImage(this.c, o.rx ?? -1, o.ry ?? 1); r.globalCompositeOperation = 'source-over'; x.drawImage(this.r, 0, 0); }
    return this.c;
  }
}
// mode: 'kneel' utmattad på knä, 'stand' vanlig, 'ready' redo. u = 0..1 på väg från knä till stående. x, y = fötterna, k = skala.
export function hero(g, look, gear, x, y, k, t, o = {}) {
  const u = o.up ?? 1, kn = 1 - sm(u), pant = sin(t * 5.2) * kn, gr = Object.assign({}, gear, { pet: null }), a = { t, noShadow: true, noPet: true, noFx: true, blink: o.blink ?? (kn > 0.5 ? sin(t * 0.9) > -0.35 : (t % 3.4) < 0.14) };
  if (kn > 0.02) { const dn = 9.5 * kn, gy = 61.5 - dn; a.legs = { b: [lerp(34, 35, kn), lerp(53, gy - 0.5, kn), lerp(32, 25, kn), lerp(58, gy - 1, kn), kn * 1.1], f: [lerp(45, 50, kn), lerp(53, gy - 8, kn), lerp(46, 49, kn), lerp(58, gy - 4, kn), 0] }; a.wAng = lerp(0.42, 2.86, kn); a.hand = [lerp(0, 5, kn), lerp(0, -4, kn) + pant * 0.5]; g.push(x, y, 0.07 * kn + pant * 0.012, k); g.push(-39.5, -61.5 + dn + pant * 0.7); }
  else { if (o.ready) { a.wAng = lerp(0.42, -0.35, o.ready); a.hand = [2 * o.ready, -7 * o.ready]; } g.push(x, y, 0, k); g.push(-39.5, -61.5); }
  drawHero(g, look, gr, a); g.pop(); g.pop();
}
export { ramp };
