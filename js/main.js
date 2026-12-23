import { MotionFX } from './motionfx.js';
import { rewardPop, confetti } from './confetti.js';
import { plazaContracts } from './quests.js';
import * as THREE from 'three';
import { makeGarden, growGarden } from './garden.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { World, MAPS, moveBody, GRAVITY, hullDist, makeHull } from './world.js';
import { initPowers, powerPicker, POWER_LIST } from './powers.js';
import { Ribbons } from './ribbons.js';
import { initArsenal } from './arsenal.js';
import { Character, Debris, HEIGHT } from './character.js';
import { ViewModel } from './viewmodel.js';
import { FX } from './fx.js';
import { Bot, botLoadout, skillFromLevel, botDiff, setBotDiff, BOT_DIFFS } from './bot.js';
import { WEAPONS, makeWeaponMesh, AURUM_MODES, baseKey } from './weapons.js';
import { Equip, OUTFITS, WRAPS, WEAPON_ITEMS, EMOTES, FINISHERS, Owned, charmById, auraById, outfitById, wrapById, setOwned, saveEquip, SKINS as GUN_SKINS, playerAura, rarity } from './catalog.js';
import { resolveAvatar, randomAvatar, AV_SLOTS, AV_BY_ID, AV_DEFAULT } from './avatar.js';
import { EMOTE_DEF } from './emotes2.js';
import { FIN_DEF } from './finishers2.js';
import { initShop, refreshProfile, renderPreview, setCoins, Profile, setTab, onFriendsTab, currentTab, setLevelUI, charmLookOf, showMyCharm, nice } from './shop.js';
import { myLook, CHARMS } from './catalog.js';
import { Online, rtClient } from './online.js';
import { initFriends, addPartyChat, friendsTabShown, myFriends, gameDmLine } from './friends.js';
import { initCommands, runCommand, suggest, CMDS, CHAT_CMDS } from './commands.js';
import { sendDM, lastDm, closeDM } from './dm.js';
import { VBADGE, nameHTML, drawBadge } from './badge.js';
import { swingCharms, makeProjMesh, updateAuras, setCharmLook } from './weapons.js';
import { mapKey, initBinds, bindLabel, keyFor } from './binds.js';
import { Sound } from './audio.js';
import { Net } from './net.js';
import { MM } from './matchmaking.js';
import { filterText, openReport, initSafety } from './safety.js';
import { DEFLECT, DASH } from './blade.js';
import { SKILL, HITS, SlashFX, slashColor, swingLook, MOVES } from './swordskill.js';
import { PlayerAura, setAuraRes } from './auras.js';
import { pickBots, updateBots, seeded, BotChat } from './bots.js';
import { Trails, skinFx } from './skinfx.js';
import { hitLooksReal, cheatStrike, isOwnerId, initCheats } from './anticheat.js';
import { weaponThumb } from './tabicons.js';
import { showRankCard, rankResult, rankInfo, rankBadge, lvlStar } from './rank.js';
import { skinTheme } from './catalog.js';
import { clamp, damp, rand, pick, wrapAngle, Settings, saveSettings, isTouch } from './util.js';
import { xmasAfter } from './extras.js';
import { Recoil, shakeAmt, shakeAt, flashChar, updateFlashes, casing, medalsFor, medalsReset, showMedals, updateMedals, hideMedals } from './feel.js';

const $ = (id) => document.getElementById(id);
if (isTouch) document.body.classList.add('touch');

// ---------------------------------------------------------------- renderer
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; // colours like a film camera
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;

const scene = new THREE.Scene();
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
}
const camera = new THREE.PerspectiveCamera(Settings.fov, 1, 0.05, 900);
camera.rotation.order = 'YXZ';
scene.add(camera);
const world = new World(scene, renderer);
const fx = new FX(scene);
const slashes = new SlashFX(scene);
const motion = new MotionFX(scene);
fx.camera = camera;
const debris = new Debris(scene);
debris.fx = fx;
const trails = new Trails(scene, fx), themeOf = (c) => skinTheme(c.skins, c.weaponKey);

const vm = new ViewModel();
vm.onShake = (k) => { G.shake = Math.max(G.shake, k); };
vm.onUnlock = () => { Sound.play('unlock', 0.55); Sound.play('keydraw', 0.6); };
vm.scene.environment = scene.environment;
vm.scene.environmentIntensity = 0.5;
world.roomEnv = scene.environment;
world.onEnv = (env, def) => { vm.scene.environment = env; vm.scene.environmentIntensity = def.indoor ? 0.5 : def.stars ? 0.7 : 0.95; };
const SKINS = [0xf5cd30, 0xf2c79b, 0xd9a066, 0xa8754f, 0x7a4e33, 0xffd9b8];
const SHIRTS = [0xe33b3b, 0x3aa0ff, 0x58b368, 0xf2b33d, 0x9b59d6, 0x1f2937, 0xff7ab6, 0x18b4a8, 0xffffff, 0xf26b1d];
const PANTS = [0x2b3445, 0x1f2937, 0x3b5998, 0x5b4636, 0x6b7280, 0x14532d, 0x111111];
function botOutfit() {
  if (Math.random() < 0.45) return pick(OUTFITS.filter((o) => !o.top));
  return { id: 'bot', skin: pick(SKINS), shirt: pick(SHIRTS), pants: pick(PANTS) };
}

// ---------------------------------------------------------------- state
const G = {
  gameMode: 'duel', // duel | ffa | gungame
  state: 'menu', paused: false, mode: 1, toWin: 5, mapId: 'arena', diff: 'normal',
  chars: [], player: null, bots: [], nades: [],
  score: { A: 0, B: 0 }, round: 0, phase: 'countdown', phaseT: 0, roundTime: 0, matchOver: false, lastCount: -1,
  frozen: true, world, rockets: [], projs: [], zones: [], fires: [], blind: 0, cheats: {},
  recoilP: 0, recoilY: 0, shake: 0, stepOff: 0, eyeOff: 1.82, bloom: 0, deathPos: new THREE.Vector3(), killer: null,
  camPos: new THREE.Vector3(), menuAngle: 0, fovBase: Settings.fov, punch: 0, shakeT: 0,
};
const recoil = new Recoil(), _shk = { x: 0, y: 0, z: 0 };

// ---------------------------------------------------------------- input
const input = { keys: {}, pressed: new Set(), fire: false, firePressed: false, ads: false, altPressed: false, dx: 0, dy: 0, wheel: 0 };
const touch = { nade: false, mx: 0, my: 0, jump: false, jumpPressed: false, altPressed: false, crouch: false, slidePress: false, fire: false, firePressed: false, ads: false, reload: false };
const locked = () => document.pointerLockElement === canvas;

addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (window.__rebinding) return;
  const code = mapKey(e.code);
  if (!code) return;
  if (code === 'Mouse0' || code === 'Mouse2') { if (!e.repeat) { e.preventDefault(); trigger(code, true); } return; }
  keyDown(code, e);
});
// shoot and aim can be on any key or mouse button
function trigger(code, on) {
  if (on && (G.state !== 'match' || G.paused)) return;
  if (code === 'Mouse0') { input.fire = on; if (on) input.firePressed = true; } else { input.ads = on; if (on) input.altPressed = true; }
}
const skipMvp = (t) => { if (!G.mvp || G.mvp.t < t) return false; G.phaseT = 0; return true; };
addEventListener('touchstart', () => skipMvp(1.5), { passive: true });
function keyDown(code, e) {
  if (SPEC.on) { if (code === 'Escape') toMenu(); else if (code === 'Tab' || code === 'KeyQ') { e.preventDefault(); specSwitch(true); } else if (code === 'KeyV') specView(); return; }
  if ((code === 'Space' || code === 'Enter') && G.mvp) { e.preventDefault(); skipMvp(0.5); return; }
  if (G.state === 'match' && (code === 'Enter' || code === 'Slash' || e.key === '/') && !G.paused) { e.preventDefault(); openChat(code !== 'Enter' && Profile.admin ? '/' : ''); return; }
  if (G.state === 'match' && Profile.admin && (code === 'KeyP' || (code === 'Escape' && G.apOpen)) && (!G.paused || G.apOpen)) { e.preventDefault(); toggleAP(); return; }
  if (G.state === 'match' && code === 'KeyB' && !G.paused) { e.preventDefault(); toggleEmoteMenu(); return; }
  if (G.state === 'match' && code === 'KeyM' && (!G.paused || G.loPick)) { e.preventDefault(); toggleLoadoutMenu(); return; }
  if (G.state === 'match' && emoteMenuOpen() && /^Digit[1-9]$/.test(e.code)) { e.preventDefault(); pickEmote(+e.code.slice(5) - 1); return; }
  if (G.state === 'match' && code === 'KeyY' && !G.paused && !e.repeat) { if (NET.ranked) hud.banner('FIRST PERSON ONLY', 'RANKED MATCHES', '#ffd23f', 0.8); else { G.tp = !G.tp; hud.banner(G.tp ? 'THIRD PERSON' : 'FIRST PERSON', 'PRESS Y TO SWITCH', '#7fe0ff', 0.7); } return; }
  if (G.state === 'match' && code === 'KeyH' && !G.paused && !e.repeat) { if (G.player && !startSkill(G.player) && G.player.alive) Sound.play('empty', 0.4); return; }
  if (G.state === 'match' && code === 'KeyE' && !G.paused && !e.repeat) { if (G.player && POWERS[G.player.weaponKey]) powerMode(G.player); else aurumMode(G.player); return; }
  if (G.state === 'match' && ['Space', 'Tab', 'KeyC'].includes(code)) e.preventDefault();
  if (!input.keys[code]) input.pressed.add(code);
  input.keys[code] = true;
}
const keyUp = (raw) => { const code = mapKey(raw); if (!code) return; if (code === 'Mouse0' || code === 'Mouse2') trigger(code, false); else input.keys[code] = false; };
addEventListener('keyup', (e) => keyUp(e.code));
addEventListener('blur', () => { input.keys = {}; input.fire = false; input.ads = false; });
canvas.addEventListener('mousedown', (e) => {
  Sound.unlock();
  if (G.state !== 'match' || SPEC.on) return;
  if (!locked() && !isTouch) { requestLock(); return; }
  if (window.__rebinding) return;
  if (e.button) e.preventDefault();
  const code = mapKey('Mouse' + e.button);
  if (code === 'Mouse0' || code === 'Mouse2') trigger(code, true); else if (code) keyDown(code, e);
});
addEventListener('mouseup', (e) => { if (e.button > 2 && G.state === 'match') e.preventDefault(); keyUp('Mouse' + e.button); }); // the side buttons must not leave the page
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => {
  if (!locked()) return;
  input.dx += clamp(e.movementX, -250, 250);
  input.dy += clamp(e.movementY, -250, 250);
});
addEventListener('wheel', (e) => { if (G.state === 'match') input.wheel += Math.sign(e.deltaY); }, { passive: true });

function requestLock() {
  if (isTouch) return;
  // raw mouse input (no mouse acceleration from the computer) = tighter aim. Falls back if the browser can't.
  try {
    const r = canvas.requestPointerLock({ unadjustedMovement: true });
    if (r && r.catch) r.catch(() => { try { const r2 = canvas.requestPointerLock(); if (r2 && r2.catch) r2.catch(() => {}); } catch {} });
  } catch { try { canvas.requestPointerLock(); } catch {} }
}
document.addEventListener('pointerlockchange', () => {
  if (G.state !== 'match' || G.matchOver || SPEC.on) return;
  if (locked()) {
    G.paused = false;
    if (G.apOpen) { G.apOpen = false; $('apPanel').classList.add('hidden'); }
    $('pause').classList.add('hidden');
    $('clickPrompt').classList.add('hidden');
  } else if (lobby()) { input.fire = false; input.ads = false; } // the plaza keeps going with a free cursor, like a Roblox lobby
  else if ($('settings').classList.contains('hidden') && $('hotkeys').classList.contains('hidden') && !G.loPick && !G.apOpen) setPaused(true);
});
document.addEventListener('pointerlockerror', () => {
  if (G.state === 'match' && !G.matchOver && !lobby()) { $('pause').classList.add('hidden'); $('clickPrompt').classList.remove('hidden'); G.paused = true; }
});
$('clickPrompt').addEventListener('click', () => requestLock());
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'match' && !G.matchOver) setPaused(true); });

function syncCheats() {
  if (!Profile.admin) G.cheats = {};
  $('apBtn').classList.toggle('hidden', !Profile.admin);
  document.querySelectorAll('#ownerCmds input').forEach((i) => (i.checked = !!G.cheats[i.dataset.c]));
}
document.querySelectorAll('#ownerCmds input').forEach((i) => i.addEventListener('change', () => { if (Profile.admin) G.cheats[i.dataset.c] = i.checked; syncCheats(); }));
function setPaused(p) {
  G.paused = p;
  $('pause').querySelector('.title').textContent = NET.on ? 'MENU · MATCH IS LIVE' : 'PAUSED';
  input.fire = false; input.ads = false; input.keys = {};
  $('pause').classList.toggle('hidden', !p);
  if (p) showMyCharm();
  // report / mute other real players in this match
  const others = G.chars ? G.chars.filter((c) => c.remote) : [];
  $('pauseReport').classList.toggle('hidden', !p || !others.length);
  $('pauseReportList').innerHTML = '';
  for (const c of others) {
    const b = document.createElement('button');
    b.className = 'btn small ghost rep-btn';
    b.textContent = `🚩 ${c.name}`;
    b.onclick = () => openReport(c.remote, c.name);
    $('pauseReportList').appendChild(b);
  }
  $('leaveBtn').textContent = NET.ranked && !G.matchOver ? 'LEAVE (COUNTS AS A LOSS)' : 'LEAVE MATCH';
  if (p && G.apOpen) toggleAP(false);
  syncCheats();
  if (p) $('clickPrompt').classList.add('hidden');
}

// ---------------------------------------------------------------- touch controls
function initTouch() {
  const stick = $('stick'), knob = $('knob'), zone = $('stickZone');
  let sid = null, ox = 0, oy = 0;
  const R = 55;
  zone.addEventListener('touchstart', (e) => {
    e.preventDefault(); Sound.unlock();
    const t = e.changedTouches[0];
    sid = t.identifier; ox = t.clientX; oy = t.clientY;
    stick.style.left = ox - 60 + 'px'; stick.style.top = oy - 60 + 'px'; stick.style.bottom = 'auto';
    stick.style.opacity = 1;
  }, { passive: false });
  zone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== sid) continue;
      let dx = t.clientX - ox, dy = t.clientY - oy;
      const l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      touch.mx = dx / R; touch.my = -dy / R;
    }
  }, { passive: false });
  const endStick = (e) => {
    for (const t of e.changedTouches) if (t.identifier === sid) {
      sid = null; touch.mx = touch.my = 0; knob.style.transform = ''; stick.style.opacity = 0.6;
    }
  };
  zone.addEventListener('touchend', endStick);
  zone.addEventListener('touchcancel', endStick);
  // look: any touch on look zone or fire button
  const looks = new Map();
  const lookStart = (e) => { for (const t of e.changedTouches) looks.set(t.identifier, { x: t.clientX, y: t.clientY }); };
  const lookMove = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const l = looks.get(t.identifier);
      if (!l) continue;
      input.dx += (t.clientX - l.x) * 2.1; input.dy += (t.clientY - l.y) * 2.1;
      l.x = t.clientX; l.y = t.clientY;
    }
  };
  const lookEnd = (e) => { for (const t of e.changedTouches) looks.delete(t.identifier); };
  const lz = $('lookZone');
  lz.addEventListener('touchstart', (e) => { e.preventDefault(); Sound.unlock(); lookStart(e); }, { passive: false });
  lz.addEventListener('touchmove', lookMove, { passive: false });
  lz.addEventListener('touchend', lookEnd); lz.addEventListener('touchcancel', lookEnd);
  const fire = $('tFire');
  fire.addEventListener('touchstart', (e) => { e.preventDefault(); lookStart(e); touch.fire = true; touch.firePressed = true; fire.classList.add('active'); }, { passive: false });
  fire.addEventListener('touchmove', lookMove, { passive: false });
  const fireEnd = (e) => { lookEnd(e); touch.fire = false; fire.classList.remove('active'); };
  fire.addEventListener('touchend', fireEnd); fire.addEventListener('touchcancel', fireEnd);
  const btn = (id, down, up) => {
    const el = $(id);
    el.addEventListener('touchstart', (e) => { e.preventDefault(); down(el); }, { passive: false });
    el.addEventListener('touchend', (e) => { e.preventDefault(); if (up) up(el); }, { passive: false });
  };
  btn('tMelee', () => { touch.melee = true; });
  $('pwrBtn').addEventListener('touchstart', (e) => { e.preventDefault(); touch.power = true; }, { passive: false });
  btn('tAim', (el) => { touch.altPressed = true; if (G.player && G.player.weapon.type === 'melee') { touch.ads = false; el.classList.remove('active'); return; } touch.ads = !touch.ads; el.classList.toggle('active', touch.ads); });
  btn('tWeapons', () => toggleLoadoutMenu());
  btn('tNade', () => { touch.nade = true; });
  btn('tJump', () => { touch.jump = true; touch.jumpPressed = true; }, () => { touch.jump = false; });
  btn('tReload', () => { touch.reload = true; });
  btn('tSlide', () => { touch.slidePress = true; touch.crouch = true; }, () => { touch.crouch = false; });
  $('pauseBtn').addEventListener('click', () => { if (G.state === 'match' && !G.matchOver) setPaused(true); });
}
if (isTouch) initTouch();

// ---------------------------------------------------------------- resize / quality
function applyScale() {
  const dpr = window.devicePixelRatio || 1, q = Settings.quality;
  const pr = q === 'high' ? Math.min(dpr, isTouch ? 1.75 : 2) : q === 'medium' ? Math.min(dpr, isTouch ? 1.5 : 1.25) : Math.min(dpr, 1);
  renderer.setPixelRatio(pr * (Settings.rscale || 1));
}
function applyQuality() {
  const q = Settings.quality;
  applyScale();
  world.setShadows(q);
  if (G.chars) applyCharShadows();
  resize();
}
// glow (bloom) on High graphics: bright things like neon skins, auras, flashes and explosions glow softly
let composer = null, bloomPass = null;
function getComposer() {
  if (!composer) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.45, 0.86);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    sizeComposer();
  }
  return composer;
}
function sizeComposer() {
  if (!composer) return;
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
  bloomPass.resolution.set(innerWidth / 2, innerHeight / 2);
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  sizeComposer();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  vm.resize(w / h);
}
addEventListener('resize', resize);

// ---------------------------------------------------------------- name tags
function drawStar(g, x, y, r, n) {
  g.save();
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.55 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath();
  g.fillStyle = '#2f8fff'; g.strokeStyle = '#0b2f6e'; g.lineWidth = 3; g.lineJoin = 'round';
  g.stroke(); g.fill();
  g.fillStyle = '#fff'; g.font = `bold ${n > 99 ? 9 : 11}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeStyle = '#0b2f6e'; g.lineWidth = 2.5; g.strokeText(String(n), x, y + 1); g.fillText(String(n), x, y + 1);
  g.restore();
}
function makeTag(c, friendly) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, sizeAttenuation: false }));
  sp.scale.set(0.3, 0.075, 1);
  sp.position.y = 2.75;
  sp.renderOrder = 5;
  c.root.add(sp);
  c.tag = { cv, tex, sp, friendly, hp: -1 };
  drawTag(c);
}
function drawTag(c) {
  const t = c.tag;
  if (!t || t.hp === c.health) return;
  t.hp = c.health;
  const g = t.cv.getContext('2d');
  g.clearRect(0, 0, 256, 64);
  g.font = '800 26px Rubik, Arial, sans-serif';
  g.textAlign = 'center';
  g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,0.75)';
  const label = (c.owner ? '👑 ' : '') + c.name;
  const badge = c.verified ? 26 : 0, star = c.level != null ? 30 : 0, tw = g.measureText(label).width, x0 = 128 - badge / 2 + star / 2;
  if (star) drawStar(g, x0 - tw / 2 - 17, 19, 15, c.level);
  g.strokeText(label, x0, 28);
  g.fillStyle = t.friendly ? '#7cc2ff' : '#ff6b6b';
  g.fillText(label, x0, 28);
  if (badge) drawBadge(g, x0 + tw / 2 + 15, 19, 11);
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.fillRect(48, 40, 160, 12);
  const hp = Math.max(0, c.health) / 100;
  g.fillStyle = hp > 0.5 ? '#5be08a' : hp > 0.25 ? '#ffd23f' : '#ff4a4a';
  g.fillRect(50, 42, 156 * hp, 8);
  t.tex.needsUpdate = true;
}

// ---------------------------------------------------------------- HUD
const hud = {
  slots: [],
  last: {},
  build() {
    const s = $('slots');
    s.innerHTML = '';
    this.slots = G.player.loadout.map((k, i) => {
      const el = document.createElement('div');
      el.className = 'slot';
      el.innerHTML = `<span class="k">${i + 1}</span><img class="hb-th" src="${weaponThumb(k, skinTheme(Equip.skins, k))}"><span class="n"></span>${`<i class="cd"></i>`}${i === 2 ? `<span class="qk">${bindLabel(keyFor('melee'))}</span>` : ''}`;
      const sel = (e) => { e.preventDefault(); selectSlot(G.player, i); };
      el.addEventListener('touchstart', sel, { passive: false });
      el.addEventListener('mousedown', sel);
      s.appendChild(el);
      return el;
    });
    const mk = (team, el) => {
      el.innerHTML = '';
      for (const c of G.chars.filter((c) => (team === 'A' ? c.team === 'A' : c.team !== 'A'))) {
        const d = document.createElement('div');
        d.className = 'pc' + (c.isPlayer ? ' me' : '');
        d.innerHTML = `<div class="hd" style="background:#${c.colors.skin.toString(16).padStart(6, '0')}"></div><span>${c.isPlayer ? 'YOU' : esc(c.name.slice(0, 5))}</span><div class="hp"></div>`;
        el.appendChild(d);
        c.card = d;
        c.cardHp = d.querySelector('.hp');
      }
    };
    mk('A', $('teamA'));
    mk('B', $('teamB'));
    this.last = {};
  },
  set(id, v) {
    if (this.last[id] === v) return false;
    this.last[id] = v;
    return true;
  },
  update() {
    const p = G.player, w = p.weapon;
    if (this.set('hp', p.health)) {
      const h = Math.max(0, p.health);
      $('healthNum').textContent = Math.ceil(h);
      $('healthFill').style.width = h + '%';
      $('healthGhost').style.width = h + '%';
      $('healthFill').classList.toggle('low', h <= 30);
    }
    const isGun = w.type === 'gun' || w.type === 'rocket';
    const mag = isGun && w.inf ? '∞' : isGun ? Math.floor(p.mags[w.key]) : w.type === 'throw' || w.type === 'heal' ? p.util : '∞';
    if (this.set('mag', mag + '|' + w.key)) {
      $('ammoMag').textContent = mag;
      $('ammoMax').textContent = isGun ? '/' + w.mag : '';
      $('ammoMag').classList.toggle('low', isGun && mag <= w.mag * 0.25);
      $('weaponName').textContent = w.name;
    }
    const hint = p.stabT > 0 ? `🔪 STAB READY ${p.stabT.toFixed(1)}` : p.reloadT > 0 ? 'RELOADING...' : isGun && p.mags[w.key] === 0 ? 'PRESS R TO RELOAD' : w.spin && p.spin < 0.95 && input.fire ? 'SPINNING UP...' : '';
    if (this.set('hint', hint)) $('reloadHint').textContent = hint;
    const sk = p.slot + '|' + p.util;
    if (this.set('slot', sk)) {
      this.slots.forEach((el, i) => {
        el.classList.toggle('on', i === p.slot);
        el.classList.toggle('off', i === 3 && p.util <= 0);
        el.querySelector('.n').textContent = i === 3 ? '×' + p.util : '';
      });
    }
    const cdw = WEAPONS[p.loadout[2]], left = cdw && cdw.abl && p.ablCd > 0 ? p.ablCd : 0;
    { const P = pwrSpec(p), b = $('pwrBox'); if (b) { const mi = P ? p[P.m] || 0 : -1, cdv = P ? p[P.cd || 'ablCd'] || 0 : 0, cd = cdv > 0 ? Math.ceil(cdv) : 0;
      if (this.set('pwr', mi + '|' + cd + '|' + p.weaponKey)) { b.classList.toggle('hidden', !P); if (P) b.innerHTML = `<span class="pi">${P.icons[mi]}</span><span class="pt"><b>${P.list[mi][0]}</b><small>${cd ? 'ready in ' + cd + 's' : 'READY'} · ${P.au ? `<kbd>${bindLabel(keyFor('apmode'))}</kbd> switch · <kbd>${bindLabel(keyFor('power'))}</kbd> use` : `<kbd>${bindLabel(keyFor('mode'))}</kbd> switch · <kbd>RIGHT CLICK</kbd>/<kbd>${bindLabel(keyFor('melee'))}</kbd> use`}</small></span><span class="pd">${P.list.map((_, i) => `<i class="${i === mi ? 'on' : ''}"></i>`).join('')}</span>`; b.classList.toggle('cd', !!cd); b.classList.toggle('au', !!(P && P.au)); } } }
    { const wa = p.weapon.alt && p.altCd > 0.05, idx = wa ? p.slot : left > 0 ? 2 : -1, L = wa ? p.altCd : left, mx = wa ? p.altMax || 1 : 4; if (this.set('cd', idx + '|' + Math.ceil(L * 20))) this.slots.forEach((el, i) => { const q = el.querySelector('.cd'); if (!q) return; const on = i === idx; q.style.setProperty('--p', on ? (L / mx) * 100 + '%' : '0%'); q.textContent = on ? Math.ceil(L) : ''; q.classList.toggle('go', on); }); }
    for (const c of G.chars) {
      if (!c.card) continue;
      const k = 'c' + G.chars.indexOf(c);
      if (this.set(k, c.alive + '|' + c.health)) {
        c.card.classList.toggle('dead', !c.alive);
        c.cardHp.style.width = Math.max(0, c.health) + '%';
      }
    }
    if (this.set('score', G.score.A + '-' + G.score.B + '-' + G.score.C + '-' + G.round)) {
      $('scoreA').textContent = G.score.A;
      $('scoreB').textContent = G.three ? `${G.score.B} · ${G.score.C}` : G.score.B;
      $('roundLabel').textContent = ffaRules() ? 'FFA' : G.gameMode === 'gungame' ? 'GUN GAME' : 'ROUND ' + G.round;
      $('roundLabel').classList.toggle('rkd', !!NET.ranked);
      $('roundFt').textContent = ffaRules() ? `FIRST TO ${FFA_GOAL}` : G.gameMode === 'gungame' ? `${GUN_LADDER.length} WEAPONS` : NET.ranked ? '🏆 RANKED' : `FIRST TO ${G.toWin || 5}`;
    }
  },
  bannerT: 0,
  banner(big, small = '', color = '#fff', dur = 1.5) {
    const b = $('banner');
    b.querySelector('.big').textContent = big;
    b.querySelector('.big').style.color = color;
    b.querySelector('.small').textContent = small;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    b.style.opacity = 1;
    this.bannerT = dur;
  },
  hitT: 0,
  hit(kind) {
    const h = $('hitmarker');
    h.className = kind;
    h.style.opacity = 1;
    h.style.transform = 'scale(1.5)';
    this.hitMax = this.hitT = kind === 'kill' ? 0.45 : kind === 'head' ? 0.28 : 0.2;
  },
  elimT: 0,
  elim(name) {
    $('elim').innerHTML = `ELIMINATED <span>${esc(name)}</span>`;
    $('elim').style.opacity = 1;
    this.elimT = 1.6;
  },
  dmgT: 0, vigT: 0,
  hurt(attacker, amount) {
    const p = G.player;
    if (attacker && attacker !== p) {
      const dx = attacker.pos.x - p.pos.x, dz = attacker.pos.z - p.pos.z;
      this.dmgAngle = Math.atan2(-dx, -dz);
      this.dmgT = 1.2;
    }
    this.vigT = Math.min(1, this.vigT + amount / 40);
  },
  feed(killer, victim, wkey, head) {
    const kf = $('killfeed');
    const el = document.createElement('div');
    el.className = 'kf';
    const tc = (c) => (c.team === 'A' ? 'kA' : 'kB');
    const nm = (c) => (c.owner ? '👑 ' : '') + esc(c.name) + (c.verified ? ' ' + VBADGE : '');
    el.innerHTML = killer && killer !== victim
      ? `<span class="${tc(killer)}">${nm(killer)}</span><span class="w">${WEAPONS[wkey] ? WEAPONS[wkey].short : '⚡'}${head ? ' <span class="hs">HS</span>' : ''}</span><span class="${tc(victim)}">${nm(victim)}</span>`
      : `<span class="${tc(victim)}">${nm(victim)}</span><span class="w">${wkey === 'lava' ? 'LAVA' : wkey === 'out' ? 'LEFT THE MAP' : wkey === 'admin' ? '⚡' : 'SELF'}</span>`;
    kf.prepend(el);
    while (kf.children.length > 5) kf.lastChild.remove();
    setTimeout(() => el.remove(), 5500);
  },
  dnums: [],
  dmgNum(pos, amount, head) {
    const el = document.createElement('div');
    el.className = 'dn' + (head ? ' h' : '');
    el.textContent = amount;
    $('dmgnums').appendChild(el);
    el.style.fontSize = Math.round((head ? 25 : 19) + Math.min(13, amount * 0.13)) + 'px';
    this.dnums.push({ el, p: pos.clone(), life: 0.8, ox: rand(-10, 10), vx: rand(-46, 46), vy: -95, oy: -14 });
    if (this.dnums.length > 14) { const d = this.dnums.shift(); d.el.remove(); }
  },
  frame(dt) {
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) $('banner').style.opacity = 0; }
    if (this.hitT > 0) {
      this.hitT -= dt;
      const h = $('hitmarker');
      // snaps out big, then settles and fades
      const k = Math.max(0, this.hitT) / (this.hitMax || 0.2), kill = h.className === 'kill';
      h.style.transform = `scale(${1 + k * k * (kill ? 0.9 : 0.5)})`;
      h.style.opacity = Math.min(1, k * 2.2);
      if (this.hitT <= 0) h.style.opacity = 0;
    }
    if (this.elimT > 0) { this.elimT -= dt; if (this.elimT <= 0) $('elim').style.opacity = 0; }
    const dd = $('dmgdir');
    if (!G.player) this.dmgT = 0;
    if (this.dmgT > 0) {
      this.dmgT -= dt;
      dd.style.opacity = Math.min(1, this.dmgT);
      dd.style.transform = `rotate(${-wrapAngle(this.dmgAngle - G.player.yaw)}rad)`;
    } else if (dd.style.opacity !== '0') dd.style.opacity = 0;
    this.vigT = Math.max(0, this.vigT - dt * 0.8);
    const low = G.player && G.player.alive && G.player.health <= 30 ? 0.35 + Math.sin(performance.now() * 0.006) * 0.1 : 0;
    const vg = Math.max(this.vigT, low).toFixed(2);
    if (this.set('vig', vg)) $('vignette').style.opacity = vg;
    const w = innerWidth, h = innerHeight;
    for (let i = this.dnums.length - 1; i >= 0; i--) {
      const d = this.dnums[i];
      d.life -= dt;
      d.ox += d.vx * dt; d.oy += d.vy * dt; d.vy += 300 * dt; // little hop, then falls
      if (d.life <= 0) { d.el.remove(); this.dnums.splice(i, 1); continue; }
      _v.copy(d.p).project(camera);
      if (_v.z > 1) { d.el.style.opacity = 0; continue; }
      d.el.style.opacity = Math.min(1, d.life * 3.5);
      const pop = 1 + 0.75 * Math.max(0, (d.life - 0.68) / 0.12);
      d.el.style.transform = `translate(-50%,-50%) scale(${pop.toFixed(2)})`;
      d.el.style.left = ((_v.x + 1) / 2) * w + d.ox + 'px';
      d.el.style.top = ((1 - _v.y) / 2) * h + d.oy + 'px';
    }
  },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _v = new THREE.Vector3();

// ---------------------------------------------------------------- match setup
function clearMatch() {
  endMvp();
  if (G.myAura) { scene.remove(G.myAura.root); G.myAura = null; }
  trails.clear();
  for (const c of G.chars) if (c.adm && c.adm.cage) scene.remove(c.adm.cage);
  for (const c of G.chars) scene.remove(c.root);
  for (const n of [...G.nades, ...G.rockets]) freeMesh(n.mesh);
  G.chars = []; G.bots = []; G.nades = []; G.rockets = []; G.player = null;
  clearProjs(); clearZones();
  debris.clear();
  fx.clear();
}

// online state: other players in the party are "remote" characters driven by network updates
const NET = { on: false, was: false, q: [], sendT: 0, remotes: new Map(), bots: new Map(), localTeam: 'A' };

// ---------------------------------------------------------------- owner spectator: watch a live match invisibly
// The owner listens to the match's channel without joining its player list (nobody sees them, nothing is sent
// except one hidden "which match is this?" question), and the camera follows one player's view.
const SPEC = { on: false, ch: null, room: null, want: null, tp: false, prev: null, timer: null };
function specStop() {
  const ch = SPEC.ch;
  SPEC.ch = null; SPEC.on = false; SPEC.prev = null; clearTimeout(SPEC.timer);
  document.body.classList.remove('spec');
  $('specBar').classList.add('hidden');
  if (ch) rtClient().then((c) => c.removeChannel(ch)).catch(() => {});
}
async function spectate(room, id, name) {
  if (!Profile.admin || !Net.me || !room || G.state !== 'menu') return;
  specStop();
  await Online.leave();
  const say = (t) => window.dispatchEvent(new CustomEvent('rv-spec-msg', { detail: t }));
  say(`👁 Joining ${name || 'that player'}'s match invisibly...`);
  let ch;
  try { ch = (await rtClient()).channel('rvp-' + room, { config: { broadcast: { self: false } } }); } catch { say('Could not connect.'); return; }
  SPEC.ch = ch; SPEC.room = room; SPEC.want = Number(id);
  ch.on('presence', { event: 'sync' }, () => {});
  ch.on('broadcast', { event: 'm' }, ({ payload: m }) => {
    if (SPEC.ch !== ch || !m || typeof m !== 'object') return;
    if (m.t === 'spi') { if (!SPEC.on && m.to === Net.me.id) specStart(m); return; }
    if (SPEC.on) onNetMsg(m);
  });
  ch.subscribe((st) => { if (st === 'SUBSCRIBED' && SPEC.ch === ch) setTimeout(() => ch.send({ type: 'broadcast', event: 'm', payload: { t: 'spq', i: Net.me.id } }), 400); });
  SPEC.timer = setTimeout(() => { if (SPEC.ch === ch && !SPEC.on) { specStop(); say('That match has ended or could not be reached.'); } }, 7000);
}
$('specOpp').onclick = () => specSwitch(true);
$('specNext').onclick = () => specSwitch(false);
$('specCamBtn').onclick = () => specView();
$('specLeave').onclick = () => toMenu();
window.addEventListener('rv-spectate', (e) => { const d = e.detail || {}; spectate(d.room, d.id, d.name); });
function specStart(info) {
  if (G.state !== 'menu' || !info.teams || typeof info.teams !== 'object' || !SPEC.ch) return;
  const st = SPEC.ch.presenceState(), members = new Map();
  for (const k in st) { const m = st[k] && st[k][0]; if (m) members.set(Number(k), m); }
  if (!members.size) return;
  if (!info.teams[SPEC.want]) SPEC.want = Number(Object.keys(info.teams)[0]);
  clearTimeout(SPEC.timer);
  SPEC.on = true;
  startMatch({ map: info.map, teams: info.teams, win: info.w, spec: members, want: SPEC.want, info });
}
// called by startMatch once the match is built: jump to the round and score the players are on
function specBegin(o) {
  const i = o.info, other = NET.localTeam === 'A' ? 'B' : 'A';
  G.round = Math.max(1, +i.r || 1);
  if (i.sc) { G.score.A = +i.sc[NET.localTeam] || 0; G.score.B = +i.sc[other] || 0; }
  G.phase = i.ph === 'roundEnd' ? 'roundEnd' : i.ph === 'countdown' ? 'countdown' : 'fight';
  G.phaseT = G.phase === 'fight' ? 0 : 2.5; G.frozen = G.phase === 'countdown';
  G.paused = false;
  document.body.classList.add('spec');
  $('specBar').classList.remove('hidden');
  hud.build();
  chatSys('👁 Spectating invisibly. Nobody can see you. Tab: switch player · V: camera · Esc: leave');
}
function specTarget() {
  let t = NET.remotes.get(SPEC.want);
  if (!t) { t = [...NET.remotes.values()][0]; if (t) SPEC.want = t.remote; }
  return t;
}
// opp: jump to someone on the other team (their opponent); otherwise the next player
function specSwitch(opp) {
  const all = [...NET.remotes.values()], cur = specTarget();
  if (!all.length || !cur) return;
  let list = opp ? all.filter((c) => c.team !== cur.team) : all;
  if (!list.length) list = all;
  const i = list.indexOf(cur), n = list[(i + 1) % list.length];
  SPEC.want = n.remote;
  Sound.play('click', 0.5);
}
function specView() { SPEC.tp = !SPEC.tp; Sound.play('click', 0.5); }
function specCam(dt) {
  let t = specTarget();
  if (!t) return;
  let shown = t;
  if (!t.alive) shown = [...NET.remotes.values()].find((c) => c.alive && c.team === t.team) || [...NET.remotes.values()].find((c) => c.alive) || t;
  if (SPEC.prev && SPEC.prev !== shown) SPEC.prev.root.visible = SPEC.prev.alive && !(SPEC.prev.net && SPEC.prev.net.iv);
  SPEC.prev = shown;
  if (!SPEC.tp && shown.alive && !shown.emote) {
    shown.root.visible = false;
    camera.position.set(shown.pos.x, shown.pos.y + shown.eyeY, shown.pos.z);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(shown.pitch, shown.yaw, 0, 'YXZ'));
    camera.quaternion.slerp(q, 1 - Math.exp(-25 * dt));
  } else {
    const bx = Math.sin(shown.yaw), bz = Math.cos(shown.yaw);
    _o.set(shown.pos.x, shown.pos.y + 1.9, shown.pos.z);
    _e.set(shown.pos.x + bx * 3.2 + bz * 0.9, shown.pos.y + 2.5, shown.pos.z + bz * 3.2 - bx * 0.9);
    _d.subVectors(_e, _o);
    const len = _d.length();
    _d.divideScalar(len);
    const hit = world.raycast(_o, _d, len);
    if (hit) _e.copy(_o).addScaledVector(_d, Math.max(0.3, hit.t - 0.3));
    camera.position.lerp(_e, 1 - Math.exp(-10 * dt));
    _f.set(shown.pos.x - bx * 6, shown.pos.y + 1.5 + Math.sin(shown.pitch) * 4, shown.pos.z - bz * 6);
    _look(_f, dt, 10);
  }
  if (Math.abs(camera.fov - Settings.fov) > 0.01) { camera.fov = Settings.fov; camera.updateProjectionMatrix(); }
  const foe = [...NET.remotes.values()].filter((c) => c.team !== shown.team).map((c) => c.name).join(', ');
  const txt = `👁 ${shown.name} · ${Math.max(0, Math.round(shown.health))} HP${shown !== t ? ` (${t.name} is out)` : ''}${foe ? ` · vs ${foe}` : ''}`;
  if (hud.set('specT', txt)) $('specName').textContent = txt;
}
initCheats({ G, NET });
const netEv = (...a) => { if (NET.on) NET.q.push(a); };
// party bots run on the host's device: what they do is sent in their own name
const talks = (c) => !!c && (c.isPlayer || !!c.nb);
const netEvC = (c, ...a) => { if (!NET.on || !c) return; if (c.isPlayer) NET.q.push(a); else if (c.nb) (c.nq ||= []).push(a); };
const netId = (c) => (!c ? 0 : c === G.player ? Online.myId : c.remote || c.nb || 0);
const r2 = (v) => Math.round(v * 100) / 100;
// Aurum: one gun, five modes. E switches; everyone sees the new mode through the loadout event.
function aurumMode(c) {
  if (!c || !c.alive || baseKey(c.weaponKey) !== 'aurum' || c.reloadT > 0) return;
  const nk = AURUM_MODES[(AURUM_MODES.indexOf(c.weaponKey) + 1) % AURUM_MODES.length], slot = c.slot, mags = { ...c.mags }, util = c.util, l = [...c.loadout];
  l[slot] = nk;
  c.setLoadout(l);
  for (const k in mags) if (k in c.mags) c.mags[k] = mags[k];
  c.util = util; c.slot = slot; c.switchT = 0.25; c.showWeapon();
  if (c.isPlayer) { vm.setup(c.loadout, c, c.wrap); vm.setWeapon(nk); hud.build(); Sound.play('equip', 0.7); hud.banner(WEAPONS[nk].name.split(': ')[1], "AUGUST'S WEAPON · press E to switch", '#ffd23f', 0.9); }
  if (NET.on) { netEv('lo', ...l); NET.sendT = 0; }
}
// Ghost mode hides you while you hold it, except for 1 second after each shot
const ghostOn = (c) => !!(c && c.weapon && c.weapon.ghost && performance.now() - (c.shotAt || 0) > 1000);
const invisMe = () => G.cheats.invis || ghostOn(G.player) || (G.player && G.player.vanishT > 0);
// Shadow Reaper: three powers on right click (or F). E switches between them.
const REAP = [['SHADOW STEP', 'teleport behind the enemy you look at'], ['BLINK AWAY', 'teleport far away from the closest enemy'], ['VANISH', 'turn invisible for 4 seconds']];
// Void Edge: three powers too. Both 1B weapons kill in one hit.
const VOIDM = [['VOID SLASH', 'a violet wave that cuts through everyone ahead'], ['RIFT DASH', 'dash forward and strike'], ['VOID BURST', 'a blast that hits everyone around you']];
const POWERS = { shadowreaper: { list: REAP, m: 'reapMode', icons: ['👤', '💨', '👻'] }, voidedge: { list: VOIDM, m: 'voidMode', icons: ['🌙', '⚡', '💥'] } };
// August's weapon: three small powers on top of its gun modes. X uses, Z switches. Each has a real cooldown.
const AUP = [['GOLD CLOAK', 'invisible for 2.5 seconds (shooting shows you)', 14], ['GOLD DASH', 'a quick dash where you look', 7], ['GOLD SHIELD', 'take 35% less damage for 3 seconds', 16]];
const AUPOW = { list: AUP, m: 'auMode', cd: 'aurCd', icons: ['👻', '💨', '🛡'], au: true };
const pwrSpec = (c) => c && (POWERS[c.weaponKey] || (baseKey(c.weaponKey) === 'aurum' ? AUPOW : null));
function auPowerMode(c) {
  if (!c || !c.alive || baseKey(c.weaponKey) !== 'aurum') return;
  c.auMode = ((c.auMode || 0) + 1) % AUP.length;
  if (c.isPlayer) { Sound.play('equip', 0.6); hud.banner(AUPOW.icons[c.auMode] + ' ' + AUP[c.auMode][0], AUP[c.auMode][1], '#ffd23f', 1.2); }
}
function auPower(c) {
  if (!c || !c.alive || baseKey(c.weaponKey) !== 'aurum' || G.phase !== 'fight') return;
  if (c.aurCd > 0) { if (c.isPlayer) Sound.play('empty', 0.4); return; }
  const m = c.auMode || 0;
  _tp.set(c.pos.x, c.pos.y + 1, c.pos.z); fx.emit(_tp, 26, { color: [0xffd23f, 0xfff3c0, 0xb8860b], speed: 2.6, up: 1, life: 0.6, size: 0.11, grav: -0.4 });
  if (m === 0) c.vanishT = 2.5;
  else if (m === 1) { aimBasis(c); c.dashDir = _f.clone(); c.dashDir.y = Math.min(c.dashDir.y, 0.2); c.dashT = DASH.time; c.slideT = 0; dashFx(c); }
  else c.shieldT = 3;
  c.aurCd = AUP[m][2];
  if (c.isPlayer) { Sound.play('dash', 0.7); vm.fire(m === 0 ? 'cloak' : m === 1 ? 'dash' : 'shield'); hud.banner(AUPOW.icons[m] + ' ' + AUP[m][0], '', '#ffd23f', 0.6); }
  netEv('dh');
}
function powerMode(c) {
  const P = c && POWERS[c.weaponKey];
  if (!P || !c.alive) return;
  c[P.m] = ((c[P.m] || 0) + 1) % P.list.length;
  if (c.isPlayer) { Sound.play('equip', 0.7); Sound.play('warble', 0.35); hud.banner(P.icons[c[P.m]] + ' ' + P.list[c[P.m]][0], P.list[c[P.m]][1], '#b46bff', 1.4); const b = $('pwrBox'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
}
const reaperMode = powerMode;
// the violet wave, dash and blast of Void Edge
// tap the power box on a phone to switch
addEventListener('pointerdown', (e) => { if (e.target && e.target.closest && e.target.closest('#pwrBox') && G.state === 'match' && G.player) { e.preventDefault(); if (POWERS[G.player.weaponKey]) powerMode(G.player); else if (e.target.closest('.pi,.pd')) auPowerMode(G.player); else auPower(G.player); } }, true);
function voidLine(o, d, len) { for (let i = 0.6; i < len; i += 0.55) { _tp.copy(o).addScaledVector(d, i); fx.emit(_tp, 3, { color: [0xd09aff, 0x8a3cff, 0xffffff], speed: 0.9, up: 0.2, life: 0.45, size: 0.11, grav: 0 }); } }
function voidRing(at, r) { for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; _tp.set(at.x + Math.cos(a) * r, at.y + 0.9, at.z + Math.sin(a) * r); fx.emit(_tp, 3, { color: [0xd09aff, 0x8a3cff, 0x1a0030], speed: 1.6, up: 0.8, life: 0.55, size: 0.12, grav: 0 }); } }
function voidFx(c, m) {
  if (m === 0) { aimBasis(c); _tq.set(c.pos.x, c.pos.y + 1.3, c.pos.z); const d = _f.clone().normalize(), hit = world.raycast(_tq, d, 18); voidLine(_tq.clone(), d, hit ? hit.t : 18); soundAt('zap', c.pos, 0.9); }
  else if (m === 2) { voidRing(c.pos, 2.5); voidRing(c.pos, 5); soundAt('thunder', c.pos, 0.8); }
}
function voidPower(c) {
  const m = c.voidMode || 0, w = c.weapon;
  if (m === 1) { // Rift Dash: the normal dash, then a strike
    aimBasis(c); c.dashDir = _f.clone(); c.dashT = DASH.time; c.slideT = 0; if (c.dashDir.y > 0.05) c.onGround = false;
    dashFx(c); reapFx(c.pos); c.ablCd = 3;
    if (c.isPlayer) { vm.fire('dash'); Sound.play('dash', 0.8); G.shake = Math.max(G.shake, 0.01); netEv('dh'); } else soundAt('dash', c.pos, 0.8);
    tryFire(c, true);
    return true;
  }
  aimBasis(c);
  const o = new THREE.Vector3(c.pos.x, c.pos.y + 1.3, c.pos.z), d = _f.clone().normalize(), fl = Math.hypot(d.x, d.z) || 1;
  let n = 0;
  for (const t of G.chars) {
    if (!t.alive || t === c || t.team === c.team) continue;
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, dist = Math.hypot(dx, dz);
    if (m === 0) { if (dist > 18) continue; const along = (dx * d.x + dz * d.z) / fl, side = Math.abs(dx * d.z - dz * d.x) / fl; if (along < 0 || side > 1.4) continue; }
    else if (dist > 5.5 || Math.abs(t.pos.y - c.pos.y) > 2.5) continue;
    _tq.set(t.pos.x, t.pos.y + 1.2, t.pos.z); if (!world.clear(o, _tq)) continue;
    const dir = new THREE.Vector3(dx, 0, dz).normalize(), at = new THREE.Vector3(t.pos.x, t.pos.y + 1.3, t.pos.z);
    fx.hitPuff(at, false); c.stats.hits++; applyDamage(t, w.dmg, c, w.key, false, dir, at); n++;
  }
  voidFx(c, m); if (c.isPlayer) vm.fire(m === 0 ? 'cast' : m === 1 ? 'dash' : 'slam'); c.ablCd = m === 0 ? 3 : 5; c.cool = Math.max(c.cool, 0.35); c.attackT = 0.3;
  if (c.isPlayer) { Sound.play(m === 0 ? 'zap' : 'thunder', 0.8); G.shake = Math.max(G.shake, m === 2 ? 0.02 : 0.01); hud.banner(VOIDM[m][0], n ? '' : 'missed', '#b46bff', 0.5); }
  netEv('vx', m);
  return true;
}
// kills with the two 1B weapons: the body bursts into violet void sparks
function voidKillFx(t) {
  const at = new THREE.Vector3(t.pos.x, t.pos.y + 1.1, t.pos.z);
  fx.emit(at, 70, { color: [0x8a3cff, 0xd09aff, 0x14001f, 0xffffff], speed: 5, up: 2.2, life: 0.9, size: 0.15, grav: -0.4 });
  voidRing(t.pos, 1.2); soundAt('doom', at, 0.7);
}
const _tp = new THREE.Vector3(), _tq = new THREE.Vector3();
function reapFx(at) { _tp.set(at.x, at.y + 1, at.z); fx.emit(_tp, 34, { color: [0x0a0012, 0x8a3cff, 0xd09aff, 0x000000], speed: 3.2, up: 1.4, life: 0.7, size: 0.13, grav: -0.6 }); }
function reapFoe(c, ahead) {
  aimBasis(c); let best = null, bs = 1e9; const fl = Math.hypot(_f.x, _f.z) || 1;
  for (const t of G.chars) {
    if (!t.alive || t === c || t.team === c.team) continue;
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz); if (d > 40 || d < 0.6) continue;
    let sc = d; if (ahead) { const dot = (dx * _f.x + dz * _f.z) / (d * fl); if (dot < 0.55) continue; sc = d * (1.7 - dot); }
    _tp.set(c.pos.x, c.pos.y + 1.4, c.pos.z); _tq.set(t.pos.x, t.pos.y + 1.4, t.pos.z); if (ahead && !world.clear(_tp, _tq)) continue;
    if (sc < bs) { bs = sc; best = t; }
  }
  return best;
}
function reapPower(c) {
  const m = c.reapMode || 0;
  if (m === 2) { c.vanishT = 4; reapFx(c.pos); if (c.isPlayer) { vm.fire('cloak'); Sound.play('dash', 0.7); hud.banner('VANISHED', 'Enemies cannot see you until you attack', '#b46bff', 1); } }
  else {
    const t = reapFoe(c, m === 0);
    if (!t) { if (c.isPlayer) { Sound.play('empty', 0.5); hud.banner(m === 0 ? 'NO TARGET' : 'NO ENEMY NEAR', '', '#b46bff', 0.6); } return false; }
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    reapFx(c.pos);
    if (m === 0) { // behind them, or in front if a wall is behind them
      _tq.set(t.pos.x, t.pos.y + 1.2, t.pos.z); _tp.set(t.pos.x + ux * 1.4, t.pos.y + 1.2, t.pos.z + uz * 1.4);
      const k = world.clear(_tq, _tp) ? 1.4 : -1.4; c.pos.set(t.pos.x + ux * k, t.pos.y + 0.05, t.pos.z + uz * k);
      c.yaw = Math.atan2(-(t.pos.x - c.pos.x), -(t.pos.z - c.pos.z));
    } else { // straight away from them, stopping before walls
      _tp.set(c.pos.x, c.pos.y + 1.2, c.pos.z); _tq.set(-ux, 0, -uz); const hit = world.raycast(_tp, _tq, 12), len = hit ? Math.max(0, hit.t - 0.8) : 12;
      c.pos.x -= ux * len; c.pos.z -= uz * len;
    }
    c.vel.set(0, 0, 0); c.dashT = 0; reapFx(c.pos);
    if (c.isPlayer) { Sound.play('dash', 0.8); G.shake = Math.max(G.shake, 0.012); vm.fire('dash'); hud.banner(REAP[m][0], '', '#b46bff', 0.5); }
  }
  c.ablCd = 4; netEv('dh');
  return true;
}
function safeLoadout(l) {
  return [0, 1, 2, 3].map((s) => { const id = l && l[s]; return WEAPON_ITEMS.some((w) => w.id === baseKey(id) && w.slot === s) ? id : WEAPON_ITEMS.find((w) => w.slot === s && w.price === 0).id; });
}
function safeAvatar(av) {
  const o = {};
  for (const s of AV_SLOTS) if (av && typeof av[s] === 'string' && (av[s] === 'none' || AV_BY_ID[av[s]])) o[s] = av[s];
  return o;
}

