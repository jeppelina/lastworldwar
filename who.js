// Meningsövningarna i värld 5 (v39, K.ex.talk i balance.js). Regeln för fel är densamma som i Gör bilden (picture.js).
//   who_is       "She is happy.": tryck på rätt bild. Första gången he, she, I, we eller they kommer visas de först (INTROS).
//   build_cards  för den som inte läser: meningen står med tomma rutor, och bildkorten säger sitt ord när man trycker på dem.
//   seeIt        den färdiga meningen spelas upp som en liten scen.
import { G, ramp as R } from './pixel.js';
import { H } from './wordart.js';
import { drawHero } from './hero.js';
import { person } from './wordart-winter.js';
import { PEOPLE } from './wordart-volcano.js';
import { pic, artStillURL } from './pics.js';
import { WHOTASKS, INTROS, SEE } from './whotasks.js';
import { tierOf, isDue, apart } from './words.js';
import { K } from './balance.js';

const { sin, cos, abs, PI, TAU, C, fract, floor, part } = H, S = 4;      // S: dukens pixlar per spelpixel, så att fotobilderna blir skarpa
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// ---------- figurerna ----------
const ACT = {      // läge -> [hjältens armar och ben, ansikte, lyft, lutning]
  happy: (p) => [{ handB: [54, 25], handF: [25, 25], bendB: [2, 0], bendF: [-2, 0] }, 'grin joy', abs(sin(p * TAU)) * 3, 0],
  sad: () => [{ handB: [44, 49], handF: [35, 49] }, 'frown sadbrow', 0, 0],
  angry: (p) => [{ handB: [50, 43], handF: [30, 43], bendB: [4, 0], bendF: [-4, 0] }, 'frown', 0, sin(p * TAU * 4) * 0.02],
  tired: (p) => [{ handB: p < 0.6 ? [50, 32] : [48, 49], bendB: p < 0.6 ? [3, 2] : [1, 1], handF: [31, 49], bendF: [-1, 1] }, p < 0.6 ? 'wail shut' : 'frown shut', 0, 0.1],
  jump: (p) => [{ legs: { b: [32, 51, 33, 55, 0.4], f: [44, 50, 43, 54.5, 0.2] }, handB: [53, 27], bendB: [2, -1], handF: [25, 27], bendF: [-2, -1] }, 'grin', 2 + abs(sin(p * PI)) * 12, 0],
  run: (p) => [H.gait(p * TAU * 2, true), 'grin', abs(sin(p * TAU * 2)) * 1.6, 0.12],
  dance: (p) => { const s = sin(p * TAU); return [{ handB: [55, 30 - s * 9], bendB: [2, s], handF: [24, 30 + s * 9], bendF: [-2, -s], legs: s > 0 ? { b: [33, 51, 30, 55, 0.3], f: [42.5, 52, 43, 56.5, 0] } : { b: [35, 52, 34.5, 56.5, 0], f: [46, 51, 49, 55, -0.3] } }, 'grin joy', 0, s * 0.13]; },
  throw: (p) => { const u = p < 0.35 ? 0 : Math.min(1, (p - 0.35) / 0.18); return [{ handB: [36 + u * 24, 14 + u * 16], bendB: [3, -2 + u * 2], handF: [32, 44], bendF: [-2, 1] }, 'grin', 0, -0.12 + u * 0.26]; },
  catch: () => [{ handB: [62, 31], bendB: [1, 2], handF: [60, 38], bendF: [0, 3] }, 'o', 0, 0],
  have: () => [{ handB: [60, 38], bendB: [1, 2], handF: [32, 45], bendF: [-1, 1] }, 'grin', 0, 0],
  like: () => [{ handB: [50, 30], bendB: [3, 2], handF: [32, 45], bendF: [-1, 1] }, 'grin joy', 0, 0],
  want: () => [{ handB: [60, 30], bendB: [1, 1], handF: [32, 45], bendF: [-1, 1] }, 'o', 0, 0],
  idle: () => [{}, 'smile', 0, 0],
};
function body(g, me, id, act, p, x, y, k) {
  const [a, face, dy, ang] = (ACT[act] || ACT.idle)(p), P = PEOPLE[id], kk = k * (P ? P.k : 0.86);
  H.shadow(g, x, y + 1, 9 * kk);
  if (P) person(g, x, y - dy, kk, { ...P, a: { legs: H.standLegs, ...a }, face, ang });
  else { const gear = { ...(me.gear || {}), weapon: null, shield: null, pet: null }; g.push(x, y - dy, ang, kk); g.push(-39.5, -61); drawHero(g, me.look, gear, { noPet: true, noFx: true, noShadow: true, t: p, legs: H.standLegs, ...a }); H.drawFace(g, face, 0, R(me.look.skin)); g.pop(); g.pop(); }
  if (act === 'sad') H.tears(g, x, y, kk, p);
  if (act === 'angry') { g.push(x, y, ang, kk); g.push(-39.5, -61); for (const [hx, hy] of [[40, 19], [41, 20], [42, 20], [43, 21], [50, 19], [49, 20], [48, 20], [47, 21]]) H.hpx(g, hx, hy, C.dark, 0); g.pop(); g.pop();
    for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const u = fract(p * 2 + i / 2); part(g, () => g.ell(x + d * (13 * kk + u * 5), y - 46 * kk - u * 10, 2 + u * 2, 1.6 + u * 1.6, C.white, false, null, 5)); } }
  if (act === 'run') part(g, () => { for (let i = 0; i < 3; i++) g.rect(x - 24 * kk - fract(p * 3 + i / 3) * 6, y - 12 - i * 9, 7, 1.4, C.white, 5); }, true);
  if (act === 'dance') H.note(g, x + 17 * kk, y - 48 * kk - p * 6, p * 0.8);
  if (act === 'throw') { const u = Math.max(0, (p - 0.45) / 0.55); if (p < 0.45) H.ball(g, x - 3 * kk, y - 43 * kk, 4, C.red); else H.ball(g, x + 14 + u * 26, y - 38 * kk - sin(u * PI) * 8 + u * 5, 4, C.red); }
  if (act === 'catch') { const u = Math.min(1, p / 0.62); H.ball(g, x + 46 - u * 24, y - 50 * kk + u * 22 * kk, 4, C.red); }
}
const IMG = new Map();
function image(id) { if (!IMG.has(id)) { const i = new Image(), art = artStillURL(id); i.src = art || `img/${id}.png`; i.art = !!art; IMG.set(id, i); } return IMG.get(id); }
const put = (x, id, cx, cy, size, ang = 0) => { const i = image(id); if (!i.complete || !i.naturalWidth) return; x.save(); x.translate(cx * S, cy * S); x.rotate(ang); x.imageSmoothingEnabled = !i.art; x.drawImage(i, -size * S / 2, -size * S / 2, size * S, size * S); x.restore(); };
const layer = (x, w, h, draw) => { const g = new G(w, h), c = document.createElement('canvas'); c.width = w; c.height = h; draw(g); g.paint(c.getContext('2d')); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, w * S, h * S); };
// Fulla och tomma kärl: samma kärl i båda, bara innehållet skiljer.
const JUICE = R('#ff9a2a'), CUPC = R('#5a8fe0');
const VESSEL = {
  cup: (g, full) => { part(g, () => { g.ell(50, 38, 9, 11, CUPC, false, (dx, dy, d) => d > 0.4 && dx > -0.4, 2); g.poly([[12, 20], [50, 20], [46, 60], [16, 60]], CUPC, 3); g.ell(31, 60, 15, 3, CUPC, false, null, 2); }); part(g, () => g.ell(31, 20, 19, 7, CUPC, false, null, 5)); part(g, () => g.ell(31, 20.5, 16, 5, full ? JUICE : C.dark, false, null, full ? 4 : 1), true); if (full) part(g, () => { g.ell(26, 19, 4, 1.4, C.white, false, null, 5); g.poly([[14, 24], [18, 24], [17, 38], [15, 36]], JUICE, 4); }, true); },
  box: (g, full) => { part(g, () => { g.poly([[8, 30], [56, 30], [52, 22], [12, 22]], C.card, 1); }); if (full) { H.ball(g, 20, 22, 9, C.red); H.ball(g, 44, 21, 9, C.blue); H.ball(g, 32, 15, 10, C.leaf); } part(g, () => { g.poly([[8, 30], [1, 38], [9, 41], [14, 32]], C.card, 4); g.poly([[56, 30], [63, 38], [55, 41], [50, 32]], C.card, 4); g.rect(8, 30, 48, 31, C.card, 3); }); part(g, () => { g.rect(28, 30, 8, 31, C.card, 4); }, true); },
  plate: (g, full) => { H.shadow(g, 32, 58, 28); part(g, () => { g.ell(32, 46, 30, 13, C.plate, 1.2); }); part(g, () => g.ell(32, 45, 20, 8, C.plate, false, null, 2), true); if (full) { part(g, () => { g.ell(21, 39, 11, 8, C.leaf); g.ell(43, 39, 12, 9, C.dog); }); part(g, () => { g.ell(32, 32, 12, 8, C.red, 1.2); g.ell(20, 32, 7, 6, C.sun, 1.2); }); } },
};
// Leran läggs bara på själva saken (source-atop), så att den följer sakens form. Rena saker får gnistor.
const MUD = [[0.3, 0.35, 0.1], [0.62, 0.28, 0.08], [0.45, 0.62, 0.13], [0.72, 0.58, 0.09], [0.25, 0.7, 0.08], [0.55, 0.45, 0.06], [0.8, 0.8, 0.07]];
function mucky(x, id, cx, cy, size) {
  const c = document.createElement('canvas'), n = size * S; c.width = c.height = n; const m = c.getContext('2d'), i = image(id); if (!i.complete || !i.naturalWidth) return;
  m.imageSmoothingEnabled = !i.art; m.drawImage(i, 0, 0, n, n); m.globalCompositeOperation = 'source-atop';
  for (const [u, v, r] of MUD) for (const [col, k, o] of [['#5a3a20', 1, 0], ['#7a5230', 0.72, -0.12]]) { m.fillStyle = col; m.beginPath(); m.ellipse((u + o * r) * n, (v + o * r) * n, r * n * k, r * n * k * 0.85, 0.4, 0, 7); m.arc((u + r) * n, (v + r * 0.5) * n, r * n * k * 0.45, 0, 7); m.fill(); }
  x.drawImage(c, (cx - size / 2) * S, (cy - size / 2) * S);
}
// spec: bildens kod (whotasks.js). p: fas 0..1. Duken får sin storlek här: grupper och bilder med en sak är bredare.
export function paintSpec(cv, spec, p, me) {
  const thing = spec[0] === '@', [who, mode] = (thing ? spec.slice(1) : spec).split(':'), [act, item] = mode.split('='), grp = who === 'we' || who === 'they';
  const w = grp ? (item ? 140 : 112) : item ? 92 : act === 'throw' || act === 'catch' ? 80 : 64, h = grp || !thing ? 70 : 64;
  if (cv.width !== w * S || cv.height !== h * S) { cv.width = w * S; cv.height = h * S; } const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
  if (thing) {
    if (VESSEL[who]) return layer(x, w, h, (g) => VESSEL[who](g, act === 'full'));
    const j = act === 'jump' ? abs(sin(p * PI)) * 15 : act === 'run' ? abs(sin(p * TAU * 2)) * 3 : 0, a = act === 'dance' ? sin(p * TAU) * 0.28 : act === 'run' ? 0.1 * sin(p * TAU * 2) - 0.08 : act === 'sleep' ? 1.35 : 0;
    layer(x, w, h, (g) => { H.shadow(g, 32, 60, act === 'jump' ? 17 - j * 0.5 : 18); if (act === 'run') part(g, () => { for (let i = 0; i < 3; i++) g.rect(2 + fract(p * 3 + i / 3) * 6, 22 + i * 12, 9, 1.6, C.white, 5); }, true); });
    if (act === 'dirty') mucky(x, who, 32, 34, 52); else put(x, who, act === 'run' ? 36 : 32 + (act === 'dance' ? sin(p * TAU) * 4 : 0), (act === 'jump' ? 40 : act === 'sleep' ? 42 : 35) - j, act === 'jump' ? 40 : act === 'clean' ? 50 : 46, a);
    return layer(x, w, h, (g) => { if (act === 'sleep') for (const [zx, zy, zs] of [[40, 15, 2], [50, 5, 3]]) H.zz(g, zx, zy - p * 3, zs, 0); if (act === 'dance') { H.note(g, 6, 14 - p * 5, p * 0.8); H.note(g, 52, 10 - fract(p + 0.5) * 5, fract(p + 0.5) * 0.8); } if (act === 'clean') for (const [sx, sy, o] of [[8, 14, 0], [56, 20, 0.4], [54, 52, 0.7]]) H.star4(g, sx, sy, 3 + abs(sin((p + o) * PI)) * 4); });
  }
  layer(x, w, h, (g) => {
    if (grp) {                                         // we: hjälten står inne i ringen med de andra. they: hjälten står utanför
      const inn = who === 'we', cx = inn ? 48 : 72, rx = inn ? 46 : 34, id = ACT[act] ? act : 'idle';
      part(g, () => { g.ell(cx, 61, rx, 8, C.gold, false, null, 5); g.ell(cx, 61, rx - 2.5, 6, C.grass, false, null, 3); }, true);
      body(g, me, 'boy', item ? 'happy' : id, p, inn ? 22 : 58, 62, 1); body(g, me, 'girl', item ? 'happy' : id, p, inn ? 74 : 86, 62, 1);
      if (inn) body(g, me, 'me', item ? 'happy' : id, p, 48, 64, 1.05); else body(g, me, 'me', 'idle', p, 16, 64, 0.95);
      H.arrow(g, cx, 5 + sin(p * TAU), 1);
    } else { body(g, me, who, act, p, item ? 26 : act === 'throw' || act === 'catch' ? 24 : 32, 65, 0.98); if (who === 'me') H.arrow(g, item ? 26 : act === 'throw' || act === 'catch' ? 24 : 32, 4 + sin(p * TAU), 1); }
    if (item && act !== 'have') {                       // tankebubbla: want = saken med prickar, like = saken med hjärta
      const bx = w - 22, by = 22; part(g, () => { g.ell(bx, by, 21, 18, C.white, false, null, 5); if (act === 'want') { g.ell(bx - 19, by + 17, 3.4, 3, C.white, false, null, 5); g.ell(bx - 24, by + 23, 2, 2, C.white, false, null, 5); } }); if (act === 'like') H.heart(g, bx - 14, by + 21 - abs(sin(p * TAU)) * 2, 1.4);
    }
  });
  if (item) { const bx = w - 22; if (act === 'have') put(x, item, bx, 46, 34); else put(x, item, bx, 22, 27); }
}
// En rörlig bild. Den slutar ritas när den inte längre finns på sidan.
export function live(spec, me) {
  const c = document.createElement('canvas'), slow = /sad|tired|sleep/.test(spec) ? 1.9 : 1.15; let seen = 0, n = 0;
  const go = () => { if (!c.isConnected && (seen || n++ > 40)) return clearInterval(tm); if (c.isConnected) seen = 1; paintSpec(c, spec, (performance.now() / 1000 / slow) % 1, me); }, tm = setInterval(go, 95); go(); return c;
}
export const ME = { look: { skin: '#e9b48c', hair: '#6b4426', style: 'short' }, gear: {} };

