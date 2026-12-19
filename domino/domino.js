// Domino Duel: All Fives dominoes (double-six) on a leather table, with a spinner. Original game for AD GAMES.
import { Hub } from '../hubkit.js';
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

// ---------- sound ----------
let ac;
function knock(v = 1, f = 900) {
  try { ac = ac || new AudioContext(); const t = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate * 0.07, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5);
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2; g.gain.value = 0.6 * v; s.connect(bp).connect(g).connect(ac.destination); s.start(t); } catch {}
}
function chime(win) { try { ac = ac || new AudioContext(); (win ? [523, 659, 784, 1047] : [440, 554, 659]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.4); }); } catch {} }

// ---------- tiles ----------
const PIPS = { 0: [], 1: [[25, 25]], 2: [[13, 13], [37, 37]], 3: [[13, 13], [25, 25], [37, 37]], 4: [[13, 13], [37, 13], [13, 37], [37, 37]], 5: [[13, 13], [37, 13], [25, 25], [13, 37], [37, 37]], 6: [[13, 12], [37, 12], [13, 25], [37, 25], [13, 38], [37, 38]] };
const half = (n) => `<div class="half">${PIPS[n].map(([x, y]) => `<i class="pip" style="left:${x}px;top:${y}px"></i>`).join('')}</div>`;
const table = $('table');
const T = (p) => `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateZ(${p.rz}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg)`;
const BONE = (i) => ({ x: 430, y: -95 + (i % 2) * 118, z: 2 + Math.floor(i / 2) * 6, rz: 0, rx: 0, ry: 180 });
function makeEl(t, i) {
  const el = document.createElement('div'); el.className = 'tile';
  el.innerHTML = `<div class="in"><div class="f">${half(t.a)}${half(t.b)}<i class="pin"></i></div><div class="bk"></div></div>`;
  t.p = BONE(i); el.style.transform = T(t.p); el.addEventListener('click', () => clickTile(t));
  table.appendChild(el); t.el = el;
}
function setFace(t, near, far) { // redraw halves so that "near" is on top
  t.el.querySelector('.f').innerHTML = `${half(near)}${half(far)}<i class="pin"></i>`;
}
function move(t, p, dur = 420, lift = 60) {
  const a = t.p, mid = { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2, z: Math.max(a.z, p.z) + lift, rz: (a.rz + p.rz) / 2, rx: (a.rx + p.rx) / 2, ry: (a.ry + p.ry) / 2 };
  t.p = p; t.el.getAnimations().forEach((x) => x.cancel()); t.el.style.transform = T(p);
  return t.el.animate([{ transform: T(a) }, { transform: T(mid) }, { transform: T(p) }], { duration: dur, easing: 'cubic-bezier(.35,.1,.25,1)' }).finished.catch(() => {});
}

// ---------- state ----------
const WATCH = new URLSearchParams(location.search).has('watch');
let S = null, M = null, GEN = 0, opts = { diff: 'normal', goal: 100 };
const pips = (h) => h.reduce((s, t) => s + t.a + t.b, 0);
const BOUND = { x: 350, top: -235, bot: 160 };
function handPos(who, i, n) {
  if (who === 0) { const sp = Math.min(58, 640 / Math.max(n, 1)), off = (i - (n - 1) / 2) * sp; return { x: off, y: 262 + i * 1.5, z: 60 + i * 1.5, rz: off * 0.02, rx: -42, ry: 0 }; }
  const sp = Math.min(54, 600 / Math.max(n, 1)), off = (i - (n - 1) / 2) * sp; return { x: -off, y: -292, z: 2, rz: 180, rx: 0, ry: 180 };
}
function layout(who, dur = 360) {
  const h = S.hands[who];
  if (who === 0) h.sort((x, y) => x.a + x.b - (y.a + y.b) || x.a - y.a);
  h.forEach((t, i) => { const p = handPos(who, i, h.length); if (T(p) !== T(t.p)) move(t, p, dur, who === 0 ? 20 : 30); });
}
let msgT = 0;
function msg(t, ms = 0) { $('msg').textContent = t; clearTimeout(msgT); if (ms) msgT = setTimeout(() => ($('msg').textContent = ''), ms); }
function scoreUI() {
  $('scA').textContent = M.score[0]; $('scB').textContent = M.score[1]; $('goal').textContent = opts.goal;
  document.querySelectorAll('#score .row').forEach((r, i) => r.classList.toggle('on', S && S.turn === i && !S.over));
  $('ends').textContent = S && S.root ? 'ENDS ' + endsSum() : 'ENDS 0';
}

