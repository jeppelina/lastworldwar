// The Shivering Giant (Frost Mountains): "Thaw the ice wall". Se docs/research/bossar.md avsnitt 3.4.
// Mellan hjälten och jätten står en mur av isblock. I varje block sitter stjärnor fast: ett antal, en färg och (i fas 3) en
// storlek. Barnet hör ett ord och trycker på blocket som stämmer. Muren står kvar mellan frågorna, så barnet kan titta och utesluta.
//   Fas 1  ett ord (färg eller antal), blocken skiljer sig åt i båda
//   Fas 2  ett ord, men några block liknar varandra i det ena. Den fulla storleken: jätten fryser till ett nytt block efter varje rätt
//   Fas 3  två ord ihop ("two red", "big blue"): bara ett block stämmer på båda
// Varje fas är en ny mur. Läsare ser ordet skrivet i fas 2 och 3 i stället för att höra det (🔊 finns som hjälp).
// Fel: blocket frostas över och går inte att välja, ordet sägs långsamt, och samma fråga står kvar efter nysningen.
// Orden behöver ingen egen bild: färgen, antalet och storleken är hur blocken ser ut. Storlekarna står i balance.js (K.boss.giant).
import { GiantLayer } from './giant-layer.js';
import { playGiantFilm } from './giant-film.js';
import { shuffle, esc } from './fight.js';
import { BOSS_AS, numOf } from '../words.js';

export const COLS = { red: '#e2473d', green: '#2fae62', blue: '#3d7be2', yellow: '#f2c632', black: '#34343f', white: '#ffffff', brown: '#8a5a2b', pink: '#ff8ad8', purple: '#8a4ad8', grey: '#8f8f9c' };
const P = { hear: ['Listen! Which block?', 'Lyssna! Vilket block?'], read: ['Read! Which block?', 'Läs! Vilket block?'], two: ['Two words! Which block?', 'Två ord! Vilket block?'] };
const INK = '#1d1b2e', W = 60, H = 44;

// ----- blocket som bild -----
// En femuddig stjärna, pixel för pixel, med mörk kant så att även vit och grå syns mot isen.
function star(x, cx, cy, r, col) {
  const inside = (px, py, R) => { const a = Math.atan2(px, -py), d = Math.hypot(px, py), s = Math.PI / 5, t = Math.abs(((a % (2 * s)) + 3 * s) % (2 * s) - s); const q = 0.48; const k = Math.sin(s) * q / (Math.sin(t) * (1 - q * Math.cos(s)) + Math.cos(t) * q * Math.sin(s)); return d <= R * k; };
  const n = Math.ceil(r + 3);
  for (const [R, c, dy] of [[r + 2.2, INK, 0], [r, col, 0]]) { x.fillStyle = c; for (let py = -n; py <= n; py++) for (let px = -n; px <= n; px++) if (inside(px, py + dy, R)) x.fillRect(cx + px, cy + py, 1, 1); }
  x.fillStyle = '#ffffff99'; x.fillRect(cx - Math.round(r * 0.2), cy - Math.round(r * 0.45), Math.max(1, Math.round(r / 6)), Math.max(1, Math.round(r / 4)));
}
const SPOT = { 1: [[30, 23]], 2: [[19, 23], [41, 23]], 3: [[30, 14], [18, 31], [42, 31]], 4: [[19, 13], [41, 13], [19, 32], [41, 32]], 5: [[15, 13], [45, 13], [30, 22], [15, 33], [45, 33]], 6: [[13, 13], [30, 13], [47, 13], [13, 32], [30, 32], [47, 32]] };
const URLS = new Map();
export function blockURL(b) {
  const key = [b.color, b.n, b.size].join('|'); if (URLS.has(key)) return URLS.get(key);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), R = (c, a, d, w, h) => { x.fillStyle = c; x.fillRect(a, d, w, h); };
  R('#24406e', 1, 0, W - 2, H); R('#24406e', 0, 1, W, H - 2); R('#8cc4ec', 1, 1, W - 2, H - 2); R('#c6e8fa', 2, 2, W - 5, H - 6); R('#f2fbff', 2, 2, W - 5, 2); R('#f2fbff', 2, 2, 2, H - 6); R('#5f9bd0', 1, H - 4, W - 2, 3);
  for (const [a, d, l] of [[6, 8, 5], [50, 36, 4], [8, 36, 3], [52, 7, 3]]) for (let i = 0; i < l; i++) R('#ffffff', a + i, d - i, 1, 1);
  const r = b.size === 'big' ? 17 : b.size === 'small' ? 5 : b.n > 4 ? 6 : b.n === 1 ? 8 : 7;
  for (const [cx, cy] of SPOT[b.n]) star(x, cx, cy + (b.size === 'big' ? -1 : 0), r, COLS[b.color]);
  const u = cv.toDataURL(); URLS.set(key, u); return u;
}

