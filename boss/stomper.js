// The Iron Stomper (Sentence Volcano): "Fix the orders". Se docs/research/bossar.md avsnitt 3.5.
// Kejsarens högra hand: en maskin på två ben som drivs av stulna ord. Barnet hör meningen och sätter orden på rätt plats,
// och för varje order som blir rätt går maskinen sönder lite mer. När den har fallit öppnas luckan: där inne satt en liten
// pilot som inte kunde ta sig ut. Bossen kommer med en film (film.js) och ritas i dubbel upplösning (mech-layer.js).
//   Fas 1  ett ord saknas i ordern: hör meningen och välj ordet
//   Fas 2  alla ord ligger huller om buller: tryck dem i rätt ordning
//   Fas 3  längre meningar och meningar med he, she, we och they, och ett ord för mycket (He eller She?)
// Den som inte läser (och yngre läget) får bildkort: småorden står redan på plats och bilderna är luckorna.
// Fel: det första i varje mening är gratis (kortet skakar), sedan stampar maskinen, och samma mening står kvar där den var.
// Meningarna är världens egna (content/world5.json), bara sådana där barnet har mött orden. Talen står i balance.js (K.boss.stomper).
import { shuffle, esc } from './fight.js';
import { BOSS_AS, apart } from '../words.js';
import { cardSlots } from '../who.js';
import { pic } from '../pics.js';
import { MechLayer } from './mech-layer.js';
import { playFilm } from './film.js';

const P = { gap: ['Listen! Which word is missing?', 'Lyssna! Vilket ord saknas?'], order: ['Listen! Fix the order!', 'Lyssna! Sätt orden rätt!'] };
const PRON = ['He', 'She', 'We', 'They', 'I'];
const lower = (t) => (t === 'I' ? t : t.toLowerCase());

