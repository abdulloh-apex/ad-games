// Crown Bee: you hear a word, you spell it. A spelling bee against five spellers, a climb from easy to impossible, and practice. Original game for AD GAMES.
import { THREE, stage, Fig, Bits, UI, Snd, Hub, $, touch, busy, clamp, lerp, rnd, pick, damp, PI, photo, storePics, Merge } from '../kit/kit.js';
import { buildHall, HALLS } from './hall.js';
import { WORDS } from './words.js';
const T = THREE, ls = (k, v) => { try { if (v === undefined) return localStorage[k]; localStorage[k] = v; } catch {} }, ST = () => window.ADStore, HAS = (p) => !!(ST() && ST().has && ST().has(p)), esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const LV = ['easy', 'medium', 'hard', 'expert', 'impossible'], LN = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', impossible: 'Impossible' }, KEYLV = { easy: 'easy', medium: 'normal', hard: 'hard', expert: 'expert', impossible: 'expert' }, TIME = { easy: 35, medium: 45, hard: 55, expert: 65, impossible: 90 }, BOTP = { easy: 0.94, medium: 0.9, hard: 0.84, expert: 0.78, impossible: 0.68 };
const ALL = []; for (const l of LV) for (const [w, d, s] of WORDS[l]) ALL.push({ i: ALL.length, w, d, s, l });
const NAMES = ['Nora', 'Theo', 'Amina', 'Leo', 'Priya', 'Oscar', 'Yuna', 'Malik', 'Freya', 'Diego', 'Ivy', 'Kofi', 'Sana', 'Hugo'];
const S = stage({ fov: 34, fovTall: 50, exposure: 0.95, env: 0.22, far: 420 }), { scene, cam } = S, bits = new Bits(scene, 420);
let hall, mode = ls('adBeeMode') || 'bee', lvl = LV.includes(ls('adBeeLv')) ? ls('adBeeLv') : 'easy', voice = ls('adBeeVo') === 'm' ? 'm' : 'g', RID = 0, ff = 1, people = [], me = null, cur = null, typed = '', live = false, left = 0, full = 1, shot = 'menu', score = 0, hearts = 3, t0 = 0, missed = [], fast = false;
const room = () => { const r = ST() && ST().on('room'); return r && HALLS[r.slice(2)] ? r.slice(2) : 'theatre'; };
function setHall() { const id = room(); if (hall && hall.id === id) return; if (hall) hall.dispose(); hall = buildHall(scene, id); S.r.toneMappingExposure = id === 'garden' ? 0.86 : id === 'gym' ? 0.9 : 1.0; board(); }
const wait = (ms) => new Promise((r) => { let t = ms / 1000; waits.push((dt) => { t -= dt * ff; if (t <= 0) { r(); return true; } return false; }); }); let waits = [];

// ---- the voice: recorded words, so it always sounds clear
const A = new Audio(); A.preload = 'auto'; for (const k of ['preservesPitch', 'mozPreservesPitch', 'webkitPreservesPitch']) A[k] = true; let sayId = 0;
const url = (n) => `bee/voice/${voice}/${n}.mp3?v=1`;
function say(n, rate = 1) { const id = ++sayId; if (!Snd.on) return Promise.resolve(false); return new Promise((res) => { const end = (ok) => { A.onended = A.onerror = null; clearTimeout(to); res(ok); }, to = setTimeout(() => end(true), 9000); A.onended = () => end(true); let g = voice === 'g'; const go = (u) => { A.src = u; A.playbackRate = rate; A.volume = 1; const p = A.play(); if (p && p.catch) p.catch(bad); }, bad = (e) => { if (id !== sayId || (e && e.name === 'AbortError')) return id !== sayId && end(false); if (g) return end(false); g = true; go(url(n).replace(`/${voice}/`, '/g/')); }; A.onerror = null; go(url(n)); if (id !== sayId) end(false); }); }
const hush = () => { sayId++; try { A.pause(); } catch {} };
const preload = (n) => { try { fetch(url(n)); } catch {} };

