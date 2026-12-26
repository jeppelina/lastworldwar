// The Shivering Giant i striden: samma slags lager som maskinens (mech-layer.js), i snölandskapet från filmen.
// Slag 0: nysningen. Han drar in luft tills bröstet spänner, luvan flyger och en snöstorm far mot hjälten. Slag 1: snöbollen, som
// växer i handen och kastas. Vid träff spricker is från ryggen och luvan hoppar. När han är besegrad tinar han: kristallerna
// smälter, gryningen kommer, orden släpps fria och han sätter sig med en varm mugg.
import { MechLayer } from './mech-layer.js';
import { newGiantLit, drawGiant, stand, GLOW } from './giant-fig.js';
import { winter, flakes } from './winter.js';
import { glow, cl, lerp, sm, seg, hash } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, random, sqrt } = Math;
const HIT = 0.47;
export const LIGHT = { amb: [0.27, 0.3, 0.48], dirs: [{ d: [-0.7, -0.55, 0.6], c: [0.78, 0.82, 0.92] }, { d: [0.8, -0.5, 0.12], c: [0.25, 1.0, 0.72], rim: true }, { d: [0, 1, 0.3], c: [0.18, 0.24, 0.42] }] };
export const DAWN = { amb: [0.4, 0.34, 0.42], dirs: [{ d: [-0.7, -0.5, 0.6], c: [1.0, 0.8, 0.66] }, { d: [0.8, -0.5, 0.12], c: [1.0, 0.6, 0.5], rim: true }, { d: [0, 1, 0.3], c: [0.3, 0.24, 0.3] }] };

// Nysningen. v: 0..1, smällen kommer vid HIT - 0.05
export function sneezePose(t, v) {
  const i = sm(seg(v, 0.02, 0.36)), e = seg(v, 0.4, 0.44), r = sm(seg(v, 0.74, 1)), q = i * (1 - e), s = e * (1 - r), up = seg(v, 0.41, 0.72), h = up < 1 ? sin(up * PI) : 0, tr = q * sin(t * 48) * 0.012;
  return stand(1, { head: [0.4 * q - 0.3 * s + tr, 16 * q - 26 * s, -6 * q + 12 * s], lean: -0.05 + 0.17 * q - 0.17 * s, puff: q, nose: 2.2 * q + s, lid: q > 0.45 || s > 0.4 ? 1 : 0.18, brow: lerp(0.85, -0.5, q), talk: 0.55 * q + 1.35 * s, wind: 0.15 + 1.1 * s, hat: [16 * h, -64 * h, 0.5 * h], handF: [-106 + 34 * q + 24 * s, -76 - 74 * q + 8 * s], handN: [98 + 14 * q + 28 * s, -74 - 64 * q - 34 * s], shiver: q * 0.35, crack: s * 0.6 });
}
// Snöbollen: handen med bollen går upp bakom axeln, den andra pekar ut hjälten, och så kastet
export function throwPose(t, v) {
  const u = sm(seg(v, 0.03, 0.26)), f = seg(v, 0.33, 0.42), r = sm(seg(v, 0.62, 1)), w = u * (1 - f), s = f * (1 - r);
  return stand(1, { head: [0.1 * w - 0.12 * s + sin(t * 1.2) * 0.02, 0, 4 * s], lean: -0.05 + 0.15 * w - 0.22 * s, handN: [lerp(98, 132, w) - 150 * s, lerp(-74, -272, w) - 62 * s], bendN: 1, nFront: s > 0.25, handF: [-106 - 46 * w + 20 * s, -76 - 104 * w + 6 * s], brow: 1, lid: 0.12, talk: 0.5 * w + 1 * s, glare: GLOW + 0.25 * (w + s), wind: 0.15 + 0.4 * s });
}
export function warmPose(t, d) { const m = sm(seg(d, 0.2, 1.1)), l = sm(seg(d, 1.3, 2.1)), h = d > 1.0 ? 1 : 0, ha = h * (0.5 + 0.5 * sin(t * 9)) * (d < 4 ? 0.8 : 0.15), sip = d > 5 ? sm(seg((d - 5) % 6, 3, 3.5)) * (1 - sm(seg((d - 5) % 6, 4.5, 5))) : 0;
  return { head: [sin(t * 1.3) * 0.04 * h + 0.1 * sip, 0, ha * -3], lean: -0.03 + sin(t * 1.1) * 0.012, shiver: (1 - m) * 0.9, crys: 1 - m, sit: l, happy: h, glare: GLOW * (1 - m), lid: h ? 0 : lerp(0.2, 0.7, m), brow: lerp(0.4, -0.7, m), talk: h ? ha : 0.3, mug: d > 1.9, handF: [lerp(-106, -92, l) + 26 * sip, lerp(-76, -118, l) - 34 * sip], handN: [lerp(98, 92, l), lerp(-74, -58, l)], wind: 0.06, nodrop: d > 1 }; }

