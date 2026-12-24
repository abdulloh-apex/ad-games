// Crown Pool: 8-ball, 9-ball and practice with real ball physics and spin, against four players or a friend next to you. Original game for AD GAMES.
import { THREE, stage, UI, Snd, Hub, $, clamp, damp, PI, std, photo, storePics } from '../kit/kit.js';
import { R, HX, HZ, POCKETS, table, CLOTH, BALLS, ballTex, cueModel, CUES, ROOMS, room } from './look.js';
import { ITEMS } from '../store/items.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), ST = () => window.ADStore, HAS = (k) => !!(ST() && ST().has && ST().has(k)), ON = (k) => (ST() && ST().on ? ST().on(k) : null), LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const CM = 0.092, SM = 0.064, TOUCH = matchMedia('(pointer:coarse)').matches;
const RAILS = [ // segments [x1,z1,x2,z2]
  [-HX + CM, -HZ, -SM, -HZ], [SM, -HZ, HX - CM, -HZ], [-HX + CM, HZ, -SM, HZ], [SM, HZ, HX - CM, HZ],
  [-HX, -HZ + CM, -HX, HZ - CM], [HX, -HZ + CM, HX, HZ - CM],
  // pocket jaws angle into the pockets
  [-HX + CM, -HZ, -HX + CM - 0.04, -HZ - 0.05], [-HX, -HZ + CM, -HX - 0.05, -HZ + CM - 0.04], [HX - CM, -HZ, HX - CM + 0.04, -HZ - 0.05], [HX, -HZ + CM, HX + 0.05, -HZ + CM - 0.04],
  [-HX + CM, HZ, -HX + CM - 0.04, HZ + 0.05], [-HX, HZ - CM, -HX - 0.05, HZ - CM + 0.04], [HX - CM, HZ, HX - CM + 0.04, HZ + 0.05], [HX, HZ - CM, HX + 0.05, HZ - CM + 0.04],
  [-SM, -HZ, -SM + 0.012, -HZ - 0.05], [SM, -HZ, SM - 0.012, -HZ - 0.05], [-SM, HZ, -SM + 0.012, HZ + 0.05], [SM, HZ, SM - 0.012, HZ + 0.05],
];
const groupOf = (n) => (n === 8 ? 'eight' : n >= 1 && n <= 7 ? 'solids' : n >= 9 ? 'stripes' : 'cue'), GN = { solids: 'full balls', stripes: 'striped balls' };

// ---------- the room, the table, the balls and the cue come from the store
const S = stage({ fov: 40, fovTall: 58, exposure: 0.96, env: 0.42, far: 260 }), { scene, cam } = S; cam.near = 0.03; cam.updateProjectionMatrix(); S.light({ range: 2.4, dir: [0.7, 5, 1.1] }); S.sun.shadow.normalBias = 0.004; S.sun.shadow.bias = -0.0003; S.sun.shadow.radius = 5;
const ballGeo = new THREE.SphereGeometry(R, 30, 20), balls = Array.from({ length: 16 }, (_, n) => { const m = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ roughness: 0.12, envMapIntensity: 1.5 })); m.castShadow = true; scene.add(m); return { n, m, x: 0, z: 0, vx: 0, vz: 0, on: true, sink: 0, spin: 0, side: 0, sdx: 0, sdz: 0 }; }), cue = balls[0], white = cue; const stick = new THREE.Group(); scene.add(stick);
let tb = null, rm = null, was = {}; const SETS = {}; function dress() {
  const c = ON('board') || 't_green', b = ON('ball') || 'b_classic', q = ON('cue') || 'q_club', r = ON('room') || 'r_club'; if (c !== was.c) { if (tb) scene.remove(tb); tb = table(c); scene.add(tb); } if (b !== was.b) { SETS[b] ||= balls.map((x) => ballTex(x.n, b)); balls.forEach((x) => { x.m.material.map = SETS[b][x.n]; x.m.material.needsUpdate = true; }); hudCols(b); } if (q !== was.q) { stick.clear(); stick.add(cueModel(q)); } if (r !== was.r) { if (rm) scene.remove(rm.g); rm = room(r); scene.add(rm.g); const o = rm.o; scene.background = new THREE.Color(o.bg); scene.fog = o.fog ? new THREE.Fog(o.bg, ...o.fog) : null; S.hemi.intensity = o.hemi; S.sun.intensity = o.sun; S.sun.color.setHex(o.c); } was = { c, b, q, r };
}
let cols = []; function hudCols(b) { const C = BALLS[b] || BALLS.b_classic, h = (n) => '#' + n.toString(16).padStart(6, '0'); cols = Array.from({ length: 16 }, (_, n) => (n === 0 ? '#f7f2e6' : n === 8 ? '#1c1d21' : h(C[(n > 8 ? n - 8 : n) - 1]))); if (G) hud(); }
const stat = (i) => { const it = (ITEMS.pool || []).find((x) => x.id === (ON('cue') || 'q_club')); return (it && it.st ? it.st : [5, 5, 5, 5])[i]; };

