// Slagfältet vid Cloud Castle i hög upplösning: kvällssol över ett hav av moln, slottet långt bort på sin egen molnö, en bit av en
// regnbåge och en luftballong. Används av molnkungens film (king-film.js) och strid (king-layer.js). Samma verktyg som i arena.js.
import { paint, pick, fbm, bay, hex, cl, lerp, hash, glow, canvas, smoke } from './arena.js';
const { sin, cos, PI, max, min, floor, ceil, round, abs, hypot, sqrt } = Math;
const SKY = ['#39409a', '#5a63c4', '#8a86dc', '#c49be0', '#f4b0c8', '#ffcfae', '#ffe9b8'].map(hex);
const BED = ['#c0a6de', '#d2b2e0', '#e6c4e2', '#f4d2de'].map(hex), PUFF = ['#6a68b8', '#8f88d2', '#bda6e2', '#e8c0dc', '#ffdcd2', '#fff2e2', '#ffffff'].map(hex), SEA = ['#6d6abc', '#8680cc', '#a493da', '#c4a8e2', '#e2bfe2', '#f8d6de', '#ffeee6'].map(hex), FAR = ['#a08ed4', '#bd9fdc', '#dcb2dc', '#f6c6d0', '#ffdcc8', '#ffeed4'].map(hex), FRONT = ['#4c4c9c', '#6a68b8', '#8f88d2', '#b8a6e4', '#dcc2ea'].map(hex);
const BOW = ['#ff5a5a', '#ff9a3c', '#ffe04a', '#5fdc7a', '#4ab8ff', '#5a6cff', '#b46cf0'].map(hex);

// En tuva moln i en bildbuffert. pal = färger från skugga till ljus, lit = hur ljus den är från början
function lump(im, x, y, rx, ry, pal, lit = 0) {
  const { width: W, height: H, data: d } = im, y0 = max(0, ceil(y - ry)), y1 = min(H - 1, floor(y + ry));
  for (let j = y0; j <= y1; j++) { const v = (j - y) / ry, w = sqrt(max(0, 1 - v * v)) * rx; for (let i = max(0, ceil(x - w)); i <= min(W - 1, floor(x + w)); i++) { const u = (i - x) / rx, p = pick(pal, 0.56 + lit - u * 0.26 - v * 0.42 - (u * u + v * v > 0.86 && v > -0.2 ? 0.1 : 0), i, j), q = (j * W + i) * 4; d[q] = p[0]; d[q + 1] = p[1]; d[q + 2] = p[2]; d[q + 3] = 255; } }
}
// Ett stackmoln: en bred kropp med små runda knoppar längs överkanten
function heap(im, x, y, r, s, pal, lit, flat) { const n = 7; for (let i = 0; i < n; i++) { const a = PI + (i + 0.5 + (hash(i, s) - 0.5) * 0.7) / n * PI, R = r * (0.26 + hash(i, s + 1) * 0.2) * (0.75 + 0.4 * sin(a - PI)); lump(im, x + cos(a) * r * 0.86, y + sin(a) * r * flat * 0.84, R, R * lerp(0.9, flat, 0.4), pal, lit + 0.05); } lump(im, x, y, r, r * flat, pal, lit); for (let i = 0; i < 1; i++) { const R = r * (0.26 + hash(i, s + 5) * 0.16); lump(im, x + (hash(i, s + 6) - 0.62) * r * 1.1, y - r * flat * (0.12 + hash(i, s + 7) * 0.4), R, R * lerp(0.8, flat, 0.5), pal, lit + 0.07); } }
// En rad stackmoln med bas på höjden y: små bakom, breda framför
function row(im, y, r, s, pal, lit = 0, flat = 0.8, dens = 1) { const W = im.width, n = ceil(W / (r * 1.25)) + 3; for (const [o, m, l] of [[-0.36, 0.8, 0.04], [0, 1, 0]]) for (let i = -1; i < n; i++) { const g = fbm(i * 0.23, s, s + 3, 2); if (g < 0.5 - dens * 0.32) continue; const R = r * m * (0.6 + hash(i, s) * 0.6) * (0.6 + g * 0.9); heap(im, (i + hash(i, s + 1) * 0.7 + (o ? 0.5 : 0)) * r * 1.25, y + r * o * flat * (0.5 + g), R, s + i * 3, pal, lit + l + (hash(i, s + 2) - 0.5) * 0.08, flat); } }

