// Filmen när hjälten möter The Riddle Sphinx: en jättestaty halvt begravd i öknens kvällssol. Ett öga tänds. Stenen spricker och
// färgen sveper över henne. Äventyrligt, inte mörkt: näsan ramlar av mitt i hennes stora entré.
// Sista bilden är stridens första: samma öken och samma platser. Uppspelaren finns i cinema.js, rösterna i audio/boss/.
import { playShots } from './cinema.js';
import { drawHero } from '../hero.js';
import { newSphinxLit, drawSphinx, sit, GLOW } from './sphinx-fig.js';
import { LIGHT } from './sphinx-layer.js';
import { desert, grains, mound } from './desert.js';
import { Puppet, hero, glow, cl, lerp, sm, seg, hash } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, exp } = Math;

// Page berättar. boss: true = sfinxens egen röst (se prototypes/audio/gen_bossfilm.py).
export const LINES = [
  { id: 's-statue', en: 'Wow! Look at that big statue!', sv: 'Oj! Titta, vilken stor staty!' },
  { id: 's-sleep', en: 'Is it sleeping?', sv: 'Sover den?' },
  { id: 's-who', en: 'Who are you?', sv: 'Vem är du?', boss: true },
  { id: 's-riddle', en: 'Nobody can answer my riddles!', sv: 'Ingen kan svara på mina gåtor!', boss: true },
];
const L = Object.fromEntries(LINES.map((l) => [l.id, l]));
const CSS = `.cin-sphinx .bf-title b { color:#ffe08a; text-shadow:0 calc(var(--u) * .7) 0 #1c4aa0, 0 calc(var(--u) * 1.1) 0 #1a1030, 0 0 calc(var(--u) * 5) #2a1040; } .cin-sphinx .wl-cap.boss .en { color:#9af0ff; letter-spacing:.02em; text-shadow:0 3px 0 #10203c, 0 0 16px #1590c0; }`;

