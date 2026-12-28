// Filmen när hjälten möter The Babbling Cloud King: ett slott bland molnen. En pratbubbla kommer drivande, och en till, och snart
// en hel skur. Ur molnen stiger kungen, och kronan kommer efter. Han frågar vad hjälten heter men väntar inte på svaret, och
// bubblorna fyller hela bilden. Så mörknar han, blixten slår mot kameran, och när det ljusnar är bilden stridens första.
// Uppspelaren finns i cinema.js, rösterna i audio/boss/ (gen_bossfilm.py king).
import { playShots } from './cinema.js';
import { drawHero } from '../hero.js';
import { newKingLit, drawKing, chat } from './king-fig.js';
import { boltPose, speech, chatter, babble, lightning, rain, mixLight } from './king-layer.js';
import { skyland, stormy, wisps } from './sky.js';
import { Puppet, hero, glow, cl, lerp, sm, seg, hash, drift } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, exp, sqrt } = Math;

// Page berättar. boss: true = kungens egen röst. k-oh sägs i striden, när han är besegrad (king-layer.js).
export const LINES = [
  { id: 'k-castle', en: 'Look! A castle in the clouds!', sv: 'Titta! Ett slott bland molnen!' },
  { id: 'k-hello', en: 'Hello, hello, hello! I am the king!', sv: 'Hej, hej, hej! Jag är kungen!', boss: true },
  { id: 'k-name', en: 'What is your name? No, no! I will talk!', sv: 'Vad heter du? Nej, nej! Jag ska prata!', boss: true },
  { id: 'k-never', en: 'He never listens!', sv: 'Han lyssnar aldrig!' },
  { id: 'k-talk', en: 'Now I will talk and talk and talk!', sv: 'Nu ska jag prata och prata och prata!', boss: true },
  { id: 'k-oh', en: 'Oh! You are listening.', sv: 'Åh! Du lyssnar.', boss: true },
];
const L = Object.fromEntries(LINES.map((l) => [l.id, l]));
const CSS = `.cin-king .bf-title b { color:#fff6d8; text-shadow:0 calc(var(--u) * .7) 0 #d8902a, 0 calc(var(--u) * 1.1) 0 #3a2478, 0 0 calc(var(--u) * 5) #4a2a9c; } .cin-king .bf-title span, .cin-king .bf-title small { text-shadow:0 2px 0 #2c1c64, 0 0 12px #2c1c64, 0 0 6px #2c1c64; } .cin-king .wl-cap.boss .en { color:#ffe89a; letter-spacing:.02em; text-shadow:0 3px 0 #33206c, 0 0 16px #5a3ac0; }`;

