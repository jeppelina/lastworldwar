// Introfilmerna: en kort film när ett barn kommer till en ny värld. Här ligger spelaren och det som scenerna delar.
// Själva scenerna står i film-scener.js. Tre lager i samma upplösning som striden: bakgrunden (en bildpunkt per spelpunkt),
// figurerna (skarpa, tre gånger så fint) och det som svävar framför (noter, gnistor, damm).
//   playFilm(el, film, { hero, voice, A, lang, onDone }) spelar en film och städar bort sig själv.
//     hero: { look, kit, inst } barnets egen figur. voice(id): spelar repliken. A: ljudet (audio.js).
//   En film är en lista av scener: { id, sv, en, dur, titel, vanster (titeln till vänster, så att den inte täcker bossen), init(x), draw(x), ljud(A, t0) }
//     x = { b, g, f, W, H, gy, hz, t, u (0 till 1), s (det init svarade), hero }
import { Sharp } from '../../sharp.js';
import { ramp as R } from '../../pixel.js';
import { drawMusician } from '../stil/scene.js';
import { bay, hash } from './stad.js';

const { sin, cos, PI, max, min, floor, round, sqrt } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u, del = (t, a, b) => clamp((t - a) / (b - a));
export const NOTFARG = ['#ffd84a', '#ff6aa8', '#4ff0ff', '#a8ff5e', '#ff9a3e', '#c08aff'];

// ---------- Det som scenerna delar ----------
export const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x), round(y), max(1, round(w)), max(1, round(h))); };
// En liten not i bildpunkter, med mörk kant så att den syns mot allt. sort 0 = en fjärdedel, 1 = två med balk.
export function not(c, x, y, col, sort = 0, a = 1) {
  x = round(x); y = round(y); c.globalAlpha = a; const d = (o, k) => { c.fillStyle = k; const p = (i, j, w, h) => c.fillRect(x + i - o, y + j - o, w + 2 * o, h + 2 * o); if (sort) { p(0, 5, 3, 2); p(5, 4, 3, 2); p(2, 0, 1, 6); p(7, 0, 1, 5); p(2, 0, 6, 1); } else { p(0, 5, 3, 2); p(2, 0, 1, 6); p(3, 1, 2, 1); } };
  d(1, '#1a1430'); d(0, col); c.globalAlpha = 1;
}
// Blandar två lika stora bilder: b syns inom radien r från (x0, y0), med rastrad kant och en lysande rand.
export function svep(c, a, b, W, H, x0, y0, r, rand = [190, 120, 255]) {
  const A = a.getContext('2d').getImageData(0, 0, W, H), B = b.getContext('2d').getImageData(0, 0, W, H), p = A.data, q = B.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const d = sqrt((x - x0) ** 2 + ((y - y0) * 1.25) ** 2) + (bay(x, y) - 0.5) * 26 - r; if (d < 0) { const e = d > -5; p[i] = e ? rand[0] : q[i]; p[i + 1] = e ? rand[1] : q[i + 1]; p[i + 2] = e ? rand[2] : q[i + 2]; } }
  c.putImageData(A, 0, 0);
}
export const duk = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
// En figur långt bort: ritas i bakgrundens grova upplösning och tonas mot luftens färg.
export function fjarran(c, W, H, draw, col, a) {
  const g = new Sharp(W, H, 1), k = duk(W, H), q = k.getContext('2d'); draw(g); g.paint(q); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = a; q.fillStyle = col; q.fillRect(0, 0, W, H); c.drawImage(k, 0, 0);
}
const STAM = R('#7a5232'), BLAD = ['#4fae4a', '#6cc04a', '#3f9a5a'].map(R), TORR = R('#8a7a5a');
// Ett träd. liv: 1 är grönt och fullt, 0 är bara grenar.
export function trad(g, x, y, h, t, liv, i = 0) {
  const v = sin(t * 1.3 + i * 2) * 0.025 * (0.3 + liv); g.push(x, y, v); g.begin(); g.thick(0, 0, 0, -h * 0.62, 3.4, STAM, 3); g.thick(0, -h * 0.4, -h * 0.2, -h * 0.72, 1.8, STAM, 3); g.thick(0, -h * 0.5, h * 0.2, -h * 0.8, 1.8, STAM, 3); g.thick(0, -h * 0.6, h * 0.02, -h * 0.94, 1.6, STAM, 2); g.end();
  if (liv > 0.06) { const q = sqrt(liv), rp = liv > 0.45 ? BLAD[i % 3] : TORR; g.begin(); for (const [a, b, r] of [[-0.2, -0.66, 0.24], [0.22, -0.7, 0.23], [0, -0.92, 0.27], [0.02, -0.64, 0.22]]) g.ell(a * h, b * h, r * h * q, r * h * 0.86 * q, rp, true); g.end(); } g.pop();
}
// Något som sugs från en punkt till en annan i en båge. u = 0 till 1.
export const bage = (a, b, u, h = 20) => { const e = u * u * (2.2 - 1.2 * u), m = sin(u * PI) * h; return [lerp(a[0], b[0], e) + sin(u * 9 + a[0]) * 3 * (1 - u), lerp(a[1], b[1], e) - m]; };
export function damm(c, x, y, u, col = '#d8c8b0', n = 18, b = 34) { if (u <= 0 || u >= 1) return; c.globalAlpha = 1 - u; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, d = hash(i, 3) * b * sqrt(u) * s, r = 1 + hash(i, 4) * 3 * (1 - u); box(c, x + d, y - hash(i, 5) * 9 * u - r, r * 1.6, r, col); } c.globalAlpha = 1; }
// Barnets figur med fötterna på (x, y). k = storlek.
export function hjalte(x, X, Y, k = 1, o = {}) { const { g, hero, t } = x; g.push(X - 38.5 * k, Y - 61 * k, 0, k); drawMusician(g, hero.look, hero.kit, hero.inst, { t, noShadow: false, ...o }); g.pop(); }
export const skak = (t, a, len, amp) => { const u = del(t, a, a + len); return u <= 0 || u >= 1 ? 0 : amp * (1 - u); };

