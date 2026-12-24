// AD GAMES: a player's page. Their avatar live in 3D, what they wear, everything they own and what it costs, and their games.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { Net } from './net.js';
import { Character, lookOf } from './character.js';
import { ALL_ITEMS, Equip, Owned, outfitById, fmtPrice, rarity, inWins, playerAura } from './catalog.js';
import { AV_SLOTS, AV_DEFAULT, AV_BY_ID } from './avatar.js';
import { itemVisual, itemName, pumpThumbs, openGift, tryOn } from './shop.js';
import { headThumb } from './tabicons.js';
import { nameHTML } from './badge.js';
import { Sound } from './audio.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KEY = '<i class="key"></i>', KI = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="12" r="4.5"/><path d="M12 12h9.5M18 12v4"/></svg>';
const byId = new Map(); const item = (id) => { if (!byId.size) for (const i of ALL_ITEMS) byId.set(i.id, i); return byId.get(id); };
const price = (n) => (n >= 9999 ? fmtPrice(n) : n.toLocaleString('en-US'));
const gname = (g) => (window.ADGames && window.ADGames.by[g] && window.ADGames.by[g].name) || g;
const ago = (d) => new Date(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const kind = (i) => { const p = i.id.split('_')[0]; return i.cat ? { skin: 'Skin', face: 'Faces', eyes: 'Eyes', eyeGlow: 'Eyes', hair: 'Hair', hat: 'Hats', faceAcc: 'Glasses and masks', neck: 'Neck', back: 'Back', shirt: 'Shirts', pants: 'Pants', shoes: 'Shoes', pet: 'Pets', anim: 'Moves', leg: 'Legs', legL: 'Legs', paura: 'Auras' }[i.cat] || 'More' : { o: 'Bundles', pa: 'Auras', au: 'Weapon auras', ws: 'Weapon skins', w: 'Wraps', em: 'Emotes', fin: 'Finishers' }[p] || 'Weapons'; };
const ORDER = ['Bundles', 'Moves', 'Legs', 'Pets', 'Auras', 'Hats', 'Hair', 'Faces', 'Eyes', 'Glasses and masks', 'Neck', 'Back', 'Shirts', 'Pants', 'Shoes', 'Skin', 'Weapon skins', 'Wraps', 'Weapon auras', 'Weapons', 'Emotes', 'Finishers', 'More'];

// ---- the little stage with the live avatar
let st = null;
function stage(el, look) {
  stop(); const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(r.domElement);
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 0.1, 50), sun = new THREE.DirectionalLight(0xffffff, 2.5), rim = new THREE.DirectionalLight(0x9fc4ff, 1.5); sun.position.set(-2.2, 4.4, -3.6); rim.position.set(3, 2.5, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 3.4, bottom: -1 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; s.add(new THREE.HemisphereLight(0xf3f7ff, 0x4b5364, 1.7), sun, rim);
  const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.35; pm.dispose();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.42, 0.14, 56), new THREE.MeshStandardMaterial({ color: 0x3a4152, roughness: 0.55 })); disc.position.y = -0.07; disc.receiveShadow = true; const edge = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.02, 8, 72).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4c21f, roughness: 0.4 })); edge.position.y = -0.01; s.add(disc, edge);
  const L = look && typeof look === 'object' ? look : { av: AV_DEFAULT, outfit: 'o_default' }, bundle = outfitById(L.outfit);
  const c = new Character({ name: 'preview', team: 'A', outfit: bundle, avatar: lookOf(L), paura: playerAura(L.paura), wraps: {}, skins: {}, loadout: ['fists', 'fists', 'fists', 'fists'] }); c.setRelaxed(true); c.onGround = true; c.yaw = Math.PI * 0; s.add(c.root);
  st = { r, s, cam, c, el, a: 0.35, v: 0, drag: 0, mode: 0, mt: 0, on: true, l: 0 };
  const cv = r.domElement; cv.style.touchAction = 'pan-y'; cv.onpointerdown = (e) => { st.drag = 1; st.x = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (!st || !st.drag) return; const d = (e.clientX - st.x) * 0.011; st.x = e.clientX; st.a += d; st.v = d * 40; }; cv.onpointerup = cv.onpointercancel = () => { if (st) st.drag = 0; };
  const f = (t) => { if (!st || st.c !== c) return; if (!cv.isConnected) return stop(); requestAnimationFrame(f); const dt = Math.min(0.05, (t - st.l) / 1000 || 0.016); st.l = t; if (document.hidden) return; tick(dt); }; requestAnimationFrame(f);
}
function tick(dt) {
  const q = st, w = q.el.clientWidth, h = q.el.clientHeight; if (w < 20) return; if (q.w !== w || q.h !== h) { q.w = w; q.h = h; q.r.setSize(w, h, false); q.cam.aspect = w / h; q.cam.updateProjectionMatrix(); }
  if (!q.drag) { q.v *= Math.exp(-dt * 2.5); q.a += (q.v + (q.mode ? 0.5 : 0.35)) * dt; }
  const c = q.c, k = (q.mt += dt); let sp = 0; c.onGround = true; c.vel.y = 0; c.sprinting = false; c.yaw = Math.PI - q.a + Math.PI;
  if (q.mode === 1) { sp = 4.2; } else if (q.mode === 2) { sp = 8; c.sprinting = true; } else if (q.mode === 3) { const u = k % 1.5; if (u < 0.85) { c.onGround = false; c.vel.y = 6.4 - u * 15; q.jy = Math.max(0, 6.4 * u - 7.5 * u * u) * 0.55; } else { if (q.jy) c.landT = 0.5; q.jy = 0; } sp = 1.5; }
  c.vel.x = -Math.sin(c.yaw) * sp; c.vel.z = -Math.cos(c.yaw) * sp; c.animate(dt); c.root.position.set(0, q.mode === 3 ? q.jy || 0 : 0, 0);
  const D = Math.max(6.3, 4.4 / q.cam.aspect); q.cam.position.set(0, 1.75, -D); q.cam.lookAt(0, 1.18, 0); q.r.render(q.s, q.cam); pumpThumbs();
}
export function stop() { if (!st) return; const q = st; st = null; q.r.domElement.remove(); q.r.dispose(); q.r.forceContextLoss && q.r.forceContextLoss(); }

