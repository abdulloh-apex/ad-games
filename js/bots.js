// The bot players: 200 regulars. Each one always has the same name, level, look, favourite weapon and way of talking.
import { pick } from './util.js';
import { filterText } from './safety.js';

const NAMES = `Nightowl Frostwolf EmberKai VoidRunner LunarFox SleepyJay MangoMilk itzRavi NotCooper yourboyEli QuietStorm Kazumi BlueMacaw PixelPanda CrispyToast DriftKing OnyxTiger SolarFlareX
WaffleWizard TacoTuesday lilcomet RogueRaven StaticShock NeonNinja GravyTrain SirLagsALot Aerowyn MidnightMax CinderPaw JollyRoger SkyeBlue IronMoth VelvetViper CocoaBear TundraTim PhantomPhil
Zephyrion MossyRock BubbleTea RustyNail OatmealKid Starfall HazelNova DuskDancer ChillPenguin RapidRico SpookySam Glitchy GoldenGoose ArcticAce KiwiKnight Moonpie RavenRush TurboSnail
SaltyPretzel JadeDragon EchoBlitz MellowMarlow CactusJack FuzzyPeach InkSlinger CobaltCrow Lemonhead AshFall WinterWren BoltAction CosmicKoala SneakySloth HyperHippo Marshmelt NovaSpark
DizzyDuck GhostPepper RiverStone MapleLeaf Sunny_D PeachyKeen Thunderbun VaporWave Noodlez AquaMarine TinyTitan CrimsonKite BananaBandit OrbitOtter SilentSage MightyMoose Blizzy GummyShark
FireflyFinn CloudNine PepperJack WildCard_ AtomicAnt LazyLizard DarkRoast Pineappl SwiftSparrow HollowPine Biscuit BrickByBrick JetLagged MrPickles ZenZebra CopperCat AmberWaves RiftWalker
SugarRush Tofu_Tom ObsidianOwl KarmaKoi BreezyB SnackAttack PlutoPup Wildfire_ RadRaccoon CherryCola SteelPetal JumpyJoe FalconEye MistyMorn DoodleBug GrizzlyGus VividViolet CometTail
NachoNate PurplePenguin SaffronSky TidalTee BlackLotus FrostedFlake HushPuppy ElectricEel RookiePro Daydreamer RocketRoo ShadowMint SourGummy IvoryWolf CaptainCloud PebblePop MetroMaya TwilightTy
StormyDan CurlyFry KnightHawk Quicksilver BerryBlast LuckyClover Dragonfruit Wanderlust CoralReef ToxicTulip HoneyBadger AceOfSpuds SonicSquid MidasMike Sparrowhawk BlueRaspberry FlashFreeze
NomadNick PastaLaVista GalaxyGabe OpalOrca Zigzag CoolBreeze EclipseEm RamenRaider TigerLily SnowyOwlet WhisperWind Bandit_Bo MagmaMan PopcornPete DeltaDove ViperVince Sundial MochiMoe
TrickshotTy CarbonCopy AzureAva BurntBagel PolarPaul SilverLining HawkeyeHal GingerSnap JollyCactus LavaLamp MarbleMia ChocoChip NorthStar TropicTony FeatherFall GrumpyGecko Moonlit_Mo RainyRoo SandstormSid BoomerangBo PuddleJumper CrystalCove MapleMoose HushHush`.split(/\s+/).filter(Boolean);

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// runs fn with a fixed Math.random, so the same bot always looks the same
export function seeded(name, fn) { const old = Math.random; Math.random = rng(hash(name)); try { return fn(); } finally { Math.random = old; } }

// about level 20: not new, not great. Never near the top of the board
export const BOTS = [...new Set(NAMES)].slice(0, 200).map((name) => {
  const r = rng(hash(name) ^ 0x5bd1e995), n = (r() + r() + r()) / 3, level = Math.round(13 + n * 14), k = level / 20;
  const wins = Math.round((20 + r() * 22) * k), games = Math.round(wins / (0.4 + r() * 0.16)), kills = Math.round(wins * (6.5 + r() * 4) * (0.85 + r() * 0.25));
  return { name, level, wins: Math.min(55, wins), losses: games - wins, kills: Math.min(590, kills), streak: 3 + Math.floor(r() * 7), rp: Math.round((150 + r() * 750) * k) };
});
const byName = new Map(BOTS.map((b) => [b.name, b]));
// newest levels from the server (the owner can change them)
export function updateBots(rows) { if (Array.isArray(rows)) for (const [n, l, rp] of rows) { const b = byName.get(n); if (b) { b.level = +l || 0; b.rp = +rp || 0; } } }
export const pickBots = (n) => [...BOTS].sort(() => Math.random() - 0.5).slice(0, n);