// lines on the cloth that show where the balls go, and a ring in the pocket
const strip = (c, w, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, w), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); m.rotation.order = 'YXZ'; m.renderOrder = 2; scene.add(m); return m; }, lAim = strip(0xffffff, 0.004, 0.85), lObj = strip(0xf4c21f, 0.0055, 0.95), lCue = strip(0xffffff, 0.0035, 0.55), lBank = strip(0xffffff, 0.0035, 0.45), ghost = new THREE.Mesh(new THREE.RingGeometry(R * 0.82, R, 32).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })), pring = new THREE.Mesh(new THREE.RingGeometry(0.062, 0.08, 30).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x58c322, transparent: true, opacity: 0.95, depthWrite: false })); ghost.renderOrder = pring.renderOrder = 3; scene.add(ghost, pring);
const line = (l, ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az); l.scale.set(Math.max(L, 1e-4), 1, 1); l.position.set((ax + bx) / 2, 0.0016, (az + bz) / 2); l.rotation.set(-PI / 2, -Math.atan2(bz - az, bx - ax), 0); l.visible = true; };

// ---------- the game
let G = null; const AI = { easy: { err: 3.2, name: 'Rafi', pow: 0.25 }, normal: { err: 1.35, name: 'Max', pow: 0.15 }, hard: { err: 0.55, name: 'Lena', pow: 0.08 }, expert: { err: 0.2, name: 'Omar', pow: 0.04 }, two: { err: 0, name: 'Player 2', pow: 0 } }, opts = { diff: AI[LS('pool_diff')] ? LS('pool_diff') : 'normal', mode: ['eight', 'nine', 'free'].includes(LS('pool_mode')) ? LS('pool_mode') : 'eight' };
function msg(t, ms = 2400) { const e = $('msg'); e.textContent = t; clearTimeout(e.t); if (ms) e.t = setTimeout(() => (e.textContent = ''), ms); }
function rack() {
  for (const b of balls) { b.vx = b.vz = 0; b.on = true; b.sink = 0; b.m.visible = true; b.m.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)); } const put = (n, i, k) => { const b = balls[n]; b.x = HX / 2 + i * (2 * R * 0.866 + 0.0004); b.z = k * (2 * R + 0.0004); };
  if (opts.mode === 'nine') { const rest = [2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5), P = [[0, 0], [1, -0.5], [1, 0.5], [2, -1], [2, 0], [2, 1], [3, -0.5], [3, 0.5], [4, 0]]; P.forEach(([i, k], q) => put(q === 0 ? 1 : q === 4 ? 9 : rest.pop(), i, k)); for (let n = 10; n < 16; n++) { balls[n].on = false; balls[n].m.visible = false; balls[n].x = 9; } }
  else { const rest = [2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14].sort(() => Math.random() - 0.5), F = { '0,0': 1, '2,1': 8, '4,0': 9, '4,4': 15 }; for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) put(F[i + ',' + j] ?? rest.pop(), i, j - i / 2); } cue.x = -HX / 2; cue.z = 0;
}
const low = () => { for (let n = 1; n < 10; n++) if (balls[n].on && !balls[n].sink) return n; return 9; }, cleared = (g) => !!g && balls.filter((b) => groupOf(b.n) === g).every((b) => !b.on), legal = (b) => { if (b === cue || !b.on || b.sink) return false; if (opts.mode === 'nine') return b.n === low(); if (opts.mode === 'free') return true; const g = G.groups[G.turn]; return g ? (cleared(g) ? b.n === 8 : groupOf(b.n) === g) : b.n !== 8; };
function start() {
  rack(); LS('pool_diff', opts.diff); LS('pool_mode', opts.mode); const free = opts.mode === 'free', two = opts.diff === 'two' && !free; G = { turn: 0, two, free, groups: [null, null], names: [Hub.name() === 'YOU' ? 'You' : Hub.name(), AI[opts.diff].name], ai: AI[opts.diff], state: 'aim', aim: 0, power: 0, spinX: 0, spinY: 0, inHand: 'kitchen', shot: null, broke: false, over: false, view: LS('pool_view') === 'top' ? 'top' : 'cue', began: performance.now(), think: 0, saved: HAS('p_second'), n: 0, run: 0, best: 0 };
  if (!free && !two && !HAS('p_break') && Math.random() < 0.5) { G.turn = 1; G.think = 1.4; } UI.set('nmA', G.names[0]); UI.set('nmB', free ? 'Practice' : G.names[1]); document.body.classList.add('play'); document.body.classList.toggle('free', free); $('menu').classList.add('hidden'); setSpin(0, 0); view(); hud(); msg(G.turn ? `${G.names[1]} breaks` : 'You break. You can move the white ball', 3200);
}
function menu() { $('over').classList.add('hidden'); G = null; document.body.classList.remove('play', 'free'); $('menu').classList.remove('hidden'); rack(); for (const b of balls) b.m.position.set(b.x, R, b.z); pick(); }
const chip = (n, off) => `<i class="${n > 8 ? 'st' : ''}${off ? ' off' : ''}" style="--c:${cols[n]}">${n}</i>`;
function hud() {
  if (!G) return; $('plA').classList.toggle('on', G.turn === 0 && !G.over); $('plB').classList.toggle('on', G.turn === 1 && !G.over); if (opts.mode === 'nine') { $('bA').innerHTML = ''; $('bB').innerHTML = ''; $('mid').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => chip(n, !balls[n].on)).join(''); } else if (G.free) { $('mid').innerHTML = balls.slice(1).map((b) => chip(b.n, !b.on)).join(''); $('bA').textContent = `${G.run} in a row`; $('bB').textContent = `Best ${G.best}`; } else { $('mid').innerHTML = ''; for (const p of [0, 1]) { const g = G.groups[p], e = $(p ? 'bB' : 'bA'); e.innerHTML = g ? (g === 'solids' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15]).map((n) => chip(n, !balls[n].on)).join('') + chip(8, !cleared(g)) : '<small>any ball</small>'; } } $('mid').classList.toggle('hidden', !$('mid').innerHTML);
}
const myTurn = () => G && !G.over && (G.turn === 0 || G.two);

