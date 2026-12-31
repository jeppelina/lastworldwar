// Musiklabbet: ren ljudsyntes utan Web Audio. Varje funktion ger en Float32Array (mono) i samplingsfrekvensen sr.
// Filen har inga beroenden och körs också i Node (se check.mjs), så att tonhöjd och nivå kan mätas utan webbläsare.
// audio.js gör om resultaten till AudioBuffer och spelar dem.

const TAU = Math.PI * 2;
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Slump med frö, så att samma ljud blir likadant varje gång (viktigt för mätningen).
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1; }; }

// ---------- Filter (RBJ:s kokbok) ----------
function coef(type, sr, f, q = 0.707, dB = 0) {
  const w = TAU * clamp(f, 10, sr * 0.49) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, dB / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }   // 'pk' = topp eller dal
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function biquad(x, k) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const [b0, b1, b2, a1, a2] = k;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
  return x;
}
const filt = (x, sr, type, f, q, dB) => biquad(x, coef(type, sr, f, q, dB));
function noise(n, seed) { const r = rng(seed), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r(); return x; }
function peakOf(x) { let p = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; } return p; }
function norm(x, peak = 0.9) { const p = peakOf(x); if (p > 0) { const g = peak / p; for (let i = 0; i < x.length; i++) x[i] *= g; } return x; }
// Mjuk start och mjukt slut, så att inget ljud knäpper.
function edges(x, sr, a = 0.001, r = 0.012) {
  const na = Math.max(1, Math.round(a * sr)), nr = Math.min(x.length, Math.max(1, Math.round(r * sr)));
  for (let i = 0; i < na && i < x.length; i++) x[i] *= i / na;
  for (let i = 0; i < nr; i++) x[x.length - 1 - i] *= i / nr;
  return x;
}
const drive = (x, g) => { const k = 1 / Math.tanh(g); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g) * k; return x; };
const mixInto = (out, x, g = 1, at = 0) => { for (let i = 0; i < x.length && i + at < out.length; i++) out[i + at] += x[i] * g; return out; };

