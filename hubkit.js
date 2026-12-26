// Shared account + keys for AD GAMES mini games (same player as Rift Rush: localStorage 'rv_identity').
const LB = { url: 'https://qcwrkqcoehmpftdwwkwj.supabase.co', key: 'sb_publishable_S1aFNRGCgsl8yxPbBEGd6g_g6iJyaj9' };
let me = null;
try { me = JSON.parse(localStorage.getItem('rv_identity') || localStorage.getItem('pr2_me') || 'null'); } catch {}
if (!(me && me.id && me.token)) me = null;
async function rpc(fn, args) {
  const r = await fetch(LB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: LB.key }, body: JSON.stringify(args || {}) });
  return r.json();
}
export const Hub = {
  get me() { return me; },
  async keys() {
    try {
      if (!me) { const r = await rpc('pr_join'); if (r && r.id && r.token) { me = { id: r.id, token: r.token, name: r.name }; localStorage.setItem('rv_identity', JSON.stringify(me)); } }
      if (!me) return null;
      rpc('hub_me', { p_id: me.id, p_token: me.token }).then((h) => { if (h && h.ok && h.name && h.name !== me.name) { me.name = h.name; try { const v = JSON.parse(localStorage.getItem('rv_identity') || 'null'); if (v && v.id === me.id) localStorage.setItem('rv_identity', JSON.stringify({ ...v, name: h.name })); } catch {} } }).catch(() => {});
      const k = await rpc('hub_keys', { p_id: me.id, p_token: me.token });
      return k && k.ok ? k.coins : null;
    } catch { return null; }
  },
  // game: 'judo' | 'pool' | 'kart' | 'domino' | 'word'; level: easy | normal | hard | expert
  async result(game, won, level, secs, score = null) {
    try { if (won) window.ADStore && window.ADStore.celebrate(); } catch {}
    try { window.ADParty && window.ADParty.report({ won: !!won, score: score ?? undefined, status: (won ? 'Won' : 'Lost') + (level ? ' · ' + level : '') + (secs ? ' · ' + Math.round(secs) + 's' : ''), done: true }); } catch {}
    if (!me) return null;
    try { const r = await rpc(['mystery', 'obby', 'chameleon', 'soccer', 'volley', 'hoops', 'penalty', 'pong', 'hockey', 'archery', 'zone', 'snake', 'hop', 'slice', 'bricks', 'blocks', 'merge', 'stack', 'bee', 'sleigh', 'slap', 'train', 'heist', 'trail', 'pines', 'fists', 'wings', 'skybreak', 'drive'].includes(game) ? 'hub_game_result2' : 'hub_game_result', { p_id: me.id, p_token: me.token, p_game: game, p_won: !!won, p_level: level, p_secs: Math.round(secs), p_score: score }); return r && r.ok ? r : null; } catch { return null; }
  },
  name() { return (me && me.name) || 'YOU'; },
  async prize(game, kind, key) { if (!me) return null; return rpc('hub_prize', { p_id: me.id, p_token: me.token, p_game: game, p_kind: kind, p_key: key }); },
  // smooth on slow laptops: if the game runs under ~50 frames a second, draw at a lower resolution; raise it again when there is room
  autoRes(renderer, max) {
    const steps = [max, 1.5, 1.25, 1, 0.85, 0.7].filter((v, i, a) => v <= max && a.indexOf(v) === i);
    let i = steps.findIndex((v) => v <= renderer.getPixelRatio()); if (i < 0) i = 0;
    let n = 0, t0 = performance.now(), wait = 0;
    const draw = renderer.render.bind(renderer);
    renderer.render = (sc, cam) => {
      draw(sc, cam); n++;
      const now = performance.now(), dt = now - t0;
      if (dt < 1000) return;
      const fps = (n * 1000) / dt; n = 0; t0 = now;
      if (document.hidden || fps < 5) return; // in the background or a pause: don't judge
      if (wait > 0) { wait--; return; }
      if (fps < 48 && i < steps.length - 1) { i++; renderer.setPixelRatio(steps[i]); wait = 1; }
      else if (fps > 58 && i > 0) { i--; renderer.setPixelRatio(steps[i]); wait = 3; }
    };
  },
};
