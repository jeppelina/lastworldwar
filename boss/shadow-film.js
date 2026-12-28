// Filmen när hjälten möter The Emperor's Shadow: hjälten går på en trasig ö, och de andra öarna svävar tysta och utan färg. Hjältens
// egen skugga blir längre och längre, får en krona, släpper från fötterna och reser sig. Den suger ut de små orden ur öarna, och till
// sist är allt mörkt utom två ögon. Då öppnar hjälten sin lilla bok, och ljuset slår ut. Sista bilden är stridens första.
// Uppspelaren finns i cinema.js, rösterna i audio/boss/ (gen_bossfilm.py shadow).
import { playShots } from './cinema.js';
import { drawHero } from '../hero.js';
import { newShadowLit, drawShadow, loom, fumes, pool, halo, shardLight } from './shadow-fig.js';
import { eyes, cover, shatter, flat, flatEyes, book, beam, shieldPose, mixLight, DARK } from './shadow-layer.js';
import { voidland, makeIsles, drawIsles, islePos } from './void.js';
import { Puppet, hero, glow, canvas, cl, lerp, sm, seg, hash } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, exp, sqrt } = Math;

// Page berättar. boss: true = skuggans egen röst. s7-notyet sägs i striden, när han glider bort (shadow-layer.js).
export const LINES = [
  { id: 's7-quiet', en: 'It is so quiet here.', sv: 'Det är så tyst här.' },
  { id: 's7-look', en: 'Look! Your shadow!', sv: 'Titta! Din skugga!' },
  { id: 's7-words', en: 'Little words. Give them to me.', sv: 'Små ord. Ge dem till mig.', boss: true },
  { id: 's7-dark', en: 'Now it is dark.', sv: 'Nu är det mörkt.', boss: true },
  { id: 's7-book', en: 'Open your book!', sv: 'Öppna din bok!' },
  { id: 's7-notyet', en: 'Not yet.', sv: 'Inte än.', boss: true },
];
const L = Object.fromEntries(LINES.map((l) => [l.id, l]));
const WORDS = ['cat', 'sun', 'red', 'fish', 'tree', 'big', 'ice', 'dog', 'run', 'fire', 'happy', 'blue', 'book', 'bird', 'jump', 'sand', 'moon', 'milk', 'frog', 'star'];
const CSS = `.cin-shadow .bf-title b { color:#ffe9b0; text-shadow:0 calc(var(--u) * .7) 0 #8a5420, 0 calc(var(--u) * 1.1) 0 #160a30, 0 0 calc(var(--u) * 5) #7a3ad0; } .cin-shadow .bf-title span, .cin-shadow .bf-title small { text-shadow:0 2px 0 #160a30, 0 0 12px #160a30, 0 0 6px #160a30; } .cin-shadow .wl-cap.boss .en { color:#ffc768; letter-spacing:.06em; text-shadow:0 3px 0 #1c0c3c, 0 0 18px #8a3ae0; }`;