// a bot's body: the same name always gives the same look (on every device), lo = its loadout
function botChar(name, team, lo) {
  return seeded(name, () => {
    const look = resolveAvatar(G.gameMode === 'xmas' ? { ...randomAvatar(), hat: 'h_santa' } : randomAvatar(), G.gameMode !== 'xmas' && Math.random() < 0.12 ? pick(OUTFITS.slice(1).filter((o) => !o.top)) : null), wrap = Math.random() < 0.3 ? pick(WRAPS.filter((w) => w.price < 9999)) : WRAPS[0], l = typeof lo === 'function' ? lo() : lo, sk = {};
    for (const k of l) if (Math.random() < 0.2) { const g = GUN_SKINS.filter((s) => s.weapon === k && s.price < 5000); if (g.length) sk[k] = pick(g).id; }
    const ch = new Character({ name, team, avatar: look, wrap, skins: sk, loadout: l });
    ch.finisher = Math.random() < 0.3 ? pick(FINISHERS).id : 'none';
    return ch;
  });
}
// bots for a party match: the host picks names and loadouts, everyone builds the same bots
function partyBots(n) { return pickBots(n).map((b) => ({ n: b.name, l: b.level, lo: botLoadout(Math.max(b.level, b.level * 2.2)) })); }
const TEAM_COL = { A: '🔵', B: '🔴', C: '🟣' };
function startMatch(online, rankedBots) {
  $('mmBox').classList.add('hidden');
  if (G.banned) { $('banScreen').classList.remove('hidden'); return; }
  clearMatch();
  Sound.unlock();
  if (online) G.gameMode = 'duel';
  G.ffaWinner = null;
  NET.on = NET.was = !!online;
  NET.ranked = online ? !!(online.ranked && online.mid) : !!rankedBots && G.gameMode === 'duel'; G.rankedDone = false;
  if (NET.ranked && !online) G.mode = 1;
  NET.mid = online && online.mid ? String(online.mid) : null; NET.cheat = new Map();
  NET.q = []; NET.sendT = 0; NET.remotes = new Map(); NET.bots = new Map(); NET.teams = online ? online.teams : null; NET.map = { A: 'A', B: 'B' }; NET.unmap = { A: 'A', B: 'B' }; G.three = false;
  if (online && MAPS[online.map]) G.mapId = online.map;
  G.toWin = online && [3, 5, 7].includes(online.win) ? online.win : 5;
  if (!online && G.gameMode === 'xmas' && MAPS.iceberg) G.mapId = 'iceberg'; // Snow Brawl is always on the snowy map
  world.load(lobby() ? 'lobby' : range() ? 'range' : G.mapId);
  const roster = pickBots(12);
  G.botChat = null;
  const me = (Net.me && Net.me.name) || 'You';
  const player = new Character({ name: me, team: 'A', outfit: outfitById(Equip.outfit), avatar: resolveAvatar(Equip.avatar, outfitById(Equip.outfit)), wrap: wrapById(Equip.wrap), wraps: { ...Equip.wraps }, skins: { ...Equip.skins }, charm: charmById(Equip.charm), aura: auraById(Equip.aura), paura: playerAura(Equip.paura), loadout: [...Equip.loadout], isPlayer: true });
  if (player.paura && !(online && online.spec)) { G.myAura = new PlayerAura(player.paura.id, true); scene.add(G.myAura.root); }
  player.level = Profile.level || 0;
  player.finisher = Equip.finisher;
  player.owner = Profile.admin;
  player.verified = Profile.admin || Profile.verified;
  vm.setup(player.loadout, player, player.wrap);
  G.player = player;
  if (online) {
    const myId = online.spec ? null : Online.myId;
    NET.localTeam = online.spec ? online.teams[online.want] || 'A' : online.teams[myId];
    player.spawnTeam = NET.localTeam;
    // your own team is always A on your screen, the others are B (and C in three-team modes)
    const real = [...new Set(Object.values(online.teams))].filter((t) => ['A', 'B', 'C'].includes(t)).sort(), others = real.filter((t) => t !== NET.localTeam);
    NET.map = { [NET.localTeam]: 'A' }; others.forEach((t, i) => (NET.map[t] = i ? 'C' : 'B'));
    NET.unmap = {}; for (const k in NET.map) NET.unmap[NET.map[k]] = k;
    G.three = others.length > 1;
    const ids = Object.keys(online.teams).map(Number).sort((a, b) => a - b), botsIn = online.bots && typeof online.bots === 'object' ? online.bots : {};
    for (const id of ids) {
      if (id === myId) { G.chars.push(player); continue; }
      const team = NET.map[online.teams[id]] || 'B';
      const bi = id < 0 && botsIn[id];
      if (bi) { // party bots: the host runs them, everyone else sees them like players
        const lo = safeLoadout(Array.isArray(bi.lo) ? bi.lo : []), c = botChar(String(bi.n || 'Bot').slice(0, 20), team, lo);
        c.level = clamp(+bi.l || 0, 0, 999); c.spawnTeam = online.teams[id]; c.isBot = true;
        if (Online.isHost && !online.spec) { c.nb = id; NET.bots.set(id, c); G.bots.push(new Bot(c, skillFromLevel(c.level * 2.2, botDiff()))); }
        else { c.remote = id; NET.remotes.set(id, c); }
        G.chars.push(c); makeTag(c, team === 'A');
        continue;
      }
      const m = online.spec ? online.spec.get(id) : Online.party && Online.party.members.get(id);
      if (!m) continue;
      const wr = {}; if (m.wraps && typeof m.wraps === 'object') for (const k in m.wraps) if (WEAPONS[k] && typeof m.wraps[k] === 'string') wr[k] = m.wraps[k];
      const sk = {}; if (m.skins && typeof m.skins === 'object') for (const k in m.skins) if (WEAPONS[k] && /^ws_[a-z]+_[a-z]+$/.test(m.skins[k])) sk[k] = m.skins[k];
      const c = new Character({ name: String(m.name || 'Player').slice(0, 20), team, outfit: outfitById(m.outfit), avatar: resolveAvatar(safeAvatar(m.avatar), outfitById(m.outfit)), wrap: wrapById(m.wrap), wraps: wr, skins: sk, charm: charmById(m.charm), aura: auraById(m.aura), paura: playerAura(m.paura), loadout: safeLoadout(m.loadout) });
      c.level = clamp(+m.level || 0, 0, 999);
      c.finisher = FINISHERS.some((f) => f.id === m.finisher) ? m.finisher : 'none';
      c.myCharm = typeof m.myCharm === 'string' ? m.myCharm : null;
      c.spawnTeam = online.teams[id];
      c.remote = id;
      c.owner = !!m.owner;
      c.verified = !!(m.verified || m.owner);
      G.chars.push(c);
      NET.remotes.set(id, c);
      makeTag(c, team === 'A');
    }
    const cnt = { A: 0, B: 0, C: 0 };
    for (const c of G.chars) cnt[c.team]++;
    G.mode = clamp(Math.max(cnt.A, cnt.B, cnt.C), 1, 3);
  } else {
    G.chars.push(player);
    const addBot = (team) => {
      // one of the 200 regulars: always the same look and level (around 20). They play like an average player
      // (a bit softer while you are new, and in ranked they get harder when your rank goes up)
      const b = roster.pop(), level = b.level, skill = Math.max(Math.min(level * 2.2, (Profile.level || 0) + 18), NET.ranked ? Math.min(150, ((Profile.rp || 0) / 3600) * 110) : 0);
      const df = NET.ranked ? 'normal' : botDiff(), c = botChar(b.name, team, () => botLoadout(Math.max(level, skill), df));
      c.level = level; c.botP = b;
      G.chars.push(c);
      const bt = new Bot(c, skillFromLevel(skill, df)); c.iq = bt.d.iq; bt.kit = () => botLoadout(Math.max(level, skill), df); G.bots.push(bt);
      makeTag(c, team === 'A');
    };
    if (lobby()) addPads(); else if (range()) addDummies();
    else if (ffa()) for (let i = 0; i < 5; i++) addBot('B' + i);
    else {
      for (let i = 1; i < G.mode; i++) addBot('A');
      for (let i = 0; i < G.mode; i++) addBot('B');
    }
    if (G.gameMode === 'gungame') for (const c of G.chars) { c.gg = 0; c.setLoadout(ggLoadout(0)); }
    if (G.gameMode === 'sniper') for (const c of G.chars) c.setLoadout(SNIPER_LO);
  }
  for (const c of G.chars) scene.add(c.root);
  if (!online && !range()) { const bc = G.botChat = new BotChat((n, t) => addPartyChat(n, t, false, 0, 'gameChatLog'), (x) => G.botChat === x && (G.state === 'match' || G.state === 'results'), () => G.chars, () => ({ map: world.def && world.def.name, score: G.score, gun: G.player && G.player.weaponKey })); setTimeout(() => { if (G.botChat === bc) { bc.event('start', null, 0.85); setTimeout(() => { if (G.botChat === bc) { bc.last = -1e9; bc.event('start', null, 0.5); } }, 2500); } }, 900); }
  G.score = { A: 0, B: 0, C: 0 };
  G.round = 0;
  G.matchOver = false;
  player.stats = { kills: 0, deaths: 0, dmg: 0, shots: 0, hits: 0, heads: 0, wk: {} };
  G.matchStart = performance.now();
  if (NET.ranked && NET.mid) Net.rankedStart(NET.mid);
  G.state = 'match';
  $('menu').classList.add('hidden');
  $('results').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('hud').classList.remove('hidden');
  hud.build();
  $('killfeed').innerHTML = '';
  $('gameChatLog').innerHTML = '';
  closeChat(); closeDM(); syncCheats();
  addPartyChat('', isTouch ? 'Tap 💬 to chat.' : Profile.admin ? 'Press / to chat or write a command, like /fly. Press P for the AP list.' : 'Press / to chat. Write /w and a friend\'s name to message them.', true, 0, 'gameChatLog');
  nextRound();
  warmup();
  applyCharShadows();
  if (online && online.spec) { specBegin(online); return; }
  if (online) chatSys(`Party match: ${['A', 'B', 'C'].map((t) => G.chars.filter((c) => c.team === t).length).filter((n) => n).join('v')}${NET.bots.size || [...NET.remotes.keys()].some((i) => i < 0) ? ' (with bots)' : ''}.`);
  G.paused = !isTouch;
  if (!isTouch) requestLock();
}

function nextRound() {
  G.round++;
  debris.clear();
  fx.clear();
  for (const n of [...G.nades, ...G.rockets]) freeMesh(n.mesh);
  G.nades = []; G.rockets = []; G.blind = 0;
  clearProjs(); clearZones(); PW.clear(); AR.clear(); ribbons.clear();
  const order = { A: 0, B: 0, C: 0 };
  for (const c of G.chars) {
    const st = c.spawnTeam || c.team;
    const list = world.spawns[st] || thirdSpawns();
    c.resetForRound(c.home ? homeSpawn(c) : ffa() ? ffaSpawn(c) : list[order[st]++ % list.length]);
    c.net = null; c.snaps = null;
    if (c.tag) { c.tag.sp.visible = true; c.tag.hp = -1; drawTag(c); }
  }
  for (const c of G.chars) if (c.adm && c.adm.jail) c.adm.jail.copy(c.pos);
  if (G.povChar) { G.povChar = null; }
  G.killer = null;
  for (const c of G.chars) c.emote = null;
  closeEmoteMenu();
  // they try other weapons between rounds, like players do
  if (!NET.on && G.round > 1 && G.gameMode !== 'gungame' && G.gameMode !== 'sniper') for (const b of G.bots) if (b.kit && Math.random() < 0.55) { b.c.setLoadout(b.kit()); b.c.power = null; }
  for (const b of G.bots) b.reset();
  const p = G.player;
  vm.setWeapon(p.weaponKey);
  recoil.reset(); G.roundKills = 0; G.lastHit = null; G.punch = 0;
  if (G.round === 1) { medalsReset(true); G.nemesis = null; }
  hideMedals();
  G.recoilP = G.recoilY = 0; G.bloom = 0; G.stepOff = 0; G.eyeOff = p.eyeY; G.killer = null;
  const pickFirst = G.round === 1 && canPickLoadout() && !range() && !SPEC.on; // the first round starts with picking your weapons
  G.phase = 'countdown'; G.phaseT = pickFirst ? 12 : 3; G.lastCount = -1; G.roundTime = 0; G.frozen = true;
  if (pickFirst) toggleLoadoutMenu(true);
  hud.banner('ROUND ' + G.round, G.score.A === 4 && G.score.B === 4 ? 'MATCH POINT — BOTH TEAMS' : G.score.A === 4 || G.score.B === 4 ? 'MATCH POINT' : 'GET READY', '#fff', 1.2);
}

// the third team starts on the side of the map, halfway between the other two
function thirdSpawns() {
  const a = world.spawns.A[0], b = world.spawns.B[0], y = a.y, w = Math.abs(a.z - b.z) * 0.42;
  let best = null;
  for (const s of [1, -1]) { _o.set(0, y + 1, 0); _d.set(s, 0, 0); const h = world.raycast(_o, _d, w); const x = s * (h ? Math.max(2, h.t - 1.5) : w); if (!best || Math.abs(x) > Math.abs(best)) best = x; }
  return [0, -3, 3].map((dz) => ({ x: best, y, z: dz, yaw: best > 0 ? Math.PI / 2 : -Math.PI / 2 }));
}
const scoreTxt = () => (G.three ? `${G.score.A} - ${G.score.B} - ${G.score.C}` : `${G.score.A} - ${G.score.B}`);
function endRound(winner, fromNet) {
  if (G.phase !== 'fight' && !(fromNet && G.phase === 'countdown')) return;
  G.phase = 'roundEnd';
  G.phaseT = 3.2;
  G.frozen = false;
  if (winner && !fromNet) G.score[winner]++;
  if (winner === 'A' && !NET.on && G.player && G.player.alive) { G.slowT = 0.75; G.punch = (G.punch || 0) - 6; }
  if (NET.on && !fromNet) {
    const sc = {}; for (const k in NET.unmap) sc[NET.unmap[k]] = G.score[k] || 0;
    netEv('re', winner ? NET.unmap[winner] || null : null, sc.A || 0, sc.B || 0, G.round, sc);
    NET.sendT = 0;
  }
  const top = Math.max(G.score.A, G.score.B, G.score.C || 0);
  const won = winner === 'A';
  if (G.botChat && winner && !ffa()) { if (top >= G.toWin) G.botChat.end(won); else { const b = pick(G.chars.filter((c) => c.botP)); if (b) G.botChat.event(b.team === winner ? 'roundWin' : 'roundLose', b, 0.35); } }
  for (const c of G.chars) if (!c.isPlayer && !c.remote && c.alive && c.team === winner && Math.random() < 0.6) setTimeout(() => { if (c.alive && G.phase === 'roundEnd') c.emote = { id: pick(EMOTES).id, t: 0 }; }, 400 + Math.random() * 900);
  if (top >= G.toWin) {
    G.matchOver = true;
    G.phaseT = 5.2;
    startMvp(winner);
    hud.banner(G.score.A >= G.toWin ? 'VICTORY' : 'DEFEAT', scoreTxt(), G.score.A >= G.toWin ? '#ffd23f' : '#ff5a5a', 3);
    Sound.play(G.score.A >= G.toWin ? 'win' : 'lose', 0.9);
  } else if (!winner) {
    hud.banner('DRAW', 'NOBODY SCORES', '#fff', 2.5);
  } else {
    hud.banner(won ? 'ROUND WON' : 'ROUND LOST', scoreTxt(), won ? '#5fb2ff' : '#ff5a5a', 2.6);
    Sound.play(won ? 'win' : 'lose', 0.6);
  }
}

