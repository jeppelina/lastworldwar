// Bilderna på knapparna "lyssna igen" och "långsamt" i striden: en högtalare och en sköldpadda i spelets egen stil.
import { ramp as R } from '../../pixel.js';
import { Sharp } from '../../sharp.js';
const { sin, cos, PI } = Math, FLAT = { outline: false, edge: false };
const C = { ink: R('#15131f'), white: R('#ffffff'), gold: R('#ffd84a'), steel: R('#c4ccde'), shell: R('#4aa84e'), shellD: R('#2c7a4a'), skin: R('#b8dc5a') };
const RITA = {
  again(g) {
    g.begin(); g.rect(2, 9, 5, 8, C.steel, 3); g.poly([[7, 9], [13, 3.4], [13, 22.6], [7, 17]], C.steel, 5); g.poly([[7, 13], [13, 13], [13, 22.6], [7, 17]], C.steel, 3); g.end();
    g.begin(); for (const r of [5, 9.4]) for (let i = 0; i <= 24; i++) { const a = -PI / 3.4 + i / 24 * PI / 1.7; g.ell(12.4 + cos(a) * r, 13 + sin(a) * r, 1.1, 1.1, C.gold, false, null, r > 6 ? 4 : 5); } g.end();
  },
  slow(g) {
    g.begin(); g.ell(6.4, 20, 2.4, 2.8, C.skin, false, null, 3); g.ell(16, 20, 2.4, 2.8, C.skin, false, null, 3); g.poly([[1, 18], [4, 15.4], [5, 18.4]], C.skin, 3); g.end();
    g.begin(); g.thick(17, 16, 21, 11, 3.4, C.skin, 3); g.ell(21.6, 9.6, 3.4, 3.2, C.skin, false, null, 4); g.end(); g.begin(); g.ell(22.6, 8.8, 0.9, 1.1, C.ink, false, null, 0); g.end(FLAT);
    g.begin(); g.poly([[1.6, 18], [2.6, 12], [6, 8], [11, 6.6], [15.6, 8.4], [18.6, 12.4], [19.4, 18]], C.shell, 4); g.end(); g.begin(); for (const [x, y, r] of [[10.4, 10.8, 2.7], [5.8, 14.4, 2], [15, 14.4, 2]]) { g.ell(x, y, r, r * 0.92, C.shellD, false, null, 3); g.ell(x - 0.4, y - 0.4, r * 0.55, r * 0.5, C.shell, false, null, 5); } g.end(FLAT); g.begin(); g.rect(1, 17, 19, 1.8, C.shellD, 4); g.end();
  },
};
const done = {};
export function knapp(id) { if (!done[id]) { const g = new Sharp(26, 26, 3), c = document.createElement('canvas'); c.width = c.height = 78; RITA[id](g); g.paint(c.getContext('2d')); done[id] = c.toDataURL(); } return `<img class="kn" alt="" draggable="false" src="${done[id]}">`; }
