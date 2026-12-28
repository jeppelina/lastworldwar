// Två övningar där barnet visar vad en mening betyder (v38, K.ex.pics i balance.js). Meningarna står i pictasks.js.
//   make_picture  "Two dogs and a cat.": tryck in rätt saker i ringen och sedan på ✔. Det som är fel hoppar tillbaka.
//   place_it      "The cat is under the table.": tryck på rätt plats i rummet (room.js).
//   the_order     beställningen i Cloud Castle (ask.js): samma mekanik som Gör bilden, med en gäst och en bricka.
// Meningen står skriven och orden lyses upp när rösten säger dem. Felen räknas som i meningsbygget: det första är gratis,
// sedan slår fienden (quiz.onSlip), och efter två fel visas svaret. En mening utan fel ger orden poäng (quiz.js, credit).
import { PICTASKS, COLORS } from './pictasks.js';
import { tierOf, isDue } from './words.js';
import { pic, artStillURL } from './pics.js';
import { K } from './balance.js';
import { renderWho, renderCards, live, ME } from './who.js';
import { renderAnswer, renderPath } from './ask.js';

const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const CAN = ['red', 'green', 'blue', 'yellow'];      // reservfärger som alltid får stå bland felalternativen
const split = (key) => key.split(':');

// ----- urvalet -----
export const picReady = (q, s) => (!s.from || !!q.book[s.from]) && s.uses.every((id) => q.byId[id] && !q.byId[id].noDrill && q.book[id]);
// Väljer mening: helst med banans egna ord, svaga ord och ord som vill repeteras, och inte en som redan har kommit i striden.
// recent: de senaste meningarna, även från tidigare strider sedan spelet startade. De får vila så länge det finns andra.
const recent = [], REST = 14;
export function picTask(q, only = null) {
  const used = q.picSeen || (q.picSeen = {}), own = new Set(q.own.map((i) => i.id));
  const list = PICTASKS.filter((s) => (!only || (only === 'place_it') === !!s.spot) && picReady(q, s)); if (!list.length) return null;
  const rate = (s) => (used[s.id] || 0) * 20 + (recent.includes(s.id) ? 6 : 0) - (s.stop && q.node.talk && !q.node.isle && s.stop === q.node.n ? 5 : 0) - (q.lights ? q.own.filter((i) => s.uses.includes(i.id) && q.dark(i.id)).length * 6 : 0) + Math.random() * 3 - s.uses.reduce((n, id) => n + (own.has(id) ? 3 : 0) + (isDue(q.book[id], q.day) ? 1.5 : 0) + Math.max(0, 3 - tierOf(q.book[id])), 0) / s.uses.length;
  for (const { s } of list.map((s) => ({ s, v: rate(s) })).sort((a, b) => a.v - b.v)) {
    const t = { sentence: { ...s, audio: 's/' + s.id }, type: s.spot ? 'place_it' : 'make_picture' };
    if (!s.spot) { t.field = fieldFor(q, s); if (!t.field) continue; }
    // Läsaren får ibland läsa själv: orden är starka, och rösten kommer först när barnet trycker på högtalaren.
    t.silent = q.reading && !q.less && s.uses.every((id) => tierOf(q.book[id]) >= 2) && Math.random() < K.ex.pics.silent;
    used[s.id] = (used[s.id] || 0) + 1; recent.push(s.id); if (recent.length > REST) recent.shift(); return t;
  }
  return null;
}
// Sakerna på planen: de rätta, några för många av det som ska räknas, och saker som inte ska med.
export function fieldFor(q, s) {
  const keys = Object.keys(s.want), out = keys.flatMap((k) => Array(s.want[k]).fill(k)), bases = keys.map((k) => split(k)[0]), mods = keys.map((k) => split(k)[1]);
  for (const k of keys) if (s.want[k] > 1 || s.uses.includes('one')) out.push(k);
  if (keys.length === 1) out.push(keys[0]);
  if (mods.some((m) => COLORS.includes(m))) {      // bollar: andra färger som barnet har mött, annars grundfärgerna
    const other = shuffle([...new Set([...COLORS.filter((c) => q.book[c]), ...CAN])].filter((c) => !mods.includes(c)));
    return shuffle([...out, ...other.slice(0, 3).map((c) => 'ball:' + c)]);
  }
  if (mods.some(Boolean)) {                         // stor och liten: samma saker i den andra storleken, och en främmande sak i båda
    const flip = (m) => (m === 'big' ? 'small' : 'big'); for (const k of keys) { const [b, m] = split(k); if (!out.includes(`${b}:${flip(m)}`)) out.push(`${b}:${flip(m)}`); }
    const o = others(q, bases, 1)[0]; if (o) out.push(o + ':big', o + ':small'); return shuffle(out);
  }
  const o = others(q, bases, out.length > 5 ? 2 : 3); return o.length < 2 ? null : shuffle([...out, ...o]);
}
const others = (q, bases, n) => { const mine = bases.map((b) => q.byId[b]).filter(Boolean), no = (a, b) => (a.avoid || []).includes(b.id) || (b.avoid || []).includes(a.id); return shuffle(q.countables().filter((i) => !bases.includes(i.id) && !mine.some((m) => no(m, i)))).slice(0, n).map((i) => i.id); };

