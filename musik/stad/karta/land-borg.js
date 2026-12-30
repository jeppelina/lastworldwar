// Kejsarborgens landskap på kartan: svart sten, lava i sprickorna, askträd, guldfanor och lila kristaller. Landmärket är borgen
// med kejsarens krona högst upp. Mer svart, guld och vinrött än det engelska spelets vulkan. Samma format som landskap.js.
(function () {
  'use strict';
  const PX = window.PX, O = '#0c0812', A = (rows, pal, o) => PX.spr(PX.ascii(rows, pal, true).outline(O), o);
  const G = '#f2b632', g = '#b97a10', V = '#b02a48', v = '#6e1a36';
  const fana = () => A(['y......', 'yVVVVv.', 'yVyVyv.', 'yVyyyv.', 'yVVVVv.', 'yVV.Vv.', 'y......', 'y......', 'y......'], { y: G, V, v });
  const trad = (n) => A(n ? ['.t..t..', '.tt.t.t', '..ttttt', '...tt..', '...t...', '...t...', '..tt...'] : ['t...t.', 'tt.tt.', '.ttt.t', '..tttt', '..tt..', '..t...', '..t...', '.ttt..'], { t: '#6c6474' });
  const kristall = (n) => A(n ? ['..l...', '.lmd..', '.lmd.l', '.lmdlm', 'llmdmd'] : ['...l..', '..lmd.', 'l.lmd.', 'mllmd.', 'mdlmdd'], { l: '#e8ccff', m: '#a86bff', d: '#5a34a8' });
  const spricka = (n) => PX.spr(PX.ascii(n ? ['o....', 'yo..o', '.oyyo', '...o.'] : ['...oo', 'o.oy.', 'yyo..', '.o...'], { o: '#ff6a1e', y: '#ffd04a' }), { sh: 0 });
  const vakt = () => A(['.y.y.y', '.yyyyy', '..kkk.', '..rkr.', '.kkkkk', 'kkGGGk', '.kkkkk', '.kk.kk'], { y: G, k: '#5a5070', r: '#ff5a3a', G });
  const pipor = () => A(['...g...', '.g.p.g.', '.p.p.p.', 'gp.p.pg', 'pp.p.pp', 'pp.p.pp', 'GGGGGGG'], { g: G, p: '#8a90a8', G: g });
  const tinne = (x, y, w, h, p, fonster) => { p.rect(x, y, w, h, '#3a3048'); p.rect(x, y, 1, h, '#7a6a94'); p.rect(x + w - 2, y, 2, h, '#221a30'); for (let i = 0; i < w; i += 2) p.set(x + i, y - 1, i < w - 2 ? '#7a6a94' : '#3a3048'); for (const [a, b] of fonster) p.rect(x + a, y + b, 1, 2, '#ffc23a'); };
  // Borgen: svarta torn på en klippa med lava, vinröda fanor och en stor guldkrona på det högsta tornet.
  const borg = () => {
    const p = new PX.Pix(31, 47), R = (x, y, w, h, c) => p.rect(x, y, w, h, c);
    for (let y = 36; y < 46; y++) { const w = 9 + Math.round((y - 36) * 0.6); for (let x = 15 - w; x <= 15 + w; x++) p.set(x, y, x < 12 - (y - 36) * 0.4 ? '#4a3f58' : x > 19 ? '#1c1626' : '#302840'); }
    for (const [x, y] of [[7, 40], [8, 41], [8, 42], [7, 43], [7, 44], [22, 39], [23, 40], [22, 41], [23, 42], [24, 43], [24, 44]]) { p.set(x, y, '#ff8a2a'); p.set(x + 1, y, '#ffd04a'); }
    tinne(3, 24, 7, 15, p, [[2, 4], [4, 8]]); tinne(21, 24, 7, 15, p, [[2, 4], [3, 8]]); tinne(8, 28, 15, 12, p, []); tinne(10, 13, 11, 18, p, [[3, 4], [6, 4], [3, 10], [6, 10]]);
    R(13, 33, 5, 8, G); R(14, 34, 3, 7, O); R(14, 34, 3, 1, V); for (const x of [10, 19]) { R(x, 30, 2, 5, V); p.set(x, 35, v); }
    for (const [x, d] of [[6, 1], [24, 1]]) { R(x, 18, 1, 5, G); R(x + d, 18, 3, 3, V); }
    R(9, 9, 13, 3, G); R(9, 11, 13, 1, g); for (const [x, y] of [[9, 5], [12, 4], [15, 1], [18, 4], [21, 5]]) { R(x, y, 1, 9 - y, '#ffe07a'); R(x - (x > 15 ? 1 : 0) + (x < 15 ? 1 : 0), y + 2, 1, 7 - y, G); } R(14, 6, 3, 3, G); R(15, 9, 1, 2, '#ff3b2e'); p.set(11, 10, '#a86bff'); p.set(19, 10, '#a86bff');
    p.outline(O); return PX.spr(p, { sh: 13, emit: { x: 8, y: -20, kind: 'smoke' } });
  };
  window.BIOMES.borg = {
    liq: ['#8a1c14', '#d8480f', '#ff9a2e'], foam: '#ffd84a', glint: '#ffe88a', under: '#3a0a14', shore: ['#4a3a48', '#362a38'],
    ground: ['#241f30', '#2c263a', '#362e44', '#42384f'], high: ['#3a2438', '#4a2c44', '#5c3850', '#70465e'], cliff: ['#2a1828', '#120a16'],
    path: ['#e0c078', '#c09a50'], pathEdge: '#0e0a14', speck: ['#ff7a2a', '#f2b632', '#6a5a80'], speckRate: 0.012, wet: 0.26, mtn: 1.3, particle: 'ember',
    deco: [{ s: 'trad', p: 0.09, cl: 1 }, { s: 'kristall', p: 0.05, cl: -1 }, { s: 'spricka', p: 0.06 }, { s: 'fana', p: 0.035 }, { s: 'rock', p: 0.05 }, { s: 'pipor', p: 0.02 }, { s: 'vakt', p: 0.014 }],
    sprites(mini) {
      const st = ['#1c1626', '#3e344e', '#6e6084'], m = { l: '#6a5a80', m: '#403650', d: '#201a2c', o: O, sl: '#ff9a3a', sd: '#c83a1c' };
      return {
        trad: [trad(0), trad(1)], kristall: [kristall(0), kristall(1)], spricka: [spricka(0), spricka(1)], fana: [fana()], vakt: [vakt()], pipor: [pipor()],
        rock: [PX.rock(st, O, mini ? 2 : 3), PX.rock(st, O, mini ? 2 : 4)],
        mountain: mini ? [PX.mountain(m, 15, 11, 3, 61, 3)] : [60, 61, 62].map((s, i) => PX.mountain(m, 34 + i * 5, 24 + i * 4, 5, s, 3)),
        landmark: borg(),
      };
    },
  };
})();
