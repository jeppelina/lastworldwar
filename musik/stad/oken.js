// Motoröknen bakom striden: åtta platser. Samma upplägg som stad.js (en bildpunkt per spelpunkt, målas en gång per strid).
//   okenBackdrop(W, H, gy, kind, seed) ger samma sorts svar som cityBackdrop, och okenAmbient ritar bilden med liv i.
//   kind: 'vag', 'mack', 'spar', 'ben', 'dack', 'storm', 'olja', 'arena'
// Allt har motor här: oljepumpar nickar, avgasrör pyr och strålkastare lyser. Under en taktuppgift går de i uppgiftens takt.
import { G, ramp as R } from '../../pixel.js';
import { cityAmbient, hash, noise, rgb, mix, bay } from './stad.js';

const { sin, cos, PI, abs, max, min, floor, round, sqrt } = Math;
// Himlens färger uppifrån och ner, bergen långt bort och nära, sanden och ljuset. far och near används också av röken.
const MOOD = {
  vag: { sky: ['#5a2a4e', '#b0445a', '#f0803e', '#ffd080'], far: '#b8563e', near: '#7a3440', sand: ['#e0944e', '#a8583a'], neon: '#ff7a3a', sol: [0.45, 0.34, 0.16] },
  mack: { sky: ['#2a2250', '#6a3466', '#d0605a', '#ffb468'], far: '#8a4456', near: '#5a2c44', sand: ['#c88650', '#8a4a3c'], neon: '#4ff0ff', sol: [0.74, 0.22, 0.12] },
  spar: { sky: ['#3a6a9a', '#7aa8b8', '#f0d09a', '#ffe8b0'], far: '#d0804a', near: '#a0553a', sand: ['#f0b868', '#c88448'], neon: '#ff5a3a', sol: [0.6, 0.62, 0.09] },
  ben: { sky: ['#2c3a6a', '#6a5a8a', '#e09a80', '#ffd8a0'], far: '#a86a68', near: '#74465a', sand: ['#dcae74', '#a87450'], neon: '#ffb52e', sol: [0.3, 0.3, 0.13] },
  dack: { sky: ['#4a2438', '#983a3a', '#e07838', '#ffc060'], far: '#8a4038', near: '#542a36', sand: ['#c07a48', '#804634'], neon: '#ff5a3a', sol: [0.55, 0.42, 0.12] },
  storm: { sky: ['#7a4a30', '#a8683a', '#cf8c48', '#e8b068'], far: '#a86a40', near: '#80492f', sand: ['#d08a4a', '#96582e'], neon: '#ffd84a', sol: [0.5, 0.5, 0.1] },
  olja: { sky: ['#0c1430', '#1c2650', '#4a3a6a', '#a8584e'], far: '#2c2a50', near: '#1c1c3a', sand: ['#6a5462', '#3e3246'], neon: '#ff9a3a', sol: null },
  arena: { sky: ['#2a0e26', '#701c34', '#d04a2a', '#ffa03e'], far: '#7a2c34', near: '#481a2c', sand: ['#b86a3e', '#70382e'], neon: '#ff3b2e', sol: [0.5, 0.36, 0.24] },
};
const T = { steel: R('#8f9aa8'), dark: R('#3a3444'), rust: R('#b5562a'), rustD: R('#7a3a22'), wood: R('#8a6238'), red: R('#b8402e'), yel: R('#e0a02a'), blue: R('#4a7a9a'), cream: R('#e8d8b0'), tar: R('#2c2a3a'), lamp: R('#fff0b0'), glass: R('#86c9d8'), bone: R('#f1e2c0'), green: R('#6a8a4a') };

