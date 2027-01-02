// Scenerna i introfilmerna, en film per värld. Berättelsen står i docs/musik/berattelse.md: kejsaren har åkt till en bortglömd
// del av världen och suger ut livskraften, som kommer via musiken. Därför är allt trasigt. Replikerna läses av voice-build.mjs.
import { ramp as R } from '../../pixel.js';
import { drawEmperor } from '../../intro.js';
import { drawMusician, LOOKS } from '../stil/scene.js';
import { kitOf } from '../stil/items.js';
import { cityBackdrop, cityAmbient, hash } from './stad.js';
import { okenBackdrop, okenAmbient } from './oken.js';
import { bunkerBackdrop, bunkerAmbient } from './bunker.js';
import { natBackdrop, natAmbient } from './nat.js';
import { tornBackdrop, tornAmbient } from './torn.js';
import { bay, noise, mix } from './rum.js';
import { G } from '../../pixel.js';
import { FOES } from './monster.js';
import { BUNKERFOES } from './bunker-monster.js';
import { NATFOES } from './nat-monster.js';
import { TORNFOES } from './torn-monster.js';
import { OKENFOES } from './oken-monster.js';
import { FILMER2 } from './film-scener2.js';
import { NOTFARG, box, not, svep, duk, fjarran, trad, bage, damm, hjalte, skak, clamp, ease, lerp, del } from './film.js';

const { sin, cos, PI, max, min, floor, round, abs, sqrt } = Math;
const foe = (g, F, x, y, t, k = 1, pose = {}) => { g.push(x, y, 0, k); F.draw(g, t, { attack: 0, hurt: 0, ...pose }); g.pop(); };

// ---------- Prologen: gatan innan, när och efter kejsaren ----------
const BRED = 46, BAND = [
  { look: LOOKS[1], kit: kitOf({ klader: { type: 'rock', ti: 3 }, huvud: { type: 'band', ti: 2 } }), inst: { type: 'gitarr', ti: 3 } },
  { look: LOOKS[2], kit: kitOf({ klader: { type: 'nit', ti: 2 }, huvud: { type: 'phones', ti: 2 } }), inst: { type: 'trummor', ti: 2 } },
  { look: LOOKS[0], kit: kitOf({ klader: { type: 'kappa', ti: 3 } }), inst: { type: 'trumpet', ti: 3 } },
];
export const TRAN = [0.05, 0.22, 0.36, 0.62, 0.79, 0.97], BLOM = Array.from({ length: 46 }, (_, i) => [hash(i, 21), hash(i, 22), floor(hash(i, 23) * 6)]);
export const gatan = (x) => { const w = x.W + BRED; return { w, hel: cityBackdrop(w, x.H, x.gy, 'gata', 4, true), dod: cityBackdrop(w, x.H, x.gy, 'gata', 4), a: duk(w, x.H), b: duk(w, x.H) }; };
export const melodi = [[0, 72], [0.5, 76], [1, 79], [1.5, 76], [2, 81], [2.75, 79], [3, 76], [4, 74], [4.5, 77], [5, 81], [5.5, 77], [6, 83], [6.75, 81], [7, 79], [8, 84]], ackord = [[0, [48, 55, 64]], [2, [53, 57, 65]], [4, [50, 57, 65]], [6, [55, 59, 65]], [8, [48, 55, 64]]];
export const blommor = (g, w, gy, liv, t) => { for (const [u, v, c] of BLOM) { const X = u * w, Y = gy - 4 + v * 5, q = liv(X); if (q > 0.35) { g.begin(); g.line(X, Y, X + sin(t * 2 + X) * 0.6, Y - 4, R('#4fae4a'), 3); g.ell(X + sin(t * 2 + X) * 0.6, Y - 5, 1.7 * q, 1.7 * q, R(NOTFARG[c]), false, null, 4); g.end({ outline: false }); } } };
// Bandet på gatan. bort: 0 till 1, hur långt de har sprungit åt vänster.
const bandet = (g, w, gy, t, p, bort = 0) => BAND.forEach((m, i) => { const e = ease(del(bort, i * 0.12, 0.7 + i * 0.12)), X = lerp(w * (0.3 + i * 0.17), -60, e), Y = gy + 6 + i % 2 * 3 - (e > 0 && e < 1 ? abs(sin(t * 13 + i)) * 4 : 0); g.push(X - 38.5 * 0.66, Y - 61 * 0.66, 0, 0.66); drawMusician(g, m.look, m.kit, m.inst, { t: t + i, p }); g.pop(); });

