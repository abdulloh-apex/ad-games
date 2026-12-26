// Storm Fists: the Grand Finals. Big film-like attacks that any power can use on the R key. Each one opens its own world around both fighters; one file each (g_*.js).
// They are written with the tools of Skybreak (skybreak/realm.js): a stage where x runs from the attacker to the other one, a clock (at, tw, go) and a camera (cam).
import { THREE, U, C, clamp, damp, V3 } from '../skybreak/base.js';
import { LIVE, kill, warm } from '../skybreak/realm.js'; import { noFlares } from '../skybreak/cine.js';
import * as mirror from './g_mirror.js';
// n name, d what happens, i picture for the button, c and c2 colours, m the file
export const GRAND = {
  f_mirror: { n: 'Broken Sky', d: 'One cut and the whole world breaks like a mirror. Ten of you step out of the glass', i: 'M12 2l7 4 2 8-6 8H8l-5-7 2-9zM12 9l-7-3M12 9l9 5M12 9l-4 13M12 9l3 13', c: 0x9fd4ff, c2: 0x2348c4, m: mirror },
};
export const IDS = Object.keys(GRAND), ready = (id) => !!(GRAND[id] && GRAND[id].ok);
const JOB = {}; export const load = (id, X) => (JOB[id] ||= (async () => { const g = GRAND[id]; await g.m.load(X); g.ok = true; if (g.m.warm) await warm(X, g.m.warm).catch(() => {}); return true; })().catch((e) => { delete JOB[id]; console.warn('grand', id, e); return false; }));
// what an attack sees of the game. H holds the few things only game.js knows
export function host(H) {
  let dim = 0, dimV = 0; const cam = H.cam;
  const X = {
    scene: H.scene, cam, r: H.S.r, S: H.S, fx: H.fx, post: H.post, F: H.G, ts: 1, get me() { return H.me(); }, sound: H.sound, shake: (a) => H.G.shake(a * 0.75), dim(k) { dim = k; }, toCam: (p) => V3(cam.position.x - p.x, cam.position.y - p.y, cam.position.z - p.z).normalize(), uv(p) { const q = V3(p.x, p.y, p.z).project(cam); return [q.x * 0.5 + 0.5, q.y * 0.5 + 0.5]; }, own: H.own,
    place: { off: false, skK: { value: 2 }, floor: (x, z) => H.floor(x, z), near: H.near, show: H.show, look: H.look, crater(x, z, r) { H.fx.crater(x, z, r, { T: 5 }); }, float(x, y, z, n, h) { H.fx.rocks(n, x, y, z, { v: 1.2, up: h * 2.4, s: 0.2, hang: 1.2, c: 0x8d8a96 }); }, L: { dust: 0xd9d2da } },
    // the camera: shot(f) with f(k, t, o) writing o.p, o.l, o.fov, o.roll
    view: { p: cam.position, l: V3(0, 0, 0), cut: null, fov: 60, shot(f, T = 99, o = {}) { this.soft = o.soft ? { t: 0, T: o.soft, p: cam.position.clone(), l: this.l.clone(), fov: this.fov, roll: this.roll || 0 } : null; this.cut = { f, T, t: 0, o: { p: V3(0, 0, 0), l: V3(0, 0, 0), fov: 50, roll: 0 } }; }, end() { this.cut = null; } },
    gen: null, id: null,
    start(id, a, t) { X.id = id; dim = dimV = 0; X.view.cut = null; X.view.l.copy(a.p); X.gen = GRAND[id].m.run(X, a, t); },
    // one step of the attack. Says false when it is over
    step(dt) { const L = LIVE.s; if (!X.gen) return false; if (dt > 0) { U.T.value += dt; const q = X.gen.next(dt); if (q.done) { X.gen = null; return false; } if (LIVE.s && LIVE.s.step) LIVE.s.step(dt); } void L; return true; },
    look(dt) { const v = X.view, c = v.cut; dimV = damp(dimV, dim, 9, dt); H.post.u.dk.value = dimV; if (!c) return false; c.t += dt; c.f(Math.min(1, c.t / c.T), c.t, c.o); let { p, l, fov, roll } = c.o; roll ||= 0; if (v.soft) { const s = v.soft; s.t += dt; const k = Math.min(1, s.t / s.T), e = k * k * (3 - 2 * k); p = s.p.clone().lerp(p, e); l = s.l.clone().lerp(l, e); fov = s.fov + (fov - s.fov) * e; roll = s.roll + (roll - s.roll) * e; if (k >= 1) v.soft = null; } v.l.copy(l); v.fov = fov; v.roll = roll; v.at = { p: p.clone(), l: l.clone(), fov, roll }; return true; },
    stop() { X.gen = null; X.view.cut = null; kill(); noFlares(); H.post.u.dk.value = 0; H.show(true); dim = dimV = 0; },
  };
  X.G = X; return X;
}
void THREE; void C; void clamp;
