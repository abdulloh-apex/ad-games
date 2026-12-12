import * as THREE from 'three';
import { Net } from './net.js';
import { VBADGE } from './badge.js';
import { Sound } from './audio.js';
import { WEAPONS, drawIcon, wrapSwatch } from './weapons.js';
import { Character } from './character.js';
import { AV_ITEMS, AV_CATS, AV_BY_ID, buildAccessory, drawFlatThumb, resolveAvatar } from './avatar.js';
import { SLOTS, WEAPON_ITEMS, OUTFITS, WRAPS, Equip, Owned, saveEquip, setOwned, outfitById, wrapById, priceOf } from './catalog.js';

const $ = (id) => document.getElementById(id);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const Profile = { coins: 0, admin: false, online: false };
let tab = 'play', shopTab = 'weapons';
let preview = null; // { item } what the preview character shows
const itemName = (id) => (WEAPONS[id] ? WEAPONS[id].name : (OUTFITS.find((o) => o.id === id) || WRAPS.find((o) => o.id === id) || AV_BY_ID[id] || { name: id }).name);
let avCat = 'hat', avTry = null, onFriends = null;
export function onFriendsTab(f) { onFriends = f; }

export function setCoins(n, bump = false) {
  Profile.coins = n;
  $('coinNum').textContent = !Profile.online ? '—' : Profile.admin ? '∞' : n.toLocaleString();
  if (bump) { const b = $('coinBox'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}

export async function refreshProfile() {
  const r = await Net.profile();
  if (r && r.ok) {
    Profile.online = true;
    Profile.admin = !!r.admin;
    Profile.verified = !!r.verified;
    if (r.name && Net.me && r.name !== Net.me.name) { Net.me.name = r.name; Net.save(); if (document.activeElement !== $('nameInput')) $('nameInput').value = r.name; }
    setOwned(r.owned);
    saveEquip();
    setCoins(r.coins);
  } else {
    Profile.online = false;
    setCoins(0);
  }
  $('adminPanel').classList.toggle('hidden', !Profile.admin);
  $('ownerBadge').classList.toggle('hidden', !Profile.admin);
  $('nameBadge').innerHTML = Profile.verified || Profile.admin ? VBADGE : '';
  setCoins(Profile.coins);
  renderAll();
  if (Profile.admin) loadCodes();
}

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
  document.querySelectorAll('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  for (const id of ['play', 'loadout', 'avatar', 'shop', 'friends', 'codes']) $('tab-' + id).classList.toggle('hidden', id !== t);
  if (t === 'avatar') { avTry = null; renderAvatar(); }
  if (t === 'friends' && onFriends) onFriends();
  if (t === 'loadout' || t === 'shop' || t === 'avatar') {
    const host = $(t === 'loadout' ? 'preview' : t === 'shop' ? 'preview2' : 'preview3');
    host.appendChild(pv.renderer.domElement);
    preview = null;
    rebuildPreview();
    resizePreview();
  }
}

// ---------------------------------------------------------------- loadout
function renderLoadout() {
  const box = $('loadoutSlots');
  box.innerHTML = '';
  SLOTS.forEach((label, s) => {
    const col = document.createElement('div');
    col.className = 'lo-col';
    col.innerHTML = `<h4>${label}</h4>`;
    for (const it of WEAPON_ITEMS.filter((w) => w.slot === s)) {
      const own = Owned.has(it.id), on = Equip.loadout[s] === it.id;
      const b = document.createElement('button');
      b.className = 'wcard' + (on ? ' on' : '') + (own ? '' : ' locked');
      b.innerHTML = `<canvas></canvas><span class="nm">${WEAPONS[it.id].name}</span>${own ? '' : `<span class="pr">${it.price}</span>`}`;
      drawIcon(b.querySelector('canvas'), it.id);
      b.onclick = () => {
        Sound.unlock();
        if (!own) { setTab('shop'); setShopTab('weapons'); preview = { item: it.id }; rebuildPreview(); return; }
        Equip.loadout[s] = it.id;
        saveEquip();
        Sound.play('click', 0.6);
        preview = { item: it.id };
        renderLoadout();
        rebuildPreview();
      };
      col.appendChild(b);
    }
    box.appendChild(col);
  });
  const chips = (el, list, key) => {
    el.innerHTML = '';
    for (const o of list) {
      const own = Owned.has(o.id);
      const b = document.createElement('button');
      b.className = 'chip' + (Equip[key] === o.id ? ' on' : '') + (own ? '' : ' locked');
      const sw = key === 'outfit' ? `linear-gradient(135deg,${hex(o.skin)} 0 33%,${hex(o.shirt)} 33% 66%,${hex(o.pants)} 66%)` : wrapSwatch(o);
      b.innerHTML = `<span class="sw" style="background:${sw}"></span>${o.name}${own ? '' : ' · ' + o.price}`;
      b.onclick = () => {
        if (!own) { setTab('shop'); setShopTab(key === 'outfit' ? 'outfits' : 'wraps'); return; }
        Equip[key] = o.id;
        saveEquip();
        Sound.play('click', 0.6);
        renderLoadout();
        rebuildPreview();
      };
      el.appendChild(b);
    }
  };
  chips($('outfitList'), OUTFITS, 'outfit');
  chips($('wrapList'), WRAPS, 'wrap');
  const o = outfitById(Equip.outfit), w = wrapById(Equip.wrap);
  $('previewName').textContent = `${o.name} · ${w.name} wrap`;
}

// ---------------------------------------------------------------- shop
function setShopTab(s) {
  shopTab = s;
  document.querySelectorAll('#shopTabs button').forEach((b) => b.classList.toggle('on', b.dataset.s === s));
  renderShop();
}
function renderShop() {
  const grid = $('shopGrid');
  grid.innerHTML = '';
  const list = shopTab === 'weapons' ? WEAPON_ITEMS.filter((w) => w.price > 0) : shopTab === 'outfits' ? OUTFITS.filter((o) => o.price > 0) : WRAPS.filter((o) => o.price > 0);
  for (const it of list) {
    const own = Owned.has(it.id), poor = !Profile.admin && Profile.coins < it.price;
    const c = document.createElement('div');
    c.className = 'scard';
    let vis;
    if (shopTab === 'weapons') vis = '<canvas></canvas>';
    else if (shopTab === 'outfits') vis = `<div class="sw3"><span style="background:${hex(it.skin)}"></span><span style="background:${hex(it.shirt)}"></span><span style="background:${hex(it.pants)}"></span></div>`;
    else vis = `<div class="sw3"><span style="background:${wrapSwatch(it)};width:60px;border-radius:8px"></span></div>`;
    const desc = shopTab === 'weapons' ? `${SLOTS[it.slot]} · ${WEAPONS[it.id].desc}` : shopTab === 'outfits' ? 'Character outfit' : it.pattern ? 'Patterned skin for all your weapons' : 'Color wrap for all your weapons';
    c.innerHTML = `${vis}<div class="nm">${esc(itemName(it.id))}</div><div class="ds">${desc}</div><button class="bt ${own ? 'own' : poor ? 'poor' : ''}">${own ? 'OWNED' : '● ' + it.price}</button>`;
    if (shopTab === 'weapons') drawIcon(c.querySelector('canvas'), it.id, 130, 64);
    c.onclick = () => { preview = { item: it.id }; rebuildPreview(); };
    c.querySelector('.bt').onclick = async (e) => {
      e.stopPropagation();
      preview = { item: it.id };
      rebuildPreview();
      if (own) return;
      const msg = $('shopMsg');
      if (!Profile.online) { msg.className = 'err'; msg.textContent = 'Shop is offline right now.'; return; }
      if (poor) { msg.className = 'err'; msg.textContent = `You need ${it.price - Profile.coins} more coins.`; Sound.play('empty', 0.6); return; }
      msg.className = ''; msg.textContent = 'Buying...';
      const r = await Net.buy(it.id);
      if (r && r.ok) {
        setOwned(r.owned);
        if (shopTab === 'weapons') Equip.loadout[it.slot] = it.id;
        else if (shopTab === 'outfits') Equip.outfit = it.id;
        else Equip.wrap = it.id;
        saveEquip();
        setCoins(r.coins, true);
        Sound.play('buy', 0.7);
        msg.className = 'ok'; msg.textContent = `Unlocked ${itemName(it.id)}! It's equipped.`;
        renderAll();
      } else {
        msg.className = 'err';
        msg.textContent = r && r.error === 'coins' ? 'Not enough coins.' : r && r.error === 'owned' ? 'You already own this.' : 'Could not buy right now.';
      }
    };
    grid.appendChild(c);
  }
}

// ---------------------------------------------------------------- codes + admin
async function redeem() {
  const v = $('codeInput').value.trim();
  const msg = $('codeMsg');
  if (!v) return;
  msg.className = ''; msg.textContent = 'Checking...';
  const r = await Net.redeem(v);
  if (r && r.ok && r.admin) {
    msg.className = 'ok'; msg.textContent = '👑 Confirmed: you are the OWNER on this device. Everything is unlocked and your coins are infinite.';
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
    if (r.coins_added) parts.push(`${r.coins_added} coins`);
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
    const reward = [c.coins ? c.coins + ' coins' : '', c.item ? itemName(c.item) : ''].filter(Boolean).join(' + ');
    row.innerHTML = `<span class="c">${esc(c.code)}</span><span>${esc(reward)}</span><span class="muted">${c.uses}/${c.max_uses || '∞'}</span><button>DELETE</button>`;
    row.querySelector('button').onclick = async () => { await Net.codeDelete(c.code); loadCodes(); };
    list.appendChild(row);
  }
}
async function createCode() {
  const msg = $('acMsg');
  const code = $('acCode').value.trim().toUpperCase();
  const coins = parseInt($('acCoins').value || '0', 10) || 0;
  const item = $('acItem').value;
  const max = parseInt($('acMax').value || '0', 10) || 0;
  msg.className = ''; msg.textContent = 'Creating...';
  const r = await Net.codeCreate(code, coins, item, max);
  if (r && r.ok) { msg.className = 'ok'; msg.textContent = `Code ${r.code} created. Share it with your players!`; $('acCode').value = ''; loadCodes(); }
  else {
    const E = { code: 'Code must be 3-24 letters, numbers, - or _.', exists: 'That code already exists.', empty: 'Give some coins or an item.', denied: 'Only the admin can create codes.', item: 'Unknown item.' };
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
  disc.position.y = -0.06;
  pv.scene.add(disc);
  pv.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  pv.camera.position.set(0, 1.55, 6.2);
  pv.camera.lookAt(0, 1.05, 0);
  pv.angle = 0.5;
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
  const item = preview && preview.item;
  const outfit = item && item.startsWith('o_') ? outfitById(item) : outfitById(Equip.outfit);
  const wrap = item && item.startsWith('w_') ? wrapById(item) : wrapById(Equip.wrap);
  const loadout = [...Equip.loadout];
  let slot = 0;
  if (item && WEAPONS[item]) { const it = WEAPON_ITEMS.find((w) => w.id === item); loadout[it.slot] = item; slot = it.slot; }
  const av = { ...Equip.avatar };
  let bundle = outfit;
  if (avTry) { const it = AV_BY_ID[avTry]; av[it.cat] = avTry; if (it.cat === 'shirt' || it.cat === 'pants' || it.cat === 'skin') bundle = null; }
  const c = new Character({ name: 'preview', team: 'A', outfit, avatar: resolveAvatar(av, bundle), wrap, loadout });
  c.slot = slot;
  c.showWeapon();
  c.root.traverse((o) => { o.castShadow = false; });
  c.pitch = -0.08;
  pv.char = c;
  pv.scene.add(c.root);
}
export function renderPreview(dt) {
  if ((tab !== 'loadout' && tab !== 'shop' && tab !== 'avatar') || !pv.char) return;
  if (tab === 'avatar') pumpThumbs();
  const el = pv.renderer.domElement;
  if (el.width < 20 || !el.parentElement) resizePreview();
  pv.angle += dt * 0.5;
  const c = pv.char;
  c.yaw = pv.angle;
  c.vel.set(0, 0, 0);
  c.onGround = true;
  c.animate(dt);
  pv.renderer.render(pv.scene, pv.camera);
}

// ---------------------------------------------------------------- avatar shop
const thumbs = {}, thumbQ = [];
const th = {};
function thumbFor(it) {
  if (it.cat === 'skin' || it.cat === 'face' || it.cat === 'shirt' || it.cat === 'pants') { const c = document.createElement('canvas'); drawFlatThumb(c, it); return c; }
  const img = document.createElement('img');
  if (thumbs[it.id]) img.src = thumbs[it.id];
  else { img.dataset.pending = it.id; thumbQ.push({ it, img }); }
  return img;
}
function pumpThumbs() {
  if (!thumbQ.length) return;
  if (!th.renderer) {
    th.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    th.renderer.setSize(160, 160, false);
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
    const a = buildAccessory(it.id);
    if (!a) continue;
    const head = a.slot === 'head';
    th.head.visible = head; th.torso.visible = !head;
    (head ? th.head : th.torso).add(a.mesh);
    if (head) { th.cam.position.set(1.0, 0.75, -1.9); th.cam.lookAt(0, 0.18, 0); }
    else if (it.cat === 'back') { th.cam.position.set(1.4, 0.9, 3.2); th.cam.lookAt(0, 0.05, 0.1); }
    else { th.cam.position.set(0.8, 0.8, -2.4); th.cam.lookAt(0, 0.25, 0); }
    th.renderer.render(th.scene, th.cam);
    thumbs[it.id] = th.renderer.domElement.toDataURL('image/png');
    img.src = thumbs[it.id];
    (head ? th.head : th.torso).remove(a.mesh);
  }
}
function renderAvatar() {
  const cats = $('avCats');
  cats.innerHTML = '';
  for (const c of [{ key: 'bundle', label: 'Bundles' }, ...AV_CATS]) {
    const b = document.createElement('button');
    b.textContent = c.label;
    b.className = c.key === avCat ? 'on' : '';
    b.onclick = () => { avCat = c.key; avTry = null; renderAvatar(); rebuildPreview(); };
    cats.appendChild(b);
  }
  const label = avCat === 'bundle' ? 'BUNDLES' : AV_CATS.find((c) => c.key === avCat).label.toUpperCase();
  $('avTitle').textContent = label;
  $('avBundle').classList.toggle('hidden', !(Equip.outfit && Equip.outfit !== 'o_default'));
  const grid = $('avGrid');
  grid.innerHTML = '';
  thumbQ.length = 0;
  if (avCat === 'bundle') {
    $('avCount').textContent = OUTFITS.length + ' items';
    for (const o of OUTFITS) {
      const t = document.createElement('button');
      const own = Owned.has(o.id);
      t.className = 'av-tile' + (Equip.outfit === o.id ? ' on' : '') + (avTry === o.id ? ' try' : '');
      t.innerHTML = `<canvas></canvas><span class="nm">${esc(o.name)}</span>${own ? '<span class="own">OWNED</span>' : `<span class="pr">● ${o.price}</span>`}`;
      const g = t.querySelector('canvas').getContext('2d'); t.querySelector('canvas').width = t.querySelector('canvas').height = 96;
      [[o.skin, 14, 10, 68, 24], [o.shirt, 14, 34, 68, 30], [o.pants, 14, 64, 68, 24]].forEach(([c, x, y, w, h]) => { g.fillStyle = hex(c); g.fillRect(x, y, w, h); });
      t.onclick = () => clickAvatar(o.id, own, 'bundle', o.price);
      grid.appendChild(t);
    }
    updateBuyBar();
    return;
  }
  const list = AV_ITEMS.filter((i) => i.cat === avCat);
  $('avCount').textContent = list.length + ' items';
  if (['hair', 'hat', 'faceAcc', 'neck', 'back'].includes(avCat)) {
    const t = document.createElement('button');
    t.className = 'av-tile none' + (Equip.avatar[avCat] === 'none' ? ' on' : '');
    t.textContent = 'NONE';
    t.onclick = () => { Equip.avatar[avCat] = 'none'; avTry = null; saveEquip(); Sound.play('click', 0.6); renderAvatar(); rebuildPreview(); };
    grid.appendChild(t);
  }
  for (const it of list) {
    const own = Owned.has(it.id);
    const t = document.createElement('button');
    t.className = 'av-tile' + (Equip.avatar[avCat] === it.id ? ' on' : '') + (avTry === it.id ? ' try' : '');
    t.appendChild(thumbFor(it));
    t.insertAdjacentHTML('beforeend', `<span class="nm">${esc(it.name)}</span>${own ? '<span class="own">OWNED</span>' : `<span class="pr">● ${it.price}</span>`}`);
    t.onclick = () => clickAvatar(it.id, own, avCat, it.price);
    grid.appendChild(t);
  }
  updateBuyBar();
}
function clickAvatar(id, own, cat, price) {
  Sound.unlock();
  $('avMsg').textContent = '';
  if (own) {
    if (cat === 'bundle') Equip.outfit = id;
    else {
      Equip.avatar[cat] = Equip.avatar[cat] === id && ['hair', 'hat', 'faceAcc', 'neck', 'back'].includes(cat) ? 'none' : id;
      if (cat === 'shirt' || cat === 'pants' || cat === 'skin') Equip.outfit = 'o_default';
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
  $('avBuyName').textContent = itemName(avTry);
  $('avBuyBtn').textContent = '● ' + price + '  BUY';
  $('avBuyBtn').onclick = async () => {
    const id = avTry, msg = $('avMsg');
    if (!Profile.online) { msg.className = 'err'; msg.textContent = 'Shop is offline right now.'; return; }
    if (!Profile.admin && Profile.coins < price) { msg.className = 'err'; msg.textContent = `You need ${price - Profile.coins} more coins.`; Sound.play('empty', 0.6); return; }
    msg.className = ''; msg.textContent = 'Buying...';
    const r = await Net.buy(id);
    if (r && r.ok) {
      setOwned(r.owned);
      const it = AV_BY_ID[id];
      if (it) { Equip.avatar[it.cat] = id; if (it.cat === 'shirt' || it.cat === 'pants' || it.cat === 'skin') Equip.outfit = 'o_default'; } else Equip.outfit = id;
      saveEquip();
      setCoins(r.coins, true);
      Sound.play('buy', 0.7);
      msg.className = 'ok'; msg.textContent = `Unlocked ${itemName(id)}!`;
      avTry = null; preview = null;
      renderAll();
      rebuildPreview();
    } else { msg.className = 'err'; msg.textContent = r && r.error === 'coins' ? 'Not enough coins.' : 'Could not buy right now.'; }
  };
}

export function initShop() {
  $('avBundleOff').onclick = () => { Equip.outfit = 'o_default'; saveEquip(); renderAvatar(); rebuildPreview(); };
  initPreview();
  document.querySelectorAll('#tabbar button').forEach((b) => (b.onclick = () => { Sound.unlock(); Sound.play('click', 0.6); setTab(b.dataset.tab); }));
  document.querySelectorAll('#shopTabs button').forEach((b) => (b.onclick = () => setShopTab(b.dataset.s)));
  $('codeBtn').onclick = redeem;
  $('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') redeem(); });
  $('acCreate').onclick = createCode;
  const sel = $('acItem');
  sel.innerHTML = '<option value="">None</option>' + [...WEAPON_ITEMS, ...OUTFITS, ...WRAPS, ...AV_ITEMS].filter((i) => i.price > 0).map((i) => `<option value="${i.id}">${esc(itemName(i.id))} (${i.price})</option>`).join('');
  renderAll();
}
export { priceOf };
