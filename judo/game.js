// Judo Clash: grip fighting, balance breaking (kuzushi), real throws, pins, one fight or a cup of four. Original game for AD GAMES.
import { THREE, stage, Bits, UI, Snd, Hub, $, clamp, lerp, PI, std, photo, storePics, blob, Fig, lookData, touch, btn } from '../kit/kit.js';
import { resolveAvatar } from '../js/avatar.js';
import { outfitById } from '../js/catalog.js';
import { judoka, referee, place, PLACES, GI } from './look.js';
const ease = (t) => t * t * (3 - 2 * t), ST = () => window.ADStore, HAS = (k) => !!(ST() && ST().has && ST().has(k)), ON = (k) => (ST() && ST().on ? ST().on(k) : null), OWN = (k) => window.ADOwner && window.ADOwner.has(k), LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

// ---------- belts and opponents
const BELTS = [['White', 0xf3f1ea, 0], ['Yellow', 0xf2cf1d, 2], ['Orange', 0xf08a1c, 5], ['Green', 0x2f9e44, 9], ['Blue', 0x2563c9, 14], ['Brown', 0x7a4a22, 20], ['Black', 0x1b1b1e, 28]], hex = (n) => '#' + n.toString(16).padStart(6, '0'), myWins = () => +(LS('judo_wins') || 0), beltOf = (w) => { let b = BELTS[0]; for (const x of BELTS) if (w >= x[2]) b = x; return b; };
const OPP = { easy: { belt: BELTS[1], name: 'Kenta', club: 'JPN', av: { skin: 'sk_1', hair: 'hr_spiky_black', face: 'f_smile' }, react: 0.18, atk: 0.35, grip: 0.7, counter: 0.12, def: 0.05 }, normal: { belt: BELTS[3], name: 'Rustam', club: 'UZB', av: { skin: 'sk_3', hair: 'hr_buzz_dark', face: 'f_focus' }, react: 0.35, atk: 0.55, grip: 1, counter: 0.3, def: 0.12 }, hard: { belt: BELTS[5], name: 'Davit', club: 'GEO', av: { skin: 'sk_2', hair: 'hr_curly_brown', face: 'f_fierce' }, react: 0.55, atk: 0.75, grip: 1.25, counter: 0.5, def: 0.27 }, expert: { belt: BELTS[6], name: 'Sensei Taro', club: 'JPN', av: { skin: 'sk_3', hair: 'hr_bun_silver', face: 'f_calm' }, react: 0.75, atk: 0.95, grip: 1.5, counter: 0.7, def: 0.37 } }, LEVELS = ['easy', 'normal', 'hard', 'expert'];
// the throws: key, name, works when they lean 'front' or 'back', which store item opens it
const THROWS = { seoi: ['u', 'Seoi nage', 1], uchi: ['i', 'Uchi mata', 1], osoto: ['o', 'Osoto gari', -1], ouchi: ['p', 'Ouchi gari', -1, 'p_ouchi'], tomoe: ['l', 'Tomoe nage', 1, 'p_tomoe'] };

const S = stage({ fov: 42, fovTall: 60, exposure: 0.92, env: 0.36, far: 500 }), { scene, cam } = S; S.light({ range: 8, dir: [-5, 12, 8] }); const bits = new Bits(scene, 420); S.sun.shadow.camera.top = 7; let PL = null, land = '', petT = 0; const cache = {};
function world() { const l = PLACES.includes(ON('land')) ? ON('land') : 'l_dojo'; if (l === land) return; land = l; if (PL) scene.remove(PL.g); PL = cache[l] ||= place(l); scene.add(PL.g); const o = PL.o; scene.background = new THREE.Color(o.bg); scene.fog = o.fog ? new THREE.Fog(o.bg, ...o.fog) : null; S.hemi.intensity = o.hemi; S.sun.intensity = o.sun; S.sun.color.setHex(o.c); S.sun.position.set(...o.dir); S.sun.target.position.set(0, 0, 0); }
const ref = referee(); ref.root.position.set(0, 0, -2.55); ref.root.rotation.y = PI; ref.root.scale.setScalar(0.84); scene.add(ref.root); const shA = blob(0.75, 0.4), shB = blob(0.75, 0.4); shA.position.y = shB.position.y = 0.006; scene.add(shA, shB);

