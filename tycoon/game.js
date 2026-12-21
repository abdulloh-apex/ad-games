// Crown Tycoon: tap the crystal, build a money factory, rebirth for a bigger multiplier. Original game for AD GAMES.
const cv = document.getElementById('c'), x = cv.getContext('2d'), $ = (i) => document.getElementById(i);
const B = [
  { id: 'miner', n: 'Coin Miner', base: 15, ps: 0.5, col: '#ffd23f' },
  { id: 'press', n: 'Gem Press', base: 120, ps: 4, col: '#3ee08a' },
  { id: 'belt', n: 'Turbo Belt', base: 900, ps: 22, col: '#2bc8ff' },
  { id: 'forge', n: 'Crown Forge', base: 7500, ps: 110, col: '#ff8a3d' },
  { id: 'lab', n: 'Neon Lab', base: 60000, ps: 600, col: '#ff3dd2' },
  { id: 'rocket', n: 'Rocket Mint', base: 520000, ps: 3500, col: '#8b5cff' },
  { id: 'portal', n: 'Rift Portal', base: 5e6, ps: 24000, col: '#c9f0ff' },
  { id: 'star', n: 'Star Bank', base: 6e7, ps: 180000, col: '#fff3b0' },
];
const CORE = { s_ruby: ['#ff3d5a', '#7a0a1e'], s_emerald: ['#3ee08a', '#0b5a36'], s_void: ['#8b5cff', '#12052a'] };
const KEY = 'adTycoon1';
let G = { money: 0, total: 0, own: {}, click: 1, clickLvl: 0, reb: 0, last: Date.now() };
try { Object.assign(G, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
let W, H, t0 = 0, time = 0, pops = [], items = [], pulse = 0, autoT = 0, buyN = 1;
const OWN = (k) => window.ADOwner && window.ADOwner.has(k);
const mult = () => (1 + G.reb * 0.5) * (OWN('x10') ? 10 : 1);
const cost = (b) => Math.ceil(b.base * Math.pow(1.15, G.own[b.id] || 0));
const perSec = () => B.reduce((s, b) => s + (G.own[b.id] || 0) * b.ps, 0) * mult();
const clickVal = () => G.click * mult() + perSec() * 0.02;
const fmt = (n) => { if (n < 1000) return (Math.floor(n * 10) / 10).toLocaleString(); const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi']; let i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; } return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + u[i]; };
const save = () => { G.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(G)); } catch {} };
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
// money earned while away (up to 2 hours)
{ const away = Math.min(7200, (Date.now() - (G.last || Date.now())) / 1000); if (away > 30 && perSec() > 0) { const e = perSec() * away * 0.5; G.money += e; G.total += e; setTimeout(() => toast(`While you were away you earned $${fmt(e)}`), 1500); } }
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('show'), 2600); }
function earn(v) { G.money += v; G.total += v; }
function tap(px, py) {
  const v = clickVal(); earn(v); pulse = 1;
  pops.push({ x: px + (Math.random() - 0.5) * 30, y: py, v, l: 1 });
  for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; items.push({ x: px, y: py, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220 - 120, l: 0.8, c: '#ffd23f', coin: true }); }
}
function coreXY() { return { cx: W * 0.5, cy: H * 0.38, r: Math.min(W, H) * 0.13 }; }
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, { cx, cy, r: R } = coreXY(); if (Math.hypot(px - cx, py - cy) < R * 1.25) tap(px, py); });
addEventListener('keydown', (e) => { if (e.key === ' ' && !document.getElementById('adSplash')) { e.preventDefault(); const { cx, cy } = coreXY(); tap(cx, cy - 20); } });
function render() {
  const list = $('list'), rebCost = 1e6 * Math.pow(4, G.reb);
  list.innerHTML = B.map((b, i) => { const n = G.own[b.id] || 0, c = cost(b) * (buyN === 10 ? (Math.pow(1.15, 10) - 1) / 0.15 : 1), locked = i > 0 && !(G.own[B[i - 1].id] > 0) && n === 0;
    return `<button class="bd${G.money >= c ? ' can' : ''}${locked ? ' lock' : ''}" data-b="${b.id}" ${locked ? 'disabled' : ''}><i style="--c:${b.col}"><svg viewBox="0 0 24 24"><path d="M4 20V10l5 3V8l5 3V6l6 4v10z"/></svg></i><span><b>${locked ? '???' : b.n}</b><small>${locked ? 'Buy the one above first' : '+$' + fmt(b.ps * mult()) + '/s each'}</small></span><em>$${fmt(c)}</em><u>${n}</u></button>`; }).join('')
    + `<button class="bd up${G.money >= 50 * Math.pow(5, G.clickLvl) ? ' can' : ''}" data-up="1"><i style="--c:#ffd23f"><svg viewBox="0 0 24 24"><path d="M9 3v10H6l6 8 6-8h-3V3z" transform="rotate(180 12 12)"/></svg></i><span><b>Stronger Taps</b><small>Each tap earns double</small></span><em>$${fmt(50 * Math.pow(5, G.clickLvl))}</em><u>${G.clickLvl}</u></button>`
    + `<button class="bd reb${G.money >= rebCost ? ' can' : ''}" data-reb="1"><i style="--c:#ff3dd2"><svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l5-4.5L12 1z"/></svg></i><span><b>Rebirth</b><small>Start over with +50% money forever</small></span><em>$${fmt(rebCost)}</em><u>${G.reb}</u></button>`;
}
$('list').addEventListener('click', (e) => { const el = e.target.closest('button'); if (!el) return;
  if (el.dataset.b) { const b = B.find((q) => q.id === el.dataset.b); for (let k = 0; k < buyN; k++) { const c = cost(b); if (G.money < c) break; G.money -= c; G.own[b.id] = (G.own[b.id] || 0) + 1; } save(); }
  if (el.dataset.up) { const c = 50 * Math.pow(5, G.clickLvl); if (G.money >= c) { G.money -= c; G.clickLvl++; G.click *= 2; save(); } }
  if (el.dataset.reb) { const c = 1e6 * Math.pow(4, G.reb); if (G.money >= c) { G.reb++; G.money = 0; G.own = {}; G.click = 1; G.clickLvl = 0; save(); toast(`Rebirth ${G.reb}! Money now earns x${(1 + G.reb * 0.5).toFixed(1)}`); window.ADStore && window.ADStore.celebrate(); window.ADParty && window.ADParty.report({ score: G.reb, status: 'Rebirth ' + G.reb }); } }
  render(); });
