// Block Burst: place the three pieces on an 8x8 board; full rows and columns burst.
const cv = document.getElementById('c'), x = cv.getContext('2d'), N = 8;
const COLORS = ['#ff3dd2', '#2bc8ff', '#ffd23f', '#3ee08a', '#ff7a3d', '#8b5cff', '#ff4d6d'];
const SHAPES = [[[0,0]],[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[0,3]],
  [[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],[[0,0],[0,1],[1,1]],[[1,0],[0,1],[1,1]],[[0,0],[1,0],[1,1]],[[0,0],[1,0],[0,1]],
  [[0,0],[0,1],[0,2],[1,2],[2,2]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[1,0],[2,0],[2,1],[2,2]],[[1,0],[1,1],[0,2],[1,2]],[[0,0],[1,0],[1,1],[2,1]]];
let B, pieces, score, shown, best = +localStorage.adBlocksBest || 0, drag = null, parts = [], texts = [], combo = 0, shake = 0, W, H, cell, ox, oy, tray;
const $ = (i) => document.getElementById(i);
function fit() {
  const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  cell = Math.floor(Math.min((W - 30) / N, (H - 260) / N, 62)); ox = (W - cell * N) / 2; oy = 80; tray = oy + cell * N + 30;
}
function newPiece() { const s = SHAPES[Math.random() * SHAPES.length | 0]; return { s, c: COLORS[Math.random() * COLORS.length | 0], used: false }; }
function deal() { pieces = [newPiece(), newPiece(), newPiece()]; }
function start() { B = Array.from({ length: N }, () => Array(N).fill(null)); score = 0; shown = 0; combo = 0; deal(); $('over').classList.add('hidden'); }
const fits = (p, cx, cy) => p.s.every(([a, b]) => cx + a >= 0 && cy + b >= 0 && cx + a < N && cy + b < N && !B[cy + b][cx + a]);
const anyFit = () => pieces.some((p) => !p.used && [...Array(N * N).keys()].some((i) => fits(p, i % N, i / N | 0)));
function burst(px, py, c, n = 10) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 6; parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, c, l: 1, r: 3 + Math.random() * 5 }); } }
function place(p, cx, cy) {
  for (const [a, b] of p.s) { B[cy + b][cx + a] = { c: p.c, t: 0 }; }
  p.used = true; score += p.s.length;
  const rows = [], cols = [];
  for (let i = 0; i < N; i++) { if (B[i].every(Boolean)) rows.push(i); if (B.every((r) => r[i])) cols.push(i); }
  const n = rows.length + cols.length;
  if (n) {
    combo++; const pts = n * 10 * n * combo; score += pts; shake = 6 + n * 3;
    for (const r of rows) for (let i = 0; i < N; i++) { if (B[r][i]) burst(ox + (i + .5) * cell, oy + (r + .5) * cell, B[r][i].c, 6); }
    for (const c of cols) for (let i = 0; i < N; i++) { if (B[i][c]) burst(ox + (c + .5) * cell, oy + (i + .5) * cell, B[i][c].c, 6); }
    for (const r of rows) B[r].fill(null); for (const c of cols) for (let i = 0; i < N; i++) B[i][c] = null;
    texts.push({ t: n > 1 ? `${n} LINES! +${pts}` : `+${pts}`, y: oy + cell * N / 2, l: 1, big: n > 1 });
    if (combo > 1) texts.push({ t: `COMBO x${combo}`, y: oy + cell * N / 2 + 50, l: 1.2 });
  } else combo = 0;
  if (score > best) { best = score; localStorage.adBlocksBest = best; }
  window.ADParty && window.ADParty.report({ score, status: combo > 1 ? 'Combo x' + combo : 'Playing' });
  if (pieces.every((q) => q.used)) deal();
  if (!anyFit()) setTimeout(() => { if (score >= best && score > 0) window.ADStore && window.ADStore.celebrate(); $('ov').textContent = `Score ${score} · Best ${best}`; window.ADParty && window.ADParty.report({ score, status: 'Finished', done: true }); $('over').classList.remove('hidden'); }, 500);
}
function trayPos(i) { const w = W / 3; return { x: w * i + w / 2, y: tray + 70 }; }
const SKINS = { s_candy: ['#ffb3d9', '#a8e6ff', '#fff3a8', '#b8f5c8', '#ffd1a8', '#d9c2ff', '#ffb8c4'], s_gold: ['#ffd700', '#f0c040', '#e6b422', '#ffcf40', '#d4a017', '#ffe066', '#c9a227'], s_ice: ['#e8f7ff', '#bfe9ff', '#8fd8ff', '#6cc6ff', '#d8f0ff', '#a6dcff', '#cfe8ff'] };
const skinC = (c) => { const k = window.ADStore && window.ADStore.skin(), P = SKINS[k]; return P ? P[COLORS.indexOf(c)] || c : c; };
function drawBlock(px, py, s, c, a = 1) {
  c = skinC(c);
  if (window.ADStore && window.ADStore.skin() === 's_neon') { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = 3; x.shadowColor = c; x.shadowBlur = 16; x.beginPath(); x.roundRect(px + 4, py + 4, s - 8, s - 8, s * .2); x.stroke(); x.fillStyle = c + '22'; x.fill(); x.shadowBlur = 0; x.globalAlpha = 1; return; }
  x.globalAlpha = a; const g = x.createLinearGradient(px, py, px, py + s); g.addColorStop(0, '#fff'); g.addColorStop(.12, c); g.addColorStop(1, c + '99');
  x.fillStyle = g; x.shadowColor = c; x.shadowBlur = 14; x.beginPath(); x.roundRect(px + 2, py + 2, s - 4, s - 4, s * .22); x.fill(); x.shadowBlur = 0;
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.roundRect(px + 6, py + 5, s - 12, s * .22, 4); x.fill(); x.globalAlpha = 1;
}
function hover() { if (!drag) return null; const p = pieces[drag.i]; const cx = Math.round((drag.x - drag.ax - ox) / cell), cy = Math.round((drag.y - drag.ay - oy) / cell); return fits(p, cx, cy) ? { cx, cy } : null; }
function frame(t) {
  x.clearRect(0, 0, W, H); x.save(); if (shake > 0) { x.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= .88; if (shake < .3) shake = 0; }
  // board
  x.fillStyle = 'rgba(255,255,255,.05)'; x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.roundRect(ox - 8, oy - 8, cell * N + 16, cell * N + 16, 18); x.fill(); x.stroke();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { x.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.07)'; x.beginPath(); x.roundRect(ox + c * cell + 2, oy + r * cell + 2, cell - 4, cell - 4, 6); x.fill(); }
  const h = hover();
  if (h) { const p = pieces[drag.i]; for (const [a, b] of p.s) drawBlock(ox + (h.cx + a) * cell, oy + (h.cy + b) * cell, cell, p.c, .35); }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (B[r][c]) { const q = B[r][c]; q.t = Math.min(1, q.t + .12); const s = cell * (.6 + .4 * q.t); drawBlock(ox + c * cell + (cell - s) / 2, oy + r * cell + (cell - s) / 2, s, q.c); }
  // tray
  pieces.forEach((p, i) => { if (p.used) return; const s = cell * .55, d = drag && drag.i === i; const w = Math.max(...p.s.map(([a]) => a)) + 1, hh = Math.max(...p.s.map(([, b]) => b)) + 1;
    const ss = d ? cell : s, bx = d ? drag.x - drag.ax : trayPos(i).x - w * s / 2, by = d ? drag.y - drag.ay : trayPos(i).y - hh * s / 2 + Math.sin(t / 400 + i) * 4;
    for (const [a, b] of p.s) drawBlock(bx + a * ss, by + b * ss, ss, p.c); });
  // sparks and words
  parts = parts.filter((p) => (p.l -= .025) > 0); for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .25; x.globalAlpha = p.l; x.fillStyle = p.c; x.shadowColor = p.c; x.shadowBlur = 10; x.beginPath(); x.arc(p.x, p.y, p.r * p.l, 0, 7); x.fill(); }
  x.shadowBlur = 0; x.globalAlpha = 1;
  texts = texts.filter((q) => (q.l -= .015) > 0); for (const q of texts) { x.globalAlpha = Math.min(1, q.l * 2); x.font = `900 ${q.big ? 46 : 34}px -apple-system,system-ui,sans-serif`; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#000'; q.y -= .6; x.strokeText(q.t, W / 2, q.y); const g = x.createLinearGradient(0, q.y - 30, 0, q.y); g.addColorStop(0, '#fff'); g.addColorStop(1, '#ffd23f'); x.fillStyle = g; x.fillText(q.t, W / 2, q.y); }
  x.globalAlpha = 1; x.restore();
  shown += (score - shown) * .2; $('s').textContent = Math.round(shown); $('hi').textContent = best;
  requestAnimationFrame(frame);
}
cv.addEventListener('pointerdown', (e) => {
  const s = cell * .55;
  pieces.forEach((p, i) => { if (p.used) return; const { x: tx, y: ty } = trayPos(i); if (Math.abs(e.clientX - tx) < W / 6 && Math.abs(e.clientY - ty) < 80) {
    const w = Math.max(...p.s.map(([a]) => a)) + 1, hh = Math.max(...p.s.map(([, b]) => b)) + 1; drag = { i, x: e.clientX, y: e.clientY, ax: w * cell / 2, ay: hh * cell + 30 }; } });
});
addEventListener('pointermove', (e) => { if (drag) { drag.x = e.clientX; drag.y = e.clientY; } });
addEventListener('pointerup', () => { if (!drag) return; const h = hover(); if (h) place(pieces[drag.i], h.cx, h.cy); drag = null; });
$('again').onclick = start;
addEventListener('resize', fit); fit(); start();
if (/demo/.test(location.search)) { for (let r = 3; r < 8; r++) for (let c = 0; c < 8; c++) if (Math.random() < .62) B[r][c] = { c: COLORS[(r + c) % COLORS.length], t: 1 }; score = 1280; }
requestAnimationFrame(frame);