// ---------- fighters
function headOf(av, outfit) { const l = resolveAvatar(av, outfit ? outfitById(outfit) : null); l.acc = l.acc.filter((id) => !/^(h_|bk_|nk_|b_|n_)/.test(id)); if (l.headless) l.headless = false; const f = new Fig({ av, outfit }); return { head: f.head, skin: l.skinColor }; }
function myHead() { const d = lookData(), av = { ...(d.av || {}), hat: 'none', neck: 'none', back: 'none', pet: 'none' }; try { return headOf(av, d.outfit); } catch { return headOf({}, null); } }
const P = {
  stance: { sp: 0.28, hy: 0.86, la: [-0.75, 0.22, -1.1], ra: [-0.55, -0.2, -1.2], ll: [-0.45, 0.6], rl: [0.15, 0.3] },
  walk: { sp: 0.3, hy: 0.85, la: [-0.8, 0.2, -1.0], ra: [-0.6, -0.2, -1.1], ll: [-0.6, 0.7], rl: [0.3, 0.45] },
  grip: { sp: 0.34, hy: 0.84, la: [-1.3, 0.12, -0.55], ra: [-1.2, -0.1, -0.7], ll: [-0.5, 0.65], rl: [0.2, 0.35] },
  pull: { sp: 0.02, hy: 0.8, la: [-0.9, 0.2, -1.6], ra: [-0.8, -0.2, -1.7], ll: [-0.15, 0.55], rl: [0.45, 0.5] },
  push: { sp: 0.5, hy: 0.82, la: [-1.45, 0.1, -0.25], ra: [-1.4, -0.08, -0.3], ll: [-0.7, 0.55], rl: [0.5, 0.2] },
  windup: { sp: 0.55, hy: 0.72, la: [-1.4, 0.2, -0.9], ra: [-1.3, -0.25, -0.9], ll: [-0.8, 1.2], rl: [-0.2, 0.9] },
  seoi: { sp: 1.15, hy: 0.6, la: [-2.4, 0.4, -1.6], ra: [-2.2, -0.5, -1.2], ll: [-1.0, 1.55], rl: [-0.95, 1.5] },
  uchi: { sp: 1.25, hy: 0.82, la: [-1.7, 0.3, -0.9], ra: [-1.6, -0.3, -0.9], ll: [-0.25, 0.25], rl: [1.7, 0.05] },
  osoto: { sp: 0.55, hy: 0.84, la: [-1.5, 0.15, -0.7], ra: [-1.3, -0.25, -1.0], ll: [-0.35, 0.4], rl: [1.05, 0.1] },
  ouchi: { sp: 0.6, hy: 0.78, la: [-1.5, 0.1, -0.5], ra: [-1.45, -0.1, -0.5], ll: [-0.75, 0.9], rl: [-0.95, 0.35] },
  tomoe: { sp: 0.5, hy: 0.2, la: [-1.9, 0.15, -0.9], ra: [-1.9, -0.15, -0.9], ll: [-1.7, 1.5], rl: [-1.9, 0.35] },
  fly: { sp: 0.15, hy: 0.9, la: [-2.6, 0.9, -0.4], ra: [-2.4, -0.9, -0.3], ll: [-0.7, 0.5], rl: [-0.2, 0.9] },
  lay: { sp: 0.0, hy: 0.19, la: [-0.4, 1.1, -0.2], ra: [-0.3, -1.1, -0.25], ll: [-0.25, 0.35], rl: [-0.55, 0.9] },
  side: { sp: 0.1, hy: 0.2, la: [-1.2, 1.2, -0.5], ra: [-0.3, -0.6, -0.4], ll: [-0.6, 0.9], rl: [-0.2, 0.4] },
  pin: { sp: 0.15, hy: 0.42, la: [-1.6, 0.7, -0.6], ra: [-1.4, -0.9, -0.8], ll: [-1.5, 2.1], rl: [0.4, 1.7] },
  stagger: { sp: -0.25, hy: 0.84, la: [-0.4, 0.9, -0.6], ra: [-0.5, -1.0, -0.5], ll: [0.25, 0.3], rl: [-0.45, 0.5] },
  bow: { sp: 0.55, hy: 0.9, la: [-0.1, 0.05, -0.05], ra: [-0.1, -0.05, -0.05], ll: [0, 0.05], rl: [0, 0.05] },
  win: { sp: -0.1, hy: 0.9, la: [-2.9, 0.35, -0.3], ra: [-0.4, -0.3, -0.6], ll: [0, 0.05], rl: [0, 0.05] },
};
function applyPose(f, dt, k = 12) {
  // springs instead of plain easing: limbs overshoot a little and settle, so moves have weight and follow-through
  const p = P[f.pose], J = f.rig.J, c = f.cur, v = f.vel || (f.vel = { sp: 0, hy: 0, la: [0, 0, 0], ra: [0, 0, 0], ll: [0, 0], rl: [0, 0] });
  const K = k * k * 1.15, D = 2 * Math.sqrt(K) * 0.72, h = Math.min(dt, 1 / 30);
  const spr = (x, t, vv) => { const a = (t - x) * K - vv * D; vv += a * h; return [x + vv * h, vv]; };
  if (dt >= 1) { Object.assign(c, JSON.parse(JSON.stringify(p))); }
  else {
    [c.sp, v.sp] = spr(c.sp, p.sp, v.sp); [c.hy, v.hy] = spr(c.hy, p.hy, v.hy);
    for (const n of ['la', 'ra', 'll', 'rl']) for (let i = 0; i < p[n].length; i++) [c[n][i], v[n][i]] = spr(c[n][i], p[n][i], v[n][i]);
  }
  const upright = f.pose === 'stance' || f.pose === 'walk' || f.pose === 'grip' || f.pose === 'pull' || f.pose === 'push';
  // footwork: a judo shuffle (tsugi-ashi), lead foot then trail foot, with a little knee lift
  f.step = (f.step || 0) + dt * (f.pose === 'walk' ? 9 : 0);
  const st = f.pose === 'walk' ? Math.sin(f.step) : 0, lift = Math.max(0, st), lift2 = Math.max(0, -st);
  // breathing and weight shifting from foot to foot while standing
  const idle = upright ? 1 : 0, sway = Math.sin(f.t * 1.3 + f.side) * 0.035 * idle, br = f.breath * 0.025 * idle;
  J.spine.rotation.x = c.sp + br + (upright ? Math.max(-0.12, Math.min(0.12, f.lean * 0.18)) : 0);
  J.spine.rotation.z = sway + (upright ? -f.lean * 0.05 : 0);
  J.spine.rotation.y = upright ? Math.sin(f.t * 0.9 + f.side * 2) * 0.05 : 0;
  J.lSh.rotation.set(c.la[0] + f.breath * 0.04, 0, c.la[1] - br); J.lEl.rotation.x = c.la[2] + (f.gripping ? Math.sin(f.t * 7) * 0.05 : 0);
  J.rSh.rotation.set(c.ra[0] - f.breath * 0.04, 0, c.ra[1] + br); J.rEl.rotation.x = c.ra[2] - (f.gripping ? Math.sin(f.t * 7 + 1) * 0.05 : 0);
  J.lHip.rotation.x = c.ll[0] + st * 0.28; J.lKn.rotation.x = c.ll[1] + lift * 0.55;
  J.rHip.rotation.x = c.rl[0] - st * 0.28; J.rKn.rotation.x = c.rl[1] + lift2 * 0.55;
  J.lHip.rotation.z = sway * 0.6; J.rHip.rotation.z = sway * 0.6;
  // eyes on the opponent: the head counters the spine so it keeps looking forward
  J.neck.rotation.x = -c.sp * 0.55 - br * 0.5; J.neck.rotation.z = -sway * 0.8;
  f.bounce = upright ? (Math.abs(st) * 0.018 + f.breath * 0.006) : 0;
}
function newFighter(side, rig, name) { return { rig, side, name, x: side * 1.6, face: -side, lean: 0, grip: 0, gripping: false, stun: 0, lastAtk: 0, waza: 0, shido: 0, pose: 'stance', t: 0, breath: 0, cur: JSON.parse(JSON.stringify(P.stance)), pitch: 0, turn: 0, y: null, input: 0 }; }
const mySuit = () => { const h = myHead(); return judoka({ gi: ON('gi') || 'g_white', belt: beltOf(myWins())[1], skin: h.skin, head: h.head, name: Hub.name() === 'YOU' ? 'You' : Hub.name(), club: 'AD', tag: 0x2a5cb8 }); }, botSuit = (d) => { const o = OPP[d], h = headOf(o.av, null), g = ON('gi') || 'g_white'; return judoka({ gi: g === 'g_blue' ? 'g_white' : 'g_blue', belt: o.belt[1], skin: h.skin, head: h.head, name: o.name.replace('Sensei ', ''), club: o.club, tag: 0xb23530 }); };