// ---------------------------------------------------------------- the end of a match: the camera flies around the MVP, who celebrates
function startMvp(team, c) {
  const list = team ? G.chars.filter((x) => x.team === team) : [];
  c ||= list.sort((a, b) => b.stats.kills - a.stats.kills || b.stats.dmg - a.stats.dmg)[0];
  if (!c) return;
  setTimeout(() => {
    if (G.state !== 'match' || !G.matchOver || G.mvp || !G.chars.includes(c)) return;
    c.dying = null; c.root.rotation.x = c.root.rotation.z = 0; c.slideT = 0; c.vel.set(0, 0, 0); c.pitch = 0; c.root.visible = true;
    if (!c.alive && c === G.player && G.deathPos) c.pos.copy(G.deathPos);
    // turn them to the side with the most room for the camera
    let best = -1, yaw = c.yaw; _o.set(c.pos.x, c.pos.y + 1.5, c.pos.z);
    for (let i = 0; i < 12; i++) { const y = c.yaw + (i * Math.PI) / 6; let room = 9; for (const o of [-0.6, 0, 0.6, 0.9]) { const a = y + Math.PI + 0.15 + o; _d.set(Math.sin(a), 0.02, Math.cos(a)); const h = world.raycast(_o, _d, 6); if (h) room = Math.min(room, h.t); } if (room > best + 0.4) { best = room; yaw = y; } }
    G.mvp = { c, t: 0, yaw, e: { id: pick(EMOTES.filter((e) => !/sit|sleep|lie|dead/.test(e.id))).id, t: 0 } }; G.frozen = true;
    for (const x of G.chars) if (x !== c && x.team === c.team && x.alive && !x.remote && !x.isPlayer) x.emote = { id: pick(EMOTES).id, t: 0 };
    const el = $('mvpTag'); el.innerHTML = `<small>⭐ MVP</small><b>${esc(c.name)}</b><span>${c.stats.kills} elimination${c.stats.kills === 1 ? '' : 's'}${c.stats.heads ? ' · ' + c.stats.heads + ' headshots' : ''}</span><i>SPACE to skip</i>`; el.classList.remove('hidden'); document.body.classList.add('mvp');
    fx.emit(new THREE.Vector3(c.pos.x, c.pos.y + 2.4, c.pos.z), 60, { color: [0xffd23f, 0xff5ad0, 0x5ad0ff, 0xffffff], speed: 5, up: 3, life: 2.2, size: 0.09, grav: 5 });
  }, 1300);
}
function endMvp() { if (!G.mvp) return; G.mvp.c.emote = null; G.mvp = null; $('mvpTag').classList.add('hidden'); document.body.classList.remove('mvp'); }
function mvpCam(dt) {
  const m = G.mvp, c = m.c, k = Math.min(1, (m.t += dt) / 3.8), e = 1 - Math.pow(1 - k, 2), a = m.yaw + Math.PI + 0.9 - e * 1.5, r = 5.2 - e * 1.7;
  c.yaw = m.yaw; c.root.visible = true; c.emote = m.e; if (!c.alive) { c.vel.set(0, 0, 0); c.animate(dt); }
  const vs = c.vis || 1, rr = r * vs;
  _o.set(c.pos.x, c.pos.y + 1.5 * vs, c.pos.z); _e.set(c.pos.x + Math.sin(a) * rr, c.pos.y + (0.9 + e * 0.9) * vs, c.pos.z + Math.cos(a) * rr); _d.subVectors(_e, _o); const len = _d.length(); _d.divideScalar(len);
  const hit = world.raycast(_o, _d, len); if (hit) _e.copy(_o).addScaledVector(_d, Math.max(2.2, hit.t - 0.25));
  if (!m.on) { m.on = true; camera.position.copy(_e); } else camera.position.lerp(_e, 1 - Math.exp(-9 * dt));
  camera.up.set(0, 1, 0); camera.lookAt(c.pos.x, c.pos.y + 1.25 * vs, c.pos.z);
  if (Math.abs(camera.fov - 55) > 0.01) { camera.fov = G.fovBase = 55; camera.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------- game modes: Free For All + Gun Game (vs bots, with respawns)
const FFA_GOAL = 15, FFA_TIME = 300;
const GUN_LADDER = ['rifle', 'shotgun', 'lynx', 'sniper', 'glacier', 'revolver', 'bow', 'exogun', 'energy', 'crossbow', 'starstaff', 'lastshot', 'knife'];
// ---------------------------------------------------------------- TRAINING RANGE + TUTORIAL
const DUMMY_SPOTS = [[4, 32], [4, 22], [4, 2], [4, -18], [4, -38], [14, 22, 5], [14, 2, 6], [-12, -20.5]];
const rangeObjs = [];
function addDummies() {
  DUMMY_SPOTS.forEach(([x, z, move], i) => {
    const c = new Character({ name: move ? 'Moving' : 'Dummy', team: 'B', avatar: resolveAvatar({ ...AV_DEFAULT, shirt: 's_plain_red', face: 'f_smile' }), wrap: WRAPS[0], loadout: ['rifle', 'pistol', 'knife', 'grenade'] });
    c.home = { x, z, y: i === 7 ? 3.05 : 0, yaw: Math.PI }; c.move = move || 0; c.level = 0; c.isDummy = true;
    G.chars.push(c);
    makeTag(c, false);
  });
  // distance signs
  [[32, '10 m'], [22, '20 m'], [2, '40 m'], [-18, '60 m'], [-38, '80 m']].forEach(([z, t]) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    const g = cv.getContext('2d'); g.fillStyle = 'rgba(13,17,23,.85)'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#fff'; g.font = '900 64px Rubik, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 50);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthWrite: false }));
    sp.scale.set(2.4, 0.9, 1); sp.position.set(-0.5, 3.4, z); scene.add(sp); rangeObjs.push(sp);
  });
  $('rangeInfo').classList.remove('hidden'); document.body.classList.add('in-range');
  $('rangeInfo').innerHTML = `🎯 <b>TRAINING RANGE</b> · ${isTouch ? 'tap 🔫' : 'press <b>M</b>'} to try ANY weapon · ${isTouch ? '⏸' : 'ESC'} to leave<br><span id="rangeHit">Shoot a dummy!</span>`;
}
// ---------------------------------------------------------------- the hub lobby: pads you walk onto
const VIO = 0x8a5cff, GLD = 0xf7b52c, PADS = [
  { x: -20, z: 18, c: VIO, t: '1v1 DUEL', go: () => padPlay('duel', 1) },
  { x: -20, z: 8.5, c: VIO, t: '2v2 DUEL', go: () => padPlay('duel', 2) },
  { x: -20, z: -1, c: VIO, t: '3v3 DUEL', go: () => padPlay('duel', 3) },
  { x: -20, z: -10.5, c: VIO, t: 'RANKED 1v1', go: () => padPlay('duel', 1, true) },
  { x: -20, z: -20, c: VIO, t: 'PRIVATE SERVER', go: () => { toMenu(); setTab('play'); const b = $('psOpen'); if (b) b.click(); } },
  { x: 20, z: 18, c: GLD, t: 'FREE FOR ALL', go: () => padPlay('ffa') },
  { x: 20, z: 8.5, c: GLD, t: 'GUN GAME', go: () => padPlay('gungame') },
  { x: 20, z: -1, c: GLD, t: 'SNIPER ONLY', go: () => padPlay('sniper', 1) },
  { x: 20, z: -10.5, c: GLD, t: 'SNOW BRAWL', go: () => padPlay('xmas') },
  { x: 20, z: -20, c: GLD, t: 'GIFTS', go: () => { toMenu(); setTab('gift'); } },
  { x: -6.75, z: 28, c: VIO, t: 'WEAPONS', w: 2.9, go: () => { toMenu(); setTab('loadout'); } },
  { x: 6.75, z: 28, c: GLD, t: 'SHOP', w: 2.9, go: () => { toMenu(); setTab('shop'); } },
  { x: 0, z: -34.2, c: 0x9fd4ff, t: 'TRAINING RANGE', w: 5.7, d: 4.7, go: () => startRange(false) },
];
// a soft curtain of light around the edge of a pad, and a square that fills up while you stand on it
let curtainTex = null;
function curtain() {
  if (curtainTex) return curtainTex;
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 64, 0, 0);
  gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.18, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  return (curtainTex = new THREE.CanvasTexture(c));
}
function addPads() {
  G.pads = PADS.map((d) => {
    const w = d.w || 5.9, dp = d.d || w, grp = new THREE.Group(), y0 = d.w ? 0.13 : 0.22, pos = [], uv = [];
    grp.position.set(d.x, y0, d.z);
    const q = (ax, az, bx, bz) => { for (const [x, z, y] of [[ax, az, 0], [bx, bz, 0], [bx, bz, 1], [ax, az, 0], [bx, bz, 1], [ax, az, 1]]) { pos.push(x, y, z); uv.push(0.5, y); } }, X = w / 2 + 0.02, Z = dp / 2 + 0.02;
    q(-X, -Z, X, -Z); q(X, -Z, X, Z); q(X, Z, -X, Z); q(-X, Z, -X, -Z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: d.c, map: curtain(), transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.5, dp - 0.5), new THREE.MeshBasicMaterial({ color: d.c, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.03; fill.visible = false; fill.renderOrder = 2;
    beam.renderOrder = 4; grp.add(beam, fill); scene.add(grp); rangeObjs.push(grp);
    return { ...d, w, dp, grp, beam, fill, t0: 0 };
  });
  $('rangeInfo').classList.remove('hidden'); document.body.classList.add('in-range');
  $('rangeInfo').innerHTML = ''; plazaBoard();
}
function updatePads(dt) {
  const p = G.player; if (!p || !G.pads) return;
  const now = performance.now() / 1000; let at = null;
  for (const d of G.pads) {
    const inside = p.alive && Math.abs(p.pos.x - d.x) < d.w / 2 && Math.abs(p.pos.z - d.z) < d.dp / 2 && p.pos.y < 1.2;
    d.t0 = inside ? d.t0 + dt : Math.max(0, d.t0 - dt * 3);
    const k = Math.min(1, d.t0 / 1.3), e = k * k * (3 - 2 * k), near = Math.max(0, 1 - Math.hypot(p.pos.x - d.x, p.pos.z - d.z) / 14);
    if (inside) at = { d, k };
    d.fill.visible = k > 0.01; if (d.fill.visible) { d.fill.scale.setScalar(Math.max(0.02, e)); d.fill.material.opacity = 0.35 + 0.25 * e; }
    d.beam.scale.y = 0.55 + 0.35 * near + 1.5 * e + Math.sin(now * 1.8 + d.x + d.z) * 0.05;
    d.beam.material.opacity = 0.16 + 0.2 * near + 0.45 * e;
    if (k >= 1 && !d.fired) { d.fired = true; Sound.play('win', 0.5); setTimeout(() => { if (lobby()) d.go(); }, 150); }
    if (!inside) d.fired = false;
  }
  const el = $('padBar'); if (el) { el.classList.toggle('hidden', !at); if (at) { if (G.padAt !== at.d.t) { G.padAt = at.d.t; $('padName').textContent = at.d.t; el.style.setProperty('--pc', '#' + at.d.c.toString(16).padStart(6, '0')); } $('padFill').style.transform = `scaleX(${at.k.toFixed(3)})`; } else G.padAt = null; }
}
// the scoreboard cube over the Rift Core: real leaderboards (most wins on the front, best win streaks on the back)
let boardTex = null, boardCv = null;
function drawBoard(rows) {
  if (!boardCv) { boardCv = document.createElement('canvas'); boardCv.width = 2048; boardCv.height = 472; boardTex = new THREE.CanvasTexture(boardCv); boardTex.flipY = false; boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = 8; }
  const g = boardCv.getContext('2d');
  [['wins', 'MOST WINS', '#f7b52c', 'wins'], ['streak', 'BEST WIN STREAKS', '#a98bff', 'in a row']].forEach(([k, title, col, unit], i) => {
    const X = i * 1024, r = rows && rows[k]; g.fillStyle = '#0e1626'; g.fillRect(X, 0, 1024, 472); g.fillStyle = '#17233b'; g.fillRect(X + 14, 14, 996, 82); g.fillStyle = col; g.fillRect(X + 14, 96, 996, 6);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = "54px 'Lilita One', Rubik, Arial"; g.fillText(title, X + 42, 58); g.textAlign = 'right'; g.fillStyle = col; g.font = "800 30px Rubik, Arial"; g.fillText('TOP 5', X + 984, 58);
    for (let n = 0; n < 5; n++) {
      const y = 140 + n * 66, x = r && r[n]; g.fillStyle = n % 2 ? '#121d32' : '#16233b'; g.fillRect(X + 14, y - 29, 996, 58); g.textAlign = 'left'; g.font = "44px 'Lilita One', Rubik, Arial"; g.fillStyle = ['#ffd257', '#dfe6f3', '#e2995c', '#8fa3c7', '#8fa3c7'][n]; g.fillText(String(n + 1), X + 44, y + 2);
      g.fillStyle = x ? '#f3f6ff' : '#4c5f85'; g.fillText(x ? String(x.name).slice(0, 18) : '- - -', X + 112, y + 2); if (x) { g.textAlign = 'right'; g.fillStyle = col; g.fillText(Number(x.value).toLocaleString(), X + 870, y + 2); g.font = "700 24px Rubik, Arial"; g.fillStyle = '#8fa3c7'; g.fillText(unit, X + 984, y + 4); }
    }
  });
  boardTex.needsUpdate = true; if (world.stage && world.stage.userData.u.uBoard) world.stage.userData.u.uBoard.value = boardTex;
}
let boardAt = 0, boardRows = null;
function plazaBoard() {
  drawBoard(boardRows); (document.fonts && document.fonts.load ? document.fonts.load("44px 'Lilita One'").catch(() => {}) : Promise.resolve()).then(() => lobby() && drawBoard(boardRows));
  if (performance.now() < boardAt) return; boardAt = performance.now() + 60000;
  Promise.all([Net.board('wins'), Net.board('streak')]).then(([a, b]) => { if (a || b) { boardRows = { wins: a && a.rows, streak: b && b.rows }; if (lobby()) drawBoard(boardRows); } }).catch(() => {});
}
world.onStage = (id) => { if (id === 'lobby') drawBoard(boardRows); $('stageWait').classList.add('hidden'); };
function padPlay(mode, n, ranked) {
  toMenu(); setTab('play');
  const b = document.querySelector(`#gameSeg [data-v="${mode}"]`); if (b) b.click();
  if (n) { const m = document.querySelector(`#modeSeg [data-v="${n}"]`); if (m) m.click(); }
  if (mode === 'duel') { $('rankedChk').checked = !!ranked; $('rankedChk').onchange(); $('findBtn').onclick(); }
  else startMatch();
}
function startLobby() {
  G.prevMode = range() || lobby() ? G.prevMode : G.gameMode;
  $('menu').classList.add('hidden');
  G.gameMode = 'lobby';
  startMatch();
  G.phaseT = 0.4;
}
const homeSpawn = (c) => ({ x: c.home.x, y: c.home.y, z: c.home.z, yaw: c.home.yaw });
let rangeTot = { dmg: 0, n: 0, t0: 0 };
function rangeHit(t, amount, head, wkey) {
  const d = Math.hypot(t.pos.x - G.player.pos.x, t.pos.z - G.player.pos.z);
  const now = performance.now();
  if (now - rangeTot.t0 > 2500) rangeTot = { dmg: 0, n: 0, t0: now };
  rangeTot.dmg += amount; rangeTot.n++; t.hurtAt = now;
  const el = $('rangeHit');
  if (el) el.innerHTML = `Last hit: <b>${Math.round(amount)}</b> damage${head ? ' · <b class="hs">HEADSHOT</b>' : ''} · ${Math.round(d)} m · ${WEAPONS[wkey] ? WEAPONS[wkey].name : ''} · combo ${Math.round(rangeTot.dmg)}`;
  tutEvent('hit', { head });
}
function updateRange(dt) {
  const p = G.player;
  if (lobby()) updatePads(dt);
  for (const c of G.chars) {
    if (!c.alive && c.respawnT > 0) { c.respawnT -= dt; if (c.respawnT <= 0) respawn(c); }
    if (c.isDummy && c.alive) {
      c.health = Math.min(100, c.health + (c.health < 100 && performance.now() - (c.hurtAt || 0) > 3000 ? 40 * dt : 0));
      if (c.move) { const ph = G.roundTime * 1.1 + c.home.z; const nx = c.home.x + Math.sin(ph) * c.move; c.vel.set((nx - c.pos.x) / Math.max(dt, 1e-3), 0, 0); c.pos.x = nx; }
      c.yaw = Math.PI; c.onGround = true;
    }
  }
  // grenades and other utility come back by themselves
  const u = WEAPONS[p.loadout[3]];
  if (u && u.count && p.util < u.count) { p.utilRe = (p.utilRe || 0) + dt; if (p.utilRe > 3) { p.utilRe = 0; p.util++; hud.build(); } }
  updateTutorial(dt);
}
function clearRange() {
  for (const o of rangeObjs) { scene.remove(o); if (o.material && o.material.map) o.material.map.dispose(); }
  rangeObjs.length = 0;
  $('rangeInfo').classList.add('hidden'); $('tutBox').classList.add('hidden'); document.body.classList.remove('in-range');
  G.tut = null;
  if (G.gameMode === 'range' || G.gameMode === 'lobby') G.gameMode = G.prevMode || 'duel';
}
function startRange(tutorial) {
  G.prevMode = range() ? G.prevMode : G.gameMode;
  G.gameMode = 'range';
  startMatch();
  G.phaseT = 1.2;
  if (tutorial) startTutorial();
}
// step-by-step tutorial for new players
const TUT = [
  { pc: 'Move with <b>W A S D</b> to the green circle', touch: 'Move with the <b>left side</b> of the screen to the green circle', ev: 'spot' },
  { pc: 'Press <b>SPACE</b> to jump', touch: 'Tap <b>JUMP</b>', ev: 'jump' },
  { pc: 'Hold <b>SHIFT</b> to sprint, then press <b>C</b> to slide', touch: 'Run, then tap <b>SLIDE</b>', ev: 'slide' },
  { pc: '<b>Right click</b> to aim, <b>left click</b> to shoot a dummy', touch: 'Tap <b>AIM</b>, then hold <b>FIRE</b> to shoot a dummy', ev: 'hit' },
  { pc: 'Get a <b>headshot</b> (aim at the head)', touch: 'Get a <b>headshot</b> (aim at the head)', ev: 'head' },
  { pc: 'Press <b>3</b> for your knife and knife a dummy (walk up to it)', touch: 'Tap the <b>knife</b> at the bottom and knife a dummy', ev: 'melee' },
  { pc: 'Throw a grenade: press <b>G</b>', touch: 'Throw a grenade: tap <b>💣</b>', ev: 'nade' },
  { pc: 'Press <b>M</b> and pick any weapon to try', touch: 'Tap <b>🔫</b> and pick any weapon to try', ev: 'pick' },
];
function startTutorial() {
  G.tut = { step: 0, t: 0 };
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 8, 40), new THREE.MeshBasicMaterial({ color: 0x3cff6a }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(-4, 0.1, 30); scene.add(ring); rangeObjs.push(ring); G.tut.ring = ring;
  showTut();
}
function showTut() {
  const t = G.tut, b = $('tutBox');
  b.classList.remove('hidden');
  if (t.step >= TUT.length) {
    b.innerHTML = `<b class="tt">🎉 TUTORIAL DONE!</b><span>You're ready. Press FIND MATCH in the menu to play real players!</span>`;
    try { localStorage.setItem('rv_tut', '1'); } catch {}
    $('tutBtn').classList.remove('new');
    hud.banner('TUTORIAL COMPLETE!', 'GOOD LUCK OUT THERE', '#3cff6a', 2.5); Sound.play('win', 0.7);
    setTimeout(() => b.classList.add('hidden'), 6000);
    G.tut = null;
    return;
  }
  b.innerHTML = `<small>STEP ${t.step + 1} / ${TUT.length}</small><b class="tt">${isTouch ? TUT[t.step].touch : TUT[t.step].pc}</b><button class="btn small ghost" id="tutSkip">SKIP TUTORIAL</button>`;
  $('tutSkip').onclick = () => { try { localStorage.setItem('rv_tut', '1'); } catch {} b.classList.add('hidden'); G.tut = null; };
  if (t.ring) t.ring.visible = TUT[t.step].ev === 'spot';
}
function tutEvent(ev, d = {}) {
  const t = G.tut;
  if (!t || t.step >= TUT.length) return;
  const need = TUT[t.step].ev;
  const ok = ev === need || (need === 'head' && ev === 'hit' && d.head) || (need === 'melee' && ev === 'kill' && d.attacker === G.player && WEAPONS[d.wkey] && WEAPONS[d.wkey].type === 'melee');
  if (!ok) return;
  t.step++;
  Sound.play('buy', 0.6);
  showTut();
}
function updateTutorial(dt) {
  const t = G.tut, p = G.player;
  if (!t) return;
  if (t.ring) { t.ring.rotation.z += dt; t.ring.scale.setScalar(1 + Math.sin(performance.now() / 200) * 0.06); }
  const need = TUT[t.step] && TUT[t.step].ev;
  if (need === 'spot' && Math.hypot(p.pos.x + 4, p.pos.z - 30) < 2) tutEvent('spot');
  else if (need === 'jump' && p.vel.y > 3) tutEvent('jump');
  else if (need === 'slide' && p.slideT > 0) tutEvent('slide');
  else if (need === 'nade' && G.nades.some((n) => n.owner === p)) tutEvent('nade');
}
function ffa() { return ffaRules() || G.gameMode === 'gungame'; }
function ffaRules() { return G.gameMode === 'ffa' || G.gameMode === 'xmas'; }
const SNIPER_LO = ['sniper', 'fists', 'knife', 'smoke'];
const ggLoadout = (i) => { const w = GUN_LADDER[Math.min(i, GUN_LADDER.length - 1)]; return [w, 'fists', w === 'knife' ? 'katana' : 'knife', 'smoke']; };
const ffaScore = (c) => (G.gameMode === 'gungame' ? c.gg || 0 : c.stats.kills);
// spawn far away from everyone else
function ffaSpawn(c) {
  let best = { x: 0, z: 0 }, bd = -1;
  for (let i = 0; i < 10; i++) {
    const p = world.randomPoint();
    let d = Infinity;
    for (const o of G.chars) if (o !== c && o.alive) d = Math.min(d, Math.hypot(o.pos.x - p.x, o.pos.z - p.z));
    if (d > bd) { bd = d; best = p; }
  }
  return { x: best.x, y: (world.def.spawnY ?? (world.def.water ? 0.4 : 0)) + 0.05, z: best.z, yaw: Math.atan2(best.x, best.z) };
}
function setCharLoadout(c, l) {
  c.setLoadout(l);
  if (c.isPlayer) { vm.setup(c.loadout, c, c.wrap); vm.setWeapon(c.weaponKey); hud.build(); }
  applyCharShadows();
  const b = G.bots.find((x) => x.c === c); if (b) b.reset();
}
function respawn(c) {
  AR.reset(c);
  c.resetForRound(c.home ? homeSpawn(c) : range() && c.isPlayer ? world.spawns.A[0] : ffaSpawn(c));
  c.net = null; c.respawnT = 0;
  if (c.tag) { c.tag.sp.visible = true; c.tag.hp = -1; drawTag(c); }
  const b = G.bots.find((x) => x.c === c); if (b) b.reset();
  if (c.isPlayer) { G.povChar = null; G.killer = null; vm.setWeapon(c.weaponKey); }
}
function ffaKill(t, a, wkey) {
  t.respawnT = 2.4;
  if (G.gameMode === 'gungame' && a && a !== t) {
    if (wkey === a.loadout[0]) {
      a.gg = (a.gg || 0) + 1;
      if (a.gg >= GUN_LADDER.length) { ffaWin(a); return; }
      setCharLoadout(a, ggLoadout(a.gg));
      if (a.isPlayer) { hud.banner(WEAPONS[a.loadout[0]].name, `WEAPON ${a.gg + 1} / ${GUN_LADDER.length}`, '#ffd23f', 1.2); Sound.play('buy', 0.6); }
    } else if (WEAPONS[wkey] && WEAPONS[wkey].type === 'melee' && (t.gg || 0) > 0) {
      // melee kill = the victim goes back one weapon
      t.gg--; setCharLoadout(t, ggLoadout(t.gg));
      if (t.isPlayer) hud.banner('DEMOTED!', 'YOU GOT KNIFED', '#ff5a5a', 1.4);
    }
  }
  G.score.A = ffaScore(G.player);
  G.score.B = Math.max(0, ...G.chars.filter((c) => c !== G.player).map(ffaScore));
  if (ffaRules() && a && a !== t && a.stats.kills >= FFA_GOAL) ffaWin(a);
}
function ffaWin(w) {
  if (G.matchOver) return;
  G.ffaWinner = w; G.matchOver = true; if (G.botChat) G.botChat.end(w === G.player);
  G.phase = 'roundEnd'; G.phaseT = 5.2; G.frozen = false;
  startMvp(null, w);
  const me = w === G.player;
  hud.banner(me ? 'VICTORY' : 'DEFEAT', me ? 'YOU WON!' : `${w.name} WON`, me ? '#ffd23f' : '#ff5a5a', 3);
  Sound.play(me ? 'win' : 'lose', 0.9);
}

// outside the map: a warning with a countdown, then you are out (and the others win the round)
const OUT_TIME = 5;
function outTick(dt) {
  const el = $('outWarn'), p = G.player, gone = []; let show = 0;
  if (G.phase === 'fight' && world.def && world.def.open) for (const c of G.chars) {
    if (c.remote || !c.alive) { c.outT = 0; continue; }
    if (!world.isOut(c.pos)) { c.outT = 0; continue; }
    const was = Math.ceil(OUT_TIME - (c.outT || 0)); c.outT = (c.outT || 0) + dt; const now = Math.ceil(OUT_TIME - c.outT);
    if (c.isPlayer) { show = Math.max(1, now); if (now !== was || c.outT <= dt * 1.5) Sound.play('beep', 0.9); }
    if (c.outT >= OUT_TIME) { c.outT = 0; if (c.isPlayer) show = 0; gone.push(c); }
  }
  if (gone.length) { G.holdEnd = true; for (const c of gone) applyDamage(c, 99999, null, 'out', false, null, null); G.holdEnd = false; checkRoundEnd(); } // everybody who is out at the same moment counts together (nobody left = draw)
  if (el) { const on = show > 0 && p && p.alive; el.classList.toggle('hidden', !on); if (on && el.dataset.n !== String(show)) { el.dataset.n = show; el.querySelector('b').textContent = show; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } }
}
function checkRoundEnd() {
  if (G.holdEnd) return;
  if (G.phase !== 'fight' || ffa() || range()) return;
  if (NET.on && !Online.isHost) return;
  // the round ends when one team (or nobody) is left standing
  const alive = new Set(G.chars.filter((c) => c.alive).map((c) => c.team)), all = new Set(G.chars.map((c) => c.team));
  if (!alive.size) endRound(null);
  else if (alive.size === 1 && all.size > 1) endRound([...alive][0]);
}

const matchReport = (win, closing) => {
  const s = G.player.stats;
  return { mode: ffaRules() ? 'ffa' : G.gameMode === 'gungame' ? 'gg' : `${G.mode}v${G.mode}`, win, kills: s.kills, deaths: s.deaths, heads: s.heads, wk: s.wk, dur: Math.round((performance.now() - (G.matchStart || 0)) / 1000), mid: NET.was ? NET.mid : null, ranked: NET.ranked, closing };
};
// leaving a ranked match counts as a loss
function quitRanked(closing) {
  if (G.state !== 'match' || G.matchOver || !NET.ranked || G.rankedDone) return;
  G.rankedDone = true;
  Net.submit2(matchReport(false, closing)).then((r) => { if (r && r.ok) { if (r.rp != null) setRank(r); if (r.level != null) { Profile.level = r.level; Profile.xp = r.xp; setLevelUI(); } } });
}
function setRank(r) {
  if (r.rp_change > 0) Profile.rwins = (Profile.rwins || 0) + 1; else if (r.rp_change != null) Profile.rlosses = (Profile.rlosses || 0) + 1;
  if (r.rwins != null) { Profile.rwins = r.rwins; Profile.rlosses = r.rlosses; }
  Profile.rp = r.rp; Profile.rank = r.rank;
  showRankCard(Profile);
}
function showRankResult(before, r, change) {
  $('resRank').innerHTML = rankResult(before, r.rp, r.rank, change);
  setRank(r);
  if ($('resRank').querySelector('.up')) Sound.play('win', 0.8);
}
// the other player's game has not answered yet: ask the server again for a while
async function waitForRank(before, mid) {
  for (let i = 0; i < 16; i++) {
    await new Promise((res) => setTimeout(res, i < 5 ? 1500 : 4000));
    const r = await Net.rankedMe(mid);
    if (r && r.ok && r.done) { if (NET.mid === mid && G.state === 'results') showRankResult(before, r, r.rp - before.rp); else setRank(r); return; }
  }
  if (NET.mid === mid && G.state === 'results') $('resRank').innerHTML = '<div class="rx r">🏆 Still waiting for the other player. Your ELO will be added later.</div>';
}
async function finishMatch() {
  endMvp();
  if (SPEC.on) { toMenu(); return; }
  if (range()) { toMenu(); return; }
  G.state = 'results';
  if (document.pointerLockElement) document.exitPointerLock();
  const p = G.player, won = ffa() ? G.ffaWinner === p : G.score.A >= G.toWin;
  $('resTitle').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('resTitle').className = 'title ' + (won ? 'win' : 'lose');
  $('resScore').innerHTML = `<span class="a">${G.score.A}</span> - <span class="b">${G.score.B}</span>${G.three ? ` - <span class="b">${G.score.C}</span>` : ''}`;
  const acc = p.stats.shots ? Math.round((p.stats.hits / p.stats.shots) * 100) : 0;
  $('resStats').innerHTML = [
    ['Eliminations', p.stats.kills], ['Deaths', p.stats.deaths], ['Damage', Math.round(p.stats.dmg)],
    ['Accuracy', acc + '%'], ['Headshots', p.stats.heads], ['Mode', G.gameMode === 'xmas' ? 'Snow Brawl' : ffaRules() ? 'Free For All' : G.gameMode === 'gungame' ? 'Gun Game' : G.gameMode === 'sniper' ? `Sniper ${G.mode}v${G.mode}` : `${G.mode}v${G.mode}`],
  ].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
  if (G.apOpen) { G.apOpen = false; $('apPanel').classList.add('hidden'); }
  $('hud').classList.add('hidden');
  $('results').classList.remove('hidden');
  if (won) rewardPop('VICTORY!', 'YOU WON THE MATCH', '#ffd21f');
  $('resSave').textContent = 'Saving to leaderboard...';
  $('againBtn').textContent = NET.ranked ? 'FIND NEXT MATCH' : NET.was ? 'BACK TO PARTY' : 'PLAY AGAIN';
  const ranked = NET.ranked && !G.rankedDone, mid = NET.mid, before = { rp: Profile.rp || 0, rank: Profile.rank };
  G.rankedDone = true;
  $('resRank').innerHTML = ranked ? '<div class="rx r">🏆 Counting your ELO...</div>' : '';
  if (NET.on) { netTick(1, true); NET.on = false; }
  $('resCoins').textContent = ''; $('resExtra').innerHTML = '';
  const r = await Net.submit2(matchReport(won));
  if (ranked) {
    if (!r || !r.ok) $('resRank').innerHTML = '';
    else if (r.rp_change != null) showRankResult(before, { rp: r.rp, rank: r.rank, rp_change: r.rp_change }, r.rp_change);
    else waitForRank(before, mid);
  }
  if (r && r.ok && r.earned != null) {
    $('resCoins').textContent = `+${r.earned} 🔑 KEYS   +${r.xp_gained || 0} XP`;
    const ex = [];
    for (const q of r.quests_done || []) ex.push(`<div class="rx q">✅ Challenge done: <b>${esc(q)}</b> — claim it in CHALLENGES</div>`);
    for (const m of r.mastery || []) ex.push(`<div class="rx m">⭐ ${esc((WEAPONS[m.w] || { name: m.w }).name)} mastery <b>level ${m.lvl}</b>${m.lvl >= 10 ? ' — you unlocked its Mastered wrap!' : ''}</div>`);
    if (r.mastery_keys) ex.push(`<div class="rx m">+${r.mastery_keys} 🔑 for weapon mastery</div>`);
    $('resExtra').innerHTML = ex.join('');
    if (G.gameMode === 'xmas' && !NET.was) xmasAfter().then((h) => { if (h) $('resExtra').insertAdjacentHTML('beforeend', h); });
    if (r.wkills) Profile.wkills = r.wkills;
    setCoins(r.coins, true); Sound.play('buy', 0.6);
    if (r.level != null) { const up = r.level > (Profile.level || 0); Profile.level = r.level; Profile.xp = r.xp; setLevelUI(); if (up) { hud.banner('LEVEL UP!', '★ LEVEL ' + r.level, '#5fb2ff', 2.5); Sound.play('win', 0.7); } }
  }
  if (r && r.ok) $('resSave').textContent = `Saved! Total wins: ${r.wins} · Win streak: ${r.streak}`;
  else if (r && r.error === 'slow') $('resSave').textContent = 'Match too short to count.';
  else if (r && r.error === 'banned') $('resSave').textContent = 'You are banned, so this match does not count.';
  else $('resSave').textContent = 'Could not save (offline).';
}

function toMenu() {
  specStop();
  clearRange();
  $('fps').textContent = ''; NET.ping = null;
  G.apOpen = false; $('apPanel').classList.add('hidden');
  G.loPick = false; $('loMenu').classList.add('hidden'); $('loHint').classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock();
  if (NET.on && G.state === 'match') Online.send('q');
  NET.on = false;
  closeChat();
  clearMatch();
  G.state = 'menu';
  Net.charms().then((l) => { if (Array.isArray(l)) for (const ch of l) CHARMS[ch.id] = ch; }).catch(() => {}); // newest looks of all charms
  G.paused = false;
  $('hud').classList.add('hidden');
  $('results').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('clickPrompt').classList.add('hidden');
  $('menu').classList.remove('hidden');
  world.load(G.mapId);
  loadBoard(boardTab);
  refreshProfile();
}

// ---------------------------------------------------------------- combat
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _mz = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function rayBox(o, d, b, maxT) {
  const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
  let t1 = (b.minX - o.x) * ix, t2 = (b.maxX - o.x) * ix;
  let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2);
  t1 = (b.minY - o.y) * iy; t2 = (b.maxY - o.y) * iy;
  tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
  t1 = (b.minZ - o.z) * iz; t2 = (b.maxZ - o.z) * iz;
  tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
  if (tmax < Math.max(0, tmin) || tmin > maxT) return null;
  return Math.max(0, tmin);
}

function aimBasis(c, pitchAdd = 0, yawAdd = 0) {
  const y = c.yaw + yawAdd, p = c.pitch + pitchAdd;
  _f.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
  _r.set(Math.cos(y), 0, -Math.sin(y));
  _u.crossVectors(_r, _f);
}

const _sa = new THREE.Vector3();
const STEP_SND = { grass: 'stepGrass', metal: 'stepMetal', grid: 'stepMetal', corrugated: 'stepMetal', wood: 'stepWood', carpet: 'stepGrass', snow: 'stepSnow', pool: 'stepWater', lava: 'step' };
function soundAt(name, pos, base = 1) {
  const p = G.player;
  if (!p) return;
  const lp = camera.position;
  const dx = pos.x - lp.x, dz = pos.z - lp.z, dist = Math.hypot(dx, dz, pos.y - lp.y);
  const vol = base / (1 + dist * 0.09);
  const rx = Math.cos(camera.rotation.y), rz = -Math.sin(camera.rotation.y);
  const pan = dist > 0.5 ? ((dx * rx + dz * rz) / dist) * 0.8 : 0;
  // behind a wall = muffled, far away = a bit duller
  let muffle = Math.min(0.5, dist / 120);
  if (dist > 3 && vol > 0.03) { _sa.set(pos.x, pos.y + 1, pos.z); if (!world.clear(lp, _sa)) muffle = Math.max(muffle, 0.75); }
  Sound.play(name, muffle > 0.5 ? vol * 0.8 : vol, pan, muffle);
}

function currentSpread(c, w) {
  const hs = Math.hypot(c.vel.x, c.vel.z);
  let s = (c.ads ? w.adsSpread : w.spread) + w.moveSpread * Math.min(1, hs / 7) * (c.ads ? 0.5 : 1);
  if (!c.onGround) s += 0.035;
  if (c.slideT > 0) s += 0.01;
  if (c.fan) s += 0.045;
  s *= 1 - c.crouch * 0.25;
  if (c.isPlayer) {
    // your first shots go where you point. Holding the trigger and running make it less exact
    if (!w.pellets && !w.flame && !w.scope) {
      const heat = Math.min(1, G.bloom / 0.018), run = w.moveSpread * Math.min(1, hs / 7) * (c.ads ? 0.5 : 1);
      s -= (c.ads ? w.adsSpread : w.spread) * (1 - c.crouch * 0.25) * 0.65 * (1 - heat) + run * (1 - c.crouch * 0.25) * 0.4;
    }
    s += G.bloom;
  }
  return s;
}

const DJ_WEAPONS = new Set(['bow', 'daggers', 'fists']);
const _dj = new THREE.Vector3();
function tryFire(c, pressed, alt = false) {
  const w = c.weapon;
  if (c.cool > 0 || c.switchT > 0 || c.healT > 0) return;
  if (w.type === 'gun' || w.type === 'rocket') {
    if (c.reloadT > 0) return;
    if (!w.auto && !pressed) return;
    if (w.spin && c.spin < 0.95) return;
    if (w.gate) { if (!pressed) return; c.cool = w.rate; if (AR.gateAt(c, 0) && c.isPlayer) { vm.fire('gun', w); Sound.play('zap', 0.6); } return; }
    if (c.mags[w.key] < (w.tank ? 1 : 0.001)) {
      if (pressed && c.isPlayer) Sound.play('empty', 0.6);
      startReload(c);
      return;
    }
    // keep the leftover time from the last frame, so guns shoot equally fast at any FPS
    c.cool = (c.isPlayer && G.cheats.rapid ? w.rate * 0.35 : w.rate) + (c.fired ? Math.min(0, c.cool) : 0);
    c.fired = true;
    if (w.burst) { c.burstLeft = w.burst; c.burstT = 0; return; }
    fireShot(c);
  } else if (w.type === 'melee') {
    if (!pressed && !c.isPlayer) return;
    c.cool = w.rate;
    c.attackT = w.swing;
    c.meleeT = w.swing * 0.3;
    c.swingDir = -c.swingDir;
    queueSwingSlash(c, w);
    if (c.isPlayer) { vm.fire('melee', w); Sound.play(w.snd || 'knife', 0.6); netEv('m'); } else { soundAt(w.snd || 'knife', c.pos, 0.6); if (c.nb) netEvC(c, 'm'); }
  } else if (w.type === 'throw') {
    if (!pressed) return;
    if (w.kind === 'satchel' && !alt && hasSatchel(c)) { detonate(c); c.cool = 0.35; return; }
    if (c.util <= 0) return;
    if (!(c.isPlayer && G.cheats.ammo)) c.util--;
    c.cool = w.rate;
    c.attackT = 0.3;
    throwUtil(c, w);
    if (w.kind === 'satchel' && c.isPlayer && !c.afterThrowSlot) return;
    if (c.util <= 0 || c.afterThrowSlot) { c.afterThrow = 0.35; c.afterThrowSlot = false; }
  } else if (w.type === 'heal') {
    if (c.util <= 0 || !pressed || c.health >= 100) return;
    if (!(c.isPlayer && G.cheats.ammo)) c.util--;
    c.cool = w.rate;
    c.healT = w.use;
    if (c.isPlayer) Sound.play('heal', 0.6); else soundAt('heal', c.pos, 0.5);
  }
}

// ---------------------------------------------------------------- Sword Skill (H): Crimson Bloom, a 5-hit combo with any melee weapon
function startSkill(c, fromNet) {
  if (!c || !c.alive) return false;
  if (!fromNet) {
    const w = c.weapon;
    if (!w || w.type !== 'melee' || c.skillCd > 0 || c.skillP >= 0 || G.phase !== 'fight' || c.switchT > 0 || c.healT > 0) return false;
    c.skillCd = SKILL.cd;
  }
  c.skillP = 0; c.skillN = 0; c.attackT = 0; c.meleeT = -1;
  if (c.isPlayer) { hud.banner(SKILL.name, '', '#ff5aa8', 0.7); Sound.play('blade', 0.8); netEv('sk'); } else soundAt('blade', c.pos, 0.8);
  return true;
}
const weaponSlashColor = (c) => slashColor(c.weaponKey, skinFx(themeOf(c)));
// every normal melee swing leaves a slash in the weapon's color, when the blade comes through
function queueSwingSlash(c, w) {
  if (c.skillP >= 0) return;
  c.mvN = (c.mvN || 0) + 1;
  const mv = MOVES[w.key];
  if (mv) { c.slashQ = mv.slashes(c.swingDir, c.mvN).map(([at, h]) => ({ t: w.swing * at, h })); return; }
  const now = performance.now(); if (now - (c.slashAt || 0) < 140) return; c.slashAt = now;
  const style = w.key === 'spear' ? 2 : w.key === 'maul' ? 1 : w.dual ? 0 : (((c.sway && c.sway.n) || 0) + 1) % 3;
  c.slashQ = [{ t: w.swing * 0.22, h: swingLook(w, style, c.swingDir) }];
}
function skillTick(c, dt) {
  if (c.slashQ && c.slashQ.length) for (let i = c.slashQ.length - 1; i >= 0; i--) { const q = c.slashQ[i]; if ((q.t -= dt) <= 0) { if (c.alive && c.weapon.type === 'melee') slashes.spawn(c, q.h, weaponSlashColor(c)); c.slashQ.splice(i, 1); } }
  if (c.skillCd > 0) c.skillCd -= dt;
  if (!(c.skillP >= 0)) return;
  if (!c.alive || (!c.remote && c.weapon.type !== 'melee')) { c.skillP = -1; return; }
  const p0 = c.skillP, p = (c.skillP += dt);
  c.cool = Math.max(c.cool, 0.12); c.attackT = 0;
  while (c.skillN < HITS.length && p >= HITS[c.skillN][0]) {
    const h = HITS[c.skillN++];
    slashes.spawn(c, h[4], weaponSlashColor(c));
    if (c.isPlayer) { vm.fire(h[4].slam ? 'slam' : 'heavy'); Sound.play(c.weapon.snd || 'knife', 0.8, 0, 0, rand(0.9, 1.1)); G.shake = Math.max(G.shake, h[4].slam ? 0.02 : 0.006); } else soundAt(c.weapon.snd || 'knife', c.pos, 0.7);
    if (!c.remote) skillHit(c, h);
  }
  if (!c.remote) {
    if (p0 < 0.72 && p >= 0.72) { aimBasis(c); c.dashDir = new THREE.Vector3(_f.x, 0, _f.z).normalize(); c.dashT = 0.22; c.slideT = 0; if (c.isPlayer) vm.fire('dash'); }
    if (p0 < 1.4 && p >= 1.4) { c.vel.y = 8.5; c.onGround = false; }
    if (p0 < 1.6 && p >= 1.6 && !c.onGround) c.vel.y = -18;
  }
  if (p0 < 1.7 && p >= 1.7) { _e2.set(c.pos.x - Math.sin(c.yaw) * 1.2, c.pos.y + 0.2, c.pos.z - Math.cos(c.yaw) * 1.2); fx.emit(_e2, 30, { color: [0xff4f9a, 0xffffff, 0xffb3d6], speed: 7, up: 1.2, life: 0.5, size: 0.09, grav: 6 }); fx.dust(c.pos, 0xcbbfa6, 10, 1.2); }
  if (p >= SKILL.time) c.skillP = -1;
}
function skillHit(c, h) {
  const [, range, arc, dmg] = h, fx0 = -Math.sin(c.yaw), fz0 = -Math.cos(c.yaw);
  for (const t of G.chars) {
    if (!t.alive || t.team === c.team) continue;
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz);
    if (d > range || Math.abs(t.pos.y - c.pos.y) > 2.2) continue;
    if (arc > -1 && d > 1 && (dx * fx0 + dz * fz0) / d < arc) continue;
    _o.set(c.pos.x, c.pos.y + 1.3, c.pos.z); _e.set(t.pos.x, t.pos.y + 1.2, t.pos.z);
    if (!world.clear(_o, _e)) continue;
    const dir = new THREE.Vector3(dx, 0, dz).normalize(), at = new THREE.Vector3(t.pos.x, t.pos.y + 1.3, t.pos.z);
    c.stats.hits++; fx.hitPuff(at, false); motion.impact(at, _o, weaponSlashColor(c));
    fx.emit(at, 10, { color: [0xff4f9a, 0xffffff], speed: 5, up: 1.5, life: 0.35, size: 0.07, grav: 6 });
    applyDamage(t, dmg, c, c.weaponKey, false, dir, at);
  }
}
// ---------------------------------------------------------------- melee moves: katana deflect, scythe dash, quick melee (F)
const deflecting = (t, from) => { // the blade only covers the front
  if (!(t.deflectT > 0) || !t.alive || t.weapon.abl !== 'deflect') return false;
  const dx = from.x - t.pos.x, dz = from.z - t.pos.z, d = Math.hypot(dx, dz);
  return d < 0.6 || (-Math.sin(t.yaw) * dx - Math.cos(t.yaw) * dz) / d > 0.2;
};
function meleeMove(c) {
  const w = c.weapon;
  if (!w.abl || c.ablCd > 0 || c.switchT > 0 || G.phase !== 'fight') return false;
  if (w.abl === 'shadow') { if (!reapPower(c)) return false; if ((c.reapMode || 0) === 0) tryFire(c, true); }
  else if (w.abl === 'void') { if (!voidPower(c)) return false; }
  else if (w.abl === 'deflect') {
    c.deflectT = DEFLECT.time; c.ablCd = DEFLECT.cd; c.cool = Math.max(c.cool, DEFLECT.time); c.attackT = 0; c.meleeT = -1;
    if (c.isPlayer) { Sound.play('blade', 0.7); netEv('ds'); } else soundAt('blade', c.pos, 0.8);
  } else {
    aimBasis(c);
    c.dashDir = _f.clone(); c.dashT = DASH.time; c.ablCd = DASH.cd; c.slideT = 0;
    if (c.dashDir.y > 0.05) c.onGround = false;
    dashFx(c);
    if (c.isPlayer) { vm.fire('dash'); Sound.play('dash', 0.7); G.shake = Math.max(G.shake, 0.008); netEv('dh'); } else soundAt('dash', c.pos, 0.8);
  }
  return true;
}
function dashFx(c) { _e.set(c.pos.x, c.pos.y + 0.9, c.pos.z); fx.emit(_e, 22, { color: [0xc9a6ff, 0xffffff, 0x8a5cff], speed: 2.4, up: 0.6, life: 0.5, size: 0.09, grav: 0 }); fx.dust(c.pos, 0xcbbfa6, 5, 0.5); }
// F: use your melee weapon once, then your gun comes back by itself
function quickMelee(c) {
  if (c.weapon && c.weapon.abl === 'void') { if (c.cool <= 0 && !meleeMove(c) && c.isPlayer && c.ablCd > 0) Sound.play('empty', 0.4); return; }
  if (!c.alive || c.healT > 0 || c.qmT > 0 || (c.slot === 2 && (c.cool > 0 || c.switchT > 0))) return;
  const back = c.slot, prev = c.prevSlot;
  if (c.slot !== 2) { selectSlot(c, 2); c.switchT = 0; c.prevSlot = prev; if (c.isPlayer) { vm.drawT = 0; vm.equip.x = 0.2; } }
  const w = c.weapon, moved = meleeMove(c);
  if (!moved || w.abl === 'dash') tryFire(c, true);
  if (back !== 2) { c.qmBack = back; c.qmT = (moved && w.abl === 'deflect' ? DEFLECT.time : w.swing) + 0.06; }
}
// sparks, a flash and a ringing sound where the bullet hits the blade, and a bright line back to the shooter
function clashFx(t, from) {
  const dx = from.pos.x - t.pos.x, dz = from.pos.z - t.pos.z, d = Math.hypot(dx, dz) || 1;
  const at = new THREE.Vector3(t.pos.x + (dx / d) * 0.95 + rand(-0.2, 0.2), t.pos.y + 1.35 + rand(-0.2, 0.25), t.pos.z + (dz / d) * 0.95 + rand(-0.2, 0.2));
  fx.emit(at, 22, { color: [0x7fe3ff, 0xffffff, 0xfff0b0], speed: 8, up: 1.5, life: 0.35, size: 0.07, grav: 9 });
  fx.flashLight(at, t.isPlayer ? 14 : 9, 0.08);
  fx.tracer(at, _e.set(from.pos.x, from.pos.y + 1.3, from.pos.z), 0x7fe3ff);
  if (t.swirl) t.swirl.userData.flash = 1;
  if (t.isPlayer) { vm.fire('clash'); Sound.play('clang', 0.8, 0, 0, rand(0.95, 1.08)); G.shake = Math.max(G.shake, 0.006); } else soundAt('clang', at, 1.2);
}
// the knife trick: right click with the knife, switch to another weapon right away, and the stab stays ready for a few seconds.
// Run up to somebody (it does not matter which way they look) and it lands
const STAB_TIME = 3;
function stabTrick(c, dt) {
  c.stabT -= dt;
  if (!c.alive || G.phase !== 'fight') { c.stabT = 0; return; }
  const w = WEAPONS[c.stabKey], fx0 = -Math.sin(c.yaw), fz0 = -Math.cos(c.yaw);
  for (const t of G.chars) {
    if (!t.alive || t.team === c.team) continue;
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz);
    if (d > w.range || Math.abs(t.pos.y - c.pos.y) > 1.9 || (d > 1.1 && (dx * fx0 + dz * fz0) / d < 0.1)) continue;
    _o.set(c.pos.x, c.pos.y + 1.4, c.pos.z); _e.set(t.pos.x, t.pos.y + 1.2, t.pos.z);
    if (!world.clear(_o, _e)) continue;
    c.stabT = 0; c.stats.hits++;
    const dir = new THREE.Vector3(dx, 0, dz).normalize(), at = new THREE.Vector3(t.pos.x, t.pos.y + 1.3, t.pos.z);
    fx.hitPuff(at, false); soundAt('stab', at, 1);
    if (c.isPlayer) { hud.banner('BACKSTAB!', '', '#ff4b4b', 0.6); Sound.play('head', 0.9); fx.emit(at, 18, { color: [0xff2b2b, 0xffffff], speed: 5, up: 2, life: 0.5, size: 0.09, grav: 8 }); }
    applyDamage(t, w.backstab, c, w.key, false, dir, at);
    return;
  }
}
let sentBack = false; // a bullet can only be sent back once
const canSendBack = (t, from, wkey, dir) => { const w = WEAPONS[wkey]; return !sentBack && !!from && !!dir && !!w && w.type === 'gun' && !w.pierce && !(w.proj && w.proj.explode) && deflecting(t, from.pos); };
function sendBack(t, from, amount, head, wkey) {
  clashFx(t, from);
  amount = Math.max(1, Math.round(amount));
  const dir = new THREE.Vector3(from.pos.x - t.pos.x, 0, from.pos.z - t.pos.z).normalize(), at = new THREE.Vector3(from.pos.x, from.pos.y + 1.4, from.pos.z);
  if (from.remote) { // their game checks that they really fired this bullet, then takes the damage
    if (!t.isPlayer) return;
    netEv('df', from.remote, amount, head ? 1 : 0, wkey, G.round);
    t.stats.dmg += Math.min(amount, Math.max(0, from.health)); flashChar(from, head); hud.dmgNum(at, amount, head); hud.hit(head ? 'head' : '');
    return;
  }
  sentBack = true;
  try { applyDamage(from, amount, t, 'katana', head, dir, at); } finally { sentBack = false; }
}
// arrows, rockets and grenades turn around and now belong to the one with the katana
function bounceBack(o, t) {
  const from = o.owner, v = Math.max(14, o.vel.length());
  clashFx(t, from);
  o.vel.set(from.pos.x - o.pos.x, from.pos.y + 1.2 - o.pos.y, from.pos.z - o.pos.z).normalize().multiplyScalar(v);
  o.owner = t; t.deflAt = performance.now();
}

