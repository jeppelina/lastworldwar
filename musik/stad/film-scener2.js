// Filmerna i värld 6 till 10, och slutfilmen (FILMER2.slutet). Berättelsen står i docs/musik/berattelse.md: när Tystnaden föll flydde
// kejsaren med den första låten, slog den i fem bitar och gav fyra till sina kaptener. Varje värld börjar med att den förra biten
// kommer tillbaka och att någon ny följer med. Samma format som film-scener.js. Figurerna står i figurer.js.
import { ramp as R } from '../../pixel.js';
import { drawEmperor } from '../../intro.js';
import { cityAmbient, hash } from './stad.js';
import { tornBackdrop, tornAmbient } from './torn.js';
import { sjunkBackdrop, sjunkAmbient } from './sjunk.js';
import { frostBackdrop, frostAmbient } from './frost.js';
import { rotBackdrop, rotAmbient } from './rot.js';
import { tivoliBackdrop, tivoliAmbient } from './tivoli.js';
import { borgBackdrop, borgAmbient } from './borg.js';
import { TORNFOES } from './torn-monster.js';
import { SJUNKFOES } from './sjunk-monster.js';
import { FROSTFOES } from './frost-monster.js';
import { ROTFOES } from './rot-monster.js';
import { TIVOLIFOES } from './tivoli-monster.js';
import { BORGFOES } from './borg-monster.js';
import { pip, alma, ulv, kaja, tagg, lat, BITAR } from './figurer.js';
import { NOTFARG, box, not, svep, trad, bage, damm, hjalte, skak, clamp, ease, lerp, del } from './film.js';
import { gatan, blommor, melodi, ackord, TRAN } from './film-scener.js';                        // film-scener.js läser också in den här filen: använd dem bara inne i funktioner

const { sin, cos, PI, max, min, abs, floor, sqrt } = Math;
const fig = (g, rita, x, y, t, k = 1, pose = {}) => { g.push(x, y, 0, k); rita(g, t, { attack: 0, hurt: 0, ...pose }); g.pop(); };
const plats = (back, kind, seed = 3) => (x) => ({ B: back(x.W, x.H, x.gy, kind, seed) });
const sken = (f, x, y, r, col, a) => { f.globalAlpha = a; for (let j = -r; j <= r; j++) { const w = sqrt(max(0, r * r - j * j)); box(f, x - w, y + j, w * 2, 1, col); } f.globalAlpha = 1; };
const noter = (f, X, Y, t, n = 14, h = 70, b = 34) => { for (let i = 0; i < n; i++) { const v = (t * 0.32 + i / n) % 1; not(f, X + sin(v * 7 + i * 2) * (8 + v * b), Y - v * h, NOTFARG[i % 6], i % 3 === 0, clamp(v * 6) * (1 - v * 0.8)); } };
const steg = (t, till, v = 9) => (t < till ? abs(sin(t * v)) * 2.6 : 0);
const slinga = (A, t0, ms, d = 0.26, gain = 0.6) => { A.warm('piano', ms); ms.forEach((m, i) => A.note('piano', m, { when: t0 + i * d, gain })); };
const dovt = (A, t0, tider) => { for (const [q, r, v] of tider) A.drum('tom', { when: t0 + q, vel: v || 0.9, rate: r }); };

