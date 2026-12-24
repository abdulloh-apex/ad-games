import { powerPicker } from './powers.js';
import * as THREE from 'three';
import { showRankCard, lvlStar, rankBadge, rankInfo } from './rank.js';
import { nameHTML } from './badge.js';
import { Net } from './net.js';
import { rewardPop } from './confetti.js';
import { VBADGE } from './badge.js';
import { Sound } from './audio.js';
import { PlayerAura, setAuraRes } from './auras.js';
import { WEAPONS, wrapSwatch, makeWeaponMesh, wrapMaterial, attachCharm, attachAura } from './weapons.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { Character, Debris, miniFigure } from './character.js';
import { showAdmin } from './admin.js';
import { showQuests, initQuests } from './quests.js';
import { showBattlePass, initBattlePass } from './battlepass.js';
import { renderTabIcons, weaponThumb, charmThumb, frameObject } from './tabicons.js';
import { myLook, ALL_ITEMS } from './catalog.js';
import { AV_ITEMS, AV_CATS, AV_BY_ID, AV_SLOTS, AV_DEFAULT, buildAccessory, drawFlatThumb, resolveAvatar } from './avatar.js';
import { forget } from './tailor.js';
import { LEGS, LEG_SWATCH } from './legs.js';
import { isRoyal, inWins, wornBundle, wornIn, wear, unmix, isMixed, canUnmix, wearBundle, fmtPrice, skinTheme, wrapFor, masteryOf, CASES, rarity, EMOTES, FINISHERS, CHARMS, SKINS, AURAS, PLAYER_AURAS, playerAura, auraById, charmById, SLOTS, WEAPON_ITEMS, OUTFITS, WRAPS, Equip, Owned, saveEquip, setOwned, outfitById, wrapById, priceOf } from './catalog.js';

const $ = (id) => document.getElementById(id);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const Profile = { coins: 0, admin: false, online: false };
let tab = 'play', shopTab = 'home';
let preview = null; // { item } what the preview character shows
// weapon names are stored in capitals: Burst Rifle reads nicer on a tile
export const nice = (n) => (/^[^a-z]*$/.test(n) ? n.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Rpg|Smg|Lmg|Ak|Ar|Tnt|Emp)\b/g, (m) => m.toUpperCase()) : n.replace(/(\s)([a-z])(?=[a-z]{3})/g, (m, a, b) => a + b.toUpperCase()));
export const itemName = (id) => (WEAPONS[id] ? WEAPONS[id].name : (SKINS.find((o) => o.id === id) || AURAS.find((o) => o.id === id) || playerAura(id) || OUTFITS.find((o) => o.id === id) || WRAPS.find((o) => o.id === id) || EMOTES.find((o) => o.id === id) || FINISHERS.find((o) => o.id === id) || CHARMS[id] || AV_BY_ID[id] || { name: id }).name);
const EMO_ICON = { em_wave: '👋', em_dance: '🕺', em_flex: '💪', em_laugh: '😂', em_spin: '🌀', em_sit: '🪑', em_salute: '🫡', em_clap: '👏', em_robot: '🤖', em_shuffle: '🦶', em_backflip: '🤸', em_crown: '👑' };
export function emoVis(o) {
  const d = document.createElement('div'); d.className = 'big-emo emo-v';
  d.innerHTML = `<span>${EMO_ICON[o.id] || o.emoji || '💃'}</span>${o.fxe ? `<i class="fxb">${o.fxe}</i>` : ''}`;
  return d;
}
export function finVis(o) {
  const d = document.createElement('div'); d.className = 'big-emo fin-v';
  d.textContent = FIN_ICON[o.id] || o.emoji || '✨';
  if (o.color != null) d.style.setProperty('--fc', '#' + o.color.toString(16).padStart(6, '0'));
  return d;
}
const FIN_ICON = { fin_gold: '🥇', fin_ice: '🧊', fin_ascend: '😇', fin_confetti: '🎉', fin_lightning: '⚡', fin_pixel: '👾', fin_ghost: '👻' };
let avCat = 'bundle', avTry = null, onFriends = null, avFilter = 'all', avFind = '';
export function onFriendsTab(f) { onFriends = f; }

