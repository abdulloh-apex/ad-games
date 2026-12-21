// Word Crown: a daily formal-English word puzzle. Five jewels a day. Original game for AD GAMES.
import { Hub } from '../hubkit.js';
import { WORDS } from './words.js?v=1';
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
Hub.keys().then((k) => { if (k != null) $('keys').textContent = k.toLocaleString(); });

const GEMS = [['#e0115f', '#ff6f9e'], ['#1f5fd1', '#7fb2ff'], ['#0f9d58', '#6ff0a8'], ['#8a2be2', '#c99bff'], ['#f2a900', '#ffe07a']];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function seeded(seed) { let s = 0; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function pickFive(rand) { const idx = new Set(); while (idx.size < 5) idx.add(Math.floor(rand() * WORDS.length)); return [...idx].map((i) => WORDS[i]); }
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('wc_' + k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem('wc_' + k, JSON.stringify(v)) };

// ---------- sound + speech ----------
let ac;
function tone(fs, type = 'triangle', gap = 0.08, vol = 0.16) { try { ac = ac || new AudioContext(); fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.35); }); } catch {} }
function say(text) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.9; const v = speechSynthesis.getVoices().find((x) => /en-(US|GB)/.test(x.lang) && /male|daniel|alex|fred|david/i.test(x.name)) || speechSynthesis.getVoices().find((x) => /^en/.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch {} }

// ---------- crown jewels ----------
function jewels() {
  const pos = [[70, 155], [135, 155], [200, 155], [265, 155], [330, 155]];
  $('jewels').innerHTML = pos.map(([x, y], i) => {
    const st = G ? G.res[i] : null, [c1, c2] = GEMS[i];
    const fill = st === 'win' ? `url(#gem${i})` : st === 'fail' ? '#3b3346' : '#1c1028';
    const crack = st === 'fail' ? `<path d="M${x - 6} ${y - 9} L${x + 1} ${y - 1} L${x - 3} ${y + 3} L${x + 6} ${y + 10}" stroke="#7d6f8f" stroke-width="2" fill="none"/>` : '';
    return `<defs><radialGradient id="gem${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${c2}"/><stop offset=".6" stop-color="${c1}"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
      <g class="jw ${G && G.i === i && !st ? 'on' : ''}"><polygon points="${x},${y - 14} ${x + 13},${y} ${x},${y + 14} ${x - 13},${y}" fill="${fill}" stroke="#5a3a08" stroke-width="2.5"/>${st === 'win' ? `<polygon points="${x},${y - 14} ${x + 13},${y} ${x},${y + 14} ${x - 13},${y}" fill="url(#shine)"/>` : ''}${crack}</g>`;
  }).join('');
}