function alertBots(c, loud = 1) { for (const b of G.bots) if (b.c.team !== c.team) b.hear(c.pos, loud); }
function fireShot(c) {
  alertBots(c, c.weapon.key === 'bow' || c.weapon.key === 'crossbow' ? 0.35 : 1);
  const w = c.weapon, key = w.key;
  c.shotAt = performance.now(); c.vanishT = 0;
  if (!(c.isPlayer && G.cheats.ammo) && !w.inf) c.mags[key]--;
  c.kick = w.hands === 'one' ? 0.25 : 0.1 + w.recoil * 4;
  c.stats.shots++;
  if (c.isPlayer) aimBasis(c, G.recoilP, G.recoilY); else aimBasis(c);
  _o.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z);
  const spread = currentSpread(c, w);
  if (c.isPlayer) {
    const ads = vm.adsAmt;
    _mz.copy(camera.position).addScaledVector(_f, 0.9).addScaledVector(_r, 0.2 * (1 - ads)).addScaledVector(_u, -0.17 * (1 - ads) - 0.05 * ads);
    if (w.sun) _mz.copy(camera.position).addScaledVector(_f, 0.7).addScaledVector(_r, 0.3).addScaledVector(_u, 0.12); // lasers leave the sun above your shoulder
    vm.fire('gun', w);
    Sound.play(w.snd, 0.75);
    fx.flashLight(_mz, w.key === 'shotgun' || w.key === 'sniper' ? 40 : 22, 0.05);
    recoil.kick(w, w.recoil * (c.ads ? 0.65 : 1) * (c.crouch > 0.5 ? 0.8 : 1));
    if (!w.sun) casing(fx, w, camera.position, _f, _r, _u, ads > 0.5);
    G.punch = Math.min(2.2, G.punch + w.recoil * 22 * shakeAmt());
    G.bloom = Math.min(0.03, G.bloom + (w.auto ? 0.0035 : 0.006));
    G.shake = Math.max(G.shake, 0.003 + w.recoil * 0.15);
  } else {
    c.muzzleWorld(_mz);
    fx.muzzle(_mz, w.hands === 'one' ? 0.45 : w.key === 'shotgun' ? 0.9 : 0.6);
    fx.smoke(_mz, 1, { color: 0xdddddd, size: 0.12, grow: 3, life: 0.5, alpha: 0.3, rise: 0.5, speed: 0.3, spread: 0.02 });
    soundAt(w.snd, _mz, 0.9);
  }
  if (w.proj) {
    const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(Math.random());
    _d.copy(_f).addScaledVector(_r, Math.cos(a) * r).addScaledVector(_u, Math.sin(a) * r).normalize();
    const from = c.isPlayer ? _e.copy(_o).addScaledVector(_f, 0.5).addScaledVector(_u, -0.1) : _mz;
    spawnProj(c, from, _d, w);
    if (talks(c)) netEvC(c, 'p', key, r2(from.x), r2(from.y), r2(from.z), r2(_d.x * 1000) / 1000, r2(_d.y * 1000) / 1000, r2(_d.z * 1000) / 1000, r2(w.charge ? c.pull ?? 1 : 1));
  } else if (w.type === 'rocket') {
    const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(Math.random());
    _d.copy(_f).addScaledVector(_r, Math.cos(a) * r).addScaledVector(_u, Math.sin(a) * r).normalize();
    spawnRocket(c, c.isPlayer ? _e.copy(_o).addScaledVector(_f, 0.6).addScaledVector(_u, -0.15) : _mz, _d, w);
    if (talks(c)) netEvC(c, 'r', r2(_e.x), r2(_e.y), r2(_e.z), r2(_d.x * 1000) / 1000, r2(_d.y * 1000) / 1000, r2(_d.z * 1000) / 1000);
  } else {
    const hits = new Map(), n = w.pellets || 1;
    NET.ends = NET.on && talks(c) ? [] : null;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(Math.random());
      _d.copy(_f).addScaledVector(_r, Math.cos(a) * r).addScaledVector(_u, Math.sin(a) * r).normalize();
      fireRay(c, _o, _d, w, _mz, hits, n === 1 || i % 2 === 0);
    }
    if (NET.ends) { netEvC(c, 'f', key, NET.ends.slice(0, 15)); NET.ends = null; }
    if (hits.size) c.stats.hits++;
    for (const [t, h] of hits) {
      if (h.head) c.stats.heads++;
      applyDamage(t, h.dmg, c, key, h.head, h.dir, h.point);
      statusHit(t, w, c);
    }
    if (w.flame) flameFx(_mz, _f, w);
  }
  if (w.pump) c.pumpT = 0.62;
  if (w.bolt) c.boltT = 0.75;
  if (c.mags[key] === 0) c.pendingReload = 0.25;
}

function fireRay(shooter, o, d, w, muzzle, hits, tracer, depth = 0) {
  const wall = world.raycast(o, d, w.range);
  let maxT = wall ? wall.t : w.range, hit = null, head = false;
  for (const t of G.chars) {
    if (!t.alive || t.team === shooter.team) continue;
    const q = t.hitRay(o, d, maxT);
    if (q && q.t < maxT) { maxT = q.t; hit = t; head = q.head; }
  }
  _e.copy(o).addScaledVector(d, maxT);
  if (tracer && !w.flame && w.beam) fx.beam(muzzle, _e, w.tracer);
  else if (tracer && !w.flame) fx.tracer(muzzle, _e, (skinFx(themeOf(shooter)) || w).tracer || (shooter.team === 'A' ? 0xffe7a0 : 0xffb0a0));
  // Blood Rose: one shot in a million (or every shot with the owner's test switch) bursts into a blooming blast and a rose garden grows there
  if (w.petals && shooter.isPlayer && (G.cheats.bloom || Math.random() < 1e-6)) roseBloom(_e.clone(), shooter);
  // Blood Rose: a few red petals drift off along the bullet's path
  if (tracer && w.petals && Math.random() < 0.6) { const t = 0.15 + Math.random() * 0.5; _e2.lerpVectors(muzzle, _e, t); fx.emit(_e2, 2, { color: Math.random() < 0.5 ? 0xd0143c : 0xff5c7a, speed: 0.8, up: 0.6, life: 0.9, size: 0.05, grav: 0.25 }); }
  if (tracer && NET.ends && !depth) NET.ends.push(r2(_e.x), r2(_e.y), r2(_e.z));
  if (hit) {
    const [f0, f1, f2] = w.falloff;
    const fall = maxT <= f0 ? 1 : maxT >= f1 ? f2 : 1 + (f2 - 1) * ((maxT - f0) / (f1 - f0));
    const dmg = w.dmg * (head ? w.head : 1) * fall * (1 + depth * 0.35);
    const prev = hits.get(hit);
    if (prev) { prev.dmg += dmg; prev.head = prev.head || head; }
    else hits.set(hit, { dmg, head, point: _e.clone(), dir: d.clone() });
    fx.hitPuff(_e, head);
  } else if (wall) {
    impactFx(_e, wall);
    if (shooter.isPlayer || _e.distanceTo(camera.position) < 8) soundAt('impact', _e, 0.5);
    if (w.bounce && depth < w.bounce) { const from = _e.clone(), k = 2 * (d.x * wall.nx + d.y * wall.ny + d.z * wall.nz), nd = new THREE.Vector3(d.x - k * wall.nx, d.y - k * wall.ny, d.z - k * wall.nz).normalize(); from.x += wall.nx * 0.02; from.y += wall.ny * 0.02; from.z += wall.nz * 0.02; PW.star(from.clone(), w.tracer || 0xffffff, 0.5, 0.14); fireRay(shooter, from, nd, w, from.clone(), hits, true, depth + 1); }
  }
}

function meleeHit(c) {
  if (!c.alive) return;
  const w = c.weapon;
  if (w.type !== 'melee') return;
  aimBasis(c);
  const targets = [];
  for (const t of G.chars) {
    if (!t.alive || t.team === c.team) continue;
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, dy = t.pos.y - c.pos.y, dist = Math.hypot(dx, dz);
    const range = w.range * (c.heavyHit ? 1.4 : 1);
    if (dist > range || Math.abs(dy) > 1.8) continue;
    const dot = (dx * _f.x + dz * _f.z) / (dist * Math.hypot(_f.x, _f.z) || 1);
    if (dist > 1.0 && dot < w.arc) continue;
    _o.set(c.pos.x, c.pos.y + 1.4, c.pos.z);
    _e.set(t.pos.x, t.pos.y + 1.2, t.pos.z);
    if (!world.clear(_o, _e)) continue;
    targets.push({ t, dist });
  }
  targets.sort((a, b) => a.dist - b.dist);
  for (const { t } of w.multi ? targets : targets.slice(0, 1)) {
    const dir = new THREE.Vector3(t.pos.x - c.pos.x, 0, t.pos.z - c.pos.z).normalize();
    // behind them = you are at their back, or you face the same way they face (sliding in from behind counts)
    const behind = -Math.sin(t.yaw) * dir.x - Math.cos(t.yaw) * dir.z > 0.35 || Math.cos(c.yaw - t.yaw) > 0.55;
    const at = new THREE.Vector3(t.pos.x, t.pos.y + 1.3, t.pos.z);
    c.stats.hits++;
    fx.hitPuff(at, false); motion.impact(at, _o.set(c.pos.x, c.pos.y + 1.3, c.pos.z), weaponSlashColor(c));
    soundAt('stab', at, 1);
    const dmg = behind ? w.backstab || w.dmg * 1.5 : w.dmg;
    if (behind && w.backstab && c.isPlayer) { hud.banner('BACKSTAB!', '', '#ff4b4b', 0.6); Sound.play('head', 0.9); fx.emit(at, 16, { color: [0xff2b2b, 0xffffff], speed: 4, up: 2, life: 0.5, size: 0.09, grav: 8 }); }
    applyDamage(t, dmg, c, w.key, false, dir, at);
    c.heavyT = 0; // the stab already landed
  }
  c.heavyHit = false;
}

function applyDamage(t, amount, attacker, wkey, head, dir, at) {
  if (!t.alive || G.phase !== 'fight') return;
  // nobody can hurt themselves or their own team (your own explosions still launch you for rocket jumps)
  if (attacker && (attacker === t || attacker.team === t.team)) return;
  if (attacker && dir && AR.blocks(t, attacker, wkey, dir)) { AR.blockFx(t, at); return; } // a riot shield is in the way
  const back = canSendBack(t, attacker, wkey, dir);
  if (back && !t.remote) { sendBack(t, attacker, amount, head, wkey); return; }
  if (range() && attacker && attacker.isPlayer && t !== attacker) rangeHit(t, amount, head, wkey);
  if (attacker && attacker.buffT > 0) amount *= 1.2;
  if (t.shieldT > 0 && !t.remote) amount *= 0.65;
  if (t.remote) {
    if (!talks(attacker)) return;
    if (attacker.nb) { amount = Math.max(1, Math.round(amount)); netEvC(attacker, 'h', t.remote, amount, head ? 1 : 0, wkey, dir ? r2(dir.x) : 0, dir ? r2(dir.z) : 0, G.round); attacker.stats.dmg += Math.min(amount, Math.max(0, t.health)); t.flinch = Math.min(1, amount / 40); return; }
    if (G.cheats.insta) amount = 999;
    amount = Math.max(1, Math.round(amount));
    netEv('h', t.remote, amount, head ? 1 : 0, wkey, dir ? r2(dir.x) : 0, dir ? r2(dir.z) : 0, G.round);
    (NET.sent ||= []).push({ to: t.remote, dmg: amount, wkey, at: performance.now() }); if (NET.sent.length > 60) NET.sent.shift();
    if (back) return; // it hits their spinning katana
    attacker.stats.dmg += Math.min(amount, Math.max(0, t.health));
    t.flinch = Math.min(1, amount / 40);
    flashChar(t, head);
    G.lastHit = { t, back: !!WEAPONS[wkey] && amount >= 150 && WEAPONS[wkey].type === 'melee', air: !attacker.onGround, scoped: attacker.ads };
    hud.dmgNum(at || t.pos, amount, head);
    hud.hit(head ? 'head' : '');
    Sound.play(head ? 'head' : 'hit', 0.8, 0, 0, 1.25 - clamp(t.health - amount, 0, 100) * 0.0025);
    return;
  }
  if (t.isPlayer && G.cheats.god) return;
  if (t.bubble > 0) { const was = amount; amount = PW.absorb(t, amount); if (attacker && attacker.isPlayer && was - amount > 0.5) { hud.hit(''); Sound.play('pabsorb', 0.5); } if (amount < 0.5) return; }
  if (attacker && attacker.isPlayer && G.cheats.insta && t !== attacker) amount = 999;
  amount = Math.max(1, Math.round(amount));
  const real = Math.min(amount, t.health);
  t.health -= amount;
  t.flinch = Math.min(1, amount / 40);
  t.swingDir = Math.random() < 0.5 ? 1 : -1;
  if (attacker && attacker !== t) attacker.stats.dmg += real;
  const bot = G.bots.find((b) => b.c === t);
  if (bot) bot.onDamaged(attacker);
  if (t.isPlayer) {
    hud.hurt(attacker, amount);
    Sound.play('hurt', 0.7);
    G.shake = Math.max(G.shake, 0.012);
  }
  if (attacker && attacker.isPlayer && t !== attacker) {
    hud.dmgNum(at || t.pos, amount, head);
    flashChar(t, head);
    G.lastHit = { t, back: !!WEAPONS[wkey] && amount >= 150 && WEAPONS[wkey].type === 'melee', air: !attacker.onGround, scoped: attacker.ads };
    // the hit sound gets higher when they are almost out of health
    if (t.health > 0) { hud.hit(head ? 'head' : ''); Sound.play(head ? 'head' : 'hit', 0.8, 0, 0, 1.25 - t.health * 0.0025); }
  }
  if (t.tag) drawTag(t);
  if (t.health <= 0) kill(t, attacker, wkey, head, dir);
}

function kill(t, attacker, wkey, head, dir) {
  wkey = { x_spear: 'spear', x_frost: 'glacier', x_vortex: 'distortion' }[wkey] || wkey;
  t.alive = false;
  if (wkey === 'voidedge' || wkey === 'shadowreaper') voidKillFx(t);
  t.health = 0;
  t.stats.deaths++;
  if (attacker && attacker !== t) { attacker.stats.kills++; if (attacker.isPlayer && WEAPONS[wkey]) attacker.stats.wk[wkey] = (attacker.stats.wk[wkey] || 0) + 1; }
  const fin = attacker && attacker !== t && attacker.finisher && attacker.finisher !== 'none' ? attacker.finisher : null;
  t.emote = null;
  if (fin || t.isPlayer || !t.root.visible) { debris.burst(t, dir || _d.set(0, 0, 0), fin); t.root.visible = false; }
  else {
    // fall over first, then break apart
    const fwd = dir ? -Math.sin(t.yaw) * dir.x - Math.cos(t.yaw) * dir.z > 0 : false;
    const dw = WEAPONS[wkey] || {}, how = dw.type === 'rocket' || dw.type === 'throw' || (dw.pellets && attacker && attacker.pos.distanceTo(t.pos) < 7) ? 'blast' : head ? 'head' : dw.type === 'melee' ? pick(['spin', 'knees', 'spin']) : pick(['fall', 'fall', 'spin', 'knees']);
    t.startDeath(fwd, how); t.deathDir = (dir || _d.set(0, 0, 0)).clone();
    if (t.tag) t.tag.sp.visible = false;
  }
  if (fin) finisherFx(t, fin);
  if (NET.on && attacker === G.player && t.remote && t.myCharm && !Owned.has(t.myCharm)) claimCharm(t);
  hud.feed(attacker, t, wkey, head);
  if (G.botChat && attacker && attacker !== t) { const mel = wkey && WEAPONS[wkey] && WEAPONS[wkey].type === 'melee'; if (attacker.isPlayer) G.botChat.event(head ? 'head' : mel ? 'melee' : 'youKilled', t, 0.4); else if (t.isPlayer) G.botChat.event('killedYou', attacker, 0.35); }
  if (attacker && attacker.isPlayer && attacker !== t) {
    Sound.play('kill', 0.8);
    hud.hit('kill');
    hud.elim(t.name);
    G.punch -= 2.4 * shakeAmt();
    if (wkey && wkey !== 'admin') {
      const kw = WEAPONS[wkey] || {}, lh = G.lastHit && G.lastHit.t === t ? G.lastHit : {}, foes = G.chars.filter((c) => c.team !== attacker.team);
      showMedals(medalsFor({
        now: performance.now() / 1000, head, dist: t.pos.distanceTo(attacker.pos), air: !!lh.air && !attacker.onGround, targetAir: !t.onGround && t.pos.y > 0.8 && !t.slideT,
        noscope: !!kw.scope && !lh.scoped, backstab: !!lh.back, melee: kw.type === 'melee', hp: attacker.alive ? attacker.health : 100, payback: G.nemesis === t && !range(),
        ace: !ffa() && !range() && foes.length > 1 && foes.every((c) => !c.alive) && (G.roundKills = (G.roundKills || 0) + 1) >= foes.length,
      }));
      if (!ffa() && !range() && foes.some((c) => c.alive)) G.roundKills = (G.roundKills || 0) + 1;
      if (G.nemesis === t) G.nemesis = null;
    }
  }
  if (t.isPlayer) {
    G.deathPos.copy(camera.position);
    G.killer = attacker && attacker !== t ? attacker : null;
    if (G.killer) G.nemesis = G.killer;
    medalsReset(); hideMedals();
    G.deadAt = performance.now();
    if (NET.on) { netEv('k', attacker ? (attacker === t ? Online.myId : netId(attacker)) : 0, wkey, head ? 1 : 0, dir ? r2(dir.x) : 0, dir ? r2(dir.z) : 0, G.round); NET.sendT = 0; }
  }
  if (t.nb && NET.on) { netEvC(t, 'k', attacker && attacker !== t ? netId(attacker) : t.nb, wkey, head ? 1 : 0, dir ? r2(dir.x) : 0, dir ? r2(dir.z) : 0, G.round); NET.sendT = 0; }
  soundAt('land', t.pos, 0.8);
  if (range()) { t.respawnT = t.isPlayer ? 1.5 : 1.7; tutEvent('kill', { t, attacker, wkey }); return; }
  if (ffa()) { ffaKill(t, attacker, wkey); return; }
  checkRoundEnd();
}

function updateDying(dt) {
  if (G.paused && !NET.on) return;
  for (const c of G.chars) {
    if (!c.dying) continue;
    c.vel.x *= 1 - 3 * dt; c.vel.z *= 1 - 3 * dt;
    moveBody(c, world, dt);
    c.animate(dt);
    if (c.dying.t > 1.45) {
      c.dying = null; c.root.rotation.x = 0; c.root.rotation.z = 0;
      debris.burst(c, c.deathDir || _d.set(0, 0, 0), null);
      c.root.visible = false;
    }
  }
}
function applyCharShadows() {
  const hi = Settings.quality === 'high';
  for (const c of G.chars) c.setShadow(hi);
}
const _gb = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
function updateBlobs() {
  if (Settings.quality === 'high') return;
  for (const c of G.chars) {
    if (!c.blob || !c.alive) continue;
    _gb.set(c.pos.x, c.pos.y + 0.3, c.pos.z);
    const hit = world.raycast(_gb, _down, 12);
    const gy = hit ? c.pos.y + 0.3 - hit.t : 0;
    const h = c.pos.y - gy;
    c.blob.position.y = -h + 0.03;
    c.blob.scale.setScalar(Math.max(0.4, 1 - h * 0.12));
    c.blob.material.opacity = Math.max(0.1, 0.42 - h * 0.05);
  }
}
const DUST = { grass: 0x9a8a5a, snow: 0xffffff, carpet: 0xcbb98a, lava: 0x5a4a4a, pool: 0xe8f6ff, wood: 0xb99a72 };
const inWater = (pos) => (world.def.water || world.def.ocean) && pos.y < 0.25 && (world.def.water || Math.abs(pos.x) > world.W / 2 || Math.abs(pos.z) > world.D / 2);
function impactFx(pos, wall) {
  if (world.def.water && pos.y < 0.25) { fx.splash(pos, 0.6); return; }
  fx.impact(pos, { x: wall.nx, y: wall.ny, z: wall.nz });
  _e2.set(pos.x + wall.nx * 0.1, pos.y + wall.ny * 0.1, pos.z + wall.nz * 0.1);
  fx.smoke(_e2, 1, { color: 0xbdb6aa, size: 0.18, grow: 2.6, life: 0.55, alpha: 0.4, rise: 0.4, speed: 0.6, spread: 0.02 });
}
const _e2 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0), _v1 = new THREE.Vector3();
function warmup() {
  try {
    const hidden = [];
    for (const c of G.chars) for (const g of [...Object.values(c.guns || {}), ...Object.values(c.guns2 || {})]) if (!g.visible) { g.visible = true; hidden.push(g); }
    const temp = [];
    for (const kind of ['arrow', 'bolt', 'ball', 'rock', 'flare', 'nade', 'dagger', 'missile', 'spark']) { const m = takeMesh('p:' + kind, () => makeProjMesh(kind)); m.position.set(0, -60, 0); scene.add(m); temp.push(m); }
    const rk = takeMesh('rocket', () => { const g = new THREE.Group(); g.add(new THREE.Mesh(rocketGeo, rocketMat), new THREE.Mesh(rocketTip, rocketTipMat)); return g; });
    rk.position.set(0, -60, 0); scene.add(rk); temp.push(rk);
    renderer.compile(scene, camera);
    for (const g of hidden) g.visible = false;
    for (const m of temp) freeMesh(m);
    const vh = [], rv = vm.root.visible;
    vm.root.visible = true;
    for (const k in vm.models) if (!vm.models[k].visible) { vm.models[k].visible = true; vh.push(vm.models[k]); }
    renderer.compile(vm.scene, vm.camera);
    for (const m of vh) m.visible = false;
    vm.root.visible = rv;
  } catch (e) { console.warn('warmup', e); }
}

function bolt(t, color = 0xbfe6ff) {
  const top = new THREE.Vector3(t.pos.x, t.pos.y + 40, t.pos.z);
  let prev = top.clone();
  for (let i = 1; i <= 6; i++) { const nx = new THREE.Vector3(t.pos.x + rand(-1.2, 1.2) * (i < 6 ? 1 : 0), t.pos.y + 40 - (40 * i) / 6, t.pos.z + rand(-1.2, 1.2) * (i < 6 ? 1 : 0)); fx.tracer(prev, nx, color); prev = nx; }
  fx.flashLight(_e, 60, 0.15);
}
const FIN_ICONS = { frost: ['❄', '#e8f8ff'], galaxy: ['✦', '#d8c8ff'], sakura: ['🌸', '#ffffff'], candy: ['🍬', '#ffffff'], pumpkin: ['🎃', '#ffffff'], holy: ['✦', '#fff3b0'], bubblegum: ['○', '#ffb6e1'], diamond: ['✦', '#ffffff'], glitch: ['▮', '#00ffd5'] };
// the generated finishers (Ruby Shatter, Lava Tornado, ...): particles + sound by how they break apart, extras by look
function genFinisherFx(t, d) {
  const col = d.parts, near = t.pos.distanceTo(camera.position) < 25;
  switch (d.motion) {
    case 'shatter': fx.emit(_e, 32, { color: col, speed: 6.5, up: 3, life: 0.9, size: 0.09, grav: 14 }); soundAt('glass', t.pos, 0.9); break;
    case 'statue': fx.emit(_e, 22, { color: col, speed: 2.5, up: 2, life: 1.2, size: 0.07, grav: 1 }); soundAt('snap', t.pos, 0.7); break;
    case 'ascend': for (let i = 0; i < 4; i++) fx.emit(_e, 9, { color: col, speed: 0.5, up: 4 + i, life: 1.6, size: 0.08, grav: -2 }); soundAt('heal', t.pos, 0.8); break;
    case 'haunt': fx.emit(_e, 20, { color: col, speed: 1.5, up: 2.5, life: 1.4, size: 0.12, grav: -1.5 }); fx.smoke(_e, 4, { color: col[0], size: 0.8, grow: 1.5, life: 1.2, alpha: 0.35, rise: 1.2 }); soundAt('warble', t.pos, 0.7); break;
    case 'pixel': fx.emit(_e, 40, { color: col, speed: 2.5, up: 2, life: 1, size: 0.12, grav: 3 }); soundAt('pop', t.pos, 0.8); break;
    case 'boom': fx.explosion(_e, 2.4); fx.emit(_e, 40, { color: col, speed: 9, up: 6, life: 1, size: 0.1, grav: 10 }); soundAt('explode', t.pos, 0.9); if (near) G.shake = Math.max(G.shake, 0.04); break;
    case 'tornado': for (let i = 0; i < 5; i++) { _e2.set(t.pos.x, t.pos.y + 0.3 + i * 0.5, t.pos.z); fx.emit(_e2, 8, { color: col, speed: 3.5, up: 2.5 + i * 0.6, life: 1.4, size: 0.07, grav: -1 }); } fx.dust(t.pos, col[0], 8, 0.6); soundAt('warble', t.pos, 0.8); break;
    case 'implode': fx.flashLight(_e, 40, 0.5); fx.emit(_e, 30, { color: col, speed: 1.2, up: 0.5, life: 0.9, size: 0.08, grav: 0 }); soundAt('warp', t.pos, 0.9); setTimeout(() => { fx.emit(_e2.set(t.pos.x, t.pos.y + 1.1, t.pos.z), 36, { color: col, speed: 8, up: 2, life: 0.7, size: 0.09, grav: 4 }); fx.flashLight(_e2, 80, 0.12); }, 650); break;
    case 'melt': fx.smoke(_e, 5, { color: col[0], size: 0.7, grow: 1.4, life: 1.4, alpha: 0.4, rise: 0.6 }); fx.emit(_e, 16, { color: col, speed: 1.5, up: 1, life: 1.2, size: 0.07, grav: 8 }); soundAt('hiss', t.pos, 0.8); break;
    case 'balloon': fx.emit(_e, 24, { color: col, speed: 3, up: 3, life: 1.2, size: 0.08, grav: 4 }); soundAt('boing', t.pos, 0.8); break;
    case 'rocket': _e2.set(t.pos.x, t.pos.y + 30, t.pos.z); fx.tracer(_e, _e2, col[0]); fx.smoke(t.pos, 6, { color: 0xcfcfcf, size: 1, grow: 2, life: 1.2, alpha: 0.5, rise: 0.4, speed: 2 }); fx.emit(t.pos, 30, { color: [0xff6a1a, 0xffd23f, ...col], speed: 3, up: 1, life: 0.8, size: 0.09, grav: 3 }); soundAt('rpg', t.pos, 0.9); break;
    case 'bounce': fx.emit(_e, 26, { color: col, speed: 4, up: 4, life: 1.1, size: 0.08, grav: 9 }); soundAt('boing', t.pos, 0.9); break;
  }
  if (d.theme === 'storm') { bolt(t, 0xbfe6ff); soundAt('thunder', t.pos, 0.8); }
  if (d.theme === 'holy') { _e2.set(t.pos.x, t.pos.y + 30, t.pos.z); fx.tracer(t.pos, _e2, 0xfff3b0); fx.flashLight(_e, 50, 0.3); }
  if (d.theme === 'lava') fx.smoke(_e, 3, { color: 0x2a2220, size: 0.9, grow: 2, life: 1.4, alpha: 0.5, rise: 1.5 });
  const go = (ms, f) => setTimeout(() => { if (G.state === 'match') f(at); }, ms), at = new THREE.Vector3(t.pos.x, t.pos.y + 1.1, t.pos.z), hit = (k) => { if (near) G.shake = Math.max(G.shake, k); };
  switch (d.motion) {
    case 'abduct': soundAt('warble', at, 0.9); go(500, (p) => { soundAt('warp', p, 0.7); fx.emit(p, 26, { color: col, speed: 1, up: 3.5, life: 1.4, size: 0.06, grav: -1.5 }); }); go(1500, (p) => fx.flashLight(p.setY(t.pos.y + 5), 40, 0.4)); break;
    case 'slice': soundAt('knife', at, 1); fx.emit(at, 18, { color: col, speed: 5, up: 1, life: 0.5, size: 0.06, grav: 6 }); go(620, (p) => soundAt('land', p, 0.9)); break;
    case 'meteor': soundAt('rpg', at, 0.8); go(590, (p) => { fx.explosion(p, 3.4); fx.emit(p, 46, { color: col, speed: 11, up: 7, life: 1.1, size: 0.12, grav: 12 }); fx.dust(t.pos, 0x6a5a4a, 12, 0.9); soundAt('explode', p, 1.1); hit(0.06); }); break;
    case 'freeze': soundAt('freeze', at, 1); fx.smoke(at, 5, { color: 0xdff4ff, size: 0.9, grow: 1.6, life: 1.1, alpha: 0.4, rise: 0.2 }); go(1040, (p) => { fx.emit(p, 60, { color: [...col, 0xffffff], speed: 7, up: 3, life: 0.9, size: 0.1, grav: 14 }); soundAt('glass', p, 1); hit(0.02); }); break;
    case 'dust': soundAt('hiss', at, 0.9); fx.dust(t.pos, col[0], 5, 0.5); break;
    case 'firework': soundAt('flare', at, 1); go(840, (p) => { p.y = t.pos.y + 8.6; for (let i = 0; i < 3; i++) go(i * 170, () => { const q = p.clone().add(new THREE.Vector3(rand(-1.6, 1.6), rand(-0.6, 1.4), rand(-1.6, 1.6))); fx.emit(q, 44, { color: i === 1 ? [0xffffff, ...col] : col, speed: 8.5, up: 1, life: 1.5, size: 0.11, grav: 3 }); fx.flashLight(q, 90, 0.16); soundAt(i ? 'pop' : 'explode', q, 1); }); }); break;
    case 'blackhole': soundAt('warp', at, 1); fx.flashLight(at, 30, 0.8); go(300, (p) => fx.emit(p, 20, { color: col, speed: 2.5, up: 0.5, life: 1.2, size: 0.07, grav: -0.5 })); go(1950, (p) => { p.y = t.pos.y + 1.7; fx.emit(p, 50, { color: [...col, 0xffffff], speed: 10, up: 1, life: 0.6, size: 0.08, grav: 1 }); fx.flashLight(p, 160, 0.14); soundAt('boing', p, 0.9); hit(0.03); }); break;
    case 'crush': go(310, () => { fx.dust(t.pos, 0xcbbfa6, 16, 1.1); fx.emit(t.pos, 26, { color: [...col, 0xd0d0d0], speed: 6, up: 2.5, life: 0.7, size: 0.1, grav: 14 }); soundAt('explode', t.pos, 0.8); soundAt('stepMetal', t.pos, 1); hit(0.06); }); break;
  }
  const ic = FIN_ICONS[d.theme];
  if (ic) for (let i = 0; i < 8; i++) fx.icon(_e2.set(t.pos.x + rand(-0.6, 0.6), t.pos.y + rand(0.6, 1.8), t.pos.z + rand(-0.6, 0.6)), ic[0], ic[1], { up: rand(0.6, 1.6), life: 1.6, size: 0.35, drift: 1.5 });
}
function finisherFx(t, fin) {
  _e.set(t.pos.x, t.pos.y + 1.1, t.pos.z);
  if (FIN_DEF[fin]) { genFinisherFx(t, FIN_DEF[fin]); return; }
  switch (fin) {
    case 'fin_gold': fx.emit(_e, 26, { color: [0xffd23f, 0xfff3b0], speed: 3, up: 2, life: 1.2, size: 0.07, grav: 1 }); soundAt('buy', t.pos, 0.7); break;
    case 'fin_ice': fx.emit(_e, 30, { color: [0xbfefff, 0xffffff, 0x6fd0ff], speed: 6, up: 3, life: 0.9, size: 0.1, grav: 14 }); soundAt('bounce', t.pos, 0.8); break;
    case 'fin_ascend': for (let i = 0; i < 4; i++) fx.emit(_e, 10, { color: [0xfff6d0, 0xffffff], speed: 0.5, up: 4 + i, life: 1.6, size: 0.08, grav: -2 }); soundAt('heal', t.pos, 0.8); break;
    case 'fin_ghost': fx.emit(_e, 20, { color: [0xd8f0ff, 0x9fd0ff], speed: 1.5, up: 2.5, life: 1.4, size: 0.12, grav: -1.5 }); break;
    case 'fin_confetti': fx.emit(_e, 60, { color: [0xff3b3b, 0xffd23f, 0x4be05b, 0x3aa0ff, 0xc04cff, 0xff8ad8], speed: 7, up: 6, life: 1.6, size: 0.08, grav: 9 }); soundAt('boing', t.pos, 0.7); break;
    case 'fin_lightning': {
      const top = new THREE.Vector3(t.pos.x, t.pos.y + 40, t.pos.z);
      let prev = top.clone();
      for (let i = 1; i <= 6; i++) { const nx = new THREE.Vector3(t.pos.x + rand(-1.2, 1.2) * (i < 6 ? 1 : 0), t.pos.y + 40 - (40 * i) / 6, t.pos.z + rand(-1.2, 1.2) * (i < 6 ? 1 : 0)); fx.tracer(prev, nx, 0xbfe6ff); prev = nx; }
      fx.flashLight(_e, 60, 0.15);
      fx.emit(_e, 24, { color: [0xbfe6ff, 0xffffff], speed: 6, up: 3, life: 0.5, size: 0.08, grav: 8 });
      soundAt('rpg', t.pos, 0.9);
      G.shake = Math.max(G.shake, t.pos.distanceTo(camera.position) < 25 ? 0.03 : 0);
      break;
    }
    case 'fin_pixel': fx.emit(_e, 40, { color: [0x55ffcc, 0x22aa88, 0xffffff], speed: 2.5, up: 2, life: 1, size: 0.12, grav: 3 }); break;
  }
}
async function claimCharm(t) {
  const r = await Net.call('rv_charm_claim', { p_victim: t.remote });
  if (r && r.ok) { setOwned(r.owned); const ch = charmById(r.id); hud.banner('NEW CHARM!', ch ? ch.name : 'You won a charm', '#ffd23f', 2.2); Sound.play('buy', 0.8); }
}