$('buyN').addEventListener('click', () => { buyN = buyN === 1 ? 10 : 1; $('buyN').textContent = 'BUY x' + buyN; render(); });
function draw(dt) {
  x.clearRect(0, 0, W, H);
  const { cx, cy, r } = coreXY(), sk = window.ADStore && CORE[window.ADStore.skin()], c1 = sk ? sk[0] : '#2bc8ff', c2 = sk ? sk[1] : '#0a2a6a';
  // factory floor with one machine per kind you own, sending items along the belt into the vault
  const fy = H * 0.74, bw = W - 40;
  x.fillStyle = 'rgba(255,255,255,.05)'; x.beginPath(); x.roundRect(20, fy - 10, bw, 70, 18); x.fill();
  x.fillStyle = '#1b2033'; x.fillRect(30, fy + 34, bw - 20, 12); x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < bw; i += 24) x.fillRect(30 + ((i + time * 60) % (bw - 20)), fy + 36, 10, 8);
  const owned = B.filter((b) => G.own[b.id] > 0), step = (bw - 120) / Math.max(1, B.length);
  owned.forEach((b, i) => { const mx = 40 + i * step, bob = Math.sin(time * 4 + i) * 2;
    x.fillStyle = b.col; x.globalAlpha = 0.18; x.beginPath(); x.roundRect(mx - 4, fy - 6, 52, 46, 10); x.fill(); x.globalAlpha = 1;
    const g = x.createLinearGradient(0, fy, 0, fy + 36); g.addColorStop(0, b.col); g.addColorStop(1, '#1b2033'); x.fillStyle = g; x.beginPath(); x.roundRect(mx, fy + bob, 44, 32, 8); x.fill();
    x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(mx + 8, fy + 8 + bob, 28, 4);
    x.fillStyle = '#fff'; x.font = '800 10px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('x' + G.own[b.id], mx + 22, fy + 26 + bob);
    if (Math.random() < Math.min(0.12, 0.015 + Math.log10(1 + G.own[b.id]) * 0.03)) items.push({ x: mx + 44, y: fy + 30, vx: 120 + Math.random() * 40, vy: 0, l: 9, c: b.col, belt: true }); });
  x.fillStyle = '#2a2f45'; x.beginPath(); x.roundRect(W - 92, fy - 18, 64, 70, 12); x.fill(); x.fillStyle = '#ffd23f'; x.font = '900 11px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('VAULT', W - 60, fy + 24);
  for (const it of items) { it.l -= dt; it.x += it.vx * dt; it.y += it.vy * dt; if (!it.belt) it.vy += 600 * dt; if (it.belt && it.x > W - 92) it.l = 0;
    x.fillStyle = it.c; x.globalAlpha = it.belt ? 1 : Math.min(1, it.l * 2); x.beginPath(); it.coin ? x.arc(it.x, it.y, 5, 0, 7) : x.roundRect(it.x - 5, it.y - 5, 10, 10, 3); x.fill(); x.globalAlpha = 1; }
  items = items.filter((i) => i.l > 0).slice(-400);
  // the crystal you tap
  pulse *= 0.86; const rr = r * (1 + pulse * 0.08 + Math.sin(time * 2) * 0.015);
  const gl = x.createRadialGradient(cx, cy, rr * 0.2, cx, cy, rr * 2); gl.addColorStop(0, c1 + '66'); gl.addColorStop(1, c1 + '00'); x.fillStyle = gl; x.fillRect(cx - rr * 2, cy - rr * 2, rr * 4, rr * 4);
  x.save(); x.translate(cx, cy); x.rotate(Math.sin(time * 0.7) * 0.05);
  const pts = [[0, -1.25], [0.85, -0.45], [0.62, 0.85], [0, 1.25], [-0.62, 0.85], [-0.85, -0.45]];
  const cg = x.createLinearGradient(-rr, -rr, rr, rr); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.35, c1); cg.addColorStop(1, c2);
  x.fillStyle = cg; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a * rr, b * rr) : x.moveTo(a * rr, b * rr)); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(0, -1.25 * rr); x.lineTo(0.85 * rr, -0.45 * rr); x.lineTo(0, 0.1 * rr); x.closePath(); x.fill();
  x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.moveTo(0, 0.1 * rr); x.lineTo(0.62 * rr, 0.85 * rr); x.lineTo(0, 1.25 * rr); x.closePath(); x.fill();
  x.restore();
  x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '800 13px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('TAP THE CRYSTAL · +$' + fmt(clickVal()), cx, cy + r * 1.75);
  for (const p of pops) { p.l -= dt; p.y -= 60 * dt; x.globalAlpha = Math.max(0, p.l); x.fillStyle = '#ffe08a'; x.font = '900 22px -apple-system,system-ui,sans-serif'; x.fillText('+$' + fmt(p.v), p.x, p.y); } x.globalAlpha = 1; pops = pops.filter((p) => p.l > 0);
}
function frame(t) {
  const dt = Math.min(0.05, (t - t0) / 1000 || 0.016); t0 = t; time += dt;
  if (!document.getElementById('adSplash')) { earn(perSec() * dt); if (OWN('auto')) { autoT += dt; while (autoT > 0.05) { autoT -= 0.05; const { cx, cy } = coreXY(); tap(cx + (Math.random() - 0.5) * 60, cy - 30); } } }
  $('money').textContent = '$' + fmt(G.money); $('ps').textContent = '$' + fmt(perSec()) + '/s'; $('mult').textContent = 'x' + mult().toFixed(1);
  draw(dt); requestAnimationFrame(frame);
}
setInterval(() => { save(); render(); }, 1000);
addEventListener('ad-owner-once', (e) => { if (e.detail === 'money') { earn(1e9); render(); toast('+$1B'); } if (e.detail === 'reset') { G = { money: 0, total: 0, own: {}, click: 1, clickLvl: 0, reb: 0, last: Date.now() }; save(); render(); } });
addEventListener('resize', fit); fit();
if (/demo/.test(location.search) && !G.total) { G.money = 48200; G.own = { miner: 25, press: 12, belt: 6, forge: 2 }; G.clickLvl = 3; G.click = 8; }
render(); requestAnimationFrame(frame);
