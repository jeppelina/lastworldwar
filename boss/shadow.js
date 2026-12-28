// The Emperor's Shadow (The Broken Islands): "Your book fights". Se docs/research/bossar.md avsnitt 4.
// Bossen har ingen egen ordlista: barnet slåss med orden i sin egen bok, helst dem som blev fria på öarna. Starkare ord lyser mer.
//   Fas 1  "Pick a word!": tre ord ur boken, färgade efter material. Barnet väljer ett och visar att det kan det: vilken röst säger ordet?
//          Ett ord på Gold är svårare (en röst till) och tänder två stenar.
//   Fas 2  mörkret: korten blir skuggor. Rösten säger ett ord, barnet hittar rätt skugga. Rätt skugga får tillbaka färgen.
//   Fas 3  boken lyser: rösten säger flera ord i rad, barnet trycker på dem i samma ordning.
// Fel: skuggan slår, och samma uppgift står kvar med ordet långsamt. Bara ord med bild, så ingen behöver läsa. Talen: K.boss.shadow.
import { shuffle, face, esc } from './fight.js';
import { BOSS_AS, tierOf, TIERS } from '../words.js';
import { K } from '../balance.js';
import { ShadowLayer } from './shadow-layer.js';
import { playFilm } from './shadow-film.js';

const P = { pick: ['Pick a word from your book!', 'Välj ett ord ur din bok!', 'shadow-pick'], voice: ['Which voice says it?', 'Vilken röst säger ordet?', 'shadow-voice'], dark: ['Listen! Find it in the dark!', 'Lyssna! Hitta det i mörkret!', 'shadow-dark'], chain: ['Listen! Tap the words in order!', 'Lyssna! Tryck på orden i ordning!', 'shadow-chain'] };
const GRADE = (t) => Math.max(0, Math.min(3, t));
// Skuggbilder går bara att känna igen på formen: inga färger, tal eller känslor.
const SHAPE = new Set(['animal', 'nature', 'food', 'thing', 'place', 'clothes', 'home', 'game']);

class Shadow {
  constructor(ctx) { this.c = ctx; this.used = {}; this.layer = null; }
  tier(it) { return GRADE(tierOf(this.c.quiz.book[it.id])); }
  // Bokens ord, minst använda först. isle: orden från öarna (världens egna) får stå fram.
  book(filter = () => true) { const c = this.c, own = (it) => (it.node > 0 ? 0 : 1); return c.words({ pic: true }).filter((it) => c.met(it) && filter(it)).map((it) => ({ it, v: (this.used[it.id] || 0) * 10 + own(it) * 2 + Math.random() * 4 })).sort((a, b) => a.v - b.v).map((x) => x.it); }
  use(it) { this.used[it.id] = (this.used[it.id] || 0) + 1; return it; }
  // Kort som inte går att blanda ihop med de andra.
  apart(first, list, n) { const out = [...first], clash = (a, b) => a.sv === b.sv || (a.avoid || []).includes(b.id) || (b.avoid || []).includes(a.id); for (const it of list) { if (out.length >= n) break; if (!out.some((x) => x.id === it.id || clash(x, it))) out.push(it); } return out; }
  glow(n) { const L = this.c.quiz.layer; if (L && L.glow) L.glow(n); }

  next(phase) {
    const c = this.c, S = c.S.shadow, size = c.small ? 'small' : 'full'; this.glow(0);
    if (phase === 1) {      // helst tre ord med olika material: ett starkt, ett mellan, ett svagt
      const all = this.book(), hand = []; for (const g of [3, 2, 1, 0]) { const it = all.find((x) => this.tier(x) === g && !hand.includes(x)); if (it && hand.length < S.hand) hand.push(it); }
      return { kind: 'pick', ex: 'boss_shadow_1', hand: shuffle(this.apart(hand, all, S.hand)) };
    }
    if (phase === 2) { const all = this.book((it) => SHAPE.has(it.cat)), src = all.length >= 6 ? all : this.book(), a = this.use(src[0]); return { kind: 'dark', ex: 'boss_shadow_2', item: a, cards: shuffle(this.apart([a], shuffle(src.slice(1, 14)), S.dark[size])) }; }
    const cards = this.apart([], this.book(), S.cards[size]); return { kind: 'chain', ex: 'boss_shadow_3', cards: shuffle(cards), chain: shuffle(cards).slice(0, S.chain[size]).map((it) => this.use(it)) };
  }
  render(task, done) { this[task.kind](task, done); }
  frame(cls) { const ui = this.c.ui; ui.clear(); ui.cards.className = 'cards ' + cls; }
  card(it, cls = '') { const b = document.createElement('button'), t = this.tier(it); b.className = `scard m${t} ${cls}`; b.dataset.id = it.id; b.setAttribute('aria-label', it.en); b.innerHTML = `<span>${face(it)}</span><em>${esc(TIERS[t].name)}</em>`; this.c.ui.cards.append(b); return b; }