// ---------- chain ----------
function arms() { return S.arms; }
function armOpen(k) { if (!S.root) return false; if (k === 'E' || k === 'W') return true; return S.spinner && S.arms.E.tiles.length > 0 && S.arms.W.tiles.length > 0; }
function armEnd(k) { const a = S.arms[k]; if (a.tiles.length) return a.tiles[a.tiles.length - 1].far; return S.spinner ? S.root.a : k === 'W' ? S.root.a : S.root.b; }
function endsSum(extra) {
  if (extra && extra.arm === 'root') return 0; // the lead tile is chosen by weight, see botChoose
  if (!S.arms) return 0;
  // extra: hypothetical { arm, tile:{near,far} }
  const tl = (k) => { const a = S.arms[k]; if (extra && extra.arm === k) return extra; return a.tiles.length ? a.tiles[a.tiles.length - 1] : null; };
  let s = 0; const E = tl('E'), W = tl('W');
  for (const t of [E, W]) if (t) s += t.near === t.far ? t.far * 2 : t.far;
  if (S.spinner) { if (!E || !W) s += S.root.a * 2; }
  else { if (!E) s += S.root.b; if (!W) s += S.root.a; }
  for (const k of ['N', 'S']) { const t = tl(k); if (t) s += t.near === t.far ? t.far * 2 : t.far; }
  return s;
}
const fives = (s) => (s > 0 && s % 5 === 0 ? s : 0);
function nextPlace(k, dbl) {
  const a = S.arms[k]; let [dx, dy] = a.dir, [cx, cy] = a.cur;
  const len = dbl ? 50 : 100, ex = cx + dx * len, ey = cy + dy * len;
  if (ex > BOUND.x || ex < -BOUND.x || ey < BOUND.top || ey > BOUND.bot) {
    const nd = [dy, -dx]; cx = cx - dx * 25 + nd[0] * 25; cy = cy - dy * 25 + nd[1] * 25; [dx, dy] = nd;
  }
  const x = cx + dx * len / 2, y = cy + dy * len / 2, rz = Math.atan2(-dx, dy) * 180 / Math.PI + (dbl ? 90 : 0);
  return { p: { x, y, z: 1, rz, rx: 0, ry: 0 }, dir: [dx, dy], cur: [cx + dx * len, cy + dy * len] };
}
function options(t) {
  if (!S.root) return [{ arm: 'root' }];
  const out = [];
  for (const k of ['E', 'W', 'N', 'S']) {
    if (!armOpen(k)) continue; const v = armEnd(k);
    if (t.a === v) out.push({ arm: k, near: t.a, far: t.b }); else if (t.b === v) out.push({ arm: k, near: t.b, far: t.a });
  }
  // the spinner's two sides look the same: keep one of E/W and one of N/S when both show the same number on an empty side
  return out.filter((o, i) => !out.slice(0, i).some((q) => q.near === o.near && q.far === o.far && armEnd(q.arm) === armEnd(o.arm) && !S.arms[q.arm].tiles.length && !S.arms[o.arm].tiles.length && ((q.arm === 'E' || q.arm === 'W') === (o.arm === 'E' || o.arm === 'W'))));
}
async function place(who, t, opt) {
  const h = S.hands[who]; h.splice(h.indexOf(t), 1);
  t.el.classList.remove('mine', 'ok', 'no', 'sel');
  let p;
  if (opt.arm === 'root') {
    S.root = t; S.spinner = t.a === t.b;
    const base = { x: 0, y: -40 };
    if (S.spinner) { setFace(t, t.a, t.b); p = { x: base.x, y: base.y, z: 1, rz: 0, rx: 0, ry: 0 }; S.arms = { E: { dir: [1, 0], cur: [base.x + 25, base.y], tiles: [] }, W: { dir: [-1, 0], cur: [base.x - 25, base.y], tiles: [] }, N: { dir: [0, -1], cur: [base.x, base.y - 50], tiles: [] }, S: { dir: [0, 1], cur: [base.x, base.y + 50], tiles: [] } }; }
    else { setFace(t, t.a, t.b); p = { x: base.x, y: base.y, z: 1, rz: -90, rx: 0, ry: 0 }; S.arms = { E: { dir: [1, 0], cur: [base.x + 50, base.y], tiles: [] }, W: { dir: [-1, 0], cur: [base.x - 50, base.y], tiles: [] }, N: { dir: [0, -1], cur: [0, 0], tiles: [] }, S: { dir: [0, 1], cur: [0, 0], tiles: [] } }; }
  } else {
    const dbl = opt.near === opt.far, np = nextPlace(opt.arm, dbl), a = S.arms[opt.arm];
    setFace(t, opt.near, opt.far); p = np.p; a.dir = np.dir; a.cur = np.cur;
    a.tiles.push({ near: opt.near, far: opt.far, t });
  }
  layout(who);
  await move(t, p, 520, 90); knock(1, 700 + Math.random() * 300);
  const pts = fives(endsSum());
  if (pts) { M.score[who] += pts; pop(p, '+' + pts); chime(true); }
  scoreUI();
  S.passes = 0;
  return pts;
}
function pop(p, text) {
  const d = document.createElement('div'); d.className = 'pop'; d.textContent = text;
  d.style.left = 500 + p.x - 30 + 'px'; d.style.top = 330 + p.y - 20 + 'px'; table.appendChild(d);
  d.animate([{ transform: 'translateZ(40px) rotateX(-38deg) translateY(0)', opacity: 0 }, { transform: 'translateZ(80px) rotateX(-38deg) translateY(-20px)', opacity: 1, offset: 0.2 }, { transform: 'translateZ(120px) rotateX(-38deg) translateY(-60px)', opacity: 0 }], { duration: 1500 }).finished.then(() => d.remove());
}