// ---------- Trummor ----------
// Varje trumma har några få rattar. Trumseten längst ner (KITS) är olika inställningar av samma rattar.
export function kick(sr, o = {}) {
  const { f0 = 160, f1 = 50, tp = 0.035, dec = 0.3, click = 0.5, gain = 1.8, dur = 0.55, sub = 0 } = o;
  const n = Math.round(dur * sr), x = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, f = f1 + (f0 - f1) * Math.exp(-t / tp); ph += TAU * f / sr; x[i] = Math.sin(ph) * Math.exp(-t / dec) + sub * Math.sin(ph * 0.5) * Math.exp(-t / (dec * 1.4)); }
  // Klubbans klick: kort brus i diskanten, så att kicken hörs också i små högtalare.
  const c = filt(noise(Math.round(0.03 * sr), 11), sr, 'bp', 3200, 0.8);
  for (let i = 0; i < c.length; i++) x[i] += c[i] * click * Math.exp(-i / sr / 0.005);
  return edges(norm(drive(x, gain), 0.95), sr, 0.0005, 0.03);
}
export function snare(sr, o = {}) {
  const { f = 190, body = 0.7, bdec = 0.09, ndec = 0.13, tail = 0.15, nlo = 1400, nhi = 9500, gain = 1.6, dur = 0.42, wires = 0.75 } = o;
  const n = Math.round(dur * sr), x = new Float32Array(n); let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, bend = 1 + 0.45 * Math.exp(-t / 0.012);
    p1 += TAU * f * bend / sr; p2 += TAU * f * 1.72 * bend / sr;
    x[i] = body * (Math.sin(p1) * Math.exp(-t / bdec) + 0.5 * Math.sin(p2) * Math.exp(-t / (bdec * 0.6)));
  }
  const w = filt(filt(noise(n, 23), sr, 'hp', nlo, 0.7), sr, 'lp', nhi, 0.7);
  filt(w, sr, 'pk', 4200, 1.2, 4);
  for (let i = 0; i < n; i++) { const t = i / sr; x[i] += w[i] * wires * ((1 - tail) * Math.exp(-t / ndec) + tail * Math.exp(-t / (ndec * 2.6))); }
  return edges(norm(drive(x, gain), 0.95), sr, 0.0005, 0.03);
}
// Metalliskt ljud som i gamla trummaskiner: sex fyrkantsvågor som inte är i samklang, plus brus.
function metal(sr, n, seed, base = 1) {
  const fr = [205.3, 304.4, 369.6, 522.7, 540, 800], x = new Float32Array(n), ph = fr.map((_, i) => i * 0.37);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 6; k++) { ph[k] += fr[k] * base * 1.9 / sr; s += (ph[k] % 1) < 0.5 ? 1 : -1; } x[i] = s / 6; }
  const w = noise(n, seed); for (let i = 0; i < n; i++) x[i] = x[i] * 0.7 + w[i] * 0.45;
  return x;
}
export function hat(sr, o = {}) {
  const { dec = 0.035, dur = 0.12, hp = 7000, bright = 0, base = 1 } = o;
  const n = Math.round(dur * sr), x = filt(filt(metal(sr, n, 31, base), sr, 'hp', hp, 0.8), sr, 'hp', hp * 0.8, 0.7);
  filt(x, sr, 'pk', 10000, 1, 3 + bright);
  for (let i = 0; i < n; i++) x[i] *= Math.exp(-i / sr / dec);
  return edges(norm(x, 0.8), sr, 0.0003, 0.01);
}
export const openHat = (sr, o = {}) => hat(sr, { dec: 0.22, dur: 0.6, ...o });
export function crash(sr, o = {}) {
  const { dec = 0.7, dur = 1.9 } = o, n = Math.round(dur * sr), x = filt(metal(sr, n, 37, 1.31), sr, 'hp', 3200, 0.7);
  filt(x, sr, 'pk', 6500, 0.8, 4);
  for (let i = 0; i < n; i++) { const t = i / sr; x[i] *= 0.6 * Math.exp(-t / dec) + 0.4 * Math.exp(-t / 0.08); }
  return edges(norm(x, 0.8), sr, 0.0005, 0.2);
}
export function clap(sr, o = {}) {
  const { dec = 0.1, dur = 0.4 } = o, n = Math.round(dur * sr), x = filt(filt(noise(n, 41), sr, 'bp', 1150, 1.1), sr, 'hp', 650, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / sr; let e = 0;
    for (const d of [0, 0.011, 0.023]) if (t >= d && t < d + 0.011) e = Math.exp(-(t - d) / 0.006);
    if (t >= 0.033) e = Math.exp(-(t - 0.033) / dec);
    x[i] *= e;
  }
  return edges(norm(x, 0.9), sr, 0.0003, 0.03);
}
export function tom(sr, o = {}) {
  const { f = 110, dec = 0.22, dur = 0.5 } = o, n = Math.round(dur * sr), x = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * f * (1 + 0.7 * Math.exp(-t / 0.03)) / sr; x[i] = Math.sin(ph) * Math.exp(-t / dec); }
  const c = filt(noise(Math.round(0.04 * sr), 43), sr, 'bp', 2400, 0.9); for (let i = 0; i < c.length; i++) x[i] += c[i] * 0.3 * Math.exp(-i / sr / 0.008);
  return edges(norm(drive(x, 1.5), 0.9), sr, 0.0005, 0.03);
}
export function cowbell(sr, o = {}) {
  const { dur = 0.35 } = o, n = Math.round(dur * sr), x = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / sr, a = ((t * 545) % 1) < 0.5 ? 1 : -1, b = ((t * 815) % 1) < 0.5 ? 1 : -1; x[i] = (a + b) * (0.7 * Math.exp(-t / 0.02) + 0.3 * Math.exp(-t / 0.12)); }
  return edges(norm(filt(filt(x, sr, 'bp', 880, 1.6), sr, 'lp', 5200, 0.7), 0.75), sr, 0.0004, 0.03);
}
// Kort klick för inräkning och metronom. hi = betonat slag.
export function tick(sr, hi = false) {
  const n = Math.round(0.06 * sr), x = new Float32Array(n), f = hi ? 1760 : 1175;
  for (let i = 0; i < n; i++) { const t = i / sr; x[i] = (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.01 * t)) * Math.exp(-t / 0.012); }
  return edges(norm(x, 0.7), sr, 0.0003, 0.01);
}
export function shaker(sr) {
  const n = Math.round(0.11 * sr), x = filt(noise(n, 47), sr, 'hp', 6000, 0.7);
  for (let i = 0; i < n; i++) { const t = i / sr; x[i] *= Math.min(1, t / 0.012) * Math.exp(-Math.max(0, t - 0.012) / 0.03); }
  return edges(norm(x, 0.6), sr, 0.001, 0.01);
}

