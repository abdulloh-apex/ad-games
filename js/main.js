import * as THREE from 'three';
import { World, MAPS, moveBody } from './world.js';
import { Character, Debris, HEIGHT } from './character.js';
import { ViewModel } from './viewmodel.js';
import { FX } from './fx.js';
import { Bot } from './bot.js';
import { WEAPONS, makeWeaponMesh, drawIcon } from './weapons.js';
import { Sound } from './audio.js';
import { Net } from './net.js';
import { clamp, damp, rand, pick, wrapAngle, Settings, saveSettings, isTouch } from './util.js';

const $ = (id) => document.getElementById(id);
if (isTouch) document.body.classList.add('touch');

// ---------------------------------------------------------------- renderer
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.autoClear = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(Settings.fov, 1, 0.05, 900);
camera.rotation.order = 'YXZ';
scene.add(camera);
const world = new World(scene, renderer);
const fx = new FX(scene);
const debris = new Debris(scene);

const PLAYER_COLORS = { skin: 0xf5cd30, shirt: 0x2f8fea, pants: 0x2b3445 };
const vm = new ViewModel(PLAYER_COLORS);

const SKINS = [0xf5cd30, 0xf2c79b, 0xd9a066, 0xa8754f, 0x7a4e33, 0xffd9b8];
const SHIRTS = [0xe33b3b, 0x3aa0ff, 0x58b368, 0xf2b33d, 0x9b59d6, 0x1f2937, 0xff7ab6, 0x18b4a8, 0xffffff, 0xf26b1d];
const PANTS = [0x2b3445, 0x1f2937, 0x3b5998, 0x5b4636, 0x6b7280, 0x14532d, 0x111111];
const BOT_NAMES = ['Zyrex', 'NoobSlayer', 'Kairo_YT', 'Pixelfox', 'xBlazeX', 'ToastyGamer', 'SlimeKing', 'Vortexx', 'BaconHair', 'GhostByte', 'CoolDude908', 'Nyx_Pro', 'Rekt_Rex', 'SnipeQueen', 'Jellybean', 'MoonWalker', 'Frostbyte', 'TurboTim', 'LuckyLuna', 'Sk8rBoi', 'CaptainCrit', 'Wobbles', 'DarkNova', 'Ziggy'];

// ---------------------------------------------------------------- state
const G = {
  state: 'menu', paused: false, mode: 1, mapId: 'arena', diff: 'normal',
  chars: [], player: null, bots: [], nades: [],
  score: { A: 0, B: 0 }, round: 0, phase: 'countdown', phaseT: 0, roundTime: 0, matchOver: false, lastCount: -1,
  frozen: true, world,
  recoilP: 0, recoilY: 0, shake: 0, stepOff: 0, eyeOff: 1.82, bloom: 0, deathPos: new THREE.Vector3(), killer: null,
  camPos: new THREE.Vector3(), menuAngle: 0,
};

// ---------------------------------------------------------------- input
const input = { keys: {}, pressed: new Set(), fire: false, firePressed: false, ads: false, dx: 0, dy: 0, wheel: 0 };
const touch = { mx: 0, my: 0, jump: false, crouch: false, slidePress: false, fire: false, firePressed: false, ads: false, reload: false };
const locked = () => document.pointerLockElement === canvas;

addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (G.state === 'match' && ['Space', 'Tab', 'KeyC'].includes(e.code)) e.preventDefault();
  if (!input.keys[e.code]) input.pressed.add(e.code);
  input.keys[e.code] = true;
});
addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; input.fire = false; input.ads = false; });
canvas.addEventListener('mousedown', (e) => {
  Sound.unlock();
  if (G.state !== 'match') return;
  if (!locked() && !isTouch) { requestLock(); return; }
  if (e.button === 0) { input.fire = true; input.firePressed = true; }
  if (e.button === 2) input.ads = true;
});
addEventListener('mouseup', (e) => {
  if (e.button === 0) input.fire = false;
  if (e.button === 2) input.ads = false;
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => {
  if (!locked()) return;
  input.dx += clamp(e.movementX, -250, 250);
  input.dy += clamp(e.movementY, -250, 250);
});
addEventListener('wheel', (e) => { if (G.state === 'match') input.wheel += Math.sign(e.deltaY); }, { passive: true });

function requestLock() {
  if (isTouch) return;
  try {
    const r = canvas.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch {}
}
document.addEventListener('pointerlockchange', () => {
  if (G.state !== 'match' || G.matchOver) return;
  if (locked()) {
    G.paused = false;
    $('pause').classList.add('hidden');
    $('clickPrompt').classList.add('hidden');
  } else if ($('settings').classList.contains('hidden')) setPaused(true);
});
document.addEventListener('pointerlockerror', () => {
  if (G.state === 'match' && !G.matchOver) { $('pause').classList.add('hidden'); $('clickPrompt').classList.remove('hidden'); G.paused = true; }
});
$('clickPrompt').addEventListener('click', () => requestLock());
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'match' && !G.matchOver) setPaused(true); });

function setPaused(p) {
  G.paused = p;
  input.fire = false; input.ads = false; input.keys = {};
  $('pause').classList.toggle('hidden', !p);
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
  btn('tAim', (el) => { touch.ads = !touch.ads; el.classList.toggle('active', touch.ads); });
  btn('tJump', () => { touch.jump = true; }, () => { touch.jump = false; });
  btn('tReload', () => { touch.reload = true; });
  btn('tSlide', () => { touch.slidePress = true; touch.crouch = true; }, () => { touch.crouch = false; });
  $('pauseBtn').addEventListener('click', () => { if (G.state === 'match' && !G.matchOver) setPaused(true); });
}
if (isTouch) initTouch();

