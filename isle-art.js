// Utseendet i The Broken Islands (värld 7): gamla fiender som skuggor, och gamla bakgrunder som öar i en mörk violett rymd.
import { ramp, RAMPS } from './pixel.js';

// ---------- skuggorna ----------
// Figurens former är desamma. Färgerna byts mot en mörk violett skala efter ljusstyrka, och små ljusa delar (ögon, tänder) glöder.
const DARK = ['#1d1438', '#2b1e52', '#3c2a70', '#523b92', '#6f55b4', '#8d74d2'].map((h) => ramp(h)), GLOW = ramp('#38dcff'), MAP = new Map();
const lum = (rp) => { const c = RAMPS[rp][3]; return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; };
const dark = (rp) => { let v = MAP.get(rp); if (v === undefined) { v = DARK[Math.min(5, Math.floor(lum(rp) * 6))]; MAP.set(rp, v); } return v; };
function shadeOn(g) {
  const end = g.end, put = g.put, W = g.W || g.w;
  g.end = function (o) {
    if (g.bx1 >= 0) {
      const { r } = g, x0 = Math.max(0, g.bx0), x1 = Math.min(W - 1, g.bx1), y0 = Math.max(0, g.by0), y1 = Math.min((g.H || g.h) - 1, g.by1), n = new Map(), S = g.S || 1;
      for (let y = y0; y <= y1; y++) for (let i = y * W + x0, e = y * W + x1; i <= e; i++) if (r[i] >= 0) n.set(r[i], (n.get(r[i]) || 0) + 1);
      const to = new Map(); for (const [rp, c] of n) to.set(rp, lum(rp) > 0.8 && c < 70 * S * S * Math.max(1, g.t.k) ? GLOW : dark(rp));
      for (let y = y0; y <= y1; y++) for (let i = y * W + x0, e = y * W + x1; i <= e; i++) if (r[i] >= 0) r[i] = to.get(r[i]);
    }
    return end.call(g, o);
  };
  g.put = (x, y, rp, lv, free) => put.call(g, x, y, dark(rp), lv, free);
  return () => { delete g.end; delete g.put; };
}
const DEFS = new Map();
export function shadowOf(def) {
  if (!DEFS.has(def.id)) DEFS.set(def.id, { ...def, name: 'Shadow ' + def.name.replace(/^The /, ''), draw(g, t, p) { const off = shadeOn(g); try { def.draw(g, t, p); } finally { off(); } } });
  return DEFS.get(def.id);
}

// ---------- bakgrunden ----------
// ctx: bakgrundens canvas i låg upplösning, redan målad med öns värld. gloom 1 = alla öns ord är fångna, 0 = alla är fria (färgen är tillbaka).
export function paintGloom(ctx, W, H, groundY, seed = 0, gloom = 1) {
  let s = seed * 7919 + 13; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const k = 0.35 + 0.65 * gloom, hz = Math.round(groundY * 0.8);
  ctx.save();
  // Färgen dras ur marken, och himlen blir violett rymd.
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.75 * gloom; ctx.fillStyle = '#6a6478'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 1; let gr = ctx.createLinearGradient(0, 0, 0, H);
  const mix = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u)), col = (c, u) => `rgb(${mix([255, 255, 255], c, u).join(',')})`;
  gr.addColorStop(0, col([44, 26, 96], k)); gr.addColorStop(0.55, col([120, 84, 176], k)); gr.addColorStop(1, col([138, 112, 190], k * 0.8)); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  for (let i = 0, n = Math.round(W * hz / 420); i < n; i++) { const x = Math.floor(rnd() * W), y = Math.floor(rnd() * hz * 0.75); ctx.fillStyle = rnd() < 0.3 ? '#ffffff' : '#a894e8'; ctx.globalAlpha = 0.4 + rnd() * 0.5; ctx.fillRect(x, y, 1, 1); }
  // Bitar av marken som har lossnat: små öar med grönt, sand, is och glöd på toppen.
  const TOP = ['#5a9a5c', '#d8b070', '#a8d8f0', '#e07848', '#7a9a6a', '#e8d8f4'];
  for (let i = 0; i < 4; i++) {
    const w = 12 + Math.floor(rnd() * 18), x = Math.round((i + 0.2 + rnd() * 0.6) * W / 4 - w / 2), y = Math.round(10 + rnd() * hz * 0.4), far = 0.45 + rnd() * 0.35, h = Math.round(w * 0.55);
    for (let j = 0; j < h; j++) { const u = 1 - (j / h) ** 1.4, ww = Math.max(1, Math.round(w * u + (rnd() - 0.5) * 2)), xx = Math.round(x + (w - ww) / 2); ctx.globalAlpha = far; ctx.fillStyle = j < 2 ? TOP[(i + seed) % 6] : j < 3 ? '#1c1238' : (j + i) % 3 ? '#4a3a78' : '#382a62'; ctx.fillRect(xx, y + j, ww, 1); if (j > 2) { ctx.fillStyle = '#6a58a4'; ctx.fillRect(xx, y + j, 1, 1); } }
  }
  // Öns kant: marken är avbruten i båda hörnen och svävar fritt.
  ctx.globalAlpha = 1; let e0 = W * 0.05, e1 = W * 0.05;
  for (let y = groundY + 3; y < H; y++) { e0 += rnd() * 2.1; e1 += rnd() * 2.1; ctx.fillStyle = '#150c2c'; ctx.fillRect(0, y, Math.round(e0), 1); ctx.fillRect(W - Math.round(e1), y, Math.round(e1), 1); ctx.fillStyle = '#7a62c0'; ctx.fillRect(Math.round(e0), y, 1, 1); ctx.fillRect(W - Math.round(e1) - 1, y, 1, 1); }
  ctx.restore();
}
