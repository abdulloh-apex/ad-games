// Online parties, invites, chat and match messages over Supabase Realtime (broadcast + presence).
import { Net, URL, KEY } from './net.js';

let sb = null;
async function client() {
  if (!sb) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb = createClient(URL, KEY, { realtime: { params: { eventsPerSecond: 40 } }, auth: { persistSession: false } });
  }
  return sb;
}
export { client as rtClient };
// channels to write to other players (invites, "you have a message"). Kept open for a minute, then closed.
const out = new Map();
async function userCh(id) {
  let o = out.get(id);
  if (!o) {
    const c = await client();
    o = out.get(id);
    if (!o) {
      const ch = c.channel('rvu-' + id, { config: { broadcast: { self: false } } });
      o = { ch, ready: new Promise((res) => { const to = setTimeout(() => res(false), 6000); ch.subscribe((st) => { if (st === 'SUBSCRIBED') { clearTimeout(to); res(true); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(to); res(false); } }); }) };
      out.set(id, o);
    }
  }
  const drop = async () => { out.delete(id); try { (await client()).removeChannel(o.ch); } catch {} };
  clearTimeout(o.t);
  o.t = setTimeout(drop, 60000);
  if (await o.ready) return o.ch;
  clearTimeout(o.t); drop();
  return null;
}
const handlers = {};
const emit = (ev, ...a) => (handlers[ev] || []).forEach((f) => f(...a));

export const Online = {
  party: null, // { code, channel, members: Map(id -> meta), host }
  inbox: null,
  on(ev, f) { (handlers[ev] ||= []).push(f); },
  get myId() { return Net.me && Net.me.id; },
  get isHost() { return !!this.party && this.party.host === this.myId; },

  async init() {
    if (!Net.me || this.inbox) return;
    try {
      const c = await client();
      this.inbox = c.channel('rvu-' + Net.me.id, { config: { broadcast: { self: false } } });
      this.inbox.on('broadcast', { event: 'invite' }, ({ payload }) => emit('invite', payload));
      this.inbox.on('broadcast', { event: 'dm' }, () => emit('dm'));
      this.inbox.subscribe();
    } catch (e) { console.warn('realtime offline', e); }
  },
  async invite(friendId) {
    if (!this.party) return;
    const ch = await userCh(friendId);
    if (ch) await ch.send({ type: 'broadcast', event: 'invite', payload: { from: Net.me.id, name: Net.me.name, code: this.party.code } });
  },
  // tells a friend's game to look for new messages now (the message itself only goes through the server)
  async nudge(friendId) { try { const ch = await userCh(friendId); if (ch) ch.send({ type: 'broadcast', event: 'dm', payload: {} }); } catch {} },
  async create(meta) {
    const code = Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[(Math.random() * 32) | 0]).join('');
    return this.join(code, meta);
  },
  async join(code, meta) {
    code = String(code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(code)) return { ok: false, msg: 'That party code looks wrong.' };
    await this.leave();
    const c = await client();
    const ch = c.channel('rvp-' + code, { config: { broadcast: { self: false }, presence: { key: String(Net.me.id) } } });
    const party = (this.party = { code, channel: ch, members: new Map(), host: null, joined: Date.now() });
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      party.members = new Map();
      for (const k in st) { const m = st[k][0]; if (m) party.members.set(Number(k), m); }
      // host = earliest joiner still present
      let host = null, t = Infinity;
      for (const [id, m] of party.members) if (m.t < t || (m.t === t && id < host)) { t = m.t; host = id; }
      party.host = host;
      emit('party', party);
    });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => emit('msg', payload));
    const ok = await new Promise((res) => {
      const to = setTimeout(() => res(false), 8000);
      ch.subscribe(async (st) => {
        if (st === 'SUBSCRIBED') { clearTimeout(to); await ch.track({ ...meta, t: party.joined }); res(true); }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(to); res(false); }
      });
    });
    if (!ok) { await this.leave(); return { ok: false, msg: 'Could not connect. Try again.' }; }
    Net.ping('party', code);
    return { ok: true, code };
  },
  async updateMeta(meta) { if (this.party) await this.party.channel.track({ ...meta, t: this.party.joined }); },
  async leave() {
    if (!this.party) return;
    const ch = this.party.channel;
    this.party = null;
    try { await ch.untrack(); (await client()).removeChannel(ch); } catch {}
    emit('party', null);
    Net.ping('menu', null);
  },
  // match + chat messages; t = type
  send(t, data = {}) {
    if (!this.party) return;
    this.party.channel.send({ type: 'broadcast', event: 'm', payload: { t, i: this.myId, ...data } });
  },
};
