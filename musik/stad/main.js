// Musikspelets världar: Roststaden och Motoröknen. Skalet: vem som spelar, karta, strid, resultat, prylar och butik.
// Samma skärmar, namn och ordning som det engelska spelets main.js, och samma karta, strid och utseende: filerna under game/
// läses in oförändrade. Eget här: monster.js och oken-monster.js, stad.js och oken.js (bakgrunder), banor.js, plan.js, bag.js (nivå, guld, fiender), strid.js och karta/.
// Övningarna kommer från ../ovning/ och sakerna från ../stil/. Allt sparas i webbläsaren (localStorage) och dessutom i samma
// händelselogg som det engelska spelet (synk.js), så att framstegen följer med mellan enheter när föräldern har loggat in.
// Barnet kommer hit från den gemensamma startsidan (game/start/) och väljer spelare här. En nyskapad spelare står i adressen (?p=1 till 3).
import { playFilm } from './film.js';
import { FILMER } from './film-scener.js';
import { loadArt } from '../../battle.js';
import { Sharp } from '../../sharp.js';
import { G, ramp } from '../../pixel.js';
import { HAIR_STYLES } from '../../hero.js';
import * as A from '../audio.js';
import { EarQuiz, prewarm } from '../ovning/ear.js';
import { SLOTS4, SLOT4, BY4, kitOf, instOf } from '../stil/items.js';
import { TIERS, make, drawInstrument } from '../stil/arsenal.js';
import { SPELL } from '../stil/spells.js';
import { drawMusician, fight, LOOKS, W as SW, H as SH, GY } from '../stil/scene.js';
import { FOES } from './monster.js';
import { VARJE_FOE } from './alla-foes.js';
import { CityBattle, LAND } from './strid.js';
import { VARLDAR } from './banor.js';
import { nivaAv } from './plan.js';
import * as B from './bag.js';
import { T, lang, tierName, itemName, slotName, spellName, hairName } from './text.js';
import * as D from '../../start/gemensam.js';
import { skicka, hamta } from './synk.js';
import { buhne, musiktitel } from '../../start/scen.js';

// ?demo: en enda provspelare med allt öppet, i en egen sparfil och utan synk (Jespers egen provspelare, 2026-12-30). ?alla: samma sak för alla tre.
const Q = new URLSearchParams(location.search), DEMO = Q.has('demo'), ALL = DEMO || Q.has('alla'), KEY = 'musik-stad' + (DEMO ? '-demo' : ALL ? '-alla' : ''), DEMONAMN = 'Jesper';
const $ = (id) => document.getElementById(id), fmt = (n) => Math.round(n).toLocaleString('sv-SE'), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Tre spelare i en fast ordning, samma som i det engelska spelet. Namnen står aldrig i koden: de kommer ur loggen (gemensam.js).
const S = JSON.parse(localStorage.getItem(KEY) || 'null') || { profiles: [0, 1, 2].map((i) => ({ name: '', look: { ...LOOKS[i] } })) };
// Den fjärde platsen är provspelaren Demo, som i det engelska spelet: bakom ett lösenord, med allt öppet, och med i synken (m4).
if (!ALL && S.profiles.length < 4) S.profiles.push({ name: 'Demo', look: { skin: '#e9b48c', hair: '#17171d', style: 'undercut' } });
if (!ALL) S.profiles[3].demo = true; const BARN = S.profiles.slice(0, 3);
S.profiles.forEach(B.init); if (DEMO) { S.profiles[0].name ||= DEMONAMN; S.profiles[0].egen = true; }
// Varje bana räknas som klarad, också banor som har kommit till sedan sparfilen gjordes.
if (ALL) for (const p of S.profiles) { for (const v of VARLDAR) p.done[v.id] = v.banor.map((_, i) => Math.max(1, (p.done[v.id] || [])[i] || 0)); if (p.oppnad !== 2) { p.oppnad = 2; p.xp = Math.max(p.xp, 42 * B.LVL); p.gold = Math.max(p.gold, DEMO ? 30000 : 9000); } }      // ?alla: allt öppet, för den som vill titta runt
// Fyller på Demo när den väljs: alla banor klarade, hög nivå och gott om guld. Två enheter som fyller på samtidigt ger dubbelt, så det rättas också neråt.
function demoFyll(p) {
  for (const v of VARLDAR) p.done[v.id] = v.banor.map((_, i) => Math.max(1, (p.done[v.id] || [])[i] || 0));
  if (p.xp < 42 * B.LVL || p.xp > 60 * B.LVL) p.xp = 42 * B.LVL; if (p.gold < 5000 || p.gold > 60000) p.gold = 30000;
}
let P = null, MAP = null, screen = 'who', battle = null, quiz = null, auto = false, toastT;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fullt eller avstängt: spelet går ändå */ } if (redo && screen !== 'battle') sand(); };
// Synken: sand() skriver det som är nytt till loggen, tagEmot() läser in loggen (aldrig mitt i en strid). Av vid ?alla och när en robot spelar.
let redo = false; const START = new URL('../../start/', import.meta.url).href;
function sand() { if (!redo || ALL || auto) return; let n = 0; S.profiles.forEach((p, i) => { n += skicka(D.sync, i, p); }); if (n) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* se save */ } }
function tagEmot() {
  if (!ALL) hamta(D.sync, 3, S.profiles[3]);
  BARN.forEach((p, i) => { const s = D.spelare(i); p.kant = DEMO ? '' : s.namn; if (!ALL) hamta(D.sync, i, p); if (!p.egen) p.look = { ...s.look }; }); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* se save */ }
}
const nameOf = (p) => p.kant || p.name || `${T('player')} ${S.profiles.indexOf(p) + 1}`;

function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); screen = id; }
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }

// ---------- Introfilmen, och små ljud i menyerna och vid slutet av en strid ----------
// En kort film (film.js, film-scener.js) första gången en spelare kommer till en värld. Rösten står i voice/, en fil per scen.
// P.intro = true är från tiden med bara en värld.
const rost = {}; let filmen = null, talar = null;
const klipp = (id) => (rost[id] ??= (async () => A.decode(await (await fetch(new URL(`voice/${id}.mp3`, import.meta.url))).arrayBuffer()))().catch((e) => { console.warn('introrösten', id, e); return null; }));
function saga(id) {                                                             // spelar en replik, och tystar den förra
  const nu = (saga.n = (saga.n || 0) + 1);
  if (talar) { try { talar.stop(); } catch { /* redan slut */ } } talar = null; if (!id || lang !== 'sv') return; 
  klipp(id).then((r) => { if (!r || nu !== saga.n || !filmen) return; const ctx = A.context(); talar = ctx.createBufferSource(); talar.buffer = r; talar.connect(A.output() || ctx.destination); talar.start(ctx.currentTime + 0.25); });
}
async function visaFilm(k) {                                                    // k = världens plats, eller en films namn ('slutet')
  const V = VARLDAR[k], F = FILMER[V ? V.id : k]; if (!F || filmen) return; filmen = () => {}; if (lang === 'sv') F.scener.forEach((s) => klipp(s.id));
  for (let i = 0; i < 8 && !A.ready(); i++) await new Promise((r) => setTimeout(r, 100));                             // ljudet vaknar strax efter trycket
  const w = B.wornOf(P); try { filmen = playFilm(document.body, F, { hero: { look: look(P), kit: kitOf(w), inst: instOf(w) }, voice: saga, A, lang, onDone() { filmen = null; saga(null); for (const s of F.scener) delete rost[s.id]; } }); } catch (e) { filmen = null; throw e; }
}
function introFilm(k) {
  const V = VARLDAR[k]; if (P.intro === true || !P.intro) P.intro = P.intro ? { staden: 1 } : {}; if (!V || P.intro[V.id] || auto) return; P.intro[V.id] = 1; save(); visaFilm(k);
}
// Filmen efter en slutboss: nästa världs intro, eller slutfilmen efter den sista världen. Provspelaren ser den varje gång.
function efterBossen(k) {
  if (k < VARLDAR.length - 1) { if (P.demo || DEMO) visaFilm(k + 1); else if (here() > k) introFilm(k + 1); return; }
  if (auto || (!P.demo && !DEMO && P.intro && P.intro.slutet)) return; if (P.intro === true || !P.intro) P.intro = { staden: 1 }; P.intro.slutet = 1; save(); visaFilm('slutet');
}
const sfx = (kind) => { if (kind === 'wrong' || kind === 'win') A.fx(kind); };        // 'good' är tyst med flit: det plinget krockar med tonerna i frågorna

// ---------- Hjälten på menyerna ----------
const PW = 92, PH = 83, STONE = ramp('#7c84a6'), stages = [];                // figuren är ritad i en ruta på 80 x 72; instrument och vingar sticker ut
const look = (p) => p.look;
function hero(g, p, extra, o = {}) { const w = B.wornOf(p, extra); drawMusician(g, look(p), kitOf(w), instOf(w), { t: 0.9, noShadow: true, ...o }); }
function stage(canvas, get, ped) { canvas.width = PW * 3; canvas.height = PH * 3; stages.push({ canvas, get, ped, g: new Sharp(PW, PH, 3) }); }
setInterval(() => {
  const t = performance.now() / 1000;
  for (const s of stages) { if (!s.canvas.offsetParent) continue; const [p, extra] = s.get(); if (!p) continue; s.g.clear(); s.g.push(8, 10); if (s.ped) { s.g.begin(); s.g.ell(38.5, 65.5, 23, 5.6, STONE, true); s.g.end(); } hero(s.g, p, extra, { t }); s.g.pop(); s.g.paint(s.canvas.getContext('2d')); }
  if (screen === 'shop') shopTick(t);
}, 60);

// ---------- Vem spelar ----------
function renderWho() {
  const list = $('who-list'); list.innerHTML = ''; stages.length = 0; stage($('gear-hero'), () => [P, gSel]);
  const finns = D.aktiva(), barn = DEMO ? [BARN[0]] : ALL || !finns.length ? BARN : finns.map((i) => BARN[i]), visa = !ALL && D.demoSyns() ? [...barn, S.profiles[3]] : barn;      // bara spelare som finns
  for (const p of visa) {
    const b = document.createElement('button'), c = document.createElement('canvas'), sm = document.createElement('small'); stage(c, () => [p], true);
    sm.textContent = `${T('level')} ${B.levelOf(p)}`; b.append(c, nameOf(p), sm);
    if (p.demo) { const las = document.createElement('i'); b.className = 'demo'; las.className = 'lock'; las.textContent = '🔒'; sm.textContent = T('alltoppet'); b.append(las); }
    b.onclick = () => { if (p.demo) { if (!D.lasUppDemo(T('demoord'), () => toast(T('felord')))) return; demoFyll(p); save(); } A.unlock(); P = p; enterMap(true); if (!p.demo) introFilm(here()); }; list.append(b);
  }
  if (barn.length < 3 && !DEMO) { const b = document.createElement('button'), i = document.createElement('i'); b.className = 'ny'; i.textContent = '+'; b.append(i, T('nyspelare')); b.onclick = () => { sand(); D.sync.push(); location.href = START + '?ny=musik'; }; list.append(b); }
}