// ---------------------------------------------------------------- resize / quality
function applyQuality() {
  const dpr = window.devicePixelRatio || 1;
  const q = Settings.quality;
  const pr = q === 'high' ? Math.min(dpr, 2) : q === 'medium' ? Math.min(dpr, isTouch ? 1.5 : 1.25) : Math.min(dpr, 1);
  renderer.setPixelRatio(pr);
  world.setShadows(q);
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  vm.resize(w / h);
}
addEventListener('resize', resize);

// ---------------------------------------------------------------- name tags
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
  g.strokeText(c.name, 128, 28);
  g.fillStyle = t.friendly ? '#7cc2ff' : '#ff6b6b';
  g.fillText(c.name, 128, 28);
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
      el.innerHTML = `<span class="k">${i + 1}</span><canvas></canvas><span class="n"></span>`;
      drawIcon(el.querySelector('canvas'), k);
      const sel = (e) => { e.preventDefault(); selectSlot(G.player, i); };
      el.addEventListener('touchstart', sel, { passive: false });
      el.addEventListener('mousedown', sel);
      s.appendChild(el);
      return el;
    });
    const mk = (team, el) => {
      el.innerHTML = '';
      for (const c of G.chars.filter((c) => c.team === team)) {
        const d = document.createElement('div');
        d.className = 'pc' + (c.isPlayer ? ' me' : '');
        d.innerHTML = `<div class="hd" style="background:#${c.colors.skin.toString(16).padStart(6, '0')}"></div><span>${c.isPlayer ? 'YOU' : c.name.slice(0, 5)}</span><div class="hp"></div>`;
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
      $('healthNum').textContent = h;
      $('healthFill').style.width = h + '%';
      $('healthGhost').style.width = h + '%';
      $('healthFill').classList.toggle('low', h <= 30);
    }
    const mag = w.type === 'gun' ? p.mags[w.key] : w.type === 'throw' ? p.grenades : '∞';
    if (this.set('mag', mag + '|' + w.key)) {
      $('ammoMag').textContent = mag;
      $('ammoMax').textContent = w.type === 'gun' ? '/' + w.mag : '';
      $('ammoMag').classList.toggle('low', w.type === 'gun' && mag <= w.mag * 0.25);
      $('weaponName').textContent = w.name;
    }
    const hint = p.reloadT > 0 ? 'RELOADING...' : w.type === 'gun' && p.mags[w.key] === 0 ? 'PRESS R TO RELOAD' : '';
    if (this.set('hint', hint)) $('reloadHint').textContent = hint;
    const sk = p.slot + '|' + p.grenades;
    if (this.set('slot', sk)) {
      this.slots.forEach((el, i) => {
        el.classList.toggle('on', i === p.slot);
        const k = p.loadout[i];
        el.classList.toggle('off', k === 'grenade' && p.grenades <= 0);
        el.querySelector('.n').textContent = k === 'grenade' ? '×' + p.grenades : '';
      });
    }
    for (const c of G.chars) {
      if (!c.card) continue;
      const k = 'c' + G.chars.indexOf(c);
      if (this.set(k, c.alive + '|' + c.health)) {
        c.card.classList.toggle('dead', !c.alive);
        c.cardHp.style.width = Math.max(0, c.health) + '%';
      }
    }
    if (this.set('score', G.score.A + '-' + G.score.B + '-' + G.round)) {
      $('scoreA').textContent = G.score.A;
      $('scoreB').textContent = G.score.B;
      $('roundLabel').textContent = 'ROUND ' + G.round;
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
    h.style.transform = 'scale(1.25)';
    this.hitT = kind === 'kill' ? 0.4 : 0.22;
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
    el.innerHTML = killer && killer !== victim
      ? `<span class="${tc(killer)}">${esc(killer.name)}</span><span class="w">${WEAPONS[wkey].short}${head ? ' <span class="hs">HS</span>' : ''}</span><span class="${tc(victim)}">${esc(victim.name)}</span>`
      : `<span class="${tc(victim)}">${esc(victim.name)}</span><span class="w">SELF</span>`;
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
    this.dnums.push({ el, p: pos.clone(), life: 0.75, ox: rand(-14, 14) });
    if (this.dnums.length > 14) { const d = this.dnums.shift(); d.el.remove(); }
  },
  frame(dt) {
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) $('banner').style.opacity = 0; }
    if (this.hitT > 0) {
      this.hitT -= dt;
      const h = $('hitmarker');
      h.style.transform = `scale(${1 + Math.max(0, this.hitT) * 1.2})`;
      if (this.hitT <= 0) h.style.opacity = 0;
    }
    if (this.elimT > 0) { this.elimT -= dt; if (this.elimT <= 0) $('elim').style.opacity = 0; }
    const dd = $('dmgdir');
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
      d.p.y += dt * 1.2;
      if (d.life <= 0) { d.el.remove(); this.dnums.splice(i, 1); continue; }
      _v.copy(d.p).project(camera);
      if (_v.z > 1) { d.el.style.opacity = 0; continue; }
      d.el.style.opacity = Math.min(1, d.life * 3);
      d.el.style.left = ((_v.x + 1) / 2) * w + d.ox + 'px';
      d.el.style.top = ((1 - _v.y) / 2) * h + 'px';
    }
  },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _v = new THREE.Vector3();

