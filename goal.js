// Målet i varje värld, tydligt för barnen (2026-12-26). Ord blir Iron, Steel och Gold. Stjärnorna och kraven räknar samma sak:
//   ★ hälften av banans ord Iron, ★★ hälften Steel, ★★★ nästan alla Steel.  Milstolpe: en stjärna på varje bana före.  Boss: Steel-ord.
//   bar(el, g, tap)    den fasta mätaren nederst på kartan (och överst i boken): det närmaste målet
//   openGoal(el, g, o) sidan bakom mätaren: bossen, kraven och varje bana med sina ord
//   growBar(g, from, r) mätaren på resultatskärmen, som växer från läget före striden.  matBar(m) = banans ord efter material
// Modulen har inga regler. g kommer från goalOf i main.js:
//   { k, name, foe, open, mile, reqs: [{ kind: 'star' | 'strong' (Steel) | 'gold' | 'quest', world, have, need, ok, no }], world, worldName,
//     stops: [{ i, no, name, done, locked, best, miss, stars, mats, next, n, words: [{ it, tier 0-3, met }] }] }
import { G } from './pixel.js';
import { ROSTER } from './enemies.js';
import { pic } from './pics.js';
import { newSphinxLit, drawSphinx, sit } from './boss/sphinx-fig.js';
import { newWitchLit, drawWitch, brew } from './boss/witch-fig.js';
import { newGiantLit, drawGiant, stand } from './boss/giant-fig.js';
import { newLit, drawMech, idlePose } from './boss/mech.js';
import { newKingLit, drawKing, chat, LIGHT as KING_L } from './boss/king-fig.js';
import { newShadowLit, drawShadow, loom, halo as shadowHalo, LIGHT as SHADOW_L } from './boss/shadow-fig.js';
import { glow } from './boss/arena.js';
import { LIGHT as SPHINX_L } from './boss/sphinx-layer.js';
import { LIGHT as WITCH_L } from './boss/witch-layer.js';
import { LIGHT as GIANT_L } from './boss/giant-layer.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FACE = new Map();
// Bossarna med ljussatt figur (boss/*-fig.js): samma figur som i striden. Övriga ritas med sin punktbild ur enemies.js.
const HD = {
  gatfull: [newSphinxLit, drawSphinx, sit, SPHINX_L], blubb: [newWitchLit, drawWitch, brew, WITCH_L], frostina: [newGiantLit, drawGiant, stand, GIANT_L], askar: [newKingLit, drawKing, chat, KING_L], kejsarskugga: [newShadowLit, drawShadow, loom, SHADOW_L, (c, at) => { for (let i = 0; i < 2; i++) shadowHalo(c, at, 1, {}, 1, 0, glow); }],
  stomper: [newLit, drawMech, idlePose, { amb: [0.3, 0.26, 0.36], dirs: [{ d: [-0.7, -0.5, 0.6], c: [0.95, 0.75, 0.6] }, { d: [0.8, -0.4, 0.15], c: [0.5, 0.45, 1.1], rim: true }] }],
};
// Ansiktets ruta i bilden: mitten (andel av bredd och höjd) och sidan (andel av höjden).
const CROP = { glomsk: [0.42, 0.24, 0.34], gatfull: [0.44, 0.23, 0.42], blubb: [0.5, 0.36, 0.34], frostina: [0.36, 0.33, 0.4], stomper: [0.2, 0.22, 0.4], askar: [0.42, 0.27, 0.4], kejsarskugga: [0.43, 0.22, 0.44] };
function figure(id) {
  const d = ROSTER.find((e) => e.id === id); if (!d) return null;
  let c = document.createElement('canvas');
  if (HD[id]) { const [mk, draw, pose, light, shine] = HD[id], L = mk(620, 520); L.push(310, 505, 0, 1); const at = draw(L, 1.6, pose(1.6)); L.pop(); c.width = 620; c.height = 520; c.getContext('2d').drawImage(L.shade({ pts: [], ...light }), 0, 0); if (shine) { const g = c.getContext('2d'); g.globalCompositeOperation = 'source-atop'; shine(g, at); g.globalCompositeOperation = 'source-over'; } }      // shine: skenet från ögonen, bara på figuren
  else { const W = Math.ceil(d.w * 1.6), H = Math.ceil(d.h * 1.3), g = new G(W, H); g.push(Math.round(W / 2), H - 4, 0, 1); d.draw(g, 0.6, { attack: 0, hurt: 0 }); g.pop(); c.width = W; c.height = H; g.paint(c.getContext('2d')); }
  const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;      // klipp bort tomrummet
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); return o;
}
// Hela bossen (face = false) eller bara ansiktet som bild. Räknas en gång. Sover bossen visas den mörk (CSS .zz).
export function foeURL(id, face = false) {
  const key = id + (face ? ':f' : ''); if (FACE.has(key)) return FACE.get(key);
  let url = '';
  try {
    const f = figure(id); if (f) { url = f.toDataURL('image/png'); FACE.set(id, url);
      const [cx, cy, k] = CROP[id] || [0.5, 0.25, 0.5], s = f.height * k, o = document.createElement('canvas'); o.width = o.height = 96; o.getContext('2d').drawImage(f, f.width * cx - s / 2, f.height * cy - s / 2, s, s, 0, 0, 96, 96); FACE.set(id + ':f', o.toDataURL('image/png')); url = FACE.get(key); }
  } catch (e) { console.error('goal', id, e); }
  return url;
}
const pct = (r) => Math.min(100, Math.round(100 * r.have / Math.max(1, r.need)));
// Materialen har samma färger och namn som i ordboken (words.js TIERS). Allt från Gold och uppåt räknas som Gold här.
const MAT = [['Wood', '#a9743f'], ['Iron', '#8793a3'], ['Steel', '#e4edf6'], ['Gold', '#f2b632']];
const chip = (m) => `<u class="gchip" style="background:${MAT[m][1]}"></u>`;
const ICON = { strong: chip(2), gold: chip(3), quest: '🔎', star: '⭐', free: '✨' };
const LABEL = { strong: 'Steel words', gold: 'Gold words', quest: 'lost things', star: 'stars', free: 'free words' };
// The Broken Islands: en ö räknar fria ord i stället för material. st = { n, free, full } (isles.js state).
export const freeBar = (st) => `<div class="gmats gfree"><i style="flex:${Math.max(0.001, st.free)};background:#8ff0ff">${st.free ? st.free + ' free' : ''}</i>${st.free < st.n ? `<i class="sh" style="flex:${st.n - st.free}">${st.n - st.free}</i>` : ''}</div>`;
// Banans ord som en stapel i materialens färger.
export const matBar = (m) => `<div class="gmats">${m.map((x, j) => (x ? `<i style="flex:${x};background:${MAT[j][1]}">${x}${x / m.reduce((a, b) => a + b, 0) < 0.2 ? '' : ' ' + MAT[j][0]}</i>` : '')).reverse().join('')}</div>`;
const stars = (n) => `<span class="gst">${[0, 1, 2].map((s) => `<b class="${s < n ? 'on' : ''}">★</b>`).join('')}</span>`;
// Kravet som ska synas i den fasta mätaren: det första som inte är uppfyllt.
export const mainReq = (g) => g.reqs.find((r) => !r.ok) || g.reqs[0];
const bigBar = (r, from) => `<div class="gbar ${r.ok ? 'full' : ''}"><i style="width:${from == null ? pct(r) : pct({ ...r, have: from })}%" data-to="${pct(r)}"></i><b>${ICON[r.kind]} ${Math.min(r.have, r.need)} / ${r.need}</b></div>`;

