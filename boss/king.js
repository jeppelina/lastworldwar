// The Babbling Cloud King (Cloud Castle): "Stop the nonsense". Se docs/research/bossar.md avsnitt 3.6.
// Kungen pratar i ett och lyssnar aldrig. Barnet ser en bild, hör vad kungen säger om den och avgör om det stämmer. Han tystnar lite
// för varje sten, och till sist märker han att någon har lyssnat hela tiden.
//   Fas 1  en mening om bilden: stämmer den (Yes!) eller är den nonsens (Stop!)? Nonsensen är tokig.
//   Fas 2  läsaren: ett ord för mycket i meningen, tryck bort det. Den som inte läser: två meningar i rad, och nonsensen är nära.
//   Fas 3  kungen frågar om bilden, och barnet svarar (samma svarskort som i Answer the question, ask.js)
// Fel: molnet dundrar, och samma uppgift står kvar medan meningen sägs långsamt. Innehållet står i asktasks.js (KING, ASKTASKS), talen i
// balance.js (K.boss.king). Kungens röst: audio/boss/kb_*.mp3 och kq_*.mp3 (prototypes/audio/gen_king.py).
import { shuffle, esc } from './fight.js';
import { BOSS_AS, tierOf } from '../words.js';
import { KING, ASKTASKS } from '../asktasks.js';
import { askPic, answerCards, askReady, clip } from '../ask.js';
import { KingLayer } from './king-layer.js';
import { playFilm } from './king-film.js';

const P = { yes: ['Look! Is the king right?', 'Titta! Har kungen rätt?', 'king-yes'], extra: ['One word is nonsense! Tap it!', 'Ett ord är nonsens! Tryck på det!', 'king-extra'], ask: ['Answer the king!', 'Svara kungen!', 'king-ask'] };

class King {
  constructor(ctx) { this.c = ctx; this.used = {}; }
  // Den minst använda uppgiften där alla ord är mötta, med svaga ord först. Räcker de inte tas de tokiga, som går att förstå ändå.
  take(list, ready) {
    const q = this.c.quiz, ok = list.filter(ready), from = ok.length ? ok : list.filter((s) => s.easy || !s.easy && s.stop === 1);
    const rate = (s) => (this.used[s.id] || 0) * 20 + Math.random() * 3 + s.uses.reduce((n, id) => n + Math.max(0, tierOf(q.book[id])), 0) / s.uses.length;
    const s = from.map((s) => ({ s, v: rate(s) })).sort((a, b) => a.v - b.v)[0].s; this.used[s.id] = (this.used[s.id] || 0) + 1; return s;
  }
  item(uses, text) { const q = this.c.quiz, hit = (i) => !text || (' ' + text.toLowerCase().replace(/[^a-z ]/g, '') + ' ').includes(' ' + i.en.toLowerCase()); return uses.map((id) => q.byId[id]).filter((i) => i && q.book[i.id] && hit(i)).sort((a, b) => tierOf(q.book[a.id]) - tierOf(q.book[b.id]))[0] || null; }
  next(phase) {
    const c = this.c, S = c.S.king, size = c.small ? 'small' : 'full', known = (s) => s.uses.every((id) => c.quiz.book[id]);
    if (phase === 3) { const s = this.take(ASKTASKS.filter((s) => s.pic), (s) => askReady(c.quiz, s)), a = [s.a[0], ...shuffle(s.a.slice(1)).slice(0, S.answers[size] - 1)]; return { kind: 'ask', ex: 'boss_king_ask', s, a, item: this.item(s.uses, s.a[0]) || this.item(s.uses) }; }
    if (phase === 2 && !c.small) { const s = this.take(KING.filter((s) => s.extra), known); return { kind: 'extra', ex: 'boss_king_extra', s, item: this.item(s.uses, s.yes) || this.item(s.uses) }; }
    const n = S.rounds[size][phase - 1], list = KING.filter((s) => (phase === 1 ? s.easy : !s.easy)), rounds = [];
    for (let i = 0; i < n; i++) { const s = this.take(list, known); rounds.push({ s, lie: Math.random() < 0.5, item: this.item(s.uses, s.yes) || this.item(s.uses) }); }
    if (n > 1 && rounds.every((r) => !r.lie)) rounds[Math.floor(Math.random() * n)].lie = true;
    if (n > 1 && rounds.every((r) => r.lie)) rounds[Math.floor(Math.random() * n)].lie = false;      // annars räcker det att trycka Stop varje gång
    return { kind: 'yes', ex: 'boss_king_' + phase, rounds };
  }
  render(task, done) { this[task.kind](task, done); }
  frame(cls) { const ui = this.c.ui; ui.clear(); ui.row.className = 'brow kpic'; ui.cards.className = 'cards ' + cls; }
  show(spec) { const r = this.c.ui.row; r.replaceChildren(askPic(spec, this.c.quiz.me)); }
  speaker(file) { let busy = false; return async (slow) => { if (busy) return; busy = true; this.c.talk(1); await this.c.say({ audio: 'boss/' + file }, slow); this.c.talk(0); busy = false; }; }

