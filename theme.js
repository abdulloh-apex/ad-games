/*
 From Uiverse.io by JustCode14 - https://uiverse.io/JustCode14/red-dingo-61
 MIT License, Copyright (c) JustCode14
 Adapted for AD GAMES: day/night switch for light and dark mode on the hub. Class names scoped (adt-),
 the choice is remembered on this device.
*/
(() => {
  const KEY = 'ad_theme', root = document.documentElement;
  const light = () => { try { return localStorage.getItem(KEY) === 'light'; } catch { return false; } };
  root.classList.toggle('ad-light', light());
  const H = 'html.ad-light .hub:not(.hb-sub)';
  const css = `
.adt-switch{font-size:17px;position:relative;display:inline-block;flex:0 0 auto;width:4em;height:2.2em;border-radius:30px;box-shadow:0 0 10px rgba(0,0,0,.1)}
.adt-switch input{opacity:0;width:0;height:0}
.adt-slider{position:absolute;cursor:pointer;top:0;left:0;right:0;bottom:0;background-color:#2a2a2a;transition:.4s;border-radius:30px;overflow:hidden}
.adt-slider:before{position:absolute;content:"";height:1.2em;width:1.2em;border-radius:20px;left:.5em;bottom:.5em;transition:.4s;transition-timing-function:cubic-bezier(.81,-.04,.38,1.5);box-shadow:inset 8px -4px 0 0 #fff}
.adt-switch input:checked+.adt-slider{background-color:#00a6ff}
.adt-switch input:checked+.adt-slider:before{transform:translateX(1.8em);box-shadow:inset 15px -4px 0 15px #ffcf48}
.adt-star{background-color:#fff;border-radius:50%;position:absolute;width:5px;transition:all .4s;height:5px}
.adt-star1{left:2.5em;top:.5em}.adt-star2{left:2.2em;top:1.2em}.adt-star3{left:3em;top:.9em}
.adt-switch input:checked~.adt-slider .adt-star{opacity:0}
.adt-cloud{width:3.5em;position:absolute;bottom:-1.4em;left:-1.1em;opacity:0;transition:all .4s}
.adt-switch input:checked~.adt-slider .adt-cloud{opacity:1}
.hb-bar .adt-switch{margin-left:auto}.hb-bar .adt-switch+.hb-keys{margin-left:0}
.adt-switch input:focus-visible+.adt-slider{outline:2px solid #2bc8ff;outline-offset:2px}
/* light mode for the hub */
${H}{color:#1b2233;background:radial-gradient(60vw 40vw at 85% -10%,rgba(43,200,255,.22),transparent 60%),radial-gradient(50vw 40vw at -10% 110%,rgba(255,61,200,.14),transparent 60%),linear-gradient(180deg,#f6f8fc,#e9eef7)}
${H}:before,${H}:after{opacity:.16}
${H} .hb-bar{background:rgba(255,255,255,.9);border-bottom-color:rgba(20,30,60,.1)}
${H} .hb-ib,${H} .hb-tabs button{color:#3b475f}
${H} .hb-tabs button:hover{color:#0e1424}
${H} .hb-tabs button.on,${H} .hb-tabs [data-act].on{color:#0a8fd6}
${H} .hb-logo{border-color:rgba(20,30,60,.15)}
${H} .hb-search{background:#fff;border-color:rgba(20,30,60,.14);color:#6b7790}
${H} .hb-search input{color:#1b2233}
${H} .hb-keys{background:rgba(43,200,255,.1);border-color:rgba(10,143,214,.4)}
${H} .hb-keys small{color:#3b475f}${H} .hb-keys b{color:#0a8fd6}
${H} .hb-me{color:#1b2233;border-color:rgba(20,30,60,.14)}
${H} .hb-drawer{background:#fff;border-right-color:rgba(20,30,60,.1);box-shadow:20px 0 40px rgba(20,30,60,.12)}
${H} .hb-drawer button{color:#3b475f}
${H} .hb-h1{background:linear-gradient(90deg,#11182a,#0a8fd6,#11182a);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
${H} .hub-sec{color:#5a6680}${H} .hub-sec::after{background:linear-gradient(90deg,rgba(20,30,60,.15),transparent)}
${H} .hb-game{color:#1b2233}${H} .hb-game small,${H} .hb-game p{color:#56627b}
${H} .hb-thumb{border-color:rgba(20,30,60,.1);box-shadow:0 10px 26px rgba(20,30,60,.12)}
${H} .hb-row,${H} .hb-chat{background:#fff;border-color:rgba(20,30,60,.08);color:#1b2233}
${H} .hb-chat:hover{background:#f2f6fd}
${H} .hb-muted,${H} .hub-foot{color:#7a86a0}${H} .hub-foot{border-top-color:rgba(20,30,60,.1)}
${H} .hb-earn{background:linear-gradient(135deg,rgba(43,200,255,.14),rgba(139,92,255,.12));border-color:rgba(20,30,60,.08)}
${H} .hb-day{background:#fff;border-color:rgba(20,30,60,.08)}${H} .hb-day small{color:#5a6680}${H} .hb-day b{color:#e09a00;text-shadow:none}
${H} .hb-vote [data-v]{background:#fff;border-color:rgba(20,30,60,.12);color:#3b475f}
${H} .hb-hero{box-shadow:0 26px 60px rgba(20,30,60,.2)}
${H} .hb-claim:disabled{background:rgba(20,30,60,.08);color:#7a86a0}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const make = () => {
    const l = document.createElement('label'); l.className = 'adt-switch'; l.title = 'Day or night mode';
    l.innerHTML = `<input type="checkbox" aria-label="Light mode"><span class="adt-slider"><div class="adt-star adt-star1"></div><div class="adt-star adt-star2"></div><div class="adt-star adt-star3"></div><svg viewBox="0 0 16 16" class="adt-cloud"><path transform="matrix(.77976 0 0 .78395-299.99-418.63)" fill="#fff" d="m391.84 540.91c-.421-.329-.949-.524-1.523-.524-1.351 0-2.451 1.084-2.485 2.435-1.395.526-2.388 1.88-2.388 3.466 0 1.874 1.385 3.423 3.182 3.667v.034h12.73v-.006c1.775-.104 3.182-1.584 3.182-3.395 0-1.747-1.309-3.186-2.994-3.379.007-.106.011-.214.011-.322 0-2.707-2.271-4.901-5.072-4.901-2.073 0-3.856 1.202-4.643 2.925"></path></svg></span>`;
    const box = l.querySelector('input'); box.checked = light();
    box.onchange = () => { try { localStorage.setItem(KEY, box.checked ? 'light' : 'dark'); } catch {} root.classList.toggle('ad-light', box.checked); };
    return l;
  };
  const mount = () => { const keys = document.querySelector('.hb-bar .hb-keys'); if (keys && !document.querySelector('.hb-bar .adt-switch')) keys.before(make()); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  addEventListener('storage', (e) => { if (e.key === KEY) root.classList.toggle('ad-light', e.newValue === 'light'); });
})();
