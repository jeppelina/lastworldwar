// The Babbling Cloud King i striden: samma slags lager som maskinens (mech-layer.js), över molnen från filmen. Han pladdrar jämt,
// så pratbubblor med krumelurer stiger ur munnen även när han vilar. Slag 0: blixten. Spiran går upp, laddas och pekar, och en
// blixt far mot hjälten. Slag 1: pratstormen. Han hämtar andan och en ström av bubblor väller fram. Vid träff hoppar kronan och
// han tystnar en stund. I sista fasen blir han ett åskmoln med gula ögon, och det regnar ur tronen. När han är besegrad regnar
// han av sig: han blir liten och vit, upptäcker att någon lyssnar, och hyssjar åt sig själv under en regnbåge.
import { MechLayer } from './mech-layer.js';
import { newKingLit, drawKing, chat, hushPose, LIGHT, STORM } from './king-fig.js';
import { skyland, stormy, wisps, rainbow, drawBow } from './sky.js';
import { glow, cl, lerp, sm, seg, hash, drift } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, random, sqrt } = Math;
const BOLT = 0.465, FLY = 0.34;

// Blixten: spiran upp, gnistor, och så pekar han. v: 0..1, blixten kommer vid BOLT
export function boltPose(t, v, o = {}) {
  const u = sm(seg(v, 0.03, 0.24)), f = sm(seg(v, 0.4, 0.455)), r = sm(seg(v, 0.72, 0.98)), q = u * (1 - f), s = f * (1 - r), c = seg(v, 0.14, 0.42) * (1 - seg(v, 0.6, 0.75));
  return chat(t, { handF: [lerp(lerp(-128, -112, u), -152, f) * (1 - r) - 128 * r, lerp(lerp(-122, -226, u), -200, f) * (1 - r) - 122 * r], rod: lerp(-0.14, 0.16, u) * (1 - f) - 1.82 * s - 0.14 * r * f, charge: c * (0.75 + 0.25 * sin(t * 40)), head: [0.12 * q - 0.12 * s, 6 * q - 10 * s, 0], lean: 0.07 * q - 0.1 * s, talk: 0.25 * q + 1.25 * s * (0.8 + 0.2 * sin(t * 30)), brow: max(o.storm || 0, 0.9 * u * (1 - r)), up: 0, lid: 0.2, look: [-0.7, 0.3], handN: [122 + 6 * s, -170 - 26 * u * (1 - r)], open: 0.5 + 0.6 * s, wind: 0.12 + 0.6 * s, bounce: 5 * s - 2 * q, ...o });
}
// Pratstormen: han sväller av luft och så väller orden fram
export function babblePose(t, v, o = {}) {
  const i = sm(seg(v, 0.02, 0.3)), e = seg(v, 0.33, 0.38), r = sm(seg(v, 0.78, 1)), q = i * (1 - e), s = e * (1 - r), y = abs(sin(t * 15));
  return chat(t, { sq: -0.5 * q + 0.25 * s, head: [0.2 * q - 0.16 * s + sin(t * 30) * 0.015 * s, 10 * q - 18 * s, -8 * q + 5 * s], lean: 0.09 * q - 0.12 * s, talk: 0.3 * q + s * (0.75 + 0.65 * y), bounce: s * sin(t * 30) * 5 - 3 * q, up: q + s * y, brow: max(o.storm || 0, 0.5 * s), lid: q > 0.5 ? 1 : 0.16, handN: [lerp(122, 96, s) + sin(t * 14) * 9 * s, -178 - 34 * i * (1 - r) + cos(t * 14) * 9 * s], open: 0.2 + s * y, handF: [-128 - 16 * i * (1 - r), -122 - 34 * i * (1 - r)], rod: -0.14 + 0.3 * i * (1 - r), crown: [0, -4 - 12 * s * y, 0.04], wind: 0.12 + 0.7 * s, ...o });
}
// Han blir liten och upptäcker att någon lyssnar. d = sekunder sedan han besegrades
export function calmPose(t, d) {
  if (d > 2.75) return hushPose(t, d - 2.75); const z = sm(seg(d, 0.55, 1.15)), w = d < 0.6 ? sin(t * 42) * (0.4 + d) : 0, say = d > 1.35 && d < 2.55, n = sin(t * 1.35);
  return chat(t, { size: lerp(1, 0.64, z) * (1 + 0.05 * sin(seg(d, 1.1, 1.5) * PI)), sq: 0.8 * sin(seg(d, 0.45, 1.05) * PI), hov: lerp(24 + n * 6, 20 + n * 5, z), head: [w * 0.03 + 0.12 * (1 - z), w * 2, 4 * (1 - z)], lean: 0, talk: say ? 0.16 + 0.3 * abs(sin(t * 9)) : d < 0.5 ? 0.7 : 0, lid: d < 1.1 ? 0.45 : 0.02, brow: -0.8, up: z, look: [-0.7, 0.35], handN: [lerp(122, 84, z), lerp(-178, -150, z)], open: 0.15, handF: [-126, -112], rod: -0.08, crown: [0, -34 * sin(seg(d, 0.7, 1.25) * PI), 0.1], wind: 0.05, bounce: 0 });
}