// ---- the big screen on the stage
const B = { title: 'Crown Bee', sub: 'Listen, then spell', letters: '', good: null, name: '', bar: 0, word: '' };
function board() {
  if (!hall) return; const c = hall.cv, g = c.getContext('2d'), W = c.width, H = c.height, dark = '#10131b'; g.fillStyle = dark; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = 0.5; g.strokeStyle = '#1d2230'; g.lineWidth = 4; for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) { const X = x * 104 + (y % 2) * 52, Y = y * 90 - 20; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + PI / 6; g.lineTo(X + Math.cos(a) * 58, Y + Math.sin(a) * 58); } g.closePath(); g.stroke(); } g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; const F = (s, w = 900) => `${w} ${s}px Rubik, Arial Black, sans-serif`;
  if (!B.name) { g.fillStyle = '#f4b92a'; g.font = F(150); g.fillText(B.title, W / 2, H * 0.43); g.fillStyle = '#cfd6e4'; g.font = F(50, 700); g.fillText(B.sub, W / 2, H * 0.7); }
  else {
    g.fillStyle = '#f4b92a'; g.font = F(52, 800); g.textAlign = 'left'; g.fillText(B.name, 56, 66); const nw = g.measureText(B.name).width; g.fillStyle = '#9aa4b8'; g.font = F(42, 700); g.fillText(B.sub, 56 + nw + 32, 68); g.textAlign = 'center';
    const l = B.letters, n = l.length; if (n) { let s = Math.min(170, (W - 120) / n / 0.72); g.font = F(s); const w = Math.min(s * 0.78, (W - 100) / n), x0 = W / 2 - (n - 1) * w / 2; for (let i = 0; i < n; i++) { const bad = B.good && B.good[i] === false; g.fillStyle = B.good ? (bad ? '#ff6b5c' : '#7bdc62') : '#ffffff'; g.fillText(l[i].toUpperCase(), x0 + i * w, H * 0.52); } } else { g.fillStyle = '#4c566e'; g.font = F(60, 700); g.fillText(B.word || 'Listening', W / 2, H * 0.52); }
    if (B.line) { g.fillStyle = '#e8ecf5'; g.font = F(42, 700); let s = B.line; while (g.measureText(s).width > W - 100 && s.length > 8) s = s.slice(0, -2); g.fillText(s === B.line ? s : s + '…', W / 2, H * 0.78); }
    if (B.bar > 0) { g.fillStyle = '#232938'; g.beginPath(); g.roundRect(56, H - 46, W - 112, 18, 9); g.fill(); g.fillStyle = B.bar < 0.25 ? '#ff6b5c' : '#f4b92a'; g.beginPath(); g.roundRect(56, H - 46, Math.max(18, (W - 112) * B.bar), 18, 9); g.fill(); }
  }
  hall.ct.needsUpdate = true;
}
const show = (o) => { Object.assign(B, { good: null, line: '', bar: 0, word: '', letters: '' }, o); board(); };

// ---- the spellers
class P1 {
  constructor(i, who, name) { this.f = new Fig(who); this.me = who === 'me'; this.name = name; this.i = i; const s = hall.seats[i]; this.home = s; this.f.root.position.set(s.x, -0.08, s.z); this.f.root.rotation.y = s.ry; scene.add(this.f.root); this.to = null; this.sit = true; this.joy = 0; this.sad = 0; this.sp = 0; this.skill = rnd(-0.05, 0.05); }
  go(x, z, face = PI) { this.sit = false; this.f.root.position.y = 0; return new Promise((r) => { this.to = { x, z, r, face }; }); }
  async back() { await this.go(this.home.x, this.home.z + 0.62, this.home.ry); this.f.root.position.z = this.home.z; this.f.root.position.y = -0.08; this.sit = true; }
  step(dt) { const p = this.f.root.position; let v = 0; if (this.to) { const dx = this.to.x - p.x, dz = this.to.z - p.z, d = Math.hypot(dx, dz), m = 4.6 * dt; if (d <= m) { p.x = this.to.x; p.z = this.to.z; const r = this.to.r; this.face = this.to.face; this.to = null; r(); } else { p.x += dx / d * m; p.z += dz / d * m; v = 4.6; this.f.face(dx, dz, Math.min(1, dt * 12)); } } else if (this.face != null) { let d = this.face - this.f.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.f.root.rotation.y += d * Math.min(1, dt * 9); }
    this.joy = Math.max(0, this.joy - dt); this.sad = Math.max(0, this.sad - dt); this.f.update(dt, v, this.joy > 0 && !this.sit ? 'cheer' : this.sit ? 'sit' : null); if (this.sad > 0) this.f.body.rotation.x = 0.0 - Math.min(0.3, this.sad * 0.4); }
  drop() { this.f.root.removeFromParent(); }
}
const clearPeople = () => { people.forEach((p) => p.drop()); people = []; me = null; };

