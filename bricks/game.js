// Brick Blitz: break every brick with the ball. Power-ups fall from some bricks: wide paddle, multi-ball, fireball, slow.
const cv = document.getElementById('c'), x = cv.getContext('2d'), $ = (i) => document.getElementById(i);
let W, H, pad, balls, bricks, drops, parts, score, best = +localStorage.adBricksBest || 0, lives, level, over, t0 = 0, held = true, fire = 0, wide = 0, slow = 0, txt = [];
const ROWC = ['#ff4d6d', '#ff9a1f', '#ffd23f', '#3ee08a', '#2bc8ff', '#8b5cff', '#ff3dd2'];
const PW = { w: ['↔', '#2bc8ff'], m: ['●●', '#ffd23f'], f: ['🔥', '#ff7a1f'], s: ['🐢', '#3ee08a'], l: ['❤', '#ff4d6d'] };
const skin = () => (window.ADStore && window.ADStore.skin()) || '';
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(d, 0, 0, d, 0, 0); }
function build() {
  bricks = []; const cols = Math.max(7, Math.min(12, (W / 80) | 0)), bw = Math.min(86, (W - 40) / cols), bh = 26, ox = (W - bw * cols) / 2, oy = 110, rows = Math.min(4 + level, 9);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const pat = (level % 3 === 2) ? ((r + c) % 2 === 0) : (level % 3 === 0) ? (Math.abs(c - cols / 2 + 0.5) < r / 1.3 + 1) : true; if (!pat) continue;
    const hp = r < level - 2 ? 2 : 1; bricks.push({ x: ox + c * bw + 2, y: oy + r * (bh + 4), w: bw - 4, h: bh, hp, max: hp, c: ROWC[r % ROWC.length], p: Math.random() < 0.12 ? 'wmfsl'[(Math.random() * 5) | 0] : null });
  }
}
function newBall(st) { return { x: pad.x, y: pad.y - 14, vx: 0, vy: 0, r: 9, st }; }
function start() { score = 0; lives = 3; level = 1; over = false; fire = wide = slow = 0; $('over').classList.add('hidden'); reset(); $('s').textContent = 0; $('hi').textContent = best; }
function reset() { pad = { x: W / 2, y: H - 60, w: 130 }; balls = [newBall(true)]; held = true; drops = []; parts = []; build(); }
function launch() { if (over) return; for (const b of balls) if (b.st) { b.st = false; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6, sp = 430 + level * 25; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; } held = false; }
function boom(x0, y0, c, n = 12) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 260; parts.push({ x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c }); } }
function hit(br) {
  br.hp -= fire > 0 ? 2 : 1; if (br.hp > 0) return; br.dead = true; score += 10 * level; boom(br.x + br.w / 2, br.y + br.h / 2, br.c);
  if (br.p) drops.push({ x: br.x + br.w / 2, y: br.y, k: br.p });
  $('s').textContent = score; window.ADParty && window.ADParty.report({ score, status: 'Level ' + level });
}
function power(k) {
  txt.push({ t: { w: 'WIDE PADDLE', m: 'MULTI BALL', f: 'FIREBALL', s: 'SLOW BALL', l: 'EXTRA LIFE' }[k], l: 1.3 });
  if (k === 'w') wide = 12; if (k === 'f') fire = 8; if (k === 's') slow = 8; if (k === 'l') lives = Math.min(5, lives + 1);
  if (k === 'm') { const nb = []; for (const b of balls.slice(0, 3)) for (const s of [-1, 1]) { const sp = Math.hypot(b.vx, b.vy) || 450, a = Math.atan2(b.vy, b.vx) + s * 0.5; nb.push({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 9 }); } balls.push(...nb); }
}
function end() { over = true; if (score > best) { best = score; localStorage.adBricksBest = best; window.ADStore && window.ADStore.celebrate(); }
  window.ADParty && window.ADParty.report({ score, status: 'Finished level ' + level, done: true });
  $('ov').textContent = `Score ${score} · Level ${level} · Best ${best}`; $('over').classList.remove('hidden'); }
