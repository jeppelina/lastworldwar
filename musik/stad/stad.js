// Staden bakom striden: åtta miljöer (bakgrund) och det som rör sig i dem. Samma upplösning som det engelska spelets
// bakgrunder (en bildpunkt per spelpunkt), målade en gång per strid.
//   cityBackdrop(W, H, gy, kind, seed) ger { cv, lamps, smoke, fires, neon } och cityAmbient ritar bilden med liv i.
//   kind: 'grand' (bakgata), 'gata', 'tunnel', 'skrot', 'tak', 'fabrik', 'kanal', 'torg'
import { G, ramp as R } from '../../pixel.js';
import { Sharp } from '../../sharp.js';
import { drawEmperor } from '../../intro.js';

const { sin, cos, PI, abs, max, min, floor, round, sqrt } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
export const hash = (x, y = 0, s = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, s) => { const a = floor(x), b = floor(y), u = x - a, v = y - b, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), n = (i, j) => hash(a + i, b + j, s); return (n(0, 0) * (1 - f) + n(1, 0) * f) * (1 - g) + (n(0, 1) * (1 - f) + n(1, 1) * f) * g; };
export const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + [0, 1, 2].map((i) => round(p[i] + (q[i] - p[i]) * clamp(t)).toString(16).padStart(2, '0')).join(''); };

// Himlens färger uppifrån och ner, husens färg långt bort och nära, fönstrens ljus och markens färg.
const MOOD = {
  grand: { sky: ['#1b1a38', '#3a2a55', '#7a3f62', '#c9695a'], far: '#4a3558', near: '#33284a', lit: '#ffcf6a', road: '#4b4a5c', neon: '#ff4fa0' },
  gata: { sky: ['#2a2550', '#5a3a6a', '#b4586a', '#f09a5c'], far: '#6a4668', near: '#443356', lit: '#ffd98a', road: '#55536a', neon: '#4ff0ff' },
  tunnel: { sky: ['#1a2030', '#1a2030'], far: '#2c3548', near: '#20283a', lit: '#fff0b0', road: '#4a4f5e', neon: '#ffb52e' },
  skrot: { sky: ['#4a3a4a', '#9a5a48', '#e08a48', '#ffc870'], far: '#8a5a50', near: '#5a3c44', lit: '#ffe0a0', road: '#6a5a50', neon: '#ff7a3a' },
  tak: { sky: ['#0e1638', '#1f2c62', '#3f4a8e', '#7a6aa8'], far: '#2c3468', near: '#222650', lit: '#ffe08a', road: '#4a5070', neon: '#a86bff' },
  fabrik: { sky: ['#1a2a2a', '#2f4a3a', '#6a7a3a', '#c0b84a'], far: '#3a4e44', near: '#28383a', lit: '#d8ff7a', road: '#4a524e', neon: '#a8ff3e' },
  kanal: { sky: ['#16283a', '#1f4450', '#3a6a62', '#7a9a70'], far: '#2c4a54', near: '#203440', lit: '#c8f0a0', road: '#56605e', neon: '#4fffb0' },
  torg: { sky: ['#24102c', '#5a1a3a', '#b0302e', '#ff7a3a'], far: '#5a2438', near: '#38182e', lit: '#ffb060', road: '#544a5a', neon: '#ff3b5a' },
};