// ---------- Karta ----------
const doneOf = (i, k = 0) => B.doneOf(P, k, i), shopOpen = (k = 0) => !!doneOf(0, k), clear = (k) => B.clear(P, k);
const here = () => { const k = VARLDAR.findIndex((_, i) => !clear(i)); return k < 0 ? VARLDAR.length - 1 : k; };      // världen som spelaren är i nu: den första som inte är klar
// Går hämtningen fel (nätet hackade) glöms försöket, så att nästa tryck hämtar på nytt. Adressen får ett nummer vid omförsök, för en
// webbläsare kan minnas att en modul misslyckades.
let alla = null, omgang = 0; const ovningar = () => (alla ??= import('../ovning/alla.js' + (omgang ? '?' + omgang : '')).catch((e) => { alla = null; omgang++; throw e; }));            // alla övningstrådar. Läses in i bakgrunden på kartan.
window.GAME = {
  mapReady(m) { MAP = m; if (P) syncMap(true); },
  play(k, i, node) {
    if (!VARLDAR[k]) return toast(T('soon'));
    if (node.type === 'shop') return openShop(k);
    if (node.type === 'chest') { if (doneOf(i, k)) return toast(T('empty')); const g = B.openChest(P, k); save(); toast(`${T('chest')} ${fmt(g)} ${T('gold')}!`); MAP.state.gold = P.gold; MAP.finish(k, i, 1); return pushMap(); }
    startBattle(i, node, null, k);
  },
  view() {}, card() {}, goal() {}, practice() {},
};
function mapHero() { const g = new G(40, 38), c = document.createElement('canvas'); g.push(0, 0, 0, 0.5); hero(g, P); g.pop(); c.width = 40; c.height = 38; g.paint(c.getContext('2d')); MAP.setHero(c, 19, 31); }
function pushMap() {
  MAP.state.gold = P.gold; const lv = B.levelOf(P), worlds = {};
  MAP.worlds.forEach((w, k) => { worlds[w.id] = { best: -1, gate: null, side: [], nodes: w.nodes.map((nd, i) => (!VARLDAR[k] ? {} : i === VARLDAR[k].kista ? { gold: B.chestGold(k), ny: B.ny(P, k, i) } : { ny: B.ny(P, k, i), stars: doneOf(i, k), rec: Math.min(VARLDAR[k].banor[i].rec, B.levelOf(P)), f: doneOf(i, k) && B.replayFactor(P, k, i) < 0.6 ? 0.5 : 1, bonus: doneOf(i, k) ? 0 : B.levelGold(k, i, true) })) }; });
  VARLDAR.forEach((V, k) => { worlds[V.id].side = [{ shop: { sells: `${T('gear').toLowerCase()} i ${tierName(B.tierAt(lv)).toLowerCase()}`, fresh: shopOpen(k) && (B.shelf(P), !P.shelf.seen) } }]; });
  MAP.setInfo({ level: lv, free: 0, worlds }); MAP.updateHud(); renderBar(); save();
}
function syncMap(jump) { mapHero(); MAP.load(Object.fromEntries(VARLDAR.map((V, k) => [V.id, B.karta(P, k)])), P.gold); pushMap(); if (jump) MAP.setView('world', here(), true); ovningar().catch(() => {}); }
function enterMap(jump) { pagar(null); if (quiz) quiz.stop(); if (battle) battle.destroy(); battle = quiz = null; $('result').hidden = true; show('map'); renderBar(); if (!$('map-frame').src) $('map-frame').src = 'karta/index.html' + (lang === 'en' ? '?lang=en' : ''); else if (MAP) syncMap(jump); }
// Trådvyn (tradvy.js) finns bara för provspelaren: alla trådar, hur de ligger i världarna, och varje steg att prova.
let vyn = null; const provspelare = () => !!(P && P.demo) || DEMO;
async function openTradar() {
  if (!provspelare()) return;
  A.unlock(); let O, M; try { O = await ovningar(); M = await import('./tradvy.js'); } catch (e) { console.warn('trådvyn', e); return toast(T('intehamtad')); }
  show('tradar'); if (vyn) return vyn.rita();
  vyn = M.tradVy($('tradar'), { hem: () => enterMap(false), spela: (k, i) => startBattle(i, MAP.worlds[k].nodes[i], null, k), film: visaFilm, A, EarQuiz: O.EarQuiz, TRADAR: O.TRADAR, SORTS: O.SORTS, prewarm });
}
function renderBar() {
  $('b-trad').hidden = !provspelare(); $('b-trad').onclick = openTradar;
  $('me-name').textContent = nameOf(P); $('me-lw').textContent = T('level'); $('me-level').textContent = B.levelOf(P); $('me-xp').style.width = 100 * (P.xp % B.LVL) / B.LVL + '%';
  const cv = (id, w, h, draw) => { const c = $(id), g = new Sharp(w, h, 3); c.width = w * 3; c.height = h * 3; draw(g); g.paint(c.getContext('2d')); };
  cv('b-gear-c', 24, 24, (g) => { fitInstrument(g, instOf(B.wornOf(P)), 24); });
  cv('b-who-c', 40, 24, (g) => BARN.forEach((p, i) => { g.push(i * 12 - 15, 2, 0, 0.55); hero(g, p); g.pop(); }));
}