const PROLOG = [
  { id: 'lore1', sv: 'Långt bort finns ett land som alla har glömt. Där kom all livskraft från musiken.', en: 'Far away there is a land that everyone forgot. There, all life came from music.', dur: 8.4,
    init: gatan,
    ljud(A, t0) { A.warm('piano', melodi.map((m) => m[1])); for (const [q, m] of melodi) A.note('piano', m, { when: t0 + 0.3 + q * 0.62, gain: 0.45 }); for (const [q, ms] of ackord) A.chord('piano', ms, { when: t0 + 0.3 + q * 0.62, gain: 0.3 }); for (let i = 0; i < 9; i++) A.drum(i % 2 ? 'snare' : 'kick', { when: t0 + 0.3 + i * 0.62, vel: 0.3 }); },
    draw({ b, g, f, W, H, gy, t, u, s }) {
      const off = BRED * (1 - ease(u)), slag = (t / 0.62) % 1; b.translate(-round(off), 0); f.translate(-round(off), 0); cityAmbient(b, s.hel, s.w, H, gy, t); g.push(-off, 0);
      TRAN.forEach((q, i) => trad(g, q * s.w, gy - 6, 34 + i % 3 * 7, t, 1, i)); blommor(g, s.w, gy, () => 1, t); bandet(g, s.w, gy, t, 0.2 + slag * 0.5); g.pop();
      for (let i = 0; i < 16; i++) { const v = (t * 0.22 + i / 16) % 1, X = s.w * (0.3 + (i % 3) * 0.17) + sin(v * 7 + i) * 12 + (i - 8) * 3; not(f, X, gy - 36 - v * 62, NOTFARG[i % 6], i % 3 === 0, clamp(v * 6) * clamp((1 - v) * 3)); }
    } },
  { id: 'lore2', sv: 'Då kom kejsaren. Han ville ha all kraft för sig själv.', en: 'Then the Emperor came. He wanted all the power for himself.', dur: 6.4,
    init: gatan, skak: (t) => skak(t, 1.5, 0.9, 1.6),
    ljud(A, t0) { A.drum('crash', { when: t0 + 1.5, vel: 0.7 }); for (const [q, r] of [[1.5, 0.4], [1.62, 0.32], [3, 0.3], [4.1, 0.3]]) A.drum('tom', { when: t0 + q, vel: 1, rate: r }); A.warm('piano', [28, 34, 40]); for (const [q, m] of [[1.5, 28], [3, 34], [4.1, 28]]) A.note('piano', m, { when: t0 + q, gain: 0.9 }); },
    draw({ b, g, f, W, H, gy, t, s }) {
      cityAmbient(b, s.hel, s.w, H, gy, t); const mork = ease(del(t, 0.4, 2.4)); box(b, 0, 0, W, H, `rgba(38,10,62,${0.55 * mork})`); const X = W * 0.7, fall = del(t, 0.8, 1.5), y = lerp(-20, gy + 6, fall * fall);
      TRAN.forEach((q, i) => trad(g, q * s.w, gy - 6, 34 + i % 3 * 7, t * (1 + mork), 1, i)); blommor(g, s.w, gy, () => 1, t);
      bandet(g, s.w, gy, t, null, del(t, 1.9, 4.6)); if (t > 0.8) { g.push(X, y, 0, 0.77); drawEmperor(g, t, { menace: ease(del(t, 3, 5)) * 0.6 }); g.pop(); }
      damm(f, X, gy + 8, del(t, 1.5, 2.5), '#e8d8d0', 34, 70); if (t > 1.9 && t < 5) for (let i = 0; i < 3; i++) damm(f, W * (0.3 - i * 0.12), gy + 8, ((t * 1.6 + i / 3) % 1), '#d8c8c0', 6, 10);
    } },
  { id: 'lore3', sv: 'Han sög musiken ur allt som levde.', en: 'He drained the music from everything alive.', dur: 7.2,
    init: gatan, skak: (t) => (t > 0.8 && t < 6 ? 0.25 + del(t, 0.8, 5) * 0.4 : 0),
    // Samma melodi, men den saktar in och sjunker tills den tar slut.
    ljud(A, t0) { A.warm('piano', melodi.map((m) => m[1]).concat([70, 68, 65, 61, 56, 50, 43])); let w = 0.2; [72, 76, 79, 76, 74, 70, 68, 65, 61, 56, 50, 43].forEach((m, i) => { A.note('piano', m, { when: t0 + w, gain: 0.8 - i * 0.03 }); w += 0.24 + i * 0.045; }); for (let i = 0; i < 12; i++) A.drum('tom', { when: t0 + 0.8 + i * 0.4, vel: 0.35 + i * 0.05, rate: 0.35 }); },
    draw({ b, g, f, W, H, gy, t, s }) {
      const X = W * 0.7, r = ease(del(t, 0.9, 5.6)) * (W * 0.95 + 40), qa = s.a.getContext('2d'), qb = s.b.getContext('2d'); cityAmbient(qa, s.hel, s.w, H, gy, t); box(qa, 0, 0, s.w, H, 'rgba(38,10,62,0.5)'); cityAmbient(qb, s.dod, s.w, H, gy, t);
      const liv = (x0) => clamp((abs(x0 - X) - r + 26) / 26), m = ease(del(t, 0, 1)); svep(b, s.a, s.b, s.w, H, X, gy - 40, r);
      TRAN.forEach((q, i) => trad(g, q * s.w, gy - 6, 34 + i % 3 * 7, t, liv(q * s.w), i)); blommor(g, s.w, gy, liv, t); g.push(X, gy + 6, 0, 0.77); drawEmperor(g, t, { menace: m }); g.pop();
      const S = g.anchor.shard || [X - 32, gy - 73], sken = 5 + r / W * 13 + sin(t * 20) * 1.5; for (const [k, a] of [[2.4, 0.1], [1.6, 0.16], [1, 0.3]]) { f.fillStyle = `rgba(255,224,130,${a})`; for (let j = -sken * k; j <= sken * k; j++) { const w = sqrt(max(0, (sken * k) ** 2 - j * j)); f.fillRect(round(S[0] - w), round(S[1] + j), round(w * 2), 1); } }
      if (t > 0.7 && t < 6.6) for (let i = 0; i < 70; i++) { const v = (t * (0.42 + hash(i, 1) * 0.3) + hash(i, 2)) % 1, a = [hash(i + floor(t * 0.5) * 71, 3) * (W + 20) - 10, gy - 2 - hash(i, 4) * 62], p = bage(a, S, v, 14 + hash(i, 5) * 26), al = clamp(v * 5) * clamp((1 - v) * 8) * del(t, 0.7, 1.4) * (1 - del(t, 6, 6.6)); if (i % 4 === 0) not(f, p[0], p[1], NOTFARG[i % 6], i % 8 === 0, al); else { f.globalAlpha = al; box(f, p[0], p[1], 2, 1, NOTFARG[i % 6]); f.globalAlpha = 1; } }
    } },
  { id: 'lore4', sv: 'Allt gick sönder. Och monstren flyttade in.', en: 'Everything broke. And the monsters moved in.', dur: 6.8,
    init: gatan,
    ljud(A, t0) { for (let i = 0; i < 6; i++) A.drum('tom', { when: t0 + 0.5 + i * 0.9, vel: 0.6, rate: 0.3 + (i % 2) * 0.05 }); },
    draw({ b, g, f, W, H, gy, t, u, s }) {
      const off = BRED * ease(u); b.translate(-round(off), 0); cityAmbient(b, s.dod, s.w, H, gy, t); g.push(-off, 0); TRAN.forEach((q, i) => trad(g, q * s.w, gy - 6, 34 + i % 3 * 7, t, 0, i));
      foe(g, FOES.takgast, lerp(s.w + 40, s.w * 0.3, ease(del(t, 0.4, 5))), gy - 44 + sin(t * 3) * 4, t, 0.8); foe(g, FOES.blinkern, lerp(s.w + 30, s.w * 0.74, ease(del(t, 1.2, 4))), gy - abs(sin(t * 6)) * 2 * (1 - del(t, 3.6, 4)), t);
      const upp = ease(del(t, 2, 2.9)); if (upp > 0) { g.push(0, 0); foe(g, FOES.brunnis, s.w * 0.48, gy + 6 + (1 - upp) * 8, t, 0.5 + upp * 0.5); g.pop(); } for (let i = 0; i < 4; i++) foe(g, FOES.ratta, lerp(s.w + 30 + i * 24, -60 + i * 24, del(t, 1, 5.6)), gy + 9 + i % 2 * 3 - abs(sin(t * 14 + i)) * 2, t + i, 0.9); g.pop();
    } },
  { id: 'staden', titel: 'Roststaden', titelAt: 0.9, sv: 'Det här är Roststaden. Lyssna på tonerna, och ta tillbaka musiken!', en: 'This is Rust City. Listen to the notes, and take the music back!', dur: 8,
    init(x) { const w = x.W + 60; return { w, B: cityBackdrop(w, x.H, x.gy, 'tak', 3) }; },
    ljud(A, t0) { A.warm('piano', [60, 67, 72, 76, 79]); [60, 67, 72, 76, 79].forEach((m, i) => A.note('piano', m, { when: t0 + 4 + i * 0.16, gain: 0.7 })); },
    draw(x) {
      const { b, g, f, W, H, gy, hz, t, s } = x, off = 60 * (1 - ease(del(t, 0, 5))); b.translate(-round(off), 0); cityAmbient(b, s.B, s.w, H, gy, t);
      fjarran(b, s.w, H, (q) => foe(q, FOES.betongkungen, s.w * 0.72, hz + 2, t, 0.56), '#3a3f78', 0.62); box(b, 0, hz - 4, s.w, 5, '#6a6e90'); box(b, 0, hz - 5, s.w, 1, '#a0a4c8');
      hjalte(x, lerp(-40, W * 0.24, ease(del(t, 1.6, 3.4))), gy + 5 - (t > 1.6 && t < 3.4 ? abs(sin(t * 9)) * 3 : 0), 1, { p: t > 4 && t < 5.2 ? (t - 4) / 1.2 : null });
      if (t > 4.2) for (let i = 0; i < 9; i++) { const v = del(t, 4.2 + i * 0.16, 6.6 + i * 0.16); if (v > 0 && v < 1) not(f, W * 0.3 + v * W * 0.55 + sin(i) * 6, gy - 34 - sin(v * PI) * 30 - i * 2, NOTFARG[i % 6], i % 3 === 0, 1 - v * v); }
    } },
];

