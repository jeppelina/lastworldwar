// Gitarren: halsen som delad yta (hals) och tråden "Gitarr" med sorterna strang, strangnamn, band, gtrhitta och gtrharma.
// Utseendet står i guitar.css, rösten i guitar.rost.json, proven i guitar.test.mjs. Kontraktet står i MODULER.md.
//
// ---------- hals(): en gitarrhals att trycka på ----------
// Huvudet med stämskruvarna, sadeln, halsen och kroppens kant, ritad i svg efter ytans verkliga storlek (skarp på alla skärmar),
// så att barnet känner igen sin egen gitarr och ser var på den man är (Jespers önskemål).
// Den vet inget om uppgiften. Strängarna räknas 0 till 5 från den tjockaste (låga E) till den tunnaste. Band 0 är lös
// sträng, och den platsen sitter på huvudet intill sadeln. En plats är [sträng, band].
//
//   const h = hals({ band, visa, flip, names, hel, only, onPress, sound, inst });   ui.el.appendChild(h.el);
//
// band      antal band som uppgiften använder (5). Bilden visar några band till (5, 7, 9 eller 12, se matt), inte fler: då
//           får banden en naturlig bredd mot strängarna. Kroppens kant syns bara när tolv band visas.
// visa      [lägsta, högsta] sträng som uppgiften rör. De andra tonas ner och går inte att trycka på. Är ytan låg (mobil)
//           förstoras de i stället, och halsen tonar bort där den fortsätter.
// flip      false: låga E längst ner (som i tabulatur). true: låga E överst. Förvalet är STD.flip (adressen ?flip vänder).
// names     strängnamn vid huvudets kant: false, 'all' eller en lista strängar.
// hel       hela strängen är en enda träffyta (band 0), för uppgifter om strängar och inte om platser.
// only      lista platser som går att trycka på. Ett tryck nära en sådan plats räknas dit (större träffyta). null = alla.
// onPress   (sträng, band, ton, api) när barnet trycker. sound: platsen låter själv vid tryck (true).
// inst      ljudet ur audio.js ('guitar' = ren gitarr. 'gclean' är den inspelade, 'gtr' det som är valt i musiklabbet).
//
// Svaret: { el, inst, band, syns (antal band i bilden), ton(s, f), xy(s, f),
//   names(läge, { letter })     strängnamn som kulor vid huvudets kant. letter: false ger bara färgen.
//   ball(s, f, på, val)         en kula med tonens bokstav på platsen (val går till ballSvg, till exempel { letter: false })
//   dot(s, f, på)               en liten färgprick på platsen (stödet mellan kula och inget)
//   light(s, f, på), flash(s, f, sek)        platsen lyser
//   mark(s, f, klass, på)       'tapme' (pekar), 'ratt', 'fel', 'lyser', 'spar' (ett litet spår som ligger kvar)
//   string(s, klass, på)        samma klasser, men för en hel sträng
//   dim(strängar)               tonar ner strängar som inte är med (null = ingen)
//   only(platser), whole(på)    byter träffytor, se ovan
//   ring(s, f, sek)             strängen darrar från bandet och mot kroppen (bara bilden)
//   play(s, f, { dur, vel })    platsen låter och strängen darrar, utan att det räknas som ett tryck
//   press(s, f)                 som ett tryck från barnet (för testrobotar). Gör inget när ytan är avstängd.
//   clear(...klasser)           tar bort klasserna överallt. Utan klasser: allt utom strängnamnen.
//   enable(på) }                stänger av och slår på tryck
//
// Ljud i tid: lägg tonerna med A.note(h.inst, h.ton(s, f), { when }) efter A.warm(h.inst, toner), och bilden med
// h.ring(s, f) i en timer. play() och press() låter genast.
import * as A from '../audio.js';
import { addSort, addText, addTrad } from './bas.js';
import { nameOf, colorOf, ballSvg, tap, el, addStyle, pick, INK } from './ton.js';
import { vid } from './klocka.js';
addStyle(new URL('./guitar.css', import.meta.url));

// ---------- Det som går att räkna på ----------
export const OPEN = [40, 45, 50, 55, 59, 64];                  // lösa strängar: E A D G B E (midi)
export const STD = { flip: typeof location !== 'undefined' && new URLSearchParams(location.search).has('flip'), inst: 'guitar' };
export const tonAv = (s, f) => OPEN[s] + f;
const KLIPP = 0.85;                                           // så mycket av grannsträngen syns där en förstorad hals fortsätter
const pk = (s, f) => s + ':' + f, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TJOCK = [0.2, 0.165, 0.132, 0.078, 0.058, 0.044], TJOCKMAX = [12, 10, 8, 5.2, 4, 3.1];      // strängarnas tjocklek, i delar av avståndet mellan två strängar

// Halsens mått för en yta som är w gånger h bildpunkter. Allt annat (bilden, platserna, träffytorna) räknas ur det här.
// sp = avståndet mellan två strängar, top = greppbrädans överkant (kan ligga utanför bilden när den är förstorad),
// nutX och nutW = sadeln, fretX[n] = bandstav n (fretX[0] = sadelns högra kant), D = så stor är en kula på en plats.
// syns = antal band i bilden, hela = alla sex strängarna syns, kropp = kroppens kant syns, skruv[i] = stämskruv i från sadeln.
const MINSTA = 34;                                            // Under MINSTA punkter mellan strängarna förstoras de som är med
export function matt({ w = 900, h = 300, band = 5, visa = [0, 5], flip = false } = {}) {
  const lo = clamp(Math.min(...visa), 0, 5), hi = clamp(Math.max(...visa), 0, 5), n = hi - lo + 1, UT = h < 220 ? 0.6 : 0.9, hela = n === 6 || h / (6 + 2 * UT) >= MINSTA;
  // UT = plats för huvudet och skruvarna utanför halsen, i strängavstånd. På en låg yta får skruvarna närmast sadeln gå lite utanför bilden.
  const row = (s) => (flip ? s : 5 - s), r0 = Math.min(row(lo), row(hi));          // rad 0 är överst
  const cutTop = !hela && r0 > 0, cutBot = !hela && r0 + n < 6, cuts = cutTop + cutBot;
  const sp = h / (hela ? 6 + 2 * UT : n + KLIPP * cuts + UT * (2 - cuts)), top = hela || !cutTop ? UT * sp : KLIPP * sp - r0 * sp;
  const nutW = clamp(sp * 0.17, 5, 11), badge = clamp(sp * (h < 220 ? 0.94 : 0.8), 16, 40), steg = Math.min(sp * 1.02, w * 0.058);
  let D = clamp(sp * 0.98, 16, 56);
  // Huvudet är beskuret (Jesper 2027-01-01): bara skruvarna närmast sadeln syns, resten av huvudet fortsätter utanför bilden.
  const spets = -steg * 1.25, nutX = spets + steg * 2.5 + 6 + badge + 7 + D + 5, x0 = nutX + nutW;
  // Så mycket av halsen som får plats utan att uppgiftens band blir för smala för ett finger.
  const langd = (k) => (w - (k === 12 ? clamp(w * 0.085, 30, 90) : Math.max(8, w * 0.02)) - x0) / (1 - 2 ** (-k / 12)), smal = (k) => langd(k) * (2 ** (-(band - 1) / 12) - 2 ** (-band / 12));
  // Så få band som möjligt utöver uppgiftens: med tolv band på en platta blev banden smala och halsen tjock, och det såg inte ut som en gitarr.
  const syns = [5, 7, 9, 12].find((k) => k > band && smal(k) >= 42) || band, S = langd(syns), kropp = syns === 12;
  const fretX = Array.from({ length: syns + 1 }, (_, i) => x0 + S * (1 - 2 ** (-i / 12)));          // banden blir smalare mot kroppen, som på en riktig gitarr
  D = Math.max(14, Math.min(D, (fretX[band] - fretX[band - 1]) * 0.84));
  const g = { w, h, band, syns, hela, kropp, lo, hi, flip, sp, top, D, badge, nutX, nutW, fretX, S, x0, cutTop, cutBot, tipp: spets - steg * 0.62, skruv: [2, 1, 0].map((i) => spets + steg * i), skyltX: nutX - 5 - D - 7 - badge / 2 };
  g.y = (s) => top + (row(s) + 0.5) * sp;
  g.x = (f) => (f <= 0 ? nutX - 5 - D / 2 : fretX[f - 1] + (fretX[f] - fretX[f - 1]) * 0.54);
  g.d = (f) => (f <= band ? D : Math.min(D, (fretX[f] - fretX[f - 1]) * 0.9));
  g.th = (s) => clamp(sp * TJOCK[s], 1.3 + (5 - s) * 0.25, TJOCKMAX[s]);
  g.cell = (f) => (f <= 0 ? [0, x0] : [fretX[f - 1], f >= syns ? w : fretX[f]]);      // bandets del av bredden
  // Huvudet: strängen går från sadeln till sin pinne, de yttre strängarna närmast sadeln (tre skruvar på var sida).
  g.pinne = (s) => { const q = row(s), i = q < 3 ? q : 5 - q, y = [0.44, 1.2, 1.9][i] * sp; return { x: g.skruv[i], y: q < 3 ? top + y : top + 6 * sp - y, upp: q < 3, i }; };
  g.hy = (s, x) => { const p = g.pinne(s), u = clamp((nutX - x) / (nutX - p.x), 0, 1); return g.y(s) + (p.y - g.y(s)) * u; };      // strängens höjd på huvudet
  return g;
}

