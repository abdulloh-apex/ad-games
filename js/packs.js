// AD GAMES · animation packs: how you stand, walk, run, jump and fall. All of them are our own moves, made here in code.
// pose(c, h): c = the character, h = helpers. Offsets go on top of the normal walk and are taken off again the next frame.
import * as THREE from 'three';
const S = Math.sin, C = Math.cos, PI = Math.PI, A = Math.abs, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// id, name, price in keys, colour, words, small picture pose [lean, arm R, arm L, leg R, leg L, up]
export const PACKS = [
  ['tiptoe', 'Tiptoe', 200, '#8fb7d9', 'Shh. Tiny quiet steps, shoulders up, hands ready', [0.12, 1.1, 1.1, 0.3, -0.1, -3]],
  ['penguin', 'Penguin Waddle', 250, '#5a7bb0', 'Side to side with stiff little wings', [0, 0.9, -0.9, 0.18, -0.18, 0]],
  ['parade', 'Parade March', 250, '#c65a4a', 'High knees and straight arms, one two, one two', [0, 1.3, -0.5, 1.3, 0, 0]],
  ['toocool', 'Too Cool', 300, '#d9a93a', 'Hands in the pockets, leaning back, no hurry at all', [-0.16, 0.25, -0.25, 0.3, -0.25, 0]],
  ['dizzy', 'Dizzy Stars', 300, '#e3c04a', 'You see stars, and everybody else sees them too', [0.2, 0.9, -0.5, 0.35, -0.3, 0]],
  ['beat', 'Beat Drop', 350, '#b45ad0', 'Your head and shoulders never leave the music', [0.08, 1.9, 0.6, 0.35, -0.2, -2]],
  ['boots', 'Dusty Boots', 350, '#a8703f', 'Thumbs in the belt and a slow wide walk', [-0.05, 0.4, -0.4, 0.5, -0.5, 0]],
  ['crab', 'Crab Walk', 400, '#e0683c', 'Always sideways, claws in the air', [0, 2.5, -2.5, 0.8, -0.8, 5]],
  ['ape', 'Big Ape', 450, '#7a6a58', 'Low on your knuckles, heavy on your feet', [0.75, 0.2, 0.05, 0.5, -0.35, 6]],
  ['puppet', 'Puppet Strings', 500, '#c08a5a', 'Somebody up there is pulling your arms and knees', [0.05, 2.2, -1.2, 0.8, -0.1, 0]],
  ['speed', 'Speed Rush', 550, '#e8b52e', 'Chest down, arms far behind you, feet like a storm', [0.7, -1.2, -1.2, 1, -0.9, 3]],
  ['samurai', 'Quiet Blade', 600, '#b03a3a', 'A low steady walk with one hand at the belt', [0.1, 0.7, 0.35, 0.55, -0.5, 4]],
  ['backslide', 'Backslide', 650, '#4f5a70', 'Your feet slide the other way. Nobody knows how', [-0.12, 0.4, -0.3, 0.4, -0.4, 0]],
  ['ballet', 'Ballerina', 650, '#e79ab8', 'On your toes with round arms, and a turn in every jump', [0, 2.7, -2.7, 0.1, -0.5, -5]],
  ['skate', 'Ice Skater', 700, '#7cc4e0', 'Long sideways pushes, as if the floor was ice', [0.35, 0.9, -1.1, 0.2, -1, 2]],
  ['stone', 'Stone Giant', 750, '#8c8f94', 'Every step is an earthquake', [0.12, 0.45, -0.45, 0.6, -0.6, 2]],
  ['moon', 'Moon Steps', 800, '#c9d3e6', 'Hardly any gravity. Slow, high and soft', [0.05, 1.6, -1.6, 0.7, -0.6, -10]],
  ['royal', 'Royal Walk', 900, '#d8ad3c', 'One hand behind your back, the other one greets the people', [-0.05, 2.4, -0.2, 0.2, -0.2, 0]],
  ['glitch', 'Broken Signal', 1000, '#38d0a8', 'You jump out of place like a bad video call', [0.1, 1.2, -0.3, 0.4, -0.4, 0]],
  ['crawl', 'Night Crawler', 1100, '#5b4a86', 'On hands and feet, head up, very fast', [1.25, 0.3, -0.6, 0.6, -0.4, 14]],
  ['rider', 'Sky Board', 1300, '#3f8fe0', 'You never walk again: your board flies you there', [0.1, 1.4, -1.4, 0.3, -0.3, -10]],
  ['rocket', 'Rocket Boots', 1400, '#f07a2a', 'Two small flames under your shoes do all the work', [0.25, -0.5, -0.5, 0.05, -0.05, -12]],
  ['monk', 'Cloud Monk', 1600, '#eef2f8', 'Legs crossed, eyes calm, sitting on your own small cloud', [0, 0.7, -0.7, 1.35, -1.35, -8]],
  ['genie', 'Smoke Genie', 1800, '#4aa3b8', 'No legs, only smoke. Arms crossed like a boss', [0, 1.3, 1.3, 0.05, -0.05, -8]],
  ['aura', 'Pure Aura', 2200, '#6a8cff', 'You float a little, hands low, and the air itself rises around you', [-0.05, 0.45, -0.45, 0.1, -0.1, -9]],
];
const BY = Object.fromEntries(PACKS.map((p) => [p[0], p]));
export const packThumb = (id) => (BY[id] ? BY[id][5] : null);

