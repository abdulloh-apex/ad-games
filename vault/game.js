// Vault Tap: unlock the vault once for 10,000,000 keys, then every tap on the golden key gives +1 real key. Original game for AD GAMES.
import { Hub } from '../hubkit.js';
const LB = { url: 'https://qcwrkqcoehmpftdwwkwj.supabase.co', key: 'sb_publishable_S1aFNRGCgsl8yxPbBEGd6g_g6iJyaj9' };
const rpc = (fn, a) => fetch(LB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: LB.key }, body: JSON.stringify(a || {}) }).then((r) => r.json());
const $ = (i) => document.getElementById(i), cv = $('c'), x = cv.getContext('2d');
const fmt = (n) => Math.floor(n).toLocaleString();
const SK = { s_crystal: ['#e8fbff', '#7fd8ff', '#2a7fb8'], s_neon: ['#ffd1fb', '#ff3dd2', '#6a0f8a'], s_ruby: ['#ffd0d6', '#ff3d5a', '#7a0a1e'] };
const OWN = (k) => window.ADOwner && window.ADOwner.has(k);
let peek = false, W, H, keys = null, taps = 0, pend = 0, sending = false, open = false, press = 0, spin = 0, combo = 0, comboT = 0, pops = [], parts = [], coins = [], t = 0, last = performance.now(), autoT = 0, shake = 0;
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', fit); fit();
function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('show'); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('show'), 2600); }
const show = () => { $('keys').textContent = keys == null ? '…' : fmt(keys + pend); $('taps').textContent = fmt(taps); };

// ---------- sound ----------
let ac;
function ding(f = 880) { try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * 1.5, n + 0.06); g.gain.setValueAtTime(0.13, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.18); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + 0.2); } catch {} }

// ---------- account ----------
async function load() {
  await Hub.keys();
  const me = Hub.me;
  if (!me) { $('lock').classList.remove('hidden'); $('unl').disabled = true; $('need').textContent = 'Could not reach the server. Try again in a moment.'; return; }
  const r = await rpc('hub_unlocked', { p_id: me.id, p_token: me.token, p_game: 'vault' }).catch(() => null);
  if (!r || !r.ok) { $('lock').classList.remove('hidden'); $('need').textContent = 'Could not reach the server.'; return; }
  keys = r.coins; taps = r.total || 0; open = r.unlocked; show();
  if (!open) lockScreen();
}
function lockScreen() {
  $('lock').classList.remove('hidden');
  const b = $('unl'), short = 10000000 - (keys || 0);
  b.disabled = false; $('need').textContent = short > 0 ? `You have ${fmt(keys || 0)} keys. You need ${fmt(short)} more.` : 'You have enough keys.';
}
$('peek').onclick = () => { peek = true; $('lock').classList.add('hidden'); $('tip').textContent = 'Preview: these taps are not saved. Unlock the Vault to keep them'; $('tip').onclick = null; };
$('tip').style.pointerEvents = 'auto'; $('tip').addEventListener('click', () => { if (peek && !open) { peek = false; lockScreen(); $('tip').textContent = 'Tap the golden key. Every tap is +1 key'; } });
$('unl').onclick = async () => {
  const me = Hub.me; if (!me) return;
  $('unl').disabled = true; $('need').textContent = 'Opening…';
  const r = await rpc('hub_unlock', { p_id: me.id, p_token: me.token, p_game: 'vault' }).catch(() => null);
  if (r && r.ok) { keys = r.coins; open = true; $('lock').classList.add('hidden'); show(); burst(W / 2, H / 2, 80); toast('The Vault is open forever!'); try { window.ADStore && window.ADStore.celebrate(); } catch {} return; }
  $('unl').disabled = false;
  $('need').textContent = r && r.error === 'keys' ? `Not enough keys yet. You have ${fmt(r.coins)} of 10,000,000.` : 'Could not unlock right now. Try again.';
};
// taps are sent in small batches; the server adds them (up to 15 a second)
async function flush() {
  if (sending || !pend || !Hub.me) return;
  sending = true; const n = Math.min(pend, 150); pend -= n;
  const r = await rpc('hub_click', { p_id: Hub.me.id, p_token: Hub.me.token, p_n: n }).catch(() => null);
  sending = false;
  if (r && r.ok) { keys = r.coins; if (r.total) taps = r.total; if (r.added < n) pend = 0; }
  else if (r && r.error === 'locked') { open = false; lockScreen(); }
  else pend += n;
  show();
}
setInterval(flush, 700);
addEventListener('pagehide', () => { if (pend && Hub.me) navigator.sendBeacon && fetch(LB.url + '/rest/v1/rpc/hub_click', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: LB.key }, body: JSON.stringify({ p_id: Hub.me.id, p_token: Hub.me.token, p_n: Math.min(pend, 150) }) }); });