const SJUNK = [
  { id: 'sjunk1', sv: 'Tystnaden föll, och musiken kom tillbaka. Men kejsaren flydde med den första låten.', en: 'The Silence fell, and the music came back. But the Emperor fled with the very first song.', dur: 9,
    init: plats(tornBackdrop, 'tyst', 3), skak: (t) => max(skak(t, 0.5, 1.4, 1.6), skak(t, 2.6, 0.8, 1)),
    ljud(A, t0) { A.drum('crash', { when: t0 + 0.5, vel: 0.8 }); dovt(A, t0, [[0.5, 0.3], [0.9, 0.26], [2.6, 0.24]]); slinga(A, t0 + 1.4, [60, 64, 67, 72, 76, 79], 0.2); dovt(A, t0, [[5, 0.34, 0.6], [6.4, 0.3, 0.6]]); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, fall = ease(del(t, 0.9, 2.7)), X = W * 0.3; tornAmbient(b, s.B, W, H, gy, t);
      g.push(X, gy + 6 + fall * 26, -fall * 0.75, 0.72); TORNFOES.tystnaden.draw(g, t, { attack: 0, hurt: 0.5 + 0.4 * abs(sin(t * 9)) }); g.pop(); for (let i = 0; i < 4; i++) { const u = (t * 1.4 + i * 0.27) % 1; if (t > 0.4 && t < 4.6) sken(f, X + (hash(i, floor(t * 1.4 + i * 0.27)) - 0.5) * 70, gy - 20 - hash(i, 3) * 50, 3 + u * 11, i % 2 ? '#ffb52e' : '#fff0c0', (1 - u) * 0.8); }
      damm(f, X, gy + 8, del(t, 2.5, 3.6), '#c8c0d8', 34, 80); if (t > 1.2) noter(f, X, gy - 10, t, 20, 92, 90);
      const fly = ease(del(t, 3.8, 8.6)), KX = lerp(W * 0.76, W * 0.92, fly), KY = lerp(gy + 6, -30, fly * fly) + sin(t * 3) * 2 * fly; fig(g, (q, u) => drawEmperor(q, u, { menace: ease(del(t, 2.4, 3.6)) }), KX, KY, t, 0.7); const S = g.anchor.shard || [KX - 28, KY - 62]; sken(f, S[0], S[1], 12 + sin(t * 9) * 2, '#ffe08a', 0.22); sken(f, S[0], S[1], 7, '#fff6d0', 0.4);
    } },
  { id: 'sjunk2', sv: 'Han slog den i fem bitar. Fyra gav han till sina värsta kaptener. Den femte behöll han själv.', en: 'He broke it into five pieces. Four he gave to his worst captains. The fifth he kept for himself.', dur: 10.5,
    init: plats(tornBackdrop, 'kron', 5), skak: (t) => skak(t, 1.6, 0.7, 1.3),
    ljud(A, t0) { A.drum('crash', { when: t0 + 1.6, vel: 0.7 }); dovt(A, t0, [[1.6, 0.3], [4, 0.36, 0.7], [5, 0.33, 0.7], [6, 0.3, 0.7], [7, 0.27, 0.8]]); slinga(A, t0 + 0.3, [72, 76, 79], 0.35, 0.5); slinga(A, t0 + 1.7, [70, 63, 57, 50, 44], 0.12, 0.6); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.5; tornAmbient(b, s.B, W, H, gy, t); const m = ease(del(t, 1.6, 3)); box(b, 0, 0, W, H, `rgba(10,4,24,${0.3 + m * 0.5})`);
      const K = [[SJUNKFOES.storkaft, 0.13, 0.4], [FROSTFOES.vinterorgel, 0.31, 0.4], [ROTFOES.rotkung, 0.71, 0.4], [TIVOLIFOES.direktor, 0.88, 0.4]], S0 = [X - 24, gy - 58];
      K.forEach(([F, u, k], i) => { const q = ease(del(t, 3.6 + i, 4.5 + i)); if (q > 0) { sken(f, W * u, gy - 26, 25 * q, BITAR[i], 0.1); g.push(W * u, gy + 8 + (1 - q) * 14, 0, k); F.draw(g, t + i, { attack: 0, hurt: 0 }); g.pop(); } });
      fig(g, (q, u) => drawEmperor(q, u, { menace: t < 1.6 ? ease(del(t, 0.2, 1.4)) : 0.35 }), X, gy + 7, t, 0.74); const krasch = del(t, 1.6, 2.1); if (t < 1.6) { sken(f, X - 32, gy - 66, 15 + sin(t * 12) * 2, '#ffe08a', 0.3); sken(f, X - 32, gy - 66, 8, '#fffbe8', 0.7); } else if (krasch < 1) sken(f, X - 32, gy - 66, 10 + krasch * 60, '#ffffff', (1 - krasch) * 0.7);
      for (let i = 0; i < 5; i++) { if (t < 1.65) break; const mal = i < 4 ? [W * K[i][1], gy - 52 - (i % 2) * 4] : [X - 31, gy - 62], v = ease(del(t, i < 4 ? 3 + i : 2.2, i < 4 ? 4.4 + i : 3.2)), ring = [S0[0] + cos(i * 1.26 + t) * 26, S0[1] - 14 + sin(i * 1.26 + t) * 15]; lat(g, lerp(ring[0], mal[0], v), lerp(ring[1], mal[1], v) - sin(v * PI) * 16, i, t, 0.72); }
    } },
  { id: 'sjunk3', sv: 'Låten hörde till Pip, en liten speldosa. Utan den minns Pip ingenting.', en: 'The song belonged to Pip, a little music box. Without it, Pip remembers nothing.', dur: 8.4,
    init: plats(sjunkBackdrop, 'strand', 2),
    ljud(A, t0) { slinga(A, t0 + 0.5, [72, 76, 79], 0.5, 0.4); A.note('piano', 76, { when: t0 + 2.2, gain: 0.25 }); slinga(A, t0 + 5.2, [60, 64, 67, 72], 0.34, 0.5); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.6, nar = ease(del(t, 5, 6)); sjunkAmbient(b, s.B, W, H, gy, t); fig(g, pip, X, gy + 7 - (nar > 0 && nar < 1 ? sin(nar * PI) * 7 : 0), t, 1.15, { sken: 0, glad: nar > 0.5, vev: t < 4.6 ? floor(t * 1.2) * 0.8 : t * 4 });
      hjalte(x, lerp(-30, W * 0.33, ease(del(t, 1.2, 4))), gy + 7 - (t > 1.2 ? steg(t, 4) : 0), 1); if (t < 4.6) { f.globalAlpha = 0.55 + 0.3 * sin(t * 3); for (let i = 0; i < 3; i++) box(f, X + 14 + i * 6, gy - 52 - i * 5, 3, 3, '#c8c8e0'); f.globalAlpha = 1; } else noter(f, W * 0.46, gy - 24, t, 7, 50, 16);
    } },
  { id: 'sjunk4', titel: 'Sjunkstaden', titelAt: 3.6, vanster: true, sv: 'Den första biten ligger på havets botten, hos Storkäften. Dyk!', en: 'The first piece lies at the bottom of the sea, with the Great Maw. Dive!', dur: 8.6,
    init: plats(sjunkBackdrop, 'kaft', 3), skak: (t) => max(skak(t, 2.2, 0.8, 1), skak(t, 5.6, 0.9, 1.4)),
    ljud(A, t0) { dovt(A, t0, [[0.4, 0.26, 0.6], [2.2, 0.22, 1], [3.6, 0.24, 1], [5.6, 0.2, 1]]); A.drum('crash', { when: t0 + 5.6, vel: 0.6 }); slinga(A, t0 + 0.6, [48, 51, 54, 57], 0.7, 0.5); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = lerp(W + 60, W * 0.75, ease(del(t, 1.2, 3.6))), a = t > 5 && t < 6.8 ? (t - 5) / 1.8 : 0; sjunkAmbient(b, s.B, W, H, gy, t); fig(g, SJUNKFOES.storkaft.draw, X, gy + 7 + sin(t * 1.4) * 2, t, 0.78, { attack: a }); lat(g, X + 6, gy - 92 + sin(t * 2) * 3, 0, t, 0.8);
      hjalte(x, W * 0.17, lerp(-24, gy + 7, ease(del(t, 0, 2.6))), 0.95, { p: t > 6.6 ? 0.3 + (t * 1.8 % 1) * 0.4 : null }); for (let i = 0; i < 16; i++) { const v = (t * 0.35 + i / 16) % 1; f.globalAlpha = 0.6 * (1 - v); box(f, W * 0.17 + sin(v * 9 + i) * 9 + (i % 5 - 2) * 3, gy - 20 - v * 70, 1 + i % 3, 1 + i % 3, '#c8f4ff'); f.globalAlpha = 1; }
    } },
];

