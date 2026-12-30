// Sjunkstaden på kartan: havsbotten i turkost ljus med koraller, tång, vrak, snäckor och bubblor. Landmärket är fyren som
// står på botten med lampan tänd. Samma format som landskapen i landskap.js.
(function () {
  'use strict';
  const PX = window.PX, O = '#0c1a30';
  const A = (rows, pal, o) => PX.spr(PX.ascii(rows, pal, true).outline(O), o);
  const korall = (c, l, d) => A(['c..l..c', 'l..c.cl', '.c.c.c.', '.ccl.c.', '..dcc..', '...d...', '..dd...'], { c, l, d });
  const solfj = (c, l) => A(['.l.c.l.', 'lclclcl', 'clclclc', '.clclc.', '..ccc..', '...c...'], { c, l });
  const ror = (c, l, d) => A(['...ll..', 'll.cd..', 'cd.cdll', 'cd.cdcd', 'cd.cdcd', 'cdccdcd'], { c, l, d });
  const tang = (n) => A(n ? ['..g...', '..Gg..', '.gG...', '..Gg..', '.gG..g', '..G.gG', '..Gg.G', '.gG..G', '..G.gG'] : ['.g...', '.Gg..', 'gG...', '.Gg..', 'gG...', '.Gg..', '.G...'], { g: '#7ae08a', G: '#2a8a5a' });
  const snacka = () => A(['.....p.', '...pPp.', '.pPwPp.', 'pwwPpP.', 'kkwpPp.', '.kwPp..'], { p: '#e89ab8', P: '#c06a98', w: '#ffe4ec', k: '#6a2a50' });
  const mussla = () => A(['..w.w..', '.wpwpw.', 'wpwpwpw', '.kkokk.', 'wwwwwww', '.ppppp.'], { w: '#f4d8ec', p: '#c894c0', k: '#4a2048', o: '#ffffff' });
  const bubblor = () => PX.spr(PX.ascii(['...bb.', '..b..b', '..b..b', 'b..bb.', '......', '.bb...', '.bb...'], { b: '#d8fffa' }), { sh: 0 });
  const hus = (h, c, d) => { const p = new PX.Pix(12, h + 7); for (let j = 0; j < 5; j++) p.rect(5 - j, 1 + j, 2 + j * 2, 1, j ? '#4a6a88' : '#8ab8c8'); p.rect(1, 6, 10, h, c); p.rect(8, 6, 3, h, d); for (let y = 8; y < h + 3; y += 4) for (const x of [3, 6]) p.rect(x, y, 1, 2, y === 8 && x === 6 ? '#ffe08a' : '#163048'); p.outline(O); return PX.spr(p, { sh: 6 }); };
  // Ett litet vrak på sned: skrov, en bruten mast och ett trasigt segel.
  const vrak = () => A(['.......m......', '....mmmmmm....', '.....s.mss....', '.....ssms...tt', '.......m...ttT', 'l......m..tTTT', 'tll..llllltTkT', '.tttttttttttT.', '..tTkkTTkkTT..', '...TTTTTTTT...'], { m: '#7a5a48', s: '#c8d4bc', t: '#a8704a', T: '#6a4234', l: '#e0b080', k: '#0c1a30' });
  // Landmärket: fyren på en klippa, med lampan tänd och ljus åt båda håll.
  const fyr = () => { const p = new PX.Pix(31, 47), R = (x, y, w, h, c) => p.rect(x, y, w, h, c); for (let y = 13; y < 40; y++) { const w = 4 + Math.round((y - 13) * 0.13), r = Math.floor((y - 13) / 5.4) % 2 === 0; R(15 - w, y, w * 2 + 1, 1, r ? '#e0503e' : '#f8f0e4'); R(15 + Math.round(w * 0.4), y, w - Math.round(w * 0.4) + 1, 1, r ? '#9a2c38' : '#b8bcd0'); p.set(15 - w, y, r ? '#ff8a6a' : '#ffffff'); } R(13, 34, 4, 6, '#3a2438'); R(13, 22, 2, 3, '#1c2c48'); R(9, 11, 13, 2, '#3c4c68'); R(9, 10, 13, 1, '#8aa0c0'); R(11, 4, 9, 6, '#ffe88a'); R(13, 5, 5, 4, '#ffffff'); R(11, 4, 1, 6, '#3c4c68'); R(19, 4, 1, 6, '#3c4c68'); R(10, 3, 11, 1, '#9a2c38'); R(12, 2, 7, 1, '#e0503e'); R(14, 1, 3, 1, '#e0503e'); p.disc(8, 42, 7, 4, ['#3a5068', '#5a7a90', '#8ab0ba'], 0.3); p.disc(22, 42, 8, 4.4, ['#3a5068', '#5a7a90', '#8ab0ba'], 0.3); R(5, 39, 1, 3, '#ff7a9a'); R(4, 38, 1, 2, '#ff7a9a'); R(6, 38, 1, 2, '#ff7a9a'); p.outline(O); for (let i = 0; i < 7; i++) { R(7 - i, 6 - (i >> 2), 1, 3 + (i >> 1), i % 2 ? '#ffe88a' : '#fff6c8'); R(22 + i, 6 - (i >> 2), 1, 3 + (i >> 1), i % 2 ? '#ffe88a' : '#fff6c8'); } return PX.spr(p, { sh: 12 }); };
  window.BIOMES.sjunk = {
    liq: ['#0a1e4a', '#10326a', '#1a4c8a'], foam: '#7ae8e0', glint: '#a8fff0', under: '#06122e', shore: ['#5ab8b4', '#3c9a9e'],
    ground: ['#1e6a7c', '#247a8a', '#2e8c98', '#3aa0a4'], high: ['#2a5a80', '#346c92', '#4080a4', '#549ab8'], cliff: ['#24486e', '#122848'],
    path: ['#f0dca8', '#dcc08a'], pathEdge: '#123a50', speck: ['#8af0dc', '#ffb0c0', '#f0dca8', '#1a5668'], speckRate: 0.014, wet: 0.24, mtn: 1.2, particle: 'sparkle',
    deco: [{ s: 'korall', p: 0.13, cl: 1 }, { s: 'tang', p: 0.12, cl: 1 }, { s: 'hus', p: 0.05, cl: 1 }, { s: 'snacka', p: 0.03 }, { s: 'bubblor', p: 0.035 }, { s: 'vrak', p: 0.012 }, { s: 'rock', p: 0.03 }, { s: 'tang', p: 0.12, shore: true }],
    sprites(mini) {
      const st = ['#24486e', '#4a7e9c', '#8ac8d0'], m = { l: '#6ab4c4', m: '#3f7ea0', d: '#24507c', o: O, sl: '#c8fff0', sd: '#6ad0c8' };
      return {
        korall: mini ? [solfj('#ff7a9a', '#ffc0c8'), solfj('#ffb03e', '#ffe08a')] : [korall('#ff6a8a', '#ffc0c8', '#b03a68'), korall('#ff9a3e', '#ffe08a', '#b85a2a'), solfj('#ff7ab0', '#ffd0e4'), solfj('#ffc84a', '#fff0a8'), ror('#b07aff', '#e4d0ff', '#6a40b0'), ror('#ff7a5a', '#ffc8a8', '#a83a3a')],
        tang: mini ? [tang(0)] : [tang(0), tang(1)], hus: [hus(mini ? 5 : 10, '#7ab0b4', '#4a7e90'), hus(mini ? 6 : 14, '#8a9ab8', '#566a90')], snacka: [snacka(), mussla()], bubblor: [bubblor()], vrak: [vrak()],
        rock: [PX.rock(st, O, mini ? 2 : 3), PX.rock(st, O, mini ? 2 : 4)], mountain: mini ? [PX.mountain(m, 15, 10, 2, 31, 3)] : [60, 61, 62].map((s, i) => PX.mountain(m, 34 + i * 5, 22 + i * 4, 4, s, 3)), landmark: fyr(),
      };
    },
  };
})();
