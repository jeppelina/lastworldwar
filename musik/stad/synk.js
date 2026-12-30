// Musikspelets framsteg i samma händelselogg som det engelska spelet (game/sync.js), så att de följer med mellan enheter.
// Spelarna heter m1, m2 och m3 i loggen, och provspelaren Demo m4. Det engelska spelet läser bara p1 till p4 och ser dem aldrig.
//
// Läget P (bag.js, ear.js) ändras fritt medan barnet spelar. Efter varje strid, köp och byte räknar andringar() ut vad som är
// nytt sedan sist och det skrivs som en eller flera händelser av typen 'musik'. ihop() spelar upp dem i ordning och ger läget
// tillbaka. Guld, xp och svar är skillnader (de läggs ihop), saker och klarade banor kan bara bli fler, och för resten gäller
// det senaste. Två enheter som har spelat var för sig tappar därför inget när de möts.
// Rena funktioner utan DOM: synk.test.mjs.
import * as B from './bag.js';

export const SPELARE = ['m1', 'm2', 'm3', 'm4'], TYP = 'musik';
const STOR = 1200;                                     // tecken per händelse (databasen tar emot högst 2048 byte)
const kopia = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))), lika = (a, b) => JSON.stringify(a) === JSON.stringify(b), arObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
export const tomt = () => B.init({ seed: '' });
// Det av läget som ska följa med. Hyllan i butiken räknas fram ur fröet, och namnet kommer från det engelska spelets logg.
export const bild = (P) => kopia({ xp: P.xp, gold: P.gold, owned: P.owned, worn: P.worn, done: P.done, intro: arObj(P.intro) ? P.intro : {}, again: P.again, seed: P.seed, ear: P.ear, look: P.egen ? P.look : null });

// Skillnaden mellan två bilder, som en lista av händelser.
export function andringar(a, b) {
  const lov = [], ut = [], till = (...x) => lov.push(x);
  for (const k of ['xp', 'gold']) if (b[k] !== a[k]) till([k], b[k] - a[k]);
  for (const id of b.owned) if (!a.owned.includes(id)) till(['owned', id], 1);
  for (const s of new Set([...Object.keys(a.worn), ...Object.keys(b.worn)])) if (a.worn[s] !== b.worn[s]) till(['worn', s], b.worn[s] || 0);
  for (const v in b.done) b.done[v].forEach((n, i) => { if (n > ((a.done[v] || [])[i] || 0)) till(['done', v, i], n); });
  for (const v in b.intro) if (!a.intro[v]) till(['intro', v], 1);
  for (const k of ['again', 'look']) if (b[k] && !lika(a[k], b[k])) till([k], b[k]);
  if (b.seed && !a.seed) till(['seed'], b.seed);
  for (const k in b.ear) {
    const x = a.ear[k], y = b.ear[k];
    if (k === 'nr') { if (y !== (x || 0)) till(['ear', k], y - (x || 0)); }
    else if (k === 'svar') { for (const s in y) { const o = (x || {})[s] || [0, 0], d = [y[s][0] - o[0], y[s][1] - o[1]]; if (d[0] || d[1]) till(['ear', k, s], d); } }
    else if (arObj(y)) { for (const s in y) if (!lika((x || {})[s], y[s])) till(['ear', k, s], y[s]); }
    else if (!lika(x, y)) till(['ear', k], y);
  }
  if (lov.length === 1 && lov[0][0][0] === 'seed') return ut;                 // en ny enhet som ingen har spelat på än har inget att berätta
  let nu = null, n = 0;
  for (const [vag, v] of lov) {
    const tal = JSON.stringify([vag, v]).length; if (!nu || n + tal > STOR) { ut.push((nu = {})); n = 0; } n += tal;
    let o = nu; vag.slice(0, -1).forEach((d) => (o = o[d] ??= {})); o[vag[vag.length - 1]] = kopia(v);
  }
  return ut;
}

// Lägger en händelse till läget.
export function lagg(P, e) {
  P.xp = Math.max(0, P.xp + (e.xp || 0)); P.gold = Math.max(0, P.gold + (e.gold || 0));
  for (const id in e.owned || {}) if (!P.owned.includes(id)) P.owned.push(id);
  for (const s in e.worn || {}) if (e.worn[s]) P.worn[s] = e.worn[s]; else delete P.worn[s];
  for (const v in e.done || {}) { const d = P.done[v] ||= []; for (const i in e.done[v]) { while (d.length <= +i) d.push(0); d[i] = Math.max(d[i], e.done[v][i]); } }
  for (const v in e.intro || {}) P.intro[v] = 1;
  if (e.again) P.again = kopia(e.again); if (e.look) P.look = kopia(e.look); if (e.seed && !P.seed) P.seed = e.seed;
  for (const k in e.ear || {}) {
    const y = e.ear[k];
    if (k === 'nr') P.ear.nr = (P.ear.nr || 0) + y;
    else if (k === 'svar') { const S = P.ear.svar ||= {}; for (const s in y) { const o = S[s] || [0, 0]; S[s] = [o[0] + y[s][0], o[1] + y[s][1]]; } }
    else if (arObj(y)) { const o = P.ear[k] ||= {}; for (const s in y) o[s] = k === 'klar' ? Math.max(o[s] || 0, y[s]) : kopia(y[s]); }
    else P.ear[k] = kopia(y);
  }
  return P;
}
export function ihop(evs) { const P = bild(tomt()); for (const e of evs) if (e.type === TYP) lagg(P, e.payload || {}); return P; }

// Skriver det som är nytt sedan sist till loggen. P.bas = läget så som loggen känner det, P.antal = så många händelser det är.
export function skicka(sync, i, P) {
  const nu = bild(P), nya = andringar(P.bas || bild(tomt()), nu); if (!nya.length) return 0;
  for (const e of nya) sync.record(SPELARE[i], TYP, e); P.bas = nu; P.antal = (P.antal || 0) + nya.length; return nya.length;
}
// Läser in loggen i P. Först skrivs det som inte hann skrivas (sidan stängdes mitt i en strid).
// Är loggen kortare än den var har enheten tappat den: då gäller det som ligger här, tills servern har skickat allt igen.
export function hamta(sync, i, P) {
  skicka(sync, i, P); const evs = sync.eventsFor(SPELARE[i]).filter((e) => e.type === TYP); if (!evs.length) return false;
  const st = ihop(evs), s = sync.status();
  if (evs.length < (P.antal || 0) && !(s.signedIn && s.lastSyncAt && st.xp >= P.xp)) return false;
  const { look, ...resten } = kopia(st); Object.assign(P, resten); P.egen = !!look; if (look) P.look = look; P.bas = st; P.antal = evs.length; return true;
}
