// Det som spelen delar: spelarna, inloggningen, låset till musikspelet och kollen efter nya versioner.
// Startsidan (index.html här bredvid) och musikspelet använder den. Det engelska spelet har samma inloggning i sin main.js, och
// eftersom allt ligger i samma händelselogg på enheten räcker det att logga in på ett ställe.
import * as sync from '../sync.js';
import { SYNC_CONFIG } from '../sync-config.js';
import { xpToLevel } from '../catalog.js';
export { sync };

export const PID = ['p1', 'p2', 'p3'];                  // samma ordning som i det engelska spelet. Namnen står aldrig i koden.
const LOOKS = [{ skin: '#f3c7a2', hair: '#6b4426', style: 'spiky' }, { skin: '#f0bd93', hair: '#e9c463', style: 'short' }, { skin: '#e9b48c', hair: '#b5532a', style: 'bowl' }];
const STANDARD = /^Player \d$/;                         // det engelska spelets namn innan någon har skrivit ett eget
const lokal = () => { try { return JSON.parse(localStorage.getItem('larovarlden-spel-v4')).profiles || []; } catch { return []; } };      // det engelska spelets kopia på enheten
export const borja = () => sync.init({ ...SYNC_CONFIG, xpToLevel });

// Barnets namn och utseende: det senaste ur loggen, annars det som det engelska spelet har sparat på enheten.
export function spelare(i) {
  let namn = '', look = null;
  for (const e of sync.eventsFor(PID[i])) { const p = e.payload || {}; if (e.type === 'prefs' && p.name) namn = STANDARD.test(p.name) ? '' : p.name; else if (e.type === 'look' && p.skin) look = p; }
  const l = lokal()[i] || {}; if (!namn && l.name && !STANDARD.test(l.name)) namn = l.name;
  return { namn, look: look || (l.look && l.look.skin ? l.look : LOOKS[i]) };
}
// Vilka av de tre platserna som har en spelare. En familj som är ny här har ingen, och skapar sina egna på startsidan.
// En plats räknas som spelare när den har ett namn eller när någon har spelat på den.
const SPELAT = { stage: 1, words: 1, look: 1, buy: 1, mini: 1 };
export const finns = (i) => { const l = lokal()[i]; return !!spelare(i).namn || sync.eventsFor(PID[i]).some((e) => SPELAT[e.type]) || sync.eventsFor('m' + (i + 1)).some((e) => (e.payload || {}).xp) || !!(l && l.done && Object.keys(l.done).length); };
export const aktiva = () => [0, 1, 2].filter(finns);
// Skapar en spelare på första lediga plats. Det blir samma händelser som när föräldern skriver ett namn i det engelska spelet.
export const SKAPAD = 'lv-skapad';                       // satt på en enhet där spelare har skapats utan konto
export function skapa({ namn, look, laser }) {
  const i = [0, 1, 2].find((n) => !finns(n)); if (i === undefined) return -1;
  sync.record(PID[i], 'look', look); sync.record(PID[i], 'prefs', { reading: laser, name: namn, young: !laser }); if (!sync.status().signedIn) try { localStorage.setItem(SKAPAD, '1'); } catch { /* går ändå */ } return i;
}
const VALD = 'lv-spelare';
export const vald = () => { const n = +localStorage.getItem(VALD); return n >= 0 && n < 3 ? n : 0; };
export const valj = (i) => { try { localStorage.setItem(VALD, i); } catch { /* går ändå */ } };

// ---------- Låset ----------
// Ett lätt lås, inget riktigt skydd: sidan är publik och koden går att läsa. Lösenordet står inte här, bara en kontrollsumma.
// Stora och små bokstäver och mellanslag spelar ingen roll, eftersom iPadens tangentbord gärna byter till stor bokstav.
const LAS = '-3735c07b', NYCKEL = 'lv-musik-las';
const summa = (s) => { let x = 2166136261 >>> 0; for (const c of 'lv-musik|' + String(s).replace(/\s/g, '').toLowerCase()) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } for (let i = 0; i < 4000; i++) { x ^= x >>> 13; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 16; } return x.toString(16); };
export const musikOppen = () => localStorage.getItem(NYCKEL) === LAS;
export function lasUpp(ord) { if (summa(ord) !== LAS) return false; try { localStorage.setItem(NYCKEL, LAS); } catch { /* frågas igen nästa gång */ } return true; }

