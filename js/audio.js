// All sounds are made here with WebAudio (no files to load). Weapon sounds are real clips from sfx.js.
import { hasSfx, clip, LOUD, ECHO, RELOAD } from './sfx.js';
let ctx = null, master = null, noise = null, comp = null, echo = null, grit = null;
let P = 1; // pitch of the sound being played
// gunshots get a short echo, like outside between walls, and never sound exactly the same twice
const GUNS = new Set(['doom', 'thunder']);
let volume = 0.7;

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 4; comp.knee.value = 12; comp.attack.value = 0.004; comp.release.value = 0.18;
  master = ctx.createGain();
  master.gain.value = volume;
  // tone of the whole game: warmer and less sharp than raw synth sounds
  const lo = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 140; lo.gain.value = 4;
  const hi = ctx.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 4200; hi.gain.value = -7;
  const top = ctx.createBiquadFilter(); top.type = 'lowpass'; top.frequency.value = 11000; top.Q.value = 0.5;
  master.connect(lo).connect(hi).connect(top).connect(comp).connect(ctx.destination);
  grit = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; grit[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); }
  const len = ctx.sampleRate * 1.5;
  noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  try {
    const n = Math.round(ctx.sampleRate * 0.9), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * t); a[i] = t < 0.02 ? 0 : lp * Math.pow(1 - t, 4); } }
    echo = ctx.createConvolver(); echo.buffer = ir; echo.connect(master);
  } catch { echo = null; }
}

function out(vol, pan, muffle = 0) {
  const g = ctx.createGain();
  g.gain.value = vol;
  if (muffle > 0.02) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 9000 * Math.pow(1 - Math.min(0.95, muffle), 2) + 350;
    const g2 = ctx.createGain(); g2.gain.value = vol;
    g.gain.value = 1;
    g.connect(f).connect(g2);
    const p = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g2.connect(p).connect(master); } else g2.connect(master);
    return g;
  }
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(p).connect(master);
  } else g.connect(master);
  return g;
}

function noiseHit(dest, t, { type = 'lowpass', f0 = 3000, f1 = 300, q = 0.8, dur = 0.15, att = 0.002, peak = 1 }) {
  const s = ctx.createBufferSource();
  s.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0 * P, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * P), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random() * 1.2);
  s.stop(t + dur + 0.02);
}