// ---------- Motoröknen ----------
const PULS = 60 / 96, slagAt = (t) => { const v = (t / PULS) % 1; return { P: max(0, 1 - v * 2) ** 1.5, n: floor(t / PULS) }; };
const trummor = (A, t0, sek) => { for (let i = 0; i * PULS < sek; i++) { A.drum(i % 2 ? 'snare' : 'kick', { when: t0 + i * PULS, vel: i % 2 ? 0.5 : 0.9 }); A.drum('hat', { when: t0 + (i + 0.5) * PULS, vel: 0.35 }); } };
const OKEN = [
  { id: 'oken1', sv: 'Bakom staden ligger Motoröknen.', en: 'Behind the city lies the Motor Desert.', dur: 6.6,
    init(x) { const w = x.W + 110; return { w, B: okenBackdrop(w, x.H, x.gy, 'spar', 5), stad: cityBackdrop(70, 60, 58, 'gata', 9) }; },
    ljud(A, t0) { A.warm('piano', [40, 47, 52]); [40, 47, 52].forEach((m, i) => A.note('piano', m, { when: t0 + 0.4 + i * 1.3, gain: 0.6 })); },
    draw(x) {
      const { b, g, f, W, H, gy, hz, t, s } = x, off = 110 * ease(del(t, 0.3, 6)); b.translate(-round(off), 0); okenAmbient(b, s.B, s.w, H, gy, t);
      g.push(-off, 0); foe(g, OKENFOES.platgam, lerp(s.w * 0.95, s.w * 0.42, del(t, 0, 6.6)), 38 + sin(t * 1.4) * 7, t, 0.62); g.pop();
      hjalte(x, lerp(-30, W * 0.3, ease(del(t, 0.4, 3))), gy + 5 - abs(sin(t * 8)) * 2 * (1 - del(t, 5.4, 6)), 0.9); for (let i = 0; i < 2; i++) damm(f, W * 0.24, gy + 6, (t * 1.8 + i / 2) % 1, '#f0d8a0', 5, 9);
    } },
  { id: 'oken2', sv: 'Kejsarens maskiner letar efter musik i sanden. De går i takt, dag och natt.', en: 'The Emperor’s machines dig for music in the sand. They keep the beat, day and night.', dur: 8,
    init(x) { return { B: okenBackdrop(x.W, x.H, x.gy, 'olja', 2) }; }, ljud: (A, t0) => trummor(A, t0, 7.6),
    draw({ b, g, f, W, H, gy, hz, t, s }) {
      const q = slagAt(t); okenAmbient(b, s.B, W, H, gy, t, q.P); 
      // Noterna pumpas upp ur sanden, ett ryck per slag, och dras mot kejsarens stjärna på himlen.
      const S = [W * 0.72, 17]; for (const [k, a] of [[3, 0.1], [2, 0.16], [1, 0.6]]) { const r = 3 * k + q.P * 2; f.fillStyle = `rgba(255,216,120,${a})`; for (let j = -r; j <= r; j++) { const w = sqrt(max(0, r * r - j * j)); f.fillRect(round(S[0] - w), round(S[1] + j), round(w * 2), 1); } }
      for (const [i, p] of s.B.pumps.entries()) for (let j = 0; j < 5; j++) { const v = ((q.n + ease(min(1, (t / PULS % 1) * 2)) + j * 1.6 + i) / 8) % 1, a = bage([p[0] - 18 * p[2], hz - 2], S, v, 6); not(f, a[0], a[1], NOTFARG[(i * 2 + j) % 6], j % 2, clamp(v * 8) * clamp((1 - v) * 6)); }
      for (let i = 0; i < 4; i++) foe(g, OKENFOES.konvoj, lerp(W + 30 + i * 34, -150 + i * 34, del(t, 1, 7.4)), gy + 5 - q.P * 2.2, t + i, 1, { puls: { p: q.P, n: q.n } });
      for (let i = 0; i < 3; i++) damm(f, lerp(W + 150, -20, del(t, 1, 7.4)) + i * 8, gy + 6, (t * 1.7 + i / 3) % 1, '#a88a80', 6, 14);
    } },
  { id: 'oken3', titel: 'Motoröknen', titelAt: 3, sv: 'Den värsta heter Dunderbussen. Hitta tonerna, och spela din egen melodi!', en: 'The worst one is the Thunder Bus. Find the notes, and play your own tune!', dur: 8,
    init(x) { return { B: okenBackdrop(x.W, x.H, x.gy, 'arena', 2) }; }, skak: (t) => max(skak(t, 0.3, 2, 0.5), slagAt(t).P * 0.35 * del(t, 0.3, 1)),
    ljud(A, t0) { trummor(A, t0, 7.6); for (let i = 0; i < 6; i++) A.drum('tom', { when: t0 + i * PULS * 2, vel: 1, rate: 0.32 }); A.drum('crash', { when: t0 + PULS * 4, vel: 0.6 }); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, q = slagAt(t), X = lerp(W + 90, W * 0.66, ease(del(t, 0.2, 2.6))); okenAmbient(b, s.B, W, H, gy, t, q.P); foe(g, OKENFOES.dunderbuss, X, gy + 3, t, 0.82, { puls: { p: q.P, n: q.n } });
      for (let i = 0; i < 3; i++) if (t < 3) damm(f, X + 50, gy + 5, (t * 1.6 + i / 3) % 1, '#e0a878', 12, 26); hjalte(x, W * 0.17, gy + 6, 0.86, { p: t > 3.6 ? 0.2 + (t / PULS % 1) * 0.5 : null });
      if (t > 3.6) for (let i = 0; i < 6; i++) { const v = ((t - 3.6) * 0.5 + i / 6) % 1; if (t - 3.6 > i / 6) not(f, W * 0.24 + v * W * 0.24, gy - 34 - v * 26, NOTFARG[i], i % 2, 1 - v); }
    } },
];

