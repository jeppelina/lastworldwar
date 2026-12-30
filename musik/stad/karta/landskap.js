// Landskapen för musikspelets karta, i samma format som game/map/biomes.js: palett, terräng och dekor. Dekoren är hus i
// stället för träd. Här ligger också butiksståndets bild. Laddas efter det engelska spelets biomes.js, som inte ändras.
(function () {
  'use strict';
  const PX = window.PX, O = '#15131f', hash = PX.hash2;
  // Ett hus sett framifrån: vägg, skuggsida, fönster och tak. roof: 'flat', 'tank', 'antenna', 'ruin', 'gavel'
  function house(w, h, wall, side, lit, roof, seed) {
    const top = 9, p = new PX.Pix(w + 4, h + top + 2), x0 = 2, y0 = top, sw = Math.max(2, Math.round(w * 0.28)), hi = PX.mix(wall, '#ffffff', 0.25), dk = PX.mix(side, '#000018', 0.45);
    p.rect(x0, y0, w, h, wall); p.rect(x0 + w - sw, y0, sw, h, side); p.rect(x0, y0, w, 1, hi); p.rect(x0, y0, 1, h, hi);
    for (let y = y0 + 3; y < y0 + h - 3; y += 4) for (let x = x0 + 2; x < x0 + w - 1; x += 3) { const q = hash(x, y, seed); if (x + 1 >= x0 + w) continue; const c = q < 0.34 ? (q < 0.1 ? '#fff6d0' : lit) : dk; p.set(x, y, c); p.set(x, y + 1, c); if (w > 13) p.set(x + 1, y, c), p.set(x + 1, y + 1, c); }
    p.rect(x0 + Math.floor(w * 0.35), y0 + h - 3, 2, 3, dk);
    if (roof === 'tank') { p.rect(x0 + 2, y0 - 6, 6, 4, '#8a6238'); p.rect(x0 + 6, y0 - 6, 2, 4, '#5e4028'); p.rect(x0 + 1, y0 - 7, 8, 1, '#4a4660'); p.rect(x0 + 3, y0 - 8, 4, 1, '#4a4660'); p.set(x0 + 2, y0 - 2, dk); p.set(x0 + 7, y0 - 2, dk); p.set(x0 + 2, y0 - 1, dk); p.set(x0 + 7, y0 - 1, dk); }
    else if (roof === 'antenna') { const ax = x0 + Math.floor(w / 2); p.rect(ax, y0 - 7, 1, 7, '#6a6580'); p.rect(ax - 2, y0 - 6, 5, 1, '#6a6580'); p.rect(ax - 1, y0 - 4, 3, 1, '#6a6580'); p.set(ax, y0 - 8, '#ff3b2e'); }
    else if (roof === 'gavel') for (let j = 0; j < 5; j++) { const hw = Math.round((j + 1) / 5 * (w / 2 + 1)); for (let x = -hw; x <= hw; x++) p.set(x0 + w / 2 + x, y0 - 5 + j, x < 1 ? '#8a4a3a' : '#5e2f2c'); }
    else if (roof === 'ruin') for (let x = 0; x < w; x++) { const d = Math.round(hash(x >> 1, 3, seed) * 5 + (x > w / 2 ? (x - w / 2) * 0.7 : 0)); for (let j = 0; j < d; j++) p.d[(y0 + j) * p.w + x0 + x] = null; if (d < h) p.set(x0 + x, y0 + d, hi); }
    else p.rect(x0 - 1, y0 - 1, w + 2, 2, side);
    p.outline(O); return PX.spr(p, { sh: w * 0.55 });
  }
  const W = [['#8a5a50', '#5e3a3e'], ['#6a6a86', '#464660'], ['#7a6a5a', '#524640'], ['#5a6a7c', '#3c485c'], ['#7c5670', '#523a52']];
  const A = (rows, pal) => PX.spr(PX.ascii(rows, pal, true).outline(O));
  const lamp = () => A(['.kkkk.', 'k..yy.', 'k.....', 'k.....', 'k.....', 'k.....', 'k.....', 'k.....', 'kk....'], { k: '#8088a0', y: '#fff0a0' });
  const car = (c, d) => A(['...cccc...', '..cgcgcc..', '.ccccccccc', 'cccrccccdd', '.kk...kk..'], { c, d, g: '#9ad4e0', r: '#a8522c', k: '#2a2838' });
  const barrel = () => A(['rrr', 'RrD', 'rrD', 'RrD', 'rrD'], { r: '#b5622e', R: '#d88a50', D: '#7a3a22' });
  const bags = () => A(['..b....', '.bBb.b.', 'bBbbbBb', 'bbbbbbb'], { b: '#3e3a54', B: '#6a6488' });
  const dead = () => A(['.T..T..', 'T.TT..T', '.TT.TT.', '..TTT..', '...T...', '...T...', '...T...'], { T: '#5a4a52' });
  const pipe = () => A(['ggggg.', 'gGGGgg', 'gg..gG', 'gg..gG'], { g: '#7a8a80', G: '#a8b8aa' });
  // Landmärket: ett högt torn med kejsarens krona och en röd lampa.
  const tower = () => { const p = new PX.Pix(25, 42); p.rect(7, 12, 11, 28, '#5a4a70'); p.rect(14, 12, 4, 28, '#3c3050'); p.rect(7, 12, 1, 28, '#8a78a4'); p.rect(4, 26, 17, 14, '#6a4a5c'); p.rect(15, 26, 6, 14, '#462e42'); p.rect(4, 26, 17, 1, '#a07a8c'); for (let y = 15; y < 38; y += 4) for (let x = y > 25 ? 6 : 9; x < (y > 25 ? 20 : 17); x += 3) p.rect(x, y, 1, 2, hash(x, y, 4) < 0.55 ? '#ffd36a' : '#241c34'); p.rect(10, 34, 4, 6, '#15131f'); for (const [x, y] of [[6, 7], [12, 4], [18, 7]]) p.rect(x, y, 2, 12 - y, '#f2b632'); p.rect(6, 9, 14, 3, '#f2b632'); p.rect(6, 11, 14, 1, '#b97a10'); p.set(13, 2, '#ff3b2e'); p.set(12, 2, '#ff3b2e'); p.set(12, 3, '#ff8a6a'); p.outline(O); return PX.spr(p, { sh: 9, emit: { x: 6, y: -24, kind: 'smoke' } }); };

  window.BIOMES.city = {
    liq: ['#1c2f3c', '#28505a', '#3f7a68'], foam: '#9ac870', glint: '#8ae0a0', under: '#14202c',
    shore: ['#8a8a94', '#74747f'], ground: ['#3f3f50', '#4a4a5c', '#565668', '#646476'],
    high: ['#5a5266', '#6a6074', '#7a7084', '#8c8296'], cliff: ['#8a5a4a', '#52343a'],
    path: ['#b0a898', '#968e80'], pathEdge: '#22202e',
    speck: ['#c8b888', '#8a8a9a', '#a8522c', '#e8d060'], speckRate: 0.012, wet: 0.2, mtn: 2.6, particle: 'ember',
    deco: [{ s: 'house', p: 0.62, cl: 1 }, { s: 'low', p: 0.34, cl: 1 }, { s: 'lamp', p: 0.05 }, { s: 'car', p: 0.05 }, { s: 'bags', p: 0.04 }, { s: 'barrel', p: 0.03 }, { s: 'low', p: 0.07 }, { s: 'pipe', p: 0.2, shore: true }, { s: 'dead', p: 0.02 }],
    sprites(mini) {
      const roofs = ['flat', 'tank', 'antenna', 'ruin', 'flat'], lit = '#ffd36a';
      return {
        house: Array.from({ length: mini ? 4 : 8 }, (_, i) => house(mini ? 6 + i % 3 : 10 + (i * 3) % 7, mini ? 8 + i * 2 : 16 + (i * 5) % 13, ...W[i % 5], lit, mini ? 'flat' : roofs[i % 5], i + 1)),
        low: Array.from({ length: mini ? 2 : 4 }, (_, i) => house(mini ? 7 : 12 + i * 2, mini ? 5 : 9 + (i % 2) * 2, ...W[(i + 2) % 5], lit, mini ? 'flat' : i % 2 ? 'gavel' : 'ruin', i + 20)),
        lamp: [lamp()], car: [car('#4a6a9a', '#34486e'), car('#c8962a', '#8a641c'), car('#a83a34', '#702428')], bags: [bags()], barrel: [barrel()], dead: [dead()], pipe: [pipe()],
        mountain: mini ? [house(9, 17, ...W[1], lit, 'antenna', 31), house(10, 15, ...W[4], lit, 'flat', 32)] : [house(18, 34, ...W[1], lit, 'antenna', 41), house(22, 29, ...W[0], lit, 'tank', 42), house(20, 38, ...W[4], lit, 'ruin', 43), house(17, 31, ...W[3], lit, 'flat', 44)],
        landmark: tower(),
      };
    },
  };
  // Motoröknen: sand, klippor och skrot. Däcktravar, bilvrak, oljepumpar och ben i stället för palmer.
  const sten = ['#a8603c', '#cc8450', '#eab070'], kant = '#4a2418';
  const tyres = () => A(['..kk..', '.kKKk.', 'kkkkkk', '.kKKk.', 'kkkkkk', '.kKKk.'], { k: '#2a2838', K: '#5c5870' });
  const tyre1 = () => A(['.kkk.', 'kKgKk', 'kgbgk', 'kKgKk', '.kkk.'], { k: '#2a2838', K: '#5c5870', g: '#8a90a4', b: '#e0a45c' });
  const pump = () => A(['.p......rr', 'ppppppppRr', '.p..kk.ppp', '.p..kk....', '.k.k..k...', '.k.k..k...', '.kkkkkkk..'], { p: '#c8742e', k: '#4a4256', r: '#ff5a3a', R: '#8a4a22' });
  const sign = () => A(['wwwwww.', 'wrrrwww', 'wwwwww.', '..t....', '..t....', '..t....'], { w: '#c9965a', r: '#5e3a20', t: '#7a5030' });
  const cact = () => A(['..g....', '..g..g.', 'g.g..g.', 'gGg..g.', '.gGGGg.', '..Gg...', '..Gg...', '..Gg...'], { g: '#5cb04a', G: '#2e7a3a' });
  const rib = () => A(['.w..w..w.', 'w..w..w..', 'w..w..w..', '.w..w..w.'], { w: '#fff0d0' });
  const duna = () => PX.spr(PX.ascii(['..lllll..', '.l.....d.', 'l.......d'], { l: '#ffe2a4', d: '#b87a40' }), { sh: 0 });
  // Landmärket: Dunderbussen på en kulle, med rök ur avgasrören.
  const buss = () => { const p = new PX.Pix(36, 27), R = (x, y, w, h, c) => p.rect(x, y, w, h, c); for (let i = 0; i < 4; i++) { R(14 + i * 5, 1, 3, 6, '#c3d0de'); R(16 + i * 5, 1, 1, 6, '#8088a0'); R(13 + i * 5, 1, 5, 1, '#5a6080'); } R(4, 7, 30, 14, '#c0452e'); R(4, 7, 30, 2, '#e8805a'); R(4, 17, 30, 4, '#7c2c26'); R(4, 9, 8, 4, '#241c34'); R(5, 10, 2, 2, '#ff5a3a'); R(9, 10, 2, 2, '#ff5a3a'); R(2, 14, 10, 5, '#15131f'); for (let i = 0; i < 5; i++) { p.set(2 + i * 2, 14, '#fff6e0'); p.set(3 + i * 2, 18, '#fff6e0'); } R(1, 19, 12, 2, '#8088a0'); for (const [x, r] of [[18, 3.6], [27, 3.2]]) { p.disc(x, 14, r, r, ['#8088a0', '#f4ead0'], 0); p.disc(x, 14, 1.2, 1.2, ['#e0a02a', '#ffd36a'], 0); } for (const x of [8, 21, 29]) { p.disc(x, 22, 3.4, 3.4, ['#2a2838', '#5c5870'], 0); p.set(x, 22, '#c3d0de'); } p.outline(O); return PX.spr(p, { sh: 14, emit: { x: 4, y: -26, kind: 'smoke' } }); };
  window.BIOMES.scrap = Object.assign({}, window.BIOMES.desert, {
    liq: ['#2c2440', '#3e3050', '#5c4460'], foam: '#c88a6a', glint: '#e8a878', under: '#1c1630', shore: ['#e8c088', '#d4a468'],
    ground: ['#b8703c', '#cc8448', '#dc9a58', '#ecb470'], high: ['#a4502e', '#b8623a', '#cc7848', '#e09460'], cliff: ['#8a3e2c', '#54242a'],
    path: ['#6a5a68', '#5a4c5c'], pathEdge: '#38283a', speck: ['#8a4e2c', '#ffe0a0', '#5c5870'], speckRate: 0.01, wet: 0.12, mtn: 1, particle: 'sand',
    deco: [{ s: 'tyres', p: 0.05, cl: 1 }, { s: 'wreck', p: 0.06, cl: 1 }, { s: 'duna', p: 0.05 }, { s: 'cact', p: 0.03 }, { s: 'rock', p: 0.035 }, { s: 'pump', p: 0.018 }, { s: 'rib', p: 0.016 }, { s: 'tyre1', p: 0.016 }, { s: 'sign', p: 0.008 }, { s: 'barrel', p: 0.012 }],
    sprites(mini) { const mt = { l: '#e08a54', m: '#b85e3a', d: '#7c3430', o: '#3a1820', sl: '#ffc890', sd: '#b85e3a' }; return { tyres: [mini ? tyre1() : tyres()], tyre1: [tyre1()], wreck: [car('#4a7a9a', '#34546e'), car('#c0452e', '#7c2c26'), car('#c8962a', '#8a641c')], pump: [pump()], cact: [cact()], rib: [rib()], sign: [sign()], barrel: [barrel()], duna: [duna()], rock: [PX.rock(sten, kant, mini ? 2 : 3), PX.rock(sten, kant, mini ? 2 : 4)], mountain: mini ? [PX.mountain(mt, 16, 10, 0, 31, 3), PX.mountain(mt, 14, 9, 0, 33, 3)] : [40, 41, 42].map((s, i) => PX.mountain(mt, 38 + i * 6, 23 + i * 3, 0, s, 4)), landmark: buss() }; },
  });
  // Bunkern är bara antydd: grågrönt berg med en rund stålport, som väntar på att byggas.
  window.BIOMES.bunker = {
    liq: ['#1c2a24', '#2a4034', '#4a6a44'], foam: '#8ab060', glint: '#c8f080', under: '#121c18', shore: ['#8c9484', '#747c6e'], ground: ['#4c5a4c', '#5a6a58', '#6a7a64', '#7c8c74'],
    high: ['#5c6660', '#6c7870', '#808c82', '#98a498'], cliff: ['#4a5450', '#2a3230'], path: ['#b0b4a4', '#949888'], pathEdge: '#222a26', speck: ['#c8f080', '#a8522c'], speckRate: 0.008, wet: 0.2, mtn: 1, particle: 'sparkle',
    deco: [{ s: 'rock', p: 0.08 }, { s: 'pipe', p: 0.04 }, { s: 'barrel', p: 0.03 }, { s: 'dead', p: 0.03 }],
    sprites(mini) { const st = ['#4a5450', '#74827a', '#a4b2a4'], m = { l: '#98a498', m: '#6c7870', d: '#424c48', o: O, sl: '#c4d0c0', sd: '#98a498' }, p = new PX.Pix(27, 25); p.disc(13, 13, 12, 11, ['#424c48', '#6c7870', '#98a498'], 0); p.rect(1, 18, 25, 6, '#5a6660'); p.disc(13, 14, 8, 8, ['#5a6478', '#8c98ac', '#c3d0de'], 0); p.disc(13, 14, 4, 4, ['#3a4254', '#5a6478'], 0); p.rect(12, 7, 2, 14, '#c3d0de'); p.rect(6, 13, 14, 2, '#c3d0de'); p.rect(12, 13, 2, 2, '#ffb52e'); p.outline(O); return { rock: [PX.rock(st, O, mini ? 2 : 3), PX.rock(st, O, mini ? 2 : 4)], pipe: [pipe()], barrel: [barrel()], dead: [dead()], mountain: [PX.mountain(m, mini ? 14 : 36, mini ? 9 : 22, 0, 5, 2)], landmark: PX.spr(p, { sh: 9 }) }; },
  };
  // Neonnätet: mörk mark med lysande rutor, hus med neonkanter, kuber och kablar. Landmärket är Pulsen.
  const nhus = (w, h, kant, s) => { const p = new PX.Pix(w + 2, h + 2); p.rect(1, 1, w, h, '#14124a'); p.rect(w - 2, 1, 3, h, '#0a0c30'); p.rect(1, 1, w, 1, kant); p.rect(1, 1, 1, h, kant); for (let y = 4; y < h - 1; y += 3) for (let x = 3; x < w - 1; x += 3) if (hash(x, y, s) < 0.45) p.rect(x, y, 2, 1, kant); p.outline(O); return PX.spr(p, { sh: Math.round(w * 0.45) }); };
  const nkub = (a, b) => A(['.aaaa', 'aaaab', 'bbbab', 'bbbab', 'bbbb.'], { a, b });
  const npalm = () => A(['c..g..c', '.c.g.c.', 'g.cgc.g', '.ggggg.', '...m...', '...m...'], { c: '#4ff0ff', g: '#a8ff3e', m: '#4a4a8a' });
  const npuls = () => { const p = new PX.Pix(31, 34), Q = (x, y, w, h, c) => p.rect(x, y, w, h, c); for (const x of [8, 13, 18, 22]) { p.set(x, 1, '#ff4fc0'); Q(x - 1, 2, 3, 3, '#ffb52e'); } Q(5, 5, 21, 26, '#1c2040'); Q(5, 5, 21, 1, '#4ff0ff'); Q(23, 6, 3, 25, '#101228'); Q(7, 7, 16, 10, '#08081a'); Q(8, 9, 5, 3, '#4ff0ff'); Q(16, 9, 5, 3, '#4ff0ff'); p.set(9, 10, '#ffffff'); p.set(17, 10, '#ffffff'); for (let i = 0; i < 7; i++) Q(8 + i * 2, 14, 1, 1 + i % 2, '#ff4fc0'); const F = ['#4ff0ff', '#2a3050', '#ff4fc0', '#2a3050', '#ffb52e', '#a8ff3e']; for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) Q(7 + i * 3, 19 + r * 5, 2, 4, F[(i + r * 2) % 6]); Q(0, 17, 4, 6, '#2a3050'); Q(27, 17, 4, 6, '#2a3050'); Q(1, 19, 2, 2, '#ff4fc0'); Q(28, 19, 2, 2, '#ff4fc0'); p.outline(O); return PX.spr(p, { sh: 12 }); };
  window.BIOMES.neon = {
    liq: ['#0a0830', '#141050', '#241a78'], foam: '#4ff0ff', glint: '#ff4fc0', under: '#050418', shore: ['#3a3a8a', '#2c2c70'], ground: ['#141440', '#1a1a4e', '#20205c', '#28286c'],
    high: ['#241a5a', '#2e2270', '#3a2c86', '#48389c'], cliff: ['#4a2a90', '#1c1450'], path: ['#4ac8e0', '#2f98b8'], pathEdge: '#0a0828', speck: ['#4ff0ff', '#ff4fc0', '#ffd84a', '#3a3a9a'], speckRate: 0.03, wet: 0.2, mtn: 2.2, particle: 'sparkle',
    deco: [{ s: 'house', p: 0.5, cl: 1 }, { s: 'low', p: 0.26, cl: 1 }, { s: 'kub', p: 0.05 }, { s: 'palm', p: 0.03 }],
    sprites(mini) { const K = ['#4ff0ff', '#ff4fc0', '#a86bff', '#ffd84a']; return { house: Array.from({ length: mini ? 4 : 8 }, (_, i) => nhus(mini ? 5 + i % 3 : 9 + (i * 3) % 7, mini ? 7 + i * 2 : 14 + (i * 5) % 14, K[i % 4], i + 1)), low: Array.from({ length: 4 }, (_, i) => nhus(mini ? 6 : 10 + i * 2, mini ? 5 : 8 + i % 2 * 3, K[(i + 1) % 4], i + 20)), kub: [nkub('#8af4ff', '#2a90b0'), nkub('#ff9adf', '#a02a80'), nkub('#d8ff9a', '#5a9a2a')], palm: [npalm()], mountain: mini ? [nhus(9, 17, K[0], 31), nhus(10, 14, K[1], 32)] : [nhus(18, 36, K[0], 41), nhus(22, 30, K[1], 42), nhus(16, 40, K[2], 43)], landmark: npuls() }; },
  };
  // Stormtornet: grå klippor och moln långt ovanför marken, master och paraboler. Landmärket är radiotornet med kejsarens krona.
  const smast = () => A(['...r...', '...w...', '..rrr..', '..w.w..', '..rrr..', '.w.r.w.', '.rrrrr.', '.w.r.w.', 'rr...rr'], { r: '#d8503a', w: '#f0f0f8' });
  const spar = () => A(['.www...', 'wWWWw..', 'wWkWw..', 'wWWkw..', '.www...', '..s....', '.sss...'], { w: '#f0f4ff', W: '#a8b4d8', k: '#c0392e', s: '#5a657c' });
  const smoln = (n) => PX.spr(PX.ascii(n ? ['...www....', '.wwwwwww..', 'wwwwwwwwww', '.ssssssss.'] : ['..www..', 'wwwwwww', '.sssss.'], { w: '#f4f8ff', s: '#a8b8dc' }), { sh: 0 });
  const strafo = () => A(['.o..o.', '.o..o.', 'gggggG', 'ggyggG', 'gyyggG', 'ggyggG'], { o: '#c8743a', g: '#7a86a0', G: '#4a5468', y: '#ffe04a' });
  const storn = () => { const p = new PX.Pix(29, 46), r = '#d8503a', w = '#f0f0f8', d = '#8a3028'; for (let y = 10; y < 44; y++) { const h = 1 + (y - 10) * 0.32; p.set(Math.round(14 - h), y, y % 8 < 4 ? r : w); p.set(Math.round(13 - h), y, y % 8 < 4 ? d : '#a8b0c8'); p.set(Math.round(14 + h), y, y % 8 < 4 ? r : w); if (y % 6 === 0) p.rect(Math.round(14 - h), y, Math.round(h * 2), 1, r); else { const u = (y % 6) / 6, a = Math.round(14 - h + u * h * 2); p.set(a, y, '#8f9aac'); p.set(28 - a, y, '#8f9aac'); } } p.rect(8, 22, 13, 5, '#38184e'); p.rect(8, 22, 13, 1, '#8a5ab0'); for (let x = 10; x < 20; x += 3) p.rect(x, 24, 1, 2, '#ffe08a'); p.rect(9, 7, 11, 3, '#f2b632'); for (const [x, y] of [[9, 3], [14, 1], [18, 3]]) p.rect(x, y, 2, 8 - y, '#f2b632'); p.set(14, 0, '#ff3b2e'); p.set(15, 0, '#ff3b2e'); p.outline(O); return PX.spr(p, { sh: 12 }); };
  window.BIOMES.storm = {
    liq: ['#3a4a7a', '#4e6296', '#6a80b4'], foam: '#e8f0ff', glint: '#ffffff', under: '#1c2444', shore: ['#c0cce8', '#a0b0d4'], ground: ['#5c6684', '#687494', '#7682a4', '#8692b4'],
    high: ['#7a86a8', '#8c98ba', '#a0accc', '#b8c4e0'], cliff: ['#4a5478', '#2a3250'], path: ['#e0d8c8', '#c4bcb0'], pathEdge: '#2a3050', speck: ['#d8e4ff', '#ffe04a', '#4a5478'], speckRate: 0.01, wet: 0.24, mtn: 1.4, particle: 'sparkle',
    deco: [{ s: 'moln', p: 0.09 }, { s: 'mast', p: 0.06, cl: 1 }, { s: 'rock', p: 0.05 }, { s: 'parabol', p: 0.035 }, { s: 'trafo', p: 0.02 }],
    sprites(mini) { const st = ['#4a5478', '#7a88b0', '#c0cce8'], m = { l: '#a8b4d8', m: '#7280a8', d: '#445074', o: O, sl: '#ffffff', sd: '#c0cce8' }; return { moln: [smoln(0), smoln(1)], mast: [smast()], parabol: [spar()], trafo: [strafo()], rock: [PX.rock(st, O, mini ? 2 : 3), PX.rock(st, O, mini ? 2 : 4)], mountain: mini ? [PX.mountain(m, 15, 11, 3, 31, 3)] : [50, 51, 52].map((s, i) => PX.mountain(m, 34 + i * 5, 24 + i * 4, 7, s, 3)), landmark: storn() }; },
  };
  // Havet runt kontinenten på översikten: mörkt och lite giftigt i stället för blått.
  window.BIOMES.forest = Object.assign({}, window.BIOMES.forest, { liq: ['#141a38', '#1c2a4e', '#2c4a68'], foam: '#7ab0a0', glint: '#5a8ab0', under: '#0e1228' });

  // Butiksståndet: en ombyggd skåpbil med lucka, markis och en gitarr på skylten.
  const p = new PX.Pix(26, 25), R = (x, y, w, h, c) => p.rect(x, y, w, h, c);
  R(2, 9, 22, 11, '#b0432e'); R(2, 9, 22, 1, '#e07a4a'); R(2, 17, 22, 3, '#7a2a24'); R(20, 11, 4, 5, '#86c9d8'); R(5, 11, 13, 5, '#2a2046');
  R(7, 11, 1, 4, '#d8a02a'); p.disc(7, 15, 1, 1, ['#d8a02a'], 0); p.disc(11, 13, 2, 2, ['#4a6ad0', '#8ab0ff'], 0); R(14, 12, 3, 3, '#5fd08a');
  for (let y = 6; y < 9; y++) for (let x = 3; x < 20; x++) p.set(x, y, ((x - 3) >> 1) % 2 ? '#f4ead0' : '#d8433b'); for (let x = 3; x < 20; x += 4) R(x, 9, 2, 1, '#d8433b');
  R(4, 16, 15, 1, '#c9965a'); p.disc(7, 21, 2.4, 2.4, ['#1c1a28', '#4a4860'], 0); p.disc(19, 21, 2.4, 2.4, ['#1c1a28', '#4a4860'], 0); p.set(7, 21, '#c3d0de'); p.set(19, 21, '#c3d0de');
  R(8, 0, 9, 5, '#2a2046'); R(10, 1, 3, 1, '#ff4fa0'); R(12, 1, 1, 3, '#ff4fa0'); R(9, 3, 2, 1, '#ff4fa0'); R(12, 5, 1, 1, '#6a6580'); R(14, 2, 2, 2, '#4ff0ff');
  p.outline(O); const lit = PX.spr(p, { ax: 13, ay: 21 });
  const stall = { lit, dark: Object.assign({}, lit, { cv: PX.tint(lit.cv, '#14102a', 0.6) }) };
  window.MAP_STALLS = { city: stall, scrap: stall, bunker: stall, neon: stall, storm: stall, sjunk: stall, frost: stall, rot: stall, tivoli: stall, borg: stall };
})();
