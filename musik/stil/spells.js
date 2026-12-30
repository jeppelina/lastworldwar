// Krafterna: det som instrumentet spelar fram. Helt skilda från instrumentet, så att alla går att para ihop.
//   Instrumentet bestämmer hur det börjar (anslaget, var kraften lämnar instrumentet) och steget hur stor kraften blir.
//   Kraften bestämmer hur den tar sig fram: som stråle, blixt från himlen, väder, genom marken, i tankarna och så vidare.
// Varje kraft har ett RIFF (snabbt och litet, vanligt rätt svar) och ett SOLO (stort, superattacken efter flera rätt i rad).
// Varje instrument har en kraft som passar extra bra (FAVORIT): den blir större och får stjärnor. Den är till för att upptäckas.
import { ramp as R } from '../../pixel.js';
import { TIERS } from './arsenal.js';

const C = { white: R('#ffffff'), black: R('#15131f'), void: R('#120c22'), stone: R('#7d7488'), stone2: R('#57506a'), cloud: R('#4a4668'), cloud2: R('#6b6790'), hot: R('#ffc81e'), lava: R('#f04a00'), snow: R('#dff4ff'), ice: R('#5cc4f0'), chrome: R('#b9c8da') };
const { sin, cos, PI, floor, abs, min, max, sqrt, atan2 } = Math, FLAT = { outline: false, edge: false };
const lerp = (a, b, u) => a + (b - a) * u, cl = (v) => max(0, min(1, v)), seg = (q, a, b) => cl((q - a) / (b - a)), ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2), bump = (u) => sin(cl(u) * PI);
const hash = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };

// till: hur många fiender kraften träffar (som cleave och aoe i det engelska spelets WEAPON_RULES).
export const SPELLS = [
  { id: 'strale', name: 'Stråle', hex: null, riff: { name: 'Strängstrålen', dur: 0.95, till: 'en' }, solo: { name: 'Stjärnstrålen', dur: 2.2, till: 'en, hårdast av alla' } },
  { id: 'blixt', name: 'Blixt', hex: '#f0c800', riff: { name: 'Gnistan', dur: 0.8, till: 'en, hoppar till nästa' }, solo: { name: 'Åskvädret', dur: 2.3, till: 'alla' } },
  { id: 'is', name: 'Is', hex: '#28a8ec', riff: { name: 'Frosttonerna', dur: 0.95, till: 'en' }, solo: { name: 'Isstormen', dur: 2.5, till: 'alla, de fryser en tur' } },
  { id: 'mark', name: 'Mark', hex: '#c8742c', riff: { name: 'Basgången', dur: 0.95, till: 'två' }, solo: { name: 'Jordskalvet', dur: 2.2, till: 'alla' } },
  { id: 'tanke', name: 'Tanke', hex: '#e83ab8', riff: { name: 'Snurrtonen', dur: 1.05, till: 'en' }, solo: { name: 'Tankegreppet', dur: 2.4, till: 'en, slår aldrig fel' } },
  { id: 'vind', name: 'Vind', hex: '#1cc49a', riff: { name: 'Vinddraget', dur: 0.8, till: 'två' }, solo: { name: 'Virvelstormen', dur: 2.4, till: 'alla' } },
  { id: 'eld', name: 'Eld', hex: '#f04a00', riff: { name: 'Glödtonen', dur: 0.95, till: 'en' }, solo: { name: 'Eldpelaren', dur: 2.2, till: 'tre' } },
  { id: 'skugga', name: 'Skugga', hex: '#7a34d8', riff: { name: 'Skuggekot', dur: 1.05, till: 'en' }, solo: { name: 'Svarta hålet', dur: 2.5, till: 'alla' } },
];
export const SPELL = Object.fromEntries(SPELLS.map((s) => [s.id, s]));
export const FAVORIT = { gitarr: 'blixt', trumpet: 'vind', trummor: 'mark', klaver: 'tanke' };