const FROST = [
  { id: 'frost1', sv: 'En bit är hittad, och Pip minns sin första ton! Alma i fyren följer med.', en: 'One piece is found, and Pip remembers a first note! Alma from the lighthouse is coming along.', dur: 8.6,
    init: plats(sjunkBackdrop, 'strand', 2), ljud(A, t0) { slinga(A, t0 + 0.4, [60, 64, 67, 72], 0.2, 0.5); A.note('piano', 79, { when: t0 + 2.6, gain: 0.7 }); slinga(A, t0 + 4.2, [67, 71, 74, 79, 74, 71, 67], 0.3, 0.55); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.5, v = ease(del(t, 0.6, 2.5)), Y = lerp(6, gy - 18, v); sjunkAmbient(b, s.B, W, H, gy, t); fig(g, alma, lerp(W + 30, W * 0.78, ease(del(t, 3, 5))), gy + 6 - (t > 3 ? steg(t, 5) : 0), t, 1.05, { spelar: t > 5 }); hjalte(x, W * 0.24, gy + 7, 1, { p: t > 5 ? 0.2 + (t * 1.6 % 1) * 0.5 : null });
      fig(g, pip, X, gy + 7, t, 1.15, { sken: t > 2.5 ? 1 : 0, glad: t > 2.5 }); if (t < 2.55) lat(g, lerp(W * 0.3, X, v), Y, 0, t, 1); const u = del(t, 2.5, 3.4); if (u > 0 && u < 1) sken(f, X, gy - 14, 8 + u * 40, '#ffd84a', (1 - u) * 0.6); if (t > 2.6) noter(f, X, gy - 32, t, 10, 60, 40);
    } },
  { id: 'frost2', sv: 'I Frostriket fryser kejsaren in alla sånger. Och en jägare är er på spåren. Tagg.', en: 'In the Frost Realm the Emperor freezes every song. And a hunter is on your trail. Thorn.', dur: 9.4,
    init: plats(frostBackdrop, 'bro', 4), skak: (t) => max(skak(t, 5, 0.9, 1.8), 0),
    ljud(A, t0) { slinga(A, t0 + 0.4, [84, 79, 76, 72], 0.5, 0.3); dovt(A, t0, [[3.6, 0.3, 0.5], [4.3, 0.3, 0.6], [5, 0.24, 1], [5.12, 0.3, 1]]); A.drum('crash', { when: t0 + 5, vel: 0.8 }); slinga(A, t0 + 5.3, [40, 41, 40], 0.5, 0.8); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.64, q = del(t, 4.3, 5), y = lerp(-20, gy + 7, q * q); frostAmbient(b, s.B, W, H, gy, t);
      for (let i = 0; i < 3; i++) { const bx = W * [0.16, 0.36, 0.86][i], by = gy + 5 - i % 2 * 3, h = 26 + i * 4; f.globalAlpha = 0.72; box(f, bx - 10, by - h, 20, h, '#9ad8f4'); f.globalAlpha = 0.95; box(f, bx - 10, by - h, 20, 2, '#f0fcff'); box(f, bx - 10, by - h, 2, h, '#d8f4ff'); f.globalAlpha = 1; not(f, bx - 4, by - h / 2 - 5, NOTFARG[i * 2], i % 2, 0.9); }
      if (t > 4.3) { g.push(X, y, 0, 0.84); tagg(g, t, { attack: t > 7 && t < 8.6 ? (t - 7) / 1.6 : 0, hurt: 0 }); g.pop(); } damm(f, X, gy + 8, del(t, 5, 6.2), '#ffffff', 40, 84);
    } },
  { id: 'frost3', titel: 'Frostriket', titelAt: 3.4, vanster: true, sv: 'Vinterorgeln vaktar den andra biten. Läs noterna, så smälter isen!', en: 'The Winter Organ guards the second piece. Read the notes, and the ice will melt!', dur: 8.4,
    init: plats(frostBackdrop, 'orgel', 3), skak: (t) => max(skak(t, 1.2, 0.7, 0.8), skak(t, 5.7, 1, 1.6)),
    ljud(A, t0) { A.warm('piano', [38, 45, 50, 53]); for (const q of [0.6, 3, 5.7]) A.chord('piano', [38, 45, 50, 53], { when: t0 + q, gain: 0.6 }); dovt(A, t0, [[1.2, 0.24], [5.7, 0.2]]); },
    draw(x) { const { b, g, f, W, H, gy, t, s } = x, a = t > 5 && t < 6.8 ? (t - 5) / 1.8 : 0; frostAmbient(b, s.B, W, H, gy, t); fig(g, FROSTFOES.vinterorgel.draw, W * 0.74, gy + 7 + (1 - ease(del(t, 0.2, 1.4))) * 60, t, 0.76, { attack: a }); lat(g, W * 0.74, gy - 100 + sin(t * 2) * 2, 1, t, 0.7); hjalte(x, lerp(-30, W * 0.2, ease(del(t, 0.6, 2.4))), gy + 7 - steg(t, 2.4), 0.95, { p: t > 6.8 ? 0.3 + (t * 1.8 % 1) * 0.4 : null }); if (t > 6.8) noter(f, W * 0.24, gy - 30, t, 8, 50, 20); } },
];

