// Spelets skal: vem spelar, karta, strid, resultat, utrustning och dagens butik.
import { G, ramp } from './pixel.js';
import { Sharp } from './sharp.js';
import { W, H, drawHero, drawIcon, HAIR_STYLES, drawPet } from './hero.js';
import { ITEMS, BY_ID, SLOTS, RARITY, MATS, worldShop, shopRange, isLucky, heroStats, xpToLevel, levelKeepGrant, BUILDS, setCounts, kindSpan } from './catalog.js';
import { Battle, loadArt, roster } from './battle.js';
import { Quiz } from './quiz.js';
import { showTitle, playIntro, drawPage } from './intro.js';
import { pic, preloadPics } from './pics.js';
import { TIERS, STEEL, tierOf, isDue, nextNeed, countAt, thinContent, youngContent, drillContent, logRows, replayRows, record as recordWord } from './words.js';
import * as R from './rules.js';
import { K, version as BV, nodes as BAL_NODES } from './balance.js';
import * as sync from './sync.js';
import { SYNC_CONFIG } from './sync-config.js';
import { finns, SKAPAD } from './start/gemensam.js';
import { openGym } from './gym.js';
import { openWordPage } from './wordpage.js';
import { MINI, miniFor } from './minigames/index.js';
import { usable, esc } from './minigames/shared.js';
import { makeBoss, bossFiles, showFor } from './boss/index.js';
import * as QS from './quests.js';
import * as IS from './isles.js';
import * as GOAL from './goal.js';
import * as SK from './skills.js';
import * as SFX from './skillfx.js';
import { nodeIcon, crestIcon } from './skill-icons.js';
import { Stage, SW, SH, GROUND } from './skill-stage.js';
import * as ST from './story.js';
import { playFull, mapCaption, armyPool } from './story-scenes.js';
import { sound as bossSound } from './boss/sound.js';
import { playStory } from './listen-story.js';

const $ = (id) => document.getElementById(id);
const KEY = 'larovarlden-spel-v4';
const fmt = (n) => n.toLocaleString('sv-SE');

// ---------- Tillstånd ----------
function fresh() {
  const mk = (name, look) => ({ name, look, level: 1, xp: 0, gold: 0, owned: [], eq: {}, done: {}, bought: {}, seenShop: '', runs: 0, defeats: 0 });
  return { dayOffset: 0, profiles: [mk('Player 1', { skin: '#f3c7a2', hair: '#6b4426', style: 'spiky' }), mk('Player 2', { skin: '#f0bd93', hair: '#e9c463', style: 'short' }), mk('Player 3', { skin: '#e9b48c', hair: '#b5532a', style: 'bowl' })] };
}
let S; try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
// Demospelaren (profil p4): låst med lösenord, allt öppet, gott om guld och hög nivå. För att visa spelet, inte för barnen.
// Lösenordet står inte i koden, bara en kontrollsumma. Det är ett lätt lås, inget riktigt skydd: koden är publik.
const DEMO_HASH = '287abcb6', demoHash = (s) => { let x = 2166136261 >>> 0; for (const c of 'lv-demo|' + s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } for (let i = 0; i < 4000; i++) { x ^= x >>> 13; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 16; } return x.toString(16); };
if (S.profiles.length < 4) S.profiles.push({ name: 'Demo', look: { skin: '#e9b48c', hair: '#17171d', style: 'undercut' }, level: 1, xp: 0, gold: 0, owned: [], eq: {}, done: {}, bought: {}, seenShop: '', runs: 0, defeats: 0 });
S.profiles[3].demo = true;
function demoFill(p) {      // allt öppet för demon: alla banor klarade med tre stjärnor, alla bossar öppna, guld och nivå
  for (const w of Object.keys(BAL_NODES.rec)) { const n = BAL_NODES.rec[w].length; p.done[w] = Array.from({ length: n }, (_, i) => Math.max(3, (p.done[w] || [])[i] || 0)); p.open[w] = true; }
  // Guld och nivå bokförs som riktiga gåvor i loggen (inte bara visade), annars nekar synken demons köp. En gång per dag fylls guldet på.
  let xp = 0; for (let l = p.level; l < 30; l++) xp += xpToLevel(l); xp = Math.max(0, xp - (p.xp || 0));
  const gold = p.gold < 50000 ? 99999 - p.gold : 0;
  if (gold || xp) { sync.record(pid(p), 'grant', { gold, xp, reason: 'demo' }, { once: 'demo:' + today() + ':' + p.gold + ':' + p.level }); Object.assign(p, { gold: p.gold + gold }); const st = sync.stateFor(pid(p), today()); p.gold = st.gold; p.level = st.level; p.xp = st.xp; }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let P = null, MAP = null, battle = null, words = [];
const CONTENT = {};                                    // världsindex -> innehåll (content/worldN.json)
const BOSSDATA = {};                                   // filnamn -> innehåll till bossar med egen mekanik (content/riddles2.json)
let TEMPO = 1;                                         // bara för testkörningar: bossens repliker och väntetider gånger det här
const dayNum = () => { const d = new Date(Date.now() + S.dayOffset * 864e5); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
const today = () => sync.dayKey(Date.now(), S.dayOffset);
// ---------- Synk: händelseloggen är facit, P är en kopia som fylls på efter varje ändring ----------
const pid = (p) => 'p' + (S.profiles.indexOf(p) + 1);           // p1, p2, p3 i den ordning profilerna står i fresh(). Ändra aldrig ordningen. Namnen finns bara på enheten.
// Det här räknas fram ur profilens händelser varje gång något ändras (utöver guld, nivå och föremål som sync.fold ger):
//   boken        händelser av typen 'words', en per spelad bana: [ord, övningstyp, 1 rätt | 0 fel | -1 mött utan poäng, försprång]
//                (replayRows i words.js. Försprånget skrivs inte längre, men gamla rader som har det spelas upp som förut.)
//   pages        banans boksida (wordpage.js): händelser av typen 'page' med engångsnyckeln 'page:<värld>:<nod>' säger att sidan
//                har visats för barnet på den banan. En äldre klient känner inte typen och hoppar över den.
//   paid         engångsnycklar som redan har gett något (payload.once): 'w:<ord>:<nivå>' = xp för en ordnivå, 'bal-2' = nivåskyddet
//   look, prefs  senaste händelsen av typen gäller. young (ung-läge) läses ur den senaste prefs som har fältet, eftersom en
//                äldre klient skriver prefs utan det
//   open         bossar som föräldern har öppnat för hand (typen 'unlock', senaste per värld gäller)
//   mini         kommer från sync.fold: per minispelsnod ('värld:nod') dagen den spelades klart första gången och senaste dagen den gav guld
//   skills       skillträdet: händelser av typen 'skill' spelas upp i ordning av SK.foldSkills (skills.js). got = upplåsta steg,
//                worn = nivå -> steget som bärs (högst ett per nivå). sparks = hur många sparks barnet har tjänat, och varifrån.
//                Antalet sparks sparas aldrig: det räknas ur nivån, klarade världsbossar och boken (sparkSrc). En äldre klient
//                känner inte typen och hoppar över den.
//   story        berättelsen: händelser av typen 'story' (stunder barnet har sett, och förälderns nollställning) räknas ihop
//                av ST.foldStory (story.js). En äldre klient känner inte typen och hoppar över den.
const adopt = (p) => {
  const id = pid(p), evs = sync.eventsFor(id);
  Object.assign(p, sync.stateFor(id, today()));
  const book = {}, paid = {}, open = {}, pages = {}, medals = {}, lstory = {}, quests = {}; let look = null, prefs = null, young = false;
  for (const e of evs) {
    const pl = e.payload || {};
    if (e.type === 'words') replayRows(book, pl.a, pl.day);
    else if (e.type === 'page') { if (pl.stop) pages[pl.stop] = 1; }
    else if (e.type === 'grant' && pl.once != null) paid[pl.once] = 1;
    else if (e.type === 'look') look = pl;
    else if (e.type === 'prefs') { prefs = pl; if (typeof pl.young === 'boolean') young = pl.young; }
    else if (e.type === 'unlock' && pl.world) open[pl.world] = pl.open !== false;
    else if (e.type === 'quest' && pl.q) quests[pl.q] = 1;
    else if (e.type === 'medal' && pl.key) medals[pl.key] = pl;
    else if (e.type === 'lstory' && pl.world) { const kk = pl.world + ':' + pl.node, o = lstory[kk] || (lstory[kk] = { n: 0, dn: 0 }); o.n++; o.dn = o.day === pl.day ? o.dn + 1 : 1; o.day = pl.day; if (pl.story) { const t = lstory['s:' + pl.story] || (lstory['s:' + pl.story] = { n: 0 }); t.n++; } }
  }
  // En ordnivå som redan har gett xp räknas som nådd, även om svaren som ledde dit aldrig sparades (strid som avbröts).
  for (const k of Object.keys(paid)) { const m = /^w:(.+):(\d+)$/.exec(k); if (m && book[m[1]]) book[m[1]].mt = Math.max(book[m[1]].mt || 0, +m[2]); }
  p.words = book; p.paid = paid; p.open = open; p.young = young; p.pages = pages; p.medals = medals; p.lstory = lstory; p.quests = quests; p.isles = IS.fold(evs);
  if (look && look.skin) p.look = look; p.reading = prefs ? prefs.reading !== false : true;
  if (prefs && prefs.name) p.name = prefs.name;                 // namnet följer med mellan enheter (ligger i hushållets skyddade data, inte i koden)
  levelKeep(p, evs);
  // Balans v28: långsammare sparks. Första gången räknas vad barnet hade tjänat med de gamla reglerna, och det sparas som
  // ett golv (en händelse), så att inget barn förlorar en spark eller ett steg. Demospelaren har alltid alla.
  let floor = SK.floorOf(evs);
  if (floor < 0 && !p.demo) { floor = SK.pointsEarnedOld(p); sync.record(pid(p), 'skill', { op: 'floor', n: floor, bv: BV }); }
  p.sparks = SK.pointsBreakdown({ ...SK.sparkSrc(p), floor: Math.max(0, floor) }); p.skills = SK.foldSkills(evs, p.sparks.earned);      // efter levelKeep, som kan höja nivån
  p.story = ST.foldStory(evs);
  if (p.demo) { demoFill(p); p.sparks = { ...p.sparks, earned: SK.TOTAL }; p.skills = SK.foldSkills(evs, SK.TOTAL); }
  save();
};
// Sparks som inte är använda. Hur många som är tjänade räknas i skills.js (sparkSrc: nivån, slagna världsbossar, boken).
const sparksFree = (p = P) => (p && p.skills && p.sparks ? Math.max(0, p.sparks.earned - SK.spent(p.skills)) : 0);
// Utseendet som de burna stegen ger (läses av skillfx.js). Räknas en gång per tillstånd. null = inget bärs.
const LKS = new WeakMap();
const lookOf = (st) => { if (!st || !st.worn) return null; let lk = LKS.get(st); if (!lk) { lk = SK.looks(st); LKS.set(st, lk); } return lk.any ? lk : null; };
// Titeln under namnet: slutdräktens väg (med stjärna), annars den väg som har minst tre burna steg.
const titleOf = (st) => { const ti = st && st.worn ? SK.title(st) : null; return ti ? { text: (ti.star ? '★ ' : '') + ti.text, hex: SK.PATH[ti.path].hex } : null; };
function putTitle(el, st) { const ti = titleOf(st); el.textContent = ti ? ti.text : ''; el.style.setProperty('--pc', ti ? ti.hex : ''); }
// Balans version 2 bytte xp-kurva. Nivån räknas alltid fram ur summan av xp, så utan åtgärd hade barn på nivå 6 till 12
// kunnat se nivån sjunka ett steg (den nya kurvan kräver upp till 41 xp mer för samma nivå där). Första gången en profil
// med xp från före bytet öppnas i den nya versionen bokförs därför en engångsgåva: skillnaden mellan vad barnets
// nivå kostar med nya och gamla kurvan (och nivån efter, ifall en annan enhet hunnit längre), aldrig mindre än noll.
// Nyckeln 'bal-2' ger händelsen samma id på alla enheter, så den ges en gång. Räkningen står i catalog.js (levelKeepGrant)
// och kontrolleras i balance.test.mjs.
function levelKeep(p, evs) {
  if (p.paid['bal-2']) return;
  let old = 0; for (const e of evs) if ((e.type === 'stage' || e.type === 'grant') && !(e.payload && e.payload.bv)) old += Math.max(0, Math.round(+(e.payload || {}).xp || 0));
  if (old <= 0) return;                                          // inget tjänat före bytet: inget att skydda
  const g = levelKeepGrant(old);
  if (sync.record(pid(p), 'grant', { gold: 0, xp: g.xp, reason: 'balance-v2', was: g.level, bv: BV }, { once: 'bal-2' })) Object.assign(p, sync.stateFor(pid(p), today()));
  p.paid['bal-2'] = 1;
}
const rec = (type, payload) => { sync.record(pid(P), type, payload); adopt(P); };
// Okända id (ett föremål från en nyare klient) hoppas över: gubben ritas utan det, inget går sönder och inget försvinner ur loggen.
const gearOf = (p, preview) => { const eq = { ...p.eq }; if (preview) eq[preview.slot] = preview.id; return Object.fromEntries(Object.entries(eq).filter(([, id]) => id && BY_ID[id]).map(([k, id]) => [k, BY_ID[id]])); };

// ---------- Ljud: en AudioContext som låses upp av första trycket (krav i Safari på iOS) ----------
let actx; const buffers = new Map();
function unlock() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} }
// Röstklipp spelas i tur och ordning, aldrig ovanpå varandra (en instruktion hinner bli klar innan ordet sägs).
// Högst ett klipp får vänta bakom det som spelas, så att upprepade tryck inte bygger en lång kö.
// hush() tystar allt: klippet som spelas bryts och kön töms (vgen byts, så att det som väntade aldrig börjar).
// say(...) tystar först och säger sedan klippen i tur och ordning: boksidan använder den, så att ett tryck svarar direkt.
let voice = Promise.resolve(), waiting = 0, vgen = 0, vcur = null;
function playNow(url, g = vgen) {
  return new Promise(async (res) => {
    try {
      unlock(); if (!buffers.has(url)) buffers.set(url, await actx.decodeAudioData(await (await fetch(url)).arrayBuffer()));
      if (g !== vgen) return res();                              // tystat medan klippet hämtades
      const s = actx.createBufferSource(); s.buffer = buffers.get(url); s.connect(actx.destination);
      let done = false; const end = () => { if (done) return; done = true; if (vcur && vcur.s === s) vcur = null; res(); };
      s.onended = end; vcur = { s, end }; s.start(); window.dispatchEvent(new CustomEvent('voice', { detail: { url, dur: s.buffer.duration } }));      // picture.js lyser upp orden i takt
      setTimeout(end, (s.buffer.duration + 0.4) * 1000);
    } catch (e) { res(); }
  });
}
function play(url) { const g = vgen; if (waiting >= 2) return voice; waiting++; voice = voice.then(() => (g === vgen ? playNow(url, g) : null)).then(() => (g === vgen ? new Promise((r) => setTimeout(r, 180)) : null)).then(() => { if (g === vgen) waiting--; }); return voice; }
function hush() { vgen++; if (vcur) { const c = vcur; try { c.s.onended = null; c.s.stop(); } catch (e) {} c.end(); } waiting = 0; voice = Promise.resolve(); }
function say(...urls) { hush(); let p = voice; for (const u of urls) p = play(u); return p; }
const voiceIdle = () => voice;
// Korta ljudeffekter som skapas direkt i webbläsaren: ett ljust pling för rätt, ett mörkt dunk för fel.
// BLIP är minispelens små ljud (tryck, vänd kort, vrid, rätt, mjukt fel, klart): [frekvens, start, längd].
const BLIP = { tap: [[520, 0, 0.05]], flip: [[660, 0, 0.05]], turn: [[440, 0, 0.04]], good: [[660, 0, 0.09], [990, 0.09, 0.14]], soft: [[300, 0, 0.12], [240, 0.1, 0.16]], win: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.25]] };
function sfx(kind) {
  try {
    unlock(); const t = actx.currentTime, tone = (f0, f1, at, dur, type, vol) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
      g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur); o.connect(g); g.connect(actx.destination); o.start(t + at); o.stop(t + at + dur + 0.02); };
    // Lugnare ljud sedan 2026-11-17: ett mjukt pling för rätt, ett lågt mjukt ljud för fel, fanfaren bara vid ny nivå och boss.
    if (kind === 'right') { tone(784, 784, 0, 0.32, 'sine', 0.13); tone(1175, 1175, 0.08, 0.36, 'sine', 0.06); }
    else if (kind === 'level') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, i * 0.12, i === 4 ? 0.5 : 0.14, 'triangle', 0.15)); tone(262, 262, 0.48, 0.5, 'sine', 0.12); }
    else if (kind === 'wrong') { tone(220, 175, 0, 0.36, 'sine', 0.16); tone(110, 98, 0, 0.4, 'sine', 0.1); }
    else if (BLIP[kind]) for (const [f, at, len] of BLIP[kind]) tone(f, f, at, len + 0.02, 'triangle', 0.08);
  } catch (e) {}
}

// Ljuden till The Iron Stomper (boss/sound.js). Returnerar en funktion som tystar ljudet.
function boom(kind, o) { try { unlock(); return bossSound(actx, kind, o); } catch (e) { return () => {}; } }
// Bossens film: hela första gången (sparas som en berättelsestund, så att den följer med mellan enheter), sedan den korta.
function bossFilm(def, onDone) { const id = 'film-' + def.id, short = !!P.story.seen[id], who = P; return { play, boom, look: P.look, gear: gearOf(P), short, onDone: () => { hush(); if (!short && P === who) storySeen({ id }); onDone(); } }; }      // sedd först när den är slut: stängs spelet mitt i kommer hela filmen igen

// ---------- Ikoner ----------
// Ritas när de behövs och sparas (förut alla vid start). Ett okänt id (från en nyare klient) får en tom ruta.
const ICON = {}, ICON_C = document.createElement('canvas'), ICON_G = new Sharp(32, 32, 3); ICON_C.width = ICON_C.height = 96;
function icon(id) {
  if (ICON[id]) return ICON[id];
  const it = BY_ID[id], ctx = ICON_C.getContext('2d'); ICON_G.clear(); ctx.clearRect(0, 0, 96, 96);
  if (it) { try { drawIcon(ICON_G, it); } catch (e) { console.error('ikon', id, e); } ICON_G.paint(ctx); }
  return (ICON[id] = ICON_C.toDataURL());
}

function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); screen = id; if (stale && id !== 'battle' && id !== 'mini') location.reload(); }
let screen = 'who', toastT;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

// ---------- Hjälteporträtt som animeras på de skärmar som visar gubben ----------
const STONE = ramp('#7c84a6'), stages = [];
function stage(canvas, scale, getGear, getLook, getSkills) { canvas.width = W * 3; canvas.height = H * 3; stages.push({ ctx: canvas.getContext('2d'), g: new Sharp(W, H, 3), getGear, getLook, getSkills, canvas, fx: SFX.newFxState() }); }
setInterval(() => {
  const t = performance.now() / 1000;
  for (const s of stages) { if (!s.canvas.offsetParent) continue; const look = s.getLook(); if (!look) continue; s.g.clear(); if (!s.noPed) { s.g.begin(); s.g.ell(38.5, 65.5, 23, 5.6, STONE, true); s.g.end(); } SFX.drawHeroWithSkills(s.g, look, s.getGear(), { t, blink: t % 3.7 < 0.14 }, s.getSkills ? lookOf(s.getSkills()) : null, s.fx); s.g.paint(s.ctx); }
}, 90);

