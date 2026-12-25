// Filmen när kejsarens högra hand kommer (The Iron Stomper, världens sista boss i Sentence Volcano).
// Hjälten har vunnit alla strider och sitter utmattad på knä i kvällssolen. Marken skakar. Något går i mörkret.
// Sista bilden är stridens första bild: samma slagfält, samma platser, så filmen övergår rakt i striden.
//   playFilm(el, { play, boom, look, gear, short, onDone }) -> städfunktion
//   boom(kind, opt) spelar ljuden i sound.js och returnerar en funktion som tystar dem.
//   Hela filmen går inte att hoppa över, varken med tryck eller knapp (Jespers beslut: barnen råkar trycka förbi den, och då
//   får de aldrig se den). short = den korta versionen nästa gång barnet möter bossen; där finns Skip, och tryck = nästa bild.
//   shot och t fryser en enda bild (för granskning i prototypes/boss-film/film.html).
import { makeRoot } from '../intro.js';
import { ramp } from '../pixel.js';
import { ROSTER_SPACE } from '../enemies-space.js';
import { newLit, drawMech, idlePose, walkPose } from './mech.js';
import { backdrop, smoke, drift, glow, embers, Puppet, hero, canvas, cl, lerp, sm, seg, hash, fr } from './arena.js';
const { sin, cos, PI, max, min, floor, round, abs, exp } = Math;

// Page berättar (af_heart). boss: true = maskinens egen röst (audio/boss/, se prototypes/audio/gen_bossfilm.py).
export const LINES = [
  { id: 'won', en: 'You did it! All the monsters are down.', sv: 'Du klarade det! Alla monster är besegrade.' },
  { id: 'what', en: 'Wait! What was that?', sv: 'Vänta! Vad var det?' },
  { id: 'comes', en: 'Something big is coming!', sv: 'Något stort är på väg!' },
  { id: 'hand', en: 'I am the right hand of the Emperor!', sv: 'Jag är kejsarens högra hand!', boss: true },
  { id: 'words', en: 'Give me your words!', sv: 'Ge mig dina ord!', boss: true },
];
export const BASE = 'audio/boss/';
const L = Object.fromEntries(LINES.map((l) => [l.id, l]));
const lit = (o) => ({ amb: o.amb || [0.05, 0.03, 0.09], dirs: [...(o.key ? [{ d: [-0.75, -0.35, 0.55], c: o.key }] : []), ...(o.rim ? [{ d: [0.8, -0.5, 0.12], c: o.rim, rim: true }] : []), ...(o.rim2 ? [{ d: [-0.8, -0.5, 0.12], c: o.rim2, rim: true }] : []), ...(o.under ? [{ d: [0, 1, 0.25], c: o.under }] : [])], pts: o.pts || [], fog: o.fog, flash: o.flash });

const CSS = `.bf-film { z-index:30; } .bf-film canvas { width:auto; } .bf-film .wl-cap.boss .en { color:#ff8a4a; letter-spacing:.03em; text-shadow:0 3px 0 #000, 0 0 18px #c22; }
.bf-film .wl-cap { transition:opacity .25s; } .bf-film .wl-cap.off { opacity:0; }
.bf-title { position:absolute; left:0; right:0; bottom:3%; text-align:center; pointer-events:none; opacity:0; transform:scale(2.4); transform-origin:50% 60%; } .bf-title.on { opacity:1; transform:none; transition:transform .22s cubic-bezier(.3,0,.9,.6), opacity .12s; }
.bf-title b { display:block; font-size:calc(var(--u) * 9.4); line-height:1; letter-spacing:.04em; color:#ffd36a; text-shadow:0 calc(var(--u) * .7) 0 #7a1d1d, 0 calc(var(--u) * 1.1) 0 #000, 0 0 calc(var(--u) * 5) #ff4a1a; }
.bf-title span { display:block; margin-top:calc(var(--u) * 1.8); font-size:max(14px, calc(var(--u) * 4.4)); color:#fff; text-shadow:0 2px 0 #000, 0 0 12px #000; } .bf-title small { display:block; font-size:max(12px, calc(var(--u) * 3)); color:#cfd0ee; font-weight:600; text-shadow:0 1px 0 #000; }`;