  // Fas 1: välj ett ord, och hitta rösten som säger det.
  pick(task, done) {
    const c = this.c; this.frame('shand'); let chosen = false;
    const choose = (it) => { if (chosen) return; chosen = true; this.use(it); this.glow(this.tier(it)); c.sfx('good'); this.voices(task, it, done); };
    const bs = task.hand.map((it) => { const b = this.card(it); b.onclick = () => choose(it); return b; });
    c.setAuto(() => { bs[0].click(); return false; }); c.prompt(...P.pick); c.say({ audio: 's/shadow_pick' });
  }
  voices(task, it, done) {
    const c = this.c, ui = c.ui, t = this.tier(it), n = t >= 3 && !c.small ? 4 : t < 1 ? 2 : 3; this.frame('svoice'); let locked = false, hit = false, gen = 0;
    const pool = this.book((x) => x.id !== it.id), near = pool.filter((x) => x.cat === it.cat), opts = shuffle(this.apart([it], [...shuffle(near.slice(0, 8)), ...pool], n));
    const big = this.card(it, 'big'); big.disabled = true;
    const box = document.createElement('div'); box.className = 'svoices'; ui.cards.append(box);
    const bs = opts.map((o, i) => { const b = document.createElement('button'); b.className = 'svb'; b.dataset.ok = o === it ? 1 : ''; b.innerHTML = `<b>${i + 1}</b><span class="say" role="button" aria-label="Hear this">🔊</span>`; b.onclick = () => choose(b, o);
      b.querySelector('.say').onclick = (e) => { e.stopPropagation(); if (locked) return; gen++; lit(b); c.say(o).then(() => lit(null)); }; box.append(b); return b; });
    const lit = (x) => bs.forEach((b) => b.classList.toggle('lit', b === x));
    const all = async (slow) => { const my = ++gen; for (let i = 0; i < bs.length; i++) { if (my !== gen || locked || !box.isConnected) return; if (bs[i].disabled) continue; lit(bs[i]); await c.say(opts[i], slow); await c.wait(220); } if (my === gen) lit(null); };
    const choose = (b, o) => {
      if (locked) return; locked = true; gen++; lit(null);
      if (o === it) { b.classList.add('ok'); big.classList.add('shine'); if (!hit) c.record(it, true, BOSS_AS.shadow, task.ex); c.say(it); return done({ right: true, stones: t >= 3 && !hit ? c.S.shadow.gold : 1 }); }
      b.classList.add('bad'); setTimeout(() => { b.classList.remove('bad'); b.disabled = true; }, 500); if (!hit) c.record(it, false, BOSS_AS.shadow, task.ex, o.en); hit = true;
      done({ right: false, resume: () => { locked = false; c.prompt(...P.voice); all(true); } });
    };
    c.setAuto((right) => { if (locked) return false; const b = bs.find((x) => !!x.dataset.ok === right && !x.disabled); if (!b) return false; b.click(); return true; });
    ui.again(() => all(false)); ui.slow(() => all(true)); c.prompt(...P.voice); c.wait(450).then(() => all(false));
  }