// ---------- Bunkern: ner genom luckan, förbi våningarna, till det som väntar längst ner ----------
const VAN = 64, VANING = [['lucka', 'konserv', 0.24], ['forrad', 'konserv', 0.76], ['sov', 'stadare', 0.24], ['svamp', 'lyssvamp', 0.78], ['reaktor', 'larmfluga', 0.2], ['panna', 'rormask', 0.8]];
const skiva = (c, x, y, r, col, a) => { c.globalAlpha = a; c.fillStyle = col; for (let j = -round(r); j <= r; j++) { const w = sqrt(max(0, r * r - j * j)); c.fillRect(round(x - w), round(y + j), round(w * 2), 1); } c.globalAlpha = 1; };
const BUNKERN = [
  { id: 'bunkern1', sv: 'Mitt i öknen finns en lucka i marken. Under den ligger Bunkern.', en: 'In the middle of the desert there is a hatch in the ground. Under it lies the Bunker.', dur: 7,
    init(x) { return { B: okenBackdrop(x.W, x.H, x.gy, 'ben', 4) }; },
    ljud(A, t0) { A.drum('tom', { when: t0 + 2.4, vel: 1, rate: 0.4 }); A.warm('piano', [45, 52, 57]); [45, 52, 57].forEach((m, i) => A.note('piano', m, { when: t0 + 2.6 + i * 0.7, gain: 0.5 })); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.6, Y = gy + 7, o = ease(del(t, 2, 3.2)); okenAmbient(b, s.B, W, H, gy, t);
      const S = R('#8f9aa8'), M = R('#4a5450'), K = R('#c8b050'); g.begin(); g.ell(X, Y, 25, 7, M, false, null, 3); g.ell(X, Y - 1, 21, 5.4, R('#a8ff3e'), false, null, 1 + round(o * 2)); g.end(); if (o > 0) for (let j = 0; j < 46; j++) box(f, X - 19 - j * 0.24, Y - 2 - j, 38 + j * 0.48, 1, `rgba(200,255,140,${0.3 * o * (1 - j / 46)})`);
      g.push(X + 21, Y - 1, 0); if (o < 0.5) { g.begin(); g.ell(-21, -2, 23, 6.4 * (1 - o * 1.2), S, true); g.ell(-21, -3, 6, 1.8, K, false, null, 4); g.end(); } else { g.begin(); g.ell(3 + o * 3, -21, 7 * o, 22, S, true); g.ell(1 + o * 3, -21, 5 * o, 16, M, false, null, 2); g.ell(0.4 + o * 3, -21, 2, 5, K, false, null, 4); g.end(); } g.pop();
      hjalte(x, lerp(-30, X - 46, ease(del(t, 0.2, 2))), gy + 6 - (t < 2 ? abs(sin(t * 9)) * 2 : 0), 0.9); if (t > 3) for (let i = 0; i < 7; i++) { const v = (t * 0.3 + i / 7) % 1; not(f, X + (hash(i, 2) - 0.5) * 30 + sin(v * 6 + i) * 4, Y - 6 - v * 52, NOTFARG[i % 6], i % 2, clamp(v * 5) * (1 - v)); }
    } },
  { id: 'bunkern2', sv: 'Här nere gömde de sina låtar. Men kejsarens rör letade sig ner, och sög upp dem ton för ton.', en: 'They hid their songs down here. But the Emperor’s pipes found their way down, and sucked them up note by note.', dur: 10.5,
    init(x) { return { V: VANING.map(([k], i) => bunkerBackdrop(x.W, VAN, 54, k, i + 2)) }; },
    ljud(A, t0) { A.warm('piano', [79, 77, 76, 74, 72, 71, 69, 67, 65, 64, 62, 60]); [79, 77, 76, 74, 72, 71, 69, 67, 65, 64, 62, 60].forEach((m, i) => A.note('piano', m, { when: t0 + 0.5 + i * 0.72, gain: 0.42 })); for (let i = 0; i < 12; i++) A.drum('tick', { when: t0 + 0.5 + i * 0.72, vel: 0.35 }); },
    draw(x) {
      const { b, g, f, W, H, t, s } = x, slut = VAN * VANING.length - H + 14, kam = slut * ease(del(t, 0.6, 9.8)), X = W * 0.5, hy = lerp(H * 0.38, H * 0.62, del(t, 0.6, 9.8)); box(b, 0, 0, W, H, '#0c1216');
      s.V.forEach((B, i) => { const y = round(i * VAN - kam); if (y > H || y < -VAN) return; b.save(); b.translate(0, y); b.beginPath(); b.rect(0, 0, W, VAN - 5); b.clip(); bunkerAmbient(b, B, W, VAN, 54, t); b.restore(); box(b, 0, y + VAN - 5, W, 5, '#2a3230'); box(b, 0, y + VAN - 5, W, 1, '#74827a'); for (let q = 6; q < W; q += 17) box(b, q, y + VAN - 3, 2, 1, '#8a9a90'); const [, id, u] = VANING[i]; if (y < H - 20) foe(g, BUNKERFOES[id], W * u, y + VAN - 7, t + i, id === 'konserv' ? 0.9 : 0.66, { attack: (t * 0.5 + i * 0.3) % 1.6 < 1 ? (t * 0.5 + i * 0.3) % 1.6 * 0.3 : 0 }); });
      box(b, X - 15, 0, 26, H, '#10181a'); box(b, X - 15, 0, 1, H, '#74827a'); box(b, X + 10, 0, 1, H, '#74827a'); g.begin(); for (const i of [-9, 5]) g.rect(X + i, 0, 2, H, R('#8f9aa8'), 4); for (let y = -(kam % 8); y < H; y += 8) g.rect(X - 9, y, 16, 1.8, R('#8f9aa8'), 3); g.end();
      g.begin(); g.rect(X + 15, 0, 15, H, R('#4a6a72'), 2); g.rect(X + 17, 0, 10, H, R('#122228'), 2); g.rect(X + 18, 0, 1.4, H, R('#8ab8c4'), 4); for (let i = 0; i < 4; i++) { const y = ((i * 44 - kam) % 176 + 176) % 176 - 20; g.rect(X + 13, y, 19, 6, R('#c8743a'), 3); g.rect(X + 13, y, 19, 1.6, R('#c8743a'), 5); } g.end();
      for (let i = 0; i < 9; i++) { const y = H + 10 - ((t * 46 + i * 19) % (H + 30)); not(f, X + 18 + sin(t * 5 + i) * 1.6, y, NOTFARG[i % 6], 0); } for (let i = 0; i < 10; i++) { const v = (t * 0.6 + i / 10) % 1, y0 = hash(i, 4) * H, p = bage([hash(i, 3) > 0.5 ? W * 0.95 : W * 0.68, y0], [X + 22, y0 - 26], v, 6); not(f, p[0], p[1], NOTFARG[(i * 2) % 6], i % 2, clamp(v * 5) * clamp((1 - v) * 6)); }
      hjalte(x, X - 2, hy + 18 + abs(sin(t * 5)) * 2, 0.62, { p: null });
    } },
  { id: 'bunkern3', titel: 'Bunkern', titelAt: 4, vanster: true, sv: 'Längst ner vaktar Vrålsirenen. Lär dig tonernas namn, och ta tillbaka låtarna!', en: 'The Howling Siren guards the bottom. Learn the names of the notes, and take the songs back!', dur: 8.4,
    init(x) { return { B: bunkerBackdrop(x.W, x.H, x.gy, 'siren', 3) }; }, skak: (t) => max(skak(t, 2.4, 1.6, 1.2), 0),
    ljud(A, t0) { A.drum('tom', { when: t0 + 0.6, vel: 0.7, rate: 0.3 }); A.drum('tom', { when: t0 + 1.5, vel: 0.8, rate: 0.3 }); A.drum('crash', { when: t0 + 2.4, vel: 0.7 }); A.warm('piano', [40, 46]); for (let i = 0; i < 6; i++) A.note('piano', i % 2 ? 46 : 40, { when: t0 + 2.4 + i * 0.5, gain: 0.6 }); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, ljus = t > 2.4 ? clamp((t - 2.4) * 4) : 0, X = W * 0.76, a = t > 2.4 && t < 4 ? (t - 2.4) / 1.6 : 0; bunkerAmbient(b, s.B, W, H, gy, t); foe(g, BUNKERFOES.vralsiren, X, gy + 5, t, 0.8, { attack: a }); hjalte(x, lerp(-20, W * 0.17, ease(del(t, 0, 1.6))), gy + 6, 0.86, { p: t > 5 ? 0.2 + (t * 1.6 % 1) * 0.5 : null });
      if (ljus < 1) { box(f, 0, 0, W, H, `rgba(6,8,14,${0.86 * (1 - ljus)})`); const o = ease(del(t, 0.9, 1.5)), bl = t > 1.8 && t < 1.95 ? 0.15 : 1; if (o > 0) { const Y = gy - 71; skiva(f, X - 9, Y, 10 * o, '#ffb52e', 0.25); skiva(f, X - 9, Y, 6 * o * bl, '#ffb52e', 1); skiva(f, X - 11, Y, 2 * o * bl, '#1a1008', 1); } }
      if (t > 5) for (let i = 0; i < 6; i++) { const v = ((t - 5) * 0.5 + i / 6) % 1; if (t - 5 > i / 6) not(f, W * 0.25 + v * W * 0.2, gy - 34 - v * 26, NOTFARG[i], i % 2, 1 - v); }
    } },
];

