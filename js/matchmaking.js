// Matchmaking: find other players who pressed FIND MATCH. If nobody is found in 10 seconds you play bots.
// Everyone searching joins a realtime "queue" channel. The player who has waited longest is the leader:
// when there are enough players (or their 10 seconds run out with 2+ players) the leader picks the players,
// makes a private party for them and tells them to join it. The party host then starts the match.
import { Net } from './net.js';
import { Online, rtClient } from './online.js';

const WAIT = 10000;
let st = null; // current search

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));

export const MM = {
  get searching() { return !!st; },
  // opts: { mode: 1|2|3, ranked, meta(), maps: [...], onStatus(text, secsLeft), onBots(), onFound(info), onError(msg) }
  async find(opts) {
    if (st || !Net.me) { if (!Net.me) opts.onError && opts.onError('Not online. Check your internet.'); return; }
    await Online.leave();
    const mode = opts.ranked ? 1 : opts.mode, key = `rvmm-${mode}${opts.ranked ? 'r' : ''}`;
    const s = (st = { opts, mode, key, start: Date.now(), ch: null, timer: null, done: false });
    let ch;
    try {
      const c = await rtClient();
      ch = s.ch = c.channel(key, { config: { broadcast: { self: true }, presence: { key: String(Net.me.id) } } });
    } catch (e) { console.warn('matchmaking: realtime failed', e); this.cancel(); opts.onBots(); return; }
    const players = () => {
      const p = ch.presenceState(), out = [];
      for (const k in p) { const m = p[k][0]; if (m) out.push({ id: Number(k), t: m.t, name: m.name }); }
      return out.sort((a, b) => a.t - b.t || a.id - b.id);
    };
    const decide = () => {
      if (s.done || st !== s) return;
      const list = players(), need = mode * 2, left = Math.max(0, WAIT - (Date.now() - s.start));
      opts.onStatus && opts.onStatus(list.length > 1 ? `Found ${list.length - 1} player${list.length > 2 ? 's' : ''}...` : 'Looking for players...', Math.ceil(left / 1000));
      if (!list.length || list[0].id !== Net.me.id) {
        if (left <= 0 && Date.now() - s.start > WAIT + 3500) { console.info('matchmaking: leader never picked us'); this.cancel(); opts.onBots(); }
        return;
      }
      // I am the leader
      let pick = null;
      if (list.length >= need) pick = list.slice(0, need);
      else if (left <= 0 && list.length >= 2) pick = list.slice(0, list.length - (list.length % 2));
      if (pick && !s.sent) {
        s.sent = true;
        const code = 'MM' + uid().replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase();
        const map = opts.maps[(Math.random() * opts.maps.length) | 0];
        console.info('matchmaking: picked', pick.map((p) => p.id).join(','));
        ch.send({ type: 'broadcast', event: 'go', payload: { code, ids: pick.map((p) => p.id), map, ranked: !!opts.ranked, mid: uid(), lead: Net.me.id } });
      } else if (left <= 0) { console.info('matchmaking: nobody found, playing bots', list.length); this.cancel(); opts.onBots(); }
    };
    ch.on('presence', { event: 'sync' }, decide);
    ch.on('broadcast', { event: 'go' }, async ({ payload: g }) => {
      if (s.done || st !== s || !g || !Array.isArray(g.ids) || !g.ids.includes(Net.me.id)) return;
      s.done = true;
      clearInterval(s.timer);
      try { await ch.untrack(); (await rtClient()).removeChannel(ch); } catch {}
      opts.onStatus && opts.onStatus('Match found! Joining...', 0);
      // the leader joins first, so they become the party host
      if (g.lead !== Net.me.id) await new Promise((r) => setTimeout(r, 700));
      const r = await Online.join(g.code, opts.meta());
      if (!r.ok) { console.info('matchmaking: could not join party', r.msg); st = null; opts.onBots(); return; }
      st = null;
      opts.onFound && opts.onFound(g);
      if (g.lead === Net.me.id) startWhenReady(g, opts);
    });
    const ok = await new Promise((res) => {
      const to = setTimeout(() => res(false), 6000);
      ch.subscribe(async (x) => {
        if (x === 'SUBSCRIBED') { clearTimeout(to); s.start = Date.now(); await ch.track({ t: s.start, name: Net.me.name }); res(true); }
        else if (x === 'CHANNEL_ERROR' || x === 'TIMED_OUT') { clearTimeout(to); console.warn('matchmaking: channel', x); res(false); }
      });
    });
    if (st !== s) return;
    if (!ok) { this.cancel(); opts.onBots(); return; }
    s.timer = setInterval(decide, 500);
    decide();
  },
  async cancel() {
    const s = st;
    st = null;
    if (!s) return;
    s.done = true;
    clearInterval(s.timer);
    try { if (s.ch) { await s.ch.untrack(); (await rtClient()).removeChannel(s.ch); } } catch {}
  },
};

// host: wait until everyone is in the party (max ~7s), then start like the party START button does
function startWhenReady(g, opts) {
  const t0 = Date.now();
  const tick = () => {
    const p = Online.party;
    if (!p) return;
    const here = g.ids.filter((id) => p.members.has(id));
    if (here.length < g.ids.length && Date.now() - t0 < 7000) { setTimeout(tick, 300); return; }
    if (here.length < 2) { console.info('matchmaking: players did not join'); Online.leave(); opts.onBots(); return; }
    const ids = here.slice(0, here.length - (here.length % 2));
    const teams = {};
    ids.forEach((id, i) => (teams[id] = i % 2 ? 'B' : 'A'));
    const msg = { map: g.map, teams, seed: (Math.random() * 1e9) | 0, ranked: g.ranked && ids.length === 2, mid: g.mid, mm: true };
    Online.send('start', msg);
    opts.onStart(msg);
  };
  setTimeout(tick, 600);
}