// ---------- rounds ----------
async function newMatch() { $('nmB').textContent = { easy: 'GRANDPA', normal: 'CAFE PRO', hard: 'STREET KING' }[opts.diff]; $('nmA').textContent = Hub.name().toUpperCase().slice(0, 10); M = { score: [0, 0], round: 0, lead: null, began: performance.now() }; $('score').classList.remove('hidden'); await newRound(); }
async function newRound() {
  const gen = ++GEN; M.round++;
  for (const el of table.querySelectorAll('.tile,.slot,.pop')) el.remove();
  const all = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push({ a, b });
  for (let i = all.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; }
  all.forEach((t, i) => makeEl(t, i));
  S = { bone: all.slice(), hands: { 0: [], 1: [] }, root: null, spinner: false, arms: null, turn: 0, over: false, passes: 0 };
  scoreUI(); msg('SHUFFLING...'); knock(0.5, 400);
  await sleep(300);
  for (let r = 0; r < 7; r++) for (const w of [0, 1]) {
    const t = S.bone.pop(); S.hands[w].push(t); if (w === 0) t.el.classList.add('mine');
    layout(w, 360); knock(0.4, 1200); await sleep(60); if (gen !== GEN) return;
  }
  restackBone(); await sleep(500);
  // who opens
  if (M.lead == null) {
    let best = null; for (const w of [0, 1]) for (const t of S.hands[w]) if (t.a === t.b && (!best || t.a > best.t.a)) best = { w, t };
    if (!best) for (const w of [0, 1]) for (const t of S.hands[w]) if (!best || t.a + t.b > best.t.a + best.t.b) best = { w, t };
    msg(`${best.w === 0 ? 'YOU OPEN' : 'THEY OPEN'} WITH ${best.t.a}|${best.t.b}`, 1600);
    await sleep(700); await place(best.w, best.t, { arm: 'root' }); S.turn = 1 - best.w;
  } else S.turn = M.lead;
  loop(gen);
}
function restackBone() { S.bone.forEach((t, i) => move(t, BONE(i), 300, 10)); }
async function loop(gen) {
  while (gen === GEN && !S.over) {
    scoreUI();
    if (S.turn === 0 && !WATCH) await playerTurn(); else if (S.turn === 0) { await sleep(rnd(700, 1100)); if (gen !== GEN) return; await botTurn(0); } else { await sleep(rnd(700, 1200)); if (gen !== GEN) return; await botTurn(); }
    if (gen !== GEN || S.over) return;
    if (await checkEnd()) return;
    S.turn = 1 - S.turn;
  }
}
async function checkEnd() {
  for (const w of [0, 1]) if (!S.hands[w].length) { await roundOver(w, 'DOMINO!'); return true; }
  if (S.passes >= 2) { const a = pips(S.hands[0]), b = pips(S.hands[1]); await roundOver(a <= b ? 0 : 1, 'BLOCKED'); return true; }
  return false;
}
async function roundOver(w, how) {
  S.over = true; clearSlots();
  // reveal the bot's tiles
  S.hands[1].forEach((t, i) => setTimeout(() => move(t, { ...t.p, ry: 0, rz: 0, z: 4 }, 500, 40), i * 60));
  const other = pips(S.hands[1 - w]) - (how === 'BLOCKED' ? pips(S.hands[w]) : 0), pts = Math.round(Math.max(0, other) / 5) * 5;
  M.score[w] += pts; scoreUI(); M.lead = w;
  await sleep(1300);
  const done = M.score[w] >= opts.goal;
  chime(w === 0);
  $('endT').innerHTML = done ? (w === 0 ? 'YOU <i>WIN</i>' : 'THEY <i>WIN</i>') : `${how}`;
  $('endS').textContent = `${w === 0 ? 'You' : 'They'} score ${pts} from the other hand. ${M.score[0]} to ${M.score[1]}.`;
  $('endK').textContent = ''; $('again').textContent = done ? 'PLAY AGAIN' : 'NEXT ROUND';
  $('end').classList.remove('hidden'); M.done = done;
  if (done) { const r = await Hub.result('domino', w === 0, opts.diff, (performance.now() - M.began) / 1000, M.score[0]); if (r) { $('keys').textContent = r.coins.toLocaleString(); if (w === 0) $('endK').textContent = r.gained ? `+${r.gained} 🔑 KEYS` : 'No keys this time (daily limit).'; } }
}