// ---------- Strid ----------
// Provspelaren (Demo, ?demo) möter varje bana så som ett barn gör första gången: banans nya steg är nya, med sina möt-kort, och det
// gamla sitter. Annars hoppas allt över som provspelaren redan har klarat, och de lätta första stegen syns aldrig. Läget börjar om i varje
// bana. Det som inte är läge (eget komp, mätningar) sparas som vanligt. Hjälten slåss med den styrka som just den banan är gjord för (rec):
// på nivå 43 tar en strid slut efter ett par frågor, och det mesta i banan hinner aldrig komma.
const LAGE = ['step', 'streak', 'fel', 'seen', 'klar', 'sist', 'svar', 'nr'];
function demoLage(p, level) {
  const E = { ...p.ear, step: {}, streak: {}, fel: {}, seen: {}, klar: {}, sist: {}, svar: {}, nr: 5 };
  for (const t in level.types) {
    const nya = (level.nya || []).filter((n) => n[0] === t).map((n) => n[1]), forst = nya.length ? Math.min(...nya) : null; if (forst !== null && level.fresh.includes(t)) continue;
    const kan = forst === null ? level.types[t] : forst - 1; E.step[t] = kan; E.seen[t] = 1; E.sist[t] = 5; E.klar[t + '@' + kan] = 2;
  }
  return E;
}
const DEFS = Object.fromEntries(Object.entries(VARJE_FOE).map(([k, f]) => [k, { ...f, name: T(f.name), draw: (g, t, pose) => (battle ? battle.drawFoe(f, g, t, pose) : f.draw(g, t, pose)) }]));
// Spår av det som gick fel, så att det går att se i loggen efteråt: när striden fick hjälp av livlinan (stopp), när ljudet fick göras om
// (ljud), fel i koden (fel) och när en strid slutade med att spelet startades om (omstart). Bara det senaste av varje, med ett antal.
function handelse(slag, x, p = P) { if (!p || auto) return; const M = (p.ear.matt ||= {}), f = M[slag]; M[slag] = { ...JSON.parse(JSON.stringify(x)), n: ((f && f.n) || 0) + 1, nar: Date.now() }; save(); }
const PAGAR = KEY + '-pagar', pagar = (x) => { try { if (x && !auto) localStorage.setItem(PAGAR, JSON.stringify({ ...x, p: S.profiles.indexOf(P), nar: Date.now() })); else localStorage.removeItem(PAGAR); } catch { /* bara spår */ } };
try { const x = JSON.parse(localStorage.getItem(PAGAR) || 'null'); localStorage.removeItem(PAGAR); if (x && S.profiles[x.p] && Date.now() - x.nar < 30 * 60e3) handelse('omstart', { bana: x.v + ':' + x.i, efter: Math.round((Date.now() - x.nar) / 1000) }, S.profiles[x.p]); } catch { /* bara spår */ }
let felN = 0; const felet = (m) => { if (felN++ < 5) handelse('fel', { m: String(m).slice(0, 120), bana: battle ? 1 : 0 }); };
addEventListener('error', (e) => { if (e.message) felet(e.message + ' ' + String(e.filename || '').split('/').pop() + ':' + e.lineno); }); addEventListener('unhandledrejection', (e) => felet(e.reason && e.reason.message || e.reason));
A.onOm((varfor) => handelse('ljud', { varfor, bana: battle ? 1 : 0 }));
async function startBattle(i, node, prov, k = 0) {                                  // prov = en bana ur övningarnas trådar i stället för banans egen (bara STAD.trad)
  A.unlock();
  try { await loadArt(); await ovningar(); } catch (e) {                            // utan nät: säg det, och ladda om sidan om det inte går fast nätet är tillbaka
    console.warn('banan gick inte att hämta', e); toast(T('intehamtad')); if (screen === 'result' || !$('result').hidden) enterMap(false);
    if (omgang > 1) fetch(new URL('../../version.json', import.meta.url), { cache: 'no-store' }).then((r) => { if (r.ok) { save(); location.reload(); } }).catch(() => {}); return;
  }
  const V = VARLDAR[k], L = V.banor[i], level = { ...(prov || nivaAv(L.bana, (await ovningar()).level)), kind: L.kind, land: V.land, band: !prov && L.band, final: !prov && L.bana.final }, lv = B.levelOf(P), worn = B.wornOf(P); prewarm(Object.keys(level.types), 250);
  if (battle) battle.destroy(); show('battle');
  const prova = P.demo || DEMO, lage = prova ? demoLage(P, level) : P.ear; if (prova) delete level.ikapp;          // Demo provar banan som planen har den, utan att lära ut det som saknas först (ikapp i ovning/bas.js)
  quiz = new EarQuiz({ level, state: lage, save: prova ? () => { for (const x in lage) if (!LAGE.includes(x)) P.ear[x] = lage[x]; save(); } : save }); const mine = quiz;
  pagar({ v: V.id, i }); battle = new CityBattle($('battle-root'), { onStopp: (vad, sort, steg, fel) => handelse('stopp', { vad, sort, steg, fel, bana: V.id + ':' + i }),  profile: { name: nameOf(P), look: look(P), level: lv, eq: {} }, worn, hero: prova ? B.expected(L.rec) : B.stats(lv, worn), fights: B.foes(k, i, DEFS, P), worldIdx: 50, nodeIdx: i, node: { type: node.type, name: node.name, rec: L.rec, ease: 1, waves: L.fights.map((f) => f[0]) }, level,
    words: [], quiz, mini: false, play: () => Promise.resolve(), sfx, voiceIdle: () => mine.idle(), onEnd: (r) => endBattle(r, i, node, k) });
  battle.$('.flee').textContent = T('giveup'); const tint = document.createElement('div'); tint.className = V.land + '-tint'; battle.$('.scene').insertBefore(tint, battle.$('.floaters'));
  quiz.onSlip = (task) => { if (task) task.slips = (task.slips || 0) + 1; if (battle) battle.note(T('oops'), '#ffe14d'); }; quiz.onProgress = (p) => battle && battle.charge(p); quiz.onPulse = (bpm, start) => battle && battle.pulse(bpm, start); if (auto) autoSolve(battle);
}
function dialog(cls, title, stars, lines, acts) {
  const el = $('result'); el.className = cls; el.hidden = false; el.querySelector('h2').textContent = title; el.querySelector('.stars').innerHTML = stars; el.querySelector('.lines').innerHTML = lines; const box = el.querySelector('.acts'); box.innerHTML = '';
  for (const [label, c, fn] of acts) { const b = document.createElement('button'); b.className = 'btn ' + c; b.textContent = label; b.onclick = () => { el.hidden = true; fn(); }; box.append(b); }
}
function endBattle(r, i, node, k) {
  pagar(null);  quiz.stop(); const lv0 = B.levelOf(P), st0 = B.stats(lv0, B.wornOf(P)), V = VARLDAR[k], got = B.settle(P, k, i, r); sand(); const lv1 = B.levelOf(P), up = lv1 > lv0, boss = !!V.banor[i].boss; B.shelf(P); save();
  const toMap = () => { enterMap(false); if (r.win && MAP) { MAP.finish(k, i, doneOf(i, k)); pushMap(); if (boss) setTimeout(() => screen === 'map' && efterBossen(k), 3500); } };
  if (r.gaveUp) return toMap(); sfx(r.win ? 'win' : 'wrong');
  const go = (fn) => () => (up ? levelUp(lv0, st0, fn) : fn());
  dialog((r.win ? 'win' : 'lose') + (boss && r.win ? ' boss' : ''), T(r.win ? (boss ? V.won : 'won') : 'lost'), r.win ? [0, 1, 2].map((s) => (s < r.stars ? '★' : '<i>★</i>')).join('') : '',
    (r.win ? `${T('wonAt')} ${esc(node.name)}.` : `${T('reached')} ${Math.min(r.kills + 1, r.fights)} ${T('of')} ${r.fights}. ${T('keep')}`) + `\n<b>+${fmt(got.gold)} ${T('gold')}</b>   <b>+${got.xp} XP</b>` + (r.win && got.f < 0.6 ? `\n${T('tired')}` : ''),
    [...(r.win ? [] : [[T('again'), '', go(() => startBattle(i, node, null, k))]]), [T('map'), r.win ? '' : 'alt', go(toMap)]]);
}
function levelUp(lv0, st0, then) {
  const lv = B.levelOf(P), now = B.stats(lv, B.wornOf(P)), t = B.tierAt(lv), fresh = t > B.tierAt(lv0) && shopOpen(); sfx('win');
  dialog('level', T('up'), `<span class="lvnum">${lv}</span>`, `<span class="gain">⚔ ${T('attack')} <b>${st0.atk}</b> → <b class="up">${now.atk}</b></span>\n<span class="gain">♥ ${T('health')} <b>${st0.maxHp}</b> → <b class="up">${now.maxHp}</b></span>\n` + (fresh ? `<b class="medal">${T('newTier')}: ${tierName(t)}!</b>` : T('stronger')),
    fresh ? [[T('toShop'), 'big', () => { then(); openShop(shopOpen(here()) ? here() : 0); }], [T('map'), 'alt', then]] : [[T('yes'), '', then]]);
}

