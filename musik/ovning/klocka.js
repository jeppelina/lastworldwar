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
let sist = null, lever = true, diff = null;                      // förra mätningen [ljudklocka, klocka], om ljudklockan rör sig, och skillnaden mellan klockorna
// Går ljudet? Det ska vara påslaget och ljudklockan ska röra sig.
export function ljudGar() {
  if (!A.ready()) { sist = null; lever = true; return false; }
  const a = A.now(), d = klocka();
  if (!sist || d - sist[1] > 2) { sist = [a, d]; lever = true; } else if (d - sist[1] > 0.15) { lever = a - sist[0] > (d - sist[1]) * 0.5; sist = [a, d]; }
  return lever;
}
export const utvag = () => { const c = A.context(); return c ? Math.max(0, Math.min(0.25, c.outputLatency || c.baseLatency || 0)) : 0; };
export function ljudtid(t) {
  if (!ljudGar()) { diff = null; return null; }
  const d = A.now() - klocka(); if (diff === null || Math.abs(d - diff) > 0.05) diff = d;      // mäts om när klockorna har glidit isär (ljudet har stått still)
  return t + diff - utvag();
}
// En ny runda börjar om s sekunder: klockorna mäts mot varandra på nytt. Svarar med rundans starttid.
export const nyRunda = (s = 0) => { diff = null; return klocka() + s; };
// Ett trumslag och en ton vid tiden o.when på plattans klocka (utan when: genast). Svarar null när inget lades ut.
export function trumVid(namn, o = {}) { if (!A.ready()) return null; if (o.when == null) return A.drum(namn, o); const w = ljudtid(o.when); return w === null ? null : A.drum(namn, { ...o, when: w }); }
export function tonVid(inst, m, o = {}) { if (!A.ready()) return null; if (o.when == null) return A.note(inst, m, o); const w = ljudtid(o.when); return w === null ? null : A.note(inst, m, { ...o, when: w }); }
// Talar om uppgiftens puls för striden (ui.pulse vill ha starttiden på ljudklockan). Utan ljud: ingen puls.
export function pulsVid(ui, bpm, t = 0) { if (!ui || !ui.pulse) return; const w = bpm ? ljudtid(t) : null; ui.pulse(w === null ? 0 : bpm, w || 0); }