function setup({ c, W, H, K, gy, short, shake }) {
  const PW = round(W * 1.16), hor = round(H * 0.62), bg = desert(PW, H, hor, K), end = desert(W, H, hor, K), lit = newSphinxLit(W, H), pup = new Puppet(W, H), m1 = mound(round(320 * K), round(92 * K), K, 1), m2 = mound(round(W * 0.8), round(44 * K), K, 7), me = def.o;
  const pan = (u) => c.drawImage(bg, -round((PW - W) * u), 0), crop = (im, x, y, z) => c.drawImage(im, round(x * im.width), round(y * H), round(W / z), round(H / z), 0, 0, W, H);
  const veil = (rgb, a) => { if (a > 0.004) { c.fillStyle = `rgba(${rgb},${min(1, a)})`; c.fillRect(0, 0, W, H); } };
  const vign = (a) => { const g = c.createRadialGradient(W / 2, H * 0.5, H * 0.4, W / 2, H * 0.5, W * 0.66); g.addColorStop(0, 'rgba(70,24,50,0)'); g.addColorStop(1, `rgba(70,24,50,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const shadow = (x, y, rx, ry, a = 0.4) => { c.fillStyle = `rgba(92,40,66,${a})`; for (let j = -ry; j <= ry; j++) { const w = rx * Math.sqrt(1 - (j / ry) ** 2); c.fillRect(round(x - w), round(y + j), round(2 * w), 1); } };
  const man = (x, y, k, fn, o = {}) => c.drawImage(pup.draw(fn, { a: 0.1, shade: '120,40,60', rim: '#ffe0a0', rx: -1, ...o }), 0, 0);
  // hjälten går: benen svänger och kroppen guppar
  const walk = (x, y, k, t, on) => man(x, y, k, (g) => { const ph = t * 7.5, leg = (hx, a) => { const s = sin(a) * on, l = max(0, cos(a)) * on; return [hx, 53, hx + s * 6.5, 59 - l * 3.5, -s * 0.25]; }, bob = abs(sin(ph)) * 1.4 * on; g.push(x, y, 0, k); g.push(-39.5, -61.5 - bob); drawHero(g, me.look, { ...me.gear, pet: null }, { t, noShadow: true, noPet: true, noFx: true, wAng: 0.42, ...(on > 0.05 ? { legs: { b: leg(35, ph + PI), f: leg(44, ph) } } : {}) }); g.pop(); g.pop(); });
  function sph(x, y, k, t, p, o = {}) { lit.clear(); lit.push(x, y, 0, k); const a = drawSphinx(lit, t, p); lit.pop(); const g = (p.glare || 0) * ((p.lid ?? 0) > 0.97 ? 0 : 1); c.drawImage(lit.shade({ ...LIGHT, ...o, pts: [...(g ? [{ x: a.eyeN[0] - 30 * k, y: a.eyeN[1], z: 30 * k, r: 130 * k, c: [0.06 * g, 0.3 * g, 0.4 * g] }] : []), ...(o.pts || [])] }), 0, 0); if (g) for (const e of [a.eyeN, a.eyeF]) glow(c, e[0], e[1], 34 * k * (0.6 + g * 0.5), '110,235,255', 0.55 * g); return a; }
  const STONE = () => 1, asleep = (t) => ({ head: [0.03, 0, 2], lid: 1, wing: 0.05, tail: 0, stone: STONE });
  // Sten kvar utanför en ojämn front som växer från ansiktet. Kanten glöder.
  const front = (x, y, r) => (X, Y) => { const n = (hash(X >> 3, Y >> 3) - 0.5) * 16 * K + (hash(X >> 1, Y >> 1) - 0.5) * 5 * K, d = Math.hypot(X - x, Y - y) + n; return d > r + 5 * K ? 1 : d > r ? 2 : 0; };
  function puffs(x, y, w, d, n, k = 1) { if (d < 0 || d > 1.6) return; const u = 1 - exp(-d * 2.6); for (const [col, o, m] of [['#b9764c', 0, 1], ['#e0a262', -0.2, 0.8], ['#f8d08a', -0.4, 0.45]]) { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, r = (5 + hash(i, 7) * 10) * K * k * (0.6 + u * 0.8) * max(0, 1 - d / 1.6), X = x + s * (hash(i, 2) * w * 0.4 + u * w * (0.3 + hash(i, 3) * 0.7)), Y = y - hash(i, 9) * 34 * K * k * u, q = r * m; for (let j = -floor(q); j <= q; j++) { const ww = Math.sqrt(max(0, q * q - j * j)); c.fillRect(round(X + o * r - ww), round(Y + o * r + j), round(2 * ww), 1); } } } }
  // Stenskal som flyger av
  function shards(x, y, d, n, sp, k = 1) { if (d < 0 || d > 2) return; for (let i = 0; i < n; i++) { const a = hash(i, 41) * PI * 2, v = (0.3 + hash(i, 42)) * sp, X = x + cos(a) * v * d + (hash(i, 45) - 0.5) * 60 * K * k, Y = y + (hash(i, 46) - 0.5) * 110 * K * k + sin(a) * v * d * 0.8 - 50 * K * d + 190 * K * d * d, s = max(2, round((2 + hash(i, 43) * 5) * K * k)); if (Y > H) continue; const w = max(1, round(s * abs(cos(d * 7 + i)))); c.fillStyle = '#6e5a58'; c.fillRect(round(X), round(Y), w + 1, s); c.fillStyle = '#b8a294'; c.fillRect(round(X), round(Y), w, max(1, s >> 1)); } }
  const trickle = (x, y, h, t, s) => { c.fillStyle = '#f8d48c'; for (let i = 0; i < 16; i++) { const u = (hash(i, s) + t * 1.3) % 1; c.fillRect(round(x + (hash(i, s + 1) - 0.5) * 5 * K * (0.4 + u)), round(y + u * u * h), 1, max(1, round(3 * K))); } };
  const HX = W * 0.17 + 12 * K, SX = W * 0.74 + 8 * K, SK = 0.6 * K, thump = (t, l) => l.reduce((v, a) => (t >= a ? max(v, exp(-(t - a) * 5)) : v), 0);

  const shots = {
    statue: { dur: 6.0, lines: [[1.4, L['s-statue']]], fx: [[0.2, 'sand', { len: 4 }]], draw(t) {
      const u = sm(t / 6.5), go = 1 - sm(seg(t, 3.0, 3.6)), sx = W * (0.86 - u * 0.16), x = W * 0.02 + min(t, 3.4) * W * 0.075; pan(u * 0.6); sph(sx, gy + 34 * K, 0.66 * K, 0, asleep(t), {}); c.drawImage(m1, round(sx - m1.width * 0.48), round(gy + 12 * K - m1.height * 0.62)); shadow(x, gy + 13 * K, 14 * K, 3 * K); walk(x, gy + 12 * K, 0.95 * K, t, go);
      grains(c, W, H, t, 46, K, 0.9); vign(0.34); veil('60,24,44', 1 - seg(t, 0, 0.8)); } },
    look: { dur: 4.8, lines: [[2.5, L['s-sleep']]], fx: [[0.4, 'sand', { len: 3 }]], draw(t) {
      const u = sm(t / 3.4), k = 1.5 * K, oy = lerp(-10, 150, u) * K * 1.5; crop(bg, 0.34, 0.02 + (1 - u) * 0.3, 1.9); const a = sph(W * 0.64, H * 1.12 + oy * 0.95, k, 0, asleep(t), { amb: [0.3, 0.25, 0.36] }); trickle(a.eyeF[0] - 20 * K, a.eyeF[1] - 40 * K, 150 * K, t, 3); trickle(a.eyeN[0] + 62 * K, a.eyeN[1] + 10 * K, 170 * K, t + 0.4, 8); grains(c, W, H, t, 34, K * 1.4, 0.9, 0); vign(0.42); } },
    eye: { dur: 3.0, fx: [[0.35, 'crack', { vol: 0.7 }], [1.15, 'eyes', { vol: 1.3 }], [1.2, 'crack']], draw(t) {
      const k = 3.3 * K, op = seg(t, 1.15, 1.35), sq = sm(seg(t, 1.9, 2.3)), j = thump(t, [0.35, 1.2]); shake(j * 5); crop(bg, 0.4, 0.05, 2.6); const p = { ...asleep(t), lid: op ? lerp(1, lerp(0.02, 0.3, sq), op) : 1, brow: sq, glare: op, look: [lerp(0.5, -0.8, sm(seg(t, 1.6, 1.9))), 0] }, ex = 14, ey = -225; const a = sph(W * 0.52 + 30 * k, H * 0.46 + 222 * k, k, 0, p, { amb: [0.24, 0.2, 0.32] });
      // sprickor ut från ögat
      const g = sm(seg(t, 0.35, 0.6)) * 0.45 + sm(seg(t, 1.15, 1.4)) * 0.55; for (let i = 0; i < 7; i++) { let an = i * 0.9 + 0.3, X = a.eyeN[0] + cos(an) * 22 * k, Y = a.eyeN[1] + sin(an) * 15 * k; for (let q = 0; q < 44 * K * g; q++) { if (hash(q >> 2, i) > 0.6) an += (hash(q, i + 9) - 0.5) * 0.9; X += cos(an) * 1.6; Y += sin(an) * 1.6; c.fillStyle = op ? '#8cf0ff' : '#33242c'; c.fillRect(round(X), round(Y), max(1, round(2.4 * K * (1 - q / (44 * K)))), max(1, round(1.4 * K))); } }
      if (op) glow(c, ...a.eyeN, 150 * K, '110,235,255', 0.35 * op + j * 0.3); shards(a.eyeN[0], a.eyeN[1], t - 1.18, 18, 120 * K, 0.8); trickle(a.eyeN[0] - 40 * K, a.eyeN[1] - 60 * K, 200 * K, t, 5); vign(0.55); veil('200,250,255', exp(-max(0, t - 1.18) * 9) * (t > 1.18) * 0.5); } },
    wake: { dur: 5.4, fx: [[0.05, 'thump', { vol: 0.6 }], [0.55, 'thump', { vol: 0.8 }], [1.0, 'crack'], [1.35, 'slam', { vol: 0.8 }], [1.4, 'crack'], [2.5, 'wings'], [2.6, 'sand', { len: 2 }], [3.4, 'chime']], draw(t) {
      const j = thump(t, [0.05, 0.55, 1.35]), rise = sm(seg(t, 1.3, 2.3)), wg = seg(t, 2.35, 2.85), wing = wg ? 1 + 2.7 * (wg - 1) ** 3 + 1.7 * (wg - 1) ** 2 : 0.05, dn = sm(seg(t, 4.3, 5.0)); shake(j * 9 + (t > 0.6 && t < 2.3 ? 2 : 0)); crop(end, 0, 0, 1); const y = gy + 5 * K + (1 - rise) * 58 * K, buzz = t < 1.35 ? sin(t * 70) * seg(t, 0.5, 1.3) * 1.6 * K : 0, fx = SX - 40 * SK, fy = y - 225 * SK, r = t < 1.35 ? 0 : (t - 1.35) * 210 * K;
      shadow(SX, gy + 4 * K, 90 * K * rise, 6 * K, 0.4 * rise); const p = sit(t, { lid: 0.12, brow: 1, glare: t < 1.35 ? 0.4 + 0.6 * abs(sin(t * 9)) : 1 - 0.28 * dn, wing: max(0.05, lerp(wing, 0.14, dn)), flap: (1 - dn) * (t > 2.8 ? sin((t - 2.8) * 6) * 0.07 : 0), hiss: seg(t, 2.6, 3) * (1 - dn), head: [-0.06 * seg(t, 2.4, 2.8) * (1 - dn), 0, 0] }); if (r < 380 * K) p.stone = r ? front(fx, fy, r) : STONE; sph(SX + buzz, y, SK, t, p, { flash: exp(-max(0, t - 1.35) * 7) * (t > 1.35) * 0.5 });
      if (rise < 1) c.drawImage(m1, round(SX - m1.width * 0.48), round(gy + 14 * K - m1.height * 0.62 * (1 - rise)), m1.width, round(m1.height * (1 - rise) + 1)); shards(SX - 10 * K, gy - 90 * K, t - 1.35, 60, 150 * K); puffs(SX, gy + 6 * K, 120 * K, t - 1.35, 34, 1.2); puffs(SX, gy + 8 * K, 200 * K, t - 2.5, 40, 1.1);
      const wind = seg(t, 2.5, 2.8) * (1 - seg(t, 4, 4.8)); shadow(HX - wind * 9 * K, gy + 2, 15 * K, 3 * K); man(HX, gy, 1.25 * K, (g) => hero(g, me.look, me.gear, HX - wind * 9 * K, gy + 1, 1.25 * K, t, { up: 1 - max(wind * 0.75, j * 0.3), blink: wind > 0.4 })); if (wind) { c.globalAlpha = 0.28 * wind; c.fillStyle = '#f4c880'; for (let i = 0; i < 26; i++) { const yy = H * (0.3 + hash(i, 1) * 0.6), l = (40 + hash(i, 2) * 90) * K, xx = W - ((hash(i, 3) * W + t * 620 * K) % (W + l)); c.fillRect(round(xx), round(yy), round(l), max(1, round((1 + hash(i, 4) * 3) * K))); } c.globalAlpha = 1; } grains(c, W, H, t * (1 + wind * 0.5), 40, K, 0.9); vign(0.35); if (short) veil('60,24,44', 1 - seg(t, 0.9, 1.2)); } },
    face: { dur: 8.0, lines: [[0.6, L['s-who'], 2.3], [5.2, L['s-riddle']]], hush: 7.6, fx: [[2.35, 'pop', { vol: 1.4 }], [3.1, 'thump', { vol: 0.35 }], [4.3, 'boing']], draw(t) {
      const say = (t > 0.6 && t < 1.8) || (t > 5.2 && t < 7.3) ? 0.2 + 0.6 * abs(sin(t * 10)) : 0, k = lerp(1.32, 1.42, sm(t / 8)) * K, off = t > 2.35 && t < 4.35, fall = seg(t, 2.35, 3.1), come = seg(t, 4.0, 4.35), again = sm(seg(t, 4.5, 5.0)); crop(bg, 0.3, 0.02, 1.7);
      const p = sit(t, { talk: say, lid: off ? lerp(0.0, 0.02, fall) : lerp(0.3, 0.2, again), brow: off ? -0.9 : 0.9, glare: off ? 0.85 : GLOW + 0.2 * again, look: off ? [-0.8, fall] : [-0.5, 0.1], wing: 0.3 + 0.5 * again, head: [off ? 0.12 * sm(fall) : sin(t * 1.3) * 0.03 - 0.05 * again, 0, off ? 6 * sm(fall) : 0], hiss: again }); if (off) p.nose = come ? [-58 * (1 - come), 150 * (1 - come) - 50 * sin(come * PI), -6 * (1 - come)] : [-58 * fall, -34 * sin(min(1, fall * 1.6) * PI) * (fall < 0.625) + 150 * max(0, fall - 0.35) / 0.65, -fall * 6]; else if (t < 5 && t > 4.35) p.nose = [0, sin((t - 4.35) * 34) * 4 * exp(-(t - 4.35) * 5), 0];
      sph(W * 0.6, H * 0.5 + 238 * k, k, t, p, { amb: [0.32, 0.26, 0.38] }); if (off && fall < 1) shake(0); puffs(W * 0.3, H * 1.02, 40 * K, t - 3.1, 10, 0.7); grains(c, W, H, t, 30, K * 1.4, 0.9, 0); if (again) glow(c, W * 0.45, H * 0.4, 190 * K, '90,220,255', 0.12 * again); vign(0.42); } },
    title: { dur: 4.4, title: 1.0, fx: [[1.0, 'slam', { vol: 0.6 }], [1.05, 'chime']], draw(t) {
      const j = thump(t, [1.0]), f = j * 0.6; shake(j * 5); crop(end, 0, 0, 1); shadow(SX, gy + 4 * K, 90 * K, 6 * K); sph(SX, gy + 5 * K, SK, t, sit(t, { wing: 0.35 + 0.05 * sin(t * 2), tab: 0.4 + f, dmg: 0 }), { flash: f * 0.3 }); shadow(HX, gy + 2, 15 * K, 3 * K); man(HX, gy, 1.25 * K, (g) => hero(g, me.look, me.gear, HX, gy + 1, 1.25 * K, t, { up: 1, ready: sm(seg(t, 0.8, 1.15)), blink: false })); grains(c, W, H, t, 34, K, 0.9); vign(0.3); veil('255,246,214', f * 0.4); } },
  };
  return { shots, cuts: ['eye'], order: short ? [{ n: 'wake', from: 0.9 }, { n: 'title' }] : ['statue', 'look', 'eye', 'wake', 'face', 'title'].map((n) => ({ n })) };
}
const def = { id: 'sphinx', css: CSS, title: '<b>THE RIDDLE SPHINX</b><span>The queen of riddles</span><small>Gåtornas drottning</small>', music: 'desert', base: 'audio/boss/', setup, o: null };
export function playSphinxFilm(el, o = {}) { def.o = { look: o.look, gear: o.gear || {} }; return playShots(el, o, def); }
