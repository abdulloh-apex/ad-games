// All sounds are synthesized with WebAudio (no files to load).
let ctx = null, master = null, noise = null, comp = null;
let volume = 0.7;

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 6;
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(comp).connect(ctx.destination);
  const len = ctx.sampleRate * 1.5;
  noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}

function out(vol, pan) {
  const g = ctx.createGain();
  g.gain.value = vol;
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
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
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
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const S = {
  rifle(d, t) {
    noiseHit(d, t, { f0: 4200, f1: 500, dur: 0.16, peak: 0.9 });
    noiseHit(d, t, { type: 'bandpass', f0: 1800, f1: 900, q: 1.2, dur: 0.06, peak: 0.6 });
    tone(d, t, { f0: 160, f1: 45, dur: 0.13, peak: 0.8 });
  },
  pistol(d, t) {
    noiseHit(d, t, { f0: 5200, f1: 700, dur: 0.12, peak: 0.85 });
    tone(d, t, { f0: 220, f1: 60, dur: 0.1, peak: 0.6 });
  },
  burst(d, t) { noiseHit(d, t, { f0: 4600, f1: 600, dur: 0.12, peak: 0.85 }); tone(d, t, { f0: 180, f1: 50, dur: 0.1, peak: 0.7 }); },
  uzi(d, t) { noiseHit(d, t, { f0: 5600, f1: 900, dur: 0.07, peak: 0.6 }); tone(d, t, { f0: 260, f1: 90, dur: 0.06, peak: 0.4 }); },
  minigun(d, t) { noiseHit(d, t, { f0: 3800, f1: 700, dur: 0.06, peak: 0.55 }); tone(d, t, { f0: 140, f1: 60, dur: 0.05, peak: 0.45 }); },
  revolver(d, t) { noiseHit(d, t, { f0: 3800, f1: 200, dur: 0.3, peak: 1 }); tone(d, t, { f0: 120, f1: 35, dur: 0.25, peak: 0.9 }); },
  shotgun(d, t) { noiseHit(d, t, { f0: 3000, f1: 120, dur: 0.38, peak: 1 }); tone(d, t, { f0: 90, f1: 30, dur: 0.3, peak: 1 }); },
  sniper(d, t) { noiseHit(d, t, { f0: 6000, f1: 150, dur: 0.5, peak: 1 }); tone(d, t, { f0: 150, f1: 28, dur: 0.4, peak: 1 }); noiseHit(d, t + 0.05, { type: 'bandpass', f0: 900, f1: 300, q: 0.8, dur: 0.6, att: 0.05, peak: 0.3 }); },
  rpg(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 600, f1: 2400, q: 0.7, dur: 0.45, att: 0.02, peak: 0.9 }); tone(d, t, { f0: 70, f1: 40, dur: 0.3, peak: 0.6 }); },
  pump(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1800, f1: 1200, q: 3, dur: 0.06, peak: 0.45 }); noiseHit(d, t + 0.14, { type: 'bandpass', f0: 2400, f1: 1900, q: 3, dur: 0.06, peak: 0.5 }); },
  bolt(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 2600, f1: 2000, q: 4, dur: 0.05, peak: 0.45 }); noiseHit(d, t + 0.22, { type: 'bandpass', f0: 3200, f1: 2600, q: 4, dur: 0.05, peak: 0.5 }); },
  spin(d, t) { tone(d, t, { type: 'sawtooth', f0: 60, f1: 220, dur: 0.5, att: 0.1, peak: 0.12 }); },
  heal(d, t) { [660, 880, 1100].forEach((f, i) => tone(d, t + i * 0.07, { type: 'sine', f0: f, dur: 0.2, peak: 0.25 })); },
  flash(d, t) { noiseHit(d, t, { f0: 8000, f1: 1500, dur: 0.25, peak: 1 }); tone(d, t + 0.05, { type: 'sine', f0: 3500, dur: 2.2, att: 0.05, peak: 0.12 }); },
  boing(d, t) { tone(d, t, { type: 'sine', f0: 180, f1: 620, dur: 0.35, peak: 0.45 }); },
  buy(d, t) { [784, 1046, 1318].forEach((f, i) => tone(d, t + i * 0.06, { type: 'triangle', f0: f, dur: 0.18, peak: 0.3 })); },
  knife(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 700, f1: 3500, q: 2, dur: 0.18, att: 0.05, peak: 0.45 }); },
  stab(d, t) { noiseHit(d, t, { f0: 1500, f1: 200, dur: 0.09, peak: 0.8 }); tone(d, t, { f0: 140, f1: 60, dur: 0.08, peak: 0.6 }); },
  throw(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 500, f1: 1800, q: 1.5, dur: 0.22, att: 0.06, peak: 0.35 }); },
  bounce(d, t) { tone(d, t, { type: 'triangle', f0: 520, f1: 300, dur: 0.06, peak: 0.25 }); },
  explode(d, t) {
    noiseHit(d, t, { f0: 2400, f1: 60, dur: 1.1, att: 0.005, peak: 1 });
    tone(d, t, { f0: 90, f1: 25, dur: 0.7, peak: 1 });
  },
  hit(d, t) { tone(d, t, { type: 'square', f0: 1400, f1: 900, dur: 0.05, peak: 0.18 }); },
  head(d, t) { tone(d, t, { type: 'triangle', f0: 2200, dur: 0.14, peak: 0.35 }); tone(d, t + 0.01, { type: 'sine', f0: 3300, dur: 0.12, peak: 0.15 }); },
  kill(d, t) { tone(d, t, { type: 'triangle', f0: 880, dur: 0.1, peak: 0.35 }); tone(d, t + 0.08, { type: 'triangle', f0: 1320, dur: 0.18, peak: 0.35 }); },
  hurt(d, t) { tone(d, t, { f0: 120, f1: 60, dur: 0.15, peak: 0.7 }); noiseHit(d, t, { f0: 900, f1: 200, dur: 0.1, peak: 0.4 }); },
  impact(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 2600, f1: 1200, q: 2, dur: 0.05, peak: 0.25 }); },
  reload(d, t) {
    noiseHit(d, t, { type: 'bandpass', f0: 3000, f1: 2500, q: 4, dur: 0.04, peak: 0.4 });
    noiseHit(d, t + 0.45, { type: 'bandpass', f0: 2200, f1: 1800, q: 4, dur: 0.05, peak: 0.45 });
    noiseHit(d, t + 0.9, { type: 'bandpass', f0: 3400, f1: 2800, q: 5, dur: 0.05, peak: 0.5 });
  },
  empty(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 4000, f1: 3500, q: 6, dur: 0.03, peak: 0.3 }); },
  equip(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 2600, f1: 1600, q: 3, dur: 0.07, peak: 0.3 }); },
  step(d, t) { noiseHit(d, t, { f0: 900, f1: 150, dur: 0.07, att: 0.004, peak: 0.25 }); },
  jump(d, t) { noiseHit(d, t, { f0: 700, f1: 200, dur: 0.08, peak: 0.25 }); },
  land(d, t) { noiseHit(d, t, { f0: 600, f1: 100, dur: 0.12, peak: 0.4 }); tone(d, t, { f0: 90, f1: 50, dur: 0.08, peak: 0.3 }); },
  slide(d, t) { noiseHit(d, t, { type: 'bandpass', f0: 1200, f1: 400, q: 0.7, dur: 0.5, att: 0.02, peak: 0.25 }); },
  beep(d, t) { tone(d, t, { type: 'square', f0: 660, dur: 0.12, peak: 0.2 }); },
  go(d, t) { tone(d, t, { type: 'square', f0: 990, dur: 0.3, peak: 0.25 }); },
  win(d, t) { [523, 659, 784, 1046].forEach((f, i) => tone(d, t + i * 0.09, { type: 'triangle', f0: f, dur: 0.25, peak: 0.3 })); },
  lose(d, t) { [440, 349, 262].forEach((f, i) => tone(d, t + i * 0.13, { type: 'triangle', f0: f, dur: 0.3, peak: 0.3 })); },
  click(d, t) { tone(d, t, { type: 'triangle', f0: 900, dur: 0.04, peak: 0.2 }); },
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
  play(name, vol = 1, pan = 0) {
    if (!ctx || ctx.state !== 'running' || vol < 0.01 || !S[name]) return;
    S[name](out(vol, pan), ctx.currentTime);
  },
};