// ---------- Föräldrarutan ----------
const FEL = { 'invalid-credentials': 'Fel e-post eller lösenord.', 'not-member': 'Kontot är inte kopplat till hushållet än.', network: 'Inget nät just nu.', 'other-household': 'Enheten har redan ett annat hushålls framsteg.' };
const fel = (e) => FEL[e] || 'Det gick inte: ' + e;
export const molnfarg = () => { const s = sync.status(); return !s.signedIn ? (s.needsLogin ? 'red' : 'grey') : s.pending || !s.online ? 'yellow' : 'green'; };
export function foraldrar(box, efter = () => {}, msg = '') {
  const s = sync.status(), igen = (m) => foraldrar(box, efter, m);
  // Spelare som har skapats här utan konto får aldrig blandas ihop med ett kontos spelare (de har samma platser i loggen).
  if (!s.signedIn && localStorage.getItem(SKAPAD)) {
    box.innerHTML = `<p>Spelarna är skapade på den här enheten, och allt sparas här. Lägg gärna sidan på hemskärmen, så rensar inte enheten sparningen.</p>
      <p class="dim">Har ni redan ett konto? Då måste spelarna på den här enheten tas bort innan ni loggar in.</p><p class="msg"></p><div class="acts"><button class="btn alt rensa">Ta bort spelarna här</button></div>`;
    box.querySelector('.rensa').onclick = async () => { if (!confirm('Ta bort alla spelare och deras framsteg från den här enheten? Det går inte att ångra.')) return; await sync.resetLocal({ force: true }); for (const k of ['larovarlden-spel-v4', 'musik-stad', SKAPAD, VALD]) localStorage.removeItem(k); location.reload(); };
  } else if (!s.signedIn) {
    box.innerHTML = `<p>${s.needsLogin ? 'Inloggningen har gått ut. Logga in igen, inget är förlorat.' : 'Logga in med hushållskontot, samma som i det engelska spelet. Då kommer spelarnas namn och framsteg hit, och allt sparas i båda spelen.'}</p>
      <form><input type="email" autocomplete="username" placeholder="E-post" required><input type="password" autocomplete="current-password" placeholder="Lösenord" required><button class="btn">Logga in</button></form><p class="msg"></p>`;
    box.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const [a, b] = box.querySelectorAll('input'), mejl = a.value.trim(), ord = b.value; b.value = ''; igen('Loggar in...'); const r = await sync.signIn(mejl, ord); if (r.ok) await sync.sync(); igen(r.ok ? 'Klart!' : fel(r.error)); efter(); };
  } else {
    box.innerHTML = `<p>Inloggad som <b class="vem"></b></p><p>Senast synkat: <b>${s.lastSyncAt ? new Date(s.lastSyncAt).toLocaleString('sv-SE') : 'aldrig'}</b><br>Väntar på att skickas: <b>${s.pending}</b></p>
      <p class="msg"></p><div class="acts"><button class="btn synka">Synka nu</button><button class="btn alt ut">Logga ut</button></div><p class="dim">Namn och inställningar för varje barn finns i det engelska spelet, under molnet på sidan "Who is playing?".</p>`;
    box.querySelector('.vem').textContent = s.email || '';
    box.querySelector('.synka').onclick = async () => { igen('Synkar...'); const r = await sync.sync(); igen(r.ok ? `Klart. Skickade ${r.sent}, hämtade ${r.received}.` : fel(r.error)); efter(); };
    box.querySelector('.ut').onclick = async () => { if (confirm('Logga ut? Framstegen ligger kvar på enheten.')) { await sync.signOut(); igen(''); efter(); } };
  }
  box.querySelector('.msg').textContent = msg;
}

// ---------- Nya versioner, som i det engelska spelet ----------
// ledig() svarar om sidan får laddas om just nu (aldrig mitt i en strid).
export function vakta(ledig = () => true) {
  let bygge = null; const url = new URL('../version.json', import.meta.url);
  const kolla = async () => { try { const r = await fetch(url + '?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const b = (await r.json()).build; if (!bygge) bygge = b; else if (b !== bygge && ledig()) location.reload(); } catch { /* inget nät */ } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kolla(); }); setInterval(kolla, 30 * 60 * 1000); kolla();
  if (location.protocol === 'https:' && 'serviceWorker' in navigator) navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
}
// Helskärm på iPad och Android. Kräver ett tryck.
export function helskarm() {
  if (navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || !matchMedia('(pointer: coarse)').matches) return;
  const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) try { const r = f.call(el); if (r && r.catch) r.catch(() => {}); } catch { /* går ändå */ }
}