// ---------- balls that roll, hit and fall
function shoot(p) { const mine = myTurn(), sp = (0.35 + Math.pow(p, 1.25) * (G.broke ? 5.6 : 7.2)) * (mine ? 0.94 + stat(0) * 0.012 : 1); cue.vx = Math.cos(G.aim) * sp; cue.vz = Math.sin(G.aim) * sp; cue.spin = G.spinY * 0.55 * (mine ? 0.7 + stat(2) * 0.06 : 1); cue.side = G.spinX * (mine ? 0.7 + stat(2) * 0.06 : 1); cue.sdx = Math.cos(G.aim); cue.sdz = Math.sin(G.aim); G.shot = { first: null, rail: false, sunk: [], scratch: false, t: 0 }; G.state = 'roll'; G.strike = 0.09; G.inHand = null; G.n++; Snd.noise(0.05, { f: 1900, vol: 0.25 + p * 0.5, q: 2 }); Snd.tone(300, 0.05, { to: 160, vol: 0.2 + p * 0.2 }); }
const hitS = (v) => { Snd.noise(0.035, { f: 2600, q: 4, vol: 0.12 + v * 0.7 }); Snd.tone(1500 + Math.random() * 200, 0.04, { vol: 0.05 + v * 0.16, type: 'triangle' }); }, railS = (v) => Snd.noise(0.09, { f: 320, q: 1, vol: v * 0.5 }), drop = () => { Snd.tone(170, 0.16, { to: 70, vol: 0.4 }); Snd.noise(0.2, { f: 500, to: 200, vol: 0.25, at: 0.05 }); };
function step(dt) {
  const S = G.shot; S.t += dt;
  const live = balls.filter((b) => b.on && !b.sink);
  for (const b of live) {
    const v = Math.hypot(b.vx, b.vz); if (v === 0) continue;
    const dec = (0.22 + 0.12 * v) * dt;
    if (v <= dec) { b.vx = b.vz = 0; } else { b.vx -= b.vx / v * dec; b.vz -= b.vz / v * dec; }
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (b === cue) cue.spin *= Math.exp(-1.1 * dt);
  }
  // ball-ball
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], c = live[j], dx = c.x - a.x, dz = c.z - a.z, d2 = dx * dx + dz * dz;
    if (d2 >= 4 * R * R || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, rel = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz;
    const over = 2 * R - d; a.x -= nx * over / 2; a.z -= nz * over / 2; c.x += nx * over / 2; c.z += nz * over / 2;
    if (rel <= 0) continue;
    const j2 = rel * (1 + 0.95) / 2;
    a.vx -= j2 * nx; a.vz -= j2 * nz; c.vx += j2 * nx; c.vz += j2 * nz;
    if (a === cue || c === cue) {
      const o = a === cue ? c : a; if (S.first == null) S.first = o.n;
      if (cue.spin) { const k = cue.spin * Math.hypot(rel, 0.4); cue.vx += cue.sdx * k; cue.vz += cue.sdz * k; cue.spin = 0; }
    }
    if (rel > 0.25) hitS(Math.min(1, rel / 4));
  }
  // cushions
  for (const b of live) {
    for (const [x1, z1, x2, z2] of RAILS) {
      const ex = x2 - x1, ez = z2 - z1, L2 = ex * ex + ez * ez, t = clamp(((b.x - x1) * ex + (b.z - z1) * ez) / L2, 0, 1);
      const px = x1 + ex * t, pz = z1 + ez * t, dx = b.x - px, dz = b.z - pz, d2 = dx * dx + dz * dz;
      if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
      b.x += nx * (R - d); b.z += nz * (R - d);
      if (vn >= 0) continue;
      b.vx -= (1 + 0.74) * vn * nx; b.vz -= (1 + 0.74) * vn * nz;
      if (b === cue && cue.side) { const tx = -nz, tz = nx, k = cue.side * 0.28 * Math.abs(vn); b.vx += tx * k; b.vz += tz * k; cue.side = 0; }
      if (S.first != null) S.rail = true;
      if (-vn > 0.3) railS(Math.min(1, -vn / 3));
    }
    // pockets
    for (const [x, z, r] of POCKETS) if (Math.hypot(b.x - x, b.z - z) < r - 0.004) { b.sink = 0.001; b.px = x; b.pz = z; S.sunk.push(b.n); drop(); break; }
    if (!b.sink && (Math.abs(b.x) > HX + 0.06 || Math.abs(b.z) > HZ + 0.06)) { const p = POCKETS.reduce((a, q) => (Math.hypot(b.x - q[0], b.z - q[1]) < Math.hypot(b.x - a[0], b.z - a[1]) ? q : a)); b.sink = 0.001; b.px = p[0]; b.pz = p[1]; S.sunk.push(b.n); drop(); }
  }
}
const moving = () => balls.some((b) => (b.on && !b.sink && (b.vx || b.vz)) || (b.sink && b.sink < 1));