// ---------- your turn ----------
let turnDone = null, sel = null;
function refresh() {
  const mine = S.turn === 0 && !S.over && turnDone;
  for (const t of S.hands[0]) { const ok = mine && options(t).length > 0; t.el.classList.toggle('ok', !!ok); t.el.classList.toggle('no', !!(mine && !ok)); }
  const any = S.hands[0].some((t) => options(t).length);
  $('drawBtn').classList.toggle('hidden', !(mine && !any && S.bone.length));
  $('passBtn').classList.toggle('hidden', !(mine && !any && !S.bone.length));
}
function playerTurn() {
  return new Promise((res) => { turnDone = res; sel = null; const any = S.hands[0].some((t) => options(t).length); msg(any ? 'YOUR TURN' : S.bone.length ? 'NO MATCH. DRAW A TILE' : 'NO MATCH. PASS'); refresh(); });
}
function finishTurn() { const r = turnDone; turnDone = null; clearSlots(); refresh(); if (r) r(); }
function clearSlots() { for (const s of table.querySelectorAll('.slot')) s.remove(); if (sel) sel.el.classList.remove('sel'); sel = null; }
async function clickTile(t) {
  if (!S || S.over || !turnDone || !S.hands[0].includes(t)) return;
  const opt = options(t);
  if (!opt.length) { t.el.animate([{ marginLeft: '0' }, { marginLeft: '-6px' }, { marginLeft: '6px' }, { marginLeft: '0' }], { duration: 220 }); return; }
  if (opt.length === 1) { clearSlots(); await doPlay(t, opt[0]); return; }
  clearSlots(); sel = t; t.el.classList.add('sel'); msg('PICK AN END');
  for (const o of opt) {
    const np = nextPlace(o.arm, o.near === o.far), s = document.createElement('div'); s.className = 'slot';
    s.style.left = '475px'; s.style.top = '280px'; s.style.transform = T({ ...np.p, z: 3 });
    const gain = fives(endsSum({ arm: o.arm, near: o.near, far: o.far }));
    if (gain) s.innerHTML = `<b style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotateZ(${-np.p.rz}deg);font:900 20px Georgia;color:#ffd77a;text-shadow:0 2px 0 #000">+${gain}</b>`;
    s.addEventListener('click', () => { clearSlots(); doPlay(t, o); });
    table.appendChild(s);
  }
}
async function doPlay(t, o) { const r = turnDone; turnDone = null; refresh(); msg(''); await place(0, t, o); turnDone = r; finishTurn(); }
$('drawBtn').addEventListener('click', async () => {
  if (!turnDone || !S.bone.length) return;
  const t = S.bone.pop(); S.hands[0].push(t); t.el.classList.add('mine'); layout(0, 420); knock(0.5, 1300); restackBone();
  await sleep(300); const any = S.hands[0].some((x) => options(x).length);
  msg(any ? 'YOUR TURN' : S.bone.length ? 'STILL NO MATCH. DRAW AGAIN' : 'NO MATCH. PASS'); refresh();
});
$('passBtn').addEventListener('click', () => { if (!turnDone) return; S.passes++; msg('YOU PASS', 900); finishTurn(); });