const ROT = [
  { id: 'rot1', sv: 'Två bitar! Och i isen satt Ulv, som blåser i horn. Nu är ni fler.', en: 'Two pieces! And in the ice was Ulv, who plays the horn. Now there are more of you.', dur: 8.6,
    init: plats(frostBackdrop, 'by', 4), skak: (t) => skak(t, 2.5, 0.5, 1),
    ljud(A, t0) { A.drum('crash', { when: t0 + 2.5, vel: 0.6 }); slinga(A, t0 + 4, [48, 55, 60, 64, 60, 55], 0.4, 0.7); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.72, bryt = del(t, 2.5, 3.2); frostAmbient(b, s.B, W, H, gy, t); fig(g, ulv, X, gy + 6, bryt > 0 ? t : 0, 1, { spelar: t > 4 }); fig(g, pip, W * 0.45, gy + 7, t, 1.05, { sken: t > 3 ? 2 : 1, glad: true }); fig(g, alma, W * 0.1, gy + 6, t, 0.95, { spelar: t > 5 }); hjalte(x, W * 0.28, gy + 7, 0.95, { p: t < 2.5 ? 0.25 + (t * 1.6 % 1) * 0.4 : null });
      if (bryt < 1) { f.globalAlpha = 0.62 * (1 - bryt); box(f, X - 40, gy - 96, 62, 102, '#8ad0f0'); f.globalAlpha = 0.9 * (1 - bryt); box(f, X - 40, gy - 96, 62, 3, '#f0fcff'); box(f, X - 40, gy - 96, 3, 102, '#d8f4ff'); f.globalAlpha = 1; for (let i = 0; i < 5; i++) if (t > 0.8 + i * 0.35) box(f, X - 30 + i * 9, gy - 80 + (i * 37) % 60, 9, 1.5, '#ffffff'); }
      if (bryt > 0 && t < 4.4) for (let i = 0; i < 26; i++) { const u = del(t, 2.5, 4), v = hash(i) * PI * 2; f.globalAlpha = 1 - u; box(f, X - 8 + cos(v) * u * 70, gy - 45 + sin(v) * u * 40 + u * u * 50, 4 + i % 4, 3 + i % 3, i % 2 ? '#d8f4ff' : '#8ad0f0'); f.globalAlpha = 1; } if (t > 4) noter(f, X - 38, gy - 76, t, 10, 46, 40);
    } },
  { id: 'rot2', sv: 'I Rotdjungeln höll trummorna allt levande lugnt. Nu har Rotkungen tagit dem, och djungeln är vild.', en: 'In the Root Jungle the drums kept every living thing calm. Now the Root King has taken them, and the jungle is wild.', dur: 9.6,
    init: plats(rotBackdrop, 'trumtrad', 4), skak: (t) => (t > 3 ? 0.35 + 0.35 * max(0, sin(t * 7)) : 0),
    ljud(A, t0) { for (let i = 0; i < 4; i++) A.drum('tom', { when: t0 + 0.4 + i * 0.6, vel: 0.5, rate: 0.7 }); for (let i = 0; i < 13; i++) A.drum('tom', { when: t0 + 3.2 + i * 0.45, vel: 0.6 + i * 0.03, rate: 0.36 + (i % 3) * 0.06 }); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, v = ease(del(t, 3, 5)); rotAmbient(b, s.B, W, H, gy, t); box(b, 0, 0, W, H, `rgba(60,0,30,${v * 0.35})`); for (let i = 0; i < 3; i++) fig(g, ROTFOES.trumfro.draw, lerp(W * (0.2 + i * 0.14), -40, ease(del(t, 3.2, 5.4))), gy + 7 - abs(sin(t * 6 + i)) * 4, t + i, 1.1); fig(g, ROTFOES.slukblomma.draw, W * 0.5, gy + 8 + (1 - ease(del(t, 3.4, 4.4))) * 74, t, 1, { attack: t > 6 && t < 7.4 ? (t - 6) / 1.4 : 0 }); fig(g, ROTFOES.barkmask.draw, lerp(W + 40, W * 0.8, ease(del(t, 4, 6))), gy + 7, t, 1);
    } },
  { id: 'rot3', titel: 'Rotdjungeln', titelAt: 3.4, vanster: true, sv: 'Kaja i trädkojan kan vägen. Trumma, så att hela djungeln hör er!', en: 'Kaja from the tree house knows the way. Drum, so the whole jungle hears you!', dur: 8.6,
    init: plats(rotBackdrop, 'tron', 3), skak: (t) => max(skak(t, 5.5, 1, 1.6), 0),
    ljud(A, t0) { for (let i = 0; i < 12; i++) A.drum(i % 4 === 2 ? 'snare' : 'kick', { when: t0 + 0.4 + i * 0.4, vel: 0.5 }); dovt(A, t0, [[5.5, 0.2, 1]]); A.drum('crash', { when: t0 + 5.5, vel: 0.6 }); },
    draw(x) { const { b, g, f, W, H, gy, t, s } = x, a = t > 4.8 && t < 6.6 ? (t - 4.8) / 1.8 : 0; rotAmbient(b, s.B, W, H, gy, t); fig(g, ROTFOES.rotkung.draw, W * 0.74, gy + 7, t, 0.76, { attack: a }); lat(g, W * 0.74, gy - 100, 2, t, 0.7); fig(g, kaja, lerp(-40, W * 0.12, ease(del(t, 0.4, 2))), gy + 7, t, 0.95, { spelar: t > 2 }); hjalte(x, lerp(-20, W * 0.33, ease(del(t, 0.2, 2))), gy + 7 - steg(t, 2), 0.95, { p: t > 2.2 ? 0.2 + (t * 1.25 % 1) * 0.5 : null }); if (t > 2.4) noter(f, W * 0.22, gy - 34, t, 9, 50, 24); } },
];