// Slottet: ljusa torn med blå spetstak, vimplar och tända fönster. x, y = mitten av foten, s = skala (1 = ungefär 80 pixlar högt)
export function castle(g, x, y, s, t = 0) {
  const R = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(round(x + a * s), round(y + b * s), max(1, round(w * s)), max(1, round(h * s))); };
  const wall = (a, h, w) => { R(a - w / 2, -h, w, h, '#a58fd0'); R(a - w / 2, -h, w * 0.7, h, '#e6c4de'); R(a - w / 2, -h, w * 0.34, h, '#fff0e4'); }, teeth = (a, h, w) => { for (let i = 0; i < 4; i++) R(a - w / 2 - 0.8 + i * (w + 0.4) / 3.6, -h - 2.2, (w + 1.6) / 7, 2.4, i > 2 ? '#a58fd0' : '#fff0e4'); };
  const roof = (a, h, w, l, c) => { for (let j = 0; j < l * s; j++) { const u = j / (l * s), q = Math.pow(u, 1.12) * w / 2 * s + 0.6, Y = round(y - h * s - l * s + j); g.fillStyle = c ? '#8a2f7a' : '#34409c'; g.fillRect(round(x + a * s - q), Y, round(q * 2), 1); g.fillStyle = c ? '#e0588a' : '#5f7ae8'; g.fillRect(round(x + a * s - q), Y, round(q * 1.05), 1); g.fillStyle = c ? '#ffa0b8' : '#a8bcff'; g.fillRect(round(x + a * s - q), Y, max(1, round(q * 0.35)), 1); } R(a - 0.4, -h - l - 6, 0.8, 7, '#5a4a90'); for (let i = 0; i < 6; i++) R(a + i, -h - l - 6 + sin(t * 4 - i * 0.8) * 0.5 * (i / 3), 1.1, 3.2 - i * 0.45, '#ffd84a'); };
  const win = (a, h, w = 1.6) => { R(a - w / 2, -h, w, 3, '#ffb84a'); R(a - w / 2, -h - 0.8, w, 1, '#fff2b0'); };
  wall(-22, 30, 9); roof(-22, 30, 12, 15, 1); win(-23, 22); wall(23, 26, 9); roof(23, 26, 12, 14, 1); win(22, 19); wall(0, 58, 12); teeth(0, 58, 12); roof(0, 60, 14, 22); win(-1, 50); win(-1, 40); wall(-11, 42, 9); roof(-11, 42, 12, 17); win(-12, 34); win(-12, 24); wall(12, 38, 9); roof(12, 38, 12, 16); win(11, 30);
  wall(0, 20, 38); for (let i = 0; i < 9; i++) R(-19.5 + i * 4.4, -22.4, 2.4, 2.6, i > 5 ? '#c4a4d8' : '#fff0e4'); R(-4.5, -13, 9, 13, '#6a4aa0'); R(-3.5, -14.5, 7, 2, '#6a4aa0'); R(-3.2, -12, 6.4, 12, '#ffb84a'); R(-0.4, -12, 0.8, 12, '#a85a3a'); win(-13, 12); win(12, 12);
}
// En luftballong långt borta
export function balloon(g, x, y, s) { const C = ['#ff6a6a', '#fff0dc', '#ff6a6a', '#ffc84a', '#ff6a6a']; for (let j = -10; j <= 13; j += 1 / s) { const w = j < 0 ? sqrt(max(0, 1 - (j / 10) ** 2)) * 10 : 10 - j * 0.56 - (j / 13) ** 3 * 0.6; for (let i = 0; i < 5; i++) { const a = -w + i * w * 0.4; g.fillStyle = C[i]; g.fillRect(round(x + a * s), round(y + j * s), max(1, ceil(w * 0.4 * s)), 1); } g.fillStyle = 'rgba(80,40,120,.28)'; g.fillRect(round(x + w * 0.35 * s), round(y + j * s), max(0, round(w * 0.65 * s)), 1); } g.fillStyle = '#6a4aa0'; g.fillRect(round(x - 2.6 * s), round(y + 13 * s), 1, max(1, round(4 * s))); g.fillRect(round(x + 2.2 * s), round(y + 13 * s), 1, max(1, round(4 * s))); g.fillStyle = '#a8683a'; g.fillRect(round(x - 3 * s), round(y + 17 * s), round(6 * s), max(1, round(4 * s))); }