// Vilken plats ett tryck på (x, y) gäller. Träffytan är mycket större än strängen: hela bandet på längden och halva
// vägen till grannsträngen på höjden. hel = hela strängen räknas som band 0. only = bara de platserna går att träffa,
// och ett tryck intill en sådan plats räknas dit om det inte är lika nära en annan. Svarar { s, f } eller null.
export function traff(g, x, y, { only = null, hel = false } = {}) {
  let f = 0; if (!hel && x > g.fretX[0]) { f = g.syns; for (let i = 1; i <= g.syns; i++) if (x <= g.fretX[i]) { f = i; break; } }
  let s = -1, best = Infinity; for (let i = g.lo; i <= g.hi; i++) { const d = Math.abs(y - g.y(i)); if (d < best) { best = d; s = i; } }
  const nat = best <= g.sp * 0.78 ? { s, f } : null;
  if (!only) return nat;
  if (nat && only.some(([a, b]) => a === s && (hel || b === f))) return nat;
  const cw = (g.fretX[g.band] - g.fretX[0]) / g.band, far = hel ? 1.6 : 0.85;
  const ds = only.filter(([a, b]) => a >= g.lo && a <= g.hi && b <= g.syns).map(([a, b]) => { const [l, r] = g.cell(b), dx = hel ? 0 : x < l ? (l - x) / cw : x > r ? (x - r) / cw : 0; return { s: a, f: hel ? 0 : b, d: Math.hypot(dx, (y - g.y(a)) / g.sp) }; }).sort((p, q) => p.d - q.d);
  if (!ds.length || ds[0].d > far || (ds[1] && ds[1].d < ds[0].d * 1.25 + 0.05)) return null;
  return { s: ds[0].s, f: ds[0].f };
}

