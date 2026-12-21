// Crown Cards: an original color-and-number card game on a 3D table, for AD GAMES.
// Same player and keys as Rift Rush (localStorage 'rv_identity').
const LB = { url: 'https://qcwrkqcoehmpftdwwkwj.supabase.co', key: 'sb_publishable_S1aFNRGCgsl8yxPbBEGd6g_g6iJyaj9' };
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

// ---------- account + keys ----------
let me = null;
try { me = JSON.parse(localStorage.getItem('rv_identity') || localStorage.getItem('pr2_me') || 'null'); } catch {}
if (!(me && me.id && me.token)) me = null;
async function rpc(fn, args) {
  const r = await fetch(LB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: LB.key }, body: JSON.stringify(args || {}) });
  return r.json();
}
async function account() {
  try {
    if (!me) { const r = await rpc('pr_join'); if (r && r.id && r.token) { me = { id: r.id, token: r.token, name: r.name }; localStorage.setItem('rv_identity', JSON.stringify(me)); } }
    if (me) { const k = await rpc('hub_keys', { p_id: me.id, p_token: me.token }); if (k && k.ok) $('keys').textContent = k.coins.toLocaleString(); }
  } catch {}
}
account();

// ---------- sound ----------
let ac = null;
function snd(kind = 'snap') {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime, len = kind === 'slide' ? 0.16 : 0.06;
    const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, kind === 'slide' ? 1.5 : 4);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = kind === 'slide' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'slide' ? 2400 : 1800;
    g.gain.setValueAtTime(kind === 'slide' ? 0.25 : 0.5, t);
    s.connect(f).connect(g).connect(ac.destination); s.start(t);
  } catch {}
}
function chime(win) {
  try {
    ac = ac || new AudioContext();
    (win ? [523, 659, 784, 1047] : [392, 330, 262]).forEach((fq, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.13;
      o.type = 'triangle'; o.frequency.value = fq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.5);
    });
  } catch {}
}

// ---------- cards ----------
const COLORS = ['r', 'y', 'g', 'b'];
const CNAME = { r: 'RED', y: 'GOLD', g: 'GREEN', b: 'BLUE' };
const CHEX = { r: '#ff4d57', y: '#ffc23d', g: '#2fd07a', b: '#4b8dff' };
const SKIP = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13"/><path d="M11 29 29 11"/></svg>';
const REV = '<svg viewBox="0 0 40 40"><path d="M9 15h21l-6-6M31 25H10l6 6"/></svg>';
const label = (v) => (v === 's' ? SKIP : v === 'r' ? REV : v === 'd' ? '+2' : v === 'f' ? '+4' : v === 'w' ? '' : v);
const small = (v) => (v === 'w' ? '♛' : v === 'f' ? '+4' : label(v));
function makeDeck() {
  const d = []; let id = 0;
  for (const c of COLORS) {
    d.push({ id: id++, c, v: '0' });
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 's', 'r', 'd']) { d.push({ id: id++, c, v }); d.push({ id: id++, c, v }); }
  }
  for (let i = 0; i < 4; i++) { d.push({ id: id++, c: 'w', v: 'w' }); d.push({ id: id++, c: 'w', v: 'f' }); }
  return shuffle(d);
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

const table = $('table');
const T = (p) => `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateZ(${p.rz}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg)`;
const DECK = { x: -85, y: 0, z: 16, rz: 0, rx: 0, ry: 180 };
function makeEl(c) {
  const el = document.createElement('div');
  el.className = 'card';
  const u = c.v === '6' || c.v === '9' ? ' style="text-decoration:underline;text-underline-offset:5px"' : '';
  el.innerHTML = `<div class="in"><div class="face front c-${c.c}"><div class="body"><span class="ix tl">${small(c.v)}</span><div class="gem"></div><div class="big"${u}>${label(c.v)}</div><span class="ix br">${small(c.v)}</span></div></div><div class="face bk"></div></div>`;
  c.p = { ...DECK }; el.style.transform = T(c.p);
  el.addEventListener('click', () => clickCard(c));
  table.appendChild(el); c.el = el;
}
function move(c, p, dur = 420, lift = 70) {
  const a = c.p, mid = { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2, z: Math.max(a.z, p.z) + lift, rz: (a.rz + p.rz) / 2, rx: (a.rx + p.rx) / 2, ry: (a.ry + p.ry) / 2 };
  c.p = p; c.el.getAnimations().forEach((x) => x.cancel());
  c.el.style.transform = T(p);
  if (dur <= 0) return Promise.resolve();
  return c.el.animate([{ transform: T(a) }, { transform: T(mid) }, { transform: T(p) }], { duration: dur, easing: 'cubic-bezier(.35,.1,.25,1)' }).finished.catch(() => {});
}

