// Weapon sounds, built once as real sound clips from layers (no files to load): the pressure blast, the crack, the body of the gun,
// a deep thump, the first echoes off walls, a rolling tail and the click of moving parts. Two or three versions of each, so shots never sound copied.
const TAU = Math.PI * 2;
const rnd = (seed) => { let s = (seed * 2654435761) | 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 2147483648 - 1; }; };
const norm = (x, top = 0.95) => { let m = 1e-6; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } const k = top / m, n = x.length, f = Math.min(n, 700); for (let i = 0; i < n; i++) x[i] *= k; for (let i = 0; i < f; i++) x[n - 1 - i] *= i / f; return x; };
// a small metal part: a few partials that do not fit together, and a tiny scrape
function tick(x, sr, at, f, dec, g, R) {
  const a = Math.round(at * sr), n = Math.round(sr * dec * 7); let hp = 0;
  for (let i = 0; i < n && a + i < x.length; i++) {
    const t = i / sr, e = Math.exp(-t / dec), w = R(); hp += (w - hp) * 0.45;
    x[a + i] += g * (e * (Math.sin(TAU * f * t) * 0.5 + Math.sin(TAU * f * 1.47 * t) * 0.3 + Math.sin(TAU * f * 2.09 * t) * 0.22 + Math.sin(TAU * f * 2.77 * t) * 0.12) + (w - hp) * 0.8 * Math.exp(-t / (dec * 0.3)) + Math.sin(TAU * f * 0.11 * t) * 0.5 * Math.exp(-t / (dec * 1.2)));
  }
}
function gun(sr, p, seed) {
  const n = Math.round(sr * p.len), x = new Float32Array(n), R = rnd(seed), v = 1 + R() * 0.035, nd = Math.min(n, Math.round(sr * (p.dir || 0.4)));
  const [cg, cd] = p.crack || [0, 1], [bg, bT] = p.blast || [0, 1], [ng, f0, f1, ft, nq, ndc] = p.noise, [sg, s0, s1, st, sd] = p.sub, dr = p.drive || 2;
  let low = 0, band = 0, hp = 0, ph = 0, pl = 0, pb = 0;
  const mid = p.mid ?? 1, pk = 2 * Math.sin((Math.PI * 1900 * v) / sr);
  for (let i = 0; i < nd; i++) {
    const t = i / sr, w = R(); let y = 0;
    y += bg * (1 - t / bT) * Math.exp(-t / bT);
    hp += (w - hp) * 0.34; y += cg * 1.5 * (w - hp) * Math.exp(-t / cd);
    { pl += pk * pb; const h = w - pl - 0.7 * pb; pb += pk * h; y += mid * 1.5 * pb * Math.exp(-t / (ndc * 0.75)); } // presence: what small speakers can play
    const fc = Math.min(sr / 6.5, (f1 + (f0 - f1) * Math.exp(-t / ft)) * v), k = 2 * Math.sin((Math.PI * fc) / sr);
    low += k * band; const high = w - low - nq * band; band += k * high; y += ng * 1.9 * low * Math.min(1, t / 0.0008) * Math.exp(-t / ndc);
    ph += (TAU * (s1 + (s0 - s1) * Math.exp(-t / st)) * v) / sr; y += sg * 0.5 * Math.sin(ph) * Math.min(1, t / 0.0012) * Math.exp(-t / (sd * 0.8));
    for (const m of p.modes || []) y += m[2] * 0.6 * Math.sin(TAU * m[0] * v * t) * Math.exp(-t / m[1]);
    x[i] = Math.tanh(y * dr);
  }
  const dry = x.slice(0, nd);
  for (const [d, g, fc] of p.slaps || []) { const o = Math.round(d * (1 + R() * 0.05) * sr), a = 1 - Math.exp((-TAU * fc) / sr); let l = 0, l2 = 0; for (let i = 0; i < nd && o + i < n; i++) { l += (dry[i] - l) * a; l2 += (l - l2) * a; x[o + i] += l2 * g; } }
  if (p.tail) { const [g, fa, fb, dec] = p.tail; let a = 0, b = 0, wob = 0; for (let i = 0; i < n; i++) { const t = i / sr, fc = fb + (fa - fb) * Math.exp(-t / (dec * 0.6)), k = 1 - Math.exp((-TAU * fc) / sr); a += (R() - a) * k; b += (a - b) * k; if (i % 400 === 0) wob = 0.75 + 0.25 * R(); x[i] += b * g * 4 * wob * (1 - Math.exp(-t / 0.025)) * Math.exp(-t / dec); } }
  for (const [at, f, dec, g] of p.mech || []) tick(x, sr, at, f * v, dec, g, R);
  return norm(x);
}
// something fast through the air: the pitch follows the speed of the swing. ring = the blade sings
function whoosh(sr, p, seed) {
  const n = Math.round(sr * p.len), x = new Float32Array(n), R = rnd(seed), v = 1 + R() * 0.06; let l = 0, b = 0, l2 = 0, b2 = 0, q1 = 0, q2 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / sr, s = Math.pow(Math.sin(Math.PI * Math.pow(u, p.skew || 0.7)), p.pow || 2), w = R();
    let k = 2 * Math.sin((Math.PI * (p.f0 + (p.f1 - p.f0) * s) * v) / sr); l += k * b; let h = w - l - 0.42 * b; b += k * h;
    k = 2 * Math.sin((Math.PI * (p.f0 * 0.35 + p.f1 * 0.22 * s) * v) / sr); l2 += k * b2; h = w - l2 - 0.8 * b2; b2 += k * h;
    const c = 1 - Math.exp((-TAU * (p.f0 + (p.f1 - p.f0) * s) * 1.1) / sr); q1 += (b * 0.7 + b2 * (p.low || 0.5) - q1) * c; q2 += (q1 - q2) * c; // no hiss on top
    x[i] = q2 * s * s;
    if (p.ring) for (const [f, d, g] of p.ring) x[i] += g * Math.sin(TAU * f * v * t) * Math.exp(-t / d) * Math.min(1, t / 0.004);
  }
  return norm(x, p.top || 0.8);
}
// energy weapons: a sweeping tone that rings against itself, with a real punch under it
function beam(sr, p, seed) {
  const n = Math.round(sr * p.len), x = new Float32Array(n), R = rnd(seed), v = 1 + R() * 0.03; let ph = 0, pm = 0, sp = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, f = (p.f1 + (p.f0 - p.f1) * Math.exp(-t / p.ft)) * v, w = R(); ph += (TAU * f) / sr; pm += (TAU * f * (p.ratio || 1.51)) / sr;
    let y = Math.sin(ph + (p.idx || 3) * Math.exp(-t / (p.it || 0.06)) * Math.sin(pm)) * (p.g || 0.6) * Math.min(1, t / 0.002) * Math.exp(-t / p.dec);
    lp += (w - lp) * 0.3; y += (p.air || 0.4) * (w - lp) * Math.exp(-t / (p.ad || 0.02));
    if (p.sub) { const [g, a, b, st, sd] = p.sub; sp += (TAU * (b + (a - b) * Math.exp(-t / st))) / sr; y += g * Math.sin(sp) * Math.exp(-t / sd); }
    for (const m of p.modes || []) y += m[2] * Math.sin(TAU * m[0] * v * t) * Math.exp(-t / m[1]) * Math.min(1, t / 0.003);
    x[i] = Math.tanh(y * (p.drive || 1.4));
  }
  for (const [d, g] of p.slaps || [[0.09, 0.2], [0.17, 0.1]]) { const o = Math.round(d * sr); for (let i = n - 1; i >= o; i--) x[i] += x[i - o] * g; }
  return norm(x, p.top || 0.85);
}
const ticks = (sr, len, L, seed, top = 0.7) => { const x = new Float32Array(Math.round(sr * len)), R = rnd(seed); for (const [at, f, d, g] of L) tick(x, sr, at + Math.abs(R()) * 0.004, f * (1 + R() * 0.03), d, g, R); return norm(x, top); };
const mix = (a, b, at, g, sr, top = 0.9) => { const o = Math.round(at * sr), x = new Float32Array(Math.max(a.length, o + b.length)); x.set(a); for (let i = 0; i < b.length; i++) x[o + i] += b[i] * g; return norm(x, top); };