// ---------- Byggstenar ----------
const tri = (g, x, y, a, w, L, rp, lv) => { const c = cos(a), s = sin(a); g.poly([[x - s * w, y + c * w], [x + s * w, y - c * w], [x + c * L, y + s * L]], rp, lv); };
const ring = (g, x, y, rx, ry, rp, lv, th = 0.6) => g.ell(x, y, rx, ry, rp, false, (dx, dy, d2) => d2 > th, lv);
const star = (g, x, y, r, rp, lv = 5, a0 = -PI / 2) => { const P = []; for (let i = 0; i < 10; i++) { const a = a0 + i * PI / 5, q = i % 2 ? r * 0.45 : r; P.push([x + cos(a) * q, y + sin(a) * q]); } g.poly(P, rp, lv); };
const note = (g, x, y, rp, k = 1, lv = 4) => { g.ell(x, y, 2.5 * k, 1.9 * k, rp, false, null, lv); g.rect(x + 1.5 * k, y - 8 * k, k, 8 * k, rp, lv); g.poly([[x + 2.5 * k, y - 8 * k], [x + 6 * k, y - 5 * k], [x + 2.5 * k, y - 4 * k]], rp, lv); };
const shard = (g, x, y, a, L, w, rp) => { g.push(x, y, a); g.poly([[-L, 0], [0, -w], [L, 0], [0, w]], rp, 3); g.poly([[-L, 0], [0, -w], [L, 0]], C.white, 5); g.pop(); };
function bolt(g, a, b, rp, t, seed, w, amp = 3, n = 7) {                 // tre lager: mörk kant, färg, vit kärna
  const f = floor(t * 14) + seed * 17, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, P = [a]; for (let i = 1; i < n; i++) { const o = (hash(f * 7 + i) - 0.5) * 2 * amp; P.push([a[0] + dx * i / n - dy / d * o, a[1] + dy * i / n + dx / d * o]); } P.push(b);
  g.begin(); for (let i = 0; i < n; i++) g.thick(...P[i], ...P[i + 1], w * 2, rp, 3); g.end(); g.begin(); for (let i = 0; i < n; i++) g.thick(...P[i], ...P[i + 1], w * 0.9, C.white, 5); g.end(FLAT);
  if (w > 0.9) { const j = 2 + (f % 3); g.begin(); g.thick(...P[j], P[j][0] + (hash(f) - 0.5) * 16, P[j][1] + 5 + hash(f + 3) * 6, w, rp, 4); g.end(FLAT); }
}
const flame = (g, x, y, w, h, t, s) => { const k = 0.78 + 0.3 * sin(t * 15 + s * 2.3), sw = sin(t * 9 + s) * w * 0.5; g.poly([[x - w, y], [x + w, y], [x + w * 0.7, y - h * k * 0.5], [x + sw, y - h * k], [x - w * 0.8, y - h * k * 0.45]], C.lava, 3); g.poly([[x - w * 0.55, y], [x + w * 0.55, y], [x + sw * 0.5, y - h * k * 0.62]], C.hot, 4); };
function hitBurst(g, x, y, u, r, rp, seed = 0) {                         // träffen: ring, gnistor och små noter
  if (u <= 0 || u >= 1) return; const q = r * sqrt(u); g.begin(); ring(g, x, y, q, q, rp, 4, 0.6 + u * 0.32); if (r > 10) ring(g, x, y, q * 0.6, q * 0.6, C.white, 5, 0.6 + u * 0.32); g.end(FLAT);
  g.begin(); for (let i = 0; i < 8; i++) { const a = i * 2.4 + seed, d = q * (0.7 + hash(i + seed) * 0.6); if (i % 3 === 0) note(g, x + cos(a) * d, y + sin(a) * d, rp, 0.55, 4); else g.ell(x + cos(a) * d, y + sin(a) * d, 0.9, 0.9, i % 2 ? C.white : rp, false, null, 5); } g.end(FLAT);
}
// Anslaget: hur kraften lämnar instrumentet. Samma kraft börjar alltså olika på olika instrument.
export function drawLaunch(g, type, a, u, rp, pw) {
  if (u <= 0 || u >= 1) return; const f = 1 - u; g.begin();
  if (type === 'gitarr') for (let i = 0; i < 7; i++) tri(g, a[0], a[1], -1.2 + i * 0.4, 0.9 * f + 0.3, (5 + (i % 2) * 5) * pw * (0.4 + u * 0.8), i % 2 ? C.white : rp, i % 2 ? 5 : 3);
  else if (type === 'trumpet') { for (let i = 0; i < 3; i++) ring(g, a[0] + 3 + i * 4 * u, a[1], (2 + i) * pw * (0.5 + u), (4 + i * 2.4) * pw * (0.5 + u), i % 2 ? C.white : rp, 4, 0.55); }
  else if (type === 'trummor') { for (let i = 0; i < 3; i++) ring(g, a[0] - 14 + i * 9, a[1] - 8 - u * 7, (4 + i) * (0.5 + u) * pw, 1.8 * (0.5 + u) * pw, i % 2 ? C.white : rp, 4, 0.45); }
  else for (let i = 0; i < 4; i++) note(g, a[0] - 12 + i * 6, a[1] - 4 - u * 16 - (i % 2) * 4, i % 2 ? C.white : rp, 0.6 * pw * (1 - u * 0.4), 4);
  g.end();
}