// ---------- Vem spelar ----------
// En spelare som just har skapats på den gemensamma startsidan (start/) kommer hit direkt. Då står spelaren i adressen
// (?p=1 till 3) och Play går rakt till kartan. Adressen städas direkt, så att en omladdning senare aldrig väljer fel barn.
const FROM_HUB = (() => { const n = +new URLSearchParams(location.search).get('p'); return n >= 1 && n <= 3 ? n - 1 : -1; })();
function enterAs(p) {
  unlock(); P = p;
  adopt(P); sync.sync(); enterMap(true); greetSparks(); storyEnter();
}
$('hub').onclick = () => { sync.push(); location.href = 'start/'; };
// Bara de spelare som finns visas: en annan familj som får länken skapar sina egna på startsidan (start/) och ser aldrig tomma platser.
// Demospelaren syns bara för ett hushåll som är inloggat, och där den redan är upplåst.
const syns = (p) => (p.demo ? sync.status().signedIn || sync.status().needsLogin || sessionStorage.getItem('lv-demo') === '1' : finns(S.profiles.indexOf(p)));
function renderWho() {
  const list = $('who-list'); list.innerHTML = ''; stages.length = 0; initStages();
  S.profiles.filter(syns).forEach((p) => {
    const b = document.createElement('button'), c = document.createElement('canvas');
    stage(c, 2, () => gearOf(p), () => p.look, () => p.skills);
    b.append(c, p.name); const sm = document.createElement('small'); sm.textContent = `Level ${p.level}`; b.appendChild(sm);
    if (p.demo) { b.classList.add('demo'); const lk = document.createElement('i'); lk.className = 'lock'; lk.textContent = '🔒'; b.appendChild(lk); }
    b.onclick = () => {
      if (p.demo && sessionStorage.getItem('lv-demo') !== '1') { const pw = prompt('Demo: password'); if (pw == null) return; if (demoHash(pw) !== DEMO_HASH) return toast('Wrong password.'); try { sessionStorage.setItem('lv-demo', '1'); } catch (e) {} }
      enterAs(p); };
    list.appendChild(b);
  });
  if (S.profiles.filter((p) => !p.demo && syns(p)).length < 3) { const b = document.createElement('button'); b.className = 'ny'; b.innerHTML = '<i>+</i>New player'; b.onclick = () => { sync.push(); location.href = 'start/?ny=ord'; }; list.appendChild(b); }
}

// ---------- Karta ----------
window.GAME = {
  mapReady(m) { MAP = m; if (P) syncMap(true); },
  play(k, i, node, done) {
    const w = MAP.worlds[k];
    if (node.type === 'shop') return openShop(k);                                                // världens butik (sidostoppet 's3')
    if (node.type === 'mini') return openMini(k, node.slot != null ? node.slot : i, node);      // i = nodindex, eller sidostoppets id
    if (node.type === 'chest') { if (done) return toast('The chest is empty.'); const gold = R.chestGold(R.nodeInfo(w.id, i).rec); rec('stage', { world: w.id, node: i, kind: 'chest', win: true, stars: 1, gold, xp: 0, bv: BV }); toast(`You found ${gold} gold!`); MAP.finish(k, i, 1); return afterMapChange(); }
    // Bossens ordmätare: bossen går att utmana först när tillräckligt många av världens ord är inlärda (eller föräldern har öppnat den).
    if (!done && node.type === 'level') { const m = milestone(k); if (m && m.i === i && !m.ok) return openGoal(k); }      // låst milstolpe: sidan visar vilka banor som saknar stjärna
    if (node.type === 'boss' && !done) { const g = bossGate(k); if (g && !g.open) { return openGoal(k); } }
    startBattle(k, i, node, w);
  },
  // Kartans knapp "Practice words": till banan där flest ord kan växa.
  view() { goalBar(); },
  card(on) { $('goal-bar').classList.toggle('under', on); },
  goal(k) { openGoal(k); },
  practice(k) { const g = bossGate(k); if (g && g.quest && !g.open && questNow()) return openQuest(); if (g && !g.open && g.mainOk && g.gym >= 0) return startGym(g.gym);      // bara ord från en tidigare värld fattas: den världens ordgym
    const t = practiceTarget(k); if (t) goPractice(t[0], t[1]); },
};
function afterMapChange() { P.done = JSON.parse(JSON.stringify(MAP.state.done)); passMinis(); questChip(); { const got = checkMedals(); if (got.length) toast(got.map((m) => '🏅 ' + (m.world ? 'World medal: ' : 'Gold medal: ') + m.name).join('  ')); } MAP.state.gold = P.gold; pushMapInfo(); MAP.updateHud(); goalOnce(); save(); renderBar(); }
// Barnets egen gubbe i sin utrustning som markör på kartan (halv storlek).
function mapHero() {
  if (!MAP || !MAP.setHero || !P) return;
  const g = new G(40, 38); g.push(0, 0, 0, 0.5); SFX.drawHeroWithSkills(g, P.look, gearOf(P), { t: 0.9, noShadow: true, noPet: true, noFx: true, busy: true }, lookOf(P.skills), null); g.pop();   // stillbild med de burna stegen
  const c = document.createElement('canvas'); c.width = 40; c.height = 38; g.paint(c.getContext('2d')); MAP.setHero(c, 19, 31);
}
// En minispelsnod i stigen spärrar aldrig: så fort barnet står vid den bokförs den som passerad (en stage-händelse utan
// guld och xp, av samma slag som butiksnoden skrev förut), spelad eller inte. Regeln läser loggens tillstånd, inte
// kartans, och nyckeln gör att två enheter skriver samma rad. En äldre klient ser händelsen som en klarad nod.
function passMinis() {
  if (!MAP || !P) return;
  const done = sync.stateFor(pid(P), today()).done; let any = false;
  for (const w of MAP.worlds) {
    const d = done[w.id] || [];
    for (let i = 0; i < w.nodes.length; i++) {
      if (d[i]) continue;
      if (i === 0 || w.nodes[i].type !== 'mini') break;
      sync.record(pid(P), 'stage', { world: w.id, node: i, kind: 'mini', win: true, stars: 1, gold: 0, xp: 0, bv: BV }, { once: `pass:${w.id}:${i}` }); any = true;
    }
  }
  if (any) adopt(P);
}
function syncMap(jump) { $('goal').hidden = true; passMinis(); mapHero(); MAP.load(starDone(), P.gold); pushMapInfo(); pushStory(); if (jump) { const cw = MAP.curWorld(); MAP.setView('world', cw < 0 ? MAP.worlds.length - 1 : cw, true); } }
function enterMap(jump) {
  show('map'); renderBar(); questChip();
  if (!$('map-frame').src) $('map-frame').src = 'map/index.html?v=6'; else if (MAP) syncMap(jump);
}

// ---------- Orden per värld: vad som räknas, mätaren på bossen och var det lönar sig att öva ----------
// Världens innehåll så som det här barnet möter det: ung-läget och K.wordShare tar bort de sista orden på varje bana.
const THIN = {};
const wordShare = (p = P) => (p && p.young ? K.young.thin : K.wordShare ?? 1);
// K.words (v33): småorden övas inte som egna ord, och den som inte är i ung-läget får högst K.words.max nya ord per bana.
function contentFor(k, p = P) { if (IS.isIsle(k)) return isleContent(p); const c = CONTENT[k], sh = wordShare(p), W = K.words || {}; if (!c) return null; const young = !!(p && p.young), key = k + '|' + sh + '|' + young;
  return THIN[key] || (THIN[key] = drillContent(young ? youngContent(c, sh) : sh < 1 ? thinContent(c, sh) : c, { max: young ? 0 : W.max || 0, skip: W.skip || [] })); }
// ---------- The Broken Islands (värld 7, isles.js): öarna tar sina ord ur barnets bok ----------
const OLD = () => Object.keys(CONTENT).map(Number).filter((j) => !IS.isIsle(j)).sort((a, b) => a - b);
const isleLit = (i, p = P) => ((p.isles || {}).lit || {})[IS.WORLD_ID + ':' + i] || {};
const isleItems = (p) => { const by = {}; for (const j of OLD()) for (const it of contentFor(j, p).items) by[it.id] = by[it.id] || it; for (const q of Object.keys(p.quests || {})) for (const j of OLD()) for (const it of CONTENT[j].items) if (p.words && p.words[it.id] && !by[it.id]) by[it.id] = it; return by; };
let ISC = null;
function isleContent(p) {
  const base = CONTENT[IS.WORLD]; if (!base || !p) return null; const w = (p.isles || {}).words || {}, key = pid(p) + JSON.stringify(w) + OLD().length + !!p.young;
  if (!ISC || ISC.key !== key) ISC = { key, c: IS.build(base, p.isles || { words: {} }, isleItems(p), OLD().flatMap((j) => CONTENT[j].sentences)) };
  return ISC.c;
}
// Öns ord väljs första gången barnet spelar ön, och är sedan desamma. Orden ska ha bild och räknas för barnet.
function openIsle(i, p = P) {
  const stop = IS.WORLD_ID + ':' + i, spec = IS.ISLES[i], o = p.isles || (p.isles = { words: {}, lit: {} }); if (!spec || o.words[stop]) return;
  const seen = new Set(), worlds = OLD().map((j) => contentFor(j, p).items.filter((it) => it.pic && it.pos !== 'phrase' && !it.noDrill && counts(it, p) && !seen.has(it.id) && seen.add(it.id)));
  o.words[stop] = IS.pickWords(spec, worlds, p.words || {}, dayNum(), IS.size(p.young), new Set(Object.values(o.words).flat()));
  sync.record(pid(p), 'isle', { stop, words: o.words[stop], bv: BV }, { once: 'isle:' + stop }); save();
}
const isleState = (i, p = P) => IS.state(nodeWords(IS.WORLD, i, p).map((it) => it.id), isleLit(i, p));
const SKIP = new Set((K.words && K.words.skip) || []);
const counts = (it, p) => !it.combo && !SKIP.has(it.id) && (p.reading !== false || (!!it.pic && !it.newPic));   // den som inte läser möter nästan bara ord med bild, så bara de räknas. Fraserna med ritad bild (combo) och ord som fått bild senare (newPic) räknas inte, så att ingens stjärnor eller mätare ändras
// Orden som en bana inför (det är dem barnet övar mest när banan spelas om).
function nodeWords(k, i, p = P) { const c = contentFor(k, p), nd = c && c.nodes[i]; if (!nd) return []; const by = c._by || (c._by = Object.fromEntries(c.items.map((it) => [it.id, it]))); return [...(nd.introduce || []), ...(nd.phrases || [])].map((id) => by[id]).filter((it) => it && counts(it, p)); }
// ---------- Stoppets färg och medaljerna (2026-11-18) ----------
// Stoppets färg = nivån på dess svagaste ord (Wood, Iron, Steel, Gold ...). När alla ord på stoppet är Gold får stoppet en
// medalj, och när alla stopp med ord i en värld har medalj får världen en. Medaljen sparas en gång (händelse 'medal' med
// engångsnyckel) och sitter kvar även om ett ord senare skulle sjunka; färgen visar alltid läget just nu.
// En äldre klient känner inte typen 'medal' och hoppar över den.
const GOLD = STEEL + 1;
function stopLevel(k, i, p = P) {
  const items = nodeWords(k, i, p); if (!items.length) return {};
  const ts = items.map((it) => Math.max(-1, tierOf((p.words || {})[it.id]))), low = Math.min(...ts);
  const c = Math.max(0, low);      // ett ord barnet inte har mött än räknas som Wood
  return { low, lowName: TIERS[c].name, lowColor: TIERS[c].color, gold: ts.filter((t) => t >= GOLD).length,
    toGold: items.filter((it, j) => ts[j] < GOLD).slice(0, 8).map((it) => it.en) };
}
// Guldringen på kartan (2026-11-18). Först, som förut, stoppet med flest ord under Steel (practiceNode). Är alla ord Steel
// eller mer: är världens boss slagen pekar ringen på ordgymmet, annars på stoppet med flest ord under Gold som kan stiga i
// dag (de vill repeteras, isDue, och har inte fått något rätt svar i dag; Gold kräver en ny dag). Ger { node, gym }.
function ringChoice(k, p = P) {
  const w = MAP && MAP.worlds[k]; if (!w || !CONTENT[k]) return { node: -1, gym: -1 };
  const weak = practiceNode(k, p); if (weak >= 0) return { node: weak, gym: -1 };
  const day = dayNum(), book = p.words || {}, done = (p.done || {})[w.id] || [];
  const canRise = (it) => { const r = book[it.id]; return r && tierOf(r) >= STEEL && tierOf(r) < GOLD && r.ld !== day && isDue(r, day); };
  const bossI = w.nodes.findIndex((nd) => nd.type === 'boss'), gymJ = (w.side || []).findIndex((nd) => nd.mini && nd.mini.game === 'gym');
  let best = -1, bn = 0;
  w.nodes.forEach((nd, i) => { if (nd.type !== 'level' || !isDone(k, i, p)) return; const n = nodeWords(k, i, p).filter(canRise).length; if (n > bn) { bn = n; best = i; } });
  if (bossI >= 0 && done[bossI] && gymJ >= 0 && bn > 0) return { node: -1, gym: gymJ };
  return { node: best, gym: -1 };
}
// Delar ut de medaljer som har förtjänats. Ger listan med nya (för resultatrutan).
function checkMedals(p = P) {
  if (!MAP) return []; const got = [], has = p.medals || (p.medals = {});
  MAP.worlds.forEach((w, k) => {
    if (!CONTENT[k]) return; const lv = w.nodes.map((nd, i) => i).filter((i) => w.nodes[i].type === 'level' && nodeWords(k, i, p).length);
    for (const i of lv) {
      const key = `medal:${w.id}:${i}`; if (has[key] || !isDone(k, i, p) || stopLevel(k, i, p).low < GOLD) continue;
      if (sync.record(pid(p), 'medal', { key, world: w.id, node: i, bv: BV }, { once: key })) { has[key] = { key }; got.push({ k, i, name: w.nodes[i].name }); }
    }
    const wkey = `medal:${w.id}`;
    if (!has[wkey] && lv.length && lv.every((i) => has[`medal:${w.id}:${i}`]) && sync.record(pid(p), 'medal', { key: wkey, world: w.id, bv: BV }, { once: wkey })) { has[wkey] = { key: wkey }; got.push({ k, world: true, name: w.name }); }
  });
  return got;
}
// Orden som är kvar att träna på banan: under Steel, eller på en ö de som inte är fria.
const weakAt = (k, i, p = P) => { const L = IS.isIsle(k) ? isleLit(i, p) : null; return nodeWords(k, i, p).filter((it) => (L ? (L[it.id] || 0) < K.isles.free : tierOf((p.words || {})[it.id]) < STEEL)); };
const unlearned = (k, i, p = P) => weakAt(k, i, p).length;
// Stjärnor (v43): samma sak på kartan, i rutan, på resultatet och i kraven. 0 = klarad men orden sitter inte än, 1 = hälften av
// orden Iron (det milstolparna kräver), 2 = hälften Steel (det bossen kräver av världen), 3 = nio av tio Steel. null = banan har inga ord.
const stopMats = (k, i, p = P) => { const m = [0, 0, 0, 0]; for (const it of nodeWords(k, i, p)) m[Math.max(0, Math.min(3, tierOf((p.words || {})[it.id])))]++; return m; };      // antal ord på Wood (och omötta), Iron, Steel, Gold eller mer
const STAR = [[1, 0.5], [STEEL, 0.5], [STEEL, 0.9]];
function stopStars(k, i, p = P) { if (IS.isIsle(k)) { const st = isleState(i, p); return st.n ? st.stars : null; } const m = stopMats(k, i, p), n = m.reduce((a, b) => a + b, 0); if (!n) return null; let s = 0; for (const [tier, share] of STAR) { if (m.slice(tier).reduce((a, b) => a + b, 0) < Math.ceil(share * n - 1e-9)) break; s++; } return s; }
// Vad som fattas till nästa stjärna: { more, tier }, eller null när alla tre är tagna.
function nextStar(k, i, p = P) { const s = stopStars(k, i, p); if (s == null || s > 2) return null; const m = stopMats(k, i, p), n = m.reduce((a, b) => a + b, 0), [tier, share] = STAR[s]; return { more: Math.ceil(share * n - 1e-9) - m.slice(tier).reduce((a, b) => a + b, 0), tier: TIERS[tier].name }; }
const nextLine = (k, i, p = P) => (IS.isIsle(k) ? IS.nextText(isleState(i, p)) : nextStarText(nextStar(k, i, p)));
const nextStarText = (x) => (x ? `${x.more} more ${x.tier} ${x.more === 1 ? 'word' : 'words'} for the next star.` : 'All three stars!');
// Värdet i kartans done-lista: måste vara minst 1 för en klarad bana (0 = inte klarad). Kartan ritar inf.stars.
const wordStars = (k, i, fallback, p = P) => { const s = stopStars(k, i, p); return s == null ? fallback : Math.max(1, s); };
// Nästa milstolpe i världen (K.gate.node): banan som är låst tills varje ordbana före den har en stjärna. null = ingen kvar.
function milestone(k, p = P) {
  const G = K.gate && K.gate.node, w = MAP && MAP.worlds[k]; if (!G || !G.on || k < G.from || !w || !CONTENT[k] || (p.open && p.open[R.WORLD_IDS[k]])) return null;
  const lv = w.nodes.map((nd, i) => i).filter((i) => w.nodes[i].type === 'level');
  for (const no of G.at) {
    const i = lv[no - 1]; if (i == null || isDone(k, i, p)) continue;
    const before = lv.slice(0, no - 1).filter((j) => nodeWords(k, j, p).length), missing = before.filter((j) => stopStars(k, j, p) < 1);
    return { i, no, name: w.nodes[i].name, need: before.length, have: before.length - missing.length, ok: !missing.length, missing, now: w.nodes.findIndex((nd, j) => !isDone(k, j, p)) === i };
  }
  return null;
}
function starDone() { const out = {}; MAP.worlds.forEach((w, k) => { const arr = (P.done || {})[w.id]; if (arr) out[w.id] = arr.map((v, i) => (v && w.nodes[i] && w.nodes[i].type === 'level' ? wordStars(k, i, v) : v)); }); for (const key of Object.keys(P.done || {})) if (!(key in out)) out[key] = P.done[key]; return out; }
const isDone = (k, i, p = P) => !!((p.done || {})[R.WORLD_IDS[k]] || [])[i];
// Den klarade banan i världen med flest ord som inte är inlärda (under Steel). -1 om ingen finns.
// En bana är klar för i dag när alla dess svaga ord redan frågats minst K.pick.ringDone gånger i dag (balans v27):
// fler varv samma dag ger då lite, så ringen pekar vidare i stället för på samma bana om och om igen.
const doneToday = (k, i, p = P) => { const n = K.pick && K.pick.ringDone, d = dayNum(); if (!n) return false; const weak = weakAt(k, i, p); return weak.length > 0 && weak.every((it) => { const r = (p.words || {})[it.id]; return r && r.qday === d && r.qn >= n; }); };
function practiceNode(k, p = P) { const ms = milestone(k, p); if (ms && ms.now && !ms.ok) return ms.missing[0];      // står barnet vid en låst milstolpe: banan som saknar stjärna
  const c = contentFor(k, p); let best = -1, bn = 0; if (c) c.nodes.forEach((nd, i) => { if (nd.type !== 'level' || !isDone(k, i, p) || doneToday(k, i, p)) return; const u = unlearned(k, i, p); if (u > bn) { bn = u; best = i; } }); return best; }