function startReload(c) {
  const w = c.weapon;
  if ((w.type !== 'gun' && w.type !== 'rocket') || w.inf || w.tank || c.reloadT > 0 || c.mags[w.key] >= w.mag || c.switchT > 0 || c.burstLeft > 0) return;
  c.reloadT = w.reload;
  c.pendingReload = 0;
  c.spin = 0;
  if (c.isPlayer) Sound.play('reload', 0.5); else soundAt('reload', c.pos, 0.4);
}

function selectSlot(c, i) {
  if (!c || !c.alive || i < 0 || i >= c.loadout.length || i === c.slot) return;
  if (i === 3 && c.util <= 0 && !hasSatchel(c)) return;
  if (c.heavyT > 0) { c.stabT = STAB_TIME; c.stabKey = c.weaponKey; c.heavyT = 0; c.heavyHit = false; if (c.isPlayer) Sound.play('knife', 0.5); }
  c.prevSlot = c.slot;
  c.slot = i;
  c.reloadT = 0; c.cool = 0; c.attackT = 0; c.meleeT = -1; c.pendingReload = 0;
  c.burstLeft = 0; c.fan = 0; c.drawP = 0; c.healT = 0; c.spin = 0; c.pumpT = 0; c.boltT = 0; c.deflectT = 0; c.qmT = 0; c.aurCd = 0; c.shieldT = 0;
  c.switchT = c.weapon.draw;
  c.showWeapon();
  if (c.isPlayer) { vm.setWeapon(c.weaponKey); Sound.play('equip', 0.5); }
}

// ---------------------------------------------------------------- grenades, flashbangs, rockets
function throwUtil(c, w) {
  aimBasis(c);
  const mesh = takeMesh('n:' + w.key, () => makeWeaponMesh(w.key, { shadow: true }));
  mesh.scale.setScalar(1.6); mesh.rotation.set(0, 0, 0);
  const pos = new THREE.Vector3(c.pos.x, c.pos.y + c.eyeY - 0.1, c.pos.z).addScaledVector(_f, 0.5).addScaledVector(_r, 0.15);
  const vel = _f.clone().multiplyScalar(18).addScaledVector(UP, 2).addScaledVector(c.vel, 0.35);
  mesh.position.copy(pos);
  scene.add(mesh);
  addNade(c, w, pos, vel, mesh);
  if (c.isPlayer) { vm.fire('throw'); Sound.play('throw', 0.6); netEv('t', w.key, r2(pos.x), r2(pos.y), r2(pos.z), r2(vel.x), r2(vel.y), r2(vel.z)); } else { soundAt('throw', c.pos, 0.6); if (c.nb) netEvC(c, 't', w.key, r2(pos.x), r2(pos.y), r2(pos.z), r2(vel.x), r2(vel.y), r2(vel.z)); }
}
function addNade(c, w, pos, vel, mesh) {
  if (!mesh) { mesh = takeMesh('n:' + w.key, () => makeWeaponMesh(w.key, { shadow: true })); mesh.scale.setScalar(1.6); mesh.rotation.set(0, 0, 0); mesh.position.copy(pos); scene.add(mesh); }
  const fuse = w.kind === 'satchel' ? (c.isPlayer || c.remote ? 60 : 1.3) : w.kind === 'pad' ? 25 : w.kind === 'mine' ? 40 : w.kind === 'fire' || w.kind === 'warp' || w.kind === 'elixir' ? 8 : w.fuse;
  G.nades.push({ owner: c, w, pos, vel, fuse, mesh, blink: 0, spin: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)) });
}
const hasSatchel = (c) => G.nades.some((n) => n.owner === c && n.w.kind === 'satchel');
function detonate(c) {
  let any = false;
  for (let i = G.nades.length - 1; i >= 0; i--) {
    const n = G.nades[i];
    if (n.owner !== c || n.w.kind !== 'satchel') continue;
    explodeAt(n.pos, c, 'satchel', n.w.radius, n.w.dmg, 0.15, 14);
    freeMesh(n.mesh);
    G.nades.splice(i, 1);
    any = true;
  }
  if (!any) return;
  if (c.isPlayer) { vm.fire('detonate'); Sound.play('beep', 0.5); netEv('d'); NET.sendT = 0; }
  if (c.util <= 0 && c.slot === 3) c.afterThrow = 0.3;
}
function nadeHit(p) {
  for (const b of world.rayBoxes) {
    if (p.x + 0.09 > b.minX && p.x - 0.09 < b.maxX && p.y + 0.09 > b.minY && p.y - 0.09 < b.maxY && p.z + 0.09 > b.minZ && p.z - 0.09 < b.maxZ) return true;
  }
  return world.hulls.length > 0 && world.hullHit(p, 0.09);
}
function updateNades(dt) {
  for (let i = G.nades.length - 1; i >= 0; i--) {
    const n = G.nades[i];
    if (n.stuck) n.vel.set(0, 0, 0); else n.vel.y -= 18 * dt;
    if (!n.stuck && n.vel.lengthSq() > 9) for (const t of G.chars) if (t.deflectT > 0 && t.team !== n.owner.team && Math.hypot(t.pos.x - n.pos.x, t.pos.z - n.pos.z) < 1.7 && Math.abs(t.pos.y + 1.1 - n.pos.y) < 1.5 && deflecting(t, n.pos)) { bounceBack(n, t); n.vel.y += 2.5; break; }
    let bounced = 0;
    for (const ax of ['x', 'z', 'y']) {
      n.pos[ax] += n.vel[ax] * dt;
      if (nadeHit(n.pos)) {
        n.pos[ax] -= n.vel[ax] * dt;
        if (n.w.kind === 'satchel' || n.w.kind === 'pad' || n.w.kind === 'mine') { n.vel.set(0, 0, 0); n.spin.set(0, 0, 0); n.stuck = true; n.armT = 1; if (n.w.kind === 'pad') n.mesh.rotation.set(0, 0, 0); soundAt('bounce', n.pos, 0.5); break; }
        if (n.w.kind === 'fire' || n.w.kind === 'warp' || n.w.kind === 'elixir') { n.impact = true; break; }
        bounced = Math.max(bounced, Math.abs(n.vel[ax]));
        n.vel[ax] *= -0.42;
        if (ax === 'y') { n.vel.x *= 0.72; n.vel.z *= 0.72; n.spin.multiplyScalar(0.6); }
      }
    }
    if (bounced > 2.5) soundAt('bounce', n.pos, 0.6);
    n.mesh.position.copy(n.pos);
    n.mesh.rotation.x += n.spin.x * dt; n.mesh.rotation.y += n.spin.y * dt; n.mesh.rotation.z += n.spin.z * dt;
    n.fuse -= dt;
    if (n.w.kind === 'satchel') {
      n.blink -= dt;
      if (n.blink <= 0) { n.blink = 0.7; fx.emit(n.pos, 1, { color: [0xff2020], speed: 0, up: 0, life: 0.15, size: 0.07, grav: 0 }); }
      if (n.fuse <= 0) { if (n.owner.remote) { freeMesh(n.mesh); G.nades.splice(i, 1); } else detonate(n.owner); continue; }
    }
    if (n.impact) {
      if (n.w.kind === 'fire') { addZone('fire', n.pos, n.w.radius, 5, n.owner); soundAt('glass', n.pos, 0.9); soundAt('flame', n.pos, 0.8); }
      else if (n.w.kind === 'elixir') { if (!n.owner.remote) AR.elixir(n.owner, n.pos); }
      else if (n.w.kind === 'warp' && !n.owner.remote && n.owner.alive) {
        if (n.owner.isPlayer) Sound.play('warp', 0.7); else soundAt('warp', n.pos, 0.7); n.owner.pos.set(n.pos.x, n.pos.y + 0.15, n.pos.z); n.owner.vel.set(0, 0, 0); fx.emit(n.pos, 24, { color: [0xc04cff, 0xffffff], speed: 4, up: 2, life: 0.5, size: 0.1, grav: 0 }); soundAt('flash', n.pos, 0.5); }
      freeMesh(n.mesh); G.nades.splice(i, 1); continue;
    }
    if (n.stuck && n.w.kind === 'pad') {
      for (const c of G.chars) {
        if (!c.alive || c.remote || c.vel.y > 1) continue;
        if (Math.hypot(c.pos.x - n.pos.x, c.pos.z - n.pos.z) < 0.95 && Math.abs(c.pos.y - n.pos.y) < 0.7) { c.vel.y = 24; c.onGround = false; c.launchT = 1.4; soundAt('boing', n.pos, 0.9); fx.emit(n.pos, 12, { color: [0x34e0a8, 0xffffff], speed: 3, up: 4, life: 0.4, size: 0.08, grav: 6 }); }
      }
    }
    if (n.stuck && n.w.kind === 'mine' && (n.armT -= dt) <= 0 && !n.owner.remote) {
      if (G.chars.some((c) => c.alive && c.team !== n.owner.team && c.pos.distanceTo(n.pos) < 2.8)) { explodeAt(n.pos, n.owner, n.w.key, n.w.radius, n.w.dmg, 0.3, 10); freeMesh(n.mesh); G.nades.splice(i, 1); continue; }
    }
    if (n.fuse <= 0) {
      if (n.w.kind === 'smoke') addZone('smoke', n.pos, n.w.radius, 9, n.owner);
      else if (n.w.kind === 'pad' || n.w.kind === 'mine' || n.w.kind === 'fire' || n.w.kind === 'warp' || n.w.kind === 'elixir') {}
      else if (n.w.kind === 'flash') flashAt(n.pos, n.w.radius);
      else explodeAt(n.pos, n.owner, n.w.key, n.w.radius, n.w.dmg, 0.3, 10);
      freeMesh(n.mesh);
      G.nades.splice(i, 1);
    }
  }
}
// ---------------------------------------------------------------- projectiles (bow, crossbow, paintball, slingshot, flare gun, grenade launcher)
function throwDagger(c, side) {
  if (!c.alive) return;
  const w = WEAPONS.daggers;
  aimBasis(c);
  _o.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z);
  const from = _e.copy(_o).addScaledVector(_f, 0.45).addScaledVector(_r, 0.16 * side).addScaledVector(_u, -0.12);
  _d.copy(_f).addScaledVector(_r, -0.012 * side).normalize();
  spawnProj(c, from.clone(), _d.clone(), w);
  if (c.isPlayer) { Sound.play('knife', 0.7); netEv('p', 'daggers', r2(from.x), r2(from.y), r2(from.z), r2(_d.x * 1000) / 1000, r2(_d.y * 1000) / 1000, r2(_d.z * 1000) / 1000); }
}
// reuse meshes for bullets / rockets / grenades instead of making new ones every shot (less stutter)
const POOL = new Map();
function takeMesh(key, make) { const a = POOL.get(key), m = a && a.length ? a.pop() : make(); m.userData.poolKey = key; m.visible = true; return m; }
function freeMesh(m) { if (!m) return; scene.remove(m); const k = m.userData.poolKey; if (!k) return; let a = POOL.get(k); if (!a) POOL.set(k, (a = [])); if (a.length < 24) a.push(m); }
function spawnProj(c, pos, dir, w) {
  const mesh = takeMesh('p:' + w.proj.kind, () => makeProjMesh(w.proj.kind));
  mesh.position.copy(pos);
  mesh.lookAt(_e.copy(pos).add(dir));
  mesh.rotateY(Math.PI);
  scene.add(mesh);
  const pull = w.charge ? c.pull ?? 1 : 1; // a bow that is only half pulled shoots slower and weaker
  G.projs.push({ owner: c, w, pos: pos.clone(), vel: dir.clone().multiplyScalar(w.proj.speed * (0.45 + 0.55 * pull)), k: w.charge ? 0.42 + 0.58 * pull : 1, mesh, life: w.proj.fuse || 5, b: 0 });
}
function clearProjs() { for (const p of G.projs || []) freeMesh(p.mesh); G.projs = []; }
const _pd = new THREE.Vector3();
function updateProjs(dt) {
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const p = G.projs[i], P = p.w.proj;
    p.life -= dt;
    if (P.guided && p.owner.alive) { // steer toward where the shooter is looking
      aimBasis(p.owner);
      _o.set(p.owner.pos.x, p.owner.pos.y + p.owner.eyeY, p.owner.pos.z);
      const h = world.raycast(_o, _f, 220);
      _e.copy(_o).addScaledVector(_f, h ? h.t : 220).sub(p.pos);
      if (_e.lengthSq() > 4) { const sp = p.vel.length(); _pd.copy(p.vel).divideScalar(sp || 1).lerp(_e.normalize(), Math.min(1, dt * 4)).normalize(); p.vel.copy(_pd).multiplyScalar(sp); }
    }
    if (P.kind === 'missile' || P.kind === 'nade' || P.kind === 'spark') {
      p.trail = (p.trail || 0) - dt;
      if (p.trail <= 0) {
        p.trail = 0.025;
        if (P.kind === 'spark') fx.emit(p.pos, 2, { color: [0x7ffcff, 0xffffff], speed: 0.8, up: 0, life: 0.2, size: 0.06, grav: 0 });
        else fx.smoke(p.pos, 1, { color: [0xdddddd, 0xbbbbbb], size: P.kind === 'missile' ? 0.35 : 0.15, grow: 3.5, life: P.kind === 'missile' ? 1.1 : 0.6, alpha: 0.45, rise: 0.3, speed: 0.2, spread: 0.04 });
      }
    }
    if (P.kind === 'plasma' || P.kind === 'star' || P.kind === 'void' || P.kind === 'frost' || P.kind === 'bouncy') {
      const col = { plasma: [0xff9a2b, 0xffd08a], star: [0xffc93a, 0xfff2b0], void: [0xa35cff, 0x3a1470], frost: [0xbfeeff, 0xffffff], bouncy: [0xff6a5a, 0xffc0b0] }[P.kind]; fx.emit(p.pos, P.kind === 'bouncy' ? 1 : 2, { color: col, speed: 0.5, up: 0, life: P.kind === 'bouncy' ? 0.14 : 0.3, size: P.kind === 'bouncy' ? 0.05 : 0.09, grav: 0 }); if (P.kind === 'star') p.mesh.rotateZ(dt * 9); }
    p.vel.y -= (P.grav || 0) * dt;
    const step = p.vel.length() * dt;
    _pd.copy(p.vel).divideScalar(p.vel.length() || 1);
    const wall = world.raycast(p.pos, _pd, step);
    let maxT = wall ? wall.t : step, hit = null, head = false;
    for (const t of G.chars) {
      if (!t.alive || t === p.owner || t.team === p.owner.team) continue;
      const q = t.hitRay(p.pos, _pd, maxT, 0.07);
      if (q && q.t <= maxT) { maxT = q.t; hit = t; head = q.head; }
    }
    p.pos.addScaledVector(_pd, maxT);
    if (hit && !p.w.pierce && deflecting(hit, p.pos)) { bounceBack(p, hit); p.life = 5; continue; }
    if (wall && !hit && P.bounce && p.b < P.bounce && p.life > 0) { // bounce off walls and floors
      const k = 2 * (p.vel.x * wall.nx + p.vel.y * wall.ny + p.vel.z * wall.nz), v0 = Math.abs(k) / 2; p.vel.x -= k * wall.nx; p.vel.y -= k * wall.ny; p.vel.z -= k * wall.nz; p.vel.multiplyScalar(P.rest || 1); p.pos.x += wall.nx * 0.03; p.pos.y += wall.ny * 0.03; p.pos.z += wall.nz * 0.03; p.b++; p.mesh.position.copy(p.pos); if (v0 > 3) soundAt('bounce', p.pos, 0.35); continue;
    }
    p.mesh.position.copy(p.pos);
    p.mesh.lookAt(_e.copy(p.pos).add(_pd));
    p.mesh.rotateY(Math.PI);
    if (P.kind === 'flare') fx.emit(p.pos, 1, { color: [0xffb32b, 0xff5a1a], speed: 0.4, up: 0.3, life: 0.3, size: 0.1, grav: 0 });
    if (!hit && outOfMap(p.pos)) { freeMesh(p.mesh); G.projs.splice(i, 1); continue; }
    if (hit || wall || p.life <= 0) {
      if (AR.shotEnd(p, hit)) { freeMesh(p.mesh); G.projs.splice(i, 1); continue; }
      if (P.zone) addZone('fire', p.pos, P.zone, 2.6, p.owner);
      if (P.explode) explodeAt(p.pos, p.owner, p.w.key, P.radius, p.w.dmg, 0.3, 10);
      else if (hit && !p.owner.remote) {
        applyDamage(hit, p.w.dmg * (p.k || 1) * (head ? p.w.head : 1), p.owner, p.w.key, head, _pd.clone(), p.pos.clone());
        statusHit(hit, p.w, p.owner);
        if (p.owner.isPlayer) { p.owner.stats.hits++; if (head) p.owner.stats.heads++; }
      }
      if (P.paint || P.kind === 'ball') fx.emit(p.pos, 14, { color: [0xff3bd0, 0x3aa0ff, 0xffd23f, 0x4be05b], speed: 3, up: 1, life: 0.6, size: 0.08, grav: 8 });
      else if (wall && !P.explode) impactFx(p.pos, wall);
      if (P.burn) fx.emit(p.pos, 10, { color: [0xff7a1d, 0xffc21a], speed: 2, up: 2, life: 0.5, size: 0.1, grav: -1 });
      freeMesh(p.mesh);
      G.projs.splice(i, 1);
    }
  }
}
// burning, freezing and paint
function statusHit(t, w, by) {
  if (!t || t.remote || !t.alive || (by && (deflecting(t, by.pos) || AR.blocks(t, by, w.key)))) return;
  if (w.burn || (w.proj && w.proj.burn)) { t.burnT = 3; t.burnBy = by; }
  if (w.slow) t.slowT = 1.4;
  if (w.flame === 'paint' && !t.isPlayer) t.blindT = Math.max(t.blindT || 0, 0.6);
  if (w.flame === 'paint' && t.isPlayer) G.blind = Math.max(G.blind, 0.35);
}
function flameFx(o, dir, w) {
  const col = w.flame === 'ice' ? [0xbfefff, 0xffffff, 0x6fd0ff] : w.flame === 'paint' ? [0xff3bd0, 0x3aa0ff, 0xffd23f] : [0xffc21a, 0xff7a1d, 0xff3b1d];
  for (let d = 0.6; d < w.range; d += w.range / 6) {
    _e.copy(o).addScaledVector(dir, d);
    fx.emit(_e, 1, { color: col, speed: 0.8, up: w.flame === 'fire' ? 1 : 0.2, life: 0.18 + d * 0.012, size: 0.12 + d * 0.035, grav: w.flame === 'fire' ? -2 : 1 });
  }
}
// ---------------------------------------------------------------- fire pools and smoke clouds
const smokeMat = new THREE.MeshBasicMaterial({ color: 0xc9ced6, transparent: true, opacity: 0.0, depthWrite: false });
function addZone(kind, pos, r, life, owner) {
  const z = { kind, pos: pos.clone(), r, life, max: life, owner, tick: 0, meshes: [] };
  if (kind === 'smoke') for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * rand(0.45, 0.7), 12, 10), smokeMat.clone());
    m.position.set(pos.x + rand(-r, r) * 0.5, pos.y + rand(0.5, 2.5), pos.z + rand(-r, r) * 0.5);
    scene.add(m); z.meshes.push(m);
  }
  if (kind === 'smoke') soundAt('hiss', pos, 0.8);
  G.zones.push(z);
}
function clearZones() { for (const z of G.zones || []) for (const m of z.meshes) scene.remove(m); G.zones = []; }
function updateZones(dt) {
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    z.life -= dt; z.tick += dt;
    if (z.kind === 'fire') {
      if (Math.random() < 0.8) { _e.set(z.pos.x + rand(-z.r, z.r) * 0.7, z.pos.y + 0.1, z.pos.z + rand(-z.r, z.r) * 0.7); fx.emit(_e, 2, { color: [0xffc21a, 0xff7a1d, 0xff3b1d], speed: 0.6, up: 2.2, life: 0.5, size: 0.22, grav: -1.5 }); }
      if (z.tick >= 0.35) {
        z.tick = 0;
        for (const c of G.chars) if (c.alive && !c.remote && Math.hypot(c.pos.x - z.pos.x, c.pos.z - z.pos.z) < z.r && Math.abs(c.pos.y - z.pos.y) < 2 && (c.team !== z.owner.team || c === z.owner)) applyDamage(c, c === z.owner ? 4 : 8, z.owner, 'molotov', false, null, null);
      }
    } else {
      const a = Math.min(1, (z.max - z.life) / 0.6, z.life / 1.2) * 0.85;
      for (const m of z.meshes) { m.material.opacity = a; m.position.y += dt * 0.05; }
    }
    if (z.life <= 0) { for (const m of z.meshes) scene.remove(m); G.zones.splice(i, 1); }
  }
}
// smoke blocks sight lines (bots can't see you through it)
function smokeBlocks(a, b) {
  for (const z of G.zones) {
    if (z.kind !== 'smoke' || z.life < 0.5) continue;
    const c = _e.set(z.pos.x, z.pos.y + 1.5, z.pos.z);
    const ab = _d.subVectors(b, a), t = clamp(_r.subVectors(c, a).dot(ab) / ab.lengthSq(), 0, 1);
    if (_u.copy(a).addScaledVector(ab, t).distanceTo(c) < z.r * 0.8) return true;
  }
  return false;
}

const rocketGeo = (() => {
  const body = new THREE.CylinderGeometry(0.07, 0.07, 0.45, 8).rotateX(Math.PI / 2);
  return body;
})();
const rocketMat = new THREE.MeshStandardMaterial({ color: 0x56663f, roughness: 0.5 });
const rocketTip = new THREE.ConeGeometry(0.075, 0.22, 8).rotateX(-Math.PI / 2).translate(0, 0, -0.33);
const rocketTipMat = new THREE.MeshStandardMaterial({ color: 0xd63a3a, roughness: 0.4 });
const rocketGoldMat = new THREE.MeshStandardMaterial({ color: 0xe8b445, metalness: 1, roughness: 0.2, emissive: 0x5a3a00 }), rocketGoldTip = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, metalness: 0.9, roughness: 0.3 });
function spawnRocket(c, pos, dir, w) {
  const au = !!w.gold;
  const mesh = takeMesh(au ? 'rocketau' : 'rocket', () => { const g = new THREE.Group(); g.add(new THREE.Mesh(rocketGeo, au ? rocketGoldMat : rocketMat), new THREE.Mesh(rocketTip, au ? rocketGoldTip : rocketTipMat)); g.children.forEach((m) => (m.castShadow = true)); return g; });
  mesh.position.copy(pos);
  scene.add(mesh);
  G.rockets.push({ owner: c, w, pos: pos.clone(), vel: dir.clone().multiplyScalar(w.projSpeed), mesh, life: 4 });
}
// rockets and shots that fly out of the map (into the sky or over the walls) just fizzle: they can't blow up on
// something invisible up there and hurt anyone
function outOfMap(p) {
  const top = ((world.def && world.def.wallH) || 10) + 12, far = world.def && world.def.open ? 40 : 4, mx = (world.W || 60) / 2 + far, mz = (world.D || 60) / 2 + far;
  return p.y > top || Math.abs(p.x) > mx || Math.abs(p.z) > mz;
}
function updateRockets(dt) {
  for (let i = G.rockets.length - 1; i >= 0; i--) {
    const r = G.rockets[i];
    r.life -= dt;
    r.trail = (r.trail || 0) - dt;
    if (r.trail <= 0) { r.trail = 0.02; fx.smoke(r.pos, 1, { color: [0xdddddd, 0xbbbbbb], size: 0.25, grow: 4, life: 1.1, alpha: 0.5, rise: 0.3, speed: 0.25, spread: 0.05 }); fx.emit(r.pos, 1, { color: [0xffb040, 0xff6a1a], speed: 0.6, up: 0, life: 0.15, size: 0.12, grav: 0 }); }
    const step = r.vel.length() * dt;
    _d.copy(r.vel).normalize();
    let tHit = step, hit = false, who = null;
    const wall = world.raycast(r.pos, _d, step);
    if (wall) { tHit = wall.t; hit = true; }
    for (const t of G.chars) {
      if (!t.alive || t === r.owner || t.team === r.owner.team) continue;
      const q = t.hitRay(r.pos, _d, tHit, 0.1);
      if (q && q.t <= tHit) { tHit = q.t; hit = true; who = t; }
    }
    r.pos.addScaledVector(_d, tHit);
    if (who && deflecting(who, r.pos)) { bounceBack(r, who); r.life = 4; continue; }
    r.mesh.position.copy(r.pos);
    _e.copy(r.pos).add(_d);
    r.mesh.lookAt(_e);
    r.mesh.rotateY(Math.PI);
    fx.emit(_e.copy(r.pos).addScaledVector(_d, -0.35), 1, { color: [0xbbbbbb, 0x999999], speed: 0.6, up: 0.6, life: 0.7, size: 0.18, grav: -0.1 });
    fx.emit(_e, 1, { color: [0xffb040, 0xff7020], speed: 0.5, up: 0, life: 0.12, size: 0.12, grav: 0 });
    if (!who && outOfMap(r.pos)) { freeMesh(r.mesh); G.rockets.splice(i, 1); continue; }
    if (hit || r.life <= 0) {
      _e.copy(r.pos).addScaledVector(_d, -0.15);
      explodeAt(_e, r.owner, 'rpg', r.w.radius, r.w.dmg, 0.25, 15);
      freeMesh(r.mesh);
      G.rockets.splice(i, 1);
    }
  }
}
// ---- the Blood Rose bloom: a blast of petals, then grass, vines and roses grow out of the ground for a while
G.gardens = [];
function roseBloom(pos, owner) {
  // find the ground under the hit
  const o = pos.clone(); o.y += 0.4; const down = new THREE.Vector3(0, -1, 0), hit = world.raycast(o, down, 30);
  const g = o.clone(); if (hit) g.y -= hit.t ?? 0; else g.y = 0;
  explodeAt(pos, owner, 'bloodrose', 4.5, 85, 0, 6);
  for (let i = 0; i < 6; i++) fx.emit(pos, 14, { color: [0xd0143c, 0xff5c7a, 0x8a0a24, 0x2f8f4e][i % 4], speed: 7, up: 5, life: 1.6, size: 0.09, grav: 0.4 });
  const gd = makeGarden(); gd.root.position.copy(g); scene.add(gd.root);
  G.gardens.push(gd);
  soundAt('reveal', pos, 1.2);
}
function updateGardens(dt) {
  for (const gd of G.gardens) growGarden(gd, dt);
  for (const gd of G.gardens.filter((x) => x.t >= x.life)) { scene.remove(gd.root); gd.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  G.gardens = G.gardens.filter((x) => x.t < x.life);
}
function explodeAt(pos, owner, wkey, R, maxDmg, selfMul, knock) {
  if (outOfMap(pos)) return;
  const soft = WEAPONS[wkey] && WEAPONS[wkey].proj && WEAPONS[wkey].proj.soft, cd = camera.position.distanceTo(pos);
  if (soft) { PW.star(pos.clone(), soft, R * 0.75, 0.24); fx.emit(pos, 16, { color: [soft, 0xffffff], speed: 6, up: 0.8, life: 0.38, size: 0.07, grav: 3 }); fx.flashLight(pos, 16, 0.08); soundAt('pblink', pos, 0.55); knock *= 0.35; }
  else { fx.explosion(pos, R); soundAt('explode', pos, 1.6); }
  G.shake = Math.max(G.shake, clamp((soft ? 0.012 : 0.06) - cd * 0.003, 0, 0.06));
  const o = pos.clone();
  o.y += 0.25;
  for (const c of G.chars) {
    if (!c.alive || c.remote) continue;
    if (c.team === owner.team && c !== owner) continue;
    _e.set(c.pos.x, c.pos.y + 1.0, c.pos.z);
    const d = Math.min(_e.distanceTo(pos), _e.set(c.pos.x, c.pos.y + 0.2, c.pos.z).distanceTo(pos));
    if (d > R) continue;
    _e.set(c.pos.x, c.pos.y + 1.2, c.pos.z);
    if (!world.clear(o, _e)) { _e.y = c.pos.y + 1.9; if (!world.clear(o, _e)) continue; }
    const k = Math.pow(1 - d / R, 0.7);
    const dmg = maxDmg * k * (c === owner ? selfMul : 1);
    const dir = new THREE.Vector3(c.pos.x - pos.x, 0, c.pos.z - pos.z);
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1);
    dir.normalize();
    const self = c === owner;
    // your own explosions launch you hard (rocket / grenade / satchel jumps for trickshots)
    const lift = self ? { rpg: 19, satchel: 22, grenade: 16, glauncher: 18, doom: 24 }[wkey] || 8 : soft ? 2.5 : 7;
    c.vel.addScaledVector(dir, knock * k * (self ? 1.7 : 1));
    c.vel.y = Math.min(32, Math.max(c.vel.y, 0) + lift * Math.max(k, self ? 0.55 : 0));
    if (self) c.launchT = 1.2;
    c.onGround = false;
    if (dmg >= 1) applyDamage(c, dmg, owner, wkey, false, dir, _e.clone());
  }
}
function flashAt(pos, R) {
  fx.emit(pos, 30, { color: [0xffffff, 0xfff6d0], speed: 9, up: 2, life: 0.4, size: 0.1 });
  fx.flashLight(pos, 900, 0.25);
  soundAt('flash', pos, 1.4);
  const o = pos.clone();
  o.y += 0.2;
  for (const c of G.chars) {
    if (!c.alive || c.remote) continue;
    _e.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z);
    const d = _e.distanceTo(o);
    if (d > R || !world.clear(o, _e)) continue;
    aimBasis(c);
    const tx = (o.x - _e.x) / d, ty = (o.y - _e.y) / d, tz = (o.z - _e.z) / d;
    const facing = _f.x * tx + _f.y * ty + _f.z * tz;
    const amt = clamp((facing + 0.35) / 1.35, 0.12, 1) * (1 - (d / R) * 0.6);
    const dur = 3.2 * amt;
    if (c.isPlayer) G.blind = Math.max(G.blind, dur);
    else c.blindT = Math.max(c.blindT, dur);
  }
}

// ---------------------------------------------------------------- characters
G.nearestEnemy = (c, current) => {
  let best = null, bd = Infinity;
  for (const t of G.chars) {
    if (!t.alive || t.team === c.team || (t.isPlayer && invisMe())) continue;
    let d = t.pos.distanceTo(c.pos);
    if (t === current) d *= 0.75;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
};
G.canSee = (c, t) => {
  if (t.isPlayer && invisMe()) return false;
  if (t.cloakT > 0 && t.pos.distanceTo(c.pos) > 4.5) return false;
  if (G.zones.length && smokeBlocks(new THREE.Vector3(c.pos.x, c.pos.y + c.eyeY, c.pos.z), new THREE.Vector3(t.pos.x, t.pos.y + 1.4, t.pos.z))) return false;
  _o.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z);
  _e.set(t.pos.x, t.pos.y + 1.8 - t.crouch * 0.5, t.pos.z);
  if (world.clear(_o, _e)) return true;
  _e.y = t.pos.y + 1.0;
  return world.clear(_o, _e);
};

const PW = initPowers({
  G, scene, world, fx, motion, Sound, soundAt: (...a) => soundAt(...a), vm, hud, netEvC, applyDamage: (...a) => applyDamage(...a), hullDist, makeHull, GRAVITY, drawTag: (c) => drawTag(c), down: new THREE.Vector3(0, -1, 0),
  aim: (c, out) => { aimBasis(c); return out.copy(_f); }, allowed: () => !NET.ranked && G.state === 'match' && !SPEC.on, lobby: () => false, spec: () => SPEC.on, free: () => range(), first: () => !((G.tp || lobby()) && !NET.ranked) && !(G.player && G.player.emote),
});
const AR = initArsenal({
  G, world, fx, motion, scene, camera, vm, hud, Sound, PW, soundAt: (...a) => soundAt(...a), applyDamage: (...a) => applyDamage(...a), spawnProj: (...a) => spawnProj(...a), tryFire: (...a) => tryFire(...a), startReload: (c) => startReload(c), ev: (c, ...a) => { if (talks(c)) netEvC(c, ...a); },
  aim: (c) => { aimBasis(c); return { o: new THREE.Vector3(c.pos.x, c.pos.y + c.eyeY, c.pos.z), f: _f.clone() }; }, muzzle: (c) => { if (c.isPlayer) { aimBasis(c); return _mz.copy(camera.position).addScaledVector(_f, 0.9).addScaledVector(_r, 0.2).addScaledVector(_u, -0.17); } c.muzzleWorld(_mz); return _mz; },
  slash: (c, h, col) => slashes.spawn(c, h, col), nearest: (c) => G.nearestEnemy(c), idOf: netId, byId: (id) => (id === netId(G.player) ? G.player : NET.remotes.get(id) || NET.bots.get(id) || null),
});
window.__AR = AR;
const ribbons = new Ribbons(scene, camera);
// who leaves a trail right now, and in which colour
function trailTick(dt) {
  for (const c of G.chars) {
    const v = Math.hypot(c.vel.x, c.vel.y * 0.8, c.vel.z), pw = c.trails && c.trails.length ? c.trails[0].color : null, fast = pw || (c.dashT > 0 || c.grap ? 0xdfe8ff : v > 12.5 || (c.wallMode && v > 6) ? 0xffffff : null), sw = c.weapon && c.weapon.type === 'melee' && (c.attackT > 0 || c.skillP >= 0) ? weaponSlashColor(c) : null;
    ribbons.watch(c, fast, sw);
  }
  ribbons.update(dt);
}
addEventListener('rv-power', (e) => PW.setMine(e.detail));
const IDLE = { mx: 0, mz: 0, jump: false, sprint: false, crouch: false, slidePress: false, fire: false, firePressed: false, reload: false, slot: -1, ads: false };