// Regnbågen som egen bild: halvcirkel med radien R och bredden w. fade = hur stor del av fötterna som tonar bort. Visas bit för bit med drawBow.
export function rainbow(R, w, al = 1, fade = 0) { const c = paint(R * 2 + 2, R + 1, (x, y) => { const d = hypot(x - R, y - R), u = (R - d) / w; if (u < 0 || u > 1) return null; const f = u * 7, i = min(6, floor(f)), p = BOW[i], n = BOW[min(6, i + 1)], m = bay(x, y) < f - i - 0.45 ? n : p, a = al * min(1, u * 9, (1 - u) * 6) * cl(1.15 - (y / R) ** 3 * 0.5) * (fade ? cl((R - y) / (R * fade)) : 1); return [...m, floor(a * 8 + bay(x, y)) / 8 * 255]; }); c.R = R; return c; }
// u: 0..1 hur långt bågen har vuxit, från vänster till höger
export function drawBow(c, im, x, y, u, a = 1) { if (u <= 0 || a <= 0) return; const R = im.R; c.save(); if (u < 1) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, R * 1.1, PI, PI + PI * u); c.closePath(); c.clip(); } c.globalAlpha = a; c.drawImage(im, round(x - R), round(y - R)); c.restore(); }

// hor = horisontens höjd, k = skala (1 = 270 pixlar hög bild), o: { castle: x 0..1 eller null, cs: slottets skala, sun: x, bow: false utan regnbåge }
export function skyland(W, H, hor, k, o = {}) {
  const sx = W * (o.sun ?? 0.55), sy = hor - 15 * k, sr = 19 * k, X = W * (o.castle ?? 0.4);
  const c = paint(W, H, (x, y) => {
    const f = cl(y / hor), d = hypot(x - sx, y - sy) / sr; if (d < 1) return d < 0.8 ? [255, 252, 226] : [255, 240, 184];
    const e = fbm(x / (120 * k), y / (11 * k), 13, 3), band = cl((e - 0.52) * 5) * (0.35 + f * 0.6); let v = Math.pow(f, 1.25) * 0.9 + cl(1 - d / 7) * 0.24; if (band && bay(x, y) < band) v = min(1, v + 0.17);
    if (f < 0.42 && hash(x * 1.9 + y * 5.3, 3) > 0.9988) return [240, 236, 255]; return pick(SKY, v, x, y);
  });
  const g = c.getContext('2d'); glow(g, sx, sy, 120 * k, '255,214,150', 0.5);
  if (o.bow !== false) { const R = round(118 * k); drawBow(g, rainbow(R, 11 * k, 0.32), X + 34 * k, hor + 12 * k, 1); }
  let im = g.getImageData(0, 0, W, H);      // höga molntorn långt bort
  for (const [x, h, w, s] of [[0.03, 50, 46, 3], [0.2, 24, 40, 5], [0.67, 34, 44, 8], [0.84, 26, 50, 11], [0.99, 56, 46, 14]]) for (let i = 0; i < 26; i++) { const u = i / 25, a = (hash(i, s) - 0.5) * 2, R = (7 + hash(i, s + 2) * 9) * k * (0.6 + u * 0.6); lump(im, W * x + a * w * k * (0.35 + u * 0.75), hor + 4 * k - (1 - u) * h * k * (1 - a * a * 0.5), R, R * 0.86, FAR, 0.02 + (1 - u) * 0.06); }
  row(im, hor + 2 * k, 9 * k, 21, FAR, -0.02, 0.6); g.putImageData(im, 0, 0);
  if (o.castle !== null) { castle(g, X, hor - 9 * k, k * (o.cs || 0.95)); glow(g, X - 4 * k, hor - 36 * k, 50 * k, '255,220,170', 0.2); }
  balloon(g, W * (o.ball ?? 0.27), hor - 74 * k, 0.72 * k);
  im = g.getImageData(0, 0, W, H); if (o.castle !== null) { const q = k * (o.cs || 0.95); for (let i = 0; i < 22; i++) { const a = (i / 21 - 0.5) * 2, R = (8 + hash(i, 31) * 5) * q * (1.1 - abs(a) * 0.5); lump(im, X + a * 42 * q, hor - 6 * q + abs(a) * 7 * q + hash(i, 32) * 4 * q, R, R * 0.7, PUFF, 0.06); } }
  // molnhavet: rad för rad mot kameran, sedan den jämna molnbädden där striden står, och några mörkare tuvor längst fram
  const G = H * 0.8, n = 5; for (let i = 0; i < n; i++) { const z = i / n, y = lerp(hor + 7 * k, G - 3 * k, Math.pow(z, 1.15)); row(im, y, (10 + z * 24) * k, 40 + i * 9, SEA, 0.05 - z * 0.02, 0.56); }
  const d = im.data; for (let x = 0; x < W; x++) { const top = G - 13 * k + (fbm(x / (30 * k), 3, 71, 2) - 0.5) * 9 * k; for (let y = max(0, floor(top)); y < H; y++) { const z = (y - top) / (H - top), p = pick(SEA, 0.8 - z * 0.24 + (fbm(x / (70 * k), y / (16 * k), 77, 2) - 0.5) * 0.16, x, y), q = (y * W + x) * 4; d[q] = p[0]; d[q + 1] = p[1]; d[q + 2] = p[2]; } }
  for (let i = 0; i < 46; i++) { const z = (i + 0.5) / 46, R = (16 + z * 26) * k * (0.6 + hash(i, 81) * 0.7); lump(im, hash(i, 82) * W, G - 5 * k + z * (H - G + 4 * k), R, R * 0.15, BED, 0.2 - z * 0.42); }
  row(im, H + 5 * k, 26 * k, 93, FRONT, 0.02, 0.62, 0.72); g.putImageData(im, 0, 0); return c;
}
// Samma himmel när kungen blivit ett åskmoln: mörk och blå, med tunga moln överst
export function stormy(base, k) { const { width: W, height: H } = base, c = canvas(W, H), g = c.getContext('2d'); g.drawImage(base, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#6a6cae'; g.fillRect(0, 0, W, H); const q = g.createLinearGradient(0, 0, 0, H * 0.6); q.addColorStop(0, '#34366e'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; for (const [col, s, y, h] of [['#1c1e48', 5, -0.12, 0.44], ['#3a3c74', 9, -0.14, 0.34]]) g.drawImage(smoke(W, round(H * h), k * 1.4, col, s, 1), 0, round(H * y)); return c; }
// En remsa av lösa molntussar som driver förbi (används med drift). h = höjden
export function wisps(W, h, k, s, n = 7, far = false) { const c = canvas(W, h), g = c.getContext('2d'), im = g.createImageData(c.width, c.height); for (let i = 0; i < n; i++) { const x = (i + 0.2 + hash(i, s) * 0.6) * W / n, y = h * (0.35 + hash(i, s + 1) * 0.35), R = (4 + hash(i, s + 2) * 6) * k; for (const [a, b, m] of [[-1.5, 0.3, 0.55], [1.5, 0.34, 0.6], [-0.7, -0.15, 0.85], [0.75, 0, 0.8], [0, 0.18, 1]]) if (x + a * R - R > 0 && x + a * R + R < W) lump(im, x + a * R, y + b * R, R * m * 1.15, R * m * 0.72, far ? FAR : PUFF, 0.08); } g.putImageData(im, 0, 0); return c; }
