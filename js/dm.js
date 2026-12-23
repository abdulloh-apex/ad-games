// Messages between friends. Only accepted friends can write to each other (checked on the server).
import { Net } from './net.js';
import { Online } from './online.js';
import { Sound } from './audio.js';
import { filterText, isMuted, rememberChat, openReport } from './safety.js';

const $ = (id) => document.getElementById(id);
let ctx = null; // { inMatch(), toast(name, text, cb), gameLine(f, text, mine), changed() }
let cur = null; // the open chat: { id, name, last } or a group: { gid, name, last, members }
// stickers: a message that is just ":s:" and one of these shows big
export const STICKERS = ['😂', '🔥', '👍', '😎', '💀', '🎉', '😭', '❤️', '🤝', '👑', '🎯', '🏆', '😡', '🤣', '👀', 'GG', '🥶', '🤯', '😈', '🥳', '🫡', '🤡', '👻', '🐐', '💯', '⚡', '🚀', '💎', '🍕', '🎮', '⚽', '🥋', '🎱', '♟️', '🏎️', '🧩', '🌈', '🦄', '🐉', '🎁', 'EZ', 'GGWP', 'LOL', 'NOOB', 'W', 'L', 'BRB', 'GL HF'];
// emojis to add inside a message
const EMOJI = '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 😉 😊 😇 🥰 😍 🤩 😘 😋 😛 😜 🤪 😝 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 😴 😷 🤒 🥵 🥶 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽 👾 🤖 😺 😸 😹 😻 🙈 🙉 🙊 💋 💌 💘 💝 💖 💗 💓 💞 💕 💟 ❣️ 💔 ❤️ 🧡 💛 💚 💙 💜 🤎 🖤 🤍 💯 💢 💥 💫 💦 💨 💬 💭 💤 👋 🤚 ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🤝 🙏 💪 🦾 🧠 👀 🔥 ⭐ 🌟 ✨ ⚡ 🌈 ☀️ 🌙 ❄️ 🎉 🎊 🎁 🏆 🥇 🥈 🥉 🎮 🕹️ 🎯 🎲 🧩 ⚽ 🏀 🏈 🎾 🥋 🎱 ♟️ 🏎️ 🚀 🛸 💎 👑 🍕 🍔 🍟 🌭 🍿 🍩 🍪 🎂 🍫 🍦 🥤 🧃 🐶 🐱 🦊 🐼 🐸 🐵 🦁 🐯 🐉 🦄 🐍 🦈'.split(' ');
// moving stickers (":s:a:N") and AD logo stickers (":s:ad:N")
export const ANIM = [['😂', 'shake'], ['❤️', 'beat'], ['🔥', 'flick'], ['🎉', 'pop'], ['👋', 'wave'], ['💀', 'spin'], ['😎', 'bob'], ['🤯', 'pop'], ['🥶', 'shake'], ['😡', 'shake'], ['🥳', 'bob'], ['👑', 'shine'], ['⚡', 'flick'], ['🚀', 'fly'], ['💎', 'shine'], ['🏆', 'shine'], ['👀', 'look'], ['🤣', 'spin'], ['😭', 'bob'], ['🐉', 'fly'], ['🥋', 'wave'], ['⚽', 'spin'], ['🎯', 'pop'], ['🌈', 'shine']];
export const ADS = ['GG', 'W', 'LET\'S GO', 'GOOD GAME', 'NICE', 'BRB', 'GL HF', 'EZ', 'OOPS', 'LOL', '1V1 ME', 'THANKS'];
const stickerOf = (t) => {
  if (!t.startsWith(':s:')) return null; const v = t.slice(3);
  if (v.startsWith('a:')) { const a = ANIM[+v.slice(2)]; return a ? { anim: a } : null; }
  if (v.startsWith('ad:')) { const a = ADS[+v.slice(3)]; return a ? { ad: a } : null; }
  return STICKERS.includes(v) ? v : null;
};
const grpUnread = new Map(), grpTold = new Map();
let groups = [];
export const myGroups = () => groups;
export const grpUnreadOf = (g) => grpUnread.get(g) || 0;
const unread = new Map(), told = new Map();
let last = null, busy = false, again = false;
export const unreadOf = (id) => unread.get(id) || 0;
export const unreadAll = () => [...unread.values()].reduce((a, b) => a + b, 0);
export const lastDm = () => last;