function controlCharacter(c, inp, dt) {
  c.cool = Math.max(-dt, c.cool - dt);
  if (!inp.fire) c.fired = false;
  if (c.switchT > 0) c.switchT = Math.max(0, c.switchT - dt);
  if (c.ablCd > 0) c.ablCd -= dt;
  skillTick(c, dt);
  if (c.vanishT > 0) c.vanishT -= dt;
  if (c.aurCd > 0) c.aurCd -= dt;
  if (c.shieldT > 0) { c.shieldT -= dt; if (c.isPlayer && Math.random() < dt * 14) { _tq.set(c.pos.x + (Math.random() - 0.5) * 1.2, c.pos.y + 0.4 + Math.random() * 1.6, c.pos.z + (Math.random() - 0.5) * 1.2); fx.emit(_tq, 1, { color: [0xffd23f, 0xfff3c0], speed: 0.3, up: 0.3, life: 0.4, size: 0.08, grav: 0 }); } }
  if (c.heavyT > 0) c.heavyT -= dt;
  if (c.stabT > 0) stabTrick(c, dt);
  if (c.deflectT > 0) c.deflectT = Math.max(0, c.deflectT - dt);
  if (c.launchT > 0) { c.launchT -= dt; if (c.onGround && c.launchT < 1.0) c.launchT = 0; }
  if (c.attackT > 0) c.attackT = Math.max(0, c.attackT - dt);
  if (c.reloadT > 0) {
    c.reloadT -= dt;
    if (c.reloadT <= 0) { c.reloadT = 0; c.mags[c.weaponKey] = c.weapon.mag; }
  }
  if (c.pendingReload > 0) { c.pendingReload -= dt; if (c.pendingReload <= 0 && c.isPlayer) startReload(c); }
  if (c.meleeT >= 0) { c.meleeT -= dt; if (c.meleeT < 0) meleeHit(c); }
  if (c.burstLeft > 0) {
    c.burstT -= dt;
    if (c.burstT <= 0 && c.alive) {
      if ((c.weapon.burst || c.fan) && c.mags[c.weaponKey] > 0) { fireShot(c); c.burstLeft--; c.burstT += c.fan || c.weapon.burstGap; } else c.burstLeft = 0; if (c.burstLeft <= 0) c.fan = 0;
    }
  }
  if (c.pumpT > 0) { const pv = c.pumpT; c.pumpT -= dt; if (pv > 0.5 && c.pumpT <= 0.5) { if (c.isPlayer) Sound.play('pump', 0.5); else soundAt('pump', c.pos, 0.4); } }
  if (c.boltT > 0) { const pv = c.boltT; c.boltT -= dt; if (pv > 0.6 && c.boltT <= 0.6) { if (c.isPlayer) Sound.play('bolt', 0.5); else soundAt('bolt', c.pos, 0.4); } }
  if (c.blindT > 0) c.blindT -= dt;
  if (c.healT > 0) {
    c.healT -= dt;
    if (c.healT <= 0 && c.alive) {
      const hw = WEAPONS[c.loadout[3]];
      c.health = Math.min(100, c.health + hw.heal);
      if (hw.kind === 'horn') { for (const m of G.chars) if (m.team === c.team && m.alive && !m.remote) m.buffT = 6; if (c.isPlayer) { Sound.play('horn', 0.8); hud.banner('RALLY HORN', 'TEAM IS FASTER & STRONGER', '#ffd23f', 1.2); } else soundAt('boing', c.pos, 0.8); }
      if (c.tag) drawTag(c);
      _e.set(c.pos.x, c.pos.y + 1.2, c.pos.z);
      fx.emit(_e, 14, { color: [0x5be08a, 0xffffff], speed: 2, up: 2, life: 0.6, size: 0.08, grav: -0.3 });
      if (c.isPlayer) netEv('hl');
      if (c.util <= 0) c.afterThrow = 0.3;
    }
  }
  if (c.afterThrow > 0) { c.afterThrow -= dt; if (c.afterThrow <= 0) selectSlot(c, c.prevSlot === 3 ? 0 : c.prevSlot); }
  if (!c.alive) return;
  if (G.frozen) inp = inp.ads ? { ...IDLE, ads: true } : IDLE;
  if (c.burnT > 0) {
    c.burnT -= dt; c.burnTick = (c.burnTick || 0) + dt;
    if (c.burnTick >= 0.4) { c.burnTick = 0; _e.set(c.pos.x, c.pos.y + 1, c.pos.z); fx.emit(_e, 4, { color: [0xff7a1d, 0xffc21a], speed: 1, up: 2, life: 0.4, size: 0.12, grav: -2 }); applyDamage(c, 4, c.burnBy, 'flamethrower', false, null, null); if (!c.alive) return; }
  }
  if (c.slowT > 0) c.slowT -= dt;
  if (c.buffT > 0) c.buffT -= dt;
  const adm = c.adm;
  if (adm) {
    if (adm.slowT > 0) adm.slowT -= dt;
    if (adm.disarmT > 0) adm.disarmT -= dt;
    if (adm.freeze) { inp = IDLE; c.vel.x = 0; c.vel.z = 0; }
    else if (adm.jail || adm.disarmT > 0) inp = { ...inp, fire: false, firePressed: false, jump: adm.jail ? false : inp.jump };
  }
  if (c.iceT > 0) { c.iceT -= dt; admOf(c); inp = IDLE; c.vel.x = 0; c.vel.z = 0; }
  if (c.qmT > 0) { // quick melee: back to your gun
    c.qmT -= dt;
    if (inp.slot >= 0 && inp.slot !== 2) c.qmT = 0;
    else if (c.qmT <= 0) { const prev = c.prevSlot; selectSlot(c, c.qmBack); c.prevSlot = prev; c.switchT *= 0.6; }
    inp = { ...inp, fire: false, firePressed: false, altPressed: false, qmelee: false };
  }
  if (inp.slot >= 0) selectSlot(c, inp.slot);
  if (inp.reload) startReload(c);
  if (inp.qmelee && !(adm && adm.disarmT > 0)) quickMelee(c);

  if (!(c.isPlayer && (G.cheats.fly || G.cheats.noclip)) && c.dashT <= 0) inp = wallMoves(c, inp, dt); else c.wallMode = 0;
  const hs = Math.hypot(c.vel.x, c.vel.z);
  // pressed slide or jump a moment too early (still in the air)? It is remembered until you land.
  // Pressed jump a moment too late (just ran off an edge)? It still works.
  c.slideBuf = inp.slidePress ? 0.22 : Math.max(0, (c.slideBuf || 0) - dt);
  c.jumpBuf = inp.jumpPressed ? 0.13 : Math.max(0, (c.jumpBuf || 0) - dt);
  c.coyote = c.onGround ? 0.1 : Math.max(0, (c.coyote || 0) - dt);
  if (c.slideBuf > 0 && c.onGround && hs > 7.2 && c.slideT <= 0) {
    c.slideBuf = 0;
    c.slideT = 0.8;
    const k = Math.max(hs, 13.5) / hs;
    c.vel.x *= k; c.vel.z *= k;
    if (c.isPlayer) Sound.play('slide', 0.6); else soundAt('slide', c.pos, 0.4);
  }
  if (c.slideT > 0) {
    c.slideT -= dt;
    if (hs < 4.5) c.slideT = 0;
  }
  c.crouch = damp(c.crouch, inp.crouch && c.slideT <= 0 && c.onGround ? 1 : 0, 14, dt);
  const w = c.weapon;
  c.ads = !!inp.ads && !w.noAds && (w.type === 'gun' || w.type === 'rocket') && c.reloadT <= 0 && c.switchT <= 0;
  c.sprinting = !!inp.sprint && !c.ads && c.crouch < 0.4 && !(inp.fire && (w.type === 'gun' || w.type === 'rocket')) && c.spin < 0.1;
  if (w.spin) {
    if (inp.fire && c.reloadT <= 0 && c.switchT <= 0 && c.mags[w.key] > 0) {
      if (c.spin === 0) { if (c.isPlayer) Sound.play('spin', 0.5); else soundAt('spin', c.pos, 0.4); }
      c.spin = Math.min(1, c.spin + dt / w.spin);
    } else c.spin = Math.max(0, c.spin - dt * 1.2);
  } else c.spin = 0;
  const wet = world.def.water && c.onGround && c.pos.y < 0.05 ? 0.78 : 1;
  const speed = (adm && adm.slowT > 0 ? 0.4 : 1) * (c.slowT > 0 ? 0.55 : 1) * (c.buffT > 0 ? 1.25 : 1) * AR.speedK(c) * 7 * w.speed * (c.sprinting ? 1.32 : 1) * (c.ads ? (w.scope ? 0.55 : 0.7) : 1) * (1 - c.crouch * 0.45) * (1 - c.spin * 0.3) * wet * PW.speedK(c);
  const noclip = c.isPlayer && G.cheats.noclip;
  const fly = c.isPlayer && (G.cheats.fly || noclip);
  if (c.isPlayer && (G.cheats.speed || fly)) {
    const k = (G.cheats.speed ? 1.8 : 1) * (fly ? 1.5 : 1);
    const tx = inp.mx * speed * k - c.vel.x, tz = inp.mz * speed * k - c.vel.z;
    c.vel.x += tx * Math.min(1, dt * 10); c.vel.z += tz * Math.min(1, dt * 10);
  } else if (c.slideT > 0) {
    const fr = Math.max(0, 1 - 1.15 * dt);
    c.vel.x *= fr; c.vel.z *= fr;
  } else {
    const hsp = Math.hypot(c.vel.x, c.vel.z);
    if (!c.onGround && (c.launchT > 0 || hsp > speed * 1.15)) {
      // air control while launched: steer without losing the launch speed
      const drag = Math.max(0, 1 - 0.35 * dt);
      c.vel.x *= drag; c.vel.z *= drag;
      c.vel.x += inp.mx * 14 * dt; c.vel.z += inp.mz * 14 * dt;
      const nh = Math.hypot(c.vel.x, c.vel.z), cap = Math.max(hsp * drag, speed);
      if (nh > cap) { c.vel.x *= cap / nh; c.vel.z *= cap / nh; }
    } else {
      const accel = c.onGround ? 80 : 22;
      const tx = inp.mx * speed - c.vel.x, tz = inp.mz * speed - c.vel.z;
      const l = Math.hypot(tx, tz), m = accel * dt;
      if (l > m) { c.vel.x += (tx / l) * m; c.vel.z += (tz / l) * m; } else { c.vel.x += tx; c.vel.z += tz; }
    }
  }
  if (PW.move(c, inp, dt)) {}
  else if (c.dashT > 0) {
    c.dashT -= dt;
    c.vel.copy(c.dashDir).multiplyScalar(DASH.speed);
    if (c.dashT <= 0) { c.vel.multiplyScalar(0.46); c.launchT = 0.98; }
    c.vel.y += GRAVITY * dt; c.jumpBuf = 0;
    if (Math.random() < 0.8) { _e2.set(c.pos.x, c.pos.y + 1, c.pos.z); fx.emit(_e2, 2, { color: [0xc9a6ff, 0xffffff], speed: 0.6, up: 0, life: 0.35, size: 0.08, grav: 0 }); }
  }
  else if (fly) { c.vel.y = (inp.jump ? 10 : 0) - (inp.crouch ? 10 : 0) + (noclip ? 0 : GRAVITY * dt); c.crouch = 0; c.slideT = 0; }
  else if (inp.jumpPressed && !c.onGround && !(c.coyote > 0 && c.vel.y <= 0) && DJ_WEAPONS.has(w.key) && !(c.djUsed && c.djUsed.has(w.key)) && c.switchT <= 0.2) {
    (c.djUsed ||= new Set()).add(w.key);
    c.jumpBuf = 0;
    c.vel.y = Math.max(c.vel.y, c.isPlayer && G.cheats.jump ? 19 : 8.2);
    if (c.isPlayer) Sound.play('bounce', 0.55); else soundAt('bounce', c.pos, 0.5);
    _dj.set(c.pos.x, c.pos.y + 0.05, c.pos.z);
    fx.emit(_dj, 10, { color: [0xffffff, 0xcfe8ff], speed: 3.2, up: 0.4, life: 0.3, size: 0.1, grav: 1 });
  }
  else if ((c.onGround && (inp.jump || c.jumpBuf > 0)) || (inp.jumpPressed && c.coyote > 0 && c.vel.y <= 0)) {
    c.jumpBuf = c.coyote = 0;
    c.vel.y = c.isPlayer && G.cheats.jump ? 21 : c.turboT > 0 ? 10.4 : 8.4;
    c.onGround = false;
    if (c.slideT > 0) { c.slideT = 0; const h = Math.hypot(c.vel.x, c.vel.z), k = h > 1 ? Math.min(h * 1.08, 17.5) / h : 1; c.vel.x *= k; c.vel.z *= k; c.launchT = Math.max(c.launchT || 0, 0.5); }
    if (c.isPlayer) Sound.play('jump', 0.4);
  }
  if (c.onGround && c.djUsed && c.djUsed.size) c.djUsed.clear();
  c.curHeight = c.slideT > 0 ? 1.2 : HEIGHT - c.crouch * 0.55;
  const vy = c.vel.y, wasG = c.onGround;
  c.stepped = 0;
  if (noclip) { c.pos.addScaledVector(c.vel, dt); c.onGround = false; } else moveBody(c, world, dt);
  PW.after(c);
  const ad = c.adm;
  if (ad && ad.jail) {
    const dx = c.pos.x - ad.jail.x, dz = c.pos.z - ad.jail.z, d = Math.hypot(dx, dz);
    if (d > 1.0) { c.pos.x = ad.jail.x + (dx / d) * 1.0; c.pos.z = ad.jail.z + (dz / d) * 1.0; }
    if (c.pos.y > ad.jail.y + 0.9) { c.pos.y = ad.jail.y + 0.9; c.vel.y = Math.min(0, c.vel.y); }
  }
  if (c.isPlayer && c.stepped) G.stepOff -= c.stepped;
  if (c.onGround && c.groundBox && c.groundBox.bounce) {
    c.vel.y = 17.5;
    c.onGround = false;
    if (c.isPlayer) Sound.play('boing', 0.6); else soundAt('boing', c.pos, 0.5);
  }
  if (c.slamT && c.onGround) {
    c.slamT = 0; c.landT = 1; _e2.set(c.pos.x, c.pos.y + 0.1, c.pos.z);
    motion.ground(c.pos, 1.7); fx.emit(_e2, 26, { color: [0xff7a1d, 0xffc21a, 0xffffff], speed: 6, up: 2.5, life: 0.5, size: 0.14, grav: 6 }); fx.dust(_e2, DUST[world.def.floorM] || 0xcbbfa6, 12, 0.6);
    if (c.isPlayer) { Sound.play('land', 0.9); G.shake = Math.max(G.shake, 0.02); vm.landed(25); } else soundAt('land', c.pos, 0.6);
  } else if (c.slamT && c.wallMode) c.slamT = 0;
  if (!wasG && c.onGround && vy < -5) {
    c.landT = Math.min(1, -vy / 16);
    _e2.set(c.pos.x, c.pos.y + 0.1, c.pos.z);
    if (world.def.water && c.pos.y < 0.1) fx.splash(_e2, Math.min(1.6, -vy / 10));
    else fx.dust(_e2, DUST[world.def.floorM] || 0xcbbfa6, Math.round(Math.min(10, -vy / 2)), 0.35 + Math.min(0.4, -vy / 40));
    if (c.isPlayer) { Sound.play('land', Math.min(0.7, -vy / 20)); vm.landed(-vy); } else soundAt('land', c.pos, 0.3);
  }
  if (c.pos.y < -20) { c.pos.set(0, 3, 0); c.vel.set(0, 0, 0); }
  if (c.slideT > 0 && c.onGround) { c.dustT = (c.dustT || 0) - dt; if (c.dustT <= 0) { c.dustT = 0.07; _e2.set(c.pos.x, c.pos.y + 0.12, c.pos.z); if (world.def.water && c.pos.y < 0.1) fx.splash(_e2, 0.4); else fx.dust(_e2, DUST[world.def.floorM] || 0xcbbfa6, 1, 0.3); } }
  if (world.def.lava && c.onGround && c.pos.y < 0.05 && G.phase === 'fight') {
    c.lavaAcc = (c.lavaAcc || 0) + dt * 45;
    if (c.vel.y <= 0) { c.vel.y = 6.5; c.onGround = false; }
    if (c.lavaAcc >= 9) { const a = c.lavaAcc; c.lavaAcc = 0; applyDamage(c, a, null, 'lava', false, null, null); }
  }
  if (!c.isPlayer && w.type === 'melee' && inp.firePressed && !(c.skillCd > 0) && Math.random() < 0.18) { const t = G.nearestEnemy(c); if (t && t.pos.distanceTo(c.pos) < 3.6) startSkill(c); }
  if (c.skillP >= 0) {}
  else if (inp.altPressed && w.alt) AR.alt(c);
  else if (w.charge) AR.charge(c, inp, dt);
  else if (inp.fire) tryFire(c, inp.firePressed);
  else if (inp.altPressed && w.kind === 'satchel') tryFire(c, true, true);
  else if (inp.altPressed && w.abl) { if (c.cool <= 0 && !meleeMove(c) && c.ablCd > 0 && c.isPlayer) Sound.play('empty', 0.4); }
  else if (inp.altPressed && w.heavy && c.cool <= 0 && c.switchT <= 0) { tryFire(c, true); c.heavyHit = true; c.heavyT = 0.6; c.cool = 1.1; c.meleeT = w.swing * 0.5; if (c.isPlayer) vm.fire('heavy', w); }
  else if (inp.altPressed && w.key === 'daggers' && c.cool <= 0 && c.switchT <= 0 && !c.dagQ) { c.cool = 0.9; c.dagQ = [0.12, 0.27]; c.dagQT = 0; c.attackT = 0.3; if (c.isPlayer) vm.fire('dthrow'); }
  if (c.dagQ) {
    c.dagQT += dt;
    while (c.dagQ.length && c.dagQT >= c.dagQ[0]) { c.dagQ.shift(); throwDagger(c, c.dagQ.length ? 1 : -1); }
    if (!c.dagQ.length || c.weapon.key !== 'daggers') c.dagQ = null;
  }
}

// ---------------------------------------------------------------- wall run, wall climb, ground slam
// the closest wall next to you (a box that covers your body's height, or the edge of the map)
function wallNear(c, reach = 0.32) {
  const p = c.pos, r = c.radius || 0.4, y0 = p.y + 0.5, y1 = p.y + 1.5;
  let best = null, bd = r + reach;
  for (const b of world.boxes) {
    if (b.maxY < y1 || b.minY > y0 || b.maxY - b.minY < 1.4) continue;
    const qx = Math.max(b.minX, Math.min(b.maxX, p.x)), qz = Math.max(b.minZ, Math.min(b.maxZ, p.z)), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
    if (d < 1e-4 || d >= bd) continue;
    bd = d; best = { nx: dx / d, nz: dz / d, top: b.maxY, b };
  }
  for (const b of world.hulls) {
    if (b.maxY < y1 || b.minY > y0 || b.maxY - b.minY < 1.4) continue;
    const q = hullDist(b, p.x, p.z); if (q.d < 1e-4 || q.d >= bd) continue;
    bd = q.d; best = { nx: q.nx, nz: q.nz, top: b.maxY, b };
  }
  if (world.def && (world.def.round || world.def.open)) return best;
  const hx = world.W / 2, hz = world.D / 2, top = (world.def && world.def.wallH) || 10;
  for (const [d, nx, nz] of [[hx - p.x, -1, 0], [p.x + hx, 1, 0], [hz - p.z, 0, -1], [p.z + hz, 0, 1]]) if (d < bd) { bd = d; best = { nx, nz, top, b: 'edge' + nx + nz }; }
  return best;
}
function wallMoves(c, inp, dt) {
  if (c.onGround) { c.wrT = 0; c.climbT = 0; c.climbDone = false; c.airT = 0; if (c.wallMode) c.wallMode = 0; return inp; }
  c.airT = (c.airT || 0) + dt;
  if (c.wrBanT > 0) c.wrBanT -= dt;
  // ground slam: press slide in the air
  if (inp.slidePress && c.airT > 0.22 && !c.slamT && c.vel.y < 9) {
    c.slamT = 1; c.wallMode = 0; c.slideBuf = 0; c.vel.x *= 0.25; c.vel.z *= 0.25; c.vel.y = -30;
    _e2.set(c.pos.x, c.pos.y + 1, c.pos.z); motion.burst(_e2, _up, 1.1, 2);
    if (c.isPlayer) Sound.play('dash', 0.6); else soundAt('dash', c.pos, 0.5);
    return { ...inp, slidePress: false };
  }
  if (c.slamT) return inp;
  const wn = wallNear(c), fx0 = -Math.sin(c.yaw), fz0 = -Math.cos(c.yaw);
  const was = c.wallMode || 0; c.wallMode = 0;
  if (!wn || (c.wrBanT > 0 && wn.b === c.wrBan)) {
    if (was === 2 && c.vel.y > 0) { c.vel.y = Math.max(c.vel.y, 7.5); c.vel.x += fx0 * 3; c.vel.z += fz0 * 3; c.climbDone = true; } // over the top: a vault
    return inp;
  }
  const into = -(c.vel.x * wn.nx + c.vel.z * wn.nz), face = -(fx0 * wn.nx + fz0 * wn.nz);
  const ax = c.vel.x + into * wn.nx, az = c.vel.z + into * wn.nz, along = Math.hypot(ax, az);
  if (inp.jump && face > 0.62 && !c.climbDone && (c.climbT || 0) < 0.6 && wn.top - c.pos.y < 5) {
    // run up the wall
    c.climbT = (c.climbT || 0) + dt; c.wallMode = 2; c.wallN = wn;
    c.vel.y = 8.2 + GRAVITY * dt; c.vel.x = -wn.nx * 1.5; c.vel.z = -wn.nz * 1.5;
    if ((c.climbT || 0) >= 0.6) c.climbDone = true;
  } else if (along > 5.2 && (c.wrT || 0) < 1.3 && c.vel.y < 7 && Math.abs(face) < 0.8) {
    // run along the wall
    if (!was) { c.wrT = 0; motion.burst(_e2.set(c.pos.x, c.pos.y + 1, c.pos.z), _v1.set(ax, 0, az), 0.8, 2); }
    c.wrT = (c.wrT || 0) + dt; c.wallMode = 1; c.wallN = wn;
    const sp = Math.max(along, 10.5) / along;
    c.vel.x = ax * sp - wn.nx * 1.2; c.vel.z = az * sp - wn.nz * 1.2;
    c.vel.y = Math.max(c.vel.y, -1.2 - c.wrT * 2.2) + GRAVITY * dt * (c.wrT < 0.9 ? 0.92 : 0.5);
    c.wallSide = (wn.nx * Math.cos(c.yaw) - wn.nz * Math.sin(c.yaw)) > 0 ? -1 : 1; // which side the wall is on
  }
  if (c.wallMode) {
    c.dustT = (c.dustT || 0) - dt;
    if (c.dustT <= 0) { c.dustT = 0.05; _e2.set(c.pos.x - wn.nx * 0.35, c.pos.y + (c.wallMode === 2 ? 0.2 : 0.35), c.pos.z - wn.nz * 0.35); fx.dust(_e2, 0xd8d2c4, 1, 0.28); }
    // jump off the wall
    if (inp.jumpPressed && (c.wrT > 0.06 || c.climbT > 0.12)) {
      const k = c.wallMode === 1 ? 1.05 : 0.4;
      c.vel.set(c.vel.x * k + wn.nx * 7.5, 9, c.vel.z * k + wn.nz * 7.5);
      c.wallMode = 0; c.wrT = 0; c.climbT = 0; c.climbDone = false; c.wrBan = wn.b; c.wrBanT = 0.45; c.jumpBuf = 0;
      _e2.set(c.pos.x, c.pos.y + 1, c.pos.z); motion.burst(_e2, _v1.set(wn.nx, 0.4, wn.nz), 0.95, 3); PW.star(_e2.set(c.pos.x - wn.nx * 0.4, c.pos.y + 0.6, c.pos.z - wn.nz * 0.4), 0xdfeaff, 1.3, 0.26); PW.flip(c, was === 2 ? 'back' : (wn.nx * Math.cos(c.yaw) - wn.nz * Math.sin(c.yaw)) > 0 ? 'rollR' : 'rollL', 0.46);
      if (c.isPlayer) Sound.play('jump', 0.5); else soundAt('jump', c.pos, 0.4);
      return { ...inp, jumpPressed: false, jump: false };
    }
  }
  return inp;
}

function separate() {
  const cs = G.chars;
  for (let i = 0; i < cs.length; i++) {
    const a = cs[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < cs.length; j++) {
      const b = cs[j];
      if (!b.alive || Math.abs(a.pos.y - b.pos.y) > 1.8) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = a.radius + b.radius;
      if (d >= min || d < 1e-4) continue;
      const push = (min - d) / 2;
      a.pos.x -= (dx / d) * push; a.pos.z -= (dz / d) * push;
      b.pos.x += (dx / d) * push; b.pos.z += (dz / d) * push;
    }
  }
}

function playerInput() {
  const p = G.player, k = input.keys;
  // zoomed in: the crosshair moves over the target at the same speed as without zoom (times your aim sensitivity)
  const zoom = Math.min(1, Math.tan((G.fovBase * Math.PI) / 360) / Math.tan((Settings.fov * Math.PI) / 360));
  const sens = 0.0022 * Settings.sens * (p.ads ? Settings.adsSens ?? 0.85 : 1) * zoom;
  const dx = input.dx, dy = input.dy;
  input.dx = input.dy = 0;
  G.lookDX = dx; G.lookDY = dy;
  if (p.alive) {
    const [mp, my] = recoil.counter(-dy * sens, -dx * sens);
    p.yaw += my;
    p.pitch = clamp(p.pitch + mp, -1.5, 1.5);
  }
  const pr = input.pressed;
  let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + touch.my;
  let s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + touch.mx;
  const l = Math.hypot(f, s);
  if (l > 1) { f /= l; s /= l; }
  const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
  let slot = -1;
  ['Digit1', 'Digit2', 'Digit3', 'Digit4'].forEach((c, i) => { if (pr.has(c)) slot = i; });
  if (input.wheel) {
    let n = p.slot;
    for (let t = 0; t < 4; t++) {
      n = (n + (input.wheel > 0 ? 1 : 3)) % 4;
      if (n !== 3 || p.util > 0) break;
    }
    slot = n;
    input.wheel = 0;
  }
  if (pr.has('KeyQ')) slot = p.prevSlot;
  if (pr.has('KeyN') && Profile.admin) { G.cheats.noclip = !G.cheats.noclip; syncCheats(); hud.banner(G.cheats.noclip ? 'NOCLIP ON' : 'NOCLIP OFF', '👑 OWNER', '#ffd23f', 0.8); }
  if (pr.has('KeyV') && Profile.admin) { G.cheats.fly = !G.cheats.fly; syncCheats(); hud.banner(G.cheats.fly ? 'FLY ON' : 'FLY OFF', '👑 OWNER', '#ffd23f', 0.8); }
  if (pr.has('KeyT') && p.alive) vm.inspect();
  if (pr.has('KeyX') || touch.power) { touch.power = false; if (pr.has('KeyX') && p.weapon && baseKey(p.weaponKey) === 'aurum') auPower(p); else G.usePower = true; }
  if (pr.has('KeyZ')) auPowerMode(p);
  if (p.emote && (Math.abs(f) > 0.2 || Math.abs(s) > 0.2 || input.fire || input.ads || k.Space || touch.jump)) stopEmote();
  if (pr.has('KeyG') && p.slot !== 3 && p.weapon && WEAPONS[p.loadout[3]].kind === 'satchel' && hasSatchel(p)) { detonate(p); pr.delete('KeyG'); }
  const quickNade = (pr.has('KeyG') || touch.nade) && p.util > 0 && p.slot !== 3;
  touch.nade = false;
  if (quickNade) { slot = 3; G.quickNade = true; }
  const touchSprint = isTouch && Math.hypot(touch.mx, touch.my) > 0.92 && touch.my > 0.5;
  const inp = {
    mx: -sy * f + cy * s, mz: -cy * f - sy * s,
    jump: !!k.Space || touch.jump,
    jumpPressed: pr.has('Space') || touch.jumpPressed,
    altPressed: input.altPressed || touch.altPressed,
    sprint: (!!(k.ShiftLeft || k.ShiftRight) || touchSprint) && f > 0.3,
    crouch: !!k.KeyC || touch.crouch,
    slidePress: pr.has('KeyC') || touch.slidePress,
    fire: input.fire || touch.fire || input.firePressed || touch.firePressed,
    firePressed: input.firePressed || touch.firePressed,
    reload: pr.has('KeyR') || touch.reload,
    qmelee: pr.has('KeyF') || touch.melee,
    ads: input.ads || touch.ads,
    slot,
  };
  if (G.quickNade && p.slot === 3 && p.switchT <= 0 && p.cool <= 0) {
    inp.fire = inp.firePressed = true;
    G.quickNade = false;
    p.afterThrowSlot = true;
  }
  input.firePressed = false; input.altPressed = false; touch.jumpPressed = false; touch.altPressed = false;
  touch.firePressed = false; touch.slidePress = false; touch.reload = false; touch.melee = false;
  pr.clear();
  return inp;
}

// ---------------------------------------------------------------- update loop
function updateMatch(dt) {
  const p = G.player;
  G.roundTime += dt;
  // phases
  if (G.phase === 'countdown') {
    G.phaseT -= dt;
    const n = Math.ceil(G.phaseT);
    if (n !== G.lastCount && n > 0 && n <= 3) { G.lastCount = n; if (G.phaseT < 2.2) { hud.banner(String(n), '', '#fff', 0.9); } Sound.play('beep', 0.5); }
    if (G.phaseT <= 0) { G.phase = 'fight'; G.frozen = false; G.roundTime = 0; !lobby() && hud.banner('FIGHT!', '', '#ffd23f', 0.8); Sound.play('go', 0.5); }
  } else if (G.phase === 'fight' && range()) {
    updateRange(dt);
  } else if (G.phase === 'fight' && ffa()) {
    for (const c of G.chars) if (!c.alive && c.respawnT > 0) { c.respawnT -= dt; if (c.respawnT <= 0) respawn(c); }
    if (G.roundTime > FFA_TIME) { const top = [...G.chars].sort((a, b) => ffaScore(b) - ffaScore(a))[0]; ffaWin(top); }
  } else if (G.phase === 'fight') {
    if (G.roundTime > 120 && (!NET.on || Online.isHost)) {
      const hp = (t) => G.chars.filter((c) => c.team === t && c.alive).reduce((s, c) => s + c.health, 0);
      const a = hp('A'), b = hp('B');
      endRound(a > b ? 'A' : b > a ? 'B' : null);
    }
  } else if (G.phase === 'roundEnd') {
    G.phaseT -= dt;
    if (G.phaseT <= 0) {
      if (G.matchOver) { finishMatch(); return; }
      nextRound();
    }
  }

  const pin = G.paused ? { ...IDLE } : playerInput();
  if (G.usePower) { G.usePower = false; if (p && p.alive && !G.paused) PW.use(p, pin); }
  // physics with sub steps for stability
  outTick(dt);
  const steps = dt > 1 / 50 ? 2 : 1, h = dt / steps;
  const botInputs = G.bots.map((b) => b.think(dt, G));
  for (let s = 0; s < steps; s++) {
    if (!SPEC.on) controlCharacter(p, s === 0 ? pin : { ...pin, firePressed: false, altPressed: false, jumpPressed: false, slidePress: false, reload: false, slot: -1, jump: pin.jump }, h);
    G.bots.forEach((b, i) => {
      const bi = botInputs[i];
      controlCharacter(b.c, s === 0 ? bi : { ...bi, firePressed: false, slidePress: false, reload: false, slot: -1 }, h);
    });
    separate();
  }
  for (const c of NET.remotes.values()) updateRemote(c, dt);
  for (const c of G.chars) if (c.adm) admVisuals(c);
  admHud();
  updateNades(dt);
  updateProjs(dt);
  updateZones(dt);
  updateRockets(dt);
  for (const c of G.chars) {
    if (c.alive) c.animate(dt);
    if (c.emote && c.alive) emoteFx(c, dt);
    // footsteps
    if (c.alive && c.onGround && c.moveAmt > 0.35) {
      const st = Math.floor(c.walkPhase / Math.PI);
      if (st !== c.lastStep) {
        c.lastStep = st;
        const fm = world.def.water && c.pos.y < 0.05 ? 'stepWater' : STEP_SND[world.def.floorM] || 'step';
        if (fm === 'stepWater') { _e2.set(c.pos.x, c.pos.y + 0.12, c.pos.z); fx.splash(_e2, 0.3); }
        if (c.isPlayer) Sound.play(fm, c.sprinting ? 0.5 : 0.34);
        else soundAt(fm, c.pos, 0.9);
      }
    }
  }
  ownerTick(dt);
  debris.update(dt);
  fx.update(dt); slashes.update(dt); if (G.chars) { const rl = lobby(); for (const mc of G.chars) { mc.setRelaxed(rl); motion.watch(mc, dt); } } motion.update(dt);
  updateGardens(dt); PW.tick(dt); AR.tick(dt); trailTick(dt);
  G.bloom = Math.max(0, G.bloom - dt * 0.06);
  updateCamera(dt);
  hud.update();
  if (NET.on && !SPEC.on) netTick(dt);
}

// ---------------------------------------------------------------- online sync
function netTick(dt, force) {
  NET.sendT -= dt;
  if (NET.sendT > 0 && !force) return;
  // 1v1 sends 15 updates a second, bigger matches 10 (to stay under the realtime limits)
  NET.sendT = NET.remotes.size <= 1 ? 0.066 : 0.1;
  const p = G.player;
  if (!p) return;
  const stOf = (p, iv) => ({
    p: [r2(p.pos.x), r2(p.pos.y), r2(p.pos.z)], v: [r2(p.vel.x), r2(p.vel.y), r2(p.vel.z)], y: r2(p.yaw), a: r2(p.pitch),
    sl: p.slot, c: r2(p.crouch), sd: p.slideT > 0 ? 1 : 0, g: p.onGround ? 1 : 0, h: Math.max(0, Math.round(p.health)), al: p.alive ? 1 : 0,
    sp: p.sprinting ? 1 : 0, ad: p.ads ? 1 : 0, rl: p.reloadT > 0 ? 1 : 0, iv: iv ? 1 : 0, r: G.round,
    em: p.emote ? p.emote.id : 0, t: Math.round(performance.now()), fz: (p.adm && p.adm.freeze) || p.iceT > 0 ? 1 : 0, jl: p.adm && p.adm.jail ? [r2(p.adm.jail.x), r2(p.adm.jail.y), r2(p.adm.jail.z)] : 0, sz: p.size || 1,
  });
  Online.send('u', { s: stOf(p, invisMe()), e: NET.q });
  NET.q = [];
  // the host's party bots: all of them in one message
  if (NET.bots.size) { const b = []; for (const [id, c] of NET.bots) { b.push({ i: id, s: stOf(c, c.vanishT > 0), e: (c.nq || []).slice(0, 40) }); c.nq = []; } Online.send('ub', { b }); }
}
function updateRemote(c, dt) {
  c.attackT = Math.max(0, c.attackT - dt);
  const n = c.net;
  if (!n || !c.alive) return;
  // smooth movement: show other players a tiny bit in the past and blend between the updates we got
  // (no more jumping around). Your hits count where they are on YOUR screen.
  const S = c.snaps, now = performance.now(), delay = clamp((NET.remotes.size <= 1 ? 100 : 140) + (c.jit || 0) * 2, 90, 320);
  let yaw = n.y, pitch = n.a;
  if (S && S.length) {
    const rt = now - delay, last = S[S.length - 1];
    let k = -1;
    for (let j = S.length - 2; j >= 0; j--) if (S[j].t <= rt) { k = j; break; }
    if (k >= 0 && rt <= S[k + 1].t) {
      const a = S[k], b = S[k + 1], u = (rt - a.t) / Math.max(1, b.t - a.t);
      if ((a.p[0] - b.p[0]) ** 2 + (a.p[2] - b.p[2]) ** 2 > 64) _e.set(b.p[0], b.p[1], b.p[2]);
      else _e.set(a.p[0] + (b.p[0] - a.p[0]) * u, a.p[1] + (b.p[1] - a.p[1]) * u, a.p[2] + (b.p[2] - a.p[2]) * u);
      yaw = a.y + wrapAngle(b.y - a.y) * u; pitch = a.a + (b.a - a.a) * u;
    } else if (rt > last.t) {
      const ex = Math.min(0.25, (rt - last.t) / 1000);
      _e.set(last.p[0] + last.v[0] * ex, last.p[1] + (last.g ? 0 : last.v[1] * ex), last.p[2] + last.v[2] * ex);
      yaw = last.y; pitch = last.a;
    } else { _e.set(S[0].p[0], S[0].p[1], S[0].p[2]); yaw = S[0].y; pitch = S[0].a; }
    if (c.pos.distanceToSquared(_e) > 36) c.pos.copy(_e); else c.pos.lerp(_e, 1 - Math.exp(-30 * dt));
  }
  if (c.deflectT > 0) c.deflectT = Math.max(0, c.deflectT - dt);
  if (c.dashT > 0) c.dashT -= dt;
  skillTick(c, dt);
  c.vel.set(n.v[0], n.v[1], n.v[2]);
  c.yaw += wrapAngle(yaw - c.yaw) * (1 - Math.exp(-30 * dt));
  c.pitch += (pitch - c.pitch) * (1 - Math.exp(-30 * dt));
  if (n.sl !== c.slot && n.sl >= 0 && n.sl < 4) { c.slot = n.sl; c.showWeapon(); }
  c.crouch = n.c || 0; c.slideT = n.sd ? 0.3 : 0; c.onGround = !!n.g; c.sprinting = !!n.sp; c.ads = !!n.ad;
  c.reloadT = n.rl && c.weapon.reload ? c.weapon.reload * 0.5 : 0;
  c.root.visible = !n.iv;
}
function netState(c, st) {
  if (!st || !Array.isArray(st.p) || !Array.isArray(st.v) || st.r !== G.round) return;
  const first = !c.net;
  if (!first && c.net && Array.isArray(c.net.p) && c.remote > 0 && !isOwnerId(c.remote) && G.phase === 'fight') {
    const dt = (typeof st.t === 'number' && typeof c.net.t === 'number' ? st.t - c.net.t : performance.now() - c.netAt) / 1000, dd = Math.hypot(st.p[0] - c.net.p[0], st.p[2] - c.net.p[2]);
    const canWarp = c.loadout.includes('warpstone') || c.loadout.includes('jumppad');
    if (dt > 0.05 && dd / dt > (canWarp ? 140 : 70) && dd > 6) cheatStrike(c, `Moving too fast (${Math.round(dd / dt)} m/s)`);
  }
  const now = performance.now();
  if (first) { c.snaps = []; c.clockOff = null; c.jit = 0; }
  // place each update on the sender's own clock: packets that arrive in a bunch (or late) still play back evenly
  let at = now;
  if (typeof st.t === 'number' && Number.isFinite(st.t)) {
    const off = now - st.t;
    c.clockOff = c.clockOff == null ? off : Math.min(off, c.clockOff + 1.5); // lowest delay seen, slowly allowed to grow
    c.jit = (c.jit || 0) * 0.9 + Math.min(400, off - c.clockOff) * 0.1;
    at = st.t + c.clockOff;
    const S0 = c.snaps || [];
    if (S0.length && at <= S0[S0.length - 1].t) return; // old or repeated update
  }
  c.net = st;
  c.netAt = now;
  (c.snaps ||= []).push({ t: at, p: st.p.map(Number), v: st.v.map(Number), y: +st.y || 0, a: +st.a || 0, g: !!st.g });
  if (c.snaps.length > 16) c.snaps.shift();
  if (first && st.r === G.round) c.pos.set(st.p[0], st.p[1], st.p[2]);
  if (first && SPEC.on && st.al === 0 && c.alive) { c.alive = false; c.root.visible = false; }
  if (c.alive && st.r === G.round) { c.health = clamp(+st.h || 0, 1, 100); if (c.tag) drawTag(c); }
  if (st.em && EMOTES.some((e) => e.id === st.em)) { if (!c.emote || c.emote.id !== st.em) c.emote = { id: st.em, t: 0 }; } else c.emote = null;
  const ad = admOf(c);
  ad.freeze = !!st.fz;
  ad.jail = Array.isArray(st.jl) ? (ad.jail || new THREE.Vector3()).set(+st.jl[0], +st.jl[1], +st.jl[2]) : null;
  setSize(c, clamp(+st.sz || 1, 0.4, 2));
}
const _nv = new THREE.Vector3();
function netEvent(c, e) {
  if (!Array.isArray(e)) return;
  const w = WEAPONS[c.weaponKey];
  switch (e[0]) {
    case 'pw': PW.net(c, e); break;
    case 'al': AR.net(c, e); break;
    case 'lo': c.setLoadout(safeLoadout(e.slice(1))); break;
    case 'f': {
      const fw = WEAPONS[e[1]];
      if (!fw || !c.alive) break;
      c.kick = fw.hands === 'one' ? 0.25 : 0.1 + (fw.recoil || 0) * 4;
      c.muzzleWorld(_mz);
      fx.muzzle(_mz, fw.hands === 'one' ? 0.45 : fw.key === 'shotgun' ? 0.9 : 0.6);
      soundAt(fw.snd, _mz, 0.9);
      const ends = Array.isArray(e[2]) ? e[2] : [];
      for (let i = 0; i + 2 < ends.length; i += 3) { _e.set(+ends[i], +ends[i + 1], +ends[i + 2]); fx.tracer(_mz, _e, (skinFx(themeOf(c)) || fw).tracer || (c.team === 'A' ? 0xffe7a0 : 0xffb0a0)); if (i < 6) fx.impact(_e, { x: 0, y: 1, z: 0 }); }
      break;
    }
    case 'r': {
      if (!c.alive) break;
      _nv.set(+e[4], +e[5], +e[6]).normalize();
      spawnRocket(c, new THREE.Vector3(+e[1], +e[2], +e[3]), _nv, WEAPONS.rpg);
      c.kick = 0.4;
      soundAt('rpg', c.pos, 0.9);
      break;
    }
    case 'p': {
      const pw = WEAPONS[e[1]];
      if (!pw || !pw.proj || !c.alive) break;
      _nv.set(+e[5], +e[6], +e[7]).normalize();
      c.pull = clamp(+e[8] || 1, 0.1, 1); spawnProj(c, new THREE.Vector3(+e[2], +e[3], +e[4]), _nv, pw);
      c.kick = 0.2;
      soundAt(pw.snd, c.pos, 0.8);
      break;
    }
    case 'ds': if (c.alive && c.loadout.includes('katana')) { c.deflectT = DEFLECT.time; c.deflAt = performance.now(); soundAt('blade', c.pos, 0.8); } break;
    case 'vx': if (c.alive) voidFx(c, +e[1] || 0); break;
    case 'sk': if (c.alive) startSkill(c, true); break;
    case 'dh': if (c.alive) { c.dashT = DASH.time; dashFx(c); soundAt('dash', c.pos, 0.8); } break;
    case 'df': { // they sent a bullet back
      const mine = e[1] === Online.myId, from = mine ? G.player : NET.remotes.get(e[1]);
      if (!from || !c.alive || e[5] !== G.round) break;
      clashFx(c, from);
      if (!mine || !from.alive || !c.loadout.includes('katana')) break;
      // only bullets you really fired at them can come back
      const now = performance.now(), k = (NET.sent || []).findIndex((s) => s.to === c.remote && s.wkey === e[4] && s.dmg >= +e[2] - 1 && now - s.at < 2500);
      if (k < 0) break;
      const hit = NET.sent.splice(k, 1)[0];
      sentBack = true;
      try { applyDamage(from, hit.dmg, c, 'katana', !!e[3], new THREE.Vector3(from.pos.x - c.pos.x, 0, from.pos.z - c.pos.z).normalize(), null); } finally { sentBack = false; }
      break;
    }
    case 'm': if (w && w.type === 'melee') { c.attackT = w.swing; c.swingDir = -c.swingDir; queueSwingSlash(c, w); soundAt(w.snd || 'knife', c.pos, 0.6); } break;
    case 't': {
      const tw = WEAPONS[e[1]];
      if (!tw || tw.type !== 'throw') break;
      c.attackT = 0.3;
      addNade(c, tw, new THREE.Vector3(+e[2], +e[3], +e[4]), new THREE.Vector3(+e[5], +e[6], +e[7]));
      soundAt('throw', c.pos, 0.6);
      break;
    }
    case 'd': detonate(c); break;
    case 'hl': _e.set(c.pos.x, c.pos.y + 1.2, c.pos.z); fx.emit(_e, 14, { color: [0x5be08a, 0xffffff], speed: 2, up: 2, life: 0.6, size: 0.08, grav: -0.3 }); soundAt('heal', c.pos, 0.5); break;
    case 'h': {
      const tg = e[1] === Online.myId ? G.player : NET.bots.get(e[1]);
      if (!tg || e[7] !== G.round || !tg.alive) break;
      const dmg = clamp(+e[2] || 0, 0, 999);
      if (c.remote > 0 && !hitLooksReal(c, e[4], dmg, tg)) break;
      _nv.set(+e[5] || 0, 0, +e[6] || 0);
      applyDamage(tg, dmg, c, WEAPONS[e[4]] ? e[4] : c.weaponKey, !!e[3], _nv.clone(), null);
      break;
    }
    case 'k': {
      if (e[6] !== G.round || !c.alive) break;
      const killer = e[1] === Online.myId ? G.player : e[1] === c.remote ? c : NET.remotes.get(e[1]) || NET.bots.get(e[1]) || null;
      const wk = WEAPONS[e[2]] || e[2] === 'lava' || e[2] === 'out' || e[2] === 'admin' ? e[2] : c.weaponKey;
      kill(c, killer, wk, !!e[3], new THREE.Vector3(+e[4] || 0, 0, +e[5] || 0));
      break;
    }
    case 're': {
      if (e[4] !== G.round) break;
      const sc = e[5] && typeof e[5] === 'object' ? e[5] : { A: +e[2] || 0, B: +e[3] || 0 };
      for (const k in NET.map) G.score[NET.map[k]] = +sc[k] || 0;
      const win = e[1] == null ? null : NET.map[e[1]] || 'B';
      endRound(win, true);
      break;
    }
  }
}
function removeRemote(id, why) {
  const c = NET.remotes.get(id);
  if (!c) return;
  NET.remotes.delete(id);
  c.alive = false;
  scene.remove(c.root);
  G.chars = G.chars.filter((x) => x !== c);
  hud.build();
  chatSys(`${c.name} ${why || 'left the match'}.`);
  if (![...NET.remotes.keys()].some((i) => i > 0) && !NET.bots.size && G.state === 'match' && !G.matchOver) {
    // the other side left, so you win
    G.matchOver = true;
    G.score.A = G.toWin;
    G.phase = 'roundEnd';
    G.phaseT = 2.5;
    G.frozen = false;
    hud.banner('VICTORY', 'EVERYONE ELSE LEFT', '#ffd23f', 2.4);
    Sound.play('win', 0.9);
  } else checkRoundEnd();
}
function onNetMsg(m) {
  if (!m || typeof m !== 'object') return;
  // the owner's invisible spectator asks what match this is: the player with the lowest id answers
  if (m.t === 'spq') {
    if (NET.on && !SPEC.on && G.state === 'match' && NET.teams && isOwnerId(m.i) && [...NET.remotes.keys()].every((id) => id > Online.myId)) {
      const other = NET.localTeam === 'A' ? 'B' : 'A';
      Online.send('spi', { to: m.i, map: G.mapId, teams: NET.teams, r: G.round, sc: { [NET.localTeam]: G.score.A, [other]: G.score.B }, w: G.toWin, ph: G.phase });
    }
    return;
  }
  if (m.t === 'spi') return;
  if (m.t === 'start') {
    if (G.state === 'match' && NET.on) return;
    if (!m.teams || !m.teams[Online.myId]) return;
    if (G.state === 'match') toMenu();
    startMatch(m);
    return;
  }
  if (!NET.on) return;
  if (m.t === 'ub') { // the host's bots
    if (!Array.isArray(m.b) || !(SPEC.on || (Online.party && m.i === Online.party.host))) return;
    for (const u of m.b.slice(0, 12)) { const bc = u && +u.i < 0 && NET.remotes.get(+u.i); if (!bc) continue; netState(bc, u.s); if (Array.isArray(u.e)) for (const e of u.e.slice(0, 40)) netEvent(bc, e); }
    return;
  }
  const c = NET.remotes.get(m.i);
  if (!c) return;
  if (m.t === 'pi') { Online.send('po', { to: m.i, ts: m.ts }); return; }
  if (m.t === 'po') { if (m.to === Online.myId && typeof m.ts === 'number') NET.ping = Math.round(performance.now() - m.ts); return; }
  if (m.t === 'u') { netState(c, m.s); if (Array.isArray(m.e)) for (const e of m.e.slice(0, 40)) netEvent(c, e); }
  else if (m.t === 'adm' && m.c && typeof m.c[Online.myId] === 'string') takeCmd(m.c[Online.myId], c);
  else if (m.t === 'q') removeRemote(m.i);
}
Online.on('msg', onNetMsg);
Online.on('party', (p) => {
  if (!NET.on) return;
  if (!p) { toMenu(); return; }
  for (const id of [...NET.remotes.keys()]) if (id > 0 ? !p.members.has(id) : !p.members.has(p.host) || p.host === Online.myId) removeRemote(id, id > 0 ? 'disconnected' : 'left with the host');
});