// ---------- Halsens bild ----------
const NS = 'http://www.w3.org/2000/svg', n1 = (x) => Math.round(x * 10) / 10;
const slump = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const PRICKAR = [3, 5, 7, 9, 12];
// Det som ligger still: kroppens kant, huvudet med skruvarna, sadeln, greppbrädan med ådring, prickarna och bandstavarna.
function bildSvg(g, id) {
  const { w: W, sp, top: bt, nutX: nx, nutW: nw, fretX, syns } = g, bh = 6 * sp, bb = bt + bh, x0 = nx + nw, r = slump(11);
  const fw = clamp(sp * 0.085, 2.6, 6), fl = sp * 0.44, [k1, , k3] = g.skruv, inn = sp * 0.16, sx = g.tipp + 3;      // huvudet är bredare än halsen och smalnar av mot spetsen
  let s = `<defs>
    <linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(bt)}" x2="0" y2="${n1(bb)}"><stop offset="0" stop-color="#22140b"/><stop offset=".07" stop-color="#40271a"/><stop offset=".5" stop-color="#5a3823"/><stop offset=".93" stop-color="#3c2416"/><stop offset="1" stop-color="#1e110a"/></linearGradient>
    <linearGradient id="${id}h" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(bt - fl)}" x2="0" y2="${n1(bb + fl)}"><stop offset="0" stop-color="#8a5a30"/><stop offset=".3" stop-color="#b17a45"/><stop offset=".62" stop-color="#9a6537"/><stop offset="1" stop-color="#6b4222"/></linearGradient>
    <linearGradient id="${id}hs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#565a63"/><stop offset=".28" stop-color="#fdfeff"/><stop offset=".55" stop-color="#b4b9c3"/><stop offset="1" stop-color="#474a52"/></linearGradient>
    <linearGradient id="${id}n" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfc5a6"/><stop offset=".3" stop-color="#fffbea"/><stop offset=".7" stop-color="#efe6ca"/><stop offset="1" stop-color="#a99d7c"/></linearGradient>
    <linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c98b47"/><stop offset=".35" stop-color="#e9b873"/><stop offset="1" stop-color="#f2c988"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfe"/><stop offset=".45" stop-color="#b9bfca"/><stop offset="1" stop-color="#5d626d"/></linearGradient>
    <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf3"/><stop offset=".5" stop-color="#ece0c0"/><stop offset="1" stop-color="#b29f74"/></linearGradient>
    <radialGradient id="${id}p" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e4ebef"/><stop offset="1" stop-color="#a9b6bf"/></radialGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
    <filter id="${id}a" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0028 ${n1(5.2 / sp * 10) / 10}" numOctaves="4" seed="8"/><feColorMatrix type="matrix" values="0 0 0 0 .09  0 0 0 0 .04  0 0 0 0 .015  2.4 0 0 0 -.92"/><feComposite operator="in" in2="SourceGraphic"/></filter>
    <filter id="${id}l" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0022 ${n1(3.4 / sp * 10) / 10}" numOctaves="3" seed="23"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .78  0 0 0 0 .55  1.5 0 0 0 -.72"/><feComposite operator="in" in2="SourceGraphic"/></filter>
  </defs>`;
  // Kroppens kant bakom halsen, där halsen slutar: ljust trä med en mörk kantlist.
  if (g.kropp) {
    const kx = fretX[12], ute = Math.max(bt, sp) + 6, kant = (d) => `M ${n1(W + 8)} ${n1(bt - ute)} L ${n1(kx + sp * 0.95 + d)} ${n1(bt - ute)} C ${n1(kx + sp * 0.3 + d)} ${n1(bt - sp * 0.75)}, ${n1(kx + d)} ${n1(bt - sp * 0.3)}, ${n1(kx + d)} ${n1(bt + sp * 0.4)} L ${n1(kx + d)} ${n1(bb - sp * 0.4)} C ${n1(kx + d)} ${n1(bb + sp * 0.3)}, ${n1(kx + sp * 0.3 + d)} ${n1(bb + sp * 0.75)}, ${n1(kx + sp * 0.95 + d)} ${n1(bb + ute)} L ${n1(W + 8)} ${n1(bb + ute)} Z`;
    s += `<path d="${kant(0)}" fill="#3a2010"/><path d="${kant(3)}" fill="#f4e6c4"/><path d="${kant(6.5)}" fill="url(#${id}k)"/><path d="${kant(6.5)}" fill="#fff" filter="url(#${id}l)" opacity=".5"/>`;
  }
  // Huvudet: ljusare trä med stämskruvar på båda sidor, tre och tre. Det smalnar av mot spetsen, som på en riktig gitarr.
  const head = `M ${n1(nx + 1)} ${n1(bt)} C ${n1(nx - sp * 0.5)} ${n1(bt)}, ${n1(nx - sp * 0.7)} ${n1(bt - fl)}, ${n1(nx - sp * 1.35)} ${n1(bt - fl)} L ${n1(k1)} ${n1(bt - fl)} L ${n1(sx + sp * 0.3)} ${n1(bt + inn)} Q ${n1(sx)} ${n1(bt + inn + sp * 0.06)} ${n1(sx)} ${n1(bt + inn + sp * 0.5)} Q ${n1(sx + sp * 0.5)} ${n1(bt + bh / 2)} ${n1(sx)} ${n1(bb - inn - sp * 0.5)} Q ${n1(sx)} ${n1(bb - inn - sp * 0.06)} ${n1(sx + sp * 0.3)} ${n1(bb - inn)} L ${n1(k1)} ${n1(bb + fl)} L ${n1(nx - sp * 1.35)} ${n1(bb + fl)} C ${n1(nx - sp * 0.7)} ${n1(bb + fl)}, ${n1(nx - sp * 0.5)} ${n1(bb)}, ${n1(nx + 1)} ${n1(bb)} Z`;
  for (let i = 0; i < 3; i++) for (const upp of [true, false]) {          // skruvarna sticker ut bakom huvudet: en axel av metall och en knapp att vrida på
    const x = g.skruv[i], u = clamp((k1 - x) / (k1 - sx - sp * 0.3), 0, 1), d = -fl + (fl + inn) * u, y = upp ? bt + d : bb - d, t = upp ? -1 : 1, bw = sp * 0.74, hh = sp * 0.36, y1 = y + t * sp * 0.07;
    s += `<rect x="${n1(x - sp * 0.09)}" y="${n1(Math.min(y - t * 4, y1 + t * 3))}" width="${n1(sp * 0.18)}" height="${n1(Math.abs(y1 - y) + 7)}" fill="url(#${id}f)"/><rect x="${n1(x - bw / 2)}" y="${n1(upp ? y1 - hh : y1)}" width="${n1(bw)}" height="${n1(hh)}" rx="${n1(hh * 0.48)}" fill="url(#${id}e)" stroke="#2a180c" stroke-width="1.6"/>`;
  }
  s += `<path d="${head}" fill="url(#${id}h)"/><path d="${head}" fill="#fff" filter="url(#${id}l)" opacity=".5"/><path d="${head}" fill="#000" filter="url(#${id}a)" opacity=".45"/>`;
  s += `<rect x="${n1(nx - sp * 0.45)}" y="${n1(bt)}" width="${n1(sp * 0.45)}" height="${n1(bh)}" fill="url(#${id}hs)"/><path d="${head}" fill="none" stroke="#2a180c" stroke-width="2.2"/>`;
  // Greppbrädan: mörkt trä, ljusast på mitten (den är lite kupig), med ådring.
  s += `<rect x="${n1(x0 - 1)}" y="${n1(bt)}" width="${n1(W - x0 + 8)}" height="${n1(bh)}" fill="url(#${id}b)"/>`;
  s += `<rect x="${n1(x0 - 1)}" y="${n1(bt)}" width="${n1(W - x0 + 8)}" height="${n1(bh)}" fill="#fff" filter="url(#${id}l)" opacity=".34"/><rect x="${n1(x0 - 1)}" y="${n1(bt)}" width="${n1(W - x0 + 8)}" height="${n1(bh)}" fill="#000" filter="url(#${id}a)"/>`;
  for (let i = 0; i < 30; i++) {                               // några tydliga fibrer i träet, samma varje gång
    const y = bt + (0.03 + 0.94 * r()) * bh, a = (r() - 0.5) * sp * 0.34, b = (r() - 0.5) * sp * 0.34, c = (r() - 0.5) * sp * 0.2, x = x0 + r() * W * 0.3, len = W * (0.25 + r() * 0.7), ljus = r() < 0.4;
    s += `<path d="M ${n1(x)} ${n1(y)} C ${n1(x + len * 0.3)} ${n1(y + a)}, ${n1(x + len * 0.62)} ${n1(y + b)}, ${n1(x + len)} ${n1(y + c)}" fill="none" stroke="${ljus ? '#e2b98c' : '#130a05'}" stroke-opacity="${ljus ? n1(0.05 + r() * 0.09) : n1(0.14 + r() * 0.22)}" stroke-width="${n1(0.5 + r() * 1.3)}" stroke-linecap="round"/>`;
  }
  s += `<rect x="${n1(x0)}" y="${n1(bt)}" width="${n1(W - x0 + 8)}" height="${n1(Math.max(1.5, sp * 0.04))}" fill="#e9dcbc" opacity=".8"/><rect x="${n1(x0)}" y="${n1(bb - Math.max(1.5, sp * 0.04))}" width="${n1(W - x0 + 8)}" height="${n1(Math.max(1.5, sp * 0.04))}" fill="#e9dcbc" opacity=".62"/>`;
  // Prickarna i pärlemor.
  for (const f of PRICKAR) if (f <= syns) for (const cy of f === 12 ? [bt + bh / 3, bb - bh / 3] : [bt + bh / 2]) { const cx = (fretX[f - 1] + fretX[f]) / 2, pr = clamp(sp * 0.19, 4, 12); s += `<circle cx="${n1(cx)}" cy="${n1(cy + 1)}" r="${n1(pr + 1)}" fill="#000" opacity=".45"/><circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(pr)}" fill="url(#${id}p)"/>`; }
  // Bandstavarna i metall, med en skugga på sidan mot kroppen.
  const stavar = [...fretX]; if (g.kropp) for (const f of [13, 14, 15]) { const x = x0 + g.S * (1 - 2 ** (-f / 12)); if (x < W + fw) stavar.push(x); }
  for (let f = 1; f < stavar.length; f++) s += `<rect x="${n1(stavar[f] + fw * 0.3)}" y="${n1(bt)}" width="${n1(fw * 1.5)}" height="${n1(bh)}" fill="url(#${id}r)" transform="rotate(180 ${n1(stavar[f] + fw * 1.05)} ${n1(bt + bh / 2)})"/><rect x="${n1(stavar[f] - fw / 2)}" y="${n1(bt)}" width="${n1(fw)}" height="${n1(bh)}" rx="${n1(fw * 0.3)}" fill="url(#${id}f)"/>`;
  // Sadeln i ben, med ett litet spår för varje sträng.
  s += `<rect x="${n1(x0)}" y="${n1(bt)}" width="${n1(nw * 0.9)}" height="${n1(bh)}" fill="#000" opacity=".3"/><rect x="${n1(nx)}" y="${n1(bt - 1.5)}" width="${n1(nw)}" height="${n1(bh + 3)}" rx="${n1(Math.min(3, nw * 0.25))}" fill="url(#${id}n)" stroke="#6f6548" stroke-width="1"/>`;
  for (let i = 0; i < 6; i++) s += `<rect x="${n1(nx)}" y="${n1(g.y(i) - g.th(i) * 0.7)}" width="${n1(nw)}" height="${n1(g.th(i) * 1.4)}" fill="#3b3423" opacity=".45"/>`;
  return s;
}
// Strängens väg på huvudet: från pinnen till sadeln. Höjden räknas från strängen själv.
const borjan = (g, s) => { const p = g.pinne(s); return `M ${n1(p.x)} ${n1(p.y - g.y(s))} L ${n1(g.nutX)} 0`; };
// Det som rör sig: strängarna. De tre tjocka är omspunna (mörk metall med räfflor), de tre tunna är blanka.
function strangSvg(g, id) {
  let s = '<defs>';
  for (let i = 0; i < 3; i++) { const p = n1(clamp(g.th(i) * 0.34, 1.6, 3.2)); s += `<pattern id="${id}o${i}" width="${p}" height="${p}" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)"><rect width="${p}" height="${p}" fill="#b98f4f"/><rect width="${n1(p * 0.42)}" height="${p}" fill="#5b3c17"/></pattern>`; }
  s += `<radialGradient id="${id}t" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#bfc5d0"/><stop offset="1" stop-color="#666b76"/></radialGradient></defs>`;
  for (let i = 0; i < 6; i++) {
    const d = `${borjan(g, i)} H ${n1(g.w + 6)}`, th = n1(g.th(i)), wound = i < 3;
    s += `<g class="str" data-s="${i}" transform="translate(0 ${n1(g.y(i))})"><path class="sus" d="" fill="${wound ? '#d2a964' : '#eef2f8'}" opacity="0"/>`
      + `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="${th}" transform="translate(0 ${n1(th * 0.5 + clamp(g.sp * 0.06, 2, 5))})"/>`
      + `<path d="${d}" fill="none" stroke="${wound ? `url(#${id}o${i})` : '#c9cfd9'}" stroke-width="${th}"/>`
      + `<path d="${d}" fill="none" stroke="${wound ? '#2a1706' : '#4a5160'}" stroke-opacity="${wound ? 0.55 : 0.6}" stroke-width="${n1(th * 0.3)}" transform="translate(0 ${n1(th * 0.36)})"/>`
      + `<path d="${d}" fill="none" stroke="${wound ? '#ffe9bd' : '#fff'}" stroke-opacity="${wound ? 0.62 : 1}" stroke-width="${n1(Math.max(0.6, th * 0.26))}" transform="translate(0 ${n1(-th * 0.2)})"/></g>`;
  }
  for (let i = 0; i < 6; i++) {                                // pinnarna som strängarna är lindade på
    const { x, y } = g.pinne(i), R = g.sp * 0.23, guld = i < 3 ? '#b98f4f' : '#d8dde6';
    s += `<circle cx="${n1(x + 1)}" cy="${n1(y + R * 0.3)}" r="${n1(R * 1.08)}" fill="#000" opacity=".4"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(R)}" fill="#50545d" stroke="#1d1b2e" stroke-width="1.2"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(R * 0.76)}" fill="none" stroke="${guld}" stroke-width="${n1(R * 0.3)}"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(R * 0.52)}" fill="url(#${id}t)"/>`;
  }
  return s;
}

let antal = 0;
export function hals({ band = 5, visa = [0, 5], flip = STD.flip, names = false, hel = false, only = null, onPress, sound = true, inst = STD.inst } = {}) {
  const id = 'hals' + ++antal + '-', root = el('div', 'hals'), lager = el('div', 'hals-lager');
  const bild = document.createElementNS(NS, 'svg'), liv = document.createElementNS(NS, 'svg');
  bild.setAttribute('class', 'hals-bild'); liv.setAttribute('class', 'hals-liv'); root.append(bild, liv, lager);
  let g = matt({ band, visa, flip }), live = true, offer = only, whole = hel, namn = names, namnVal = {};
  const platser = new Map(), ljus = new Map(), skyltar = new Map(), dimmed = new Set(), strs = [], vib = [];
  A.prepare([...new Set(Array.from({ length: g.hi - g.lo + 1 }, (_, i) => Array.from({ length: hel ? 1 : band + 1 }, (_, f) => tonAv(g.lo + i, f))).flat())].map((m) => [inst, m]));      // tonerna räknas fram i förväg, i små bitar

  // ----- lägga saker på rätt ställe -----
  const put = (node, x, y, w, hh = w) => { node.style.left = n1(x - w / 2) + 'px'; node.style.top = n1(y - hh / 2) + 'px'; node.style.width = n1(w) + 'px'; node.style.height = n1(hh) + 'px'; };
  const putLjus = (b, s) => { const l = g.skyltX - g.badge / 2 - 5; put(b, (l + g.w - 4) / 2, g.y(s), g.w - 4 - l, Math.min(g.sp * 0.9, 64)); }, putSkylt = (b, s) => put(b, g.skyltX, g.hy(s, g.skyltX), g.badge);
  const svaga = () => strs.forEach((n, s) => n.classList.toggle('svag', dimmed.has(s) || s < g.lo || s > g.hi));      // strängar utanför uppgiften tonas ner
  const place = () => {
    for (const p of platser.values()) put(p, g.x(p.f), g.y(p.s), g.d(p.f));
    for (const [s, b] of ljus) putLjus(b, s);
    for (const [s, b] of skyltar) putSkylt(b, s);
  };
  const draw = () => {
    bild.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`); liv.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
    bild.innerHTML = bildSvg(g, id); liv.innerHTML = strangSvg(g, id);
    liv.querySelectorAll('.str').forEach((n) => { strs[+n.dataset.s] = n; }); svaga();
    root.classList.toggle('klipp-upp', g.cutTop); root.classList.toggle('klipp-ner', g.cutBot);
    place();
  };
  const fit = () => { const w = root.clientWidth, h = root.clientHeight; if (w < 40 || h < 40 || (w === g.w && h === g.h && bild.firstChild)) return; g = matt({ w, h, band, visa, flip }); draw(); };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(root);
  draw();

  const plats = (s, f) => { const k = pk(s, f); let p = platser.get(k); if (!p) { p = el('span', 'plats', '<i class="ring"></i><i class="prick"></i><span class="kula"></span>'); p.s = s; p.f = f; p.style.setProperty('--c', colorOf(tonAv(s, f))); platser.set(k, p); lager.appendChild(p); put(p, g.x(f), g.y(s), g.d(f)); } return p; };
  const band1 = (s) => { let b = ljus.get(s); if (!b) { b = el('span', 'sljus'); ljus.set(s, b); lager.prepend(b); putLjus(b, s); } return b; };

  // ----- strängen darrar -----
  // Den del som låter går från bandet man trycker i och bort mot kroppen. Biten mot huvudet ligger still.
  const still = (s) => { const n = strs[s]; if (!n) return; const d = `${borjan(g, s)} H ${n1(g.w + 6)}`; n.querySelectorAll('path:not(.sus)').forEach((p) => p.setAttribute('d', d)); n.firstChild.setAttribute('opacity', 0); n.classList.remove('later'); };
  const tick = (s) => (now) => {
    const v = vib[s], n = strs[s], t = (now - v.t0) / 1000; if (!n || t >= v.sec) { v.raf = 0; still(s); return; }
    const from = v.f <= 0 ? g.fretX[0] : g.fretX[Math.min(v.f, g.syns)], xe = g.w + 6, L = xe - from;
    const env = clamp(g.sp * 0.15, 3.2, 10) * (1 + (0.45 * (5 - s)) / 5) * (0.55 + (0.45 * L) / (xe - g.fretX[0])) * Math.exp((-3 * t) / v.sec), a = env * Math.sin(t * 2 * Math.PI * 12.5);
    // En buk som är störst en bit in i bilden. Bakom strängen ligger en svag skugga av hela svängningen, som när en riktig sträng blir suddig.
    const buk = (k) => `C ${n1(from + L * 0.33)} ${n1(k * 1.15)}, ${n1(from + L * 0.72)} ${n1(k * 1.15)}, ${n1(xe)} ${n1(k * 0.8)}`, d = `${borjan(g, s)} H ${n1(from)} ${buk(a)}`;
    n.querySelectorAll('path:not(.sus)').forEach((p) => p.setAttribute('d', d));
    n.firstChild.setAttribute('d', `M ${n1(from)} 0 ${buk(-env)} V ${n1(env * 0.8)} C ${n1(from + L * 0.72)} ${n1(env * 1.15)}, ${n1(from + L * 0.33)} ${n1(env * 1.15)}, ${n1(from)} 0 Z`); n.firstChild.setAttribute('opacity', s < 3 ? 0.36 : 0.5);
    v.raf = requestAnimationFrame(tick(s));
  };

  const api = {
    el: root, inst, band, get syns() { return g.syns; }, ton: tonAv,
    xy: (s, f) => ({ x: g.x(f), y: g.y(s) }),
    names(mode, val = {}) {
      namn = mode; namnVal = val;
      for (let s = 0; s < 6; s++) {
        const on = mode === 'all' || (Array.isArray(mode) && mode.includes(s)); let b = skyltar.get(s);
        if (!on) { if (b) { b.remove(); skyltar.delete(s); } continue; }
        if (!b) { b = el('span', 'skylt'); skyltar.set(s, b); lager.appendChild(b); putSkylt(b, s); }
        const html = ballSvg(OPEN[s], val); if (b.dataset.v !== html) { b.dataset.v = html; b.innerHTML = html; }
      }
      return api;
    },
    ball(s, f, on = true, val) { plats(s, f).querySelector('.kula').innerHTML = on ? ballSvg(tonAv(s, f), val) : ''; return api; },
    dot(s, f, on = true) { plats(s, f).classList.toggle('farg', on); return api; },
    light(s, f, on = true) { plats(s, f).classList.toggle('lyser', on); return api; },
    flash(s, f, sec = 0.3) { const p = plats(s, f); p.classList.add('lyser'); setTimeout(() => p.classList.remove('lyser'), sec * 1000); return api; },
    mark(s, f, cls, on = true) { plats(s, f).classList.toggle(cls, on); return api; },
    string(s, cls, on = true) { band1(s).classList.toggle(cls, on); return api; },
    dim(list) { dimmed.clear(); for (const s of list || []) dimmed.add(s); svaga(); return api; },
    only(list) { offer = list && list.length ? list : null; return api; },
    whole(on) { whole = !!on; return api; },
    ring(s, f = 0, sec = 1.3) {
      if (document.hidden || typeof requestAnimationFrame === 'undefined') return api;      // en sida som inte syns ritar inget
      const v = vib[s] || (vib[s] = {}); v.t0 = performance.now(); v.f = whole ? 0 : f; v.sec = sec; if (strs[s]) strs[s].classList.add('later'); if (!v.raf) v.raf = requestAnimationFrame(tick(s)); return api;
    },
    play(s, f = 0, o = {}) { if (sound) A.note(inst, tonAv(s, f), { dur: 1.3, vel: 0.9, ...o }); return api.ring(s, f); },
    press(s, f = 0) {
      if (!live) return; if (whole) f = 0;
      api.play(s, f);
      if (!whole) { const p = plats(s, f); p.classList.add('ner'); setTimeout(() => p.classList.remove('ner'), 220); }
      if (onPress) onPress(s, f, tonAv(s, f), api);
    },
    clear(...cls) {
      const c = cls.length ? cls : ['lyser', 'ratt', 'fel', 'tapme', 'spar', 'farg'];
      for (const p of platser.values()) { p.classList.remove(...c); if (!cls.length) p.querySelector('.kula').innerHTML = ''; }
      for (const b of ljus.values()) b.classList.remove(...c);
      return api;
    },
    enable(on) { live = !!on; root.classList.toggle('av', !on); return api; },
  };
  tap(root, (e) => {
    if (!live || e.clientX == null) return; const r = root.getBoundingClientRect(); if (!r.width) return;
    const hit = traff(g, ((e.clientX - r.left) * g.w) / r.width, ((e.clientY - r.top) * g.h) / r.height, { only: offer, hel: whole });
    if (hit) api.press(hit.s, hit.f);
  });
  return api.names(namn, namnVal);
}

// ---------- Trådens innehåll (rena funktioner, provas i guitar.test.mjs) ----------
// Tonerna i första läget på de tre ljusa strängarna, [sträng, band]. g är lösa G-strängen (ett lågt G).
export const TON = { C: [4, 1], D: [4, 3], E: [5, 0], F: [5, 1], G: [5, 3], B: [4, 0], g: [3, 0], A: [3, 2] };
// Tonerna kommer i tre omgångar. Först C, D och E: samma toner som barnen lär sig på pianot och i noterna.
export const GRUPP = { cde: ['C', 'D', 'E'], fg: ['C', 'D', 'E', 'F', 'G'], bga: ['C', 'D', 'E', 'F', 'G', 'B', 'g', 'A'] };
export const NYA = { cde: ['C', 'D', 'E'], fg: ['F', 'G'], bga: ['g', 'A', 'B'] };          // det som är nytt i omgången, mörkast först
const ALLA = [0, 1, 2, 3, 4, 5], platsAv = (ids) => ids.map((k) => TON[k]);
const STRANGNAMN = ['e6', 'a', 'd', 'g', 'b', 'e1'];                                       // nyckeln till strängens text och röst

// strang: vilka strängar som är med. Först de två som låter mest olika, sedan tre långt isär, tre grannar och alla sex.
export function strangSteg(step) {
  const strangar = step <= 0 ? [0, 5] : step === 1 ? [0, pick([2, 3]), 5] : step === 2 ? pick([[0, 1, 2], [3, 4, 5]]) : ALLA;
  return { strangar, gratis: strangar.length >= 4 };          // med fyra eller fler är första felet gratis (lyssna igen och jämför)
}
// strangnamn: vilka strängar barnet har mött och vilket stöd som syns. De tre tunna först: dem behöver tonerna i första läget.
export function namnSteg(step) {
  const k = clamp(step, 0, 6);
  return { kanda: k < 3 ? [5, 4, 3] : k === 3 ? [5, 4, 3, 2] : k === 4 ? [5, 4, 3, 2, 1] : [5, 4, 3, 2, 1, 0], stod: k === 1 ? 'prick' : k === 2 || k === 6 ? '' : 'kula', ny: k >= 3 && k <= 5 ? 5 - k : -1 };
}
// band: en plats lyser. rikt = 1 betyder ljusare (mot kroppen), -1 mörkare. På steg 2 hörs en andra ton som inte syns.
export function bandSteg(step) {
  const s = pick([3, 4, 5]), f0 = pick([2, 3]), rikt = step <= 0 ? 1 : pick([1, -1]);
  if (step < 2) return { s, f0, rikt, prompt: rikt > 0 ? 'q_band_ljus' : 'q_band_mork' };
  return { s, f0, rikt, f1: rikt > 0 ? pick(f0 === 2 ? [4, 5] : [5]) : pick(f0 === 2 ? [0] : [0, 1]), prompt: 'q_band_ora' };
}
// gtrhitta: tre steg per omgång toner. Stödet tas bort i steg: kulor med bokstav, sedan färgprickar, sedan inget.
export function hittaSteg(step) {
  const k = clamp(step, 0, 8), grupp = ['cde', 'fg', 'bga'][Math.floor(k / 3)];
  return { grupp, toner: GRUPP[grupp], stod: ['kula', 'prick', ''][k % 3] };
}
// gtrharma: hur många toner, ur vilken omgång, och om alla platser lyser när de spelas (annars bara den första).
export function harmaSteg(step) {
  return [{ grupp: 'cde', n: 2, ljus: true }, { grupp: 'cde', n: 3, ljus: true }, { grupp: 'cde', n: 3, ljus: false }, { grupp: 'fg', n: 3, ljus: false }, { grupp: 'fg', n: 4, ljus: false }][clamp(step, 0, 4)];
}
// Väljer något annat än förra gången när det finns minst tre att välja på (med två val blir det annars ett mönster att gissa).
const forra = {};
const annan = (nyckel, xs) => { const ys = xs.length > 2 ? xs.filter((x) => x !== forra[nyckel]) : xs; return (forra[nyckel] = pick(ys)); };

// ---------- Texter ----------
addText({
  sv: {
    q_strang: 'Vilken sträng lät?', q_strang_tva: 'Tjockaste eller tunnaste strängen?', m_strangar: 'Tjocka strängar låter mörkt, tunna låter ljust',
    q_strangnamn: 'Hitta strängen', q_namn_e1: 'Hitta tunna E-strängen', q_namn_b: 'Hitta B-strängen', q_namn_g: 'Hitta G-strängen', q_namn_d: 'Hitta D-strängen', q_namn_a: 'Hitta A-strängen', q_namn_e6: 'Hitta tjocka E-strängen',
    m_e1: 'Den tunnaste strängen heter E', m_b: 'Den här strängen heter B', m_g: 'Den här strängen heter G', m_d: 'Den här strängen heter D', m_a: 'Den här strängen heter A', m_e6: 'Den tjockaste strängen heter också E',
    q_band: 'Ljusare eller mörkare?', q_band_ljus: 'Tryck på en ljusare ton', q_band_mork: 'Tryck på en mörkare ton', q_band_ora: 'Åt vilket håll gick tonen?', m_uppfor: 'Närmare kroppen blir tonen ljusare',
    q_gtrhitta: 'Hitta tonen', q_gtrhitta_C: 'Hitta C', q_gtrhitta_D: 'Hitta D', q_gtrhitta_E: 'Hitta E', q_gtrhitta_F: 'Hitta F', q_gtrhitta_G: 'Hitta G', q_gtrhitta_A: 'Hitta A', q_gtrhitta_B: 'Hitta B',
    m_cde: 'Här bor C, D och E', m_fg: 'Här bor F och G', m_bga: 'Här bor G, A och B',
    q_gtrharma: 'Härma tonerna', m_harma: 'Tryck i samma ordning',
  },
  en: {
    q_strang: 'Which string was it?', q_strang_tva: 'Thickest or thinnest string?', m_strangar: 'Thick strings sound low, thin strings sound high',
    q_strangnamn: 'Find the string', q_namn_e1: 'Find the thin E string', q_namn_b: 'Find the B string', q_namn_g: 'Find the G string', q_namn_d: 'Find the D string', q_namn_a: 'Find the A string', q_namn_e6: 'Find the thick E string',
    m_e1: 'The thinnest string is called E', m_b: 'This string is called B', m_g: 'This string is called G', m_d: 'This string is called D', m_a: 'This string is called A', m_e6: 'The thickest string is also called E',
    q_band: 'Higher or lower?', q_band_ljus: 'Tap a higher note', q_band_mork: 'Tap a lower note', q_band_ora: 'Which way did the note go?', m_uppfor: 'Closer to the body, the note gets higher',
    q_gtrhitta: 'Find the note', q_gtrhitta_C: 'Find C', q_gtrhitta_D: 'Find D', q_gtrhitta_E: 'Find E', q_gtrhitta_F: 'Find F', q_gtrhitta_G: 'Find G', q_gtrhitta_A: 'Find A', q_gtrhitta_B: 'Find B',
    m_cde: 'C, D and E live here', m_fg: 'F and G live here', m_bga: 'G, A and B live here',
    q_gtrharma: 'Copy the notes', m_harma: 'Tap in the same order',
  },
});

// ---------- Det sorterna delar ----------
// Ramen runt halsen: en liten ruta till vänster som visar vad man letar efter (målet), och låset för "lyssna först".
function ram(ui, val) {
  const wrap = el('div', 'gtr'), mal = el('div', 'gtr-mal'), vantar = []; let oppen = true, on = () => {};
  const h = hals({ ...val, onPress: (s, f) => on(s, f) });
  wrap.append(mal, h.el); ui.el.appendChild(wrap);
  return {
    h, wrap,
    tryck(fn) { on = fn; },
    mal(html) { mal.innerHTML = html; mal.classList.toggle('finns', !!html); },
    las() { oppen = false; wrap.classList.add('vanta'); h.enable(false); },
    oppna() { oppen = true; wrap.classList.remove('vanta'); h.enable(true); vantar.splice(0).forEach((f) => f()); },
    nar(fn) { if (oppen) fn(); else vantar.push(fn); },           // kör fn när ytan är upplåst (testroboten väntar så)
  };
}
// Spelar en ton som inte syns på halsen (det är den barnet ska hitta med örat).
const dold = (ui, h, s, f, dur = 1.1) => { A.warm(h.inst, [tonAv(s, f)]); A.note(h.inst, tonAv(s, f), { when: A.now() + 0.05, dur, vel: 0.9 }); ui.sounding(dur); };
// Målbilder: ljus ton (liten gul kula högt upp) och mörk ton (stor mörk kula långt ner), samma bildspråk som i gehörsuppgifterna.
const stav = `<rect x="25.5" y="5" width="5" height="60" rx="2.5" fill="${INK}" opacity=".13"/>`;
const LJUS = `<svg class="gtr-bild" viewBox="11 0 34 70" aria-hidden="true">${stav}<circle cx="28" cy="16" r="9" fill="#ffe25c" stroke="${INK}" stroke-width="3"/><circle cx="25" cy="13" r="2.4" fill="#fff" opacity=".75"/></svg>`;
const MORK = `<svg class="gtr-bild" viewBox="11 0 34 70" aria-hidden="true">${stav}<circle cx="28" cy="52" r="14.5" fill="#4634a8" stroke="${INK}" stroke-width="3"/><circle cx="23.4" cy="47" r="3.8" fill="#fff" opacity=".75"/></svg>`;
const tradbild = (tjock) => `<svg class="gtr-trad" viewBox="0 0 60 18" aria-hidden="true"><line x1="5" y1="9" x2="55" y2="9" stroke="${tjock ? '#8a6a35' : '#8d95a3'}" stroke-width="${tjock ? 10 : 2.6}" stroke-linecap="round"/></svg>`;
const ar = (a, b) => a[0] === b[0] && a[1] === b[1];
// range och notes lämnas tomma i gitarrens sorter: motorn räknar fram dem som piano, och här låter gitarren. Halsen räknar
// själv fram sina toner när den skapas (A.prepare), och uppgiftens toner står i task.toner.
const INGA = [];
const spann = (xs) => [Math.min(...xs), Math.max(...xs)];      // de strängar som är med förstoras när ytan är låg

// ---------- Sorten strang: tjocka strängar låter mörkt ----------
addSort('strang', {
  label: 'Vilken sträng lät', max: 3, weight: 1, range: INGA, meets: ['strangar'],
  make(step) { const { strangar, gratis } = strangSteg(step), svar = annan('strang' + step, strangar); return { strangar, gratis, svar, toner: [tonAv(svar, 0)], ...(strangar.length === 2 ? { prompt: 'q_strang_tva' } : {}) }; },
  meet(task) { task.strangar = ALLA; task.kort = 'strangar'; },
  render(task, ui) {
    const R = ram(ui, { hel: true, visa: task.meet ? [0, 5] : spann(task.strangar) }), h = R.h, q = ui.quiz;
    if (task.meet) {
      // Möt: alla sex i tur och ordning, den tjockaste först. Varje tryck låter, och tonen blir ljusare för varje sträng.
      let at = 0; ui.noListen(); h.string(0, 'tapme');
      R.tryck((s) => { if (task.done || s !== at) return; h.string(s, 'tapme', false).string(s, 'spar'); ui.progress((at + 1) / 6); if (++at < 6) h.string(at, 'tapme'); else ui.finish({ meet: true }, 1.1); });
      task.auto = () => { const go = () => { if (task.done) return; h.press(at); q.later(go, 0.4); }; go(); };
      return;
    }
    const C = task.strangar, t = task.svar; let slips = 0;
    h.dim(ALLA.filter((s) => !C.includes(s))).only(C.map((s) => [s, 0]));
    // Lyssna först: en sträng låter utan att synas. Sedan trycker barnet på den sträng det tror att det var.
    const play = (slow, first) => { if (!first) q.stop(); R.las(); h.clear('fel'); const lead = first ? ui.lead : 0; q.later(() => dold(ui, h, t, 0, slow ? 1.7 : 1.1), lead); q.later(R.oppna, lead + 0.65); };
    ui.listen((slow) => play(slow, false)); play(false, true);
    R.tryck((s) => {
      if (task.done) return;
      if (s === t) { h.string(s, 'ratt').enable(false); return ui.finish({ right: true }, 1); }
      h.string(s, 'fel');
      if (task.gratis && !slips++) { ui.slip(); R.las(); q.later(() => { h.string(s, 'fel', false); play(true, false); }, 1); return; }      // ett fritt försök: hör den igen och jämför
      h.enable(false); q.later(() => h.string(t, 'ratt').play(t, 0), 0.9); ui.finish({ right: false }, 2.4);                  // facit: den rätta lyser och låter
    });
    task.auto = () => R.nar(() => h.press(t));
  },
});

// ---------- Sorten strangnamn: strängarna heter E, A, D, G, B, E ----------
addSort('strangnamn', {
  label: 'Strängarnas namn', max: 6, weight: 1, range: INGA, meets: ['e1', 'b', 'g'], visat: (step) => namnSteg(step).stod === 'kula',
  meetAt: (step) => ({ 3: 'd', 4: 'a', 5: 'e6' })[step] || null,
  make(step) { const { kanda, stod, ny } = namnSteg(step), svar = ny >= 0 && Math.random() < 0.4 ? (forra['namn' + step] = ny) : annan('namn' + step, kanda); return { kanda, stod, svar, prompt: 'q_namn_' + STRANGNAMN[svar], toner: [tonAv(svar, 0)] }; },
  meet(task, key) { task.svar = STRANGNAMN.indexOf(key); task.kanda = ALLA; },
  render(task, ui) {
    const R = ram(ui, { hel: true, visa: task.meet ? [0, 5] : spann(task.kanda) }), h = R.h, q = ui.quiz, t = task.svar;
    ui.noListen();
    if (task.meet) {
      // Möt: strängen låter först. Sedan kommer namnet som en kula vid huvudet, och strängen pekas ut.
      R.las(); q.later(() => h.play(t, 0), ui.lead); q.later(() => { h.names([t]).string(t, 'tapme'); R.oppna(); }, ui.lead + 0.7);
      R.tryck((s) => { if (task.done || s !== t) return; h.string(t, 'tapme', false).string(t, 'ratt'); ui.finish({ meet: true }, 1.1); });
      task.auto = () => R.nar(() => h.press(t));
      return;
    }
    const K = task.kanda;
    h.dim(ALLA.filter((s) => !K.includes(s))).only(K.map((s) => [s, 0]));
    if (task.stod) h.names(K, { letter: task.stod === 'kula' });
    R.mal(ballSvg(OPEN[t]) + (t === 0 || t === 5 ? tradbild(t === 0) : ''));          // de två E-strängarna skiljs åt med en tjock och en tunn tråd
    R.tryck((s) => {
      if (task.done) return; h.enable(false);
      if (s === t) { h.string(s, 'ratt').names(K); return ui.finish({ right: true }, 1); }
      h.string(s, 'fel'); q.later(() => h.names(K).string(t, 'ratt').play(t, 0), 0.9); ui.finish({ right: false }, 2.4);      // facit: namnen kommer fram och den rätta lyser
    });
    task.auto = () => R.nar(() => h.press(t));
  },
});

// ---------- Sorten band: närmare kroppen är ljusare ----------
const TRE = [3, 5];                                             // de tre ljusa strängarna
addSort('band', {
  label: 'Uppför strängen', max: 2, weight: 1, range: INGA, meets: ['uppfor'],
  make(step) { const t = bandSteg(step); t.toner = [tonAv(t.s, t.f0)].concat(t.f1 == null ? [] : [tonAv(t.s, t.f1)]); return t; },
  meet(task) { task.s = 5; task.f0 = 0; task.rikt = 1; delete task.f1; },
  render(task, ui) {
    const R = ram(ui, { visa: TRE }), h = R.h, q = ui.quiz, { s, f0, rikt, f1 } = task, rad = Array.from({ length: (task.meet ? h.band : 12) + 1 }, (_, f) => [s, f]);      // allt som syns går att svara med, också långt upp på halsen
    h.dim([3, 4, 5].filter((x) => x !== s)).only(rad);
    if (task.meet) {
      // Möt: gå uppför strängen band för band. Varje plats pekas ut i tur och ordning och lämnar ett spår efter sig.
      let at = 0; ui.noListen(); h.mark(s, 0, 'tapme');
      R.tryck((x, f) => { if (task.done || f !== at) return; h.mark(s, f, 'tapme', false).mark(s, f, 'spar'); ui.progress((at + 1) / (h.band + 1)); if (++at <= h.band) h.mark(s, at, 'tapme'); else ui.finish({ meet: true }, 1.1); });
      task.auto = () => { const go = () => { if (task.done) return; h.press(s, at); q.later(go, 0.4); }; go(); };
      return;
    }
    const ora = f1 != null;
    if (!ora) R.mal(rikt > 0 ? LJUS : MORK);
    // Startplatsen lyser och låter. På örats steg hörs sedan en ton till, som inte syns.
    const play = (slow, first) => {
      if (!first) q.stop(); R.las(); const lead = first ? ui.lead : 0, gap = slow ? 1.3 : 0.85;
      q.later(() => {
        A.warm(h.inst, task.toner); const t0 = A.now() + 0.06;
        A.note(h.inst, tonAv(s, f0), { when: t0, dur: ora ? gap : 1.1, vel: 0.9 }); vid(q, () => h.light(s, f0).ring(s, f0), 0.06);
        if (ora) A.note(h.inst, tonAv(s, f1), { when: t0 + gap, dur: 1.1, vel: 0.9 });
        ui.sounding(ora ? gap + 1.1 : 1.1);
      }, lead);
      q.later(R.oppna, lead + (ora ? gap : 0) + 0.6);
    };
    ui.listen((slow) => play(slow, false)); play(false, true);
    R.tryck((x, f) => {
      if (task.done || f === f0) return;                         // startplatsen får man trycka på hur mycket som helst
      const right = (f - f0) * rikt > 0; h.mark(s, f, right ? 'ratt' : 'fel').enable(false);
      if (right) { if (ora && f !== f1) q.later(() => h.light(s, f1).play(s, f1), 0.8); return ui.finish({ right: true }, ora ? 1.9 : 1); }      // örats steg: visa var tonen satt
      const mal = ora ? f1 : f0 + 2 * rikt;                      // facit: först startplatsen, sedan en ton åt rätt håll
      q.later(() => h.play(s, f0), 0.9); q.later(() => h.mark(s, mal, 'ratt').play(s, mal), 1.8); ui.finish({ right: false }, 3.2);
    });
    task.auto = () => R.nar(() => h.press(s, f0 + rikt));
  },
});

// ---------- Sorten gtrhitta: tonerna i första läget ----------
addSort('gtrhitta', {
  label: 'Hitta tonen på gitarren', max: 8, weight: 1, range: INGA, meets: ['cde'], visat: (step) => hittaSteg(step).stod === 'kula',
  meetAt: (step) => ({ 3: 'fg', 6: 'bga' })[step] || null,
  make(step) {
    const { grupp, toner, stod } = hittaSteg(step), mal = annan('hitta' + step, [...new Set(toner.map((k) => k.toUpperCase()))]);
    const ratt = platsAv(toner.filter((k) => k.toUpperCase() === mal));
    return { grupp, stod, mal, ratt, platser: platsAv(toner), lat: pick(ratt), prompt: 'q_gtrhitta_' + mal, toner: ratt.map((p) => tonAv(...p)) };
  },
  meet(task, key) { task.grupp = key; task.platser = platsAv(GRUPP[key]); task.nya = platsAv(NYA[key]); },
  render(task, ui) {
    const R = ram(ui, { visa: TRE }), h = R.h, q = ui.quiz, P = task.platser;
    if (task.meet) {
      // Möt: alla toner som är med sitter som kulor. De nya pekas ut en i taget, mörkast först. Alla kulor går att trycka på.
      const kvar = [...task.nya]; ui.noListen();
      for (const [s, f] of P) h.ball(s, f);
      h.only(P).mark(...kvar[0], 'tapme');
      R.tryck((s, f) => { const i = kvar.findIndex((p) => ar(p, [s, f])); if (task.done || i < 0) return; kvar.splice(i, 1); ui.progress(1 - kvar.length / task.nya.length); h.clear('tapme').mark(s, f, 'ratt'); if (kvar.length) h.mark(...kvar[0], 'tapme'); else ui.finish({ meet: true }, 1.1); });
      task.auto = () => { const go = () => { if (task.done) return; h.press(...kvar[0]); q.later(go, 0.45); }; go(); };
      return;
    }
    const mal = task.mal, lat = task.lat;
    if (task.stod === 'kula') for (const [s, f] of P) h.ball(s, f); else if (task.stod === 'prick') for (const [s, f] of P) h.dot(s, f);
    h.only(task.stod ? P : null);                                // utan stöd går alla platser att trycka på
    R.mal(ballSvg(tonAv(...lat)));
    // Tonen man letar efter hörs först (utan att synas), så att örat är med från början.
    const play = (slow, first) => { if (!first) q.stop(); R.las(); const lead = first ? ui.lead : 0; q.later(() => dold(ui, h, ...lat, slow ? 1.7 : 1.1), lead); q.later(R.oppna, lead + 0.65); };
    ui.listen((slow) => play(slow, false)); play(false, true);
    R.tryck((s, f) => {
      if (task.done) return; h.enable(false);
      if (nameOf(tonAv(s, f)) === mal) { h.dot(s, f, false).ball(s, f).mark(s, f, 'ratt'); return ui.finish({ right: true }, 1); }      // samma ton på en annan plats är också rätt
      h.mark(s, f, 'fel');
      q.later(() => { for (const [a, b] of task.ratt) h.dot(a, b, false).ball(a, b).mark(a, b, 'ratt'); h.play(...lat); }, 0.9); ui.finish({ right: false }, 2.4);      // facit: kulan kommer fram och låter
    });
    task.auto = () => R.nar(() => h.press(...task.ratt[0]));
  },
});

// ---------- Sorten gtrharma: härma en kort slinga ----------
addSort('gtrharma', {
  label: 'Härma på gitarren', max: 4, weight: (step) => (step < 1 ? 1 : 2), range: INGA, meets: ['harma'], visat: (step) => harmaSteg(step).ljus,      // två toner går fort, tre och fyra tar 8 till 17 s
  make(step) {
    const { grupp, n, ljus } = harmaSteg(step), P = platsAv(GRUPP[grupp]), seq = []; let prev = null;
    while (seq.length < n) { const p = pick(P); if (p !== prev) { seq.push(p); prev = p; } }
    return { grupp, ljus, platser: P, seq, toner: seq.map((p) => tonAv(...p)) };
  },
  meet(task) { task.seq = [TON.C, TON.D]; task.platser = platsAv(GRUPP.cde); task.ljus = true; task.toner = task.seq.map((p) => tonAv(...p)); },
  render(task, ui) {
    const R = ram(ui, { visa: TRE }), h = R.h, q = ui.quiz, seq = task.seq, n = seq.length; let at = 0, slips = 0;
    for (const [s, f] of task.platser) h.ball(s, f);
    h.only(task.platser);
    // Slingan spelas. Första platsen lyser alltid (där börjar man), resten bara på de lätta stegen. Svarar med hur lång den är.
    const sound = (slow) => {
      const k = slow ? 1.6 : 1, gap = 0.7 * k, dur = 0.62 * k; A.warm(h.inst, task.toner); const t0 = A.now() + 0.06;
      seq.forEach(([s, f], i) => { A.note(h.inst, tonAv(s, f), { when: t0 + i * gap, dur, vel: 0.85 }); if (task.ljus || i === 0) { vid(q, () => h.ring(s, f, dur + 0.3).light(s, f), i * gap + 0.06); vid(q, () => h.light(s, f, false), i * gap + 0.06 + Math.min(dur, gap * 0.8)); } });
      ui.sounding((n - 1) * gap + dur); return (n - 1) * gap + dur;
    };
    const play = (slow, first) => {
      if (!first) q.stop(); R.las(); h.clear('lyser', 'tapme', 'fel'); const lead = first ? ui.lead : 0, total = (n - 1) * 0.7 * (slow ? 1.6 : 1) + 0.62 * (slow ? 1.6 : 1);
      q.later(() => sound(slow), lead); q.later(() => { at = 0; h.mark(...seq[0], 'tapme'); R.oppna(); }, lead + total + 0.1);
    };
    ui.listen((slow) => play(slow, false)); play(false, true);
    R.tryck((s, f) => {
      if (task.done) return;
      if (ar(seq[at], [s, f])) {
        h.clear('tapme'); ui.progress((at + 1) / n); if (++at < n) { if (task.guide) h.mark(...seq[at], 'tapme'); return; }
        h.enable(false); for (const p of seq) h.mark(...p, 'ratt'); return ui.finish(task.meet ? { meet: true } : { right: true }, 1);
      }
      if (task.guide) return;                                    // på möt-kortet kostar ett feltryck ingenting
      h.mark(s, f, 'fel').clear('tapme'); task.ljus = true;
      if (!slips++) { ui.slip(); ui.progress(0); R.las(); q.later(() => play(true, false), 0.9); return; }      // en gång till, långsamt och med ljus
      h.enable(false); q.later(() => { h.clear('fel'); sound(true); }, 0.9); ui.finish({ right: false, part: at / n }, 0.9 + (n - 1) * 1.12 + 1.3);      // facit: slingan spelas med ljus
    });
    task.auto = () => { const go = () => { if (task.done) return; R.nar(() => { h.press(...seq[at]); q.later(go, 0.45); }); }; go(); };
  },
});

// ---------- Gitarrens tråd ----------
// Från att höra att tjocka strängar är mörka, till tonerna i första läget och korta slingor. En ny sak i taget.
const R = (sort, step, text, ny = '', fran = 5, mot) => ({ sort, step, text, ny, fran, mot });
addTrad({ id: 'gitarr', namn: 'Gitarr', om: 'Från att höra att tjocka strängar låter mörkt, till att hitta C, D och E och fler toner i första läget och härma korta slingor.', steg: [
  R('strang', 0, 'Strängarna pekas ut en i taget, den tjockaste först. Tryck och hör hur tonen blir ljusare.', 'tjocka strängar låter mörkt, tunna ljust', 5, 'strangar'),
  R('strang', 0, 'En sträng låter utan att synas. Var det den tjockaste eller den tunnaste?', 'höra vilken sträng det var'),
  R('band', 0, 'Gå uppför den tunnaste strängen, band för band. Tonen blir ljusare för varje steg.', 'närmare kroppen blir tonen ljusare', 5, 'uppfor'),
  R('band', 0, 'En plats lyser och låter. Tryck på en plats på samma sträng som låter ljusare.'),
  // Jesper 2027-01-01: gitarren kommer in sent och långsamt, och det första den ska ge är att C, D och E finns där också.
  // Därför kommer tonerna på halsen före strängarnas namn.
  R('gtrhitta', 0, 'C, D och E sitter som kulor på halsen. Tryck på var och en och lyssna.', 'tonerna C, D och E på gitarren', 5, 'cde'),
  R('gtrhitta', 0, 'Tonen hörs först. Hitta C, D eller E. Kulorna sitter kvar.'),
  R('gtrharma', 0, 'Två toner spelas och lyser. Tryck på dem i samma ordning, med hjälp.', 'härma toner på halsen', 5, 'harma'),
  R('gtrharma', 0, 'Två toner bland C, D och E. Härma dem. Platserna lyser när de spelas.'),
  R('strangnamn', 0, 'Den tunnaste strängen låter och får sitt namn: E. Tryck på den.', 'strängen E (den tunna)', 5, 'e1'),
  R('strangnamn', 0, 'Nästa sträng heter B. Tryck på den.', 'strängen B', 5, 'b'),
  R('strang', 1, 'Tre strängar långt isär. Vilken lät?'),             // en fråga mellan möt-korten: aldrig fler än två i rad
  R('strangnamn', 0, 'Den tredje strängen heter G. Tryck på den.', 'strängen G', 5, 'g'),
  R('strangnamn', 0, 'Hitta E, B eller G bland de tre tunna strängarna. Namnen står som kulor vid huvudet.', '', 6),
  R('strang', 2, 'Tre strängar bredvid varandra (de tre tjocka eller de tre tunna). Vilken lät?', 'grannsträngar ligger närmare i ton', 6),
  R('band', 1, 'En plats lyser. Tryck på en ljusare eller en mörkare, det som bilden och rösten säger.', 'mörkare är åt huvudets håll', 6),
  R('gtrhitta', 1, 'Hitta C, D eller E. Nu sitter bara färgprickar på platserna.', 'bokstaven är borta, färgen är kvar', 6),
  R('strangnamn', 1, 'Hitta E, B eller G. Vid huvudet sitter bara färgen.', '', 6),
  R('gtrharma', 1, 'Tre toner bland C, D och E. Platserna lyser.', 'tre toner att hålla i huvudet', 6),
  R('band', 2, 'Två toner på samma sträng. Den första lyser, den andra hörs bara. Tryck på den sida dit tonen gick.', 'höra åt vilket håll tonen gick', 6),
  R('gtrhitta', 2, 'Hitta C, D eller E utan stöd. Alla platser går att trycka på.', 'inget stöd', 7),
  R('strangnamn', 2, 'Hitta E, B eller G utan namn vid huvudet.', '', 7),
  R('gtrhitta', 3, 'F och G kommer till på tunna E-strängen. Tryck på de två nya kulorna.', 'tonerna F och G', 6, 'fg'),
  R('gtrhitta', 3, 'Hitta en av fem toner, C till G. Kulorna sitter kvar.', '', 6),
  R('gtrharma', 2, 'Tre toner bland C, D och E. Bara den första platsen lyser, resten måste höras.', 'härma utan att se', 7),
  R('gtrhitta', 4, 'Fem toner med bara färgprickar.', '', 7),
  R('strang', 3, 'Alla sex strängarna. Vilken lät? Första felet är gratis: lyssna igen och jämför.', 'alla sex strängarna', 7),
  R('strangnamn', 3, 'Den fjärde strängen heter D. Tryck på den.', 'strängen D', 7, 'd'),
  R('strangnamn', 3, 'Hitta rätt bland fyra strängar. Namnen står vid huvudet.', '', 7),
  R('strangnamn', 4, 'Den femte strängen heter A. Tryck på den.', 'strängen A', 7, 'a'),
  R('strangnamn', 4, 'Hitta rätt bland fem strängar. Namnen står vid huvudet.', '', 7),
  R('strangnamn', 5, 'Den tjockaste strängen heter också E. Tryck på den.', 'två strängar heter E', 7, 'e6'),
  R('strangnamn', 5, 'Hitta rätt bland alla sex. Namnen står vid huvudet. De två E-strängarna skiljs åt på tjockleken.', '', 7),
  R('gtrhitta', 5, 'Fem toner utan stöd.', '', 8),
  R('gtrharma', 3, 'Tre toner bland fem (C till G). Bara den första platsen lyser.', 'fler toner att välja bland', 8),
  R('gtrhitta', 6, 'De lösa strängarna G och B är också toner, och A sitter på G-strängens andra band. Tryck på de tre nya kulorna.', 'tonerna G, A och B', 7, 'bga'),
  R('gtrhitta', 6, 'Hitta en av åtta toner. Kulorna sitter kvar. G finns på två ställen, båda är rätt.', '', 7),
  R('strangnamn', 6, 'Hitta rätt sträng bland alla sex, utan namn vid huvudet.', '', 8),
  R('gtrhitta', 7, 'Åtta toner med bara färgprickar.', '', 8),
  R('gtrharma', 4, 'Fyra toner bland fem. Bara den första platsen lyser.', 'fyra toner att hålla i huvudet', 8),
  R('gtrhitta', 8, 'Åtta toner utan stöd: hela första läget på de tre ljusa strängarna.', '', 8),
] });
