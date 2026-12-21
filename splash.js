// AD GAMES start screen: a soft lit backdrop, a glass card with the game's name and a Play button.
// Each game adds <script src="../splash.js" data-game="id" data-title="..." data-tag="..." data-c1="#hex" data-c2="#hex"></script>
(() => {
  const me = document.currentScript, d = me.dataset, root = new URL('./', me.src).href;
  const c1 = d.c1 || '#2bc8ff', c2 = d.c2 || '#8b5cff';
  const css = `
#adSplash{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;background:#05060a;color:#f5f7fb;
  font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased;
  transition:opacity .55s ease,filter .55s ease,transform .55s ease}
#adSplash.out{opacity:0;filter:blur(14px);transform:scale(1.04);pointer-events:none}
#adSplash .bg{position:absolute;inset:-8%;background:url('${root}assets/thumbs/${d.game}.jpg?v=9') center/cover;filter:blur(38px) saturate(1.35) brightness(.55);transform:scale(1.15)}
#adSplash .blob{position:absolute;width:62vmax;height:62vmax;border-radius:50%;filter:blur(70px);opacity:.55;mix-blend-mode:screen;animation:adFloat 16s ease-in-out infinite alternate}
#adSplash .b1{background:radial-gradient(circle,${c1},transparent 62%);left:-18vmax;top:-22vmax}
#adSplash .b2{background:radial-gradient(circle,${c2},transparent 62%);right:-20vmax;bottom:-24vmax;animation-duration:19s;animation-delay:-6s}
#adSplash .b3{background:radial-gradient(circle,#ffffff,transparent 60%);width:30vmax;height:30vmax;left:40%;top:8%;opacity:.12;animation-duration:23s}
#adSplash .sweep{position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.09) 50%,transparent 65%);background-size:250% 100%;animation:adSweep 7s ease-in-out infinite}
#adSplash .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 40%,rgba(0,0,0,.65))}
#adSplash .card{position:relative;width:min(420px,88vw);padding:30px 30px 26px;border-radius:30px;text-align:center;
  background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.18);
  backdrop-filter:blur(28px) saturate(1.6);-webkit-backdrop-filter:blur(28px) saturate(1.6);
  box-shadow:0 30px 80px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.25);animation:adIn .8s cubic-bezier(.2,.9,.25,1) both}
#adSplash .eb{display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.65);text-transform:uppercase}
#adSplash .eb img{width:22px;height:22px;border-radius:7px}
#adSplash .art{position:relative;margin:18px auto 18px;width:100%;aspect-ratio:16/9;border-radius:20px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.12);animation:adIn .9s .08s cubic-bezier(.2,.9,.25,1) both}
#adSplash .art img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.04);animation:adZoom 14s ease-in-out infinite alternate}
#adSplash .art:after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.28) 48%,transparent 60%);background-size:260% 100%;animation:adSweep 5s 1s ease-in-out infinite}
#adSplash h1{margin:0;font-size:clamp(30px,6vw,40px);font-weight:700;letter-spacing:-.025em;line-height:1.05;animation:adIn .9s .14s cubic-bezier(.2,.9,.25,1) both}
#adSplash p{margin:8px 0 0;font-size:15px;color:rgba(255,255,255,.7);animation:adIn .9s .2s cubic-bezier(.2,.9,.25,1) both}
#adSplash .play{margin-top:22px;width:100%;height:52px;border:0;border-radius:999px;background:#fff;color:#0b0d12;font-size:17px;font-weight:600;font-family:inherit;font-style:normal;letter-spacing:0;text-transform:none;text-shadow:none;cursor:pointer;
  box-shadow:0 10px 30px rgba(255,255,255,.18),0 0 0 6px rgba(255,255,255,.06);transition:transform .15s,box-shadow .2s;animation:adIn .9s .26s cubic-bezier(.2,.9,.25,1) both,adGlow 2.8s 1.2s ease-in-out infinite}
#adSplash .play:hover{transform:translateY(-1px) scale(1.015)}#adSplash .play:active{transform:scale(.97)}
#adSplash .home{display:inline-block;margin-top:14px;font-size:14px;color:rgba(255,255,255,.7);text-decoration:none;animation:adIn .9s .32s both}
#adSplash .home:hover{color:#fff}
#adSplash h1,#adSplash p,#adSplash a,#adSplash button{font-family:inherit;font-style:normal;text-transform:none;text-shadow:none;-webkit-text-stroke:0}
#adSplash .hint{position:absolute;bottom:22px;left:0;right:0;text-align:center;font-size:12px;color:rgba(255,255,255,.4);letter-spacing:.06em}
@keyframes adIn{from{opacity:0;transform:translateY(16px) scale(.97);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}
@keyframes adFloat{to{transform:translate(12vmax,8vmax) scale(1.15)}}
@keyframes adSweep{0%{background-position:130% 0}60%,100%{background-position:-30% 0}}
@keyframes adZoom{to{transform:scale(1.12)}}
@keyframes adGlow{50%{box-shadow:0 12px 36px rgba(255,255,255,.3),0 0 0 9px rgba(255,255,255,.08)}}
@media (prefers-reduced-motion:reduce){#adSplash *{animation:none!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'adSplash';
  el.innerHTML = `<div class="bg"></div><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="sweep"></div><div class="vig"></div>
  <div class="card"><div class="eb"><img src="${root}assets/logo-xmas.png" alt="">AD Games</div>
  <div class="art"><img src="${root}assets/thumbs/${d.game}.jpg?v=9" alt=""></div>
  <h1></h1><p></p><button class="play" type="button">Play</button><a class="home" href="${root}">◆ All games</a></div>
  <div class="hint">Press Enter or Space to play</div>`;
  el.querySelector('h1').textContent = d.title || document.title.split('·')[0].trim();
  el.querySelector('p').textContent = d.tag || '';
  const go = () => {
    if (el.classList.contains('out')) return;
    el.classList.add('out'); removeEventListener('keydown', key, true);
    setTimeout(() => el.remove(), 600);
  };
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); go(); } };
  el.querySelector('.play').onclick = go;
  addEventListener('keydown', key, true);
  const add = () => document.body.appendChild(el);
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