export function setCoins(n, bump = false) {
  Profile.coins = n;
  $('coinNum').textContent = !Profile.online ? '—' : Profile.admin ? '∞' : n >= 1e12 ? fmtPrice(n) : n.toLocaleString();
  if (bump) { const b = $('coinBox'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}

export function setLevelUI() {
  const el = document.getElementById('lvlStar');
  if (!el) return;
  const lv = Profile.level || 0, xp = Profile.xp || 0, cur = lv * lv * 20, next = (lv + 1) * (lv + 1) * 20;
  el.innerHTML = `${lvlStar(lv, false)}<span class="lvl-bar"><b style="width:${Math.round(((xp - cur) / (next - cur)) * 100)}%"></b></span><small>${xp - cur}/${next - cur} XP</small>`;
}
initQuests({ profile: Profile, onKeys: (c) => { setCoins(c, true); showBattlePass(); } });
initBattlePass({ onKeys: (c) => setCoins(c, true) });
addEventListener('rv-refresh-coins', () => refreshProfile());
export async function refreshProfile() {
  const r = await Net.profile();
  if (r && r.ok) {
    Profile.online = true;
    Profile.admin = !!r.admin;
    Profile.verified = !!r.verified;
    if (r.name && Net.me && r.name !== Net.me.name) { Net.me.name = r.name; Net.save(); if (document.activeElement !== $('nameInput')) $('nameInput').value = r.name; }
    Profile.charm = r.charm || null;
    if (Profile.charm) Net.charmAvatar(myLook());
    Profile.level = r.level || 0; Profile.xp = r.xp || 0;
    if (r.rp != null) { Object.assign(Profile, { rp: r.rp, rank: r.rank, rwins: r.rwins, rlosses: r.rlosses }); showRankCard(Profile); }
    Net.rankedMe().then((x) => { if (x && x.ok) { Object.assign(Profile, { rp: x.rp, rank: x.rank, rwins: x.rwins, rlosses: x.rlosses }); showRankCard(Profile); } });
    Net.quests().then((q) => { if (q && q.ok) { Profile.wkills = q.wkills || {}; Profile.rp = q.rp; Profile.rank = q.rank; if (tab === 'loadout') renderLoadout(); } });
    setLevelUI();
    try { const list = await Net.charms(); if (Array.isArray(list)) for (const ch of list) CHARMS[ch.id] = ch; } catch {}
    if (Profile.admin) for (const it of ALL_ITEMS) Owned.add(it.id); // the owner has everything
    setOwned(r.owned);
    if (Profile.admin && Owned.has('o_ad')) { try { if (!localStorage.getItem('ad_look_on')) { localStorage.setItem('ad_look_on', '1'); wearBundle('o_ad'); if (tab !== 'play') renderAll(); rebuildPreview(); } } catch {} } // his own avatar goes on by itself the first time
    saveEquip();
    setCoins(r.coins);
    checkGifts();
    window.dispatchEvent(new CustomEvent('rv-profile'));
  } else {
    Profile.online = false;
    setCoins(0);
  }
  $('adminPanel').classList.toggle('hidden', !Profile.admin);
  $('adminTabBtn').classList.toggle('hidden', !Profile.admin);
  for (const h of document.querySelectorAll('[data-own]')) h.classList.toggle('hidden', !Profile.admin);
  if (r && r.ok && r.banned_until) window.dispatchEvent(new CustomEvent('rv-banned', { detail: r }));
  $('ownerBadge').classList.toggle('hidden', !Profile.admin);
  $('nameBadge').innerHTML = Profile.verified || Profile.admin ? VBADGE : '';
  setCoins(Profile.coins);
  renderAll();
  if (Profile.admin) { loadCodes(); loadCharms(); }
}

// when a finished 3D weapon model arrives, redraw the cards so they show it and not the placeholder
addEventListener('texmodel', () => setTimeout(() => { try { if (tab === 'shop') renderShop(); else if (tab === 'loadout') renderLoadout(); } catch {} }, 50));
function renderAll() {
  renderLoadout();
  renderShop();
  if (tab === 'avatar') renderAvatar();
  rebuildPreview();
}

// ---------------------------------------------------------------- tabs
export function currentTab() { return tab; }
export function setTab(t) {
  tab = t;
  window.dispatchEvent(new CustomEvent('rv-tab', { detail: t }));
  document.querySelectorAll('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  for (const id of ['play', 'loadout', 'avatar', 'shop', 'gift', 'clan', 'quests', 'friends', 'codes', 'admin']) $('tab-' + id).classList.toggle('hidden', id !== t);
  $('menu').classList.toggle('full', t !== 'play'); // every other tab uses the whole screen
  { const bar = $('tabbar'), on = bar.querySelector('.on'); if (on) bar.scrollLeft = on.offsetLeft - bar.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2; } // phones: keep the open tab in view
  if (t === 'admin') showAdmin();
  if (t === 'quests') { showBattlePass(); showQuests(); }
  if (t === 'avatar') { avTry = null; renderAvatar(); }
  if (t === 'friends' && onFriends) onFriends();
  if (t === 'gift') renderGift();
  if (t === 'clan') window.dispatchEvent(new CustomEvent('rv-clan'));
  if (t === 'loadout' || t === 'shop' || t === 'avatar' || (t === 'play' && $('preview0'))) {
    const host = $(t === 'play' ? 'preview0' : t === 'loadout' ? 'preview' : t === 'shop' ? 'preview2' : 'preview3');
    host.appendChild(pv.renderer.domElement);
    preview = null;
    rebuildPreview();
    resizePreview();
  }
}

// ---------------------------------------------------------------- weapons 
// left: your weapons. right: the picked weapon with its skins, wraps, charm, aura and finisher.
let arsSel = null, arsTab = 'skins', arsFilter = -1, arsQ = '';
const rc = (k) => { const w = WEAPON_ITEMS.find((x) => x.id === k), p = w ? w.price : 0; return p > 0 ? rarity(p)[1] : 'r0'; };
const slotOf = (k) => WEAPON_ITEMS.find((w) => w.id === k).slot;
const avatarTab = () => arsTab === 'emotes' || arsTab === 'finisher'; // these two are about your avatar, all others show the weapon itself
function arsPick(k) { arsSel = k; if (avatarTab()) arsTab = 'skins'; preview = { item: k }; renderLoadout(); rebuildPreview(); }
function renderLoadout() {
  powerPicker($('arsPower'), (id) => { window.dispatchEvent(new CustomEvent('rv-power', { detail: id })); Sound.play('click', 0.5); });
  if (!arsSel || !Owned.has(arsSel)) arsSel = Equip.loadout[0];
  const K = arsSel, W = WEAPONS[K], s = slotOf(K);
  const thumb = (k) => weaponThumb(k, skinTheme(Equip.skins, k));
  // equipped slots
  const sb = $('arsSlots');
  sb.innerHTML = '';
  SLOTS.forEach((label, i) => {
    const k = Equip.loadout[i], b = document.createElement('button');
    b.className = 'ars-slot ' + rc(k) + (k === K ? ' sel' : '');
    b.innerHTML = `<small>${label}</small><img src="${thumb(k)}"><span>${nice(WEAPONS[k].name)}</span>`;
    b.onclick = () => { Sound.play('click', 0.5); arsPick(k); };
    sb.appendChild(b);
  });
  $('arsFilter').querySelectorAll('button').forEach((b) => { b.classList.toggle('on', +b.dataset.f === arsFilter); b.onclick = () => { arsFilter = +b.dataset.f; renderLoadout(); }; });
  // the list of weapons you own
  const list = $('arsList');
  list.innerHTML = '';
  const mine = WEAPON_ITEMS.filter((w) => Owned.has(w.id) && (arsFilter < 0 || w.slot === arsFilter));
  for (const it of mine) {
    const on = Equip.loadout[it.slot] === it.id, b = document.createElement('button');
    b.className = 'ars-row ' + rc(it.id) + (it.id === K ? ' sel' : '') + (it.owner ? ' ownerw' : '');
    const ml = masteryOf((Profile.wkills || {})[it.id] || 0);
    b.innerHTML = `<img src="${thumb(it.id)}"><span class="nm">${nice(WEAPONS[it.id].name)}<small>${SLOTS[it.slot]}${ml ? ` · ⭐ MASTERY ${ml}` : ''}</small></span>${on ? '<i class="eq">EQUIPPED</i>' : ''}`;
    b.onclick = () => { Sound.play('click', 0.5); arsPick(it.id); };
    list.appendChild(b);
  }
  const locked = WEAPON_ITEMS.filter((w) => !Owned.has(w.id) && !w.gift && (arsFilter < 0 || w.slot === arsFilter)).length;
  if (locked) { const b = document.createElement('button'); b.className = 'ars-row more'; b.innerHTML = `<span class="nm">🔒 ${locked} more weapons<small>Get them in the shop</small></span>`; b.onclick = () => { setTab('shop'); setShopTab('weapons'); }; list.appendChild(b); }
  // the picked weapon
  $('arsImg').src = thumb(K);
  $('arsSlot').textContent = SLOTS[s];
  $('arsName').textContent = nice(W.name);
  $('arsDesc').textContent = W.desc || '';
  if (W.credit) { const cr = document.createElement('small'); cr.className = 'rv-credit'; cr.textContent = W.credit; $('arsDesc').append(document.createElement('br'), cr); }
  const eq = $('arsEquip'), isOn = Equip.loadout[s] === K;
  eq.textContent = isOn ? '✓ EQUIPPED' : 'EQUIP';
  eq.className = 'btn ' + (isOn ? 'ars-on' : 'ars-go');
  eq.onclick = () => { if (isOn) return; Equip.loadout[s] = K; saveEquip(); Sound.play('buy', 0.5); renderLoadout(); rebuildPreview(); };
  $('arsTabs').querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.t === arsTab); b.onclick = () => { arsTab = b.dataset.t; arsQ = ''; Sound.play('click', 0.4); preview = { item: K }; renderLoadout(); rebuildPreview(); }; });
  // cards
  const grid = $('arsGrid');
  grid.innerHTML = '';
  const card = (name, vis, price, on, own, click, sub) => {
    const c = document.createElement('button');
    const [rn, rc] = price > 0 ? rarity(price) : ['Default', 'r0'];
    c.className = `ars-card ${rc}` + (on ? ' on' : '') + (own ? '' : ' locked');
    c.innerHTML = `<div class="v"></div><b>${esc(name)}</b><small>${own ? (on ? '✓ EQUIPPED' : sub || rn) : '🔒 ' + KEY + fmtPrice(price)}</small>`;
    c.querySelector('.v').appendChild(vis);
    c.onclick = () => { Sound.play('click', 0.5); click(); };
    grid.appendChild(c);
  };
  const img = (src) => { const im = document.createElement('img'); im.src = src; return im; };
  const div = (cls, html, style) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; if (style) d.setAttribute('style', style); return d; };
  const goShop = (t) => { setTab('shop'); setShopTab(t); };
  const done = () => { saveEquip(); renderLoadout(); rebuildPreview(); };
  let note = '';
  const searchBox = (what) => {
    const w = document.createElement('div'); w.className = 'ars-q';
    w.innerHTML = `<input class="txt" placeholder="🔍 Search your ${what}..." value="${esc(arsQ)}">`;
    grid.appendChild(w);
    const inp = w.querySelector('input');
    inp.oninput = () => { arsQ = inp.value.trim().toLowerCase(); clearTimeout(inp._t); inp._t = setTimeout(() => { renderLoadout(); const n = $('arsGrid').querySelector('.ars-q input'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
  };
  if (arsTab === 'skins') {
    const list = [{ id: '', name: 'Default', price: 0 }, ...SKINS.filter((x) => x.weapon === K && !x.line), ...SKINS.filter((x) => x.weapon === K && x.line && Owned.has(x.id))];
    for (const o of list) {
      const own = !o.id || Owned.has(o.id);
      if (!own && o.price >= 9999) continue;
      card(o.name, img(weaponThumb(K, o.theme || null)), o.price, (Equip.skins[K] || '') === o.id, own, () => {
        if (!own) return goShop('skins');
        if (o.id) Equip.skins[K] = o.id; else delete Equip.skins[K];
        preview = { item: K }; done();
      });
    }
    note = 'Skins are new weapon models. Finishes you own (from the Wraps tab) show at the end.';
  } else if (arsTab === 'emotes') {
    // emote wheel: pick up to 8 emotes for the B menu
    searchBox('emotes');
    const wheel = (Equip.emotes || []).filter((id) => Owned.has(id));
    for (const o of EMOTES.filter((e) => Owned.has(e.id) && (!arsQ || e.name.toLowerCase().includes(arsQ)))) {
      const at = wheel.indexOf(o.id);
      card(o.name, emoVis(o), o.price, at >= 0, true, () => {
        const w = (Equip.emotes || []).filter((id) => Owned.has(id));
        const i = w.indexOf(o.id);
        if (i >= 0) w.splice(i, 1); else { w.push(o.id); if (w.length > 8) w.shift(); }
        Equip.emotes = w; preview = { item: K, emote: o.id }; done();
      }, at >= 0 ? `✓ WHEEL #${at + 1}` : 'Add to wheel');
    }
    card(`Get more emotes (${EMOTES.filter((o) => !Owned.has(o.id)).length})`, div('big-emo', '🛒'), 0, false, true, () => goShop('emotes'), 'Shop');
    note = `Click emotes to put them on your emote wheel (up to 8). In a match press <b>B</b> and a number. Wheel: ${wheel.length}/8`;
  } else if (arsTab === 'wraps') {
    const cur = Equip.wraps[K] || '';
    // None: no wrap on this weapon, so the weapon (or its skin) shows its own colors
    card('None', div('big-emo', '✖'), 0, cur === 'w_none', true, () => { Equip.wraps[K] = 'w_none'; preview = { item: K }; done(); }, 'Own colors');
    card('Same as all weapons', div('sw-wrap', '', `background:${wrapSwatch(wrapById(Equip.wrap))}`), 0, !cur, true, () => { delete Equip.wraps[K]; preview = { item: K }; done(); }, wrapById(Equip.wrap).name);
    for (const o of WRAPS) {
      if (!Owned.has(o.id) || o.id === 'w_none' || (o.mastery && o.mastery !== K)) continue;
      card(o.name, div('sw-wrap', '', `background:${wrapSwatch(o)}`), o.price, cur === o.id, true, () => { Equip.wraps[K] = o.id; preview = { item: K }; done(); });
    }
    card('Get more wraps', div('big-emo', '🛒'), 0, false, true, () => goShop('wrapsx'), 'Shop');
    note = `Wraps paint this weapon. <button class="lnk" id="arsAll">Use ${esc(wrapById(Equip.wraps[K] || Equip.wrap).name)} on ALL weapons</button>`;
  } else {
    const key = arsTab, src = key === 'aura' ? AURAS : key === 'finisher' ? FINISHERS.filter((o) => Owned.has(o.id) && (!arsQ || o.name.toLowerCase().includes(arsQ))) : Object.values(CHARMS);
    if (key === 'finisher') searchBox('finishers');
    card('None', div('big-emo', '✖'), 0, Equip[key] === 'none', true, () => { Equip[key] = 'none'; done(); });
    for (const o of src) {
      const own = Owned.has(o.id);
      if (!own && key === 'charm') continue;
      const vis = key === 'aura' ? (() => { const d = div('aura-orb'); d.style.setProperty('--ac', '#' + o.color.toString(16).padStart(6, '0')); if (o.kind === 'rainbow') d.classList.add('rb'); return d; })()
        : key === 'finisher' ? finVis(o) : charmVis(o);
      card(o.name, vis, o.price || 0, Equip[key] === o.id, own, () => { if (!own) return goShop(key === 'aura' ? 'auras' : 'finishers'); Equip[key] = o.id; if (key === 'finisher') preview = { item: K, fin: o.id }; done(); });
    }
    if (key === 'finisher') card(`Get more finishers (${FINISHERS.filter((o) => !Owned.has(o.id)).length})`, div('big-emo', '🛒'), 0, false, true, () => goShop('finishers'), 'Shop');
    note = key === 'charm' ? (src.some((o) => Owned.has(o.id)) ? 'Charms are tiny copies of the player. When they change their avatar, the charm changes too.' : 'Eliminate a content creator online to win their charm!')
      : key === 'aura' ? 'This aura glows on all your weapons. For an aura around your body go to AVATAR → 🌌 Auras.' : 'Finishers play when you eliminate someone.';
  }
  $('arsNote').innerHTML = note;
  const all = $('arsAll');
  if (all) all.onclick = () => { Equip.wrap = Equip.wraps[K] || Equip.wrap; Equip.wraps = {}; Sound.play('click', 0.5); done(); };
  $('myCharmRow').classList.toggle('hidden', !Profile.charm || arsTab !== 'charm');
  if (Profile.charm) {
    $('myCharmOn').checked = !!Profile.charm.enabled;
    $('myCharmOn').onchange = () => setMyCharm($('myCharmOn').checked);
  }
  const sk = SKINS.find((x) => x.id === Equip.skins[K]), wr = wrapFor(K, Equip.wraps, Equip.wrap);
  $('previewName').textContent = `${nice(W.name)} · ${sk ? sk.name : 'Default'} · ${wr.name}`;
}

// ---------------------------------------------------------------- shop
function setShopTab(s) {
  shopTab = s;
  document.querySelectorAll('#shopTabs button[data-s]').forEach((b) => b.classList.toggle('on', b.dataset.s === s));
  renderShop();
}
const KEY = '<i class="key"></i>';
const ITEM_KIND = (id) => (WEAPONS[id] ? 'weapons' : id.startsWith('au_') ? 'auras' : id.startsWith('pa_') ? 'pauras' : id.startsWith('ws_') ? 'skins' : id.startsWith('w_') ? 'wraps' : id.startsWith('o_') ? 'outfits' : id.startsWith('em_') ? 'emotes' : id.startsWith('fin_') ? 'finishers' : 'avatar');
const itemById = (id) => WEAPON_ITEMS.find((w) => w.id === id) || SKINS.find((o) => o.id === id) || AURAS.find((o) => o.id === id) || playerAura(id) || OUTFITS.find((o) => o.id === id) || WRAPS.find((o) => o.id === id) || EMOTES.find((o) => o.id === id) || FINISHERS.find((o) => o.id === id) || AV_BY_ID[id];
window.ADName = (id) => nice(itemName(id));
export function itemVisual(it) {
  const k = ITEM_KIND(it.id);
  if (k === 'weapons' || k === 'skins') { const im = document.createElement('img'); im.className = 'wthumb'; im.src = weaponThumb(k === 'skins' ? it.weapon : it.id, k === 'skins' ? it.theme : null); return im; }
  if (k === 'wraps') { const d = document.createElement('div'); d.className = 'sw-wrap'; d.style.background = wrapSwatch(it); return d; }
  if (k === 'auras') { const d = document.createElement('div'); d.className = 'aura-orb'; d.style.setProperty('--ac', '#' + it.color.toString(16).padStart(6, '0')); if (it.kind === 'rainbow') d.classList.add('rb'); return d; }
  if (k === 'emotes') return emoVis(it);
  if (k === 'finishers') return finVis(it);
  return thumbFor(it);
}
function equipItem(it) {
  const k = ITEM_KIND(it.id);
  if (k === 'weapons') Equip.loadout[it.slot] = it.id;
  else if (k === 'outfits') wearBundle(it.id);
  else if (k === 'wraps') Equip.wrap = it.id;
  else if (k === 'skins') { Equip.skins[it.weapon] = it.id; }
  else if (k === 'finishers') Equip.finisher = it.id;
  else if (k === 'auras') Equip.aura = it.id;
  else if (k === 'pauras') Equip.paura = it.id;
  else if (k === 'emotes') {}
  else if (it.cat && AV_SLOTS.includes(it.cat)) wear(it.cat, it.id);
  saveEquip();
}
// one shop card: name on top, picture, price pill on the bottom, colour by rarity
function shopCard(it, sub) {
  const own = Owned.has(it.id), [rname, rcls] = rarity(it.price);
  const c = document.createElement('div');
  c.className = `rv-card ${rcls}`;
  c.innerHTML = `<div class="rv-nm">${esc(nice(itemName(it.id)))}</div><div class="rv-vis"></div><div class="rv-sub">${esc(sub || rname)}</div><button class="rv-price ${own ? 'own' : ''}">${own ? 'OWNED' : KEY + fmtPrice(it.price)}</button>${(WEAPONS[it.id] && WEAPONS[it.id].credit) || it.credit ? `<div class="rv-credit">${esc((WEAPONS[it.id] && WEAPONS[it.id].credit) || it.credit)}</div>` : ''}`;
  c.querySelector('.rv-vis').appendChild(itemVisual(it));
  c.onclick = () => { if (ITEM_KIND(it.id) !== 'avatar') { preview = { item: it.id }; rebuildPreview(); } };
  c.querySelector('.rv-price').onclick = async (e) => {
    e.stopPropagation();
    if (ITEM_KIND(it.id) !== 'avatar') { preview = { item: it.id }; rebuildPreview(); }
    if (own) return;
    const msg = $('shopMsg');
    if (!Profile.online) { msg.className = 'err'; msg.textContent = 'Shop is offline right now.'; return; }
    if (!Profile.admin && Profile.coins < it.price) { msg.className = 'err'; msg.textContent = `You need ${fmtPrice(it.price - Profile.coins)} more keys 🔑`; Sound.play('empty', 0.6); return; }
    msg.className = ''; msg.textContent = 'Buying...';
    const r = await Net.buy(it.id);
    if (r && r.ok) {
      setOwned(r.owned);
      equipItem(it);
      setCoins(r.coins, true);
      Sound.play(it.weapon && isRoyal(it) ? 'keyskin' : it.weapon && it.p1 >= 100 ? 'reveal' : 'buy', 0.8);
      msg.className = 'ok'; msg.textContent = `Unlocked ${itemName(it.id)}! It's equipped.`;
      rewardPop('UNLOCKED!', itemName(it.id), isRoyal(it) ? '#ffd21f' : '#7dff5a');
      renderAll();
    } else {
      msg.className = 'err';
      msg.textContent = r && r.error === 'coins' ? 'Not enough keys.' : r && r.error === 'owned' ? 'You already own this.' : 'Could not buy right now.';
    }
  };
  return c;
}
// daily shop: 10 items picked for you each day (resets 00:00 UTC)
function dailyItems() {
  const day = Math.floor(Date.now() / 86400000), who = (Net.me && Net.me.id) || 1;
  let seed = (day * 7919 + who * 104729) % 2147483647 || 1;
  const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pool = [...WRAPS, ...OUTFITS, ...AV_ITEMS, ...WEAPON_ITEMS, ...EMOTES, ...FINISHERS, ...SKINS, ...SKINS].filter((x) => x.price > 0 && x.price < 9999);
  const out = [], used = new Set();
  while (out.length < 10 && used.size < pool.length) { const x = pool[Math.floor(R() * pool.length)]; if (!used.has(x.id)) { used.add(x.id); out.push(x); } }
  return out.sort((a, b) => a.price - b.price);
}
function dailyLeft() {
  const ms = 86400000 - (Date.now() % 86400000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sx = Math.floor(ms / 1000) % 60;
  return `${h}h ${m}m ${sx}s`;
}
setInterval(() => { const t = document.getElementById('dailyTimer'); if (t) t.textContent = dailyLeft(); }, 1000);
function section(grid, title, right) {
  const h = document.createElement('div');
  h.className = 'rv-sec';
  h.innerHTML = `<b>${title}</b>${right ? `<span>${right}</span>` : ''}`;
  grid.appendChild(h);
}
let shopQ = '';
function renderShop() {
  const grid = $('shopGrid');
  grid.innerHTML = '';
  grid.className = 'shop-grid rv-grid';
  const add = (list, sub) => { for (const it of list) grid.appendChild(shopCard(it, sub && sub(it))); };
  if (shopTab === 'home') {
    section(grid, '🎁 CASES', 'Open with keys');
    for (const cs of CASES) {
      const c = document.createElement('div');
      c.className = 'rv-case';
      c.style.setProperty('--cc', cs.color);
      c.innerHTML = `<div class="crate"><i></i></div><div class="rv-nm">${cs.name}</div><div class="rv-sub">${cs.desc}</div><button class="rv-price">${KEY}${cs.price}</button>`;
      c.querySelector('.rv-price').onclick = () => openCase(cs);
      grid.appendChild(c);
    }
    section(grid, '📅 DAILY PICKS', `<span>refreshes in </span><b id="dailyTimer">${dailyLeft()}</b> ⏱`);
    add(dailyItems().slice(0, 5));
    section(grid, '👑 LEGENDARY', 'The rarest things in Rift Rush');
    add(WEAPON_ITEMS.filter((w) => w.top));
    add(OUTFITS.filter((o) => o.top), () => 'Full-body avatar');
    section(grid, '⭐ NEW SKINS OF THE DAY', '');
    { const N = SKINS.filter((x) => x.fresh && x.p1 >= 75 && !isRoyal(x) && !Owned.has(x.id)), d = Math.floor(Date.now() / 86400000); add(N.length > 5 ? [0, 1, 2, 3, 4].map((i) => N[(d * 5 + i * 7) % N.length]).filter((x, i, a) => a.indexOf(x) === i) : N, (it) => WEAPONS[it.weapon].name); }
  } else if (shopTab === 'daily') {
    section(grid, '📅 DAILY SHOP', `<span>shop will refresh in </span><b id="dailyTimer">${dailyLeft()}</b> ⏱`);
    add(dailyItems());
  } else if (shopTab === 'keys') {
    const d = document.createElement('div');
    d.className = 'rv-keys';
    d.innerHTML = `<div class="big-key"><i class="key"></i></div><h3>HOW TO GET KEYS</h3>
      <div class="kr"><b>🏆 Win a match</b><span>${KEY}3</span></div><div class="kr"><b>🎮 Play a match</b><span>${KEY}1</span></div>
      <div class="kr"><b>💀 Every 3 eliminations</b><span>${KEY}1</span></div><div class="kr"><b>🎟 Redeem codes</b><span>CODES tab</span></div>`;
    grid.appendChild(d);
  } else if (shopTab === 'weapons') add(WEAPON_ITEMS.filter((w) => w.price > 0 && !w.gift), (it) => SLOTS[it.slot]);
  else if (shopTab === 'outfits') add(OUTFITS.filter((o) => o.price > 0), () => 'Bundle');
  else if (shopTab === 'emotes' || shopTab === 'finishers') {
    const em = shopTab === 'emotes', all = em ? EMOTES.filter((o) => o.price > 0) : FINISHERS;
    section(grid, em ? `💃 ${all.length} EMOTES` : `💀 ${all.length} FINISHERS`, `<input class="txt shop-q" id="shopQ" placeholder="🔍 Search ${em ? 'emotes' : 'finishers'}..." value="${esc(shopQ)}">`);
    const q = shopQ.trim().toLowerCase(), list = all.filter((o) => !q || o.name.toLowerCase().includes(q)).sort((a, b) => a.price - b.price);
    add(list, () => (em ? 'Emote · press B in a match' : 'Finisher'));
    const qi = $('shopQ');
    qi.oninput = () => { shopQ = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { renderShop(); const n = $('shopQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  }
  else if (shopTab === 'auras') { section(grid, '🌌 PLAYER AURAS', 'Around your whole body'); add(PLAYER_AURAS, (it) => it.desc); section(grid, '🔫 WEAPON AURAS', 'Around your weapons'); add(AURAS.filter((a) => a.price < 9999), () => 'Weapon aura'); }
  else if (shopTab === 'wrapsx') {
    section(grid, '🖌️ WRAPS', 'Paint for all your weapons');
    add(WRAPS.filter((o) => o.price > 0 && o.price < 9999), (it) => (it.pattern ? 'Wrap' : 'Color wrap'));
  }
  else {
    // pick a weapon to see only its skins
    const all = SKINS.filter((o) => !o.gift && !o.line && o.price < 9999), W = [...new Set(all.map((o) => o.weapon))].sort((a, b) => WEAPONS[a].name.localeCompare(WEAPONS[b].name));
    section(grid, '🔫 WEAPON SKINS', `<select class="txt" id="skinFor"><option value="">All weapons</option>${W.map((k) => `<option value="${k}"${k === shopFor ? ' selected' : ''}>${esc(nice(WEAPONS[k].name))}</option>`).join('')}</select>`);
    $('skinFor').onchange = (e) => { shopFor = e.target.value; renderShop(); };
    const mine = all.filter((o) => !shopFor || o.weapon === shopFor), by = (a, b) => b.price - a.price, nm = (it) => WEAPONS[it.weapon].name;
    const S = [['💎 CRYSTAL', 'Cut gemstones with their own trail', mine.filter((o) => o.theme === 'gem')], ['👑 ROYAL KEY', 'Engraved gold. The rarest skins', mine.filter((o) => isRoyal(o))], ['🆕 NEW', 'Each one is a new model', mine.filter((o) => o.fresh && o.theme !== 'gem' && !isRoyal(o))], ['🎭 CLASSICS', '', mine.filter((o) => !o.fresh && o.theme !== 'pixel' && o.theme !== 'gem' && o.price < 700)], ['🟦 PIXEL', '', mine.filter((o) => o.theme === 'pixel')]];
    for (const [t, d, l] of S) if (l.length) { section(grid, t, d); add(l.sort(by), nm); }
  }
}
let shopFor = '';
// case opening: a spinning reel that slows down on what you won
async function openCase(cs) {
  const msg = $('shopMsg');
  if (!Profile.online) { msg.className = 'err'; msg.textContent = 'Shop is offline right now.'; return; }
  if (!Profile.admin && Profile.coins < cs.price) { msg.className = 'err'; msg.textContent = `You need ${cs.price - Profile.coins} more keys 🔑`; Sound.play('empty', 0.6); return; }
  msg.className = ''; msg.textContent = 'Opening...';
  const r = await Net.openCase(cs.id);
  if (!r || !r.ok) { msg.className = 'err'; msg.textContent = r && r.error === 'all' ? 'You already own everything in this case!' : r && r.error === 'coins' ? 'Not enough keys.' : 'Could not open right now.'; return; }
  msg.textContent = '';
  const won = itemById(r.item) || { id: r.item, price: 1, name: r.item };
  const pool = [...WRAPS, ...SKINS, ...AV_ITEMS].filter((x) => x.price > 0 && x.price < 9999 && cs.pool(x));
  const reel = $('reel');
  reel.innerHTML = '';
  reel.style.transition = 'none';
  reel.style.transform = 'translateX(0)';
  const N = 40, WIN = 34;
  for (let i = 0; i < N; i++) {
    const it = i === WIN ? won : pool[Math.floor(Math.random() * pool.length)];
    const t = document.createElement('div');
    t.className = 'reel-it ' + rarity(it.price)[1];
    t.appendChild(itemVisual(it));
    t.insertAdjacentHTML('beforeend', `<span>${esc(itemName(it.id))}</span>`);
    reel.appendChild(t);
  }
  $('caseTitle').textContent = cs.name.toUpperCase();
  $('caseWin').textContent = '';
  $('caseOk').classList.add('hidden');
  $('caseOpen').classList.remove('hidden');
  Sound.play('click', 0.6);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const w = reel.children[0].offsetWidth + 8, win = reel.parentElement.offsetWidth;
    reel.style.transition = 'transform 4.2s cubic-bezier(.08,.6,.1,1)';
    reel.style.transform = `translateX(${-(WIN * w + w / 2 - win / 2 + (Math.random() - 0.5) * w * 0.6)}px)`;
  }));
  let ticks = 0;
  const tick = setInterval(() => { if (++ticks > 26) clearInterval(tick); else Sound.play('click', 0.25); }, 150);
  setTimeout(() => {
    const [rn, rc] = rarity(won.price);
    $('caseWin').innerHTML = `You got <b class="${rc}t">${esc(itemName(won.id))}</b> <small>${rn}</small>`;
    $('caseOk').classList.remove('hidden');
    const keyish = /^ws_.*_(royal|keytana|keythe)$/.test(won.id) || won.price >= 700;
    Sound.play(keyish ? 'keyskin' : rn === 'Legendary' || rn === 'Mythic' || rn === 'Epic' ? 'reveal' : 'buy', 0.85);
    setOwned(r.owned);
    equipItem(won);
    setCoins(r.coins, true);
    renderAll();
    if (tab === 'avatar') renderAvatar();
  }, 4400);
}
$('caseOk').onclick = () => $('caseOpen').classList.add('hidden');

// ---------------------------------------------------------------- charms (owner gives them out)
// a charm looks like the player it belongs to. Yours always shows how you look right now
export const charmLookOf = (ch) => (Net.me && ch.owner === Net.me.id ? myLook() : ch.avatar);
// the owner of a charm decides if players who eliminate them win it. Also in the Esc menu
let charmBusy = false;
export async function setMyCharm(on) {
  if (!Profile.charm || charmBusy) return;
  charmBusy = true;
  const was = !!Profile.charm.enabled;
  Profile.charm.enabled = on; showMyCharm();
  const r = await Net.call('rv_charm_toggle', { p_enabled: on });
  charmBusy = false;
  Profile.charm.enabled = r && r.ok ? r.enabled : was;
  showMyCharm(!(r && r.ok));
}
export function showMyCharm(failed) {
  const b = $('pauseCharm'), ch = Profile.charm;
  b.classList.toggle('hidden', !ch);
  if (!ch) return;
  $('myCharmOn').checked = !!ch.enabled;
  b.classList.toggle('on', !!ch.enabled);
  b.setAttribute('aria-checked', String(!!ch.enabled));
  b.querySelector('img').src = charmThumb(myLook());
  b.querySelector('b').textContent = ch.enabled ? 'GIVE MY CHARM: ON' : 'GIVE MY CHARM: OFF';
  b.querySelector('small').textContent = failed ? 'No connection. Try again.' : ch.enabled ? 'Players who eliminate you get your charm.' : 'Nobody gets your charm, even if they eliminate you.';
  b.onclick = () => { Sound.play('click', 0.5); setMyCharm(!ch.enabled); };
}
function charmVis(ch) { const d = document.createElement('div'); d.className = 'charm-pic'; const i = document.createElement('img'); i.alt = ''; i.src = charmThumb(charmLookOf(ch)); d.style.setProperty('--cc', ch.color || '#ffd23f'); d.appendChild(i); return d; }
async function loadCharms() {
  const list = await Net.charms().catch(() => null);
  if (Array.isArray(list)) for (const ch of list) CHARMS[ch.id] = ch;
  const box = $('chList');
  if (!box || !Profile.admin) return;
  box.innerHTML = '';
  for (const ch of Object.values(CHARMS)) {
    const row = document.createElement('div');
    row.className = 'fr-row';
    row.innerHTML = `<img class="charm-mini" alt="" src="${charmThumb(charmLookOf(ch))}"><span class="nm">${esc(ch.name)}<small>${ch.enabled ? 'drops on' : 'drops off'}</small></span><span class="acts"></span>`;
    if (ch.owner !== (Net.me && Net.me.id)) {
      const b = document.createElement('button');
      b.className = 'btn small ghost'; b.textContent = 'REMOVE';
      b.onclick = async () => { if (!confirm(`Remove ${ch.name}?`)) return; await Net.call('rv_charm_revoke', { p_owner: ch.owner }); delete CHARMS[ch.id]; loadCharms(); };
      row.querySelector('.acts').appendChild(b);
    }
    box.appendChild(row);
  }
}
document.getElementById('chGive').onclick = async () => {
  const msg = $('chMsg');
  const r = await Net.call('rv_charm_grant', { p_name: $('chName').value.trim(), p_emoji: $('chEmoji').value.trim(), p_color: $('chColor').value });
  msg.className = r && r.ok ? 'ok' : 'err';
  msg.textContent = r && r.ok ? `Gave a charm to ${r.name}!` : r && r.error === 'name' ? `No ${window.BRAND ? window.BRAND.name : 'game'} player with that name.` : 'Could not give the charm.';
  if (r && r.ok) { $('chName').value = ''; loadCharms(); }
};

// ---------------------------------------------------------------- codes + admin
async function redeem() {
  const v = $('codeInput').value.trim();
  const msg = $('codeMsg');
  if (!v) return;
  msg.className = ''; msg.textContent = 'Checking...';
  const oc = await Net.ownerClaim(v);
  if (oc && oc.ok) {
    $('codeInput').value = '';
    msg.className = 'ok';
    if (Net.me && Net.me.id === oc.id) { msg.textContent = '👑 You are already on your owner account. Everything is unlocked.'; return; }
    Net.useAccount(oc);
    msg.textContent = `👑 Welcome back, ${oc.name || 'owner'}. Loading your whole owner account on this device...`;
    Sound.play('win', 0.7);
    setTimeout(() => location.reload(), 1300);
    return;
  }
  const r = await Net.redeem(v);
  if (r && r.ok && r.admin) {
    msg.className = 'ok'; msg.textContent = '👑 Confirmed: you are the OWNER on this device. Everything is unlocked and your keys are infinite.';
    $('codeInput').value = '';
    Sound.play('win', 0.7);
    await refreshProfile();
    return;
  }
  if (r && r.ok) {
    setOwned(r.owned);
    saveEquip();
    setCoins(r.coins, true);
    Sound.play('buy', 0.7);
    const parts = [];
    if (r.coins_added) parts.push(`${r.coins_added} keys`);
    if (r.item) parts.push(itemName(r.item));
    msg.className = 'ok'; msg.textContent = `Code redeemed! You got ${parts.join(' + ')}.`;
    $('codeInput').value = '';
    renderAll();
    return;
  }
  const E = { invalid: 'That code does not exist.', used_up: 'That code has no uses left.', already: 'You already used this code.', offline: 'Codes are offline right now.' };
  msg.className = 'err'; msg.textContent = E[r && r.error] || 'Could not redeem that code.';
}
async function loadCodes() {
  const r = await Net.codeList();
  const list = $('acList');
  if (!r || !r.ok) { list.innerHTML = '<div class="muted">Could not load codes.</div>'; return; }
  if (!r.codes.length) { list.innerHTML = '<div class="muted">No codes yet.</div>'; return; }
  list.innerHTML = '';
  for (const c of r.codes) {
    const row = document.createElement('div');
    row.className = 'code-row';
    const reward = [c.coins ? c.coins + ' keys' : '', c.item ? itemName(c.item) : ''].filter(Boolean).join(' + ');
    row.innerHTML = `<span class="c">${esc(c.code)}</span><span>${esc(reward)}</span><span class="muted">${c.uses}/${c.max_uses || '∞'}</span><button>DELETE</button>`;
    row.querySelector('button').onclick = async () => { await Net.codeDelete(c.code); loadCodes(); };
    list.appendChild(row);
  }
}
// "5b", "2.5m", "1t", "1,000,000" all work
export function parseAmt(v) {
  const m = String(v || '').trim().toLowerCase().replace(/[, _]/g, '').match(/^(\d+(?:\.\d+)?)([kmbtq]?)/);
  if (!m) return 0;
  return Math.min(9e15, Math.round(parseFloat(m[1]) * ({ '': 1, k: 1e3, m: 1e6, b: 1e9, t: 1e12, q: 1e15 })[m[2]]));
}
async function createCode() {
  const msg = $('acMsg');
  const code = $('acCode').value.trim().toUpperCase();
  const coins = parseAmt($('acCoins').value);
  const item = $('acItem').value;
  const max = parseInt($('acMax').value || '0', 10) || 0;
  msg.className = ''; msg.textContent = 'Creating...';
  const r = await Net.codeCreate(code, coins, item, max);
  if (r && r.ok) { msg.className = 'ok'; msg.textContent = `Code ${r.code} created with ${(+r.coins || 0).toLocaleString()} keys.` + (r.coins < coins ? ' That is the most one code can hold.' : ' Share it with your players!'); $('acCode').value = ''; loadCodes(); }
  else {
    const E = { code: 'Code must be 3-24 letters, numbers, - or _.', exists: 'That code already exists.', empty: 'Give some keys or an item.', denied: 'Only the admin can create codes.', item: 'Unknown item.' };
    msg.className = 'err'; msg.textContent = E[r && r.error] || 'Could not create code.';
  }
}

// ---------------------------------------------------------------- 3D preview
const pv = {};
function initPreview() {
  pv.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  pv.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  pv.renderer.outputColorSpace = THREE.SRGBColorSpace;
  pv.renderer.toneMapping = THREE.NeutralToneMapping;
  pv.renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
  pv.scene = new THREE.Scene();
  pv.scene.add(new THREE.HemisphereLight(0xeef6ff, 0x404a5a, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 2.4);
  d.position.set(2, 4, 3);
  pv.scene.add(d);
  const rim = new THREE.DirectionalLight(0x88bbff, 1.4);
  rim.position.set(-3, 2, -3);
  pv.scene.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.12, 40), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 }));
  disc.position.y = -0.06; pv.disc = disc;
  pv.scene.add(disc);
  pv.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  pv.camera.position.set(0, 1.55, 6.2);
  pv.camera.lookAt(0, 1.05, 0);
  pv.angle = 0.5;
  try { pv.scene.environment = new THREE.PMREMGenerator(pv.renderer).fromScene(new RoomEnvironment(), 0.04).texture; pv.scene.environmentIntensity = 0; } catch {}
  addEventListener('resize', resizePreview);
}
function resizePreview() {
  const el = pv.renderer.domElement.parentElement;
  if (!el) return;
  const w = Math.max(10, el.clientWidth), h = Math.max(10, el.clientHeight);
  pv.renderer.setSize(w, h, false);
  pv.camera.aspect = w / h;
  pv.camera.updateProjectionMatrix();
}
function rebuildPreview() {
  if (!pv.scene) return;
  if (pv.char) pv.scene.remove(pv.char.root);
  if (pv.gun) { pv.scene.remove(pv.gun); pv.gun = null; }
  if (pv.debris) pv.debris.clear();
  pv.scene.environmentIntensity = 0;
  pv.disc.visible = true;
  if (tab === 'loadout' && !avatarTab()) { pv.char = null; showGun(arsSel && Owned.has(arsSel) ? arsSel : Equip.loadout[0]); return; }
  const item = preview && preview.item;
  const outfit = item && item.startsWith('o_') ? outfitById(item) : outfitById(Equip.outfit);
  const wrap = item && item.startsWith('w_') ? wrapById(item) : wrapById(Equip.wrap);
  const loadout = [...Equip.loadout];
  let slot = 0;
  if (item && WEAPONS[item]) { const it = WEAPON_ITEMS.find((w) => w.id === item); loadout[it.slot] = item; slot = it.slot; }
  else if (item && item.startsWith('ws_')) { const sk = itemById(item), it = WEAPON_ITEMS.find((w) => w.id === sk.weapon); loadout[it.slot] = sk.weapon; slot = it.slot; }
  const av = { ...Equip.avatar };
  const bundle = outfit;
  if (avTry && AV_BY_ID[avTry]) { const it = AV_BY_ID[avTry]; if (canUnmix(it.cat)) av.mix = { ...(av.mix && av.mix.b === Equip.outfit ? av.mix : {}), b: Equip.outfit, [it.cat]: avTry }; else av[it.cat] = avTry; }
  const pa = item && item.startsWith('pa_') ? item : avTry && avTry.startsWith('pa_') ? avTry : Equip.paura;
  pv.disc.material.color.setHex(0x1f2937);
  const c = new Character({ name: 'preview', team: 'A', outfit, paura: playerAura(pa), avatar: resolveAvatar(av, bundle), wrap, wraps: item && item.startsWith('w_') ? {} : Equip.wraps, skins: item && item.startsWith('ws_') ? { [itemById(item).weapon]: item } : item && item.startsWith('w_') ? {} : Equip.skins, charm: charmById(Equip.charm), aura: auraById(item && item.startsWith('au_') ? item : Equip.aura), loadout });
  c.slot = slot;
  if (tab === 'avatar' && (avTry ? /^(an|lg)_/.test(avTry) : avCat === 'anim' || avCat === 'leg')) c.relaxed = true;
  c.showWeapon();
  const em = preview && (preview.emote || (preview.item && preview.item.startsWith('em_') ? preview.item : null));
  if (em) c.emote = { id: em, t: 0 };
  pv.fin = preview && (preview.fin || (preview.item && preview.item.startsWith('fin_') ? preview.item : null)); pv.finT = 0;
  c.root.traverse((o) => { o.castShadow = false; });
  c.pitch = -0.08;
  if (c.av.block) pv.scene.environmentIntensity = 0.95; // black cloth needs light from all sides
  pv.char = c;
  pv.scene.add(c.root);
}
// WEAPONS tab: the weapon itself, big and turning, with its skin, wrap, charm and aura
function showGun(k) {
  const W = WEAPONS[k], turn = new THREE.Group(), body = new THREE.Group(), both = W.dual ? [-1, 1] : [0];
  for (const side of both) {
    const g = makeWeaponMesh(k, { material: wrapMaterial(wrapFor(k, Equip.wraps, Equip.wrap)), dot: true, skin: skinTheme(Equip.skins, k) });
    g.position.x = side * 0.13;
    body.add(g);
  }
  const box = new THREE.Box3().setFromObject(body), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const charm = charmById(Equip.charm), aura = auraById(Equip.aura);
  if (charm && /gun|rocket|melee/.test(W.type)) attachCharm(body.children[0], charm);
  if (aura) for (const g of [...body.children]) attachAura(g, aura);
  body.position.copy(mid).negate();
  const spin = new THREE.Group(); spin.add(body); turn.add(spin);
  const long = Math.hypot(size.x, size.z), tilt = long > size.y * 1.6 ? 0.42 : 0.12; // long guns hang a bit diagonal, so they can be bigger
  turn.rotation.z = tilt;
  turn.userData = { spin, w: long * Math.cos(tilt) + size.y * Math.sin(tilt), h: long * Math.sin(tilt) + size.y * Math.cos(tilt) };
  pv.disc.visible = false;
  if (pv.gunKey !== k) { pv.angle = Math.PI / 2 - 0.45; pv.pop = 0; pv.gunKey = k; }
  pv.gun = turn;
  pv.scene.environmentIntensity = 0.85;
  pv.scene.add(turn);
}
function drawGun(dt) {
  const g = pv.gun, u = g.userData, wide = 3.5 * pv.camera.aspect;
  pv.angle += dt * 0.55;
  pv.pop = Math.min(1, (pv.pop || 0) + dt * 4);
  g.scale.setScalar(Math.min((wide * 0.88) / u.w, 2.5 / u.h) * (0.8 + 0.2 * (1 - (1 - pv.pop) ** 3)));
  g.position.y = 1.08 + Math.sin(pv.angle * 2.4) * 0.04;
  u.spin.rotation.y = pv.angle;
  pv.renderer.render(pv.scene, pv.camera);
}
export function renderPreview(dt) {
  if ((tab !== 'loadout' && tab !== 'shop' && tab !== 'avatar' && tab !== 'play') || !(pv.char || pv.gun)) return;
  if (tab === 'play' && !$('preview0').clientWidth) return; // hidden on small screens
  if (tab === 'avatar' || tab === 'shop' || !$('caseOpen').classList.contains('hidden')) pumpThumbs();
  const el = pv.renderer.domElement;
  if (el.width < 20 || !el.parentElement) resizePreview();
  if (pv.gun) return drawGun(dt);
  pv.angle += dt * 0.5;
  const c = pv.char;
  c.yaw = tab === 'play' ? Math.PI + 0.35 + Math.sin(pv.angle * 1.1) * 0.3 : pv.angle;
  c.vel.set(0, 0, 0);
  c.onGround = true;
  // animation pack preview: walk, run, jump and stand, over and over
  if (c.pack && (avTry ? avTry.startsWith('an_') : avCat === 'anim')) {
    const k = (pv.packT = (pv.packT || 0) + dt) % 7, sp = k < 2.5 ? 4 : k < 4 ? 8 : k < 5.2 ? 6 : 0;
    c.sprinting = k >= 2.5 && k < 4;
    c.vel.set(-Math.sin(c.yaw) * sp, 0, -Math.cos(c.yaw) * sp);
    if (k >= 4 && k < 5.2) { c.onGround = false; c.vel.y = k < 4.6 ? 6 : -7; } else if (k >= 5.2 && k < 5.3) c.landT = 0.6;
  }
  c.animate(dt);
  setAuraRes(el.height);
  // finisher preview: break apart, then come back
  if (pv.fin) {
    if (!pv.debris) pv.debris = new Debris(pv.scene);
    pv.finT += dt;
    if (pv.finT > 0.9 && c.root.visible) { pv.debris.burst(c, new THREE.Vector3(0, 0, 1), pv.fin); c.root.visible = false; }
    if (pv.finT > 3.6) { pv.finT = 0; pv.debris.clear(); c.root.visible = true; }
  } else if (pv.debris && pv.debris.items.length) pv.debris.clear();
  if (pv.debris) pv.debris.update(dt);
  pv.renderer.render(pv.scene, pv.camera);
}

// ---------------------------------------------------------------- avatar shop
const thumbs = {}, thumbQ = [];
const th = {};
function headlessThumb() {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  const bg = g.createRadialGradient(48, 40, 4, 48, 48, 60); bg.addColorStop(0, 'rgba(160,120,255,.35)'); bg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = bg; g.fillRect(0, 0, 96, 96);
  g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.roundRect(34, 10, 28, 26, 6); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#2a2f45'; g.beginPath(); g.roundRect(26, 40, 44, 36, 6); g.fill(); g.fillStyle = '#3a4160'; g.fillRect(14, 42, 11, 30); g.fillRect(71, 42, 11, 30); g.fillStyle = '#1d2133'; g.fillRect(28, 77, 18, 16); g.fillRect(50, 77, 18, 16);
  g.fillStyle = '#c9b8ff'; g.font = '900 9px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('NO HEAD', 48, 26);
  return c;
}
function thumbFor(it) {
  if (it.id === 'h_headless') return headlessThumb();
  if (it.cat === 'skin' || it.cat === 'face' || it.cat === 'eyes' || it.cat === 'eyeGlow') { const c = document.createElement('canvas'); drawFlatThumb(c, it); return c; }
  const img = document.createElement('img');
  if (thumbs[it.id]) img.src = thumbs[it.id];
  else { img.dataset.pending = it.id; if (seen) { img._it = it; seen.observe(img); } else thumbQ.push({ it, img }); }
  return img;
}
const seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver((l) => { for (const e of l) { if (!e.isIntersecting) continue; seen.unobserve(e.target); const it = e.target._it; if (thumbs[it.id]) e.target.src = thumbs[it.id]; else thumbQ.push({ it, img: e.target }); } }, { rootMargin: '160px' }) : null;
// hair and hats on a head, clothes on a body, bags from behind
const CROP = { hair: [1.92, 3.5, 0.5], hat: [2.02, 3.9, 0.5], faceAcc: [1.86, 2.9, 0.42], neck: [1.38, 3.9, 0.35], shirt: [1.16, 4.3, 0.5], pants: [0.42, 3.4, 0.5], shoes: [0.17, 2.5, 0.62], back: [1.3, 5.2, Math.PI - 0.55], leg: [0.42, 3.4, 0.62] };
// a pack is shown by a small person who really does the move
function packPhoto(it) {
  const c = new Character({ name: 'preview', team: 'A', outfit: outfitById('o_default'), avatar: resolveAvatar({ ...AV_DEFAULT, skin: 'sk_2', shirt: 's_plain_indigo', pants: 'p_plain_charcoal', hair: 'hr_buzz_brown', face: 'f_smile', anim: it.id }, null), wraps: {}, skins: {}, loadout: ['fists', 'fists', 'fists', 'fists'] });
  c.setRelaxed(true); c.t = 2.1; c.onGround = true; const still = ['monk', 'aura', 'genie', 'royal', 'tiptoe', 'ballet', 'boots', 'beat', 'samurai', 'levitate', 'stylish'].includes(it.style), sp = still ? 0 : 5, a = -0.75; c.yaw = a; c.vel.set(-Math.sin(a) * sp, 0, -Math.cos(a) * sp); for (let i = 0; i < 46; i++) c.animate(1 / 30);
  c.pos.set(0, 0, 0); c.root.position.set(0, 0, 0); c.root.traverse((o) => { o.castShadow = false; }); const o = th.renderer.getSize(new THREE.Vector2()), fov = th.cam.fov; th.head.visible = th.torso.visible = false; if (th.man) th.man.visible = false; th.scene.add(c.root); th.cam.fov = 24; th.cam.updateProjectionMatrix(); th.renderer.setSize(200, 200, false); th.cam.position.set(0, 1.5, -6.9); th.cam.lookAt(0, 1.22, 0); th.renderer.render(th.scene, th.cam); const u = th.renderer.domElement.toDataURL('image/png'); th.scene.remove(c.root); th.cam.fov = fov; th.cam.updateProjectionMatrix(); th.renderer.setSize(o.x, o.y, false); return u;
}
function wearThumb(it) {
  const f = miniFigure(resolveAvatar({ ...AV_DEFAULT, skin: 'sk_8', shirt: 's_plain_silver', pants: 'p_plain_grey', face: 'f_calm', [it.cat]: it.id }, null)), [y, D, a] = CROP[it.cat], o = th.renderer.getSize(new THREE.Vector2()), worn = [];
  th.head.visible = th.torso.visible = false; th.scene.add(f); const fov = th.cam.fov; th.cam.fov = 24; th.cam.updateProjectionMatrix(); th.renderer.setSize(200, 200, false); th.cam.position.set(Math.sin(a) * D, y + D * 0.13, -Math.cos(a) * D); th.cam.lookAt(0, y, 0); th.renderer.render(th.scene, th.cam); const u = th.renderer.domElement.toDataURL('image/png');
  th.scene.remove(f); th.cam.fov = fov; th.cam.updateProjectionMatrix(); th.renderer.setSize(o.x, o.y, false); for (const k of AV_SLOTS) worn.push(wornIn(k)); forget(it.id, worn); return u;
}
const _td = new THREE.Vector3();
export function pumpThumbs() {
  if (!thumbQ.length) return;
  if (!th.renderer) {
    th.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    th.renderer.setSize(192, 192, false);
    th.renderer.outputColorSpace = THREE.SRGBColorSpace;
    th.renderer.toneMapping = THREE.NeutralToneMapping;
    th.scene = new THREE.Scene();
    th.scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.8));
    const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(1, 2, -2); th.scene.add(d);
    const d2 = new THREE.DirectionalLight(0xffffff, 1.4); d2.position.set(-1, 1, 2); th.scene.add(d2);
    th.head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xf5cd30, roughness: 0.6 }));
    th.torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.4), new THREE.MeshStandardMaterial({ color: 0x8a93a6, roughness: 0.7 }));
    th.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    th.scene.add(th.head, th.torso);
  }
  for (let n = 0; n < 3 && thumbQ.length; n++) {
    const { it, img } = thumbQ.shift();
    if (thumbs[it.id]) { img.src = thumbs[it.id]; continue; }
    if (it.id.startsWith('o_')) { img.src = thumbs[it.id] = bundleThumb(it); continue; }
    if (it.cat === 'paura') { img.src = thumbs[it.id] = auraThumb(it.id); continue; }
    if (it.cat === 'anim') { img.src = thumbs[it.id] = packPhoto(it); break; }
    if (CROP[it.cat]) { img.src = thumbs[it.id] = wearThumb(it); continue; }
    const a = buildAccessory(it.id);
    if (!a) continue;
    th.head.visible = th.torso.visible = false; const holder = a.mesh.parent; th.scene.add(a.mesh);
    if (it.cat === 'faceAcc' || it.cat === 'neck') { const w = it.cat === 'neck' ? th.torso : th.head; w.visible = false; }
    frameObject(th.cam, a.mesh, it.cat === 'back' ? _td.set(0.45, 0.25, 1) : _td.set(0.42, a.slot === 'head' ? 0.34 : 0.2, -1), 1.06);
    th.renderer.render(th.scene, th.cam); img.src = thumbs[it.id] = th.renderer.domElement.toDataURL('image/png'); th.scene.remove(a.mesh); if (holder) holder.add(a.mesh);
  }
}
// a whole bundle on a small standing figure
function bundleThumb(it) {
  const f = miniFigure(resolveAvatar(null, it)), o = th.renderer.getSize(new THREE.Vector2());
  th.head.visible = th.torso.visible = false; th.scene.add(f); f.rotation.y = 0;
  const b = new THREE.Box3().setFromObject(f), y = (b.max.y + Math.min(0, b.min.y)) / 2, h = Math.max(b.max.y - b.min.y, 2.3);
  th.renderer.setSize(220, 220, false); th.cam.position.set(1.5, y + 0.55, -(h * 1.95 + 0.8)); th.cam.lookAt(0, y, 0);
  th.renderer.render(th.scene, th.cam); const u = th.renderer.domElement.toDataURL('image/png');
  th.scene.remove(f); th.renderer.setSize(o.x, o.y, false);
  if (it.look && !(Equip.outfit === it.id)) { const worn = AV_SLOTS.map((k) => wornIn(k)); for (const k of ['shirt', 'pants', 'shoes']) if (it.look[k]) forget(it.look[k], worn); }
  return u;
}
// an aura on a dark figure
function auraThumb(id) {
  if (!th.man) { const g = th.man = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x39445c, roughness: 0.6 }); for (const [w, h, d, x, y] of [[0.8, 0.8, 0.4, 0, 1.2], [0.5, 0.5, 0.5, 0, 1.87], [0.36, 0.8, 0.38, 0.6, 1.2], [0.36, 0.8, 0.38, -0.6, 1.2], [0.38, 0.8, 0.38, 0.2, 0.4], [0.38, 0.8, 0.38, -0.2, 0.4]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, 0); g.add(b); } th.scene.add(g); }
  const a = new PlayerAura(id), o = th.renderer.getSize(new THREE.Vector2());
  for (let i = 0; i < 12; i++) a.update(0.05);
  th.head.visible = th.torso.visible = false; th.man.visible = true; th.man.add(a.root);
  th.renderer.setSize(220, 220, false); setAuraRes(220); th.cam.position.set(0.9, 2.0, -6.9); th.cam.lookAt(0, 1.28, 0);
  th.renderer.render(th.scene, th.cam); const u = th.renderer.domElement.toDataURL('image/png');
  th.man.remove(a.root); th.man.visible = false; th.renderer.setSize(o.x, o.y, false);
  return u;
}
// one tile for each design; its colours are the dots under it
const famKey = (i) => (i.fam ? 'n' + (i.wd || i.tk || i.hk) : i.style && i.color != null && !i.event && !i.solo && !i.top ? 'o' + i.style : 'i' + i.id), famPick = {}, dotCss = (i) => { const h = (c) => '#' + c.toString(16).padStart(6, '0'); return i.c2 ? `linear-gradient(135deg,${h(i.color)} 50%,${h(i.c2)} 50%)` : h(i.color); };
const CAT_NAME = { bundle: 'Bundles', paura: 'Auras', eyes: 'Eye colour', eyeGlow: 'Glowing eyes', faceAcc: 'Glasses and masks', anim: 'Moves', leg: 'Special legs' }, catName = (c) => CAT_NAME[c.key] || c.label.replace(/^[^A-Za-z]+/, '');
function renderAvatar() {
  const cats = $('avCats'), grid = $('avGrid'), top = grid.dataset.cat === avCat + avFilter + avFind ? grid.scrollTop : 0;
  cats.innerHTML = '';
  for (const c of [{ key: 'bundle', label: 'Bundles' }, { key: 'paura', label: 'Auras' }, ...AV_CATS]) {
    const b = document.createElement('button');
    b.textContent = catName(c);
    b.className = c.key === avCat ? 'on' : '';
    b.onclick = () => { avCat = c.key; if (avCat === 'leg' && pv) pv.angle = Math.PI - 0.45; avTry = null; avFilter = 'all'; avFind = ''; renderAvatar(); rebuildPreview(); };
    cats.appendChild(b);
  }
  const wb = wornBundle(), isB = avCat === 'bundle', isA = avCat === 'paura', canNone = isA || ['eyes', 'eyeGlow', 'hair', 'hat', 'faceAcc', 'neck', 'back', 'shoes', 'pet', 'anim', 'leg'].includes(avCat);
  $('avTitle').textContent = isB ? 'Bundles' : isA ? 'Auras' : catName(AV_CATS.find((c) => c.key === avCat));
  $('avBundle').classList.toggle('hidden', !wb);
  if (wb) { $('avBundleName').textContent = wb.name; $('avBundleReset').classList.toggle('hidden', !AV_SLOTS.some((s) => isMixed(s))); }
  // filters and a search box
  let bar = $('avTools'); if (!bar) { bar = document.createElement('div'); bar.id = 'avTools'; $('avTitle').parentElement.appendChild(bar); }
  const F = isB ? [['all', 'All'], ['boy', 'Boys'], ['girl', 'Girls'], ['own', 'Mine']] : [['all', 'All'], ['new', 'New'], ['own', 'Mine']];
  if (bar.dataset.k !== avCat) { bar.dataset.k = avCat; bar.innerHTML = F.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('') + '<input id="avFind" type="search" placeholder="Search" autocomplete="off" spellcheck="false" maxlength="24">'; bar.querySelectorAll('button').forEach((b) => { b.onclick = () => { avFilter = b.dataset.k; renderAvatar(); }; }); const q = $('avFind'); q.oninput = () => { avFind = q.value.trim().toLowerCase(); renderAvatar(); }; q.onkeydown = (e) => e.stopPropagation(); }
  bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === avFilter)); if (!avFind && document.activeElement !== $('avFind')) $('avFind').value = '';
  grid.innerHTML = ''; grid.className = 'av-grid avx-grid'; grid.dataset.cat = avCat + avFilter + avFind; thumbQ.length = 0; if (seen) seen.disconnect();
  const now = isB ? Equip.outfit : isA ? Equip.paura : wornIn(avCat), raw = (isB ? OUTFITS : isA ? PLAYER_AURAS : AV_ITEMS.filter((i) => i.cat === avCat && (i.price < 9999 || i.event || i.top || Owned.has(i.id)))).filter((i) => (avFilter === 'own' ? Owned.has(i.id) : avFilter === 'new' ? i.fresh : avFilter === 'boy' || avFilter === 'girl' ? i.who === avFilter : true) && (!avFind || i.name.toLowerCase().includes(avFind)));
  const fams = new Map(); for (const i of [...raw.filter((i) => i.fresh), ...raw.filter((i) => !i.fresh)]) { const k = isB || isA ? i.id : famKey(i); (fams.get(k) || fams.set(k, []).get(k)).push(i); }
  $('avCount').textContent = fams.size === raw.length ? `${raw.length}` : `${fams.size} designs, ${raw.length} colours`;
  const special = (txt, sub2, on, fn) => { const t = document.createElement('button'); t.className = 'avx avx-none' + (on ? ' on' : ''); t.innerHTML = `<b>${txt}</b>${sub2 ? `<small>${sub2}</small>` : ''}`; t.onclick = () => { fn(); avTry = null; saveEquip(); Sound.play('click', 0.6); renderAvatar(); rebuildPreview(); }; grid.appendChild(t); };
  if (avFilter === 'all' && !avFind) { if (!isB && !isA && wb && canUnmix(avCat)) special('From the bundle', esc(wb.name), !isMixed(avCat), () => unmix(avCat)); if (canNone) special('Nothing', '', now === 'none', () => { if (isA) Equip.paura = 'none'; else wear(avCat, 'none'); }); }
  if (isA && AURAS.some((a) => Owned.has(a.id))) { const n = document.createElement('div'); n.className = 'av-bundle'; n.innerHTML = 'Your gun auras are in Weapons, Aura. <button class="btn small">OPEN</button>'; n.querySelector('button').onclick = () => { arsTab = 'aura'; setTab('loadout'); }; n.style.gridColumn = '1 / -1'; grid.appendChild(n); }
  for (const [k, l] of fams) {
    const it = l.find((i) => i.id === avTry) || l.find((i) => i.id === famPick[k]) || l.find((i) => i.id === now) || l.find((i) => Owned.has(i.id) && i.price > 0) || l[0], own = Owned.has(it.id), on = now === it.id, t = document.createElement('div');
    t.className = 'avx' + (on ? ' on' : '') + (avTry === it.id ? ' try' : '') + (isA ? ' avx-aura' : '') + (isB ? ' avx-b' : '');
    const go = (i) => { famPick[k] = i.id; if (i.event && !Owned.has(i.id)) { Sound.play('empty', 0.5); $('avMsg').className = 'err'; $('avMsg').textContent = 'Win this in the Snow Brawl holiday event!'; return; } clickAvatar(i.id, Owned.has(i.id), avCat, i.price); };
    const b = document.createElement('button'); b.className = 'avx-pic'; b.appendChild(thumbFor(it)); if (it.fresh && !own) b.insertAdjacentHTML('beforeend', '<i class="avx-new">New</i>'); b.onclick = () => go(it); t.appendChild(b);
    const colour = l.length > 1 ? it.col || it.name.split(' ')[0] : '', name = l.length > 1 ? it.fam || it.name.split(' ').slice(1).join(' ') || it.name : it.name;
    t.insertAdjacentHTML('beforeend', `<b class="avx-n" title="${esc(it.name)}">${esc(name)}</b>${colour ? `<small>${esc(colour)}</small>` : it.desc ? `<small>${esc(it.desc)}</small>` : ''}`);
    if (l.length > 1) { const d = document.createElement('div'); d.className = 'avx-dots'; for (const i of l) { const q = document.createElement('button'); q.style.background = dotCss(i); q.title = i.name; q.setAttribute('aria-label', i.name); q.className = (i.id === it.id ? 'on' : '') + (Owned.has(i.id) && i.price > 0 ? ' own' : ''); q.onclick = () => go(i); d.appendChild(q); } t.appendChild(d); }
    t.insertAdjacentHTML('beforeend', `<div class="avx-f">${on ? '<span class="w">Wearing</span>' : own ? '<span class="o">Yours</span>' : it.event ? '<span class="o">Holiday prize</span>' : `<span class="p">${KEY}${fmtPrice(it.price)}</span>`}</div>`);
    grid.appendChild(t);
  }
  legBar();
  if (!fams.size) grid.insertAdjacentHTML('beforeend', '<p class="avx-empty">Nothing here yet.</p>');
  grid.scrollTop = top; updateBuyBar();
}
// the special leg: two colours, any colour. They change on the avatar while you pick
function legBar() {
  let b = $('avLeg'); if (avCat !== 'leg') { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'avLeg'; $('avGrid').before(b); }
  const id = avTry || Equip.avatar.leg, it = AV_BY_ID[id] && AV_BY_ID[id].cat === 'leg' ? AV_BY_ID[id] : LEGS[2], h = (n) => '#' + n.toString(16).padStart(6, '0'), now = { legA: Equip.avatar.legA || h(it.color), legB: Equip.avatar.legB || h(it.c2) };
  b.innerHTML = [['legA', 'First colour'], ['legB', 'Second colour']].map(([k, t]) => `<div class="lg-r"><b>${t}</b><span>${LEG_SWATCH.map((c) => `<button data-k="${k}" data-c="${c}" class="${now[k].toLowerCase() === c ? 'on' : ''}" style="background:${c}" aria-label="${t} ${c}"></button>`).join('')}<label class="lg-c" title="Any colour" style="--c:${now[k]}"><input type="color" data-k="${k}" value="${now[k]}" aria-label="${t}, any colour"></label></span></div>`).join('') + '<button class="lg-x">Swap</button>';
  const set = (k, c, done) => { Equip.avatar[k] = c; saveEquip(); rebuildPreview(); if (done) legBar(); };
  b.querySelectorAll('button[data-c]').forEach((q) => { q.onclick = () => { Sound.play('click', 0.5); set(q.dataset.k, q.dataset.c, true); }; });
  b.querySelectorAll('input').forEach((q) => { q.oninput = () => { q.parentElement.style.setProperty('--c', q.value); set(q.dataset.k, q.value); }; q.onchange = () => legBar(); q.onkeydown = (e) => e.stopPropagation(); });
  b.querySelector('.lg-x').onclick = () => { Equip.avatar.legA = now.legB; Equip.avatar.legB = now.legA; Sound.play('click', 0.5); set('legA', now.legB, true); };
}
addEventListener('ad-prices', () => { try { if (tab === 'avatar') renderAvatar(); else if (tab === 'shop') renderAll(); } catch {} });
// from a player's page: open the avatar page with this thing on
export function tryOn(id) {
  const it = AV_BY_ID[id]; avCat = it ? it.cat : id.startsWith('pa_') ? 'paura' : 'bundle'; avFilter = 'all'; avFind = ''; const own = Owned.has(id); if (own && ((it ? wornIn(it.cat) : id.startsWith('pa_') ? Equip.paura : Equip.outfit) === id)) { avTry = null; renderAvatar(); rebuildPreview(); return; } clickAvatar(id, own, avCat, priceOf(id));
}
function clickAvatar(id, own, cat, price) {
  Sound.unlock();
  $('avMsg').textContent = '';
  if (own) {
    if (cat === 'bundle') wearBundle(id);
    else if (cat === 'paura') Equip.paura = Equip.paura === id ? 'none' : id;
    else {
      wear(cat, wornIn(cat) === id && ['eyes', 'eyeGlow', 'hair', 'hat', 'faceAcc', 'neck', 'back'].includes(cat) ? 'none' : id);
    }
    avTry = null;
    saveEquip();
    Sound.play('click', 0.6);
  } else avTry = id;
  if (cat === 'bundle') preview = own ? null : { item: id }; else preview = null;
  renderAvatar();
  rebuildPreview();
}
function updateBuyBar() {
  const bar = $('avBuy');
  if (!avTry) { bar.classList.add('hidden'); return; }
  const price = priceOf(avTry);
  bar.classList.remove('hidden');
  { const n = inWins(price); $('avBuyName').innerHTML = esc(itemName(avTry)) + (n ? `<small>${n}</small>` : ''); }
  $('avBuyBtn').innerHTML = KEY + fmtPrice(price) + '  BUY';
  $('avBuyBtn').onclick = async () => {
    const id = avTry, msg = $('avMsg');
    if (!Profile.online) { msg.className = 'err'; msg.textContent = 'Shop is offline right now.'; return; }
    if (!Profile.admin && Profile.coins < price) { msg.className = 'err'; msg.textContent = `You need ${price - Profile.coins} more keys 🔑`; Sound.play('empty', 0.6); return; }
    msg.className = ''; msg.textContent = 'Buying...';
    const r = await Net.buy(id);
    if (r && r.ok) {
      setOwned(r.owned);
      const it = AV_BY_ID[id];
      if (it) wear(it.cat, id); else if (id.startsWith('pa_')) Equip.paura = id; else wearBundle(id);
      saveEquip();
      setCoins(r.coins, true);
      Sound.play(it && it.weapon && isRoyal(it) ? 'keyskin' : it && it.weapon && it.p1 >= 100 ? 'reveal' : 'buy', 0.8);
      msg.className = 'ok'; msg.textContent = `Unlocked ${itemName(id)}!`;
      rewardPop('UNLOCKED!', itemName(id), price >= 1000000 ? '#ffd21f' : '#b06bff');
      avTry = null; preview = null;
      renderAll();
      rebuildPreview();
    } else { msg.className = 'err'; msg.textContent = r && r.error === 'coins' ? 'Not enough keys.' : r && r.error === 'item' ? 'This one opens in the shop very soon. Try it on for now!' : 'Could not buy right now.'; }
  };
}

