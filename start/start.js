// Den gemensamma startsidan: barnet väljer vem som spelar och går sedan in genom en av två dörrar. Bakom dörrarna står barnets
// egen hjälte, i den värld där barnet är nu. Spelen får veta vem det är genom ?p=1 till 3 i adressen.
import * as D from './gemensam.js';
import { Sharp } from '../sharp.js';
import { G, ramp } from '../pixel.js';
import { W, H } from '../hero.js';
import { BY_ID } from '../catalog.js';
import { nodes } from '../balance.js';
import { drawBackdrop } from '../backdrops.js';
import * as SK from '../skills.js';
import * as SFX from '../skillfx.js';

// Publicerat ligger musikspelet bredvid startsidan. I förrådet ligger det bland prototyperna.
const MUSIK = new URL(location.pathname.includes('/game/start/') ? '../../prototypes/musik/stad/' : '../musik/stad/', location.href).href;
const $ = (s) => document.querySelector(s), STONE = ramp('#7c84a6'), KW = 170, KH = 104, GY = 90, BIOM = ['forest', 'desert', 'swamp', 'ice', 'volcano', 'cloud', 'cloud'];
let vald = D.vald(), kort = null, rutor = [], ritaE = null, ritaM = null;

// ---------- Det engelska spelets hjälte ----------
function engelsk(i) {
  const s = D.spelare(i), st = D.sync.stateFor(D.PID[i]), evs = D.sync.eventsFor(D.PID[i]), sk = SK.foldSkills(evs, SK.TOTAL), lk = SK.looks(sk), varldar = Object.keys(nodes.rec);
  return { ...s, niva: st.level, gear: Object.fromEntries(Object.entries(st.eq).filter(([, id]) => BY_ID[id]).map(([k, id]) => [k, BY_ID[id]])), lk: lk.any ? lk : null, varld: Math.max(0, ...varldar.map((v, k) => ((st.done[v] || []).some((x) => x > 0) ? k : 0))) };
}
const hjalte = (g, e, t, fx) => SFX.drawHeroWithSkills(g, e.look, e.gear, { t, blink: t % 3.7 < 0.14 }, e.lk, fx);

function dorrE(e) {
  const [bak, fram] = document.querySelectorAll('.engelska canvas'), b = new G(KW, KH), g = new Sharp(KW, KH, 3), fx = SFX.newFxState(); bak.width = KW; bak.height = KH; fram.width = KW * 3; fram.height = KH * 3;
  drawBackdrop(b, BIOM[e.varld] || 'forest', KW, KH, GY, 3 + e.varld * 100); b.paint(bak.getContext('2d'));
  return (t) => { g.clear(); g.push(KW * 0.5 - 38.5 * 1.12, GY - 64 * 1.12, 0, 1.12); hjalte(g, e, t, fx); g.pop(); g.paint(fram.getContext('2d')); };
}
function dorrM(e) {
  const d = $('.musik'), oppen = D.musikOppen(); d.classList.toggle('last', !oppen); d.querySelector('.hanglas').hidden = oppen; if (!kort) return null;
  const l = kort.lage(D.sync, vald, e.look); d.querySelector('em').textContent = `Nivå ${l.niva}`; const [bak, fram] = d.querySelectorAll('canvas');
  return kort.scen(bak, fram, KW, KH, l, { x: KW * 0.44, k: 1.12, gy: GY });
}

// ---------- Sidan ----------
function rita() {
  const alla = [0, 1, 2].map(engelsk), box = $('#barn'); box.innerHTML = ''; rutor = [];
  alla.forEach((e, i) => {
    const b = document.createElement('button'), c = document.createElement('canvas'); c.width = W * 3; c.height = H * 3; b.append(c, e.namn || `Spelare ${i + 1}`); b.classList.toggle('on', i === vald); b.setAttribute('aria-pressed', i === vald);
    b.onclick = () => { vald = i; D.valj(i); rita(); }; box.append(b); rutor.push({ e, c: c.getContext('2d'), g: new Sharp(W, H, 3), fx: SFX.newFxState() });
  });
  $('.engelska em').textContent = `Nivå ${alla[vald].niva}`; ritaE = dorrE(alla[vald]); ritaM = dorrM(alla[vald]); tick();
}
function tick() {
  if (document.hidden || !$('#hem').classList.contains('on')) return; const t = performance.now() / 1000;
  for (const r of rutor) { r.g.clear(); r.g.begin(); r.g.ell(38.5, 65.5, 23, 5.6, STONE, true); r.g.end(); hjalte(r.g, r.e, t, r.fx); r.g.paint(r.c); }
  if (ritaE) ritaE(t); if (ritaM) ritaM(t);
}
const moln = () => { $('#cloud').className = D.molnfarg(); };
const visa = (id) => document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
const ga = (url) => { D.valj(vald); D.sync.push(); location.href = `${url}?p=${vald + 1}`; };

$('.engelska').onclick = () => ga('../');
$('.musik').onclick = () => { if (D.musikOppen()) return ga(MUSIK); $('#las').hidden = false; $('#las .msg').textContent = ''; $('#las-in').value = ''; $('#las-in').focus(); };
$('#las .alt').onclick = () => { $('#las').hidden = true; };
$('#las form').onsubmit = (e) => { e.preventDefault(); if (D.lasUpp($('#las-in').value)) return ga(MUSIK); $('#las .msg').textContent = 'Fel lösenord.'; const f = $('#las form'); f.classList.remove('fel'); void f.offsetWidth; f.classList.add('fel'); };
$('#cloud').onclick = () => { visa('parent'); D.foraldrar($('#parent-box'), rita); };
$('#parent-back').onclick = () => { visa('hem'); rita(); };
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });          // tillbaka från ett spel: hämta det som har hänt där

await D.borja(); rita(); moln(); setInterval(tick, 80); D.vakta();
D.sync.subscribe((c) => { moln(); if (c.reason === 'remote') rita(); });
import(MUSIK + 'kort.js').then((m) => { kort = m; rita(); }).catch((e) => console.error('musikspelets bild', e));
