// Christmas look: falling snow on the menu, a Santa hat on the logo, lights on the tab bar.
// Switch it all off with window.XMAS = false in brand.js.
(function () {
  if (window.XMAS === false) return;
  document.documentElement.classList.add('xmas');
  document.addEventListener('DOMContentLoaded', () => {
    const menu = document.getElementById('menu');
    if (!menu) return;
    // Santa hat on the logo
    const row = menu.querySelector('.brandrow');
    if (row) {
      row.classList.add('has-hat');
      row.insertAdjacentHTML('afterbegin', `<svg class="santa-hat" viewBox="0 0 64 52" aria-hidden="true"><path d="M8 40 C14 18 30 4 50 8 C56 10 58 18 56 26 C50 20 40 20 34 26 C28 32 24 38 22 42 Z" fill="#e23b3b" stroke="#000" stroke-width="3" stroke-linejoin="round"/><rect x="4" y="36" width="42" height="12" rx="6" fill="#fff" stroke="#000" stroke-width="3"/><circle cx="56" cy="28" r="7" fill="#fff" stroke="#000" stroke-width="3"/></svg>`);
      const tag = row.querySelector('[data-brand-tag]');
      if (tag) setTimeout(() => (tag.textContent = '❄ HOLIDAYS ❄'), 0);
    }
    // lights along the tab bar
    const bar = document.getElementById('tabbar');
    if (bar) {
      const l = document.createElement('div');
      l.className = 'xmas-lights';
      l.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="--d:${(i % 4) * 0.35}s" class="c${i % 4}"></i>`).join('');
      bar.parentNode.insertBefore(l, bar);
    }
    // falling snow
    const cv = document.createElement('canvas');
    cv.className = 'xmas-snow';
    menu.appendChild(cv);
    const g = cv.getContext('2d');
    let W = 0, H = 0, flakes = [];
    const size = () => { W = cv.width = menu.clientWidth; H = cv.height = menu.clientHeight; const n = Math.min(160, Math.round((W * H) / 9000)); flakes = Array.from({ length: n }, () => mk(true)); };
    const mk = (any) => ({ x: Math.random() * W, y: any ? Math.random() * H : -6, r: 1 + Math.random() * 2.6, s: 0.4 + Math.random() * 1.1, w: Math.random() * 6.28 });
    size();
    addEventListener('resize', size);
    let last = performance.now();
    (function loop(t) {
      const dt = Math.min(50, t - last) / 16.7; last = t;
      if (!menu.classList.contains('hidden') && menu.getClientRects().length) {
        if (cv.width !== menu.clientWidth || cv.height !== menu.clientHeight) size();
        g.clearRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.85)';
        for (const f of flakes) {
          f.y += f.s * dt; f.w += 0.02 * dt; f.x += Math.sin(f.w) * 0.4 * dt;
          if (f.y > H + 6) Object.assign(f, mk(false));
          g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill();
        }
      }
      requestAnimationFrame(loop);
    })(last);
  });
})();