// ---------- urvalet ----------
const recent = [];
export const whoReady = (q, s) => !!q.book[s.from] && s.uses.every((id) => q.byId[id] && q.book[id]);
export function whoTask(q) {
  const used = q.whoSeen || (q.whoSeen = {}), list = WHOTASKS.filter((s) => whoReady(q, s)); if (!list.length) return null;
  const rate = (s) => (used[s.id] || 0) * 20 + (recent.includes(s.id) ? 6 : 0) - (q.node.talk && !q.node.isle && s.stop === q.node.n ? 5 : 0) - (q.lights ? q.own.filter((i) => s.uses.includes(i.id) && q.dark(i.id)).length * 6 : 0) + Math.random() * 3 - s.uses.reduce((n, id) => n + (isDue(q.book[id], q.day) ? 1.5 : 0) + Math.max(0, 3 - tierOf(q.book[id])), 0) / s.uses.length;
  const s = list.map((s) => ({ s, v: rate(s) })).sort((a, b) => a.v - b.v)[0].s; used[s.id] = (used[s.id] || 0) + 1; recent.push(s.id); if (recent.length > 12) recent.shift();
  const silent = q.reading && !q.less && s.uses.every((id) => tierOf(q.book[id]) >= 2) && Math.random() < K.ex.pics.silent;
  return { sentence: { ...s, audio: 's/' + s.id }, type: 'who_is', silent };
}
// Meningar för bildkorten: rutorna är innehållsorden som har bild och är mötta. slots: [bricka, ord eller null].
export function cardSlots(q, s) {
  const by = q._en || (q._en = new Map(q.items.filter((i) => i.pic && !i.noDrill && i.pos !== 'phrase').map((i) => [String(i.en).toLowerCase(), i]))), ODD = { buses: 'bus', candies: 'candy' };
  const side = /\bon the (left|right)\b/i.test(s.en);      // "on the left": bilden av on (saken på bordet) skulle lura
  return s.tiles.map((t) => { const l = t.toLowerCase(); if (side && l === 'on') return [t, null]; const it = by.get(l) || by.get(ODD[l]) || by.get(l.replace(/s$/, '')); return [t, it && q.book[it.id] ? it : null]; });
}
export function cardTask(q) {
  const list = (q.cardSents || []).filter((s) => { const n = cardSlots(q, s).filter((x) => x[1]).length; return n >= 1 && (n >= 2 || s.tiles.length <= 4); });
  const rest = list.filter((s) => !(q.cardSeen || (q.cardSeen = [])).includes(s.id)), pool = rest.length ? rest : list; if (!pool.length) return null;
  const s = shuffle(pool)[0]; q.cardSeen.push(s.id); return { sentence: s, type: 'build_cards' };
}

