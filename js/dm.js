// Messages between friends. Only accepted friends can write to each other (checked on the server).
import { Net } from './net.js';
import { Online } from './online.js';
import { Sound } from './audio.js';
import { filterText, isMuted, rememberChat, openReport } from './safety.js';

const $ = (id) => document.getElementById(id);
let ctx = null; // { inMatch(), toast(name, text, cb), gameLine(f, text, mine), changed() }
let cur = null; // the open chat: { id, name, last }
const unread = new Map(), told = new Map();
let last = null, busy = false, again = false;
export const unreadOf = (id) => unread.get(id) || 0;
export const unreadAll = () => [...unread.values()].reduce((a, b) => a + b, 0);
export const lastDm = () => last;

function line(m) {
  const el = document.createElement('div'), t = new Date(m.at || Date.now());
  el.className = 'dm-m' + (m.mine ? ' me' : '');
  const s = document.createElement('span'), w = document.createElement('small');
  s.textContent = filterText(m.txt); w.textContent = t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  el.append(s, w);
  return el;
}
function add(rows) {
  const log = $('dmLog');
  if (rows.length && log.querySelector('.muted')) log.innerHTML = '';
  for (const m of rows) { if (m.id <= cur.last) continue; cur.last = m.id; log.appendChild(line(m)); if (!m.mine) rememberChat(cur.id, cur.name, m.txt); }
  log.scrollTop = log.scrollHeight;
}
async function pull() {
  if (!cur) return;
  const id = cur.id, r = await Net.dmList(id, cur.last);
  if (!cur || cur.id !== id) return;
  if (!r || !r.ok) { if (!cur.last) $('dmLog').innerHTML = '<div class="muted">You are offline right now.</div>'; return; }
  if (!cur.last && !r.rows.length) $('dmLog').innerHTML = '<div class="muted">Say hi! 👋</div>';
  add(r.rows);
  $('dmInput').disabled = !r.friends; $('dmInput').placeholder = r.friends ? 'Write a message...' : 'You are not friends anymore';
  if (unread.delete(id)) ctx.changed();
}
export function openDM(f) {
  cur = { id: f.id, name: f.name, last: 0 };
  $('dmName').textContent = f.name;
  $('dmLog').innerHTML = '<div class="muted">Loading...</div>';
  $('dmMsg').textContent = '';
  $('dmBox').classList.remove('hidden');
  if (matchMedia('(pointer: fine)').matches) $('dmInput').focus();
  pull();
}
export function closeDM() { cur = null; $('dmBox').classList.add('hidden'); }
const ERR = { friends: 'You can only write to friends.', fast: 'Slow down a little!', banned: 'You cannot send messages right now.' };
export async function sendDM(f, text) {
  text = filterText(text.slice(0, 200));
  const r = await Net.dmSend(f.id, text);
  if (r && r.ok) { Online.nudge(f.id); last = f; return { ok: true, id: r.id, txt: r.txt, at: r.at }; }
  return { ok: false, msg: ERR[r && r.error] || 'Could not send. Check your internet.' };
}
async function sendFromBox() {
  const v = $('dmInput').value.trim();
  if (!v || !cur) return;
  const f = cur;
  $('dmInput').value = ''; $('dmMsg').textContent = '';
  const r = await sendDM(f, v);
  if (cur !== f) return;
  if (r.ok) { await pull(); } else { $('dmMsg').textContent = r.msg; $('dmInput').value = v; }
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
  busy = false;
  if (again) { again = false; checkInbox(); }
}
export function initDM(c) {
  ctx = c;
  $('dmClose').onclick = closeDM;
  $('dmReport').onclick = () => { if (cur) openReport(cur.id, cur.name); };
  $('dmSend').onclick = sendFromBox;
  $('dmInput').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') sendFromBox(); else if (e.key === 'Escape') closeDM(); });
  Online.on('dm', checkInbox);
  setTimeout(checkInbox, 2500);
  setInterval(checkInbox, 15000);
}