// ---------- keys, mouse and touch
const keys = {}, pressed = {}; addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; const k = e.key.toLowerCase(); if (!keys[k] && !e.repeat) pressed[k] = true; keys[k] = true; if (/^arrow/.test(k)) e.preventDefault(); }); addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false)); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const tap = (k) => { const v = pressed[k]; pressed[k] = false; return v; }; for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[k] = true; pressed[k] = true; b.classList.add('dn'); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => { keys[k] = false; b.classList.remove('dn'); }); }

// ---------- the match
let A, B, M = null, shake = 0; const opts = { diff: LEVELS.includes(LS('judo_diff')) ? LS('judo_diff') : 'normal', cup: false }; let cup = null;
const call = (t, ms = 1100, big = false) => { const c = $('call'); c.textContent = t; c.classList.toggle('big', big); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); clearTimeout(c.t); c.t = setTimeout(() => c.classList.remove('on'), ms); }, tip = (t) => { if ($('tip').textContent !== t) $('tip').textContent = t; }, marks = (n) => Array.from({ length: n }, (_, i) => `<i class="${n >= 3 && i === 2 ? 'red' : ''}"></i>`).join('');
function board() { UI.set('wA', A.waza); UI.set('wB', B.waza); $('sA').innerHTML = marks(A.shido); $('sB').innerHTML = marks(B.shido); }
function clock() { const s = Math.max(0, Math.ceil(M.clock)); UI.set('clock', M.golden ? 'Golden score' : `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`); $('clock').classList.toggle('g', M.golden); }
function dress() { if (A) scene.remove(A.rig.body, B.rig.body); A = newFighter(-1, mySuit(), Hub.name() === 'YOU' ? 'You' : Hub.name()); B = newFighter(1, botSuit(opts.diff), OPP[opts.diff].name); scene.add(A.rig.body, B.rig.body); for (const f of [A, B]) { applyPose(f, 1, 1); f.rig.body.position.set(f.x, 0.86, 0); f.rig.body.rotation.set(0, f.face > 0 ? PI / 2 : -PI / 2, 0); } }
function start() {
  dress(); const o = OPP[opts.diff], mb = beltOf(myWins()); B.ai = { ...o, think: 0, plan: 'close', hold: 0 }; M = { clock: cup ? 120 : 180, golden: false, phase: 'bow', t: 0, pt: 0, slow: 1, over: false, began: performance.now(), cam: new THREE.Vector3(0, 1.9, 7.4), side: 1 }; A.pose = B.pose = 'bow'; UI.set('nmA', A.name); UI.set('nmB', B.name); $('beltA').style.background = hex(mb[1]); $('beltB').style.background = hex(o.belt[1]); document.body.classList.add('play'); $('menu').classList.add('hidden'); board(); tip(''); lights(); UI.set('round', cup ? `Cup, fight ${cup.n + 1} of 4` : ''); LS('judo_diff', opts.diff);
}
function lights() { for (const b of document.querySelectorAll('.th')) { const q = THROWS[b.dataset.t]; b.style.display = q[3] && !HAS(q[3]) ? 'none' : ''; } }
function resetPositions() { for (const f of [A, B]) { f.x = f.side * 1.4; f.lean = 0; f.grip = 0; f.gripping = false; f.stun = 0; f.pitch = 0; f.turn = 0; f.y = null; f.pose = 'stance'; f.lastAtk = M.t; } }
const setPhase = (p) => { M.phase = p; M.pt = 0; }, dirTo = (f, o) => Math.sign(o.x - f.x) || f.face;
const chance = (att, def, kind) => { const fw = THROWS[kind][2] > 0, m = fw ? Math.max(0, def.lean) : Math.max(0, -def.lean); let p = 0.08 + m * 0.72 + att.grip * 0.25 - (def.ai ? def.ai.def : 0.08) - (fw && def.lean < -0.2 ? 0.3 : 0) - (!fw && def.lean > 0.2 ? 0.3 : 0); if (kind === 'uchi') p -= 0.06; if (kind === 'ouchi') p += 0.05; if (kind === 'tomoe') p += def.lean > 0.55 ? 0.12 : -0.18; return clamp(p, 0.04, 0.95); };
function attempt(att, kind) {
  const def = att === A ? B : A, d = dirTo(att, def); if (att === A && OWN('grip')) att.grip = 1; if (THROWS[kind][3] && att === A && !HAS(THROWS[kind][3])) return; if (Math.abs(def.x - att.x) > 1.4 || att.grip < 0.25 || att.stun > 0) { if (att === A) tip(att.grip < 0.25 ? 'First take a grip' : 'Get closer'); return; }
  const p = chance(att, def, kind), r = Math.random(); let res = r < p * ({ uchi: 0.62, tomoe: 0.7, ouchi: 0.34 }[kind] || 0.5) ? 'ippon' : r < p ? 'waza' : 'fail'; if (att === A && OWN('ippon')) res = 'ippon'; if (att === B && OWN('wall')) res = 'fail'; att.lastAtk = M.t; def.lastAtk = Math.max(def.lastAtk, M.t - 8); M.throw = { att, def, kind, res, p, d, t: 0, x0: def.x, ax: att.x, counter: false, cWin: att === B && HAS('p_counter') ? 0.5 : 0.32 }; att.pose = 'windup'; setPhase('windup'); if (att === B) { $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); }
}
function score(f, kind) { const o = f === A ? B : A; if (kind === 'ippon' || (f.waza >= 1 && kind === 'waza')) { if (kind === 'waza') f.waza = 2; board(); return finish(f, kind === 'ippon' ? 'Ippon' : 'Two waza-ari, ippon'); } f.waza++; board(); call('Waza-ari', 1300); ref.show('waza', 1.8, f === A ? -1 : 1); Snd.play('cheer', { p: 0.6 }); M.joy = 1; if (M.golden) return finish(f, 'Waza-ari in golden score'); return false; }
function shido(f, why) { f.shido++; board(); call('Shido', 1000); ref.show('shido'); tip(`${f === A ? 'You' : f.name}: ${why}`); Snd.play('whistle'); if (f.shido >= 3) finish(f === A ? B : A, 'Three shido'); }
function finish(w, how) { if (M.over) return true; M.over = true; setPhase('end'); M.winner = w; M.how = how; if (/ppon/.test(how)) { call('Ippon!', 2400, true); ref.show('ippon', 3); Snd.play('cheer', { p: 1.6 }); M.joy = 2.5; } const m = M; setTimeout(() => M === m && endScreen(), 2500); return true; }
async function endScreen() {
  const m = M, won = m.winner === A, secs = (performance.now() - m.began) / 1000, before = beltOf(myWins()); A.pose = won ? 'win' : 'bow'; B.pose = won ? 'bow' : 'win'; A.pitch = B.pitch = A.turn = B.turn = 0; A.y = B.y = null; if (Math.abs(A.x - B.x) < 1.1) { A.x -= 0.4; B.x += 0.4; } ref.show('waza', 4, won ? -1 : 1); if (won) { LS('judo_wins', myWins() + 1); Snd.play('win'); } else Snd.play('lose'); const after = beltOf(myWins()), nb = won && before !== after, nx = BELTS.find((x) => x[2] > myWins());
  const res = Hub.result('judo', won, opts.diff, secs); setTimeout(async () => { if (M !== m) return; const r = await Promise.race([res, new Promise((k) => setTimeout(() => k(null), 2500))]); if (M !== m) return; const rows = [[after[0], 'your belt'], [nx ? nx[2] - myWins() : 'Top', nx ? `more to ${nx[0].toLowerCase()}` : 'black belt'], ...(r && r.gained ? [['+' + r.gained, 'keys']] : [])]; let t = won ? (nb ? `${after[0]} belt!` : 'You win') : `${m.winner.name} wins`, line = m.how + (won ? '.' : '. Bow, and try again.'), next = start, label = 'Fight again';
    if (cup) { if (won) { cup.n++; if (cup.n >= 4) { t = 'You won the cup'; line = 'Four fights, four wins. The golden cup is yours.'; LS('judo_cups', +(LS('judo_cups') || 0) + 1); cup = null; ST() && ST().celebrate(); next = () => { cup = { n: 0 }; opts.diff = 'easy'; start(); }; label = 'New cup'; } else { opts.diff = LEVELS[cup.n]; label = `Next: ${OPP[opts.diff].name}`; } } else { cup = null; line += ' The cup is over.'; label = 'Try the cup again'; next = () => { cup = { n: 0 }; opts.diff = 'easy'; start(); }; } }
    UI.over(t, line, rows, next); $('again').textContent = label; const b = document.createElement('button'); b.className = 'alt'; b.textContent = 'Dojo'; b.onclick = menu; document.querySelector('#over .k-act a').replaceWith(b); }, 900);
}
function menu() { $('over').classList.add('hidden'); M = null; cup = null; document.body.classList.remove('play'); $('menu').classList.remove('hidden'); $('pin').classList.add('hidden'); opts.diff = LEVELS.includes(LS('judo_diff')) ? LS('judo_diff') : 'normal'; tip(''); card(); dress(); }