// ---------- Bilderna på sakerna ----------
// Ett instrument ritas för sig. Kläder, huvudbonad och tillbehör ritas på en hjälte, inzoomat på det som saken ändrar.
const ICON = {}, BG = ['#4a4666', '#4f5a7c', '#5a6c8e', '#7a6038', '#2f5a6a', '#3a4a8c', '#6a2f2a', '#2c1f4e', '#5a4a86', '#3a2f6e'];
const CROP = { klader: [16, 32, 40], huvud: [18, 4, 40], tillbehor: [2, 4, 66] };
// Ritar ett instrument så stort som det får plats i en ruta på n x n: skrotet är litet i handen, men ska synas på bilden.
const FIT = {};
function fitInstrument(g, it, n) {
  const key = it.type + it.ti; if (!FIT[key]) { const m = 120, q = new Sharp(m, m, 1), c = document.createElement('canvas'); c.width = c.height = m; drawInstrument(q, make(it.type, it.ti), m / 2, m / 2, { t: 0.4, k: 1 }); const x = c.getContext('2d'); q.paint(x); const d = x.getImageData(0, 0, m, m).data; let a = m, b = m, e = 0, f = 0; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) if (d[(j * m + i) * 4 + 3]) { a = Math.min(a, i); e = Math.max(e, i); b = Math.min(b, j); f = Math.max(f, j); } FIT[key] = { x: (a + e + 1) / 2 - m / 2, y: (b + f + 1) / 2 - m / 2, s: Math.max(e - a, f - b) + 1 }; }
  const F = FIT[key], k = Math.min(2.4, n * 0.88 / F.s); drawInstrument(g, make(it.type, it.ti), n / 2 - F.x * k, n / 2 - F.y * k, { t: 0.4, k });
}
function icon(it) {
  if (ICON[it.id]) return ICON[it.id]; const n = 56, g = new Sharp(n, n, 3), c = document.createElement('canvas'), x = (c.width = c.height = n * 3, c.getContext('2d'));
  const gr = x.createRadialGradient(n * 1.5, n * 1.4, 10, n * 1.5, n * 1.5, n * 2.1); gr.addColorStop(0, BG[it.ti]); gr.addColorStop(1, '#171a2d'); x.fillStyle = gr; x.beginPath(); x.roundRect(0, 0, n * 3, n * 3, 26); x.fill();
  if (it.slot === 'instrument') fitInstrument(g, it, n);
  else { const [cx, cy, w] = CROP[it.slot], k = n / w; g.push(0, 0, 0, k); g.push(-cx, -cy); drawMusician(g, { ...LOOKS[0] }, kitOf({ [it.slot]: it }), { type: 'tom', ti: 0 }, { t: 0.5, noShadow: true }); g.pop(); g.pop(); }
  const o = document.createElement('canvas'); o.width = o.height = n * 3; g.paint(o.getContext('2d')); x.globalCompositeOperation = 'source-atop'; x.drawImage(o, 0, 0); return (ICON[it.id] = c.toDataURL());
}
const tierCol = (it) => TIERS[it.ti].glow || '#8b93a8', sign = (it) => (it.stat === 'atk' ? '⚔' : '♥');
const statLine = (it) => { const nu = B.wornOf(P)[it.slot], lv = B.levelOf(P), kr = P.owned.includes(it.id) ? B.styrka(lv, it) : it.power, cur = nu ? B.styrka(lv, nu) : 0, d = kr - cur; return `<b style="color:#fff">+${kr} ${sign(it)}</b>` + (d ? ` <span style="color:${d > 0 ? '#8dffb0' : '#ef7d7d'}">(${d > 0 ? '+' : ''}${d} ${T('now')})</span>` : ''); };
const powerLine = (it) => (it.spell ? `<small class="power"><i class="pw" style="--pw:${SPELL[it.spell].hex || tierCol(it)}"></i>${T('power')}: ${spellName(it.spell)}</small>` : '');

