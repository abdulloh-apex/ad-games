// Snake Arena: steer with the mouse or arrow keys, eat glowing orbs to grow, and make the bot snakes crash into you. Hold to boost.
const cv = document.getElementById('c'), x = cv.getContext('2d'), $ = (i) => document.getElementById(i);
const WORLD = 3000, NAMES = ['Viper', 'Noodle', 'Zigzag', 'Comet', 'Slinky', 'Mamba', 'Pixel', 'Nova', 'Turbo', 'Ziggy', 'Blaze', 'Wiggles', 'Shadow', 'Coil'];
let W, H, snakes, orbs, me, cam = { x: 0, y: 0 }, score, best = +localStorage.adSnakeBest || 0, over, mouse = { x: 0, y: 0 }, keys = {}, boost = false, t0 = 0, parts = [];
const SK = { s_tiger: ['#ff9a1f', '#1a1a1a'], s_rainbow: null, s_dragon: ['#2fd17a', '#0e5a38'] };
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(d, 0, 0, d, 0, 0); }
const rnd = (a, b) => a + Math.random() * (b - a);
function snake(px, py, color, bot, name) { const s = { pts: [], a: rnd(0, 6.28), len: 30, color, bot, name, alive: true, turn: 0, think: 0 }; for (let i = 0; i < 30; i++) s.pts.push({ x: px - i * 6, y: py }); return s; }
function orb(px, py, v = 1) { orbs.push({ x: px ?? rnd(40, WORLD - 40), y: py ?? rnd(40, WORLD - 40), v, c: `hsl(${rnd(0, 360) | 0} 90% 60%)`, r: 4 + v * 2 }); }
const BOT = { easy: { think: [0.45, 0.9], look: 38, sp: 165, hunt: 0, n: 7 }, normal: { think: [0.2, 0.6], look: 60, sp: 190, hunt: 0, n: 9 }, hard: { think: [0.12, 0.3], look: 85, sp: 200, hunt: 320, n: 10 }, insane: { think: [0.06, 0.16], look: 110, sp: 215, hunt: 520, n: 13 } };
let lvl = localStorage.adSnakeBots in BOT ? localStorage.adSnakeBots : 'normal';
function setLvl(v) { lvl = v; localStorage.adSnakeBots = v; document.querySelectorAll('#botl button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
document.getElementById('botl').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; setLvl(b.dataset.v); start(); b.blur(); });
setLvl(lvl);
function start() {
  snakes = []; orbs = []; score = 0; over = false; parts = [];
  me = snake(WORLD / 2, WORLD / 2, '#3ee08a', false, 'You'); snakes.push(me);
  for (let i = 0; i < BOT[lvl].n; i++) snakes.push(snake(rnd(200, WORLD - 200), rnd(200, WORLD - 200), `hsl(${i * 28} 80% 60%)`, true, NAMES[i % NAMES.length]));
  for (let i = 0; i < 600; i++) orb();
  $('over').classList.add('hidden'); $('s').textContent = 0; $('hi').textContent = best;
}
function die(s) {
  if (s === me && window.ADOwner && window.ADOwner.has('god')) return;
  s.alive = false;
  for (let i = 0; i < s.pts.length; i += 3) orb(s.pts[i].x + rnd(-6, 6), s.pts[i].y + rnd(-6, 6), 2);
  for (let i = 0; i < 30; i++) { const a = rnd(0, 6.28), v = rnd(1, 5); parts.push({ x: s.pts[0].x, y: s.pts[0].y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: s.color }); }
  if (s === me) { over = true; if (score > best) { best = score; localStorage.adSnakeBest = best; window.ADStore && window.ADStore.celebrate(); }
    window.ADParty && window.ADParty.report({ score, status: 'Crashed at length ' + score, done: true });
    setTimeout(() => { $('ov').textContent = `Length ${score} · Best ${best}`; $('over').classList.remove('hidden'); }, 700); }
  else setTimeout(() => { const i = snakes.indexOf(s); if (i >= 0 && !over) snakes[i] = snake(rnd(200, WORLD - 200), rnd(200, WORLD - 200), s.color, true, s.name); }, 3000);
}
function step(dt) {
  for (const s of snakes) {
    if (!s.alive) continue;
    const h = s.pts[0];
    let want = s.a;
    if (!s.bot) { if (keys.ArrowLeft || keys.a) want = s.a - 4 * dt; else if (keys.ArrowRight || keys.d) want = s.a + 4 * dt; else want = Math.atan2(mouse.y - H / 2, mouse.x - W / 2); }
    else {
      s.think -= dt;
      const B = BOT[lvl];
      if (s.think <= 0) { s.think = rnd(B.think[0], B.think[1]); s.hunting = false;
        const mh = me.alive && me.pts[0], md = mh ? Math.hypot(mh.x - h.x, mh.y - h.y) : 1e9;
        if (B.hunt && md < B.hunt && s.len > 26) { const lead = 70 + md * 0.25; s.goal = Math.atan2(mh.y + Math.sin(me.a) * lead - h.y, mh.x + Math.cos(me.a) * lead - h.x); s.hunting = true; }
        else { let bd = 1e9, tgt = null; for (const o of orbs) { const d = ((o.x - h.x) ** 2 + (o.y - h.y) ** 2) / (o.v || 1); if (d < bd) { bd = d; tgt = o; } } s.goal = tgt ? Math.atan2(tgt.y - h.y, tgt.x - h.x) : s.a + rnd(-1, 1); } }
      want = s.goal;
      // look ahead (three feelers on smarter bots) and swerve away from walls and bodies
      const feel = (ang) => { const ax = h.x + Math.cos(ang) * B.look, ay = h.y + Math.sin(ang) * B.look; if (ax < 60 || ay < 60 || ax > WORLD - 60 || ay > WORLD - 60) return true;
        for (const o of snakes) if (o !== s && o.alive) for (let i = 0; i < o.pts.length; i += 4) { const p = o.pts[i]; if ((p.x - ax) ** 2 + (p.y - ay) ** 2 < 900) return true; } return false; };
      const ax = h.x + Math.cos(s.a) * B.look, ay = h.y + Math.sin(s.a) * B.look;
      if (ax < 60 || ay < 60 || ax > WORLD - 60 || ay > WORLD - 60) want = Math.atan2(WORLD / 2 - h.y, WORLD / 2 - h.x);
      else if (feel(s.a)) { if (lvl === 'easy' || lvl === 'normal') want = s.a + 1.6; else want = !feel(s.a - 0.9) ? s.a - 1.2 : !feel(s.a + 0.9) ? s.a + 1.2 : s.a + 2.4; s.hunting = false; }
    }
    let d = ((want - s.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; s.a += Math.max(-4 * dt, Math.min(4 * dt, d));
    const fast = (!s.bot && boost && s.len > 20) || (s.bot && s.hunting && s.len > 30), sp = (fast ? 340 : s.bot ? BOT[lvl].sp : 190) * dt;
    if (fast && Math.random() < 0.3 && !(s === me && window.ADOwner && window.ADOwner.has('turbo'))) { s.len -= 0.5; const tl = s.pts[s.pts.length - 1]; orb(tl.x, tl.y, 0.5); }
    s.pts.unshift({ x: h.x + Math.cos(s.a) * sp, y: h.y + Math.sin(s.a) * sp });
    // keep the body points evenly spaced
    while (s.pts.length > s.len) s.pts.pop();
    const n = s.pts[0], r = 9 + Math.min(14, s.len / 40);
    if (n.x < 0 || n.y < 0 || n.x > WORLD || n.y > WORLD) { die(s); continue; }
    for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; if ((o.x - n.x) ** 2 + (o.y - n.y) ** 2 < (r + o.r) ** 2) { orbs.splice(i, 1); s.len += o.v * 2; if (s === me) { score = Math.floor(s.len); $('s').textContent = score; window.ADParty && window.ADParty.report({ score, status: 'Length ' + score }); } } }
    for (const o of snakes) if (o !== s && o.alive) { for (let i = 2; i < o.pts.length; i += 2) { const p = o.pts[i]; if ((p.x - n.x) ** 2 + (p.y - n.y) ** 2 < r * r) { die(s); break; } } if (!s.alive) break; }
  }
  while (orbs.length < 600) orb();
  parts = parts.filter((p) => (p.l -= dt * 1.5) > 0); for (const p of parts) { p.x += p.vx; p.y += p.vy; }
  cam.x += (me.pts[0].x - cam.x) * 0.15; cam.y += (me.pts[0].y - cam.y) * 0.15;
}
function segColor(s, i) {
  if (s !== me) return s.color;
  const k = window.ADStore && window.ADStore.skin();
  if (k === 's_rainbow') return `hsl(${(i * 8 + performance.now() / 10) % 360} 90% 60%)`;
  if (SK[k]) return (Math.floor(i / 4) % 2) ? SK[k][1] : SK[k][0];
  return i % 8 < 4 ? '#3ee08a' : '#2fc977';
}
function draw() {
  x.fillStyle = '#0b0e16'; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2 - cam.x, H / 2 - cam.y);
  // hex floor
  x.strokeStyle = 'rgba(255,255,255,.04)'; x.lineWidth = 1;
  const g0x = Math.floor((cam.x - W / 2) / 60) * 60, g0y = Math.floor((cam.y - H / 2) / 52) * 52;
  for (let gy = g0y; gy < cam.y + H / 2 + 60; gy += 52) for (let gx = g0x; gx < cam.x + W / 2 + 60; gx += 60) { const ox = (Math.round(gy / 52) % 2) * 30; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; x.lineTo(gx + ox + Math.cos(a) * 30, gy + Math.sin(a) * 30); } x.closePath(); x.stroke(); }
  x.strokeStyle = 'rgba(255,61,90,.6)'; x.lineWidth = 6; x.strokeRect(0, 0, WORLD, WORLD);
  for (const o of orbs) { if (Math.abs(o.x - cam.x) > W / 2 + 20 || Math.abs(o.y - cam.y) > H / 2 + 20) continue; x.fillStyle = o.c; x.shadowColor = o.c; x.shadowBlur = 12; x.beginPath(); x.arc(o.x, o.y, o.r, 0, 7); x.fill(); }
  x.shadowBlur = 0;
  for (const s of snakes) {
    if (!s.alive) continue; const r = 9 + Math.min(14, s.len / 40);
    for (let i = s.pts.length - 1; i >= 0; i -= 2) { const p = s.pts[i]; x.fillStyle = segColor(s, i); x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill(); }
    const h = s.pts[0]; x.fillStyle = segColor(s, 0); x.beginPath(); x.arc(h.x, h.y, r * 1.1, 0, 7); x.fill();
    for (const sd of [-1, 1]) { const ex = h.x + Math.cos(s.a + sd * 0.6) * r * 0.6, ey = h.y + Math.sin(s.a + sd * 0.6) * r * 0.6; x.fillStyle = '#fff'; x.beginPath(); x.arc(ex, ey, r * 0.35, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(ex + Math.cos(s.a) * 2, ey + Math.sin(s.a) * 2, r * 0.17, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '600 12px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(s.name, h.x, h.y - r - 8);
  }
  for (const p of parts) { x.globalAlpha = p.l; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 4, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.restore();
  // mini leaderboard
  const top = snakes.filter((s) => s.alive).sort((a, b) => b.len - a.len).slice(0, 5);
  x.fillStyle = 'rgba(10,12,20,.7)'; x.beginPath(); x.roundRect(W - 190, 84, 172, 28 + top.length * 22, 14); x.fill();
  x.font = '800 11px -apple-system,system-ui,sans-serif'; x.textAlign = 'left'; x.fillStyle = '#8f9bb3'; x.fillText('LONGEST', W - 174, 104);
  top.forEach((s, i) => { x.fillStyle = s === me ? '#3ee08a' : '#e9eef7'; x.font = '600 13px -apple-system,system-ui,sans-serif'; x.fillText(`${i + 1}. ${s.name}`, W - 174, 126 + i * 22); x.textAlign = 'right'; x.fillText(Math.floor(s.len), W - 30, 126 + i * 22); x.textAlign = 'left'; });
}
function frame(t) { const dt = Math.min(0.04, (t - t0) / 1000 || 0.016); t0 = t; if (!over && !document.getElementById('adSplash')) step(dt); else { parts = parts.filter((p) => (p.l -= dt) > 0); } draw(); requestAnimationFrame(frame); }
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('pointerdown', (e) => { if (e.target === cv) boost = true; }); addEventListener('pointerup', () => { boost = false; });
addEventListener('keydown', (e) => { keys[e.key] = true; if (e.key === ' ') boost = true; }); addEventListener('keyup', (e) => { keys[e.key] = false; if (e.key === ' ') boost = false; });
$('again').onclick = start; addEventListener('resize', fit); fit(); start(); mouse.x = W / 2 + 100; mouse.y = H / 2;
if (/demo/.test(location.search)) { me.len = 160; for (let i = 0; i < 160; i++) me.pts.push({ x: me.pts[0].x - i * 6, y: me.pts[0].y + Math.sin(i / 8) * 40 }); snakes.slice(1, 4).forEach((s, k) => { s.pts.forEach((p, i) => { p.x = me.pts[0].x + 200 + k * 120 - i * 6; p.y = me.pts[0].y - 150 + k * 140; }); s.len = 60; }); }
requestAnimationFrame(frame);

(function hook() { if (!window.ADOwner) return setTimeout(hook, 300); window.ADOwner.on((k, once) => { if (once && k === 'grow' && me && me.alive) { me.len += 300; score = Math.floor(me.len); } }); })();