addEventListener('ad-prices', () => { if (tab) try { setTab(tab); } catch {} });
export function initShop() {
  // the tabs always leave room for the key counter, however rich you are
  try { new ResizeObserver(() => { const m = $('menu'), c = $('coinBox'); if (m && c && c.offsetWidth) m.style.setProperty('--coinw', Math.ceil(c.offsetWidth) + 'px'); }).observe($('coinBox')); } catch {}
  try {
    const icons = renderTabIcons();
    document.querySelectorAll('#shopTabs button:not(.rv-x)').forEach((b) => { const src = icons[b.dataset.s || 'more']; const sp = b.querySelector('span'); if (src && sp) sp.innerHTML = `<img src="${src}" alt="">`; });
    // the big menu buttons get a picture too
    document.querySelectorAll('#tabbar button').forEach((b) => { const k = b.id === 'plazaBack' ? 'plaza' : b.id === 'hubBtn' ? 'games' : b.id === 'gearBtn' ? 'gear' : b.dataset.tab, src = icons['n_' + k]; if (src && !b.querySelector('.ti')) b.insertAdjacentHTML('afterbegin', `<img class="ti" src="${src}" alt="">`); });
  } catch {}
  $('avBundleReset').onclick = () => { unmix(); saveEquip(); Sound.play('click', 0.6); renderAvatar(); rebuildPreview(); };
  $('avBundleOff').onclick = () => { unmix(); Equip.outfit = 'o_default'; saveEquip(); renderAvatar(); rebuildPreview(); };
  initPreview();
  document.querySelectorAll('#tabbar button[data-tab]').forEach((b) => (b.onclick = () => { Sound.unlock(); Sound.play('click', 0.6); setTab(b.dataset.tab); }));
  document.querySelectorAll('#shopTabs button[data-s]').forEach((b) => (b.onclick = () => setShopTab(b.dataset.s)));
  $('shopClose').onclick = () => setTab('play');
  $('shopMore').onclick = () => { const on = !$('shopTabs').classList.contains('more'); $('shopTabs').classList.toggle('more', on); $('shopMore').lastChild.textContent = on ? '← Back' : 'More →'; setShopTab(on ? 'weapons' : 'home'); };
  $('codeBtn').onclick = redeem;
  $('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') redeem(); });
  $('acCreate').onclick = createCode;
  const sel = $('acItem');
  sel.innerHTML = '<option value="">None</option>' + [...WEAPON_ITEMS, ...OUTFITS, ...WRAPS, ...AV_ITEMS].filter((i) => i.price > 0).map((i) => `<option value="${i.id}">${esc(itemName(i.id))} (${i.price})</option>`).join('');
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-pid]'); if (el && +el.dataset.pid > 0) { e.stopPropagation(); showPlayerCard(+el.dataset.pid); } });
  setInterval(() => { if (Profile.online) checkGifts(); }, 30000);
  renderAll();
  if ($('preview0')) setTab('play'); // your character stands in the lobby
}
export { priceOf };