// Trumset: tre karaktärer av samma trummor. Sidan Sounds låter barnen och Jesper välja.
export const KITS = {
  tight: { name: 'Tight', sv: 'Torrt och snabbt, som funk och 80-talspop', kick: { f0: 170, f1: 52, tp: 0.03, dec: 0.2, click: 0.7, gain: 2.2 }, snare: { f: 205, bdec: 0.07, ndec: 0.1, tail: 0.1, nlo: 1700, gain: 2 }, hat: { dec: 0.03 }, openHat: { dec: 0.18 } },
  rock: { name: 'Rock', sv: 'Stort och tungt, som en rocktrummis', kick: { f0: 135, f1: 46, tp: 0.045, dec: 0.33, click: 0.55, gain: 2.4, sub: 0.15 }, snare: { f: 175, body: 0.9, bdec: 0.12, ndec: 0.17, tail: 0.25, nlo: 1100, nhi: 8500, gain: 2.3, dur: 0.55 }, hat: { dec: 0.045, hp: 6200 }, openHat: { dec: 0.3, hp: 6200 } },
  boom: { name: 'Boom', sv: 'Trummaskin med lång djup kick', kick: { f0: 120, f1: 42, tp: 0.06, dec: 0.5, click: 0.25, gain: 1.5, dur: 0.9 }, snare: { f: 215, body: 0.6, bdec: 0.06, ndec: 0.11, tail: 0.05, nlo: 2200, gain: 1.4 }, hat: { dec: 0.022, hp: 8000, bright: 2 }, openHat: { dec: 0.16, hp: 8000 } },
};
const DRUM_FN = { kick, snare, hat, openHat, crash, clap, tom, cowbell, shaker };
export const DRUMS = ['kick', 'snare', 'hat', 'openHat', 'clap', 'tom', 'crash', 'cowbell', 'shaker'];
export function drum(sr, name, kit = 'tight') {
  if (name === 'tick' || name === 'tock') return tick(sr, name === 'tick');
  const k = KITS[kit] || KITS.tight;
  return DRUM_FN[name](sr, k[name] || {});
}