// ---------- the rules
const OWN = (k) => !!(window.ADOwner && window.ADOwner.has(k));
addEventListener('ad-owner-once', (e) => { if (e.detail === 'win' && G && !G.over && !G.free && !G.two) over(0, 'The owner wins'); });
function endShot() {
  const S = G.shot, me = G.turn, other = OWN('turn') && me === 0 && !G.two ? 0 : 1 - me, scratch = S.sunk.includes(0), first = S.first == null ? null : S.first, objs = S.sunk.filter((n) => n !== 0), who = (p) => (p === 0 ? 'You' : G.names[1]); let foul = null; const lowB = opts.mode === 'nine' ? Math.min(...balls.filter((b) => b.n && (b.on || S.sunk.includes(b.n))).map((b) => b.n)) : 0; for (const n of S.sunk) balls[n].on = false; const wasBreak = !G.broke; G.broke = true; const back = () => { cue.on = true; cue.sink = 0; cue.m.visible = true; cue.x = -HX / 2; cue.z = 0; cue.vx = cue.vz = 0; for (let k = 0; k < 40 && balls.some((b) => b !== cue && b.on && Math.hypot(b.x - cue.x, b.z - cue.z) < 2 * R); k++) cue.z += 0.012 * (k % 2 ? -k : k); };
  if (G.free) { if (scratch) { back(); G.inHand = 'any'; } if (objs.length && !scratch) G.run += objs.length; else G.run = 0; G.best = Math.max(G.best, G.run); if (balls.slice(1).every((b) => !b.on)) { msg('All balls are down'); rack(); G.broke = false; G.inHand = 'kitchen'; } G.state = 'aim'; G.power = 0; return hud(); }
  if (opts.mode === 'nine') { if (scratch) foul = 'the white ball fell'; else if (first == null) foul = 'no ball was hit'; else if (first !== lowB) foul = `the ${lowB} must be hit first`; else if (!objs.length && !S.rail) foul = 'no ball touched a cushion'; if (foul && G.saved && me === 0 && scratch) { foul = null; G.saved = false; back(); G.inHand = 'any'; msg('Second Chance: no foul this time'); G.state = 'aim'; G.power = 0; return hud(); } if (objs.includes(9)) { if (!foul) return over(me, wasBreak ? 'The 9 fell on the break' : 'The 9 is down'); const b = balls[9]; b.on = true; b.sink = 0; b.m.visible = true; b.x = HX / 2; b.z = 0; b.vx = b.vz = 0; for (let k = 0; k < 30 && balls.some((q) => q !== b && q.on && Math.hypot(q.x - b.x, q.z - b.z) < 2 * R); k++) b.x += 0.012; } }
  else { let g = G.groups[me]; const fg = first == null ? null : groupOf(first), eight = objs.includes(8), rest = objs.filter((n) => n !== 8); if (scratch) foul = 'the white ball fell'; else if (first == null) foul = 'no ball was hit'; else if (g && fg !== g && !(fg === 'eight' && cleared(g) && !rest.some((n) => groupOf(n) === g))) foul = 'the wrong ball was hit first'; else if (!g && fg === 'eight') foul = 'the 8 was hit first'; else if (wasBreak && !objs.length && !S.rail) foul = 'no ball touched a cushion';
    if (scratch && !eight && G.saved && me === 0) { G.saved = false; back(); G.inHand = 'any'; msg('Second Chance: no foul this time'); G.state = 'aim'; G.power = 0; return hud(); } if (eight) { if (wasBreak && !scratch) return over(me, 'The 8 fell on the break'); const ok = !foul && g && cleared(g); return over(ok ? me : other, ok ? 'The black 8 is down' : foul ? `The 8 fell on a foul` : 'The 8 fell too early'); } if (!g && !foul && rest.length && !wasBreak) { g = groupOf(rest[0]); G.groups[me] = g; G.groups[other] = g === 'solids' ? 'stripes' : 'solids'; msg(`${who(me)} ${me === 0 ? 'have' : 'has'} the ${GN[g]}`); G.say = 1; } }
  const g = G.groups[me], keep = !foul && (opts.mode === 'nine' ? objs.length > 0 : g ? objs.some((n) => groupOf(n) === g) : objs.length > 0); if (scratch) back(); if (foul) { G.turn = other; G.inHand = 'any'; msg(`Foul, ${foul}. ${other === 0 || G.two ? (G.two ? `${G.names[other]} places` : 'You place') : `${G.names[1]} places`} the white ball`, 3600); Snd.play('lose'); } else if (!keep) { G.turn = other; if (G.two) msg(`${G.names[other]} plays`); } else if (!G.say) msg(me === 0 || G.two ? ['Nice shot', 'Good one', 'In the pocket'][G.n % 3] : `${G.names[1]} plays again`, 1500); G.say = 0; G.state = 'aim'; G.think = 0.9 + Math.random() * 0.5; G.power = 0; if (G.turn === 0 || G.two) setSpin(0, 0); hud();
}
async function over(w, how) { const g = G; G.over = true; G.state = 'over'; hud(); const won = w === 0; msg(how, 3000); Snd.play(won || g.two ? 'win' : 'lose'); const res = g.two ? null : Hub.result('pool', won, opts.diff, (performance.now() - g.began) / 1000); setTimeout(async () => { if (G !== g) return; const r = res && (await Promise.race([res, new Promise((k) => setTimeout(() => k(null), 2500))])); if (G !== g) return; UI.over(g.two ? `${g.names[w]} wins` : won ? 'You win' : `${g.names[1]} wins`, how + '.', [[g.n, 'shots'], [Math.round((performance.now() - g.began) / 60000 * 10) / 10 + ' min', 'time'], ...(r && r.gained ? [['+' + r.gained, 'keys']] : [])], start); const b = document.createElement('button'); b.className = 'alt'; b.textContent = 'Menu'; b.onclick = menu; document.querySelector('#over .k-act a').replaceWith(b); }, 1700); }