// ---------------------------------------------------------------- match setup
function clearMatch() {
  for (const c of G.chars) scene.remove(c.root);
  for (const n of G.nades) scene.remove(n.mesh);
  G.chars = []; G.bots = []; G.nades = []; G.player = null;
  debris.clear();
  fx.clear();
}

function startMatch() {
  clearMatch();
  Sound.unlock();
  world.load(G.mapId);
  const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
  const me = (Net.me && Net.me.name) || 'You';
  const player = new Character({ name: me, team: 'A', colors: PLAYER_COLORS, isPlayer: true });
  G.player = player;
  G.chars.push(player);
  const addBot = (team) => {
    const c = new Character({ name: names.pop(), team, colors: { skin: pick(SKINS), shirt: pick(SHIRTS), pants: pick(PANTS) } });
    G.chars.push(c);
    G.bots.push(new Bot(c, G.diff));
    makeTag(c, team === 'A');
  };
  for (let i = 1; i < G.mode; i++) addBot('A');
  for (let i = 0; i < G.mode; i++) addBot('B');
  for (const c of G.chars) scene.add(c.root);
  G.score = { A: 0, B: 0 };
  G.round = 0;
  G.matchOver = false;
  player.stats = { kills: 0, deaths: 0, dmg: 0, shots: 0, hits: 0, heads: 0 };
  G.state = 'match';
  $('menu').classList.add('hidden');
  $('results').classList.add('hidden');
  $('hud').classList.remove('hidden');
  hud.build();
  $('killfeed').innerHTML = '';
  nextRound();
  G.paused = !isTouch;
  if (!isTouch) requestLock();
}

function nextRound() {
  G.round++;
  debris.clear();
  fx.clear();
  for (const n of G.nades) scene.remove(n.mesh);
  G.nades = [];
  const order = { A: 0, B: 0 };
  for (const c of G.chars) {
    const list = world.spawns[c.team];
    c.resetForRound(list[order[c.team]++ % list.length]);
    if (c.tag) { c.tag.sp.visible = true; c.tag.hp = -1; drawTag(c); }
  }
  for (const b of G.bots) b.reset();
  const p = G.player;
  vm.setWeapon(p.weaponKey);
  G.recoilP = G.recoilY = 0; G.bloom = 0; G.stepOff = 0; G.eyeOff = p.eyeY; G.killer = null;
  G.phase = 'countdown'; G.phaseT = 3; G.lastCount = -1; G.roundTime = 0; G.frozen = true;
  hud.banner('ROUND ' + G.round, G.score.A === 4 && G.score.B === 4 ? 'MATCH POINT — BOTH TEAMS' : G.score.A === 4 || G.score.B === 4 ? 'MATCH POINT' : 'GET READY', '#fff', 1.2);
}

function endRound(winner) {
  if (G.phase !== 'fight') return;
  G.phase = 'roundEnd';
  G.phaseT = 3.2;
  if (winner) G.score[winner]++;
  const won = winner === 'A';
  if (G.score.A >= 5 || G.score.B >= 5) {
    G.matchOver = true;
    G.phaseT = 3;
    hud.banner(G.score.A >= 5 ? 'VICTORY' : 'DEFEAT', `${G.score.A} - ${G.score.B}`, G.score.A >= 5 ? '#ffd23f' : '#ff5a5a', 3);
    Sound.play(G.score.A >= 5 ? 'win' : 'lose', 0.9);
  } else if (!winner) {
    hud.banner('DRAW', 'NOBODY SCORES', '#fff', 2.5);
  } else {
    hud.banner(won ? 'ROUND WON' : 'ROUND LOST', `${G.score.A} - ${G.score.B}`, won ? '#5fb2ff' : '#ff5a5a', 2.6);
    Sound.play(won ? 'win' : 'lose', 0.6);
  }
}

function checkRoundEnd() {
  if (G.phase !== 'fight') return;
  const aA = G.chars.some((c) => c.team === 'A' && c.alive);
  const aB = G.chars.some((c) => c.team === 'B' && c.alive);
  if (!aA && !aB) endRound(null);
  else if (!aB) endRound('A');
  else if (!aA) endRound('B');
}

async function finishMatch() {
  G.state = 'results';
  if (document.pointerLockElement) document.exitPointerLock();
  const p = G.player, won = G.score.A >= 5;
  $('resTitle').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('resTitle').className = 'title ' + (won ? 'win' : 'lose');
  $('resScore').innerHTML = `<span class="a">${G.score.A}</span> - <span class="b">${G.score.B}</span>`;
  const acc = p.stats.shots ? Math.round((p.stats.hits / p.stats.shots) * 100) : 0;
  $('resStats').innerHTML = [
    ['Eliminations', p.stats.kills], ['Deaths', p.stats.deaths], ['Damage', Math.round(p.stats.dmg)],
    ['Accuracy', acc + '%'], ['Headshots', p.stats.heads], ['Mode', `${G.mode}v${G.mode} · ${G.diff}`],
  ].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
  $('hud').classList.add('hidden');
  $('results').classList.remove('hidden');
  $('resSave').textContent = 'Saving to leaderboard...';
  const r = await Net.submit(`${G.mode}v${G.mode}`, won, p.stats.kills, p.stats.deaths);
  if (r && r.ok) $('resSave').textContent = `Saved! Total wins: ${r.wins} · Win streak: ${r.streak}`;
  else if (r && r.error === 'slow') $('resSave').textContent = 'Match too short to count.';
  else $('resSave').textContent = 'Could not save (offline).';
}

