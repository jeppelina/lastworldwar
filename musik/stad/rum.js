// Ritbordet som värld 3 till 5 delar: en bakgrund som målas en gång per strid (en bildpunkt per spelpunkt), och listor med
// det som ska röra sig. Svaret passar cityAmbient i stad.js (lampor, rök, eldar, skyltar, ögon). out.liv är en lista av
// funktioner (ctx, t, P) för det som är världens eget. P är taktens slag (0 till 1) under en taktuppgift, annars null.
import { G } from '../../pixel.js';
import { cityAmbient, hash, mix, bay, noise } from './stad.js';
const { max, min, floor, round, sqrt } = Math;

export function bord(W, H, gy, M, kind, seed) {
  const k = H / 108, hz = gy - round(9 + 3 * k), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), g = new G(W, H), out = { cv, lamps: [], smoke: [], fires: [], neon: [], eyes: [], liv: [], M, kind, hz, k, inne: true };
  let n = seed * 71 + kind.length * 13; const rnd = () => hash(++n, seed, 4), rr = (a, b) => a + (b - a) * rnd();
  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h))); };
  const flush = () => { const t = document.createElement('canvas'); t.width = W; t.height = H; g.paint(t.getContext('2d')); c.drawImage(t, 0, 0); g.clear(); };
  // Rastrad toning uppifrån och ner genom färgerna i cols.
  const grad = (y0, y1, cols) => { for (let y = max(0, round(y0)); y < min(H, y1); y++) { const f = min(0.999, (y - y0) / (y1 - y0)) * (cols.length - 1), i = floor(f), q = (f - i) * 6; for (let x = 0; x < W; x++) box(x, y, 1, 1, mix(cols[i], cols[i + 1], (floor(q) + (q - floor(q) > bay(x, y) ? 1 : 0)) / 6)); } };
  const skiva = (x, y, r, col, a = 1) => { c.globalAlpha = a; for (let j = -r; j <= r; j++) { const w = sqrt(r * r - j * j); box(x - w, y + j, w * 2, 1, col); } c.globalAlpha = 1; };
  // Ett sken i rutmönster runt en punkt, till exempel runt en lampa på väggen.
  const sken = (x, y, r, col, s = 0.6) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = sqrt(i * i + j * j) / r, X = round(x + i), Y = round(y + j); if (d < 1 && Y < hz + 14 && (1 - d) * s > bay(X & 255, Y & 255)) box(X, Y, 1, 1, col); } };
  return { c, g, k, hz, cv, out, box, flush, rnd, rr, grad, skiva, sken };
}
export function rumAmbient(ctx, B, W, H, gy, t, P = null, takt = 0) { cityAmbient(ctx, B, W, H, gy, t, P); for (const f of B.liv) f(ctx, t, P, takt); ctx.globalAlpha = 1; }
export const pix = (ctx) => (x, y, w, h, col, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h))); ctx.globalAlpha = 1; };
export { hash, mix, bay, noise };