// ---------- Prylar: hjälten i mitten med fyra platser, och det man äger för vald plats ----------
let gFilter = 'instrument', gSel = null, gTab = 'items';
const HAIR_COL = ['#17171d', '#3d2817', '#5a3a22', '#6b4426', '#8a5a34', '#b5532a', '#d98a3a', '#e9c463', '#f4e6b0', '#f5f5f0', '#8b8f9c', '#ff3f8e', '#d8262e', '#ff7a1f', '#ffd83a', '#8fd63a', '#3fae6a', '#1fb8a6', '#5ac8f0', '#4a8ad8', '#2b3f8f', '#8a4fd8', '#c39bf0'];
const SKIN_COL = ['#fbe0c8', '#f3c7a2', '#f0bd93', '#e9b48c', '#d49a6a', '#b97a50', '#8a5a3a', '#6a4028'];
function openGear() { gSel = null; show('gear'); const c = $('gear-bg'), k = here(), [back, amb] = LAND[VARLDAR[k].land], bd = back(192, 108, 86, k ? 'dack' : 'grand', 3), a = document.createElement('canvas'); a.width = 192; a.height = 108; amb(a.getContext('2d'), bd, 192, 108, 86, 1); c.width = PW; c.height = PH; c.getContext('2d').drawImage(a, 52, 11, PW, PH, 0, 0, PW, PH); renderGear(); }
function putGold() { document.querySelectorAll('.gold').forEach((e) => (e.textContent = fmt(P.gold))); }
function renderGear() {
  putGold(); const lv = B.levelOf(P); $('g-name').textContent = nameOf(P); $('g-level').textContent = `${T('level')} ${lv}`; $('g-xp').style.width = 100 * (P.xp % B.LVL) / B.LVL + '%';
  const cur = B.stats(lv, B.wornOf(P)), tmp = B.stats(lv, B.wornOf(P, gSel)), diff = (a, b) => (a === b ? '' : `<em class="${b > a ? 'up' : 'down'}">${b > a ? '+' : ''}${b - a}</em>`);
  $('gear-stats').innerHTML = `<div class="pill atk"><i>⚔</i><b>${tmp.atk}</b>${diff(cur.atk, tmp.atk)}<span>${T('attack')}</span><small>${T('you')} ${cur.baseAtk} + ${T('stuff')} ${tmp.gearAtk}</small></div><div class="pill hp"><i>♥</i><b>${tmp.maxHp}</b>${diff(cur.maxHp, tmp.maxHp)}<span>${T('health')}</span><small>${T('you')} ${cur.baseHp} + ${T('stuff')} ${tmp.gearHp}</small></div>`;
  for (const [col, ids] of [['gs-left', ['huvud', 'klader']], ['gs-right', ['instrument', 'tillbehor']]]) {
    $(col).innerHTML = '';
    for (const id of ids) { const s = SLOT4[id], it = B.wornOf(P)[id], b = document.createElement('button'); b.className = 'slot' + (gFilter === id && gTab === 'items' ? ' on' : '') + (it ? '' : ' empty'); if (it) b.style.setProperty('--rc', tierCol(it)); b.innerHTML = `<img${it ? '' : ' class="ghost"'} src="${icon(it || Object.values(BY4).find((x) => x.slot === id))}" alt=""><small>${slotName(s)}</small>`; b.onclick = () => { gFilter = id; gSel = null; gTab = 'items'; renderGear(); }; $(col).append(b); }
  }
  $('bag-tabs').innerHTML = ''; for (const [id, label] of [['items', T('things')], ['look', T('look')]]) { const b = document.createElement('button'); b.textContent = label; b.className = gTab === id ? 'on' : ''; b.onclick = () => { gTab = id; gSel = null; renderGear(); }; $('bag-tabs').append(b); }
  const grid = $('gear-grid'), sh = $('gear-sheet'); grid.innerHTML = ''; sh.hidden = !gSel;
  if (gTab === 'look') {
    $('bag-title').textContent = ''; const el = (tag, cls, fn) => { const b = document.createElement(tag); b.className = cls; if (fn) b.onclick = fn; return b; }, set = (patch) => { Object.assign(P.look, patch); P.egen = true; save(); renderGear(); };
    const sec = (title, kids) => { const d = el('div', 'outfit'), r = el('div', 'sw'); d.innerHTML = `<h4>${title}</h4>`; r.append(...kids); d.append(r); grid.append(d); };
    const nm = el('input', ''); nm.id = 'name-in'; nm.maxLength = 12; nm.placeholder = nameOf({ ...P, name: '' }) && `${T('player')} ${S.profiles.indexOf(P) + 1}`; nm.value = P.name; nm.oninput = () => { P.name = nm.value.trim(); $('g-name').textContent = nameOf(P); save(); }; if (!P.kant) sec(T('name'), [nm]);       // namnet från inloggningen ändras i det engelska spelet
    sec(T('hair'), Object.entries(HAIR_STYLES).map(([id, st]) => { const b = el('button', 'chip' + (P.look.style === id ? ' on' : ''), () => set({ style: id })); b.textContent = hairName(id, st.name); return b; }));
    for (const [title, key, cols] of [[T('haircol'), 'hair', HAIR_COL], [T('skin'), 'skin', SKIN_COL]]) sec(title, cols.map((c) => { const b = el('button', 'dot' + (P.look[key] === c ? ' on' : ''), () => set({ [key]: c })); b.style.background = c; return b; }));
    return;
  }
  const slot = SLOT4[gFilter], list = P.owned.map((id) => BY4[id]).filter((i) => i.slot === gFilter).sort((a, b) => b.power - a.power), kr = (x) => B.styrka(lv, x);
  $('bag-title').innerHTML = `${slotName(slot)} <span>${T('gives')} ${slot.stat === 'atk' ? '⚔ ' + T('attack') : '♥ ' + T('health')}</span>`;
  if (!list.length) { const e = document.createElement('div'), b = document.createElement('button'), ok = shopOpen(); e.className = 'emptybag'; e.innerHTML = `<p>${T('none')}</p>`; b.className = 'btn'; b.textContent = T(ok ? 'goShop' : 'toMap'); b.onclick = () => (ok ? openShop(shopOpen(here()) ? here() : 0) : enterMap(false)); e.append(b); grid.append(e); }
  for (const it of list) { const nu = B.wornOf(P)[it.slot], eq = nu === it, c = document.createElement('button'); c.className = 'cell' + (eq ? ' eq' : '') + (gSel === it ? ' sel' : ''); c.style.setProperty('--rc', tierCol(it)); c.innerHTML = `<img src="${icon(it)}" alt="${itemName(it)}"><small>+${kr(it)} ${sign(it)}</small>${eq ? '<span class="worn">✓</span>' : ''}`; c.onclick = () => { gSel = gSel === it ? null : it; renderGear(); }; grid.append(c); }
  if (!gSel) return; const it = gSel, eq = B.wornOf(P)[it.slot] === it, last = B.last(P, it), b = document.createElement('button'); sh.style.setProperty('--rc', tierCol(it));
  sh.innerHTML = `<img src="${icon(it)}" alt=""><div><b>${itemName(it)}</b><small style="color:${tierCol(it)}">${tierName(it.ti)}</small><small>${statLine(it)}</small>${last ? `<small>${T('vaxer')}</small>` : ''}${powerLine(it)}</div>`;
  if (!(eq && it.slot === 'instrument')) { b.className = 'btn'; b.textContent = T(eq ? 'off' : 'on'); b.onclick = () => { if (eq) delete P.worn[it.slot]; else P.worn[it.slot] = it.id; gSel = null; save(); renderGear(); }; sh.append(b); }      // instrumentet byts, men tas aldrig av: utan det går det inte att slåss
}