// ---------- seats + layout ----------
const NAMES = ['Maverick', 'Nova', 'Rook', 'Juno', 'Atlas', 'Kira', 'Blaze', 'Echo', 'Sable', 'Orion'];
const PLATE = { 1: [-430, -170], 2: [0, -330], 3: [430, -170] };
let S = null; // game state
let GEN = 0;
let opts = { n: 4, diff: 'normal' };

function handPos(seat, i, n) {
  if (seat === 0) {
    const sp = Math.min(64, 720 / Math.max(n, 1)), off = (i - (n - 1) / 2) * sp;
    return { x: off, y: 232 + (off * off) / 5000 + i * 3, z: 72 + i * 2, rz: off * 0.018, rx: -40, ry: 0 };
  }
  const sp = Math.min(20, 250 / Math.max(n, 1)), off = (i - (n - 1) / 2) * sp, z = 1 + i * 0.35;
  if (seat === 1) return { x: -405, y: off, z, rz: 90, rx: 0, ry: 180 };
  if (seat === 2) return { x: -off, y: -232, z, rz: 180, rx: 0, ry: 180 };
  return { x: 405, y: -off, z, rz: -90, rx: 0, ry: 180 };
}
const ORDER = { r: 0, y: 1, g: 2, b: 3, w: 4 };
const VAL = (v) => ('0123456789srdwf').indexOf(v);
function layout(seat, dur = 380) {
  const h = S.hands[seat];
  if (seat === 0) h.sort((a, b) => ORDER[a.c] - ORDER[b.c] || VAL(a.v) - VAL(b.v));
  h.forEach((c, i) => { const p = handPos(seat, i, h.length); if (T(p) !== T(c.p)) move(c, p, dur, seat === 0 ? 20 : 30); });
  const pl = S.plates[seat]; if (pl) pl.querySelector('small').textContent = h.length + (h.length === 1 ? ' CARD' : ' CARDS');
}
function makePlates() {
  $('plates').innerHTML = '';
  S.plates = {};
  for (const s of S.seats) {
    if (s === 0) continue;
    const d = document.createElement('div'); d.className = 'plate';
    const [x, y] = PLATE[s]; d.style.transform = `translate3d(${x}px,${y}px,40px)`;
    d.innerHTML = `<div class="pl"><div class="av">${S.names[s][0]}</div><div><b>${S.names[s].toUpperCase()}</b><small>0 CARDS</small></div><div class="bub"></div></div>`;
    $('plates').appendChild(d); S.plates[s] = d;
  }
}
async function say(seat, text, ms = 1100) {
  if (seat === 0) { msg(text); return; }
  const b = S.plates[seat] && S.plates[seat].querySelector('.bub'); if (!b) return;
  b.textContent = text; b.classList.add('show'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), ms);
}
let msgT = 0;
function msg(t, ms = 0) { $('msg').textContent = t; clearTimeout(msgT); if (ms) msgT = setTimeout(() => ($('msg').textContent = ''), ms); }
function setActive(seat) { for (const s in S.plates) S.plates[s].classList.toggle('on', +s === seat); }
function setColor(c) { S.color = c; $('ring').style.setProperty('--col', CHEX[c]); }
function setDir() { $('ring').classList.toggle('ccw', S.dir < 0); }