const TIVOLI = [
  { id: 'tivoli1', sv: 'Tre bitar lyser i Pip. Men nere vid havet tändes ett tivoli, mitt i natten. Ingen har byggt det.', en: 'Three pieces glow in Pip. But by the sea a funfair lit up in the middle of the night. Nobody built it.', dur: 9.4,
    init: plats(tivoliBackdrop, 'lucka', 3),
    // Ett positiv som går lite snett.
    ljud(A, t0) { const m = [67, 72, 76, 72, 67, 71, 77, 71, 66, 72, 75, 72]; A.warm('piano', m); m.forEach((q, i) => A.note('piano', q, { when: t0 + 1.6 + i * 0.5 + (i % 3) * 0.05, gain: 0.45 })); },
    draw(x) { const { b, g, f, W, H, gy, t, s } = x, l = del(t, 1.4, 1.5); tivoliAmbient(b, s.B, W, H, gy, t); if (l < 1) box(b, 0, 0, W, H, 'rgba(4,2,16,0.86)'); fig(g, TIVOLIFOES.ballong.draw, W * 0.86, gy - 30 + sin(t * 1.6) * 5, t, 1.1); hjalte(x, lerp(-30, W * 0.3, ease(del(t, 0.2, 3.4))), gy + 7 - steg(t, 3.4), 0.95); fig(g, pip, lerp(-50, W * 0.14, ease(del(t, 0.4, 3.6))), gy + 7, t, 1, { sken: 3, glad: t < 4.4 }); sken(f, lerp(-50, W * 0.14, ease(del(t, 0.4, 3.6))), gy - 6, 17, '#ffe08a', 0.12); } },
  { id: 'tivoli2', sv: 'Direktören styr allt med trådar. Tagg också. Bakom masken finns ett barn som vill hem.', en: 'The Ringmaster controls everything with strings. Thorn too. Behind the mask is a child who wants to go home.', dur: 9.6,
    init: plats(tivoliBackdrop, 'loft', 3),
    ljud(A, t0) { slinga(A, t0 + 0.5, [57, 60, 64, 63], 0.6, 0.45); slinga(A, t0 + 5.4, [72, 71, 67, 64], 0.55, 0.4); dovt(A, t0, [[2.6, 0.3, 0.6]]); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.5, bakom = t > 5.6; tivoliAmbient(b, s.B, W, H, gy, t); const mork = ease(del(t, 4.8, 5.8)); box(b, 0, 0, W, H, `rgba(6,2,20,${mork * 0.55})`); if (t < 5.8) fig(g, TIVOLIFOES.direktor.draw, W * 0.84, gy + 8, t, 0.66, { attack: t > 2.2 && t < 3.8 ? (t - 2.2) / 1.6 : 0 }); if (mork > 0.3) sken(f, X, gy - 46, 40, '#c8b0ff', 0.1 * mork);
      g.push(X, gy + 5 - abs(sin(t * 2)) * 4 * (1 - mork), 0, 0.82); tagg(g, t, { attack: 0, hurt: 0 }, { tradar: true, sprucken: true, mask: !bakom, utan: bakom }); g.pop(); if (bakom) { const v = (t * 0.6) % 1; f.globalAlpha = 1 - v; box(f, X - 11, gy - 62 + v * 22, 2, 3, '#a8e0ff'); f.globalAlpha = 1; }
    } },
  { id: 'tivoli3', titel: 'Skuggtivolit', titelAt: 3.4, vanster: true, sv: 'Lyssna noga: låter det glatt eller tufft? Och klipp trådarna!', en: 'Listen closely: does it sound happy or tough? And cut the strings!', dur: 8.4,
    init: plats(tivoliBackdrop, 'manege', 3), skak: (t) => skak(t, 5.6, 0.9, 1.4),
    ljud(A, t0) { A.warm('piano', [60, 64, 67, 63]); A.chord('piano', [60, 64, 67], { when: t0 + 1.2, gain: 0.6 }); A.chord('piano', [60, 63, 67], { when: t0 + 2.6, gain: 0.6 }); A.drum('crash', { when: t0 + 5.6, vel: 0.6 }); dovt(A, t0, [[5.6, 0.24, 1]]); },
    draw(x) { const { b, g, f, W, H, gy, t, s } = x, a = t > 4.9 && t < 6.7 ? (t - 4.9) / 1.8 : 0; tivoliAmbient(b, s.B, W, H, gy, t); fig(g, TIVOLIFOES.direktor.draw, W * 0.78, gy + 7, t, 0.74, { attack: a }); lat(g, W * 0.78, gy - 102, 3, t, 0.7); hjalte(x, lerp(-30, W * 0.2, ease(del(t, 0.2, 2))), gy + 7 - steg(t, 2), 0.95, { p: t > 6.8 ? 0.3 + (t * 1.8 % 1) * 0.4 : null }); if (t > 6.8) noter(f, W * 0.24, gy - 30, t, 8, 50, 20); } },
];

