// Den gemensamma startsidan: barnens hjältar står på krönet framför kejsaren, och barnet går in genom en av två dörrar. Vem som spelar
// väljs inne i spelet. En ny familj har inga spelare och skapar sin egen först. Spelens knapp för en ny spelare leder hit med ?ny=ord eller
// ?ny=musik, och då går det tillbaka till det spelet med den nya spelaren i adressen (?p=1 till 3).
import * as D from './gemensam.js';
import { buhne, kejsaren, lucka } from './scen.js';
import { BY_ID } from '../catalog.js';
import { HAIR_STYLES } from '../hero.js';
import * as SK from '../skills.js';
import * as SFX from '../skillfx.js';

// Publicerat ligger musikspelet bredvid startsidan. I förrådet ligger det bland prototyperna.
const MUSIK = new URL(location.pathname.includes('/game/start/') ? '../../prototypes/musik/stad/' : '../musik/stad/', location.href).href;
const $ = (s) => document.querySelector(s), hem = $('#hem');
const NY = { ord: '../', musik: MUSIK }[new URLSearchParams(location.search).get('ny')];
let lista = [], dorrar = [], utkast = null, scen = null;

// ---------- Hjältarna ----------
function engelsk(i) {
  const s = D.spelare(i), st = D.sync.stateFor(D.PID[i]), sk = SK.foldSkills(D.sync.eventsFor(D.PID[i]), SK.TOTAL), lk = SK.looks(sk);
  return { ...s, gear: Object.fromEntries(Object.entries(st.eq).filter(([, id]) => BY_ID[id]).map(([k, id]) => [k, BY_ID[id]])), lk: lk.any ? lk : null, fx: SFX.newFxState() };
}
const hjalte = (g, n, t) => { const e = utkast || lista[n]; if (e) SFX.drawHeroWithSkills(g, e.look, e.gear, { t: t + n * 0.7, blink: (t + n) % 3.7 < 0.14, noShadow: true }, e.lk, e.fx); };

// ---------- Sidan ----------
const matt = (s) => { dorrar = utkast ? [] : [lucka($('.engelska canvas'), 'ord', s), lucka($('.musik canvas'), 'musik', s)]; };
function rita() { lista = D.aktiva().map(engelsk); if (!lista.length && !utkast) return skapa(); scen.om(); }

// ---------- En ny spelare ----------
const HAR = ['#17171d', '#3d2817', '#6b4426', '#8a5a34', '#b5532a', '#d98a3a', '#e9c463', '#f4e6b0', '#8b8f9c', '#4a7ae0', '#c04a9a', '#3fae6a'], HUD = ['#fbe0c8', '#f3c7a2', '#e9b48c', '#d49a6a', '#b97a50', '#8a5a3a', '#6a4028'];
const HARNAMN = { short: 'Kort', quiff: 'Luggvåg', sidepart: 'Sidbena', buzz: 'Snaggat', undercut: 'Undercut', mullet: 'Hockeyfrilla', manbun: 'Knut', ponytail: 'Hästsvans', long: 'Långt', bob: 'Page', curly: 'Lockigt', mohawk: 'Tuppkam', spiky: 'Spikigt', braid: 'Fläta', bowl: 'Pottfrisyr' };      // som i musikspelet (text.js)
function skapa() {
  utkast = { look: { skin: '#f3c7a2', hair: '#6b4426', style: 'spiky' }, gear: {}, lk: null, fx: SFX.newFxState(), laser: null }; hem.classList.add('skapar'); $('#skapa').hidden = false; $('#s-namn').value = ''; $('#s-av').hidden = !D.aktiva().length; $('#s-in').hidden = D.sync.status().signedIn || !!D.aktiva().length; valen(); scen.om();
}
function valen() {
  const u = utkast, satt = (k, v) => () => { u.look = { ...u.look, [k]: v }; valen(); }, rad = (id, xs, gor) => { const box = $(id); box.innerHTML = ''; xs.forEach((x) => box.append(gor(x))); };
  const knapp = (cls, on, fn, txt = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls + (on ? ' on' : ''); b.onclick = fn; b.textContent = txt; return b; };
  const stilar = Object.keys(HAIR_STYLES), nu = stilar.indexOf(u.look.style), steg = (d) => satt('style', stilar[(nu + d + stilar.length) % stilar.length])();
  $('#s-har b').textContent = HARNAMN[u.look.style] || HAIR_STYLES[u.look.style].name; document.querySelectorAll('#s-har button').forEach((b) => { b.onclick = () => steg(+b.dataset.d); });
  for (const [id, k, xs] of [['#s-harfarg', 'hair', HAR], ['#s-hud', 'skin', HUD]]) rad(id, xs, (c) => { const b = knapp('dot', u.look[k] === c, satt(k, c)); b.style.background = c; b.setAttribute('aria-label', c); return b; });
  document.querySelectorAll('#s-laser button').forEach((b) => { b.classList.toggle('on', u.laser === (b.dataset.l === '1')); b.onclick = () => { u.laser = b.dataset.l === '1'; valen(); }; }); klarKoll();
}
const klarKoll = () => { $('#s-klar').disabled = !utkast || !$('#s-namn').value.trim() || utkast.laser === null; };
const stang = () => { utkast = null; hem.classList.remove('skapar'); $('#skapa').hidden = true; };
const ga = (url, i = -1) => { D.sync.push(); location.href = url + (i < 0 ? '' : `?p=${i + 1}`); };
$('#s-namn').oninput = klarKoll; $('#s-av').onclick = () => { if (NY) return ga(NY); stang(); rita(); };
$('#skapa').onsubmit = (e) => { e.preventDefault(); klarKoll(); if ($('#s-klar').disabled) return; const i = D.skapa({ namn: $('#s-namn').value.trim(), look: utkast.look, laser: utkast.laser }); document.activeElement.blur(); if (NY) return setTimeout(() => ga(NY, i), 300); stang(); rita(); };

// ---------- In i spelen, och föräldrarutan ----------
const visa = (id) => document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)), moln = () => { $('#cloud').className = D.molnfarg(); $('#konto').hidden = !D.kanSkapaKonto(); };
$('.engelska').onclick = () => ga('../'); $('.musik').onclick = () => ga(MUSIK);
const tillbaka = () => { visa('hem'); if (utkast) scen.om(); else rita(); };
const foraldrar = (lage) => { visa('parent'); D.foraldrar($('#parent-box'), () => { if (utkast && D.aktiva().length) stang(); moln(); }, { lage, klar: tillbaka }); };
$('#cloud').onclick = () => foraldrar('in'); $('#konto').onclick = () => foraldrar('ny'); $('#s-in').onclick = () => foraldrar('in'); $('#parent-back').onclick = tillbaka;
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });          // tillbaka från ett spel: hämta det som har hänt där

await D.borja(); if (navigator.onLine && D.sync.status().signedIn && !D.aktiva().length) await D.sync.sync();
scen = buhne(hem, kejsaren({ antal: () => (utkast ? 1 : lista.length), hjalte, matt, rubrik: () => !utkast })); rita(); if (NY && !utkast && lista.length < 3) skapa(); moln(); if (new URLSearchParams(location.search).has('konto')) foraldrar('ny'); D.vakta(() => !utkast && !$('#parent').classList.contains('on'));
setInterval(() => { if (!document.hidden && !utkast) dorrar.forEach((d) => d(performance.now() / 1000)); }, 80);
D.sync.subscribe((c) => { moln(); if (c.reason === 'remote' && !utkast) rita(); });
