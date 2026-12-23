// AD GAMES start screen: the game's art floating in 3D, a big glowing title, neon lights and a Play button.
// Each game adds <script src="../splash.js" data-game="id" data-title="..." data-tag="..." data-genre="..." data-c1="#hex" data-c2="#hex"></script>
(() => {
  const me = document.currentScript, d = me.dataset, root = new URL('./', me.src).href;
  const c1 = d.c1 || '#2bc8ff', c2 = d.c2 || '#8b5cff', art = `${root}assets/thumbs/${d.game}.jpg?v=13`;
  const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Lilita+One&display=swap'; document.head.appendChild(fl);
  const css = `
#adSplash{position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:#04050a;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased;transition:opacity .6s ease,filter .6s ease,transform .6s ease}
#adSplash.out{opacity:0;filter:blur(16px) brightness(1.6);transform:scale(1.06);pointer-events:none}
#adSplash *{box-sizing:border-box;font-style:normal;text-transform:none;-webkit-text-stroke:0}
#adSplash .bg{position:absolute;inset:-6%;background:url('${art}') center/cover;filter:blur(10px) saturate(1.5) brightness(.42);animation:adZoom 22s ease-in-out infinite alternate}
#adSplash .tint{position:absolute;inset:0;background:radial-gradient(80% 70% at 20% 30%,${c1}55,transparent 60%),radial-gradient(70% 70% at 85% 80%,${c2}66,transparent 60%),linear-gradient(90deg,rgba(3,4,9,.92) 0%,rgba(3,4,9,.55) 45%,rgba(3,4,9,.2) 100%)}
#adSplash .rays{position:absolute;left:50%;top:-60%;width:220vmax;height:220vmax;margin-left:-110vmax;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.07) 0deg 4deg,transparent 4deg 14deg);mask:radial-gradient(circle,#000 10%,transparent 55%);-webkit-mask:radial-gradient(circle,#000 10%,transparent 55%);animation:adSpin 60s linear infinite;mix-blend-mode:screen}
#adSplash .floor{position:absolute;left:-50%;right:-50%;bottom:-10%;height:55%;background-image:linear-gradient(${c1}88 2px,transparent 2px),linear-gradient(90deg,${c2}88 2px,transparent 2px);background-size:70px 70px;transform:perspective(500px) rotateX(70deg);transform-origin:bottom;mask:linear-gradient(transparent,#000 70%);-webkit-mask:linear-gradient(transparent,#000 70%);animation:adGrid 2.2s linear infinite;opacity:.55}
#adSplash .dots i{position:absolute;bottom:-10px;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 10px 2px ${c1};animation:adRise linear infinite;opacity:.8}
#adSplash .dots i:nth-child(3n){box-shadow:0 0 10px 2px ${c2}}
#adSplash .wrap{position:relative;z-index:2;height:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);align-items:center;gap:4vw;padding:0 6vw}
#adSplash .eb{display:inline-flex;align-items:center;gap:10px;padding:7px 14px 7px 8px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(10px);font-size:13px;font-weight:700;letter-spacing:.16em;color:rgba(255,255,255,.85);animation:adIn .8s both}
#adSplash .eb img{width:26px;height:26px;border-radius:8px}
#adSplash h1{margin:22px 0 0;font-family:'Lilita One',-apple-system,system-ui,sans-serif;font-weight:400;font-size:clamp(54px,8.4vw,128px);line-height:.92;letter-spacing:.01em;text-transform:uppercase!important;
  background:linear-gradient(180deg,#fff 0%,#fff 38%,${c1} 62%,${c2} 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 6px 0 rgba(0,0,0,.85)) drop-shadow(0 0 28px ${c1}88);transform:skewX(-6deg);animation:adIn .9s .08s both}
#adSplash .sub{margin-top:18px;font-size:clamp(16px,1.6vw,21px);color:rgba(255,255,255,.82);animation:adIn .9s .16s both}
#adSplash .chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;animation:adIn .9s .22s both}
#adSplash .chips span{padding:6px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.12em;background:${c1}26;border:1px solid ${c1}88;color:#fff}
#adSplash .chips span+span{background:${c2}26;border-color:${c2}88}
#adSplash .row{display:flex;align-items:center;gap:18px;margin-top:34px;animation:adIn .9s .3s both}
#adSplash .play{position:relative;overflow:hidden;height:66px;padding:0 46px 0 38px;border:0;border-radius:20px;cursor:pointer;color:#fff;font-family:'Lilita One',-apple-system,system-ui,sans-serif;font-size:30px;letter-spacing:.06em;
  background:linear-gradient(135deg,${c1},${c2});box-shadow:0 8px 0 rgba(0,0,0,.45),0 18px 50px ${c1}77,inset 0 2px 0 rgba(255,255,255,.45);text-shadow:0 3px 0 rgba(0,0,0,.35);transition:transform .15s;animation:adPulse 2.4s 1.2s ease-in-out infinite}
#adSplash .play:before{content:'▶';font-size:22px;margin-right:14px;vertical-align:3px}
#adSplash .play:after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.55) 48%,transparent 62%);background-size:260% 100%;animation:adSweep 3.2s 1s ease-in-out infinite}
#adSplash .play:hover{transform:translateY(-3px) scale(1.03)}#adSplash .play:active{transform:translateY(3px) scale(.98)}
#adSplash .home{color:rgba(255,255,255,.75);text-decoration:none;font-size:15px;font-weight:600;padding:12px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06)}
#adSplash .home:hover{color:#fff;background:rgba(255,255,255,.12)}
#adSplash .stage{perspective:1200px;animation:adIn 1s .12s both}
#adSplash .art{position:relative;border-radius:26px;transform:rotateY(-14deg) rotateX(6deg);transform-style:preserve-3d;transition:transform .25s ease-out;animation:adBob 6s ease-in-out infinite}
#adSplash .art:before{content:'';position:absolute;inset:-12%;background:radial-gradient(closest-side,${c1}aa,transparent),radial-gradient(closest-side at 80% 80%,${c2}aa,transparent);filter:blur(40px);z-index:-1;animation:adGlow 4s ease-in-out infinite alternate}
#adSplash .art img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:26px;box-shadow:0 40px 90px rgba(0,0,0,.7),0 0 0 2px rgba(255,255,255,.18),0 0 0 7px ${c1}44}
#adSplash .art .gl{position:absolute;inset:0;border-radius:26px;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.35) 46%,transparent 58%);background-size:260% 100%;animation:adSweep 4.5s .6s ease-in-out infinite;pointer-events:none}
#adSplash .art .rf{position:absolute;left:0;right:0;top:100%;height:40%;margin-top:10px;border-radius:26px;background:url('${art}') center bottom/cover;transform:scaleY(-1);opacity:.22;mask:linear-gradient(transparent 30%,#000);-webkit-mask:linear-gradient(transparent 30%,#000);filter:blur(2px)}
#adSplash .hint{position:absolute;z-index:2;bottom:20px;left:0;right:0;text-align:center;font-size:12px;letter-spacing:.14em;color:rgba(255,255,255,.45)}
@media (max-width:820px){#adSplash .wrap{grid-template-columns:1fr;align-content:center;gap:28px;text-align:center}#adSplash .stage{order:-1;max-width:520px;margin:0 auto;width:86%}#adSplash .row,#adSplash .chips{justify-content:center}#adSplash .art .rf{display:none}}
@keyframes adIn{from{opacity:0;transform:translateY(22px);filter:blur(8px)}to{opacity:1;filter:none}}
@keyframes adZoom{to{transform:scale(1.12) translate(-2%,1%)}}
@keyframes adSpin{to{transform:rotate(360deg)}}
@keyframes adGrid{to{background-position:0 70px}}
@keyframes adRise{to{transform:translateY(-110vh);opacity:0}}
@keyframes adSweep{0%{background-position:130% 0}60%,100%{background-position:-30% 0}}
@keyframes adBob{50%{translate:0 -12px}}
@keyframes adGlow{to{opacity:.6;transform:scale(1.08)}}
@keyframes adPulse{50%{box-shadow:0 8px 0 rgba(0,0,0,.45),0 22px 70px ${c2}aa,inset 0 2px 0 rgba(255,255,255,.45)}}
@media (prefers-reduced-motion:reduce){#adSplash *{animation:none!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'adSplash';
  let dots = ''; for (let i = 0; i < 26; i++) dots += `<i style="left:${(i * 37) % 100}%;animation-duration:${7 + (i * 13) % 9}s;animation-delay:-${(i * 7) % 11}s;transform:scale(${0.6 + (i % 4) * 0.3})"></i>`;
  el.innerHTML = `<div class="bg"></div><div class="rays"></div><div class="tint"></div><div class="floor"></div><div class="dots">${dots}</div>
  <div class="wrap"><div class="txt"><div class="eb"><img src="${root}assets/logo-xmas.png" alt="">AD GAMES</div><h1></h1><div class="sub"></div><div class="chips"></div>
  <div class="row"><button class="play" type="button">PLAY</button><a class="home" href="${root}">◆ All games</a></div></div>
  <div class="stage"><div class="art"><img src="${art}" alt=""><div class="gl"></div><div class="rf"></div></div></div></div>
  <div class="hint">PRESS ENTER OR SPACE TO PLAY</div>`;
  el.querySelector('h1').textContent = d.title || document.title.split('·')[0].trim();
  el.querySelector('.sub').textContent = d.tag || '';
  el.querySelector('.chips').innerHTML = (d.genre || '').split('|').filter(Boolean).map((g) => `<span>${g.replace(/[<>&]/g, '')}</span>`).join('');
  // the art leans toward the mouse
  const a = el.querySelector('.art');
  el.addEventListener('pointermove', (e) => { const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5; a.style.transform = `rotateY(${-14 + x * 16}deg) rotateX(${6 - y * 10}deg)`; });
  const go = () => { if (el.classList.contains('out')) return; el.classList.add('out'); removeEventListener('keydown', key, true); setTimeout(() => el.remove(), 650); };
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); go(); } };
  el.querySelector('.play').onclick = go;
  addEventListener('keydown', key, true);
  const add = () => document.body.appendChild(el);
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
