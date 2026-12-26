// Den skarpa ritytan (stil A): samma former, färger och anrop som G i pixel.js, men varje bildpunkt är delad i S x S.
// Allt utanför räknar i de gamla koordinaterna: w och h, push, pt och set är som förut. Bara bilden (R, L) är finare,
// W x H punkter. Vill någon läsa eller skriva punkter direkt: at(x, y) ger index för mitten av en gammal bildpunkt, put() fyller den.
//   kontur och kantljus följer figurens skala, så att en stor figur får lika kraftig linje som en liten
//   set() fyller hela den gamla bildpunkten, så gnistor och effekter behåller sin storlek
import { G, RAMPS } from './pixel.js';
const { min, max, floor, ceil, round, hypot } = Math;
const RING = [];               // konturens grannar per bredd, närmast först
const ring = (n) => { if (!RING[n]) { const a = []; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const d = x * x + y * y; if (d && d <= n * n + 0.5) a.push([x, y, d]); } RING[n] = a.sort((p, q) => p[2] - q[2]); } return RING[n]; };
let PAL = new Uint32Array(0), PALN = 0;
const pal = () => { if (PALN !== RAMPS.length) { PALN = RAMPS.length; PAL = new Uint32Array(PALN * 6); RAMPS.forEach((r, i) => r.forEach((c, l) => { PAL[i * 6 + l] = (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; })); } return PAL; };

export class Sharp extends G {
  constructor(w, h, S = 3) {
    super(1, 1); this.w = w; this.h = h; this.S = S; this.W = w * S; this.H = h * S; const n = this.W * this.H;
    this.R = new Int16Array(n).fill(-1); this.L = new Int8Array(n); this.r = new Int16Array(n).fill(-1); this.l = new Int8Array(n); this.near = new Uint8Array(n);
    this.bx0 = this.W; this.by0 = this.H; this.bx1 = -1; this.by1 = -1;
  }
  like() { return new Sharp(this.w, this.h, this.S); }
  at(x, y) { const S = this.S, c = S >> 1; return (y * S + c) * this.W + x * S + c; }
  box(x0, y0, x1, y1) { if (x0 < this.bx0) this.bx0 = x0; if (x1 > this.bx1) this.bx1 = x1; if (y0 < this.by0) this.by0 = y0; if (y1 > this.by1) this.by1 = y1; }
  row(y, a, b, rp, lv) { const o = y * this.W; this.r.fill(rp, o + a, o + b); this.l.fill(lv, o + a, o + b); }
  set(x, y, rp, lv) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const S = this.S; x = floor(x) * S; y = floor(y) * S; for (let j = 0; j < S; j++) this.row(y + j, x, x + S, rp, lv); this.box(x, y, x + S - 1, y + S - 1); }
  put(x, y, rp, lv, free = false) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const { S, W, R, L } = this; for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) { const i = (y * S + j) * W + x * S + k; if (free && R[i] >= 0) continue; R[i] = rp; L[i] = lv; } }
  // En glimt i auran: en liten stjärna för de starkaste, annars en prick. Mindre än en gammal bildpunkt, så att skenet blir fint.
  glint(x, y, rp, lv) { const { S, W, H, R, L } = this, i = this.at(x, y), p = (q) => { if (q >= 0 && q < W * H && R[q] < 0) { R[q] = rp; L[q] = lv; } }; p(i); if (lv === 5 && S > 2) { p(i - 1); p(i + 1); p(i - W); p(i + W); } else if (lv > 3) { p(i + 1); p(i + W); p(i + W + 1); } }
  poly(pts, rp, lv = 3) {
    const S = this.S, n = pts.length, P = new Array(n); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const p = this.pt(pts[i][0], pts[i][1]); p[0] *= S; p[1] *= S; P[i] = p; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    const W = this.W, a0 = max(0, floor(y0)), a1 = min(this.H - 1, ceil(y1)); lv = round(lv);
    for (let y = a0; y <= a1; y++) { const s = y + 0.5, xs = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1 < n ? i + 1 : 0]; if ((a[1] <= s && b[1] > s) || (b[1] <= s && a[1] > s)) xs.push(a[0] + ((s - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      if (xs.length > 2) xs.sort((a, b) => a - b); else if (xs.length === 2 && xs[0] > xs[1]) xs.reverse();
      for (let j = 0; j + 1 < xs.length; j += 2) { const l = max(0, round(xs[j])), r = min(W, round(xs[j + 1])); if (r > l) { this.row(y, l, r, rp, lv); this.box(l, y, r - 1, y); } } }
  }
  ell(cx, cy, rx, ry, rp, shade = true, pred = null, lv = 3) {
    const [X0, Y0] = this.pt(cx, cy), { S, W, H, r, l } = this, X = X0 * S, Y = Y0 * S, k = this.t.k * S; rx *= k; ry *= k; const st = shade === true ? 1.9 : shade || 0, up = st < 1.5 ? 0.3 : 0; lv = round(lv);
    for (let y = max(0, floor(Y - ry)); y <= min(H - 1, ceil(Y + ry)); y++) { const dy = (y + 0.5 - Y) / ry, q = 1 - dy * dy; if (q <= 0) continue; const hw = Math.sqrt(q) * rx, a = max(0, ceil(X - hw - 0.5)), b = min(W - 1, floor(X + hw - 0.5)); if (b < a) continue; const o = y * W; let any = false;
      if (!st && !pred) { this.row(y, a, b + 1, rp, lv); any = true; }
      else for (let x = a; x <= b; x++) { const dx = (x + 0.5 - X) / rx; if (pred && !pred(dx, dy, dx * dx + dy * dy)) continue; any = true; r[o + x] = rp; l[o + x] = st ? max(1, min(5, round(3 + up - (dx * 0.55 + dy * 0.8) * st))) : lv; }
      if (any) this.box(a, y, b, y); }
  }
  dot(x, y, rp, lv = 3) { const k = this.t.k * this.S; if (k >= 1) return this.poly([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], rp, lv); const [a, b] = this.pt(x + 0.5, y + 0.5), X = floor(a * this.S), Y = floor(b * this.S); if (X >= 0 && Y >= 0 && X < this.W && Y < this.H) { this.row(Y, X, X + 1, rp, lv); this.box(X, Y, X, Y); } }
  line(x0, y0, x1, y1, rp, lv = 3) { const dx = x1 - x0, dy = y1 - y0, d = hypot(dx, dy); if (!d) return this.dot(x0, y0, rp, lv); const u = dx / d / 2, v = dy / d / 2; this.thick(x0 + 0.5 - u, y0 + 0.5 - v, x1 + 0.5 + u, y1 + 0.5 + v, 1, rp, lv); }
  end({ outline = true, edge = true } = {}) {
    if (this.bx1 < 0) return; const { W, H, r, l, R, L, near } = this, k = this.t.k * this.S, lw = max(1, round(k * 0.8)), e = max(1, round(k * 0.75));
    const x0 = max(0, this.bx0), x1 = min(W - 1, this.bx1), y0 = max(0, this.by0), y1 = min(H - 1, this.by1); this.bx0 = W; this.by0 = H; this.bx1 = -1; this.by1 = -1;
    if (outline) { const N = ring(lw), ol = [];
      for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) { const m = r[i]; if (m < 0) continue; if (x > 0 && r[i - 1] >= 0 && x < W - 1 && r[i + 1] >= 0 && y > 0 && r[i - W] >= 0 && y < H - 1 && r[i + W] >= 0) continue;
        for (let j = 0; j < N.length; j++) { const [dx, dy, d] = N[j], X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (r[q] >= 0) continue; if (!near[q]) ol.push(q); if (!near[q] || d < near[q]) { near[q] = d; R[q] = m; L[q] = 0; } } }
      for (const q of ol) near[q] = 0; }
    const fl = this.flash, ed = edge && !fl;
    for (let y = y0; y <= y1; y++) { const up = y >= e, dn = y + e < H, ew = e * W; for (let x = x0, i = y * W + x0; x <= x1; x++, i++) { const m = r[i]; if (m < 0) continue; let v = l[i]; if (fl) v = 5; else if (ed && v) { v += (!up || r[i - ew] < 0 || x < e || r[i - e] < 0 ? 1 : 0) - (!dn || r[i + ew] < 0 || x + e >= W || r[i + e] < 0 ? 1 : 0); v = v < 1 ? 1 : v > 5 ? 5 : v; } R[i] = m; L[i] = v; } }
    for (let y = y0; y <= y1; y++) r.fill(-1, y * W + x0, y * W + x1 + 1);
  }
  paint(ctx) {
    const { W, H, R, L } = this; if (!this.img) { this.img = ctx.createImageData(W, H); this.px = new Uint32Array(this.img.data.buffer); } const d = this.px, p = pal();
    for (let i = 0, n = W * H; i < n; i++) d[i] = R[i] < 0 ? 0 : p[R[i] * 6 + L[i]];
    ctx.putImageData(this.img, 0, 0);
  }
}
