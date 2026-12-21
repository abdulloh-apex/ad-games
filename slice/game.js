// Slice Storm: fruit flies up, swipe to slice it. Slice 3+ in one swipe for a combo. Touch a spiky mine and the round ends; miss 3 fruit and it ends too.
const cv = document.getElementById('c'), x = cv.getContext('2d'), $ = (i) => document.getElementById(i);
const FRUIT = [['🍉', '#ff4d6d', '#3ee08a'], ['🍊', '#ff9a1f', '#ffd08a'], ['🍎', '#e0263a', '#fff0d0'], ['🍍', '#ffd23f', '#fff6c0'], ['🥝', '#7cc242', '#d8f5b0'], ['🍑', '#ff9a8a', '#ffe0c0'], ['🍋', '#ffe14a', '#fffbd0'], ['🥭', '#ffb21f', '#ffe39a'], ['🍇', '#8b5cff', '#d8c8ff'], ['🍓', '#ff3d5a', '#ffd0d8']];
let W, H, items, halves, splats, trail, score, best = +localStorage.adSliceBest || 0, lives, over, t0 = 0, spawnT, down = false, combo, comboT, texts, level;
const BLADE = { s_fire: ['#ff7a1f', '#ffd23f'], s_ice: ['#bfe9ff', '#ffffff'], s_rainbow: null };
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(d, 0, 0, d, 0, 0); }
const rnd = (a, b) => a + Math.random() * (b - a);
function start() { items = []; halves = []; splats = []; trail = []; texts = []; score = 0; lives = 3; over = false; spawnT = 0.6; combo = 0; comboT = 0; level = 1; $('over').classList.add('hidden'); $('s').textContent = 0; $('hi').textContent = best; }
function spawn() {
  const n = Math.random() < 0.3 ? rnd(2, 4) | 0 : 1;
  for (let i = 0; i < n; i++) {
    const mine = Math.random() < Math.min(0.08 + level * 0.015, 0.22), f = FRUIT[rnd(0, FRUIT.length) | 0];
    items.push({ x: rnd(W * 0.15, W * 0.85), y: H + 40, vx: rnd(-160, 160), vy: -rnd(H * 1.05, H * 1.35), r: mine ? 30 : 38, rot: 0, vr: rnd(-3, 3), mine, f });
  }
}
function slice(it, ang) {
  it.dead = true;
  if (it.mine && window.ADOwner && window.ADOwner.has('god')) { for (let i = 0; i < 20; i++) { const a = rnd(0, 6.28), v = rnd(100, 400); splats.push({ x: it.x, y: it.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: '#ffd23f', r: rnd(3, 6), spark: 1 }); } return; }
  if (it.mine) { lives = 0; for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), v = rnd(100, 600); splats.push({ x: it.x, y: it.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: i % 2 ? '#ffd23f' : '#ff4d2d', r: rnd(3, 7), spark: 1 }); } end(); return; }
  score += window.ADOwner && window.ADOwner.has('autocombo') ? 2 : 1; combo++; comboT = 0.25;
  for (const s of [-1, 1]) halves.push({ x: it.x, y: it.y, vx: it.vx + Math.cos(ang + Math.PI / 2) * 160 * s, vy: it.vy * 0.3 + Math.sin(ang + Math.PI / 2) * 160 * s, rot: ang, vr: s * 4, f: it.f, side: s, l: 1.6 });
  for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), v = rnd(60, 380); splats.push({ x: it.x, y: it.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: it.f[1], r: rnd(2, 6) }); }
  $('s').textContent = score; window.ADParty && window.ADParty.report({ score, status: 'Sliced ' + score });
}
function end() { if (over) return; over = true; if (score > best) { best = score; localStorage.adSliceBest = best; window.ADStore && window.ADStore.celebrate(); }
  window.ADParty && window.ADParty.report({ score, status: 'Finished with ' + score, done: true });
  setTimeout(() => { $('ov').textContent = `Score ${score} · Best ${best}`; $('over').classList.remove('hidden'); }, 900); }