// ---------- Butik: hyllan till höger, hjälten i strid till vänster så att både utseende och kraft syns ----------
let sSel = null, sAsk = null, F = null, sg = null, sbd = null, sk = 0;
function openShop(k = 0) { sSel = sAsk = null; if (k !== sk) sbd = null; sk = k; B.shelf(P); P.shelf.seen = true; save(); show('shop'); renderShop(); if (MAP) pushMap(); }
function shopPlay(n = 0) { const w = B.wornOf(P, sSel); F = fight({ inst: instOf(w), kit: kitOf(w), spell: { id: w.instrument ? w.instrument.spell : 'strale', solo: n % 3 === 2 }, look: look(P), foe: sk ? VARJE_FOE.stankan : FOES.glufsen, wait: 0.7 }); F.n = n; F.t0 = performance.now() / 1000; }
function shopTick(t) {
  const c = $('shop-hero'), b = $('shop-bg'); if (!sg) { sg = new Sharp(SW, SH, 4); c.width = SW * 4; c.height = SH * 4; b.width = SW; b.height = SH; } const [back, amb] = LAND[VARLDAR[sk].land]; sbd ??= back(SW, SH, GY, sk ? 'mack' : 'gata', 4);
  if (!F || t - F.t0 > F.loop) shopPlay(F ? F.n + 1 : 0); amb(b.getContext('2d'), sbd, SW, SH, GY, t); b.style.filter = `brightness(${(0.8 - F.dim(t - F.t0) * 0.5).toFixed(2)})`; sg.clear(); F.draw(sg, Math.max(0, t - F.t0)); sg.paint(c.getContext('2d'));
}
function renderShop() {
  putGold(); $('shop-title').textContent = MAP ? MAP.worlds[sk].side[0].name : T('shop'); $('shop-world').textContent = MAP ? MAP.worlds[sk].name : ''; $('shop-note').textContent = T('tomorrow');
  const w = B.wornOf(P, sSel), lv = B.levelOf(P), list = $('shop-list'); list.innerHTML = ''; $('shop-try').innerHTML = sSel ? `${T('trying')}: <b>${itemName(sSel)}</b>${w.instrument && sSel.spell ? `<br>${T('power')}: <b>${spellName(sSel.spell)}</b>` : ''}` : T('tap');
  for (const it of B.shelf(P)) {
    const own = P.owned.includes(it.id), locked = it.level > lv, poor = P.gold < it.price, asking = sAsk === it.id && !own && !locked && !poor, c = document.createElement('div'), b = document.createElement('button');
    c.className = 'offer' + (sSel === it ? ' sel' : '') + (own ? ' sold' : ''); c.style.setProperty('--rc', tierCol(it));
    c.innerHTML = (locked ? `<span class="tag">${T('dream')}</span>` : '') + `<img src="${icon(it)}" alt=""><b>${itemName(it)}</b><small style="color:${tierCol(it)}">${tierName(it.ti)}</small>${powerLine(it)}<small class="statline">${statLine(it)}</small>`;
    c.onclick = () => { sAsk = null; sSel = sSel === it ? null : it; shopPlay(); renderShop(); };
    b.className = 'btn' + (asking ? ' ask' : ''); b.innerHTML = own ? T('bought') : locked ? `${T('level')} ${it.level}` : `${asking ? T('buy') + ' ' : ''}<span class="coin"></span>${fmt(it.price)}`; b.disabled = own || locked || poor;
    // Två tryck, som i det engelska spelet: det första frågar och visar saken på hjälten, det andra köper.
    b.onclick = (e) => { e.stopPropagation(); if (!asking) { sAsk = it.id; sSel = it; shopPlay(); return renderShop(); } if (!B.buy(P, it.id)) return; sAsk = sSel = null; save(); sfx('win'); toast(`${itemName(it)} ${T('yours')}`); shopPlay(2); renderShop(); if (MAP) pushMap(); };
    c.append(b); if (!own && !locked && poor) { const s = document.createElement('small'); s.textContent = `${T('need')} ${fmt(it.price - P.gold)} ${T('more')}`; c.append(s); } list.append(c);
  }
}

// ---------- Start ----------
document.title = T('title'); document.querySelector('#who h1').textContent = T('who'); document.querySelector('#gear h2').textContent = T('gear'); $('b-gear').querySelector('span').textContent = T('gear'); $('b-who').querySelector('span').textContent = T('players'); $('turn').textContent = T('turn');
document.querySelectorAll('.back').forEach((b) => { b.textContent = '◀ ' + T('map'); b.onclick = () => enterMap(false); });
$('b-gear').onclick = openGear; $('b-hem').querySelector('span').textContent = T('games'); $('b-hem').onclick = () => hem(); $('hub').textContent = '◀ ' + T('games'); $('hub').onclick = () => hem(); $('b-who').onclick = () => { sand(); D.sync.push(); P = null; renderWho(); show('who'); };

