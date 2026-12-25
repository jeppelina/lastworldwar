// Ritmotor för storfilm: former rastreras som i pixel.js, men varje pixel får en riktning (normal) och ett material och
// ljussätts sedan av riktiga lampor. Därför kan samma figur vara en svart siluett i dimman, få lavasken underifrån, lysas
// upp av en blixt bakifrån eller av sina egna kanoner. Ljuset trappas av i steg med ordnat raster, så att bilden ändå ser
// ut som pixelkonst. Ordning som på papper: det som ritas sist ligger överst. part() börjar en ny del och ger kontur.
const { min, max, floor, ceil, sqrt, hypot, sin, cos } = Math;
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
// Slitage: brus i 64x64 rutor som ligger fast på plåten (läses i delens egna koordinater).
const NOISE = (() => { const n = new Float32Array(4096); let s = 7; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; n[i] = s / 2147483647; } return n; })();
const nz = (x, y) => NOISE[((y & 63) << 6) | (x & 63)];
const grunge = (u, v) => { const a = nz(floor(u / 5), floor(v / 5)), b = nz(floor(u / 1.7) + 9, floor(v / 1.7) + 23), c = nz(floor(u / 14) + 31, floor(v / 3) + 5); return 0.86 + a * 0.14 + (b > 0.93 ? 0.35 : b < 0.07 ? -0.22 : 0) + (c > 0.88 ? 0.12 : 0); };