  // Fas 1 och 2: stämmer det?
  yes(task, done) {
    const c = this.c, ui = c.ui; this.frame('kyes'); let at = 0, locked = false, hit = false, speak = null;
    const mk = (cls, html, stop) => { const b = document.createElement('button'); b.className = 'kbtn ' + cls; b.innerHTML = html; b.onclick = () => choose(stop, b); ui.cards.append(b); return b; };
    const bY = mk('y', '<i>👍</i>Yes!', false), bN = mk('n', '<i>✋</i>Stop!', true), dots = document.createElement('div');
    if (task.rounds.length > 1) { dots.className = 'kdots'; dots.innerHTML = task.rounds.map(() => '<i></i>').join(''); ui.side.append(dots); }
    const start = () => { const r = task.rounds[at]; this.show(r.s.pic); speak = this.speaker(`kb_${r.s.id}_${r.lie ? 'no' : 'yes'}`); c.wait(at ? 150 : 350).then(() => speak(false)); };
    const choose = (stop, b) => {
      if (locked) return; const r = task.rounds[at]; [bY, bN].forEach((x) => x.classList.remove('hint'));
      if (stop === r.lie) {
        b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 450); if (!hit) c.record(r.item, true, BOSS_AS.king, task.ex); hit = false; if (dots.children[at]) dots.children[at].className = 'on'; at++;
        if (r.lie) c.say({ audio: `boss/kb_${r.s.id}_yes` });      // så skulle det vara
        if (at < task.rounds.length) { locked = true; c.sfx('good'); return void c.wait(r.lie ? 1500 : 500).then(() => { locked = false; start(); }); }
        locked = true; return done({ right: true });
      }
      locked = true; if (!hit) c.record(r.item, false, BOSS_AS.king, task.ex, stop ? 'stop' : 'yes'); hit = true;
      done({ right: false, resume: () => { locked = false; c.prompt(...P.yes); (r.lie ? bN : bY).classList.add('hint'); speak(true); } });
    };
    c.setAuto((right) => { if (locked) return false; const r = task.rounds[at]; choose(right ? r.lie : !r.lie, right === r.lie ? bN : bY); if (right && at < task.rounds.length) c.wait(1800).then(() => { const n = task.rounds[at]; if (n && !locked) choose(n.lie, n.lie ? bN : bY); }); return true; });
    ui.again(() => speak(false)); ui.slow(() => speak(true)); c.prompt(...P.yes); start();
  }

  // Fas 2 för läsaren: ordet som inte hör dit. Orden lyser i takt med rösten.
  extra(task, done) {
    const c = this.c, ui = c.ui, s = task.s, file = `kb_${s.id}_x`, tm = []; this.frame('kwords'); this.show(s.pic); let locked = false, hit = false;
    const bs = s.extra.map((t) => { const b = document.createElement('button'), bad = t[0] === '*', w = t.replace('*', ''); b.className = 'bchip'; b.textContent = w; b.dataset.x = bad ? 1 : ''; b.onclick = () => choose(b, bad, w); ui.cards.append(b); return b; });
    const say = this.speaker(file), on = (e) => { const { url, dur } = e.detail; if (!url.includes(file)) return; if (!ui.cards.contains(bs[0])) return window.removeEventListener('voice', on);
      tm.splice(0).forEach(clearTimeout); const len = bs.map((b) => b.textContent.length + 2), sum = len.reduce((a, b) => a + b, 0); let at = 0; bs.forEach((b, i) => { tm.push(setTimeout(() => bs.forEach((x) => x.classList.toggle('lit', x === b)), 80 + (at / sum) * (dur - 0.3) * 1000)); at += len[i]; }); tm.push(setTimeout(() => bs.forEach((x) => x.classList.remove('lit')), dur * 1000)); };
    window.addEventListener('voice', on);
    const choose = (b, bad, w) => {
      if (locked) return; locked = true;
      if (bad) { window.removeEventListener('voice', on); b.classList.add('gone'); if (!hit) c.record(task.item, true, BOSS_AS.king, task.ex); c.say({ audio: `boss/kb_${s.id}_yes` }); return done({ right: true }); }
      b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); if (!hit) c.record(task.item, false, BOSS_AS.king, task.ex, w); hit = true;
      done({ right: false, resume: () => { locked = false; c.prompt(...P.extra); bs.find((x) => x.dataset.x).classList.add('hint'); say(true); } });
    };
    c.setAuto((right) => { if (locked) return false; const b = bs.find((x) => !!x.dataset.x === right); b.click(); return true; });
    ui.again(() => say(false)); ui.slow(() => say(true)); c.prompt(...P.extra); c.wait(350).then(() => say(false));
  }

  // Fas 3: kungen frågar, barnet svarar.
  ask(task, done) {
    const c = this.c, ui = c.ui, s = task.s; this.frame('kask'); this.show(s.pic); let locked = false, hit = false; const say = this.speaker('kq_' + s.q);
    const A = answerCards(task.a, (t, sl) => c.say({ audio: clip(t).slice(6, -4) }, sl), (b, o) => {
      if (locked) return; locked = true;
      if (o.ok) { b.classList.add('ok'); if (!hit) c.record(task.item, true, BOSS_AS.king, task.ex); c.say({ audio: clip(o.en).slice(6, -4) }); return done({ right: true }); }
      b.classList.add('bad'); setTimeout(() => { b.classList.remove('bad'); b.disabled = true; }, 500); if (!hit) c.record(task.item, false, BOSS_AS.king, task.ex, o.en); hit = true;
      done({ right: false, resume: () => { locked = false; c.prompt(...P.ask); A.btns.find((x) => x.dataset.ok).classList.add('hint'); all(true); } });
    });
    ui.cards.append(A.el); const all = async (sl) => { A.stop(); await say(sl); if (!locked) A.read(sl); };
    c.setAuto((right) => { if (locked) return false; const b = A.btns.find((x) => !!x.dataset.ok === right && !x.disabled); if (!b) return false; b.click(); return true; });
    ui.again(() => all(false)); ui.slow(() => all(true)); c.prompt(esc(s.en), '', 'king-q'); c.wait(350).then(() => all(false));
  }
}

