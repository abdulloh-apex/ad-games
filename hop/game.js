// Sky Hop: bounce up forever. Springs, rockets, breaking clouds and blob monsters. Original game for AD GAMES.
const cv = document.getElementById('c'), x = cv.getContext('2d'), $ = (i) => document.getElementById(i);
const GW = 420; // game width in world units, scaled to fit the screen
let W, H, S, me, plats, mons, coins, parts, camY, score, best = +localStorage.adHopBest || 0, over = false, t0 = 0, time = 0, keys = {}, tilt = 0, pointerX = null, shake = 0, coinN = 0;
const SKINS = { s_bunny: ['#ffffff', '#ff8ab3'], s_robot: ['#9aa6c8', '#2bc8ff'], s_galaxy: ['#5a2bff', '#ff3dd2'] };
const OWN = (k) => window.ADOwner && window.ADOwner.has(k);
const rnd = (a, b) => a + Math.random() * (b - a);
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(d, 0, 0, d, 0, 0); S = Math.min(W / GW, H / 640); }
function plat(y) {
  const h = -y, r = Math.random(), lvl = Math.min(1, h / 12000);
  const k = h < 300 ? 'n' : r < 0.1 + lvl * 0.15 ? 'move' : r < 0.18 + lvl * 0.2 ? 'break' : r < 0.22 + lvl * 0.1 ? 'cloud' : 'n';
  const p = { x: rnd(10, GW - 80), y, w: 70, k, vx: k === 'move' ? rnd(40, 90 + lvl * 80) * (Math.random() < 0.5 ? -1 : 1) : 0, spring: k === 'n' && Math.random() < 0.08, rocket: k === 'n' && h > 800 && Math.random() < 0.018, gone: false };
  plats.push(p);
  if (h > 1500 && Math.random() < 0.05 + lvl * 0.06) mons.push({ x: rnd(30, GW - 30), y: y - 60, vx: rnd(30, 70), r: 18, ph: rnd(0, 6), dead: false });
  if (Math.random() < 0.35) coins.push({ x: p.x + 35, y: y - 34, got: false, ph: rnd(0, 6) });
}
function start() {
  plats = []; mons = []; coins = []; parts = []; over = false; score = 0; camY = 0; time = 0; coinN = 0;
  me = { x: GW / 2, y: -40, vx: 0, vy: -620, face: 1, squash: 0, rocket: 0, spin: 0 };
  plats.push({ x: GW / 2 - 35, y: 0, w: 70, k: 'n', vx: 0 });
  let y = 0; while (y > -900) { y -= rnd(55, 85); plat(y); }
  $('over').classList.add('hidden'); $('s').textContent = 0; $('hi').textContent = best;
}
function burst(px, py, c, n = 10, sp = 160) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(sp * 0.3, sp); parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(0.3, 0.7), c, r: rnd(2, 4) }); } }
function bounce(v) { me.vy = v; me.squash = 0.3; }
function step(dt) {
  time += dt; const lvl = Math.min(1, score / 12000);
  // controls: keys, tilt or finger/mouse x
  let ix = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
  if (!ix && pointerX != null) { const tx = (pointerX - (W - GW * S) / 2) / S; ix = Math.max(-1, Math.min(1, (tx - me.x) / 60)); }
  if (!ix && Math.abs(tilt) > 3) ix = Math.max(-1, Math.min(1, tilt / 20));
  me.vx += (ix * 330 - me.vx) * Math.min(1, dt * 10); if (ix) me.face = Math.sign(ix);
  if (me.rocket > 0 || OWN('jet')) { me.rocket -= dt; me.vy = -900; if (Math.random() < 0.8) parts.push({ x: me.x + rnd(-6, 6), y: me.y + 18, vx: rnd(-30, 30), vy: rnd(150, 260), l: 0.4, c: Math.random() < 0.5 ? '#ffb21f' : '#ff5a3c', r: rnd(3, 6) }); }
  else me.vy += 1500 * dt;
  me.x += me.vx * dt; me.y += me.vy * dt; if (me.x < -15) me.x += GW + 30; if (me.x > GW + 15) me.x -= GW + 30;
  me.squash *= 0.86; if (me.spin > 0) me.spin -= dt;
  for (const p of plats) { if (p.vx) { p.x += p.vx * dt; if (p.x < 0 || p.x + p.w > GW) p.vx *= -1; }
    if (p.k === 'cloud' && p.touched) p.fade = (p.fade || 0) + dt * 2;
    if (me.vy > 0 && !p.gone && me.x > p.x - 12 && me.x < p.x + p.w + 12 && me.y + 18 >= p.y && me.y + 18 - me.vy * dt <= p.y + 4) {
      if (p.k === 'break') { p.gone = true; burst(p.x + 35, p.y, '#b08a5a', 14, 140); continue; }
      me.y = p.y - 18;
      if (p.spring) { bounce(-1150); me.spin = 0.6; burst(me.x, p.y, '#ffd23f', 12); }
      else if (p.rocket) { me.rocket = 2.2; p.rocket = false; }
      else bounce(-650);
      if (p.k === 'cloud') { p.touched = true; }
      burst(me.x, p.y, 'rgba(255,255,255,.8)', 5, 80); } }
  plats = plats.filter((p) => !(p.k === 'cloud' && p.fade > 1));
  for (const m of mons) { if (m.dead) { m.y += 600 * dt; continue; } m.x += Math.sin(time * 2 + m.ph) * m.vx * dt * 2;
    const d = Math.hypot(m.x - me.x, m.y - me.y); if (d < m.r + 16) { if (me.vy > 0 && me.y < m.y || me.rocket > 0 || OWN('god')) { m.dead = true; bounce(-760); burst(m.x, m.y, '#ff3dd2', 18, 220); shake = 6; } else if (!over) { die(); } } }
  for (const c of coins) if (!c.got && Math.hypot(c.x - me.x, c.y - me.y) < 26) { c.got = true; coinN++; burst(c.x, c.y, '#ffd23f', 8, 120); }
  // camera only goes up
  const top = me.y - 640 * 0.42; if (top < camY) camY = top;
  score = Math.max(score, Math.floor(-me.y / 10) + coinN * 5); $('s').textContent = score;
  let hi = Math.min(...plats.map((p) => p.y)); while (hi > camY - 300) { hi -= rnd(55, 85 + lvl * 50); plat(hi); }
  plats = plats.filter((p) => p.y < camY + 760); mons = mons.filter((m) => m.y < camY + 800); coins = coins.filter((c) => c.y < camY + 760);
  if (me.y > camY + 680) { if (OWN('god')) { me.y = camY + 600; bounce(-1100); } else die(); }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.l -= dt; } parts = parts.filter((p) => p.l > 0); shake *= 0.85;
}
function die() {
  over = true; if (score > best) { best = score; localStorage.adHopBest = best; window.ADStore && window.ADStore.celebrate(); }
  window.ADParty && window.ADParty.report({ score, status: 'Fell at ' + score, done: true });
  setTimeout(() => { $('ov').textContent = `Height ${score} · Best ${best}`; $('over').classList.remove('hidden'); }, 600);
}
function sky() {
  const h = -camY, t = Math.min(1, h / 9000), t2 = Math.max(0, Math.min(1, (h - 9000) / 9000));
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  let top = mix([86, 170, 255], [255, 120, 150], t), bot = mix([200, 236, 255], [255, 210, 150], t);
  top = mix(top, [10, 6, 40], t2); bot = mix(bot, [50, 20, 90], t2);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${bot})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (t2 > 0) { x.fillStyle = `rgba(255,255,255,${t2})`; for (let i = 0; i < 80; i++) { const sx = (i * 173) % W, sy = ((i * 97 + h * 0.05) % H); x.fillRect(sx, sy, 2, 2); } }
  x.fillStyle = `rgba(255,255,255,${0.55 * (1 - t2)})`; for (let i = 0; i < 6; i++) { const cx = ((i * 211 + time * 8) % (W + 200)) - 100, cy = ((i * 157 - camY * 0.2 * S) % (H + 100)); x.beginPath(); x.ellipse(cx, cy, 70, 22, 0, 0, 7); x.ellipse(cx + 40, cy - 12, 40, 20, 0, 0, 7); x.fill(); }
}
function draw() {
  sky();
  x.save(); const ox = (W - GW * S) / 2; x.translate(ox + (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); x.scale(S, S); x.translate(0, -camY);
  for (const p of plats) { if (p.gone) continue; x.globalAlpha = p.fade ? Math.max(0, 1 - p.fade) : 1;
    const c = p.k === 'move' ? ['#2bc8ff', '#1a7fb0'] : p.k === 'break' ? ['#c89a62', '#8a6436'] : p.k === 'cloud' ? ['#ffffff', '#d7e4f5'] : ['#5ee07a', '#2e9e4a'];
    x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.roundRect(p.x + 3, p.y + 5, p.w, 14, 7); x.fill();
    const g = x.createLinearGradient(0, p.y, 0, p.y + 14); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.beginPath(); x.roundRect(p.x, p.y, p.w, 14, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(p.x + 8, p.y + 2, p.w - 16, 3);
    if (p.k === 'break') { x.strokeStyle = '#6a4a22'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(p.x + 30, p.y); x.lineTo(p.x + 36, p.y + 7); x.lineTo(p.x + 31, p.y + 14); x.stroke(); }
    if (p.spring) { x.strokeStyle = '#9aa6c8'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 4; i++) { x.moveTo(p.x + 26, p.y - 3 - i * 4); x.lineTo(p.x + 44, p.y - 5 - i * 4); } x.stroke(); x.fillStyle = '#ffd23f'; x.fillRect(p.x + 24, p.y - 20, 22, 5); }
    if (p.rocket) { x.fillStyle = '#e9eef7'; x.beginPath(); x.roundRect(p.x + 28, p.y - 30, 14, 26, 6); x.fill(); x.fillStyle = '#ff5a3c'; x.beginPath(); x.moveTo(p.x + 28, p.y - 24); x.lineTo(p.x + 35, p.y - 36); x.lineTo(p.x + 42, p.y - 24); x.fill(); }
    x.globalAlpha = 1; }
  for (const c of coins) { if (c.got) continue; const sx = Math.abs(Math.cos(time * 3 + c.ph)); const g = x.createRadialGradient(c.x - 2, c.y - 2, 1, c.x, c.y, 10); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.6, '#ffd23f'); g.addColorStop(1, '#b8860b'); x.fillStyle = g; x.beginPath(); x.ellipse(c.x, c.y, 9 * sx + 1, 9, 0, 0, 7); x.fill(); }
  for (const m of mons) { x.save(); x.translate(m.x, m.y); const wob = Math.sin(time * 6 + m.ph) * 0.08; x.scale(1 + wob, 1 - wob);
    x.fillStyle = m.dead ? '#888' : '#b04aff'; x.beginPath(); x.arc(0, 0, m.r, Math.PI, 0); x.lineTo(m.r, m.r * 0.7); for (let i = 3; i >= 0; i--) x.lineTo(-m.r + i * m.r * 0.66, m.r * (i % 2 ? 0.45 : 0.75)); x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(-6, -4, 5, 0, 7); x.arc(6, -4, 5, 0, 7); x.fill(); x.fillStyle = '#20103a'; x.beginPath(); x.arc(-5, -3, 2.4, 0, 7); x.arc(7, -3, 2.4, 0, 7); x.fill(); x.restore(); }
  // the hopper
  const sk = window.ADStore && SKINS[window.ADStore.skin()], c1 = sk ? sk[0] : '#ffd23f', c2 = sk ? sk[1] : '#ff8a3d';
  x.save(); x.translate(me.x, me.y); const st = Math.min(0.25, Math.abs(me.vy) / 4000);
  x.scale((1 + me.squash - st) * me.face, 1 - me.squash + st); if (me.spin > 0) x.rotate((0.6 - me.spin) / 0.6 * 6.28 * me.face);
  x.fillStyle = 'rgba(0,0,0,.15)'; x.beginPath(); x.ellipse(2, 20, 14, 4, 0, 0, 7); x.fill();
  const g = x.createLinearGradient(0, -18, 0, 18); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.roundRect(-16, -18, 32, 36, 12); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(4, -6, 6, 0, 7); x.arc(-6, -6, 5, 0, 7); x.fill(); x.fillStyle = '#1a1206'; x.beginPath(); x.arc(6, -5, 2.6, 0, 7); x.arc(-4, -5, 2.3, 0, 7); x.fill();
  x.strokeStyle = '#1a1206'; x.lineWidth = 2; x.beginPath(); x.arc(0, 3, 6, 0.2, 2.9); x.stroke();
  x.fillStyle = c2; x.fillRect(-12, 16, 8, 6); x.fillRect(4, 16, 8, 6);
  if (me.rocket > 0 || OWN('jet')) { x.fillStyle = '#e9eef7'; x.beginPath(); x.roundRect(-24, -10, 10, 24, 4); x.fill(); }
  x.restore();
  for (const p of parts) { x.globalAlpha = Math.min(1, p.l * 2); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.restore();
  // side fade where the play area ends on wide screens
  const ox2 = (W - GW * S) / 2; if (ox2 > 4) { x.fillStyle = 'rgba(5,8,20,.35)'; x.fillRect(0, 0, ox2, H); x.fillRect(W - ox2, 0, ox2, H); }
  x.fillStyle = 'rgba(10,12,20,.55)'; x.beginPath(); x.roundRect(W / 2 - 60, H - 56, 120, 36, 18); x.fill(); x.fillStyle = '#ffd23f'; x.font = '800 15px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('● ' + coinN, W / 2, H - 32);
}
function frame(t) { const dt = Math.min(0.033, (t - t0) / 1000 || 0.016); t0 = t; if (!over && !document.getElementById('adSplash') && !/demo/.test(location.search)) step(dt); else time += dt; draw(); requestAnimationFrame(frame); }
addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; }); addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) pointerX = e.clientX; }); cv.addEventListener('pointerdown', (e) => { pointerX = e.clientX; }); addEventListener('pointerup', () => { pointerX = null; });
addEventListener('deviceorientation', (e) => { tilt = e.gamma || 0; });
addEventListener('ad-owner-once', (e) => { if (e.detail === 'up' && !over) { me.y -= 5000; camY -= 5000; plats = plats.filter((p) => p.y < camY + 760); let y = camY + 700; while (y > camY - 300) { y -= rnd(55, 85); plat(y); } me.vy = -800; } });
$('again').onclick = start; addEventListener('resize', fit); fit(); start();
if (/demo/.test(location.search)) { me.y = -260; me.vy = -300; me.squash = 0.15; camY = -560; for (let y = -240; y > -900; y -= 70) plat(y); mons.push({ x: 300, y: -700, vx: 40, r: 18, ph: 1, dead: false }); plats.push({ x: me.x - 35, y: -230, w: 70, k: 'n', vx: 0, spring: true }); coins.push({ x: me.x + 60, y: -330, got: false, ph: 0 }, { x: me.x + 90, y: -380, got: false, ph: 1 }); }
requestAnimationFrame(frame);