// ---------- Neonnätet: dörren av ljus öppnas, och staden reser sig i takt ----------
const PULS2 = 60 / 110, slag2 = (t) => ({ P: max(0, 1 - (t / PULS2 % 1) * 2) ** 1.5, n: floor(t / PULS2) }), beat2 = (A, t0, sek) => { for (let i = 0; i * PULS2 < sek; i++) { A.drum('kick', { when: t0 + i * PULS2, vel: 0.8 }); if (i % 2) A.drum('clap', { when: t0 + i * PULS2, vel: 0.5 }); A.drum('hat', { when: t0 + (i + 0.5) * PULS2, vel: 0.4 }); } };
const NATET = [
  { id: 'natet1', sv: 'Längst in i bunkern fanns en dörr av ljus. Bakom den ligger Neonnätet.', en: 'Deep inside the bunker there was a door of light. Behind it lies the Neon Grid.', dur: 7,
    init(x) { return { B: natBackdrop(x.W, x.H, x.gy, 'port', 5) }; },
    ljud(A, t0) { A.drum('tom', { when: t0 + 1.2, vel: 1, rate: 0.35 }); A.warm('epiano', [60, 67, 74, 79]); [60, 67, 74, 79].forEach((m, i) => A.note('epiano', m, { when: t0 + 1.6 + i * 0.35, dur: 1.6, gain: 0.5 })); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, o = ease(del(t, 1.2, 3.4)), k = 1 - ease(del(t, 1.4, 6)) * 0; natAmbient(b, s.B, W, H, gy, t); const w = W / 2 * (1 - o) * k;
      for (const [x0, r] of [[0, w - W / 2], [W / 2, W / 2 - w]]) { if (o >= 1) break; const X = x0 + r; box(b, X, 0, W / 2, H, '#3a4a48'); box(b, X, 0, W / 2, 1, '#74827a'); for (let y = 8; y < H; y += 26) { box(b, X + 6, y, W / 2 - 12, 20, '#2c3a38'); box(b, X + 6, y, W / 2 - 12, 1, '#566a64'); } for (let y = 0; y < H; y += 6) box(b, x0 ? X : X + W / 2 - 5, y, 5, 3, '#e0b030'); }
      if (o < 1) { const a = 0.35 + del(t, 0.4, 1.2) * 0.65; box(f, W / 2 - 1 - (o ? w ? 0 : 0 : 0), 0, o ? 0.1 : 2, H, `rgba(220,250,255,${o ? 0 : a})`); } else for (let i = 0; i < 26; i++) { const v = (t * 0.5 + hash(i)) % 1; box(f, W * 0.5 + (hash(i, 2) - 0.5) * W * v, H * 0.55 + (hash(i, 3) - 0.5) * H * v, 2, 1, `rgba(255,255,255,${(1 - v) * 0.8})`); }
      hjalte(x, W * 0.2 + ease(del(t, 3.6, 6.4)) * W * 0.14, gy + 9 - (t > 3.6 && t < 6.4 ? abs(sin(t * 8)) * 2 : 0), 0.95);
    } },
  { id: 'natet2', sv: 'Här är allt gjort av rytm. Men kejsaren bestämmer varje slag.', en: 'Everything here is made of rhythm. But the Emperor decides every beat.', dur: 7.6,
    init(x) { const sv = duk(x.W, x.H), c = sv.getContext('2d'); c.fillStyle = '#04041a'; c.fillRect(0, 0, x.W, x.H); return { B: natBackdrop(x.W, x.H, x.gy, 'kabel', 7), sv, a: duk(x.W, x.H) }; }, ljud: (A, t0) => beat2(A, t0, 7),
    draw(x) {
      const { b, g, f, W, H, gy, hz, t, s } = x, q = slag2(t), r = (min(q.n, 7) + ease(min(1, (t / PULS2 % 1) * 3))) / 7 * W * 1.1; natAmbient(s.a.getContext('2d'), s.B, W, H, gy, t, q.P, q.n); if (r < W * 1.1) svep(b, s.sv, s.a, W, H, W * 0.5, hz, r, [79, 240, 255]); else b.drawImage(s.a, 0, 0);
      const in0 = (i) => ease(del(t, 1.6 + i * PULS2 * 2, 2.2 + i * PULS2 * 2)); foe(g, NATFOES.ljusorm, lerp(W + 50, W * 0.76, in0(1)), gy + 6 - q.P * 2, t, 0.9); for (let i = 0; i < 3; i++) { const u = in0(i * 0.4); if (u > 0) foe(g, NATFOES.kub, W * (0.16 + i * 0.13), gy + 8 + (1 - u) * 60, t + i, 1, { puls: { p: q.P, n: q.n } }); } foe(g, NATFOES.pekare, lerp(W + 40, W * 0.5, in0(2)), 58 + sin(t * 2) * 4, t, 0.8);
      const S = [W * 0.5, 13]; skiva(f, S[0], S[1], 9 + q.P * 4, '#ffd878', 0.2); skiva(f, S[0], S[1], 4 + q.P * 2, '#fff4c8', 0.9); for (let i = 0; i < 8; i++) { const v = ((q.n + ease(min(1, (t / PULS2 % 1) * 2)) + i) / 8) % 1, p = bage([W * (0.08 + i * 0.12), hz], S, v, 4); if (t > 2) not(f, p[0], p[1], NOTFARG[i % 6], i % 2, clamp(v * 6) * clamp((1 - v) * 6)); }
    } },
  { id: 'natet3', titel: 'Neonnätet', titelAt: 3.6, vanster: true, sv: 'Pulsen heter vakten. Bygg egna beats, och ta över!', en: 'The guard is called the Pulse. Build your own beats, and take over!', dur: 8,
    init(x) { return { B: natBackdrop(x.W, x.H, x.gy, 'puls', 2) }; }, skak: (t) => max(skak(t, 1.7, 0.8, 1), slag2(t).P * 0.3 * del(t, 1.7, 2)),
    ljud(A, t0) { beat2(A, t0, 7.6); A.drum('crash', { when: t0 + PULS2 * 3, vel: 0.6 }); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, q = slag2(t), upp = ease(del(t, 0.2, 1.6)); natAmbient(b, s.B, W, H, gy, t, q.P, q.n); foe(g, NATFOES.pulsen, W * 0.78, gy + 6 + (1 - upp) * 110, t, 0.78, { puls: { p: q.P, n: q.n }, attack: t > 2 && t < 3.4 ? (t - 2) / 1.4 : 0 });
      hjalte(x, W * 0.17, gy + 7, 0.88, { p: t > 3.8 ? 0.2 + (t / PULS2 % 1) * 0.5 : null }); if (t > 3.8) for (let i = 0; i < 6; i++) { const v = ((t - 3.8) * 0.5 + i / 6) % 1; if (t - 3.8 > i / 6) not(f, W * 0.24 + v * W * 0.2, gy - 34 - v * 26, NOTFARG[i], i % 2, 1 - v); }
    } },
];