const SL = (k = 1) => [[0.055 * k, 0.26, 2600], [0.098 * k, 0.17, 1700], [0.165 * k, 0.11, 1100]];
// noise: [level, start Hz, end Hz, how fast it falls, edge, length]   sub: [level, start Hz, end Hz, fall, length]
const GUN = {
  rifle: { len: 0.95, blast: [1.3, 0.0011], crack: [1.0, 0.0045], noise: [1.5, 6200, 520, 0.02, 0.8, 0.042], sub: [1.25, 165, 50, 0.026, 0.085], modes: [[205, 0.045, 0.4], [430, 0.026, 0.3], [1020, 0.012, 0.25]], drive: 1.9, slaps: SL(), tail: [0.17, 1500, 260, 0.26], mech: [[0.05, 3300, 0.009, 0.16], [0.083, 2500, 0.011, 0.15]] },
  burst: { len: 0.85, blast: [1.25, 0.001], crack: [1.0, 0.004], noise: [1.4, 6800, 600, 0.018, 0.8, 0.036], sub: [1.1, 180, 56, 0.022, 0.07], modes: [[240, 0.035, 0.38], [520, 0.022, 0.3]], drive: 1.9, slaps: SL(0.9), tail: [0.14, 1600, 280, 0.22], mech: [[0.044, 3600, 0.008, 0.16]] },
  pistol: { len: 0.75, blast: [1.35, 0.0009], crack: [1.1, 0.0038], noise: [1.35, 7000, 700, 0.016, 0.75, 0.032], sub: [1.05, 210, 66, 0.02, 0.06], modes: [[290, 0.03, 0.4], [640, 0.018, 0.28]], drive: 1.8, slaps: SL(0.85), tail: [0.13, 1700, 320, 0.2], mech: [[0.042, 4100, 0.009, 0.2], [0.07, 3000, 0.01, 0.2]] },
  uzi: { len: 0.5, dir: 0.22, blast: [1.2, 0.0008], crack: [0.9, 0.003], noise: [1.25, 6400, 800, 0.012, 0.8, 0.023], sub: [0.95, 200, 74, 0.014, 0.04], modes: [[330, 0.02, 0.35]], drive: 1.8, slaps: SL(0.8), tail: [0.09, 1500, 360, 0.13], mech: [[0.03, 3700, 0.007, 0.24]] },
  lynx: { len: 0.45, mid: 0.7, dir: 0.2, blast: [0.7, 0.0011], crack: [0.45, 0.003], noise: [1.2, 3600, 600, 0.012, 0.9, 0.024], sub: [1.0, 170, 70, 0.014, 0.045], modes: [[260, 0.024, 0.4]], drive: 1.6, slaps: SL(0.7), tail: [0.06, 1100, 300, 0.12], mech: [[0.026, 4300, 0.008, 0.34], [0.05, 3100, 0.008, 0.26]] },
  minigun: { len: 0.4, dir: 0.18, blast: [1.1, 0.0008], crack: [0.8, 0.0028], noise: [1.2, 5200, 700, 0.011, 0.8, 0.02], sub: [1.05, 165, 62, 0.013, 0.038], modes: [[230, 0.02, 0.35]], drive: 1.9, slaps: SL(0.8), tail: [0.07, 1300, 300, 0.11], mech: [[0.022, 2400, 0.006, 0.16]] },
  revolver: { len: 1.35, dir: 0.6, blast: [1.5, 0.0014], crack: [1.15, 0.006], noise: [1.6, 6000, 360, 0.028, 0.7, 0.07], sub: [1.4, 150, 40, 0.036, 0.13], modes: [[150, 0.07, 0.45], [330, 0.04, 0.3], [860, 0.015, 0.25]], drive: 2.1, slaps: SL(1.15), tail: [0.24, 1500, 200, 0.42], mech: [[0.2, 2700, 0.01, 0.07]] },
  shotgun: { len: 1.35, dir: 0.6, blast: [1.4, 0.0018], crack: [0.95, 0.007], noise: [2.0, 4400, 260, 0.034, 0.65, 0.095], sub: [1.55, 125, 35, 0.04, 0.16], modes: [[118, 0.09, 0.5], [270, 0.05, 0.3]], drive: 2.3, slaps: SL(1.2), tail: [0.28, 1200, 170, 0.42] },
  shorty: { len: 1.2, dir: 0.6, blast: [1.6, 0.0015], crack: [1.1, 0.006], noise: [2.0, 5400, 320, 0.03, 0.65, 0.08], sub: [1.5, 145, 40, 0.034, 0.13], modes: [[150, 0.07, 0.45], [340, 0.04, 0.3]], drive: 2.4, slaps: SL(1.05), tail: [0.25, 1400, 190, 0.36] },
  sniper: { len: 2.1, dir: 0.8, blast: [1.7, 0.0013], crack: [1.5, 0.008], noise: [1.8, 7600, 280, 0.036, 0.6, 0.095], sub: [1.5, 140, 32, 0.045, 0.17], modes: [[128, 0.1, 0.45], [300, 0.05, 0.3], [1250, 0.014, 0.3]], drive: 2.2, slaps: [[0.075, 0.26, 2600], [0.15, 0.2, 1500], [0.26, 0.15, 1000], [0.42, 0.1, 700]], tail: [0.36, 1500, 140, 0.75] },
  gunblade: { len: 1.0, dir: 0.5, blast: [1.4, 0.0012], crack: [1.0, 0.005], noise: [1.6, 5600, 420, 0.024, 0.7, 0.055], sub: [1.3, 155, 44, 0.03, 0.1], modes: [[180, 0.05, 0.4], [1480, 0.09, 0.14], [2240, 0.07, 0.1]], drive: 2, slaps: SL(), tail: [0.18, 1400, 220, 0.3], mech: [[0.06, 2900, 0.01, 0.16]] },
  flaregun: { len: 1.1, dir: 0.3, blast: [0.8, 0.0016], crack: [0.4, 0.004], noise: [1.2, 2600, 400, 0.03, 0.8, 0.05], sub: [1.2, 200, 70, 0.03, 0.08], modes: [[240, 0.05, 0.5]], drive: 1.5, slaps: SL(0.9), tail: [0.3, 5200, 1500, 0.42] },
  glauncher: { len: 0.8, mid: 0.35, dir: 0.4, blast: [0.5, 0.003], crack: [0.15, 0.003], noise: [0.7, 1500, 240, 0.02, 0.9, 0.04], sub: [1.5, 240, 74, 0.03, 0.1], modes: [[165, 0.1, 0.7], [312, 0.07, 0.4], [545, 0.035, 0.2]], drive: 1.4, slaps: SL(1.1), tail: [0.08, 700, 160, 0.24], mech: [[0.12, 2100, 0.012, 0.14], [0.16, 1700, 0.012, 0.12]] },
  rpg: { len: 1.6, dir: 0.9, blast: [0.8, 0.003], crack: [0.35, 0.006], noise: [1.4, 1900, 480, 0.24, 0.6, 0.36], sub: [1.4, 105, 38, 0.06, 0.24], modes: [[92, 0.14, 0.5]], drive: 1.7, slaps: SL(1.3), tail: [0.34, 2400, 260, 0.5] },
  paintball: { len: 0.4, dir: 0.2, blast: [0.4, 0.0016], crack: [0.5, 0.005], noise: [1.0, 3200, 900, 0.012, 0.7, 0.022], sub: [1.1, 420, 130, 0.014, 0.035], modes: [[520, 0.03, 0.4], [780, 0.018, 0.2]], drive: 1.3, slaps: SL(0.6), mech: [[0.02, 3600, 0.006, 0.18]] },
  crossbow: { len: 0.55, mid: 0.7, dir: 0.3, crack: [0.5, 0.004], noise: [0.6, 2600, 700, 0.02, 0.7, 0.03], sub: [1.0, 190, 82, 0.02, 0.06], modes: [[148, 0.09, 0.6], [297, 0.07, 0.35], [448, 0.05, 0.25], [1320, 0.02, 0.2]], drive: 1.5, slaps: SL(0.6), mech: [[0.004, 2600, 0.01, 0.4], [0.05, 1800, 0.012, 0.16]] },
  bow: { len: 0.6, dir: 0.5, mid: 0.35, crack: [0.25, 0.004], noise: [0.6, 1500, 3400, 0.09, 0.5, 0.1], sub: [0.7, 230, 118, 0.02, 0.05], modes: [[118, 0.12, 0.6], [237, 0.09, 0.42], [357, 0.06, 0.3], [478, 0.045, 0.18]], drive: 1.2, slaps: SL(0.5) },
  slingshot: { len: 0.35, mid: 0.5, dir: 0.2, crack: [0.4, 0.003], noise: [0.5, 2600, 900, 0.02, 0.7, 0.03], sub: [1.0, 380, 150, 0.016, 0.04], modes: [[210, 0.05, 0.5], [430, 0.03, 0.3]], drive: 1.3, slaps: SL(0.5) },
  boom: { len: 2.3, dir: 1.3, blast: [1.5, 0.004], crack: [0.7, 0.012], noise: [2.4, 2600, 120, 0.09, 0.6, 0.3], sub: [2.0, 95, 24, 0.09, 0.42], modes: [[62, 0.3, 0.6], [140, 0.12, 0.3]], drive: 2.6, slaps: [[0.09, 0.3, 1200], [0.2, 0.22, 800], [0.36, 0.14, 500]], tail: [0.5, 900, 90, 0.8] },
};
const BEAM = {
  energy: { len: 0.55, f0: 2300, f1: 260, ft: 0.035, ratio: 1.5, idx: 3.2, it: 0.05, dec: 0.09, air: 0.5, ad: 0.012, sub: [0.9, 190, 60, 0.03, 0.08], modes: [[880, 0.12, 0.12]] },
  epistols: { len: 0.42, f0: 3000, f1: 420, ft: 0.024, ratio: 2.01, idx: 2.4, it: 0.035, dec: 0.06, air: 0.45, ad: 0.008, sub: [0.8, 240, 80, 0.02, 0.05] },
  distortion: { len: 0.7, f0: 420, f1: 90, ft: 0.08, ratio: 0.503, idx: 5, it: 0.2, dec: 0.16, air: 0.3, ad: 0.03, sub: [1.0, 130, 42, 0.05, 0.14], modes: [[640, 0.2, 0.12], [655, 0.2, 0.12]] },
  exogun: { len: 0.62, f0: 900, f1: 130, ft: 0.06, ratio: 1.26, idx: 4, it: 0.1, dec: 0.11, air: 0.4, ad: 0.015, sub: [1.0, 170, 50, 0.04, 0.1] },
  gategun: { len: 0.7, f0: 260, f1: 1100, ft: 0.09, ratio: 1.5, idx: 2, it: 0.2, dec: 0.18, air: 0.2, ad: 0.02, sub: [0.7, 150, 60, 0.04, 0.1], modes: [[784, 0.22, 0.16], [1176, 0.2, 0.1]] },
  starstaff: { len: 0.85, f0: 1500, f1: 520, ft: 0.05, ratio: 2, idx: 1.2, it: 0.08, dec: 0.12, air: 0.25, ad: 0.03, sub: [0.7, 200, 80, 0.03, 0.08], modes: [[1047, 0.24, 0.22], [1568, 0.2, 0.16], [2093, 0.17, 0.11], [2637, 0.13, 0.08]] },
  freezeray: { len: 0.28, f0: 2600, f1: 1700, ft: 0.05, ratio: 1.41, idx: 1.6, it: 0.06, dec: 0.05, air: 0.7, ad: 0.04, slaps: [[0.05, 0.12]], top: 0.55 },
  glacier: { len: 1.2, f0: 1900, f1: 210, ft: 0.05, ratio: 1.41, idx: 3, it: 0.09, dec: 0.12, air: 0.8, ad: 0.05, sub: [1.3, 135, 36, 0.05, 0.18], modes: [[2349, 0.3, 0.12], [3136, 0.24, 0.1], [3951, 0.18, 0.07]], slaps: [[0.08, 0.26], [0.17, 0.18], [0.29, 0.1]] },
};
const AIR = {
  knife: { len: 0.2, f0: 700, f1: 2700, low: 0.3 }, daggers: { len: 0.17, f0: 850, f1: 3200, low: 0.2 }, trowel: { len: 0.22, f0: 800, f1: 2900, low: 0.4 },
  katana: { len: 0.32, f0: 700, f1: 3300, low: 0.45, ring: [[2180, 0.16, 0.05], [3410, 0.12, 0.035], [5020, 0.08, 0.02]] }, spear: { len: 0.3, f0: 600, f1: 2500, low: 0.5, skew: 0.55 },
  scythe: { len: 0.42, f0: 380, f1: 1900, low: 0.8, ring: [[1460, 0.2, 0.04], [2330, 0.16, 0.025]] }, axe: { len: 0.4, f0: 320, f1: 1500, low: 0.9 }, maul: { len: 0.52, f0: 190, f1: 950, low: 1.3, pow: 2.4 }, shield: { len: 0.4, f0: 260, f1: 1100, low: 1.1 }, fists: { len: 0.2, f0: 420, f1: 1700, low: 0.8 },
  throw: { len: 0.26, f0: 450, f1: 1700, low: 0.6, top: 0.5 },
};
const BUILD = {
  // blade into a body / a fist landing / a bullet mark on you
  stab: (sr, s) => mix(gun(sr, { len: 0.3, dir: 0.28, crack: [0.5, 0.006], noise: [1.6, 3200, 260, 0.03, 0.7, 0.04], sub: [1.2, 170, 52, 0.02, 0.06], drive: 1.5 }, s), whoosh(sr, { len: 0.13, f0: 700, f1: 1700, low: 0.9 }, s + 5), 0.035, 0.5, sr),
  punch: (sr, s) => gun(sr, { len: 0.32, mid: 0.6, dir: 0.3, blast: [0.7, 0.002], crack: [0.3, 0.004], noise: [1.3, 2200, 200, 0.018, 0.8, 0.03], sub: [1.6, 190, 46, 0.022, 0.08], modes: [[110, 0.05, 0.5]], drive: 1.8 }, s),
  magout: (sr, s) => ticks(sr, 0.3, [[0, 2300, 0.012, 0.6], [0.05, 1500, 0.018, 0.5], [0.09, 900, 0.02, 0.35]], s), magin: (sr, s) => mix(ticks(sr, 0.32, [[0, 1300, 0.014, 0.4], [0.055, 2100, 0.016, 0.9], [0.075, 700, 0.022, 0.6]], s), gun(sr, { len: 0.12, dir: 0.1, noise: [0.8, 1500, 300, 0.01, 0.9, 0.016], sub: [1, 160, 80, 0.01, 0.03], drive: 1.2 }, s), 0.055, 0.5, sr, 0.75),
  rack: (sr, s) => ticks(sr, 0.36, [[0, 2600, 0.016, 0.6], [0.02, 1700, 0.03, 0.35], [0.11, 3100, 0.014, 0.9], [0.122, 1200, 0.02, 0.6]], s), pump: (sr, s) => ticks(sr, 0.42, [[0, 1500, 0.024, 0.8], [0.02, 900, 0.03, 0.5], [0.15, 2000, 0.02, 0.95], [0.165, 1050, 0.026, 0.6]], s, 0.8),
  bolt: (sr, s) => ticks(sr, 0.6, [[0, 2900, 0.014, 0.6], [0.07, 1900, 0.03, 0.5], [0.26, 2200, 0.026, 0.6], [0.34, 3300, 0.014, 0.85], [0.35, 1100, 0.022, 0.5]], s), shellin: (sr, s) => ticks(sr, 0.2, [[0, 1700, 0.012, 0.5], [0.045, 2500, 0.012, 0.8]], s),
  cylout: (sr, s) => ticks(sr, 0.3, [[0, 2700, 0.02, 0.8], [0.06, 1600, 0.02, 0.4], [0.11, 4200, 0.03, 0.2], [0.135, 4600, 0.03, 0.2], [0.17, 3900, 0.03, 0.2]], s), cylin: (sr, s) => ticks(sr, 0.28, [[0, 3800, 0.006, 0.2], [0.03, 3700, 0.006, 0.2], [0.06, 3900, 0.006, 0.2], [0.11, 2300, 0.018, 1], [0.12, 1000, 0.02, 0.6]], s),
  equip: (sr, s) => mix(whoosh(sr, { len: 0.16, f0: 500, f1: 1700, low: 0.5 }, s), ticks(sr, 0.14, [[0, 2400, 0.012, 0.6], [0.03, 1500, 0.014, 0.4]], s), 0.09, 0.6, sr, 0.6),
  chime: (sr, s) => { const x = new Float32Array(Math.round(sr * 0.7)), R = rnd(s), f0 = [1760, 2093, 2349][s % 3]; [1, 1.5, 2.01, 2.76, 4.1].forEach((m, i) => { const at = i * 0.012 + Math.abs(R()) * 0.01, f = f0 * m * (1 + R() * 0.004), d = 0.2 / (1 + i * 0.6); for (let j = Math.round(at * sr); j < x.length; j++) { const t = j / sr - at; x[j] += (0.5 / (1 + i * 0.5)) * Math.sin(TAU * f * t) * Math.exp(-t / d) * Math.min(1, t / 0.002); } }); return norm(x, 0.7); },
  gilt: (sr, s) => { const x = new Float32Array(Math.round(sr * 0.6)), R = rnd(s); for (const [at, f, g] of [[0, 2640, 0.7], [0.035, 3520, 0.55], [0.085, 2960, 0.3]]) for (const [m, d, a] of [[1, 0.12, 0.6], [2.41, 0.07, 0.35], [3.93, 0.045, 0.2], [5.4, 0.03, 0.12]]) for (let j = Math.round(at * sr); j < x.length; j++) { const t = j / sr - at; x[j] += g * a * Math.sin(TAU * f * m * (1 + R() * 0.0001) * t) * Math.exp(-t / d) * Math.min(1, t / 0.001); } return norm(x, 0.65); },
  shatter: (sr, s) => mix(beam(sr, { len: 0.3, f0: 5200, f1: 2600, ft: 0.05, ratio: 1.41, idx: 2, dec: 0.05, air: 1.1, ad: 0.05, slaps: [[0.04, 0.4], [0.09, 0.25]] }, s), BUILD.chime(sr, s), 0.02, 0.8, sr, 0.8),
  casing: (sr, s) => ticks(sr, 0.34, [[0, 5200, 0.03, 0.8], [0.09, 5600, 0.024, 0.5], [0.15, 5400, 0.02, 0.3], [0.19, 5900, 0.016, 0.2]], s, 0.4),
  explode: (sr, s) => gun(sr, GUN.boom, s),
  // toys: some skins do not sound like the weapon they replace
  squeak: (sr, s) => beam(sr, { len: 0.3, f0: 1250, f1: 1900, ft: 0.05, ratio: 1.002, idx: 0.6, it: 0.2, dec: 0.09, air: 0.2, ad: 0.03, modes: [[2500, 0.05, 0.2]], slaps: [], top: 0.7 }, s),
  splat: (sr, s) => gun(sr, { len: 0.4, dir: 0.3, crack: [0.3, 0.01], noise: [1.4, 1900, 420, 0.05, 0.35, 0.06], sub: [0.9, 300, 90, 0.03, 0.06], drive: 1.4 }, s),
  bubble: (sr, s) => beam(sr, { len: 0.22, f0: 420, f1: 1500, ft: 0.05, ratio: 1, idx: 0.2, dec: 0.045, air: 0.06, ad: 0.01, slaps: [[0.06, 0.4], [0.11, 0.25]], top: 0.6 }, s),
  thud: (sr, s) => gun(sr, { len: 0.5, mid: 0.4, dir: 0.4, crack: [0.2, 0.004], noise: [0.9, 1300, 200, 0.02, 0.9, 0.04], sub: [1.4, 140, 52, 0.03, 0.1], modes: [[185, 0.08, 0.5], [410, 0.05, 0.3]], drive: 1.4 }, s),
  jet: (sr, s) => gun(sr, { len: 0.42, dir: 0.3, crack: [0.3, 0.02], noise: [1.8, 3800, 1200, 0.06, 0.4, 0.07], sub: [1.0, 120, 60, 0.02, 0.05], drive: 1.6, tail: [0.16, 3000, 900, 0.14] }, s),
};
for (const k in GUN) if (k !== 'boom') BUILD[k] = (sr, s) => gun(sr, GUN[k], s);
for (const k in BEAM) BUILD[k] = (sr, s) => beam(sr, BEAM[k], s);
for (const k in AIR) BUILD[k] = (sr, s) => whoosh(sr, AIR[k], s);
export const LOUD = { rifle: 0.82, burst: 0.8, pistol: 0.78, uzi: 0.62, lynx: 0.6, minigun: 0.5, revolver: 0.95, shotgun: 1, shorty: 1, sniper: 1.05, gunblade: 0.85, flaregun: 0.75, glauncher: 0.85, rpg: 0.9, paintball: 0.55, crossbow: 0.6, bow: 0.55, slingshot: 0.5, energy: 0.6, epistols: 0.5, distortion: 0.6, exogun: 0.62, gategun: 0.5, starstaff: 0.55, freezeray: 0.28, glacier: 0.85, explode: 1.05, stab: 0.75, punch: 0.8, magout: 0.4, magin: 0.5, rack: 0.5, pump: 0.6, bolt: 0.55, shellin: 0.4, cylout: 0.45, cylin: 0.5, equip: 0.45, casing: 0.18, chime: 0.3, gilt: 0.26, shatter: 0.6, squeak: 0.5, splat: 0.6, bubble: 0.45, thud: 0.7, jet: 0.5 };
export const ECHO = new Set(['rifle', 'pistol', 'burst', 'uzi', 'minigun', 'revolver', 'shotgun', 'shorty', 'sniper', 'gunblade', 'rpg', 'explode', 'glacier']);
export const hasSfx = (k) => !!BUILD[k];
const AMMO = new Set(['uzi', 'lynx', 'minigun', 'rifle', 'burst', 'knife', 'daggers', 'fists', 'pistol']);
const bank = {};
// one of the ready clips of a sound (made the first time it is needed)
export function clip(ctx, k) {
  const B = bank[k] || (bank[k] = { l: [], i: 0 }), want = AMMO.has(k) ? 3 : 2; B.i++;
  if (B.l.length < want && (B.l.length === 0 || B.i % 3 === 0)) { const d = BUILD[k](ctx.sampleRate, 11 + B.l.length * 37 + k.length * 101 + k.charCodeAt(0)), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); B.l.push(b); return b; }
  return B.l[Math.floor(Math.random() * B.l.length)];
}
export const raw = (k, sr = 44100, s = 11) => BUILD[k](sr, s); // for tests
export const SFX_NAMES = Object.keys(BUILD);
// skins that bring their own sound
export const SKIN_SND = { squeaky: 'squeak', twist: 'squeak', ketchup: 'splat', slime: 'splat', brain: 'splat', soda: 'spray', bubble: 'bubble', jet: 'jet', door: 'thud', water: 'splat', boba: 'bubble', saber: 'epistols', hacker: 'epistols', viking: 'shield', gavel: 'maul', popper: 'paintball', harpoon: 'crossbow' };
// the steps of a reload: when (0..1 of the reload) and what
export const RELOAD = { mag: [[0.16, 'magout'], [0.56, 'magin'], [0.82, 'rack']], cyl: [[0.08, 'cylout'], [0.42, 'shellin'], [0.56, 'shellin'], [0.8, 'cylin']], shell: [[0.12, 'cylout'], [0.42, 'shellin'], [0.58, 'shellin'], [0.82, 'cylin']], rocket: [[0.2, 'magout'], [0.62, 'magin']], cell: [[0.18, 'magout'], [0.62, 'magin']] };
// a quiet second sound on top of the shot or swing
export const SKIN_LAYER = { gem: 'chime', crystal: 'chime', ice: 'chime', diamond: 'chime', glass: 'chime', royal: 'gilt', keytana: 'gilt', keythe: 'gilt' };
