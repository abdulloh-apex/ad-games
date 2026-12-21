// Zone Royale: top-down battle royale. Drop in with 11 bots, grab loot, stay inside the shrinking zone, be the last one standing. Original game for AD GAMES.
const cv = document.getElementById('c'), x = cv.getContext('2d'), $ = (i) => document.getElementById(i);
const WORLD = 2600, NAMES = ['Blitz', 'Nova', 'Echo', 'Rook', 'Vex', 'Kaito', 'Juno', 'Ace', 'Pixel', 'Moss', 'Rift', 'Sage', 'Bolt', 'Dash', 'Onyx'];
const GUNS = {
  pistol: { n: 'Pistol', dmg: 18, rate: 0.32, spd: 900, spread: 0.04, mag: 12, rel: 1.0, col: '#c9d2ec', range: 650 },
  smg: { n: 'SMG', dmg: 11, rate: 0.085, spd: 950, spread: 0.12, mag: 30, rel: 1.6, col: '#3ee08a', range: 600 },
  shotgun: { n: 'Shotgun', dmg: 12, rate: 0.85, spd: 800, spread: 0.32, mag: 6, rel: 2.0, col: '#ffb21f', pel: 7, range: 380 },
  rifle: { n: 'Rifle', dmg: 22, rate: 0.16, spd: 1150, spread: 0.05, mag: 25, rel: 1.8, col: '#2bc8ff', range: 900 },
  sniper: { n: 'Sniper', dmg: 90, rate: 1.3, spd: 1900, spread: 0.0, mag: 4, rel: 2.4, col: '#ff3dd2', range: 1500 },
};
const RARE = { pistol: '#9aa6c8', smg: '#3ee08a', shotgun: '#2bc8ff', rifle: '#8b5cff', sniper: '#ffb21f' };
const BOT = { easy: { aim: 0.35, react: 0.9, n: 9, acc: 0.5 }, normal: { aim: 0.18, react: 0.55, n: 11, acc: 0.75 }, hard: { aim: 0.09, react: 0.32, n: 13, acc: 0.9 }, insane: { aim: 0.04, react: 0.18, n: 15, acc: 1 } };
const SKINS = { s_ninja: ['#1b1d2b', '#ff3d5a'], s_gold: ['#ffd23f', '#b8860b'], s_neon: ['#2bc8ff', '#ff3dd2'] };
let W, H, ps, me, bullets, loot, walls, parts, zone, cam = { x: 0, y: 0 }, mouse = { x: 0, y: 0, down: false }, keys = {}, over = false, t0 = 0, time = 0, feed = [], shake = 0;
let lvl = localStorage.adZoneBots in BOT ? localStorage.adZoneBots : 'normal';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const OWN = (k) => window.ADOwner && window.ADOwner.has(k);
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(d, 0, 0, d, 0, 0); }
function setLvl(v) { lvl = v; localStorage.adZoneBots = v; document.querySelectorAll('#botl button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }
document.getElementById('botl').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; setLvl(b.dataset.v); start(); b.blur(); });
function player(px, py, bot, name, col) { return { x: px, y: py, vx: 0, vy: 0, a: 0, hp: 100, sh: 0, gun: 'pistol', inv: { pistol: 12 }, ammo: 12, cd: 0, rl: 0, bot, name, col, alive: true, kills: 0, think: 0, tgt: null, goal: null, strafe: 1, hit: 0 }; }
function solid(px, py) { for (const w of walls) if (px > w.x - 14 && px < w.x + w.w + 14 && py > w.y - 14 && py < w.y + w.h + 14) return w; return null; }
function start() {
  ps = []; bullets = []; loot = []; parts = []; walls = []; feed = []; over = false; time = 0;
  for (let i = 0; i < 70; i++) { const w = rnd(60, 220), h = rnd(30, 60), v = Math.random() < 0.5; walls.push({ x: rnd(100, WORLD - 300), y: rnd(100, WORLD - 300), w: v ? h : w, h: v ? w : h, c: ['#2a3148', '#30293f', '#243a3a'][i % 3] }); }
  for (let i = 0; i < 26; i++) walls.push({ x: rnd(80, WORLD - 120), y: rnd(80, WORLD - 120), w: 46, h: 46, c: '#3a2f22', crate: true });
  const spot = () => { let p; do p = { x: rnd(150, WORLD - 150), y: rnd(150, WORLD - 150) }; while (solid(p.x, p.y)); return p; };
  const s0 = spot(); me = player(s0.x, s0.y, false, 'You', '#3ee08a'); ps.push(me);
  for (let i = 0; i < BOT[lvl].n; i++) { const s = spot(); ps.push(player(s.x, s.y, true, NAMES[i % NAMES.length], `hsl(${i * 33} 75% 60%)`)); }
  const kinds = ['smg', 'smg', 'shotgun', 'shotgun', 'rifle', 'rifle', 'sniper', 'heal', 'heal', 'shield', 'shield'];
  for (let i = 0; i < 70; i++) { const s = spot(); loot.push({ x: s.x, y: s.y, k: kinds[i % kinds.length], b: rnd(0, 6) }); }
  zone = { x: WORLD / 2 + rnd(-300, 300), y: WORLD / 2 + rnd(-300, 300), r: WORLD * 0.78, tr: WORLD * 0.78, tx: 0, ty: 0, phase: 0, wait: 25, dmg: 2 };
  zone.tx = zone.x; zone.ty = zone.y; cam.x = me.x; cam.y = me.y;
  $('over').classList.add('hidden'); hud();
}
function nextZone() { zone.phase++; const nr = Math.max(60, zone.r * 0.55); const a = rnd(0, 6.28), d = rnd(0, zone.r - nr); zone.tx = zone.x + Math.cos(a) * d; zone.ty = zone.y + Math.sin(a) * d; zone.tr = nr; zone.wait = Math.max(8, 22 - zone.phase * 3); zone.dmg = 2 + zone.phase * 2; zone.moving = true; }
function say(t) { feed.unshift({ t, l: 5 }); feed.length = Math.min(feed.length, 5); }
function fire(p, ang) {
  const g = GUNS[p.gun]; if (p.cd > 0 || p.rl > 0) return;
  if (p.ammo <= 0 && !(p === me && OWN('ammo'))) { p.rl = g.rel; return; }
  p.cd = g.rate * (p === me && OWN('rapid') ? 0.35 : 1); if (!(p === me && OWN('ammo'))) p.ammo--;
  for (let i = 0; i < (g.pel || 1); i++) { const sp = ang + rnd(-g.spread, g.spread) + (p.bot ? rnd(-BOT[lvl].aim, BOT[lvl].aim) : 0); bullets.push({ x: p.x + Math.cos(ang) * 22, y: p.y + Math.sin(ang) * 22, vx: Math.cos(sp) * g.spd, vy: Math.sin(sp) * g.spd, d: g.dmg, o: p, l: g.range / g.spd, c: g.col }); }
  if (p === me) shake = Math.max(shake, p.gun === 'sniper' ? 8 : p.gun === 'shotgun' ? 6 : 2);
  for (let i = 0; i < 4; i++) parts.push({ x: p.x + Math.cos(ang) * 24, y: p.y + Math.sin(ang) * 24, vx: Math.cos(ang + rnd(-0.6, 0.6)) * rnd(60, 200), vy: Math.sin(ang + rnd(-0.6, 0.6)) * rnd(60, 200), l: 0.18, c: '#ffe08a', r: 3 });
}
function hurt(p, d, by) {
  if (!p.alive) return; if (p === me && OWN('god')) return;
  p.hit = 0.15; const s = Math.min(p.sh, d); p.sh -= s; p.hp -= d - s;
  for (let i = 0; i < 5; i++) parts.push({ x: p.x, y: p.y, vx: rnd(-150, 150), vy: rnd(-150, 150), l: 0.3, c: s ? '#2bc8ff' : '#ffffff', r: 3 });
  if (p.hp <= 0) {
    p.alive = false; if (by) by.kills++;
    for (let i = 0; i < 26; i++) parts.push({ x: p.x, y: p.y, vx: rnd(-260, 260), vy: rnd(-260, 260), l: rnd(0.4, 0.9), c: p.col, r: rnd(3, 6) });
    if (p.gun !== 'pistol') loot.push({ x: p.x, y: p.y, k: p.gun, b: 0 });
    loot.push({ x: p.x + 20, y: p.y, k: 'heal', b: 0 });
    say(by ? `${by.name} eliminated ${p.name}` : `${p.name} was caught by the zone`);
    if (p === me) end(false); else if (ps.filter((q) => q.alive).length === 1 && me.alive) end(true);
  }
}
function end(win) {
  over = true; const place = ps.filter((q) => q.alive).length + (win ? 0 : 1);
  const best = +localStorage.adZoneBest || 99; if (place < best) localStorage.adZoneBest = place;
  if (win) { window.ADStore && window.ADStore.celebrate(); }
  window.ADParty && window.ADParty.report({ score: me.kills * 100 + (13 - place) * 10, status: win ? 'Won with ' + me.kills + ' eliminations' : 'Place #' + place, done: true });
  setTimeout(() => { $('ovT').textContent = win ? '#1 · LAST ONE STANDING' : 'ELIMINATED'; $('ov').textContent = `Place #${place} of ${ps.length} · ${me.kills} eliminations`; $('over').classList.remove('hidden'); }, 900);
}
function move(p, ix, iy, dt, sp) {
  const l = Math.hypot(ix, iy) || 1; p.vx += ((ix / l) * sp - p.vx) * Math.min(1, dt * 12); p.vy += ((iy / l) * sp - p.vy) * Math.min(1, dt * 12);
  if (!ix && !iy) { p.vx *= 0.8; p.vy *= 0.8; }
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, noclip = p === me && OWN('ghost');
  if (noclip || !solid(nx, p.y)) p.x = clamp(nx, 20, WORLD - 20); else p.vx = 0;
  if (noclip || !solid(p.x, ny)) p.y = clamp(ny, 20, WORLD - 20); else p.vy = 0;
}
function pick(p) {
  for (let i = loot.length - 1; i >= 0; i--) { const o = loot[i]; if (Math.hypot(o.x - p.x, o.y - p.y) > 30) continue;
    if (o.k === 'heal') { if (p.hp >= 100) continue; p.hp = Math.min(100, p.hp + 50); }
    else if (o.k === 'shield') { if (p.sh >= 100) continue; p.sh = Math.min(100, p.sh + 50); }
    else { const better = ['pistol', 'smg', 'shotgun', 'rifle', 'sniper']; if (p.bot && better.indexOf(o.k) <= better.indexOf(p.gun)) continue; if (!p.bot && !p.wantPick) continue; p.gun = o.k; p.ammo = GUNS[o.k].mag; p.rl = 0; }
    if (p === me) say('Picked up ' + (GUNS[o.k] ? GUNS[o.k].n : o.k === 'heal' ? 'a medkit' : 'a shield'));
    loot.splice(i, 1); break; }
}
function los(a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 30); for (let i = 1; i < n; i++) { const t = i / n; if (solid(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; } return true; }
function bot(p, dt) {
  const B = BOT[lvl]; p.think -= dt;
  if (p.think <= 0) { p.think = B.react * rnd(0.7, 1.3); p.strafe = Math.random() < 0.5 ? -1 : 1;
    let best = null, bd = 1e9; for (const q of ps) if (q !== p && q.alive) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 700 && d < bd && los(p, q)) { bd = d; best = q; } } p.tgt = best;
    const outside = Math.hypot(p.x - zone.x, p.y - zone.y) > zone.r * 0.85;
    if (outside) p.goal = { x: zone.x, y: zone.y };
    else if (!best || p.hp < 35) { let lb = null, ld = 1e9; for (const o of loot) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < ld && d < 900) { ld = d; lb = o; } } p.goal = lb || { x: zone.x + rnd(-zone.r / 2, zone.r / 2), y: zone.y + rnd(-zone.r / 2, zone.r / 2) }; }
  }
  let ix = 0, iy = 0;
  if (p.tgt && p.tgt.alive) { const d = Math.hypot(p.tgt.x - p.x, p.tgt.y - p.y), a = Math.atan2(p.tgt.y - p.y, p.tgt.x - p.x); p.a = a;
    const want = GUNS[p.gun].range * 0.55; const fwd = d > want ? 1 : d < want * 0.6 ? -1 : 0;
    ix = Math.cos(a) * fwd + Math.cos(a + 1.57) * p.strafe * 0.8; iy = Math.sin(a) * fwd + Math.sin(a + 1.57) * p.strafe * 0.8;
    if (d < GUNS[p.gun].range && Math.random() < B.acc) fire(p, a); }
  else if (p.goal) { const a = Math.atan2(p.goal.y - p.y, p.goal.x - p.x); p.a = a; ix = Math.cos(a); iy = Math.sin(a); if (Math.hypot(p.goal.x - p.x, p.goal.y - p.y) < 30) p.goal = null; }
  if (solid(p.x + ix * 30, p.y + iy * 30)) { const t = ix; ix = -iy * p.strafe; iy = t * p.strafe; }
  move(p, ix, iy, dt, 215); pick(p);
}
function step(dt) {
  time += dt;
  if (zone.moving) { const k = Math.min(1, dt * 0.25); zone.x += (zone.tx - zone.x) * k; zone.y += (zone.ty - zone.y) * k; zone.r += (zone.tr - zone.r) * k; if (Math.abs(zone.r - zone.tr) < 3) { zone.moving = false; } }
  else { zone.wait -= dt; if (zone.wait <= 0) nextZone(); }
  for (const p of ps) { if (!p.alive) continue; p.cd -= dt; p.hit -= dt; if (p.rl > 0) { p.rl -= dt; if (p.rl <= 0) p.ammo = GUNS[p.gun].mag; }
    if (Math.hypot(p.x - zone.x, p.y - zone.y) > zone.r) { p.zt = (p.zt || 0) + dt; if (p.zt > 0.5) { p.zt = 0; hurt(p, zone.dmg, null); } } }
  if (me.alive) {
    const ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), iy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    me.a = Math.atan2(mouse.y - H / 2, mouse.x - W / 2);
    if (OWN('aim')) { let b = null, bd = 1e9; for (const q of ps) if (q !== me && q.alive) { const d = Math.hypot(q.x - me.x, q.y - me.y); if (d < bd && d < 900) { bd = d; b = q; } } if (b) me.a = Math.atan2(b.y - me.y, b.x - me.x); }
    move(me, ix, iy, dt, OWN('speed') ? 420 : 250); me.wantPick = !!keys.e; pick(me); me.wantPick = false;
    if (mouse.down) fire(me, me.a);
    if (keys.r && me.rl <= 0 && me.ammo < GUNS[me.gun].mag) me.rl = GUNS[me.gun].rel;
  }
  for (const p of ps) if (p.alive && p.bot) bot(p, dt);
  for (let i = bullets.length - 1; i >= 0; i--) { const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; let kill = b.l <= 0;
    const w = solid(b.x, b.y); if (w && !kill) { kill = true; for (let k = 0; k < 3; k++) parts.push({ x: b.x, y: b.y, vx: rnd(-90, 90), vy: rnd(-90, 90), l: 0.25, c: '#8f9bb3', r: 2 }); }
    if (!kill) for (const p of ps) if (p !== b.o && p.alive && Math.hypot(p.x - b.x, p.y - b.y) < 18) { hurt(p, b.d, b.o); kill = true; break; }
    if (kill) bullets.splice(i, 1); }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.l -= dt; } parts = parts.filter((p) => p.l > 0);
  for (const f of feed) f.l -= dt; feed = feed.filter((f) => f.l > 0);
  const f = me.alive ? me : (ps.find((q) => q.alive) || me); cam.x += (f.x - cam.x) * 0.12; cam.y += (f.y - cam.y) * 0.12; shake *= 0.85;
  hud();
}
function hud() { $('alive').textContent = ps.filter((q) => q.alive).length; $('kills').textContent = me.kills; }
function drawPlayer(p) {
  const sk = p === me && window.ADStore && SKINS[window.ADStore.skin()], c1 = sk ? sk[0] : p.col, c2 = sk ? sk[1] : 'rgba(0,0,0,.35)';
  x.save(); x.translate(p.x, p.y);
  x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(0, 6, 18, 10, 0, 0, 7); x.fill();
  x.rotate(p.a);
  x.fillStyle = '#1a1d29'; x.fillRect(8, -4, GUNS[p.gun].n === 'Sniper' ? 36 : p.gun === 'shotgun' ? 28 : 24, 8);
  x.fillStyle = GUNS[p.gun].col; x.fillRect(14, -2, 10, 4);
  x.fillStyle = p.hit > 0 ? '#fff' : c1; x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fill();
  x.lineWidth = 3; x.strokeStyle = c2; x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(6, -6, 4, 0, 7); x.arc(6, 6, 4, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(8, -6, 2, 0, 7); x.arc(8, 6, 2, 0, 7); x.fill();
  x.restore();
  x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(p.x - 20, p.y - 30, 40, 5); x.fillStyle = '#3ee08a'; x.fillRect(p.x - 20, p.y - 30, 40 * p.hp / 100, 5); if (p.sh > 0) { x.fillStyle = '#2bc8ff'; x.fillRect(p.x - 20, p.y - 35, 40 * p.sh / 100, 3); }
  x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '700 11px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(p.name, p.x, p.y - 40);
}
function draw() {
  x.fillStyle = '#16202a'; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2 - cam.x + rnd(-shake, shake), H / 2 - cam.y + rnd(-shake, shake));
  // ground: grass tiles with soft variation
  const t0x = Math.floor((cam.x - W / 2) / 80) * 80, t0y = Math.floor((cam.y - H / 2) / 80) * 80;
  for (let ty = t0y; ty < cam.y + H / 2 + 80; ty += 80) for (let tx = t0x; tx < cam.x + W / 2 + 80; tx += 80) { const v = ((tx * 7 + ty * 13) / 80) % 3; x.fillStyle = v < 1 ? '#1f3a2c' : v < 2 ? '#21402f' : '#1c3529'; x.fillRect(tx, ty, 80, 80); }
  x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 4; x.strokeRect(0, 0, WORLD, WORLD);
  for (const w of walls) { if (w.x > cam.x + W / 2 || w.x + w.w < cam.x - W / 2 || w.y > cam.y + H / 2 || w.y + w.h < cam.y - H / 2) continue;
    x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(w.x + 6, w.y + 8, w.w, w.h);
    x.fillStyle = w.c; x.beginPath(); x.roundRect(w.x, w.y, w.w, w.h, w.crate ? 6 : 8); x.fill();
    x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(w.x + 3, w.y + 3, w.w - 6, 5);
    if (w.crate) { x.strokeStyle = '#5a4630'; x.lineWidth = 3; x.beginPath(); x.moveTo(w.x + 6, w.y + 6); x.lineTo(w.x + w.w - 6, w.y + w.h - 6); x.moveTo(w.x + w.w - 6, w.y + 6); x.lineTo(w.x + 6, w.y + w.h - 6); x.stroke(); } }
  for (const o of loot) { const b = Math.sin(time * 3 + o.b) * 3, col = RARE[o.k] || (o.k === 'heal' ? '#ff5a7a' : '#2bc8ff');
    x.fillStyle = col; x.globalAlpha = 0.25; x.beginPath(); x.arc(o.x, o.y, 22, 0, 7); x.fill(); x.globalAlpha = 1;
    x.fillStyle = '#10131c'; x.beginPath(); x.roundRect(o.x - 13, o.y - 13 + b, 26, 26, 7); x.fill(); x.strokeStyle = col; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = col; if (o.k === 'heal') { x.fillRect(o.x - 2.5, o.y - 8 + b, 5, 16); x.fillRect(o.x - 8, o.y - 2.5 + b, 16, 5); } else if (o.k === 'shield') { x.beginPath(); x.moveTo(o.x, o.y - 8 + b); x.lineTo(o.x + 7, o.y - 4 + b); x.lineTo(o.x + 5, o.y + 5 + b); x.lineTo(o.x, o.y + 9 + b); x.lineTo(o.x - 5, o.y + 5 + b); x.lineTo(o.x - 7, o.y - 4 + b); x.fill(); } else { x.fillRect(o.x - 8, o.y - 2 + b, 16, 5); x.fillRect(o.x - 8, o.y + 1 + b, 5, 6); } }
  for (const b of bullets) { x.strokeStyle = b.c; x.lineWidth = 3; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); x.stroke(); }
  for (const p of ps) if (p.alive) drawPlayer(p);
  for (const p of parts) { x.globalAlpha = clamp(p.l * 3, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); } x.globalAlpha = 1;
  // the storm: everything outside the circle
  x.save(); x.beginPath(); x.rect(cam.x - W, cam.y - H, W * 2, H * 2); x.moveTo(zone.x + zone.r, zone.y); x.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2, true); x.fillStyle = 'rgba(120,40,220,.32)'; x.fill('evenodd'); x.restore();
  x.strokeStyle = '#c38aff'; x.lineWidth = 4; x.setLineDash([16, 10]); x.lineDashOffset = -time * 30; x.beginPath(); x.arc(zone.x, zone.y, zone.r, 0, 7); x.stroke(); x.setLineDash([]);
  if (zone.moving || zone.wait < 10) { x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.beginPath(); x.arc(zone.tx, zone.ty, zone.tr, 0, 7); x.stroke(); }
  x.restore();
  // crosshair
  if (me.alive) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(mouse.x, mouse.y, 10, 0, 7); x.moveTo(mouse.x - 16, mouse.y); x.lineTo(mouse.x - 6, mouse.y); x.moveTo(mouse.x + 6, mouse.y); x.lineTo(mouse.x + 16, mouse.y); x.stroke(); }
  // minimap
  const M = 150, mx = W - M - 18, my = H - M - 18, k = M / WORLD;
  x.fillStyle = 'rgba(10,12,20,.75)'; x.beginPath(); x.roundRect(mx - 6, my - 6, M + 12, M + 12, 14); x.fill();
  x.fillStyle = 'rgba(120,40,220,.35)'; x.fillRect(mx, my, M, M); x.save(); x.beginPath(); x.rect(mx, my, M, M); x.clip(); x.beginPath(); x.arc(mx + zone.x * k, my + zone.y * k, zone.r * k, 0, 7); x.clip(); x.fillStyle = '#1f3a2c'; x.fillRect(mx, my, M, M); x.restore();
  x.save(); x.beginPath(); x.rect(mx, my, M, M); x.clip(); x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.arc(mx + zone.tx * k, my + zone.ty * k, zone.tr * k, 0, 7); x.stroke(); x.restore();
  x.fillStyle = '#3ee08a'; x.beginPath(); x.arc(mx + me.x * k, my + me.y * k, 4, 0, 7); x.fill();
  // weapon + health bars
  const g = GUNS[me.gun], bx = 18, by = H - 92;
  x.fillStyle = 'rgba(10,12,20,.75)'; x.beginPath(); x.roundRect(W / 2 - 170, H - 74, 340, 58, 16); x.fill();
  x.font = '900 18px -apple-system,system-ui,sans-serif'; x.textAlign = 'left'; x.fillStyle = RARE[me.gun]; x.fillText(g.n.toUpperCase(), W / 2 - 152, H - 39);
  x.textAlign = 'right'; x.fillStyle = '#fff'; x.fillText(me.rl > 0 ? 'RELOADING' : (OWN('ammo') ? '∞' : me.ammo) + ' / ' + g.mag, W / 2 + 152, H - 39);
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(W / 2 - 152, H - 30, 304, 6); x.fillStyle = '#3ee08a'; x.fillRect(W / 2 - 152, H - 30, 304 * Math.max(0, me.hp) / 100, 6); x.fillStyle = '#2bc8ff'; x.fillRect(W / 2 - 152, H - 22, 304 * me.sh / 100, 3);
  // zone timer + feed
  x.textAlign = 'center'; x.font = '800 13px -apple-system,system-ui,sans-serif'; x.fillStyle = '#d7c2ff';
  x.fillText(zone.moving ? 'THE ZONE IS CLOSING' : `ZONE CLOSES IN ${Math.ceil(zone.wait)}s`, W / 2, 92);
  x.textAlign = 'right'; x.font = '600 13px -apple-system,system-ui,sans-serif'; feed.forEach((f, i) => { x.globalAlpha = Math.min(1, f.l); x.fillStyle = '#e9eef7'; x.fillText(f.t, W - 20, 100 + i * 20); }); x.globalAlpha = 1;
  if (!me.alive || Math.hypot(me.x - zone.x, me.y - zone.y) <= zone.r) return; x.fillStyle = '#ff8ad8'; x.font = '900 16px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('GET INSIDE THE ZONE!', W / 2, 118);
}
function frame(t) { const dt = Math.min(0.04, (t - t0) / 1000 || 0.016); t0 = t; if (!over && !document.getElementById('adSplash')) step(dt); else { for (const p of parts) p.l -= dt; parts = parts.filter((p) => p.l > 0); } draw(); requestAnimationFrame(frame); }
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('pointerdown', (e) => { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; }); addEventListener('pointerup', () => { mouse.down = false; });
addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; }); addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener('ad-owner-once', (e) => { if (e.detail === 'win' && !over) for (const p of ps) if (p !== me && p.alive) hurt(p, 9999, me); if (e.detail === 'gun' && me.alive) { me.gun = 'sniper'; me.ammo = 4; } });
$('again').onclick = start; addEventListener('resize', fit); fit(); setLvl(lvl); start(); mouse.x = W / 2 + 120; mouse.y = H / 2;
if (/demo/.test(location.search)) { me.gun = 'rifle'; me.sh = 50; const b = ps[1]; b.x = me.x + 260; b.y = me.y - 60; b.hp = 60; zone.r = 700; zone.x = me.x + 200; zone.y = me.y; zone.tr = 400; zone.tx = me.x + 100; zone.ty = me.y + 50; zone.wait = 6; for (let i = 0; i < 6; i++) bullets.push({ x: me.x + 40 + i * 35, y: me.y - i * 8, vx: 900, vy: -200, d: 0, o: me, l: 0.5, c: '#2bc8ff' }); loot.push({ x: me.x - 80, y: me.y + 60, k: 'sniper', b: 0 }, { x: me.x - 30, y: me.y + 90, k: 'heal', b: 1 }); feed = [{ t: 'Nova eliminated Rook', l: 5 }, { t: 'You picked up a Rifle', l: 5 }]; }
requestAnimationFrame(frame);
