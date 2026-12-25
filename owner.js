// Owner tools for each AD GAMES game. Only shows for the owner account (checked on the server).
// Load with <script type="module" src="../owner.js?g=GAME_ID"></script>. Games ask window.ADOwner.has('god') etc.
import { URL as SB_URL, KEY as SB_KEY } from './js/net.js';
import { powersOf, read, write } from './ownerpowers.js?v=1798241170';
const GAME = new URL(import.meta.url).searchParams.get('g') || 'game';
const rpc = async (fn, a) => { const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(a || {}) }); return r.json(); };
const me = (() => { try { return JSON.parse(localStorage.getItem('rv_identity') || 'null'); } catch { return null; } })();
const state = read(GAME), save = () => write(GAME, state);
const listeners = [];
window.ADOwner = { owner: false, has: (k) => !!(window.ADOwner.owner && state[k]), on: (fn) => listeners.push(fn) };
// every owner thing in AD Games looks like this: black, a dark blue outline, a little blue light. White only for words and small lights. Never yellow, never purple
const css = `.ado-pill{position:fixed;left:16px;bottom:120px;z-index:60;height:42px;padding:0 15px;border:2px solid #2348c4;border-radius:13px;background:#0a0c14;color:#eef3ff;font:800 14px Rubik,system-ui,sans-serif;cursor:pointer;box-shadow:0 0 14px rgba(47,98,255,.42),inset 0 0 10px rgba(35,72,196,.35)}.ado-pill:hover{background:#111730;border-color:#3d78ff}
.ado{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;padding:14px;background:rgba(10,11,15,.72);font:500 15px/1.4 Rubik,system-ui,sans-serif;color:#fff}.ado.hidden{display:none}.ado *{box-sizing:border-box}
.ado-card{width:min(600px,100%);max-height:88vh;overflow:auto;padding:20px;border-radius:20px;background:#0b0d15;border:2px solid #1f3fae;box-shadow:0 0 44px rgba(47,98,255,.28);scrollbar-width:thin;scrollbar-color:#23377e transparent}
.ado h3{margin:0 0 4px;font:900 25px/1.1 Rubik,system-ui,sans-serif;letter-spacing:-.02em}.ado small{color:#a9b0bf;font-size:14px}.ado h4{margin:20px 0 9px;font:800 17px/1.2 Rubik,system-ui,sans-serif}
.ado-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:13px;background:#141828;margin-bottom:7px}.ado-row b{display:block;font-weight:700;font-size:15px}.ado-row span{font-size:14px;color:#a9b0bf}.ado-row>div{flex:1;min-width:0}
.ado button{font-family:Rubik,system-ui,sans-serif;cursor:pointer}.ado-tg{width:54px;height:32px;flex:none;border-radius:99px;border:0;background:#17191f;position:relative}.ado-tg:after{content:'';position:absolute;left:5px;top:5px;width:22px;height:22px;border-radius:50%;background:#a9b0bf;transition:.2s}.ado-tg.on{background:#2f62ff}.ado-tg.on:after{left:27px;background:#fff}
.ado-go{min-height:40px;padding:0 16px;border-radius:11px;border:2px solid #3d78ff;background:#12226a;color:#fff;font-weight:800;font-size:14.5px;text-decoration:none;display:inline-flex;align-items:center}.ado-go.full{width:100%;justify-content:center;min-height:50px;margin-top:14px;font-size:16px}
.ado input{width:100%;height:46px;padding:0 13px;border-radius:12px;border:0;background:#17191f;color:#fff;font:600 16px Rubik,system-ui,sans-serif}
.ado-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.ado-grid label{font-size:13.5px;color:#a9b0bf}.ado-msg{min-height:20px;font-size:14.5px;margin-top:8px}.ado-x{float:right;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:12px;background:#141828;color:#fff;font-size:18px}.ado-n{display:flex;gap:7px}.ado-n input{width:84px;height:40px;text-align:center}.ado-h{display:flex;justify-content:space-between;align-items:center}.ado .ado-off{min-height:34px;padding:0 13px;border:0;border-radius:10px;background:#141828;color:#fff;font-weight:700;font-size:14px}@media (max-width:520px){.ado-grid{grid-template-columns:repeat(2,1fr)}}`;
async function init() {
  if (!me || !me.id) return;
  let ok = false; try { ok = await rpc('hub_is_owner', { p_id: me.id, p_token: me.token }); } catch {}
  if (ok !== true) return;
  window.ADOwner.owner = true; listeners.forEach((f) => f());
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const pill = document.createElement('button'); pill.className = 'ado-pill'; pill.textContent = 'Owner'; if (['hoops', 'penalty', 'pong', 'soccer', 'volley'].includes(GAME)) pill.style.bottom = '14px'; document.body.appendChild(pill);
  const box = document.createElement('div'); box.className = 'ado hidden'; document.body.appendChild(box);
  const pw = powersOf(GAME), tell = (k) => { listeners.forEach((f) => f(k)); dispatchEvent(new CustomEvent('ad-owner', { detail: k })); if (k === 'helpers') dispatchEvent(new CustomEvent('ad-store')); }; if (state.helpers) setTimeout(() => dispatchEvent(new CustomEvent('ad-store')), 600);
  const row = ([k, n, d, t]) => `<div class="ado-row"><div><b>${n}</b><span>${d}</span></div>${t === 'num' ? `<form class="ado-n" data-num="${k}"><input inputmode="numeric" maxlength="6" aria-label="${n}" placeholder="1"><button class="ado-go">Go</button></form>` : t ? `<button class="ado-go" data-once="${k}">Use</button>` : `<button class="ado-tg${state[k] ? ' on' : ''}" data-tg="${k}" aria-label="${n}" aria-pressed="${!!state[k]}"></button>`}</div>`;
  box.innerHTML = `<div class="ado-card"><button class="ado-x" data-x>✕</button><h3>Owner tools</h3><small>Only you can see this. Press O to open it while you play. Powers reset when you close the tab.</small>
${pw.length ? `<h4 class="ado-h">Powers in this game<button class="ado-off" data-alloff>All off</button></h4>${pw.map(row).join('')}` : ''}
<h4>Change the numbers of a player</h4><input data-q placeholder="Type a player's name">
<div data-res></div><div data-ed></div><div class="ado-msg" data-msg></div><a class="ado-go full" href="${new URL('./#admin', import.meta.url).href}">Open the admin panel</a></div>`;
  const q = (s) => box.querySelector(s), msg = (t, good) => { const m = q('[data-msg]'); m.textContent = t; m.style.color = good ? '#3ee08a' : '#ff8a8a'; };
  const open = () => { if (document.pointerLockElement) document.exitPointerLock(); box.classList.remove('hidden'); }, shut = () => box.classList.add('hidden'); pill.onclick = open;
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test((e.target || {}).tagName || '') || e.metaKey || e.ctrlKey || e.altKey) return; const on = !box.classList.contains('hidden'); if (e.code === 'KeyO' && !['bee', 'word'].includes(GAME)) { e.preventDefault(); e.stopImmediatePropagation(); on ? shut() : open(); } else if (on && e.code === 'Escape') { e.stopImmediatePropagation(); shut(); } }, true);
  for (const n of ['keydown', 'keyup', 'pointerdown']) box.addEventListener(n, (e) => e.stopPropagation());
  box.addEventListener('submit', (e) => { const f = e.target.closest('[data-num]'); if (!f) return; e.preventDefault(); const v = Math.floor(+f.querySelector('input').value); if (!(v > 0)) return msg('Write a number, like 5'); dispatchEvent(new CustomEvent('ad-owner-num', { detail: { k: f.dataset.num, v } })); msg('Done', true); });
  box.addEventListener('click', async (e) => {
    if (e.target === box || e.target.closest('[data-x]')) return box.classList.add('hidden');
    const tg = e.target.closest('[data-tg]'); if (tg) { const k = tg.dataset.tg; state[k] = !state[k]; tg.classList.toggle('on', state[k]); tg.setAttribute('aria-pressed', state[k]); save(); tell(k); return; }
    if (e.target.closest('[data-alloff]')) { for (const [k] of pw) if (state[k]) { state[k] = false; tell(k); } save(); box.querySelectorAll('.ado-tg').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); return msg('Every power is off', true); }
    const once = e.target.closest('[data-once]'); if (once) { listeners.forEach((f) => f(once.dataset.once, true)); dispatchEvent(new CustomEvent('ad-owner-once', { detail: once.dataset.once })); msg('Done', true); return; }
    const pick = e.target.closest('[data-pid]'); if (pick) return edit(+pick.dataset.pid);
    if (e.target.closest('[data-save]')) {
      const id = +q('[data-ed]').dataset.id, v = (n) => { const x = q(`[data-f="${n}"]`).value.trim(); return x === '' ? null : Math.max(0, Math.floor(+x)); };
      const r1 = await rpc('hub_admin_set', { p_id: me.id, p_token: me.token, p_target: id, p_game: GAME, p_wins: v('wins'), p_games: v('games'), p_best: v('best') });
      const k = v('keys'); const r2 = k == null ? { ok: true } : await rpc('hub_admin_keys_set', { p_id: me.id, p_token: me.token, p_target: id, p_keys: k });
      msg(r1.ok && r2.ok ? 'Saved' : 'Could not save', r1.ok && r2.ok);
    }
  });
  let tmr; q('[data-q]').addEventListener('input', (e) => { clearTimeout(tmr); tmr = setTimeout(async () => {
    const r = await rpc('hub_admin_find', { p_id: me.id, p_token: me.token, p_name: e.target.value });
    q('[data-res]').innerHTML = (r.players || []).map((p) => `<div class="ado-row"><div><b>${String(p.name || 'Player').replace(/[<>&]/g, '')}</b><span>${Number(p.keys).toLocaleString("en-US")} keys</span></div><button class="ado-go" data-pid="${p.id}">Edit</button></div>`).join('') || '<small>No players found</small>';
  }, 300); });
  async function edit(id) {
    const r = await rpc('hub_admin_stats', { p_id: me.id, p_token: me.token, p_target: id }); if (!r.ok) return msg('Could not load that player');
    const g = (r.games || []).find((x) => x.game === GAME) || { wins: 0, games: 0, best: 0 }, ed = q('[data-ed]'); ed.dataset.id = id;
    ed.innerHTML = `<h4>${String(r.name || 'Player').replace(/[<>&]/g, '')} </h4><div class="ado-grid">${[['wins', g.wins], ['games', g.games], ['best', g.best], ['keys', r.keys]].map(([k, val]) => `<div><label>${{ wins: 'Won', games: 'Played', best: 'Best', keys: 'Keys' }[k]}</label><input data-f="${k}" inputmode="numeric" value="${val ?? 0}"></div>`).join('')}</div><p><button class="ado-go" data-save>Save</button></p>`;
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
addEventListener('ad-owner-once', (e) => { if (GAME === 'dash' && e.detail === 'end') window.__adDashFinish = true; });