// ---------- the opponent
function ai(f, o, dt) {
  if (OWN('freeze')) { f.input = 0; return; } const a = f.ai; a.think -= dt; f.input = a.move || 0; const dx = o.x - f.x, dist = Math.abs(dx), d = Math.sign(dx); if (Math.abs(f.lean) > 0.25 && a.resist) f.input = f.lean > 0 ? -d : d; if (o.gripping && f.grip < 0.6 && Math.random() < a.react * dt * 1.6) { o.grip -= 0.5; if (o.grip <= 0) { o.grip = 0; o.gripping = false; } Snd.play('bump'); } if (a.think > 0) return; a.think = 0.18 + Math.random() * 0.25; a.resist = Math.random() < a.react; a.move = 0; if (dist > 1.2) { a.move = d; return; } if (!f.gripping) { f.gripping = true; Snd.play('bump'); return; }
  if (a.hold <= 0) { a.plan = Math.random() < 0.5 ? 'pull' : 'push'; a.hold = 0.6 + Math.random() * 1.2; } a.hold -= a.think; a.move = a.plan === 'pull' ? -d : d; const fwd = o.lean > 0.42, back = o.lean < -0.42; if (f.grip > 0.55 && (fwd || back) && Math.random() < a.atk * 0.3) attempt(f, fwd ? (o.lean > 0.65 && Math.random() < 0.35 ? 'tomoe' : Math.random() < 0.5 ? 'seoi' : 'uchi') : Math.random() < 0.4 ? 'ouchi' : 'osoto'); else if (f.grip > 0.6 && M.t - f.lastAtk > 15 && Math.random() < 0.25) attempt(f, ['seoi', 'uchi', 'osoto'][(Math.random() * 3) | 0]);
}