// ---- picking words: the ones you saw lately come later
let seen = []; try { seen = JSON.parse(ls('adBeeSeen') || '[]'); } catch {}
function word(l, bot) { let L = ALL.filter((x) => x.l === l && !used.has(x.i) && (!bot || x.w.length <= 15)); const f = L.filter((x) => !seen.includes(x.i)); if (!bot && f.length) L = f; if (!L.length) { used.clear(); L = ALL.filter((x) => x.l === l); } const w = pick(L); used.add(w.i); if (!bot) { seen.push(w.i); seen = seen.slice(-120); ls('adBeeSeen', JSON.stringify(seen)); } return w; }
const used = new Set();

// ---- your turn
const pad = $('pad'), tiles = $('tiles'), info = $('info');
function drawTiles() { tiles.innerHTML = typed ? [...typed].map((c, i) => `<i class="${i === typed.length - 1 ? 'nw' : ''}">${c.toUpperCase()}</i>`).join('') + '<u></u>' : '<span>Type the word</span><u></u>'; tiles.classList.toggle('lng', typed.length > 12); tiles.classList.toggle('xl', typed.length > 22); if (live) { B.letters = typed; board(); } }
function type(c) { if (!live || typed.length >= 46) return; typed += c.toLowerCase(); Snd.tone && Snd.tone(520 + (typed.length % 8) * 26, 0.05, { type: 'triangle', vol: 0.05 }); drawTiles(); }
function del(all) { if (!live || !typed) return; typed = all ? '' : typed.slice(0, -1); Snd.tone && Snd.tone(300, 0.05, { type: 'triangle', vol: 0.05 }); drawTiles(); }
let answer = null; function send() { if (!live) return; if (typed.length < 2) { tiles.classList.remove('shk'); void tiles.offsetWidth; tiles.classList.add('shk'); return; } answer && answer(typed); }
async function hear(k) { if (!cur) return; if (!Snd.on) { note('Turn the sound on to hear the word.', true); return; } if (k === 'slow') await say(cur.i, 0.66); else if (k === 'sent') { info.innerHTML = `<b>Sentence</b>${esc(cur.s.replace(new RegExp(cur.w, 'i'), '_____'))}`; info.classList.add('on'); await say(cur.i + 's'); } else if (k === 'mean') { info.innerHTML = `<b>Meaning</b>${esc(cur.d.charAt(0).toUpperCase() + cur.d.slice(1))}`; info.classList.add('on'); } else await say(cur.i); }
const note = (t, bad) => { info.innerHTML = `<b>${bad ? 'Careful' : 'Tip'}</b>${esc(t)}`; info.classList.add('on'); };
// true when it was right; the word and the letters that were wrong are shown after
async function ask(w, sub, run) {
  cur = w; typed = ''; info.classList.remove('on'); info.innerHTML = ''; full = left = TIME[w.l] + (HAS('p_time') ? 15 : 0); show({ name: Hub.name() === 'YOU' ? 'You' : Hub.name(), sub, word: 'Listen' }); document.body.classList.add('turn'); drawTiles(); pad.classList.remove('dim'); $('cnt').textContent = HAS('p_count') ? `${w.w.length} letters` : '';
  live = true; const got = new Promise((r) => { answer = r; }); (async () => { if (mode === 'bee') await say('yours'); if (run === RID && cur === w && live) { await say(w.i); await new Promise((r) => setTimeout(r, 700)); if (run === RID && cur === w && live && !typed) await say(w.i); } })(); if (HAS('p_first')) setTimeout(() => { if (cur === w && live && !typed) { type(w.w[0]); } }, 2600); if (!Snd.on) note('Turn the sound on to hear the word.', true);
  const a = await got; live = false; answer = null; hush(); if (run !== RID) return null; const ok = a != null && a.toLowerCase() === w.w.toLowerCase(), t = (a || '').toLowerCase(), good = diff(t, w.w.toLowerCase()); pad.classList.add('dim'); document.body.classList.remove('turn');
  if (ok) { score++; UI.set('sc', score); show({ name: B.name, sub: 'Correct!', letters: w.w, good: [...w.w].map(() => true), line: w.d }); Snd.play('perfect'); say(pick(['right1', 'right2', 'right3'])); hall.people.cheer(1); Snd.play('cheer', { p: 0.6 }); if (me) { me.joy = 1.4; const p = me.f.root.position; bits.burst(26, p.x, 2.4, p.z, { c: [0xf4b92a, 0xffffff, 0x4a94c8, 0xd9534a], v: 5, up: 5, s: 0.12, T: 1.2 }); } await wait(1700); }
  else { missed.push(w.w); if (t) { show({ name: B.name, sub, letters: a, good, line: '' }); } ding(); if (me) me.sad = 1.6; Snd.play('ooh'); say(a == null ? 'time' : 'wrong1'); UI.say(a == null ? 'Time is up' : 'Not quite', ''); await wait(1700); if (run !== RID) return null; show({ name: B.name, sub: 'The word was', letters: w.w, good: [...w.w].map(() => true), line: w.d }); say('spelled').then(() => run === RID && say(w.i)); await wait(3000); }
  return run === RID ? ok : null;
}
// which of the typed letters belong to the word, in order
function diff(a, b) { const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = a[i] === b[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]); const r = Array(n).fill(false); let i = 0, j = 0; while (i < n && j < m) { if (a[i] === b[j]) { r[i] = true; i++; j++; } else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++; } return r; }
const ding = () => { hall.ding(); if (Snd.tone) { Snd.tone(2093, 1.3, { vol: 0.16 }); Snd.tone(4186, 0.9, { vol: 0.05 }); Snd.tone(3136, 1.0, { vol: 0.06 }); } };

