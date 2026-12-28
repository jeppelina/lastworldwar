// The Emperor's Shadow i striden: samma slags lager som molnkungens (king-layer.js), på den trasiga ön från filmen. Öarna bakom är
// urblekta, för skuggan har tagit färgen. Slag 0: en skugghand kryper längs marken och griper om hjälten. Slag 1: mörkret slår igen
// utom i en liten ljuscirkel, två ögon öppnas, och så spricker det. När hjälten träffar slår ljuset igenom honom, och bitarna av
// skuggan samlas igen. I sista fasen blir han större, får klor i rökarmarna och himlen mörknar. Besegrad sjunker han ihop till en
// lång skugga som glider bort mot horisonten ("Not yet."), skärvan svävar ner till hjälten och öarna får tillbaka färgen.
// glow(n) med n 0..3: hur starkt hjältens bok lyser (svagt, järngrått, stålvitt, guld). Anropas när barnet har valt ett ord.
import { MechLayer } from './mech-layer.js';
import { newShadowLit, drawShadow, loom, fumes, pool, halo, blob, star4, shardLight, LIGHT, STORM } from './shadow-fig.js';
import { voidland, deepen, makeIsles, drawIsles } from './void.js';
import { glow as shine, canvas, cl, lerp, sm, seg, hash } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, random, sqrt, hypot, exp } = Math;
export const DARK = '#05030c';
const BOOK = [[136, 120, 190, 0.26], [168, 184, 214, 0.5], [226, 242, 255, 0.78], [255, 212, 104, 1]];
const GRIP = 0.46;

// ---------- Poser ----------
// Slag 0: han sträcker fram handen, och skuggan av den kryper iväg
export function handPose(t, v, o = {}) { const u = sm(seg(v, 0, 0.16)) * (1 - sm(seg(v, 0.72, 0.98))), g = sm(seg(v, 0.38, GRIP)) * (1 - sm(seg(v, 0.68, 0.8))); return loom(t, { handF: [lerp(-112, -172, u), lerp(-136, -112 - 40 * g, u)], reach: u * (1 - g), curl: lerp(0.6, 0.1, u) + 1.4 * g, lean: -0.015 - 0.09 * u, head: [-0.04 * u, -6 * u, 4 * u], lid: 0.3 * u, look: -0.8, handN: [104, -122 - 22 * u], wind: 0.15 + 0.35 * u, ...o }); }
// Slag 1: han lyfter armarna och manteln fylls
export function darkPose(t, v, o = {}) { const u = sm(seg(v, 0, 0.24)) * (1 - sm(seg(v, 0.74, 0.96))); return loom(t, { handF: [lerp(-112, -150, u), lerp(-136, -238, u)], handN: [lerp(100, 146, u), lerp(-122, -236, u)], reach: u, curl: 0.6 - 0.4 * u, curlN: 0.75 - 0.5 * u, head: [0.05 * u, 0, -3 * u], arms: 0.42 + 0.5 * u, eye: 1 + 0.25 * u, lid: 0.1, wind: 0.15 + 0.9 * u, size: (1 + 0.06 * u) * (1 + (o.rage || 0) * 0.08), ...o }); }
// Ljuset trycker på: han skyggar bakom handen. u = hur mycket
export function shieldPose(t, u, o = {}) { const j = sin(t * 38) * 1.6 * u; return loom(t, { handF: [lerp(-112, -76, u) + j, lerp(-136, -252, u)], reach: u, curl: 0.2, handN: [lerp(100, 120, u), lerp(-122, -96, u)], lean: 0.13 * u, head: [0.16 * u, 10 * u + j, 6 * u], lid: 0.14 + 0.6 * u, look: -0.6, wind: 0.15 + 0.9 * u, ...o }); }