function toMenu() {
  if (document.pointerLockElement) document.exitPointerLock();
  clearMatch();
  G.state = 'menu';
  G.paused = false;
  $('hud').classList.add('hidden');
  $('results').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('clickPrompt').classList.add('hidden');
  $('menu').classList.remove('hidden');
  world.load(G.mapId);
  loadBoard(boardTab);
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

function soundAt(name, pos, base = 1) {
  const p = G.player;
  if (!p) return;
  const lp = camera.position;
  const dx = pos.x - lp.x, dz = pos.z - lp.z, dist = Math.hypot(dx, dz, pos.y - lp.y);
  const vol = base / (1 + dist * 0.09);
  const rx = Math.cos(camera.rotation.y), rz = -Math.sin(camera.rotation.y);
  const pan = dist > 0.5 ? ((dx * rx + dz * rz) / dist) * 0.8 : 0;
  Sound.play(name, vol, pan);
}

function currentSpread(c, w) {
  const hs = Math.hypot(c.vel.x, c.vel.z);
  let s = (c.ads ? w.adsSpread : w.spread) + w.moveSpread * Math.min(1, hs / 7) * (c.ads ? 0.5 : 1);
  if (!c.onGround) s += 0.035;
  if (c.slideT > 0) s += 0.01;
  s *= 1 - c.crouch * 0.25;
  if (c.isPlayer) s += G.bloom;
  return s;
}

function tryFire(c, pressed) {
  const w = c.weapon, key = w.key;
  if (c.cool > 0 || c.switchT > 0) return;
  if (w.type === 'gun') {
    if (c.reloadT > 0) return;
    if (!w.auto && !pressed) return;
    if (c.mags[key] <= 0) {
      if (pressed && c.isPlayer) Sound.play('empty', 0.6);
      startReload(c);
      return;
    }
    c.mags[key]--;
    c.cool = w.rate;
    c.kick = w.key === 'pistol' ? 0.25 : 0.12;
    c.stats.shots++;
    if (c.isPlayer) aimBasis(c, G.recoilP, G.recoilY); else aimBasis(c);
    const spread = currentSpread(c, w);
    const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(Math.random());
    _d.copy(_f).addScaledVector(_r, Math.cos(a) * r).addScaledVector(_u, Math.sin(a) * r).normalize();
    _o.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z);
    if (c.isPlayer) {
      const ads = vm.adsAmt;
      _mz.copy(camera.position).addScaledVector(_f, 0.9).addScaledVector(_r, 0.2 * (1 - ads)).addScaledVector(_u, -0.17 * (1 - ads) - 0.05 * ads);
      vm.fire('gun');
      Sound.play(key, 0.75);
      fx.flashLight(_mz, 22, 0.05);
      const rec = w.recoil * (c.ads ? 0.65 : 1) * (c.crouch > 0.5 ? 0.8 : 1);
      c.pitch = clamp(c.pitch + rec * 0.45, -1.5, 1.5);
      G.recoilP += rec * 0.55;
      G.recoilY += rand(-0.35, 0.35) * rec;
      G.bloom = Math.min(0.03, G.bloom + (key === 'rifle' ? 0.0035 : 0.006));
      G.shake = Math.max(G.shake, key === 'pistol' ? 0.006 : 0.004);
    } else {
      c.muzzleWorld(_mz);
      fx.muzzle(_mz, key === 'pistol' ? 0.45 : 0.6);
      soundAt(key, _mz, 0.9);
    }
    fireHitscan(c, _o, _d, w, _mz);
    if (c.mags[key] === 0) c.pendingReload = 0.2;
  } else if (w.type === 'melee') {
    if (!pressed && !c.isPlayer) return;
    c.cool = w.rate;
    c.attackT = 0.32;
    c.meleeT = 0.1;
    if (c.isPlayer) { vm.fire('melee'); Sound.play('knife', 0.6); } else soundAt('knife', c.pos, 0.6);
  } else if (w.type === 'throw') {
    if (c.grenades <= 0 || !pressed) return;
    c.grenades--;
    c.cool = w.rate;
    c.attackT = 0.3;
    aimBasis(c);
    const mesh = makeWeaponMesh('grenade');
    mesh.castShadow = true;
    mesh.scale.setScalar(1.6);
    const pos = new THREE.Vector3(c.pos.x, c.pos.y + c.eyeY - 0.1, c.pos.z).addScaledVector(_f, 0.5).addScaledVector(_r, 0.15);
    const vel = _f.clone().multiplyScalar(18).addScaledVector(UP, 2).addScaledVector(c.vel, 0.35);
    mesh.position.copy(pos);
    scene.add(mesh);
    G.nades.push({ owner: c, pos, vel, fuse: w.fuse, mesh, spin: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)) });
    if (c.isPlayer) { vm.fire('throw'); Sound.play('throw', 0.6); } else soundAt('throw', c.pos, 0.6);
    if (c.grenades <= 0 || c.afterThrowSlot) { c.afterThrow = 0.35; c.afterThrowSlot = false; }
  }
}