export function okenBackdrop(W, H, gy, kind = 'vag', seed = 1) {
  const M0 = MOOD[kind] || MOOD.vag, M = { ...M0, lit: '#ffd98a', road: M0.sand[1] }, k = H / 108, hz = gy - round(9 + 3 * k), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), g = new G(W, H), out = { cv, lamps: [], smoke: [], fires: [], neon: [], eyes: [], pumps: [], pipes: [], M, kind, hz, k, oken: true };
  let n = seed * 89 + kind.length * 17; const rnd = () => hash(++n, seed, 6), rr = (a, b) => a + (b - a) * rnd();
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h))); };
  const flush = () => { const t = document.createElement('canvas'); t.width = W; t.height = H; g.paint(t.getContext('2d')); c.drawImage(t, 0, 0); g.clear(); };

  // ----- himmel, sol, moln och berg -----
  const N = 13, cols = Array.from({ length: N }, (_, i) => { const f = i / (N - 1) * (M.sky.length - 1), j = min(floor(f), M.sky.length - 2); return mix(M.sky[j], M.sky[j + 1], f - j); });
  for (let y = 0; y < hz; y++) { const f = y / hz * N - 0.5, i = max(0, floor(f)), t = (f - floor(f) - 0.2) / 0.6; for (let x = 0; x < W; x++) box(x, y, 1, 1, cols[min(N - 1, f < 0 ? 0 : t > bay(x, y) ? i + 1 : i)]); }
  if (!M.sol) { for (let i = 0; i < W / 4; i++) box(rr(0, W), rr(0, hz * 0.7), 1, 1, i % 4 ? '#8a90c0' : '#ffffff'); const mx = W * 0.4, my = hz * 0.28, r = round(9 * k); for (let j = -r; j <= r; j++) { const w = sqrt(r * r - j * j); box(mx - w, my + j, w * 2, 1, '#f4e6c8'); } for (const [x, y, q] of [[-3, -2, 2.4], [3, 3, 1.8], [2, -5, 1.2]]) for (let j = -q * k; j <= q * k; j++) { const w = sqrt(max(0, (q * k) ** 2 - j * j)); box(mx + x * k - w, my + y * k + j, w * 2, 1, '#d8c4a0'); } }
  else { const [u, v, s] = M.sol, r = round(H * s), sx = W * u, sy = hz * v + r * 0.4; for (let j = -r - 4; j <= r + 4; j++) { const w = sqrt(max(0, (r + 4) ** 2 - j * j)); for (let i = -w; i <= w; i++) if (sy + j < hz && bay(round(sx + i) & 255, round(sy + j) & 255) < 0.4) box(sx + i, sy + j, 1, 1, '#ffe0a0'); } for (let j = -r; j <= r; j++) { if (sy + j >= hz || (j > r * 0.2 && j % 4 === 0 && (kind === 'vag' || kind === 'arena'))) continue; const w = sqrt(r * r - j * j); box(sx - w, sy + j, w * 2, 1, j < -r * 0.3 ? '#fff6cc' : j < r * 0.3 ? '#ffeaa4' : '#ffd880'); } }
  for (let i = 0; i < 5; i++) { const y = rr(hz * 0.08, hz * 0.5), x = rr(-20, W), w = rr(24, 70) * k, col = mix(M.sky[1], M.sky[2], rnd()); for (let a = 0; a < w; a++) { const h = sin(a / w * PI) * 3 * k * noise(a / 7, i, seed); box(x + a, y - h, 1, h + 1, col); } }
  const ridge = (amp, wl, s, col, steg) => { const hi = mix(col, '#ffe0b0', 0.3), lo = mix(col, '#200a28', 0.2); for (let x = 0; x < W; x++) { let v = noise(x / wl, 0, s + seed) * 0.75 + noise(x / wl * 2.7, 1, s + seed) * 0.25; v = floor(v * steg) / steg + noise(x / 3, 2, s) * 0.03; const y = round(hz - v * amp * H), v2 = floor((noise((x + 2) / wl, 0, s + seed) * 0.75 + noise((x + 2) / wl * 2.7, 1, s + seed) * 0.25) * steg) / steg; box(x, y, 1, hz - y, col); box(x, y, 1, 1, hi); if (v2 < v - 0.08) box(x, y, 1, hz - y, lo); for (let j = 4; y + j < hz; j += 6) if (hash(floor(x / 6), j, s) > 0.45) box(x, y + j, 1, 1, lo); } };
  ridge(0.42, 44 * k, 3, mix(M.far, M.sky[2], 0.35), 4); 
  const dis = mix(M.sky[3], M.far, 0.5); for (let y = round(hz * 0.55); y < hz; y++) for (let x = 0; x < W; x++) if (noise(x / 24, y / 5, seed + 4) * (y / hz - 0.5) * 1.5 > bay(x, y)) box(x, y, 1, 1, dis);
  ridge(kind === 'storm' ? 0.16 : 0.24, 30 * k, 8, M.near, 3);

  // ----- sanden: krusningar, stenar, och hjulspår eller asfalt -----
  const sand = (o = {}) => {
    for (let y = hz; y < H; y++) for (let x = 0; x < W; x++) { const d = (y - hz) / (H - hz), w = sin(x / 11 + y * 0.9 + noise(x / 20, 4, seed) * 6), q = hash(x, y, seed + 1); box(x, y, 1, 1, y === hz ? mix(M.sand[0], '#fff0c0', 0.5) : w > 0.84 - d * 0.2 && y % 3 === 0 ? mix(M.sand[1], '#501c20', 0.12) : q > 0.975 ? mix(M.sand[0], '#ffffff', 0.35) : q < 0.012 ? mix(M.sand[1], '#200a18', 0.4) : mix(M.sand[0], M.sand[1], min(1, max(0, d + (bay(x, y) - 0.5) * 0.25)))); }
    const tr = mix(M.sand[1], '#2a1020', 0.32), tl = mix(M.sand[0], '#fff0c0', 0.3);
    if (o.asfalt) { const y0 = gy - 3 * k, y1 = gy + 13 * k; for (let y = round(y0); y < y1; y++) for (let x = 0; x < W; x++) { const e = (y - y0 < 1.5 || y1 - y < 2) && noise(x / 6, y, seed) > 0.45; if (!e) { const q = hash(x, y, seed + 3); box(x, y, 1, 1, q < 0.05 ? '#3a3040' : q > 0.96 ? '#7a6a70' : noise(x / 16, y / 4, seed + 7) > 0.76 ? M.sand[1] : '#54485a'); } } for (let x = -(seed * 13) % 30; x < W; x += 34) box(x, gy + 5 * k, 16, 2, '#e8b84a'); }
    else for (const u of o.spar || [0.45, 0.68]) for (let x = 0; x < W; x++) { const y = hz + (H - hz) * u + sin(x / 46 + seed) * 2; if ((x + floor(u * 40)) % 6 < 4) { box(x, y, 1, 2, tr); if (x % 6 === 0) box(x, y + 2, 2, 1, tl); } }
    for (let i = 0; i < 12 * W / 192; i++) { const x = rr(0, W), y = rr(hz + 4, H - 2), s = rr(1, 3); box(x, y, s + 1, s * 0.6, mix(M.near, '#ffffff', 0.12)); box(x, y, s + 1, 1, mix(M.near, '#ffe0b0', 0.45)); }
  };

  // ----- saker, med samma kontur som figurerna -----
  const tyre = (x, y, r) => { g.begin(); g.ell(x, y, r, r, T.tar, true); g.ell(x, y, r * 0.55, r * 0.55, T.dark, false, null, 1); g.ell(x, y, r * 0.3, r * 0.3, mixR, false, null, 3); for (let i = 0; i < 8; i++) g.ell(x + cos(i * PI / 4) * r * 0.86, y + sin(i * PI / 4) * r * 0.86, 0.9, 0.9, T.tar, false, null, 4); g.end(); }, mixR = R(M.sand[1]);
  const lay = (x, y, r) => { g.begin(); g.ell(x, y - r * 0.3, r, r * 0.42, T.tar, true); g.ell(x, y - r * 0.4, r * 0.55, r * 0.18, T.dark, false, null, 0); g.end(); };
  const mast = (x, y, h, s = 1) => { g.push(x, y, 0.03 * s); g.begin(); g.rect(-1.4, -h, 3, h, T.wood, 3); g.rect(-9, -h + 6, 20, 2, T.wood, 2); g.rect(-1.4, -h, 1, h, T.wood, 5); g.end(); g.pop(); out.pipes.push(['flagga', x + h * 0.03, y - h + 2, s]); };
  const stolpe = (x, y, h) => { g.push(x, y, (hash(round(x), 1) - 0.5) * 0.16); g.begin(); g.rect(-1, -h, 2.4, h, T.wood, 3); g.rect(-8, -h + 4, 17, 1.8, T.wood, 2); g.rect(-6, -h + 10, 13, 1.6, T.wood, 2); for (const i of [-7, 7]) g.rect(i, -h + 2, 1.4, 2, T.glass, 4); g.end(); g.pop(); };
  const vrak = (x, y, col, s = 1) => { g.push(x, y, -0.05, s); g.begin(); g.poly([[-23, -5], [-21, -12], [-9, -14], [-3, -21], [11, -21], [16, -13], [24, -11], [25, -3], [-23, -2]], col, 3); g.poly([[-9, -14], [-3, -21], [11, -21], [12, -19], [-2, -19], [-7, -13]], col, 5); g.poly([[-6, -14], [-2, -18.6], [3, -18.6], [3, -14]], T.dark, 1); g.poly([[5, -14], [5, -18.6], [10, -18.6], [13, -14]], T.dark, 1); g.poly([[-21, -9], [-13, -11], [-12, -5], [-22, -4]], T.rust, 3); g.poly([[14, -10], [21, -10], [20, -5], [15, -5]], T.rust, 2); g.end(); g.pop(); g.begin(); g.ell(x + 10 * s, y - 2 * s, 5 * s, 4 * s, T.tar, true); g.end(); };
  const barrel = (x, y, eld) => { g.begin(); g.rect(x - 5, y - 13, 10, 13, T.rust, 3); g.rect(x - 5, y - 13, 2, 13, T.rust, 5); g.rect(x + 3, y - 13, 2, 13, T.rust, 2); g.rect(x - 5, y - 9, 10, 1, T.rust, 1); g.rect(x - 5, y - 5, 10, 1, T.rust, 1); g.ell(x, y - 13, 5, 1.6, T.dark, false, null, eld ? 1 : 3); g.end(); if (eld) out.fires.push([x, y - 13]); };
  const revben = (x, y, m, h) => { for (let i = 0; i < m; i++) { const q = h * sin((i + 1) / (m + 1) * PI) ** 0.6, X = x + i * h * 0.36; g.begin(); for (let a = 0; a < 9; a++) { const u = a / 9, v = (a + 1) / 9, f = (w) => [X + sin(w * 2.3) * h * 0.3, y - w * q + (w > 0.8 ? (w - 0.8) * q * 0.7 : 0)]; g.thick(...f(u), ...f(v), 2.8 - u * 1.3, T.bone, 3 + (a > 5)); } g.end(); } };
  const skalle = (x, y, s) => { g.push(x, y, 0.08, s); g.begin(); g.poly([[-26, -4], [-24, -13], [-8, -20], [6, -24], [17, -17], [18, -6], [10, -1], [-10, -3]], T.bone, 3); g.poly([[-24, -13], [-8, -20], [6, -24], [17, -17], [6, -19], [-8, -16]], T.bone, 5); g.ell(2, -14, 4, 4.4, T.dark, false, null, 0); g.ell(-19, -10.5, 2, 1.6, T.dark, false, null, 0); for (let i = 0; i < 6; i++) g.poly([[-25 + i * 4, -4], [-22 + i * 4, -4], [-23.4 + i * 4, 1]], T.bone, 4); g.end(); g.begin(); g.poly([[9, -22], [18, -34], [32, -35], [22, -28], [16, -17]], T.bone, 2); g.end(); g.pop(); };
  const kaktus = (x, y, h) => { g.begin(); g.thick(x, y, x, y - h, 5, T.green, 3); g.thick(x - 1.4, y, x - 1.4, y - h, 1, T.green, 5); g.thick(x, y - h * 0.4, x - 7, y - h * 0.4, 3, T.green, 3); g.thick(x - 7, y - h * 0.4, x - 7, y - h * 0.75, 3, T.green, 3); g.thick(x, y - h * 0.55, x + 6, y - h * 0.55, 3, T.green, 2); g.thick(x + 6, y - h * 0.55, x + 6, y - h * 0.9, 3, T.green, 2); g.end(); };
  const pump = (x, y, s) => out.pumps.push([x, y, s, hash(round(x), 3)]);
  const lampa = (x, y, h) => { g.begin(); g.rect(x - 1, y - h, 2, h, T.dark, 4); g.poly([[x - 4, y - h - 5], [x + 5, y - h - 5], [x + 6, y - h], [x - 5, y - h]], T.dark, 4); g.rect(x - 4, y - h, 9, 1.6, T.lamp, 5); g.end(); out.lamps.push([x, y - h + 2, h]); };

  // ----- platserna -----
  if (kind === 'vag') {
    sand({ asfalt: 1 }); for (const [u, h] of [[0.08, 40], [0.3, 32], [0.52, 40], [0.93, 36]]) stolpe(W * u, hz + 2, h * k);
    mast(W * 0.62, hz + 2, 52 * k); vrak(W * 0.44, hz + 5, T.blue, 0.95); kaktus(W * 0.2, hz + 3, 17 * k); tyre(W * 0.29, hz + 2, 5); lay(W * 0.97, hz + 6, 7); out.wires = [[0.08, 40], [0.3, 32], [0.52, 40], [0.93, 36]].map(([u, h]) => [W * u, hz + 5 - h * k]); flush();
  } else if (kind === 'mack') {
    sand({ asfalt: 1 }); const x = round(W * 0.27), w = round(60 * k), y = hz + 2; g.begin(); g.rect(x, y - 24 * k, w, 24 * k, T.cream, 2); g.rect(x, y - 24 * k, w, 2, T.cream, 4); g.rect(x, y - 8 * k, w, 3, T.red, 3); g.rect(x + 5 * k, y - 18 * k, 13 * k, 18 * k, T.dark, 1); g.rect(x + 24 * k, y - 19 * k, 26 * k, 10 * k, T.dark, 1); g.end(); g.begin(); g.poly([[x + 26 * k, y - 19 * k], [x + 34 * k, y - 19 * k], [x + 28 * k, y - 10 * k], [x + 25 * k, y - 10 * k]], T.glass, 3); g.poly([[x + 43 * k, y - 18 * k], [x + 49 * k, y - 18 * k], [x + 49 * k, y - 9 * k], [x + 45 * k, y - 12 * k]], T.glass, 2); g.end();
    g.begin(); g.poly([[x - 10, y - 30 * k], [x + w + 16 * k, y - 33 * k], [x + w + 16 * k, y - 27 * k], [x - 10, y - 24 * k]], T.red, 3); g.poly([[x - 10, y - 30 * k], [x + w + 16 * k, y - 33 * k], [x + w + 16 * k, y - 31.4 * k], [x - 10, y - 28.4 * k]], T.red, 5); g.rect(x + w + 11 * k, y - 28 * k, 2.6, 28 * k, T.steel, 3); g.end(); for (let i = 0; i < 2; i++) { const X = x + w + (2 + i * 16) * k; g.begin(); g.rect(X, y - 15 * k, 8 * k, 15 * k, i ? T.yel : T.red, 3); g.rect(X, y - 15 * k, 2, 15 * k, i ? T.yel : T.red, 5); g.rect(X + 1.6 * k, y - 13 * k, 5 * k, 4 * k, T.cream, 4); g.end(); }
    flush(); g.begin(); g.rect(W * 0.09, y - 46 * k, 2.6, 46 * k, T.steel, 3); g.rect(W * 0.09 - 12, y - 52 * k, 28, 15, T.dark, 2); g.end(); out.neon.push([round(W * 0.09) - 11, round(y - 51 * k), 26, 13, M.neon, 'pil2']); lampa(W * 0.9, hz + 3, 38 * k); tyre(W * 0.22, hz + 2, 5); barrel(W * 0.965, hz + 5); flush(); out.eyes.push([round(x + 9 * k), round(y - 13 * k), 2, 2, 0.1], [round(x + 13 * k), round(y - 13 * k), 2, 2, 0.1]);
  } else if (kind === 'spar') {
    sand({ spar: [0.3, 0.42, 0.66, 0.84] }); kaktus(W * 0.12, hz + 3, 24 * k); kaktus(W * 0.9, hz + 2, 18 * k); kaktus(W * 0.4, hz + 1, 11 * k); vrak(W * 0.55, hz + 3, T.red, 0.8); g.begin(); g.rect(W * 0.3, hz - 18 * k, 2, 20 * k, T.wood, 3); g.poly([[W * 0.3 - 9, hz - 20 * k], [W * 0.3 + 11, hz - 20 * k], [W * 0.3 + 17, hz - 16 * k], [W * 0.3 + 11, hz - 12 * k], [W * 0.3 - 9, hz - 12 * k]], T.wood, 4); g.rect(W * 0.3 - 5, hz - 16.6 * k, 12, 1.4, T.wood, 1); g.end(); lay(W * 0.74, hz + 4, 6); flush();
  } else if (kind === 'ben') {
    sand({ spar: [0.7] }); revben(W * 0.36, hz + 4, 7, 44 * k); skalle(W * 0.24, hz + 6, 1.05 * k); revben(W * 0.9, hz + 3, 3, 20 * k); mast(W * 0.06, hz + 3, 46 * k, -1); tyre(W * 0.67, hz + 2, 5); flush();
  } else if (kind === 'dack') {
    sand({ spar: [0.55] }); const hog = (cx, rader, r) => { for (let j = 0; j < rader; j++) for (let i = 0; i < rader - j; i++) tyre(cx + (i - (rader - j - 1) / 2) * r * 1.9 + (hash(i, j, seed) - 0.5) * 2, hz + 2 - r - j * r * 1.62, r); }; hog(W * 0.1, 5, 7.4 * k); hog(W * 0.5, 4, 6.4 * k); hog(W * 0.92, 6, 7.4 * k); for (const u of [0.28, 0.72]) for (let i = 0; i < 4; i++) lay(W * u + (hash(i, 9) - 0.5) * 2, hz + 5 - i * 4.4, 8); barrel(W * 0.35, hz + 4, true); flush(); out.smoke.push([W * 0.52, hz - 38 * k, 1.8]);
  } else if (kind === 'storm') {
    sand({ spar: [0.5, 0.76] }); stolpe(W * 0.12, hz + 3, 36 * k); stolpe(W * 0.42, hz + 2, 30 * k); mast(W * 0.88, hz + 3, 42 * k); vrak(W * 0.58, hz + 6, T.yel, 0.9); flush(); for (let y = round(hz - 5 * k); y < hz + 6; y++) for (let x = 0; x < W; x++) if (noise(x / 18, y / 4, seed + 3) > 0.55 && bay(x, y) < 0.7) box(x, y, 1, 1, mix(M.sand[0], '#ffe0a0', 0.2)); out.storm = true;
  } else if (kind === 'olja') {
    sand({ spar: [0.62] }); pump(W * 0.16, hz + 2, 1.15 * k); pump(W * 0.5, hz, 0.8 * k); pump(W * 0.88, hz + 2, 1.05 * k); g.begin(); g.rect(W * 0.36, hz - 34 * k, 3, 36 * k, T.steel, 3); g.rect(W * 0.36 - 2, hz - 36 * k, 7, 3, T.rust, 3); g.rect(0, hz - 3, W * 0.66, 3.4, T.rust, 3); for (let x = 12; x < W * 0.66; x += 30) g.rect(x, hz - 4, 3, 6, T.rustD, 4); g.end(); out.fires.push([W * 0.36 + 1.5, hz - 37 * k]); barrel(W * 0.7, hz + 4); barrel(W * 0.7 + 11, hz + 5); flush(); const lx = W * 0.62; for (let j = 0; j < 5; j++) box(lx - 14 + abs(j - 2) * 4, hz + 9 + j, 36 - abs(j - 2) * 8, 1, j === 1 ? '#5a4a78' : '#17131f');
  } else {                                                                                        // arenan: bossens ring av skrot och strålkastare
    sand({ spar: [0.36, 0.6, 0.86] }); for (let i = 0; i < 15; i++) { const x = W * (i + 0.5) / 15, h = (22 + hash(i, 2, seed) * 14) * k; g.begin(); g.poly([[x - 9 * k, hz + 3], [x - 8 * k, hz - h], [x + 7 * k, hz - h - 5 * hash(i, 4)], [x + 8 * k, hz + 3]], [T.rust, T.rustD, T.steel, T.dark, T.blue][floor(hash(i, 3, seed) * 5)], 2); for (let j = 0; j < 3; j++) g.rect(x - 7 * k + j * 5 * k, hz - h + 3, 1, h, T.dark, 2); g.end(); if (i % 2) { g.begin(); g.poly([[x - 3, hz - h], [x, hz - h - 13], [x + 3, hz - h]], T.steel, 4); g.end(); } }
    mast(W * 0.12, hz + 3, 66 * k); mast(W * 0.9, hz + 3, 60 * k); lampa(W * 0.27, hz + 3, 56 * k); lampa(W * 0.62, hz + 3, 58 * k); barrel(W * 0.36, hz + 4, true); barrel(W * 0.5, hz + 4, true); flush(); for (let i = 0; i < 26; i++) out.eyes.push([round(W * (i + 0.3) / 26), round(hz - (30 + hash(i, 8) * 9) * k), 2, 1, i % 3 ? 0.1 : 0.3]);      // publiken: ögon i mörkret bakom planket
  }
  return out;
}