// ---------- tapping ----------
const keyXY = () => ({ cx: W / 2, cy: H * 0.52, s: Math.min(W, H) * 0.28 });
function tap(px, py, auto) {
  if ((!open && !peek) || keys == null) return;
  if (!open) { press = 1; spin += 0.25; combo++; comboT = 1.1; shake = 0.12; pops.push({ x: px, y: py - 10, v: 1, s: 1 }); for (let i = 0; i < 6; i++) parts.push({ x: px, y: py, vx: (Math.random() - 0.5) * 380, vy: -Math.random() * 380 - 60, l: 0.8, c: '#ffd666' }); ding(600); return; }
  const { cx, cy, s } = keyXY();
  if (!auto && Math.hypot(px - cx, py - cy) > s * 1.25) return;
  pend++; taps++; press = 1; spin += 0.25; combo++; comboT = 1.1; shake = 0.12;
  pops.push({ x: px + (Math.random() - 0.5) * 30, y: py - 10, v: 1, s: combo > 30 ? 1.3 : 1 });
  for (let i = 0; i < 6; i++) parts.push({ x: px, y: py, vx: (Math.random() - 0.5) * 380, vy: -Math.random() * 380 - 60, l: 0.8, c: Math.random() < 0.5 ? '#ffd666' : '#fff4c8' });
  if (Math.random() < 0.3) coins.push({ x: cx + (Math.random() - 0.5) * s, y: cy - s * 0.4, vy: -260 - Math.random() * 120, vx: (Math.random() - 0.5) * 200, r: Math.random() * 6, l: 1.4 });
  if (!auto) ding(700 + Math.min(combo, 40) * 12);
  if (taps % 1000 === 0) { toast(`${fmt(taps)} taps!`); try { window.ADStore && window.ADStore.celebrate(); } catch {} burst(cx, cy, 60); }
  show();
}
function burst(px, py, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 120 + Math.random() * 420; parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1.2, c: ['#ffd666', '#fff', '#ffb21f'][i % 3] }); } }
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(e.clientX, e.clientY); });
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) { const { cx, cy } = keyXY(); tap(cx, cy); } });