export function bar(el, g, onTap) {
  el.hidden = !g; if (!g) return;
  const r = mainReq(g), html = (r.kind === 'star' ? `<span class="glock">🔒<small>${r.no}</small></span>` : `<img class="gfoe ${g.open ? '' : 'zz'}" src="${foeURL(g.foe, true)}" alt="">`) + (g.open ? '<div class="gbar full"><i style="width:100%"></i><b>The boss is awake!</b></div>' : bigBar(r)) + '<em>▶</em>';
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
  el.onclick = onTap; el.classList.toggle('open', g.open);
}

export function growBar(g, from, r) {
  const up = r.have - from, one = up === 1, star = r.kind === 'star';
  const say = r.ok ? (star ? `Level ${r.no} is open!` : g.open ? 'The boss is awake!' : 'Done!') : up > 0 ? (star ? `+${up} level with a star!` : r.kind === 'quest' ? 'You found a lost thing!' : r.kind === 'free' ? `+${up} free ${one ? 'word' : 'words'}!` : `+${up} ${r.kind === 'gold' ? 'Gold' : 'Steel'} ${one ? 'word' : 'words'}!`)
    : star ? `Stars open level ${r.no}` : r.kind === 'quest' ? 'Find the lost things' : r.kind === 'free' ? 'Free words wake the boss' : `${LABEL[r.kind]} wake the boss`;
  return `<div class="ggrow">${star ? `<span class="glock">${r.ok ? '🔓' : '🔒'}<small>${r.no}</small></span>` : `<img class="gfoe ${g.open ? '' : 'zz'}" src="${foeURL(g.foe, true)}" alt="">`}${bigBar(r, Math.min(from, r.have))}<span>${say}</span></div>`;
}
export const runGrow = (root) => setTimeout(() => root.querySelectorAll('.gbar i[data-to]').forEach((i) => (i.style.width = i.dataset.to + '%')), 500);