// Samma stad innan kejsaren kom (bara i introfilmen, film.js): hela hus i klara färger och dagsljus. Samma seed ger samma hus.
const HEL = { sky: ['#2f86d8', '#6cb8f0', '#b8e6f8', '#fff2c8'], far: '#9ab8dc', near: '#e08a6a', lit: '#fff6c0', road: '#a49cb0', neon: '#ffd84a', hel: true, hus: ['#e8785a', '#f0b04a', '#4fb0a0', '#6a8ce0', '#dc6a92', '#86c06a', '#f0d8a0'] };
export function cityBackdrop(W, H, gy, kind = 'gata', seed = 1, hel = false) {
  const M = hel ? HEL : MOOD[kind] || MOOD.gata, k = H / 108, hz = gy - round(9 + 3 * k), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), g = new G(W, H), out = { cv, lamps: [], smoke: [], fires: [], neon: [], eyes: [], M, kind, hz };
  let n = seed * 97 + kind.length * 13; const rnd = () => hash(++n, seed, 5), rr = (a, b) => a + (b - a) * rnd();
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h))); }, dot = (x, y, col) => box(x, y, 1, 1, col);
  const flush = () => { const t = document.createElement('canvas'); t.width = W; t.height = H; g.paint(t.getContext('2d')); c.drawImage(t, 0, 0); g.clear ? g.clear() : 0; };

  // ----- himmel, sol och smog -----
  const sky = () => { const N = 11, cols = Array.from({ length: N }, (_, i) => { const f = i / (N - 1) * (M.sky.length - 1), j = min(floor(f), M.sky.length - 2); return mix(M.sky[j], M.sky[j + 1], f - j); }); for (let y = 0; y < hz; y++) { const f = y / hz * N - 0.5, i = max(0, floor(f)), t = (f - floor(f) - 0.2) / 0.6; for (let x = 0; x < W; x++) dot(x, y, cols[min(N - 1, f < 0 ? 0 : t > bay(x, y) ? i + 1 : i)]); } };
  const disc = (x, y, r, col, dith = 1) => { c.fillStyle = col; for (let j = -r; j <= r; j++) { const w = floor(sqrt(r * r - j * j)); if (dith >= 1) c.fillRect(round(x - w), round(y + j), w * 2 + 1, 1); else for (let i = -w; i <= w; i++) if (bay(round(x + i), round(y + j)) < dith) c.fillRect(round(x + i), round(y + j), 1, 1); } };
  const smog = (y0, h, col, d) => { if (M.hel) return; for (let y = max(0, round(y0)); y < y0 + h; y++) for (let x = 0; x < W; x++) { const v = noise(x / 26, y / 5, seed + 9) * sin((y - y0) / h * PI); if (v * d > bay(x, y)) dot(x, y, col); } };

  // ----- husrad. o: { h: [min, max], w: [min, max], col, lit, p (andel tända), broken, detail } -----
  const houses = (o) => {
    for (let x = -rr(0, 12); x < W;) {
      const w = round(rr(...o.w)), h = round(rr(...o.h) * k), y = o.base - h, X = round(x), ton = mix(o.col, rnd() < 0.5 ? '#000000' : '#ffffff', rnd() * 0.07), col = M.hel && o.detail ? M.hus[floor(hash(X, 5, seed) * M.hus.length)] : ton, side = mix(col, '#000018', 0.22), top = mix(col, '#ffffff', 0.18), trasig = rnd() < (o.broken || 0), ruin = trasig && !M.hel;
      box(X, y, w, h + 2, col); box(X + w * 0.72, y, w * 0.28, h + 2, side); box(X, y, w, 1, top); box(X, y, 1, h, top);
      if (ruin) for (let i = 0; i < w; i++) { const d = round((noise(i / 4, 1, seed + X) * 0.8 + (i > w * 0.5 ? (i / w - 0.5) * 1.6 : 0)) * 12 * k); c.clearRect(0, 0, 0, 0); for (let j = 0; j < d; j++) { const yy = y + j; if (yy >= 0) { const f = yy / hz * (M.sky.length - 1), q = min(floor(f), M.sky.length - 2); dot(X + i, yy, mix(M.sky[q], M.sky[q + 1], f - q)); } } dot(X + i, y + d, top); }
      const ww = o.win || 2, wh = o.winH || 3, dx = ww + 3, dy = wh + 3;
      for (let yy = y + (ruin ? 14 * k : 5); yy < o.base - wh - 2; yy += dy) for (let xx = X + 3; xx < X + w - ww - 1; xx += dx) { const q = hash(xx, yy, seed), lit = q < o.p; box(xx, yy, ww, wh, lit ? (q < o.p * 0.3 ? mix(o.lit, '#ffffff', 0.4) : o.lit) : mix(col, '#000014', 0.42)); if (lit && o.detail && q < o.p * 0.5) out.eyes.push([xx, yy, ww, wh, q]); if (o.detail && hash(xx, yy, 3) > 0.86) { c.fillStyle = mix(col, '#8a6238', 0.7); c.fillRect(xx - 1, yy + 1, ww + 2, 1); } }
      if (!trasig && rnd() < 0.6) { const r = rnd(); if (r < 0.35) { box(X + w * 0.3, y - 7 * k, 1, 7 * k, side); box(X + w * 0.3 - 2, y - 6 * k, 5, 1, side); box(X + w * 0.3 - 1, y - 4 * k, 3, 1, side); } else if (r < 0.7) { box(X + w * 0.2, y - 6 * k, 8, 5 * k, side); box(X + w * 0.2, y - 6 * k, 8, 1, top); box(X + w * 0.2 + 1, y - 1.4 * k, 1, 2 * k, side); box(X + w * 0.2 + 6, y - 1.4 * k, 1, 2 * k, side); } else { box(X + w * 0.6, y - 5 * k, 4, 5 * k, side); out.smoke.push([X + w * 0.6 + 2, y - 5 * k, o.detail ? 1 : 0.6]); } }
      x += w + (rnd() < (o.gap || 0.2) ? rr(2, 9) : 0);
    }
  };
  // Tegelvägg med murbruk, fläckar och förband.
  const bricks = (x0, y0, x1, y1, col) => { const lo = mix(col, '#0a0a20', 0.35), hi = mix(col, '#ffd0a0', 0.18); for (let y = round(y0); y < y1; y++) { const row = floor((y - y0) / 4), off = row % 2 ? 4 : 0; for (let x = round(x0); x < x1; x++) { const m = (y - round(y0)) % 4 === 3 || (x + off) % 9 === 0, q = hash(floor((x + off) / 9), row, seed), d = noise(x / 14, y / 11, seed + 2); dot(x, y, m ? lo : d > 0.72 && bay(x, y) < 0.6 ? lo : q < 0.14 ? hi : q > 0.88 ? mix(col, '#0a0a20', 0.15) : col); } } };

  // ----- mark: asfalt med sprickor, pölar och en trottoarkant -----
  const road = (o = {}) => {
    const base = o.col || M.road, lip = mix(base, '#ffffff', 0.32), dark = mix(base, '#0a0a24', 0.42), light = mix(base, '#ffffff', 0.12), refl = M.sky[M.sky.length - 1];
    for (let y = hz; y < H; y++) for (let x = 0; x < W; x++) { const d = (y - hz) / (H - hz), q = hash(x, y, seed + 1); let col = y === hz ? lip : y < hz + 3 && !o.plain ? mix(base, '#ffffff', 0.16) : y === hz + 3 && !o.plain ? dark : d > 0.75 && bay(x, y) < (d - 0.75) * 3 ? dark : base; if (q < 0.035) col = dark; else if (q > 0.97) col = light; dot(x, y, col); }
    if (!o.plain) for (let x = -20 + (seed * 17) % 30; x < W; x += 44) for (let j = 0; j < 2; j++) box(x + j * 2, gy + 9 * k + j, 20, 1, mix('#e8c860', base, 0.35));                                     // mittlinjen
    for (let i = 0; i < 5 * W / 192; i++) { let x = rr(0, W), y = rr(hz + 5, H - 2); for (let j = 0; j < 14 * k; j++) { dot(x, y, dark); x += rnd() < 0.7 ? 1 : 0; y += rnd() < 0.5 ? (rnd() < 0.6 ? 1 : -1) : 0; if (y <= hz + 3) break; } }
    for (let i = 0; i < 3 * W / 192; i++) { const px = rr(W * 0.05, W * 0.95), py = rr(gy + 5 * k, H - 4), pw = rr(9, 20) * k, ph = max(2, pw * 0.16); for (let y = -ph; y <= ph; y++) { const w = sqrt(1 - (y / ph) ** 2) * pw * (0.8 + 0.3 * noise(y, i, seed)); for (let x = -w; x <= w; x++) dot(px + x, py + y, y < -ph * 0.4 ? mix(refl, base, 0.3) : (floor(x / 5) + round(y)) % 4 === 0 ? mix(refl, base, 0.45) : mix(M.sky[1], base, 0.35)); } }
    for (let i = 0; i < 26 * k * W / 192; i++) { const x = rr(0, W), y = rr(hz + 5, H - 1); if (abs(y - gy) < 3) continue; const q = rnd(); if (q < 0.35) box(x, y, 2, 1, '#d8d4c4'); else if (q < 0.5) dot(x, y, '#c0563a'); else { dot(x, y, light); dot(x + 1, y, dark); } }                                          // skräp
  };

  // ----- saker, ritade med spelets motor så att de får samma kontur som figurerna -----
  const T = { steel: R('#7f8a9a'), dark: R('#3a3a50'), rust: R('#a8522c'), wood: R('#8a6238'), green: R('#4a7a62'), red: R('#b03a34'), yel: R('#d8a02a'), con: R('#8a8794'), bag: R('#38354c'), lamp: R('#fff0b0'), blue: R('#4a6a9a'), glass: R('#86c9d8') };
  const lamp = (x, y, h, broken) => { const b = broken ? 0.14 : 0; g.push(x, y, b); g.begin(); g.rect(-1, -h, 2, h, T.dark, 4); g.rect(-2, -4, 4, 4, T.dark, 3); g.thick(0, -h, 9, -h - 3, 2, T.dark, 3); g.poly([[6, -h - 5], [14, -h - 4], [15, -h - 1], [6, -h - 1]], T.dark, 4); if (!broken) g.rect(8, -h - 1, 6, 2, T.lamp, 5); g.end(); g.pop(); if (!broken) out.lamps.push([x + 11, y - h, h]); };
  const dumpster = (x, y, col = T.green) => { g.begin(); g.poly([[x - 15, y - 14], [x + 15, y - 14], [x + 13, y - 1], [x - 13, y - 1]], col, 3); for (let i = -2; i < 3; i++) g.rect(x + i * 6, y - 13, 1, 11, col, 1); g.rect(x - 16, y - 16, 32, 3, col, 4); g.poly([[x - 15, y - 17], [x - 12, y - 21], [x + 6, y - 23], [x + 8, y - 17]], T.dark, 3); g.ell(x + 11, y - 17, 4, 3.4, T.bag); g.rect(x - 11, y - 1, 3, 2, T.dark, 2); g.rect(x + 8, y - 1, 3, 2, T.dark, 2); g.end(); };
  const bags = (x, y, m = 3) => { for (let i = 0; i < m; i++) { g.begin(); g.ell(x + i * 6, y - 3.4, 4.6, 4, T.bag); g.poly([[x + i * 6 - 1.4, y - 7], [x + i * 6, y - 9.4], [x + i * 6 + 1.6, y - 7]], T.bag, 4); g.end(); } };
  const barrel = (x, y, fire) => { g.begin(); g.rect(x - 5, y - 13, 10, 13, T.rust, 3); g.rect(x - 5, y - 13, 2, 13, T.rust, 5); g.rect(x + 3, y - 13, 2, 13, T.rust, 2); g.rect(x - 5, y - 9, 10, 1, T.rust, 1); g.rect(x - 5, y - 5, 10, 1, T.rust, 1); g.ell(x, y - 13, 5, 1.6, T.dark, false, null, fire ? 1 : 3); g.end(); if (fire) out.fires.push([x, y - 13]); };
  const wreck = (x, y, col = T.blue, s = 1) => { g.push(x, y, 0.03, s); g.begin(); g.poly([[-20, -6], [-17, -12], [-9, -13], [-4, -20], [9, -20], [14, -12], [20, -11], [21, -3], [-20, -3]], col, 3); g.poly([[-6.4, -13], [-3, -18], [1.6, -18], [1.6, -13]], T.dark, 2); g.poly([[4, -13], [4, -18], [8, -18], [11, -13]], T.dark, 2); g.rect(2, -12, 1, 8, col, 1); g.poly([[-18, -9], [-12, -10], [-13, -5], [-19, -4]], T.rust, 3); g.poly([[10, -9], [16, -10], [17, -5], [12, -4]], T.rust, 2); g.end(); g.begin(); g.ell(-12, -2.4, 3.4, 3, T.dark, false, null, 2); g.rect(9, -3, 8, 2, T.steel, 2); g.end(); g.pop(); };
  const hydrant = (x, y) => { g.begin(); g.rect(x - 2, y - 9, 5, 9, T.red, 3); g.ell(x + 0.5, y - 9, 3, 2.4, T.red); g.rect(x - 4, y - 7, 9, 2, T.red, 4); g.rect(x - 3, y - 1, 7, 1.4, T.red, 2); g.end(); };
  const cone = (x, y) => { g.begin(); g.poly([[x - 4, y - 1], [x - 1, y - 10], [x + 1, y - 10], [x + 4, y - 1]], R('#e86a2a'), 3); g.rect(x - 2.6, y - 6, 5, 2, T.lamp, 5); g.rect(x - 5, y - 1, 10, 1.6, R('#e86a2a'), 2); g.end(); };
  const sign = (x, y, w, h, col, glyph) => { g.begin(); g.rect(x, y, w, h, T.dark, 2); g.end(); out.neon.push([x + 1, y + 1, w - 2, h - 2, col, glyph]); };
  const pipe = (pts, r, rp) => { g.begin(); for (let i = 0; i + 1 < pts.length; i++) g.thick(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r * 2, rp, 3); for (const [x, y] of pts.slice(1, -1)) { g.rect(x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2, rp, 4); } g.end(); };
  const fence = (x0, x1, y, h) => { for (let x = x0; x < x1; x++) for (let j = 0; j < h; j++) if ((x + j) % 5 === 0 || (x - j + 500) % 5 === 0) dot(x, y - j, '#8a90a6'); for (let x = x0; x < x1; x += 26) box(x, y - h - 2, 2, h + 2, '#5a6076'); box(x0, y - h - 1, x1 - x0, 1, '#a0a6bc'); };
  const stairs = (x, y0, y1) => { const col = '#23202f', hi = '#6a6580'; for (let y = y0; y < y1; y += 17) { box(x, y, 26, 2, col); box(x, y, 26, 1, hi); for (let i = 0; i < 26; i += 4) box(x + i, y - 7, 1, 7, col); box(x, y - 7, 26, 1, hi); const d = floor(y / 17) % 2; for (let i = 0; i < 15; i++) box(x + 3 + (d ? i : 17 - i), y + 2 + i, 3, 1, i % 3 ? col : hi); } };
  const poster = (x, y, col) => { box(x, y, 9, 12, '#d8ceb0'); box(x + 1, y + 1, 7, 10, col); box(x + 2, y + 6, 5, 3, '#ffd84a'); for (const i of [2, 4, 6]) dot(x + i, y + 5, '#ffd84a'); dot(x + 2, y + 4, '#ffd84a'); dot(x + 6, y + 4, '#ffd84a'); box(x + 7, y + 10, 2, 2, '#d8ceb0'); };                     // kejsarens krona
  const tag = (x, y, col) => { c.fillStyle = col; let q = x, w = y; for (let i = 0; i < 30; i++) { c.fillRect(round(q), round(w), 2, 2); q += 0.8; w = y + sin(i * 0.62 + x) * 4; } c.fillRect(round(x - 1), round(y + 6), 24, 1); };
  const wire = (x0, y0, x1, y1, sag) => { for (let i = 0; i <= x1 - x0; i++) { const u = i / (x1 - x0); dot(x0 + i, y0 + (y1 - y0) * u + sin(u * PI) * sag, '#15131f'); } };
  const laundry = (x0, y0, x1, y1) => { wire(x0, y0, x1, y1, 5); const cols = ['#c86a5a', '#d8ceb0', '#5a7aa8', '#8a6aa0', '#6a9a7a']; for (let i = 1; i < 6; i++) { const u = i / 6, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + sin(u * PI) * 5; box(x - 3, y + 1, 6, 7 + (i % 3) * 2, cols[(i + seed) % 5]); box(x + 2, y + 1, 1, 7 + (i % 3) * 2, mix(cols[(i + seed) % 5], '#000018', 0.3)); } };

  // ----- miljöerna -----
  if (kind === 'tunnel') {
    box(0, 0, W, hz, '#2c3548'); for (let y = 0; y < hz; y++) for (let x = 0; x < W; x++) { const a = abs(((x + 40) % 96) - 48) / 48; if (y < 10 * k) dot(x, y, (x % 24) < 2 ? '#151b28' : '#1c2434'); else dot(x, y, (x % 6 === 0 || y % 6 === 0) ? '#5a6a70' : hash(floor(x / 6), floor(y / 6), seed) < 0.07 ? '#48545c' : hash(floor(x / 6), floor(y / 6), seed) > 0.9 ? '#a8b8b0' : a > 0.7 ? '#7c8c8a' : '#8c9c98'); }
    box(0, 10 * k, W, 2, '#15131f'); box(0, 30 * k, W, 5, '#b8452e'); box(0, 30 * k, W, 1, '#e07a4a');
    const ty = hz - 40 * k, tx = W * 0.3, tw = W * 0.62;                                                                                          // tåget som aldrig gick
    g.begin(); g.poly([[tx, ty + 6], [tx + 7, ty], [tx + tw, ty], [tx + tw, hz], [tx, hz]], T.blue, 3); g.rect(tx, ty + 24 * k, tw, 3, T.yel, 3); g.rect(tx, hz - 5, tw, 5, T.dark, 2); g.end();
    for (let x = tx + 10; x < tx + tw - 12; x += 30) { g.begin(); g.rect(x, ty + 6 * k, 18, 13 * k, T.dark, 1); g.end(); if (hash(round(x), 2, seed) > 0.5) out.eyes.push([round(x + 4), round(ty + 10 * k), 3, 2, 0.1], [round(x + 10), round(ty + 10 * k), 3, 2, 0.1]); }
    flush(); tag(tx + 14, hz - 11 * k, '#ff4fa0'); tag(tx + 60, hz - 12 * k, '#4ff0ff'); tag(tx + 100, hz - 10 * k, '#a8ff3e'); poster(W * 0.12, 40 * k, '#7a2a8a'); poster(W * 0.2, 41 * k, '#7a2a8a');
    for (let x = 22; x < W; x += 74) { box(x, 11 * k, 26, 3, '#e8f0d0'); out.lamps.push([x + 13, 13 * k, 34 * k]); }
    road({ plain: 1, col: '#5a5f6c' }); box(0, hz + 2, W, 2, '#e0b030'); for (let x = 0; x < W; x += 8) box(x, hz + 2, 4, 2, '#3a3a44');
    for (const x of [W * 0.06, W * 0.95]) { g.begin(); g.rect(x - 6, 8, 12, hz - 4, T.con, 3); g.rect(x - 6, 8, 3, hz - 4, T.con, 5); g.rect(x - 8, hz - 4, 16, 6, T.con, 2); g.end(); } bags(W * 0.44, hz + 3, 2); flush();
    return out;
  }
  if (kind === 'grand') {
    sky(); disc(W * 0.52, hz * 0.3, round(11 * k), '#ffe9c0'); disc(W * 0.52 - 4 * k, hz * 0.27, round(2.4 * k), '#e8c89a'); disc(W * 0.52 + 3 * k, hz * 0.34, round(1.7 * k), '#e8c89a');
    houses({ base: hz, h: [22, 46], w: [14, 26], col: M.far, lit: M.lit, p: 0.22, broken: 0.25 }); smog(hz * 0.55, hz * 0.45, mix(M.sky[3], M.far, 0.4), 0.9);
    bricks(0, 0, W * 0.36, hz, '#7a4238'); bricks(W * 0.66, 0, W, hz, '#5c3a48'); box(W * 0.36, 0, 2, hz, '#2a1826'); box(W * 0.66 - 2, 0, 2, hz, '#a86a5a');
    for (const [x0, x1] of [[6, W * 0.33], [W * 0.69, W - 8]]) for (let y = 8; y < hz - 34 * k; y += 27) for (let x = x0; x < x1 - 9; x += 21) { const lit = hash(round(x), y, seed) < 0.3; box(x - 1, y - 1, 11, 14, '#1c1526'); box(x, y, 9, 12, lit ? M.lit : '#2a2a40'); box(x + 4, y, 1, 12, '#1c1526'); box(x, y + 5, 9, 1, '#1c1526'); box(x - 2, y + 13, 13, 2, '#a88a7a'); if (!lit && hash(round(x), y, 7) > 0.6) { box(x - 1, y + 2, 11, 2, '#8a6238'); box(x - 1, y + 8, 11, 2, '#6a4a2a'); } if (lit) out.eyes.push([round(x), y, 4, 5, 0.2]); }
    stairs(W * 0.72, 22, hz - 26 * k); laundry(round(W * 0.36), round(hz * 0.36), round(W * 0.66), round(hz * 0.3)); wire(round(W * 0.36), round(hz * 0.14), round(W * 0.66), round(hz * 0.2), 7);
    road(); pipe([[W * 0.3, 0], [W * 0.3, hz * 0.5], [W * 0.345, hz * 0.5], [W * 0.345, hz]], 2, T.rust); poster(W * 0.05, hz - 26 * k, '#7a2a8a'); poster(W * 0.05 + 13, hz - 25 * k, '#7a2a8a'); tag(W * 0.8, hz - 12 * k, '#4ff0ff');
    sign(round(W * 0.375), round(hz * 0.44), 11, 30, M.neon, 'pil'); dumpster(W * 0.17, hz + 2); bags(W * 0.27, hz + 3, 2); bags(W * 0.93, hz + 4, 2); barrel(W * 0.6, hz + 2, true); flush(); return out;
  }
  sky();
  if (kind === 'tak') { disc(W * 0.42, hz * 0.36, round(22 * k), '#d8d4f0', 0.25); disc(W * 0.42, hz * 0.36, round(17 * k), '#f4ecd0'); for (const [x, y, r] of [[-5, -4, 3.4], [5, 3, 2.6], [-2, 7, 2], [7, -7, 1.6]]) disc(W * 0.42 + x * k, hz * 0.36 + y * k, round(r * k), '#d8caa8'); for (let i = 0; i < 40; i++) dot(rr(0, W), rr(0, hz * 0.6), i % 3 ? '#a8b0e0' : '#ffffff'); }
  else if (kind === 'torg') { disc(W * 0.5, hz * 0.56, round(30 * k), '#ff9a4a', 0.35); disc(W * 0.5, hz * 0.56, round(24 * k), '#ffd06a'); }
  else if (kind === 'skrot') { disc(W * 0.6, hz * 0.62, round(17 * k), '#fff0b0', 0.4); disc(W * 0.6, hz * 0.62, round(12 * k), '#fff4c8'); }
  if (kind !== 'tak') smog(hz * 0.05, hz * 0.4, mix(M.sky[1], '#000010', 0.25), 0.8);
  houses({ base: hz, h: kind === 'tak' ? [18, 42] : [34, 66], w: [12, 24], col: mix(M.far, M.sky[M.sky.length - 1], 0.3), lit: M.lit, p: 0.14, broken: 0.3, gap: 0.3 });
  smog(hz * 0.5, hz * 0.4, mix(M.sky[M.sky.length - 1], M.far, 0.45), 1);
  if (kind === 'gata' || kind === 'torg') houses({ base: hz, h: kind === 'torg' ? [18, 40] : [26, 54], w: [26, 42], col: M.near, lit: M.lit, p: 0.26, broken: 0.35, win: 4, winH: 5, detail: 1, gap: 0.35 });
  if (kind === 'gata') {
    road(); for (let x = W * 0.05; x < W; x += 62) { const y = hz - 1; box(x, y - 13, 34, 13, '#2a2438'); box(x + 2, y - 11, 13, 9, '#4a5a78'); box(x + 18, y - 11, 13, 9, '#3a3450'); for (let i = 0; i < 4; i++) box(x + 18, y - 10 + i * 2, 13, 1, '#5a5270'); for (let i = 0; i < 34; i++) box(x + i, y - 17, 1, 4, floor(i / 4) % 2 ? '#d8ceb0' : ['#b03a34', '#4a7a62', '#4a6a9a'][floor(x) % 3]); }
    sign(round(W * 0.47), round(hz - 36 * k), 24, 10, M.neon, 'not'); lamp(W * 0.06, hz + 3, 46 * k); lamp(W * 0.6, hz + 3, 46 * k, !hel); hydrant(W * 0.27, hz + 3); if (!hel) { wreck(W * 0.44, hz + 5, T.blue, 0.95); cone(W * 0.92, hz + 7); bags(W * 0.965, hz + 3, 2); } flush(); wire(0, round(hz * 0.2), W, round(hz * 0.16), 12); wire(0, round(hz * 0.26), W, round(hz * 0.2), 10);
  } else if (kind === 'skrot') {
    const pile = (cx, w, h) => { for (let r = 0; r < h; r++) for (let i = 0; i < w - r; i++) wreck(cx + (i - (w - r) / 2 + 0.5) * 31 + (hash(i, r, seed) - 0.5) * 7, hz + 3 - r * 14, [T.blue, T.red, T.yel, T.green, T.steel][floor(hash(i, r, seed + 3) * 5)], 0.92); };
    c.fillStyle = M.near; const kx = W * 0.4; c.fillRect(round(kx), round(hz - 76 * k), 4, 76 * k); for (let i = 0; i < 70 * k; i += 6) { c.fillRect(round(kx - 3), round(hz - i), 10, 1); } c.fillRect(round(kx - 24 * k), round(hz - 74 * k), round(78 * k), 3); for (let i = 0; i < 76 * k; i += 7) c.fillRect(round(kx - 24 * k + i), round(hz - 78 * k), 1, 5); c.fillRect(round(kx - 24 * k), round(hz - 79 * k), round(78 * k), 1); c.fillRect(round(kx + 46 * k), round(hz - 72 * k), 1, 20 * k); c.fillRect(round(kx + 43 * k), round(hz - 52 * k), 7, 4);                          // kranen
    road({ plain: 1 }); pile(W * 0.1, 3, 4); pile(W * 0.9, 4, 4); pile(W * 0.52, 3, 2); flush(); fence(0, W, hz + 2, 13); barrel(W * 0.33, hz + 4, true); cone(W * 0.7, hz + 6); flush();
  } else if (kind === 'tak') {
    houses({ base: hz + 4, h: [8, 22], w: [30, 52], col: M.near, lit: M.lit, p: 0.3, broken: 0.12, win: 3, winH: 4, detail: 1, gap: 0.5 }); road({ plain: 1, col: '#565a78' }); box(0, hz - 5, W, 6, '#6a6e90'); box(0, hz - 6, W, 1, '#a0a4c8'); for (let x = 0; x < W; x += 16) box(x, hz - 5, 1, 6, '#444868');
    const tw = (x, y, s) => { g.push(x, y, 0, s); g.begin(); for (const i of [-8, 0, 8]) g.thick(i, -16, i * 1.2, 0, 1.6, T.dark, 3); g.line(-8, -8, 8, -3, T.dark, 3); g.rect(-11, -34, 22, 19, T.wood, 3); for (let i = -2; i < 3; i++) g.rect(i * 4.4, -34, 0.8, 19, T.wood, 1); g.rect(-11, -29, 22, 1.2, T.dark, 2); g.rect(-11, -20, 22, 1.2, T.dark, 2); g.poly([[-13, -34], [0, -44], [13, -34]], T.dark, 4); g.end(); g.pop(); };
    tw(W * 0.13, hz - 1, 1.1 * k); g.begin(); g.rect(W * 0.55, hz - 16, 22, 13, T.steel, 3); for (let i = 0; i < 4; i++) g.rect(W * 0.55 + 2, hz - 14 + i * 2.6, 12, 1, T.steel, 1); g.ell(W * 0.55 + 18, hz - 9, 2.6, 4, T.dark, false, null, 2); g.end(); g.begin(); g.rect(W * 0.36, hz - 30 * k, 1.6, 27 * k, T.dark, 4); for (let i = 0; i < 4; i++) g.rect(W * 0.36 - 5 + i * 0.8, hz - 28 * k + i * 4, 11 - i * 1.6, 1, T.dark, 4); g.end(); sign(round(W * 0.68), round(hz - 26 * k), 34, 14, M.neon, 'krona'); g.begin(); g.rect(W * 0.7, hz - 12 * k, 2, 10 * k, T.dark, 3); g.rect(W * 0.7 + 26, hz - 12 * k, 2, 10 * k, T.dark, 3); g.end(); flush();
  } else if (kind === 'fabrik') {
    for (const [u, h, w] of [[0.12, 66, 11], [0.26, 54, 9], [0.8, 70, 12]]) { const x = W * u, H2 = h * k; box(x, hz - H2, w * k, H2, M.near); box(x, hz - H2, 2, H2, mix(M.near, '#ffffff', 0.15)); box(x - 1, hz - H2, w * k + 2, 3, '#8a4a3a'); box(x, hz - H2 * 0.86, w * k, 3, '#8a4a3a'); out.smoke.push([x + w * k / 2, hz - H2, 1.8]); }
    for (let x = 0; x < W; x += 34) { c.fillStyle = mix(M.near, '#000010', 0.15); for (let i = 0; i < 34; i++) c.fillRect(round(x + i), round(hz - 28 * k + i * 0.4), 1, 30 * k); c.fillStyle = mix(M.near, '#ffffff', 0.18); for (let i = 0; i < 34; i++) c.fillRect(round(x + i), round(hz - 28 * k + i * 0.4), 1, 1); for (let j = 0; j < 3; j++) { const lit = hash(round(x), j, seed) < 0.6; box(x + 5 + j * 9, hz - 13 * k, 6, 7, lit ? M.lit : '#1a2426'); if (lit) out.eyes.push([round(x + 5 + j * 9), round(hz - 13 * k), 3, 3, 0.2]); } }
    road({ col: '#535a55' }); pipe([[0, hz - 38 * k], [W * 0.36, hz - 38 * k], [W * 0.36, hz - 20 * k], [W * 0.62, hz - 20 * k], [W * 0.62, hz - 46 * k], [W, hz - 46 * k]], 3 * k, T.steel); pipe([[0, hz - 6], [W * 0.2, hz - 6], [W * 0.2, hz + 3]], 2.4, T.rust); barrel(W * 0.42, hz + 3); barrel(W * 0.42 + 11, hz + 4); barrel(W * 0.9, hz + 3); sign(round(W * 0.5), round(hz - 17 * k), 12, 12, '#ffd02e', 'fara'); flush(); const lx = W * 0.44; box(lx - 6, hz + 5, 22, 2, '#a8ff3e'); box(lx - 2, hz + 7, 12, 1, '#d8ff9a');
  } else if (kind === 'kanal') {
    houses({ base: hz - 18 * k, h: [14, 34], w: [26, 40], col: M.near, lit: M.lit, p: 0.24, broken: 0.3, win: 3, winH: 4, detail: 1 });
    for (let y = round(hz - 26 * k); y < hz; y++) for (let x = 0; x < W; x++) dot(x, y, y === round(hz - 26 * k) ? '#b0b8b0' : (x % 34 === 0 || (y - round(hz)) % 11 === 0) ? '#46545a' : noise(x / 9, y / 22, seed) > 0.68 ? '#4a6a52' : '#66767a');
    for (const u of [0.2, 0.52, 0.84]) { const x = W * u, y = hz - 9 * k, r = round(9 * k); disc(x, y, r + 2, '#8a9694'); disc(x, y, r, '#101c22'); for (let i = -2; i < 3; i++) box(x + i * 4 * k, y - r * 0.9, 1, r * 1.8, '#5a686a'); box(x - 3 * k, y + r * 0.6, 6 * k, 9 * k, '#6aa83a'); box(x - 1 * k, y + r * 0.6, 2 * k, 9 * k, '#b8e85a'); if (rnd() < 0.7) out.eyes.push([round(x - 4), round(y - 1), 2, 2, 0.1], [round(x + 2), round(y - 1), 2, 2, 0.1]); }
    road({ col: '#66706c', plain: 1 }); for (let y = round(H - 9 * k); y < H; y++) for (let x = 0; x < W; x++) dot(x, y, y === round(H - 9 * k) ? '#c8f07a' : (floor(x / 7) + y) % 5 === 0 ? '#6aa04a' : '#2f5a4a'); out.water = round(H - 9 * k); lamp(W * 0.36, hz + 3, 40 * k); bags(W * 0.65, hz + 3, 3); wreck(W * 0.97, hz + 4, T.red, 0.9); flush(); tag(W * 0.62, hz - 20 * k, '#ff4fa0');
  } else if (kind === 'torg') {
    road(); const sx = round(W * 0.34), sy = round(hz - 62 * k), sw = round(48 * k), sh = round(30 * k); g.begin(); g.rect(sx + 6, sy + sh, 4, 32 * k, T.dark, 3); g.rect(sx + sw - 10, sy + sh, 4, 32 * k, T.dark, 3); g.rect(sx - 3, sy - 3, sw + 6, sh + 6, T.dark, 3); g.end(); out.neon.push([sx, sy, sw, sh, M.neon, 'kejsaren']);
    lamp(W * 0.05, hz + 3, 44 * k); lamp(W * 0.93, hz + 3, 44 * k, true); barrel(W * 0.24, hz + 3, true); barrel(W * 0.66, hz + 3, true); cone(W * 0.3, hz + 8); wreck(W * 0.12, hz + 6, T.yel, 1); flush();
  }
  return out;
}