export function playFilm(el, { play, boom, look, gear = {}, short = false, onDone, shot, t: frozen } = {}) {
  if (!document.getElementById('bf-css')) { const s = document.createElement('style'); s.id = 'bf-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = makeRoot(el); root.classList.add('bf-film'); const cv = document.createElement('canvas'), c = cv.getContext('2d'); root.prepend(cv);
  const cap = document.createElement('div'); cap.className = 'wl-cap off'; cap.innerHTML = '<div class="en"></div><div class="sv"></div>';
  const title = document.createElement('div'); title.className = 'bf-title'; title.innerHTML = '<b>THE IRON STOMPER</b><span>The Emperor&rsquo;s right hand</span><small>Kejsarens högra hand</small>';
  const skip = document.createElement('button'); skip.className = 'wl-skip'; skip.innerHTML = 'Skip &#9654;&#9654;'; const fade = document.createElement('div'); fade.className = 'wl-fade'; root.append(cap, title, fade, skip);
  let W, H, K, gy, A = null, shake = 0;

  // ----- allt som bara behöver ritas en gång -----
  function build() {
    const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return false; if (A && A.w === w && A.h === h) return true;
    const dpr = max(1, window.devicePixelRatio || 1), hh = min(h, w * 0.78); let s = max(1, round((hh * dpr) / 262)); W = Math.ceil((w * dpr) / s); while (W > 640) { s++; W = Math.ceil((w * dpr) / s); } H = Math.ceil((hh * dpr) / s); K = H / 270; gy = round(H * 0.8);
    cv.width = W; cv.height = H; cv.style.width = (W * s) / dpr + 'px'; cv.style.height = (H * s) / dpr + 'px'; root.style.setProperty('--u', hh / 100 + 'px'); c.imageSmoothingEnabled = false;
    const PW = round(W * 1.16), hor = round(H * 0.62);
    A = { w, h, px: s / dpr, dusk: backdrop(PW, H, hor, K, { dusk: true, sun: 0.66, cone: 0.3 }), night: backdrop(PW, H, hor, K, { sun: 0.6, cone: 0.36 }), lit: newLit(W, H), pup: new Puppet(W, H),
      s1: smoke(round(420 * K), round(120 * K), K, '#1a1222', 5, 1), s2: smoke(round(560 * K), round(170 * K), K * 1.5, '#0c0814', 17, 1.2), s3: smoke(round(380 * K), round(90 * K), K, '#5a2430', 29, 0.75) };
    A.lie = heap([['tuskhulk', 0.86, -1.5, 1.05], ['thumper', 0.62, 1.52, 1], ['tintrooper', 0.47, -1.6, 1.1], ['tintrooper', 0.4, 1.5, 1.05], ['lumen', 0.13, -1.45, 1], ['skitter', 0.22, 3.1, 1.2], ['skitter', 0.7, 3.2, 1.2], ['popper', 0.97, 1.6, 1.1]]);
    A.front = front(); return true;
  }
  // De besegrade fienderna: omkullfallna, ritade en gång på en egen duk
  function heap(list) {
    const p = new Puppet(round(W * 1.16), H), o = canvas(p.w, H), x = o.getContext('2d');
    for (const [id, u, ang, k] of list) { const e = ROSTER_SPACE.find((q) => q.id === id); if (!e) continue; const hw = e.w / 2, y = gy + (hash(u * 99) * 12 - 9) * K; x.drawImage(p.draw((g) => { const up = abs(ang) > 3; g.push(p.w * u, y - (up ? 0 : hw * 0.62 * k * K), ang, k * K); g.push(0, up ? e.h : e.h * 0.4); try { e.draw(g, 0.4, { attack: 0, hurt: 0 }); } catch (err) {} g.pop(); g.pop(); }, { a: 0.5, shade: '26,12,34', rim: '#e07a4a', rx: -1 }), 0, 0); }
    return o;
  }
  // Förgrunden: svarta spjut, en trasig flagga och stenblock som ger djup
  function front() {
    const p = new Puppet(round(W * 1.3), H), b = ramp('#1a1020'), r = ramp('#4a1626');
    return p.draw((g) => { const at = (x, a, h) => { g.push(p.w * x, H + 4, a, K); g.begin(); g.thick(0, 0, 0, -h, 3.4, b, 2); g.poly([[-4.5, -h], [0, -h - 15], [4.5, -h]], b, 3); g.end(); g.pop(); };
      at(0.04, 0.2, 92); at(0.075, -0.12, 66); at(0.93, -0.24, 80); g.push(p.w * 0.97, H + 4, 0.1, K); g.begin(); g.thick(0, 0, 0, -118, 3.6, b, 2); g.end(); g.begin(); g.poly([[2, -116], [-34, -108], [-26, -98], [-38, -88], [-20, -80], [2, -76]], r, 2); g.end(); g.pop();
      for (const [x, w, h] of [[0, 46, 26], [0.13, 30, 13], [0.9, 40, 20], [1, 52, 32]]) { g.begin(); g.poly([[p.w * x - w * K, H + 2], [p.w * x - w * 0.6 * K, H - h * 0.8 * K], [p.w * x - w * 0.1 * K, H - h * K], [p.w * x + w * 0.5 * K, H - h * 0.6 * K], [p.w * x + w * K, H + 2]], b, 1); g.end(); } }, {});
  }
  const pan = (im, u) => c.drawImage(im, -round((im.width - W) * u), 0);
  const veil = (col, a) => { if (a > 0.004) { c.fillStyle = `rgba(${col},${min(1, a)})`; c.fillRect(0, 0, W, H); } };
  const vign = (a) => { const g = c.createRadialGradient(W / 2, H * 0.52, H * 0.35, W / 2, H * 0.52, W * 0.62); g.addColorStop(0, 'rgba(4,2,10,0)'); g.addColorStop(1, `rgba(4,2,10,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const man = (x, y, k, t, o, l = {}) => c.drawImage(A.pup.draw((g) => hero(g, look, gear, x, y, k, t, o), { a: 0.2, ua: 0.35, fy: y, uh: 50 * k, ...l }), 0, 0);
  const shadow = (x, y, rx, ry, a = 0.5) => { c.fillStyle = `rgba(6,2,12,${a})`; for (let j = -ry; j <= ry; j++) { const w = rx * Math.sqrt(1 - (j / ry) ** 2); c.fillRect(round(x - w), round(y + j), round(2 * w), 1); } };
  function mech(x, y, k, t, p, o) { const q = A.lit; q.clear(); q.push(x, y, 0, k); drawMech(q, t, p); q.pop(); const e = p.core ?? 1, pts = [{ x: q.at.core[0], y: q.at.core[1], z: 38 * k, r: 165 * k, c: [1.1 * e, 0.38 * e, 0.1 * e] }, ...(o.pts || [])]; c.drawImage(q.shade(lit({ ...o, pts })), 0, 0); const v = p.eye ?? 1, a = q.at; glow(c, a.eye[0], a.eye[1], 34 * k * (0.7 + v * 0.5), '255,150,40', 0.55 * v); glow(c, a.core[0], a.core[1], 62 * k, '255,80,24', 0.4 * e); return a; }
  // Damm som slår ut åt sidorna när foten landar. d = sekunder sedan nedslaget
  function dust(x, y, k, d, n = 16) { if (d < 0 || d > 1.3) return; const u = 1 - exp(-d * 3.2); const P = []; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, v = 0.35 + hash(i, 3), r = (3 + hash(i, 7) * 7) * k * (0.7 + u * 0.8) * max(0, 1 - d / 1.3); if (r >= 1) P.push([x + s * (10 + v * 74 * u) * k, y - (hash(i, 9) * 22 * u + 2) * k, r]); }
    for (const [col, ox, oy, m] of [['#2a1a26', 0, 0, 1], ['#4a2e36', -0.12, -0.14, 0.86], ['#7a4a46', -0.26, -0.34, 0.5]]) { c.fillStyle = col; for (const [X, Y, r] of P) { const q = r * m; for (let j = -floor(q); j <= q; j++) { const w = Math.sqrt(max(0, q * q - j * j)); c.fillRect(round(X + ox * r - w), round(Y + oy * r + j), round(2 * w), 1); } } } }
  function stones(x, y, sp, k, d, n = 18) { if (d < 0 || d > 1.2) return; for (let i = 0; i < n; i++) { const vx = (hash(i, 21) - 0.5) * 2 * sp, vy = 70 + hash(i, 22) * 130, Y = y - (vy * d - 210 * d * d) * k, r = max(1, round((1 + hash(i, 23) * 2.6) * k)); if (Y > y + 6 * k) continue; c.fillStyle = i % 4 ? '#2c2030' : '#ff8a3a'; c.fillRect(round(x + (hash(i, 24) - 0.5) * sp + vx * d), round(Y), r, r); } }
  function bolt(x, y0, y1, s) { let X = x; c.fillStyle = '#f2ecff'; for (let y = y0; y < y1; y++) { if (hash(y >> 2, s) > 0.62) X += (hash(y, s + 1) - 0.5) * 9 * K; c.fillRect(round(X), y, max(1, round(2 * K * (1 - (y - y0) / (y1 - y0) * 0.6))), 1); if (hash(y, s + 2) > 0.985) { let q = X; for (let j = 0; j < 26 * K; j++) { q += (hash(j + y, s + 3) - 0.25) * 2.4; c.fillRect(round(q), y + j, 1, 1); } } } }
  const thumpAt = (t, list, k = 1) => { let v = 0; for (const a of list) if (t >= a) v = max(v, exp(-(t - a) * 6) * k); return v; };

  // ----- bilderna -----
  const T2 = [0.9, 2.1, 3.2], STEP = 1.15, STEPS = 4;
  const SHOTS = {
    won: { dur: 6.4, line: L.won, at: 0.7, fx: [[3.0, 'steam', { vol: 0.25 }]], draw(t) {
      const u = 0.1 + sm(t / 7) * 0.45; pan(A.dusk, u); drift(c, A.s3, t * 7, H * 0.44, 0.5); pan(A.lie, u); shadow(W * 0.33, gy + 1, 26 * K, 4 * K);
      man(W * 0.33, gy, 2.0 * K, t, { up: 0 }, { a: 0.16, rim: '#ffd08a', rx: -1 }); glow(c, W * 0.66 - (A.dusk.width - W) * u, H * 0.5, 120 * K, '255,150,70', 0.28); embers(c, W, H, t, 26, K); c.drawImage(A.front, -round((A.front.width - W) * u), 0); vign(0.6); veil('6,3,14', 1 - seg(t, 0, 0.9)); } },
    what: { dur: 5.0, line: L.what, at: 2.3, fx: T2.map((a, i) => [a, 'thump', { vol: 0.45 + i * 0.28 }]), draw(t) {
      const j = thumpAt(t, T2), d = seg(t, 2.6, 4.8), wake = sm(seg(t, 1.0, 1.4)); shake = max(shake, j * 5); c.drawImage(A.dusk, round(A.dusk.width * 0.36), round(H * 0.34), round(W / 1.9), round(H / 1.9), 0, 0, W, H); veil('10,5,20', 0.18 + d * 0.62); drift(c, A.s2, t * 26, H * 0.1, 0.35 + d * 0.6);
      man(W * 0.36, H * 0.97 - j * 2 * K, 3.9 * K, t, { up: wake * 0.24, blink: t < 1.0 ? undefined : t % 2.3 < 0.1 }, { a: 0.2 + d * 0.3, rim: '#ffb070', rx: -2, uh: 130 * K });
      for (let i = 0; i < 15; i++) { const x = hash(i, 61) * W, b = (0.35 + hash(i, 62) * 0.3) * H + H * 0.5, h = T2.reduce((v, a) => { const q = t - a - hash(i, 63) * 0.05; return q > 0 && q < 0.5 ? max(v, sin(q / 0.5 * PI)) : v; }, 0) * (12 + hash(i, 64) * 22) * K, r = round((3 + hash(i, 65) * 5) * K); c.fillStyle = '#120a18'; c.fillRect(round(x), round(min(H - 4, b) - h), r + 1, r + 1); c.fillStyle = '#7a4a4a'; c.fillRect(round(x), round(min(H - 4, b) - h), r, max(1, round(r * 0.35))); }
      const g = c.createLinearGradient(W, 0, W * (1 - d * 1.25), 0); g.addColorStop(0, `rgba(4,2,10,${min(1, d * 1.5)})`); g.addColorStop(1, 'rgba(4,2,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); vign(0.55); } },
    comes: { dur: 5.6, line: L.comes, at: 3.4, fx: [[1.0, 'eyes'], [2.45, 'thunder'], [4.0, 'thump', { vol: 0.9 }], [5.0, 'thump']], draw(t) {
      const f = max(exp(-max(0, t - 2.45) * 7) * (t >= 2.45), exp(-max(0, t - 2.75) * 5) * (t >= 2.75) * 0.8), on = t < 1 ? 0 : t < 1.14 ? 1 : t < 1.24 ? 0.1 : 1, nar = sm(seg(t, 1.0, 1.7)), j = thumpAt(t, [4.0, 5.0]); shake = max(shake, j * 7);
      c.fillStyle = '#07040d'; c.fillRect(0, 0, W, H); c.globalAlpha = 0.16 + f * 0.75; pan(A.night, 0.6); c.globalAlpha = 1; if (f > 0.35) bolt(W * 0.34, 0, round(H * 0.55), 3); drift(c, A.s1, t * 12, H * 0.42, 0.9);
      const p = idlePose(t * 0.7); p.eye = on * (0.6 + nar * 0.6); p.core = 0.12 + seg(t, 3, 5) * 0.4; p.head[1] = 0;
      if (t > 1) mech(W * 0.6, gy + 9 * K, 0.62 * K, t, p, { amb: [0.008, 0.006, 0.02], rim: [0.08 + f * 2.4, 0.07 + f * 2.2, 0.16 + f * 2.7], rim2: [f * 1.6, f * 1.5, f * 1.9], fog: { c: [0.03, 0.016, 0.05], a: 0.45 * (1 - f), b: 0.5, y0: H * 0.5, y1: H * 0.85 } });
      drift(c, A.s2, -t * 20, H * 0.38, 0.95); drift(c, A.s1, t * 34 + 90, H * 0.62, 1); veil('214,206,255', f * 0.22); vign(0.8); veil('4,2,10', 1 - seg(t, 0, 0.5)); } },
    foot: { dur: 2.7, fx: [[0.25, 'servo'], [0.95, 'slam'], [1.0, 'steam', { vol: 0.6 }]], draw(t) {
      const k = 2.15 * K, d = t - 0.95, dn = t < 0.95 ? 1 - seg(t, 0.35, 0.95) ** 2.2 : 0, y = H * 0.86; shake = max(shake, d >= 0 ? exp(-d * 4) * 12 : 0); c.drawImage(A.night, round(A.night.width * 0.2), round(H * 0.42), round(W / 2), round(H / 2), 0, 0, W, H); veil('8,4,16', 0.35); drift(c, A.s2, t * 30, H * 0.05, 0.7);
      if (d < 0) { const X = W * 0.38, R = K * 1.5, st = ['#1c1422', '#3c2c3a', '#6a4a4c'].map(ramp); c.drawImage(A.pup.draw((g) => { g.push(X, y + 3 * K, 0, R); g.begin(); g.poly([[-26, 0], [-22, -16], [-8, -27], [9, -24], [21, -12], [25, 0]], st[1], 3); g.poly([[-22, -16], [-8, -27], [-3, -15], [-13, -9]], st[2], 4); g.poly([[-3, -15], [9, -24], [21, -12], [8, -6]], st[1], 4); g.poly([[25, 0], [21, -12], [8, -6], [6, 0]], st[1], 1); g.end(); g.pop(); }, {}), 0, 0); }
      const q = d >= 0 ? exp(-d * 6) : 0, P = idlePose(0.2); P.feet.n = [-42, dn * 150, -dn * 0.35]; P.feet.f = [190, 0, 0]; P.body = [40, 4 + q * 8, 0]; P.armN = 0.3;
      mech(W * 0.42 + 42 * k + 8 * k, y, k, t, P, { amb: [0.07, 0.05, 0.12], key: [0.62, 0.42, 0.42], rim: [1.3, 0.5, 0.35], under: [1.1 + q * 1.2, 0.36 + q * 0.5, 0.1], fog: { c: [0.05, 0.025, 0.07], a: 0.05 } });
      if (d >= 0) { const L0 = 120 * K * (1 - exp(-d * 9)); c.fillStyle = d < 0.5 ? '#ffd27a' : '#ff7a2e'; for (const [s, sl] of [[-1, 0.05], [1, 0.08], [-1, 0.2], [1, 0.26]]) { let Y = y + 2; for (let i = 0; i < L0; i++) { if (hash(i >> 2, s + sl * 9) > 0.5) Y += sl * 3 * (hash(i, 3) + 0.2) * K; c.fillRect(round(W * 0.42 + s * (30 * K + i)), round(Y), 2, max(1, round((1 - i / L0) * 3 * K))); } } }
      dust(W * 0.42, y + 3 * K, 2.4 * K, d, 26); stones(W * 0.42, y, 110 * K, 1.5 * K, d, 26); embers(c, W, H, t * 1.6, 24, K * 1.5); vign(0.7); veil('255,190,120', d >= 0 ? exp(-d * 14) * 0.5 : 0); } },
    walk: { dur: STEP * STEPS + 1.3, line: L.hand, at: 2.0, fx: [...Array(STEPS).keys()].map((i) => [(i + 1) * STEP, 'thump', { vol: 0.65 + i * 0.13 }]), draw(t, o) {
      const k = 0.63 * K, tw = min(t, STEP * STEPS), u = tw / STEP, end = sm(seg(t, STEP * STEPS, STEP * STEPS + 0.5)), S = 78, out = seg(t, 0.2, 4.4), j = thumpAt(t, [1, 2, 3, 4].map((i) => i * STEP)); shake = max(shake, j * 6);
      const x = W * 0.66 + (STEPS - u) * S * k, p = walkPose(u, S); if (end) { const q = idlePose(t); for (const f of ['n', 'f']) p.feet[f] = p.feet[f].map((v, i) => (i ? v : v)); p.head = [lerp(p.head[0], q.head[0], end), 0]; } p.head[1] = t > 2 && t < 4.4 ? 0.22 + 0.22 * abs(sin(t * 9)) : 0.04; p.eye = 1.1; p.core = 0.5 + out * 0.6; p.wind = 1.3;
      pan(A.night, 0.35 + t * 0.03); veil('5,3,12', 0.55 * (1 - out)); drift(c, A.s1, t * 10, H * 0.4, 0.75);
      const f = 1 - sm(out), w = min(1, max(0, t - 0.1)); shadow(x, gy + 3, 105 * k, 6 * K, 0.6 * out);
      mech(x, gy + 7 * K, k, t, p, { amb: [0.03 + out * 0.1, 0.02 + out * 0.07, 0.06 + out * 0.12], key: [out * 0.85, out * 0.55, out * 0.46], rim: [1.0 + out * 0.3, 0.55, 0.5], under: [0.35 + out * 0.8, 0.12 + out * 0.24, 0.05 + out * 0.04], fog: { c: [0.035, 0.018, 0.055], a: f * 0.72 } });
      for (let i = 1; i <= STEPS; i++) { const n = i, fx = W * 0.66 + (STEPS - n) * S * k - S * 0.5 * k; dust(fx, gy + 4 * K, 1.1 * K, t - i * STEP); stones(fx, gy + 3 * K, 46 * K, 0.7 * K, t - i * STEP, 10); }
      if (f > 0.02) { const g = c.createLinearGradient(W, 0, W * (0.42 + out * 0.3), 0); g.addColorStop(0, `rgba(5,3,12,${0.95 * f})`); g.addColorStop(1, 'rgba(5,3,12,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } drift(c, A.s2, t * 26, H * 0.42, 0.65 * f + 0.12);
      shadow(W * 0.17, gy + 2, 13 * K, 2.4 * K, 0.5); man(W * 0.17, gy + 1, 1.0 * K, t, { up: 0.1 + seg(t, 3, 4) * 0.15, blink: false }, { a: 0.3, rim: '#ffb27a', rx: 1, ry: 1 }); embers(c, W, H, t, 38, K); c.drawImage(A.front, -round((A.front.width - W) * (0.4 + t * 0.03)), 0); vign(0.65); } },
    face: { dur: 5.0, line: L.words, at: 0.9, hush: 2.7, fx: [[0.05, 'servo'], [2.75, 'roar']], draw(t) {
      const r = t > 2.75 ? sm(seg(t, 2.75, 2.95)) * (1 - sm(seg(t, 4.2, 4.7))) : 0, say = t > 0.9 && t < 2.4 ? 0.25 + 0.4 * abs(sin(t * 10)) : 0, k = (1.72 + r * 0.16) * K, e = 0.7 + sm(seg(t, 0.2, 0.7)) * 0.5 + r * 0.7; shake = max(shake, r * 8);
      c.drawImage(A.night, round(A.night.width * 0.3), 0, round(W / 1.6), round(H / 1.6), 0, 0, W, H); veil('8,3,14', 0.5); glow(c, W * 0.5, H * 0.6, 190 * K, '190,40,20', 0.35 + r * 0.4); drift(c, A.s1, t * 30, H * 0.3, 0.8);
      const p = idlePose(t * 0.8); p.body = [0, 0, -0.04 - r * 0.05]; p.head = [0.05 + r * -0.1 + r * sin(t * 41) * 0.03, max(say, r * 1.25)]; p.eye = e; p.core = 1.1 + r; p.armN = -0.5; p.armF = -0.45; const q = [p.body[0] - 70, -302];
      const a = mech(W * 0.46 - q[0] * k, H * (0.4 + r * 0.05) - q[1] * k, k, t, p, { amb: [0.08, 0.05, 0.12], key: [0.6, 0.38, 0.36], rim: [1.4, 0.5, 0.34], under: [1.0 + r * 0.3, 0.32 + r * 0.08, 0.08], pts: r ? [{ x: W * 0.3, y: H * 0.72, z: 30 * K, r: 190 * K, c: [0.8 * r, 0.3 * r, 0.08 * r] }] : [] });
      glow(c, a.mouth[0], a.mouth[1], 60 * k * max(say, r), '255,120,30', 0.42 * max(say, r)); if (r) for (let i = 0; i < 26; i++) { const q0 = fr(t * 2.4 + hash(i, 71)), an = PI + (hash(i, 72) - 0.5) * 1.1, D = q0 * 210 * K, s = max(1, round((3 - q0 * 2) * K)); c.fillStyle = q0 < 0.4 ? '#ffe08a' : '#ff7a2e'; c.globalAlpha = r; c.fillRect(round(a.mouth[0] + cos(an) * D), round(a.mouth[1] + sin(an) * D * 0.8 + q0 * 20 * K), s, s); c.globalAlpha = 1; }
      embers(c, W, H, t * 1.3, 26, K * 1.4); vign(0.72); } },
    title: { dur: 4.4, title: 1.15, fx: [[0.35, 'servo'], [1.15, 'slam'], [1.25, 'thunder', { vol: 0.5 }]], draw(t) {
      const j = thumpAt(t, [1.15]), f = j * 0.8, k = 0.531 * K; shake = max(shake, j * 6); pan(A.night, 0.5); veil('5,3,12', 0.1); drift(c, A.s1, t * 9, H * 0.46, 0.45); const mx = W * 0.74, hx = W * 0.17 + 12 * K; shadow(mx, gy + 3, 110 * k, 6 * K, 0.6); shadow(hx, gy + 2, 15 * K, 3 * K, 0.5);
      mech(mx, gy + 3 * K, k, t, { ...idlePose(t), eye: 1.2 }, { amb: [0.14 + f * 0.3, 0.1 + f * 0.3, 0.2 + f * 0.4], key: [0.8, 0.52, 0.45], rim: [1.25 + f, 0.55 + f, 0.5 + f], under: [1.0, 0.32, 0.09] });
      man(hx, gy + 1, 1.25 * K, t, { up: seg(t, 0.2, 0.85), ready: sm(seg(t, 1.0, 1.35)), blink: false }, { a: 0.12, rim: '#ffc48a', rx: 1 }); embers(c, W, H, t, 40, K); vign(0.5); veil('255,240,220', f * 0.18); } },
  };
  const order = (short ? ['walk', 'title'] : ['won', 'what', 'comes', 'foot', 'walk', 'face', 'title']).map((n) => ({ n, ...SHOTS[n], from: short && n === 'walk' ? STEP * 1.6 : 0 }));

  // ----- uppspelningen -----
  let i = -1, t = 0, last = performance.now(), done = false, busy = false, fired = 0, told = false, drone = null; const snd = [], timers = new Set(), later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const bang = (k, o) => { if (boom && frozen === undefined) { try { const s = boom(k, o); if (s) { snd.push(s); if (snd.length > 8) snd.shift(); } } catch (e) {} } };
  function show(n) { i = n; const s = order[n]; t = s.from; fired = (s.fx || []).filter((f) => f[0] < t).length; told = false; cap.classList.add('off'); title.classList.remove('on'); }
  function say(l) { cap.querySelector('.en').textContent = l.en; cap.querySelector('.sv').textContent = l.sv; cap.classList.toggle('boss', !!l.boss); cap.classList.remove('off'); if (play && frozen === undefined) { try { play(BASE + l.id + '.mp3'); } catch (e) {} } }
  function cleanup() { if (done) return; done = true; clearInterval(timer); timers.forEach(clearTimeout); if (drone) drone(); snd.forEach((s) => s()); root.remove(); }
  function finish() { if (done || busy === 2) return; busy = 2; fade.style.opacity = 1; later(() => { cleanup(); if (onDone) onDone(); }, 230); }
  function next() { if (done || busy) return; if (i >= order.length - 1) return finish(); const cut = ['foot', 'face'].includes(order[i + 1].n); if (cut) return show(i + 1); busy = 1; fade.style.opacity = 1; later(() => { show(i + 1); fade.style.opacity = 0; busy = 0; }, 230); }      // foten och ansiktet är hårda klipp
  function frame() {
    if (!build()) return; const n = performance.now(), dt = min(0.25, (n - last) / 1000); last = n; const s = order[i]; if (busy !== 2) t += dt; if (frozen !== undefined) t = frozen;
    const a0 = performance.now(); shake = 0; c.globalAlpha = 1; c.imageSmoothingEnabled = false; try { s.draw(t); } catch (e) { console.error('bossfilm', s.n, e); return finish(); }
    const q = min(5, shake * 0.55) * A.px; cv.style.transform = `translate(calc(-50% + ${(Math.random() - 0.5) * q}px), calc(-50% + ${(Math.random() - 0.5) * q}px))`; root.dataset.ms = (performance.now() - a0).toFixed(1); root.dataset.shot = s.n;
    while (s.fx && fired < s.fx.length && t >= s.fx[fired][0]) { bang(s.fx[fired][1], s.fx[fired][2]); fired++; }
    if (s.line && !told && t >= max(s.at, s.from + 0.3)) { told = true; say(s.line); } if (s.hush && t > s.hush) cap.classList.add('off'); if (s.title && t >= s.title) title.classList.add('on'); if (frozen === undefined && t >= s.dur) next();
  }
  if (short) { root.onclick = next; skip.onclick = (e) => { e.stopPropagation(); finish(); }; } else skip.remove();
  show(shot !== undefined ? max(0, order.findIndex((s) => s.n === shot)) : 0); if (boom && frozen === undefined) { try { drone = boom('drone', { dur: order.reduce((v, s) => v + s.dur - s.from, 0) + 2 }); } catch (e) {} }
  const timer = setInterval(frame, 33); frame(); if (A) A.warm = 1;
  return cleanup;
}
