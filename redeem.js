// Redeem box on the AD GAMES hub. Normal codes give keys or items. The owner code brings back the owner's own account on this device.
import { URL as SB_URL, KEY as SB_KEY } from './js/net.js';
const rpc = async (fn, a) => { const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(a || {}) }); return r.json(); };
const $ = (i) => document.getElementById(i);
const st = document.createElement('style');
st.textContent = `.hb-redeem{display:flex;gap:12px;margin-top:14px;max-width:620px}.hb-redeem input{flex:1;min-width:0;height:56px;padding:0 18px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(10,12,20,.72);color:#e9eef7;font:inherit;font-size:16px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;outline:none}.hb-redeem input:focus{border-color:#2bc8ff;box-shadow:0 0 0 3px rgba(43,200,255,.2)}
.hb-redeem-msg{min-height:22px;margin-top:10px;font-size:14px;font-weight:700}.hb-redeem-msg.ok{color:#3ee08a}.hb-redeem-msg.err{color:#ff8a8a}
html.ad-light .hub:not(.hb-sub) .hb-redeem input{background:#fff;border-color:rgba(20,30,60,.14);color:#1b2233}html.ad-light .hub:not(.hb-sub) .hb-redeem-msg.ok{color:#14a35a}`;
document.head.appendChild(st);
const me = () => { try { return JSON.parse(localStorage.getItem('rv_identity') || 'null'); } catch { return null; } };
async function go() {
  const code = $('hbCode').value.trim(), m = $('hbRedeemMsg'); if (!code) return;
  const say = (t, ok) => { m.textContent = t; m.className = 'hb-redeem-msg ' + (ok ? 'ok' : 'err'); };
  say('Checking...', true); m.className = 'hb-redeem-msg';
  let r; try { r = await rpc('hub_owner_claim', { p_code: code }); } catch { return say('Codes are offline right now.'); }
  if (r && r.ok) {
    const cur = me(); $('hbCode').value = '';
    if (cur && cur.id === r.id) return say('👑 You are already on your owner account. Everything is unlocked.', true);
    localStorage.setItem('rv_identity', JSON.stringify({ id: r.id, token: r.token, name: r.name }));
    say(`👑 Welcome back, ${r.name || 'owner'}. Loading your owner account...`, true);
    return setTimeout(() => location.reload(), 1200);
  }
  const busy = r && r.error === 'wait';
  const id = me(); if (!id) return say('Play any game once first, then redeem.');
  try { r = await rpc('rv_redeem', { p_id: id.id, p_token: id.token, p_code: code }); } catch { return say('Codes are offline right now.'); }
  if (r && r.ok) { $('hbCode').value = ''; window.dispatchEvent(new CustomEvent('rv-refresh-coins')); window.ADGuard && window.ADGuard.check(); return say(`The code worked. ${[r.coins_added ? `${Number(r.coins_added).toLocaleString('en-US')} keys` : '', r.item ? 'a new item' : ''].filter(Boolean).join(' and ')}${r.coins_added || r.item ? ' for you.' : 'Your gift is on its way.'}`, true); }
  const E = { invalid: 'That code does not exist.', used_up: 'That code has no uses left.', already: 'You already used this code.', ended: 'That code has ended.', banned: 'Banned accounts can not use codes.' };
  say(busy && r && r.error === 'invalid' ? 'Too many tries. Wait a few minutes.' : E[r && (r.error || r.message)] || 'Could not redeem that code.');
}
const init = () => { const b = $('hbRedeem'); if (!b) return; b.onclick = go; $('hbCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
