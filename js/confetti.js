// Big reward moments: a burst of confetti and a bouncy title card in the middle of the screen.
const COLS = ['#ffd21f', '#ff4f9a', '#3fd2ff', '#7dff5a', '#b06bff', '#ff8a1f', '#ffffff'];
let cv = null, ctx = null, bits = [], raf = 0;
function frame() {
  const W = cv.width, H = cv.height, dpr = cv._d;
  ctx.clearRect(0, 0, W, H);
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.vy += 900 * 0.016; b.vx *= 0.985; b.vy *= 0.985; b.x += b.vx * 0.016; b.y += b.vy * 0.016; b.r += b.vr * 0.016; b.t += 0.016;
    if (b.y > H / dpr + 40 || b.t > 4) { bits.splice(i, 1); continue; }
    ctx.save(); ctx.translate(b.x * dpr, b.y * dpr); ctx.rotate(b.r); ctx.scale(1, Math.cos(b.t * b.flip));
    ctx.fillStyle = b.c; ctx.fillRect(-b.w * dpr / 2, -b.h * dpr / 2, b.w * dpr, b.h * dpr); ctx.restore();
  }
  if (bits.length) raf = requestAnimationFrame(frame); else { raf = 0; cv.style.display = 'none'; }
}
export function confetti(n = 160, x = 0.5, y = 0.45) {
  if (typeof document === 'undefined') return;
  if (!cv) { cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998'; document.body.appendChild(cv); ctx = cv.getContext('2d'); }
  const d = Math.min(2, window.devicePixelRatio || 1); cv._d = d; cv.width = innerWidth * d; cv.height = innerHeight * d; cv.style.display = 'block';
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, s = 450 + Math.random() * 750;
    bits.push({ x: innerWidth * x, y: innerHeight * y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, w: 7 + Math.random() * 7, h: 4 + Math.random() * 5, c: COLS[(Math.random() * COLS.length) | 0], t: 0, flip: 4 + Math.random() * 8 });
  }
  if (!raf) raf = requestAnimationFrame(frame);
}
let card = null, hideT = 0;
export function rewardPop(title, sub = '', color = '#ffd21f') {
  if (typeof document === 'undefined') return;
  if (!card) {
    card = document.createElement('div'); card.className = 'sim-reward';
    card.innerHTML = '<div class="sim-rays"></div><div class="sim-rt"></div><div class="sim-rs"></div>';
    document.body.appendChild(card);
  }
  card.querySelector('.sim-rt').textContent = title; card.querySelector('.sim-rs').textContent = sub;
  card.style.setProperty('--rc', color);
  card.classList.remove('on'); void card.offsetWidth; card.classList.add('on');
  clearTimeout(hideT); hideT = setTimeout(() => card.classList.remove('on'), 2300);
  confetti();
}