// ---------- Stormtornet: blicken åker upp längs tornet, genom molnen, till kejsaren ----------
function tornet(W, H) {
  const T = 420, cv = duk(W, T), c = cv.getContext('2d'), g = new G(W, T), S = ['#0a0c28', '#241e54', '#4a3a80', '#44608e', '#4a5a72', '#7a8a96']; for (let y = 0; y < T; y++) { const v = y / T * 5, i = min(4, floor(v)), u = (v - i) * 6; for (let x = 0; x < W; x++) box(c, x, y, 1, 1, mix(S[i], S[i + 1], (floor(u) + (u - floor(u) > bay(x, y) ? 1 : 0)) / 6)); } for (let i = 0; i < 90; i++) box(c, hash(i, 1) * W, hash(i, 2) * 120, 1, 1, i % 4 ? '#a8a0e0' : '#ffffff');
  const moln = (y0, h, col, s) => { for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const v = noise(x / 24, y / 9, s) * 0.65 + noise(x / 9, y / 5, s + 4) * 0.35 - 0.3 - abs(y / h - 0.6) * 0.7, w = noise(x / 24, (y - 3) / 9, s) * 0.65 + noise(x / 9, (y - 3) / 5, s + 4) * 0.35 - 0.3 - abs((y - 3) / h - 0.6) * 0.7; if (v > bay(x, y) * 0.05) box(c, x, y0 + y, 1, 1, w <= 0.01 ? mix(col, '#ffffff', 0.4) : v > 0.16 && bay(x, y) < 0.6 ? mix(col, '#0a1028', 0.25) : col); } }; moln(150, 60, '#7a6aa8', 3); moln(230, 70, '#7a8cb4', 9);
  const ROD = R('#c8402e'), X = W * 0.5, hw = (y) => 7 + max(0, y - 96) * 0.085; g.begin(); for (let y = 96; y < T; y += 13) { const a = hw(y), d = hw(y + 13); g.thick(X - a, y, X + d, y + 13, 1.8, ROD, 2); g.thick(X + a, y, X - d, y + 13, 1.8, ROD, 3); g.thick(X - a, y, X + a, y, 1.8, ROD, 3); } g.thick(X - hw(96), 96, X - hw(T), T, 3.4, ROD, 4); g.thick(X + hw(96), 96, X + hw(T), T, 3.4, ROD, 2); g.end();
  for (const [y, w] of [[96, 34], [214, 26], [318, 38]]) { g.begin(); g.rect(X - w, y - 3, w * 2, 5, R('#5a657c'), 3); g.rect(X - w, y - 3, w * 2, 1.6, R('#8f9aac'), 5); for (let i = -w; i <= w; i += 8) g.rect(X + i - 0.6, y - 10, 1.4, 8, R('#8f9aac'), 3); g.rect(X - w, y - 11, w * 2, 1.4, R('#8f9aac'), 4); g.end(); } const q = duk(W, T); g.paint(q.getContext('2d')); c.drawImage(q, 0, 0); moln(262, 46, '#8a9cc0', 21); for (let x = 0; x < W; x++) box(c, x, T - 12 - noise(x / 14, 2, 3) * 10, 1, 30, '#26323a'); return { cv, T };
}
const TORNET = [
  { id: 'tornet1', sv: 'Bortom neonljusen reser sig Stormtornet. Högst upp står kejsaren.', en: 'Beyond the neon lights rises the Storm Tower. At the very top stands the Emperor.', dur: 8,
    init(x) { return tornet(x.W, x.H); }, skak: (t) => max(skak(t, 2.2, 0.6, 0.7), skak(t, 5.4, 0.8, 1)),
    ljud(A, t0) { for (const q of [0.4, 2.2, 5.4]) { A.drum('crash', { when: t0 + q, vel: 0.45 }); A.drum('tom', { when: t0 + q + 0.1, vel: 1, rate: 0.28 }); } A.warm('piano', [33, 40, 45, 48, 52]); [33, 40, 45, 48, 52].forEach((m, i) => A.note('piano', m, { when: t0 + 0.6 + i * 0.95, gain: 0.55 })); },
    draw(x) {
      const { b, g, f, W, H, t, s } = x, kam = (s.T - H) * (1 - ease(del(t, 0.9, 5.4))); b.drawImage(s.cv, 0, -round(kam)); const y = 93 - kam; if (y < H + 90 && y > -20) { g.push(W * 0.5 + 4, y, 0, 0.62); drawEmperor(g, t, { menace: ease(del(t, 5.2, 6.4)) }); g.pop(); }
      for (const [q, n] of [[0.4, 1], [2.2, 2], [5.4, 3]]) { const u = (t - q) / 0.45; if (u > 0 && u < 1) { const a = u < 0.25 ? 1 : u < 0.4 ? 0.2 : 1 - u; box(b, 0, 0, W, H, `rgba(232,240,255,${a * 0.3})`); let X = W * [0.16, 0.84, 0.2][n - 1]; for (let j = 0; j < H * 0.8; j += 3) { const nx = X + (hash(j, n) - 0.5) * 12; box(f, min(X, nx), j, abs(nx - X) + 2, 3, `rgba(255,255,255,${a})`); X = nx; } } }
      const regn = clamp(kam / 160); for (let i = 0; i < 80 * regn; i++) { const Y = (t * (170 + hash(i, 1) * 80) + hash(i, 2) * H) % (H + 10) - 5; box(f, (hash(i, 3) * (W + 40) - Y * 0.3 + 40) % (W + 40), Y, 1, 5, 'rgba(210,228,255,0.45)'); } for (let i = 0; i < 9; i++) { const v = (t * 0.4 + i / 9) % 1; not(f, W * 0.5 - 3 + sin(v * 9 + i) * 7, H + 6 - v * (H + 30) - 0 * kam, NOTFARG[i % 6], i % 2, y > 20 ? clamp((1 - v) * 5) * (v > 0.55 ? 0 : 1) : 0.85); }
    } },
  { id: 'tornet2', sv: 'Han har byggt en maskin som äter musik. Den heter Tystnaden.', en: 'He has built a machine that eats music. It is called the Silence.', dur: 7.8,
    init(x) { return { B: tornBackdrop(x.W, x.H, x.gy, 'tyst', 3) }; }, skak: (t) => (t > 2.4 && t < 5.6 ? 0.3 : 0),
    // Tonerna klingar till och bryts av en i taget, tills det är alldeles tyst.
    ljud(A, t0) { A.warm('piano', [60, 64, 67, 72, 76]); [60, 64, 67, 72, 76, 72, 67].forEach((m, i) => A.note('piano', m, { when: t0 + 0.3 + i * 0.3, gain: 0.6 - i * 0.05 })); for (let i = 0; i < 5; i++) A.drum('tom', { when: t0 + 2.6 + i * 0.55, vel: 0.9 - i * 0.12, rate: 0.28 }); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, a = t > 2 && t < 5.6 ? (t - 2) / 3.6 : 0, X = W * 0.44; tornAmbient(b, s.B, W, H, gy, t); g.push(W * 0.84, gy + 6, 0, 0.72); drawEmperor(g, t, { menace: ease(del(t, 5.4, 6.6)) }); g.pop(); foe(g, TORNFOES.tystnaden, X, gy + 6, t, 0.76, { attack: a });
      if (a) for (let i = 0; i < 26; i++) { const v = (t * 0.7 + hash(i)) % 1, p = bage([-8, 10 + hash(i, 2) * (gy - 10)], [X - 9, gy - 42], v, 10 * (hash(i, 3) - 0.3)); not(f, p[0], p[1], NOTFARG[i % 6], i % 3 === 0, clamp(v * 6) * clamp((1 - v) * 7) * clamp(a * 8) * clamp((1 - a) * 6)); }
    } },
  { id: 'tornet3', titel: 'Stormtornet', titelAt: 2.4, sv: 'Klättra upp, och spela så att hela världen hör!', en: 'Climb up, and play so the whole world hears!', dur: 7.6,
    init(x) { return { B: tornBackdrop(x.W, x.H, x.gy, 'fot', 2) }; }, skak: (t) => skak(t, 2.4, 0.7, 0.9),
    ljud(A, t0) { A.warm('piano', [60, 64, 67, 72, 76, 79, 84]); [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => A.note('piano', m, { when: t0 + 2.4 + i * 0.24, gain: 0.7 })); A.drum('crash', { when: t0 + 2.4, vel: 0.5 }); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.55, nar = del(t, 2.4, 7); tornAmbient(b, s.B, W, H, gy, t); for (let i = 0; i < 2; i++) foe(g, TORNFOES.gnista, W * (0.1 + i * 0.78), gy + 6, t + i, 0.9); if (nar > 0) { const r = 26 + sin(t * 4) * 3; skiva(f, X, gy - 24, r, '#ffe8a0', 0.12); }
      hjalte(x, lerp(-30, X, ease(del(t, 0.1, 1.9))), gy + 7 - (t < 1.9 ? abs(sin(t * 9)) * 3 : 0), 1.05, { p: t > 2.3 ? 0.2 + (t * 1.7 % 1) * 0.5 : null }); if (t > 2.4) for (let i = 0; i < 18; i++) { const v = ((t - 2.4) * 0.45 + i / 18) % 1; if (t - 2.4 > i / 9) not(f, X + sin(v * 7 + i * 2) * (10 + v * 46), gy - 40 - v * 74, NOTFARG[i % 6], i % 3 === 0, clamp(v * 6) * (1 - v * 0.7)); }
    } },
];
export const FILMER = { staden: { scener: PROLOG }, oken: { scener: OKEN }, bunkern: { scener: BUNKERN }, natet: { scener: NATET }, tornet: { scener: TORNET }, ...FILMER2 };
