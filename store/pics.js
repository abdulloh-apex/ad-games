// Small moving pictures for store items that have no 3D picture of their own.
export default (GAME) => {
// ---- item previews: each item shows what you get, drawn live
const PVC = { s_tiger: ['#ff9a1f', '#1a1a1a'], s_dragon: ['#2fd17a', '#0e5a38'] };
const BLK = { s_candy: ['#ffb3d9', '#a8e6ff', '#fff3a8', '#b8f5c8'], s_gold: ['#ffd700', '#e6b422', '#ffe066', '#d4a017'], s_ice: ['#e8f7ff', '#8fd8ff', '#bfe9ff', '#6cc6ff'], s_neon: ['#ff3dd2', '#2bc8ff', '#3ee08a', '#ffd23f'] };
const MSET = { s_animals: '🐣🐰🦊🦁', s_food: '🍓🍋🍩🎂', s_space: '🪐🌙⭐🚀' };
function rr(x, X, Y, W, H, R) { x.beginPath(); x.roundRect(X, Y, W, H, R); }
function pvDraw(c, it, t) {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H); x.save();
  const id = it.id, P = (W + H) / 2;
  if (it.kind === 'badge') {
    const fire = id === 'b_fire', bob = Math.sin(t / 500) * 3;
    const g = x.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, H * .7); g.addColorStop(0, fire ? 'rgba(255,122,61,.45)' : 'rgba(255,210,63,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.translate(W / 2, H / 2 + bob);
    const s = H * .34; const m = x.createLinearGradient(0, -s, 0, s);
    m.addColorStop(0, fire ? '#ffd0a0' : '#fff3b0'); m.addColorStop(.5, fire ? '#ff7a3d' : '#ffd23f'); m.addColorStop(1, fire ? '#c2310f' : '#b8860b');
    x.fillStyle = m; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2;
    if (fire) { x.beginPath(); x.moveTo(0, -s * 1.15); x.bezierCurveTo(s * .9, -s * .3, s * .95, s * .5, 0, s); x.bezierCurveTo(-s * .95, s * .5, -s * .9, -s * .2, -s * .25, -s * .55); x.bezierCurveTo(-s * .1, -s * .15, s * .15, -s * .6, 0, -s * 1.15); x.fill(); x.stroke();
      x.fillStyle = '#fff3b0'; x.beginPath(); x.moveTo(0, -s * .1); x.bezierCurveTo(s * .45, s * .25, s * .4, s * .75, 0, s * .8); x.bezierCurveTo(-s * .4, s * .75, -s * .45, s * .3, 0, -s * .1); x.fill(); }
    else { x.beginPath(); x.moveTo(-s, s * .55); x.lineTo(-s * 1.05, -s * .55); x.lineTo(-s * .45, -s * .05); x.lineTo(0, -s * .8); x.lineTo(s * .45, -s * .05); x.lineTo(s * 1.05, -s * .55); x.lineTo(s, s * .55); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#8b5cff'; [[-s * 1.05, -s * .55], [0, -s * .8], [s * 1.05, -s * .55]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, s * .14, 0, 7); x.fill(); });
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-s * .9, s * .25, s * 1.8, s * .14); }
    x.restore(); return;
  }
  if (it.kind === 'win') {
    x.fillStyle = '#3c4251'; x.fillRect(0, 0, W, H);
    const COL = ['#e0483c', '#3f9fdc', '#f4c21f', '#58b947', '#f29bb2', '#f6f2ea'];
    if (id === 'c_confetti') for (let i = 0; i < 34; i++) { const yy = ((i * 37 + t / 12) % (H + 20)) - 10, xx = (i * 53 % W) + Math.sin(t / 400 + i) * 6; x.save(); x.translate(xx, yy); x.rotate(t / 300 + i); x.fillStyle = COL[i % 6]; x.fillRect(-4, -2, 8, 4); x.restore(); }
    else if (id === 'c_void') { x.fillStyle = '#0a0f26'; x.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const yy = ((i * 37 + t / 4) % (H + 40)) - 20, xx = i * 53 % W, l = 12 + i % 5 * 5; x.lineCap = 'round'; x.lineWidth = 4; x.strokeStyle = '#2348c4'; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + l * .14, yy - l); x.stroke(); x.lineWidth = 2; x.strokeStyle = i % 4 ? '#05070f' : '#dfe9ff'; x.stroke(); } }
    else if (id === 'c_fireworks') for (let b = 0; b < 3; b++) { const ph = ((t / 1400) + b / 3) % 1, cx = W * (.25 + b * .25), cy = H * (.35 + (b % 2) * .15), col = COL[(b * 2 + Math.floor(t / 1400)) % 6];
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, r = ph * H * .42; x.globalAlpha = 1 - ph; x.fillStyle = col;  x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r + ph * ph * 10, 2, 0, 7); x.fill(); } }
    else for (let i = 0; i < 14; i++) { const yy = ((i * 29 + t / 9) % (H + 30)) - 15, xx = (i * 47 % W) + 8, sp = Math.cos(t / 250 + i); x.save(); x.translate(xx, yy); x.scale(sp, 1); const g = x.createRadialGradient(-2, -2, 1, 0, 0, 8); g.addColorStop(0, '#fff3b0'); g.addColorStop(.5, '#ffd23f'); g.addColorStop(1, '#b8860b'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore(); }
    x.restore(); return;
  }
  // skins
  const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#141a2e'); bg.addColorStop(1, '#0a0d18'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  if (GAME === 'snake') { x.lineCap = 'round'; const n = 18;
    for (let i = n; i >= 0; i--) { const px = 14 + i * (W - 28) / n, py = H / 2 + Math.sin(i * .55 + t / 260) * H * .22, r = 9 - i * .15;
      x.fillStyle = id === 's_rainbow' ? `hsl(${(i * 20 + t / 10) % 360} 90% 60%)` : PVC[id][i % 3 === 0 ? 1 : 0]; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    const hx = 14 + 0, hy = H / 2 + Math.sin(t / 260) * H * .22; x.fillStyle = '#fff'; x.beginPath(); x.arc(hx + 3, hy - 3, 3, 0, 7); x.arc(hx + 3, hy + 4, 3, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(hx + 2, hy - 3, 1.5, 0, 7); x.arc(hx + 2, hy + 4, 1.5, 0, 7); x.fill();
  } else if (GAME === 'slice') { const pts = []; for (let i = 0; i < 22; i++) { const a = (t / 700 - i * .05); pts.push([W / 2 + Math.cos(a * 2.2) * W * .36, H / 2 + Math.sin(a * 3.1) * H * .3]); }
    for (let i = 1; i < pts.length; i++) { x.strokeStyle = id === 's_rainbow' ? `hsl(${(i * 30 + t / 4) % 360} 100% 65%)` : (id === 's_fire' ? ['#ff7a1f', '#ffd23f'] : ['#bfe9ff', '#ffffff'])[i % 2]; x.lineWidth = (22 - i) * .45; x.lineCap = 'round'; x.shadowColor = x.strokeStyle; x.shadowBlur = 10; x.beginPath(); x.moveTo(...pts[i - 1]); x.lineTo(...pts[i]); x.stroke(); }
  } else if (GAME === 'bricks') { const cols = ['#ff3dd2', '#ffd23f', '#3ee08a', '#2bc8ff'];
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { x.fillStyle = cols[(k + r) % 4]; if (id === 's_neon') { x.shadowColor = x.fillStyle; x.shadowBlur = 10; } rr(x, 10 + k * (W - 20) / 4, 10 + r * 16, (W - 20) / 4 - 5, 11, 4); x.fill(); x.shadowBlur = 0; }
    const bx = W / 2 + Math.sin(t / 500) * W * .3, by = H * .55 + Math.abs(Math.cos(t / 350)) * -H * .12;
    const bc = id === 's_plasma' ? `hsl(${(t / 5) % 360} 100% 65%)` : '#fff'; x.fillStyle = bc; x.shadowColor = bc; x.shadowBlur = id === 's_plasma' ? 20 : 8; x.beginPath(); x.arc(bx, by, 6, 0, 7); x.fill(); x.shadowBlur = 0;
    const pc = id === 's_gold' ? ['#fff1a8', '#d4a017'] : id === 's_neon' ? ['#5cf7ff', '#ff3dd2'] : ['#ffffff', '#9aa6c8']; const g = x.createLinearGradient(0, H - 18, 0, H - 8); g.addColorStop(0, pc[0]); g.addColorStop(1, pc[1]); x.fillStyle = g; rr(x, bx - 26, H - 18, 52, 9, 5); x.fill();
  } else if (GAME === 'blocks') { const cs = BLK[id], s = 18;
    [[0, 0], [1, 0], [2, 0], [1, 1], [4, 1], [4, 2], [5, 2], [3, 2], [0, 2], [1, 2]].forEach(([a, b], i) => { const px = W / 2 - 3 * s + a * s, py = H / 2 - 1.5 * s + b * s + (i < 4 ? Math.max(0, Math.sin(t / 600)) * -4 : 0), c2 = cs[i % 4];
      if (id === 's_neon') { x.strokeStyle = c2; x.lineWidth = 2; x.shadowColor = c2; x.shadowBlur = 10; rr(x, px + 2, py + 2, s - 4, s - 4, 4); x.stroke(); x.shadowBlur = 0; }
      else { const g = x.createLinearGradient(px, py, px, py + s); g.addColorStop(0, '#fff'); g.addColorStop(.15, c2); g.addColorStop(1, c2); x.fillStyle = g; rr(x, px + 1, py + 1, s - 2, s - 2, 4); x.fill(); } });
  } else if (GAME === 'merge') { const e = [...MSET[id]].filter(ch => ch.trim()); const seg = []; for (const ch of new Intl.Segmenter().segment(MSET[id])) seg.push(ch.segment);
    seg.forEach((ch, i) => { const r = 12 + i * 3, px = 20 + i * (W - 40) / 3, py = H / 2 + Math.sin(t / 400 + i) * 4; const g = x.createRadialGradient(px - 3, py - 3, 2, px, py, r + 6); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(139,92,255,.25)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r + 5, 0, 7); x.fill();
      x.fillStyle = '#000'; x.font = `${r * 1.5}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, px, py + 1); });
  } else if (GAME === 'zone') { const sk = { s_ninja: ['#1b1d2b', '#ff3d5a'], s_gold: ['#ffd23f', '#b8860b'], s_neon: ['#2bc8ff', '#ff3dd2'] }[id];
    x.fillStyle = '#1f3a2c'; x.fillRect(0, 0, W, H); x.save(); x.translate(W / 2, H / 2); x.rotate(Math.sin(t / 600) * 0.6); x.fillStyle = '#1a1d29'; x.fillRect(10, -5, 30, 10); x.fillStyle = sk[0]; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = sk[1]; x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(8, -8, 5, 0, 7); x.arc(8, 8, 5, 0, 7); x.fill(); x.restore();
  } else if (GAME === 'hop') { const sk = { s_bunny: ['#ffffff', '#ff8ab3'], s_robot: ['#9aa6c8', '#2bc8ff'], s_galaxy: ['#5a2bff', '#ff3dd2'] }[id];
    const g0 = x.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, '#56aaff'); g0.addColorStop(1, '#c8ecff'); x.fillStyle = g0; x.fillRect(0, 0, W, H); x.fillStyle = '#5ee07a'; rr(x, W / 2 - 30, H - 22, 60, 10, 5); x.fill();
    const by = H - 40 - Math.abs(Math.sin(t / 300)) * 40; const g = x.createLinearGradient(0, by - 18, 0, by + 18); g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]); x.fillStyle = g; rr(x, W / 2 - 15, by - 17, 30, 34, 10); x.fill(); x.fillStyle = '#1a1206'; x.beginPath(); x.arc(W / 2 + 5, by - 6, 2.5, 0, 7); x.arc(W / 2 - 4, by - 6, 2.5, 0, 7); x.fill();
  } else if (GAME === 'vault') { const sk = { s_crystal: ['#e8fbff', '#7fd8ff', '#2a7fb8'], s_neon: ['#ffd1fb', '#ff3dd2', '#6a0f8a'], s_ruby: ['#ffd0d6', '#ff3d5a', '#7a0a1e'] }[id], r = 16;
    x.fillStyle = '#1a1406'; x.fillRect(0, 0, W, H); x.save(); x.translate(W / 2, H / 2); x.rotate(-0.6 + Math.sin(t / 300) * 0.08); const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, sk[0]); g.addColorStop(0.45, sk[1]); g.addColorStop(1, sk[2]); x.fillStyle = g; x.shadowColor = sk[1]; x.shadowBlur = 14;
    x.beginPath(); x.arc(-r * 1.1, 0, r * 0.85, 0, 7); x.moveTo(-r * 0.7, 0); x.arc(-r * 1.1, 0, r * 0.4, 0, 7, true); x.fill('evenodd'); x.fillRect(-r * 0.3, -r * 0.18, r * 2.2, r * 0.36); x.fillRect(r * 1.2, 0, r * 0.25, r * 0.5); x.fillRect(r * 1.6, 0, r * 0.25, r * 0.4); x.restore();
  } else if (GAME === 'booths') { const c = { s_neon: '#a77bff', s_candy: '#ff6fb5', s_royal: '#2bc8ff' }[id]; x.fillStyle = '#141826'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < W; i += 16) { x.fillStyle = (i / 16) % 2 ? '#fff' : c; x.fillRect(i, 10, 16, 18 + Math.sin(t / 300 + i) * 1.5); } x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(12, 36, W - 24, H - 46); x.fillStyle = c; x.fillRect(18, H - 20, (W - 36) * (0.5 + Math.sin(t / 700) * 0.3), 6);
  } else if (GAME === 'tycoon') { const sk = { s_ruby: ['#ff3d5a', '#7a0a1e'], s_emerald: ['#3ee08a', '#0b5a36'], s_void: ['#8b5cff', '#12052a'] }[id], r = 30 * (1 + Math.sin(t / 250) * 0.04);
    x.save(); x.translate(W / 2, H / 2); const cg = x.createLinearGradient(-r, -r, r, r); cg.addColorStop(0, '#fff'); cg.addColorStop(0.35, sk[0]); cg.addColorStop(1, sk[1]); x.fillStyle = cg; x.beginPath(); [[0, -1.25], [0.85, -0.45], [0.62, 0.85], [0, 1.25], [-0.62, 0.85], [-0.85, -0.45]].forEach(([a, b], i) => i ? x.lineTo(a * r, b * r) : x.moveTo(a * r, b * r)); x.closePath(); x.fill(); x.restore();
  } else if (GAME === 'stack') { for (let i = 0; i < 7; i++) { const l = 58, c2 = id === 's_sunset' ? `hsl(${10 + (i * 4) % 45} 90% ${l}%)` : id === 's_mono' ? `hsl(220 6% ${l + (i % 2 ? 6 : 0)}%)` : `hsl(${(200 + i * 22) % 360} 100% 60%)`;
      const w = 70 - i * 3, px = W / 2 - w / 2 + (i === 6 ? Math.sin(t / 300) * 20 : 0), py = H - 14 - i * 11; x.fillStyle = c2; if (id === 's_neon') { x.shadowColor = c2; x.shadowBlur = 10; } rr(x, px, py, w, 10, 2); x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px, py + 7, w, 3); } }
  x.restore();
}
return pvDraw;
};