// ---------------------------------------------------------------- talking
const style = (name) => {
  const r = rng(hash(name) ^ 0x1234567);
  return { talk: 0.25 + r() * 0.75, caps: r() < 0.22, dots: r() < 0.2, short: r() < 0.6, loud: r() < 0.07, emo: r() < 0.45 ? ['😂', '💀', '🔥', '😭', '👀', '😎', '🫡', ':D', 'xd'][(r() * 9) | 0] : '', nice: r() < 0.6 };
};
const SAY = {
  start: ['hi', 'hey', 'glhf', 'gl everyone', 'yo', 'sup', "let's go", 'good luck', 'ok im ready', 'this map again nice', 'hello', 'im warming up still', 'hope its a good one'],
  killedYou: ['got you', 'ez', 'hehe', 'nice try', 'sorry', 'that was lucky ngl', 'boom', 'you were so close', 'phew', 'i was one hit btw', 'gotcha', 'ok that felt good'],
  youKilled: ['nice shot', 'bruh', 'how', 'ok that was clean', 'wait what', 'nooo', 'i blinked', 'my aim is gone', 'ok ok', 'good one', 'i was reloading', 'respect', 'next round is mine'],
  head: ['headshot really', 'my head', 'that flick tho', 'ok aimbot lol jk', 'clean headshot'],
  melee: ['you got me with a melee no way', 'i did not hear you at all', 'the disrespect lol', 'sneaky'],
  roundWin: ['lets gooo', 'W', 'one more', 'we got this', 'easy round', 'keep it up'],
  roundLose: ['we lost that one', 'its fine', 'ok next one', 'i need a better gun', 'unlucky', 'run it back'],
  matchWin: ['gg', 'gg wp', 'good game', 'that was fun', 'gg everyone', 'ggs'],
  matchLose: ['gg', 'gg wp you are good', 'rematch?', 'ok you win', 'good game', 'ggs that was close'],
  idle: ['this map is so good', 'anyone use the bow', 'i need more keys', 'just got a new skin', 'the scythe is so fun', 'is it just me or is the rpg loud', 'brb water', 'who has a key skin here', 'i like your skin', 'my favorite is the katana', 'how do you slide so fast', 'i only play with rifle', 'so quiet here', 'one day i will hit gold'],
  reply: ['fr', 'true', 'lol', 'same', 'nah', 'no way', 'haha', 'facts', 'maybe', 'ikr'],
};
// what you write → what they answer. First match wins. They never say they are a real person.
const ANSWERS = [
  [/\b(are|r) (you|u|ya|yall) (a )?(bots?|real|human|ai|robots?|fake)|\b(u|you|ur|youre) (a )?bots?\b|\bbots?\?|is this a bot/i, ['yeah im a bot lol', 'yep bot here, still gonna win', 'im a bot but i have feelings', 'bot and proud']],
  [/\b(add|friend|party|invite|join)\b.*\b(me|u|you|up)\b|\bbe friends\b/i, ['im a bot so i cant do friend requests', 'cant join parties im a bot, invite your real friends']],
  [/\b(where|wher)\b.*\b(live|from)\b|\bhow old\b|\bur age\b|\byour age\b|\breal name\b|\b(phone|address|school|snap|insta|discord|number)\b/i, ['never share that stuff online', 'nope, thats private. you should keep it private too', 'dont tell people that online pls']],
  [/\b(gg|ggs|good game|wp|well played)\b/i, ['gg', 'gg wp', 'ggs', 'good game', 'you too']],
  [/\b(hi|hello|hey|yo|sup|hola|wsg|wsp|salom|salam|privet)\b/i, ['hey', 'hi', 'yo', 'hello', 'sup', 'heyy']],
  [/how (are|r) (you|u)|how.?s it going|\bhyd\b|\bhru\b/i, ['good wbu', 'im good', 'pretty good, kinda sleepy', 'good good', 'losing but having fun']],
  [/\b(good luck|gl|glhf|hf)\b/i, ['u too', 'gl', 'thanks you too', 'glhf']],
  [/\b(thanks|thank you|thx|ty|tysm)\b/i, ['np', 'no problem', 'anytime', 'yw']],
  [/\b(sorry|sry|my bad|mb)\b/i, ['all good', 'no worries', 'its ok', 'np']],
  [/\b(what|wat|which)\b.*\b(lvl|level)\b|\byour level\b|\bur level\b/i, [(b) => `im level ${b.level}`, (b) => `${b.level} rn`, (b) => `level ${b.level}, its slow lol`]],
  [/\b(what|which)\b.*\brank\b|\byour rank\b|\bur rank\b|\belo\b/i, [(b) => `${b.rp} elo`, 'not high enough', 'dont ask lol']],
  [/\b(what|which)\b.*\b(gun|weapon)\b|\bbest (gun|weapon)\b/i, ['rifle is the safest', 'sniper if you can aim', 'shotgun up close trust me', 'katana, you can send bullets back', 'bow is underrated']],
  [/\bhow (do|to|can)\b.*\b(slide|dash|deflect|melee|parry|fly|jump)\b/i, ['sprint then crouch to slide', 'right click with the katana sends bullets back', 'scythe right click, it goes where you look', 'press your melee key for a quick hit', 'check hotkeys in the settings']],
  [/\b(key skin|royal|skin|skins)\b/i, ['ty', 'the key skins are so clean', 'saving keys for the royal sniper', 'i want the ice katana', 'yours is nice']],
  [/\b(keys)\b/i, ['win matches, thats how i get keys', 'challenges give a lot of keys', 'im broke too']],
  [/\b(noob|trash|bad|ez|easy|garbage|suck|sucks|loser|bot)\b/i, ['we will see next round', 'ok ok', 'say that again after this round', 'im trying my best', 'lol', 'you got lucky']],
  [/\b(lag|laggy|lagging|ping|fps)\b/i, ['runs fine for me', 'try low graphics in the settings', 'same sometimes', 'close your other tabs']],
  [/\b(1v1|rematch|again|one more)\b/i, ['ok lets go', 'bet', 'im in', 'sure']],
  [/\b(lol|lmao|haha|xd|lmfao|rofl)\b|😂|💀/i, ['lol', 'haha', 'XD', 'fr']],
  [/\b(nice|good|cool|great|insane|clean|goat|wow)\b/i, ['ty', 'thanks', 'you too', 'appreciate it', 'haha thanks']],
  [/\b(bye|cya|gtg|brb)\b/i, ['cya', 'bye', 'later', 'see you']],
  [/\bwhy\b/i, ['idk', 'no idea', 'good question']],
  [/\?\s*$/, ['idk', 'maybe', 'i think so', 'not sure', 'yeah', 'nah', 'hmm']],
];
const GENERIC = ['lol', 'true', 'fr', 'ok', 'haha', 'same', 'for real', 'yeah', 'bet', 'hmm', 'cool', 'focus lol'];