function tone(dest, t, { type = 'sine', f0 = 440, f1 = null, dur = 0.12, peak = 0.5, att = 0.004 }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0 * P, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1 * P, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const S = {
  spin(d, t) { tone(d, t, { type: 'sawtooth', f0: 60, f1: 220, dur: 0.5, att: 0.1, peak: 0.12 }); },
  heal(d, t) { [660, 880, 1100].forEach((f, i) => tone(d, t + i * 0.07, { type: 'sine', f0: f, dur: 0.2, peak: 0.25 })); },
  flash(d, t) { noiseHit(d, t, { f0: 8000, f1: 1500, dur: 0.25, peak: 1 }); tone(d, t + 0.05, { type: 'sine', f0: 3500, dur: 2.2, att: 0.05, peak: 0.12 }); },
  boing(d, t) { tone(d, t, { type: 'sine', f0: 180, f1: 620, dur: 0.35, peak: 0.45 }); },
  buy(d, t) { [523, 659, 784].forEach((f, i) => tone(d, t + i * 0.06, { type: 'triangle', f0: f, dur: 0.22, peak: 0.26 })); tone(d, t, { f0: 130, f1: 90, dur: 0.12, peak: 0.25 }); },
  // katana: the blade starts spinning / a bullet hits the blade. scythe: dash
  blade(d, t) { for (let i = 0; i < 4; i++) noiseHit(d, t + i * 0.17, { type: 'bandpass', f0: 900, f1: 4200, q: 2.4, dur: 0.17, att: 0.06, peak: 0.42 - i * 0.07 }); tone(d, t, { type: 'triangle', f0: 1400, f1: 2600, dur: 0.5, peak: 0.07 }); },
  unlock(d, t) { for (const q of [0, 0.07]) { noiseHit(d, t + q, { type: 'bandpass', f0: 2600, f1: 1400, q: 3, dur: 0.035, peak: 0.6 }); tone(d, t + q, { type: 'square', f0: 900 - q * 2500, f1: 500, dur: 0.03, peak: 0.12 }); } for (const [f, q] of [[1568, 0.1], [2093, 0.16], [3136, 0.22]]) tone(d, t + q, { type: 'sine', f0: f, f1: f, dur: 0.4, peak: 0.13, att: 0.003 }); },
  clang(d, t) { noiseHit(d, t, { type: 'highpass', f0: 5200, f1: 2600, dur: 0.06, peak: 0.6 }); for (const [f, p, l] of [[2093, 0.34, 0.5], [3322, 0.24, 0.38], [4710, 0.16, 0.28], [6270, 0.1, 0.2]]) tone(d, t, { type: 'sine', f0: f * 1.02, f1: f, dur: l, peak: p, att: 0.001 }); tone(d, t, { f0: 320, f1: 120, dur: 0.07, peak: 0.45 }); },
  // powers
  pblink(d, t) { tone(d, t, { type: 'sine', f0: 1500, f1: 240, dur: 0.16, peak: 0.3 }); noiseHit(d, t + 0.02, { type: 'bandpass', f0: 5200, f1: 900, q: 1.4, dur: 0.22, peak: 0.45 }); tone(d, t + 0.13, { type: 'triangle', f0: 320, f1: 1250, dur: 0.22, peak: 0.26 }); },
  pgrap(d, t) { noiseHit(d, t, { type: 'highpass', f0: 2600, f1: 5200, dur: 0.07, peak: 0.7 }); tone(d, t, { type: 'square', f0: 320, f1: 900, dur: 0.1, peak: 0.12 }); noiseHit(d, t + 0.05, { type: 'bandpass', f0: 1400, f1: 3200, q: 3, dur: 0.4, att: 0.05, peak: 0.35 }); },
  pleap(d, t) { tone(d, t, { type: 'sine', f0: 90, f1: 480, dur: 0.38, peak: 0.5 }); noiseHit(d, t, { type: 'bandpass', f0: 380, f1: 3600, q: 0.9, dur: 0.5, att: 0.03, peak: 0.65 }); },
  pshield(d, t) { [392, 523, 784].forEach((f, i) => tone(d, t + i * 0.045, { type: 'sine', f0: f, f1: f * 1.01, dur: 0.5, att: 0.02, peak: 0.17 })); noiseHit(d, t, { type: 'highpass', f0: 5200, f1: 2400, dur: 0.3, att: 0.05, peak: 0.16 }); },
  pabsorb(d, t) { tone(d, t, { type: 'sine', f0: 1250, f1: 820, dur: 0.12, peak: 0.3 }); tone(d, t, { type: 'triangle', f0: 2300, f1: 1700, dur: 0.07, peak: 0.12 }); },
  pslam(d, t) { tone(d, t, { type: 'sine', f0: 130, f1: 30, dur: 0.5, peak: 1 }); noiseHit(d, t, { type: 'lowpass', f0: 2200, f1: 90, dur: 0.55, peak: 0.95 }); noiseHit(d, t + 0.05, { type: 'bandpass', f0: 900, f1: 260, q: 0.7, dur: 0.6, peak: 0.4 }); },
  ptime(d, t) { tone(d, t, { type: 'sine', f0: 880, f1: 110, dur: 0.9, peak: 0.32 }); tone(d, t, { type: 'triangle', f0: 660, f1: 82, dur: 0.95, peak: 0.16 }); for (let i = 0; i < 4; i++) noiseHit(d, t + 0.1 + i * (0.13 + i * 0.05), { type: 'highpass', f0: 4200, f1: 3800, dur: 0.03, peak: 0.4 }); },
  pshock(d, t) { tone(d, t, { type: 'sine', f0: 210, f1: 42, dur: 0.38, peak: 0.85 }); noiseHit(d, t, { type: 'bandpass', f0: 3800, f1: 240, q: 0.7, dur: 0.42, peak: 0.85 }); },
  pheal(d, t) { [523, 659, 784, 1047].forEach((f, i) => tone(d, t + i * 0.075, { type: 'sine', f0: f, dur: 0.42, att: 0.015, peak: 0.17 })); },
  pwall(d, t) { for (let i = 0; i < 6; i++) tone(d, t + i * 0.032, { type: 'square', f0: 220 * Math.pow(1.19, i), dur: 0.07, peak: 0.1 }); noiseHit(d, t + 0.16, { type: 'lowpass', f0: 1800, f1: 200, dur: 0.22, peak: 0.5 }); },
  pcloak(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 2600, f1: 420, q: 1.2, dur: 0.5, att: 0.08, peak: 0.42 }); tone(d, t, { type: 'sine', f0: 520, f1: 260, dur: 0.45, att: 0.05, peak: 0.14 }); },
  pturbo(d, t) { tone(d, t, { type: 'sawtooth', f0: 110, f1: 620, dur: 0.42, peak: 0.16 }); noiseHit(d, t, { type: 'bandpass', f0: 600, f1: 4200, q: 1, dur: 0.45, att: 0.06, peak: 0.45 }); },
  pready(d, t) { tone(d, t, { type: 'sine', f0: 784, dur: 0.1, peak: 0.24 }); tone(d, t + 0.08, { type: 'sine', f0: 1175, dur: 0.2, peak: 0.24 }); },
  dash(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 500, f1: 3000, q: 1, dur: 0.3, att: 0.04, peak: 0.7 }); tone(d, t, { type: 'sine', f0: 120, f1: 420, dur: 0.22, peak: 0.25 }); },
  bounce(d, t) { tone(d, t, { type: 'triangle', f0: 520, f1: 300, dur: 0.06, peak: 0.25 }); },
  hit(d, t) { tone(d, t, { f0: 520, f1: 300, dur: 0.06, peak: 0.32 }); noiseHit(d, t, { f0: 1400, f1: 300, dur: 0.05, peak: 0.22 }); },
  head(d, t) { tone(d, t, { f0: 1180, dur: 0.26, peak: 0.24 }); tone(d, t, { f0: 1770, dur: 0.16, peak: 0.09 }); tone(d, t, { f0: 420, f1: 260, dur: 0.06, peak: 0.3 }); noiseHit(d, t, { type: 'bandpass', f0: 2600, f1: 1600, q: 2, dur: 0.03, peak: 0.2 }); },
  kill(d, t) { tone(d, t, { f0: 190, f1: 55, dur: 0.22, peak: 0.75 }); noiseHit(d, t, { f0: 1600, f1: 150, dur: 0.12, peak: 0.45 }); tone(d, t + 0.05, { type: 'triangle', f0: 523, dur: 0.22, peak: 0.22 }); tone(d, t + 0.12, { type: 'triangle', f0: 784, dur: 0.34, peak: 0.24 }); tone(d, t + 0.12, { f0: 1568, dur: 0.22, peak: 0.05 }); },
  hurt(d, t) { tone(d, t, { f0: 95, f1: 45, dur: 0.18, peak: 0.75 }); noiseHit(d, t, { f0: 700, f1: 150, dur: 0.12, peak: 0.4 }); },
  impact(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1500, f1: 700, q: 1.5, dur: 0.06, peak: 0.25 }); },
  empty(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1700, f1: 1400, q: 5, dur: 0.035, peak: 0.3 }); tone(d, t, { f0: 300, f1: 220, dur: 0.03, peak: 0.12 }); },
  step(d, t) { noiseHit(d, t, { f0: 600, f1: 110, dur: 0.07, att: 0.004, peak: 0.25 }); },
  jump(d, t) { noiseHit(d, t, { f0: 700, f1: 200, dur: 0.08, peak: 0.25 }); },
  land(d, t) { noiseHit(d, t, { f0: 600, f1: 100, dur: 0.12, peak: 0.4 }); tone(d, t, { f0: 90, f1: 50, dur: 0.08, peak: 0.3 }); },
  slide(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1200, f1: 400, q: 0.7, dur: 0.5, att: 0.02, peak: 0.25 }); },
  beep(d, t) { tone(d, t, { type: 'triangle', f0: 523, dur: 0.14, peak: 0.25 }); },
  go(d, t) { tone(d, t, { type: 'triangle', f0: 784, dur: 0.32, peak: 0.28 }); tone(d, t, { f0: 196, dur: 0.3, peak: 0.2 }); },
  win(d, t) { [392, 523, 659, 784].forEach((f, i) => tone(d, t + i * 0.09, { type: 'triangle', f0: f, dur: 0.3, peak: 0.28 })); tone(d, t, { f0: 98, dur: 0.6, peak: 0.25 }); },
  lose(d, t) { [330, 262, 196].forEach((f, i) => tone(d, t + i * 0.14, { type: 'triangle', f0: f, dur: 0.34, peak: 0.28 })); },
  // emote beat
  kick(d, t) { tone(d, t, { type: 'sine', f0: 150, f1: 45, dur: 0.16, peak: 0.9 }); },
  snare(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1800, f1: 1200, q: 0.8, dur: 0.12, peak: 0.5 }); tone(d, t, { type: 'triangle', f0: 220, f1: 160, dur: 0.06, peak: 0.25 }); },
  hat(d, t) { noiseHit(d, t, { type: 'highpass', f0: 8000, f1: 7000, dur: 0.04, peak: 0.35 }); },
  bass(d, t) { tone(d, t, { type: 'triangle', f0: 82, dur: 0.22, peak: 0.45 }); },
  click(d, t) { tone(d, t, { f0: 520, f1: 420, dur: 0.045, peak: 0.22 }); noiseHit(d, t, { type: 'bandpass', f0: 1800, f1: 1400, q: 3, dur: 0.02, peak: 0.1 }); },
  // ---- each new weapon gets its own sound
  laser(d, t) { tone(d, t, { type: 'sawtooth', f0: 1100, f1: 220, dur: 0.14, peak: 0.2 }); tone(d, t, { f0: 500, f1: 110, dur: 0.12, peak: 0.35 }); tone(d, t, { f0: 90, f1: 45, dur: 0.1, peak: 0.35 }); },
  pop(d, t) { tone(d, t, { type: 'sine', f0: 420, f1: 160, dur: 0.07, peak: 0.6 }); noiseHit(d, t, { f0: 2500, f1: 600, dur: 0.05, peak: 0.4 }); },
  flame(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 700, f1: 500, q: 0.6, dur: 0.14, att: 0.02, peak: 0.35 }); noiseHit(d, t, { f0: 400, f1: 150, dur: 0.12, peak: 0.25 }); },
  freeze(d, t) { tone(d, t, { type: 'sine', f0: 2400, f1: 1600, dur: 0.12, peak: 0.12 }); noiseHit(d, t, { type: 'highpass', f0: 5000, f1: 3500, dur: 0.12, peak: 0.25 }); },
  snap(d, t) { tone(d, t, { type: 'triangle', f0: 320, f1: 90, dur: 0.1, peak: 0.6 }); noiseHit(d, t, { type: 'bandpass', f0: 1800, f1: 700, q: 2, dur: 0.06, peak: 0.35 }); },
  spray(d, t) { noiseHit(d, t, { type: 'highpass', f0: 4200, f1: 3000, dur: 0.12, att: 0.01, peak: 0.3 }); },
  warble(d, t) { tone(d, t, { type: 'sawtooth', f0: 220, f1: 660, dur: 0.18, peak: 0.18 }); tone(d, t + 0.05, { type: 'sine', f0: 880, f1: 220, dur: 0.16, peak: 0.25 }); },
  pew(d, t) { tone(d, t, { type: 'square', f0: 700, f1: 160, dur: 0.11, peak: 0.18 }); noiseHit(d, t, { f0: 1800, f1: 400, dur: 0.06, peak: 0.3 }); tone(d, t, { f0: 110, f1: 50, dur: 0.08, peak: 0.4 }); },
  zap(d, t) { tone(d, t, { type: 'sawtooth', f0: 600, f1: 2400, dur: 0.08, peak: 0.2 }); noiseHit(d, t, { type: 'bandpass', f0: 3000, f1: 1500, q: 1, dur: 0.06, peak: 0.3 }); },
  flare(d, t) { noiseHit(d, t, { f0: 2600, f1: 300, dur: 0.2, peak: 0.8 }); noiseHit(d, t + 0.05, { type: 'highpass', f0: 4000, f1: 2500, dur: 0.6, att: 0.05, peak: 0.15 }); },
  doom(d, t) { noiseHit(d, t, { f0: 1800, f1: 60, dur: 0.6, peak: 1 }); tone(d, t, { type: 'sawtooth', f0: 110, f1: 35, dur: 0.5, peak: 0.6 }); noiseHit(d, t, { type: 'bandpass', f0: 500, f1: 2600, q: 0.7, dur: 0.5, att: 0.03, peak: 0.6 }); },
  thunder(d, t) { noiseHit(d, t, { type: 'highpass', f0: 6000, f1: 1500, dur: 0.15, peak: 0.9 }); tone(d, t, { type: 'square', f0: 140, f1: 40, dur: 0.25, peak: 0.6 }); },
  chainsaw(d, t) { tone(d, t, { type: 'sawtooth', f0: 95, f1: 140, dur: 0.25, att: 0.02, peak: 0.25 }); noiseHit(d, t, { type: 'bandpass', f0: 1600, f1: 900, q: 1, dur: 0.25, peak: 0.25 }); },
  heavy(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 400, f1: 1600, q: 1.2, dur: 0.28, att: 0.08, peak: 0.6 }); },
  horn(d, t) { [196, 247, 294].forEach((f) => tone(d, t, { type: 'sawtooth', f0: f, dur: 1.2, att: 0.08, peak: 0.12 })); },
  glass(d, t) { noiseHit(d, t, { type: 'highpass', f0: 5000, f1: 2500, dur: 0.3, peak: 0.6 }); [2400, 3100, 3900].forEach((f, i) => tone(d, t + i * 0.03, { type: 'sine', f0: f, dur: 0.12, peak: 0.12 })); },
  hiss(d, t) { noiseHit(d, t, { type: 'highpass', f0: 3500, f1: 2500, dur: 0.9, att: 0.1, peak: 0.25 }); },
  warp(d, t) { tone(d, t, { type: 'sine', f0: 200, f1: 1600, dur: 0.35, peak: 0.3 }); tone(d, t + 0.1, { type: 'triangle', f0: 1600, f1: 300, dur: 0.3, peak: 0.2 }); },
  // a rare drop from a case
  reveal(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 300, f1: 2400, q: 0.7, dur: 0.5, att: 0.3, peak: 0.35 }); tone(d, t + 0.45, { f0: 110, f1: 55, dur: 0.5, peak: 0.7 }); [523, 659, 784, 1046].forEach((f, i) => tone(d, t + 0.45 + i * 0.07, { type: 'triangle', f0: f, dur: 0.5, peak: 0.24 })); },
  // a key skin: a deep hit, a key turning in a lock, then a bright shimmer
  keyskin(d, t) {
    tone(d, t, { f0: 82, f1: 40, dur: 0.7, peak: 0.85 }); noiseHit(d, t, { f0: 1500, f1: 80, dur: 0.5, peak: 0.45 });
    for (const q of [0.12, 0.2]) { noiseHit(d, t + q, { type: 'bandpass', f0: 1700, f1: 1100, q: 4, dur: 0.04, peak: 0.55 }); tone(d, t + q, { f0: 260, f1: 180, dur: 0.05, peak: 0.25 }); }
    [523, 784, 1046, 1318, 1568, 2093].forEach((f, i) => tone(d, t + 0.32 + i * 0.055, { f0: f, dur: 1.1 - i * 0.1, att: 0.01, peak: 0.16 }));
    tone(d, t + 0.32, { type: 'triangle', f0: 262, dur: 1.4, att: 0.05, peak: 0.22 }); noiseHit(d, t + 0.32, { type: 'highpass', f0: 5200, f1: 3800, dur: 1.2, att: 0.2, peak: 0.07 });
  },
  // drawing a key skin in a match: a short shine
  keydraw(d, t) { [784, 1175, 1568].forEach((f, i) => tone(d, t + i * 0.05, { f0: f, dur: 0.45, att: 0.01, peak: 0.1 })); noiseHit(d, t, { type: 'bandpass', f0: 600, f1: 1800, q: 1, dur: 0.25, att: 0.08, peak: 0.2 }); },
  // footsteps on different floors
  stepGrass(d, t) { noiseHit(d, t, { f0: 700, f1: 120, dur: 0.08, att: 0.006, peak: 0.22 }); noiseHit(d, t, { type: 'highpass', f0: 3500, f1: 2500, dur: 0.05, peak: 0.06 }); },
  stepMetal(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 2600, f1: 1800, q: 3, dur: 0.08, peak: 0.25 }); tone(d, t, { type: 'triangle', f0: 420, f1: 300, dur: 0.06, peak: 0.08 }); },
  stepWood(d, t) { noiseHit(d, t, { f0: 600, f1: 150, dur: 0.07, peak: 0.25 }); tone(d, t, { f0: 180, f1: 110, dur: 0.06, peak: 0.25 }); },
  stepSnow(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1800, f1: 900, q: 0.8, dur: 0.12, att: 0.01, peak: 0.25 }); },
  stepWater(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1100, f1: 600, q: 1, dur: 0.16, att: 0.01, peak: 0.28 }); },
};