function setup({ c, W, H, K, gy, short, shake }) {
  const PW = round(W * 1.24), hor = round(H * 0.62), bg = voidland(PW, H, hor, K, { gx: 0.62 }), end = voidland(W, H, hor, K), isles = makeIsles(K, W / H), lit = newShadowLit(W, H), pup = new Puppet(W, H), me = def.o;
  const veil = (rgb, a) => { if (a > 0.004) { c.fillStyle = `rgba(${rgb},${min(1, a)})`; c.fillRect(0, 0, W, H); } }, vign = (a) => { const g = c.createRadialGradient(W / 2, H * 0.5, H * 0.42, W / 2, H * 0.5, W * 0.66); g.addColorStop(0, 'rgba(6,3,18,0)'); g.addColorStop(1, `rgba(6,3,18,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  // en närmare bild: samma slagfält, uppförstorat kring (x, y)
  const wide = canvas(W, H), wc = wide.getContext('2d'), near = (x, y, z, t, col = 0) => { wc.drawImage(end, 0, 0); drawIsles(wc, isles, W, H, K, t, col); c.drawImage(wide, round(x * W), round(y * H), round(W / z), round(H / z), 0, 0, W, H); };
  const sil = canvas(W, H), sc = sil.getContext('2d'), silhouette = () => { sc.globalCompositeOperation = 'copy'; sc.drawImage(pup.c, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#0a0618'; sc.fillRect(0, 0, W, H); return sil; };
  const man = (fn, o = {}) => c.drawImage(pup.draw(fn, { a: 0.2, shade: '40,22,96', rim: '#d9b2ff', rx: -1, ...o }), 0, 0);
  const walk = (x, y, k, t, on, o = {}) => (g) => { const ph = t * 6.2, leg = (hx, a) => { const s = sin(a) * on, l = max(0, cos(a)) * on; return [hx, 53, hx + s * 6, 59 - l * 4.5, -s * 0.25]; }, bob = abs(sin(ph)) * 1.4 * on; g.push(x, y, 0.05 * on * (o.back ? -1 : 1), k); g.push(-39.5, -61.5 - bob); drawHero(g, me.look, { ...me.gear, pet: null }, { t, noShadow: true, noPet: true, noFx: true, wAng: 0.42, blink: o.blink ?? (t % 3.4) < 0.14, ...(on > 0.05 ? { legs: { b: leg(35, ph + PI), f: leg(44, ph) } } : {}) }); g.pop(); g.pop(); };
  // skuggan stående: x, y = marken under honom. am = hur mycket han brinner, po = pölens storlek
  function boss(x, y, k, t, p, o = {}) {
    lit.clear(); lit.push(x, y, 0, k); const a = drawShadow(lit, t, p); lit.pop(); const r = p.rage || 0, am = o.am ?? 1; if (o.po !== 0) pool(c, x + 6 * k, y, 150 * k * (o.po ?? 1), k, t); const im = lit.shade({ ...mixLight(r), flash: o.flash || 0, pts: [...shardLight(a, k, p), ...(o.pts || [])] });
    fumes(c, a, k, t, 0, true, am, r); if (p.rise !== undefined && p.rise < 1) c.drawImage(im, 0, 0, W, round(y + 2 * K), 0, 0, W, round(y + 2 * K)); else c.drawImage(im, 0, 0); fumes(c, a, k, t, 0, false, am, r); if ((p.rise ?? 1) > 0.55) halo(c, a, k, p, 1, 0, glow); return a;
  }
  // kejsarens siluett, för skuggan på marken. F = var fötterna är, E = ögonen räknat från fötterna, SH = höjden
  // Ritad för sig, med smal hals och hög krona, så att den går att läsa när den ligger platt.
  let kung = null; const crowned = () => { if (kung) return kung; const k = 0.62 * K, w = round(260 * k), h = round(350 * k), half = [[13, 206], [40, 214], [66, 212], [92, 246], [84, 196], [70, 172], [58, 120], [76, 60], [104, 14], [112, 2], [90, 8], [78, 0], [60, 9], [44, 1], [24, 8], [0, 0]], crown = [[13, 206], [38, 218], [46, 240], [42, 258], [84, 300], [50, 278], [46, 324], [22, 280], [0, 346]], R = [...[...crown].reverse(), ...half.slice(1)], P = [...R, ...R.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    const pic = (col) => { const m = canvas(w, h), g = m.getContext('2d'); g.fillStyle = col; g.beginPath(); P.forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](w / 2 + x * k, h - 1 - y * k)); g.closePath(); g.fill(); return m; }; kung = { im: pic('#0a0618'), edge: pic('#7a48c4'), x: w / 2, y: h - 1, h: 330 * k, E: [[-20 * k, -240 * k], [20 * k, -240 * k]] }; return kung; };
  const say = (w, x, y, s, a, col = '#ffe39a') => { if (a <= 0.02) return; c.font = `800 ${round(s)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = a; c.fillStyle = '#4a2410'; c.fillText(w, round(x) + 1, round(y) + 1); c.fillStyle = col; c.fillText(w, round(x), round(y)); c.globalAlpha = 1; };
  const HX = W * 0.17 + 12 * K, SX = W * 0.74, SK = min(0.53 * K, W * 0.44 / 300), thump = (t, l) => l.reduce((v, a) => (t >= a ? max(v, exp(-(t - a) * 5)) : v), 0);

  const shots = {
    quiet: { dur: 5.4, lines: [[1.6, L['s7-quiet'], 4.6]], fx: [[0.1, 'wind', { len: 5.5, vol: 0.5 }], [3.4, 'chime', { vol: 0.2 }]], draw(t) {
      const u = sm(t / 6.4), go = 1 - sm(seg(t, 4.4, 4.9)), x = W * 0.05 + min(t, 4.65) * W * 0.062, y = gy + 8 * K, dx = (PW - W) * (0.1 + u * 0.8); c.drawImage(bg, -round(dx), 0); drawIsles(c, isles, W, H, K, t, 0, dx * 0.8 - W * 0.06);
      const m = walk(x, y, 0.95 * K, t, go); pup.draw(m, {}); const l = lerp(0.35, 0.6, u); flat(c, silhouette(), x, y, x, y, [l, 0.05 * l], [0.42, 0.16], 0.62); man(m); vign(0.45); veil('6,3,18', 1 - seg(t, 0, 1)); } },
    look: { dur: 6.8, lines: [[2.5, L['s7-look'], 4.6]], fx: [[0.6, 'whirr', { vol: 0.35 }], [2.0, 'whirr', { vol: 0.5 }], [4.1, 'sand', { vol: 0.7 }], [4.15, 'thump', { vol: 0.7 }], [5.35, 'eyes', { vol: 0.8 }]], draw(t) {
      const G = H * 0.84, hx = W * 0.17, k = 1.35 * K, off = sm(seg(t, 4.1, 5.5)), j = thump(t, [4.15]); shake(j * 3); near(0.02, 0.17, 1.2, t);
      // skuggan växer, först som hjälten, sedan med krona och mantel
      const len = lerp(0.7, 2.8, sm(seg(t, 0.4, 3.6))) * (1 + 0.02 * sin(t * 5)), cr = sm(seg(t, 1.5, 3.2)), Q = crowned(), m = (g) => hero(g, me.look, me.gear, hx - off * 9 * K, G, k, t, { up: 1 - j * 0.3, blink: t > 2.6 && t < 2.75 }); pup.draw(m, {}); const sx = hx + off * W * 0.2, hh = 62 * k, s = hh * len / Q.h, w = (v) => sin(t * 2.2 + v) * 0.03;
      if (cr < 1) flat(c, silhouette(), hx, G, sx, G + 1, [len, -0.02 * len], [0.42, 0.2], (1 - sm(seg(cr, 0.6, 1))) * 0.86); if (cr > 0) { const V = [0.12 * s * cr, 0.36 * lerp(0.4, 1, cr)], U = [s * 0.98, -0.15 * s * cr + w(0)]; for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) flat(c, Q.edge, Q.x, Q.y, sx + ox, G + 1 + oy, U, V, 0.5 * sm(seg(cr, 0.5, 1))); flat(c, Q.im, Q.x, Q.y, sx, G + 1, U, V, 0.92 * sm(seg(cr, 0, 0.4))); if (off > 0) pool(c, sx + 4 * K, G + 2 * K, 30 * K * off, K * 0.8, t); const e = seg(t, 5.35, 5.6); if (e) flatEyes(c, Q.E, sx, G + 1, U, V, 1.9 * K, e); }
      man(m); vign(0.5); } },
    rise: { dur: 5.4, fx: [[0.15, 'inhale', { vol: 0.6 }], [0.5, 'thump', { vol: 0.8 }], [1.2, 'servo', { vol: 0.25 }], [3.05, 'eyes'], [3.1, 'thump', { vol: 1.2 }], [3.5, 'roar', { vol: 0.35 }]], draw(t) {
      const u = seg(t, 0.4, 2.8), r = sm(u) * 0.92 + u * 0.08, on = seg(t, 3.0, 3.15), fl = max(0, 1 - (t - 3.05) / 0.5) * on, j = thump(t, [0.5, 3.1]); shake(j * 5 + (u > 0 && u < 1 ? 1.4 : 0)); c.drawImage(end, 0, 0); drawIsles(c, isles, W, H, K, t, 0);
      const p = loom(t, { rise: r, arms: 0.42 * sm(seg(t, 1.6, 3.4)), eye: on * (1 + fl * 0.6), lid: on ? 0.12 : 1, shard: 0.25 + 0.75 * on + fl * 0.4, head: [0.22 * (1 - sm(seg(t, 2.5, 3.05))), 0, 8 * (1 - sm(seg(t, 2.5, 3.05)))], handF: [lerp(-70, -112, sm(seg(t, 2, 3.2))), lerp(-100, -136, sm(seg(t, 2, 3.2)))], handN: [lerp(70, 100, sm(seg(t, 2, 3.2))), -112], wind: 0.8 * (1 - u) + 0.15 + fl }); if (fl) glow(c, SX, gy - 190 * SK, 210 * K * (1.2 - fl * 0.3), '255,190,90', 0.5 * fl);
      boss(SX, gy + 3 * K, SK, t, p, { am: sm(seg(t, 1.2, 3)), po: lerp(0.35, 1, sm(seg(t, 0, 1.2))) }); const bk = sm(seg(t, 3.1, 3.7)); man((g) => hero(g, me.look, me.gear, HX - bk * 5 * K, gy + 1, 1.25 * K, t, { up: 1 - min(0.5, thump(t, [3.1]) * 0.6), blink: t > 3.1 && t < 3.3 })); vign(0.42); if (!short) veil('6,3,18', 1 - seg(t, 0, 0.35)); } },
    words: { dur: 6.4, lines: [[1.5, L['s7-words'], 5.2]], fx: [[0.3, 'inhale', { vol: 0.7 }], [0.6, 'chime', { vol: 0.4 }], [2.4, 'inhale', { vol: 0.7 }], [3.4, 'chime', { vol: 0.35 }], [4.6, 'inhale', { vol: 0.8 }], [5.9, 'thump', { vol: 0.8 }]], draw(t) {
      const z = 1.16, ox = 0.07, oy = 0.12, G = H * 0.9, sx = W * 0.76, k = SK * 1.12; near(ox, oy, z, t); const pull = sm(seg(t, 0.2, 1)), sum = seg(t, 1.2, 5.8); veil('6,3,18', 0.35 * sum); shake(pull * 0.7);
      const p = loom(t, { handF: [-150 + sin(t * 1.3) * 5, -178 + sin(t * 1.6) * 5], reach: 0.8 * pull, curl: 0.5 + 0.4 * sin(t * 2.2), handN: [lerp(100, 132, pull), lerp(-122, -170, pull)], curlN: 0.3, shard: 0.9 + 0.35 * sum + 0.12 * sin(t * 9), head: [-0.06, -4, 0], look: -0.9, arms: 0.42 + 0.3 * pull, wind: 0.15 + 0.5 * pull, size: 1 + 0.06 * sum, lid: 0.22, eye: t > 1.5 && t < 4.6 ? 1.05 + 0.25 * abs(sin(t * 8)) : 1 }), a = boss(sx, G + 2 * K, k, t, p, { am: 1 + 0.3 * sum });
      // orden lossnar från öarna och dras in i skärvan
      const I = isles.filter((i) => i.kind !== 'stone'), n = 24; for (let i = 0; i < n; i++) { const isl = I[i % I.length], [ix, iy] = islePos(isl, W, H, K, t), x0 = (ix - ox * W) * z + (hash(i, 51) - 0.5) * 70 * isl.s * z, y0 = (iy - oy * H) * z + (6 - floor(i / I.length) * 15 - hash(i, 52) * 4) * K, t1 = 0.2 + i / n * 4.4, q = (t - t1) / 1.55, w = WORDS[i % WORDS.length], s = (9 + hash(i, 53) * 5) * K; if (x0 > sx + 60 * K && i % 2) continue;
        if (q < 0) { say(w, x0, y0 + sin(t * 3 + i) * 2 * K, s, 0.9 * seg(t, 0.05, 0.4)); continue; } if (q > 1) continue; const e = q * q * (1.4 - 0.4 * q), bx = lerp(x0, a.chest[0], 0.45), byy = min(y0, a.chest[1]) - (34 + hash(i, 54) * 40) * K, X = (v) => (1 - v) ** 2 * x0 + 2 * v * (1 - v) * bx + v * v * a.chest[0], Y = (v) => (1 - v) ** 2 * y0 + 2 * v * (1 - v) * byy + v * v * a.chest[1]; for (let l = 1; l < 7; l++) { const v = max(0, e - l * 0.022); c.globalAlpha = 0.8 - l * 0.11; c.fillStyle = '#ffd45a'; const r = max(1, round((3.6 - l * 0.45) * K * 0.8)); c.fillRect(round(X(v)), round(Y(v)), r, r); } c.globalAlpha = 1; glow(c, X(e), Y(e), 18 * K, '255,214,110', 0.35); say(w, X(e), Y(e), s * (1 - 0.6 * e), 1); }
      glow(c, a.chest[0], a.chest[1], 70 * K * (0.6 + 0.6 * sum), '255,214,120', 0.3 + 0.3 * sum); man((g) => hero(g, me.look, me.gear, W * 0.13, G, 1.4 * K, t, { up: 1 - 0.18 * sum }), { a: 0.2 + 0.2 * sum }); vign(0.5); } },
    dark: { dur: 5.0, lines: [[2.1, L['s7-dark'], 4.2]], fx: [[0.1, 'inhale', { vol: 0.8 }], [1.5, 'shut', { vol: 0.8 }], [1.55, 'thump', { vol: 1.1 }], [3.2, 'thump', { vol: 0.5 }], [4.2, 'thump', { vol: 0.7 }]], draw(t) {
      c.drawImage(end, 0, 0); drawIsles(c, isles, W, H, K, t, 0); veil('6,3,18', 0.35); const g1 = seg(t, 0, 1.55), back = min(t, 1.5) * 16 * K, hx = HX + 26 * K - back, z = sm(seg(t, 1.2, 4.9)); shake(thump(t, [1.55]) * 5); if (t < 1.7) boss(SX - 10 * K * g1, gy + 3 * K, SK * (1 + 0.1 * g1), t, loom(t, { rage: 0.5 * g1, handF: [-150, -230], handN: [146, -232], reach: 1, curl: 0.2, wind: 1, eye: 1.2 }), { am: 1.2 }); man(walk(hx, gy + 1, 1.25 * K, t, 1 - seg(t, 1.3, 1.6), { back: true, blink: false }), { a: 0.35 });
      cover(c, W, H, hx, gy - 36 * K, lerp(W * 0.95, 0, g1 ** 0.8), t, 1); if (t > 1.0) eyes(c, lerp(SX - 6 * K, W * 0.5, z), lerp(gy - 262 * SK, H * 0.42, z), lerp(SK * 1.12, 2.7 * K, z), t, seg(t, 1.0, 1.3), t > 3.55 && t < 3.72 ? 1 : lerp(0.12, 0.34, seg(t, 3.7, 4.9))); } },
    book: { dur: 6.0, lines: [[0.5, L['s7-book'], 2.4]], fx: [[1.5, 'pop', { vol: 0.35 }], [1.6, 'chime', { vol: 0.5 }], [2.65, 'crack'], [2.65, 'slam', { vol: 0.5 }], [2.7, 'chime'], [3.0, 'glare', { vol: 0.5 }], [3.2, 'joy', { vol: 0.5 }]], draw(t) {
      const G = H * 0.88, hx = W * 0.24, k = 1.5 * K, bx = hx + 27 * K, by = G - 66 * K + sin(t * 2) * 2 * K, op = sm(seg(t, 2.35, 2.65)), br = seg(t, 2.62, 3.7), li = sm(seg(t, 1.4, 2.0)) * 0.35 + 0.65 * op, sx = W * 0.8; shake(thump(t, [2.65]) * 6);
      if (t > 2.55) { near(0.05, 0.12, 1.14, t, 0); const f = sm(seg(t, 2.6, 2.85)) * (1 - 0.35 * seg(t, 4, 5.6)); beam(c, bx, by, W * 1.05, H * 0.42, 9 * K, 120 * K, '255,216,120', 0.8 * f, sm(seg(t, 2.6, 2.9))); const u = sm(seg(t, 2.65, 3.0)), p = shieldPose(t, u * (1 - 0.3 * seg(t, 4.6, 5.6)), { light: 1, fray: 0.24 * u * (1 - seg(t, 3.4, 5)) }); boss(sx + 12 * K * u, G + 2 * K, SK * 1.1, t, p, { am: 1 - 0.7 * u, flash: 0.25 * max(0, 1 - (t - 2.62) * 3), pts: [{ x: bx, y: by, z: 60 * K, r: W * 0.95, c: [1.3, 1.05, 0.55] }] }); } else { c.fillStyle = DARK; c.fillRect(0, 0, W, H); }
      glow(c, bx, by, (30 + 150 * li) * K, '255,214,120', 0.75 * li); if (br < 1 && t > 2.55) shatter(c, W, H, bx, by, br); if (t < 2.62) eyes(c, lerp(W * 0.5, sx - 8 * K, sm(seg(t, 0.2, 1.8))), lerp(H * 0.42, G - 262 * SK * 1.1, sm(seg(t, 0.2, 1.8))), lerp(2.7 * K, 1.25 * K, sm(seg(t, 0.2, 1.8))), t, 1, t > 1.62 && t < 1.8 ? 0.95 : 0.2);
      if (t > 1.2) man((g) => hero(g, me.look, me.gear, hx, G, k, t, { up: 1, blink: false }), { a: lerp(0.86, 0.06, li), shade: '5,3,12', rim: li > 0.3 ? '#ffe39a' : '#3a2a60', rx: li > 0.3 ? -1 : 1 });
      if (t > 1.4) { book(c, bx, by, K * lerp(0.9, 1.35, op), t, 3 * op, op); if (t > 2.65) for (let i = 0; i < 22; i++) { const d = t - 2.65 - i / 22 * 1.5; if (d < 0 || d > 2.4) continue; const a = -1.15 + ((i * 0.618) % 1) * 1.6, v = (120 + hash(i, 63) * 170) * K, e = (1 - exp(-d * 1.5)) / 1.5; say(WORDS[i % WORDS.length], bx + cos(a) * v * e, by + sin(a) * v * e * 0.8 - 10 * K * d, (10 + hash(i, 64) * 6) * K * min(1, 0.4 + d), min(1, d * 6) * (1 - seg(d, 1.7, 2.4)), ['#ffe39a', '#ffffff', '#9fe6ff', '#ffb0d0'][i % 4]); } }
      vign(0.4 * op); veil('255,244,214', 0.55 * max(0, 1 - abs(t - 2.68) / 0.12)); veil('255,244,214', seg(t, 5.5, 5.95)); } },
    title: { dur: 4.8, title: 1.3, fx: [[1.3, 'slam', { vol: 0.7 }], [1.4, 'roar', { vol: 0.35 }]], draw(t) {
      const j = thump(t, [1.3]); shake(j * 5); c.drawImage(end, 0, 0); drawIsles(c, isles, W, H, K, t, 0); boss(SX, gy + 3 * K, SK, t, loom(t, { eye: 1 + j * 0.5, wind: 0.15 + j }), { flash: j * 0.15 }); glow(c, HX + 10 * K, gy - 34 * K, 74 * K, '255,214,120', 0.22);
      man((g) => hero(g, me.look, me.gear, HX, gy + 1, 1.25 * K, t, { up: 1, ready: sm(seg(t, 1.1, 1.45)), blink: false })); book(c, HX + 25 * K, gy - 86 * K + sin(t * 1.7) * 2 * K, K * 0.92, t, 1.4); vign(0.34); veil('255,244,214', j * 0.2); veil('255,244,214', 1 - seg(t, 0, short ? 0.01 : 0.6)); } },
  };
  return { shots, cuts: ['words', 'dark', 'book', 'title'], order: short ? [{ n: 'rise', from: 1.0 }, { n: 'title', from: 0.6 }] : ['quiet', 'look', 'rise', 'words', 'dark', 'book', 'title'].map((n) => ({ n })) };
}
const def = { id: 'shadow', css: CSS, title: '<b>THE EMPEROR\'S SHADOW</b><span>He wants all your words</span><small>Han vill ha alla dina ord</small>', music: 'drone', base: 'audio/boss/', setup, o: null };
export function playFilm(el, o = {}) { def.o = { look: o.look, gear: o.gear || {} }; return playShots(el, o, def); }