  // Fas 2: korten syns en kort stund, sedan faller mörkret.
  dark(task, done) {
    const c = this.c, ui = c.ui, it = task.item; this.frame('sdark'); let locked = true, hit = false; this.glow(this.tier(it));
    const bs = task.cards.map((o) => { const b = this.card(o); b.dataset.ok = o === it ? 1 : ''; b.onclick = () => choose(b, o); return b; });
    const choose = (b, o) => {
      if (locked) return; locked = true;
      if (o === it) { b.classList.add('ok', 'shine'); ui.cards.classList.remove('night'); if (!hit) c.record(it, true, BOSS_AS.shadow, task.ex); return done({ right: true }); }
      b.classList.add('bad', 'seen'); setTimeout(() => { b.classList.remove('bad'); b.disabled = true; }, 600); if (!hit) c.record(it, false, BOSS_AS.shadow, task.ex, o.en); hit = true;
      done({ right: false, resume: () => { locked = false; c.prompt(...P.dark); c.say(it, true); } });
    };
    c.setAuto((right) => { if (locked) return false; const b = bs.find((x) => !!x.dataset.ok === right && !x.disabled); if (!b) return false; b.click(); return true; });
    c.prompt(...P.dark); c.wait(1500).then(() => { ui.cards.classList.add('night'); c.sfx('soft'); return c.wait(450); }).then(() => { locked = false; ui.again(() => c.say(it)); ui.slow(() => c.say(it, true)); c.say(it); });
  }

  // Fas 3: flera ord i rad.
  chain(task, done) {
    const c = this.c, ui = c.ui, ch = task.chain; this.frame('schain'); let locked = true, at = 0, hit = false, gen = 0; this.glow(1);
    const dots = document.createElement('div'); dots.className = 'kdots'; dots.innerHTML = ch.map(() => '<i></i>').join(''); ui.side.append(dots);
    const bs = task.cards.map((o) => { const b = this.card(o); b.onclick = () => choose(b, o); return b; }), btn = (o) => bs[task.cards.indexOf(o)];
    const say = async (slow) => { const my = ++gen; for (let i = at; i < ch.length; i++) { if (my !== gen) return; [...dots.children].forEach((d, j) => d.classList.toggle('now', j === i)); await c.say(ch[i], slow); await c.wait(slow ? 420 : 260); } if (my === gen) [...dots.children].forEach((d) => d.classList.remove('now')); };
    const choose = (b, o) => {
      if (locked) return;
      if (o === ch[at]) {
        gen++; b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 380); dots.children[at].className = 'on'; at++; this.glow(Math.min(3, Math.ceil((at / ch.length) * 3)));
        if (!hit) c.record(o, true, BOSS_AS.shadow, task.ex); hit = false; if (at < ch.length) return void c.sfx('good'); locked = true; bs.forEach((x) => x.classList.add('shine')); return done({ right: true });
      }
      locked = true; gen++; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); if (!hit) c.record(ch[at], false, BOSS_AS.shadow, task.ex, o.en); hit = true;
      done({ right: false, resume: () => { locked = false; c.prompt(...P.chain); btn(ch[at]).classList.add('hint'); setTimeout(() => btn(ch[at]) && bs.forEach((x) => x.classList.remove('hint')), 2600); say(true); } });
    };
    c.setAuto((right) => { if (locked) return false; if (!right) { bs.find((x, i) => task.cards[i] !== ch[at]).click(); return true; } while (!locked && at < ch.length) btn(ch[at]).click(); return true; });
    ui.again(() => say(false)); ui.slow(() => say(true)); c.prompt(...P.chain); c.wait(350).then(() => { locked = false; say(false); });
  }
}

export const SHADOWB = {
  id: 'kejsarskugga', stones: K.boss.shadow.stones, title: 'Your book fights', did: 'You beat', cheer: ['Your book wins!', 'Din bok vinner!'],
  hd: (bt) => { const L = new ShadowLayer(bt, bt.boom); if (bt.quiz) bt.quiz.layer = L; return L; }, film: playFilm, dur: [2, 2.8], fallMs: 4400,
  lines: {
    intro: ['Little words. Give them to me.', 'Små ord. Ge dem till mig.'],
    again: ['You came back. Good. More words.', 'Du kom tillbaka. Bra. Fler ord.'],
    phase: [['Now it is dark.', 'Nu är det mörkt.'], ['Three stars. Then I have every word.', 'Tre stjärnor. Sedan har jag alla ord.']],
    right: [['So bright.', 'Så ljust.'], ['Hm. A strong word.', 'Hm. Ett starkt ord.'], ['That light hurts.', 'Det ljuset gör ont.']],
    wrong: [['That word is mine.', 'Det ordet är mitt.'], ['It is dark here.', 'Det är mörkt här.']],
    win: ['Not yet.', 'Inte än.'],
    lose: ['Go home, little book.', 'Gå hem, lilla bok.'],
  },
  make: (ctx) => new Shadow(ctx),
};