function fireHitscan(shooter, o, d, w, muzzle) {
  const wall = world.raycast(o, d, w.range);
  let maxT = wall ? wall.t : w.range, hit = null, head = false;
  for (const t of G.chars) {
    if (!t.alive || t.team === shooter.team) continue;
    let tt = rayBox(o, d, t.headBox(), maxT);
    if (tt !== null && tt < maxT) { maxT = tt; hit = t; head = true; }
    tt = rayBox(o, d, t.bodyBox(), maxT);
    if (tt !== null && tt < maxT) { maxT = tt; hit = t; head = false; }
  }
  _e.copy(o).addScaledVector(d, maxT);
  fx.tracer(muzzle, _e, shooter.team === 'A' ? 0xffe7a0 : 0xffb0a0);
  if (hit) {
    const [f0, f1, f2] = w.falloff;
    const fall = maxT <= f0 ? 1 : maxT >= f1 ? f2 : 1 + (f2 - 1) * ((maxT - f0) / (f1 - f0));
    const dmg = w.dmg * (head ? w.head : 1) * fall;
    shooter.stats.hits++;
    if (head) shooter.stats.heads++;
    fx.hitPuff(_e, head);
    applyDamage(hit, dmg, shooter, w.key, head, d, _e);
  } else if (wall) {
    fx.impact(_e, { x: wall.nx, y: wall.ny, z: wall.nz });
    if (shooter.isPlayer || _e.distanceTo(camera.position) < 8) soundAt('impact', _e, 0.5);
  }
}

function meleeHit(c) {
  if (!c.alive) return;
  aimBasis(c);
  let best = null, bd = 99;
  for (const t of G.chars) {
    if (!t.alive || t.team === c.team) continue;
    const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, dy = (t.pos.y + 1) - (c.pos.y + 1), dist = Math.hypot(dx, dz);
    if (dist > WEAPONS.knife.range || Math.abs(dy) > 1.8) continue;
    const dot = (dx * _f.x + dz * _f.z) / (dist * Math.hypot(_f.x, _f.z) || 1);
    if (dist > 1.0 && dot < 0.55) continue;
    _o.set(c.pos.x, c.pos.y + 1.4, c.pos.z);
    _e.set(t.pos.x, t.pos.y + 1.2, t.pos.z);
    if (!world.clear(_o, _e)) continue;
    if (dist < bd) { bd = dist; best = t; }
  }
  if (best) {
    _d.set(best.pos.x - c.pos.x, 0, best.pos.z - c.pos.z).normalize();
    // back stab: much more damage
    const fwdT = Math.hypot(Math.sin(best.yaw), Math.cos(best.yaw));
    const behind = (-Math.sin(best.yaw) * _d.x - Math.cos(best.yaw) * _d.z) / fwdT > 0.5;
    _e.set(best.pos.x, best.pos.y + 1.3, best.pos.z);
    c.stats.hits++;
    fx.hitPuff(_e, false);
    soundAt('stab', _e, 1);
    applyDamage(best, WEAPONS.knife.dmg * (behind ? 2 : 1), c, 'knife', false, _d, _e);
  }
}

function applyDamage(t, amount, attacker, wkey, head, dir, at) {
  if (!t.alive || G.phase !== 'fight') return;
  amount = Math.max(1, Math.round(amount));
  const real = Math.min(amount, t.health);
  t.health -= amount;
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
    if (t.health > 0) { hud.hit(head ? 'head' : ''); Sound.play(head ? 'head' : 'hit', 0.8); }
  }
  if (t.tag) drawTag(t);
  if (t.health <= 0) kill(t, attacker, wkey, head, dir);
}

function kill(t, attacker, wkey, head, dir) {
  t.alive = false;
  t.health = 0;
  t.stats.deaths++;
  if (attacker && attacker !== t) attacker.stats.kills++;
  debris.burst(t, dir || _d.set(0, 0, 0));
  t.root.visible = false;
  hud.feed(attacker, t, wkey, head);
  if (attacker && attacker.isPlayer && attacker !== t) {
    Sound.play('kill', 0.8);
    hud.hit('kill');
    hud.elim(t.name);
  }
  if (t.isPlayer) {
    G.deathPos.copy(camera.position);
    G.killer = attacker && attacker !== t ? attacker : null;
    G.deathYaw = camera.rotation.y; G.deathPitch = camera.rotation.x;
  }
  soundAt('land', t.pos, 0.8);
  checkRoundEnd();
}

function startReload(c) {
  const w = c.weapon;
  if (w.type !== 'gun' || c.reloadT > 0 || c.mags[w.key] >= w.mag || c.switchT > 0) return;
  c.reloadT = w.reload;
  c.pendingReload = 0;
  if (c.isPlayer) Sound.play('reload', 0.5); else soundAt('reload', c.pos, 0.4);
}

function selectSlot(c, i) {
  if (!c || !c.alive || i < 0 || i >= c.loadout.length || i === c.slot) return;
  if (c.loadout[i] === 'grenade' && c.grenades <= 0) return;
  c.prevSlot = c.slot;
  c.slot = i;
  c.reloadT = 0;
  c.cool = 0;
  c.attackT = 0;
  c.meleeT = -1;
  c.pendingReload = 0;
  c.switchT = c.weapon.draw;
  c.showWeapon();
  if (c.isPlayer) { vm.setWeapon(c.weaponKey); Sound.play('equip', 0.5); }
}

