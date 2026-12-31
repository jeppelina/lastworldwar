// Håller ljudet vid liv. Används av båda spelen (main.js här, och audio.js i musikspelet).
// En platta stänger av ljudet vid skärmlås, samtal, Siri och appbyte. Ibland går det inte att väcka igen: webbläsaren säger
// "suspended" eller "interrupted" för alltid, eller säger att ljudet går fast klockan står still eller inget hörs. Förut fick
// man starta om spelet då (Jesper 2026-12-31). Nu görs i stället en ny AudioContext vid nästa tryck.
//   ctx()    den AudioContext som används nu, eller null
//   nytt()   ska stänga den gamla och göra en ny
// En ny görs när ett tryck kommer och
//   - sidan har varit undangömd en stund (då kan ljudet vara tyst fast det säger att det går), eller
//   - ett tidigare tryck försökte väcka ljudet utan att lyckas, eller
//   - ljudklockan har stått still sedan förra trycket.
// Packar upp ett ljud i en egen ljudmotor som aldrig låter. Den som spelar kan ha somnat, och då blir uppackningen aldrig klar.
let packare = null;
export const packaUpp = (ab) => new Promise((ok, nej) => { packare ||= new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); const p = packare.decodeAudioData(ab, ok, nej); if (p && p.catch) p.catch(nej); });
// Väntar högst ms på p, annars ett fel. En hämtning som aldrig svarar får inte stoppa det som kommer efter.
export const hogst = (p, ms) => Promise.race([p, new Promise((_, nej) => setTimeout(() => nej(new Error('tog för lång tid')), ms))]);
const BORTA = 1500, VAKNA = 700;                       // ms undangömd innan ljudet görs om, och ms som en väckning får ta
export function ljudvakt({ ctx, nytt, logg = () => {} }) {
  let gomd = 0, gorOm = '', koll = 0, sist = null, senast = 0;
  const gar = (c) => c.state === 'running';
  const vack = (c) => { try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* stängd */ } };
  function byt(varfor) { gorOm = ''; sist = null; clearTimeout(koll); koll = 0; senast = performance.now(); logg(varfor); nytt(); const c = ctx(); if (c) vack(c); }
  function tryck(e) {
    const c = ctx(); if (!c) return; const n = performance.now();
    if (e.type === 'pointerdown' || e.type === 'keydown') {
      if (gorOm && n - senast > 1000) return byt(gorOm);
      if (gar(c)) {
        const t = c.currentTime; if (sist && sist.c === c && sist.t === t && n - sist.n > 400) return byt('still');
        if (!sist || sist.c !== c || sist.t !== t) sist = { c, t, n }; return;
      }
    }
    if (gar(c)) return;
    // Safari släpper bara fram ljudet när fingret lyfts (touchend, click), så väckningen prövas vid varje del av trycket.
    vack(c); sist = null;
    if (!koll && e.type !== 'pointerdown') koll = setTimeout(() => { koll = 0; const d = ctx(); if (d === c && !gar(c) && !document.hidden) gorOm = c.state; }, VAKNA);
  }
  for (const typ of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(typ, tryck, { capture: true, passive: true });
  const bort = () => { if (!gomd) gomd = Date.now(); };       // Date: den andra klockan kan stå still medan plattan sover
  const fram = () => { const c = ctx(); if (gomd && c && Date.now() - gomd > BORTA) gorOm = 'borta'; gomd = 0; sist = null; if (c && !gar(c)) vack(c); };
  document.addEventListener('visibilitychange', () => (document.hidden ? bort() : fram())); addEventListener('pagehide', bort); addEventListener('pageshow', fram);
  // kolla(): samma sak från ett tryck som inte syns här (kartan är en egen ram). Svarar true om ljudet gjordes om.
  return { kolla() { if (!gorOm || !ctx()) return false; byt(gorOm); return true; } };
}