// ---------- bot ----------
function unknownTiles(who) { const seen = new Set(S.hands[who].map((t) => t.a * 7 + t.b)); const out = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) if (!seen.has(a * 7 + b) && !onTable(a, b)) out.push({ a, b }); return out; }
function onTable(a, b) { if (!S.root) return false; if (S.root.a === a && S.root.b === b) return true; for (const k of ['E', 'W', 'N', 'S']) for (const x of S.arms[k].tiles) if (Math.min(x.near, x.far) === a && Math.max(x.near, x.far) === b) return true; return false; }
function botChoose(who = 1) {
  const moves = []; for (const t of S.hands[who]) for (const o of options(t)) moves.push({ t, o });
  if (!moves.length) return null;
  if (opts.diff === 'easy' && Math.random() < 0.5) return moves[(Math.random() * moves.length) | 0];
  const unk = opts.diff === 'hard' ? unknownTiles(who) : null;
  let best = null;
  for (const m of moves) {
    const gain = m.o.arm === 'root' ? fives(m.t.a === m.t.b ? m.t.a * 2 : m.t.a + m.t.b) : fives(endsSum({ arm: m.o.arm, near: m.o.near, far: m.o.far }));
    let v = gain * 3 + (m.t.a + m.t.b) * 0.35 + (m.t.a === m.t.b ? 1.2 : 0);
    if (unk && m.o.arm !== 'root') { // how much could the player score right after this?
      const saveArms = S.arms; const a = S.arms[m.o.arm]; const fake = { ...saveArms, [m.o.arm]: { ...a, tiles: [...a.tiles, { near: m.o.near, far: m.o.far }] } }; S.arms = fake;
      let risk = 0; for (const u of unk) for (const k of ['E', 'W', 'N', 'S']) { if (!armOpen(k)) continue; const e = armEnd(k); if (u.a === e || u.b === e) { const far = u.a === e ? u.b : u.a; risk = Math.max(risk, fives(endsSum({ arm: k, near: e, far }))); } }
      S.arms = saveArms; v -= risk * 0.9;
    }
    if (!best || v > best.v) best = { ...m, v };
  }
  return best;
}
async function botTurn(who = 1) {
  msg(who ? 'THEIR TURN' : 'WATCHING...');
  let m = botChoose(who);
  while (!m && S.bone.length) { const t = S.bone.pop(); S.hands[who].push(t); layout(who, 400); knock(0.4, 1300); restackBone(); await sleep(420); m = botChoose(who); }
  if (!m) { S.passes++; msg('THEY PASS', 1000); await sleep(700); return; }
  msg('');
  await place(who, m.t, m.o);
}

// ---------- menu + fit ----------
for (const [id, key] of [['segD', 'diff'], ['segG', 'goal']]) $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; opts[key] = key === 'goal' ? +b.dataset.v : b.dataset.v; for (const x of $(id).children) x.classList.toggle('on', x === b); });
$('go').addEventListener('click', () => { $('menu').classList.add('hidden'); knock(); newMatch(); });
if (WATCH) { $('menu').classList.add('hidden'); newMatch(); }
$('again').addEventListener('click', () => { $('end').classList.add('hidden'); if (M.done) newMatch(); else newRound(); });
$('menuBtn').addEventListener('click', () => { GEN++; if (S) S.over = true; turnDone = null; $('end').classList.add('hidden'); $('menu').classList.remove('hidden'); });
function fit() { const s = Math.min(innerWidth / 1090, (innerHeight - 30) / 800); $('fit').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();
export const __D = { get S() { return S; }, get M() { return M; }, options, endsSum, place, botChoose, clickTile, newMatch, opts };
