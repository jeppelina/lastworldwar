// Nivå, guld, saker, dagens hylla och fiendernas styrka i alla världar (k = världens plats i VARLDAR, i = banans plats). Rena funktioner utan DOM, så att det går att räkna
// på i node (bag.test.mjs). Sakerna, priserna och hyllans regler kommer från ../stil/items.js. Banorna står i banor.js.
import { heroStats, TUNE } from '../../catalog.js';
import * as R from '../../rules.js';
import { BY4, ITEMS4, SLOTS4, shopOf } from '../stil/items.js';
import { TIERS } from '../stil/arsenal.js';
import { VARLDAR, LVL, XP } from './banor.js';
export { LVL };

export const FREE = 'instrument.gitarr.tra.strale';                       // skrotgitarren som alla börjar med
// win: guld för en bana, som andel av vad en sak kostar i snitt på den nivån: en sak på var fjärde eller femte bana. mitt och boss:
// så mycket mer ger bossarna. tired: samma bana igen samma dag ger mindre och mindre.
const GOLD = { start: 60, win: 0.22, again: 0.4, tired: 0.7, lost: 0.5, mitt: 1.2, boss: 1.6, chest: 1 };
// Skadan höjdes 2026-12-30: barnen vann nästan varje strid på första försöket. mitt = bossen i mitten av världen.
// Fiendernas liv, mätt i vanliga träffar av en hjälte på banans nivå, och deras skada som andel av hjältens liv.
const FOE = { 1: { hp: 3.8, atk: 0.27 }, 2: { hp: 5.1, atk: 0.34 }, 3: { hp: 6.6, atk: 0.42 }, mitt: { hp: 11, atk: 0.27, every: 4 }, boss: { hp: 15.5, atk: 0.32, every: 4 } };      // every: slår också utan fel, efter så många svar

export const levelOf = (P) => 1 + Math.floor(P.xp / LVL);
export const tierAt = (level) => Math.min(9, Math.floor((level - 1) / TUNE.levelPerTier));
const PRIS = TIERS.map((_, ti) => { const x = ITEMS4.filter((i) => i.ti === ti && (i.slot !== 'instrument' || i.spell === 'strale')); return x.reduce((n, i) => n + i.price, 0) / x.length; });      // snittpriset per steg
const goldAt = (level) => { const t = (level - 1) / TUNE.levelPerTier, a = Math.min(8, Math.floor(t)); return GOLD.win * (PRIS[a] + (PRIS[a + 1] - PRIS[a]) * Math.min(1, t - a)); };
export const chestGold = (k = 0) => Math.round(goldAt(VARLDAR[k].banor[VARLDAR[k].kista + 1].rec) * GOLD.chest / 10) * 10;
// i är alltid banans plats på kartan. Det som sparas är banans nummer (nr i banor.js), så att nya banor kan läggas in mitt i.
export const doneOf = (P, k, i) => (P.done[VARLDAR[k].id] || [])[VARLDAR[k].nr[i]] || 0;
const again = (k, i) => (k ? VARLDAR[k].id + ':' : '') + VARLDAR[k].nr[i];                // stadens banor sparades med bara sitt nummer, och det gäller fortfarande
const satt = (P, k, i, n) => { const V = VARLDAR[k], d = P.done[V.id] ||= [], j = V.nr[i]; while (d.length < j) d.push(0); d[j] = Math.max(d[j] || 0, n); };
export const clear = (P, k) => !!doneOf(P, k, VARLDAR[k].banor.length - 1);                // världen är klar när sista bossen är besegrad
// Världen som kartan ska visa den: 0 = låst eller på tur, annars öppen. En bana som ligger före den längsta klarade banan men som
// barnet inte har spelat (den kom till i efterhand) är öppen, så att inget låses igen. ny(P, k, i) säger vilka de är.
export function karta(P, k) { const d = VARLDAR[k].nr.map((_, i) => doneOf(P, k, i)), sist = d.reduce((m, n, i) => (n ? i : m), -1); return d.map((n, i) => n || (i < sist ? 1 : 0)); }
export const ny = (P, k, i) => !doneOf(P, k, i) && !!karta(P, k)[i];

export function init(P) {
  P.xp ??= 0; P.gold ??= GOLD.start; P.owned ??= [FREE]; P.worn ??= { instrument: FREE }; P.done ??= {}; P.ear ??= {}; P.again ??= {}; P.seed ??= String(Math.random()).slice(2, 10);
  P.owned = P.owned.filter((id) => BY4[id]); for (const k of Object.keys(P.worn)) if (!P.owned.includes(P.worn[k])) delete P.worn[k];
  return P;
}
// Det hjälten bär. Allt som barnet äger går att använda, också det som köptes innan nivåerna sänktes 2026-12-30 (Jesper 2026-12-31:
// "Gör så att de kan ha de grejer de köpte, men behåll svårighetsgraden på resten"). En sak över hjältens nivå ser ut och låter
// som den ska och har sin kraft, men styrkan är den som den bästa saken på hjältens nivå har. Så är den aldrig sämre än en billigare sak, och den växer med nivån.
export const last = (P, it) => it.level > levelOf(P);
const topp = (slot, ti) => Math.max(...ITEMS4.filter((x) => x.slot === slot && x.ti === ti).map((x) => x.power));
export const styrka = (level, it) => (it.level <= level ? it.power : Math.min(it.power, topp(it.slot, tierAt(level))));
export const wornOf = (P, extra) => ({ ...Object.fromEntries(Object.entries(P.worn).map(([k, id]) => [k, BY4[id]]).filter(([, it]) => it)), ...(extra ? { [extra.slot]: extra } : {}) });
export function stats(level, worn) {
  const h = heroStats({ level, eq: {} }), sum = (st) => SLOTS4.filter((s) => s.stat === st).reduce((n, s) => n + (worn[s.id] ? styrka(level, worn[s.id]) : 0), 0), a = sum('atk'), b = sum('hp');
  return { atk: h.baseAtk + a, maxHp: h.baseHp + b, baseAtk: h.baseAtk, baseHp: h.baseHp, gearAtk: a, gearHp: b };
}
export function buy(P, id) {
  const it = BY4[id]; if (!it || P.owned.includes(id) || it.level > levelOf(P) || it.price > P.gold) return false;
  P.gold -= it.price; P.owned.push(id); P.worn[it.slot] = id; return true;
}
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
// Dagens hylla: samma hela dagen, men ny när hjälten når ett nytt steg, så att Garage syns direkt när det är upplåst.
export function shelf(P, day = dayOf()) {
  const level = levelOf(P), key = day + '|' + tierAt(level);
  if (!P.shelf || P.shelf.key !== key) P.shelf = { key, ids: shopOf({ name: P.seed, level, owned: new Set(P.owned) }, key).map((i) => i.id), seen: false };
  return P.shelf.ids.map((id) => BY4[id]).filter(Boolean);
}