// ---------- Sträng (Karplus-Strong med stämning) ----------
// En fördröjningsslinga med ett milt lågpassfilter låter som en knäppt sträng. Slingans längd bestämmer tonen, och ett
// allpassfilter rättar den sista bråkdelen av en sampel så att tonen blir ren. t60 = sekunder tills tonen har klingat ut.
function string(sr, f, dur, o = {}) {
  const { t60 = 4, S = 0.5, pick = 0.16, hard = 0.6, seed = 7, vel = 0.8 } = o;
  const n = Math.round(dur * sr), L = sr / f, w0 = TAU * f / sr;
  let N = Math.floor(L - S - 0.2), d = L - S - N; if (d < 0.2) { N -= 1; d += 1; }
  const C = (1 - d) / (1 + d);
  const loss = Math.sqrt((1 - S) * (1 - S) + S * S + 2 * S * (1 - S) * Math.cos(w0));
  const rho = Math.min(0.99995, Math.pow(10, -3 / (f * t60)) / loss);
  // Anslaget: brus i en period, mjukare vid svagt anslag, och en kamfilterdal efter var på strängen man knäpper.
  const r = rng(seed + Math.round(f)), ex = new Float32Array(N + 2); let lp = 0; const a = clamp(0.15 + hard * vel * 0.85, 0.05, 1);
  for (let i = 0; i < N; i++) { lp += a * (r() - lp); ex[i] = lp; }
  let mean = 0; for (let i = 0; i < N; i++) mean += ex[i]; mean /= N; for (let i = 0; i < N; i++) ex[i] -= mean;
  const pk = Math.max(1, Math.round(pick * L)), ex2 = new Float32Array(N); for (let i = 0; i < N; i++) ex2[i] = ex[i] - 0.9 * ex[(i + N - pk) % N];
  const buf = new Float32Array(N), y = new Float32Array(n); let idx = 0, u1 = 0, v1 = 0, w1 = 0;
  for (let i = 0; i < N; i++) buf[i] = ex2[i];
  for (let i = 0; i < n; i++) {
    const u = buf[idx];
    const v = (1 - S) * u + S * u1; u1 = u;              // lågpass: dämpar övertonerna lite mer än grundtonen
    const w = C * v + v1 - C * w1; v1 = v; w1 = w;       // allpass: stämmer tonen
    y[i] = u; buf[idx] = rho * w; idx++; if (idx >= N) idx = 0;
  }
  return y;
}
// Fyra gånger högre samplingsfrekvens runt distorsionen, så att övertonerna inte viks ner som skorr.
function overdrive(x, sr, g, asym = 0.15) {
  const m = 4, n = x.length, up = new Float32Array(n * m);
  for (let i = 0; i < n; i++) { const a = x[i], b = i + 1 < n ? x[i + 1] : 0; for (let k = 0; k < m; k++) up[i * m + k] = a + (b - a) * k / m; }
  filt(up, sr * m, 'lp', sr * 0.42, 0.7);
  const off = Math.tanh(asym * g);
  for (let i = 0; i < up.length; i++) up[i] = Math.tanh((up[i] + asym) * g) - off;
  filt(filt(up, sr * m, 'lp', sr * 0.4, 0.7), sr * m, 'lp', sr * 0.4, 0.7);
  const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = up[i * m];
  return y;
}
const GTR = {
  clean: { name: 'Clean', sv: 'Ren elgitarr' },
  crunch: { name: 'Crunch', sv: 'Lite skitig, som gammal rock', g: 5, lp: 5200 },
  heavy: { name: 'Heavy', sv: 'Tung distorsion', g: 16, lp: 4300 },
};
export const GUITAR_TONES = GTR;
// Gitarr. midis = en ton eller flera (ackord). Vid distorsion summeras strängarna före förvrängningen, som i en riktig
// förstärkare. Det är det som ger kraftackordets ljud. strum = sekunder mellan strängarna. mute = dämpat med handen.
export function guitar(sr, midis, dur = 2, o = {}) {
  const { tone = 'clean', strum = 0.012, mute = false, vel = 0.85 } = o, T = GTR[tone] || GTR.clean, list = [].concat(midis);
  const n = Math.round(dur * sr), mix = new Float32Array(n);
  list.forEach((m, i) => {
    const f = mtof(m), hi = clamp((m - 40) / 36, 0, 1);
    const s = string(sr, f, dur, { t60: mute ? 0.35 : 5.5 - 3 * hi, S: mute ? 0.5 : 0.42 - 0.12 * hi, pick: 0.13, hard: mute ? 0.35 : 0.75, seed: 3 + i * 17, vel });
    mixInto(mix, s, 1 / Math.sqrt(list.length), Math.round(i * strum * sr));
  });
  filt(mix, sr, 'hp', 70, 0.7);
  if (!T.g) {       // ren: mikrofonens topp och en mjuk diskant
    filt(filt(mix, sr, 'pk', 2600, 1.1, 5), sr, 'lp', 5600, 0.7);
    return edges(norm(drive(norm(mix, 1), 1.2), 0.85), sr, 0.0008, 0.04);
  }
  filt(filt(mix, sr, 'hp', 140, 0.7), sr, 'pk', 900, 0.8, 5);
  norm(mix, 1);
  // Lite utjämning före förstärkaren så att tonen bär längre (som en riktig förstärkare som pressar ihop ljudet).
  const y = overdrive(mix, sr, T.g);
  filt(filt(filt(filt(y, sr, 'hp', 85, 0.7), sr, 'pk', 2300, 1.2, 3), sr, 'lp', T.lp, 0.8), sr, 'lp', T.lp * 1.15, 0.6);   // högtalarlådan
  return edges(norm(y, 0.85), sr, 0.0008, 0.05);
}
// Kraftackord: grundton, kvint och oktav.
export const power = (m) => [m, m + 7, m + 12];