// ---------- deck actions ----------
const top = () => S.pile[S.pile.length - 1];
function reshuffle() {
  const t = S.pile.pop();
  for (const c of S.pile) { if (c.el) c.el.remove(); c.el = null; }
  S.deck = shuffle(S.pile); S.pile = [t];
  snd('slide');
}
async function draw(seat, k) {
  const got = [];
  for (let i = 0; i < k; i++) {
    if (!S.deck.length) reshuffle();
    if (!S.deck.length) break;
    const c = S.deck.pop(); makeEl(c); S.hands[seat].push(c); got.push(c);
    snd('slide');
    if (seat === 0) c.el.classList.add('mine');
    layout(seat, 420);
    await sleep(140);
  }
  $('deck').querySelector('.stack').style.opacity = S.deck.length ? 1 : 0.2;
  await sleep(260);
  return got;
}
function toPile(c, dur = 480) {
  const k = S.pile.length;
  S.pile.push(c);
  if (S.pile.length > 16) { const old = S.pile[S.pile.length - 17]; if (old.el) { old.el.remove(); old.el = null; } }
  c.el.classList.remove('mine', 'ok', 'no');
  c.el.style.zIndex = '';
  return move(c, { x: 85 + rnd(-7, 7), y: rnd(-7, 7), z: 2 + (k % 40) * 0.35, rz: rnd(-22, 22), rx: 0, ry: 0 }, dur, 90).then(() => snd());
}
const canPlay = (c) => c.c === 'w' || c.c === S.color || c.v === top().v;

// ---------- game ----------
async function newGame() {
  const gen = ++GEN;
  for (const el of table.querySelectorAll('.card')) el.remove();
  const bots = shuffle([...NAMES]);
  const seats = opts.n === 2 ? [0, 2] : opts.n === 3 ? [0, 1, 3] : [0, 1, 2, 3];
  S = { deck: makeDeck(), pile: [], hands: { 0: [], 1: [], 2: [], 3: [] }, seats, ti: 0, dir: 1, color: 'r', over: false, names: { 0: 'You', 1: bots[0], 2: bots[1], 3: bots[2] }, turns: 0, called: false, busy: true };
  makePlates(); setDir(); $('ring').style.setProperty('--col', '#e8c478');
  $('deck').querySelector('.stack').style.opacity = 1;
  msg('DEALING...');
  for (let r = 0; r < 7; r++) for (const s of seats) {
    const c = S.deck.pop(); makeEl(c); S.hands[s].push(c); if (s === 0) c.el.classList.add('mine');
    layout(s, 360); snd(); await sleep(55); if (gen !== GEN) return;
  }
  await sleep(450);
  let f = S.deck.pop();
  while (!/^\d$/.test(f.v)) { S.deck.unshift(f); f = S.deck.pop(); }
  makeEl(f); await toPile(f, 600); setColor(f.c);
  if (gen !== GEN) return;
  S.busy = false;
  loop(gen);
}
function nextIdx(step = 1) { const n = S.seats.length; return (((S.ti + S.dir * step) % n) + n) % n; }
async function loop(gen) {
  while (gen === GEN && !S.over) {
    const seat = S.seats[S.ti]; setActive(seat);
    if (seat === 0) await playerTurn(); else { await sleep(rnd(650, 1100)); if (gen !== GEN) return; await botTurn(seat); }
  }
}
async function afterPlay(seat, c) {
  layout(seat);
  if (seat === 0) S.turns++;
  if (!S.hands[seat].length) return end(seat);
  if (S.hands[seat].length === 1) await lastCard(seat);
  if (S.over) return;
  let skip = 0;
  if (c.v === 's') { skip = 1; say(S.seats[nextIdx()], 'SKIPPED!'); }
  if (c.v === 'r') { if (S.seats.length === 2) skip = 1; else { S.dir *= -1; setDir(); } msg('DIRECTION FLIPPED', 1400); }
  if (c.v === 'd' || c.v === 'f') {
    const v = S.seats[nextIdx()], k = c.v === 'd' ? 2 : 4;
    say(v, '+' + k + '!'); if (v === 0) msg('YOU DRAW ' + k, 1500);
    await draw(v, k); skip = 1;
  }
  S.ti = nextIdx(1 + skip);
}
async function play(seat, c) {
  const h = S.hands[seat]; h.splice(h.indexOf(c), 1);
  if (seat !== 0) c.el.style.zIndex = 5;
  await toPile(c);
  if (c.c === 'w') {
    const col = seat === 0 ? await pickColor() : botColor(seat);
    setColor(col); if (seat !== 0) say(seat, CNAME[col] + '!');
  } else setColor(c.c);
  await afterPlay(seat, c);
}