// ---------- Belöningen ----------
const timesToday = (P, k, i, day) => (P.again.day === day ? P.again[again(k, i)] || 0 : 0);
export const replayFactor = (P, k, i, day = dayOf()) => Math.max(0.15, GOLD.tired ** timesToday(P, k, i, day));
export const levelGold = (k, i, first, factor = 1) => { const L = VARLDAR[k].banor[i]; return Math.round(goldAt(L.rec) * (L.boss ? GOLD.boss : L.mitt ? GOLD.mitt : 1) * (first ? 1 : GOLD.again * factor)); };
// Räknar ut och bokför vad en strid gav. res = stridens eget resultat (win, stars, gold, gaveUp).
export function settle(P, k, i, res, day = dayOf()) {
  const V = VARLDAR[k], first = !doneOf(P, k, i), f = first ? 1 : replayFactor(P, k, i, day), gold = Math.round(res.gold * (res.win ? 1 : GOLD.lost)), xp = res.win ? (first ? (V.banor[i].boss ? XP.boss : V.banor[i].mitt ? XP.mitt : XP.first) : Math.round(XP.again * f)) : res.gaveUp ? 0 : XP.lost;
  P.gold += gold; P.xp += xp;
  if (res.win) { satt(P, k, i, res.stars); if (!first) { if (P.again.day !== day) P.again = { day }; const n = again(k, i); P.again[n] = (P.again[n] || 0) + 1; } }
  return { gold, xp, first, f };
}
export function openChest(P, k = 0) { const g = chestGold(k); P.gold += g; satt(P, k, VARLDAR[k].kista, 1); return g; }

// ---------- Fienderna ----------
// Det en hjälte brukar ha på en nivå: ett instrument från förra steget och inga kläder. Den som har köpt nytt slår snabbare
// än så. Antagandet sänktes 2026-12-30 tillsammans med guldet (förut ett instrument mellan förra och nuvarande steget och en
// del av kläderna): med mindre guld har barnen färre saker, och banorna ska gå att klara ändå. bag.test.mjs visar försöken
// per bana. Banans nivå räknas, inte hjältens, så att extra övning på en tidigare bana alltid hjälper.
const pw = (slot, type, ti) => BY4[`${slot}.${type}.${TIERS[ti].mat}${slot === 'instrument' ? '.strale' : ''}`].power;
export function expected(level) {
  const h = heroStats({ level, eq: {} }), p = Math.max(0, tierAt(level) - 1);
  return { atk: h.baseAtk + pw('instrument', 'gitarr', p), maxHp: h.baseHp };
}
export function foes(k, i, defs, P, day = dayOf()) {
  const B = VARLDAR[k].banor[i], ex = expected(Math.min(B.rec, levelOf(P))), first = !doneOf(P, k, i), gold = levelGold(k, i, first, first ? 1 : replayFactor(P, k, i, day)), size = (t) => (t === 'boss' ? 5 : t), w = B.fights.reduce((n, [t]) => n + size(t), 0);
  return B.fights.map(([tier, id]) => {
    const f = R.enemyStats(B.rec, 1, tier, defs[id]), Q = FOE[tier === 'boss' && B.mitt ? 'mitt' : tier], easy = i === 0 && k === 0 ? 0.85 : 1;
    f.hpEach = Math.max(1, Math.round(ex.atk * Q.hp * easy / f.n)); f.atk = Math.max(1, Math.round(ex.maxHp * Q.atk * easy)); f.gold = Math.round(gold * size(tier) / w); f.every = Q.every || 0; return f;
  });
}

// Så mycket får ett slag ta av den sista fienden medan banans nya uppgifter står i kö: annars tar striden slut innan de har
// frågats. n = hur många som är kvar i kön. Livet räcker då ungefär till dem alla, och sedan slår hjälten som vanligt.
export const sparSlag = (hp, n) => (n > 0 ? hp * 1.3 / (n + 1) : Infinity);

// ---------- Hur krafterna träffar ----------
// n = hur många fiender kraften når. En kraft som når flera slår svagare på var och en, men lika hårt när bara en är kvar.
const REACH = { strale: [1, 1], blixt: [2, 9], is: [1, 9], mark: [2, 9], tanke: [1, 1], vind: [2, 9], eld: [1, 3], skugga: [1, 9] };
export function ruleOf(spell, solo, alive, favorite) {
  const n = REACH[spell][solo ? 1 : 0], many = Math.min(n, alive) > 1, f = (many ? 0.8 : n > 1 ? 1.12 : 1.22) * (favorite ? 1.1 : 1);
  return { hits: [f], cleave: n };
}