// ---------------------------------------------------------------- gifting: spend your own keys on an item for a friend
let giftTo = null, giftOwned = null, giftCat = 'weapons', giftArm = null;
const GIFT_CATS = [['weapons', 'Weapons'], ['skins', 'Skins'], ['wraps', 'Wraps'], ['outfits', 'Bundles'], ['avatar', 'Avatar'], ['emotes', 'Emotes'], ['finishers', 'Finishers'], ['auras', 'Gun Auras']];
function giftPool(cat) {
  const src = { weapons: WEAPON_ITEMS, skins: SKINS, wraps: WRAPS, outfits: OUTFITS, avatar: AV_ITEMS, emotes: EMOTES, finishers: FINISHERS, auras: [...PLAYER_AURAS, ...AURAS] }[cat] || [];
  const seen = new Set();
  // the very expensive things (Headless, Hell Nemesis, the AD avatar ...) show up when you can pay for them
  const dear = (x) => x.price >= 1e6 && !x.bundleOnly && (Profile.admin || Profile.coins >= x.price);
  return src.filter((x) => x.price > 0 && (x.price < 9999 || dear(x)) && !seen.has(x.id) && seen.add(x.id) && !giftOwned.has(x.id)).sort((a, b) => (a.price < 9999) - (b.price < 9999) || (b.price >= 1e6 ? b.price - a.price : a.price - b.price));
}
export function openGift(f) { if (f) { giftTo = { id: f.id, name: f.name }; giftOwned = null; } setTab('gift'); }
function giftMsg(t, cls) { const m = $('giftMsg'); m.className = cls || ''; m.innerHTML = t; }
async function renderGift() {
  const pick = $('giftFriends'), grid = $('giftGrid'), cats = $('giftCats');
  if (!Profile.online) { pick.innerHTML = ''; cats.innerHTML = ''; grid.innerHTML = '<div class="muted">Gifting is offline right now.</div>'; return; }
  const r = await Net.friends(), fr = r && r.ok ? r.rows.filter((f) => f.state === 'friends') : [];
  pick.innerHTML = '';
  if (!fr.length) { cats.innerHTML = ''; grid.innerHTML = '<div class="gift-empty">🎁<b>Add a friend first</b><span>Find players in the FRIENDS tab, then come back to send them gifts.</span></div>'; return; }
  if (!giftTo || !fr.some((f) => f.id === giftTo.id)) { giftTo = { id: fr[0].id, name: fr[0].name }; giftOwned = null; }
  for (const f of fr) {
    const b = document.createElement('button');
    b.className = 'gift-fr' + (f.id === giftTo.id ? ' on' : '');
    b.innerHTML = `<i class="pav" style="--pc:${avColor(f.id)}">${esc((f.name || '?')[0].toUpperCase())}</i><span>${esc(f.name)}</span><i class="dot ${f.online ? 'on' : ''}"></i>`;
    b.onclick = () => { Sound.play('click', 0.6); giftTo = { id: f.id, name: f.name }; giftOwned = null; giftArm = null; renderGift(); };
    pick.appendChild(b);
  }
  cats.innerHTML = GIFT_CATS.map(([k, n]) => `<button data-g="${k}" class="${k === giftCat ? 'on' : ''}">${n}</button>`).join('');
  cats.querySelectorAll('button').forEach((b) => (b.onclick = () => { Sound.play('click', 0.6); giftCat = b.dataset.g; giftArm = null; renderGift(); }));
  if (!giftOwned) {
    grid.innerHTML = '<div class="muted">Loading...</div>';
    const o = await Net.friendOwned(giftTo.id);
    if (!o || !o.ok) { grid.innerHTML = '<div class="muted">Could not load their items. Try again.</div>'; return; }
    giftOwned = new Set(o.owned || []);
  }
  const list = giftPool(giftCat);
  grid.innerHTML = '';
  grid.className = 'shop-grid rv-grid';
  section(grid, `🎁 GIFT TO ${esc(giftTo.name.toUpperCase())}`, `${list.length} item${list.length === 1 ? '' : 's'} they don't have`);
  if (!list.length) { const d = document.createElement('div'); d.className = 'gift-empty'; d.innerHTML = `✅<b>${esc(giftTo.name)} has everything here!</b><span>Try another category.</span>`; grid.appendChild(d); return; }
  { const small = list.filter((x) => x.price < 9999); if (small.length) giftAllButton(grid, small); } // GIFT ALL never sends the very expensive things
  for (const it of list) {
    const [rname, rcls] = rarity(it.price), c = document.createElement('div');
    c.className = `rv-card ${rcls}`;
    c.innerHTML = `<div class="rv-nm">${esc(itemName(it.id))}</div><div class="rv-vis"></div><div class="rv-sub">${esc(rname)}</div><button class="rv-price gift-btn">🎁 ${KEY}${fmtPrice(it.price)}</button>`;
    c.querySelector('.rv-vis').appendChild(itemVisual(it));
    const btn = c.querySelector('.gift-btn');
    btn.onclick = async (e) => {
      e.stopPropagation();
      if (!Profile.admin && Profile.coins < it.price) { giftMsg(`You need ${it.price - Profile.coins} more keys 🔑`, 'err'); Sound.play('empty', 0.6); return; }
      if (giftArm !== it.id) { giftArm = it.id; grid.querySelectorAll('.gift-btn.arm').forEach((x) => { x.classList.remove('arm'); x.innerHTML = x.dataset.t; }); btn.dataset.t = btn.innerHTML; btn.classList.add('arm'); btn.textContent = 'TAP TO SEND'; return; }
      btn.disabled = true; btn.textContent = 'SENDING...';
      const x = await Net.gift(giftTo.id, it.id);
      giftArm = null;
      if (x && x.ok) {
        setCoins(x.coins, true); Sound.play('buy', 0.7);
        giftOwned.add(it.id);
        giftMsg(`🎁 Sent <b>${esc(itemName(it.id))}</b> to ${esc(giftTo.name)}!`, 'ok');
        c.classList.add('gone'); setTimeout(() => renderGift(), 350);
      } else {
        btn.disabled = false; btn.innerHTML = btn.dataset.t;
        giftMsg({ coins: 'Not enough keys.', owned: 'They already own it.', friend: 'You can only gift friends.', banned: 'You are banned right now.' }[x && x.error] || 'Could not send right now.', 'err');
        if (x && x.error === 'owned') { giftOwned.add(it.id); renderGift(); }
      }
    };
    grid.appendChild(c);
  }
}
// one button that sends everything in this tab that your friend does not have yet
let giftRun = null;
function giftAllButton(grid, list) {
  const sum = list.reduce((a, x) => a + x.price, 0), name = GIFT_CATS.find(([k]) => k === giftCat)[1].toUpperCase(), can = Profile.admin || Profile.coins >= sum, b = document.createElement('button');
  b.className = 'gift-all' + (can ? '' : ' no'); const base = `🎁 GIFT ALL ${name} <small>${list.length} items · ${KEY}${fmtPrice(sum)}</small>`; b.innerHTML = base; let armed = 0;
  b.onclick = async () => {
    if (giftRun) { giftRun.stop = true; b.textContent = 'STOPPING...'; return; }
    if (!can) { giftMsg(`You need ${fmtPrice(sum - Profile.coins)} more keys 🔑 to gift everything here.`, 'err'); Sound.play('empty', 0.6); return; }
    if (performance.now() - armed > 4000) { armed = performance.now(); b.classList.add('arm'); b.innerHTML = `TAP AGAIN TO SEND ALL ${list.length} TO ${esc(giftTo.name.toUpperCase())} <small>${KEY}${fmtPrice(sum)}</small>`; setTimeout(() => { if (!giftRun && b.isConnected && performance.now() - armed > 3900) { b.classList.remove('arm'); b.innerHTML = base; } }, 4000); return; }
    const run = (giftRun = { stop: false }), to = { ...giftTo }; let n = 0, err = ''; grid.classList.add('sending');
    for (const it of list) {
      if (run.stop) break;
      b.innerHTML = `SENDING ${n + 1} / ${list.length} <small>tap to stop</small>`;
      let x = await Net.gift(to.id, it.id); if (!x || (!x.ok && x.error === 'offline')) { await new Promise((r) => setTimeout(r, 900)); x = await Net.gift(to.id, it.id); }
      if (x && x.ok) { n++; giftOwned && giftOwned.add(it.id); setCoins(x.coins, true); } else if (x && x.error === 'owned') { giftOwned && giftOwned.add(it.id); } else { err = { coins: 'You ran out of keys.', friend: 'You can only gift friends.', banned: 'You are banned right now.' }[x && x.error] || 'The connection stopped.'; break; }
    }
    giftRun = null; grid.classList.remove('sending'); Sound.play(n ? 'buy' : 'empty', 0.8); giftMsg(`🎁 Sent <b>${n} item${n === 1 ? '' : 's'}</b> to ${esc(to.name)}!${err ? ' ' + err : ''}`, err ? 'err' : 'ok'); renderGift();
  };
  grid.appendChild(b);
}
// a gift a friend sent you: show it, then load your new items
let giftQueue = [];
async function checkGifts() {
  const r = await Net.giftsNew();
  if (!r || !r.ok || !r.rows || !r.rows.length) return;
  // many gifts at once (a friend used Gift all): one message instead of a hundred
  const by = {}; for (const g of r.rows) (by[g.from] ||= []).push(g); for (const f in by) { const l = by[f]; if (l.length > 4) giftQueue.push({ ...l[l.length - 1], many: l.length }); else giftQueue.push(...l); }
  const p = await Net.profile();
  if (p && p.ok) { setOwned(p.owned); renderAll(); }
  showGiftToast();
}
// where a gifted item lives, so the player can find it
function giftWhere(id) {
  if (id.startsWith('au_')) return ['WEAPONS → AURA (glows on your guns)', () => { arsTab = 'aura'; setTab('loadout'); }];
  if (id.startsWith('pa_')) return ['AVATAR → 🌌 Auras', () => { avCat = 'paura'; setTab('avatar'); }];
  if (id.startsWith('fin_')) return ['WEAPONS → FINISHER', () => { arsTab = 'finisher'; setTab('loadout'); }];
  if (id.startsWith('ws_') || id.startsWith('w_')) return ['WEAPONS → pick the gun → SKINS', () => setTab('loadout')];
  if (id.startsWith('em_')) return ['WEAPONS → EMOTES', () => setTab('loadout')];
  if (WEAPON_ITEMS.some((w) => w.id === id)) return ['WEAPONS (your loadout)', () => setTab('loadout')];
  return ['AVATAR', () => setTab('avatar')];
}
function showGiftToast() {
  let el = $('giftToast');
  if (!el) { el = document.createElement('div'); el.id = 'giftToast'; el.className = 'overlay hidden'; document.body.appendChild(el); }
  if (!giftQueue.length) { el.classList.add('hidden'); return; }
  const g = giftQueue.shift(), it = itemById(g.item) || { id: g.item, price: 1 };
  el.innerHTML = `<div class="gift-pop"><div class="gift-box">🎁</div><small>YOU GOT A GIFT!</small><b>${esc(g.from)}</b><span>sent you</span><div class="gift-item ${rarity(it.price)[1]}"></div><em>${g.many ? `${g.many} ITEMS!` : esc(itemName(it.id))}</em>${g.msg ? `<p class="gift-note">“${esc(g.msg)}”<br><small>from ${esc(g.from)}</small></p>` : ''}<div class="gift-where">Find it in <b>${esc(giftWhere(it.id)[0])}</b></div><div class="row gap2"><button class="btn" id="giftGo">SHOW ME</button><button class="btn play-btn" id="giftOk">THANKS!</button></div></div>`;
  el.querySelector('.gift-item').appendChild(itemVisual(it));
  el.classList.remove('hidden');
  Sound.play('buy', 0.8);
  $('giftOk').onclick = () => { Sound.play('click', 0.6); showGiftToast(); };
  $('giftGo').onclick = () => { Sound.play('click', 0.6); giftQueue.length = 0; el.classList.add('hidden'); giftWhere(it.id)[1](); };
}

