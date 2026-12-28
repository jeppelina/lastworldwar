// Frågeövningarna i Cloud Castle (v46, K.ex.ask i balance.js). Innehållet står i asktasks.js. Alla går att göra utan att läsa.
//   answer_it   "Where is the cat?": en bild och en fråga. Rösten säger frågan och sedan svaren, ett i taget, och svarets kort lyser.
//               Barnet trycker på rätt svar. Gåtor och "Who is happy?" har bilder som svar i stället.
//   cloud_path  "Go up! Go left!": hjälten står på ett moln och barnet trycker på molnet åt rätt håll. Fler håll i taget när orden sitter.
//   the_order   "I want two apples and a juice, please.": barnet lägger det gästen vill ha på brickan (samma mekanik som Gör bilden).
// Regeln för fel är densamma som i Gör bilden (picture.js): det första felet är gratis, sedan slår fienden, efter två visas svaret.
import { ASKTASKS, ORDERS, PATHS, DIR } from './asktasks.js';
import { pic, artStillURL } from './pics.js';
import { live, ME } from './who.js';
import { room, roomItem } from './room.js';
import { G } from './pixel.js';
import { drawHero } from './hero.js';
import { tierOf, isDue } from './words.js';
import { K } from './balance.js';

const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), pick = (a) => a[Math.floor(Math.random() * a.length)];
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const slug = (en) => 'qa_' + en.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '_');      // samma som line() i asktasks.js
export const clip = (en) => `audio/s/${slug(en)}.mp3`;

// ---------- urvalet ----------
const met = (q, id) => !!q.book[id] && !!q.byId[id];
export const askReady = (q, s) => (q.node.isle || s.stop <= q.node.n) && met(q, s.from) && s.uses.every((id) => met(q, id));
const seen = [], REST = 14, mine = (q, s) => (q.lights ? q.own.filter((i) => s.uses.includes(i.id) && q.dark(i.id)).length * 6 : 0);      // på en ö: helst öns egna ord
function best(q, list, own) {      // helst banans egna uppgifter och svaga ord, och inte en som nyss har varit
  const used = q.askSeen || (q.askSeen = {});
  const rate = (s) => (used[s.id] || 0) * 20 + (seen.includes(s.id) ? 6 : 0) - (s.stop === own && !q.node.isle ? 5 : 0) - mine(q, s) + Math.random() * 4 - s.uses.reduce((n, id) => n + (isDue(q.book[id], q.day) ? 1.5 : 0) + Math.max(0, 3 - tierOf(q.book[id])), 0) / s.uses.length;
  const s = list.map((s) => ({ s, v: rate(s) })).sort((a, b) => a.v - b.v)[0].s; used[s.id] = (used[s.id] || 0) + 1; seen.push(s.id); if (seen.length > REST) seen.shift(); return s;
}
const small = (q) => !q.reading || !!q.young;
export function pathTask(q) {
  const A = K.ex.ask.path, dirs = Object.keys(DIR).filter((d) => met(q, d)); if (dirs.length < 3) return null;
  const low = Math.min(...dirs.map((d) => tierOf(q.book[d]))), n = Math.max(2, Math.min(A.max, (small(q) ? A.small : A.steps) + Math.max(0, low))), chunk = Math.max(1, Math.min(A.chunk, low + (small(q) ? 0 : 1)));
  // Vägen: inom rutnätet, aldrig rakt tillbaka, och helst minst två olika håll.
  const go = () => { let x = 2, y = 1; const out = []; for (let i = 0; i < n; i++) { const last = DIR[out[out.length - 1]], ok = dirs.filter((d) => { const [dx, dy] = DIR[d]; return x + dx >= 0 && x + dx < A.cols && y + dy >= 0 && y + dy < A.rows && !(last && last[0] === -dx && last[1] === -dy); }); if (!ok.length) return out; const d = pick(ok); out.push(d); x += DIR[d][0]; y += DIR[d][1]; } return out; };
  let path = []; for (let i = 0; i < 12 && (path.length < n || new Set(path).size < 2); i++) path = go();
  if (path.length < 2) return null; const uses = [...new Set(path)];
  return { sentence: { id: 'cp_path', en: path.map((d) => PATHS[d].en).join(' '), uses, audio: 's/' + PATHS[path[0]].id }, type: 'cloud_path', path, chunk };
}
export function orderTask(q) {
  const list = ORDERS.filter((s) => askReady(q, s) && (!small(q) || Object.keys(s.want).length < 3)); if (!list.length) return null;
  const s = best(q, list, q.node.n), keys = Object.keys(s.want), field = keys.flatMap((k) => Array(s.want[k] + (s.want[k] > 1 ? 1 : 0)).fill(k));
  const foods = shuffle(q.reach.filter((i) => i.cat === 'food' && i.pic && i.pos === 'noun' && q.book[i.id] && !keys.includes(i.id) && !keys.some((k) => (i.avoid || []).includes(k) || (q.byId[k].avoid || []).includes(i.id)))).slice(0, small(q) ? 2 : 3).map((i) => i.id);
  return { sentence: { ...s, audio: 's/' + s.id }, type: 'the_order', field: shuffle([...field, ...foods]) };
}
export function answerTask(q) {
  const list = ASKTASKS.filter((s) => askReady(q, s)); if (!list.length) return null;
  const s = best(q, list, q.node.n); return { sentence: { ...s, audio: 's/' + s.q }, type: 'answer_it' };
}
// Vilken av övningarna? Den som hör till banan kommer oftast (home), de andra ibland. Går den inte att göra än tas nästa.
export function askTask(q, F) {
  const make = { answer_it: answerTask, cloud_path: pathTask, the_order: orderTask }; if (F) return make[F] ? make[F](q) : null;
  const h = K.ex.ask.home, n = q.node.n, w = { answer_it: n === 2 ? 1 : h, cloud_path: n === 2 ? h * 2 : 1, the_order: n === 9 ? h : 1 };
  for (const t of Object.keys(make).map((k) => ({ k, v: Math.random() ** (1 / w[k]) })).sort((a, b) => b.v - a.v)) { const r = make[t.k](q); if (r) return r; }
  return null;
}