// ---------- where will the balls go
function predict(ang, sx = white.x, sz = white.z, skip = white) {
  const dx = Math.cos(ang), dz = Math.sin(ang), cue = { x: sx, z: sz };
  let best = Infinity, hit = null;
  for (const b of balls) {
    if (b === skip || !b.on || b.sink) continue;
    const ox = b.x - cue.x, oz = b.z - cue.z, t = ox * dx + oz * dz; if (t <= 0) continue;
    const perp2 = ox * ox + oz * oz - t * t, rr = 4 * R * R; if (perp2 > rr) continue;
    const tt = t - Math.sqrt(rr - perp2); if (tt < best) { best = tt; hit = b; }
  }
  // cushion distance
  let tw = Infinity;
  if (dx) tw = Math.min(tw, ((dx > 0 ? HX : -HX) - Math.sign(dx) * R - cue.x) / dx);
  if (dz) tw = Math.min(tw, ((dz > 0 ? HZ : -HZ) - Math.sign(dz) * R - cue.z) / dz);
  if (!hit || tw < best) return { t: tw, hit: null };
  const gx = cue.x + dx * best, gz = cue.z + dz * best, nx = (hit.x - gx) / (2 * R), nz = (hit.z - gz) / (2 * R);
  const dot = dx * nx + dz * nz, tx = dx - nx * dot, tz = dz - nz * dot, tl = Math.hypot(tx, tz) || 1;
  return { t: best, hit, gx, gz, nx, nz, tx: tx / tl, tz: tz / tl, cut: Math.acos(clamp(dot, -1, 1)) };
}
const pathClear = (x1, z1, x2, z2, skip) => {
  const ex = x2 - x1, ez = z2 - z1, L = Math.hypot(ex, ez) || 1;
  for (const b of balls) {
    if (!b.on || b.sink || skip.includes(b)) continue;
    const t = clamp(((b.x - x1) * ex + (b.z - z1) * ez) / (L * L), 0, 1), px = x1 + ex * t, pz = z1 + ez * t;
    if (Math.hypot(b.x - px, b.z - pz) < 2 * R + 0.002) return false;
  }
  return true;
};


