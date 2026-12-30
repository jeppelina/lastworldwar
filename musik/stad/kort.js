// Bilden av ett barns musiker i världen där barnet är nu. Används på den gemensamma startsidan (game/start/) och på spelets egen titel.
import { Sharp } from '../../sharp.js';
import { drawMusician } from '../stil/scene.js';
import { kitOf, instOf } from '../stil/items.js';
import { not, NOTFARG } from './film.js';
import { cityBackdrop, cityAmbient } from './stad.js';
import { okenBackdrop, okenAmbient } from './oken.js';
import { bunkerBackdrop, bunkerAmbient } from './bunker.js';
import { natBackdrop, natAmbient } from './nat.js';
import { tornBackdrop, tornAmbient } from './torn.js';
import { VARLDAR } from './banor.js';
import * as B from './bag.js';
import { SPELARE, hamta } from './synk.js';

const LAND = { stad: [cityBackdrop, cityAmbient], oken: [okenBackdrop, okenAmbient], bunker: [bunkerBackdrop, bunkerAmbient], nat: [natBackdrop, natAmbient], torn: [tornBackdrop, tornAmbient] };
export const varldAv = (P) => { const k = VARLDAR.findIndex((V, i) => !V.banor.every((_, j) => B.doneOf(P, i, j))); return VARLDAR[k < 0 ? VARLDAR.length - 1 : k]; };      // den första som inte är klar

// Läget för spelare i (0 till 2) så som loggen och den här enheten känner det, utan att ändra något.
export function lage(sync, i, look) {
  let P = null; try { P = JSON.parse(localStorage.getItem('musik-stad')).profiles[i]; } catch { /* inget sparat här */ }
  P = B.init(P || {}); const evs = sync.eventsFor(SPELARE[i]); if (evs.length) hamta({ eventsFor: () => evs, record() {}, status: () => sync.status() }, i, P);
  return { P, look: P.egen && P.look ? P.look : look, niva: B.levelOf(P), varld: varldAv(P) };
}
// Målar bilden. bak = canvas för bakgrunden (W x H), fram = canvas för figuren (tre gånger så fin). Svarar med en funktion rita(t).
export function scen(bak, fram, W, H, { P, look, varld }, { x = W * 0.36, k = 1, gy = H - 14 } = {}) {
  const [bygg, liv] = LAND[varld.land] || LAND.stad, S = bygg(W, H, gy), g = new Sharp(W, H, 3), w = B.wornOf(P), kit = kitOf(w), inst = instOf(w), b = bak.getContext('2d'), f = fram.getContext('2d');
  bak.width = W; bak.height = H; fram.width = W * 3; fram.height = H * 3;
  return (t) => {
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; liv(b, S, W, H, gy, t);
    for (let i = 0; i < 6; i++) { const u = ((t * 0.16 + i / 6) % 1 + 1) % 1, a = u < 0.15 ? u / 0.15 : u > 0.7 ? (1 - u) / 0.3 : 1; not(b, x + 24 * k + u * W * 0.5, gy - 28 * k - u * H * 0.42 + Math.sin(t * 2 + i * 2) * 4, NOTFARG[i], i % 2, a); }
    g.clear(); g.push(x - 38.5 * k, gy - 61 * k, 0, k); drawMusician(g, look, kit, inst, { t }); g.pop(); g.paint(f);
  };
}