// ---------- bilderna ----------
const still = (id) => { const s = artStillURL(id); return s ? `<img class="pimg" src="${s}" alt="" draggable="false">` : pic({ id }); };
// spec: bildens kod i asktasks.js. Ger ett element som fyller sin ruta.
export function askPic(spec, me) {
  const d = document.createElement('div'), i = spec.indexOf(':'), kind = spec.slice(0, i), rest = spec.slice(i + 1); d.className = 'qap qap-' + kind;
  if (kind === 'who') d.append(live(rest, me || ME));
  else if (kind === 'room') {
    const [id, spot] = rest.split(':'), R = room(206, 132), c = document.createElement('canvas'), it = roomItem(id), [x, y] = R.spots[spot], g = c.getContext('2d'); c.width = R.back.width; c.height = R.back.height;
    g.drawImage(R.back, 0, 0); g.drawImage(it, Math.round(x - it.width / 2), Math.round(y + 2 + (spot === 'in' ? it.tall * 0.2 : 0) - it.height)); g.drawImage(R.front, 0, 0); d.append(c);
  } else if (kind === 'count') { const [id, n] = rest.split(':'); d.style.setProperty('--c', +n < 4 ? +n : Math.ceil(n / 2)); d.innerHTML = Array(+n).fill(`<i>${still(id)}</i>`).join(''); }
  else d.innerHTML = still(rest);
  return d;
}
// Knappar som läses upp i tur och ordning. a: engelska svar, det första rätt. Ger { el, btns, read(slow), stop }.
export function answerCards(a, say, onPick) {
  const el = document.createElement('div'); el.className = 'qans'; let gen = 0;
  const btns = shuffle(a.map((en, i) => ({ en, ok: i === 0 }))).map((o) => {
    const b = document.createElement('button'); b.className = 'qan'; b.dataset.ok = o.ok ? 1 : ''; b.innerHTML = `<span class="say" role="button" aria-label="Hear this">🔊</span><b>${/^Yes/.test(o.en) ? '👍 ' : /^No/.test(o.en) ? '👎 ' : ''}${esc(o.en)}</b>`;
    b.querySelector('.say').onclick = (e) => { e.stopPropagation(); gen++; lit(b); say(o.en).then(() => b.classList.remove('lit')); }; b.onclick = () => { gen++; lit(null); onPick(b, o); }; el.append(b); return b;
  });
  const lit = (x) => btns.forEach((b) => b.classList.toggle('lit', b === x));
  const read = async (slow) => { const my = ++gen; for (const b of btns) { if (my !== gen || !el.isConnected) return; if (b.disabled) continue; lit(b); await say(b.querySelector('b').textContent.replace(/^\S*[👍👎] /u, ''), slow); await new Promise((r) => setTimeout(r, 260)); } if (my === gen) lit(null); };
  return { el, btns, read, stop: () => { gen++; lit(null); } };
}

