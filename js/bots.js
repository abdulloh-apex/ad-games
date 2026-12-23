// The bot players: 200 regulars. Each one always has the same name, level, look, favourite weapon and way of talking.
import { pick } from './util.js';
import { filterText } from './safety.js';
import { WEAPONS } from './weapons.js';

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
  start: ['hi', 'hey', 'glhf', 'gl everyone', 'yo', "let's go", 'good luck', 'ok im ready', (b, x) => `${x.map} again nice`, (b, x) => `i like ${x.map}`, 'hello', 'hope its a good one'],
  killedYou: ['got you', 'nice try', 'that was close', 'you almost had me', (b, x) => `i had ${x.hp} hp left`, (b, x) => `${x.gun} is so good`, 'gotcha', 'good fight', 'phew'],
  youKilled: ['nice shot', 'ok that was clean', 'how', 'good one', 'i was reloading', 'respect', (b, x) => `ok that ${x.yourGun} is strong`, 'next time', 'i did not see you there', 'wp'],
  head: ['clean headshot', 'my head', 'that aim tho', 'right in the head ok'],
  melee: ['you got me with a melee no way', 'i did not hear you at all', 'the disrespect lol', 'sneaky'],
  roundWin: ['one more', 'nice round', 'lets gooo', 'good round', (b, x) => `${x.mine} to ${x.theirs}`],
  roundLose: ['ok you got that one', 'next one is mine', 'unlucky', 'nice round', 'i need a better gun', 'run it back'],
  matchWin: ['gg', 'gg wp', 'good game', 'that was fun', 'ggs'],
  matchLose: ['gg wp', 'gg you are good', 'ok you win', 'good game', 'ggs that was close', 'rematch?'],
};
// small talk between bots: a line and answers that fit it
const TALK = [
  [(b, x) => `this ${x.map} map looks so good`, ['yeah its one of my favorites', 'true', 'i still get lost here lol']],
  [(b, x) => `trying the ${x.gun} today`, ['its good up close or far?', 'i like that one', 'dont miss then lol']],
  ['anyone use the bow', ['sometimes, you have to pull it all the way', 'only when i feel brave', 'crossbow is easier']],
  ['how many keys do you guys have', ['not enough lol', 'like 40', 'i spent them all on skins']],
  ['daily reward was nice today', ['same i got mine', 'oh i forgot to claim it', 'day 7 is the best one']],
  ['i keep falling off the map', ['dont stand near the edge then lol', 'you have 5 seconds to come back', 'same']],
  ['the ice arch on frostbite is cool', ['the penguins are better', 'yeah good spot to shoot from', 'i like the igloo']],
  ['rift dash or grapple', ['dash', 'grapple for sure', 'dash is easier']],
];
// what you write → what they answer. First match wins. Answers use the real match (map, score, weapons).
// They never say they are a real person.
const Q = String.raw`(?:what|wat|which|wht|whats|what's)`;
const ANSWERS = [
  [/\b(are|r) (you|u|ya|yall) (a )?(bots?|real|human|ai|robots?|fake)|\b(u|you|ur|youre) (a )?bots?\b|\bbots?\?|is this a bot/i, ['yeah im a bot lol', 'yep bot here, still gonna win', 'im a bot but i try my best', 'bot and proud']],
  [/\b(add|friend|party|invite|join)\b.*\b(me|u|you|up)\b|\bbe friends\b|\badd me\b/i, ['im a bot so i cant do friend requests', 'cant join parties im a bot, invite your real friends']],
  [/\b(where|wher)\b.*\b(live|from)\b|\bhow old\b|\bur age\b|\byour age\b|\breal name\b|\b(phone|address|school|snap|insta|discord|number)\b/i, ['never share that stuff online', 'nope, thats private. you should keep it private too', 'dont tell people that online pls']],
  // Uzbek and Russian
  [/\b(qalay|qales|qandays|ishlar)\w*/i, ['yaxshi, ozing qalaysan', 'zor, ozingchi', 'yaxshi rahmat']], [/\b(salom|assalomu|asalom|salam)\w*/i, ['salom', 'salom qalaysan', 'va alaykum assalom']], [/\b(rahmat|raxmat)\b/i, ['arzimaydi', 'marhamat']], [/\b(zor|zo'r|yaxshi)\b/i, ['rahmat', 'sen ham zorsan']],
  [/как (дела|ты)|чё как|че как/i, ['норм, а у тебя', 'хорошо, а ты как']], [/привет|здарова|\bку\b|privet/i, ['привет', 'здарова', 'ку']], [/спасибо/i, ['не за что']],
  // the match
  [/\b(score|winning|losing|whos? win|who is winning)\b/i, [(b, x) => `its ${x.mine} ${x.theirs}`, (b, x) => x.mine === x.theirs ? `its even, ${x.mine} ${x.theirs}` : x.mine > x.theirs ? `im ahead ${x.mine} ${x.theirs}` : `you are ahead ${x.theirs} ${x.mine}`]],
  [new RegExp(Q + String.raw`\b.*\bmap\b|\bthis map\b.*\?|\bmap (is|name)\b`, 'i'), [(b, x) => `this is ${x.map}`, (b, x) => `${x.map}`]],
  [/\b(like|love|hate)\b.*\bmap\b|\bbest map\b|\bfav\w* map\b/i, [(b, x) => `${x.map} is one of my favorites`, 'harbor nine, you can climb the crane', 'frostbite because of the penguins', 'metro core, running through the train is fun']],
  [new RegExp(Q + String.raw`\b.*\bpower\b|\bbest power\b`, 'i'), ['rift dash, you can dodge everything', 'bubble shield when im low', 'ground slam is funny']],
  [/\bbuy\b|\bshould i (get|buy)\b|\bworth\b/i, ['glacier is worth it', 'get the katana first', 'i would save for the sniper', 'whatever you play the most']],
  [/\bfav\w*\b.*\b(gun|weapon)|\bbest (gun|weapon)|\bgood (gun|weapon)/i, ['rifle is the safest', 'sniper if you can aim', 'shotgun up close, trust me', 'katana, you can send bullets back', (b, x) => `i like the ${x.gun} the most right now`]],
  [new RegExp(Q + String.raw`\b.*\b(gun|weapon|using|use|holding|loadout)\b`, 'i'), [(b, x) => `im using the ${x.gun}`, (b, x) => `${x.gun} and ${x.gun2}`, (b, x) => `the ${x.gun} right now`]],
  [/\b(where|wher)\b.*\b(are|r|u|you|at)\b/i, ['not telling you lol', 'come find me', 'behind you', 'somewhere safe']],
  [/\b(hp|health)\b/i, [(b, x) => `i have ${x.hp} hp`, 'enough lol']],
  [/\b(come|fight|face|push)\b.*\b(me|here|out|mid|middle)\b|\bstop (hiding|camping|running)\b|\bcamp(er|ing)\b/i, ['ok coming', 'im not camping im thinking', 'you come here', 'fine im pushing']],
  [/\bhow (do|to|can|did)\b.*\b(slide|dash|deflect|parry|fly|jump|climb|wall)\w*/i, ['sprint then crouch to slide', 'right click with the katana sends bullets back', 'press X for your power', 'jump at a wall and hold jump to climb', 'run next to a wall and jump, you can wall run']],
  [/\bhow\b.*\b(key|keys|coins?)\b|\bget keys\b|\bmore keys\b|\bfree keys\b/i, ['win matches and do the challenges', 'claim your daily reward every day', 'challenges give the most']],
  [/\bhow\b.*\b(so good|aim|get better|win)\b|\bteach me\b|\btips?\b/i, ['aim at the head and keep moving', 'dont stand still, thats the whole trick', 'use cover when you reload', 'play on hard bots for a bit, it helps']],
  [/how (are|r) (you|u|ya)|how.?s it going|\bhyd\b|\bhru\b|\bhow u\b|\byou good\b|\bu good\b/i, ['good, you?', 'im good wbu', 'pretty good', (b, x) => x.mine < x.theirs ? 'losing but having fun, you?' : 'great, im winning, you?']],
  [/^(im |i am |i'm )?(good|fine|great|ok|okay|alr|alright|not bad)( too| u| you| wbu| and you)*[.! ]*$/i, ['nice', 'good to hear', 'cool lets play']],
  [/\bwbu\b|\bhbu\b|\band (you|u)\b|\bwhat about (you|u)\b/i, ['im good', 'same here', 'all good']],
  [/\bwyd\b|\bwhat (are|r) (you|u) doing\b|\bwhat.*\bup to\b/i, ['trying to win this', (b, x) => `looking for you on ${x.map}`, 'reloading lol']],
  [/\b(gg|ggs|good game|wp|well played)\b/i, ['gg', 'gg wp', 'ggs', 'you too']],
  [/\b(good luck|gl|glhf|hf|have fun)\b/i, ['u too', 'gl', 'thanks you too', 'glhf']],
  [/\bwhat.?s up\b|\bwassup\b|\bwsg\b|\bsup\b|\bwsp\b/i, ['not much, you?', 'just playing, you?', 'nm wbu']],
  [/^(hi+|hello+|hey+|yo+|hola|heyy*|hii*)\b/i, ['hey', 'hi', 'yo', 'hello', 'heyy']],
  [/\b(thanks|thank you|thx|ty|tysm)\b/i, ['np', 'no problem', 'anytime', 'yw']],
  [/\b(sorry|sry|my bad|mb)\b/i, ['all good', 'no worries', 'its ok', 'np']],
  [new RegExp(Q + String.raw`\b.*\b(lvl|level)\b|\b(your|ur) (lvl|level)\b`, 'i'), [(b) => `im level ${b.level}`, (b) => `${b.level} rn`]],
  [new RegExp(Q + String.raw`\b.*\b(rank|elo)\b|\b(your|ur) (rank|elo)\b`, 'i'), [(b) => `${b.rp} elo`, (b) => `i have ${b.rp}, slowly climbing`]],
  [new RegExp(Q + String.raw`\b.*\bname\b`, 'i'), [(b) => `im ${b.name}`, (b) => `${b.name}, its above my head`]],
  [/\b(how many|total) (kills?|wins?)\b/i, [(b) => `${b.wins} wins and ${b.kills} kills`]],
  [/\bskins?\b|\bwraps?\b/i, ['your skin is nice', 'i like the clean ones', 'saving keys for a new skin']],
  [/\bkeys\b/i, ['win matches, thats how i get keys', 'challenges give a lot of keys', 'i spent all mine already']],
  [/\b(hack|hacker|hacks|cheat|cheater|cheating|aimbot|aim bot)\w*/i, ['no hacks here', 'just good timing lol', 'nah you just stood still']],
  [/\b(lucky|luck)\b/i, ['maybe a little', 'skill lol', 'ok that one was luck']],
  [/\b(noob|trash|bad|garbage|suck|sucks|loser|weak|ez|easy)\b/i, ['we will see next round', (b, x) => x.mine > x.theirs ? `its ${x.mine} ${x.theirs} for me tho` : 'ok ok i need to warm up', 'say that again after this round', 'im trying my best']],
  [/\b(lag|laggy|lagging|ping|fps|freez\w*)\b/i, ['runs fine for me', 'try low graphics in the settings', 'close your other tabs, that helped me']],
  [/\b(1v1|rematch|again|one more|run it back)\b/i, ['ok lets go', 'bet', 'im in', 'sure']],
  [/\b(help|heal)\b/i, ['use cover and heal', 'a medkit helps a lot', 'cant, im on the other team lol']],
  [/\b(stop|chill|calm)\b/i, ['ok ok', 'sorry lol', 'fine']], [/\b(wait|hold on|afk)\b/i, ['ok ill wait a sec', 'ok hurry', 'take your time']],
  [/\b(lets go|let's go|lessgo|w)\b/i, ['lets go', 'W', 'yess']], [/\b(bored|boring)\b/i, ['try another map', 'turn the bots to impossible then', 'try gun game, its fun']],
  [/\b(lol|lmao|haha\w*|xd|lmfao|rofl)\b|😂|💀/i, ['lol', 'haha', 'XD']],
  [/\b(nice|good|cool|great|insane|clean|goat|wow|sick|fire)\b.*\b(shot|one|job|play|kill|aim|skin|round)?\b/i, ['ty', 'thanks', 'you too', 'appreciate it']],
  [/\b(bye|cya|gtg|brb|good night|gn|gotta go)\b/i, ['cya', 'bye', 'see you', 'gg bye']],
  [/^(yes|yeah|yep|ya|yup|sure|ok|okay|k|bet|true|fr|facts)[.! ]*$/i, ['ok', 'nice', 'cool']], [/^(no|nah|nope|never)[.! ]*$/i, ['ok fair', 'alright', 'why not']],
  [/^(why|how|how come|really|what|huh|wdym)\W*$/i, [(b, x) => x.last ? 'just saying lol' : 'why what', 'hard to explain while playing', 'long story']],
  [/^(do|did|does|are|is|can|could|will|would|have|has|should|am)\b.*/i, ['yeah i think so', 'yep', 'not really', 'nah i dont think so', 'sometimes']],
  [/^(who)\b/i, ['no idea who', 'me obviously', 'not sure who']], [/^(when)\b/i, ['soon i think', 'not sure when', 'later maybe']], [/\bwhere\b.*\?/i, ['no idea where', 'try the other side of the map']],
  [/\bwhy\b/i, ['no idea why', 'good question, i dont know', 'i wonder that too']], [/^how\b/i, ['i dont know how, still learning', 'practice i guess', 'no idea how tbh']],
  [/\?\s*$/, ['not sure about that one', 'good question, i dont know', 'no idea tbh', 'i would have to check']],
];
// something they do not understand: a short honest reaction, or nothing
const GENERIC = ['wdym', 'ok', 'oh ok', 'fair enough', 'i see', 'oh really'];

function write(b, t, x) {
  const s = b.style || (b.style = style(b.name));
  t = typeof t === 'function' ? t(b, x) : t;
  if (s.caps) { t = t[0].toUpperCase() + t.slice(1); t = t.replace(/\b(im)\b/gi, "I'm").replace(/\bi\b/g, 'I').replace(/\bdont\b/g, "don't").replace(/\bcant\b/g, "can't"); } else if (s.short) t = t.replace(/\byou are\b/g, 'ur').replace(/\byou\b/g, 'u').replace(/\byour\b/g, 'ur').replace(/\bare\b/g, 'r');
  if (s.loud) t = t.toUpperCase();
  if (s.dots && !/[?!.]$/.test(t)) t += '...';
  if (s.emo && Math.random() < 0.3) t += ' ' + s.emo;
  return filterText(t);
}
// one per match. chars = the players in it, say(name, text) puts a line in the chat, live() = the match still runs
const nm = (k) => (WEAPONS[k] ? WEAPONS[k].name.toLowerCase().split(': ').pop() : 'gun');
export class BotChat {
  constructor(say, live, chars, info) { this.say = say; this.live = live; this.chars = chars; this.info = info || (() => ({})); this.last = -1e9; this.recent = []; this.t = 14 + Math.random() * 20; this.off = false; this.mate = null; this.mateT = 0; }
  bots() { return this.chars().filter((c) => c.botP); }
  who(list) { const l = list.filter((c) => c && c.botP); if (!l.length) return null; return l.map((c) => ({ c, w: Math.random() * (c.botP.style || (c.botP.style = style(c.botP.name))).talk })).sort((a, b) => b.w - a.w)[0].c.botP; }
  // the real situation of this bot right now, for its answers
  ctx(b) {
    const c = this.bots().find((q) => q.botP === b), i = this.info(), me = c || { loadout: [], health: 100, team: 'B' }, foe = me.team === 'A' ? 'B' : 'A', sc = i.score || {};
    return { map: (i.map || 'this map').toLowerCase(), gun: nm(me.loadout[0]), gun2: nm(me.loadout[1]), yourGun: nm(i.gun), hp: Math.max(1, Math.round(me.health)), mine: sc[me.team] || 0, theirs: sc[foe] || 0, last: b.saidT && performance.now() - b.saidT < 25000 };
  }
  send(b, pool, wait = 0) {
    const fresh = pool.filter((x) => !this.recent.includes(x)), t = pick(fresh.length ? fresh : pool), txt = write(b, t, this.ctx(b));
    this.recent.push(t); if (this.recent.length > 16) this.recent.shift();
    // reading + typing takes a moment, like a person
    const ms = wait + 600 + Math.random() * 700 + txt.length * 45;
    this.last = performance.now() + ms; b.saidT = this.last;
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
  // small talk now and then: one starts, another one answers what was said
  update(dt) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 34 + Math.random() * 45;
    if (performance.now() - this.last < 9000) return;
    const all = this.bots(), b = this.who(all); if (!b) return;
    const [line, back] = pick(TALK), ms = this.send(b, [line]), o = this.who(all.filter((c) => c.botP !== b));
    if (o && Math.random() < 0.7) this.send(o, back, ms + 700);
  }
  // you wrote something. The bot you are already talking to keeps answering
  heard(text) {
    const all = this.bots(); if (!all.length) return;
    const now = performance.now(), low = text.toLowerCase(), named = all.find((c) => low.includes(c.botP.name.toLowerCase().slice(0, 5)));
    let msg = text.trim(); if (named) msg = msg.replace(new RegExp('^@?' + named.botP.name.replace(/[^a-z0-9]/gi, '.') + '[,: ]*', 'i'), '') || msg;
    const a = ANSWERS.find(([re]) => re.test(msg)), mate = this.mate && now - this.mateT < 30000 && all.find((c) => c.botP === this.mate), b = named ? named.botP : mate ? mate.botP : this.who(all);
    this.mate = b; this.mateT = now;
    if (!a && !named && Math.random() > 0.6) return;
    const ms = this.send(b, a ? a[1] : GENERIC, 250), o = this.who(all.filter((c) => c.botP !== b));
    if (o && a && !named && Math.random() < 0.15) this.send(o, a[1], ms + 900);
  }
}