// Samma sak, men letar bakåt i tidigare världar om den här inte har någon. Returnerar [värld, nod] eller null.
function practiceTarget(k, p = P) { for (let j = k; j >= 0; j--) { const i = practiceNode(j, p); if (i >= 0) return [j, i]; } return null; }
// Bossens ordmätare för värld k. null = världen har ingen mätare (ingen innehållsfil, eller mätaren är avstängd i balance.js).
// Krav på ord från tidigare världar (K.gate.boss.also). young: antalet för yngre läget. 0 = inget krav.
function alsoReqs(k, p) {
  const G = K.gate && K.gate.boss, out = [];
  for (const a of ((G && G.also) || {})[k] || []) {
    const ca = contentFor(a.world, p), want = p.young && a.young != null ? a.young : a.n; if (!ca || !want) continue;
    const ia = ca.items.filter((it) => counts(it, p)), na = Math.min(ia.length, want), ha = countAt(p.words || {}, ia, a.tier);
    out.push({ world: a.world + 1, tierI: a.tier, tier: TIERS[a.tier].name, color: TIERS[a.tier].color, have: ha, need: na, ok: ha >= na, gymWorld: a.world });
  }
  return out;
}
function bossGate(k, p = P) {
  if (K.quest && K.quest.on && QS.questsOf(k).length && CONTENT[k]) {      // Sentence Volcano och Cloud Castle: uppdragen i stället för ordmätaren
    const have = QS.questsDone(p.quests, k), n = QS.questsOf(k).length, ok = have >= n, forced = !!(p.open && p.open[R.WORLD_IDS[k]]);
    const also = alsoReqs(k, p), miss = also.find((r) => !r.ok);
    return { quest: true, n, have, need: n, left: n - have, tier: '', forced, best: -1, mainOk: ok, gym: miss ? miss.gymWorld : -1, open: forced || (ok && !miss), reqs: [{ world: k + 1, tier: 'quests', color: '#ffd84a', have, need: n, ok, main: true }, ...also] };
  }
  if (IS.isIsle(k)) {      // The Broken Islands: fria ord på alla öar väcker skuggan. Öar som inte är öppnade räknas med sin fulla storlek.
    if (!CONTENT[k]) return null; const sts = Object.keys(IS.ISLES).map((i) => isleState(+i, p)), n = sts.reduce((a, s) => a + (s.n || IS.size(p.young)), 0), have = sts.reduce((a, s) => a + s.free, 0), need = IS.bossNeed(n), forced = !!(p.open && p.open[R.WORLD_IDS[k]]), best = practiceNode(k, p), ok = have >= need;
    return { free: true, n, have, need, left: Math.max(0, need - have), tier: 'Free', forced, best, mainOk: ok, gym: -1, open: forced || ok, reqs: [{ kind: 'free', world: k + 1, tier: 'free', color: '#8ff0ff', have, need, ok, main: true }] };
  }
  const G = K.gate && K.gate.boss, c = contentFor(k, p); if (!G || !c) return null;
  const items = c.items.filter((it) => counts(it, p)), n = items.length, have = countAt(p.words || {}, items, G.tier);
  const need = Math.min(p.young ? K.young.bossMax || Infinity : Infinity, Math.ceil((p.young ? K.young.bossShare : G.share) * n - 1e-9)), forced = !!(p.open && p.open[R.WORLD_IDS[k]]), best = practiceNode(k, p);
  // Finns ingen bana att öva på hålls bossen öppen: mätaren får aldrig stänga in ett barn. (En helt ny spelare har inte klarat första banan, och då sover bossen.)
  // Krav på ord från tidigare världar (K.gate.boss.also, v32), till exempel tio ord från värld 1 på Gold. De övas i den världens
  // ordgym, som alltid finns, så de håller bossen stängd även när det inte finns någon bana att öva på här.
  const reqs = [{ world: k + 1, tierI: G.tier, tier: TIERS[G.tier].name, color: TIERS[G.tier].color, have, need, ok: have >= need || (best < 0 && isDone(k, 0, p)), main: true }, ...alsoReqs(k, p)];
  const miss = reqs.find((r) => !r.ok && !r.main);
  return { n, have, need, left: Math.max(0, need - have), tier: TIERS[G.tier].name, forced, best, reqs, mainOk: reqs[0].ok, gym: miss ? miss.gymWorld : -1, open: forced || reqs.every((r) => r.ok) };
}
// Kraven i ord, ett per rad: "World 1 Gold words: 4 of 10".
const reqLine = (r) => `World ${r.world} ${r.tier} words: ${Math.min(r.have, r.need)} of ${r.need}` + (r.ok ? ' ✔' : '');
const withText = (g) => (g ? { ...g, text: meterText(g) } : null);
const meterText = (g) => (g.free ? (g.open ? 'The boss is awake!' : `Free words: ${g.have} of ${g.need}.`) : g.quest ? (g.open ? 'The boss is awake!' : !g.mainOk ? `Find the lost things first: ${g.have} of ${g.n}.` : g.reqs.filter((r) => !r.main).map(reqLine).join('. ') + '.') : g.reqs && g.reqs.length > 1 ? (g.open ? 'The boss is awake! ' : 'To wake the boss: ') + g.reqs.map(reqLine).join('. ') + '.'
  : g.left > 0 ? `${g.have} of ${g.need} Steel words. Make ${g.left} more to wake the boss.` : 'The boss is awake!');
const meterHTML = (g) => `<div class="meter"><i style="width:${Math.min(100, Math.round(100 * g.have / Math.max(1, g.need)))}%"></i></div>`;
// ---------- Målet (goal.js): starka ord väcker bossen. Mätaren på kartan, sidan bakom den, resultatet och boken läser samma sak. ----------
function goalOf(k, p = P) {
  const w = MAP && MAP.worlds[k], bi = w ? w.nodes.findIndex((nd) => nd.type === 'boss') : -1; if (bi < 0 || isDone(k, bi, p)) return null;
  const g = bossGate(k, p); if (!g) return null;
  const foe = roster().find((e) => e.world === k && e.tier === 'boss');
  const ms = milestone(k, p), reqs = (ms && !ms.ok ? [{ kind: 'star', world: k, no: ms.no, node: ms.i, have: ms.have, need: ms.need, ok: false }] : []).concat((g.reqs || []).map((r) => ({ kind: r.kind ? r.kind : r.main && g.quest ? 'quest' : r.tierI === STEEL ? 'strong' : 'gold', world: r.world - 1, have: r.have, need: r.need, ok: r.ok })));
  // Banorna som visas: i den värld där det första ouppfyllda ordkravet finns, annars världen själv.
  const wk = (ms && !ms.ok ? { world: k } : reqs.find((r) => !r.ok && r.kind !== 'quest') || { world: k }).world, ww = MAP.worlds[wk], book = p.words || {}, best = practiceNode(wk, p), miss = wk === k && ms && !ms.ok ? ms.missing : [], done = (p.done || {})[ww.id] || [], cur = ww.nodes.findIndex((nd, i) => !done[i]);
  let no = 0;
  const stops = ww.nodes.map((nd, i) => { if (nd.type !== 'level') return null; no++;
    const L = IS.isIsle(wk) ? isleLit(i, p) : null, words = nodeWords(wk, i, p).map((it) => { const r = book[it.id], s = L ? (L[it.id] || 0) >= K.isles.free : !!r && tierOf(r) >= STEEL; return { it, met: !!r, strong: s, tier: r ? Math.max(0, Math.min(3, tierOf(r))) : 0, lit: L ? Math.min(K.isles.full, L[it.id] || 0) : null }; });
    return { i, no, name: nd.name, done: !!done[i], locked: !done[i] && (i !== cur || !!(wk === k && ms && ms.now && !ms.ok && ms.i === i)), stars: stopStars(wk, i, p) || 0, mats: stopMats(wk, i, p), free: L ? isleState(i, p) : null, next: nextLine(wk, i, p), miss: miss.includes(i) && !!done[i], best: i === best, strong: words.filter((x) => x.strong).length, n: words.length, words }; }).filter(Boolean);
  return { k, mile: ms, bossNode: bi, name: foe ? foe.name : w.nodes[bi].name, foe: foe ? foe.id : '', open: g.open, forced: g.forced, reqs, world: wk, worldName: ww.name, isle: IS.isIsle(wk), stops, quest: !!(g.quest && questNow()) };
}
function openGoal(k) {
  const g = P && goalOf(k); if (!g) return; if (MAP) MAP.closeCard(); if (screen !== 'map') enterMap(false);
  GOAL.openGoal($('goal'), g, { play, sv: heardFew('goal'), onStop: (wk, i) => goPractice(wk, i), onGym: (wk) => startGym(wk), onQuest: openQuest, onBoss: () => goPractice(k, g.bossNode) });
}
// Mätaren överst på kartan följer världen som visas. Kartan ropar på GAME.view när vyn byts.
function goalBar() { const g = P && MAP && MAP.view.mode === 'world' ? goalOf(MAP.view.world) : null; GOAL.bar($('goal-bar'), g, () => openGoal(g.k)); }
// Första gången barnet står vid en låst milstolpe eller en sovande boss öppnas sidan av sig själv, en gång per lås och barn.
function goalOnce() {
  const k = curWorldIdx(), g = goalOf(k); if (!g) return; const gate = g.mile && g.mile.now && !g.mile.ok;
  if (!gate && (g.open || MAP.curNode(MAP.worlds[k]) !== g.bossNode)) return;
  const key = gate ? k + ':' + g.mile.i : k; P.goalTold = P.goalTold || {}; if (P.goalTold[key]) return;
  setTimeout(() => { if (screen !== 'map' || storyOn || !$('goal').hidden || !$('quest').hidden || !$('result').hidden) return; P.goalTold[key] = 1; save(); openGoal(k); play(gate ? 'audio/goal-gate.mp3' : IS.isIsle(k) ? 'audio/goal-free.mp3' : 'audio/goal-how.mp3'); }, 2200);
}
// Kravet som en omgång i värld wk arbetar på (annars det första ouppfyllda), och dess läge just nu.
const goalReq = (g, wk) => g.reqs.find((r) => r.kind === 'star' && r.world === wk) || g.reqs.find((r) => r.world === wk && !['quest', 'star'].includes(r.kind)) || GOAL.mainReq(g);
const goalNow = (k, wk) => { const g = goalOf(k); return g ? goalReq(g, wk) : null; };
// Världen barnet står i: den första som inte är helt klarad.
function curWorldIdx(p = P) { const k = R.WORLD_IDS.findIndex((id, j) => { const d = (p.done || {})[id] || []; return !R.nodeCount(j) || d.length < R.nodeCount(j) || d.slice(0, R.nodeCount(j)).some((x) => !x); }); return k < 0 ? R.WORLD_IDS.length - 1 : k; }
// Det kartan behöver veta för att rita nivåer, belöning och ord kvar. Kartan har inga egna regler.
function pushMapInfo() {
  if (!MAP || !MAP.setInfo || !P) return;
  const worlds = {};
  MAP.worlds.forEach((w, k) => {
    const ms = milestone(k), hasC = !!CONTENT[k], done = P.done[w.id] || [], bossI = w.nodes.findIndex((nd) => nd.type === 'boss');
    worlds[w.id] = {
      ...(() => { const r = hasC ? ringChoice(k) : { node: -1, gym: -1 }; return { best: r.node, gymRing: r.gym }; })(),
      gate: bossI >= 0 && !done[bossI] ? withText(bossGate(k)) : null,
      medal: !!(P.medals || {})[`medal:${w.id}`],
      side: (w.side || []).map((nd) => (nd.type === 'shop' ? { shop: { sells: shopSells(k), fresh: shopOpen(k) && !(P.shops || {})[w.id] } } : miniInfo(w, nd, nd.after))),
      nodes: w.nodes.map((nd, i) => {
        const info = R.nodeInfo(w.id, i);
        if (nd.type === 'chest') return { gold: R.chestGold(info.rec) };
        if (nd.type === 'mini') return miniInfo(w, nd, i);
        return { rec: info.rec, f: R.rewardFactor(P.level, info.rec), bonus: done[i] ? 0 : R.levelBonus({ type: nd.type, rec: info.rec }, true, true), left: hasC && nd.type === 'level' ? unlearned(k, i) : null, n: hasC && nd.type === 'level' ? nodeWords(k, i).length : null,
          weak: hasC && nd.type === 'level' ? weakAt(k, i).slice(0, 8).map((it) => it.en) : null,
          ...(hasC && nd.type === 'level' && nodeWords(k, i).length ? { ...stopLevel(k, i), stars: stopStars(k, i), mats: IS.isIsle(k) ? null : stopMats(k, i), free: IS.isIsle(k) ? isleState(i) : null, next: nextLine(k, i) } : {}), mile: ms && ms.i === i ? { have: ms.have, need: ms.need, ok: ms.ok } : null, medal: !!(P.medals || {})[`medal:${w.id}:${i}`] };
      }),
    };
  });
  setTimeout(goalBar, 0);
  MAP.setInfo({ level: P.level, free: (K.falloff && K.falloff.free) || 0, worlds });
}
// Det kartan visar i rutan för ett minispel: spelets namn och en rad om vad man gör, guldet, och om dagens guld är hämtat.
// anchor = nodindex som guldet räknas efter (nodens eget, eller noden som sidostoppet ligger efter).
function miniInfo(w, nd, anchor) {
  if (nd.mini && nd.mini.game === 'gym') { const g = K.gym ? Math.round(K.gym.daily * R.enemyGoldAt(P.level)) : 0, got = !!(P.paid || {})['gym:' + today()];      // ordgymmet: ett sidostopp som inte är ett minispel
    return { mini: { name: 'Word Gym', desc: 'Train all your words here. Stronger words give gold.', first: g, daily: g, played: true, got } }; }
  const gs = [].concat(nd.mini.game).filter((id) => MINI[id]).map((id) => MINI[miniFor(id, P.reading !== false)]), st = (P.mini || {})[w.id + ':' + nd.slot], rec = R.nodeInfo(w.id, anchor).rec, day = today();
  return { mini: { name: gs.map((g) => g.name).join(' or '), desc: gs.length > 1 ? 'You choose.' : gs.length ? gs[0].desc : '', first: R.miniGold(rec, true), daily: R.miniGold(rec, false), played: !!(st && st.first), got: !!(st && (st.first === day || st.last === day)) } };
}
// Till kartan med rutan för en viss bana öppen.
// ---------- Uppdragen i Sentence Volcano och Cloud Castle (quests.js, K.quest) ----------
// Skuggor av tre saker syns, barnet trycker på den gröna knappen, kartan flyttar sig till den gamla världen, och striden börjar där.
const questNow = () => (P && K.quest && K.quest.on ? QS.pendingQuest(P.quests, (h, i) => !!CONTENT[h] && isDone(h, i)) : null);
// Ord ur klara uppdrag som det yngre läget inte har i sina egna listor: de fortsätter att repeteras i senare världar.
const questItems = (k) => QS.QUESTS.filter((q) => (P.quests || {})[q.id] && q.world < k && CONTENT[q.world]).flatMap((q) => { const have = new Set(contentFor(q.world).items.map((it) => it.id)); return CONTENT[q.world].items.filter((it) => q.pool.includes(it.id) && !have.has(it.id) && P.words[it.id]); });
function questContent(k, i, ws) {
  const c = contentFor(k), have = new Set(c.items.map((it) => it.id));
  return { ...c, items: [...c.items, ...ws.filter((it) => !have.has(it.id)).map((it) => ({ ...it, node: i + 1 }))], nodes: c.nodes.map((n, j) => (j === i ? { n: i + 1, type: 'level', name: n.name, introduce: ws.map((it) => it.id), phrases: [], sentences: [] } : n)) };
}
function questChip() {
  const q = questNow(), el = $('quest-chip'); el.hidden = !q; if (!q) return;
  const it = QS.questWords(q, CONTENT[q.world].items.filter((x) => x.pic && !x.combo), P.words || {})[0]; el.innerHTML = (it ? `<span class="shade">${pic(it)}</span>` : '') + '<b>?</b>'; el.onclick = openQuest;
}
function openQuest() {
  const q = questNow(); if (!q || !MAP) return; const w = MAP.worlds[q.world], ws = QS.questWords(q, CONTENT[q.world].items.filter((x) => x.pic && !x.combo), P.words || {});
  if (!ws.length) return;
  // Banan: en klarad bana i den världen, helst den där det första ordet hör hemma.
  const lv = w.nodes.map((n, j) => j).filter((j) => w.nodes[j].type === 'level'), ok = lv.filter((j) => isDone(q.world, j)), i = (ok.length ? ok : lv).sort((a, b) => Math.abs(a - (ws[0].node - 1)) - Math.abs(b - (ws[0].node - 1)))[0];
  const el = $('quest'); el.hidden = false; el.innerHTML = `<div class="qbox"><button class="qx" aria-label="Close">✕</button><h2>Where is it?</h2><div class="qthings">${ws.map((it) => `<button><span class="shade">${pic(it)}</span><b>?</b></button>`).join('')}</div><button class="btn big qgo">World ${q.world + 1}: ${esc(w.name)} ▶</button></div>`;
  const things = [...el.querySelectorAll('.qthings button')], hear = (n) => { things.forEach((b, j) => b.classList.toggle('lit', j === n)); things[n].querySelector('b').textContent = ws[n].en; return play(`audio/${ws[n].audio}.mp3`); };
  things.forEach((b, n) => (b.onclick = () => hear(n)));
  let on = true; const shut = () => { on = false; el.hidden = true; };
  el.querySelector('.qx').onclick = shut;
  (async () => { await play('audio/s/q_where.mp3'); for (let n = 0; n < ws.length && on; n++) { await hear(n); await new Promise((r) => setTimeout(r, 350)); } })();
  el.querySelector('.qgo').onclick = () => { shut(); play('audio/ph_lets_go.mp3'); MAP.setView('world', q.world); $('quest-chip').hidden = true; const who = P;
    setTimeout(() => { if (screen === 'map' && P === who) startBattle(q.world, i, { ...w.nodes[i], quest: q, questWords: ws }, w); else questChip(); }, 2200); };
}
function goPractice(k, i) { enterMap(false); if (MAP) { afterMapChange(); if (i >= 0 && MAP.focus) MAP.focus(k, i); } }
function renderBar() {
  $('me-name').textContent = P.name; $('me-level').textContent = P.level; $('me-xp').style.width = (100 * P.xp / xpToLevel(P.level)) + '%';
  $('gear-dot').hidden = sparksFree() <= 0; putTitle($('me-title'), P.skills);      // en oanvänd spark syns som en gnista på Gear-knappen
  const g = new Sharp(W, H, 3); SFX.drawHeroWithSkills(g, P.look, { helmet: P.eq.helmet && BY_ID[P.eq.helmet] }, { t: 0.9, noShadow: true, busy: true }, lookOf(P.skills), null);
  const full = document.createElement('canvas'); full.width = W * 3; full.height = H * 3; g.paint(full.getContext('2d'));
  const cv = (id, w, h) => { const c = $(id); if (c.width !== w * 3) { c.width = w * 3; c.height = h * 3; } return c.getContext('2d'); };
  const ctx = cv('b-gear-c', 24, 24); ctx.clearRect(0, 0, 72, 72); ctx.drawImage(full, 81, 36, 72, 72, 0, 0, 72, 72);
  // Players: familjens tre hjältar bredvid varandra. (Butiken har ingen knapp här sedan 2026-11-16: den är en plats i varje värld.)
  const pg = new Sharp(40, 24, 3); S.profiles.filter((q) => !q.demo && syns(q)).forEach((p, i, alla) => { pg.push(i * 12 - 15 + (3 - alla.length) * 6, 2, 0, 0.55); SFX.drawHeroWithSkills(pg, p.look, gearOf(p), { t: 0.9, noShadow: true, noPet: true, noFx: true, busy: true }, lookOf(p.skills), null); pg.pop(); });
  pg.paint(cv('b-who-c', 40, 24));
  const bg = new Sharp(24, 24, 3), COVER = ramp('#7a4cc0'), PAGE = ramp('#f4ead0'), GOLD = ramp('#f2b632');
  bg.begin(); bg.poly([[3, 6], [12, 8], [21, 6], [21, 19], [12, 21], [3, 19]], COVER, 3); bg.end();
  bg.begin(); bg.poly([[5, 5], [12, 7], [12, 19], [5, 17]], PAGE, 4); bg.poly([[12, 7], [19, 5], [19, 17], [12, 19]], PAGE, 3); bg.end();
  bg.begin(); for (const y of [9, 12, 15]) { bg.rect(7, y, 3, 1, COVER, 2); bg.rect(14, y - 1, 3, 1, COVER, 2); } bg.dot(17, 8, GOLD, 5); bg.end({ outline: false, edge: false });
  bg.paint(cv('b-book-c', 24, 24));
}
$('b-book').onclick = () => openBook(); $('b-gear').onclick = () => openGear(); $('b-who').onclick = () => { P = null; renderWho(); show('who'); };
document.querySelectorAll('.back').forEach((b) => (b.onclick = () => enterMap(false)));
$('mini-back').onclick = () => leaveMini();