// ---------- ritningen ----------
// c: { task, quizEl, wordEl, frame, P, en, slow, finish, locked } från quiz.js, slip och text från picture.js
export function renderAnswer(q, { task, quizEl, frame, P, en, slow, finish, locked }, slip) {
  const s = task.sentence, me = q.me || ME, two = small(q) || q.less && s.uses.some((id) => tierOf(q.book[id]) < 1);
  if (s.cards) {      // svaren är bilder
    const specs = shuffle([s.cards[0], ...shuffle(s.cards.slice(1)).slice(0, two && s.riddle ? 1 : 2)]); task.shown = specs.length; frame('<div class="qwho"></div>'); const box = quizEl.querySelector('.qwho'); let busy = false;
    const cs = specs.map((k) => { const b = document.createElement('button'); b.className = 'qwho-c' + (k.startsWith('thing') ? ' flat' : ''); b.dataset.k = k; b.append(askPic(k, me)); box.append(b);
      b.onclick = () => { if (busy || locked() || b.classList.contains('no')) return; if (k === s.cards[0]) { b.classList.add('ok'); cs.forEach((x) => x !== b && x.classList.add('no')); if (k.startsWith('thing')) P(`audio/${k.slice(6)}.mp3`); return finish(true); }
        busy = true; b.classList.add('bad'); const show = slip(); setTimeout(() => { busy = false; b.classList.remove('bad'); b.classList.add('no'); if (show) cs.find((x) => x.dataset.k === s.cards[0]).classList.add('hint'); }, 480); }; return b; });
    q._auto = () => cs.find((b) => b.dataset.k === s.cards[0]).click(); return;
  }
  frame('<div class="qask"><div class="qask-p"></div></div>'); const box = quizEl.querySelector('.qask'); box.firstChild.append(askPic(s.pic, me));
  let busy = false; const list = two ? [s.a[0], pick(s.a.slice(1))] : s.a; task.shown = list.length;
  const A = answerCards(list, (t, sl) => Promise.resolve(P(sl ? clip(t).replace('.mp3', '.slow.mp3') : clip(t))), (b, o) => {
    if (busy || locked() || b.disabled) return;
    if (o.ok) { b.classList.add('ok'); A.btns.forEach((x) => (x.disabled = true)); P(clip(o.en)); return finish(true); }
    busy = true; b.classList.add('bad'); const show = slip(); setTimeout(() => { busy = false; b.classList.remove('bad'); b.disabled = true; if (show) A.btns.find((x) => x.dataset.ok).classList.add('hint'); }, 480);
  });
  box.append(A.el); q._auto = () => A.btns.find((b) => b.dataset.ok).click();
  const all = async (sl) => { A.stop(); await P(sl ? slow : en); if (box.isConnected && !locked()) A.read(sl); };
  quizEl.querySelector('.again').onclick = () => all(false); quizEl.querySelector('.slow').onclick = () => all(true); task.speak = () => all(false);
}