// ----- ritningen -----
const HEX = { red: '#e04a3c', green: '#2fae62', blue: '#3f74e0', yellow: '#ffc93a', black: '#3a3a46', white: '#ffffff', orange: '#ff8a1f', pink: '#ff8ac0', purple: '#8a4ad8', brown: '#8a5a2b' }, BALLS = {};
function ball(c) {      // en enfärgad boll, så att randen inte lurar när färgen är vit
  if (!BALLS[c]) { const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = 96; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fillStyle = HEX[c]; g.fill(); g.save(); g.clip(); g.fillStyle = '#0003'; g.beginPath(); g.arc(48, 48, 60, 0, 7); g.arc(34, 32, 52, 0, 7, true); g.fill(); g.fillStyle = '#fffb'; g.beginPath(); g.ellipse(33, 28, 11, 7, -0.6, 0, 7); g.fill(); g.restore(); g.lineWidth = 5; g.strokeStyle = '#1d1b2e'; g.stroke(); BALLS[c] = cv.toDataURL(); }
  return `<img class="pimg" src="${BALLS[c]}" alt="" draggable="false">`;
}
const img = (q, key) => { const [b, m] = split(key); if (HEX[m]) return ball(m); const s = artStillURL(b); return s ? `<img class="pimg" src="${s}" alt="" draggable="false">` : pic(q.byId[b]); };
const name = (q, key) => { const [b, m] = split(key), en = b === 'ball' ? 'ball' : q.byId[b].en; return m ? m + ' ' + en : en; };

// Meningen i ordrutan. main.js talar om när ett klipp börjar (händelsen 'voice' med adress och längd), och ordens tid
// uppskattas ur deras längd.
let stopText = null;
function text(wordEl, s, silent) {
  if (stopText) stopText();
  wordEl.className = 'word long qpt'; wordEl.innerHTML = `${silent ? '<em>📖</em>' : ''}${s.en.split(' ').map((w) => `<span>${esc(w)}</span>`).join(' ')}`;
  const ws = [...wordEl.querySelectorAll('span')], len = ws.map((w) => w.textContent.length + 2), sum = len.reduce((a, b) => a + b, 0); let tm = 0;
  const clear = () => { clearInterval(tm); ws.forEach((w) => w.classList.remove('now')); };
  const on = (e) => { const { url, dur } = e.detail; if (!url.includes(`/${s.id}.`)) return; clear(); const t0 = performance.now();
    tm = setInterval(() => { const u = (performance.now() - t0) / 1000 - 0.08, x = (u / Math.max(0.2, dur - 0.35)) * sum; if (u > dur || !wordEl.contains(ws[0])) return clear(); let at = 0; ws.forEach((w, i) => { w.classList.toggle('now', x >= at && x < at + len[i]); at += len[i]; }); }, 50); };
  window.addEventListener('voice', on); stopText = () => { clear(); window.removeEventListener('voice', on); stopText = null; };
}