function line(m) {
  const el = document.createElement('div'), t = new Date(m.at || Date.now());
  const st = stickerOf(m.txt);
  el.className = 'dm-m' + (m.mine ? ' me' : '') + (st ? ' sticker' : '');
  const s = document.createElement('span'), w = document.createElement('small');
  if (st && st.anim) { s.textContent = st.anim[0]; s.className = 'stk-a stk-' + st.anim[1]; }
  else if (st && st.ad) { s.className = 'stk-ad'; s.innerHTML = '<img src="assets/logo-xmas.png" alt="AD"><b></b>'; s.querySelector('b').textContent = st.ad; }
  else s.textContent = st || filterText(m.txt); w.textContent = t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (cur && cur.gid && !m.mine) { const n = document.createElement('b'); n.className = 'dm-who'; n.textContent = m.name || 'Player'; el.append(n); }
  el.append(s, w);
  return el;
}
function add(rows) {
  const log = $('dmLog');
  if (rows.length && log.querySelector('.muted')) log.innerHTML = '';
  for (const m of rows) { if (m.id <= cur.last) continue; if (cur.gid && !m.mine && isMuted(m.sender)) continue; cur.last = m.id; log.appendChild(line(m)); if (!m.mine) rememberChat(cur.gid ? m.sender : cur.id, cur.gid ? m.name : cur.name, m.txt); }
  log.scrollTop = log.scrollHeight;
}
async function pull() {
  if (!cur) return;
  if (cur.gid) {
    const g = cur.gid, r = await Net.grpMsgs(g, cur.last);
    if (!cur || cur.gid !== g) return;
    if (!r || !r.ok) { if (!cur.last) $('dmLog').innerHTML = `<div class="muted">${r && r.error === 'member' ? 'You are not in this group anymore.' : 'You are offline right now.'}</div>`; return; }
    if (!cur.last && !r.rows.length) $('dmLog').innerHTML = '<div class="muted">Say hi to the group! 👋</div>';
    add(r.rows); $('dmInput').disabled = false; $('dmInput').placeholder = 'Write to the group...';
    if (grpUnread.delete(g)) ctx.changed();
    return;
  }
  const id = cur.id, r = await Net.dmList(id, cur.last);
  if (!cur || cur.id !== id) return;
  if (!r || !r.ok) { if (!cur.last) $('dmLog').innerHTML = '<div class="muted">You are offline right now.</div>'; return; }
  if (!cur.last && !r.rows.length) $('dmLog').innerHTML = '<div class="muted">Say hi! 👋</div>';
  add(r.rows);
  $('dmInput').disabled = !r.friends; $('dmInput').placeholder = r.friends ? 'Write a message...' : 'You are not friends anymore';
  if (unread.delete(id)) ctx.changed();
}
export function openGroup(g) {
  if ($('hubchat')) { dispatchEvent(new CustomEvent('ad-chat', { detail: {} })); return; }
  cur = { gid: g.id, name: g.name, last: 0, members: g.members || [] };
  $('dmName').textContent = `👥 ${g.name}`;
  $('dmName').title = cur.members.map((m) => m.name).join(', ');
  openBox();
}
export function openDM(f) {
  if ($('hubchat')) { dispatchEvent(new CustomEvent('ad-chat', { detail: { with: f.id } })); return; } // the hub has the big chat
  cur = { id: f.id, name: f.name, last: 0 };
  $('dmName').textContent = f.name; $('dmName').title = '';
  openBox();
}
function openBox() {
  $('dmLog').innerHTML = '<div class="muted">Loading...</div>';
  $('dmMsg').textContent = '';
  $('dmBox').classList.remove('hidden');
  if (matchMedia('(pointer: fine)').matches) $('dmInput').focus();
  pull();
}
export function closeDM() { cur = null; $('dmBox').classList.add('hidden'); }
const ERR = { friends: 'You can only write to friends.', fast: 'Slow down a little!', banned: 'You cannot send messages right now.' };
const GERR = { member: 'You are not in this group anymore.', fast: 'Slow down a little!', banned: 'You cannot send messages right now.' };
async function sendGroup(g, text) {
  const r = await Net.grpSend(g.gid, filterText(text.slice(0, 200)));
  if (r && r.ok) { for (const m of g.members) if (m.id !== (Net.me && Net.me.id)) Online.nudge(m.id); return { ok: true }; }
  return { ok: false, msg: GERR[r && r.error] || 'Could not send. Check your internet.' };
}
export async function sendDM(f, text) {
  text = filterText(text.slice(0, 200));
  const r = await Net.dmSend(f.id, text);
  if (r && r.ok) { Online.nudge(f.id); last = f; return { ok: true, id: r.id, txt: r.txt, at: r.at }; }
  return { ok: false, msg: ERR[r && r.error] || 'Could not send. Check your internet.' };
}
async function sendFromBox(sticker) {
  const v = typeof sticker === 'string' ? ':s:' + sticker : $('dmInput').value.trim();
  if (!v || !cur) return;
  const f = cur;
  if (typeof sticker !== 'string') $('dmInput').value = '';
  $('dmMsg').textContent = ''; $('dmStickers').classList.add('hidden');
  const r = f.gid ? await sendGroup(f, v) : await sendDM(f, v);
  if (cur !== f) return;
  if (r.ok) { await pull(); } else { $('dmMsg').textContent = r.msg; if (typeof sticker !== 'string') $('dmInput').value = v; }
}
// look for new messages (when a friend's game pings us, and every 15 seconds)
export async function checkInbox() {
  if (!Net.me) return;
  if (busy) { again = true; return; }
  busy = true;
  const r = await Net.dmInbox();
  if (r && r.ok) {
    const now = new Map();
    for (const f of (r && r.rows || [])) {
      if (isMuted(f.id)) continue;
      const fresh = (f.msgs || []).filter((m) => m.id > (told.get(f.id) || 0));
      told.set(f.id, f.last_id);
      if (cur && cur.id === f.id && !ctx.inMatch()) { pull(); if (fresh.length) Sound.play('click', 0.5); continue; }
      now.set(f.id, f.n);
      if (!fresh.length) continue;
      last = { id: f.id, name: f.name };
      for (const m of fresh) rememberChat(f.id, f.name, m.txt);
      if (ctx.inMatch()) for (const m of fresh) ctx.gameLine(last, filterText(m.txt), false);
      else ctx.toast(f.name, filterText(fresh.at(-1).txt), () => openDM(f));
      Sound.play('beep', 0.4);
    }
    unread.clear();
    for (const [k, v] of now) unread.set(k, v);
    ctx.changed();
  }
  await checkGroups();
  busy = false;
  if (again) { again = false; checkInbox(); }
}
// group chats: unread counts, and a small note when one has new messages
async function checkGroups() {
  const r = await Net.grpList();
  if (!r || !r.ok) return;
  groups = r.rows || [];
  let changed = false;
  for (const g of groups) {
    const was = grpTold.get(g.id);
    grpTold.set(g.id, g.last_id || 0);
    if (cur && cur.gid === g.id && !ctx.inMatch()) { if (g.n) pull(); continue; }
    if ((grpUnread.get(g.id) || 0) !== +g.n) { changed = true; if (+g.n) grpUnread.set(g.id, +g.n); else grpUnread.delete(g.id); }
    if (was !== undefined && g.last_id > was && +g.n && !ctx.inMatch()) { ctx.toast(`👥 ${g.name}`, 'New message', () => openGroup(g)); Sound.play('beep', 0.4); }
  }
  if (changed) ctx.changed();
}
function reportInGroup() {
  const box = $('dmMsg'), me = Net.me && Net.me.id;
  box.innerHTML = '<span>Report who?</span> ';
  for (const m of cur.members) if (m.id !== me) { const b = document.createElement('button'); b.className = 'btn small ghost'; b.textContent = m.name; b.onclick = () => { box.textContent = ''; openReport(m.id, m.name); }; box.appendChild(b); }
}
export function initDM(c) {
  ctx = c;
  $('dmClose').onclick = closeDM;
  $('dmReport').onclick = () => { if (cur && cur.gid) reportInGroup(); else if (cur) openReport(cur.id, cur.name); };
  const sb = $('dmStickers');
  const head = (t) => { const h = document.createElement('div'); h.className = 'dm-stk-h'; h.textContent = t; sb.appendChild(h); };
  head('AD STICKERS');
  ADS.forEach((t, i) => { const b = document.createElement('button'); b.className = 'adst'; b.innerHTML = '<img src="assets/logo-xmas.png" alt=""><b></b>'; b.querySelector('b').textContent = t; b.onclick = () => sendFromBox('ad:' + i); sb.appendChild(b); });
  head('MOVING STICKERS');
  ANIM.forEach(([e, k], i) => { const b = document.createElement('button'); b.innerHTML = `<span class="stk-a stk-${k}">${e}</span>`; b.onclick = () => sendFromBox('a:' + i); sb.appendChild(b); });
  head('STICKERS · TAP TO SEND');
  for (const e of STICKERS) { const b = document.createElement('button'); b.textContent = e; if (e.length > 2 && /^[A-Z ]+$/.test(e)) b.className = 'word'; b.onclick = () => sendFromBox(e); sb.appendChild(b); }
  head('EMOJI · TAP TO ADD');
  for (const e of EMOJI) { const b = document.createElement('button'); b.className = 'emo'; b.textContent = e; b.onclick = () => { const i = $('dmInput'); i.value = (i.value + e).slice(0, 200); i.focus(); }; sb.appendChild(b); }
  $('dmStk').onclick = () => sb.classList.toggle('hidden');
  // chat looks: picked once, kept on this device
  const TH = [['midnight', '🌙'], ['ocean', '🌊'], ['sunset', '🌅'], ['forest', '🌲'], ['rose', '🌹'], ['gold', '👑']];
  const setTh = (k) => { for (const [t] of TH) $('dmBox').classList.toggle('th-' + t, t === k); try { localStorage.setItem('ad_chat_theme', k); } catch {} };
  setTh(localStorage.getItem('ad_chat_theme') || 'midnight');
  const tb = document.createElement('button'); tb.id = 'dmTheme'; tb.title = 'Chat look'; tb.textContent = '🎨';
  const tp = document.createElement('div'); tp.className = 'dm-themes hidden';
  for (const [k, e] of TH) { const b = document.createElement('button'); b.className = 'th-dot th-' + k; b.title = k; b.textContent = e; b.onclick = () => { setTh(k); tp.classList.add('hidden'); }; tp.appendChild(b); }
  tb.onclick = () => tp.classList.toggle('hidden');
  $('dmReport').before(tb); $('dmLog').before(tp);
  $('dmSend').onclick = () => sendFromBox();
  $('dmInput').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') sendFromBox(); else if (e.key === 'Escape') closeDM(); });
  window.rvGroupsRefresh = checkGroups;
  Online.on('dm', checkInbox);
  setTimeout(checkInbox, 2500);
  setInterval(checkInbox, 15000);
}