const VANNERNA = (x, t, spelar, k = 0.9) => { const { g, W, gy } = x, y = gy + 6; fig(g, ulv, W * 0.9, y, t, k, { spelar }); fig(g, alma, W * 0.74, y + 2, t + 1, k, { spelar }); fig(g, kaja, W * 0.58, y + 3, t + 2, k, { spelar }); };
const BORG = [
  // Under masken är Tagg ett barn, och blir lika stor som hjälten när trådarna går av.
  { id: 'borg1', sv: 'Trådarna gick av, och masken föll. Tagg är fri, och följer med er!', en: 'The strings snapped, and the mask fell off. Thorn is free, and is coming with you!', dur: 8.8,
    init: plats(tivoliBackdrop, 'manege', 4), skak: (t) => skak(t, 2.2, 0.5, 1),
    ljud(A, t0) { A.drum('crash', { when: t0 + 2.2, vel: 0.5 }); A.drum('tom', { when: t0 + 3.5, vel: 0.7, rate: 0.8 }); slinga(A, t0 + 4.4, [60, 64, 67, 72, 76], 0.28, 0.65); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.62, fri = t > 2.2, u = del(t, 2.2, 3.2), m = del(t, 2.6, 3.5); tivoliAmbient(b, s.B, W, H, gy, t); if (fri && u < 1) for (let i = 0; i < 5; i++) { f.globalAlpha = 1 - u; for (let j = 0; j < 9; j++) box(f, X - 20 + i * 10 + sin(j + i + t * 8) * 3 * u, -10 + j * 7 + u * u * 80, 1, 6, '#d8c8ff'); f.globalAlpha = 1; }
      g.push(X, gy + 6 + (fri ? 0 : -abs(sin(t * 2)) * 4), 0, lerp(0.84, 0.6, ease(del(t, 2.6, 3.4)))); tagg(g, t, { attack: 0, hurt: fri && t < 2.6 ? 0.7 : 0 }, { tradar: !fri, sprucken: true, mask: t < 2.6 }); g.pop();
      if (m > 0) { const mx = X - 8 + m * 38, my = lerp(gy - 74, gy + 6, m * m); g.push(mx, my, -m * 5); g.begin(); g.ell(0, 0, 8, 9, R('#d8303a'), true); g.poly([[-6, -7], [-14, -18], [-2, -9]], R('#f1e6c8'), 4); g.poly([[5, -7], [13, -18], [1, -9]], R('#f1e6c8'), 3); g.rect(-6, -2, 4, 2, R('#15131f'), 0); g.rect(1, -2, 4, 2, R('#15131f'), 0); g.end(); g.pop(); }
      hjalte(x, W * 0.24, gy + 7, 0.95, { p: t < 2.2 ? 0.2 + (t * 1.6 % 1) * 0.5 : t > 5 ? 0.2 + (t * 1.25 % 1) * 0.5 : null }); fig(g, pip, W * 0.42, gy + 8, t, 1, { sken: t > 4 ? 4 : 3, glad: t > 3.4 }); if (t > 4.4) noter(f, W * 0.45, gy - 34, t, 14, 60, 60);
    } },
  { id: 'borg2', sv: 'Fyra bitar är hemma. Den femte finns i Kejsarborgen, inne i vulkanen.', en: 'Four pieces are home. The fifth is in the Emperor’s castle, inside the volcano.', dur: 8.4,
    init: plats(borgBackdrop, 'aska', 3), skak: (t) => skak(t, 3.6, 1, 1.2),
    ljud(A, t0) { for (let i = 0; i < 14; i++) A.drum(i % 2 ? 'snare' : 'kick', { when: t0 + 0.3 + i * 0.5, vel: 0.4 }); dovt(A, t0, [[3.6, 0.2, 1]]); slinga(A, t0 + 0.4, [45, 52, 57, 60, 57, 52], 0.9, 0.5); },
    draw(x) { const { b, g, f, W, H, gy, t, s } = x, k = lerp(-0.55, 0.12, ease(del(t, 0, 7.5))); borgAmbient(b, s.B, W, H, gy, t); const p = (i, u) => [W * (k + u), gy + 6 + i % 2 * 3 - abs(sin(t * 7 + i)) * 2]; for (const [i, u, r, q, o] of [[0, 0.06, ulv, 0.82, {}], [1, 0.22, alma, 0.82, {}], [2, 0.38, kaja, 0.82, {}]]) fig(g, r, ...p(i, u), t, q, o); { const [a, c] = p(3, 0.55); g.push(a, c, 0, 0.58); tagg(g, t, { attack: 0, hurt: 0 }, { mask: false }); g.pop(); } fig(g, pip, ...p(4, 0.68), t, 0.95, { sken: 4 }); hjalte(x, ...p(5, 0.8), 0.9); } },
  { id: 'borg3', titel: 'Kejsarborgen', titelAt: 3.8, vanster: true, sv: 'Kejsaren väntar i sin stora rustning. Nu spelar hela bandet!', en: 'The Emperor is waiting in his great armour. Now the whole band plays!', dur: 9,
    init: plats(borgBackdrop, 'tron', 3), skak: (t) => max(skak(t, 1.4, 0.9, 1.2), skak(t, 6, 1.1, 2)),
    ljud(A, t0) { A.drum('crash', { when: t0 + 1.4, vel: 0.7 }); A.warm('piano', [33, 40, 45, 48]); A.chord('piano', [33, 40, 45, 48], { when: t0 + 1.4, gain: 0.8 }); dovt(A, t0, [[1.4, 0.22, 1], [3, 0.24, 0.8], [6, 0.18, 1]]); A.drum('crash', { when: t0 + 6, vel: 0.8 }); },
    draw(x) { const { b, g, f, W, H, gy, t, s } = x, a = t > 5.2 && t < 7.2 ? (t - 5.2) / 2 : 0, q = ease(del(t, 0.6, 1.6)); borgAmbient(b, s.B, W, H, gy, t); fig(g, BORGFOES.kejsaren.draw, W * 0.76, gy + 7 + (1 - q) * 70, t, 0.78, { attack: a }); hjalte(x, lerp(-30, W * 0.2, ease(del(t, 1.8, 3.4))), gy + 7 - (t > 1.8 ? steg(t, 3.4) : 0), 0.95, { p: t > 7.2 ? 0.3 + (t * 1.8 % 1) * 0.4 : null }); if (t > 7) noter(f, W * 0.24, gy - 30, t, 10, 60, 24); } },
];