export const BASSES = { finger: { name: 'Bass guitar', sv: 'Elbas' }, synth: { name: 'Synth bass', sv: 'Syntbas, studsig' } };
export function bass(sr, midi, dur = 1.2, o = {}) {
  const { tone = 'finger', vel = 0.85 } = o, f = mtof(midi), n = Math.round(dur * sr);
  if (tone === 'synth') {
    // Sågtand och fyrkant genom ett filter som stänger sig snabbt: den studsiga syntbasen från 80-talet.
    const x = new Float32Array(n); let p = 0, ic1 = 0, ic2 = 0; const dp = f / sr;
    const blep = (t) => t < dp ? (t / dp) * 2 - (t / dp) * (t / dp) - 1 : t > 1 - dp ? ((t - 1) / dp) * ((t - 1) / dp) + 2 * (t - 1) / dp + 1 : 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; p += dp; if (p >= 1) p -= 1;
      const saw = 2 * p - 1 - blep(p), p2 = (p + 0.5) % 1, sq = (2 * p - 1 - blep(p)) - (2 * p2 - 1 - blep(p2));
      const v = saw * 0.6 + sq * 0.5, fc = clamp(f * 1.5 + (900 + 2600 * vel) * Math.exp(-t / 0.11), 60, sr * 0.3);
      const g = Math.tan(Math.PI * fc / sr), k = 0.45, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
      const v3 = v - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3; ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
      x[i] = v2 * (0.75 * Math.exp(-t / 0.5) + 0.25);
    }
    return edges(norm(drive(x, 1.8), 0.85), sr, 0.002, 0.03);
  }
  const s = string(sr, f, dur, { t60: 3.2, S: 0.5, pick: 0.22, hard: 0.5, seed: 91, vel });
  filt(s, sr, 'lp', 1700, 0.7);
  norm(s, 1);
  // Lite förvrängning ger övertoner, så att basen hörs också i en mobilhögtalare.
  drive(s, 1.9);
  return edges(norm(filt(filt(s, sr, 'lp', 2600, 0.7), sr, 'pk', 750, 1, 3), 0.85), sr, 0.001, 0.04);
}

