// AD GAMES: one "All games" button for every game. Restyles each game's own back link, or adds one.
const HUB = new URL('./', import.meta.url).href;
(() => {
  if (window.__adBack) return; window.__adBack = 1;
  const css = `.adback{all:unset;box-sizing:border-box;display:inline-flex!important;align-items:center;gap:8px;height:38px;padding:0 14px 0 5px;border-radius:999px;cursor:pointer;
  font:800 13px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.02em;color:#fff!important;text-decoration:none!important;white-space:nowrap;
  background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05)),rgba(12,14,24,.72);border:1px solid rgba(255,255,255,.16);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 6px 18px rgba(0,0,0,.35);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);transition:transform .15s,box-shadow .2s,background .2s}
  .adback i{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#2bc8ff,#8b5cff);box-shadow:0 2px 8px rgba(43,200,255,.45);transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
  .adback i svg{width:15px;height:15px}
  .adback:hover{background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.07)),rgba(12,14,24,.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 8px 24px rgba(43,200,255,.25)}
  .adback:hover i{transform:translateX(-3px)}.adback:active{transform:scale(.95)}
  .adback{pointer-events:auto!important;touch-action:manipulation}
  .adback.adback-float{position:fixed;top:12px;left:12px;z-index:2147480000}
  .adback{height:42px;padding:0 15px 0 6px;border:0;border-radius:13px;background:#22252d;font:700 14px/1 Rubik,system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:0;box-shadow:0 3px 0 rgba(0,0,0,.35);-webkit-backdrop-filter:none;backdrop-filter:none}.adback i{width:30px;height:30px;border-radius:9px;background:#fff;box-shadow:none}.adback i svg{stroke:#14161b}.adback:hover{background:#2d313b;box-shadow:0 3px 0 rgba(0,0,0,.35)}`;
  const icon = '<i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></i><span>All games</span>';
  const run = () => {
    if (!document.getElementById('adBackCss')) { const s = document.createElement('style'); s.id = 'adBackCss'; s.textContent = css; document.head.appendChild(s); }
    const links = [...document.querySelectorAll('a.gb, a.back, a.gamesbtn')].filter(a => a.href === HUB || a.href === HUB + 'index.html');
    links.forEach(a => { a.className = 'adback'; a.innerHTML = icon; a.title = 'Back to all games'; });
    if (!links.length && !document.querySelector('.adback')) {
      const a = document.createElement('a'); a.href = HUB; a.className = 'adback adback-float'; a.innerHTML = icon; a.title = 'Back to all games';
      document.body.appendChild(a);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
