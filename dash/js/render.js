// Crown Dash — canvas renderer for the game and the editor.
import { B, DEF, T, CORRIDOR, SPEEDS, rotPt } from './objects.js';
import { drawPlayer } from './icons.js';
import { timeAtX } from './engine.js?v=5';
import { tone, world, chosen, Fx, pet, guide } from './worlds.js';

const ONCE = new Set(['pad', 'orb', 'coin', 'portal']);

export function hexToRgb(h) {
  h = String(h || '#000').replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgbStr = (c, a = 1) => a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => k < 0 ? mix(c, [0, 0, 0], -k) : mix(c, [255, 255, 255], k);

export class Renderer {
  constructor(canvas, opts = {}) {
    this.cv = canvas;
    this.bare = !!opts.bare;
    this.ctx = canvas.getContext('2d', this.bare ? { alpha: true } : { alpha: false, desynchronized: true });
    this.dprMax = 2;
    this.lowDetail = false;
    this.cache = new Map();
    this.parts = new Particles(600);
    this.fx = new Fx();
    this.rings = [];
    this.trail = [];
    this.vis = { cf: 0, cc: 0 };
    this.resize();
  }

  resize() {
    const dpr = Math.min(this.dprMax, window.devicePixelRatio || 1);
    const w = Math.max(1, this.cv.clientWidth), h = Math.max(1, this.cv.clientHeight);
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.W = this.cv.width; this.H = this.cv.height; this.dpr = dpr;
    this.cache.clear();
  }

  setLevel(level) {
    this.level = level;
    // sorted by left edge, with the once-index the engine uses
    let ci = 0;
    const list = [];
    for (const o of level.objs) {
      const d = DEF[o.t];
      const it = { o, d, idx: -1, cx: (o.x + 0.5) * B, cy: (o.y + 0.5) * B };
      if (ONCE.has(d.kind)) it.idx = ci++;
      const half = Math.max(d.w || 1, d.h || 1) * B / 2 + 50;
      it.l = it.cx - half; it.r = it.cx + half;
      list.push(it);
    }
    list.sort((a, b) => a.l - b.l);
    // which sides of a block are open: only those get a light edge
    const full = new Set(), at = (x, y) => Math.round(x * 2) + ',' + Math.round(y * 2);
    for (const it of list) if (it.d.kind === 'solid' && it.o.t !== T.SLAB && it.o.t !== T.THIN) full.add(at(it.o.x, it.o.y));
    for (const it of list) if (it.d.kind === 'solid') it.open = it.o.t === T.SLAB || it.o.t === T.THIN ? 15 : (full.has(at(it.o.x, it.o.y + 1)) ? 0 : 1) | (full.has(at(it.o.x + 1, it.o.y)) ? 0 : 2) | (full.has(at(it.o.x, it.o.y - 1)) ? 0 : 4) | (full.has(at(it.o.x - 1, it.o.y)) ? 0 : 8);
    this.objs = list;
    this.maxW = list.reduce((m, it) => Math.max(m, it.r - it.l), 0);
    // color channels
    const ch = { bg: [], gr: [], ln: [] };
    for (const o of level.objs) {
      const d = DEF[o.t];
      if (d.kind === 'trigger') ch[d.ch].push({ x: (o.x + 0.5) * B, c: hexToRgb(o.c || '#ffffff'), d: o.d == null ? 0.5 : +o.d });
    }
    this.channels = {};
    for (const k of ['bg', 'gr', 'ln']) {
      const arr = ch[k].sort((a, b) => a.x - b.x);
      let cur = hexToRgb(level[k]), lastT = -1e9, lastFrom = cur, lastTo = cur, lastD = 0;
      for (const t of arr) {
        t.time = timeAtX(level, t.x);
        const p = lastD > 0 ? Math.min(1, (t.time - lastT) / lastD) : 1;
        t.from = mix(lastFrom, lastTo, p);
        lastT = t.time; lastFrom = t.from; lastTo = t.c; lastD = t.d;
      }
      this.channels[k] = { base: hexToRgb(level[k]), list: arr };
    }
    this.trail.length = 0;
    this.parts.clear(); this.fx.clear(); this.rings.length = 0;
  }

  colorAt(k, x) {
    const c = this.channels[k], L = c.list;
    let lo = -1, hi = L.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].x <= x) lo = m; else hi = m - 1; }
    if (lo < 0) return c.base;
    const t = L[lo];
    if (t.d <= 0) return t.c;
    const p = Math.min(1, (timeAtX(this.level, x) - t.time) / t.d);
    return mix(t.from, t.c, Math.max(0, p));
  }

  // ---------------------------------------------------------------- frame
  // v: { camX, camY, viewH, px (x used for colors), player, used, time, pulse, attempt, checkpoints, editor }
  frame(v) {
    const ctx = this.ctx, W = this.W, H = this.H;
    const s = H / v.viewH; this.s = s;
    const camX = v.camX, camY = v.camY;
    const viewW = W / s;
    const X = x => (x - camX) * s, Y = y => H - (y - camY) * s;
    this.X = X; this.Y = Y;
    const colX = v.px != null ? v.px : camX + viewW * 0.3;
    const bg = tone(v.colors ? v.colors.bg : this.colorAt('bg', colX));
    const gr = tone(v.colors ? v.colors.gr : this.colorAt('gr', colX), true); this.gr = gr; this.bg = bg;
    const ln = v.colors ? v.colors.ln : this.colorAt('ln', colX);
    const pulse = v.pulse || 0;
    this.lnCss = rgbStr(ln);

    if (this.bare) {
      ctx.clearRect(0, 0, W, H); this.lnCss = rgbStr(ln); this.gr = [96, 136, 186];
      this.drawObjects(v, camX, viewW, s, ln, 0);
      return;
    }
    world(ctx, W, H, s, camX, camY, bg, v.time || 0, chosen('land') || 'w_hills', this.lowDetail);

    // corridor (moves smoothly)
    const tf = v.player ? v.player.cf : 0, tc = v.player ? v.player.cc : 0;
    const k = 1 - Math.exp(-(v.dt || 0.016) * 9);
    if (tc) { this.vis.cf += (tf - this.vis.cf) * k; this.vis.cc = this.vis.cc ? this.vis.cc + (tc - this.vis.cc) * k : tc + viewW; }
    else { this.vis.cf += (0 - this.vis.cf) * k; this.vis.cc = this.vis.cc ? this.vis.cc + (camY + v.viewH + 400 - this.vis.cc) * k : 0; if (this.vis.cc > camY + v.viewH + 300) this.vis.cc = 0; }
    if (v.editor) { this.vis.cf = 0; this.vis.cc = 0; }

    // objects
    this.drawObjects(v, camX, viewW, s, ln, pulse);

    // ground and ceiling
    this.drawGround(Y(this.vis.cf), H, gr, ln, camX, s, false);
    if (this.vis.cc) this.drawGround(Y(this.vis.cc), 0, gr, ln, camX, s, true);

    if (v.attempt && !v.editor) {
      const ax = X(v.attemptX || 150), ay = Y(170);
      if (ax > -400 * s / 2) {
        ctx.font = `800 ${Math.round(21 * s)}px Rubik, system-ui, sans-serif`;
        ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.92)';
        ctx.fillText('Attempt ' + v.attempt, ax, ay);
      }
    }
    if (v.checkpoints) for (const c of v.checkpoints) this.drawDiamond(X(c.x), Y(c.y), s);

    // trail + player
    if (v.guide) guide(ctx, X, Y, s, v.guide, camX, viewW);
    if (v.player) { this.fx.trail(v.player.x, v.player.y, v.dt || 0, !v.player.dead && !v.player.hidden); this.fx.draw(ctx, X, Y, s, v.dt || 0); if (!v.player.hidden && !v.editor) pet(ctx, X, Y, s, v.player, v.dt || 0, v.time || 0); }
    if (v.player && !v.player.hidden) this.drawPlayerAll(v.player, v, s);
    this.parts.draw(ctx, X, Y, s);
    this.drawRings(v.dt || 0.016, X, Y, s);
    if (v.editorOverlay) v.editorOverlay(ctx, X, Y, s, W, H);
  }

  drawGround(yLine, yEdge, gr, ln, camX, s, top) {
    const ctx = this.ctx, W = this.W;
    if (!top && yLine >= this.H) return;
    if (top && yLine <= 0) return;
    const y0 = Math.min(yLine, yEdge), y1 = Math.max(yLine, yEdge);
    const dir = top ? -1 : 1, U = s;
    ctx.fillStyle = rgbStr(shade(gr, -0.3)); ctx.fillRect(0, y0, W, y1 - y0);
    if (!this.lowDetail) { // big flat stones, one row lighter than the next
      const w = 90 * U, h = 34 * U, ox = -((camX * U) % (w * 2));
      for (let row = 0; row < 5; row++) { const y = yLine + dir * (9 * U + row * (h + 4 * U)); if (top ? y < y0 : y > y1) break; ctx.fillStyle = rgbStr(shade(gr, -0.2 - row * 0.07)); ctx.beginPath(); for (let x = ox - w * 2 + (row % 2) * w * 0.5; x < W + w; x += w + 4 * U) ctx.roundRect(x, top ? y - h : y, w, h, 4 * U); ctx.fill(); }
    }
    ctx.fillStyle = rgbStr(shade(gr, 0.16)); ctx.fillRect(0, top ? yLine - 9 * U : yLine, W, 9 * U);
    ctx.fillStyle = rgbStr(mix(gr, ln, 0.78)); ctx.fillRect(0, top ? yLine - 3 * U : yLine, W, 3 * U);
  }

  drawObjects(v, camX, viewW, s, ln, pulse) {
    const ctx = this.ctx, X = this.X, Y = this.Y, objs = this.objs;
    if (!objs) return;
    const L = camX - 60, R = camX + viewW + 60;
    // binary search first object that might be visible
    let lo = 0, hi = objs.length;
    const minL = L - this.maxW;
    while (lo < hi) { const m = (lo + hi) >> 1; if (objs[m].l < minL) lo = m + 1; else hi = m; }
    const used = v.used, hs = B / 2 * s, t = v.time || 0;
    const blocks = [], hazards = [], others = [], deco = [];
    for (let i = lo; i < objs.length; i++) {
      const it = objs[i];
      if (it.l > R) break;
      if (it.r < L) continue;
      const k = it.d.kind;
      if (k === 'solid') blocks.push(it);
      else if (k === 'hazard') hazards.push(it);
      else if (k === 'deco') deco.push(it);
      else if ((k === 'trigger' || k === 'start') && !v.editor) continue;
      else others.push(it);
    }
    const lw = Math.max(1, s * 1.6);
    const lnc = rgbStr(ln);

    // deco (behind)
    for (const it of deco) this.drawDeco(it, X(it.cx), Y(it.cy), s, ln, pulse, t);

    // blocks: a dark body, a lighter face and a light edge where the block is open
    const gr = this.gr || [40, 60, 90], body = rgbStr(shade(gr, -0.62)), fc = rgbStr(shade(gr, -0.46)), lite = rgbStr(mix(shade(gr, 0.3), ln, 0.45)), side = rgbStr(shade(gr, -0.12)), e = 2.6 * s, tp4 = 5 * s;
    const P1 = new Path2D(), P2 = new Path2D(), P3 = new Path2D(), P4 = new Path2D(), G1 = new Path2D();
    for (const it of blocks) {
      const [l, r, b, tp] = this.rectOf(it), x = X(l), y = Y(tp), w = (r - l) * s, h = (tp - b) * s, o = it.open == null ? 15 : it.open;
      if (it.o.t === T.GLASS) { G1.rect(x + e, y + e, w - e * 2, h - e * 2); P3.rect(x, y, w, e); P3.rect(x, y + h - e, w, e); P3.rect(x, y, e, h); P3.rect(x + w - e, y, e, h); continue; }
      P1.rect(x - 0.4, y - 0.4, w + 0.8, h + 0.8);
      if (it.o.t === T.BRICK) { const k = 1.4 * s; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) P2.rect(x + i * w / 2 + k, y + j * h / 2 + k, w / 2 - k * 2, h / 2 - k * 2); }
      else if (it.o.t !== T.PILLAR && h > 8 * s) P2.roundRect(x + 1.5 * s, y + 1.5 * s, w - 3 * s, h - 3 * s, 2.4 * s);
      if (o & 1) P3.rect(x - 0.4, y, w + 0.8, Math.min(tp4, h * 0.6)); if (o & 2) P4.rect(x + w - e, y, e, h); if (o & 8) P4.rect(x, y, e, h); if (o & 4) P4.rect(x, y + h - e, w, e);
    }
    ctx.fillStyle = body; ctx.fill(P1); ctx.fillStyle = fc; ctx.fill(P2); ctx.fillStyle = side; ctx.fill(P4); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill(G1); ctx.fillStyle = lite; ctx.fill(P3);

    // spikes and saws: bright steel, so they are easy to see in every world
    const S1 = new Path2D(), S2 = new Path2D(), S0 = new Path2D();
    for (const it of hazards) {
      const ty = it.o.t;
      if (ty === T.SAW || ty === T.BIG_SAW) { this.drawSaw(it, X(it.cx), Y(it.cy), s, ln, t); continue; }
      const cx = X(it.cx), cy = Y(it.cy), r = it.o.r & 3, q = (P, pts) => { pts.forEach(([a, b], j) => { const p = rotPt(a, b, r); P[j ? 'lineTo' : 'moveTo'](cx + p[0] * s, cy - p[1] * s); }); P.closePath(); };
      const tri = (x0, x1, y0, y1) => { const m = (x0 + x1) / 2; q(S0, [[x0, y0], [m, y1], [x1, y0]]); q(S1, [[x0, y0], [m, y1], [m + (x1 - x0) * 0.12, y0]]); q(S2, [[m + (x1 - x0) * 0.12, y0], [m, y1], [x1, y0]]); };
      if (ty === T.SPIKE) tri(-14, 14, -15, 14); else if (ty === T.SMALL_SPIKE) tri(-12, 12, -15, -1); else for (let j = 0; j < 4; j++) tri(-15 + j * 7.5, -7.5 + j * 7.5, -15, -6);
    }
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#17191f'; ctx.lineWidth = 3.4 * s; ctx.stroke(S0); ctx.fillStyle = '#f2f0ea'; ctx.fill(S1); ctx.fillStyle = '#a9b1c0'; ctx.fill(S2);

    // pads, orbs, portals, coins, triggers
    for (const it of others) {
      const k = it.d.kind, x = X(it.cx), y = Y(it.cy);
      const isUsed = used && it.idx >= 0 && used[it.idx];
      if (k === 'pad') this.drawPad(it, x, y, s, isUsed, t);
      else if (k === 'orb') this.drawOrb(it, x, y, s, isUsed, pulse, t);
      else if (k === 'portal') this.drawPortal(it, x, y, s);
      else if (k === 'coin') { if (!isUsed) this.drawCoin(x, y, s, t, v.coinGhost && v.coinGhost(it.idx)); }
      else if (k === 'trigger') this.drawTrigger(it, x, y, s);
      else if (k === 'start') this.drawStart(x, y, s);
    }
  }

  rectOf(it) {
    const h = it.d.hit; let { x0, y0, x1, y1 } = h;
    if (it.o.r && it.d.rot) {
      const a = rotPt(x0, y0, it.o.r), b = rotPt(x1, y1, it.o.r);
      x0 = Math.min(a[0], b[0]); x1 = Math.max(a[0], b[0]); y0 = Math.min(a[1], b[1]); y1 = Math.max(a[1], b[1]);
    }
    return [it.cx + x0, it.cx + x1, it.cy + y0, it.cy + y1];
  }

  drawSaw(it, x, y, s, ln, t) {
    const ctx = this.ctx, R = it.d.vr * s, n = it.o.t === T.BIG_SAW ? 14 : 10;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 5 * (it.o.x % 2 ? 1 : -1));
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = i % 2 ? R * 0.78 : R; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#17191f'; ctx.lineWidth = 3 * s; ctx.stroke(); ctx.fillStyle = '#d3d7df'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, 7); ctx.fillStyle = '#9aa2b1'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, 7); ctx.fillStyle = '#c0c6d1'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.17, 0, 7); ctx.fillStyle = '#17191f'; ctx.fill(); ctx.fillStyle = '#7d8595'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 2.094) * R * 0.34, Math.sin(i * 2.094) * R * 0.34, R * 0.07, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  drawPad(it, x, y, s, used, t) {
    const ctx = this.ctx, r = it.o.r & 3;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r * Math.PI / 2);
    const w = 13 * s, base = 15 * s;
    ctx.globalAlpha = used ? 0.55 : 1;
    ctx.fillStyle = it.d.col;
    ctx.beginPath(); ctx.moveTo(-w, base); ctx.quadraticCurveTo(0, base - 12 * s, w, base); ctx.closePath(); ctx.fill();
    if (!this.lowDetail) {
      ctx.fillStyle = '#17191f'; ctx.globalAlpha = 1; ctx.fillRect(-w - 1.5 * s, base - 2.4 * s, w * 2 + 3 * s, 2.4 * s); ctx.globalAlpha = (used ? 0.1 : 0.22) * (0.7 + 0.3 * Math.sin(t * 8));
      const g = ctx.createLinearGradient(0, base, 0, base - 26 * s);
      g.addColorStop(0, it.d.col); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-w, base - 26 * s, w * 2, 26 * s);
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  drawOrb(it, x, y, s, used, pulse, t) {
    const ctx = this.ctx, col = it.d.col;
    const r = 12 * s * (1 + pulse * 0.18);
    if (!this.lowDetail) {
      const key = 'og' + col + Math.round(s * 10);
      let spr = this.cache.get(key);
      if (!spr) {
        const sz = Math.ceil(34 * s * 2);
        spr = new OffscreenCanvasOr(sz, sz);
        const c = spr.getContext('2d'), g = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
        g.addColorStop(0, col + 'aa'); g.addColorStop(0.45, col + '55'); g.addColorStop(1, col + '00');
        c.fillStyle = g; c.fillRect(0, 0, sz, sz);
        this.cache.set(key, spr);
      }
      ctx.globalAlpha = used ? 0.1 : 0.4;
      ctx.drawImage(spr, x - spr.width / 2, y - spr.height / 2);
      ctx.globalAlpha = 1;
    }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = col; ctx.globalAlpha = used ? 0.5 : 1; ctx.fill();
    ctx.lineWidth = Math.max(1, s * 2); ctx.strokeStyle = it.o.t === T.ORB_K ? '#888' : '#fff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1, s * 1.2); ctx.stroke();
    ctx.globalAlpha = 1;
    // spinning ring
    if (!used) {
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, t * 3, t * 3 + 1.6); ctx.moveTo(x + Math.cos(t * 3 + Math.PI) * r * 1.45, y + Math.sin(t * 3 + Math.PI) * r * 1.45);
      ctx.arc(x, y, r * 1.45, t * 3 + Math.PI, t * 3 + Math.PI + 1.6);
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, s * 1.4); ctx.stroke();
    }
  }

  drawPortal(it, x, y, s) {
    const ctx = this.ctx, d = it.d;
    const key = 'p' + it.o.t + '_' + Math.round(s * 100);
    let spr = this.cache.get(key);
    if (!spr) {
      const speed = d.eff.speed !== undefined;
      const w = Math.ceil((speed ? 34 : 44) * s), h = Math.ceil((speed ? 64 : 100) * s);
      spr = new OffscreenCanvasOr(w + 8, h + 8);
      const c = spr.getContext('2d');
      c.translate((w + 8) / 2, (h + 8) / 2);
      if (speed) {
        const n = d.eff.speed + 1;
        c.lineJoin = 'round'; c.lineCap = 'round';
        for (let i = 0; i < Math.min(n, 4); i++) {
          const ox = (i - (Math.min(n, 4) - 1) / 2) * 8 * s;
          c.beginPath(); c.moveTo(ox - 5 * s, -20 * s); c.lineTo(ox + 6 * s, 0); c.lineTo(ox - 5 * s, 20 * s);
          c.strokeStyle = '#000'; c.lineWidth = 9 * s; c.stroke();
          c.strokeStyle = d.col; c.lineWidth = 5 * s; c.stroke();
        }
        if (d.eff.speed === 0) { c.beginPath(); c.moveTo(4 * s, -20 * s); c.lineTo(-7 * s, 0); c.lineTo(4 * s, 20 * s); c.strokeStyle = '#000'; c.lineWidth = 9 * s; c.stroke(); c.strokeStyle = d.col; c.lineWidth = 5 * s; c.stroke(); }
      } else {
        const rx = 11 * s, ry = 45 * s;
        const g = c.createLinearGradient(-rx, 0, rx, 0);
        g.addColorStop(0, d.col + '00'); g.addColorStop(0.5, d.col + '66'); g.addColorStop(1, d.col + '00');
        c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fill();
        c.lineWidth = 6 * s; c.strokeStyle = '#000'; c.stroke();
        c.lineWidth = 3.6 * s; c.strokeStyle = d.col; c.stroke();
        c.beginPath(); c.ellipse(0, 0, rx * 0.55, ry * 0.86, 0, 0, 7); c.lineWidth = 1.6 * s; c.strokeStyle = '#ffffffaa'; c.stroke();
        // little marker that tells which portal it is
        c.fillStyle = '#fff'; c.font = `900 ${Math.round(11 * s)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const lab = { 50: '▼', 51: '▲', 52: '•', 53: '●' }[it.o.t];
        if (lab) { c.lineWidth = 3 * s; c.strokeStyle = '#000'; c.strokeText(lab, 0, 0); c.fillText(lab, 0, 0); }
      }
      this.cache.set(key, spr);
    }
    ctx.drawImage(spr, x - spr.width / 2, y - spr.height / 2);
  }

  drawCoin(x, y, s, t, ghost) {
    const ctx = this.ctx, r = 12 * s, k = Math.cos(t * 2.6);
    ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.15, Math.abs(k)), 1);
    ctx.globalAlpha = ghost ? 0.4 : 1;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#f4c21f'; ctx.fill();
    ctx.lineWidth = Math.max(1, s * 2); ctx.strokeStyle = '#7a4d00'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, 7); ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = Math.max(1, s); ctx.stroke();
    // crown
    ctx.fillStyle = '#b37400'; const c = r * 0.5;
    ctx.beginPath(); ctx.moveTo(-c, c * 0.5); ctx.lineTo(-c, -c * 0.4); ctx.lineTo(-c * 0.5, 0); ctx.lineTo(0, -c * 0.7); ctx.lineTo(c * 0.5, 0); ctx.lineTo(c, -c * 0.4); ctx.lineTo(c, c * 0.5); ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }

  drawDeco(it, x, y, s, ln, pulse, t) {
    const ctx = this.ctx, ty = it.o.t, h = 15 * s;
    ctx.save(); ctx.translate(x, y); ctx.rotate((it.o.r & 3) * Math.PI / 2);
    ctx.strokeStyle = rgbStr(ln, 0.55); ctx.lineWidth = Math.max(1, s * 1.6); ctx.lineJoin = 'round';
    if (ty === T.D_ARROW) { ctx.beginPath(); ctx.moveTo(-h * 0.5, -h * 0.7); ctx.lineTo(h * 0.4, 0); ctx.lineTo(-h * 0.5, h * 0.7); ctx.stroke(); }
    else if (ty === T.D_DOT) {
      const r = h * (0.35 + pulse * 0.2);
      
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = rgbStr(ln, 0.9); ctx.fill();
    }
    else if (ty === T.D_OUTLINE) { ctx.strokeStyle = rgbStr(ln, 0.3); ctx.strokeRect(-h * 0.85, -h * 0.85, h * 1.7, h * 1.7); }
    else if (ty === T.D_CHAIN) {
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = Math.max(1, s * 2.2);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, -h + h * 0.33 + i * h * 0.66, h * 0.16, h * 0.3, 0, 0, 7); ctx.stroke(); }
    }
    else if (ty === T.D_CROSS) { ctx.beginPath(); ctx.moveTo(-h * 0.5, -h * 0.5); ctx.lineTo(h * 0.5, h * 0.5); ctx.moveTo(h * 0.5, -h * 0.5); ctx.lineTo(-h * 0.5, h * 0.5); ctx.stroke(); }
    else if (ty === T.D_GLOW) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 2.4); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-h * 2.4, -h * 2.4, h * 4.8, h * 4.8); }
    ctx.restore();
  }

  drawTrigger(it, x, y, s) {
    const ctx = this.ctx, r = 11 * s;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = it.o.c || '#fff'; ctx.fill();
    ctx.lineWidth = Math.max(1, s * 1.5); ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.fillStyle = '#000'; ctx.font = `900 ${Math.round(9 * s)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText({ bg: 'BG', gr: 'G', ln: 'L' }[it.d.ch], x, y + s * 0.5);
  }

  drawStart(x, y, s) {
    const ctx = this.ctx, h = 13 * s;
    ctx.beginPath(); ctx.moveTo(x - h * 0.7, y - h); ctx.lineTo(x + h, y); ctx.lineTo(x - h * 0.7, y + h); ctx.closePath();
    ctx.fillStyle = '#63cc3c'; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(1, s * 1.6); ctx.stroke();
  }

  drawDiamond(x, y, s) {
    const ctx = this.ctx, h = 10 * s;
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.7, y); ctx.lineTo(x, y + h); ctx.lineTo(x - h * 0.7, y); ctx.closePath();
    ctx.fillStyle = '#63cc3c'; ctx.fill(); ctx.strokeStyle = '#063'; ctx.lineWidth = Math.max(1, s * 1.5); ctx.stroke();
  }

  // ---------------------------------------------------------------- player
  drawPlayerAll(p, v, s) {
    const ctx = this.ctx, X = this.X, Y = this.Y;
    const icon = v.icon || { c1: '#7dff4d', c2: '#38c8ff', d: 0 };
    // trail
    const tr = this.trail;
    if (!p.dead && (p.mode === 4 || p.mode === 1 || p.mode === 3 || p.mode === 7 || p.mode === 2)) {
      tr.push(p.x, p.y);
      const maxPts = p.mode === 4 ? 160 : 40;
      if (tr.length > maxPts * 2) tr.splice(0, tr.length - maxPts * 2);
    } else if (!p.dead) tr.length = 0;
    if (tr.length > 4) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (p.mode === 4) {
        ctx.beginPath(); ctx.moveTo(X(tr[0]), Y(tr[1]));
        for (let i = 2; i < tr.length; i += 2) ctx.lineTo(X(tr[i]), Y(tr[i + 1]));
        ctx.strokeStyle = icon.c2; ctx.globalAlpha = 0.25; ctx.lineWidth = 11 * s * (p.mini ? 0.6 : 1); ctx.stroke();
        ctx.globalAlpha = 1; ctx.strokeStyle = icon.c1; ctx.lineWidth = 5 * s * (p.mini ? 0.6 : 1); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 * s; ctx.stroke();
      } else if (!this.lowDetail) {
        const n = tr.length / 2;
        for (let i = 1; i < n; i++) {
          ctx.beginPath(); ctx.moveTo(X(tr[i * 2 - 2]), Y(tr[i * 2 - 1])); ctx.lineTo(X(tr[i * 2]), Y(tr[i * 2 + 1]));
          ctx.strokeStyle = icon.c2; ctx.globalAlpha = (i / n) * 0.5; ctx.lineWidth = 7 * s * (i / n); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (p.dead) return;
    const size = 30 * s * (p.mini ? 0.6 : 1);
    ctx.save();
    ctx.translate(X(p.x), Y(p.y));
    // squash on landing, stretch while flying up or falling fast (cube, ball, robot, spider)
    if (!this.lowDetail && (p.mode === 0 || p.mode === 2 || p.mode === 5 || p.mode === 6)) {
      const g = !!p.ground;
      if (g && this._wasG === false) { this._sq = 0.22; for (let i = 0; i < 7; i++) this.parts.emit(p.x + (Math.random() - 0.5) * 24, p.y - 14 * (p.grav || 1), (Math.random() - 0.5) * 140, 40 + Math.random() * 60, 0.35, 3 + Math.random() * 3, 'rgba(255,255,255,0.8)', 200); }
      this._wasG = g; this._sq = (this._sq || 0) * 0.82;
      const st = g ? 0 : Math.min(0.12, Math.abs(p.vy || 0) / 9000);
      const sx = 1 + this._sq - st * 0.7, sy = 1 - this._sq + st;
      ctx.translate(0, size * 0.5 * (1 - sy) * (p.grav === -1 ? -1 : 1) * (g ? 1 : 0)); ctx.scale(sx, sy);
    }
    if (p.grav === -1 && p.mode !== 0 && p.mode !== 2 && p.mode !== 4) ctx.scale(1, -1);
    if (p.mode === 4 && p.grav === -1) ctx.scale(1, 1);
    ctx.rotate(p.angle || 0);
    drawPlayer(ctx, p.mode, size, icon.c1, icon.c2, icon.d, p.phase || 0, !p.ground);
    ctx.restore();
    // ship fire
    if ((p.mode === 1) && !this.lowDetail && p.held) this.parts.emit(p.x - 16, p.y - 4 * p.grav, -120 - Math.random() * 80, (Math.random() - 0.5) * 60, 0.25, 4, '#ffb13b');
  }

  ring(x, y, color, r0 = 10, r1 = 60, dur = 0.35, width = 4) { this.rings.push({ x, y, color, r0, r1, dur, t: 0, width }); }
  drawRings(dt, X, Y, s) {
    const ctx = this.ctx;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) { this.rings.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(X(r.x), Y(r.y), (r.r0 + (r.r1 - r.r0) * k) * s, 0, 7);
      ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = r.width * s * (1 - k * 0.6); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  explode(x, y, c1, c2) {
    if (this.fx.crash(x, y)) { this.ring(x, y, '#fff', 5, 80, 0.4, 4); return; }
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 420;
      this.parts.emit(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.5 + Math.random() * 0.5, 3 + Math.random() * 6, i % 3 === 0 ? '#fff' : i % 2 ? c1 : c2, 600);
    }
    this.ring(x, y, '#fff', 5, 90, 0.45, 5);
    this.ring(x, y, c1, 5, 60, 0.35, 8);
  }
}

// small particle system with fixed storage
class Particles {
  constructor(n) {
    this.n = n; this.x = new Float32Array(n); this.y = new Float32Array(n); this.vx = new Float32Array(n); this.vy = new Float32Array(n);
    this.life = new Float32Array(n); this.max = new Float32Array(n); this.size = new Float32Array(n); this.g = new Float32Array(n); this.col = new Array(n);
    this.i = 0;
  }
  clear() { this.life.fill(0); }
  emit(x, y, vx, vy, life, size, col, g = 0) {
    const i = this.i; this.i = (i + 1) % this.n;
    this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.life[i] = life; this.max[i] = life; this.size[i] = size; this.col[i] = col; this.g[i] = g;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt; this.vy[i] -= this.g[i] * dt;
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt;
    }
  }
  draw(ctx, X, Y, s) {
    for (let i = 0; i < this.n; i++) {
      const l = this.life[i]; if (l <= 0) continue;
      const k = l / this.max[i], sz = this.size[i] * s * (0.4 + 0.6 * k);
      ctx.globalAlpha = Math.min(1, k * 1.4); ctx.fillStyle = this.col[i];
      ctx.fillRect(X(this.x[i]) - sz / 2, Y(this.y[i]) - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
  }
}

function OffscreenCanvasOr(w, h) {
  const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c;
}
function hexA(h, a) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return `rgba(255,255,255,${a})`; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