// ---- small things that come with a pack: a cloud, a board, flames, smoke, stars, rising light
const G = {}, geo = (k, f) => (G[k] ||= f()), Mt = {}, mt = (k, f) => (Mt[k] ||= f());
const soft = () => mt('softT', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
const glow = (k, color, op) => mt(k, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
export function packFx(id) {
  const g = new THREE.Group(), add = (ge, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(ge, m); q.position.set(x, y, z); g.add(q); return q; };
  if (id === 'monk') {
    const m = mt('cloud', () => new THREE.MeshStandardMaterial({ color: 0xf4f7fc, roughness: 1, emissive: 0x8fa6cc, emissiveIntensity: 0.22 })), b = geo('puff', () => new THREE.IcosahedronGeometry(1, 3));
    for (const [x, y, z, r] of [[0, 0.02, 0, 0.44], [0.4, 0, 0.06, 0.3], [-0.42, -0.01, 0.02, 0.32], [0.18, 0, 0.32, 0.29], [-0.2, 0.01, 0.31, 0.27], [0.2, 0, -0.32, 0.28], [-0.2, 0, -0.33, 0.3], [0.66, -0.05, 0, 0.17], [-0.68, -0.05, 0.05, 0.18]]) add(b, m, x, y, z).scale.set(r, r * 0.62, r);
  } else if (id === 'rider') {
    const sh = geo('board', () => { const s = new THREE.Shape(); s.moveTo(-0.24, -0.62); s.quadraticCurveTo(-0.24, -1.02, 0, -1.04); s.quadraticCurveTo(0.24, -1.02, 0.24, -0.62); s.lineTo(0.24, 0.66); s.quadraticCurveTo(0.22, 0.98, 0, 0.98); s.quadraticCurveTo(-0.22, 0.98, -0.24, 0.66); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.02, bevelSegments: 3, curveSegments: 14 }); e.rotateX(PI / 2); return e; });
    add(sh, mt('board', () => new THREE.MeshStandardMaterial({ color: 0x20365f, roughness: 0.35, metalness: 0.25 })), 0, 0.03, 0); add(geo('strip', () => new THREE.BoxGeometry(0.07, 0.012, 1.7)), mt('strip', () => new THREE.MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.4 })), 0, 0.055, 0);
    for (const z of [-0.6, 0.6]) add(geo('jet', () => new THREE.CylinderGeometry(0.1, 0.13, 0.08, 18)), mt('jet', () => new THREE.MeshStandardMaterial({ color: 0x9aa7bd, roughness: 0.3, metalness: 0.7 })), 0, -0.08, z), add(geo('ring', () => new THREE.RingGeometry(0.02, 0.2, 24).rotateX(PI / 2)), glow('ring', 0x6fb4ff, 0.75), 0, -0.13, z).name = 'pulse';
  } else if (id === 'rocket') {
    for (const x of [0.195, -0.195]) { add(geo('noz', () => new THREE.CylinderGeometry(0.1, 0.14, 0.12, 16, 1, true)), mt('noz', () => new THREE.MeshStandardMaterial({ color: 0x555c69, roughness: 0.35, metalness: 0.8, side: 2 })), x, -0.05, 0); for (const [r, h, c, o] of [[0.12, 0.62, 0xff6a1a, 0.5], [0.075, 0.42, 0xffc45a, 0.75], [0.04, 0.26, 0xffffff, 0.9]]) { const f = add(geo('fl' + r, () => new THREE.ConeGeometry(r, h, 14, 1, true).rotateX(PI).translate(0, -h / 2, 0)), glow('fl' + r, c, o), x, -0.1, 0); f.name = 'flame'; } }
  } else if (id === 'genie') {
    const gm = geo('tail', () => { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26; p.push(new THREE.Vector2(0.03 + 0.33 * Math.pow(t, 0.75) + S(t * 11) * 0.022, t * 1.0)); } const l = new THREE.LatheGeometry(p, 26); const a = l.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = 1 - y; a.setX(i, a.getX(i) + S(k * 5) * 0.16 * k); a.setZ(i, a.getZ(i) * 0.72 + k * k * 0.42); } l.computeVertexNormals(); return l; });
    add(gm, mt('tail', () => new THREE.MeshStandardMaterial({ color: 0x3d93ab, roughness: 0.55, emissive: 0x17586c, emissiveIntensity: 0.55, transparent: true, opacity: 0.94 })), 0, -0.14, 0).name = 'tail'; add(geo('sash', () => new THREE.TorusGeometry(0.36, 0.07, 10, 32).rotateX(PI / 2).scale(1.14, 1, 0.72)), mt('sash', () => new THREE.MeshStandardMaterial({ color: 0xd8ad3c, roughness: 0.35, metalness: 0.6 })), 0, 0.82, 0);
  } else if (id === 'dizzy') {
    const sg = geo('star', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? 0.045 : 0.1; i ? s.lineTo(C(a) * r, S(a) * r) : s.moveTo(C(a) * r, S(a) * r); } const e = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); e.translate(0, 0, -0.015); return e; }), m = mt('star', () => new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xb07a08, emissiveIntensity: 0.6, roughness: 0.4 }));
    for (let i = 0; i < 5; i++) add(sg, m).name = 'star';
  } else if (id === 'aura') {
    const tg = geo('rise', () => new THREE.PlaneGeometry(0.12, 1.15)), tm = mt('rise', () => new THREE.MeshBasicMaterial({ map: soft(), color: 0x8fb0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    for (let i = 0; i < 16; i++) { const q = add(tg, tm); q.name = 'rise'; q.userData.o = (i * 0.618) % 1; q.userData.a = i / 16 * PI * 2; q.userData.r = 0.62 + ((i * 0.37) % 1) * 0.42; }
    const r1 = add(geo('au1', () => new THREE.RingGeometry(0.55, 1.15, 48).rotateX(-PI / 2)), mt('au1', () => new THREE.MeshBasicMaterial({ map: soft(), color: 0x6d92ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), 0, 0.03, 0); r1.name = 'floor';
    const rk = geo('peb', () => new THREE.IcosahedronGeometry(0.05, 0)), rm = mt('peb', () => new THREE.MeshStandardMaterial({ color: 0x6b7080, roughness: 0.9, flatShading: true })); for (let i = 0; i < 6; i++) { const q = add(rk, rm); q.name = 'peb'; q.userData.o = i / 6; q.userData.a = i * 2.4; }
  } else return null;
  g.traverse((o) => { o.castShadow = false; }); return g;
}
function moveFx(id, g, c, t, up) {
  const L = g.children; if (id === 'rider') { for (const m of L) if (m.name === 'pulse') m.scale.setScalar(0.85 + 0.2 * S(t * 22 + m.position.z)); g.position.y = up; g.rotation.set(0, PI / 2 * 0, 0); }
  else if (id === 'monk') { g.position.y = up; L.forEach((m, i) => { m.position.y += (S(t * 1.6 + i) * 0.02 - (m.userData.d || 0)); m.userData.d = S(t * 1.6 + i) * 0.02; }); }
  else if (id === 'rocket') { g.position.y = up; for (const m of L) if (m.name === 'flame') m.scale.set(1, (0.75 + 0.35 * S(t * 41 + m.id) + 0.2 * S(t * 67)) * (0.8 + c.moveAmt * 0.5 + c.air * 0.5), 1); }
  else if (id === 'genie') { g.position.y = up; const m = L[0]; m.rotation.y = S(t * 1.8) * 0.22; m.scale.set(1 + S(t * 3) * 0.03, 1, 1 + C(t * 2.6) * 0.05); }
  else if (id === 'dizzy') L.forEach((m, i) => { const a = t * 2.6 + i / 5 * PI * 2; m.position.set(C(a) * 0.52, 2.3 + S(a * 2) * 0.06, S(a) * 0.52); m.rotation.y = -a * 2; });
  else if (id === 'aura') { for (const m of L) { const u = m.userData; if (m.name === 'rise') { const k = (t * 0.55 + u.o) % 1; m.position.set(C(u.a) * u.r, 0.1 + k * 2.3, S(u.a) * u.r); m.rotation.y = -u.a + PI / 2; const s = S(k * PI); m.scale.set(s, 0.35 + s * 0.8, 1); } else if (m.name === 'peb') { const k = (t * 0.22 + u.o) % 1; m.position.set(C(u.a) * 0.95, k * 1.15, S(u.a) * 0.95); m.rotation.set(t + u.a, t * 1.3, 0); m.scale.setScalar(S(k * PI)); } else if (m.name === 'floor') m.scale.setScalar(1 + S(t * 2.4) * 0.05); } }
}

// ---- the moves. lean / nod: plus is forward and down. arm(side, forward, out, elbow), leg(side, forward, knee)
export function packMove(c, dt, q, add) {
  const id = c.pack, B = c.body, U = c.upper, H = c.headPivot, t = c.t, mv = q.mv, ph = q.ph, air = c.air, st = 1 - mv, run = c.sprintAmt || 0, w = S(ph), idle = q.rest == null ? st : q.rest;
  const lean = (v) => add(B.rotation, 'x', -v), nod = (v) => add(H.rotation, 'x', -v), rise = (v) => add(B.position, 'y', v), bow = (v) => add(U.rotation, 'x', -v);
  const free = c.relaxed ? 1 : 0, kb = c.av && c.av.block ? 0 : 1;
  const arm = (s, f, o, e = 0.15, k = 1) => { if (!free || !k) return; const a = s > 0 ? c.armR : c.armL, g = s > 0 ? c.foreR : c.foreL; add(a.rotation, 'x', (f - a.rotation.x) * k); add(a.rotation, 'y', -a.rotation.y * k); add(a.rotation, 'z', (s * o - a.rotation.z) * k); add(g.rotation, 'x', (e * kb - g.rotation.x) * k); };
  const leg = (s, f, kn = 0, k = 1, o = 0) => { kn *= kb ? 1 : 0.42; const l = s > 0 ? c.legR : c.legL, g = s > 0 ? c.shinR : c.shinL; add(l.rotation, 'x', (f - l.rotation.x) * k); add(g.rotation, 'x', (-kn - g.rotation.x) * k); if (o) add(l.rotation, 'z', (s * o - l.rotation.z) * k); };
  const big = (k) => { add(c.legR.rotation, 'x', c.legR.rotation.x * k); add(c.legL.rotation, 'x', c.legL.rotation.x * k); };
  let up = 0; const fx = c.packFx;
  switch (id) {
    case 'tiptoe': lean(0.1); big(-0.45); rise(0.05 + A(w) * 0.06 * mv + S(t * 2.4) * 0.008); arm(1, 0.95 + S(ph * 2) * 0.12 * mv, 0.2, 1.3); arm(-1, 0.95 - S(ph * 2) * 0.12 * mv, 0.2, 1.3); add(H.rotation, 'y', S(t * 1.7) * 0.5 * idle); nod(0.1); break;
    case 'penguin': add(B.rotation, 'z', w * 0.2 * mv + S(t * 1.8) * 0.04 * idle); big(-0.62); rise(A(w) * 0.05 * mv); for (const s of [1, -1]) arm(s, 0, 0.62 + S(t * (mv > 0.3 ? 14 : 3)) * 0.12, 0); nod(-0.05); if (air > 0.3) for (const s of [1, -1]) arm(s, 0, 1.1 + S(t * 30) * 0.4, 0, air); break;
    case 'parade': { lean(-0.05); const a = w; leg(1, a > 0 ? a * 1.25 : a * 0.35, a > 0 ? a * 1.1 : 0, mv); leg(-1, a < 0 ? -a * 1.25 : -a * 0.35, a < 0 ? -a * 1.1 : 0, mv); arm(1, -a * 1.1 * mv, 0.03, 0); arm(-1, a * 1.1 * mv, 0.03, 0); nod(-0.06); break; }
    case 'toocool': lean(-0.14); big(-0.2); for (const s of [1, -1]) arm(s, 0.2, 0.13, 0.5); add(H.rotation, 'z', 0.12); nod(-0.05 + S(t * 2.2) * 0.04 * idle); add(U.rotation, 'y', w * 0.1 * mv); add(B.rotation, 'z', w * 0.05 * mv); break;
    case 'dizzy': add(B.rotation, 'z', S(t * 2.1) * 0.2 + w * 0.08 * mv); lean(S(t * 1.6) * 0.14 + 0.05 * mv); add(H.rotation, 'z', S(t * 2.6) * 0.3); add(H.rotation, 'y', S(t * 1.9) * 0.3); arm(1, 0.5 + S(t * 2.3) * 0.5, 0.7, 0.3); arm(-1, 0.4 + C(t * 2.1) * 0.5, 0.7, 0.3); add(c.legR.rotation, 'z', S(ph * 0.5) * 0.2 * mv); break;
    case 'beat': { const b = Math.pow(A(S(t * 3.6)), 0.6), l = S(t * 3.6); nod(b * 0.22 - 0.05); rise(-b * 0.03 * idle); add(U.rotation, 'z', l * 0.09); add(B.rotation, 'z', w * 0.08 * mv); arm(1, 0.9 + b * 0.35, 0.18, 1.3); arm(-1, 0.6 - b * 0.3, 0.2, 0.9); if (air > 0.3) arm(1, 2.9, 0.15, 0.1, air); break; }
    case 'boots': lean(-0.06); big(0.12); add(c.legR.rotation, 'z', 0.13); add(c.legL.rotation, 'z', -0.13); add(U.rotation, 'y', w * 0.16 * mv); for (const s of [1, -1]) arm(s, 0.42, 0.42, 1.0); add(H.rotation, 'z', S(t * 0.8) * 0.06); rise(-0.02 - A(w) * 0.02 * mv); break;
    case 'crab': add(B.rotation, 'y', PI / 2); rise(-0.13); for (const s of [1, -1]) { add((s > 0 ? c.legR : c.legL).rotation, 'z', s * (0.42 + w * s * 0.26 * mv)); leg(s, 0.1, 0.1, 1); arm(s, 0.15, 2.25 + S(t * 9 + s) * 0.12, 0); } add(H.rotation, 'y', -PI / 2 * 0.72 * mv); rise(A(S(ph * 2)) * 0.05 * mv); break;
    case 'ape': { const k = S(Math.max(0, (t % 5 - 3.6) / 1.4) * PI) * (idle > 0.6 && t % 5 > 3.6 ? 1 : 0), f = (1 - air) * (1 - k); bow(0.95 * f); nod(-0.8 * f); rise(-0.09 * f + A(w) * 0.05 * mv); leg(1, 0.45 * st + w * 0.55 * mv, 0, 1, 0.3); leg(-1, -0.42 * st - w * 0.55 * mv, 0, 1, 0.3); arm(1, 1.0 * f - w * 0.6 * mv + 1.05 * k, 0.16 - 0.2 * k, 1.3 * k); arm(-1, 1.0 * f + w * 0.6 * mv + 1.05 * k, 0.16 - 0.2 * k, 1.3 * k); if (k) { add(c.armR.rotation, 'x', S(t * 22) * 0.35 * k); add(c.armL.rotation, 'x', -S(t * 22) * 0.35 * k); } add(U.rotation, 'y', w * 0.14 * mv); break; }
    case 'puppet': { const j = (f, o) => S(t * f + o) * S(t * f * 0.37 + o * 2); rise(A(w) * 0.12 * mv + j(3, 1) * 0.02); arm(1, 1.5 + j(5, 0) * 0.7 + w * 0.5 * mv, 0.5, 0.9); arm(-1, 0.5 + j(4.3, 2) * 0.6 - w * 0.5 * mv, 0.6, 0.6); add(H.rotation, 'z', 0.25 + j(3.2, 4) * 0.3); leg(1, A(Math.max(0, w)) * 1.2, A(Math.max(0, w)) * 1.4, 0.7 * mv); leg(-1, A(Math.max(0, -w)) * 1.2, A(Math.max(0, -w)) * 1.4, 0.7 * mv); add(B.rotation, 'z', j(2.4, 3) * 0.1); break; }
    case 'speed': lean((0.42 + run * 0.22) * mv); nod(-0.36 * mv); big(0.25 * mv); arm(1, -1.15, 0.2, 0, mv); arm(-1, -1.15, 0.2, 0, mv); arm(1, 0.6, 0.12, 1.2, st); arm(-1, 0.6, 0.12, 1.2, st); rise(-0.05 * mv + S(t * 12) * 0.012 * st); add(c.legR.rotation, 'x', S(t * 12) * 0.05 * st); if (air > 0.3) lean(0.3 * air); break;
    case 'samurai': lean(0.08); rise(-0.09); big(-0.12); leg(1, 0.34, 0.45, 0.8 * st); leg(-1, -0.32, 0.25, 0.8 * st); arm(-1, 0.38, 0.14, 0.95); arm(1, 0.62 + S(t * 1.2) * 0.03, -0.32, 1.0); add(U.rotation, 'y', 0.18 * st); add(B.rotation, 'z', -B.rotation.z * 0.8); nod(0.05); if (air > 0.3) { arm(1, 2.6, 0.1, 0.2, air); } break;
    case 'backslide': { const u = (ph / (PI * 2)) % 1, f = (k) => { const v = ((k % 1) + 1) % 1; return v < 0.5 ? 0.42 - v * 1.68 : -0.42 + (v - 0.5) * 1.68; }; lean(-0.1 * mv); leg(1, -f(u) * 0.95, (u % 1) > 0.5 ? 0.55 * S((u % 1 - 0.5) * 2 * PI) : 0, mv); leg(-1, -f(u + 0.5) * 0.95, (u % 1) < 0.5 ? 0.55 * S((u % 1) * 2 * PI) : 0, mv); add(B.rotation, 'z', S(ph) * 0.05 * mv); arm(1, 0.25 + w * 0.2 * mv, 0.12, 0.35); arm(-1, 0.25 - w * 0.2 * mv, 0.12, 0.35); nod(0.12 + S(t * 3.4) * 0.06); if (idle > 0.5) add(U.rotation, 'y', S(t * 1.7) * 0.12); break; }
    case 'ballet': { const o = 2.55 + S(t * 1.5) * 0.12; rise(0.08 + A(w) * 0.05 * mv); big(-0.3); arm(1, 0.35, o, 0.45); arm(-1, 0.35, o * (1 - 0.55 * mv), 0.45); lean(-0.05); nod(-0.08); leg(1, -0.05, 0, idle * 0.9); leg(-1, 0.05, 0, idle * 0.9); add(H.rotation, 'z', S(t * 1.5) * 0.1); if (air > 0.25) { c._sp = (c._sp || 0) + dt * 11; add(B.rotation, 'y', c._sp * air); leg(1, 0.6, 0.9, air); leg(-1, -0.45, 0, air); } else c._sp = 0; break; }
    case 'skate': { const s = S(ph * 0.5), k = mv; lean((0.3 + run * 0.12) * k); nod(-0.22 * k); add(B.rotation, 'z', s * 0.22 * k); add(B.position, 'x', s * 0.16 * k); leg(1, s > 0 ? 0.3 : -0.55 * -s, s > 0 ? 0.35 : 0.2, k, s > 0 ? 0.04 : 0.5 * -s); leg(-1, s < 0 ? 0.3 : -0.55 * s, s < 0 ? 0.35 : 0.2, k, s < 0 ? 0.04 : 0.5 * s); arm(1, -s * 0.95 * k + 0.1, 0.35 + 0.2 * k, 0.2); arm(-1, s * 0.95 * k + 0.1, 0.35 + 0.2 * k, 0.2); rise(-0.08 * k); if (air > 0.25) { c._sp = (c._sp || 0) + dt * 13; add(B.rotation, 'y', c._sp * air); arm(1, 1.2, 0, 1.4, air); arm(-1, 1.2, 0, 1.4, air); } else c._sp = 0; break; }
    case 'stone': { const h = Math.pow(A(C(ph)), 3); lean(0.1); rise(-0.05 * h * mv); add(B.rotation, 'z', w * 0.15 * mv); add(U.rotation, 'y', w * 0.22 * mv); big(0.1); arm(1, -w * 0.55 * mv + 0.12, 0.42, 0.35); arm(-1, w * 0.55 * mv + 0.12, 0.42, 0.35); add(c.legR.rotation, 'z', 0.1); add(c.legL.rotation, 'z', -0.1); nod(0.1 + S(t * 1.1) * 0.03); rise(S(t * 1.1) * 0.012 * idle); break; }
    case 'moon': { const h = Math.pow(A(S(ph * 0.5)), 1.2); rise(0.08 + h * 0.42 * mv + S(t * 1.2) * 0.05); arm(1, 0.35 + S(t * 0.9) * 0.2 - w * 0.3 * mv, 0.95 + S(t * 1.1) * 0.15, 0.25); arm(-1, 0.35 + C(t * 0.8) * 0.2 + w * 0.3 * mv, 0.95 + C(t) * 0.15, 0.25); leg(1, 0.35 + S(ph * 0.5) * 0.55 * mv, 0.5, 0.75); leg(-1, -0.05 - S(ph * 0.5) * 0.55 * mv, 0.45, 0.75); lean(0.06 * mv + S(t * 0.8) * 0.05); break; }
    case 'royal': lean(-0.07); big(-0.3); arm(-1, -0.55, -0.12, 1.0); { const wv = t % 6 < 3.4; arm(1, wv ? 0.35 : 0.1, wv ? 2.45 + S(t * 5) * 0.13 : 0.12, wv ? 0.3 : 0.12); } nod(-0.1); add(H.rotation, 'y', S(t * 0.9) * 0.4 * (0.5 + idle * 0.5)); add(B.rotation, 'z', w * 0.03 * mv); break;
    case 'glitch': { const n = Math.floor(t * 11), r = (k) => { const v = S(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, on = r(1) > 0.62 ? 1 : 0; add(B.position, 'x', (r(2) - 0.5) * 0.42 * on); rise((r(3) - 0.5) * 0.12 * on); add(B.rotation, 'y', (r(4) - 0.5) * 0.7 * on); add(H.rotation, 'z', (r(5) - 0.5) * 1.1 * on); add(U.rotation, 'x', (r(6) - 0.5) * 0.5 * on); arm(1, r(7) * 2.4, r(8) * 0.8, r(9), on); arm(-1, r(10) * 2.4, r(11) * 0.8, r(12), on); const q4 = (v) => Math.round(v * 3) / 3 - v; add(c.legR.rotation, 'x', q4(c.legR.rotation.x)); add(c.legL.rotation, 'x', q4(c.legL.rotation.x)); break; }
    case 'crawl': { const f = 1 - air; bow(1.32 * f); nod(-1.2 * f); rise(-0.3 * f + A(w) * 0.03 * mv); leg(1, -0.88 + w * 0.42 * mv, 0, f, 0.22); leg(-1, -0.88 - w * 0.42 * mv, 0, f, 0.22); arm(1, 1.55 - w * 0.5 * mv, 0.24, 0.1, f); arm(-1, 1.55 + w * 0.5 * mv, 0.24, 0.1, f); add(B.position, 'z', 0.25 * f); add(B.rotation, 'z', w * 0.06 * mv); add(H.rotation, 'z', S(t * 1.4) * 0.2 * idle); break; }
    case 'rider': up = 0.24 + S(t * 2.1) * 0.04; rise(up + 0.04 - 0.05); add(B.rotation, 'y', -PI / 2 * 0.86); lean(0); add(B.rotation, 'z', -0.14 * mv + S(t * 1.7) * 0.05); for (const s of [1, -1]) { leg(s, 0, 0, 1); const l = s > 0 ? c.legR : c.legL; add(l.rotation, 'z', s * 0.3 - l.rotation.z); } arm(1, 0, 1.15 + S(t * 1.9) * 0.18, 0.1); arm(-1, 0, 1.15 + C(t * 1.7) * 0.18, 0.1); add(H.rotation, 'y', PI / 2 * 0.72); break;
    case 'rocket': up = 0.34 + S(t * 3) * 0.05; rise(up); lean((0.3 + run * 0.25) * mv + S(t * 2.2) * 0.03); nod(-0.22 * mv); leg(1, -0.04, 0, 1); leg(-1, -0.04, 0, 1); arm(1, -0.4 * mv + S(t * 3) * 0.06, 0.45, 0.1); arm(-1, -0.4 * mv + C(t * 3) * 0.06, 0.45, 0.1); break;
    case 'monk': up = 0.36 + S(t * 1.6) * 0.05; rise(up - 0.52); lean(0.1 * mv); leg(1, 1.5, 0, 1, 0.62); leg(-1, 1.5, 0, 1, 0.62); arm(1, 0.62, 0.42, 0.55); arm(-1, 0.62, 0.42, 0.55); nod(0.12 * idle); break;
    case 'genie': up = 0.32 + S(t * 1.9) * 0.06; rise(up); lean(0.24 * mv); nod(-0.18 * mv - 0.05); arm(1, 1.28, -0.62, 0.4); arm(-1, 1.18, -0.62, 0.4); add(B.rotation, 'z', S(t * 1.4) * 0.04); break;
    case 'aura': up = 0.2 + S(t * 1.4) * 0.05; rise(up); lean(0.16 * mv - 0.05 * idle); nod(0.14 * idle - 0.1 * mv); arm(1, 0.12 - 0.35 * mv, 0.42 + S(t * 1.4) * 0.05, 0.2); arm(-1, 0.12 - 0.35 * mv, 0.42 + S(t * 1.4) * 0.05, 0.2); leg(1, 0.1 - 0.2 * mv, 0.18, 0.95); leg(-1, -0.12 - 0.35 * mv, 0.35, 0.95); break;
    default: return false;
  }
  if (fx) { moveFx(id, fx, c, t, up); fx.visible = !c.emote && !c.dying; }
  if (id === 'genie') { c._noLegs = true; }
  return true;
}
