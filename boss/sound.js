// Ljuden till The Iron Stomper: dova steg, åska, vrål, hydraulik och en mörk ton under filmen. Allt skapas direkt i
// webbläsaren (inga ljudfiler). sound(ctx, kind, opt) spelar ett ljud och returnerar en funktion som tystar det i förtid.
let NOISE = null;
function noise(ctx) { if (NOISE && NOISE.sampleRate === ctx.sampleRate) return NOISE; const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (NOISE = b); }
export function sound(ctx, kind, o = {}) {
  const t = ctx.currentTime + 0.01, out = ctx.createGain(), vol = o.vol ?? 1, stops = []; out.gain.value = vol; out.connect(ctx.destination);
  const env = (g, at, up, len, peak) => { g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + at + up); g.gain.exponentialRampToValueAtTime(0.0001, t + at + len); };
  const tone = (f0, f1, at, len, type, peak, up = 0.01) => { const s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t + at); s.frequency.exponentialRampToValueAtTime(Math.max(8, f1), t + at + len); env(g, at, up, len, peak); s.connect(g); g.connect(out); s.start(t + at); s.stop(t + at + len + 0.05); stops.push(s); return s; };
  const hiss = (type, f0, f1, q, at, len, peak, up = 0.01) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(ctx); s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + len); env(g, at, up, len, peak); s.connect(f); f.connect(g); g.connect(out); s.start(t + at, Math.random()); s.stop(t + at + len + 0.05); stops.push(s); };
  if (kind === 'thump') { tone(92, 34, 0, 0.55, 'sine', 0.55, 0.006); tone(170, 60, 0, 0.12, 'triangle', 0.22, 0.004); hiss('lowpass', 420, 70, 0.7, 0, 0.5, 0.35, 0.005); }
  else if (kind === 'slam') { tone(110, 26, 0, 0.9, 'sine', 0.7, 0.005); tone(300, 70, 0, 0.16, 'square', 0.1, 0.004); hiss('lowpass', 1600, 70, 0.7, 0, 0.9, 0.55, 0.004); hiss('bandpass', 2600, 900, 3, 0.02, 0.35, 0.12); }
  else if (kind === 'thunder') { hiss('lowpass', 3200, 90, 0.5, 0, 2.2, 0.5, 0.01); hiss('lowpass', 240, 60, 0.9, 0.25, 2.6, 0.5, 0.2); tone(60, 28, 0.05, 1.6, 'sine', 0.35, 0.03); }
  else if (kind === 'eyes') { tone(70, 420, 0, 0.7, 'sawtooth', 0.06, 0.4); tone(880, 860, 0.45, 1.2, 'sine', 0.05, 0.02); tone(1320, 1290, 0.45, 0.9, 'sine', 0.025, 0.02); }
  else if (kind === 'servo') { tone(140, 260, 0, 0.35, 'sawtooth', 0.045, 0.05); hiss('bandpass', 1400, 2600, 5, 0, 0.3, 0.05, 0.08); }
  else if (kind === 'steam') hiss('highpass', 2400, 4200, 0.7, 0, 0.8, 0.1, 0.05);
  else if (kind === 'guns') { for (let i = 0; i < 14; i++) { hiss('lowpass', 2400, 300, 0.8, i * 0.075, 0.09, 0.26, 0.003); tone(190, 70, i * 0.075, 0.07, 'square', 0.07, 0.003); } }
  else if (kind === 'whirr') tone(90, 620, 0, 0.55, 'sawtooth', 0.05, 0.3);
  else if (kind === 'shut') { tone(420, 32, 0, 1.4, 'sawtooth', 0.12, 0.02); tone(210, 18, 0.1, 1.5, 'square', 0.05, 0.02); }
  else if (kind === 'roar') {      // vrålet: två vassa toner som darrar, genom ett filter som öppnas som en käft
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), w = ctx.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 4); } w.curve = c; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1300, t + 0.35); f.frequency.exponentialRampToValueAtTime(240, t + 1.7); env(g, 0, 0.12, 1.8, 0.55);
    for (const [a, b] of [[74, 46], [78, 43], [149, 90]]) { const s = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(a, t); s.frequency.exponentialRampToValueAtTime(a * 1.35, t + 0.3); s.frequency.exponentialRampToValueAtTime(b, t + 1.8); l.frequency.value = 27; lg.gain.value = a * 0.16; l.connect(lg); lg.connect(s.frequency); s.connect(w); s.start(t); l.start(t); s.stop(t + 1.9); l.stop(t + 1.9); stops.push(s, l); }
    w.connect(f); f.connect(g); g.connect(out); hiss('bandpass', 500, 260, 0.8, 0.02, 1.6, 0.35, 0.15); tone(58, 30, 0, 1.6, 'sine', 0.4, 0.05);
  } else if (kind === 'hit') { tone(520, 180, 0, 0.18, 'square', 0.08, 0.003); hiss('bandpass', 3000, 1200, 4, 0, 0.25, 0.16, 0.003); }
  else if (kind === 'drone') {     // mörk ton som sväller under filmen. o.dur = längd i sekunder
    const L = o.dur || 20, f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(90, t); f.frequency.linearRampToValueAtTime(420, t + L * 0.85); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 2.5); g.gain.exponentialRampToValueAtTime(0.13, t + L * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + L);
    for (const [q, type, v] of [[36.7, 'sawtooth', 0.5], [36.9, 'sawtooth', 0.5], [55, 'sawtooth', 0.3], [58.3, 'triangle', 0.4], [110.4, 'sawtooth', 0.12]]) { const s = ctx.createOscillator(), v0 = ctx.createGain(); s.type = type; s.frequency.value = q; v0.gain.value = v; s.connect(v0); v0.connect(f); s.start(t); s.stop(t + L + 0.1); stops.push(s); }
    f.connect(g); g.connect(out);
  }
  return () => { try { const n = ctx.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(vol, n); out.gain.linearRampToValueAtTime(0.0001, n + 0.15); stops.forEach((s) => { try { s.stop(n + 0.2); } catch (e) {} }); } catch (e) {} };
}