// ---------- Tangenter ----------
// Piano: varje delton är en egen svängning som klingar av i sin egen takt. Deltonerna ligger lite för högt (styva
// strängar) och varje ton har två strängar som är nästan lika stämda, vilket ger pianots svävande efterklang.
export function piano(sr, midi, dur = 0, o = {}) {
  const { vel = 0.8 } = o, f0 = mtof(midi), hi = (midi - 60) / 12;
  if (!dur) dur = clamp(3.4 - 0.55 * hi, 1.2, 4.5);
  const n = Math.round(dur * sr), x = new Float64Array(n), B = Math.max(7e-5, 3.2e-4 * Math.pow(2, hi * 1.3));
  const tau = 1.5 * Math.pow(2, -hi / 1.7), bright = 1.15 + (1 - vel) * 1.1, fc = 2200 + 5200 * vel, strike = 1 / 7.6;
  const det = clamp(1200 * Math.log2(1 + 0.3 / f0), 0.35, 1.6);    // cent mellan strängarna: en långsam svävning, lika snabb i hela registret
  const strings = midi < 40 ? [[0, 1]] : [[-det / 2, 0.62], [det / 2, 0.38]];
  for (let k = 1; k <= 64; k++) {
    const fk = k * f0 * Math.sqrt((1 + B * k * k) / (1 + B));   // grundtonen exakt rätt, deltonerna lite höga if (fk > Math.min(9000, sr * 0.45)) break;
    const amp = Math.pow(k, -bright) * (0.25 + Math.abs(Math.sin(Math.PI * k * strike))) * Math.exp(-Math.pow(fk / fc, 2) * 0.5);
    const t1 = tau / (1 + 0.3 * Math.pow(k - 1, 1.2)), t2 = t1 * 4.5, slow = 0.3 / (1 + 0.25 * (k - 1));   // höga deltoner dör fort
    for (let s = 0; s < strings.length; s++) {
      const f = fk * Math.pow(2, strings[s][0] / 1200), w = TAU * f / sr, c2 = 2 * Math.cos(w), sa = amp * strings[s][1];
      let y1 = Math.sin(-w), y2 = Math.sin(-2 * w), e1 = (1 - slow) * sa, e2 = slow * sa;
      const d1 = Math.exp(-1 / (t1 * sr)), d2 = Math.exp(-1 / (t2 * sr));
      for (let i = 0; i < n; i++) { const y = c2 * y1 - y2; y2 = y1; y1 = y; x[i] += y * (e1 + e2); e1 *= d1; e2 *= d2; }
    }
  }
  const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = x[i];
  norm(out, 1);
  // Hammarens duns
  const th = filt(filt(noise(Math.round(0.05 * sr), 53), sr, 'bp', 500 + 900 * clamp(hi + 1, 0, 3), 0.7), sr, 'lp', 3500, 0.7);
  for (let i = 0; i < th.length && i < n; i++) out[i] += th[i] * 0.1 * vel * Math.exp(-i / sr / 0.012);
  return edges(norm(out, 0.85), sr, 0.0012, 0.08);
}
// Elpiano med FM: en mjuk ton plus ett kort klockljud i anslaget.
export function epiano(sr, midi, dur = 0, o = {}) {
  const { vel = 0.8 } = o, f = mtof(midi), hi = (midi - 60) / 12; if (!dur) dur = clamp(2.6 - 0.4 * hi, 1, 3.2);
  const n = Math.round(dur * sr), x = new Float32Array(n), tau = 1.1 * Math.pow(2, -hi / 2.2), I1 = Math.min(1.5, (0.5 + 1.1 * vel) * Math.pow(2, -hi / 3)), I2 = 0.5 + 0.7 * vel;
  for (let i = 0; i < n; i++) {
    const t = i / sr, a = TAU * f * t, b = TAU * f * 1.0006 * t;
    const body = Math.sin(a + I1 * (0.35 + 0.65 * Math.exp(-t / 0.35)) * Math.sin(a));
    const tine = Math.sin(b + I2 * Math.exp(-t / 0.07) * Math.sin(b * 14));
    x[i] = (0.75 * body + 0.3 * tine * Math.exp(-t / 0.5)) * (0.8 * Math.exp(-t / tau) + 0.2 * Math.exp(-t / (tau * 3)));
  }
  norm(x, 1); drive(x, 1.3);          // lite bett i anslaget
  return edges(norm(filt(x, sr, 'lp', 6500, 0.7), 0.8), sr, 0.0015, 0.08);
}
// Hållna instrument (för "vilket instrument hör du?" och för melodier i studion).
export function organ(sr, midi, dur = 0.8) {
  const f = mtof(midi), n = Math.round(dur * sr), x = new Float32Array(n), bars = [[0.5, 0.7], [1, 1], [1.5, 0.55], [2, 0.6], [3, 0.3], [4, 0.25]];
  for (let i = 0; i < n; i++) { const t = i / sr; let s = 0; for (const [r, a] of bars) s += a * Math.sin(TAU * f * r * t); x[i] = s * (1 + 0.06 * Math.sin(TAU * 6.3 * t)); }
  return edges(norm(x, 0.7), sr, 0.006, 0.05);
}
export function flute(sr, midi, dur = 0.8) {
  const f = mtof(midi), n = Math.round(dur * sr), x = new Float32Array(n), br = filt(noise(n, 61), sr, 'bp', clamp(f * 2.5, 800, 6000), 1.5); let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, vib = 1 + 0.004 * Math.min(1, t / 0.35) * Math.sin(TAU * 5.2 * t); ph += TAU * f * vib / sr;
    const env = Math.min(1, t / 0.07) * (0.9 + 0.1 * Math.exp(-t / 0.2));
    x[i] = (Math.sin(ph) + 0.28 * Math.sin(2 * ph) + 0.07 * Math.sin(3 * ph) + br[i] * 0.1 * (0.4 + 0.6 * Math.exp(-t / 0.08))) * env;
  }
  return edges(norm(x, 0.7), sr, 0.004, 0.07);
}
export function brass(sr, midi, dur = 0.8) {
  const f = mtof(midi), n = Math.round(dur * sr), x = new Float32Array(n); let a = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, env = Math.min(1, t / 0.05) * (0.78 + 0.22 * Math.exp(-Math.max(0, t - 0.05) / 0.12));
    a += TAU * f * (1 + 0.003 * Math.min(1, Math.max(0, t - 0.2) / 0.3) * Math.sin(TAU * 5.5 * t)) / sr;
    x[i] = Math.sin(a + 4.6 * env * Math.sin(a)) * env;
  }
  filt(x, sr, 'lp', 5200, 0.7);
  return edges(norm(x, 0.7), sr, 0.004, 0.06);
}
// Fyrkantssynt: spelljudet. Bra för melodier, eftersom tonhöjden hörs mycket tydligt.
export function lead(sr, midi, dur = 0.6, o = {}) {
  const { width = 0.5 } = o, f = mtof(midi), n = Math.round(dur * sr), x = new Float32Array(n), dp0 = f / sr; let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, dp = dp0 * (1 + 0.004 * Math.min(1, Math.max(0, t - 0.15) / 0.3) * Math.sin(TAU * 5.5 * t)); p += dp; if (p >= 1) p -= 1;
    const bl = (q) => q < dp ? (q / dp) * 2 - (q / dp) * (q / dp) - 1 : q > 1 - dp ? ((q - 1) / dp) * ((q - 1) / dp) + 2 * (q - 1) / dp + 1 : 0, p2 = (p + width) % 1;
    x[i] = ((2 * p - 1 - bl(p)) - (2 * p2 - 1 - bl(p2))) * (0.75 + 0.25 * Math.exp(-t / 0.15));
  }
  filt(x, sr, 'lp', 5000, 0.9);
  return edges(norm(x, 0.55), sr, 0.003, 0.04);
}