// En snöboll med skugga och gropar
export function snowball(c, x, y, r, rot = 0) { for (const [m, o, col] of [[1, 0, '#6f8cc8'], [0.93, -0.06, '#a4c0ea'], [0.74, -0.18, '#dcebff'], [0.42, -0.34, '#ffffff']]) { c.fillStyle = col; const q = r * m; for (let j = -floor(q); j <= q; j++) { const w = sqrt(max(0, q * q - j * j)); c.fillRect(round(x + o * r - w), round(y + o * r + j), round(2 * w), 1); } } c.fillStyle = '#8fb0e0'; for (let i = 0; i < 6; i++) { const a = rot + i * 2.4, d = r * (0.25 + hash(i, 4) * 0.5), s = max(2, round(r * 0.13)); c.fillRect(round(x + cos(a) * d), round(y + sin(a) * d), s, max(1, s >> 1)); } }
// Snöstormen ur munnen: en kon med strimmor, flingor och isskärvor. a: styrka 0..1
export function blizzard(c, x, y, hx, hy, S, t, a, len = 1) {
  if (a <= 0) return; const dx = hx - x, dy = hy - y, D = Math.hypot(dx, dy), ux = dx / D, uy = dy / D, L = D * 1.25 * len;
  for (const [n, col, al, wd] of [[16, '#8fc4f4', 0.35, 13], [20, '#d8ecff', 0.55, 7], [16, '#ffffff', 0.9, 3]]) { c.fillStyle = col; for (let i = 0; i < n; i++) { const p = (hash(i, wd) + t * (2.1 + hash(i, 5))) % 1, s = p * L, sp = (hash(i, wd + 1) - 0.5) * 2, o = sp * (10 + s * 0.3), l = (20 + hash(i, 7) * 46) * S * (0.4 + p), h = max(1, round(wd * S * (0.3 + p) * (0.5 + hash(i, 8)))); c.globalAlpha = a * al * (1 - p * 0.5); for (let j = 0; j < l; j += 3) { const X = x + ux * (s + j) - uy * o, Y = y + uy * (s + j) + ux * o + j * sp * 0.24; c.fillRect(round(X), round(Y - h / 2), 4, h); } } }
  c.globalAlpha = a; for (let i = 0; i < 13; i++) { const p = (hash(i, 31) + t * 2.6) % 1, s = p * L, o = (hash(i, 32) - 0.5) * (16 + s * 0.5), X = x + ux * s - uy * o, Y = y + uy * s + ux * o, r = (4 + hash(i, 33) * 6) * S * (0.5 + p); for (let j = -r; j <= r; j++) { const w = (1 - abs(j) / r) * r * 0.42; c.fillStyle = '#2f66b8'; c.fillRect(round(X + j - 1), round(Y - w - 1), 2, round(2 * w) + 2); c.fillStyle = j < 0 ? '#e8fbff' : '#6cc0f0'; c.fillRect(round(X + j), round(Y - w), 1, max(1, round(2 * w))); } } c.globalAlpha = 1; glow(c, x, y, 60 * S, '190,235,255', 0.5 * a);
}

