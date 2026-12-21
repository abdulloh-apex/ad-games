/*
 From Uiverse.io by Nawsome - https://uiverse.io/Nawsome/spicy-wolverine-85
 MIT License, Copyright (c) Nawsome
 Adapted for AD GAMES: class names scoped (adl-), colors follow each game, shown while the page loads
 and whenever the connection is slow or offline.
*/
(() => {
  if (window.ADLoader) return;
  const c1 = 'var(--adl1,#ff3dd2)', c2 = 'var(--adl2,#2bc8ff)';
  const css = `
.adl-wrap{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(70vmax 60vmax at 50% 40%,#1a1440,#070815 70%);transition:opacity .45s;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif}
.adl-wrap.adl-off{opacity:0;pointer-events:none}
.adl-mini{position:fixed;right:16px;bottom:16px;z-index:2147483001;display:flex;align-items:center;gap:14px;padding:12px 18px 12px 14px;border-radius:18px;background:rgba(10,12,28,.86);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(10px);box-shadow:0 12px 40px rgba(0,0,0,.45);transition:opacity .3s,transform .3s;font-family:inherit}
.adl-mini.adl-off{opacity:0;transform:translateY(12px);pointer-events:none}
.adl-mini .adl-loader{transform:scale(.42);margin:-28px -20px -28px -20px}
.adl-box{display:flex;flex-direction:column;align-items:center;gap:26px}
.adl-txt{color:#fff;font-weight:900;letter-spacing:.22em;font-size:13px;text-transform:uppercase;opacity:.9}
.adl-sub{color:#9aa6c8;font-weight:700;font-size:12px;letter-spacing:.06em;margin-top:-16px;min-height:16px}
.adl-mini .adl-txt{letter-spacing:.12em;font-size:12px}
.adl-loader{position:relative;width:75px;height:100px}
.adl-bar{position:absolute;bottom:0;width:10px;height:50%;border-radius:3px;background:linear-gradient(180deg,${c2},${c1});transform-origin:center bottom;box-shadow:0 0 12px var(--adl1,#ff3dd2),1px 1px 0 rgba(0,0,0,.2)}
.adl-bar:nth-child(1){left:0;transform:scale(1,.2);animation:adlBar1 4s infinite}
.adl-bar:nth-child(2){left:15px;transform:scale(1,.4);animation:adlBar2 4s infinite}
.adl-bar:nth-child(3){left:30px;transform:scale(1,.6);animation:adlBar3 4s infinite}
.adl-bar:nth-child(4){left:45px;transform:scale(1,.8);animation:adlBar4 4s infinite}
.adl-bar:nth-child(5){left:60px;transform:scale(1,1);animation:adlBar5 4s infinite}
.adl-ball{position:absolute;bottom:10px;left:0;width:10px;height:10px;border-radius:50%;background:#ffd23f;box-shadow:0 0 12px #ffd23f;animation:adlBall 4s infinite}
@keyframes adlBall{0%{transform:translate(0,0)}5%{transform:translate(8px,-14px)}10%{transform:translate(15px,-10px)}17%{transform:translate(23px,-24px)}20%{transform:translate(30px,-20px)}27%{transform:translate(38px,-34px)}30%{transform:translate(45px,-30px)}37%{transform:translate(53px,-44px)}40%{transform:translate(60px,-40px)}50%{transform:translate(60px,0)}57%{transform:translate(53px,-14px)}60%{transform:translate(45px,-10px)}67%{transform:translate(37px,-24px)}70%{transform:translate(30px,-20px)}77%{transform:translate(22px,-34px)}80%{transform:translate(15px,-30px)}87%{transform:translate(7px,-44px)}90%{transform:translate(0,-40px)}100%{transform:translate(0,0)}}
@keyframes adlBar1{0%,40%{transform:scale(1,.2)}50%,90%{transform:scale(1,1)}100%{transform:scale(1,.2)}}
@keyframes adlBar2{0%,40%{transform:scale(1,.4)}50%,90%{transform:scale(1,.8)}100%{transform:scale(1,.4)}}
@keyframes adlBar3{0%,100%{transform:scale(1,.6)}}
@keyframes adlBar4{0%,40%{transform:scale(1,.8)}50%,90%{transform:scale(1,.4)}100%{transform:scale(1,.8)}}
@keyframes adlBar5{0%,40%{transform:scale(1,1)}50%,90%{transform:scale(1,.2)}100%{transform:scale(1,1)}}
@media (prefers-reduced-motion:reduce){.adl-bar,.adl-ball{animation-duration:8s}}`;
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  const L = '<div class="adl-loader"><div class="adl-bar"></div><div class="adl-bar"></div><div class="adl-bar"></div><div class="adl-bar"></div><div class="adl-bar"></div><div class="adl-ball"></div></div>';
  const full = document.createElement('div'); full.className = 'adl-wrap adl-off';
  full.innerHTML = `<div class="adl-box">${L}<div class="adl-txt">Loading</div><div class="adl-sub"></div></div>`;
  const mini = document.createElement('div'); mini.className = 'adl-mini adl-off';
  mini.innerHTML = `${L}<div><div class="adl-txt">Slow connection</div><div class="adl-sub" style="margin:2px 0 0">Hang on, still working...</div></div>`;
  const mount = () => { if (full.isConnected || !document.body) return; const sp = document.querySelector('script[data-c1]'); if (sp) { document.documentElement.style.setProperty('--adl1', sp.dataset.c1); document.documentElement.style.setProperty('--adl2', sp.dataset.c2 || sp.dataset.c1); } document.body.append(full, mini); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  const hint = full.querySelector('.adl-sub'), miniT = mini.querySelector('.adl-txt'), miniS = mini.querySelector('.adl-sub');
  // page load: only show the big loader if loading takes a moment, so fast loads never flash
  let loaded = false;
  const showT = setTimeout(() => { if (!loaded) { mount(); full.classList.remove('adl-off'); } }, 350);
  const slowT = setTimeout(() => { if (!loaded) hint.textContent = 'Your internet is slow, almost there...'; }, 5000);
  const done = () => { loaded = true; clearTimeout(showT); clearTimeout(slowT); full.classList.add('adl-off'); };
  if (document.readyState === 'complete') done(); else addEventListener('load', done);
  setTimeout(done, 25000);
  // slow or offline connection: a small loader in the corner until things answer again
  let busy = 0, slowTimer = null, offline = !navigator.onLine;
  const sync = () => { mount(); const on = offline || busy > 0 && slowTimer === 'shown';
    miniT.textContent = offline ? 'No internet' : 'Slow connection'; miniS.textContent = offline ? 'Waiting for Wi-Fi to come back...' : 'Hang on, still working...';
    mini.classList.toggle('adl-off', !on); };
  addEventListener('offline', () => { offline = true; sync(); });
  addEventListener('online', () => { offline = false; sync(); });
  const f0 = window.fetch;
  if (f0) window.fetch = function (...a) {
    busy++; if (!slowTimer) slowTimer = setTimeout(() => { slowTimer = 'shown'; sync(); }, 2500);
    const end = () => { busy = Math.max(0, busy - 1); if (!busy) { if (slowTimer !== 'shown') clearTimeout(slowTimer); slowTimer = null; sync(); } };
    const p = f0.apply(this, a); p.then(end, end); return p;
  };
  if (offline) setTimeout(sync, 0);
  window.ADLoader = { show(t) { mount(); full.querySelector('.adl-txt').textContent = t || 'Loading'; hint.textContent = ''; full.classList.remove('adl-off'); }, hide() { full.classList.add('adl-off'); } };
})();
// preview: ?adloader keeps the loader up, ?adslow shows the slow-connection badge
if (/[?&]adloader/.test(location.search)) addEventListener('load', () => setTimeout(() => window.ADLoader.show(), 50));
if (/[?&]adslow/.test(location.search)) addEventListener('load', () => setTimeout(() => { const m = document.querySelector('.adl-mini'); m && m.classList.remove('adl-off'); }, 50));
