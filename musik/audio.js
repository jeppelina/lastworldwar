// Musiklabbet: uppspelning med Web Audio. Ljuden räknas fram av synth.js, sparas som buffertar och läggs ut på ljudklockan.
// En enda AudioContext, en gemensam utgång med kompressor (så att ackord inte spricker) och lite rumsklang.
import * as S from './synth.js';
import { ljudvakt, packaUpp } from '../ljudvakt.js';

let ctx = null, master = null, send = null, tyst = false, rum = null, vakt = null;
let omFn = null; export const onOm = (fn) => { omFn = fn; };           // får veta varför ljudet gjordes om
// Framräknade ljud sparas, men bara så många som får plats: en platta med lite minne låser sig eller startar om sidan.
const cache = new Map(), live = new Set(), TAK = 60e6; let vikt = 0;
const KEY = 'musik-sound';
// Valen på sidan Sounds: trumset, bas, gitarr och tangenter. De gäller i hela labbet.
export const prefs = Object.assign({ kit: 'tight', bass: 'bass', gtr: 'crunch', keys: 'piano', vol: 0.9 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
export function setPref(k, v) { prefs[k] = v; localStorage.setItem(KEY, JSON.stringify(prefs)); if (k === 'vol' && master) master.gain.value = v; if (ctx && isSampled(v)) loadSamples(v); }
// Hur starkt varje instrument ligger i mixen, och hur mycket rumsklang det får.
const GAIN = { upright: 0.9, gclean: 0.75, gdist: 0.55, growly: 0.85, cflute: 0.38, trumpet: 0.55, violin: 0.5, cello: 0.55, dbass: 0.9, tsax: 0.42, accordion: 0.55, harp: 0.9, piano: 0.8, epiano: 0.6, guitar: 0.9, crunch: 0.55, heavy: 0.5, bass: 0.75, sbass: 0.42, organ: 0.42, flute: 0.5, brass: 0.42, lead: 0.34 };
const ROOM = { upright: 0.14, gclean: 0.16, gdist: 0.1, growly: 0.02, cflute: 0.2, trumpet: 0.16, violin: 0.18, cello: 0.16, dbass: 0.04, tsax: 0.12, accordion: 0.1, harp: 0.18, piano: 0.16, epiano: 0.18, guitar: 0.16, crunch: 0.1, heavy: 0.1, bass: 0.02, sbass: 0.02, organ: 0.14, flute: 0.22, brass: 0.18, lead: 0.14 };
const DGAIN = { kick: 0.95, snare: 0.7, hat: 0.3, openHat: 0.3, clap: 0.6, tom: 0.7, crash: 0.4, cowbell: 0.45, shaker: 0.4, tick: 0.5, tock: 0.4 };
const DROOM = { snare: 0.1, clap: 0.14, tom: 0.1, crash: 0.12 };
const HELD = { organ: 1, flute: 1, brass: 1, lead: 1 };       // toner som hålls ut i stället för att klinga av

// ---------- Inspelade ljud ----------
// Fria inspelningar (CC0) i samples/, gjorda av samples-build.mjs. De hämtas först när de är valda på sidan Sounds.
// Tills de är hämtade, eller om hämtningen misslyckas, spelas det framräknade ljudet i FALLBACK i stället.
// De åtta sista (flöjt till harpa) används av tråden Klang (ovning/klang.js), som väntar på inspelningen: reservljudet låter
// inte som instrumentet och är bara till för att inget ska bli tyst om hämtningen misslyckas.
const FALLBACK = { upright: 'piano', gclean: 'guitar', gdist: 'crunch', growly: 'bass', cflute: 'flute', trumpet: 'brass', violin: 'lead', cello: 'organ', dbass: 'bass', tsax: 'brass', accordion: 'organ', harp: 'guitar' }, KITBACK = { rusty: 'rock' };
const RELEASE = { upright: 0.18, gclean: 0.07, gdist: 0.06, growly: 0.07, cflute: 0.12, trumpet: 0.1, violin: 0.15, cello: 0.18, dbass: 0.1, tsax: 0.12, accordion: 0.1, harp: 0.3 };
const BASE = new URL('./samples/', import.meta.url);
let manifest = null, manifestP = null;
const sbuf = new Map(), sstate = new Map(), swait = new Map(); let hatFlip = 0;
const getManifest = () => manifestP || (manifestP = fetch(new URL('manifest.json', BASE)).then((r) => { if (!r.ok) throw new Error('manifest ' + r.status); return r.json(); }).then((m) => (manifest = m)));
export const decode = packaUpp;       // går också när ljudet har somnat
// 'none', 'loading', 'ready' eller 'error' för ett inspelat instrument eller trumset.
export const sampleState = (id) => sstate.get(id) || 'none';
export const isSampled = (id) => id in FALLBACK || id in KITBACK;
export function loadSamples(id) {
  if (!isSampled(id) || !ctx) return Promise.resolve(false);
  if (swait.has(id)) return swait.get(id);
  sstate.set(id, 'loading');
  const p = getManifest().then((m) => {
    const files = m.inst[id] ? m.inst[id].notes.map((n) => n.file) : Object.values(m.kits[id].drums);
    return Promise.all(files.map((f) => sbuf.has(f) ? 0 : fetch(new URL(f, BASE)).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }).then(decode).then((b) => sbuf.set(f, b))));
  }).then(() => { sstate.set(id, 'ready'); return true; }).catch((e) => { console.warn('Inspelade ljud gick inte att hämta:', id, e); sstate.set(id, 'error'); swait.delete(id); return false; });
  swait.set(id, p); return p;
}
// Hämta det som är valt just nu (anropas när ljudet slås på och när ett val ändras).
export const loadChosen = () => Promise.all([prefs.kit, prefs.bass, prefs.gtr, prefs.keys].filter(isSampled).map(loadSamples));
// En inspelad ton: närmaste inspelning spelas lite fortare eller långsammare så att tonhöjden blir rätt.
function sampled(inst, midi, o) {
  const { when = 0, dur = 0, vel = 0.8, gain = 1 } = o, notes = manifest.inst[inst].notes;
  let best = notes[0]; for (const n of notes) if (Math.abs(n.midi - midi) < Math.abs(best.midi - midi)) best = n;
  const fix = Math.max(-25, Math.min(25, best.cents)), rate = Math.pow(2, (midi - best.midi - fix / 100) / 12);
  return fire(sbuf.get(best.file), { when, dur: o.mute ? 0.09 : dur, rate, release: RELEASE[inst], gain: (GAIN[inst] || 0.5) * gain * (0.35 + 0.8 * vel), room: ROOM[inst] || 0.1 });
}