export class Lit {
  constructor(w, h) {
    this.w = w; this.h = h; const n = w * h;
    this.id = new Uint16Array(n); this.m = new Uint8Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.k = new Float32Array(n);
    this.er = new Float32Array(n); this.eg = new Float32Array(n); this.eb = new Float32Array(n);
    this.mats = []; this.key = new Map(); this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.ctx = this.cv.getContext('2d'); this.img = this.ctx.createImageData(w, h); this.clear();
  }
  clear() { this.id.fill(0); this.er.fill(0); this.eg.fill(0); this.eb.fill(0); this.cur = 0; this.t = { x: 0, y: 0, c: 1, s: 0, a: 0, k: 1 }; this.st = []; this.x0 = this.w; this.y0 = this.h; this.x1 = -1; this.y1 = -1; this.dim = 1; }
  // material: grundfärg, glans (0..1), hur vass glansen är, slitage 0..1
  mat(name, color, spec = 0.4, sharp = 18, wear = 1) { this.key.set(name, this.mats.length); this.mats.push({ c: hex(color), spec, sharp, wear }); return this; }
  part() { this.cur++; return this; }
  push(x, y, a = 0, k = 1) { const t = this.t, [X, Y] = this.pt(x, y), b = t.a + a; this.st.push(t); this.t = { x: X, y: Y, a: b, c: cos(b), s: sin(b), k: t.k * k }; }
  pop() { this.t = this.st.pop(); }
  pt(x, y) { const t = this.t; return [t.x + (x * t.c - y * t.s) * t.k, t.y + (x * t.s + y * t.c) * t.k]; }
  put(x, y, mi, nx, ny, k) { const i = y * this.w + x; this.id[i] = this.cur; this.m[i] = mi; this.nx[i] = nx; this.ny[i] = ny; this.k[i] = k * this.dim; this.er[i] = this.eg[i] = this.eb[i] = 0; }
  box(x0, y0, x1, y1) { x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(this.w - 1, ceil(x1)); y1 = min(this.h - 1, ceil(y1)); if (x0 > x1 || y0 > y1) return null; this.x0 = min(this.x0, x0); this.y0 = min(this.y0, y0); this.x1 = max(this.x1, x1); this.y1 = max(this.y1, y1); return [x0, y0, x1, y1]; }
  // Rör eller avsmalnande arm. flat = raka ändar (cylinder), annars runda.
  cap(ax, ay, ra, bx, by, rb, mat, o = {}) {
    const mi = this.key.get(mat), T = this.t, [X0, Y0] = this.pt(ax, ay), [X1, Y1] = this.pt(bx, by), r0 = ra * T.k, r1 = rb * T.k, R = max(r0, r1) + 1, dx = X1 - X0, dy = Y1 - Y0, L2 = dx * dx + dy * dy || 1, L = sqrt(L2), wear = this.mats[mi].wear;
    const b = this.box(min(X0, X1) - R, min(Y0, Y1) - R, max(X0, X1) + R, max(Y0, Y1) + R); if (!b) return;
    for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) {
      const px = x + 0.5 - X0, py = y + 0.5 - Y0; let u = (px * dx + py * dy) / L2; if (o.flat && (u < 0 || u > 1)) continue; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const qx = px - dx * u, qy = py - dy * u, r = r0 + (r1 - r0) * u, d2 = qx * qx + qy * qy; if (d2 > r * r) continue;
      let k = 1; const along = u * L / T.k, side = (px * -dy + py * dx) / L / T.k;
      if (wear) k = 1 + (grunge(along, side + 40) - 1) * wear;
      if (o.rings && (along % o.rings) < (o.rw || 2)) k *= 0.55;
      this.put(x, y, mi, qx / r, qy / r, k);
    }
  }
  ball(cx, cy, rx, ry, mat, o = {}) {
    const mi = this.key.get(mat), T = this.t, [X, Y] = this.pt(cx, cy), R = max(rx, ry) * T.k + 1, b = this.box(X - R, Y - R, X + R, Y + R), wear = this.mats[mi].wear; if (!b) return;
    for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) {
      const px = (x + 0.5 - X) / T.k, py = (y + 0.5 - Y) / T.k, u = (px * T.c + py * T.s) / rx, v = (-px * T.s + py * T.c) / ry, d2 = u * u + v * v; if (d2 > 1 || (o.in && d2 < o.in * o.in) || (o.clip && !o.clip(u, v))) continue;
      let nx = u * T.c - v * T.s, ny = u * T.s + v * T.c;
      if (o.in) { const d = sqrt(d2), q = ((d - o.in) / (1 - o.in)) * 2 - 1; nx = nx / d * q; ny = ny / d * q; }      // ring: rundad kant
      else if (o.flat) { const e = d2 > o.flat * o.flat ? 1 : 0.12; nx *= e; ny *= e; }                               // skiva med fasad kant
      this.put(x, y, mi, nx, ny, wear ? 1 + (grunge(u * rx + 60, v * ry + 60) - 1) * wear : 1);
    }
  }
  // Plåt: månghörning med fasad kant. tilt = [x, y] åt vilket håll ytan lutar, bow = hur mycket den buktar.
  plate(pts, mat, o = {}) {
    const mi = this.key.get(mat), T = this.t, n = pts.length, P = pts.map((p) => this.pt(p[0], p[1])), bev = (o.bevel ?? 3) * T.k, wear = this.mats[mi].wear; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ar = 0;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; x0 = min(x0, a[0]); y0 = min(y0, a[1]); x1 = max(x1, a[0]); y1 = max(y1, a[1]); ar += a[0] * b[1] - b[0] * a[1]; }
    const b = this.box(x0, y0, x1, y1); if (!b) return; const sg = ar > 0 ? 1 : -1, E = [];
    for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n], dx = c[0] - a[0], dy = c[1] - a[1], L = hypot(dx, dy) || 1; E.push([a[0], a[1], dx / L, dy / L, L]); }
    const [tx, ty] = o.tilt || [0, 0], bow = o.bow || 0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 || 1, hh = (y1 - y0) / 2 || 1, TX = tx * T.c - ty * T.s, TY = tx * T.s + ty * T.c;
    for (let y = b[1]; y <= b[3]; y++) {
      const sy = y + 0.5, xs = []; for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n]; if ((a[1] <= sy && c[1] > sy) || (c[1] <= sy && a[1] > sy)) xs.push(a[0] + (sy - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); }
      xs.sort((p, q) => p - q);
      for (let j = 0; j + 1 < xs.length; j += 2) for (let x = max(0, Math.round(xs[j])); x < min(this.w, Math.round(xs[j + 1])); x++) {
        let bd = 1e9, bi = 0; const X = x + 0.5;
        if (bev > 0.4) for (let i = 0; i < n; i++) { const e = E[i], qx = X - e[0], qy = sy - e[1], u = qx * e[2] + qy * e[3], d = u < 0 ? hypot(qx, qy) : u > e[4] ? hypot(qx - e[2] * e[4], qy - e[3] * e[4]) : Math.abs(qx * e[3] - qy * e[2]); if (d < bd) { bd = d; bi = i; } }
        let nx = TX + bow * (X - cx) / hw, ny = TY + bow * (sy - cy) / hh, k = 1;
        if (bd < bev) { const e = E[bi], f = (1 - bd / bev * 0.45) * 0.75; nx = nx * 0.4 + e[3] * sg * f; ny = ny * 0.4 - e[2] * sg * f; }
        if (wear) { const px = (X - T.x) / T.k, py = (sy - T.y) / T.k, u = px * T.c + py * T.s, v = -px * T.s + py * T.c; k = 1 + (grunge(u + 100, v + 100) - 1) * wear; if (bd < bev * 0.5 && nz(floor(u / 3), floor(v / 3)) > 0.62) k *= 1.25; }
        this.put(x, y, mi, nx, ny, k);
      }
    }
  }
  rect(x, y, w, h, mat, o) { this.plate([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], mat, o); }
  // Skåra i det som redan är ritat: mörk linje med en ljus kant under.
  cut(ax, ay, bx, by, w = 1.2) {
    const [X0, Y0] = this.pt(ax, ay), [X1, Y1] = this.pt(bx, by), L = hypot(X1 - X0, Y1 - Y0), R = max(0.5, w * this.t.k / 2);
    for (let s = 0; s <= L; s += 0.7) { const x = X0 + (X1 - X0) * s / L, y = Y0 + (Y1 - Y0) * s / L; for (let j = floor(y - R); j <= y + R + 1; j++) for (let i = floor(x - R); i <= x + R; i++) { if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue; const q = j * this.w + i; if (!this.id[q] || this.id[q] !== this.cur) continue; if (j > y + R - 0.2) { if (this.k[q] > 0.5) this.ny[q] = -0.6; } else this.k[q] = 0.28; } }
  }
  bolt(x, y, r = 1.8, mat = 'steel') { if (r * this.t.k < 0.8) return; this.ball(x, y, r, r, mat); }
  // Självlysande yta. e = [r, g, b], kan vara större än 1.
  lamp(pts, e) { const id = this.cur, t = this.glowFrom || 0, P = pts.map((p) => this.pt(p[0], p[1])); let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); }
    for (let y = max(0, floor(y0)); y <= min(this.h - 1, ceil(y1)); y++) { const sy = y + 0.5, xs = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; if ((a[1] <= sy && c[1] > sy) || (c[1] <= sy && a[1] > sy)) xs.push(a[0] + (sy - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); } xs.sort((p, q) => p - q);
      for (let j = 0; j + 1 < xs.length; j += 2) for (let x = max(0, Math.round(xs[j])); x < min(this.w, Math.round(xs[j + 1])); x++) { const i = y * this.w + x; this.id[i] = id; this.m[i] = 0; this.k[i] = 0; this.nx[i] = this.ny[i] = 0; this.er[i] = e[0]; this.eg[i] = e[1]; this.eb[i] = e[2]; this.box(x, y, x, y); } } return t; }
  lampBall(cx, cy, rx, ry, e) { const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; p.push([cx + cos(a) * rx, cy + sin(a) * ry]); } this.lamp(p, e); }
  // Ljussättning. L: { amb: [r,g,b], dirs: [{ d: [x,y,z], c: [r,g,b] }], pts: [{ x, y, z, r, c }], fog: { c, a }, flash: 0..1 }
  shade(L) {
    const { w, h, id, m, nx, ny, k, er, eg, eb } = this, d = this.img.data; d.fill(0); if (this.x1 < 0) { this.ctx.putImageData(this.img, 0, 0); return this.cv; }
    const dirs = L.dirs.map((q) => { const n = hypot(...q.d) || 1; const v = q.d.map((z) => z / n), H = [v[0], v[1], v[2] + 1], hn = hypot(...H) || 1; return { v, H: H.map((z) => z / hn), c: q.c, rim: q.rim }; }), pts = L.pts || [], fog = L.fog, fl = L.flash || 0, steps = 8;
    for (let y = max(0, this.y0); y <= this.y1; y++) for (let x = max(0, this.x0); x <= this.x1; x++) {
      const i = y * w + x, a = id[i]; if (!a) continue; const j = i * 4, by = B4[((y & 3) << 2) | (x & 3)]; let r, g, b;
      if (er[i] || eg[i] || eb[i]) { r = er[i]; g = eg[i]; b = eb[i]; }
      else {
        const M = this.mats[m[i]]; let X = nx[i], Y = ny[i]; let q = X * X + Y * Y; if (q > 0.98) { q = sqrt(q / 0.98); X /= q; Y /= q; q = 0.98; } const Z = sqrt(1 - q); let R = L.amb[0], G = L.amb[1], B = L.amb[2], S0 = 0, S1 = 0, S2 = 0;
        for (const D of dirs) { let v = X * D.v[0] + Y * D.v[1] + Z * D.v[2]; if (v <= 0) continue; if (D.rim) v = v * (1 - Z) * 1.9; v = max(0, floor(v * steps + by * 0.5 + 0.5) / steps); R += v * D.c[0]; G += v * D.c[1]; B += v * D.c[2]; const s = max(0, X * D.H[0] + Y * D.H[1] + Z * D.H[2]) ** M.sharp * M.spec * (D.rim ? 0.4 : 1); if (s > 0.06) { const z = floor(s * 4 + by * 0.5 + 0.5) / 4; S0 += z * D.c[0]; S1 += z * D.c[1]; S2 += z * D.c[2]; } }
        for (const p of pts) { const dx = p.x - x, dy = p.y - y, D = sqrt(dx * dx + dy * dy + p.z * p.z), f = 1 - D / p.r; if (f <= 0) continue; let v = (X * dx + Y * dy + Z * p.z) / D; if (v <= 0) continue; v = floor(v * f * f * 2.2 * steps + by * 0.5 + 0.5) / steps; if (v <= 0) continue; R += v * p.c[0]; G += v * p.c[1]; B += v * p.c[2]; const s = v * M.spec * 0.5; S0 += s * p.c[0]; S1 += s * p.c[1]; S2 += s * p.c[2]; }
        const kk = k[i]; r = M.c[0] * R * kk + S0; g = M.c[1] * G * kk + S1; b = M.c[2] * B * kk + S2;
        // kontur mot delen framför och mot tomrummet, och en mjuk skugga under det som ligger ovanpå
        const up = y > 0 ? id[i - w] : 0, dn = y < h - 1 ? id[i + w] : a, lf = x > 0 ? id[i - 1] : 0, rt = x < w - 1 ? id[i + 1] : a;
        if (up > a || lf > a || dn > a || rt > a) { r *= 0.3; g *= 0.3; b *= 0.34; }
        else if ((y > 3 && id[i - 3 * w] > a) || (x > 2 && y > 2 && id[i - 2 * w - 2] > a)) { r *= 0.62; g *= 0.62; b *= 0.68; }
        if (fog) { const f = min(1, fog.a + (fog.y1 ? max(0, (y - fog.y0) / (fog.y1 - fog.y0)) * fog.b : 0)); r += (fog.c[0] - r) * f; g += (fog.c[1] - g) * f; b += (fog.c[2] - b) * f; }
      }
      if (fl) { r += (1 - r) * fl; g += (0.95 - g) * fl; b += (0.85 - b) * fl; }
      d[j] = r * 255; d[j + 1] = g * 255; d[j + 2] = b * 255; d[j + 3] = 255;
    }
    this.ctx.putImageData(this.img, 0, 0); return this.cv;
  }
}
