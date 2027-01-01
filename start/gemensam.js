// Det som spelen delar: spelarna, inloggningen och kollen efter nya versioner.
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

// ---------- Demo ----------
// Provspelaren med allt öppet, den fjärde platsen i båda spelen. Samma lås som i det engelska spelets main.js: den syns bara för ett
// konto, eller där den redan är upplåst, och den som har låst upp den i det ena spelet kommer in i det andra. Lösenordet står inte i koden.
const DEMO_HASH = '38ab8458', demoHash = (s) => { let x = 2166136261 >>> 0; for (const c of 'lv-demo|' + s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } for (let i = 0; i < 4000; i++) { x ^= x >>> 13; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 16; } return x.toString(16); };
const demoOppen = () => { try { return sessionStorage.getItem('lv-demo') === '1'; } catch { return false; } };
export const demoSyns = () => { const s = sync.status(); return s.signedIn || s.needsLogin || demoOppen(); };
export function lasUppDemo(fraga, felord = () => {}) {
  if (demoOppen()) return true; const ord = prompt(fraga); if (ord == null) return false; if (demoHash(ord) !== DEMO_HASH) { felord(); return false; }
  try { sessionStorage.setItem('lv-demo', '1'); } catch { /* går ändå */ } return true;
}

// ---------- Föräldrarutan ----------
const FEL = { 'invalid-credentials': 'Fel e-post eller lösenord.', 'not-member': 'Kontot gick inte att öppna just nu. Prova igen om en stund.', network: 'Inget nät just nu.', 'other-household': 'Enheten har redan ett annat kontos spelare. Logga in med det kontot.', 'has-players': 'Det kontot har redan egna spelare. Ta bort spelarna på den här enheten först, och logga sedan in.',
  exists: 'Det finns redan ett konto med den e-posten. Logga in i stället.', weak: 'Lösenordet är för enkelt. Välj ett längre.', 'bad-email': 'Kontrollera e-postadressen.', 'no-mail': 'Bekräftelsemejlet kunde inte skickas, så kontot blev inte skapat.', closed: 'Det går inte att skapa konton just nu.', busy: 'För många försök. Vänta några minuter.' };
const fel = (e) => FEL[e] || 'Det gick inte: ' + e;
// Ett nytt konto går att skapa när enheten inte redan hör till ett konto.
export const kanSkapaKonto = () => { const s = sync.status(); return !s.signedIn && !s.needsLogin && !s.bound; };
export const molnfarg = () => { const s = sync.status(); return !s.signedIn ? (s.needsLogin ? 'red' : 'grey') : s.pending || !s.online ? 'yellow' : 'green'; };
// lage: 'ny' visar registreringen, 'in' inloggningen. efter() ritar om sidan runt rutan, klar() är knappen Fortsätt när kontot är skapat.
export function foraldrar(box, efter = () => {}, { lage = 'in', msg = '', klar = null, mejl = '' } = {}) {
  const s = sync.status(), igen = (m, mer = {}) => foraldrar(box, efter, { lage, msg: m, klar, ...mer });
  if (!s.signedIn) {
    // Spelare som har skapats här utan konto följer med till ett nytt konto, men får aldrig blandas ihop med ett kontos egna spelare.
    const utan = !!localStorage.getItem(SKAPAD) && !s.bound, ny = lage === 'ny' && kanSkapaKonto();
    box.innerHTML = `${kanSkapaKonto() ? `<div class="flikar"><button class="${ny ? 'on' : ''}" data-l="ny">Skapa konto</button><button class="${ny ? '' : 'on'}" data-l="in">Logga in</button></div>` : ''}
      <p>${s.needsLogin ? 'Inloggningen har gått ut. Logga in igen, inget är förlorat.' : ny ? 'Med ett konto sparas allt i molnet, och barnen kan fortsätta på en annan platta eller telefon. Ett konto räcker för hela familjen och gäller i båda spelen.' : 'Logga in med kontots e-post och lösenord. Då kommer spelarna och deras framsteg hit.'}${ny && utan ? ' Spelarna ni redan har skapat här följer med.' : ''}</p>
      <form><input type="email" autocomplete="username" placeholder="E-post" aria-label="E-post" required><input type="password" autocomplete="${ny ? 'new-password' : 'current-password'}" placeholder="${ny ? 'Välj ett lösenord, minst 8 tecken' : 'Lösenord'}" aria-label="Lösenord" ${ny ? 'minlength="8" ' : ''}required><button class="btn">${ny ? 'Skapa konto' : 'Logga in'}</button></form><p class="msg"></p>
      ${ny ? '<p class="dim">En vuxen skapar kontot. Skriv upp lösenordet, för det går inte att återställa från spelet.</p>' : utan ? '<p class="dim">Spelarna här är skapade utan konto. Har kontot redan egna spelare måste de här tas bort först.</p><div class="acts"><button class="btn alt rensa">Ta bort spelarna här</button></div>' : ''}`;
    box.querySelectorAll('.flikar button').forEach((b) => { b.onclick = () => igen('', { lage: b.dataset.l, mejl: box.querySelector('input').value }); });
    box.querySelector('input').value = mejl;
    box.querySelector('form').onsubmit = async (e) => {
      e.preventDefault(); const [a, b] = box.querySelectorAll('input'), m = a.value.trim(), ord = b.value, knapp = box.querySelector('form .btn'); b.value = ''; knapp.disabled = true; box.querySelector('.msg').textContent = ny ? 'Skapar kontot...' : 'Loggar in...';
      const r = ny ? await sync.signUp(m, ord) : await sync.signIn(m, ord, { onlyEmpty: utan });
      if (r.confirm) return igen('Nästan klart! Öppna mejlet som kom, tryck på länken och logga sedan in här.', { lage: 'in', mejl: m });
      if (!r.ok) return igen(fel(r.error), { lage: r.error === 'exists' ? 'in' : lage, mejl: m });
      localStorage.removeItem(SKAPAD); igen(ny ? 'Kontot är klart! Nu sparas allt i molnet.' : 'Klart!'); efter();
    };
    const rensa = box.querySelector('.rensa'); if (rensa) rensa.onclick = async () => { if (!confirm('Ta bort alla spelare och deras framsteg från den här enheten? Det går inte att ångra.')) return; await sync.resetLocal({ force: true }); for (const k of ['larovarlden-spel-v4', 'musik-stad', SKAPAD]) localStorage.removeItem(k); location.reload(); };
  } else {
    box.innerHTML = `<p>Inloggad som <b class="vem"></b></p><p>Senast synkat: <b>${s.lastSyncAt ? new Date(s.lastSyncAt).toLocaleString('sv-SE') : 'aldrig'}</b><br>Väntar på att skickas: <b>${s.pending}</b></p>
      <p class="msg"></p><div class="acts">${klar ? '<button class="btn klar">Fortsätt</button>' : ''}<button class="btn${klar ? ' alt' : ''} synka">Synka nu</button><button class="btn alt ut">Logga ut</button></div><p class="dim">Namn och inställningar för varje barn finns i det engelska spelet, under molnet på sidan "Who is playing?".</p>`;
    box.querySelector('.vem').textContent = s.email || '';
    if (klar) box.querySelector('.klar').onclick = klar;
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
