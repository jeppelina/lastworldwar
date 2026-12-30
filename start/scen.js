// Den gemensamma startsidans bilder, i samma stil och samma bildpunkter som titeln till The Last World War (intro.js): höjden är
// ungefär 128 punkter, skalan alltid ett heltal, och bokstäverna är pixlar. Kejsaren tornar upp sig bakom bergen och samlar in
// ljuset i sin stjärna. Barnens hjältar står på krönet och möter honom.
//   buhne(rot, scen)  håller canvasen, storleken och bildslingan. scen: { bygg(W, H), rita(g, f, st, t), sken(ctx, st, t) }
//   kejsaren({ hjaltar, vald })  startsidan       lucka(canvas, sort)  bilden på en av de två dörrarna
//   musiktitel({ hjaltar })      musikspelets egen titel (stad/main.js)
import { G, ramp as R } from '../pixel.js';
import { Sharp } from '../sharp.js';
import { DUSK, sky, ridge, fill, bay, fbm, mod, drawEmperor, drawFarTower, spark, halo, glow, cloud, disc, box, hash, ease, clamp, lerp } from '../intro.js';

const { sin, cos, PI, max, min, round, floor, ceil, sqrt } = Math, KLAR = { outline: false, edge: false };

// ---------- Pixelbokstäver ----------
const F = {
  A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.', C: '.#####....#....#....#....#.....####', D: '####.#...##...##...##...##...#####.', E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....',
  H: '#...##...##...#######...##...##...#', I: '###...#....#....#....#....#...###..', J: '..###...#....#....#.#..#.#..#..##..', K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
  M: '#...###.###.#.##.#.##...##...##...#', N: '#...###..###..##.#.##..###..###...#', O: '.###.#...##...##...##...##...#.###.', P: '####.#...##...#####.#....#....#....', R: '####.#...##...#####.#.#..#..#.#...#',
  S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..', U: '#...##...##...##...##...##...#.###.', V: '#...##...##...##...##...#.#.#...#..', W: '#...##...##...##.#.##.#.###.###...#',
  Y: '#...##...#.#.#...#....#....#....#..', '?': '.###.#...#....#...#...#.........#..', 'Ö': '#...#......###.#...##...##...#.###.', 'Ä': '#...#......###.#...#######...##...#', ' ': '',
};
const BRED = (c) => (c === 'I' ? 4 : c === ' ' ? 4 : 6), vidd = (s) => [...s].reduce((n, c) => n + BRED(c), -1);
// En rad i metall: mörk skugga, ljus överkant, mörk underkant och ett blänk som sveper förbi. c = storlek på varje ruta.
export function rad(g, s, cx, y, c, t, rp, o = {}) {
  const x0 = round(cx - vidd(s) * c / 2), svep = mod(t * 26, 300) - 40;
  for (const pass of [0, 1]) {
    g.begin(); let x = x0;
    [...s].forEach((b, k) => { const ring = b === 'Å', rows = ring ? '..#...#.#...#..' + F.A : F[b] || '', bob = o.still ? 0 : round(sin(t * 1.6 - k * 0.5)); for (let i = 0; i < rows.length; i++) if (rows[i] === '#') { const jj = floor(i / 5), px = x + (i % 5) * c, py = y + (jj - (ring ? 3 : 0)) * c + bob; if (!pass) g.rect(px + 1, py + (c > 2 ? 2 : 1), c, c, R('#17122e'), 0); else g.rect(px, py, c, c, rp, Math.abs(px - x0 + jj * c * 0.7 - svep) < 5 ? 5 : jj < 2 ? 4 : jj > (ring ? 7 : 4) ? 2 : 3); } x += BRED(b) * c; });
    g.end(pass ? {} : { outline: true, edge: false });
  }
}
const GULD = R('#f2b632'), ROSA = R('#ff5fa2'), SPARK = R('#ffd84a');