// ---------------------------------------------------------------- owner commands on players
const admOf = (c) => (c.adm ||= { freeze: false, jail: null, slowT: 0, disarmT: 0, ice: null, cage: null });
const iceGeo = new THREE.BoxGeometry(1.5, 2.6, 1.1);
const iceMat = new THREE.MeshStandardMaterial({ color: 0xb8ecff, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, emissive: 0x1a4a66, depthWrite: false });
const barMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.35, metalness: 0.8 });
function makeCage() {
  const g = new THREE.Group(), bar = new THREE.BoxGeometry(0.07, 3, 0.07), R = 1.45;
  for (let i = 0; i < 6; i++) for (const [sx, sz, rot] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]]) {
    const t = -R + (i + 0.5) * (2 * R / 6), m = new THREE.Mesh(bar, barMat);
    m.position.set(rot ? t : sx * R, 1.5, rot ? sz * R : t);
    m.castShadow = true;
    g.add(m);
  }
  for (const y of [0.04, 3.0]) { const plate = new THREE.Mesh(new THREE.BoxGeometry(2 * R + 0.1, 0.08, 2 * R + 0.1), barMat); plate.position.y = y; g.add(plate); }
  return g;
}
function setSize(c, k) {
  if (c.size === k) return;
  c.size = k;
  c.root.scale.setScalar(k);
}
function admVisuals(c) {
  const ad = c.adm;
  const iceOn = (ad.freeze || c.iceT > 0) && c.alive;
  if (iceOn && !ad.ice) { ad.ice = new THREE.Mesh(iceGeo, iceMat); ad.ice.position.y = 1.25; c.root.add(ad.ice); }
  if (ad.ice) ad.ice.visible = iceOn && !c.isPlayer;
  if (ad.jail && !ad.cage) { ad.cage = makeCage(); scene.add(ad.cage); }
  if (ad.cage) { ad.cage.visible = !!ad.jail; if (ad.jail) ad.cage.position.copy(ad.jail); }
}
function admHud() {
  const ad = G.player && G.player.adm;
  const t = !ad || !G.player.alive ? '' : ad.freeze ? '❄ FROZEN BY THE OWNER' : ad.jail ? '🔒 JAILED BY THE OWNER' : ad.disarmT > 0 ? '🚫 DISARMED' : ad.slowT > 0 ? '🐢 SLOWED' : '';
  if (hud.set('admS', t)) $('admStatus').textContent = t;
}
function forceEnd(won) {
  if (G.state !== 'match' || G.matchOver) return;
  G.score[won ? 'A' : 'B'] = G.toWin;
  G.matchOver = true;
  G.phase = 'roundEnd';
  G.phaseT = 3;
  G.frozen = false;
  hud.banner(won ? 'VICTORY' : 'DEFEAT', won ? '👑 THE OWNER WINS' : '👑 THE OWNER ENDED THE MATCH', won ? '#ffd23f' : '#ff5a5a', 3);
  Sound.play(won ? 'win' : 'lose', 0.9);
}
// apply a command to a character on this device (bots, or yourself when the owner targets you online)
function applyAdmin(c, cmd, arg, by) {
  const ad = admOf(c);
  switch (cmd) {
    case 'freeze': ad.freeze = true; break;
    case 'unfreeze': ad.freeze = false; break;
    case 'jail': ad.jail = c.pos.clone(); ad.jail.y = Math.max(0, c.pos.y); break;
    case 'unjail': ad.jail = null; break;
    case 'kill': if (c.alive) kill(c, by && by !== c ? by : null, 'admin', false, new THREE.Vector3(0, 0, 1)); break;
    case 'fling': if (c.alive) { ad.freeze = false; ad.jail = null; c.vel.set(rand(-9, 9), 30, rand(-9, 9)); c.onGround = false; c.launchT = 1.5; } break;
    case 'blind': if (c.isPlayer) G.blind = 4; else c.blindT = 4; break;
    case 'slow': ad.slowT = 12; break;
    case 'disarm': ad.disarmT = 10; break;
    case 'bring': {
      const v = String(arg || '').split(',').map(Number);
      if (v.length === 3 && v.every(Number.isFinite)) { c.pos.set(v[0], v[1], v[2]); c.vel.set(0, 0, 0); if (ad.jail) ad.jail.copy(c.pos); }
      break;
    }
    case 'tiny': setSize(c, 0.5); break;
    case 'giant': setSize(c, 1.8); break;
    case 'free': ad.freeze = false; ad.jail = null; ad.slowT = 0; ad.disarmT = 0; setSize(c, 1); if (c.isPlayer) G.blind = 0; else c.blindT = 0; break;
    case 'heal': if (c.alive) { c.health = 100; _e.set(c.pos.x, c.pos.y + 1.2, c.pos.z); fx.emit(_e, 18, { color: [0x5dff9a, 0xffffff], speed: 1.6, up: 2.5, life: 0.9, size: 0.09, grav: -1 }); } break;
    case 'stun': ad.freeze = true; setTimeout(() => { ad.freeze = false; }, 3000); break;
    case 'launch': if (c.alive) { ad.freeze = false; ad.jail = null; c.vel.set(0, 42, 0); c.onGround = false; c.launchT = 2; _e.set(c.pos.x, c.pos.y + 0.2, c.pos.z); fx.emit(_e, 26, { color: [0xffb347, 0xffffff], speed: 3, up: 1, life: 0.6, size: 0.12, grav: 2 }); } break;
    case 'push': if (c.alive && G.player) { const dx = c.pos.x - G.player.pos.x, dz = c.pos.z - G.player.pos.z, l = Math.hypot(dx, dz) || 1; ad.freeze = false; ad.jail = null; c.vel.set((dx / l) * 24, 9, (dz / l) * 24); c.onGround = false; c.launchT = 1.2; } break;
    case 'spin': c.spinAdm = 3; break;
    case 'sparkle': for (let i = 0; i < 3; i++) { _e.set(c.pos.x, c.pos.y + 0.6 + i * 0.6, c.pos.z); fx.emit(_e, 14, { color: [0xffd21f, 0x7fe0ff, 0xff7ad9], speed: 2, up: 1.5, life: 1.2, size: 0.08, grav: -0.5 }); } break;
    case 'swap': if (c.alive && G.player) { const a = G.player.pos.clone(); G.player.pos.copy(c.pos); c.pos.copy(a); G.player.vel.set(0, 0, 0); c.vel.set(0, 0, 0); if (ad.jail) ad.jail.copy(c.pos); } break;
    case 'lose': if (c.isPlayer) forceEnd(false); break;
    case 'win': if (c.isPlayer) forceEnd(true); break;
  }
  if (c.tag) { c.tag.hp = -1; drawTag(c); }
}
async function takeCmd(id, sender) {
  const r = await Net.call('rv_take_cmd', { p_cmd: id });
  if (!r || !r.ok || G.state !== 'match') return;
  applyAdmin(G.player, r.cmd, r.arg, sender);
  if (!['lose', 'win', 'kill'].includes(r.cmd)) Sound.play('beep', 0.5);
}
function bringSpot() {
  const p = G.player;
  return `${r2(p.pos.x - Math.sin(p.yaw) * 2.2)},${r2(p.pos.y)},${r2(p.pos.z - Math.cos(p.yaw) * 2.2)}`;
}
async function adminCmd(targets, cmd) {
  if (!Profile.admin || G.state !== 'match') return;
  targets = targets.filter((c) => c && !c.isPlayer);
  const arg = cmd === 'bring' ? bringSpot() : null;
  for (const c of targets) if (!c.remote) applyAdmin(c, cmd, arg, G.player);
  let remote = targets.filter((c) => c.remote), skipped = 0;
  const ONLINE = { stun: 'freeze', launch: 'fling', push: 'fling' }; // new commands that other players' games understand
  if (remote.length && !['freeze', 'unfreeze', 'jail', 'unjail', 'kill', 'fling', 'blind', 'slow', 'disarm', 'bring', 'lose', 'win', 'free', 'tiny', 'giant'].includes(cmd)) {
    if (ONLINE[cmd]) { const k = ONLINE[cmd]; if (cmd === 'stun') setTimeout(() => adminCmd(remote, 'unfreeze'), 3000); cmd = k; } else { skipped = remote.length; remote = []; }
  }
  let msg = `${cmd.toUpperCase()} → ${targets.length ? targets.map((c) => c.name).join(', ') : 'nobody'}`;
  if (remote.length && NET.on) {
    const r = await Net.call('rv_admin_cmd', { p_targets: remote.map((c) => c.remote), p_cmd: cmd, p_arg: arg });
    if (r && r.ok) Online.send('adm', { c: r.ids });
    else msg = 'Could not send that command (are you still the owner?)';
  }
  if (skipped) msg += ` (real players: only on bots for /${cmd})`;
  $('admMsg').textContent = msg;
  chatLocal('👑 ' + msg);
  Sound.play('click', 0.6);
  setTimeout(renderAdmin, 60);
}
function goTo(c) { const p = G.player; p.pos.set(c.pos.x + 1.5, c.pos.y, c.pos.z); p.vel.set(0, 0, 0); $('admMsg').textContent = `Teleported to ${c.name}`; chatLocal(`👑 Teleported to ${c.name}`); }
async function winMatch() {
  const others = G.chars.filter((c) => !c.isPlayer), mates = others.filter((c) => c.team === 'A');
  await adminCmd(others.filter((c) => c.team !== 'A'), 'lose');
  if (mates.some((c) => c.remote)) await adminCmd(mates, 'win');
  forceEnd(true);
  if (G.apOpen) toggleAP(false);
}
// AP: the owner's command panel next to the chat (round AP button or the P key). The match keeps running while it is open.
function toggleAP(force) {
  const open = force !== undefined ? force : !G.apOpen;
  if (open && (!Profile.admin || G.state !== 'match' || G.matchOver)) return;
  G.apOpen = open;
  $('apPanel').classList.toggle('hidden', !open);
  if (open) {
    G.pickSlot = G.player && G.player.slot < 4 && G.phase === 'fight' ? G.player.slot : 0;
    closeEmoteMenu();
    input.fire = false; input.ads = false; input.keys = {};
    if (document.pointerLockElement) document.exitPointerLock();
    syncCheats(); renderAdmin();
    Sound.play('click', 0.6);
  } else if (!isTouch && G.state === 'match' && !G.paused) requestLock();
}
$('apBtn').addEventListener('click', () => toggleAP());
$('apClose').addEventListener('click', () => toggleAP(false));
$('apList').innerHTML = [...CMDS, ...CHAT_CMDS].map((c) => `<button data-c="${c.c}"><b>/${c.c}${c.who ? ' <i>name</i>' : ''}</b><span>${esc(c.d)}</span></button>`).join('');
$('apFind').addEventListener('input', (e) => { const q = e.target.value.trim().toLowerCase(); for (const b of $('apList').children) b.style.display = !q || b.textContent.toLowerCase().includes(q) ? '' : 'none'; });
$('apFind').addEventListener('keydown', (e) => e.stopPropagation());
$('apList').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const c = [...CMDS, ...CHAT_CMDS].find((x) => x.c === b.dataset.c); openChat(`/${c.c}${c.who || c.num || c.c.length === 1 || (c.act && c.d.includes(':')) ? ' ' : ''}`); });
// owner chat commands that act on your own game (see commands.js)
let skySave = null;
function setSky(k) {
  const u = world.sky.material.uniforms;
  if (!skySave || skySave.def !== world.def) skySave = { def: world.def, top: u.top.value.getHex(), bot: u.bottom.value.getHex(), sun: world.sun.intensity, sc: world.sun.color.getHex(), hemi: world.hemi.intensity, stars: world.stars.visible, fog: world.scene.fog && world.scene.fog.color.getHex() };
  const S = skySave, P = { night: [0x070b1f, 0x1d2550, 0.35, 0x9fb4ff, 0.55, true, 0x10162e], sunset: [0x2c3b7a, 0xff8f52, 1.6, 0xffa060, 0.8, false, 0xd9805a] }[k];
  const v = P || [S.top, S.bot, S.sun, S.sc, S.hemi, S.stars, S.fog];
  u.top.value.setHex(v[0]); u.bottom.value.setHex(v[1]); world.sun.intensity = v[2]; world.sun.color.setHex(v[3]); world.hemi.intensity = v[4]; world.stars.visible = v[5];
  if (world.scene.fog && v[6] != null) world.scene.fog.color.setHex(v[6]);
  G.skyMode = P ? k : 'day';
}
function ownerAct(cmd, arg) {
  const p = G.player, say = (t) => chatLocal('👑 ' + t), n = parseFloat(arg), inMatch = G.state === 'match' && p;
  if (!inMatch && !['list', 'clear', 'confetti'].includes(cmd)) { say('Use this inside a match.'); return; }
  const bots = () => G.chars.filter((c) => !c.isPlayer && !c.remote);
  switch (cmd) {
    case 'healme': p.health = 100; applyAdmin(p, 'sparkle'); say('Full health'); break;
    case 'hp': if (!(n > 0)) return say('Like this: /hp 250'); p.health = clamp(Math.round(n), 1, 999); say(`Health ${p.health}`); break;
    case 'size': if (!(n > 0)) return say('Like this: /size 2'); setSize(p, clamp(n, 0.3, 3)); say(`Size ${clamp(n, 0.3, 3)}`); break;
    case 'gravity': G.gravK = n > 0 ? clamp(n, 0.1, 3) : 1; say(`Gravity x${G.gravK}`); break;
    case 'warp': { const v = arg.split(/[\s,]+/).map(Number); if (v.length !== 3 || !v.every(Number.isFinite)) return say('Like this: /warp 0 5 10'); p.pos.set(v[0], v[1], v[2]); p.vel.set(0, 0, 0); say(`Warped to ${v.join(', ')}`); break; }
    case 'pos': say(`You are at ${r2(p.pos.x)} ${r2(p.pos.y)} ${r2(p.pos.z)}`); break;
    case 'list': { const l = (G.chars || []).map((c) => `${c.name}${c.isPlayer ? ' (you)' : ''} · ${c.team === 'A' ? 'team' : 'enemy'} · ${c.alive ? Math.round(c.health) + ' HP' : 'out'}`); say(l.length ? l.join('  |  ') : 'Nobody here.'); break; }
    case 'sky': { const k = /night|sunset|day/i.exec(arg); setSky(k ? k[0].toLowerCase() : G.skyMode === 'night' ? 'day' : 'night'); say(`Sky: ${G.skyMode}`); break; }
    case 'view': if (NET.ranked) return say('Ranked is first person only.'); G.tp = !G.tp; say(G.tp ? 'Third person' : 'First person'); break;
    case 'slowmo': if (NET.on) return say('Slow motion only works offline.'); G.slowT = G.slowT > 0 ? 0 : 8; say(G.slowT > 0 ? 'Slow motion for 8 seconds' : 'Normal speed'); break;
    case 'boom': { _e.set(p.pos.x - Math.sin(p.yaw) * 6, p.pos.y + 3, p.pos.z - Math.cos(p.yaw) * 6); fx.explosion(_e, 3); for (let i = 0; i < 3; i++) fx.emit(_e, 30, { color: [[0xff3b4a, 0xffd21f], [0x2f9cff, 0xffffff], [0x8a4bff, 0x5dff9a]][i], speed: 7, up: 2, life: 1.3, size: 0.1, grav: 4 }); soundAt('explode', _e, 1); G.shake = Math.max(G.shake, 0.03); break; }
    case 'confetti': confetti(220); Sound.play('win', 0.6); break;
    case 'party': confetti(260); G.cheats.trail = true; syncCheats(); Sound.play('win', 0.8); say('Party time!'); break;
    case 'announce': if (!arg) return say('Like this: /announce Good game everyone'); hud.banner('📢 ' + arg.slice(0, 40).toUpperCase(), 'FROM THE OWNER', '#ffd23f', 3); { const t = filterText('📢 ' + arg.slice(0, 110)); if (Online.party) Online.send('chat', { n: p.name, x: t }); addPartyChat(p.name, t, false, Net.me ? Net.me.id : 0); } break;
    case 'clear': $('gameChatLog').innerHTML = ''; break;
    case 'nuke': { const l = G.chars.filter((c) => !c.isPlayer && c.team !== 'A' && c.alive); for (const c of l) { _e.set(c.pos.x, c.pos.y + 1, c.pos.z); fx.explosion(_e, 2); } adminCmd(l, 'kill'); G.shake = Math.max(G.shake, 0.05); break; }
    case 'killbots': adminCmd(bots().filter((c) => c.alive), 'kill'); break;
    case 'freezebots': adminCmd(bots(), 'freeze'); break;
    case 'score': { if (NET.on) return say('Set the score only offline.'); const m = /(\d+)\D+(\d+)/.exec(arg); if (!m) return say('Like this: /score 3 0'); G.score.A = Math.min(+m[1], G.toWin - 1); G.score.B = Math.min(+m[2], G.toWin - 1); say(`Score ${G.score.A} - ${G.score.B}`); break; }
  }
}
const _tr = [0xff3b4a, 0xffc21f, 0x5dff9a, 0x2f9cff, 0x8a4bff];
function ownerTick(dt) {
  const p = G.player;
  if (G.chars) for (const c of G.chars) if (c.spinAdm > 0) { c.spinAdm -= dt; c.yaw += dt * 14; }
  if (!p || !p.alive || !Profile.admin) return;
  const g = (G.cheats.moon ? 0.3 : 1) * (G.gravK || 1);
  if (g !== 1 && !p.onGround && !G.cheats.fly && !(p.dashT > 0)) p.vel.y += GRAVITY * dt * (1 - g);
  if (G.cheats.regen && p.health < 100) p.health = Math.min(100, p.health + 30 * dt);
  if (G.cheats.trail && (p.moveAmt > 0.2 || !p.onGround)) { _e2.set(p.pos.x, p.pos.y + 0.3, p.pos.z); fx.emit(_e2, 1, { color: [_tr[(performance.now() / 120 | 0) % 5]], speed: 0.3, up: 0.2, life: 0.9, size: 0.12, grav: -0.3 }); }
}
initCommands({
  act: ownerAct,
  admin: () => !!Profile.admin, others: () => G.chars.filter((c) => !c.isPlayer), cheats: () => G.cheats,
  setCheat: (k, v) => { if (Profile.admin) G.cheats[k] = v; syncCheats(); }, adminCmd: (l, c) => adminCmd(l, c), goTo, win: winMatch, say: (t) => chatLocal(t),
  openAP: () => toggleAP(true), friends: myFriends, lastDm,
  dm: async (f, text) => { const r = await sendDM(f, text); if (r.ok) gameDmLine(f, r.txt, true); else chatLocal(r.msg); },
});
const ADM_ONE = [['freeze', '❄ Freeze'], ['jail', '🔒 Jail'], ['kill', '💀 Kill'], ['fling', '🚀 Fling'], ['blind', '😵 Blind'], ['slow', '🐢 Slow'], ['disarm', '🚫 Disarm'],
  ['bring', '🧲 Bring'], ['goto', '➡ Go to'], ['tiny', '🐜 Tiny'], ['giant', '🦖 Giant'], ['free', '✅ Free']];
function renderAdmin() {
  if (!Profile.admin || G.state !== 'match') return;
  const others = G.chars.filter((c) => !c.isPlayer);
  const enemies = others.filter((c) => c.team === 'B');
  const all = $('admAll');
  all.innerHTML = '';
  const btn = (box, label, fn, on) => { const b = document.createElement('button'); b.textContent = label; if (on) b.classList.add('on'); b.onclick = fn; box.appendChild(b); };
  btn(all, '❄ Freeze all', () => adminCmd(others, 'freeze'));
  btn(all, '🔒 Jail all', () => adminCmd(others, 'jail'));
  btn(all, '💀 Kill enemies', () => adminCmd(enemies.filter((c) => c.alive), 'kill'));
  btn(all, '🚀 Fling all', () => adminCmd(others, 'fling'));
  btn(all, '😵 Blind all', () => adminCmd(others, 'blind'));
  btn(all, '🧲 Bring all', () => adminCmd(others, 'bring'));
  btn(all, '✅ Free all', () => adminCmd(others, 'free'));
  btn(all, '🏆 Win match', winMatch);
  const list = $('admPlayers');
  list.innerHTML = '';
  if (!others.length) list.innerHTML = '<div class="muted">No other players.</div>';
  for (const c of others) {
    const ad = c.adm || {};
    const row = document.createElement('div');
    row.className = 'adm-row';
    row.innerHTML = `<div class="nm t${c.team}">${c.team === 'A' ? '🔵' : '🔴'} ${esc(c.name)}<small>${c.remote ? 'PLAYER' : 'BOT Lv' + (c.level || '?')}${c.alive ? '' : ' · dead'}</small></div><div class="adm-btns"></div>`;
    const box = row.querySelector('.adm-btns');
    for (const [cmd, label] of ADM_ONE) {
      const on = (cmd === 'freeze' && ad.freeze) || (cmd === 'jail' && ad.jail) || (cmd === 'tiny' && c.size < 1) || (cmd === 'giant' && c.size > 1);
      btn(box, on ? label.replace(/^\S+ /, '↩ ') : label, () => {
        if (cmd === 'goto') { goTo(c); return; }
        adminCmd([c], on ? (cmd === 'freeze' ? 'unfreeze' : cmd === 'jail' ? 'unjail' : 'free') : cmd);
      }, on);
    }
    list.appendChild(row);
  }
}