// ----- you -----
let turnDone = null;
function refreshHand() {
  if (S.called && S.hands[0].length > 2) { S.called = false; $('crownBtn').classList.remove('called'); }
  const mine = S.ti !== undefined && S.seats[S.ti] === 0 && !S.busy && !S.over;
  for (const c of S.hands[0]) {
    const ok = mine && canPlay(c) && (!S.drawn || c === S.drawn);
    c.el.classList.toggle('ok', ok); c.el.classList.toggle('no', mine && !ok);
    if (!mine) c.el.classList.remove('no');
  }
  $('deck').classList.toggle('go', mine && !S.drawn && !S.hands[0].some(canPlay));
  $('crownBtn').disabled = !(mine && S.hands[0].length === 2 && S.hands[0].some(canPlay)) || S.called;
  $('crownBtn').classList.toggle('hidden', S.hands[0].length !== 2 && !S.called);
}
function playerTurn() {
  return new Promise((res) => {
    turnDone = res; S.drawn = null; S.busy = false;
    msg(S.hands[0].some(canPlay) ? 'YOUR TURN' : 'NO MATCH. TAP THE DECK TO DRAW');
    refreshHand();
  });
}
function finishTurn() { const r = turnDone; turnDone = null; S.drawn = null; $('passBtn').classList.add('hidden'); refreshHand(); if (r) r(); }
async function clickCard(c) {
  if (!S || S.busy || S.over || !turnDone || !S.hands[0].includes(c)) return;
  if (!canPlay(c) || (S.drawn && c !== S.drawn)) { c.el.animate([{ marginLeft: '0' }, { marginLeft: '-6px' }, { marginLeft: '6px' }, { marginLeft: '0' }], { duration: 220 }); return; }
  S.busy = true; msg(''); refreshHand(); $('passBtn').classList.add('hidden');
  await play(0, c);
  finishTurn();
}
$('deck').addEventListener('click', async () => {
  if (!S || S.busy || S.over || !turnDone || S.drawn) return;
  S.busy = true; msg(''); refreshHand();
  const [c] = await draw(0, 1);
  S.busy = false;
  if (c && canPlay(c)) { S.drawn = c; msg('PLAY IT OR KEEP IT'); $('passBtn').classList.remove('hidden'); refreshHand(); }
  else { msg('NO LUCK', 900); await sleep(350); finishTurn(); }
});
$('passBtn').addEventListener('click', () => { if (turnDone && S.drawn) finishTurn(); });
$('crownBtn').addEventListener('click', () => { if (!S || S.called) return; S.called = true; snd(); $('crownBtn').classList.add('called'); msg('♛ CROWN!', 1200); refreshHand(); });
function pickColor() {
  return new Promise((res) => {
    $('pick').classList.remove('hidden');
    for (const b of $('pick').querySelectorAll('[data-c]')) b.onclick = () => { $('pick').classList.add('hidden'); res(b.dataset.c); };
  });
}

// ----- last card / catch -----
let catchFor = null;
async function lastCard(seat) {
  if (seat === 0) {
    if (S.called) msg('♛ CROWN! ONE CARD LEFT', 1500);
    else { msg('YOU FORGOT TO CALL CROWN! +2', 1800); await sleep(500); await draw(0, 2); }
    S.called = false; $('crownBtn').classList.remove('called');
    return;
  }
  const p = { easy: 0.55, normal: 0.85, hard: 1 }[opts.diff];
  if (Math.random() < p) { say(seat, '♛ CROWN!', 1500); return; }
  catchFor = seat; $('catchBtn').classList.remove('hidden');
  setTimeout(() => { if (catchFor === seat) { catchFor = null; $('catchBtn').classList.add('hidden'); } }, 2600);
}
$('catchBtn').addEventListener('click', async () => {
  const s = catchFor; if (s == null || S.over) return;
  catchFor = null; $('catchBtn').classList.add('hidden');
  if (S.hands[s].length !== 1) return;
  say(s, 'CAUGHT! +2', 1500); await draw(s, 2);
});