// ---------- Strid ----------
function wordsFor(k, i) { const n = words.length, off = (k * 6 + Math.floor(i / 3) * 3) % n; return Array.from({ length: 12 }, (_, j) => words[(off + j) % n]); }
let goal0 = null;                                            // målets läge när striden började (mätaren på resultatskärmen växer därifrån)
let run = null;                                              // den pågående omgången: nivå och värden vid start, ord som blivit starkare
function startBattle(k, i, node, w) {
  if (battle) { battle.destroy(); battle = null; }          // aldrig två strider samtidigt
  closeStopPage();
  $('result').hidden = true;
  show('battle');
  P.words = P.words || {};
  node = { ...node, ...R.nodeInfo(w.id, i) };                // banans rekommenderade nivå och lättnad (balance.js)
  if (node.quest) Object.assign(node, R.nodeInfo(node.quest.home, node.quest.after - 1), { waves: K.quest.waves });      // ett uppdrag: lika svårt som banan det hör till
  if (IS.isIsle(k) && node.type === 'level') { openIsle(i); const st = isleState(i); node.home = IS.ISLES[i].home; node.gloom = 1 - st.free / Math.max(1, st.n); }      // fiender och bakgrund från öns värld, mörkare ju fler ord som är fångna
  goal0 = { k: curWorldIdx(), r: goalNow(curWorldIdx(), k) };
  run = { level: P.level, stats: heroStats(P), words: 0, wordXp: 0, sparks: P.sparks ? P.sparks.earned : 0 };
  const C = node.quest ? questContent(k, i, node.questWords) : contentFor(k);                                   // världar med innehållsfil har byggd pedagogik, övriga kör enkla frågor tills vidare
  const quiz = C ? new Quiz({ sfx, newCap: P.young ? K.newPerRunYoung : K.newPerRun, content: C, prior: Object.keys(CONTENT).filter((j) => +j < k).flatMap((j) => contentFor(+j).items).concat(questItems(k)), nodeIdx: i, book: P.words, lights: IS.isIsle(k) && node.type === 'level' ? { ...isleLit(i) } : null, onLight: (it, n) => { if (n === K.isles.free && battle) battle.note(`${it.en} is free!`, '#8ff0ff'); }, day: dayNum(), reading: P.reading !== false, readShare: K.readShare, bareShare: K.bareShare, play, save,
    onAnswer: (t, right, up) => { if (!t.item) { sync.record(pid(P), 'answer', { word: 's:' + t.sentence.id, exercise: t.type, correct: right && !t.slips, stage: w.id + ':' + i, ms: t.ms, chosen: t.slips ? 'slips:' + t.slips : null }); return; }      // en mening: antal felsteg sparas
      // t.ex = bossuppgiftens eget namn, eller 'meet' för ett möt-kort (då är ms tiden kortet stod uppe). Ett svar som fick hjälp av boken står med 'book' i chosen.
      const chosen = t.helped ? ('book' + (right || !t.chosen ? '' : ':' + t.chosen)).slice(0, 64) : right ? null : t.chosen;
      sync.record(pid(P), 'answer', { word: 'en:' + t.item.id, exercise: t.ex || t.type, correct: right, stage: w.id + ':' + i, ms: t.ms, chosen }); if (up && up.up) wordUp(t.item, up); },
    who: pid(P), young: !!P.young, me: { look: P.look, gear: gearOf(P) }, onWord: (it, up) => { if (up && up.up) wordUp(it, up); } }) : null;      // ord i en mening som byggdes utan fel
  // Bossar med egen mekanik (boss/index.js, K.boss.on i balance.js). kept = ordstenar som står kvar från förra försöket:
  // de sparas bara på den här enheten (P.bossKeep), inte i händelseloggen.
  const bossFor = quiz && node.type === 'boss' ? (bt, def) => makeBoss(bt, def, { kept: (P.bossKeep || {})[w.id] || 0, young: !!P.young, data: BOSSDATA, svShow: heardFew, tempo: TEMPO }) : null;
  // Banans boksida (wordpage.js, K.page): bara vanliga banor i världar med innehållsfil. pg = det som sparas om sidan i
  // stage-händelsen (se pageLog), heard = nya ord som har hörts på sidan (delas mellan öppningarna under striden).
  const stop = w.id + ':' + i, pageOn = !!(quiz && K.page && K.page.on && node.type !== 'boss' && quiz.own.length), heard = new Set();
  const pg = run.pg = pageOn ? { pre: 0, s: 0, t: 0, w: 0, nw: 0, hd: 0, pw: 0, pk: 0, ps: 0, pt: 0 } : null, me = run;
  const pageOf = (o) => openStopPage({ title: node.name, words: quiz.own, book: P.words, fresh: quiz.newNow(), reading: P.reading !== false, heard, ...o });
  // Bokknappen under striden: striden väntar medan sidan är öppen. Är en fråga på ett av sidans ord uppe gäller K.page.peek:
  // 'helped' = svaret spelas som vanligt men ger ordet inga poäng den gången (ett bokmärke vid ordet), 'free' = kostar inget.
  const peek = () => {
    if (!battle || pageUp || !battle.pause()) return;
    hush();
    const q = battle.openQuestion(), mine = !!(q && q.item && quiz.own.includes(q.item));
    if (mine && K.page.peek === 'helped' && !q.helped) { q.helped = true; battle.markHelped(); }
    pageOf({ mode: 'peek', helped: mine && !!q.helped, onClose: (st) => {
      pg.pk++; pg.ps += st.secs; pg.pt += st.taps;
      if (!battle || run !== me) return;
      battle.resume();
      const again = $('battle-root').querySelector('.quiz .speak .again');      // frågans ljud en gång till
      if (battle.phase === 'ask' && again && again.parentNode.style.visibility !== 'hidden') again.click();
    } });
  };
  const begin = (power) => {
    battle = new Battle($('battle-root'), { profile: P, worldIdx: k, nodeIdx: i, node, words: wordsFor(k, i), quiz, bossFor, showFor, rewardMult: R.rewardFactor(P.level, node.rec), play, sfx, boom, bossFilm, voiceIdle, army: ST.armyFor(P.story, ARMY, ARMY_TEST), onEnd: (r) => (node.quest ? endBattle(r, k, i, node, w) : maybeStory(r, k, i, node, w, () => endBattle(r, k, i, node, w))),
      onBook: pageOn ? peek : null, bookCount: pageOn ? () => quiz.newNow().length : null, power: !!power, powerMult: K.powerStart ? K.powerStart.mult : 1 });
    // Fel ord i en mening: uppgiften fortsätter. De första (K.ex.freeSlips) är gratis, sedan slår fienden varje gång.
    if (quiz) quiz.onSlip = (t) => { if (!battle) return; if (t && t.slips <= (K.ex.freeSlips || 0)) battle.note('Oops! Try again', '#ffe14d'); else battle.slip(); };
    if (power) battle.note('⚡ Power start!', '#ffe14d');
    if ((P.runs || 0) < 3) { play('audio/en-listen.mp3'); toast('Listen, and choose the picture.' + sv('listen', 'Lyssna och välj bilden.')); }
  };
  // Sidan öppnas före striden första gången banan spelas efter att sidan kom (en gång per bana och barn, även om banan
  // redan är klarad), och därefter bara så länge banan har ord som barnet inte har mött. Annars börjar striden direkt.
  const firstTime = !(P.pages || {})[stop];
  if (!pageOn || node.quest || !(firstTime || quiz.own.some((it) => !P.words[it.id]))) return begin(false);
  if (firstTime) { sync.record(pid(P), 'page', { stop, bv: BV }, { once: 'page:' + stop }); (P.pages || (P.pages = {}))[stop] = 1; save(); }
  const charge = !!(K.powerStart && K.powerStart.on);
  const shut = (st) => { pg.pre = 1; pg.s = st.secs; pg.t = st.taps; pg.w = st.words; pg.hd = st.heard; pg.pw = st.power ? 1 : 0; };
  pg.nw = quiz.newNow().length;
  pageOf({ mode: 'pre', charge, onClose: (st) => { shut(st); if (run === me) begin(st.power); },
    onLeave: () => { if (run === me) run = null; enterMap(false); } });      // tillbaka till kartan utan strid: inget bokförs utöver att sidan är visad
}
// Sidan som är öppen (wordpage.js), eller null. Högst en åt gången, och den ligger över stridens skärm.
let pageUp = null, PAGE_IMG = null;
function closeStopPage() { if (pageUp) { const p = pageUp; pageUp = null; p.close(); } }
function openStopPage(o) {
  closeStopPage();
  if (PAGE_IMG === null) {      // Page, bokens ägare, i rubriken (samma ritning som i introfilmen)
    try { const g = new G(24, 22); g.push(12, 21); drawPage(g, 0.4, {}); g.pop(); const c = document.createElement('canvas'); c.width = 24; c.height = 22; g.paint(c.getContext('2d')); PAGE_IMG = c.toDataURL(); } catch (e) { PAGE_IMG = ''; }
  }
  const done = (fn) => (st) => { pageUp = null; if (fn) fn(st); };
  pageUp = openWordPage($('battle'), { ...o, say, hush, sfx, img: PAGE_IMG, svShow: heardFew, onClose: done(o.onClose), onLeave: o.onLeave ? done(o.onLeave) : null });
  return pageUp;
}
// Det som sparas om boksidan i stage-händelsen (fältet pg), för att kunna se i efterhand hur sidan används. Fältet saknas
// när sidan varken visades eller öppnades. pre 1 = sidan visades före striden, s = sekunder på den, t = tryck på rader
// och flaggor, w = olika ord som hördes, nw = nya ord på sidan, hd = så många av dem som hördes, pw 1 = Power start
// tjänades, pk = antal gånger boken öppnades under striden, ps och pt = sekunder och tryck då, h = svar som fick hjälp av boken.
function pageLog(st, log) {
  const g = st && st.pg, h = log.filter((l) => l.helped).length; if (!g || !(g.pre || g.pk)) return undefined;
  const o = {}; if (g.pre) Object.assign(o, { pre: 1, s: g.s, t: g.t, w: g.w, nw: g.nw, hd: g.hd }); if (g.pw) o.pw = 1;
  if (g.pk) Object.assign(o, { pk: g.pk, ps: g.ps, pt: g.pt }); if (h) o.h = h;
  return o;
}
// Ett ord har nått en ny högsta nivå i boken: xp bokförs direkt som en egen händelse, så att den finns kvar även om
// striden sedan förloras eller avbryts. Nyckeln per ord och nivå gör att samma nivå aldrig betalas två gånger, varken
// av två enheter eller efter en omstart. Nivåer som ordet nådde före balans v2 betalas inte i efterhand (mt i words.js).
function wordUp(item, up) {
  if (!K.learn || !run) return;
  let got = 0, gotGold = 0;
  for (let tier = up.top + 1; tier <= up.after; tier++) {
    const key = `w:${item.id}:${tier}`, xp = R.learnXp(tier, run.level, xpToLevel, R.learnMult(P.young)), gold = R.learnGold(tier, run.level);
    if (!xp || P.paid[key]) continue;
    if (sync.record(pid(P), 'grant', { gold, xp, reason: 'word', word: item.id, tier, bv: BV }, { once: key })) { got += xp; gotGold += gold; }
    P.paid[key] = 1;
  }
  if (!got) return;
  run.words++; run.wordXp += got; run.wordGold = (run.wordGold || 0) + gotGold;
  if (battle && battle.note) battle.note(`${item.en}: ${TIERS[up.after].name}!`, TIERS[up.after].color);      // xp och guld visas på slutskärmen (lugnare, 2026-11-17)
}
const LOSSES = {};      // förluster i rad per bana (bara i minnet): efter två pekar resultatskärmen tydligt mot att träna ord
// ---------- Listen to the story: en kort berättelse efter en vunnen strid (listen-story.js) ----------
// Kommer efter varje vunnen strid, högst K.listen.perDay gånger per stopp och dag, och växlar mellan stoppets berättelser. Bara ord barnet har mött, eller som hör till världens stopp fram till detta, kan bli luckor. Första
// försöket på en lucka räknas i ordboken som listen_pick_picture (raden läggs i stridens logg, så att ordningen i
// händelseloggen blir densamma som här). Händelsen 'lstory' minns att berättelsen har spelats; en äldre klient hoppar över den.
let LSD = null;
const loadStories = () => (LSD = LSD || fetch('content/listen-stories.json').then((r) => (r.ok ? r.json() : null)).catch(() => null));
function maybeStory(r, k, i, node, w, then) {
  if (!r.win || r.gaveUp || !CONTENT[k] || !(K.listen && K.listen.on)) return then();
  loadStories().then((data) => {
    const isle = IS.isIsle(k) && node.type === 'level' ? IS.ISLES[i] : null, met0 = (id) => !!(P.words || {})[id];      // på en ö: en gammal berättelse ur öns värld, den som passar barnets svagaste ord bäst
    const old = isle ? data && data.stories.filter((s) => (isle.mix ? s.world <= OLD().length : s.world === isle.home + 1)).map((s) => { const g = [...new Set(s.lines.join(' ').match(/\{([^}]+)\}/g) || [])].map((x) => x.slice(1, -1).split('|')[0]); return { s, v: g.filter((id) => !met0(id)).length * 10 + g.reduce((a, id) => a + Math.max(0, tierOf((P.words || {})[id])), 0) / Math.max(1, g.length) + (((P.lstory || {})['s:' + s.id] || {}).n || 0) * 5 }; }).sort((a, b) => a.v - b.v).map((x) => x.s) : null;
    const list = old || (data ? data.stories.filter((s) => s.world === k + 1 && s.stop === i + 1) : []);
    const key = w.id + ':' + i, last = (P.lstory || {})[key];
    if (!list.length || (last && last.day === today() && last.dn >= (K.listen.perDay || 1) && !r.force)) return then();      // högst perDay berättelser per stopp och dag
    const story = list[old ? 0 : (last ? last.n : 0) % list.length], items = {};
    for (let j = k; j >= 0; j--) { const c = contentFor(j); if (c) for (const it of c.items) items[it.id] = items[it.id] || it; }      // världens egen kopia först: ett lånat ord (yngre läget) räknas där men inte i värld 1
    const book = P.words || (P.words = {}), here = new Set((contentFor(k).nodes || []).slice(0, i + 1).flatMap((nd) => nd ? [...(nd.introduce || []), ...(nd.phrases || [])] : [])), met = (it) => (!!book[it.id] || here.has(it.id)) && counts(it, P), log = battle && battle.quiz ? battle.quiz.log : null, day = dayNum();
    let gold = 0;
    unlock();
    playStory({
      story, data, item: (id) => items[id] || null, pic, ctx: () => { unlock(); return actx; }, young: !!P.young,
      canGap: met, pool: Object.values(items).filter(met), fresh: (contentFor(k).nodes[i] || {}).introduce || [],
      onAnswer: (it, right, chosen) => {
        const up = recordWord(book, it.id, right, 'listen_pick_picture', day);
        if (log) log.push({ id: it.id, type: 'listen_pick_picture', right });
        sync.record(pid(P), 'answer', { word: 'en:' + it.id, exercise: 'story_listen', correct: right, stage: key, chosen: right || !chosen ? null : chosen.id });
        if (right) gold += Math.round(K.listen.gold * R.enemyGoldAt(P.level));
        if (up && up.up) wordUp(it, up);
      },
      onDone: (res) => {
        sync.record(pid(P), 'lstory', { world: w.id, node: i, story: story.id, day: today(), right: res.right, n: res.n, bv: BV });
        if (gold && sync.record(pid(P), 'grant', { gold, xp: 0, reason: 'story', bv: BV }, { once: 'ls:' + key + ':' + today() + ':' + (last && last.day === today() ? last.dn : 0) })) setTimeout(() => toast(`+${fmt(gold)} gold for the story`), 600);
        then();
      },
    });
  });
}
function endBattle(r, k, i, node, w) {
  const first = !(P.done[w.id] && P.done[w.id][i]), st = run || { level: P.level, stats: heroStats(P), words: 0, wordXp: 0 };
  const rw = R.reward(r, node, first, st.level, !!CONTENT[k]), log = battle && battle.quiz ? battle.quiz.log : [];
  closeStopPage();                                            // striden tog slut medan boken var öppen (ska inte kunna hända, men då stängs den)
  for (let c = 0; c < log.length; c += 30) sync.record(pid(P), 'words', { day: dayNum(), a: logRows(log.slice(c, c + 30)) });
  const lit = battle && battle.quiz && battle.quiz.gain; if (lit && Object.keys(lit).length) { sync.record(pid(P), 'light', { stop: w.id + ':' + i, a: lit, bv: BV }); IS.addLight(P.isles, w.id + ':' + i, lit); battle.quiz.gain = {}; }      // ljusen på ön, också efter en förlust
  // Boss med ordstenar: efter en förlust står en del av stenarna kvar till nästa försök (K.boss.keep). Efter en seger börjar raden om.
  const bs = r.boss && r.boss.id ? r.boss : null;
  if (r.boss) { P.bossKeep = P.bossKeep || {}; if (!r.win && r.boss.keep > 0) P.bossKeep[w.id] = r.boss.keep; else delete P.bossKeep[w.id]; }
  const lkey = w.id + ':' + i; if (r.win) delete LOSSES[lkey]; else if (!r.gaveUp) LOSSES[lkey] = (LOSSES[lkey] || 0) + 1;
  rec('stage', { world: w.id, node: i, kind: 'battle', win: r.win, stars: r.stars, gold: rw.gold, xp: rw.xp, bv: BV, lv: st.level, gaveUp: r.gaveUp ? true : undefined, kills: r.kills, pg: pageLog(st, log), quest: node.quest ? node.quest.id : undefined });
  const found = r.win && node.quest ? node.questWords : null;
  if (found) { sync.record(pid(P), 'quest', { q: node.quest.id, words: found.map((x) => x.id), bv: BV }, { once: 'quest:' + node.quest.id }); (P.quests || (P.quests = {}))[node.quest.id] = 1; save(); }
  const medals = r.win ? checkMedals() : [];      // ett stopp där alla ord nu är Gold, och kanske hela världen
  const ups = P.level - st.level, before = st.stats; run = null;
  const newSparks = st.sparks != null && P.sparks ? Math.max(0, P.sparks.earned - st.sparks) : 0;      // nivå, slagen världsboss eller ord i boken gav en spark
  if (newSparks) P.sparkTold = P.sparks.earned;
  const el = $('result'); el.hidden = false; el.className = (r.win ? 'win' : 'lose') + (bs && r.win ? ' boss' : '');
  const nW = node.type === 'level' && !node.quest ? nodeWords(k, i).length : 0, ws = nW ? stopStars(k, i) : r.stars;      // stjärnorna visar ordens nivå på banan
  el.querySelector('.stars').innerHTML = r.win ? [0, 1, 2].map((s) => (s < ws ? '★' : '<i>★</i>')).join('') : '';
  const target = r.win ? null : practiceTarget(k), canPractice = target && !(target[0] === k && target[1] === i), under = !r.win && P.level < node.rec, pushy = canPractice && (under || (LOSSES[w.id + ':' + i] || 0) >= 2);
  // Boss med ordstenar: stenraden, och vid förlust bossens replik, stenarna som står kvar och orden som är värda att öva.
  const stoneRow = bs ? `<span class="stones rstones">${Array.from({ length: bs.stones }, (_, j) => `<i class="${j < bs.lit ? 'lit' : ''}"></i>`).join('')}</span>` : '';
  const bossTop = !bs ? '' : r.win ? `${bs.did || 'You helped'} ${node.name}.\n${stoneRow}` :
    `<span class="bquote">"${esc(bs.lose[0])}"<small>${esc(bs.lose[1])}</small></span>${stoneRow}You lit ${bs.lit} of ${bs.stones} stones.` + (bs.keep ? ` <b>${bs.keep} ${bs.keep === 1 ? 'stays' : 'stay'} lit</b> for next time.` : '') + '\n';
  const missed = bs && !r.win ? bs.missed || [] : [];
  el.querySelector('.lines').innerHTML = (bs ? bossTop : found ? `<span class="qfound">${found.map((x) => `<span>${pic(x)}<b>${esc(x.en)}</b></span>`).join('')}</span>` : r.win ? `You won at ${node.name}.\n` + (nW ? `${IS.isIsle(k) ? GOAL.freeBar(isleState(i)) : GOAL.matBar(stopMats(k, i))}<b class="grow">${nextLine(k, i)}</b>\n` : '') : `You reached fight ${Math.min(r.kills + 1, r.fights)} of ${r.fights}.\n`) +
    `<b>+${fmt(rw.gold + (st.words ? st.wordGold || 0 : 0))} gold</b>   <b>+${fmt(rw.xp + (st.words ? st.wordXp || 0 : 0))} XP</b>` +      // en rad med summan (lugnare skärm, 2026-11-17)
    (st.words ? `\n<b class="grow">${st.words} ${st.words === 1 ? 'word' : 'words'} got stronger</b>` : '') +
    (rw.factor < 1 ? '\nToo easy now: small reward.' : '') +
    (r.mini ? `\n<b style="color:#ffd84a">★ Mini-boss defeated!</b> ${esc(r.mini.name)} dropped <b>+${fmt(Math.round(r.mini.gold * rw.factor))} bonus gold</b>.` : '') +      // minibossens extra guld (ingår i summan ovan)
    medals.map((m) => (m.world ? `\n<b class="medal">🏅 World medal! Every word in ${esc(m.name)} is Gold.</b>` : `\n<b class="medal">🏅 Gold medal! Every word at ${esc(m.name)} is Gold.</b>`)).join('') +
    (ups ? `\n<b>Level ${P.level}!</b> You are stronger now.` : '') +
    (newSparks ? `\n<span class="newspark"><i class="spark"></i>${newSparks > 1 ? newSparks + ' new sparks!' : 'New spark!'}</span>` : '') +
    (under ? `\n<b class="warn">This level is Lv ${node.rec}. You are Lv ${P.level}.</b>` : '') +
    (missed.length ? `\nPractice these words:<span class="rmiss">${missed.map((it, j) => `<button data-i="${j}">${pic(it)}<span>${esc(it.en)}</span></button>`).join('')}</span>` : '') +
    (r.win ? '' : canPractice ? '\nMake your words stronger to level up.' : '\nYou keep your gold and XP.');
  const gEl = el.querySelector('.rgoal'); gEl.innerHTML = '';      // målet växer inför ögonen: samma krav som före striden
  if (goal0 && goal0.r && !bs && !found) {
    const gg = goalOf(goal0.k), r0 = goal0.r, gr = !gg ? null : gg.reqs.find((x) => x.kind === r0.kind && x.world === r0.world && x.no === r0.no) || (r0.kind === 'star' ? { ...r0, have: r0.need, ok: true } : null);      // milstolpen är borta ur listan när den är uppfylld
    if (gr && !r0.ok) { gEl.innerHTML = GOAL.growBar(gg, r0.have, gr); GOAL.runGrow(gEl); }
  }
  el.querySelectorAll('.rmiss button').forEach((b) => (b.onclick = () => play(`audio/${missed[+b.dataset.i].audio}.mp3`)));
  el.querySelector('h2').textContent = r.win ? (bs ? bs.cheer[0] : found ? 'You found it!' : 'Good job!') : pushy ? 'Get stronger first!' : 'Try again!';      // bs: en hjälpt boss har sin egen rubrik
  el.querySelector('.sv').textContent = r.win ? (bs ? bs.cheer[1] : found ? '(Du hittade det!)' : sv('good-job', 'Bra jobbat!').trim()) : pushy ? '(Träna ord på en lättare bana först!)' : sv('try-again', 'Försök igen!').trim();
  const acts = el.querySelector('.acts'); acts.innerHTML = '';
  // Till kartan, och därifrån till fliken Powers när en ny spark ska användas (kartan måste få veta att banan är klarad först).
  const toMap = () => { enterMap(false); if (r.win) { MAP.state.gold = P.gold; MAP.finish(k, i, node.type === 'level' ? wordStars(k, i, r.stars) : r.stars); } afterMapChange(); if (r.win && QS.questsOf(k).length && questNow() && questNow().home === k && questNow().after === i + 1) setTimeout(() => { if (screen === 'map') openQuest(); }, 2600); };      // ett nytt uppdrag visas av sig självt en gång
  const choose = () => { toMap(); openGear('powers'); };
  const btn = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { el.hidden = true; if (battle) battle.destroy(); battle = null; if (ups) levelUp(before, fn, newSparks, fn === choose ? null : choose); else fn(); }; acts.appendChild(b); };
  const home = () => { enterMap(false); MAP.state.gold = P.gold; MAP.setView('world', node.quest.home); afterMapChange(); };      // uppdraget är klart: hem till världen som uppdraget hör till
  if (newSparks) btn('Choose power', 'big', found ? () => { home(); openGear('powers'); } : choose);
  if (found) { btn(node.quest && node.quest.home === 5 ? 'Home 🏰' : 'Home 🌋', newSparks ? 'alt' : 'big', home); return play('audio/s/q_found.mp3'); }
  if (node.quest) { btn('Try again', 'big', () => startBattle(k, i, node, w)); btn('Map', 'alt', home); return play('audio/en-try-again.mp3'); }
  if (canPractice) btn('Practice words', pushy ? 'big' : 'alt big', () => goPractice(target[0], target[1]));
  if (!r.win) btn('Try again', pushy ? 'alt' : '', () => startBattle(k, i, node, w));
  btn('Map', r.win && !newSparks ? '' : 'alt', r.win ? () => storyAfter(toMap) : toMap);      // efter en seger kan en stund ur berättelsen komma på vägen till kartan
  if (bs && r.win) sfx('level');                              // en boss som är hjälpt är värd en fanfar
  play(r.win ? 'audio/en-good-job.mp3' : 'audio/en-try-again.mp3');
}