// ---------- Scenytan ----------
// Två lager: g har en punkt per bildpunkt (himmel, kejsaren, mark), f är tre gånger så fin (hjältarna), som i striderna.
export function buhne(rot, scen) {
  const a = document.createElement('canvas'), b = document.createElement('canvas'), ca = a.getContext('2d'), cb = b.getContext('2d'); a.className = b.className = 'lager'; rot.prepend(a, b);
  let W = 0, H = 0, s = 1, g, f, st = null, lw = 0, lh = 0, t0 = performance.now();
  const matt = () => {
    const w = rot.clientWidth, h = rot.clientHeight; if (!w || !h) return false; if (w === lw && h === lh && st) return true; lw = w; lh = h;
    s = max(1, h > w ? floor(w / 124) : round(h / 128)); if (h <= w && h / s < 114 && s > 1) s--; W = ceil(w / s) + 1; H = ceil(h / s) + 1; a.width = W; a.height = H; b.width = W * 3; b.height = H * 3;
    for (const c of [a, b]) { c.style.width = W * s + 'px'; c.style.height = H * s + 'px'; } rot.style.setProperty('--px', s + 'px'); g = new G(W, H); f = new Sharp(W, H, 3); st = scen.bygg(W, H); if (scen.matt) scen.matt(s, st); return true;
  };
  const rita = () => { if (document.hidden || !matt()) return; const t = (performance.now() - t0) / 1000; g.clear(); f.clear(); scen.rita(g, f, st, t); g.paint(ca); if (scen.sken) scen.sken(ca, st, t); f.paint(cb); if (scen.ljus) scen.ljus(cb, st, t); };
  const id = setInterval(rita, 80); rita();
  return { om() { st = null; rita(); }, rita, get s() { return s; }, stop() { clearInterval(id); a.remove(); b.remove(); } };
}
const over = (g, lag) => { for (let i = 0; i < lag.R.length; i++) if (lag.R[i] >= 0) { g.R[i] = lag.R[i]; g.L[i] = lag.L[i]; } };
const HX = { 1: [0.36], 2: [0.24, 0.46], 3: [0.16, 0.35, 0.54] }, HX2 = { 1: [0.5], 2: [0.32, 0.68], 3: [0.2, 0.5, 0.8] };