export const Sound = {
  unlock() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  },
  setVolume(v) {
    volume = v;
    if (master) master.gain.value = v;
  },
  // when = start later (seconds). A sound from sfx.js gives back its source, so it can be stopped
  play(name, vol = 1, pan = 0, muffle = 0, pitch = 1, when = 0) {
    if (!ctx || ctx.state !== 'running' || vol < 0.01) return null;
    if (hasSfx(name)) {
      const g = out(vol * (LOUD[name] || 0.7), pan, muffle), b = ctx.createBufferSource();
      b.buffer = clip(ctx, name); b.playbackRate.value = Math.min(1.25, pitch) * (0.97 + Math.random() * 0.06); b.connect(g);
      if (ECHO.has(name) && echo && vol > 0.12) { const s = ctx.createGain(); s.gain.value = muffle > 0.02 ? vol * 0.16 : 0.16; g.connect(s).connect(echo); }
      b.start(ctx.currentTime + when); return b;
    }
    if (!S[name]) return null;
    const g = out(vol, pan, muffle), gun = GUNS.has(name);
    P = Math.min(1.12, pitch) * (gun ? 0.95 + Math.random() * 0.08 : 1);
    if (gun && echo && vol > 0.12) { const s = ctx.createGain(); s.gain.value = muffle > 0.02 ? vol * 0.22 : 0.22; g.connect(s).connect(echo); }
    S[name](g, ctx.currentTime + when);
    P = 1; return null;
  },
  // a reload in steps that fit the animation: magazine out, magazine in, slide back. Stops when you switch weapons
  reload(w, vol = 0.9) { this.stopReload(); this.steps = (RELOAD[w.rel] || [[0.5, 'shellin']]).map(([u, n]) => this.play(n, vol, 0, 0, 1, u * w.reload)); },
  stopReload() { for (const b of this.steps || []) if (b) try { b.stop(); } catch {} this.steps = null; },
  // make the sounds of a match before they are needed, a little at a time
  warm(names) { const L = [...new Set(names)].filter(hasSfx), go = () => { if (!ctx) return; const k = L.pop(); if (!k) return; clip(ctx, k); setTimeout(go, 90); }; setTimeout(go, 300); },
};