// ---------------------------------------------------------------- emotes (B)
const ownedEmotes = () => EMOTES.filter((e) => Owned.has(e.id));
// your emote wheel: the (up to 8) emotes you picked, filled up with others you own
function wheelEmotes() {
  const pick8 = (Equip.emotes || []).map((id) => EMOTES.find((e) => e.id === id)).filter((e) => e && Owned.has(e.id));
  for (const e of ownedEmotes()) { if (pick8.length >= 8) break; if (!pick8.includes(e)) pick8.push(e); }
  return pick8.slice(0, 8);
}
function emoteMenuOpen() { return !$('emoteMenu').classList.contains('hidden'); }
// ---------------------------------------------------------------- change weapons between rounds (M)
// you can open it any time in a match; it stays open as long as you want (but enemies can still hit you)
const canPickLoadout = () => G.state === 'match' && !G.matchOver && G.gameMode !== 'gungame' && G.gameMode !== 'sniper';
function range() { return G.gameMode === 'range' || G.gameMode === 'lobby'; }
function lobby() { return G.gameMode === 'lobby'; }
const betweenRounds = () => G.phase === 'roundEnd' || G.phase === 'countdown';
function toggleLoadoutMenu(force) {
  const open = force !== undefined ? force : !G.loPick;
  if (open && !canPickLoadout()) return;
  G.loPick = open;
  $('loMenu').classList.toggle('hidden', !open);
  if (open) {
    closeEmoteMenu();
    input.fire = false; input.ads = false; input.keys = {};
    if (document.pointerLockElement) document.exitPointerLock();
    renderLoadoutMenu();
    Sound.play('click', 0.6);
  } else if (!isTouch && G.state === 'match') {
    requestLock();
  }
}
const PICK = ['Primary', 'Secondary', 'Melee', 'Utility', 'Power'];
const pickable = (s) => WEAPON_ITEMS.filter((w) => w.slot === s && (Owned.has(w.id) || (range() && !w.owner && !w.gift))).sort((x, y) => (y.price || 0) - (x.price || 0));
// the map name, your slots, then a tile for everything you own (the first tile picks a random one)
function renderLoadoutMenu() {
  const p = G.player, cur = G.pickSlot || 0, pw = POWER_LIST.find((x) => x.id === Equip.power) || POWER_LIST[0], grid = $('loCols'), row = $('loSlots'), noPw = NET.ranked;
  $('loMap').textContent = (world.def && world.def.name) || '';
  const pic = (k) => weaponThumb(k, skinTheme(Equip.skins, k)), rc = (k) => { const it = WEAPON_ITEMS.find((x) => x.id === k); return it && it.price > 0 ? rarity(it.price)[1] : 'r0'; };
  row.innerHTML = ''; grid.innerHTML = '';
  PICK.forEach((n, i) => {
    if (i === 4 && noPw) return;
    const b = document.createElement('button'); b.className = 'lp-s ' + (i < 4 ? rc(p.loadout[i]) : 'pw') + (i === cur ? ' on' : ''); b.title = n;
    if (i < 4) b.innerHTML = `<img src="${pic(p.loadout[i])}" alt="${n}">`; else { b.innerHTML = pw.icon; b.style.setProperty('--c', '#' + pw.color.toString(16).padStart(6, '0')); }
    b.onclick = () => { G.pickSlot = i; Sound.play('click', 0.5); renderLoadoutMenu(); }; row.appendChild(b);
  });
  $('loKind').textContent = PICK[cur];
  const next = () => { if (cur < (noPw ? 3 : 4)) G.pickSlot = cur + 1; renderLoadoutMenu(); }, info = (t) => { $('loInfo').textContent = t || ''; };
  const tile = (cls, html, name, click, desc) => { const b = document.createElement('button'); b.className = 'lo-w ' + cls; b.innerHTML = `${html}<span>${name}</span>`; b.onclick = click; b.onpointerenter = () => info(desc); grid.appendChild(b); return b; };
  if (cur < 4) {
    const L = pickable(cur), now = p.loadout[cur], set = (id) => { if (p.loadout[cur] !== id) { const l = [...p.loadout]; l[cur] = id; applyLoadout(l); } Sound.play('click', 0.6); next(); };
    info(WEAPONS[now].desc);
    if (L.length > 1) tile('rnd', '<svg viewBox="0 0 24 24"><path d="M3 7h3.5c2 0 3.3 1 4.3 2.6l2.4 4.8C14.200 16 15.500 17 17.500 17H20M3 17h3.500c1.400 0 2.500-.5 3.300-1.400M13.900 8.400C14.800 7.500 16 7 17.500 7H20M17.500 4.300 20.500 7l-3 2.700M17.500 14.300l3 2.700-3 2.700" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'Random', () => set(pick(L.filter((x) => x.id !== now)).id), 'A random one of yours.');
    for (const it of L) tile(rc(it.id) + (now === it.id ? ' on' : '') + (it.owner ? ' ownerw' : ''), `<img src="${pic(it.id)}" alt="">`, nice(WEAPONS[it.id].name), () => set(it.id), WEAPONS[it.id].desc);
  } else {
    info(`${pw.desc}. Press ${bindLabel(keyFor('power'))} in a match.`);
    for (const P of POWER_LIST) { const b = tile('pw' + (P.id === pw.id ? ' on' : ''), P.icon + `<em>${P.cd}s</em>`, P.name, () => { PW.setMine(P.id); Sound.play('click', 0.6); renderLoadoutMenu(); }, P.desc); b.style.setProperty('--c', '#' + P.color.toString(16).padStart(6, '0')); }
  }
}
function applyLoadout(l) {
  const p = G.player;
  if (range()) { setCharLoadout(p, l); warmup(); applyCharShadows(); tutEvent('pick'); return; }
  Equip.loadout = [...l]; saveEquip();
  // weapons you kept keep their ammo during a round; new ones come full
  const oldMags = { ...p.mags }, oldUtil = p.util, oldU = p.loadout[3], mid = G.phase === 'fight';
  p.setLoadout(l);
  if (mid) { for (const k in oldMags) if (k in p.mags) p.mags[k] = oldMags[k]; if (l[3] === oldU) p.util = oldUtil; }
  vm.setup(p.loadout, p, p.wrap);
  vm.setWeapon(p.weaponKey);
  hud.build();
  warmup(); applyCharShadows();
  if (NET.on) { netEv('lo', ...l); NET.sendT = 0; }
}
function updateLoadoutHint(dt) {
  const can = canPickLoadout() && (betweenRounds() || range()) && !G.paused;
  $('loHint').classList.toggle('hidden', !can || !!G.loPick || range());
  if (can) $('loKey').textContent = bindLabel(keyFor('loadout') || 'KeyM');
  if (G.loPick) {
    if (!canPickLoadout()) toggleLoadoutMenu(false);
    else {
      const t = $('loTimer');
      t.textContent = G.phase === 'countdown' ? `Round starts in ${Math.max(1, Math.ceil(G.phaseT))}` : G.phase === 'fight' ? '⚠ THE ROUND IS ON — YOU CAN GET HIT!' : 'Next round is coming';
      t.classList.toggle('danger', G.phase === 'fight');
    }
  }
}
$('loHint').addEventListener('click', () => toggleLoadoutMenu(true));
$('loDone').addEventListener('click', () => { if (G.phase === 'countdown' && G.phaseT > 3 && !NET.on) G.phaseT = 3; toggleLoadoutMenu(false); }); // against bots nobody has to wait
function closeEmoteMenu() { $('emoteMenu').classList.add('hidden'); }
function toggleEmoteMenu() {
  if (emoteMenuOpen()) { closeEmoteMenu(); return; }
  if (!G.player || !G.player.alive) return;
  const box = $('emoteList');
  box.innerHTML = '';
  wheelEmotes().forEach((e, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<b>${i + 1}</b><span class="emo-ic">${e.emoji || '💃'}${e.fxe ? `<i>${e.fxe}</i>` : ''}</span>${esc(e.name)}`;
    b.onclick = () => pickEmote(i);
    box.appendChild(b);
  });
  $('emoteMenu').classList.remove('hidden');
}
function pickEmote(i) {
  const e = wheelEmotes()[i];
  closeEmoteMenu();
  const p = G.player;
  if (!e || !p || !p.alive || G.state !== 'match') return;
  p.emote = { id: e.id, t: 0 };
  p.reloadT = 0; p.ads = false;
  Sound.play('click', 0.5);
}
// emote effects (hearts, notes, fire, snow...) and a little beat for dance emotes
const NOTE_COL = ['#ffd23f', '#ff4f8b', '#4fd2ff', '#8aff5a', '#c08cff'];
const RAINBOW = [0xff3b3b, 0xff9a1a, 0xffe14d, 0x4be05b, 0x3aa0ff, 0xc04cff];
function emoteFx(c, dt) {
  const def = EMOTE_DEF[c.emote.id];
  if (!def) return;
  const dist = c.pos.distanceTo(camera.position);
  if (def.dance && (c.isPlayer || c.remote) && dist < 22) {
    c.beatT = (c.beatT ?? 0) - dt;
    if (c.beatT <= 0) {
      c.beatT += 0.25; c.beatN = (c.beatN || 0) + 1;
      const v = c.isPlayer ? 0.32 : Math.max(0, 0.3 * (1 - dist / 22)), n = c.beatN % 8;
      if (v > 0.02) { if (n % 4 === 0) Sound.play('kick', v); else if (n % 4 === 2) Sound.play('snare', v * 0.8); else Sound.play('hat', v * 0.6); if (n === 0 || n === 6) Sound.play('bass', v * 0.7); }
    }
  }
  const k = def.fx;
  if (!k || dist > 45) return;
  c.efT = (c.efT ?? 0) - dt;
  if (c.efT > 0) return;
  const R = { gold: 0.08, love: 0.35, music: 0.3, fire: 0.05, frost: 0.18, neon: 0.06, cosmic: 0.12, storm: 0.1, party: 0.14, shadow: 0.16, toxic: 0.2, bubble: 0.15, zzz: 0.7, tears: 0.06, steam: 0.12, stars: 0.12 }[k] || 0.2;
  c.efT = R;
  const x = c.pos.x, y = c.pos.y, z = c.pos.z, T = performance.now() / 1000;
  const around = (h, r = 0.6) => _e.set(x + rand(-r, r), y + h, z + rand(-r, r));
  switch (k) {
    case 'gold': fx.emit(around(rand(0.3, 2), 0.5), 3, { color: [0xffd23f, 0xfff3b0, 0xffffff], speed: 0.8, up: 1.2, life: 0.8, size: 0.05, grav: -0.3 }); break;
    case 'love': fx.icon(around(2.1, 0.4), '❤', pick(['#ff4f8b', '#ff7aa8', '#ff2a68']), { up: 1, life: 1.6, size: 0.4 }); break;
    case 'music': fx.icon(around(2.1, 0.5), pick(['♪', '♫', '♬']), pick(NOTE_COL), { up: 0.9, life: 1.6, size: 0.45, drift: 1.2 }); break;
    case 'fire': fx.emit(_e.set(x + rand(-0.4, 0.4), y + 0.1, z + rand(-0.4, 0.4)), 4, { color: [0xff6a1a, 0xffd23f, 0xff3b1a], speed: 0.6, up: 3.2, life: 0.6, size: 0.08, grav: -1.5 }); break;
    case 'frost': fx.icon(around(2.6, 0.9), '❄', '#e8f8ff', { up: -0.6, life: 2, size: 0.3, drift: 0.5 }); fx.emit(around(rand(0.3, 2), 0.5), 2, { color: [0xbfefff, 0xffffff], speed: 0.6, up: 0.4, life: 0.8, size: 0.05, grav: 0.3 }); break;
    case 'neon': fx.emit(around(rand(0.2, 2.2), 0.55), 3, { color: RAINBOW[Math.floor(T * 6) % 6], speed: 1, up: 1, life: 0.9, size: 0.07, grav: -0.5 }); break;
    case 'cosmic': fx.icon(around(rand(0.4, 2.4), 0.8), '✦', pick(['#d8c8ff', '#ffffff', '#8ab4ff']), { up: 0.4, life: 1.4, size: 0.3, drift: 0.6 }); fx.emit(around(rand(0.3, 2), 0.6), 2, { color: [0xb04cff, 0x4a8cff], speed: 0.6, up: 0.6, life: 1, size: 0.05, grav: -0.2 }); break;
    case 'storm': fx.emit(around(rand(0.3, 2), 0.5), 4, { color: [0xbfe6ff, 0xffffff, 0x4a8cff], speed: 3, up: 1, life: 0.3, size: 0.05, grav: 0 }); if (Math.random() < 0.25) { fx.tracer(around(rand(0.5, 2), 0.7).clone(), around(rand(0.5, 2), 0.7), 0xbfe6ff); } break;
    case 'party': fx.emit(around(2.6, 0.3), 6, { color: RAINBOW, speed: 2.5, up: 2, life: 1.4, size: 0.06, grav: 4 }); break;
    case 'shadow': fx.smoke(_e.set(x, y + 0.2, z), 1, { color: 0x15151c, size: 0.7, grow: 1.6, life: 1.1, alpha: 0.45, rise: 0.8, spread: 0.5 }); break;
    case 'toxic': fx.icon(around(rand(0.2, 1.5), 0.6), '●', pick(['#8aff1a', '#5fd000']), { up: 0.7, life: 1.4, size: 0.2, drift: 0.4 }); break;
    case 'bubble': fx.icon(around(rand(0.5, 1.8), 0.6), '○', pick(['#bfefff', '#ffffff', '#ffd0f0']), { up: 0.7, life: 2, size: 0.3, drift: 0.6 }); break;
    case 'zzz': fx.icon(_e.set(x + 0.3, y + 0.8, z), 'Z', '#ffffff', { up: 0.5, life: 2, size: 0.35, drift: 0.3 }); break;
    case 'tears': fx.emit(_e.set(x, y + 1.9, z), 2, { color: [0x6fd0ff, 0xbfefff], speed: 1.6, up: 0.8, life: 0.6, size: 0.05, grav: 2 }); break;
    case 'steam': fx.smoke(_e.set(x, y + 2.2, z), 1, { color: 0xffffff, size: 0.35, grow: 1.6, life: 0.7, alpha: 0.5, rise: 2.2, spread: 0.15 }); break;
    case 'stars': { const a = T * 5; fx.icon(_e.set(x + Math.cos(a) * 0.45, y + 2.15, z + Math.sin(a) * 0.45), '★', '#ffd23f', { up: 0, life: 0.6, size: 0.25, drift: 0 }); break; }
  }
}
function stopEmote() { const p = G.player; if (p && p.emote) { p.emote = null; p.root.visible = false; } }
$('tEmote').addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); toggleEmoteMenu(); }, { passive: false });
$('tEmote').addEventListener('click', () => toggleEmoteMenu());

// ---------------------------------------------------------------- chat
function chatSys(text) { addPartyChat('', text, true); }
function chatLocal(text) { addPartyChat('', text, true, 0, 'gameChatLog'); } // only you see this
let sugI = 0;
function showSug() {
  const list = $('gameChat').classList.contains('open') ? suggest($('gameChatInput').value) : [], box = $('cmdSug');
  sugI = Math.max(0, Math.min(sugI, list.length - 1));
  box.classList.toggle('hidden', !list.length);
  box.innerHTML = list.map((s, i) => `<button class="${i === sugI ? 'on' : ''}" data-f="${esc(s.fill)}"><b>${esc(s.show)}</b><span>${esc(s.d)}</span></button>`).join('');
}
const fillSug = (b) => { $('gameChatInput').value = b.dataset.f; sugI = 0; showSug(); $('gameChatInput').focus(); };
$('cmdSug').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); e.preventDefault(); if (b) fillSug(b); });
$('gameChatInput').addEventListener('input', () => { sugI = 0; showSug(); });
$('gameChatInput').addEventListener('focus', () => { if (G.state === 'match') { $('gameChat').classList.add('open'); input.keys = {}; } });
function openChat(text = '') {
  const box = $('gameChat');
  box.classList.add('open');
  input.keys = {}; input.fire = false; input.ads = false;
  const inp = $('gameChatInput');
  inp.value = text;
  inp.focus();
  inp.setSelectionRange(text.length, text.length);
  showSug();
  $('gameChatLog').scrollTop = 1e6;
}
function closeChat() {
  $('gameChat').classList.remove('open');
  const inp = $('gameChatInput');
  if (document.activeElement === inp) inp.blur();
  inp.value = '';
  $('cmdSug').classList.add('hidden');
}
function sendGameChat() {
  const inp = $('gameChatInput');
  let v = inp.value.replace(/\s+/g, ' ').trim().slice(0, 200);
  closeChat();
  if (!v || v === '/' || !G.player) return;
  if (v[0] === '/') {
    if (runCommand(v)) return;
    if (Profile.admin) v = v.replace(/^\/+\s*/, ''); // not a command, so it is a normal message
    if (!v) return;
  }
  v = v.slice(0, 120);
  const nm = G.player.name;
  if (Online.party) Online.send('chat', { n: nm, x: filterText(v) });
  addPartyChat(nm, v, false, Net.me ? Net.me.id : 0);
  if (G.botChat) G.botChat.heard(v);
}
$('gameChatInput').addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') { e.preventDefault(); sendGameChat(); }
  else if (e.key === 'Tab') { e.preventDefault(); const b = $('cmdSug').querySelector('button.on'); if (b && !$('cmdSug').classList.contains('hidden')) fillSug(b); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugI += e.key === 'ArrowDown' ? 1 : -1; showSug(); }
  else if (e.key === 'Escape') closeChat();
});
$('gameChatInput').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('gameChatInput')) { $('gameChat').classList.remove('open'); $('cmdSug').classList.add('hidden'); } }, 50));
$('tChat').addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); openChat(); }, { passive: false });
$('tChat').addEventListener('click', () => openChat());

function updateCamera(dt) {
  const p = G.player;
  G.shake = Math.max(0, G.shake - dt * 0.08);
  G.shakeT += dt;
  const { x: sx, y: sy, z: sz } = shakeAt(G.shakeT, G.shake, _shk);
  recoil.update(dt);
  G.recoilP = recoil.p; G.recoilY = recoil.y;
  G.punch = damp(G.punch, 0, 11, dt);
  updateFlashes(dt); updateMedals(dt);
  if (G.mvp) return mvpCam(dt);
  if (SPEC.on) return specCam(dt);
  const w = p.weapon;
  if (p.alive && p.emote) {
    // emotes are shown in third person
    p.root.visible = true;
    const bx = Math.sin(p.yaw), bz = Math.cos(p.yaw);
    _o.set(p.pos.x, p.pos.y + 1.7, p.pos.z);
    _e.set(p.pos.x + bx * 3.8, p.pos.y + 2.2, p.pos.z + bz * 3.8);
    _d.subVectors(_e, _o); const len = _d.length(); _d.divideScalar(len);
    const hit = world.raycast(_o, _d, len);
    if (hit) _e.copy(_o).addScaledVector(_d, Math.max(0.4, hit.t - 0.3));
    camera.position.lerp(_e, 1 - Math.exp(-8 * dt));
    _f.set(p.pos.x, p.pos.y + 1.3, p.pos.z);
    _look(_f, dt, 12);
  } else if (p.alive) {
    const tp = (G.tp || lobby()) && !NET.ranked && !p.emote;
    const tpShow = tp && (G.tpLen === undefined || G.tpLen > 1.35 * p.size); // the camera is pressed against you: hide yourself so you can see
    if (p.root.visible !== tpShow && !p.emote) p.root.visible = tpShow;
    G.eyeOff = damp(G.eyeOff, p.eyeY, 16, dt);
    G.stepOff = damp(G.stepOff, 0, 14, dt);
    camera.position.set(p.pos.x, p.pos.y + G.eyeOff + G.stepOff, p.pos.z);
    const vr = p.vel.x * Math.cos(p.yaw) - p.vel.z * Math.sin(p.yaw);
    const tilt = (p.slideT > 0 ? 0.06 : 0) - vr * 0.0025 + (p.wallMode === 1 ? (p.wallSide || 0) * 0.13 : 0);
    G.roll = damp(G.roll || 0, tilt, p.wallMode === 1 ? 6 : 10, dt);
    camera.position.y += -Math.abs(Math.cos(p.walkPhase)) * 0.035 * p.moveAmt * (p.ads ? 0.2 : 1) - p.landT * 0.12;
    camera.rotation.set(clamp(p.pitch + G.recoilP + sx, -1.55, 1.55), p.yaw + G.recoilY + sy, G.roll + sz);
    if (tp) { // over the shoulder: the camera sits behind and a bit to the right, and never goes through walls
      camera.updateMatrixWorld();
      _o.copy(camera.position); (lobby() ? _d.set(0.9, 0.7, 4.6) : _d.set(0.55, 0.25, 3.1)).multiplyScalar(Math.max(1, p.size)).applyQuaternion(camera.quaternion); const len = _d.length(); _d.divideScalar(len);
      const hit = world.raycast(_o, _d, len); G.tpLen = damp(G.tpLen || len, hit ? Math.max(0.3, hit.t - 0.25) : len, hit ? 30 : 8, dt);
      camera.position.addScaledVector(_d, G.tpLen);
    }
    const adsK = p.ads ? w.adsFov || 1 : 1;
    const target = Settings.fov * adsK * (p.sprinting ? 1.07 : 1) * (p.slideT > 0 ? 1.1 : 1) * (p.dashT > 0 ? 1.14 : p.wallMode === 1 ? 1.08 : p.slamT ? 1.1 : 1);
    G.fovBase = damp(G.fovBase, target, p.dashT > 0 ? 18 : Math.abs(target - G.fovBase) > 8 ? 16 : 9, dt);
    const nf = G.fovBase + G.punch * adsK;
    if (Math.abs(nf - camera.fov) > 0.01) { camera.fov = nf; camera.updateProjectionMatrix(); }
  } else {
    const k = G.killer;
    const pov = k && k.alive && G.phase !== 'countdown' && performance.now() - G.deadAt > 900 ? k : null;
    if (G.povChar !== pov) { if (G.povChar) G.povChar.root.visible = G.povChar.alive; G.povChar = pov; }
    const mate = !pov && G.chars.find((c) => c.team === 'A' && c.alive && !c.isPlayer);
    if (pov) {
      pov.root.visible = false;
      camera.position.set(pov.pos.x, pov.pos.y + pov.eyeY, pov.pos.z);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pov.pitch, pov.yaw, 0, 'YXZ'));
      camera.quaternion.slerp(q, 1 - Math.exp(-18 * dt));
      $('elim').innerHTML = `👁 VIEWING <span style="color:#ff6b6b">${esc(pov.name)}</span> · ${Math.max(0, pov.health)} HP LEFT`;
      $('elim').style.opacity = 1;
      hud.elimT = 0.2;
    } else if (mate && G.phase === 'fight') {
      const bx = Math.sin(mate.yaw), bz = Math.cos(mate.yaw);
      _o.set(mate.pos.x, mate.pos.y + 2.2, mate.pos.z);
      _e.set(mate.pos.x + bx * 3.6, mate.pos.y + 2.9, mate.pos.z + bz * 3.6);
      _d.subVectors(_e, _o);
      const len = _d.length();
      _d.divideScalar(len);
      const hit = world.raycast(_o, _d, len);
      if (hit) _e.copy(_o).addScaledVector(_d, Math.max(0.3, hit.t - 0.3));
      camera.position.lerp(_e, 1 - Math.exp(-10 * dt));
      _f.set(mate.pos.x - bx * 4, mate.pos.y + 1.6 + Math.sin(mate.pitch) * 3, mate.pos.z - bz * 4);
      _look(_f, dt, 10);
      $('elim').innerHTML = `SPECTATING <span style="color:#7cc2ff">${esc(mate.name)}</span>`;
      $('elim').style.opacity = 1;
      hud.elimT = 0.2;
    } else {
      _e.copy(G.deathPos);
      _e.y += 1.2;
      camera.position.lerp(_e, 1 - Math.exp(-3 * dt));
      if (G.killer) {
        _f.set(G.killer.pos.x, G.killer.pos.y + 1.5, G.killer.pos.z);
        _look(_f, dt, 4);
      }
    }
    G.fovBase = Settings.fov;
    if (Math.abs(camera.fov - Settings.fov) > 0.01) { camera.fov = Settings.fov; camera.updateProjectionMatrix(); }
  }
  if (hud.set('dead', p.alive)) $('hud').classList.toggle('dead', !p.alive);
  const scoped = p.alive && w.scope && p.ads && vm.adsAmt > 0.85;
  if (hud.set('scope', scoped)) $('scope').style.opacity = scoped ? 1 : 0;
  G.blind = Math.max(0, G.blind - dt);
  const fw = Math.min(1, G.blind / 1.4).toFixed(2);
  if (hud.set('flash', fw)) $('flashWhite').style.opacity = fw;
  // crosshair
  const ch = $('crosshair');
  // aiming (not scoped): just a small dot in the middle so you always know where you shoot
  const adsDot = p.alive && p.ads && vm.adsAmt > 0.6 && (w.type === 'gun' || w.type === 'rocket');
  const showCh = p.alive && !(adsDot && w.scope) && G.phase !== 'roundEnd';
  ch.style.opacity = showCh ? 1 : 0;
  ch.classList.toggle('adsdot', !!adsDot);
  if (showCh) {
    const spread = w.type === 'gun' || w.type === 'rocket' ? currentSpread(p, w) : 0.012;
    const px = Math.round(3 + (spread * innerHeight) / (2 * Math.tan((camera.fov * Math.PI) / 360)));
    if (hud.set('gap', px)) {
      const [t, b, l, r] = ch.querySelectorAll('i');
      t.style.top = -px - 8 + 'px'; b.style.top = px + 'px';
      l.style.left = -px - 8 + 'px'; r.style.left = px + 'px';
    }
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion();
function _look(target, dt, k) {
  _m4.lookAt(camera.position, target, UP);
  _q.setFromRotationMatrix(_m4);
  camera.quaternion.slerp(_q, 1 - Math.exp(-k * dt));
}

function updateMenu(dt) {
  G.menuAngle += dt * 0.06;
  const S = world.W ? Math.max(world.W, world.D) : 50;
  if (world.def && world.def.indoor) {
    const a = Math.sin(G.menuAngle * 1.5) * 0.25;
    camera.position.set(world.W * 0.12, 2.2, world.D * 0.3); camera.lookAt(-world.W * (0.1 + a * 0.3), 1.6, -world.D * 0.2);
  } else {
    // fly above the map, higher than its walls
    camera.position.set(Math.sin(G.menuAngle) * S * 0.62, S * 0.36, Math.cos(G.menuAngle) * S * 0.62); camera.lookAt(0, 0, 0);
  }
  if (Math.abs(camera.fov - 60) > 0.01) { camera.fov = 60; camera.updateProjectionMatrix(); }
  fx.update(dt); slashes.update(dt); if (G.chars) { const rl = lobby(); for (const mc of G.chars) { mc.setRelaxed(rl); motion.watch(mc, dt); } } motion.update(dt);
}

// ---------------------------------------------------------------- main loop
let last = performance.now(), fpsN = 0, fpsT = 0;
// auto graphics: keeps the game smooth by itself while you play.
// 1) slow? draw a few less pixels, step by step. 2) still slow? lower the quality (not if you picked one yourself). 3) smooth for a while? sharper again
const AQ = { start: 0, n: 0, good: 0, from: 0, bad: 1.01, off: false };
function setScale(v) { Settings.rscale = Math.round(v * 100) / 100; saveSettings(); applyScale(); resize(); }
function autoQuality(now) {
  if (AQ.off || G.state !== 'match' || G.paused || G.phase !== 'fight' || document.hidden) { AQ.start = 0; return; }
  if (!AQ.start) { AQ.start = now; AQ.n = 0; return; }
  AQ.n++;
  if (now - AQ.start < 2000) return;
  const fps = (AQ.n * 1000) / (now - AQ.start), sc = Settings.rscale || 1, low = Settings.quality === 'low', min = low ? 0.55 : 0.7;
  AQ.start = 0;
  if (fps < 50) {
    AQ.good = 0;
    if (!AQ.from) AQ.from = fps;
    if (sc > min) { AQ.bad = sc; setScale(Math.max(min, sc - (fps < 35 ? 0.2 : 0.1))); return; }
    const helped = fps > AQ.from * 1.08;
    AQ.from = 0;
    if (!low && !Settings.qManual) { Settings.quality = Settings.quality === 'high' ? 'medium' : 'low'; Settings.rscale = helped ? 0.85 : 1; AQ.bad = 1.01; saveSettings(); syncSettings(); applyQuality(); return; }
    if (!helped) { setScale(1); AQ.off = true; } // fewer pixels do not help this computer: keep it sharp
  } else if (fps > 57 && sc < 1 && ++AQ.good >= 4 && sc + 0.05 < AQ.bad) { AQ.good = 0; setScale(Math.min(1, sc + 0.05)); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  // a short slow-motion moment when you win a round
  const dt = G.slowT > 0 && G.state === 'match' ? rdt * 0.3 : rdt; if (G.slowT > 0) G.slowT -= rdt;
  if (!G.paused) world.update(dt);
  swingCharms(now / 1000);
  if (G.botChat && G.state === 'match' && !G.paused) G.botChat.update(dt);
  if (G.state === 'match' && !G.paused) trails.update(dt, G.chars, camera.position, themeOf);
  updateAuras(now / 1000, dt);
  if (G.state === 'match') setAuraRes(renderer.domElement.height);
  plazaHudTick();
  if (G.myAura && G.player) { const p = G.player, r = G.myAura.root; r.visible = G.state === 'match' && p.alive && !p.emote && !invisMe(); if (r.visible) { r.position.copy(p.pos); r.scale.setScalar(p.size); if (!G.paused) G.myAura.update(dt); } }
  if (G.state === 'match' && (!G.paused || NET.on)) updateMatch(dt);
  else if (G.state === 'menu') { updateMenu(dt); renderPreview(dt); }
  if (G.state === 'match') { updateLoadoutHint(dt); updateBlobs(); updateDying(dt); }
  autoQuality(now);
  hud.frame(G.state === 'match' && !G.paused ? dt : 0);
  if (Settings.quality === 'high' && !G.noBloom) {
    try { getComposer().render(); } catch (e) { console.warn('bloom off', e); G.noBloom = true; renderer.clear(); renderer.render(scene, camera); }
  } else { renderer.clear(); renderer.render(scene, camera); }
  if (!G.mvp && !SPEC.on && G.state === 'match' && G.player && G.player.alive && !((G.tp || lobby()) && !NET.ranked && !G.player.emote)) {
    const p = G.player;
    const w = p.weapon;
    const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    vm.update(G.paused ? 0 : dt, {
      moveAmt: p.moveAmt, phase: p.walkPhase, ads: p.ads, sprint: p.sprinting && p.moveAmt > 0.3, dx: G.lookDX || 0, dy: G.lookDY || 0,
      reloadP: p.reloadT > 0 ? 1 - p.reloadT / w.reload : -1, slide: p.slideT > 0 ? 1 : 0, velY: p.vel.y, air: !p.onGround,
      strafe: (p.vel.x * cy - p.vel.z * sy) / 7, spin: p.spin,
      pumpP: p.pumpT > 0 ? Math.max(0, Math.min(1, (0.5 - p.pumpT) / 0.45)) : 0,
      boltP: p.boltT > 0 ? Math.max(0, Math.min(1, (0.6 - p.boltT) / 0.55)) : 0,
      deflect: p.deflectT || 0, draw: p.drawP || 0, emote: !!p.emote, healP: p.healT > 0 ? 1 - p.healT / w.use : -1, empty: (w.type === 'rocket') && p.mags[w.key] <= 0, utilLeft: p.util, detOut: hasSatchel(p),
    });
    renderer.clearDepth();
    vm.render(renderer);
  }
  if (Settings.showFps || NET.on) {
    fpsN++; fpsT += dt;
    if (fpsT >= 0.5) {
      $('fps').textContent = (Settings.showFps ? Math.round(fpsN / fpsT) + ' FPS' : '') + (NET.on && NET.ping != null ? `${Settings.showFps ? '  ·  ' : ''}PING ${NET.ping} ms` : '');
      fpsN = 0; fpsT = 0;
    }
  }
  if (NET.on && G.state === 'match' && now - (NET.pingAt || 0) > 2000) { NET.pingAt = now; Online.send('pi', { ts: performance.now() }); }
}

// ---------------------------------------------------------------- menu UI
let boardTab = 'wins';
async function loadBoard(tab) {
  boardTab = tab;
  document.querySelectorAll('#boardTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  const list = $('boardList');
  const r = await Net.board(tab);
  if (boardTab !== tab) return;
  if (!r) { list.innerHTML = '<div class="muted">Leaderboard offline. Try again later.</div>'; $('boardMe').textContent = ''; return; }
  if (!r.rows.length) list.innerHTML = tab === 'week' ? '<div class="muted">New week! Win a match to be first on this week\'s board.</div>' : '<div class="muted">No one here yet. Win a match to be first!</div>';
  else {
    list.innerHTML = r.rows.map((x) => `<div class="lb-row ${x.rank < 4 ? 'r' + x.rank : ''}${Net.me && x.id === Net.me.id ? ' me' : ''}"><span class="rk">${x.rank}</span><span class="nm${x.bot ? '' : ' pname'}"${x.bot ? '' : ` data-pid="${x.id}"`}>${lvlStar(x.level)} ${nameHTML(x.name, x.verified, x.owner)}${x.bot ? '<i class="bot-t" title="Bot player">🤖</i>' : ''}</span><span class="v">${tab === 'rank' ? `<span title="${x.rank_name}">${rankBadge(rankInfo(x.value, x.rank_name), 24)}</span> ` : ''}${x.value}</span></div>`).join('');
  }
  const label = { wins: 'wins', kills: 'eliminations', streak: 'best streak', rank: 'ELO', week: 'wins this week' }[tab];
  $('boardMe').textContent = r.me ? `You: #${r.me.rank} · ${r.me.value} ${label}` : `You are not ranked yet · ${r.total} players`;
}

function initMenu() {
  const maps = $('mapSeg');
  for (const [id, m] of Object.entries(MAPS)) {
    if (m.hidden) continue;
    const b = document.createElement('button');
    b.className = 'map-card' + (id === G.mapId ? ' on' : '');
    b.innerHTML = `<div class="pv" style="background:url(img/maps/${id}.jpg) center/cover,${m.preview}"></div><div class="nm">${m.name}</div>`;
    b.onclick = () => {
      Sound.unlock(); Sound.play('click', 0.6);
      G.mapId = id;
      maps.querySelectorAll('.map-card').forEach((x) => x.classList.toggle('on', x === b));
      world.load(id);
    };
    maps.appendChild(b);
  }
  const seg = (id, cb) => {
    const el = $(id);
    el.querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        Sound.unlock(); Sound.play('click', 0.6);
        el.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        cb(b.dataset.v);
      };
    });
  };
  seg('modeSeg', (v) => (G.mode = +v));
  const MODE_NOTE = { sniper: '🎯 Teams with snipers only. Every shot counts, so aim for the head!', xmas: '❄ Holiday event! Free for all on the snowy map. Play 3 Snow Brawls to win the Golden Santa Hat.', duel: '🌐 Finds real players. Nobody in 10 seconds? You play bots (they are around level 20).', ffa: '⚔ Everyone vs everyone with 5 bots. Respawn after you die. First to 15 eliminations wins!', gungame: '🔫 Every elimination gives you the next weapon. Win with the knife! Knife someone to send them back a weapon.' };
  seg('gameSeg', (v) => {
    G.gameMode = v;
    const duel = v === 'duel', teams = duel || v === 'sniper';
    $('modeSeg').classList.toggle('hidden', !teams); $('modeH').classList.toggle('hidden', !teams);
    $('findBtn').classList.toggle('hidden', !duel); $('rankedChk').parentElement.classList.toggle('hidden', !duel);
    $('playBtn').textContent = duel ? 'PLAY VS BOTS' : v === 'xmas' ? '❄ PLAY SNOW BRAWL' : 'PLAY'; $('playBtn').classList.toggle('play-btn', !duel); $('playBtn').classList.toggle('small', duel); $('playBtn').classList.toggle('ghost', duel);
    document.querySelector('.botnote').textContent = MODE_NOTE[v];
    if (duel) $('rankedChk').onchange();
  });
  document.querySelectorAll('#boardTabs button').forEach((b) => (b.onclick = () => loadBoard(b.dataset.t)));
  initSafety();
  setCharmLook(charmLookOf);
  // your charm follows your avatar: when you change clothes, everyone who has your charm sees it
  let lookT = 0;
  addEventListener('rv-equip', () => { if (!Profile.charm) return; clearTimeout(lookT); lookT = setTimeout(() => Net.charmAvatar(myLook()), 1500); });
  $('playBtn').onclick = () => startMatch(null, $('rankedChk').checked);
  const RANK_NOTE = '🏆 Win +25 ELO against players, +15 against bots. Lose −15 or −10. Nobody online? You play a bot and it still counts. Leaving is a loss.';
  $('rankedChk').onchange = () => {
    const on = $('rankedChk').checked;
    $('playBtn').textContent = on ? 'RANKED VS BOT' : 'PLAY VS BOTS';
    $('modeSeg').style.opacity = on ? 0.4 : 1; // ranked is always 1v1
    document.querySelector('.botnote').textContent = on ? RANK_NOTE : MODE_NOTE.duel;
  };
  addEventListener('pagehide', (e) => { if (!e.persisted) quitRanked(true); });
  // ---- matchmaking
  const mmClose = () => $('mmBox').classList.add('hidden');
  $('findBtn').onclick = () => {
    if (G.banned) { $('banScreen').classList.remove('hidden'); return; }
    Sound.unlock(); Sound.play('click', 0.6);
    const ranked = $('rankedChk').checked;
    $('mmTitle').textContent = ranked ? '🏆 FINDING A RANKED MATCH' : `FINDING A ${G.mode}v${G.mode} MATCH`;
    $('mmStatus').textContent = 'Connecting...'; $('mmTime').textContent = '10';
    $('mmBox').classList.remove('hidden');
    MM.find({
      mode: G.mode, ranked, meta: partyMeta, maps: Object.keys(MAPS).filter((k) => k !== 'backrooms' && !MAPS[k].hidden),
      onStatus: (t, sec) => { $('mmStatus').textContent = t; $('mmTime').textContent = sec; },
      onBots: () => { mmClose(); if (G.state === 'menu') startMatch(null, ranked); },
      onFound: () => { $('mmStatus').textContent = 'Match found!'; setTimeout(mmClose, 2500); },
      onStart: (m) => { mmClose(); startMatch(m); },
      onError: (m) => { mmClose(); alert(m); },
    });
  };
  $('mmCancel').onclick = () => { MM.cancel(); mmClose(); };
  // owner bans / suspensions (checked on the server every ping)
  addEventListener('rv-banned', (e) => {
    const r = e.detail, u = r.banned_until, forever = u === 'infinity' || new Date(u).getFullYear() > 9000;
    G.banned = true;
    if (G.state === 'match') toMenu();
    $('banTitle').textContent = forever ? 'YOU ARE BANNED' : 'YOU ARE SUSPENDED';
    $('banReason').textContent = r.ban_reason ? 'Reason: ' + r.ban_reason : '';
    $('banLeft').textContent = forever ? 'This ban never ends.' : 'You can play again on ' + new Date(u).toLocaleString();
    $('banScreen').classList.remove('hidden');
  });
  addEventListener('rv-refresh', () => { refreshProfile(); loadBoard(boardTab); });
  addEventListener('rv-unbanned', () => { if (G.banned) { G.banned = false; $('banScreen').classList.add('hidden'); } });
  $('againBtn').onclick = () => { if (NET.ranked) { toMenu(); setTab('play'); $('rankedChk').checked = true; $('rankedChk').onchange(); $('findBtn').onclick(); } else if (NET.was) { toMenu(); setTab('friends'); } else startMatch(); };
  $('menuBtn').onclick = () => startLobby();
  $('resumeBtn').onclick = () => { if (isTouch) setPaused(false); else { $('pause').classList.add('hidden'); requestLock(); } };
  $('leaveBtn').onclick = () => { quitRanked(); if (lobby() || G.banned) toMenu(); else startLobby(); };
  $('rangeBtn').onclick = () => { Sound.unlock(); Sound.play('click', 0.6); startRange(false); };
  $('lobbyBtn').onclick = () => { Sound.unlock(); Sound.play('click', 0.6); startLobby(); };
  $('tutBtn').onclick = () => { Sound.unlock(); Sound.play('click', 0.6); startRange(true); };
  try { if (!localStorage.getItem('rv_tut')) $('tutBtn').classList.add('new'); } catch {}
  const openSettings = () => { syncSettings(); $('settings').classList.remove('hidden'); };
  $('settingsBtn').onclick = openSettings;
  $('pauseSettingsBtn').onclick = openSettings;
  $('settingsClose').onclick = () => { $('settings').classList.add('hidden'); };
  $('gearBtn').onclick = () => { Sound.unlock(); Sound.play('click', 0.6); openSettings(); };
  const hk = initBinds($('bindList'), { owner: () => !!Profile.admin, changed: () => document.querySelectorAll('.slot .qk').forEach((x) => (x.textContent = bindLabel(keyFor('melee')))) });
  const openHotkeys = () => { hk.render(); $('hotkeys').classList.remove('hidden'); };
  for (const id of ['hotkeysBtn', 'pauseHotkeysBtn', 'setHotkeys']) $(id).onclick = openHotkeys;
  $('hkClose').onclick = () => { hk.cancel(); $('hotkeys').classList.add('hidden'); };
  $('hkReset').onclick = () => hk.reset();
  window.addEventListener('rv-board', () => loadBoard(boardTab));
  Net.bots().then(updateBots);
  // settings
  const bind = (id, key, fmt, apply) => {
    const el = $(id);
    el.oninput = () => { Settings[key] = +el.value; $(id + 'V').textContent = fmt(+el.value); saveSettings(); if (apply) apply(); };
  };
  bind('sens', 'sens', (v) => v.toFixed(2));
  bind('fov', 'fov', (v) => v + '°');
  bind('adsSens', 'adsSens', (v) => v.toFixed(2));
  bind('shake', 'shake', (v) => (v ? v + '%' : 'OFF'));
  bind('vol', 'vol', (v) => v + '%', () => Sound.setVolume(Settings.vol / 100));
  $('fsBtn').onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {} };
  $('showFps').onchange = (e) => { Settings.showFps = e.target.checked; $('fps').textContent = ''; saveSettings(); };
  $('qualSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { Settings.quality = b.dataset.v; Settings.qManual = true; Settings.rscale = 1; AQ.off = false; AQ.from = 0; AQ.bad = 1.01; saveSettings(); syncSettings(); applyQuality(); };
  });
  // name
  const save = async () => {
    const v = $('nameInput').value.trim();
    const msg = $('nameMsg');
    if (Net.me && v === Net.me.name) { msg.className = 'ok'; msg.textContent = 'That is already your name.'; return; }
    msg.className = ''; msg.textContent = 'Saving...';
    const r = await Net.rename(v);
    if (r.ok) { msg.className = 'ok'; msg.textContent = 'Name saved!'; loadBoard(boardTab); }
    else { msg.className = 'err'; msg.textContent = r.msg; }
  };
  $('nameSave').onclick = save;
  $('nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
}
function syncSettings() {
  $('sens').value = Settings.sens; $('sensV').textContent = (+Settings.sens).toFixed(2);
  $('fov').value = Settings.fov; $('fovV').textContent = Settings.fov + '°';
  if (Settings.adsSens == null) Settings.adsSens = 0.85;
  if (Settings.shake == null) Settings.shake = 100;
  $('adsSens').value = Settings.adsSens; $('adsSensV').textContent = (+Settings.adsSens).toFixed(2);
  $('shake').value = Settings.shake; $('shakeV').textContent = Settings.shake ? Settings.shake + '%' : 'OFF';
  $('vol').value = Settings.vol; $('volV').textContent = Settings.vol + '%';
  $('showFps').checked = Settings.showFps;
  $('qualSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === Settings.quality));
}

// ---------------------------------------------------------------- boot
initMenu();
initShop();
const partyMeta = () => ({ name: (Net.me && Net.me.name) || 'Player', verified: !!(Profile.verified || Profile.admin), owner: !!Profile.admin, avatar: Equip.avatar, outfit: Equip.outfit, wrap: Equip.wrap, wraps: Equip.wraps, skins: Equip.skins, aura: Equip.aura, paura: Equip.paura, level: Profile.level || 0, loadout: Equip.loadout,
    finisher: Equip.finisher, charm: Equip.charm, myCharm: Profile.charm ? Profile.charm.id : null /* the server checks if it is on, so it can be switched during a match */ });
initFriends({
  meta: partyMeta,
  onStart: (m) => startMatch(m), partyBots, mapId: () => G.mapId, maps: () => Object.entries(MAPS).filter(([k, m]) => k !== 'backrooms' && !m.hidden && k !== 'range').map(([k, m]) => [k, m.name || k]), inMatch: () => G.state === 'match', tab: currentTab, showTab: setTab,
});
onFriendsTab(() => friendsTabShown());
syncSettings();
Sound.setVolume(Settings.vol / 100);
world.load(G.mapId);
applyQuality();
requestAnimationFrame(frame);
Net.init().then((me) => {
  $('nameInput').placeholder = 'Your name';
  if (me) $('nameInput').value = me.name;
  else { $('nameMsg').className = 'err'; $('nameMsg').textContent = 'Offline: names and leaderboard unavailable.'; }
  loadBoard('wins');
  Promise.resolve(refreshProfile()).catch(() => {}).then(() => { if (G.state === 'menu' && !G.banned && !/[?&]menu\b/.test(location.search)) startLobby(); });
});
// Rift Plaza HUD: the menu buttons sit on top of the lobby, like a Roblox game
function plazaOpen(tab) { if (document.pointerLockElement) document.exitPointerLock(); toMenu(); setTab(tab); }
$('plazaHud').addEventListener('click', (e) => { const b = e.target.closest('[data-pt]'); if (!b) return; Sound.play('click', 0.6); if (b.dataset.pt === 'gear') { plazaOpen('play'); $('gearBtn').click(); } else if (b.dataset.pt === 'games') { plazaOpen('play'); $('hubBtn').click(); } else plazaOpen(b.dataset.pt); });
$('pzContracts').addEventListener('click', () => { Sound.play('click', 0.6); $('plazaContracts').classList.toggle('open'); });
$('plazaBack').addEventListener('click', () => { Sound.play('click', 0.6); startLobby(); });
function plazaHudTick() {
  const on = lobby() && G.state === 'match' && !G.matchOver;
  if (on !== G.plazaOn) { G.plazaOn = on; $('plazaHud').classList.toggle('hidden', !on); document.body.classList.toggle('in-plaza', on); if (on) G.pzcAt = 0; }
  if (on && performance.now() > (G.pzcAt || 0)) { G.pzcAt = performance.now() + 45000; plazaContracts($('plazaContracts'), rewardPop); }
  if (on) { const k = $('coinNum').textContent; if (k !== G.plazaKeys) { G.plazaKeys = k; $('plazaKeys').textContent = k; } $('plazaHint').classList.toggle('hidden', !!document.pointerLockElement || isTouch); }
}
window.__G = G; window.__PW = PW;
window.__fx = fx;
window.__kill = (t, a, w) => kill(t, a, w || "rifle", false, new THREE.Vector3(0, 0, -1));
// renders a bird's-eye picture of a map (used to make the map menu pictures)
window.__mapShot = (id, w = 480, h = 270) => {
  world.load(id);
  const cam = new THREE.PerspectiveCamera(48, w / h, 0.1, 900), W = world.W, D = world.D;
  if (world.def.indoor) { cam.position.set(W * 0.12, 2.2, D * 0.3); cam.lookAt(-W * 0.1, 1.6, -D * 0.2); }
  else { cam.position.set(W * 0.42, Math.max(W, D) * 0.5, D * 0.72); cam.lookAt(0, 0, -D * 0.04); }
  const old = new THREE.Vector2(); renderer.getSize(old);
  renderer.setSize(w, h, false);
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.82);
  renderer.setSize(old.x, old.y, false);
  return url;
};

// a picture from any spot of the loaded map (for checking maps)
window.__view = (e, t, w = 960, h = 540, fov = 72) => {
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.05, 900); cam.position.set(...e); cam.lookAt(...t);
  const old = new THREE.Vector2(); renderer.getSize(old); const pr = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.clear(); renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.9); renderer.setPixelRatio(pr); renderer.setSize(old.x, old.y, false); return url;
};

// ---------------------------------------------------------------- always the newest version
// browsers keep an old copy of the page for a while. The game asks GitHub which version is the newest and loads it by itself
const MY_V = +(/[?&]v=(\d+)/.exec(import.meta.url) || [])[1] || 0;
async function checkVersion(first) {
  if (!MY_V || (G.state !== 'menu' && !lobby()) || document.hidden) return;
  try {
    const t = await (await fetch(location.pathname + '?check=' + Date.now(), { cache: 'no-store' })).text();
    const v = +(/main\.js\?v=(\d+)/.exec(t) || [])[1] || 0;
    if (v <= MY_V || (G.state !== 'menu' && !lobby())) return;
    const go = () => { const u = new URL(location.href); u.searchParams.set('u', v); location.replace(u); };
    if (first && sessionStorage.rvNew !== String(v)) { sessionStorage.rvNew = String(v); go(); return; }
    let b = document.getElementById('newVer');
    if (!b) { b = document.createElement('button'); b.id = 'newVer'; b.className = 'btn play-btn small-play'; b.textContent = '✨ NEW UPDATE: CLICK TO LOAD IT'; b.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:60;width:auto'; b.onclick = go; document.getElementById('menu').appendChild(b); }
  } catch {}
}
checkVersion(true);
setInterval(checkVersion, 120000);

// bot difficulty pickers (play menu + private server), both show the same choice
function botDiffUI() {
  const d = botDiff();
  for (const el of document.querySelectorAll('.bot-diff button')) el.classList.toggle('on', el.dataset.d === d);
}
for (const box of document.querySelectorAll('.bot-diff')) box.addEventListener('click', (e) => { const d = e.target.dataset && e.target.dataset.d; if (BOT_DIFFS.includes(d)) { setBotDiff(d); botDiffUI(); } });
botDiffUI();
