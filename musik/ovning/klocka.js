// Klockan för uppgifter i takt. Allt som mäts (när ett slag ska komma, när ett tryck kom) går på plattans egen klocka
// (performance.now), aldrig på ljudets. Ljudklockan kan stå still eller hoppa på en platta: ljudet somnar vid skärmlås
// och appbyte, och då låste sig pulsuppgiften (2026-12-30: inget hördes, och varje tryck efter det första kastades bort).
// En uppgift i takt ska gå att spela också utan ljud.
// Ett ljud läggs på ljudklockan först när det ska låta: ljudtid(t) räknar om tiden t till ljudets klocka, så att ljudet
// hörs vid t (vägen ut till högtalaren är avdragen). null = ljudet går inte just nu.
import * as A from '../audio.js';

export const klocka = () => performance.now() / 1000;            // sekunder på plattans klocka
// När fingret landade. Händelsens egen tid används bara när den är rimlig (strax före nu).
export const tryckTid = (e) => { const n = performance.now(), p = e && e.timeStamp; return (p > 0 && n - p >= 0 && n - p < 120 ? p : n) / 1000; };
let sist = null, lever = true;                                                  // förra mätningen [ljudklocka, klocka], och om ljudklockan rör sig
// Går ljudet? Det ska vara påslaget och ljudklockan ska röra sig.
export function ljudGar() {
  if (!A.ready()) { sist = null; lever = true; return false; }
  const a = A.now(), d = klocka();
  if (!sist || d - sist[1] > 2) { sist = [a, d]; lever = true; } else if (d - sist[1] > 0.15) { lever = a - sist[0] > (d - sist[1]) * 0.5; sist = [a, d]; }
  return lever;
}
// Vägen ut till högtalaren i sekunder. Äldre Safari berättar bara om sin egen del, så där läggs plattans del till (ungefär 12 ms).
export const utvag = () => { const c = A.context(); return c ? Math.max(0, Math.min(0.25, 'outputLatency' in c ? c.outputLatency || c.baseLatency || 0 : (c.baseLatency || 0) + 0.012)) : 0; };
// Skillnaden mellan ljudets klocka och plattans. Ljudklockan läses alltid lite för sent (den går i ryck), så den största
// skillnaden de senaste sekunderna är den rätta. Förut togs en enda mätning, och den fick ligga upp till 50 ms fel (2026-12-31).
let prov = [], provCtx = null, matare = 0;
export function storst(xs, d, n) {                                // xs = [[tid, skillnad]]. Lägger till en mätning och svarar med skillnaden som gäller
  xs.push([n, d]); while (xs.length > 1 && n - xs[0][0] > 2.5) xs.shift();
  const max = Math.max(...xs.map((x) => x[1])), nya = xs.filter((x) => n - x[0] < 0.4);
  if (nya.length >= 3 && n - nya[0][0] > 0.12 && nya.every((x) => x[1] < max - 0.03)) { xs.splice(0, xs.length - nya.length); return Math.max(...nya.map((x) => x[1])); }      // ljudet har stått still en stund: det gamla gäller inte
  return max;
}
function skillnaden() {
  if (!A.ready()) { prov = []; return null; } if (A.context() !== provCtx) { provCtx = A.context(); prov = []; }
  if (!matare) { matare = setInterval(() => { if (A.ready()) skillnaden(); else prov = []; }, 60); if (matare.unref) matare.unref(); }
  return storst(prov, A.now() - klocka(), klocka());
}
export function ljudtid(t) {
  if (!ljudGar()) { prov = []; return null; }
  return t + skillnaden() - utvag();
}
// En ny runda börjar om s sekunder. Svarar med rundans starttid.
export const nyRunda = (s = 0) => { if (A.ready()) skillnaden(); return klocka() + s; };
// Något som ska synas samtidigt som ett ljud hörs. Q = uppgiftens quiz (EarQuiz).
//   synk(Q, fn, s)   ljudet ligger på plattans klocka (trumVid, tonVid): det hörs om s sekunder
//   vid(Q, fn, s)    ljudet ligger på ljudets klocka (A.note med when: A.now() + s): det hörs om s sekunder plus vägen ut
export const synk = (Q, fn, s) => (Q.synk ? Q.synk(fn, s) : Q.later(fn, Math.max(0, s)));
export const vid = (Q, fn, s) => synk(Q, fn, s + utvag());
// Ett trumslag och en ton vid tiden o.when på plattans klocka (utan when: genast). Svarar null när inget lades ut.
export function trumVid(namn, o = {}) { if (!A.ready()) return null; if (o.when == null) return A.drum(namn, o); const w = ljudtid(o.when); return w === null ? null : A.drum(namn, { ...o, when: w }); }
export function tonVid(inst, m, o = {}) { if (!A.ready()) return null; if (o.when == null) return A.note(inst, m, o); const w = ljudtid(o.when); return w === null ? null : A.note(inst, m, { ...o, when: w }); }
// Talar om uppgiftens puls för striden (ui.pulse vill ha starttiden på ljudklockan). Utan ljud: ingen puls.
export function pulsVid(ui, bpm, t = 0) { if (!ui || !ui.pulse) return; const w = bpm ? ljudtid(t) : null; ui.pulse(w === null ? 0 : bpm, w || 0); }