// ---- one player
const wearing = (look) => { const a = look.av || {}, b = outfitById(look.outfit), m = a.mix && a.mix.b === look.outfit ? a.mix : {}, ids = []; if (b && b.id !== 'o_default') ids.push(b.id); for (const s of AV_SLOTS) { const id = b && b.id !== 'o_default' ? (b.look ? m[s] || (['pet', 'anim', 'leg', 'legL'].includes(s) ? a[s] : null) : m[s] || (['skin', 'shirt', 'pants'].includes(s) ? null : a[s])) : a[s]; if (id && id !== 'none' && AV_BY_ID[id]) ids.push(id); } if (look.paura && look.paura !== 'none') ids.push(look.paura); return ids.map(item).filter(Boolean).sort((x, y) => y.price - x.price); };
const cell = (i) => { const d = document.createElement('button'), own = Owned.has(i.id), [r, rc] = i.price > 0 ? rarity(i.price) : ['Free', 'r0']; d.className = 'pl-it q' + rc.slice(1); d.dataset.it = i.id; const v = document.createElement('div'); v.className = 'pl-v'; try { v.append(itemVisual(i)); } catch {} d.append(v); d.insertAdjacentHTML('beforeend', `<b>${esc(itemName(i.id))}</b><small>${i.price > 0 ? KI + price(i.price) : 'Free'}${own && i.price > 0 ? '<em>You have it</em>' : ''}</small><i class="pl-r">${r}</i>`); return d; };
let cur = 0, curBox = null;
addEventListener('ad-prices', () => { if (cur && curBox && curBox.isConnected && curBox.offsetParent) open(cur, curBox); });
export async function open(id, box) {
  cur = id; curBox = box; stop(); box.innerHTML = '<div class="pl-load">Loading the player</div>'; const mine = Net.me && Net.me.id === id;
  let p = await Net.call('hub_profile', { p_other: id }), full = !!(p && p.ok);
  if (!full) { // the server does not know the new page yet: build it from the older functions
    const [a, b, c, d] = await Promise.all([Net.playerCard(id), Net.card(id), Net.call('ch_card', { p_who: id }), mine ? null : Net.friendOwned(id)]); if (!a || !a.ok) p = null; else { const w = (c && c.ok && c.who) || {}, pr = (c && c.ok && c.prof) || {}; p = { ...a, look: b && b.ok ? b.look : null, mode: w.mode || (a.online ? 'on' : 'off'), play: w.play, mood: w.mood, bio: pr.bio, boss: w.boss, st: c && c.st, games: (c && c.best) || [], owned: mine ? [...Owned] : d && d.ok ? d.owned : null }; }
  }
  if (cur !== id || !box.isConnected) return; if (!p) { box.innerHTML = '<div class="pl-load">This player could not be loaded. Try again in a moment.</div>'; return; }
  const look = mine ? { av: { ...Equip.avatar }, outfit: Equip.outfit, paura: Equip.paura } : p.look || { av: AV_DEFAULT, outfit: 'o_default' }, on = p.mode && p.mode !== 'off', W = wearing(look), all = (p.owned || []).map(item).filter((i) => i && i.price > 0 && !(i.owner && !p.boss)), worth = all.reduce((s, i) => s + (i.price < 1e6 ? i.price : 0), 0), dear = all.filter((i) => i.price >= 1e6).length, wt = W.reduce((s, i) => s + (i.price < 1e6 ? i.price : 0), 0);
  const kd = p.deaths ? (p.kills / p.deaths).toFixed(2) : String(p.kills || 0), num = (n) => (+n || 0).toLocaleString('en-US'), st0 = p.st || (p.friend ? 'friends' : null);
  box.innerHTML = `<div class="plp"><div class="pl-st"><div class="pl-m">${['Stand', 'Walk', 'Run', 'Jump'].map((t, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div><span class="pl-d">Drag to turn</span></div>
  <div class="pl-in"><h1>${nameHTML(p.name)}</h1><p class="pl-on ${on ? 'on' : ''}"><i></i>${on ? (p.play ? `Playing <button data-open="${esc(p.play)}">${esc(gname(p.play))}</button>` : 'Online now') : 'Offline'}${p.clan ? `<span>Clan ${esc(p.clan)}</span>` : ''}</p>${p.bio ? `<p class="pl-bio">${esc(p.bio)}</p>` : p.mood ? `<p class="pl-bio">${esc(p.mood)}</p>` : ''}
  <div class="pl-act">${mine ? '<button class="hb-play" data-a="edit">Change my avatar</button>' : `${st0 === 'friends' ? '<button class="hb-play" data-a="gift">Send a gift</button>' : `<button class="hb-play" data-a="add"${st0 === 'sent' ? ' disabled' : ''}>${st0 === 'sent' ? 'Request sent' : st0 === 'incoming' ? 'Accept request' : 'Add friend'}</button>`}<button class="pl-b" data-a="msg">Message</button>`}<button class="pl-b" data-a="copy">Copy link</button></div>
  <dl class="pl-n"><div><dt>${num(p.level)}</dt><dd>Level</dd></div><div><dt>${num((p.wins || 0) + (p.games || []).reduce((s, g) => s + (g.wins || 0), 0))}</dt><dd>Wins in all games</dd></div><div><dt>${num(p.kills)}</dt><dd>Eliminations</dd></div><div><dt>${kd}</dt><dd>Kills for each death</dd></div>${p.friends != null ? `<div><dt>${num(p.friends)}</dt><dd>Friends</dd></div>` : ''}<div><dt>${esc(p.rank || 'Bronze')}</dt><dd>Rank in Rift Rush</dd></div></dl><p class="pl-j">In AD Games since ${ago(p.joined)}</p></div></div>
  <div class="pl-h"><h2>Wearing now</h2><span>${wt ? KI + num(wt) + ' keys together' : ''}</span></div><div class="pl-g pl-w"></div>
  ${(p.games || []).length ? `<div class="pl-h"><h2>Best games</h2></div><div class="pl-gm">${p.games.slice(0, 6).map((g) => `<button data-open="${esc(g.game)}"><img src="assets/thumbs/${esc(g.game)}.jpg" alt="" loading="lazy"><b>${esc(gname(g.game))}</b><small>${num(g.wins)} ${g.wins === 1 ? 'win' : 'wins'}${g.games ? ` in ${num(g.games)} games` : ''}</small></button>`).join('')}</div>` : ''}
  <div class="pl-h"><h2>Collection</h2><span>${p.owned ? `${num(all.length)} things${worth ? ', ' + KI + num(worth) + ' keys' : ''}${dear ? ` and ${dear} priceless` : ''}` : ''}</span></div><div class="pl-c"></div><div class="pl-g pl-all"></div>`;
  const g1 = box.querySelector('.pl-w'); if (W.length) W.forEach((i) => g1.append(cell(i))); else g1.innerHTML = '<p class="pl-none">Only the free basics.</p>';
  const g2 = box.querySelector('.pl-all'), cats = box.querySelector('.pl-c');
  if (!p.owned) g2.innerHTML = '<p class="pl-none">Become friends to see everything this player owns.</p>'; else if (!all.length) g2.innerHTML = '<p class="pl-none">Nothing yet. The first thing is always the best one.</p>';
  else {
    const by = {}; for (const i of all) (by[kind(i)] ||= []).push(i); const ks = Object.keys(by).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)); let k = 'All', n = 48;
    const draw = () => { const l = (k === 'All' ? all : by[k]).slice().sort((a, b) => b.price - a.price); g2.innerHTML = ''; l.slice(0, n).forEach((i) => g2.append(cell(i))); if (l.length > n) { const m = document.createElement('button'); m.className = 'pl-more'; m.textContent = `Show ${Math.min(48, l.length - n)} more of ${l.length - n}`; m.onclick = () => { n += 48; draw(); }; g2.append(m); } cats.innerHTML = ['All', ...ks].map((c) => `<button data-c="${c}" class="${c === k ? 'on' : ''}">${c}<small>${c === 'All' ? all.length : by[c].length}</small></button>`).join(''); };
    cats.onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) { k = b.dataset.c; n = 48; draw(); } }; draw();
  }
  box.onclick = async (e) => {
    const m = e.target.closest('[data-m]'), a = e.target.closest('[data-a]'), t = e.target.closest('[data-it]');
    if (m && st) { st.mode = +m.dataset.m; st.mt = 0; box.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('on', b === m)); return; }
    if (t) { show(item(t.dataset.it)); return; } if (!a) return; Sound.play('click', 0.5);
    if (a.dataset.a === 'edit') dispatchEvent(new CustomEvent('ad-hub-open', { detail: 'avatar' }));
    else if (a.dataset.a === 'gift') { dispatchEvent(new CustomEvent('ad-hub-open', { detail: 'gift' })); openGift({ id, name: p.name }); }
    else if (a.dataset.a === 'msg') dispatchEvent(new CustomEvent('ad-chat', { detail: { with: id } }));
    else if (a.dataset.a === 'copy') { const u = location.origin + location.pathname + '#player-' + id; try { await navigator.clipboard.writeText(u); a.textContent = 'Link copied'; } catch { prompt('Copy this link', u); } setTimeout(() => { a.textContent = 'Copy link'; }, 1800); }
    else if (a.dataset.a === 'add') { a.disabled = true; const x = await Net.friendAdd(id); a.textContent = x && x.ok ? (x.state === 'friends' ? 'You are friends' : 'Request sent') : 'That did not work'; }
  };
  stage(box.querySelector('.pl-st'), look);
}
// a closer look at one thing: what it is, what it costs, and you can try it on
function show(i) {
  if (!i) return; const own = Owned.has(i.id), d = document.createElement('div'), av = !!i.cat || /^(o|pa)_/.test(i.id); d.className = 'pl-ov'; d.innerHTML = `<div class="pl-card" role="dialog" aria-label="${esc(itemName(i.id))}"><button class="pl-x" aria-label="Close">✕</button><div class="pl-v"></div><h3>${esc(itemName(i.id))}</h3><p>${esc(i.desc || kind(i))}</p><div class="pl-p">${i.price > 0 ? `${KI}<b>${price(i.price)}</b>${inWins(i.price) ? `<span>${inWins(i.price)}</span>` : ''}` : '<b>Free</b>'}</div><button class="hb-play">${own ? 'Wear it' : av ? 'Try it on' : 'See it in the shop'}</button></div>`;
  try { d.querySelector('.pl-v').append(itemVisual(i)); } catch {} document.querySelector('.hub').append(d); const x = () => d.remove(); d.onclick = (e) => { if (e.target === d || e.target.closest('.pl-x')) x(); }; d.querySelector('.hb-play').onclick = () => { x(); if (av) { dispatchEvent(new CustomEvent('ad-hub-open', { detail: 'avatar' })); tryOn(i.id); } else dispatchEvent(new CustomEvent('ad-hub-open', { detail: 'shop' })); }; Sound.play('click', 0.5);
}