// ---------- Delar som filmen också använder ----------
export const mixLight = (w) => { const m = (A, B) => A.map((v, i) => lerp(v, B[i], w)); return { amb: m(LIGHT.amb, STORM.amb), dirs: LIGHT.dirs.map((d, i) => ({ ...d, c: m(d.c, STORM.dirs[i].c) })) }; };
const poly = (c, P, col) => { c.fillStyle = col; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
// Bara ögonen, för mörkret. s = skala (1 = ungefär 55 pixlar mellan yttersta spetsarna)
export function eyes(c, x, y, s, t, a = 1, lid = 0.12) {
  if (a <= 0) return; const q = 1 - lid * 0.94, f = sin(t * 9) * 1.5, g = sin(t * 11 + 1) * 1.5; shine(c, x + 14 * s, y - 2 * s, 46 * s, '255,140,30', 0.55 * a * q); shine(c, x - 13 * s, y - 2 * s, 42 * s, '255,140,30', 0.55 * a * q); c.globalAlpha = a;
  for (const [P, cx] of [[[[2, 3], [12, 4.4], [21, -1], [27 + f, -11 - f], [20, -7], [8, -3]], 14], [[[-6, 3], [-13, 4.4], [-19, -1], [-24 - g * 0.5, -10 - g], [-18, -7], [-10, -3]], -13]]) { poly(c, P.map(([u, v]) => [x + u * s, y + (v > 0 ? v * (0.25 + 0.75 * q) : v * q) * s]), '#ff9a26'); poly(c, P.map(([u, v]) => [x + (cx + (u - cx) * 0.62) * s, y + (v * 0.56 * q + 0.3) * s]), '#fff0b4'); } c.globalAlpha = 1;
}
// Mörker med en öppning kring (x, y). r = öppningens radie, a = hur tätt. Kanten fladdrar som rök
export function cover(c, W, H, x, y, r, t, a = 1) {
  if (a <= 0) return; for (const [m, al] of [[0.76, 0.3], [0.88, 0.45], [1, 1]]) { c.globalAlpha = a * al; c.fillStyle = DARK; c.beginPath(); c.rect(-4, -4, W + 8, H + 8); const n = 150; for (let i = 0; i <= n; i++) { const b = -i / n * PI * 2, q = max(0, r * m * (1 + 0.07 * sin(b * 5 + t * 1.6) + 0.045 * sin(b * 9 - t * 2.3 + m * 5) + 0.02 * sin(b * 17 + t * 4))); c[i ? 'lineTo' : 'moveTo'](x + cos(b) * q, y + sin(b) * q); } c.closePath(); c.fill('evenodd'); } c.globalAlpha = 1;
}
// Mörkret spricker i skärvor som faller isär från (x, y). u: 0..1
export function shatter(c, W, H, x, y, u) {
  if (u >= 1) return; const nx = max(5, round(W / H * 5)), ny = 5, P = (i, j) => [(i + (i > 0 && i < nx ? (hash(i * 7 + j, 31) - 0.5) * 0.8 : 0)) * W / nx, (j + (j > 0 && j < ny ? (hash(i * 7 + j, 32) - 0.5) * 0.8 : 0)) * H / ny];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const T of [[P(i, j), P(i + 1, j), P(i, j + 1)], [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]]) { const mx = (T[0][0] + T[1][0] + T[2][0]) / 3, my = (T[0][1] + T[1][1] + T[2][1]) / 3, d = hypot(mx - x, my - y) || 1, del = min(0.45, d / W * 0.5), q = cl((u - del) / 0.55), z = 1 - q * 0.6, ox = (mx - x) / d * q * W * 0.16, oy = (my - y) / d * q * H * 0.12 + q * q * H * 0.3, rot = (hash(mx, 33) - 0.5) * q * 1.6; if (q >= 1) continue;
    const R = T.map(([a, b]) => { const e = (a - mx) * z, f = (b - my) * z; return [mx + ox + e * cos(rot) - f * sin(rot), my + oy + e * sin(rot) + f * cos(rot)]; }); c.globalAlpha = 1 - q ** 2; poly(c, R, DARK); c.strokeStyle = q < 0.4 ? '#ffe7a8' : '#8a5cd0'; c.lineWidth = u > 0.02 ? 2 : 0.01; c.stroke(); } c.globalAlpha = 1;
}
// En mask av bilden i en enda mörk färg, och så lagd platt på marken: (ox, oy) = fötterna i masken, (x, y) = var de står.
// [ux, uy] = vart huvudet pekar per pixel höjd, [vx, vy] = vart höger pekar per pixel bredd
export function mask(im, col = '#0a0618') { const m = canvas(im.width, im.height), g = m.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, m.width, m.height); return m; }
export function flat(c, m, ox, oy, x, y, u, v, a = 1) { c.save(); c.globalAlpha = a; c.transform(v[0], v[1], -u[0], -u[1], round(x), round(y)); c.drawImage(m, -ox, -oy); c.restore(); }
// Ögonen i den platta skuggan. (ex, ey) = ögonen i förhållande till fötterna i masken
export function flatEyes(c, E, x, y, u, v, k, a = 1) { for (const [ex, ey] of E) { const X = x + ex * v[0] - ey * u[0], Y = y + ex * v[1] - ey * u[1]; shine(c, X, Y, 16 * k, '255,150,40', 0.7 * a); c.globalAlpha = a; c.fillStyle = '#ffb040'; c.fillRect(round(X - 3 * k), round(Y - k), max(2, round(6 * k)), max(1, round(2 * k))); c.fillStyle = '#fff0b4'; c.fillRect(round(X - 1.5 * k), round(Y - k), max(1, round(3 * k)), max(1, round(k))); c.globalAlpha = 1; } }

