// Rummet till "on / under / in": en bakre och en främre bild i samma pixelstorlek. Saken ligger mellan dem, så att lådans
// framsida skymmer nederdelen av det som ligger i den. Allt ritas med spelets verktyg (wordart.js, pixel.js).
import { H } from './wordart.js';
import { G, ramp as R } from './pixel.js';
const C = H.C, K = { wall: R('#8fb8d8'), wall2: R('#9cc3e0'), skirt: R('#f3ead8'), floor: R('#c08a56'), line: R('#a06f40'), rug: R('#c9506a'), rug2: R('#f0c9a0'), top: R('#b8763c'), leg: R('#8f5526'), back: R('#6d3f1c'), card: R('#d29a5a'), flap: R('#e0b277'), inside: R('#7a5128'), deep: R('#583818'), tape: R('#f0d9a8'), shade: R('#a5744a'), flapd: R('#c08a50'), frame: R('#fff6e4') };
const canvas = (g) => { const c = document.createElement('canvas'); c.width = g.w; c.height = g.h; g.paint(c.getContext('2d')); return c; };
const flat = (g, fn) => H.part(g, fn, true);
export const ITEM = 34;
// w, h: ytan i css-pixlar. Ger { back, front, px, spots }: px = css-pixlar per bildpunkt, spots = mitten på sakens underkant.
export function room(w, h) {
  const px = Math.min(w / 206, h / 112), W = Math.ceil(w / px), Hh = Math.ceil(h / px), b = Math.round(Hh / 2 + 47), fl = b - 27, g = new G(W, Hh), f = new G(W, Hh), m = W / 2;
  // vägg, golv, list
  flat(g, () => { g.rect(0, 0, W, fl, K.wall, 3); for (let x = Math.round(m) % 16; x < W; x += 16) g.rect(x, 0, 8, fl, K.wall2, 3); g.rect(0, fl, W, Hh - fl, K.floor, 3); });
  flat(g, () => { for (let y = fl + 6, i = 0; y < Hh; y += 7 + i, i += 2) { g.rect(0, y, W, 1, K.line, 3); for (let x = (i * 37) % 50; x < W; x += 58) g.rect(x, y - 6 - i, 1, 6 + i, K.line, 3); } });
  flat(g, () => { g.rect(0, fl - 5, W, 5, K.skirt, 3); g.rect(0, fl - 1, W, 1, K.skirt, 1); });
  // fönster mellan bordet och lådan
  const wx = m + 28, wy = Math.max(4, b - 98);
  H.part(g, () => { g.rect(wx, wy, 34, 30, K.frame, 4); }); flat(g, () => { g.rect(wx + 3, wy + 3, 28, 24, C.sky, 4); g.ell(wx + 12, wy + 14, 6, 3, C.white, false, null, 5); g.ell(wx + 17, wy + 12, 5, 3.5, C.white, false, null, 5); g.poly([[wx + 3, wy + 27], [wx + 3, wy + 21], [wx + 14, wy + 18], [wx + 31, wy + 23], [wx + 31, wy + 27]], C.grass, 3); g.rect(wx + 16, wy + 3, 2, 24, K.frame, 4); g.rect(wx + 3, wy + 14, 28, 2, K.frame, 4); });
  // matta under saken som väntar
  const hx = m - 80, tx = m - 13, bx = m + 63;
  H.part(g, () => { g.ell(hx, b - 4, 19, 6, K.rug, false, null, 3); }); flat(g, () => { g.ell(hx, b - 4, 15, 4, K.rug2, false, null, 3); g.ell(hx, b - 4, 12, 3, K.rug, false, null, 3); });
  // bordet: skiva sedd lite uppifrån, fyra ben, skugga på golvet
  const T = b - 51, half = 35;
  flat(g, () => { g.ell(tx, b - 5, half - 1, 7, K.shade, false, null, 3); });
  H.part(g, () => { for (const x of [tx - half + 10, tx + half - 13]) g.rect(x, T + 12, 3, 34, K.back, 3); });
  H.part(g, () => { for (const x of [tx - half + 1, tx + half - 6]) { g.rect(x, T + 14, 5, 38, K.leg, 3); } });
  H.part(g, () => { g.rect(tx - half + 2, T + 14, half * 2 - 4, 5, K.leg, 2); });
  H.part(g, () => { g.poly([[tx - half + 7, T], [tx + half - 7, T], [tx + half, T + 12], [tx - half, T + 12]], K.top, 4); g.rect(tx - half, T + 12, half * 2, 3, K.top, 2); });
  flat(g, () => { for (const [y, a, z] of [[3, 14, 40], [6, 8, 30], [9, 30, 60]]) g.rect(tx - half + a, T + y, z - a, 1, K.top, 3); });
  // lådan, bakre delen: skugga, bakre fliken, den mörka insidan
  const L = bx - 23, r = bx + 23, rim = b - 22, bk = rim - 11;
  flat(g, () => { g.ell(bx + 2, b, 29, 5, K.shade, false, null, 3); });
  H.part(g, () => { g.poly([[L + 6, bk], [r - 6, bk], [r - 3, bk - 9], [L + 3, bk - 9]], K.flap, 3); });
  H.part(g, () => { g.poly([[L + 6, bk], [r - 6, bk], [r, rim + 2], [L, rim + 2]], K.inside, 3); });
  flat(g, () => { g.poly([[L + 7, bk + 1], [L + 7, rim + 1], [L + 2, rim + 1]], K.deep, 3); g.poly([[r - 7, bk + 1], [r - 7, rim + 1], [r - 2, rim + 1]], K.inside, 4); g.rect(L + 7, rim - 4, 32, 6, K.deep, 3); });
  // lådan, främre delen: sidoflikar som viker ut, framsidan, den nedvikta fliken och tejpen
  H.part(f, () => { f.poly([[L + 5, bk], [L, rim], [L - 10, rim - 3], [L - 5, bk - 3]], K.flap, 4); });
  H.part(f, () => { f.poly([[r - 5, bk], [r, rim], [r + 10, rim - 3], [r + 5, bk - 3]], K.flapd, 3); });
  H.part(f, () => { f.rect(L, rim, r - L, b - rim, K.card, 3); });
  flat(f, () => { f.rect(bx - 3, rim + 9, 6, b - rim - 10, K.tape, 3); f.rect(L + 1, b - 3, r - L - 2, 2, K.flapd, 3); });
  H.part(f, () => { f.poly([[L, rim], [r, rim], [r + 2, rim + 8], [L - 2, rim + 8]], K.flap, 4); });
  return { back: canvas(g), front: canvas(f), px, spots: { hold: [hx, b - 4], on: [tx, T + 9], under: [tx, b - 3], in: [bx, rim] } };
}
// Sakerna i rummets egen pixelstorlek, hela djur i stället för huvuden. Underkanten mitt på nederkanten.
export function roomItem(id, t = 0) {
  const g = new G(ITEM * 1.3 | 0, ITEM), x = g.w / 2, y = ITEM - 2;
  if (id === 'dog') { H.dog(g, x - 2, y, 1.45, t); H.recolor(g, C.dog, R('#f0dfc0')); } else if (id === 'cat') H.cat(g, x, y, 1.8, t);
  else if (id === 'apple') H.apple(g, x, y - 9, 2.4);
  else if (id === 'shoe') { g.push(x, y, 0, 0.95); H.shoe(g, 0, 0, false); g.pop(); }
  else if (id === 'key') { const c = C.gold; H.part(g, () => { g.ell(x - 9, y - 9, 8, 8, c); g.rect(x - 2, y - 11, 19, 4, c, 4); g.rect(x + 8, y - 8, 3, 6, c, 3); g.rect(x + 13, y - 8, 3, 7, c, 3); }); g.R.forEach((_, i) => { const dx = i % g.w - (x - 9), dy = (i / g.w | 0) - (y - 9); if (dx * dx + dy * dy < 9) g.R[i] = -1; }); }
  else H.ball(g, x, y - 11, 11, C.red);
  const c = canvas(g), rows = []; g.R.forEach((r, i) => { if (r >= 0) rows.push(i / g.w | 0); }); let top = ITEM; for (const r of rows) if (r < top) top = r;
  c.tall = y - top; return c;                      // tall: sakens egen höjd, så att lådan kan visa ungefär två tredjedelar av den
}
