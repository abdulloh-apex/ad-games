// How every weapon comes into your hands: each one has its own little scene, made for what it is. Nothing just spins.
// p goes from 0 to 1. D = changes to the pose: x y z (place), rx ry rz (turn), L (left hand), g (only the weapon, not the hand), R2/L2 (two handed pairs)
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hit = (a, b, c, d, x) => sm(a, b, x) - sm(c, d, x);             // goes up between a and b, down between c and d
const back = (a, b, x, k = 1.7) => { const t = clamp01((x - a) / (b - a)) - 1; return t * t * ((k + 1) * t + k) + 1; }; // arrives, goes a bit too far, settles
const wob = (from, x, f, d) => (x < from ? 0 : Math.sin((x - from) * f) * Math.exp(-(x - from) * d));
const jit = (k) => (Math.random() - 0.5) * k;

const A = {
  // rifle: up from your hip, the left hand pulls the charging handle and lets it snap forward
  rifle: [0.85, (p, D) => { const u = 1 - back(0, 0.34, p, 1.1), c = hit(0.4, 0.54, 0.58, 0.64, p); D.y -= u * 0.3; D.x += u * 0.08; D.rx -= u * 0.95; D.rz += u * 0.35 - hit(0.34, 0.46, 0.66, 0.82, p) * 0.28; D.L.z += c * 0.34 + hit(0.34, 0.44, 0.66, 0.8, p) * 0.12; D.L.y += hit(0.34, 0.44, 0.66, 0.8, p) * 0.13; D.rx += wob(0.62, p, 34, 11) * 0.09; D.z += wob(0.62, p, 34, 11) * 0.02; }],
  // burst rifle: swings in from the left, the magazine is pushed in and slapped
  burst: [0.85, (p, D, s) => { const u = 1 - sm(0, 0.36, p), m = 1 - sm(0.34, 0.52, p); D.x -= u * 0.4; D.ry += u * 1.1; D.rz -= u * 0.5; D.rz += hit(0.3, 0.42, 0.62, 0.82, p) * 0.4; if (s.mag) s.mag.position.y -= m * 0.3; D.L.y -= m * 0.2; D.L.z += hit(0.1, 0.25, 0.66, 0.84, p) * 0.46; D.y += wob(0.52, p, 36, 13) * 0.035; }],
  // shotgun: thrown up by the pump, one strong rack
  shotgun: [0.85, (p, D, s) => { const u = 1 - back(0, 0.36, p, 1.4), c = hit(0.46, 0.58, 0.64, 0.74, p); D.y -= u * 0.28; D.rx += u * 1.25; if (s.pump) s.pump.position.z += c * 0.15; D.L.z += c * 0.15; D.rx += c * 0.22 + wob(0.72, p, 30, 10) * 0.07; D.y += c * 0.035; D.rz += c * 0.12; }],
  // sniper: slow and heavy, then the bolt: up, back, forward, down
  sniper: [1.15, (p, D, s) => { const u = 1 - sm(0, 0.36, p), up = hit(0.4, 0.48, 0.78, 0.86, p), b = hit(0.48, 0.6, 0.66, 0.78, p); D.y -= u * 0.34; D.rx -= u * 0.55; D.ry -= u * 0.5; D.rz += up * 0.3; D.x -= up * 0.02; if (s.bolt) { s.bolt.rotation.z = up * 0.95; s.bolt.position.z += b * 0.12; } D.rx += b * 0.06; D.z += wob(0.78, p, 32, 12) * 0.02; }],
  // minigun: so heavy that it sags, and the barrels warm up
  minigun: [1.15, (p, D, s, dt) => { const u = 1 - sm(0, 0.42, p); D.y -= u * 0.5; D.rx -= u * 0.5; D.y += wob(0.36, p, 15, 6) * -0.06; D.rx += wob(0.36, p, 15, 6) * 0.12; if (s.barrels) s.barrels.rotation.z += dt * 34 * hit(0.35, 0.55, 0.75, 1, p); D.x += jit(0.005) * hit(0.4, 0.5, 0.75, 0.95, p); }],
  // rpg: lifted onto the shoulder, then the rocket is pushed in
  rpg: [1.15, (p, D, s) => { const u = 1 - back(0, 0.4, p, 1.2), k = 1 - sm(0.42, 0.66, p); D.x += u * 0.3; D.y -= u * 0.35; D.ry -= u * 1.2; D.rz += u * 0.6; if (s.rocket) { s.rocket.position.z -= k * 0.5; s.rocket.visible = p > 0.38; } D.L.z -= hit(0.36, 0.46, 0.62, 0.8, p) * 0.3; D.z += wob(0.66, p, 30, 11) * 0.035; D.rx += hit(0.4, 0.5, 0.64, 0.8, p) * -0.12; }],
  // handgun: quick draw, the slide is pulled back and jumps forward
  pistol: [0.6, (p, D, s) => { const u = 1 - back(0, 0.34, p, 1.6), c = hit(0.38, 0.54, 0.58, 0.64, p); D.y -= u * 0.26; D.rx -= u * 1.1; if (s.slide) s.slide.position.z += c * 0.052; D.L.x -= hit(0.3, 0.4, 0.62, 0.8, p) * 0.035; D.L.y += hit(0.3, 0.4, 0.62, 0.8, p) * 0.07; D.L.z += c * 0.06 + hit(0.3, 0.4, 0.62, 0.8, p) * 0.03; D.rz += hit(0.3, 0.42, 0.62, 0.8, p) * 0.42; D.rx += wob(0.62, p, 34, 11) * 0.12; }],
  // uzi: held flat on its side, magazine in, turned upright
  uzi: [0.65, (p, D, s) => { const m = 1 - sm(0.26, 0.48, p), t = 1 - back(0.5, 0.84, p, 1.6), u = 1 - sm(0, 0.26, p); D.rz += t * 1.25; D.y -= u * 0.3; D.x += t * 0.03; if (s.mag) s.mag.position.y -= m * 0.2; D.L.y -= m * 0.22; D.y += wob(0.47, p, 34, 12) * 0.03; }],
  // revolver: the drum hangs out, a flick of the wrist throws it shut
  revolver: [0.8, (p, D, s, dt, v) => { const u = 1 - sm(0, 0.3, p), o = 1 - sm(0.5, 0.58, p), f = hit(0.4, 0.52, 0.56, 0.74, p); D.y -= u * 0.28; D.rz -= o * 0.75; D.rz += f * 0.5; D.rx += o * 0.25 - f * 0.1; if (s.cyl) { s.cyl.position.x -= o * 0.062; s.cyl.position.y -= o * 0.012; } v.cylRot += dt * 22 * o; D.x += wob(0.57, p, 36, 12) * 0.02; }],
  // shorty: folded open, shells in, snapped shut
  shorty: [0.65, (p, D) => { const u = 1 - sm(0, 0.28, p), o = hit(0.02, 0.2, 0.46, 0.58, p); D.y -= u * 0.25 + o * 0.03; D.rx -= o * 0.8; D.L.y -= hit(0.2, 0.32, 0.46, 0.6, p) * 0.1; D.L.z -= hit(0.2, 0.32, 0.46, 0.6, p) * 0.08; D.rx += wob(0.56, p, 30, 9) * 0.2; }],
  // flare gun: first points at the sky like a signal, then comes down
  flaregun: [0.7, (p, D) => { const u = 1 - sm(0, 0.3, p), k = 1 - back(0.42, 0.8, p, 1.5); D.y -= u * 0.22 - k * 0.05; D.rx += k * 1.2; D.x -= k * 0.05; }],
  // energy pistols: they boot up, a short shiver of power
  epistols: [0.6, (p, D) => { const u = 1 - sm(0, 0.42, p), q = hit(0.4, 0.5, 0.7, 0.8, p); D.y -= u * 0.22; D.z += u * 0.14; D.rz += u * 0.5; D.x += jit(0.007) * q; D.y += jit(0.007) * q + q * 0.012; }],
  // exogun: floats to you from in front, like it wants to be held
  exogun: [0.8, (p, D) => { const u = 1 - back(0, 0.6, p, 1.3); D.z -= u * 0.5; D.y += u * 0.12 + Math.sin(p * 9) * 0.014 * (1 - p); D.ry += u * 0.9; D.rz += Math.sin(p * 8) * 0.14 * (1 - p); }],
  // freeze ray: knocks on the ice bottle twice
  freezeray: [0.8, (p, D) => { const u = 1 - sm(0, 0.28, p), t = hit(0.34, 0.39, 0.4, 0.47, p) + hit(0.52, 0.57, 0.58, 0.65, p); D.y -= u * 0.26; D.rx -= u * 0.4; D.rz += hit(0.26, 0.36, 0.64, 0.8, p) * 0.4; D.L.y += hit(0.26, 0.36, 0.64, 0.8, p) * 0.2; D.L.y -= t * 0.07; D.y -= t * 0.014; }],
  // thunder hand: strikes down from above and crackles
  thunder: [0.6, (p, D) => { const u = 1 - sm(0, 0.2, p), q = 1 - sm(0.2, 0.75, p); D.y += u * 0.6; D.rx += u * 0.4; D.y -= p > 0.2 ? Math.abs(wob(0.2, p, 22, 8)) * 0.06 : 0; D.x += jit(0.016) * q; D.rz += jit(0.1) * q; }],
  // energy rifle: slides in from the right and charges with a push
  energy: [0.85, (p, D) => { const u = 1 - back(0, 0.36, p, 1.2), q = hit(0.42, 0.6, 0.66, 0.7, p); D.x += u * 0.42; D.ry -= u * 0.6; D.z += q * 0.05 + wob(0.68, p, 32, 10) * -0.04; D.x += jit(0.005) * q; D.y += jit(0.005) * q; D.L.z += q * 0.05; }],
  // distortion: pulled out of nothing, space stretches around it
  distortion: [0.85, (p, D) => { const t = back(0, 0.5, p, 2.4); D.s = Math.max(0.02, t); D.sx = 1 + wob(0.2, p, 26, 6) * 0.35; D.ry += (1 - t) * 1.5; D.z -= (1 - t) * 0.3; D.x += jit(0.012) * (1 - sm(0.2, 0.7, p)); }],
  // flamethrower: heavy swing, tilted to check the pilot flame
  flamethrower: [1.0, (p, D) => { const u = 1 - sm(0, 0.32, p), c = hit(0.34, 0.48, 0.66, 0.86, p); D.y -= u * 0.36; D.rx -= u * 0.5; D.ry += c * 0.5; D.rz -= c * 0.42; D.x -= c * 0.06; D.z += c * 0.05; D.y += wob(0.3, p, 17, 7) * -0.03; }],
  // grenade launcher: the drum is turned by hand, click click click
  glauncher: [0.95, (p, D, s, dt, v) => { const u = 1 - sm(0, 0.3, p), t = [0.36, 0.5, 0.64].reduce((a, q) => a + sm(q, q + 0.07, p), 0); D.y -= u * 0.32; D.rx -= u * 0.7; D.rz += hit(0.28, 0.38, 0.72, 0.88, p) * 0.45; D.L.z += hit(0.28, 0.38, 0.72, 0.88, p) * 0.27; D.L.y -= hit(0.28, 0.38, 0.72, 0.88, p) * 0.07; if (s.cyl) s.cyl.rotation.z = v.cylRot - (3 - t) * (Math.PI / 3); D.y += (wob(0.43, p, 40, 22) + wob(0.57, p, 40, 22) + wob(0.71, p, 40, 22)) * 0.012; }],
  // paintball gun: bouncy, the balls are shaken in the hopper
  paintball: [0.8, (p, D) => { const u = 1 - sm(0, 0.26, p); D.y -= u * 0.3; D.rz += Math.sin(p * 38) * 0.17 * hit(0.2, 0.3, 0.6, 0.8, p); D.y += Math.abs(Math.sin(p * 19)) * 0.035 * hit(0.2, 0.3, 0.6, 0.85, p); }],
  // gunblade: comes in with a slash
  gunblade: [0.75, (p, D) => { const t = sm(0, 0.42, p), k = Math.sin(t * Math.PI); D.x += (1 - t) * -0.42; D.ry += (1 - t) * 1.5 - k * 0.5; D.rz += (1 - t) * -1.1 + k * 0.35; D.z -= k * 0.1; D.rx += wob(0.42, p, 20, 8) * 0.06; }],
  // crossbow: foot in the stirrup, the string is pulled up until it clicks
  crossbow: [1.0, (p, D) => { const d = 1 - back(0.5, 0.84, p, 1.3), h = hit(0.16, 0.42, 0.46, 0.52, p); D.y -= d * 0.17; D.rx -= d * 1.0; D.L.z += d * 0.16 + h * 0.18; D.L.y += d * 0.1; D.y += h * 0.045; D.rx += wob(0.46, p, 34, 14) * 0.05; }],
  // bow: taken from your back, then the arrow is tested on the string
  bow: [0.85, (p, D) => { const u = 1 - back(0, 0.42, p, 1.2), c = hit(0.5, 0.68, 0.74, 0.82, p); D.x += u * 0.22; D.y += u * 0.28; D.rz -= u * 1.7; D.z += c * 0.07 + u * 0.2; D.ry += c * 0.14; D.x += wob(0.8, p, 46, 13) * 0.008; }],
  // slingshot: the rubber is stretched and let go
  slingshot: [0.65, (p, D) => { const u = 1 - sm(0, 0.3, p), c = hit(0.34, 0.56, 0.6, 0.63, p); D.y -= u * 0.24; D.rz += u * 0.4; D.z += c * 0.09; D.rx += c * 0.18 + wob(0.61, p, 44, 9) * 0.16; D.L.z += c * 0.14; }],
  // spray can: shaken up and down, you can almost hear the ball
  spray: [0.75, (p, D) => { const u = 1 - sm(0, 0.2, p), k = hit(0.16, 0.24, 0.7, 0.84, p); D.y -= u * 0.26; D.y += Math.sin(p * 46) * 0.05 * k; D.rz += k * 0.5; D.rx += Math.cos(p * 46) * 0.16 * k; }],
  doom: [1.25, (p, D) => { const u = 1 - sm(0, 0.55, p); D.y -= u * 0.5; D.rz += u * 0.8; D.x += jit(0.014) * (1 - sm(0.45, 0.8, p)); D.y += jit(0.014) * (1 - sm(0.45, 0.8, p)); D.rx += wob(0.55, p, 18, 6) * 0.1; }],
  // ---- melee
  // knife: pulled out backwards in the fist, then turned to the front
  knife: [0.5, (p, D) => { const u = 1 - sm(0, 0.26, p), t = 1 - back(0.26, 0.66, p, 1.5); D.y -= u * 0.24; D.g.rx -= t * 2.5; D.ry += t * 0.5; D.x -= t * 0.06; D.y += t * 0.05; }],
  // katana: drawn from the left hip in one long cut, then held still
  katana: [0.8, (p, D) => { const a = 1 - sm(0.06, 0.2, p), c = sm(0.16, 0.5, p), k = Math.sin(c * Math.PI), e = 1 - c; D.x -= e * 0.36 - a * 0.02; D.y -= e * 0.12; D.z += e * 0.1 - k * 0.14; D.ry += e * -1.9 + k * 0.35; D.rx -= e * 0.35; D.rz += e * 1.2 - k * 0.5; D.ry -= hit(0.5, 0.62, 0.72, 0.95, p) * 0.22; }],
  // scythe: swung over your head from behind
  scythe: [0.9, (p, D) => { const t = 1 - back(0, 0.55, p, 1.1); D.rx += t * 2.0; D.y += t * 0.16; D.rz -= t * 0.8; D.x += t * 0.1; D.y += wob(0.5, p, 16, 7) * -0.045; D.rx += wob(0.5, p, 16, 7) * -0.1; }],
  // axe: dragged up from the floor and caught
  axe: [0.9, (p, D) => { const u = 1 - sm(0.05, 0.5, p), k = hit(0.42, 0.54, 0.58, 0.72, p); D.y -= u * 0.42; D.rx -= u * 1.4; D.rz += u * 0.4; D.rx += k * 0.5; D.y += k * 0.03 - wob(0.62, p, 24, 9) * 0.04; }],
  // daggers: drawn crossed from both sides, scraped open
  daggers: [0.55, (p, D) => { const u = 1 - sm(0, 0.24, p), c = 1 - back(0.28, 0.62, p, 1.6); D.y -= u * 0.25; D.R2.x -= c * 0.2; D.R2.rz += c * 0.9; D.R2.z -= c * 0.05; D.L2.x += c * 0.2; D.L2.rz -= c * 0.9; D.L2.y += c * 0.03; }],
  // fists: bumps the gloves together
  fists: [0.55, (p, D) => { const u = 1 - sm(0, 0.24, p), c = hit(0.2, 0.4, 0.44, 0.8, p), b = wob(0.41, p, 40, 14); D.y -= u * 0.24; D.R2.x -= c * 0.17; D.R2.ry += c * 0.75; D.R2.z -= c * 0.1; D.L2.x += c * 0.17; D.L2.ry -= c * 0.75; D.L2.z -= c * 0.1; D.y += c * 0.05 + b * 0.02; }],
  // chainsaw: the cord is pulled, once nothing, the second time it roars
  chainsaw: [1.05, (p, D) => { const u = 1 - sm(0, 0.24, p), a = hit(0.28, 0.36, 0.38, 0.48, p), b = hit(0.52, 0.6, 0.62, 0.72, p), r = sm(0.6, 0.66, p) * (1 - sm(0.85, 1, p)); D.y -= u * 0.34; D.rx -= u * 0.4; D.rz += (a + b) * 0.3; D.z += (a + b * 1.2) * 0.07; D.rx += (a + b) * 0.18; D.x += jit(0.026) * r; D.y += jit(0.026) * r; }],
  // crown blade: comes down from above like a gift for a king
  crownblade: [1.0, (p, D) => { const t = 1 - back(0.1, 0.66, p, 0.9); D.y += t * 0.45; D.rx += t * 1.25; D.z -= t * 0.12; D.ry += Math.sin(p * 6) * 0.1 * (1 - p); }],
  // ---- utility
  grenade: [0.55, (p, D) => { const u = 1 - sm(0, 0.26, p), k = clamp01((p - 0.28) / 0.46); D.y -= u * 0.22; D.g.y += Math.sin(k * Math.PI) * 0.17; D.g.rz += Math.sin(k * Math.PI) * 0.35; D.y -= hit(0.7, 0.76, 0.78, 0.95, p) * 0.035 + hit(0.24, 0.3, 0.32, 0.42, p) * 0.02; }], // little throw and catch
  flashbang: [0.55, (p, D) => { const t = 1 - sm(0.05, 0.7, p); D.x += t * 0.26; D.rz -= t * 2.2; D.y -= t * 0.07; D.y += wob(0.66, p, 26, 10) * 0.02; }], // rolls into your palm
  smoke: [0.6, (p, D) => { const u = 1 - sm(0, 0.24, p), k = hit(0.24, 0.32, 0.64, 0.8, p); D.y -= u * 0.24; D.rx += k * 0.35; D.x += Math.sin(p * 40) * 0.032 * k; D.rz += Math.sin(p * 40) * 0.2 * k; }], // shaken from side to side
  molotov: [0.75, (p, D) => { const u = 1 - sm(0, 0.34, p), k = hit(0.3, 0.46, 0.62, 0.86, p); D.y -= u * 0.28; D.rz += k * 0.6; D.x -= k * 0.06; D.y += k * 0.03; D.rx += Math.sin(p * 14) * 0.05 * (1 - p); }], // tilted to light the cloth
  satchel: [0.8, (p, D) => { const u = 1 - sm(0, 0.26, p); D.y -= u * 0.26; D.rz += Math.sin(p * 17) * 0.55 * Math.pow(1 - p, 1.5); D.x += Math.sin(p * 17) * 0.05 * Math.pow(1 - p, 1.5); }], // swings like a heavy bag
  medkit: [0.7, (p, D) => { const t = 1 - back(0, 0.5, p, 1.4), k = hit(0.52, 0.6, 0.62, 0.74, p); D.x += t * 0.25; D.y -= t * 0.12; D.ry -= t * 1.2; D.y -= k * 0.03; D.rx -= k * 0.14; }], // turned to you, one knock on the box
  jumppad: [0.65, (p, D) => { const u = 1 - sm(0, 0.24, p), q = wob(0.24, p, 26, 6); D.y -= u * 0.26; D.g.sy = Math.max(0.25, 1 + q * 0.9); D.g.y += Math.max(0, q) * 0.06; }], // squashed like a spring
  tripmine: [0.7, (p, D) => { const u = 1 - back(0, 0.4, p, 1.5), k = hit(0.42, 0.48, 0.7, 0.78, p); D.y -= u * 0.26; D.rx += u * 0.7; D.g.y += k * 0.014 + jit(0.006) * k; D.ry += jit(0.06) * k; }], // wakes up and shivers
  warpstone: [1.0, (p, D) => { const u = 1 - sm(0, 0.5, p), o = 1 - sm(0.8, 1, p); D.y -= u * 0.24; D.g.y += 0.05 * hit(0.1, 0.4, 0.8, 1, p) + Math.sin(p * 12) * 0.008 * o; D.g.ry += (hit(0.3, 0.38, 0.48, 0.55, p) * 0.85 - hit(0.52, 0.6, 0.7, 0.78, p) * 0.85); D.g.rx += hit(0.3, 0.4, 0.7, 0.8, p) * -0.12; }], // floats, looks left, looks right, then at you
  warhorn: [0.8, (p, D) => { const u = 1 - sm(0, 0.36, p), k = hit(0.34, 0.5, 0.62, 0.86, p); D.y -= u * 0.28; D.rz += u * 0.9; D.z += k * 0.1; D.x -= k * 0.1; D.y += k * 0.06; D.rx += k * 0.3; }], // up to your mouth for a moment
};
A.voidedge = A.katana;
A.shadowreaper = A.scythe;
A.bugnet = A.scythe;
// Chase's AR: tossed up from the hip and caught, then the handle is pulled
A.chasear = [0.85, (p, D) => { const u = 1 - back(0, 0.4, p, 1.3), c = hit(0.46, 0.58, 0.62, 0.7, p); D.y -= u * 0.32; D.rz -= u * 1.4; D.rx -= u * 0.5; D.x += u * 0.1; D.L.z += c * 0.3; D.L.y += c * 0.08; D.rx += wob(0.66, p, 34, 11) * 0.08; }];
// August's weapon: it spins once in gold and turns into the new gun (also when E switches modes)
A.aurum = [0.6, (p, D) => { const t = sm(0, 0.62, p), k = Math.sin(t * Math.PI); D.rz += (1 - t) * Math.PI * 2; D.z -= k * 0.08; D.y += k * 0.05; D.s = 0.6 + 0.4 * back(0, 0.6, p, 2); D.rx += wob(0.6, p, 30, 10) * 0.08; }];
for (const k of ['aurum_sg', 'aurum_sn', 'aurum_ms', 'aurum_rl', 'aurum_gh']) A[k] = A.aurum;
// ---- special skins
import { isKeySkin, isIceSkin } from './skinfx.js';
const RING = [0.002, 0.101]; // y, z of the finger ring of the claw knives
const ringSpin = (D, a) => { const c = Math.cos(a), s = Math.sin(a), [y, z] = RING; D.g.rx += a; D.g.y += y - (y * c - z * s); D.g.z += z - (y * s + z * c); };
const isClaw = (k, t) => k === 'knife' && (t === 'karambit' || t === 'royal');
const X = {
  // claw knives: spun around your finger by the ring, caught
  claw: [0.75, (p, D) => { const u = 1 - sm(0, 0.2, p), e = 1 - Math.pow(1 - clamp01((p - 0.06) / 0.72), 2.4); D.y -= u * 0.24 - hit(0.08, 0.22, 0.6, 0.85, p) * 0.1; ringSpin(D, -(1 - e) * Math.PI * 6); D.ry += (1 - sm(0.6, 0.9, p)) * 0.35; D.rx += wob(0.76, p, 26, 9) * 0.14; D.z += wob(0.76, p, 26, 9) * 0.02; }],
  // key and crystal daggers: crossed, flipped around each other, struck apart
  pair: [0.85, (p, D) => { const u = 1 - sm(0, 0.16, p), c = hit(0.02, 0.2, 0.62, 0.78, p), f = sm(0.2, 0.6, p), b = wob(0.7, p, 34, 10); D.y -= u * 0.25 - c * 0.05; for (const [o, q, g] of [[D.R2, 1, D.RB], [D.L2, -1, D.LB]]) { o.x -= q * c * 0.14; o.rz += q * c * 0.8; o.z -= c * 0.1; o.x += q * b * 0.03; g.rx -= f * Math.PI * 4; g.y += Math.sin(f * Math.PI) * 0.07; } }],
};
// showing off (T): keys open an invisible lock, ice floats, claws spin, daggers juggle
const SHOW = {
  claw: [1.9, (p, D) => { const a = sm(0.02, 0.14, p) - sm(0.86, 1, p); D.ry += a * 0.45; D.y += a * 0.05; ringSpin(D, -(sm(0.1, 0.44, p) * 6 - sm(0.5, 0.8, p) * 4) * Math.PI); D.rz += hit(0.1, 0.2, 0.75, 0.86, p) * 0.25; }],
  pair: [2.0, (p, D) => { const a = Math.sin(sm(0.06, 0.44, p) * Math.PI), b = Math.sin(sm(0.46, 0.84, p) * Math.PI); D.RB.y += a * 0.17; D.RB.rx -= sm(0.06, 0.44, p) * Math.PI * 4; D.R2.y -= a * 0.03; D.LB.y += b * 0.17; D.LB.rx -= sm(0.46, 0.84, p) * Math.PI * 4; D.L2.y -= b * 0.03; D.R2.x -= hit(0.84, 0.9, 0.91, 1, p) * 0.17; D.L2.x += hit(0.84, 0.9, 0.91, 1, p) * 0.17; D.R2.rz += hit(0.84, 0.9, 0.91, 1, p) * 0.7; D.L2.rz -= hit(0.84, 0.9, 0.91, 1, p) * 0.7; }],
  key: [2.4, (p, D) => { const a = sm(0.02, 0.18, p) - sm(0.82, 1, p), i = hit(0.24, 0.36, 0.7, 0.8, p), t = sm(0.4, 0.5, p) - sm(0.58, 0.68, p); D.x -= a * 0.09; D.y += a * 0.06; D.ry += a * 0.5 - i * 0.35; D.z -= i * 0.1; D.rz += t * 1.57; D.rx += wob(0.5, p, 40, 18) * 0.05 + wob(0.68, p, 40, 18) * 0.05; }],
  ice: [2.4, (p, D) => { const a = sm(0.04, 0.24, p) - sm(0.78, 1, p); D.g.y += a * (0.1 + Math.sin(p * 13) * 0.012); D.g.ry += Math.sin(sm(0.1, 0.9, p) * Math.PI * 2) * 0.5; D.ry += a * 0.5; D.rz -= a * 0.35; D.x -= a * 0.07; }],
};
const kindOf = (k, t) => (isClaw(k, t) ? 'claw' : k === 'daggers' && (isKeySkin(t) || isIceSkin(t)) ? 'pair' : isKeySkin(t) ? 'key' : isIceSkin(t) ? 'ice' : null);
export const drawTime = (k, t) => { const q = kindOf(k, t); return X[q] ? X[q][0] : (A[k] ? A[k][0] : 0.55) + (q === 'key' ? 0.3 : q === 'ice' ? 0.1 : 0); };
export const showTime = (k, t) => { const q = kindOf(k, t); return q ? SHOW[q][0] : 0; };
const D = { L: {}, g: {}, R2: {}, L2: {}, RB: {}, LB: {} }; // RB, LB = only the blades of the right and left hand
const reset = () => { D.x = D.y = D.z = D.rx = D.ry = D.rz = 0; D.s = D.sx = 1; for (const o of [D.L, D.g, D.R2, D.L2, D.RB, D.LB]) o.x = o.y = o.z = o.rx = o.ry = o.rz = 0; D.g.sy = 1; return D; };
export function drawPose(k, p, subs, dt, vm, t) {
  reset();
  const q = kindOf(k, t);
  if (X[q]) { X[q][1](p, D, subs, dt, vm); return D; }
  if (A[k]) A[k][1](q === 'key' ? Math.min(1, p / 0.68) : p, D, subs, dt, vm); // key skins: first the weapon's own animation...
  if (q === 'key') { const i = hit(0.64, 0.72, 0.86, 0.96, p), u = sm(0.7, 0.77, p) - sm(0.84, 0.94, p); D.z -= i * 0.08; D.rz += u * 1.57; D.y += i * 0.02; } // ...then it turns like a key in a lock
  if (q === 'ice') { const u = back(0, 0.5, p, 1.6); D.s = Math.max(0.05, u); } // grows out of frost
  return D;
}
export function showPose(k, p, t) { const q = kindOf(k, t); reset(); if (q) SHOW[q][1](p, D); return D; }
