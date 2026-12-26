// The Iron Stomper i striden: ett eget lager i dubbel upplösning mellan bakgrunden och hjälten, plus slagfältet från filmen
// som bakgrund. battle.js skapar lagret när bossens manus har hd (stomper.js) och anropar draw() i stället för den vanliga
// ritfunktionen. Hjälten och effekterna ritas som förut i sin egen upplösning och jämnas ut till dubbel (paintFg).
// Går något fel här tar den vanliga figuren i enemies-space.js över (se battle.js).
import { K as BAL } from '../balance.js';
import { newLit, drawMech, idlePose, stompPose, gunPose, fallPose, FALL } from './mech.js';
import { backdrop, smoke, drift, glow, embers, canvas, cl, lerp, sm, seg, hash, fr } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, exp, random } = Math;
const HIT = 0.44;                                                            // nedslaget syns strax innan skadan (0.5), så att chockvågen hinner fram

export class MechLayer {
  // bt: striden, med W, H, groundY och fiendens plats satta. boom(kind, opt): ljuden i sound.js.
  // o: { back(W, H, horisont, skala), lit(w, h), k, dust, dust2 } när en annan boss använder samma lager (sphinx-layer.js).
  constructor(bt, boom, o = {}) {
    this.bt = bt; this.boom = boom || (() => {}); const W = (this.W = bt.W * 2), H = (this.H = bt.H * 2); this.gy = bt.groundY * 2; this.k = o.k ? o.k(W, H) : min(0.85, (W * 0.46) / 300); this.pal = { d: o.dust || ['#33222c', '#6e4846'], r: o.rock || ['#3a2830', '#7a5450'] };
    const bg = bt.$('.bg'); bg.width = W; bg.height = H; const hor = round(H * 0.62), S = H / 270; this.S = S; this.night = o.back ? o.back(W, H, hor, S) : backdrop(W, H, hor, S, { sun: 0.6, cone: 0.36 }); bg.getContext('2d').drawImage(this.night, 0, 0); this.bg = bg; this.dawn = 0;
    this.cv = document.createElement('canvas'); this.cv.className = 'hd'; this.cv.width = W; this.cv.height = H; bg.after(this.cv); this.c = this.cv.getContext('2d'); this.c.imageSmoothingEnabled = false;
    const fg = bt.$('.fg'); fg.width = W; fg.height = H;
    this.x = bt.enemy.members[0].x * 2; this.lw = min(W, round(430 * this.k)); this.lx = min(W - this.lw, round(this.x - 215 * this.k)); this.lit = (o.lit || newLit)(this.lw, H); this.smoke = o.back ? null : smoke(round(420 * S), round(80 * S), S, '#1a1222', 5, 0.8);
    this.parts = []; this.words = []; this.dmg = 0; this.want = 0; this.fell = null; this.ev = new Set(); this.last = 0; this.ms = 12; this.shut = false;
  }
  // Hjältens lager i dubbel upplösning: kanterna rundas av (Scale2x), så att hjälten inte ser grövre ut än maskinen.
  paintFg(g, ctx) {
    if (g.S === 2) return g.paint(ctx);                             // redan ritad i dubbel upplösning (sharp.js)
    const { w, h, R, L } = g, n = w * h; if (!this.key || this.key.length !== n) { this.key = new Int32Array(n); this.img = ctx.createImageData(w * 2, h * 2); this.one = canvas(1, 1).getContext('2d'); }
    if (!this.lowC) { this.lowC = canvas(w, h); this.low = this.lowC.getContext('2d', { willReadFrequently: true }); } g.paint(this.low); const src = new Uint32Array(g.img.data.buffer), out = new Uint32Array(this.img.data.buffer), key = this.key; out.fill(0);
    for (let i = 0; i < n; i++) key[i] = R[i] < 0 ? -1 : R[i] * 8 + L[i];
    const v = (q) => (key[q] < 0 ? 0 : src[q]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, p = key[i], b = y ? key[i - w] : -1, d = x ? key[i - 1] : -1, f = x < w - 1 ? key[i + 1] : -1, q = y < h - 1 ? key[i + w] : -1; if (p < 0 && b < 0 && d < 0 && f < 0 && q < 0) continue;
      const o = y * 4 * w + x * 2, e = v(i), k = b !== q && d !== f; out[o] = k && d === b ? v(i - 1) : e; out[o + 1] = k && b === f ? v(i + 1) : e; out[o + 2 * w] = k && d === q ? v(i - 1) : e; out[o + 2 * w + 1] = k && q === f ? v(i + 1) : e;
    }
    ctx.putImageData(this.img, 0, 0);
  }
  add(o) { this.parts.push(o); if (this.parts.length > 260) this.parts.splice(0, this.parts.length - 260); }
  spray(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = (o.a ?? -PI / 2) + (random() - 0.5) * (o.w ?? 2.4), v = (o.v ?? 150) * (0.35 + random()); this.add({ x, y, vx: cos(a) * v, vy: sin(a) * v, g: o.g ?? 320, t0: this.now, dur: (o.dur ?? 0.7) * (0.6 + random() * 0.7), s: o.s ?? 2, kind: o.kind || 'spark' }); } }
  once(key, fn) { if (this.ev.has(key)) return; this.ev.add(key); fn(); }
  // now: stridens klocka. a: den attack som pågår (stridens anim). hurt: 0..1 när maskinen nyss träffats. bf: BossFight.
  draw(now, a, hurt, bf, m) {
    if (this.ms > 20 && (this.odd = !this.odd)) return;            // långsam enhet: maskinen ritas varannan bildruta, hjälten och effekterna varje
    const t0 = performance.now(), { c, W, H, gy, k, S, lit } = this, dt = min(0.1, max(0, now - this.last)); this.last = now; this.now = now;
    // skadorna följer ordstenarna: varje tänd sten är en order som fungerar igen
    this.want = bf ? cl(bf.b.lit / bf.b.stones) : 0; const old = this.dmg; if (this.dmg < this.want) this.dmg = this.want;
    const ea = a && a.who === 'enemy' ? min(1, (now - a.t0) / a.dur) : 0, kind = a && a.who === 'enemy' ? a.kind || 0 : 0, down = bf && bf.defeated; if (!ea) { if (this.ev.size) this.ev.clear(); }
    let p, shake = 0, hitAt = -1, wave = -1; const warp = (v) => (v < HIT ? (v / HIT) * 0.5 : 0.5 + ((v - HIT) / (1 - HIT)) * 0.5);
    if (down) { if (this.fell === null) { this.fell = now; this.boom('shut'); } const d = now - this.fell; p = fallPose(now, d);
      if (d < FALL.crash && random() < 0.5) this.spray(this.x + (random() - 0.5) * 150 * k, gy - (120 + random() * 170) * k, 5, { v: 170 });
      if (d >= FALL.crash) this.once2('crash', () => { this.boom('slam'); this.puff(this.x, gy, 26, 1.5); this.bt.shake = 14; }); if (d >= FALL.hatch) this.once2('hatch', () => { this.boom('steam'); this.puff(this.x - 75 * k, gy - 190 * k, 8, 0.7); });
    } else if (ea && kind === 1) { p = gunPose(now, ea); this.once('whirr', () => this.boom('whirr')); if (ea > 0.26) this.once('guns', () => this.boom('guns')); }
    else if (ea) { p = stompPose(now, warp(ea)); this.once('servo', () => this.boom('servo')); if (ea >= HIT) { wave = (ea - HIT) * a.dur; this.once('slam', () => { this.boom('slam', { vol: 0.8 }); this.puff(this.x - 88 * k, gy, 20, 1.1); this.spray(this.x - 88 * k, gy, 22, { v: 260, kind: 'rock', s: 3, g: 620, dur: 0.9 }); this.bt.shake = Math.max(this.bt.shake, 13); }); } }
    else { p = idlePose(now); if (bf && (bf.talk || bf.mouth)) p.head[1] = 0.14 + 0.3 * abs(sin(now * 11)); if (sin(now * 0.63) > 0.995) this.once2('st' + floor(now / 6), () => this.puff(this.x + 60 * k, gy - 330 * k, 4, 0.5, -60)); }
    if (hurt > 0 && !down) { p.body[0] += hurt * 16; p.body[2] += hurt * 0.06; p.head[0] += hurt * 0.16; p.core = 1 + hurt; if (this.hurtN !== m.hurtAt) { this.hurtN = m.hurtAt; this.boom('hit'); this.spray(this.x - 40 * k, gy - 210 * k, 18, { v: 220 }); if ((old < 0.72 && this.want >= 0.72) || (old < 0.4 && this.want >= 0.4)) { this.boom('slam', { vol: 0.6 }); this.spray(this.x + 20 * k, gy - 250 * k, 14, { v: 240, kind: 'plate', s: 6, g: 520, dur: 1.1 }); this.spray(this.x + 20 * k, gy - 250 * k, 26, { v: 280 }); } } }
    if (!down) p.dmg = this.dmg; const rage = this.dmg > 0.6 && !down ? 0.25 + 0.12 * sin(now * 5) : 0; if (rage) { p.eye = (p.eye ?? 1) + 0.3; p.core = (p.core ?? 1) + rage; }
    // gryningen kommer när maskinen har stannat
    if (down && now - this.fell > 1.8 && this.dawn < 1) { if (!this.day) this.day = backdrop(W, H, round(H * 0.62), S, { dusk: true, sun: 0.6, cone: 0.36, tower: 0.87 }); this.dawn = min(1, this.dawn + dt * 0.5); const b = this.bg.getContext('2d'); b.globalAlpha = 1; b.drawImage(this.night, 0, 0); b.globalAlpha = this.dawn; b.drawImage(this.day, 0, 0); b.globalAlpha = 1; }
    c.globalAlpha = 1; c.clearRect(0, 0, W, H); drift(c, this.smoke, now * 9, H * 0.45, 0.5 * (1 - this.dawn));
    // skuggan under maskinen
    c.fillStyle = 'rgba(6,2,12,.5)'; for (let j = -7; j <= 7; j++) { const w = 120 * k * Math.sqrt(1 - (j / 7) ** 2); c.fillRect(round(this.x - w), gy + j + 2, round(2 * w), 1); }
    const sh = this.bt.shake > 0.7 ? round((random() - 0.5) * this.bt.shake * 0.8) : 0, intro = 0, w = this.dawn; lit.clear(); lit.push(this.x - this.lx + sh + intro, gy + 5, 0, k); drawMech(lit, now, p); lit.pop(); const at = lit.at, e = p.core ?? 1, muz = p.fire && at[p.fire];
    const fl = now < m.flashUntil ? 0.55 : 0; lit.shade({ amb: [0.17 + w * 0.12, 0.12 + w * 0.08, 0.24], dirs: [{ d: [-0.75, -0.4, 0.55], c: [0.9 + w * 0.25, 0.6 + w * 0.2, 0.52 + w * 0.1] }, { d: [0.8, -0.5, 0.12], c: [1.3, 0.55, 0.5], rim: true }, { d: [0, 1, 0.25], c: [1.0, 0.32, 0.09] }], flash: fl,
      pts: [{ x: at.core[0], y: at.core[1], z: 38 * k, r: 165 * k, c: [1.1 * e, 0.38 * e, 0.1 * e] }, ...(muz ? [{ x: muz[0], y: muz[1], z: 30 * k, r: 210 * k, c: [1.8, 1.2, 0.5] }] : [])] });
    c.drawImage(lit.cv, this.lx, 0); const X = (q) => q[0] + this.lx, v = (p.eye ?? 1) * (1 - (p.off || 0)); glow(c, X(at.eye), at.eye[1], 36 * k * (0.7 + v * 0.5), '255,150,40', 0.55 * v); glow(c, X(at.core), at.core[1], 64 * k, '255,80,24', 0.42 * e * (1 - (p.off || 0) * 0.7));
    // rök ur avgasrören och ur skadorna
    if (random() < 0.28 * (down ? 0.5 : 1)) this.add({ x: X(at.stack), y: at.stack[1], vx: 14 + random() * 14, vy: -46 - random() * 30, g: -10, t0: now, dur: 1.5, s: 5 + random() * 4, kind: 'smoke' }); if (this.dmg > 0.5 && random() < 0.22) this.add({ x: X(at.chest) + 30 * k, y: at.chest[1], vx: 10, vy: -50, g: 0, t0: now, dur: 1.3, s: 5, kind: 'smoke' }); if (this.dmg > 0.3 && random() < 0.05 + this.dmg * 0.08) this.spray(X(at.chest) + (random() - 0.4) * 90 * k, at.chest[1] - random() * 50 * k, 4, { v: 110, dur: 0.5 });
    if (muz) this.muzzle(X(muz), muz[1], now); if (wave >= 0) this.shock(wave); this.particles(now); embers(c, W, H, now, 26, S);
    this.ms = this.ms * 0.94 + (performance.now() - t0) * 0.06;
  }
  once2(key, fn) { this.done = this.done || new Set(); if (this.done.has(key)) return; this.done.add(key); fn(); }
  puff(x, y, n, k, vy = 0) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; this.add({ x: x + s * random() * 26, y: y - random() * 8, vx: s * (40 + random() * 150) * k * (vy ? 0.25 : 1), vy: vy - random() * 46, g: 24, t0: this.now, dur: 0.7 + random() * 0.7, s: (5 + random() * 9) * k, kind: 'dust', drag: 3 }); } }
  // Mynningsflamma och lysande skott mot hjälten
  muzzle(x, y, now) {
    const { c, bt } = this, hx = bt.heroX * 2 + 14, hy = this.gy - 62, a = Math.atan2(hy - y, hx - x), n = floor(now * 22), r = 24 + (n % 3) * 6; glow(c, x, y, 70, '255,190,90', 0.8);
    c.fillStyle = '#fff2b0'; for (let i = 0; i < r; i++) { const w = (1 - i / r) * 8; c.fillRect(round(x + cos(a) * i - 1), round(y + sin(a) * i - w / 2), 3, max(1, round(w))); } c.fillStyle = '#ff8a2a'; for (let i = 4; i < r * 1.35; i++) { const w = (1 - i / (r * 1.35)) * 10; c.fillRect(round(x + cos(a) * i), round(y + sin(a) * i - w / 2 - 1), 2, 1); c.fillRect(round(x + cos(a) * i), round(y + sin(a) * i + w / 2), 2, 1); }
    for (let q = 0; q < 2; q++) { const u = fr(now * 7 + q * 0.5 + (n % 2) * 0.25), D = Math.hypot(hx - x, hy - y), s = u * D, j = (hash(n + q * 7, 4) - 0.5) * 22 * u; for (let i = 0; i < 26 && s + i < D; i++) { c.fillStyle = i > 15 ? '#fff6c8' : '#ff9a3a'; c.fillRect(round(x + cos(a) * (s + i)), round(y + sin(a) * (s + i) + j), 2, i > 15 ? 3 : 2); } }
    if (random() < 0.7) this.spray(hx - 6 + random() * 24, this.gy - 4, 3, { v: 130, dur: 0.35 }); if (random() < 0.6) this.add({ x: x + 90 * this.k, y: y + 6, vx: 60 + random() * 60, vy: -120 - random() * 60, g: 620, t0: now, dur: 0.8, s: 3, kind: 'shell' });
  }
  // Chockvågen: sprickor som glöder och springer från foten till hjälten, med en våg av sten framför
  shock(d) {
    const { c, gy, k } = this, x0 = this.x - 110 * k, x1 = this.bt.heroX * 2 - 20, D = x0 - x1, u = min(1, d / 0.2), fade = 1 - seg(d, 0.35, 0.9); if (fade <= 0) return; for (const [o, sl] of [[3, 0], [9, 0.05], [-2, -0.02]]) { let y = gy + o; for (let i = 0; i < D * u; i += 2) { const n = hash(i >> 3, o) - 0.5; y += n * 1.6 + sl; c.globalAlpha = fade; c.fillStyle = i > D * u - 40 || d < 0.3 ? '#ffe08a' : '#ff7a2e'; const w = max(1, round(4 * (1 - i / D * 0.6) * fade)); c.fillRect(round(x0 - i), round(y), 3, w); if (o === 3 && i % 6 === 0) { c.fillStyle = '#1a1018'; c.fillRect(round(x0 - i), round(y + w), 4, 2); } } } c.globalAlpha = 1;
    if (d < 0.32) { const X = x0 - D * u; for (let i = 0; i < 9; i++) { const h = (1 - i / 9) * 46 * (1 - seg(d, 0.2, 0.32)) * (0.6 + hash(floor(d * 40) + i, 8) * 0.6), w = 7 + hash(i, 3) * 6, lean = (hash(i, 5) - 0.7) * 10, bx = X + i * 9; for (let j = 0; j < h; j++) { const q = 1 - j / h, ww = max(1, round(w * q * 2)); c.fillStyle = '#3a2830'; c.fillRect(round(bx + lean * (1 - q) - ww / 2), round(gy + 4 - j), ww, 1); c.fillStyle = j > h * 0.7 ? '#ffb04a' : '#7a5450'; c.fillRect(round(bx + lean * (1 - q) - ww / 2), round(gy + 4 - j), max(1, round(ww * 0.3)), 1); } } glow(c, X + 20, gy, 80, '255,140,50', 0.5); }
  }
  particles(now) {
    const { c } = this; this.parts = this.parts.filter((p) => now - p.t0 < p.dur);
    for (const p of this.parts) { const t = max(0, now - p.t0), u = t / p.dur, d = p.drag ? (1 - exp(-p.drag * t)) / p.drag : t, x = p.x + p.vx * d, y = p.y + p.vy * d + 0.5 * p.g * t * t;
      if (p.kind === 'smoke' || p.kind === 'dust') { const r = p.s * (0.6 + u * 1.3) * (u > 0.6 ? (1 - u) / 0.4 : 1), D = p.kind === 'dust'; for (const [col, o, m] of [[D ? this.pal.d[0] : '#1c1420', 0, 1], [D ? this.pal.d[1] : '#33242e', -0.3, 0.6]]) { c.fillStyle = col; const q = r * m; for (let j = -floor(q); j <= q; j++) { const w = Math.sqrt(max(0, q * q - j * j)); c.fillRect(round(x + o * r * 0.5 - w), round(y + o * r + j), round(2 * w), 1); } } }
      else if (y > this.gy + 12) continue; else if (p.kind === 'rock' || p.kind === 'plate') { const s = round(p.s * (p.kind === 'plate' ? 1 + (hash(p.t0 * 9, p.vx) * 1.4) : 1)); c.fillStyle = p.kind === 'plate' ? '#4b4380' : this.pal.r[0]; c.fillRect(round(x), round(y), s, round(s * (0.5 + 0.5 * abs(sin(t * 14 + p.vx))))); c.fillStyle = p.kind === 'plate' ? '#e6ab38' : this.pal.r[1]; c.fillRect(round(x), round(y), s, 1); }
      else if (p.kind === 'shell') { c.fillStyle = '#e6ab38'; c.fillRect(round(x), round(y), sin(t * 30) > 0 ? 5 : 2, sin(t * 30) > 0 ? 2 : 5); } else { c.fillStyle = u < 0.35 ? '#fff2c0' : u < 0.7 ? '#ffb040' : '#d8501e'; c.fillRect(round(x), round(y), p.s, p.s); } }
  }
  // Orden som släpps fria vid segern
  letters(now) { const { c, S } = this; if (!this.words.length) return; this.words = this.words.filter((w) => now - w.t0 < 3.2); c.textAlign = 'center'; c.textBaseline = 'middle'; for (const w of this.words) { const t = now - w.t0; if (t < 0) continue; const a = min(1, t * 6) * (1 - seg(t, 2.2, 3.2)), x = w.x + w.vx * t + sin(t * 3 + w.vx) * 8, y = this.gy - 50 * this.k + w.vy * t; c.globalAlpha = a; c.font = `800 ${round(15 * S)}px system-ui`; c.fillStyle = '#4a2a4a'; c.fillText(w.ch, round(x) + 2, round(y) + 2); c.fillStyle = w.col; c.fillText(w.ch, round(x), round(y)); } c.globalAlpha = 1; }
  destroy() { this.cv.remove(); }
}
