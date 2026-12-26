// The Mumbling Witch i striden: samma slags lager som maskinens (mech-layer.js), i träsket från filmen. Hon har ingen egen
// spelmekanik, så striden är en vanlig frågestrid: skadorna följer hennes liv i stället för ordstenar (se showFor i boss/index.js).
// Slag 0: hon öser upp soppa och slungar den. Slag 1: hon fyller kinderna och mumlar en ström av bokstavsbubblor.
// Vid träff hoppar hatten och paddan. När hon är besegrad sväljer hon, soppan blir guld, orden släpps fria och nu hörs hon.
import { MechLayer } from './mech-layer.js';
import { newWitchLit, drawWitch, brew, soupCol, GLOW } from './witch-fig.js';
import { swamp, motes, fogStrip } from './swamp.js';
import { glow, cl, lerp, sm, seg, hash, drift } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, random, sqrt } = Math;
const HIT = 0.47;
export const LIGHT = { amb: [0.25, 0.31, 0.36], dirs: [{ d: [-0.7, -0.6, 0.55], c: [0.64, 0.8, 0.66] }, { d: [0.8, -0.5, 0.12], c: [0.8, 0.4, 1.1], rim: true }, { d: [0, 1, 0.3], c: [0.12, 0.26, 0.2] }] };
export const DAWN = { amb: [0.42, 0.36, 0.4], dirs: [{ d: [-0.7, -0.5, 0.6], c: [1.0, 0.82, 0.62] }, { d: [0.8, -0.5, 0.12], c: [1.0, 0.6, 0.6], rim: true }, { d: [0, 1, 0.3], c: [0.3, 0.26, 0.2] }] };
const css = (C, m) => `rgb(${C.map((v) => round(min(255, v * m * 255))).join(',')})`;

