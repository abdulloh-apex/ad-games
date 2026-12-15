// Safer chat: bad-word filter, mute, and reports (reports go to the owner's Admin tab — nobody gets banned automatically).
import { Net } from './net.js';

// same word list as the server's name check (rv_badword)
const ANY = /(fuck|fuk|shit|bitch|bich|cunt|whore|slut|nig+a|nig+er|faggot|retard|asshole|pussy|porn|hitler|penis|vagina|jalab|qanjiq|qotoq|dalbayob|onangni|sikam|sikib|sikay|sikdim|хуй|хуе|пизд|ебат|ебан|ебл|бля|сука|мудак|гандон|пидор)/;
const WHOLE = /^(sex|dick|cock|kys|rape|fag|nazi|cum|sik|tit|tits)$/;
const norm = (w) => w.toLowerCase().replace(/[013457@$!|]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i' }[c])).replace(/[^a-zа-яё']/g, '').replace(/(.)\1+/g, '$1');
export const isBad = (word) => { const n = norm(word); return !!n && (ANY.test(n) || WHOLE.test(n)); };
// replace bad words with ****
export function filterText(text) {
  if (!text) return text;
  let out = String(text).replace(/\S+/g, (w) => (isBad(w) ? '*'.repeat(Math.min(8, w.length)) : w));
  // words split up with spaces ("f u c k")
  const letters = out.replace(/\s+/g, '');
  if (out.length < 60 && letters.length > 2 && /^(\S\s)+\S$/.test(out.trim()) && isBad(letters)) out = '*'.repeat(Math.min(8, letters.length));
  return out;
}

// ---- mute
const MKEY = 'rv_muted';
let muted = new Set();
try { muted = new Set(JSON.parse(localStorage.getItem(MKEY) || '[]')); } catch {}
const saveMuted = () => { try { localStorage.setItem(MKEY, JSON.stringify([...muted])); } catch {} };
export const isMuted = (id) => muted.has(Number(id));
export function toggleMute(id) { id = Number(id); if (muted.has(id)) muted.delete(id); else muted.add(id); saveMuted(); return muted.has(id); }

// ---- recent chat (sent along with a report so the owner can see what happened)
const recent = [];
export function rememberChat(id, name, text) { recent.push({ id: Number(id) || 0, t: Date.now(), line: `${name}: ${text}` }); if (recent.length > 60) recent.shift(); }

// ---- report window
const $ = (id) => document.getElementById(id);
let target = null;
export function openReport(id, name) {
  if (!id || (Net.me && Number(id) === Net.me.id)) return;
  target = { id: Number(id), name };
  $('repName').textContent = name;
  $('repDetails').value = '';
  $('repMsg').textContent = '';
  $('repMute').textContent = isMuted(id) ? '🔊 UNMUTE' : '🔇 MUTE';
  document.querySelectorAll('#repReasons button').forEach((b, i) => b.classList.toggle('on', i === 0));
  $('reportBox').classList.remove('hidden');
  if (document.pointerLockElement) document.exitPointerLock();
}
export function initSafety() {
  $('repReasons').querySelectorAll('button').forEach((b) => (b.onclick = () => $('repReasons').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b))));
  $('repCancel').onclick = () => $('reportBox').classList.add('hidden');
  $('repMute').onclick = () => { if (!target) return; const m = toggleMute(target.id); $('repMute').textContent = m ? '🔊 UNMUTE' : '🔇 MUTE'; $('repMsg').textContent = m ? `${target.name} is muted. You won't see their messages.` : 'Unmuted.'; };
  $('repSend').onclick = async () => {
    if (!target) return;
    const reason = $('repReasons').querySelector('button.on').dataset.r;
    const chat = recent.filter((c) => Date.now() - c.t < 600000).slice(-15).map((c) => (c.id === target.id ? '>> ' : '') + c.line).join('\n');
    $('repSend').disabled = true;
    const r = await Net.call('rv_report', { p_target: target.id, p_reason: reason, p_details: $('repDetails').value.slice(0, 300), p_chat: chat });
    $('repSend').disabled = false;
    if (r && r.ok) { $('repMsg').textContent = '✅ Report sent to the owner. Thank you!'; setTimeout(() => $('reportBox').classList.add('hidden'), 1400); }
    else $('repMsg').textContent = r && r.error === 'limit' ? 'You sent too many reports today.' : 'Could not send. Check your internet.';
  };
}
