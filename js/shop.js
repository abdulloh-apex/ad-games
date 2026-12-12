import * as THREE from 'three';
import { Net } from './net.js';
import { Sound } from './audio.js';
import { WEAPONS, drawIcon } from './weapons.js';
import { Character } from './character.js';
import { SLOTS, WEAPON_ITEMS, OUTFITS, WRAPS, Equip, Owned, saveEquip, setOwned, outfitById, wrapById, priceOf } from './catalog.js';

const $ = (id) => document.getElementById(id);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const Profile = { coins: 0, admin: false, online: false };
let tab = 'play', shopTab = 'weapons';
let preview = null; // { item } what the preview character shows
const itemName = (id) => (WEAPONS[id] ? WEAPONS[id].name : (OUTFITS.find((o) => o.id === id) || WRAPS.find((o) => o.id === id) || { name: id }).name);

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
    setOwned(r.owned);
    saveEquip();
    setCoins(r.coins);
  } else {
    Profile.online = false;
    setCoins(0);
  }
  $('adminPanel').classList.toggle('hidden', !Profile.admin);
  $('ownerBadge').classList.toggle('hidden', !Profile.admin);
  setCoins(Profile.coins);
  renderAll();
  if (Profile.admin) loadCodes();
}

function renderAll() {
  renderLoadout();
  renderShop();
  rebuildPreview();
}

// ---------------------------------------------------------------- tabs
export function currentTab() { return tab; }
function setTab(t) {
  tab = t;
  document.querySelectorAll('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  for (const id of ['play', 'loadout', 'shop', 'codes']) $('tab-' + id).classList.toggle('hidden', id !== t);
  if (t === 'loadout' || t === 'shop') {
    const host = $(t === 'loadout' ? 'preview' : 'preview2');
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
      const sw = key === 'outfit' ? `linear-gradient(135deg,${hex(o.skin)} 0 33%,${hex(o.shirt)} 33% 66%,${hex(o.pants)} 66%)` : hex(o.color);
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
    else vis = `<div class="sw3"><span style="background:${hex(it.color)};width:60px;border-radius:8px"></span></div>`;
    const desc = shopTab === 'weapons' ? `${SLOTS[it.slot]} · ${WEAPONS[it.id].desc}` : shopTab === 'outfits' ? 'Character outfit' : 'Color wrap for all your weapons';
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
  const c = new Character({ name: 'preview', team: 'A', outfit, wrap, loadout });
  c.slot = slot;
  c.showWeapon();
  c.root.traverse((o) => { o.castShadow = false; });
  c.pitch = -0.08;
  pv.char = c;
  pv.scene.add(c.root);
}
export function renderPreview(dt) {
  if ((tab !== 'loadout' && tab !== 'shop') || !pv.char) return;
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

export function initShop() {
  initPreview();
  document.querySelectorAll('#tabbar button').forEach((b) => (b.onclick = () => { Sound.unlock(); Sound.play('click', 0.6); setTab(b.dataset.tab); }));
  document.querySelectorAll('#shopTabs button').forEach((b) => (b.onclick = () => setShopTab(b.dataset.s)));
  $('codeBtn').onclick = redeem;
  $('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') redeem(); });
  $('acCreate').onclick = createCode;
  const sel = $('acItem');
  sel.innerHTML = '<option value="">None</option>' + [...WEAPON_ITEMS, ...OUTFITS, ...WRAPS].filter((i) => i.price > 0).map((i) => `<option value="${i.id}">${esc(itemName(i.id))} (${i.price})</option>`).join('');
  renderAll();
}
export { priceOf };