// ---------------------------------------------------------------- player profile card: click any name
const avColor = (id) => ['#e8483f', '#2f7df6', '#2fbf5b', '#ffb21f', '#a35cff', '#ff7ab6', '#18c3c9', '#ff8a2a'][Math.abs(id) % 8];
// keep my look on the server, so others see my avatar on my profile
let lookT = 0;
function lookSync() { clearTimeout(lookT); lookT = setTimeout(() => { if (Net.me) Net.lookSet({ av: Equip.avatar, outfit: Equip.outfit, paura: Equip.paura }); }, 1500); }
addEventListener('rv-equip', lookSync); addEventListener('rv-profile', lookSync);
export async function showPlayerCard(id) {
  if (document.body.classList.contains('hubview') || ($('hub') && !$('hub').classList.contains('hidden'))) { dispatchEvent(new CustomEvent('ad-player', { detail: id })); return; }
  let el = $('pcard');
  if (!el) { el = document.createElement('div'); el.id = 'pcard'; el.className = 'overlay hidden'; document.body.appendChild(el); el.onclick = (e) => { if (e.target === el) el.classList.add('hidden'); }; }
  el.innerHTML = '<div class="pc-box"><div class="muted">Loading...</div></div>';
  el.classList.remove('hidden');
  Sound.play('click', 0.6);
  const p = await Net.playerCard(id);
  if (!p || !p.ok) { el.innerHTML = '<div class="pc-box"><div class="muted">Could not load this player.</div><button class="btn" id="pcClose">CLOSE</button></div>'; $('pcClose').onclick = () => el.classList.add('hidden'); return; }
  const ri = rankInfo(p.rp, p.rank), joined = p.joined ? new Date(p.joined).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '?';
  const kd = p.deaths ? (p.kills / p.deaths).toFixed(2) : p.kills.toFixed(2);
  const stat = (v, l) => `<div class="pc-st"><b>${v}</b><small>${l}</small></div>`;
  el.innerHTML = `<div class="pc-box">
    <button class="pc-x" id="pcClose">✖</button>
    <div class="pc-top"><i class="pav big" style="--pc:${avColor(p.id)}">${esc((p.name || '?')[0].toUpperCase())}</i>
      <div class="pc-who"><b>${nameHTML(p.name)}</b>${p.clan ? `<span class="clan-tag">[${esc(p.clan)}]</span>` : ''}<span class="pc-on ${p.online ? 'on' : ''}"><i class="dot ${p.online ? 'on' : ''}"></i>${p.online ? 'Online' : 'Offline'}</span><small>📅 Joined ${joined}</small></div></div>
    <div class="pc-lv">${lvlStar(p.level, false)}<div><b>LEVEL ${p.level}</b><small>${p.xp.toLocaleString()} XP</small></div><div class="pc-rk">${rankBadge(ri, 40)}<div><b style="color:${ri.color}">${ri.name.toUpperCase()}</b><small>${p.rp} ELO</small></div></div></div>
    <div class="pc-grid">${stat(p.wins, '🏆 Wins')}${stat(p.kills, '💀 Eliminations')}${stat(kd, '🎯 K/D')}${stat(p.matches, '🎮 Matches')}${stat(p.best_streak, '🔥 Best streak')}${stat(p.items, '🎒 Items')}</div>
    <div class="pc-acts">${p.me ? '<span class="muted">This is you!</span>' : p.friend ? '<button class="btn play-btn" id="pcGift">🎁 SEND A GIFT</button>' : '<button class="btn play-btn" id="pcAdd">➕ ADD FRIEND</button>'}</div>
  </div>`;
  $('pcClose').onclick = () => el.classList.add('hidden');
  // their avatar, as they look in the game
  const showLook = (look) => { const u = look && charmThumb(look), pav = el.querySelector('.pav.big'); if (u && pav) { const im = document.createElement('img'); im.className = 'pc-avimg'; im.src = u; im.alt = ''; pav.replaceWith(im); } };
  if (p.me) showLook({ av: Equip.avatar, outfit: Equip.outfit }); else Net.card(p.id).then((c) => { if (c && c.ok && c.look && $('pcard') && !$('pcard').classList.contains('hidden')) showLook(c.look); });
  if ($('pcGift')) $('pcGift').onclick = () => { el.classList.add('hidden'); openGift({ id: p.id, name: p.name }); };
  if ($('pcAdd')) $('pcAdd').onclick = async () => { const b = $('pcAdd'); b.disabled = true; const x = await Net.friendAdd(p.id); b.textContent = x && x.ok ? (x.state === 'friends' ? '✓ FRIENDS' : '✓ REQUEST SENT') : 'ERROR'; Sound.play('click', 0.6); };
}