// ---------- En ingång för alla tonande instrument ----------
// inst: piano, epiano, guitar, crunch, heavy, bass, sbass, organ, flute, brass, lead. midi kan vara en lista för gitarrerna.
export const INSTRUMENTS = {
  piano: { name: 'Piano', sv: 'Piano', icon: '🎹', decays: true }, epiano: { name: 'E-piano', sv: 'Elpiano', icon: '🎹', decays: true },
  guitar: { name: 'Guitar', sv: 'Ren elgitarr', icon: '🎸', decays: true }, crunch: { name: 'Rock guitar', sv: 'Rockgitarr', icon: '🎸', decays: true },
  heavy: { name: 'Heavy guitar', sv: 'Tung gitarr', icon: '🎸', decays: true }, bass: { name: 'Bass', sv: 'Elbas', icon: '🎸', decays: true },
  sbass: { name: 'Synth bass', sv: 'Syntbas', icon: '🎛️', decays: true }, organ: { name: 'Organ', sv: 'Orgel', icon: '🎹' },
  flute: { name: 'Flute', sv: 'Flöjt', icon: '🪈' }, brass: { name: 'Trumpet', sv: 'Trumpet', icon: '🎺' }, lead: { name: 'Synth', sv: 'Synt', icon: '🎛️' },
};
export function render(sr, inst, midi, dur, o = {}) {
  switch (inst) {
    case 'piano': return piano(sr, midi, dur, o);
    case 'epiano': return epiano(sr, midi, dur, o);
    case 'guitar': return guitar(sr, midi, dur || 2.4, { ...o, tone: 'clean' });
    case 'crunch': return guitar(sr, midi, dur || 2.4, { ...o, tone: 'crunch' });
    case 'heavy': return guitar(sr, midi, dur || 2.4, { ...o, tone: 'heavy' });
    case 'bass': return bass(sr, midi, dur || 1.4, { ...o, tone: 'finger' });
    case 'sbass': return bass(sr, midi, dur || 1.0, { ...o, tone: 'synth' });
    case 'organ': return organ(sr, midi, dur || 0.8);
    case 'flute': return flute(sr, midi, dur || 0.8);
    case 'brass': return brass(sr, midi, dur || 0.8);
    default: return lead(sr, midi, dur || 0.6, o);
  }
}
// Efterklang till rummet: brus som klingar av och blir mörkare. Två kanaler som inte är lika ger bredd.
export function room(sr, seconds = 1.3, seed = 5) {
  const n = Math.round(seconds * sr), x = noise(n, seed);
  for (let i = 0; i < n; i++) { const t = i / sr; x[i] *= Math.exp(-t / (seconds / 5.5)) * Math.min(1, t / 0.004); }
  return norm(filt(filt(x, sr, 'lp', 5200, 0.6), sr, 'hp', 250, 0.7), 0.5);
}

// ---------- I bakgrunden ----------
// Filen kan också köras som en egen tråd (audio.js, iBakgrunden): då räknas ljud fram utan att bilden stannar.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = (e) => {
  const { nr, vad, arg } = e.data; let x = null; try { x = vad === 'drum' ? drum(...arg) : render(...arg); } catch { /* svaret null: tonen räknas fram när den behövs */ }
  self.postMessage({ nr, x }, x ? [x.buffer] : []);
};