// ---------- Titeln, och sedan vem som spelar ----------
// Trycket på knappen behövs: utan det får sidan inte spela ljud på en iPad. p = en nyskapad spelare, som går rakt in. Det gör också en ensam spelare.
const hem = (mer = '') => { sand(); D.sync.push(); location.href = START + mer; }; let bortTitel = () => {};
function titel(p) {
  const el = document.createElement('div'); el.id = 'titel'; el.innerHTML = `<h1>${T('title')}. ${T('sub')}</h1><button class="spela">▶ ${T('play')}</button><button class="hem">◀ ${T('games')}</button>`; document.body.append(el);
  const finns = D.aktiva().map((i) => BARN[i]), alla = finns.length ? finns : BARN;
  const b = buhne(el, musiktitel({ hjaltar: alla.map((q) => ({ q, jag: !p || q === p })), rita: (g, h, t) => hero(g, h.q, null, { t }) })); bortTitel = () => { b.stop(); el.remove(); bortTitel = () => {}; };
  el.querySelector('.hem').onclick = () => hem(); el.querySelector('.spela').onclick = () => { bortTitel(); A.unlock(); D.helskarm(); const q = p || (alla.length === 1 && !D.demoSyns() ? alla[0] : null); if (!q) return; P = q; enterMap(true); introFilm(here()); };
}
{
  await D.borja(); tagEmot(); redo = true; renderWho(); let vantar = false;
  const nytt = () => { if (battle || quiz || filmen) { vantar = true; return; } vantar = false; tagEmot(); if (screen === 'who') renderWho(); else if (P && MAP) { if (screen === 'map') syncMap(false); else if (screen === 'gear') renderGear(); else if (screen === 'shop') renderShop(); } };
  D.sync.subscribe((c) => { if (c.reason === 'remote' && (!c.profiles || c.profiles.some((x) => /^(p[123]|m[1234])$/.test(x)))) nytt(); });
  setInterval(() => { if (vantar) nytt(); }, 2000); document.addEventListener('visibilitychange', () => { if (document.hidden) { sand(); D.sync.push(); } });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }); D.vakta(() => !battle && !filmen);
  const n = +Q.get('p'); if (location.protocol === 'https:' && !ALL && !D.aktiva().length) hem('?ny=musik'); else if (!ALL) { titel(n >= 1 && n <= 3 ? S.profiles[n - 1] : null); history.replaceState(null, '', location.pathname); }
}

// ---------- Prov utan människa ----------
// STAD.auto(true) svarar rätt av sig själv (STAD.wrong = true: fel), STAD.mute(true) stänger av ljudet, STAD.start(i, k) startar bana i i värld k (0 = staden, 1 = öknen).
let autoId = 0;
function autoSolve(b) {
  let lastT = null, k = 0; clearInterval(autoId);
  const id = autoId = setInterval(() => {
    if (b !== battle || b.over) return clearInterval(id); const t = b.task; if (b.phase !== 'ask' || !t || t.done) return; if (t !== lastT) { lastT = t; k = 0; } const cards = [...b.el.querySelectorAll('.cards .card')];
    if (t.auto) { if (!k++) t.auto(); return; }
    if (t.pads) { const c = cards[t.seq[k]]; if (!c) return; c.classList.remove('playing'); c.click(); if (c.classList.contains('playing')) k++; return; }
    if (t.order) { const c = t.rank.map((i) => cards[i]).find((x) => x && !x.classList.contains('placed')); if (c && !c.closest('.wait')) c.click(); return; }
    const c = t.meet ? cards.find((x) => x.classList.contains('tapme')) : cards.find((x) => x.dataset.id === (window.STAD.wrong ? '?' : t.answer)) || cards.find((x) => x.dataset.id !== t.answer); if (c) c.click();
  }, 250);
}
// STAD.run(k) spelar alla banor i värld k som är kvar, köper det bästa i butiken på vägen och skriver en rad per bana i STAD.log.
async function run(k = 0) {
  const log = window.STAD.log, zz = (s) => new Promise((r) => setTimeout(r, s * 1000)), N = MAP.worlds[k].nodes, res = $('result'); auto = true;
  for (let i = 0; i < N.length; i++) {
    if (doneOf(i, k)) continue; if (i === VARLDAR[k].kista) { window.GAME.play(k, i, N[i]); log.push('kista, guld ' + P.gold); await zz(1.5); continue; }
    if (i) for (let n = 0; n < 4; n++) { const w = B.wornOf(P), it = B.shelf(P).filter((x) => !P.owned.includes(x.id) && x.level <= B.levelOf(P) && x.price <= P.gold && x.power > (w[x.slot] ? B.styrka(B.levelOf(P), w[x.slot]) : 0))[0]; if (it) B.buy(P, it.id); }
    const t = performance.now(); await startBattle(i, N[i], null, k); const b = battle; while (res.hidden) await zz(0.3);
    log.push(`${N[i].name}: ${Math.round((performance.now() - t) / 1000)} s, ${b.quiz.n} svar, liv ${b.run.hero.hp}/${b.run.hero.maxHp}, nivå ${B.levelOf(P)}, guld ${P.gold}, ${P.owned.length} saker, ${res.querySelector('h2').textContent}`);
    if (!doneOf(i, k)) i--; while (!res.hidden) { await zz(1); [...res.querySelectorAll('.acts button')].pop().click(); await zz(0.5); }
  }
  log.push('klart');
}
window.STAD = { log: [], tradar: openTradar, vyn: () => vyn, run, film: visaFilm, S, B, A, FOES, wrong: false, me: () => P, battle: () => battle, map: () => MAP, save, show, openGear, openShop, enterMap, pick(i) { bortTitel(); P = S.profiles[i]; enterMap(true); }, start(i, k = 0) { return startBattle(i, MAP.worlds[k].nodes[i], null, k); }, async trad(i, spec, k = 0) { return startBattle(i, MAP.worlds[k].nodes[i], (await ovningar()).level(spec), k); }, auto(on) { auto = on; if (on && battle) autoSolve(battle); }, mute(on) { A.unlock(); A.mute(on); }, // STAD.rapport() visar per spelare vilka övningssteg som gått sämst (rätt, fel, andel). Bygger på svaren i barnets sparfil.
  async rapport(n = 15) { const { rapport } = await ovningar(); return S.profiles.map((p, i) => { const r = rapport(p.ear || {}).slice(0, n); console.log(nameOf(p)); console.table(r); return r; }); },
  reset() { localStorage.removeItem(KEY); location.reload(); } };
