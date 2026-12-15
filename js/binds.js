// Rebindable hotkeys. The game reads the DEFAULT key codes; this layer maps what you pressed to them.
const DEF = [
  ['fwd', 'Move forward', 'KeyW'], ['back', 'Move back', 'KeyS'], ['left', 'Move left', 'KeyA'], ['right', 'Move right', 'KeyD'],
  ['jump', 'Jump', 'Space'], ['sprint', 'Sprint', 'ShiftLeft'], ['crouch', 'Crouch / slide', 'KeyC'], ['reload', 'Reload', 'KeyR'],
  ['s1', 'Primary', 'Digit1'], ['s2', 'Secondary', 'Digit2'], ['s3', 'Melee', 'Digit3'], ['s4', 'Utility', 'Digit4'],
  ['swap', 'Last weapon', 'KeyQ'], ['util', 'Quick utility', 'KeyG'], ['inspect', 'Inspect weapon', 'KeyT'], ['emote', 'Emotes', 'KeyB'], ['loadout', 'Change weapons (between rounds)', 'KeyM'],
  ['chat', 'Chat', 'Enter'], ['melee', 'Quick melee', 'KeyF'], ['fly', 'Fly (owner)', 'KeyV'], ['noclip', 'Noclip (owner)', 'KeyN'], ['ap', 'AP: admin panel (owner)', 'KeyP'],
];
const KEY = 'rv_binds';
let binds = {};
try { binds = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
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
export const bindLabel = (code) => code.replace(/^Key/, '').replace(/^Digit/, '').replace('Left', ' L').replace('Right', ' R').replace('Space', 'SPACE');
export function initBinds(box) {
  const render = () => {
    box.innerHTML = '';
    for (const [id, label, d] of DEF) {
      const row = document.createElement('div');
      row.className = 'bind-row';
      row.innerHTML = `<span>${label}</span><button>${bindLabel(binds[id] || d)}</button>`;
      const b = row.querySelector('button');
      b.onclick = () => {
        b.textContent = 'Press a key...';
        b.classList.add('wait');
        window.__rebinding = true;
        const on = (e) => {
          e.preventDefault(); e.stopPropagation();
          removeEventListener('keydown', on, true);
          window.__rebinding = false;
          if (e.code !== 'Escape') {
            for (const [oid, , od] of DEF) if (oid !== id && (binds[oid] || od) === e.code) binds[oid] = binds[id] || d; // swap with whoever had it
            binds[id] = e.code;
            try { localStorage.setItem(KEY, JSON.stringify(binds)); } catch {}
            rebuild();
          }
          render();
        };
        addEventListener('keydown', on, true);
      };
      box.appendChild(row);
    }
    const reset = document.createElement('button');
    reset.className = 'btn small ghost';
    reset.textContent = 'RESET KEYS';
    reset.onclick = () => { binds = {}; try { localStorage.removeItem(KEY); } catch {} rebuild(); render(); };
    box.appendChild(reset);
  };
  render();
}
