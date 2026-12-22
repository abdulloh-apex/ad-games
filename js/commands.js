// Chat commands. Owner: /fly, /freeze all ... (the server checks the owner again for every command on other players).
// Everyone: /w friend message, /r message
import { Net } from './net.js';

// self: your own power (on/off) · who: needs a player (a name, all, enemies, team)
export const CMDS = [
  { c: 'fly', self: 'fly', d: 'Fly. Space = up, C = down' }, { c: 'noclip', self: 'noclip', d: 'Go through walls' }, { c: 'god', self: 'god', d: 'Nobody can hurt you' },
  { c: 'invis', self: 'invis', d: 'Be invisible' }, { c: 'speed', self: 'speed', d: 'Super speed' }, { c: 'jump', self: 'jump', d: 'Super jump' },
  { c: 'ammo', self: 'ammo', d: 'Endless ammo and utility' }, { c: 'insta', self: 'insta', d: 'One hit eliminates' }, { c: 'rapid', self: 'rapid', d: 'Shoot faster' }, { c: 'off', d: 'Turn off all your powers' },
  { c: 'freeze', who: 1, d: 'Freeze' }, { c: 'unfreeze', who: 1, d: 'Stop freezing' }, { c: 'jail', who: 1, d: 'Put in a cage' }, { c: 'unjail', who: 1, d: 'Open the cage' },
  { c: 'kill', who: 1, d: 'Eliminate' }, { c: 'fling', who: 1, d: 'Throw into the air' }, { c: 'blind', who: 1, d: 'White screen' }, { c: 'slow', who: 1, d: 'Make slow' }, { c: 'disarm', who: 1, d: 'Cannot shoot' },
  { c: 'bring', who: 1, d: 'Bring to you' }, { c: 'goto', who: 1, d: 'Go to a player' }, { c: 'tiny', who: 1, d: 'Make small' }, { c: 'giant', who: 1, d: 'Make big' }, { c: 'free', who: 1, d: 'Undo everything' },
  { c: 'moon', self: 'moon', d: 'Moon gravity, float high' }, { c: 'regen', self: 'regen', d: 'Heal back fast' }, { c: 'trail', self: 'trail', d: 'Rainbow trail behind you' },
  { c: 'heal', who: 1, me: 1, d: 'Full health (/heal = you)' }, { c: 'stun', who: 1, d: 'Freeze for 3 seconds' }, { c: 'launch', who: 1, d: 'Rocket into the sky' }, { c: 'push', who: 1, d: 'Knock away from you' },
  { c: 'spin', who: 1, d: 'Spin around (bots)' }, { c: 'swap', who: 1, d: 'Swap places (bots)' }, { c: 'sparkle', who: 1, d: 'Sparkles on them' },
  { c: 'hp', act: 1, d: 'Set your health: /hp 250' }, { c: 'size', act: 1, d: 'Your size: /size 0.5 to 3' }, { c: 'gravity', act: 1, d: 'Your gravity: /gravity 0.3 to 2' },
  { c: 'warp', act: 1, d: 'Go to a spot: /warp x y z' }, { c: 'pos', act: 1, d: 'Show where you are' }, { c: 'list', act: 1, d: 'Everyone in the match' },
  { c: 'sky', act: 1, d: 'Sky: /sky night, sunset or day' }, { c: 'view', act: 1, d: 'First / third person' }, { c: 'slowmo', act: 1, d: 'Slow motion (offline)' },
  { c: 'boom', act: 1, d: 'Firework blast in front of you' }, { c: 'confetti', act: 1, d: 'Confetti party' }, { c: 'party', act: 1, d: 'Confetti, trail and music' },
  { c: 'announce', act: 1, d: 'Big message: /announce text' }, { c: 'clear', act: 1, d: 'Clear the chat' }, { c: 'nuke', act: 1, d: 'Eliminate every enemy' },
  { c: 'killbots', act: 1, d: 'Eliminate every bot' }, { c: 'freezebots', act: 1, d: 'Freeze every bot' }, { c: 'score', act: 1, d: 'Set score (offline): /score 3 0' },
  { c: 'win', d: 'Win this match' }, { c: 'level', num: 1, d: 'Set star level: /level Name 50' }, { c: 'elo', num: 1, d: 'Set ELO: /elo Name 1400' }, { c: 'cmds', d: 'Open the AP list' },
];
const ALIAS = { invisible: 'invis', vanish: 'invis', godmode: 'god', tp: 'goto', to: 'goto', small: 'tiny', big: 'giant', thaw: 'unfreeze', help: 'cmds', commands: 'cmds', admin: 'cmds', rank: 'elo', lvl: 'level', health: 'hp', grav: 'gravity', night: 'sky', where: 'pos', players: 'list', yeet: 'launch', rocket: 'launch', knock: 'push', say: 'announce', shout: 'announce', fw: 'boom', firework: 'boom', tp3: 'view', slow2: 'slowmo', bigme: 'size' };
export const CHAT_CMDS = [{ c: 'w', d: 'Message a friend: /w Name hello' }, { c: 'r', d: 'Answer the last friend' }];
let x = null; // { act(), admin(), others(), cheats(), setCheat(), adminCmd(), goTo(), win(), say(), openAP(), friends(), dm(), lastDm() }
export function initCommands(c) { x = c; }