// ---------------------------------------------------------------- grenades
function nadeHit(p) {
  for (const b of world.boxes) {
    if (p.x + 0.09 > b.minX && p.x - 0.09 < b.maxX && p.y + 0.09 > b.minY && p.y - 0.09 < b.maxY && p.z + 0.09 > b.minZ && p.z - 0.09 < b.maxZ) return true;
  }
  return false;
}
function updateNades(dt) {
  for (let i = G.nades.length - 1; i >= 0; i--) {
    const n = G.nades[i];
    n.vel.y -= 18 * dt;
    let bounced = 0;
    for (const ax of ['x', 'z', 'y']) {
      n.pos[ax] += n.vel[ax] * dt;
      if (nadeHit(n.pos)) {
        n.pos[ax] -= n.vel[ax] * dt;
        bounced = Math.max(bounced, Math.abs(n.vel[ax]));
        n.vel[ax] *= -0.42;
        if (ax === 'y') { n.vel.x *= 0.72; n.vel.z *= 0.72; n.spin.multiplyScalar(0.6); }
      }
    }
    if (bounced > 2.5) soundAt('bounce', n.pos, 0.6);
    n.mesh.position.copy(n.pos);
    n.mesh.rotation.x += n.spin.x * dt; n.mesh.rotation.y += n.spin.y * dt; n.mesh.rotation.z += n.spin.z * dt;
    n.fuse -= dt;
    if (n.fuse <= 0) { explode(n); scene.remove(n.mesh); G.nades.splice(i, 1); }
  }
}
function explode(n) {
  const R = WEAPONS.grenade.radius;
  fx.explosion(n.pos, R);
  soundAt('explode', n.pos, 1.6);
  const cd = camera.position.distanceTo(n.pos);
  G.shake = Math.max(G.shake, clamp(0.06 - cd * 0.003, 0, 0.06));
  _o.copy(n.pos).y += 0.25;
  for (const c of G.chars) {
    if (!c.alive) continue;
    if (c.team === n.owner.team && c !== n.owner) continue;
    _e.set(c.pos.x, c.pos.y + 1.2, c.pos.z);
    const d = _e.distanceTo(n.pos);
    if (d > R) continue;
    if (!world.clear(_o, _e)) {
      _e.y = c.pos.y + 1.9;
      if (!world.clear(_o, _e)) continue;
    }
    const k = Math.pow(1 - d / R, 0.7);
    const dmg = WEAPONS.grenade.dmg * k * (c === n.owner ? 0.5 : 1);
    _d.set(c.pos.x - n.pos.x, 0, c.pos.z - n.pos.z);
    if (_d.lengthSq() < 1e-4) _d.set(0, 0, 1);
    _d.normalize();
    c.vel.addScaledVector(_d, 9 * k);
    c.vel.y += 5 * k;
    c.onGround = false;
    if (dmg >= 1) applyDamage(c, dmg, n.owner, 'grenade', false, _d, _e);
  }
}

