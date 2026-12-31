// Striden i stadsvärlden: det engelska spelets Battle, oförändrad, med egen hjälte och egna krafter (../stil/).
// Inget under game/ ändras. Tre omvägar behövs för att det ska gå utifrån:
//   1. battle.js ritar hjälten själv. Under bildrutan låtsas hjälten vara i den släckta halvan av en blinkning (deadAt), och
//      musikern ritas i stället när striden frågar efter fienderna (alive), alltså bakom fienderna men framför bakgrunden.
//   2. Det som ska ligga framför fienderna ritas när bilden målas (g.paint).
//   3. Fienderna lyfts och skakas av kraften i drawFoe, som main.js lägger runt varje fiendes egen draw.
import { Battle } from '../../battle.js';
import { ramp } from '../../pixel.js';
import * as R from '../../rules.js';
import { kitOf, instOf } from '../stil/items.js';
import { drawMusician, timing } from '../stil/scene.js';
import { SPELL, FAVORIT, colorOf, powerOf, drawLaunch, drawSpell, foePose } from '../stil/spells.js';
import { PLAY, TIERS } from '../stil/arsenal.js';
import { cityBackdrop, cityAmbient } from './stad.js';
import { bunkerBackdrop, bunkerAmbient } from './bunker.js';
import { natBackdrop, natAmbient } from './nat.js';
import { tornBackdrop, tornAmbient } from './torn.js';
import { okenBackdrop, okenAmbient } from './oken.js';
import { pip, alma, ulv, kaja, tagg } from './figurer.js';
import { sjunkBackdrop, sjunkAmbient } from './sjunk.js';
import { frostBackdrop, frostAmbient } from './frost.js';
import { rotBackdrop, rotAmbient } from './rot.js';
import { tivoliBackdrop, tivoliAmbient } from './tivoli.js';
import { borgBackdrop, borgAmbient } from './borg.js';
import { ruleOf, sparSlag } from './bag.js';
import { T, spellName } from './text.js';
import { knapp } from './knappar.js';
import { heard } from '../audio.js';

const HIT = { strale: [0.62, 0.8], blixt: [0.24, 0.66], is: [0.62, 0.82], mark: [0.64, 0.8], tanke: [0.57, 0.78], vind: [0.62, 0.86], eld: [0.62, 0.78], skugga: [0.64, 0.82] };
const SPEED = [1, 1.15];                                                  // solot spelas lite fortare än i provet, så att nästa fråga inte dröjer
// Skadan för en uppgift med tyngd 1, 2 och 3. Tiden är ungefär 1, 2 och 3,5, så en lång uppgift lönar sig nästan lika bra per minut.
export const TYNGD = [1, 1, 1.7, 2.5];
export const tyngd = (t) => TYNGD[Math.max(1, Math.min(3, Math.round((t && t.weight) || 1)))];
// Vännerna i sista striden: ritning, plats från hjälten, storlek och pose, i den ordning de kommer.
const BANDET = [[pip, -26, 0.8, { sken: 4, glad: true }], [alma, 26, 0.62, { spelar: true }], [ulv, -46, 0.62, { spelar: true }], [kaja, 46, 0.62, { spelar: true }], [(g, t, p) => tagg(g, t, p, { mask: false }), 66, 0.56, {}]];
export const LAND = { stad: [cityBackdrop, cityAmbient], oken: [okenBackdrop, okenAmbient], bunker: [bunkerBackdrop, bunkerAmbient], nat: [natBackdrop, natAmbient], torn: [tornBackdrop, tornAmbient], sjunk: [sjunkBackdrop, sjunkAmbient], frost: [frostBackdrop, frostAmbient], rot: [rotBackdrop, rotAmbient], tivoli: [tivoliBackdrop, tivoliAmbient], borg: [borgBackdrop, borgAmbient] };      // världens bakgrund och det som rör sig i den (level.land)
const WHITE = ramp('#ffffff'), NOTE = { 'Free hit!': 'free' };

