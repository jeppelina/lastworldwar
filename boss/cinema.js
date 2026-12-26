// Uppspelaren för bossfilmer: bilder i följd, repliker, ljud, titelskylt och övergång till striden. Sfinxens film använder den.
// (film.js, The Iron Stomper, har samma uppspelare inbyggd sedan tidigare.)
//   playShots(el, opt, def) -> städfunktion
//   opt: { play, boom, look, gear, short, onDone, shot, t }   som i film.js: hela filmen går inte att hoppa över, bara den korta
//   def: { id, css, title (html), music: ljudets namn, base, setup(env) -> { shots, order, cuts } }
//     env har c, W, H, K (skala), gy (marken) och shake(v). setup körs om när rutan ändrar storlek.
//     shot: { dur, lines: [[sekund, replik, sekund då texten försvinner]], hush, title, fx: [[sekund, ljud, opt]], draw(t) }
import { makeRoot } from '../intro.js';
const { max, min, round, random } = Math;
const CSS = `.bf-film { z-index:30; } .bf-film canvas { width:auto; } .bf-film .wl-cap { transition:opacity .25s; } .bf-film .wl-cap.off { opacity:0; }
.bf-title { position:absolute; left:0; right:0; bottom:3%; text-align:center; pointer-events:none; opacity:0; transform:scale(2.4); transform-origin:50% 60%; } .bf-title.on { opacity:1; transform:none; transition:transform .22s cubic-bezier(.3,0,.9,.6), opacity .12s; }
.bf-title b { display:block; font-size:calc(var(--u) * 9.4); line-height:1; letter-spacing:.04em; } .bf-title span { display:block; margin-top:calc(var(--u) * 1.8); font-size:max(14px, calc(var(--u) * 4.4)); color:#fff; text-shadow:0 2px 0 #000, 0 0 12px #000; } .bf-title small { display:block; font-size:max(12px, calc(var(--u) * 3)); color:#fff3dc; font-weight:600; text-shadow:0 1px 0 #000, 0 0 8px #000; }`;
const style = (id, css) => { if (document.getElementById(id)) return; const s = document.createElement('style'); s.id = id; s.textContent = css; document.head.appendChild(s); };

export function playShots(el, { play, boom, short = false, onDone, shot, t: frozen } = {}, def) {
  style('cin-css', CSS); style('cin-' + def.id, def.css || '');
  const root = makeRoot(el); root.classList.add('bf-film', 'cin-' + def.id); const cv = document.createElement('canvas'), c = cv.getContext('2d'); root.prepend(cv);
  const cap = document.createElement('div'); cap.className = 'wl-cap off'; cap.innerHTML = '<div class="en"></div><div class="sv"></div>'; const title = document.createElement('div'); title.className = 'bf-title'; title.innerHTML = def.title;
  const skip = document.createElement('button'); skip.className = 'wl-skip'; skip.innerHTML = 'Skip &#9654;&#9654;'; const fade = document.createElement('div'); fade.className = 'wl-fade'; root.append(cap, title, fade, skip);
  let size = '', px = 1, F = null, shake = 0;
  function build() {
    const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return false; if (F && size === w + 'x' + h) return true; size = w + 'x' + h;
    const dpr = max(1, window.devicePixelRatio || 1), hh = min(h, w * 0.78); let s = max(1, round((hh * dpr) / 262)), W = Math.ceil((w * dpr) / s); while (W > 640) { s++; W = Math.ceil((w * dpr) / s); } const H = Math.ceil((hh * dpr) / s);
    cv.width = W; cv.height = H; cv.style.width = (W * s) / dpr + 'px'; cv.style.height = (H * s) / dpr + 'px'; root.style.setProperty('--u', hh / 100 + 'px'); px = s / dpr; F = def.setup({ c, W, H, K: H / 270, gy: round(H * 0.8), short, shake: (v) => { shake = max(shake, v); } }); return true;
  }
  let i = -1, t = 0, last = performance.now(), done = false, busy = 0, fired = 0, told = 0, music = null; const snd = [], timers = new Set(), later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const at = (n) => { const o = F.order[n]; return { ...F.shots[o.n], n: o.n, from: o.from || 0 }; };
  const bang = (k, o) => { if (boom && frozen === undefined) { try { const s = boom(k, o); if (s) { snd.push(s); if (snd.length > 8) snd.shift(); } return s; } catch (e) {} } };
  function show(n) { i = n; const s = at(n); t = s.from; fired = (s.fx || []).filter((f) => f[0] < t).length; told = (s.lines || []).filter((l) => l[0] < t).length; cap.classList.add('off'); title.classList.remove('on'); }
  function say(l) { cap.querySelector('.en').textContent = l.en; cap.querySelector('.sv').textContent = l.sv; cap.classList.toggle('boss', !!l.boss); cap.classList.remove('off'); if (play && frozen === undefined) { try { play(def.base + l.id + '.mp3'); } catch (e) {} } }
  function cleanup() { if (done) return; done = true; clearInterval(timer); timers.forEach(clearTimeout); if (music) music(); snd.forEach((s) => s()); root.remove(); }
  function finish() { if (done || busy === 2) return; busy = 2; fade.style.opacity = 1; later(() => { cleanup(); if (onDone) onDone(); }, 230); }
  function next() { if (done || busy) return; if (i >= F.order.length - 1) return finish(); if (F.cuts.includes(F.order[i + 1].n)) return show(i + 1); busy = 1; fade.style.opacity = 1; later(() => { show(i + 1); fade.style.opacity = 0; busy = 0; }, 230); }
  function frame() {
    if (!build()) return; if (i < 0) { show(shot !== undefined ? max(0, F.order.findIndex((s) => s.n === shot)) : 0); if (def.music) music = bang(def.music, { dur: F.order.reduce((v, s) => v + F.shots[s.n].dur - (s.from || 0), 0) + 2 }) || null; }
    const n = performance.now(), dt = min(0.25, (n - last) / 1000), s = at(i); last = n; if (busy !== 2) t += dt; if (frozen !== undefined) t = frozen;
    const a0 = performance.now(); shake = 0; c.globalAlpha = 1; c.imageSmoothingEnabled = false; try { s.draw(t); } catch (e) { console.error('bossfilm', s.n, e); return finish(); }
    const q = min(5, shake * 0.55) * px; cv.style.transform = `translate(calc(-50% + ${(random() - 0.5) * q}px), calc(-50% + ${(random() - 0.5) * q}px))`; root.dataset.ms = (performance.now() - a0).toFixed(1); root.dataset.shot = s.n;
    while (s.fx && fired < s.fx.length && t >= s.fx[fired][0]) { bang(s.fx[fired][1], s.fx[fired][2]); fired++; } while (s.lines && told < s.lines.length && t >= s.lines[told][0]) say(s.lines[told++][1]); if (told && s.lines && s.lines[told - 1][2] && t > s.lines[told - 1][2]) cap.classList.add('off');
    if (s.hush && t > s.hush) cap.classList.add('off'); if (s.title && t >= s.title) title.classList.add('on'); if (frozen === undefined && t >= s.dur) next();
  }
  if (short) { root.onclick = next; skip.onclick = (e) => { e.stopPropagation(); finish(); }; } else skip.remove();
  const timer = setInterval(frame, 33); frame(); return cleanup;
}