const OWN = (k) => !!(window.ADOwner && window.ADOwner.has(k));
addEventListener('ad-owner-once', (e) => { if (e.detail === 'spell' && live && cur) { typed = cur.w.toLowerCase(); drawTiles(); Snd.play('perfect'); } });
// ---- the bee: six spellers, one microphone
async function bee() {
  const run = ++RID; reset(); const names = NAMES.slice().sort(() => Math.random() - 0.5), order = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5), mine = Math.floor(rnd(1, 5)); order.forEach((s, k) => { const p = new P1(s, k === mine ? 'me' : 'bot', k === mine ? 'You' : names[k]); if (k === mine) me = p; people.push(p); });
  shot = 'wide'; show({ title: LN[lvl], sub: 'Six spellers, one crown', name: '' }); say('welcome'); await wait(3200); if (run !== RID) return; let alive = people.slice(), round = 1, final = false, second = HAS('p_heart');
  for (;; round++) {
    const l = lvl, out = [];
    for (const p of alive) {
      if (run !== RID) return; ff = p.me ? 1 : fast ? 5 : 1; const w = word(l, !p.me), sub = `Round ${round}`; shot = p.me ? 'me' : 'mic'; show({ name: p.name, sub, word: p.me ? 'Your turn' : 'Listening' }); if (p.me) say('next'); await p.go(...hall.at.mic); if (run !== RID) return; let ok;
      if (p.me) { ff = 1; ok = await ask(w, sub, run); if (ok === null || run !== RID) return; if (!ok && second) { second = false; UI.say('Second chance', 'One more word for you'); await wait(1500); if (run !== RID) return; const w2 = word(l); ok = await ask(w2, sub, run); if (ok === null || run !== RID) return; } }
      else { const pr = clamp(BOTP[l] + p.skill - round * 0.035 - (round > 7 ? (round - 7) * 0.08 : 0), 0.12, 0.97); ok = Math.random() < pr; let t = w.w; if (!ok) t = slip(w.w); if (!fast && round < 3) say(w.i); await wait(620); for (let i = 1; i <= t.length; i++) { B.letters = t.slice(0, i); board(); if (i % 2 && Snd.tone && ff < 2) Snd.tone(420 + i * 14, 0.035, { type: 'triangle', vol: 0.025 }); await wait(fast ? 20 : clamp(900 / t.length, 45, 110)); if (run !== RID) return; } await wait(260); show({ name: p.name, sub, letters: t, good: ok ? [...t].map(() => true) : diff(t.toLowerCase(), w.w.toLowerCase()) }); if (ok) { p.joy = 0.7; if (!fast) Snd.play('perfect'); hall.people.cheer(0.45); await wait(620); } else { p.sad = 1.2; ding(); await wait(950); } }
      if (run !== RID) return; if (!ok) out.push(p); if (ok) p.back(); else p.go(...(p.home.x < 0 ? [-3.4 - out.length * 0.9, 2.6] : [3.2 + out.length * 0.9, 2.9])); await wait(p.me ? 500 : 260);
    }
    if (run !== RID) return; ff = 1; shot = 'wide';
    if (out.length === alive.length) { UI.say('Everybody missed', 'So everybody stays'); out.forEach((p) => p.back()); await wait(2200); }
    else { alive = alive.filter((p) => !out.includes(p)); for (const p of out) { p.go(p.f.root.position.x < 0 ? -12 : 12, 1.6).then(() => { p.f.root.visible = false; }); } if (out.includes(me)) { await wait(900); if (run === RID) finish(false, alive.length + 1); return; } if (alive.length === 1) { finish(true, 1); return; } if (alive.length === 2 && !final) { final = true; UI.say('The final', 'Two spellers left'); say('final'); await wait(2800); } else { UI.say(`Round ${round + 1}`, `${alive.length} spellers left`); if (out.length) hall.people.cheer(0.3); await wait(1500); } }
  }
}
// a mistake a person would make
function slip(w) { const l = [...w], i = Math.floor(rnd(1, l.length - 1)), V = 'aeiou', k = Math.random(); const d = l.findIndex((c, j) => j && c === l[j - 1]); if (d > 0 && k < 0.5) l.splice(d, 1); else if (k < 0.75) { const v = l.findIndex((c, j) => j >= i && V.includes(c)); if (v >= 0) l[v] = pick([...V].filter((c) => c !== l[v])); else l.splice(i, 0, l[i]); } else [l[i], l[i - 1]] = [l[i - 1], l[i]]; const r = l.join(''); return r === w ? w.slice(0, -1) + (w.endsWith('e') ? '' : 'e') : r; }

