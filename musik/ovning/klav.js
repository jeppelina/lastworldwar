// Klaviaturen som yta: en bit piano att trycka på. Delas av alla moduler som behöver tangenter.
// keyboard({ lo, hi, names, color, onPress, sound }) ger { el, key, names, color, light, flash, mark, ball, clear, enable, press }.
import * as A from '../audio.js';
import { nameOf, isBlack, colorOf, inkOf, ballSvg, tap, addStyle } from './ton.js';
addStyle(new URL('./klav.css', import.meta.url));

// lo, hi: lägsta och högsta ton (midi, 60 = C mitt på pianot). names: false, 'all', 'c' eller en lista toner som får sin bokstav.
// color: false, 'all' eller en lista toner som får sin färgprick (stödet som tas bort i steg). onPress(ton, tangent).
// sound: tangenten låter när man trycker (pianots ton, en halv sekund).
export function keyboard({ lo = 60, hi = 72, names = false, color = false, onPress, sound = true } = {}) {
  const root = document.createElement('div'); root.className = 'klav'; const map = new Map(), whites = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  root.style.setProperty('--n', whites.length);
  const make = (m, cls) => {
    const k = document.createElement('button'); k.type = 'button'; k.className = 'tang ' + cls; k.dataset.m = m;
    k.innerHTML = '<span class="plats"></span><span class="prick"></span><span class="bokstav"></span>';
    k.style.setProperty('--c', colorOf(m)); k.style.setProperty('--ink', inkOf(m)); k.querySelector('.bokstav').textContent = nameOf(m);
    map.set(m, k); root.appendChild(k); return k;
  };
  whites.forEach((m, i) => { make(m, 'vit'); if (isBlack(m + 1) && m + 1 <= hi) make(m + 1, 'svart').style.left = `${((i + 1) * 100) / whites.length}%`; });
  A.prepare([...map.keys()].map((m) => ['keys', m]));           // tonerna räknas fram i förväg, så att första trycket inte hackar
  const has = (mode, m) => mode === 'all' || (mode === 'c' && nameOf(m) === 'C') || (Array.isArray(mode) && mode.includes(m));
  let live = true;
  const api = {
    el: root, lo, hi, map,
    key: (m) => map.get(m),
    names(mode) { for (const [m, k] of map) k.classList.toggle('namn', !isBlack(m) && has(mode, m)); return api; },
    color(mode) { for (const [m, k] of map) k.classList.toggle('farg', !isBlack(m) && has(mode, m)); return api; },
    light(m, on = true) { const k = map.get(m); if (k) k.classList.toggle('lyser', on); return api; },
    flash(m, sec = 0.3) { const k = map.get(m); if (!k) return api; k.classList.add('lyser'); setTimeout(() => k.classList.remove('lyser'), sec * 1000); return api; },
    mark(m, cls, on = true) { const k = map.get(m); if (k) k.classList.toggle(cls, on); return api; },      // cls: 'ratt', 'fel', 'tapme', 'dold' ...
    // En kula med tonens bokstav som sitter på tangenten (en ton som är satt). ball(m, false) tar bort den.
    ball(m, on = true, opts) { const k = map.get(m); if (k) k.querySelector('.plats').innerHTML = on ? ballSvg(m, opts) : ''; return api; },
    clear(...cls) { for (const k of map.values()) { k.classList.remove(...(cls.length ? cls : ['lyser', 'ratt', 'fel', 'tapme'])); if (!cls.length) k.querySelector('.plats').innerHTML = ''; } return api; },
    enable(on) { live = on; root.classList.toggle('av', !on); return api; },
    press(m) { const k = map.get(m); if (!k || !live) return; if (sound) A.note('keys', m, { dur: 0.55, vel: 0.9 }); k.classList.add('ner'); setTimeout(() => k.classList.remove('ner'), 160); if (onPress) onPress(m, k); },
  };
  for (const [m, k] of map) tap(k, () => api.press(m));
  return api.names(names).color(color);
}