export const KINGB = {
  id: 'askar', title: 'Stop the nonsense', cheer: ['He is listening!', 'Han lyssnar!'],
  hd: (bt) => new KingLayer(bt, bt.boom), film: playFilm, dur: [1.9, 2.1], fallMs: 3400,      // dur: sekunder för blixten och för pratstormen
  lines: {
    intro: ['I talk and talk! And you listen!', 'Jag pratar och pratar! Och du lyssnar!'],
    again: ['You again? I was talking!', 'Du igen? Jag pratade ju!'],
    phase: [['And another thing! And another!', 'Och en sak till! Och en till!'], ['Now I ask you! Can you talk?', 'Nu frågar jag dig! Kan du prata?']],
    right: [['Oh! Is it?', 'Åh! Är det så?'], ['Hm. You are right.', 'Hm. Du har rätt.'], ['What did I say?', 'Vad sa jag?']],
    wrong: [['Ha! You did not listen!', 'Ha! Du lyssnade inte!'], ['Blah blah blah!', 'Bla bla bla!']],
    win: ['Oh! You are listening. Thank you!', 'Åh! Du lyssnar. Tack!'],
    lose: ['Nobody can stop me! Come back!', 'Ingen kan stoppa mig! Kom tillbaka!'],
  },
  make: (ctx) => new King(ctx),
};