// Sleven: doppas, går bakåt över axeln och slungas fram. v: 0..1, soppan lämnar sleven vid 0.36 och landar vid 0.485
export function flingPose(t, v) {
  const u = sm(seg(v, 0.05, 0.27)), f = sm(seg(v, 0.31, 0.4)), r = sm(seg(v, 0.64, 0.98)), a = v < 0.64 ? lerp(-0.1, -2.35, u) - 2.4 * f : lerp(-4.75, -6.35, r);
  return brew(t, { stir: 0, lad: a, full: v > 0.08 && v < 0.36 ? 1 : 0, handN: [lerp(lerp(-10, 122, u) - 170 * f, -8, r), lerp(lerp(-150, -238, u) + 14 * f, -152, r)], lean: -0.05 + 0.13 * u * (1 - f) - 0.16 * f * (1 - r), head: [0.1 * u - 0.24 * f * (1 - r), 0, 0], brow: 1, lid: 0.08, glare: GLOW + 0.2 * u * (1 - r), talk: f * (1 - r) * 0.8, handF: [-150 - 14 * u, -190 - 30 * u], open: 1, wind: 0.1 + 0.4 * f * (1 - r) });
}
// Mumlet: hon drar in luft, kinderna sväller, och så forsar bubblorna ut
export function mumblePose(t, v) {
  const i = sm(seg(v, 0.02, 0.34)), e = seg(v, 0.38, 0.43), r = sm(seg(v, 0.76, 0.98)), q = i * (1 - e), s = e * (1 - r);
  return brew(t, { head: [0.16 * q - 0.2 * s + sin(t * 40) * 0.012 * q, 10 * q - 18 * s, -4 * q + 6 * s], lean: -0.05 + 0.1 * q - 0.12 * s, cheek: 0.85 + 0.55 * q - 0.25 * s, talk: s * (0.45 + 0.4 * abs(sin(t * 17))), brow: 1, lid: 0.1, glare: GLOW + 0.25 * s, handF: [-152 - 6 * i, -186 - 76 * i * (1 - r)], open: 1, wind: 0.08 + 0.5 * s, boil: 0.05 + 0.3 * s, gape: s * 0.7 });
}
// Segern: kinderna är på väg att spricka, hon sväljer, och nu hörs hon
export function freePose(t, d) {
  const g = seg(d, 1.0, 1.12), h = d > 1.45 ? 1 : 0, say = d > 1.7 && d < 3.1, b = d < 1 ? sin(t * 46) * (0.3 + d * 0.7) : 0, gulp = sin(seg(d, 1.0, 1.45) * PI);
  return brew(t, { head: [b * 0.02 + 0.14 * (1 - g) - 0.1 * gulp + sin(t * 1.4) * 0.05 * h, b, 8 * gulp - 6 * (1 - g)], cheek: d < 1 ? 1 + 0.45 * d : lerp(1.45, 0, g), happy: h, lid: h ? 0 : 0, brow: lerp(-0.3, -0.7, g), glare: GLOW * (1 - seg(d, 0.9, 1.4)), talk: say ? 0.3 + 0.5 * abs(sin(t * 11)) : h * 0.45, hue: lerp(d < 0.4 ? 1 : 0.9, 2, sm(seg(d, 1.0, 1.9))), boil: 0.6 * (1 - seg(d, 0.8, 1.6)), handF: [-140 + (h ? sin(t * 5) * 10 * (d < 5 ? 1 : 0.2) : 0), lerp(-190, -236, h)], open: 1, stir: h, lean: -0.04, wind: 0.04, dmg: 1 - sm(seg(d, 1.2, 2)), toad: [0, h ? -14 * max(0, sin(t * 6)) * (d < 4.5 ? 1 : 0) : 0, 0], look: [-0.5, 0.1] });
}
// En klick soppa med en bokstav i
export function glob(c, x, y, r, hue, ch, a = 0, S = 1) { const C = soupCol(hue); for (const [m, o, k] of [[1, 0, 0.35], [0.9, -0.05, 0.72], [0.66, -0.2, 1]]) { c.fillStyle = css(C, k); const q = r * m; for (let j = -floor(q); j <= q; j++) { const w = sqrt(max(0, q * q - j * j)) * (1 + 0.08 * sin(j * 0.5 + a * 3)); c.fillRect(round(x + o * r - w), round(y + o * r + j), round(2 * w), 1); } } if (ch) text(c, ch, x, y, r * 1.25, '#fff7d8', a * 0.4); c.fillStyle = '#fff'; c.fillRect(round(x - r * 0.5), round(y - r * 0.6), max(1, round(r * 0.22)), max(1, round(r * 0.16))); }
export function text(c, ch, x, y, s, col, a = 0) { c.save(); c.translate(round(x), round(y)); c.rotate(a); c.font = `800 ${round(s)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1c2440'; c.fillText(ch, max(1, s * 0.09), max(1, s * 0.11)); c.fillStyle = col; c.fillText(ch, 0, 0); c.restore(); }
// En såpbubbla med en bokstav
export function bubble(c, x, y, r, ch, violet) { const A = violet ? ['#7a3ac0', '#e8b8ff', 'rgba(170,90,230,.3)'] : ['#1f8a6a', '#c8ffd0', 'rgba(90,220,150,.3)']; c.fillStyle = A[2]; for (let j = -floor(r); j <= r; j++) { const w = sqrt(max(0, r * r - j * j)); c.fillRect(round(x - w), round(y + j), round(2 * w), 1); } const n = max(12, round(r * 5)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, up = sin(a) + cos(a) < -0.2; c.fillStyle = up ? A[1] : A[0]; const s = max(1, round(r * 0.13)); c.fillRect(round(x + cos(a) * r - s / 2), round(y + sin(a) * r - s / 2), s, s); } if (ch && r > 5) text(c, ch, x, y + 1, r * 1.25, '#ffffff'); c.fillStyle = '#fff'; c.fillRect(round(x - r * 0.5), round(y - r * 0.55), max(1, round(r * 0.28)), max(1, round(r * 0.16))); }
// Strömmen av bubblor från munnen till (hx, hy). u: sekunder sedan den började, len: hur länge den pågår
export function stream(c, x, y, hx, hy, k, u, len, n = 15) { const fly = 0.42; for (let i = 0; i < n; i++) { const t0 = i / n * len, q = (u - t0) / fly; if (q <= 0) continue; const e = 'BLMFUBMO'[i % 8]; if (q < 1) { const X = lerp(x, hx, q) , Y = lerp(y, hy, q * q) + sin(q * 7 + i * 1.7) * 20 * k * q - sin(q * PI) * 18 * k; bubble(c, X, Y, (6 + q * 13 + hash(i, 3) * 6) * k, e, i % 2); } else if (q < 1.3) { const p = (q - 1) / 0.3, r = (18 + p * 22) * k; c.fillStyle = i % 2 ? '#e8b8ff' : '#c8ffd0'; for (let j = 0; j < 8; j++) { const a = j * PI / 4 + i; c.fillRect(round(hx + sin(i * 1.7) * 12 * k + cos(a) * r), round(hy + cos(i * 2.3) * 14 * k + sin(a) * r), 3, 3); } } } }

export class WitchLayer extends MechLayer {
  constructor(bt, boom) { super(bt, boom, { back: swamp, lit: newWitchLit, k: (W, H) => min(1, (W * 0.44) / 290, (bt.groundY * 2 - 34) / 400), dust: ['#2c5a48', '#86c890'], rock: ['#2a8a34', '#a4ff70'] }); this.hatAt = -9; this.fogA = fogStrip(round(this.W * 1.3), round(46 * this.S), '150,230,180', 0.42, 7); }
  goo(x, y, n, v = 220) { this.spray(x, y, n, { v, kind: 'rock', s: 5, g: 620, dur: 0.9 }); }
  draw(now, a, hurt, bf, m) {
    if (this.ms > 20 && (this.odd = !this.odd)) return;
    const t0 = performance.now(), { c, W, H, gy, k, S, lit } = this, dt = min(0.1, max(0, now - this.last)); this.last = now; this.now = now;
    const old = this.dmg; this.dmg = cl(1 - m.hp / (m.maxHp || 1)); const down = !!m.deadAt && !(a && a.who === 'hero');
    const ea = a && a.who === 'enemy' ? min(1, (now - a.t0) / a.dur) : 0, kind = a && a.who === 'enemy' ? a.kind || 0 : 0; if (!ea && this.ev.size) this.ev.clear();
    let p, ball = -1, st = -1; const hx = this.bt.heroX * 2 + 14, hy = gy - 58, mad = down ? 0 : sm(seg(this.dmg, 0.5, 0.62));
    if (down) {
      if (this.fell === null) { this.fell = now; this.boom('bubble', { vol: 1.2 }); this.hatAt = now; } const d = now - this.fell; p = freePose(now, d);
      if (d > 1.0) this.once2('gulp', () => { this.boom('gulp'); for (let i = 0; i < 28; i++) this.words.push({ t0: now + 0.15 + hash(i, 1) * 1.1, x: this.x + (-74 + (hash(i, 2) - 0.5) * 110) * k, vx: (hash(i, 3) - 0.55) * 130, vy: -80 - hash(i, 4) * 100, ch: 'ABCDEFGHIKLMNOPRSTUWY'[i % 21], col: ['#ffd84a', '#ffffff', '#a4ff70', '#ff9ae0'][i % 4] }); });
      if (d > 1.45) this.once2('ok', () => this.boom('joy')); if (d > 1.7) this.once2('say', () => { if (this.bt.play) { try { this.bt.play('audio/boss/w-better.mp3'); } catch (e) {} } }); if (d > 3.5) this.once2('cr', () => this.boom('croak', { vol: 0.6 }));
      if (d > 1.1 && this.dawn < 1) { if (!this.day) this.day = swamp(W, H, round(H * 0.62), S, { dawn: 1 }); this.dawn = min(1, this.dawn + dt * 0.55); const b = this.bg.getContext('2d'); b.globalAlpha = 1; b.drawImage(this.night, 0, 0); b.globalAlpha = this.dawn; b.drawImage(this.day, 0, 0); b.globalAlpha = 1; }
    } else if (ea && kind === 1) { p = mumblePose(now, ea); this.once('i', () => this.boom('inhale', { vol: 0.5 })); if (ea > 0.39) { st = (ea - 0.39) * a.dur; this.once('m', () => this.boom('mumble')); } if (ea >= HIT + 0.02) this.once('h', () => { this.boom('bubble'); this.bt.shake = max(this.bt.shake, 8); }); }
    else if (ea) { p = flingPose(now, ea); ball = ea; this.once('i', () => this.boom('bubble', { vol: 0.7 })); if (ea > 0.3) this.once('w', () => this.boom('wings', { vol: 0.5 })); if (ea >= 0.485) this.once('h', () => { this.boom('splat'); this.goo(hx, gy - 40, 26, 230); this.puff(hx, gy, 12, 1); this.bt.shake = max(this.bt.shake, 10); }); }
    else { p = brew(now, { brow: lerp(0.8, 1, mad) }); const y = now % 7; if (y > 5.6 && y < 6.5) { const q = sin((y - 5.6) / 0.9 * PI); p.cheek += 0.5 * q; p.head[0] += 0.08 * q; p.gape = q; this.once2('c' + floor(now / 7), () => this.boom('croak', { vol: 0.3 })); } }
    if (!down) { p.hue = mad; p.boil = max(p.boil || 0, mad * (0.85 + 0.15 * sin(now * 4))); p.wind = max(p.wind || 0, mad * 0.28); p.dmg = this.dmg; if (mad) p.glare = (p.glare || 0) + 0.12; }
    if (hurt > 0 && this.hurtN !== m.hurtAt) { this.hurtN = m.hurtAt; this.hatAt = now; this.boom('hit', { vol: 0.5 }); this.boom('bubble', { vol: 0.5 }); this.goo(this.x - 74 * k, gy - 112 * k, this.dmg > old ? 18 : 8, 240); if (old < 0.5 && this.dmg >= 0.5) { this.boom('roar', { vol: 0.35 }); this.goo(this.x - 74 * k, gy - 112 * k, 34, 330); this.bt.shake = max(this.bt.shake, 9); } }
    if (hurt > 0 && !down) { p.lean = (p.lean || 0) + hurt * 0.12; p.head = [p.head[0] + hurt * 0.2, p.head[1] + hurt * 8, p.head[2]]; p.lid = 1; p.talk = 0.8 * hurt; }
    const hd = now - this.hatAt, q = sin(cl(hd / 0.7) * PI); if (hd < 0.7) { p.hat = [6 * q, -34 * q, 0.26 * q]; p.toad = [-6 * q, -40 * q, -0.4 * q]; p.gape = 1; }
    c.globalAlpha = 1; c.clearRect(0, 0, W, H); const wv = this.dawn; if (wv < 1) drift(c, this.fogA, now * 10, H * 0.55, 0.8 * (1 - wv));
    c.fillStyle = 'rgba(4,14,20,.5)'; for (let j = -7; j <= 7; j++) { const w = 145 * k * sqrt(1 - (j / 7) ** 2); c.fillRect(round(this.x - 14 * k - w), gy + j + 2, round(2 * w), 1); }
    const sh = this.bt.shake > 0.7 ? round((random() - 0.5) * this.bt.shake * 0.6) : 0; lit.clear(); lit.push(this.x - this.lx + sh, gy + 5, 0, k); const at = drawWitch(lit, now, p); lit.pop(); const g = p.lid > 0.94 || p.happy ? 0 : p.glare || 0, X = (v) => v[0] + this.lx, mx = (A, B) => A.map((v, i) => lerp(v, B[i], wv)), LT = wv ? { amb: mx(LIGHT.amb, DAWN.amb), dirs: LIGHT.dirs.map((d, i) => ({ ...d, c: mx(d.c, DAWN.dirs[i].c) })) } : LIGHT, C = soupCol(p.hue || 0), fl = 0.75 + 0.08 * sin(now * 7);
    c.drawImage(lit.shade({ ...LT, flash: now < m.flashUntil ? 0.5 : 0, pts: [{ x: at.soup[0], y: at.soup[1] - 22 * k, z: 60 * k, r: 215 * k, c: C.map((v) => v * fl) }] }), this.lx, 0);
    glow(c, X(at.soup), at.soup[1] - 6 * k, 96 * k, C.map((v) => round(min(1, v) * 255)).join(','), 0.3); if (g) for (const e of [at.eyeN, at.eyeF]) glow(c, X(e), e[1], 34 * k * (0.55 + 0.4 * g), '255,170,40', 0.6 * g);
    this.steam(X(at.soup), at.soup[1], now, C, 1 + mad);
    if (ball >= 0) { const f = seg(ball, 0.365, 0.485); if (f <= 0) this.from = [X(at.ladle), at.ladle[1]]; else if (f < 1) { const [fx, fy] = this.from || [this.x, gy - 200 * k], bx = lerp(fx, hx, f), by = lerp(fy, hy, f * f) - sin(f * PI) * 26 * k, h = p.hue || 0; for (let i = 4; i > 0; i--) glob(c, bx + i * 17 * k, by - i * 5 * k + sin(i * 2) * 4 * k, (17 - i * 3) * k, h); glob(c, bx, by, 25 * k, h, 'A', now * 6); } }
    if (st >= 0) stream(c, X(at.mouth) - 8 * k, at.mouth[1], hx, hy, k * 1.15, st, 0.62); this.particles(now); this.letters(now); motes(c, W, H, now, 26, S, 1 - wv * 0.7);
    if (down) { const d = now - this.fell; if (d > 1.7) this.speech(X(at.mouth) - 34 * k, at.mouth[1] - 20 * k, 'Oh! That is better.', seg(d, 1.7, 1.85)); } this.ms = this.ms * 0.94 + (performance.now() - t0) * 0.06;
  }
  steam(x, y, now, C, a) { const { c, k } = this; for (let i = 0; i < 6; i++) { const q = (now * 0.3 + i / 6) % 1, r = (5 + q * 13) * k, X = x + ((hash(i, 2) - 0.5) * 90 + sin(q * 5 + i) * 12) * k, Y = y - (8 + q * 70 * a) * k; c.globalAlpha = 0.24 * sin(q * PI); c.fillStyle = css(C, 0.9); for (let j = -floor(r); j <= r; j++) { const w = sqrt(max(0, r * r - j * j)); c.fillRect(round(X - w), round(Y + j), round(2 * w), 1); } } c.globalAlpha = 1; }
  // Pratbubblan när hon äntligen hörs
  speech(x, y, s, u) { const { c, S } = this; c.font = `700 ${round(13 * S)}px system-ui`; const w = c.measureText(s).width / 2 + 12 * S, h = 13 * S * u, cx = max(w + 6, x - w * 0.8), cy = y - 34 * S; if (h < 3) return; for (const [o, col] of [[2, '#1c2440'], [0, '#fffdf0']]) { c.fillStyle = col; for (let j = -h - o; j <= h + o; j++) { const e = max(0, abs(j) - h + 6 * S) / (6 * S), q = w + o - (1 - sqrt(max(0, 1 - min(1, e) ** 2))) * 6 * S; c.fillRect(round(cx - q), round(cy + j), round(2 * q), 1); } for (let j = 0; j < 14 * S; j++) { const q = (1 - j / (14 * S)) * 6 * S + o; c.fillRect(round(cx + w * 0.45 + j * 0.8 - q), round(cy + h + j - 1), round(2 * q), 1); } } if (u >= 1) { c.fillStyle = '#1c2440'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, round(cx), round(cy + S)); } }
}
