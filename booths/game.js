// Key Booths: open a booth with a sign and a goal; other players give you keys. Original game for AD GAMES.
import { Hub } from '../hubkit.js';
const LB = { url: 'https://qcwrkqcoehmpftdwwkwj.supabase.co', key: 'sb_publishable_S1aFNRGCgsl8yxPbBEGd6g_g6iJyaj9' };
const rpc = (fn, a) => fetch(LB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: LB.key }, body: JSON.stringify(a || {}) }).then((r) => r.json());
const $ = (i) => document.getElementById(i), fmt = (n) => Math.floor(n).toLocaleString();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const COLS = { gold: '#ffd23f', pink: '#ff6fb5', blue: '#2bc8ff', green: '#3ee08a', purple: '#a77bff', red: '#ff5a5a' };
const SKIN = { s_neon: 'purple', s_candy: 'pink', s_royal: 'blue' };
const OWN = (k) => window.ADOwner && window.ADOwner.has(k);
let col = 'gold', keys = null, mine = null, seen = new Set(), firstGot = true;
const auth = () => (Hub.me ? { p_id: Hub.me.id, p_token: Hub.me.token } : { p_id: null, p_token: null });
function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('show'); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('show'), 3200); }
let ac; function chime() { try { ac = ac || new AudioContext(); const n = ac.currentTime; [784, 1047, 1319].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, n + i * 0.08); g.gain.exponentialRampToValueAtTime(0.12, n + i * 0.08 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, n + i * 0.08 + 0.4); o.connect(g).connect(ac.destination); o.start(n + i * 0.08); o.stop(n + i * 0.08 + 0.45); }); } catch {} }
$('cols').innerHTML = Object.entries(COLS).map(([k, c]) => `<button data-c="${k}" style="background:${c}" class="${k === col ? 'on' : ''}" aria-label="${k}"></button>`).join('');
$('cols').onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; col = b.dataset.c; $('cols').querySelectorAll('button').forEach((q) => q.classList.toggle('on', q === b)); };
async function setBooth(open) {
  if (!Hub.me) return;
  const r = await rpc('hub_booth_set', { ...auth(), p_msg: $('msg').value, p_goal: +$('goal').value || 1000, p_color: col, p_open: open }).catch(() => null);
  if (r && r.ok) { toast(open ? 'Your booth is open! Share it with friends.' : 'Your booth is closed.'); refresh(); }
  else $('mineInfo').textContent = r && r.error === 'rude' ? 'That sign is not allowed. Try other words.' : 'Could not save your booth. Try again.';
}
$('openB').onclick = () => setBooth(true); $('closeB').onclick = () => setBooth(false);
async function give(id, amt, btn) {
  if (!Hub.me) return;
  if (amt === 'x') { const v = prompt('How many keys do you want to give?'); amt = Math.floor(+v); if (!(amt > 0)) return; }
  btn.disabled = true;
  const r = await rpc('hub_donate', { ...auth(), p_to: id, p_amount: amt }).catch(() => null);
  btn.disabled = false;
  if (r && r.ok) { keys = r.coins; $('keys').textContent = fmt(keys); const b = btn.getBoundingClientRect(), f = document.createElement('div'); f.className = 'fly'; f.textContent = '-' + fmt(r.amount) + ' 🔑'; f.style.left = b.left + 'px'; f.style.top = b.top + 'px'; document.body.appendChild(f); setTimeout(() => f.remove(), 1000); chime(); refresh(); }
  else toast(r && r.error === 'keys' ? 'You do not have that many keys.' : r && r.error === 'slow' ? 'One gift a second, please.' : r && r.error === 'closed' ? 'That booth just closed.' : r && r.error === 'full' ? 'They already have the most keys possible.' : 'Could not give keys right now.');
}
function render(d) {
  const list = d.booths || [], me = list.find((b) => b.mine), glow = OWN('glow');
  mine = me || null;
  $('raised').textContent = fmt(me ? me.raised : 0);
  $('mineInfo').innerHTML = me ? `Your booth is <b>open</b>. Raised <b>${fmt(me.raised)}</b> of ${fmt(me.goal)} keys.` : 'Write a sign, pick a goal and a color, then open your booth.';
  if (me && document.activeElement !== $('msg') && !$('msg').dataset.set) { $('msg').value = me.msg; $('goal').value = me.goal; col = me.color; $('msg').dataset.set = 1; $('cols').querySelectorAll('button').forEach((q) => q.classList.toggle('on', q.dataset.c === col)); }
  const sk = window.ADStore && SKIN[window.ADStore.skin()];
  $('grid').innerHTML = list.length ? list.map((b) => { const c = COLS[b.mine && sk ? sk : b.color] || COLS.gold, p = Math.min(100, (b.raised / Math.max(1, b.goal)) * 100);
    return `<div class="booth${b.mine ? ' me' : ''}${b.mine && glow ? ' glow' : ''}" style="--c:${c}"><div class="aw"></div><div class="in"><div class="nm"><i>${esc((b.name || '?')[0].toUpperCase())}</i>${esc(b.name)}${b.mine ? ' (you)' : ''}</div><div class="ms">${esc(b.msg || 'Thanks for any keys!')}</div>
    <div class="bar"><b style="width:${p}%"></b></div><div class="amt"><span><b>${fmt(b.raised)}</b> raised</span><span>goal ${fmt(b.goal)}</span></div>
    <div class="give">${[10, 100, 1000].map((a) => `<button data-to="${b.id}" data-a="${a}">${a >= 1000 ? a / 1000 + 'K' : a}</button>`).join('')}<button data-to="${b.id}" data-a="x">Other</button></div></div></div>`; }).join('')
    : '<div class="empty"><b>No booths are open right now</b>Open yours above and tell your friends to come give keys. This is how a booth looks:</div>' + [['Maya', 'Saving up for the Grim Reaper!', 4200, 10000, 'pink'], ['Leo', 'Every key helps, thank you!', 820, 1000, 'blue'], ['Sam', 'Road to Headless', 150, 5000, 'green']].map(([n, m, r, gl, c]) => `<div class="booth demo" style="--c:${COLS[c]}"><div class="aw"></div><div class="in"><div class="nm"><i>${n[0]}</i>${n} <small style="margin-left:auto;font-size:10px;letter-spacing:.14em;color:#9aa6c8">EXAMPLE</small></div><div class="ms">${m}</div><div class="bar"><b style="width:${(r / gl) * 100}%"></b></div><div class="amt"><span><b>${fmt(r)}</b> raised</span><span>goal ${fmt(gl)}</span></div><div class="give"><button disabled>10</button><button disabled>100</button><button disabled>1K</button><button disabled>Other</button></div></div></div>`).join('');
  $('feed').innerHTML = (d.feed || []).map((f) => `<div><b>${esc(f.from)}</b> gave <b>${esc(f.to)}</b> <em>${fmt(f.amount)} 🔑</em></div>`).join('') || '<div>No gifts yet.</div>';
  for (const g of d.got || []) { if (seen.has(g.id)) continue; seen.add(g.id); if (!firstGot) { toast(`${g.from} gave you ${fmt(g.amount)} keys!`); chime(); try { window.ADStore && window.ADStore.celebrate(); } catch {} } }
  firstGot = false;
  if (d.coins != null) { keys = d.coins; $('keys').textContent = fmt(keys); }
}
$('grid').onclick = (e) => { const b = e.target.closest('[data-to]'); if (b) give(+b.dataset.to, b.dataset.a === 'x' ? 'x' : +b.dataset.a, b); };
async function refresh() { const d = await rpc('hub_booths_list', auth()).catch(() => null); if (d && d.ok) render(d); }
addEventListener('ad-owner-once', (e) => { if (e.detail === 'party') try { window.ADStore && window.ADStore.celebrate(); } catch {} });
(async () => { await Hub.keys(); await refresh(); setInterval(refresh, 4000); })();