export const ready = () => !!ctx && ctx.state === 'running';
export const now = () => (ctx ? ctx.currentTime : 0);
export const context = () => ctx;
export const output = () => master;       // hit kopplas annat ljud (rösten), så att volym och tyst läge gäller det också
// Ljudet: en utgång med kompressorer och rumsklang. Görs om från början när plattan har stängt av det gamla (ljudvakt.js).
// Ljud som redan är framräknade fungerar i den nya också.
function bygg() {
  const AC = window.AudioContext || window.webkitAudioContext, gammal = ctx; ctx = new AC({ latencyHint: 'interactive' });
  if (gammal) { for (const h of live) { try { h.src.onended = null; h.src.stop(); } catch { /* redan slut */ } } live.clear(); try { gammal.close().catch(() => {}); } catch { /* redan stängd */ } }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* äldre iOS */ }   // låter också när tyst-knappen är på
  master = ctx.createGain(); master.gain.value = tyst ? 0 : prefs.vol;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
  if (!rum || rum.sampleRate !== ctx.sampleRate) { rum = ctx.createBuffer(2, Math.round(1.3 * ctx.sampleRate), ctx.sampleRate); rum.copyToChannel(S.room(ctx.sampleRate, 1.3, 5), 0); rum.copyToChannel(S.room(ctx.sampleRate, 1.3, 6), 1); }
  const conv = ctx.createConvolver(); conv.buffer = rum; send = ctx.createGain(); send.gain.value = 1; send.connect(conv); conv.connect(master);
}
// Måste anropas från ett tryck: webbläsaren släpper inte fram ljud annars.
export function unlock() {
  if (!ctx) { bygg(); vakt = ljudvakt({ ctx: () => ctx, nytt: bygg, logg: (varfor) => { if (omFn) omFn(varfor); } }); loadChosen(); }
  else vakt.kolla();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});      // också efter ett samtal eller appbyte ('interrupted' i Safari)
  return ctx;
}
function buffer(key, make) {
  let b = cache.get(key);
  if (b) { cache.delete(key); cache.set(key, b); return b; }                 // det som används sist ligger sist
  return spara(key, make(ctx.sampleRate));
}
function spara(key, x) {
  const b = ctx.createBuffer(1, x.length, ctx.sampleRate); b.copyToChannel(x, 0); cache.set(key, b); vikt += b.length * 4;
  for (const [k, g] of cache) { if (vikt <= TAK || k === key) break; cache.delete(k); vikt -= g.length * 4; }
  return b;
}
// Räknar fram ett ljud i en egen tråd, så att bilden inte stannar medan det pågår (en pianoton tar 50 till 100 ms på en platta).
// Går det inte att starta en tråd räknas ljudet fram här i stället.
let trad, tradNr = 0; const svar = new Map();
function iBakgrunden(key, vad, ...arg) {
  if (!ctx || cache.has(key)) return Promise.resolve();
  if (trad === undefined) try {
    trad = new Worker(new URL('./synth.js', import.meta.url), { type: 'module' });
    trad.onmessage = (e) => { const f = svar.get(e.data.nr); svar.delete(e.data.nr); if (f) f(e.data.x); };
    trad.onerror = () => { trad = null; for (const f of svar.values()) f(null); svar.clear(); };
  } catch { trad = null; }
  const sr = ctx.sampleRate, klar = (x) => { if (ctx && !cache.has(key) && ctx.sampleRate === sr) { if (x) spara(key, x); else buffer(key, (r) => (vad === 'drum' ? S.drum(r, ...arg) : S.render(r, ...arg))); } };
  if (!trad) return new Promise((r) => setTimeout(r)).then(() => klar(null));
  return new Promise((r) => { const nr = ++tradNr; svar.set(nr, r); trad.postMessage({ nr, vad, arg: [sr, ...arg] }); }).then(klar);
}
// Spela en buffert. dur = hur länge tonen hålls innan den släpps (annars klingar den ut själv).
function fire(buf, { when = 0, gain = 1, dur = 0, room = 0, release = 0.09, rate = 1 } = {}) {
  const t = Math.max(when || 0, ctx.currentTime + 0.005), src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf; src.playbackRate.value = rate; g.gain.setValueAtTime(gain, t); src.connect(g); g.connect(master);
  let r = null; if (room > 0) { r = ctx.createGain(); r.gain.value = room; g.connect(r); r.connect(send); }
  src.start(t);
  if (dur && dur < buf.duration / rate - release) { g.gain.setValueAtTime(gain, t + dur); g.gain.setTargetAtTime(0, t + dur, release / 3); src.stop(t + dur + release * 2); }
  const h = { src, g, t, end: t + (dur || buf.duration / rate), stop(at = ctx.currentTime) { try { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, 0.02); src.stop(at + 0.12); } catch { /* redan slut */ } } };
  live.add(h); src.onended = () => { live.delete(h); g.disconnect(); if (r) r.disconnect(); };
  return h;
}
// Byter ut de allmänna namnen mot det som är valt på sidan Sounds.
const alias = (inst) => (inst === 'keys' ? prefs.keys : inst === 'gtr' ? prefs.gtr : inst === 'bassline' ? prefs.bass : inst);
// En ton. inst: piano, epiano, guitar, crunch, heavy, bass, sbass, organ, flute, brass, lead, eller keys / gtr / bassline.
export function note(inst, midi, o = {}) {
  if (!ctx) return null; inst = alias(inst);
  if (inst in FALLBACK) {
    if (sampleState(inst) !== 'ready') { loadSamples(inst); inst = FALLBACK[inst]; }
    else if (Array.isArray(midi)) { const t = Math.max(o.when || 0, ctx.currentTime + 0.005), k = 1.25 / Math.sqrt(midi.length); const hs = midi.map((m, i) => sampled(inst, m, { ...o, when: t + i * 0.008, gain: (o.gain || 1) * k })); return { ...hs[0], stop: (at) => hs.forEach((x) => x.stop(at)) }; }
    else return sampled(inst, midi, o);
  }
  const { when = 0, dur = 0, vel = 0.8, gain = 1 } = o, held = HELD[inst], d = held ? Math.max(0.15, Math.ceil((dur || 0.5) * 20) / 20) : 0;
  const key = `${inst}:${[].concat(midi).join('.')}:${d}:${o.mute ? 'm' : ''}`;
  const buf = buffer(key, (sr) => S.render(sr, inst, midi, d, { vel: 0.8, mute: o.mute }));
  return fire(buf, { when, dur: held ? 0 : dur, gain: (GAIN[inst] || 0.5) * gain * (0.35 + 0.8 * vel), room: ROOM[inst] || 0.1 });
}
// Ett ackord. Gitarrerna räknas som ett enda ljud (strängarna förvrängs tillsammans), övriga som en ton i taget.
export function chord(inst, midis, o = {}) {
  if (!ctx) return []; inst = alias(inst);
  if (inst === 'guitar' || inst === 'crunch' || inst === 'heavy') return [note(inst, midis, o)];
  if ((inst === 'gclean' || inst === 'gdist') && sampleState(inst) !== 'ready') return [note(inst, midis, o)];      // reservljudet räknas som ett enda ackord
  const { when = 0, strum = 0 } = o, t = Math.max(when, ctx.currentTime + 0.005), k = 1 / Math.sqrt(midis.length);
  return midis.map((m, i) => note(inst, m, { ...o, when: t + i * strum, gain: (o.gain || 1) * k * 1.25 }));
}
export function drum(name, o = {}) {
  if (!ctx) return null;
  const { when = 0, vel = 1, rate = 1 } = o; let kit = o.kit || prefs.kit;
  if (kit in KITBACK) {
    const set = sampleState(kit) === 'ready' ? manifest.kits[kit].drums : (loadSamples(kit), null);
    const key = name === 'hat' && set ? (hatFlip++ % 2 ? 'hat2' : 'hat') : name;      // två olika slag på hi-hat, så att den inte låter som en maskin
    if (set && set[key]) return fire(sbuf.get(set[key]), { when, gain: (DGAIN[name] || 0.5) * vel, room: DROOM[name] || 0.03, rate });
    kit = KITBACK[kit];
  }
  const buf = buffer(`d:${kit}:${name}`, (sr) => S.drum(sr, name, kit));
  return fire(buf, { when, gain: (DGAIN[name] || 0.5) * vel, room: DROOM[name] || 0.03, rate });
}
// Tyst läge utan att ändra det sparade valet (för automatiska prov).
export function mute(on) { tyst = on; if (master) master.gain.value = on ? 0 : prefs.vol; }
export function stopAll() { for (const h of [...live]) h.stop(); }
// Räkna fram ljud i förväg i bakgrunden, så att första tonen inte hackar. list = [[inst, midi], ...] eller ['d', namn].
export async function prepare(list) {
  if (!ctx) return;
  for (const [inst, m] of list) { if (inst === 'd') { if (!(prefs.kit in KITBACK)) await iBakgrunden(`d:${prefs.kit}:${m}`, 'drum', m, prefs.kit); } else { const i = alias(inst); if (!HELD[i] && !(i in FALLBACK)) await iBakgrunden(`${i}:${[].concat(m).join('.')}:0:`, 'ton', i, m, 0, { vel: 0.8 }); } }
}
// Räkna fram toner genast (om de inte redan finns), så att en följd av toner kan läggas i takt efteråt. Utan det räknas
// varje ny ton fram i samma stund som den ska spelas, och på en långsam platta kommer tonerna då för sent och i otakt.
export function warm(inst, midis) {
  if (!ctx) return; let i = alias(inst);
  if (i in FALLBACK) { if (sampleState(i) === 'ready') return; i = FALLBACK[i]; }
  if (HELD[i]) return;
  for (const m of [].concat(midis)) buffer(`${i}:${m}:0:`, (sr) => S.render(sr, i, m, 0, { vel: 0.8 }));
}
export const warmed = (inst, midi) => { let i = alias(inst); if (i in FALLBACK) { if (sampleState(i) === 'ready') return true; i = FALLBACK[i]; } return cache.has(`${i}:${midi}:0:`); };
// Små gränssnittsljud. De är korta och ljusa eller dova, så att de inte blandas ihop med uppgiftens toner.
export function fx(kind) {
  if (!ctx) return; const t = ctx.currentTime + 0.01;
  if (kind === 'right') { note('epiano', 88, { when: t, dur: 0.12, gain: 0.5 }); note('epiano', 95, { when: t + 0.09, dur: 0.25, gain: 0.5 }); }
  else if (kind === 'wrong') { drum('tom', { when: t, vel: 0.6, rate: 0.55 }); }
  else if (kind === 'tap') drum('tock', { when: t, vel: 0.5 });
  else if (kind === 'place') drum('tick', { when: t, vel: 0.35 });
  else if (kind === 'win') [72, 76, 79, 84, 88].forEach((m, i) => note('epiano', m, { when: t + i * 0.09, dur: 0.5, gain: 0.6 }));
}
// När hörs det som ligger på ljudklockan? Används för att bedöma tryck i takt.
// heard() = den tid på ljudklockan som just nu kommer ur högtalaren, enligt webbläsaren.
// Webbläsarens egen uppgift (getOutputTimestamp) används bara när den är rimlig: det som hörs ska ligga strax efter ljudklockan.
// På en del enheter ger den en tid som är fel med flera sekunder, och då står en uppgift i takt still eller rusar (2026-12-30).
export function heard(perf = performance.now()) {
  if (!ctx) return 0;
  const nu = performance.now(), sedan = (perf - nu) / 1000;
  try {
    const ts = ctx.getOutputTimestamp();
    if (ts && ts.performanceTime > 0) { const h = ts.contextTime + (nu - ts.performanceTime) / 1000, efter = ctx.currentTime - h; if (efter > -0.1 && efter < 1) return h + sedan; }
  } catch { /* stöds inte */ }
  return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) + sedan;
}
export const latency = () => (ctx ? { base: ctx.baseLatency || 0, out: ctx.outputLatency || 0, sr: ctx.sampleRate } : null);