class Stomper {
  constructor(ctx) { this.c = ctx; this.used = []; }
  // Meningarna som passar fasen, helst de barnet inte har fått i striden.
  pool(phase) {
    const c = this.c, q = c.quiz, S = c.S.stomper, all = q.allSents || [], info = all.map((s) => ({ s, sl: cardSlots(q, s), n: s.tiles.length, ready: q.ready(s) }));
    const fit = (x) => { const pics = x.sl.filter((y) => y[1]).length;
      if (c.small) return phase === 1 ? pics >= 1 : pics >= 2;
      return phase === 1 ? !!x.s.gap : phase === 2 ? x.n <= S.mid : x.n > S.mid || (PRON.includes(x.s.tiles[0]) && x.n >= 3); };
    const ok = info.filter((x) => x.ready && fit(x)), fresh = ok.filter((x) => !this.used.includes(x.s.id));
    return fresh.length ? fresh : ok.length ? ok : info.filter(fit).slice(0, 12);      // allra sist: världens första meningar
  }
  next(phase) {
    const c = this.c, q = c.quiz, x = shuffle(this.pool(phase))[0], s = x.s, extra = c.S.stomper.extra[c.small ? 'small' : 'full'][phase - 1]; this.used.push(s.id);
    // tok: meningens delar. open = lucka som barnet fyller.
    const tok = x.sl.map(([t, item]) => ({ t, item, open: c.small ? !!item : phase > 1 }));
    if (phase === 1) { const at = c.small ? shuffle(tok.map((y, i) => i).filter((i) => tok[i].item))[0] : s.gap.index; tok.forEach((y, i) => { y.open = i === at; }); }
    const need = tok.filter((y) => y.open), foils = [];
    if (!c.small && phase === 1) foils.push(...s.gap.options.filter((o) => o !== need[0].t).map((t) => ({ t, item: null })));
    else if (!c.small && extra) { const f = PRON.includes(s.tiles[0]) ? { He: 'She', She: 'He', We: 'They', They: 'We', I: 'You' }[s.tiles[0]] : s.gap ? s.gap.options.find((o) => !s.tiles.includes(o)) : null; if (f) foils.push({ t: f, item: null }); }
    else if (extra) { const its = need.map((y) => y.item); foils.push(...shuffle(c.words({ pic: true }).filter((i) => c.met(i) && !its.includes(i) && its.every((n) => apart(i, n) && n.sv !== i.sv) && its.some((n) => n.pos === i.pos))).slice(0, extra).map((item) => ({ t: item.en, item }))); }
    return { kind: 'order' + phase, ex: 'boss_stomper_' + phase, sentence: s, tok, need, options: shuffle([...need, ...foils]), gap: phase === 1 };
  }
  render(task, done) {
    const c = this.c, ui = c.ui, s = task.sentence, small = c.small, prompt = [...(task.gap ? P.gap : P.order), 'stomper-' + (task.gap ? 'gap' : 'order')];
    ui.clear(); ui.row.className = 'brow qline' + (small ? '' : ' txt'); ui.cards.className = 'cards qhandrow';
    ui.row.innerHTML = task.tok.map((y) => (y.open ? '<i class="slot"></i>' : `<span>${esc(y.t)}</span>`)).join('');
    const slots = [...ui.row.querySelectorAll('.slot')]; let at = 0, slips = 0, hit = false, locked = false, busy = false;
    const now = () => slots.forEach((e, i) => e.classList.toggle('now', i === at)); now();
    const speak = async (slow) => { if (busy) return; busy = true; c.talk(1); await c.say({ audio: s.audio }, slow); c.talk(0); busy = false; };
    const same = (a, b) => (small ? a.item === b.item : lower(a.t) === lower(b.t));
    const btns = task.options.map((o) => {
      const b = document.createElement('button'); b.className = small ? 'qcard' : 'bchip'; b.innerHTML = small ? pic(o.item) : esc(task.tok[0] === o ? o.t : lower(o.t)); b.setAttribute('aria-label', o.t);
      b.onclick = () => choose(o, b); ui.cards.appendChild(b); return b;
    });
    const choose = (o, b) => {
      if (locked || b.disabled) return; const want = task.need[at];
      if (same(o, want)) {
        slots[at].innerHTML = small ? `${pic(o.item)}<b>${esc(want.t)}</b>` : esc(want.t); slots[at].classList.add('ok'); b.disabled = true; btns.forEach((x) => x.classList.remove('hint')); at++; now();
        if (at < task.need.length) { if (small) c.say(o.item); return; }
        locked = true; if (!slips) task.need.forEach((y) => y.item && c.record(y.item, true, BOSS_AS.stomper, task.ex));
        speak(); done({ right: true }); return;
      }
      slips++; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500);
      if (slips === 1) { c.sfx('wrong'); c.prompt('Oops! Try again', 'Oj! Försök igen', 'stomper-again'); speak(true); return; }      // det första felet är gratis
      locked = true; if (!hit && want.item) c.record(want.item, false, BOSS_AS.stomper, task.ex, o.t); hit = true; speak(true);
      done({ right: false, resume: () => { locked = false; c.prompt(...prompt); btns.forEach((x, i) => { if (!x.disabled) x.classList.toggle('hint', same(task.options[i], task.need[at])); }); } });
    };
    c.setAuto((right) => {
      if (locked) return false;
      if (!right) { for (let n = 0; n < 2 && !locked; n++) { const i = task.options.findIndex((o, k) => !btns[k].disabled && !same(o, task.need[at])); if (i < 0) return false; choose(task.options[i], btns[i]); } return true; }
      while (!locked) { const i = task.options.findIndex((o, k) => !btns[k].disabled && same(o, task.need[at])); if (i < 0) return false; choose(task.options[i], btns[i]); }
      return true;
    });
    ui.again(() => speak(false)); ui.slow(() => speak(true)); c.prompt(...prompt); c.wait(350).then(() => speak(false));
  }
}

export const STOMP = {
  id: 'stomper', title: 'Fix the orders', cheer: ['You stopped it!', 'Du stoppade den!'],
  hd: (bt) => new MechLayer(bt, bt.boom), film: playFilm, dur: [1.5, 1.9], fallMs: 3300,      // dur: sekunder för stampet och för kanonerna
  lines: {
    intro: ['Your words are mine! You can not stop me!', 'Dina ord är mina! Du kan inte stoppa mig!'],
    again: ['You again? The Emperor is waiting!', 'Du igen? Kejsaren väntar!'],
    phase: [['You broke my armor! Try this!', 'Du förstörde min rustning! Prova det här!'], ['No! The Emperor needs me!', 'Nej! Kejsaren behöver mig!']],
    right: [['Ouch! My armor!', 'Aj! Min rustning!'], ['No! My words!', 'Nej! Mina ord!'], ['You are strong!', 'Du är stark!']],
    wrong: [['Ha! That is wrong!', 'Ha! Det är fel!'], ['Ha! I am stronger!', 'Ha! Jag är starkare!']],
    win: ['You saved me! I could not get out! Thank you!', 'Du räddade mig! Jag kom inte ut! Tack!'],
    lose: ['Ha! Go home and practice, little hero!', 'Ha! Gå hem och öva, lilla hjälte!'],
  },
  make: (ctx) => new Stomper(ctx),
};