// ---------- Det som rör sig ----------
// Kejsaren på torgets storbildsskärm: det engelska spelets egen kejsare, i skärmens färg och med ränder.
function screenOf(ctx, B, x, y, w, h, C, off, t) {
  const s = B.scr || (B.scr = { g: new Sharp(w, h, 2), c: document.createElement('canvas'), at: -1 });
  if (t - s.at > 0.12 || t < s.at) { s.at = t; s.c.width = w * 2; s.c.height = h * 2; const q = s.c.getContext('2d'); s.g.clear(); s.g.push(w / 2, h * 2.1, 0, h / 62); try { drawEmperor(s.g, t, { shard: false }); } catch (e) { if (!s.err) { s.err = 1; console.error('kejsaren', e); } } s.g.pop(); s.g.paint(q); }
  ctx.fillStyle = `rgba(${C},${off ? 0.15 : 0.4})`; ctx.fillRect(x, y, w, h); ctx.globalAlpha = off ? 0.4 : 1; ctx.drawImage(s.c, x, y, w, h); ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(${C},0.16)`; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(20,6,20,0.3)'; for (let j = floor(t * 8) % 3; j < h; j += 3) ctx.fillRect(x, y + j, w, 1);
}
// P: null i vanliga fall. Under en taktuppgift slagets styrka (1 på slaget, sjunker mot 0): då flimrar inget av sig självt, och
// lampor, skyltar och vägkanten lyser upp i uppgiftens takt i stället.
export function cityAmbient(ctx, B, W, H, gy, t, P = null) {
  ctx.drawImage(B.cv, 0, 0); const M = B.M, still = P !== null;
  if (still && P > 0) { const C = rgb(M.neon).join(); ctx.fillStyle = `rgba(${C},${(0.55 * P).toFixed(3)})`; ctx.fillRect(0, B.hz - 1, W, 2); ctx.fillStyle = `rgba(${C},${(0.16 * P).toFixed(3)})`; ctx.fillRect(0, B.hz - 4, W, 8); }
  for (const [x, y, k] of B.smoke) for (let i = 0; i < 5; i++) { const u = (t * 0.13 + i / 5 + x * 0.07) % 1, r = (1.5 + u * 6) * k; ctx.fillStyle = `rgba(${rgb(mix(M.near, M.sky[2] || M.far, 0.5)).join()},${(0.75 * (1 - u)).toFixed(2)})`; const px = round(x + u * 15 * k + sin(u * 7 + x) * 2), py = round(y - u * 26 * k); ctx.fillRect(px - round(r / 2), py - round(r / 2), round(r), round(r)); ctx.fillRect(px - round(r / 2) - 1, py - round(r / 4), round(r) + 2, round(r / 2)); }
  for (const [x, y, w, h, q] of B.eyes) { if (!still && ((t * 0.7 + q * 40 + x * 0.31) % 5) < 0.18) { ctx.fillStyle = 'rgba(16,14,30,0.75)'; ctx.fillRect(x, y, w, h); } else if (q === 0.1) { ctx.fillStyle = still || ((t + x * 0.13) % 4) < 3.7 ? '#ff5a3a' : '#101420'; ctx.fillRect(x, y, w, h); } }                                    // fönster som blinkar, och ögon i mörkret
  for (const [x, y, h] of B.lamps) { const f = still ? 0.6 + P * 1.6 : ((t * 3 + x) % 7) < 0.22 ? 0.3 : 1; for (let j = 0; j < h; j += 1) { const w = 3 + j * 0.42; ctx.fillStyle = `rgba(255,236,160,${(0.17 * f * (1 - j / h)).toFixed(3)})`; ctx.fillRect(round(x - w), round(y + j), round(w * 2), 1); } }
  for (const [x, y, w, h, col, glyph] of B.neon) {
    const off = !still && (((t * 1.3 + x) % 6) < 0.16 || ((t * 1.3 + x) % 6 > 0.3 && (t * 1.3 + x) % 6 < 0.38)), a = still ? 0.6 + P * 2 : off ? 0.25 : 1, C = rgb(col).join(); ctx.fillStyle = `rgba(${C},${0.13 * a})`; ctx.fillRect(x - 5, y - 5, w + 10, h + 10); ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    if (glyph === 'kejsaren') { screenOf(ctx, B, x, y, w, h, C, off, t); continue; }
    ctx.fillStyle = off ? `rgba(${C},0.35)` : col; const p = (a0, b0, c0, d0) => ctx.fillRect(x + a0, y + b0, c0, d0);
    if (glyph === 'pil') { p(1, 1, w - 2, 1); p(1, h - 2, w - 2, 1); p(1, 1, 1, h - 2); p(w - 2, 1, 1, h - 2); const s = still ? -1 : floor(t * 4) % 4; for (let i = 0; i < 4; i++) { if (i === s) ctx.fillStyle = '#ffffff'; else ctx.fillStyle = off ? `rgba(${C},0.35)` : col; p(4, 4 + i * 6, 1, 3); p(3, 5 + i * 6, 3, 1); } }
    else if (glyph === 'not') { for (const i of [2, 9, 16]) { p(i, 5, 3, 2); p(i + 2, 1, 1, 5); p(i + 2, 1, 3, 1); } }
    else if (glyph === 'krona') { p(5, h - 4, w - 10, 2); for (const i of [5, 13, 21]) { p(i, 3, 2, h - 6); p(i + 2, 6, 2, h - 9); } p(w - 7, 3, 2, h - 6); }
    else if (glyph === 'pil2') { const s = still ? -1 : floor(t * 3) % 3; for (let i = 0; i < 3; i++) { ctx.fillStyle = i === s ? '#ffffff' : off ? `rgba(${C},0.35)` : col; for (let j = 0; j < 4; j++) { p(4 + i * 7 + j, 3 + j, 2, 1); p(4 + i * 7 + j, h - 4 - j, 2, 1); } } }
    else { for (let i = 0; i < 9; i++) p(5 - floor(i / 2), i, 1 + floor(i / 2) * 2, 1); ctx.fillStyle = '#1c1526'; p(5, 3, 1, 3); p(5, 7, 1, 1); }
  }
  for (const [x, y] of B.fires) { ctx.fillStyle = 'rgba(255,150,50,0.12)'; ctx.fillRect(round(x - 13), round(y - 13), 26, 22); ctx.fillRect(round(x - 9), round(y - 17), 18, 28); for (let i = 0; i < 9; i++) { const u = (t * 1.5 + i * 0.37) % 1, px = x + sin(i * 2.4 + t * 5) * 3.4 * (1 - u), s = round(4 * (1 - u)) + 1; ctx.fillStyle = u < 0.3 ? '#fff0a0' : u < 0.65 ? '#ffb02a' : '#e8481a'; ctx.fillRect(round(px - s / 2), round(y - u * 11), s, s); } for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; ctx.fillStyle = '#ffb02a'; ctx.fillRect(round(x + sin(u * 6 + i * 2) * 5), round(y - 8 - u * 26), 1, 1); } }
  if (B.water) for (let i = 0; i < 12; i++) { const x = round((hash(i, 1) * W + t * (3 + i % 3)) % W); ctx.fillStyle = '#d8ff9a'; ctx.fillRect(x, round(B.water + 2 + hash(i, 2) * (H - B.water - 3)), 5, 1); }
  // Skräp som blåser förbi, och aska eller damm i luften.
  if (B.kind !== 'tunnel' && !B.inne) for (let i = 0; i < 3; i++) { const v = 14 + hash(i, 5) * 16, x = round(W + 10 - ((t * v + hash(i, 6) * (W + 20)) % (W + 20))), y = round(gy - 3 - abs(sin(t * 1.7 + i * 2)) * 9 + i * 5); ctx.fillStyle = i % 2 ? '#d8d4c4' : '#a89a80'; ctx.fillRect(x, y, floor(t * 6 + i) % 2 ? 3 : 2, floor(t * 6 + i) % 2 ? 1 : 2); }
  const ash = B.ash ? B.ash : B.kind === 'torg' ? '#ff9a4a' : B.kind === 'fabrik' ? '#c8ff6a' : B.kind === 'tak' ? '#8a90d8' : '#c8a8a0'; for (let i = 0; i < W / 14; i++) { const x = round((hash(i, 7) * W + sin(t * 0.7 + i) * 5 + t * 3) % W), y = B.kind === 'torg' ? round(gy - ((t * (5 + i % 5) + hash(i, 8) * gy) % gy)) : round((t * (2 + i % 4) + hash(i, 8) * gy) % gy); ctx.globalAlpha = 0.55; ctx.fillStyle = ash; ctx.fillRect(x, y, 1, 1); ctx.globalAlpha = 1; }
}