// ---------- Fiendens rörelse. dim = hur mycket bakgrunden mörknar (soloattackerna tar över skärmen, dämpat) ----------
export function foePose(id, solo, q) {
  const o = { dx: 0, dy: 0, rot: 0, k: 1, hurt: 0, flash: false, dim: solo ? 0.4 * min(seg(q, 0, 0.12), 1 - seg(q, 0.88, 1)) : 0 }, on = q > 0 && q < 1; if (!on) return o;
  const knock = (at, d = 6) => { const u = seg(q, at, min(1, at + 0.3)); if (q >= at) { o.hurt = max(o.hurt, 1 - u); o.dx += d * bump(u); o.flash = o.flash || q < at + 0.06; } }, shake = (a, b, m = 1.4) => { if (q > a && q < b) { o.dx += sin(q * 190) * m; o.hurt = max(o.hurt, 0.7); } };
  if (!solo) {
    if (id === 'tanke') { const u = bump(seg(q, 0.25, 0.95)); o.rot = sin(q * 26) * 0.24 * u; o.hurt = u; o.flash = q > 0.55 && q < 0.6; } else if (id === 'skugga') knock(0.62, 3); else knock(id === 'blixt' ? 0.22 : 0.62);
    if (id === 'mark' && q > 0.62) o.dy = -9 * bump(seg(q, 0.62, 0.95)); if (id === 'blixt') shake(0.22, 0.6, 1);
    return o;
  }
  if (id === 'strale') { shake(0.34, 0.8, 1.6); o.dx += 7 * seg(q, 0.34, 0.7) * (1 - seg(q, 0.82, 1)); knock(0.8, 4); }
  else if (id === 'blixt') { for (const a of [0.34, 0.5, 0.66]) { knock(a, 3); shake(a, a + 0.1, 1.6); } }
  else if (id === 'is') { shake(0.2, 0.45, 1); o.hurt = max(o.hurt, q > 0.45 && q < 0.8 ? 0.6 : 0); knock(0.82, 5); }
  else if (id === 'mark') { shake(0.22, 0.36, 1); const u = seg(q, 0.38, 0.8); o.dy = -30 * bump(u); o.rot = u * PI * 2 * (u < 1 ? 1 : 0); if (u > 0) o.hurt = 1 - seg(q, 0.85, 1); knock(0.8, 3); }
  else if (id === 'tanke') { const u = ease(seg(q, 0.16, 0.4)), d = seg(q, 0.72, 0.78); o.dy = -26 * u * (1 - d * d); o.rot = (sin(q * 20) * 0.35 * u + (q > 0.4 ? seg(q, 0.45, 0.7) * PI * 2 : 0)) * (d < 1 ? 1 : 0); o.hurt = u * (1 - seg(q, 0.85, 1)); o.flash = q > 0.78 && q < 0.83; }
  else if (id === 'vind') { const u = seg(q, 0.36, 0.86); o.dy = -24 * bump(u); o.rot = u * PI * 6 * (u < 1 ? 1 : 0); o.dx = sin(u * PI * 4) * 8 * bump(u); o.hurt = u > 0 ? 1 - seg(q, 0.88, 1) : 0; }
  else if (id === 'eld') { shake(0.36, 0.8, 1.2); knock(0.36, 2); knock(0.78, 4); }
  else if (id === 'skugga') { const u = seg(q, 0.3, 0.55), v = seg(q, 0.72, 0.82); o.k = 1 - 0.75 * ease(u) * (1 - v); o.dy = -26 * ease(u) * (1 - v); o.rot = ease(u) * PI * 4 * (v < 1 ? 1 : 0); o.hurt = u > 0 ? 1 - seg(q, 0.85, 1) : 0; o.flash = q > 0.8 && q < 0.85; }
  return o;
}