// ---------- ritningen ----------
export function renderWho(q, { task, quizEl, frame, P, en, slow, finish, locked }, slip) {
  const s = task.sentence, me = q.me || ME, soft = s.soft && (!q.reading || q.young); task.shown = 1 + s.no.length;
  frame('<div class="qwho"></div>'); const box = quizEl.querySelector('.qwho');
  const cards = (specs) => { box.innerHTML = ''; return specs.map((k) => { const b = document.createElement('button'); b.className = 'qwho-c'; b.dataset.k = k; b.append(live(k, me)); box.append(b); return b; }); };
  const ask = () => {
    let busy = false, wrong = 0; const cs = cards(shuffle([s.ok, ...s.no]));
    for (const b of cs) b.onclick = () => {
      if (busy || locked() || b.classList.contains('no')) return;
      if (b.dataset.k === s.ok) { b.classList.add('ok'); cs.forEach((x) => x !== b && x.classList.add('no')); P(en); return finish(true); }
      busy = true; wrong++; b.classList.add('bad'); let show = wrong >= 2; if (soft) { task.slips = (task.slips || 0) + 1; if (q.sfx) q.sfx('wrong'); P(slow); } else show = slip();
      setTimeout(() => { busy = false; b.classList.remove('bad'); b.classList.add('no'); if (show) cs.forEach((x) => x.dataset.k === s.ok && x.classList.add('hint')); }, 480);
    };
    q._auto = () => cs.find((b) => b.dataset.k === s.ok).click();
    if (!task.silent) P(en);
  };
  const I = s.who && INTROS[s.who], key = `who-demo:${q.who || ''}:${s.who === 'they' ? 'we' : s.who}`; let seen = !I; try { seen = seen || !!localStorage.getItem(key); } catch (e) { seen = true; }
  if (seen) return ask();
  try { localStorage.setItem(key, 1); } catch (e) { /* utan lagring visas den igen */ }
  const cs = cards(I.cast), w = q.introText; let on = true; q._auto = () => { on = false; ask(); q._auto(); };
  (async () => { for (const l of I.lines) { if (!on || !box.isConnected) return; if (w) w(l); cs.forEach((b) => { b.classList.toggle('lit', b.dataset.k === l.look); b.classList.toggle('dim', b.dataset.k !== l.look); });
    await Promise.race([Promise.resolve(P(`audio/s/${l.id}.mp3`)), new Promise((r) => setTimeout(r, 3500))]); await new Promise((r) => setTimeout(r, 700)); }
    if (on && box.isConnected) { if (w) w(s); ask(); } })();
}

