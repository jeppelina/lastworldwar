// En liten strid på 170 x 104 rutor, delad av sidan (sheet.js) och filmen (film.mjs). Allt sätts ihop av tre skilda delar:
//   inst { type, ti } ur arsenal.js, kit { head, eyes, body, legs, feet, hands, back } ur clothes.js och spell ur spells.js.
import { heroPose } from '../../hero.js';
import { PLAY, make, drawPlayer } from './arsenal.js';
import { gearOf, lookFor, drawBack, drawHeadgear } from './clothes.js';
import { SPELL, colorOf, powerOf, drawLaunch, drawSpell, foePose } from './spells.js';
import { FOES } from '../stad/monster.js';

export const W = 170, H = 104, GY = 92;
export const LOOKS = [{ skin: '#f3c7a2', hair: '#6b4426', style: 'short' }, { skin: '#f0bd93', hair: '#f4e6b0', style: 'spiky' }, { skin: '#e9b48c', hair: '#b5532a', style: 'bowl' }];
export const foeList = Object.values(FOES);

// Hjälten med instrument och plagg. Svarar med mynningen.
export function drawMusician(g, look, kit, inst, a = {}) {
  const gear = gearOf(kit), t = a.t || 0, b = heroPose(gear, t, {}).b, sit = inst.type === 'trummor' ? [-4, inst.ti >= 4 ? -1 - 1.2 * Math.sin(t * 2.2) : 4] : [0, 0];
  g.push(...sit); drawBack(g, kit.back, t); g.pop();
  const tip = drawPlayer(g, lookFor(look, kit), gear, make(inst.type, inst.ti), { ...a, noScarf: !!(kit.body && kit.body.ti > 0) });
  g.push(...sit); drawHeadgear(g, kit.head, kit.eyes, t, b); g.pop(); return tip;
}
// Tiderna för en attack: hjälten slår an, sedan tar kraften över. Under ett solo spelar hjälten hela vägen.
export function timing(inst, spell) {
  const D = PLAY[inst.type].dur, s0 = PLAY[inst.type].hits[0] * D, d = SPELL[spell.id][spell.solo ? 'solo' : 'riff'].dur, end = spell.solo ? s0 + d * 0.86 : D;
  return { D, s0, d, end, total: Math.max(end, s0 + d + 0.05) };
}
export function fight({ inst, kit, spell, look = LOOKS[0], foe = 0, wait = 1 }) {
  const T = timing(inst, spell), loop = T.total + wait, clock = (t) => (((t % loop) + loop) % loop), qAt = (u) => (u - T.s0 - 0.02) / T.d;
  return {
    loop, dim: (t) => foePose(spell.id, spell.solo, qAt(clock(t))).dim,
    draw(g, t) {
      const u = clock(t), q = qAt(u), P = foePose(spell.id, spell.solo, q);
      let p = null; if (u < T.end) { if (!spell.solo) p = u / T.D; else if (u < T.s0) p = u / T.D; else if (u > T.end - 0.3 * T.D) p = 1 - (T.end - u) / T.D; else p = PLAY[inst.type].hits[0] + ((u - T.s0) % 0.42) / 0.42 * 0.34; }
      const F = foe && foe.draw ? foe : foeList[foe], b = [W - 31, GY - 13], s = { a: [60, 60], b, gy: GY, W, H, t, ti: inst.ti, type: inst.type };
      drawSpell(g, spell.id, spell.solo, q, s, 'back');
      g.push(b[0] + P.dx, b[1] + P.dy, P.rot, P.k); g.push(0, 13); g.flash = P.flash; F.draw(g, t, { attack: 0, hurt: P.hurt }); g.flash = false; g.pop(); g.pop();
      g.push(10, GY - 62); s.a = drawMusician(g, look, kit, inst, { t, p }); g.pop();
      if (q > 0) { const rp = colorOf(spell.id, inst.ti), pw = powerOf(inst.type, spell.id, inst.ti, spell.solo), n = spell.solo ? 5 : 1; for (let i = 0; i < n; i++) drawLaunch(g, inst.type, s.a, (u - T.s0 - i * 0.42) / 0.32, rp, pw * (spell.solo ? 1.1 : 0.9)); }
      drawSpell(g, spell.id, spell.solo, q, s, 'front');
    },
  };
}