// ---------- Spelaren ----------
export function playFilm(el, film, o = {}) {
  const root = document.createElement('div'); root.className = 'film'; root.innerHTML = '<div class="duk"><canvas></canvas><canvas></canvas><canvas></canvas></div><h2></h2><p></p><div class="mork"></div><i>▶</i>'; el.append(root);
  const [cb, cg, cf] = root.querySelectorAll('canvas'), b = cb.getContext('2d'), gx = cg.getContext('2d'), f = cf.getContext('2d'), wrap = root.querySelector(".duk"), H = 122, S = 3;
  let W = 0, g = null, n = -1, sc = null, s = null, t0 = 0, last = 0, slut = false, byter = false, raf = 0, fel = 0; const tid = new Set(), sen = (fn, ms) => { const id = setTimeout(() => { tid.delete(id); fn(); }, ms); tid.add(id); };
  const x = { b, f, H, gy: 90, hz: 78, hero: o.hero };
  const matt = () => { const w = root.clientWidth || 1024, h = root.clientHeight || 768, w2 = clamp(round(H * w / h), 140, 260); if (w2 === W) return false; W = x.W = w2; for (const c of [cb, cf]) { c.width = W; c.height = H; } cg.width = W * S; cg.height = H * S; g = x.g = new Sharp(W, H, S); return true; };
  const rita = (t) => {
    x.t = t; x.u = clamp(t / sc.dur); b.setTransform(1, 0, 0, 1, 0, 0); f.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = f.globalAlpha = 1; f.clearRect(0, 0, W, H); g.clear();
    try { sc.draw(x); } catch (e) { if (!fel++) console.error('film', sc.id, e); } g.paint(gx);
    const q = sc.skak ? sc.skak(t) : 0; wrap.style.transform = q > 0.05 ? `translate(${(sin(t * 71) * q).toFixed(2)}%, ${(cos(t * 57) * q).toFixed(2)}%)` : '';
    const h2 = root.querySelector('h2'); if (sc.titel) h2.classList.toggle('on', t > (sc.titelAt || 1.2));
  };
  const visa = (i) => { n = i; sc = film.scener[i]; matt(); x.s = s = sc.init ? sc.init(x) : {}; t0 = performance.now(); root.querySelector('p').textContent = sc[o.lang] || sc.sv; const h2 = root.querySelector('h2'); h2.className = sc.vanster ? 'vanster' : ''; h2.textContent = sc.titel ? (o.titel || sc.titel) : ''; root.querySelector('i').className = ''; if (o.voice) o.voice(sc.id); if (sc.ljud && o.A && o.A.ready()) try { sc.ljud(o.A, o.A.now() + 0.08); } catch (e) { console.warn('filmljud', e); } };
  const stang = () => { if (slut) return; slut = true; cancelAnimationFrame(raf); tid.forEach(clearTimeout); removeEventListener('resize', om); if (o.voice) o.voice(null); if (o.A) o.A.stopAll(); root.remove(); };
  const klar = () => { if (slut) return; stang(); if (o.onDone) o.onDone(); };
  const vidare = () => { if (slut || byter) return; byter = true; root.classList.add('byter'); sen(() => { if (o.A) o.A.stopAll(); if (n >= film.scener.length - 1) return klar(); visa(n + 1); byter = false; root.classList.remove('byter'); }, 320); };
  const om = () => { if (sc && matt()) x.s = sc.init ? sc.init(x) : {}; };
  const loop = (now) => { if (slut) return; raf = requestAnimationFrame(loop); if (now - last < 30) return; last = now; const t = (performance.now() - t0) / 1000; rita(t); if (t > 1.5) root.querySelector('i').className = 'on'; if (t > sc.dur) vidare(); };
  // Ett tryck går vidare, men först när scenen har hunnit visa något: då rusar ingen förbi filmen av misstag.
  root.onclick = () => { if ((performance.now() - t0) / 1000 > 1.5) vidare(); }; addEventListener('resize', om);
  if (o.still) { visa(o.still[0]); rita(o.still[1]); return stang; }                       // en frusen bild, för provsidan
  visa(o.fran || 0); raf = requestAnimationFrame(loop); return stang;
}
