// Gem Merge: 4x4 sliding merge puzzle with gems that grow into a crown.
const GEMS = [['💧', '#2bc8ff'], ['🍀', '#3ee08a'], ['🔥', '#ff7a3d'], ['⚡', '#ffd23f'], ['💜', '#8b5cff'], ['🌙', '#4a6cff'], ['⭐', '#ffb21f'], ['💎', '#30e0e0'], ['🌈', '#ff3dd2'], ['🚀', '#ff4d6d'], ['👑', '#ffd700'], ['🌌', '#6a3cff']];
const $ = (i) => document.getElementById(i), bd = $('board');
let T, id = 0, score = 0, best = +localStorage.adMergeBest || 0, busy = false;
for (let i = 0; i < 16; i++) { const s = document.createElement('div'); s.className = 'slot'; s.style.transform = pos(i % 4, i / 4 | 0); bd.appendChild(s); }
function pos(c, r) { return `translate(calc(${c} * var(--s) / 4 + 7px), calc(${r} * var(--s) / 4 + 7px))`; }
const SETS = { s_animals: '🐣 🐥 🐰 🐱 🦊 🐼 🐯 🦁 🦄 🐉 🦅 🐲', s_food: '🍓 🍒 🍋 🍊 🍑 🍍 🍉 🍩 🍰 🎂 🍫 👑', s_space: '🪐 ☄️ 🌙 🌍 ⭐ 🌟 ☀️ 💫 🌌 🚀 🛸 👽' };
function el(t) {
  const d = document.createElement('div'); d.className = 'tile new'; let [g, c] = GEMS[Math.min(t.v, GEMS.length - 1)];
  const sk = window.ADStore && SETS[window.ADStore.skin()]; if (sk) g = sk.split(' ')[Math.min(t.v, 11)];
  d.innerHTML = `<i style="background:radial-gradient(circle at 30% 25%,#fff8,transparent 45%),linear-gradient(160deg,${c},${c}88)"><span>${g}</span><small>${2 ** (t.v + 1)}</small></i>`;
  d.style.transform = pos(t.c, t.r); bd.appendChild(d); return d;
}
function add() { const free = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!T.some((t) => t.r === r && t.c === c)) free.push([r, c]); if (!free.length) return; const [r, c] = free[Math.random() * free.length | 0]; const t = { id: id++, r, c, v: Math.random() < .9 ? 0 : 1 }; t.el = el(t); T.push(t); }
function start() { bd.querySelectorAll('.tile').forEach((e) => e.remove()); T = []; score = 0; add(); add(); draw(); $('over').classList.add('hidden'); }
function draw() { window.ADParty && window.ADParty.report({ score, status: 'Biggest gem ' + (GEMS[Math.max(0, ...T.map((t) => t.v))] || GEMS[0])[0] }); $('s').textContent = score; if (score > best) { best = score; localStorage.adMergeBest = best; } $('hi').textContent = best; }
function move(dx, dy) {
  if (busy) return; let moved = false; const grid = {}; for (const t of T) grid[t.r * 4 + t.c] = t;
  const order = [0, 1, 2, 3]; if (dx > 0 || dy > 0) order.reverse(); const gone = [];
  for (const a of order) for (const b of order) {
    const r = dy ? a : b, c = dx ? a : b, t = grid[r * 4 + c]; if (!t) continue;
    let nr = r, nc = c; while (true) { const rr = nr + dy, cc = nc + dx; if (rr < 0 || rr > 3 || cc < 0 || cc > 3) break; const o = grid[rr * 4 + cc];
      if (!o) { nr = rr; nc = cc; continue; } if (o.v === t.v && !o.m) { delete grid[r * 4 + c]; o.v++; o.m = true; gone.push([t, o]); score += 2 ** (o.v + 1); t.r = rr; t.c = cc; moved = true; t.dead = true; } break; }
    if (t.dead) continue; if (nr !== r || nc !== c) { delete grid[r * 4 + c]; grid[nr * 4 + nc] = t; t.r = nr; t.c = nc; moved = true; }
  }
  for (const t of T) { t.el.classList.remove('new', 'merged'); t.el.style.transform = pos(t.c, t.r); }
  if (!moved) return; busy = true;
  setTimeout(() => {
    for (const [t, o] of gone) { t.el.remove(); o.el.remove(); o.el = el(o); o.el.classList.remove('new'); o.el.classList.add('merged'); o.m = false; }
    T = T.filter((t) => !t.dead); add(); draw(); busy = false;
    const full = T.length === 16 && !T.some((t) => T.some((o) => o.v === t.v && Math.abs(o.r - t.r) + Math.abs(o.c - t.c) === 1));
    if (full) { if (score >= best && score > 0) window.ADStore && window.ADStore.celebrate(); window.ADParty && window.ADParty.report({ score, status: 'Board full', done: true }); $('ov').textContent = `Score ${score} · Best ${best}`; $('over').classList.remove('hidden'); }
  }, 140);
}
addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[e.key]; if (k) { e.preventDefault(); move(...k); } });
let sx = 0, sy = 0; addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
addEventListener('pointerup', (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; if (Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx), 0); else move(0, Math.sign(dy)); });
$('again').onclick = start; start();
if (/demo/.test(location.search)) { bd.querySelectorAll('.tile').forEach((e) => e.remove()); T = []; [[0,0,10],[0,1,8],[0,2,6],[0,3,4],[1,0,7],[1,1,5],[1,2,3],[1,3,1],[2,0,2],[2,1,0],[3,0,9],[2,3,0]].forEach(([r, c, v]) => { const t = { id: id++, r, c, v }; t.el = el(t); T.push(t); }); score = 8420; draw(); }