function write(b, t) {
  const s = b.style || (b.style = style(b.name));
  t = typeof t === 'function' ? t(b) : t;
  if (s.caps) { t = t[0].toUpperCase() + t.slice(1); t = t.replace(/\b(im)\b/gi, "I'm").replace(/\bi\b/g, 'I').replace(/\bdont\b/g, "don't").replace(/\bcant\b/g, "can't"); } else if (s.short) t = t.replace(/\byou are\b/g, 'ur').replace(/\byou\b/g, 'u').replace(/\byour\b/g, 'ur').replace(/\bare\b/g, 'r');
  if (s.loud) t = t.toUpperCase();
  if (s.dots && !/[?!.]$/.test(t)) t += '...';
  if (s.emo && Math.random() < 0.3) t += ' ' + s.emo;
  return filterText(t);
}
// one per match. chars = the players in it, say(name, text) puts a line in the chat, live() = the match still runs
export class BotChat {
  constructor(say, live, chars) { this.say = say; this.live = live; this.chars = chars; this.last = -1e9; this.recent = []; this.t = 12 + Math.random() * 20; this.off = false; }
  bots() { return this.chars().filter((c) => c.botP); }
  who(list) { const l = list.filter((c) => c && c.botP); if (!l.length) return null; return l.map((c) => ({ c, w: Math.random() * (c.botP.style || (c.botP.style = style(c.botP.name))).talk })).sort((a, b) => b.w - a.w)[0].c.botP; }
  send(b, pool, wait = 0) {
    const fresh = pool.filter((x) => !this.recent.includes(x)), t = pick(fresh.length ? fresh : pool), txt = write(b, t);
    this.recent.push(t); if (this.recent.length > 14) this.recent.shift();
    // reading + typing takes a moment, like a person
    const ms = wait + 700 + Math.random() * 900 + txt.length * 55;
    this.last = performance.now() + ms;
    setTimeout(() => { if (this.live(this)) this.say(b.name, txt); }, ms);
    return ms;
  }
  // something happened in the match
  event(kind, c, chance = 0.35) {
    if (performance.now() - this.last < 5000 || Math.random() > chance) return;
    const b = this.who(c ? [c] : this.bots());
    if (b && SAY[kind] && Math.random() < 0.35 + (b.style || (b.style = style(b.name))).talk) this.send(b, SAY[kind]);
  }
  end(won) { this.bots().sort(() => Math.random() - 0.5).slice(0, 3).forEach((c, i) => { if (i === 0 || Math.random() < 0.5) this.send(c.botP, SAY[(c.team === 'A') === won ? 'matchWin' : 'matchLose'], i * 700); }); }
  // small talk now and then
  update(dt) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 28 + Math.random() * 40;
    if (performance.now() - this.last < 9000) return;
    const all = this.bots(), b = this.who(all); if (!b) return;
    const ms = this.send(b, SAY.idle), o = this.who(all.filter((c) => c.botP !== b));
    if (o && Math.random() < 0.6) this.send(o, SAY.reply, ms + 600);
  }
  // you wrote something
  heard(text) {
    const all = this.bots(); if (!all.length) return;
    const low = text.toLowerCase(), named = all.find((c) => low.includes(c.botP.name.toLowerCase().slice(0, 5)));
    const a = ANSWERS.find(([re]) => re.test(text)), b = named ? named.botP : this.who(all);
    if (!a && !named && Math.random() > 0.55) return;
    const ms = this.send(b, a ? a[1] : GENERIC, 300);
    const o = this.who(all.filter((c) => c.botP !== b));
    if (o && a && Math.random() < 0.3) this.send(o, a[1], ms + 500);
  }
}