// ---------- fighting on the feet
function fight(dt) {
  M.clock -= dt; if (M.clock <= 0 && !M.golden) { if (A.waza !== B.waza) return finish(A.waza > B.waza ? A : B, 'Time, by waza-ari'); M.golden = true; call('Golden score', 1500); Snd.play('whistle'); } if (M.golden) M.clock = 0;
  A.input = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0); if (tap('j')) { if (Math.abs(B.x - A.x) < 1.28) { if (!A.gripping) { A.gripping = true; Snd.play('bump'); } } else tip('Get closer to grip'); } if (tap('k') && B.gripping) { B.grip -= 0.55; if (B.grip <= 0) { B.grip = 0; B.gripping = false; tip('Grip broken'); } Snd.play('bump'); } for (const t in THROWS) if (tap(THROWS[t][0])) { attempt(A, t); break; } if (M.phase !== 'fight') return; ai(B, A, dt); if (M.phase !== 'fight') return;
  for (const [f, o] of [[A, B], [B, A]]) {
    const d = dirTo(f, o), dist = Math.abs(o.x - f.x); f.face = d; if (f.gripping && dist > 1.55) { f.gripping = false; f.grip = 0; } if (f.gripping) f.grip = Math.min(1, f.grip + dt * 0.55 * (f.ai ? f.ai.grip : HAS('p_grip') ? 1.4 : 1)); if (f.stun > 0) { f.stun -= dt; f.input = 0; } const mv = f.input * d;
    if (f.gripping && mv !== 0) { const power = 0.95 * (0.35 + f.grip) * (o === A && HAS('p_balance') ? 0.7 : 1); o.lean += (mv < 0 ? 1 : -1) * power * dt; f.x += f.input * 0.75 * dt; o.x += f.input * 0.72 * dt; f.pose = mv < 0 ? 'pull' : 'push'; } else { f.x += f.input * 1.7 * dt; f.pose = f.stun > 0 ? 'stagger' : f.gripping ? 'grip' : f.input ? 'walk' : 'stance'; } if (f.input && Math.sign(f.lean) === -mv) f.lean -= Math.sign(f.lean) * 1.4 * dt; f.lean -= f.lean * 1.1 * dt; f.lean = clamp(f.lean, -1, 1);
  }
  const gap = B.x - A.x, mg = 0.98; if (Math.abs(gap) < mg) { const q = (mg - Math.abs(gap)) / 2 * Math.sign(gap || 1); A.x -= q; B.x += q; } for (const f of [A, B]) if (Math.abs(f.x) > 4.05) { setPhase('matte'); call('Matte', 900); ref.show('matte'); shido(f, 'stepped off the mat'); return; } for (const f of [A, B]) if (M.t - f.lastAtk > 25) { f.lastAtk = M.t; shido(f, 'no attacks'); }
  tip(!A.gripping ? (Math.abs(B.x - A.x) < 1.28 ? 'Take a grip' : '') : B.lean >= 0.3 ? 'They lean to you: throw them forward' : B.lean <= -0.3 ? 'They lean back: reap the leg' : 'Walk away to pull, walk in to push');
}
function throwUpdate(dt) {
  const T = M.throw, { att, def, d } = T; T.t += dt; if (M.phase === 'windup') {
    if (def === A && tap('k')) T.counter = true; if (def === B && !T.ai && T.t > 0.08) { T.ai = true; if (Math.random() < def.ai.counter * (1 - T.p * 0.6)) T.counter = true; }
    if (T.t >= T.cWin) { if (T.counter && Math.random() < 0.85 - T.p * 0.5) { call('Counter!', 900); Snd.play('power'); M.throw = { att: def, def: att, kind: 'osoto', res: Math.random() < 0.3 ? 'ippon' : 'waza', p: 0.6, d: -d, t: 0, x0: att.x, ax: def.x }; def.pose = 'windup'; return setPhase('throw'); } att.pose = T.kind; setPhase('throw'); T.t = 0; Snd.play('swing'); if (T.res !== 'fail') call(THROWS[T.kind][1], 1300); if (T.res === 'ippon') M.slow = 0.35; } return; }
  const low = T.kind === 'osoto' || T.kind === 'ouchi', dur = T.res === 'fail' ? 0.7 : low ? 0.95 : T.kind === 'tomoe' ? 1.25 : 1.15, u = clamp(T.t / dur, 0, 1), e = ease(u); if (!T.landed) att.pose = T.kind; att.face = d; if (!low && T.kind !== 'tomoe' && T.res !== 'fail') att.turn = PI * ease(clamp(u * 3.2, 0, 1)); if (T.kind === 'tomoe') { const q = ease(clamp(u * 2.6, 0, 1)); att.y = lerp(0.82, 0.24, q); att.pitch = -1.45 * q; }
  if (T.res === 'fail') { def.pose = 'stagger'; if (u >= 1) { att.turn = 0; att.pitch = 0; att.y = null; att.stun = 0.7; att.lean = 0.6; def.lean = 0; setPhase('fight'); M.slow = 1; att.pose = 'stance'; tip(def === A ? 'You blocked it' : 'They kept their balance. Move them first'); } return; }
  def.pose = u < 0.75 ? 'fly' : T.res === 'ippon' ? 'lay' : 'side'; def.face = -d; const full = T.res === 'ippon' ? 1 : 0.86; if (low) { def.pitch = -PI / 2 * full * e; def.x = T.x0 + d * (T.kind === 'ouchi' ? 0.4 : 0.55) * e; def.y = lerp(0.86, 0.19, e) + Math.sin(u * PI) * (T.kind === 'ouchi' ? 0.1 : 0.25); if (T.kind === 'ouchi') { att.x = T.ax + d * 0.35 * e; att.pitch = 0.25 * e; } } else if (T.kind === 'tomoe') { def.pitch = PI * 1.5 * full * e; def.x = lerp(T.x0, T.ax - d * 1.75, e); def.y = lerp(0.86, 0.19, e) + Math.sin(u * PI) * 1.35; } else { def.pitch = PI * 1.5 * full * e; def.x = lerp(T.x0, T.ax - d * 1.22, e); def.y = lerp(0.86, 0.19, e) + Math.sin(u * PI) * (T.kind === 'uchi' ? 1.15 : 0.85); }
  if (u >= 1 && !T.landed) { T.landed = true; Snd.play('knock'); Snd.noise(0.28, { f: 700, to: 160, type: 'lowpass', vol: 0.8 }); slam(def.x, T.res === 'ippon'); shake = T.res === 'ippon' ? 0.4 : 0.25; M.slow = 1; att.pose = 'grip'; if (T.kind === 'tomoe' || T.kind === 'ouchi') { att.pitch = 0; att.y = null; att.turn = T.kind === 'tomoe' ? PI : 0; } if (T.res === 'ippon') { def.pose = 'lay'; score(att, 'ippon'); return; } if (score(att, 'waza')) return; setPhase('ground'); M.ground = { att, def, win: 1.6, pinning: false, time: 0, esc: 0 }; if (att === A) tip('Quick, press the grip button to pin'); }
}
const SLAM = { e_dust: [0xf0e6cc, 0xd9c9a0], e_petal: [0xf2b2c2, 0xffffff, 0xd9728c], e_water: [0x5fb6dc, 0xd8f0fa], e_leaf: [0x5d9e42, 0xd08a3c, 0xc8553a], e_bolt: [0xf4c21f, 0xfff0b8], e_gold: [0xf0b323, 0xf7d873, 0xd9951a] }; function slam(x, big) { const c = SLAM[(M.throw.att === A && ON('slam')) || 'e_dust'] || SLAM.e_dust, n = big ? 90 : 46; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, p = bits.add(x + Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5, { c, size: 0.11, v: 0, up: 3.2, life: 0.8, drag: 1.4 }), v = 1.6 + Math.random() * (big ? 4 : 2.4); p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; } }
function groundUpdate(dt) {
  const G = M.ground, { att, def } = G;
  def.pose = 'side'; def.y = 0.2;
  if (!G.pinning) {
    G.win -= dt;
    const want = att === A ? tap('j') : (Math.random() < att.ai.atk * dt * 3);
    if (want) { G.pinning = true; (call('Osaekomi', 1000), ref.show('osae', 2)); Snd.play('whistle'); $('pin').classList.remove('hidden'); att.pose = 'pin'; att.x = def.x - dirTo(def, att) * -0.05; att.face = -dirTo(att, def); }
    else if (G.win <= 0) { (call('Matte', 900), ref.show('matte')); setPhase('matte'); }
    return;
  }
  G.time += dt; att.pose = 'pin'; att.pitch = 0.35; att.y = 0.5; att.x = def.x + (att.side < def.side ? -0.32 : 0.32);
  // escape mashing
  if (def === A && tap('k')) G.esc += 0.075;
  if (att === A && tap('j')) G.esc -= 0.04;
  if (def === B) G.esc += dt * def.ai.react * 0.45 * (HAS('p_pin') ? 0.55 : 1);
  if (att === B) G.esc -= dt * 0.06 * att.ai.grip;
  G.esc = clamp(G.esc - dt * 0.03, 0, 1);
  $('pinT').style.width = (G.time / 20 * 100) + '%'; $('pinE').style.width = (G.esc * 100) + '%';
  $('pinL').textContent = `Osaekomi, ${Math.floor(G.time)} s`;
  $('pinH').textContent = def === A ? (touch ? 'Tap Block fast to escape' : 'Press K fast to escape') : touch ? 'Tap Grip fast to hold' : 'Press J fast to hold';
  if (G.time >= 10 && !G.ten) { G.ten = true; if (score(att, 'waza')) return pinOff(); }
  if (G.time >= 20) { pinOff(); return score(att, 'ippon'); }
  if (G.esc >= 1) { pinOff(); call('Toketa', 900); setPhase('matte'); }
}
const pinOff = () => $('pin').classList.add('hidden');