// o: { play, sv(bool: svensk hjälptext), onStop(world, i), onGym(world), onBoss(), onQuest(), onClose() }
export function openGoal(el, g, o) {
  const tile = (w) => `<button class="gw ${w.lit == null ? 'm' + w.tier : 'isle l' + w.lit} ${w.met ? '' : 'new'}" data-w="${esc(w.it.id)}" aria-label="${esc(w.it.en)}"><span>${!w.met ? '?' : w.it.pic ? pic(w.it) : `<small>${esc(w.it.en)}</small>`}</span>${w.lit == null ? '' : `<em>${[0, 1, 2].map((j) => `<i class="${j < w.lit ? 'on' : ''}"></i>`).join('')}</em>`}</button>`;
  const stop = (s) => `<div class="gstop ${s.locked ? 'locked' : ''} ${s.best ? 'best' : ''} ${s.miss ? 'miss' : ''}"><div class="ghead"><b>${s.no}</b><span>${esc(s.name)}</span><em>${s.locked ? '🔒' : s.done ? stars(s.stars) : ''}</em></div>` +
    (s.locked ? '' : `<div class="gwords">${s.n ? (s.free ? freeBar(s.free) : matBar(s.mats)) : ''}${s.words.map(tile).join('')}${s.n && s.done ? `<p>${s.next}</p>` : ''}</div><button class="btn ${s.best ? 'big' : 'alt'} ggo" data-i="${s.i}">${s.best ? 'Practice here!' : s.done ? 'Practice' : 'Play'}</button>`) + '</div>';
  const extra = g.reqs.length > 1 ? `<div class="greqs">${g.reqs.map((r) => `<div class="${r.ok ? 'ok' : ''}"><span>${r.kind === 'star' ? `Open level ${r.no}: a star on every level before it` : r.kind === 'quest' ? 'Wake the boss: lost things' : r.kind === 'free' ? 'Wake the boss: free words' : `Wake the boss: ${LABEL[r.kind]} from world ${r.world + 1}`}</span>${r.ok ? '<b>✔</b>' : bigBar(r)}</div>`).join('')}</div>` : bigBar(g.reqs[0]);
  const need = mainReq(g), left = Math.max(0, need.need - need.have);
  el.hidden = false;
  el.innerHTML = `<div class="gbox"><button class="qx" aria-label="Close">✕</button><div class="gleft"><img class="gfoe big ${g.open ? '' : 'zz'}" src="${foeURL(g.foe)}" alt=""><h2>${esc(g.name)}</h2>${extra}
    <p>${g.open ? 'The boss is awake!' : need.kind === 'star' ? `<b>${left} more</b> ${left === 1 ? 'level needs' : 'levels need'} a star.` : need.kind === 'quest' ? 'Find the lost things to wake the boss.' : `<b>${left} more</b> ${LABEL[need.kind]} to wake the boss.`}</p>${o.sv && !g.open && need.kind !== 'quest' ? '<p class="sv">' + (g.isle ? 'Svara rätt två gånger på ett ord, så blir det fritt.' : 'Svara rätt på orden, så går de från Wood till Iron och Steel.') + '</p>' : ''}
    <div class="gkey">${g.isle ? `<span>${stars(1)} half free</span><span>${stars(2)} all free</span><span>${stars(3)} all ✨✨✨</span>` : `<span>${stars(1)} half ${chip(1)} Iron</span><span>${stars(2)} half ${chip(2)} Steel</span><span>${stars(3)} almost all ${chip(2)} Steel</span>`}</div>
    <div class="gacts"><button class="btn alt gsay" aria-label="Listen">🔊</button>${g.open ? '<button class="btn big gboss">Go to the boss ▶</button>' : (need.kind === 'quest' && g.quest ? '<button class="btn gquest">Lost things</button>' : '') + (g.reqs.some((r) => !r.ok && !['quest', 'free'].includes(r.kind) && !g.isle) ? '<button class="btn ggym">Word Gym</button>' : '')}</div></div>
    <div class="gstops"><h3>${esc(g.worldName)}</h3>${g.stops.map(stop).join('')}</div></div>`;
  const by = Object.fromEntries(g.stops.flatMap((s) => s.words).map((w) => [w.it.id, w])), q = (s) => el.querySelector(s), shut = () => { el.hidden = true; el.innerHTML = ''; };
  q('.qx').onclick = () => { shut(); if (o.onClose) o.onClose(); };
  q('.gsay').onclick = () => o.play(g.open ? 'audio/goal-open.mp3' : need.kind === 'star' ? 'audio/goal-gate.mp3' : need.kind === 'free' ? 'audio/goal-free.mp3' : 'audio/goal-how.mp3');
  el.querySelectorAll('.gw').forEach((b) => (b.onclick = () => { const w = by[b.dataset.w]; if (w && w.met) o.play(`audio/${w.it.audio}.mp3`); }));
  el.querySelectorAll('.ggo').forEach((b) => (b.onclick = () => { shut(); o.onStop(g.world, +b.dataset.i); }));
  if (q('.ggym')) q('.ggym').onclick = () => { shut(); o.onGym(g.world); };
  if (q('.gquest')) q('.gquest').onclick = () => { shut(); o.onQuest(); };
  if (q('.gboss')) q('.gboss').onclick = () => { shut(); o.onBoss(); };
  const best = q('.gstop.best'); if (best) { const box = q('.gstops'); box.scrollTop = Math.max(0, best.offsetTop - box.offsetTop - 60); }
}