function step(dt) {
  if (over) return;
  if (window.ADOwner && window.ADOwner.has('fire')) fire = Math.max(fire, 0.5);
  fire = Math.max(0, fire - dt); wide = Math.max(0, wide - dt); slow = Math.max(0, slow - dt);
  pad.w += ((wide > 0 ? 200 : 130) - pad.w) * Math.min(1, dt * 8); pad.x = Math.max(pad.w / 2, Math.min(W - pad.w / 2, pad.x));
  const k = slow > 0 ? 0.6 : 1;
  for (const b of balls) {
    if (b.st) { b.x = pad.x; b.y = pad.y - 14; continue; }
    const n = 3; for (let s = 0; s < n; s++) {
      b.x += b.vx * dt * k / n; b.y += b.vy * dt * k / n;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); } if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); } if (b.y < 80 + b.r) { b.y = 80 + b.r; b.vy = Math.abs(b.vy); }
      if (b.vy > 0 && b.y + b.r > pad.y - 8 && b.y < pad.y + 10 && Math.abs(b.x - pad.x) < pad.w / 2 + b.r) {
        const off = (b.x - pad.x) / (pad.w / 2), sp = Math.min(Math.hypot(b.vx, b.vy) * 1.01, 820), a = -Math.PI / 2 + off * 1.05; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = pad.y - 8 - b.r; }
      for (const br of bricks) { if (br.dead) continue; const cx = Math.max(br.x, Math.min(b.x, br.x + br.w)), cy = Math.max(br.y, Math.min(b.y, br.y + br.h)), dx = b.x - cx, dy = b.y - cy;
        if (dx * dx + dy * dy < b.r * b.r) { hit(br); if (fire <= 0) { if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx || 1) * Math.abs(b.vx); else b.vy = Math.sign(dy || 1) * Math.abs(b.vy); } break; } }
    }
    if (fire > 0 && Math.random() < 0.6) parts.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, l: 0.5, c: '#ff9a1f' });
    if (b.y > H + 20) b.gone = true;
  }
  balls = balls.filter((b) => !b.gone);
  if (!balls.length) { if (!(window.ADOwner && window.ADOwner.has('god'))) lives--; if (lives <= 0) return end(); balls = [newBall(true)]; held = true; fire = 0; }
  bricks = bricks.filter((b) => !b.dead);
  if (!bricks.length) { level++; score += 100; txt.push({ t: 'LEVEL ' + level, l: 1.6 }); window.ADStore && level % 3 === 0 && window.ADStore.celebrate(); const keep = lives; reset(); lives = keep; }
  for (const d of drops) { d.y += 170 * dt; if (d.y > pad.y - 12 && d.y < pad.y + 12 && Math.abs(d.x - pad.x) < pad.w / 2 + 14) { d.got = true; power(d.k); } }
  drops = drops.filter((d) => !d.got && d.y < H + 20);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; p.l -= dt * 1.6; } parts = parts.filter((p) => p.l > 0);
  txt = txt.filter((q) => (q.l -= dt) > 0);
}
function rr(px, py, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(px, py, w, h, r) : x.rect(px, py, w, h); }
function draw() {
  x.clearRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,255,255,.04)'; x.lineWidth = 1; for (let i = 0; i < W; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let j = 0; j < H; j += 40) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  if (bOn()) { x.save(); x.font = '900 12px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(20,14,4,.8)'; x.beginPath(); x.roundRect(W / 2 - 190, 70, 380, 28, 14); x.fill(); x.fillStyle = '#ffd23f'; x.fillText('BUILD MODE · drag to move · tap to add · double tap to delete', W / 2, 89); x.restore(); }
  const sk = skin();
  for (const br of bricks) { const g = x.createLinearGradient(0, br.y, 0, br.y + br.h); g.addColorStop(0, br.c); g.addColorStop(1, shade(br.c)); x.fillStyle = g; x.shadowColor = br.c; x.shadowBlur = sk === 's_neon' ? 16 : 6; rr(br.x, br.y, br.w, br.h, 6); x.fill(); x.shadowBlur = 0;
    x.fillStyle = 'rgba(255,255,255,.35)'; rr(br.x + 4, br.y + 3, br.w - 8, 5, 3); x.fill();
    if (br.max > 1 && br.hp > 1) { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2; rr(br.x + 1, br.y + 1, br.w - 2, br.h - 2, 6); x.stroke(); }
    if (br.hp < br.max) { x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(br.x + br.w * 0.3, br.y + 3); x.lineTo(br.x + br.w * 0.45, br.y + br.h * 0.6); x.lineTo(br.x + br.w * 0.62, br.y + br.h - 3); x.stroke(); }
    if (br.p) { x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '800 13px sans-serif'; x.textAlign = 'center'; x.fillText('★', br.x + br.w / 2, br.y + br.h / 2 + 5); } }
  for (const p of parts) { x.globalAlpha = p.l; x.fillStyle = p.c; x.fillRect(p.x - 2, p.y - 2, 4, 4); } x.globalAlpha = 1;
  for (const d of drops) { const [ic, c] = PW[d.k]; x.fillStyle = c; x.shadowColor = c; x.shadowBlur = 14; rr(d.x - 22, d.y - 12, 44, 24, 12); x.fill(); x.shadowBlur = 0; x.fillStyle = '#10121f'; x.font = '800 14px sans-serif'; x.textAlign = 'center'; x.fillText(ic, d.x, d.y + 5); }
  // paddle
  const pc = sk === 's_gold' ? ['#fff1a8', '#d4a017'] : sk === 's_neon' ? ['#5cf7ff', '#ff3dd2'] : ['#ffffff', '#9aa6c8'];
  const g = x.createLinearGradient(pad.x - pad.w / 2, 0, pad.x + pad.w / 2, 0); g.addColorStop(0, pc[1]); g.addColorStop(0.5, pc[0]); g.addColorStop(1, pc[1]);
  x.fillStyle = g; x.shadowColor = pc[1]; x.shadowBlur = 20; rr(pad.x - pad.w / 2, pad.y - 8, pad.w, 16, 8); x.fill(); x.shadowBlur = 0;
  for (const b of balls) { const bc = fire > 0 ? '#ff7a1f' : sk === 's_plasma' ? `hsl(${(performance.now() / 5) % 360} 100% 65%)` : '#ffffff';
    x.fillStyle = bc; x.shadowColor = bc; x.shadowBlur = sk === 's_plasma' || fire > 0 ? 26 : 12; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.fill(); x.shadowBlur = 0; }
  x.textAlign = 'left'; x.font = '24px sans-serif'; x.fillStyle = '#000'; for (let i = 0; i < lives; i++) x.fillText('❤️', 18 + i * 32, 104);
  x.textAlign = 'right'; x.font = '800 16px sans-serif'; x.fillStyle = '#c9d2ec'; x.fillText('LEVEL ' + level, W - 18, H - 22);
  if (held && !over) { x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '800 18px sans-serif'; x.fillText('Click or press Space to launch', W / 2, H - 110); }
  for (const q of txt) { x.globalAlpha = Math.min(1, q.l); x.textAlign = 'center'; x.font = '900 42px sans-serif'; x.lineWidth = 6; x.strokeStyle = '#000'; x.strokeText(q.t, W / 2, H * 0.55); x.fillStyle = '#ffd23f'; x.fillText(q.t, W / 2, H * 0.55); } x.globalAlpha = 1;
}
function shade(h) { const n = parseInt(h.slice(1), 16), f = (v) => Math.max(0, (v * 0.62) | 0); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function frame(t) { const dt = Math.min(0.033, (t - t0) / 1000 || 0.016); t0 = t; if (!document.getElementById('adSplash') && !/demo/.test(location.search)) step(dt); draw(); requestAnimationFrame(frame); }
const keys = {};
// owner build mode: drag bricks to move them, tap empty space to add one, double tap a brick to delete it. Nothing is saved.
const BLD = { drag: null, dx: 0, dy: 0 };
const bOn = () => window.ADOwner && window.ADOwner.has('build');
const brickAt = (px, py) => bricks.find((b) => !b.dead && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
cv.addEventListener('pointerdown', (e) => { if (!bOn() || e.clientY > H - 140) return; const b = brickAt(e.clientX, e.clientY);
  if (b) { BLD.drag = b; BLD.dx = e.clientX - b.x; BLD.dy = e.clientY - b.y; }
  else { const w = bricks[0] ? bricks[0].w : 70; bricks.push({ x: Math.round((e.clientX - w / 2) / 8) * 8, y: Math.round((e.clientY - 13) / 8) * 8, w, h: 26, hp: 1, max: 1, c: ['#ff3dd2', '#ffd23f', '#3ee08a', '#2bc8ff', '#8b5cff'][(Math.random() * 5) | 0], p: null }); }
  e.stopImmediatePropagation(); }, true);
cv.addEventListener('dblclick', (e) => { if (!bOn()) return; const b = brickAt(e.clientX, e.clientY); if (b) b.dead = true; });
addEventListener('pointerup', () => { BLD.drag = null; });
addEventListener('pointermove', (e) => { if (BLD.drag) { BLD.drag.x = Math.round((e.clientX - BLD.dx) / 8) * 8; BLD.drag.y = Math.round((e.clientY - BLD.dy) / 8) * 8; return; } pad.x = e.clientX; });
cv.addEventListener('pointerdown', (e) => { pad.x = e.clientX; if (held) launch(); });
addEventListener('keydown', (e) => { keys[e.key] = 1; if (e.key === ' ' && held) { e.preventDefault(); launch(); } });
addEventListener('keyup', (e) => { keys[e.key] = 0; });
setInterval(() => { if (keys.ArrowLeft || keys.a) pad.x -= 14; if (keys.ArrowRight || keys.d) pad.x += 14; }, 16);
$('again').onclick = start; addEventListener('resize', () => { fit(); }); fit(); start();
if (/demo/.test(location.search)) { level = 3; reset(); bricks = bricks.filter((_, i) => i % 5 !== 1); balls = [{ x: W * 0.55, y: H * 0.6, vx: 300, vy: -350, r: 9 }, { x: W * 0.4, y: H * 0.5, vx: -300, vy: -350, r: 9 }]; held = false; fire = 6; drops.push({ x: W * 0.3, y: H * 0.65, k: 'm' }, { x: W * 0.7, y: H * 0.55, k: 'w' }); }
requestAnimationFrame(frame);

(function hook() { if (!window.ADOwner) return setTimeout(hook, 300); window.ADOwner.on((k, once) => { if (once && k === 'skip' && !over) { for (const b of bricks) b.dead = true; } }); })();