// ---------- the other player
function aiShot() {
  const T = balls.filter(legal); let best = null; for (const t of T) for (const [px, pz, pr] of POCKETS) { const ax = px - t.x, az = pz - t.z, al = Math.hypot(ax, az), ux = ax / al, uz = az / al, gx = t.x - ux * 2 * R, gz = t.z - uz * 2 * R, cx = gx - cue.x, cz = gz - cue.z, cl = Math.hypot(cx, cz), cut = Math.acos(clamp((cx * ux + cz * uz) / cl, -1, 1)); if (cut > 1.3 || !pathClear(cue.x, cue.z, gx, gz, [cue, t]) || !pathClear(t.x, t.z, px, pz, [t, cue])) continue; const sc = cut * 1.6 + cl * 0.6 + al * 0.8 + (pr < 0.06 ? 0.35 * cut : 0); if (!best || sc < best.sc) best = { sc, ang: Math.atan2(cz, cx), pow: clamp(0.22 + (cl + al) * 0.17 / Math.max(0.35, Math.cos(cut)), 0.2, 0.85) }; }
  if (!best) { const t = T.sort((a, b) => Math.hypot(a.x - cue.x, a.z - cue.z) - Math.hypot(b.x - cue.x, b.z - cue.z))[0] || balls.find((b) => b.on && b !== cue); best = { ang: Math.atan2(t.z - cue.z, t.x - cue.x), pow: 0.45 }; } if (!G.broke) best = { ang: Math.atan2(balls[1].z - cue.z + (Math.random() - 0.5) * 0.01, balls[1].x - cue.x), pow: 1 }; return { ang: best.ang + (Math.random() * 2 - 1) * G.ai.err * PI / 180, pow: clamp(best.pow * (1 + (Math.random() * 2 - 1) * G.ai.pow), 0.15, 1) };
}
function aiPlace() {
  // ball in hand: try spots and keep the one with the easiest shot
  let bestSpot = null;
  const gr = G.groups[1];
  for (let k = 0; k < 60; k++) {
    const x = (Math.random() * 2 - 1) * (HX - 0.1), z = (Math.random() * 2 - 1) * (HZ - 0.1);
    if (G.inHand === 'kitchen' && x > -HX / 2) continue;
    if (balls.some((b) => b !== cue && b.on && Math.hypot(b.x - x, b.z - z) < 2.2 * R)) continue;
    const ox = cue.x, oz = cue.z; cue.x = x; cue.z = z;
    const targets = balls.filter((b) => b.on && b !== cue && legal(b));
    let sc = 9;
    for (const t of targets) for (const [px, pz] of POCKETS) {
      const ax = px - t.x, az = pz - t.z, al = Math.hypot(ax, az), gx = t.x - ax / al * 2 * R, gz = t.z - az / al * 2 * R, cx = gx - x, cz = gz - z, cl = Math.hypot(cx, cz);
      const cut = Math.acos(clamp((cx * ax + cz * az) / (cl * al), -1, 1));
      if (cut < 0.6 && pathClear(x, z, gx, gz, [cue, t]) && pathClear(t.x, t.z, px, pz, [t, cue])) sc = Math.min(sc, cut + cl * 0.4 + al * 0.4);
    }
    cue.x = ox; cue.z = oz;
    if (!bestSpot || sc < bestSpot.sc) bestSpot = { x, z, sc };
  }
  if (bestSpot) { cue.x = bestSpot.x; cue.z = bestSpot.z; }
}


// ---------- hands: mouse, touch and keys
const canvas = S.canvas; let drag = null; const free = (x, z) => !balls.some((b) => b !== cue && b.on && !b.sink && Math.hypot(b.x - x, b.z - z) < 2 * R); canvas.addEventListener('pointerdown', (e) => { if (!myTurn() || G.state !== 'aim') return; canvas.setPointerCapture(e.pointerId); const p = S.ground(e.clientX, e.clientY, R); if (G.inHand && Math.hypot(p.x - cue.x, p.z - cue.z) < (TOUCH ? 0.16 : 0.09)) { drag = { m: 'put' }; return; } drag = { m: 'aim', x: e.clientX }; if (G.view === 'top') G.aim = Math.atan2(p.z - cue.z, p.x - cue.x); });
canvas.addEventListener('pointermove', (e) => { if (!drag || !G) return; const p = S.ground(e.clientX, e.clientY, R); if (drag.m === 'put') { let x = clamp(p.x, -HX + R, HX - R), z = clamp(p.z, -HZ + R, HZ - R); if (G.inHand === 'kitchen') x = Math.min(x, -HX * 0.48); if (free(x, z)) { cue.x = x; cue.z = z; } return; } if (G.view === 'top') G.aim = Math.atan2(p.z - cue.z, p.x - cue.x); else { G.aim += (e.clientX - drag.x) * (e.shiftKey ? 0.0006 : 0.0037 * (1 - stat(3) * 0.055)); drag.x = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => (drag = null));
const track = $('track'); let pd = null; track.addEventListener('pointerdown', (e) => { if (!myTurn() || G.state !== 'aim') return; track.setPointerCapture(e.pointerId); pd = { y: e.clientY }; }); track.addEventListener('pointermove', (e) => { if (pd) G.power = clamp((e.clientY - pd.y) / (track.clientHeight * 0.8), 0, 1); }); track.addEventListener('pointerup', () => { if (!pd) return; pd = null; const p = G ? G.power : 0; if (G) G.power = 0; if (p > 0.03 && myTurn() && G.state === 'aim') shoot(p); });
const keys = {}; addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; const k = e.code; if (k === 'Space' && G) e.preventDefault(); if (keys[k]) return; keys[k] = true; if (k === 'KeyV') flip(); if (k === 'Space' && myTurn() && G.state === 'aim') G.charge = { t: 0 }; }); addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'Space' && G && G.charge) { const p = G.power; G.charge = null; G.power = 0; if (myTurn() && G.state === 'aim' && p > 0.03) shoot(p); } }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const sb = $('sball'); function setSpin(x, y) { const l = Math.hypot(x, y); if (l > 0.8) { x *= 0.8 / l; y *= 0.8 / l; } if (G) { G.spinX = x; G.spinY = y; } $('sdot').style.left = 50 + x * 50 + '%'; $('sdot').style.top = 50 - y * 50 + '%'; } let sd = false; const sAt = (e) => { const r = sb.getBoundingClientRect(); setSpin(((e.clientX - r.left) / r.width - 0.5) * 2, -((e.clientY - r.top) / r.height - 0.5) * 2); }; sb.addEventListener('pointerdown', (e) => { sd = true; sb.setPointerCapture(e.pointerId); sAt(e); }); sb.addEventListener('pointermove', (e) => sd && sAt(e)); sb.addEventListener('pointerup', () => (sd = false)); sb.addEventListener('dblclick', () => setSpin(0, 0));
const view = () => UI.set('vw', G && G.view === 'top' ? 'From above' : 'Behind the cue'), flip = () => { if (!G) return; G.view = G.view === 'cue' ? 'top' : 'cue'; LS('pool_view', G.view); view(); }; $('vw').onclick = flip;

