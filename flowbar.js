/*
 AD GAMES flow tab bar: a dark glass bar whose active tab is a bead of liquid glass. On a switch the bead
 sinks into the bar, travels under it as a wave and pops up at the new tab with a small bounce.
 Inspired by the "Flow Tab Bar" design; built here in plain CSS + SVG (no WebGL) so it runs everywhere.
 Change the tab colors here, in one place.
*/
(() => {
  const TABS = [
    { h: 'home', label: 'Home', color: '#2bc8ff', icon: '<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>' },
    { h: 'charts', label: 'Charts', color: '#ffb21f', icon: '<path d="M5 20V11M12 20V5M19 20v-6"/>' },
    { act: 'avatar', label: 'Avatar', color: '#ff3dd2', icon: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>' },
    { h: 'earn', label: 'Keys', color: '#3ee08a', icon: '<circle cx="8.5" cy="12" r="3.8"/><path d="M12.3 12H20m-3 0v3m-2.5-3v2"/>' },
    { h: 'chat', label: 'Chat', color: '#8b5cff', icon: '<path d="M5 6h14v10H10l-4 3v-3H5z"/>' },
    { h: 'create', label: 'Create', color: '#ff7a3d', icon: '<path d="M12 5v14M5 12h14"/>' },
  ];
  const hub = document.getElementById('hub'); if (!hub) return;
  const css = `
.adf{position:fixed;left:50%;bottom:12px;z-index:6;width:min(560px,96vw);height:74px;transform:translateX(-50%) scale(.78);transform-origin:50% 100%;--adf-c:${TABS[0].color};--adf-x:0px}
.hub.hb-sub .adf,.hub.hidden .adf{display:none}
.hub.adf-on:not(.hb-sub) .hb-tabs{display:none}
.hub.adf-on .hb-main{padding-bottom:104px}
.adf-goo{position:absolute;inset:-60px 0 0;filter:url(#adfGoo);pointer-events:none}
.adf-bar,.adf-bead{position:absolute;background:var(--adf-fill)}
.adf{--adf-fill:rgba(30,34,48,.97);--adf-ink:#fff;--adf-dim:rgba(255,255,255,.4);--adf-rim:rgba(255,255,255,.14)}
html.ad-light .adf{--adf-fill:rgba(255,255,255,.96);--adf-ink:#141a2a;--adf-dim:rgba(20,26,42,.42);--adf-rim:rgba(20,30,60,.12)}
.adf-bar{left:0;right:0;bottom:0;height:74px;border-radius:37px}
.adf-bead{left:0;top:30px;width:70px;height:70px;border-radius:50%;transform:translateX(calc(var(--adf-x) - 35px));transition:transform .9s cubic-bezier(.65,0,.35,1)}
.adf-bead.go{animation:adfDip .9s cubic-bezier(.45,0,.3,1)}
@keyframes adfDip{0%{top:30px;scale:1 1}28%{top:66px;scale:1.9 .5}72%{top:66px;scale:1.9 .5}88%{top:24px;scale:.96 1.06}100%{top:30px;scale:1 1}}
.adf-rim{position:absolute;inset:0;border-radius:37px;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 0 0 1px var(--adf-rim),0 18px 40px rgba(0,0,0,.45);pointer-events:none;overflow:hidden}
html.ad-light .adf-rim{box-shadow:inset 0 1px 0 #fff,inset 0 0 0 1px var(--adf-rim),0 16px 34px rgba(20,30,60,.18)}
.adf-rim:after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.16) 48%,transparent 60%);transform:translateX(-120%)}
.adf.swept .adf-rim:after{animation:adfSweep 1s ease-out}
@keyframes adfSweep{to{transform:translateX(120%)}}
.adf-light{position:absolute;left:0;top:10px;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,var(--adf-c) 0,transparent 62%);opacity:.55;mix-blend-mode:screen;transform:translateX(var(--adf-x));transition:transform .9s cubic-bezier(.65,0,.35,1),background .6s}
html.ad-light .adf-light{mix-blend-mode:multiply;opacity:.35}
.adf-glow{position:absolute;left:50%;bottom:-40px;width:520px;height:160px;margin-left:-260px;border-radius:50%;background:radial-gradient(closest-side,var(--adf-c),transparent);opacity:.18;filter:blur(20px);pointer-events:none;transition:background .6s}
.adf-ring{position:absolute;left:0;top:0;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;border:2px solid var(--adf-c);opacity:0;pointer-events:none;transform:translateX(var(--adf-x))}
.adf.landed .adf-ring{animation:adfRing .7s ease-out}
@keyframes adfRing{0%{opacity:.8;scale:.7}100%{opacity:0;scale:1.9}}
.adf-cap{position:absolute;left:0;top:-30px;width:70px;height:70px;margin-left:-35px;border-radius:50%;border:1px solid var(--adf-rim);border-top-color:rgba(255,255,255,.34);clip-path:inset(0 0 57% 0);pointer-events:none;transform:translateX(var(--adf-x));transition:transform .9s cubic-bezier(.65,0,.35,1),opacity .25s;background:linear-gradient(180deg,rgba(255,255,255,.08),transparent 40%)}
html.ad-light .adf-cap{border-top-color:#fff;box-shadow:0 -6px 14px rgba(20,30,60,.08)}
.adf.moving .adf-cap{opacity:0}
.adf-tabs{position:absolute;inset:0;display:flex}
.adf-tabs button{position:relative;flex:1;border:0;background:none;cursor:pointer;color:var(--adf-dim);font:inherit;-webkit-tap-highlight-color:transparent}
.adf-tabs button:focus-visible{outline:2px solid var(--adf-c);outline-offset:-6px;border-radius:30px}
.adf-tabs svg{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;transition:transform .55s cubic-bezier(.3,1.5,.5,1),color .4s;stroke-dasharray:80;stroke-dashoffset:0}
.adf-tabs button:hover svg{transform:translateY(-3px)}
.adf-tabs button.on{color:var(--adf-ink)}
.adf-tabs button.on svg{transform:translateY(-30px) scale(1.1);filter:drop-shadow(0 0 8px var(--adf-c))}
.adf-tabs button.draw svg{animation:adfDraw .7s ease-out}
@keyframes adfDraw{0%{stroke-dashoffset:80}100%{stroke-dashoffset:0}}
.adf-tabs span{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:11px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;opacity:0;filter:blur(6px);transition:opacity .4s .25s,filter .4s .25s;color:var(--adf-ink)}
.adf-tabs button.on span{opacity:1;filter:none}
@media (max-width:560px){.adf-tabs span{font-size:9px;letter-spacing:.08em}}
@media (prefers-reduced-motion:reduce){.adf *{animation:none!important;transition:none!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'adf';
  el.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="adfGoo"><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b"/><feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></svg>
<div class="adf-glow"></div><div class="adf-goo"><div class="adf-bar" style="top:60px"></div><div class="adf-bead"></div></div><div class="adf-rim"></div><div class="adf-cap"></div><div class="adf-light"></div><div class="adf-ring"></div>
<nav class="adf-tabs" aria-label="Hub">${TABS.map((t) => `<button type="button" ${t.h ? `data-h="${t.h}"` : `data-act="${t.act}"`} aria-label="${t.label}"><svg viewBox="0 0 24 24">${t.icon}</svg><span>${t.label}</span></button>`).join('')}</nav>`;
  hub.appendChild(el); hub.classList.add('adf-on');
  const bead = el.querySelector('.adf-bead'), btns = [...el.querySelectorAll('.adf-tabs button')];
  let cur = -1;
  const xOf = (i) => (el.clientWidth / TABS.length) * (i + 0.5);
  function setTab(i, anim = true) {
    if (i < 0 || i === cur) return;
    const far = cur >= 0 && anim; cur = i;
    el.style.setProperty('--adf-x', xOf(i) + 'px'); el.style.setProperty('--adf-c', TABS[i].color);
    btns.forEach((b, k) => b.classList.toggle('on', k === i)); btns.forEach((b) => b.removeAttribute('aria-current')); btns[i].setAttribute('aria-current', 'page');
    if (far) { bead.classList.remove('go'); void bead.offsetWidth; bead.classList.add('go'); el.classList.remove('landed', 'swept'); el.classList.add('moving'); btns[i].classList.remove('draw'); void el.offsetWidth;
      setTimeout(() => { btns[i].classList.add('draw'); el.classList.add('landed'); el.classList.remove('moving'); }, 780); setTimeout(() => el.classList.add('swept'), 900); }
  }
  // follow the hub's own page changes (top tabs, drawer, links)
  const sync = (anim) => { const on = hub.querySelector('.hb-tabs .on'); if (!on) return; const k = TABS.findIndex((t) => (t.h && t.h === on.dataset.h) || (t.act && t.act === on.dataset.act)); setTab(k, anim); };
  new MutationObserver(() => sync(true)).observe(hub.querySelector('.hb-tabs') || hub, { subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', () => { if (cur >= 0) el.style.setProperty('--adf-x', xOf(cur) + 'px'); });
  btns.forEach((b, i) => b.addEventListener('click', () => setTab(i)));
  const cap = el.querySelector('.adf-cap'); bead.style.transition = cap.style.transition = el.querySelector('.adf-light').style.transition = 'none';
  sync(false); if (cur < 0) setTab(0, false);
  requestAnimationFrame(() => requestAnimationFrame(() => { bead.style.transition = cap.style.transition = el.querySelector('.adf-light').style.transition = ''; }));
  if (/[?&]adflow/.test(location.search)) { let k = 0; setInterval(() => setTab((k = (k + [1, 3, 2, 4][k % 4]) % TABS.length)), 2200); }
})();
