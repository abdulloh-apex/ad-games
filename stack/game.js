// Sky Stack: a slab slides over the tower; tap to drop it. What hangs over is cut off. Perfect drops grow it back.
const cv = document.getElementById('c'), x = cv.getContext('2d'), $ = (i) => document.getElementById(i);
let W, H, S, slabs, cur, falls, score, best = +localStorage.adStackBest || 0, cam, perfect, dead, rings, hue0;
const TH = 0.22; // slab height
function fit() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; x.setTransform(d, 0, 0, d, 0, 0); S = Math.min(W, H) / 7; }
function start() { hue0 = Math.random() * 360; slabs = [{ x: 0, z: 0, w: 2.4, d: 2.4, y: 0 }]; falls = []; rings = []; score = 0; cam = 0; perfect = 0; dead = false; next(); $('over').classList.add('hidden'); $('s').textContent = 0; $('hi').textContent = best; }
function next() { const t = slabs[slabs.length - 1], ax = slabs.length % 2 ? 'x' : 'z'; cur = { ...t, y: t.y + TH, ax, p: -3.2, dir: 1, sp: 0.045 + Math.min(slabs.length, 40) * 0.0012 }; cur[ax] = -3.2; }
const col = (i, l = 58) => { const k = window.ADStore && window.ADStore.skin();
  if (k === 's_sunset') return `hsl(${(10 + (i * 4) % 45)} 90% ${l}%)`;
  if (k === 's_mono') return `hsl(220 6% ${l + (i % 2 ? 6 : 0)}%)`;
  if (k === 's_neon') return `hsl(${(hue0 + i * 22) % 360} 100% ${l === 58 ? 60 : l - 20}%)`;
  return `hsl(${(hue0 + i * 9) % 360} 85% ${l}%)`; };
function iso(px, py, pz) { return [W / 2 + (px - pz) * S * 0.87, H * 0.62 + (px + pz) * S * 0.5 - (py - cam) * S]; }
function box(b, i, a = 1) {
  const { x: X, z: Z, w, d, y } = b, h = TH; x.globalAlpha = a;
  const P = (px, py, pz) => iso(px, py, pz), q = (pts, f) => { x.beginPath(); pts.forEach(([u, v], k) => k ? x.lineTo(u, v) : x.moveTo(u, v)); x.closePath(); x.fillStyle = f; x.fill(); };
  const x0 = X - w / 2, x1 = X + w / 2, z0 = Z - d / 2, z1 = Z + d / 2;
  q([P(x0, y + h, z1), P(x1, y + h, z1), P(x1, y, z1), P(x0, y, z1)], col(i, 44));
  q([P(x1, y + h, z0), P(x1, y + h, z1), P(x1, y, z1), P(x1, y, z0)], col(i, 34));
  q([P(x0, y + h, z0), P(x1, y + h, z0), P(x1, y + h, z1), P(x0, y + h, z1)], col(i, 64));
  x.globalAlpha = 1;
}
function drop() {
  if (dead) { return; } const t = slabs[slabs.length - 1], ax = cur.ax, size = ax === 'x' ? 'w' : 'd'; if (window.ADOwner && window.ADOwner.has('perfect')) cur[ax] = t[ax]; const off = cur[ax] - t[ax], keep = t[size] - Math.abs(off);
  if (keep <= 0) { falls.push({ ...cur, vy: 0, i: slabs.length }); dead = true; if (score >= best && score > 0) window.ADStore && window.ADStore.celebrate(); window.ADParty && window.ADParty.report({ score, status: 'Tower fell at ' + score, done: true }); setTimeout(() => { $('ov').textContent = `Height ${score} · Best ${best}`; $('over').classList.remove('hidden'); }, 700); return; }
  if (Math.abs(off) < 0.07) { perfect++; cur[ax] = t[ax]; if (perfect >= 3) cur[size] = Math.min(cur[size] + 0.12, 2.4); rings.push({ ...cur, l: 1 }); }
  else { perfect = 0; const cut = { ...cur }; cut[size] = Math.abs(off); cut[ax] = cur[ax] + Math.sign(off) * (keep / 2); cut.vy = 0; cut.i = slabs.length; falls.push(cut); cur[size] = keep; cur[ax] = t[ax] + off / 2; }
  slabs.push({ x: cur.x, z: cur.z, w: cur.w, d: cur.d, y: cur.y }); score++; if (score > best) { best = score; localStorage.adStackBest = best; }
  $('s').textContent = score; $('hi').textContent = best; next(); window.ADParty && window.ADParty.report({ score, status: perfect > 1 ? 'Perfect x' + perfect : 'Height ' + score });
}
function frame() {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `hsl(${(hue0 + slabs.length * 9 + 200) % 360} 60% 12%)`); g.addColorStop(1, `hsl(${(hue0 + slabs.length * 9 + 260) % 360} 55% 22%)`); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { const sx = (i * 97 % W), sy = ((i * 53 + cam * 30) % H); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(sx, sy, 2, 2); }
  cam += (Math.max(0, slabs.length * TH - 1.2) - cam) * 0.08;
  if (!dead) { cur.p += cur.dir * cur.sp; if (Math.abs(cur.p) > 3.2) cur.dir *= -1; cur[cur.ax] = slabs[slabs.length - 1][cur.ax] + cur.p; }
  slabs.forEach((b, i) => { if (b.y > cam - 3) box(b, i); });
  for (const r of rings) { r.l -= 0.03; x.strokeStyle = `rgba(255,255,255,${r.l})`; x.lineWidth = 3; const [a, b] = iso(r.x - r.w / 2 - (1 - r.l), r.y + TH, r.z - r.d / 2 - (1 - r.l)), [c, d] = iso(r.x + r.w / 2 + (1 - r.l), r.y + TH, r.z + r.d / 2 + (1 - r.l)); x.beginPath(); x.ellipse((a + c) / 2, (b + d) / 2, Math.abs(c - a) / 2 + 10, Math.abs(d - b) / 2 + 6, 0, 0, 7); x.stroke(); }
  rings = rings.filter((r) => r.l > 0);
  if (!dead) box(cur, slabs.length);
  for (const f of falls) { f.vy -= 0.012; f.y += f.vy; box(f, f.i, Math.max(0, 1 + f.y - cur.y)); }
  falls = falls.filter((f) => f.y > cam - 6);
  if (perfect >= 2 && !dead) { x.font = '900 28px -apple-system,system-ui,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 20; x.fillText(`PERFECT x${perfect}`, W / 2, 130); x.shadowBlur = 0; }
  requestAnimationFrame(frame);
}
cv.addEventListener('pointerdown', drop);
addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drop(); } });
$('again').onclick = start; addEventListener('resize', fit); fit(); start();
if (/demo/.test(location.search)) { for (let i = 0; i < 16; i++) { cur.p = (Math.random() - .5) * .3; cur[cur.ax] = slabs[slabs.length - 1][cur.ax] + cur.p; drop(); } }
requestAnimationFrame(frame);