// ---- the climb: easy words first, impossible ones at the end, three hearts
const PLAN = [['easy', 5], ['medium', 6], ['hard', 8], ['expert', 8], ['impossible', 999]];
async function climb() {
  const run = ++RID; reset(); hearts = 3 + (HAS('p_heart') ? 1 : 0); solo(); shot = 'me'; let step = 0, inL = 0; hud(); UI.say('Easy', 'Three mistakes and it is over'); await wait(1700);
  while (hearts > 0) { if (run !== RID) return; const [l, n] = PLAN[step], w = word(l), ok = await ask(w, `Word ${score + 1}, ${LN[l]}`, run); if (ok === null) return; if (ok) { inL++; if (inL >= n) { step++; inL = 0; UI.say(LN[PLAN[step][0]], 'The words get harder'); say('round'); await wait(2000); } } else { if (!OWN('god')) hearts--; hud(); } hud(); }
  if (run === RID) finish(score >= 8, 0, PLAN[step][0]);
}
async function practice() { const run = ++RID; reset(); solo(); shot = 'me'; hud(); while (run === RID) { const w = word(lvl), ok = await ask(w, LN[lvl], run); if (ok === null) return; hud(); } }
function solo() { me = new P1(2, 'me', 'You'); people = [me]; me.sit = false; me.f.root.position.set(hall.at.mic[0], 0, hall.at.mic[1]); me.face = PI; me.f.root.rotation.y = PI; }
function reset() { ff = 1; fast = false; waits = []; live = false; answer && answer(null); answer = null; hush(); clearPeople(); used.clear(); score = 0; missed = []; t0 = performance.now(); document.body.classList.add('play'); document.body.classList.remove('turn'); $('menu').classList.add('hidden'); $('over').classList.add('hidden'); hud(); }
function hud() { $('hN').classList.toggle('hidden', mode !== 'climb'); $('hS').querySelector('small').textContent = mode === 'climb' ? 'Words' : 'Right'; UI.set('sc', score); $('hN').querySelector('b').innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20.5S3 15.200 3 8.800A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9 2.300c0 6.400-9 11.700-9 11.700z"/></svg>'.repeat(Math.max(0, hearts)); $('skip').classList.toggle('hidden', mode !== 'bee'); }
function finish(won, place, l = lvl) {
  const secs = (performance.now() - t0) / 1000; live = false; document.body.classList.remove('turn'); pad.classList.add('dim'); const words = [...new Set(missed)].slice(0, 6), learn = words.length ? ` Words to practise: ${words.join(', ')}.` : '';
  const bk = 'adBeeBest', best = +ls(bk) || 0; if (mode === 'climb' && score > best) ls(bk, String(score));
  if (won && mode === 'bee') { shot = 'me'; me.go(...hall.at.mic).then(() => { me.joy = 30; }); say('win'); Snd.play('win'); hall.people.cheer(1); show({ name: '', title: 'Champion', sub: `${LN[lvl]} bee, ${score} words right` }); for (let i = 0; i < 7; i++) setTimeout(() => bits.burst(30, rnd(-3, 3), 5.5, rnd(0, 3), { c: [0xf4b92a, 0xffffff, 0x4a94c8, 0xd9534a, 0x5f9a53], v: 4, up: 2, s: 0.13, T: 2.4 }), i * 260); }
  else Snd.play(won ? 'win' : 'lose');
  const run = RID; setTimeout(async () => { if (run !== RID) return; UI.over(mode === 'climb' ? (score > best ? 'New record' : `${score} ${score === 1 ? 'word' : 'words'}`) : won ? 'You won the bee' : ['', '', 'Second place', 'Third place', 'Fourth place', 'Fifth place', 'Sixth place'][place] || 'Out', (mode === 'climb' ? `You climbed to ${LN[l].toLowerCase()} words.` : won ? 'Nobody spells like you.' : 'One word was too tricky today.') + learn, [[score, 'words right'], mode === 'climb' ? [Math.max(best, score), 'your best'] : [LN[lvl], 'level'], ['0', 'keys']], start); const r = await Hub.result('bee', won, KEYLV[l], secs, score); const k = document.querySelectorAll('#over .k-rows b')[2]; if (k) k.textContent = r ? '+' + r.gained : '+0'; }, won && mode === 'bee' ? 2600 : 900);
}
function start() { setHall(); Snd.init(); ({ bee, climb, practice })[mode](); }
function menu() { RID++; answer && answer(null); live = false; hush(); waits = []; setHall(); clearPeople(); document.body.classList.remove('play', 'turn'); $('menu').classList.remove('hidden'); $('over').classList.add('hidden'); shot = 'menu'; ff = 1; show({ name: '', title: 'Crown Bee', sub: 'Listen, then spell' }); const N = [0, 1, 3, 4, 5]; N.forEach((i) => people.push(new P1(i, 'bot', ''))); const p = new P1(2, 'me', 'You'); people.push(p); p.sit = false; p.f.root.position.set(0, 0, 1.38); p.face = PI; p.f.root.rotation.y = PI; me = p; draw(); }

// ---- the menu
function draw() {
  for (const b of $('modes').children) b.classList.toggle('on', b.dataset.m === mode); for (const b of $('lvs').children) b.classList.toggle('on', b.dataset.v === lvl); for (const b of $('vo').children) b.classList.toggle('on', b.dataset.v === voice); $('sLv').classList.toggle('hidden', mode === 'climb'); const b = +ls('adBeeBest') || 0; $('rec').textContent = b ? `Your best climb: ${b} ${b === 1 ? 'word' : 'words'}` : 'You hear a word. You spell it. That is all, and it gets very hard.'; $('ex').textContent = { easy: 'garden, castle, winter', medium: 'neighbor, scissors, library', hard: 'rhythm, silhouette, pneumonia', expert: 'rendezvous, mnemonic, soliloquy', impossible: 'syzygy, appoggiatura, and one with 45 letters' }[lvl]; $('go').textContent = mode === 'practice' ? 'Practise' : 'Play';
}
$('modes').onclick = (e) => { const b = e.target.closest('button'); if (b) { mode = b.dataset.m; ls('adBeeMode', mode); draw(); } }; $('lvs').onclick = (e) => { const b = e.target.closest('button'); if (b) { lvl = b.dataset.v; ls('adBeeLv', lvl); draw(); } }; $('vo').onclick = (e) => { const b = e.target.closest('button'); if (b) { voice = b.dataset.v; ls('adBeeVo', voice); draw(); say('yours').then(() => say(17)); } };
$('go').onclick = start; $('back').onclick = menu; $('skip').onclick = () => { fast = !fast; $('skip').textContent = fast ? 'Normal speed' : 'Fast bots'; ff = fast && !live ? 5 : 1; };
$('ask').onclick = (e) => { const b = e.target.closest('button'); if (b && live) { b.blur(); hear(b.dataset.k); } }; $('ok').onclick = () => send(); $('del').onclick = () => del();
$('keys').innerHTML = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r, i) => `<div>${i === 2 ? '<button data-x="ok" class="w">Done</button>' : ''}${[...r].map((c) => `<button data-c="${c}">${c.toUpperCase()}</button>`).join('')}${i === 2 ? '<button data-x="del" class="w" aria-label="Delete"><svg viewBox="0 0 24 24"><path d="M9 5h12v14H9l-7-7zM12 9l6 6M18 9l-6 6"/></svg></button>' : ''}</div>`).join('');
$('keys').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 110); if (b.dataset.c) type(b.dataset.c); else if (b.dataset.x === 'del') del(); else send(); });
addEventListener('keydown', (e) => { if (busy() || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; const k = e.key; if (!document.body.classList.contains('play')) { if (k === 'Enter' && !$('menu').classList.contains('hidden') && document.activeElement === document.body) start(); return; } if (/^[a-zA-Z]$/.test(k)) { type(k); e.preventDefault(); } else if (k === 'Backspace') { del(e.shiftKey); e.preventDefault(); } else if (k === 'Enter' && live) { send(); e.preventDefault(); } else if ('1234'.includes(k) && live) hear(['word', 'slow', 'sent', 'mean'][k - 1]); else if (k === ' ' && live) { hear('word'); e.preventDefault(); } });
addEventListener('ad-store', () => { if (hall && room() !== hall.id) { setHall(); people.forEach((p) => { if (p.sit) { p.home = hall.seats[p.i]; } }); } skin(); }); const skin = () => { const s = ST() && ST().on('skin'); tiles.className = tiles.className.replace(/\bs_\w+/g, '').trim() + (s ? ' ' + s : ''); };
addEventListener('ad-store-open', hush); addEventListener('visibilitychange', () => document.hidden && hush());

// ---- the camera
const CP = new T.Vector3(0, 4, 22), CT = new T.Vector3(0, 2, 0), wP = new T.Vector3(), wT = new T.Vector3(); let snap = true;
function camera(dt, t) {
  const w = S.W / S.H, tall = w < 0.8, sway = Math.sin(t * 0.23) * 0.4, k = tall ? 1 : clamp(1.7 / w, 0.9, 1.5);
  if (shot === 'menu') { wP.set((tall ? 0 : -2.6) + sway, tall ? 3.8 : 3.0, tall ? 17 : 14.5 * k); wT.set(tall ? 0 : -3.3, tall ? 0.6 : 2.5, 0); }
  else if (shot === 'wide') { wP.set(sway, tall ? 5.2 : 3.9, (tall ? 25 : 19) * k); wT.set(0, tall ? 1.4 : 3.0, -1); }
  else if (shot === 'mic') { wP.set(2.6 + sway * 0.5, 2.9, (tall ? 15 : 12.2) * k); wT.set(0, tall ? 2.4 : 2.9, -1.2); }
  else { wP.set(sway * 0.4 - (tall ? 0 : 1.1), 2.7, (tall ? 14.5 : 11.2) * k); wT.set(0, tall ? 1.6 : 2.35, -1.4); }
  const q = snap ? 1 : 1 - Math.exp(-dt * 2.6); snap = false; CP.lerp(wP, q); CT.lerp(wT, q); cam.position.copy(CP); cam.lookAt(CT);
}
let tick = 0;
S.run((dt, t) => { if (!hall) return; for (let i = waits.length - 1; i >= 0; i--) if (waits[i] && waits[i](dt)) waits.splice(i, 1); const f = Math.min(3, ff); people.forEach((p) => p.step(dt * f)); hall.step(dt, t, shot === 'mic' || shot === 'me' || shot === 'menu'); bits.update(dt); camera(dt, t);
  if (live) { if (!OWN('time')) left -= dt; const n = Math.ceil(left); if (n !== tick) { tick = n; UI.set('tm', Math.max(0, n)); $('tm').classList.toggle('low', n <= 10); if (n <= 5 && n > 0 && Snd.tone) Snd.tone(880, 0.06, { type: 'square', vol: 0.03 }); B.bar = clamp(left / full, 0, 1); board(); } if (left <= 0 && answer) answer(null); } });
// pictures for the store
const TILE = { s_wood: [0xb9834f, 0x3a2412], s_chalk: [0x33424a, 0xf4f4ee], s_candy: [0xf29bb2, 0xffffff], s_gold: [0xe2b13c, 0x3a2706], s_ocean: [0x2f7fa8, 0xffffff], s_coal: [0x22252d, 0xf4b92a] };
storePics((x, w, h) => { if (x.kind === 'room') { const g = new T.Group(), H = HALLS[x.id.slice(2)], M = new Merge(); M.rbox(4, 0.2, 2, 0.05, H.floor[0], 0, 0, 0).box(4.2, 2.6, 0.1, H.wall, 0, 1.3, -1); for (let i = 0; i < 12; i++) M.cyl(0.17, 0.2, 2.3, i % 2 ? H.cloth : new T.Color(H.cloth).multiplyScalar(0.82).getHex(), -1.8 + i * 0.33, 1.3, -0.8, 0, 0, 0, 10); M.box(4.2, 0.4, 0.3, H.trim, 0, 2.5, -0.7).rbox(1.6, 0.8, 0.08, 0.04, 0x10131b, 0, 1.6, -0.55).cyl(0.02, 0.02, 0.9, 0x9aa3b2, 0, 0.5, 0.4).add(new T.SphereGeometry(0.08, 12, 10), 0xb9c1cd, 0, 1, 0.4); g.add(M.mesh({ roughness: 0.7 })); return photo(g, w, h, { yaw: -0.35, pitch: 0.18 }); } if (TILE[x.id]) { const g = new T.Group(); 'BEE'.split('').forEach((c, i) => { const m = new T.Mesh(new T.BoxGeometry(0.9, 0.9, 0.26), new T.MeshStandardMaterial({ color: TILE[x.id][0], roughness: 0.55 })), cv = document.createElement('canvas'); cv.width = cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = '#' + TILE[x.id][1].toString(16).padStart(6, '0'); q.font = '900 100px Rubik,Arial Black'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(c, 64, 70); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const f = new T.Mesh(new T.PlaneGeometry(0.84, 0.84), new T.MeshStandardMaterial({ map: tx, transparent: true })); f.position.z = 0.135; m.add(f); m.position.set((i - 1) * 1.02, i === 1 ? 0.12 : 0, 0); m.rotation.z = (i - 1) * -0.09; g.add(m); }); return photo(g, w, h, { yaw: -0.4, pitch: 0.2 }); } return null; });
window.__BEE = { S, ALL, get cur() { return cur; }, get live() { return live; }, people, type, send, start, menu, setMode(m, l) { mode = m; if (l) lvl = l; }, get score() { return score; }, set ff(v) { ff = v; }, set left(v) { left = v; } };
menu(); skin(); draw(); Hub.keys();