const close1 = (a, b) => { // one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1 || b.length < 4) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return true; // two letters swapped
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};
const byName = (list, q) => { q = q.toLowerCase(); return list.find((c) => c.name.toLowerCase() === q) || list.find((c) => c.name.toLowerCase().startsWith(q)) || list.find((c) => q.length > 1 && c.name.toLowerCase().includes(q)); };
function targets(arg) {
  const o = x.others(), a = arg.toLowerCase();
  if (!a) return o.length === 1 ? o : null;
  if (['all', 'everyone', 'others'].includes(a)) return o;
  if (['enemies', 'enemy'].includes(a)) return o.filter((c) => c.team !== 'A');
  if (['team', 'mates', 'teammates'].includes(a)) return o.filter((c) => c.team === 'A');
  const c = byName(o, arg);
  return c ? [c] : [];
}
// returns true when the text was a command. false = send it as a normal chat message
export function runCommand(text) {
  const t = text.replace(/^\/+\s*/, ''), sp = t.indexOf(' '), word = (sp < 0 ? t : t.slice(0, sp)).toLowerCase(), arg = sp < 0 ? '' : t.slice(sp + 1).trim();
  if (word === 'w' || word === 'msg' || word === 'r') {
    let f = null, msg = arg;
    if (word === 'r') f = x.lastDm();
    else { // names can have spaces, so take the longest friend name that fits
      f = x.friends().filter((y) => arg.toLowerCase().startsWith(y.name.toLowerCase() + ' ')).sort((a, b) => b.name.length - a.name.length)[0];
      if (f) msg = arg.slice(f.name.length + 1); else { const s = arg.indexOf(' '); if (s > 0) { f = byName(x.friends(), arg.slice(0, s)); msg = arg.slice(s + 1); } }
    }
    if (!f) x.say(word === 'r' ? 'No friend wrote to you yet.' : 'Write it like this: /w FriendName hello'); else if (msg.trim()) x.dm(f, msg.trim());
    return true;
  }
  if (!x.admin()) return false;
  let name = ALIAS[word] || word, want = null;
  if (!CMDS.some((c) => c.c === name) && name.startsWith('un') && CMDS.some((c) => c.c === (ALIAS[name.slice(2)] || name.slice(2)) && c.self)) { name = ALIAS[name.slice(2)] || name.slice(2); want = false; }
  const c = CMDS.find((y) => y.c === name);
  if (!c) { const g = CMDS.find((y) => close1(word, y.c)); if (g) { x.say(`Did you mean /${g.c}?`); return true; } return false; }
  if (c.self) {
    if (arg && !/^(on|off|me)$/i.test(arg)) return false; // "speed is crazy" is just a message
    const on = want !== null ? want : /^on$/i.test(arg) ? true : /^off$/i.test(arg) ? false : !x.cheats()[c.self];
    x.setCheat(c.self, on); x.say(`👑 ${c.c.toUpperCase()} ${on ? 'ON' : 'OFF'}`);
  } else if (c.c === 'off') { for (const y of CMDS) if (y.self) x.setCheat(y.self, false); x.say('👑 All your powers are OFF'); }
  else if (c.c === 'cmds') x.openAP();
  else if (c.act) x.act(c.c, arg);
  else if (c.me && (!arg || /^me$/i.test(arg))) x.act('healme', '');
  else if (c.c === 'win') { if (arg) return false; x.win(); }
  else if (c.num) {
    const m = /^(.*?)\s*(\d+)$/.exec(arg), who = m && (m[1].trim() || (Net.me && Net.me.name));
    if (!m) { x.say(c.d); return true; }
    Net.adminSet(who, c.c === 'level' ? +m[2] : null, c.c === 'elo' ? +m[2] : null).then((r) => {
      x.say(r && r.ok ? `👑 ${r.name}: level ${r.level}, ${r.rank} (${r.rp} ELO)` : r && r.error === 'player' ? `No player is called "${who}".` : 'That number is too big or you are offline.');
      if (r && r.ok && Net.me && r.id === Net.me.id) window.dispatchEvent(new CustomEvent('rv-refresh'));
    });
  } else {
    const list = targets(arg);
    if (!list) x.say(`Who? Like this: /${c.c} all   or   /${c.c} ${x.others()[0] ? x.others()[0].name : 'Name'}`);
    else if (!list.length) x.say(arg ? `Nobody here is called "${arg}".` : 'Nobody else is here.');
    else if (c.c === 'goto') x.goTo(list[0]); else x.adminCmd(list, c.c);
  }
  return true;
}
// what to show above the text box while you type
export function suggest(text) {
  if (!/^\//.test(text)) return [];
  const t = text.replace(/^\/+/, ''), sp = t.indexOf(' '), pool = [...(x.admin() ? CMDS : []), ...CHAT_CMDS];
  if (sp < 0) return pool.filter((c) => c.c.startsWith(t.toLowerCase())).slice(0, 7).map((c) => ({ fill: `/${c.c}${c.who || c.num || c.c === 'w' || c.c === 'r' || (c.act && c.d.includes(':')) ? ' ' : ''}`, show: `/${c.c}`, d: c.d }));
  const word = t.slice(0, sp).toLowerCase(), q = t.slice(sp + 1).toLowerCase(), c = pool.find((y) => y.c === (ALIAS[word] || word));
  if (!c || !(c.who || c.num || c.c === 'w')) return [];
  const names = c.c === 'w' ? x.friends().map((f) => f.name) : [...(c.who ? ['all', 'enemies'] : []), ...x.others().filter((o) => c.who || o.remote).map((o) => o.name)];
  return names.filter((n) => n.toLowerCase().startsWith(q) && n.toLowerCase() !== q).slice(0, 7).map((n) => ({ fill: `/${word} ${n}${c.who ? '' : ' '}`, show: n, d: '' }));
}