// Den lilla boken, uppslagen. n: ljuset 0..3 (får vara mellan två steg), open: 0..1
export const bookCol = (n) => { const i = min(2, floor(n)), u = n - i; return BOOK[i].map((v, j) => lerp(v, BOOK[i + 1][j], u)); };
export function book(c, x, y, s, t, n = 0, open = 1) {
  const [r, g, b, a] = bookCol(cl(n, 0, 3)), rgb = `${r | 0},${g | 0},${b | 0}`, w = lerp(4, 15, open), R = (u, v, p, q, col) => { c.fillStyle = col; c.fillRect(round(x + u * s), round(y + v * s), max(1, round(p * s)), max(1, round(q * s))); }; shine(c, x, y - 4 * s, (30 + a * 46) * s, rgb, 0.3 + a * 0.45);
  for (const m of [-1, 1]) for (let i = 0; i < w; i++) { const u = i / 15, dy = -sin(u * PI * 0.9) * 3.4 - u * 1.5, X = m < 0 ? -i - 1 : i; R(X, dy - 8, 1.2, 18.5, '#5a2030'); R(X, dy - 7, 1.2, 15.6, m < 0 ? '#e8d8b8' : '#fff4da'); if (i > 1 && i < 13 && open > 0.7) for (const l of [-4, -1, 2, 5]) if (hash(i >> 1, l + 9 + m) > 0.2) R(X, dy + l, 1.2, 1, '#a08464'); } R(-1, -9, 2, 19, '#3a1420');
  if (n > 0.05) for (let i = 0; i < 2 + n * 3; i++) { const v = t * (0.5 + hash(i, 41) * 0.3) + hash(i, 42), q = v - floor(v), id = floor(v) * 9 + i; c.globalAlpha = sin(q * PI) * min(1, 0.35 + n * 0.25); c.font = `800 ${round((7 + n * 1.6) * s)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = `rgb(${rgb})`; c.fillText('ABCDEFGHIKLMNOPRSTUWY'[floor(hash(id, 43) * 21)], round(x + (hash(id, 44) - 0.5) * 30 * s + sin(q * 5 + i) * 3 * s), round(y - 10 * s - q * 34 * s)); } c.globalAlpha = 1;
}
// En stråle av ljus från boken: bred och ljusast i början. u = hur långt den nått 0..1
export function beam(c, x, y, x1, y1, w0, w1, rgb, a, u = 1) { if (a <= 0 || u <= 0) return; const X = lerp(x, x1, u), Y = lerp(y, y1, u), d = hypot(x1 - x, y1 - y) || 1, nx = -(y1 - y) / d, ny = (x1 - x) / d, w = lerp(w0, w1, u); c.globalCompositeOperation = 'lighter'; for (const [m, z] of [[1, 0.28], [0.62, 0.34], [0.28, 0.5]]) { const g = c.createLinearGradient(x, y, X, Y); g.addColorStop(0, `rgba(${rgb},${a * z})`); g.addColorStop(0.75, `rgba(${rgb},${a * z * 0.7})`); g.addColorStop(1, `rgba(${rgb},0)`); poly(c, [[x + nx * w0 * m, y + ny * w0 * m], [X + nx * w * m, Y + ny * w * m], [X - nx * w * m, Y - ny * w * m], [x - nx * w0 * m, y - ny * w0 * m]], g); } c.globalCompositeOperation = 'source-over'; }
// En avsliten bit av skuggan: en trasig flik med ljus kant
export function flake(c, x, y, r, a, i, edge) { const P = [[1.1, -0.2], [0.5, 0.75], [-0.3, 0.5], [-0.9, 1 - hash(i, 81)], [-2.6 - hash(i, 82) * 1.4, 0.1], [-0.8, -0.35], [-0.2, -0.95], [0.6, -0.6]], q = (m) => P.map(([u, v]) => [x + (u * cos(a) - v * sin(a)) * r * m, y + (u * sin(a) + v * cos(a)) * r * m]); poly(c, q(1 + 1.8 / max(2, r)), edge); poly(c, q(1), '#0a0618'); }
// Stjärnskärvan när den är lös
export function shardAt(c, x, y, s, t, a = 1) { shine(c, x, y, 40 * s * (1 + 0.12 * sin(t * 4)), '255,220,120', 0.75 * a); c.globalAlpha = a; const r = sin(t * 1.4) * 0.16; poly(c, star4(17 * s, r).map(([u, v]) => [x + u, y + v]), '#8a5a20'); poly(c, star4(15 * s, r).map(([u, v]) => [x + u, y + v]), '#ffd45a'); poly(c, star4(9 * s, r, 0.36).map(([u, v]) => [x + u, y + v]), '#fffbe6'); c.globalAlpha = 1; }

// ---------- Skugghanden ----------
// Den krypande delen: en arm av bläck längs marken från x0 till x1, med fingrar som går
export function crawl(c, x0, x1, y, S, t, a = 1) {
  if (a <= 0 || x0 - x1 < 4) return; const D = x0 - x1, py = (x) => y + sin(x * 0.028 / S * 1.6 - t * 5) * 3.4 * S; for (const [col, e] of [['#7a48c4', 1.6 * S], ['#0a0618', 0]]) { c.fillStyle = col; c.globalAlpha = a; for (let i = 0; i < D; i += 2) { const u = i / D, h = lerp(13, 6.5, sm(u * 1.4)) * S + e * 2; c.fillRect(round(x0 - i), round(py(x0 - i) - h / 2), 3, round(h)); }
    const Y = py(x1); blob2(c, x1, Y, 15 * S + e, 7.4 * S + e, col); for (let i = 0; i < 5; i++) { const q = i / 4 - 0.5, st = sin(t * 17 + i * 2.1), L = (i === 4 ? 17 : 27 + st * 6) * S, dy = q * 17 * S, n = 16; for (let j = 0; j <= n; j++) { const u = j / n, r = (3.3 * (1 - u * 0.75)) * S + e, lift = sin(u * PI) * (4 + st * 3) * S; c.fillRect(round(x1 - 8 * S - u * L), round(Y + dy * (0.5 + u * 0.8) - lift - r * 0.7), max(2, round(L / n) + 1), max(1, round(r * 1.4))); } } } c.globalAlpha = 1;
}
const blob2 = (c, x, y, rx, ry, col) => { c.fillStyle = col; for (let j = -floor(ry); j <= ry; j++) { const w = rx * sqrt(max(0, 1 - (j / ry) ** 2)); c.fillRect(round(x - w), round(y + j), round(2 * w), 1); } };
// Greppet: klor som reser sig ur en pöl kring (x, y). h = höjd, u = 0..1 hur högt de rest sig, g = 0..1 hur hårt de kramar. front: de främre
export function clutch(c, x, y, S, h, u, g, t, front, a = 1) {
  if (u <= 0 || a <= 0) return; c.globalAlpha = a; if (!front) { blob2(c, x, y, 52 * S * sm(u * 2) + 2, 9 * S * sm(u * 2) + 2, '#7a48c4'); blob2(c, x, y, 52 * S * sm(u * 2), 9 * S * sm(u * 2), '#0a0618'); }
  for (const [b, dy, hh, f] of front ? [[-31, 6, 0.8, 0], [4, 9, 0.62, 1], [37, 6, 0.86, 2]] : [[-46, -2, 1.02, 3], [48, -2, 1.1, 4], [22, -6, 1.24, 5]]) { const n = 30, L = h * hh * u, P = []; for (let i = 0; i <= n; i++) { const q = i / n, sd = b < 0 ? -1 : 1; P.push([x + b * S * (1 - 0.95 * g * q ** 2.2) + sd * sin(q * PI) * lerp(15, 7, g) * S + sin(t * 9 + f) * q * 1.4 * S, y + dy * S - L * (sin(q * PI * 0.62) / sin(PI * 0.62)) + g * q ** 4 * 10 * S, (9.6 * (1 - q) ** 0.85 * (1 + 0.16 * max(0, sin(q * 19))) + 0.5) * S * min(1, u * 1.5)]); }
    for (const [col, e] of [['#8a54d8', 1.7 * S], ['#0a0618', 0]]) for (const [X, Y, r] of P) blob(c, X, Y, r + e, col); c.fillStyle = '#4a2f86'; for (let i = 2; i < n - 5; i++) { const [X, Y, r] = P[i]; c.fillRect(round(X - r * 0.62), round(Y - 1), max(1, round(r * 0.3)), 7); } } c.globalAlpha = 1;
}

export class ShadowLayer extends MechLayer {
  constructor(bt, boom) {
    super(bt, boom, { back: voidland, lit: newShadowLit, k: (W, H) => min(1, (W * 0.44) / 300, (bt.groundY * 2 - 30) / 372), dust: ['#1c1038', '#5a3a90'], rock: ['#2a1a50', '#8a5cd0'] });
    const { W, H, S, k } = this; this.lw = min(W, round(600 * k)); this.lx = min(W - this.lw, max(0, round(this.x - 330 * k))); this.lit = newShadowLit(this.lw, H); this.dark = deepen(this.night); this.isles = makeIsles(S, W / H);
    // ett lager framför hjälten också: fingrarna som griper om honom, och mörkret
    this.top = document.createElement('canvas'); this.top.className = 'hd'; this.top.width = W; this.top.height = H; bt.$('.fg').after(this.top); this.tc = this.top.getContext('2d'); this.wet = false;
    this.rg = 0; this.shown = 0; this.lv = 0; this.lu = 0; this.lvAt = -9; this.hitAt = -9; this.fit = 0; this.fitAt = -9; this.col = 0;
  }
  // Boken: 0 svagt, 1 järngrått, 2 stålvitt, 3 guld
  glow(n = 0) { n = cl(n, 0, 3); if (n > this.lv) this.lvAt = this.last; this.lv = n; }
  // Hur stor han får vara för att kronan ska gå fri från raderna högst upp. Scenen visar nederdelen av bilden (object-position i style.css).
  room() { const el = this.bg.parentElement, hud = this.bt.$('.hud'), cw = el.clientWidth, ch = el.clientHeight; if (!cw || !ch) return 1; const s = max(cw / this.W, ch / this.H), head = this.H - ch / s + (hud ? hud.offsetHeight : 42) / s; this.free = max(0, head); return cl((this.gy - head - 4) / (352 * this.k * 1.08), 0.46, 1); }
  sky(v) { v = round(v * 24) / 24; if (v === this.shown) return; this.shown = v; const b = this.bg.getContext('2d'); b.globalAlpha = 1; b.drawImage(this.night, 0, 0); if (v > 0) { b.globalAlpha = v; b.drawImage(this.dark, 0, 0); b.globalAlpha = 1; } }
  destroy() { super.destroy(); this.top.remove(); }
  draw(now, a, hurt, bf, m) {
    if (this.ms > 20 && (this.odd = !this.odd)) return;
    const t0 = performance.now(), { c, tc, W, H, gy, k, S, lit } = this, dt = min(0.1, max(0, now - this.last)); this.last = now; this.now = now; if (this.wet) { tc.clearRect(0, 0, W, H); this.wet = false; }
    if (now - this.fitAt > 0.5 || now < this.fitAt) { this.fitAt = now; const f = this.room(); this.fit = this.fit && now > 1 ? this.fit : f; this.fitTo = f; } this.fit += cl(this.fitTo - this.fit, -dt * 0.5, dt * 0.5); const fit = this.fit, K = k * fit;
    this.want = bf ? cl(bf.b.lit / bf.b.stones || 0) : cl(1 - m.hp / (m.maxHp || 1)); const old = this.dmg; if (this.dmg < this.want) this.dmg = this.want;
    const down = bf ? bf.defeated : !!m.deadAt && !(a && a.who === 'hero'), mad = !down && (bf && bf.pose ? bf.pose(a).phase === 2 : this.dmg > 0.62);
    const ea = !down && a && a.who === 'enemy' ? min(1, (now - a.t0) / a.dur) : 0, kind = a && a.who === 'enemy' ? a.kind || 0 : 0; if (!ea && this.ev.size) this.ev.clear();
    this.rg += cl((mad ? 1 : 0) - this.rg, -dt * 1.4, dt * 0.9); const rg = this.rg, d = down ? now - (this.fell ?? now) : 0; this.sky(down ? rg * 0.8 : rg);
    this.lu += cl((down ? 3 : this.lv) - this.lu, -dt * 3, dt * 5); const lu = this.lu, [r, g, b, la] = bookCol(lu), rgb = `${r | 0},${g | 0},${b | 0}`, pop = max(0, 1 - (now - this.lvAt) / 0.5);
    const hx = this.bt.heroX * 2 + 6, bx = this.bt.heroX * 2 + 54, by = max(gy - 140, min(gy - 78, (this.free || 0) + 26)) + sin(now * 1.7) * 4, X = this.x, bc = [X - 5 * K, gy - 200 * K]; if (mad) this.once2('mad', () => { this.boom('roar', { vol: 0.5 }); this.bt.shake = max(this.bt.shake, 7); });
    // posen
    let p, o = { rage: rg }, sink = 0; const hd = now - this.hitAt;
    if (down) {
      if (this.fell === null) { this.fell = now; this.boom('glare'); this.lit0 = null; } const u = sm(seg(d, 0, 0.45)), q = seg(d, 0.95, 1.75); sink = q * q; p = shieldPose(now, u, { rage: rg, size: 1 + rg * 0.08 - 0.12 * u, fray: 0.12 * u + 0.3 * q, light: 1, arms: 0.42 * (1 - u), shard: d < 1.2 ? 1 : 0, rise: 1 - sink });
      if (d > 0.95) this.once2('sink', () => { this.boom('inhale', { vol: 0.8 }); for (let i = 0; i < 26; i++) this.words.push({ t0: now + hash(i, 1) * 0.9, x: X + (hash(i, 2) - 0.5) * 170 * K, vx: (hash(i, 3) - 0.6) * 150, vy: -80 - hash(i, 4) * 100, ch: 'ABCDEFGHIKLMNOPRSTUWYABCDE'[i], col: ['#ffd84a', '#ffffff', '#8fe4ff', '#ff9ac4'][i % 4] }); }); if (d > 2.25) this.once2('say', () => { if (this.bt.play) { try { this.bt.play('audio/boss/s7-notyet.mp3'); } catch (e) {} } }); if (d > 1.25) this.once2('free', () => this.boom('chime')); if (d > 3.3) this.once2('got', () => this.boom('chime', { vol: 0.6 }));
    } else if (ea && kind === 1) { p = darkPose(now, ea, o); this.once('i', () => this.boom('inhale', { vol: 0.7 })); if (ea > 0.24) this.once('s', () => { this.boom('shut', { vol: 0.7 }); this.boom('thump'); }); if (ea > 0.33) this.once('e', () => this.boom('eyes', { vol: 0.9 })); if (ea > 0.48) this.once('h', () => { this.boom('thump', { vol: 1.2 }); this.bt.shake = max(this.bt.shake, 10); }); if (ea > 0.68) this.once('c', () => { this.boom('crack'); this.boom('chime', { vol: 0.5 }); this.bt.shake = max(this.bt.shake, 7); }); }
    else if (ea) { p = handPose(now, ea, o); this.once('i', () => this.boom('whirr', { vol: 0.5 })); if (ea > 0.2) this.once('r', () => this.boom('sand', { vol: 0.5 })); if (ea >= GRIP - 0.05) this.once('g', () => { this.boom('thump'); this.boom('splat', { vol: 0.4 }); this.bt.shake = max(this.bt.shake, 8); this.puff(hx, gy, 12, 0.9); }); }
    else { p = loom(now, o); if (bf && (bf.talk || bf.mouth)) Object.assign(p, { eye: 1.05 + 0.25 * abs(sin(now * 9)), handF: [-130 + sin(now * 2) * 8, -160 + cos(now * 1.7) * 8], curl: 0.35, head: [sin(now * 1.9) * 0.05, -3, 1] }); }
    if (hurt > 0 && !down && this.hurtN !== m.hurtAt) { this.hurtN = m.hurtAt; this.hitAt = now; this.boom('hit', { vol: 0.5 }); this.boom('glare', { vol: 0.5 }); if (this.dmg > old) this.boom('chime', { vol: 0.5 }); }
    const hit = !down && now - this.hitAt < 1.35 && now >= this.hitAt, hq = hit ? now - this.hitAt : 9; if (hit) { const f = sm(seg(hq, 0, 0.07)) * (1 - sm(seg(hq, 0.42, 1.2))), j = exp(-hq * 5); p.fray = 0.52 * f; p.light = 1 - seg(hq, 0.5, 1.15); p.lean = (p.lean || 0) + 0.15 * j; p.head = [p.head[0] + 0.16 * j, p.head[1] + 8 * j, p.head[2]]; p.lid = max(p.lid, 0.75 * j); p.wind += 0.8 * j; }
    // bakgrunden: öarna, som får färg när han är borta
    this.col = down ? sm(seg(d, 1.9, 3.7)) : 0; c.globalAlpha = 1; c.clearRect(0, 0, W, H); drawIsles(c, this.isles, W, H, S, now, this.col); if (rg > 0.02 && !down) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(20,10,50,${0.4 * rg})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
    // hjältens ljus på marken
    for (const [m2, z] of [[1, 0.1], [0.66, 0.12], [0.36, 0.14]]) { const R = (90 + la * 130) * S * 0.62 * m2 * (1 + pop * 0.3), Q = R * 0.17; c.fillStyle = `rgba(${rgb},${z * (0.4 + la)})`; for (let j = -floor(Q); j <= Q; j += 1) { const w = R * sqrt(1 - (j / Q) ** 2); c.fillRect(round(hx + 14 - w), gy + j + 2, round(2 * w), 1); } } shine(c, hx + 10, gy - 66, (110 + la * 60 + pop * 60) * S * 0.62, rgb, 0.16 + la * 0.24 + pop * 0.3);
    const sh = this.bt.shake > 0.7 ? round((random() - 0.5) * this.bt.shake * 0.6) : 0, gone = down && d > 1.75;
    if (hit) { const f = (1 - seg(hq, 0.3, 0.8)) * (0.5 + la * 0.5), u = sm(seg(hq, 0, 0.09)); beam(c, bx, by, X + 230 * K, bc[1] + 14, 8 * S, 62 * K, rgb, f, u); shine(c, bc[0], bc[1], 230 * K, rgb, 0.85 * f); } if (down && d < 1.8) { const f = sm(seg(d, 0, 0.35)) * (1 - seg(d, 1.35, 1.8)); beam(c, bx, by, X + 260 * K, gy - 130 * K, 10 * S, 130 * K, '255,220,120', f, sm(seg(d, 0, 0.3))); shine(c, bc[0], gy - 150 * K, 290 * K, '255,224,140', 0.8 * f); }
    // han själv
    const look = ea && !kind ? 0.6 * sm(seg(ea, 0, 0.2)) * (1 - seg(ea, 0.7, 1)) : 0; pool(c, X + 6 * K + sh, gy + 4, (150 + rg * 26) * K * (down ? 1 - 0.35 * seg(d, 1.7, 2.2) : 1), K, now, down ? 1 - seg(d, 1.8, 2.2) : 1, look);
    if (!gone) {
      lit.clear(); lit.push(X - this.lx + sh, gy + 4, 0, K); const at = drawShadow(lit, now, p), am = (down ? 1 - seg(d, 0.2, 1.1) : 1) * (hit ? 1 - 0.7 * (p.fray / 0.52) : 1); lit.pop(); const L = this.lx, pts = shardLight(at, K, p); if (la > 0.3) pts.push({ x: bx - L, y: by, z: 90 * k, r: (420 + la * 260) * S * 0.62, c: [r, g, b].map((v) => v / 255 * (la - 0.15) * (1 + pop)) });
      const im = lit.shade({ ...mixLight(rg), flash: now < m.flashUntil ? 0.3 : 0, pts }); fumes(c, at, K, now, L, true, am, rg); if (sink > 0) c.drawImage(im, 0, 0, this.lw, gy + 6, L, 0, this.lw, gy + 6); else c.drawImage(im, L, 0); fumes(c, at, K, now, L, false, am, rg); if (!(sink > 0.6)) halo(c, at, K, p, 1, L, shine); this.at = at;
    }
    if (hit) for (let i = 0; i < 24; i++) { const q = cl((hq - hash(i, 71) * 0.1) / 1.2), o1 = sin(sqrt(q) * PI), x = X + (hash(i, 72) - 0.5) * 170 * K, y = gy - (30 + hash(i, 73) * 260) * K, r1 = (4 + hash(i, 74) * 9) * K * (0.4 + o1 * 0.6); if (q <= 0 || q >= 1) continue; const Q = x + o1 * (60 + hash(i, 75) * 170) * K, Y = y + o1 * (hash(i, 76) - 0.6) * 110 * K; flake(c, Q, Y, r1, hash(i, 77) * 0.8 - 0.4 + o1 * (hash(i, 78) - 0.5) * 3, i, hq < 0.6 ? '#ffe39a' : '#6a3fb0'); }
    if (gone) this.glide(d, now, K);
    if (down && d > 1.2) { const q = sm(seg(d, 1.2, 3.2)), x = lerp(X - 5 * K, hx + 74, q), y = lerp(gy - 190 * K, gy - 66, q) - sin(q * PI) * 70 * K + sin(now * 2) * 3 * q; for (let i = 1; i < 9; i++) { const v = q - i * 0.03; if (v <= 0 || q >= 1) break; const Q = sm(v); c.fillStyle = i % 2 ? '#fff2b0' : '#ffd45a'; const s = max(1, round((9 - i) * 0.5)); c.fillRect(round(lerp(X - 5 * K, hx + 74, Q) + (hash(i, floor(now * 9)) - 0.5) * 12), round(lerp(gy - 190 * K, gy - 66, Q) - sin(Q * PI) * 70 * K + (hash(i + 5, floor(now * 9)) - 0.5) * 12), s, s); } shardAt(c, x, y, S * 0.9, now, 1); }
    book(c, bx, by, S * 0.95 * (1 + pop * 0.18), now, lu);
    // slagen
    if (ea && !kind) { const go = sm(seg(ea, 0.1, 0.38)), back = sm(seg(ea, 0.72, 0.95)), x0 = X - 128 * K, x1 = lerp(lerp(x0, hx + 34 * S, go), x0, back), u = sm(seg(ea, 0.36, GRIP)) * (1 - sm(seg(ea, 0.66, 0.78))), g1 = sm(seg(ea, GRIP - 0.05, GRIP + 0.02)) * (1 - seg(ea, 0.62, 0.7)); crawl(c, x0, x1, gy + 5, S * 0.72, now); if (u > 0) { this.wet = true; clutch(c, hx + 4, gy + 4, S * 0.86, 104 * S * 0.62 * 1.25, u, g1 * (0.85 + 0.15 * sin(now * 14)), now, false); clutch(tc, hx + 4, gy + 4, S * 0.86, 104 * S * 0.62 * 1.25, u, g1 * (0.85 + 0.15 * sin(now * 14)), now, true); } }
    if (ea && kind === 1) { this.wet = true; const cu = sm(seg(ea, 0.02, 0.26)), R = 96 * S * 0.72 * (1 + 0.06 * sin(now * 7) - 0.24 * max(0, 1 - abs(ea - 0.5) / 0.05)), cy = gy - 58, br = seg(ea, 0.68, 0.94); if (br <= 0) { cover(tc, W, H, hx + 6, cy, lerp(W * 1.05, R, cu), now); const e = sm(seg(ea, 0.32, 0.38)), z = lerp(1.5, 2.15, sm(seg(ea, 0.34, 0.66))) * S * min(1, fit * 1.25); if (e) eyes(tc, lerp(X, W * 0.6, sm(seg(ea, 0.34, 0.66))), lerp(gy - 262 * K, gy - 150 * S * 0.8 * (0.5 + fit * 0.5), 0.5), z, now, e, ea > 0.44 && ea < 0.47 ? 0.95 : 0.1); } else { shatter(tc, W, H, hx + 6, cy, br); shine(tc, hx + 6, cy, 260 * S * (0.3 + br), rgb, 0.8 * (1 - br)); } }
    this.particles(now); this.letters(now); this.ms = this.ms * 0.94 + (performance.now() - t0) * 0.06;
  }
  // Den långa skuggan som glider bort mot horisonten
  glide(d, now, K) {
    const { c, W, H, gy, lit, S } = this; if (!this.lit0) { lit.clear(); lit.push(this.lw / 2, H - 4, 0, K); const at = drawShadow(lit, now, loom(1, { arms: 0, shard: 0, eye: 0 })); lit.pop(); this.lit0 = mask(lit.shade({ ...LIGHT, pts: [] })); this.eye0 = [at.eyeN, at.eyeF].map(([x, y]) => [x - this.lw / 2, y - H + 4]); }
    const q = seg(d, 1.75, 4.1), e = q * q * 0.6 + q * 0.4, g = sm(seg(d, 1.7, 2.1)), z = lerp(1, 0.1, e ** 0.8), x = lerp(this.x, W * 0.62, e) + sin(d * 3) * 8 * z, y = lerp(gy + 4, H * 0.635, e ** 0.7), u = [lerp(0.5, 0.2, e) * z * g, lerp(0.46, 0.5, e) * z * g], v = [0.56 * z, 0.05 * z], a = 1 - seg(d, 3.8, 4.2); flat(c, this.lit0, this.lw / 2, H - 4, x, y, [u[0], -u[1]], v, a * 0.94); flatEyes(c, this.eye0, x, y, [u[0], -u[1]], v, S * max(0.4, z), a * g);
  }
}