// ---------- every picture
const cp = V(0, 2.4, 1.8), cl = V(0, 0, 0), tp = V(0, 0, 0), tl = V(0, 0, 0), qa = new THREE.Quaternion(), ax = V(0, 0, 0); function guides() {
  for (const l of [lAim, lObj, lCue, lBank, ghost, pring]) l.visible = false; if (!G || G.state !== 'aim' || !myTurn()) return; const dx = Math.cos(G.aim), dz = Math.sin(G.aim), p = predict(G.aim), L0 = 0.5 + stat(1) * 0.11; line(lAim, cue.x, cue.z, cue.x + dx * p.t, cue.z + dz * p.t); if (p.hit) {
    ghost.visible = true; ghost.position.set(p.gx, 0.0021, p.gz); const oa = Math.atan2(p.nz, p.nx), q = predict(oa, p.hit.x, p.hit.z, p.hit), L = HAS('p_long') || OWN('line') ? Math.max(0.05, q.t) : Math.min(q.t, (0.1 + 0.34 * Math.cos(p.cut)) * L0); line(lObj, p.hit.x, p.hit.z, p.hit.x + p.nx * L, p.hit.z + p.nz * L); lObj.material.color.setHex(legal(p.hit) ? 0xf4c21f : 0xea5a48); if (p.cut > 0.05) { const L2 = (0.08 + 0.25 * Math.sin(p.cut)) * L0 * (HAS('p_bank') ? 1.8 : 1); line(lCue, p.gx, p.gz, p.gx + p.tx * L2, p.gz + p.tz * L2); }
    if (HAS('p_pocket')) for (const [x, z, r] of POCKETS) { const ex = x - p.hit.x, ez = z - p.hit.z, t = ex * p.nx + ez * p.nz; if (t > 0 && Math.abs(ex * p.nz - ez * p.nx) < r * 0.62 && pathClear(p.hit.x, p.hit.z, x, z, [p.hit, cue])) { pring.visible = true; pring.position.set(x, 0.0705, z); break; } } } else if (HAS('p_bank')) { const x = cue.x + dx * p.t, z = cue.z + dz * p.t, side = Math.abs(Math.abs(x) - (HX - R)) < 0.004, a = Math.atan2(side ? dz : -dz, side ? -dx : dx), q = predict(a, x, z, cue), L = Math.min(q.t, 1.4); line(lBank, x, z, x + Math.cos(a) * L, z + Math.sin(a) * L); }
}
dress(); rack(); for (const b of balls) b.m.position.set(b.x, R, b.z);
S.run((dt, t) => {
  if (G) {
    if (G.state === 'roll') { if (G.strike > 0) G.strike -= dt; const n = 24; for (let i = 0; i < n; i++) step(dt / n); for (const b of balls) if (b.sink) { b.sink = Math.min(1, b.sink + dt * 3.5); b.x += (b.px - b.x) * 0.3; b.z += (b.pz - b.z) * 0.3; b.vx = b.vz = 0; if (b.sink >= 1) b.m.visible = false; } if (!moving() && G.shot.t > 0.2) endShot(); }
    else if (G.state === 'aim') { if (G.charge) { G.charge.t += dt; G.power = 1 - Math.abs(1 - (G.charge.t / (1.1 + stat(3) * 0.06)) % 2); } if (myTurn()) { const v = keys.ShiftLeft || keys.ShiftRight ? 0.05 : 0.45, k = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); G.aim += k * v * dt; } else if (!G.over) { G.think -= dt; if (G.inHand && G.think < 0.6 && !G.placed) { aiPlace(); G.placed = true; } if (!G.plan && G.think < 0.5) G.plan = aiShot(); if (G.plan) { let d = G.plan.ang - G.aim; d = Math.atan2(Math.sin(d), Math.cos(d)); G.aim += d * Math.min(1, dt * 5); G.power = Math.min(G.plan.pow, G.power + dt * 0.9); } if (G.think <= -0.7 && G.plan) { G.aim = G.plan.ang; G.spinX = G.spinY = 0; shoot(G.plan.pow); G.plan = null; G.placed = false; } } }
    for (const b of balls) { if (!b.m.visible) continue; const v = Math.hypot(b.vx, b.vz); if (v > 0) { ax.set(b.vz, 0, -b.vx).normalize(); b.m.quaternion.premultiply(qa.setFromAxisAngle(ax, v * dt / R)); } b.m.position.set(b.x, R - (b.sink ? b.sink * 0.09 : 0), b.z); }
    const aiming = G.state === 'aim' && !G.over, dx = Math.cos(G.aim), dz = Math.sin(G.aim); stick.visible = aiming || G.strike > 0; if (stick.visible) { const k = aiming ? 0.02 + G.power * 0.28 : Math.max(0, G.strike - 0.06) * 3, sx = -dz * G.spinX * R * 0.8, sz = dx * G.spinX * R * 0.8; stick.position.set(cue.x - dx * (R + k) + sx, R + 0.012 + G.spinY * R * 0.5, cue.z - dz * (R + k) + sz); stick.lookAt(cue.x + dx + sx, R - 0.1, cue.z + dz + sz); } guides(); $('pf').style.height = G.power * 100 + '%'; UI.set('pw', G.power > 0.03 ? Math.round(G.power * 100) : 'Pull');
    const tall = S.H > S.W; if (aiming && G.view === 'cue' && !(G.inHand && myTurn() && drag && drag.m === 'put')) { const bx = cue.x - dx * 0.78, bz = cue.z - dz * 0.78, o = Math.max(0, Math.abs(bx) - HX, Math.abs(bz) - HZ); tp.set(bx, (tall ? 0.42 : 0.3) + o * 0.9, bz); tl.set(cue.x + dx * 0.9, tall ? -0.1 : 0.02, cue.z + dz * 0.9); } else if (tall) { tp.set(-0.42, 4.9, 0); tl.set(-0.42, 0, 0); } else { tp.set(0, 2.15, 1.55); tl.set(0, -0.12, 0.02); } const up = tall && !(aiming && G.view === 'cue'), nr = up && cp.y > 3.9 ? cp.y - 0.9 : 0.03; if (Math.abs(cam.near - nr) > 0.01) { cam.near = nr; cam.updateProjectionMatrix(); } const k = 1 - Math.exp(-dt * (G.state === 'roll' ? 2.6 : 6)); cp.lerp(tp, k); cl.lerp(tl, k); cam.position.copy(cp); cam.up.set(tall && !(aiming && G.view === 'cue') ? 1 : 0, tall && !(aiming && G.view === 'cue') ? 0.001 : 1, 0); cam.lookAt(cl);
  } else { if (cam.near !== 0.03) { cam.near = 0.03; cam.updateProjectionMatrix(); } cam.up.set(0, 1, 0); const tall = S.H > S.W, a = 0.9 + Math.sin(t * 0.12) * 0.3; stick.visible = false; guides(); cam.position.set(Math.sin(a - 0.9) * 2.6 - (tall ? 0 : 0.3), tall ? 1.9 : 1.15, tall ? 4.6 : 2.7); cam.lookAt(tall ? 0 : -0.75, tall ? -0.7 : 0.05, 0); cp.copy(cam.position); }
});

