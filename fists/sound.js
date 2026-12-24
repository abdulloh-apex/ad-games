// Storm Fists: plays the sounds and the music from fists/snd (made by tools/fists_sounds.py). Until they are loaded the game uses simple sounds made in code.
import { Snd } from '../kit/kit.js';
const V = new URL(import.meta.url).search || ''; const get = (f) => fetch(new URL('./snd/' + f + V, import.meta.url)); // same version number as the game, so an update is always loaded
export const Sfx = {
  map: null, buf: null, G: {}, last: {}, live: 0, log: null, clock: () => 0, tr: {}, cur: '', eye: null,
  async load() { if (this.want) return; this.want = true; try { const [j, a] = await Promise.all([get('sfx.json').then((r) => r.json()), get('sfx.mp3').then((r) => r.arrayBuffer())]); this.names(j); this.raw = a; this.open(); } catch { this.want = false; } },
  names(j) { this.map = j; for (const k in j.s) (this.G[k.replace(/\d+$/, '')] ||= []).push(k); },
  async open() { const c = Snd.ctx; if (!c || !this.raw) return; const a = this.raw; this.raw = null; try { this.buf = await c.decodeAudioData(a); } catch {} if (this.buf) for (const n of ['fight', 'calm']) get(n + '.mp3').then((r) => r.arrayBuffer()).then((q) => c.decodeAudioData(q)).then((b) => { const g = c.createGain(); g.gain.value = 0; g.connect(Snd.out); const s = c.createBufferSource(), [o, l] = this.map.m[n]; s.buffer = b; s.loop = true; s.loopStart = o - 0.2; s.loopEnd = o - 0.2 + l; s.connect(g); s.start(0, o); this.tr[n] = g; }).catch(() => {}); },
  // name, where to look first ('forge.b', 'forge'), and where it happens
  say(n, pre, p, o = {}) { if (!this.map) return false; let k = null; if (pre) for (const q of pre) if (this.G[q + '.' + n]) { k = this.G[q + '.' + n]; break; } k ||= this.G[n]; return k ? this.play(k[Math.random() * k.length | 0], p, o) : false; },
  play(k, p, o = {}) {
    const c = Snd.ctx, now = this.log ? this.clock() : c ? c.currentTime : 0; if (!this.log && (!this.buf || !c)) return false; if (now - (this.last[k] ?? -9) < 0.05) return true; this.last[k] = now; let v = o.v ?? 1, pan = 0; const e = this.eye;
    if (p && e) { const dx = p.x - e.position.x, dy = p.y - e.position.y, dz = p.z - e.position.z, d = Math.hypot(dx, dy, dz) || 1, m = e.matrixWorld.elements; v /= 1 + Math.pow(Math.max(0, d - 9) / 26, 1.4); pan = (dx * m[0] + dy * m[1] + dz * m[2]) / d * 0.55; } const rate = (o.r || 1) * (0.965 + Math.random() * 0.07);
    if (this.log) { this.log.push([+now.toFixed(4), k, +v.toFixed(3), +rate.toFixed(3), +pan.toFixed(2)]); return true; } if (this.live > 26 || v < 0.03 || !Snd.on) return true;
    const [at, len] = this.map.s[k], s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf; s.playbackRate.value = rate; g.gain.value = v * 0.85; s.connect(g); if (c.createStereoPanner && Math.abs(pan) > 0.04) { const q = c.createStereoPanner(); q.pan.value = pan; g.connect(q); q.connect(Snd.out); } else g.connect(Snd.out); s.start(0, at, len + 0.02); this.live++; s.onended = () => { this.live--; g.disconnect(); }; return true;
  },
  music(n, v) { const c = Snd.ctx; if (this.raw && c) this.open(); if (!c || !this.tr[n]) return false; const k = n + v.toFixed(2); if (k !== this.cur) { this.cur = k; for (const q in this.tr) this.tr[q].gain.setTargetAtTime(q === n ? v : 0, c.currentTime, 0.35); } return true; },
};