export function renderPath(q, { task, quizEl, wordEl, frame, P, finish, locked }, slip, text) {
  const A = K.ex.ask.path, path = task.path, me = q.me || ME; let x = 2, y = 1, at = 0, end = 0, busy = false, wrong = 0; task.shown = 4;
  frame(`<div class="qsky" style="--c:${A.cols};--r:${A.rows}"></div>`); const S = quizEl.querySelector('.qsky'), cells = [];
  for (let j = 0; j < A.rows; j++) for (let i = 0; i < A.cols; i++) { const b = document.createElement('button'); b.className = 'qcl'; b.style.gridArea = `${j + 1}/${i + 1}`; b.style.setProperty('--d', ((i * 7 + j * 3) % 5) * -0.7 + 's'); b.innerHTML = '<i></i>'; b.setAttribute('aria-label', 'cloud'); b.onclick = () => tap(i, j, b); S.append(b); cells.push(b); }
  const cell = (i, j) => cells[j * A.cols + i], h = document.createElement('canvas'), g = new G(40, 38);
  g.push(0, 0, 0, 0.5); drawHero(g, me.look, { ...(me.gear || {}), pet: null }, { t: 0.9, noShadow: true, noPet: true, noFx: true, busy: true }); g.pop(); h.width = 40; h.height = 38; h.className = 'qme'; g.paint(h.getContext('2d')); S.append(h);
  const put = () => { h.style.left = ((x + 0.5) / A.cols) * 100 + '%'; h.style.top = ((y + 0.5) / A.rows) * 100 + '%'; cells.forEach((b) => b.classList.remove('near', 'here')); cell(x, y).classList.add('here', 'was'); for (const [dx, dy] of Object.values(DIR)) if (x + dx >= 0 && x + dx < A.cols && y + dy >= 0 && y + dy < A.rows) cell(x + dx, y + dy).classList.add('near'); };
  // Rösten säger de håll som återstår i omgången. Texten visar ett håll i taget medan det hörs.
  let gen = 0; const speak = async (sl) => { const my = ++gen; for (const d of path.slice(at, end)) { if (my !== gen || !S.isConnected || locked()) return; const l = PATHS[d]; text(wordEl, l); await P(`audio/s/${l.id}${sl ? '.slow' : ''}.mp3`); await new Promise((r) => setTimeout(r, 200)); } if (my === gen && S.isConnected && end - at > 1) wordEl.innerHTML = path.slice(at, end).map((d) => `<span>${esc(PATHS[d].en)}</span>`).join(' '); };
  const round = () => { end = Math.min(path.length, at + task.chunk); speak(); };
  function tap(i, j, b) {
    if (busy || locked() || !b.classList.contains('near')) return; const [dx, dy] = DIR[path[at]];
    if (i === x + dx && j === y + dy) {
      cells.forEach((c) => c.classList.remove('hint')); x = i; y = j; at++; wrong = 0; h.classList.remove('hop'); void h.offsetWidth; h.classList.add('hop'); put(); if (q.sfx) q.sfx('tap');
      if (at === path.length) { busy = true; gen++; b.insertAdjacentHTML('beforeend', '<em>⭐</em>'); S.classList.add('done'); return setTimeout(() => finish(true), 450); }
      if (at === end) { busy = true; setTimeout(() => { busy = false; round(); }, 420); }
      return;
    }
    busy = true; wrong++; gen++; b.classList.add('bad'); task.slips = (task.slips || 0); slip(true); const show = wrong >= 2;
    setTimeout(() => { busy = false; b.classList.remove('bad'); if (show) cell(x + dx, y + dy).classList.add('hint'); speak(true); }, 520);
  }
  put(); q._auto = () => { const step = () => { if (locked() || at >= path.length || !S.isConnected) return; const [dx, dy] = DIR[path[at]]; cell(x + dx, y + dy).click(); setTimeout(step, busy ? 460 : 30); }; step(); };
  quizEl.querySelector('.again').onclick = () => speak(false); quizEl.querySelector('.slow').onclick = () => speak(true); round();
}