export class CityBattle extends Battle {
  // o.worn: det hjälten bär (bag.js), o.hero: liv och skada, o.fights: banans fiender med värden.
  constructor(el, o) { super(el, o); Object.assign(this.run.hero, { hp: o.hero.maxHp, maxHp: o.hero.maxHp, atk: o.hero.atk }); this.dress(); this.hud(); this.$('.again').innerHTML = knapp('again'); this.$('.slow').innerHTML = knapp('slow'); this.livlina(); }
  // Livlinan: striden får aldrig bli stående (Jesper 2026-12-31: "man måste starta om det"). En gång i sekunden kollas att något
  // händer. Går en uppgift sönder, eller svarar den inte på trycken, kommer en ny fråga. Fastnar en attack går striden vidare.
  // o.onStopp(vad, sort, steg) får veta det, så att orsaken syns i loggen efteråt.
  livlina() {
    const q = this.$('.quiz'); let sist = '', sedan = performance.now(), rort = sedan, tick = sedan, last = 0, tryck = 0;
    const om = new MutationObserver(() => { rort = performance.now(); tryck = 0; }); om.observe(q, { subtree: true, childList: true, attributes: true, characterData: true });
    q.addEventListener('pointerdown', (e) => { if (!e.target.closest) return; if (e.target.closest('.cards')) tryck++; else if (e.target.closest('.speak')) last = 0; }, true);      // lyssna igen låser korten på nytt, det är inget fel
    this.liv = setInterval(() => {
      const n = performance.now(), sov = n - tick > 4000; tick = n; if (this.over) return;
      const nu = [this.phase, this.run.fi, this.anim ? this.anim.t0 : '', this.fragor].join(); if (nu !== sist || sov || this.paused || document.hidden) { sist = nu; sedan = rort = n; tryck = 0; last = 0; return; }
      if (this.phase === 'ask') {
        const last0 = !!q.querySelector('.cards.wait'); if (!last0) last = 0; else last ||= n;
        if (tryck >= 6 && n - rort > 20000 || last && n - last > 45000) { this.stopp(last0 ? 'last' : 'svararinte'); this.quiz.stop(); this.quiz.busyUntil = 0; this.ask(); }
        return;
      }
      const max = this.phase === 'wait' || this.phase === 'over' ? 15000 : this.anim ? 9000 : 7000; if (n - sedan < max) return;
      this.stopp('stod-' + this.phase); this.anim = null; if (this.quiz) this.quiz.busyUntil = 0;
      if (R.defeated(this.run)) super.finish(false); else if (this.alive().length) this.ask(); else if (this.run.fi + 1 < this.run.fights.length) this.nextFight(); else super.finish(true);
    }, 1000);
    this.stadaLiv = () => { clearInterval(this.liv); om.disconnect(); };
  }
  stopp(vad, fel) { const t = this.task || {}; console.warn('striden stod still:', vad, t.type, t.step, fel || ''); if (this.onStopp) try { this.onStopp(vad, t.type, t.step, fel); } catch { /* bara till loggen */ } }
  destroy() { if (this.stadaLiv) this.stadaLiv(); super.destroy(); }
  dress() {
    const w = this.worn; this.inst = instOf(w); this.kit = kitOf(w); this.spell = w.instrument ? w.instrument.spell : 'strale'; this.mk = null;
    this.gear = { weapon: { type: 'musik', mat: TIERS[this.inst.ti].mat, hex: SPELL[this.spell].hex || (this.inst.ti ? TIERS[this.inst.ti].glow : '#c9ced6') } };      // färgen på gnistorna när kraften träffar
  }
  nextFight() {
    if (this.run.fi === -1) this.run.fights = this.fights;                  // banans egna fiender i stället för de som det engelska spelet lottade
    if (this.quiz) this.quiz.kort = true;                                  // första frågan mot en ny fiende är kort, så att hjälten får in ett slag direkt
    super.nextFight();
    this.biome = 'city';                                                   // inga löv från skogen: stadens smådelar ritas i frame() här
    this.back = this.land[0](this.W, this.H, this.groundY, this.level.kind, 1 + this.nodeIdx * 3 + this.run.fi);
    this.bgx = this.$('.bg').getContext('2d'); this.ambient();
  }
  get land() { return LAND[this.level.land] || LAND.stad; }
  ask() {
    const kvar = this.quiz && !this.over ? this.quiz.busyUntil - performance.now() : 0;      // övningen spelar fortfarande: också första frågan mot en ny fiende väntar
    if (kvar > 50) return void setTimeout(() => { if (!this.over) this.ask(); }, Math.min(this.idleMax, kvar));
    this.fragor = (this.fragor || 0) + 1;
    for (let i = 0; i < 4; i++) try { if (!i) this.sista(); super.ask(); break; } catch (e) { this.stopp('fel', String(e && e.message || e).slice(0, 80)); if (this.quiz) this.quiz.stop(); }      // en uppgift som inte går att rita byts mot nästa
    if (this.quiz) this.quiz.kort = false;            // kort gäller bara den första frågan, också när den kom ur övningens egen kö
  }
  // Barnets egen musik slår det sista slaget (level.final = [sort, steg], plan.js). När bara så mycket är kvar som ett solo
  // brukar ta kommer den uppgiften, en gång, och slaget räcker alltid. Den kan inte bli fel.
  sista() {
    const F = this.level.final, q = this.quiz; if (!F || !q || this.slut || this.over || q.queue.length || this.run.fi < this.run.fights.length - 1) return;      // först banans nya uppgifter
    const kvar = this.kvar(); if (kvar <= 0 || kvar > this.run.hero.atk * R.K.superMult * 1.5) return;
    const [type, step] = F, st = q.state; this.slut = true; this.owned = false; q.level.types[type] = Math.max(q.level.types[type] ?? 0, step); st.step[type] = Math.max(st.step[type] || 0, step); q.queue.unshift({ type }); this.banner(T('finale'), true);
  }
  // Den sista fienden får inte falla för tidigt: banans nya uppgifter ska hinna frågas (sparSlag i bag.js), och finns det ett
  // eget slutslag ska det komma sist. Därför har skadan ett tak på varje slag mot den fienden, också på möt-kortens gratis slag.
  tak(rule, sup) {
    if (this.run.fi < this.run.fights.length - 1 || this.slut) return Infinity;
    const hp = Math.max(...R.alive(this.run).map((m) => m.hp)), n = this.quiz ? this.quiz.queue.length : 0, max = n ? sparSlag(hp, n) : this.level.final ? hp * 0.92 : Infinity;
    return max / (this.run.hero.atk * rule.hits[0] * (sup ? R.K.superMult : 1) * (R.K.spreadLo + R.K.spreadWidth));
  }
  kvar() { return R.alive(this.run).reduce((n, m) => n + m.hp, 0); }
  ambient() { this.land[1](this.bgx, this.back, this.W, this.H, this.groundY, this.now(), this.beat()); }
  // Uppgiftens puls (quiz.onPulse): bpm och starttid på ljudets klocka. pulse(0) = ingen puls, bakgrunden lever som vanligt.
  // Bakgrunden följer det som hörs just nu. Över 170 slag i minuten lyser den på vartannat slag (högst tre ljus i sekunden).
  pulse(bpm, start = 0) { this.puls = bpm > 0 ? { v: bpm / 60 / (bpm > 170 ? 2 : 1), start } : null; }
  beat() { const p = this.puls; if (!p) return null; const n = (heard() - p.start) * p.v; return n < 0 ? 0 : Math.max(0, 1 - (n % 1) * 2) ** 1.5; }
  takt() { const p = this.puls; return p ? { p: this.beat(), n: Math.max(0, Math.floor((heard() - p.start) * p.v)) } : null; }      // samma sak åt fienderna, med vilket slag det är
  hud() { super.hud(); this.$('.wave').textContent = `${T('fight')} ${this.run.fi + 1}/${this.run.fights.length}`; }
  banner(text, big, kd) { super.banner(String(text).replace(/^BOSS:/, T('boss') + ':'), big, kd); }
  note(text, color) { super.note(NOTE[text] ? T(NOTE[text]) : text, color); }
  float(text, x, y, cls) { super.float(cls === 'gold' ? String(text).replace(' gold', ' ' + T('gold')) : text === 'Phew!' ? T('phew') : text, x, y, cls); }
  // Tunga uppgifter (docs/musik/balans-strid.md). Uppgiften anger task.weight 1 (kort), 2 (mellan) eller 3 (lång), 1 om inget sägs.
  //   Rätt: skadan gånger TYNGD. Fel: ett vanligt slag, men ett halvt om minst halva uppgiften var rätt (task.part eller r.part, 0 till 1).
  //   Gratis första fel (task.slips): inget slag, men raden mot solot växer inte av det svaret. Den bryts inte heller.
  // Uppgifter utan fel svar (task.fri eller task.fritt: ett eget komp, en egen slinga): banans första blir ett solo, de andra
  //   ett vanligt slag. Tyngden räknas inte och raden mot solot rörs inte.
  onTask(r) {
    if (this.phase !== 'ask' || this.over) return; const t = this.task || {}, row = this.run.streak, own = r.right && !r.meet && !!(t.fri || t.fritt);
    if (own) { this.run.streak = this.owned ? 0 : R.K.superStreak; this.owned = true; }
    this.heft = own ? (this.slut && this.level.final[0] === t.type ? Math.max(1, this.kvar() * 1.5 / (this.run.hero.atk * R.K.superMult)) : 1) : tyngd(t); this.soft = !r.right && (r.part ?? t.part ?? 0) >= 0.5; this.load = 0; super.onTask(r); this.heft = 1;
    if (own || (r.right && t.slips && row < R.K.superStreak)) { this.run.streak = row; this.hud(); }
  }
  enemyHit(slip) { const f = this.enemy.f, a = f.atk; if (this.soft) f.atk = Math.max(1, Math.round(a / 2)); try { super.enemyHit(slip); } finally { f.atk = a; this.soft = false; } }
  charge(p) { this.load = Math.max(0, Math.min(1, p)); }                    // hur långt barnet har kommit i en lång uppgift: instrumentet laddas synligt
  // Attackerna är tysta: varken instrumentet (Jesper 2026-12-29) eller träffen (Jesper 2026-12-30) låter. Dunsen vid träffen var ett
  // trumslag, och det krockade med det som övningen spelar efter svaret.
  // Övningen spelar klart innan nästa fråga (idleMax, sekunder * 1000) och innan segerljudet: ett färdigt beat går två varv.
  get idleMax() { return 9000; }
  finish(win) {
    const kvar = win && !this.over && this.quiz ? Math.min(this.idleMax, this.quiz.busyUntil - performance.now()) : 0;
    if (kvar > 50) { this.phase = 'over'; return void setTimeout(() => super.finish(true), kvar); }
    super.finish(win);
  }

