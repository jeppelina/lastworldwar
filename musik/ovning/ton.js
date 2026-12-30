// Det övningsmodulerna delar om toner och tryck: namn, färger, kulor och små hjälpare.
// En namngiven ton har alltid samma färg, var den än visas (tangent, not, gitarrsträng): C röd, D orange, E gul, F grön,
// G turkos, A lila, B rosa. Samma färger som i musiklabbet och på färgade klangrör. Vi säger B, inte H.
export const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nameOf = (m) => NAMES[((Math.round(m) % 12) + 12) % 12];
export const isBlack = (m) => nameOf(m).length > 1;
const HUE = { C: '#e5484d', D: '#f08c2e', E: '#f2c933', F: '#7bc043', G: '#17a98f', A: '#7c5cf0', B: '#e052a0' }, DARK = { E: '#3a2c00', F: '#12320a' };
export const colorOf = (m) => HUE[nameOf(m)] || '#6b7190';
export const inkOf = (m) => DARK[nameOf(m)] || '#fff';
export const INK = '#1d1b2e';
// En kula med tonens färg och, om man vill, bokstaven i. Ritas som svg och tar den storlek som omgivningen ger den.
export const ballSvg = (m, { letter = true, cls = '' } = {}) => `<svg class="tonkula ${cls}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${colorOf(m)}" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="13.5" r="4.4" fill="#fff" opacity=".6"/>${letter ? `<text x="20" y="27" text-anchor="middle" font-size="19" font-weight="900" font-family="system-ui, sans-serif" fill="${inkOf(m)}">${nameOf(m)}</text>` : ''}</svg>`;

export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
export const shuffle = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
// Ett tryck som svarar direkt när fingret landar (inte när det lyfts), och som också svarar på ett vanligt click
// (testrobotar och tangentbord). fn får händelsen. Ett click från ett finger eller en mus (detail över noll) har redan
// räknats när fingret landade, hur länge det än hölls kvar: annars blir ett långt tryck två tryck.
export function tap(node, fn) {
  let down = 0;
  node.addEventListener('pointerdown', (e) => { down = performance.now(); e.preventDefault(); fn(e); });
  node.addEventListener('click', (e) => { if (e.detail > 0 || performance.now() - down < 1500) { down = 0; return; } fn(e); });
  return node;
}
// En modul lägger till sin egen stilmall, så att skalet runt omkring inte behöver känna till den.
export function addStyle(url) { const href = String(url); if ([...document.styleSheets].some((s) => s.href === href)) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