// ----- muren (rena regler, inget ritas: provas i balance.test.mjs) -----
const pickN = (list, n) => { const a = list.slice(0, 2), b = shuffle(list.slice(2)); return shuffle([...a, ...b].slice(0, n)); };      // de två svagaste orden är alltid med, resten dras
const alone = (live, b, k) => live.filter((o) => o[k] === b[k]).length === 1;
// phase 1 till 3, size = antal block, colors och nums: ordens id, svagast först. NUM: id -> tal. sizes: finns big och small?
export function buildWall(phase, size, colors, nums, NUM, sizes, rnd = Math.random) {
  const mk = (color, num, sz) => ({ color, num, n: num ? NUM[num] : 1, size: sz || '' });
  if (phase === 1) { const c = pickN(colors, size), n = pickN(nums, size); return c.map((v, i) => mk(v, n[i % n.length])); }
  if (phase === 2) {
    for (let t = 0; ; t++) {
      const cs = pickN(colors, Math.min(colors.length, size - 1)), ns = pickN(nums, Math.min(nums.length, size - 1)), C = shuffle([...cs, ...cs].slice(0, size)), N = shuffle([...ns, ...ns].slice(0, size)), wall = C.map((v, i) => mk(v, N[i]));
      const twins = wall.some((a, i) => wall.some((b, j) => j > i && a.color === b.color && a.num === b.num));
      if ((!twins && wall.filter((b) => alone(wall, b, 'color') || alone(wall, b, 'num')).length >= size - 1) || t > 200) return wall;
    }
  }
  const byNum = !sizes || rnd() < 0.5, a = byNum ? pickN(nums, 2) : ['big', 'small'], cs = pickN(colors, size / 2);
  return shuffle(cs.flatMap((c) => a.map((v) => (byNum ? mk(c, v) : mk(c, null, v)))));
}
// Frågorna som går att ställa till muren: [{ block, ids }], bara sådana där exakt ett block stämmer.
export function questions(phase, live) {
  if (phase < 3) return live.flatMap((b) => ['color', 'num'].filter((k) => b[k] && alone(live, b, k)).map((k) => ({ block: b, ids: [b[k]] })));
  const all = live.map((b) => ({ block: b, ids: [b.num || b.size, b.color] })), hard = all.filter(({ block: b }) => !alone(live, b, 'color') && !alone(live, b, b.num ? 'num' : 'size'));
  return hard.length ? hard : all;      // helst ett block där inget av orden räcker ensamt
}
export const fits = (b, id) => b.color === id || b.num === id || b.size === id;

class Giant {
  constructor(ctx) { this.c = ctx; this.used = new Set(); this.wall = null; this.phase = 0; this.no = 0; }
  // Orden till muren, svagast först. Ord barnet inte har mött tas bara med om de mötta inte räcker.
  pools() {
    const all = this.c.words({}), S = this.c.S.giant, by = Object.fromEntries(all.map((i) => [i.id, i])), enough = (l, n) => { const m = l.filter(this.c.met); return m.length >= n ? m : l.slice(0, Math.max(n, m.length)); };
    const size = Math.max(...S.wall[this.c.small ? 'small' : 'full']), colors = enough(all.filter((i) => COLS[i.id]), size - 1), nums = enough(all.filter((i) => { const n = numOf(i); return n > 0 && n <= S.max; }), size - 1);
    return { by, colors: colors.map((i) => i.id), nums: nums.map((i) => i.id), NUM: Object.fromEntries(nums.map((i) => [i.id, numOf(i)])), sizes: !!(by.big && by.small && this.c.met(by.big) && this.c.met(by.small)) };
  }
  live() { return this.wall.filter((b) => b.up); }
  build(phase) {
    const p = (this.P = this.pools()), n = this.c.S.giant.wall[this.c.small ? 'small' : 'full'][phase - 1];
    this.phase = phase; this.wall = buildWall(phase, n, p.colors, p.nums, p.NUM, p.sizes).map((b) => ({ ...b, id: 'b' + this.no++, up: true, fresh: true }));
  }
  // Jätten fryser till ett nytt block i en lucka (fas 2, full storlek). Aldrig så att frågorna tar slut eller två block blir lika.
  refreeze() {
    const i = this.wall.findIndex((b) => !b.up); if (i < 0) return;
    for (let t = 0; t < 40; t++) {
      const c = shuffle(this.P.colors)[0], n = shuffle(this.P.nums)[0], b = { color: c, num: n, n: this.P.NUM[n], size: '', id: 'b' + this.no++, up: true, fresh: true };
      if (this.live().some((o) => o.color === c && o.num === n)) continue;
      if (questions(2, [...this.live(), b]).length >= 3) { this.wall[i] = b; return; }
    }
  }
  next(phase) {
    if (!this.wall || phase !== this.phase || this.live().length < 2) this.build(phase); else if (phase === 2 && !this.c.small) this.refreeze();
    let q = questions(phase, this.live()); if (!q.length) { this.build(phase); q = questions(phase, this.live()); }
    // Helst ett ord som inte varit uppe i striden, och bland dem ett av de svagaste.
    const order = this.c.words({}).map((i) => i.id), rank = (x) => Math.min(...x.ids.map((id) => order.indexOf(id) + (this.used.has(id) ? 1000 : 0)));
    const top = shuffle(q).sort((a, b) => rank(a) - rank(b)).slice(0, 3), pick = top[Math.floor(Math.random() * top.length)]; pick.ids.forEach((id) => this.used.add(id));
    const words = pick.ids.map((id) => this.P.by[id]), text = phase > 1 && this.c.reading && !this.c.small, live = this.live();
    for (const b of live) { b.en = [b.num || b.size, b.color].filter(Boolean).map((id) => this.P.by[id].en).join(' '); b.sv = b.en; b.pic = '🧊'; }
    return { kind: 'wall' + phase, ex: 'boss_giant_' + phase, as: text ? BOSS_AS.giant_read : BOSS_AS.giant_hear, words, target: pick.block, options: live, text };
  }