  heroAttack(sup, x = {}) {
    const inst = this.inst, spell = { id: this.spell, solo: sup }, tm = timing(inst, spell), v = SPEED[sup ? 1 : 0], al = this.alive(), rule = ruleOf(spell.id, sup, al.length, FAVORIT[inst.type] === spell.id);
    R.WEAPON_RULES.musik = rule;
    const at = Math.min(0.98, (tm.s0 + 0.02 + tm.d * HIT[spell.id][sup ? 1 : 0]) / tm.total), targets = al.slice(0, rule.cleave);
    this.act = { tm, v, spell, targets, x: targets.reduce((n, m) => n + m.x, 0) / targets.length };
    this.anim = { who: 'hero', type: 'musik', A: { shake: sup ? 6 : 2, ev: [{ at, hit: 0 }], pose: () => ({}) }, t0: this.now(), dur: tm.total / v, sup, free: !!x.free, mult: Math.min(this.tak(rule, sup), Math.max(1, x.mult || 1) * (x.free ? 1 : this.heft || 1)), fired: new Set(), D: 0 };
    if (sup) this.banner(spellName(spell.id, true) + '!', true);
  }
  // Var i attacken vi är: u = sekunder sedan den började, q = kraftens eget förlopp (0 till 1). null när ingen attack pågår.
  phaseNow() { const a = this.anim, c = this.act; if (!a || a.who !== 'hero' || !c) return null; const u = (this.now() - a.t0) * c.v; return { ...c, u, q: (u - c.tm.s0 - 0.02) / c.tm.d }; }
  frame() {
    if (this.paused || !this.g || !this.back) return super.frame();
    this.hookPaint(); this.fnow = this.now(); this.live = this.phaseNow(); this.inFrame = true; this.drawn = false;
    const real = this.dead = this.hero.deadAt, hide = this.hero.deadAt = this.now() - 0.125;
    try { super.frame(); } finally { this.inFrame = false; if (this.hero.deadAt === hide) this.hero.deadAt = real; }
    if (!this.over) this.ambient();
    const dim = this.live ? foePose(this.live.spell.id, this.live.spell.solo, this.live.q).dim : 0, f = dim > 0.01 ? `brightness(${(1 - dim * 1.2).toFixed(2)})` : '';
    if (f !== this.dimmed) this.$('.bg').style.filter = this.dimmed = f;
  }
  alive() { const al = super.alive(); if (this.inFrame && !this.drawn) { this.drawn = true; this.safe(() => this.drawBehind(this.g)); } return al; }
  safe(fn) { try { fn(); } catch (e) { if (!this.oerr) { this.oerr = 1; console.error(e); } } }
  spellArgs() { const P = this.live, h = this.enemy.f.def.h; return { a: this.muzzle || [this.heroX + 20, this.groundY - 30], b: [P.x, this.groundY - h * 0.5], gy: this.groundY, W: this.W, H: this.H, t: this.fnow, ti: this.inst.ti, type: this.inst.type }; }
  drawBehind(g) {
    const now = this.fnow, P = this.live, a = this.anim, H = this.hero;
    if (this.level.band) this.vanner(g, now);
    if (P) drawSpell(g, P.spell.id, P.spell.solo, P.q, this.spellArgs(), 'back');
    if (this.dead && Math.floor((now - this.dead) * 12) % 2) return;
    const guard = a && a.who === 'enemy' && a.guard ? this.guardPose(a.guard, Math.min(1, (now - a.t0) / a.dur)) : {}, hurt = Math.max(0, 1 - (now - H.hurtAt) / 0.25);
    let p = null;                                                          // hur långt spelrörelsen har kommit (samma räkning som fight i scene.js)
    if (P && P.u < P.tm.end) { const { D, s0, end } = P.tm, u = P.u; p = !P.spell.solo || u < s0 ? u / D : u > end - 0.3 * D ? 1 - (end - u) / D : PLAY[this.inst.type].hits[0] + ((u - s0) % 0.42) / 0.42 * 0.34; }
    g.push(Math.round(this.heroX - 38.5 + (guard.dx || 0) - hurt * 5), Math.round(this.groundY - 61 + (guard.dy || 0))); g.flash = now < H.flashUntil;
    this.muzzle = drawMusician(g, this.profile.look, this.kit, this.inst, { t: now, p, noShadow: true }); g.flash = false; g.pop();
  }
  // Sista striden: vännerna från de andra världarna hoppar in bakom hjälten, en i taget medan kejsaren tappar liv (banan har band: true).
  vanner(g, now) {
    if (this.run.fi < this.run.fights.length - 1) return; const tot = this.bossMax ??= Math.max(1, this.kvar()), n = 1 + Math.floor((1 - this.kvar() / tot) * 5.5); this.komna ||= [];
    BANDET.forEach(([rita, x, k, pose], i) => {
      if (i >= n) return; const t0 = (this.komna[i] ??= now + 0.6), u = Math.min(1, Math.max(0, (now - t0) / 0.7)); if (u <= 0) return;
      g.push(Math.round(this.heroX + x - (1 - u) * 90), Math.round(this.groundY - 6 - Math.sin(u * Math.PI) * 30 - (u >= 1 ? Math.abs(Math.sin(now * 3 + i)) * 1.5 : 0)), 0, k); rita(g, now + i, { attack: 0, hurt: 0, ...pose }); g.pop();
    });
  }
  drawFront(g) {
    if (this.load > 0 && this.phase === 'ask' && this.muzzle) this.drawLoad(g);
    const P = this.live; if (!P || P.q <= 0) return; const s = this.spellArgs(), { id, solo } = P.spell, rp = colorOf(id, this.inst.ti), pw = powerOf(this.inst.type, id, this.inst.ti, solo);
    for (let i = 0; i < (solo ? 5 : 1); i++) drawLaunch(g, this.inst.type, s.a, (P.u - P.tm.s0 - i * 0.42) / 0.32, rp, pw * (solo ? 1.1 : 0.9));
    drawSpell(g, id, solo, P.q, s, 'front');
  }
  drawLoad(g) {                                                            // gnistor som samlas runt instrumentet, fler ju längre barnet har kommit
    const [x, y] = this.muzzle, rp = colorOf(this.spell, this.inst.ti), n = Math.round(2 + this.load * 8), t = this.fnow; g.begin();
    for (let i = 0; i < n; i++) { const v = t * (1.6 + this.load) + i * 6.283 / n, r = 7 + this.load * 5 + Math.sin(t * 5 + i * 2) * 1.5; const k = 0.8 + this.load * 0.7; g.ell(x + Math.cos(v) * r, y + Math.sin(v) * r * 0.75, k, k, i % 3 ? rp : WHITE, false, null, 4); }
    const c = 1 + this.load * 3; g.ell(x, y, c, c, WHITE, false, null, 5); g.end({ outline: false, edge: false });
  }
  hookPaint() { const g = this.g; if (g.v1) return; g.v1 = true; const paint = g.paint.bind(g); g.paint = (ctx) => { this.safe(() => this.drawFront(g)); paint(ctx); }; }
  // En fiende, med det som kraften gör med den. Vilken medlem det är syns på tiden (battle.js lägger till m.ph).
  drawFoe(f, g, t, pose) {
    const k = f.tier === 'boss' ? this.krymp(f.h) : 1; if (k > 0.99) return this.gung(f, g, t, pose); g.push(0, 0, 0, k); try { this.gung(f, g, t, pose); } finally { g.pop(); }
  }
  // På en liggande telefon är scenen så låg att bilden beskärs upptill, och en stor boss hamnar med huvudet bakom livmätaren. Då ritas den mindre.
  krymp(h) {
    const nu = performance.now(); if (nu > (this.matt || 0)) {
      this.matt = nu + 400; const sc = this.$('.scene').getBoundingClientRect(), s = Math.max(sc.width / this.W, sc.height / this.H), hud = this.$('.hud').getBoundingClientRect().height;
      this.syns = sc.height ? this.groundY - Math.max(0, this.H - sc.height / s) - hud * 0.75 / s : h;
    }
    const mal = Math.max(0.6, Math.min(1, this.syns / h)); return (this.kr = this.kr === undefined ? mal : this.kr + (mal - this.kr) * 0.1);
  }
  gung(f, g, t, pose) {
    if (this.puls) { const q = this.takt(); g.push(0, -q.p * 2.2); this.monster(f, g, t, { ...pose, puls: q }); return g.pop(); }      // under en taktuppgift studsar alla i takt
    this.monster(f, g, t, pose);
  }
  monster(f, g, t, pose) {
    const P = this.live, m = P && this.enemy.members.reduce((b, x) => (Math.abs(this.fnow + x.ph - t) < Math.abs(this.fnow + b.ph - t) ? x : b));
    if (!P || !P.targets.includes(m)) return f.draw(g, t, pose);
    const o = foePose(P.spell.id, P.spell.solo, P.q), fl = g.flash; g.push(o.dx, o.dy - f.h / 2, o.rot, o.k); g.push(0, f.h / 2); g.flash = fl || o.flash;
    f.draw(g, t, { ...pose, hurt: Math.max(pose.hurt || 0, o.hurt) }); g.flash = fl; g.pop(); g.pop();
  }
}