// ---------- game ----------
let G = null;
function start(mode) {
  const rand = mode === 'daily' ? seeded('wordcrown-' + today()) : Math.random;
  G = { mode, words: pickFive(rand), i: 0, res: [], score: 0, began: performance.now() };
  $('menu').classList.add('hidden'); $('end').classList.add('hidden');
  buildKb(); next();
}
function next() {
  if (G.i >= 5) return finish();
  const [w, every, mean] = G.words[G.i];
  G.w = w; G.lock = Array(w.length).fill(false); G.lock[0] = true; G.typed = Array(w.length).fill(''); G.tries = 0; G.hist = []; G.hints = 0; G.gone = new Set();
  $('learn').classList.add('hidden'); $('card').classList.remove('hidden'); $('kb').classList.remove('hidden');
  $('step').textContent = `JEWEL ${G.i + 1} OF 5${G.mode === 'practice' ? ' · PRACTICE' : ''}`;
  $('every').textContent = every; $('mean').textContent = mean;
  drawTiles(); drawTries(); $('hist').innerHTML = ''; jewels(); kbState();
}
function drawTiles(flipIdx = []) {
  const w = G.w, cur = G.typed.findIndex((c, i) => !G.lock[i] && !c);
  $('tiles').innerHTML = [...w].map((ch, i) => `<div class="t ${G.lock[i] ? 'lock' : G.typed[i] ? 'typed' : ''} ${i === cur ? 'cur' : ''} ${flipIdx.includes(i) ? 'flip' : ''}">${G.lock[i] ? ch : G.typed[i] || ''}</div>`).join('');
}
function drawTries() { $('tries').innerHTML = Array.from({ length: 4 }, (_, i) => `<i class="${i < G.tries ? 'used' : ''}"></i>`).join(''); }
function type(ch) {
  if (!G || $('card').classList.contains('hidden')) return;
  const i = G.typed.findIndex((c, k) => !G.lock[k] && !c); if (i < 0) return;
  G.typed[i] = ch; drawTiles(); tone([520 + Math.random() * 40], 'sine', 0, 0.05);
}
function back() {
  if (!G) return; for (let i = G.w.length - 1; i >= 0; i--) if (!G.lock[i] && G.typed[i]) { G.typed[i] = ''; break; } drawTiles();
}
async function submit() {
  if (!G || $('card').classList.contains('hidden')) return;
  const w = G.w, filled = [...w].every((_, i) => G.lock[i] || G.typed[i]);
  if (!filled) { $('tiles').classList.add('shake'); setTimeout(() => $('tiles').classList.remove('shake'), 400); return; }
  const guess = [...w].map((c, i) => (G.lock[i] ? c : G.typed[i])).join('');
  G.tries++;
  const newly = [];
  for (let i = 0; i < w.length; i++) if (!G.lock[i] && guess[i] === w[i]) { G.lock[i] = true; newly.push(i); }
  for (const ch of guess) if (!w.includes(ch)) G.gone.add(ch);
  G.hist.push(guess);
  $('hist').innerHTML = G.hist.map((g) => `<span>${[...g].map((c, i) => (c === w[i] ? `<b>${c}</b>` : c)).join('')}</span>`).join('');
  if (guess === w) { G.typed = Array(w.length).fill(''); drawTiles(newly); return solved(); }
  // a wrong try reveals one more letter
  const hidden = [...w].map((_, i) => i).filter((i) => !G.lock[i]);
  if (G.tries < 4 && hidden.length > 1) { const k = hidden[Math.floor(Math.random() * hidden.length)]; G.lock[k] = true; newly.push(k); }
  G.typed = G.typed.map((c, i) => (G.lock[i] ? '' : ''));
  drawTiles(newly); drawTries(); kbState();
  tone([300, 240], 'sawtooth', 0.09, 0.07);
  if (G.tries >= 4 || G.lock.every(Boolean)) return failed();
}
async function solved() {
  const pts = Math.max(10, [100, 75, 50, 25][G.tries - 1] - G.hints * 15);
  G.score += pts; G.res[G.i] = 'win'; $('score').textContent = G.score; jewels();
  tone([523, 659, 784, 1047]);
  const learned = store.get('learned', []); if (!learned.includes(G.w)) { learned.push(G.w); store.set('learned', learned); }
  await sleep(700); showLearn(`+${pts}`);
}
async function failed() {
  G.res[G.i] = 'fail'; jewels(); G.lock = G.lock.map(() => true); drawTiles([...G.w].map((_, i) => i));
  tone([392, 330, 262], 'triangle', 0.12);
  await sleep(900); showLearn('');
}
function showLearn(gain) {
  const [w, every, mean, ex] = G.words[G.i];
  $('card').classList.add('hidden'); $('kb').classList.add('hidden'); $('learn').classList.remove('hidden');
  $('lw').textContent = w; $('lf').innerHTML = `A formal way to say <b>"${every}"</b>: ${mean}. ${gain ? `<span style="color:#ffe3a0;font-weight:900">${gain}</span>` : '<span style="color:#ff9e8a">Jewel cracked.</span>'}`;
  $('ex').textContent = ex; $('next').textContent = G.i >= 4 ? 'SEE YOUR CROWN ▸' : 'NEXT JEWEL ▸';
  say(w);
}
async function finish() {
  $('learn').classList.add('hidden'); $('card').classList.add('hidden'); $('kb').classList.add('hidden');
  const won = G.res.filter((r) => r === 'win').length, secs = (performance.now() - G.began) / 1000;
  if (G.mode === 'daily') {
    store.set('day_' + today(), { score: G.score, res: G.res });
    const last = store.get('lastDay', null), y = new Date(Date.now() - 864e5), yd = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
    store.set('streak', last === yd ? store.get('streak', 0) + 1 : last === today() ? store.get('streak', 1) : 1); store.set('lastDay', today());
    store.set('best', Math.max(store.get('best', 0), G.score));
  }
  $('endT').innerHTML = won === 5 ? 'FULL <i>CROWN!</i>' : won >= 3 ? 'CROWN <i>WON</i>' : 'KEEP <i>GOING</i>';
  $('endJ').innerHTML = G.res.map((r, i) => `<i style="background:${r === 'win' ? `radial-gradient(circle at 35% 30%,${GEMS[i][1]},${GEMS[i][0]} 60%,#000)` : '#3b3346'}"></i>`).join('');
  $('endS').textContent = `${won} of 5 jewels · ${G.score} points${G.mode === 'daily' ? ` · ${store.get('streak', 1)} day streak` : ''}`;
  $('endW').innerHTML = G.words.map(([w, e], i) => `<div><span>${e}</span><b>${G.res[i] === 'win' ? '✓ ' : ''}${w}</b></div>`).join('');
  $('endK').textContent = ''; $('end').classList.remove('hidden');
  if (won === 5) tone([523, 659, 784, 1047, 1319], 'triangle', 0.1, 0.2);
  const r = await Hub.result('word', won >= 3, 'normal', secs, G.score);
  if (r) { $('keys').textContent = r.coins.toLocaleString(); if (won >= 3) $('endK').textContent = r.gained ? `+${r.gained} 🔑 KEYS` : 'No keys this time (daily limit or too quick).'; }
  stats();
}

// ---------- keyboard ----------
function buildKb() {
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  $('kb').innerHTML = rows.map((r, i) => `<div class="kr">${i === 2 ? '<button class="wide" data-k="enter">ENTER</button>' : ''}${[...r].map((c) => `<button data-k="${c}">${c}</button>`).join('')}${i === 2 ? '<button class="wide" data-k="back">⌫</button>' : ''}</div>`).join('');
}
function kbState() { for (const b of $('kb').querySelectorAll('[data-k]')) { const k = b.dataset.k; b.classList.toggle('gone', G && G.gone.has(k)); } }
$('kb').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; if (k === 'enter') submit(); else if (k === 'back') back(); else type(k); });
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (!$('learn').classList.contains('hidden') && (k === 'enter' || k === ' ')) { e.preventDefault(); $('next').click(); return; }
  if (k === 'enter') submit(); else if (k === 'backspace') back(); else if (/^[a-z]$/.test(k)) type(k);
});
$('hintBtn').addEventListener('click', () => {
  if (!G) return; const hidden = [...G.w].map((_, i) => i).filter((i) => !G.lock[i]); if (hidden.length <= 1) return;
  const k = hidden[0]; G.lock[k] = true; G.typed[k] = ''; G.hints++; drawTiles([k]); tone([700, 900], 'sine', 0.06, 0.08);
});
$('sayBtn').addEventListener('click', () => G && say(G.words[G.i][2]));
$('hear').addEventListener('click', () => { const [w, , , ex] = G.words[G.i]; say(`${w}. ${ex}`); });
$('next').addEventListener('click', () => { G.i++; next(); });

// ---------- menu ----------
function stats() {
  $('stStreak').textContent = store.get('streak', 0); $('stLearn').textContent = store.get('learned', []).length; $('stBest').textContent = store.get('best', 0);
  const done = store.get('day_' + today(), null);
  $('daily').disabled = !!done; $('daily').textContent = done ? `TODAY: ${done.score} POINTS ✓` : "TODAY'S CROWN";
}
stats(); jewels();
$('daily').addEventListener('click', () => start('daily'));
$('practice').addEventListener('click', () => start('practice'));
$('again').addEventListener('click', () => start('practice'));
export const __W = { get G() { return G; }, type, submit, start };
addEventListener('ad-owner-once', (e) => { if (e.detail === 'answer' && G && G.w && !$('card').classList.contains('hidden')) { G.tries = Math.max(1, G.tries); G.lock = Array(G.w.length).fill(true); drawTiles([...Array(G.w.length).keys()]); setTimeout(() => solved(), 700); } });
