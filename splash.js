// The start screen every game shares: the game's own solid colour, its picture, what it is, how to play it, and the real numbers.
// <script src="../splash.js" data-game="id"></script>. All words come from gamesinfo.js.
(() => {
  const me = document.currentScript, d = me.dataset, root = new URL('./', me.src).href, id = d.game;
  if (!document.querySelector('link[href*="family=Rubik"]')) { const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Rubik:wght@500;700;800;900&display=swap'; document.head.appendChild(f); }
  const css = `
#adSplash{--c:#2f6fd6;--ci:#fff;position:fixed;inset:0;z-index:2147483000;display:grid;grid-template-columns:minmax(360px,42%) minmax(0,1fr);background:var(--c);color:var(--ci);font-family:Rubik,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden;transition:transform .42s cubic-bezier(.6,0,.2,1),opacity .3s .12s}
#adSplash.out{transform:translateY(-100%);opacity:.6;pointer-events:none}
#adSplash *{box-sizing:border-box;font-style:normal;text-transform:none;letter-spacing:normal;-webkit-text-stroke:0;text-shadow:none}
#adSplash .as-t{display:flex;flex-direction:column;gap:14px;min-width:0;padding:22px clamp(22px,3.4vw,56px) 26px;overflow:auto;scrollbar-width:none}
#adSplash .as-home{display:inline-flex;align-items:center;gap:7px;align-self:flex-start;min-height:42px;margin-left:-10px;padding:0 12px 0 7px;border-radius:11px;color:inherit;text-decoration:none;font-weight:700;font-size:15px}#adSplash .as-home:hover{background:rgba(0,0,0,.18)}#adSplash .as-home svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#adSplash .as-m{margin:auto 0;display:flex;flex-direction:column;gap:13px;padding:10px 0}
#adSplash .as-k{font-weight:700;font-size:16px}#adSplash h1{margin:0;font:900 clamp(44px,5.9vw,92px)/.94 Rubik,system-ui,sans-serif;letter-spacing:-.035em;text-wrap:balance;color:inherit;background:none}
#adSplash .as-a{margin:0;font-size:clamp(15.5px,1.25vw,18.5px);line-height:1.45;max-width:46ch;font-weight:500}
#adSplash .as-play{align-self:flex-start;display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:64px;margin-top:4px;padding:0 40px;border:0;border-radius:16px;background:#fff;color:#14161b;font:800 24px Rubik,system-ui,sans-serif;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.22);transition:transform .12s,box-shadow .12s}#adSplash .as-play:hover{transform:translateY(-2px);box-shadow:0 7px 0 rgba(0,0,0,.22)}#adSplash .as-play:active{transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.22)}#adSplash .as-play:focus-visible{outline:4px solid #14161b;outline-offset:3px}#adSplash .as-play svg{width:20px;height:20px;fill:currentColor}
#adSplash .as-n{display:flex;flex-wrap:wrap;gap:8px 20px;min-height:22px;font-weight:700;font-size:15px}#adSplash .as-n i{display:inline-block;width:10px;height:10px;margin-right:7px;border-radius:50%;background:#7dfa52}
#adSplash .as-h{display:flex;flex-wrap:wrap;gap:8px 16px;padding-top:14px;border-top:2px solid rgba(255,255,255,.24)}#adSplash .as-h span{display:inline-flex;align-items:center;gap:8px;font-size:14.5px;font-weight:500}#adSplash .as-h b{padding:5px 9px;border-radius:8px;background:rgba(0,0,0,.24);font-weight:700;font-size:13.5px;white-space:nowrap}
#adSplash .as-p{position:relative;min-width:0;overflow:hidden}#adSplash .as-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:var(--fx,50%) 50%}
@media (max-width:820px),(max-aspect-ratio:1/1){#adSplash{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(150px,36vh) minmax(0,1fr)}#adSplash .as-p{order:-1}#adSplash .as-t{padding:10px 20px calc(18px + env(safe-area-inset-bottom));gap:8px}#adSplash .as-m{margin:0 0 auto;gap:10px}#adSplash h1{font-size:clamp(38px,11vw,60px)}#adSplash .as-play{align-self:stretch;min-height:60px}}
@media (max-height:480px) and (min-aspect-ratio:1/1){#adSplash{grid-template-columns:minmax(0,52%) minmax(0,1fr);grid-template-rows:none}#adSplash .as-p{order:0}#adSplash .as-t{padding:8px 18px;gap:4px}#adSplash h1{font-size:34px}#adSplash .as-m{gap:7px}#adSplash .as-a{font-size:14px;line-height:1.35}#adSplash .as-h{display:none}#adSplash .as-play{min-height:50px;font-size:19px;align-self:flex-start}}
@media (prefers-reduced-motion:reduce){#adSplash,#adSplash *{transition:none!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'adSplash';
  const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const fill = () => {
    const g = (window.ADGames && window.ADGames.by[id]) || { name: d.title || document.title.split('·')[0].trim(), kind: (d.genre || '').split('|')[0], about: d.tag || '', how: [], c: d.c1 || '#2f6fd6' };
    el.style.setProperty('--c', g.c); if (g.ink) el.style.setProperty('--ci', g.ink);
    el.innerHTML = `<div class="as-t"><a class="as-home" href="${root}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>All games</a><div class="as-m"><div class="as-k">${esc(g.kind)}</div><h1>${esc(g.name)}</h1><p class="as-a">${esc(g.about)}</p>
      <button class="as-play" type="button"><svg viewBox="0 0 24 24"><path d="M6 4.500v15c0 1 1.100 1.600 2 1.100l12-7.500c.8-.5.8-1.700 0-2.200L8 3.400c-.9-.5-2 .1-2 1.100z"/></svg>Play</button><div class="as-n"></div>
      ${g.how.length ? `<div class="as-h">${g.how.map(([k, t]) => `<span><b>${esc(k)}</b>${esc(t)}</span>`).join('')}</div>` : ''}</div></div><div class="as-p"><img src="${root}assets/thumbs/${id}.jpg?v=1798050585" alt=""></div>`;
    el.querySelector('.as-play').onclick = go; nums();
  };
  // the same real numbers as on the games page
  let got = null; const nums = () => { const n = el.querySelector('.as-n'); if (!n || !got || !window.ADGames) return; const x = window.ADGames.nums(id, got[0], got[1]), o = []; if (x.now) o.push(`<span><i></i>${x.now} playing now</span>`); if (x.share) o.push(`<span>${x.share}% of players play it</span>`); if (x.like !== null) o.push(`<span>${x.like}% like it</span>`); n.innerHTML = o.join(''); };
  if (!/^(localhost|127\.|0\.0)/.test(location.hostname)) { const U = 'https://qcwrkqcoehmpftdwwkwj.supabase.co/rest/v1/rpc/', q = (f) => fetch(U + f, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_S1aFNRGCgsl8yxPbBEGd6g_g6iJyaj9' }, body: '{}' }).then((r) => r.json()); Promise.all([q('hub_stats_get'), q('hub_votes_get')]).then(([a, b]) => { got = [a, (b && b.counts) || {}]; nums(); }).catch(() => {}); }
  const go = () => { if (el.classList.contains('out')) return; el.classList.add('out'); removeEventListener('keydown', key, true); setTimeout(() => el.remove(), 440); };
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); go(); } };
  addEventListener('keydown', key, true);
  const add = () => document.body.appendChild(el);
  if (window.ADGames) fill(); else { const s = document.createElement('script'); s.src = root + 'gamesinfo.js'; s.onload = s.onerror = fill; document.head.appendChild(s); }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