// ----- bots -----
function botColor(seat) {
  const cnt = { r: 0, y: 0, g: 0, b: 0 };
  for (const c of S.hands[seat]) if (c.c !== 'w') cnt[c.c] += c.v === 's' || c.v === 'd' ? 1.4 : 1;
  const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
  return opts.diff === 'easy' || !cnt[best[0]] ? pick(COLORS) : best[0];
}
function botChoose(seat, list) {
  if (opts.diff === 'easy') return pick(list);
  const nxt = S.seats[nextIdx()], danger = S.hands[nxt].length <= 2 && nxt !== seat;
  const mineCnt = (col) => S.hands[seat].filter((c) => c.c === col).length;
  const score = (c) => {
    let s = 0;
    if (c.c === 'w') s -= S.hands[seat].length > 2 ? 8 : -2;
    if (c.c === S.color) s += 2;
    if (c.c !== 'w') s += mineCnt(c.c) * 0.6;
    if (/\d/.test(c.v)) s += +c.v * 0.12;
    if (opts.diff === 'hard' && danger && 'sdrf'.includes(c.v)) s += 9;
    if (opts.diff === 'hard' && c.v === 'f' && danger) s += 4;
    return s + Math.random() * 0.5;
  };
  return list.sort((a, b) => score(b) - score(a))[0];
}
async function botTurn(seat) {
  if (S.over) return;
  let list = S.hands[seat].filter(canPlay);
  if (!list.length) {
    say(seat, 'DRAW', 800);
    const [c] = await draw(seat, 1);
    if (c && canPlay(c) && (opts.diff !== 'easy' || Math.random() < 0.8)) { await sleep(350); list = [c]; }
    else { S.ti = nextIdx(1); return; }
  }
  await play(seat, botChoose(seat, list));
}

// ---------- end ----------
async function end(seat) {
  S.over = true; setActive(-1); msg('');
  $('catchBtn').classList.add('hidden');
  const won = seat === 0;
  try { if (won) window.ADStore && window.ADStore.celebrate(); } catch {}
  try { window.ADParty && window.ADParty.report({ won, status: won ? 'Won the round' : 'Lost the round', done: true }); } catch {}
  for (const s of S.seats) if (s !== 0) S.hands[s].forEach((c, i) => setTimeout(() => move(c, { ...c.p, ry: 0, z: c.p.z + 2 }, 500, 40), i * 50));
  chime(won); await sleep(900);
  $('endT').textContent = won ? 'YOU WIN!' : S.names[seat].toUpperCase() + ' WINS';
  $('endS').textContent = won ? 'Nice game.' : 'So close. Deal again?';
  $('end').classList.remove('hidden');
  if (me) {
    try {
      const r = await rpc('hub_cards_result', { p_id: me.id, p_token: me.token, p_won: won, p_level: opts.diff, p_turns: S.turns });
      if (r && r.ok) { $('keys').textContent = r.coins.toLocaleString(); if (won) $('endS').textContent = r.gained ? `+${r.gained} 🔑 KEYS` : 'Nice game. (No keys this time: daily limit or too quick.)'; }
    } catch {}
  }
}

// ---------- menu + fit ----------
for (const id of ['segP', 'segD']) $(id).addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  for (const x of $(id).children) x.classList.toggle('on', x === b);
  if (id === 'segP') opts.n = +b.dataset.v; else opts.diff = b.dataset.v;
});
try { const o = JSON.parse(localStorage.getItem('cc_cards_opts') || 'null'); if (o) { opts = { ...opts, ...o }; for (const b of $('segP').children) b.classList.toggle('on', +b.dataset.v === opts.n); for (const b of $('segD').children) b.classList.toggle('on', b.dataset.v === opts.diff); } } catch {}
$('playBtn').addEventListener('click', () => { localStorage.setItem('cc_cards_opts', JSON.stringify(opts)); $('menu').classList.add('hidden'); snd(); newGame(); });
$('againBtn').addEventListener('click', () => { $('end').classList.add('hidden'); newGame(); });
$('menuBtn').addEventListener('click', () => { if (!S || S.over || confirm('Leave this game?')) { $('end').classList.add('hidden'); $('menu').classList.remove('hidden'); if (S) S.over = true; if (turnDone) finishTurn(); } });
function fit() {
  const s = Math.min(innerWidth / 1080, (innerHeight - 30) / 790);
  $('fit').style.transform = `scale(${s})`;
}
addEventListener('resize', fit); fit();