// ---------- Det som rör sig ----------
// P som i cityAmbient: null i vanliga fall, annars slagets styrka. takt = hur många slag som har gått (bara under en taktuppgift).
export function okenAmbient(ctx, B, W, H, gy, t, P = null, takt = 0) {
  cityAmbient(ctx, B, W, H, gy, t, P); const { k, hz, M } = B, still = P !== null, box = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h))); };
  if (B.wires) for (let i = 0; i + 1 < B.wires.length; i++) { const [a, b] = [B.wires[i], B.wires[i + 1]]; for (let x = a[0]; x <= b[0]; x++) { const u = (x - a[0]) / (b[0] - a[0]); box(x, a[1] + (b[1] - a[1]) * u + sin(u * PI) * (9 + sin(t * 0.9 + i)), 1, 1, '#2a1a2c'); } }
  for (const [, x, y, s] of B.pipes) for (let i = 0; i < 20 * k; i++) { const v = sin(i / 3.2 - t * 6) * (i / 14), h = 9 * k * (1 - i / (30 * k)) * (i > 15 * k && hash(i, 3) < 0.4 ? 0.5 : 1); box(x + i * s, y + 3 + v, 1, h, i % 7 < 1 ? '#7a2434' : '#a83440'); box(x + i * s, y + 3 + v + h * 0.4, 1, 2, '#f0c85a'); }              // trasiga flaggor
  // Oljepumparna: ett gungande huvud. Utan puls går de i lugn egen takt, med puls slår de ner på varje slag.
  for (const [x, y, s, f] of B.pumps) {
    const a = (still ? (P - 0.4) * 0.34 : sin(t * 1.7 + f * 6) * 0.2), C1 = '#141226', C2 = '#5a4260', px = x, py = y - 26 * s, L = 19 * s;
    for (let i = 0; i < 26 * s; i++) { box(px - 1 - i * 0.3, py + i, 2, 1, C1); box(px + i * 0.3, py + i, 2, 1, C1); } box(px - 11 * s, y - 2, 22 * s, 3, C1);
    for (let i = -L; i <= L; i++) { box(px + i * cos(a), py - i * sin(a) - 2, 1, 4 * s, C1); box(px + i * cos(a), py - i * sin(a) - 2, 1, 1, C2); }
    const hx = px - L * cos(a), hy = py + L * sin(a); box(hx - 4 * s, hy - 6 * s, 6 * s, 13 * s, C1); box(hx - 4 * s, hy - 6 * s, 1, 13 * s, C2); box(hx - 3 * s, hy + 6 * s, 1, y - hy - 6 * s, C1); box(px + L * cos(a) - 2 * s, py - L * sin(a), 7 * s, 9 * s, C1); if (!still || P > 0.3) box(px, py - 4, 2, 2, '#ff5a3a');
  }
  if (B.kind !== 'storm') for (let i = 0; i < 2; i++) {                                              // en torr buske som rullar förbi
    const u = ((t * (0.055 + i * 0.02) + hash(i, 9)) % 1), x = W + 14 - u * (W + 40), r = (3.4 + i) * k, y = gy + 6 * k + i * 6 - r - abs(sin(u * 40)) * 5 * k; for (let a = 0; a < 22; a++) { const v = a * 0.9 - t * 5, q = r * (0.45 + 0.55 * hash(a, i)); box(x + cos(v) * q, y + sin(v) * q, 1.5, 1.5, a % 3 ? '#8a5a34' : '#c89858'); }
  }
  if (B.storm) { ctx.fillStyle = 'rgba(214,146,78,0.16)'; ctx.fillRect(0, 0, W, H); for (let i = 0; i < W / 3; i++) { const v = 90 + hash(i, 1) * 120, x = W + 20 - ((t * v + hash(i, 2) * (W + 40)) % (W + 40)), y = hash(i, 3) * H + sin(t * 2 + i) * 3, w = 3 + hash(i, 4) * 9; ctx.fillStyle = i % 4 ? 'rgba(255,214,140,0.4)' : 'rgba(150,84,44,0.45)'; ctx.fillRect(round(x), round(y), round(w), 1); } }
  else for (let i = 0; i < W / 16; i++) { const x = W + 6 - ((t * (18 + hash(i, 5) * 22) + hash(i, 6) * W) % (W + 12)), y = hz - 2 + hash(i, 7) * (H - hz); ctx.fillStyle = 'rgba(255,224,160,0.45)'; ctx.fillRect(round(x), round(y), 3, 1); }
}