export class GiantLayer extends MechLayer {
  constructor(bt, boom) { super(bt, boom, { back: winter, lit: newGiantLit, k: (W, H) => min(1, (W * 0.44) / 290, (bt.groundY * 2 - 75) / 345), dust: ['#9ab8e4', '#f4f9ff'], rock: ['#4a94dc', '#d8f6ff'] }); this.hatAt = -9; }
  ice(x, y, n, v = 220) { this.spray(x, y, n, { v, kind: 'rock', s: 4, g: 560, dur: 0.9 }); }
  draw(now, a, hurt, bf, m) {
    if (this.ms > 20 && (this.odd = !this.odd)) return;
    const t0 = performance.now(), { c, W, H, gy, k, S, lit } = this, dt = min(0.1, max(0, now - this.last)); this.last = now; this.now = now;
    this.want = bf ? cl(bf.b.lit / bf.b.stones) : 0; const old = this.dmg; if (this.dmg < this.want) this.dmg = this.want;
    const ea = a && a.who === 'enemy' ? min(1, (now - a.t0) / a.dur) : 0, kind = a && a.who === 'enemy' ? a.kind || 0 : 0, down = bf && bf.defeated; if (!ea && this.ev.size) this.ev.clear();
    let p, storm = 0, ball = -1; const hx = this.bt.heroX * 2 + 14, hy = gy - 58;
    if (down) {
      if (this.fell === null) { this.fell = now; this.boom('crack'); this.ice(this.x + 30 * k, gy - 270 * k, 26); } const d = now - this.fell; p = warmPose(now, d);
      if (d > 0.5) this.once2('ice', () => { this.boom('freeze'); this.ice(this.x + 60 * k, gy - 230 * k, 22, 180); }); if (d > 1.0) this.once2('ok', () => { this.boom('joy'); for (let i = 0; i < 26; i++) this.words.push({ t0: now + hash(i, 1) * 0.9, x: this.x - 60 * k + (hash(i, 2) - 0.5) * 150 * k, vx: (hash(i, 3) - 0.55) * 130, vy: -70 - hash(i, 4) * 100, ch: 'ABCDEFGHIKLMNOPRSTUWY'[i % 21], col: ['#ffd84a', '#ffffff', '#7fe9ff', '#ff9a7a'][i % 4] }); }); if (d > 1.95) this.once2('sit', () => { this.boom('thump', { vol: 0.8 }); this.puff(this.x, gy, 26, 1.2); this.bt.shake = 7; });
      if (d > 1.2 && this.dawn < 1) { if (!this.day) this.day = winter(W, H, round(H * 0.62), S, { dawn: 1 }); this.dawn = min(1, this.dawn + dt * 0.5); const b = this.bg.getContext('2d'); b.globalAlpha = 1; b.drawImage(this.night, 0, 0); b.globalAlpha = this.dawn; b.drawImage(this.day, 0, 0); b.globalAlpha = 1; }
    } else if (ea && kind === 1) { p = throwPose(now, ea); this.once('i', () => this.boom('freeze', { vol: 0.6 })); ball = ea; if (ea > 0.35) this.once('w', () => this.boom('wings', { vol: 0.6 })); if (ea >= 0.485) this.once('hit', () => { this.boom('splat'); this.puff(hx, gy - 24, 26, 1.1, -30); this.puff(hx, gy, 12, 1); this.bt.shake = max(this.bt.shake, 10); }); }
    else if (ea) { p = sneezePose(now, ea); this.once('i', () => this.boom('inhale', { vol: 0.8 })); if (ea >= 0.41) { storm = seg(ea, 0.41, 0.44) * (1 - seg(ea, 0.68, 0.78)); this.once('s', () => { this.boom('sneeze', { vol: 0.8 }); this.bt.shake = max(this.bt.shake, 12); }); if (ea >= HIT) this.once('h', () => this.puff(hx, gy, 18, 1)); } }
    else { p = stand(now); if (p.shiver > 0.5) this.once2('b' + floor(now / 7), () => this.boom('teeth', { vol: 0.35 })); if (bf && (bf.talk || bf.mouth)) { p = stand(1, { talk: 0.25 + 0.6 * abs(sin(now * 10)), shiver: 0.3, head: [sin(now * 3) * 0.03, 0, 0], handN: [104, -118 + 8 * sin(now * 5)], handF: [-116, -116 - 8 * sin(now * 5)], wind: 0.15, glare: GLOW }); } }
    const late = this.dmg > 0.62 && !down; if (late) { p.crack = max(p.crack || 0, 0.7 + 0.3 * sin(now * 5)); p.glare = (p.glare || 0) + 0.12; p.brow = p.brow > 0 ? 1 : p.brow; }
    if (hurt > 0 && !down && this.hurtN !== m.hurtAt) { this.hurtN = m.hurtAt; this.hatAt = now; this.boom('hit', { vol: 0.6 }); this.boom('crack', { vol: 0.6 }); this.ice(this.x + 10 * k, gy - 240 * k, this.dmg > old ? 24 : 12); this.puff(this.x - 30 * k, gy - 190 * k, 8, 0.6, -20); }
    if (hurt > 0 && !down) { p.lean = (p.lean || 0) + hurt * 0.12; p.head = [p.head[0] + hurt * 0.22, hurt * 8, 0]; p.lid = 1; p.talk = 0.8 * hurt; }
    const hd = now - this.hatAt; if (hd < 0.75 && !down) p.hat = [10 * sin(hd / 0.75 * PI), -52 * sin(hd / 0.75 * PI), sin(hd / 0.75 * PI) * 0.35]; else if (hd < 0.95) this.once2('hat' + this.hatAt, () => this.boom('pop', { vol: 0.5 }));
    if (!down) p.dmg = this.dmg;
    c.globalAlpha = 1; c.clearRect(0, 0, W, H); if (down && now - this.fell > 1.2) { const w = 150 * k * sm(seg(now - this.fell, 1.2, 4)); for (const [f, col] of [[1, 'rgba(90,150,210,.75)'], [0.86, 'rgba(150,214,240,.85)']]) { c.fillStyle = col; for (let j = -8; j <= 8; j++) { const q = w * f * sqrt(1 - (j / 8) ** 2); c.fillRect(round(this.x - q), gy + 4 + j, round(2 * q), 1); } } }
    c.fillStyle = 'rgba(36,52,120,.42)'; for (let j = -7; j <= 7; j++) { const w = 118 * k * sqrt(1 - (j / 7) ** 2); c.fillRect(round(this.x - w + 6), gy + j + 1, round(2 * w), 1); }
    const sh = this.bt.shake > 0.7 ? round((random() - 0.5) * this.bt.shake * 0.6) : 0; lit.clear(); lit.push(this.x - this.lx + sh, gy + 5, 0, k); const at = drawGiant(lit, now, p); lit.pop(); const g = p.lid > 0.94 || p.happy ? 0 : p.glare || 0, X = (q) => q[0] + this.lx, w = this.dawn, mx = (A, B) => A.map((v, i) => lerp(v, B[i], w)), LT = w ? { amb: mx(LIGHT.amb, DAWN.amb), dirs: LIGHT.dirs.map((d, i) => ({ ...d, c: mx(d.c, DAWN.dirs[i].c) })) } : LIGHT;
    c.drawImage(lit.shade({ ...LT, flash: now < m.flashUntil ? 0.5 : 0, pts: g ? [{ x: at.eyeN[0] - 20 * k, y: at.eyeN[1] + 14 * k, z: 34 * k, r: 100 * k, c: [0.03 * g, 0.16 * g, 0.28 * g] }] : [] }), this.lx, 0);
    if (g) for (const e of [at.eyeN, at.eyeF]) glow(c, X(e), e[1], 40 * k * (0.55 + 0.4 * g), '70,190,255', 0.75 * g);
    if (!ea && !hurt && !down) this.breath(X(at.mouth), at.mouth[1], now); if (at.mug) for (let i = 0; i < 4; i++) { const q = (now * 0.45 + i / 4) % 1, r = (3 + q * 5) * k; c.globalAlpha = 0.7 * (1 - q); c.fillStyle = '#fff'; c.fillRect(round(X(at.mug) + sin(q * 7 + i) * 6 * k - r), round(at.mug[1] - q * 46 * k), round(2 * r), max(2, round(r))); c.globalAlpha = 1; }
    if (ball >= 0) { const gr = sm(seg(ball, 0.05, 0.3)), f = seg(ball, 0.385, 0.485), r = 40 * k * gr, x0 = X(at.handN) + 6 * k, y0 = at.handN[1] - 30 * k; if (f <= 0) { if (gr > 0.03) snowball(c, x0, y0, r, now); this.from = [x0, y0]; if (gr < 1) flakesTo(c, x0, y0, 70 * k, now, 14); } else if (f < 1) { const [fx, fy] = this.from || [x0, y0], bx = lerp(fx, hx, f), by = lerp(fy, hy, f) - sin(f * PI) * 34 * k; for (let i = 3; i > 0; i--) { c.globalAlpha = 0.22; snowball(c, bx + i * 22 * k, by - i * 9 * k, r * (1 - i * 0.12), now * 9); } c.globalAlpha = 1; snowball(c, bx, by, r, now * 9); } }
    if (storm) blizzard(c, X(at.mouth) - 8 * k, at.mouth[1], hx, hy + 6, S, now, storm); this.particles(now); this.letters(now); flakes(c, W, H, now, w ? round(34 * (1 - w)) : 38, S, storm ? 1.1 : 0.4, 0.9); this.ms = this.ms * 0.94 + (performance.now() - t0) * 0.06;
  }
  // Andedräkten som ryker ur munnen
  breath(x, y, now) { const { c, k } = this, q = (now * 0.42) % 1; if (q > 0.7) return; for (let i = 0; i < 4; i++) { const u = q - i * 0.05; if (u < 0) continue; const r = (4 + u * 20) * k; c.globalAlpha = 0.5 * (1 - u / 0.7); c.fillStyle = i % 2 ? '#e8f4ff' : '#b4d0f0'; const X = x - (14 + u * 74 + i * 7) * k, Y = y + (4 + u * 16 + sin(i * 2 + now) * 5) * k; for (let j = -floor(r * 0.6); j <= r * 0.6; j++) { const w = r * sqrt(max(0, 1 - (j / (r * 0.6)) ** 2)); c.fillRect(round(X - w), round(Y + j), round(2 * w), 1); } } c.globalAlpha = 1; }
}
// Flingor som sugs in mot en punkt
export function flakesTo(c, x, y, r, t, n) { c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const u = 1 - (hash(i, 3) + t * 2.4) % 1, a = hash(i, 6) * 7 + u * 1.5; c.fillRect(round(x + cos(a) * r * u), round(y + sin(a) * r * u), 3, 3); } }
