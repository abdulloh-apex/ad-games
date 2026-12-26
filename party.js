// AD GAMES · play with friends. A room code, invites that only friends can see, and a live board of everyone's results.
// Each game loads <script type="module" src="../party.js?g=GAME_ID"></script> and may call window.ADParty.report({ score, status, won, done }).
import { URL as SB_URL, KEY as SB_KEY } from './js/net.js';
const GAME = new URL(import.meta.url).searchParams.get('g') || 'game';
const ROOT = new URL('./', import.meta.url).href;
const NAMES = { drive: 'Apex Drive', wings: 'Storm Wings', fists: 'Storm Fists', pines: 'Ember Pines', trail: 'Trail Kings', slap: 'Crown Slap', train: 'Last Train', heist: 'Pet Heist', vault: 'Vault Tap', booths: 'Key Booths', zone: 'Zone Royale', hop: 'Sky Hop', tycoon: 'Crown Tycoon', chess: 'Crown Chess', snake: 'Snake Arena', slice: 'Slice Storm', bricks: 'Brick Blitz', blocks: 'Block Burst', merge: 'Gem Merge', stack: 'Sky Stack', cards: 'Crown Cards', judo: 'Judo Clash', pool: 'Crown Pool', kart: 'Rift Kart', domino: 'Domino Duel', word: 'Word Crown', mystery: 'Shadow Manor', chameleon: 'Crown Chameleon', obby: 'Sky Rift Obby', dash: 'Crown Dash', bee: 'Crown Bee', sleigh: 'Powder Rush' };
let me = null; try { me = JSON.parse(localStorage.getItem('rv_identity') || 'null'); } catch {}
if (!(me && me.id && me.token)) me = null;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rpc = async (fn, a) => { const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(a || {}) }); return r.json(); };
let sb = null, room = null, ch = null, players = new Map(), mine = { score: 0, status: 'Ready', won: null }, friends = null;
async function client() { if (sb) return sb; const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'); sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } }); return sb; }
async function myFriends() {
  if (!me) return [];
  if (friends) return friends;
  const r = await rpc('rv_friends_list', { p_id: me.id, p_token: me.token }).catch(() => null);
  friends = (r && r.ok ? r.rows : []).filter((f) => f.state === 'friends'); return friends;
}
const code = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');

// ---- UI
const css = `
#adp-btn{position:fixed;left:16px;bottom:16px;z-index:2147482000;display:flex;align-items:center;gap:8px;padding:11px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(14,16,26,.82);backdrop-filter:blur(12px);color:#fff;font:700 14px -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.45);transition:transform .15s}
#adp-btn{padding:5px 16px 5px 5px!important;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05)),rgba(12,14,24,.78)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 8px 22px rgba(0,0,0,.4)!important;transition:transform .15s,box-shadow .2s}#adp-btn .adpi{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#2bc8ff,#8b5cff);box-shadow:0 2px 8px rgba(43,200,255,.45)}#adp-btn:hover{transform:translateY(-2px)}#adp-btn:active{transform:scale(.95)}#adp-btn i{font-style:normal;min-width:20px;height:20px;border-radius:99px;background:#2bc8ff;color:#05121c;font-size:12px;display:grid;place-items:center;padding:0 5px}
#adp{position:fixed;left:16px;bottom:72px;z-index:2147482001;width:min(340px,calc(100vw - 32px));max-height:min(560px,calc(100vh - 100px));overflow:auto;padding:16px;border-radius:22px;background:rgba(12,14,24,.94);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 70px rgba(0,0,0,.6);color:#e9eef7;font:14px -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;animation:adpIn .3s cubic-bezier(.2,1.2,.4,1)}
#adp.hide{display:none}@keyframes adpIn{from{opacity:0;transform:translateY(14px) scale(.97)}}
#adp h3{margin:0 0 4px;font-size:17px}#adp .mut{color:#8f9bb3;font-size:12px}
#adp .code{margin:12px 0;padding:12px;border-radius:14px;text-align:center;font:900 30px ui-monospace,Menlo,monospace;letter-spacing:.3em;background:linear-gradient(135deg,rgba(43,200,255,.15),rgba(139,92,255,.15));border:1px solid rgba(43,200,255,.35)}
#adp .row{display:flex;gap:8px;margin-top:10px}#adp input{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#fff;font:700 15px inherit;letter-spacing:.2em;text-transform:uppercase}
#adp button.b{padding:10px 14px;border:0;border-radius:12px;font-weight:800;color:#fff;cursor:pointer;background:linear-gradient(135deg,#2bc8ff,#8b5cff)}#adp button.g{background:rgba(255,255,255,.08)}
#adp .sec{margin:16px 0 6px;font-size:11px;font-weight:900;letter-spacing:.18em;color:#8f9bb3}
#adp .p{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:12px;background:rgba(255,255,255,.05);margin-bottom:6px}
#adp .p b{flex:1}#adp .p small{color:#8f9bb3}#adp .p em{font-style:normal;font-weight:900;color:#ffd65a}
#adp .p.win{box-shadow:inset 0 0 0 1px #3ee08a}#adp .p .dot{width:8px;height:8px;border-radius:50%;background:#3ee08a}
#adp-toast{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:2147483600;display:flex;align-items:center;gap:12px;padding:12px 14px 12px 18px;border-radius:18px;background:rgba(12,14,24,.95);border:1px solid rgba(43,200,255,.5);box-shadow:0 20px 50px rgba(0,0,0,.6);color:#fff;font:600 14px -apple-system,system-ui,sans-serif;animation:adpIn .35s cubic-bezier(.2,1.2,.4,1)}
#adp-toast button{padding:9px 14px;border:0;border-radius:12px;font-weight:800;cursor:pointer}#adp-toast .y{background:#2bc8ff;color:#05121c}#adp-toast .n{background:rgba(255,255,255,.1);color:#fff}
#adp-btn{height:42px;padding:0 15px 0 6px!important;border:0;border-radius:13px;background:#22252d!important;font:700 14px Rubik,system-ui,-apple-system,'Segoe UI',sans-serif;box-shadow:0 3px 0 rgba(0,0,0,.35)!important;backdrop-filter:none}#adp-btn .adpi{border-radius:9px;background:#2f6fd6;box-shadow:none}#adp-btn:hover{background:#2d313b!important}#adp-btn i{background:#58c322;color:#0e1c05}
#adp{border:0;border-radius:18px;background:#22252d;backdrop-filter:none;color:#fff;font:500 15px Rubik,system-ui,-apple-system,'Segoe UI',sans-serif}#adp h3{font-weight:900;font-size:20px}#adp .mut,#adp .p small{color:#a9b0bf}#adp .sec{font-weight:700;font-size:14px;letter-spacing:0;color:#a9b0bf}#adp .code{border:0;background:#17191f;color:#f4c21f}#adp input{border:0;background:#17191f}#adp button.b{background:#f4c21f;color:#17130a;font-family:inherit}#adp button.g{background:#3a3f4b;color:#fff}#adp .p{background:#2d313b}
#adp-toast{border:0;border-radius:15px;background:#22252d;font-family:Rubik,system-ui,-apple-system,'Segoe UI',sans-serif}#adp-toast .y{background:#f4c21f;color:#17130a}
@media (max-width:760px),(max-height:520px){#adp-btn{width:44px;height:44px;padding:7px!important}#adp-btn span{display:none}}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
const btn = document.createElement('button'); btn.id = 'adp-btn'; btn.innerHTML = '<b class="adpi"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3 3 0 0 1 0 6M18 14.4c1.8.8 3 2.9 3 5.6"/></svg></b><span>Play with friends</span>';
const box = document.createElement('div'); box.id = 'adp'; box.className = 'hide';
btn.onclick = () => { box.classList.toggle('hide'); if (!box.classList.contains('hide')) draw(); };
const add = () => { if (GAME !== 'hub') document.body.append(btn, box); }; if (document.body) add(); else addEventListener('DOMContentLoaded', add);

function board() {
  const all = [...players.values()].sort((a, b) => (b.won === true) - (a.won === true) || (b.score || 0) - (a.score || 0));
  return all.map((p) => `<div class="p${p.won ? ' win' : ''}"><span class="dot"></span><b>${p.badge ? esc(p.badge) + ' ' : ''}${esc(p.name)}${p.id === me.id ? ' (you)' : ''}<br><small>${esc(p.status || '')}</small></b><em>${p.score ?? ''}</em></div>`).join('');
}
async function draw() {
  if (!me) { box.innerHTML = `<h3>Play with friends</h3><p class="mut">Make a name in any AD game first. Then you can invite friends here.</p>`; return; }
  if (!room) {
    box.innerHTML = `<h3>Play with friends</h3><p class="mut">Make a room and invite friends, or type a friend's room code. Everyone plays ${esc(NAMES[GAME] || 'this game')} and the board shows who does best.</p>
      <div class="row"><button class="b" data-a="make">Make a room</button></div><div class="row"><input id="adp-code" maxlength="5" placeholder="CODE"><button class="b g" data-a="join">Join</button></div>`;
    return;
  }
  const fr = await myFriends();
  box.innerHTML = `<h3>Room</h3><p class="mut">Friends with this code join your room.</p><div class="code">${room}</div>
    <div class="sec">IN THIS ROOM</div>${board()}
    <div class="sec">INVITE A FRIEND</div>${fr.length ? fr.map((f) => `<div class="p"><b>${esc(f.name)}<br><small>${f.online ? 'online' : 'offline'}</small></b><button class="b" data-inv="${f.id}">Invite</button></div>`).join('') : '<p class="mut">No friends yet. Add friends from the hub.</p>'}
    <div class="row"><button class="b g" data-a="leave">Leave room</button></div>`;
}
box.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-a]'), inv = e.target.closest('[data-inv]');
  if (a && a.dataset.a === 'make') join(code());
  if (a && a.dataset.a === 'join') { const v = (box.querySelector('#adp-code').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length === 5) join(v); }
  if (a && a.dataset.a === 'leave') leave();
  if (inv) { inv.disabled = true; inv.textContent = 'Sent'; invite(+inv.dataset.inv); }
});

// ---- room
async function join(c) {
  if (!me) return; await leave(true); room = c; players = new Map([[me.id, { id: me.id, name: me.name || 'You', ...mine }]]);
  const s = await client(); ch = s.channel(`adp-${GAME}-${c}`, { config: { broadcast: { self: false }, presence: { key: String(me.id) } } });
  ch.on('presence', { event: 'sync' }, () => {
    const now = ch.presenceState(); const ids = new Set();
    for (const k in now) { const v = now[k][0]; if (!v) continue; ids.add(v.id); players.set(v.id, { ...(players.get(v.id) || {}), ...v }); }
    for (const id of [...players.keys()]) if (!ids.has(id) && id !== me.id) players.delete(id);
    count(); if (!box.classList.contains('hide')) draw();
  });
  ch.on('broadcast', { event: 'st' }, ({ payload }) => { if (payload && payload.id) { players.set(payload.id, { ...(players.get(payload.id) || {}), ...payload }); if (payload.done && payload.id !== me.id) toast(`${esc(payload.name)}: ${esc(payload.status || 'finished')}${payload.score != null ? ' · ' + payload.score : ''}`); if (!box.classList.contains('hide')) draw(); } });
  ch.subscribe(async (s2) => { if (s2 === 'SUBSCRIBED') await ch.track({ id: me.id, name: me.name || 'Player', ...mine }); });
  history.replaceState(null, '', location.pathname + '?room=' + c); count(); draw();
}
async function leave(quiet) { if (ch) { try { await ch.unsubscribe(); } catch {} ch = null; } room = null; players.clear(); count(); if (!quiet) { history.replaceState(null, '', location.pathname); draw(); } }
function count() { btn.innerHTML = room ? `<b class="adpi"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3 3 0 0 1 0 6M18 14.4c1.8.8 3 2.9 3 5.6"/></svg></b><span>Room ${room}</span> <i>${Math.max(1, players.size)}</i>` : '<b class="adpi"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3 3 0 0 1 0 6M18 14.4c1.8.8 3 2.9 3 5.6"/></svg></b><span>Play with friends</span>'; }
async function invite(id) {
  const s = await client(); const c2 = s.channel('rvu-' + id, { config: { broadcast: { self: false } } });
  c2.subscribe((x) => { if (x === 'SUBSCRIBED') { c2.send({ type: 'broadcast', event: 'hubinvite', payload: { from: me.id, name: me.name, game: GAME, code: room } }); setTimeout(() => c2.unsubscribe(), 1500); } });
}
// what each game sends: its score and a short status line ("Stage 12", "Won", "Score 1280")
function report(o) {
  mine = { ...mine, ...o }; if (!room || !ch) return;
  const p = { id: me.id, name: me.name || 'Player', badge: (window.ADStore && window.ADStore.badge()) || '', ...mine }; players.set(me.id, p);
  ch.send({ type: 'broadcast', event: 'st', payload: p }); ch.track(p).catch(() => {});
  if (!box.classList.contains('hide')) draw();
}
let lastSent = 0, pending = null;
window.ADParty = { get room() { return room; }, report(o) { pending = o; const now = Date.now(); if (o.done || now - lastSent > 700) { lastSent = now; report(pending); pending = null; } else setTimeout(() => { if (pending) { lastSent = Date.now(); report(pending); pending = null; } }, 750); } };

// ---- invites from friends (only shown when the sender is on your friends list)
function toast(html, yes) {
  document.getElementById('adp-toast')?.remove(); const t = document.createElement('div'); t.id = 'adp-toast';
  t.innerHTML = `<span>${html}</span>${yes ? '<button class="y">Join</button><button class="n">Not now</button>' : ''}`; document.body.appendChild(t);
  if (yes) { t.querySelector('.y').onclick = () => { t.remove(); yes(); }; t.querySelector('.n').onclick = () => t.remove(); } else setTimeout(() => t.remove(), 4000);
}
async function listen() {
  if (!me) return; const s = await client();
  s.channel('rvu-' + me.id, { config: { broadcast: { self: false } } }).on('broadcast', { event: 'hubinvite' }, async ({ payload: p }) => {
    if (!p || !/^[A-Z0-9]{5}$/.test(p.code || '') || !NAMES[p.game]) return;
    const fr = await myFriends(); const f = fr.find((x) => x.id === p.from); if (!f) return;
    toast(`👥 <b>${esc(f.name)}</b> invites you to ${esc(NAMES[p.game])}`, () => { if (p.game === GAME) join(p.code); else location.href = ROOT + p.game + '/?room=' + p.code; });
  }).subscribe();
}
const q = new URLSearchParams(location.search).get('room');
if (GAME !== 'hub' && q && /^[A-Z0-9]{5}$/.test(q.toUpperCase())) setTimeout(() => join(q.toUpperCase()), 300);
setTimeout(listen, 1500);