function cut(a, b) {
  for (const it of items) { if (it.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((it.x - a.x) * dx + (it.y - a.y) * dy) / L)), px = a.x + dx * t, py = a.y + dy * t;
    if ((it.x - px) ** 2 + (it.y - py) ** 2 < it.r * it.r) slice(it, Math.atan2(dy, dx)); }
}
function step(dt) {
  if (window.ADOwner && window.ADOwner.has('slowmo')) dt *= 0.5;
  level = 1 + score / 25;
  spawnT -= dt; if (spawnT <= 0 && !over) { spawn(); spawnT = Math.max(0.45, 1.3 - level * 0.08); }
  const g = H * 1.25;
  for (const it of items) { it.vy += g * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt; if (!it.dead && it.y > H + 60 && it.vy > 0) { it.dead = true; if (!it.mine && !over && !(window.ADOwner && window.ADOwner.has('god'))) { lives--; texts.push({ t: '✕', x: it.x, y: H - 40, l: 1, c: '#ff4d6d' }); if (lives <= 0) end(); } } }
  items = items.filter((it) => !it.dead);
  for (const h of halves) { h.vy += g * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; h.l -= dt * 0.5; }
  halves = halves.filter((h) => h.y < H + 80 && h.l > 0);
  for (const s of splats) { s.vy += (s.spark ? 200 : 600) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt * (s.spark ? 1.2 : 1.6); }
  splats = splats.filter((s) => s.l > 0);
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) { if (combo >= 3) { score += combo; $('s').textContent = score; texts.push({ t: `${combo} FRUIT COMBO +${combo}`, x: W / 2, y: H * 0.35, l: 1.4, c: '#ffd23f', big: 1 }); } combo = 0; } }
  texts = texts.filter((q) => (q.l -= dt) > 0);
  trail = trail.filter((p) => (p.l -= dt * 4) > 0);
}
function bladeCol(i) { const k = window.ADStore && window.ADStore.skin(); if (k === 's_rainbow') return `hsl(${(i * 30 + performance.now() / 4) % 360} 100% 65%)`; return (BLADE[k] || ['#ffffff', '#bfe9ff'])[i % 2 ? 1 : 0]; }
function emoji(ch, px, py, size, rot, clip) {
  x.save(); x.translate(px, py); x.rotate(rot); if (clip) { x.beginPath(); x.rect(clip < 0 ? -size : 0, -size, size, size * 2); x.clip(); }
  x.font = `${size * 1.6}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(ch, 0, 4); x.restore();
}
function draw() {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a3a24'); g.addColorStop(1, '#2c1b10'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // wooden boards
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? 'rgba(255,200,140,.035)' : 'rgba(0,0,0,.08)'; x.fillRect(0, (H / 8) * i, W, H / 8); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, (H / 8) * i, W, 2); }
  for (const s of splats) { x.globalAlpha = Math.max(0, s.l); x.fillStyle = s.c; if (s.spark) { x.shadowColor = s.c; x.shadowBlur = 14; } x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill(); x.shadowBlur = 0; }
  x.globalAlpha = 1;
  for (const it of items) {
    if (it.mine) { x.save(); x.translate(it.x, it.y); x.rotate(it.rot); x.fillStyle = '#2a2d36'; x.beginPath(); x.arc(0, 0, it.r * 0.75, 0, 7); x.fill(); x.fillStyle = '#ff3d3d';
      for (let k = 0; k < 8; k++) { x.rotate(Math.PI / 4); x.beginPath(); x.moveTo(-5, -it.r * 0.7); x.lineTo(0, -it.r * 1.05); x.lineTo(5, -it.r * 0.7); x.fill(); }
      x.fillStyle = performance.now() % 500 < 250 ? '#ff3d3d' : '#ffb0b0'; x.beginPath(); x.arc(0, 0, it.r * 0.25, 0, 7); x.fill(); x.restore(); }
    else { x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16; emoji(it.f[0], it.x, it.y, it.r, it.rot); x.shadowBlur = 0; }
  }
  for (const h of halves) { x.globalAlpha = Math.min(1, h.l); emoji(h.f[0], h.x, h.y, 38, h.rot, h.side); } x.globalAlpha = 1;
  if (trail.length > 1) for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i]; x.strokeStyle = bladeCol(i); x.lineWidth = 2 + 10 * b.l; x.lineCap = 'round'; x.shadowColor = bladeCol(i); x.shadowBlur = 18; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
  x.shadowBlur = 0;
  for (const q of texts) { x.globalAlpha = Math.min(1, q.l); x.font = `900 ${q.big ? 40 : 34}px -apple-system,system-ui,sans-serif`; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#000'; x.strokeText(q.t, q.x, q.y); x.fillStyle = q.c; x.fillText(q.t, q.x, q.y); q.y -= 0.5; }
  x.globalAlpha = 1;
  x.font = '28px sans-serif'; x.textAlign = 'right'; x.fillStyle = '#000'; for (let i = 0; i < 3; i++) { x.globalAlpha = i < lives ? 1 : 0.2; x.fillText('❤️', W - 24 - i * 38, 120); } x.globalAlpha = 1;
}
function frame(t) { const dt = Math.min(0.04, (t - t0) / 1000 || 0.016); t0 = t; if (!document.getElementById('adSplash') && !/demo/.test(location.search)) step(dt); draw(); requestAnimationFrame(frame); }
const pt = (e) => ({ x: e.clientX, y: e.clientY, l: 1 });
cv.addEventListener('pointerdown', (e) => { down = true; trail = [pt(e)]; });
addEventListener('pointermove', (e) => { if (!down || over) return; const p = pt(e), last = trail[trail.length - 1]; trail.push(p); if (trail.length > 14) trail.shift(); if (last) cut(last, p); });
addEventListener('pointerup', () => { down = false; });
$('again').onclick = start; addEventListener('resize', fit); fit(); start();
if (/demo/.test(location.search)) { for (let i = 0; i < 6; i++) items.push({ x: W * (0.2 + i * 0.12), y: H * (0.35 + (i % 3) * 0.12), vx: 0, vy: -10, r: 38, rot: i, vr: 0, mine: i === 4, f: FRUIT[i] }); spawnT = 99; trail = Array.from({ length: 12 }, (_, i) => ({ x: W * 0.25 + i * 50, y: H * 0.7 - i * 22, l: 0.3 + i / 14 })); }
requestAnimationFrame(frame);
