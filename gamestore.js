// AD GAMES · a key store inside each game: items for that game only, bought with the shared keys balance.
// Load with <script type="module" src="../gamestore.js?g=GAME_ID"></script>. Games read window.ADStore.skin() and call window.ADStore.celebrate().
import './backbtn.js?v=1';
import { URL as SB_URL, KEY as SB_KEY } from './js/net.js';
const GAME = new URL(import.meta.url).searchParams.get('g') || 'game';
const CAT = {"cards":[{"id":"t_royal","name":"Royal Blue Table","kind":"theme","price":250,"hue":200,"sat":1.1},{"id":"t_crimson","name":"Crimson Table","kind":"theme","price":250,"hue":120,"sat":1.2},{"id":"t_night","name":"Midnight Table","kind":"theme","price":400,"hue":230,"sat":0.6},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"judo":[{"id":"t_dojo_night","name":"Night Dojo","kind":"theme","price":300,"hue":210,"sat":0.8},{"id":"t_sakura","name":"Sakura Dojo","kind":"theme","price":400,"hue":300,"sat":1.2},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"pool":[{"id":"t_blue_felt","name":"Blue Felt","kind":"theme","price":250,"hue":90,"sat":1.1},{"id":"t_red_felt","name":"Red Felt","kind":"theme","price":250,"hue":230,"sat":1.2},{"id":"t_purple_felt","name":"Purple Felt","kind":"theme","price":400,"hue":150,"sat":1.1},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"kart":[{"id":"t_sunset","name":"Sunset Track","kind":"theme","price":300,"hue":60,"sat":1.2},{"id":"t_ice","name":"Ice Track","kind":"theme","price":300,"hue":200,"sat":0.9},{"id":"t_toxic","name":"Toxic Track","kind":"theme","price":400,"hue":120,"sat":1.3},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"domino":[{"id":"t_green_leather","name":"Green Leather","kind":"theme","price":250,"hue":100,"sat":1.0},{"id":"t_blue_leather","name":"Blue Leather","kind":"theme","price":250,"hue":200,"sat":1.0},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"word":[{"id":"t_ocean","name":"Ocean Theme","kind":"theme","price":150,"hue":170,"sat":1.1},{"id":"t_rose","name":"Rose Theme","kind":"theme","price":150,"hue":300,"sat":1.2},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"mystery":[{"id":"t_moon","name":"Moonlit Manor","kind":"theme","price":300,"hue":200,"sat":0.8},{"id":"t_blood","name":"Crimson Manor","kind":"theme","price":400,"hue":330,"sat":1.3},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"obby":[{"id":"t_candy","name":"Candy Worlds","kind":"theme","price":300,"hue":290,"sat":1.3},{"id":"t_lava","name":"Lava Worlds","kind":"theme","price":400,"hue":330,"sat":1.4},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"dash":[{"id":"t_neon","name":"Neon Dash","kind":"theme","price":250,"hue":120,"sat":1.3},{"id":"t_mono","name":"Shadow Dash","kind":"theme","price":400,"hue":0,"sat":0.0},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"chess":[{"id":"t_marble","name":"Cool Marble","kind":"theme","price":300,"hue":180,"sat":0.6},{"id":"t_emerald","name":"Emerald Glow","kind":"theme","price":300,"hue":100,"sat":1.1},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"blocks":[{"id":"s_candy","name":"Candy Blocks","kind":"skin","price":200},{"id":"s_gold","name":"Gold Blocks","kind":"skin","price":800},{"id":"s_ice","name":"Ice Blocks","kind":"skin","price":400},{"id":"s_neon","name":"Neon Outline Blocks","kind":"skin","price":500},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"merge":[{"id":"s_animals","name":"Animal Gems","kind":"skin","price":400},{"id":"s_food","name":"Snack Gems","kind":"skin","price":300},{"id":"s_space","name":"Space Gems","kind":"skin","price":600},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"stack":[{"id":"s_sunset","name":"Sunset Tower","kind":"skin","price":250},{"id":"s_mono","name":"Marble Tower","kind":"skin","price":500},{"id":"s_neon","name":"Neon Tower","kind":"skin","price":400},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"snake":[{"id":"s_tiger","name":"Tiger Snake","kind":"skin","price":250},{"id":"s_rainbow","name":"Rainbow Snake","kind":"skin","price":500},{"id":"s_dragon","name":"Dragon Snake","kind":"skin","price":1200},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"slice":[{"id":"s_fire","name":"Fire Blade","kind":"skin","price":300},{"id":"s_ice","name":"Ice Blade","kind":"skin","price":300},{"id":"s_rainbow","name":"Rainbow Blade","kind":"skin","price":700},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}],"bricks":[{"id":"s_neon","name":"Neon Paddle","kind":"skin","price":200},{"id":"s_gold","name":"Gold Paddle","kind":"skin","price":600},{"id":"s_plasma","name":"Plasma Ball","kind":"skin","price":450},{"id":"c_confetti","name":"Confetti Win","kind":"win","price":300,"fx":"confetti"},{"id":"c_fireworks","name":"Fireworks Win","kind":"win","price":800,"fx":"fireworks"},{"id":"c_gold","name":"Gold Rain Win","kind":"win","price":1500,"fx":"gold"},{"id":"b_champ","name":"Champion Badge","kind":"badge","price":500,"icon":"\ud83d\udc51"},{"id":"b_fire","name":"On Fire Badge","kind":"badge","price":250,"icon":"\ud83d\udd25"}]}[GAME] || [];
let me = null; try { me = JSON.parse(localStorage.getItem('rv_identity') || 'null'); } catch {}
if (!(me && me.id && me.token)) me = null;
const rpc = async (fn, a) => { const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify(a || {}) }); return r.json(); };
const KEY = 'ad_store_' + GAME;
let eq = {}; try { eq = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
let owned = new Set(), coins = null, loaded = false;
const byId = (id) => CAT.find((x) => x.id === id);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(eq)); } catch {} };
const on = (kind) => { const id = eq[kind]; return id && (!loaded || owned.has(id)) ? id : null; };

// ---- looks
const css = `
#ads-btn{position:fixed;left:16px;bottom:68px;z-index:2147482000;display:flex;align-items:center;gap:8px;padding:11px 16px;border-radius:999px;border:1px solid rgba(255,214,90,.35);background:rgba(14,16,26,.82);backdrop-filter:blur(12px);color:#ffd65a;font:700 14px -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.45);transition:transform .15s}
#ads-btn{padding:5px 16px 5px 5px;color:#ffe3a0;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05)),rgba(12,14,24,.78);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 8px 22px rgba(0,0,0,.4)}#ads-btn .adsi{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#ffe08a,#ff9a3d);box-shadow:0 2px 8px rgba(255,170,60,.45)}#ads-btn:hover{transform:translateY(-2px)}#ads-btn:active{transform:scale(.95)}
#ads{position:fixed;inset:0;z-index:2147482500;display:grid;place-items:center;background:rgba(4,5,10,.6);backdrop-filter:blur(8px);font:14px -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;color:#e9eef7}
#ads.hide{display:none}
#ads .box{width:min(620px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;padding:22px;border-radius:26px;background:linear-gradient(180deg,rgba(24,26,40,.97),rgba(12,13,22,.97));border:1px solid rgba(255,255,255,.1);box-shadow:0 40px 90px rgba(0,0,0,.6);animation:adsIn .35s cubic-bezier(.2,1.2,.4,1)}
@keyframes adsIn{from{opacity:0;transform:translateY(16px) scale(.97)}}
#ads .top{display:flex;align-items:center;gap:12px}#ads h3{margin:0;font-size:22px}#ads .keys{margin-left:auto;padding:8px 14px;border-radius:12px;background:rgba(255,214,90,.12);color:#ffd65a;font-weight:800}
#ads .x{background:none;border:0;color:#8f9bb3;font-size:20px;cursor:pointer}
#ads .sec{margin:18px 0 8px;font-size:11px;font-weight:900;letter-spacing:.18em;color:#8f9bb3}
#ads .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
#ads .it{position:relative;padding:14px;border-radius:18px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:8px;transition:transform .15s,border-color .2s}
#ads .it:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.2)}
#ads .it.on{border-color:#3ee08a;box-shadow:0 0 0 1px #3ee08a inset}
#ads .pv{position:static!important;inset:auto!important;transform:none!important;filter:none!important;z-index:auto!important;display:block;max-width:100%;width:100%;height:96px;border-radius:13px;background:#0b0d1a;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}#ads .pv.th{position:relative;overflow:hidden}#ads .pv.th i{position:absolute;inset:0;background-size:cover;background-position:center;transition:transform .4s}#ads .it:hover .pv.th i{transform:scale(1.08)}#ads .tabs{display:flex;gap:6px;margin:16px 0 4px;padding:5px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}#ads .tabs button{flex:1;padding:10px;border:0;border-radius:12px;background:none;color:#aab4c8;font:800 14px inherit;font-family:inherit;cursor:pointer;transition:background .2s,color .2s}#ads .tabs button.on{color:#fff;background:linear-gradient(135deg,#2bc8ff,#8b5cff);box-shadow:0 4px 14px rgba(43,200,255,.3)}
#ads .it b{font-size:14px}#ads .it button{padding:9px;border:0;border-radius:12px;font-weight:800;cursor:pointer;color:#fff;background:linear-gradient(135deg,#ffb21f,#ff6a3d)}
#ads .it button.eq{background:rgba(255,255,255,.1)}#ads .it button.used{background:#2f8f5b}
#ads .msg{margin-top:12px;color:#ff8f8f;min-height:18px}
#ads-fx{position:fixed;inset:0;z-index:2147482400;pointer-events:none}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
const thm = document.createElement('style'); document.head.appendChild(thm);
function applyTheme() { const t = byId(on('theme')); thm.textContent = t ? `canvas:not(#ads-fx):not(.pv),#board,.table,.felt{filter:hue-rotate(${t.hue}deg) saturate(${t.sat})}` : ''; }
const SW = { theme: (t) => `background:linear-gradient(135deg,hsl(${(t.hue + 140) % 360} ${Math.round(60 * t.sat)}% 35%),hsl(${(t.hue + 200) % 360} ${Math.round(60 * t.sat)}% 20%))`, win: () => 'background:linear-gradient(135deg,#3b1d6e,#1d3b6e)', badge: () => 'background:linear-gradient(135deg,#3a2a08,#6e4f12)', skin: () => 'background:linear-gradient(135deg,#123,#345)' };
const ICON = { c_confetti: '🎊', c_fireworks: '🎆', c_gold: '🪙' };
// ---- item previews: each item shows what you get, drawn live
const THUMB = new URL('assets/thumbs/' + GAME + '.jpg?v=10', import.meta.url).href;
const PVC = { s_tiger: ['#ff9a1f', '#1a1a1a'], s_dragon: ['#2fd17a', '#0e5a38'] };
const BLK = { s_candy: ['#ffb3d9', '#a8e6ff', '#fff3a8', '#b8f5c8'], s_gold: ['#ffd700', '#e6b422', '#ffe066', '#d4a017'], s_ice: ['#e8f7ff', '#8fd8ff', '#bfe9ff', '#6cc6ff'], s_neon: ['#ff3dd2', '#2bc8ff', '#3ee08a', '#ffd23f'] };
const MSET = { s_animals: '🐣🐰🦊🦁', s_food: '🍓🍋🍩🎂', s_space: '🪐🌙⭐🚀' };
function rr(x, X, Y, W, H, R) { x.beginPath(); x.roundRect(X, Y, W, H, R); }
function pvDraw(c, it, t) {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H); x.save();
  const id = it.id, P = (W + H) / 2;
  if (it.kind === 'badge') {
    const fire = id === 'b_fire', bob = Math.sin(t / 500) * 3;
    const g = x.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, H * .7); g.addColorStop(0, fire ? 'rgba(255,122,61,.45)' : 'rgba(255,210,63,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.translate(W / 2, H / 2 + bob);
    const s = H * .34; const m = x.createLinearGradient(0, -s, 0, s);
    m.addColorStop(0, fire ? '#ffd0a0' : '#fff3b0'); m.addColorStop(.5, fire ? '#ff7a3d' : '#ffd23f'); m.addColorStop(1, fire ? '#c2310f' : '#b8860b');
    x.fillStyle = m; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2;
    if (fire) { x.beginPath(); x.moveTo(0, -s * 1.15); x.bezierCurveTo(s * .9, -s * .3, s * .95, s * .5, 0, s); x.bezierCurveTo(-s * .95, s * .5, -s * .9, -s * .2, -s * .25, -s * .55); x.bezierCurveTo(-s * .1, -s * .15, s * .15, -s * .6, 0, -s * 1.15); x.fill(); x.stroke();
      x.fillStyle = '#fff3b0'; x.beginPath(); x.moveTo(0, -s * .1); x.bezierCurveTo(s * .45, s * .25, s * .4, s * .75, 0, s * .8); x.bezierCurveTo(-s * .4, s * .75, -s * .45, s * .3, 0, -s * .1); x.fill(); }
    else { x.beginPath(); x.moveTo(-s, s * .55); x.lineTo(-s * 1.05, -s * .55); x.lineTo(-s * .45, -s * .05); x.lineTo(0, -s * .8); x.lineTo(s * .45, -s * .05); x.lineTo(s * 1.05, -s * .55); x.lineTo(s, s * .55); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#8b5cff'; [[-s * 1.05, -s * .55], [0, -s * .8], [s * 1.05, -s * .55]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, s * .14, 0, 7); x.fill(); });
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-s * .9, s * .25, s * 1.8, s * .14); }
    x.restore(); return;
  }
  if (it.kind === 'win') {
    x.fillStyle = '#0b0d1a'; x.fillRect(0, 0, W, H);
    const COL = ['#ff3dd2', '#2bc8ff', '#ffd23f', '#3ee08a', '#ff7a3d', '#8b5cff'];
    if (id === 'c_confetti') for (let i = 0; i < 34; i++) { const yy = ((i * 37 + t / 12) % (H + 20)) - 10, xx = (i * 53 % W) + Math.sin(t / 400 + i) * 6; x.save(); x.translate(xx, yy); x.rotate(t / 300 + i); x.fillStyle = COL[i % 6]; x.fillRect(-4, -2, 8, 4); x.restore(); }
    else if (id === 'c_fireworks') for (let b = 0; b < 3; b++) { const ph = ((t / 1400) + b / 3) % 1, cx = W * (.25 + b * .25), cy = H * (.35 + (b % 2) * .15), col = COL[(b * 2 + Math.floor(t / 1400)) % 6];
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, r = ph * H * .42; x.globalAlpha = 1 - ph; x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 8; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r + ph * ph * 10, 2, 0, 7); x.fill(); } }
    else for (let i = 0; i < 14; i++) { const yy = ((i * 29 + t / 9) % (H + 30)) - 15, xx = (i * 47 % W) + 8, sp = Math.cos(t / 250 + i); x.save(); x.translate(xx, yy); x.scale(sp, 1); const g = x.createRadialGradient(-2, -2, 1, 0, 0, 8); g.addColorStop(0, '#fff3b0'); g.addColorStop(.5, '#ffd23f'); g.addColorStop(1, '#b8860b'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore(); }
    x.restore(); return;
  }
  // skins
  const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#141a2e'); bg.addColorStop(1, '#0a0d18'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  if (GAME === 'snake') { x.lineCap = 'round'; const n = 18;
    for (let i = n; i >= 0; i--) { const px = 14 + i * (W - 28) / n, py = H / 2 + Math.sin(i * .55 + t / 260) * H * .22, r = 9 - i * .15;
      x.fillStyle = id === 's_rainbow' ? `hsl(${(i * 20 + t / 10) % 360} 90% 60%)` : PVC[id][i % 3 === 0 ? 1 : 0]; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    const hx = 14 + 0, hy = H / 2 + Math.sin(t / 260) * H * .22; x.fillStyle = '#fff'; x.beginPath(); x.arc(hx + 3, hy - 3, 3, 0, 7); x.arc(hx + 3, hy + 4, 3, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(hx + 2, hy - 3, 1.5, 0, 7); x.arc(hx + 2, hy + 4, 1.5, 0, 7); x.fill();
  } else if (GAME === 'slice') { const pts = []; for (let i = 0; i < 22; i++) { const a = (t / 700 - i * .05); pts.push([W / 2 + Math.cos(a * 2.2) * W * .36, H / 2 + Math.sin(a * 3.1) * H * .3]); }
    for (let i = 1; i < pts.length; i++) { x.strokeStyle = id === 's_rainbow' ? `hsl(${(i * 30 + t / 4) % 360} 100% 65%)` : (id === 's_fire' ? ['#ff7a1f', '#ffd23f'] : ['#bfe9ff', '#ffffff'])[i % 2]; x.lineWidth = (22 - i) * .45; x.lineCap = 'round'; x.shadowColor = x.strokeStyle; x.shadowBlur = 10; x.beginPath(); x.moveTo(...pts[i - 1]); x.lineTo(...pts[i]); x.stroke(); }
  } else if (GAME === 'bricks') { const cols = ['#ff3dd2', '#ffd23f', '#3ee08a', '#2bc8ff'];
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { x.fillStyle = cols[(k + r) % 4]; if (id === 's_neon') { x.shadowColor = x.fillStyle; x.shadowBlur = 10; } rr(x, 10 + k * (W - 20) / 4, 10 + r * 16, (W - 20) / 4 - 5, 11, 4); x.fill(); x.shadowBlur = 0; }
    const bx = W / 2 + Math.sin(t / 500) * W * .3, by = H * .55 + Math.abs(Math.cos(t / 350)) * -H * .12;
    const bc = id === 's_plasma' ? `hsl(${(t / 5) % 360} 100% 65%)` : '#fff'; x.fillStyle = bc; x.shadowColor = bc; x.shadowBlur = id === 's_plasma' ? 20 : 8; x.beginPath(); x.arc(bx, by, 6, 0, 7); x.fill(); x.shadowBlur = 0;
    const pc = id === 's_gold' ? ['#fff1a8', '#d4a017'] : id === 's_neon' ? ['#5cf7ff', '#ff3dd2'] : ['#ffffff', '#9aa6c8']; const g = x.createLinearGradient(0, H - 18, 0, H - 8); g.addColorStop(0, pc[0]); g.addColorStop(1, pc[1]); x.fillStyle = g; rr(x, bx - 26, H - 18, 52, 9, 5); x.fill();
  } else if (GAME === 'blocks') { const cs = BLK[id], s = 18;
    [[0, 0], [1, 0], [2, 0], [1, 1], [4, 1], [4, 2], [5, 2], [3, 2], [0, 2], [1, 2]].forEach(([a, b], i) => { const px = W / 2 - 3 * s + a * s, py = H / 2 - 1.5 * s + b * s + (i < 4 ? Math.max(0, Math.sin(t / 600)) * -4 : 0), c2 = cs[i % 4];
      if (id === 's_neon') { x.strokeStyle = c2; x.lineWidth = 2; x.shadowColor = c2; x.shadowBlur = 10; rr(x, px + 2, py + 2, s - 4, s - 4, 4); x.stroke(); x.shadowBlur = 0; }
      else { const g = x.createLinearGradient(px, py, px, py + s); g.addColorStop(0, '#fff'); g.addColorStop(.15, c2); g.addColorStop(1, c2); x.fillStyle = g; rr(x, px + 1, py + 1, s - 2, s - 2, 4); x.fill(); } });
  } else if (GAME === 'merge') { const e = [...MSET[id]].filter(ch => ch.trim()); const seg = []; for (const ch of new Intl.Segmenter().segment(MSET[id])) seg.push(ch.segment);
    seg.forEach((ch, i) => { const r = 12 + i * 3, px = 20 + i * (W - 40) / 3, py = H / 2 + Math.sin(t / 400 + i) * 4; const g = x.createRadialGradient(px - 3, py - 3, 2, px, py, r + 6); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(139,92,255,.25)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r + 5, 0, 7); x.fill();
      x.fillStyle = '#000'; x.font = `${r * 1.5}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, px, py + 1); });
  } else if (GAME === 'stack') { for (let i = 0; i < 7; i++) { const l = 58, c2 = id === 's_sunset' ? `hsl(${10 + (i * 4) % 45} 90% ${l}%)` : id === 's_mono' ? `hsl(220 6% ${l + (i % 2 ? 6 : 0)}%)` : `hsl(${(200 + i * 22) % 360} 100% 60%)`;
      const w = 70 - i * 3, px = W / 2 - w / 2 + (i === 6 ? Math.sin(t / 300) * 20 : 0), py = H - 14 - i * 11; x.fillStyle = c2; if (id === 's_neon') { x.shadowColor = c2; x.shadowBlur = 10; } rr(x, px, py, w, 10, 2); x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px, py + 7, w, 3); } }
  x.restore();
}
let pvRaf = 0;
function pvLoop() { cancelAnimationFrame(pvRaf); const cs = [...box.querySelectorAll('canvas.pv')]; if (!cs.length || box.classList.contains('hide')) return;
  const t = performance.now(); cs.forEach(c => pvDraw(c, byId(c.dataset.pv), t)); pvRaf = requestAnimationFrame(pvLoop); }
function pvHTML(x) {
  if (x.kind === 'theme') return `<div class="pv th"><i style="background-image:url('${THUMB}');filter:hue-rotate(${x.hue}deg) saturate(${x.sat})"></i></div>`;
  return `<canvas class="pv" data-pv="${x.id}" width="200" height="120"></canvas>`;
}
const btn = document.createElement('button'); btn.id = 'ads-btn'; btn.innerHTML = '<b class="adsi"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#2a1606" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg></b><span>Store</span>';
const box = document.createElement('div'); box.id = 'ads'; box.className = 'hide';
btn.onclick = () => { box.classList.remove('hide'); draw(); load(); };
box.addEventListener('click', async (e) => {
  if (e.target === box || e.target.closest('.x')) { box.classList.add('hide'); return; }
  const tb = e.target.closest('[data-tab]'); if (tb) { tab = +tb.dataset.tab; draw(); return; }
  const b = e.target.closest('[data-buy]'), q = e.target.closest('[data-eq]');
  if (b) { b.disabled = true; const r = await rpc('hub_store_buy', { p_id: me.id, p_token: me.token, p_game: GAME, p_item: b.dataset.buy }).catch(() => null);
    if (r && r.ok) { owned.add(b.dataset.buy); coins = r.coins; const it = byId(b.dataset.buy); eq[it.kind] = it.id; save(); applyTheme(); if (it.kind === 'win') celebrate(); draw(); keysChanged(); }
    else { msg({ keys: 'Not enough keys yet.', owned: 'You already have it.', auth: 'Make a name in any AD game first.' }[r && r.error] || 'That did not work. Try again.'); b.disabled = false; } }
  if (q) { const it = byId(q.dataset.eq); eq[it.kind] = eq[it.kind] === it.id ? null : it.id; save(); applyTheme(); if (eq[it.kind] && it.kind === 'win') celebrate(); draw(); window.dispatchEvent(new CustomEvent('ad-store')); }
});
function keysChanged() { window.dispatchEvent(new CustomEvent('ad-store')); }
const msg = (t) => { const m = box.querySelector('.msg'); if (m) m.textContent = t; };
const KIND = [['skin', 'LOOKS FOR THIS GAME', 0], ['theme', 'GAME COLORS', 0], ['win', 'WIN CELEBRATIONS', 1], ['badge', 'BADGES · SHOWN TO FRIENDS IN ROOMS', 1]];
let tab = 0;
function draw() {
  const it = (x) => { const own = owned.has(x.id), used = eq[x.kind] === x.id;
    return `<div class="it${used ? ' on' : ''}">${pvHTML(x)}<b>${x.name}</b>${!me ? '' : own ? `<button class="${used ? 'used' : 'eq'}" data-eq="${x.id}">${used ? '✓ Using' : 'Use'}</button>` : `<button data-buy="${x.id}">🔑 ${x.price.toLocaleString()}</button>`}</div>`; };
  box.innerHTML = `<div class="box"><div class="top"><h3>Store</h3><span class="keys">🔑 ${coins == null ? '…' : coins.toLocaleString()}</span><button class="x" aria-label="Close">✕</button></div>
    ${me ? '' : '<p class="msg">Make a name in any AD game first, then you can buy things here.</p>'}
    <div class="tabs"><button data-tab="0" class="${tab ? '' : 'on'}">Game Store</button><button data-tab="1" class="${tab ? 'on' : ''}">Style Store</button></div>
    ${KIND.filter(k => k[2] === tab).map(([k, t]) => { const l = CAT.filter((x) => x.kind === k); return l.length ? `<div class="sec">${t}</div><div class="grid">${l.map(it).join('')}</div>` : ''; }).join('')}<div class="msg"></div></div>`;
  pvLoop();
}
async function load() {
  if (!me) return; const r = await rpc('hub_store', { p_id: me.id, p_token: me.token, p_game: GAME }).catch(() => null);
  if (r && r.ok) { owned = new Set(r.items.filter((x) => x.owned).map((x) => x.item)); coins = r.coins; loaded = true; applyTheme(); if (!box.classList.contains('hide')) draw(); window.dispatchEvent(new CustomEvent('ad-store')); }
}

// ---- win celebrations
function celebrate() {
  const kind = on('win'); if (!kind) return;
  const c = document.createElement('canvas'); c.id = 'ads-fx'; document.body.appendChild(c); const x = c.getContext('2d');
  const W = c.width = innerWidth, H = c.height = innerHeight, P = [], t0 = performance.now();
  const COL = ['#ff3dd2', '#2bc8ff', '#ffd23f', '#3ee08a', '#ff7a3d', '#8b5cff'];
  if (kind === 'c_confetti') for (let i = 0; i < 220; i++) P.push({ x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 4, r: Math.random() * 6, s: 6 + Math.random() * 6, c: COL[i % 6], rot: Math.random() * 6 });
  const boom = () => { const cx = W * (.15 + Math.random() * .7), cy = H * (.15 + Math.random() * .4), col = COL[Math.random() * 6 | 0]; for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 6; P.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: col, l: 1, fw: 1 }); } };
  let nb = 0;
  const step = (t) => {
    const e = t - t0; x.clearRect(0, 0, W, H);
    if (kind === 'c_fireworks' && e < 2600 && e > nb * 380) { nb++; boom(); }
    if (kind === 'c_gold' && e < 2600) for (let i = 0; i < 4; i++) P.push({ x: Math.random() * W, y: -20, vx: 0, vy: 3 + Math.random() * 3, gold: 1, rot: Math.random() * 6, s: 10 + Math.random() * 8 });
    for (const p of P) {
      p.x += p.vx; p.y += p.vy;
      if (p.fw) { p.vy += 0.06; p.vx *= .985; p.l -= .012; x.globalAlpha = Math.max(0, p.l); x.fillStyle = p.c; x.shadowColor = p.c; x.shadowBlur = 10; x.beginPath(); x.arc(p.x, p.y, 2.4, 0, 7); x.fill(); x.shadowBlur = 0; }
      else if (p.gold) { p.rot += .08; x.globalAlpha = 1; x.save(); x.translate(p.x, p.y); x.scale(Math.cos(p.rot), 1); const g = x.createRadialGradient(-p.s * .3, -p.s * .3, 1, 0, 0, p.s); g.addColorStop(0, '#fff3b0'); g.addColorStop(.5, '#ffd23f'); g.addColorStop(1, '#b8860b'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, p.s, 0, 7); x.fill(); x.restore(); }
      else { p.rot += .1; p.vx += Math.sin(t / 300 + p.y / 50) * .05; x.globalAlpha = 1; x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    }
    x.globalAlpha = 1;
    if (e < 4200) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

window.ADStore = { skin: () => on('skin'), badge: () => { const b = byId(on('badge')); return b ? b.icon : ''; }, celebrate };
const add = () => { document.body.append(btn, box); applyTheme(); };
if (document.body) add(); else addEventListener('DOMContentLoaded', add);
load();