// ---- find people: a search with faces, your friends and the best players
const face = (p) => `<button class="pl-p1" data-pid="${p.id}"><img alt="" data-look="${p.id}"><b>${esc(p.name)}</b><small class="${p.on ? 'on' : ''}">${esc(p.sub || (p.on ? 'Online' : 'Offline'))}</small></button>`;
let looks = {}; const fill = (box) => { const q = [...box.querySelectorAll('img[data-look]:not([src])')]; const go = () => { const im = q.shift(); if (!im) return; if (im.isConnected) { try { im.src = headThumb(looks[im.dataset.look] || null); } catch {} } requestAnimationFrame(go); }; go(); };
async function people(ids) { const r = await Net.call('ch_people', { p_ids: ids }); const o = {}; for (const w of (r && r.ok && r.people) || []) { o[w.id] = w; if (w.look) looks[w.id] = w.look; } return o; }
const sub = (w, o) => (w && w.mode !== 'off' && w.mode ? (w.play ? 'Playing ' + gname(w.play) : 'Online') : o ? 'Online' : 'Offline');
export async function find(q, box) {
  box.innerHTML = '<p class="pl-none">Searching</p>'; const r = await Net.search(q), l = (r && r.rows) || []; if (!l.length) { box.innerHTML = '<p class="pl-none">No players with that name.</p>'; return; }
  const w = await people(l.map((p) => p.id)); if (!box.isConnected) return; box.innerHTML = l.map((p) => face({ ...p, on: sub(w[p.id], p.online) !== 'Offline', sub: sub(w[p.id], p.online) })).join(''); fill(box);
}
export async function browse(box) {
  box.innerHTML = `<h1 class="hb-h1">Players</h1><p class="hb-p">Look up any player. You see their avatar live, what they wear, what they own and what it costs.</p><label class="pl-s"><svg class="hb-svg" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" placeholder="Type a name" maxlength="24" autocomplete="off" spellcheck="false" aria-label="Find a player"></label><div class="pl-ps pl-fd"></div><div class="hub-sec">Your friends</div><div class="pl-ps pl-fr"><p class="pl-none">Loading</p></div><div class="hub-sec">Most keys collected</div><div class="pl-ps pl-top"><p class="pl-none">Loading</p></div>`;
  let t = 0; const i = box.querySelector('input'), out = box.querySelector('.pl-fd'); i.onkeydown = (e) => e.stopPropagation(); i.oninput = () => { clearTimeout(t); const q = i.value.trim(); if (q.length < 2) { out.innerHTML = ''; return; } t = setTimeout(() => find(q, out), 300); };
  const [f, b] = await Promise.all([Net.friends(), Net.call('hub_board')]), fr = ((f && f.rows) || []).filter((x) => x.state === 'friends'), top = (Array.isArray(b) ? b : []).slice(0, 18), w = await people([...new Set([...fr, ...top].map((p) => p.id))].slice(0, 200)); if (!box.isConnected) return;
  const A = box.querySelector('.pl-fr'), B = box.querySelector('.pl-top'); A.innerHTML = fr.length ? fr.map((p) => ({ ...p, on: sub(w[p.id], p.online) !== 'Offline', sub: sub(w[p.id], p.online) })).sort((x, y) => y.on - x.on).map(face).join('') : '<p class="pl-none">No friends yet. Find somebody above and press Add friend.</p>'; B.innerHTML = top.length ? top.map((p) => face({ ...p, on: false, sub: (+p.total).toLocaleString('en-US') + ' keys' })).join('') : '<p class="pl-none">Nobody yet.</p>'; fill(box);
}
