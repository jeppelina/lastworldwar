// Rotdjungeln på kartan: tät grön djungel med palmer, jättesvampar, trumträd, ruinsten och blommor. Samma fält som i landskap.js.
// Landmärket är det största trumträdet, med Rotkungens ögon i stammen.
(function () {
  'use strict';
  const PX = window.PX, O = '#14141c', A = (r, pal, sh) => { const p = PX.ascii(r, pal, 1); p.outline(O); return PX.spr(p, sh ? { sh } : {}); };
  const G = ['#14503a', '#1f7a44', '#3aa84a', '#8ad858'], G2 = ['#1a4a2a', '#3a7a2a', '#6aa834', '#c0e05a'], G3 = ['#10444a', '#1a6a62', '#2c967a', '#7ad8a0'];
  const trad = (leaf, r) => PX.treeRound({ leaf, trunk: '#8a5a34', trunkD: '#53362c', o: O }, r);
  const palm = () => A(['..gg...gg..', '.gGGg.gGGg.', 'gG.gGgGg.Gg', 'g..gGGGg..g', '..gG.b.Gg..', '..g..b..g..', '.....bB....', '.....bB....', '......bB...', '......bB...'], { g: '#2c9a4a', G: '#8ad858', b: '#c08a4a', B: '#7a5236' }, 5);
  const svamp = (a, b, l) => A(['...aaaa...', '.aawwaaaa.', 'aaawwaawaa', 'aaaaaaawab', 'bbbbbbbbbb', '...llls...', '...llls...', '...llls...'], { a, b, w: '#fff4e0', l, s: '#b89a80' }, 5);
  const trum = () => A(['.kkkkkkk.', 'kwwwwwwwk', 'rkkkkkkkR', 'rbyrbyrbR', 'rybrybryR', 'rrrrrrrRR', 'oooooooOO', '.rrrrrRR.', 'rr.rr.RRR'], { k: '#d8b070', w: '#fff0d0', r: '#94603a', R: '#53362c', y: '#f0d090', b: '#6e4630', o: '#f0822a', O: '#a84a1e' }, 5);
  const ruin = () => A(['.mmsssm.', 'msssssSS', 'sSSSSSSS', 'skoSkoSS', 'skkSkkSS', 'sssSssSS', 'skkkkkSS', 'sksksksS'], { m: '#6aa83a', s: '#a8b8a8', S: '#6a7c7a', k: '#1c1a28', o: '#ffa03a' }, 4);
  const blom = (a, b) => A(['.a.a.', 'aabaa', '.byb.', 'aabaa', '.aga.', '..g..'], { a, b, y: '#ffe04a', g: '#1f7a44' }, 2);
  // Det största trumträdet: krona, stam med ögon, trumskinn och rötter.
  const jatte = () => { const p = new PX.Pix(33, 47), b = '#94603a', l = '#c08a54', d = '#53362c'; for (let y = 14; y < 45; y++) { const h = 6.5 + (y > 34 ? (y - 34) ** 1.6 * 0.19 : 0) + (y < 18 ? (18 - y) * 0.4 : 0); for (let x = -Math.round(h); x <= h; x++) if (y < 42 || Math.abs(x + 40) % 5 < 3) p.set(16 + x, y, x < -h * 0.5 ? l : x > h * 0.35 ? d : b); } for (const [x, y, r] of [[6, 11, 5.6], [26, 11, 5.8], [11, 6.5, 6], [21, 6.4, 6], [16, 11, 7]]) p.disc(x, y, r, r * 0.86, G);
    const oga = ['kk....', 'ykkk..', 'yykykk', 'yykyyk', '.kkkkk']; for (const s of [-1, 1]) oga.forEach((r, y) => { for (let x = 0; x < 6; x++) if (r[x] !== '.') p.set(16 + s * (6 - x), 17 + y, r[x] === 'k' ? '#1c1018' : '#ffd23a'); }); for (const [x, y] of [[14, 16], [19, 16], [16, 23]]) { p.set(x, y, '#ffd23a'); p.set(x, y + 1, '#1c1018'); }
    p.disc(16, 32, 7, 6.6, ['#6e4630', '#d8b070'], 0); p.disc(16, 32, 5.4, 5, ['#e0b880', '#fff0d0'], 0); p.disc(16, 32, 2, 1.8, ['#ff4a22'], 0); p.outline(O); return PX.spr(p, { sh: 12 }); };
  window.BIOMES.rot = {
    liq: ['#15606e', '#1f8a8a', '#46b89c'], foam: '#d8ffe0', glint: '#f4ffd0', under: '#0e3444', shore: ['#c8a860', '#a4823e'], ground: ['#256a34', '#2f7c3a', '#3c8e40', '#4ea04a'],
    high: ['#3c7a3a', '#4c8c40', '#62a04a', '#80b858'], cliff: ['#7a5236', '#42302e'], path: ['#f0c878', '#d8a858'], pathEdge: '#3a2a20', speck: ['#f0822a', '#c05ae0', '#a8e060', '#1c5430'], speckRate: 0.02, wet: 0.3, mtn: 1.2, particle: 'firefly',
    deco: [{ s: 'trad', p: 0.3, cl: 1 }, { s: 'palm', p: 0.1 }, { s: 'svamp', p: 0.045 }, { s: 'trum', p: 0.03 }, { s: 'ruin', p: 0.022 }, { s: 'blom', p: 0.06 }],
    sprites(mini) { const m = { l: '#7ab85a', m: '#4a8a48', d: '#265a44', o: O, sl: '#c8e890', sd: '#7ab85a' }; return { trad: mini ? [trad(G, 3), trad(G2, 3), trad(G3, 3)] : [trad(G, 6), trad(G2, 5), trad(G3, 6), trad(G, 4)], palm: [palm()], svamp: [svamp('#f05a9a', '#a02a6a', '#f4e4cc'), svamp('#3ad8c8', '#1c8090', '#e4f4e4'), svamp('#a04ad0', '#5c2a8a', '#f0e0f0')], trum: [trum()], ruin: [ruin()], blom: [blom('#f0822a', '#c0481e'), blom('#d06af0', '#7a2ab0')], mountain: mini ? [PX.mountain(m, 15, 11, 1, 61, 3)] : [61, 62, 63].map((s, i) => PX.mountain(m, 34 + i * 4, 22 + i * 3, 3, s, 3)), landmark: jatte() }; },
  };
})();
