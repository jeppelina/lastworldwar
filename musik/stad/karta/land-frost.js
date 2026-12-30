// Frostriket på kartan: blåvit snö, granar, isblock med noter i, timmerstugor och snögubbar. Landmärket är berget med den
// svarta isorgeln på toppen. Samma format som landskap.js. Vägen är mörkt upptrampad jord, så att den syns mot snön.
(function () {
  'use strict';
  const PX = window.PX, O = '#1c2450';
  const A = (rows, pal, o) => PX.spr(PX.ascii(rows, pal, true).outline(O), o);
  const block = (n) => A(['.wwwwwwl', 'wbbbbbbd', 'wbbnnnbd', 'wbbnbnbd', 'wbbnbbbd', 'wbnnbbbd', 'wbnnbbbd', 'lddddddd'], { w: '#f0fcff', l: '#b8ecff', b: '#3c74bc', d: '#2a4c90', n });
  const block1 = (n) => A(['wwwwl', 'wbnnd', 'wbnbd', 'wnnbd', 'ldddd'], { w: '#f0fcff', l: '#b8ecff', b: '#3c74bc', d: '#2a4c90', n });
  const gubbe = () => A(['..kkk..', '..kkk..', '.kkkkk.', '..wkw..', '.oowWs.', '..rrr..', '.wwwrW.', 'wwkwwWs', 'wwwwWWs', '.wWWss.'], { k: '#2a2440', w: '#ffffff', W: '#dce8fa', s: '#a4b8e0', o: '#ff8a2e', r: '#d8403a' });
  const gubbe1 = () => A(['.kk.', '.ww.', 'orrs', 'wwWs', '.Ws.'], { k: '#2a2440', w: '#ffffff', W: '#dce8fa', s: '#a4b8e0', o: '#ff8a2e', r: '#d8403a' });
  const stuga = (v, d) => A(['.........cc..', '.....ww..cc..', '...wwwwwwcC..', '.wwwwwwwwwwS.', 'wwwwwwwwwwwSS', '.tvvvvvvvvdt.', '.vvyyvkkvyyd.', '.vvyyvkkvyyd.', '.vvvvvkkvvvd.', '.wwwwvkkvwwS.'], { w: '#ffffff', S: '#b4c8ec', c: '#7a7c98', C: '#565878', t: '#4a2a28', v, d, y: '#ffd35a', k: '#3a2030' }, { emit: { x: 4, y: -11, kind: 'smoke' } });
  const stuga1 = (v) => A(['..ww...', '.wwwwS.', 'wwwwwSS', '.vyvkv.', '.vvvkv.'], { w: '#ffffff', S: '#b4c8ec', v, y: '#ffd35a', k: '#3a2030' });
  const driva = () => PX.spr(PX.ascii(['...wwww....', '.wwwwwwwww.', 'sssssssssss'], { w: '#ffffff', s: '#a8c0e6' }), { sh: 0 });
  const flak = (w) => { const p = new PX.Pix(w + 2, 5); p.disc(w / 2 + 1, 2, w / 2, 1.6, ['#c4dcf4', '#ffffff'], 0); for (let x = 0; x < w + 2; x++) if (p.get(x, 3) && !p.get(x, 4)) p.set(x, 4, '#6a9ad4'); return PX.spr(p, { sh: 0 }); };
  // Landmärket: ett brant berg, en trappa upp, och på toppen en krona av svarta orgelpipor som lyser i mynningarna.
  const berg = () => {
    const p = new PX.Pix(35, 47), R = (x, y, w, h, c) => p.rect(x, y, w, h, c), P = { l: '#8ea6d4', m: '#7088bc', d: '#46588e', o: O, sl: '#ffffff', sd: '#b4c8ee' }; PX.peak(p, 17, 45, 33, 32, P, 17, PX.rng(12)); PX.peak(p, 7, 45, 14, 13, P, 4, PX.rng(5));
    for (let i = 0; i < 12; i++) { const x = 17 + Math.round(Math.sin(i * 0.9) * 3), y = 43 - i * 2; R(x - 1, y, 4 - (i >> 2), 1, '#ffe0a0'); R(x - 1, y + 1, 4 - (i >> 2), 1, '#38406e'); }
    [[7, 9], [10, 6], [13, 3], [16, 1], [19, 3], [22, 6], [25, 9]].forEach(([x, y], i) => { R(x, y, 3, 20 - y, '#23243e'); R(x, y, 1, 20 - y, '#8a98c4'); R(x, y, 3, 1, '#5ad8ff'); if (i % 2) p.set(x + 1, y + 5, '#a8f0ff'); }); R(6, 18, 23, 4, '#1a1a30'); R(6, 18, 23, 1, '#8a98c4'); for (let i = 0; i < 7; i++) R(9 + i * 3, 20, 2, 1, '#c8f4ff');
    p.outline('#0e1230'); return PX.spr(p, { sh: 14, emit: { x: 0, y: -45, kind: 'smoke' } });
  };
  window.BIOMES.frost = {
    liq: ['#24508e', '#3a78bc', '#66a8de'], foam: '#ffffff', glint: '#b8f0ff', under: '#1a3468', shore: ['#c0d8f0', '#a2bee4'], ground: ['#a4bce2', '#b8cdec', '#ccdcf4', '#e0eafa'],
    high: ['#bccdee', '#d0ddf6', '#e4ecfb', '#f8fbff'], cliff: ['#7a94cc', '#465c9c'], path: ['#8a5e58', '#724a4c'], pathEdge: '#33244a', speck: ['#ffffff', '#8ab4ec', '#5ad8ff'], speckRate: 0.012, wet: 0.24, mtn: 1.5, particle: 'snow',
    deco: [{ s: 'flak', p: 0.1, on: 'liq' }, { s: 'gran', p: 0.42, cl: 1 }, { s: 'block', p: 0.035 }, { s: 'tagg', p: 0.08, cl: -1 }, { s: 'driva', p: 0.04 }, { s: 'gran', p: 0.04 }, { s: 'stuga', p: 0.016 }, { s: 'gubbe', p: 0.016 }],
    sprites(mini) {
      const g = { l: '#3a7c86', m: '#2a5e72', d: '#1c425c', dd: '#12304a', trunk: '#5a3a30', o: O, snowL: '#ffffff', snowD: '#c0d2f2' }, i = { l: '#a8e4ff', hi: '#ffffff', d: '#4a8cdc', o: O }, m = { l: '#8ea6d4', m: '#7088bc', d: '#46588e', o: O, sl: '#ffffff', sd: '#b4c8ee' }, N = ['#ffd84a', '#6af4ff', '#ff7ab4'];
      return {
        gran: (mini ? [7, 8] : [13, 16, 19]).map((h) => PX.pine(g, h, true)), block: N.map((n) => (mini ? block1(n) : block(n))), tagg: mini ? [PX.iceSpike(i, 4, 7, 3)] : [PX.iceSpike(i, 7, 14, 1), PX.iceSpike(i, 9, 18, 4)], driva: [driva()], flak: [flak(mini ? 4 : 8), flak(mini ? 3 : 5)],
        stuga: mini ? [stuga1('#b8483c'), stuga1('#9a6a40')] : [stuga('#b8483c', '#803038'), stuga('#a07044', '#6e4838')], gubbe: [mini ? gubbe1() : gubbe()], mountain: mini ? [61, 62].map((s) => PX.mountain(m, 16, 12, 5, s, 2)) : [70, 71, 72].map((s, j) => PX.mountain(m, 38 + j * 6, 27 + j * 4, 11 + j, s, 3)), landmark: berg(),
      };
    },
  };
})();