function setup({ c, W, H, K, gy, short, shake }) {
  const PW = round(W * 1.2), hor = round(H * 0.62), bg = skyland(PW, H, hor, K, { castle: 0.6, cs: 1.15, ball: 0.3, sun: 0.78 }), end = skyland(W, H, hor, K), dark = stormy(end, K), lit = newKingLit(W, H), pup = new Puppet(W, H), far = wisps(round(W * 1.4), round(44 * K), K, 5, 7, true), near = wisps(round(W * 1.5), round(70 * K), K * 2.6, 9, 4), me = def.o;
  const crop = (im, x, y, z) => c.drawImage(im, round(x * im.width), round(y * H), round(W / z), round(H / z), 0, 0, W, H), veil = (rgb, a) => { if (a > 0.004) { c.fillStyle = `rgba(${rgb},${min(1, a)})`; c.fillRect(0, 0, W, H); } };
  const vign = (a) => { const g = c.createRadialGradient(W / 2, H * 0.5, H * 0.45, W / 2, H * 0.5, W * 0.68); g.addColorStop(0, 'rgba(44,28,100,0)'); g.addColorStop(1, `rgba(44,28,100,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const shadow = (x, y, rx, ry, a = 0.32) => { c.fillStyle = `rgba(84,66,156,${a})`; for (let j = -ry; j <= ry; j++) { const w = rx * sqrt(1 - (j / ry) ** 2); c.fillRect(round(x - w), round(y + j), round(2 * w), 1); } };
  const man = (fn, o = {}) => c.drawImage(pup.draw(fn, { a: 0.1, shade: '80,60,150', rim: '#fff0d0', rx: -1, ...o }), 0, 0);
  const walk = (x, y, k, t, on, o) => man((g) => { const ph = t * 6.4, leg = (hx, a) => { const s = sin(a) * on, l = max(0, cos(a)) * on; return [hx, 53, hx + s * 6, 59 - l * 4.5, -s * 0.25]; }, bob = abs(sin(ph)) * 1.4 * on; g.push(x, y, 0.05 * on, k); g.push(-39.5, -61.5 - bob); drawHero(g, me.look, { ...me.gear, pet: null }, { t, noShadow: true, noPet: true, noFx: true, wAng: 0.42, ...(on > 0.05 ? { legs: { b: leg(35, ph + PI), f: leg(44, ph) } } : {}) }); g.pop(); g.pop(); }, o);
  // x, y = marken under honom. clip = allt under den höjden göms (när han stiger ur molnen)
  function king(x, y, k, t, p, o = {}) { lit.clear(); lit.push(x, y, 0, k); const a = drawKing(lit, t, p); lit.pop(); const s = p.storm || 0; if (s > 0.45) rain(c, a.under[0][0], a.under[1][0], a.under[0][1], o.gy ?? y, K, t, (s - 0.45) * 1.6); const ch = p.charge || 0, im = lit.shade({ ...mixLight(s), ...o, pts: ch > 0.05 ? [{ x: a.tip[0], y: a.tip[1], z: 40 * k, r: 210 * k, c: [1.1 * ch, ch, 0.6 * ch] }] : [] }); if (o.clip) c.drawImage(im, 0, 0, W, round(o.clip), 0, 0, W, round(o.clip)); else c.drawImage(im, 0, 0); if (s > 0.5 && p.lid < 0.9) for (const e of [a.eyeN, a.eyeF]) glow(c, e[0], e[1], 34 * k, '255,200,60', 0.6); return a; }
  function puffs(x, y, w, d, n, k = 1, up = 34) { if (d < 0 || d > 1.2) return; const u = 1 - exp(-d * 2.6); for (const [col, o, m] of [['#a498dc', 0, 1], ['#e4d4f0', -0.2, 0.8], ['#ffffff', -0.4, 0.5]]) { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, r = (6 + hash(i, 7) * 13) * K * k * (0.6 + u * 0.8) * max(0, 1 - d / 1.2), X = x + s * (hash(i, 2) * w * 0.4 + u * w * (0.3 + hash(i, 3) * 0.7)), Y = y - hash(i, 9) * up * K * k * u + d * d * 10 * K, q = r * m; for (let j = -floor(q); j <= q; j++) { const v = sqrt(max(0, q * q - j * j)); c.fillRect(round(X + o * r - v), round(Y + o * r + j), round(2 * v), 1); } } } }
  // En bubbla som spricker
  const burst = (x, y, r, d) => { if (d < 0 || d > 0.3) return; const u = d / 0.3; c.fillStyle = '#ffffff'; for (let j = 0; j < 10; j++) { const a = j * PI / 5, s = max(1, round((1 - u) * r * 0.24)); c.fillRect(round(x + cos(a) * r * (1.1 + u * 0.9)), round(y + sin(a) * r * (1 + u * 0.8)), s, s); } };
  const HX = W * 0.17 + 12 * K, SX = W * 0.74 + 4 * K, SK = 0.56 * K, thump = (t, l) => l.reduce((v, a) => (t >= a ? max(v, exp(-(t - a) * 5)) : v), 0), syl = (t) => abs(sin(t * 11)) * (0.65 + 0.35 * sin(t * 3.1));
  const talk = (t, o = {}) => { const s = syl(t); return { talk: 0.18 + 0.95 * s, open: 0.1 + s, up: 0.4 + 0.6 * abs(sin(t * 2.6)), bounce: sin(t * 11 - 0.9) * 3, ...o }; };
  // bubblorna som rusar mot kameran och fyller bilden
  const flood = (u, dk) => { const n = 54; for (let i = 0; i < n * u; i++) { const q = min(1, (n * u - i) / 6), r = (15 + hash(i, 71) * 22) * K; speech(c, hash(i, 72) * W, hash(i, 73) * H, r * sm(q) * 1.15, i, dk, 0.7, 0.9); } };

  const shots = {
    castle: { dur: 6.2, lines: [[1.3, L['k-castle'], 4.3]], fx: [[0.1, 'wind', { len: 5, vol: 0.4 }], [0.4, 'chime', { vol: 0.5 }], [4.5, 'pop', { vol: 0.3 }], [5.3, 'pop', { vol: 0.35 }]], draw(t) {
      const u = sm(t / 6.6), go = 1 - sm(seg(t, 4.2, 4.7)), x = W * 0.03 + min(t, 4.5) * W * 0.06, y = gy + 9 * K; c.drawImage(bg, -round((PW - W) * (0.1 + u * 0.8)), 0); drift(c, far, t * 9 * K, H * 0.24, 0.9);
      shadow(x, y + K, 14 * K, 3 * K); walk(x, y, 0.95 * K, t, go);
      for (const [at, yy, r, i] of [[3.3, 0.36, 8, 1], [4.0, 0.46, 10, 4], [4.6, 0.3, 11, 5]]) { const d = t - at; if (d > 0) speech(c, W * 1.04 - d * W * 0.22, H * yy + sin(d * 2.4 + i) * 7 * K, r * K, i, 0, 0.7, 0.9); }
      drift(c, near, t * 30 * K, H * 0.84, 0.9); vign(0.28); veil('255,244,232', 1 - seg(t, 0, 0.9)); } },
    bubbles: { dur: 3.9, fx: [[0.55, 'pop'], [1.15, 'pop'], [1.6, 'pop'], [1.7, 'mumble', { vol: 0.5 }], [2.0, 'pop'], [2.3, 'pop'], [2.5, 'mumble', { vol: 0.9 }], [2.6, 'pop'], [2.85, 'pop']], draw(t) {
      crop(bg, 0.42, 0.1, 1.45); drift(c, far, t * 14 * K, H * 0.2, 0.8); const hx = W * 0.24, hy = H * 0.98, k = 1.75 * K, hits = [0.55, 1.15, 1.6, 2.0, 2.3, 2.6, 2.85], j = thump(t, hits); shake(j * 1.5); shadow(hx, hy + 2, 30 * K, 4 * K);
      man((g) => hero(g, me.look, me.gear, hx - j * 5 * K, hy, k, t, { up: 1 - j * 0.3, blink: j > 0.45 }));
      hits.forEach((at, i) => { const X = hx + (10 + hash(i, 4) * 16) * K, Y = hy - (46 + hash(i, 5) * 44) * K, r = (13 + hash(i, 6) * 7 + i) * K, q = (t - at + 1.1) / 1.1; if (q > 0 && q < 1) speech(c, lerp(W * 1.1, X, q), lerp(H * (0.2 + hash(i, 8) * 0.4), Y, q) + sin(q * 8 + i) * 9 * K, r, i, 0, 0.8, 0.8); burst(X, Y, r, t - at); });
      const s = seg(t, 2.4, 3.9); for (let i = 0; i < 26; i++) { const q = (t - 2.3 - i * 0.055) / 1.0; if (q > 0 && q < 1.2) speech(c, lerp(W * 1.12, -W * 0.1, q), H * (0.06 + hash(i, 12) * 0.86) + sin(q * 7 + i) * 10 * K, (12 + hash(i, 13) * 17) * K, i, 0, 0.8, 0.7); } vign(0.25 + s * 0.1); } },
    rise: { dur: 6.7, lines: [[3.0, L['k-hello'], 6.3]], fx: [[0.2, 'thump', { vol: 0.6 }], [0.95, 'splat', { vol: 0.6 }], [0.95, 'wings'], [1.2, 'chime', { vol: 0.9 }], [2.45, 'boing'], [2.5, 'joy', { vol: 0.8 }]], draw(t) {
      const e = seg(t, 0.95, 1.75) - 1, rise = t < 0.95 ? 0 : 1 + 2.3 * e ** 3 + 1.3 * e * e, j = thump(t, [0.2, 0.95, 2.45]); shake(j * 5); c.drawImage(end, 0, 0); drift(c, far, t * 8 * K, H * 0.3, 0.75);
      const fall = seg(t, 1.7, 2.45), cr = t < 2.45 ? -330 * (1 - fall * fall) : -16 * abs(sin((t - 2.45) * 9)) * exp(-(t - 2.45) * 3), hi = sm(seg(t, 2.85, 3.1)), up = seg(t, 1.6, 1.8) * (1 - seg(t, 2.45, 2.55)), low = (1 - rise) * 330 * SK, wave = hi * sin(t * 7);
      const p = chat(t, { ...(hi > 0.5 ? talk(t, t > 5.3 ? {} : {}) : { talk: 0.1, open: 0.8 * rise, up: up || 0.3, bounce: 0 }), sq: 0.7 * thump(t, [2.45]), head: [0.16 * up + 0.05 * wave, 0, 0], look: up ? [0.2, -1.4] : [-0.6, 0.15], lid: t > 2.45 && t < 2.6 ? 1 : 0.2, crown: [6 * (1 - fall), cr, 0.5 * (1 - fall)], handN: [122 + 14 * wave, -194], handF: [lerp(-128, -138, hi), lerp(-122, -176, hi)], rod: -0.1 + 0.1 * wave });
      shadow(SX, gy + 3 * K, 72 * K * cl(rise), 5 * K); const a = king(SX, gy + 4 * K + low, SK, t, p, { clip: rise < 1 ? gy + 8 * K : 0 }); if (rise < 1) puffs(SX, gy + 6 * K, 110 * K, 0.18, 22, 1.1 * max(0.5, 1 - cl(rise)), 12); puffs(SX, gy + 6 * K, 150 * K, t - 0.95, 46, 1.3, 70); if (t < 1.1) puffs(SX, gy + 5 * K, 100 * K, t - 0.2, 16, 0.8);
      if (hi) chatter(c, a.mouth[0] - 8 * K, a.mouth[1], SK * 1.25, t, 0, hi, 5); if (t > 2.45 && t < 2.8) for (let i = 0; i < 8; i++) { const q = (t - 2.45) / 0.35, b = i * PI / 4; c.fillStyle = '#ffe98a'; c.fillRect(round(a.crown[0] + cos(b) * (30 + q * 30) * K), round(a.crown[1] + sin(b) * (20 + q * 20) * K), 3, 3); }
      shadow(HX, gy + 2, 15 * K, 3 * K); man((g) => hero(g, me.look, me.gear, HX, gy + 1, 1.25 * K, t, { up: 1 - min(0.5, j * 0.5), blink: j > 0.6 })); vign(0.24); veil('255,250,255', (1 - seg(t, 0, 0.3)) * (short ? 0 : 1)); } },
    ask: { dur: 6.6, lines: [[0.4, L['k-name'], 4.3]], fx: [[2.05, 'pop', { vol: 0.5 }], [2.75, 'splat', { vol: 0.5 }], [4.5, 'mumble'], [5.3, 'mumble'], [5.0, 'bubble', { vol: 0.6 }]], draw(t) {
      crop(end, 0.12, 0.13, 1.28); const G = H * 0.93, hx = W * 0.2, ask = sm(seg(t, 0.2, 0.6)) * (1 - sm(seg(t, 1.9, 2.3))), no = sm(seg(t, 2.2, 2.5)) * (1 - sm(seg(t, 3.3, 3.6))), on = sm(seg(t, 3.4, 3.8)), said = t > 0.4 && (t < 1.75 || t > 2.2), j = thump(t, [2.75]); shake(j * 4 + on * 0.8);
      const p = chat(t, { ...(said ? talk(t) : { talk: 0.05, open: 0.2, up: 1 }), lean: -0.14 * ask + 0.05 * on, head: [-0.12 * ask + 0.13 * no * sin(t * 13) + 0.07 * on * sin(t * 4), -14 * ask, 4 * ask], look: on ? [0.5 * sin(t * 1.7), -0.6] : [-0.9, 0.35], handN: [lerp(122, 104, on) + (no * 18 + on * 12) * sin(t * 11), -190 + on * 12 * cos(t * 9)], handF: [-128 - 14 * on, -122 - 50 * on], rod: -0.14 + 0.25 * on, brow: -0.4 + 0.5 * no });
      const sx = W * 0.75; shadow(sx, G + 2, 100 * K, 7 * K); const a = king(sx, G + 3 * K, 0.76 * K, t, p, { gy: G }); shadow(hx, G + 2, 24 * K, 4 * K); man((g) => hero(g, me.look, me.gear, hx - on * 8 * K, G, 1.6 * K, t, { up: 1 - max(j * 0.5, on * 0.35), blink: j > 0.4 }));
      // hjälten hinner börja svara, men kungens bubbla är större
      const by = H * 0.3, g = sm(seg(t, 2.0, 2.3)); if (t < 2.75) { speech(c, hx + 24 * K, by, 15 * K * g, 6, 0, -0.6, 1); const q = seg(t, 2.35, 2.75); if (q) speech(c, lerp(a.mouth[0], hx + 26 * K, q), lerp(a.mouth[1], by, q) - sin(q * PI) * 20 * K, (8 + q * 26) * K, 3, 0, 1, 0.3); } else if (t < 3.7) { speech(c, hx + 26 * K, by + (t - 2.75) * 8 * K, 34 * K * (1 + 0.12 * j), 3, 0, 1, 0.5, 1 - seg(t, 3.5, 3.7)); burst(hx + 24 * K, by, 24 * K, t - 2.75); }
      if (on) babble(c, a.mouth[0] - 6 * K, a.mouth[1], hx + 10 * K, G - 60 * K, 0.8 * K, t - 3.6, 3.4, 0, 60, 1.2); vign(0.26); } },
    never: { dur: 4.4, lines: [[0.5, L['k-never'], 2.7]], fx: [[0.1, 'mumble', { vol: 0.7 }], [1.0, 'mumble', { vol: 0.7 }], [1.9, 'mumble', { vol: 0.7 }], [2.8, 'mumble', { vol: 0.7 }], [1.6, 'bubble', { vol: 0.5 }], [3.0, 'bubble', { vol: 0.5 }], [4.1, 'pop']], draw(t) {
      crop(end, 0.04, 0.06, 1.1); const G = H * 0.86, w = sin(t * 2.4), p = chat(t, talk(t, { look: [0.7, -0.9], head: [0.2 + 0.08 * w, 8, 0], lean: 0.08, handN: [118 + 14 * w, -196 + 12 * cos(t * 3)], handF: [-134, -160 + 10 * w], rod: 0.05 + 0.1 * w, lid: 0.55, brow: -0.6 }));
      shadow(W * 0.76, G + 3 * K, 84 * K, 6 * K); const a = king(W * 0.76, G + 4 * K, 0.63 * K, t, p, { gy: G }); chatter(c, a.mouth[0] - 6 * K, a.mouth[1], 0.8 * K, t, 0, 1, 6); shadow(HX, G + 2, 17 * K, 3 * K); man((g) => hero(g, me.look, me.gear, HX, G + 1, 1.4 * K, t, { up: 0.75, blink: t > 1.4 && t < 2.6 }));
      // bubblorna staplas som ett berg över hjälten
      const n = floor(seg(t, 0.2, 3.9) * 46); for (let i = 0; i < n; i++) { const born = 0.2 + i / 46 * 3.7, d = t - born, r = (12 + hash(i, 21) * 10) * K, l = floor(i / 9), X = W * (0.02 + ((i % 9) + (l % 2) * 0.5) * 0.115), Y = H * 1.0 - l * 19 * K - hash(i, 22) * 8 * K, f = min(1, d * 2.6); speech(c, lerp(a.mouth[0], X, sm(f)), lerp(a.mouth[1], Y, f * f) - sin(f * PI) * 60 * K, r * min(1, 0.12 + f * 1.1), i, 0, 0.7, 0.9); } vign(0.3); } },
    face: { dur: 6.4, lines: [[1.5, L['k-talk'], 4.7]], fx: [[0.05, 'pop'], [2.3, 'thunder', { vol: 0.8 }], [3.6, 'whirr', { vol: 0.8 }], [4.4, 'whirr'], [5.3, 'thunder', { vol: 1.2 }], [5.32, 'crack', { vol: 0.6 }]], draw(t) {
      const st = sm(seg(t, 2.1, 3.3)), say = t > 1.5 && t < 4.4, ch = sm(seg(t, 3.6, 5.2)), f = exp(-max(0, t - 2.3) * 7) * (t > 2.3) * 0.5, b = seg(t, 5.3, 5.36), k = lerp(1.4, 1.62, sm(t / 6)) * K; shake(ch * 2 + b * 9 + (t > 2.3 ? exp(-(t - 2.3) * 4) * 5 : 0)); crop(end, 0.4, 0.04, 1.7); if (st) { c.globalAlpha = st; crop(dark, 0.4, 0.04, 1.7); c.globalAlpha = 1; }
      if (st > 0.7) { const q = t % 1.1, s = floor(t / 1.1); if (q < 0.14) lightning(c, W * (0.1 + hash(s, 3) * 0.3), -4, W * (0.06 + hash(s, 4) * 0.4), H * 0.6, K * 0.7, s + floor(q * 24), 0.9); }
      const p = chat(t, { ...(say ? talk(t) : { talk: ch > 0.3 ? 0.5 + 0.5 * b : 0.04, open: 0.3, up: 1 - st, bounce: 0 }), storm: st, brow: lerp(-0.2, 0.62, st), lid: (t > 0.55 && t < 0.68) || (t > 0.95 && t < 1.08) ? 1 : lerp(0.1, 0.28, st), look: [-0.7, 0.2], head: [0.05 * sin(t * 3) * (say ? 1 : 0) - 0.07 * st, -4 * st, 0], crown: [6 * st, -4 - 8 * f, 0.2 * st], handF: [lerp(-112, -100, ch), lerp(-130, -236, ch)], rod: lerp(-0.1, 0.12, ch), charge: ch * (0.75 + 0.25 * sin(t * 40)), handN: [116, lerp(-170, -200, st)] });
      const a = king(W * 0.66, H * 0.5 + 236 * k, k, t, p, { flash: f + b * 0.4 }); if (say) chatter(c, a.mouth[0] - 10 * K, a.mouth[1], k * 0.8, t * 1.5, st > 0.5 ? 1 : 0, 1, 5);
      if (ch > 0.1) { const n = floor(t * 18), [x, y] = a.tip; glow(c, x, max(8, y), 70 * k * ch, '255,236,140', 0.8 * ch); for (let i = 0; i < 4; i++) { const q = hash(n, i) * 7, l = (24 + hash(n, i + 4) * 40) * k * ch; lightning(c, x, max(8, y), x + cos(q) * l, max(8, y) + sin(q) * l, K * 0.5, n + i, 1, 0); } }
      if (b) lightning(c, a.tip[0], max(8, a.tip[1]), W * 0.16, H * 1.05, K * 3, floor(t * 14), 1 - seg(t, 5.8, 6), 3); flood(seg(t, 5.42, 6.0), 1); vign(0.3 + st * 0.15); veil('255,250,226', seg(t, 5.75, 6.15)); } },
    title: { dur: 5.0, title: 1.5, fx: [[0.2, 'pop', { vol: 0.5 }], [0.45, 'pop', { vol: 0.5 }], [0.7, 'pop', { vol: 0.4 }], [1.5, 'slam', { vol: 0.6 }], [1.55, 'joy', { vol: 0.7 }]], draw(t) {
      const j = thump(t, [1.5]), st = short ? 0 : 1 - sm(seg(t, 0.5, 1.4)); shake(j * 5); c.drawImage(end, 0, 0); if (st) { c.globalAlpha = st; c.drawImage(dark, 0, 0); c.globalAlpha = 1; } drift(c, far, t * 8 * K, H * 0.3, 0.75 * (1 - st)); shadow(SX, gy + 3 * K, 70 * K, 5 * K);
      const a = king(SX, gy + 4 * K, SK, t, chat(t, { storm: st, crown: [0, -3 - 26 * j * abs(sin((t - 1.5) * 9)), 0.04] }), { flash: j * 0.2 }); chatter(c, a.mouth[0] - 7 * K, a.mouth[1], SK, t, st > 0.5 ? 1 : 0, 0.85); shadow(HX, gy + 2, 15 * K, 3 * K); man((g) => hero(g, me.look, me.gear, HX, gy + 1, 1.25 * K, t, { up: 1, ready: sm(seg(t, 1.3, 1.65)), blink: false })); vign(0.22); veil('255,250,226', j * 0.25); if (!short) veil('255,250,226', 1 - seg(t, 0, 0.5)); } },
  };
  return { shots, cuts: ['ask', 'title'], order: short ? [{ n: 'rise', from: 0.9 }, { n: 'title', from: 0.6 }] : ['castle', 'bubbles', 'rise', 'ask', 'never', 'face', 'title'].map((n) => ({ n })) };
}
const def = { id: 'king', css: CSS, title: '<b>THE BABBLING CLOUD KING</b><span>The king who never listens</span><small>Kungen som aldrig lyssnar</small>', music: 'winter', base: 'audio/boss/', setup, o: null };
export function playFilm(el, o = {}) { def.o = { look: o.look, gear: o.gear || {} }; return playShots(el, o, def); }