// ---------- Minispel: en paus mellan striderna (noderna av typen 'mini' på kartan och sidostoppen) ----------
// Spelen ligger i minigames/ och är kopior av prototyperna. Skalet ger dem ord, ljud och en resultatruta, och bokför guldet.
// De ger aldrig xp eller utrustning och ändrar inte ordboken: svaren sparas bara under egna övningsnamn (mg_pairs och så vidare).
let mini = null;                                             // det som pågår: { k, slot, nd, w, ids, id, level, mod, stop }
const miniPlay = (it, o = {}) => play(typeof it === 'string' ? it : o.sv ? `audio/sv/${it.id}.mp3` : `audio/${it.audio}${o.slow ? '.slow' : ''}.mp3`);
// Orden till ett minispel i värld k. need = { n, spell, minLen, maxLen } (se minigames/index.js). Bara ord med bild.
// Ordning: ord barnet har mött i världen (de som vill repeteras först, sedan från svagast till starkast), sedan världens
// övriga ord i den ordning banorna inför dem, och räcker inte det fylls det på från tidigare världar på samma sätt.
// En värld utan innehållsfil (värld 4 till 6 i dag) lånar orden från närmast föregående värld som har en.
// Ung-läget och K.wordShare gäller här också (contentFor), så ett bortgallrat ord dyker aldrig upp.
function miniWords(k, need) {
  const day = dayNum(), book = P.words || {}, out = [], seen = new Set();
  let src = k; while (src > 0 && !CONTENT[src]) src--;
  for (let j = src; j >= 0 && out.length < need.n; j--) {
    const c = contentFor(j); if (!c) continue;
    const rank = (it) => { const r = book[it.id]; return !r ? 99 : isDue(r, day) ? 0 : 1 + Math.max(0, tierOf(r)); };
    const list = usable(c.items, { pic: true, spell: !!need.spell, minLen: need.minLen, maxLen: need.maxLen }).filter((it) => !seen.has(it.id) && !seen.has('en:' + it.en))
      .map((it) => [rank(it), book[it.id] ? book[it.id].s : it.node || 0, Math.random(), it]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    for (const x of list) { if (out.length >= need.n) break; out.push(x[3]); seen.add(x[3].id); seen.add('en:' + x[3].en); }
  }
  return out;
}
// Kartan anropar den här när barnet trycker Play på ett minispel. slot = nodindex, eller sidostoppets id ('s1').
function openMini(k, slot, nd) {
  if (nd.mini && nd.mini.game === 'gym') return startGym(k);
  const ids = [].concat(nd.mini && nd.mini.game).filter((id) => MINI[id]);
  if (!ids.length) return toast('This game is not ready yet.');
  if (battle) { battle.destroy(); battle = null; }
  stopMini();
  mini = { k, slot, nd, w: MAP.worlds[k], ids, id: null, level: 1, mod: null, stop: null };
  $('result').hidden = true; show('mini'); $('mini-title').textContent = nd.name;
  if (ids.length > 1) chooseMini(); else startMini(ids[0]);
}
// Noden med två spel: barnet väljer med två stora knappar.
function chooseMini() {
  const m = mini, root = $('mini-root'); stopMini(); $('mini-title').textContent = m.nd.name;
  root.innerHTML = `<div class="mg-choose">${m.ids.map((id) => { const g = MINI[miniFor(id, P.reading !== false)]; return `<button data-id="${id}"><b>${g.name}</b><small>${g.desc}</small></button>`; }).join('')}</div>`;
  root.querySelectorAll('button').forEach((b) => (b.onclick = () => { sfx('tap'); startMini(b.dataset.id); }));
}
async function startMini(id) {
  const m = mini; if (!m) return;
  // Den som inte läser får spelets läge utan läsning (Foggy Window i stället för Light the Lanterns). Ung-läget ger en storlek mindre.
  m.id = miniFor(id, P.reading !== false); const g = MINI[m.id];
  m.level = Math.max(1, Math.min(g.levels, (m.nd.mini.level || 1) + (P.young && K.mini ? K.mini.youngLevel || 0 : 0)));
  $('mini-title').textContent = g.name;
  try { m.mod = await g.load(); } catch (e) { console.error(e); toast('The game could not start.'); return leaveMini(); }
  if (mini === m) runMini();                                 // annars hann barnet gå tillbaka medan spelet laddades
}
function stopMini() { if (mini && mini.stop) { try { mini.stop(); } catch (e) { console.error(e); } mini.stop = null; } $('mini-root').innerHTML = ''; }
function runMini() {
  const m = mini, g = MINI[m.id], root = $('mini-root'); stopMini();
  const need = g.pool ? g.pool(m.level) : null, list = need ? miniWords(m.k, need) : [];
  if (need && list.length < need.least) { toast('Meet more words in battle first.'); return leaveMini(); }
  const stage = m.w.id + ':' + m.slot;
  m.stop = m.mod.start(root, {
    words: list, sentences: [], reading: P.reading !== false, level: m.level, world: m.k + 1, play: miniPlay, sfx,
    // Varje svar sparas under spelets eget övningsnamn. Ordboken rörs inte (adopt läser bara händelser av typen 'words').
    log: (it, right, chosen) => { if (mini === m && it && it.id) sync.record(pid(P), 'answer', { word: 'en:' + it.id, exercise: g.ex, correct: !!right, chosen: chosen != null ? String(chosen) : null, stage }); },
    onDone: (res) => { if (mini !== m) return; if (m.stop) { try { m.stop(); } catch (e) {} m.stop = null; } miniDone(res || {}); },
  }) || null;
}
// Guldet för en spelad omgång (vinst eller inte): första gången noden spelas klart, sedan dagens första omgång, sedan inget.
// Nyckeln (once) ger händelsen samma id på alla enheter och fold räknar varje nyckel en gång, så två enheter kan inte
// få guldet två gånger. Omgångar utan guld sparas också (utan nyckel), så att det går att se hur mycket spelen används.
function miniPay(m, res) {
  const key = m.w.id + ':' + m.slot, st = (P.mini || {})[key], day = today(), rec = R.nodeInfo(m.w.id, typeof m.slot === 'number' ? m.slot : m.nd.after).rec;
  const kind = !st || !st.first ? 'first' : st.first !== day && st.last !== day ? 'daily' : 'play';
  let gold = kind === 'play' ? 0 : R.miniGold(rec, kind === 'first');
  const row = sync.record(pid(P), 'mini', { world: m.w.id, node: m.slot, game: m.id, level: m.level, won: !!res.won, stars: res.stars || 0, gold, day, kind, bv: BV }, kind === 'play' ? null : { once: `m:${key}:${kind === 'first' ? 'first' : day}` });
  if (!row) gold = 0;                                        // nyckeln fanns redan i loggen
  adopt(P);
  return { gold, kind: gold ? kind : 'play' };
}
function miniDone(res) {
  const m = mini, pay = miniPay(m, res), root = $('mini-root');
  const stars = Math.max(0, Math.min(3, res.stars == null ? (res.won ? 3 : 1) : res.stars));
  const met = (res.words || []).filter((w, i, a) => w && a.findIndex((x) => x.id === w.id) === i).slice(0, 12);
  const el = document.createElement('div'); el.className = 'mg-result';
  el.innerHTML = `<div class="mg-result-box"><h2>${res.won ? 'Well done!' : 'Nice try!'}</h2>
    <div class="mg-stars">${[0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : ''}">★</i>`).join('')}</div>
    ${res.note ? `<p>${esc(res.note)}</p>` : ''}
    <p class="mg-gold">${pay.gold ? `<span class="coin"></span>+${fmt(pay.gold)} gold<small>${pay.kind === 'first' ? 'First time here!' : "Today's gold."}</small>` : '<small>No more gold here today. Play for fun!</small>'}</p>
    ${met.length ? `<div class="mg-learned">${met.map((w, i) => `<button data-i="${i}" class="mg-chip">${pic(w)}<span>${esc(w.en)}</span></button>`).join('')}</div>` : ''}
    <div class="mg-result-btns"><button class="btn again">Play again</button>${m.ids.length > 1 ? '<button class="btn alt other">Other game</button>' : ''}<button class="btn alt map">Map</button></div></div>`;
  el.querySelectorAll('.mg-chip').forEach((b) => (b.onclick = () => miniPlay(met[+b.dataset.i])));
  el.querySelector('.again').onclick = () => runMini();
  if (m.ids.length > 1) el.querySelector('.other').onclick = () => chooseMini();
  el.querySelector('.map').onclick = () => leaveMini();
  root.appendChild(el); sfx(res.won ? 'win' : 'good');
  renderBar();
}
function leaveMini() { stopMini(); mini = null; enterMap(false); }

// ---------- Level up: en egen skärm med fanfar som visar vad som blev bättre ----------
// sparks = så många sparks nivån (eller omgången) gav. choose = funktion som går till fliken Powers. Finns den får barnet
// välja mellan "Choose power" och "Later" (then). Utan den finns en knapp, som kör then.
function levelUp(before, then, sparks = 0, choose = null) {
  const el = $('result'), now = heroStats(P); el.hidden = false; el.className = 'level';
  el.querySelector('h2').textContent = 'Level up!'; el.querySelector('.sv').textContent = sv('level-up', 'Ny nivå!').trim();
  el.querySelector('.stars').innerHTML = `<span class="lvnum">${P.level}</span>`;
  el.querySelector('.lines').innerHTML = `<span class="gain">⚔ Attack <b>${before.atk}</b> → <b class="up">${now.atk}</b></span>\n<span class="gain">♥ Health <b>${before.maxHp}</b> → <b class="up">${now.maxHp}</b></span>\n` +
    (sparks ? `<span class="newspark"><i class="spark"></i>${sparks > 1 ? sparks + ' new sparks!' : 'New spark!'}</span>` : `You are stronger now!\n${nextSparkText()}`);
  const acts = el.querySelector('.acts'); acts.innerHTML = '';
  const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { el.hidden = true; fn(); }; acts.appendChild(b); };
  if (sparks && choose) { add('Choose power', 'big', choose); add('Later', 'alt', then); }
  else add(sparks ? 'Choose power' : 'Yes!', '', then);
  sfx('level'); setTimeout(() => play('audio/en-level-up.mp3'), 500);
}

// ---------- Utrustning: hjälten i mitten med platserna runt om, och det man äger för vald plats ----------
let gFilter = 'weapon', gSel = null, gTab = 'items';
const HAIRS = Object.entries(HAIR_STYLES).map(([id, st]) => [id, st.name]);
// Naturliga färger först (mörkt till ljust, sedan grått), därefter starka färger. De tolv första värdena fanns redan och får inte ändras.
const HAIR_COL = ['#17171d', '#2a2a33', '#3d2817', '#5a3a22', '#6b4426', '#8a5a34', '#7a2e1c', '#b5532a', '#d98a3a', '#e0a070', '#b89a5a', '#e9c463', '#f4e6b0', '#f5f5f0', '#c8ccd8', '#8b8f9c',
  '#e56aa8', '#ff3f8e', '#d8262e', '#ff7a1f', '#ffd83a', '#8fd63a', '#3fae6a', '#1fb8a6', '#5ac8f0', '#4a8ad8', '#2b3f8f', '#8a4fd8', '#c39bf0'];
const SKIN_COL = ['#fbe0c8', '#f3c7a2', '#e9b48c', '#d49a6a', '#b97a50', '#8a5a3a', '#6a4028'];
// Tio platser (utrustning v4): rustningen till vänster i kroppens ordning, resten till höger. Berlocken är ett märke på bältet.
const SLOT_SIDE = { L: ['helmet', 'armor', 'hands', 'legs', 'feet'], R: ['weapon', 'shield', 'belt', 'back', 'pet'] };
// En tom plats visar en grå skugga av en enkel sak där (inte ett plustecken), så att den yngsta ser var saken hamnar.
const GHOST = { helmet: 'helmet.cap.tra', armor: 'armor.tunic.tra', hands: 'hands.bracers.tra', legs: 'legs.trousers.tra', feet: 'feet.tallboots.tra', weapon: 'weapon.sword.tra', shield: 'shield.round.tra', belt: 'belt.pouchbelt.tra', back: 'back.cape.tra', pet: 'pet.slime.tra' };
// Prickarna under hjälten: en rad per bygge som har minst en del på, åtta prickar, en stjärna när alla åtta sitter på.
// Med åtta byggen (steg 5) blir det för många rader på en telefon: byggen med minst två delar, flest först, högst tre rader.
// Har inget bygge två delar visas det första med en del.
function setDots(gear) {
  const c = setCounts(gear), on = Object.keys(BUILDS).filter((b) => c[b]).sort((a, b) => c[b] - c[a]), two = on.filter((b) => c[b] >= 2);
  return (two.length ? two.slice(0, 3) : on.slice(0, 1)).map((b) => `<span style="--sc:${BUILDS[b].hex}">${BUILDS[b].name} <i>${c[b] >= 8 ? '★' : '●'.repeat(c[b])}</i>${c[b] >= 8 ? '' : '○'.repeat(8 - c[b])}</span>`).join('');
}
function openGear(tab) { gSel = null; pSel = null; pConfirm = false; if (typeof tab === 'string') gTab = tab; show('gear'); paintGearBg(); renderGear(); }
async function paintGearBg() {
  const c = $('gear-bg'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  try {
    const BD = await import('./backdrops.js'), biome = ['forest', 'desert', 'swamp', 'ice', 'volcano', 'cloud', 'cloud'][MAP ? Math.max(0, MAP.curWorld()) : 0] || 'forest';
    const b = new G(192, 108); BD.drawBackdrop(b, biome, 192, 108, 86, 3);
    const full = document.createElement('canvas'); full.width = 192; full.height = 108; b.paint(full.getContext('2d'));
    ctx.drawImage(full, 30, 24, W, H, 0, 0, W, H);                 // utsnitt med marken under hjältens fötter
  } catch (e) { ctx.fillStyle = '#343b6b'; ctx.fillRect(0, 0, W, H); }
}
function renderGear() {
  document.querySelectorAll('.gold').forEach((e) => (e.textContent = fmt(P.gold)));
  $('g-name').textContent = P.name; $('g-level').textContent = `Level ${P.level}`; $('g-xp').style.width = (100 * P.xp / xpToLevel(P.level)) + '%';
  const free = sparksFree(); $('gear').classList.toggle('powers', gTab === 'powers'); $('pts').textContent = free; $('sparks').classList.toggle('has', free > 0);
  putTitle($('g-title'), gTab === 'powers' ? powersView() : P.skills);
  const cur = heroStats(P), tmp = gSel ? heroStats({ ...P, eq: { ...P.eq, [gSel.slot]: gSel.id } }) : cur;
  const diff = (a, b) => (a === b ? '' : `<em class="${b > a ? 'up' : 'down'}">${b > a ? '+' : ''}${b - a}</em>`);
  $('gear-stats').innerHTML =
    `<div class="pill atk"><i>⚔</i><b>${tmp.atk}</b>${diff(cur.atk, tmp.atk)}<span>Attack</span><small>you ${cur.baseAtk} + gear ${tmp.gearAtk}</small></div>` +
    `<div class="pill hp"><i>♥</i><b>${tmp.maxHp}</b>${diff(cur.maxHp, tmp.maxHp)}<span>Health</span><small>you ${cur.baseHp} + gear ${tmp.gearHp}</small></div>`;
  $('gear-sets').innerHTML = setDots(gearOf(P, gSel));                // byggenas prickar (med det som provas)
  for (const side of ['L', 'R']) {
    const col = $(side === 'L' ? 'gs-left' : 'gs-right'); col.innerHTML = '';
    for (const sid of SLOT_SIDE[side]) {
      const s = SLOTS.find((x) => x.id === sid), id = P.eq[sid], it = id && BY_ID[id], b = document.createElement('button');
      b.className = 'slot' + (gFilter === sid ? ' on' : '') + (it ? '' : ' empty');
      if (it) b.style.setProperty('--rc', RARITY[it.rarity].color);
      const ch = sid === 'belt' && P.eq.charm && BY_ID[P.eq.charm];                                // berlocken som märke på bältesknappen
      b.innerHTML = (it ? `<img src="${icon(id)}" alt="">` : `<img class="ghost" src="${icon(GHOST[sid])}" alt="">`) + `<small>${s.name}</small>` + (ch ? `<img class="badge" src="${icon(ch.id)}" alt="">` : '');
      b.onclick = () => { gFilter = sid; gSel = null; gTab = 'items'; renderGear(); }; col.appendChild(b);
    }
  }
  $('bag-tabs').innerHTML = ''; for (const [id, label] of [['items', 'Items'], ['outfit', 'Outfit'], ['powers', 'Powers']]) { const b = document.createElement('button'); b.textContent = label; b.className = gTab === id ? 'on' : ''; if (id === 'powers' && free > 0) b.insertAdjacentHTML('beforeend', '<i class="spark"></i>'); b.onclick = () => { gTab = id; gSel = null; pSel = null; pConfirm = false; renderGear(); }; $('bag-tabs').appendChild(b); }
  if (gTab === 'powers') return renderPowers();
  if (gTab === 'outfit') {            // hår, hårfärg och hudfärg. Ändringen syns direkt på gubben och sparas.
    $('bag-title').textContent = ''; $('gear-sheet').hidden = true;
    const grid = $('gear-grid'); grid.innerHTML = '';
    const sec = (title, kids) => { const d = document.createElement('div'); d.className = 'outfit'; d.innerHTML = `<h4>${title}</h4>`; const r = document.createElement('div'); r.className = 'sw'; kids.forEach((k) => r.appendChild(k)); d.appendChild(r); grid.appendChild(d); };
    const set = (patch) => { rec('look', { ...P.look, ...patch }); renderGear(); renderBar(); };
    sec('Hair', HAIRS.map(([id, label]) => { const b = document.createElement('button'); b.className = 'chip' + (P.look.style === id ? ' on' : ''); b.textContent = label; b.onclick = () => set({ style: id }); return b; }));
    sec('Hair colour', HAIR_COL.map((c) => { const b = document.createElement('button'); b.className = 'dot' + (P.look.hair === c ? ' on' : ''); b.style.background = c; b.onclick = () => set({ hair: c }); return b; }));
    sec('Skin', SKIN_COL.map((c) => { const b = document.createElement('button'); b.className = 'dot' + (P.look.skin === c ? ' on' : ''); b.style.background = c; b.onclick = () => set({ skin: c }); return b; }));
    return;
  }
  // Bältets plats visar också berlockerna (de sitter på i en egen plats, charm, och ger ingen styrka).
  const slot = SLOTS.find((x) => x.id === gFilter), list = P.owned.map((id) => BY_ID[id]).filter((i) => i && (i.slot === gFilter || (gFilter === 'belt' && i.slot === 'charm'))).sort((a, b) => (a.slot === 'charm') - (b.slot === 'charm') || b.power - a.power);
  $('bag-title').innerHTML = `${slot.name} <span>${slot.stat === 'atk' ? 'gives ⚔ Attack' : 'gives ♥ Health'}${gFilter === 'belt' ? ' · charms are for looks' : ''}</span>`;
  const grid = $('gear-grid'); grid.innerHTML = '';
  if (!list.length) {
    const e = document.createElement('div'); e.className = 'emptybag';
    // Butiken finns bara på kartan: knappen går till butiken i världen barnet står i om den är öppen, annars till kartan.
    const sk = curWorldIdx(), here = shopOpen(sk);
    e.innerHTML = P.owned.length ? `<p>No ${slot.name.toLowerCase()} yet.</p>` : `<p><b>Your bag is empty.</b><br>${here ? 'Win gold in battles and visit the shop!' : 'Win the first level of a world to open its shop.'}</p>`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = here ? 'Go to the shop' : 'To the map'; b.onclick = here ? () => openShop(sk) : () => enterMap(false); e.appendChild(b); grid.appendChild(e);
  }
  for (const it of list) {
    const eq = P.eq[it.slot] === it.id, c = document.createElement('button');
    c.className = 'cell' + (eq ? ' eq' : '') + (gSel === it ? ' sel' : ''); c.style.setProperty('--rc', RARITY[it.rarity].color);
    c.innerHTML = `<img src="${icon(it.id)}" alt="${it.name}"><small>${statTag(it)}</small>` + (eq ? '<span class="worn">✓</span>' : '');
    c.onclick = () => { gSel = gSel === it ? null : it; renderGear(); }; grid.appendChild(c);
  }
  const sh = $('gear-sheet'); sh.hidden = !gSel;
  if (gSel) {
    const it = gSel, eq = P.eq[it.slot] === it.id; sh.style.setProperty('--rc', RARITY[it.rarity].color);
    sh.innerHTML = `<img src="${icon(it.id)}" alt=""><div><b>${it.name}</b><small style="color:${RARITY[it.rarity].color}">${RARITY[it.rarity].name}</small><small>${statLine(it)}</small></div>`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = eq ? 'Take off' : 'Put on';
    b.onclick = () => { rec('equip', { slot: it.slot, item: eq ? null : it.id }); gSel = null; renderGear(); }; sh.appendChild(b);
  }
}

// ---------- Powers: skillträdet som tredje flik på Gear (docs/research/skilltree.md) ----------
// Ett steg låses upp med en spark, i ordning inom en väg. Varje upplåst steg sätts på och stängs av med ett tryck, och
// högst ett steg per nivå (1 till 6) är på. Reglerna står i skills.js, ritningen i skillfx.js. Här finns bara knapparna.
// Varje tryck skrivs som en händelse av typen 'skill' (rec), och tillståndet räknas fram ur loggen i adopt.
let pSel = null, pConfirm = false, pStage = null, pFixed = null, pIconKey = '', P_ICON = {}, P_CREST = null, pBannerT = 0;
const pClock = () => (pFixed !== null ? pFixed : performance.now() / 1000);      // går att frysa från testkroken, för skärmbilder
const powersView = () => (pSel && P.skills && !SK.has(P.skills, pSel) ? SK.preview(P.skills, pSel) : P.skills || SK.fresh());   // ett steg man inte har provas på hjälten
// Nästa nivå som verkligen ger en spark: med golvet (v28) kan några nivåer gå innan reglerna hunnit ikapp.
const nextSparkLevel = () => { const src = SK.sparkSrc(P), e = P.sparks ? P.sparks.earned : 0; for (let l = P.level + 1; l < P.level + 300; l++) if (SK.pointsEarned({ ...src, level: l }) > e) return l; return SK.nextPointLevel(P.level); };
const nextSparkText = () => (P.sparks && P.sparks.earned >= SK.TOTAL ? 'You have every spark!' : `Next spark at Level ${nextSparkLevel()}`);
function powersStage() {
  if (pStage) return pStage;
  pStage = new Stage($('pw-canvas'));
  pStage.onBanner = (text) => { const b = $('pw-banner'); b.textContent = text; b.className = 'banner on'; clearTimeout(pBannerT); pBannerT = setTimeout(() => (b.className = 'banner'), 900); };
  setInterval(() => { if ($('pw-canvas').offsetParent) pStage.frame(pClock()); }, 45);
  $('pw-attack').onclick = () => pStage.attack(pClock(), false);
  $('pw-super').onclick = () => pStage.attack(pClock(), true);
  $('pw-win').onclick = () => pStage.cheer(pClock());
  return pStage;
}
async function paintPowersBg() {
  const c = $('pw-bg'); if (c.width !== SW) { c.width = SW; c.height = SH; } const ctx = c.getContext('2d'), k = MAP ? Math.max(0, MAP.curWorld()) : 0;
  if (c.dataset.k === String(k)) return; c.dataset.k = String(k);
  try { const BD = await import('./backdrops.js'), b = new G(SW, SH); BD.drawBackdrop(b, ['forest', 'desert', 'swamp', 'ice', 'volcano', 'cloud', 'cloud'][k] || 'forest', SW, SH, GROUND, 3 + k * 100); b.paint(ctx); }
  catch (e) { ctx.fillStyle = '#343b6b'; ctx.fillRect(0, 0, SW, SH); ctx.fillStyle = '#2a4a3a'; ctx.fillRect(0, GROUND - 3, SW, SH); }
}
// Stegens ikoner ritas på barnets egen hjälte (skill-icons.js), en gång per utseende.
function powersIcons() {
  const key = JSON.stringify(P.look);
  if (key !== pIconKey) { pIconKey = key; P_ICON = {}; for (const n of Object.values(SK.NODES)) P_ICON[n.id] = nodeIcon(n, P.look); }
  if (!P_CREST) { P_CREST = {}; for (const p of SK.PATHS) P_CREST[p.id] = crestIcon(p.id); }
}
const PERK_TEXT = { atkPct: (v) => `⚔ Attack +${v}%`, superAdd: (v) => `★ Super x${K.superMult + v}`, dodge: () => '↷ 1 hit halved', healPct: (v) => `♥ Heal +${v}%` };
const PERK_BADGE = { atkPct: '⚔', superAdd: '★', dodge: '↷', healPct: '♥' };
function renderPowers() {
  const st = P.skills || SK.fresh(), e = P.sparks ? P.sparks.earned : 0, fr = sparksFree(), view = powersView(), perks = SK.perksOn();   // förmånerna visas bara när de är påslagna i balance.js
  if (pSel && !SK.NODES[pSel]) pSel = null;
  powersIcons(); paintPowersBg();
  $('pw-tag').hidden = !(pSel && !SK.has(st, pSel));
  $('pw-next').innerHTML = `<i class="spark"></i>${nextSparkText()}`;
  powersStage().set(P.look, gearOf(P), SK.looks(view));
  // trädet: ett rutnät med vägarna åt ena hållet och de sex nivåerna åt andra. Varje nivå är ett band, tänt när något är på där.
  const box = $('tree'); box.innerHTML = '';
  SK.LEVELS.forEach((name, i) => {
    const b = document.createElement('div'), id = view.worn[i + 1]; b.className = 'band' + (id ? ' lit' : ''); b.style.setProperty('--l', i + 1);
    if (id) b.style.setProperty('--pc', SK.PATH[SK.NODES[id].path].hex);
    b.innerHTML = `<b>${i + 1}</b>`; b.setAttribute('aria-label', `Level ${i + 1}: ${name}`); box.appendChild(b);
  });
  SK.PATHS.forEach((p, pi) => {
    const c = document.createElement('div'); c.className = 'crest'; c.style.setProperty('--pc', p.hex); c.style.setProperty('--p', pi + 1); c.innerHTML = `<img src="${P_CREST[p.id]}" alt="${p.name}">`; box.appendChild(c);
    for (const n of p.nodes) {
      const got = SK.has(st, n.id), on = SK.isWorn(st, n.id), r = SK.canPick(st, n.id, e), b = document.createElement('button');
      b.className = 'node ' + (on ? 'got on' : got ? 'got' : r.ok ? 'open' : r.why === 'points' ? 'need' : 'lock') + (pSel === n.id ? ' sel' : '');
      b.style.setProperty('--pc', p.hex); b.style.setProperty('--p', pi + 1); b.style.setProperty('--l', n.step);
      b.dataset.id = n.id; b.setAttribute('aria-label', n.name + (on ? ', on' : got ? ', off' : '')); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = `<img src="${P_ICON[n.id]}" alt="">` + (perks && n.perk ? `<span class="perk">${PERK_BADGE[Object.keys(n.perk)[0]]}</span>` : '');
      b.onclick = () => tapPower(n);
      box.appendChild(b);
    }
  });
  // rutan under scenen: vad steget är, och knappen som säger samma sak som trycket (Pick, Put on, Take off)
  const info = $('pw-info'); info.innerHTML = ''; info.className = pSel ? '' : 'idle'; info.style.setProperty('--pc', pSel ? SK.PATH[SK.NODES[pSel].path].hex : '');
  if (pSel) {
    const n = SK.NODES[pSel], got = SK.has(st, pSel), on = SK.isWorn(st, pSel), r = SK.canPick(st, pSel, e);
    info.innerHTML = `<img src="${P_ICON[pSel]}" alt=""><div class="txt"><b>${n.name}</b><small>${n.line}</small>` + (perks && n.perk ? `<span class="chip2">${Object.entries(n.perk).map(([k, v]) => PERK_TEXT[k](v)).join(' ')}</span>` : '') + '</div>';
    const b = document.createElement('button'); b.className = 'btn';
    if (got) { if (on) b.classList.add('alt'); b.textContent = on ? 'Take off' : 'Put on'; b.onclick = () => wearPower(n, !on); }
    else if (r.ok) { b.innerHTML = 'Pick <i class="spark"></i>'; b.onclick = () => pickPower(pSel); }
    else if (r.why === 'points') { b.innerHTML = `<i class="spark"></i>Level ${nextSparkLevel()}`; b.disabled = true; b.setAttribute('aria-label', nextSparkText()); }
    else { b.textContent = '🔒'; b.disabled = true; b.setAttribute('aria-label', 'Locked'); }
    info.appendChild(b);
  } else {
    info.innerHTML = `<div class="txt hint">${fr > 0 ? `You have ${fr} ${fr === 1 ? 'spark' : 'sparks'}. Tap a power to try it.` : SK.spent(st) ? 'Tap your powers to turn them on and off.' : 'Tap a power to try it.'}</div>`;
  }
  // Börja om: två tryck, alla sparks kommer tillbaka. Knappen finns alltid när något är valt, också när ett steg är markerat
  // (förut syntes den bara utan markering, och ett tryck på ett eget steg markerar det, så den gick nästan aldrig att hitta).
  if (SK.spent(st)) {
    const b = document.createElement('button'); b.className = 'btn alt restart' + (pSel ? ' small' : ''); b.setAttribute('aria-label', 'Start over');
    b.textContent = pConfirm ? 'Sure?' : pSel ? '↺' : '↺ Start over';
    b.onclick = () => { if (!pConfirm) { pConfirm = true; renderGear(); return; } pConfirm = false; pSel = null; rec('skill', { op: 'respec' }); renderGear(); renderBar(); toast('All sparks are back.'); };
    info.appendChild(b);
  }
}
// Ett tryck på ett steg man har slår av eller på det direkt. Ett tryck på ett steg man inte har provar det på hjälten.
function tapPower(n) {
  pConfirm = false;
  if (SK.has(P.skills, n.id)) { pSel = n.id; return wearPower(n, !SK.isWorn(P.skills, n.id)); }
  pSel = pSel === n.id ? null : n.id; sfx('tap'); renderGear(); if (pSel) demoPower(n);
}
function wearPower(n, on) {
  rec('skill', on ? { op: 'wear', node: n.id } : { op: 'unwear', level: n.step });
  renderGear(); renderBar(); sfx(on ? 'flip' : 'turn'); if (on) demoPower(n);
}
const demoPower = (n) => { if (n.look.trail || n.look.sup) powersStage().attack(pClock(), !!n.look.sup); };   // steg som hör till striden visar sig själva direkt
function pickPower(id) {
  if (!SK.canPick(P.skills, id, P.sparks.earned).ok) return;
  rec('skill', { op: 'pick', node: id });
  if (!SK.has(P.skills, id)) return toast('That power was not picked.');      // ska inte hända: kontrollen ovan är samma som uppspelningens
  renderGear(); renderBar(); sfx('win'); powersStage().onBanner('NEW POWER!');
  const n = SK.NODES[id]; if (n.look.sup || n.look.trail) demoPower(n); else powersStage().cheer(pClock());
  const el = document.querySelector(`.node[data-id="${id}"]`); if (el) el.classList.add('pop');
}
// Första gången ett barn som redan har sparks kommer in (trädet är nytt, och barnen är redan på nivå 5 till 8), och när
// en spark har kommit utan att barnet har fått veta det: en ruta som säger det, med knappen till fliken Powers.
// P.sparkTold = så många sparks barnet har fått besked om på den här enheten (sparas bara här, som P.heard).
function greetSparks() {
  if (!P || !P.sparks || sparksFree() <= 0 || (P.sparkTold || 0) >= P.sparks.earned) return;
  const fr = sparksFree(), first = !(P.skills && SK.spent(P.skills)) && !P.sparkTold, el = $('result');
  P.sparkTold = P.sparks.earned; save();
  el.hidden = false; el.className = 'sparkbox';
  el.querySelector('h2').textContent = first ? 'New: Powers!' : fr === 1 ? 'New spark!' : 'New sparks!';
  el.querySelector('.sv').textContent = first ? sv('powers-new', 'Nytt: krafter!').trim() : '';
  el.querySelector('.stars').innerHTML = `<span class="bigsparks">${'<i class="spark"></i>'.repeat(Math.min(fr, 5))}</span>`;
  el.querySelector('.lines').innerHTML = `<b>You have ${fr} ${fr === 1 ? 'spark' : 'sparks'}.</b>\n` + (first ? 'A spark gives your hero a new power.' : 'Choose a new power for your hero.');
  const acts = el.querySelector('.acts'); acts.innerHTML = '';
  const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { el.hidden = true; fn(); }; acts.appendChild(b); };
  add('Choose power', 'big', () => openGear('powers')); add('Later', 'alt', () => {});
  sfx('level');
}

// ---------- Berättelsen: korta stunder där kejsaren visar sig ----------
// Tabellen och reglerna står i story.js, bilderna i story-scenes.js (helskärm) och map/story.js (på kartan).
// P.story räknas ur händelserna i adopt. En stund bokförs som sedd i samma ögonblick som den börjar, med en engångsnyckel,
// så att den inte spelas igen på en annan enhet eller efter en omstart. Den ger och tar ingenting: inget guld, ingen xp.
// Uppspelning från föräldraskärmen (replay) bokför ingenting.
let ARMY = [], ARMY_TEST = null, storyOn = null, storyT = 0, storyFixed;      // ARMY_TEST och storyFixed sätts bara av testkroken
const strongWords = (p = P) => Object.values(p.words || {}).filter((r) => tierOf(r) >= STEEL).length;
// here = världen som syns på kartan (händelserna i ST.BEATS väntar tills deras värld syns), today = dagens nummer för spåren.
const storyCtx = (on) => ({ on, done: P.done || {}, strong: strongWords(), gateOpen: (k) => { const g = bossGate(k); return !g || g.open; },
  here: MAP && MAP.view && MAP.view.mode === 'world' ? MAP.view.world : null, today: ST.dayNo(Date.now() + (S.dayOffset || 0) * 864e5) });
const storyDue = (on) => (P && P.story ? ST.dueAny(P.story, storyCtx(on)) : null);
// Andra lagret (2026-11-16): spåren på kartan bokförs här, tyst, så fort deras villkor gäller (story.js, TRACES), med
// engångsnyckel. De nya får ett glitter när kartan ritar dem första gången (storyFresh). Inget guld, ingen xp, inga ord.
let storyFresh = [], STORY_KEYS = null, heroArt = { key: null, v: null };
function recordTraces() {
  let tr = ST.foldTraces(sync.eventsFor(pid(P))); const add = ST.pendingTraces(storyCtx(), tr); if (!add.length) return tr;
  const home = R.WORLD_IDS[curWorldIdx(P)];
  for (const t of add) {
    const pl = { op: 'trace', id: t.id }; if (t.kind === 'bloom') pl.w = home;
    if (sync.record(pid(P), 'story', pl, { once: ST.traceKey(tr, t.id) })) storyFresh.push(t.kind === 'bloom' ? [home, 'garden'] : [R.WORLD_IDS[t.world], t.kind]);
  }
  return ST.foldTraces(sync.eventsFor(pid(P)));
}
// Barnet trycker upp kistan i värld k: bokförs som spåret open-<k>, och kartan visar skämtet (aldrig guld eller saker).
function storyOpenChest(k) {
  if (!P) return null; const tr = ST.foldTraces(sync.eventsFor(pid(P))), id = ST.openId(k);
  if (!tr.got[`chest-${k + 1}`] || tr.got[id]) return null;
  sync.record(pid(P), 'story', { op: 'trace', id }, { once: ST.traceKey(tr, id) });
  setTimeout(pushStory, 0);                                      // kistan byts mot den öppnade efter trycket, inte mitt i kartans ritning
  return ST.CHEST_JOKE[k] || null;
}
// Hjältens färg (flaggan), en grå bild av gubben (statyn) och husdjuret i två bilder (besöket). Ritas om bara när utseendet ändras.
function storyHero() {
  const gear = gearOf(P), key = JSON.stringify([P.look, P.eq]); if (heroArt.key === key) return heroArt.v;
  const color = ['armor', 'helmet', 'shield', 'weapon'].map((s) => gear[s] && gear[s].hex).find(Boolean) || '#3a8ee6';
  const g = new G(40, 38); g.push(0, 0, 0, 0.5); SFX.drawHeroWithSkills(g, P.look, gear, { t: 0.9, noShadow: true, noPet: true, noFx: true, busy: true }, null, null); g.pop();
  const c = document.createElement('canvas'); c.width = 40; c.height = 38; const cx = c.getContext('2d'); g.paint(cx);
  const im = cx.getImageData(0, 0, 40, 38), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const v = Math.round(84 + (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.56); d[i] = v; d[i + 1] = v; d[i + 2] = Math.min(255, v + 12); }
  cx.putImageData(im, 0, 0);
  let pet = null;
  if (gear.pet) pet = [0.1, 0.45].map((t) => { const pg = new G(20, 18); pg.push(0, 0, 0, 0.5); drawPet(pg, gear.pet, 20, 24, t); pg.pop(); const pc = document.createElement('canvas'); pc.width = 20; pc.height = 18; pg.paint(pc.getContext('2d')); return { cv: pc, ax: 10, ay: 16 }; });
  heroArt = { key, v: { color, statue: { cv: c, ax: 19, ay: 31 }, pet } };
  return heroArt.v;
}
// Det som ligger kvar på kartan (brännmärket, flaggan, ballongen i trädet, och andra lagrets spår) och livet på kartan.
function pushStory() {
  if (!(MAP && MAP.story && P)) return;
  const tr = recordTraces();
  MAP.story.set({ ...ST.decorAll(P.story, tr), keys: STORY_KEYS || (STORY_KEYS = ST.decorKeys()), hero: storyHero(), amb: K.happen && K.happen.ambient, fresh: storyFresh.splice(0), onOpen: storyOpenChest });
}
function storySeen(m) { sync.record(pid(P), 'story', { op: 'seen', id: m.id }, { once: ST.onceKey(P.story, m.id) }); adopt(P); }
// En helskärmsstund. then körs när den är slut eller förbitryckt. p = barnet vars hjälte syns i bilden.
function storyFull(m, replay, then, p = P) {
  if (storyOn) { if (then) then(); return; }
  if (!replay) storySeen(m);
  storyOn = { id: m.id, where: 'full' };
  storyOn.stop = playFull(m, { play, look: p.look, gear: gearOf(p), t: storyFixed, onDone: () => { storyOn = null; pushStory(); if (then) then(); } });
}
// En stund på kartan. Spelas bara om barnet står på kartan inne i en värld och inget annat är uppe, annars väntar den
// till nästa tillfälle (inget bokförs). Ett tryck var som helst avslutar den.
function storyMap(m, replay) {
  if (storyOn || !P || screen !== 'map' || !MAP || !MAP.story || MAP.view.mode !== 'world' || !$('result').hidden) return false;
  if (!replay && P.story.seen[m.id]) return true;
  if (!replay && m.here && MAP.view.world !== (m.world || 0)) return false;      // händelsen hör till en annan värld: vänta
  if (!MAP.story.play(m.scene, { dur: m.dur + 0.5 })) return false;
  MAP.closeCard();
  if (!replay) storySeen(m);
  const me = { id: m.id, where: 'map' };
  const end = () => { if (storyOn !== me) return; clearTimeout(me.timer); me.close(); storyOn = null; pushStory(); if (MAP && MAP.story) MAP.story.stop(); };
  me.stop = end; me.timer = setTimeout(end, m.dur * 1000);
  me.close = mapCaption(m, { play, low: MAP.story.heroY() < 0.45, onTap: () => { if (storyOn !== me) return; clearTimeout(me.timer); me.timer = setTimeout(end, MAP.story.poke()); } });
  storyOn = me;
  return true;
}
// Försöker spela en kartstund om en liten stund (hjälten ska hinna gå klart, kartan hinna laddas), högst fyra försök.
function storyLater(m, ms, replay) {
  clearTimeout(storyT); const who = P; let tries = 0;
  const go = () => { if (P !== who || screen !== 'map' || storyMap(m, replay) || ++tries > 3) return; storyT = setTimeout(go, 1500); };
  storyT = setTimeout(go, ms);
}
// Barnet har valts på profilväljaren. Visas en annan ruta (nya sparks) får berättelsen vänta.
function storyEnter() { const m = storyDue('enter'); if (!m || !$('result').hidden) return; if (m.where === 'full') storyFull(m, false, null); else storyLater(m, 1500); }
// Efter en vunnen bana eller boss, på väg till kartan (fn tar barnet dit).
function storyAfter(fn) { const m = storyDue('win'); if (!m) return fn(); if (m.where === 'full') return storyFull(m, false, fn); fn(); storyLater(m, 2600); }
// Föräldern spelar upp en stund igen. En kartstund behöver kartan: då väljs barnet och kartan öppnas.
function storyReplay(p, id) {
  const m = ST.BY_ID[id]; if (!m || storyOn) return;
  if (m.where === 'full') return storyFull(m, true, null, p);
  P = p; adopt(P); enterMap(true);
  if (m.here && MAP && MAP.unlocked(m.world || 0)) MAP.setView('world', m.world || 0, true);      // en händelse i andra lagret spelas i sin värld
  storyLater(m, 1500, true);
}

// Vad ett föremål ger, skrivet så att det går att jämföra: "+5 ⚔" eller "+8 ♥", och skillnaden mot det man har på sig.
const statTag = (it) => (it.stat === 'none' ? 'Looks' : `+${it.power} ${it.stat === 'atk' ? '⚔' : '♥'}`);
function statLine(it) {
  const now = P.eq[it.slot] ? BY_ID[P.eq[it.slot]] : null;       // null också när det burna är okänt (från en nyare klient)
  const cur = now && now.id !== it.id ? now.power : P.eq[it.slot] === it.id ? it.power : 0, d = it.power - cur;
  if (it.stat === 'none') return '<b style="color:#fff">Just for looks</b>';      // berlocken (v20)
  return `<b style="color:#fff">+${it.power} ${it.stat === 'atk' ? '⚔ Attack' : '♥ Health'}</b>` + (d ? ` <span style="color:${d > 0 ? '#8dffb0' : '#ef7d7d'}">(${d > 0 ? '+' : ''}${d} vs now)</span>` : '');
}
// Engelska fraser får svensk översättning de fem första gångerna, sedan står de på egna ben.
function sv(key, text) { return heardFew(key) ? `  (${text})` : ''; }
// Räknar hur många gånger en fras har visats. true de fem första gångerna (då visas den svenska stödraden).
function heardFew(key) { P.heard = P.heard || {}; P.heard[key] = (P.heard[key] || 0) + 1; return P.heard[key] <= 5; }

// ---------- Boken: orden man har mött, färgade efter hur bra man kan dem. Ord man inte mött finns inte här. ----------
const CATS = [['animal', 'Animals'], ['nature', 'Nature'], ['home', 'At home'], ['game', 'The game'], ['body', 'The body'], ['family', 'The family'], ['food', 'Food'], ['clothes', 'Clothes'], ['thing', 'Things'], ['color', 'Colours'], ['number', 'Numbers'], ['verb', 'Doing words'], ['adj', 'Describing words'], ['small', 'Small words'], ['function', 'Small words'], ['phrase', 'Phrases']];
let bSel = null;
function openBook() { bSel = null; show('book'); renderBook(); }
// ---------- Ordgymmet (gym.js): träna alla mötta ord, ingen fiende. Nås från ordboken. ----------
// k = världen vars gym barnet står i: där tränas den världens ord. I en värld utan ordlista tränas alla mötta ord.
function startGym(k) {
  if (battle) { battle.destroy(); battle = null; }
  const book = P.words || (P.words = {}), src = CONTENT[k] && CONTENT[k].items.length ? [P.young && CONTENT[k].borrow ? contentFor(k) : CONTENT[k]] : Object.values(CONTENT), items = src.flatMap((c) => c.items).filter((it) => book[it.id] && counts(it, P));      // borrow: yngre lägets ordlista har ord ur tidigare världar
  const sentences = P.reading === false ? [] : MAP ? MAP.worlds.flatMap((w, j) => (CONTENT[j] && (!CONTENT[k] || !CONTENT[k].items.length || j === k) ? CONTENT[j].sentences.filter((s) => ((P.done || {})[w.id] || [])[s.node - 1] && s.tiles.length <= 6) : [])) : [];
  const lv0 = P.level, before = heroStats(P), day = dayNum();
  run = { level: P.level, stats: before, words: 0, wordXp: 0 };
  openGym({
    items, sentences, book, day, reading: P.reading !== false, readShare: K.readShare, bareShare: K.bareShare, play, sfx, save, questions: K.gym ? K.gym.questions : 15,
    onAnswer: (t, right, up) => { if (!t.item) return; sync.record(pid(P), 'answer', { word: 'en:' + t.item.id, exercise: t.type, correct: right, stage: 'gym', ms: t.ms, chosen: right ? null : t.chosen }); if (up && up.up) wordUp(t.item, up); },
    onWord: (it, up) => { if (up && up.up) wordUp(it, up); },
    onDone: (log) => {
      for (let c = 0; c < log.length; c += 30) sync.record(pid(P), 'words', { day, a: logRows(log.slice(c, c + 30)) });
      const st = run || { words: 0, wordXp: 0 }; run = null;
      let bonus = 0; const key = 'gym:' + today();
      if (K.gym && K.gym.daily && log.length >= 5 && !P.paid[key]) { bonus = Math.round(K.gym.daily * R.enemyGoldAt(lv0)); if (sync.record(pid(P), 'grant', { gold: bonus, xp: 0, reason: 'gym', bv: BV }, { once: key })) P.paid[key] = 1; else bonus = 0; }
      adopt(P); const medals = checkMedals(); adopt(P); renderBar(); if (MAP) { MAP.state.gold = P.gold; MAP.updateHud(); }
      if (medals.length) setTimeout(() => toast(medals.map((m) => '🏅 ' + (m.world ? 'World medal: ' : 'Gold medal: ') + m.name).join('  ')), 400);
      return { words: st.words, xp: st.wordXp, gold: st.wordGold || 0, bonus, after: () => { if (P.level > lv0) levelUp(before, () => {}); } };
    },
    again: null, onClose: () => { run = null; enterMap(false); afterMapChange(); },
  });
  show('gym');
}
function renderBook() {
  const book = P.words || {}, day = dayNum(), all = Object.values(CONTENT).flatMap((c) => c.items).filter((i) => book[i.id]);
  $('book-count').textContent = `${all.length} ${all.length === 1 ? 'word' : 'words'}`;
  $('book-legend').innerHTML = TIERS.map((t, i) => { const n = all.filter((x) => tierOf(book[x.id]) === i).length; return `<span style="background:${t.color};color:${t.ink}" class="${n ? '' : 'none'}">${t.name}${n ? ' ' + n : ''}</span>`; }).join('');
  // Världens ordmätare överst: samma tal som bossen på kartan visar.
  const mk = curWorldIdx(), mEl = $('book-meter');
  const mGoal = goalOf(mk); mEl.hidden = !mGoal; if (mGoal) GOAL.bar(mEl, mGoal, () => openGoal(mk));      // samma mätare som på kartan, trycket öppnar sidan med banorna
  const pages = $('book-pages'); pages.innerHTML = '';
  if (!all.length) pages.innerHTML = '<div class="emptybag"><p><b>Your book is empty.</b><br>Every word you meet in battle lands here.</p></div>';
  const groups = new Map();
  for (const it of all) { const c = CATS.find((x) => x[0] === it.cat) || CATS.find((x) => x[0] === it.pos) || ['x', 'Words']; if (!groups.has(c[1])) groups.set(c[1], []); groups.get(c[1]).push(it); }
  for (const [name, list] of groups) {
    const h = document.createElement('h3'); h.textContent = name; pages.appendChild(h);
    const g = document.createElement('div'); g.className = 'wgrid'; pages.appendChild(g);
    for (const it of list.sort((a, b) => tierOf(book[b.id]) - tierOf(book[a.id]) || a.en.localeCompare(b.en))) {
      const t = TIERS[tierOf(book[it.id])], b = document.createElement('button');
      b.className = 'wtile' + (bSel === it ? ' sel' : '') + (isDue(book[it.id], day) ? ' due' : ''); b.style.background = t.color; b.style.color = t.ink;
      b.innerHTML = (it.pic ? `<i>${pic(it)}</i>` : '') + `<b>${it.en}</b>`;
      b.onclick = () => { bSel = it; play(`audio/${it.audio}.mp3`); renderBook(); }; g.appendChild(b);
    }
  }
  const sh = $('book-sheet'); sh.hidden = !bSel;
  if (bSel) {
    const rec = book[bSel.id], t = TIERS[tierOf(rec)], need = nextNeed(rec);
    sh.style.setProperty('--rc', t.color);
    sh.innerHTML = `<div class="big">${bSel.pic ? pic(bSel) : ''}</div><div><b>${bSel.en}</b> <span>= ${bSel.sv}</span><small><em style="background:${t.color};color:${t.ink}">${t.name}</em> ${rec.r} right, ${rec.w} wrong</small>` +
      `<small>${need ? `Next: <em style="background:${need.tier.color};color:${need.tier.ink}">${need.tier.name}</em> ` + (need.days ? `needs ${need.days} more ${need.days === 1 ? 'day' : 'days'}` : 'keep answering right') : 'The strongest there is!'}${isDue(rec, day) ? ' · wants practice' : ''}</small></div>`;
  }
}

// ---------- Världarnas butiker (balans v17): en butik per värld, sidostoppet 's3' på kartan ----------
// Varje värld säljer sitt eget materialspann (K.shop.worlds), med en liten chans till ett fynd över spannet. Hyllan dras
// per barn, värld och dag (worldShop i catalog.js) och bokförs som en 'shop'-händelse med världens id (sync.js, shops).
// Butiken öppnar när världens första bana är klarad, och butikerna i tidigare världar är öppna för alltid.
let sSel = null, sWorld = 0, sAsk = null;      // sAsk: saken som väntar på andra trycket ("Buy?")
const SHOP_TINT = ['#2f6b34', '#8a5a1e', '#3f5a3a', '#3a6a9a', '#8a2e1e', '#6a5aa8'];      // rubrikens färg per värld
const shopAfter = (k) => { const sd = MAP && MAP.worlds[k] && (MAP.worlds[k].side || []).find((x) => x.type === 'shop'); return sd ? sd.after : 0; };
const shopOpen = (k, p = P) => k >= 0 && k < R.WORLD_IDS.length && isDone(k, shopAfter(k), p);
// v20: en sort som är ny i världen säljs i ett enklare material än världens spann (Wooden). Då står det också på skylten.
function shopSells(k) {
  const W = shopRange(k); if (!W) return ''; const n = MATS.slice(W.lo, W.hi + 1).map((m) => m.pre);
  const low = ITEMS.some((i) => { const sp = kindSpan(i.slot, i.type, k); return Array.isArray(sp) && sp[1] < W.lo; });
  return (n.length > 2 ? n[0] + ' to ' + n[n.length - 1] : n.join(' and ')) + ' gear' + (low ? ', and new kinds in Wooden' : '');
}
function shopToday(k) {
  const day = today(), wid = R.WORLD_IDS[k], fresh = worldShop(P, day, k), cur = (P.shops || {})[wid];
  if (fresh.length && (!cur || cur.day !== day || fresh.length > cur.ids.length)) rec('shop', { day, ids: fresh, world: wid });   // fyller också på dagens hylla om butiken har blivit större
  const now = (P.shops || {})[wid]; return now ? now.ids.map((id) => BY_ID[id]).filter(Boolean) : [];
}
function openShop(k) {
  if (typeof k !== 'number' || !(k >= 0)) k = curWorldIdx();
  sSel = null; sAsk = null; sWorld = k; show('shop'); renderShop();
  if (MAP) pushMapInfo();                                          // myntet över ståndet slocknar när hyllan är sedd
}
function renderShop() {
  const k = sWorld, w = MAP && MAP.worlds[k], sd = w && (w.side || []).find((x) => x.type === 'shop');
  document.querySelectorAll('.gold').forEach((e) => (e.textContent = fmt(P.gold)));
  $('shop-title').textContent = sd ? sd.name : 'Shop'; $('shop-world').textContent = w ? w.name : '';
  $('shop-head').style.background = SHOP_TINT[k] || '';
  const list = $('shop-list'); list.innerHTML = '';
  $('shop-try').textContent = sSel ? `Trying: ${sSel.name}` : 'Tap an item to try it on.';
  const shelf = shopToday(k);
  $('shop-note').textContent = (shelf.length ? '' : 'Nothing here for you yet. ') + shopSells(k) + '. New items tomorrow!';
  for (const it of shelf) {
    const own = P.owned.includes(it.id), locked = it.level > P.level, poor = P.gold < it.price, lucky = isLucky(k, it);
    const c = document.createElement('div'); c.className = 'offer' + (sSel === it ? ' sel' : '') + (own ? ' sold' : '') + (lucky ? ' lucky' : ''); c.style.setProperty('--rc', RARITY[it.rarity].color);
    c.innerHTML = (lucky ? '<span class="tag">Lucky find!</span>' : locked ? '<span class="tag">Dream item</span>' : '') + `<img src="${icon(it.id)}" alt=""><b>${it.name}</b><small style="color:${RARITY[it.rarity].color}">${RARITY[it.rarity].name}</small><small class="statline">${statLine(it)}</small>`;
    c.onclick = () => { sAsk = null; sSel = sSel === it ? null : it; renderShop(); };
    const b = document.createElement('button'); b.className = 'btn';
    const asking = sAsk === it.id && !own && !locked && !poor;
    b.innerHTML = own ? 'Bought' : locked ? `Level ${it.level}` : asking ? `Buy? <span class="coin"></span>${fmt(it.price)}` : `<span class="coin"></span>${fmt(it.price)}`; b.disabled = own || locked || poor;
    if (asking) b.classList.add('ask');
    // Två tryck (2026-11-17, köp av misstag): första trycket frågar "Buy?" och visar saken på hjälten, det andra köper.
    b.onclick = (e) => { e.stopPropagation(); if (!asking) { sAsk = it.id; sSel = it; sfx('tap'); return renderShop(); }
      sAsk = null; sync.record(pid(P), 'buy', { item: it.id, price: it.price }); rec('equip', { slot: it.slot, item: it.id }); sSel = null; toast(`${it.name} is yours!`); renderShop(); if (MAP) { MAP.state.gold = P.gold; MAP.updateHud(); } };
    c.appendChild(b); if (!own && !locked && poor) { const s = document.createElement('small'); s.textContent = `Need ${fmt(it.price - P.gold)} more`; c.appendChild(s); }
    list.appendChild(c);
  }
}

function initStages() {
  stage($('gear-hero'), 0, () => gearOf(P, gSel), () => P && P.look, () => P && P.skills); stages[stages.length - 1].noPed = true;
  stage($('shop-hero'), 0, () => gearOf(P, sSel), () => P && P.look, () => P && P.skills);
}

// ---------- Synk: när något kommer från en annan enhet, och föräldraskärmen ----------
function onSync(c) {
  if (c.reason === 'status') { renderCloud(); if (screen === 'parent') renderParent(); return; }
  if (c.reason !== 'remote') return;
  const lost = new Set(P && P.skills ? (P.skills.rejected || []).map((r) => r.id) : []);
  S.profiles.forEach(adopt);
  // Ett steg som valdes här men som förlorade mot ett tidigare val på en annan enhet (samma spark användes där).
  if (P && P.skills && (P.skills.rejected || []).some((r) => !lost.has(r.id))) toast('That power was not picked. The spark was already used.');
  for (const r of c.rejected || []) if (P && r.profileId === pid(P)) toast(`${BY_ID[r.item] ? BY_ID[r.item].name : 'An item'} was not bought. The gold was already used.`);
  if (screen === 'who') renderWho();
  if (!P || screen === 'battle' || screen === 'mini') return;     // rita inte om mitt i en strid eller ett minispel
  renderBar();
  if (screen === 'map' && MAP) syncMap(false);
  if (screen === 'gear') renderGear();
  if (screen === 'shop') renderShop();
  if (screen === 'book') renderBook();
}
// Molnet på profilväljaren: grått = inte inloggad, grönt = allt sparat, gult = väntar på nät, rött = logga in igen.
function renderCloud() { const s = sync.status(), b = $('cloud'); b.className = !s.signedIn ? (s.needsLogin ? 'red' : 'grey') : s.pending || !s.online ? 'yellow' : 'green'; }
$('cloud').onclick = () => { show('parent'); renderParent(); };
const ERR = { 'invalid-credentials': 'Fel e-post eller lösenord.', 'not-member': 'Kontot är inte kopplat till hushållet än (säg till Claude att köra steg B).', 'no-tables': 'Tabellerna finns inte i databasen.', network: 'Inget nät just nu.', 'not-configured': 'sync-config.js är inte ifylld.', 'other-household': 'Enheten har redan ett annat hushålls framsteg.' };
// Skapar hushållskontot. Lösenordet skrivs av föräldern här och skickas direkt till Supabase, det sparas inte i spelet.
async function signUp(email, password) {
  try {
    const r = await fetch(SYNC_CONFIG.url + '/auth/v1/signup', { method: 'POST', headers: { apikey: SYNC_CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, msg: d.msg || d.error_description || d.message || ('fel ' + r.status) };
    return { ok: true, confirmed: !!d.access_token };
  } catch (e) { return { ok: false, msg: 'inget nät' }; }
}
// Inställningar per barn sparas som en händelse av typen 'prefs' (senaste gäller), så att de följer med mellan enheter.
const savePrefs = (p, patch = {}) => { sync.record(pid(p), 'prefs', { reading: p.reading !== false, name: p.name, young: !!p.young, ...patch }); adopt(p); };
const worldTitle = (k) => (CONTENT[k] && CONTENT[k].title) || `värld ${k + 1}`;
const storyOpen = new Set();      // vilka barns rad "Berättelsen" som är utfälld på föräldraskärmen (den ritas om ofta)
function namesForm() {
  const pct = (x) => Math.round(x * 100);
  return '<h3>Spelarna</h3><p class="dim">Namnen och inställningarna sparas i hushållets konto och syns på alla enheter som är inloggade.</p><div id="names">' +
    S.profiles.map((p, i) => {
      if (!syns(p)) return '';
      const k = curWorldIdx(p), g = bossGate(k, p), wid = R.WORLD_IDS[k], forced = !!(p.open && p.open[wid]), bossDone = isDone(k, R.nodeCount(k) - 1, p);
      const gate = !g || bossDone ? '' : `<small>${worldTitle(k)}: ${g.quest ? `${g.have} av ${g.n} uppdrag klara, bossen öppnar när alla är det` : `${g.have} av ${g.n} ord är ${g.tier} eller bättre, bossen öppnar vid ${g.need}`}.</small><button type="button" class="btn alt big" data-o="${i}">${forced ? 'Bossen är öppnad för hand. Stäng igen' : 'Öppna bossen för hand'}</button>`;
      const sp = p.sparks || { earned: 0, level: 0, bosses: 0, book: 0 }, used = p.skills ? SK.spent(p.skills) : 0;
      const powers = `<small>Krafter: ${sp.earned} sparks tjänade (nivå ${sp.level}, bossar ${sp.bosses}, boken ${sp.book}${sp.floor > sp.level + sp.bosses + sp.book ? `, ${sp.floor} sparade från de gamla reglerna` : ''}), ${used} använda, ${Object.keys((p.skills || {}).worn || {}).length} steg på.</small>` + (used ? `<button type="button" class="btn alt big" data-k="${i}">Nollställ krafter (alla sparks tillbaka)</button>` : '');
      // Berättelsen: vilka stunder barnet har sett. Ett tryck på en stund spelar upp den igen (utan att bokföra något).
      const sts = p.story || ST.fresh(), nSeen = ST.MOMENTS.filter((m) => sts.seen[m.id]).length, nBeat = ST.BEATS.filter((m) => sts.seen[m.id]).length;
      const mBtn = (m) => `<button type="button" class="btn alt${sts.seen[m.id] ? ' seen' : ''}" data-m="${i}:${m.id}" aria-label="Spela upp ${m.sv}${sts.seen[m.id] ? ' (sedd)' : ''}">${sts.seen[m.id] ? '✓' : '▶'} ${m.sv}</button>`;
      const trg = ST.foldTraces(sync.eventsFor(pid(p))).got, nT = (pre) => Object.keys(trg).filter((id) => id.startsWith(pre)).length;
      const traceTxt = `Spår på kartan: ${nT('flag-')} flaggor vid slagna bossar, ${nT('statue-')} statyer, ${nT('chest-')} hittade kistor (${nT('open-')} öppnade), ${nT('bloom-')} blommor` + (trg['lantern-dark'] ? (sts.seen['b1-lantern'] ? ', lyktan är tänd' : ', en släckt lykta') : '') + (trg['bridge-broken'] ? (sts.seen['b3-bridge'] ? ', bron är lagad' : ', en trasig bro') : '') + '.';
      const story = `<details class="story" data-s="${i}"${storyOpen.has(i) ? ' open' : ''}><summary>Berättelsen: ${nSeen} av ${ST.MOMENTS.length} stunder och ${nBeat} av ${ST.BEATS.length} små händelser sedda</summary>` +
        ST.MOMENTS.map(mBtn).join('') + '<small>Små händelser på kartan</small>' + ST.BEATS.map(mBtn).join('') + `<small>${traceTxt}</small>` +
        (sts.count ? `<button type="button" class="btn alt big" data-sr="${i}">Nollställ berättelsen</button>` : '') + '</details>';
      // Senaste köpen (2026-11-17): ett köp av misstag kan ångras, guldet kommer tillbaka (händelsen 'refund' i sync.js).
      const own = new Set(p.owned || []), buys = sync.eventsFor(pid(p)).filter((e) => e.type === 'buy' && own.has(e.payload && e.payload.item)).sort((a, b) => b.ts - a.ts).slice(0, 5);
      const when = (ts) => new Date(ts).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const bought = buys.length ? `<details class="buys"><summary>Senaste köp (${buys.length})</summary>` + buys.map((e) => { const it = BY_ID[e.payload.item]; return `<div class="buy"><span>${it ? it.name : e.payload.item}, ${fmt(e.payload.price)} guld, ${when(e.ts)}</span><button type="button" class="btn alt" data-u="${i}:${e.payload.item}">Ångra köpet</button></div>`; }).join('') + '</details>' : '';
      return `<div class="kid"><input data-i="${i}" maxlength="12" value="${p.name.replace(/"/g, '')}" aria-label="Namn ${i + 1}"><label class="chk"><input type="checkbox" data-r="${i}" ${p.reading !== false ? 'checked' : ''}> Läser</label><label class="chk"><input type="checkbox" data-y="${i}" ${p.young ? 'checked' : ''}> Yngre barn</label>${gate}${powers}${bought}${story}</div>`;
    }).join('') + `</div><p class="dim">Utan "Läser" får barnet nästan bara bilduppgifter, och högst två val när något ska läsas.</p>
    <p class="dim">Stjärnor: 1 = hälften av banans ord Iron, 2 = hälften Steel, 3 = nio av tio Steel. Bana ${K.gate.node.at.join(' och ')} i varje värld från värld ${K.gate.node.from + 1} öppnar när alla banor före har en stjärna. Knappen som öppnar bossen öppnar också de banorna.</p>
    <p class="dim">"Yngre barn": ${pct(K.young.thin)} procent av orden på varje bana, bossen öppnar när ${pct(K.young.bossShare)} procent av världens ord är Steel${K.young.bossMax ? `, dock högst ${K.young.bossMax} ord` : ''} (annars ${pct(K.gate.boss.share)}), och varje ord som blir starkare ger ${K.young.learnMult} gånger så mycket xp.</p>
    <p class="dim">"Öppna bossen för hand" släpper barnet förbi ordmätaren i den värld det står i. Använd den om barnet har fastnat.</p>
    <p class="dim">Berättelsen: korta stunder där kejsaren visar sig, efter verkliga framsteg och med minst ${K.story.gap} vunna strider emellan. De ger och tar ingenting. Tryck på en stund för att spela upp den igen. "Nollställ berättelsen" gör att barnet får se dem på nytt, och det som stunderna har ändrat på kartan försvinner tills dess.</p>
    <p class="dim">Små händelser (sedan 2026-11-16): korta skämt och spår på kartan i takt med framstegen, med samma avstånd som stunderna. Spåren (flagga vid en slagen boss, staty dagen efter, en hittad kista med ett skämt i, en blomma per ${K.happen.bloomEvery} starka ord) och livet på kartan (djur, väder, vagn, båt, fyrverkeri, husdjuret) ger heller ingenting.</p>
    <p class="dim">Krafter (fliken Powers på Gear) ändrar bara hur hjälten ser ut. En spark på nivå ${K.skill.levelFirst} och sedan var ${K.skill.levelEvery}:e nivå, en per slagen världsboss och en per ${K.skill.bookStep} ord som nått Steel i boken (högst ${K.skill.bookMax}).</p>`;
}
function bindNames() {
  // Berättelsen: fäll ut raden, spela upp en stund igen, eller nollställ (en händelse, så att det gäller på alla enheter).
  document.querySelectorAll('#names details.story').forEach((el) => (el.ontoggle = () => { if (el.open) storyOpen.add(+el.dataset.s); else storyOpen.delete(+el.dataset.s); }));
  document.querySelectorAll('#names button[data-m]').forEach((el) => (el.onclick = () => { const at = el.dataset.m.indexOf(':'); unlock(); storyReplay(S.profiles[+el.dataset.m.slice(0, at)], el.dataset.m.slice(at + 1)); }));
  document.querySelectorAll('#names button[data-sr]').forEach((el) => (el.onclick = () => { const p = S.profiles[+el.dataset.sr]; if (!confirm(`Nollställa berättelsen för ${p.name}? Barnet får se stunderna igen, i takt med framstegen. Inget guld och inga ord påverkas.`)) return; sync.record(pid(p), 'story', { op: 'reset' }); adopt(p); sync.sync(); renderParent(); }));
  // Ångra ett köp: guldet tillbaka, saken försvinner och tas av (händelsen 'refund').
  document.querySelectorAll('#names button[data-u]').forEach((el) => (el.onclick = () => { const at = el.dataset.u.indexOf(':'), p = S.profiles[+el.dataset.u.slice(0, at)], item = el.dataset.u.slice(at + 1), it = BY_ID[item]; if (!confirm(`Ångra köpet av ${it ? it.name : item} för ${p.name}? Guldet kommer tillbaka.`)) return; sync.record(pid(p), 'refund', { item }); adopt(p); sync.sync(); renderParent(); if (P === p && MAP) { MAP.state.gold = P.gold; MAP.updateHud(); } }));
  // Nollställ ett barns krafter: alla valda steg tas bort och alla sparks kommer tillbaka. Synkas som en vanlig händelse.
  document.querySelectorAll('#names button[data-k]').forEach((el) => (el.onclick = () => { const p = S.profiles[+el.dataset.k]; if (!confirm(`Nollställa krafterna för ${p.name}? Alla sparks kommer tillbaka och barnet får välja om.`)) return; sync.record(pid(p), 'skill', { op: 'respec' }); adopt(p); sync.sync(); renderParent(); if (P) renderBar(); }));
  document.querySelectorAll('#names input[data-r]').forEach((el) => (el.onchange = () => { savePrefs(S.profiles[+el.dataset.r], { reading: el.checked }); renderParent(); }));
  document.querySelectorAll('#names input[data-y]').forEach((el) => (el.onchange = () => { savePrefs(S.profiles[+el.dataset.y], { young: el.checked }); renderParent(); }));
  // Öppna (eller stäng) bossen för hand: en egen händelse per värld, senaste gäller, så att den synkas som allt annat.
  document.querySelectorAll('#names button[data-o]').forEach((el) => (el.onclick = () => { const p = S.profiles[+el.dataset.o], wid = R.WORLD_IDS[curWorldIdx(p)]; sync.record(pid(p), 'unlock', { world: wid, open: !(p.open && p.open[wid]) }); adopt(p); sync.sync(); renderParent(); }));
  document.querySelectorAll('#names input[data-i]').forEach((el) => (el.oninput = () => { S.profiles[+el.dataset.i].name = el.value.trim() || `Player ${+el.dataset.i + 1}`; save(); }));
  // När fältet lämnas sparas namnet som en händelse, så att det syns på familjens andra enheter.
  document.querySelectorAll('#names input[data-i]').forEach((el) => (el.onchange = () => { savePrefs(S.profiles[+el.dataset.i]); sync.sync(); }));
}
function renderParent(msg = '') {
  const s = sync.status(), box = $('parent-box');
  const when = s.lastSyncAt ? new Date(s.lastSyncAt).toLocaleString('sv-SE') : 'aldrig';
  if (!s.signedIn && localStorage.getItem(SKAPAD)) {      // spelarna är skapade här utan konto: allt ligger på enheten, och ett konto får inte blandas in
    box.innerHTML = '<p>Allt sparas på den här enheten. Lägg spelet på hemskärmen så rensar inte enheten sparningen.</p>' + namesForm(); bindNames();
  } else if (!s.signedIn) {
    box.innerHTML = `<p>${s.needsLogin ? 'Inloggningen har gått ut. Logga in igen, inget är förlorat.' : 'Logga in med hushållskontot för att spara framstegen i molnet och dela dem mellan enheter. Utan inloggning sparas allt bara på den här enheten.'}</p>
      <form id="pf"><input id="pf-email" type="email" autocomplete="username" placeholder="E-post" required><input id="pf-pass" type="password" autocomplete="current-password" placeholder="Lösenord" required><button class="btn">Logga in</button><button type="button" class="btn alt" id="pf-new">Skapa nytt konto</button></form>
      <p class="msg">${msg}</p><p class="dim">Väntar på att skickas: ${s.pending}</p>` + namesForm();
    bindNames();
    $('pf-new').onclick = async () => { const em = $('pf-email').value.trim(), pw = $('pf-pass').value; if (!em || pw.length < 8) return renderParent('Fyll i e-post och ett lösenord på minst 8 tecken först.'); $('pf-pass').value = ''; renderParent('Skapar konto...'); const r = await signUp(em, pw); renderParent(r.ok ? 'Kontot är skapat.' + (r.confirmed ? '' : ' Bekräfta via mejlet som kom.') + ' Säg till Claude så kopplas kontot till hushållet. Logga sedan in här.' : 'Det gick inte: ' + r.msg); };
    $('pf').onsubmit = async (e) => { e.preventDefault(); const em = $('pf-email').value.trim(), pw = $('pf-pass').value; $('pf-pass').value = ''; renderParent('Loggar in...'); const r = await sync.signIn(em, pw); if (r.ok) { await sync.sync(); S.profiles.forEach(adopt); renderWho(); renderParent(); } else renderParent(ERR[r.error] || 'Det gick inte: ' + r.error); };
  } else {
    box.innerHTML = `<p>Inloggad som <b>${s.email || ''}</b></p><p>Senast synkat: <b>${when}</b><br>Väntar på att skickas: <b>${s.pending}</b>${s.rejected ? `<br>Rader som servern inte tog emot: <b>${s.rejected}</b>` : ''}</p>
      ${s.storage === 'memory' ? '<p class="msg">Den här webbläsaren sparar inget när sidan stängs.</p>' : ''}${s.persisted ? '' : '<p class="dim">Lägg spelet på hemskärmen så rensar inte enheten sparningen.</p>'}
      <p class="msg">${msg}</p><div class="acts"><button class="btn" id="p-sync">Synka nu</button><button class="btn alt" id="p-out">Logga ut</button></div>` + namesForm();
    bindNames();
    $('p-sync').onclick = async () => { renderParent('Synkar...'); const r = await sync.sync(); renderParent(r.ok ? `Klart. Skickade ${r.sent}, hämtade ${r.received}.` : ERR[r.error] || 'Det gick inte: ' + r.error); };
    $('p-out').onclick = async () => { if (confirm('Logga ut? Framstegen ligger kvar på enheten.')) { await sync.signOut(); renderParent(); } };
  }
}
$('parent-back').onclick = () => { renderWho(); show('who'); };

