// Owner tools for each AD GAMES game. Only shows for the owner account (checked on the server).
// Load with <script type="module" src="../owner.js?g=GAME_ID"></script>. Games ask window.ADOwner.has('god') etc.
import { URL as SB_URL, KEY as SB_KEY } from './js/net.js';
const GAME = new URL(import.meta.url).searchParams.get('g') || 'game';
const rpc = async (fn, a) => { const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(a || {}) }); return r.json(); };
const me = (() => { try { return JSON.parse(localStorage.getItem('rv_identity') || 'null'); } catch { return null; } })();
// each game's own owner powers
const POWERS = {
  snake: [['god', 'God mode', 'Nothing can eliminate you'], ['turbo', 'Endless boost', 'Boost never makes you shorter'], ['grow', 'Grow +300', 'One tap, instant length', true]],
  slice: [['god', 'God mode', 'Mines and misses do nothing'], ['slowmo', 'Slow motion', 'Fruit falls at half speed'], ['autocombo', 'Double points', 'Every fruit counts twice']],
  bricks: [['build', 'Build mode', 'Drag bricks to move, tap empty space to add, double tap to delete. Nothing is saved'], ['god', 'Infinite lives', 'The ball never costs a life'], ['fire', 'Always fireball', 'Smash through every brick'], ['skip', 'Skip level', 'Clear this level now', true]],
  chameleon: [['xray', 'See the hiders', 'Hidden players glow while you seek (rounds against bots)'], ['ghost', 'Never seen', 'Bot seekers cannot see you'], ['balls', 'Endless balls', 'Your balls never run out']],
  mystery: [['fly', 'Fly and walk through walls', 'Space goes up, C goes down'], ['god', 'God mode', 'Nothing can eliminate you'], ['reveal', 'Show the Shade', 'A red marker floats over the Shade'], ['speed', 'Super speed', 'Run almost twice as fast']],
  judo: [['ippon', 'Every throw is ippon', 'Your throws always score full ippon'], ['grip', 'Perfect grip', 'Your grip is always full'], ['wall', 'Can not be thrown', 'Bot throws always fail'], ['freeze', 'Freeze the bot', 'The bot stops moving'], ['win', 'Win this match', 'Score ippon now', true]],
  dash: [['god', 'No crashing', 'Spikes and walls do nothing, you fly through'], ['end', 'Finish level', 'Complete the level you are playing', true]],
  word: [['answer', 'Solve this jewel', 'Fill in the answer now', true]],
  stack: [['perfect', 'Always perfect', 'Every slab lands perfectly']],
  archery: [['aim', 'Auto aim', 'The sight finds the target by itself'], ['ammo', 'Endless arrows', 'You never run out'], ['wind', 'No wind', 'The wind does nothing'], ['slow', 'Slow time', 'Everything moves at half speed'], ['open', 'Open all shots', 'Every trick shot is open'], ['win', 'Win the cup', 'End the cup in first place now', true]],
  zone: [['god', 'God mode', 'Bullets and the zone do nothing'], ['aim', 'Auto aim', 'Your aim locks onto the closest player'], ['ammo', 'Endless ammo', 'Never reload'], ['rapid', 'Rapid fire', 'Shoot three times faster'], ['speed', 'Super speed', 'Run much faster'], ['ghost', 'Walk through walls', 'Walls do not stop you'], ['gun', 'Get a sniper', 'Get the best gun now', true], ['win', 'Win the match', 'Eliminate every bot now', true]],
  hop: [['god', 'Can not fall', 'You bounce back up and monsters pop'], ['jet', 'Endless rocket', 'Fly up forever'], ['up', 'Jump 500 higher', 'Skip ahead right now', true]],
  vault: [['auto', 'Auto tap', 'Taps the key 15 times a second (the fastest the server allows)']],
  booths: [['glow', 'Glowing booth', 'Your booth glows in its color'], ['party', 'Confetti', 'Fire confetti now', true]],
  tycoon: [['x10', '10x money', 'Everything earns ten times more'], ['auto', 'Auto tap', 'Taps the crystal 20 times a second'], ['money', 'Get $1B', 'Add one billion money now', true], ['reset', 'Reset save', 'Start the tycoon from zero', true]],
  kart: [['boost', 'Endless boost', 'Your kart is always boosting'], ['items', 'Endless rockets', 'You always hold a rocket'], ['tank', 'Tank mode', 'Rockets and mines can not spin you out'], ['slow', 'Slow bots', 'Every bot drives slower'], ['lap', 'Finish lap', 'Count this lap now', true]],
  obby: [['build', 'Build mode', 'Look at a block: G grab and move, B new block, X delete. Nothing is saved'], ['fly', 'Fly', 'Space goes up, C goes down. You can not fall out'], ['god', 'God mode', 'Red parts and falling do nothing'], ['skip', 'Skip stage', 'Jump to the next checkpoint', true], ['world', 'Finish world', 'Go straight to the finish', true]],
};
const S = 'ad_owner_' + GAME;
const state = (() => { try { return JSON.parse(sessionStorage.getItem(S) || '{}'); } catch { return {}; } })();
const save = () => { try { sessionStorage.setItem(S, JSON.stringify(state)); } catch {} };
const listeners = [];
window.ADOwner = { owner: false, has: (k) => !!(window.ADOwner.owner && state[k]), on: (fn) => listeners.push(fn) };
const css = `.ado-pill{position:fixed;left:16px;bottom:120px;z-index:60;height:42px;padding:0 15px;border:0;border-radius:13px;background:#f4c21f;color:#17130a;font:800 14px Rubik,system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #a97f08}
.ado{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;padding:14px;background:rgba(10,11,15,.72);font:500 15px/1.4 Rubik,system-ui,sans-serif;color:#fff}.ado.hidden{display:none}.ado *{box-sizing:border-box}
.ado-card{width:min(600px,100%);max-height:88vh;overflow:auto;padding:20px;border-radius:20px;background:#22252d;scrollbar-width:thin;scrollbar-color:#454b59 transparent}
.ado h3{margin:0 0 4px;font:900 25px/1.1 Rubik,system-ui,sans-serif;letter-spacing:-.02em}.ado small{color:#a9b0bf;font-size:14px}.ado h4{margin:20px 0 9px;font:800 17px/1.2 Rubik,system-ui,sans-serif}
.ado-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:13px;background:#2d313b;margin-bottom:7px}.ado-row b{display:block;font-weight:700;font-size:15px}.ado-row span{font-size:14px;color:#a9b0bf}.ado-row>div{flex:1;min-width:0}
.ado button{font-family:Rubik,system-ui,sans-serif;cursor:pointer}.ado-tg{width:54px;height:32px;flex:none;border-radius:99px;border:0;background:#17191f;position:relative}.ado-tg:after{content:'';position:absolute;left:5px;top:5px;width:22px;height:22px;border-radius:50%;background:#a9b0bf;transition:.2s}.ado-tg.on{background:#58c322}.ado-tg.on:after{left:27px;background:#fff}
.ado-go{min-height:40px;padding:0 16px;border-radius:11px;border:0;background:#f4c21f;color:#17130a;font-weight:800;font-size:14.5px;text-decoration:none;display:inline-flex;align-items:center}.ado-go.full{width:100%;justify-content:center;min-height:50px;margin-top:14px;font-size:16px}
.ado input{width:100%;height:46px;padding:0 13px;border-radius:12px;border:0;background:#17191f;color:#fff;font:600 16px Rubik,system-ui,sans-serif}
.ado-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.ado-grid label{font-size:13.5px;color:#a9b0bf}.ado-msg{min-height:20px;font-size:14.5px;margin-top:8px}.ado-x{float:right;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:12px;background:#2d313b;color:#fff;font-size:18px}@media (max-width:520px){.ado-grid{grid-template-columns:repeat(2,1fr)}}`;
async function init() {
  if (!me || !me.id) return;
  let ok = false; try { ok = await rpc('hub_is_owner', { p_id: me.id, p_token: me.token }); } catch {}
  if (ok !== true) return;
  window.ADOwner.owner = true; listeners.forEach((f) => f());
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const pill = document.createElement('button'); pill.className = 'ado-pill'; pill.textContent = 'Owner'; if (['hoops', 'penalty', 'pong', 'soccer', 'volley'].includes(GAME)) pill.style.bottom = '14px'; document.body.appendChild(pill);
  const box = document.createElement('div'); box.className = 'ado hidden'; document.body.appendChild(box);
  const pw = POWERS[GAME] || [];
  box.innerHTML = `<div class="ado-card"><button class="ado-x" data-x>✕</button><h3>Owner tools</h3><small>Only you can see this. Powers reset when you close the tab.</small>
${pw.length ? `<h4>Powers in this game</h4>${pw.map(([k, n, d, once]) => `<div class="ado-row"><div><b>${n}</b><span>${d}</span></div>${once ? `<button class="ado-go" data-once="${k}">Use</button>` : `<button class="ado-tg${state[k] ? ' on' : ''}" data-tg="${k}" aria-label="${n}"></button>`}</div>`).join('')}` : ''}
<h4>Change the numbers of a player</h4><input data-q placeholder="Type a player's name">
<div data-res></div><div data-ed></div><div class="ado-msg" data-msg></div><a class="ado-go full" href="${new URL('./#admin', import.meta.url).href}">Open the admin panel</a></div>`;
  const q = (s) => box.querySelector(s), msg = (t, good) => { const m = q('[data-msg]'); m.textContent = t; m.style.color = good ? '#3ee08a' : '#ff8a8a'; };
  pill.onclick = () => box.classList.remove('hidden');
  box.addEventListener('click', async (e) => {
    if (e.target === box || e.target.closest('[data-x]')) return box.classList.add('hidden');
    const tg = e.target.closest('[data-tg]'); if (tg) { const k = tg.dataset.tg; state[k] = !state[k]; tg.classList.toggle('on', state[k]); save(); listeners.forEach((f) => f(k)); dispatchEvent(new CustomEvent('ad-owner', { detail: k })); return; }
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