export function renderCards(q, { task, quizEl, wordEl, frame, P, en, finish, locked }, slip) {
  const s = task.sentence, sl = cardSlots(q, s), need = sl.filter((x) => x[1]).map((x) => x[1]);
  wordEl.className = 'word'; wordEl.innerHTML = '🔊 ?';
  const foils = shuffle(q.reach.filter((i) => i.pic && q.book[i.id] && i.pos !== 'phrase' && !need.includes(i) && need.every((n) => apart(i, n) && i.sv !== n.sv) && need.some((n) => n.pos === i.pos || n.cat === i.cat))).slice(0, need.length > 2 ? 1 : 2); task.shown = need.length + foils.length;
  frame(`<div class="qcards"><div class="qline">${sl.map(([t, it]) => (it ? '<i class="slot"></i>' : `<span>${esc(t)}</span>`)).join('')}</div><div class="qhandrow"></div></div>`);
  const slots = [...quizEl.querySelectorAll('.slot')], row = quizEl.querySelector('.qhandrow'); let at = 0;
  const upd = () => slots.forEach((e, i) => e.classList.toggle('now', i === at)); upd();
  for (const it of shuffle([...need, ...foils])) {
    const b = document.createElement('button'); b.className = 'qcard'; b.dataset.id = it.id; b.setAttribute('aria-label', it.en); b.innerHTML = pic(it);
    b.onclick = () => { if (locked() || b.disabled) return;
      if (it === need[at]) { slots[at].innerHTML = `${pic(it)}<b>${esc(it.en)}</b>`; slots[at].classList.add('ok'); b.disabled = true; row.querySelectorAll('.hint').forEach((x) => x.classList.remove('hint')); at++; upd(); if (at === need.length) { P(en); finish(true); } else P(`audio/${it.audio}.mp3`); return; }
      b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); const show = slip(); if (task.slips !== 1 && task.slips !== 3) P(`audio/${it.audio}.mp3`); if (show) { const n = [...row.children].find((x) => !x.disabled && x.dataset.id === need[at].id); if (n) n.classList.add('hint'); } };
    row.append(b);
  }
  q._auto = () => { const n = [...row.children].find((x) => !x.disabled && need[at] && x.dataset.id === need[at].id); if (n) n.click(); };
  P(en);
}
// Den färdiga meningen som scen, över frågepanelen, tills nästa fråga ritas.
export function seeIt(q, id, quizEl) { if (!SEE[id] || typeof document === 'undefined') return; const d = document.createElement('div'); d.className = 'qsee'; d.append(live(SEE[id], q.me || ME)); quizEl.append(d); }