// ---------- every picture
function sm(f, dt) {
  f.t += dt; f.breath = Math.sin(f.t * 2.2); applyPose(f, dt, M && M.phase === 'throw' ? 18 : 10); const b = f.rig.body, yaw = (f.face > 0 ? PI / 2 : -PI / 2) + f.turn, lp = f.y == null ? f.lean * 0.24 : 0, ty = f.y == null ? f.cur.hy : f.y, s = 1 - Math.exp(-dt * (M && M.phase === 'throw' ? 30 : 16)); if (f.sy == null) { f.sy = ty; f.sx = f.x; f.syaw = yaw; f.spit = f.pitch + lp; } f.sx += (f.x - f.sx) * s; f.sy += (ty - f.sy) * s; f.spit += (f.pitch + lp - f.spit) * s; let dy = yaw - f.syaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); f.syaw += dy * s; b.position.set(f.sx, f.sy + (f.bounce || 0), 0); b.rotation.set(f.spit, f.syaw, 0); if (!M || ['matte', 'hajime', 'bow', 'end'].includes(M.phase)) { if (!M || M.phase !== 'end' || f.y == null) f.pitch = lerp(f.pitch, 0, Math.min(1, dt * 8)); if (M && (M.phase === 'matte' || M.phase === 'hajime')) f.y = null; }
}
const bar = (e, v) => { e.style.width = Math.abs(v) * 50 + '%'; e.style.left = v >= 0 ? '50%' : 50 - Math.abs(v) * 50 + '%'; e.style.background = Math.abs(v) > 0.35 ? (e.id === 'leanA' ? '#ea5a48' : '#58c322') : '#8a93a3'; }, tgt = new THREE.Vector3(); let joy = 0;
world(); dress();
S.run((dt0, t) => {
  let dt = dt0; if (M) {
    dt *= M.slow; M.t += dt; M.pt += dt; if (M.phase === 'bow') { if (M.pt > 1.3) { resetPositions(); setPhase('hajime'); call('Hajime!', 900); ref.show('hajime', 0.9); Snd.play('whistle'); } } else if (M.phase === 'hajime') { if (M.pt > 0.8) setPhase('fight'); } else if (M.phase === 'fight') fight(dt); else if (M.phase === 'windup' || M.phase === 'throw') throwUpdate(dt); else if (M.phase === 'ground') groundUpdate(dt); else if (M.phase === 'matte' && M.pt > 1.3 && !M.over) { resetPositions(); setPhase('hajime'); call('Hajime!', 700); ref.show('hajime', 0.7); }
    if (M && M.phase !== 'fight') { for (const k in THROWS) pressed[THROWS[k][0]] = false; if (M.phase !== 'ground') pressed.j = false; if (M.phase !== 'windup' && M.phase !== 'ground') pressed.k = false; }
    if (M) { clock(); $('gripA').style.width = A.grip * 100 + '%'; bar($('leanB'), B.lean); bar($('leanA'), A.lean); const ok = M.phase === 'fight' && A.gripping && A.grip >= 0.25; for (const b of document.querySelectorAll('.th')) b.classList.toggle('go', ok && B.lean * THROWS[b.dataset.t][2] > (b.dataset.t === 'tomoe' ? 0.55 : 0.32)); $('bJ').classList.toggle('go', (M.phase === 'fight' && !A.gripping && Math.abs(B.x - A.x) < 1.28) || (M.phase === 'ground' && M.ground.att === A)); $('bK').classList.toggle('go', (M.phase === 'windup' && M.throw.def === A) || (M.phase === 'ground' && M.ground.pinning && M.ground.def === A)); if (M.joy) { M.joy = Math.max(0, M.joy - dt0); } }
  } else { A.pose = B.pose = 'stance'; }
  sm(A, dt); sm(B, dt); ref.step(dt0); { const rx = M ? clamp((A.sx + B.sx) / 2 + 2.1, -3.4, 3.4) : 0.9, q = rx - ref.root.position.x; ref.root.position.x += clamp(q, -dt0 * 1.6, dt0 * 1.6); if (Math.abs(q) > 0.25 && !(ref.st > 0)) ref.update(dt0, 1.8); ref.root.rotation.y = PI + clamp(((A.sx + B.sx) / 2 - ref.root.position.x) * 0.24, -0.6, 0.6); } joy += ((M && M.joy ? 1 : 0) - joy) * Math.min(1, dt0 * 6); PL.c.step(t, joy); shA.position.set(A.sx, 0.006, 0); shB.position.set(B.sx, 0.006, 0); for (const [s, f] of [[shA, A], [shB, B]]) s.material.opacity = 0.42 - Math.min(0.3, Math.max(0, f.sy - 0.9) * 0.3); bits.update(dt);
  if (PL.o.petals && (petT -= dt0) < 0) { petT = 0.09; const p = bits.add(-9 + Math.random() * 18, 5 + Math.random() * 2, -4 + Math.random() * 6, { c: [0xf2b2c2, 0xffffff], size: 0.07, v: 0.4, up: 0, g: 0.5, life: 5, floor: 0 }); p.vx = 0.5; p.vy = -0.5; }
  const tall = S.H > S.W; if (M) { const mid = (A.sx + B.sx) / 2, sp = Math.abs(A.sx - B.sx), k = tall ? 1.5 : 1; if (M.phase === 'throw' && M.slow < 1) tgt.set(mid + 1.4, 1.35, 3.9 * k); else if (M.phase === 'ground') tgt.set(mid, 2.5, 5.2 * k); else if (M.phase === 'end') tgt.set(mid + (tall ? 0 : 0.5), 1.8, 5.6 * k); else tgt.set(mid * 0.85, 1.9, (5.0 + sp * 0.5) * k); M.cam.lerp(tgt, Math.min(1, dt * 3 / Math.max(M.slow, 0.3))); cam.position.copy(M.cam); if (shake > 0) { shake -= dt0; cam.position.x += (Math.random() - 0.5) * shake * 0.4; cam.position.y += (Math.random() - 0.5) * shake * 0.4; } cam.lookAt(mid, tall ? 0.6 : 1.1, 0); } else { const q = tall ? 0 : -2.5; cam.position.set(q * 0.2 + Math.sin(t * 0.22) * 1.1, tall ? 3 : 2.3, tall ? 11.5 : 7.6); cam.lookAt(q, tall ? -0.9 : 1.15, 0); }
});