// ---------- Startsidan: kejsaren över landet ----------
const STORM = { sky: ['#05040f', '#0c0a26', '#1c1240', '#3a1a52', '#6e2648', '#b8432f', '#f08a3c'], m1: '#1a1236', m1lit: '#2c1c4c', haze: '#6a2844', m2: '#120d28', haze2: '#3a1836', h: '#0d0a20', hr: '#3a2748', fg: '#07060f', fgr: '#6a4038' };
export function kejsaren({ antal = () => 3, vald = () => 0, hjalte = () => {}, matt, rubrik = () => true }) {
  return {
    matt,
    bygg(W, H) {
      const bg = new G(W, H), fr = new G(W, H), hog = H > W, ny = !rubrik(), hy = round(H * (hog ? (ny ? 0.3 : 0.42) : 0.64)), ex = round(W * (hog ? 0.56 : 0.83)), ek = 0.9, ky = round(H * (hog ? (ny ? 0.47 : 0.6) : 0.665));      // ny = en spelare skapas: då täcker rutan den nedre delen
      bg.begin(); sky(bg, W, 0, hy + 4, STORM.sky, 16); disc(bg, ex - 6, hy + 2, 60, 12, '#ffb45c', 0.35); disc(bg, ex - 6, hy + 2, 36, 7, '#ffd08a', 0.6); bg.end(KLAR);
      fr.begin();
      const m1 = ridge(W, hy + 2, 20, 40, 11, 3, true); fill(fr, W, m1, hy + 6, STORM.m1, { haze: STORM.haze, hazeH: 9, lit: STORM.m1lit, sd: 6 });
      const m2 = ridge(W, hy + 4, 8, 26, 23); fill(fr, W, m2, H, STORM.m2, { rim: '#2a1a3c' });
      for (let i = 0; i < W / 7; i++) { const x = floor(hash(i, 71) * W), y = round(m2[x]) + 1, h = 3 + floor(hash(i, 72) * 6); box(fr, x, y - h, 1, h, '#0c0920'); if (h > 5) { fr.set(x - 1, y - h + 1, R('#0c0920'), 3); fr.set(x + 1, y - h + 2, R('#0c0920'), 3); } }      // döda träd
      for (let i = 0; i < 16; i++) { let x = ex - 60 + hash(i, 61) * 84, y = hy + 8 + hash(i, 62) * 9; for (let j = 0, n = 3 + floor(hash(i, 64) * 6); j < n; j++) { fr.set(round(x), round(y), R(j < n - 2 ? '#ff6a2a' : '#8a2a24'), 3); x += hash(i, 63) < 0.5 ? -1 : 1; if (hash(i * 9 + j, 65) < 0.5) y++; } }      // marken har spruckit
      const h2 = ridge(W, hy + 13, 5, 55, 37); fill(fr, W, h2, H, STORM.h, { rim: STORM.hr });
      const kr = new Float32Array(W); for (let x = 0; x < W; x++) { const u = x / W; kr[x] = ky + (hog ? sin(u * PI) * -3 : max(0, u - 0.6) ** 2 * 90 - 0) + (fbm(x / 9, 81, 2) - 0.5) * (u < 0.62 && !hog ? 0.9 : 2); }
      fill(fr, W, kr, H, STORM.fg, { rim: STORM.fgr }); for (let x = 0; x < W; x++) if (hash(x, 83) < 0.3) fr.set(x, round(kr[x]) - 1, R(STORM.fgr), 2);
      fr.end(KLAR); const n = antal();
      return { bg, fr, W, H, hy, ex, ek, ky, kr, hog, platser: ((hog ? HX2 : HX)[n] || []).map((u) => { const x = round(u * W); return [x, round(kr[x]) + 1]; }), k: hog ? 0.66 : 0.74 };
    },
    rita(g, f, st, t) {
      const { W, H, hy, ex, ek } = st; g.R.set(st.bg.R); g.L.set(st.bg.L); st.blixt = mod(t, 9.4) < 0.12 || (mod(t, 9.4) > 0.24 && mod(t, 9.4) < 0.34);
      g.begin(); for (let i = 0; i < 40; i++) { const x = floor(hash(i, 1) * W), y = floor(hash(i, 2) ** 1.4 * hy * 0.6), tw = sin(t * (0.8 + hash(i, 3) * 2) + i * 1.7); if (tw > -0.2) g.set(x, y, R('#ffffff'), tw > 0.6 ? 4 : 1); }
      // Ovädret kretsar kring honom: mörka moln med glöd undertill
      for (let j = 0; j < 7; j++) cloud(g, mod(hash(j, 7) * (W + 110) + t * (1 + j * 0.5), W + 110) - 55, round(hy * (0.16 + 0.1 * j)), 34 + j * 9, 4 + j, st.blixt ? ['#d8c8ff', '#6a5a9a', '#4a3a78'] : ['#2c1f4c', '#1a1236', j > 3 ? '#7a2c3c' : '#3a1c46'], j);
      g.end(KLAR);
      const m = 0.55 + 0.45 * sin(t * 0.45); g.push(ex, hy + (rubrik() ? (st.hog ? 40 : 56) : st.hog ? 30 : 43), 0, ek); drawEmperor(g, t * 0.8, { sil: true, menace: m }); g.pop(); st.skarva = g.anchor.shard; st.ogon = g.anchor.eyes;
      over(g, st.fr);
      // Ljuset sugs ur landet, upp till stjärnan i hans hand
      const S = st.skarva || [ex - 40, hy - 40]; g.begin();
      for (let i = 0; i < 44; i++) { const v = mod(t * (0.1 + hash(i, 1) * 0.1) + hash(i, 2), 1), x0 = hash(i, 3) * W * 0.95, y0 = hy + 4 + hash(i, 4) * 18, e = v * v * (2.2 - 1.2 * v), x = lerp(x0, S[0], e) + sin(v * 9 + i) * 5 * (1 - v), y = lerp(y0, S[1], e) - sin(v * PI) * 12; if (v > 0.04) spark(g, x, y, i % 9 === 0 && v < 0.8 ? 1 : 0, i % 5 === 0 ? ROSA : SPARK); }
      for (let i = 0; i < 26; i++) { const y = H * 0.8 - mod(hash(i, 22) * H + t * (4 + hash(i, 21) * 6), H * 0.8), x = mod(hash(i, 23) * W + sin(t * 0.7 + i) * 6 - t * 2, W); g.set(floor(x), floor(y), R('#ff7a2a'), sin(t * 3 + i) > 0 ? 4 : 2); }      // glöd i luften
      g.end(KLAR);
      if (rubrik()) { const cx = st.hog ? round(W / 2) : max(56, round(W * 0.33)), y = st.hog ? 19 : 4; rad(g, 'KEJSARENS', cx, y, 2, t, GULD); rad(g, 'ÅTERKOMST', cx, y + 20, 2, t, GULD); }
      st.platser.forEach(([x, y], i) => { const v = i === vald(); f.push(x - 38.5 * st.k, y - 63 * st.k, 0, st.k); hjalte(f, i, t, v); f.pop(); });
    },
    sken(c, st, t) {
      if (st.blixt) { c.fillStyle = 'rgba(200,180,255,.13)'; c.fillRect(0, 0, st.W, st.hy + 10); }
      if (st.skarva) { glow(c, st.skarva[0], st.skarva[1], 26 + sin(t * 2) * 2, '255,190,90', 0.13); glow(c, st.skarva[0], st.skarva[1], 9, '255,230,160', 0.3); }
      if (st.ogon) glow(c, st.ogon[0], st.ogon[1], 11 + sin(t * 1.3) * 2, '255,90,40', 0.22);
      const p = st.platser[vald()]; if (p) { c.globalCompositeOperation = 'lighter'; for (const [w, a] of [[17, 0.1], [12, 0.16], [7, 0.22]]) { c.fillStyle = `rgba(255,190,90,${a})`; c.fillRect(p[0] - w, p[1] - 1, w * 2, 2); } c.globalCompositeOperation = 'source-over'; }
    },
    // Motljus: hjältarna är mörka på sidan bort från kejsaren. Den som är vald får mest ljus.
    ljus(c, st) { motljus(c, st.platser.map(([x, y], i) => [x, y, !rubrik() ? 0 : i === vald() ? 0.3 : 0.62]), st.k); },
  };
}
function motljus(c, lista, k) {
  c.globalCompositeOperation = 'source-atop';
  const mellan = lista.length > 1 ? (lista[1][0] - lista[0][0]) / 2 : 40;
  for (const [x, y, d] of lista) { const w = 30 * k, l = c.createLinearGradient((x - w * 0.7) * 3, 0, (x + w * 0.75) * 3, 0); l.addColorStop(0, `rgba(10,6,28,${d && min(0.95, d + 0.3)})`); l.addColorStop(0.65, `rgba(16,8,34,${d})`); l.addColorStop(1, `rgba(255,150,70,${0.34 - d * 0.2})`); c.fillStyle = l; c.fillRect((x - mellan) * 3, (y - 88 * k) * 3, mellan * 6, 94 * k * 3); }
  c.globalCompositeOperation = 'source-over';
}