// ---------- Helskärm ----------
// På iPad och Android kan webbläsarens flikar och fält gömmas med helskärmsläget (kräver ett tryck, därför vid Play).
// iPhone saknar den funktionen i Safari: där är enda vägen att lägga spelet på hemskärmen, så då visas ett tips.
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
function goFullscreen() {
  if (standalone() || !matchMedia('(pointer: coarse)').matches) return;
  const el = document.documentElement, fn = el.requestFullscreen || el.webkitRequestFullscreen;
  if (fn) { try { const r = fn.call(el); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  else $('fs-tip').hidden = false;
}

// ---------- Uppdateringar ----------
// En app på hemskärmen kan ligga öppen i dagar utan att laddas om. Därför jämförs versionen med servern vid start,
// varje gång appen kommer fram igen och en gång i halvtimmen. Finns en nyare version laddas sidan om, men aldrig mitt i en strid eller ett minispel.
let BUILD = null, stale = false;
const fetchBuild = async () => { try { const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }); return r.ok ? (await r.json()).build : null; } catch (e) { return null; } };
async function checkUpdate() {
  const b = await fetchBuild(); if (!b) return;
  if (!BUILD) { BUILD = b; return; }
  if (b !== BUILD) { stale = true; if (screen !== 'battle' && screen !== 'mini') location.reload(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
setInterval(checkUpdate, 30 * 60 * 1000);
if (location.protocol === 'https:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// ---------- Start ----------
(async function () {
  const art = await loadArt();
  words = (await (await fetch('audio/words.json')).json()).words;
  for (const n of [1, 2, 3, 4, 5, 6, 7]) try { const c = await (await fetch(`content/world${n}.json`)).json(); c.items = c.items.filter((it) => it.isolated !== false); CONTENT[n - 1] = c; } catch (e) { console.error(`world${n}.json`, e); }
  for (const f of bossFiles()) try { BOSSDATA[f] = await (await fetch(f)).json(); } catch (e) { console.error(f, e); }      // saknas filen klarar sig bossen utan (se boss/sphinx.js)
  checkUpdate(); preloadPics();
  armyPool().then((a) => { ARMY = a; });                              // kejsarens armé (berättelsen): släpps in i banorna av ST.armyFor
  for (const g of Object.values(MINI)) g.load().catch(() => {});     // minispelens kod hämtas i förväg, så att de går att öppna utan nät
  await sync.init({ ...SYNC_CONFIG, xpToLevel });
  S.profiles.forEach(adopt);
  sync.subscribe(onSync);
  renderWho(); renderCloud();
  // Titelskärm, och introfilmen första gången på den här enheten (går att trycka förbi).
  if (FROM_HUB < 0 && !S.profiles.some(syns)) { if (sync.status().signedIn) { await sync.sync(); S.profiles.forEach(adopt); } if (!S.profiles.some(syns)) return location.replace('start/'); renderWho(); }      // ny här: skapa en spelare först
  const root = $('title-root'), looks = S.profiles.filter((p) => !p.demo && syns(p)).map((p) => p.look);
  const off = showTitle(root, { looks, onPlay: () => {
    unlock(); off(); goFullscreen();
    const go = () => { S.seenIntro = true; save(); if (FROM_HUB >= 0) { history.replaceState(null, '', location.pathname); return enterAs(S.profiles[FROM_HUB]); } const alla = S.profiles.filter(syns); if (alla.length === 1) return enterAs(alla[0]); renderWho(); show('who'); };      // bara en spelare: rakt in
    if (S.seenIntro) go(); else playIntro(root, { play, look: FROM_HUB >= 0 ? S.profiles[FROM_HUB].look : looks[0], onDone: go });
  } });
  window.__game = { listenStory: (k, i) => maybeStory({ win: true, force: true }, k, i, MAP.worlds[k].nodes[i], MAP.worlds[k], () => console.log('story done')), S: () => S, P: () => P, art, battle: () => battle, map: () => MAP, gate: (k) => bossGate(k), goal: (k) => goalOf(k), openGoal, practice: (k) => practiceTarget(k), openBook, mapInfo: pushMapInfo, startBattle: (k, i) => startBattle(k, i, MAP.worlds[k].nodes[i], MAP.worlds[k]), openShop, shopOpen: (k) => shopOpen(k), openGear, levelUp, mini: () => mini, openMini: (k, slot) => { const w = MAP.worlds[k], nd = typeof slot === 'number' ? w.nodes[slot] : w.side.find((x) => x.slot === slot); openMini(k, slot, nd); }, miniWords, pick: (n) => { P = S.profiles[n]; enterMap(true); }, tempo: (x) => (TEMPO = x), bossData: () => BOSSDATA,
    // banans boksida: sidan som är öppen (eller null), vredena i balance.js, och ljudkön (för provkörning)
    page: () => pageUp, K, hush, voice: () => ({ waiting, gen: vgen, playing: !!vcur }),
    // berättelsen: tabellen, barnets tillstånd, vad som står på tur, och krokar för att spela upp, frysa tiden (fix) och tvinga fram armén (army = sannolikhet)
    story: { ST, state: () => P && P.story, due: storyDue, traces: () => P && ST.foldTraces(sync.eventsFor(pid(P))), push: pushStory, happen: (kind) => MAP && MAP.story && MAP.story.happen(kind), hero: () => P && storyHero(), on: () => (storyOn ? storyOn.id : null), enter: storyEnter, after: storyAfter, replay: (id, p = P) => storyReplay(p, id), stop: () => { if (storyOn) storyOn.stop(); }, fix: (t) => (storyFixed = t), army: (x) => (ARMY_TEST = x), pool: () => ARMY },
    // skillträdet: reglerna, fliken, provscenen (step fryser klockan vid t sekunder och ritar en bildruta, run släpper den)
    SK, greetSparks, powers: { open: () => openGear('powers'), tap: (id) => tapPower(SK.NODES[id]), pick: pickPower, select: (id) => { pSel = id; renderGear(); }, stage: () => powersStage(), step: (t) => { pFixed = t; powersStage().frame(t); }, run: () => { pFixed = null; } } };
})();