  // ----- ritning -----
  render(task, done) {
    const c = this.c, ui = c.ui, words = task.words, target = task.target; let locked = true, busy = false, tries = 0;
    ui.clear(); ui.cards.className = 'cards wall n' + this.wall.length;
    if (task.text) { ui.row.className = 'brow say'; ui.row.innerHTML = words.map((w) => `<span class="bt">${esc(w.en)}</span>`).join(' '); }
    const btns = this.wall.map((b) => {
      if (!b.up) { const d = document.createElement('div'); d.className = 'icehole'; ui.cards.appendChild(d); return null; }
      const e = document.createElement('button'); e.className = 'card iceb' + (b.fresh ? ' new' : ''); b.fresh = false; e.dataset.id = b.id; e.setAttribute('aria-label', 'ice block'); e.innerHTML = `<img class="pimg" src="${blockURL(b)}" alt="" draggable="false">`;
      e.onclick = () => choose(b, e); ui.cards.appendChild(e); return e;
    });
    const speak = async (slow) => { c.talk(1); for (const w of words) await c.say(w, slow); c.talk(0); };
    const replay = (slow) => async () => { if (busy || locked) return; busy = true; await speak(slow); busy = false; };
    const choose = (b, e) => {
      if (locked || e.disabled) return; locked = true; const first = tries++ === 0, ok = b === target, ex = first ? task.ex : 'boss_giant_again';
      if (ok) { e.classList.add('right', 'crack'); b.up = false; words.forEach((w) => c.record(w, true, task.as, ex)); if (task.text) speak(); done({ right: true }); return; }
      // Bara orden som inte stämde på det valda blocket räknas som fel ("two red" och ett rött block med tre: felet var two).
      e.classList.add('wrong', 'frost'); e.disabled = true; if (first) words.filter((w) => !fits(b, w.id)).forEach((w) => c.record(w, false, task.as, task.ex, b.en));
      speak(true); done({ right: false, resume: () => { locked = false; c.prompt(...prompt); } });
    };
    const prompt = [...(task.text ? P.read : words.length > 1 ? P.two : P.hear), 'giant-' + (task.text ? 'read' : words.length)];
    c.setAuto((right) => { if (locked) return false; const e = btns.find((x) => x && !x.disabled && (x.dataset.id === target.id) === !!right); if (e) e.click(); return !!e; });
    ui.again(replay(false)); ui.slow(replay(true));
    c.prompt(...prompt);
    (async () => { locked = false; if (!task.text) { busy = true; await c.wait(350); await speak(); busy = false; } })();
  }
}

export const GIANT = {
  id: 'frostina', title: 'Thaw the ice wall', cheer: ['He is warm!', 'Han är varm!'],
  hd: (bt) => new GiantLayer(bt, bt.boom), film: playGiantFilm, dur: [2.1, 1.9], fallMs: 2900,      // dur: sekunder för nysningen och för snöbollen
  lines: {
    intro: ['S-s-stay still, little words!', 'S-s-stå still, små ord!'],
    again: ['Brr. You are back!', 'Brr. Du är tillbaka!'],
    phase: [['Brr. I b-build a new wall!', 'Brr. Jag b-bygger en ny mur!'], ['A... a... ACHOO! Now two words!', 'A... a... ATJO! Nu två ord!']],
    right: [['Oh! That was warm.', 'Åh! Det var varmt.'], ['C-crack! My wall!', 'K-krasch! Min mur!'], ['Brr. Yes. That one.', 'Brr. Ja. Det där.']],
    wrong: [['A-a-ACHOO!', 'A-a-ATJO!'], ['N-no. Too cold!', 'N-nej. För kallt!']],
    win: ['Oh. Warm. Thank you.', 'Åh. Varmt. Tack.'],
    lose: ['S-sorry. It is so cold here.', 'F-förlåt. Det är så kallt här.'],
  },
  make: (ctx) => new Giant(ctx),
};