// ---------- drawing ----------
function drawKey(cx, cy, s, sk) {
  const [c0, c1, c2] = sk || ['#fff6d0', '#ffd23f', '#9a6a00'];
  x.save(); x.translate(cx, cy); x.rotate(-0.6 + Math.sin(t * 1.4) * 0.05 + Math.sin(spin) * 0.03); const k = 1 - press * 0.12; x.scale(k, k);
  const g = x.createLinearGradient(-s, -s, s, s); g.addColorStop(0, c0); g.addColorStop(0.45, c1); g.addColorStop(1, c2);
  x.shadowColor = c1; x.shadowBlur = 40 + press * 30; x.fillStyle = g; x.strokeStyle = c2; x.lineWidth = s * 0.035;
  // ring head
  x.beginPath(); x.arc(-s * 0.55, 0, s * 0.42, 0, Math.PI * 2); x.moveTo(-s * 0.35, 0); x.arc(-s * 0.55, 0, s * 0.2, Math.PI * 2, 0, true); x.fill('evenodd'); x.shadowBlur = 0; x.stroke();
  // shaft and teeth
  x.beginPath(); x.roundRect(-s * 0.16, -s * 0.09, s * 1.12, s * 0.18, s * 0.05); x.fill(); x.stroke();
  x.beginPath(); x.roundRect(s * 0.58, s * 0.05, s * 0.12, s * 0.26, s * 0.03); x.roundRect(s * 0.78, s * 0.05, s * 0.12, s * 0.2, s * 0.03); x.fill(); x.stroke();
  // gem in the head
  x.fillStyle = '#fff'; x.globalAlpha = 0.5 + Math.sin(t * 3) * 0.2; x.beginPath(); x.ellipse(-s * 0.68, -s * 0.22, s * 0.08, s * 0.04, -0.6, 0, 7); x.fill(); x.globalAlpha = 1;
  x.restore();
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  press = Math.max(0, press - dt * 6); comboT -= dt; if (comboT <= 0) combo = 0; shake = Math.max(0, shake - dt);
  if (open && OWN('auto')) { autoT += dt; while (autoT > 1 / 15) { autoT -= 1 / 15; const { cx, cy } = keyXY(); tap(cx, cy, true); } }
  x.clearRect(0, 0, W, H);
  const { cx, cy, s } = keyXY(), sk = window.ADStore && SK[window.ADStore.skin()];
  const sx = (Math.random() - 0.5) * shake * 30, sy = (Math.random() - 0.5) * shake * 30;
  // vault ring behind the key
  x.save(); x.translate(cx + sx, cy + sy); x.rotate(t * 0.15);
  for (let i = 0; i < 3; i++) { x.strokeStyle = `rgba(255,214,102,${0.12 - i * 0.03})`; x.lineWidth = 2; x.setLineDash([6 + i * 4, 10 + i * 6]); x.beginPath(); x.arc(0, 0, s * (1.3 + i * 0.28), 0, 7); x.stroke(); }
  x.setLineDash([]); x.restore();
  const glow = x.createRadialGradient(cx, cy, s * 0.2, cx, cy, s * 1.6); glow.addColorStop(0, `rgba(255,200,80,${0.22 + press * 0.25})`); glow.addColorStop(1, 'rgba(255,200,80,0)'); x.fillStyle = glow; x.fillRect(0, 0, W, H);
  for (const c of coins) { c.l -= dt; c.vy += 700 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 8; x.save(); x.translate(c.x, c.y); x.scale(Math.cos(c.r), 1); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.fillStyle = '#b8860b'; x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fill(); x.restore(); }
  coins = coins.filter((c) => c.l > 0);
  drawKey(cx + sx, cy + sy, s, sk);
  for (const p of parts) { p.l -= dt; p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.max(0, p.l); x.fillStyle = p.c; x.fillRect(p.x - 2, p.y - 2, 4, 4); }
  x.globalAlpha = 1; parts = parts.filter((p) => p.l > 0);
  x.textAlign = 'center'; x.font = '900 26px system-ui,sans-serif';
  for (const p of pops) { p.v -= dt * 1.2; p.y -= 70 * dt; x.globalAlpha = Math.max(0, p.v); x.fillStyle = '#fff4c8'; x.strokeStyle = 'rgba(60,40,0,.6)'; x.lineWidth = 4; x.font = `900 ${Math.round(26 * p.s)}px system-ui,sans-serif`; x.strokeText('+1', p.x, p.y); x.fillText('+1', p.x, p.y); }
  x.globalAlpha = 1; pops = pops.filter((p) => p.v > 0);
  if (combo >= 10) { x.font = '900 22px system-ui,sans-serif'; x.fillStyle = '#ffd666'; x.fillText(`COMBO x${combo}`, cx, cy + s * 1.15); }
  if (window.ADStore && window.ADStore.badge && window.ADStore.badge()) { x.font = '28px system-ui'; x.fillText(window.ADStore.badge(), cx, cy - s * 1.15); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
load();