// ---------------------------------------------------------------- characters
G.nearestEnemy = (c, current) => {
  let best = null, bd = Infinity;
  for (const t of G.chars) {
    if (!t.alive || t.team === c.team) continue;
    let d = t.pos.distanceTo(c.pos);
    if (t === current) d *= 0.75;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
};
G.canSee = (c, t) => {
  _o.set(c.pos.x, c.pos.y + c.eyeY, c.pos.z);
  _e.set(t.pos.x, t.pos.y + 1.8 - t.crouch * 0.5, t.pos.z);
  if (world.clear(_o, _e)) return true;
  _e.y = t.pos.y + 1.0;
  return world.clear(_o, _e);
};

const IDLE = { mx: 0, mz: 0, jump: false, sprint: false, crouch: false, slidePress: false, fire: false, firePressed: false, reload: false, slot: -1, ads: false };

function controlCharacter(c, inp, dt) {
  c.cool = Math.max(0, c.cool - dt);
  if (c.switchT > 0) c.switchT = Math.max(0, c.switchT - dt);
  if (c.attackT > 0) c.attackT = Math.max(0, c.attackT - dt);
  if (c.reloadT > 0) {
    c.reloadT -= dt;
    if (c.reloadT <= 0) { c.reloadT = 0; c.mags[c.weaponKey] = c.weapon.mag; }
  }
  if (c.pendingReload > 0) { c.pendingReload -= dt; if (c.pendingReload <= 0 && c.isPlayer) startReload(c); }
  if (c.meleeT >= 0) { c.meleeT -= dt; if (c.meleeT < 0) meleeHit(c); }
  if (c.afterThrow > 0) { c.afterThrow -= dt; if (c.afterThrow <= 0) selectSlot(c, c.prevSlot === 3 ? 0 : c.prevSlot); }
  if (!c.alive) return;
  if (G.frozen) inp = inp.ads ? { ...IDLE, ads: true } : IDLE;
  if (inp.slot >= 0) selectSlot(c, inp.slot);
  if (inp.reload) startReload(c);

  const hs = Math.hypot(c.vel.x, c.vel.z);
  if (inp.slidePress && c.onGround && hs > 7.2 && c.slideT <= 0) {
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
  c.ads = !!inp.ads && w.type === 'gun' && c.reloadT <= 0 && c.switchT <= 0;
  c.sprinting = !!inp.sprint && !c.ads && c.crouch < 0.4 && !(inp.fire && w.type === 'gun');
  const speed = 7 * w.speed * (c.sprinting ? 1.32 : 1) * (c.ads ? 0.7 : 1) * (1 - c.crouch * 0.45);
  if (c.slideT > 0) {
    const fr = Math.max(0, 1 - 1.15 * dt);
    c.vel.x *= fr; c.vel.z *= fr;
  } else {
    const accel = c.onGround ? 80 : 22;
    const tx = inp.mx * speed - c.vel.x, tz = inp.mz * speed - c.vel.z;
    const l = Math.hypot(tx, tz), m = accel * dt;
    if (l > m) { c.vel.x += (tx / l) * m; c.vel.z += (tz / l) * m; } else { c.vel.x += tx; c.vel.z += tz; }
  }
  if (inp.jump && c.onGround) {
    c.vel.y = 8.4;
    c.onGround = false;
    if (c.slideT > 0) c.slideT = 0;
    if (c.isPlayer) Sound.play('jump', 0.4);
  }
  c.curHeight = c.slideT > 0 ? 1.2 : HEIGHT - c.crouch * 0.55;
  const vy = c.vel.y, wasG = c.onGround;
  c.stepped = 0;
  moveBody(c, world, dt);
  if (c.isPlayer && c.stepped) G.stepOff -= c.stepped;
  if (!wasG && c.onGround && vy < -5) {
    if (c.isPlayer) { Sound.play('land', Math.min(0.7, -vy / 20)); vm.landed(-vy); } else soundAt('land', c.pos, 0.3);
  }
  if (c.pos.y < -20) { c.pos.set(0, 3, 0); c.vel.set(0, 0, 0); }
  if (inp.fire) tryFire(c, inp.firePressed);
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
  const sens = 0.0022 * Settings.sens * (p.ads ? 0.75 : 1) * (camera.fov / Settings.fov);
  const dx = input.dx, dy = input.dy;
  input.dx = input.dy = 0;
  G.lookDX = dx; G.lookDY = dy;
  if (p.alive) {
    p.yaw -= dx * sens;
    p.pitch = clamp(p.pitch - dy * sens, -1.5, 1.5);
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
      if (p.loadout[n] !== 'grenade' || p.grenades > 0) break;
    }
    slot = n;
    input.wheel = 0;
  }
  if (pr.has('KeyQ')) slot = p.prevSlot;
  let quickNade = pr.has('KeyG') && p.grenades > 0 && p.weaponKey !== 'grenade';
  if (quickNade) { slot = 3; G.quickNade = true; }
  const touchSprint = isTouch && Math.hypot(touch.mx, touch.my) > 0.92 && touch.my > 0.5;
  const inp = {
    mx: -sy * f + cy * s, mz: -cy * f - sy * s,
    jump: !!k.Space || touch.jump,
    sprint: (!!(k.ShiftLeft || k.ShiftRight) || touchSprint) && f > 0.3,
    crouch: !!k.KeyC || touch.crouch,
    slidePress: pr.has('KeyC') || touch.slidePress,
    fire: input.fire || touch.fire || input.firePressed || touch.firePressed,
    firePressed: input.firePressed || touch.firePressed,
    reload: pr.has('KeyR') || touch.reload,
    ads: input.ads || touch.ads,
    slot,
  };
  if (G.quickNade && p.weaponKey === 'grenade' && p.switchT <= 0 && p.cool <= 0) {
    inp.fire = inp.firePressed = true;
    G.quickNade = false;
    p.afterThrowSlot = true;
  }
  input.firePressed = false;
  touch.firePressed = false; touch.slidePress = false; touch.reload = false;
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
    if (G.phaseT <= 0) { G.phase = 'fight'; G.frozen = false; G.roundTime = 0; hud.banner('FIGHT!', '', '#ffd23f', 0.8); Sound.play('go', 0.5); }
  } else if (G.phase === 'fight') {
    if (G.roundTime > 120) {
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

  const pin = playerInput();
  // physics with sub steps for stability
  const steps = dt > 1 / 50 ? 2 : 1, h = dt / steps;
  const botInputs = G.bots.map((b) => b.think(dt, G));
  for (let s = 0; s < steps; s++) {
    controlCharacter(p, s === 0 ? pin : { ...pin, firePressed: false, slidePress: false, reload: false, slot: -1, jump: pin.jump }, h);
    G.bots.forEach((b, i) => {
      const bi = botInputs[i];
      controlCharacter(b.c, s === 0 ? bi : { ...bi, firePressed: false, slidePress: false, reload: false, slot: -1 }, h);
    });
    separate();
  }
  updateNades(dt);
  for (const c of G.chars) {
    if (c.alive) c.animate(dt);
    // footsteps
    if (c.alive && c.onGround && c.moveAmt > 0.35) {
      const st = Math.floor(c.walkPhase / Math.PI);
      if (st !== c.lastStep) {
        c.lastStep = st;
        if (c.isPlayer) Sound.play('step', c.sprinting ? 0.45 : 0.3);
        else soundAt('step', c.pos, 0.7);
      }
    }
  }
  debris.update(dt);
  fx.update(dt);
  G.bloom = Math.max(0, G.bloom - dt * 0.06);
  updateCamera(dt);
  hud.update();
}

function updateCamera(dt) {
  const p = G.player;
  G.shake = Math.max(0, G.shake - dt * 0.08);
  const sx = (Math.random() - 0.5) * G.shake * 2, sy = (Math.random() - 0.5) * G.shake * 2;
  G.recoilP = damp(G.recoilP, 0, 9, dt);
  G.recoilY = damp(G.recoilY, 0, 9, dt);
  const w = p.weapon;
  if (p.alive) {
    G.eyeOff = damp(G.eyeOff, p.eyeY, 16, dt);
    G.stepOff = damp(G.stepOff, 0, 14, dt);
    camera.position.set(p.pos.x, p.pos.y + G.eyeOff + G.stepOff, p.pos.z);
    const tilt = p.slideT > 0 ? 0.06 : 0;
    G.roll = damp(G.roll || 0, tilt, 10, dt);
    camera.rotation.set(p.pitch + G.recoilP + sx, p.yaw + G.recoilY + sy, G.roll);
    const adsK = p.ads ? w.adsFov || 1 : 1;
    const target = Settings.fov * adsK * (p.sprinting ? 1.07 : 1) * (p.slideT > 0 ? 1.1 : 1);
    const nf = damp(camera.fov, target, 14, dt);
    if (Math.abs(nf - camera.fov) > 0.01) { camera.fov = nf; camera.updateProjectionMatrix(); }
  } else {
    const mate = G.chars.find((c) => c.team === 'A' && c.alive && !c.isPlayer);
    if (mate && G.phase === 'fight') {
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
    if (Math.abs(camera.fov - Settings.fov) > 0.01) { camera.fov = Settings.fov; camera.updateProjectionMatrix(); }
  }
  if (hud.set('dead', p.alive)) $('hud').classList.toggle('dead', !p.alive);
  // crosshair
  const ch = $('crosshair');
  const showCh = p.alive && !(p.ads && vm.adsAmt > 0.6 && w.type === 'gun') && G.phase !== 'roundEnd';
  ch.style.opacity = showCh ? 1 : 0;
  if (showCh) {
    const spread = w.type === 'gun' ? currentSpread(p, w) : 0.012;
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
  const R = world.def ? Math.max(world.def.W, world.def.D) * 0.55 : 30;
  camera.position.set(Math.sin(G.menuAngle) * R, 13, Math.cos(G.menuAngle) * R);
  camera.lookAt(0, 0, 0);
  if (Math.abs(camera.fov - 60) > 0.01) { camera.fov = 60; camera.updateProjectionMatrix(); }
  fx.update(dt);
}

// ---------------------------------------------------------------- main loop
let last = performance.now(), fpsN = 0, fpsT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (G.state === 'match' && !G.paused) updateMatch(dt);
  else if (G.state === 'menu') updateMenu(dt);
  hud.frame(G.state === 'match' && !G.paused ? dt : 0);
  renderer.clear();
  renderer.render(scene, camera);
  if (G.state === 'match' && G.player && G.player.alive) {
    const p = G.player;
    vm.update(G.paused ? 0 : dt, {
      moveAmt: p.moveAmt, phase: p.walkPhase, ads: p.ads, sprint: p.sprinting && p.moveAmt > 0.3, dx: G.lookDX || 0, dy: G.lookDY || 0,
      reloadP: p.reloadT > 0 ? 1 - p.reloadT / p.weapon.reload : -1, switchP: p.switchT > 0 ? p.switchT / p.weapon.draw : 0,
      slide: p.slideT > 0 ? 1 : 0, noGrenade: p.grenades <= 0,
    });
    renderer.clearDepth();
    vm.render(renderer);
  }
  if (Settings.showFps) {
    fpsN++; fpsT += dt;
    if (fpsT >= 0.5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; }
  }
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
  if (!r.rows.length) list.innerHTML = '<div class="muted">No one here yet. Win a match to be first!</div>';
  else {
    list.innerHTML = r.rows.map((x) => `<div class="lb-row r${x.rank}${Net.me && x.id === Net.me.id ? ' me' : ''}"><span class="rk">${x.rank}</span><span class="nm">${esc(x.name)}${x.verified ? ' ✔' : ''}</span><span class="v">${x.value}</span></div>`).join('');
  }
  const label = { wins: 'wins', kills: 'eliminations', streak: 'best streak' }[tab];
  $('boardMe').textContent = r.me ? `You: #${r.me.rank} · ${r.me.value} ${label}` : `You are not ranked yet · ${r.total} players`;
}

function initMenu() {
  const maps = $('mapSeg');
  for (const [id, m] of Object.entries(MAPS)) {
    const b = document.createElement('button');
    b.className = 'map-card' + (id === G.mapId ? ' on' : '');
    b.innerHTML = `<div class="pv" style="background:${m.preview}"></div><div class="nm">${m.name}</div>`;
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
  seg('diffSeg', (v) => (G.diff = v));
  document.querySelectorAll('#boardTabs button').forEach((b) => (b.onclick = () => loadBoard(b.dataset.t)));
  $('playBtn').onclick = () => startMatch();
  $('againBtn').onclick = () => startMatch();
  $('menuBtn').onclick = () => toMenu();
  $('resumeBtn').onclick = () => { if (isTouch) setPaused(false); else { $('pause').classList.add('hidden'); requestLock(); } };
  $('leaveBtn').onclick = () => toMenu();
  const openSettings = () => { syncSettings(); $('settings').classList.remove('hidden'); };
  $('settingsBtn').onclick = openSettings;
  $('pauseSettingsBtn').onclick = openSettings;
  $('settingsClose').onclick = () => { $('settings').classList.add('hidden'); };
  $('controlsBtn').onclick = () => $('controls').classList.remove('hidden');
  $('controlsClose').onclick = () => $('controls').classList.add('hidden');
  // settings
  const bind = (id, key, fmt, apply) => {
    const el = $(id);
    el.oninput = () => { Settings[key] = +el.value; $(id + 'V').textContent = fmt(+el.value); saveSettings(); if (apply) apply(); };
  };
  bind('sens', 'sens', (v) => v.toFixed(2));
  bind('fov', 'fov', (v) => v + '°');
  bind('vol', 'vol', (v) => v + '%', () => Sound.setVolume(Settings.vol / 100));
  $('showFps').onchange = (e) => { Settings.showFps = e.target.checked; $('fps').textContent = ''; saveSettings(); };
  $('qualSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { Settings.quality = b.dataset.v; saveSettings(); syncSettings(); applyQuality(); };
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
  $('vol').value = Settings.vol; $('volV').textContent = Settings.vol + '%';
  $('showFps').checked = Settings.showFps;
  $('qualSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === Settings.quality));
}

// ---------------------------------------------------------------- boot
initMenu();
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
});
window.__G = G;