// ---------- Dörrarna ----------
const NATT = ['#05040f', '#100a2c', '#2a1050', '#5c1a62', '#a82a6a'];
function skyline(g, W, bas, hojd, seed, col, fonster, t, rim) {
  let x = -3, i = 0; while (x < W) { const w = 5 + floor(hash(i, seed) * 9), h = round(hojd * (0.45 + 0.55 * hash(i, seed + 1))), y = bas - h; box(g, x, y, w, h + 1, col); if (rim) box(g, x, y, w, 1, rim); if (hash(i, seed + 2) < 0.3) box(g, x + (w >> 1), y - 4, 1, 4, col);
    if (fonster) for (let yy = y + 3; yy < bas - 2; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (hash(xx * 13 + yy, seed + 3) < 0.13) g.set(xx, yy, R(hash(xx, yy) < 0.4 ? '#ff5fa2' : fonster), 3); x += w + (hash(i, seed + 4) < 0.25 ? 2 : 0); i++; }
}
// Stormtornet med notvirveln: toner dras in från staden till ögat högst upp.
function stormtorn(g, x, y, k, t) { const c = R('#0a0718'); g.push(x, y, 0, k); g.begin(); g.poly([[-9, 2], [9, 2], [5, -30], [-5, -30]], c, 3); g.poly([[-8, -30], [8, -30], [10, -36], [-10, -36]], c, 3); g.poly([[-10, -36], [-12, -47], [-5, -37]], c, 3); g.poly([[10, -36], [12, -47], [5, -37]], c, 3); g.poly([[-2, -36], [0, -52], [2, -36]], c, 3); g.end(KLAR); g.pop(); return [x, y - 40 * k]; }
export function lucka(cv, sort, s) {
  const w = cv.clientWidth, h = cv.clientHeight, W = max(40, ceil(w / s)), H = max(20, ceil(h / s)), g = new G(W, H), bg = new G(W, H), c = cv.getContext('2d'); cv.width = W; cv.height = H; const smal = W < 62;
  bg.begin();
  if (sort === 'ord') { sky(bg, W, 0, H, DUSK.sky, 10); const m = ridge(W, H * 0.86, 9, 30, 5, 3, true); fill(bg, W, m, H, '#3b2b64', { lit: '#5a3f7a', sd: 5 }); drawFarTowerAt(bg, round(W * 0.87), H - 4, H / 38); const k = ridge(W, H - 2, 3, 30, 9); fill(bg, W, k, H, '#110e28', { rim: '#5a4476' }); }
  else { sky(bg, W, 0, H, NATT, 10); skyline(bg, W, H, H * 0.62, 3, '#2a1248', null, 0); }
  bg.end(KLAR);
  return (t) => {
    g.clear(); g.R.set(bg.R); g.L.set(bg.L); let topp = null;
    if (sort !== 'ord') { topp = stormtorn(g, round(W * 0.87), H, H / 62, t); g.begin(); skyline(g, W, H, H * 0.34, 9, '#0b0819', '#ffc65a', t, '#4a1a58'); for (let i = 0; i < 9; i++) { const v = mod(t * 0.16 + i / 9, 1), x = lerp(hash(i, 3) * W * 0.8, topp[0], v * v), y = lerp(H - 6, topp[1], v) - sin(v * PI) * 5; if (v > 0.06 && v < 0.94) ton(g, x, y, i % 2 ? '#ff6aa8' : '#4ff0ff'); } g.end(KLAR); }
    else { g.begin(); for (let i = 0; i < 9; i++) { const y = H - mod(hash(i, 22) * H + t * (2 + hash(i, 21) * 3), H), x = hash(i, 23) * W; spark(g, x, y, sin(t * 2 + i) > 0.5 && i % 3 === 0 ? 1 : 0); } g.end(KLAR); }
    const cx = round(W * 0.42), y = 3; if (sort === 'ord') { rad(g, 'THE LAST', cx, y, 1, t, GULD, { still: true }); rad(g, 'WORLD WAR', cx, y + 10, 1, t + 1, GULD, { still: true }); } else { rad(g, 'MUSIKEN', cx, y, 1, t, ROSA, { still: true }); rad(g, 'STYR ALLT', cx, y + 10, 1, t + 1, ROSA, { still: true }); }
    g.paint(c); if (topp) glow(c, topp[0], topp[1], 6 + sin(t * 3), '255,70,150', 0.25); else glow(c, round(W * 0.87), H - 4 - 32 * H / 38, 5 + sin(t * 2), '255,60,40', 0.22);
  };
}
function drawFarTowerAt(g, x, y, k) { g.push(x, y, 0, k); drawFarTower(g, R('#181230')); g.pop(); }
const ton = (g, x, y, col) => { x = round(x); y = round(y); const c = R(col); for (const [i, j] of [[0, 0], [-1, 0], [0, -1], [-1, -1], [1, -1], [1, -2], [1, -3], [1, -4], [2, -4], [3, -3]]) g.set(x + i, y + j, c, j < 0 && i < 1 ? 4 : 3); };

// ---------- Musikspelets titel: taket över den döda staden, där kejsaren suger åt sig musiken ----------
export function musiktitel({ hjaltar, rita }) {
  return {
    bygg(W, H) {
      const bg = new G(W, H), fr = new G(W, H), hog = H > W, hy = round(H * (hog ? 0.56 : 0.66)), tx = round(W * (hog ? 0.6 : 0.83)), ky = round(H * (hog ? 0.72 : 0.74));
      bg.begin(); sky(bg, W, 0, hy + 6, NATT.concat('#ff7a5c'), 14); disc(bg, tx, hy + 4, 60, 13, '#ff8a6a', 0.35); disc(bg, tx, hy + 4, 34, 8, '#ffc08a', 0.5); skyline(bg, W, hy + 6, 34, 3, '#3a1650', null, 0, '#6a2464'); bg.end(KLAR);
      fr.begin(); skyline(fr, W, hy + 14, 26, 9, '#160d2c', '#c87a3a', 0, '#4a1c56'); box(fr, 0, hy + 14, W, H, '#0e0920'); skyline(fr, W, hy + 24, 16, 17, '#0c0819', null, 0, '#2c1840');
      const kant = round(W * (hog ? 1 : 0.68)); box(fr, 0, ky, kant, H - ky, '#07060f'); box(fr, 0, ky, kant, 1, '#8a3a6a'); box(fr, 0, ky + 3, kant, 1, '#1e1430'); for (let x = 5; x < kant - 3; x += 13) box(fr, x, ky + 1, 1, 2, '#2c1c3c');      // taket de står på
      if (!hog) { box(fr, 4, ky - 15, 11, 15, '#0b0818'); box(fr, 4, ky - 15, 11, 1, '#4a2450'); box(fr, 9, ky - 24, 1, 9, '#0b0818'); box(fr, 6, ky - 22, 7, 1, '#0b0818'); box(fr, 7, ky - 19, 5, 1, '#0b0818'); }
      fr.end(KLAR); const n = hjaltar.length, bas = hog ? { 1: [0.42], 2: [0.27, 0.66], 3: [0.17, 0.48, 0.79] } : { 1: [0.36], 2: [0.27, 0.49], 3: [0.21, 0.38, 0.55] };
      return { bg, fr, W, H, hy, tx, ky, hog, platser: bas[n].map((u) => [round(u * W), ky + 1]), k: hog ? 0.6 : 0.72 };
    },
    rita(g, f, st, t) {
      const { W, H, hy, tx } = st; g.R.set(st.bg.R); g.L.set(st.bg.L); st.slag = (t * 1.4) % 1;
      g.begin(); for (let i = 0; i < 46; i++) { const x = floor(hash(i, 1) * W), y = floor(hash(i, 2) ** 1.4 * hy * 0.7), tw = sin(t * (0.8 + hash(i, 3) * 2) + i * 1.7); if (tw > -0.4) g.set(x, y, R('#ffffff'), tw > 0.5 ? 4 : 1); } for (let j = 0; j < 4; j++) cloud(g, mod(hash(j, 7) * (W + 90) + t * (1.2 + j * 0.6), W + 90) - 45, round(hy * (0.5 + 0.09 * j)), 34 + j * 12, 4 + j, ['#3a1c5a', '#220f40', '#8a2c5c'], j); g.end(KLAR);
      stormtorn(g, round(W * (st.hog ? 0.16 : 0.1)), hy + 8, 0.8, t);
      g.push(tx, hy + (st.hog ? 34 : 54), 0, 0.92); drawEmperor(g, t * 0.8, { sil: true, menace: 0.6 + 0.4 * sin(t * 0.45) }); g.pop(); const topp = st.topp = g.anchor.shard || [tx - 36, hy - 40]; st.ogon = g.anchor.eyes; over(g, st.fr);
      // Musiken virvlar upp ur staden och in i stjärnan i hans hand
      g.begin(); for (let i = 0; i < 34; i++) { const v = mod(t * (0.07 + hash(i, 1) * 0.05) + hash(i, 2), 1), r = (1 - v) * (W * 0.5), a = v * 7 + i * 1.9, x = topp[0] + cos(a) * r * 0.9 - (1 - v) * W * 0.12, y = lerp(hy + 14, topp[1], ease(v)) + sin(a) * r * 0.12; if (v < 0.05 || v > 0.97) continue; const col = ['#ffd84a', '#ff6aa8', '#4ff0ff', '#c08aff'][i % 4]; if (i % 3 && v < 0.86) ton(g, x, y, col); else g.set(round(x), round(y), R(col), 4); } g.end(KLAR);
      const cx = st.hog ? round(W / 2) : max(54, round(W * 0.36 - 9)), y = st.hog ? 24 : 4;
      rad(g, 'MUSIKEN', cx, y, 2, t, ROSA); rad(g, 'STYR ALLT', cx, y + 17, 2, t, ROSA); rad(g, 'MUSIKENS SISTA CHANS', W / 2, st.ky + (st.hog ? 12 : 7), 1, t, GULD, { still: true });
      st.platser.forEach(([x, y], i) => { f.push(x - 38.5 * st.k, y - 63 * st.k, 0, st.k); rita(f, hjaltar[i], t + i * 0.4, i); f.pop(); });
    },
    sken(c, st, t) { const p = st.topp; glow(c, p[0], p[1], 24 + sin(t * 1.3) * 3, '255,40,130', 0.13); glow(c, p[0], p[1], 8, '255,200,220', 0.3); if (st.ogon) glow(c, st.ogon[0], st.ogon[1], 11 + sin(t * 1.7) * 2, '255,70,60', 0.22); },
    ljus(c, st) { motljus(c, st.platser.map(([x, y], i) => [x, y, hjaltar[i].jag ? 0.3 : 0.7]), st.k); },
  };
}
