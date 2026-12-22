// Rebindable hotkeys: keys AND mouse buttons. The game reads the DEFAULT codes; this layer maps what you pressed to them.
const GROUPS = [
  ['🏃 MOVING', [['fwd', 'Move forward', 'KeyW'], ['back', 'Move back', 'KeyS'], ['left', 'Move left', 'KeyA'], ['right', 'Move right', 'KeyD'], ['jump', 'Jump', 'Space'], ['sprint', 'Sprint', 'ShiftLeft'], ['crouch', 'Crouch / slide', 'KeyC']]],
  ['🎯 FIGHTING', [['fire', 'Shoot / attack', 'Mouse0'], ['aim', 'Aim / melee move', 'Mouse2'], ['melee', 'Quick melee', 'KeyF'], ['skill', 'Sword skill (melee)', 'KeyH'], ['util', 'Quick utility', 'KeyG'], ['reload', 'Reload', 'KeyR']]],
  ['💬 OTHER', [['chat', 'Chat', 'Enter'], ['emote', 'Emotes', 'KeyB'], ['view', 'First / third person', 'KeyY']]],
  ['🔫 WEAPONS', [['s1', 'Primary', 'Digit1'], ['s2', 'Secondary', 'Digit2'], ['s3', 'Melee', 'Digit3'], ['s4', 'Utility', 'Digit4'], ['swap', 'Last weapon', 'KeyQ'], ['inspect', 'Inspect weapon', 'KeyT'], ['mode', "Switch power (Void Edge, Shadow Reaper) or gun mode (August's weapon)", 'KeyE'], ['apower', "Use power (August's weapon)", 'KeyX'], ['apmode', "Switch power (August's weapon)", 'KeyZ'], ['loadout', 'Change loadout', 'KeyM']]],
  ['👑 OWNER', [['fly', 'Fly', 'KeyV'], ['noclip', 'Go through walls', 'KeyN'], ['ap', 'AP: admin panel', 'KeyP']]],
];
const DEF = GROUPS.flatMap((g) => g[1]);
const KEY = 'rv_binds';
let binds = {};
try { binds = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
for (const k in binds) if (!DEF.some((d) => d[0] === k) || typeof binds[k] !== 'string') delete binds[k];
let toDefault = {}, taken = new Set();
function rebuild() {
  toDefault = {}; taken = new Set();
  for (const [id, , d] of DEF) { const c = binds[id] || d; toDefault[c] = d; if (c !== d) taken.add(d); }
}
rebuild();
// returns the default code the game understands, or null if that key was moved to another action
export function mapKey(code) {
  if (toDefault[code]) return toDefault[code];
  if (taken.has(code)) return null;
  return code;
}
export const keyFor = (id) => { const d = DEF.find((x) => x[0] === id); return d ? binds[id] || d[2] : ''; };
const NICE = { Mouse0: 'LEFT CLICK', Mouse1: 'MIDDLE CLICK', Mouse2: 'RIGHT CLICK', Mouse3: 'MOUSE BACK', Mouse4: 'MOUSE FORWARD', Space: 'SPACE', ShiftLeft: 'L SHIFT', ShiftRight: 'R SHIFT', ControlLeft: 'L CTRL', ControlRight: 'R CTRL', AltLeft: 'L ALT', AltRight: 'R ALT', CapsLock: 'CAPS',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Enter: 'ENTER', Tab: 'TAB', Backspace: 'BACKSPACE' };
export const bindLabel = (code) => NICE[code] || code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'NUM ');
export function initBinds(box, { owner = () => false, changed = () => {} } = {}) {
  let note = '', stop = null;
  const save = () => { try { if (Object.keys(binds).length) localStorage.setItem(KEY, JSON.stringify(binds)); else localStorage.removeItem(KEY); } catch {} rebuild(); changed(); };
  function set(id, code) {
    const me = DEF.find((x) => x[0] === id), old = keyFor(id);
    note = '';
    if (code === old) return;
    const other = DEF.find((x) => x[0] !== id && keyFor(x[0]) === code);
    if (other) { if (old === other[2]) delete binds[other[0]]; else binds[other[0]] = old; note = `${bindLabel(code)} was "${other[1]}", so they swapped: "${other[1]}" is now ${bindLabel(old)}.`; } // swap with whoever had it
    if (code === me[2]) delete binds[id]; else binds[id] = code;
    if (!other) note = `✓ ${me[1]} is now ${bindLabel(code)}.`;
    save();
  }
  function wait(id, b) {
    if (stop) stop();
    b.textContent = 'PRESS A KEY...'; b.classList.add('wait');
    window.__rebinding = true;
    const key = (e) => { e.preventDefault(); e.stopPropagation(); if (e.repeat) return; const c = e.code; done(); if (c && c !== 'Escape') set(id, c); render(); };
    const mouse = (e) => {
      e.preventDefault(); e.stopPropagation();
      // left click only counts on the same button, anywhere else it means "never mind"
      const ok = e.button !== 0 || e.target === b; done();
      addEventListener('click', (x) => { x.preventDefault(); x.stopPropagation(); }, { capture: true, once: true }); setTimeout(render, 250);
      if (ok) set(id, 'Mouse' + e.button);
    };
    const done = () => { removeEventListener('keydown', key, true); removeEventListener('mousedown', mouse, true); window.__rebinding = false; stop = null; };
    stop = done;
    addEventListener('keydown', key, true); addEventListener('mousedown', mouse, true);
  }
  function render() {
    box.innerHTML = '';
    for (const [title, list] of GROUPS) {
      if (title.includes('OWNER') && !owner()) continue;
      const g = document.createElement('div'); g.className = 'bind-g' + (/FIGHTING|WEAPONS/.test(title) ? ' col' : ''); g.innerHTML = `<h4>${title}</h4>`;
      for (const [id, label, d] of list) {
        const row = document.createElement('div');
        row.className = 'bind-row' + (binds[id] ? ' mine' : '');
        row.innerHTML = `<span>${label}</span><button data-id="${id}">${bindLabel(binds[id] || d)}</button>`;
        const b = row.querySelector('button');
        b.onclick = () => wait(id, b);
        g.appendChild(row);
      }
      box.appendChild(g);
    }
    const n = document.getElementById('bindNote'); if (n) n.textContent = note || 'Click a button, then press any key or mouse button. Esc = cancel.';
  }
  render();
  return { render: () => { note = ''; render(); }, cancel: () => { if (stop) { stop(); render(); } }, reset: () => { binds = {}; save(); note = '✓ All keys are back to normal.'; render(); } };
}