// ---------- the start card
function card() { const w = myWins(), b = beltOf(w), nx = BELTS.find((x) => x[2] > w), c = +(LS('judo_cups') || 0); $('belts').innerHTML = BELTS.map((x) => `<i class="${w >= x[2] ? '' : 'no'}${x === b ? ' me' : ''}" style="background:${hex(x[1])}"></i>`).join(''); $('rec').textContent = `${b[0]} belt. ${nx ? `${nx[2] - w} more ${nx[2] - w > 1 ? 'wins' : 'win'} to ${nx[0].toLowerCase()}.` : 'You are a master.'}${c ? ` Cups won: ${c}.` : ''}`; for (const x of $('foes').children) x.classList.toggle('on', x.dataset.v === opts.diff); }
$('foes').innerHTML = LEVELS.map((k) => `<button data-v="${k}"><i style="background:${hex(OPP[k].belt[1])}"></i><b>${OPP[k].name}</b><small>${OPP[k].belt[0]} belt</small></button>`).join(''); $('foes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; opts.diff = b.dataset.v; LS('judo_diff', opts.diff); card(); dress(); }; $('go').onclick = () => { cup = null; start(); }; $('cup').onclick = () => { cup = { n: 0 }; opts.diff = 'easy'; const d = LS('judo_diff'); start(); LS('judo_diff', d || 'normal'); }; $('back').onclick = menu; card();
addEventListener('ad-store', () => { world(); if (!M) dress(); lights(); }); addEventListener('ad-owner-once', (e) => { if (e.detail === 'win' && M && !M.over) score(A, 'ippon'); }); window.__G = { get A() { return A; }, get B() { return B; }, get M() { return M; }, start, menu, attempt, opts, keys, pressed, world, dress, THROWS, chance, S, cam, get cup() { return cup; }, ref, finish, score, resetPositions, setPhase };
storePics((x, w, h) => { if (x.kind === 'gi') { const q = myHead(), j = judoka({ gi: x.id, belt: beltOf(myWins())[1], skin: q.skin, head: q.head, name: 'AD', tag: 0x2a5cb8 }), J = j.J; J.lSh.rotation.set(-0.25, 0, 0.12); J.rSh.rotation.set(-0.25, 0, -0.12); J.lEl.rotation.x = J.rEl.rotation.x = -0.35; return photo(j.body, w, h, { yaw: 0.45, pitch: 0.08, fill: 0.9 }); } if (x.kind === 'land') return 'assets/judo/' + x.id + '.jpg'; if (x.kind === 'slam') { const g = new THREE.Group(), c = SLAM[x.id]; for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.25 * Math.sqrt(i), q = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), std({ color: c[i % c.length], roughness: 0.7 })); q.position.set(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.8, 0); q.rotation.set(i, i * 2, 0); q.scale.setScalar(0.7 + (i % 3) * 0.2); g.add(q); } return photo(g, w, h, { fill: 0.84 }); } return null; });