// En pratbubbla med en krumelur i. tx, ty = vart pratsnibben pekar (-1..1), dark = åskbubbla
export function speech(c, x, y, r, i, dark = 0, tx = 0.7, ty = 1, a = 1) {
  if (r < 1.5 || a <= 0) return; const rx = r * 1.3, INK = dark ? '#2a1c50' : '#5a4a9c', FILL = dark ? '#ffe57a' : '#ffffff', SH = dark ? '#e8b83e' : '#dcd4f8'; c.globalAlpha = a;
  const egg = (ex, ey, col, cut) => { c.fillStyle = col; for (let j = -floor(ey); j <= ey; j++) { if (cut && j < ey * 0.35) continue; const w = ex * sqrt(max(0, 1 - (j / ey) ** 2)); c.fillRect(round(x - w), round(y + j), round(2 * w), 1); } }, o = max(1, r * 0.13), tail = (g, col) => { c.fillStyle = col; const L = r * 0.75 + g; for (let j = 0; j < L; j++) { const u = j / L, w = (1 - u) * (r * 0.36 + g); c.fillRect(round(x + tx * (r * 0.55 + j * (0.8 + abs(tx) * max(0, 1 - abs(ty)))) - w), round(y + ty * (r * 0.6 + j)), max(1, round(2 * w)), 1); } };
  tail(o, INK); egg(rx + o, r + o, INK); tail(0, SH); egg(rx, r, FILL); if (r > 5) egg(rx, r, SH, 1); if (r < 4) { c.globalAlpha = 1; return; }
  const col = dark ? '#a82a58' : ['#5a4a9c', '#e0407a', '#2f7ad8', '#e08a1c'][i % 4], s = max(1, round(r * 0.15)), P = (u, v, w = s, h = s) => c.fillRect(round(x + u * r - w / 2), round(y + v * r - h / 2), w, h); c.fillStyle = col;
  const k = i % 7; if (k === 0) for (let q = 0; q < 22; q++) { const u = q / 21; P(-0.8 + u * 1.6, sin(u * 13) * 0.24 - 0.05); }                                                  // våg
  else if (k === 2) for (let q = 0; q < 34; q++) { const u = q / 33, b = u * 13, d = 0.08 + u * 0.5; P(cos(b) * d * 1.2, sin(b) * d - 0.04); }                                     // snurra
  else if (k === 4) for (const l of [-0.34, 0, 0.32]) for (let q = 0; q < 16; q++) { const u = q / 15 * (l > 0.2 ? 0.6 : 1); P(-0.78 + u * 1.56, l + sin(u * 20 + l * 9) * 0.07); }      // pladder i tre rader
  else if (k === 5) for (let q = 0; q < 24; q++) { const u = q / 23; P(-0.75 + u * 1.5, abs((u * 4) % 1 - 0.5) * 0.9 - 0.26); }                                                   // sicksack
  else { c.font = `800 ${round(r * 1.5)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k === 1 ? '?' : k === 3 ? '!' : '...', round(x), round(y + (k === 6 ? -r * 0.24 : r * 0.06))); }
  c.fillStyle = '#fff'; P(-0.72, -0.5, max(1, s * 2), s); c.globalAlpha = 1;
}
// Bubblorna som alltid stiger ur munnen. n = antal, a = hur många av dem som syns
export function chatter(c, x, y, k, t, dark = 0, a = 1, n = 4) { for (let i = 0; i < n; i++) { const v = t * 0.34 + i / n, q = v % 1, id = floor(v) * n + i; if (hash(id, 6) > a) continue; const r = (5 + sm(q * 1.6) * 12 + hash(id, 7) * 5) * k, X = x - (30 + q * 84 + sin(q * 8 + id) * 7) * k, Y = y - (4 + q * 150 + hash(id, 8) * 14) * k; if (q < 0.9) speech(c, X, Y, r, id % 7, dark, 0.7, 0.9, min(1, q * 9)); else for (let j = 0; j < 7; j++) { const b = j * 0.9 + id, d = r * (1 + (q - 0.9) * 9); c.fillStyle = dark ? '#ffe57a' : '#ffffff'; const s = max(1, round(2.4 * k)); c.fillRect(round(X + cos(b) * d * 1.2), round(Y + sin(b) * d), s, s); } } }
// Pratstormen: strömmen av bubblor från munnen till (hx, hy). u: sekunder sedan den började, len: hur länge den pågår
export function babble(c, x, y, hx, hy, k, u, len, dark = 0, n = 26, big = 1.15) {
  for (let i = n - 1; i >= 0; i--) { const q = (u - i / n * len) / (FLY * (0.9 + hash(i, 2) * 0.3)); if (q <= 0 || q > 1.35) continue; const w = (hash(i, 4) - 0.5) * 2;
    if (q < 1) speech(c, lerp(x, hx, q), lerp(y, hy + w * 26 * k, q) + sin(q * PI) * (w * 46 - 14) * k + sin(q * 9 + i) * 6 * k, (6 + q * 17 + hash(i, 3) * 9) * k * big, i, dark, 1, 0.3);
    else { const p = (q - 1) / 0.35, r = (16 + p * 30) * k * big; c.fillStyle = i % 2 ? '#ffffff' : dark ? '#ffe57a' : '#cfc4ff'; for (let j = 0; j < 8; j++) { const a = j * PI / 4 + i, s = max(1, round((1 - p) * 5 * k * big)); c.fillRect(round(hx + cos(a) * r), round(hy + w * 26 * k + sin(a) * r), s, s); } } }
}
// En blixt mellan två punkter, med grenar. seed byts några gånger i sekunden, a = styrka
export function lightning(c, x0, y0, x1, y1, S, seed, a = 1, twigs = 3) {
  if (a <= 0) return; const run = (ax, ay, bx, by, w, s, n) => { const P = [[ax, ay]], D = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / D, ny = (bx - ax) / D; for (let i = 1; i < n; i++) { const o = (hash(i + s * 13, 3) - 0.5) * D * 0.2 * (i % 2 ? 1 : -0.7); P.push([lerp(ax, bx, i / n) + nx * o, lerp(ay, by, i / n) + ny * o]); } P.push([bx, by]); return [P, w]; };
  const M = run(x0, y0, x1, y1, 1, seed, 8), R = [M]; for (let i = 0; i < twigs; i++) { const [p, q] = M[0][2 + i * 2] || M[0][2], l = (24 + hash(i, seed) * 34) * S; R.push(run(p, q, p - l * (0.5 + hash(i, seed + 1) * 0.6), q + (hash(i, seed + 2) - 0.35) * l * 1.6, 0.5, seed + i + 4, 4)); }
  c.globalAlpha = a; for (const [w, col] of [[10, '#5a48e8'], [5.4, '#ffe45a'], [2.2, '#ffffff']]) { c.fillStyle = col; for (const [P, m] of R) for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], n = Math.ceil(max(abs(bx - ax), abs(by - ay)) / 2), s = max(1, round(w * m * S * (1 - 0.3 * i / P.length))); for (let j = 0; j <= n; j++) c.fillRect(round(lerp(ax, bx, j / n) - s / 2), round(lerp(ay, by, j / n) - s / 2), s, s); } } c.globalAlpha = 1;
}
// Regnet ur tronen: x0..x1, från y ner till gy
export function rain(c, x0, x1, y, gy, S, t, a) { if (a <= 0 || gy <= y) return; const n = round((x1 - x0) / (5 * S)), h = gy - y; for (let i = 0; i < n; i++) { const u = (hash(i, 61) + t * (2.2 + hash(i, 62))) % 1, x = x0 + (i + hash(i, 63)) * (x1 - x0) / n, l = max(2, round(7 * S)); c.globalAlpha = a; c.fillStyle = i % 3 ? '#8fb4ff' : '#dcecff'; if (u < 0.86) c.fillRect(round(x - u * 5 * S), round(y + u / 0.86 * (h - l)), max(1, round(1.2 * S)), l); else { const d = (u - 0.86) * 40 * S; c.fillRect(round(x - 5 * S - d), round(gy - 1 - d * 0.4), 2, 2); c.fillRect(round(x - 5 * S + d), round(gy - 1 - d * 0.4), 2, 2); } } c.globalAlpha = 1; }
export const mixLight = (w) => { const m = (A, B) => A.map((v, i) => lerp(v, B[i], w)); return { amb: m(LIGHT.amb, STORM.amb), dirs: LIGHT.dirs.map((d, i) => ({ ...d, c: m(d.c, STORM.dirs[i].c) })) }; };

export class KingLayer extends MechLayer {
  constructor(bt, boom) {
    super(bt, boom, { back: skyland, lit: newKingLit, k: (W, H) => min(1, (W * 0.44) / 290, (bt.groundY * 2 - 62) / 356), dust: ['#a498dc', '#ffffff'], rock: ['#e8b83e', '#fff6c0'] });
    const { W, H, S, k } = this; this.lw = min(W, round(540 * k)); this.lx = min(W - this.lw, max(0, round(this.x - 335 * k))); this.lit = newKingLit(this.lw, H);      // spiran når långt åt vänster
    this.dark = stormy(this.night, S); this.far = wisps(round(W * 1.4), round(44 * S), S, 5, 7, true); this.st = 0; this.shown = 0; this.hatAt = -9; this.boltAt = -9; this.bow = null;
  }
  // Himlen mörknar och ljusnar med kungens humör
  sky(v) { v = round(v * 24) / 24; if (v === this.shown) return; this.shown = v; const b = this.bg.getContext('2d'); b.globalAlpha = 1; b.drawImage(this.night, 0, 0); if (v > 0) { b.globalAlpha = v; b.drawImage(this.dark, 0, 0); b.globalAlpha = 1; } }
  draw(now, a, hurt, bf, m) {
    if (this.ms > 20 && (this.odd = !this.odd)) return;
    const t0 = performance.now(), { c, W, H, gy, k, S, lit } = this, dt = min(0.1, max(0, now - this.last)); this.last = now; this.now = now;
    // skadorna följer ordstenarna, eller livet om striden saknar egen mekanik
    this.want = bf ? cl(bf.b.lit / bf.b.stones || 0) : cl(1 - m.hp / (m.maxHp || 1)); const old = this.dmg; if (this.dmg < this.want) this.dmg = this.want;
    const down = bf ? bf.defeated : !!m.deadAt && !(a && a.who === 'hero'), mad = !down && (bf && bf.pose ? bf.pose(a).phase === 2 : this.dmg > 0.62);
    const ea = !down && a && a.who === 'enemy' ? min(1, (now - a.t0) / a.dur) : 0, kind = a && a.who === 'enemy' ? a.kind || 0 : 0; if (!ea && this.ev.size) this.ev.clear();
    const goal = mad ? 1 : down ? 0 : this.dmg * 0.24; this.st += cl(goal - this.st, -dt * 1.6, dt * 1.1); const st = this.st, dk = st > 0.5 ? 1 : 0; this.sky(ea && !kind ? max(st, 0.62 * sm(seg(ea, 0.12, 0.4)) * (1 - sm(seg(ea, 0.62, 0.95)))) : st);      // det skymmer när han laddar blixten
    if (mad) this.once2('mad', () => { this.boom('thunder', { vol: 0.8 }); this.bt.shake = max(this.bt.shake, 9); this.boltAt = now; });
    let p, st1 = -1, shot = 0; const hx = this.bt.heroX * 2 + 14, hy = gy - 58, d = down ? now - (this.fell ?? now) : 0, quiet = now - this.hatAt < 0.62, o = { storm: st };
    if (down) {
      if (this.fell === null) { this.fell = now; this.boom('steam'); this.puff(this.x, gy - 60 * k, 20, 1.2, -20); } p = { ...calmPose(now, d), storm: st };
      if (d > 0.6) this.once2('small', () => { this.boom('gulp', { vol: 0.7 }); this.puff(this.x, gy - 110 * k, 26, 1.1, -20); }); if (d > 1.0) this.once2('bow', () => { this.boom('chime'); for (let i = 0; i < 26; i++) this.words.push({ t0: now + hash(i, 1) * 1.1, x: this.x - 40 * k + (hash(i, 2) - 0.5) * 170 * k, vx: (hash(i, 3) - 0.55) * 130, vy: -80 - hash(i, 4) * 100, ch: 'A?BC!DEFG?HIKL!MNOP?RSTUWY'[i], col: ['#ffd84a', '#ffffff', '#8fe4ff', '#ff9ac4'][i % 4] }); });
      if (d > 1.35) this.once2('say', () => { if (this.bt.play) { try { this.bt.play('audio/boss/k-oh.mp3'); } catch (e) {} } }); if (d > 3.0) this.once2('ok', () => this.boom('joy', { vol: 0.8 }));
    } else if (ea && kind === 1) { p = babblePose(now, ea, o); this.once('i', () => this.boom('inhale', { vol: 0.5 })); if (ea > 0.35) { st1 = (ea - 0.35) * a.dur; this.once('m', () => { this.boom('mumble', { vol: 1.2 }); this.boom('bubble', { vol: 0.7 }); }); } if (ea > 0.58) this.once('m2', () => this.boom('mumble', { vol: 1.2 })); if (ea >= 0.5) this.once('h', () => { this.boom('pop'); this.puff(hx, gy, 12, 1); this.bt.shake = max(this.bt.shake, 8); }); }
    else if (ea) { p = boltPose(now, ea, o); this.once('i', () => this.boom('whirr', { vol: 0.8 })); if (ea >= BOLT) { shot = 1 - seg(ea, 0.56, 0.66); this.once('b', () => { this.boom('thunder'); this.boom('crack', { vol: 0.6 }); this.bt.shake = max(this.bt.shake, 13); this.boltAt = now; this.puff(hx, gy, 16, 1); this.spray(hx, gy - 8, 26, { v: 240, s: 3 }); }); } }
    else { p = chat(now, o); if (bf && (bf.talk || bf.mouth)) Object.assign(p, { talk: 0.3 + 0.8 * abs(sin(now * 11)), up: abs(sin(now * 5)), handN: [122 + sin(now * 5) * 10, -192 + cos(now * 5) * 10], open: abs(sin(now * 11)), head: [sin(now * 3.4) * 0.07, 0, 0] }); }
    if (hurt > 0 && !down && this.hurtN !== m.hurtAt) { this.hurtN = m.hurtAt; this.hatAt = now; this.boom('hit', { vol: 0.6 }); this.boom('pop'); this.puff(this.x - 20 * k, gy - 180 * k, this.dmg > old ? 18 : 9, 0.9, -20); if (this.dmg > old) this.spray(this.x - 20 * k, gy - 230 * k, 16, { v: 220 }); }
    if (hurt > 0 && !down) { p.lean = (p.lean || 0) + hurt * 0.14; p.head = [p.head[0] + hurt * 0.26, p.head[1] + hurt * 10, p.head[2]]; }
    const hd = now - this.hatAt; if (hd < 0.62 && !down) { const q = sin(hd / 0.62 * PI); p.talk = 0.25 * hurt; p.open = 0; p.lid = hurt > 0.2 ? 1 : 0; p.up = 1; p.brow = min(p.brow, 0.1); p.crown = [8 * q, -56 * q, 0.5 * sin(hd / 0.62 * PI * 2)]; } else if (hd < 0.8 && !down) this.once2('hat' + this.hatAt, () => this.boom('pop', { vol: 0.4 }));
    c.globalAlpha = 1; c.clearRect(0, 0, W, H); drift(c, this.far, now * 5 * S, H * 0.3, 0.75 * (1 - st));
    if (down && d > 1.0) { if (!this.bow) { const R = round(H * 0.62 - 4 * S); this.bow = rainbow(R, 26 * S, 0.95, 0.2); } drawBow(c, this.bow, W * 0.4 + 34 * S, round(H * 0.62 + 4 * S), sm(seg(d, 1.0, 2.4)), 0.92); }
    const size = p.size ?? 1; c.fillStyle = `rgba(84,66,156,${0.3 + st * 0.15})`; for (let j = -7; j <= 7; j++) { const w = 122 * k * size * sqrt(1 - (j / 7) ** 2); c.fillRect(round(this.x - w), gy + j + 1, round(2 * w), 1); }
    const sh = this.bt.shake > 0.7 ? round((random() - 0.5) * this.bt.shake * 0.6) : 0, b = max(0, 1 - (now - this.boltAt) / 0.35); lit.clear(); lit.push(this.x - this.lx + sh, gy + 4, 0, k); const at = drawKing(lit, now, p); lit.pop(); const X = (q) => q[0] + this.lx, ch = p.charge || 0;
    if (st > 0.45) rain(c, X(at.under[0]), X(at.under[1]), at.under[0][1], gy + 4, S, now, (st - 0.45) * 1.6);
    c.drawImage(lit.shade({ ...mixLight(st), flash: now < m.flashUntil ? 0.5 : b * 0.25 * (st > 0.5 ? 1 : 0.6), pts: ch > 0.05 ? [{ x: at.tip[0], y: at.tip[1], z: 40 * k, r: 210 * k, c: [1.1 * ch, 1.0 * ch, 0.6 * ch] }] : [] }), this.lx, 0);
    if (dk && p.lid < 0.9) for (const e of [at.eyeN, at.eyeF]) glow(c, X(e), e[1], 34 * k, '255,200,60', 0.6 * p.glare);
    // små blixtar under tronen när det åskar
    if (dk && !down) { const q = now % 2.6, s = floor(now / 2.6); if (q < 0.16) { const x = lerp(X(at.under[0]), X(at.under[1]), 0.2 + hash(s, 9) * 0.6); lightning(c, x, at.under[0][1] - 4, x - 14 * k, gy + 4, S * 0.5, s + floor(q * 25), 1, 1); } }
    if (ch > 0.05) { const x = X(at.tip), y = at.tip[1], n = floor(now * 18); glow(c, x, y, 60 * k * (0.6 + ch), '255,236,140', 0.7 * ch); for (let i = 0; i < 3; i++) { const q = hash(n, i) * 7, l = (18 + hash(n, i + 4) * 26) * k * ch; lightning(c, x, y, x + cos(q) * l, y + sin(q) * l, S * 0.36, n + i, 1, 0); } }
    if (shot > 0) { lightning(c, X(at.tip), at.tip[1], hx, gy - 10, S * 0.9, floor(now * 16), min(1, shot * 1.5)); glow(c, hx, gy - 16, 90 * k, '255,236,140', 0.7 * shot); glow(c, X(at.tip), at.tip[1], 80 * k, '255,240,170', 0.7 * shot); }
    if (!down && !quiet && !ea) chatter(c, X(at.mouth) - 12 * k, at.mouth[1], k, now, dk, bf && bf.talk ? 1 : 0.85); if (st1 >= 0) babble(c, X(at.mouth) - 8 * k, at.mouth[1], hx, hy, k, st1, 0.42 * a.dur, dk);
    if (down && d > 4.4) for (let i = 0; i < 2; i++) { const q = ((d - 4.4) * 0.3 + i * 0.5) % 1; c.globalAlpha = sin(q * PI); c.font = `800 ${round((9 + q * 9) * S * 0.8)}px system-ui`; c.textAlign = 'center'; c.fillStyle = '#5a4a9c'; c.fillText('z', round(X(at.head) - (34 + q * 26) * k) + 2, round(at.head[1] - (26 + q * 50) * k) + 2); c.fillStyle = '#ffffff'; c.fillText('z', round(X(at.head) - (34 + q * 26) * k), round(at.head[1] - (26 + q * 50) * k)); c.globalAlpha = 1; }
    this.particles(now); this.letters(now); this.ms = this.ms * 0.94 + (performance.now() - t0) * 0.06;
  }
}