// c: { task, quizEl, wordEl, frame, P, en, slow, finish, locked() } från quiz.js
export function renderPicture(q, c) {
  const { task, quizEl, wordEl, P } = c, s = task.sentence; text(wordEl, s, task.silent);
  // Ett fel: samma regel som i meningsbygget. Returnerar true när svaret ska visas.
  const slip = (quiet) => { task.slips = (task.slips || 0) + 1; if (q.sfx) q.sfx('wrong'); if (q.onSlip) q.onSlip(task); if (!quiet && (task.slips === 1 || task.slips === 3)) P(c.slow); return task.slips >= 2; };
  q.introText = (l) => text(wordEl, l, false);
  if (task.type === 'build_cards') return renderCards(q, c, slip);      // meningen skrivs i rutorna, inte i ordrutan
  if (task.type === 'cloud_path') return renderPath(q, c, slip, (el, l) => text(el, l, false));
  if (task.type === 'answer_it') { renderAnswer(q, c, slip); return task.speak ? task.speak() : P(c.en); }
  (task.type === 'who_is' ? renderWho : task.type === 'place_it' ? place : make)(q, c, slip);
  const again = quizEl.querySelector('.again'), play = again.onclick;
  if (task.silent) { again.classList.add('tapme'); again.onclick = () => { again.classList.remove('tapme'); task.heard = true; play(); }; } else if (task.type !== 'who_is') P(c.en);      // Vem är det? spelar själv, efter sin första visning
}

function make(q, { task, quizEl, frame, P, en, finish, locked }, slip) {
  const s = task.sentence; task.shown = task.field.length;
  frame(`<div class="qmake${s.who && task.type === 'the_order' ? ' order"><div class="qguest"></div>' : '">'}` + '<div class="qfield"></div><div class="qring"></div><button class="qdone" disabled aria-label="Done">✔</button></div>');
  const F = quizEl.querySelector('.qfield'), Q = quizEl.querySelector('.qring'), go = quizEl.querySelector('.qdone'), guest = quizEl.querySelector('.qguest'); let busy = false;
  const greet = (mode) => { if (guest) guest.replaceChildren(live(`${s.who}:${mode}`, q.me || ME)); }; greet('idle');
  const fit = (el, n) => { const w = el.clientWidth - 14, h = el.clientHeight - 14; let t = 38; for (let k = 1; k <= n; k++) t = Math.max(t, Math.min(w / k - 6, h / Math.ceil(n / k) - 6)); return t; };
  const need = Object.values(s.want).reduce((a, b) => a + b, 0), t = Math.floor(Math.min(96, fit(F, task.field.length), fit(Q, Math.max(4, need + 1)))); F.style.setProperty('--t', t + 'px'); Q.style.setProperty('--t', t + 'px');
  const upd = () => { go.disabled = !Q.children.length; }, hop = (b) => { if (busy || locked()) return; b.classList.remove('nudge'); (b.parentNode === F ? Q : F).appendChild(b); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); if (q.sfx) q.sfx('tap'); upd(); };
  for (const key of task.field) { const b = document.createElement('button'); b.className = 'qpt-a' + (key.endsWith(':small') ? ' sm' : ''); b.dataset.k = key; b.innerHTML = `${img(q, key)}<b>${esc(name(q, key))}</b>`; b.setAttribute('aria-label', name(q, key)); b.onclick = () => hop(b); F.appendChild(b); }
  // De två första gångerna för varje barn visar en hand hur man gör: rätt saker i tur och ordning, och sedan ✔.
  const key = 'pic-demo:' + (q.who || ''); let n = 9; try { n = +(localStorage.getItem(key) || 0); } catch (e) { /* utan lagring: ingen hand */ }
  if (n < 2) { try { localStorage.setItem(key, n + 1); } catch (e) { /* samma */ }
    const h = document.createElement('i'); h.className = 'qhand'; h.textContent = '👆'; quizEl.querySelector('.qmake').appendChild(h);
    const point = () => { if (!h.isConnected) return; if (locked()) return h.remove();
      const left = { ...s.want }, extra = []; for (const b of Q.children) { if (left[b.dataset.k] > 0) left[b.dataset.k]--; else extra.push(b); }
      const k = Object.keys(left).find((x) => left[x] > 0), to = extra[0] || (k ? [...F.children].find((x) => x.dataset.k === k) : go), r = to.getBoundingClientRect(), o = h.parentNode.getBoundingClientRect();
      h.style.left = r.left - o.left + r.width * 0.5 + 'px'; h.style.top = r.top - o.top + r.height * 0.55 + 'px'; setTimeout(point, 250); };
    setTimeout(point, 900); }
  go.onclick = () => {
    if (busy || locked() || !Q.children.length) return;
    const left = { ...s.want }, bad = []; for (const b of Q.children) { if (left[b.dataset.k] > 0) left[b.dataset.k]--; else bad.push(b); }
    if (!bad.length && Object.values(left).every((n) => n === 0)) { Q.classList.add('ok'); go.disabled = true; greet('happy'); if (!guest) P(en); return finish(true); }
    busy = true; Q.classList.add('bad'); const show = slip();
    setTimeout(() => { busy = false; Q.classList.remove('bad'); bad.forEach((b) => F.appendChild(b)); upd();      // det som är rätt ligger kvar
      if (show) for (const [k, n] of Object.entries(left)) [...F.children].filter((x) => x.dataset.k === k).slice(0, n).forEach((x) => x.classList.add('nudge')); }, 520);
  };
  q._auto = () => { [...Q.children].forEach((b) => F.appendChild(b)); for (const [k, n] of Object.entries(s.want)) [...F.children].filter((x) => x.dataset.k === k).slice(0, n).forEach((x) => Q.appendChild(x)); upd(); go.click(); };      // används av testkörningar
}