// ---------- the start card
function pick() { for (const [id, k] of [['modes', 'mode'], ['foes', 'diff']]) for (const b of $(id).children) b.classList.toggle('on', b.dataset.v === opts[k]); $('foeH').classList.toggle('hidden', opts.mode === 'free'); $('foes').classList.toggle('hidden', opts.mode === 'free'); } for (const [id, k] of [['modes', 'mode'], ['foes', 'diff']]) $(id).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; opts[k] = b.dataset.v; pick(); }; pick(); $('go').onclick = start; $('back').onclick = menu;
addEventListener('ad-store', dress); window.__G = { get G() { return G; }, balls, start, shoot, menu, opts, predict, legal, aiShot, endShot, S, cam, dress, setSpin, moving, get over() { return over; }, flip };
storePics((x, w, h) => { if (x.kind === 'cue') { const g = new THREE.Group(), m = cueModel(x.id), n = m.clone(); m.scale.set(2.6, 2.6, 1); m.rotation.y = PI / 2; m.position.set(0.7, 0.05, 0); n.scale.set(2.6, 2.6, 1); n.rotation.y = PI / 2; n.position.set(1.25, -0.1, 0); g.add(m, n); const o = new THREE.Group(); o.add(g); return photo(o, w, h, { yaw: 0, pitch: 0.2, roll: 0.42, fill: 1.32 }); } if (x.kind === 'board') return photo(table(x.id), w, h, { yaw: -0.5, pitch: 0.5, fill: 0.98 }); if (x.kind === 'ball') { const g = new THREE.Group(); [1, 10, 3, 8, 13, 6].forEach((n, i) => { const m = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ map: ballTex(n, x.id), roughness: 0.15 })); m.position.set(((i % 3) - 1) * 0.062 + (i > 2 ? 0 : 0), i > 2 ? -0.03 : 0.03, i > 2 ? 0.02 : 0); m.rotation.y = -PI / 2 + (i % 3 - 1) * 0.25; g.add(m); }); return photo(g, w, h, { fill: 0.9 }); } if (x.kind === 'room') return 'assets/pool/' + x.id + '.jpg'; return null; });