// En slinga i takt. Ljuden läggs ut en bit i förväg på ljudklockan (standardmetoden), så takten håller även om sidan hackar.
// onStep(steg, tid) lägger ut stegets ljud. onDraw(steg) anropas ungefär när steget hörs, för att flytta markören.
export class Loop {
  constructor({ bpm = 100, steps = 8, div = 2, onStep, onDraw }) { Object.assign(this, { bpm, steps, div, onStep, onDraw }); this.on = false; this.timers = new Set(); }
  get stepDur() { return 60 / this.bpm / this.div; }
  start(delay = 0.12) {
    if (this.on) return this; unlock(); this.on = true; this.step = 0; this.count = 0; this.next = ctx.currentTime + delay; this.t0 = this.next;
    this.iv = setInterval(() => this.tick(), 25); this.tick(); return this;
  }
  tick() {
    if (this.next > ctx.currentTime + 1) this.next = ctx.currentTime + 0.05;      // ljudet gjordes om och klockan började om från noll
    while (this.on && this.next < ctx.currentTime + 0.14) {
      const s = this.step, n = this.count, t = this.next;
      if (this.onStep) this.onStep(s, t, n);
      if (this.onDraw) { const id = setTimeout(() => { this.timers.delete(id); if (this.on) this.onDraw(s, n); }, Math.max(0, (t - ctx.currentTime) * 1000)); this.timers.add(id); }
      this.next += this.stepDur; this.step = (s + 1) % this.steps; this.count = n + 1;
    }
  }
  stop() { if (!this.on) return; this.on = false; clearInterval(this.iv); for (const id of this.timers) clearTimeout(id); this.timers.clear(); stopAll(); }
}
// Timers som hör till en uppgift: allt städas bort när barnet går vidare.
export function scope() {
  const ids = new Set(); let dead = false;
  return {
    get dead() { return dead; },
    at(ms, fn) { const id = setTimeout(() => { ids.delete(id); if (!dead) fn(); }, ms); ids.add(id); return id; },
    wait(ms) { return new Promise((res) => { const id = setTimeout(() => { ids.delete(id); if (!dead) res(); }, ms); ids.add(id); }); },
    // Kör fn när ljudklockan når tiden t.
    when(t, fn) { return this.at(Math.max(0, (t - now()) * 1000), fn); },
    cancel() { dead = true; for (const id of ids) clearTimeout(id); ids.clear(); },
  };
}
export { S };