function place(q, { task, quizEl, frame, P, en, finish, locked }, slip) {
  const s = task.sentence; task.shown = 3; frame('<div class="qroom"></div>'); const S = quizEl.querySelector('.qroom'); let busy = true, late = null;
  const start = ({ room, roomItem }) => {
    if (!S.isConnected) return; busy = false; const Rm = room(S.clientWidth || 500, S.clientHeight || 200), px = Rm.px;
    for (const [k, c] of [['back', Rm.back], ['front', Rm.front]]) { c.className = 'layer ' + k; c.style.width = c.width * px + 'px'; c.style.height = c.height * px + 'px'; S.append(c); }
    const it = roomItem(s.thing), iw = it.width * px, ih = it.height * px, put = (k) => { const [x, y] = Rm.spots[k]; it.style.left = x * px - iw / 2 + 'px'; it.style.top = (y + 2 + (k === 'in' ? Math.round(it.tall * 0.2) : 0)) * px - ih + 'px'; };
    it.className = 'item wait'; it.style.width = iw + 'px'; it.style.height = ih + 'px'; put('hold'); S.append(it);
    for (const k of ['on', 'under', 'in']) { const b = document.createElement('button'), [x, y] = Rm.spots[k], z = Math.max(46, 31 * px); b.className = 'spot'; b.dataset.k = k; b.setAttribute('aria-label', k); b.style.cssText = `width:${z * 1.15}px;height:${z}px;left:${x * px}px;top:${(y - (k === 'in' ? 4 : 14)) * px}px`; S.append(b);
      b.onclick = () => { if (busy || locked()) return; busy = true; S.classList.add('busy'); it.classList.remove('wait'); put(k); if (q.sfx) q.sfx('tap');
        setTimeout(() => { if (!S.isConnected) return;
          if (k === s.spot) { it.classList.add('yes'); P(en); return finish(true); }
          it.classList.add('shake'); const show = slip(); setTimeout(() => { it.classList.remove('shake'); it.classList.add('wait'); put('hold'); S.classList.remove('busy'); busy = false; if (show) S.querySelector(`[data-k="${s.spot}"]`).classList.add('hint'); }, 520);
        }, 480); }; }
    if (late) late();
  };
  q._auto = () => { const go = () => S.querySelector(`[data-k="${s.spot}"]`).click(); if (S.querySelector('.spot')) go(); else late = go; };
  import('./room.js').then(start);
}