// ---------- Slutfilmen: låten blir hel, och landet vaknar ----------
const spelaMelodin = (A, t0, start, d = 0.56, komp = true) => { A.warm('piano', melodi.map((m) => m[1])); for (const [q, m] of melodi) A.note('piano', m, { when: t0 + start + q * d, gain: 0.5 }); if (komp) { for (const [q, ms] of ackord) A.chord('piano', ms, { when: t0 + start + q * d, gain: 0.34 }); for (let i = 0; i < 9; i++) A.drum(i % 2 ? 'snare' : 'kick', { when: t0 + start + i * d, vel: 0.4 }); } };
const SLUT = [
  { id: 'slut1', sv: 'Kejsarens krona sprack, och den sista biten blev fri.', en: 'The Emperor’s crown cracked, and the last piece was free.', dur: 7.6,
    init: plats(borgBackdrop, 'tron', 3), skak: (t) => (t < 4.4 ? 0.5 + skak(t, 2.4, 1, 1.8) : 0),
    ljud(A, t0) { dovt(A, t0, [[0.2, 0.3], [0.8, 0.28], [1.4, 0.26], [2.4, 0.2, 1]]); A.drum('crash', { when: t0 + 2.4, vel: 0.9 }); slinga(A, t0 + 3.6, [72, 76, 79, 84, 88], 0.3, 0.6); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.66, u = ease(del(t, 2.4, 6)); borgAmbient(b, s.B, W, H, gy, t); g.push(X, gy + 7 + u * 60, u * 0.22, 0.78); BORGFOES.kejsaren.draw(g, t, { attack: 0, hurt: t < 6 ? 0.5 + 0.4 * abs(sin(t * 8)) : 1 }); g.pop();
      for (let i = 0; i < 26; i++) { const v = del(t, 2.4, 4.6), w = hash(i) * PI * 2; if (v > 0 && v < 1) { f.globalAlpha = 1 - v; box(f, X + cos(w) * v * 90, gy - 100 + sin(w) * v * 50 + v * v * 70, 3 + i % 3, 3 + i % 4, i % 3 ? '#f2b632' : '#fff0a0'); f.globalAlpha = 1; } } const q = del(t, 2.4, 2.9); if (q > 0 && q < 1) box(f, 0, 0, W, H, `rgba(255,250,220,${(1 - q) * 0.7})`);
      if (t > 2.6) { const v = ease(del(t, 2.6, 6.4)); lat(g, lerp(X - 20, W * 0.3, v), lerp(gy - 60, gy - 62, v) - sin(v * PI) * 22, 4, t, 1.2); sken(f, lerp(X - 20, W * 0.3, v), lerp(gy - 60, gy - 62, v) - sin(v * PI) * 22, 18, '#ffb060', 0.16); } hjalte(x, W * 0.22, gy + 7, 0.95, { p: t < 2.4 ? 0.2 + (t * 2 % 1) * 0.6 : null });
    } },
  { id: 'slut2', sv: 'Fem bitar blev en låt. Och nu minns Pip allt.', en: 'Five pieces became one song. And now Pip remembers everything.', dur: 8,
    init: plats(sjunkBackdrop, 'strand', 2), ljud(A, t0) { slinga(A, t0 + 0.4, [60, 62, 64, 67, 69], 0.42, 0.6); A.drum('crash', { when: t0 + 3, vel: 0.4 }); spelaMelodin(A, t0, 3.2, 0.5, false); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.5, ihop = ease(del(t, 1.8, 3)); sjunkAmbient(b, s.B, W, H, gy, t); box(b, 0, 0, W, H, `rgba(8,4,30,${0.45 * (1 - del(t, 3, 5))})`); const u = del(t, 3, 4); if (t > 3) { sken(f, X, gy - 22, 30 + sin(t * 4) * 4, '#ffe08a', 0.18); if (u < 1) sken(f, X, gy - 22, 14 + u * 90, '#fff6d0', (1 - u) * 0.7); }
      fig(g, pip, X, gy + 7, t, 1.7, { sken: t > 3 ? 5 : 4, glad: true }); if (ihop < 1) for (let i = 0; i < 5; i++) { const v = i * PI * 0.4 + t * 1.6, r = 46 * (1 - ihop); lat(g, X + cos(v) * r, gy - 34 + sin(v) * r * 0.6, i, t, 1); } if (t > 3.2) noter(f, X + 14, gy - 60, t, 22, 70, 100); hjalte(x, W * 0.18, gy + 7, 0.95);
    } },
  { id: 'slut3', sv: 'Låten gick ut över hela landet. Allt som hade varit tyst började leva.', en: 'The song went out over the whole land. Everything that had been silent came alive.', dur: 9,
    init: (x) => gatan(x), ljud(A, t0) { spelaMelodin(A, t0, 0.3, 0.6); spelaMelodin(A, t0, 5.4, 0.42); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, X = W * 0.34, r = ease(del(t, 0.8, 5)) * (W + 60), qa = s.a.getContext('2d'), qb = s.b.getContext('2d'); cityAmbient(qa, s.dod, s.w, H, gy, t); cityAmbient(qb, s.hel, s.w, H, gy, t); svep(b, s.a, s.b, s.w, H, X, gy - 20, r, [255, 230, 140]);
      const liv = (x0) => clamp((r - abs(x0 - X)) / 26); TRAN.forEach((q, i) => trad(g, q * s.w, gy - 6, 34 + i % 3 * 7, t, liv(q * s.w), i)); blommor(g, s.w, gy, liv, t); hjalte(x, W * 0.26, gy + 7, 0.95, { p: 0.2 + (t * 1.66 % 1) * 0.5 }); fig(g, pip, W * 0.42, gy + 8, t, 1.2, { sken: 5 }); noter(f, X, gy - 34, t, 24, 76, 120);
    } },
  { id: 'slut4', titel: 'Musiken är fri!', titelAt: 1.2, sv: 'Kejsaren är borta. Men du har ett helt band. Spela vidare!', en: 'The Emperor is gone. But you have a whole band. Keep playing!', dur: 11,
    init: (x) => gatan(x), ljud(A, t0) { A.drum('crash', { when: t0 + 0.3, vel: 0.5 }); spelaMelodin(A, t0, 0.3, 0.56); spelaMelodin(A, t0, 5.3, 0.56); A.drum('crash', { when: t0 + 9.8, vel: 0.6 }); },
    draw(x) {
      const { b, g, f, W, H, gy, t, s } = x, p = 0.2 + (t * 1.78 % 1) * 0.5; cityAmbient(b, s.hel, s.w, H, gy, t); TRAN.forEach((q, i) => trad(g, q * s.w, gy - 6, 34 + i % 3 * 7, t, 1, i)); blommor(g, s.w, gy, () => 1, t); VANNERNA(x, t, true, 0.8); { g.push(W * 0.4, gy + 7, 0, 0.58); tagg(g, t, { attack: 0, hurt: 0 }, { mask: false }); g.pop(); } hjalte(x, W * 0.2, gy + 8, 0.95, { p }); fig(g, pip, W * 0.07, gy + 9, t, 1.05, { sken: 5 });
      for (let i = 0; i < 26; i++) { const v = (t * 0.22 + i / 26) % 1; not(f, hash(i, 5) * W + sin(v * 7 + i) * 8, gy - 62 - v * 40, NOTFARG[i % 6], i % 3 === 0, clamp(v * 6) * (1 - v)); }
    } },
];
export const FILMER2 = { sjunkstaden: { scener: SJUNK }, frostriket: { scener: FROST }, rotdjungeln: { scener: ROT }, skuggtivolit: { scener: TIVOLI }, kejsarborgen: { scener: BORG }, slutet: { scener: SLUT } };