// ---------- Krafterna. s = { a: mynningen, b: fiendens mitt, gy: marken, W: scenens bredd, t, ti, type } ----------
// layer 'back' ritas bakom fienden, 'front' framför.
const F = {
  strale(g, q, s, pw, rp, solo) {
    const { a, b, t } = s, n = solo ? 4 + floor(s.ti / 3) : 1 + floor(s.ti / 3), c0 = solo ? 0.3 : 0.02, u = seg(q, c0, solo ? 0.38 : 0.6), out = seg(q, solo ? 0.82 : 0.68, solo ? 0.94 : 0.95), W = (solo ? 6.5 : 1.8) * pw * (1 - out) * (solo ? 1 + 0.12 * sin(t * 40) : 1);
    if (solo && q < 0.36) { const r = 9 * pw * ease(seg(q, 0.04, 0.3)); g.begin(); for (let i = 0; i < 12; i++) { const v = (q * 5 + i / 12) % 1, an = i * 2.4; g.ell(a[0] + cos(an) * 24 * (1 - v), a[1] + sin(an) * 24 * (1 - v), 1, 1, i % 2 ? C.white : rp, false, null, 5); } g.end(FLAT); g.begin(); g.ell(a[0], a[1], r, r, rp, false, null, 3); g.ell(a[0], a[1], r * 0.62, r * 0.62, C.white, false, null, 5); g.end(); }
    if (u > 0 && out < 1) {
      const e = [lerp(a[0], b[0] + (solo ? 14 : 0), u), lerp(a[1], b[1], u)]; g.begin(); g.thick(...a, ...e, W * 2, rp, 3); g.end(); if (solo) { g.begin(); g.thick(...a, ...e, W * 1.5, rp, 4); g.thick(...a, ...e, W * 0.8, C.white, 5); g.end(FLAT); }
      for (let k = 0; k < n; k++) { let L = null; g.begin(); for (let i = 0; i <= 22; i++) { const v = i / 22, x = lerp(a[0], e[0], v), y = lerp(a[1], e[1], v) + sin(v * (solo ? 20 : 14) - t * 34 + k * 2.1) * (W + 1.6) * sin(v * PI * 0.94 + 0.1) * (k % 2 ? 1 : -1); if (L) g.thick(...L, x, y, solo ? 1.5 : 1.2, k % 2 ? rp : C.white, k % 2 ? 4 : 5); L = [x, y]; } g.end(FLAT); }
      if (solo) { g.begin(); star(g, a[0], a[1], (8 + 1.5 * sin(t * 30)) * pw * (1 - out), C.white, 5, t * 8); g.end(); }
    }
    hitBurst(g, b[0], b[1], seg(q, solo ? 0.8 : 0.6, 1), (solo ? 24 : 11) * pw, rp);
  },
  blixt(g, q, s, pw, rp, solo) {
    const { a, b, t, gy } = s;
    if (!solo) { if (q > 0.06 && q < 0.62) { bolt(g, a, b, rp, t, 1, 0.9 * pw, 5); if (s.ti >= 3) bolt(g, a, [b[0], b[1] - 6], rp, t, 2, 0.6 * pw, 6); } hitBurst(g, b[0], b[1], seg(q, 0.3, 1), 11 * pw, rp); return; }
    const up = seg(q, 0.02, 0.24), cx = b[0] - 6, cy = 11;
    if (q < 0.24) { g.begin(); for (let i = 0; i < 4; i++) note(g, lerp(a[0], cx - 12 + i * 8, up), lerp(a[1], cy, ease(up)) - i * 3, rp, 0.8, 4); g.end(); }
    const k = ease(seg(q, 0.12, 0.3)) * (1 - seg(q, 0.86, 1)); if (k > 0.05) { const hot = [0.34, 0.5, 0.66].some((x) => q > x && q < x + 0.05); g.begin(); for (const [x, y, r] of [[-20, 1, 7], [-10, -3, 9], [2, -4, 10], [13, -2, 8.4], [21, 2, 6]]) g.ell(cx + x * k, cy + y, r * k * 1.15, r * k * 0.8, hot ? C.cloud2 : C.cloud, true, null, hot ? 4 : 3); g.end(); g.begin(); for (const [x, y, r] of [[-12, -5, 5], [2, -7, 6]]) g.ell(cx + x * k, cy + y, r * k, r * k * 0.5, C.cloud2, false, null, 4); g.end(FLAT); }
    [0.34, 0.5, 0.66].forEach((x, i) => { const u = seg(q, x, x + 0.13); if (u <= 0 || u >= 1) return; const tx = b[0] + [-9, 7, 0][i]; bolt(g, [cx + [-10, 10, 0][i], cy + 5], [tx, i === 2 ? gy : b[1]], rp, t, i + 3, (i === 2 ? 3.4 : 2.2) * pw * (1 - u * 0.4), 6, 6); hitBurst(g, tx, i === 2 ? gy - 3 : b[1], u, (i === 2 ? 20 : 12) * pw, rp, i); });
  },
  is(g, q, s, pw, rp, solo, layer) {
    const { a, b, t, gy, W } = s;
    if (!solo) { const n = 3 + floor(s.ti / 3); for (let i = 0; i < n; i++) { const u = seg(q, 0.02 + i * 0.05, 0.56 + i * 0.03); if (u <= 0 || u >= 1) continue; const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - sin(u * PI) * ((i % 3) - 1) * 9; g.begin(); shard(g, x, y, atan2(b[1] - a[1], b[0] - a[0]), 5 * pw, 1.9 * pw, rp); g.end(); } hitBurst(g, b[0], b[1], seg(q, 0.62, 1), 11 * pw, rp); return; }
    const k = seg(q, 0.05, 0.2) * (1 - seg(q, 0.74, 0.86)), N = floor((46 + s.ti * 4) * k); g.begin();
    for (let i = 0; i < N; i++) { if ((i % 3 === 0) !== (layer === 'back')) continue; const v = (q * (3.6 + hash(i) * 2.4) + hash(i + 50)) % 1, x = lerp(a[0] - 14, W + 12, v), y = lerp(-8, gy + 4, (hash(i + 9) * 0.9 + v * 0.34) % 1); if (i % 4 === 0) shard(g, x, y, 0.34, 4.4 * pw, 1.4 * pw, rp); else if (i % 4 === 1) g.thick(x, y, x + 7, y + 2.4, 0.7, C.snow, 5); else { g.ell(x, y, 1, 1, C.white, false, null, 5); } } g.end(layer === 'back' ? FLAT : {});
    if (layer === 'back') return;
    const f = seg(q, 0.36, 0.5), br = seg(q, 0.82, 1);
    if (f > 0 && br <= 0) { const h = 32 * f, w = 17; g.begin(); for (const [x, hh, ww] of [[-w + 1, 0.62, 5], [w - 1, 0.7, 5.6], [-w * 0.55, 0.34, 5], [w * 0.5, 0.3, 6]]) { g.poly([[b[0] + x - ww, gy + 1], [b[0] + x + ww, gy + 1], [b[0] + x + ww * 0.3, gy - h * hh], [b[0] + x - ww * 0.4, gy - h * hh * 0.94]], rp, 3); g.poly([[b[0] + x - ww, gy + 1], [b[0] + x - ww * 0.2, gy + 1], [b[0] + x - ww * 0.4, gy - h * hh * 0.94]], C.snow, 4); } g.end();
      g.begin(); for (const [x0, y0, x1, y1] of [[-13, -h * 0.5, -9, -h * 0.98], [-9, -h * 0.98, 8, -h * 1.04], [8, -h * 1.04, 14, -h * 0.55]]) g.thick(b[0] + x0, gy + y0, b[0] + x1, gy + y1, 1.4, C.snow, 5); g.thick(b[0] - 6, gy - h * 0.8, b[0] - 1, gy - h * 0.9, 1.2, C.white, 5); g.end(); }
    if (br > 0 && br < 1) { g.begin(); for (let i = 0; i < 14; i++) { const an = -PI * hash(i), d = 30 * sqrt(br) * (0.5 + hash(i + 7) * 0.6) * pw; shard(g, b[0] + cos(an) * d, b[1] + sin(an) * d + 16 * br * br, an + br * 5, 4.4 * (1 - br * 0.5), 2, rp); } g.end(); } hitBurst(g, b[0], b[1], br, 22 * pw, rp);
  },
  mark(g, q, s, pw, rp, solo, layer) {
    const { a, b, t, gy } = s, x0 = a[0] - 8;
    if (!solo) { if (layer === 'back') return; const u = seg(q, 0.04, 0.62), n = 6 + floor(s.ti / 2); if (q < 0.86) for (let j = 0; j < n; j++) { const v = u - j * 0.055, x = lerp(x0, b[0], cl(v)); if (v <= 0) continue; const h = (9 + s.ti * 0.9) * pw * bump(0.5 - j / (n * 2)) * (1 - seg(q, 0.66, 0.86)); g.begin(); g.poly([[x - 3, gy + 1], [x + 3, gy + 1], [x + 3.6, gy - h], [x + 0.4, gy - h * 0.7]], C.stone, j % 2 ? 2 : 3); g.poly([[x - 0.6, gy + 1], [x + 1, gy + 1], [x + 2.4, gy - h * 0.7]], rp, 4); g.end(); } hitBurst(g, b[0], gy - 5, seg(q, 0.6, 1), 11 * pw, rp); return; }
    const c = seg(q, 0.03, 0.32), up = ease(seg(q, 0.36, 0.44)) * (1 - ease(seg(q, 0.84, 1)));
    if (layer === 'back') { g.begin(); let L = [x0, gy + 2]; const N = 12, m = floor(N * c); for (let i = 1; i <= m; i++) { const p = [lerp(x0, b[0] + 14, i / N), gy + 2 + (hash(i) - 0.5) * 5]; g.thick(...L, ...p, 2.8 * pw * (1 - seg(q, 0.86, 1)), C.black, 0); g.thick(...L, ...p, 1.2 * pw * (1 - seg(q, 0.86, 1)), rp, 5); L = p; } g.end(FLAT); }
    if (up > 0) { const P = [[-20, 18, 6], [19, 21, 6.4], [0, 34, 8]]; P.forEach(([dx, h, w], i) => { if ((i === 2) !== (layer === 'back')) return; const H = h * pw * up, x = b[0] + dx; g.begin(); g.poly([[x - w, gy + 3], [x + w, gy + 3], [x + w * 0.86, gy - H], [x + w * 0.2, gy - H - 4], [x - w * 0.86, gy - H + 1]], C.stone, 2); g.poly([[x - w, gy + 3], [x - w * 0.3, gy + 3], [x - w * 0.3, gy - H - 2], [x - w * 0.86, gy - H + 1]], C.stone, 4); g.end(); g.begin(); const r = w * 0.62, p = 1 + 0.2 * sin(t * 24); for (let y = gy - H + 7; y < gy; y += r * 2.3) { g.ell(x + 0.6, y, r, r, C.black, false, null, 1); ring(g, x + 0.6, y, r * 0.86 * p, r * 0.86 * p, rp, 4, 0.5); g.ell(x + 0.6, y, r * 0.3, r * 0.3, rp, false, null, 5); } g.end(FLAT); });      // stenpelare med högtalare i
      if (layer !== 'back') { g.begin(); for (let i = 0; i < 12; i++) { const v = seg(q, 0.38, 0.8), an = -PI * (0.1 + 0.8 * hash(i)), d = 36 * v * (0.5 + hash(i + 4) * 0.7); g.push(b[0] + cos(an) * d, gy + sin(an) * d * 1.3 + 40 * v * v, i + v * 8); g.rect(-1.8, -1.8, 3.6, 3.6, i % 3 ? C.stone : C.stone2, 3); g.pop(); } g.end(); } }
    if (layer !== 'back') hitBurst(g, b[0], gy - 4, seg(q, 0.8, 1), 20 * pw, rp);
  },
  tanke(g, q, s, pw, rp, solo, layer) {                                  // ingenting flyger: ringarna bara finns hos fienden
    const { b, t } = s, P = foePose('tanke', solo, q), x = b[0] + P.dx, y = b[1] + P.dy, k = bump(q) ** 0.4, n = (solo ? 4 : 2) + floor(s.ti / 4);
    g.begin(); for (let i = 0; i < n; i++) { const v = ((solo ? t * 1.3 : q * 2) + i / n) % 1, r = (solo ? 26 : 19) * pw * (1 - v) + 5, back = layer === 'back'; g.ell(x, y + (solo ? 0 : -3), r, r * 0.4, i % 2 ? C.white : rp, false, (dx, dy, d2) => d2 > 0.72 && (dy < 0) === back && k > 0.3, i % 2 ? 5 : 4); } g.end(FLAT);
    if (layer === 'back') { if (solo && q > 0.1 && q < 0.8) { const r = (16 + 1.6 * sin(t * 12)) * seg(q, 0.1, 0.25); g.begin(); g.ell(x, y, r * 1.15, r * 1.1, rp, false, null, 2); g.ell(x, y, r, r * 0.96, rp, false, null, 3); g.end(FLAT); } return; }
    g.begin(); for (let i = 0; i < (solo ? 7 : 4); i++) { const an = t * (solo ? 3.4 : 5) + i * 2 * PI / (solo ? 7 : 4), rr = solo ? 21 * pw : 13; if (solo) note(g, x + cos(an) * rr, y + sin(an) * rr * 0.55, i % 2 ? C.white : rp, 0.75 * k, 4); else star(g, x + cos(an) * rr, y - 13 + sin(an) * 3.4, 2.1 * k, i % 2 ? C.white : rp, 5); } g.end();
    if (solo) hitBurst(g, b[0], b[1] + 8, seg(q, 0.78, 1), 24 * pw, rp);
  },
  vind(g, q, s, pw, rp, solo, layer) {
    const { a, b, t, gy } = s;
    if (!solo) { if (layer === 'back') return; const n = 2 + floor(s.ti / 4); for (let i = 0; i < n; i++) { const u = seg(q, i * 0.08, 0.6 + i * 0.08); if (u <= 0 || u >= 1) continue; const x = lerp(a[0], b[0] + 8, u), y = lerp(a[1], b[1], u) + (i % 2 ? 6 : -4), r = (7 + u * 4) * pw; g.begin(); g.ell(x, y, r * 0.62, r, i % 2 ? C.white : rp, false, (dx, dy) => dx > 0 && (dx + 0.55) ** 2 + dy * dy > 1.02, i % 2 ? 5 : 3); for (let j = 0; j < 3; j++) g.thick(x - 6 - j * 5, y - 4 + j * 4, x - 14 - j * 4, y - 4 + j * 4, 0.7, C.white, 5); g.end(); } hitBurst(g, b[0], b[1], seg(q, 0.6, 1), 11 * pw, rp); return; }
    const u = ease(seg(q, 0.03, 0.4)), k = seg(q, 0.03, 0.22) * (1 - seg(q, 0.84, 1)), X = lerp(a[0] + 4, b[0], u), N = 13, H = 58 * min(1.12, pw) * k;
    for (let i = 0; i < N; i++) { const v = i / (N - 1), r = (3.4 + v * 17) * pw * k, x = X + sin(t * 7 + v * 4) * 4.4 * v, y = gy - v * H; g.begin(); g.ell(x, y, r, 2.2 + r * 0.24, i % 3 === 1 ? C.white : rp, false, (dx, dy, d2) => (dy < 0) === (layer === 'back') && d2 > 0.3 && sin(atan2(dy, dx) * 2 + t * 22 + i) > -0.92, layer === 'back' ? 2 : i % 3 === 1 ? 5 : 3 + (i % 2)); g.end(FLAT); }
    if (layer !== 'back' && k > 0.2) { g.begin(); for (let i = 0; i < 9; i++) { const v = (t * 0.7 + i / 9) % 1, an = t * 11 + i * 2.1, r = (6 + v * 19) * pw; if (i % 3) g.rect(X + cos(an) * r, gy - v * H, 2, 2, C.stone, 3); else note(g, X + cos(an) * r, gy - v * H, C.white, 0.7, 5); } g.end(); }
    if (layer !== 'back') hitBurst(g, b[0], gy - 5, seg(q, 0.86, 1), 18 * pw, rp);
  },
  eld(g, q, s, pw, rp, solo, layer) {
    const { a, b, t, gy } = s;
    if (!solo) { if (layer === 'back') return; const u = seg(q, 0.02, 0.62); if (u < 1) { const at = (v) => [lerp(a[0], b[0], v), lerp(a[1], b[1], v) - sin(v * PI) * 9]; g.begin(); for (let j = 7; j > 0; j--) { const p = at(max(0, u - j * 0.035)); g.ell(p[0], p[1] + sin(t * 30 + j) * 1.2, 3.8 * pw * (1 - j / 9), 3.8 * pw * (1 - j / 9), j > 3 ? C.lava : C.hot, false, null, 3); } const p = at(u); g.ell(...p, 4.4 * pw, 4.4 * pw, C.lava, false, null, 3); g.end(); g.begin(); note(g, p[0] - 0.6, p[1] + 1.4, C.hot, 0.8 * pw, 5); g.end(FLAT); } const h = seg(q, 0.62, 1); if (h > 0 && h < 1) { g.begin(); for (let i = 0; i < 3 + floor(s.ti / 3); i++) flame(g, b[0] - 8 + i * 5, gy, 2.8, 15 * pw * (1 - h), t, i); g.end(); } hitBurst(g, b[0], b[1], h, 10 * pw, rp); return; }
    const c = seg(q, 0.04, 0.32), k = ease(seg(q, 0.34, 0.44)) * (1 - ease(seg(q, 0.8, 0.96)));
    if (layer === 'back') { g.begin(); ring(g, b[0], gy + 1, 24 * c * pw, 5 * c * pw, C.lava, 4, 0.66); if (c > 0.4) ring(g, b[0], gy + 1, 15 * c, 3 * c, C.hot, 5, 0.6); g.end(FLAT); }
    if (k > 0) { g.begin(); for (let i = 0; i < 9; i++) { const front = i % 2 === 0; if (front === (layer === 'back')) continue; const x = b[0] - 18 * pw + i * 4.5 * pw, h = (front ? 19 : 52) * pw * k * (0.65 + 0.35 * sin(PI * (i + 0.5) / 9)); flame(g, x, gy + (front ? 3 : 1), front ? 4 : 6, h, t, i); } g.end(); if (layer !== 'back') { g.begin(); for (let i = 0; i < 14; i++) { const v = (t * 0.9 + hash(i)) % 1; g.ell(b[0] + (hash(i + 3) - 0.5) * 44 + sin(v * 9 + i) * 3, gy - v * 66, 0.9, 0.9, v < 0.5 ? C.hot : C.lava, false, null, 5); } g.end(FLAT); } }
    if (layer !== 'back') hitBurst(g, b[0], b[1], seg(q, 0.78, 1), 22 * pw, rp);
  },
  skugga(g, q, s, pw, rp, solo, layer) {
    const { a, b, t, gy } = s;
    if (!solo) { const u = ease(seg(q, 0.03, 0.42)), x = lerp(a[0] - 26, b[0], u), up = bump(seg(q, 0.44, 0.96)); if (layer === 'back') { g.begin(); for (let j = 4; j >= 0; j--) g.ell(x - j * 5 * (1 - u * 0.7), gy + 2, 9 - j, 2.3, C.void, false, null, 0); ring(g, x, gy + 2, 10.4, 2.9, rp, 4, 0.8); g.end(FLAT); return; }
      if (up > 0) for (const sd of [-1, 1]) { g.begin(); for (let i = 0; i < 3; i++) { const X = x + sd * (13 - i * 3.6), H = (24 - i * 4) * pw * up; g.poly([[X - 2.2, gy + 2], [X + 2.2, gy + 2], [X + sd * 1.4 + 1, gy - H * 0.6], [X - sd * (6 - i), gy - H], [X + sd * 1.4 - 1.4, gy - H * 0.5]], i % 2 ? rp : C.void, i % 2 ? 3 : 2); } g.end(); } hitBurst(g, b[0], b[1], seg(q, 0.62, 1), 11 * pw, rp); return; }      // klor ur skuggan
    const k = ease(seg(q, 0.05, 0.28)) * (1 - ease(seg(q, 0.84, 0.95))), x = b[0], y = b[1] - 26, r = 11 * pw * k * (1 + 0.05 * sin(t * 14)); if (k <= 0) { if (layer !== 'back') hitBurst(g, b[0], b[1], seg(q, 0.8, 1), 24 * pw, rp); return; }
    if (layer === 'back') { g.begin(); for (let i = 0; i < 22; i++) { const v = (q * 3.2 + hash(i)) % 1, an = i * 2.4 + v * 3.6, d = 46 * (1 - v) + r * 0.7; g.thick(x + cos(an) * d, y + sin(an) * d * 0.8, x + cos(an + 0.16) * (d + 3), y + sin(an + 0.16) * (d + 3) * 0.8, 1, i % 3 ? rp : C.white, 5); } g.ell(x, y, r * 1.3, r * 1.3, rp, false, null, 3); g.ell(x, y, r, r, C.void, false, null, 0); g.end(FLAT); return; }
    g.begin(); g.ell(x, y, r * 1.95, r * 0.5, rp, false, (dx, dy, d2) => d2 > 0.42 && (dy > 0 || abs(dx) > 0.62), 4); g.ell(x, y, r * 1.6, r * 0.34, C.white, false, (dx, dy, d2) => d2 > 0.6 && dy > 0, 5); g.end(FLAT); hitBurst(g, b[0], b[1], seg(q, 0.8, 1), 24 * pw, rp);
  },
};
export const colorOf = (id, ti) => (SPELL[id].hex ? R(SPELL[id].hex) : ti === 0 ? R('#a99f92') : R(TIERS[ti].glow));
export const powerOf = (type, id, ti, solo) => (0.62 + ti * 0.062) * (solo ? 0.92 : 1) * (FAVORIT[type] === id ? 1.18 : 1);
export function drawSpell(g, id, solo, q, s, layer) {
  if (q <= 0 || q >= 1) return; const rp = colorOf(id, s.ti), pw = powerOf(s.type, id, s.ti, solo), two = solo || id === 'tanke' || id === 'skugga';
  if (layer === 'back' && (!two || id === 'strale' || id === 'blixt')) return; F[id](g, q, s, pw, rp, solo, layer);
  if (layer !== 'back' && FAVORIT[s.type] === id) { const u = seg(q, 0.55, 1); if (u > 0 && u < 1) { g.begin(); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + t0(s) + 0.5, d = (14 + 12 * u) * pw; star(g, s.b[0] + cos(a) * d, s.b[1] + sin(a) * d, 2.8 * (1 - u) + 0.8, C.hot, 4); } g.end(); } }
}
const t0 = (s) => s.t * 2;
